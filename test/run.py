import json,sys,asyncio
from playwright.async_api import async_playwright
html=open('new.html').read()
data=open('test/data_sum.json').read()
mock=open('test/mock.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for role in ['mgr','view']:
      pg=await b.new_page(viewport={'width':1280,'height':900})
      await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
      await pg.add_init_script(f"window.__DATA={data};window.__ROLE='{role}';"+mock)
      await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h')
      await pg.wait_for_timeout(800)
      tabs=['zones','board','closeout','timeline','paper','activity','update','share','stake','setup'] if role=='mgr' else ['stake']
      for t in tabs:
        await pg.evaluate(f"document.querySelector('[data-t={t}]').click()")
        await pg.wait_for_timeout(250)
        txt=await pg.evaluate(f"document.querySelector('#v-{t}').innerText.slice(0,600)")
        print(f'=== {role}/{t}:',txt.replace('\n',' | ')[:600])
        await pg.screenshot(path=f'test/{role}_{t}.png',full_page=True)
      print('ERR',await pg.evaluate('__ERR'))
    await b.close()
asyncio.run(main())
