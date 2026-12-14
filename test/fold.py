import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'));mock=open('test/mock.js').read()
png=open('servpro-logo.png','rb').read()
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':900})
    await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='view';window.print=()=>{{}};"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(800)
    st=lambda: pg.evaluate("[...document.querySelectorAll('#skBody details[data-zf]')].map(d=>d.open)")
    print('start',await st())
    await pg.click('#skBody details[data-zf] summary');await pg.wait_for_timeout(200);print('after click',await st())
    await pg.evaluate("renderStake()");print('after rerender',await st())
    g=await pg.query_selector('.glance');await g.scroll_into_view_if_needed()
    await pg.screenshot(path='test/fold.png')
    await pg.click('[data-zall="0"]');print('collapse all',await st())
    await pg.click('#skPrint');await pg.wait_for_timeout(200);await pg.click('#dlgForm button[value=save]');await pg.wait_for_timeout(400);print('print open',await pg.evaluate("[...document.querySelectorAll('#printArea details')].map(d=>d.open)"))
    await pg.click('[data-zall="1"]');print('expand all',await st())
    print(await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
