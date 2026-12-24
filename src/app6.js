
/* ---------- data ---------- */
function stopSubs(){subs.forEach(u=>{try{u()}catch{}});subs=[]}
function openProject(id){
 stopSubs();maps=[];mapLocal=null;mapFoc=null;mapPasted=[];mapZ='';mapUndo=[];mapShape='';mapMode='paint';pid=id;P=projects.find(p=>p.id===id)||null;equipEv=[];points=[];reads=[];photoDocs=[];mapVers=[];dryJobDate='';zones=[];rooms=[];acts=[];forms=[];signins=[];docs=[];narrs=[];reports=[];repWeek='';repDirty=false;actMore=0;setupDirty=uDirty=narrDirty=shDirty=false;renderSel();
 if(!P){renderHome();return}
 sigPid='';cv.pg='rooms';cv.added=new Set();applyRole();if(!canW)tab='stake';show(tab);renderAll();
 const fail=w=>e=>setStatus(w+' unavailable ('+(e?.code||e)+')');
 offClear('projects');const sub=(c,set,w)=>subs.push(db.collection(`projects/${id}/${c}`).onSnapshot(s=>{offSub(`projects/${id}/${c}`,s.docs.map(d=>({id:d.id,...d.data()})),set);renderAll()},fail(w)));
 sub('zones',v=>zones=v,'Zones');sub('rooms',v=>rooms=v,'Rooms');
 sub('forms',v=>forms=v.sort((x,y)=>num(y.at)-num(x.at)),'Schedules');sub('signins',v=>{signins=v;sigPid=id},'Sign-ins');
 sub('activity',v=>acts=v.sort((x,y)=>num(y.at)-num(x.at)),'Activity');sub('equip',v=>equipEv=v,'Equipment');sub('points',v=>points=v,'Reading points');sub('reads',v=>reads=v,'Readings');sub('docs',v=>docs=v,'Documents');sub('narr',v=>narrs=v,'Narrative');sub('reports',v=>reports=v,'Reports');sub('photos',v=>photoDocs=v,'Photos');sub('mapver',v=>mapVers=v,'Sketch versions');sub('maps',v=>{maps=v;if(mapLocal&&!mapDrag&&!mapSaveT)mapLocal=null},'Map');
}
function route(){const h=location.hash.slice(1);if(h.startsWith('p-')){const id=h.slice(2);if(id!==pid||!subs.length)openProject(id);else{show(tab);renderAll()}}else{stopSubs();pid='';P=null;renderSel();renderHome()}}

/* ---------- events ---------- */
$('#vtag').addEventListener('click',()=>openDlg(`<h2 style="margin:0 0 12px">What changed</h2>${CHANGES.map(c=>`<h3>Version ${esc(c.v)} · Build ${esc(c.b)}</h3><ul>${c.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`).join('')}${foot('')}`,null));
$('#projSel').addEventListener('change',e=>location.hash=e.target.value?'p-'+e.target.value:'');
$('#newBtn').addEventListener('click',()=>db?newProjDlg():setStatus('Not connected yet'));$('#newBtn2').addEventListener('click',()=>db&&newProjDlg());
$('#homeCards').addEventListener('click',e=>{const c=e.target.closest('[data-p]');if(c)location.hash='p-'+c.dataset.p});
$('#homeCards').addEventListener('keydown',e=>{const c=e.target.closest('[data-p]');if(c&&e.key==='Enter')location.hash='p-'+c.dataset.p});
$('#tabs').addEventListener('click',e=>{const mb=e.target.closest('#moreBtn');if(mb){const m=$('#moreMenu');m.hidden=!m.hidden;mb.setAttribute('aria-expanded',String(!m.hidden));if(!m.hidden)m.querySelector('button:not([hidden])')?.focus();return}const b=e.target.closest('[data-t]');if(!b)return;$('#moreMenu').hidden=true;$('#moreBtn').setAttribute('aria-expanded','false');tab=b.dataset.t;show(tab);renderAll()});
document.addEventListener('click',e=>{const m=$('#moreMenu');if(m&&!m.hidden&&!e.target.closest('.moreW')){m.hidden=true;$('#moreBtn').setAttribute('aria-expanded','false')}});document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=$('#moreMenu');if(m&&!m.hidden){m.hidden=true;$('#moreBtn').setAttribute('aria-expanded','false');$('#moreBtn').focus()}}});
$('#zCards').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(b)zoneDlg(b.dataset.z)});
$('#bTools').addEventListener('click',e=>{const f=e.target.closest('[data-bfilt]');if(f){bFilt=f.dataset.bfilt;renderBoard();return}
 const a=e.target.closest('[data-ball]');if(a){const o=a.dataset.ball==='1';for(const z of zones)bFold[z.id]=o;saveFold('ft_bfold',bFold);renderBoard()}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-rtab]');if(!t)return;roomTab=t.dataset.rtab;const b=$('#rdBody');if(b)b.dataset.tab=roomTab;for(const x of $$('[data-rtab]'))x.setAttribute('aria-selected',x===t);});
for(const id of ['#bKpis','#bAttn'])$(id).addEventListener('click',e=>{const f=e.target.closest('[data-bfilt]');if(f){bFilt=f.dataset.bfilt;renderBoard();$('#bTools')?.scrollIntoView({block:'nearest'});return}const r=e.target.closest('[data-r]');if(r)roomDlg(r.dataset.r,true)});
$('#bTable').addEventListener('click',e=>{const tg=e.target.closest('[data-bf]');if(tg){if(bFilt!=='all')return;const id=tg.dataset.bf;bFold[id]=!zOpen(bFold,id,zRooms(id).length);saveFold('ft_bfold',bFold);renderBoard();return}const z=e.target.closest('[data-z]'),r=e.target.closest('[data-r]');if(z)zoneDlg(z.dataset.z);if(r)roomDlg(r.dataset.r,true)});
$('#zFind').addEventListener('input',renderZones);$('#zFilt').addEventListener('change',renderZones);
$('#addZones').addEventListener('click',addZonesDlg);$('#addZones2').addEventListener('click',addZonesDlg);
$('#pAdd').addEventListener('click',()=>paperDlg(null));$('#pFilt').addEventListener('change',renderPaper);$('#pTypeF').addEventListener('change',renderPaper);
$('#pTypeF').innerHTML='<option value="">All schedules</option>'+[...REQF,...OPTF].map(f=>`<option>${esc(f)}</option>`).join('');
$('#pList').addEventListener('click',e=>{const c=e.target.closest('[data-f]');if(c)paperDlg(c.dataset.f)});
$('#pList').addEventListener('keydown',e=>{const c=e.target.closest('[data-f]');if(c&&e.key==='Enter')paperDlg(c.dataset.f)});
$('#uDate').addEventListener('change',()=>{uDirty=false;setRecap();updText()});$('#uRecap').addEventListener('change',()=>{uDirty=false;uWkDirty=false;syncRecap();updText()});$('#uDryLink').addEventListener('change',()=>{uDirty=false;updText()});$('#uWkNote').addEventListener('input',()=>{uWkDirty=true;uDirty=false;updText()});$('#uPlan').addEventListener('input',()=>{uDirty=false;updText()});$('#uNarr').addEventListener('change',()=>{uDirty=false;updText()});
$('#uAud').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;aud=b.dataset.a;for(const x of $$('#uAud button'))x.setAttribute('aria-pressed',x===b);uDirty=false;syncRecap();updText()});
$('#uMail').addEventListener('input',()=>{uDirty=true});
$('#uCopy').addEventListener('click',async()=>{const el=$('#uMail');const html=el.innerHTML,txt=el.innerText;const ap=async ok=>{if(!ok)return;if(aud!=='int')markMailSent($('#uDate').value||today());try{const x=await approveRecap();if(x)$('#uMsg').textContent+=x}catch(er){$('#uMsg').textContent+=' Could not approve the weekly report: '+(er?.message||er)}};
 try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([txt],{type:'text/plain'})})]);$('#uMsg').textContent='Copied with formatting. Paste it into your email.';await ap(1)}
 catch{try{const r=document.createRange();r.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);document.execCommand('copy');sel.removeAllRanges();$('#uMsg').textContent='Copied with formatting. Paste it into your email.';await ap(1)}catch{$('#uMsg').textContent='Select the email text and press Ctrl+C to copy.'}}});
$('#setupForm').addEventListener('input',e=>{if(e.target.id!=='sMapOn')setupDirty=true});
$('#setupForm').addEventListener('submit',async e=>{if(!isMgr){e.preventDefault();return}e.preventDefault();const v=s=>$(s).value.trim();
 const upd={name:v('#sName'),customer:v('#sCust'),job:v('#sJob'),address:v('#sAddr'),contactName:v('#sCName'),contactEmail:v('#sCEmail'),cc:v('#sCc'),start:v('#sStart'),closed:!!$('#sClosed').value,
  pcName:v('#sPcN'),pcPhone:v('#sPcP'),pcEmail:v('#sPcE'),pmName:v('#sPmN'),pmPhone:v('#sPmP'),pmEmail:v('#sPmE'),stakeLink:v('#sLink'),docuSketch:(u=>{u=String(u||'').trim();if(u&&!/^[a-z]+:\/\//i.test(u))u='https://'+u.replace(/^\/+/,'');u=u.replace(/^http:\/\//i,'https://');return /^https:\/\/[^\s.\/]+\.\S+$/i.test(u)?u:''})(v('#sDocuS'))};
 const est=Math.round(num(v('#sEst')));if(est>0)upd.estDays=est;
 {const wk=+$('#sWk')?.value;if([5,6,7].includes(wk))upd.workWeek=wk}{const ot=$('#sOneThread');if(ot)upd.oneThread=ot.checked}{const ch=num($('#sCeilH')?.value);if(ch>=6&&ch<=60)upd.ceilH=ch}{const mb=$('#sMailBy');if(mb)upd.mailBy=/^\d\d:\d\d$/.test(mb.value)?mb.value:''}if(String(v('#sStale')).trim()!==''){const sd=Math.round(num(v('#sStale')));if(sd>=0)upd.staleDays=sd}if(String(v('#sDryN')).trim()!==''){const dn=Math.round(num(v('#sDryN')));if(dn>=0)upd.dryDays=dn}
 if(isMgr)upd.scopeTpl=$('#sTpl').value.split('\n').map(s=>s.trim()).filter(Boolean).map(t=>({id:nid(),text:t}));
 try{await db.doc('projects/'+pid).update(upd);for(const i of $$('#setupForm [data-sq]')){const r=rOf(i.dataset.sq),v=Math.max(0,Math.round(num(i.value)));if(r&&v!==num(r.sqft))await db.doc(`projects/${pid}/rooms/${r.id}`).update({sqft:v})}setupDirty=false;$('#sMsg').textContent='Saved.'}catch(er){$('#sMsg').textContent='Could not save: '+(er.message||er.code)}});
$('#setupForm').addEventListener('click',async e=>{if(e.target.id!=='sDel')return;const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete this project';return}try{await db.doc('projects/'+pid).delete();location.hash=''}catch(er){$('#sMsg').textContent=er.message||er.code}});
addEventListener('hashchange',route);

/* ---------- boot ---------- */
$('#vtag').textContent=`Version ${CHANGES[0].v} · Build ${BUILD}`;
renderHome();
(async()=>{
 const t=setTimeout(()=>setStatus('Still connecting… data may not be available yet.'),10000);
 db=await platformUse('db');if(db){offLoad();db=wrapDb(db)}user=await platformUse('user');assets=await platformUse('assets');if(assets){const A=assets;assets={upload:(...a)=>navigator.onLine?A.upload(...a):Promise.reject(new Error('No signal. Photos and schedules need signal. Try again when you\'re back online.'))}}setTimeout(offKick,1500);
 if(!db){clearTimeout(t);setStatus('Sign in to Claude to use this app.');return}
 if(user){me=await user.me();const c=await user.can('data.write');canW=c!==false;try{canEditApp=!!(await user.canEdit())}catch{canEditApp=false}}
 if(canW){applyRole();pplSub()}
 if(!canW)tab='stake';
 db.collection('projects').onSnapshot(s=>{clearTimeout(t);setStatus(s.metadata.fromCache?'Syncing…':(!canW?'View only':isMgr?'Live · manager':'Live'));
  offSub('projects',s.docs.map(d=>({id:d.id,...d.data()})),v=>{projects=v.sort((a,b)=>(!!a.closed-!!b.closed)||(b.created||0)-(a.created||0));if(pid){const np=projects.find(p=>p.id===pid);if(np)P=np}});
  if(pid){const np=projects.find(p=>p.id===pid)||null;if(np&&!subs.length)openProject(pid);else if(np){P=np;renderSel();renderAll()}else if(!s.metadata.fromCache){P=null;renderSel();renderHome()}}else{renderSel();renderHome()}
 },e=>{clearTimeout(t);setStatus('Projects unavailable ('+e.code+')')});
 route();
})();
}
</script>
</body>
</html>
