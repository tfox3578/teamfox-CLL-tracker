
/* ---------- render ---------- */
function renderSel(){const s=$('#projSel');if(!canW){s.innerHTML='';s.hidden=true;return}s.innerHTML='<option value="">All projects</option>'+projects.map(p=>`<option value="${esc(p.id)}">${esc(p.name||'Untitled')}${p.closed?' (closed)':''}</option>`).join('');s.value=pid}
function renderHome(){if(!canW){$('#homeCards').innerHTML='';$('#homeEmpty').hidden=true;if(!P)show('stake');return}
 $('#homeEmpty').hidden=projects.length>0;
 $('#homeCards').innerHTML=projects.map(p=>{const si=Number.isInteger(p.stage)?STAGES[p.stage]:'';return`<div class="card go" tabindex="0" data-p="${esc(p.id)}"><div class="mut sm">${esc(p.customer||'')}${p.job?' · '+esc(p.job):''}</div><h3 style="margin:4px 0 8px">${esc(p.name||'Untitled')}</h3><div class="row sm">${si?`<span class="chip new">${esc(si)}</span>`:''}<span class="mut">${p.start?'Started '+esc(fdate(p.start)):''}${p.closed?' · closed':''}</span></div></div>`}).join('');
 show('home');
}
function schedLine(){const n=jobDay();const e=num(P.estDays);return n?`day ${n}${e?' of '+e+' est.':''}`:''}
function renderZones(){
 const pct=avg(rooms);const rf=rooms.filter(roomDone).length;const zs=sortBy(zones);const zf=zs.filter(z=>zoneDone(zRooms(z.id))).length;const dr=dryingRooms().length;
 $('#zTitle').textContent=(P.name||'')+(P.customer?' · '+P.customer:'');$('#zPct').textContent=pct+'%';$('#zBar').style.width=pct+'%';
 const T=tally(rooms);$('#zSub').textContent=zones.length?`${T.d} of ${T.n} tasks done (${T.left} left) · ${rf} of ${rooms.length} rooms complete${dr?` · ${dr} drying`:''} · ${zf} of ${zones.length} zones finished${schedLine()?' · '+schedLine():''} · ${wMode()}`:'No zones yet';
 const cur=stageIdx();$('#zStage').innerHTML=`<div class="sm mut">Project stage${cur>=0?` · ${cur+1} of 6`:''}</div><div style="display:flex;gap:4px;margin:4px 0" aria-hidden="true">${STAGES.map((s,i)=>`<span style="flex:1;height:8px;border-radius:4px;background:${i<cur?'var(--grn2)':i===cur?'var(--org)':'var(--line)'}"></span>`).join('')}</div><b>${cur>=0?esc(STAGES[cur]):'Not set'}</b>`;
 $('#zBars').innerHTML=zs.map(z=>{const p=zPct(z.id);return`<div class="r"><span class="sm">${esc(z.name)}</span>${bar(p)}<span class="sm">${p}%</span></div>`}).join('')||'<p class="sm mut">Add zones to see progress.</p>';
 const q=$('#zFind').value.trim().toLowerCase(),f=$('#zFilt').value;
 const list=zs.filter(z=>{const rs=zRooms(z.id),p=avg(rs);const txt=(z.name+' '+(z.floor||'')+' '+rs.map(r=>r.name).join(' ')).toLowerCase();
  return(!q||txt.includes(q))&&(!f||(f==='done'?zoneDone(rs):f==='doing'?!zoneDone(rs)&&(p>0||rs.some(isDried)):f==='mine'?rs.some(r=>myRoom(today(),r)):f==='attn'?rs.some(needsAttn):!zoneDone(rs)))});
 $('#zEmpty').hidden=zones.length>0;
 $('#zCards').innerHTML=list.map(z=>{const rs=zRooms(z.id),p=avg(rs),fin=rs.filter(roomDone).length,iss=rs.filter(r=>r.issue).length,dry=rs.filter(r=>dryStage(r)==='drying').length;
  return`<button class="zc ${zoneDone(rs)?'done':''}" data-z="${esc(z.id)}"><span class="row" style="justify-content:space-between"><h3>${esc(z.name)}</h3><b>${p}%</b></span><div class="sm mut">${esc(z.floor||'')}</div>${bar(p)}<div class="sm">${rs.length?tally(rs).left+' tasks left · '+fin+' of '+rs.length+' rooms complete':'no rooms yet'}${dry?` · <span style="color:var(--blu)">${dry} drying</span>`:''}${iss?` · <span class="bad">${iss} issue${iss>1?'s':''}</span>`:''}</div></button>`}).join('');
 renderNarr('#zNarr');
}
function renderBoard(){
 const cur=stageIdx();$('#bStageName').textContent=cur>=0?STAGES[cur]+(P.stageLog?.[cur]?` · since ${tdate(P.stageLog[cur].at)}`:''):'Not set';
 $('#bStage').innerHTML=stageHTML(isMgr&&canW);$('#bStageHint').textContent=stageHint();
 const T=tally(rooms),pct=avg(rooms),rf=rooms.filter(roomDone).length,dr=dryingRooms();const d=today();const rq=reqFor(d);const sent=rq.filter(q=>reqState(d,q)!=='miss').length;
 const n=jobDay(d);
 const attnRooms=rooms.filter(r=>rFlags(r).length);const inprog=rooms.length-rf-dr.length;
 $('#bKpis').innerHTML=`<div class="kpi"><span class="sm mut">Job complete</span><b>${pct}%</b>${bar(pct)}<span class="sm mut">${T.d} of ${T.n} tasks${n?` · day ${n}${num(P.estDays)?' of '+num(P.estDays):''}`:''}</span>${isMgr&&canW?`<label class="row xs mut" style="gap:6px">Estimated days<input type="number" min="1" id="bEst" value="${esc(P.estDays||'')}" style="width:72px;min-height:32px;margin:0"></label>`:`<span class="xs mut">${esc(wMode())}</span>`}</div>
 <div class="kpi"><span class="sm mut">Rooms complete</span><b>${rf} <span class="sm mut">/ ${rooms.length}</span></b><span class="sm mut">${dr.length} drying · ${Math.max(0,inprog)} in progress</span></div>
 <div class="kpi"><span class="sm mut">Needs attention</span><b class="${attnRooms.length?'bad':''}">${attnRooms.length} <span class="sm mut">rooms</span></b>${attnRooms.length?`<button type="button" class="lnk sm" data-bfilt="attn" style="align-self:flex-start;padding:0">Review the list</button>`:'<span class="sm mut">Nothing flagged</span>'}</div>
 <div class="kpi"><span class="sm mut">Schedules today</span><b class="${sent<rq.length?'bad':''}">${sent} <span class="sm mut">/ ${rq.length}</span></b><span class="sm mut">${dayType(d)==='equip'?'Equipment-only day':'Work day'}${sent<rq.length?' · '+rq.filter(q=>reqState(d,q)==='miss').map(q=>esc(q.short)).join(', ')+' due':''}</span></div>`;
 const e=$('#bEst');if(e)e.addEventListener('change',async()=>{const v=Math.max(1,Math.round(num(e.value)));try{await db.doc('projects/'+pid).update({estDays:v});logAct(null,null,'setup','Estimated days set to '+v)}catch{}});
 const zs=sortBy(zones);
 const bmatch=r=>bFilt==='mine'?myRoom(d,r):bFilt==='attn'?needsAttn(r):true;
 $('#bTools').innerHTML=zs.length?`<div class="seg" role="group" aria-label="Show rooms">${[['all','All rooms'],['mine','My rooms today'],['attn','Needs attention']].map(([k,l])=>`<button type="button" data-bfilt="${k}" aria-pressed="${bFilt===k}">${l}</button>`).join('')}</div>${zs.length>1&&bFilt==='all'?`<span class="row" style="gap:6px"><button type="button" class="lnk" data-ball="1">Expand all</button><button type="button" class="lnk" data-ball="0">Collapse all</button></span>`:''}`:'';
 const zrows=zs.map(z=>{const all=zRooms(z.id),rs=all.filter(bmatch);if(bFilt!=='all'&&!rs.length)return'';const p=avg(all);const op=bFilt!=='all'||zOpen(bFold,z.id,all.length);
  return`<tr class="zh${op?' open':''}"><td><button type="button" class="zf-tg" data-bf="${esc(z.id)}" aria-expanded="${op}" aria-label="${op?'Fold':'Open'} ${esc(z.name)}"><span class="zf-ch" aria-hidden="true"></span></button><button class="rn z" data-z="${esc(z.id)}">${esc(z.name)}</button> <span class="xs mut">${esc(z.floor||'')}${op?'':` · ${all.length} rooms`}${bFilt!=='all'?` · ${rs.length} of ${all.length} shown`:''}</span></td><td>${bar(p)}</td><td>${p}%</td><td>${!op&&all.some(needsAttn)?`<span class="chip flag">${all.filter(needsAttn).length} need attention</span>`:''}</td><td></td></tr>`+(op?rs.map(r=>{const it=items(r),dn=it.filter(i=>i.done).length,rp=rPct(r),cw=roomCrew(d,r.id);
   return`<tr><td style="padding-left:18px"><button class="rn" data-r="${esc(r.id)}">${esc(r.name)}</button>${r.issue?' <span class="bad sm">issue</span>':''}</td><td><div class="row" style="flex-wrap:nowrap">${bar(rp).replace('class="prog','style="flex:1" class="prog')}<span class="sm" style="width:3em">${rp}%</span></div></td><td class="sm">${dn}/${it.length}${r.pctMode==='manual'?' <span class="chip">by hand</span>':''}</td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${stChip(r)}${flagBadge(r)}</span></td><td class="sm">${cw.map(c=>c.uid?who(c.uid):esc(c.name)).join(', ')||'<span class="mut">No one</span>'}</td></tr>`}).join(''):'')}).join('');
 $('#bTable').innerHTML=zs.length?'<thead><tr><th>Room</th><th style="width:34%">Progress</th><th>Tasks</th><th>Status</th><th>Crew today</th></tr></thead><tbody>'+(zrows||`<tr><td colspan="5" class="mut">${bFilt==='mine'?'You aren\u2019t signed in to any rooms today.':'No rooms need attention right now.'}</td></tr>`)+'</tbody>':'<tr><td class="mut">Add zones and rooms to see the board.</td></tr>';
 {const at=$('#bAttn');if(at){const L=attnRooms.map(r=>({r,f:rFlags(r)}));at.hidden=!L.length;at.innerHTML=L.length?`<div class="row" style="justify-content:space-between"><h3 style="margin:0">Needs attention</h3><span class="sm mut">${Math.min(6,L.length)} of ${L.length}</span></div><ul>${L.slice(0,6).map(({r,f})=>`<li>${ATTN_SVG}<span><button type="button" class="lnk" data-r="${esc(r.id)}">${esc(r.name)}</button> <span class="xs mut">${esc(zOf(r.zoneId)?.name||'')}</span><br><span class="sm mut">${esc(f.join(', '))}</span></span></li>`).join('')}</ul>${L.length>6?`<button type="button" class="lnk sm" data-bfilt="attn" style="padding:0">See all ${L.length}</button>`:''}`:''}}
 renderNarr('#bNarr');
 $('#bAct').innerHTML=acts.filter(a=>a.date===d).slice(0,8).map(a=>`<div class="upd"><b>${place(a)}</b> <span class="mut">${esc(ftime(a.at))} · ${who(a.by)}</span><div>${esc(a.text)}</div></div>`).join('')||'<p class="sm mut">Nothing logged yet today.</p>';
 names($('#v-board'));
}
const place=a=>a.kind==='paper'?'Schedules':a.kind==='stage'||a.kind==='narr'||a.kind==='setup'||a.kind==='share'?'Project':esc(a.zone||'')+(a.room?' › '+esc(a.room):'');
let actMore=0;
function renderActivity(){const t=today();
 const by={};for(const a of acts)(by[a.date]=by[a.date]||[]).push(a);const older=Object.keys(by).filter(d=>d!==t).sort().reverse();
 const card=a=>`<div class="card" style="margin-bottom:8px"><div class="row" style="justify-content:space-between"><b>${place(a)}</b><span class="sm mut">${esc(ftime(a.at))} · ${who(a.by)}</span></div><div>${esc(a.text)}</div>${(a.photos||[]).length?`<div class="thumbs" style="margin-top:6px">${a.photos.map(id=>`<img alt="Photo" src="/_blob/${encodeURIComponent(id)}">`).join('')}</div>`:''}</div>`;
 const day=d=>`<h3>${d===t?'Today · ':''}${esc(fdate(d))}</h3>`+(by[d]||[]).sort((a,b)=>b.at-a.at).map(card).join('');
 const shown=older.slice(0,actMore),left=older.length-shown.length;
 $('#actList').innerHTML=(by[t]?day(t):`<h3>Today · ${esc(fdate(t))}</h3><p class="mut">Nothing logged yet today. Checked items, notes, progress changes and photos show up here as the crew works.</p>`)
  +shown.map(day).join('')
  +(left?`<div class="row" style="justify-content:center;margin:16px 0"><button type="button" id="actOlder">Show older activity</button><span class="sm mut">${left} earlier day${left===1?'':'s'}</span></div>`:actMore?`<div class="row" style="justify-content:center;margin:16px 0"><span class="sm mut">That’s everything.</span><button type="button" class="lnk" id="actLess">Show today only</button></div>`:'');
 names($('#actList'));
}
$('#actList').addEventListener('click',e=>{if(e.target.id==='actOlder'){actMore+=3;renderActivity()}else if(e.target.id==='actLess'){actMore=0;renderActivity();window.scrollTo(0,0)}});

/* ---------- close out ---------- */
function renderCloseout(){const d=today();$('#coDate').textContent=fdate(d);
 const rq=reqFor(d),miss=rq.filter(q=>reqState(d,q)==='miss');const nr=narrOf(d);
 const worked=rooms.filter(r=>roomCrew(d,r.id).length);const noUpd=worked.filter(r=>!acts.some(a=>a.roomId===r.id&&a.date===d&&a.kind!=='crew'));
 const check=rooms.filter(r=>rStatus(r)[0]==='check');const longDry=dryN()?rooms.filter(r=>dryStage(r)==='drying'&&dryDay(r)>dryN()):[];
 const iss=rooms.filter(r=>r.issue);
 const row=(ok,t,sub,btn)=>`<div class="ck-row"><span class="ck-ic ${ok===null?'ck-na':ok?'ck-ok':'ck-no'}" aria-hidden="true">${ok===null?'–':ok?'✓':'!'}</span><span><b>${t}</b><span class="sm mut" style="display:block">${sub}</span></span>${btn||'<span></span>'}</div>`;
 const go=(t,l)=>!isMgr&&(t==='update'||t==='share'||t==='setup'||t==='closeout')?'':`<button type="button" data-goto="${t}">${l}</button>`;
 const items=[
  [miss.length===0,`Required schedules (${dayType(d)==='equip'?'equipment-only day':'work day'})`,miss.length?'Missing: '+esc(miss.map(q=>q.short).join(', ')):`All ${rq.length} uploaded`,miss.length?go('paper','Schedules'):''],
  [!!nr?.text,'Daily narrative',nr?.text?`Written${nr.share?' · shown to stakeholders':''}`:'Not written yet',nr?.text?'':go('board','Write it')],
  [worked.length?noUpd.length===0:null,'Rooms worked today are updated',worked.length?(noUpd.length?'No update yet: '+esc(noUpd.map(r=>r.name).join(', ')):`All ${worked.length} rooms with crew have updates`):'No crew assigned to rooms today',''],
  [check.length===0,'Drying status set where scope is done',check.length?'Needs dry check: '+esc(check.map(r=>r.name).join(', ')):'Nothing waiting',''],
  [dryN()?longDry.length===0:null,dryN()?`Drying under ${dryN()+1} days`:'Long drying check',!dryN()?'Turned off in Setup':longDry.length?esc(longDry.map(r=>`${r.name} (day ${dryDay(r)})`).join(', ')):'No long-running drying',''],
  ...(()=>{const by=new Map();for(const a of acts)if(a.kind==='dayend'&&a.date===d&&!by.has(a.by))by.set(a.by,a);const l=[...by.values()];return l.length?[[l.every(a=>!(a.open||[]).length),'Crew done for today',l.map(a=>`${who(a.by)} ${esc(ftime(a.at))}${(a.open||[]).length?': '+esc(a.open.join('; ')):''}`).join('<br>'),'']]:[]})(),
  [iss.length===0,'Open issues',iss.length?esc(iss.map(r=>`${r.name}: ${r.issue}`).join(' · ')):'None','']];
 const allOk=items.every(i=>i[0]!==false);
 $('#coList').innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${allOk?'All clear for today':`${items.filter(i=>i[0]===false).length} item${items.filter(i=>i[0]===false).length>1?'s':''} left`}</h3>${isMgr?`<button type="button" class="${allOk?'pri':''}" data-goto="update">Draft daily email</button>`:''}</div>`+items.map(i=>row(...i)).join('');names($('#coList'));
 const fl=sortBy(rooms).filter(r=>rFlags(r).length);
 $('#coFlags').innerHTML=`<h3>Flagged rooms</h3>`+(fl.length?fl.map(r=>`<div class="req"><span><button type="button" class="lnk" data-r="${esc(r.id)}">${esc((zOf(r.zoneId)||{}).name||'')} › ${esc(r.name)}</button> ${flagChips(r)}</span>${stChip(r)}</div>`).join(''):'<p class="sm mut">Nothing flagged.</p>')+`<p class="xs mut" style="margin:8px 0 0">Flags: ${staleN()?`no update in ${staleN()}+ days`:'no-update flag off'}, ${dryN()?`drying past ${dryN()} days`:'long-drying flag off'}, past the timeline end date, or scope done with no drying status. Change the day counts in Setup.</p>`;
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-goto]');if(!g)return;tab=g.dataset.goto;show(tab);renderAll();scrollTo(0,0)});
$('#coFlags').addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(r)roomDlg(r.dataset.r,true)});

/* ---------- timeline ---------- */
function drySeg(r){const st=dryStage(r),s=dryStart(r);if(!okDate(s)||!st)return null;if(st==='drying')return[s,today(),true];const e=okDate(r.dryAt)&&r.dryAt>=s?r.dryAt:s;return[s,e,false]}
function tlRange(){const ds=[];for(const x of rooms){if(showPlan(x)){if(okDate(x.gStart))ds.push(x.gStart);if(okDate(x.gEnd))ds.push(x.gEnd)}const g=drySeg(x);if(g)ds.push(g[0],g[1])}for(const z of zones){const sp=zSpan(z);if(sp)ds.push(sp[0],sp[1])}
 let s=okDate(P.start)?P.start:today(),e=addDays(s,Math.max(7,num(P.estDays)||10)-1);for(const d of ds){if(d<s)s=d;if(d>e)e=d}return{s,e,n:dd(s,e)+1}}
function zSpan(z){const ds=[];for(const r of zRooms(z.id)){if(okDate(r.gStart)&&okDate(r.gEnd)&&showPlan(r))ds.push(r.gStart,r.gEnd);const g=drySeg(r);if(g)ds.push(g[0],g[1])}if(ds.length){ds.sort();return[ds[0],ds[ds.length-1],true]}if(okDate(z.gStart)&&okDate(z.gEnd))return[z.gStart,z.gEnd,false];return null}
function tlHTML(edit,avail,allOpen){const{s,n}=tlRange();const lw=edit?440:(avail&&avail<600?130:200);const dw=Math.max(26,Math.min(90,Math.floor(((avail||1000)-lw-4)/n)));const W=dw*n;const td=dd(s,today());
 const pos=(a,b)=>`left:${dd(s,a)*dw}px;width:${Math.max(1,dd(a,b)+1)*dw-2}px`;
 const ticks=[];for(let i=0;i<n;i++){const d=addDays(s,i);if((n<=21&&dw>=40)||pdate(d).getDay()===1||i===0)ticks.push(`<span style="left:${i*dw}px">${esc(pdate(d).toLocaleDateString('en-US',{month:'numeric',day:'numeric'}))}</span>`)}
 const tl=td>=0&&td<n?`<div class="tl" style="left:${td*dw+dw/2}px" title="Today"></div>`:'';
 const ed=(kind,x)=>edit?`<div class="gedit" data-g="${kind}:${esc(x.id)}"><input type="date" aria-label="${esc(x.name)} start" data-gs value="${esc(x.gStart||'')}"><input type="date" aria-label="${esc(x.name)} end" data-ge value="${esc(x.gEnd||'')}"><button type="button" data-shift="-1" aria-label="End ${esc(x.name)} one day earlier">−1d</button><button type="button" data-shift="1" aria-label="End ${esc(x.name)} one day later">+1d</button>${x.gStart||x.gEnd?`<button type="button" class="lnk" data-gclear>Clear</button>`:''}</div>`:'';
 let h=`<div class="gantt" style="--dw:${dw}px;grid-template-columns:${lw}px ${W}px;width:${W+lw+2}px"><div class="gl z" style="min-height:34px">Zone / room</div><div class="gh" style="width:${W}px">${ticks.join('')}</div>`;
 for(const z of sortBy(zones)){const sp=zSpan(z),rs=zRooms(z.id),p=avg(rs);const op=allOpen||zOpen(tFold,z.id,rs.length);const nl=rs.filter(x=>['late','behind'].includes(gState(x))).length;
  const zEd=sp&&sp[2]?(edit?`<div class="gedit" title="Set by its rooms: earliest start to latest finish, drying included"><input type="date" disabled aria-label="${esc(z.name)} start, set by its rooms" value="${esc(sp[0])}"><input type="date" disabled aria-label="${esc(z.name)} end, set by its rooms" value="${esc(sp[1])}"><span class="xs mut" style="align-self:center;line-height:1.2">Set by<br>its rooms</span></div>`:''):ed('z',z);
  h+=`<div class="gl z"><span class="row" style="gap:4px;flex-wrap:nowrap">${allOpen?'':`<button type="button" class="zf-tg${op?' open':''}" data-tf="${esc(z.id)}" aria-expanded="${op}" aria-label="${op?'Fold':'Open'} ${esc(z.name)}"><span class="zf-ch" aria-hidden="true"></span></button>`}<span>${esc(z.name)} <span class="xs mut">${p}%${op?'':` · ${rs.length} room${rs.length===1?'':'s'}`}</span>${!op&&nl?` <span class="chip flag" style="font-size:11px">${nl} behind</span>`:''}</span></span>${zEd}</div><div class="gt" style="width:${W}px">${tl}${sp?`<div class="gb z${zoneDone(rs)?' done':''}" style="${pos(sp[0],sp[1])}"><i style="width:${p}%"></i><span>${esc(sdate(sp[0]))} to ${esc(sdate(sp[1]))}</span></div>`:''}</div>`;
  if(op)for(const r of rs){const rp=rPct(r),dn=roomDone(r);const gs=gState(r),lt=gs==='late'||gs==='behind';h+=`<div class="gl"><span style="padding-left:10px">${esc(r.name)} <span class="xs mut">${rp}%</span></span>${ed('r',r)}</div><div class="gt" style="width:${W}px">${tl}${okDate(r.gStart)&&okDate(r.gEnd)&&showPlan(r)?`<div class="gb${dn?' done':''}${lt?' '+gs:''}" style="${pos(r.gStart,r.gEnd)}"${lt?` title="${esc(GS[gs])}"`:''}><i style="width:${dn?100:rp}%"></i><span>${esc(rStatus(r)[1])}${gs==='late'?' · past finish':gs==='behind'?' · behind':''}</span></div>`:''}${(()=>{const g=drySeg(r);return g?`<div class="gd${g[2]?' on':''}" style="${pos(g[0],g[1])}" title="Drying ${esc(sdate(g[0]))} to ${g[2]?'today':esc(sdate(g[1]))}"><span>Drying ${esc(sdate(g[0]))}${g[2]?' to today':g[1]!==g[0]?' to '+esc(sdate(g[1])):''}</span></div>`:''})()}</div>`}}
 return h+'</div>'}
function renderTimeline(){if(!zones.length){$('#tlChart').innerHTML='<div class="empty"><p class="mut">Add zones and rooms, then set their dates here.</p></div>';return}
 const ed=isMgr&&canW;if(ed&&$('#tlChart').contains(document.activeElement)&&document.activeElement.type==='date')return;
 $('#tlHelp').textContent=ed?'Set start and end dates for a zone, a room, or both. −1d and +1d change only the end date; the start date changes only when you type it. +1d on a blank row starts it today and ends it tomorrow. The red line is today. Bars fill as work gets done.':'Planned dates for each zone and room. The red line is today; bars fill as work gets done.';
 $('#tlNote').textContent=P.showTimeline?'Visible to stakeholders':'Hidden from stakeholders';
 $('#tlChart').innerHTML=(zones.length>1?tlAllBtns():'')+tlHTML(ed,$('#v-timeline').clientWidth)}
const tlAllBtns=()=>`<div class="row noprint" style="justify-content:flex-end;gap:6px;margin-bottom:6px"><button type="button" class="lnk" data-tall="1">Expand all</button><button type="button" class="lnk" data-tall="0">Collapse all</button></div>`;
function tlFoldClick(e,rerender){const t=e.target.closest('[data-tf]');if(t){const id=t.dataset.tf;tFold[id]=!zOpen(tFold,id,zRooms(id).length);saveFold('ft_tfold',tFold);rerender();return true}
 const a=e.target.closest('[data-tall]');if(a){const o=a.dataset.tall==='1';for(const z of zones)tFold[z.id]=o;saveFold('ft_tfold',tFold);rerender();return true}return false}
async function gSave(kind,id,patch){const path=kind==='z'?`projects/${pid}/zones/${id}`:`projects/${pid}/rooms/${id}`;await db.doc(path).update(patch)}
$('#tlChart').addEventListener('change',async e=>{const box=e.target.closest('[data-g]');if(!box)return;const[kind,id]=box.dataset.g.split(':');const s=box.querySelector('[data-gs]').value,en=box.querySelector('[data-ge]').value;const isS=e.target.hasAttribute('data-gs');
 if(isS&&s===''){try{await gSave(kind,id,{gStart:'',gEnd:''});const x=kind==='z'?zOf(id):rOf(id);logAct(kind==='z'?x:zOf(x?.zoneId),kind==='r'?x:null,'plan',`Timeline: ${x?.name} dates cleared`)}catch{}return}
 if(!isS&&en===''){try{await gSave(kind,id,{gEnd:''})}catch{}return}
 if(!okDate(e.target.value))return;
 const patch={};if(okDate(s))patch.gStart=s;if(okDate(en))patch.gEnd=en;if(patch.gStart&&!patch.gEnd&&!okDate(en))patch.gEnd=s;if(patch.gStart&&patch.gEnd&&patch.gEnd<patch.gStart)patch.gEnd=patch.gStart;
 try{await gSave(kind,id,patch);const x=kind==='z'?zOf(id):rOf(id);logAct(kind==='z'?x:zOf(x?.zoneId),kind==='r'?x:null,'plan',`Timeline: ${x?.name} ${sdate(patch.gStart||x?.gStart)} to ${sdate(patch.gEnd||x?.gEnd)}`)}catch{}});
$('#tlChart').addEventListener('click',async e=>{if(tlFoldClick(e,renderTimeline))return;const box=e.target.closest('[data-g]');if(!box)return;const[kind,id]=box.dataset.g.split(':');
 if(e.target.closest('[data-gclear]')){try{await gSave(kind,id,{gStart:null,gEnd:null})}catch{}return}
 const b=e.target.closest('[data-shift]');if(!b)return;const k=+b.dataset.shift;const x=kind==='z'?zOf(id):rOf(id);if(!x)return;
 if(k>0&&!okDate(x.gStart)&&!okDate(x.gEnd)){const t=today();try{await gSave(kind,id,{gStart:t,gEnd:addDays(t,1)});logAct(kind==='z'?x:zOf(x.zoneId),kind==='r'?x:null,'plan',`Timeline: ${x.name} set ${sdate(t)} to ${sdate(addDays(t,1))}`)}catch{}return}
 const base=okDate(x.gEnd)?x.gEnd:okDate(x.gStart)?x.gStart:null;if(!base)return;
 let ne=addDays(base,k);if(okDate(x.gStart)&&ne<x.gStart)ne=x.gStart;if(ne===x.gEnd)return;
 try{await gSave(kind,id,{gEnd:ne});logAct(kind==='z'?x:zOf(x.zoneId),kind==='r'?x:null,'plan',`Timeline: ${x.name} end date ${sdate(ne)}`)}catch{}});

/* ---------- daily email ---------- */
const EM={h:'font-family:Arial,Helvetica,sans-serif;color:#1f2a26;font-size:14px;line-height:1.5',h2:'font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#00543c;margin:18px 0 6px;border-bottom:2px solid #00543c;padding-bottom:3px',
 zone:'font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#1f2a26;margin:12px 0 4px',tbl:'border-collapse:collapse;width:100%;font-family:Arial,Helvetica,sans-serif;font-size:13px',
 th:'text-align:left;background:#eef3f0;border:1px solid #cfd8d3;padding:6px 8px;font-weight:bold',td:'text-align:left;border:1px solid #cfd8d3;padding:6px 8px;vertical-align:top'};
async function updText(){
 const d=$('#uDate').value||today();const day=acts.filter(a=>a.date===d);const internal=aud==='int';const cur=stageIdx();const e=esc;
 const rc=!!$('#uRecap')?.checked,rf=rc?recapFrom(weekStart(d),d):d,dp=!rc||day.length>0||!!narrOf(d)?.text||signins.some(s=>s.date===d&&entriesOf(s).length);
 const H=[`<div style="${EM.h}">`,P.oneThread!==false?`<div style="font-size:16px;font-weight:700;color:#00543c;border-bottom:2px solid #00543c;padding-bottom:6px;margin:0 0 12px">${dp?'Daily update':'Weekly recap'}${dp&&rc?' and weekly recap':''} · ${e(ldate(d))}</div>`:'',`<p style="margin:0 0 10px">Hello${P.contactName?' '+e(P.contactName.split(' ')[0]):''},</p>`,`<p style="margin:0 0 6px">${dp?`Here is the daily progress update for <b>${e(P.name||'the project')}</b> for <b>${e(ldate(d))}</b>${rc?`, followed by the weekly recap for <b>${e(fdate(rf))} to ${e(fdate(d))}</b>`:''}.`:`Here is the weekly recap for <b>${e(P.name||'the project')}</b> for <b>${e(fdate(rf))} to ${e(fdate(d))}</b>.`}</p>`];
 H.push(`<div style="${EM.h2}">Where the job stands</div><p style="margin:0">${cur>=0?`Project stage: <b>${e(STAGES[cur])}</b> (stage ${cur+1} of 6${cur<5?`; next: ${e(STAGES[cur+1])}`:''}). `:''}<b>${avg(rooms)}%</b> complete, counting work and drying. ${rooms.filter(roomDone).length} of ${rooms.length} areas complete${dryingRooms().length?`, ${dryingRooms().length} drying`:''}.</p>${eqOn()?`<p style="margin:6px 0 0"><b>Equipment on site:</b> ${e(eqLine(eqCount(allKeys(),d)))}</p>`:''}${ptJob(d)?`<p style="margin:6px 0 0"><b>Drying:</b> ${e(ptJob(d))}</p>`:''}`);
 if(internal||P.showBudget){const ph=t=>`<span style="background:#fff1e7;color:#9b3d08;padding:0 4px">[${t}]</span>`;
  H.push(`<div style="${EM.h2}">Budget</div><p style="margin:0">Burn to date: <b>${P.burn?e(money(P.burn)):ph('$ burn to date')}</b>${P.burn&&P.burnAsOf?` as of ${e(fdate(P.burnAsOf))}`:''}${P.rom?`<br>Original estimate (ROM): ${e(money(P.rom))}`:''}</p>`)}
 if(dp&&rooms.length){const sm=draftSummary(d,d).filter(x=>!/complete \(work and drying\)/.test(x));H.push(`<div style="${EM.h2}">Today's summary</div><ul style="margin:0;padding-left:20px">${sm.map(x=>`<li style="margin:2px 0">${e(x)}</li>`).join('')}</ul>`)}
 const nr=narrOf(d);if(dp&&$('#uNarr').checked&&nr?.text&&nr.inEmail!==false)H.push(`<div style="${EM.h2}">Notes from the project manager</div><p style="margin:0;white-space:pre-wrap">${e(nr.text)}</p>`);
 if(dp&&zones.length){H.push(`<div style="${EM.h2}">Progress by area</div>`);
  for(const z of sortBy(zones)){const rs=zRooms(z.id);const cw=crewOf(d,z.id);
   H.push(`<div style="${EM.zone}">${e(z.floor?z.floor+' · '+z.name:z.name)} <span style="font-weight:normal;color:#5b6661">· ${zPct(z.id)}% complete${eqOn()?` · equipment ${e(eqLine(eqCount(zoneKeys(z.id),d)))}`:''}${rdOn()&&skipOf(d,zKey(z.id))&&(internal||P.skipInCust!==false)?` · no readings: ${e(skipTxt(skipOf(d,zKey(z.id))))}`:''}</span></div>`);
   if(internal&&cw.length)H.push(`<div style="font-size:13px;margin:0 0 4px">Crew today: ${e((await crewNames(cw)).join(', '))}</div>`);
   H.push(`<table style="${EM.tbl}"><tr><th style="${EM.th};width:18%">Area</th><th style="${EM.th};width:20%">Status</th><th style="${EM.th};width:11%">Complete</th>${eqOn()?`<th style="${EM.th};width:16%">Equipment on site</th>`:''}<th style="${EM.th}">Completed today</th>${rc?`<th style="${EM.th}">Completed this week</th>`:''}${internal?`<th style="${EM.th}">Notes</th>`:''}</tr>`);
   for(const r of rs){const ra=day.filter(a=>a.roomId===r.id);const cd=new Set(items(r).filter(i=>i.done&&!i.auto).map(i=>i.text));
    const done=[...new Set(ra.filter(a=>a.kind==='done').map(a=>a.item))].filter(x=>cd.has(x));const added=ra.filter(a=>a.kind==='added').map(a=>a.item);const wk=rc?[...new Set(acts.filter(a=>a.kind==='done'&&a.roomId===r.id&&a.date>=rf&&a.date<=d).map(a=>a.item))].filter(x=>cd.has(x)):[];const notes=ra.filter(a=>a.kind==='note').reverse().map(a=>a.text);
    const st=rStatus(r);const col=st[0]==='done'?'#00543c':st[0]==='drying'||st[0]==='out'?'#1d5fa0':'#1f2a26';
    H.push(`<tr><td style="${EM.td}"><b>${e(r.name)}</b></td><td style="${EM.td};color:${col}">${e(st[1])}${ptLine(r.id,d,internal)}</td><td style="${EM.td}">${rPct(r)}%</td>${eqOn()?`<td style="${EM.td}">${(m=>m.size?e(eqStr(m)):'<span style="color:#7a8580">None</span>')(eqCount([rKey(r.id)],d))}</td>`:''}<td style="${EM.td}">${done.length?e(done.join(', ')):'<span style="color:#7a8580">None</span>'}${added.length?`<br><i>Additional work:</i> ${e(added.join(', '))}`:''}</td>${rc?`<td style="${EM.td}">${wk.length?e(wk.join(', ')):'<span style="color:#7a8580">None</span>'}</td>`:''}${internal?`<td style="${EM.td}">${notes.length?e(notes.join(' / ')):''}${r.issue?`<br><b style="color:#c4161c">Issue:</b> ${e(r.issue)}`:''}</td>`:''}</tr>`)}
   H.push('</table>')}}
 if(rc)H.push(recapMail(rf,d,dp,internal));
 if(internal&&dp){const rq=reqFor(d);H.push(`<div style="${EM.h2}">Required schedules</div><p style="margin:0">${rq.map(q=>`${e(q.short)}: <b>${e(RS[reqState(d,q)][1])}</b>`).join(' &nbsp;·&nbsp; ')}</p>`)}
 if($('#uPlan').value.trim())H.push(`<div style="${EM.h2}">Plan for the next work day</div><p style="margin:0">${e($('#uPlan').value.trim())}</p>`);
 {const lk=String(P.stakeLink||'').trim();H.push(`<p style="margin:18px 0 0"><b>View live progress:</b> ${/^https:\/\//i.test(lk)?`<a href="${e(lk)}" style="color:#333F48">${e(lk)}</a>`:'<span style="background:#fff1e7;color:#9b3d08;padding:0 4px">[Stakeholder View link]</span>'}</p>`)}
 H.push(`<p style="margin:12px 0 0">Please let me know if you have any questions.</p></div>`);
 $('#uMail').innerHTML=H.join('');updLinks();
}
function recapMail(f,t,dp,internal){const e=esc,inR=x=>x>=f&&x<=t,H=[];const note=($('#uWkNote')?.value||'').trim();
 H.push(`<div style="${EM.h2};border-top:2px solid #333F48;padding-top:12px;margin-top:24px">Weekly recap · ${e(fdate(f))} to ${e(fdate(t))}</div>`);
 if(note)H.push(`<p style="margin:0 0 8px;white-space:pre-wrap">${e(note)}</p>`);
 if(rooms.length){const sm=draftSummary(f,t,{noSched:!P.showTimeline}).filter(x=>!dp||!/complete \(work and drying\)/.test(x));H.push(`<ul style="margin:0;padding-left:20px">${sm.map(x=>`<li style="margin:2px 0">${e(x)}</li>`).join('')}</ul>`)}
 if(!dp&&zones.length){const wa=acts.filter(a=>a.kind==='done'&&inR(a.date));H.push(`<div style="${EM.h2}">Completed this week by area</div>`);
  for(const z of sortBy(zones)){H.push(`<div style="${EM.zone}">${e(z.floor?z.floor+' · '+z.name:z.name)} <span style="font-weight:normal;color:#5b6661">· ${zPct(z.id)}% complete${eqOn()?` · equipment ${e(eqLine(eqCount(zoneKeys(z.id),t)))}`:''}</span></div><table style="${EM.tbl}"><tr><th style="${EM.th};width:18%">Area</th><th style="${EM.th};width:20%">Status</th><th style="${EM.th};width:11%">Complete</th>${eqOn()?`<th style="${EM.th};width:16%">Equipment on site</th>`:''}<th style="${EM.th}">Completed this week</th></tr>`);
   for(const r of zRooms(z.id)){const cd=new Set(items(r).filter(i=>i.done&&!i.auto).map(i=>i.text));const done=[...new Set(wa.filter(a=>a.roomId===r.id).map(a=>a.item))].filter(x=>cd.has(x));const st=rStatus(r);const col=st[0]==='done'?'#00543c':st[0]==='drying'||st[0]==='out'?'#1d5fa0':'#1f2a26';
    H.push(`<tr><td style="${EM.td}"><b>${e(r.name)}</b></td><td style="${EM.td};color:${col}">${e(st[1])}${ptLine(r.id,t)}</td><td style="${EM.td}">${rPct(r)}%</td>${eqOn()?`<td style="${EM.td}">${(m=>m.size?e(eqStr(m)):'<span style="color:#7a8580">None</span>')(eqCount([rKey(r.id)],t))}</td>`:''}<td style="${EM.td}">${done.length?e(done.join(', ')):'<span style="color:#7a8580">None</span>'}</td></tr>`)}
   H.push('</table>')}}
 H.push(eqWeekHTML(f,t));
 if(rdOn()&&P.dryRepShare&&$('#uDryLink')?.checked)H.push(`<p style="margin:12px 0 0"><b>Dry Report:</b> moisture maps, readings and equipment by room are on the live progress page${P.stakeLink?`: <a href="${e(P.stakeLink)}">${e(P.stakeLink)}</a>`:''}. Open it and choose <i>Dry Report</i> in the Drying section.</p>`);
 const ns=narrs.filter(n=>n.text&&inR(n.id)&&(internal||n.share)&&n.inEmail!==false&&!(dp&&n.id===t)).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
 if(ns.length)H.push(`<div style="${EM.h2}">Notes from the project manager this week</div>${ns.map(n=>`<p style="margin:4px 0"><b>${e(fdate(n.id))}:</b> <span style="white-space:pre-wrap">${e(n.text)}</span></p>`).join('')}`);
 return H.join('')}
function setRecap(){const d=$('#uDate').value||today();const c=$('#uRecap');if(!c||!P)return;c.checked=recapOn(d);uWkDirty=false;syncRecap()}
function syncRecap(){const d=$('#uDate').value||today(),on=!!$('#uRecap')?.checked,ws=weekStart(d);$('#uRecapBox').hidden=!on;const dl=$('#uDryLinkL');if(dl)dl.hidden=!(rdOn()&&P?.dryRepShare);if(!on)return;
 const r=reports.find(x=>x.id===ws);if(!uWkDirty)$('#uWkNote').value=r?.note||'';
 $('#uRecapInfo').textContent=`Covers ${fdate(recapFrom(ws,d))} to ${fdate(d)}. ${aud==='int'?'Internal copy: copying does not approve the weekly report.':r?.status==='approved'?'This week\u2019s report is already approved; copying the email updates it to match.':'Copying the email approves this week\u2019s report and adds it to the Stakeholder View.'}`}
async function approveRecap(){const d=$('#uDate').value||today(),ws=weekStart(d),f=recapFrom(ws,d);if(!$('#uRecap')?.checked||aud==='int'||!isMgr)return '';
 const note=($('#uWkNote')?.value||'').trim();await db.doc(`projects/${pid}/reports/${ws}`).set({week:ws,note,status:'approved',snap:buildSnap(f,d),approvedBy:me.id||null,approvedAt:Date.now(),sentAt:Date.now(),sentDay:d,by:me.id||null,at:Date.now()});
 logAct(null,null,'share',`Weekly recap for ${fdate(f)} to ${fdate(d)} included in the daily email; weekly report approved`);return ' Weekly report approved and added to the Stakeholder View.'}
function mailSubject(){return P.oneThread!==false?`${P.name||'Project'} - Project Updates`:`${P.name||'Project'} - ${$('#uRecap')?.checked?'Daily Update and Weekly Recap':'Daily Update'} ${fdate($('#uDate').value||today())}`}
function updLinks(){
 {const h=$('#uThreadHint');if(h)h.hidden=P.oneThread===false||aud==='int'}$('#uTo').textContent=aud==='int'?'Internal version: includes crew names, notes, issues and required schedules.':P.contactEmail?'To: '+P.contactEmail+(P.cc?' · CC: '+P.cc:''):'Add the customer contact email in Setup.';
 $('#uOutlook').href='https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(aud==='int'?'':(P.contactEmail||''))+(P.cc&&aud!=='int'?'&cc='+encodeURIComponent(P.cc):'')+'&subject='+encodeURIComponent(mailSubject());
}
