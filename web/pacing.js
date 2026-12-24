export const PIECE = 20;
const STEP = 5;
const PATIENCE = 1000;

/**
 * Writes messages to the printer's Bluetooth chip in pieces of at most 20 bytes, the only way the S002 has taken a
 * job from a web page. The chip says on FF03 how many more packets it takes (`grant`); each piece uses one up and
 * waits when none is left. After a second without one the piece goes anyway, as in the test that printed, unless
 * `held()` names what stops the printer (cover open, paper out …): then it waits until the printer takes data again.
 * A chip that has never granted anything is written to with the pause alone.
 */
export function pacedSender({ write, pause, held = () => null }) {
  let allowance = null;
  const counts = { pieces: 0, granted: 0, waited: 0, unallowed: 0 };
  return {
    counts,
    grant(packets) {
      allowance = (allowance ?? 0) + packets;
      counts.granted += packets;
    },
    /**
     * Sends the messages one after the other, `gap` ms apart per piece. `stop()` is asked before each message is
     * taken, never inside one: the printer is not left with half a message, and a message that is not sent is not
     * built either. The answer is whether nothing stopped it. `progress(bytes, reason)` follows every piece, and
     * repeats with the reason while the printer holds the job.
     */
    async send(messages, { gap = 10, stop = () => false, progress = () => {} } = {}) {
      let written = 0;
      for (const queue = messages[Symbol.iterator](); ;) {
        if (stop()) return false;
        const { value: message, done } = queue.next();
        if (done) return true;
        for (let at = 0; at < message.length; at += PIECE) {
          for (let waited = 0; allowance !== null && allowance <= 0; waited += STEP) {
            const reason = waited >= PATIENCE ? held() : null;
            if (waited >= PATIENCE && !reason) {
              counts.unallowed++;
              break;
            }
            if (reason) progress(written, reason);
            await pause(STEP);
            counts.waited += STEP;
          }
          if (allowance) allowance--;
          // A copy, not a view: Bluefy sends the whole buffer behind a view.
          const piece = message.slice(at, at + PIECE);
          await write(piece);
          counts.pieces++;
          written += piece.length;
          progress(written, null);
          await pause(gap);
        }
      }
    },
  };
}
