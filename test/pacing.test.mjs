import assert from 'node:assert/strict';
import test from 'node:test';
import { pacedSender, PIECE } from '../web/pacing.js';

/**
 * A printer on a clock that only moves when everything waits: its chip takes `room` packets, hands each one on after
 * `drain` ms and then allows one more, unless `stuck()` says the printer has stopped taking data.
 */
function simulated({ room = 7, drain = 30, stuck = () => false, speaks = true, held } = {}) {
  let now = 0;
  const timers = [];
  const after = (ms, run) => timers.push({ at: now + ms, run });
  const printer = { got: [], sizes: [], overrun: 0 };
  const sender = pacedSender({
    pause: (ms) => new Promise((resolve) => after(ms, resolve)),
    held,
    async write(piece) {
      if (room <= 0) printer.overrun++;
      room--;
      printer.got.push(...piece);
      printer.sizes.push(piece.length);
      const pass = () => {
        if (stuck(now)) return after(drain, pass);
        room++;
        if (speaks) sender.grant(1);
      };
      after(drain, pass);
    },
  });
  if (speaks) sender.grant(room);
  /** Lets the clock run until the promise settles, and says when that was. */
  const run = async (promise) => {
    let settled = false;
    promise.then(() => { settled = true; }, () => { settled = true; });
    for (;;) {
      await new Promise(setImmediate);
      if (settled) return [await promise, now];
      timers.sort((a, b) => a.at - b.at);
      const next = timers.shift();
      now = next.at;
      next.run();
    }
  };
  return { printer, sender, run };
}

const messages = [Uint8Array.from({ length: 298 }, (_, at) => at & 0xff), Uint8Array.from({ length: 82 }, () => 7), Uint8Array.of(1, 2, 3)];
const stream = messages.flatMap((message) => [...message]);

test('a job arrives whole, in pieces of at most 20 bytes, and never in more packets than the printer allowed', async () => {
  const { printer, sender, run } = simulated();
  const [whole] = await run(sender.send(messages, { gap: 1 }));
  assert.equal(whole, true);
  assert.deepEqual(printer.got, stream);
  assert.equal(Math.max(...printer.sizes), PIECE);
  assert.equal(printer.overrun, 0);
  assert.equal(sender.counts.unallowed, 0);
  assert.ok(sender.counts.waited > 0, 'the printer hands data on more slowly than the page writes');
});

test('while the printer withdraws its allowance and says why, nothing is written; the job goes on when it returns', async () => {
  const reasons = new Set();
  const { printer, sender, run } = simulated({ stuck: (now) => now > 100 && now < 20000, held: () => 'paper out' });
  const [whole, ended] = await run(sender.send(messages, { progress: (_, reason) => reasons.add(reason) }));
  assert.equal(whole, true);
  assert.ok(ended > 20000);
  assert.deepEqual(printer.got, stream);
  assert.equal(printer.overrun, 0);
  assert.equal(sender.counts.unallowed, 0);
  assert.deepEqual([...reasons], [null, 'paper out']);
});

test('after a second without allowance and without a reason, a piece goes anyway', async () => {
  const { printer, sender, run } = simulated({ stuck: (now) => now > 100 && now < 3000 });
  const [whole] = await run(sender.send(messages));
  assert.equal(whole, true);
  assert.deepEqual(printer.got, stream);
  assert.ok(sender.counts.unallowed >= 1 && sender.counts.unallowed <= 3);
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

test('a chip that never speaks on FF03 is written to with the pause alone', async () => {
  const { printer, sender, run } = simulated({ speaks: false, room: 1000 });
  const [, ended] = await run(sender.send(messages, { gap: 10 }));
  assert.deepEqual(printer.got, stream);
  assert.equal(ended, printer.sizes.length * 10);
});
