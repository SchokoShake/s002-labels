import { language, say } from './say.js';

/**
 * A label as a link that carries it, so that nothing is stored on any server: the file's text (see file.js),
 * compressed, behind the page's public address. The part after # never leaves the browser. `v` counts the ways of
 * writing it, and keeps the link from ending in a character that a messenger takes for punctuation.
 */
const HOME = 'https://schokoshake.github.io/s002-labels/';
/** Messengers cut longer links or show them as plain text. */
const LONGEST = 2000;
/** What a link or a file may unfold to, in bytes: more than a device keeps for the page, and too little to fill its memory. */
const MOST = 12e6;

const SHAPE = /#label=([\w-]+)(?:&(?:amp;)?v=(\d+))?/;

export async function toLink(text) {
  const packed = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  let letters = '';
  for (let at = 0; at < packed.length; at += 8192) letters += String.fromCharCode(...packed.subarray(at, at + 8192));
  return `${HOME}#label=${btoa(letters).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}&v=1`;
}

export const fitsLink = (link) => link.length <= LONGEST;

/** The file's text out of a link, or out of a page that holds one. Null when there is none, and an error when it is damaged. */
export async function fromLink(link) {
  const [, letters, version] = link.match(SHAPE) ?? [];
  if (!letters) return null;
  if (Number(version ?? 1) > 1) throw new Error(say('This label comes from a newer version of this page. Reload the page and try again.'));
  try {
    const packed = Uint8Array.from(atob(letters.replace(/-/g, '+').replace(/_/g, '/')), (letter) => letter.charCodeAt(0));
    const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    const parts = [];
    let size = 0;
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.length;
      if (size > MOST) {
        reader.cancel().catch(() => {});
        throw new Error();
      }
      parts.push(part.value);
    }
    return await new Blob(parts).text();
  } catch {
    throw new Error(say('This link is damaged or cut short. Ask for it again, or for a file.'));
  }
}

export const PAGE_ENDING = '.s002.html';

/** A label too large for a link, as a page that opens the link by itself: phones hand on .html files, but not .json. */
export function toPage(name, link) {
  const shown = name.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);
  return `<!doctype html><html lang="${language()}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${shown}</title>
<body style="font: 1.2rem/1.5 system-ui, sans-serif; margin: 2rem"><p>${say('“{name}” is a label for the S002 sticker printer.', { name: shown })}</p>
<p><a href="${link.replace('&', '&amp;')}">${say('Open the label')}</a></p>
<script>location.replace(document.links[0].href)</script>
`;
}
