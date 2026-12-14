import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'))
d['projects']['p8lad6ocfqo0wix3gv9h']['showTimeline']=True
import datetime
for i,(k,r) in enumerate(d['projects/p8lad6ocfqo0wix3gv9h/rooms'].items()):
  r['gStart']=(datetime.date(2026,12,10)+datetime.timedelta(days=i)).isoformat();r['gEnd']=(datetime.date(2026,12,16)+datetime.timedelta(days=i*2)).isoformat();mock=open('test/mock.js').read()
png=open('servpro-logo.png','rb').read()
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,n in [(1280,900,'gwin_desk'),(390,800,'gwin_phone')]:
      pg=await b.new_page(viewport={'width':w,'height':h})
      await pg.route('**/*',route)
      await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='view';"+mock)
      await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(800)
      info=await pg.evaluate("""()=>{const g=document.querySelector('#skBody .gwin');if(!g)return 'NO GWIN';g.scrollIntoView();window.scrollBy(0,-60);g.scrollTop=g.scrollHeight;g.scrollLeft=200;return [g.clientHeight,g.scrollHeight,g.scrollTop]}""")
      await pg.wait_for_timeout(200)
      await pg.screenshot(path=f'test/{n}.png')
      print(n,info,await pg.evaluate('__ERR'))
    await b.close()
asyncio.run(main())
