import assert from 'node:assert/strict';
import test from 'node:test';
import { hex, messagesForConnection } from '../web/s002.js';

test('the status question is the ten bytes read from the vendor app', () => {
  assert.equal(hex(messagesForConnection().statusQuestion()), '64 10 01 00 00 00 00 00 00 9b');
});

test('the test bar is the sibling printer\'s published all-black job with the feed set to 200 dots', () => {
  const black = Array(288).fill('ff').join(' ');
  assert.deepEqual(
    messagesForConnection().testBar().map(([, bytes]) => hex(bytes)),
    [
      '64 0a 01 01 00 55 00 00 00 00 9b',
      '64 09 02 01 00 0c 00 00 00 00 9b',
      `64 00 03 20 01 ${black} 00 00 00 00 9b`,
      '64 02 04 02 00 c8 00 00 00 00 00 9b',
    ],
  );
});
