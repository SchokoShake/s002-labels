import { say } from './say.js';

/**
 * Labels as a file that leaves the device and comes back:
 * `{ "s002-labels": 1, labels: [{ name, label: { length, wide, items }, pictures }] }`, where `pictures` holds the
 * pictures the items name, as data URLs by their key.
 */
const number = (least, most) => (value) => typeof value === 'number' && value >= least && value <= most;
const oneOf = (...values) => (value) => values.includes(value);
const words = (value) => typeof value === 'string' && value.length <= 4000;
const place = number(-4800, 4800);
const span = number(1, 2400);
const thick = oneOf(3, 6, 14);
const ratio = number(0.01, 100);
const angle = (value) => value === undefined || number(0, 360)(value);

/** What an item of each type must hold to be drawn; a file is foreign, and one bad number can hang the page. */
const ITEMS = new Map(Object.entries({
  text: { text: words, x: place, y: place, size: span, weight: oneOf(400, 700, 900), align: oneOf('left', 'center', 'right'), angle },
  picture: { picture: words, ratio, method: oneOf('photo', 'pattern', 'solid'), light: number(-100, 100), x: place, y: place, w: span, h: span, angle },
  design: { design: words, ratio, turn: oneOf(0, 1, 2, 3), x: place, y: place, w: span, h: span, angle },
  frame: { inset: number(0, 288), thick, round: oneOf(0, 36), style: (value) => value === undefined || words(value) },
  line: { x: place, y: place, w: span, thick, angle },
  qr: { text: words, x: place, y: place, w: span, angle },
}));
/** A picture's address may only be a picture's own bytes; an SVG could hold more than that. */
const PICTURE = /^data:image\/(jpeg|png|webp|gif);base64,[\w+/]+=*$/;
const MOST_LABELS = 500;
const MOST_ITEMS = 200;

export const FILE_ENDING = '.s002.json';

/** The file's text for labels given as `{ name, label, pictures }`. */
export const pack = (labels) => JSON.stringify({ 's002-labels': 1, labels });

/**
 * Reads a file's text back into `{ name, label, pictures }`, keeping only what the page can draw: items of a kind
 * it knows with every value in range, and pictures that are pictures. Throws with words for the user when the
 * text is not such a file.
 */
export function unpack(text) {
  let file = null;
  try {
    file = JSON.parse(text);
  } catch {
    // Falls through to the same words as a file of another kind.
  }
  if (file?.['s002-labels'] !== 1 || !Array.isArray(file.labels)) throw new Error(say('This does not hold a label from this page.'));
  const labels = file.labels.slice(0, MOST_LABELS).filter((one) => Array.isArray(one?.label?.items) && number(10, 200)(one.label.length)).map(({ name, label, pictures }) => {
    const sent = new Map(Object.entries(pictures ?? {}).filter(([, address]) => typeof address === 'string' && PICTURE.test(address)));
    const items = label.items.slice(0, MOST_ITEMS)
      .filter((item) => ITEMS.has(item?.type) && Object.entries(ITEMS.get(item.type)).every(([field, fits]) => fits(item[field])))
      .filter((item) => item.type !== 'picture' || sent.has(item.picture))
      .map((item) => Object.fromEntries(['type', ...Object.keys(ITEMS.get(item.type))].filter((field) => item[field] !== undefined).map((field) => [field, item[field]])));
    const shown = [...sent].filter(([key]) => items.some((item) => item.picture === key));
    return { name: (typeof name === 'string' && name.trim().slice(0, 40)) || say('Label'), label: { length: Math.round(label.length), wide: label.wide ? 1 : 0, items }, pictures: Object.fromEntries(shown) };
  });
  if (!labels.length) throw new Error(say('This holds no label that this page can read.'));
  return labels;
}
