import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();data=open('test/data.json').read();mock=open('test/mock.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={data};window.__ROLE='mgr';"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
    E=lambda js:pg.evaluate(js)
    W=lambda:pg.wait_for_timeout(250)
    # stage
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("document.querySelector('[data-stage=\"3\"]').click()");await W()
    print('stage',await E("document.querySelector('#bStageName').textContent"),'|',await E("document.querySelector('#bStageHint').textContent"))
    await E("document.querySelector('[data-stage=\"5\"]').click()");await W()
    print('completed try:',await E("document.querySelector('#bStageHint').textContent"))
    # narrative
    await E("const c=document.querySelector('#bNarr .nt');c.value='Demo continued on both floors.';c.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#bNarr .ns').checked=true;document.querySelector('#bNarr .nsave').click()");await W()
    print('narr saved:',await E("JSON.stringify(__DATA['projects/p8lad6ocfqo0wix3gv9h/narr'])"))
    # est days
    await E("const e=document.querySelector('#bEst');e.value='12';e.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    print('est',await E("__DATA.projects.p8lad6ocfqo0wix3gv9h.estDays"))
    # room drying slider on Unit 310
    await E("document.querySelector('[data-r=\"893a46gw0rmzn15i3rwj\"]').click()");await W()
    print('room dlg drymeta:',await E("document.querySelector('#rdDryMeta').textContent"))
    await E("const i=document.querySelector('#rdDryS input[value=drying]');i.checked=true;i.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    print('ask shown (mgr skips)?',await E("document.querySelector('#rdAsk').hidden"),'| meta:',await E("document.querySelector('#rdDryMeta').textContent"),'| stat:',await E("document.querySelector('#rdStat').textContent"))
    print('scope auto item:',await E("[...document.querySelectorAll('#rdScope .item')].map(x=>x.innerText.replace(/\\n/g,' ')).filter(t=>/drying/i.test(t)).join()"))
    await E("document.querySelector('#dlg').close()")
    # timeline
    await E("document.querySelector('[data-t=timeline]').click()");await W()
    await E("const b=document.querySelector('[data-g^=\"z:2pz5\"]');if(b){b.querySelector('[data-gs]').value='2026-12-12';b.querySelector('[data-ge]').value='2026-12-16';b.querySelector('[data-gs]').dispatchEvent(new Event('change',{bubbles:true}))}");await W()
    await E("const b=document.querySelector('[data-g^=\"r:893a\"]');b.querySelector('[data-gs]').value='2026-12-13';b.querySelector('[data-ge]').value='2026-12-15';b.querySelector('[data-ge]').dispatchEvent(new Event('change',{bubbles:true}))");await W()
    await E("document.querySelector('[data-g^=\"z:2pz5\"] [data-shift=\"1\"]')?.click()");await pg.wait_for_timeout(400)
    print('zone',await E("JSON.stringify([__DATA['projects/p8lad6ocfqo0wix3gv9h/zones']['2pz5ppe5p7h6xjd5i5i1'].gStart,__DATA['projects/p8lad6ocfqo0wix3gv9h/zones']['2pz5ppe5p7h6xjd5i5i1'].gEnd])"),'room',await E("JSON.stringify([__DATA['projects/p8lad6ocfqo0wix3gv9h/rooms']['893a46gw0rmzn15i3rwj'].gStart,__DATA['projects/p8lad6ocfqo0wix3gv9h/rooms']['893a46gw0rmzn15i3rwj'].gEnd])"))
    await pg.screenshot(path='test/a_timeline.png',full_page=True)
    # schedules: upload
    await E("document.querySelector('[data-t=paper]').click()");await W()
    await E("document.querySelector('[data-addf]').click()");await W()
    await pg.set_input_files('#pfLib',files=[{'name':'p1.png','mimeType':'image/png','buffer':b'x'}]);await pg.wait_for_timeout(300)
    await E("document.querySelector('#dlgForm button[value=save]').click()");await pg.wait_for_timeout(400)
    print('req after upload:',await E("document.querySelector('#pReq').innerText.replace(/\\n/g,' | ').slice(0,300)"))
    fid=await E("Object.keys(__DATA['projects/p8lad6ocfqo0wix3gv9h/forms'])[0]")
    await E(f"paperDlg?1:0") if False else None
    await E(f"document.querySelector('[data-f=\"{fid}\"]').click()");await W()
    await E("document.querySelector('#pfEnt').click()");await pg.wait_for_timeout(300)
    await E("document.querySelector('#dlg').close()")
    # share
    await E("document.querySelector('[data-t=share]').click()");await W()
    await E("document.querySelector('[data-pubday]').click()");await pg.wait_for_timeout(300)
    await E("document.querySelector('#shBurn').value='$42,500';document.querySelector('#shRom').value='180000';document.querySelector('#shB').checked=true;document.querySelector('#shSave').click()");await pg.wait_for_timeout(300)
    await E("const c=document.querySelector('[data-flag=showTimeline]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    print('rom locked:',await E("document.querySelector('#shRom').disabled"))
    await pg.set_input_files('#shUp',files=[{'name':'Scope of work.pdf','mimeType':'application/pdf','buffer':b'%PDF'}]);await pg.wait_for_timeout(300)
    await E("const c=document.querySelector('[data-docvis]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))");await W()
    # day type
    await E("document.querySelector('[data-t=paper]').click()");await W()
    await E("document.querySelector('[data-dt=equip]').click()");await W()
    print('equip day:',await E("document.querySelector('#pReq').innerText.replace(/\\n/g,' | ').slice(0,260)"))
    # stakeholder
    await E("document.querySelector('[data-t=stake]').click()");await W()
    t=await E("document.querySelector('#skBody').innerText.replace(/\\n/g,' | ')")
    for k in ['Burn to date','ROM','Timeline','Demo continued','Schedule A','Scope of work.pdf']: print('stake has',k, k in t)
    await pg.screenshot(path='test/a_stake.png',full_page=True)
    # email internal
    await E("document.querySelector('[data-t=update]').click()");await W()
    print('EMAIL cust:\n',await E("document.querySelector('#uMail').innerText"))
    await E("document.querySelector('[data-a=int]').click()");await W()
    print('EMAIL int tail:\n',(await E("document.querySelector('#uMail').innerText"))[-500:])
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
