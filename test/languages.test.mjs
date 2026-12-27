import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BORDERS } from '../web/borders.js';
import { DESIGNS, GROUPS } from '../web/designs.js';
import { statusOf } from '../web/s002.js';

const web = new URL('../web/', import.meta.url);
const read = (name) => readFileSync(new URL(name, web), 'utf8');
const [, markup, script] = read('index.html').match(/([^]*)<script type="module">([^]*)<\/script>/);
/** All but the drawings and the printer's status, whose texts are looked up below. */
const scripts = [script, ...readdirSync(web).filter((name) => name.endsWith('.js') && !/^(designs|borders|pen-drawings|s002)\./.test(name)).map(read)].join('\n');

/** Every English text a person can meet: in the markup, handed to say() or later(), and in the library and the printer's status. */
const texts = new Set([
  ...[...markup.replace(/<style>[^]*<\/style>/, '').matchAll(/>([^<>]+)<|(?:aria-label|placeholder)="([^"]+)"/g)].map(([, text, attribute]) => (text ?? attribute).trim()).filter((text) => /\p{L}/u.test(text)),
  ...[...scripts.matchAll(/\b(?:say|later)\(('(?:[^'\\]|\\.)*')/g)].map(([, literal]) => Function(`return ${literal}`)()),
  ...Object.values(GROUPS),
  ...statusOf([0, 0, 0, 0, 0, 0, 0, 0xff, 0xff]).stops,
]);
const values = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

for (const file of readdirSync(new URL('languages/', web))) {
  const { default: table } = await import(new URL(`languages/${file}`, web));
  test(`${table.name} has every text of the page and every name of the library`, () => {
    assert.deepEqual([...texts].filter((text) => !table.texts[text]?.trim()), [], 'texts without a translation');
    assert.deepEqual(Object.keys(table.texts).filter((text) => !texts.has(text)), [], 'translations of texts that are gone');
    for (const text of texts) assert.deepEqual(values(table.texts[text]), values(text), text);
    for (const [kind, all] of Object.entries({ designs: DESIGNS, borders: BORDERS })) {
      assert.deepEqual([...all.keys()].filter((id) => !(table[kind][id]?.length === 2 && table[kind][id].every(Boolean))), [], `${kind} without a name and search words`);
    }
  });
}

/** A string that begins like a sentence is one to read, unless it is a line of the printer's log or a name the browser gives. */
test('a script says every sentence through say()', () => {
  const lines = scripts.replace(/\b(?:say|later)\('(?:[^'\\]|\\.)*'/g, '').split('\n').filter((line) => !/\bnote\(|name: '/.test(line));
  assert.deepEqual(lines.flatMap((line) => line.match(/(?<![!=]== )['"`]\p{Lu}\p{Ll}.*/gu) ?? []), []);
  assert.deepEqual(scripts.match(/\bsay\((?!')[^()]*'.*/g) ?? [], [], 'a text that say() does not get directly is one the tests cannot find');
});
