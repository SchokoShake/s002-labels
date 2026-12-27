/**
 * What the page says, in the language the user chose. Every text is written in English where it is used, and a
 * language's table (web/languages/) holds its own words for it under that English text; `{name}` in a text stands for
 * a value. A text a table does not have is said in English.
 *
 * The tables come from the page and are not imported here: a changed table then needs a new `?v=` in one place, and
 * all modules keep sharing the one copy of this file that knows the language.
 */
let code = 'en';
let table = {};

/** `its` is the language's table; English has no texts in its own. */
export function speak(language, its) {
  code = language;
  table = its;
}

export const language = () => code;
export const say = (text, values) => (table.texts?.[text] ?? text).replace(/\{(\w+)\}/g, (_, name) => values[name]);
/** Marks a text that is handed to say() later by a variable, so that the test finds it. */
export const later = (text) => text;
/** The name of a design or a border, and the words a search finds it by. */
export const named = (one) => table[one.size ? 'designs' : 'borders']?.[one.id] ?? [one.name, one.words];
