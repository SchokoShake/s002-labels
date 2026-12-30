import assert from 'node:assert/strict';
import test from 'node:test';
import { PACES, PIECE, largestPacket, pacedSender } from '../web/pacing.js';

/**
 * A printer on a clock that only moves when everything waits. Its chip takes `room` packets, hands one on every
 * `drain` ms unless `stuck()` says the printer has stopped taking data, and tells the page over a radio that takes
 * `air` ms each way: how many packets it has handed on, each `batch` of them (the sibling's way), or with
 * `tells: 'room'` how many more it takes now, or nothing (`tells: null`). A write takes the browser `slow(packet)` ms.
 */
function simulated({ room = 7, drain = 30, air = 0, batch = 1, tells = 'handed on', stuck = () => false, held, slow = () => 0 } = {}) {
  let now = 0;
  const timers = [];
  const after = (ms, run) => timers.push({ at: now + ms, run });
  const printer = { got: [], sizes: [], times: [], overrun: 0 };
  let holds = 0;
  let handedOn = 0;
  const report = (packets) => after(air, () => sender.hear([1, packets]));
  const hand = () => after(drain, () => {
    if (stuck(now)) return hand();
    holds--;
    handedOn++;
    if (tells === 'room') report(room - holds);
    else if (tells && handedOn % batch === 0) report(batch);
    if (holds) hand();
  });
  const sender = pacedSender({
    pause: (ms) => new Promise((resolve) => after(ms, resolve)),
    now: () => now,
    held: held && (() => held(now)),
    async write(packet) {
      if (slow(printer.sizes.length)) await new Promise((resolve) => after(slow(printer.sizes.length), resolve));
      printer.sizes.push(packet.length);
      printer.times.push(now);
      after(air, () => {
        printer.got.push(...packet);
        holds++;
        if (holds > room) printer.overrun++;
        if (tells === 'room') report(Math.max(0, room - holds));
        if (holds === 1) hand();
      });
    },
  });
  if (tells) sender.hear([1, room]);
  /** Lets the clock run until the promise settles and the radio is quiet, and says when it settled. */
  const run = async (promise) => {
    let settled = null;
    promise.then(() => { settled = now; }, () => { settled = now; });
    for (;;) {
      await new Promise(setImmediate);
      if (settled !== null && now > settled + air) return [await promise, settled];
      timers.sort((a, b) => a.at - b.at);
      const next = timers.shift();
      if (!next) return [await promise, settled];
      now = next.at;
      next.run();
    }
  };
  return { printer, sender, run };
}

const messages = [Uint8Array.from({ length: 298 }, (_, at) => at & 0xff), Uint8Array.from({ length: 82 }, () => 7), Uint8Array.of(1, 2, 3)];
const stream = messages.flatMap((message) => [...message]);

/** What the owner's S002 was seen to report fits both ways of reading it, so a job must be safe with either. */
const CHIPS = {
  'gives back five packets at a time': { batch: 5 },
  'tells how many packets it has room for': { tells: 'room' },
};

for (const [way, chip] of Object.entries(CHIPS)) {
  test(`a 200 mm label in large packets never overruns a chip that ${way}, however slow the printer`, async () => {
    const label = Array.from({ length: 600 }, (_, at) => Uint8Array.from({ length: 298 }, (_, byte) => (at + byte) & 0xff));
    for (const drain of [15, 60]) {
      const { printer, sender, run } = simulated({ ...chip, drain, air: 30 });
      const [whole, ended] = await run(sender.send(label, { pace: PACES.steady, size: 180 }));
      assert.equal(whole, true);
      assert.equal(printer.overrun, 0);
      assert.deepEqual([...new Set(printer.sizes)], [180, 60], 'every packet but the last is full');
      const least = Math.max(178800 / 6, printer.sizes.length * drain);
      assert.ok(ended > least - 500 && ended < least * 1.03, `${ended} ms where ${least} are needed`);
      if (drain > 40) assert.ok(sender.counts.waited > 1000, 'the printer sets the rate');
      assert.ok(Buffer.from(printer.got).equals(Buffer.concat(label)));
    }
  });

  test(`when the printer stops, a chip that ${way} gets nothing more; the job goes on when it takes data again`, async () => {
    const reasons = new Set();
    // The status comes every five seconds: the reason is known late, and gone before the chip takes data again.
    const { printer, sender, run } = simulated({ ...chip, air: 30, stuck: (now) => now > 200 && now < 60000, held: (now) => (now > 5000 && now < 55000 ? 'paper out' : null) });
    const label = Array.from({ length: 30 }, () => new Uint8Array(298));
    const [whole, ended] = await run(sender.send(label, { pace: PACES.steady, size: 180, progress: (_, reason) => reasons.add(reason) }));
    assert.equal(whole, true);
    assert.ok(ended > 60000);
    assert.equal(printer.overrun, 0);
    assert.equal(printer.got.length, 30 * 298);
    assert.deepEqual([...reasons], [null, 'paper out']);
  });

  test(`when the printer stops for good without a reason, a chip that ${way} gets nothing more and the job fails after 15 seconds`, async () => {
    const { printer, sender, run } = simulated({ ...chip, air: 30, stuck: (now) => now > 200 });
    await assert.rejects(run(sender.send(Array.from({ length: 30 }, () => new Uint8Array(298)), { pace: PACES.steady, size: 180 })), /stopped taking data/);
    assert.equal(printer.overrun, 0);
    assert.ok(printer.times.at(-1) < 2000);
  });
}

test('a job that waits for the printer fails at once when the connection closes', async () => {
  const { sender, run } = simulated({ stuck: (now) => now < 3000 || sender.end() || true });
  await assert.rejects(run(sender.send(messages)), { name: 'NetworkError' });
});

test('small packets are cut from the stream of messages, at most 20 bytes each', async () => {
  const { printer, sender, run } = simulated();
  assert.equal((await run(sender.send(messages, { pace: PACES.steady })))[0], true);
  assert.deepEqual(printer.got, stream);
  assert.equal(Math.max(...printer.sizes), PIECE);
  assert.equal(printer.sizes.length, Math.ceil(stream.length / PIECE));
  assert.equal(printer.overrun, 0);
});

test('packets are 180 bytes, or as many as the chip announced, if they arrive whole, and 20 otherwise', async () => {
  const phone = (most) => async (size) => size <= most;
  assert.equal(await largestPacket(240, phone(182)), 180);
  assert.equal(await largestPacket(104, phone(182)), 100);
  assert.equal(await largestPacket(240, phone(20)), PIECE);
  assert.equal(await largestPacket(0, phone(182)), PIECE);
});

test('cancelling stops between messages, never inside one, and builds no message it does not send', async () => {
  const { printer, sender, run } = simulated();
  let written = 0;
  let built = 0;
  const lazily = (function* build() {
    for (const message of messages) {
      built++;
      yield message;
    }
  })();
  const [whole] = await run(sender.send(lazily, { stop: () => written > 100, progress: (bytes) => { written = bytes; } }));
  assert.equal(whole, false);
  assert.deepEqual(printer.got, [...messages[0]]);
  assert.equal(built, 1);
});

test('a chip that never speaks on FF03 is written to by the pace alone: carefully with 10 ms after each packet', async () => {
  const { printer, sender, run } = simulated({ tells: null, room: 1000, slow: () => 2 });
  const [, ended] = await run(sender.send(messages, { pace: PACES.careful }));
  assert.deepEqual(printer.got, stream);
  assert.equal(ended, printer.sizes.length * 12);
});

test('the steady pace is 6 kB/s whatever a write takes, and after a stall it makes up for seven packets and no more', async () => {
  const label = Array.from({ length: 80 }, () => new Uint8Array(300));
  const { sender, run } = simulated({ tells: null, room: 1000, slow: (packet) => (packet === 50 ? 1000 : 5) });
  const [, ended] = await run(sender.send(label, { pace: PACES.steady, size: 180 }));
  assert.ok(Math.abs(ended - (24000 / 6 + 1000 - 7 * 30)) < 60, `${ended} ms`);
});
