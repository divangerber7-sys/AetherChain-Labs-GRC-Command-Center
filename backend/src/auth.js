// Authentication and role checks (runbook section 8).
// Mode 1 (default): API keys. Only SHA-256 hashes are stored, in the AUTH_KEYS secret:
//   {"<sha256 hex of key>": {"name": "Divan", "role": "admin"}, ...}
// Mode 2 (optional): Cloudflare Access. When ACCESS_ROLES is set, the Cf-Access-Authenticated-User-Email
//   header (added by Cloudflare Access after it validates the session) is mapped to a role.
//   Only enable this when the Worker route is actually protected by Cloudflare Access.

export const ROLES = { viewer: 1, editor: 2, admin: 3 };

const PERMS = {
  read: 'viewer', write: 'editor', create: 'editor', audit: 'admin', health: 'admin'
};

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function authenticate(request, env) {
  const header = request.headers.get('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    const key = header.slice(7).trim();
    if (key.length < 32) return null; // reject weak keys outright
    let keys = {}; try { keys = JSON.parse(env.AUTH_KEYS || '{}'); } catch { return null; }
    const hit = keys[await sha256Hex(key)];
    return hit && ROLES[hit.role] ? { name: hit.name, role: hit.role, method: 'api-key' } : null;
  }
  if (env.ACCESS_ROLES) {
    const email = request.headers.get('Cf-Access-Authenticated-User-Email');
    let map = {}; try { map = JSON.parse(env.ACCESS_ROLES); } catch { return null; }
    const role = email && map[email.toLowerCase()];
    return role && ROLES[role] ? { name: email, role, method: 'cloudflare-access' } : null;
  }
  return null;
}

export function can(user, action) {
  const need = PERMS[action];
  return !!(user && need && ROLES[user.role] >= ROLES[need]);
}

export { sha256Hex };
