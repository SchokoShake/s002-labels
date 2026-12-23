import { HEART, LEAF, around, box, circle, place, poly, star } from './art.js';

/**
 * The frames' styles. `steps(W, H, t, r)` draws one into a box W by H dots from its top left corner, as art.js's
 * steps: `t` is the frame's thickness (3, 6 or 14 dots) and `r` the rounding of its corners, which only the styles
 * marked `round` follow. A style fits any box: corners keep their shape and the pieces between them are counted to
 * fit, never stretched out of shape. `deep(t)` is how far the style reaches inwards, where that is not `t`.
 */
export const BORDERS = new Map();
const add = (id, name, words, steps, more) => BORDERS.set(id, { id, name, words, steps, ...more });

const n = (value) => Math.round(value * 100) / 100;
/** The size of a style's pieces for a thickness: 4, 6 or 9 dots. */
const grain = (t) => Math.round(2.4 * Math.sqrt(t));
/** A fine line for a thickness: 3, 4 or 8 dots. */
const fine = (t) => Math.round(t / 2) + 1;
const pen = (t) => fine(t) + 1;

/** The box `d` inside the outer one as a path, its corners rounded by `r` at most. */
const ring = (W, H, d, r = 0) => box(d, d, W - 2 * d, H - 2 * d, n(Math.max(0, Math.min(r, W / 2 - d, H / 2 - d))));

/**
 * The sides of the box `d` inside the outer one, clockwise from the top: each `[length, point]`, where
 * `point(along, inwards)` is a place on the label.
 */
const sides = (W, H, d) => [
  [W - 2 * d, (s, i = 0) => [n(d + s), n(d + i)]],
  [H - 2 * d, (s, i = 0) => [n(W - d - i), n(d + s)]],
  [W - 2 * d, (s, i = 0) => [n(W - d - s), n(H - d - i)]],
  [H - 2 * d, (s, i = 0) => [n(d + i), n(H - d - s)]],
];

/** Cuts a length, less `margin` at both ends, into equal pieces about `pitch` long, or never longer: `[starts, piece]`. */
function pieces(length, pitch, margin = 0, never = false) {
  const fit = (length - 2 * margin) / pitch;
  const count = Math.max(1, never ? Math.ceil(fit - 0.01) : Math.round(fit));
  const step = (length - 2 * margin) / count;
  return [Array.from({ length: count }, (_, i) => margin + i * step), step];
}

/** Goes around the box `d` inside the outer one piece by piece: `each(point, start, piece, side)` gives a piece's path. */
const along = (W, H, d, pitch, each, margin = 0, never = false) => sides(W, H, d).map(([length, point], side) => {
  const [starts, step] = pieces(length, pitch, margin, never);
  return starts.map((s) => each(point, s, step, side)).join('');
}).join('');

/** One closed line around the box from pieces that each begin with `L` or `A` where the last one ended. */
const outline = (W, H, d, pitch, each, margin = 0, never = false) => `M${sides(W, H, d)[0][1](margin)}${along(W, H, d, pitch, each, margin, never)}z`;

/** Something at every corner of the box `d` inside the outer one: `each(point, before, beforeLength)` with the two sides that meet there. */
const corners = (W, H, d, each) => {
  const all = sides(W, H, d);
  return all.map(([, point], side) => each(point, all[(side + 3) % 4][1], all[(side + 3) % 4][0])).join('');
};

/** Dashes along the box `d` inside the outer one, one bent around each corner. */
function dashes(W, H, d, dash, pitch) {
  const all = sides(W, H, d);
  return all.map(([length, point], side) => {
    const [before, from] = all[(side + 3) % 4];
    const half = Math.min(dash, length, before) / 2;
    return `M${from(before - half)}L${point(0)}L${point(half)}${pieces(length, pitch)[0].slice(1).map((s) => `M${point(s - dash / 2)}L${point(s + dash / 2)}`).join('')}`;
  }).join('');
}

/**
 * The box `d` inside the outer one with corners rounded by `r`, walked clockwise from the top left: its length, and
 * for a distance along it the point there and the direction out of the box.
 */
function walk(W, H, d, r) {
  const [w, h, bend] = [W - 2 * d - 2 * r, H - 2 * d - 2 * r, (Math.PI * r) / 2];
  const legs = [[w, d + r, d, 1, 0], [h, W - d, d + r, 0, 1], [w, W - d - r, H - d, -1, 0], [h, d, H - d - r, 0, -1]];
  return [2 * (w + h) + 4 * bend, (s) => {
    for (const [length, x, y, ux, uy] of legs) {
      if (s <= length) return [x + ux * s, y + uy * s, uy, -ux];
      s -= length;
      if (s <= bend) {
        const [cos, sin] = [Math.cos(s / r), Math.sin(s / r)];
        const [ox, oy] = [uy * cos + ux * sin, uy * sin - ux * cos];
        return [x + ux * length - uy * r + ox * r, y + uy * length + ux * r + oy * r, ox, oy];
      }
      s -= bend;
    }
    return [d + r, d, 0, -1];
  }];
}

/** Lines one inside the other from the outer edge: weights and the gaps between them in turn. */
function stacked(id, name, words, weights) {
  add(id, name, words, (W, H, t, r) => {
    let d = 0;
    return weights(t).flatMap((weight, at) => {
      d += weight;
      return at % 2 ? [] : [['l', ring(W, H, d - weight / 2, r - (d - weight / 2 - weights(t)[0] / 2)), weight]];
    });
  }, { round: true, deep: (t) => weights(t).reduce((sum, weight) => sum + weight) });
}

const gap = (t) => fine(t) + 1;
const bold = (t) => Math.round(t * 1.3) + 1;
stacked('line', 'Line', 'plain simple box frame', (t) => [t]);
stacked('double', 'Double line', 'two twin', (t) => [fine(t), gap(t), fine(t)]);
stacked('bold-fine', 'Bold and fine', 'double thick thin classic', (t) => [bold(t), gap(t), fine(t)]);
stacked('fine-bold', 'Fine and bold', 'double thin thick classic', (t) => [fine(t), gap(t), bold(t)]);
stacked('triple', 'Triple line', 'three certificate classic', (t) => [fine(t), gap(t), t, gap(t), fine(t)]);

add('shadow', 'Shadow', 'drop box 3d cool', (W, H, t) => {
  const [w, s] = [pen(t), 2 * pen(t) + 2];
  return [['l', box(w / 2, w / 2, W - s - w, H - s - w), w], ['f', poly([W - s, s], [W, s], [W, H], [s, H], [s, H - s], [W - s, H - s])]];
}, { deep: (t) => 3 * pen(t) + 2 });

add('sketch', 'Sketch', 'hand drawn pencil doodle handmade', (W, H, t) => {
  const [u, d] = [grain(t), 2 * grain(t)];
  const pass = (bows) => sides(W, H, d).map(([length, point], side) => {
    const [over, bow, tilt] = bows[side];
    return `M${point(-over * u, tilt * u)}Q${point(length / 2, bow * u)} ${point(length + over * u, -tilt * u)}`;
  }).join('');
  return [['s', pass([[1.6, 0.4, 0.9], [1.2, -0.3, 0.8], [1.7, 0.5, 1], [1.1, -0.4, 0.9]]) + pass([[1, -0.5, -0.9], [1.7, 0.4, -1], [1.2, -0.3, -0.8], [1.6, 0.3, -0.9]]), pen(t)]];
}, { deep: (t) => 3.2 * grain(t) });

add('dashed', 'Dashes', 'dash broken coupon cut', (W, H, t) => [['l', dashes(W, H, t / 2, 3 * t + 3, 5 * t + 5), t]]);
add('dotted', 'Dots', 'dot points round beads', (W, H, t) => {
  const r = 0.75 * t + 0.75;
  return [['f', along(W, H, r, 4.4 * r, (point, s) => circle(...point(s), r))]];
}, { deep: (t) => 1.5 * t + 1.5 });
add('dash-dot', 'Dash and dot', 'dashes dots morse', (W, H, t) => {
  const pitch = 6 * t + 8;
  return [['l', dashes(W, H, t / 2, 3 * t + 3, pitch), t], ['f', along(W, H, t / 2, pitch, (point, s, step) => circle(...point(s + step / 2), 0.7 * t))]];
});
add('stitched', 'Stitched', 'sewn seam patch stitch handmade fabric', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  return [['l', ring(W, H, w / 2), w], ['l', dashes(W, H, 2.5 * w + 2, 2.4 * u, 4 * u), w]];
}, { deep: (t) => 3 * fine(t) + 2 });
add('links', 'Chain', 'links pills chain cool', (W, H, t) => {
  const [w, b] = [pen(t), 2 * grain(t) + 2];
  const path = dashes(W, H, b / 2, 3.5 * grain(t), 3.5 * grain(t) + b + w + 1);
  return [['s', path, b], ['e', path, b - 2 * w]];
}, { deep: (t) => 2 * grain(t) + 2 });
add('crosses', 'Crosses', 'x stitch cross kisses', (W, H, t) => {
  const [w, q] = [pen(t), 1.2 * grain(t)];
  return [['l', along(W, H, q + w / 2, 4.2 * grain(t), (point, s) => {
    const [x, y] = point(s);
    return `M${n(x - q)} ${n(y - q)}L${n(x + q)} ${n(y + q)}M${n(x + q)} ${n(y - q)}L${n(x - q)} ${n(y + q)}`;
  }), w]];
}, { deep: (t) => 2.4 * grain(t) + pen(t) });

add('notched', 'Notched corners', 'ticket plaque bitten vintage', (W, H, t) => {
  const [d, c] = [t / 2, n(Math.min(3 * grain(t) + t, W / 3, H / 3))];
  const bite = (x, y) => `A${c} ${c} 0 0 0 ${n(x)} ${n(y)}`;
  return [['l', `M${d + c} ${d}H${W - d - c}${bite(W - d, d + c)}V${H - d - c}${bite(W - d - c, H - d)}H${d + c}${bite(d, H - d - c)}V${d + c}${bite(d + c, d)}z`, t]];
});
add('cut', 'Cut corners', 'octagon chamfer bevel', (W, H, t) => {
  const [d, c] = [t / 2, Math.min(3 * grain(t) + t, W / 3, H / 3)];
  return [['l', poly([d + c, d], [W - d - c, d], [W - d, d + c], [W - d, H - d - c], [W - d - c, H - d], [d + c, H - d], [d, H - d - c], [d, d + c]), t]];
});
add('stepped', 'Stepped corners', 'deco art step plaque', (W, H, t) => {
  const [d, c] = [t / 2, Math.min(2.5 * grain(t) + t, W / 3, H / 3)];
  return [['l', `M${d + c} ${d}H${W - d - c}v${c}h${c}V${H - d - c}h${-c}v${c}H${d + c}v${-c}h${-c}V${d + c}h${c}z`, t]];
}, { deep: (t) => 2.5 * grain(t) + 2 * t });
add('corners', 'Corners only', 'brackets viewfinder camera crop', (W, H, t) => {
  const arm = Math.min(5 * grain(t) + t, W / 3, H / 3);
  return [['l', corners(W, H, t / 2, (point, from, before) => `M${from(before - arm)}L${point(0)}L${point(arm)}`), t]];
});
add('brackets', 'Brackets', 'square braces sides', (W, H, t) => {
  const [d, arm] = [t / 2, Math.min(3 * grain(t) + t, W / 4, H / 4)];
  return [['l', W >= H
    ? `M${d + arm} ${d}H${d}V${H - d}h${arm}M${W - d - arm} ${d}H${W - d}V${H - d}h${-arm}`
    : `M${d} ${d + arm}V${d}H${W - d}v${arm}M${d} ${H - d - arm}V${H - d}H${W - d}v${-arm}`, t]];
});
add('rules', 'Top and bottom', 'rules lines bars header', (W, H, t) => {
  const [b, w] = [bold(t), fine(t)];
  const y = b + gap(t) + w / 2;
  return [['l', `M0 ${b / 2}H${W}M0 ${H - b / 2}H${W}`, b], ['l', `M0 ${y}H${W}M0 ${H - y}H${W}`, w]];
}, { deep: (t) => bold(t) + gap(t) + fine(t) });
add('tag', 'Hang tag', 'price gift tag hole label', (W, H, t) => {
  const [d, c] = [t / 2, n(Math.min(Math.min(W, H) / 3.2, 5 * grain(t) + t))];
  const hole = Math.max(1.5 * grain(t), c / 3.5);
  return [['s', W >= H
    ? poly([d + c, d], [W - d, d], [W - d, H - d], [d + c, H - d], [d, H - d - c], [d, d + c]) + circle(n(d + c), n(H / 2), hole)
    : poly([d + c, d], [W - d - c, d], [W - d, d + c], [W - d, H - d], [d, H - d], [d, d + c]) + circle(n(W / 2), n(d + c), hole), t]];
}, { deep: (t) => 2 * t });
add('ticket', 'Ticket', 'coupon voucher admit notch', (W, H, t) => {
  const [d, q] = [t / 2, n(Math.min(Math.min(W, H) / 5, 3 * grain(t)))];
  return [['l', W >= H
    ? `M${d} ${d}H${W - d}V${H / 2 - q}A${q} ${q} 0 0 0 ${W - d} ${H / 2 + q}V${H - d}H${d}V${H / 2 + q}A${q} ${q} 0 0 0 ${d} ${H / 2 - q}z`
    : `M${d} ${d}H${W / 2 - q}A${q} ${q} 0 0 0 ${W / 2 + q} ${d}H${W - d}V${H - d}H${W / 2 + q}A${q} ${q} 0 0 0 ${W / 2 - q} ${H - d}H${d}z`, t]];
});
add('ribbon', 'Ribbon', 'banner swallowtail flag', (W, H, t) => {
  const [d, v] = [t, Math.min(Math.min(W, H) / 3, 4 * grain(t) + t)];
  return [['l', W >= H
    ? poly([d, d], [W - d, d], [W - d - v, H / 2], [W - d, H - d], [d, H - d], [d + v, H / 2])
    : poly([d, d], [W / 2, d + v], [W - d, d], [W - d, H - d], [W / 2, H - d - v], [d, H - d]), t]];
}, { deep: (t) => 2 * t });
add('pointer', 'Pointer', 'arrow sign signpost direction', (W, H, t) => {
  const [d, v] = [t, Math.min(W, H) / 2 - t];
  return [['l', W >= H
    ? poly([d, d], [W - d - v, d], [W - d, H / 2], [W - d - v, H - d], [d, H - d])
    : poly([d, d], [W - d, d], [W - d, H - d - v], [W / 2, H - d], [d, H - d - v]), t]];
}, { deep: (t) => 2 * t });

add('scallop', 'Scallops', 'cloud doily bumps cute round', (W, H, t) => {
  const [w, r] = [pen(t), 2.5 * grain(t)];
  const all = sides(W, H, r + w / 2);
  return [['s', `M${all[0][1](r)}${all.map(([length, point], side) => {
    const [starts, step] = pieces(length, 2 * r, r, true);
    return `${starts.map((s) => `A${n(step / 2)} ${n(step / 2)} 0 0 1 ${point(s + step)}`).join('')}A${r} ${r} 0 1 1 ${all[(side + 1) % 4][1](r)}`;
  }).join('')}z`, w]];
}, { deep: (t) => 2.5 * grain(t) + 2 * pen(t) });
add('stamp', 'Stamp', 'postage perforated bites vintage', (W, H, t) => {
  const w = pen(t);
  return [['s', outline(W, H, w / 2, 4 * grain(t), (point, s, step) => `A${n(step / 2)} ${n(step / 2)} 0 0 0 ${point(s + step)}`), w]];
}, { deep: (t) => 2 * grain(t) + pen(t) });
add('zigzag', 'Zigzag', 'pinked teeth triangle jagged cool', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', outline(W, H, w, 4 * u, (point, s, step) => `L${point(s + step / 2, 2 * u)}L${point(s + step)}`), w]];
}, { deep: (t) => 2 * grain(t) + 2 * pen(t) });
add('wave', 'Wave', 'wavy water curly soft', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const d = 1.2 * u + w / 2;
  const [length, where] = walk(W, H, d, Math.max(0, Math.min(4 * u, W / 2 - d, H / 2 - d)));
  const [count, turns] = [Math.ceil(length / 3), Math.max(4, Math.round(length / (6 * u)))];
  return [['s', `M${Array.from({ length: count }, (_, i) => {
    const [x, y, ox, oy] = where((i / count) * length);
    const out = 1.2 * u * Math.sin((i / count) * turns * 2 * Math.PI);
    return `${n(x + ox * out)} ${n(y + oy * out)}`;
  }).join('L')}z`, w]];
}, { deep: (t) => 2.4 * grain(t) + pen(t) });
add('castle', 'Battlements', 'castle square wave crenel key', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', outline(W, H, w / 2, 4 * u, (point, s, step) =>
    `L${point(s + step / 4)}L${point(s + step / 4, 2 * u)}L${point(s + (3 * step) / 4, 2 * u)}L${point(s + (3 * step) / 4)}L${point(s + step)}`), w]];
}, { deep: (t) => 2 * grain(t) + pen(t) });
add('teeth', 'Teeth', 'sawtooth triangles bunting spikes cool', (W, H, t) => [
  ['f', along(W, H, 0, 3.4 * grain(t), (point, s, step) => poly(point(s), point(s + step), point(s + step / 2, 2.4 * grain(t))))],
], { deep: (t) => 2.4 * grain(t) });
add('lace', 'Lace', 'doily scallop half rounds cute', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  return [['l', ring(W, H, w / 2), w], ['f', along(W, H, w, 3.6 * u, (point, s, step) =>
    `M${point(s + 0.08 * step)}A${n(0.42 * step)} ${n(0.42 * step)} 0 0 0 ${point(s + 0.92 * step)}z`)]];
}, { deep: (t) => 1.8 * grain(t) + fine(t) });

add('corner-dots', 'Corner dots', 'round knobs pins', (W, H, t) => {
  const r = 1.6 * grain(t);
  return [['l', ring(W, H, r), pen(t)], ['f', corners(W, H, r, (point) => circle(...point(0), r))]];
}, { deep: (t) => 3.2 * grain(t) });
add('corner-squares', 'Corner squares', 'knots deco blocks', (W, H, t) => {
  const [w, q] = [pen(t), 3.2 * grain(t)];
  const squares = corners(W, H, q / 2, (point) => box(point(0)[0] - q / 2 + w / 2, point(0)[1] - q / 2 + w / 2, q - w, q - w));
  return [['l', ring(W, H, q / 2), w], ['w', squares], ['l', squares, w]];
}, { deep: (t) => 3.2 * grain(t) });
add('loops', 'Corner loops', 'rings ears curly', (W, H, t) => {
  const [w, r] = [pen(t), 2 * grain(t)];
  const all = sides(W, H, r + w / 2);
  return [['s', `M${all[0][1](r)}${all.map(([length, point], side) => `L${point(length - r)}A${r} ${r} 0 1 1 ${all[(side + 1) % 4][1](r)}`).join('')}z`, w]];
}, { deep: (t) => 3 * grain(t) + 2 * pen(t) });
add('photo', 'Photo corners', 'triangles album mount', (W, H, t) => {
  const c = Math.min(6 * grain(t), W / 3, H / 3);
  return [['l', ring(W, H, 1.5 * grain(t)), pen(t)], ['f', corners(W, H, 0, (point, from, before) => poly(point(0), point(c), from(before - c)))]];
}, { deep: (t) => 3 * grain(t) });
add('fans', 'Corner fans', 'deco arcs quarter rounds', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', ring(W, H, w / 2) + corners(W, H, w / 2, (point, from, before) =>
    [2.6, 4.6].map((far) => `M${point(far * u)}A${n(far * u)} ${n(far * u)} 0 0 1 ${from(before - far * u)}`).join('')), w]];
}, { deep: (t) => 3 * grain(t) });
add('curls', 'Curls', 'scroll flourish swirl vintage fancy', (W, H, t) => {
  const [w, r] = [pen(t), 2.5 * grain(t)];
  const c = 3.4 * r;
  const curl = (point, s, way) => Array.from({ length: 29 }, (_, i) => {
    const [turned, shrunk] = [(i * 15 * Math.PI) / 180, r * (1 - (0.72 * i) / 28)];
    return point(s - way * shrunk * Math.sin(turned), r - shrunk * Math.cos(turned));
  }).join('L');
  return [['s', sides(W, H, w / 2).map(([length, point]) => (length < 2 * c + 2 * r
    ? `M${point(2.2 * r)}L${point(length - 2.2 * r)}`
    : `M${curl(point, c, 1)}M${point(c)}L${point(length - c)}L${curl(point, length - c, -1)}`)).join(''), w],
    ['f', corners(W, H, 1.1 * r, (point) => poly(...[0, 90, 180, 270].map((turn) => [point(0)[0] + n(0.7 * r * Math.cos((turn * Math.PI) / 180)), point(0)[1] + n(0.7 * r * Math.sin((turn * Math.PI) / 180))])))]];
}, { deep: (t) => 5.2 * grain(t) });

/** A fine line with a shape on a white patch at each corner. */
const cornered = (id, name, words, shape) => add(id, name, words, (W, H, t) => {
  const m = 5 * grain(t);
  return [['l', ring(W, H, m / 2), fine(t)], ['w', corners(W, H, m / 2, (point) => circle(...point(0), n(0.72 * m)))], ['f', corners(W, H, m / 2, (point) => shape(...point(0), m))]];
}, { deep: (t) => 6 * grain(t) });
/** A shape at every corner and at even steps between them. */
const chained = (id, name, words, shape, apart = 1.7) => add(id, name, words, (W, H, t) => {
  const m = 5 * grain(t);
  return [['f', along(W, H, m / 2, apart * m, (point, s) => shape(...point(s), m))]];
}, { deep: (t) => 5 * grain(t) });

const heart = (x, y, m) => place(HEART, x, y, m / 2);
const five = (x, y, m) => star(x, y, 5, m / 2, m / 4.2);
const flower = (x, y, m) => around(x, y, 5, 0.29 * m, (px, py) => circle(px, py, n(0.2 * m)));
const paw = (x, y, m) => place('M0 .1C.3 .1 .55 .45 .55 .7C.55 .95 .3 .9 0 .9C-.3 .9 -.55 .95 -.55 .7C-.55 .45 -.3 .1 0 .1Z', x, y, m / 2)
  + [[-0.68, -0.05, -25], [-0.25, -0.55, -8], [0.25, -0.55, 8], [0.68, -0.05, 25]].map(([px, py, turn]) => place('M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0C-1 -.55 -.55 -1 0 -1C.55 -1 1 -.55 1 0Z', x + (px * m) / 2, y + (py * m) / 2, [0.105 * m, 0.14 * m], turn)).join('');
const sparkle = (x, y, m) => star(x, y, 4, m / 2, m / 5.5);

cornered('corner-hearts', 'Corner hearts', 'love cute wedding', heart);
cornered('corner-stars', 'Corner stars', 'star cool award', five);
cornered('corner-flowers', 'Corner flowers', 'flower blossom cute garden', flower);
add('corner-leaves', 'Corner leaves', 'leaf sprig laurel garden natural', (W, H, t) => {
  const [u, d] = [grain(t), 2.6 * grain(t)];
  return [['l', ring(W, H, d), fine(t)], ['f', sides(W, H, d).map(([length, point], side) => {
    const long = Math.min(6 * u, length / 3);
    return place(LEAF, ...point(0.9 * u), long, side * 90) + place(LEAF, ...point(length - 0.9 * u), long, side * 90 + 180);
  }).join('') + corners(W, H, d, (point) => circle(...point(0), n(0.9 * u)))]];
}, { deep: (t) => 5.2 * grain(t) });

chained('hearts', 'Hearts', 'heart love cute valentine wedding', heart);
chained('stars', 'Stars', 'star night cool party', five);
chained('flowers', 'Flowers', 'flower blossom daisy cute garden', flower);
chained('paws', 'Paws', 'paw pet dog cat animal cute', paw, 1.9);
chained('diamonds', 'Diamonds', 'rhombus harlequin', (x, y, m) => poly([x, y - 0.36 * m], [x + 0.36 * m, y], [x, y + 0.36 * m], [x - 0.36 * m, y]), 1.15);
add('sparkles', 'Sparkles', 'sparkle twinkle shine magic cute', (W, H, t) => {
  const m = 5 * grain(t);
  return [['f', along(W, H, m / 2, 2.2 * m, (point, s, step) => sparkle(...point(s), m) + sparkle(...point(s + step / 2), 0.56 * m))]];
}, { deep: (t) => 5 * grain(t) });
add('beads', 'Beads', 'pearls dots big small necklace', (W, H, t) => {
  const u = grain(t);
  return [['f', along(W, H, 1.3 * u, 5.2 * u, (point, s, step) => circle(...point(s), n(1.3 * u)) + circle(...point(s + step / 2), n(0.65 * u)))]];
}, { deep: (t) => 2.6 * grain(t) });
add('snow', 'Snow', 'snowflake winter frost christmas frozen', (W, H, t) => {
  const [w, m] = [fine(t) + 0.5, 5 * grain(t)];
  return [['s', along(W, H, m / 2, 2 * m, (point, s) => [0, 60, 120].map((turn) => {
    const [dx, dy] = [(m / 2 - w / 2) * Math.cos((turn * Math.PI) / 180), (m / 2 - w / 2) * Math.sin((turn * Math.PI) / 180)];
    return `M${n(point(s)[0] - dx)} ${n(point(s)[1] - dy)}L${n(point(s)[0] + dx)} ${n(point(s)[1] + dy)}`;
  }).join('')), w], ['f', along(W, H, m / 2, 2 * m, (point, s, step) => circle(...point(s + step / 2), n(0.12 * m)))]];
}, { deep: (t) => 5 * grain(t) });
add('vine', 'Vine', 'leaves leaf branch garden plant natural', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  const d = 2.2 * u;
  const leaf = (point, s, out) => {
    const [x, y] = point(s);
    const [tx, ty] = point(s + 2.4 * u, out * 2.1 * u);
    return place(LEAF, x, y, Math.hypot(tx - x, ty - y), (Math.atan2(ty - y, tx - x) * 180) / Math.PI);
  };
  return [['l', ring(W, H, d), w], ['f', along(W, H, d, 6.4 * u, (point, s, step) => leaf(point, s + 0.1 * step, -1) + leaf(point, s + 0.55 * step, 1), 1.2 * u)]];
}, { deep: (t) => 4.4 * grain(t) });
add('chevrons', 'Chevrons', 'arrows direction cool', (W, H, t) => {
  const [w, q] = [pen(t), 1.5 * grain(t)];
  const mid = q + w / 2;
  return [['l', along(W, H, 0, 4 * q, (point, s, step) =>
    `M${point(s + step / 2 - q / 2, mid - q)}L${point(s + step / 2 + q / 2, mid)}L${point(s + step / 2 - q / 2, mid + q)}`, 2 * mid), w],
  ['f', corners(W, H, mid, (point) => box(point(0)[0] - q / 2, point(0)[1] - q / 2, q, q))]];
}, { deep: (t) => 3 * grain(t) + pen(t) });
add('checker', 'Checkers', 'chequered race flag squares cool', (W, H, t) => {
  const q = 2 * grain(t);
  return [['f', corners(W, H, 0, (point) => poly(point(0), point(q), point(q, q), point(0, q)) + poly(point(q, q), point(2 * q, q), point(2 * q, 2 * q), point(q, 2 * q)))
    + sides(W, H, 0).map(([length, point]) => {
      const count = Math.max(1, 2 * Math.round((length - 4 * q) / q / 2 - 0.5) + 1);
      const step = (length - 4 * q) / count;
      return Array.from({ length: count }, (_, i) => {
        const [s, row] = [2 * q + i * step, i % 2 ? q : 0];
        return poly(point(s, row), point(s + step, row), point(s + step, row + q), point(s, row + q));
      }).join('');
    }).join('')]];
}, { deep: (t) => 4 * grain(t) });
add('rope', 'Rope', 'twist stripes barber candy', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  const b = 3 * u;
  return [['l', ring(W, H, w / 2) + ring(W, H, b - w / 2), w],
    ['f', along(W, H, 0, 2.4 * u, (point, s, step) => poly(point(s, 0), point(s + step / 2, 0), point(s + step, b), point(s + step / 2, b)), b)
      + corners(W, H, 0, (point) => poly(point(0), point(b), point(b, b), point(0, b)))]];
}, { deep: (t) => 3 * grain(t) });

add('film', 'Film strip', 'movie cinema photo negative cool', (W, H, t) => {
  const [u, wide] = [grain(t), W >= H];
  const [b, q] = [5 * u, 2.4 * u];
  const [starts, step] = pieces(wide ? W : H, 4.4 * u);
  const holes = starts.map((s) => [(b - q) / 2, (wide ? H : W) - (b + q) / 2].map((far) => {
    const near = s + (step - q) / 2;
    return wide ? box(n(near), n(far), q, q, n(q / 4)) : box(n(far), n(near), q, q, n(q / 4));
  }).join('')).join('');
  return [['f', wide ? box(0, 0, W, b) + box(0, H - b, W, b) : box(0, 0, b, H) + box(W - b, 0, b, H)], ['w', holes]];
}, { deep: (t) => 5 * grain(t) });
add('polka', 'Dots on black', 'polka band bold white', (W, H, t) => {
  const b = 4.4 * grain(t);
  return [['l', ring(W, H, b / 2), b], ['w', along(W, H, b / 2, 3.6 * grain(t), (point, s) => circle(...point(s), n(1.05 * grain(t))))]];
}, { deep: (t) => 4.4 * grain(t) });
add('hearts-black', 'Hearts on black', 'heart band bold white love', (W, H, t) => {
  const b = 6 * grain(t);
  return [['l', ring(W, H, b / 2), b], ['w', along(W, H, b / 2, 6.5 * grain(t), (point, s) => heart(...point(s), 3.9 * grain(t)))]];
}, { deep: (t) => 6 * grain(t) });
