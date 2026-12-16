// Source-to-interface mapping. Single source of truth for the backend and the
// generated mapping register (docs/mapping-register.md).
// Property names come from phase0/schema-inventory.json (captured 16 Dec 2026).
// Database IDs are NOT stored here: the backend discovers them at runtime by title.

export const DB_PREFIX = 'AetherChain | ';

// kind: how a field is read/written. Formula and rollup fields are always read-only.
// writable: fields an Editor may change through the API (only if the module is write-enabled).
export const MODULES = {
  risks: {
    label: 'Risk Intelligence', db: 'Enterprise Risk Register', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Risk ID',
    fields: {
      name: 'Risk Description', owner: 'Risk Owner', category: 'Risk Category', asset: 'Asset / Process',
      likelihood: 'Likelihood', impact: 'Impact', residualLikelihood: 'Residual Likelihood', residualImpact: 'Residual Impact',
      inherentScore: 'Inherent Risk Score', residualScore: 'Residual Risk Score',
      inherentRating: 'Inherent Risk Rating', residualRating: 'Residual Risk Rating',
      treatment: 'Risk Treatment', treatmentStatus: 'Treatment Status', treatmentRationale: 'Treatment Rationale',
      residualRationale: 'Residual Rationale', status: 'Risk Status', approval: 'Risk Approval',
      approver: 'Simulated Approver', acceptanceExpiry: 'Acceptance Expiry', escalation: 'Escalation Reference',
      review: 'Review Date', target: 'Target Date', dataQuality: 'Data Quality Flags',
      previousScore: 'Previous Inherent Score', previousAssessed: 'Previous Assessment Date', movementRationale: 'Movement Rationale'
    },
    relations: { controls: ['Linked Controls', 'controls'], actions: ['Treatment Actions', 'actions'], findings: ['Linked Findings', 'findings'] },
    writable: ['name', 'owner', 'likelihood', 'impact', 'residualLikelihood', 'residualImpact', 'treatment', 'treatmentStatus',
      'treatmentRationale', 'residualRationale', 'status', 'approver', 'acceptanceExpiry', 'escalation', 'review', 'target']
  },
  actions: {
    label: 'Remediation Sprints', db: 'Risk Treatment Actions', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Action ID',
    fields: { name: 'Title', owner: 'Owner', priority: 'Priority', due: 'Due Date', status: 'Status', validation: 'Validation Method',
      closureReviewer: 'Closure Reviewer', closed: 'Closed Date', closureCheck: 'Closure Check' },
    relations: { risk: ['Related Risk', 'risks'], control: ['Related Control', 'controls'], evidence: ['Completion Evidence', 'evidence'], findings: ['Related Findings', 'findings'] },
    writable: ['name', 'owner', 'priority', 'due', 'status', 'validation', 'closureReviewer', 'closed', 'evidence']
  },
  controls: {
    label: 'Control Assurance', db: 'Security Control Register', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Name',
    fields: { name: 'Control Description', objective: 'Objective', owner: 'Owner', domain: 'Domain', type: 'Control Type',
      frequency: 'Frequency', status: 'Implementation', design: 'Design Assessment', operating: 'Operating Assessment',
      lastTest: 'Last Test Date', nextTest: 'Next Test Date', gaps: 'Control Gaps' },
    relations: { risk: ['Linked Risks', 'risks'], requirements: ['Framework Requirements', 'frameworks'], tests: ['Control Tests', 'tests'],
      evidence: ['Linked Evidence', 'evidence'], findings: ['Findings', 'findings'] },
    writable: ['owner', 'frequency', 'status', 'design', 'operating', 'lastTest', 'nextTest']
  },
  tests: {
    label: 'Control Testing', db: 'Control Tests', classification: 'Mapped', approach: 'Read, test workflow',
    title: 'Test ID',
    fields: { name: 'Objective', type: 'Test Type', period: 'Period', procedure: 'Procedure', population: 'Population',
      sampling: 'Sampling Method', sampleSize: 'Sample Size', expected: 'Expected Result', actual: 'Actual Result',
      outcome: 'Outcome', tested: 'Test Date', tester: 'Tester (Simulated)', limitation: 'Limitation', integrity: 'Test Integrity' },
    relations: { control: ['Control', 'controls'], evidence: ['Evidence', 'evidence'], finding: ['Related Finding', 'findings'], audit: ['Audit', 'audits'] },
    writable: ['actual', 'outcome', 'tested', 'tester', 'limitation', 'sampleSize', 'evidence', 'finding']
  },
  evidence: {
    label: 'Evidence Vault', db: 'Evidence Register', classification: 'Mapped', approach: 'Read, evidence workflow',
    title: 'Evidence ID',
    fields: { name: 'Evidence Description', type: 'Evidence Type', period: 'Evidence Period', status: 'Evidence Status',
      collected: 'Collection Date', reviewedBy: 'Reviewed By', reviewed: 'Review Date', expires: 'Expiry / Refresh Date',
      demonstrates: 'What It Demonstrates', notDemonstrated: 'What It Does Not Demonstrate', limitation: 'Limitations',
      traceability: 'Traceability Gaps' },
    relations: { control: ['Related Control', 'controls'], requirements: ['Framework Requirements', 'frameworks'], tests: ['Control Tests', 'tests'] },
    writable: ['status', 'reviewedBy', 'reviewed', 'expires', 'limitation']
  },
  findings: {
    label: 'Findings', db: 'Findings', classification: 'Mapped', approach: 'Read, lifecycle workflow',
    title: 'Finding ID',
    fields: { name: 'Title', source: 'Source', severity: 'Severity', status: 'Status', owner: 'Owner', opened: 'Opened Date',
      due: 'Due Date', retest: 'Retest Result', retestDate: 'Retest Date', closureReviewer: 'Closure Reviewer',
      managementResponse: 'Management Response', closureCheck: 'Closure Check' },
    relations: { control: ['Related Control', 'controls'], risk: ['Related Risk', 'risks'], test: ['Related Test', 'tests'],
      action: ['Remediation Action', 'actions'], closureEvidence: ['Closure Evidence', 'evidence'] },
    writable: ['status', 'owner', 'due', 'retest', 'retestDate', 'closureReviewer', 'managementResponse', 'closureEvidence']
  },
  audits: {
    label: 'Audit Workbench', db: 'Audit Plan', classification: 'Mapped', approach: 'Read, audit workflow',
    title: 'Audit ID',
    fields: { name: 'Subject', scope: 'Scope', criteria: 'Criteria', period: 'Period', priority: 'Priority', status: 'Status',
      owner: 'Auditee (Simulated)', auditor: 'Auditor (Simulated)', start: 'Planned Start', due: 'Planned End' },
    relations: { finding: ['Findings', 'findings'], tests: ['Tests', 'tests'], controls: ['Linked Controls', 'controls'] },
    writable: ['status']
  },
  frameworks: {
    label: 'Framework Mapping', db: 'Framework Requirements', classification: 'Mapped', approach: 'Read, review workflow',
    title: 'Requirement ID',
    fields: { name: 'Official Reference', summary: 'Summary (own words)', framework: 'Framework', coverage: 'Coverage Status',
      status: 'Mapping Status', rationale: 'Mapping Rationale', gap: 'Gap Notes', textBasis: 'Text Basis',
      reviewer: 'Reviewer', assurance: 'Assurance Status' },
    relations: { control: ['Linked Controls', 'controls'], evidence: ['Evidence', 'evidence'] },
    writable: []
  },
  policies: {
    label: 'Policies', db: 'Policies & Procedures', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Policy ID',
    fields: { name: 'Title', version: 'Version', status: 'Status', owner: 'Owner', approver: 'Approver (Simulated)',
      effective: 'Effective Date', review: 'Review Date' },
    relations: { controls: ['Related Controls', 'controls'] }, writable: []
  },
  exceptions: {
    label: 'Exceptions', db: 'Exceptions', classification: 'Mapped', approach: 'Read, approval-gated workflow',
    title: 'Exception ID',
    fields: { name: 'Title', status: 'Status', approver: 'Approver (Simulated)', start: 'Start Date', expires: 'Expiry Date',
      compensating: 'Compensating Measures' },
    relations: { risk: ['Risk', 'risks'], control: ['Requirement / Control', 'controls'] }, writable: []
  },
  vendors: {
    label: 'Third-Party Risk', db: 'Vendors', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Vendor ID',
    fields: { name: 'Name (Fictional)', service: 'Service', status: 'Status', criticality: 'Criticality', owner: 'Business Owner',
      assessed: 'Assessment Date', nextReview: 'Next Review', residualRisk: 'Residual Risk' },
    relations: { risk: ['Related Risks', 'risks'], evidence: ['Due Diligence Evidence', 'evidence'], finding: ['Issues', 'findings'] }, writable: []
  },
  assets: {
    label: 'Assets & Data', db: 'Assets & Data', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Asset ID',
    fields: { name: 'Asset Name', type: 'Type', status: 'Lifecycle State', criticality: 'Criticality', owner: 'Owner',
      classification: 'Data Classification', hosting: 'Hosting Model' },
    relations: { risk: ['Related Risks', 'risks'], controls: ['Related Controls', 'controls'] }, writable: []
  },
  incidents: {
    label: 'Incidents', db: 'Security Incidents', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Incident ID',
    fields: { name: 'Title', category: 'Category', severity: 'Severity', status: 'Status', owner: 'Incident Owner',
      detected: 'Detected Date', lessons: 'Lessons Learned' },
    relations: { risk: ['Related Risk', 'risks'], finding: ['Related Finding', 'findings'] }, writable: []
  },
  continuity: {
    label: 'Continuity & DR', db: 'Business Processes & BIA', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Process ID',
    fields: { name: 'Process', owner: 'Process Owner', criticality: 'Criticality', rto: 'RTO (hours)', rpo: 'RPO (hours)', status: 'Criticality' },
    relations: { controls: ['Resilience Controls', 'controls'] }, writable: []
  },
  exercises: {
    label: 'Continuity & DR (exercises)', db: 'Recovery Exercises', classification: 'Mapped', approach: 'Read-only, shown inside Continuity & DR',
    title: 'Exercise ID',
    fields: { name: 'Objectives', status: 'Outcome', date: 'Exercise Date', gaps: 'Gaps' },
    relations: { process: ['Process', 'continuity'], finding: ['Related Findings', 'findings'] }, writable: []
  },
  privacy: {
    label: 'Privacy', db: 'Data Processing Inventory', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Processing ID',
    fields: { name: 'Purpose', owner: 'Data Owner', status: 'Privacy Risk', categories: 'Data Categories', retention: 'Retention',
      jurisdiction: 'Jurisdiction (assumed)' },
    relations: { risk: ['Related Risks', 'risks'], controls: ['Controls', 'controls'] }, writable: []
  },
  awareness: {
    label: 'Awareness', db: 'Training Campaigns', classification: 'Mapped', approach: 'Read, controlled update',
    title: 'Campaign ID',
    fields: { name: 'Campaign', audience: 'Target Roles', status: 'Status', assigned: 'Assigned', completed: 'Completed', due: 'Due Date' },
    relations: { controls: ['Linked Controls', 'controls'], evidence: ['Evidence', 'evidence'] }, writable: []
  },
  soc2: {
    label: 'SOC 2 Readiness', db: 'SOC 2 Readiness Checklist', classification: 'Mapped', approach: 'Read-only initially',
    title: 'Item ID',
    fields: { name: 'Gap', status: 'Readiness', owner: 'Owner', next: 'Next Action' },
    relations: { criteria: ['Criteria', 'frameworks'], controls: ['Mapped Controls', 'controls'], evidence: ['Evidence', 'evidence'] }, writable: []
  }
};

// Frontend modules that are not backed by a Notion database (Gate 1 classification).
export const NON_DB_MODULES = {
  dashboard: { label: 'Command Center', classification: 'Mapped (derived)', approach: 'Read-only calculated view from all mapped databases (getDashboardMetrics)' },
  assurance: { label: 'Assurance Journey', classification: 'Mapped (orchestration)', approach: 'Navigates linked records; no duplicate source. Stage progress is a local training exercise.' },
  activity: { label: 'Activity & Export', classification: 'Not present in Notion', approach: 'Backend audit events (KV store), not a browser log' },
  integration: { label: 'Integration Studio', classification: 'Not present in Notion', approach: 'Admin-only diagnostics from /api/integration-health' },
  knownIssues: { label: 'Known Issues & Change Log (Notion only)', classification: 'Deferred', approach: 'No HTML module; stays in Notion for administration' },
  docs: { label: 'Start Here, Methodology, Audit report, System description, Acceptance scenarios', classification: 'Static documentation', approach: 'Notion pages; linked from Integration Studio, not synced' }
};

// Closed / accepted vocabularies used by metrics and lifecycle rules. Values are exact Notion options.
export const STATES = {
  actionsClosed: ['Closed'],
  findingsClosed: ['Closed (Validated)', 'Risk accepted'],
  evidenceAccepted: ['Accepted (Simulated)', 'Accepted'],
  evidenceMissing: ['Requested', 'Not Collected'],
  testFail: ['Fail'], testPartial: ['Partial'], testPass: ['Pass'], testNotTested: ['Not Tested'],
  risksClosed: ['Done']
};

export const RATING = (n) => (n >= 17 ? 'Critical' : n >= 10 ? 'High' : n >= 5 ? 'Moderate' : n >= 1 ? 'Low' : 'Not established');
export const TIMEZONE = 'Africa/Johannesburg';
