import { DROP, HEART, LEAF, ROUND, around, box, circle, place, poly, round, soft, star } from './art.js?v=2';
import { DAISY_FRAME } from './pen-drawings.js?v=3';

/**
 * The frames' styles. `steps(W, H, t, r)` draws one into a box W by H dots from its top left corner, as art.js's
 * steps: `t` is the frame's thickness (3, 6 or 14 dots) and `r` the rounding of its corners, which only the styles
 * marked `round` follow. A style fits any box: corners keep their shape and the pieces between them are counted to
 * fit, never stretched out of shape. `deep(t, W, H)` is how far the style reaches inwards, where that is not `t`.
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

/** A soft wave along the box `d` inside the outer one, from its edge to `high` inwards and back; `inner` starts it inside. */
function ripple(W, H, d, high, pitch, inner = false) {
  const m = high + pitch / 4;
  const [low, top] = inner ? [high, 0] : [0, high];
  const all = sides(W, H, d);
  return `M${all[0][1](m, low)}${all.map(([length, point], side) => {
    const [starts, step] = pieces(length, pitch, m);
    return `${starts.map((s) => `C${point(s + 0.19 * step, low)} ${point(s + 0.31 * step, top)} ${point(s + 0.5 * step, top)}C${point(s + 0.69 * step, top)} ${point(s + 0.81 * step, low)} ${point(s + step, low)}`).join('')}A${n(m - low)} ${n(m - low)} 0 0 1 ${all[(side + 1) % 4][1](m, low)}`;
  }).join('')}z`;
}

/** Slanted stripes in a band `b` wide around the box, bent around corners of `r` on its inside; `lean` and `part` are shares of the pitch. */
function slants(W, H, b, r, pitch, lean, part) {
  const [length, where] = walk(W, H, b, Math.max(0, Math.min(r, W / 2 - b, H / 2 - b)));
  const [starts, step] = pieces(length, pitch);
  const put = (s, out) => {
    const [x, y, ox, oy] = where((s + length) % length);
    return `${n(x + ox * out)} ${n(y + oy * out)}`;
  };
  const across = [0, 0.25, 0.5, 0.75, 1];
  return starts.map((s) => `M${[...across.map((far) => put(s + far * lean * step, far * b)), ...across.map((far) => put(s + (part + (1 - far) * lean) * step, (1 - far) * b))].join('L')}z`).join('');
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
  const [w, b, u] = [pen(t), 2 * grain(t) + 2, grain(t)];
  return [
    ['l', ring(W, H, b / 2), w],
    ...sides(W, H, b / 2).flatMap(([length, point]) => pieces(length, 9 * u, 3 * u)[0].flatMap((s, _, all) => {
      const step = (length - 6 * u) / all.length;
      const path = `M${point(s + step / 2 - 1.7 * u)}L${point(s + step / 2 + 1.7 * u)}`;
      return [['s', path, b], ['e', path, b - 2 * w]];
    })),
    ...sides(W, H, b / 2).flatMap(([, point]) => [['f', circle(...point(0), n(b / 2 + 1))], ['w', circle(...point(0), n(b / 2 + 1 - w))]]),
  ];
}, { deep: (t) => 2 * grain(t) + 3 });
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
  return [['l', outline(W, H, w / 2, 5 * grain(t), (point, s, step) => {
    const r = n(0.3 * step);
    return `L${point(s + 0.2 * step)}A${r} ${r} 0 0 0 ${point(s + 0.8 * step)}L${point(s + step)}`;
  }), w]];
}, { deep: (t) => 1.5 * grain(t) + pen(t) });
add('zigzag', 'Zigzag', 'pinked teeth triangle jagged cool', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', outline(W, H, w, 4 * u, (point, s, step) => `L${point(s + step / 2, 2 * u)}L${point(s + step)}`), w]];
}, { deep: (t) => 2 * grain(t) + 2 * pen(t) });
add('wave', 'Wave', 'wavy water curly soft', (W, H, t) => [['s', ripple(W, H, pen(t) / 2, 2.4 * grain(t), 7 * grain(t)), pen(t)]], { deep: (t) => 2.4 * grain(t) + pen(t) });
add('castle', 'Battlements', 'castle square wave crenel key', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', outline(W, H, w / 2, 4 * u, (point, s, step) =>
    `L${point(s + step / 4)}L${point(s + step / 4, 2 * u)}L${point(s + (3 * step) / 4, 2 * u)}L${point(s + (3 * step) / 4)}L${point(s + step)}`, 2.4 * u), w]];
}, { deep: (t) => 2 * grain(t) + pen(t) });
add('teeth', 'Teeth', 'sawtooth triangles spikes cool', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  return [['l', ring(W, H, w / 2), w], ['f', along(W, H, w - 1, 3 * u, (point, s, step) => poly(point(s), point(s + step), point(s + step / 2, 2.4 * u)), 1.8 * u)]];
}, { deep: (t) => 2.4 * grain(t) + fine(t) });
add('lace', 'Lace', 'doily scallop crochet cute wedding', (W, H, t) => {
  const [w, r] = [fine(t), 2.2 * grain(t)];
  const dots = (size) => corners(W, H, r, (point) => circle(...point(0), n(1.15 * size))) + along(W, H, r, 2.1 * r, (point, s, step) => (s ? circle(...point(s), n((size * step) / (2.1 * r))) : ''));
  return [['f', dots(r)], ['l', ring(W, H, 1.6 * r), n(1.2 * r)], ['w', dots(0.45 * r)], ['l', ring(W, H, n(2.2 * r + 1.4 * w)), w]];
}, { deep: (t) => 5 * grain(t) + 2 * fine(t) });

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
const flower = (x, y, m) => around(x, y, 5, 0.29 * m, (px, py) => circle(px, py, n(0.21 * m)));
const paw = (x, y, m) => place('M0 .1C.3 .1 .55 .45 .55 .7C.55 .95 .3 .9 0 .9C-.3 .9 -.55 .95 -.55 .7C-.55 .45 -.3 .1 0 .1Z', x, y, m / 2)
  + [[-0.68, -0.05, -25], [-0.25, -0.55, -8], [0.25, -0.55, 8], [0.68, -0.05, 25]].map(([px, py, turn]) => place('M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0C-1 -.55 -.55 -1 0 -1C.55 -1 1 -.55 1 0Z', x + (px * m) / 2, y + (py * m) / 2, [0.105 * m, 0.14 * m], turn)).join('');
const sparkle = (x, y, m) => star(x, y, 4, m / 2, m / 5.5);

cornered('corner-hearts', 'Corner hearts', 'love cute wedding', heart);
cornered('corner-stars', 'Corner stars', 'star cool award', five);
cornered('corner-flowers', 'Corner flowers', 'flower blossom cute garden', flower);
add('corner-leaves', 'Corner leaves', 'leaf sprig laurel garden natural', (W, H, t) => {
  const [u, d] = [grain(t), 2.6 * grain(t)];
  const leaf = (point, turn, long) => place(LEAF, ...point(0), [long, 0.72 * long], turn);
  return [['l', ring(W, H, d), fine(t)], ['f', corners(W, H, d, (point) => circle(...point(0), n(0.9 * u)))],
    ...sides(W, H, d).flatMap(([, point], side) => [-20, 45, 110].map((turn) => ['f', leaf(point, side * 90 + turn, turn === 45 ? 5.4 * u : 6.4 * u)]))];
}, { deep: (t) => 6 * grain(t) });

chained('hearts', 'Hearts', 'heart love cute valentine wedding', heart);
chained('stars', 'Stars', 'star night cool party', five);
chained('flowers', 'Flowers', 'flower blossom daisy cute garden', flower);
chained('paws', 'Paws', 'paw pet dog cat animal cute', paw, 1.9);
add('diamonds', 'Diamonds', 'rhombus harlequin classic', (W, H, t) => {
  const m = 4 * grain(t);
  const rhomb = ([x, y], q) => poly([x, n(y - q)], [n(x + q), y], [x, n(y + q)], [n(x - q), y]);
  return [['f', along(W, H, m / 2, 1.8 * m, (point, s, step) => rhomb(point(s), m / 2) + rhomb(point(s + step / 2), 0.2 * m))]];
}, { deep: (t) => 4 * grain(t) });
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
add('rope', 'Rope', 'twist stripes barber cord', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  const b = 3 * u;
  return [['l', ring(W, H, w / 2, b + 2 * u) + ring(W, H, b - w / 2, 2 * u + w), w], ['f', slants(W, H, b, 2 * u, 2.4 * u, 0.4, 0.42)]];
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

/** Steps for a band of drawings with black and white parts: `shapes` in turn, each `shape(x, y, size, turn)`, `apart` in sizes. */
const parade = (id, name, words, apart, ...shapes) => add(id, name, words, (W, H, t) => {
  const m = 5 * grain(t);
  return sides(W, H, m / 2).flatMap(([length, point], side) => {
    const [starts, step] = pieces(length, apart * shapes.length * m);
    return starts.flatMap((s) => shapes.flatMap((shape, i) => shape(...point(s + (i * step) / shapes.length), m, side * 90)));
  });
}, { deep: (t) => 5 * grain(t) });
/** The box with only two or more of its corners decorated: `each(x, y, turn)` draws one with its sides running right and down. */
const nooks = (W, H, d, which, each) => which.flatMap((side) => each(...sides(W, H, d)[side][1](0), side * 90));
/** The place `right` and `down` from a point once both are turned clockwise. */
const turned = (x, y, right, down, degrees) => {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return [n(x + right * cos - down * sin), n(y + right * sin + down * cos)];
};

add('dots-inside', 'Line and dots', 'classic pearl simple', (W, H, t) => {
  const w = pen(t);
  return [['l', ring(W, H, w / 2), w], ['f', along(W, H, n(2.6 * w + 1), 4.4 * w, (point, s) => circle(...point(s), n(0.8 * w)))]];
}, { deep: (t) => 3.6 * pen(t) });
add('vintage', 'Vintage label', 'classic jar apothecary old plaque', (W, H, t) => {
  const [a, w] = [bold(t), fine(t)];
  const c = Math.min(3.4 * grain(t) + a, W / 4, H / 4);
  const bitten = (d) => {
    const q = n(Math.max(1, c + a / 2 - d + (d > a ? 2 * d - a : 0)));
    const e = n(d + Math.sqrt(Math.max(0, q * q - (d - a / 2) ** 2)));
    const r = q;
    return `M${e} ${d}H${n(W - e)}A${r} ${r} 0 0 0 ${n(W - d)} ${e}V${n(H - e)}A${r} ${r} 0 0 0 ${n(W - e)} ${n(H - d)}H${e}A${r} ${r} 0 0 0 ${d} ${n(H - e)}V${e}A${r} ${r} 0 0 0 ${e} ${d}z`;
  };
  return [['l', bitten(a / 2), a], ['l', bitten(n(a + gap(t) + w / 2)), w]];
}, { deep: (t) => bold(t) + gap(t) + fine(t) });
add('deco', 'Art deco', 'stepped elegant twenties gatsby', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  return [0, 1, 2].map((i) => {
    const [d, c] = [n(w / 2 + i * 1.5 * u), n(Math.min((5 - 1.5 * i) * u, W / 4, H / 4))];
    return ['l', `M${n(d + c)} ${d}H${n(W - d - c)}v${c}h${c}V${n(H - d - c)}h${-c}v${c}H${n(d + c)}v${-c}h${-c}V${n(d + c)}h${c}z`, w];
  }).concat([['f', corners(W, H, 1.4 * u, (point) => circle(...point(0), n(1.2 * u)))]]);
}, { deep: (t) => 5.4 * grain(t) });
add('picture', 'Picture frame', 'painting gallery wood carved', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  const b = 5.4 * u;
  return [['l', ring(W, H, w / 2) + ring(W, H, b - w / 2), w], ['l', corners(W, H, 0, (point) => `M${point(0)}L${point(b, b)}`), w],
    ['f', along(W, H, b / 2, 4.4 * u, (point, s, step) => circle(...point(s + step / 2), n(0.8 * u)), 0.6 * b)]];
}, { deep: (t) => 5.4 * grain(t) });
add('greek', 'Greek key', 'meander maze antique classic', (W, H, t) => {
  const [w, q] = [fine(t), 1.3 * grain(t)];
  const d = 3 * q + w / 2;
  return [['l', ring(W, H, d) + along(W, H, d, 4 * q, (point, s, step) => {
    const x = s + (step - 2.6 * q) / 2;
    return `M${point(x)}L${point(x, -3 * q)}L${point(x + 2.6 * q, -3 * q)}L${point(x + 2.6 * q, -1.4 * q)}L${point(x + 1.2 * q, -1.4 * q)}`;
  }), w], ['l', corners(W, H, d - 1.8 * q, (point) => box(point(0)[0] - q, point(0)[1] - q, 2 * q, 2 * q)), w]];
}, { deep: (t) => 3.9 * grain(t) + fine(t) });
add('braid', 'Braid', 'plait waves twist cord', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  return [['s', ripple(W, H, w / 2, 3 * u, 7 * u) + ripple(W, H, w / 2, 3 * u, 7 * u, true), w],
    ['f', sides(W, H, w / 2).map(([length, point]) => {
      const [starts] = pieces(length, 7 * u, 4.75 * u);
      return starts.map((s) => circle(...point(s, 1.5 * u), n(0.6 * u))).join('') + circle(...point(length - 4.75 * u, 1.5 * u), n(0.6 * u));
    }).join('')]];
}, { deep: (t) => 3 * grain(t) + fine(t) });
add('aztec', 'Aztec', 'tribal boho pattern diamonds triangles', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const [b, mid] = [5 * u, 2.5 * u];
  const rhomb = (point, s, q) => poly(point(s - q, mid), point(s, mid - q), point(s + q, mid), point(s, mid + q));
  const band = (each) => along(W, H, 0, 5 * u, each, b);
  return [['l', ring(W, H, w / 2) + ring(W, H, b - w / 2), w],
    ['f', band((point, s, step) => rhomb(point, s + step / 2, 1.7 * u)) + band((point, s) => poly(point(s - 1.2 * u, 0), point(s + 1.2 * u, 0), point(s, 1.9 * u)) + poly(point(s - 1.2 * u, b), point(s + 1.2 * u, b), point(s, b - 1.9 * u)))],
    ['w', band((point, s, step) => rhomb(point, s + step / 2, 0.75 * u))],
    ['f', corners(W, H, 0, (point) => poly(point(w, w), point(b - w, w), point(w, b - w)))]];
}, { deep: (t) => 5 * grain(t) });
add('woven', 'Woven check', 'gingham checked picnic cloth kitchen jam houndstooth', (W, H, t) => {
  const q = 1.7 * grain(t);
  const block = (point, s, row, wide, high) => poly(point(s, row), point(s + wide, row), point(s + wide, row + high), point(s, row + high));
  const full = (point, s, row, step) => block(point, s, row, step, q);
  const half = (point, s, row, step) => block(point, s, row, step / 2, q / 2) + block(point, s + step / 2, row + q / 2, step / 2, q / 2);
  return [['f', sides(W, H, 0).map(([length, point]) => {
    const count = Math.max(1, 2 * Math.round((length - 6 * q) / q / 2 - 0.5) + 1);
    const step = (length - 6 * q) / count;
    const cell = (i, wide, s) => [0, 1, 2].map((row) => (i % 2 && row % 2 ? '' : (i % 2 || row % 2 ? half : full)(point, s, row * q, wide))).join('');
    return Array.from({ length: 3 }, (_, i) => cell(i, q, i * q)).join('') + Array.from({ length: count }, (_, i) => cell(i + 3, step, 3 * q + i * step)).join('');
  }).join('')]];
}, { deep: (t) => 5.1 * grain(t) });
add('candy', 'Candy cane', 'christmas stripes sweet barber', (W, H, t) => {
  const [u, w] = [grain(t), fine(t)];
  const b = 3.6 * u;
  return [['l', ring(W, H, w / 2, b + 4 * u) + ring(W, H, b - w / 2, 4 * u + w), w], ['f', slants(W, H, b, 4 * u, 5 * u, 0.5, 0.42)]];
}, { deep: (t) => 3.6 * grain(t) });
add('hazard', 'Hazard stripes', 'warning tape danger builder cool', (W, H, t) => {
  const b = 3.4 * grain(t);
  return [['f', along(W, H, 0, 4.4 * grain(t), (point, s, step) => poly(point(s + 0.5 * step), point(s + step), point(s + 0.5 * step, b), point(s, b)), b)
    + corners(W, H, 0, (point) => poly(point(0), point(b), point(0, b)))]];
}, { deep: (t) => 3.4 * grain(t) });
add('pixels', 'Pixels', 'game retro eight bit computer cool', (W, H, t) => {
  const q = Math.round(1.1 * grain(t));
  return [['f', box(3 * q, 0, W - 6 * q, q) + box(3 * q, H - q, W - 6 * q, q) + box(0, 3 * q, q, H - 6 * q) + box(W - q, 3 * q, q, H - 6 * q)
    + corners(W, H, 0, (point) => poly(point(q, q), point(3 * q, q), point(3 * q, 2 * q), point(2 * q, 2 * q), point(2 * q, 3 * q), point(q, 3 * q)))
    + corners(W, H, 3 * q, (point) => poly(point(0), point(q), point(q, q), point(0, q)))]];
}, { deep: (t) => 4 * grain(t) });
add('barbed', 'Barbed wire', 'fence rock cool spikes', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', ring(W, H, 1.8 * u), w], ['s', along(W, H, 1.8 * u, 8 * u, (point, s, step) => {
    const at = s + step / 2;
    return `M${point(at - u, -1.4 * u)}L${point(at + u, 1.4 * u)}M${point(at + u, -1.4 * u)}L${point(at - u, 1.4 * u)}`;
  }), w]];
}, { deep: (t) => 3.6 * grain(t) });

/** The rounded box from `top` down, its upper corners `left` and `right` as path pieces that lead clockwise into its top side. */
const shaped = (W, H, d, top, r, upper) => `M${d} ${n(top + r)}${upper}V${n(H - d - r)}A${n(r)} ${n(r)} 0 0 1 ${n(W - d - r)} ${n(H - d)}H${n(d + r)}A${n(r)} ${n(r)} 0 0 1 ${d} ${n(H - d - r)}z`;
const soften = (W, H, most) => n(Math.max(1, Math.min(most, W / 4, H / 4)));
add('cat', 'Cat', 'ears pet kitten animal cute', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, top, r] = [w / 2, 5.4 * u, soften(W, H, 5 * u)];
  const put = (x, y, flip) => `${n(flip ? W - x : x)} ${n(y)}`;
  const inner = (flip) => `M${put(2.2 * u, 6 * u, flip)}L${put(2 * u, 2.7 * u, flip)}L${put(5.2 * u, 5 * u, flip)}z`;
  return [['s', shaped(W, H, d, top, r, `L${put(d + 0.3 * u, d + 0.9 * u)}Q${put(d + 0.4 * u, d)} ${put(d + 1.3 * u, d + 0.5 * u)}L${put(8 * u, top)}H${n(W - 8 * u)}L${put(d + 1.3 * u, d + 0.5 * u, true)}Q${put(d + 0.4 * u, d, true)} ${put(d + 0.3 * u, d + 0.9 * u, true)}L${put(d, top + r, true)}`), w], ['f', inner(false) + inner(true)]];
}, { deep: (t) => 6 * grain(t) });
add('bear', 'Bear', 'ears teddy animal cute baby', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const a = 4 * u;
  const [d, r] = [0.57 * a + w / 2, 0.8 * a];
  const low = soften(W, H, 5 * u);
  const middle = n(d + 0.236 * a);
  return [['s', `M${n(d)} ${n(d + a)}A${r} ${r} 0 1 1 ${n(d + a)} ${n(d)}H${n(W - d - a)}A${r} ${r} 0 1 1 ${n(W - d)} ${n(d + a)}V${n(H - w / 2 - low)}A${low} ${low} 0 0 1 ${n(W - d - low)} ${n(H - w / 2)}H${n(d + low)}A${low} ${low} 0 0 1 ${n(d)} ${n(H - w / 2 - low)}z`, w],
    ['f', circle(middle, middle, n(0.36 * a)) + circle(n(W - middle), middle, n(0.36 * a))]];
}, { deep: (t) => 4 * grain(t) });
add('bunny', 'Bunny', 'ears rabbit easter animal cute', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, top, r] = [w / 2, 7.4 * u, soften(W, H, 5 * u)];
  const ear = (x, wide, from, to) => `C${n(x - 1.7 * wide)} ${n(from - 0.55 * (from - to))} ${n(x - wide)} ${n(to)} ${n(x)} ${n(to)}C${n(x + wide)} ${n(to)} ${n(x + 1.7 * wide)} ${n(from - 0.55 * (from - to))}`;
  const [left, right] = [W / 2 - 3.2 * u, W / 2 + 3.2 * u];
  const inner = (x) => `M${n(x - 0.5 * u)} ${n(top - 0.4 * u)}${ear(x, 0.9 * u, top - 0.4 * u, 1.7 * u)} ${n(x + 0.5 * u)} ${n(top - 0.4 * u)}z`;
  return [['s', shaped(W, H, d, top, r, `A${r} ${r} 0 0 1 ${n(d + r)} ${top}H${n(left - 1.6 * u)}${ear(left, 2 * u, top, d)} ${n(left + 1.6 * u)} ${top}H${n(right - 1.6 * u)}${ear(right, 2 * u, top, d)} ${n(right + 1.6 * u)} ${top}H${n(W - d - r)}A${r} ${r} 0 0 1 ${n(W - d)} ${n(top + r)}`), w], ['f', inner(left) + inner(right)]];
}, { deep: (t) => 7.4 * grain(t) });
add('cloud', 'Cloud', 'sky soft dream puffy cute baby', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, c] = [2.4 * u + w / 2, 3.8 * u];
  const all = sides(W, H, d);
  return [['s', `M${all[0][1](c)}${all.map(([length, point], side) => {
    const [starts, step] = pieces(length, 9 * u, c);
    const puff = (wide) => `A${n(0.54 * wide)} ${n(0.54 * wide)} 0 0 1 `;
    return `${starts.map((s) => `${puff(0.62 * step)}${point(s + 0.62 * step)}${puff(0.38 * step)}${point(s + step)}`).join('')}A${n(0.8 * c)} ${n(0.8 * c)} 0 1 1 ${all[(side + 1) % 4][1](c)}`;
  }).join('')}z`, w]];
}, { deep: (t) => 3.4 * grain(t) + pen(t) });
add('bubble', 'Speech bubble', 'talk say comic hello', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, low, r] = [w / 2, n(H - 3.6 * u), soften(W, H, 4.4 * u)];
  return [['s', `M${n(d + r)} ${d}H${n(W - d - r)}A${r} ${r} 0 0 1 ${n(W - d)} ${n(d + r)}V${n(low - r)}A${r} ${r} 0 0 1 ${n(W - d - r)} ${low}H${n(d + r + 7 * u)}L${n(d + r + 0.6 * u)} ${n(H - d)}L${n(d + r + 2.4 * u)} ${low}H${n(d + r)}A${r} ${r} 0 0 1 ${d} ${n(low - r)}V${n(d + r)}A${r} ${r} 0 0 1 ${n(d + r)} ${d}z`, w]];
}, { deep: (t) => 3.6 * grain(t) });
add('tab', 'Folder tab', 'file office index card register', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, top, wide] = [w / 2, 5 * u, Math.min(26 * u, 0.55 * W)];
  return [['s', `M${d} ${n(H - d)}V${n(d + u)}Q${d} ${d} ${n(d + u)} ${d}H${n(wide - 3 * u)}Q${n(wide - 2 * u)} ${d} ${n(wide - 1.5 * u)} ${n(d + u)}L${n(wide)} ${top}H${n(W - d - u)}Q${n(W - d)} ${top} ${n(W - d)} ${n(top + u)}V${n(H - d)}zM${d} ${top}H${n(wide)}`, w]];
}, { deep: (t) => 5 * grain(t) });
add('window', 'Window', 'computer retro screen app cool', (W, H, t) => {
  const [w, f, u] = [pen(t), fine(t), grain(t)];
  const b = n(w + 5 * u);
  return [['l', `${ring(W, H, w / 2)}M0 ${b}H${W}`, w], ['l', [1.2, 2.5, 3.8].map((row) => `M${n(w + 6.4 * u)} ${n(w + row * u - w / 4)}H${n(W - w - 1.2 * u)}`).join(''), Math.max(2, f - 1)], ['l', box(w + 1.3 * u, w + 0.9 * u, 3 * u, 3 * u), f]];
}, { deep: (t) => 5 * grain(t) + 2 * pen(t) });
add('instant', 'Instant photo', 'picture camera polaroid snapshot', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  return [['l', ring(W, H, w / 2, u), w], ['l', box(2.4 * u, 2.4 * u, W - 4.8 * u, H - 8 * u), fine(t)]];
}, { deep: (t) => 2.4 * grain(t) + pen(t) });
add('notebook', 'Notebook', 'spiral page paper school notes', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const top = 2.2 * u;
  const [starts, step] = pieces(W, 4.6 * u, 1.6 * u);
  const holes = starts.map((s) => n(s + step / 2));
  return [['l', box(w / 2, top, W - w, H - top - w / 2, u), w], ['f', holes.map((x) => circle(x, n(top + 2.4 * u), n(0.95 * u))).join('')], ['s', holes.map((x) => `M${x} ${n(top + 2.4 * u)}V${n(w / 2)}`).join(''), fine(t)]];
}, { deep: (t) => 5.6 * grain(t) });
add('clipboard', 'Clipboard', 'list office paper board', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const half = Math.min(6 * u, W / 4);
  return [['l', box(w / 2, 2 * u, W - w, H - 2 * u - w / 2, 1.6 * u), w], ['f', box(W / 2 - half, 0.6 * u, 2 * half, 3.6 * u, u)], ['w', circle(n(W / 2), n(1.9 * u), n(0.8 * u))]];
}, { deep: (t) => 4.4 * grain(t) });
add('scroll', 'Scroll', 'parchment paper old certificate pirate', (W, H, t) => {
  const [w, u, wide] = [pen(t), grain(t), W >= H];
  const [b, d] = [4 * u, 1.7 * u];
  const [long, high] = wide ? [W, H] : [H, W];
  const lay = (path) => (wide ? path : place(path, 0, 0, [1, -1], 90));
  const roll = (x) => box(x + w / 2, w / 2, b - w, high - w, n(b / 2 - w / 2));
  return [['l', lay(`M${b - 1} ${n(d)}H${n(long - b + 1)}M${b - 1} ${n(high - d)}H${n(long - b + 1)}`), w], ['s', lay(roll(0) + roll(long - b)), w],
    ['f', lay([b / 2, long - b / 2].map((x) => circle(n(x), n(b / 2), n(0.5 * u)) + circle(n(x), n(high - b / 2), n(0.5 * u))).join(''))]];
}, { deep: (t) => 4 * grain(t) });
add('bamboo', 'Bamboo', 'wood sticks jungle asia garden', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const [b, d] = [2.4 * u, 1.4 * u];
  const rod = (long, put) => {
    const [starts, step] = pieces(long, 13 * u);
    const joints = starts.slice(1).map((s) => `M${put(s, 0)}L${put(s, b)}`).join('');
    const path = poly(put(w / 2, 0), put(long - w / 2, 0), put(long - w / 2, b), put(w / 2, b));
    return [['w', path], ['s', path, w], ...(joints ? [['s', joints, w * 1.6]] : []), ['s', starts.map((s) => `M${put(s + 0.3 * step, b / 2)}L${put(s + 0.5 * step, b / 2)}`).join(''), Math.max(2, w - 2)]];
  };
  return [...[d, H - d - b].flatMap((y) => rod(W, (s, i) => [n(s), n(y + i)])), ...[d, W - d - b].flatMap((x) => rod(H, (s, i) => [n(x + i), n(s)]))];
}, { deep: (t) => 4 * grain(t) });

add('laurel', 'Laurel', 'wreath award branch leaves winner best', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const count = Math.max(2, Math.round(H / (2.9 * u)));
  const at = (part) => [n(7 * u - 4.4 * u * Math.sin(Math.PI * (0.12 + 0.8 * part))), n(H - 1.4 * u - part * (H - 4.6 * u))];
  const branch = (mirrored) => {
    const [flip, base] = mirrored ? [-1, W] : [1, 0];
    const put = ([x, y]) => [n(base + flip * x), y];
    const leaves = Array.from({ length: count + 1 }, (_, i) => {
      const [x, y] = at(i / count);
      const [nx, ny] = at((i + 0.5) / count);
      const turn = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
      return (i === count ? [0] : [-42, 42]).map((lean) => place(LEAF, ...put([x, y]), [3.6 * u, 2.7 * u], mirrored ? 180 - turn - lean : turn + lean));
    });
    return [['s', `M${Array.from({ length: 13 }, (_, i) => put(at(i / 12))).join('L')}`, w], ...leaves.flat().map((path) => ['f', path])];
  };
  return [...branch(false), ...branch(true)];
}, { deep: (t) => 8 * grain(t) });
add('sprigs', 'Leafy corners', 'leaves twig garden natural wedding boho', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const d = 2.4 * u;
  return [['l', ring(W, H, d), w], ...[0, 2].flatMap((side) => {
    const [[along1, point], [before, from]] = [sides(W, H, d)[side], sides(W, H, d)[(side + 3) % 4]];
    const twig = (put, length, turn) => {
      const count = Math.max(1, Math.min(7, Math.floor((0.55 * length) / (2.8 * u))));
      return Array.from({ length: count }, (_, i) => {
        const long = u * (4.2 - (1.6 * i) / count);
        return [-48, 48].map((lean) => ['f', place(LEAF, ...put((3 + 2.8 * i) * u), [long, 0.8 * long], turn + lean)]);
      }).flat();
    };
    return [...twig(point, along1, side * 90), ...twig((s) => from(before - s), before, side * 90 + 90)];
  })];
}, { deep: (t) => 5 * grain(t) });
/** A flower of five petals drawn as an outline over whatever lies beneath it. */
const blossom = (x, y, r, w) => {
  const petals = (size) => around(x, y, 5, 0.56 * r, (px, py) => circle(px, py, n(size)));
  return [['f', petals(0.46 * r + w / 2)], ['w', petals(0.46 * r - w / 2) + circle(x, y, n(0.4 * r))], ['f', circle(x, y, n(0.26 * r))]];
};
add('blossom', 'Blossom corners', 'flowers floral wedding garden spring', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const d = 4.2 * u;
  return [['l', ring(W, H, d), w], ...nooks(W, H, d, [0, 2], (x, y, turn) => {
    const put = (px, py) => turned(x, y, px * u, py * u, turn);
    const leaf = (px, py, long, lean) => ['f', place(LEAF, ...put(px, py), [long * u, 0.8 * long * u], turn + lean)];
    return [leaf(3.4, -0.4, 4.6, -42), leaf(3.4, 0.4, 4.6, 42), leaf(-0.4, 3.4, 4.6, 132), leaf(0.4, 3.4, 4.6, 48), leaf(10.4, 0, 3.8, -24), leaf(0, 10.4, 3.8, 114),
      ...blossom(...put(0.3, 0.3), 4.2 * u, w), ...blossom(...put(8.4, 0), 2.5 * u, w), ...blossom(...put(0, 8.4), 2.5 * u, w)];
  })];
}, { deep: (t) => 7 * grain(t) });
/** How many dots one of the drawn frame's is: its flowers grow with the thickness and, more slowly, with the label. */
const daisySize = (t, W, H) => 0.00153 * (grain(t) + 1) * Math.sqrt(Math.max(60, Math.min(W, H)));
/**
 * The owner's frame around any box. Corners, flowers and leaves keep their shape; the line between them follows the
 * drawn one, there and back again on a long side. It lies as far inside the box as the petals reach out. A low box
 * has no leaves on its inside, where they would take the room for the text.
 */
add('daisy-corners', 'Daisies and leaves', 'flowers leaf frame garden spring portrait cute hand drawn pen', (W, H, t) => {
  const s = daisySize(t, W, H);
  const d = 178 * s + 0.5;
  const low = Math.min(W, H) - 2 * d < 560 * s;
  const lay = ([ink, white], [x, y], scale = s, turn = 0) => {
    const path = place(ink, x, y, scale, turn);
    return [['f', path], ...(s < 0.16 ? [['s', path, 1]] : []), ...(white ? [['w', place(white, x, y, scale, turn)]] : [])];
  };
  return [
    ...sides(W, H, d).flatMap(([length, point], side) => {
      const [long, line, first] = DAISY_FRAME.sides[side];
      const way = side % 2 ? -1 : 1;
      const at = (along) => point(way > 0 ? along : length - along);
      const [starts, step] = pieces(length, long * s);
      return [
        ...starts.flatMap((from, i) => lay([line], at(i % 2 ? from + step : from), [((i % 2 ? -way : way) * step) / long, s], side * 90)),
        ...pieces(length / s, 215, 150)[0].flatMap((from, i) => {
          const inside = (first + i) % 2;
          const [off, far, ...leaf] = DAISY_FRAME.leaves[inside].at(((first + i) >> 1) % DAISY_FRAME.leaves[inside].length);
          const root = Math.min(from + off, length / s - 160 - far);
          return root < 40 || (inside && low) ? [] : lay(leaf, at(root * s), [way * s, s], side * 90);
        }),
      ];
    }),
    ...[[d, d], [W - d, H - d]].flatMap((corner, i) => lay([DAISY_FRAME.bare[i]], corner)),
    ...[[W - d, d], [d, H - d]].flatMap((corner, i) => lay(DAISY_FRAME.daisies[i], corner)),
  ];
}, { deep: (t, W, H) => 317 * daisySize(t, W, H) });
add('holly', 'Holly', 'christmas berries leaves xmas winter', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const d = 3.4 * u;
  const spiky = round(0.03, [0, 0], [0.2, -0.32], [0.36, -0.2], [0.56, -0.4], [0.68, -0.2], [0.86, -0.24], [1, 0], [0.86, 0.24], [0.68, 0.2], [0.56, 0.4], [0.36, 0.2], [0.2, 0.32]);
  return [['l', ring(W, H, d), w], ...nooks(W, H, d, [0, 1, 2, 3], (x, y, turn) => [
    ...[-8, 98].flatMap((lean) => { const q = 7.4 * u; return [['f', place(spiky, x, y, q, turn + lean)], ['e', place('M.3 0L.82 0', x, y, q, turn + lean), Math.max(2, w - 2)]]; }),
    ...[[-0.6, -0.6], [1.6, 0.2], [0.2, 1.6]].flatMap(([px, py]) => { const berry = turned(x, y, px * u, py * u, turn); return [['w', circle(...berry, n(1.5 * u))], ['f', circle(...berry, n(1.15 * u))]]; }),
  ])];
}, { deep: (t) => 6 * grain(t) });
add('bow', 'Ribbon bow', 'gift present wedding cute loop', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [d, x] = [3 * u, W / 2];
  const wing = (flip) => soft([x + flip * 0.6 * u, d, 1], [x + flip * 4 * u, d - 2.9 * u], [x + flip * 7.4 * u, d - 2.4 * u], [x + flip * 7 * u, d + 1.6 * u], [x + flip * 3.4 * u, d + 1.6 * u]);
  const tail = (flip) => `M${n(x + flip * 0.6 * u)} ${n(d + 0.6 * u)}Q${n(x + flip * 1.6 * u)} ${n(d + 3.4 * u)} ${n(x + flip * 4.4 * u)} ${n(d + 4.6 * u)}`;
  return [['l', ring(W, H, d), fine(t)], ['w', wing(1) + wing(-1)], ['s', wing(1) + wing(-1) + tail(1) + tail(-1), w], ['f', circle(n(x), d, n(1.5 * u))]];
}, { deep: (t) => 4 * grain(t) });
add('heart-line', 'Heart on the line', 'love wedding valentine simple', (W, H, t) => {
  const [w, u, d] = [fine(t), grain(t), 2.4 * grain(t)];
  return [['l', ring(W, H, d), w], ...[d, H - d].flatMap((y) => [['w', box(W / 2 - 4 * u, y - u, 8 * u, 2 * u)], ['f', place(HEART, n(W / 2), n(y), 2.5 * u)]])];
}, { deep: (t) => 4.8 * grain(t) });
add('filigree', 'Filigree', 'ornate flourish swirl elegant wedding vintage', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const [d, r] = [1.6 * u, 2 * u];
  const swirl = (point, s, way, size) => Array.from({ length: 29 }, (_, i) => {
    const [turned, small] = [(i * 15 * Math.PI) / 180, size * (1 - (0.75 * i) / 28)];
    return point(s - way * small * Math.sin(turned), size - small * Math.cos(turned));
  }).join('L');
  return [['s', sides(W, H, d).map(([length, point]) => `M${swirl(point, 7 * u, -1, r)}M${point(7 * u)}L${point(length - 7 * u)}L${swirl(point, length - 7 * u, 1, r)}`).join('')
    + corners(W, H, d, (point, from, before) => `M${from(before - 9 * u)}Q${from(before - 3 * u)} ${point(0.6 * u, 0.6 * u)}Q${point(3 * u)} ${point(9 * u)}`), w],
    ['f', corners(W, H, d + 0.8 * u, (point) => circle(...point(0), n(1.3 * u)))]];
}, { deep: (t) => 5.6 * grain(t) });

add('bunting', 'Bunting', 'flags garland party birthday', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const [starts, step] = pieces(W, 5 * u, 0.6 * u);
  return [['l', ring(W, H, w / 2), w], ...starts.flatMap((s, i) => {
    const flag = poly([n(s + 0.08 * step), w / 2], [n(s + 0.92 * step), w / 2], [n(s + step / 2), n(4.6 * u)]);
    return i % 2 ? [['s', flag, w]] : [['f', flag], ['s', flag, w]];
  })];
}, { deep: (t) => 5 * grain(t) });
add('lights', 'Fairy lights', 'garland bulbs party christmas cosy', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  return [['s', ripple(W, H, w / 2, 1.4 * u, 7 * u), w], ...sides(W, H, w / 2).flatMap(([length, point], side) => {
    const [starts, step] = pieces(length, 7 * u, 1.4 * u + 1.75 * u);
    return starts.flatMap((s, i) => {
      const bulb = place(DROP, ...point(s + step / 2, 3.2 * u), 1.7 * u, 180 + side * 90);
      return i % 2 ? [['w', bulb], ['s', bulb, w]] : [['f', bulb], ['s', bulb, Math.max(1, w - 2)]];
    });
  })];
}, { deep: (t) => 5.4 * grain(t) });
add('drip', 'Icing', 'drip chocolate cake sweet melt', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [starts, step] = pieces(W, 3 * u);
  const r = n(0.4 * step);
  return [['l', ring(W, H, w / 2), w], ['f', box(0, 0, W, 2 * u)], ['f', starts.map((s, i) => {
    const [x, low] = [n(s + step / 2), n([3, 4.6, 2.6, 5.4, 3.4, 2.4, 4.2][i % 7] * u)];
    return `M${n(x - 0.5 * step)} ${n(1.9 * u)}Q${n(x - r)} ${n(1.9 * u)} ${n(x - r)} ${n(2.6 * u)}V${low}A${r} ${r} 0 0 0 ${n(x + r)} ${low}V${n(2.6 * u)}Q${n(x + r)} ${n(1.9 * u)} ${n(x + 0.5 * step)} ${n(1.9 * u)}z`;
  }).join('')]];
}, { deep: (t) => 5 * grain(t) });
add('washi', 'Washi tape', 'sticky stripes craft journal scrapbook', (W, H, t) => {
  const [u, wide] = [grain(t), W >= H];
  const b = 4.6 * u;
  const [long, high] = wide ? [W, H] : [H, W];
  const put = (x, y) => (wide ? [n(x), n(y)] : [n(y), n(x)]);
  const jag = b / 6;
  const [starts, step] = pieces(long, 4.4 * u, 2 * jag);
  return [0, high - b].flatMap((y) => [
    ['f', poly(...Array.from({ length: 7 }, (_, i) => put(i % 2 ? jag : 0, y + i * jag)), ...Array.from({ length: 7 }, (_, i) => put(long - (i % 2 ? 0 : jag), y + b - i * jag)))],
    ['w', starts.map((s) => poly(put(s + 0.55 * step, y), put(s + 0.95 * step, y), put(s + 0.45 * step, y + b), put(s + 0.05 * step, y + b))).join('')],
  ]);
}, { deep: (t) => 4.6 * grain(t) });
add('meadow', 'Meadow', 'grass flowers garden spring easter', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const [starts, step] = pieces(W, 1.9 * u);
  const blade = (s, i) => {
    const [x, high, lean] = [s + step / 2, [3.4, 2.2, 4, 2.8, 3.6, 2.4, 3][i % 7] * u, [0.6, -0.5, 0.2, 0.8, -0.7][i % 5] * u];
    return `M${n(x - 0.6 * step)} ${H}Q${n(x - 0.2 * step)} ${n(H - 0.6 * high)} ${n(x + lean)} ${n(H - high - w)}Q${n(x + 0.4 * step)} ${n(H - 0.5 * high)} ${n(x + 0.6 * step)} ${H}z`;
  };
  const [stems, apart] = pieces(W, 11 * u, 2 * u);
  return [['f', box(0, H - w, W, w)], ...starts.map((s, i) => ['f', blade(s, i)]), ...stems.flatMap((s, i) => {
    const [x, y] = [n(s + apart / 2), n(H - (i % 2 ? 6 : 7.4) * u)];
    return [['s', `M${x} ${H}V${y}`, w], ...(i % 2 ? [['f', place('M-1 -.9L-.45 -.35L0 -1L.45 -.35L1 -.9C1.1 .4 .6 1 0 1C-.6 1 -1.1 .4 -1 -.9Z', x, y, 1.5 * u)]] : blossom(x, y, 2.4 * u, w))];
  })];
}, { deep: (t) => 9 * grain(t) });
add('sea', 'Sea', 'waves water ocean beach bath', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [starts, step] = pieces(W, 6 * u);
  const crests = (y) => starts.map((s) => `C${n(s + 0.3 * step)} ${n(y)} ${n(s + 0.45 * step)} ${n(y - 2.6 * u)} ${n(s + 0.75 * step)} ${n(y - 2.4 * u)}C${n(s + 0.62 * step)} ${n(y - 1.4 * u)} ${n(s + 0.72 * step)} ${n(y)} ${n(s + step)} ${n(y)}`).join('');
  return [['f', `M0 ${n(H - 2.4 * u)}${crests(H - 2.4 * u)}V${H}H0z`], ['e', `M${n(0.2 * step)} ${n(H - 1.2 * u)}${starts.map((s) => `M${n(s + 0.1 * step)} ${n(H - 1.2 * u)}q${n(0.2 * step)} ${n(-0.9 * u)} ${n(0.4 * step)} 0`).join('')}`, Math.max(2, w - 2)]];
}, { deep: (t) => 5 * grain(t) });
add('flames', 'Flames', 'fire hot chili grill cool', (W, H, t) => {
  const [w, u] = [pen(t), grain(t)];
  const [starts, step] = pieces(W, 5 * u);
  const flame = (s, high) => {
    const x = (part) => n(s + part * step);
    const y = (part) => n(H - part * high);
    return `M${x(0)} ${H}C${x(-0.05)} ${y(0.5)} ${x(0.3)} ${y(0.55)} ${x(0.28)} ${y(1)}C${x(0.62)} ${y(0.8)} ${x(0.55)} ${y(0.62)} ${x(0.62)} ${y(0.5)}C${x(0.7)} ${y(0.56)} ${x(0.72)} ${y(0.66)} ${x(0.7)} ${y(0.76)}C${x(1.05)} ${y(0.5)} ${x(1)} ${y(0.3)} ${x(1)} ${H}z`;
  };
  return [['f', box(0, H - w, W, w)], ...starts.flatMap((s, i) => {
    const high = [7.4, 5.6, 6.6, 5][i % 4] * u;
    return [['f', flame(s, high)], ['w', place(DROP, n(s + 0.48 * step), n(H - 0.22 * high), [0.2 * step, 0.18 * high])]];
  })];
}, { deep: (t) => 7.4 * grain(t) });
add('web', 'Spider web', 'halloween spooky corner cool', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const reach = Math.min(12 * u, W / 3, H / 1.6);
  const web = ([x, y], sx, sy, far) => {
    const at = (turn, part) => [n(x + sx * far * part * Math.cos((turn * Math.PI) / 180)), n(y + sy * far * part * Math.sin((turn * Math.PI) / 180))];
    return [0, 30, 60, 90].map((turn) => `M${n(x)} ${n(y)}L${at(turn, turn % 90 ? 1.05 : 1)}`).join('')
      + [0.4, 0.68, 0.95].map((part) => `M${at(0, part)}${[0, 30, 60].map((turn) => `Q${at(turn + 15, 0.78 * part)} ${at(turn + 30, part)}`).join('')}`).join('');
  };
  const x = W - 7 * u;
  return [['l', ring(W, H, w / 2), w], ['s', web([w / 2, w / 2], 1, 1, reach) + web([W - w / 2, H - w / 2], -1, -1, 0.7 * reach) + `M${n(x)} 0V${n(5 * u)}`, Math.max(2, w - 1)],
    ['s', [-1, 1].map((flip) => [[-1.4, -0.9], [-0.2, 0], [1.3, 0.9]].map(([far, from]) => `M${n(x)} ${n((6 + from * 0.5) * u)}L${n(x + flip * 2.6 * u)} ${n((6 + far) * u)}`).join('')).join(''), Math.max(2, w - 1)], ['f', circle(n(x), n(6 * u), n(1.4 * u))]];
}, { deep: (t) => 4 * grain(t) });

parade('garland', 'Flower garland', 'blossom leaves wedding spring garden', 1.1, (x, y, m) => blossom(x, y, 0.5 * m, Math.max(2, n(0.1 * m))),
  (x, y, m, turn) => [-26, 26, 154, 206].map((lean) => ['f', place(LEAF, x, y, [0.52 * m, 0.42 * m], turn + lean)]));
add('leaves', 'Leaf chain', 'laurel certificate branch natural', (W, H, t) => {
  const [w, u] = [fine(t), grain(t)];
  const d = 2.2 * u;
  return [['l', ring(W, H, d), w], ...sides(W, H, d).flatMap(([length, point], side) => {
    const [starts, step] = pieces(length, 3 * u, 1.6 * u);
    return starts.flatMap((s) => [-42, 42].map((lean) => ['f', place(LEAF, ...point(s + 0.1 * step), [1.05 * step, 0.85 * step], side * 90 + lean)]));
  }), ['f', corners(W, H, d, (point) => circle(...point(0), n(1.2 * u)))]];
}, { deep: (t) => 4.4 * grain(t) });
parade('night', 'Moon and stars', 'sleep dream baby sky good night', 1.5,
  (x, y, m) => [['f', place('M.35 -.95A1 1 0 1 0 .95 .5A.85 .85 0 0 1 .35 -.95Z', x, y, 0.46 * m)]], (x, y, m) => [['f', star(x, y, 5, 0.3 * m, 0.13 * m)]]);
parade('bones', 'Bones and paws', 'dog pet puppy treat', 1.55, (x, y, m) => [['f', paw(x, y, m)]], (x, y, m, turn) => {
  const ends = [[-0.36, -0.13], [-0.36, 0.13], [0.36, -0.13], [0.36, 0.13]].map(([px, py]) => place(ROUND, px, py, 0.15)).join('');
  return [['f', place(ends, x, y, 1.15 * m, turn)], ['f', place(box(-0.36, -0.1, 0.72, 0.2), x, y, 1.15 * m, turn)]];
});
parade('buttons', 'Buttons', 'sewing handmade haberdashery', 1.3, (x, y, m) => [
  ['f', circle(x, y, n(0.46 * m))], ['e', circle(x, y, n(0.34 * m)), Math.max(1.6, n(0.06 * m))], ['w', [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => circle(n(x + dx * 0.12 * m), n(y + dy * 0.12 * m), n(0.075 * m))).join('')],
]);
parade('cherries', 'Cherries', 'fruit summer jam cute sweet', 1.5, (x, y, m) => {
  const [w, px, py] = [Math.max(2, n(0.08 * m)), (part) => n(x + part * m), (part) => n(y + part * m)];
  return [['s', `M${px(-0.24)} ${py(0.2)}Q${px(-0.16)} ${py(-0.2)} ${px(0.1)} ${py(-0.42)}Q${px(0.1)} ${py(-0.1)} ${px(0.24)} ${py(0.2)}`, w], ['f', place(LEAF, px(0.08), py(-0.4), [0.44 * m, 0.4 * m], 12)],
    ...[-0.25, 0.25].flatMap((at) => [['f', circle(px(at), py(0.27), n(0.22 * m))], ['w', circle(px(at - 0.07), py(0.2), Math.max(1, n(0.05 * m)))]])];
});
parade('butterflies', 'Butterflies', 'summer garden insect cute', 1.7, (x, y, m) => [
  ...[1, -1].flatMap((flip) => [['f', place(ROUND, n(x + flip * 0.25 * m), n(y - 0.14 * m), [0.25 * m, 0.19 * m], flip * -38)], ['f', place(ROUND, n(x + flip * 0.19 * m), n(y + 0.19 * m), [0.18 * m, 0.14 * m], flip * 40)], ['w', circle(n(x + flip * 0.27 * m), n(y - 0.15 * m), Math.max(1, n(0.06 * m)))]]),
  ['e', `M${x} ${n(y - 0.26 * m)}V${n(y + 0.34 * m)}`, n(0.17 * m)], ['s', `M${x} ${n(y - 0.16 * m)}V${n(y + 0.28 * m)}M${x} ${n(y - 0.16 * m)}L${n(x - 0.13 * m)} ${n(y - 0.42 * m)}M${x} ${n(y - 0.16 * m)}L${n(x + 0.13 * m)} ${n(y - 0.42 * m)}`, Math.max(1.6, n(0.07 * m))],
]);
parade('music', 'Music notes', 'song sing band melody', 1.4,
  (x, y, m) => [['f', place(ROUND, n(x - 0.1 * m), n(y + 0.3 * m), [0.2 * m, 0.15 * m], -20)], ['s', `M${n(x + 0.06 * m)} ${n(y + 0.24 * m)}V${n(y - 0.42 * m)}Q${n(x + 0.1 * m)} ${n(y - 0.2 * m)} ${n(x + 0.28 * m)} ${n(y - 0.08 * m)}`, Math.max(2, n(0.09 * m))]],
  (x, y, m) => [['f', place(ROUND, n(x - 0.3 * m), n(y + 0.3 * m), [0.17 * m, 0.13 * m], -20)], ['f', place(ROUND, n(x + 0.18 * m), n(y + 0.22 * m), [0.17 * m, 0.13 * m], -20)], ['s', `M${n(x - 0.17 * m)} ${n(y + 0.25 * m)}V${n(y - 0.3 * m)}L${n(x + 0.31 * m)} ${n(y - 0.4 * m)}V${n(y + 0.17 * m)}`, Math.max(2, n(0.08 * m))], ['s', `M${n(x - 0.17 * m)} ${n(y - 0.24 * m)}L${n(x + 0.31 * m)} ${n(y - 0.34 * m)}`, Math.max(3, n(0.16 * m))]]);
