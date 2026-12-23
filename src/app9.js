/* ---------- photos on rooms, zones, scope items, open issues and reading points ---------- */
let photoDocs=[],phCtx=null;
const PH_STOP=new Set('remove removed removal wet from the and of to a an in on at for with as per all affected area areas place install apply set perform detach reset any'.split(' '));
const titleCase=w=>w.charAt(0).toUpperCase()+w.slice(1);
function shortItem(t){const w=String(t||'').replace(/[^\p{L}\p{N}' ]+/gu,' ').split(/\s+/).filter(Boolean);const k=w.filter(x=>!PH_STOP.has(x.toLowerCase()));return(k.length?k:w).slice(0,3).map(titleCase).join(' ')||'Scope'}
const phSafe=t=>String(t||'').replace(/[\\/:*?"<>|#%]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
function phItem(r,iid){return(r?.items||{})[iid]||null}
function phBase(c){const r=c.rid?rOf(c.rid):null,z=c.zid?zOf(c.zid):null;
 if(c.kind==='zone')return phSafe(z?.name||'Zone');
 const rn=phSafe(r?.name||'Room');
 if(c.kind==='scope'){const it=phItem(r,c.iid);return rn+'_'+phSafe(it?.short||shortItem(it?.text))}
 if(c.kind==='point'){const p=points.find(x=>x.id===c.pid);return rn+'_'+phSafe(`Point ${p?.n??''} ${p?curSeg(p).mat||'':''}`)}
 if(c.kind==='issue')return rn+'_Issue';
 return rn}
const phOf=c=>photoDocs.filter(p=>p.kind===c.kind&&(c.kind==='zone'?p.zoneId===c.zid:p.roomId===c.rid)&&(c.kind!=='scope'||p.itemId===c.iid)&&(c.kind!=='point'||p.pointId===c.pid)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
const camSVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>';
function camBtn(c,label){if(!canW||!assets)return'';const n=phOf(c).length;return`<button type="button" class="phbtn" data-phk="${esc(c.kind)}" data-phz="${esc(c.zid||'')}" data-phr="${esc(c.rid||'')}" data-phi="${esc(c.iid||'')}" data-php="${esc(c.pid||'')}" aria-label="Add photos${label?': '+esc(label):''}" title="Add photos">${camSVG}${n?`<span>${n}</span>`:''}</button>`}
function phToast(t){let el=document.getElementById('phToast');if(!el){el=document.createElement('div');el.id='phToast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.hidden=!t;clearTimeout(el._t);if(t&&!/…$/.test(t))el._t=setTimeout(()=>{el.hidden=true},4000)}
function phInput(){let i=document.getElementById('phIn');if(!i){i=document.createElement('input');i.type='file';i.id='phIn';i.accept='image/*';i.multiple=true;i.hidden=true;document.body.appendChild(i);i.addEventListener('change',()=>{const fs=[...i.files];i.value='';if(fs.length&&phCtx)phUpload(phCtx,fs)})}return i}
async function phUpload(c,files){if(!assets||!canW)return;if(!navigator.onLine){phToast('No signal. Photos need signal. Try again when you’re back online.');return}
 const base=phBase(c),d=today();let seq=photoDocs.filter(p=>p.base===base&&p.date===d).reduce((m,p)=>Math.max(m,num(p.seq)),0);const ids=[],names=[];const nm=await myName();
 for(let k=0;k<files.length;k++){const f=files[k];seq++;const name=`${base}_${d}_${String(seq).padStart(2,'0')}`;phToast(`Uploading ${k+1} of ${files.length}…`);
  try{const ext=(String(f.name).match(/\.[a-z0-9]{2,5}$/i)||['.jpg'])[0].toLowerCase();let blob=f;try{blob=new File([f],name+ext,{type:f.type||'image/jpeg'})}catch{}
   const up=await assets.upload(blob);const id=nid();
   await db.doc(`projects/${pid}/photos/${id}`).set({asset:up.id,name,base,date:d,seq,kind:c.kind,zoneId:c.zid||rOf(c.rid)?.zoneId||null,roomId:c.rid||null,itemId:c.iid||null,pointId:c.pid||null,share:false,by:me.id||null,byName:nm,at:Date.now()});
   ids.push(up.id);names.push(name)}catch(er){seq--;phToast('Upload failed: '+(er?.message||er));return}}
 const r=c.rid?rOf(c.rid):null,z=zOf(c.zid||r?.zoneId);
 logAct(z,r,'photo',`${ids.length} photo${ids.length===1?'':'s'} added: ${names.length===1?names[0]:names[0]+' to '+names[names.length-1].split('_').pop()}`,{photos:ids});
 phToast(`${ids.length} photo${ids.length===1?'':'s'} saved as ${names[0]}${names.length>1?' …'+names[names.length-1].split('_').pop():''}`)}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-phk]');if(b){e.preventDefault();e.stopPropagation();phCtx={kind:b.dataset.phk,zid:b.dataset.phz||'',rid:b.dataset.phr||'',iid:b.dataset.phi||'',pid:b.dataset.php||''};phInput().click();return}
 const x=e.target.closest?.('[data-phdel]');if(x&&isMgr){e.preventDefault();const p=photoDocs.find(q=>q.id===x.dataset.phdel);if(!p)return;db.doc(`projects/${pid}/photos/${p.id}`).delete().catch(()=>{})}},true);
/* photo grid with names, for a room (all its photos) or a zone */
function phGrid(list,legacy,tag){const items=[...list.map(p=>({src:p.asset,name:p.name,id:p.id})),...(legacy||[]).map(a=>({src:a,name:'Room photo',id:''}))];
 if(!items.length)return'<p class="sm mut">No photos yet.</p>';
 return`<div class="phgrid">${items.map(p=>`<figure><a href="/_blob/${encodeURIComponent(p.src)}" target="_blank" rel="noopener"><img alt="${esc(p.name)}" src="/_blob/${encodeURIComponent(p.src)}" loading="lazy"></a><figcaption>${esc(p.name)}${isMgr&&p.id?` <button type="button" class="lnk xs" data-phdel="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">Delete</button>`:''}${tag&&p.id&&tag.length&&list.find(x=>x.id===p.id)?.kind==='room'?`<select data-phtag="${esc(p.id)}" aria-label="Tag ${esc(p.name)} to a task" style="min-height:36px;font-size:13px;margin-top:4px;padding:4px"><option value="">Tag to a task</option>${tag.map(i=>`<option value="${esc(i.id)}">${esc(i.text)}</option>`).join('')}</select>`:''}</figcaption></figure>`).join('')}</div>`}
function roomPhotosHTML(r){const list=photoDocs.filter(p=>p.roomId===r.id).sort((a,b)=>num(b.at)-num(a.at));
 const sc=items(r).filter(i=>!i.auto);
 return phGrid(list,r.photos,lead()&&canW?items(r):null)+(isMgr&&canW&&sc.length?`<details style="margin-top:8px"><summary class="sm">Photo names for scope items</summary><p class="xs mut" style="margin:4px 0">Photos from a scope item are named room_short name_date_number. Change a short name if the automatic one reads wrong.</p>${sc.map(i=>`<label class="row" style="gap:8px;margin:4px 0"><span class="sm" style="flex:1 1 50%">${esc(i.text)}</span><input data-phshort="${esc(i.id)}" value="${esc(i.short||shortItem(i.text))}" style="flex:1 1 40%;width:auto"></label>`).join('')}</details>`:'')}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset?.phshort||!isMgr)return;const rid=t.closest('[data-phroom]')?.dataset.phroom;if(!rid)return;const v=phSafe(t.value);db.doc(`projects/${pid}/rooms/${rid}`).update({items:{[t.dataset.phshort]:{short:v||null}}}).catch(()=>{})});
/* tag a room photo to a task: it moves to that task and takes its name */
document.addEventListener('change',async e=>{const id=e.target.dataset?.phtag,iid=e.target.value;if(!id||!iid||!lead())return;const p=photoDocs.find(x=>x.id===id);if(!p)return;const base=phBase({kind:'scope',rid:p.roomId,iid});const seq=photoDocs.filter(q=>q.base===base&&q.date===p.date).reduce((m,q)=>Math.max(m,num(q.seq)),0)+1;e.target.blur();
 try{await db.doc(`projects/${pid}/photos/${id}`).update({kind:'scope',itemId:iid,base,seq,name:`${base}_${p.date}_${String(seq).padStart(2,'0')}`})}catch(er){phToast('Could not save: '+(er?.message||er))}});
function zonePhotosHTML(z){return`<div class="row" style="justify-content:space-between;align-items:center"><h3>Zone photos</h3>${camBtn({kind:'zone',zid:z.id},z.name)}</div>${phGrid(photoDocs.filter(p=>p.kind==='zone'&&p.zoneId===z.id).sort((a,b)=>num(b.at)-num(a.at)))}`}

/* ---------- schedule file names: Schedule A_2026-12-16_p1 ---------- */
function schedName(type,date){const t=String(type||'');const m=t.match(/^\s*(?:Schedule\s+)?([A-Z](?:-\d+)?)\b/);return(m?'Schedule '+m[1]:phSafe(t)||'Schedule')+'_'+(okDate(date)?date:today())}
function schedFile(file,type,date,n){const ext=(String(file.name).match(/\.[a-z0-9]{2,5}$/i)||['.jpg'])[0].toLowerCase();try{return new File([file],`${schedName(type,date)}_p${n}${ext}`,{type:file.type||'image/jpeg'})}catch{return file}}

/* ---------- carry markings from an earlier sketch onto the new one, room by room ---------- */
function shBox(shs){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of shs)for(const[x,y]of s.pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}return{x0,y0,w:Math.max(.001,x1-x0),h:Math.max(.001,y1-y0)}}
function edgeInfo(s,i,B){const a=s.pts[i],b=s.pts[(i+1)%s.pts.length];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
 let nx=dy/L,ny=-dx/L;if(pip(s.pts,mx+nx*.3,my+ny*.3)){nx=-nx;ny=-ny}
 const horiz=Math.abs(ny)>=Math.abs(nx);const side=horiz?(ny<0?'top':'bottom'):(nx<0?'left':'right');
 const c0=horiz?(a[0]-B.x0)/B.w:(a[1]-B.y0)/B.h,c1=horiz?(b[0]-B.x0)/B.w:(b[1]-B.y0)/B.h;return{side,c0,c1}}
function sketchVersionFor(zid){return mapVers.filter(v=>v.zoneId===zid&&v.map&&!v.moved).sort((a,b)=>num(b.savedAt)-num(a.savedAt))[0]||null}
function roomShapes(w,r){let s=shapesFor(w,r.id);if(!s.length)s=w.rooms.filter(x=>x.label&&x.label.trim().toLowerCase()===String(r.name).trim().toLowerCase());return s}
async function moveMarkings(v){const w=curMap();if(!w||!v)return{done:[],miss:[]};const w0=mapWork({...v.map,id:v.zoneId});const done=[],miss=[];const ptsUp=[];w.aw=w0.aw;
 for(const r of zRooms(v.zoneId)){const o=roomShapes(w0,r),n=roomShapes(w,r);if(!o.length)continue;if(!n.length){miss.push(r.name);continue}
  const B0=shBox(o),B1=shBox(n);
  for(const L of['floor','ceil'])for(let y=Math.floor(B1.y0);y<Math.ceil(B1.y0+B1.h);y++)for(let x=Math.floor(B1.x0);x<Math.ceil(B1.x0+B1.w);x++){if(x<0||y<0||x>=w.gw||y>=w.gh||!n.some(s=>inShape(s,x,y)))continue;
   const ox=Math.floor(B0.x0+((x+.5-B1.x0)/B1.w)*B0.w),oy=Math.floor(B0.y0+((y+.5-B1.y0)/B1.h)*B0.h);if(ox<0||oy<0||ox>=w0.gw||oy>=w0.gh)continue;if(bget(w0[L],oy*w0.gw+ox)&&o.some(s=>inShape(s,ox,oy)))bset(w[L],y*w.gw+x,1)}
  const marks=[];for(const s of o)for(const[k,segs]of Object.entries(s.wl||{})){const e=edgeInfo(s,+k,B0);for(const g of segs){const u=e.c0+(e.c1-e.c0)*g.a,v2=e.c0+(e.c1-e.c0)*g.b;marks.push({side:e.side,lo:Math.min(u,v2),hi:Math.max(u,v2),h:g.h})}}
  for(const s of n)for(let i=0;i<s.pts.length;i++){const e=edgeInfo(s,i,B1);const lo=Math.min(e.c0,e.c1),hi=Math.max(e.c0,e.c1);if(hi-lo<1e-6)continue;const segs=[];
   for(const m of marks){if(m.side!==e.side)continue;const a=Math.max(lo,m.lo),b=Math.min(hi,m.hi);if(b-a<.02)continue;let fa=(a-e.c0)/(e.c1-e.c0),fb=(b-e.c0)/(e.c1-e.c0);if(fa>fb)[fa,fb]=[fb,fa];segs.push({a:Math.max(0,fa),b:Math.min(1,fb),h:m.h})}
   if(segs.length){s.wl[i]=[...(s.wl[i]||[]),...segs];dirty(s)}}
  for(const[pid2,pos]of Object.entries(v.pts||{})){const p=points.find(q=>q.id===pid2);if(!p||p.roomId!==r.id||p.x!=null)continue;const nx=B1.x0+((pos[0]-B0.x0)/B0.w)*B1.w,ny=B1.y0+((pos[1]-B0.y0)/B0.h)*B1.h;ptsUp.push([pid2,Math.round(nx*2)/2,Math.round(ny*2)/2])}
  done.push(r.name)}
 mapSave(true);for(const[id,x,y]of ptsUp)await db.doc(`projects/${pid}/points/${id}`).update({x,y});
 await db.doc(`projects/${pid}/mapver/${v.id}`).update({moved:Date.now()});
 logAct(zOf(v.zoneId),null,'map',`Wet areas, wall marks and reading points carried over to the new sketch for ${done.length} room${done.length===1?'':'s'}`);
 return{done,miss,pts:ptsUp.length}}

/* ---------- equipment recommendations from room square footage (S500-style estimate) ---------- */
const DEHU_F={lgr:{1:100,2:50,3:40,4:50},conv:{1:100,2:40,3:30,4:30}};
function roomClass(r,a){if(r.wclass)return num(r.wclass);if(!a)return 2;const sf=num(r.sqft),H=num(P?.ceilH)||8,wallA=4*Math.sqrt(sf)*H;const wet=sf*num(a.floor)/100+sf*num(a.ceil)/100+wallA*num(a.walls)/100;const tot=sf*2+wallA;const f=tot?wet/tot:0;return num(a.ceil)>0||f>.4?3:f>=.05?2:1}
function scaleOf(r){const a=typeof roomAff==='function'?roomAff(r):null;const m=a?.zid?mapOf(a.zid):null;return{a,m,on:!!m?.toScale}}
function sketchSqft(r,m){const f=num(m?.ftPerCell);if(!(f>0))return 0;const w=(mapLocal&&mapLocal.id===m.id)?mapLocal:mapWork(m);let A=0;for(const s of shapesFor(w,r.id)){let t=0;for(let i=0;i<s.pts.length;i++){const[x1,y1]=s.pts[i],[x2,y2]=s.pts[(i+1)%s.pts.length];t+=x1*y2-x2*y1}A+=Math.abs(t)/2}return Math.round(A*f*f)}
function roomSqft(r){const sc=scaleOf(r);return num(r.sqft)>0?num(r.sqft):sc.on?sketchSqft(r,sc.m):0}
function eqRec(r){if(!eqOn())return null;const sc=scaleOf(r);if(!sc.on)return null;const sf=roomSqft(r);if(!(sf>0))return null;const a=sc.a;if(!a||!(num(a.floor)+num(a.walls)+num(a.ceil)>0))return null;
 const H=num(P?.ceilH)||8,cls=roomClass(r,a),wf=sf*num(a.floor)/100,wallA=4*Math.sqrt(sf)*H,up=sf*num(a.ceil)/100+wallA*num(a.walls)/100*Math.max(0,(H-2)/H);
 const amLo=1+Math.ceil(wf/70)+(up>0?Math.ceil(up/150):0),amHi=1+Math.ceil(wf/50)+(up>0?Math.ceil(up/100):0);
 const cu=Math.round(sf*H),ppd=Math.ceil(cu/DEHU_F.lgr[cls]);
 const dts=eqTypes().filter(t=>eqKind(t)==='dehu');const rated=dts.filter(t=>num(t.ppd)>0);const best=rated.sort((x,y)=>num(y.ppd)-num(x.ppd))[0];
 const key=rKey(r.id),am=eqTypes().filter(t=>/air mover/i.test(t.name)).reduce((s,t)=>s+running(key,t.id),0);
 const have=dts.reduce((s,t)=>s+running(key,t.id)*num(t.ppd),0),dn=dts.reduce((s,t)=>s+running(key,t.id),0);
 return{cls,H,sf,cu,ppd,amLo,amHi,am,dn,have,unit:best?{name:best.name,n:Math.ceil(ppd/num(best.ppd)),ppd:num(best.ppd)}:null,rated:rated.length>0}}
function eqRecHTML(r){if(!eqOn())return'';const sc=scaleOf(r);if(!sc.on)return sc.m?`<p class="xs mut" style="margin:0 0 8px">Equipment suggestions turn on when this zone's sketch is marked to scale (Map, edit mode).</p>`:'';const x=eqRec(r);if(!x)return roomSqft(r)>0?'':`<p class="xs mut" style="margin:0 0 8px">Add the room's square feet (from Xactimate) in Rename / details, or set the grid size on the to-scale sketch, to get an equipment suggestion.</p>`;
 const amOk=x.am>=x.amLo,dOk=x.rated?x.have>=x.ppd:null;
 return`<div class="note" style="margin:0 0 10px"><b>Suggested for this room</b> <span class="xs mut">(S500-style estimate)</span><br>
 Air movers: <b>${x.amLo===x.amHi?x.amLo:x.amLo+'–'+x.amHi}</b> · placed ${x.am} ${amOk?'<span class="chip okd">OK</span>':'<span class="chip wet">Low</span>'}<br>
 Dehumidification: <b>${x.ppd} pints/day</b>${x.unit?` (about ${x.unit.n} ${esc(x.unit.name)}${x.unit.n===1?'':'s'} at ${x.unit.ppd} each)`:''} · placed ${x.dn}${x.rated?` (${x.have} pints/day) ${dOk?'<span class="chip okd">OK</span>':'<span class="chip wet">Low</span>'}`:''}<br>
 <span class="xs mut">${x.sf.toLocaleString()} sq ft${num(r.sqft)>0?'':' (from the sketch)'} × ${x.H} ft = ${x.cu.toLocaleString()} cu ft, Class ${x.cls}${r.wclass?' (set by hand)':''}. Air movers: 1 per room, 1 per 50 to 70 sq ft of wet floor, 1 per 100 to 150 sq ft of wet wall above 2 ft and ceiling. Dehu: cu ft ÷ ${DEHU_F.lgr[x.cls]} (LGR, Class ${x.cls}).${x.rated?'':' Add each dehu’s pints/day rating in Setup to compare.'}</span>
 ${isMgr&&canW?`<label class="xs" style="display:flex;gap:6px;align-items:center;margin-top:6px">Water class<select data-wclass="${esc(r.id)}" style="width:auto;min-height:32px"><option value="">Auto (${roomClass({...r,wclass:null},typeof roomAff==='function'?roomAff(r):null)})</option>${[1,2,3,4].map(c=>`<option value="${c}"${num(r.wclass)===c?' selected':''}>Class ${c}</option>`).join('')}</select></label>`:''}</div>`}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset?.wclass&&isMgr)db.doc(`projects/${pid}/rooms/${t.dataset.wclass}`).update({wclass:t.value?num(t.value):null}).catch(()=>{});});
