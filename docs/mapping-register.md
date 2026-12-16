# Source-to-interface mapping register (Gate 1)

> FICTIONAL / SIMULATED. Generated from `backend/src/config.js` and checked against `phase0/schema-inventory.json` by `backend/check-mapping.mjs`.

## Module classification

| HTML module | Notion source | Classification | Approach | Rows |
|---|---|---|---|---|
| Risk Intelligence | Enterprise Risk Register | Mapped | Read, controlled update | 10 |
| Remediation Sprints | Risk Treatment Actions | Mapped | Read, controlled update | 10 |
| Control Assurance | Security Control Register | Mapped | Read, controlled update | 38 |
| Control Testing | Control Tests | Mapped | Read, test workflow | 11 |
| Evidence Vault | Evidence Register | Mapped | Read, evidence workflow | 14 |
| Findings | Findings | Mapped | Read, lifecycle workflow | 7 |
| Audit Workbench | Audit Plan | Mapped | Read, audit workflow | 5 |
| Framework Mapping | Framework Requirements | Mapped | Read, review workflow | 51 |
| Policies | Policies & Procedures | Mapped | Read, controlled update | 5 |
| Exceptions | Exceptions | Mapped | Read, approval-gated workflow | 3 |
| Third-Party Risk | Vendors | Mapped | Read, controlled update | 3 |
| Assets & Data | Assets & Data | Mapped | Read, controlled update | 7 |
| Incidents | Security Incidents | Mapped | Read, controlled update | 2 |
| Continuity & DR | Business Processes & BIA | Mapped | Read, controlled update | 2 |
| Continuity & DR (exercises) | Recovery Exercises | Mapped | Read-only, shown inside Continuity & DR | 1 |
| Privacy | Data Processing Inventory | Mapped | Read, controlled update | 3 |
| Awareness | Training Campaigns | Mapped | Read, controlled update | 3 |
| SOC 2 Readiness | SOC 2 Readiness Checklist | Mapped | Read-only initially | 12 |
| Command Center | n/a | Mapped (derived) | Read-only calculated view from all mapped databases (getDashboardMetrics) | n/a |
| Assurance Journey | n/a | Mapped (orchestration) | Navigates linked records; no duplicate source. Stage progress is a local training exercise. | n/a |
| Activity & Export | n/a | Not present in Notion | Backend audit events (KV store), not a browser log | n/a |
| Integration Studio | n/a | Not present in Notion | Admin-only diagnostics from /api/integration-health | n/a |
| Known Issues & Change Log (Notion only) | n/a | Deferred | No HTML module; stays in Notion for administration | n/a |
| Start Here, Methodology, Audit report, System description, Acceptance scenarios | n/a | Static documentation | Notion pages; linked from Integration Studio, not synced | n/a |

No module is unclassified. No database names were invented: every source above exists in the live workspace.

## Field mapping

Formula and rollup properties are read-only. "Writable" lists the fields an Editor can change once that module is enabled in `WRITE_MODULES`.

### Risk Intelligence (`risks`) ← Enterprise Risk Register

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Risk ID | title | on create |
| name | Risk Description | text | yes |
| owner | Risk Owner | text | yes |
| category | Risk Category | select | no |
| asset | Asset / Process | text | no |
| likelihood | Likelihood | number | yes |
| impact | Impact | number | yes |
| residualLikelihood | Residual Likelihood | number | yes |
| residualImpact | Residual Impact | number | yes |
| inherentScore | Inherent Risk Score | formula (formula: number) | no |
| residualScore | Residual Risk Score | formula (formula: number) | no |
| inherentRating | Inherent Risk Rating | formula (formula: text) | no |
| residualRating | Residual Risk Rating | formula (formula: text) | no |
| treatment | Risk Treatment | select | yes |
| treatmentStatus | Treatment Status | select | yes |
| treatmentRationale | Treatment Rationale | text | yes |
| residualRationale | Residual Rationale | text | yes |
| status | Risk Status | status | yes |
| approval | Risk Approval | select | no |
| approver | Simulated Approver | text | yes |
| acceptanceExpiry | Acceptance Expiry | date | yes |
| escalation | Escalation Reference | text | yes |
| review | Review Date | date | yes |
| target | Target Date | date | yes |
| dataQuality | Data Quality Flags | formula (formula: text) | no |
| previousScore | Previous Inherent Score | number | no |
| previousAssessed | Previous Assessment Date | date | no |
| movementRationale | Movement Rationale | text | no |
| controls | Linked Controls | relation → Security Control Register | no |
| actions | Treatment Actions | relation → Risk Treatment Actions | no |
| findings | Linked Findings | relation → Findings | no |

### Remediation Sprints (`actions`) ← Risk Treatment Actions

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Action ID | title | on create |
| name | Title | text | yes |
| owner | Owner | text | yes |
| priority | Priority | select | yes |
| due | Due Date | date | yes |
| status | Status | select | yes |
| validation | Validation Method | text | yes |
| closureReviewer | Closure Reviewer | text | yes |
| closed | Closed Date | date | yes |
| closureCheck | Closure Check | formula (formula: text) | no |
| risk | Related Risk | relation → Enterprise Risk Register | no |
| control | Related Control | relation → Security Control Register | no |
| evidence | Completion Evidence | relation → Evidence Register | yes |
| findings | Related Findings | relation → Findings | no |

### Control Assurance (`controls`) ← Security Control Register

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Name | title | no |
| name | Control Description | text | no |
| objective | Objective | text | no |
| owner | Owner | text | yes |
| domain | Domain | select | no |
| type | Control Type | select | no |
| frequency | Frequency | select | yes |
| status | Implementation | select | yes |
| design | Design Assessment | select | yes |
| operating | Operating Assessment | select | yes |
| lastTest | Last Test Date | date | yes |
| nextTest | Next Test Date | date | yes |
| gaps | Control Gaps | formula (formula: text) | no |
| risk | Linked Risks | relation → Enterprise Risk Register | no |
| requirements | Framework Requirements | relation → Framework Requirements | no |
| tests | Control Tests | relation → Control Tests | no |
| evidence | Linked Evidence | relation → Evidence Register | no |
| findings | Findings | relation → Findings | no |

### Control Testing (`tests`) ← Control Tests

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Test ID | title | no |
| name | Objective | text | no |
| type | Test Type | select | no |
| period | Period | text | no |
| procedure | Procedure | text | no |
| population | Population | text | no |
| sampling | Sampling Method | text | no |
| sampleSize | Sample Size | number | yes |
| expected | Expected Result | text | no |
| actual | Actual Result | text | yes |
| outcome | Outcome | select | yes |
| tested | Test Date | date | yes |
| tester | Tester (Simulated) | text | yes |
| limitation | Limitation | text | yes |
| integrity | Test Integrity | formula (formula: text) | no |
| control | Control | relation → Security Control Register | no |
| evidence | Evidence | relation → Evidence Register | yes |
| finding | Related Finding | relation → Findings | yes |
| audit | Audit | relation → Audit Plan | no |

### Evidence Vault (`evidence`) ← Evidence Register

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Evidence ID | title | no |
| name | Evidence Description | text | no |
| type | Evidence Type | select | no |
| period | Evidence Period | text | no |
| status | Evidence Status | status | yes |
| collected | Collection Date | date | no |
| reviewedBy | Reviewed By | text | yes |
| reviewed | Review Date | date | yes |
| expires | Expiry / Refresh Date | date | yes |
| demonstrates | What It Demonstrates | text | no |
| notDemonstrated | What It Does Not Demonstrate | text | no |
| limitation | Limitations | text | yes |
| traceability | Traceability Gaps | formula (formula: text) | no |
| control | Related Control | relation → Security Control Register | no |
| requirements | Framework Requirements | relation → Framework Requirements | no |
| tests | Control Tests | relation → Control Tests | no |

### Findings (`findings`) ← Findings

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Finding ID | title | no |
| name | Title | text | no |
| source | Source | select | no |
| severity | Severity | select | no |
| status | Status | select | yes |
| owner | Owner | text | yes |
| opened | Opened Date | date | no |
| due | Due Date | date | yes |
| retest | Retest Result | select | yes |
| retestDate | Retest Date | date | yes |
| closureReviewer | Closure Reviewer | text | yes |
| managementResponse | Management Response | text | yes |
| closureCheck | Closure Check | formula (formula: text) | no |
| control | Related Control | relation → Security Control Register | no |
| risk | Related Risk | relation → Enterprise Risk Register | no |
| test | Related Test | relation → Control Tests | no |
| action | Remediation Action | relation → Risk Treatment Actions | no |
| closureEvidence | Closure Evidence | relation → Evidence Register | yes |

### Audit Workbench (`audits`) ← Audit Plan

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Audit ID | title | no |
| name | Subject | text | no |
| scope | Scope | text | no |
| criteria | Criteria | text | no |
| period | Period | text | no |
| priority | Priority | select | no |
| status | Status | select | yes |
| owner | Auditee (Simulated) | text | no |
| auditor | Auditor (Simulated) | text | no |
| start | Planned Start | date | no |
| due | Planned End | date | no |
| finding | Findings | relation → Findings | no |
| tests | Tests | relation → Control Tests | no |
| controls | Linked Controls | relation → Security Control Register | no |

### Framework Mapping (`frameworks`) ← Framework Requirements

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Requirement ID | title | no |
| name | Official Reference | text | no |
| summary | Summary (own words) | text | no |
| framework | Framework | select | no |
| coverage | Coverage Status | select | no |
| status | Mapping Status | select | no |
| rationale | Mapping Rationale | text | no |
| gap | Gap Notes | text | no |
| textBasis | Text Basis | select | no |
| reviewer | Reviewer | text | no |
| assurance | Assurance Status | formula (formula: text) | no |
| control | Linked Controls | relation → Security Control Register | no |
| evidence | Evidence | relation → Evidence Register | no |

### Policies (`policies`) ← Policies & Procedures

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Policy ID | title | no |
| name | Title | text | no |
| version | Version | text | no |
| status | Status | select | no |
| owner | Owner | text | no |
| approver | Approver (Simulated) | text | no |
| effective | Effective Date | date | no |
| review | Review Date | date | no |
| controls | Related Controls | relation → Security Control Register | no |

### Exceptions (`exceptions`) ← Exceptions

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Exception ID | title | no |
| name | Title | text | no |
| status | Status | select | no |
| approver | Approver (Simulated) | text | no |
| start | Start Date | date | no |
| expires | Expiry Date | date | no |
| compensating | Compensating Measures | text | no |
| risk | Risk | relation → Enterprise Risk Register | no |
| control | Requirement / Control | relation → Security Control Register | no |

### Third-Party Risk (`vendors`) ← Vendors

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Vendor ID | title | no |
| name | Name (Fictional) | text | no |
| service | Service | text | no |
| status | Status | select | no |
| criticality | Criticality | select | no |
| owner | Business Owner | text | no |
| assessed | Assessment Date | date | no |
| nextReview | Next Review | date | no |
| residualRisk | Residual Risk | select | no |
| risk | Related Risks | relation → Enterprise Risk Register | no |
| evidence | Due Diligence Evidence | relation → Evidence Register | no |
| finding | Issues | relation → Findings | no |

### Assets & Data (`assets`) ← Assets & Data

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Asset ID | title | no |
| name | Asset Name | text | no |
| type | Type | select | no |
| status | Lifecycle State | select | no |
| criticality | Criticality | select | no |
| owner | Owner | text | no |
| classification | Data Classification | select | no |
| hosting | Hosting Model | select | no |
| risk | Related Risks | relation → Enterprise Risk Register | no |
| controls | Related Controls | relation → Security Control Register | no |

### Incidents (`incidents`) ← Security Incidents

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Incident ID | title | no |
| name | Title | text | no |
| category | Category | select | no |
| severity | Severity | select | no |
| status | Status | select | no |
| owner | Incident Owner | text | no |
| detected | Detected Date | date | no |
| lessons | Lessons Learned | text | no |
| risk | Related Risk | relation → Enterprise Risk Register | no |
| finding | Related Finding | relation → Findings | no |

### Continuity & DR (`continuity`) ← Business Processes & BIA

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Process ID | title | no |
| name | Process | text | no |
| owner | Process Owner | text | no |
| criticality | Criticality | select | no |
| rto | RTO (hours) | number | no |
| rpo | RPO (hours) | number | no |
| status | Criticality | select | no |
| controls | Resilience Controls | relation → Security Control Register | no |

### Continuity & DR (exercises) (`exercises`) ← Recovery Exercises

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Exercise ID | title | no |
| name | Objectives | text | no |
| status | Outcome | select | no |
| date | Exercise Date | date | no |
| gaps | Gaps | text | no |
| process | Process | relation → Business Processes & BIA | no |
| finding | Related Findings | relation → Findings | no |

### Privacy (`privacy`) ← Data Processing Inventory

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Processing ID | title | no |
| name | Purpose | text | no |
| owner | Data Owner | text | no |
| status | Privacy Risk | select | no |
| categories | Data Categories | text | no |
| retention | Retention | text | no |
| jurisdiction | Jurisdiction (assumed) | text | no |
| risk | Related Risks | relation → Enterprise Risk Register | no |
| controls | Controls | relation → Security Control Register | no |

### Awareness (`awareness`) ← Training Campaigns

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Campaign ID | title | no |
| name | Campaign | text | no |
| audience | Target Roles | text | no |
| status | Status | select | no |
| assigned | Assigned | number | no |
| completed | Completed | number | no |
| due | Due Date | date | no |
| controls | Linked Controls | relation → Security Control Register | no |
| evidence | Evidence | relation → Evidence Register | no |

### SOC 2 Readiness (`soc2`) ← SOC 2 Readiness Checklist

| App field | Notion property | Type | Writable |
|---|---|---|---|
| id | Item ID | title | no |
| name | Gap | text | no |
| status | Readiness | select | no |
| owner | Owner | text | no |
| next | Next Action | text | no |
| criteria | Criteria | relation → Framework Requirements | no |
| controls | Mapped Controls | relation → Security Control Register | no |
| evidence | Evidence | relation → Evidence Register | no |
