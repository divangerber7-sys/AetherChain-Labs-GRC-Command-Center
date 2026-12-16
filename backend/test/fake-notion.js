// In-memory fake of the Notion API, built from the real Phase 0 snapshot and schema inventory,
// so tests exercise realistic records, relations and pagination without network access.
import fs from 'node:fs';
import { MODULES, DB_PREFIX } from '../src/config.js';

const inv = JSON.parse(fs.readFileSync(new URL('../../phase0/schema-inventory.json', import.meta.url)));
const snap = JSON.parse(fs.readFileSync(new URL('../../phase0/notion-snapshot.json', import.meta.url)));
const typeMap = { text: 'rich_text' };

export function createFakeNotion({ pageSize = 2 } = {}) {
  const dbs = {}; const pages = {}; const calls = []; let failNext = []; let clock = Date.parse('2026-12-16T15:30:00Z');
  const tick = () => new Date(clock += 60_000).toISOString();
  const rt = (s) => (s == null ? [] : [{ plain_text: String(s), text: { content: String(s) } }]);
  const byDbName = Object.fromEntries(inv.databases.map(d => [d.db, d]));

  for (const [m, def] of Object.entries(MODULES)) {
    const d = byDbName[def.db];
    const id = `db-${m}`;
    const properties = {};
    for (const p of d.props) {
      const type = typeMap[p.t] || p.t;
      const prop = { id: p.n, name: p.n, type };
      if (type === 'select') prop.select = { options: p.o.map(n => ({ name: n })) };
      if (type === 'status') prop.status = { options: p.o.map(n => ({ name: n })) };
      properties[p.n] = prop;
    }
    dbs[id] = { id, module: m, title: DB_PREFIX + def.db, properties, pages: [] };
  }
  // Pages: give every snapshot record a page id first, so relations can resolve.
  const pid = (m, displayId) => `pg-${m}-${displayId}`;
  for (const [m] of Object.entries(MODULES)) for (const r of snap.data[m] || []) { pages[pid(m, r.id)] = null; dbs[`db-${m}`].pages.push(pid(m, r.id)); }
  for (const [m, def] of Object.entries(MODULES)) {
    const db = dbs[`db-${m}`];
    for (const r of snap.data[m] || []) {
      const props = {};
      for (const [name, sp] of Object.entries(db.properties)) props[name] = { type: sp.type, ...empty(sp.type) };
      props[def.title] = { type: 'title', title: rt(r.id) };
      for (const [k, name] of Object.entries(def.fields)) {
        const sp = db.properties[name]; if (!sp || r[k] === undefined) continue;
        props[name] = setValue(sp.type, r[k]);
      }
      for (const [k, [name, target]] of Object.entries(def.relations)) {
        const ids = r.rel?.[k] || (r[k] ? [r[k]] : []);
        props[name] = { type: 'relation', relation: ids.filter(x => (`${pid(target, x)}` in pages)).map(x => ({ id: pid(target, x) })) };
      }
      pages[pid(m, r.id)] = { object: 'page', id: pid(m, r.id), parent: { database_id: db.id }, archived: false, last_edited_time: '2026-12-16T15:00:00.000Z', properties: props };
      if (m === 'risks') recomputeRisk(pages[pid(m, r.id)]);
    }
  }

  function empty(type) {
    return { title: { title: [] }, rich_text: { rich_text: [] }, number: { number: null }, select: { select: null }, status: { status: null }, date: { date: null }, checkbox: { checkbox: false }, url: { url: null }, relation: { relation: [] }, formula: { formula: { type: 'string', string: null } }, rollup: { rollup: { type: 'array', array: [] } }, file: { files: [] } }[type] || {};
  }
  function setValue(type, v) {
    switch (type) {
      case 'rich_text': return { type, rich_text: rt(v) };
      case 'number': return { type, number: v };
      case 'select': return { type, select: v == null ? null : { name: v } };
      case 'status': return { type, status: v == null ? null : { name: v } };
      case 'date': return { type, date: v ? { start: v } : null };
      case 'formula': return { type, formula: typeof v === 'number' ? { type: 'number', number: v } : { type: 'string', string: v } };
      default: return { type, rich_text: rt(v) };
    }
  }
  function recomputeRisk(page) {
    const n = (k) => page.properties[k]?.number;
    const s = (a, b) => (Number.isFinite(n(a)) && Number.isFinite(n(b)) ? n(a) * n(b) : 0);
    page.properties['Inherent Risk Score'] = { type: 'formula', formula: { type: 'number', number: s('Likelihood', 'Impact') } };
    page.properties['Residual Risk Score'] = { type: 'formula', formula: { type: 'number', number: s('Residual Likelihood', 'Residual Impact') } };
  }
  function applyProps(page, props) {
    for (const [name, v] of Object.entries(props)) {
      const sp = dbs[page.parent.database_id].properties[name];
      if (!sp) throw Object.assign(new Error('validation_error'), { status: 400 });
      if (sp.type === 'title') page.properties[name] = { type: 'title', title: rt(v.title[0]?.text.content) };
      else if (sp.type === 'rich_text') page.properties[name] = { type: 'rich_text', rich_text: rt(v.rich_text[0]?.text.content ?? null) };
      else page.properties[name] = { type: sp.type, ...v };
    }
    if (dbs[page.parent.database_id].module === 'risks') recomputeRisk(page);
    page.last_edited_time = tick();
  }
  const resp = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

  async function fetchImpl(url, init = {}) {
    const u = new URL(url); const path = u.pathname; const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method: init.method, path, body });
    if (!(init.headers?.Authorization || '').startsWith('Bearer secret_')) return resp(401, { code: 'unauthorized', message: 'API token is invalid.' });
    if (failNext.length) { const f = failNext.shift(); if (f.match(init.method, path)) return resp(f.status, { code: 'rate_limited', message: 'Rate limited' }, f.headers || {}); failNext.unshift(f); }
    if (path === '/v1/search') return resp(200, { results: Object.values(dbs).map(d => ({ object: 'database', id: d.id, title: [{ plain_text: d.title }] })), has_more: false, next_cursor: null });
    let m;
    if ((m = path.match(/^\/v1\/databases\/([^/]+)\/query$/))) {
      const db = dbs[m[1]]; const start = Number(body.start_cursor || 0); const size = Math.min(body.page_size || 100, pageSize);
      const ids = db.pages.filter(id => !pages[id].archived);
      return resp(200, { results: ids.slice(start, start + size).map(id => structuredClone(pages[id])), has_more: start + size < ids.length, next_cursor: start + size < ids.length ? String(start + size) : null });
    }
    if ((m = path.match(/^\/v1\/databases\/([^/]+)$/))) return resp(200, { id: m[1], properties: dbs[m[1]].properties });
    if ((m = path.match(/^\/v1\/pages\/([^/]+)$/))) {
      const page = pages[m[1]]; if (!page) return resp(404, { code: 'object_not_found' });
      if (init.method === 'PATCH') applyProps(page, body.properties);
      return resp(200, structuredClone(page));
    }
    if (path === '/v1/pages' && init.method === 'POST') {
      const db = dbs[body.parent.database_id]; const id = `pg-new-${Object.keys(pages).length}`;
      const props = {}; for (const [name, sp] of Object.entries(db.properties)) props[name] = { type: sp.type, ...empty(sp.type) };
      pages[id] = { object: 'page', id, parent: { database_id: db.id }, archived: false, last_edited_time: tick(), properties: props };
      applyProps(pages[id], body.properties); db.pages.push(id);
      return resp(200, structuredClone(pages[id]));
    }
    return resp(404, { code: 'object_not_found' });
  }

  return {
    fetchImpl, calls, pages, dbs,
    failOnce(method, pathRe, status = 429, headers = { 'retry-after': '0' }) { failNext.push({ match: (mm, p) => mm === method && pathRe.test(p), status, headers }); },
    editDirect(module, displayId, name, value) { const p = pages[pid(module, displayId)]; p.properties[name] = setValue(p.properties[name].type, value); if (module === 'risks') recomputeRisk(p); p.last_edited_time = tick(); }
  };
}
