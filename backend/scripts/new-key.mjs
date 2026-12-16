// Generates an API key for one person and prints the AUTH_KEYS entry to add as a Worker secret.
// Usage: node scripts/new-key.mjs "Divan Gerber" admin
import crypto from 'node:crypto';
const [name, role] = process.argv.slice(2);
if (!name || !['viewer', 'editor', 'admin'].includes(role)) { console.error('Usage: node scripts/new-key.mjs "<name>" <viewer|editor|admin>'); process.exit(1); }
const key = crypto.randomBytes(32).toString('base64url');
const hash = crypto.createHash('sha256').update(key).digest('hex');
console.log('API key (give it to the person once; it is not stored anywhere):\n  ' + key);
console.log('\nAdd this entry to the AUTH_KEYS JSON secret:\n  ' + JSON.stringify({ [hash]: { name, role } }));
