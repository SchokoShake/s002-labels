import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { describe, describeFlowControl, hex, isHeartbeat, labelBytes, messagesForConnection, packRows, statusOf } from '../web/s002.js';

const sent = (parts) => parts.map(([, bytes]) => hex(bytes));
const bytes = (text) => Uint8Array.from(text.split(' '), (byte) => parseInt(byte, 16));

test('a serial connection sends what the vendor library builds for the S002, from connect to the end of one page', () => {
  const messages = messagesForConnection();
  const black = Array(288).fill('ff').join(' ');
  assert.deepEqual(
    [...sent(messages.connectQuestions(false)), ...sent(messages.testBar())],
    [
      '64 11 01 00 00 00 00 00 00 9b',
      '64 12 02 00 00 00 00 00 00 9b',
      '64 0a 03 01 00 55 00 00 00 00 9b',
      '64 09 04 01 00 0c 00 00 00 00 9b',
      `64 00 05 20 01 ${black} 00 00 00 00 9b`,
      '64 02 06 02 00 c8 00 00 00 00 00 9b',
    ],
  );
});

test('over Low Energy the token question comes first, and feeding alone is the job\'s feed message', () => {
  const messages = messagesForConnection();
  assert.deepEqual(
    [...sent(messages.connectQuestions(true)), ...sent(messages.feed())],
    [
      '64 80 01 01 00 01 00 00 00 00 9b',
      '64 11 02 00 00 00 00 00 00 9b',
      '64 12 03 00 00 00 00 00 00 9b',
      '64 02 04 02 00 c8 00 00 00 00 00 9b',
    ],
  );
});

test('a label of five rows goes out as the vendor library builds a page: four rows, then the rest, then the feed', () => {
  const picture = [
    1, 0, 0, 0, 0, 0, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 1,
  ];
  const row = (first, second) => [first, second, ...Array(70).fill('00')].join(' ');
  const rows = packRows(picture, 10, 2);
  const messages = messagesForConnection();
  const job = [...messages.label(rows, 15), ...messages.feed(150)];
  assert.deepEqual(sent(job), [
    '64 0a 01 01 00 55 00 00 00 00 9b',
    '64 09 02 01 00 0f 00 00 00 00 9b',
    `64 00 03 20 01 ${row('20', '10')} ${row('3f', 'f0')} ${row('00', '00')} ${row('15', '50')} 00 00 00 00 9b`,
    `64 00 04 48 00 ${row('00', '10')} 00 00 00 00 9b`,
    '64 02 05 02 00 96 00 00 00 00 00 9b',
  ]);
  assert.equal(labelBytes(rows), job.reduce((sum, [, message]) => sum + message.length, 0));
  assert.equal(hex(packRows(picture, 10, -1).subarray(0, 2)), '00 80', 'what is moved off the print head is cut off');
});

test('a whole label of 487 rows is, byte for byte, the page the vendor library builds from the same picture', () => {
  const picture = Array.from({ length: 554 * 487 }, (_, at) => Number(((at % 554) ** 2 + 7 * Math.floor(at / 554)) % 5 < 2));
  const messages = messagesForConnection();
  const job = Buffer.concat([...messages.label(packRows(picture, 554, 6), 12), ...messages.feed()].map(([, message]) => message));
  assert.equal(job.length, 36318);
  assert.equal(createHash('sha256').update(job).digest('hex'), 'fc807a10ba232e60f6a6776c7d7700a4abb2439db62e280860a9bc1010d02922');
});

test('the status heartbeat of the first real S002 is read byte by byte, and is no answer', () => {
  const heartbeat = bytes('64 ff 01 08 00 28 07 03 10 09 03 55 0b 2d 59 34 12 9b');
  assert.equal(isHeartbeat(heartbeat), true);
  assert.equal(
    describe(heartbeat),
    'status heartbeat: switched on, Bluetooth connected, allowed to print, battery 11 %, '
      + 'battery voltage reading 1832 (4.18 V by the vendor\'s formula), darkness setting 9, auto-off setting 3, speed setting 85',
  );
  assert.deepEqual(statusOf(heartbeat), { battery: 11, printing: false, stops: [] });
  assert.deepEqual(statusOf(bytes('64 ff 01 08 00 28 07 0b 19 09 03 55 0b 00 00 00 00 9b')), { battery: 11, printing: true, stops: ['cover open', 'paper out'] });
});

test('answers and flow-control notes are put in words', () => {
  assert.equal(describe(bytes('64 f1 05 02 00 03 01 73 58 34 12 9b')), 'firmware version 01.03');
  assert.equal(describe(bytes('64 f2 05 03 00 41 42 43 37 59 34 12 9b')), 'serial number "ABC"');
  assert.equal(describe(bytes('64 8f 05 05 00 01 00 10 00 00 21 58 34 12 9b')), 'flow control: room for 4096 bytes');
  assert.equal(describeFlowControl(bytes('01 07')), '7 more packets allowed');
  assert.equal(describeFlowControl(bytes('02 f0 00')), 'packet size 240 bytes');
});
