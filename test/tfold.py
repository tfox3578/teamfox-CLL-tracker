import asyncio,json,datetime
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_big.json'));mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h';d['projects'][PID]['showTimeline']=True
T=datetime.date(2026,12,13)
for i,(k,r) in enumerate(d[f'projects/{PID}/rooms'].items()):
  r['gStart']=(T+datetime.timedelta(days=i%6-4)).isoformat();r['gEnd']=(T+datetime.timedelta(days=i%6-2)).isoformat()
png=open('servpro-logo.png','rb').read()
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for role,tab,box in [('mgr','timeline','#tlChart'),('view','stake','#skBody')]:
      pg=await b.new_page(viewport={'width':1280,'height':900});await pg.route('**/*',route)
      await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='{role}';window.print=()=>{{}};"+mock)
      await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
      if role=='mgr': await pg.evaluate(f"document.querySelector('[data-t={tab}]').click()");await pg.wait_for_timeout(300)
      st=lambda: pg.evaluate(f"[document.querySelectorAll('{box} .gantt .gl').length,[...document.querySelectorAll('{box} [data-tf]')].map(b=>b.getAttribute('aria-expanded'))]")
      print(role,'start',await st())
      await pg.click(f'{box} [data-tf]');await pg.wait_for_timeout(200);print(role,'toggle',await st())
      await pg.click(f'{box} [data-tall="0"]');await pg.wait_for_timeout(200);print(role,'collapse',await st())
      await pg.click(f'{box} [data-tall="1"]');await pg.wait_for_timeout(200);print(role,'expand',await st())
      await pg.click(f'{box} [data-tf]');await pg.wait_for_timeout(200)
      await pg.evaluate(f"document.querySelector('{box} .gantt').scrollIntoView()");await pg.evaluate("window.scrollBy(0,-120)")
      await pg.screenshot(path=f'test/tf_{role}.png')
      if role=='view':
        await pg.click('#skPrint');await pg.wait_for_timeout(200);await pg.click('#dlgForm button[value=save]');await pg.wait_for_timeout(500)
        print('print rows',await pg.evaluate("document.querySelectorAll('#printArea .gantt .gl').length"))
      print(await pg.evaluate('__ERR'))
    await b.close()
asyncio.run(main())
