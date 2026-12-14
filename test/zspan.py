import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'));mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h';R=d[f'projects/{PID}/rooms']
names={r['name']:r for r in R.values()}
names['Unit 310'].update(gStart='2026-12-10',gEnd='2026-12-14')
names['Unit 307'].update(gStart='2026-12-12',gEnd='2026-12-17')
names['Unit 308'].update(gStart='2026-12-11',gEnd='2026-12-13',dry='drying',dryStart='2026-12-12')
names['Unit 209'].update(dry='removed',dryStart='2026-12-09',dryAt='2026-12-12')
for z in d[f'projects/{PID}/zones'].values(): z['gStart']='2026-12-01';z['gEnd']='2026-12-02'
async def route(r):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':1000});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';localStorage.clear();"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-t=timeline]').click()");await pg.wait_for_timeout(300)
    print(await pg.evaluate("[...document.querySelectorAll('#tlChart .gb.z span')].map(s=>s.textContent)"))
    print(await pg.evaluate("[...document.querySelectorAll('#tlChart .gd')].map(s=>s.textContent)"))
    print(await pg.evaluate("document.querySelectorAll('#tlChart .gl.z [data-gs]').length"))
    await pg.screenshot(path='test/zspan.png',full_page=True)
    print(await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
