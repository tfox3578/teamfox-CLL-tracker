
/* ---------- drying: equipment, readings, Dry Report ---------- */
let equipEv=[],points=[],reads=[];
const dryDraft={};let dryOpen={};let myNameC='';
const DEFTYPES=[{id:'lgr',name:'LGR dehu',scope:'room'},{id:'xl',name:'XL dehu',scope:'room'},{id:'am',name:'Air mover',scope:'room'},{id:'afd',name:'Air scrubber',scope:'room'},{id:'des',name:'Trailer desiccant',scope:'zone'},{id:'heat',name:'Heater',scope:'zone'}];
const MATS=['Drywall','Baseboard','Trim','Wood subfloor','Hardwood','Laminate','Carpet pad','Concrete','Plaster','Cabinet','Framing (stud)','Other'];
const METERS=['Pin %MC','Pinless REL','Thermo-hygrometer (concrete)'];
const eqTypes=()=>Array.isArray(P?.eqTypes)&&P.eqTypes.length?P.eqTypes.filter(t=>t&&t.id&&t.name):DEFTYPES;
const eqKind=t=>/desic/i.test(t.name)?'des':/dehu|dehum|lgr/i.test(t.name)?'dehu':'';
const eqShort=t=>({'LGR dehu':'LGR','XL dehu':'XL','Air mover':'AM','Air scrubber':'AFD','Trailer desiccant':'desiccant','Heater':'heater'})[t.name]||t.name;
const eqOn=()=>!!P?.eqOn,rdOn=()=>!!P?.rdOn,dryAny=()=>eqOn()||rdOn();
function gppOf(t,rh){t=num(t);rh=num(rh);if(!t||!rh||rh>100||t<-40||t>200)return null;const c=(t-32)*5/9,ps=6.112*Math.exp(17.62*c/(243.12+c)),pw=rh/100*ps;return Math.round(7000*0.62198*pw/(1013.25-pw))}
const dDiff=(a,b)=>Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/864e5);
const rKey=rid=>'r_'+rid,zKey=zid=>'z_'+zid;
const sd=d=>{if(!okDate(d))return'';const x=new Date(d+'T12:00:00');return x.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
async function myName(){if(myNameC)return myNameC;try{myNameC=(await user.profiles([me.id]))[me.id]?.name||''}catch{}return myNameC||'Me'}

/* equipment: + and − events, matched first-in first-out; the placement day and the pickup day both count */
function eqLots(key,tid,upTo){upTo=upTo||today();const ev=equipEv.filter(e=>e.key===key&&e.type===tid&&okDate(e.date)&&e.date<=upTo).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:num(a.at)-num(b.at));
 const lots=[];for(const e of ev){let d=num(e.delta);if(d>0){lots.push({qty:d,start:e.date,end:null});continue}d=-d;
  for(let i=0;i<lots.length&&d>0;i++){const l=lots[i];if(l.end)continue;if(l.qty<=d){l.end=e.date;d-=l.qty}else{lots.push({qty:l.qty-d,start:l.start,end:null});l.qty=d;l.end=e.date;d=0}}}
 return lots.sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:(a.end?0:1)-(b.end?0:1))}
const lotDays=(l,upTo)=>Math.max(1,dDiff(l.start,l.end||upTo||today())+1);
const running=(key,tid,d)=>eqLots(key,tid,d).filter(l=>!l.end).reduce((s,l)=>s+l.qty,0);
const eqDays=(key,tid,d)=>eqLots(key,tid,d).reduce((s,l)=>s+l.qty*lotDays(l,d),0);
const allKeys=()=>[...rooms.map(r=>rKey(r.id)),...zones.map(z=>zKey(z.id))];
const runSummary=(key,types,d)=>types.map(t=>[t,running(key,t.id,d)]).filter(x=>x[1]).map(([t,n])=>n+' '+eqShort(t)).join(', ');
const dehus=(key,kind,d)=>{const out=[];for(const t of eqTypes())if(eqKind(t)===kind){const n=running(key,t.id,d);for(let i=1;i<=n;i++)out.push({k:t.id+'#'+i,label:eqShort(t).toUpperCase()==='DESICCANT'?'Desiccant #'+i:t.name.replace(/ dehu$/i,'')+' #'+i})}return out};

/* equipment counts for emails and the weekly report */
const eqName=(t,n)=>n+' '+(/^[A-Z]{2,}/.test(t.name)?t.name:t.name.toLowerCase())+(n===1?'':'s');
function eqCount(keys,d){const m=new Map();for(const t of eqTypes()){let n=0;for(const k of keys)n+=running(k,t.id,d);if(n)m.set(t,n)}return m}
const eqStr=m=>[...m].map(([t,n])=>eqName(t,n)).join(', ');
const eqTot=m=>[...m.values()].reduce((s,n)=>s+n,0);
const eqLine=m=>eqTot(m)?`${eqTot(m)} machine${eqTot(m)===1?'':'s'}: ${eqStr(m)}`:'None';
const zoneKeys=zid=>[zKey(zid),...zRooms(zid).map(r=>rKey(r.id))];
function eqWeek(keys,f,t){const set=new Map(),pull=new Map();let days=0;
 for(const e of equipEv){if(!keys.includes(e.key)||!okDate(e.date)||e.date<f||e.date>t)continue;const ty=eqTypes().find(x=>x.id===e.type);if(!ty)continue;const m=num(e.delta)>0?set:pull;m.set(ty,(m.get(ty)||0)+Math.abs(num(e.delta)))}
 for(const k of keys)for(const ty of eqTypes())for(const l of eqLots(k,ty.id,t)){const a=l.start>f?l.start:f,b=l.end&&l.end<t?l.end:t;if(b>=a)days+=l.qty*(dDiff(a,b)+1)}
 return{set,pull,days,end:eqCount(keys,t)}}
function eqWeekHTML(f,t){if(!eqOn())return'';const rows=sortBy(zones).map(z=>[z.floor?z.floor+' \u00b7 '+z.name:z.name,eqWeek(zoneKeys(z.id),f,t)]).filter(([,w])=>w.days||w.set.size||w.pull.size);if(!rows.length)return'';
 const job=eqWeek(allKeys(),f,t),e=esc,c=m=>m.size?e(eqStr(m)):'<span style="color:#7a8580">None</span>';
 return`<div style="${EM.h2}">Equipment this week</div><table style="${EM.tbl}"><tr><th style="${EM.th};width:20%">Zone</th><th style="${EM.th}">Set</th><th style="${EM.th}">Pulled</th><th style="${EM.th}">On site at end of recap</th><th style="${EM.th};width:12%">Equipment-days</th></tr>${rows.map(([n,w])=>`<tr><td style="${EM.td}"><b>${e(n)}</b></td><td style="${EM.td}">${c(w.set)}</td><td style="${EM.td}">${c(w.pull)}</td><td style="${EM.td}">${c(w.end)}</td><td style="${EM.td}">${w.days}</td></tr>`).join('')}<tr><td style="${EM.td}"><b>Whole job</b></td><td style="${EM.td}"><b>${c(job.set)}</b></td><td style="${EM.td}"><b>${c(job.pull)}</b></td><td style="${EM.td}"><b>${c(job.end)}</b></td><td style="${EM.td}"><b>${job.days}</b></td></tr></table>`}

/* readings: one document per room, zone or job per day */
const readOf=(d,key)=>reads.find(x=>x.id===d+'_'+key)||null;
const ptsOf=rid=>points.filter(p=>p.roomId===rid).sort((a,b)=>num(a.n)-num(b.n));
const segOn=(p,d)=>{const s=(p.segs||[]).filter(x=>!x.from||x.from<=d);return s[s.length-1]||(p.segs||[])[0]||{}};
const curSeg=p=>(p.segs||[])[(p.segs||[]).length-1]||{};
function ptHist(p,upTo){const s=curSeg(p),out=[];for(const r of reads){if(r.key!==rKey(p.roomId)||!okDate(r.date)||r.date>upTo)continue;if(s.from&&r.date<s.from)continue;const v=r.pts?.[p.id];if(v!=null&&v!=='')out.push([r.date,num(v)])}return out.sort((a,b)=>a[0]<b[0]?-1:1)}
function ptState(p,d){d=d||today();if(p.closed&&p.closed<=d)return'gone';const h=ptHist(p,d);if(!h.length)return'new';return h[h.length-1][1]<=num(curSeg(p).goal)?'dry':'wet'}
function roomPtCounts(rid,d){const ps=ptsOf(rid);const st=ps.map(p=>ptState(p,d));const open=st.filter(s=>s!=='gone');return{all:ps.length,open:open.length,dry:open.filter(s=>s==='dry').length,gone:st.filter(s=>s==='gone').length}}
const roomActive=rid=>ptsOf(rid).some(p=>!p.closed)||eqTypes().some(t=>t.scope!=='zone'&&running(rKey(rid),t.id)>0);
const needReadToday=rid=>rdOn()&&roomActive(rid)&&!readOf(today(),rKey(rid));
/* no readings taken: a read doc holding only skip:{why,note,by,byName,at} */
const SKIPWHY=['No access to the unit','Site closed','Crew not on site','Meter problem','Other'];
const skipOf=(d,key)=>{const r=readOf(d,key);return r&&r.skip&&r.skip.why?r.skip:null};
const realRead=(d,key)=>{const r=readOf(d,key);return!!r&&!(r.skip&&r.skip.why)};
const skipTxt=s=>!s?'':s.why==='Other'?(s.note||'Other'):s.why+(s.note?' ('+s.note+')':'');
const skipNote=(d,key,undo)=>{const s=skipOf(d,key);if(!s)return'';return`<div class="note skipn" style="margin-top:8px;background:#eef0ef;border-left:4px solid #9aa7a1"><b>No readings ${d===today()?'today':'for '+esc(sd(d))}:</b> ${esc(skipTxt(s))}. <span class="xs mut">Marked by ${esc(s.byName||'')}${s.at?', '+esc(new Date(s.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})):''}.</span>${undo&&canW?` <button type="button" class="lnk xs" data-skipundo="${esc(key)}|${esc(d)}">Undo</button>`:''}</div>`};
const skipBtn=(scope,id,d,label)=>`<button type="button" data-skipo="${scope}|${esc(id)}|${esc(d)}">${esc(label||('No readings '+(d===today()?'today':'for '+sd(d))))}</button>`;
function skipKeys(scope,id,d){const ks=[];const room=r=>{if(roomActive(r.id)||ptsOf(r.id).length)ks.push(rKey(r.id))};
 if(scope==='r')ks.push(rKey(id));else if(scope==='z'){ks.push(zKey(id));zRooms(id).forEach(room)}else{ks.push('job');for(const z of zones){ks.push(zKey(z.id));zRooms(z.id).forEach(room)}}
 return ks.filter(k=>!realRead(d,k))}
async function markSkip(scope,id,d,why,note){const nm=await myName();const skip={why,note:note||'',by:me.id||null,byName:nm,at:Date.now()};const ks=skipKeys(scope,id,d);let n=0;
 for(const key of ks){const doc={date:d,key,at:Date.now(),by:me.id||null,byName:nm,skip};if(key.startsWith('r_')){const r=rOf(key.slice(2));if(r){doc.roomId=r.id;doc.zoneId=r.zoneId}}else if(key.startsWith('z_'))doc.zoneId=key.slice(2);
  const ref=db.doc(`projects/${pid}/reads/${d}_${key}`);if(readOf(d,key))await ref.update(doc);else await ref.set(doc);if(key.startsWith('r_'))n++}
 const where=scope==='r'?rOf(id)?.name:scope==='z'?(zOf(id)?.name||'zone'):'whole job';
 logAct(scope==='z'?zOf(id):scope==='r'?zOf(rOf(id)?.zoneId):null,scope==='r'?rOf(id):null,'reading',`No readings${d!==today()?' for '+sd(d):''}: ${where}${scope!=='r'?` (${n} room${n===1?'':'s'})`:''}. ${skipTxt(skip)}`)}
function skipFormHTML(v){return`<div class="panel skipf" data-skipf="${esc(v)}" style="margin-top:8px;background:var(--card)"><label>Why no readings?<select data-skw>${SKIPWHY.map(w=>`<option>${w}</option>`).join('')}</select></label><label style="margin-top:6px">Note <span class="mut" style="font-weight:400">(optional${''}, required for Other)</span><input data-skn placeholder="For example: tenant not home"></label><div class="row" style="justify-content:flex-end;margin-top:8px"><button type="button" data-skipx>Cancel</button><button type="button" class="pri" data-skipok>Save</button></div><p class="xs" data-skm style="color:var(--bad);margin:4px 0 0"></p></div>`}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-skipo],[data-skipx],[data-skipok],[data-skipundo]');if(!b||!canW)return;
 if(b.dataset.skipo){const v=b.dataset.skipo;const host=b.closest('div.row')||b.parentElement;const nx=host.nextElementSibling;if(nx&&nx.matches?.('.skipf')){nx.remove();return}host.insertAdjacentHTML('afterend',skipFormHTML(v));host.nextElementSibling.querySelector('select')?.focus();return}
 if(b.dataset.skipx!==undefined){b.closest('.skipf')?.remove();return}
 if(b.dataset.skipok!==undefined){const f=b.closest('.skipf');const[scope,id,d]=f.dataset.skipf.split('|');const why=f.querySelector('[data-skw]').value,note=f.querySelector('[data-skn]').value.trim();
  if(why==='Other'&&!note){f.querySelector('[data-skm]').textContent='Add a short note for Other.';return}if(scope==='j'&&!isMgr)return;
  b.disabled=true;try{await markSkip(scope,id,okDate(d)?d:today(),why,note);f.remove();msg('')}catch(er){b.disabled=false;f.querySelector('[data-skm]').textContent='Could not save: '+(er?.message||er?.code||er)}return}
 if(b.dataset.skipundo){const[key,d]=b.dataset.skipundo.split('|');const s0=skipOf(d,key);if(!s0)return;const zk=key.startsWith('z_')?zoneKeys(key.slice(2)):null;
  const ks=reads.filter(x=>x.date===d&&x.skip?.why&&(x.key===key||(x.skip.at===s0.at&&(key==='job'||(zk&&zk.includes(x.key)))))).map(x=>x.key);
  try{for(const k of ks)await db.doc(`projects/${pid}/reads/${d}_${k}`).delete();logAct(null,key.startsWith('r_')?rOf(key.slice(2)):null,'reading',`No-readings mark removed${d!==today()?' for '+sd(d):''}`)}catch(er){msg('Could not undo: '+(er?.message||er?.code||er))}}});

/* dots on sketches */
function dryDots(w,o){if(!o.dots||!rdOn())return'';const u=MCELL,R=o.dotR||15;let s='';
 for(const p0 of points){const pp=o.ptPos?o.ptPos[p0.id]:null;if(o.ptPos&&!pp)continue;const p=pp?{...p0,x:pp[0],y:pp[1]}:p0;if((!o.ptPos&&p.zoneId!==w.id)||p.x==null||(o.dotRoom&&p.roomId!==o.dotRoom))continue;const st=ptState(p);const c=st==='gone'?'#9aa7a1':st==='dry'?'#20a44a':'#0067b1';
  s+=`<g><circle cx="${num(p.x)*u}" cy="${num(p.y)*u}" r="${R}" fill="${c}" stroke="#fff" stroke-width="${R/6}"/><text x="${num(p.x)*u}" y="${num(p.y)*u+R*.38}" text-anchor="middle" font-size="${Math.round(R*1.1)}" font-weight="800" fill="#fff" font-family="Inter,sans-serif">${esc(p.n)}</text></g>`}
 if(o.pend)s+=`<circle cx="${o.pend[0]*u}" cy="${o.pend[1]*u}" r="${R*1.4}" fill="none" stroke="#f26f21" stroke-width="${R*.2}" stroke-dasharray="${R*.27} ${R*.2}"/><circle cx="${o.pend[0]*u}" cy="${o.pend[1]*u}" r="${R}" fill="#f26f21" stroke="#fff" stroke-width="${R/6}"/><text x="${o.pend[0]*u}" y="${o.pend[1]*u+R*.38}" text-anchor="middle" font-size="${Math.round(R*1.1)}" font-weight="800" fill="#fff" font-family="Inter,sans-serif">${esc(o.pendN||'+')}</text>`;
 return s}
const dryStakeDots=()=>rdOn()&&!!P?.skShowRd;
function spark(vals,goal){if(vals.length<2)return'';const w=70,h=22,mx=Math.max(...vals,goal)*1.1||1;const x=i=>3+i*(w-6)/(vals.length-1),y=v=>h-3-v/mx*(h-6);
 return`<svg width="${w}" height="${h}" aria-hidden="true"><line x1="0" x2="${w}" y1="${y(goal)}" y2="${y(goal)}" stroke="#20a44a" stroke-dasharray="3 3"/><polyline fill="none" stroke="#0067b1" stroke-width="2" points="${vals.map((v,i)=>x(i)+','+y(v)).join(' ')}"/></svg>`}

/* shared bits */
const stp=(n,attr,dis)=>`<span class="stp${n?'':' zero'}"><button type="button" ${attr} data-d="-1" aria-label="Remove one" ${dis||!n?'disabled':''}>−</button><b>${n}</b><button type="button" ${attr} data-d="1" aria-label="Add one" ${dis?'disabled':''}>+</button></span>`;
const thBox=(lb,pre,v,note)=>{const g=gppOf(v?.t,v?.rh);return`<div class="box"><div class="lb">${lb}</div><div class="f"><label>Temp °F<input inputmode="decimal" data-th="${pre}.t" value="${esc(v?.t??'')}"></label><label>RH %<input inputmode="decimal" data-th="${pre}.rh" value="${esc(v?.rh??'')}"></label><div><label>GPP</label><div class="g" data-gpp="${pre}">${g??'–'}</div></div></div>${note?`<div class="y">${note}</div>`:''}</div>`};
const lotSince=lots=>{const o=lots.filter(l=>!l.end);const by={};for(const l of o)by[l.start]=(by[l.start]||0)+l.qty;const ks=Object.keys(by).sort();return ks.length===1?'since '+sd(ks[0]):ks.map(k=>by[k]+' since '+sd(k)).join(', ')};
const getPath=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
const setPath=(o,p,v)=>{const ks=p.split('.');let a=o;for(const k of ks.slice(0,-1))a=a[k]=a[k]||{};a[ks[ks.length-1]]=v};
function dxCrewNames(d){const out=new Map();for(const s of signins)if(s.date===d)for(const c of Object.values(s.crew||{}))if(c&&!c.del){const k=c.uid?'u:'+c.uid:'n:'+c.name;out.set(k,c)}return[...out.values()]}
async function takenOpts(sel){const mine=await myName();const cs=dxCrewNames(today());const names=[mine];for(const c of cs){let n=c.name||'';if(c.uid){if(c.uid===me.id)continue;try{n=(await user.profiles([c.uid]))[c.uid]?.name||n}catch{}}if(n&&!names.includes(n))names.push(n)}if(sel&&!names.includes(sel))names.push(sel);return names.map(n=>`<option${n===sel?' selected':''}>${esc(n)}</option>`).join('')}

/* ---------- room screen ---------- */
function dryRoomHTML(rid){if(!dryAny())return'';const r=rOf(rid);if(!r)return'';const st=dryOpen[rid]||(dryOpen[rid]={date:today()});const d=st.date;const key=rKey(rid);const dr=dryDraft[rid]||(dryDraft[rid]={});
 let h='<div class="dgrid">';
 if(eqOn()){const ts=eqTypes().filter(t=>t.scope!=='zone');const tot=ts.reduce((s,t)=>s+running(key,t.id,d),0);const zt=runSummary(zKey(r.zoneId),eqTypes().filter(t=>t.scope==='zone'),d);
  h+=`<div class="panel dk"><div class="row" style="justify-content:space-between"><h3>Equipment in this room</h3><span class="chip ${tot?'st-drying':''}">${tot} running</span></div>${typeof eqRecHTML==='function'?eqRecHTML(r):''}
  ${ts.map(t=>{const n=running(key,t.id,d);return`<div class="eqr"><div><b>${esc(t.name)}</b>${n?`<div class="xs mut">${esc(lotSince(eqLots(key,t.id,d)))}</div>`:''}</div>${stp(n,`data-eq="${esc(t.id)}"`,!canW)}</div>`}).join('')||'<p class="sm mut">No room equipment types. Add them in Setup.</p>'}
  <p class="xs mut" style="margin:8px 0 0">Every + or − is logged for ${d===today()?'today':esc(sd(d))}. ${ts.reduce((s,t)=>s+eqDays(key,t.id,d),0)} equipment-days in this room so far.</p>
  ${zt?`<p class="xs" style="margin:6px 0 0;padding:6px 8px;border-radius:8px;background:var(--card)"><b>Serving the whole zone:</b> ${esc(zt)}. Placed on ${esc(zOf(r.zoneId)?.name||'the zone')}.</p>`:''}</div>`}
 if(rdOn()){const rd=readOf(d,key);const prev=reads.filter(x=>x.key===key&&x.date<d).sort((a,b)=>a.date<b.date?1:-1)[0];
  const val=p=>{const dv=getPath(dr,p);return dv!==undefined?dv:getPath(rd,p)};
  const ex=dehus(key,'dehu',d);const pa=prev?.atm;
  h+=`<div class="panel dk"><div class="row" style="justify-content:space-between"><h3>Atmospheric · ${d===today()?'today':esc(sd(d))}</h3><span class="xs mut">${ex.length?'One exhaust reading per dehu. ':''}GPP works itself out.</span></div><div class="atm">
  ${thBox('IN THIS ROOM','atm',{t:val('atm.t'),rh:val('atm.rh')},pa?`Last: ${esc(sd(prev.date))} · ${esc(pa.t??'')}°F · ${esc(pa.rh??'')}% · ${gppOf(pa.t,pa.rh)??'–'} GPP`:'')}
  ${ex.map(x=>thBox('DEHU EXHAUST · '+esc(x.label.toUpperCase()),'exh.'+x.k,{t:val('exh.'+x.k+'.t'),rh:val('exh.'+x.k+'.rh')},'')).join('')}</div></div>`;
  const ps=ptsOf(rid);const cnt=roomPtCounts(rid,d);
  h+=`<div class="panel dk" style="grid-column:1/-1"><div class="row" style="justify-content:space-between"><h3>Moisture readings · ${d===today()?'today':esc(sd(d))}</h3><span class="chip">${cnt.dry} of ${cnt.open} points dry${cnt.gone?` · ${cnt.gone} cut out`:''}</span></div>
  ${lead()&&canW?`<div class="row wr" style="margin-top:8px;gap:12px"><label style="margin:0">Readings for<input type="date" id="dxDate" value="${esc(d)}" max="${today()}" style="width:auto"></label><label style="margin:0">Taken by<select id="dxTaken" style="width:auto"></select></label></div>`:canW?`<div class="row wr" style="margin-top:8px"><label style="margin:0">Taken by<select id="dxTaken" style="width:auto"></select></label></div>`:''}
  <div class="mps">${ps.map(p=>ptCard(p,d,dr,rd)).join('')||'<p class="sm mut">No reading points yet. Add one for each spot you check.</p>'}</div>
  ${st.add?addPtForm(r,st):''}${st.place&&!st.add?placeForm(r,st.place):''}
  ${canW?`<div class="row" style="margin-top:10px;justify-content:space-between"><button type="button" id="dxAdd" ${st.add?'hidden':''}>+ Add reading point</button><span class="row" style="gap:8px">${!realRead(d,key)&&!skipOf(d,key)?skipBtn('r',rid,d):''}<button type="button" class="pri" id="dxSave">Save ${d===today()?'today’s':esc(sd(d))+'’s'} readings</button></span></div>`:''}${skipNote(d,key,true)}
  <p class="xs mut" style="margin:6px 0 0">${rd&&!skipOf(d,key)?`Saved by ${esc(rd.taken||rd.byName||'')}${rd.enteredBy?` (entered by ${esc(rd.enteredBy)})`:''}${rd.at?', '+esc(new Date(rd.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})):''}. `:''}Numbers match the dots on the room’s sketch. When every point is dry or cut out, the app asks whether to mark the room All Dry.</p>
  <div id="dxAllDry"></div></div>`}
 return h+'</div>'}
function ptCard(p,d,dr,rd){const st=ptState(p,d);const s=curSeg(p);
 if(st==='gone')return`<div class="mp gone"><div><div class="t"><span class="pn g">${esc(p.n)}</span>${esc(s.mat||'')}</div><div class="s">Cut out in demo ${esc(sd(p.closed))}. Nothing left to read here.</div></div>${canW?`<button type="button" class="lnk xs" data-pundo="${esc(p.id)}">Undo</button>`:''}</div>`;
 const h=ptHist(p,d).filter(x=>x[0]<d).slice(-2);const dv=getPath(dr,'pts.'+p.id);const v=dv!==undefined?dv:(rd?.pts?.[p.id]??'');const cur=v!==''&&v!=null?num(v):null;const dry=cur!=null?cur<=num(s.goal):st==='dry';const segs=p.segs||[];const was=segs.length>1?segs[segs.length-2]:null;
 const cut=dryOpen[p.roomId]?.cut===p.id;
 return`<div class="mp${dry?' mpdry':''}"><div><div class="t"><span class="pn${dry?' d':''}">${esc(p.n)}</span>${esc(s.mat||'')} ${camBtn({kind:'point',rid:p.roomId,pid:p.id},'point '+p.n)}</div><div class="s">${esc(s.meter||'')} · dry goal ${esc(s.goal)} (reference)${was?`<br>Was ${esc(was.mat)}, cut out ${esc(sd(s.from))}`:''}${p.x==null?` · not marked on the sketch${canW&&roomSketch(rOf(p.roomId))?` <button type="button" class="lnk xs" data-pplace="${esc(p.id)}">Mark on sketch</button>`:''}`:''}</div></div><span class="chip ${dry?'okd':'wet'}">${dry?'Dry':cur==null&&st==='new'?'New':'Wet'}</span>
  <div class="hist">${h.map(([dd,vv],k)=>`${k?'<span>→</span> ':''}<span>${esc(sd(dd))}</span> ${vv}`).join(' ')} ${h.length?'<span>→</span> ':''}<span>${d===today()?'Today':esc(sd(d))}</span> <input inputmode="decimal" data-pt="${esc(p.id)}" value="${esc(v)}" aria-label="Reading for point ${esc(p.n)}" ${canW?'':'disabled'}> ${spark([...h.map(x=>x[1]),...(cur!=null?[cur]:[])],num(s.goal))}</div>
  ${canW?`<div style="grid-column:1/3">${cut?cutForm(p):`<button type="button" class="lnk xs" data-pcut="${esc(p.id)}">Cut out in demo…</button>`}</div>`:''}</div>`}
function roomSketch(r){if(!P?.mapOn)return null;const a=typeof roomAff==='function'?roomAff(r):null;if(!a||!a.zid)return null;const m=mapOf(a.zid);if(!m)return null;const w=(mapLocal&&mapLocal.id===a.zid)?mapLocal:mapWork(m);const sh=shapesFor(w,r.id);if(!sh.length)return null;return{w,crop:unionCrop(sh),zid:a.zid}}
function placeForm(r,id){const sk=roomSketch(r);const p=points.find(x=>x.id===id);if(!sk||!p)return'';
 return`<div class="panel" id="dxPlaceF" style="margin-top:10px;background:var(--card)"><div class="sm" style="font-weight:700;margin-bottom:4px">Tap where point ${esc(p.n)} (${esc(curSeg(p).mat||'')}) was taken</div><div id="dxSk2" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff;cursor:crosshair">${mapSVG(sk.w,{crop:sk.crop,noLabels:true,id:'pl',dots:true,dotRoom:r.id,label:'Tap to place the point',style:'width:100%;max-height:260px;display:block'})}</div><div class="row" style="margin-top:6px"><button type="button" id="dxPlaceX">Cancel</button>${ptFsBtn()}<span class="xs" id="dxPlaceMsg"></span></div></div>`}
function addPtForm(r,st){const sk=roomSketch(r);const n=ptsOf(r.id).reduce((m,p)=>Math.max(m,num(p.n)),0)+1;
 return`<div class="panel" id="dxAddF" style="margin-top:10px;background:var(--card)"><h3 style="margin-top:0">New reading point ${n}</h3>
 ${sk?`<div class="sm" style="font-weight:700;margin-bottom:4px">Tap the sketch where you took it <span class="mut" style="font-weight:400">(optional)</span></div><div id="dxSk" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff;cursor:crosshair">${mapSVG(sk.w,{crop:sk.crop,noLabels:true,id:'ap',dots:true,dotRoom:r.id,pend:st.pos,pendN:n,label:'Tap to place the point',style:'width:100%;max-height:260px;display:block'})}</div><p class="xs mut" style="margin:4px 0 8px">${st.pos?'Placed. Tap again to move it.':'Optional. Mark it so the dot shows on the moisture map, or skip it and add the point.'}</p><div style="margin:0 0 10px">${ptFsBtn()}</div>`:`<p class="xs mut">This room isn’t on a sketch yet, so the point won’t have a dot.</p>`}
 <div class="grid2"><label>Material<select id="dxMat">${MATS.map(m=>`<option${m===st.mat?' selected':''}>${m}</option>`).join('')}</select></label><label>Meter<select id="dxMeter">${METERS.map(m=>`<option${m===st.meter?' selected':''}>${m}</option>`).join('')}</select></label>
 <label>Reference reading (unaffected)<input id="dxRef" inputmode="decimal" value="${esc(st.ref??'')}"></label><label>Dry goal<input id="dxGoal" inputmode="decimal" value="${esc(st.goal??'')}"></label></div>
 <p class="xs mut" style="margin:4px 0 8px">Dry goal matches the reference reading. Change it if a material needs a different goal.</p>
 <label>First reading<input id="dxFirst" inputmode="decimal" value="${esc(st.first??'')}"></label>
 <div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" id="dxAddX">Cancel</button><button type="button" class="pri" id="dxAddOk">Add point</button></div><p class="xs" id="dxAddMsg" style="color:var(--bad);margin:4px 0 0"></p></div>`}
function cutForm(p){const s=curSeg(p);return`<div class="panel" style="margin:8px 0 0;background:var(--bg)"><b class="sm">Point ${esc(p.n)} · ${esc(s.mat)} cut out in demo</b>
 <label>Date cut out<input type="date" data-cf="date" value="${today()}" max="${today()}"></label>
 <label class="row" style="gap:8px;margin-top:8px"><input type="radio" name="cf${esc(p.id)}" value="rep" checked style="width:auto"> Keep reading the material underneath</label>
 <div class="grid2" style="margin-left:24px"><label>Now reading<select data-cf="mat">${MATS.map(m=>`<option${m==='Framing (stud)'?' selected':''}>${m}</option>`).join('')}</select></label><label>Meter<select data-cf="meter">${METERS.map(m=>`<option>${m}</option>`).join('')}</select></label><label>Reference (unaffected)<input data-cf="ref" inputmode="decimal"></label><label>Dry goal<input data-cf="goal" inputmode="decimal"></label><label>First reading<input data-cf="first" inputmode="decimal"></label></div>
 <label class="row" style="gap:8px;margin-top:8px"><input type="radio" name="cf${esc(p.id)}" value="none" style="width:auto"> Nothing left to read here</label>
 <p class="xs mut" style="margin:2px 0 0 24px">The point closes and its dot turns gray. Earlier readings stay on the Dry Report.</p>
 <div class="row" style="justify-content:flex-end;margin-top:8px"><button type="button" data-cfx="${esc(p.id)}">Cancel</button><button type="button" class="pri" data-cfok="${esc(p.id)}">Save</button></div></div>`}
/* ---------- full screen sketch for placing one reading point: zoom in, tap the spot, then confirm ---------- */
const ptFsBtn=()=>`<button type="button" class="mfsb" data-ptfs>${fsIco(false)}Full screen</button>`;
function ptFull(o){const D=$('#ptFs');let z=1,pan=[0,0],pos=o.pos?[...o.pos]:null,b0=null,g=null,moved=false,busy=false;const ptr=new Map();
 D.innerHTML=`<div class="pfh"><button type="button" data-pf="x" class="mfsb">${fsIco(true)}Cancel</button><div><b>${esc(o.title)}</b><span>${esc(o.r.name)}</span></div></div><div class="pfm" id="pfMap"></div><div class="pfb"><div class="row" role="group" aria-label="Zoom" style="gap:6px;flex-wrap:nowrap"><button type="button" data-pf="out" aria-label="Zoom out">−</button><button type="button" data-pf="in" aria-label="Zoom in">+</button><button type="button" data-pf="fit">Reset</button></div><span class="sm" id="pfMsg" role="status"></span><button type="button" class="pri" data-pf="ok">Use this spot</button></div>`;
 const M=D.querySelector('#pfMap'),say=t=>{D.querySelector('#pfMsg').textContent=t};
 const view=()=>{const r=M.getBoundingClientRect(),a=(r.width||1)/(r.height||1);pan=[Math.max(-b0[2]/2,Math.min(b0[2]/2,pan[0])),Math.max(-b0[3]/2,Math.min(b0[3]/2,pan[1]))];let w=b0[2]/z,h=b0[3]/z;if(w/h<a)w=h*a;else h=w/a;return[b0[0]+b0[2]/2+pan[0]-w/2,b0[1]+b0[3]/2+pan[1]-h/2,w,h]};
 const upp=()=>view()[2]/(M.clientWidth||1);
 const fit=()=>{const s=M.querySelector('svg'),v=view();s.setAttribute('viewBox',v.join(' '));const r=s.querySelector(':scope>rect');if(r)['x','y','width','height'].forEach((k,i)=>r.setAttribute(k,v[i]))};
 /* dots stay the same size on screen however far in you zoom */
 const draw=()=>{const mk=R=>mapSVG(o.sk.w,{crop:o.sk.crop,noLabels:true,id:'pf',dots:true,dotRoom:o.r.id,dotR:R,pend:pos,pendN:o.n,label:'Tap where the reading was taken',style:'width:100%;height:100%;display:block'});if(!b0){M.innerHTML=mk(13);b0=M.querySelector('svg').dataset.vb0.split(' ').map(Number)}M.innerHTML=mk(15*upp());fit();D.querySelector('[data-pf=ok]').disabled=!pos||busy};
 const zoom=k=>{z=Math.max(1,Math.min(10,k));draw()};
 const gs=()=>{const a=[...ptr.values()];const c=a.length>1?[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2]:[a[0].x,a[0].y];g={c,d:a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1:0,z,p:[...pan],u:upp()}};
 M.onpointerdown=e=>{e.preventDefault();try{M.setPointerCapture(e.pointerId)}catch{}if(!ptr.size)moved=false;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size>1)moved=true;gs()};
 M.onpointermove=e=>{const q=ptr.get(e.pointerId);if(!q||!g)return;q.x=e.clientX;q.y=e.clientY;const a=[...ptr.values()],c=a.length>1?[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2]:[a[0].x,a[0].y];if(!moved&&Math.hypot(c[0]-g.c[0],c[1]-g.c[1])<8)return;moved=true;if(a.length>1)z=Math.max(1,Math.min(10,g.z*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/g.d));pan=[g.p[0]-(c[0]-g.c[0])*g.u,g.p[1]-(c[1]-g.c[1])*g.u];fit()};
 const up=e=>{if(!ptr.delete(e.pointerId))return;if(ptr.size){gs();return}g=null;if(e.type==='pointerup'&&!moved){const s=M.querySelector('svg'),pt=s.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(s.getScreenCTM().inverse());pos=[Math.round(q.x/MCELL*2)/2,Math.round(q.y/MCELL*2)/2];say('')}draw()};
 M.onpointerup=up;M.onpointercancel=up;M.onwheel=e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY/400))};
 const rs=()=>draw();D.onclose=()=>{window.removeEventListener('resize',rs);D.innerHTML=''};
 D.onclick=async e=>{const b=e.target.closest('[data-pf]');if(!b)return;const k=b.dataset.pf;if(k==='x')D.close();else if(k==='in')zoom(z*1.4);else if(k==='out')zoom(z/1.4);else if(k==='fit'){pan=[0,0];zoom(1)}else if(k==='ok'&&pos&&!busy){busy=true;b.disabled=true;try{await o.done(pos);D.close()}catch(er){busy=false;b.disabled=false;say('Could not save: '+(er?.message||er?.code||er))}}};
 D.showModal();draw();say(pos?'Tap a new spot to move it':'Tap where the reading was taken');window.addEventListener('resize',rs)}
function dryRoomRender(rid,force){const box=$('#rdDryX');if(!box)return;if(!force&&box.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;if(force&&box.contains(document.activeElement))document.activeElement.blur();box.innerHTML=dryRoomHTML(rid);if($('#dxTaken'))takenOpts(dryOpen[rid]?.taken).then(o=>{const s=$('#dxTaken');if(s)s.innerHTML=o})}
function dryRoomBind(rid,guard){const box=$('#rdDryX');if(!box)return;const err=e=>msg('Could not save: '+(e?.message||e?.code||e));
 const st=()=>dryOpen[rid]||(dryOpen[rid]={date:today()});const dr=()=>dryDraft[rid]||(dryDraft[rid]={});
 box.addEventListener('input',e=>{const t=e.target;if(t.dataset.th){setPath(dr(),t.dataset.th,t.value);const pre=t.dataset.th.replace(/\.(t|rh)$/,'');const g=gppOf(getPath(dr(),pre+'.t')??$(`[data-th="${pre}.t"]`).value,getPath(dr(),pre+'.rh')??$(`[data-th="${pre}.rh"]`).value);const el=box.querySelector(`[data-gpp="${pre}"]`);if(el)el.textContent=g??'–'}
  if(t.dataset.pt){setPath(dr(),'pts.'+t.dataset.pt,t.value)}
  if(t.id==='dxRef'){st().ref=t.value;const g=$('#dxGoal');if(g&&(!g.value||g.dataset.auto)){g.value=t.value;g.dataset.auto=1;st().goal=t.value}}
  if(t.id==='dxGoal'){st().goal=t.value;delete t.dataset.auto}if(t.id==='dxFirst')st().first=t.value;
  if(t.dataset.cf==='ref'){const g=t.closest('.panel').querySelector('[data-cf="goal"]');if(g&&(!g.value||g.dataset.auto)){g.value=t.value;g.dataset.auto=1}}if(t.dataset.cf==='goal')delete t.dataset.auto});
 box.addEventListener('change',e=>{const t=e.target;if(t.id==='dxDate'){if(!lead())return;const v=okDate(t.value)&&t.value<=today()?t.value:today();st().date=v;dryDraft[rid]={};dryRoomRender(rid,true)}
  if(t.id==='dxTaken')st().taken=t.value;if(t.id==='dxMat')st().mat=t.value;if(t.id==='dxMeter')st().meter=t.value});
 box.addEventListener('click',e=>{const b=e.target.closest('button');const svg=e.target.closest('#dxSk svg');
  const svg2=e.target.closest('#dxSk2 svg');if(svg2&&!b){const id=st().place;const pt=svg2.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg2.getScreenCTM().inverse());guard(async()=>{try{await db.doc(`projects/${pid}/points/${id}`).update({x:Math.round(q.x/MCELL*2)/2,y:Math.round(q.y/MCELL*2)/2});st().place=null;dryRoomRender(rid,true)}catch(er){$('#dxPlaceMsg').textContent='Could not save: '+(er?.message||er)}});return}
  if(svg&&!b){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());st().pos=[Math.round(q.x/MCELL*2)/2,Math.round(q.y/MCELL*2)/2];const keep={...st()};box.querySelector('#dxAddF').outerHTML=addPtForm(rOf(rid),keep);return}
  if(!b)return;
  if(b.dataset.eq){const tid=b.dataset.eq,dl=num(b.dataset.d);guard(()=>eqChange(rKey(rid),rOf(rid).zoneId,rid,tid,dl,st().date))}
  if(b.id==='dxAdd'){Object.assign(st(),{add:true,pos:null,mat:'Drywall',meter:'Pinless REL',ref:'',goal:'',first:''});dryRoomRender(rid,true);$('#dxAddF')?.scrollIntoView({block:'nearest'})}
  if(b.dataset.pplace){st().place=b.dataset.pplace;st().add=false;dryRoomRender(rid,true);$('#dxPlaceF')?.scrollIntoView({block:'nearest'});return}
  if(b.dataset.ptfs!==undefined){const r=rOf(rid),sk=roomSketch(r);if(!sk)return;const id=st().place,p=id?points.find(x=>x.id===id):null;
   if(p)ptFull({r,sk,n:p.n,title:`Point ${p.n} (${curSeg(p).mat||''})`,pos:p.x==null?null:[num(p.x),num(p.y)],done:q=>new Promise((res,rej)=>guard(async()=>{try{await db.doc(`projects/${pid}/points/${id}`).update({x:q[0],y:q[1]});st().place=null;dryRoomRender(rid,true);res()}catch(er){rej(er)}}))});
   else ptFull({r,sk,n:ptsOf(rid).reduce((m,x)=>Math.max(m,num(x.n)),0)+1,title:'New reading point',pos:st().pos,done:q=>{st().pos=q;const f=box.querySelector('#dxAddF');if(f)f.outerHTML=addPtForm(rOf(rid),{...st()})}});return}
  if(b.id==='dxPlaceX'){st().place=null;dryRoomRender(rid,true);return}
  if(b.id==='dxAddX'){st().add=false;dryRoomRender(rid,true)}
  if(b.id==='dxAddOk')guard(async()=>{const s=st();const r=rOf(rid);const goal=$('#dxGoal').value.trim()||$('#dxRef').value.trim();if(goal===''||isNaN(+goal)){$('#dxAddMsg').textContent='Enter the reference reading or a dry goal.';return}
   const sk=roomSketch(r);
   const n=ptsOf(rid).reduce((m,p)=>Math.max(m,num(p.n)),0)+1;const pid2=nid();
   try{await db.doc(`projects/${pid}/points/${pid2}`).set({roomId:rid,zoneId:sk?sk.zid:r.zoneId,n,x:s.pos?s.pos[0]:null,y:s.pos?s.pos[1]:null,segs:[{mat:$('#dxMat').value,meter:$('#dxMeter').value,ref:$('#dxRef').value.trim(),goal:num(goal),from:s.date}],closed:null,at:Date.now(),by:me.id||null});
    const f=$('#dxFirst').value.trim();if(f!==''&&!isNaN(+f))setPath(dr(),'pts.'+pid2,f);
    const mat=$('#dxMat').value;logAct(zOf(r.zoneId),r,'reading',`Reading point ${n} added: ${mat}`);setTimeout(()=>dryRoomRender(rid,true),250);s.add=false;if(f!==''&&!isNaN(+f))await saveReads(rid);else dryRoomRender(rid,true)}catch(er){err(er)}});
  if(b.dataset.pcut){st().cut=b.dataset.pcut;dryRoomRender(rid,true)}
  if(b.dataset.cfx){st().cut=null;dryRoomRender(rid,true)}
  if(b.dataset.cfok)guard(async()=>{const p=points.find(x=>x.id===b.dataset.cfok);if(!p)return;const f=b.closest('.panel');const g=k=>f.querySelector(`[data-cf="${k}"]`)?.value?.trim()??'';const date=okDate(g('date'))&&g('date')<=today()?g('date'):today();const mode=f.querySelector('input[type=radio]:checked')?.value;const r=rOf(rid);const old=curSeg(p).mat;
   try{if(mode==='none'){await db.doc(`projects/${pid}/points/${p.id}`).update({closed:date});logAct(zOf(r.zoneId),r,'reading',`Point ${p.n} ${old} cut out, not replaced`)}
    else{const goal=g('goal')||g('ref');if(goal===''||isNaN(+goal)){msg('Enter the reference reading or a dry goal for the new material.');return}
     await db.doc(`projects/${pid}/points/${p.id}`).update({segs:[...(p.segs||[]),{mat:g('mat'),meter:g('meter'),ref:g('ref'),goal:num(goal),from:date}],closed:null});
     logAct(zOf(r.zoneId),r,'reading',`Point ${p.n} ${old} cut out, now reading ${g('mat')}`);
     if(g('first')!==''&&!isNaN(+g('first'))){st().date=date;setPath(dr(),'pts.'+p.id,g('first'));st().cut=null;await saveReads(rid);return}}
    st().cut=null;dryRoomRender(rid,true)}catch(er){err(er)}});
  if(b.dataset.pundo)guard(async()=>{try{await db.doc(`projects/${pid}/points/${b.dataset.pundo}`).update({closed:null})}catch(er){err(er)}});
  if(b.id==='dxSave')guard(()=>saveReads(rid));
  if(b.id==='dxMarkDry')guard(async()=>{const r=rOf(rid);try{await db.doc(`projects/${pid}/rooms/${rid}`).update({dry:'alldry',dryAt:today(),dryBy:me.id||null});logAct(zOf(r.zoneId),r,'dry','Drying: All Dry (all reading points dry)');$('#dxAllDry').innerHTML=''}catch(er){err(er)}});
 });
 async function saveReads(rid){const s=st(),d=s.date,key=rKey(rid),r=rOf(rid),D=dr();const nm=await myName();const taken=($('#dxTaken')?.value)||s.taken||nm;
  const doc={date:d,key,roomId:rid,zoneId:r.zoneId,at:Date.now(),by:me.id||null,byName:nm,taken,enteredBy:(taken!==nm||d!==today())?nm:''};
  const clean=o=>{const x={};for(const[k,v]of Object.entries(o||{}))if(v&&typeof v==='object'){const c=clean(v);if(Object.keys(c).length)x[k]=c}else if(v!==''&&v!=null&&!isNaN(+v))x[k]=num(v);return x};
  const c=clean(D);if(c.atm)doc.atm=c.atm;if(c.exh)doc.exh=c.exh;if(c.pts)doc.pts=c.pts;
  if(!doc.atm&&!doc.exh&&!doc.pts&&!realRead(d,key)){msg('Enter at least one reading first.');return}doc.skip=null;
  const id=`${d}_${key}`;try{if(readOf(d,key))await db.doc(`projects/${pid}/reads/${id}`).update(doc);else await db.doc(`projects/${pid}/reads/${id}`).set(doc);
   const np=Object.keys(c.pts||{}).length;logAct(zOf(r.zoneId),r,'reading',`Readings saved${d!==today()?' for '+sd(d):''}: ${np} point${np===1?'':'s'}${c.atm?.t?`, room ${c.atm.t}°F ${c.atm.rh??''}%`:''}${taken!==nm?' (taken by '+taken+')':''}`);
   dryDraft[rid]={};msg('');dryRoomRender(rid,true);setTimeout(()=>dryRoomRender(rid,true),250);
   setTimeout(()=>{const cnt=roomPtCounts(rid,d);const rr=rOf(rid);if(cnt.open>0&&cnt.dry===cnt.open&&dryStage(rr)!=='alldry'&&canW){const el=$('#dxAllDry');if(el)el.innerHTML=`<div class="note" style="margin-top:8px"><b>Every reading point is dry.</b> Mark ${esc(rr.name)} All Dry?<div class="row" style="margin-top:6px"><button type="button" class="pri" id="dxMarkDry">Mark All Dry</button></div></div>`}},300)}catch(er){err(er)}}
}
async function eqChange(key,zid,rid,tid,delta,d){d=okDate(d)?d:today();const t=eqTypes().find(x=>x.id===tid);if(!t)return;if(delta<0&&running(key,tid,d)<=0)return;const nm=await myName();const tot0=rid?roomEq(rid):0;
 try{await db.collection(`projects/${pid}/equip`).add({key,zoneId:zid||null,roomId:rid||null,type:tid,delta,date:d,at:Date.now(),by:me.id||null,byName:nm});
  logAct(zOf(zid),rid?rOf(rid):null,'equip',`${delta>0?'Placed':'Removed'} ${Math.abs(delta)} ${t.name}${d!==today()?' on '+sd(d):''}`);if(rid&&!isMgr&&d===today())await autoDry(rid,tot0,delta)}catch(e){if(tab==='crew'&&!dlg.open)throw e;msg('Could not save: '+(e?.message||e?.code||e))}}

/* ---------- zone: zone equipment, desiccant outlet, HVAC ---------- */
function zonePanelHTML(zid,d,full){const z=zOf(zid);if(!z||!dryAny())return'';const key=zKey(zid);const rd=readOf(d,key);const dr=dryDraft[key]||(dryDraft[key]={});const val=p=>{const dv=getPath(dr,p);return dv!==undefined?dv:getPath(rd,p)};
 const zt=eqTypes().filter(t=>t.scope==='zone');const on=z.hvacOn!==false;
 let h=`<div class="box" data-zone="${esc(zid)}"><div class="lb">${esc((z.floor?z.floor+' · '+z.name:z.name).toUpperCase())}</div>`;
 if(eqOn())h+=zt.map(t=>{const n=running(key,t.id,d);return`<div class="eqr"><div><b>${esc(t.name)}</b>${n?`<div class="xs mut">${esc(lotSince(eqLots(key,t.id,d)))}</div>`:''}</div>${stp(n,`data-zeq="${esc(t.id)}"`,!canW)}</div>`}).join('');
 if(rdOn()){for(const x of dehus(key,'des',d))h+=`<div class="lb" style="margin-top:8px">${esc(x.label.toUpperCase())} OUTLET</div>`+thBox('','des.'+x.k,{t:val('des.'+x.k+'.t'),rh:val('des.'+x.k+'.rh')},'').replace('<div class="box"><div class="lb"></div>','<div>');
  h+=`<div class="eqr"><div><b>HVAC</b> ${isMgr&&canW?`<input data-hvn value="${esc(z.hvacName||'')}" placeholder="System name" style="width:120px;padding:4px 6px;font-size:13px">`:`<span class="xs mut">${esc(z.hvacName||'')}</span>`}</div><label class="sw" style="padding:0;border:0;gap:6px;font-size:12px;font-weight:700;margin:0">${on?'Running':'Off'}<input type="checkbox" data-hvon ${on?'checked':''} ${canW?'':'disabled'} class="tgi" aria-label="HVAC running"></label></div>
  ${on?thBox('','hv',{t:val('hv.t'),rh:val('hv.rh')},'').replace('<div class="box"><div class="lb"></div>','<div>').replace('Temp °F','Supply °F'):'<div class="y">System off. No reading needed until it’s switched back on.</div>'}
  ${canW?`<div class="row" style="justify-content:flex-end;margin-top:8px;gap:8px">${!realRead(d,key)&&!skipOf(d,key)?skipBtn('z',zid,d,'No readings for this zone'):''}<button type="button" data-zsave="${esc(zid)}">Save zone readings</button></div>`:''}${skipNote(d,key,true)}`}
 return h+'</div>'}
function bindZonePanels(root,getDate){const err=e=>msg('Could not save: '+(e?.message||e?.code||e));
 root.addEventListener('input',e=>{const t=e.target;const bx=t.closest('[data-zone]');if(!bx||!t.dataset.th)return;const key=zKey(bx.dataset.zone);const dr=dryDraft[key]||(dryDraft[key]={});setPath(dr,t.dataset.th,t.value);const pre=t.dataset.th.replace(/\.(t|rh)$/,'');const g=gppOf(bx.querySelector(`[data-th="${pre}.t"]`)?.value,bx.querySelector(`[data-th="${pre}.rh"]`)?.value);const el=bx.querySelector(`[data-gpp="${pre}"]`);if(el)el.textContent=g??'–'});
 root.addEventListener('change',async e=>{const t=e.target;const bx=t.closest('[data-zone]');if(!bx)return;const zid=bx.dataset.zone;
  if(t.matches('[data-hvon]')){if(!canW)return;try{await db.doc(`projects/${pid}/zones/${zid}`).update({hvacOn:t.checked});logAct(zOf(zid),null,'reading',`HVAC ${t.checked?'switched on':'marked off'}`)}catch(er){err(er)}}
  if(t.matches('[data-hvn]')&&isMgr){try{await db.doc(`projects/${pid}/zones/${zid}`).update({hvacName:t.value.trim()})}catch(er){err(er)}}});
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const bx=b.closest('[data-zone]');if(!bx)return;const zid=bx.dataset.zone,key=zKey(zid),d=getDate();
  if(b.dataset.zeq){await eqChange(key,zid,null,b.dataset.zeq,num(b.dataset.d),d)}
  if(b.dataset.zsave){const z=zOf(zid);const nm=await myName();const D=dryDraft[key]||{};const clean=o=>{const x={};for(const[k,v]of Object.entries(o||{}))if(v&&typeof v==='object'){const c=clean(v);if(Object.keys(c).length)x[k]=c}else if(v!==''&&v!=null&&!isNaN(+v))x[k]=num(v);return x};const c=clean(D);
   const doc={date:d,key,zoneId:zid,at:Date.now(),by:me.id||null,byName:nm,taken:nm,enteredBy:d!==today()?nm:'',hvOff:z.hvacOn===false,skip:null};if(c.hv&&z.hvacOn!==false)doc.hv=c.hv;if(c.des)doc.des=c.des;
   try{const id=`${d}_${key}`;if(readOf(d,key))await db.doc(`projects/${pid}/reads/${id}`).update(doc);else await db.doc(`projects/${pid}/reads/${id}`).set(doc);dryDraft[key]={};logAct(z,null,'reading',`Zone readings saved${d!==today()?' for '+sd(d):''}${z.hvacOn===false?' (HVAC off)':''}`);msg('');if(document.activeElement)document.activeElement.blur();renderAll();setTimeout(()=>{dryZoneRender(zid,true);if(tab==='dry')renderDry(true)},250)}catch(er){err(er)}}});
}
function dryZoneRender(zid,force){const box=$('#zdDryX');if(!box||!dryAny())return;if(!force&&box.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;box.innerHTML=`<div class="panel dk"><h3 style="margin:0 0 8px">Zone equipment and HVAC · today</h3><div class="atm" style="grid-template-columns:1fr">${zonePanelHTML(zid,today())}</div></div>`}
function dryZoneBind(zid){const box=$('#zdDryX');if(box)bindZonePanels(box,()=>today())}

/* ---------- Drying tab ---------- */
let dryJobDate='';
function renderDry(force){const el=$('#dryBody');if(!el)return;if(!dryAny()){el.innerHTML='<p class="mut">Equipment and readings are off for this job. A manager can turn them on in Setup.</p>';return}
 if(!force&&el.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;if(force&&el.contains(document.activeElement))document.activeElement.blur();const d=dryJobDate||today();
 const ts=eqTypes();let h='';
 if(eqOn()){h+=`<div class="kpis">${ts.map(t=>{const n=allKeys().reduce((s,k)=>s+running(k,t.id),0),ed=allKeys().reduce((s,k)=>s+eqDays(k,t.id),0);return`<div class="kpi"><span class="sm mut">${esc(t.name)}s running</span><b>${n}</b><span class="xs mut">${ed} equip-days${t.scope==='zone'?' · by zone':''}</span></div>`}).join('')}</div>`}
 if(rdOn()){const miss=rooms.filter(r=>needReadToday(r.id));const zmiss=zones.filter(z=>z.hvacOn!==false&&!readOf(today(),zKey(z.id))&&(zRooms(z.id).some(r=>roomActive(r.id))));const jmiss=!readOf(today(),'job');
  {const gs=gppStalls(),df=dehuFails();if(gs.length||df.length)h+=`<div class="note" style="margin-bottom:12px;border-left:4px solid #b3261e">${gs.map(x=>`<div><b>${esc(gppStallText(x))}.</b> Check the dehus, HVAC, and doors or windows left open.</div>`).join('')}${dehuFailHTML(df)}</div>`}
  if(miss.length||jmiss||zmiss.length)h+=`<div class="note" style="margin-bottom:16px">${miss.length?`<b>${miss.length} room${miss.length===1?'':'s'} still need${miss.length===1?'s':''} today’s readings:</b> ${miss.map(r=>esc(r.name)+' ('+esc(zOf(r.zoneId)?.name||'')+')').join(', ')}. `:''}${jmiss?'<b>Outside and reference</b> not taken today. ':''}${zmiss.length?`<b>Zone readings</b> missing: ${zmiss.map(z=>esc(z.name)).join(', ')}.`:''}</div>`;
  const jr=readOf(d,'job');const dr=dryDraft.job||(dryDraft.job={});const val=p=>{const dv=getPath(dr,p);return dv!==undefined?dv:getPath(jr,p)};
  h+=`<div class="panel" id="dxJob"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Job readings · ${d===today()?'today':esc(sd(d))}</h3>${isMgr&&canW?`<label style="margin:0" class="sm">Readings for <input type="date" id="dxJDate" value="${esc(d)}" max="${today()}" style="width:auto"></label>`:'<span class="xs mut">Taken once a day for the whole job</span>'}</div>
  <div class="atm" style="grid-template-columns:repeat(auto-fit,minmax(260px,360px))">${thBox('OUTSIDE (CONTROL)','out',{t:val('out.t'),rh:val('out.rh')},'')}${thBox('UNAFFECTED AREA (REFERENCE)','ref',{t:val('ref.t'),rh:val('ref.rh')},'')}</div>
  ${canW?`<div class="row" style="justify-content:flex-end;margin-top:8px;gap:8px">${isMgr&&!realRead(d,'job')&&!skipOf(d,'job')?skipBtn('j','',d,'No readings '+(d===today()?'today':'for '+sd(d))+' for the whole job'):''}<button type="button" class="pri" id="dxJSave">Save job readings</button></div>`:''}${skipNote(d,'job',isMgr)}${jr&&!jr.skip?.why?`<p class="xs mut" style="margin:6px 0 0">Saved by ${esc(jr.taken||jr.byName||'')}${jr.enteredBy&&jr.enteredBy!==jr.taken?` (entered by ${esc(jr.enteredBy)})`:''}.</p>`:''}</div>`}
 const zs=sortBy(zones);
 if(zs.length&&(eqOn()&&ts.some(t=>t.scope==='zone')||rdOn()))h+=`<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Zone equipment and HVAC · ${d===today()?'today':esc(sd(d))}</h3><span class="xs mut">Equipment that serves a whole zone, plus the zone’s HVAC</span></div><div class="atm" id="dxZones" style="grid-template-columns:repeat(auto-fit,minmax(280px,420px))">${zs.map(z=>zonePanelHTML(z.id,d)).join('')}</div></div>`;
 const rt=ts.filter(t=>t.scope!=='zone'),zt=ts.filter(t=>t.scope==='zone');
 h+=`<div class="panel" style="overflow-x:auto"><table class="drt"><thead><tr><th>Zone / room</th>${eqOn()?'<th>Equipment running</th>':''}${rdOn()?'<th>Room GPP</th><th>Dehu exhaust GPP (each)</th><th>Points dry</th><th>Today’s readings</th>':''}</tr></thead><tbody>`;
 for(const z of zs){const rs=zRooms(z.id);const zr=readOf(today(),zKey(z.id));const zrun=runSummary(zKey(z.id),zt);
  const pc=rs.map(r=>roomPtCounts(r.id)).reduce((a,c)=>({dry:a.dry+c.dry,open:a.open+c.open}),{dry:0,open:0});const zm=rs.filter(r=>needReadToday(r.id)).length;
  h+=`<tr class="z"><td>${esc(z.floor?z.floor+' · '+z.name:z.name)}</td>${eqOn()?`<td>${esc(runSummary(null,[],0)||'')}${esc(rs.length?ts.filter(t=>t.scope!=='zone').map(t=>[t,rs.reduce((s,r)=>s+running(rKey(r.id),t.id),0)]).filter(x=>x[1]).map(([t,n])=>n+' '+eqShort(t)).join(', '):'')}${zrun?esc(' + zone: '+zrun):''}</td>`:''}${rdOn()?`<td>${z.hvacOn===false?'HVAC off':zr?.hv?'HVAC '+(gppOf(zr.hv.t,zr.hv.rh)??'–'):''}</td><td></td><td>${pc.open?pc.dry+' of '+pc.open:''}</td><td class="${zm?'miss':''}">${zm?zm+' room'+(zm===1?'':'s')+' missing':'All done'}</td>`:''}</tr>`;
  for(const r of rs){const rd=readOf(today(),rKey(r.id));const pc2=roomPtCounts(r.id);const run=runSummary(rKey(r.id),rt);const act=roomActive(r.id);
   h+=`<tr><td>&nbsp;&nbsp;&nbsp;<button type="button" class="lnk" data-dxr="${esc(r.id)}">${esc(r.name)}</button></td>${eqOn()?`<td>${esc(run||'–')} ${canW?`<button type="button" class="lnk xs" data-dxr="${esc(r.id)}">Edit</button>`:''}</td>`:''}${rdOn()?`<td>${rd?.atm?gppOf(rd.atm.t,rd.atm.rh)??'–':'–'}</td><td>${rd?.exh?Object.values(rd.exh).map(x=>gppOf(x.t,x.rh)??'–').join(' · '):'–'}</td><td>${pc2.all?pc2.dry+' of '+pc2.open+(pc2.gone?` (${pc2.gone} cut out)`:''):'–'}</td><td class="${needReadToday(r.id)?'miss':''}">${needReadToday(r.id)?'Missing':skipOf(today(),rKey(r.id))?'<span class="mut">None: '+esc(skipTxt(skipOf(today(),rKey(r.id))))+'</span>':rd?'Done':act?'–':'No equipment or points'}</td>`:''}</tr>`}}
 h+=`</tbody></table><div class="row" style="margin-top:12px"><button type="button" class="pri" id="dxReport">Dry Report (print or PDF)</button>${isMgr&&eqOn()?'<button type="button" id="dxCsv">Equipment-days CSV</button>':''}<span class="xs mut">Equipment placed and removed by date, every reading, and the moisture maps.${P.dryFinal?' A final copy was saved when the job was marked Completed (see Documents).':' A final copy saves when the job is marked Completed.'}</span></div><p class="xs" id="dxCsvMsg" style="margin:6px 0 0"></p></div>`;
 el.innerHTML=h}
function bindDryTab(){const el=$('#dryBody');if(!el||el.dataset.b)return;el.dataset.b=1;bindZonePanels(el,()=>dryJobDate||today());
 el.addEventListener('input',e=>{const t=e.target;if(!t.dataset.th||t.closest('[data-zone]'))return;const dr=dryDraft.job||(dryDraft.job={});setPath(dr,t.dataset.th,t.value);const pre=t.dataset.th.replace(/\.(t|rh)$/,'');const g=gppOf(el.querySelector(`#dxJob [data-th="${pre}.t"]`)?.value,el.querySelector(`#dxJob [data-th="${pre}.rh"]`)?.value);const x=el.querySelector(`#dxJob [data-gpp="${pre}"]`);if(x)x.textContent=g??'–'});
 el.addEventListener('change',e=>{if(e.target.id==='dxJDate'&&isMgr){const v=e.target.value;dryJobDate=okDate(v)&&v<=today()?v:'';dryDraft.job={};for(const z of zones)dryDraft[zKey(z.id)]={};e.target.blur();renderDry()}});
 el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.dxr)roomDlg(b.dataset.dxr);
  if(b.id==='dxReport')printDry();
  if(b.id==='dxJSave'){const d=dryJobDate||today();const nm=await myName();const D=dryDraft.job||{};const doc={date:d,key:'job',at:Date.now(),by:me.id||null,byName:nm,taken:nm,enteredBy:d!==today()?nm:'',skip:null};for(const k of['out','ref']){const t=D[k]?.t??readOf(d,'job')?.[k]?.t,rh=D[k]?.rh??readOf(d,'job')?.[k]?.rh;if(t!==''&&t!=null&&rh!==''&&rh!=null&&!isNaN(+t)&&!isNaN(+rh))doc[k]={t:num(t),rh:num(rh)}}
   if(!doc.out&&!doc.ref){msg('Enter the outside or reference reading first.');return}
   try{const id=`${d}_job`;if(readOf(d,'job'))await db.doc(`projects/${pid}/reads/${id}`).update(doc);else await db.doc(`projects/${pid}/reads/${id}`).set(doc);dryDraft.job={};logAct(null,null,'reading',`Job readings saved${d!==today()?' for '+sd(d):''}`);msg('');renderDry(true);setTimeout(()=>renderDry(true),250)}catch(er){msg('Could not save: '+(er?.message||er?.code||er))}}});
}

/* ---------- Setup ---------- */
function renderDrySetup(){const el=$('#dryxSetup');if(!el)return;if(!isMgr||!P){el.innerHTML='';return}if(el.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&document.activeElement.type==='text')return;const ts=eqTypes();
 el.innerHTML=`<div class="panel" style="margin-top:16px;max-width:620px"><h3 style="margin-top:0">Drying equipment and readings</h3>
 <label class="sw"><div><b>Track equipment on this job</b><div class="xs mut">Place and remove equipment by room or zone. Totals and equipment-days.</div></div><input type="checkbox" class="tgi" data-dset="eqOn" ${P.eqOn?'checked':''}></label>
 <label class="sw"><div><b>Take readings on this job</b><div class="xs mut">Atmospheric and moisture readings by room, plus outside, reference and HVAC.</div></div><input type="checkbox" class="tgi" data-dset="rdOn" ${P.rdOn?'checked':''}></label>
 <p class="xs mut" style="margin:6px 0 12px">Turned off, that part is hidden everywhere on this job: rooms, zones, the Drying tab and the Stakeholder View. Nothing is deleted.</p>
 <div class="eqtypes"><b class="sm">Equipment types</b><p class="xs mut" style="margin:2px 0 8px">Room: placed in each room. Zone: serves a whole zone, like a trailer desiccant or heater.</p>
 ${ts.map(t=>`<div class="r"><input type="text" data-tn="${esc(t.id)}" value="${esc(t.name)}" aria-label="Equipment type name">${eqKind(t)==='dehu'?`<input data-tppd="${esc(t.id)}" type="number" min="0" value="${esc(t.ppd||'')}" placeholder="Pints/day" title="AHAM pints/day rating, for equipment suggestions" aria-label="${esc(t.name)} pints per day rating" style="width:96px;flex:none">`:''}<div class="seg" role="group" style="flex:none">${['room','zone'].map(s=>`<button type="button" data-ts="${esc(t.id)}" data-v="${s}" aria-pressed="${(t.scope||'room')===s}">${s==='room'?'Room':'Zone'}</button>`).join('')}</div><button type="button" data-tdel="${esc(t.id)}" aria-label="Remove ${esc(t.name)}">×</button></div>`).join('')}
 <div class="row" style="gap:6px"><input type="text" id="dxNewT" placeholder="New equipment type" style="flex:1 1 180px;width:auto"><button type="button" id="dxAddT">+ Add equipment type</button></div></div>
 <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><b class="sm">On the Stakeholder View</b>
 <label class="row" style="gap:8px;margin-top:8px;font-weight:500"><input type="checkbox" data-dset="skShowEq" ${P.skShowEq?'checked':''} style="width:auto"> Show equipment running</label>
 <label class="row" style="gap:8px;font-weight:500"><input type="checkbox" data-dset="skShowRd" ${P.skShowRd?'checked':''} style="width:auto"> Show moisture and atmospheric readings (and reading points on the maps)</label>
 <label class="row" style="gap:8px;font-weight:500"><input type="checkbox" data-dset="skipInCust" ${P.skipInCust!==false?'checked':''} style="width:auto"> Show "No readings" reasons in the customer daily email (always in the internal one)</label>
 <label class="row" style="gap:8px;font-weight:500"><input type="checkbox" data-dset="dryRepShare" ${P.dryRepShare?'checked':''} style="width:auto"> Let the customer open the Dry Report from the Stakeholder View (and offer a link in the weekly recap)</label>
 <div style="margin-top:8px"><span class="sm">Detail</span><div class="seg" role="group" style="margin-top:4px">${[['zone','Zone totals only'],['room','Break out by room']].map(([k,l])=>`<button type="button" data-skd="${k}" aria-pressed="${(P.skDetail||'zone')===k}">${l}</button>`).join('')}</div></div>
 <p class="xs" id="dxSetMsg" style="margin:8px 0 0"></p></div>`}
function bindDrySetup(){const el=$('#dryxSetup');if(!el||el.dataset.b)return;el.dataset.b=1;const up=async o=>{if(!isMgr)return;try{await db.doc('projects/'+pid).update(o);$('#dxSetMsg').textContent='Saved.'}catch(e){$('#dxSetMsg').textContent='Could not save: '+(e?.message||e)}};
 const setTypes=ts=>up({eqTypes:ts.map(t=>({id:t.id,name:t.name,scope:t.scope||'room',...(num(t.ppd)>0?{ppd:num(t.ppd)}:{})}))});
 el.addEventListener('change',e=>{const t=e.target;if(t.dataset.dset)up({[t.dataset.dset]:t.checked});
  if(t.dataset.tn){const v=t.value.trim();if(!v)return;setTypes(eqTypes().map(x=>x.id===t.dataset.tn?{...x,name:v}:x))}if(t.dataset.tppd){const v=num(t.value);setTypes(eqTypes().map(x=>x.id===t.dataset.tppd?{...x,ppd:v>0?v:null}:x))}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ts)setTypes(eqTypes().map(x=>x.id===b.dataset.ts?{...x,scope:b.dataset.v}:x));
  if(b.dataset.tdel){if(allKeys().some(k=>running(k,b.dataset.tdel)>0)){$('#dxSetMsg').textContent='That equipment is still running on this job. Remove it from the rooms first.';return}if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Remove?';return}setTypes(eqTypes().filter(x=>x.id!==b.dataset.tdel))}
  if(b.id==='dxAddT'){const v=$('#dxNewT').value.trim();if(!v)return;setTypes([...eqTypes(),{id:'t'+nid(),name:v,scope:/desic|heater/i.test(v)?'zone':'room'}])}
  if(b.dataset.skd)up({skDetail:b.dataset.skd})});
 el.addEventListener('keydown',e=>{if(e.target.id==='dxNewT'&&e.key==='Enter'){e.preventDefault();$('#dxAddT').click()}});
}

/* ---------- Stakeholder View ---------- */
function dryStakeHTML(){const se=eqOn()&&P?.skShowEq,sr=rdOn()&&P?.skShowRd;if(!se&&!sr)return'';const byRoom=P.skDetail==='room';const ts=eqTypes();
 const tot=ts.map(t=>[t,allKeys().reduce((s,k)=>s+running(k,t.id),0)]).filter(x=>x[1]);const jr=readOf(today(),'job')||reads.filter(x=>x.key==='job').sort((a,b)=>a.date<b.date?1:-1)[0];
 const zs=sortBy(zones);const hv=zs.map(z=>`${z.name}: ${z.hvacOn===false?'off':'running'}`).join(', ');
 let rows='';const eqOf=keys=>ts.map(t=>[t,keys.reduce((s,k)=>s+running(k,t.id),0)]).filter(x=>x[1]).map(([t,n])=>n+' '+eqShort(t)).join(', ')||'–';
 const gppR=rid=>{const r=reads.filter(x=>x.key===rKey(rid)&&x.atm).sort((a,b)=>a.date<b.date?1:-1)[0];return r?gppOf(r.atm.t,r.atm.rh):null};
 for(const z of zs){const rs=zRooms(z.id);const pc=rs.map(r=>roomPtCounts(r.id)).reduce((a,c)=>({dry:a.dry+c.dry,open:a.open+c.open}),{dry:0,open:0});const gs=rs.map(r=>gppR(r.id)).filter(x=>x!=null);
  if(byRoom){const vis=rs.filter(r=>roomActive(r.id)||roomPtCounts(r.id).all);if(!vis.length&&!runSummary(zKey(z.id),ts.filter(t=>t.scope==='zone')))continue;rows+=`<tr class="z"><td colspan="4">${esc(z.floor?z.floor+' · '+z.name:z.name)}${se&&runSummary(zKey(z.id),ts.filter(t=>t.scope==='zone'))?' · zone equipment: '+esc(runSummary(zKey(z.id),ts.filter(t=>t.scope==='zone'))):''}</td></tr>`;
   for(const r of rs){const c=roomPtCounts(r.id);const g=gppR(r.id);if(!roomActive(r.id)&&!c.all)continue;rows+=`<tr><td>&nbsp;&nbsp;&nbsp;${esc(r.name)}</td>${se?`<td>${esc(eqOf([rKey(r.id)]))}</td>`:''}${sr?`<td>${c.open?c.dry+' of '+c.open+(c.open&&c.dry===c.open?' ✓':''):'–'}</td><td>${g??'–'}</td>`:''}</tr>`}}
  else rows+=`<tr><td>${esc(z.floor?z.floor+' · '+z.name:z.name)}</td>${se?`<td>${esc(eqOf([...rs.map(r=>rKey(r.id)),zKey(z.id)]))}</td>`:''}${sr?`<td>${pc.open?pc.dry+' of '+pc.open:'–'}</td><td>${gs.length?Math.round(gs.reduce((a,b)=>a+b,0)/gs.length)+' avg':'–'}</td>`:''}</tr>`}
 return`<div data-sec="drying"><h3>Drying</h3><div class="panel">${se?`<p class="sm" style="margin-top:0"><b>Running now:</b> ${tot.length?esc(tot.map(([t,n])=>n+' '+(/^[A-Z]{2,}/.test(t.name)?t.name:t.name.toLowerCase())+(n===1?'':'s')).join(', ')):'no equipment'}.`:'<p class="sm" style="margin-top:0">'} ${sr&&jr?.out?`<span class="mut">Outside ${esc(sd(jr.date))}: ${esc(jr.out.t)}°F, ${esc(jr.out.rh)}%, ${gppOf(jr.out.t,jr.out.rh)??'–'} GPP. HVAC: ${esc(hv)}.</span>`:''}</p>
 <div style="overflow-x:auto"><table class="drt"><thead><tr><th>${byRoom?'Room':'Zone'}</th>${se?'<th>Equipment running</th>':''}${sr?'<th>Moisture points dry</th><th>Room air GPP</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>
 ${rdOn()&&P.dryRepShare?'<div style="margin-top:10px"><button type="button" data-dxprint>Dry Report (print or PDF)</button></div>':''}<p class="xs mut" style="margin:8px 0 0">${sr?'A moisture point is dry when its reading matches the unaffected (reference) reading for that material. ':''}${se?'AM = air mover, AFD = air scrubber.':''}</p></div></div>`}

/* ---------- flags, Schedule C check, email lines, CSV ---------- */
const eqRunOn=d=>eqOn()&&allKeys().some(k=>eqTypes().some(t=>running(k,t.id,d)>0));
function dryFlags(r){const f=[];if(!dryAny())return f;const rid=r.id;
 if(eqOn()&&rdOn()){const c=roomPtCounts(rid);const n=eqTypes().filter(t=>t.scope!=='zone').reduce((s,t)=>s+running(rKey(rid),t.id),0);if(c.open&&c.dry===c.open&&n)f.push('Dry, equipment still set')}
 if(needReadToday(rid)&&dayType(today())!=='equip')f.push('No readings today');if(dehuFails().some(x=>x.r&&x.r.id===rid))f.push('Dehu not drying the air');return f}
function eqDayIssues(){if(!eqOn()||!isMgr)return{miss:[],eqd:[]};const miss=[],eqd=[],t=today();let d=addDays(t,-13);if(okDate(P.start)&&P.start>d)d=P.start;
 for(;d<=t;d=addDays(d,1)){if(!eqRunOn(d))continue;const crew=signins.some(s=>s.date===d&&entriesOf(s).length);
  if(d<t&&reqState(d,REQ[2])==='miss')miss.push(d);if(!crew&&P.dayType?.[d]==='work'&&d<t)eqd.push(d)}return{miss,eqd}}
function renderEqNote(){const el=$('#bEqNote');if(!el)return;const{miss,eqd}=eqDayIssues();const gs=gppStalls(),ml=mailLate(),df=dehuFails();if(!miss.length&&!eqd.length&&!gs.length&&!ml&&!df.length){el.innerHTML='';return}
 el.innerHTML=`<div class="note" style="border-left:4px solid var(--org,#f47b20)">${miss.length?`<div><b>Schedule C missing</b> for ${esc(list(miss.map(sd)))}. Equipment was on site ${miss.length>1?'those days':'that day'}. <button type="button" class="lnk" data-eqn="paper">Open Schedules</button></div>`:''}${ml?`<div><b>Today's daily update email hasn't been sent.</b> <button type="button" class="lnk" data-eqn="update">Open Daily update</button></div>`:''}${gs.map(x=>`<div style="margin-top:4px"><b>${esc(gppStallText(x))}.</b> Check the dehus, HVAC, and doors or windows left open.</div>`).join('')}${dehuFailHTML(df)}${eqd.map(d=>`<div style="margin-top:4px"><b>${esc(sd(d))}:</b> equipment on site and no crew signed in, but it's marked a work day. <button type="button" class="lnk" data-eqd="${d}">Make it equipment-only</button></div>`).join('')}</div>`}
document.addEventListener('click',async e=>{const a=e.target.closest?.('[data-eqn],[data-eqd],[data-dxprint],#dxCsv');if(!a)return;
 if(a.dataset.eqn)show(a.dataset.eqn);
 if(a.dataset.eqd&&isMgr){try{await db.doc('projects/'+pid).update({dayType:{[a.dataset.eqd]:'equip'}});logAct(null,null,'day',`${sd(a.dataset.eqd)} set to equipment-only day`)}catch{}}
 if(a.dataset.dxprint!==undefined)printDry();
 if(a.id==='dxCsv')eqCsv()});
function ptLine(rid,d,internal){if(!rdOn())return'';const c=roomPtCounts(rid,d);const sk=skipOf(d,rKey(rid));return(c.open?`<br><span style="color:#1d5fa0">${c.dry} of ${c.open} moisture point${c.open===1?'':'s'} dry</span>`:'')+(sk&&(internal||P.skipInCust!==false)?`<br><span style="color:#5b6661">No readings: ${esc(skipTxt(sk))}</span>`:'')}
function ptJob(d){if(!rdOn())return'';const c=rooms.map(r=>roomPtCounts(r.id,d)).reduce((a,x)=>({dry:a.dry+x.dry,open:a.open+x.open}),{dry:0,open:0});return c.open?`${c.dry} of ${c.open} moisture points dry`:''}
function eqCsvRows(){const out=[['Date','Zone','Area','Equipment type','On site','Placed','Pulled']];const ts=eqTypes();const ds=equipEv.map(e=>e.date).filter(okDate).sort();if(!ds.length)return out;
 const zn=z=>z?(z.floor?z.floor+' - '+z.name:z.name):'';const keys=[...sortBy(zones).flatMap(z=>[[zKey(z.id),z,'Zone equipment'],...zRooms(z.id).map(r=>[rKey(r.id),z,r.name])])];
 for(let d=ds[0];d<=today();d=addDays(d,1))for(const[k,z,a]of keys)for(const t of ts){const n=running(k,t.id,d);const ev=equipEv.filter(e=>e.key===k&&e.type===t.id&&e.date===d);const pl=ev.filter(e=>num(e.delta)>0).reduce((s,e)=>s+num(e.delta),0),pu=ev.filter(e=>num(e.delta)<0).reduce((s,e)=>s-num(e.delta),0);
  const on=n+pu;if(on||pl)out.push([d,zn(z),a,t.name,on,pl||'',pu||''])}
 return out}
async function eqCsv(){const m=$('#dxCsvMsg');if(!isMgr||!P)return;await dlReady;if(!dlNs){m.textContent='Saving files is not available in this view. Open the app in a browser on a computer.';return}
 const rows=eqCsvRows();if(rows.length<2){m.textContent='No equipment has been placed on this job yet.';return}
 const filename=`Field Tracker - ${fileSafe(P.name)} - equipment days ${today()}.csv`;m.textContent='Preparing…';
 try{await dlNs.save({filename,data:'﻿'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')});m.textContent='Saved '+filename+'. Each row is one day; the On site column adds up to equipment-days.'}
 catch(e){const c=e?.code;m.textContent=c==='declined'?'Export cancelled.':'Could not export: '+(e?.message||c||'unknown error')}}

/* ---------- Dry Report ---------- */
function dryReportHTML(final){const ts=eqTypes(),rt=ts.filter(t=>t.scope!=='zone'),zt=ts.filter(t=>t.scope==='zone');const zs=sortBy(zones);const t0=today();
 const head=sub=>`<div class="phead"><div><div class="ptitle">Dry Report</div><div class="psub">${esc(P.name||'')}${P.customer?' · '+esc(P.customer):''} · ${sub}</div></div><div class="plogo"><img src="servpro-logo.png" alt="SERVPRO" width="150" height="32"><div>Team Fox</div></div></div>`;
 const allDates=[...new Set(reads.map(r=>r.date).filter(okDate))].sort();
 const rmsIn=zs.flatMap(z=>zRooms(z.id)).filter(r=>ptsOf(r.id).length||equipEv.some(e=>e.key===rKey(r.id))||reads.some(x=>x.key===rKey(r.id)));
 const dryStart=reads.length||equipEv.length?[...reads.map(r=>r.date),...equipEv.map(e=>e.date)].filter(okDate).sort()[0]:'';
 const done=rooms.filter(r=>dryStage(r)==='alldry').length;
 const fmt=v=>v&&v.t!=null?`${esc(v.t)} / ${esc(v.rh)}% / <b>${gppOf(v.t,v.rh)??'–'}</b>`:'–';
 let p1=`<div class="pdry">${head('Job summary')}<p class="sm"><b>Status:</b> ${final?'Final copy, saved when the job was marked Completed':'Drying in progress'} · printed ${esc(ldate(t0))}</p>
 <table class="ptab"><tr><td><b>Project</b> ${esc(P.name||'')}${P.address?' · '+esc(P.address):''}<br><b>PM</b> ${esc(P.pmName||'–')} · <b>PC</b> ${esc(P.pcName||'–')}</td><td><b>Drying started</b> ${dryStart?esc(ldate(dryStart)):'–'}<br><b>Days</b> ${dryStart?dDiff(dryStart,t0)+1:'–'} · <b>Rooms All Dry</b> ${done} of ${rooms.length}</td></tr></table>`;
 if(eqOn()||equipEv.length){p1+=`<h4>Equipment</h4><table class="ptab"><tr><th>Type</th><th class="n">Running now</th><th class="n">Equipment-days</th></tr>${ts.map(t=>{const n=allKeys().reduce((s,k)=>s+running(k,t.id),0),d=allKeys().reduce((s,k)=>s+eqDays(k,t.id),0);return d?`<tr><td>${esc(t.name)}${t.scope==='zone'?' (zone)':''}</td><td class="n">${n}</td><td class="n">${d}</td></tr>`:''}).join('')}</table><p class="pnote">Equipment-days count the placement day and the pickup day (through today if still running).</p>`;
  const zl=zs.flatMap(z=>zt.flatMap(t=>eqLots(zKey(z.id),t.id).map(l=>({z,t,l}))));if(zl.length)p1+=`<table class="ptab"><tr><th>Zone equipment</th><th>Zone</th><th class="n">Qty</th><th>Placed</th><th>Removed</th><th class="n">Days</th><th class="n">Equip-days</th></tr>${zl.map(({z,t,l})=>`<tr><td>${esc(t.name)}</td><td>${esc(z.name)}</td><td class="n">${l.qty}</td><td>${esc(sd(l.start))}</td><td>${l.end?esc(sd(l.end)):'– (running)'}</td><td class="n">${lotDays(l)}</td><td class="n">${l.qty*lotDays(l)}</td></tr>`).join('')}</table>`}
 p1+=`<h4>Rooms</h4><table class="ptab"><tr><th>Zone</th><th>Room</th><th>Drying start</th><th>All dry</th><th class="n">Points dry</th>${eqOn()?'<th>Running now</th><th class="n">Equip-days</th>':''}<th>Affected F / W / C %</th></tr>${zs.flatMap(z=>zRooms(z.id).map((r,i)=>{const c=roomPtCounts(r.id);const a=typeof roomAff==='function'?roomAff(r):null;return`<tr><td>${i?'':esc(z.name)}</td><td><b>${esc(r.name)}</b></td><td>${r.dryStart?esc(sd(r.dryStart)):'–'}</td><td>${dryStage(r)==='alldry'&&r.dryAt?`<span class="ok">${esc(sd(r.dryAt))}</span>`:'–'}</td><td class="n">${c.all?c.dry+' of '+c.open+(c.gone?` (+${c.gone} cut out)`:''):'–'}</td>${eqOn()?`<td>${esc(runSummary(rKey(r.id),rt)||'–')}</td><td class="n">${rt.reduce((s,t)=>s+eqDays(rKey(r.id),t.id),0)||'–'}</td>`:''}<td>${a?`${a.floor} / ${a.walls} / ${a.ceil}`:'–'}</td></tr>`})).join('')}</table>`;
 const jd=[...new Set(reads.filter(r=>r.key==='job'||r.key.startsWith('z_')).map(r=>r.date))].sort();
 if(jd.length)p1+=`<h4>Job and zone readings</h4><table class="ptab"><tr><th>Date</th><th>Outside (control)<br>°F / RH / GPP</th><th>Unaffected (reference)</th>${zs.map(z=>`<th>${esc(z.name)} HVAC supply</th>`).join('')}${zs.some(z=>reads.some(r=>r.key===zKey(z.id)&&r.des))?'<th>Desiccant outlet</th>':''}<th>Logged by</th></tr>${jd.map(d=>{const j=readOf(d,'job');const zr=zs.map(z=>readOf(d,zKey(z.id)));const des=zr.flatMap(x=>Object.values(x?.des||{}));const nr=x=>`<span class="pskipt">No readings: ${esc(skipTxt(x.skip))}</span>`;return`<tr><td>${esc(sd(d))}</td>${j?.skip?.why?`<td colspan="2">${nr(j)}</td>`:`<td>${fmt(j?.out)}</td><td>${fmt(j?.ref)}</td>`}${zr.map(x=>`<td>${x?.skip?.why?nr(x):x?.hvOff?'Off':fmt(x?.hv)}</td>`).join('')}${zs.some(z=>reads.some(r=>r.key===zKey(z.id)&&r.des))?`<td>${des.map(fmt).join('<br>')||'–'}</td>`:''}<td class="xs">${esc([j,...zr].filter(Boolean).map(x=>x.taken||x.byName).filter((v,i,a)=>v&&a.indexOf(v)===i).join(', '))}</td></tr>`}).join('')}</table>`;
 p1+='</div>';
 const roomPage=r=>{const z=zOf(r.zoneId);const key=rKey(r.id);const sk=roomSketch(r);const a=typeof roomAff==='function'?roomAff(r):null;const ps=ptsOf(r.id);const rr=reads.filter(x=>x.key===key).sort((x,y)=>x.date<y.date?-1:1);const ds=rr.map(x=>x.date);
  let h=`<div class="pdry pbreak">${head(esc(z?.floor?z.floor+' · ':'')+esc(z?.name||'')+' · '+esc(r.name))}<div class="ptwo"><div>${sk?`<div class="psk">${mapSVG(sk.w,{crop:sk.crop,noLabels:true,id:'dr'+r.id,dots:true,dotRoom:r.id,label:r.name,style:'width:100%;max-height:210px;display:block'})}</div><div class="pnote">Blue = wet, green = at dry goal, gray = cut out.</div>`:'<p class="pnote">Not on a sketch.</p>'}${oldSketchesHTML(r)}</div><div><table class="ptab"><tr><th>Affected area</th><th class="n">%</th></tr><tr><td>Floor</td><td class="n">${a?a.floor:'–'}</td></tr><tr><td>Walls${a?.asm?' (assumed from paint)':''}</td><td class="n">${a?a.walls:'–'}</td></tr><tr><td>Ceiling</td><td class="n">${a?a.ceil:'–'}</td></tr></table>
  <table class="ptab"><tr><th colspan="2">Drying</th></tr><tr><td>Started</td><td>${r.dryStart?esc(sd(r.dryStart)):'–'}</td></tr><tr><td>All dry</td><td>${dryStage(r)==='alldry'&&r.dryAt?esc(sd(r.dryAt)):'Not yet · '+roomPtCounts(r.id).dry+' of '+roomPtCounts(r.id).open+' points dry'}</td></tr>${eqOn()?`<tr><td>Equipment-days</td><td>${rt.reduce((s,t)=>s+eqDays(key,t.id),0)}</td></tr>`:''}</table></div></div>`;
  if(ps.length){const chunks=[];for(let i=0;i<Math.max(1,ds.length);i+=7)chunks.push(ds.slice(i,i+7));
   for(const dd of chunks){const rows=[];for(const p of ps){const segs=p.segs||[];segs.forEach((s,i)=>{const nx=segs[i+1];const inSeg=d=>(!s.from||d>=s.from)&&(!nx||d<nx.from);const vals=dd.map(d=>inSeg(d)?rr.find(x=>x.date===d)?.pts?.[p.id]:undefined);
     const hv=rr.filter(x=>inSeg(x.date)&&x.pts?.[p.id]!=null).map(x=>[x.date,num(x.pts[p.id])]);const last=hv[hv.length-1];let dryOn='';if(last&&last[1]<=num(s.goal)){let q=hv.length-1;while(q>0&&hv[q-1][1]<=num(s.goal))q--;dryOn=hv[q][0]}let stt;const col=nx||(p.closed&&i===segs.length-1)?'#9aa7a1':last&&last[1]<=num(s.goal)?'#20a44a':'#0067b1';
     if(nx)stt=`<span class="mut">Removed in demo ${esc(sd(nx.from))}${dryOn?`, was dry ${esc(sd(dryOn))}`:''}</span>`;else if(p.closed)stt=`<span class="mut">Removed in demo ${esc(sd(p.closed))}, nothing left to read${dryOn?`; was dry ${esc(sd(dryOn))}`:''}</span>`;else if(last&&last[1]<=num(s.goal)){let k=hv.length-1;while(k>0&&hv[k-1][1]<=num(s.goal))k--;stt=`<span class="ok">${esc(sd(hv[k][0]))}</span>`}else stt='<span class="wet">Wet</span>';
     rows.push(`<tr><td><span class="ppn" style="background:${col}">${esc(p.n)}</span>${esc(s.mat||'')}${i?', after cut-out':''}</td><td>${esc((s.meter||'').replace('Pinless ','').replace('Pin ',''))}</td><td class="n"><b>${esc(s.goal)}</b></td>${dd.map((d,j)=>{const v=vals[j];const cutD=nx?nx.from:(p.closed&&i===segs.length-1?p.closed:'');if(cutD&&d===cutD)return'<td class="n pcut"><b>Removed</b></td>';if(cutD&&d>cutD)return'<td class="n pgone"></td>';if(v==null||v===''){const sk=rr.find(x=>x.date===d)?.skip;return sk&&sk.why?`<td class="n pskip">No readings<br>${esc(skipTxt(sk))}</td>`:'<td class="n mut">–</td>'}const dry=num(v)<=num(s.goal);return`<td class="n ${d===dryOn?'pdon':dry?'pdry1':'pwet'}">${esc(v)}${d===dryOn?' ✓':''}</td>`}).join('')}<td>${stt}</td></tr>`)})}
    const lg=dd.map(d=>{const x=rr.find(y=>y.date===d);return x?esc(x.skip?.why?(x.skip.byName||x.byName||''):(x.taken||x.byName||''))+(x.enteredBy&&x.enteredBy!==x.taken?'*':''):''});
    h+=`<h4>Moisture readings</h4><table class="ptab"><tr><th>Point / material</th><th>Meter</th><th class="n">Dry goal</th>${dd.map(d=>`<th class="n">${esc(sd(d))}</th>`).join('')}<th>Dry on / removed</th></tr>${rows.join('')}<tr><td colspan="3" class="mut"><i>Logged by</i></td>${lg.map(x=>`<td class="n xs mut">${x}</td>`).join('')}<td></td></tr></table>`}
   const ent=rr.filter(x=>x.enteredBy&&x.enteredBy!==x.taken);h+=`<p class="pnote plegend"><span class="" style="background:#dbe9f7;color:#0b4f8a">Wet</span><span style="background:#e3f4e6;color:#1b6b33">At dry goal</span><span style="background:#20a44a;color:#fff;font-weight:700">Day it reached goal ✓</span><span style="background:#c9cfcc">Removed in demo</span>${rr.some(x=>x.skip?.why)?'<span style="background:#eef0ef;border:1px dashed #9aa7a1">No readings, with the reason</span>':''}</p><p class="pnote">Dry goal = reading of the same material in an unaffected area. Point locations are the numbered dots on the sketch.${ent.length?' '+ent.map(x=>`* ${esc(sd(x.date))}: entered by ${esc(x.enteredBy)} for ${esc(x.taken)}.`).join(' '):''}</p>`;h+=dryChartsHTML(ps,rr);{const pp=photoDocs.filter(q=>q.kind==='point'&&q.roomId===r.id).sort((a,b)=>String(a.name).localeCompare(String(b.name)));if(pp.length)h+=`<h4>Reading photos</h4><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${pp.slice(0,12).map(q=>`<figure style="margin:0"><img alt="${esc(q.name)}" src="/_blob/${encodeURIComponent(q.asset)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:4px"><figcaption style="font-size:8.5px;word-break:break-all">${esc(q.name)}</figcaption></figure>`).join('')}</div>${pp.length>12?`<p class="pnote">${pp.length-12} more reading photos are in the app.</p>`:''}`}}
  const lots=rt.flatMap(t=>eqLots(key,t.id).map(l=>({t,l})));if(lots.length)h+=`<h4>Equipment placed and removed</h4><table class="ptab"><tr><th>Equipment</th><th class="n">Qty</th><th>Placed</th><th>Removed</th><th class="n">Days</th><th class="n">Equip-days</th></tr>${lots.map(({t,l})=>`<tr><td>${esc(t.name)}</td><td class="n">${l.qty}</td><td>${esc(sd(l.start))}</td><td>${l.end?esc(sd(l.end)):'– (running)'}</td><td class="n">${lotDays(l)}</td><td class="n">${l.qty*lotDays(l)}</td></tr>`).join('')}</table>`;
  const ar=rr.filter(x=>x.atm||x.exh||x.skip?.why);if(ar.length){const ek=[...new Set(ar.flatMap(x=>Object.keys(x.exh||{})))].sort();h+=`<h4>Room atmospheric readings</h4><table class="ptab"><tr><th>Date</th><th>Room °F / RH / GPP</th>${ek.map(k=>{const t=eqTypes().find(x=>x.id===k.split('#')[0]);return`<th>Exhaust ${esc(t?eqShort(t):'dehu')} #${esc(k.split('#')[1])}</th>`}).join('')}<th>Logged by</th></tr>${ar.map(x=>x.skip?.why?`<tr><td>${esc(sd(x.date))}</td><td colspan="${1+ek.length}" class="pskip">No readings: ${esc(skipTxt(x.skip))}</td><td class="xs">${esc(x.skip.byName||'')}</td></tr>`:`<tr><td>${esc(sd(x.date))}</td><td>${fmt(x.atm)}</td>${ek.map(k=>`<td>${fmt(x.exh?.[k])}</td>`).join('')}<td class="xs">${esc(x.taken||x.byName||'')}${x.enteredBy&&x.enteredBy!==x.taken?'*':''}</td></tr>`).join('')}</table>`}
  return h+'</div>'};
 const css=`<style>.pdry td.pwet{background:#dbe9f7;color:#0b4f8a}.pdry td.pdry1{background:#e3f4e6;color:#1b6b33}.pdry td.pdon{background:#20a44a;color:#fff;font-weight:700}.pdry td.pcut{background:#c9cfcc;color:#333F48;font-size:9.5px}.pdry td.pskip{background:#eef0ef;color:#4a5550;font-size:9px;line-height:1.2;border:1px dashed #9aa7a1}.pdry .pskipt{color:#4a5550;font-style:italic}.pdry td.pgone{background:repeating-linear-gradient(135deg,#eef0ef 0 4px,#fff 4px 8px)}.pdry .plegend span{display:inline-block;padding:1px 6px;margin-right:6px;border-radius:3px}.pdry{font-size:11px}.pdry h4{font-size:14px;margin:14px 0 6px;padding-bottom:3px;border-bottom:2px solid #333F48}.ptab{width:100%;border-collapse:collapse;margin-bottom:6px}.ptab th{text-align:left;background:#eef1ef;padding:3px 5px;font-size:10px}.ptab td{padding:3px 5px;border-bottom:1px solid #dfe4e1;vertical-align:top}.ptab .n{text-align:right}.pdry .ok{color:#1a7f3a;font-weight:700}.pdry .wet{color:#0067b1;font-weight:700}.pdry .mut{color:#6b7773}.pnote{font-size:9.5px;color:#5b6661;margin:2px 0 8px}.ptwo{display:grid;grid-template-columns:250px 1fr;gap:16px;align-items:start;margin-top:8px}.psk{border:1px solid #dfe4e1;border-radius:6px;padding:4px}.ppn{display:inline-block;width:15px;height:15px;line-height:15px;border-radius:50%;color:#fff;font-size:9px;font-weight:800;text-align:center;margin-right:4px}.pbreak{break-before:page;page-break-before:always}</style>`;
 return css+`<div class="pstake">${p1}${rmsIn.map(roomPage).join('')}${!rmsIn.length?'<p>No equipment or readings logged yet.</p>':''}<p class="pnote">Readings per IICRC S500 practice. GPP calculated from temperature and RH.</p></div>`}
function printDry(){$('#printArea').innerHTML=dryReportHTML(false);const go=()=>{try{window.print()}catch{}};const im=$('#printArea img');if(im&&!im.complete){im.onload=im.onerror=go;setTimeout(go,1500)}else go()}
async function saveDryFinal(){if(!dryAny()||!isMgr||!assets)return;try{const html=`<!doctype html><html><head><meta charset="utf-8"><title>Dry Report · ${esc(P.name||'')}</title><style>body{font-family:Inter,system-ui,sans-serif;color:#101614;max-width:900px;margin:20px auto;padding:0 16px}.phead{display:flex;justify-content:space-between;border-bottom:4px solid #f26f21;padding-bottom:8px;margin-bottom:10px}.ptitle{font-size:24px;font-weight:800}.psub{color:#5b6661}.plogo img{display:none}</style></head><body>${dryReportHTML(true)}</body></html>`;
 const f=new File([html],`Dry Report - ${(P.name||'Project').replace(/[^\p{L}\p{N} ._-]+/gu,' ').trim()} - final.html`,{type:'text/html'});const a=await assets.upload(f);
 await db.collection(`projects/${pid}/docs`).add({name:f.name,blob:a.id,size:a.sizeBytes||f.size,type:'text/html',visible:false,by:me.id||null,at:Date.now(),dryFinal:true});
 await db.doc('projects/'+pid).update({dryFinal:Date.now()});logAct(null,null,'reading','Final Dry Report saved to Documents')}catch(e){msg('Could not save the final Dry Report: '+(e?.message||e))}}

bindDryTab();bindDrySetup();

/* ---------- zone GPP trend ---------- */
function zoneGpp(zid){const rids=new Set(zRooms(zid).map(r=>r.id));const by={};
 for(const x of reads){if(!x.key||!x.key.startsWith('r_')||!rids.has(x.key.slice(2))||!x.atm||!okDate(x.date))continue;const g=gppOf(x.atm.t,x.atm.rh);if(g==null)continue;(by[x.date]||=[]).push(g)}
 return Object.entries(by).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,a])=>[d,Math.round(a.reduce((s,v)=>s+v,0)/a.length)])}
function gppStalls(){if(!rdOn())return[];const out=[];for(const z of sortBy(zones)){if(!zRooms(z.id).some(r=>roomActive(r.id)))continue;const s=zoneGpp(z.id);if(s.length<2)continue;const[a,b]=s.slice(-2);if(b[1]>=a[1]-1)out.push({z,from:a,to:b})}return out}
const gppStallText=x=>`${x.z.floor?x.z.floor+' · ':''}${x.z.name}: room GPP not dropping (${x.from[1]} on ${sd(x.from[0])} → ${x.to[1]} on ${sd(x.to[0])})`;

/* dehu exhaust and desiccant outlet should be drier than the zone */
function eqLabel(k){const[tid,n]=String(k).split('#');const t=eqTypes().find(x=>x.id===tid);return(t?t.name.replace(/ dehu$/i,''):tid)+(n?' #'+n:'')}
function dehuFails(){if(!rdOn())return[];const out=[],cut=addDays(today(),-2);
 for(const z of sortBy(zones)){const s=zoneGpp(z.id);if(!s.length)continue;const[d,zg]=s[s.length-1];if(d<cut)continue;
  for(const r of zRooms(z.id)){const x=readOf(d,rKey(r.id));for(const[k,v]of Object.entries(x?.exh||{})){const g=gppOf(v?.t,v?.rh);if(g!=null&&g>=zg)out.push({z,r,k,g,zg,d})}}
  const zx=readOf(d,zKey(z.id));for(const[k,v]of Object.entries(zx?.des||{})){const g=gppOf(v?.t,v?.rh);if(g!=null&&g>=zg)out.push({z,r:null,k,g,zg,d})}}
 return out}
const dehuFailText=x=>`${x.r?x.r.name+' · ':''}${eqLabel(x.k)}: ${x.r?'exhaust':'outlet'} ${x.g} GPP is not lower than the zone's ${x.zg} GPP (${sd(x.d)})`;
const dehuFailHTML=fs=>fs.map(x=>`<div style="margin-top:4px"><b>${esc(dehuFailText(x))}.</b> It isn't pulling moisture out and may be adding it. Check the unit, its filter and drain, and where it's set.</div>`).join('');

/* ---------- daily email reminder ---------- */
function mailLate(){if(!isMgr||!P||P.mailBy===''||P.mailBy===null)return false;const by=P.mailBy||'16:00';if(!/^\d\d:\d\d$/.test(by))return false;const t=today();
 if(okDate(P.start)&&P.start>t)return false;if(stageIdx()>=STAGES.length-1)return false;if(dayType(t)!=='work')return false;
 const n=new Date(),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');return hm>=by&&!P.mailSent?.[t]}
async function markMailSent(d){if(!isMgr||!okDate(d))return;try{await db.doc(`projects/${pid}`).update({mailSent:{[d]:Date.now()}})}catch{}}
setInterval(()=>{try{if(tab==='board'&&typeof renderEqNote==='function')renderEqNote()}catch{}},60000);

/* ---------- offline queue: writes made with no signal are kept on this device and synced later ---------- */
let rawDb=null,offQ=[],offBusy=false,offErr=0;const offReg={};
function offLoad(){try{offQ=JSON.parse(localStorage.getItem('ft_offq')||'[]')||[]}catch{offQ=[]}}
function offSave(){try{localStorage.setItem('ft_offq',JSON.stringify(offQ))}catch{}}
const netErr=e=>!navigator.onLine||/network|fetch|offline|timeout|unavailable|disconnect|connection/i.test(String(e?.code||'')+' '+String(e?.message||e||''));
const tmo=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),ms))]);
function deepMerge(a,b){const o={...(a||{})};for(const[k,v]of Object.entries(b||{}))o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?deepMerge(o[k],v):v;return o}
function rawOp(q){const d=rawDb.doc(q.path);return q.op==='set'?d.set(q.data):q.op==='update'?d.update(q.data):d.delete()}
async function offWrite(op,path,data){const q={op,path,data:data===undefined?null:JSON.parse(JSON.stringify(data)),t:Date.now()};
 if(navigator.onLine&&!offQ.length){try{return await tmo(rawOp(q),15000)}catch(e){if(!netErr(e))throw e}}
 offQ.push(q);offSave();offApplyLocal();offBar();return undefined}
function wrapDb(r){rawDb=r;const W={doc:p=>{const d=r.doc(p);return{id:String(p).split('/').pop(),path:p,get:(...a)=>d.get(...a),onSnapshot:(...a)=>d.onSnapshot(...a),set:x=>offWrite('set',p,x),update:x=>offWrite('update',p,x),delete:()=>offWrite('delete',p)}},
 collection:p=>{const c=r.collection(p);return{get:(...a)=>c.get(...a),onSnapshot:(...a)=>c.onSnapshot(...a),where:(...a)=>c.where(...a),orderBy:(...a)=>c.orderBy(...a),limit:(...a)=>c.limit(...a),doc:id=>W.doc(p+'/'+(id||nid())),add:async x=>{const id=nid();await offWrite('set',p+'/'+id,x);return{id}}}}};return W}
function ovl(path,list){if(!offQ.length)return list;const m=new Map(list.map(x=>[x.id,x]));const pre=path+'/';
 for(const q of offQ){if(!q.path.startsWith(pre))continue;const id=q.path.slice(pre.length);if(!id||id.includes('/'))continue;
  if(q.op==='delete')m.delete(id);else if(q.op==='set')m.set(id,{id,...q.data});else m.set(id,deepMerge(m.get(id)||{id},q.data))}
 return[...m.values()]}
function offSub(path,list,set){offReg[path]={list,set};set(ovl(path,list))}
function offClear(keep){for(const k of Object.keys(offReg))if(k!==keep)delete offReg[k]}
function offApplyLocal(){for(const[p,r]of Object.entries(offReg))r.set(ovl(p,r.list));try{renderAll()}catch{}}
async function offKick(){if(offBusy||!offQ.length||!navigator.onLine||!rawDb)return offBar();offBusy=true;offBar();
 while(offQ.length){const q=offQ[0];try{await tmo(rawOp(q),20000)}catch(e){if(netErr(e))break;offErr++}offQ.shift();offSave()}
 offBusy=false;offBar();if(!offQ.length)offApplyLocal()}
function offBar(){let el=document.getElementById('offBar');if(!el){el=document.createElement('div');el.id='offBar';el.setAttribute('role','status');document.body.appendChild(el)}
 const n=offQ.length,s=n===1?'':'s';let t='',c='';
 if(!navigator.onLine)t=n?`No signal. ${n} change${s} saved on this device. They'll sync when you're back online, so keep this page open. Photos and schedules need signal.`:`No signal. Keep entering scope, updates and readings; they'll sync when you're back online. Photos and schedules need signal.`,c='off';
 else if(n)t=`Syncing ${n} change${s} saved while offline…`,c='sync';
 else if(offErr)t=`${offErr} change${offErr===1?'':'s'} saved offline couldn't sync. Check the room and enter ${offErr===1?'it':'them'} again.`,c='err';
 el.textContent=t;el.className=c;el.hidden=!t}
window.addEventListener('online',()=>{offKick()});window.addEventListener('offline',()=>offBar());setInterval(()=>{if(offQ.length)offKick()},20000);

/* ---------- earlier sketch versions (kept when a sketch is replaced) ---------- */
let mapVers=[];
function oldSketchesHTML(r){const vs=mapVers.filter(v=>v.zoneId===r.zoneId&&v.map).sort((a,b)=>num(a.savedAt)-num(b.savedAt));if(!vs.length||typeof mapWork!=='function')return'';
 return vs.map(v=>{try{const w=mapWork({...v.map,id:v.zoneId});const sh=shapesFor(w,r.id);if(!sh.length)return'';return`<div class="psk" style="margin-top:6px;opacity:.95">${mapSVG(w,{crop:unionCrop(sh),noLabels:true,id:'dv'+v.id+r.id,dots:true,dotRoom:r.id,ptPos:v.pts||{},label:r.name,style:'width:100%;max-height:150px;display:block'})}</div><div class="pnote">Earlier sketch, used until ${esc(sd(v.until))}.</div>`}catch{return''}}).join('')}

/* drying curve per reading point (one small chart per material run) for the Dry Report */
function dryChartsHTML(ps,rr){const cards=[];
 for(const p of ps){const segs=p.segs||[];segs.forEach((s,i)=>{const nx=segs[i+1];const end=nx?nx.from:(p.closed&&i===segs.length-1?p.closed:'');const inSeg=d=>(!s.from||d>=s.from)&&(!nx||d<nx.from);
  const hv=rr.filter(x=>inSeg(x.date)&&x.pts?.[p.id]!=null&&x.pts[p.id]!=='').map(x=>[x.date,num(x.pts[p.id])]).sort((a,b)=>a[0].localeCompare(b[0]));if(hv.length<2)return;
  const g=num(s.goal);let dryOn='';const last=hv[hv.length-1];if(last[1]<=g){let q=hv.length-1;while(q>0&&hv[q-1][1]<=g)q--;dryOn=hv[q][0]}
  const W=176,H=92,L=24,R=6,T=8,B=16;const d0=hv[0][0],d1=end&&end>last[0]?end:last[0];const span=Math.max(1,dDiff(d0,d1));
  const ymax=Math.max(g,...hv.map(x=>x[1]))*1.1||1;const X=d=>L+(W-L-R)*dDiff(d0,d)/span,Y=v=>T+(H-T-B)*(1-v/ymax);
  const path=hv.map((x,k)=>(k?'L':'M')+X(x[0]).toFixed(1)+' '+Y(x[1]).toFixed(1)).join(' ');
  const dots=hv.map(x=>`<circle cx="${X(x[0]).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r="${x[0]===dryOn?3.4:2.2}" fill="${x[0]===dryOn?'#20a44a':x[1]<=g?'#7cc88f':'#1d5fa0'}"/>`).join('');
  const cut=end?`<line x1="${X(end).toFixed(1)}" x2="${X(end).toFixed(1)}" y1="${T}" y2="${H-B}" stroke="#7a8580" stroke-width="1.2" stroke-dasharray="2 2"/><text x="${(X(end)-2).toFixed(1)}" y="${T+8}" font-size="7" text-anchor="end" fill="#5b6661">Removed</text>`:'';
  cards.push(`<figure style="margin:0;border:1px solid #d5dad7;border-radius:4px;padding:3px 4px;break-inside:avoid"><figcaption style="font-size:9px;font-weight:700;color:#333F48">${esc(p.n)} · ${esc(s.mat||'')}${dryOn?` <span style="color:#20a44a">dry ${esc(sd(dryOn))}</span>`:end?` <span style="color:#5b6661">removed ${esc(sd(end))}</span>`:''}</figcaption><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Point ${esc(p.n)} ${esc(s.mat||'')} readings from ${esc(sd(d0))}"><line x1="${L}" x2="${W-R}" y1="${Y(g).toFixed(1)}" y2="${Y(g).toFixed(1)}" stroke="#20a44a" stroke-width="1" stroke-dasharray="4 3"/><text x="${W-R}" y="${(Y(g)-2).toFixed(1)}" font-size="7" text-anchor="end" fill="#20a44a">goal ${esc(s.goal)}</text><line x1="${L}" x2="${L}" y1="${T}" y2="${H-B}" stroke="#c9cfcc"/><line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="#c9cfcc"/><text x="${L-3}" y="${T+6}" font-size="7" text-anchor="end" fill="#5b6661">${Math.round(ymax)}</text><text x="${L-3}" y="${H-B}" font-size="7" text-anchor="end" fill="#5b6661">0</text><text x="${L}" y="${H-4}" font-size="7" fill="#5b6661">${esc(sd(d0))}</text><text x="${W-R}" y="${H-4}" font-size="7" text-anchor="end" fill="#5b6661">${esc(sd(d1))}</text>${cut}<path d="${path}" fill="none" stroke="#1d5fa0" stroke-width="1.6"/>${dots}</svg></figure>`)})}
 if(!cards.length)return'';
 return`<h4>Drying curves</h4><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${cards.join('')}</div><p class="pnote">Each line is one reading point. The dashed green line is the dry goal; the large green dot is the day it reached goal.</p>`}
