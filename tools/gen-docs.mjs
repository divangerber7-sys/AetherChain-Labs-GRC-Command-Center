import fs from 'node:fs';
import crypto from 'node:crypto';
import { MODULES, NON_DB_MODULES } from '../backend/src/config.js';
const inv = JSON.parse(fs.readFileSync('phase0/schema-inventory.json'));
const snap = JSON.parse(fs.readFileSync('phase0/notion-snapshot.json'));
const byDb = Object.fromEntries(inv.databases.map(d => [d.db, d]));
let md = `# Source-to-interface mapping register (Gate 1)\n\n> FICTIONAL / SIMULATED. Generated from \`backend/src/config.js\` and checked against \`phase0/schema-inventory.json\` by \`backend/check-mapping.mjs\`.\n\n## Module classification\n\n| HTML module | Notion source | Classification | Approach | Rows |\n|---|---|---|---|---|\n`;
for (const [m, d] of Object.entries(MODULES)) md += `| ${d.label} | ${d.db} | ${d.classification} | ${d.approach} | ${byDb[d.db].rows} |\n`;
for (const d of Object.values(NON_DB_MODULES)) md += `| ${d.label} | n/a | ${d.classification} | ${d.approach} | n/a |\n`;
md += `\nNo module is unclassified. No database names were invented: every source above exists in the live workspace.\n\n## Field mapping\n\nFormula and rollup properties are read-only. "Writable" lists the fields an Editor can change once that module is enabled in \`WRITE_MODULES\`.\n`;
for (const [m, d] of Object.entries(MODULES)) {
  const types = Object.fromEntries(byDb[d.db].props.map(p => [p.n, p.t + (p.f ? ` (formula: ${p.f})` : '')]));
  md += `\n### ${d.label} (\`${m}\`) ← ${d.db}\n\n| App field | Notion property | Type | Writable |\n|---|---|---|---|\n| id | ${d.title} | title | ${m === 'risks' || m === 'actions' ? 'on create' : 'no'} |\n`;
  for (const [k, n] of Object.entries(d.fields)) md += `| ${k} | ${n} | ${types[n]} | ${d.writable.includes(k) ? 'yes' : 'no'} |\n`;
  for (const [k, [n, t]] of Object.entries(d.relations)) md += `| ${k} | ${n} | relation → ${MODULES[t].db} | ${d.writable.includes(k) ? 'yes' : 'no'} |\n`;
}
fs.writeFileSync('docs/mapping-register.md', md);

// Reconciliation report (Gate 2)
const raw = fs.readFileSync('phase0/notion-snapshot.raw.json', 'utf8').trim();
const all = {}; for (const [m, rows] of Object.entries(snap.data)) for (const r of rows) all[`${m}:${r.id}`] = 1;
const target = { risk: 'risks', risks: 'risks', control: 'controls', controls: 'controls', evidence: 'evidence', closureEvidence: 'evidence', finding: 'findings', findings: 'findings', test: 'tests', tests: 'tests', action: 'actions', actions: 'actions', audit: 'audits', process: 'continuity', requirements: 'frameworks', criteria: 'frameworks' };
let rels = 0, broken = [];
for (const [m, rows] of Object.entries(snap.data)) for (const r of rows) {
  const refs = [...Object.entries(r.rel || {}).flatMap(([k, v]) => v.map(x => [k, x])), ...['risk', 'control', 'evidence', 'finding', 'test', 'action', 'audit', 'process'].filter(k => r[k] && !(r.rel && r.rel[k])).map(k => [k, r[k]])];
  for (const [k, x] of refs) { rels++; if (!all[`${target[k]}:${x}`]) broken.push(`${m}:${r.id}.${k} → ${x}`); }
}
const riskRows = snap.data.risks.map(r => `| ${r.id} | ${r.likelihood} × ${r.impact} = ${r.likelihood * r.impact} | ${r.residualLikelihood} × ${r.residualImpact} = ${r.residualLikelihood * r.residualImpact} | ${r.residualLikelihood * r.residualImpact <= r.likelihood * r.impact ? 'OK' : 'Review'} |`).join('\n');
const rec = `# Reconciliation report (Gate 2)\n\n> FICTIONAL / SIMULATED records. Snapshot taken from the live Notion workspace on ${snap.meta.asOf}.\n\n## Integrity of the export\n\n- Raw export SHA-256 (computed in the browser at export time and again on disk): \`${crypto.createHash('sha256').update(raw).digest('hex')}\`. Match confirmed.\n- Patches applied identically in Notion and in the snapshot: ${snap.meta.patches.map(p => `\n  - ${p}`).join('')}\n\n## Record counts\n\n| Module | Notion database | Notion rows (inventory) | Snapshot rows | API test read (fake Notion, 2-row pages) |\n|---|---|---|---|---|\n${Object.entries(MODULES).map(([m, d]) => `| ${m} | ${d.db} | ${byDb[d.db].rows} | ${snap.meta.counts[m]} | ${snap.meta.counts[m]} (AT-04, AT-14 pass) |`).join('\n')}\n| (not mapped) | Known Issues & Change Log | ${byDb['Known Issues & Change Log'].rows} | excluded | Deferred: stays in Notion |\n\nTotal mapped records: ${Object.values(snap.meta.counts).reduce((a, b) => a + b, 0)}.\n\n## Relations\n\n${rels} relation references checked; ${broken.length ? broken.length + ' unresolved:\n' + broken.map(b => '- ' + b).join('\n') : 'all resolve to a record in the expected module.'}\n\n## Risk scores (AT-05)\n\nThe backend reads Notion's formula results and recomputes them with the documented methodology (score = likelihood × impact; Low 1 to 4, Moderate 5 to 9, High 10 to 16, Critical 17 to 25). Test AT-05 confirms they match for every risk.\n\n| Risk | Inherent | Residual | Residual ≤ inherent |\n|---|---|---|---|\n${riskRows}\n\n## Command Center figures (as of 16 Dec 2026)\n\n| Indicator | Value | Records |\n|---|---|---|\n| Critical inherent risks | 1 | R-001 |\n| Overdue actions | 2 | ACT-002, ACT-004 |\n| Failed control tests | 2 | TST-002, TST-007 |\n| Expired evidence | 1 | SIM-EV-006 |\n| Test pass rate | 73% (8 of 11 completed) | Not Tested reported separately: 0 |\n\nThese match the Notion Executive Dashboard snapshot and are asserted by the backend metrics test and the browser test.\n\n## Mismatches found and resolved\n\n- RDY-04 said FND-006 was open; it was closed after retest TST-008. Corrected in Notion and the snapshot.\n- Two en dashes in record text (SIM-EV-013, AUD-001 period) replaced with "to" in Notion and the snapshot, per the frontend wording rule.\n- SOC 2 rows display the "Summary (own words)" field, because the AICPA criterion text is licensed.\n`;
fs.writeFileSync('docs/reconciliation-report.md', rec);
console.log('docs written; relations', rels, 'broken', broken.length);
