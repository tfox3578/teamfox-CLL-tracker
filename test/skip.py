import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
import datetime
d['projects'][PID].update(eqOn=True,rdOn=True,dayType={datetime.date.today().isoformat():'work'})
R=f'projects/{PID}/rooms';rooms=d[R]
rid=[k for k,v in rooms.items() if v.get('name')=='Unit 308'][0];zid=rooms[rid]['zoneId']
others=[k for k,v in rooms.items() if v.get('zoneId')==zid and k!=rid]
d[f'projects/{PID}/points']={'pA':{'roomId':rid,'zoneId':zid,'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pinless REL','ref':'10','goal':10,'from':'2026-12-01'}],'closed':None},
 'pB':{'roomId':others[0],'zoneId':zid,'n':1,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pinless REL','ref':'10','goal':10,'from':'2026-12-01'}],'closed':None}}
RD=f'projects/{PID}/reads'
async def route(r):
  if r.request.url.startswith('http://t/'):await r.fulfill(body=html,content_type='text/html')
  else:await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=await b.new_page(viewport={'width':1280,'height':900});await pg.route('**/*',route);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    T=await E("(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()")
    await E("document.querySelector('[data-t=board]').click()");await W()
    fl=lambda r:E("[...document.querySelectorAll('#bTable tr')].find(t=>t.querySelector('button.rn')?.textContent.trim()==='Unit 308')?.querySelector('.fb')?.getAttribute('title')||''")
    print('flags before',await fl(rid))
    await E("[...document.querySelectorAll('#bTable button.rn')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(600)
    await pg.click(f'[data-skipo^="r|{rid}"]');await W()
    await pg.select_option('.skipf [data-skw]','Other');await pg.click('.skipf [data-skipok]');await W()
    print('other msg:',await E("document.querySelector('.skipf [data-skm]').textContent"))
    await pg.select_option('.skipf [data-skw]','No access to the unit');await pg.fill('.skipf [data-skn]','tenant not home');await pg.click('.skipf [data-skipok]');await W(600)
    doc=await E(f"__DATA['{RD}']['{T}_r_{rid}']");print('room doc skip',doc and doc.get('skip',{}).get('why'),doc and doc.get('skip',{}).get('note'))
    await pg.keyboard.press('Escape');await W();print('flags after',await fl(rid));await E("[...document.querySelectorAll('#bTable button.rn')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(500)
    print('note shown',await E("!!document.querySelector('#rdDryX .skipn')"),'btn hidden',await E(f"!document.querySelector('[data-skipo^=\"r|{rid}\"]')"))
    el=await pg.query_selector('#rdDryX');await el.screenshot(path='test/skip_room.png')
    # email line
    
    # undo, then real save clears skip
    await pg.click('[data-skipundo]');await W(500);print('after undo exists',await E(f"!!__DATA['{RD}']['{T}_r_{rid}']"))
    await pg.click(f'[data-skipo^="r|{rid}"]');await W();await pg.click('.skipf [data-skipok]');await W(500)
    await pg.fill('[data-pt="pA"]','14');await pg.click('#dxSave');await W(600)
    doc=await E(f"__DATA['{RD}']['{T}_r_{rid}']");print('after real save skip=',doc.get('skip'),'pts',doc.get('pts'))
    await pg.keyboard.press('Escape');await W()
    # whole job from Drying tab
    await E("document.querySelector('[data-t=dry]').click()");await W(500)
    await pg.click('[data-skipo^="j|"]');await W();await pg.select_option('.skipf [data-skw]','Site closed');await pg.click('.skipf [data-skipok]');await W(700)
    ks=[k for k in (await E(f"Object.keys(__DATA['{RD}'])")) if k.startswith(T)]
    print('job skip docs',sorted(k.split('_',1)[1][:12] for k in ks))
    print('real room kept',(await E(f"__DATA['{RD}']['{T}_r_{rid}']")).get('skip'),'other room',(await E(f"__DATA['{RD}']['{T}_r_{others[0]}']") or {}).get('skip',{}).get('why'))
    print('job btn hidden',await E("!document.querySelector('[data-skipo^=\"j|\"]')"))
    await (await pg.query_selector('#dryBody')).screenshot(path='test/skip_dry.png')
    await E("window.print=()=>{}");await pg.click('#dxReport');await W(300);h=await E("document.querySelector('#printArea').innerHTML");print('report has skip cell',h.count('pskip'),'reason',('Site closed' in h))
    await E("document.querySelector('[data-t=update]').click()");await W(600)
    txt=await E("document.body.innerText");import re;print('email mentions',re.findall(r'[^\n]{0,30}No readings[^\n]{0,40}',txt)[:4])
    await E("document.querySelector('[data-t=dry]').click()");await W(400)
    await pg.click('#dxJob [data-skipundo]');await W(600)
    ks=[k for k in (await E(f"Object.keys(__DATA['{RD}'])")) if k.startswith(T)];print('after job undo',sorted(k.split('_',1)[1][:12] for k in ks))
    print('errs',errs,await E('__ERR'))
    await b.close()
asyncio.run(main())
