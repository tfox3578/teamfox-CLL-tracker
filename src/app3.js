
/* ---------- setup ---------- */
function renderSetup(){
 const p=P,v=k=>esc(p[k]??'');
 $('#setupForm').innerHTML=`<div class="grid2">
 <label>Project name<input id="sName" value="${v('name')}" required></label>
 <label>Customer<input id="sCust" value="${v('customer')}"></label>
 <label>Job #<input id="sJob" value="${v('job')}"></label>
 <label>Site address<input id="sAddr" value="${v('address')}"></label>
 <label>Customer contact name<input id="sCName" value="${v('contactName')}"></label>
 <label>Customer contact email<input id="sCEmail" type="email" value="${v('contactEmail')}"></label>
 <label>CC on updates (comma separated)<input id="sCc" value="${v('cc')}"></label>
 <label>Start date<input id="sStart" type="date" value="${v('start')}"></label>
 <label>Stakeholder View link (for emails)<input id="sLink" type="url" placeholder="https://" value="${v('stakeLink')}"></label>
 <label>DocuSketch share link (shows on the Stakeholder View)<input id="sDocuS" type="text" inputmode="url" autocapitalize="off" placeholder="https://" value="${v('docuSketch')}"></label>
 <label>Estimated days<input id="sEst" type="number" min="1" value="${v('estDays')}"></label>
 <label>Flag rooms with no update after (days, 0 = off; rooms that are drying are skipped)<input id="sStale" type="number" min="0" value="${esc(staleN())}"></label>
 <label>Flag drying longer than (days, 0 = off)<input id="sDryN" type="number" min="0" value="${esc(dryN())}"></label>
 <label class="row" style="gap:8px;font-weight:600"><input type="checkbox" class="tgi" role="switch" id="sOneThread" ${P?.oneThread!==false?'checked':''}> One email thread for this job</label><p class="xs mut" style="margin:-4px 0 6px">The subject stays “${esc(P?.name||'Project')} - Project Updates” and the date goes at the top of each email, so every update lands in one conversation.</p>
 <label>Remind if the daily email isn’t sent by (leave blank to turn off)<input id="sMailBy" type="time" value="${esc(P?.mailBy===''?'':(P?.mailBy||'16:00'))}"></label>
 <label>Ceiling height in feet (for dehu suggestions)<input id="sCeilH" type="number" min="6" max="60" step="0.5" value="${esc(P?.ceilH||8)}"></label>
 <label>Work week (the weekly recap goes in the daily email on the last day)<select id="sWk">${[[5,'Monday to Friday'],[6,'Monday to Saturday'],[7,'Every day']].map(([n,t])=>`<option value="${n}"${(+P?.workWeek||5)===n?' selected':''}>${t}</option>`).join('')}</select></label>
 <label class="ck" style="grid-column:1/-1"><input type="checkbox" id="sMapOn" ${p.mapOn?'checked':''}> Use the affected area map on this project (optional). Adds a Map tab for sketching rooms and marking affected floors, walls and ceilings. Saves as soon as you tap it. <b id="sMapMsg" class="sm" style="color:var(--grn2)"></b></label>
 <label class="ck" style="grid-column:1/-1" id="sMapTkL" ${p.mapOn?'':'hidden'}><input type="checkbox" id="sMapTk" ${p.mapTasks!==false?'checked':''}> Update room tasks from the map. Painting wet areas, or marking a floor salvageable or not, adds and removes that room’s removal tasks. Turn it off and tasks only change by hand. Each zone can have its own setting on the Map tab. Saves as soon as you tap it. <b id="sMapTkMsg" class="sm" style="color:var(--grn2)"></b></label>
 <label>Status<select id="sClosed"><option value="">Active</option><option value="1"${p.closed?' selected':''}>Closed</option></select></label>
 </div>
 <h3>Project team (shown to stakeholders)</h3>
 <div class="grid2">
 <label>Project coordinator<input id="sPcN" value="${v('pcName')}"></label><label>Coordinator phone<input id="sPcP" type="tel" value="${v('pcPhone')}"></label><label>Coordinator email<input id="sPcE" type="email" value="${v('pcEmail')}"></label>
 <label>Project manager<input id="sPmN" value="${v('pmName')}"></label><label>PM phone<input id="sPmP" type="tel" value="${v('pmPhone')}"></label><label>PM email<input id="sPmE" type="email" value="${v('pmEmail')}"></label>
 </div>
 <h3>Room sizes (optional)</h3><p class="sm mut">Square feet per room. Once every room has a size, progress is weighted by size so big rooms count more. Until then each task counts the same. ${esc(wMode())}.</p>
 <div class="grid2">${sortBy(zones).flatMap(z=>zRooms(z.id).map(r=>`<label>${esc(z.name)} › ${esc(r.name)}<input type="number" min="0" inputmode="numeric" data-sq="${esc(r.id)}" value="${num(r.sqft)||''}" placeholder="sq ft"></label>`)).join('')||'<p class="sm mut">No rooms yet.</p>'}</div>
 <h3>Default room scope</h3><p class="sm mut">One item per line. New rooms start with this list, and managers can change any room's scope after. "Place drying equipment" checks itself off from each room's drying slider.</p>
 <textarea id="sTpl" style="min-height:200px" ${isMgr?'':'disabled'}>${esc(tpl().join('\n'))}</textarea>
 <div class="row wr" style="margin-top:12px"><button class="pri" type="submit">Save setup</button><button type="button" class="lnk bad mg" id="sDel">Delete project</button><span id="sMsg" class="sm mut"></span></div>`;
 perms($('#setupForm'));
}

/* ---------- schedules ---------- */
function renderPaper(){
 const d=today(),dt=dayType(d),rq=reqFor(d),auto=!P.dayType?.[d];
 $('#pReq').innerHTML=`<div class="row" style="justify-content:space-between"><h3 style="margin:0">Required today · ${esc(fdate(d))}</h3><b class="${rq.some(q=>reqState(d,q)==='miss')?'bad':''}">${rq.filter(q=>reqState(d,q)!=='miss').length} of ${rq.length} uploaded</b></div>
 <div class="row" style="margin:8px 0"><div class="seg" role="group" aria-label="Day type"><button type="button" data-dt="work" aria-pressed="${dt==='work'}" ${canW&&isMgr?'':'disabled'}>Work day (3)</button><button type="button" data-dt="equip" aria-pressed="${dt==='equip'}" ${canW&&isMgr?'':'disabled'}>Equipment only (1)</button></div><span class="xs mut">${auto?'Set automatically: equipment-only when no crew is assigned and a room is still drying.':'Set by hand.'+(isMgr?' <button type="button" class="lnk xs" data-dt="auto">Back to automatic</button>':'')}</span></div>
 ${rq.map(q=>{const st=reqState(d,q);return`<div class="req"><span><b>${esc(q.label)}</b> <span class="chip ${RS[st][0]}">${RS[st][1]}</span></span>${st==='miss'&&canW&&(isMgr||q.label===REQF[0])?`<button type="button" class="wr" data-addf="${esc(q.label)}">Upload</button>`:st==='miss'&&canW?'<span class="xs mut">Office uploads</span>':'<span></span>'}</div>`}).join('')}
 <p class="xs mut" style="margin:8px 0 0">Optional: A Additional Workers, C-1 Equipment Validation, D Subcontract, D-1 PO, E Miscellaneous, E-1, F-1, Initial Job Setup.</p>`;
 const fl=$('#pFilt').value,ty=$('#pTypeF').value;
 const list=forms.filter(f=>(!ty||f.type===ty)&&(!fl||(fl==='pub'?f.pub:fl==='entered'?f.status==='entered':f.status!=='entered')));
 const by={};for(const f of list)(by[f.date]=by[f.date]||[]).push(f);const ds=Object.keys(by).sort().reverse();
 $('#pList').innerHTML=ds.length?ds.map(dy=>{const miss=reqFor(dy).filter(q=>reqState(dy,q)==='miss');return`<h3>${esc(fdate(dy))} ${miss.length?`<span class="chip miss">Missing: ${esc(miss.map(q=>q.short).join(', '))}</span>`:'<span class="chip pub">All required uploaded</span>'}</h3><div class="cards">`+by[dy].map(f=>{const[c,t]=fStatus(f);const pg=f.pages||[];
  return`<div class="card go" tabindex="0" data-f="${esc(f.id)}"><div class="row" style="justify-content:space-between"><b>${esc(f.type)}</b><span class="chip ${c}">${t}</span></div><div class="sm mut">${pg.length} page${pg.length===1?'':'s'} · ${who(f.by)} · ${esc(ftime(f.at))}</div>${f.note?`<div class="sm">${esc(f.note)}</div>`:''}<div class="thumbs" style="margin-top:8px">${pg.slice(0,4).map(id=>`<img alt="Page" src="/_blob/${encodeURIComponent(id)}">`).join('')}${pg.length>4?`<span class="sm mut" style="align-self:center">+${pg.length-4}</span>`:''}</div></div>`}).join('')+'</div>'}).join(''):'<div class="empty"><p class="mut">No schedules yet. Tap Upload schedule and take a photo of each page.</p></div>';
 names($('#pList'));perms($('#v-paper'));
}
$('#pReq').addEventListener('click',async e=>{const t=e.target.closest('[data-dt]');if(t&&canW&&isMgr){const v=t.dataset.dt;try{await db.doc('projects/'+pid).update({dayType:{[today()]:v==='auto'?null:v}})}catch{}return}
 const a=e.target.closest('[data-addf]');if(a)paperDlg(null,a.dataset.addf)});
function formOpts(sel){const o=t=>`<option${t===sel?' selected':''}>${esc(t)}</option>`;const extra=sel&&![...REQF,...OPTF].includes(sel)?o(sel):'';return`<optgroup label="Required every day">${REQF.map(o).join('')}</optgroup><optgroup label="Optional">${OPTF.map(o).join('')}${extra}</optgroup>`}
function paperDlg(fid,preset){
 if(canW&&!lead())return;/* work orders: crew chiefs and managers only */
 const f=fid?forms.find(x=>x.id===fid):null;if(fid&&!f)return;
 let pages=[...(f?.pages||[])],busy=0;const office=isMgr&&canW;const crewA=!isMgr;const ro=crewA&&f&&f.type!==REQF[0];
 openDlg(`<h2 style="margin:0 0 12px">${f?esc(f.type):'Upload schedule'}</h2>
 <div class="grid2"><label>Schedule${crewA?`<select id="pfT" disabled><option>${esc(ro?f.type:REQF[0])}</option></select>`:`<select id="pfT">${formOpts(f?.type||preset||REQF[0])}</select>`}</label><label>Date on the schedule<input id="pfD" type="date" value="${esc(f?.date||today())}"></label></div>
 <h3>Pages <span class="sm mut" id="pfCnt"></span></h3>
 <div class="pages" id="pfPages"></div>
 <div class="row wr" style="margin-top:10px"><label style="margin:0"><span style="display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:6px;background:var(--orgd);color:#fff;font-weight:700;cursor:pointer">Take photo of a page</span><input type="file" id="pfCam" accept="image/*" capture="environment" hidden></label>
 <label style="margin:0"><span style="display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:6px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;cursor:pointer">Add from photos or files</span><input type="file" id="pfLib" accept="image/*,application/pdf" multiple hidden></label></div>
 <div class="sm mut" id="pfMsg" style="margin-top:6px">Add the pages in order. Use the arrows to fix the order.</div>
 <label style="margin-top:12px">Note for the office (optional)<input id="pfN" value="${esc(f?.note||'')}" placeholder="Anything the office should know"></label>
 ${f&&office?`<h3>Office</h3>
 <ol class="sm" style="margin:0 0 10px;padding-left:20px"><li>Uploaded by ${who(f.by)} · ${esc(tdate(f.at))} ${esc(ftime(f.at))}</li><li>${f.status==='entered'?`Entered ${esc(tdate(f.enteredAt))} by ${who(f.enteredBy)}`:'<b>Enter it in your T&amp;M system, then mark it entered.</b>'}</li><li>${f.pub?`Published to stakeholders ${esc(tdate(f.pubAt))}`:'Publish to stakeholders (optional, after entry).'}</li></ol>
 <div class="row">${pages.length?`<a href="/_blob/${encodeURIComponent(pages[0])}" target="_blank" rel="noopener" class="sm">Open page 1</a>`:''}
 ${f.status==='entered'?`<button type="button" id="pfUnent">Undo entered</button>${f.pub?'<button type="button" id="pfUnpub">Unpublish</button>':'<button type="button" class="grn" id="pfPub">Publish to stakeholders</button>'}`:'<button type="button" class="grn" id="pfEnt">Mark entered in T&amp;M system</button>'}</div>
 <button type="button" class="lnk bad" id="pfDel" style="margin-top:12px">Delete this schedule</button>`:f?`<p class="sm mut">Status: ${fStatus(f)[1]}. The office enters it and decides whether to publish it.</p>`:''}
 ${ro?'':foot(f?'Save changes':'Send to office')}`,ro?null:async()=>{
  if(busy)throw new Error('Wait for the photos to finish uploading.');
  if(!pages.length)throw new Error('Add at least one page.');
  const data={type:crewA?REQF[0]:$('#pfT').value,date:$('#pfD').value||today(),note:$('#pfN').value.trim(),pages};data.name=schedName(data.type,data.date);data.pageNames=pages.map((_,i)=>data.name+'_p'+(i+1));
  if(f){await db.doc(`projects/${pid}/forms/${fid}`).update(data);return()=>paperDlg(fid)}
  await db.collection(`projects/${pid}/forms`).add({...data,status:'new',pub:false,by:me.id||null,at:Date.now()});
  logAct(null,null,'paper',`${data.type}: ${pages.length} page${pages.length===1?'':'s'} sent to office`);
 });
 const draw=()=>{$('#pfCnt').textContent=pages.length?`(${pages.length})`:'';$('#pfPages').innerHTML=pages.map((id,i)=>`<div class="pg"><a href="/_blob/${encodeURIComponent(id)}" target="_blank" rel="noopener"><img alt="Page ${i+1}" src="/_blob/${encodeURIComponent(id)}"></a><span class="n">${i+1}</span>${canW?`<div class="ctl"><button type="button" class="lnk" data-mv="${i}" aria-label="Move page ${i+1} earlier" ${i?'':'disabled'}>◀</button><button type="button" class="lnk bad" data-rmp="${i}" aria-label="Remove page ${i+1}">✕</button></div>`:''}</div>`).join('')||'<p class="sm mut">No pages yet.</p>';names(dF)};
 draw();
 $('#pfPages').addEventListener('click',e=>{const m=e.target.closest('[data-mv]'),r=e.target.closest('[data-rmp]');if(m){const i=+m.dataset.mv;if(i>0){[pages[i-1],pages[i]]=[pages[i],pages[i-1]];draw()}}if(r){pages.splice(+r.dataset.rmp,1);draw()}});
 const up=async inp=>{const fs=[...inp.files];inp.value='';if(!assets){$('#pfMsg').textContent='Photo upload is not available here.';return}
  for(const file of fs){busy++;$('#pfMsg').textContent=`Uploading page ${pages.length+1}…`;try{pages.push((await assets.upload(schedFile(file,crewA?REQF[0]:$('#pfT').value,$('#pfD').value,pages.length+1))).id);draw()}catch(er){$('#pfMsg').textContent='Upload failed: '+(er?.message||er)}finally{busy--}}
  if(!busy)$('#pfMsg').textContent=`${pages.length} page${pages.length===1?'':'s'} ready. Take another photo for the next page, or ${f?'save':'send to office'}.`};
 $('#pfCam').addEventListener('change',e=>up(e.target));$('#pfLib').addEventListener('change',e=>up(e.target));
 if(!f||!office)return;
 const ref=()=>db.doc(`projects/${pid}/forms/${fid}`);const err=e=>msg('Could not save: '+(e?.message||e?.code||e));
 const on=(id,fn)=>{const b=$(id);if(b)b.addEventListener('click',async()=>{try{await fn();paperDlg(fid)}catch(er){err(er)}})};
 on('#pfEnt',async()=>{await ref().update({status:'entered',enteredBy:me.id||null,enteredAt:Date.now()});logAct(null,null,'paper',`${f.type} (${fdate(f.date)}) entered in T&M system`)});
 on('#pfUnent',()=>ref().update({status:'new',pub:false}));
 on('#pfPub',async()=>{await ref().update({pub:true,pubAt:Date.now(),pubBy:me.id||null});logAct(null,null,'share',`${f.type} (${fdate(f.date)}) published to stakeholders`)});
 on('#pfUnpub',()=>ref().update({pub:false}));
 const del=$('#pfDel');if(del)del.addEventListener('click',async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}try{await ref().delete();dlg.close()}catch(er){err(er)}});
}

/* ---------- export (managers only: lives on the Setup tab) ---------- */
let dlNs;const dlReady=(async()=>{try{dlNs=await platformUse('downloads')}catch{dlNs=null}return dlNs})();
const fileSafe=t=>String(t||'Project').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Project';
const csvCell=v=>{let t=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
function exportRows(){const zl=sortBy(zones),out=[['Zone','Floor','Room','Sq ft','Scope done %','Drying stage','Drying started','Room %','Planned start','Planned finish','Floor affected %','Walls affected %','Ceiling affected %']];
 const dl=Object.fromEntries(DRY);
 for(const z of zl)for(const r of zRooms(z.id)){const a=(typeof roomAff==='function')?roomAff(r):null;const ds=dryStage(r);
  out.push([z.name,z.floor||'',r.name,r.sqft||'',scopePct(r),dl[ds]||'Not started',dryStart(r)||'',rPct(r),okDate(r.gStart)?r.gStart:'',okDate(r.gEnd)?r.gEnd:'',a?a.floor:'',a?a.walls:'',a?a.ceil:''])}
 return out}
async function doExport(kind){const m=$('#expMsg');if(!isMgr||!P){return}await dlReady;if(!dlNs){m.textContent='Saving files is not available in this view. Open the app in a browser on a computer to export.';return}
 const base=`Field Tracker - ${fileSafe(P.name)} - ${today()}`;let filename,data;
 if(kind==='json'){filename=base+'.json';data=JSON.stringify({app:'Field Tracker',format:1,build:BUILD,exportedAt:new Date().toISOString(),exportedBy:me?.name||'',projectId:pid,project:P,zones,rooms,schedules:forms,signins,activity:acts,documents:docs,narratives:narrs,reports,maps,equipment:equipEv,readingPoints:points,readings:reads},null,1)}
 else{filename=base+' - rooms.csv';data='\ufeff'+exportRows().map(r=>r.map(csvCell).join(',')).join('\r\n')}
 m.textContent='Preparing…';
 try{await dlNs.save({filename,data});m.textContent='Saved '+filename}
 catch(e){const c=e?.code;m.textContent=c==='declined'?'Export cancelled.':c==='rate_limited'?'A save is already waiting for you. Finish that one, then try again.':c==='host_unavailable'?'This app can\u2019t save files here. Open Field Tracker in a browser on a computer to export.':'Could not export: '+(e?.message||c||'unknown error')}}
document.addEventListener('click',e=>{const t=e.target.closest?.('#expJson,#expCsv');if(t)doExport(t.id==='expJson'?'json':'csv')});
