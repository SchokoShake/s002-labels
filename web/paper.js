/**
 * By how many dots a label moves so that its middle lies where the vendor app has it on each roll: its page is 554 dots
 * wide and begins 6 dots into the print head on 57 mm paper, 15 dots on 53 mm.
 */
const MIDDLES = { 57: -5, 53: 4 };

/** Each roll keeps the sideways position that was set for it. One that was measured before a roll was picked belongs to the first pick. */
export function takeRoll(settings, width) {
  const known = settings.paper ? settings.shifts[width] : settings.shift || undefined;
  settings.shifts = { ...settings.shifts, ...(settings.paper && { [settings.paper]: settings.shift }) };
  settings.shift = known ?? MIDDLES[width];
  settings.paper = width;
}
