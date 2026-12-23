/**
 * Shapes for the library's drawings. A drawing is a list of steps `[how, path, width]` with the path in SVG's path
 * words: 'f' fills black, 'w' fills white, 's' draws a black line with round ends, 'e' a white one, and 'l' a black
 * line with square ends and sharp corners. Lines are 4 wide unless the step says otherwise.
 */
const n = (value) => Math.round(value * 100) / 100;

/** The point `r` away from a middle, `degrees` clockwise from pointing right. */
export const at = (cx, cy, r, degrees) => [n(cx + r * Math.cos((degrees * Math.PI) / 180)), n(cy + r * Math.sin((degrees * Math.PI) / 180))];

export const oval = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
export const circle = (cx, cy, r) => oval(cx, cy, r, r);

export function box(x, y, w, h, r = 0) {
  if (!r) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  const turn = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}${turn(r, r)}v${n(h - 2 * r)}${turn(-r, r)}h${n(2 * r - w)}${turn(-r, -r)}v${n(2 * r - h)}${turn(r, -r)}z`;
}

export const poly = (...points) => `M${points.join('L')}z`;

/** A star of `points` tips; `turn` is the direction of the first tip. */
export const star = (cx, cy, points, outer, inner, turn = -90) =>
  poly(...Array.from({ length: 2 * points }, (_, i) => at(cx, cy, i % 2 ? inner : outer, turn + (i * 180) / points)));

/** Part of a circle's line, clockwise from one direction to another. */
export function arc(cx, cy, r, from, to) {
  return `M${at(cx, cy, r, from)}A${r} ${r} 0 ${(to - from + 360) % 360 > 180 ? 1 : 0} 1 ${at(cx, cy, r, to)}`;
}

/** `count` straight lines around a middle, each from `near` to `far` away from it. */
export const rays = (cx, cy, count, near, far, turn = -90) =>
  Array.from({ length: count }, (_, i) => `M${at(cx, cy, near, turn + (i * 360) / count)}L${at(cx, cy, far, turn + (i * 360) / count)}`).join('');

/** `count` copies of a shape around a middle: `each(x, y, degrees)` draws the one at that point. */
export const around = (cx, cy, count, r, each, turn = -90) =>
  Array.from({ length: count }, (_, i) => each(...at(cx, cy, r, turn + (i * 360) / count), turn + (i * 360) / count)).join('');

export const dot = (x, y) => `M${x} ${y}h.01`;

/**
 * Moves a path that has only M, L, C, Q and Z in whole coordinates to a middle, scaled and turned clockwise.
 * `scale` may be a pair, across and down.
 */
export function place(path, cx, cy, scale = 1, degrees = 0) {
  if (/[^MLCQZ\d\s.,-]/.test(path)) throw new Error(`place cannot move this path: ${path}`);
  const [sx, sy] = [scale].flat().concat(scale);
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return path.replace(/(-?\d*\.?\d+)[ ,](-?\d*\.?\d+)/g, (_, x, y) => `${n(cx + x * sx * cos - y * sy * sin)} ${n(cy + x * sx * sin + y * sy * cos)}`);
}

/** Shapes two across around their middle, for `place`. */
export const HEART = 'M0 .9C-.35 .6 -1 .15 -1 -.35C-1 -.75 -.7 -.95 -.45 -.95C-.2 -.95 -.05 -.8 0 -.6C.05 -.8 .2 -.95 .45 -.95C.7 -.95 1 -.75 1 -.35C1 .15 .35 .6 0 .9Z';
export const ROUND = 'M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0C-1 -.55 -.55 -1 0 -1C.55 -1 1 -.55 1 0Z';
/** A leaf from its stalk at the middle to its tip, one long, pointing right. */
export const LEAF = 'M0 0C.25 -.42 .7 -.4 1 0C.7 .4 .25 .42 0 0Z';
/** A drop two high, its tip on top. */
export const DROP = 'M0 -1C.25 -.5 .7 -.1 .7 .32C.7 .72 .38 1 0 1C-.38 1 -.7 .72 -.7 .32C-.7 -.1 -.25 -.5 0 -1Z';
