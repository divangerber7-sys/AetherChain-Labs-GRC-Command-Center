// Executive metrics (runbook section 10). Every number carries a definition, source and drill-down IDs.
import { STATES, RATING } from './config.js';

const ids = (arr) => arr.map(r => r.id);
const metric = (value, definition, source, records) => ({ value, definition, source, records });

export function dashboardMetrics(data, asOfDate) {
  const before = (d) => !!d && d < asOfDate;
  const risks = data.risks.filter(r => !STATES.risksClosed.includes(r.fields.status));
  const critical = risks.filter(r => (r.computed?.inherentRating || RATING(r.fields.likelihood * r.fields.impact)) === 'Critical');
  const overdue = data.actions.filter(a => before(a.fields.due) && !STATES.actionsClosed.includes(a.fields.status));
  const failed = data.tests.filter(t => STATES.testFail.includes(t.fields.outcome));
  const expired = data.evidence.filter(e => e.fields.status === 'Expired' || (before(e.fields.expires) && !STATES.evidenceAccepted.includes(e.fields.status)));
  const accepted = data.evidence.filter(e => STATES.evidenceAccepted.includes(e.fields.status) && !before(e.fields.expires));
  const completed = data.tests.filter(t => [...STATES.testPass, ...STATES.testFail, ...STATES.testPartial].includes(t.fields.outcome));
  const passed = data.tests.filter(t => STATES.testPass.includes(t.fields.outcome));
  const openFindings = data.findings.filter(f => !STATES.findingsClosed.includes(f.fields.status));
  const bySev = {}; for (const f of openFindings) (bySev[f.fields.severity] ||= []).push(f.id);
  const byStatus = {}; for (const a of data.actions) (byStatus[a.fields.status] ||= []).push(a.id);
  return {
    asOf: asOfDate,
    criticalInherentRisks: metric(critical.length, 'Open risks (Risk Status not Done) whose inherent score is 17 to 25', 'Enterprise Risk Register', ids(critical)),
    overdueActions: metric(overdue.length, 'Treatment actions with Due Date before the as-of date and Status not Closed', 'Risk Treatment Actions', ids(overdue)),
    failedTests: metric(failed.length, 'Control tests with Outcome Fail (all periods)', 'Control Tests', ids(failed)),
    expiredEvidence: metric(expired.length, 'Evidence with status Expired, or past its refresh date and not accepted', 'Evidence Register', ids(expired)),
    currentEvidence: metric(accepted.length, 'Evidence accepted and not past its refresh date', 'Evidence Register', ids(accepted)),
    testPassRate: metric(completed.length ? Math.round(100 * passed.length / completed.length) : null,
      'Pass / (Pass + Fail + Partial). Not Tested and Not Applicable excluded and reported separately', 'Control Tests', ids(completed)),
    openFindingsBySeverity: metric(bySev, 'Findings not Closed (Validated) or Risk accepted, grouped by severity', 'Findings', ids(openFindings)),
    actionsByStatus: metric(byStatus, 'Treatment actions grouped by exact Notion status; planned work is never counted as complete', 'Risk Treatment Actions', ids(data.actions)),
    riskTrend: metric(null, 'Unavailable: Notion holds no dated assessment history yet, so no trend is calculated (rule 7)', 'Enterprise Risk Register', [])
  };
}
