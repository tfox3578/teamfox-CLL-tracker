import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'));mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h';A=d[f'projects/{PID}/activity']
base=list(A.values())[0]
for i,dt in enumerate(['2026-12-13','2026-12-11','2026-12-10','2026-12-09','2026-12-08','2026-12-05']):
  x=dict(base);x['date']=dt;x['at']=1797100000000+i;x['text']=f'test entry {dt}';A[f'z{i}']=x
async def route(r):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1100,'height':900});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-t=activity]').click()");await pg.wait_for_timeout(300)
    h=lambda: pg.evaluate("[[...document.querySelectorAll('#actList h3')].map(x=>x.textContent),document.querySelector('#actList .row .sm')?.textContent]")
    print(await h());await pg.screenshot(path='test/actv.png')
    await pg.click('#actOlder');print(await h())
    await pg.click('#actOlder');print(await h())
    await pg.click('#actLess');print(await h())
    print(await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
