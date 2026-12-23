import assert from 'node:assert/strict';
import test from 'node:test';
import { describe, describeFlowControl, hex, isHeartbeat, messagesForConnection } from '../web/s002.js';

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

test('the status heartbeat of the first real S002 is read byte by byte, and is no answer', () => {
  const heartbeat = bytes('64 ff 01 08 00 28 07 03 10 09 03 55 0b 2d 59 34 12 9b');
  assert.equal(isHeartbeat(heartbeat), true);
  assert.equal(
    describe(heartbeat),
    'status heartbeat: switched on, Bluetooth connected, allowed to print, battery 11 %, '
      + 'battery voltage reading 1832 (4.18 V by the vendor\'s formula), darkness setting 9, auto-off setting 3, speed setting 85',
  );
});

test('answers and flow-control notes are put in words', () => {
  assert.equal(describe(bytes('64 f1 05 02 00 03 01 73 58 34 12 9b')), 'firmware version 01.03');
  assert.equal(describe(bytes('64 f2 05 03 00 41 42 43 37 59 34 12 9b')), 'serial number "ABC"');
  assert.equal(describe(bytes('64 8f 05 05 00 01 00 10 00 00 21 58 34 12 9b')), 'flow control: room for 4096 bytes');
  assert.equal(describeFlowControl(bytes('01 07')), '7 more packets allowed');
  assert.equal(describeFlowControl(bytes('02 f0 00')), 'packet size 240 bytes');
});
