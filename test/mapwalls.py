"""Painting the map assumes walls and adds missing removal tasks. Run from the repo root."""
import asyncio,json,os
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read();SHOT=os.environ.get('SHOT');PID='p8lad6ocfqo0wix3gv9h';B='projects/'+PID;fails=[]
base=json.load(open('test/data_demo.json'));RM=base[B+'/rooms'];zid=next(iter(base[B+'/maps']));ids=[k for k,v in RM.items() if v['zoneId']==zid][:2];A,C=ids
def ok(n,v,x=''):
  print(('ok   ' if v else 'FAIL ')+n,'' if v else x);v or fails.append(n)
def data(old=False):
  d=json.loads(json.dumps(base));R=d[B+'/rooms']
  # A: has its own floor task under another name; C: nothing but a generic drywall task
  R[A].update(dry=None,items={'t1':{'text':'Tear out carpet and pad','o':0},'t2':{'text':'HEPA vacuum','o':1}});R[C].update(dry=None,items={'t1':{'text':'Remove wet drywall','o':0}})
  sq=lambda s,r,x:{'s':s,'r':r,'p':[x,5,x+20,5,x+20,25,x,25],'wl':{},'cv':{}}
  m={'gw':80,'gh':50,'v':2,'rooms':[sq('sa',A,5),sq('sc',C,30)],'doors':[],'gaps':[],'floor':'','ceil':'','photo':''}
  if old:
    b=bytearray(500)
    for y in range(5,10):
      for x in range(5,25):i=y*80+x;b[i>>3]|=1<<(i&7)
    import base64;m['floor']=base64.b64encode(bytes(b)).decode()
  d[B+'/maps']={zid:m};return d
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  async def page(old=False,role='mgr'):
   pg=await br.new_page(viewport={'width':1300,'height':900})
   await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') and 'png' not in r.request.url else r.abort())
   await pg.add_init_script(f"window.__DATA={json.dumps(data(old))};window.__ROLE='{role}';"+mock);await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700)
   await pg.evaluate("document.querySelector('#tabs [data-t=map]').click()");await pg.wait_for_timeout(300);z=pg.locator(f'[data-mz="{zid}"]')
   if await z.count():await z.first.click();await pg.wait_for_timeout(200)
   return pg
  async def xy(pg,x,y):return await pg.evaluate("([x,y])=>{const s=document.querySelector('#mapWrap svg'),p=s.createSVGPoint();p.x=x*10;p.y=y*10;const q=p.matrixTransform(s.getScreenCTM());return[q.x,q.y]}",[x,y])
  async def stroke(pg,a,b):
   X,Y=await xy(pg,*a);await pg.mouse.move(X,Y);await pg.mouse.down();X,Y=await xy(pg,*b);await pg.mouse.move(X,Y,steps=14);await pg.mouse.up();await pg.wait_for_timeout(120)
  async def tap(pg,x,y):
   X,Y=await xy(pg,x,y);await pg.mouse.click(X,Y);await pg.wait_for_timeout(150)
  D=lambda pg:pg.evaluate('__DATA')
  async def aff(pg):return await pg.evaluate("[...document.querySelectorAll('.mtab tbody tr')].map(r=>[...r.cells].map(c=>c.textContent))")
  row=lambda t,i:next(r for r in t if r[0]==RM[i]['name'])
  live=lambda d,i:[v['text'] for v in d[B+'/rooms'][i]['items'].values() if not v.get('del')]
  dash=lambda pg,c:pg.evaluate("c=>document.querySelectorAll(`#mapWrap polyline[stroke-dasharray][stroke='${c}']`).length",c)
  pg=await page()
  await stroke(pg,(12,8),(18,8))   # along the top wall of A
  t=row(await aff(pg),A);ok('wet floor on a wall assumes 2 ft',await dash(pg,'#e8b400')>=1 and 'assumed' in t[2] and 0<int(t[2].split('%')[0])<=10,t)
  await pg.wait_for_timeout(1500);d=await D(pg);l=live(d,A)
  ok('adds the wall task, not a second floor task',sum('drywall walls' in x for x in l)==1 and not any('flooring' in x for x in l),l);ok('no ceiling task yet',not any('ceiling' in x for x in l),l)
  ok('neighbor room untouched',live(d,C)==['Remove wet drywall'])
  await pg.click('[data-mt=ceil]');await stroke(pg,(12,8),(15,8));t2=row(await aff(pg),A)
  ok('ceiling on the same wall makes it full height',await dash(pg,'#c4161c')>=1 and await dash(pg,'#e8b400')==0 and int(t2[2].split('%')[0])>3*int(t[2].split('%')[0]),t2)
  await pg.wait_for_timeout(1500);d=await D(pg);ok('adds the ceiling task',any('drywall ceiling' in x for x in live(d,A)),live(d,A))
  if SHOT:await pg.screenshot(path=f'{SHOT}/walls.png')
  await stroke(pg,(40,12),(42,14));t=row(await aff(pg),C);ok('ceiling alone assumes no wall',t[2]=='0%',t);await pg.wait_for_timeout(1500);ok('generic drywall task covers walls and ceiling',live(await D(pg),C)==['Remove wet drywall'])
  # by hand: 4 ft on that wall, then clear = dry
  await pg.click('[data-mt=walls]');await pg.click('[data-mwh="4"]');await tap(pg,15,5.4);ok('hand-set height wins',await dash(pg,'#c4161c')==0 and await pg.locator("#mapWrap polyline[stroke='#f26f21']").count()==1)
  await pg.click('[data-mwh="x"]');await tap(pg,15,5.4);t=row(await aff(pg),A);ok('cleared wall stays clear',t[2]=='0%' and await pg.locator('#mapWrap polyline').count()==0,t)
  await pg.click('[data-mt=floor]');await stroke(pg,(12,9),(18,9));t=row(await aff(pg),A);ok('still clear after more paint',t[2]=='0%',t);await pg.wait_for_timeout(1500)
  l=live(await D(pg),A);ok('unworked wall task goes away when no wall is marked',not any('drywall walls' in x for x in l),l)
  await pg.click('#mapUndo');await pg.click('#mapUndo');await pg.wait_for_timeout(1500);ok('undo brings wall and task back',await pg.locator("#mapWrap polyline[stroke='#f26f21']").count()==1 and any('drywall walls' in x for x in live(await D(pg),A)))
  await pg.reload();await pg.wait_for_timeout(700);
  # confirm
  pg=await page();await stroke(pg,(12,8),(18,8));await pg.click('[data-mv=room]');await tap(pg,15,18);await pg.click('#mapConf');await pg.wait_for_timeout(300);t=row(await aff(pg),A);wl=(await D(pg))[B+'/maps'][zid]['rooms'][0]['wl'];ok('confirm turns assumed into set',await dash(pg,'#e8b400')==0 and 'assumed' not in t[2] and wl and all('as' not in g for s in wl.values() for g in s),[t,wl])
  # a map task removed by hand stays removed
  await pg.wait_for_timeout(1400);await pg.evaluate(f"window.claude.use('db').then(d=>d.doc('{B}/rooms/{A}').update({{items:{{map_walls:{{del:true}}}}}}))");await pg.wait_for_timeout(200);await pg.click('[data-mt=floor]');await stroke(pg,(9,15),(12,20));await pg.wait_for_timeout(1500);ok('task removed by hand stays removed',not any('drywall walls' in x for x in live(await D(pg),A)))
  # salvageable floor
  R=lambda d,i:d[B+'/rooms'][i];S=lambda i,v:pg.click(f'[data-salv={v}][data-r="{i}"]')
  if SHOT:await pg.screenshot(path=f'{SHOT}/salv.png')
  await S(A,'yes');await pg.wait_for_timeout(300);d=await D(pg);ok('salvageable takes the existing floor task off',R(d,A)['floorSalv']=='yes' and not any('carpet' in x for x in live(d,A)),live(d,A))
  await stroke(pg,(9,15),(16,20));await pg.wait_for_timeout(1500);ok('painting does not bring it back',not any('floor' in x or 'carpet' in x for x in live(await D(pg),A)))
  await S(A,'no');await pg.wait_for_timeout(300);l=live(await D(pg),A);ok('unsalvageable brings the same task back once',sum('carpet' in x or 'flooring' in x for x in l)==1,l)
  await pg.click('[data-mv=zone]');await tap(pg,40,15);await pg.wait_for_timeout(1400);await S(C,'yes');await stroke(pg,(38,14),(44,18));await pg.wait_for_timeout(1500);l=live(await D(pg),C);ok('salvageable first, then paint: no task created',not any('floor' in x for x in l),l)
  await S(C,'no');await pg.wait_for_timeout(300);l=live(await D(pg),C);ok('unsalvageable creates one',l.count('Remove affected flooring')==1,l)
  await pg.evaluate(f"window.claude.use('db').then(d=>d.doc('{B}/rooms/{C}').update({{items:{{map_floor:{{done:true}}}}}}))");await pg.wait_for_timeout(200);await S(C,'yes');await pg.wait_for_timeout(300);ok('finished removal stays on record','Remove affected flooring' in live(await D(pg),C))
  er=await pg.evaluate('__ERR');ok('no errors',not er,er)
  # sketch painted before this change
  pg=await page(True);t=row(await aff(pg),A);ok('old sketch unchanged',t[1]!='0%' and t[2]=='0%' and await pg.is_visible('#mapFill'),t)
  if SHOT:await pg.screenshot(path=f'{SHOT}/fill.png')
  await stroke(pg,(9,15),(12,15));t=row(await aff(pg),A);ok('old sketch still by hand after more paint',t[2]=='0%');await pg.wait_for_timeout(700)
  await pg.click('#mapFill');await pg.wait_for_timeout(600);t=row(await aff(pg),A);ok('button fills walls and tasks','assumed' in t[2] and any('drywall walls' in x for x in live(await D(pg),A)) and not await pg.is_visible('#mapFill'),t)
  er=await pg.evaluate('__ERR');ok('no errors, old sketch',not er,er)
  # on/off: job setting, then zone override
  pg=await page();await pg.evaluate("document.querySelector('#tabs [data-t=setup],#moreMenu [data-t=setup]').click()");await pg.wait_for_timeout(300);ok('setup switch starts on',await pg.is_checked('#sMapTk'));await pg.uncheck('#sMapTk');await pg.wait_for_timeout(300)
  if SHOT:await pg.locator('#sMapTkL').scroll_into_view_if_needed();await pg.screenshot(path=f'{SHOT}/tkset.png')
  ok('job off saved',(await D(pg))['projects'][PID]['mapTasks']==False);await pg.evaluate("document.querySelector('#tabs [data-t=map]').click()");await pg.wait_for_timeout(300)
  b4=live(await D(pg),A);await stroke(pg,(12,8),(18,8));await pg.wait_for_timeout(1500);ok('off: walls still assumed, tasks untouched',await dash(pg,'#e8b400')>=1 and live(await D(pg),A)==b4)
  await tap(pg,15,18) if not await pg.locator('[data-salv=yes]').count() else None;await pg.click('[data-salv=yes]');await pg.wait_for_timeout(300);d=await D(pg);ok('off: salvageable recorded, tasks untouched',d[B+'/rooms'][A]['floorSalv']=='yes' and live(d,A)==b4)
  await pg.select_option('#mapTkZ','on');await pg.wait_for_timeout(300);ok('zone on beats job off',(await D(pg))[B+'/zones'][zid]['mapTasks']=='on');ok('turning on changes nothing by itself',live(await D(pg),A)==b4)
  if SHOT:await pg.screenshot(path=f'{SHOT}/tkzone.png',full_page=True)
  await pg.click('#mapTkNow');await pg.wait_for_timeout(400);l=live(await D(pg),A);ok('check now catches up',any('drywall walls' in x for x in l) and not any('carpet' in x for x in l),l)
  await pg.select_option('#mapTkZ','off');await pg.wait_for_timeout(200);b4=live(await D(pg),A);await pg.click('[data-mt=ceil]');await stroke(pg,(12,8),(15,8));await pg.wait_for_timeout(1500);ok('zone off',live(await D(pg),A)==b4 and not await pg.is_visible('#mapTkNow'))
  er=await pg.evaluate('__ERR');ok('no errors, switches',not er,er)
  print('FAILED: '+', '.join(fails) if fails else 'ALL PASS')
asyncio.run(main())
