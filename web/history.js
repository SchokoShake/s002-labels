import { later, say } from './say.js';

const PICTURE = 's002.picture.';
const HISTORY = 's002.history.';
const MOST = 61;

/**
 * The recent states of every label, for going back to them. A state is the text of a label's length, direction and
 * items. They are stored under the label's id and never inside the label, so nothing that leaves the device has them.
 *
 * They share the browser's little room with the labels and pictures and give way to them, so everything the page
 * stores goes through put(). A picture stays while the storage or `inHand()` names it: the text of all labels the
 * page holds, with what it is about to store or may still bring back.
 */
export function historyIn(storage, inHand) {
  let id = null;
  let states = [];
  let at = 0;
  /** The open label's history as this tab last read or wrote it. */
  let stored = null;

  const keys = (start = '') => Object.keys(storage).filter((key) => key.startsWith(start));

  function set(key, value) {
    try {
      storage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  /** Drops the histories of labels that are gone, then the pictures nothing names. Returns whether it found any. */
  function clean() {
    const texts = (some) => some.map((key) => storage.getItem(key)).join('\n');
    const drop = (start, named) => {
      const lost = keys(start).filter((key) => !named.includes(key.slice(start.length)));
      for (const key of lost) storage.removeItem(key);
      return lost.length;
    };
    const named = inHand() + texts(keys().filter((key) => !key.startsWith(HISTORY) && !key.startsWith(PICTURE)));
    const histories = drop(HISTORY, named);
    return drop(PICTURE, named + states.join('\n') + texts(keys(HISTORY))) + histories > 0;
  }

  /** Makes room with what is missed least. The open label's history goes last, and state by state. */
  function giveUp() {
    if (clean()) return true;
    const when = (key) => JSON.parse(storage.getItem(key)).when;
    const [oldest] = keys(HISTORY).filter((key) => key !== HISTORY + id).sort((one, other) => when(one) - when(other));
    if (!oldest && states.length < 2) return false;
    storage.removeItem(oldest ?? HISTORY + id);
    if (oldest) return true;
    if (at) {
      states.shift();
      at--;
    } else states.pop();
    return true;
  }

  function write() {
    const key = HISTORY + id;
    while (states.length > 1 && !set(key, JSON.stringify({ when: Date.now(), at, states }))) giveUp();
    if (states.length < 2) storage.removeItem(key);
    stored = storage.getItem(key);
  }

  /** Takes a label's new state in after the current one, in place of those that were after it. */
  function add(state) {
    if (state === states[at]) return;
    states.splice(at + 1, Infinity, state);
    if (states.length > MOST) states.shift();
    at = states.length - 1;
    write();
  }

  return {
    clean,
    add,
    get states() { return states; },
    get at() { return at; },
    /** Whether another tab has changed the open label's history or given it up. */
    get stale() { return storage.getItem(HISTORY + id) !== stored; },

    /** Goes on with a label's history. One that was changed without it, by an older page, has that as its last change. */
    open(label, state) {
      id = label;
      stored = storage.getItem(HISTORY + id);
      ({ states, at } = JSON.parse(stored) ?? { states: [state], at: 0 });
      add(state);
    },

    go(to) {
      at = to;
      write();
      return states[at];
    },

    /** Stores a value and gives up history for it if it must; if even that is not enough, nothing is given up. */
    put(key, value) {
      if (set(key, value)) return true;
      const before = { states: [...states], at, entries: keys().map((one) => [one, storage.getItem(one)]) };
      while (giveUp()) {
        if (!set(key, value)) continue;
        write();
        return true;
      }
      ({ states, at } = before);
      for (const [one, text] of before.entries) storage.setItem(one, text);
      return false;
    },
  };
}

const NAMES = { text: later('Text'), picture: later('Picture'), design: later('Design'), frame: later('Frame'), line: later('Line'), qr: later('QR') };
/** What a change did, by the fields that differ. One change can touch several, so the first that fits says it. */
const TYPED = [[later('{item} edited'), 'text'], [later('{item} resized'), 'size']];
const DONE = [
  [later('{item} turned'), 'angle'], [later('{item} resized'), 'w', 'inset'], [later('{item} aligned'), 'align'], [later('{item} moved'), 'x', 'y'],
  [later('{item} changed'), 'weight', 'method', 'light', 'thick', 'round', 'style'],
];

/** Says in a few words what makes a state differ from the one before it. */
export function changeOf(before, after) {
  const [was, now] = [JSON.parse(before), JSON.parse(after)];
  const missing = (some, others) => some.find(({ id }) => !others.some((other) => other.id === id));
  const added = missing(now.items, was.items);
  if (added) return say('{item} added', { item: say(NAMES[added.type]) });
  const deleted = missing(was.items, now.items);
  if (deleted) return say('{item} deleted', { item: say(NAMES[deleted.type]) });
  const said = (changes) => changes.flatMap(([did, ...fields]) => now.items
    .filter((item, at) => fields.some((field) => item[field] !== was.items[at][field])).map(({ type }) => say(did, { item: say(NAMES[type]) })))[0];
  // A longer text can lengthen the label, and a new length moves the items.
  return said(TYPED)
    ?? (was.wide !== now.wide ? (now.wide ? say('Along') : say('Across')) : was.length !== now.length ? say('{length} mm long', { length: now.length }) : said(DONE) ?? say('Changed'));
}
