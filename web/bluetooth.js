/** The full text form of a 16-bit Bluetooth id. Chrome also takes the number; Bluefy on the iPhone refuses a request that holds one. */
export const fullId = (number) => `0000${number.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`;

/** What a browser gave as its reason. Bluefy rejects with a bare number, or with nothing, where Chrome gives an Error. */
export const answerOf = (reason) => [reason?.name, reason?.message].filter(Boolean).join(': ') || String(reason);
