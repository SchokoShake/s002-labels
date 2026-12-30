import assert from 'node:assert/strict';
import test from 'node:test';

let bars = [];
let numbers = [];
const pen = {
  fillRect: (x, y, width, height) => bars.push({ x, y, width, height }),
  fillText: (text, x, y) => numbers.push({ text, y }),
  getImageData: (x, y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
};
globalThis.OffscreenCanvas = class { getContext() { return pen; } };
const { calibrationStrip } = await import('../web/render.js');

test('whatever a label is fed, the number at the tear-off edge is what is missing to feed it up to there', () => {
  for (const fed of [24, 120, 200, 312, 480]) {
    for (const edge of [96, 120, 144]) {
      bars = [];
      numbers = [];
      const { height } = calibrationStrip(24, fed);
      const atEdge = height - 1 - (edge - 24);
      const lines = bars.filter(({ x, y, width }) => x === 30 && width > 30 && y > 270).map(({ y }) => y + 1);
      const line = lines.reduce((best, y) => (Math.abs(y - atEdge) < Math.abs(best - atEdge) ? y : best));
      const { text } = numbers.find(({ y }) => y === line - 13);
      assert.ok(Math.abs(fed + Number(text.replace('−', '-')) * 12 - edge) <= 6, `fed ${fed}, edge at ${edge}, the strip says ${text}`);
    }
  }
});
