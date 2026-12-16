// Server-side audit events (runbook section 8). Stored in a KV namespace bound as AUDIT_KV.
// Events never contain credentials or evidence content: only actor, time, operation, target,
// result and a field-level change summary.

export async function recordEvent(env, event) {
  const entry = { time: new Date().toISOString(), ...event };
  if (!env.AUDIT_KV) { console.log('AUDIT', JSON.stringify(entry)); return entry; }
  // Reverse-time key so a prefix list returns newest first.
  const key = `evt:${String(9999999999999 - Date.now()).padStart(13, '0')}:${crypto.randomUUID()}`;
  await env.AUDIT_KV.put(key, JSON.stringify(entry), { expirationTtl: 60 * 60 * 24 * 400 });
  return entry;
}

export async function listEvents(env, { limit = 100, cursor } = {}) {
  if (!env.AUDIT_KV) return { events: [], cursor: null, note: 'AUDIT_KV not bound; events go to Workers logs only' };
  const r = await env.AUDIT_KV.list({ prefix: 'evt:', limit: Math.min(limit, 500), cursor });
  const events = await Promise.all(r.keys.map(async k => JSON.parse(await env.AUDIT_KV.get(k.name))));
  return { events, cursor: r.list_complete ? null : r.cursor };
}

export function changeSummary(before, patch) {
  return Object.entries(patch).map(([k, v]) => {
    const old = before.fields[k] ?? before.relations?.[k] ?? null;
    return { field: k, from: old, to: v };
  });
}
