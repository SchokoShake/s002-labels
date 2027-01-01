import { answerOf, fullId } from './bluetooth.js';
import { LARGE, PACES, PIECE, largestPacket, pacedSender } from './pacing.js?v=5';
import { later, say } from './say.js';
import { describe, describeFlowControl, hex, isHeartbeat, labelBytes, messagesForConnection, splitMessages, statusOf } from './s002.js';

const LOG_LINES = 4000;
const PATIENCE = 10000;
const CHOOSING = later('Choosing the printer');
/** Five large packets: fewer than the seven the printer's chip takes at once. */
const UNCHECKED = 5 * LARGE;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The page's connection to one S002 over Bluetooth Low Energy, made the way the test page printed: service FF00,
 * listening on FF01 and FF03 before anything is written, writing to FF02 without confirmations through the paced
 * sender, in large packets where they get through. `state` is 'off', 'connecting', 'ready', 'silent' (connected,
 * but the printer sends nothing) or 'unheard' (the same on an iPhone or iPad, where it can be the browser that passes
 * nothing on, so the page prints all the same); `status` is the last heartbeat. `changed()` follows every change of either. `log` holds what the test page's log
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
    if (found.length && printer.state === 'unheard') set('ready');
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
    if (!value) return note(`The browser reports something new on ${name}, but not what`);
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

  async function listen(held) {
    for (const name of ['FF01', 'FF03']) {
      if (!held[name]) continue;
      held[name].addEventListener('characteristicvaluechanged', listeners[name]);
      const asked = performance.now();
      await held[name].startNotifications();
      note(`Listening on ${name}, said the browser after ${Math.round(performance.now() - asked)} ms`);
    }
  }

  async function ask(patience) {
    const { sender, messages } = link;
    for (const question of messages.connectQuestions(true)) {
      await sender.send(named([question]));
      await pause(100);
    }
    for (let waited = 0; link && !serials && waited < patience; waited += 100) await pause(100);
  }

  /** What `step` gives, or nothing when it takes longer than two seconds, is refused, or is missing in this browser. */
  const attempt = (step) => Promise.race([(async () => step())(), pause(2000).then(() => { throw 'no answer within 2 s'; })])
    .catch((error) => { note(`   ${step}: ${answerOf(error)}`); });

  /**
   * Bluefy says that it listens before the printer has agreed, and an iPad was seen to offer FF00 twice. So this
   * listens once more where the page listened, then on each further FF00, and writes there too.
   */
  async function listenAgain(server) {
    const first = link.held;
    note('=> Nothing heard. Listening once more');
    for (const name of ['FF01', 'FF03']) await attempt(() => first[name]?.stopNotifications());
    await attempt(() => listen(first));
    if (link) await ask(1500);
    const services = await attempt(() => server.getPrimaryServices()) ?? [];
    for (const service of services.filter(({ uuid }) => /^(0000)?ff00/i.test(uuid)).slice(1)) {
      if (!link || heard) return;
      note('=> Nothing heard. Listening and writing on the next FF00');
      const held = await attempt(() => channels(service));
      if (!held || !link) continue;
      for (const name of ['FF01', 'FF03']) link.held[name]?.removeEventListener('characteristicvaluechanged', listeners[name]);
      link.held = held;
      await attempt(() => listen(held));
      if (link) await ask(1500);
    }
    if (link && !heard) {
      link.held = first;
      for (const name of ['FF01', 'FF03']) first[name]?.addEventListener('characteristicvaluechanged', listeners[name]);
    }
  }

  async function channels(service) {
    return {
      FF01: await service.getCharacteristic(fullId(0xff01)),
      FF02: await service.getCharacteristic(fullId(0xff02)),
      FF03: await service.getCharacteristic(fullId(0xff03)).catch(() => null),
    };
  }

  /**
   * Whether the printer's chip answers a read, which it does after what was written before. This is the only brake on
   * a printer that is not heard: iOS drops packets written faster than it sends them, and Bluefy does not say so.
   */
  async function caughtUp() {
    const { echo, unchecked } = link;
    const asked = performance.now();
    const answered = await attempt(() => echo.readValue().then(() => true));
    if (answered) note(`   ${unchecked} bytes more, and the chip answers a read after ${Math.round(performance.now() - asked)} ms`);
    return answered;
  }

  async function write(piece) {
    await link.held.FF02.writeValueWithoutResponse(piece);
    if (!link?.echo) return;
    link.unchecked += piece.length;
    if (link.unchecked < UNCHECKED) return;
    if (!await caughtUp() && link && !await caughtUp()) {
      throw new Error(say('The printer has stopped taking data. Switch it off and on, then print again. If it happens again, choose Careful under Printer.'));
    }
    if (link) link.unchecked = 0;
  }

  const printer = {
    state: 'off',
    status: null,
    log,

    /**
     * Lets the user choose the printer, then asks the vendor app's connect questions; any message back makes it
     * ready. One that answers the serial number question is tried with large packets; one that is not heard on an
     * iPhone or iPad gets them if its chip answers reads. A printer that cannot be
     * reached within ten seconds is given up, as is one `disconnect` is called on.
     */
    async connect() {
      const apple = /iPhone|iPad|Bluefy/.test(navigator.userAgent);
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
        const held = await soon(channels(service));
        const sender = pacedSender({
          write,
          pause,
          held: () => printer.status?.stops.map((stop) => say(stop)).join(', ') || null,
        });
        link = { sender, held, messages: messagesForConnection(), size: PIECE, echo: null, unchecked: 0 };
        unfinished = new Uint8Array(0);
        heard = serials = 0;
        begin(later('Listening to the printer'));
        await soon(listen(held));
        clearTimeout(patience);
        note(`Connected${held.FF03 ? '' : '; the printer offers no FF03'}`);
        await ask(3000);
        if (link && !heard && apple) await listenAgain(server);
        if (link && serials) {
          const size = await largestPacket(sender.announced, arrives);
          if (link) link.size = size;
        } else if (link && !heard && apple) {
          const descriptors = await attempt(() => link.held.FF01.getDescriptors()) ?? [];
          if (link) link.echo = descriptors.find(({ uuid }) => /^(0000)?2902/i.test(uuid));
          if (link?.echo && !await caughtUp() && link) link.echo = null;
          // iOS passes on 182 bytes at least to a chip that takes 240.
          if (link?.echo) link.size = LARGE;
        }
        if (!link) throw new Error(say('The connection closed again at once.'));
        if (!heard) note(`=> The printer was not heard${apple ? `. Printing without its answers, in packets of at most ${link.size} bytes` : ' within 3 seconds'}`);
        set(heard ? 'ready' : apple ? 'unheard' : 'silent');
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
      if (printer.state === 'unheard' && !link.echo) pace = 'careful';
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
      note(`Print: ${rows.length / 72} rows, ${copies} cop${copies === 1 ? 'y' : 'ies'}, darkness ${darkness}, feed ${feed} dots, ${pace} pace, packets of ${size} bytes${printer.state === 'unheard' ? ', the printer is not heard' : ''}`);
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
