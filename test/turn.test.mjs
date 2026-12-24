import assert from 'node:assert/strict';
import test from 'node:test';
import { aligner } from '../web/snap.js';
import { boundsOf, carry, setAngle, toStraight, twist } from '../web/turn.js';

const spot = (degrees, far) => [far * Math.cos((degrees * Math.PI) / 180), far * Math.sin((degrees * Math.PI) / 180)];
const near = (one, other) => one.forEach((value, at) => assert.ok(Math.abs(value - other[at]) < 1e-9, `${one} is not ${other}`));

test('what two fingers touch stays under them', () => {
  const [from, to] = [[[10, 20], [110, 20]], [[40, 50], [40, 250]]];
  const way = { by: 2, turn: twist(from)(to), pin: from[0], to: to[0] };
  near(carry(from[0], way), to[0]);
  near(carry(from[1], way), to[1]);
});

test('fingers that go round and round turn an item on, and it rests on each right angle', () => {
  const item = { angle: 350 };
  const turned = twist([[0, 0], spot(170, 80)]);
  const straight = aligner(toStraight(item), 6);
  const seen = [];
  for (let by = 0; by <= 400; by += 2) {
    const now = {};
    setAngle(now, item.angle + straight.move(turned([[0, 0], spot(170 + by, 80)]))[0]);
    seen.push(now.angle ?? 0);
  }
  for (const right of [0, 90, 180, 270]) assert.ok(seen.filter((angle) => angle === right).length > 2, `${right}°`);
  seen.slice(1).forEach((angle, at) => assert.ok((angle - seen[at] + 360) % 360 <= 2.1, `${seen[at]} to ${angle}`));
});

test('an item on its side lies on whole dots, and one that is turned back has no angle', () => {
  assert.deepEqual(boundsOf({ x: 24, y: 9, w: 301, h: 3 }, { x: 24, y: 9, angle: 90 }), { x: 21, y: 9, w: 3, h: 301 });
  const item = { angle: 90 };
  setAngle(item, 359.96);
  assert.deepEqual(item, {});
  setAngle(item, -0.1);
  assert.deepEqual(item, { angle: 359.9 });
});
