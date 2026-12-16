import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(eqOn=True,rdOn=True,skShowEq=True,skShowRd=True,dryRepShare=True,stakeLink='https://example.com/live')
rooms=d[f'projects/{PID}/rooms'];zs=d[f'projects/{PID}/zones'];z0=list(zs.keys())[0]
r1=[k for k,v in rooms.items() if v.get('zoneId')==z0 and v.get('name')=='Unit 308'] or [k for k,v in rooms.items() if v.get('zoneId')==z0]
r1=r1[0]
T='2026-12-15'
d[f'projects/{PID}/equip']={'e1':dict(key='r_'+r1,zoneId=z0,roomId=r1,type='am',delta=3,date='2026-12-10',at=1),'e2':dict(key='r_'+r1,zoneId=z0,roomId=r1,type='lgr',delta=1,date='2026-12-10',at=2)}
d[f'projects/{PID}/points']={'p1':dict(roomId=r1,n=1,x=.3,y=.3,segs=[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-10'}]),
 'p2':dict(roomId=r1,n=2,x=.6,y=.5,segs=[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-10'},{'mat':'Framing (stud)','meter':'Pin','goal':15,'from':'2026-12-12'}])}
R={}
for dt,a,b in [('2026-12-10',40,45),('2026-12-11',22,38),('2026-12-12',12,30),('2026-12-13',9,22),('2026-12-14',8,16),('2026-12-15',8,14)]:
  R[f'{dt}_r_{r1}']=dict(key='r_'+r1,date=dt,pts={'p1':a,'p2':b},taken='Crew A',atm=dict(t=72,rh=40))
d[f'projects/{PID}/reads']=R
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=board]').click()");await W(500)
    print('flags',await E("[...document.querySelectorAll('.chip.flag')].map(x=>x.textContent).filter(t=>/equipment still|readings/.test(t))"))
    print('eqnote',await E("document.querySelector('#bEqNote').innerText.slice(0,300)"))
    await E("document.querySelector('[data-t=update]').click()");await W()
    t=await E("document.querySelector('#uMail').innerText");print('drying lines',[l[:90] for l in t.split('\n') if 'moisture' in l][:4])
    await E("const c=document.querySelector('#uRecap');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    print('drylink shown',await E("!document.querySelector('#uDryLinkL').hidden"))
    await E("const c=document.querySelector('#uDryLink');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    print('link in mail','Dry Report:' in await E("document.querySelector('#uMail').innerText"))
    await E("document.querySelector('[data-t=dry]').click()");await W(500)
    print('csv btn',await E("!!document.querySelector('#dxCsv')"),'rows',await E("eqCsvRows().length"),await E("JSON.stringify(eqCsvRows().slice(0,3))"))
    await E("document.querySelector('#printArea').innerHTML=dryReportHTML(false);document.querySelector('#printArea').style.cssText='display:block;position:static;background:#fff;width:1000px'")
    await W(300)
    print('cells',await E("['pwet','pdry1','pdon','pcut','pgone'].map(c=>c+':'+document.querySelectorAll('#printArea td.'+c).length).join(' ')"))
    el=await pg.query_selector('#printArea .ptab:has(td.pdon)');
    if el: await el.screenshot(path='test/dryrep_color.png')
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(500)
    await pg.click('#dxAdd');await W();await pg.fill('#dxRef','10');await pg.fill('#dxFirst','30');await pg.click('#dxAddOk');await W(700)
    np=await E(f"Object.values(__DATA['projects/{PID}/points']).filter(x=>x.n===3).map(x=>[x.x,x.y])");print('added without tap',np)
    b2=await pg.query_selector('[data-pplace]');print('mark btn',bool(b2))
    if b2:
      await b2.click();await W()
      box=await (await pg.query_selector('#dxSk2 svg')).bounding_box();await pg.mouse.click(box['x']+box['width']*.5,box['y']+box['height']*.5);await W(700)
      print('placed',await E(f"Object.values(__DATA['projects/{PID}/points']).filter(x=>x.n===3).map(x=>[x.x,x.y])"),'btn gone',await E("!document.querySelector('[data-pplace]')"))
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
