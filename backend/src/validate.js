// Server-side input and lifecycle validation (runbook sections 7 and 8; AT-11, AT-12, AT-13).
// `current` is the canonical record before the change, `patch` the requested canonical changes,
// `options` maps field key -> allowed Notion option names (from the live schema).
import { MODULES, STATES, RATING } from './config.js';

export class ValidationError extends Error {
  constructor(errors, code = 'validation_failed') { super(errors.join('; ')); this.errors = errors; this.code = code; }
}

const isInt15 = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function validatePatch(module, current, patch, { options = {}, types = {}, today, relationExists, confirm = {} }) {
  const def = MODULES[module];
  const errors = [];
  const warnings = [];
  const allowed = new Set([...def.writable]);
  for (const key of Object.keys(patch)) if (!allowed.has(key)) errors.push(`Field ${key} is not writable in ${module}`);

  // Types, ranges and exact option values.
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined) continue;
    if (key in def.relations) {
      const list = Array.isArray(value) ? value : [value];
      for (const v of list) if (!relationExists(def.relations[key][1], v)) errors.push(`Relation ${key}: ${v} does not resolve to a ${def.relations[key][1]} record`);
      continue;
    }
    if (['likelihood', 'impact', 'residualLikelihood', 'residualImpact'].includes(key) && !isInt15(value)) errors.push(`${key} must be a whole number from 1 to 5`);
    if (options[key] && !options[key].includes(value)) errors.push(`${key} must be one of: ${options[key].join(', ')}`);
    if (types[key] === 'date' && !isDate(value)) errors.push(`${key} must be a date (YYYY-MM-DD)`);
    if (types[key] === 'number' && !Number.isFinite(value)) errors.push(`${key} must be a number`);
    if (typeof value === 'string' && value.length > 2000) errors.push(`${key} is too long`);
  }
  if (errors.length) throw new ValidationError(errors);

  const next = { ...current.fields, ...Object.fromEntries(Object.entries(patch).filter(([k]) => !(k in def.relations))) };
  const rel = (k) => (k in patch ? (Array.isArray(patch[k]) ? patch[k] : patch[k] ? [patch[k]] : []) : current.relations[k] || []);

  if (module === 'risks') {
    const inh = isInt15(next.likelihood) && isInt15(next.impact) ? next.likelihood * next.impact : null;
    const res = isInt15(next.residualLikelihood) && isInt15(next.residualImpact) ? next.residualLikelihood * next.residualImpact : null;
    // Rule 3: flag an unexpected increase for review rather than silently rejecting it.
    if (inh && res && res > inh && !confirm.residualIncrease) throw new ValidationError(['Residual score exceeds inherent score. Resubmit with confirm.residualIncrease after documenting the changed scenario.'], 'confirmation_required');
    if (next.treatment === 'Accept') {
      const miss = [];
      if (!next.approver) miss.push('simulated approver');
      if (!next.treatmentRationale) miss.push('treatment rationale');
      if (!next.acceptanceExpiry) miss.push('acceptance expiry');
      if (miss.length) errors.push(`Risk acceptance needs: ${miss.join(', ')}`);
      if (inh && RATING(inh) === 'Critical' && !next.escalation) errors.push('Critical risk acceptance needs an escalation reference');
    }
  }
  if (module === 'actions' && STATES.actionsClosed.includes(next.status)) {
    if (!rel('evidence').length) errors.push('Closing an action requires completion evidence'); // AT-13
    if (!next.closureReviewer) errors.push('Closing an action requires a closure reviewer');
    if (!next.closed) errors.push('Closing an action requires a closed date');
  }
  if (module === 'findings' && next.status === 'Closed (Validated)') {
    if (next.retest !== 'Pass') errors.push('A passing retest is required to close a finding'); // AT-11
    if (!rel('closureEvidence').length) errors.push('Closure evidence is required to close a finding');
    if (!next.closureReviewer) errors.push('A closure reviewer is required');
    else if (next.owner && next.closureReviewer === next.owner) errors.push('The closure reviewer must be independent of the finding owner');
  }
  if (module === 'evidence' && STATES.evidenceAccepted.includes(next.status)) {
    if (!next.reviewedBy || !next.reviewed) errors.push('Accepted evidence requires a reviewer and review date');
    if (!next.expires) errors.push('Accepted evidence requires an expiry or refresh date');
    else if (next.expires < today) errors.push('Expired evidence cannot be accepted; recollect it or route it through an exception'); // AT-12
  }
  if (module === 'tests') {
    if (next.outcome === 'Pass' && !rel('evidence').length) errors.push('A passing test requires linked evidence');
    if (['Fail', 'Partial'].includes(next.outcome) && !rel('finding').length) errors.push('A failed or partial test must link to a finding');
  }
  if (errors.length) throw new ValidationError(errors, 'lifecycle_rule');
  return { warnings };
}
