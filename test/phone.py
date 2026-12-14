import asyncio
from playwright.async_api import async_playwright
html=open('new.html').read();data=open('test/data.json').read();mock=open('test/mock.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={data};window.__ROLE='crew';"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('[data-r=\"zvb63kafcldkiwmpzsq0\"]').click()");await pg.wait_for_timeout(300)
    await pg.evaluate("const i=document.querySelector('#rdDryS input[value=alldry]');i.checked=true;i.dispatchEvent(new Event('change',{bubbles:true}))");await pg.wait_for_timeout(200)
    print('crew ask shown:',await pg.evaluate("!document.querySelector('#rdAsk').hidden"))
    await pg.evaluate("document.querySelector('#rdAskNo').click()");await pg.wait_for_timeout(300)
    print('status after All Dry:',await pg.evaluate("document.querySelector('#rdStat').textContent"))
    await pg.screenshot(path='test/phone_room.png')
    print('tabs visible:',await pg.evaluate("[...document.querySelectorAll('#tabs button')].filter(b=>!b.hidden).map(b=>b.textContent).join(',')"))
    print('ERR',await pg.evaluate('__ERR'))
    await b.close()
asyncio.run(main())
