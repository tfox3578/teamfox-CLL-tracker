import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h'
d=json.load(open('test/data_sum.json'));P=d['projects'][PID];P['showTimeline']=True
R={r['name']:r for r in d[f'projects/{PID}/rooms'].values()}
# drying room with past planned end -> should NOT be flagged
R['Unit 308'].update(gStart='2026-12-08',gEnd='2026-12-10',dry='drying',dryStart='2026-12-12')
# drying room with no drying date -> planned bar should still show
R['Unit 208'].update(gStart='2026-12-12',gEnd='2026-12-15',dry='drying');R['Unit 208'].pop('dryStart',None);R['Unit 208'].pop('dryAt',None)
# zone B has stale own dates; some rooms dated, one undated -> undated must not be flagged late
zs=d[f'projects/{PID}/zones'];zb=[k for k,z in zs.items() if z['name']=='Zone B'][0];zs[zb].update(gStart='2026-12-01',gEnd='2026-12-02')
R['Unit 209'].update(gStart='2026-12-12',gEnd='2026-12-18');R['Hallway'].pop('gStart',None);R['Hallway'].pop('gEnd',None)
async def route(r):
  if r.request.url.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':900});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';localStorage.clear();"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(300)
    flags=await pg.evaluate("Object.fromEntries([...document.querySelectorAll('#bTable tbody tr:not(.zh)')].map(t=>[t.querySelector('td').innerText.trim(),[...t.querySelectorAll('.chip.flag')].map(c=>c.textContent)]))")
    print('308 flags',flags.get('Unit 308'),'| Hallway flags',flags.get('Hallway'))
    await pg.evaluate("document.querySelector('[data-t=timeline]').click()");await pg.wait_for_timeout(300)
    bars=await pg.evaluate("[...document.querySelectorAll('#tlChart .gl')].map((l,i)=>[l.innerText.split('\\n')[0],[...l.nextElementSibling.querySelectorAll('.gb span,.gd span')].map(s=>s.textContent)]).filter(x=>/Unit 308|Unit 208|Hallway/.test(x[0]))")
    print(bars)
    await pg.evaluate("document.querySelector('[data-t=update]').click()");await pg.wait_for_timeout(300)
    txt=await pg.evaluate("document.querySelector('#uMail').innerText")
    print('email mentions 308 planned finish:', 'Unit 308 (' in txt and 'planned' in txt)
    print(await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
