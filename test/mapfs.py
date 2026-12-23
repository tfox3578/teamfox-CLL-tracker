"""Full screen map on computer, iPad and iPhone sizes: fills the screen, tools work, painting lands where you touch. Run from the repo root."""
import asyncio,json,os
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read();data=open('test/data_demo.json').read();SHOT=os.environ.get('SHOT');PID='p8lad6ocfqo0wix3gv9h';fails=[]
def ok(n,v):
  print(('ok   ' if v else 'FAIL ')+n);v or fails.append(n)
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for nm,w,h,touch,role in [('computer',1440,900,False,'mgr'),('ipad',1180,820,True,'mgr'),('ipad_tall',820,1180,True,'chief'),('iphone',390,844,True,'chief'),('iphone_side',844,390,True,'chief'),('iphone_mgr',390,844,True,'mgr')]:
   cx=await br.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);pg=await cx.new_page()
   await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') and 'png' not in r.request.url else r.abort())
   await pg.add_init_script(f"window.__DATA={data};window.__ROLE='{role}';"+mock);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
   await pg.goto(f'http://t/#p-{PID}');await W(800);await E("document.querySelector('#tabs [data-t=map]').click()");await W()
   await pg.click('#mapFs');await W(500)
   box=lambda q:E("q=>{const r=document.querySelector(q).getBoundingClientRect();return[r.x,r.y,r.width,r.height]}",q)
   v=await box('#v-map');m=await box('#mapWrap');share=m[2]*m[3]/(w*h);H=await E('innerHeight')
   ok(f'{nm}: covers the screen',v[0]==0 and v[1]==0 and abs(v[2]-await E("innerWidth"))<2 and abs(v[3]-H)<2);ok(f'{nm}: sketch gets {share:.0%} of it',share>.6)
   ok(f'{nm}: exit on screen',await E("(()=>{const r=document.querySelector('#mapFs').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('#mapFs')!=null})()"))
   if SHOT:await pg.screenshot(path=f'{SHOT}/fs_{nm}.png')
   # drawing matches the finger: screen point -> sketch point must agree with the drawn view
   d=await E("(()=>{const s=document.querySelector('#mapWrap svg'),r=s.getBoundingClientRect(),v=s.viewBox.baseVal;return[Math.abs(v.width/v.height-r.width/r.height),1/s.getScreenCTM().a-v.width/r.width]})()");ok(f'{nm}: view fits the screen shape',d[0]<.02 and abs(d[1])<.02)
   maps=lambda:E(f"JSON.stringify(Object.entries(__DATA).filter(([k])=>k.endsWith('/maps')))")
   b0=await maps();await pg.click('[data-mt=erase]');await W(150);cx0,cy0=m[0]+m[2]*.3,m[1]+m[3]*.35
   await pg.mouse.move(cx0,cy0);await pg.mouse.down();await pg.mouse.move(cx0+m[2]*.35,cy0+m[3]*.25,steps=10);await pg.mouse.up();await W(900);ok(f'{nm}: painting saves',await maps()!=b0)
   await pg.click('#mapUndo');await W(700);ok(f'{nm}: undo',json.loads(await maps())[0][1]!=None and await pg.is_visible('#mapFs'))
   for _ in range(12):await pg.click('[data-mzoom=in]')
   ok(f'{nm}: zooms past 600%',int((await pg.text_content('#mapZoomPct'))[:-1])>600);await pg.click('[data-mzoom=fit]')
   await pg.click('#mapSideB');await W();s=await box('.mside');ok(f'{nm}: Details opens on screen',s[2]>200 and s[3]>90 and s[1]+s[3]<=H+1 and s[0]+s[2]<=w+1)
   if SHOT and nm in('iphone','ipad_tall'):await pg.screenshot(path=f'{SHOT}/fs_{nm}_side.png')
   await pg.click('#mapSideB');await W()
   if role=='mgr':
    await pg.click('#mapMode');await W();ok(f'{nm}: edit tools',await pg.locator('[data-me]').count()==6)
    if await pg.is_visible('.mside'):await pg.click('#mapSideB');await W()
    await pg.click('[data-me=room]');await W(150);m=await box('#mapWrap');n0=await maps();await pg.mouse.move(m[0]+m[2]*.4,m[1]+m[3]*.3);await pg.mouse.down();await pg.mouse.move(m[0]+m[2]*.6,m[1]+m[3]*.6,steps=8);await pg.mouse.up();await W(900);ok(f'{nm}: draws a room',await maps()!=n0)
    if SHOT:await pg.screenshot(path=f'{SHOT}/fs_{nm}_edit.png')
    await pg.click('#mapMode');await W()
   ok(f'{nm}: browser full screen only with a mouse',await E('!!document.fullscreenElement')==(not touch))
   if touch:
    await pg.set_viewport_size({'width':h,'height':w});await W(400);d=await E("(()=>{const s=document.querySelector('#mapWrap svg'),r=s.getBoundingClientRect(),v=s.viewBox.baseVal;return Math.abs(v.width/v.height-r.width/r.height)})()");ok(f'{nm}: turning the device refits',d<.05)
    await pg.set_viewport_size({'width':w,'height':h});await W(200)
   if touch:await pg.click('#mapFs')
   else:await pg.keyboard.press('Escape')
   await W(400);ok(f'{nm}: exits',not await E("document.body.classList.contains('mapfs')") and await pg.is_visible('#v-map h2'));er=await E('__ERR');ok(f'{nm}: no errors',not er);er and print(er);await cx.close()
  print('FAILED: '+', '.join(fails) if fails else 'ALL PASS')
asyncio.run(main())
