# Reconciliation report (Gate 2)

> FICTIONAL / SIMULATED records. Snapshot taken from the live Notion workspace on 2026-12-16T17:18:28.057Z.

## Integrity of the export

- Raw export SHA-256 (computed in the browser at export time and again on disk): `3d10b234d13a5962ab09991916e7ac0c75ab37a4873a6dfae0893cea07c9b52f`. Match confirmed.
- Patches applied identically in Notion and in the snapshot: 
  - RDY-04 gap text corrected in Notion and snapshot (FND-006 closed)
  - SIM-EV-013 and AUD-001: en dash replaced with "to" in Notion and snapshot
  - SOC 2 rows display the Notion Summary (own words) field because the AICPA criterion text is licensed
  - NIST CSF 2.0 rows carry the full official subcategory text (public domain) from the Notion Official Reference field
  - ACT-002 status and R-002 treatment status set to In progress, to match FND-001 (In remediation)

## Record counts

| Module | Notion database | Notion rows (inventory) | Snapshot rows | API test read (fake Notion, 2-row pages) |
|---|---|---|---|---|
| risks | Enterprise Risk Register | 10 | 10 | 10 (AT-04, AT-14 pass) |
| actions | Risk Treatment Actions | 10 | 10 | 10 (AT-04, AT-14 pass) |
| controls | Security Control Register | 38 | 38 | 38 (AT-04, AT-14 pass) |
| tests | Control Tests | 11 | 11 | 11 (AT-04, AT-14 pass) |
| evidence | Evidence Register | 14 | 14 | 14 (AT-04, AT-14 pass) |
| findings | Findings | 7 | 7 | 7 (AT-04, AT-14 pass) |
| audits | Audit Plan | 5 | 5 | 5 (AT-04, AT-14 pass) |
| frameworks | Framework Requirements | 51 | 51 | 51 (AT-04, AT-14 pass) |
| policies | Policies & Procedures | 5 | 5 | 5 (AT-04, AT-14 pass) |
| exceptions | Exceptions | 3 | 3 | 3 (AT-04, AT-14 pass) |
| vendors | Vendors | 3 | 3 | 3 (AT-04, AT-14 pass) |
| assets | Assets & Data | 7 | 7 | 7 (AT-04, AT-14 pass) |
| incidents | Security Incidents | 2 | 2 | 2 (AT-04, AT-14 pass) |
| continuity | Business Processes & BIA | 2 | 2 | 2 (AT-04, AT-14 pass) |
| exercises | Recovery Exercises | 1 | 1 | 1 (AT-04, AT-14 pass) |
| privacy | Data Processing Inventory | 3 | 3 | 3 (AT-04, AT-14 pass) |
| awareness | Training Campaigns | 3 | 3 | 3 (AT-04, AT-14 pass) |
| soc2 | SOC 2 Readiness Checklist | 12 | 12 | 12 (AT-04, AT-14 pass) |
| (not mapped) | Known Issues & Change Log | 21 | excluded | Deferred: stays in Notion |

Total mapped records: 187.

## Relations

577 relation references checked; all resolve to a record in the expected module.

## Risk scores (AT-05)

The backend reads Notion's formula results and recomputes them with the documented methodology (score = likelihood × impact; Low 1 to 4, Moderate 5 to 9, High 10 to 16, Critical 17 to 25). Test AT-05 confirms they match for every risk.

| Risk | Inherent | Residual | Residual ≤ inherent |
|---|---|---|---|
| R-001 | 4 × 5 = 20 | 3 × 5 = 15 | OK |
| R-002 | 3 × 4 = 12 | 3 × 4 = 12 | OK |
| R-003 | 3 × 5 = 15 | 2 × 5 = 10 | OK |
| R-004 | 3 × 5 = 15 | 2 × 5 = 10 | OK |
| R-005 | 3 × 5 = 15 | 2 × 5 = 10 | OK |
| R-006 | 3 × 4 = 12 | 2 × 4 = 8 | OK |
| R-007 | 4 × 4 = 16 | 3 × 4 = 12 | OK |
| R-008 | 3 × 5 = 15 | 2 × 5 = 10 | OK |
| R-009 | 2 × 5 = 10 | 2 × 4 = 8 | OK |
| R-010 | 3 × 3 = 9 | 3 × 3 = 9 | OK |

## Command Center figures (as of 16 Dec 2026)

| Indicator | Value | Records |
|---|---|---|
| Critical inherent risks | 1 | R-001 |
| Overdue actions | 2 | ACT-002, ACT-004 |
| Failed control tests | 2 | TST-002, TST-007 |
| Expired evidence | 1 | SIM-EV-006 |
| Test pass rate | 73% (8 of 11 completed) | Not Tested reported separately: 0 |

These match the Notion Executive Dashboard snapshot and are asserted by the backend metrics test and the browser test.

## Mismatches found and resolved

- RDY-04 said FND-006 was open; it was closed after retest TST-008. Corrected in Notion and the snapshot.
- Two en dashes in record text (SIM-EV-013, AUD-001 period) replaced with "to" in Notion and the snapshot, per the frontend wording rule.
- SOC 2 rows display the "Summary (own words)" field, because the AICPA criterion text is licensed.
