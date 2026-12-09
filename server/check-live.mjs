// Live check against the real APIs (uses quota): node server/check-live.mjs [barcode ...]
// Prints which sources answered for each barcode, so "verified" claims in docs/DATA_SOURCES.md stay honest.
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './util.mjs';
import { lookup, search } from './catalog.mjs';

const env = loadEnv(join(dirname(fileURLToPath(import.meta.url)), '.env'));
const codes = process.argv.slice(2).length ? process.argv.slice(2) : ['4901305410197', '4550516474568', '45019517', '049000028911', '8801043014809'];
for (const c of codes) {
  const r = await lookup(c, env);
  console.log(`${c} [${r.country || '?'}] ${r.found ? '✓ ' + r.name : '✗ not found'}`);
  for (const t of r.tried || []) console.log(`   ${t.ok ? (t.found ? 'found  ' : 'no hit ') : 'ERROR  '} ${t.id}${t.error ? ' · ' + t.error : ''}`);
  if (r.found) console.log(`   fields: ${Object.entries(r.fieldSources).map(([k, v]) => `${k}←${v}`).join(', ')}${Object.keys(r.prices).length ? ' · prices ' + JSON.stringify(r.prices) : ''}`);
}
const s = await search('matcha milk', 'JP', env);
console.log(`search "matcha milk" JP: ${s.results.length} results from ${[...new Set(s.results.map(x => x.source))].join(', ')}`);
