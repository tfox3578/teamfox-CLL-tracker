import asyncio,json,copy,base64
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(rdOn=True,mapOn=True,eqOn=True)
maps=d[f'projects/{PID}/maps'];z=list(maps.keys())[0];old=maps[z]
isstr=isinstance(old['rooms'],str);R=json.loads(old['rooms']) if isstr else old['rooms']
rid=R[0]['r'];
nr=[]
for s in R:
  t=copy.deepcopy(s);t['p']=[round(v*1.3,1) for v in s['p']];t['wl']={};nr.append(t)
new=copy.deepcopy(old);new['rooms']=json.dumps(nr) if isstr else nr;new['floor']=base64.b64encode(bytes(500)).decode();new['ceil']=base64.b64encode(bytes(500)).decode()
if 'doors' in new:
  D=json.loads(new['doors']) if isinstance(new['doors'],str) else new['doors'];D=[{**x,'x':round(x['x']*1.3,1),'y':round(x['y']*1.3,1)} for x in D];new['doors']=json.dumps(D) if isinstance(new['doors'],str) else D
maps[z]=new
d[f'projects/{PID}/mapver']={'v1':{'zoneId':z,'map':old,'pts':{'p1':[10,10]},'until':'2026-12-15','savedAt':1}}
d[f'projects/{PID}/points']={'p1':{'roomId':rid,'zoneId':z,'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-14'}]}}
rooms=d[f'projects/{PID}/rooms'];rooms[rid]['sqft']=220
def bits(b):return sum(bin(x).count('1') for x in base64.b64decode(b or ''))
print('old floor bits',bits(old.get('floor')),'new',bits(new['floor']),'room',rooms[rid]['name'])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=map]').click()");await W(600)
    await pg.click('#mapMode');await W(300)
    print('move btn',await E("document.querySelector('#mapMove')?.textContent"))
    await E("document.querySelector('#mapMove').click()");await W(300)
    await pg.click('#dlgForm button[value=save]');await W(1500)
    print('note',await E("(document.querySelector('dialog[open]')||{}).innerText||document.body.innerText.match(/Markings carried[^\\n]*/)?.[0]"))
    await E("[...document.querySelectorAll('dialog[open] button')].find(b=>/OK|Close|Got it/.test(b.textContent))?.click()");await pg.keyboard.press('Escape');await W(300)
    svg=await pg.query_selector('#v-map svg');
    if svg: await svg.screenshot(path='test/xfer_map.png')
    m=await E(f"__DATA['projects/{PID}/maps']['{z}']")
    rr=json.loads(m['rooms']) if isinstance(m['rooms'],str) else m['rooms']
    print('new floor bits',bits(m.get('floor')),'ceil',bits(m.get('ceil')),'| wall marks',sum(len(s.get('wl') or {}) for s in rr),'old',sum(len(s.get('wl') or {}) for s in R))
    print('point',await E(f"[__DATA['projects/{PID}/points'].p1.x,__DATA['projects/{PID}/points'].p1.y]"),'moved',await E(f"!!__DATA['projects/{PID}/mapver'].v1.moved"))
    await E("[...document.querySelectorAll('dialog[open] button')].find(b=>/OK|Close|Got it/.test(b.textContent))?.click()");await pg.keyboard.press('Escape');await W()
    # equipment suggestion: off until marked to scale
    async def sug():
      await E("document.querySelector('[data-t=board]').click()");await W()
      nm=rooms[rid]['name']
      await E(f"[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==={json.dumps(nm)}).click()");await W(600)
      t=await E("document.querySelector('#rdDryX .panel.dk')?.innerText.split('\\n').filter(Boolean).slice(0,4).join(' | ')");await pg.keyboard.press('Escape');await W();return t
    print('before scale:',await sug())
    await E("document.querySelector('[data-t=map]').click()");await W(500)
    if not await E("!!document.querySelector('#mapToScale')"):
      await pg.click('#mapMode');await W(300)
    await pg.check('#mapToScale');await W(600)
    print('ftcell field',await E("!!document.querySelector('#mapFtCell')"))
    await pg.keyboard.press('Escape')
    print('after scale:',await sug())
    await E("document.querySelector('[data-t=board]').click()");await W()
    nm=rooms[rid]['name']
    await E(f"[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==={json.dumps(nm)}).click()");await W(600)
    print('suggest',await E("document.querySelector('#rdDryX .note')?.innerText.replace(/\\n/g,' | ').slice(0,400)"))
    el=await pg.query_selector('#rdDryX .note')
    if el: await el.screenshot(path='test/eqrec.png')
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
