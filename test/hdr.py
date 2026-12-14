import asyncio
from playwright.async_api import async_playwright
html=open('new.html').read();data=open('test/data_sum.json').read();mock=open('test/mock.js').read()
png=open('servpro-logo.png','rb').read()
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,n in [(1280,500,'hdr_desk'),(820,500,'hdr_ipad'),(390,600,'hdr_phone')]:
      pg=await b.new_page(viewport={'width':w,'height':h})
      await pg.route('**/*',route)
      await pg.add_init_script(f"window.__DATA={data};window.__ROLE='mgr';"+mock)
      await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
      await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(300)
      await pg.screenshot(path=f'test/{n}.png')
      print(n,await pg.evaluate('__ERR'))
    await b.close()
asyncio.run(main())
