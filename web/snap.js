/**
 * Aligning while dragging, for one direction. `catches` are the shifts at which the dragged item lines up with
 * something. The item never jumps to a line: it follows the finger until it reaches one, rests there while the
 * finger travels up to `hold` further either way, and then moves on from the line, so every place beside a line can
 * be reached. A finger that crosses a line faster than `hold` in one step does not stop. An item that starts on a
 * line rests on it in the same way.
 *
 * `move(by)` takes how far the finger has moved since the drag began and answers `[shift, caught]`: how far the
 * item moves, and the catch it rests on, or null.
 */
export function aligner(catches, hold) {
  let slack = 0;
  let last = 0;
  let held = catches.find((shift) => Math.abs(shift) < 0.5) ?? null;
  return {
    move(by) {
      let want = by - slack;
      if (held !== null && Math.abs(want - held) > hold) {
        slack += Math.sign(want - held) * hold;
        want = by - slack;
        last = held;
        held = null;
      } else if (held === null) {
        const reached = catches.find((shift) => shift !== last && (last - shift) * (want - shift) <= 0 && Math.abs(want - shift) <= hold);
        if (reached !== undefined) {
          slack += want - reached;
          held = reached;
        }
      }
      last = held ?? want;
      return [last, held];
    },
  };
}
