// Copy for the MCP Integration page. Kept out of `../index.ts` so it ships
// in its own page chunk instead of the always-loaded root chunk.
import sv from './sv.json'
import en from './en.json'

// Each language is checked against the other, so a key missing in either
// file fails `tsc`.
export const mcpCopy = { sv: sv satisfies typeof en, en: en satisfies typeof sv }
