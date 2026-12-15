import asyncio,json,sys
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(eqOn=True,rdOn=True,skShowEq=True,skShowRd=True,skDetail='room')
async def route(r):
  if r.request.url.startswith('http://t/'):await r.fulfill(body=html,content_type='text/html')
  else:await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=await b.new_page(viewport={'width':1180,'height':900});await pg.route('**/*',route);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';window.print=()=>{{window.__PRINTED=1}};"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    C=lambda sel:E(f"document.querySelector('{sel}').click()")
    print('tabs:',await E("[...document.querySelectorAll('#tabs button')].filter(b=>!b.hidden).map(b=>b.dataset.t).join(',')"))
    await C('[data-t=board]');await W()
    await E("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(500)
    print('room panels:',await E("[...document.querySelectorAll('#rdDryX h3')].map(h=>h.textContent).join(' | ')"))
    # equipment: +2 air movers, +1 LGR
    for sel in ['[data-eq=am][data-d="1"]','[data-eq=am][data-d="1"]','[data-eq=lgr][data-d="1"]']:
      await C(sel);await W(250)
    print('equip running:',await E("document.querySelector('#rdDryX .chip').textContent"),'| events:',await E(f"Object.keys(__DATA['projects/{PID}/equip']||{{}}).length"))
    print('exhaust boxes:',await E("[...document.querySelectorAll('#rdDryX .atm .lb')].map(x=>x.textContent).join(' | ')"))
    # add point, tap sketch
    await C('#dxAdd');await W()
    await E("""(()=>{const s=document.querySelector('#dxSk svg');const r=s.getBoundingClientRect();s.dispatchEvent(new MouseEvent('click',{clientX:r.x+r.width*0.55,clientY:r.y+r.height*0.4,bubbles:true}))})()""");await W()
    print('pending dot:',await E("!!document.querySelector('#dxSk circle[stroke-dasharray]')"))
    await pg.fill('#dxRef','10');await pg.fill('#dxFirst','34');await C('#dxAddOk');await W(600)
    pts=await E(f"Object.values(__DATA['projects/{PID}/points']||{{}})");print('points:',[(x['n'],x['segs'][0]['mat'],x['segs'][0]['goal'],x['x'],x['y']) for x in pts])
    rd=await E(f"Object.values(__DATA['projects/{PID}/reads']||{{}})");print('reads:',[(x['key'],x.get('pts'),x.get('taken')) for x in rd])
    # atmospheric + second reading
    await pg.fill('[data-th="atm.t"]','74');await pg.fill('[data-th="atm.rh"]','38')
    print('live gpp:',await E("document.querySelector('[data-gpp=atm]').textContent"))
    await pg.fill('[data-pt]','9');await C('#dxSave');await W(600)
    print('all-dry prompt:',await E("document.querySelector('#dxAllDry').textContent.trim()"))
    print('dots on room sketch:',await E("document.querySelectorAll('#rdMap svg circle').length"))
    # cut out with replacement
    await C('[data-pcut]');await W()
    await E("document.querySelector('[data-cf=ref]').value='15';document.querySelector('[data-cf=ref]').dispatchEvent(new Event('input',{bubbles:true}))")
    await pg.fill('[data-cf=first]','24');await E("document.querySelector('[data-cfok]').click()");await W(600)
    pts=await E(f"Object.values(__DATA['projects/{PID}/points'])");print('after cut:',[(x['n'],[s['mat']+':'+str(s['goal']) for s in x['segs']]) for x in pts])
    await pg.keyboard.press('Escape');await W()
    # zone dialog
    await C('[data-t=zones]');await W();await C('[data-z]');await W(400)
    print('zone panel:',await E("document.querySelector('#zdDryX')?.innerText.slice(0,120).replace(/\\n/g,' | ')"))
    await E("document.querySelector('#zdDryX [data-zeq=des][data-d=\"1\"]').click()");await W(400)
    await pg.fill('#zdDryX [data-th="des.des#1.t"]','104');await pg.fill('#zdDryX [data-th="des.des#1.rh"]','4')
    await pg.fill('#zdDryX [data-th="hv.t"]','68');await pg.fill('#zdDryX [data-th="hv.rh"]','35')
    await E("document.querySelector('#zdDryX [data-zsave]').click()");await W(500)
    await E("const c=document.querySelector('#zdDryX [data-hvon]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))");await W(400)
    print('hvac off text:',await E("document.querySelector('#zdDryX').innerText.includes('System off')"))
    await pg.keyboard.press('Escape');await W()
    # drying tab
    await C('[data-t=dry]');await W(500)
    print('kpis:',await E("[...document.querySelectorAll('#dryBody .kpi')].map(k=>k.innerText.replace(/\\n/g,' ')).join(' / ')"))
    print('note:',await E("document.querySelector('#dryBody .note')?.innerText"))
    await pg.fill('#dxJob [data-th="out.t"]','41');await pg.fill('#dxJob [data-th="out.rh"]','62');await pg.fill('#dxJob [data-th="ref.t"]','70');await pg.fill('#dxJob [data-th="ref.rh"]','40');await C('#dxJSave');await W(500)
    print('job read saved:',await E(f"Object.keys(__DATA['projects/{PID}/reads']).filter(k=>k.endsWith('_job')).length"))
    await pg.screenshot(path='test/dry_tab.png',full_page=True)
    await C('#dxReport');await W(500)
    print('printed:',await E("window.__PRINTED"),'| report pages:',await E("document.querySelectorAll('#printArea .pdry').length"),'| has sketch dots:',await E("document.querySelectorAll('#printArea .psk circle').length"))
    await E("document.body.innerHTML='<div style=\"background:#fff;padding:20px\">'+document.querySelector('#printArea').innerHTML+'</div>'");await W(300);await pg.screenshot(path='test/dry_report.png',full_page=True)
    print('errs',errs,await E('__ERR'))
    # stakeholder
    sp=await b.new_page(viewport={'width':1180,'height':900});await sp.route('**/*',route)
    dd=json.loads(json.dumps(d));
    for k in ['equip','points','reads']:pass
    await sp.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='view';"+mock)
    await sp.goto(f'http://t/#p-{PID}');await sp.wait_for_timeout(700)
    print('stake drying section (no data yet):',await sp.evaluate("!!document.querySelector('[data-sec=drying]')"))
    # crew
    cp=await b.new_page(viewport={'width':390,'height':844});await cp.route('**/*',route);cerr=[];cp.on('pageerror',lambda e:cerr.append(str(e)))
    await cp.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='crew';"+mock)
    await cp.goto(f'http://t/#p-{PID}');await cp.wait_for_timeout(700)
    await cp.evaluate("document.querySelector('[data-t=board]').click()");await cp.wait_for_timeout(300)
    await cp.evaluate("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 310').click()");await cp.wait_for_timeout(500)
    print('crew: date picker',await cp.evaluate("!!document.querySelector('#dxDate')"),'| taken-by',await cp.evaluate("!!document.querySelector('#dxTaken')"),'| steppers',await cp.evaluate("document.querySelectorAll('[data-eq]').length"))
    await cp.evaluate("document.querySelector('[data-eq=am][data-d=\"1\"]').click()");await cp.wait_for_timeout(400)
    print('crew assign prompt shown:',await cp.evaluate("!document.querySelector('#rdAsk').hidden"))
    await cp.screenshot(path='test/dry_crew.png',full_page=True)
    print('crew errs',cerr,await cp.evaluate('__ERR'))
asyncio.run(main())
