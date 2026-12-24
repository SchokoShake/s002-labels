import assert from 'node:assert/strict';
import test from 'node:test';
import { changeOf, historyIn } from '../web/history.js';

/** Stands in for the browser's storage, with room for so many characters. */
class Room {
  #most;
  constructor(most = Infinity) { this.#most = most; }
  getItem(key) { return this[key] ?? null; }
  removeItem(key) { delete this[key]; }
  setItem(key, value) {
    const others = Object.keys(this).filter((one) => one !== key).reduce((sum, one) => sum + one.length + this[one].length, 0);
    if (others + key.length + value.length > this.#most) throw new Error('QuotaExceededError');
    this[key] = value;
  }
}

test('later states stay until a new change, for each label by itself and after a reload', () => {
  const room = new Room();
  const start = () => historyIn(room, () => 'jam tea');
  let steps = start();
  steps.open('jam', 'a');
  for (const state of ['b', 'c', 'd', 'e']) steps.add(state);
  assert.equal(steps.go(steps.at - 3), 'b');
  steps.open('tea', '1');
  steps.add('2');
  steps = start();
  steps.clean();
  steps.open('jam', 'b');
  assert.deepEqual([steps.states, steps.at], [['a', 'b', 'c', 'd', 'e'], 1]);
  assert.equal(steps.go(3), 'd');
  steps.add('new');
  assert.deepEqual([steps.states, steps.at], [['a', 'b', 'c', 'd', 'new'], 4]);
  steps.open('tea', 'changed by an older page');
  assert.deepEqual([steps.states, steps.at], [['1', '2', 'changed by an older page'], 2]);
  for (let count = 1; count <= 100; count++) steps.add(`${count} more`);
  assert.deepEqual([steps.states[steps.at], steps.states.length], ['100 more', 61]);
});

test('a full device gives up the oldest history, never a picture that can still be shown, and nothing in vain', () => {
  const room = new Room(1000);
  let labels = 'jam tea pie';
  const steps = historyIn(room, () => labels);
  const now = Date.now;
  let clock = 0;
  Date.now = () => clock++;
  try {
    room.setItem('s002.picture.old', 'x'.repeat(200));
    room.setItem('s002.picture.kept', 'x'.repeat(200));
    for (const [label, state] of [['tea', 'with old'], ['pie', 'with kept'], ['jam', 'plain']]) {
      steps.open(label, state);
      steps.add(`${label} now`);
    }
    const before = { ...room };
    assert.equal(steps.put('s002.picture.huge', 'x'.repeat(1000)), false);
    assert.deepEqual({ ...room }, before);

    labels += ' new';
    assert.equal(steps.put('s002.picture.new', 'x'.repeat(500)), true);
    assert.deepEqual(Object.keys(room).sort(), ['s002.history.jam', 's002.history.pie', 's002.picture.kept', 's002.picture.new']);

    labels = 'jam new';
    steps.clean();
    assert.deepEqual(Object.keys(room).sort(), ['s002.history.jam', 's002.picture.new']);

    assert.equal(steps.put('s002.labels', 'x'.repeat(450)), true);
    assert.deepEqual([steps.states, steps.at, steps.stale], [['jam now'], 0, false]);
  } finally {
    Date.now = now;
  }
});

test('a change is named by what the user did, not by what followed from it', () => {
  const text = { id: 't', type: 'text', text: 'Jam', x: 288, y: 60, size: 72 };
  const state = (length, ...items) => JSON.stringify({ length, wide: 0, items });
  assert.equal(changeOf(state(20, text), state(24, { ...text, size: 200, y: 40 })), 'Text resized');
  assert.equal(changeOf(state(20, text), state(40, { ...text, y: 180 })), '40 mm long');
  assert.equal(changeOf(state(20, text), state(20, { ...text, x: 24, align: 'left' })), 'Text aligned');
  assert.equal(changeOf(state(20, text), state(20)), 'Text deleted');
});
