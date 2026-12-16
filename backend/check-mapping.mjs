import fs from 'node:fs';
import { MODULES } from './src/config.js';
const inv = JSON.parse(fs.readFileSync(new URL('../phase0/schema-inventory.json', import.meta.url)));
const byDb = Object.fromEntries(inv.databases.map(d => [d.db, d]));
let errors = 0;
for (const [m, def] of Object.entries(MODULES)) {
  const d = byDb[def.db]; if (!d) { console.log('MISSING DB', m, def.db); errors++; continue; }
  const names = new Map(d.props.map(p => [p.n, p]));
  const t = names.get(def.title); if (!t || t.t !== 'title') { console.log('TITLE', m, def.title); errors++; }
  for (const [k, n] of Object.entries(def.fields)) if (!names.has(n)) { console.log('FIELD', m, k, n); errors++; }
  for (const [k, [n, target]] of Object.entries(def.relations)) { const p = names.get(n); if (!p || p.t !== 'relation') { console.log('REL', m, k, n); errors++; continue; } if (p.r !== MODULES[target].db) { console.log('REL TARGET', m, k, p.r, '!=', MODULES[target].db); errors++; } }
  for (const w of def.writable) { const n = def.fields[w] || def.relations[w]?.[0]; const p = names.get(n); if (!p) { console.log('WRITABLE unknown', m, w); errors++; } else if (['formula', 'rollup'].includes(p.t)) { console.log('WRITABLE read-only', m, w); errors++; } }
}
const rows = Object.values(MODULES).reduce((a, d) => a + byDb[d.db].rows, 0);
console.log(errors ? `FAIL ${errors} errors` : `OK: ${Object.keys(MODULES).length} modules, all properties, relation targets and writable fields verified against inventory (${rows} rows in mapped DBs)`);
process.exit(errors ? 1 : 0);
