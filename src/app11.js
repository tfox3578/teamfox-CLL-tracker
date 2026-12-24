/* ---------- units made of several areas, and sketching one room at a time ----------
   A room on the job (Unit 309) can be one shape or many (Bedroom, Bath, Kitchen). Every shape with the same r belongs to it.
   mapFoc = the room being sketched by itself. It gets its own work copy, so the normal editor runs on it untouched, and Save puts it on the zone sketch. */
const AREAS=['Bedroom','Bathroom','Living room','Kitchen','Dining','Hall','Closet','Laundry','Entry'];
let mapFoc=null,mapUnit=true,mapPasted=[];
const canSketch=()=>canW&&!!P?.mapOn&&lead();
const canEditMap=()=>isMgr||(isChief&&!!mapFoc);
const zoneWork=zid=>(mapLocal&&mapLocal.id===zid)?mapLocal:(mapOf(zid)?mapWork(mapOf(zid)):null);
/* every shape that goes with this one: its whole unit, or a group just pasted */
function unitOf(w,sh){if(!sh)return[];const own=shapeOwners(w)[sh.s];if(own)return w.rooms.filter(s=>shapeOwners(w)[s.s]===own);if(mapPasted.includes(sh.s))return w.rooms.filter(s=>mapPasted.includes(s.s));return[sh]}
const groupOf=(w,sh)=>mapFoc||!mapUnit?[sh]:unitOf(w,sh);
const allBox=shs=>bbox(shs.flatMap(s=>flPts(s)));
function growGrid(w,x,y){const gw=Math.min(300,Math.max(w.gw,Math.ceil(x))),gh=Math.min(300,Math.max(w.gh,Math.ceil(y)));if(gw===w.gw&&gh===w.gh)return;for(const L of['floor','ceil']){const a=new Uint8Array(Math.ceil(gw*gh/8));for(let j=0;j<w.gh;j++)for(let i=0;i<w.gw;i++)if(bget(w[L],j*w.gw+i))bset(a,j*gw+i,1);w[L]=a}w.gw=gw;w.gh=gh}
/* paint, doors, openings and reading points that belong to these shapes and nobody else */
function takeAlong(w,grp){const rest=w.rooms.filter(s=>!grp.includes(s)),cells={floor:[],ceil:[]};for(const s of w.rooms)dirty(s);const b=allBox(grp);
 for(let y=Math.max(0,Math.floor(b.y));y<Math.min(w.gh,Math.ceil(b.y+b.h));y++)for(let x=Math.max(0,Math.floor(b.x));x<Math.min(w.gw,Math.ceil(b.x+b.w));x++){const i=y*w.gw+x;for(const L of['floor','ceil'])if(bget(w[L],i)&&grp.some(s=>inShape(s,x,y))&&!rest.some(s=>inShape(s,x,y)))cells[L].push([x,y])}
 return{cells,drs:w.doors.filter(d=>grp.some(s=>doorOn(s,d))&&!rest.some(s=>doorOn(s,d))),gps:(w.gaps||[]).filter(g=>grp.some(s=>gapOn(s,g))&&!rest.some(s=>gapOn(s,g))),
  pts:mapFoc?[]:points.filter(p=>p.zoneId===w.id&&p.x!=null&&grp.some(s=>pip(flPts(s),num(p.x),num(p.y)))).map(p=>({id:p.id,x:num(p.x),y:num(p.y)}))}}
function clearCells(w,cells){for(const L of['floor','ceil'])for(const[x,y]of cells[L])bset(w[L],y*w.gw+x,0)}
function putCells(w,cells,f){for(const L of['floor','ceil'])for(const[x,y]of cells[L]){const[X,Y]=f(x,y);if(X>=0&&Y>=0&&X<w.gw&&Y<w.gh)bset(w[L],Y*w.gw+X,1)}}
async function movePoints(pts,f){if(!pts.length)return;const u=mapUndo[mapUndo.length-1];if(u)u.pts=pts;for(const p of pts){const[x,y]=f(p.x,p.y);if(x===p.x&&y===p.y)continue;try{await db.doc(`projects/${pid}/points/${p.id}`).update({x,y})}catch(er){merr(er)}}}
/* walls within a foot and a half of a neighbor's line up with it */
function snapMove(w,ss,dx,dy){const grp=ss.map(q=>q.s),mv=ss.flatMap(q=>q.o.map(p=>[p[0]+dx,p[1]+dy])),B=bbox(mv);let bx=null,by=null;
 for(const o of w.rooms){if(grp.includes(o))continue;const b=bbox(o.pts);if(b.x>B.x+B.w+3||b.x+b.w<B.x-3||b.y>B.y+B.h+3||b.y+b.h<B.y-3)continue;for(const q of o.pts)for(const m of mv){const a=q[0]-m[0],c=q[1]-m[1];if(Math.abs(a)<=1.5&&(bx==null||Math.abs(a)<Math.abs(bx)))bx=a;if(Math.abs(c)<=1.5&&(by==null||Math.abs(c)<Math.abs(by)))by=c}}
 return[Math.max(dx+(bx||0),dx-B.x),Math.max(dy+(by||0),dy-B.y)]}
function reverseSh(x){const m=x.pts.length,nw={},nc={};x.pts.reverse();for(const[k,v]of Object.entries(x.wl||{}))nw[(m-2-Number(k)+m)%m]=v.map(g=>({a:1-g.b,b:1-g.a,h:g.h})).sort((p,q)=>p.a-q.a);for(const[k,v]of Object.entries(x.cv||{}))nc[(m-2-Number(k)+m)%m]=v;x.wl=nw;x.cv=nc}
function turnGroup(w,grp,flip){mapPush();const t=takeAlong(w,grp),b=allBox(grp);const f=flip?(x,y)=>[b.x+b.w-(x-b.x),y]:(x,y)=>[b.x+b.h-(y-b.y),b.y+(x-b.x)];clearCells(w,t.cells);
 for(const s of grp){s.pts=s.pts.map(q=>f(q[0],q[1]));if(flip)reverseSh(s);dirty(s)}for(const d of t.drs){[d.x,d.y]=f(d.x,d.y);d.a=flip?-num(d.a):(num(d.a)+90)%360}for(const g of t.gps){[g.x1,g.y1]=f(g.x1,g.y1);[g.x2,g.y2]=f(g.x2,g.y2)}
 const n=allBox(grp);growGrid(w,n.x+n.w,n.y+n.h);putCells(w,t.cells,(x,y)=>f(x+.5,y+.5).map(Math.floor));mapClean(w);mapSave(true);renderMap();return movePoints(t.pts,f)}
/* first open spot on the zone sketch big enough for this room; the sketch grows when there isn't one */
function freeSpot(w,bw,bh){const bs=w.rooms.map(s=>bbox(flPts(s))),hit=(x,y)=>bs.some(b=>x<b.x+b.w+2&&x+bw+2>b.x&&y<b.y+b.h+2&&y+bh+2>b.y);const W=Math.max(w.gw,120);
 for(let y=1;y<=300;y++)for(let x=1;x+bw+1<=W;x++)if(!hit(x,y)){growGrid(w,x+bw+1,y+bh+1);return[x,y]}return[1,1]}
const focKey=rid=>`ft_rsk_${pid}_${rid}`;
const focSnap=w=>JSON.stringify(mapSer(w));
/* copy one room's shapes, paint, doors and openings out of the zone sketch */
function focFrom(zw,rid){const shs=zw?shapesFor(zw,rid):[];const w={id:'~foc',gw:44,gh:34,rooms:[],doors:[],gaps:[],floor:new Uint8Array(1),ceil:new Uint8Array(1),photo:'',aw:zw?zw.aw:true};let ox=0,oy=0;
 if(shs.length){const b=allBox(shs);w.gw=Math.max(44,Math.ceil(b.w)+16);w.gh=Math.max(34,Math.ceil(b.h)+14);ox=Math.floor(b.x)-Math.floor((w.gw-b.w)/2);oy=Math.floor(b.y)-Math.floor((w.gh-b.h)/2)}
 w.floor=new Uint8Array(Math.ceil(w.gw*w.gh/8));w.ceil=new Uint8Array(Math.ceil(w.gw*w.gh/8));if(!shs.length)return{w,ox,oy,had:0};
 for(const s of shs)w.rooms.push({s:s.s,r:rid,label:s.label||'',pts:s.pts.map(q=>[q[0]-ox,q[1]-oy]),wl:JSON.parse(JSON.stringify(s.wl||{})),cv:{...(s.cv||{})}});
 const t=takeAlong(zw,shs);putCells(w,t.cells,(x,y)=>[x-ox,y-oy]);w.doors=zw.doors.filter(d=>shs.some(s=>doorOn(s,d))).map(d=>({x:d.x-ox,y:d.y-oy,a:d.a}));w.gaps=(zw.gaps||[]).filter(g=>shs.some(s=>gapOn(s,g))).map(g=>({x1:g.x1-ox,y1:g.y1-oy,x2:g.x2-ox,y2:g.y2-oy}));return{w,ox,oy,had:shs.length}}
function focStart(rid,back){const r=rOf(rid);if(!r||!canSketch())return;if(dlg.open)dlg.close();if(mapLocal&&!mapFoc)mapSave(true);const zid=r.zoneId,zw=zoneWork(zid),m=mapOf(zid),x=focFrom(zw,rid),base=focSnap(x.w);let note='';
 try{const d=JSON.parse(localStorage.getItem(focKey(rid))||'null');if(d){if(d.base===base&&d.map?.rooms){x.w=mapWork({...d.map,id:'~foc'});x.w.aw=!!d.map.aw;note='Picked up where you left off. This sketch hasn’t been saved yet.'}else localStorage.removeItem(focKey(rid))}}catch{}
 mapFoc={rid,zid,...x,base,back,note,kept:!!note,fpc:num(m?.ftPerCell)||(!zw||!zw.rooms.length?1:0)};mapZ=zid;mapUndo=[];mapShape=x.w.rooms.length===1?x.w.rooms[0].s:'';mapPoly=null;mapSelV=-1;mapMode='edit';mapEdit='select';mapView='zone';mapZoom=1;mapPan=[0,0];tab='map';show('map');renderAll();scrollTo(0,0)}
/* leave the room sketch; the unsaved copy stays on this device unless drop is set */
function focEnd(drop){if(!mapFoc)return;if(drop)try{localStorage.removeItem(focKey(mapFoc.rid))}catch{}const b=mapFoc;mapFoc=null;mapLocal=null;mapUndo=[];mapPoly=null;mapShape='';mapMode='paint';mapZoom=1;mapPan=[0,0];return b}
function focKeep(){const F=mapFoc;for(const s of F.w.rooms)if(!s.r)s.r=F.rid;F.note='';try{localStorage.setItem(focKey(F.rid),JSON.stringify({base:F.base,map:mapSer(F.w)}))}catch{}}
function focGo(b){if(b.back==='crew'&&simple()){tab='crew';show('crew');renderCrew();scrollTo(0,0)}else{const w=curMap(),s=w?shapesFor(w,b.rid)[0]:null;mapShape=s?s.s:'';renderMap()}}
async function focSave(){const F=mapFoc,r=rOf(F?.rid);if(!F||!r)return;const say=t=>{F.note=t;renderMap()};if(!F.w.rooms.length)return say('Add at least one area first.');if(navigator.onLine===false)return say('You’re offline. The sketch is kept on this device. Save it when you have signal.');
 let zw=zoneWork(F.zid);if(focSnap(focFrom(zw,F.rid).w)!==F.base&&!F.over){F.over=true;return say('Someone changed this room’s sketch while you were working. Tap Save again to use yours.')}
 const fresh=!zw||!zw.rooms.length;if(!zw)zw={id:F.zid,gw:MGW,gh:MGH,rooms:[],doors:[],gaps:[],floor:new Uint8Array(Math.ceil(MGW*MGH/8)),ceil:new Uint8Array(Math.ceil(MGW*MGH/8)),photo:'',aw:true};
 const src=F.w,b=focEnd(false);mapZ=F.zid;mapLocal=zw;mapPush();const old=shapesFor(zw,F.rid),oldPts=Object.fromEntries(old.map(s=>[s.s,s.pts.map(q=>[...q])]));
 const pts=points.filter(p=>p.roomId===F.rid&&p.zoneId===F.zid&&p.x!=null).map(p=>({id:p.id,x:num(p.x),y:num(p.y),s:old.find(s=>pip(flPts(s),num(p.x),num(p.y)))?.s||''}));
 if(old.length){const t=takeAlong(zw,old);clearCells(zw,t.cells);zw.rooms=zw.rooms.filter(s=>!old.includes(s));const near=d=>old.some(s=>doorOn(s,d));zw.doors=zw.doors.filter(d=>!near(d));zw.gaps=(zw.gaps||[]).filter(g=>!old.some(s=>gapOn(s,g)))}
 const B=allBox(src.rooms);let ox=F.ox,oy=F.oy,moved=false;const clash=()=>src.rooms.some(s=>{dirty(s);const q=bbox(flPts(s));for(let y=Math.floor(q.y);y<q.y+q.h;y++)for(let x=Math.floor(q.x);x<q.x+q.w;x++)if(inShape(s,x,y)&&zw.rooms.some(o=>inShape(o,x+ox,y+oy)))return true;return false});for(const o of zw.rooms)dirty(o);
 if(old.length){ox+=Math.max(0,-Math.floor(B.x+ox));oy+=Math.max(0,-Math.floor(B.y+oy))}
 if(!old.length||clash()){const[x,y]=freeSpot(zw,Math.ceil(B.w),Math.ceil(B.h));ox=x-Math.floor(B.x);oy=y-Math.floor(B.y);moved=old.length>0}
 growGrid(zw,B.x+B.w+ox,B.y+B.h+oy);for(const s of src.rooms)zw.rooms.push({s:s.s,r:F.rid,label:s.label||'',pts:s.pts.map(q=>[q[0]+ox,q[1]+oy]),wl:s.wl||{},cv:s.cv||{}});
 zw.doors.push(...src.doors.map(d=>({x:d.x+ox,y:d.y+oy,a:d.a})));zw.gaps=[...(zw.gaps||[]),...(src.gaps||[]).map(g=>({x1:g.x1+ox,y1:g.y1+oy,x2:g.x2+ox,y2:g.y2+oy}))];
 const cells={floor:[],ceil:[]};for(const L of['floor','ceil'])for(let y=0;y<src.gh;y++)for(let x=0;x<src.gw;x++)if(bget(src[L],y*src.gw+x))cells[L].push([x,y]);putCells(zw,cells,(x,y)=>[x+ox,y+oy]);mapClean(zw);
 const ok=await mapSave(true);if(ok===false){mapUndo=[];mapLocal=null;mapFoc={...F,note:'Couldn’t save. Your sketch is kept on this device, so try again.'};mapMode='edit';renderMap();return}
 try{localStorage.removeItem(focKey(F.rid))}catch{}
 if(fresh&&F.fpc===1&&!num(mapOf(F.zid)?.ftPerCell))db.doc(`projects/${pid}/maps/${F.zid}`).update({ftPerCell:1}).catch(()=>{});
 /* reading points ride along with the area they sit in */
 const shift=p=>{const a=oldPts[p.s],n=zw.rooms.find(s=>s.s===p.s);if(a&&n&&n.pts.length===a.length){const dx=n.pts[0][0]-a[0][0],dy=n.pts[0][1]-a[0][1];if(a.every((q,i)=>Math.abs(n.pts[i][0]-q[0]-dx)<.01&&Math.abs(n.pts[i][1]-q[1]-dy)<.01))return[dx,dy]}return[ox-F.ox,oy-F.oy]};
 for(const p of pts){const[dx,dy]=shift(p);if(dx||dy)await movePoints([p],(x,y)=>[x+dx,y+dy])}mapUndo=[];
 logAct(zOf(F.zid),r,'map',`Room sketch saved: ${src.rooms.length} area${src.rooms.length===1?'':'s'}`);phToast(`${r.name} is on the zone sketch`+(moved?'. It no longer fit its old spot, so it was moved to open space':''));focGo(b)}

/* feet as typed: 12, 12.5, 12'6, 12 6 */
function feet(t){const m=/^\s*(\d+(?:\.\d+)?)\s*(?:'|’|ft|feet)?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|”|''|in)?)?\s*$/i.exec(String(t||''));return m?+m[1]+(m[2]?+m[2]/12:0):0}
const isBox=s=>s.pts.length===4&&!Object.keys(s.cv||{}).length&&s.pts.every((p,i)=>{const q=s.pts[(i+1)%4];return p[0]===q[0]||p[1]===q[1]});
const ftTxt=v=>String(Math.round(v*10)/10);
const areaList=()=>`<datalist id="areaNames">${AREAS.map(a=>`<option value="${a}">`).join('')}</datalist>`;
function sizeRow(s,f){const b=bbox(s.pts),u=f||1;return isBox(s)?`<div class="row" style="gap:8px;margin-top:8px"><label style="flex:1;margin:0">Width (${f?'ft':'squares'})<input id="mapSzW" inputmode="decimal" value="${ftTxt(b.w*u)}"></label><label style="flex:1;margin:0">Length (${f?'ft':'squares'})<input id="mapSzL" inputmode="decimal" value="${ftTxt(b.h*u)}"></label></div>`:''}
const turnBtns=()=>'<button type="button" data-mturn="r">Rotate</button><button type="button" data-mturn="f">Flip</button>';
function likeRooms(){const o=[];for(const z of sortBy(zones)){const w=zoneWork(z.id);if(!w)continue;for(const r of zRooms(z.id)){if(r.id===mapFoc.rid)continue;const n=shapesFor(w,r.id).length;if(n)o.push([r.id,r.name+(n>1?` (${n} areas)`:'')])}}return o}
function renderFocus(el){const F=mapFoc,w=F.w,r=rOf(F.rid),z=zOf(F.zid);if(!r){focEnd(true);renderMap();return}const sel=w.rooms.find(s=>s.s===mapShape)||null;if(!sel)mapShape='';if(mapEdit==='split')mapEdit='select';
 const u=F.fpc?'ft':'squares',eb=(k,l,ic)=>`<button type="button" class="mtool" data-me="${k}" aria-pressed="${mapEdit===k}"><span aria-hidden="true">${ic}</span>${l}</button>`;const like=w.rooms.length?[]:likeRooms();
 const hint={select:'Tap an area to name or size it. Drag it to line it up. Walls that come close snap together.',room:'Drag a box for each area.',shape:mapPoly?`${mapPoly.length} corner${mapPoly.length===1?'':'s'}. Tap the first corner or Finish shape to close it.`:'Tap each corner in order.',curve:'Drag a wall to bend it. Double-tap to straighten.',door:'Tap a wall to add a door. Tap a door to remove it.',gap:'Tap a wall to open it up, like between a kitchen and living room. Tap the opening to put it back.'}[mapEdit]||'';
 el.innerHTML=`<div class="row mtop mfoch" style="justify-content:space-between;margin-bottom:10px;gap:8px"><b class="mfoct">Sketching ${esc(r.name)} <span class="mut">${esc(z?.name||'')}</span></b><div class="row" style="gap:6px">${fsBtn()}${mapFS?`<button type="button" id="mapSideB" aria-pressed="${mapSide}">Details</button>`:''}<button type="button" id="mapUndo" ${mapUndo.length?'':'disabled'}>Undo</button><button type="button" id="focX">Cancel</button><button type="button" id="focOk" class="pri">Save sketch</button></div></div>
 ${F.note?`<p class="note" role="alert" style="margin:0 0 10px">${esc(F.note)}</p>`:''}
 <form class="mfoca" id="focAdd"><label>Area<input id="faN" list="areaNames" placeholder="Bedroom" autocomplete="off"></label><label>Width (${u})<input id="faW" inputmode="decimal" placeholder="12"></label><label>Length (${u})<input id="faL" inputmode="decimal" placeholder="10"></label><button type="submit" class="grn">Add area</button>${areaList()}</form>
 ${like.length?`<label class="mlike">Or start with another room’s layout<select id="focLike"><option value="">Pick a room…</option>${like.map(([id,n])=>`<option value="${esc(id)}">${esc(n)}</option>`).join('')}</select></label>`:''}
 <div class="mgrid"><div style="min-width:0"><div class="row mtools" style="gap:6px;margin-bottom:8px">${eb('select','Select','☝')+eb('room','Draw box','▭')+eb('shape','Any shape','⬠')+eb('door','Add door','⌒')+eb('gap','Open wall','⌫')+eb('curve','Curve wall','◠')}${mapEdit==='shape'&&mapPoly?`<button type="button" id="mapPolyDone" class="pri" ${mapPoly.length>=3?'':'disabled'}>Finish shape</button><button type="button" id="mapPolyCancel">Cancel shape</button>`:''}<span class="xs mut mhint" style="flex:1 1 220px">${hint}</span></div>
 <div class="mwrap" id="mapWrap">${mapSVG(w,{sel:mapShape,handles:mapEdit==='select',selV:mapSelV,grid:true,id:'e',ghost:mapPoly&&mapPoly.length?{pts:mapPoly}:null,label:r.name+' sketch'})}</div><div class="row mzoomr" role="group" aria-label="Zoom" style="gap:6px;margin-top:8px"><button type="button" data-mzoom="out" aria-label="Zoom out">−</button><span id="mapZoomPct" class="sm" style="min-width:3.5em;text-align:center;font-weight:700">${Math.round(mapZoom*100)}%</span><button type="button" data-mzoom="in" aria-label="Zoom in">+</button><button type="button" data-mzoom="fit">Reset view</button></div></div>
 <div class="mside"><div class="panel">${sel?`<h3 style="margin-top:0">${esc(sel.label||'This area')}</h3><label>Name<input id="mapPart" list="areaNames" value="${esc(sel.label||'')}" placeholder="Bedroom" autocomplete="off"></label>${sizeRow(sel,F.fpc)}<div class="row" style="margin-top:10px">${mapSelV>=0&&sel.pts.length>3?'<button type="button" id="mapDelV">Delete corner</button>':''}${turnBtns()}<button type="button" id="mapDelShape" class="bad">Delete area</button></div>`:`<h3 style="margin-top:0">${w.rooms.length?'Tap an area':'Start here'}</h3><p class="sm mut" style="margin:0">${w.rooms.length?'Name it, change its size, or drag it into place.':'Type an area’s name and size above and tap Add area, or draw it. Do that for each area: bedroom, bath, kitchen.'}</p>`}</div>
 <div class="panel"><h3 style="margin-top:0">Areas in ${esc(r.name)}</h3>${w.rooms.length?w.rooms.map(s=>{const b=bbox(s.pts);return`<button type="button" class="lnk mfocl" data-marea="${esc(s.s)}">${esc(s.label||'No name yet')} <span class="mut">${ftTxt(b.w*(F.fpc||1))} × ${ftTxt(b.h*(F.fpc||1))}${F.fpc?' ft':''}</span></button>`}).join(''):'<p class="sm mut" style="margin:0">None yet.</p>'}<p class="xs mut" style="margin:10px 0 0">They all count as ${esc(r.name)}: one task list, one set of percentages.${F.fpc?` Each square is ${ftTxt(F.fpc)} ft.`:' This zone’s sketch has no scale set, so sizes are in squares.'}</p></div></div></div>`}
function focAddArea(){const F=mapFoc,w=F.w,k=F.fpc||1,name=$('#faN').value.trim(),cw=snapP(feet($('#faW').value)/k),cl=snapP(feet($('#faL').value)/k);if(!(cw>=1&&cl>=1)){F.note='Enter a width and length, like 12 and 10.';const v=[name,$('#faW').value,$('#faL').value];renderMap();['#faN','#faW','#faL'].forEach((q,i)=>{$(q).value=v[i]});$('#faW').focus();return}if(cw>200||cl>200){F.note='That’s too big for one area.';renderMap();return}
 mapPush();let x=3,y=3;const free=(X,Y)=>!w.rooms.some(s=>{const b=bbox(s.pts);return X<b.x+b.w&&X+cw>b.x&&Y<b.y+b.h&&Y+cl>b.y});if(w.rooms.length){const s=w.rooms.find(q=>q.s===mapShape)||w.rooms[w.rooms.length-1],b=bbox(s.pts),A=allBox(w.rooms);const c=[[b.x+b.w,b.y],[b.x,b.y+b.h]].find(q=>free(...q)&&q[0]+cw<=Math.max(w.gw,60));[x,y]=c||[A.x,A.y+A.h]}
 growGrid(w,x+cw+3,y+cl+3);const sh={s:nid(),r:F.rid,label:name.slice(0,40),pts:[[x,y],[x+cw,y],[x+cw,y+cl],[x,y+cl]],wl:{},cv:{}};w.rooms.push(sh);mapShape=sh.s;mapEdit='select';mapSelV=-1;mapSave(true);F.note='';renderMap();$('#faN').focus({preventScroll:true})}
function focCopy(rid){const F=mapFoc,r=rOf(rid),zw=zoneWork(r?.zoneId);if(!zw)return;const x=focFrom(zw,rid).w,f1=num(mapOf(r.zoneId)?.ftPerCell),k=f1&&F.fpc?f1/F.fpc:1,B=allBox(x.rooms),q=(a,b)=>[snapP((a-B.x)*k)+3,snapP((b-B.y)*k)+3];mapPush();
 F.w.rooms=x.rooms.map(s=>({s:nid(),r:F.rid,label:s.label,pts:s.pts.map(p=>q(...p)),wl:{},cv:Object.fromEntries(Object.entries(s.cv).map(([i,v])=>[i,v*k]))}));F.w.doors=x.doors.map(d=>{const[a,b]=q(d.x,d.y);return{x:a,y:b,a:d.a}});F.w.gaps=x.gaps.map(g=>{const a=q(g.x1,g.y1),b=q(g.x2,g.y2);return{x1:a[0],y1:a[1],x2:b[0],y2:b[1]}});const n=allBox(F.w.rooms);growGrid(F.w,n.x+n.w+3,n.y+n.h+3);mapClean(F.w);mapSave(true);renderMap()}
/* buttons to sketch the rooms a zone's sketch is still missing */
const sketchBtns=(zid,not)=>canSketch()?zRooms(zid).filter(r=>!not?.has(r.id)).map(r=>`<button type="button" class="mskb" data-rsk="${esc(r.id)}">✏️ ${esc(r.name)}</button>`).join(''):'';
/* redraw a moment later, so the tap that left the box still lands on its button */
let laterT=null;function laterMap(){clearTimeout(laterT);laterT=setTimeout(()=>{if(tab==='map'&&!['mapPart','mapSzW','mapSzL','faN','faW','faL'].includes(document.activeElement?.id))renderMap();else if(tab==='map')$('#mapWrap').innerHTML=mapSVG(curMap(),{sel:mapShape,handles:mapEdit==='select',grid:true,id:'e'})},250)}
function resizeSel(){const w=curMap(),s=w?.rooms.find(q=>q.s===mapShape);if(!s||!isBox(s))return;const k=(mapFoc?mapFoc.fpc:num(mapOf(mapZ)?.ftPerCell))||1,cw=snapP(feet($('#mapSzW').value)/k),cl=snapP(feet($('#mapSzL').value)/k);if(!(cw>=1&&cl>=1)||cw>200||cl>200){renderMap();return}const b=bbox(s.pts);if(b.w===cw&&b.h===cl)return;mapPush();s.pts=s.pts.map(q=>[q[0]===b.x?b.x:b.x+cw,q[1]===b.y?b.y:b.y+cl]);dirty(s);growGrid(w,b.x+cw+1,b.y+cl+1);mapClean(w);mapSave(true);laterMap()}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rsk]');if(b)focStart(b.dataset.rsk,tab==='crew'?'crew':'map')});
$('#v-map').addEventListener('submit',e=>{if(e.target.id==='focAdd'){e.preventDefault();if(mapFoc)focAddArea()}});
$('#v-map').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.id==='focOk'){t.disabled=true;focSave();return}
 if(t.id==='focX'){if((mapUndo.length||mapFoc?.kept)&&!t.dataset.sure){t.dataset.sure=1;t.textContent='Tap again to throw it away';return}const b=focEnd(true);if(b)focGo(b);return}
 if(t.dataset.marea){mapShape=t.dataset.marea;mapSelV=-1;mapEdit='select';renderMap();return}
 if(t.dataset.munit){mapUnit=t.dataset.munit==='1';renderMap();return}
 if(t.dataset.mturn){if(!canEditMap())return;const w=curMap(),s=w?.rooms.find(q=>q.s===mapShape);if(s)turnGroup(w,groupOf(w,s),t.dataset.mturn==='f')}});
$('#v-map').addEventListener('change',e=>{const t=e.target;if(t.id==='mapPart'){const w=curMap(),s=w?.rooms.find(q=>q.s===mapShape);if(!s||!canEditMap())return;mapPush();s.label=t.value.trim().slice(0,40);mapSave(true);laterMap()}else if(t.id==='mapSzW'||t.id==='mapSzL'){if(canEditMap())resizeSel()}else if(t.id==='focLike'){if(t.value&&mapFoc)focCopy(t.value)}});
