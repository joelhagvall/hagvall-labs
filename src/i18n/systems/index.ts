// Copy for the Systems Without an API page. Kept out of `../index.ts` on
// purpose so it ships in its own page chunk instead of the always-loaded
// root chunk.
import sv from './sv.json'
import en from './en.json'

// Each language is checked against the other, so a key missing in either
// file fails `tsc`.
export const systemsCopy = { sv: sv satisfies typeof en, en: en satisfies typeof sv }
