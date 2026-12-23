import assert from 'node:assert/strict';
import test from 'node:test';
import { brightness, toDots, turned } from '../web/mono.js';

const share = (dots) => dots.reduce((sum, dot) => sum + dot, 0) / dots.length;
const field = (gray) => new Uint8ClampedArray(64 * 64).fill(gray);

test('brightness reads see-through pixels as the white paper under them', () => {
  const pixels = [0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 128];
  assert.deepEqual([...brightness(Uint8ClampedArray.from(pixels))], [0, 255, 255, 127]);
});

test('solid cuts at middle grey, and lighter or darker moves the cut', () => {
  const gray = Uint8ClampedArray.from([0, 127, 128, 255]);
  assert.deepEqual([...toDots(gray, 4)], [1, 1, 0, 0]);
  assert.deepEqual([...toDots(gray, 4, 'solid', -1)], [1, 1, 1, 0]);
  assert.deepEqual([...toDots(gray, 4, 'solid', 1)], [1, 0, 0, 0]);
});

test('photo and pattern keep a grey as dark as it is, and leave black black and white white', () => {
  for (const method of ['photo', 'pattern']) {
    assert.equal(share(toDots(field(0), 64, method)), 1, method);
    assert.equal(share(toDots(field(255), 64, method)), 0, method);
  }
  assert.equal(share(toDots(field(128), 64, 'pattern')), 0.5);
  assert.equal(share(toDots(field(191), 64, 'pattern')), 0.25);
  assert.ok(Math.abs(share(toDots(field(128), 64, 'photo')) - 0.5) < 0.02);
  assert.ok(Math.abs(share(toDots(field(191), 64, 'photo')) - 0.25) < 0.02);
  assert.ok(Math.abs(share(toDots(field(191), 64, 'photo', -25)) - 0.375) < 0.02, 'darker by a quarter of the slider');
});

test('a quarter turn clockwise puts the left edge on top', () => {
  assert.deepEqual([...turned(Uint8Array.from([1, 2, 3, 4, 5, 6]), 3)], [4, 1, 5, 2, 6, 3]);
});
