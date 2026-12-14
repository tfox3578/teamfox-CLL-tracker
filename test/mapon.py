import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h';d=json.load(open('test/data_sum.json'))
async def route(r):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':900});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700)
    vis=lambda: pg.evaluate("!document.querySelector('[data-t=map]').hidden")
    print('map tab before:',await vis())
    await pg.evaluate("document.querySelector('[data-t=setup]').click()");await pg.wait_for_timeout(300)
    await pg.check('#sMapOn');await pg.wait_for_timeout(500)
    print('write:',await pg.evaluate("JSON.stringify(window.__W.filter(x=>x[2]&&x[2].mapOn!==undefined))"))
    print('map tab after:',await vis(),'| note:',await pg.evaluate("document.querySelector('#sMapMsg')?.textContent"))
    await pg.evaluate("document.querySelector('[data-t=map]').click()");await pg.wait_for_timeout(300)
    print('map screen:',await pg.evaluate("document.querySelector('#mapBody').innerText.slice(0,60)"))
    await pg.evaluate("document.querySelector('[data-t=setup]').click()");await pg.wait_for_timeout(300)
    await pg.uncheck('#sMapOn');await pg.wait_for_timeout(500)
    print('off -> tab:',await vis(),'| tab now:',await pg.evaluate("[...document.querySelectorAll('main>section')].filter(s=>!s.hidden).map(s=>s.id)"))
    print('ERR',await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
