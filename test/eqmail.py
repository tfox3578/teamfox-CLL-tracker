import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(eqOn=True)
rooms=d[f'projects/{PID}/rooms'];zs=d[f'projects/{PID}/zones']
rl=list(rooms.items());z0=list(zs.keys())[0]
r1=[k for k,v in rl if v.get('zoneId')==z0][0];r2=[k for k,v in rl if v.get('zoneId')!=z0][0]
ev={}
def add(i,key,zid,rid,t,dl,dt):ev['e%d'%i]=dict(key=key,zoneId=zid,roomId=rid,type=t,delta=dl,date=dt,at=i,by='u_t')
add(1,'r_'+r1,z0,r1,'am',4,'2026-12-14');add(2,'r_'+r1,z0,r1,'lgr',1,'2026-12-14');add(3,'r_'+r2,rooms[r2]['zoneId'],r2,'am',3,'2026-12-15')
add(4,'z_'+z0,z0,None,'des',1,'2026-12-15');add(5,'r_'+r1,z0,r1,'am',-2,'2026-12-17')
d[f'projects/{PID}/equip']=ev
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1100,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=update]').click()");await W()
    await E("const i=document.querySelector('#uDate');i.value='2026-12-18';i.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    t=await E("document.querySelector('#uMail').innerText")
    for l in t.split('\n'):
      if 'quipment' in l or 'machine' in l or l.startswith('Whole job'):print(' |',l[:170])
    el=await pg.query_selector('#uMail');await el.screenshot(path='test/eqmail.png')
    await E("document.querySelector('#uCopy').click()");await W(600)
    print('snap eq',await E(f"JSON.stringify(__DATA['projects/{PID}/reports']['2026-12-14'].snap.eq)"))
    await E("document.querySelector('[data-t=setup]').click()");await W()
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
