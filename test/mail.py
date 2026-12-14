import asyncio
from playwright.async_api import async_playwright
html=open('new.html').read();data=open('test/data_rep.json').read();mock=open('test/mock.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1100,'height':900},device_scale_factor=2)
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={data};window.__ROLE='mgr';"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
    E=pg.evaluate
    await E("document.querySelector('[data-t=update]').click()");await pg.wait_for_timeout(300)
    await E("const p=document.querySelector('#uPlan');p.value='Finish demo in Units 307, 309 and 209, and start drying in the open units.';p.dispatchEvent(new Event('input',{bubbles:true}))");await pg.wait_for_timeout(300)
    await E("document.querySelector('#tabs').style.position='static';document.querySelector('header').style.display='none'");el=await pg.query_selector('#uMail');await el.screenshot(path='Daily email example.png')
    await E("document.querySelector('[data-a=int]').click()");await pg.wait_for_timeout(400)
    el=await pg.query_selector('#uMail');await el.screenshot(path='test/mail_int.png')
    await E("document.querySelector('#uCopy').click()");await pg.wait_for_timeout(200)
    print('copy msg:',await E("document.querySelector('#uMsg').textContent"))
    print('outlook:',await E("document.querySelector('#uOutlook').href")[:0] if False else '')
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
