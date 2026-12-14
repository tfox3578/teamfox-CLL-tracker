import asyncio,json,datetime
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_sum.json'));mock=open('test/mock.js').read()
P=d['projects']['p8lad6ocfqo0wix3gv9h'];P['showTimeline']=True;P['showBudget']=True;P['burn']=148250;P['rom']=412000;P['burnAsOf']='2026-12-12'
P.update(pcName='Taylor Brooks',pcPhone='555-0103',pcEmail='tbrooks@example.com',pmName='Jordan Lee',pmPhone='555-0102',pmEmail='jlee@example.com')
for i,(k,r) in enumerate(d['projects/p8lad6ocfqo0wix3gv9h/rooms'].items()):
  r['gStart']=(datetime.date(2026,12,10)+datetime.timedelta(days=i)).isoformat();r['gEnd']=(datetime.date(2026,12,16)+datetime.timedelta(days=i*2)).isoformat()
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
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='view';window.print=()=>{{window.__printed=1}};"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(800)
    await pg.click('#skPrint');await pg.wait_for_timeout(1700)
    print('printed',await pg.evaluate('window.__printed'),await pg.evaluate('__ERR'))
    await pg.emulate_media(media='print')
    await pg.pdf(path='test/stake.pdf',format='Letter',print_background=True,prefer_css_page_size=True)
    await b.close()
asyncio.run(main())
