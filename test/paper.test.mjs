import assert from 'node:assert/strict';
import test from 'node:test';
import { takeRoll } from '../web/paper.js';
import { DOTS, packRows } from '../web/s002.js';

/** Where the print head puts the middle dot of a label at the settings' sideways position. */
function middleAt({ shift }) {
  const row = packRows(Array.from({ length: DOTS }, (_, x) => Number(x === DOTS / 2)), DOTS, shift);
  const at = row.findIndex(Boolean);
  return at * 8 + Math.clz32(row[at]) - 24;
}

test('picking a roll moves the printed dots to the middle of the vendor app\'s page: dot 283 on 57 mm, 292 on 53 mm', () => {
  const settings = { shift: 0 };
  assert.equal(middleAt(settings), 288);
  takeRoll(settings, 57);
  assert.equal(middleAt(settings), 283);
  takeRoll(settings, 53);
  assert.equal(middleAt(settings), 292);
});

test('a position set by hand stays at the first pick, and each roll keeps its own', () => {
  const settings = { shift: -12 };
  takeRoll(settings, 57);
  assert.equal(middleAt(settings), 276);
  takeRoll(settings, 53);
  settings.shift = -6;
  takeRoll(settings, 57);
  assert.equal(middleAt(settings), 276);
  takeRoll(settings, 53);
  assert.equal(middleAt(settings), 282);
});
