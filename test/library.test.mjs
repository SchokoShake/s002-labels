import assert from 'node:assert/strict';
import test from 'node:test';
import { BORDERS } from '../web/borders.js';
import { DESIGNS, GROUPS } from '../web/designs.js';
import published from './published.json' with { type: 'json' };

/** A path a browser draws in full: SVG stops at the first word it cannot read, without a complaint. */
const drawable = ([how, path]) => 'fwsel'.includes(how) && /^M[\dA-Za-z\s.,-]+$/.test(path) && !/NaN|undefined|Infinity/.test(path);

test('every design is in a group of the library and can be drawn', () => {
  for (const design of DESIGNS.values()) {
    assert.ok(design.group in GROUPS, `${design.id} is in no group`);
    assert.ok(design.steps.length && design.steps.every(drawable), `${design.id} has a step that cannot be drawn`);
  }
});

test('every border can be drawn on labels from the smallest to the longest, in each thickness', () => {
  for (const border of BORDERS.values()) {
    for (const [width, height] of [[552, 96], [96, 552], [2376, 552], [552, 2376], [336, 336]]) {
      for (const thick of [3, 6, 14]) {
        const steps = border.steps(width, height, thick, 36);
        assert.ok(steps.length && steps.every(drawable), `${border.id} at ${width} × ${height}, ${thick} thick`);
      }
    }
  }
});

/** Labels on people's devices, in files and in links name them; new ones are added to the list, none leave it. */
test('every design and border that a label may name is still there, and as wide for its height', () => {
  for (const [ratio, ids] of Object.entries(published.designs)) {
    for (const id of ids.split(' ')) {
      const [width, height] = DESIGNS.get(id)?.size ?? [];
      assert.equal((height / width).toFixed(3), ratio, id);
    }
  }
  for (const id of published.borders.split(' ')) assert.ok(BORDERS.has(id), id);
});
