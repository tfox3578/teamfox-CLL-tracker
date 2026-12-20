import asyncio,json,datetime
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
png=open('servpro-logo.png','rb').read()
PID='p8lad6ocfqo0wix3gv9h'
d=json.load(open('test/data_big.json'));P=d['projects'][PID]
P.update(mapOn=True,showMap=True,showTimeline=True,showBudget=True,burn=148250,rom=412000,pcName='Amy',pmName='Jordan',estDays=10,stakeLink='https://example.com/x')
T=datetime.date(2026,12,13)
for i,(k,r) in enumerate(d[f'projects/{PID}/rooms'].items()):
  r['gStart']=(T+datetime.timedelta(days=i%7-5)).isoformat();r['gEnd']=(T+datetime.timedelta(days=i%7-2)).isoformat()
  if i==2: r.update(dry='drying',dryStart='2026-12-12')
  if i==5: r.update(dry='removed',dryStart='2026-12-09',dryAt='2026-12-12')
d[f'projects/{PID}/maps']={list(d[f'projects/{PID}/zones'].keys())[0]:{'gw':80,'gh':50,'rooms':[{'s':'a','r':list(d[f'projects/{PID}/rooms'].keys())[0],'x':2,'y':2,'w':20,'h':15,'wl':{'L':'f'}}],'doors':[{'o':'h','x':10,'y':17}],'floor':'','ceil':''}}
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
TABS=['zones','board','closeout','timeline','paper','activity','update','share','stake','setup']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();probs=[]
    for role in ['mgr','crew','view']:
      for w,h,dev in [(390,844,'phone'),(820,1180,'ipad'),(1440,900,'pc')]:
        pg=await b.new_page(viewport={'width':w,'height':h});await pg.route('**/*',route)
        cons=[];pg.on('console',lambda m,c=cons:c.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e,c=cons:c.append(str(e)))
        await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='{role}';window.print=()=>{{}};"+mock)
        await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700)
        vis=await pg.evaluate("[...new Set([...document.querySelectorAll('nav.tabs button[data-t]')].filter(b=>!b.hidden).map(b=>b.dataset.t))]")
        for t in vis:
          await pg.evaluate(f"document.querySelector('[data-t={t}]').click()");await pg.wait_for_timeout(250)
          ov=await pg.evaluate("document.documentElement.scrollWidth-innerWidth")
          if ov>2: 
            wide=await pg.evaluate("[...document.querySelectorAll('section:not([hidden]) *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2&&!e.closest('.scroll,.gwin,#tlChart')).slice(0,3).map(e=>e.tagName+'.'+e.className+'#'+e.id)")
            probs.append(f'{role}/{dev}/{t}: page {ov}px too wide {wide}')
        if cons: probs.append(f'{role}/{dev}: console {cons[:3]}')
        print(role,dev,'tabs',vis)
        await pg.close()
    print('\n'.join(probs) or 'NO PROBLEMS')
    await b.close()
asyncio.run(main())
