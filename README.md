# AetherChain Labs | HTML and Notion Integration

**Author:** Divan Gerber · **Version:** 2.0 (integration build) · **Date:** 16 December 2026

**Live site:** https://divangerber7-sys.github.io/AetherChain-Labs-GRC-Command-Center/ (opens on *About this project*)

> **FICTIONAL / SIMULATED.** AetherChain Labs is an invented organisation. All records, owners, approvals, evidence, audit outcomes and assurance scenarios are simulated training data. Nothing here is real company data, verified controls, an audit opinion or SOC 2 assurance. This is a personal portfolio project, separate from any customer or employer data.

## What this delivers

The HTML application is now the primary screen. Notion stays the authoritative record store. A secure API (Cloudflare Worker) is built and tested to mediate every read and write, so the Notion token never reaches the browser.

**Read-only by design.** The public site is published as a read-only Notion snapshot. The live API is intentionally not deployed: the data is static, visitors would only ever get read access, and not running it means no Notion keys or live endpoint are exposed for a portfolio project. The code, role model, validation rules and tests are all in this repository.

| Part | File | State |
|---|---|---|
| Frozen frontend baseline (rollback copy) | `frontend/AetherChain_Labs_v1_Final_Clean.html` | Unchanged |
| Integrated frontend (published as `index.html`) | `frontend/AetherChain_Labs_v2_Connected.html` | Built and browser-tested; About page first |
| Build script (61 verified, single-match patches) | `frontend/build.mjs`, `frontend/adapter.js` | Reproducible |
| Backend API | `backend/src/*.js`, `backend/wrangler.toml` | Built and tested; intentionally not deployed |
| Phase 0 inventory and snapshot | `phase0/schema-inventory.json`, `phase0/notion-snapshot.json` | Taken from the live workspace |
| Full Notion export (every property, record page content, 21 documentation pages) | `data/notion-full.json` | Exported 16 Dec 2026; no Notion IDs |
| Mapping register (Gate 1) | `docs/mapping-register.md` | Generated from code |
| Reconciliation report (Gate 2) | `docs/reconciliation-report.md` | 187 records, 577 relations, 0 mismatches |
| Test evidence | `verify/*.png`, `verify/browser-results.json` | 21 API tests and 38 browser checks pass |

### Click anything, see everything

Every record ID on every screen is a link. Selecting one opens a side panel with the complete Notion record: all properties (objectives, procedures, populations, samples, expected and actual results, what evidence does and does not demonstrate, limitations, root causes, management responses, mapping rationale, official references), the text written inside the record page (evidence artefacts, policy text, the incident decision log), every linked record as a clickable chip, and the records that reference it. A back button walks the trail.

- Command Center figures, chart bars and status tiles open the exact records behind the number.
- "Requires attention" items open the specific risk, action, test or evidence record.
- The **Documentation library** (second item in the navigation) holds all 21 Notion pages, including Start Here, Risk Methodology & Appetite, the AUD-001 Simulated IAM Audit Report, the SOC 2 Readiness system description, Acceptance Scenarios and the persona views, plus the known issues and change log.
- Risk movement is shown from a dated earlier assessment (15 Sep 2026) held in Notion: 2 risks up, 1 down, 3 unchanged, and 4 new risks shown as having no baseline rather than counted as unchanged.
- All 209 records were checked to open with their data. Fictional / simulated labels appear on every record and page.

### Three data modes (switch in the sidebar or in Integration Studio)

- **Notion snapshot (default):** read-only copy of the live Notion records exported on 16 Dec 2026 and embedded in the HTML. Works on GitHub Pages with no backend. Contains no Notion page IDs, tokens or private evidence.
- **Connected:** live Notion data through the API, with sign-in, roles, validation, conflict checks and a server-side audit trail. Writes are off until enabled per module.
- **Demo:** the original browser-local sample data, unchanged and clearly labelled.

Status indicators: `Demo`, `Notion snapshot`, `Connected`, `Offline` and `Sync error`. On error the app shows no figures rather than partial or stale ones.

## Architecture

```text
Browser (GitHub Pages)
  | HTTPS, API key (Authorization header) or Cloudflare Access session
  v
AetherChain GRC API (Cloudflare Worker)
  |-- authentication, Viewer / Editor / Administrator roles (server-side)
  |-- canonical record model and property mapping (src/config.js)
  |-- input and lifecycle validation (src/validate.js)
  |-- full pagination, bounded retries, rate limiting, conflict checks
  |-- audit events in Workers KV, safe error responses
  | NOTION_TOKEN (Worker secret)
  v
Notion API → the 18 AetherChain databases (discovered by title at runtime)
```

## Optional: deploying Connected Mode

Not needed for the published portfolio. These steps are kept for reference, should a live connection ever be wanted.

1. **Back up Notion (Gate 0).** In Notion, open *AetherChain Labs | GRC Command Center* → `•••` → Export → *Markdown & CSV*, include subpages. Keep the zip as the integration baseline.
2. **Create the integration.** At notion.so/profile/integrations create an *internal* integration named "AetherChain GRC API". Capabilities: Read content. Add *Update content* and *Insert content* only when you enable writes. Copy the secret.
3. **Share only the GRC workspace with it.** On the *AetherChain Labs | GRC Command Center* page: `•••` → Connections → add the integration. Nothing else in your Notion needs to be shared.
4. **Deploy the Worker.**
   ```bash
   cd backend
   npx wrangler login
   npx wrangler kv namespace create AUDIT_KV      # paste the id into wrangler.toml and uncomment the block
   npx wrangler secret put NOTION_TOKEN           # paste the integration secret
   node scripts/new-key.mjs "Divan Gerber" admin  # prints a key and its AUTH_KEYS entry
   npx wrangler secret put AUTH_KEYS              # paste {"<hash>":{"name":"Divan Gerber","role":"admin"}}
   # set ALLOWED_ORIGIN in wrangler.toml to your GitHub Pages origin, then:
   npx wrangler deploy
   ```
5. **Publish the frontend.** `index.html` at the root of this repository is the integrated frontend, served by GitHub Pages. Optionally set the API address for everyone by adding before the main script: `<script>window.AETHERCHAIN_CONFIG={apiBase:'https://aetherchain-grc-api.<you>.workers.dev'}</script>`.
6. **Connect read-only (Phase A).** Open Integration Studio → enter the API address and your key → *Save and connect*. Run the health check: all 18 databases found, counts match `docs/reconciliation-report.md`, zero validation problems.
7. **Enable writes one module at a time (Phase B).** Set `WRITE_MODULES = "risks"` (then `actions`, `findings`, `evidence`, `tests`) and `CREATE_MODULES = "risks,actions"`, redeploy, and give the integration *Update/Insert content*. Make the first write on a clearly labelled test record.

For stronger sign-in than API keys, put the Worker behind Cloudflare Access and set `ACCESS_ROLES` (email to role JSON).

## Roles

| Action | Viewer | Editor | Administrator |
|---|---|---|---|
| Read records and metrics | ✓ | ✓ | ✓ |
| Update records (enabled modules only) | | ✓ | ✓ |
| Create risks and actions (enabled modules only) | | ✓ | ✓ |
| See Notion page IDs, server audit trail, integration health | | | ✓ |

All checks run on the server. Hidden buttons are not the control.

## Lifecycle rules enforced by the API

- Scores are whole numbers 1 to 5. A residual score above inherent needs explicit confirmation (rule 3).
- Risk acceptance needs an approver, rationale and expiry; Critical acceptance also needs an escalation reference.
- An action cannot close without completion evidence, a closure reviewer and a closed date (AT-13).
- A finding cannot close without a passing retest, closure evidence and a reviewer independent of the owner (AT-11).
- Expired evidence cannot be accepted (AT-12). Accepted evidence needs a reviewer, review date and refresh date.
- A passing test needs evidence; a failed or partial test must link to a finding.
- Status values must match the live Notion options exactly; relation IDs must resolve to the right database.
- Stale writes are rejected: the API compares the page's last-edited time and the original field values before writing (AT-10).

## Calculation dictionary

| Indicator | Definition | Source |
|---|---|---|
| Critical inherent risks | Open risks (Risk Status not Done) with inherent score 17 to 25 | Enterprise Risk Register |
| Overdue actions | Due Date before the reporting date and Status not Closed | Risk Treatment Actions |
| Failed control tests | Outcome Fail | Control Tests |
| Expired evidence | Status Expired, or past refresh date and not accepted | Evidence Register |
| Test pass rate | Pass ÷ (Pass + Fail + Partial); Not Tested reported separately | Control Tests |
| Open findings by severity | Not Closed (Validated) or Risk accepted | Findings |
| Risk trend | Current inherent score compared with Previous Inherent Score from the last dated assessment. Risks with no dated baseline are listed separately, not counted as unchanged. Shows Unavailable if no dated history exists (rule 7) | Enterprise Risk Register |

Dates use `Africa/Johannesburg`. Every API metric returns its definition, source and the record IDs behind it.

## Acceptance test matrix

| ID | Test | Result |
|---|---|---|
| AT-01 | Frontend without Notion: Demo Mode works and is labelled | Pass (browser) |
| AT-02 | Connected Mode shows Notion records | Pass against the real Worker and a Notion fake built from the live snapshot. Live Notion: optional, not deployed by design |
| AT-03 | Invalid or expired session shows no records | Pass (API) |
| AT-04 | Risk and module counts reconcile | Pass (API, all 18 modules) |
| AT-05 | Same inputs and model give identical scores | Pass (API) |
| AT-06 | Missing residual impact shows "Not established", not zero | Pass (API and browser) |
| AT-07 | Linked control opens from a risk | Pass (API and browser) |
| AT-08 | Change in HTML persists and reads back | Pass (browser through the Worker) |
| AT-09 | Direct Notion change visible after refresh | Pass (API) |
| AT-10 | Concurrent edit is rejected | Pass (API) |
| AT-11 | Closing a finding without a passing retest is rejected | Pass (API and browser) |
| AT-12 | Accepting expired evidence is rejected | Pass (API) |
| AT-13 | Closing remediation without evidence is rejected | Pass (API) |
| AT-14 | Multi-page retrieval, no partial totals | Pass (API, 2-row pages) |
| AT-15 | Rate limit retried safely, no duplicate write | Pass (API) |
| AT-16 | Viewer write is forbidden | Pass (API and browser) |
| AT-17 | Search and filter across modules | Pass (existing search on every module, Notion data) |
| AT-18 | Exports carry disclosure, as-of date and source | Pass (browser) |
| AT-19 | Mobile and desktop without clipping or errors | Pass (390 px and 1440 px) |
| AT-20 | End-to-end assurance scenario | Pass in data: R-002 → ACT-002 → CTL-005 → TST-002 → SIM-EV-007 → FND-001, shown in Assurance Journey |

**Release gate:** all critical tests pass locally. Live-environment runs of AT-02, AT-08 and AT-09 apply only if Connected Mode is ever deployed; they pass against the Worker with a Notion fake built from the live snapshot.

Run the tests yourself:

```bash
cd backend && npm test && npm run check-mapping
cd ../frontend && node build.mjs
```

## Cutover and rollback

1. `AetherChain_Labs_v1_Final_Clean.html` is kept unchanged as the rollback copy.
2. Start in Notion snapshot or read-only Connected Mode; enable writes module by module with `WRITE_MODULES`.
3. Back up Notion (Markdown & CSV export) before each write-enabled milestone.
4. If anything goes wrong: set `WRITE_MODULES = ""` and redeploy (instant read-only), or switch the frontend to the snapshot. Investigate from the server audit trail. Never bulk-revert Notion blindly.

## Known limitations

- The snapshot is a dated copy (16 Dec 2026). Regenerate it after major Notion changes; Connected Mode is always live.
- Notion's last-edited time is only minute-precise, so the conflict check also compares the original field values.
- The API's per-isolate rate limit is a backstop; add a Cloudflare rate-limiting rule in production.
- API keys are kept in the browser tab's session storage. Use Cloudflare Access for stronger sign-in.
- The Assurance Journey stage progress remains a local training exercise, by design.
- Known Issues & Change Log is shown read-only in the Documentation library.
