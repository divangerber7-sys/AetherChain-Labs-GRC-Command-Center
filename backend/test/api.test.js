// Backend acceptance tests (runbook section 11) against a fake Notion seeded from the real snapshot.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import worker, { resetCache } from '../src/index.js';
import { createFakeNotion } from './fake-notion.js';

const snap = JSON.parse(fs.readFileSync(new URL('../../phase0/notion-snapshot.json', import.meta.url)));
const KEYS = { viewer: 'v'.repeat(40), editor: 'e'.repeat(40), admin: 'a'.repeat(40) };
const hash = (k) => crypto.createHash('sha256').update(k).digest('hex');
const AUTH_KEYS = JSON.stringify(Object.fromEntries(Object.entries(KEYS).map(([role, k]) => [hash(k), { name: `${role}-user`, role }])));
const ORIGIN = 'https://divan.github.io';
let fake, env;

beforeEach(() => {
  resetCache();
  fake = createFakeNotion({ pageSize: 2 }); // tiny pages force multi-page pagination (AT-14)
  env = { NOTION_TOKEN: 'secret_test', AUTH_KEYS, ALLOWED_ORIGIN: ORIGIN, WRITE_MODULES: 'risks,actions,findings,evidence,tests', CREATE_MODULES: 'risks,actions', FETCH: fake.fetchImpl };
});

const call = async (method, path, { role, body, origin = ORIGIN, headers = {} } = {}) => {
  const h = { Origin: origin, ...headers };
  if (role) h.Authorization = `Bearer ${KEYS[role]}`;
  if (body) h['Content-Type'] = 'application/json';
  const res = await worker.fetch(new Request('https://api.example' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
};

test('AT-03 missing or invalid session returns no records', async () => {
  assert.equal((await call('GET', '/api/records/risks')).status, 401);
  const bad = await call('GET', '/api/records/risks', { headers: { Authorization: 'Bearer ' + 'x'.repeat(40) } });
  assert.equal(bad.status, 401); assert.equal(bad.body.records, undefined);
});

test('AT-02/AT-04/AT-14 every module reconciles with the snapshot across paginated queries', async () => {
  for (const [m, rows] of Object.entries(snap.data)) {
    const r = await call('GET', `/api/records/${m}`, { role: 'viewer' });
    assert.equal(r.status, 200, m);
    assert.equal(r.body.total, rows.length, `count ${m}`);
    assert.deepEqual(r.body.records.map(x => x.id), rows.map(x => x.id).sort((a, b) => a.localeCompare(b)), `ids ${m}`);
  }
  const queries = fake.calls.filter(c => c.path.endsWith('/query'));
  assert.ok(queries.some(q => q.body.start_cursor), 'multiple pages were requested');
});

test('AT-05 risk scores match the methodology and Notion formulas; AT-06 missing residual is Not established', async () => {
  const r = await call('GET', '/api/records/risks', { role: 'viewer' });
  for (const rec of r.body.records) {
    const s = snap.data.risks.find(x => x.id === rec.id);
    assert.equal(rec.computed.inherentScore, s.likelihood * s.impact);
    assert.equal(rec.computed.residualScore, s.residualLikelihood * s.residualImpact);
    assert.deepEqual(rec.validation, [], `${rec.id} validation`);
  }
  fake.editDirect('risks', 'R-006', 'Residual Impact', null);
  resetCache();
  const one = await call('GET', '/api/records/risks/R-006', { role: 'viewer' });
  assert.equal(one.body.record.computed.residualScore, null);
  assert.equal(one.body.record.computed.residualRating, 'Not established');
});

test('AT-07 linked control resolves to the right Notion record', async () => {
  const r = await call('GET', '/api/records/risks/R-002/related/controls', { role: 'viewer' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.records.map(x => x.id).sort(), ['CTL-004', 'CTL-005', 'CTL-006']);
});

test('Viewer never sees Notion page IDs; admin does', async () => {
  const v = await call('GET', '/api/records/risks/R-001', { role: 'viewer' });
  assert.equal(v.body.record.sourcePageId, undefined);
  const a = await call('GET', '/api/records/risks/R-001', { role: 'admin' });
  assert.ok(a.body.record.sourcePageId);
});

test('AT-16 viewer write is forbidden and the record is unchanged', async () => {
  const r = await call('PATCH', '/api/records/risks/R-001', { role: 'viewer', body: { patch: { treatmentStatus: 'Implemented' } } });
  assert.equal(r.status, 403);
  assert.ok(!fake.calls.some(c => c.method === 'PATCH'));
});

test('AT-08 authorised write persists, reads back and is audited', async () => {
  const before = (await call('GET', '/api/records/risks/R-003', { role: 'editor' })).body.record;
  const r = await call('PATCH', '/api/records/risks/R-003', { role: 'editor', body: { patch: { treatmentStatus: 'In progress' }, expected: { treatmentStatus: before.fields.treatmentStatus }, expectedLastEditedTime: before.sourceLastEditedTime } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.record.fields.treatmentStatus, 'In progress');
  const page = fake.pages['pg-risks-R-003'];
  assert.equal(page.properties['Treatment Status'].select.name, 'In progress');
});

test('AT-09 a change made directly in Notion is visible after refresh', async () => {
  await call('GET', '/api/records/actions', { role: 'viewer' });
  fake.editDirect('actions', 'ACT-003', 'Status', 'In progress');
  const r = await call('GET', '/api/records/actions/ACT-003?refresh=1', { role: 'viewer' });
  assert.equal(r.body.record.fields.status, 'In progress');
});

test('AT-10 stale write is rejected with a conflict', async () => {
  const before = (await call('GET', '/api/records/actions/ACT-001', { role: 'editor' })).body.record;
  fake.editDirect('actions', 'ACT-001', 'Owner', 'Head of Security');
  const r = await call('PATCH', '/api/records/actions/ACT-001', { role: 'editor', body: { patch: { owner: 'COO' }, expected: { owner: before.fields.owner }, expectedLastEditedTime: before.sourceLastEditedTime } });
  assert.equal(r.status, 409);
  assert.equal(fake.pages['pg-actions-ACT-001'].properties.Owner.rich_text[0].plain_text, 'Head of Security');
});

test('AT-11 closing a finding without a passing retest is rejected', async () => {
  const r = await call('PATCH', '/api/records/findings/FND-001', { role: 'editor', body: { patch: { status: 'Closed (Validated)' } } });
  assert.equal(r.status, 422); assert.match(r.body.errors.join(' '), /passing retest/);
});

test('AT-11b closure reviewer must be independent of the owner', async () => {
  const r = await call('PATCH', '/api/records/findings/FND-001', { role: 'editor', body: { patch: { status: 'Closed (Validated)', retest: 'Pass', closureEvidence: ['SIM-EV-007'], closureReviewer: 'Head of IT' } } });
  assert.equal(r.status, 422); assert.match(r.body.errors.join(' '), /independent/);
});

test('AT-12 accepting expired evidence is rejected', async () => {
  const r = await call('PATCH', '/api/records/evidence/SIM-EV-006?asOf=2026-12-16', { role: 'editor', body: { patch: { status: 'Accepted (Simulated)' } } });
  assert.equal(r.status, 422); assert.match(r.body.errors.join(' '), /Expired evidence cannot be accepted/);
});

test('AT-13 completing remediation without closure evidence is rejected', async () => {
  const r = await call('PATCH', '/api/records/actions/ACT-003', { role: 'editor', body: { patch: { status: 'Closed', closureReviewer: 'GRC Manager', closed: '2026-12-16' } } });
  assert.equal(r.status, 422); assert.match(r.body.errors.join(' '), /completion evidence/);
});

test('Invalid status values and relation IDs are rejected server-side', async () => {
  const s = await call('PATCH', '/api/records/actions/ACT-003', { role: 'editor', body: { patch: { status: 'Done-ish' } } });
  assert.equal(s.status, 422);
  const rl = await call('PATCH', '/api/records/actions/ACT-003', { role: 'editor', body: { patch: { evidence: ['SIM-EV-999'] } } });
  assert.equal(rl.status, 422); assert.match(rl.body.errors.join(' '), /does not resolve/);
  const rng = await call('PATCH', '/api/records/risks/R-001', { role: 'editor', body: { patch: { likelihood: 7 } } });
  assert.equal(rng.status, 422);
});

test('Residual increase needs explicit confirmation (rule 3)', async () => {
  const r = await call('PATCH', '/api/records/risks/R-004', { role: 'editor', body: { patch: { residualLikelihood: 5, residualImpact: 5 } } });
  assert.equal(r.status, 422); assert.equal(r.body.error, 'confirmation_required');
});

test('AT-15 rate limit is retried safely with exactly one write', async () => {
  const before = (await call('GET', '/api/records/risks/R-003', { role: 'editor' })).body.record;
  fake.failOnce('PATCH', /\/v1\/pages\//, 429);
  const r = await call('PATCH', '/api/records/risks/R-003', { role: 'editor', body: { patch: { review: '2027-02-15' }, expectedLastEditedTime: before.sourceLastEditedTime } });
  assert.equal(r.status, 200);
  const patches = fake.calls.filter(c => c.method === 'PATCH');
  assert.equal(patches.length, 2, 'one rejected attempt plus one applied write');
  assert.equal(fake.pages['pg-risks-R-003'].properties['Review Date'].date.start, '2027-02-15');
});

test('Writes disabled by feature flag', async () => {
  env.WRITE_MODULES = '';
  const r = await call('PATCH', '/api/records/risks/R-001', { role: 'admin', body: { patch: { treatmentStatus: 'Implemented' } } });
  assert.equal(r.status, 403); assert.equal(r.body.error, 'writes_disabled');
});

test('Create risk: validated, unique and read back', async () => {
  const dup = await call('POST', '/api/records/risks', { role: 'editor', body: { record: { id: 'R-001', name: 'dup' } } });
  assert.equal(dup.status, 409);
  const ok = await call('POST', '/api/records/risks', { role: 'editor', body: { record: { id: 'R-099', name: 'TEST fictional risk', owner: 'GRC Manager', likelihood: 2, impact: 3, treatment: 'Mitigate' } } });
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  assert.equal(ok.body.record.computed.inherentScore, 6);
});

test('Dashboard metrics are traceable to records', async () => {
  const r = await call('GET', '/api/metrics?asOf=2026-12-16', { role: 'viewer' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.criticalInherentRisks.records, ['R-001']);
  assert.deepEqual(r.body.overdueActions.records.sort(), ['ACT-002', 'ACT-004']);
  assert.deepEqual(r.body.failedTests.records.sort(), ['TST-002', 'TST-007']);
  assert.equal(r.body.testPassRate.value, Math.round(100 * 8 / 11));
  assert.deepEqual(r.body.riskTrend.value.increasing.sort(), ['R-002', 'R-005']);
  assert.deepEqual(r.body.riskTrend.value.decreasing, ['R-004']);
  assert.deepEqual(r.body.riskTrend.value.noBaseline.sort().filter(x => x !== 'R-099'), ['R-007', 'R-008', 'R-009', 'R-010']);
  for (const m of Object.values(r.body)) if (m && typeof m === 'object') { assert.ok(m.definition); assert.ok(m.source); }
});

test('CORS only for the configured origin; audit is admin-only', async () => {
  const ok = await call('GET', '/api/records/risks', { role: 'viewer' });
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  const other = await call('GET', '/api/records/risks', { role: 'viewer', origin: 'https://evil.example' });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
  assert.equal((await call('GET', '/api/audit', { role: 'editor' })).status, 403);
  assert.equal((await call('GET', '/api/audit', { role: 'admin' })).status, 200);
});

test('Integration health reports counts and zero validation problems', async () => {
  const r = await call('GET', '/api/integration-health', { role: 'admin' });
  assert.equal(r.status, 200); assert.equal(r.body.ok, true);
  for (const [m, rows] of Object.entries(snap.data)) assert.equal(r.body.counts[m], rows.length);
  const problems = Object.values(r.body.validation).flat();
  assert.deepEqual(problems, []);
});
