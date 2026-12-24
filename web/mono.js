const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

/** Brightness of each pixel of canvas image data, 0 black to 255 white; a see-through pixel shows the white paper. */
export function brightness(rgba) {
  const gray = new Uint8ClampedArray(rgba.length / 4);
  for (let at = 0, from = 0; at < gray.length; at++, from += 4) {
    const ink = 255 - (0.299 * rgba[from] + 0.587 * rgba[from + 1] + 0.114 * rgba[from + 2]);
    gray[at] = 255 - (ink * rgba[from + 3]) / 255;
  }
  return gray;
}

/**
 * Turns brightness into dots, 1 = black, `width` to a row. 'solid' cuts at middle grey. 'photo' hands each dot's
 * error on to the dots after it (Floyd–Steinberg), so greys become scattered dots. 'pattern' compares with a fixed
 * 8 × 8 grid (Bayer), so greys become a regular weave. `lighter`, −100 to 100, brightens or darkens first. Where
 * `inside` is given and 0 there is no picture: that stays white and takes no part.
 */
export function toDots(gray, width, method = 'solid', lighter = 0, inside = null) {
  const dots = new Uint8Array(gray.length);
  const level = method === 'photo' ? Float32Array.from(gray) : gray;
  for (let at = 0; at < level.length; at++) {
    if (inside && !inside[at]) continue;
    const x = at % width;
    const cut = method === 'pattern' ? (BAYER[(Math.floor(at / width) & 7) * 8 + (x & 7)] + 0.5) * 4 : 128;
    const value = level[at] + lighter * 1.28;
    dots[at] = value < cut ? 1 : 0;
    if (method !== 'photo') continue;
    const error = value - (dots[at] ? 0 : 255);
    if (x + 1 < width) level[at + 1] += (error * 7) / 16;
    if (x > 0) level[at + width - 1] += (error * 3) / 16;
    level[at + width] += (error * 5) / 16;
    if (x + 1 < width) level[at + width + 1] += error / 16;
  }
  return dots;
}

/** Turns dots a quarter turn clockwise: a label laid out along the roll prints with its left edge first. */
export function turned(dots, width) {
  const height = dots.length / width;
  const out = new Uint8Array(dots.length);
  for (let at = 0; at < dots.length; at++) out[(at % width) * height + height - 1 - Math.floor(at / width)] = dots[at];
  return out;
}
