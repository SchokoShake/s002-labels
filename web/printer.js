import { pacedSender } from './pacing.js';
import { describe, describeFlowControl, hex, isHeartbeat, labelBytes, messagesForConnection, splitMessages, statusOf } from './s002.js';

const LOG_LINES = 4000;
const PATIENCE = 10000;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The page's connection to one S002 over Bluetooth Low Energy, made the way the test page printed: service FF00,
 * listening on FF01 and FF03 before anything is written, writing to FF02 without confirmations through the paced
 * sender. `state` is 'off', 'connecting', 'ready' or 'silent' (connected, but the printer sends nothing);
 * `status` is the last heartbeat. `changed()` follows every change of either. `log` holds what the test page's log
 * holds, with the pieces of a job summed up once a second. The printer the user chose is kept while the page is
 * open, so connecting again needs no list; after a failed attempt the list comes back.
 */
export function printerLink(changed) {
  const log = [];
  let chosen = null;
  let link = null;
  let unfinished = new Uint8Array(0);
  let heard = 0;
  let busy = false;

  function note(line) {
    const now = new Date();
    log.push(`${now.toLocaleTimeString('en-GB')}.${String(now.getMilliseconds()).padStart(3, '0')}  ${line}`);
    if (log.length > LOG_LINES) log.splice(0, log.length - LOG_LINES);
  }

  function set(state) {
    printer.state = state;
    changed();
  }

  function received(from, bytes) {
    if (from === 'FF03') {
      if (bytes[0] === 1 && bytes.length === 2) link?.sender.grant(bytes[1]);
      if (!busy) note(`RX FF03: ${hex(bytes)} = ${describeFlowControl(bytes)}`);
      return;
    }
    const [found, rest] = splitMessages(Uint8Array.from([...unfinished, ...bytes]));
    unfinished = rest.length > 4096 ? new Uint8Array(0) : rest;
    for (const message of found) {
      note(`RX FF01: ${hex(message)} = ${describe(message)}`);
      heard++;
      if (!isHeartbeat(message)) continue;
      printer.status = statusOf(message);
      changed();
    }
  }

  function* named(parts) {
    for (const [name, bytes] of parts) {
      if (bytes.length < 64) note(`TX ${name}: ${hex(bytes)}`);
      yield bytes;
    }
  }

  const printer = {
    state: 'off',
    status: null,
    log,
    note,

    /**
     * Lets the user choose the printer, then asks the vendor app's connect questions; any message back makes it
     * ready. A printer that cannot be reached within ten seconds is given up, as is one `disconnect` is called on.
     */
    async connect() {
      printer.disconnect();
      const device = chosen ?? await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'S002' }], optionalServices: [0xff00] });
      note(`${chosen ? 'Connecting again to' : 'Chosen:'} "${device.name}"`);
      chosen = device;
      set('connecting');
      device.ongattserverdisconnected = () => {
        note('Bluetooth connection closed');
        printer.disconnect();
      };
      let late = false;
      const patience = setTimeout(() => {
        late = true;
        device.gatt.disconnect();
      }, PATIENCE);
      try {
        const service = await (await device.gatt.connect()).getPrimaryService(0xff00);
        clearTimeout(patience);
        const held = {};
        for (const characteristic of await service.getCharacteristics()) held[characteristic.uuid.slice(4, 8).toUpperCase()] = characteristic;
        if (!held.FF01 || !held.FF02) throw new Error('This device does not offer FF01 and FF02.');
        const sender = pacedSender({
          write: (piece) => held.FF02.writeValueWithoutResponse(piece),
          pause,
          held: () => printer.status?.stops.join(', ') || null,
        });
        link = { sender, messages: messagesForConnection() };
        unfinished = new Uint8Array(0);
        heard = 0;
        for (const name of ['FF01', 'FF03']) {
          if (!held[name]) continue;
          held[name].oncharacteristicvaluechanged = ({ target: { value } }) => received(name, new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice());
          await held[name].startNotifications();
        }
        note(`Connected, listening on FF01${held.FF03 ? ' and FF03' : '; the printer offers no FF03'}`);
        for (const question of link.messages.connectQuestions(true)) {
          await sender.send(named([question]));
          await pause(100);
        }
        for (let waited = 0; link && !heard && waited < 3000; waited += 100) await pause(100);
        if (!link) throw new Error('The connection closed again at once.');
        if (!heard) note('=> The printer sent nothing within 3 seconds');
        set(heard ? 'ready' : 'silent');
      } catch (error) {
        clearTimeout(patience);
        printer.disconnect();
        chosen = null;
        throw late ? new Error('The printer does not answer. Switch it on and print again.') : error;
      }
    },

    disconnect() {
      link = null;
      printer.status = null;
      chosen?.gatt.disconnect();
      if (printer.state !== 'off') set('off');
    },

    /**
     * Prints the rows `copies` times as one strip, `between` dots of paper apart and `feed` dots after the last.
     * Cancelling (`stop()`) ends after the message on its way and feeds like a whole label, so what was printed can be torn off.
     * `progress(share, reason)` gives the share sent, and why the printer holds the job while it does.
     * Answers whether everything was sent.
     */
    async print(rows, { darkness, copies, between, feed, gap }, { stop, progress }) {
      const { sender, messages } = link;
      const total = copies * labelBytes(rows);
      const before = { ...sender.counts };
      const started = performance.now();
      let done = 0;
      let sent = 0;
      let told = started;
      const tell = () => {
        const since = (count) => sender.counts[count] - before[count];
        note(`   ${sent} of ${total} bytes after ${((performance.now() - started) / 1000).toFixed(1)} s: ${since('pieces')} pieces written, `
          + `${since('granted')} allowed, ${since('unallowed')} written without allowance, ${since('waited')} ms waited for allowance`);
      };
      const follow = (written, reason) => {
        sent = done + written;
        if (performance.now() - told >= 1000) {
          told = performance.now();
          tell();
        }
        progress(sent / total, reason);
      };
      note(`Print: ${rows.length / 72} rows, ${copies} cop${copies === 1 ? 'y' : 'ies'}, darkness ${darkness}, feed ${feed} dots, ${gap} ms between pieces`);
      busy = true;
      const awake = await navigator.wakeLock?.request('screen').catch(() => null);
      try {
        for (let copy = 0; copy < copies; copy++) {
          const whole = await sender.send(named(messages.label(rows, darkness)), { gap, stop, progress: follow });
          if (!whole) note('Cancelled');
          if (sent) await sender.send(named(messages.feed(whole && copy < copies - 1 ? between : feed)), { gap });
          if (!whole) return false;
          done += labelBytes(rows);
        }
        return true;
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
