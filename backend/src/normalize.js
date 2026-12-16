// Converts Notion page JSON into the canonical application record (runbook section 6)
// and builds Notion property payloads for validated writes.
import { MODULES, RATING } from './config.js';

const plain = (arr) => (arr || []).map(x => x.plain_text).join('').trim();

export function readProperty(p) {
  if (!p) return null;
  switch (p.type) {
    case 'title': return plain(p.title) || null;
    case 'rich_text': return plain(p.rich_text) || null;
    case 'number': return Number.isFinite(p.number) ? p.number : null;
    case 'select': return p.select?.name ?? null;
    case 'status': return p.status?.name ?? null;
    case 'date': return p.date?.start ? p.date.start.slice(0, 10) : null;
    case 'checkbox': return !!p.checkbox;
    case 'url': return p.url ?? null;
    case 'relation': return (p.relation || []).map(r => r.id);
    case 'formula': {
      const f = p.formula || {};
      return f.type === 'number' ? f.number : f.type === 'boolean' ? f.boolean : f.type === 'date' ? f.date?.start ?? null : f.string ?? null;
    }
    case 'rollup': return p.rollup?.array ? p.rollup.array.map(readProperty) : p.rollup?.number ?? null;
    default: return null;
  }
}

// pageIndex: Map(notionPageId -> { module, id }) used to turn relation page IDs into display IDs.
export function toCanonical(module, page, pageIndex) {
  const def = MODULES[module];
  const props = page.properties || {};
  const rec = {
    id: readProperty(props[def.title]) || `UNTITLED-${page.id.slice(0, 8)}`,
    source: 'notion', sourcePageId: page.id, module,
    fields: {}, relations: {},
    sourceLastEditedTime: page.last_edited_time, syncStatus: 'synced', validation: []
  };
  for (const [key, name] of Object.entries(def.fields)) rec.fields[key] = readProperty(props[name]);
  for (const [key, [name, target]] of Object.entries(def.relations)) {
    const ids = readProperty(props[name]) || [];
    rec.relations[key] = ids.map(pid => {
      const hit = pageIndex.get(pid);
      if (!hit) { rec.validation.push(`Relation ${key} points to a page outside the mapped ${target} database`); return null; }
      if (hit.module !== target) { rec.validation.push(`Relation ${key} resolves to ${hit.module}, expected ${target}`); return null; }
      return hit.id;
    }).filter(Boolean);
  }
  rec.title = rec.fields.name ?? rec.id;
  rec.owner = rec.fields.owner ?? null;
  rec.status = rec.fields.status ?? null;
  if (module === 'risks') validateRiskScores(rec);
  return rec;
}

// Rule 2 and AT-05/AT-06: read Notion's formula results and validate them independently.
export function validateRiskScores(rec) {
  const f = rec.fields;
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
  const inherent = ok(f.likelihood) && ok(f.impact) ? f.likelihood * f.impact : null;
  const residual = ok(f.residualLikelihood) && ok(f.residualImpact) ? f.residualLikelihood * f.residualImpact : null;
  rec.computed = {
    inherentScore: inherent, inherentRating: inherent ? RATING(inherent) : 'Not established',
    residualScore: residual, residualRating: residual ? RATING(residual) : 'Not established'
  };
  const notionInherent = f.inherentScore === 0 ? null : f.inherentScore;
  const notionResidual = f.residualScore === 0 ? null : f.residualScore;
  if ((notionInherent ?? null) !== inherent) rec.validation.push(`Inherent score mismatch: Notion ${notionInherent ?? 'none'}, methodology ${inherent ?? 'not established'}`);
  if ((notionResidual ?? null) !== residual) rec.validation.push(`Residual score mismatch: Notion ${notionResidual ?? 'none'}, methodology ${residual ?? 'not established'}`);
  if (inherent && residual && residual > inherent) rec.validation.push('Residual score exceeds inherent score: review the scenario assumptions');
}

// Builds a Notion property payload from validated canonical values.
// schemaProps: live database schema (name -> {type, ...}). relationResolver: (module, displayId) -> pageId.
export function toNotionProperties(module, patch, schemaProps, relationResolver) {
  const def = MODULES[module];
  const out = {};
  for (const [key, value] of Object.entries(patch)) {
    if (key in def.relations) {
      const [name, target] = def.relations[key];
      const ids = (Array.isArray(value) ? value : value ? [value] : []).map(v => relationResolver(target, v));
      out[name] = { relation: ids.map(id => ({ id })) };
      continue;
    }
    const name = key === 'id' ? def.title : def.fields[key];
    const sp = schemaProps[name];
    if (!sp) throw new Error(`Unknown property ${name}`);
    switch (sp.type) {
      case 'title': out[name] = { title: [{ text: { content: String(value) } }] }; break;
      case 'rich_text': out[name] = { rich_text: value == null ? [] : [{ text: { content: String(value).slice(0, 2000) } }] }; break;
      case 'number': out[name] = { number: value == null ? null : Number(value) }; break;
      case 'select': out[name] = { select: value == null ? null : { name: value } }; break;
      case 'status': out[name] = { status: { name: value } }; break;
      case 'date': out[name] = { date: value == null ? null : { start: value } }; break;
      case 'checkbox': out[name] = { checkbox: !!value }; break;
      case 'url': out[name] = { url: value || null }; break;
      default: throw new Error(`Property ${name} (${sp.type}) is read-only`);
    }
  }
  return out;
}
