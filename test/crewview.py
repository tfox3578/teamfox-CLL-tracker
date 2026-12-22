"""Simple crew view, crew chief role and the People list. Run from the repo root."""
import asyncio,json,datetime,os
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read();SHOT=os.environ.get('SHOT')
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h';B='projects/'+PID
T=datetime.date.today();iso=lambda n:(T-datetime.timedelta(days=n)).isoformat()
rooms=d[B+'/rooms'];R={v['name']:k for k,v in rooms.items()};names=list(R);z=lambda n:rooms[R[n]]['zoneId']
P=d['projects'][PID];P['eqOn']=P['rdOn']=True;P.pop('eqTypes',None);P['mapOn']=True
a,b,c,x=names[:4]
d[B+'/signins']={f'{iso(1)}_{R[n]}':{'date':iso(1),'zoneId':z(n),'roomId':R[n],'crew':{'k1':{'uid':'u_t','at':1}}} for n in (a,b,c)}
rooms[R[a]].update(dry=None,items={f't{i}':{'text':t,'o':i,'done':i<1} for i,t in enumerate(['Remove wet drywall walls','Detach cabinets','Place drying equipment'])})
rooms[R[b]].update(dry='drying',dryStart=iso(2),dryAt=iso(2),pctMode='auto',issue='',items={'t1':{'text':'Remove wet flooring','o':1,'done':True}})
rooms[R[c]].update(dry=None,pctMode='auto',issue='Ceiling leak is back',items={'t1':{'text':'HEPA vacuum','o':1,'done':False}})
d[B+'/equip']={'e1':{'key':'r_'+R[b],'roomId':R[b],'zoneId':z(b),'type':'lgr','delta':1,'date':iso(2),'at':1}}
d[B+'/points']={'p1':{'roomId':R[b],'zoneId':z(b),'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pinless REL','ref':'10','goal':10,'from':iso(2)}],'closed':None,'at':1}}
d[B+'/reads']={f'{iso(1)}_r_{R[b]}':{'date':iso(1),'key':'r_'+R[b],'roomId':R[b],'pts':{'p1':18},'at':1}}
fails=[]
def ok(n,v):
  print(('ok   ' if v else 'FAIL ')+n);v or fails.append(n)
async def page(br,role,cfg=None,w=390,data=None):
  pg=await br.new_page(viewport={'width':w,'height':844});dd=json.loads(json.dumps(data or d))
  if cfg:dd['config']={'people':cfg}
  async def route(r):
    u=r.request.url
    if u.startswith('http://t/') and '.' not in u.split('/')[-1]:await r.fulfill(body=html,content_type='text/html')
    elif u.endswith('servpro-logo.png'):await r.fulfill(path='servpro-logo.png')
    else:await r.abort()
  await pg.route('**/*',route)
  await pg.add_init_script(f"window.__DATA={json.dumps(dd)};window.__ROLE='{role}';"+mock+"""
   (()=>{const u=window.claude.use;window.claude.use=async n=>{const x=await u(n);if(n==='user')return{...x,profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:({u_t:'Riley Park',u_new:'Casey Lane'})[i]||'Crew '+i}])),search:async q=>[{id:'u_new',name:'Casey Lane'}]};return x}})();""")
  await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(900);return pg
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch();pg=await page(br,'crew');W=lambda n=350:pg.wait_for_timeout(n)
  async def shot(n,full=False,q=None):
    if SHOT:await (q or pg).screenshot(path=f'{SHOT}/{n}.png',full_page=full)
  tx=lambda s:pg.inner_text(s)
  D=lambda:pg.evaluate('window.__DATA')
  room=lambda n:pg.click(f'#v-crew [data-cvr="{R[n]}"]')
  await W();t=await tx('#v-crew')
  ok('opens on My rooms with yesterday’s rooms carried over',await pg.locator('.cvc').count()==3 and 'Same rooms as' in t)
  ok('two tabs only',await pg.locator('#cnav button:visible').count()==2 and not await pg.is_visible('#tabs'))
  ok('cards: to do count, readings due, problem',all(s in t for s in ('2\nto do','Readings due','Problem: Ceiling leak is back')));await shot('rooms')
  await room(a);await W();await shot('room_a',True)
  ok('no manager controls',not await pg.is_visible('text=More tools') and await pg.locator('#v-crew input[type=range]').count()==0)
  await pg.click('text=Detach cabinets');await W();ok('task done, moves under finished','2 finished' in await tx('#cvTasks'))
  await pg.fill('#cvTask','Bag wet insulation');await pg.press('#cvTask','Enter');await W();t=await tx('#cvTasks')
  ok('crew adds scope','Bag wet insulation' in t and 'Added by you' in t);ok('add box cleared',await pg.input_value('#cvTask')=='')
  ok('can only remove own task',await pg.locator('[data-cvdel]').count()==1)
  await pg.click('[data-cveq="lgr"][data-d="1"]') if await pg.locator('[data-cveq="lgr"]').count() else await pg.locator('[data-cveq][data-d="1"]').first.click()
  await W(500);dd=await D();ok('first machine starts Drying',dd[B+'/rooms'][R[a]]['dry']=='drying');ok('readings section appears',await pg.is_visible('#cvRd'))
  await pg.locator('[data-cveq][data-d="-1"]').first.click();await W(500);dd=await D();ok('last machine out sets Removed',dd[B+'/rooms'][R[a]]['dry']=='removed')
  ok('asks before All Dry',await pg.is_visible('text=Is this room dry?'))
  async with pg.expect_file_chooser() as fc:await pg.click('#cvPh button')
  await (await fc.value).set_files('icon-32.png');await W(600);ok('Add photo names it for the room',f'{a}_{iso(0)}_01' in await tx('#cvPh'))
  async with pg.expect_file_chooser() as fc:await pg.click('#cvTasks [data-phk=scope] >> nth=0')
  await (await fc.value).set_files('icon-32.png');await W(600);ph=list((await D())[B+'/photos'].values());ok('task camera names it for the task',any(q['kind']=='scope' and a+'_' in q['name'] for q in ph))
  await pg.fill('#cvNote','Water behind the tub');await pg.check('#cvProb');await pg.click('[data-cvnote]');await W();ok('note as problem',(await D())[B+'/rooms'][R[a]]['issue']=='Water behind the tub' and await pg.input_value('#cvNote')=='')
  await pg.click('[data-cvback]');await W();await room(b);await W();ok('last and goal shown','Last 18, goal 10' in await tx('#cvRd'));await shot('room_b',True)
  await pg.fill('[data-cvd="atm.t"]','78');await pg.fill('[data-cvd="atm.rh"]','40');await pg.fill('[data-cvd="pts.p1"]','9')
  await pg.evaluate("window.claude.use('db').then(d=>d.doc('projects/%s').update({x:1}))"%PID);await W(200);ok('typing survives a live update',await pg.input_value('[data-cvd="atm.t"]')=='78')
  await pg.click('[data-cvread]');await W(500);rd=(await D())[B+'/reads'][f'{iso(0)}_r_{R[b]}'];ok('readings saved',rd['atm']=={'t':78,'rh':40} and rd['pts']=={'p1':9} and 'Saved' in await tx('#cvRd'))
  ok('all points dry prompts All Dry',await pg.is_visible('text=Every reading point is dry.'));await pg.click('[data-cvdry=alldry]');await W();ok('All Dry saved',(await D())[B+'/rooms'][R[b]]['dry']=='alldry')
  await pg.click('[data-cvback]');await W();await pg.click('[data-cvgo=other]');await W();await shot('other')
  await pg.fill('#cvQ',x);await W(200);ok('look up a room',await pg.locator('#cvList .cvl').count()==1)
  await pg.click('#cvList [data-cvadd]');await W();ok('Add me',any(e.get('uid')=='u_t' for e in (await D())[B+'/signins'][f'{iso(0)}_{R[x]}']['crew'].values()) and 'Added' in await tx('#cvList'))
  await pg.click('[data-cvback]');await W();ok('now in My rooms',await pg.locator('.cvc').count()==4)
  await pg.click('#cnav [data-cv=done]');await W();await shot('done');t=await tx('#v-crew');ok('crew see no work order upload','Schedule A' not in t and 'left before you go' in t)
  await pg.click('[data-cvoff]');await W();q=[v for v in (await D())[B+'/activity'].values() if v['kind']=='dayend'];ok('done for today logged with what is open',len(q)==1 and q[0]['open'] and not any('Schedule' in o for o in q[0]['open']))
  for v in ('setup','board','map','dry','share'):
    await pg.evaluate(f"document.querySelector('#tabs [data-t={v}]').click()");await W(80);ok(f'crew cannot reach {v}',await pg.is_visible('#v-crew') and not await pg.is_visible('#v-'+v))
  ok('no sideways scroll',await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'));ok('no errors',not await pg.evaluate('__ERR'));print(await pg.evaluate('__ERR'))
  after=await D()
  # crew skip readings
  pg=await page(br,'crew');await room(b);await W();await pg.click('text=Can’t take readings today');await W(150);await pg.click('[data-skipok]');await W(500);ok('can’t take readings','Not taken' in await tx('#cvRd') and 'No access' in await tx('#cvRd'))
  # chief
  pg=await page(br,'crew',{'roles':{'u_t':'chief','u_new':'crew'},'jobs':{}});ok('chief gets Drying and Map',await pg.locator('.cvtwo button').count()==2);await shot('chief')
  await room(a);await W();await pg.click('[data-cvmore]');await W();ok('More tools opens the full room',await pg.is_visible('#dlg #rdBody') and await pg.is_visible('#rdNewS'))
  await pg.click('[data-rtab=notes]');await W();ok('assign from the People list','Casey Lane' in await tx('#rdCrewSug'));await pg.click('[data-sug="u:u_new"]');await W();ok('assigned by sign-in',any(e.get('uid')=='u_new' for e in (await D())[B+'/signins'][f'{iso(0)}_{R[a]}']['crew'].values()))
  await pg.click('[data-rtab=dry]');await W();ok('chief can add points and pick earlier days',await pg.is_visible('#dxAdd') and await pg.is_visible('#dxDate'));await pg.keyboard.press('Escape');await W()
  await pg.click('[data-cvback]');await pg.click('[data-cvt=dry]');await W();ok('chief Drying tab',await pg.is_visible('#v-dry'));await pg.click('#cnav [data-cv=rooms]');await W();ok('back to My rooms',await pg.is_visible('#v-crew'));print(await pg.evaluate('__ERR'))
  await pg.click('#cnav [data-cv=done]');await W();ok('chief can send Schedule A','Schedule A' in await tx('#v-crew'));await pg.click('[data-cvsch]');await W();ok('upload opens',await pg.is_visible('#pfT'));await pg.keyboard.press('Escape');await W()
  await pg.click('#cnav [data-cv=rooms]');await W();await room(b);await W();await pg.locator('#cvMap').scroll_into_view_if_needed();await shot('chief_map');ok('room shows its moisture map',await pg.locator('#cvMap .cvmp svg').count()==1)
  await pg.click('[data-cvmap]');await W(500);await shot('map_open');ok('opens on that room',await pg.is_visible('#v-map') and f'Back to {b}' in await tx('#cvBar') and await pg.evaluate("document.querySelector('#mapRoomPick').selectedOptions[0].textContent")==b)
  await pg.click('#cvBarB');await W();ok('back to the room',b in await tx('.cvhd'));print(await pg.evaluate('__ERR'))
  # per-job override
  pg=await page(br,'crew',{'roles':{'u_t':'crew'},'jobs':{PID:{'u_t':'chief'}}});ok('per-job role wins',await pg.locator('.cvtwo button').count()==2)
  # manager
  pg=await page(br,'mgr',None,1280,after);ok('manager keeps the full app',await pg.is_visible('#tabs') and not await pg.is_visible('#cnav'))
  await pg.evaluate("document.querySelector('#tabs [data-t=closeout]').click()");await W();ok('Close out shows who is done','Crew done for today' in await tx('#coList'))
  await pg.evaluate("document.querySelector('#moreMenu [data-t=setup]').click()");await W();await pg.fill('#pplFind','Cas');await W(500);await pg.click('[data-padd=u_new]');await W(500)
  ok('add a person',(await D())['config']['people']['roles']=={'u_new':'crew'});await pg.click('[data-pid=u_new][data-prole=chief]');await W(500);ok('change role',(await D())['config']['people']['roles']['u_new']=='chief')
  await pg.select_option('[data-pjob=u_new]','crew');await W(500);ok('job override',(await D())['config']['people']['jobs'][PID]=={'u_new':'crew'})
  await pg.locator('#pplSetup').scroll_into_view_if_needed()
  if SHOT:await pg.locator('#pplSetup').screenshot(path=SHOT+'/people.png')
  await pg.click('[data-asrole=crew]');await W();ok('preview crew view',await pg.is_visible('#v-crew') and await pg.is_visible('#cvPrev'));await shot('preview')
  await pg.click('#cvPrevX');await W();ok('back to manager',await pg.is_visible('#v-setup') and await pg.is_visible('#tabs'));print(await pg.evaluate('__ERR'))
  pg=await page(br,'view');ok('stakeholder unchanged',await pg.is_visible('#v-stake') and not await pg.is_visible('#cnav'))
  print('FAILED: '+', '.join(fails) if fails else 'ALL PASS')
asyncio.run(main())
