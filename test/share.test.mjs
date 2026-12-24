import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateSync } from 'node:zlib';
import { pack, unpack } from '../web/file.js';
import { fitsLink, fromLink, toLink, toPage } from '../web/share.js';

const jam = { name: 'Erdbeer & “Süß” <b>', label: { length: 30, wide: 1, items: [
  { type: 'frame', inset: 12, thick: 6, round: 36, style: 'scallop' },
  { type: 'text', text: 'Strawberry jam\n🍓 2026', x: 180, y: 40, size: 72, weight: 700, align: 'center' },
  { type: 'design', design: 'jar', ratio: 1, turn: 1, x: 20, y: 30, w: 96, h: 96 },
  { type: 'qr', text: 'https://example.com', x: 200, y: 60, w: 180 },
] }, pictures: {} };
const linkOf = (text) => `https://schokoshake.github.io/s002-labels/#label=${deflateSync(text).toString('base64url')}&v=1`;

test('a label comes back from its link, and from the page that carries the link', async () => {
  const link = await toLink(pack([jam]));
  assert.ok(fitsLink(link), `${link.length} characters`);
  assert.match(link, /^https:\/\/schokoshake\.github\.io\/s002-labels\/#label=[\w-]+&v=1$/);
  assert.deepEqual(unpack(await fromLink(link)), [jam]);
  const page = toPage(jam.name, link);
  assert.ok(!page.includes('<b>'));
  assert.deepEqual(unpack(await fromLink(page)), [jam]);
});

test('a label with a picture is too large for a link and still comes back from its page', async () => {
  let seed = 7;
  const noise = Buffer.from(Array.from({ length: 150000 }, () => (seed = (seed * 16807) % 2147483647) & 255)).toString('base64');
  const photo = { ...jam, label: { ...jam.label, items: [{ type: 'picture', picture: 'k', ratio: 1, method: 'photo', light: 0, x: 0, y: 0, w: 99, h: 99 }] }, pictures: { k: `data:image/jpeg;base64,${noise}` } };
  const link = await toLink(pack([photo]));
  assert.ok(!fitsLink(link));
  assert.deepEqual(unpack(await fromLink(toPage('Photo', link))), [photo]);
});

test('a link that is cut, altered, newer or a bomb is refused', async () => {
  const link = await toLink(pack([jam]));
  for (const bad of [link.slice(0, -40), link.replace('&v=1', '').slice(0, -3), `${link.slice(0, 120)}${link[120] === 'A' ? 'B' : 'A'}${link.slice(121)}`, linkOf('x').replace('#label=', '#label=AAAA')]) {
    await assert.rejects(fromLink(bad), /damaged or cut short/);
  }
  await assert.rejects(fromLink(link.replace('v=1', 'v=2')), /newer version/);
  await assert.rejects(fromLink(linkOf('0'.repeat(20e6))), /damaged or cut short/);
  assert.equal(await fromLink('{"s002-labels":1}'), null);
});
