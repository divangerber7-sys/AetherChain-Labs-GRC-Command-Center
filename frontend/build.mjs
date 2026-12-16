// Builds AetherChain_Labs_v2_Connected.html from the frozen v1 baseline.
// Every replacement must match exactly once, so an unexpected change in the baseline fails the build.
import fs from 'node:fs';
import crypto from 'node:crypto';

const base = fs.readFileSync(new URL('./AetherChain_Labs_v1_Final_Clean.html', import.meta.url), 'utf8');
const adapter = fs.readFileSync(new URL('./adapter.js', import.meta.url), 'utf8');
const snapshot = JSON.stringify(JSON.parse(fs.readFileSync(new URL('../phase0/notion-snapshot.json', import.meta.url), 'utf8')));
// Full Notion export (all properties, record page content, documentation pages). Fictional data, no Notion IDs.
const fullRaw = JSON.parse(fs.readFileSync(new URL('../data/notion-full.json', import.meta.url), 'utf8'));
const full = JSON.stringify(fullRaw, (k, v) => typeof v === 'string' ? v.replace(/\s*\u2013\s*/g, ' to ').replace(/\s*\u2014\s*/g, ', ') : v);
if (/[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/.test(full)) throw new Error('Notion ID found in full export');
let s = base;
const log = [];
function rep(find, replace, note) {
  const n = s.split(find).length - 1;
  if (n !== 1) throw new Error(`Expected exactly 1 match for [${note}], found ${n}`);
  s = s.replace(find, () => replace); log.push(note);
}
function repBetween(startMarker, endMarker, replace, note) {
  const i = s.indexOf(startMarker), j = s.indexOf(endMarker, i);
  if (i < 0 || j < 0 || s.indexOf(startMarker, i + 1) >= 0) throw new Error(`Markers not unique for [${note}]`);
  s = s.slice(0, i) + replace + s.slice(j); log.push(note);
}

// 1. Header and sidebar: mode indicator and mode switch (small UI additions, design unchanged).
rep('<span class="badge">FICTIONAL / SIMULATED</span>', '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="badge">FICTIONAL / SIMULATED</span><span class="badge" id="modeBadge" style="background:#1b2d4a;border-color:#4a6b95;color:#cfe0ff">LOADING</span></div>', 'header mode badge');
rep('<div class="sidefoot"><b>● FICTIONAL TRAINING MODE</b><br>Browser-local persistence. No Notion API or real assurance.</div>',
  '<div class="sidefoot"><div id="sidefootText"><b>● FICTIONAL TRAINING DATA</b></div><label class="label" style="margin-bottom:0">Data source<select class="field" id="modeSelect" style="min-width:0;width:100%"><option value="snapshot">Notion snapshot (read-only)</option><option value="connected" id="optConnected">Connected (live API)</option><option value="demo">Demo (local sample)</option></select></label></div>', 'sidebar mode switch');
rep('<button class="btn primary">Save locally</button>', '<button class="btn primary" id="saveBtn">Save locally</button>', 'save button id');

// 2. Embedded read-only Notion snapshot (fictional data, no Notion page IDs or secrets).
rep('</div></div><script>', `</div></div><script id="notion-snapshot" type="application/json">${snapshot.replace(/</g, '\\u003c')}</script><script>`, 'embed snapshot');
rep('<script id="notion-snapshot"', `<script id="notion-full" type="application/json">${full.replace(/</g, '\\u003c')}</script><script id="notion-snapshot"`, 'embed full export');

// 3. Disclaimer becomes mode-aware.
rep("const disclaimer='<div class=\"notice\">", "let disclaimer='';const _demoDisclaimer='<div class=\"notice\">", 'disclaimer variable');

// 4. State: demo keeps browser-local data; Notion modes keep only local workflow and history.
rep("let state={data:structuredClone(SEED),history:[],workflow:{stage:0,passed:false,reviewed:false,residualImpact:null},snapshot:iso};try{let v=JSON.parse(localStorage.getItem(KEY));if(v&&v.data&&Array.isArray(v.history)&&v.workflow)state=v}catch(e){}",
  "let state={data:structuredClone(SEED),history:[],workflow:{stage:0,passed:false,reviewed:false,residualImpact:null},snapshot:iso};", 'state init');
rep("let page='dashboard',search='',selected=null,editing=null;",
  "let page='dashboard',search='',selected=null,editing=null;\n/*__ADAPTER__*/" +
  "\nif(MODE==='demo'){try{let v=JSON.parse(localStorage.getItem(KEY));if(v&&v.data&&Array.isArray(v.history)&&v.workflow)state=v}catch(e){}}else{state.data=emptyData();try{let v=JSON.parse(localStorage.getItem(KEY+'-'+MODE+'-local'));if(v&&Array.isArray(v.history)&&v.workflow){state.history=v.history;state.workflow=v.workflow}}catch(e){}}\n", 'adapter and mode-aware state');
rep("function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){console.warn('Local persistence unavailable',e)}}",
  "function save(){try{if(MODE==='demo')localStorage.setItem(KEY,JSON.stringify(state));else localStorage.setItem(KEY+'-'+MODE+'-local',JSON.stringify({history:state.history,workflow:state.workflow}))}catch(e){console.warn('Local persistence unavailable',e)}}", 'save');

// 5. Command Center: exact Notion vocabularies, no fabricated trends.
rep("overdue=d.actions.filter(a=>due(a.due)&&a.status!=='Closed')", "overdue=d.actions.filter(a=>due(a.due)&&!isClosed('actions',a.status))", 'overdue actions');
rep("expired=d.evidence.filter(e=>due(e.expires)&&e.status!=='Accepted')", "expired=d.evidence.filter(e=>e.status==='Expired'||(due(e.expires)&&!isAccepted(e.status)))", 'expired evidence');
rep("'Executive priorities, changes and exceptions are derived from the fictional records in this browser. No decorative compliance percentages.'", 'SRC_DESC()', 'hero source text');
rep('<p class="muted">${priorities.length} exception signals from local records</p>', '<p class="muted">${priorities.length} exception signals from ${MODE===\'demo\'?\'local\':\'Notion\'} records</p>', 'priorities source');
rep('<p class="muted">Synthetic prior scores and local edit history are distinguished.</p>', '<p class="muted">${MODE===\'demo\'?\'Synthetic prior scores and local edit history are distinguished.\':HIST()?\'Each risk is compared with its previous dated assessment in Notion. New risks have no baseline and are not counted as unchanged.\':\'Risk trends stay Unavailable until dated assessment history exists in Notion.\'}</p>', 'what changed note');
rep('${rising.length} increasing risk(s)', "${MODE==='demo'?rising.length+' increasing risk(s)':HIST()?rising.length+' increasing since the last assessment':'Risk movement'}", 'rising label');
rep("'No upward movement in comparable records'", "(MODE==='demo'?'No upward movement in comparable records':HIST()?'No upward movement since the last assessment':'Unavailable: no dated assessment history yet')", 'rising empty');
rep("${rowchart('Remediation progress',[['Closed',d.actions.filter(x=>x.status==='Closed').length,'#6ce2ad'],['In progress',d.actions.filter(x=>x.status==='In progress').length,'#8199ff'],['Planned',d.actions.filter(x=>x.status==='Planned').length,'#ffd07b'],['Blocked',d.actions.filter(x=>x.status==='Blocked').length,'#ff7893']])}",
  "${rowchart('Remediation progress',groupsFor('actions').map((g,i)=>[g,d.actions.filter(x=>x.status===g).length,PAL[i%PAL.length]]))}", 'remediation chart');
rep("['Not tested',d.tests.filter(x=>x.outcome==='Not tested').length,'#8199ff']", "['Not tested',d.tests.filter(x=>isNotTested(x.outcome)).length,'#8199ff']", 'not tested');
rep("['Accepted',d.evidence.filter(x=>x.status==='Accepted'&&!due(x.expires)).length,'#6ce2ad']", "['Accepted',d.evidence.filter(x=>isAccepted(x.status)&&!due(x.expires)).length,'#6ce2ad']", 'accepted evidence');
rep("['Under review',d.evidence.filter(x=>x.status==='Under review').length,'#8199ff']", "['Under review',d.evidence.filter(x=>eqi(x.status,'Under review')).length,'#8199ff']", 'under review');
rep("['Critical',d.findings.filter(x=>x.status!=='Closed'&&x.severity==='Critical').length,'#ff7893'],['High',d.findings.filter(x=>x.status!=='Closed'&&x.severity==='High').length,'#ffae76'],['Moderate',d.findings.filter(x=>x.status!=='Closed'&&x.severity==='Moderate').length,'#ffd07b'],['Low',d.findings.filter(x=>x.status!=='Closed'&&x.severity==='Low').length,'#6ce2ad']",
  "['Critical',d.findings.filter(x=>!isClosed('findings',x.status)&&x.severity==='Critical').length,'#ff7893'],['High',d.findings.filter(x=>!isClosed('findings',x.status)&&x.severity==='High').length,'#ffae76'],[MODE==='demo'?'Moderate':'Medium',d.findings.filter(x=>!isClosed('findings',x.status)&&(x.severity==='Moderate'||x.severity==='Medium')).length,'#ffd07b'],['Low',d.findings.filter(x=>!isClosed('findings',x.status)&&x.severity==='Low').length,'#6ce2ad']", 'findings chart');

// 6. Risk Intelligence: rule 7 (no fabricated trend) and AT-06 (Not established, not zero).
rep('Previous: ${r.previousScore??\'Unknown\'}', 'Previous: ${r.previousScore??\'Unavailable\'}', 'previous score label');
rep("<td>${r.previousScore==null?'Unknown':score(r)-r.previousScore}</td>", "<td>${r.previousScore==null?'Unavailable':score(r)-r.previousScore}</td>", 'movement column');
rep("r.residualImpact&&r.residualLikelihood?r.residualImpact*r.residualLikelihood:'Unverified'", "r.residualImpact&&r.residualLikelihood?pill(rating(r.residualImpact*r.residualLikelihood))+' '+r.residualImpact*r.residualLikelihood:'Not established'", 'residual cell');
rep('<button class="btn primary" id="add">+ New risk</button>', "${addBtn('+ New risk')}", 'risk add button');
rep('<button class="btn primary" id="add">+ Add simulated record</button>', "${addBtn(MODE==='demo'?'+ Add simulated record':'+ Add record')}", 'module add button');

// 7. Workbenches use the exact Notion status vocabularies.
rep("let groups=isTests?['Not tested','Pass','Partial','Fail']:isAudits?['Planned','Fieldwork','Reporting','Closed']:isActions?['Planned','In progress','Blocked','Closed']:isEvidence?['Requested','Under review','Accepted','Expired']:null;",
  'let groups=(isTests||isAudits||isActions||isEvidence)?groupsFor(page):null;', 'status groups');

// 8. Record detail: all relations (including many-to-many), server validation, edit gating.
repBetween('function detail(id){', 'const STAGES=', `function detail(id){selected=id;let r=state.data[page]?.find(x=>x.id===id);if(!r)return;const single=['risk','control','evidence','finding','test','action','audit','process'];let links=[];for(const k of single)if(r[k]&&!(r.rel&&r.rel[k]))links.push([k,r[k]]);for(const [k,v] of Object.entries(r.rel||{}))for(const x of v)links.push([k,x]);let rel=links.map(([k,v])=>{let target=REL_TARGET[k]||'';let ok=state.data[target]?.some(x=>x.id===v);return \`<div class="record"><b>\${esc(k)} relation</b><div>\${target?linked(target,v):esc(v)}</div>\${ok?\`<button class="btn" data-jump="\${target}" data-id="\${esc(v)}">Open linked record ↗</button>\`:''}</div>\`}).join('');let warn=[];if(page==='findings'&&isClosed('findings',r.status)&&r.status!=='Risk accepted'&&r.retest!=='Pass')warn.push('Closed without a passing retest.');if(page==='evidence'&&isAccepted(r.status)&&!r.reviewed)warn.push('Accepted without a review date.');if(page==='evidence'&&isAccepted(r.status)&&r.expires&&r.expires<iso)warn.push('Accepted evidence is past its refresh date.');for(const v of (r._meta?.validation||[]))warn.push(v);let fields=Object.entries(r).filter(([k])=>k!=='rel'&&k!=='_meta');let editBtn=canEdit(page)?'<button class="btn primary" id="edit">Edit record ↗</button>':\`<p class="muted">\${MODE==='snapshot'?'Read-only Notion snapshot. Switch to Connected Mode to edit through the API.':'Editing is not enabled for this module or your role.'}</p>\`;$('detail').innerHTML=\`<div class="panel" style="margin-top:16px"><h3>\${esc(r.id)} · \${esc(r.name)}</h3><div class="split"><div>\${fields.map(([k,v])=>\`<div class="record"><b>\${esc(k)}</b><div>\${esc(v??'Not established')}</div></div>\`).join('')}</div><div><h3>Relationships & validation</h3>\${rel||'<p class="muted">No linked records.</p>'}\${warn.map(w=>\`<p class="rose">Warning: \${esc(w)}</p>\`).join('')}\${r._meta?.lastEdited?\`<p class="muted">Last edited in Notion: \${esc(r._meta.lastEdited)}</p>\`:''}\${editBtn}</div></div></div>\`}
`, 'detail view');

// 9. Assurance Journey follows a real linked case in Notion modes.
rep("r=state.data.risks.find(x=>x.id==='RISK-001')", 'r=state.data.risks.find(x=>x.id===CASE()[0][2])', 'journey risk');
rep("${[['Risk','risks','RISK-001'],['Treatment','actions','ACT-001'],['Control','controls','CTRL-001'],['Test','tests','TEST-001'],['Evidence','evidence','EVD-001'],['Finding','findings','FND-001']].map(", '${CASE().map(', 'journey case');

// 10. Activity: server audit trail in Connected Mode (admin), local history otherwise.
rep("'Session activity is stored in this browser and exported with the dataset. This is not a tamper-proof enterprise audit log.'", "MODE==='connected'?'Changes saved through the API are recorded server-side. Administrators can load that audit trail below; the list underneath is this browser session only.':'Session activity is stored in this browser and exported with the dataset. This is not a tamper-proof enterprise audit log.'", 'activity hero');
rep('<button class="btn" id="resetAll">Reset all demo data</button>', '${MODE===\'connected\'?\'<button class="btn" id="loadAudit">Load server audit trail</button>\':\'\'}<button class="btn" id="resetAll">${MODE===\'demo\'?\'Reset all demo data\':\'Clear local session history\'}</button></div><div id="serverAudit">', 'activity buttons');

// 11. Integration Studio: mode, snapshot provenance, connection settings, health, mapping register.
repBetween('function integration(){', 'function render(){', `function integration(){const m=SYNC.meta;const counts=m?Object.entries(m.counts).map(([k,v])=>\`<tr><td>\${esc(k)}</td><td>\${v}</td></tr>\`).join(''):'';$('content').innerHTML=hero('Integration architecture','Notion is the source of truth. The HTML reads it through a snapshot or a secure API. No secret is embedded in this file.','⌁')+\`<div class="cols"><div class="panel"><h3>Current data source</h3><div class="record"><b>\${esc(MODES[MODE])}</b><p>\${esc(modeLine())}</p><p class="muted">Status: \${esc(SYNC.status)}\${SYNC.detail?' · '+esc(SYNC.detail):''}</p></div><div class="tools"><button class="btn" data-mode="snapshot">Use Notion snapshot</button>\${connectedAvailable()?'<button class="btn" data-mode="connected">Use Connected Mode</button>':''}<button class="btn" data-mode="demo">Use Demo Mode</button></div>\${m?\`<div class="record"><b>Snapshot provenance</b><p>Source: \${esc(m.source)} · as of \${esc(m.asOf)}</p>\${(m.patches||[]).map(p=>\`<p class="muted">\${esc(p)}</p>\`).join('')}<div class="tablewrap"><table style="min-width:0"><thead><tr><th>Module</th><th>Records</th></tr></thead><tbody>\${counts}</tbody></table></div></div>\`:''}</div><div class="panel"><details\${MODE==='connected'?' open':''}><summary class="btn" style="display:inline-block">Administrator: Connected Mode settings</summary><p class="muted">The API keeps the Notion token server-side and enforces roles, validation and audit. Your key is kept for this browser tab only.</p><label class="label">API address<input class="field" id="apiBaseInput" placeholder="https://aetherchain-grc-api.example.workers.dev" value="\${esc(apiBase())}"></label><label class="label">API key<input class="field" id="apiKeyInput" type="password" autocomplete="off" placeholder="Paste the key you were issued"></label><div class="tools"><button class="btn primary" id="saveConn">Save and connect</button><button class="btn" id="forgetKey">Forget key</button>\${MODE==='connected'&&SYNC.role==='admin'?'<button class="btn" id="health">Run health check</button>':''}</div><div id="healthOut"></div></details>\${connectedAvailable()?'':'<p class="muted" style="margin-top:12px">Connected Mode becomes available once the AetherChain API is deployed and its address is configured here.</p>'}</div></div><div class="panel" style="margin-top:15px"><h3>Source-to-interface mapping register</h3><div class="tablewrap"><table><thead><tr><th>HTML module</th><th>Notion source</th><th>Classification</th></tr></thead><tbody>\${MAPPING.map(r=>\`<tr><td>\${esc(r[0])}</td><td>\${esc(r[1])}</td><td>\${pill(r[2].startsWith('Mapped')?'Pass':r[2]==='Deferred'?'Partial':'Low')} \${esc(r[2])}</td></tr>\`).join('')}</tbody></table></div><button class="btn" id="map">Download mapping template</button></div>\`+disclaimer}
`, 'integration studio');

// 12. Render wrapper: loading and error states.
rep('function render(){if(page===', "function render(){if(MODE!=='demo'&&!['integration','about'].includes(page)&&SYNC.status==='Loading'){$('content').innerHTML=hero('Loading records',MODE==='connected'?'Reading all pages from the AetherChain API.':'Opening the embedded Notion snapshot.','◌')+disclaimer;return}if(MODE!=='demo'&&!['integration','about'].includes(page)&&['Sync error','Offline'].includes(SYNC.status)){$('content').innerHTML=hero(SYNC.status,'No records are shown rather than partial or stale figures.','⚠')+'<div class=\"notice\"><b>'+esc(SYNC.detail)+'</b><div class=\"tools\"><button class=\"btn primary\" data-go=\"integration\">Open Integration Studio ↗</button><button class=\"btn\" data-mode=\"snapshot\">Use Notion snapshot</button><button class=\"btn\" data-mode=\"demo\">Use Demo Mode</button></div></div>'+disclaimer;return}if(page===", 'render states');

// 13. Forms: Notion modes write through the API with only the permitted fields.
rep("keys=[...new Set(rows.flatMap(x=>Object.keys(x)))].filter(k=>k!=='id');if(!keys.includes('name'))keys.unshift('name');", "keys=editableKeys(rows);if(MODE==='demo'&&!keys.includes('name'))keys.unshift('name');$('saveBtn').textContent=MODE==='demo'?'Save locally':'Save to Notion';delete $('form').dataset.confirmIncrease;", 'edit form keys');
rep("${k==='name'?'required':''}", "${k==='name'&&MODE==='demo'||k==='id'?'required':''}", 'required fields');
rep("value=\"${esc(r[k]??'')}\"", "value=\"${esc(Array.isArray(r.rel?.[k])?r.rel[k].join(', '):r[k]??'')}\"", 'form relation values');
rep("$('form').onsubmit=e=>{e.preventDefault();", "$('form').onsubmit=e=>{e.preventDefault();if(MODE!=='demo')return submitRemote(e);", 'remote submit');
rep("if(b.id==='add'){editing=null;editForm()}", "if(b.id==='add'){if(!canAdd(page))return toast('Read-only in this mode');editing=null;editForm()}", 'add guard');
rep("if(b.id==='edit'){editing=selected;editForm()}", "if(b.id==='edit'){if(!canEdit(page))return toast('Read-only in this mode');editing=selected;editForm()}", 'edit guard');

// 14. Exports carry disclosure, as-of date and source (AT-18).
rep("download('aetherchain-'+page+'-fictional.json',{disclosure:'FICTIONAL / SIMULATED. Browser local, not Notion synced.',records:state.data[page]})", "download('aetherchain-'+page+'-fictional.json',{...exportMeta(),records:state.data[page]})", 'module export');
rep("download('aetherchain-fictional-workspace.json',{disclosure:'FICTIONAL / SIMULATED. Not a Notion export.',...state})", "download('aetherchain-fictional-workspace.json',{...exportMeta(),...state})", 'workspace export');
rep("state={data:structuredClone(SEED),history:[],workflow:{stage:0,passed:false,reviewed:false,residualImpact:null},snapshot:iso};save();render()}", "if(MODE==='demo')state={data:structuredClone(SEED),history:[],workflow:{stage:0,passed:false,reviewed:false,residualImpact:null},snapshot:iso};else{state.history=[];state.workflow={stage:0,passed:false,reviewed:false,residualImpact:null}}save();render()}", 'reset');
rep("modules:MODULES.filter(m=>state.data[m[0]]).map(m=>({module:m[0],notionDatabaseId:'',properties:Object.keys(state.data[m[0]][0]||{}),relations:[]}))", "modules:MAPPING.map(r=>({module:r[0],notionSource:r[1],classification:r[2]}))", 'mapping template');

// 16. About page first: navigation, default page and renderer.
rep('const MODULES=[["dashboard", "Command Center", "◈"],', 'const MODULES=[["about", "About this project", "ⓘ"], ["library", "Documentation library", "▦"], ["dashboard", "Command Center", "◈"],', 'about module');
rep("class=\"nav ${m[0]==='dashboard'?'active':''}\"", "class=\"nav ${m[0]==='about'?'active':''}\"", 'about nav active');
rep('<h1 id="heading">Command Center</h1><div class="muted" id="subheading">Risk, controls, remediation and assurance in one view</div>', '<h1 id="heading">About this project</h1><div class="muted" id="subheading">Fictional GRC programme by Divan Gerber, built on Notion</div>', 'about heading');
rep("let page='dashboard',search=''", "let page='about',search=''", 'default page');
rep("if(page==='dashboard')dashboard();else if", "if(page==='about')about();else if(page==='library')library();else if(page==='dashboard')dashboard();else if", 'about render');
// 18. Drill-down: every record, metric and document opens in full.
rep("else if(page==='integration')integration();else operational()}", "else if(page==='integration')integration();else operational();afterRender()}", 'linkify after render');
rep("function detail(id){selected=id;", "function detail(id){selected=id;if(MODE!=='demo'&&FX().rec[id]){const dd=$('detail');if(dd)dd.innerHTML='';return openRec(id)}", 'detail opens full record');
rep("({title:'Critical risk',detail:r.name,", "({title:'Critical risk',id:r.id,detail:r.name,", 'priority id risk');
rep("({title:'Overdue action',detail:a.name,", "({title:'Overdue action',id:a.id,detail:a.name,", 'priority id action');
rep("({title:'Failed validation',detail:t.name,", "({title:'Failed validation',id:t.id,detail:t.name,", 'priority id test');
rep("({title:'Evidence expired',detail:e.name,", "({title:'Evidence expired',id:e.id,detail:e.name,", 'priority id evidence');
rep('<div>${esc(x.detail)}</div><button class="btn" data-go="${x.go}">Investigate ↗</button>', '<div>${esc(x.id)} · ${esc(x.detail)}</div><button class="btn" data-jump="${x.go}" data-id="${esc(x.id)}">Open record ↗</button>', 'priority opens record');
rep("$('subheading').textContent=MODULES.find(x=>x[0]===v)?.[3]||''", "$('subheading').textContent=v==='about'?'Fictional GRC programme by Divan Gerber, built on Notion':v==='dashboard'?'Risk, controls, remediation and assurance in one view':''", 'subheading');
// 17. Richer tables on module screens.
rep('<thead><tr><th>ID</th><th>Record</th><th>Status</th><th>Details</th></tr></thead><tbody>${filtered.map(r=>`<tr><td>${esc(r.id)}</td><td>${esc(r.name)}</td><td>${pill(r.status)}</td><td>', '<thead><tr><th>ID</th><th>Record</th><th>Status</th>${extraHead()}<th>Details</th></tr></thead><tbody>${filtered.map(r=>`<tr><td>${esc(r.id)}</td><td>${esc(r.name)}</td><td>${pill(r.status)}</td>${extraCells(r)}<td>', 'extra columns');

// 15. New controls: mode buttons, connection settings, health, audit. Then boot instead of render.
rep("if(b.id==='map')download(", "if(b.dataset.mode)return setMode(b.dataset.mode);if(b.id==='saveConn'){const u=$('apiBaseInput').value.trim(),k=$('apiKeyInput').value.trim();if(u&&!/^(https:\\/\\/|http:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?(\\/|$))/.test(u))return toast('The API address must use https:// (http is allowed for localhost testing only)','rose');try{localStorage.setItem(API_BASE_STORE,u);if(k)sessionStorage.setItem(API_KEY_STORE,k)}catch(e){}return setMode('connected')}if(b.id==='forgetKey'){try{sessionStorage.removeItem(API_KEY_STORE)}catch(e){}return toast('Key removed from this tab','green')}if(b.id==='health'){$('healthOut').innerHTML='<p class=\"muted\">Checking...</p>';api('/api/integration-health').then(h=>{$('healthOut').innerHTML='<div class=\"record\"><b class=\"'+(h.ok?'green':'rose')+'\">'+(h.ok?'Healthy':'Problems found')+'</b><p>'+esc(Object.entries(h.counts).map(([k,v])=>k+': '+v).join(' · '))+'</p><p class=\"muted\">Writes enabled: '+esc(h.writeModules||'none')+' · latency '+h.latencyMs+' ms</p>'+Object.values(h.validation).flat().map(v=>'<p class=\"rose\">'+esc(v)+'</p>').join('')+'</div>'}).catch(err=>{$('healthOut').innerHTML='<p class=\"rose\">'+esc(err.message)+'</p>'});return}if(b.id==='loadAudit'){$('serverAudit').innerHTML='<p class=\"muted\">Loading...</p>';api('/api/audit?limit=100').then(r=>{$('serverAudit').innerHTML='<div class=\"panel\" style=\"margin-top:12px\"><h3>Server audit trail</h3>'+(r.events.length?r.events.map(x=>'<div class=\"record\"><b>'+esc(x.op+' · '+x.module+' · '+x.target+' · '+x.result)+'</b><div>'+esc(x.actor)+'</div><small class=\"muted\">'+esc(x.time)+'</small></div>').join(''):'<p class=\"empty\">No server events yet.</p>')+'</div>'}).catch(err=>{$('serverAudit').innerHTML='<p class=\"rose\">'+esc(err.message)+'</p>'});return}if(b.id==='map')download(", 'new buttons');
rep("classification:r[2]}))})});render();\n</script>", "classification:r[2]}))})});$('modeSelect').addEventListener('change',e=>setMode(e.target.value));boot();\n</script>", 'boot');

// Insert the adapter last, so earlier replacements can only match baseline text.
rep('/*__ADAPTER__*/', adapter, 'adapter insertion');

// Final checks: no secrets, no em/en dashes in new UI text, adapter present once.
const added = s.replace(snapshot.replace(/</g, '\\u003c'), '').replace(full.replace(/</g, '\\u003c'), '');
if (/secret_|ntn_/.test(added)) throw new Error('Possible token in output');
const dashes = (adapter + fs.readFileSync(new URL(import.meta.url), 'utf8')).match(/[\u2013\u2014]/g);
if (dashes) throw new Error('Em or en dash found in new wording');
fs.writeFileSync(new URL('./AetherChain_Labs_v2_Connected.html', import.meta.url), s);
const h = crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
console.log(`Built AetherChain_Labs_v2_Connected.html (${(s.length / 1024).toFixed(1)} KB, sha256 ${h}) with ${log.length} verified replacements.`);
