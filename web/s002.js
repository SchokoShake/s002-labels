// Message layout and reply reading adapted from ThermaLabel's js/drivers/tp6s.js (MIT, see LICENSE-ThermaLabel.txt).

const SPEED = 0x0a;
const DARKNESS = 0x09;
const ROWS = 0x00;
const FEED = 0x02;
const VERSION = 0x11;
const SERIAL = 0x12;
const TOKEN = 0x80;

const HEARTBEAT = 0xff;
const FLAGS = [
  'switched on', 'Bluetooth connected', 'charging', 'printing', 'paused', 'USB busy', 'Bluetooth busy', 'motor out of step',
  'cover open', 'battery low', 'too hot', 'paper out', 'allowed to print', 'valid paper', 'updating firmware', 'USB connected',
];

export const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(' ');
const text = (bytes) => String.fromCharCode(...bytes).replace(/[^\x20-\x7e]/g, '.');
const hex2 = (byte) => hex([byte]).toUpperCase();

/**
 * Builds the messages for one connection: 64 | command | counter | length (low, high) | data | 00 00 00 00 | 9B.
 * The commands above are the only ones this project sends. The vendor library knows more,
 * firmware updates among them, so nothing here builds a message from outside input.
 */
export function messagesForConnection() {
  let counter = 0;
  const message = (command, data = []) => {
    counter = (counter + 1) & 0x3f;
    return Uint8Array.from([0x64, command, counter, data.length & 0xff, data.length >> 8, ...data, 0, 0, 0, 0, 0x9b]);
  };
  const feed = () => ['feed 200 dots', message(FEED, [200, 0])];
  return {
    /** What the vendor app asks right after connecting. Its Low Energy code asks for the flow-control token first. */
    connectQuestions: (lowEnergy) => [
      ...(lowEnergy ? [['flow-control token question', message(TOKEN, [1])]] : []),
      ['firmware version question', message(VERSION)],
      ['serial number question', message(SERIAL)],
    ],
    feed: () => [feed()],
    /** One print job as the vendor library builds it for the S002: four all-black rows of 576 dots, then 200 dots of paper. */
    testBar: () => [
      ['speed 85', message(SPEED, [85])],
      ['darkness 12', message(DARKNESS, [12])],
      ['4 black rows', message(ROWS, new Array(4 * 72).fill(0xff))],
      feed(),
    ],
  };
}

/** Cuts complete messages (64 … 9B) out of received bytes; returns them and the unfinished rest. */
export function splitMessages(bytes) {
  const messages = [];
  let at = 0;
  while (at + 10 <= bytes.length) {
    const end = at + 10 + (bytes[at + 3] | (bytes[at + 4] << 8));
    if (bytes[at] !== 0x64) at++;
    else if (end > bytes.length) break;
    else if (bytes[end - 1] !== 0x9b) at++;
    else {
      messages.push(bytes.subarray(at, end));
      at = end;
    }
  }
  return [messages, bytes.subarray(at)];
}

/** The printer sends its status by itself every few seconds, so a heartbeat never counts as the answer to a question. */
export const isHeartbeat = (message) => message[1] === HEARTBEAT;

/** Says in words what one message from the printer holds, read the way the vendor library reads it. */
export function describe(message) {
  const command = message[1];
  const data = message.subarray(5, message.length - 5);
  const number = (at) => new DataView(data.buffer, data.byteOffset + at, 4).getUint32(0, true);
  let sum = 0x12345678 + 0x9b;
  for (const byte of message.subarray(0, message.length - 5)) sum += byte;
  const stored = new DataView(message.buffer, message.byteOffset + message.length - 5, 4).getUint32(0, true);
  const checked = stored === sum >>> 0 ? '' : ' (checksum does not match)';

  if ([HEARTBEAT, 0x80, 0x81].includes(command) && data.length >= 7) {
    const reading = new DataView(data.buffer, data.byteOffset, 2).getInt16(0, true);
    const flags = data[2] | (data[3] << 8);
    const set = FLAGS.filter((_, bit) => flags & (1 << bit));
    if (!(flags & (1 << 12))) set.push('NOT allowed to print');
    return [
      `status${command === HEARTBEAT ? ' heartbeat' : ` ${hex2(command)}`}${checked}: ${set.join(', ')}`,
      data.length >= 8 && `battery ${data[7]} %`,
      `battery voltage reading ${reading} (${((reading * 3340 * 280) / 409600 / 1000).toFixed(2)} V by the vendor's formula)`,
      `darkness setting ${data[4]}`,
      `auto-off setting ${data[5]}`,
      `speed setting ${data[6]}`,
    ].filter(Boolean).join(', ');
  }
  if (command === 0xf1 && data.length >= 2) {
    const two = (byte) => String(byte).padStart(2, '0');
    const version = data.length === 2
      ? `${two(data[1])}.${two(data[0])}`
      : `${hex2(data[4])}${hex2(data[3])}.${hex2(data[2])}${hex2(data[1])}.${hex2(data[0])}`;
    return `firmware version ${version}${checked}`;
  }
  if (command === 0xf2) return `serial number "${text(data)}"${checked}`;
  if (command === 0x8f && data[0] === 1 && data.length >= 5) return `flow control: room for ${number(1)} bytes${checked}`;
  if (command === 0xf9 && data[0] === 0x40 && data[1] === 0 && data.length >= 6) return `flow control: ${number(2)} more bytes of room${checked}`;
  if (command === 0xf9 && data[0] === 0x40 && data[1] === 1) return `the printer asks to be disconnected${checked}`;
  if (command === 0xf9 && data[0] === 3) return `print task event ${data[1]}${checked}`;
  return `command ${hex2(command)}, ${data.length} data bytes${data.length ? `: ${hex(data)}` : ''}${checked}`;
}

/** Says in words what the Bluetooth chip sends on FF03. The vendor app never listens there; the meaning is the sibling TP6-S's. */
export function describeFlowControl(bytes) {
  if (bytes[0] === 1 && bytes.length === 2) return `${bytes[1]} more packets allowed`;
  if (bytes[0] === 2 && bytes.length === 3) return `packet size ${bytes[1] | (bytes[2] << 8)} bytes`;
  return 'meaning not known';
}
