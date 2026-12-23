import assert from 'node:assert/strict';
import test from 'node:test';
import { pack, unpack } from '../web/file.js';

const jam = {
  name: 'Jam',
  label: { length: 30, wide: 1, items: [
    { type: 'frame', inset: 12, thick: 6, round: 36, style: 'scallop' },
    { type: 'text', text: 'Plum jam\n2026', x: 180, y: 40, size: 72, weight: 700, align: 'center' },
    { type: 'design', design: 'jar', ratio: 1, turn: 1, x: 20, y: 30, w: 96, h: 96 },
    { type: 'picture', picture: 'k1', ratio: 0.5, method: 'photo', light: -10, x: 0, y: 0, w: 100, h: 50 },
    { type: 'line', x: 24, y: 200, w: 300, thick: 3 },
  ] },
  pictures: { k1: 'data:image/jpeg;base64,AAAA' },
};

test('a label comes back from its file as it went in', () => {
  assert.deepEqual(unpack(pack([jam])), [jam]);
});

test('a file from elsewhere is refused, and from a damaged one only what can be drawn is taken', () => {
  assert.throws(() => unpack('not a file'), /does not hold labels/);
  assert.throws(() => unpack('{"labels":[]}'), /does not hold labels/);
  const damaged = { name: 7, label: { length: 30.4, wide: 0, id: 'x', items: [
    { type: 'text', x: 1, y: 2, size: 72, weight: 700, align: 'center' },
    { type: 'frame', inset: 12, thick: 0.0001, round: 0 },
    { type: 'script', run: 'me' },
    { type: 'picture', picture: 'gone', ratio: 1, method: 'photo', light: 0, x: 0, y: 0, w: 10, h: 10 },
    { id: 'i1', type: 'line', x: 24, y: NaN, w: 300, thick: 3 },
    { id: 'i2', type: 'line', x: 24, y: 9, w: 300, thick: 3, extra: 'dropped' },
  ] }, pictures: { gone: 'javascript:alert(1)' } };
  assert.deepEqual(unpack(JSON.stringify({ 's002-labels': 1, labels: [damaged, { name: 'no label' }] })), [
    { name: 'Label', label: { length: 30, wide: 0, items: [{ type: 'line', x: 24, y: 9, w: 300, thick: 3 }] }, pictures: {} },
  ]);
});
