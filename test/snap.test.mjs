import assert from 'node:assert/strict';
import test from 'node:test';
import { aligner } from '../web/snap.js';

const path = (drag, steps) => steps.map((by) => drag.move(by)[0]);

test('an item rests on a line it reaches and moves on from it without a jump, so places just beside the line can be reached', () => {
  const drag = aligner([100], 10);
  assert.deepEqual(path(drag, [50, 98]), [50, 98], 'before the line the item is under the finger: no pull towards the line');
  assert.deepEqual(drag.move(103), [100, 100], 'it stops on the line it has reached');
  assert.deepEqual(path(drag, [108, 113, 95]), [100, 100, 100], 'and rests there while the finger travels less than the hold');
  assert.deepEqual(path(drag, [114, 115, 120]), [101, 102, 107], 'then it goes on from the line, one dot for one dot');
});

test('a fast finger passes a line without stopping', () => {
  assert.deepEqual(path(aligner([100], 10), [60, 140, 180]), [60, 140, 180]);
});

test('an item that starts on a line stays on it through small movements and leaves it without a jump', () => {
  const drag = aligner([0, 200], 10);
  assert.deepEqual(path(drag, [4, -7, 10]), [0, 0, 0]);
  assert.deepEqual(path(drag, [11, 12]), [1, 2]);
  assert.deepEqual(drag.move(3), [0, 0], 'and comes to rest again when it is brought back');
});
