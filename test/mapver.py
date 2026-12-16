import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(rdOn=True,mapOn=True)
rooms=d[f'projects/{PID}/rooms'];r1=[k for k,v in rooms.items() if v.get('name')=='Unit 308'][0];z0=rooms[r1]['zoneId']
print('has map',z0 in (d.get(f'projects/{PID}/maps') or {}))
d[f'projects/{PID}/points']={'p1':{'roomId':r1,'zoneId':z0,'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-14'}]}}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    # place the point on the sketch first
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(600)
    await pg.click('[data-pplace]');await W()
    box=await (await pg.query_selector('#dxSk2 svg')).bounding_box();await pg.mouse.click(box['x']+box['width']*.4,box['y']+box['height']*.5);await W(600)
    print('placed',await E(f"__DATA['projects/{PID}/points'].p1.x!=null"))
    await pg.keyboard.press('Escape');await W()
    await E("document.querySelector('[data-t=map]').click()");await W(600)
    await E(f"const s=document.querySelector('#mapZone,[data-mz=\"{z0}\"]');if(s&&s.tagName==='SELECT'){{s.value='{z0}';s.dispatchEvent(new Event('change',{{bubbles:true}}))}}else if(s)s.click()");await W(500)
    await pg.click('#mapMode');await W(300)
    print('btn',await E("document.querySelector('#mapRestart')?.textContent"))
    await E("document.querySelector('#mapRestart').click()");await W(400)
    print('dialog',(await E("document.querySelector('dialog[open] h2')?.textContent")))
    await pg.click('#dlgForm button[value=save]');await W(1200)
    v=await E(f"Object.values(__DATA['projects/{PID}/mapver']||{{}})")
    print('versions',len(v),'pts saved',[list(x.get('pts',{}).keys()) for x in v],'until',[x.get('until') for x in v])
    print('point cleared',await E(f"__DATA['projects/{PID}/points'].p1.x"),'map gone',await E(f"!(__DATA['projects/{PID}/maps']||{{}})['{z0}']"))
    await E("document.querySelector('#printArea').innerHTML=dryReportHTML(false)")
    print('dry report earlier sketch',await E("document.querySelector('#printArea').innerText.includes('Earlier sketch, used until')"),'psk circles',await E("[...document.querySelectorAll('#printArea .psk')].map(x=>x.querySelectorAll('circle').length)"))
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
