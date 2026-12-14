import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h'
async def route(r,h):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=h,content_type='text/html')
  else: await r.abort()
async def run(b,sd,dn):
  d=json.load(open('test/data_sum.json'));P=d['projects'][PID]
  if sd is not None:P['staleDays']=sd
  if dn is not None:P['dryDays']=dn
  for r in d[f'projects/{PID}/rooms'].values():
    if r.get('dry')=='drying': r['dryStart']='2026-12-01'
  pg=await b.new_page();await pg.route('**/*',lambda r:route(r,html))
  await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
  await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
  await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(200)
  fl=await pg.evaluate("[...new Set([...document.querySelectorAll('#bTable .chip.flag')].map(c=>c.textContent.split(' ').slice(0,2).join(' ')))]")
  await pg.evaluate("document.querySelector('[data-t=closeout]').click()");await pg.wait_for_timeout(200)
  ck=await pg.evaluate("[...document.querySelectorAll('.ck-row')].map(r=>r.innerText.replace(/\\n/g,' | ')).filter(t=>/[Dd]rying/.test(t))")
  await pg.evaluate("document.querySelector('[data-t=setup]').click()");await pg.wait_for_timeout(200)
  sv=await pg.evaluate("[document.querySelector('#sStale').value,document.querySelector('#sDryN').value]")
  print((sd,dn),'flags',fl,'| setup',sv,'| closeout',ck[:2],await pg.evaluate('__ERR'))
  return pg
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    await run(b,None,None);await run(b,0,0)
    pg=await run(b,3,5)
    await pg.fill('#sPcE','');await pg.fill('#sPmE','');await pg.fill('#sStale','0');await pg.fill('#sDryN','0')
    print('btn',await pg.evaluate("[...document.querySelectorAll('#v-setup button')].map(b=>b.id+':'+b.textContent).slice(-4)"));await pg.click('text=Save setup');await pg.wait_for_timeout(400)
    print('invalid',await pg.evaluate("[...document.querySelectorAll('#setupForm :invalid')].map(e=>e.id+':'+e.validationMessage)"));print('saved',await pg.evaluate("window.__W.filter(x=>x[0]==='update'&&x[1]==='projects/"+PID+"').map(x=>[x[2].staleDays,x[2].dryDays])"))
    await b.close()
asyncio.run(main())
