// Local test harness: serves the frontend and runs the real Worker against the fake Notion.
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import worker from '../backend/src/index.js';
import { createFakeNotion } from '../backend/test/fake-notion.js';
const fake = createFakeNotion({ pageSize: 3 });
const keys = { viewer: 'v'.repeat(40), editor: 'e'.repeat(40), admin: 'a'.repeat(40) };
const env = { NOTION_TOKEN: 'secret_local', ALLOWED_ORIGIN: 'http://127.0.0.1:8000', WRITE_MODULES: 'risks,actions,findings,evidence,tests', CREATE_MODULES: 'risks,actions', FETCH: fake.fetchImpl,
  AUTH_KEYS: JSON.stringify(Object.fromEntries(Object.entries(keys).map(([r, k]) => [crypto.createHash('sha256').update(k).digest('hex'), { name: r + '-user', role: r }]))) };
http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const r = await worker.fetch(new Request('http://127.0.0.1:8787' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8787);
http.createServer((req, res) => {
  const f = new URL('../frontend/AetherChain_Labs_v2_Connected.html', import.meta.url);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(f));
}).listen(8000);
console.log('ready');
