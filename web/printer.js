import { answerOf, fullId } from './bluetooth.js';
import { PACES, PIECE, largestPacket, pacedSender } from './pacing.js?v=4';
import { later, say } from './say.js';
import { describe, describeFlowControl, hex, isHeartbeat, labelBytes, messagesForConnection, splitMessages, statusOf } from './s002.js';

const LOG_LINES = 4000;
const PATIENCE = 10000;
const CHOOSING = later('Choosing the printer');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The page's connection to one S002 over Bluetooth Low Energy, made the way the test page printed: service FF00,
 * listening on FF01 and FF03 before anything is written, writing to FF02 without confirmations through the paced
 * sender, in large packets where they get through. `state` is 'off', 'connecting', 'ready' or 'silent' (connected,
 * but the printer sends nothing); `status` is the last heartbeat. `changed()` follows every change of either. `log` holds what the test page's log
 * holds, with the packets of a job summed up once a second. The printer the user chose is kept while the page is
 * open, so connecting again needs no list; after a failed attempt the list comes back.
 */
export function printerLink(changed) {
  const log = [];
  let chosen = null;
  let link = null;
  let unfinished = new Uint8Array(0);
  let heard = 0;
  let serials = 0;
  let busy = false;
  /** In English, as the whole log is, which is read by whoever looks into a failure. */
  let step = later('Starting');

  function note(line) {
    const now = new Date();
    log.push(`${now.toLocaleTimeString('en-GB')}.${String(now.getMilliseconds()).padStart(3, '0')}  ${line}`);
    if (log.length > LOG_LINES) log.splice(0, log.length - LOG_LINES);
  }

  function begin(next) {
    step = next;
    note(step);
  }

  function set(state) {
    printer.state = state;
    changed();
  }

  function forget() {
    link?.sender.end();
    link = null;
    printer.status = null;
    if (printer.state !== 'off') set('off');
  }

  function closed() {
    note('Bluetooth connection closed');
    forget();
  }

  function received(from, bytes) {
    if (from === 'FF03') {
      link?.sender.hear(bytes);
      if (!busy) note(`RX FF03: ${hex(bytes)} = ${describeFlowControl(bytes)}`);
      return;
    }
    const [found, rest] = splitMessages(Uint8Array.from([...unfinished, ...bytes]));
    unfinished = rest.length > 4096 ? new Uint8Array(0) : rest;
    for (const message of found) {
      const words = describe(message);
      note(`RX FF01: ${hex(message)} = ${words}`);
      heard++;
      if (words.startsWith('serial number')) serials++;
      if (!isHeartbeat(message)) continue;
      printer.status = statusOf(message);
      changed();
    }
  }

  /** Added as listeners, because Bluefy has no `on…` properties. Kept, because adding the same one again after a new connection changes nothing. */
  const listeners = Object.fromEntries(['FF01', 'FF03'].map((name) => [name, ({ target: { value } }) => {
    received(name, new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice());
  }]));

  function* named(parts) {
    step = later('Sending to the printer');
    for (const [name, bytes] of parts) {
      if (bytes.length < 64) note(`TX ${name}: ${hex(bytes)}`);
      yield bytes;
    }
  }

  /** Whether one write of `size` bytes reaches the printer whole: it is full of questions, and the printer answers the last. */
  async function arrives(size) {
    const before = serials;
    try {
      await link.sender.send(link.messages.questionsFilling(size).map(([, bytes]) => bytes), { size });
    } catch (error) {
      note(`   ${answerOf(error)}`);
      return false;
    }
    for (let waited = 0; link && serials === before && waited < 1000; waited += 50) await pause(50);
    note(`   A packet of ${size} bytes ${serials > before ? 'arrives whole' : 'does not arrive whole'}`);
    return serials > before;
  }

  const printer = {
    state: 'off',
    status: null,
    log,

    /**
     * Lets the user choose the printer, then asks the vendor app's connect questions; any message back makes it
     * ready. One that answers the serial number question is tried with large packets. A printer that cannot be
     * reached within ten seconds is given up, as is one `disconnect` is called on.
     */
    async connect() {
      printer.disconnect();
      if (!chosen) begin(CHOOSING);
      const device = chosen ?? await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'S002' }], optionalServices: [fullId(0xff00)] });
      note(`${chosen ? 'Connecting again to' : 'Chosen:'} "${device.name}"`);
      chosen = device;
      set('connecting');
      device.addEventListener('gattserverdisconnected', closed);
      let patience;
      const tooLate = new Promise((_, reject) => {
        patience = setTimeout(() => reject(new Error(say('{step} took too long. Switch the printer on and print again.', { step: say(step) }))), PATIENCE);
      });
      const soon = (answer) => Promise.race([answer, tooLate]);
      try {
        begin(later('Connecting to the printer'));
        const server = await soon(device.gatt.connect());
        begin(later('Looking for the print service'));
        const service = await soon(server.getPrimaryService(fullId(0xff00)));
        const held = {
          FF01: await soon(service.getCharacteristic(fullId(0xff01))),
          FF02: await soon(service.getCharacteristic(fullId(0xff02))),
          FF03: await soon(service.getCharacteristic(fullId(0xff03))).catch(() => null),
        };
        const sender = pacedSender({
          write: (piece) => held.FF02.writeValueWithoutResponse(piece),
          pause,
          held: () => printer.status?.stops.map((stop) => say(stop)).join(', ') || null,
        });
        link = { sender, messages: messagesForConnection(), size: PIECE };
        unfinished = new Uint8Array(0);
        heard = serials = 0;
        begin(later('Listening to the printer'));
        for (const name of ['FF01', 'FF03']) {
          if (!held[name]) continue;
          held[name].addEventListener('characteristicvaluechanged', listeners[name]);
          await soon(held[name].startNotifications());
        }
        clearTimeout(patience);
        note(`Connected, listening on FF01${held.FF03 ? ' and FF03' : '; the printer offers no FF03'}`);
        for (const question of link.messages.connectQuestions(true)) {
          await sender.send(named([question]));
          await pause(100);
        }
        for (let waited = 0; link && !serials && waited < 3000; waited += 100) await pause(100);
        if (link && serials) {
          const size = await largestPacket(sender.announced, arrives);
          if (link) link.size = size;
        }
        if (!link) throw new Error(say('The connection closed again at once.'));
        if (!heard) note('=> The printer sent nothing within 3 seconds');
        set(heard ? 'ready' : 'silent');
      } catch (error) {
        clearTimeout(patience);
        printer.disconnect();
        chosen = null;
        throw error;
      }
    },

    disconnect() {
      forget();
      chosen?.gatt.disconnect();
    },

    /**
     * What to tell the user about a failure: its step and the browser's answer, or nothing when they only closed the
     * list of printers. Bluefy answers a closed list and a request it refuses with the same 2, so there the words fit both.
     */
    explain(error) {
      const answer = answerOf(error);
      note(`=> ${step}: ${answer}`);
      if (step === CHOOSING) {
        return error?.name === 'NotFoundError' ? '' : say('No printer was chosen (the browser answered: {answer}). If no list opened, copy the log under Printer.', { answer });
      }
      if (error?.name === 'Error') return error.message;
      if (error?.name === 'NetworkError') return say('The connection to the printer broke off. If the printer switched itself off, switch it on and print again. If it happens again, choose Careful under Printer.');
      return say('{step} failed (the browser answered: {answer}). Try again, or copy the log under Printer.', { step: say(step), answer });
    },

    /**
     * Prints the rows `copies` times as one strip, `between` dots of paper apart and `feed` dots after the last.
     * Cancelling (`stop()`) ends after the message on its way and feeds like a whole label, so what was printed can be torn off.
     * `progress(share, reason)` gives the share sent, and why the printer holds the job while it does.
     * Answers whether everything was sent.
     */
    async print(rows, { darkness, copies, between, feed, pace }, { stop, progress }) {
      const { sender, messages } = link;
      const size = pace === 'steady' ? link.size : PIECE;
      const total = copies * labelBytes(rows);
      const before = { ...sender.counts };
      const started = performance.now();
      let done = 0;
      let sent = 0;
      let told = started;
      const tell = () => {
        const since = (count) => sender.counts[count] - before[count];
        note(`   ${sent} of ${total} bytes after ${((performance.now() - started) / 1000).toFixed(1)} s: ${since('packets')} packets written, `
          + `${since('reports')} reports on FF03 that add up to ${since('granted')}, ${Math.round(since('waited'))} ms waited for allowance`);
      };
      const follow = (written, reason) => {
        sent = done + written;
        if (performance.now() - told >= 1000) {
          told = performance.now();
          tell();
        }
        progress(sent / total, reason);
      };
      note(`Print: ${rows.length / 72} rows, ${copies} cop${copies === 1 ? 'y' : 'ies'}, darkness ${darkness}, feed ${feed} dots, ${pace} pace, packets of ${size} bytes`);
      busy = true;
      const awake = await navigator.wakeLock?.request('screen').catch(() => null);
      try {
        for (let copy = 0; copy < copies; copy++) {
          const whole = await sender.send(named(messages.label(rows, darkness)), { pace: PACES[pace], size, stop, progress: follow });
          if (!whole) note('Cancelled');
          if (sent) await sender.send(named(messages.feed(whole && copy < copies - 1 ? between : feed)));
          if (!whole) return false;
          done += labelBytes(rows);
        }
        return true;
      } catch (error) {
        // The printer holds half a message, so nothing more can be sent over this connection.
        printer.disconnect();
        throw error;
      } finally {
        tell();
        busy = false;
        awake?.release();
      }
    },

    async feed(dots) {
      await link.sender.send(named(link.messages.feed(dots)));
    },
  };
  return printer;
}
