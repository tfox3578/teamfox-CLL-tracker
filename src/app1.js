<script>
{
const BUILD='XXXXXX';
const PREV_BUILD='SZB47T';
const CHANGES=[
 {v:'1213.2026',b:BUILD,items:['Equipment in emails (when equipment is on in Setup): the daily email shows machines on site for the whole job, each zone and each room; the weekly recap adds what was set and pulled, and equipment-days by zone; the approved weekly report keeps the same counts.','Weekly recap in the daily email: on the last day of the job\'s work week (set in Setup, Monday to Friday by default) the Daily update includes the weekly recap below the day\'s update, so the customer gets one email. Copying the email approves the week\'s report for the Stakeholder View. Work after the recap goes out rolls into next week\'s recap. When there is a daily update that day, one Progress by area table shows both Completed today and Completed this week.','Drying equipment and readings (turn on per job in Setup): place and remove equipment by room or zone with dates and equipment-days; room, dehu exhaust, desiccant outlet, HVAC, outside and reference readings with GPP worked out; moisture reading points tapped onto the room sketch, with cut-out handling; a Drying tab; drying on the Stakeholder View; and a printable Dry Report, with a final copy saved to Documents when the job is marked Completed.','Map sketch (managers): copy a room or a whole zone\u2019s sketch and paste it into the same zone or another zone, including an empty one. Pastes the walls, doors and removed walls; you then pick which room each shape is.','Map walls: tapping a wall now marks only the part that runs along painted wet floor. With no wet floor beside it, the whole wall is marked as before. Dragging still marks exactly what you drag.','Crew limits: crews upload Schedule A only (the office uploads the rest), cannot switch Work day / Equipment only, cannot write zone updates, cannot set scope % by hand (the checklist sets it), and cannot change the map sketch (they still paint affected areas).','Rooms that are drying are no longer flagged for missing updates. The long-drying flag still applies.','Drying and Project stage are tap tracks: tap a stage and the line fills up to it (blue for drying, green for the job). Progress bars stay read-only, worked out from the rooms.','Export this job (Setup tab, managers only): a full backup of the whole project as a .json file, and a rooms table for Excel as a .csv (zone, room, scope %, drying stage, room %, planned dates, affected %).','Close out and Daily update are managers only; crews no longer see the tab or the buttons. Fixes from an independent check: typed affected % now saves; timeline dates save once when complete (years 2000-2099 only) and clearing a start date clears the row; Undo no longer reaches across zones after Open map; map saves only what changed, so two people editing a zone no longer wipe each other’s work; moving a room carries its paint and doors, and deleting a room or corner cleans up leftovers; openings join a room even when walls only partly line up, and tapping Remove wall opens only the shared part; approved weekly reports hide the budget once budget sharing is off; Setup no longer reverts newer values after the map switch; stakeholders with no link see the Open your project link note; map messages now show; Undo then Delete corner no longer removes the wrong corner; corners stay on the grid when zoomed out.','Map, One room view: pick the room from a dropdown with each zone as a heading and its rooms listed under it, instead of the previous and next buttons. Picking a room in another zone switches zones for you.','Map: zoom in and out on the sketch with − and +, or pinch. Zoom always centers on the middle of the view; drag with two fingers to move the sketch. Reset view goes back to the full sketch.','Map: Room break tool removed. Drawing Any shape rooms or dragging a corner, walls snap straight or to 45\u00b0 when close (inside and outside corners), and line up with the first corner so the room closes square.','Map: new Remove wall tool. Tap a wall to remove all of it, or drag along it to remove a section (open floor plans, archways). Removed sections show dashed, drop out of the wall %, and tap to put back. A space opened to a room counts as part of it, like a doorway. Doorway tool renamed Add door. Claude also picks up open walls from photos.','App icon and link-preview picture in SERVPRO colors, used when the app is saved to a phone, iPad or computer home screen.','Map: rooms can be any shape: L-shapes, notches, angled and curved walls. New tools: Any shape (tap corners), Room break (split a room with a line), Curve wall, plus add, move and delete corners. Claude now traces real room outlines from photos.','Map: wall heights picked from 2\u2019 / 4\u2019 / Full / Clear. Tap marks the whole wall, drag marks only part of it; wall % counts only the marked length. Bigger tap targets at the sketch edges.','Map: paintbrush for floor and ceiling is twice as wide.','Map: Start this sketch over (in Edit sketch) clears a zone\u2019s sketch so you can retake the photo.','Map: an unnamed shape that shares a doorway with a room counts as part of that room.','Fix: the affected area map switch in Setup saves as soon as you tap it, and the Map tab appears right away.','New: optional affected area map (turn on in Setup). Photo of a fire escape plan or blueprint, Claude drafts the walls and doorways, or draw by hand. Paint floors and ceilings, tap walls for 2’ / 4’ / full height cuts, by whole zone or one room. Percentages per room, typed values when nothing is drawn. Shows under the scope on each room, on the Stakeholder View when shared, and prints by job, zone or room.','Setup is now managers only. Crews no longer see the Setup tab or can save it.','Review fixes: stakeholders only ever see the Stakeholder View of the project link they were given (no project list or dropdown).','Review fixes: weekly report hides Planned/Schedule columns and schedule notes when the timeline isn’t shared; unsaved report text is no longer wiped by other people’s updates; saving a draft no longer sends an empty id.','Review fixes: Coming up uses a zone’s real start (from its rooms) and includes rooms starting today; a room taken straight to All Dry no longer shows a drying bar; past days’ required schedules use drying as it was that day.','Review fixes: a future start date shows “Starts …” instead of a negative day and the weekly report still has a week to pick; a room with no scope items reaches 100% at All Dry (80% while drying); “Tasks done” no longer counts the drying 20% on hand-set rooms.','Review fixes: copying a project leaves out crew-added extra work; the daily email shows budget only when budget sharing is on; report numbers are escaped.','Fix: a drying room no longer gets Past timeline / Behind schedule flags from planned dates the timeline is hiding, and Coming up and the written summaries no longer use its planned dates.','Fix: rooms with no dates no longer borrow a zone’s old hand-entered dates once the zone’s dates come from its rooms (stopped false Past timeline flags).','Fix: a room marked Drying with no drying date recorded still shows its planned bar instead of nothing.','Timeline: while a room is drying, only its blue drying bar shows (planned dates come back at Removed or All Dry), at the same thickness as the room bars.','Timeline: drying bars stretch far enough to read their label.','Timeline: zone rows show their start and end dates in the same size boxes as rooms, grayed out because rooms set them.','Timeline: a zone’s bar now runs from its earliest room start to its latest room finish (drying included). Its dates are set by its rooms once any room has dates; a zone with no room dates can still be planned by hand.','Timeline: rooms show a blue drying strip from the day drying was marked on the room, through today while drying, or to the day equipment came out / All Dry.','Setup: entering 0 for “Flag rooms with no update” or “Flag drying longer than” turns that flag off.','Activity shows only today. “Show older activity” at the bottom adds 3 earlier days at a time.','Timeline: each zone folds open or closed, on the Timeline tab and the Stakeholder View, with Expand all / Collapse all. Zones with more than 8 rooms start folded; a folded zone shows its room count and how many rooms are behind. Printing shows every zone.','Board: zones fold open or closed (zones with more than 8 rooms start folded), Expand all / Collapse all, and a filter for All rooms, My rooms today or Needs attention. Folded zones show how many rooms need attention.','Zones tab: filter for zones that have my rooms today or need attention.','Stakeholder View: “Updated today at 3:40 PM by …” line under the project name.','Stakeholder View: Coming up panel lists what starts or is planned to finish in the next 3 days, from the timeline. Shows when the timeline is shared.','Timeline: rooms past their planned finish show a red bar; rooms behind schedule get a dashed red outline. Shown to the team and stakeholders, with a key on the Stakeholder View.','Print: pick which sections to include before printing. Your picks are remembered.','New project: option to copy zones, rooms and scope from an existing project.','Stakeholder View: each zone in Building at a glance folds open or closed, with room count, complete and drying counts and % on the header. Expand all / Collapse all buttons. Zones with more than 8 rooms start folded; smaller ones start open. The page remembers what each viewer opens or folds. Printing always shows every zone.','Timeline: −1d and +1d now change only the end date. The start date only changes when typed in. −1d stops at the start date.','Stakeholder View: new “Print or save as PDF” button builds a clean, letter-size print page with the SERVPRO header, project status, budget (if shared), team contacts, building at a glance, timeline scaled to fit, narrative, photos, schedules and documents. Call/Email buttons are left off.','Timeline: +1d on a zone or room with no dates sets it to start today and end tomorrow.','Stakeholder View is now capitalized everywhere it appears.','Stakeholder View: the timeline sits in its own window with its own scroll bar once it gets tall. Dates stay at the top and room names stay on the left while scrolling.','SERVPRO logo at the top right with Team Fox centered under it; status and version moved to the bottom of the header.','SERVPRO brand colors on the top bars: header in Storm Blue (#333F48) with white text, tab bar in Gallatin Gray (#E5E1E6) with black text, active tab underlined in Storm Blue, Smoke Gray (#C7C9C7) divider. Status and progress colors stay as before.']},
 {v:'1213.2026',b:'CPQ437',items:['Daily email adds a Budget section (burn to date, as-of date, ROM when set) and a View live progress line. The link comes from Setup; until it\u2019s set, a highlighted placeholder shows.']},
 {v:'1212.2026',b:'3M7C7X',items:['Daily email is now a formatted message laid out like the weekly report: bold sections, each zone in bold with a table of its areas (status, % complete, what was completed today). Edit it in the preview, then Copy email keeps the formatting for Outlook.']},
 {v:'1212.2026',b:'BUL4MN',items:['Room % now counts drying: scope tasks make up 80% of a room and reaching All Dry adds the last 20%, so a room only shows 100% when the work is done and it\u2019s dry. Zone %, job % and reports follow.']},
 {v:'1212.2026',b:'6URVEN',items:['Summaries now pull everything together: tasks completed, tasks left, room statuses and the timeline (on schedule, behind, past planned finish, starting next, planned finish). Used in the daily email, the weekly report (Draft from progress) and the daily narrative (Start from today\u2019s progress).','Weekly report table shows planned dates and schedule status per area. Behind schedule is now a flag.']},
 {v:'1212.2026',b:'R3Y3ZQ',items:['Progress weights by square footage when every room has it entered; otherwise each task counts the same. Room sizes can be entered in Setup.','End-of-day Close out screen: required schedules, narrative, rooms worked today, drying checks, flags; drafts the email when all green.','Flags for rooms with no update in 2+ days, drying past 4 days, past their timeline end, or needing a dry check. Thresholds in Setup.','Weekly report: build a week\u2019s report, the PM or coordinator approves it, then print or save as PDF; approved reports show on the stakeholder view.','Cleanup: Units 208 and 308 set to Drying; old zone-level sign-in removed.']},
 {v:'1212.2026',b:PREV_BUILD,items:['Project stage tracker (Loss received to Completed) with time and name on each step; Completed locks until every room is Complete.','Drying is now a three-stage slider per room: Drying, Removed, All Dry. Room status follows scope plus drying. "Place drying equipment" checks itself off from the slider.','Paperwork is now Schedules: required A, B and C each work day (only C on equipment-only days), office marks entered and publishes to stakeholders. Claude summary removed.','Timeline (Gantt) for zones and rooms with quick day shifts. Optional for stakeholders.','Daily narrative for the whole job, for the email and stakeholders.','Sharing page: burn to date and locked ROM, documents, photo approval, publishing schedules, timeline switch.','Stakeholder view with project team contacts (coordinator and PM).','Setup: estimated days, project coordinator and PM contacts. Board: schedule check and required schedules.','Daily email: Customer or Internal version, stage line and narrative.','Removed unused rate tables from the project record.']},
 {v:'1212.2026',b:'7S3S4W',items:['Zones, rooms, scope checklists, % slider, drying equipment log, crew per room, paperwork with Claude summary, activity, board and daily email.']}
];
const DEFSCOPE=['Protect / cover contents','Remove or move ceiling tiles','Inspect pipe insulation','Repair / replace insulation','Reinstall ceiling tiles','HEPA vacuum / clean','Final walkthrough'];
const REQF=['Schedule A · Daily Work Order','Schedule B · Consumables','Schedule C · Equipment'];
const OPTF=['Schedule A · Additional Workers','Schedule C-1 · Equipment Validation','Schedule D · Subcontract','Schedule D-1 · PO','Schedule E · Miscellaneous','Schedule E-1','Schedule F-1','Initial Job Setup Form','Other'];
const REQ=[{label:REQF[0],short:'A · Daily Work Order',t:x=>/daily work order/i.test(x)},{label:REQF[1],short:'B · Consumables',t:x=>/consumable/i.test(x)},{label:REQF[2],short:'C · Equipment',t:x=>/equipment/i.test(x)&&!/validation/i.test(x)}];
const STAGES=['Loss received','Emergency Response','Stabilized','In-Progress','Drying','Completed'];
const DRY=[['drying','Drying'],['removed','Removed'],['alldry','All Dry']];
const AUTO=/place drying equipment/i;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const pdate=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c)};
const addDays=(s,n)=>{const d=pdate(s);d.setDate(d.getDate()+n);return iso(d)};
const fdate=s=>s?pdate(s).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}):'';
const ldate=s=>s?pdate(s).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}):'';
const sdate=s=>s?pdate(s).toLocaleDateString('en-US',{month:'numeric',day:'numeric'}):'';
const tdate=t=>t?sdate(iso(new Date(t))):'';
const ftime=t=>t?new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'';
const nid=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function num(v){const n=parseFloat(v);return isFinite(n)?n:0}
const dd=(a,b)=>Math.round((pdate(b)-pdate(a))/864e5);
const okDate=s=>/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(s||''));

let forms=[],signins=[],docs=[],narrs=[],reports=[],repWeek='',repDirty=false;
let db=null,user=null,assets=null,canW=true,isMgr=false,me={id:null};
let uWkDirty=false;let projects=[],pid='',P=null,zones=[],rooms=[],acts=[],tab='zones',subs=[],setupDirty=false,uDirty=false,live=null,narrDirty=false,aud='cust';

/* ---------- progress ---------- */
const tpl=()=>P?.scopeTpl?.length?P.scopeTpl.map(t=>t.text):(P?.tasks?.length?P.tasks.map(t=>t.name):DEFSCOPE);
function legacyDry(r){for(const v of Object.values(r.items||{}))if(v&&!v.del&&AUTO.test(v.text||'')&&v.done)return{at:v.dAt||null};
 for(const e of Object.values(r.eq||{})){if(!e||e.del)continue;const out=Object.values(e.rem||{}).reduce((a,x)=>a+num(x?.n),0);if(num(e.count)-out>0)return{at:e.placed||null}}return null}
function dryStage(r){if(r.dry!==undefined)return r.dry||null;return legacyDry(r)?'drying':null}
function dryStart(r){if(r.dry!==undefined)return r.dryStart||(r.dry!=='alldry'?r.dryAt:null)||null;return legacyDry(r)?.at||null}
const isDried=r=>['drying','removed','alldry'].includes(dryStage(r));
const items=r=>{const ds=isDried(r);return Object.entries(r.items||{}).filter(([,v])=>v&&!v.del&&v.text).map(([id,v])=>AUTO.test(v.text)?{id,...v,auto:true,done:ds}:{id,...v}).sort((a,b)=>(!!a.crew-!!b.crew)||(num(a.o)-num(b.o))||(num(a.at)-num(b.at)))};
function autoPct(r){const it=items(r);return it.length?Math.round(it.filter(i=>i.done).length/it.length*100):(dryStage(r)?100:0)}
const scopePct=r=>r.pctMode==='manual'?Math.max(0,Math.min(100,Math.round(num(r.pct)))):autoPct(r);
const DRYW=20;
const rPct=r=>Math.round(scopePct(r)*(100-DRYW)/100+(dryStage(r)==='alldry'?DRYW:0));
const zRooms=zid=>sortBy(rooms.filter(r=>r.zoneId===zid));
function tally(rs){let n=0,d=0;for(const r of rs){const it=items(r);n+=it.length;d+=r.pctMode==='manual'?it.length*scopePct(r)/100:it.filter(i=>i.done).length}return{n,d:Math.round(d),left:Math.max(0,n-Math.round(d))}}
const bySqft=()=>rooms.length>0&&rooms.every(r=>num(r.sqft)>0);
const wMode=()=>bySqft()?'Weighted by square footage':`Each task counts the same${rooms.length?` (${rooms.filter(r=>!(num(r.sqft)>0)).length} of ${rooms.length} rooms missing sq ft)`:''}`;
function avg(rs){if(rs.length&&bySqft()){const tot=rs.reduce((a,r)=>a+num(r.sqft),0);return Math.round(rs.reduce((a,r)=>a+rPct(r)*num(r.sqft),0)/tot)}const n=rs.reduce((a,r)=>a+items(r).length,0);if(n)return Math.round(rs.reduce((a,r)=>a+items(r).length*rPct(r),0)/n);return rs.length?Math.round(rs.reduce((a,r)=>a+rPct(r),0)/rs.length):0}
const zPct=zid=>avg(zRooms(zid));
function sortBy(a){return[...a].sort((x,y)=>(num(x.order)-num(y.order))||String(x.name).localeCompare(String(y.name),undefined,{numeric:true}))}
const bar=p=>`<div class="prog${p>=100?' full':''}"><i style="width:${p}%"></i></div>`;
const dryDay=r=>{const s=dryStart(r);return okDate(s)?dd(s,today())+1:1};
function rStatus(r){const p=scopePct(r),ds=dryStage(r);
 if(p<100)return(p>0||ds)?['prog','In progress']:['none','Not started'];
 if(ds==='drying')return['drying',`Drying · day ${dryDay(r)}`];
 if(ds==='removed')return['out','Equipment out'];
 if(ds==='alldry')return['done','Complete'];
 return['check','Needs dry check']}
const roomDone=r=>rStatus(r)[0]==='done';
const zoneDone=rs=>rs.length>0&&rs.every(roomDone);
const stChip=r=>{const[k,t]=rStatus(r);return`<span class="chip st-${k}">${esc(t)}</span>`};
const dryingRooms=()=>rooms.filter(r=>dryStage(r)==='drying');
const lastTouch=r=>{const a=acts.find(x=>x.roomId===r.id);return a?a.date:(r.created?iso(new Date(r.created)):null)};
const flagN=(v,d)=>v===0||v==='0'?0:Math.max(1,num(v)||d);const staleN=()=>flagN(P?.staleDays,2),dryN=()=>flagN(P?.dryDays,4);
function rFlags(r){const f=[],t=today(),done=roomDone(r);const lt=lastTouch(r);
 if(staleN()&&!done&&dryStage(r)!=='drying'&&okDate(lt)&&dd(lt,t)>=staleN())f.push(`No update ${dd(lt,t)}d`);
 if(dryN()&&dryStage(r)==='drying'&&dryDay(r)>dryN())f.push(`Drying day ${dryDay(r)}`);
 if(gState(r)==='late')f.push('Past timeline');if(gState(r)==='behind')f.push('Behind schedule');
 if(rStatus(r)[0]==='check')f.push('Needs dry check');return f}
const jobDay=(d=today())=>{if(!P?.start||!okDate(P.start))return null;const n=dd(P.start,d)+1;return n>=1?n:null};
const showPlan=r=>dryStage(r)!=='drying'||!drySeg(r);
function gDates(r){if(okDate(r.gStart)&&okDate(r.gEnd))return[r.gStart,r.gEnd];const z=zOf(r.zoneId);if(z){const sp=zSpan(z);if(sp&&!sp[2])return[sp[0],sp[1]]}return null}
function gState(r){const g=gDates(r);if(!g||!showPlan(r))return null;const t=today();if(roomDone(r))return'done';if(t>g[1])return'late';if(t<g[0])return'upcoming';
 const dur=dd(g[0],g[1])+1,el=dd(g[0],t)+1,exp=Math.round(el/dur*100);return rPct(r)+15<exp?'behind':'ontrack'}
const GS={done:'Done',late:'Past planned finish',behind:'Behind schedule',ontrack:'On schedule',upcoming:'Not started yet'};
const zOrder=()=>sortBy(zones).flatMap(z=>zRooms(z.id));
const list=a=>a.length<=1?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function draftSummary(from,to,o={}){const inP=d=>d>=from&&d<=to;const daily=from===to;const per=daily?'today':'this week';const P2=[];
 const still=new Set(rooms.flatMap(r=>items(r).filter(i=>i.done&&!i.auto).map(i=>r.id+'|'+i.text)));
 const done=acts.filter(a=>a.kind==='done'&&inP(a.date)&&still.has(a.roomId+'|'+a.item));const byR={};for(const a of done){(byR[a.roomId]=byR[a.roomId]||new Set()).add(a.item)}
 const n=Object.values(byR).reduce((s,x)=>s+x.size,0);
 if(n){const parts=zOrder().filter(r=>byR[r.id]).map(r=>`${r.name} (${byR[r.id].size})`);P2.push(`${n} task${n>1?'s':''} completed ${per}: ${list(parts)}.`)}else P2.push(`No tasks were checked off ${per}.`);
 const T=tally(rooms);const comp=rooms.filter(roomDone),dry=dryingRooms(),out=rooms.filter(r=>dryStage(r)==='removed'&&!roomDone(r)),chk=rooms.filter(r=>rStatus(r)[0]==='check');
 const st=[`${avg(rooms)}% complete (work and drying)`,`${comp.length} of ${rooms.length} areas complete`];if(dry.length)st.push(`${dry.length} drying (${list(dry.map(r=>`${r.name} day ${dryDay(r)}`))})`);if(out.length)st.push(`equipment removed in ${list(out.map(r=>r.name))}`);if(chk.length)st.push(`${list(chk.map(r=>r.name))} ready for a dry check`);
 P2.push(st.join('; ')+'.');
 if(T.left){const open=zOrder().map(r=>({r,l:items(r).filter(i=>!i.done).length})).filter(x=>x.l).sort((a,b)=>b.l-a.l);P2.push(`${T.left} task${T.left>1?'s':''} remain across ${open.length} area${open.length>1?'s':''}${open.length?`, most in ${list(open.slice(0,2).map(x=>`${x.r.name} (${x.l})`))}`:''}.`)}
 const dated=rooms.filter(r=>gDates(r)&&showPlan(r));
 if(dated.length&&!o.noSched){const g=s=>dated.filter(r=>gState(r)===s);const on=g('ontrack'),be=g('behind'),la=g('late');const s2=[];
  if(on.length)s2.push(`${on.length} area${on.length>1?'s':''} on schedule`);if(be.length)s2.push(`${list(be.map(r=>r.name))} behind schedule`);if(la.length)s2.push(`${list(la.map(r=>r.name))} past ${la.length>1?'their':'its'} planned finish`);
  const horizon=addDays(to,daily?3:7);const next=dated.filter(r=>{const d=gDates(r);return d[0]>to&&d[0]<=horizon}).sort((a,b)=>gDates(a)[0].localeCompare(gDates(b)[0]));
  if(next.length)s2.push(`starting ${daily?'in the next few days':'next week'}: ${list(next.map(r=>`${r.name} (${sdate(gDates(r)[0])})`))}`);
  const fin=dated.map(r=>gDates(r)[1]).sort().pop();s2.push(`planned finish ${fdate(fin)}${num(P.estDays)&&okDate(P.start)?` (estimate was ${num(P.estDays)} days, ${fdate(addDays(P.start,num(P.estDays)-1))})`:''}`);
  P2.push('Schedule: '+s2.join('; ')+'.')}else if(!o.noSched)P2.push('Schedule: no timeline dates set yet.');
 return P2}
const flagChips=r=>rFlags(r).map(x=>`<span class="chip flag">${esc(x)}</span>`).join('');
const weekStart=d=>{const x=pdate(d);const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return iso(x)};

const entriesOf=s=>Object.entries(s.crew||{}).filter(([,v])=>v&&!v.del).map(([k,v])=>({k,...v,roomId:s.roomId||null})).sort((a,b)=>num(a.at)-num(b.at));
const ZFOLD_N=8;const zOpen=(m,id,n)=>id in m?m[id]:n<=ZFOLD_N;
const loadFold=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{return{}}};const saveFold=(k,m)=>{try{localStorage.setItem(k,JSON.stringify(m))}catch{}};
let bFold=loadFold('ft_bfold'),bFilt='all';let tFold=loadFold('ft_tfold');
const needsAttn=r=>!!(r.issue||rFlags(r).length);
const myRoom=(d,r)=>!!me&&roomCrew(d,r.id).some(c=>c.uid===me.id);
const roomCrew=(d,rid)=>{const s=signins.find(x=>x.id===`${d}_${rid}`);return s?entriesOf(s):[]};
const ckey=c=>c.uid?'u:'+c.uid:'n:'+String(c.name||'').trim().toLowerCase();
function crewOf(d,zid){const m=new Map();for(const s of signins.filter(x=>x.date===d&&(zid==null||x.zoneId===zid)))for(const c of entriesOf(s)){const k=ckey(c);if(!m.has(k))m.set(k,{...c,rooms:[]});const r=c.roomId&&rOf(c.roomId);if(r&&!m.get(k).rooms.includes(r.name))m.get(k).rooms.push(r.name)}return[...m.values()]}
async function crewNames(list){const ids=list.filter(c=>c.uid).map(c=>c.uid);let ps={};try{if(ids.length&&user)ps=await user.profiles(ids)}catch{}return list.map(c=>c.uid?(ps[c.uid]?.name||'crew member'):c.name)}

/* ---------- stage, schedules, narrative ---------- */
const stageIdx=()=>Number.isInteger(P?.stage)?P.stage:-1;
function stageHTML(edit){const cur=stageIdx();return`<ol class="stg" aria-label="Project stage" style="--f:${cur>0?cur/(STAGES.length-1):0}">`+STAGES.map((n,i)=>{const st=i<cur?'done':i===cur?'cur':'next';const lg=P?.stageLog?.[i];
 const sub=i<cur?(lg?tdate(lg.at):'Done'):i===cur?(lg?'Since '+tdate(lg.at):'Current'):(i===5?'All rooms Complete':i===cur+1?'Next':'');
 const inner=`<span class="dot" aria-hidden="true">${i<cur?'✓':''}</span><b>${esc(n)}</b><span class="xs mut">${esc(sub)}</span>`;
 return`<li class="${st}"${i===cur?' aria-current="step"':''}>${edit?`<button type="button" data-stage="${i}" aria-label="Set stage to ${esc(n)}">${inner}</button>`:`<div>${inner}</div>`}</li>`}).join('')+'</ol>'}
function stageHint(){const cur=stageIdx();if(cur<0)return'No stage set yet. Tap the stage the job is at.';
 if(cur===3&&rooms.length&&rooms.every(r=>scopePct(r)>=100))return'Every room’s scope is done. Move to Drying?';
 if(cur===4&&rooms.length&&rooms.every(roomDone))return'Every room is Complete. Ready to mark the job Completed.';
 if(cur<5){const left=rooms.filter(r=>!roomDone(r)).length;return`Completed unlocks when every room is Complete (${left} to go). Tap a stage to change it.`}return'Job completed.'}
async function setStage(i,btn){if(!isMgr)return;const cur=stageIdx();if(i===cur)return;
 if(i===5&&!(rooms.length&&rooms.every(roomDone))){$('#bStageHint').textContent='Completed is locked until every room shows Complete.';return}
 if(i<cur&&!btn.dataset.sure){btn.dataset.sure=1;$('#bStageHint').textContent=`Tap ${STAGES[i]} again to move the job back.`;return}
 try{await db.doc('projects/'+pid).update({stage:i,stageLog:{[i]:{at:Date.now(),by:me.id||null}}});logAct(null,null,'stage','Project stage: '+STAGES[i]);if(i===STAGES.length-1&&typeof saveDryFinal==='function')saveDryFinal()}catch(e){$('#bStageHint').textContent='Could not save: '+(e?.message||e?.code)}}

function dayType(d){const o=P?.dayType?.[d];if(o==='work'||o==='equip')return o;const crew=signins.some(s=>s.date===d&&entriesOf(s).length);const dryOn=d>=today()?dryingRooms().length>0:rooms.some(r=>{const g=drySeg(r);return g&&g[0]<=d&&d<=g[1]});return(!crew&&dryOn)?'equip':'work'}
const reqFor=d=>dayType(d)==='equip'?[REQ[2]]:REQ;
function reqState(d,q){const fs=forms.filter(f=>f.date===d&&q.t(f.type||''));if(!fs.length)return'miss';if(fs.every(f=>f.pub))return'pub';if(fs.every(f=>f.status==='entered'))return'ent';return'new'}
const RS={miss:['miss','Missing'],new:['new','Needs entry'],ent:['ent','Entered'],pub:['pub','Published']};
const fStatus=f=>f.pub?['pub','Published']:f.status==='entered'?['ent','Entered']:['new','Needs entry'];
const narrOf=d=>narrs.find(n=>n.id===d);
const latestShared=()=>narrs.filter(n=>n.share&&n.text).sort((a,b)=>String(b.id).localeCompare(String(a.id)))[0];
function narrHTML(d){const n=narrOf(d)||{};const ed=isMgr&&canW;
 return`<div class="panel" data-narr="${esc(d)}"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Daily narrative · ${esc(fdate(d))}</h3><span class="xs mut">${n.at?'Saved '+esc(ftime(n.at))+' by '+who(n.by):''}</span></div>
 ${ed?`<textarea class="nt" style="margin-top:8px;min-height:110px" placeholder="What happened on the job today, for the team, the email and stakeholders">${esc(n.text||'')}</textarea>
 <div class="row" style="margin-top:6px"><button type="button" class="ndraft">Start from today's progress</button><label class="ck"><input type="checkbox" class="ne" ${n.inEmail===false?'':'checked'}> In daily email</label><label class="ck"><input type="checkbox" class="ns" ${n.share?'checked':''}> Show to stakeholders</label><button type="button" class="pri nsave" style="margin-left:auto">Save</button></div>
 <div class="xs mut nmsg">One narrative per day for the whole job. Stakeholders see it exactly as written.</div>`
 :`<p style="white-space:pre-wrap;margin:8px 0 0">${n.text?esc(n.text):'<span class="mut">No narrative for today yet.</span>'}</p>`}</div>`}
function renderNarr(sel){const el=$(sel);if(!el||narrDirty&&el.contains(document.activeElement))return;if(narrDirty&&el.querySelector('.nt'))return;el.innerHTML=narrHTML(today());names(el)}
document.addEventListener('input',e=>{if(e.target.closest('[data-narr]'))narrDirty=true});
document.addEventListener('click',async e=>{const b=e.target.closest('.nsave');if(!b)return;const c=b.closest('[data-narr]');const d=c.dataset.narr;
 const data={text:c.querySelector('.nt').value.trim(),inEmail:c.querySelector('.ne').checked,share:c.querySelector('.ns').checked,by:me.id||null,at:Date.now(),date:d};
 b.disabled=true;try{await db.doc(`projects/${pid}/narr/${d}`).set(data);narrDirty=false;c.querySelector('.nmsg').textContent='Saved.';logAct(null,null,'narr','Daily narrative updated')}catch(er){c.querySelector('.nmsg').textContent='Could not save: '+(er?.message||er?.code)}finally{b.disabled=false}});
document.addEventListener('click',e=>{const b=e.target.closest('.ndraft');if(!b)return;const t=b.closest('[data-narr]').querySelector('.nt');const d=b.closest('[data-narr]').dataset.narr;const txt=draftSummary(d,d).join('\n\n');t.value=t.value.trim()?t.value.trim()+'\n\n'+txt:txt;narrDirty=true;t.focus()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-stage]');if(b)setStage(+b.dataset.stage,b)});

/* ---------- ui helpers ---------- */
function setStatus(s){$('#status').textContent=s}
function perms(root=document){root.querySelectorAll('.wr').forEach(b=>b.hidden=!canW);root.querySelectorAll('.mg').forEach(b=>b.hidden=!(canW&&isMgr))}
function syncTabs(){for(const b of $$('#tabs button'))b.hidden=(!canW&&b.classList.contains('tm'))||(b.classList.contains('mgt')&&!isMgr)||(b.dataset.t==='map'&&!P?.mapOn)||(b.dataset.t==='dry'&&!(P?.eqOn||P?.rdOn))}
function show(v){const v0=v;if(canW&&!isMgr&&(v==='setup'||v==='share'||v==='update'||v==='closeout'))v='zones';if(v==='map'&&!P?.mapOn)v='zones';if(v==='dry'&&!(P?.eqOn||P?.rdOn))v='zones';if(v!==v0&&tab===v0)tab=v;if(!canW){v='stake';const ps=$('#projSel');if(ps)ps.hidden=true;if(!P){const b=$('#skBody');if(b)b.innerHTML='<div class="panel" style="margin-top:16px"><h2 style="margin:0 0 6px">Open your project link</h2><p class="mut" style="margin:0">Use the Stakeholder View link your SERVPRO Team Fox project team sent you to see your project.</p></div>';const k=$('#skPrev');if(k)k.hidden=true}}for(const s of $$('main>section'))s.hidden=s.id!=='v-'+v;$('#tabs').hidden=v==='home';
 for(const b of $$('#tabs button'))b.setAttribute('aria-current',b.dataset.t===v);syncTabs()
 $('#ro').hidden=true;perms()}
async function names(root=document){if(!user)return;const els=[...root.querySelectorAll('[data-uid]')];const ids=[...new Set(els.map(e=>e.dataset.uid).filter(Boolean))];let ps={};try{ps=ids.length?await user.profiles(ids):{}}catch{}for(const e of els)e.textContent=ps[e.dataset.uid]?.name||'someone'}
const who=id=>`<span data-uid="${esc(id||'')}">…</span>`;
