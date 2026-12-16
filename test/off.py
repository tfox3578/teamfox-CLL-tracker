import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(rdOn=True,mailBy='00:00',stage=3,dayType={__import__('datetime').date.today().isoformat():'work'})
rooms=d[f'projects/{PID}/rooms'];r1=[k for k,v in rooms.items() if v.get('name')=='Unit 308'][0]
d[f'projects/{PID}/reads']={f'{dt}_r_{r1}':dict(key='r_'+r1,date=dt,atm=dict(t=72,rh=rh),exh={'lgr#1':dict(t=95,rh=22 if dt<'2026-12-15' else 30)},taken='Crew A') for dt,rh in [('2026-12-14',40),('2026-12-15',42)]}
d[f'projects/{PID}/points']={'p1':{'roomId':r1,'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-14'}]}}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1180,'height':900});pg=await ctx.new_page()
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=board]').click()");await W(500)
    print('board note:',await E("document.querySelector('#bEqNote').innerText"))
    await E("document.querySelector('[data-t=dry]').click()");await W(400)
    print('dry tab gpp note:','not dropping' in await E("document.querySelector('#dryBody').innerText"),'| dehu note:',[l for l in (await E("document.querySelector('#dryBody').innerText")).split('\n') if 'exhaust' in l and 'GPP is' in l])
    await E("document.querySelector('[data-t=board]').click()");await W(300)
    print('room flag:',await E("[...document.querySelectorAll('.chip.flag')].map(x=>x.textContent).filter(t=>/Dehu/.test(t))"))
    await E("document.querySelector('[data-t=dry]').click()");await W(300)
    # offline
    await ctx.set_offline(True);await W(300)
    print('bar offline:',await E("document.querySelector('#offBar')?.innerText"))
    n0=await E("__W.length")
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(500)
    await pg.fill('[data-pt=p1]','33');await pg.fill('[data-th="atm.t"]','70');await pg.fill('[data-th="atm.rh"]','35')
    await pg.click('#dxSave');await W(800)
    print('writes while offline:',await E("__W.length")-n0,'| queued:',await E("JSON.parse(localStorage.getItem('ft_offq')||'[]').map(q=>q.op+' '+q.path.split('/').slice(2).join('/'))"))
    print('bar:',await E("document.querySelector('#offBar').innerText"))
    print('panel shows saved reading:',await E("document.querySelector('[data-pt=p1]').value"),'| history text has 33:', '33' in await E("document.querySelector('#rdDryX').innerText"))
    await pg.keyboard.press('Escape');await W()
    # upload blocked offline message path
    await ctx.set_offline(False);await W(2500)
    print('after reconnect writes:',await E("__W.length")-n0,'| queue left:',await E("JSON.parse(localStorage.getItem('ft_offq')||'[]').length"),'| bar hidden:',await E("document.querySelector('#offBar').hidden"))
    rd=await E(f"Object.values(__DATA['projects/{PID}/reads']).find(x=>x.pts)") or {}
    print('stored reading:',rd.get('pts'),rd.get('atm'))
    # mail sent clears reminder
    await E("document.querySelector('[data-t=update]').click()");await W()
    await E("document.querySelector('#uCopy').click()");await W(700)
    await E("document.querySelector('[data-t=board]').click()");await W(400)
    print('mail flag after copy:','hasn' in await E("document.querySelector('#bEqNote').innerText"))
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
