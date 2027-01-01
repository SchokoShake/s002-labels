import assert from 'node:assert/strict';
import test from 'node:test';
import { PIECE } from '../web/pacing.js';
import { printerLink } from '../web/printer.js';
import { messagesForConnection, splitMessages } from '../web/s002.js';

const HEARTBEAT = [0x64, 0xff, 1, 8, 0, 0x28, 7, 3, 0x10, 9, 3, 0x55, 11, 0, 0, 0, 0, 0x9b];
const full = (number) => `0000${number.toString(16)}-0000-1000-8000-00805f9b34fb`;
const failure = (name, message) => Object.assign(new Error(message), { name });

/**
 * `navigator.bluetooth` with an S002 behind it. It answers as Chrome does or, with `bluefy`, as Bluefy was seen to on
 * real iPhones:
 * - It refuses a service named by number with a bare 2, before its list opens (github.com/BrianBland/wattcade/pull/11,
 *   github.com/kaasin-1992/wedding/pull/249).
 * - It gives characteristic ids in capitals (github.com/olanga/nova/issues/11), also as four digits
 *   (github.com/openhammy/openHammy/pull/9).
 * - It has no `on…` properties for events (github.com/capacitor-community/bluetooth-le/issues/470).
 * - It sends the whole buffer behind a view that is written (github.com/PhotomancerArt/lightplayer/pull/936).
 * The phone cuts a packet off after `most` bytes without saying so, and the printer answers the serial number question.
 * The printer offers FF00 twice, as the real one does, and takes everything on the second without answering or
 * printing. `offers` is what the browser makes of the two: which one each service it hands out reaches.
 * `answers` replaces the answer of a step: `list`, `connect` or `service`.
 */
function standIn({ bluefy = false, most = 244, offers = ['prints', 'dead'], answers = {} } = {}) {
  let taken = new Uint8Array(0);
  const written = [];
  let named = [];
  const id = (service) => {
    if (typeof service !== 'number') return service;
    if (bluefy) throw 2;
    return full(service);
  };
  const tell = (target, type) => {
    const event = new Event(type);
    target.dispatchEvent(event);
    if (!bluefy) target[`on${type}`]?.(event);
  };
  const characteristic = (number, more) => Object.assign(new EventTarget(), {
    uuid: bluefy ? number.toString(16).toUpperCase() : full(number),
    say(...bytes) {
      this.value = new DataView(Uint8Array.from(bytes).buffer);
      tell(this, 'characteristicvaluechanged');
    },
  }, more);
  const talks = characteristic(0xff01, { async startNotifications() { setTimeout(() => this.say(...HEARTBEAT), 20); } });
  const allows = characteristic(0xff03, { async startNotifications() { setImmediate(() => { this.say(1, 7); this.say(2, 240, 0); }); } });
  const takes = characteristic(0xff02, {
    async writeValueWithoutResponse(piece) {
      written.push(bluefy ? [...new Uint8Array(piece.buffer)] : [...piece]);
      const [messages, rest] = splitMessages(Uint8Array.from([...taken, ...written.at(-1).slice(0, most)]));
      taken = rest;
      setImmediate(() => {
        allows.say(1, 1);
        for (const [, command] of messages) if (command === 0x12) talks.say(0x64, 0xf2, 1, 1, 0, 0x41, 0, 0, 0, 0, 0x9b);
      });
    },
  });
  const service = (...channels) => ({
    uuid: bluefy ? 'FF00' : full(0xff00),
    getCharacteristic: async (uuid) => channels.find((one, at) => id(uuid) === full([0xff01, 0xff02, 0xff03][at])),
  });
  const quiet = { async startNotifications() {}, async writeValueWithoutResponse() {} };
  const services = {
    prints: service(talks, takes, allows),
    dead: service(characteristic(0xff01, quiet), characteristic(0xff02, quiet), characteristic(0xff03, quiet)),
  };
  const device = Object.assign(new EventTarget(), {
    name: 'S002',
    gatt: {
      disconnect() {},
      connect: () => (answers.connect ? answers.connect() : Promise.resolve(device.gatt)),
      async getPrimaryServices() {
        if (answers.service) return answers.service();
        if (!named.includes(full(0xff00))) throw failure('SecurityError', 'Not named in the request.');
        return offers.map((one) => services[one]);
      },
    },
  });
  const bluetooth = {
    asked: 0,
    async requestDevice({ filters, optionalServices }) {
      bluetooth.asked++;
      named = optionalServices.map(id);
      assert.deepEqual(filters, [{ namePrefix: 'S002' }]);
      return answers.list ? answers.list() : device;
    },
  };
  Object.defineProperty(navigator, 'bluetooth', { value: bluetooth, configurable: true });
  return { bluetooth, written };
}

const cut = (parts, size) => {
  const bytes = parts.flatMap(([, message]) => [...message]);
  return Array.from({ length: Math.ceil(bytes.length / size) }, (_, at) => bytes.slice(at * size, (at + 1) * size));
};

for (const [phone, conditions, size] of [
  ['Chrome', {}, 180],
  ['a browser on an iPhone, which cuts packets off after 182 bytes and offers the dead FF00 first', { bluefy: true, most: 182, offers: ['dead', 'prints'] }, 180],
  ['a phone that passes on 20 bytes', { most: 20 }, PIECE],
]) {
  test(`in ${phone}, the printer is found and gets a whole job in packets of ${size} bytes`, async () => {
    const { bluetooth, written } = standIn(conditions);
    const rows = Uint8Array.from({ length: 10 * 72 }, (_, at) => at * 7);
    const printer = printerLink(() => {});
    const connected = printer.connect();
    assert.equal(bluetooth.asked, 1, 'the list is asked for within the tap');
    await connected;
    assert.equal(printer.state, 'ready');
    const { connectQuestions, questionsFilling, label, feed } = messagesForConnection();
    // The dead FF00 was asked first, and the counter goes on.
    if (conditions.offers) connectQuestions(true);
    assert.deepEqual(written, [...connectQuestions(true).map(([, message]) => [...message]), ...cut(questionsFilling(180), 180)]);

    const job = { darkness: 12, copies: 2, between: 36, feed: 24 };
    const watch = { stop: () => false, progress() {} };
    written.length = 0;
    assert.equal(await printer.print(rows, { ...job, pace: 'steady' }, watch), true);
    assert.deepEqual(written, [[...label(rows, 12)], feed(36), [...label(rows, 12)], feed(24)].flatMap((parts) => cut(parts, size)));

    written.length = 0;
    assert.equal(await printer.print(rows, { ...job, copies: 1, pace: 'careful' }, watch), true);
    assert.deepEqual(written, [[...label(rows, 12)], feed(24)].flatMap((parts) => cut(parts, PIECE)));
  });
}

test('a browser that reaches the dead FF00 under both names is not printed from', async () => {
  const { written } = standIn({ bluefy: true, offers: ['dead', 'dead'] });
  const printer = printerLink(() => {});
  await printer.connect();
  assert.equal(printer.state, 'silent');
  assert.deepEqual(written, []);
});

test('a failure names its step and what the browser answered, and only a closed list says nothing', async () => {
  const no = (reason) => () => Promise.reject(reason);
  for (const [answers, words, logged] of [
    [{ list: no(failure('NotFoundError', 'User cancelled the requestDevice() chooser.')) }, /^$/, /Choosing the printer: NotFoundError: User cancelled/],
    [{ list: no(2) }, /No printer was chosen.*answered: 2\)/, /Choosing the printer: 2$/],
    [{ connect: no(undefined) }, /Connecting to the printer failed.*answered: undefined\)/, /Connecting to the printer: undefined$/],
    [{ service: no(failure('NotFoundError', 'No Services.')) }, /print service failed.*NotFoundError: No Services/, /print service: NotFoundError: No Services/],
  ]) {
    standIn({ answers });
    const printer = printerLink(() => {});
    const error = await printer.connect().then(() => assert.fail('it connected'), (reason) => reason);
    assert.match(printer.explain(error), words);
    assert.match(printer.log.at(-1), logged);
  }
});

test('a printer that never answers is given up after ten seconds, also when disconnecting does not end the wait', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  standIn({ answers: { connect: () => new Promise(() => {}) } });
  const printer = printerLink(() => {});
  const gaveUp = assert.rejects(printer.connect(), /Connecting to the printer took too long/);
  await new Promise(setImmediate);
  t.mock.timers.tick(10000);
  await gaveUp;
  assert.equal(printer.state, 'off');
});
