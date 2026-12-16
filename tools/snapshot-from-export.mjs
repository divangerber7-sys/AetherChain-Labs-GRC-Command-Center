// Derives the UI snapshot (phase0/notion-snapshot.json) from the full Notion export (data/notion-full.json),
// using the same module mapping as the backend. Formula and rollup fields are not exported; the UI computes them.
import fs from 'node:fs';
import { MODULES } from '../backend/src/config.js';
const full = JSON.parse(fs.readFileSync(new URL('../data/notion-full.json', import.meta.url), 'utf8'));
const prev = JSON.parse(fs.readFileSync(new URL('../phase0/notion-snapshot.json', import.meta.url), 'utf8'));
const SINGULAR = ['risk', 'control', 'evidence', 'finding', 'test', 'action', 'audit', 'process'];
const data = {}, counts = {};
for (const [m, cfg] of Object.entries(MODULES)) {
  const db = full.databases[cfg.db]; if (!db) throw new Error('Missing database ' + cfg.db);
  data[m] = db.rows.map(({ p }) => {
    const r = { id: p[cfg.title] };
    for (const [k, prop] of Object.entries(cfg.fields)) { const v = p[prop]; if (v !== undefined && v !== null && !Array.isArray(v)) r[k] = v; }
    const rel = {};
    for (const [k, [prop]] of Object.entries(cfg.relations || {})) { const v = p[prop]; if (!v || !v.length) continue; if (SINGULAR.includes(k)) { r[k] = v[0]; if (v.length > 1) rel[k] = v; } else rel[k] = v; }
    if (Object.keys(rel).length) r.rel = rel;
    return r;
  }).sort((a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true }));
  counts[m] = data[m].length;
}
// SOC 2 rows show the own-words summary (AICPA text is licensed); other frameworks show the official reference.
for (const f of data.frameworks) if (/^(CC\d|A1\.|C1\.|PI1\.|P\d)/.test(f.id) && f.summary) f.name = f.summary + ' (own-words summary)';
const out = { meta: { source: 'Notion snapshot', asOf: full.meta.exportedAt, counts, patches: prev.meta.patches, derivedFrom: 'data/notion-full.json' }, data };
fs.writeFileSync(new URL('../phase0/notion-snapshot.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('Snapshot written', JSON.stringify(counts));
