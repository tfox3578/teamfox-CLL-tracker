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
function phGrid(list,legacy){const items=[...list.map(p=>({src:p.asset,name:p.name,id:p.id})),...(legacy||[]).map(a=>({src:a,name:'Room photo',id:''}))];
 if(!items.length)return'<p class="sm mut">No photos yet.</p>';
 return`<div class="phgrid">${items.map(p=>`<figure><a href="/_blob/${encodeURIComponent(p.src)}" target="_blank" rel="noopener"><img alt="${esc(p.name)}" src="/_blob/${encodeURIComponent(p.src)}" loading="lazy"></a><figcaption>${esc(p.name)}${isMgr&&p.id?` <button type="button" class="lnk xs" data-phdel="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">Delete</button>`:''}</figcaption></figure>`).join('')}</div>`}
function roomPhotosHTML(r){const list=photoDocs.filter(p=>p.roomId===r.id).sort((a,b)=>num(b.at)-num(a.at));
 const sc=items(r).filter(i=>!i.auto);
 return phGrid(list,r.photos)+(isMgr&&canW&&sc.length?`<details style="margin-top:8px"><summary class="sm">Photo names for scope items</summary><p class="xs mut" style="margin:4px 0">Photos from a scope item are named room_short name_date_number. Change a short name if the automatic one reads wrong.</p>${sc.map(i=>`<label class="row" style="gap:8px;margin:4px 0"><span class="sm" style="flex:1 1 50%">${esc(i.text)}</span><input data-phshort="${esc(i.id)}" value="${esc(i.short||shortItem(i.text))}" style="flex:1 1 40%;width:auto"></label>`).join('')}</details>`:'')}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset?.phshort||!isMgr)return;const rid=t.closest('[data-phroom]')?.dataset.phroom;if(!rid)return;const v=phSafe(t.value);db.doc(`projects/${pid}/rooms/${rid}`).update({items:{[t.dataset.phshort]:{short:v||null}}}).catch(()=>{})});
function zonePhotosHTML(z){return`<div class="row" style="justify-content:space-between;align-items:center"><h3>Zone photos</h3>${camBtn({kind:'zone',zid:z.id},z.name)}</div>${phGrid(photoDocs.filter(p=>p.kind==='zone'&&p.zoneId===z.id).sort((a,b)=>num(b.at)-num(a.at)))}`}
