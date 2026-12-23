// Message layout and reply reading adapted from ThermaLabel's js/drivers/tp6s.js (MIT, see LICENSE-ThermaLabel.txt).

const STATUS = 0x10;
const SPEED = 0x0a;
const DARKNESS = 0x09;
const ROWS = 0x00;
const FEED = 0x02;

export const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(' ');

/**
 * Builds the messages for one connection: 64 | command | counter | length (low, high) | data | 00 00 00 00 | 9B.
 * The five commands above are the only ones this project sends. The vendor library knows more,
 * firmware updates among them, so nothing here builds a message from outside input.
 */
export function messagesForConnection() {
  let counter = 0;
  const message = (command, data = []) => {
    counter = (counter + 1) & 0x3f;
    return Uint8Array.from([0x64, command, counter, data.length & 0xff, data.length >> 8, ...data, 0, 0, 0, 0, 0x9b]);
  };
  return {
    statusQuestion: () => message(STATUS),
    /** One print job: four all-black rows of 576 dots, then 200 dots of paper. */
    testBar: () => [
      ['speed 85', message(SPEED, [85])],
      ['darkness 12', message(DARKNESS, [12])],
      ['4 black rows', message(ROWS, new Array(4 * 72).fill(0xff))],
      ['feed 200 dots', message(FEED, [200, 0])],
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

/** Says in words what one message from the printer holds. The status fields are the sibling TP6-S's. */
export function describe(message) {
  const data = message.subarray(5, message.length - 5);
  let sum = 0x12345678 + 0x9b;
  for (const byte of message.subarray(0, message.length - 5)) sum += byte;
  const stored = new DataView(message.buffer, message.byteOffset + message.length - 5, 4).getUint32(0, true);
  const words = [
    `command ${hex([message[1]])}`,
    `${data.length} data bytes`,
    `checksum ${stored === sum >>> 0 ? 'ok' : 'does not match'}`,
  ];
  if (data.length === 7 || data.length === 8) {
    const flags = data[2] | (data[3] << 8);
    const set = (bit) => (flags & (1 << bit)) !== 0;
    const state = [
      data.length === 8 && `battery ${data[7]} %`,
      set(2) && 'charging',
      set(3) && 'printing',
      set(8) && 'cover open',
      set(11) && 'paper out',
      set(9) && 'battery low',
      set(10) && 'too hot',
      set(12) ? 'ready to print' : 'not ready to print',
    ].filter(Boolean);
    words.push(`read as the sibling printer's status: ${state.join(', ')}`);
  }
  return words.join(', ');
}
