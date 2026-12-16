import asyncio,json,datetime
from playwright.async_api import async_playwright
html=open('new.html').read();d=json.load(open('test/data_big.json'));mock=open('test/mock.js').read()
PID='p8lad6ocfqo0wix3gv9h';P=d['projects'][PID];P['showTimeline']=True;P.update(pcName='Amy Jameson',pmName='Jordan Lee',pmPhone='732-555-0142',estDays=10)
T=datetime.date(2026,12,13)
for i,(k,r) in enumerate(d[f'projects/{PID}/rooms'].items()):
  if i<10: r['gStart']=(T+datetime.timedelta(days=i-4)).isoformat();r['gEnd']=(T+datetime.timedelta(days=i-2)).isoformat()
# crew sign-in for me today on first room
rk=list(d[f'projects/{PID}/rooms'].keys())[0]
sg=d.setdefault(f'projects/{PID}/signins',{})
sg[f'2026-12-13_{rk}']={'date':'2026-12-13','roomId':rk,'crew':{'a':{'uid':'u_t','at':1}}}
png=open('servpro-logo.png','rb').read()
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=await b.new_page(viewport={'width':1280,'height':1000});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';window.print=()=>{{window.__pr=(window.__pr||0)+1}};"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(300)
    rows=lambda: pg.evaluate("[document.querySelectorAll('#bTable tbody tr').length,[...document.querySelectorAll('#bTable tr.zh')].map(t=>t.classList.contains('open'))]")
    print('board',await rows())
    await pg.click('[data-bfilt=mine]');print('mine',await rows())
    await pg.click('[data-bfilt=attn]');print('attn',await rows())
    await pg.click('[data-bfilt=all]');await pg.click('[data-ball="1"]');print('expand',await rows())
    await pg.click('#bTable [data-bf]');print('toggle',await rows())
    await pg.screenshot(path='test/six_board.png',full_page=False)
    await pg.evaluate("document.querySelector('[data-t=zones]').click()");await pg.select_option('#zFilt','mine');await pg.wait_for_timeout(200)
    print('zones mine',await pg.evaluate("document.querySelectorAll('#zCards .zc').length"))
    await pg.select_option('#zFilt','');
    # stakeholder
    await pg.evaluate("document.querySelector('[data-t=stake]').click()");await pg.wait_for_timeout(300)
    print('upd',await pg.evaluate("document.querySelector('.upd-line')?.textContent"))
    print('coming',await pg.evaluate("document.querySelector('[data-sec=coming]')?.innerText"))
    print('late bars',await pg.evaluate("[document.querySelectorAll('#skBody .gb.late').length,document.querySelectorAll('#skBody .gb.behind').length]"))
    await pg.evaluate("document.querySelector('[data-sec=coming]').scrollIntoView()")
    await pg.screenshot(path='test/six_stake.png')
    await pg.evaluate("document.querySelector('[data-sec=timeline]').scrollIntoView()");await pg.screenshot(path='test/six_tl.png');await pg.click('#skPrint');await pg.wait_for_timeout(200)
    print('picker',await pg.evaluate("[...document.querySelectorAll('[data-ps]')].map(c=>c.dataset.ps)"))
    await pg.screenshot(path='test/six_pick.png')
    await pg.uncheck('[data-ps=photos]');await pg.uncheck('[data-ps=team]');await pg.click('#dlgForm button[value=save]');await pg.wait_for_timeout(500)
    print('printed',await pg.evaluate("window.__pr"),await pg.evaluate("[!!document.querySelector('#printArea [data-sec=team]'),!!document.querySelector('#printArea [data-sec=photos]'),!!document.querySelector('#printArea [data-sec=timeline]')]"))
    # new project copy
    await pg.click('#newBtn');await pg.wait_for_timeout(200)
    await pg.fill('#nName','Copy Test');await pg.select_option('#nCopy',PID);await pg.wait_for_timeout(100)
    await pg.click('#dlgForm button[value=save]');await pg.wait_for_timeout(1500)
    w=await pg.evaluate("window.__W.filter(x=>x[0]==='add'||(x[0]==='set'&&/[/]i[a-z0-9]{8,}$/.test(x[1]))).map(x=>x[1].split('/').slice(x[0]==='add'?-1:-2)[0])")
    from collections import Counter;print('adds',Counter(w))
    np=await pg.evaluate("window.__W.find(x=>x[1]==='projects'||/^projects[/]i[a-z0-9]{8,}$/.test(x[1]))[2]")
    print('newproj',{k:np.get(k) for k in ['name','pcName','pmName','estDays','copiedFrom']})
    nr=await pg.evaluate("window.__W.filter(x=>(x[0]==='add'&&x[1].endsWith('/rooms'))||(x[0]==='set'&&/[/]rooms[/]i[a-z0-9]{8,}$/.test(x[1]))).map(x=>[x[2].name,Object.values(x[2].items).length,Object.values(x[2].items).some(i=>i.done),x[2].gStart||null])")
    print('rooms',len(nr),nr[:3])
    print(await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
