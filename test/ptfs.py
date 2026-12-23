"""Full screen reading point picker on computer, iPad and iPhone sizes. Run from the repo root."""
import asyncio,json,os
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read();SHOT=os.environ.get('SHOT');PID='p8lad6ocfqo0wix3gv9h';B='projects/'+PID;fails=[]
d=json.load(open('test/data_demo.json'));d['projects'][PID].update(eqOn=True,rdOn=True,mapOn=True);rid=next(k for k,v in d[B+'/rooms'].items() if v['name']=='Unit 310')
d[B+'/points']={'p1':{'roomId':rid,'zoneId':d[B+'/rooms'][rid]['zoneId'],'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pinless REL','goal':10,'from':'2026-12-01'}],'closed':None,'at':1}}
def ok(n,v):
  print(('ok   ' if v else 'FAIL ')+n);v or fails.append(n)
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for nm,w,h,touch,role in [('computer',1440,900,False,'mgr'),('ipad',1180,820,True,'chief'),('iphone',390,844,True,'chief'),('iphone_side',844,390,True,'chief')]:
   cx=await br.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);pg=await cx.new_page();E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
   await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') and 'png' not in r.request.url else r.abort())
   await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='{role}';"+mock);await pg.goto(f'http://t/#p-{PID}');await W(800)
   if role=='mgr':
    await E("document.querySelector('[data-t=board]').click()");await W();await E("[...document.querySelectorAll('#bTable button.rn')].find(a=>a.textContent.trim()==='Unit 310').click()")
   else:
    await pg.click('[data-cvgo=other]');await W();await pg.click(f'#v-crew [data-cvr="{rid}"]');await W();await pg.click('[data-cvmore]')
   await W(400)
   if await pg.locator('[data-rtab=dry]:visible').count():await pg.click('[data-rtab=dry]')
   await pg.click('#dxAdd');await W();await pg.fill('#dxRef','12');await pg.select_option('#dxMat',index=2);mat=await pg.input_value('#dxMat')
   await pg.click('#dxAddF [data-ptfs]');await W(400)
   m=await E("(()=>{const r=document.querySelector('#pfMap').getBoundingClientRect(),b=document.querySelector('#ptFs').getBoundingClientRect();return[r.x,r.y,r.width,r.height,b.width/innerWidth,b.height/innerHeight]})()")
   ok(f'{nm}: fills the screen ({m[2]*m[3]/w/h:.0%} sketch)',m[4]>.99 and m[5]>.99 and m[2]*m[3]/w/h>.6);ok(f'{nm}: nothing to confirm yet',await pg.is_disabled('[data-pf=ok]'))
   await pg.click('[data-pf=in]');await pg.click('[data-pf=in]');v0=await E("document.querySelector('#pfMap svg').getAttribute('viewBox')")
   X,Y=m[0]+m[2]*.45,m[1]+m[3]*.5;await pg.mouse.move(X,Y);await pg.mouse.down();await pg.mouse.move(X+40,Y+20,steps=5);await pg.mouse.up();await W(100)
   ok(f'{nm}: drag moves the sketch, places nothing',v0!=await E("document.querySelector('#pfMap svg').getAttribute('viewBox')") and await pg.is_disabled('[data-pf=ok]'))
   if touch:await pg.touchscreen.tap(X,Y)
   else:await pg.mouse.click(X,Y)
   await W(150);dot=await E("(()=>{const c=[...document.querySelectorAll('#pfMap circle')].find(c=>c.getAttribute('fill')==='#f26f21').getBoundingClientRect();return[c.x+c.width/2,c.y+c.height/2,c.width]})()")
   ok(f'{nm}: dot lands under the tap',abs(dot[0]-X)<14 and abs(dot[1]-Y)<14 and 26<dot[2]<40)
   if SHOT:await pg.screenshot(path=f'{SHOT}/pt_{nm}.png')
   await pg.click('[data-pf=ok]');await W();ok(f'{nm}: back in the form with entries kept',not await pg.is_visible('#ptFs') and await pg.input_value('#dxRef')=='12' and await pg.input_value('#dxMat')==mat and 'Placed' in await pg.inner_text('#dxAddF'))
   if SHOT:await pg.locator('#dxAddF').screenshot(path=f'{SHOT}/ptform_{nm}.png')
   await pg.click('#dxAddOk');await W(700);pts=(await E('__DATA'))[B+'/points'];n=[q for q in pts.values() if q['n']==2];ok(f'{nm}: point saved with its spot',len(n)==1 and n[0]['x'] is not None)
   await pg.click('[data-pplace=p1]');await W();await pg.click('#dxPlaceF [data-ptfs]');await W(300);await pg.keyboard.press('Escape');await W(200);ok(f'{nm}: Esc closes only full screen',not await pg.is_visible('#ptFs') and await pg.is_visible('#dlg'))
   await pg.click('#dxPlaceF [data-ptfs]');await W(300);await pg.mouse.click(X,Y);await pg.click('[data-pf=ok]');await W(500);ok(f'{nm}: existing point placed',(await E('__DATA'))[B+'/points']['p1']['x'] is not None and not await pg.is_visible('#ptFs'))
   er=await E('__ERR');ok(f'{nm}: no errors',not er);er and print(er);await cx.close()
  print('FAILED: '+', '.join(fails) if fails else 'ALL PASS')
asyncio.run(main())
