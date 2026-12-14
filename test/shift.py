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
    r=await pg.evaluate("""async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const q=id=>document.querySelector(`#tlChart [data-g="${id}"]`);const v=id=>[q(id).querySelector('[data-gs]').value,q(id).querySelector('[data-ge]').value];
     const bl=[...document.querySelectorAll('#tlChart [data-g]')].find(b=>!b.querySelector('[data-gs]').value&&!b.querySelector('[data-ge]').value);const id=bl.dataset.g;const out=[];
     for(const k of ['1','1','1','-1','-1','-1','-1']){q(id).querySelector(`[data-shift="${k}"]`).click();await w(300);out.push(k+':'+v(id).join('→'))}return out}""")
    print(r,await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
