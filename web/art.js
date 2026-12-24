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

/** A polygon whose corners are rounded, each by `r` or as much as its sides allow. */
export function round(r, ...points) {
  const toward = ([x, y], [tx, ty]) => {
    const far = Math.hypot(tx - x, ty - y);
    const by = Math.min(r, far / 2) / far;
    return `${n(x + (tx - x) * by)} ${n(y + (ty - y) * by)}`;
  };
  return `M${points.map((point, i) => `${toward(point, points.at(i - 1))}Q${point.slice(0, 2).join(' ')} ${toward(point, points[(i + 1) % points.length])}`).join('L')}z`;
}

/** A line that curves through its points; a point given as `[x, y, 1]` stays a corner. */
export function curve(...points) {
  return through(points, (i) => points[Math.min(points.length - 1, Math.max(0, i))], points.length - 1);
}
/** The same, closed. */
export const soft = (...points) => `${through(points, (i) => points[(i + points.length) % points.length], points.length)}z`;
function through(points, get, count) {
  const handle = (i, way, reach) => {
    const [[ax, ay], [x, y, sharp], [bx, by]] = [get(i - 1), get(i), get(i + 1)];
    const far = Math.hypot(bx - ax, by - ay);
    return sharp || !far ? `${n(x)} ${n(y)}` : `${n(x + (way * reach * (bx - ax)) / far)} ${n(y + (way * reach * (by - ay)) / far)}`;
  };
  return `M${n(points[0][0])} ${n(points[0][1])}${Array.from({ length: count }, (_, i) => {
    const [from, to] = [get(i), get(i + 1)];
    const reach = 0.37 * Math.hypot(to[0] - from[0], to[1] - from[1]);
    return `C${handle(i, 1, reach)} ${handle(i + 1, -1, reach)} ${n(to[0])} ${n(to[1])}`;
  }).join('')}`;
}
/** A closed curve that is the same on both sides of x = 24, given by its right half from top to bottom. */
export const twin = (...points) => soft(...points, ...points.filter(([x]) => x !== 24).reverse().map(([x, y, sharp]) => [48 - x, y, sharp]));

const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, Z: 0 };
/**
 * Moves a path to a middle, scaled and turned clockwise. `scale` may be a pair, across and down; a path with arcs
 * takes a pair only to mirror it, as `[-1, 1]` does.
 */
export function place(path, cx, cy, scale = 1, degrees = 0) {
  const [sx, sy] = [scale].flat().concat(scale);
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const move = (px, py) => `${n(cx + px * sx * cos - py * sy * sin)} ${n(cy + px * sx * sin + py * sy * cos)}`;
  let [x, y, startX, startY] = [0, 0, 0, 0];
  return [...path.matchAll(/([MLHVCQAZ])([^MLHVCQAZ]*)/gi)].map(([, word, rest]) => {
    const kind = word.toUpperCase();
    const from = word === kind ? 0 : 1;
    const numbers = rest.match(/-?\d*\.?\d+(e-?\d+)?/gi)?.map(Number) ?? [];
    if (kind === 'Z') {
      [x, y] = [startX, startY];
      return 'Z';
    }
    let out = '';
    for (let i = 0; i < numbers.length; i += TAKES[kind]) {
      const part = numbers.slice(i, i + TAKES[kind]);
      const [ox, oy] = [from * x, from * y];
      if (kind === 'A') {
        const [rx, ry, tilt, large, sweep] = part;
        [x, y] = [ox + part[5], oy + part[6]];
        out += `A${n(rx * Math.abs(sx))} ${n(ry * Math.abs(sx))} ${n((sx * sy < 0 ? -tilt : tilt) + degrees)} ${large} ${sx * sy < 0 ? 1 - sweep : sweep} ${move(x, y)}`;
      } else if (kind === 'H' || kind === 'V') {
        [x, y] = kind === 'H' ? [ox + part[0], y] : [x, oy + part[0]];
        out += `L${move(x, y)}`;
      } else {
        const points = Array.from({ length: part.length / 2 }, (_, at) => [ox + part[2 * at], oy + part[2 * at + 1]]);
        [x, y] = points.at(-1);
        out += `${kind === 'M' && i ? 'L' : kind}${points.map((point) => move(...point)).join(' ')}`;
        if (kind === 'M' && !i) [startX, startY] = [x, y];
      }
    }
    return out;
  }).join('');
}

/** Shapes two across around their middle, for `place`. */
export const HEART = 'M0 .9C-.35 .6 -1 .15 -1 -.35C-1 -.75 -.7 -.95 -.45 -.95C-.2 -.95 -.05 -.8 0 -.6C.05 -.8 .2 -.95 .45 -.95C.7 -.95 1 -.75 1 -.35C1 .15 .35 .6 0 .9Z';
export const ROUND = 'M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0C-1 -.55 -.55 -1 0 -1C.55 -1 1 -.55 1 0Z';
/** A leaf from its stalk at the middle to its tip, one long, pointing right. */
export const LEAF = 'M0 0C.25 -.42 .7 -.4 1 0C.7 .4 .25 .42 0 0Z';
/** A drop two high, its tip on top. */
export const DROP = 'M0 -1C.25 -.5 .7 -.1 .7 .32C.7 .72 .38 1 0 1C-.38 1 -.7 .72 -.7 .32C-.7 -.1 -.25 -.5 0 -1Z';
/** A twinkle with four hollow sides. */
export const SPARK = 'M0 -1C.1 -.35 .35 -.1 1 0C.35 .1 .1 .35 0 1C-.1 .35 -.35 .1 -1 0C-.35 -.1 -.1 -.35 0 -1Z';
