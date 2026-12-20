import asyncio,json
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
    pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);await pg.route('**/*',route);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("[...document.querySelectorAll('#bTable button.rn')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(500)
    await pg.click('[data-rtab=dry]');await W(300)
    for sel in ['[data-eq=am][data-d="1"]','[data-eq=lgr][data-d="1"]','[data-eq=xl][data-d="1"]']:
      await pg.click(sel);await W(250)
    await pg.click('#dxAdd');await W()
    box=await (await pg.query_selector('#dxSk svg')).bounding_box()
    await pg.mouse.click(box['x']+box['width']*0.5,box['y']+box['height']*0.45);await W()
    await pg.fill('#dxRef','10');await pg.fill('#dxFirst','34');await pg.click('#dxAddOk');await W(700)
    await pg.fill('[data-th="atm.t"]','74');await pg.fill('[data-th="atm.rh"]','38')
    el=await pg.query_selector('#rdDryX');await el.screenshot(path='test/dry_phone_room.png')
    await pg.keyboard.press('Escape');await W()
    # stakeholder preview
    await E("document.querySelector('[data-t=stake]').click()");await W(500)
    s=await pg.query_selector('[data-sec=drying]');print('stake section',bool(s))
    if s:await s.screenshot(path='test/dry_stake.png')
    # setup
    await E("document.querySelector('[data-t=setup]').click()");await W(400)
    await (await pg.query_selector('#dryxSetup')).screenshot(path='test/dry_setup.png')
    await E("document.querySelector('[data-dset=eqOn]').click()");await W(400)
    print('eqOn after toggle:',await E(f"__DATA.projects['{PID}'].eqOn"))
    print('errs',errs,await E('__ERR'))
asyncio.run(main())
