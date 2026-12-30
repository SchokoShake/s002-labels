import assert from 'node:assert/strict';
import test from 'node:test';
import { messagesForConnection } from '../web/s002.js';

const bars = [];
const arrows = [];
const pen = {
  fillRect: (x, y, width, height) => bars.push({ x, y, width, height }),
  fill: ({ path }) => arrows.push(Number(path.match(/^M\S+ (\S+?)l/)[1])),
  fillText() {},
  getImageData: (x, y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
};
globalThis.Path2D = class { constructor(path) { this.path = path; } };
globalThis.OffscreenCanvas = class { getContext() { return pen; } };
const { calibrationStrip } = await import('../web/render.js');

test('for two feeds the printer gets two feed messages, and the strip\'s arrow points at the line of each', () => {
  for (const [mm, low] of [[10, 120], [20, 240]]) {
    const [[, message]] = messagesForConnection().feed(mm * 12);
    assert.deepEqual([...message.subarray(5, 7)], [low, 0]);
    bars.length = arrows.length = 0;
    const { height } = calibrationStrip(24, mm * 12, {});
    const line = bars.find(({ x, y }) => x === 30 && y + 1 === height - 1 - (mm * 12 - 24));
    assert.equal(arrows[0], line.y + line.height / 2);
  }
});
