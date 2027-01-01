import { say } from './say.js';

/** What a Bluetooth packet holds at least, so what every phone passes on whole. */
export const PIECE = 20;
/** The packets of the first smooth print, on a printer that announced 240. An iPhone cuts off what is over 182. */
export const LARGE = 180;
const TELLING = 1000;
/** Three status messages long: the printer says only every five seconds what stops it. */
const PATIENCE = 15000;
/** Within this time a packet has reached the chip and its report has come back. */
const CROSSING = 100;

/**
 * The most a job may hurry when the chip's allowance would let it: `time(bytes)` is how many milliseconds a packet
 * takes up, `late` by how many packets the job may run behind and catch up.
 * - `steady` is 6 kB/s, the rate of the first smooth print. The allowance alone is no safe limit: a sibling that was
 *   sent to without a rate switched itself off (docs/vendor-app.md).
 * - `careful` rests 10 ms after every packet.
 */
export const PACES = {
  steady: { time: (bytes) => bytes / 6, late: 7 },
  careful: { time: () => 10, late: 0 },
};

/**
 * How large packets may be: 180 bytes, or what the chip has announced if that is less, else 20. A phone does not say
 * what it passes on and cuts a longer packet off silently, so `arrives(size)` tries it with questions of ten bytes.
 * Nothing over 180 is tried: a question cut off in the middle can make the printer take what follows for its rest,
 * thousands of bytes long. A phone that passes on only 20 cuts between two questions.
 */
export async function largestPacket(announced, arrives) {
  const size = Math.min(LARGE, announced - (announced % 10));
  return size > PIECE && await arrives(size) ? size : PIECE;
}

/**
 * Writes messages to the printer's Bluetooth chip as one stream cut into packets, and never more packets than the
 * chip allows on FF03 (`hear`). While it allows none the job waits: as long as `held()` names what stops the printer
 * (cover open, paper out …), else for 15 seconds, after which it fails. `end()` fails it at once, for a connection
 * that has closed. A chip that has never spoken on FF03 is written to by the pace alone.
 */
export function pacedSender({ write, pause, now = () => performance.now(), held = () => null }) {
  /** How many packets the chip took before it had to report. */
  let first = null;
  let room = 0;
  let tellsRoom = false;
  let recent = [];
  let heard = () => {};
  let ended = null;
  const counts = { packets: 0, reports: 0, granted: 0, waited: 0 };

  /**
   * `01 nn` can be read in two ways: nn packets handed on since the last report, as with the sibling, or room for nn
   * now. A chip cannot hand on more packets than it got, so once the reports add up to more, they tell the room;
   * packets that may still be on their way are then taken off.
   */
  const allowance = () => {
    if (first === null) return Infinity;
    if (!tellsRoom) return first + counts.granted - counts.packets;
    return room - recent.filter((at) => at > now() - CROSSING).length;
  };

  async function allowed(tell) {
    const from = now();
    if (ended) throw ended;
    for (let since = from; allowance() <= 0;) {
      if (ended) throw ended;
      const reason = now() - since >= TELLING ? held() : null;
      if (reason) {
        tell(reason);
        since = now() - TELLING;
      } else if (now() - since >= PATIENCE) {
        throw new Error(say('The printer has stopped taking data. Switch it off and on, then print again. If it happens again, choose Careful under Printer.'));
      }
      await Promise.race([new Promise((resolve) => { heard = resolve; }), pause(CROSSING)]);
    }
    counts.waited += now() - from;
  }

  const sender = {
    counts,
    /** The packet size the chip has announced, with `02 lo hi`. */
    announced: 0,
    hear(bytes) {
      if (bytes[0] === 2 && bytes.length === 3) sender.announced = bytes[1] | (bytes[2] << 8);
      if (bytes[0] !== 1 || bytes.length !== 2) return;
      [, room] = bytes;
      if (first === null || !counts.packets) first = room + counts.packets;
      else {
        counts.reports++;
        counts.granted += room;
        tellsRoom ||= counts.granted > counts.packets;
      }
      heard();
    },
    end() {
      ended = Object.assign(new Error('the connection has closed'), { name: 'NetworkError' });
      heard();
    },
    /**
     * Sends the messages in packets of `size` bytes. `stop()` is asked before each message is taken, never inside
     * one: the printer is not left with half a message, and a message that is not sent is not built either. The
     * answer is whether nothing stopped it. `progress(bytes, reason)` follows every packet, and repeats with the
     * reason while the printer holds the job.
     */
    async send(messages, { pace = PACES.careful, size = PIECE, stop = () => false, progress = () => {} } = {}) {
      const queue = messages[Symbol.iterator]();
      let left = new Uint8Array(0);
      let written = 0;
      let due = now();
      for (let whole = true, more = true; ;) {
        while (more && left.length < size) {
          whole = !stop();
          const { value: message, done } = whole ? queue.next() : { done: true };
          if (done) more = false;
          else left = Uint8Array.from([...left, ...message]);
        }
        if (!left.length) return whole;
        await allowed((reason) => progress(written, reason));
        // A copy, not a view: Bluefy sends the whole buffer behind a view.
        const packet = left.slice(0, size);
        left = left.slice(size);
        counts.packets++;
        await write(packet);
        recent = [...recent.slice(-15), now()];
        written += packet.length;
        progress(written, null);
        due = Math.max(due, now() - pace.late * pace.time(size)) + pace.time(packet.length);
        if (due > now()) await pause(due - now());
      }
    },
  };
  return sender;
}
