export const PIECE = 20;
/** How long the chip may keep its allowance to itself. The printer says only every five seconds what stops it. */
const PATIENCE = 6000;
const TELLING = 1000;

/**
 * How a job is spread over time: `time(bytes)` is how many milliseconds a piece takes up, `late` by how many a piece
 * may run behind and be caught up.
 * - `steady` keeps a rate of 6 kB/s, whatever a write or a timer takes. The sibling TP6-S prints at 6 and at 10 kB/s,
 *   hands on about 4, and switches itself off when a job comes without any pace (docs/vendor-app.md).
 * - `careful` rests 10 ms after every piece, as the first print from a web page did: at most 2 kB/s.
 */
export const PACES = {
  steady: { time: (bytes) => bytes / 6, late: 25 },
  careful: { time: () => 10, late: 0 },
};

/**
 * Writes messages to the printer's Bluetooth chip in pieces of at most 20 bytes, the only way the S002 has taken a
 * job from a web page. The chip says on FF03 how many more packets it takes (`grant`); each piece uses one up and
 * waits when none is left. After six seconds without one the piece goes anyway, unless `held()` names what stops the
 * printer (cover open, paper out …): then it waits until the printer takes data again.
 * A chip that has never granted anything is written to by the pace alone.
 */
export function pacedSender({ write, pause, now = () => performance.now(), held = () => null }) {
  let allowance = null;
  let granted = () => {};
  const counts = { pieces: 0, granted: 0, waited: 0, unallowed: 0 };

  async function allowed(tell) {
    const from = now();
    for (let since = from; allowance !== null && allowance <= 0;) {
      const reason = now() - since >= TELLING ? held() : null;
      if (reason) {
        tell(reason);
        since = now() - TELLING;
      } else if (now() - since >= PATIENCE) {
        counts.unallowed++;
        break;
      }
      await Promise.race([new Promise((resolve) => { granted = resolve; }), pause(100)]);
    }
    counts.waited += now() - from;
    if (allowance) allowance--;
  }

  return {
    counts,
    grant(packets) {
      allowance = (allowance ?? 0) + packets;
      counts.granted += packets;
      granted();
    },
    /**
     * Sends the messages one after the other. `stop()` is asked before each message is taken, never inside one: the
     * printer is not left with half a message, and a message that is not sent is not built either. The answer is
     * whether nothing stopped it. `progress(bytes, reason)` follows every piece, and repeats with the reason while
     * the printer holds the job. Only the test page sets `size`: larger pieces have switched the sibling off.
     */
    async send(messages, { pace = PACES.careful, size = PIECE, stop = () => false, progress = () => {} } = {}) {
      let written = 0;
      let due = now();
      for (const queue = messages[Symbol.iterator](); ;) {
        if (stop()) return false;
        const { value: message, done } = queue.next();
        if (done) return true;
        for (let at = 0; at < message.length; at += size) {
          await allowed((reason) => progress(written, reason));
          // A copy, not a view: Bluefy sends the whole buffer behind a view.
          const piece = message.slice(at, at + size);
          await write(piece);
          counts.pieces++;
          written += piece.length;
          progress(written, null);
          due = Math.max(due, now() - pace.late) + pace.time(piece.length);
          if (due > now()) await pause(due - now());
        }
      }
    },
  };
}
