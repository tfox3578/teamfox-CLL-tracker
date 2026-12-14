import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'));mock=open('test/mock.js').read()
async def route(r):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':900})
    await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelector('[data-t=timeline]').click()");await pg.wait_for_timeout(300)
    r=await pg.evaluate("""async()=>{const boxes=[...document.querySelectorAll('#tlChart [data-g]')];const bl=boxes.find(b=>!b.querySelector('[data-gs]').value&&!b.querySelector('[data-ge]').value);if(!bl)return 'none blank';const id=bl.dataset.g;bl.querySelector('[data-shift="1"]').click();await new Promise(r=>setTimeout(r,500));const nb=document.querySelector(`#tlChart [data-g="${id}"]`);return [id,nb.querySelector('[data-gs]').value,nb.querySelector('[data-ge]').value]}""")
    print(r,await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
