"""Units made of several areas, sketching one room at a time, and putting the zone together. Run from the repo root."""
import asyncio,json,os,base64
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read();SHOT=os.environ.get('SHOT');PID='p8lad6ocfqo0wix3gv9h';B='projects/'+PID;fails=[]
base=json.load(open('test/data_demo.json'));RM=base[B+'/rooms'];ZID=next(iter(base[B+'/maps']));IDS=[k for k,v in RM.items() if v['zoneId']==ZID];A,C,E3=IDS[:3];NM=lambda i:RM[i]['name']
def ok(n,v,x=''):
  print(('ok   ' if v else 'FAIL ')+n,'' if v else x);v or fails.append(n)
def data(maps=None,pts=None):
  d=json.loads(json.dumps(base));d['projects'][PID].update(eqOn=True,rdOn=True,mapOn=True);d[B+'/maps']=maps or {};d[B+'/points']=pts or {};return d
def bits(cells,gw=80,gh=50):
  b=bytearray((gw*gh+7)//8)
  for x,y in cells:b[(y*gw+x)>>3]|=1<<((y*gw+x)&7)
  return base64.b64encode(bytes(b)).decode()
def on(m,x,y):
  b=base64.b64decode(m['floor']);i=y*m['gw']+x;return b[i>>3]>>(i&7)&1
box=lambda s,r,x,y,w,h,l='':{'s':s,'r':r,'label':l,'p':[x,y,x+w,y,x+w,y+h,x,y+h],'wl':{},'cv':{}}
bb=lambda p:(min(p[::2]),min(p[1::2]),max(p[::2])-min(p[::2]),max(p[1::2])-min(p[1::2]))
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  async def page(d,role='mgr',w=1300,h=950):
   pg=await br.new_page(viewport={'width':w,'height':h})
   await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') and 'png' not in r.request.url else r.abort())
   await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='{role}';"+mock);await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700)
   if role=='mgr':
    await pg.evaluate("document.querySelector('#tabs [data-t=map]').click()");await pg.wait_for_timeout(300);z=pg.locator(f'[data-mz="{ZID}"]');await z.first.click();await pg.wait_for_timeout(200)
   return pg
  async def xy(pg,x,y):return await pg.evaluate("([x,y])=>{const s=document.querySelector('#mapWrap svg'),p=s.createSVGPoint();p.x=x*10;p.y=y*10;const q=p.matrixTransform(s.getScreenCTM());return[q.x,q.y]}",[x,y])
  async def drag(pg,a,b):
   await pg.evaluate("document.querySelector('#mapWrap').scrollIntoView({block:'center'})");X,Y=await xy(pg,*a);await pg.mouse.move(X,Y);await pg.mouse.down();X,Y=await xy(pg,*b);await pg.mouse.move(X,Y,steps=12);await pg.mouse.up();await pg.wait_for_timeout(200)
  async def tap(pg,x,y):
   await pg.evaluate("document.querySelector('#mapWrap').scrollIntoView({block:'center'})");X,Y=await xy(pg,x,y);await pg.mouse.click(X,Y);await pg.wait_for_timeout(200)
  D=lambda pg:pg.evaluate('__DATA');M=lambda d:d[B+'/maps'][ZID]
  async def add(pg,n,w,l):
   await pg.fill('#faN',n);await pg.fill('#faW',w);await pg.fill('#faL',l);await pg.press('#faL','Enter');await pg.wait_for_timeout(200)
  # 1. no sketch: build the zone room by room
  pg=await page(data());ok('offers room by room when there is no sketch',await pg.locator('[data-rsk]').count()==len(IDS))
  await pg.click(f'[data-rsk="{A}"]');await pg.wait_for_timeout(300);await add(pg,'Bedroom','12','10');await add(pg,'Bathroom','8','5\'6');await add(pg,'Living room','14','12')
  t=await pg.inner_text('.mside');ok('areas listed with sizes',all(s in t for s in ('Bedroom','12 × 10 ft','8 × 5.5 ft','14 × 12 ft')),t)
  if SHOT:await pg.screenshot(path=f'{SHOT}/rs_unit.png')
  ok('nothing on the zone until saved',ZID not in (await D(pg)).get(B+'/maps',{}))
  await pg.reload() if False else None
  await pg.click('[data-me=door]');m0=await pg.evaluate("document.querySelectorAll('#mapWrap svg g[transform]').length");await tap(pg,15,6);ok('door between areas',await pg.evaluate("document.querySelectorAll('#mapWrap svg g[transform]').length")==m0+1)
  await pg.click('#focOk');await pg.wait_for_timeout(500);m=M(await D(pg));ok('saved as one room with three areas',len(m['rooms'])==3 and all(s['r']==A for s in m['rooms']) and {s['label'] for s in m['rooms']}=={'Bedroom','Bathroom','Living room'} and len(m['doors'])==1,m['rooms']);ok('scale set to 1 ft',m.get('ftPerCell')==1)
  # second unit starts from the first one's layout
  await pg.click(f'[data-rsk="{C}"]');await pg.wait_for_timeout(300);await pg.select_option('#focLike',A);await pg.wait_for_timeout(300);ok('starts from another layout','Bathroom' in await pg.inner_text('.mside'))
  await pg.click('#focOk');await pg.wait_for_timeout(500);m=M(await D(pg));u1=[bb(s['p']) for s in m['rooms'] if s['r']==A];u2=[bb(s['p']) for s in m['rooms'] if s['r']==C]
  hit=lambda a,b:a[0]<b[0]+b[2] and a[0]+a[2]>b[0] and a[1]<b[1]+b[3] and a[1]+a[3]>b[1]
  ok('second unit lands in open space',len(u2)==3 and not any(hit(a,b) for a in u1 for b in u2),[u1,u2])
  # manager arranges: drag the whole unit next to the first, snapping
  await pg.click('#mapMode');await pg.wait_for_timeout(200);s=u2[0];U=lambda us:(min(b[0] for b in us),min(b[1] for b in us),max(b[0]+b[2] for b in us),max(b[1]+b[3] for b in us));a=U(u1);c=U(u2)
  if SHOT:await pg.screenshot(path=f'{SHOT}/rs_zone1.png')
  await drag(pg,(s[0]+2,s[1]+2),(s[0]+2+(a[0]-c[0])+1.2,s[1]+2+(a[3]-c[1])+1.2));m=M(await D(pg));n2=[bb(q['p']) for q in m['rooms'] if q['r']==C];n=U(n2)
  ok('whole unit moved and snapped to its neighbor',n[0]==a[0] and n[1]==a[3] and all(abs((q[0]-o[0])-(n2[0][0]-u2[0][0]))<.01 for q,o in zip(n2,u2)),[a,c,n])
  await pg.click('[data-mturn=f]');await pg.wait_for_timeout(300);m=M(await D(pg));f=U([bb(q['p']) for q in m['rooms'] if q['r']==C]);ok('flip keeps its place',f==n,[f,n]);f2=[bb(q['p']) for q in m['rooms'] if q['r']==C];ok('flip mirrors the areas',f2!=n2)
  await pg.click('[data-mturn=r]');await pg.wait_for_timeout(300);f=U([bb(q['p']) for q in M(await D(pg))['rooms'] if q['r']==C]);ok('rotate swaps width and length',abs((f[2]-f[0])-(n[3]-n[1]))<.01,f)
  if SHOT:await pg.screenshot(path=f'{SHOT}/rs_zone2.png')
  er=await pg.evaluate('__ERR');ok('no errors, build',not er,er)
  # 2. existing sketch: group shapes into one unit; paint and percentages combine; points and paint ride along
  mp={ZID:{'gw':80,'gh':50,'v':2,'aw':True,'rooms':[box('s1',A,10,10,10,10),box('s2','',20,10,10,10),box('s3',C,50,10,10,10)],'doors':[],'gaps':[],'floor':bits([(x,y) for x in range(20,30) for y in range(10,20)]),'ceil':'','photo':''}}
  pt={'p1':{'roomId':A,'zoneId':ZID,'n':1,'x':25,'y':15,'segs':[{'mat':'Drywall','goal':10,'from':'2026-12-01'}],'closed':None,'at':1}}
  pg=await page(data(mp,pt));await pg.click('#mapMode');await tap(pg,25,13);await pg.select_option('#mapAssign',A);await pg.wait_for_timeout(200);await pg.fill('#mapPart','Bathroom');await pg.press('#mapPart','Tab');await pg.wait_for_timeout(500)
  m=M(await D(pg));ok('second shape joins the same room',m['rooms'][1]['r']==A and m['rooms'][1]['label']=='Bathroom');row=await pg.evaluate("n=>1",1)
  await drag(pg,(13,13),(13,26));d=await D(pg);m=M(d);ok('both areas move',[q['p'][1] for q in m['rooms']]==[23,23,10],[q['p'] for q in m['rooms']]);ok('paint and point ride along',on(m,25,28)==1 and on(m,25,12)==0 and d[B+'/points']['p1']['y']==28,d[B+'/points']['p1'])
  await pg.click('#mapUndo');await pg.wait_for_timeout(300);d=await D(pg);ok('undo puts the point back too',d[B+'/points']['p1']['y']==15 and M(d)['rooms'][0]['p'][1]==10)
  await tap(pg,13,13);await pg.click('[data-munit="0"]');await drag(pg,(13,13),(13,30));m=M(await D(pg));ok('just this one',m['rooms'][0]['p'][1]!=10 and m['rooms'][1]['p'][1]==10);await pg.click('#mapUndo');await pg.wait_for_timeout(200)
  await pg.click('#mapMode');await pg.wait_for_timeout(200);t=await pg.evaluate("[...document.querySelectorAll('.mtab tbody tr')].map(r=>r.innerText)");ok('one row, combined 50%',any(NM(A) in q and '50%' in q for q in t),t)
  await pg.click('[data-mv=room]');await tap(pg,13,13);v=await pg.evaluate("document.querySelector('#mapWrap svg').dataset.vb0.split(' ').map(Number)");ok('One room shows the whole unit',v[2]>=200,v)
  if SHOT:await pg.screenshot(path=f'{SHOT}/rs_room.png')
  # edit that unit by itself: move the bathroom, paint and point follow, neighbors stay
  await pg.evaluate("document.querySelector('#tabs [data-t=board]').click()");await pg.wait_for_timeout(200);await pg.evaluate("n=>[...document.querySelectorAll('#bTable button.rn')].find(a=>a.textContent.trim()===n).click()",NM(A));await pg.wait_for_timeout(300);await pg.click(f'#dlg [data-rsk="{A}"]');await pg.wait_for_timeout(300)
  ok('edit from the room page',await pg.is_visible('#focOk'));cx=await pg.evaluate("(()=>{const t=[...document.querySelectorAll('#mapWrap svg text')].find(t=>t.textContent==='Bathroom');return[+t.getAttribute('x')/10,+t.getAttribute('y')/10]})()")
  await drag(pg,(cx[0]-3,cx[1]-3),(cx[0]-13,cx[1]+7));await pg.click('#focOk');await pg.wait_for_timeout(600);d=await D(pg);m=M(d);q={s['s']:s['p'] for s in m['rooms']};ok('area moved, others stay',q['s2'][:2]==[10,20] and q['s1'][:2]==[10,10] and q['s3'][:2]==[50,10],q);ok('its paint and point moved with it',on(m,13,23)==1 and on(m,25,12)==0 and [d[B+'/points']['p1'][k] for k in 'xy']==[15,25],d[B+'/points']['p1'])
  # draft survives a reload, cancel drops it
  await pg.click(f'[data-mz="{ZID}"]');btn=pg.locator(f'[data-rsk="{E3}"]').first;await btn.click();await pg.wait_for_timeout(300);await add(pg,'Kitchen','10','9');await pg.reload();await pg.wait_for_timeout(700);await pg.evaluate("document.querySelector('#tabs [data-t=map]').click()");await pg.wait_for_timeout(300);await pg.click(f'[data-mz="{ZID}"]');await pg.locator(f'[data-rsk="{E3}"]').first.click();await pg.wait_for_timeout(300)
  ok('unsaved sketch is kept','Picked up' in await pg.inner_text('#mapBody') and 'Kitchen' in await pg.inner_text('.mside'));await pg.click('#focX');await pg.click('#focX');await pg.wait_for_timeout(200);await pg.locator(f'[data-rsk="{E3}"]').first.click();await pg.wait_for_timeout(200);ok('cancel throws it away','None yet' in await pg.inner_text('.mside'));await pg.click('#focX')
  er=await pg.evaluate('__ERR');ok('no errors, edit',not er,er)
  # 3. crew chief on a phone, from the room page
  pg=await page(data(),'chief',390,844);await pg.click('[data-cvgo=other]');await pg.wait_for_timeout(200);await pg.click(f'#v-crew [data-cvr="{A}"]');await pg.wait_for_timeout(200);await pg.click(f'#cvMap [data-rsk="{A}"]');await pg.wait_for_timeout(300);await add(pg,'Bedroom','12','10');await add(pg,'Bathroom','8','5');await pg.click('[data-me=room]');await drag(pg,(4,20),(14,28))
  if SHOT:await pg.screenshot(path=f'{SHOT}/rs_phone.png');await pg.click('#mapFs');await pg.wait_for_timeout(300);await pg.screenshot(path=f'{SHOT}/rs_phonefs.png');await pg.click('#mapFs');await pg.wait_for_timeout(200)
  ok('no sideways scroll',await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'));await pg.click('#focOk');await pg.wait_for_timeout(500);d=await D(pg);ok('chief can sketch and save',len(M(d)['rooms'])==3 and await pg.is_visible('#v-crew') and await pg.locator('#cvMap .cvmp svg').count()==1)
  await pg.click('[data-cvmap]');await pg.wait_for_timeout(300);ok('chief still can’t edit the zone sketch',not await pg.is_visible('#mapMode'));er=await pg.evaluate('__ERR');ok('no errors, chief',not er,er)
  pg=await page(data(),'crew',390,844);await pg.click('[data-cvgo=other]');await pg.click(f'#v-crew [data-cvr="{A}"]');await pg.wait_for_timeout(200);ok('regular crew has no sketch button',await pg.locator('[data-rsk]').count()==0)
  print('FAILED: '+', '.join(fails) if fails else 'ALL PASS')
asyncio.run(main())
