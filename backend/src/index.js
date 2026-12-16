// AetherChain Labs GRC API: Cloudflare Worker that mediates every read and write between the
// HTML frontend and Notion. Read-only unless WRITE_MODULES enables a module (feature flags).
import { MODULES, NON_DB_MODULES, DB_PREFIX, TIMEZONE } from './config.js';
import { createNotionClient, NotionError } from './notion.js';
import { toCanonical, toNotionProperties } from './normalize.js';
import { authenticate, can } from './auth.js';
import { validatePatch, ValidationError } from './validate.js';
import { dashboardMetrics } from './metrics.js';
import { recordEvent, listEvents, changeSummary } from './audit.js';

const CACHE_MS = 30_000;
let cache = null;            // { at, data, pageIndex, dbIds, schemas }
const buckets = new Map();   // simple per-isolate rate limiting; add a Cloudflare rate-limit rule in production

export function resetCache() { cache = null; buckets.clear(); }

const todayLocal = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date());

function json(body, status, cors) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors } });
}
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return { Vary: 'Origin' };
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin' };
}
function rateLimited(key, limit = 120) {
  const now = Date.now(); const b = buckets.get(key) || { start: now, n: 0 };
  if (now - b.start > 60_000) { b.start = now; b.n = 0; }
  b.n++; buckets.set(key, b); return b.n > limit;
}
const writeEnabled = (env, module) => (env.WRITE_MODULES || '').split(',').map(s => s.trim()).includes(module);
const createEnabled = (env, module) => (env.CREATE_MODULES || '').split(',').map(s => s.trim()).includes(module);

async function load(env, notion, { force = false } = {}) {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache;
  const titles = Object.values(MODULES).map(m => DB_PREFIX + m.db);
  const dbIds = cache?.dbIds && Object.keys(cache.dbIds).length === titles.length ? cache.dbIds : await notion.discoverDatabases(titles);
  const missing = titles.filter(t => !dbIds[t]);
  const pagesByModule = {}; const schemas = {};
  await Promise.all(Object.entries(MODULES).map(async ([m, def]) => {
    const id = dbIds[DB_PREFIX + def.db]; if (!id) { pagesByModule[m] = []; return; }
    const [pages, db] = await Promise.all([notion.queryAll(id), notion.getDatabase(id)]);
    pagesByModule[m] = pages.filter(p => !p.archived && !p.in_trash); schemas[m] = db.properties;
  }));
  const pageIndex = new Map();
  for (const [m, pages] of Object.entries(pagesByModule)) for (const p of pages) {
    const t = p.properties?.[MODULES[m].title]; const id = (t?.title || []).map(x => x.plain_text).join('').trim();
    pageIndex.set(p.id, { module: m, id: id || `UNTITLED-${p.id.slice(0, 8)}` });
  }
  const data = {};
  for (const [m, pages] of Object.entries(pagesByModule)) data[m] = pages.map(p => toCanonical(m, p, pageIndex)).sort((a, b) => a.id.localeCompare(b.id));
  cache = { at: Date.now(), data, pageIndex, dbIds, schemas, missing };
  return cache;
}

function optionsFor(module, schemaProps) {
  const def = MODULES[module]; const out = {};
  for (const [k, name] of Object.entries(def.fields)) {
    const p = schemaProps?.[name]; if (!p) continue;
    if (p.type === 'select') out[k] = p.select.options.map(o => o.name);
    if (p.type === 'status') out[k] = p.status.options.map(o => o.name);
  }
  return out;
}

function typesFor(module, schemaProps) {
  const out = {};
  for (const [k, name] of Object.entries(MODULES[module].fields)) if (schemaProps?.[name]) out[k] = schemaProps[name].type;
  return out;
}

function publicRecord(rec, user) {
  // Notion page IDs are internal: only administrators see them.
  if (user.role === 'admin') return rec;
  const { sourcePageId, ...rest } = rec; return rest;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean); // ['api', ...]
    if (parts[0] !== 'api') return json({ error: 'not_found' }, 404, cors);
    if (parts[1] === 'health') return json({ ok: true, service: 'aetherchain-grc-api', fictional: true }, 200, cors);

    const user = await authenticate(request, env);
    if (!user) return json({ error: 'unauthorized', message: 'Sign in required. No records are returned without a valid session.' }, 401, cors);
    if (rateLimited(user.name)) return json({ error: 'rate_limited' }, 429, { ...cors, 'Retry-After': '60' });

    let notion;
    try { notion = createNotionClient({ token: env.NOTION_TOKEN, fetchImpl: env.FETCH || fetch }); }
    catch { return json({ error: 'not_configured', message: 'The Notion integration is not configured on the server.' }, 503, cors); }

    try {
      // GET /api/modules
      if (request.method === 'GET' && parts[1] === 'modules') {
        if (!can(user, 'read')) return json({ error: 'forbidden' }, 403, cors);
        const c = await load(env, notion);
        return json({ user: { name: user.name, role: user.role }, modules: Object.fromEntries(Object.entries(MODULES).map(([m, d]) => [m, {
          label: d.label, classification: d.classification, approach: d.approach, count: c.data[m]?.length ?? 0,
          writable: writeEnabled(env, m) && can(user, 'write') ? d.writable : [], creatable: createEnabled(env, m) && can(user, 'create'),
          options: optionsFor(m, c.schemas[m])
        }])), nonDatabaseModules: NON_DB_MODULES, missingDatabases: c.missing }, 200, cors);
      }

      // GET /api/records/:module[/:id[/related/:relation]]
      if (parts[1] === 'records') {
        const module = parts[2];
        if (!MODULES[module]) return json({ error: 'unknown_module' }, 404, cors);
        if (request.method === 'GET') {
          if (!can(user, 'read')) return json({ error: 'forbidden' }, 403, cors);
          const c = await load(env, notion, { force: url.searchParams.get('refresh') === '1' });
          const rows = c.data[module];
          if (!parts[3]) {
            const limit = Math.min(Number(url.searchParams.get('limit')) || 200, 500);
            const start = Number(url.searchParams.get('cursor')) || 0;
            return json({ module, total: rows.length, records: rows.slice(start, start + limit).map(r => publicRecord(r, user)), nextCursor: start + limit < rows.length ? String(start + limit) : null, asOf: new Date(c.at).toISOString() }, 200, cors);
          }
          const rec = rows.find(r => r.id === decodeURIComponent(parts[3]));
          if (!rec) return json({ error: 'not_found' }, 404, cors);
          if (parts[4] === 'related') {
            const relKey = parts[5]; const relDef = MODULES[module].relations[relKey];
            if (!relDef) return json({ error: 'unknown_relation' }, 404, cors);
            const targets = c.data[relDef[1]].filter(r => rec.relations[relKey].includes(r.id));
            return json({ module: relDef[1], records: targets.map(r => publicRecord(r, user)) }, 200, cors);
          }
          return json({ record: publicRecord(rec, user) }, 200, cors);
        }

        // PATCH /api/records/:module/:id  { patch, expected, expectedLastEditedTime, confirm }
        if (request.method === 'PATCH' && parts[3]) {
          if (!can(user, 'write')) { await recordEvent(env, { actor: user.name, op: 'update', module, target: parts[3], result: 'forbidden' }); return json({ error: 'forbidden', message: 'Your role cannot change records.' }, 403, cors); }
          if (!writeEnabled(env, module)) return json({ error: 'writes_disabled', message: `Writes are not enabled for ${module}.` }, 403, cors);
          const body = await request.json().catch(() => null);
          if (!body || typeof body.patch !== 'object') return json({ error: 'bad_request' }, 400, cors);
          const c = await load(env, notion, { force: true });
          const before = c.data[module].find(r => r.id === decodeURIComponent(parts[3]));
          if (!before) return json({ error: 'not_found' }, 404, cors);
          // Concurrency (rule 9): read the live page; reject if it changed since the client loaded it.
          const live = toCanonical(module, await notion.getPage(before.sourcePageId), c.pageIndex);
          const changedFields = Object.entries(body.expected || {}).filter(([k, v]) => JSON.stringify(live.fields[k] ?? live.relations[k] ?? null) !== JSON.stringify(v ?? null)).map(([k]) => k);
          if ((body.expectedLastEditedTime && body.expectedLastEditedTime !== live.sourceLastEditedTime) || changedFields.length) {
            await recordEvent(env, { actor: user.name, op: 'update', module, target: before.id, result: 'conflict', fields: changedFields });
            return json({ error: 'conflict', message: 'This record changed in Notion after you loaded it. Reload and review before saving.', changedFields, current: publicRecord(live, user) }, 409, cors);
          }
          const today = url.searchParams.get('asOf') || todayLocal();
          const exists = (m, id) => c.data[m].some(r => r.id === id);
          validatePatch(module, live, body.patch, { options: optionsFor(module, c.schemas[module]), types: typesFor(module, c.schemas[module]), today, relationExists: exists, confirm: body.confirm || {} });
          const resolver = (m, id) => c.data[m].find(r => r.id === id).sourcePageId;
          const props = toNotionProperties(module, body.patch, c.schemas[module], resolver);
          const updated = await notion.updatePage(live.sourcePageId, props);
          cache = null; // force a fresh read for read-back
          const fresh = await load(env, notion, { force: true });
          const after = fresh.data[module].find(r => r.id === before.id) || toCanonical(module, updated, fresh.pageIndex);
          await recordEvent(env, { actor: user.name, op: 'update', module, target: before.id, result: 'ok', changes: changeSummary(live, body.patch) });
          return json({ record: publicRecord(after, user) }, 200, cors);
        }

        // POST /api/records/:module  { record: { id, ...fields } }
        if (request.method === 'POST' && !parts[3]) {
          if (!can(user, 'create')) return json({ error: 'forbidden' }, 403, cors);
          if (!createEnabled(env, module)) return json({ error: 'creates_disabled', message: `Creating ${module} records is not enabled.` }, 403, cors);
          const body = await request.json().catch(() => null);
          const input = body?.record; if (!input?.id || !/^[A-Z]{1,4}-\d{3}$/.test(input.id)) return json({ error: 'bad_request', message: 'record.id must look like R-007 or ACT-008' }, 400, cors);
          const c = await load(env, notion, { force: true });
          if (c.data[module].some(r => r.id === input.id)) return json({ error: 'duplicate', message: `${input.id} already exists` }, 409, cors);
          const { id, ...patch } = input;
          const today = url.searchParams.get('asOf') || todayLocal();
          validatePatch(module, { fields: {}, relations: {} }, patch, { options: optionsFor(module, c.schemas[module]), types: typesFor(module, c.schemas[module]), today, relationExists: (m, x) => c.data[m].some(r => r.id === x), confirm: body.confirm || {} });
          const props = toNotionProperties(module, { id, ...patch }, c.schemas[module], (m, x) => c.data[m].find(r => r.id === x).sourcePageId);
          await notion.createPage(c.dbIds[DB_PREFIX + MODULES[module].db], props);
          cache = null; const fresh = await load(env, notion, { force: true });
          await recordEvent(env, { actor: user.name, op: 'create', module, target: id, result: 'ok' });
          return json({ record: publicRecord(fresh.data[module].find(r => r.id === id), user) }, 201, cors);
        }
        return json({ error: 'method_not_allowed' }, 405, cors);
      }

      if (request.method === 'GET' && parts[1] === 'metrics') {
        if (!can(user, 'read')) return json({ error: 'forbidden' }, 403, cors);
        const c = await load(env, notion);
        return json(dashboardMetrics(c.data, url.searchParams.get('asOf') || todayLocal()), 200, cors);
      }
      if (request.method === 'GET' && parts[1] === 'audit') {
        if (!can(user, 'audit')) return json({ error: 'forbidden' }, 403, cors);
        return json(await listEvents(env, { limit: Number(url.searchParams.get('limit')) || 100, cursor: url.searchParams.get('cursor') || undefined }), 200, cors);
      }
      if (request.method === 'GET' && parts[1] === 'integration-health') {
        if (!can(user, 'health')) return json({ error: 'forbidden' }, 403, cors);
        const t0 = Date.now(); const c = await load(env, notion, { force: true });
        const validation = Object.fromEntries(Object.entries(c.data).map(([m, rows]) => [m, rows.flatMap(r => r.validation.map(v => `${r.id}: ${v}`))]));
        return json({ ok: c.missing.length === 0, latencyMs: Date.now() - t0, missingDatabases: c.missing, counts: Object.fromEntries(Object.entries(c.data).map(([m, r]) => [m, r.length])), writeModules: env.WRITE_MODULES || '', createModules: env.CREATE_MODULES || '', validation }, 200, cors);
      }
      return json({ error: 'not_found' }, 404, cors);
    } catch (err) {
      if (err instanceof ValidationError) return json({ error: err.code, errors: err.errors }, 422, cors);
      if (err instanceof NotionError) {
        console.log('NOTION_ERROR', err.status, err.code);
        const status = err.status === 429 ? 503 : err.status === 404 ? 404 : 502;
        return json({ error: 'notion_unavailable', message: err.status === 429 ? 'Notion is rate limiting requests. Try again shortly.' : 'The Notion API returned an error.', code: err.code }, status, cors);
      }
      console.log('UNEXPECTED', err && err.stack);
      return json({ error: 'internal_error', message: 'Unexpected server error.' }, 500, cors);
    }
  }
};
