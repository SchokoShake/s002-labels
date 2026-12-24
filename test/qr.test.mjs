import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { LEAST_DOTS, QUIET, encode, fitted, smallest } from '../web/qr.js';

/** Two independent readers, jsQR and ZXing, read the codes these stand for. A changed one needs reading back again. */
test('codes are the ones that readers have read back', () => {
  const { size, grid } = encode('https://example.com', 'M');
  const rows = Array.from({ length: size }, (_, y) => parseInt([...grid.slice(y * size, (y + 1) * size)].join(''), 2).toString(36));
  assert.equal(rows.join(' '), 'jtvun a5nb5 ekual ek0nx el1lp a6ts1 jvfy7 1fk0 etv24 5zhk2 jkisr h81nl 8wkbb jeh4a a8nej bbkkx d0zqs 29zs jtn4n a7ggq el4hh ejye7 el9n1 a5f3t jvuv3');
  const all = createHash('sha256');
  for (const level of ['L', 'M', 'Q']) for (let length = 1; length < 1626; length += 29) all.update(encode('Grüße 1'.repeat(300).slice(0, length), level)?.grid ?? 'too long');
  assert.equal(all.digest('hex').slice(0, 16), 'c30e21aa51320ddd');
});

test('a code fills the room it gets with whole dots, as strong as its size allows', () => {
  const link = 'https://example.com';
  assert.equal(smallest(link), 132);
  assert.equal(fitted(link, smallest(link)).dots, LEAST_DOTS);
  assert.ok(fitted(link, smallest(link) - 1).dots < LEAST_DOTS);
  for (const room of [132, 180, 300, 576]) {
    const { size, dots } = fitted(link, room);
    assert.ok(Number.isInteger(dots) && dots * (size + 2 * QUIET) <= room);
  }
  assert.equal(fitted('x'.repeat(100), 180).size, encode('x'.repeat(100), 'L').size);
  assert.equal(fitted('x'.repeat(100), 576).size, encode('x'.repeat(100), 'Q').size);
  assert.equal(fitted('x'.repeat(4000), 576), null);
  assert.equal(smallest('x'.repeat(4000)), null);
});
