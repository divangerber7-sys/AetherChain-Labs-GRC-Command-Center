import json, sys
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8000/'
results=[]; shots={}
def check(name, cond, detail=''):
    results.append((name, bool(cond), detail)); print(('PASS ' if cond else 'FAIL ')+name+(' :: '+str(detail) if detail else ''))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1440,'height':950})
    pg=ctx.new_page(); errors=[]
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    # Snapshot mode (default)
    pg.goto(URL); pg.wait_for_timeout(600)
    badge=pg.inner_text('#modeBadge'); check('Snapshot is default mode', 'SNAPSHOT' in badge, badge)
    ab=pg.inner_text('#content'); check('About this project is the first screen', pg.inner_text('#heading')=='About this project' and 'PORTFOLIO PROJECT BY DIVAN GERBER' in ab and 'Divan Gerber' in ab, pg.inner_text('#heading'))
    st=[s.inner_text() for s in pg.query_selector_all('.stat strong')]; check('About figures come from Notion data', st[:3]==['10','38','51'] and int(st[3])>=550, st)
    check('About links to the source repository', pg.get_attribute('a[href*="github.com/divangerber7-sys"]','target')=='_blank')
    pg.screenshot(path='verify/00-about.png', full_page=True)
    pg.click('[data-jump="tests"][data-id="TST-002"]'); pg.wait_for_timeout(150)
    dw=pg.inner_text('#dwBody'); check('About story buttons open the full linked record', pg.inner_text('#heading')=='Control Testing' and 'TST-002' in dw and 'Random selection' in dw and 'SIM-EV-007' in dw, dw[:80])
    pg.click('#dwClose')
    pg.click('[data-nav="dashboard"]'); pg.wait_for_timeout(150)
    stats=[s.inner_text() for s in pg.query_selector_all('.stat strong')]
    check('Command Center figures from Notion (critical, overdue, failed, expired)', stats[:4]==['1','2','2','1'], stats)
    pg.screenshot(path='verify/01-command-center-snapshot.png', full_page=False)
    c=pg.inner_text('#content'); check('Risk movement uses the dated Notion assessment history', '2 increasing since the last assessment' in c and 'R-002 8 → 12' in c and 'R-005 12 → 15' in c, c[c.find('What changed'):][:200])
    mods=[m for m in pg.eval_on_selector_all('[data-nav]','els=>els.map(e=>e.dataset.nav)')]
    for m in mods:
        pg.click(f'[data-nav="{m}"]'); pg.wait_for_timeout(120)
    check('All 23 modules render without errors (snapshot)', not errors and len(mods)==23, errors[:3])
    pg.click('[data-nav="vendors"]'); pg.wait_for_timeout(100); check('Module tables show extra columns', 'Criticality' in pg.inner_text('thead') and 'Next review' in pg.inner_text('thead'))
    pg.click('[data-nav="frameworks"]'); pg.wait_for_timeout(100); check('No truncated framework titles', '…' not in pg.inner_text('tbody'))
    check('Connected option disabled until API configured', pg.evaluate("document.getElementById('optConnected').disabled") and 'not deployed, by design' in pg.inner_text('#optConnected'))
    # Risk view
    pg.click('[data-nav="risks"]'); pg.wait_for_timeout(150)
    rows=pg.query_selector_all('tbody tr'); txt=pg.inner_text('tbody')
    check('Risk register shows 10 Notion risks', len(rows)==10, len(rows))
    check('Residual scores shown from both inputs; trends Unavailable', 'Unavailable' in txt and 'High' in txt and 'Not established' not in txt, txt[:120])
    pg.screenshot(path='verify/02-risk-intelligence.png')
    # detail and relation jump
    pg.click('[data-open="R-002"]'); pg.wait_for_timeout(150)
    d=pg.inner_text('#dwBody')
    check('Risk detail lists Notion relations', 'CTL-005' in d and 'ACT-002' in d and 'FND-001' in d)
    check('Snapshot is read-only (no edit, add disabled)', 'Read-only Notion snapshot' in d and pg.is_disabled('.tools .btn.primary'))
    pg.click('#dwBody [data-rec="CTL-005"]'); pg.wait_for_timeout(150)
    d=pg.inner_text('#dwBody'); check('AT-07 linked control opens in full', 'CTL-005' in d and 'Leaver deprovisioning' in d and 'Linked records' in d)
    pg.click('#dwBack'); pg.wait_for_timeout(100); check('Drill-down back button returns to the previous record', 'R-002' in pg.inner_text('#dwBody'))
    pg.click('#dwClose')
    # Drill-down everywhere: every record opens, IDs in text are links, metrics and documents open
    allids=pg.evaluate("Object.keys(FX().rec)"); bad=[i for i in allids if not pg.evaluate("id=>{if(!openRec(id))return false;const t=document.getElementById('dwBody').textContent;return t.includes(id)&&t.includes('Fictional')&&!t.includes('undefined')}", i)]
    check('Every one of the 208 Notion records opens with its data', len(allids)==208 and not bad, bad[:5]); pg.evaluate("closeDrawer()")
    pg.click('[data-nav="evidence"]'); pg.wait_for_timeout(150); pg.click('#content .reflink:text-is("SIM-EV-007")'); pg.wait_for_timeout(150)
    d=pg.inner_text('#dwBody'); check('Evidence opens with what it demonstrates, limits and linked tests', 'WHAT IT DEMONSTRATES' in d.upper() and 'TST-002' in d, d[:80]); pg.click('#dwClose')
    pg.click('[data-nav="dashboard"]'); pg.wait_for_timeout(150); nm=pg.locator('#content [data-metric]').count()
    pg.click('#content .stat[data-metric="Failed control tests"]'); pg.wait_for_timeout(150); d=pg.inner_text('#dwBody')
    check('Command Center figures and bars open the records behind them', nm>=16 and '2 records' in d and 'TST-002' in d, nm)
    pg.click('#dwBody [data-rec="TST-002"]'); pg.wait_for_timeout(100); check('Records in a metric list open in full', 'Random selection' in pg.inner_text('#dwBody')); pg.click('#dwClose')
    pg.click('#content [data-jump][data-id] >> nth=0'); pg.wait_for_timeout(150); check('Requires attention items open the exact record', 'Linked records' in pg.inner_text('#dwBody')); pg.click('#dwClose')
    pg.click('[data-nav="library"]'); pg.wait_for_timeout(150); nd=pg.locator('#content [data-doc]').count()
    pg.click('#content [data-doc="Risk Methodology & Appetite"]'); pg.wait_for_timeout(150); d=pg.inner_text('#dwBody')
    check('Documentation library opens all 21 Notion pages in full', nd==21 and 'Critical' in d and len(d)>800, nd)
    pg.screenshot(path='verify/07-drilldown-document.png'); pg.click('#dwClose')
    pg.click('[data-nav="incidents"]'); pg.wait_for_timeout(150); pg.click('#content [data-open="INC-001"]'); pg.wait_for_timeout(150)
    check('Incident opens with its decision log page content', 'Record page content' in pg.inner_text('#dwBody')); pg.screenshot(path='verify/08-drilldown-incident.png'); pg.click('#dwClose')
    pg.click('[data-nav="tests"]'); pg.wait_for_timeout(150); pg.click('#content [data-open="TST-002"]'); pg.wait_for_timeout(150); pg.screenshot(path='verify/09-drilldown-test.png'); pg.click('#dwClose')
    # workbench groups exact Notion vocab
    pg.click('[data-nav="actions"]'); pg.wait_for_timeout(150)
    tiles=pg.inner_text('.stats'); check('Remediation board uses Notion statuses', 'Awaiting validation' in tiles and 'Not started' in tiles, tiles.replace('\n',' | ')[:160])
    pg.screenshot(path='verify/03-remediation-board.png')
    pg.click('[data-nav="assurance"]'); pg.wait_for_timeout(150)
    a=pg.inner_text('#content'); check('Assurance Journey follows a real linked Notion case', 'R-002' in a and 'TST-002' in a and 'SIM-EV-007' in a and '(unresolved)' not in a)
    pg.click('[data-nav="integration"]'); pg.wait_for_timeout(150)
    i=pg.inner_text('#content'); check('Integration Studio shows provenance and mapping register', 'as of 2026-12-16' in i and 'Static documentation' in i and 'Deferred' in i)
    pg.screenshot(path='verify/04-integration-studio.png', full_page=True)
    # export
    pg.click('[data-nav="risks"]'); pg.wait_for_timeout(100)
    with pg.expect_download() as dl: pg.click('#export')
    data=json.load(open(dl.value.path()))
    check('AT-18 export has disclosure, as-of and source', data.get('disclosure','').startswith('FICTIONAL') and data.get('asOf') and 'Notion snapshot' in data.get('source',''), {k:data[k] for k in ['source','asOf']})
    # Demo mode
    errors.clear(); pg.select_option('#modeSelect','demo'); pg.wait_for_load_state(); pg.wait_for_timeout(500)
    check('AT-01 Demo Mode works and is labelled', 'DEMO' in pg.inner_text('#modeBadge') and 'Demo Mode' in pg.inner_text('#content'))
    pg.click('[data-nav="risks"]'); pg.wait_for_timeout(100)
    check('Demo residual missing shows Not established (AT-06)', 'Not established' in pg.inner_text('tbody'))
    check('Demo mode no errors', not errors, errors[:3])
    # Connected mode without API -> safe error
    errors.clear(); pg.evaluate("localStorage.removeItem('aetherchain-api-base');localStorage.setItem('aetherchain-grc-v4-local-mode','connected')"); pg.reload(); pg.wait_for_timeout(500); pg.click('[data-nav="dashboard"]'); pg.wait_for_timeout(150)
    c=pg.inner_text('#content'); check('Connected without API shows error, no records', 'Sync error' in c and 'No records are shown' in c)
    # Connect as viewer
    pg.click('[data-nav="integration"]'); pg.evaluate("document.querySelector('details').open=true"); pg.fill('#apiBaseInput','http://127.0.0.1:8787'); pg.fill('#apiKeyInput','v'*40)
    pg.click('#saveConn'); pg.wait_for_load_state(); pg.wait_for_timeout(1500); pg.click('[data-nav="dashboard"]'); pg.wait_for_timeout(150)
    check('AT-02 Connected Mode loads live records (viewer)', 'CONNECTED' in pg.inner_text('#modeBadge') and [s.inner_text() for s in pg.query_selector_all('.stat strong')][:4]==['1','2','2','1'], pg.inner_text('#modeBadge'))
    pg.click('[data-nav="risks"]'); pg.wait_for_timeout(100); pg.click('[data-open="R-003"]'); pg.wait_for_timeout(100)
    check('AT-16 viewer has no edit button', 'not enabled for this module or your role' in pg.inner_text('#dwBody')); pg.click('#dwClose')
    # Editor writes
    pg.evaluate("sessionStorage.setItem('aetherchain-api-key','"+'e'*40+"')"); pg.reload(); pg.wait_for_timeout(1500)
    pg.click('[data-nav="risks"]'); pg.wait_for_timeout(100); pg.click('[data-open="R-003"]'); pg.wait_for_timeout(100); pg.click('#edit'); pg.wait_for_timeout(100)
    pg.fill('input[name="treatmentStatus"]','In progress'); pg.click('#saveBtn'); pg.wait_for_timeout(1500)
    check('AT-08 editor change saved to Notion and read back', 'Saved to Notion' in (pg.inner_text('#toast') if pg.query_selector('#toast') else '') and pg.evaluate("state.data.risks.find(r=>r.id==='R-003').treatmentStatus")=='In progress')
    # Lifecycle rule through UI: close finding without retest
    pg.click('[data-nav="findings"]'); pg.wait_for_timeout(100); pg.click('[data-open="FND-001"]'); pg.wait_for_timeout(100); pg.click('#edit'); pg.wait_for_timeout(100)
    pg.fill('input[name="status"]','Closed (Validated)'); pg.click('#saveBtn'); pg.wait_for_timeout(1200)
    err=pg.inner_text('#formError'); check('AT-11 via UI: closure without passing retest rejected by backend', 'passing retest' in err, err)
    pg.keyboard.press('Escape')
    pg.screenshot(path='verify/05-connected-findings.png')
    check('Connected mode no console errors', not [e for e in errors if 'status of 422' not in e and 'status of 401' not in e], errors[:4])
    # Mobile
    m=b.new_context(viewport={'width':390,'height':844}).new_page(); merr=[]; m.on('pageerror', lambda e: merr.append(str(e)))
    m.goto(URL); m.wait_for_timeout(600); m.screenshot(path='verify/06-mobile-about.png', full_page=False)
    over=m.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
    check('AT-19 mobile renders, no horizontal page overflow, no errors', not over and not merr, {'overflow':over,'errors':merr[:2]})
    b.close()
fails=[r for r in results if not r[1]]
print(f"\n{len(results)-len(fails)}/{len(results)} browser checks passed")
json.dump([{'check':n,'pass':ok,'detail':str(d)} for n,ok,d in results], open('verify/browser-results.json','w'), indent=1)
sys.exit(1 if fails else 0)
