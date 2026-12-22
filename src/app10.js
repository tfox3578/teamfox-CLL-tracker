/* ---------- people and roles: one company-wide list (config/people), managers only can change it ---------- */
let ppl={roles:{},jobs:{}},pplErr='',asRole='',pplHits=[];
const ROLES=[['crew','Crew'],['chief','Crew chief'],['mgr','Manager']];
const pickOf=(uid,job)=>(job?ppl.jobs?.[job]?.[uid]:ppl.roles?.[uid])||'';
/* what this person is on the open job. Manager also needs edit access to the app; without it they get the crew chief tools. */
function roleNow(){if(asRole&&canEditApp)return asRole;const k=(pid&&pickOf(me.id,pid))||pickOf(me.id)||(canEditApp?'mgr':'crew');return k==='mgr'&&!canEditApp?'chief':k}
function applyRole(){const k=canW?roleNow():'view';const was=isMgr+'|'+isChief;isMgr=k==='mgr';isChief=k==='chief';document.body.classList.toggle('simple',simple());document.body.classList.toggle('cvprev',!!asRole);
 const b=$('#cvPrev');if(b){b.hidden=!asRole;if(asRole)b.querySelector('b').textContent=(asRole==='chief'?'Crew chief':'Crew')+' view.'}
 if(was!==isMgr+'|'+isChief){if(P){show(tab);renderAll()}else{perms();renderHome()}}}
async function pplSave(uid,role,job){if(!canEditApp)return;const patch=job?{jobs:{[job]:{[uid]:role||null}}}:{roles:{[uid]:role||null}};
 try{const has=pplLoaded;if(has)await db.doc('config/people').update(patch);else await db.doc('config/people').set({roles:{},jobs:{},...patch});pplErr='Saved.'}catch(e){pplErr='Could not save: '+(e?.message||e?.code||e)}renderPeople(true)}
let pplLoaded=false;
function pplSub(){try{db.collection('config').onSnapshot(s=>{const d=s.docs.find(x=>x.id==='people');pplLoaded=!!d;const v=d?d.data():{};ppl={roles:v.roles||{},jobs:v.jobs||{}};applyRole();if(P&&tab==='setup')renderPeople()},()=>{})}catch{}}
/* people we already know about: on the list, plus anyone who has worked in this job */
function pplIds(){const s=new Set(Object.keys(ppl.roles).filter(k=>ppl.roles[k]));for(const m of Object.keys(ppl.jobs[pid]||{}))if(ppl.jobs[pid][m])s.add(m);for(const a of acts)if(a.by)s.add(a.by);for(const x of signins)for(const c of Object.values(x.crew||{}))if(c?.uid&&!c.del)s.add(c.uid);s.delete(me.id);return[...s]}
async function renderPeople(force){const el=$('#pplSetup');if(!el)return;if(!isMgr||!P){el.innerHTML='';return}if(!force&&el.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
 const q=$('#pplFind')?.value||'';const ids=pplIds();let ps={};try{ps=ids.length?await user.profiles(ids):{}}catch{}
 const nm=id=>ps[id]?.name||'Someone';ids.sort((a,b)=>(!!pickOf(b)-!!pickOf(a))||nm(a).localeCompare(nm(b)));
 const row=(id,name)=>{const k=pickOf(id),j=pickOf(id,pid);return`<div class="pplr"><div class="pplt"><b>${esc(name)}</b>${k?'':'<span class="chip flag">Not set, gets Crew</span>'}</div><div class="seg" role="group" aria-label="Role for ${esc(name)}">${ROLES.map(([v,l])=>`<button type="button" data-prole="${v}" data-pid="${esc(id)}" aria-pressed="${k===v}">${l}</button>`).join('')}</div><label class="xs mut">On this job<select data-pjob="${esc(id)}"><option value="">Same as above</option>${ROLES.map(([v,l])=>`<option value="${v}"${j===v?' selected':''}>${l}</option>`).join('')}</select></label></div>`};
 el.innerHTML=`<div class="panel" style="margin-top:16px;max-width:720px"><h3 style="margin-top:0">People</h3>
 <p class="sm mut" style="margin:4px 0 10px">Pick each person once and it applies to every job. Anyone not set here gets the simple crew view.</p>
 <ul class="sm" style="margin:0 0 12px;padding-left:20px"><li><b>Crew:</b> their rooms, tasks, equipment, today’s readings, photos and notes.</li><li><b>Crew chief:</b> the crew view plus More tools on each room, drying and the map.</li><li><b>Manager:</b> the full app. They also need edit access to Field Tracker from its Share menu.</li></ul>
 <div class="pplr"><div class="pplt"><b>You</b></div><span class="sm mut">Manager</span></div>${ids.map(id=>row(id,nm(id))).join('')}
 <label style="margin-top:12px">Add someone by name<input id="pplFind" type="search" placeholder="Start typing a name" value="${esc(q)}" autocomplete="off"></label><div id="pplHits"></div>
 <p class="xs" id="pplMsg" role="status" style="margin:8px 0 0">${esc(pplErr)}</p>
 <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><b class="sm">See what they see</b><div class="row" style="margin-top:8px"><button type="button" data-asrole="crew">Crew view</button><button type="button" data-asrole="chief">Crew chief view</button></div></div>`;pplErr=''}
let pplT=null;
async function pplSearch(){const q=$('#pplFind')?.value.trim()||'',box=$('#pplHits');if(!box)return;if(!q){box.innerHTML='';return}if(!user?.search){box.innerHTML='<p class="sm mut">Name search isn’t available here. People show up in this list after they use the app once.</p>';return}
 let h=[];try{const r=await user.search(q);h=Array.isArray(r)?r:r?.hits||r?.results||[]}catch{}if($('#pplFind')?.value.trim()!==q)return;const have=new Set([...pplIds(),me.id]);h=h.filter(x=>x&&x.id&&!have.has(x.id)).slice(0,8);
 box.innerHTML=h.map(x=>`<button type="button" class="pplh" data-padd="${esc(x.id)}">+ ${esc(x.name||'Someone')}</button>`).join('')||'<p class="sm mut">No one new by that name.</p>'}
document.addEventListener('input',e=>{if(e.target.id==='pplFind'){clearTimeout(pplT);pplT=setTimeout(pplSearch,250)}});
document.addEventListener('change',e=>{const j=e.target.dataset?.pjob;if(j){const v=e.target.value;e.target.blur();pplSave(j,v,pid)}});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-prole],[data-padd],[data-asrole],#cvPrevX');if(!b)return;
 if(b.id==='cvPrevX'){asRole='';tab='setup';applyRole();scrollTo(0,0);return}
 if(b.dataset.asrole){asRole=b.dataset.asrole;tab='crew';cv.pg='rooms';applyRole();scrollTo(0,0);return}
 if(b.dataset.padd){$('#pplFind').value='';pplSave(b.dataset.padd,'crew');return}
 if(b.dataset.prole)pplSave(b.dataset.pid,b.dataset.prole)});

/* ---------- crew view: My rooms, Other rooms, one room, Done for today ---------- */
const cv={pg:'rooms',rid:'',from:'rooms',q:'',added:new Set(),fin:false,gear:false,task:'',note:'',prob:false,msg:''};
let sigPid='',carryBusy=false;
const cvI=(d,w=24,c='currentColor',s=2)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const cvBack=cvI('<path d="M15 6l-6 6 6 6"/>',28,'#fff',2.2),cvGo=cvI('<path d="M9 6l6 6-6 6"/>'),cvCam=cvI('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>',26),cvLook=cvI('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',22,'currentColor',2.2);
const cvDrop=cvI('<path d="M12 3c3.5 4.4 6 7.6 6 10.5a6 6 0 0 1-12 0C6 10.6 8.5 7.4 12 3z"/>',34,'currentColor',1.9),cvWarn=cvI('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',34),cvTick=cvI('<path d="M5 12.5l4.5 4.5L19 7.5"/>',34,'currentColor',2.6);
const myRooms=()=>sortBy(zones).flatMap(z=>zRooms(z.id)).filter(r=>myRoom(today(),r));
const openTasks=r=>items(r).filter(i=>!i.done);
const roomEq=rid=>eqOn()?eqTypes().filter(t=>t.scope!=='zone').reduce((s,t)=>s+running(rKey(rid),t.id),0):0;
/* ready to ask "is it dry?": every point dry, or equipment out, or scope done with nothing drying */
function askDry(r){const ds=dryStage(r);if(ds==='alldry')return false;const c=rdOn()?roomPtCounts(r.id,today()):{open:0,dry:0};if(c.open>c.dry)return false;return(c.open>0&&c.dry===c.open)||ds==='removed'||(!ds&&items(r).length>0&&openTasks(r).every(i=>i.auto)&&!roomEq(r.id)&&items(r).some(i=>i.done))}
/* what's left in a room today */
function roomToday(r){const n=openTasks(r).length,due=needReadToday(r.id),ask=askDry(r),ds=dryStage(r);const L=[];if(due)L.push('Readings due');if(ask)L.push('Is it dry?');if(!L.length&&!n)L.push('All set for today'+(ds==='drying'?`, drying day ${dryDay(r)}`:''));
 return{n,due,ask,tile:r.issue?'bad':n?'todo':(due||ask)?'due':'ok',sub:L}}
async function crewPut(rid,entry,label){const d=today(),id=`${d}_${rid}`,rr=rOf(rid),k=nid();if(!rr||roomCrew(d,rid).some(c=>ckey(c)===ckey(entry)))return;const e={...entry,at:Date.now(),by:me.id||null};
 if(signins.some(x=>x.id===id))await db.doc(`projects/${pid}/signins/${id}`).update({crew:{[k]:e}});else await db.doc(`projects/${pid}/signins/${id}`).set({date:d,zoneId:rr.zoneId,roomId:rid,crew:{[k]:e}});
 logAct(zOf(rr.zoneId),rr,'crew','Crew assigned: '+label)}
async function crewOut(rid){for(const c of roomCrew(today(),rid))if(c.uid===me.id)await db.doc(`projects/${pid}/signins/${today()}_${rid}`).update({crew:{[c.k]:{del:true}}})}
/* nobody assigned this person yet today: start them with the rooms from their last day here (up to a week back) */
async function carryRooms(){if(carryBusy||asRole||!simple()||!me.id||sigPid!==pid||!rooms.length||P?.closed)return;const t=today(),k='ft_carry_'+pid;try{if(localStorage.getItem(k)===t)return}catch{}
 if(signins.some(s=>s.date===t&&Object.values(s.crew||{}).some(c=>c?.uid===me.id)))return;
 const mine=signins.filter(s=>okDate(s.date)&&s.date<t&&s.date>=addDays(t,-7)&&entriesOf(s).some(c=>c.uid===me.id));if(!mine.length)return;const last=mine.map(s=>s.date).sort().pop();
 carryBusy=true;try{localStorage.setItem(k,t)}catch{}
 try{const nm=await myName();for(const s of mine.filter(x=>x.date===last)){const r=rOf(s.roomId);if(r&&(!roomDone(r)||r.issue))await crewPut(r.id,{uid:me.id,auto:last},nm+' (same as '+sdate(last)+')')}}catch{}carryBusy=false}
/* crew taps + or - and the drying stage follows, so there is no slider to set */
async function autoDry(rid,tot0,delta){const r=rOf(rid);if(!r)return;const ds=dryStage(r);let k='';if(delta>0&&ds!=='drying')k='drying';else if(delta<0&&tot0+delta<=0&&ds==='drying')k='removed';if(k)await setDry(rid,k,k==='drying'?' (equipment placed)':' (last equipment out)')}
async function setDry(rid,k,why=''){const r=rOf(rid);const u={dry:k,dryAt:today(),dryBy:me.id||null};if(k==='drying'&&(!r.dryStart||dryStage(r)==='alldry'))u.dryStart=today();await db.doc(`projects/${pid}/rooms/${rid}`).update(u);logAct(zOf(r.zoneId),r,'dry','Drying: '+DRY.find(x=>x[0]===k)[1]+why)}

/* draw a block only when its content changed and nobody is typing in it */
function cvSet(id,html,force){const el=$('#'+id);if(!el)return;if(!force&&el._h===html)return;const a=document.activeElement;if(!force&&el.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox')return;if(!force&&el.querySelector('.skipf'))return;el._h=html;el.innerHTML=html;names(el)}
function renderCrew(force){const el=$('#v-crew');if(!el||!simple()||!P)return;carryRooms();if(cv.pg==='room'&&!rOf(cv.rid)&&rooms.length)cv.pg='rooms';
 const key=cv.pg+'|'+cv.rid+'|'+pid;if(el.dataset.k!==key){el.dataset.k=key;el.innerHTML=cv.pg==='room'?cvRoomShell():cv.pg==='other'?cvOtherShell():'<div class="cvb" id="cvMain"></div>'}
 document.body.classList.toggle('cvsub',cv.pg==='room'||cv.pg==='other');for(const b of $$('#cnav [data-cv]'))b.setAttribute('aria-current',(b.dataset.cv==='done')===(cv.pg==='done'));
 if(cv.pg==='rooms')cvSet('cvMain',cvRoomsHTML(),force);else if(cv.pg==='done')cvSet('cvMain',cvDoneHTML(),force);else if(cv.pg==='other')cvSet('cvList',cvOtherHTML(),force);else cvRoomRender(force)}
function cvGoTo(pg,rid){if(pg==='room'){cv.from=cv.pg==='room'?cv.from:cv.pg;cv.rid=rid;cv.fin=false;cv.gear=false;cv.task='';cv.note='';cv.prob=false;cv.msg='';dryDraft[rid]={}}if(pg==='other'&&cv.pg!=='room'){cv.q='';cv.added=new Set()}cv.pg=pg;tab='crew';show('crew');renderCrew();scrollTo(0,0)}

function cvRoomsHTML(){const rs=myRooms();const au=rs.flatMap(r=>roomCrew(today(),r.id)).find(c=>c.uid===me.id&&c.auto);
 const card=r=>{const s=roomToday(r),z=zOf(r.zoneId);const lines=r.issue?[`<span class="cvs bad">Problem: ${esc(r.issue)}</span>`,...(s.n?[`<span class="cvs todo">${s.n} to do</span>`]:[]),...s.sub.filter(x=>!/^All set/.test(x)).map(x=>`<span class="cvs due">${esc(x)}</span>`)]:s.sub.map(x=>`<span class="cvs ${/^All set/.test(x)?'ok':'due'}">${esc(x)}</span>`);
  return`<button type="button" class="cvc" data-cvr="${esc(r.id)}"><span class="cvt ${s.tile}">${s.tile==='todo'?`<b>${s.n}</b><i>to do</i>`:s.tile==='bad'?cvWarn:s.tile==='due'?cvDrop:cvTick}</span><span class="cvx"><b>${esc(r.name)}</b><span class="mut">${esc(z?.name||'')}</span>${lines.join('')}</span>${cvGo}</button>`};
 return`<div><h2 class="cvh1">My rooms</h2><div class="mut">${esc(ldate(today()))}${au?`. Same rooms as ${esc(fdate(au.auto))}.`:''}</div></div>${rs.map(card).join('')||'<div class="cvp"><b>No rooms for you yet today.</b><div class="mut">Tap Other rooms, find the room you’re working in, and tap Add me.</div></div>'}
 <button type="button" class="cvo" data-cvgo="other">${cvLook}Other rooms</button>${isChief&&(dryAny()||P.mapOn)?`<div class="cvtwo">${dryAny()?'<button type="button" class="cvo" data-cvt="dry">Drying</button>':''}${P.mapOn?'<button type="button" class="cvo" data-cvt="map">Moisture map</button>':''}</div>`:''}`}

const cvHead=(t,s,x='')=>`<div class="cvhd"><button type="button" data-cvback aria-label="Back">${cvBack}</button><div><h2>${t}</h2><span>${s}</span></div>${x}</div>`;
function cvOtherShell(){return cvHead('Other rooms',esc(P.name||''))+`<div class="cvb"><label class="cvf">${cvLook}<input id="cvQ" type="search" aria-label="Look up a room" placeholder="Look up a room" value="${esc(cv.q)}" autocomplete="off"></label><div id="cvList" class="cvb0"></div></div>`}
function cvOtherHTML(){const q=cv.q.trim().toLowerCase();const t=today();const zs=sortBy(zones).map(z=>[z,zRooms(z.id).filter(r=>(!myRoom(t,r)||cv.added.has(r.id))&&(!q||(r.name+' '+z.name+' '+(z.floor||'')).toLowerCase().includes(q)))]).filter(x=>x[1].length);
 return zs.map(([z,rs])=>`<section class="cvp"><h3>${esc(z.name)} <span class="mut">${esc(z.floor||'')}</span></h3>${rs.map(r=>{const c=roomCrew(t,r.id),me1=myRoom(t,r);return`<div class="cvl"><button type="button" class="cvn" data-cvr="${esc(r.id)}"><b>${esc(r.name)}</b><span class="mut">${roomDone(r)?'Complete. ':''}${c.length?c.map(x=>x.uid===me.id?'You':x.uid?who(x.uid):esc(x.name)).join(', '):'No one yet'}</span></button>${me1?`<button type="button" class="cvbt on" data-cvout="${esc(r.id)}" aria-label="Take me off ${esc(r.name)}">Added</button>`:`<button type="button" class="cvbt" data-cvadd="${esc(r.id)}" aria-label="Add me to ${esc(r.name)}">Add me</button>`}</div>`}).join('')}</section>`).join('')||`<p class="mut">${q?'No room by that name.':'You’re on every room on this job.'}</p>`}

function cvRoomShell(){const r=rOf(cv.rid);return cvHead(esc(r?.name||''),esc(zOf(r?.zoneId)?.name||''),isChief?`<button type="button" class="cvm" data-cvmore>More tools</button>`:'')+`<div class="cvb"><p id="cvMsg" class="cvp bad" role="alert" hidden></p><div id="cvTop" class="cvb0"></div><section class="cvp" id="cvTasks"></section><section class="cvp" id="cvEq" hidden></section><section class="cvp" id="cvRd" hidden></section><div id="cvDry" class="cvb0"></div>${isChief&&P.mapOn?'<section class="cvp" id="cvMap"></section>':''}
 <section class="cvp"><h3><label for="cvNote">Add a note</label></h3><textarea id="cvNote" placeholder="What you did or found"></textarea><div class="cvrow"><label class="cvk"><input type="checkbox" id="cvProb">This is a problem</label><button type="button" class="cvbt" data-cvnote>Save</button></div><div id="cvNotes"></div></section><div id="cvEnd" class="cvb0"></div></div><div class="cvph" id="cvPh"></div>`}
function cvRoomRender(force){const r=rOf(cv.rid);if(!r)return;const t=today(),key=rKey(r.id),on=myRoom(t,r);
 {const m=$('#cvMsg');m.textContent=cv.msg;m.hidden=!cv.msg}
 cvSet('cvTop',(on?'':`<div class="cvp cvrow"><span style="flex:1"><b>You’re not on this room today.</b></span><button type="button" class="cvbt" data-cvadd="${esc(r.id)}">Add me</button></div>`)+(r.issue?`<div class="cvp cvbad"><span class="cvrow">${cvI('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>')}<b style="flex:1">${esc(r.issue)}</b></span><div class="cvrow" style="justify-content:flex-end">${camBtn({kind:'issue',rid:r.id},'the problem')}<button type="button" class="cvbt" data-cvfix>It’s fixed</button></div></div>`:''),force);
 const it=items(r),op=it.filter(i=>!i.done),fin=it.filter(i=>i.done);
 const row=i=>{const auto=i.auto&&eqOn(),mine=i.crew&&i.by&&i.by===me.id;return`<div class="cvtk${i.done?' dn':''}"><label><input type="checkbox" data-cvi="${esc(i.id)}" ${i.done?'checked':''} ${auto?'disabled':''}><span>${esc(i.text)}${auto&&!i.done?'<small>Checks itself off when you add equipment</small>':i.crew?`<small>Added by ${mine?'you':who(i.by)}</small>`:''}</span></label>${mine&&!i.done?`<button type="button" class="cvx1" data-cvdel="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">Remove</button>`:''}${camBtn({kind:'scope',rid:r.id,iid:i.id},i.text)}</div>`};
 cvSet('cvTasks',`<div class="cvrow" style="justify-content:space-between"><h3>Tasks</h3><b class="${op.length?'cvs todo':'cvs ok'}">${op.length?op.length+' left':it.length?'All done':''}</b></div>${op.map(row).join('')}<div class="cvrow cvadd"><input id="cvTask" aria-label="Add a task" placeholder="Add a task" autocomplete="off"><button type="button" class="cvbt" data-cvtask>Add</button></div>${fin.length?`<button type="button" class="cvfold" data-cvfin aria-expanded="${cv.fin}"><span>${fin.length} finished</span><span>${cv.fin?'Hide':'Show'}</span></button>${cv.fin?fin.map(row).join(''):''}`:''}`,force);
 {const i=$('#cvTask');if(i&&i.value!==cv.task)i.value=cv.task}
 $('#cvEq').hidden=!eqOn();if(eqOn()){const ts=eqTypes().filter(x=>x.scope!=='zone').map(x=>[x,running(key,x.id,t)]);const has=ts.filter(x=>x[1]),rest=ts.filter(x=>!x[1]);const er=([x,n])=>`<div class="cveq"><span>${esc(x.name)}</span><button type="button" data-cveq="${esc(x.id)}" data-d="-1" aria-label="One fewer: ${esc(x.name)}" ${n?'':'disabled'}>−</button><b>${n}</b><button type="button" data-cveq="${esc(x.id)}" data-d="1" aria-label="One more: ${esc(x.name)}">+</button></div>`;
  cvSet('cvEq',`<h3>Equipment here now</h3>${(has.length?has:rest).map(er).join('')||'<p class="mut">No equipment types set up.</p>'}${has.length&&rest.length?`<button type="button" class="cvfold" data-cvgear aria-expanded="${cv.gear}"><span>Other equipment</span><span>${cv.gear?'Hide':'Show'}</span></button>${cv.gear?rest.map(er).join(''):''}`:''}`,force)}
 const ps=ptsOf(r.id).filter(p=>ptState(p,t)!=='gone'),rd=readOf(t,key),sk=skipOf(t,key),real=realRead(t,key);const showRd=rdOn()&&(roomActive(r.id)||ps.length>0||!!rd);$('#cvRd').hidden=!showRd;
 if(showRd){const th=(l,p)=>`<span>${l}</span><input inputmode="decimal" data-cvd="${esc(p)}.t" aria-label="${l} temperature"><input inputmode="decimal" data-cvd="${esc(p)}.rh" aria-label="${l} relative humidity">`;const ex=dehus(key,'dehu',t);
  cvSet('cvRd',`<div class="cvrow" style="justify-content:space-between"><h3>Today’s readings</h3><b class="cvs ${real?'ok':sk?'':'due'}">${real?'Saved':sk?'Not taken':'Due'}</b></div><div class="cvth"><span></span><small>Temp °F</small><small>RH %</small>${th('Room air','atm')}${ex.map(x=>th(ex.length>1?'Exhaust '+esc(x.label):'Dehu exhaust','exh.'+x.k)).join('')}</div>${ps.length?`<div class="cvpt">${ps.map(p=>{const s=curSeg(p),h=ptHist(p,addDays(t,-1)).pop(),dry=ptState(p,t)==='dry';return`<span class="pn${dry?' d':''}">${esc(p.n)}</span><span>${esc(s.mat||'')}<small>${h?'Last '+esc(h[1])+', goal ':'Goal '}${esc(s.goal)}</small></span><input inputmode="decimal" data-cvd="pts.${esc(p.id)}" aria-label="Point ${esc(p.n)} ${esc(s.mat||'')} reading">`}).join('')}</div>`:''}<button type="button" class="cvbig grn" data-cvread>${real?'Save changes':'Save readings'}</button>${sk?skipNote(t,key,true):real?'':skipBtn('r',r.id,t,'Can’t take readings today')}`,force);
  const dr=dryDraft[r.id]||{};for(const i of $$('#cvRd [data-cvd]')){if(i===document.activeElement)continue;const p=i.dataset.cvd,v=getPath(dr,p)??getPath(rd,p)??'';if(i.value!==String(v))i.value=v}}
 cvSet('cvDry',!eqOn()&&dryStage(r)==='drying'?`<div class="cvp cvrow"><span style="flex:1"><b>Drying, day ${dryDay(r)}</b></span><button type="button" class="cvbt" data-cvdry="removed">Equipment is out</button></div>`:askDry(r)?`<div class="cvp cvask"><b>${rdOn()&&ps.length?'Every reading point is dry.':'Is this room dry?'}</b><button type="button" class="cvbig grn" data-cvdry="alldry">Yes, mark it All Dry</button></div>`:'',force);
 if($('#cvMap')){const a=roomAff(r);const sk=a&&a.zid?((mapLocal&&mapLocal.id===a.zid)?mapLocal:mapWork(mapOf(a.zid))):null;cvSet('cvMap',`<h3>Moisture map</h3>${sk?`<div class="cvmp">${mapSVG(sk,{crop:unionCrop(shapesFor(sk,r.id)),noLabels:true,id:'cm',dots:true,dotRoom:r.id,dotR:13,label:r.name+' moisture map',style:'width:100%;max-height:220px;display:block'})}</div><div class="mut">Floor ${a.floor}%, walls ${a.walls}%, ceiling ${a.ceil}% wet</div><button type="button" class="cvbig" data-cvmap="${esc(a.zid)}|${esc(a.shape)}">Open map and mark wet areas</button>`:'<p class="mut" style="margin:8px 0 0">This room isn’t on a sketch yet. A manager adds it from the Map tab.</p>'}`,force)}
 {const n=$('#cvNote');if(n!==document.activeElement&&n.value!==cv.note)n.value=cv.note;$('#cvProb').checked=cv.prob}
 cvSet('cvNotes',acts.filter(a=>a.roomId===r.id&&a.date===t&&a.kind==='note').slice(0,5).map(a=>`<p class="cvnt">${esc(a.text)} <span class="mut">${who(a.by)}, ${esc(ftime(a.at))}</span></p>`).join(''),force);
 cvSet('cvEnd',on?`<button type="button" class="cvfold" style="justify-content:center;border:0" data-cvout="${esc(r.id)}">Take me off this room</button>`:'',force);
 const last=photoDocs.filter(p=>p.roomId===r.id&&p.date===t).sort((a,b)=>num(b.at)-num(a.at))[0];
 cvSet('cvPh',assets?`<button type="button" class="cvbig org" data-phk="room" data-phz="" data-phr="${esc(r.id)}" data-phi="" data-php="">${cvCam}Add photo</button><div class="mut">${last?'Saved: '+esc(last.name):`Goes to ${esc(r.name)}. For a task, tap its camera.`}</div>`:'',force)}

/* what each of my rooms still needs before leaving */
function roomLeft(r){const L=[];if(needReadToday(r.id))L.push('Readings not saved');if(!acts.some(a=>a.roomId===r.id&&a.date===today()&&a.kind!=='crew'))L.push('Nothing recorded today');return L}
const schedAToday=()=>forms.filter(f=>f.date===today()&&REQ[0].t(f.type||''));
function cvDoneHTML(){const rs=myRooms(),A=schedAToday(),left=rs.reduce((n,r)=>n+roomLeft(r).length,0)+(lead()&&!A.length?1:0);const off=acts.find(a=>a.kind==='dayend'&&a.by===me.id&&a.date===today());
 const pg=A.reduce((n,f)=>n+(f.pages||[]).length,0);
 return`<div><h2 class="cvh1">Done for today</h2><div class="mut">${left?`${left} thing${left===1?'':'s'} left before you go`:'Everything is in'}</div></div>
 ${lead()?`<section class="cvp"><h3>Schedule A</h3><div class="mut" style="margin-bottom:12px">${A.length?`Sent, ${pg} page${pg===1?'':'s'}`:'Daily Work Order, every page'}</div><button type="button" class="cvbig ${A.length?'':'org'}" data-cvsch>${cvCam}${A.length?'Send another':'Take photo'}</button></section>`:''}
 ${rs.length?`<section class="cvp cvls">${rs.map(r=>{const L=roomLeft(r),n=openTasks(r).length;return`<button type="button" class="cvdr" data-cvr="${esc(r.id)}">${L.length?cvI('<circle cx="12" cy="12" r="9"/>',28,'#66716c'):'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#00543c"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}<span class="cvx"><b>${esc(r.name)}</b><span class="cvs ${L.length?'due':'ok'}">${L.length?esc(L.join('. ')):'All set'}</span>${n?`<span class="mut">${n} task${n===1?'':'s'} still open</span>`:''}</span>${L.length?'<u>Open</u>':''}</button>`}).join('')}</section>`:'<p class="mut">You’re not on any rooms today.</p>'}
 <button type="button" class="cvbig grn" data-cvoff>${off?'Send again':'I’m done for today'}</button><div class="mut" style="text-align:center">${off?`Sent at ${esc(ftime(off.at))}. `:''}Your PM will see anything left open.</div>`}

async function cvSaveReads(rid){const r=rOf(rid),d=today(),key=rKey(rid),D=dryDraft[rid]||{};const nm=await myName();const doc={date:d,key,roomId:rid,zoneId:r.zoneId,at:Date.now(),by:me.id||null,byName:nm,taken:nm,enteredBy:'',skip:null};
 const clean=o=>{const x={};for(const[k,v]of Object.entries(o||{}))if(v&&typeof v==='object'){const c=clean(v);if(Object.keys(c).length)x[k]=c}else if(v!==''&&v!=null&&!isNaN(+v))x[k]=num(v);return x};const c=clean(D);
 if(c.atm)doc.atm=c.atm;if(c.exh)doc.exh=c.exh;if(c.pts)doc.pts=c.pts;if(!c.atm&&!c.exh&&!c.pts)throw new Error(realRead(d,key)?'Nothing changed.':'Enter at least one reading first.');
 const ref=db.doc(`projects/${pid}/reads/${d}_${key}`);if(readOf(d,key))await ref.update(doc);else await ref.set(doc);const np=Object.keys(c.pts||{}).length;logAct(zOf(r.zoneId),r,'reading',`Readings saved: ${np} point${np===1?'':'s'}${c.atm?.t?`, room ${c.atm.t}°F ${c.atm.rh??''}%`:''}`);dryDraft[rid]={};phToast('Readings saved')}

(()=>{const el=$('#v-crew');const run=async(b,fn)=>{if(b)b.disabled=true;cv.msg='';try{await fn()}catch(e){cv.msg=e?.message||e?.code||String(e);if(cv.pg!=='room')phToast(cv.msg)}finally{if(b)b.disabled=false}if(document.activeElement&&el.contains(document.activeElement))document.activeElement.blur();renderCrew();if(cv.msg)$('#cvMsg')?.scrollIntoView({block:'center'})};
 const ref=()=>db.doc(`projects/${pid}/rooms/${cv.rid}`);const R=()=>rOf(cv.rid),Z=()=>zOf(R()?.zoneId);
 const addTask=b=>{const t=cv.task.trim();if(!t)return;run(b,async()=>{const r=R(),o=items(r).reduce((m,i)=>Math.max(m,num(i.o)),0)+1;await ref().update({items:{[nid()]:{text:t,o,crew:true,by:me.id||null,at:Date.now()}}});cv.task='';logAct(Z(),r,'added','Crew added: '+t,{item:t})})};
 el.addEventListener('input',e=>{const t=e.target;if(t.id==='cvQ'){cv.q=t.value;cvSet('cvList',cvOtherHTML())}else if(t.id==='cvTask')cv.task=t.value;else if(t.id==='cvNote')cv.note=t.value;else if(t.dataset.cvd)setPath(dryDraft[cv.rid]||(dryDraft[cv.rid]={}),t.dataset.cvd,t.value)});
 el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cvTask'){e.preventDefault();addTask()}});
 el.addEventListener('focusout',()=>setTimeout(()=>{if(tab==='crew')renderCrew()},500));
 el.addEventListener('change',e=>{const t=e.target;if(t.id==='cvProb'){cv.prob=t.checked;return}if(!t.dataset.cvi)return;const id=t.dataset.cvi,done=t.checked;run(null,async()=>{const r=R(),i=(r.items||{})[id];if(!i)return;
  if(AUTO.test(i.text)){if(done)await setDry(cv.rid,'drying',' (equipment placed)');else{await ref().update({dry:null,dryAt:null,dryBy:null,dryStart:null});logAct(Z(),r,'dry','Drying status cleared')}return}
  try{await ref().update({items:{[id]:{done,dBy:done?me.id||null:null,dAt:done?today():null}}})}catch(er){t.checked=!done;throw er}logAct(Z(),r,done?'done':'undone',(done?'Done: ':'Unchecked: ')+i.text,{item:i.text})})});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.cvr)cvGoTo('room',d.cvr);else if(d.cvgo)cvGoTo(d.cvgo);else if(d.cvback!==undefined)cvGoTo(cv.pg==='room'?cv.from:'rooms');else if(d.cvt){tab=d.cvt;show(tab);renderAll();scrollTo(0,0)}
  else if(d.cvmap)openMapAt(d.cvmap);else if(d.cvmore!==undefined)roomDlg(cv.rid);
  else if(d.cvadd)run(b,async()=>{cv.added.add(d.cvadd);await crewPut(d.cvadd,{uid:me.id},await myName())});
  else if(d.cvout){if(cv.pg==='room'&&!d.sure){b.dataset.sure=1;b.textContent='Tap again to take yourself off';return}run(b,async()=>{await crewOut(d.cvout)})}
  else if(d.cvtask!==undefined)addTask(b);else if(d.cvfin!==undefined){cv.fin=!cv.fin;renderCrew()}else if(d.cvgear!==undefined){cv.gear=!cv.gear;renderCrew()}
  else if(d.cvdel){if(!d.sure){b.dataset.sure=1;b.textContent='Sure?';return}run(b,async()=>{const r=R(),i=(r.items||{})[d.cvdel];await ref().update({items:{[d.cvdel]:{del:true}}});logAct(Z(),r,'removed','Removed: '+(i?.text||''))})}
  else if(d.cveq)run(b,()=>eqChange(rKey(cv.rid),R().zoneId,cv.rid,d.cveq,num(d.d),today()));
  else if(d.cvread!==undefined)run(b,()=>cvSaveReads(cv.rid));
  else if(d.cvdry)run(b,()=>setDry(cv.rid,d.cvdry,d.cvdry==='removed'?' (equipment out)':''));
  else if(d.cvnote!==undefined){const n=cv.note.trim();if(!n){$('#cvNote').focus();return}run(b,async()=>{const r=R();if(cv.prob){const v=r.issue?r.issue+'; '+n:n;await ref().update({issue:v});logAct(Z(),r,'issue','Issue: '+n)}else await logAct(Z(),r,'note',n);phToast(cv.prob?'Problem reported':'Note saved');cv.note='';cv.prob=false})}
  else if(d.cvfix!==undefined){if(!d.sure){b.dataset.sure=1;b.textContent='Tap again to clear it';return}run(b,async()=>{const r=R();await ref().update({issue:''});logAct(Z(),r,'issue','Issue cleared: '+(r.issue||''))})}
  else if(d.cvsch!==undefined)paperDlg(null);
  else if(d.cvoff!==undefined)run(b,async()=>{const L=myRooms().map(r=>[r.name,roomLeft(r)]).filter(x=>x[1].length).map(([n,l])=>`${n}: ${l.join(', ').toLowerCase()}`);if(lead()&&!schedAToday().length)L.unshift('Schedule A not sent');await logAct(null,null,'dayend',L.length?'Done for today. Still open: '+L.join('; '):'Done for today. Nothing left open.',{open:L});phToast('Your PM can see you’re done for today')})});
 $('#cvBarB').addEventListener('click',()=>{if(mapLocal)mapSave(true);tab='crew';show('crew');renderCrew();scrollTo(0,0)});
 $('#cnav').addEventListener('click',e=>{const b=e.target.closest('[data-cv]');if(b)cvGoTo(b.dataset.cv)})})();
