import { BORDERS } from './borders.js?v=4';
import { DESIGNS } from './designs.js?v=6';
import { brightness, toDots } from './mono.js?v=2';
import { QUIET, fitted } from './qr.js';
import { DOTS } from './s002.js';
import { say } from './say.js';
import { boundsOf, directionOf } from './turn.js';

export const MM = 12;
const FONT = 'system-ui, Roboto, sans-serif';
const LINE_HEIGHT = 1.15;

const sheet = new OffscreenCanvas(1, 1);
const pen = sheet.getContext('2d', { willReadFrequently: true });
const loading = new Map();
const converted = new WeakMap();

/** A label's size in dots. Across the roll it is as wide as the print head; along the roll the head is its height. */
export const sizeOf = (label) => (label.wide ? [label.length * MM, DOTS] : [DOTS, label.length * MM]);

function blank(width, height) {
  sheet.width = width;
  sheet.height = height;
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = pen.strokeStyle = '#000';
  pen.imageSmoothingEnabled = false;
  pen.textBaseline = 'middle';
}

const dotsOf = (width, height) => ({ width, height, dots: toDots(brightness(pen.getImageData(0, 0, width, height).data), width) });

/** Paints a drawing's steps, see art.js. */
function ink(steps) {
  for (const [how, path, width = 4] of steps) {
    const shape = new Path2D(path);
    pen.fillStyle = pen.strokeStyle = how === 'w' || how === 'e' ? '#fff' : '#000';
    if (how === 'f' || how === 'w') {
      pen.fill(shape);
      continue;
    }
    pen.lineWidth = width;
    pen.lineCap = how === 'l' ? 'butt' : 'round';
    pen.lineJoin = how === 'l' ? 'miter' : 'round';
    pen.stroke(shape);
  }
}

function turnPen(ctx, angle) {
  const [along, across] = directionOf(angle);
  ctx.transform(along, across, -across, along, 0, 0);
}

/** Each draws an item as if it lay straight, with the pen already turned, and returns the straight item's box. */
const KINDS = {
  text(item) {
    pen.font = `${item.weight} ${item.size}px ${FONT}`;
    pen.textAlign = item.align;
    const lines = item.text.split('\n');
    const height = item.size * LINE_HEIGHT;
    lines.forEach((line, at) => pen.fillText(line, item.x, item.y + (at + 0.5) * height));
    const w = Math.max(item.size / 2, ...lines.map((line) => pen.measureText(line).width));
    return { x: item.x - (item.align === 'center' ? w / 2 : item.align === 'right' ? w : 0), y: item.y, w, h: lines.length * height };
  },
  /**
   * A picture becomes dots at the size and the angle it prints, and is laid down as those dots: scaling or turning
   * them afterwards would blur them.
   */
  picture(item, width, height, sources, redraw) {
    let image = loading.get(item.picture);
    if (!image) {
      image = new Image();
      image.src = sources(item.picture) ?? '';
      loading.set(item.picture, image);
    }
    if (!image.complete) image.addEventListener('load', redraw, { once: true });
    else if (image.naturalWidth) {
      const { angle = 0 } = item;
      const made = `${item.w} ${item.h} ${item.method} ${item.light} ${angle}`;
      let dots = converted.get(item);
      if (dots?.made !== made) {
        const box = boundsOf({ x: 0, y: 0, w: item.w, h: item.h }, { x: 0, y: 0, angle });
        const [left, top] = [Math.floor(box.x), Math.floor(box.y)];
        dots = new OffscreenCanvas(Math.ceil(box.x + box.w) - left, Math.ceil(box.y + box.h) - top);
        const ctx = dots.getContext('2d');
        ctx.translate(-left, -top);
        turnPen(ctx, angle);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, item.w, item.h);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, item.w, item.h);
        const data = ctx.getImageData(0, 0, dots.width, dots.height);
        const pixels = new Uint32Array(data.data.buffer);
        const covered = pixels.map((pixel) => pixel >>> 31);
        const black = toDots(brightness(data.data), dots.width, item.method, item.light, covered);
        for (let at = 0; at < pixels.length; at++) pixels[at] = black[at] ? 0xff000000 : 0;
        ctx.putImageData(data, 0, 0);
        Object.assign(dots, { made, left, top });
        converted.set(item, dots);
      }
      pen.resetTransform();
      pen.drawImage(dots, item.x + dots.left, item.y + dots.top);
    }
    return { x: item.x, y: item.y, w: item.w, h: item.h };
  },
  /**
   * A design fills its box. `turn` counts quarter turns clockwise, and the box is the turned design's; designs have it
   * from before items had an `angle`, which comes on top.
   */
  design(item) {
    const design = DESIGNS.get(item.design);
    if (design) {
      const [w, h] = item.turn % 2 ? [item.h, item.w] : [item.w, item.h];
      pen.save();
      pen.translate(item.x + item.w / 2, item.y + item.h / 2);
      pen.rotate((item.turn * Math.PI) / 2);
      pen.scale(w / design.size[0], h / design.size[1]);
      pen.translate(-design.size[0] / 2, -design.size[1] / 2);
      ink(design.steps);
      pen.restore();
    }
    return { x: item.x, y: item.y, w: item.w, h: item.h };
  },
  /**
   * A frame runs around the label, `inset` from its edges; `hollow` is how deep its band reaches inwards.
   * One without a style is the plain line, drawn as it always was, so that older labels print the same dots.
   */
  frame(item, width, height) {
    const border = BORDERS.get(item.style);
    const [w, h] = [width - 2 * item.inset, height - 2 * item.inset];
    if (border) {
      pen.save();
      pen.translate(item.inset, item.inset);
      ink(border.steps(w, h, item.thick, item.round));
      pen.restore();
    } else {
      const edge = item.inset + item.thick / 2;
      pen.lineWidth = item.thick;
      pen.beginPath();
      pen.roundRect(edge, edge, width - 2 * edge, height - 2 * edge, item.round);
      pen.stroke();
    }
    return { x: item.inset, y: item.inset, w, h, hollow: border?.deep?.(item.thick, w, h) ?? item.thick };
  },
  line(item) {
    pen.fillRect(item.x, item.y, item.w, item.thick);
    return { x: item.x, y: item.y, w: item.w, h: item.thick };
  },
  /** A code is made of whole dots, so it is a little smaller than `w`. The white edge it needs belongs to its box. */
  qr(item) {
    const code = item.text.trim() ? fitted(item.text, item.w) : null;
    const w = code ? code.dots * (code.size + 2 * QUIET) : item.w;
    const [x, y] = [item.x, item.y].map((from) => Math.round(from + (item.w - w) / 2));
    if (code) {
      pen.fillStyle = '#fff';
      pen.fillRect(x, y, w, w);
      pen.fillStyle = '#000';
      code.grid.forEach((dark, at) => dark && pen.fillRect(x + (QUIET + (at % code.size)) * code.dots, y + (QUIET + Math.floor(at / code.size)) * code.dots, code.dots, code.dots));
    }
    return { x, y, w, h: w, dots: code?.dots };
  },
};

/**
 * Draws a label and returns the dots that print (1 = black), with the box of every item for touching it: the straight
 * item's, and as `bounds` the upright one around the item as it is turned.
 * `sources(key)` gives a picture's address; `redraw` is called once a picture that was still loading can be drawn.
 */
export function draw(label, sources, redraw) {
  const [width, height] = sizeOf(label);
  blank(width, height);
  const boxes = new Map();
  for (const item of label.items) {
    pen.save();
    if (item.angle) {
      pen.translate(item.x, item.y);
      turnPen(pen, item.angle);
      pen.translate(-item.x, -item.y);
    }
    const box = KINDS[item.type](item, width, height, sources, redraw);
    pen.restore();
    boxes.set(item.id, { ...box, bounds: boundsOf(box, item) });
  }
  return { ...dotsOf(width, height), boxes };
}

/** Shows dots on a canvas, one pixel to a dot. */
export function show(canvas, { width, height, dots }) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const image = new ImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  for (let at = 0; at < dots.length; at++) pixels[at] = dots[at] ? 0xff000000 : 0xffffffff;
  canvas.getContext('2d').putImageData(image, 0, 0);
}

/** Draws a label small, at most `tall` pixels high and 2.4 times as wide. */
export function thumb(canvas, label, sources, redraw, tall) {
  const { width, height } = draw(label, sources, redraw);
  const by = Math.min(tall / height, (tall * 2.4) / width);
  canvas.width = Math.round(width * by);
  canvas.height = Math.round(height * by);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sheet, 0, 0, canvas.width, canvas.height);
}

/**
 * The calibration strip, to be printed where labels are and with `after` dots of paper after it. Across the top a scale
 * in millimetres from the middle of a label: where the strip folds in half lengthwise lies the middle of the paper.
 * At the end lines numbered by how many millimetres the paper has moved since the head printed them, once the
 * strip is out: the line at the tear-off edge carries the feed that brings a label's end there. It is the same on every
 * strip, whatever is set, so an arrow marks `feed`, the dots that labels are fed. `words` are the settings as the page
 * shows them. The instructions stand before the lines, where the printer does not cover them.
 */
export function calibrationStrip(after, feed, words) {
  const height = 48 * MM;
  const last = 26 * MM;
  const rowOf = (dots) => height - 1 - (dots - after);
  blank(DOTS, height);
  pen.fillRect(0, 6, DOTS, 3);
  pen.fillRect(0, 6, 3, 40);
  pen.fillRect(DOTS - 3, 6, 3, 40);
  pen.fillRect(DOTS / 2 - 2, 6, 4, 50);
  pen.font = `700 30px ${FONT}`;
  pen.textAlign = 'center';
  for (let half = -46; half <= 46; half++) {
    const x = DOTS / 2 + half * (MM / 2);
    pen.fillRect(x - 1, 6, 2, half % 10 === 0 ? 36 : half % 2 === 0 ? 22 : Math.abs(half) < 12 ? 11 : 0);
    if (half % 10 === 0) pen.fillText(half ? `${half > 0 ? '+' : '−'}${Math.abs(half / 2)}` : '0', x, 80);
  }
  pen.textAlign = 'left';
  say('Sideways, now {position}:\nFold in half lengthwise. Fold on 0: done.\nIf not, add the number there.\nPaper after a label, now {feed}:\nArrow at the tear-off edge: done.\nIf not, set the number of the line there.', words).split('\n')
    .forEach((line, at) => {
      pen.font = `${at % 3 ? 400 : 700} 24px ${FONT}`;
      pen.fillText(line, 30, 118 + at * 27);
    });
  pen.font = `700 36px ${FONT}`;
  for (let mm = Math.ceil(after / MM); mm * MM <= last; mm++) {
    const y = rowOf(mm * MM);
    pen.fillRect(30, y - 1, mm % 5 === 0 ? 120 : 60, 3);
    if (mm % 5 === 0) pen.fillText(mm, 166, y);
  }
  if (feed <= last) {
    const y = rowOf(feed);
    pen.fillRect(230, y - 2, 170, 5);
    pen.fill(new Path2D(`M222 ${y + 0.5}l30 -14v28z`));
    pen.fillText(words.feed, 412, y);
  }
  return dotsOf(DOTS, height);
}
