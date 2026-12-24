/**
 * Turned items. An item's `angle` counts degrees clockwise, below 360, about the point it is placed by, its x and y.
 * All its other values, and the box it is drawn in, are the straight item's. A straight item has no `angle`.
 */
const RIGHT = 90;

/** Cosine and sine, exact at the right angles, so that an item standing on its side still lies on whole dots. */
export const directionOf = (angle) => [Math.cos, Math.sin].map((of) => Math.round(of((angle * Math.PI) / 180) * 1e12) / 1e12);

/** Where a point goes when everything grows by a factor and turns around `pin`, and `pin` itself goes to `to`. */
export function carry([x, y], { by = 1, turn = 0, pin, to = pin }) {
  const [along, across] = directionOf(turn).map((part) => part * by);
  const [dx, dy] = [x - pin[0], y - pin[1]];
  return [to[0] + dx * along - dy * across, to[1] + dx * across + dy * along];
}

/** The upright box around an item, from the box the straight item is drawn in. */
export function boundsOf({ x, y, w, h }, item) {
  if (!item.angle) return { x, y, w, h };
  const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map((corner) => carry(corner, { turn: item.angle, pin: [item.x, item.y] }));
  const [left, right, top, bottom] = [0, 1].flatMap((axis) => [Math.min, Math.max].map((most) => most(...corners.map((corner) => corner[axis]))));
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function setAngle(item, degrees) {
  const angle = (Math.round((((degrees % 360) + 360) % 360) * 10) % 3600) / 10;
  if (angle) item.angle = angle;
  else delete item.angle;
}

/** The turns that bring an item to a right angle, near ones and those some rounds away. */
export const toStraight = ({ angle = 0 }) => Array.from({ length: 33 }, (_, at) => (at - 16) * RIGHT - angle);

/** The turn that brings an item to its next right angle, clockwise. */
export const toNextStraight = ({ angle = 0 }) => RIGHT - (angle % RIGHT);

/** Follows how far two fingers have turned about each other since they lay at `from`, also past half a round. */
export function twist(from) {
  const heading = ([a, b]) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  let last = heading(from);
  let turned = 0;
  return (now) => {
    const step = heading(now) - last;
    last += step;
    turned += step - 360 * Math.round(step / 360);
    return turned;
  };
}
