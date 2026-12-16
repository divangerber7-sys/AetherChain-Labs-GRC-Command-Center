// Minimal Notion API client: discovery, paginated queries, page read/update,
// bounded retries for 429 and 5xx. The integration token never leaves the backend.

const NOTION_VERSION = '2022-06-28';
const MAX_RETRIES = 3;
const MAX_PAGES = 50; // bounded pagination: 50 x 100 = 5,000 rows per database

export class NotionError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export function createNotionClient({ token, fetchImpl = fetch, baseUrl = 'https://api.notion.com', sleep = (ms) => new Promise(r => setTimeout(r, ms)) }) {
  if (!token) throw new Error('NOTION_TOKEN is not configured');

  async function call(method, path, body, { retryable = true } = {}) {
    let attempt = 0;
    for (;;) {
      const res = await fetchImpl(baseUrl + path, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      if (res.ok) return res.json();
      const retryAfter = Number(res.headers.get('retry-after'));
      // 429 means Notion did not process the request, so retrying cannot create a duplicate write.
      // 5xx on a write is NOT retried, because the write may have been applied.
      const readOnly = method === 'GET' || path.endsWith('/query') || path === '/v1/search';
      const canRetry = retryable && attempt < MAX_RETRIES && (res.status === 429 || (res.status >= 500 && readOnly));
      if (!canRetry) {
        let detail = {}; try { detail = await res.json(); } catch { /* ignore */ }
        throw new NotionError(res.status, detail.code || 'notion_error', detail.message || `Notion API ${res.status}`);
      }
      attempt++;
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 300 * 2 ** attempt);
    }
  }

  return {
    // Discovery: find databases shared with the integration by exact title.
    async discoverDatabases(titles) {
      const found = {}; let cursor;
      for (let i = 0; i < MAX_PAGES; i++) {
        const r = await call('POST', '/v1/search', { filter: { property: 'object', value: 'database' }, page_size: 100, start_cursor: cursor });
        for (const db of r.results) {
          const t = (db.title || []).map(x => x.plain_text).join('');
          if (titles.includes(t)) found[t] = db.id;
        }
        if (!r.has_more) break; cursor = r.next_cursor;
      }
      return found;
    },
    async getDatabase(id) { return call('GET', `/v1/databases/${id}`); },
    // Retrieves ALL pages (rule 10: totals must never be computed from the first page only).
    async queryAll(databaseId) {
      const out = []; let cursor;
      for (let i = 0; i < MAX_PAGES; i++) {
        const r = await call('POST', `/v1/databases/${databaseId}/query`, { page_size: 100, start_cursor: cursor });
        out.push(...r.results);
        if (!r.has_more) return out;
        cursor = r.next_cursor;
      }
      throw new NotionError(507, 'pagination_limit', 'Database exceeds the bounded pagination limit; totals would be incomplete');
    },
    async getPage(id) { return call('GET', `/v1/pages/${id}`); },
    async updatePage(id, properties) { return call('PATCH', `/v1/pages/${id}`, { properties }, { retryable: true }); },
    async createPage(databaseId, properties) { return call('POST', '/v1/pages', { parent: { database_id: databaseId }, properties }, { retryable: true }); }
  };
}
