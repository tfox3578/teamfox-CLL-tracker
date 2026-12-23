/* ---------- dialogs ---------- */
const dlg=$('#dlg'),dF=$('#dlgForm');let dSave=null;
function openDlg(html,save,lv=null){live=lv;dF.innerHTML=html;dSave=save;if(!dlg.open)dlg.showModal();dF.scrollTop=0;dlg.scrollTop=0;perms(dF)}
dF.addEventListener('submit',async ev=>{ev.preventDefault();const b=ev.submitter;if(b?.value==='cancel'||!dSave){dlg.close();return}if(b)b.disabled=true;try{const next=await dSave();if(typeof next!=='function')dlg.close();else next()}catch(e){const m=dF.querySelector('.err');if(m)m.textContent='Could not save: '+(e?.message||e?.code||e)}finally{if(b)b.disabled=false}});
dlg.addEventListener('close',()=>{live=null});
const foot=(save='Save')=>`<div class="foot"><span class="err bad sm" style="margin-right:auto;align-self:center"></span><button value="cancel" formnovalidate>${save?'Cancel':'Close'}</button>${save?`<button class="pri" value="save">${save}</button>`:''}</div>`;
const msg=t=>{const m=dF.querySelector('.err');if(m)m.textContent=t};

async function logAct(z,r,kind,text,extra={}){try{await db.collection(`projects/${pid}/activity`).add({date:today(),at:Date.now(),by:me.id||null,zoneId:z?.id||null,zone:z?.name||'',roomId:r?.id||null,room:r?.name||'',kind,text,...extra})}catch{}}
const zOf=id=>zones.find(z=>z.id===id),rOf=id=>rooms.find(r=>r.id===id);
const recent=(f,n=6)=>acts.filter(f).slice(0,n).map(a=>`<div class="upd"><span class="mut">${esc(sdate(a.date))} ${esc(ftime(a.at))} · ${who(a.by)}:</span> ${esc(a.text)}</div>`).join('')||'<p class="sm mut">No updates yet.</p>';

/* zone */
function zoneDlg(zid){
 const z=zOf(zid);if(!z)return;
 openDlg(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(z.name)}</h2><button type="button" class="lnk mg" id="zdEdit">Rename / details</button></div><div class="sm mut">${esc(z.floor||'')}</div>
 <div class="pctbox"><div class="row" style="justify-content:space-between"><span class="big" id="zdPct"></span><span class="sm" id="zdSub"></span></div><div id="zdBar"></div><div class="sm mut" id="zdLeft"></div></div>
 <h3>Crew on site today</h3><div id="zdCrew" class="row"></div><div class="sm mut" style="margin-top:4px">Filled in from the crew assigned to each room.</div>
 <div id="zdDryX"></div>
 <div class="row" style="justify-content:space-between"><h3>Rooms</h3><button type="button" class="mg" id="zdAddR">Add rooms</button></div>
 <div class="rlist" id="zdRooms"></div>
 ${isMgr&&canW?`<h3>Zone update for today</h3><div class="row wr"><textarea id="zdNote" placeholder="Anything about the whole zone: access, crew, delays" style="flex:1 1 260px;width:auto;min-height:60px"></textarea><button type="button" id="zdSaveNote">Add update</button></div>`:''}
 <div id="zdNotes"></div><div id="zdPh"></div>${foot('')}`,null,()=>{
  const z=zOf(zid);if(!z){dlg.close();return}const rs=zRooms(zid),p=avg(rs);
  $('#zdPct').textContent=p+'%';$('#zdSub').textContent=rs.length?rs.filter(roomDone).length+' of '+rs.length+' rooms complete'+(rs.some(r=>dryStage(r)==='drying')?` · ${rs.filter(r=>dryStage(r)==='drying').length} drying`:''):'No rooms yet';$('#zdBar').innerHTML=bar(p);const t=tally(rs);$('#zdLeft').textContent=t.n?`${t.d} of ${t.n} tasks done · ${t.left} left across all rooms`:'';
  $('#zdRooms').innerHTML=rs.map(r=>{const rp=rPct(r);return`<button type="button" data-r="${esc(r.id)}"><span>${esc(r.name)} ${stChip(r)}${r.issue?' <span class="bad sm">issue</span>':''}</span>${bar(rp)}<span class="sm">${rp}%</span></button>`}).join('')||'<p class="sm mut">No rooms yet. A manager can add them.</p>';
  $('#zdNotes').innerHTML=recent(a=>a.zoneId===zid&&!a.roomId&&a.kind==='note');names($('#zdNotes'));$('#zdPh').innerHTML=zonePhotosHTML(z);
  if(typeof dryZoneRender==='function')dryZoneRender(zid);
  const cr=crewOf(today(),zid);$('#zdCrew').innerHTML=cr.map(c=>`<span class="chip" style="font-size:14px;padding:4px 10px">${c.uid?who(c.uid):esc(c.name)}${c.rooms.length?` <span class="mut">· ${esc(c.rooms.join(', '))}</span>`:''}</span>`).join('')||'<span class="sm mut">No crew assigned to rooms in this zone today.</span>';names($('#zdCrew'));
 });
 if(typeof dryZoneRender==='function')dryZoneRender(zid);
 live();
 if(typeof dryZoneBind==='function')dryZoneBind(zid);
 $('#zdRooms').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)roomDlg(b.dataset.r,true)});
 $('#zdAddR').addEventListener('click',()=>addRoomsDlg(zid));
 $('#zdEdit').addEventListener('click',()=>zoneEdit(zid));
 $('#zdSaveNote')?.addEventListener('click',async()=>{if(!isMgr)return;const n=$('#zdNote').value.trim();if(!n)return;await logAct(zOf(zid),null,'note',n);$('#zdNote').value=''});
}
function zoneEdit(zid){
 const z=zOf(zid);
 openDlg(`<h2 style="margin:0 0 12px">Zone details</h2><div class="grid2"><label>Name<input id="zeN" required value="${esc(z.name)}"></label><label>Floor / area<input id="zeF" value="${esc(z.floor)}"></label><label>Sort order<input id="zeO" type="number" value="${esc(z.order||0)}"></label></div>
 <button type="button" class="lnk bad" id="zeDel" style="margin-top:12px">Delete zone and its rooms</button>${foot()}`,async()=>{await db.doc(`projects/${pid}/zones/${zid}`).update({name:$('#zeN').value.trim(),floor:$('#zeF').value.trim(),order:num($('#zeO').value)});return()=>zoneDlg(zid)});
 $('#zeDel').addEventListener('click',async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete this zone and all its rooms';return}
  try{for(const r of zRooms(zid))await db.doc(`projects/${pid}/rooms/${r.id}`).delete();await db.doc(`projects/${pid}/zones/${zid}`).delete();dlg.close()}catch(er){msg(er.message||er.code)}});
}
function addZonesDlg(){
 openDlg(`<h2 style="margin:0 0 12px">Add zones</h2><label>Zone names, one per line. Add a floor or area after a comma if you like.<textarea id="azL" style="min-height:200px" placeholder="Zone A, 1st floor&#10;Zone B, 1st floor&#10;Zone C, 2nd floor"></textarea></label><p class="sm mut">Then open each zone to add its rooms.</p>${foot('Add zones')}`,async()=>{
  const lines=$('#azL').value.split('\n').map(s=>s.trim()).filter(Boolean);let o=zones.reduce((m,z)=>Math.max(m,num(z.order)),0);
  for(const l of lines){const[n,...f]=l.split(',');await db.collection(`projects/${pid}/zones`).add({name:n.trim(),floor:f.join(',').trim(),order:++o,created:Date.now()})}
 });
}
function addRoomsDlg(zid){
 const z=zOf(zid);
 openDlg(`<h2 style="margin:0 0 4px">Add rooms to ${esc(z.name)}</h2><label>Room names, one per line. Add sq ft after a comma if you like.<textarea id="arL" style="min-height:180px" placeholder="Lobby, 1200&#10;Clerk's office, 600&#10;Hallway 101"></textarea></label>
 <label style="margin-top:12px">Starting scope for these rooms, one item per line (you can change each room after)<textarea id="arS" style="min-height:160px">${esc(tpl().join('\n'))}</textarea></label>${foot('Add rooms')}`,async()=>{
  const lines=$('#arL').value.split('\n').map(s=>s.trim()).filter(Boolean);const sc=$('#arS').value.split('\n').map(s=>s.trim()).filter(Boolean);
  let o=zRooms(zid).reduce((m,r)=>Math.max(m,num(r.order)),0);
  for(const l of lines){const[n,...f]=l.split(',');const it={};sc.forEach((t,i)=>it[nid()+i]={text:t,o:i,by:me.id||null,at:Date.now()});
   await db.collection(`projects/${pid}/rooms`).add({zoneId:zid,name:n.trim(),sqft:num(f.join('')),order:++o,items:it,pctMode:'auto',pct:0,photos:[],created:Date.now()})}
  return()=>zoneDlg(zid);
 });
}

/* room */
function roomDlg(rid,fromZone){
 const r=rOf(rid);if(!r)return;curRoomId=rid;const z=zOf(r.zoneId);
 const itemRow=i=>{if(i.auto){const st=dryStage(r);return`<div class="item${i.done?' dn':''}"><input type="checkbox" id="ck${esc(i.id)}" disabled ${i.done?'checked':''}><div><label for="ck${esc(i.id)}">${esc(i.text)}</label><div class="meta" style="color:var(--blu)">${i.done?'Checked when drying was set':'Checks itself off when drying is set'}</div></div><span>${camBtn({kind:'scope',rid:r.id,iid:i.id},i.text)}</span></div>`}const canDel=lead()||(i.crew&&i.by&&i.by===me.id);return`<div class="item${i.done?' dn':''}"><input type="checkbox" id="ck${esc(i.id)}" data-i="${esc(i.id)}" ${i.done?'checked':''} ${canW?'':'disabled'}><div><label for="ck${esc(i.id)}">${esc(i.text)}</label>${i.done?`<div class="meta">Done ${esc(sdate(i.dAt))} by ${who(i.dBy)}</div>`:i.map?'<div class="meta">From the map</div>':i.crew?`<div class="meta">Added by ${who(i.by)}</div>`:''}</div><span class="row" style="gap:6px;flex-wrap:nowrap;align-items:center">${camBtn({kind:'scope',rid:r.id,iid:i.id},i.text)}${canDel&&canW?`<button type="button" class="lnk sm" data-del="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">Remove</button>`:''}</span></div>`};
 openDlg(`${fromZone?`<button type="button" class="lnk" id="rdBack">‹ ${esc(z?.name||'Zone')}</button>`:''}
 <div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(r.name)}</h2><button type="button" class="lnk mg" id="rdEdit">Rename / details</button></div><div class="sm mut">${esc(z?.name||'')}${r.sqft?' · '+num(r.sqft).toLocaleString()+' sq ft':''}</div>
 <div class="pctbox"><div class="row" style="justify-content:space-between"><span class="big" id="rdPct"></span><label class="row" style="color:var(--ink);font-size:15px"><input type="checkbox" id="rdAuto" ${canW&&isMgr?'':'disabled'}> Auto from checklist</label></div>
 <input type="range" id="rdSl" min="0" max="100" step="5" aria-label="Scope percent complete" ${canW&&isMgr?'':'disabled'}><div class="sm mut" id="rdPctNote"></div></div>
 <div id="rdAsk" class="note" hidden><b>You're not assigned to this room today.</b> Add yourself?<div class="row" style="margin-top:8px"><button type="button" class="pri" id="rdAskYes">Add me and continue</button><button type="button" id="rdAskNo">Continue without adding</button></div></div>
 <div class="rtabs" role="tablist" aria-label="Room sections">${[['scope','Scope'],['dry','Drying'],['photos','Photos'],['notes','Notes']].map(([k,l])=>`<button type="button" role="tab" data-rtab="${k}" aria-selected="${roomTab===k}">${l}<span class="rtc" data-rtc="${k}"></span></button>`).join('')}</div>
 <div class="rgrid rtabbed" id="rdBody" data-tab="${roomTab}"><div>
 <div class="rsec" data-rsec="scope"><h3>Scope</h3><div id="rdScope"></div>
 <div class="row ld" style="margin-top:8px"><input id="rdNewS" placeholder="Add a scope item" style="flex:1 1 220px;width:auto"><button type="button" id="rdAddS">Add to scope</button></div>
 </div><div class="rsec" data-rsec="dry"><div id="rdMap"></div></div>
 <div class="rsec" data-rsec="scope"><h3>Added by crew</h3><div id="rdCrew"></div>
 <div class="row wr" style="margin-top:8px"><input id="rdNewC" placeholder="Extra work done or found" style="flex:1 1 220px;width:auto"><button type="button" id="rdAddC">Add</button></div>
 </div></div><div>
 <div class="rsec" data-rsec="dry"><h3>Drying <span id="rdStat"></span></h3>
 <div class="dry" role="radiogroup" aria-label="Drying status" id="rdDryS">${DRY.map(([k,t])=>`<label data-k="${k}"><input type="radio" name="rdDry" value="${k}" ${canW?'':'disabled'}><span class="k"></span><span>${t}</span></label>`).join('')}</div>
 <div class="sm mut" id="rdDryMeta"></div>
 <button type="button" class="lnk sm wr" id="rdDryClr">Clear drying status</button>
 </div><div class="rsec" data-rsec="notes"><h3>Crew in this room today</h3><div id="rdCrew2" class="row"></div>
 <div class="row wr" style="margin-top:8px"><input id="rdCrewN" placeholder="Name" style="flex:1 1 160px;width:auto"><button type="button" id="rdCrewAdd">Add</button><button type="button" id="rdCrewMe">Add me</button></div>
 <div id="rdCrewSug" class="row wr" style="margin-top:6px"></div>
 <h3>Room update for today</h3><div class="row wr"><textarea id="rdNote" placeholder="What was done, what was found" style="flex:1 1 260px;width:auto;min-height:60px"></textarea><button type="button" id="rdSaveNote">Add update</button></div>
 <div id="rdNotes"></div>
 <h3>Open issue</h3><div class="row"><input id="rdIssue" style="flex:1 1 260px;width:auto" placeholder="None" ${canW?'':'disabled'}><button type="button" class="wr" id="rdSaveIss">Save issue</button><span id="rdIssCam"></span></div>
 </div><div class="rsec" data-rsec="photos"><div class="row" style="justify-content:space-between;align-items:center"><h3>Photos</h3><span id="rdCam"></span></div><p class="xs mut" style="margin:0 0 6px">Optional. Use the camera buttons on scope items, the open issue and reading points too. Take a photo or pick from the camera roll.</p><div id="rdThumbs" data-phroom="${esc(rid)}"></div></div>
 </div></div>
 <div class="rsec rtail" data-rsec="dry"><div id="rdDryX"></div></div>
 ${foot('')}`,null,()=>{
  const r=rOf(rid);if(!r){dlg.close();return}{const c=(k,n)=>{const e=document.querySelector(`[data-rtc="${k}"]`);if(e)e.textContent=n?' '+n:''};c('scope',items(r).length);c('photos',photoDocs.filter(q=>q.roomId===r.id).length+(r.photos||[]).length)}const it=items(r),ap=autoPct(r),p=rPct(r),man=r.pctMode==='manual';{const mb=$('#rdMap');if(mb&&!mb.contains(document.activeElement))mb.innerHTML=roomMapHTML(r)}
  $('#rdPct').textContent=p+'%';$('#rdAuto').checked=!man;
  if(document.activeElement!==$('#rdSl'))$('#rdSl').value=scopePct(r);
  $('#rdPctNote').textContent=man?`Scope set by hand to ${scopePct(r)}%. The checklist says ${ap}%. All Dry adds the last 20%. Tick "Auto from checklist" to go back.`:`Scope ${scopePct(r)}% (${it.filter(i=>i.done).length} of ${it.length} items) counts for 80%. All Dry adds the last 20%${dryStage(r)==='alldry'?' (done)':''}. Drag the slider to set scope by hand.`;
  const sc=it.filter(i=>!i.crew),cr=it.filter(i=>i.crew);
  $('#rdScope').innerHTML=sc.map(itemRow).join('')||'<p class="sm mut">No scope set for this room yet.</p>';
  $('#rdCrew').innerHTML=cr.map(itemRow).join('')||'<p class="sm mut">Nothing added by the crew.</p>';
  if(document.activeElement!==$('#rdIssue'))$('#rdIssue').value=r.issue||'';
  {const th=$('#rdThumbs');if(th&&!th.contains(document.activeElement))th.innerHTML=roomPhotosHTML(r)}$('#rdCam').innerHTML=camBtn({kind:'room',rid:r.id},r.name);$('#rdIssCam').innerHTML=camBtn({kind:'issue',rid:r.id},'open issue');
  $('#rdNotes').innerHTML=recent(a=>a.roomId===rid&&(a.kind==='note'||a.kind==='issue'));
  $('#rdStat').innerHTML=stChip(r);
  const ds=dryStage(r),di=DRY.findIndex(x=>x[0]===ds);{const skip=ds==='alldry'&&!r.dryStart&&r.dry!==undefined;dF.querySelector('#rdDryS').style.setProperty('--f',di>0&&!skip?di/(DRY.length-1):0)}
  for(const l of dF.querySelectorAll('#rdDryS label')){const i=DRY.findIndex(x=>x[0]===l.dataset.k);l.classList.toggle('on',i===di);l.classList.toggle('past',di>=0&&i<di&&!(ds==='alldry'&&!r.dryStart&&r.dry!==undefined));l.querySelector('input').checked=i===di}
  $('#rdDryMeta').innerHTML=ds?`${esc(DRY[di][1])}${r.dryAt?' since '+esc(sdate(r.dryAt)):''}${r.dryBy?' · '+who(r.dryBy):''}${ds==='drying'?' · day '+dryDay(r):''}${r.dry===undefined?' (from the checked scope item)':''}`:'Not set. Tap Drying when equipment goes in, or All Dry if no equipment is needed. With the scope done, All Dry makes the room Complete.';
  $('#rdDryClr').hidden=!ds||!canW;
  const rc=roomCrew(today(),rid),have=new Set(rc.map(ckey));
  $('#rdCrew2').innerHTML=rc.map(c=>`<span class="chip" style="font-size:14px;padding:4px 4px 4px 10px">${c.uid?who(c.uid):esc(c.name)}${canW?`<button type="button" class="lnk" data-rm="${esc(c.k)}" aria-label="Remove" style="min-height:24px;padding:0 6px">✕</button>`:''}</span>`).join('')||'<span class="sm mut">No crew assigned yet today.</span>';
  const site=crewOf(today(),null),onSite=new Set(site.map(ckey));const sug=site.filter(c=>!have.has(ckey(c)));const team=lead()?Object.keys(ppl.roles).filter(u=>ppl.roles[u]&&!have.has('u:'+u)&&!onSite.has('u:'+u)):[];
  $('#rdCrewSug').innerHTML=sug.length?'<span class="sm mut">On site today, tap to add:</span>'+sug.map(c=>`<button type="button" class="lnk" data-sug="${esc(c.uid?'u:'+c.uid:'n:'+c.name)}">+ ${c.uid?who(c.uid):esc(c.name)}</button>`).join(''):'';if(team.length)$('#rdCrewSug').innerHTML+=`<span class="sm mut">From your People list:</span>`+team.map(u=>`<button type="button" class="lnk" data-sug="u:${esc(u)}">+ ${who(u)}</button>`).join('');
  names(dF);if(typeof dryRoomRender==='function')dryRoomRender(rid);
 });
 if(typeof dryOpen!=='undefined')dryOpen[rid]={date:today(),taken:dryOpen[rid]?.taken};
 live();
 const ref=()=>db.doc(`projects/${pid}/rooms/${rid}`);
 const err=e=>msg('Could not save: '+(e?.message||e?.code||e));
 if(fromZone)$('#rdBack').addEventListener('click',()=>zoneDlg(r.zoneId));
 $('#rdEdit').addEventListener('click',()=>roomEdit(rid));
 const onItems=async e=>{
  const cb=e.target.closest('input[data-i]');const del=e.target.closest('[data-del]');
  if(cb&&e.type==='change'){const id=cb.dataset.i,done=cb.checked;guard(async()=>{const rr=rOf(rid),i=(rr.items||{})[id];if(!i)return;
   try{await ref().update({items:{[id]:{done,dBy:done?me.id||null:null,dAt:done?today():null}}});logAct(zOf(rr.zoneId),rr,done?'done':'undone',(done?'Done: ':'Unchecked: ')+i.text,{item:i.text})}catch(er){cb.checked=!done;err(er)}})}
  if(del&&e.type==='click'){const id=del.dataset.del;if(!del.dataset.sure){del.dataset.sure=1;del.textContent='Tap to confirm';return}const rr=rOf(rid),i=(rr.items||{})[id];
   try{await ref().update({items:{[id]:{del:true}}});logAct(zOf(rr.zoneId),rr,'removed','Removed: '+(i?.text||''))}catch(er){err(er)}}};
 for(const box of ['#rdScope','#rdCrew']){$(box).addEventListener('change',onItems);$(box).addEventListener('click',onItems)}
 const addItem=async(crew,inp)=>{const t=$(inp).value.trim();if(!t)return;const rr=rOf(rid);const o=items(rr).reduce((m,i)=>Math.max(m,num(i.o)),0)+1;
  try{await ref().update({items:{[nid()]:{text:t,o,crew,by:me.id||null,at:Date.now()}}});$(inp).value='';logAct(zOf(rr.zoneId),rr,crew?'added':'scope',(crew?'Crew added: ':'Scope added: ')+t,{item:t})}catch(er){err(er)}};
 $('#rdAddS').addEventListener('click',()=>addItem(false,'#rdNewS'));$('#rdAddC').addEventListener('click',()=>guard(()=>addItem(true,'#rdNewC')));
 for(const[i,c]of[['#rdNewS',false],['#rdNewC',true]])$(i).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();c?guard(()=>addItem(c,i)):addItem(c,i)}});
 $('#rdSl').addEventListener('input',e=>{const rr=rOf(rid);$('#rdPct').textContent=Math.round(num(e.target.value)*0.8+(rr&&dryStage(rr)==='alldry'?20:0))+'%'});
 $('#rdSl').addEventListener('change',e=>{const v=num(e.target.value);e.target.blur();guard(async()=>{const rr=rOf(rid);try{await ref().update({pctMode:'manual',pct:v});logAct(zOf(rr.zoneId),rr,'pct',`Progress set to ${v}%`)}catch(er){err(er)}})});
 $('#rdAuto').addEventListener('change',e=>{const on=e.target.checked;guard(async()=>{const rr=rOf(rid);try{if(on){await ref().update({pctMode:'auto'});logAct(zOf(rr.zoneId),rr,'pct',`Progress back to auto (${autoPct(rr)}%)`)}else await ref().update({pctMode:'manual',pct:autoPct(rr)})}catch(er){err(er)}})});
 const crewAdd=async(entry,label)=>{const d=today(),id=`${d}_${rid}`,rr=rOf(rid),k=nid();if(roomCrew(d,rid).some(c=>ckey(c)===ckey(entry)))return;
  const e={...entry,at:Date.now(),by:me.id||null};
  try{if(signins.some(x=>x.id===id))await db.doc(`projects/${pid}/signins/${id}`).update({crew:{[k]:e}});
   else await db.doc(`projects/${pid}/signins/${id}`).set({date:d,zoneId:rr.zoneId,roomId:rid,crew:{[k]:e}});
   logAct(zOf(rr.zoneId),rr,'crew','Crew assigned: '+label)}catch(er){err(er)}};
 let okRoom=false,pend=null;
 const assigned=()=>!me.id||roomCrew(today(),rid).some(c=>c.uid===me.id);
 const guard=fn=>{if(lead()||okRoom||assigned())return fn();pend=fn;$('#rdAsk').hidden=false;$('#rdAsk').scrollIntoView({block:'nearest'})};
 $('#rdAskYes').addEventListener('click',async()=>{okRoom=true;$('#rdAsk').hidden=true;let nm='';try{nm=(await user.profiles([me.id]))[me.id]?.name||''}catch{}await crewAdd({uid:me.id},nm||'me');const f=pend;pend=null;if(f)f()});
 $('#rdAskNo').addEventListener('click',()=>{okRoom=true;$('#rdAsk').hidden=true;const f=pend;pend=null;if(f)f()});
 if(typeof dryRoomBind==='function')dryRoomBind(rid,guard);
 $('#rdDryS').addEventListener('change',e=>{const k=e.target.value;guard(async()=>{const rr=rOf(rid);const upd={dry:k,dryAt:today(),dryBy:me.id||null};if(k==='drying'&&!rr.dryStart)upd.dryStart=today();
  try{await ref().update(upd);logAct(zOf(rr.zoneId),rr,'dry','Drying: '+DRY.find(x=>x[0]===k)[1])}catch(er){err(er)}})});
 $('#rdDryClr').addEventListener('click',()=>guard(async()=>{const rr=rOf(rid);try{await ref().update({dry:null,dryAt:null,dryBy:null,dryStart:null});logAct(zOf(rr.zoneId),rr,'dry','Drying status cleared')}catch(er){err(er)}}));
 $('#rdCrewAdd').addEventListener('click',()=>{const n=$('#rdCrewN').value.trim();if(!n)return;$('#rdCrewN').value='';crewAdd({name:n},n)});
 $('#rdCrewN').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#rdCrewAdd').click()}});
 $('#rdCrewMe').addEventListener('click',async()=>{let nm='';try{nm=(await user.profiles([me.id]))[me.id]?.name||''}catch{}crewAdd({uid:me.id},nm||'me')});
 $('#rdCrewSug').addEventListener('click',async e=>{const b=e.target.closest('[data-sug]');if(!b)return;const v=b.dataset.sug;if(v.startsWith('u:')){const u=v.slice(2);let nm='';try{nm=(await user.profiles([u]))[u]?.name||''}catch{}crewAdd({uid:u},nm||'crew member')}else crewAdd({name:v.slice(2)},v.slice(2))});
 $('#rdCrew2').addEventListener('click',async e=>{const b=e.target.closest('[data-rm]');if(!b)return;try{await db.doc(`projects/${pid}/signins/${today()}_${rid}`).update({crew:{[b.dataset.rm]:{del:true}}})}catch(er){err(er)}});
 $('#rdSaveNote').addEventListener('click',()=>guard(async()=>{const n=$('#rdNote').value.trim();if(!n)return;const rr=rOf(rid);await logAct(zOf(rr.zoneId),rr,'note',n);$('#rdNote').value=''}));
 $('#rdSaveIss').addEventListener('click',()=>guard(async()=>{const v=$('#rdIssue').value.trim(),rr=rOf(rid);try{await ref().update({issue:v});logAct(zOf(rr.zoneId),rr,'issue',v?'Issue: '+v:'Issue cleared');$('#rdIssue').blur()}catch(er){err(er)}}));
}
function roomEdit(rid){
 const r=rOf(rid);
 openDlg(`<h2 style="margin:0 0 12px">Room details</h2><div class="grid2"><label>Name<input id="reN" required value="${esc(r.name)}"></label><label>Zone<select id="reZ">${sortBy(zones).map(z=>`<option value="${esc(z.id)}"${z.id===r.zoneId?' selected':''}>${esc(z.name)}</option>`).join('')}</select></label><label>Sq ft<input id="reS" type="number" min="0" value="${esc(r.sqft||'')}"></label><label>Sort order<input id="reO" type="number" value="${esc(r.order||0)}"></label></div>
 <button type="button" class="lnk bad" id="reDel" style="margin-top:12px">Delete room</button>${foot()}`,async()=>{await db.doc(`projects/${pid}/rooms/${rid}`).update({name:$('#reN').value.trim(),zoneId:$('#reZ').value,sqft:num($('#reS').value),order:num($('#reO').value)});return()=>roomDlg(rid,true)});
 $('#reDel').addEventListener('click',async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete this room and its checklist';return}try{const zid=r.zoneId;await db.doc(`projects/${pid}/rooms/${rid}`).delete();zoneDlg(zid)}catch(er){msg(er.message||er.code)}});
}
function newProjDlg(){const src=projects.filter(p=>p.id);
 openDlg(`<h2 style="margin:0 0 12px">New project</h2><div class="grid2"><label>Project name<input id="nName" required></label><label>Customer<input id="nCust"></label><label>Job #<input id="nJob"></label><label>Start date<input id="nStart" type="date" value="${today()}"></label></div>
 ${src.length?`<div class="panel" style="margin:12px 0 0"><label>Copy setup from<select id="nCopy"><option value="">Start blank</option>${src.map(p=>`<option value="${esc(p.id)}">${esc(p.name||'Untitled')}${p.customer?' · '+esc(p.customer):''}${p.closed?' (closed)':''}</option>`).join('')}</select></label>
  <div id="nCopyOpts" hidden style="margin-top:8px"><label class="row" style="gap:8px;font-weight:500"><input type="checkbox" id="nCZ" checked style="width:22px;height:22px;margin:0">Zones and rooms, with each room's scope list (all unchecked) and sq ft</label>
  <label class="row" style="gap:8px;font-weight:500"><input type="checkbox" id="nCT" checked style="width:22px;height:22px;margin:0">PC and PM contacts</label>
  <label class="row" style="gap:8px;font-weight:500"><input type="checkbox" id="nCS" checked style="width:22px;height:22px;margin:0">Settings: estimated days and flag thresholds</label>
  <p class="xs mut" style="margin:4px 0 0">Progress, drying, crew, photos, schedules, dates, budget and notes are never copied.</p></div></div>`:''}
 <label style="margin-top:12px">Default room scope, one item per line (new rooms start with this; change it any time in Setup)<textarea id="nTpl" style="min-height:180px">${esc(DEFSCOPE.join('\n'))}</textarea></label>${foot('Create project')}`,async()=>{
  const scopeTpl=$('#nTpl').value.split('\n').map(s=>s.trim()).filter(Boolean).map(t=>({id:nid(),text:t}));
  const cp=$('#nCopy')?.value||'';const S=cp?projects.find(p=>p.id===cp):null;const doc={name:$('#nName').value.trim(),customer:$('#nCust').value.trim(),job:$('#nJob').value.trim(),start:$('#nStart').value,scopeTpl,created:Date.now(),by:me.id||null};
  if(S&&$('#nCT').checked)for(const k of['pcName','pcPhone','pcEmail','pmName','pmPhone','pmEmail'])if(S[k])doc[k]=S[k];
  if(S&&$('#nCS').checked)for(const k of['estDays','staleDays','dryDays','eqOn','rdOn','eqTypes','skShowEq','skShowRd','skDetail','mapTasks'])if(S[k]!=null)doc[k]=S[k];
  if(S)doc.copiedFrom=S.id;
  const ref=await db.collection('projects').add(doc);
  if(S&&$('#nCZ').checked){msg('Copying zones and rooms…');
   const zs=(await db.collection(`projects/${S.id}/zones`).get()).docs.map(d=>({id:d.id,...d.data()}));
   const rs=(await db.collection(`projects/${S.id}/rooms`).get()).docs.map(d=>({id:d.id,...d.data()}));
   for(const z of zs.sort((a,b)=>num(a.order)-num(b.order))){const nz=await db.collection(`projects/${ref.id}/zones`).add({name:z.name||'',floor:z.floor||'',order:num(z.order),created:Date.now()});
    for(const r of rs.filter(r=>r.zoneId===z.id).sort((a,b)=>num(a.order)-num(b.order))){const it={};
     Object.values(r.items||{}).filter(x=>x&&x.text&&!x.del&&!x.crew).sort((a,b)=>num(a.o)-num(b.o)).forEach((x,i)=>it[nid()+i]={text:x.text,o:i,by:me.id||null,at:Date.now()});
     await db.collection(`projects/${ref.id}/rooms`).add({zoneId:nz.id,name:r.name||'',sqft:num(r.sqft),order:num(r.order),items:it,pctMode:'auto',pct:0,photos:[],created:Date.now()})}}}
  tab='zones';location.hash='p-'+ref.id;
 });
 const sel=$('#nCopy');if(sel)sel.addEventListener('change',()=>{const S=projects.find(p=>p.id===sel.value);$('#nCopyOpts').hidden=!S;if(S&&Array.isArray(S.scopeTpl)&&S.scopeTpl.length)$('#nTpl').value=S.scopeTpl.map(x=>x.text||x).join('\n')});
}
