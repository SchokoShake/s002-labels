/**
 * QR codes, written here from the standard (ISO/IEC 18004): text as UTF-8 bytes, versions 1 to 29, which is as many
 * squares as the print head can print large enough for a phone, and the three weaker levels of error correction.
 */
const LEVELS = {
  L: { bits: 1, check: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30], blocks: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14] },
  M: { bits: 0, check: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28], blocks: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28] },
  Q: { bits: 3, check: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30], blocks: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38] },
};
/** Empty squares a reader needs around a code. */
export const QUIET = 4;

const EXP = new Uint8Array(510);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x > 127 ? 0x11d : 0);
}
const times = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** The Reed-Solomon check bytes of a block. */
function checkBytes(data, count) {
  let divisor = [1];
  for (let i = 0; i < count; i++) divisor = [...divisor, 0].map((value, at) => value ^ (at ? times(divisor[at - 1], EXP[i]) : 0));
  const rest = new Uint8Array(count);
  for (const byte of data) {
    const factor = byte ^ rest[0];
    rest.copyWithin(0, 1);
    rest[count - 1] = 0;
    for (let i = 0; i < count; i++) rest[i] ^= times(divisor[i + 1], factor);
  }
  return rest;
}

/** Where the small alignment patterns have their middles, along either side. */
function middles(version) {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.ceil((4 * version + 4) / (2 * count - 2)) * 2;
  return [6, ...Array.from({ length: count - 1 }, (_, i) => 4 * version + 10 - step * (count - 2 - i))];
}

/** How many bytes a version holds, data and check bytes together. */
function room(version) {
  const small = middles(version).length;
  const free = (16 * version + 128) * version + 64 - (small && (25 * small - 10) * small - 55) - (version > 6 ? 36 : 0);
  return free >> 3;
}

const lead = (version) => (version < 10 ? 2 : 3);
const holds = (version, { check, blocks }) => room(version) - check[version - 1] * blocks[version - 1];

/** The bytes in the order they are drawn: the data cut into blocks, and the blocks and their check bytes interleaved. */
function woven(bytes, version, { check, blocks }) {
  const data = new Uint8Array(holds(version, { check, blocks }));
  const bits = [0b0100, ...(version < 10 ? [] : [bytes.length >> 12, (bytes.length >> 8) & 15]), (bytes.length >> 4) & 15, bytes.length & 15, ...Array.from(bytes, (byte) => [byte >> 4, byte & 15]).flat(), 0];
  bits.forEach((half, at) => { if (at >> 1 < data.length) data[at >> 1] |= at % 2 ? half : half << 4; });
  for (let at = (bits.length + 1) >> 1, pad = 0xec; at < data.length; at++, pad ^= 0xec ^ 0x11) data[at] = pad;
  const count = blocks[version - 1];
  const short = Math.floor(data.length / count);
  const longer = count - (data.length % count);
  let from = 0;
  const parts = Array.from({ length: count }, (_, i) => data.subarray(from, from += short + (i >= longer ? 1 : 0)));
  const checks = parts.map((part) => checkBytes(part, check[version - 1]));
  return [
    ...Array.from({ length: short + 1 }, (_, i) => parts.filter((part) => i < part.length).map((part) => part[i])),
    ...Array.from({ length: check[version - 1] }, (_, i) => checks.map((part) => part[i])),
  ].flat();
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** A number followed by the rest of its division, as the format and version fields carry it. */
function guarded(value, bits, divisor) {
  let rest = value << bits;
  for (let at = 31 - Math.clz32(rest); at >= bits; at = 31 - Math.clz32(rest)) rest ^= divisor << (at - bits);
  return (value << bits) | rest;
}

function drawn(bytes, version, level) {
  const size = 4 * version + 17;
  const grid = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const set = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    grid[y * size + x] = dark ? 1 : 0;
    fixed[y * size + x] = 1;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const rings = (x, y, reach, dark) => {
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) set(x + dx, y + dy, dark(Math.max(Math.abs(dx), Math.abs(dy))));
  };
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) rings(x, y, 4, (far) => far !== 2 && far !== 4);
  const small = middles(version);
  for (const x of small) {
    for (const y of small) if (!(x === 6 && y === 6) && !(x === 6 && y === small.at(-1)) && !(x === small.at(-1) && y === 6)) rings(x, y, 2, (far) => far !== 1);
  }
  const format = (mask) => {
    const bits = guarded((level << 3) | mask, 10, 0x537) ^ 0x5412;
    const bit = (at) => (bits >> at) & 1;
    for (let i = 0; i < 6; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, 1);
  };
  format(0);
  if (version > 6) {
    const bits = guarded(version, 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const [far, near] = [size - 11 + (i % 3), Math.floor(i / 3)];
      set(far, near, (bits >> i) & 1);
      set(near, far, (bits >> i) & 1);
    }
  }
  let next = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    const upwards = ((right + 1) & 2) === 0;
    for (let i = 0; i < size; i++) {
      const y = upwards ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (fixed[y * size + x]) continue;
        grid[y * size + x] = ((bytes[next >> 3] ?? 0) >> (7 - (next & 7))) & 1;
        next++;
      }
    }
  }
  const flip = (mask) => {
    for (let at = 0; at < grid.length; at++) if (!fixed[at] && MASKS[mask](at % size, Math.floor(at / size))) grid[at] ^= 1;
  };
  let best = [Infinity];
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    format(mask);
    const marks = penalty(grid, size);
    if (marks < best[0]) best = [marks, mask];
    flip(mask);
  }
  flip(best[1]);
  format(best[1]);
  return { size, grid };
}

/** The standard's marks against a pattern that is hard to read: long runs, blocks, look-alikes of the corners, and too much of one colour. */
function penalty(grid, size) {
  let marks = 0;
  let dark = 0;
  for (const [along, across] of [[1, size], [size, 1]]) {
    for (let line = 0; line < size; line++) {
      let run = 0;
      let seen = 0;
      for (let i = 0; i < size; i++) {
        const value = grid[line * across + i * along];
        run = i && value === grid[line * across + (i - 1) * along] ? run + 1 : 1;
        if (run === 5) marks += 3;
        else if (run > 5) marks++;
        seen = ((seen << 1) | value) & 0x7ff;
        if (i > 9 && (seen === 0x05d || seen === 0x5d0)) marks += 40;
      }
    }
  }
  for (let at = 0; at < grid.length; at++) {
    dark += grid[at];
    if (at % size < size - 1 && at < grid.length - size && grid[at] === grid[at + 1] && grid[at] === grid[at + size] && grid[at] === grid[at + size + 1]) marks += 3;
  }
  return marks + 10 * Math.floor(Math.abs(dark / grid.length - 0.5) * 20);
}

const made = new Map();
/** The code for a text as `{ size, grid }`, a side's number of squares and the squares row by row (1 = dark), or null when the text is too long. */
export function encode(text, level) {
  const key = level + text;
  if (!made.has(key)) {
    const bytes = new TextEncoder().encode(text);
    const version = LEVELS[level].check.findIndex((_, i) => bytes.length + lead(i + 1) <= holds(i + 1, LEVELS[level])) + 1;
    if (made.size > 60) made.clear();
    made.set(key, version ? drawn(woven(bytes, version, LEVELS[level]), version, LEVELS[level].bits) : null);
  }
  return made.get(key);
}

/** The fewest dots a square may have for a phone to read it: 4 are a third of a millimetre. */
export const LEAST_DOTS = 4;
const GOOD_DOTS = 5;

/**
 * The code that reads best in a square of `room` dots, quiet zone included: the strongest correction that still leaves
 * squares of 5 dots, and otherwise the one with the largest squares. Adds `dots`, how many a square is wide.
 */
export function fitted(text, room) {
  const all = ['Q', 'M', 'L'].map((level) => encode(text, level)).filter(Boolean)
    .map((code) => ({ ...code, dots: Math.max(1, Math.floor(room / (code.size + 2 * QUIET))) }));
  return all.find((code) => code.dots >= GOOD_DOTS) ?? all.reduce((best, code) => (best && best.dots >= code.dots ? best : code), null);
}

/** How many dots wide a text's code must be for a phone to read it, or null when it is too long for any label. */
export function smallest(text) {
  const code = encode(text, 'L');
  return code && LEAST_DOTS * (code.size + 2 * QUIET);
}
