import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=update]').click()");await W()
    print('first line:',await E("document.querySelector('#uMail').innerText.split('\\n')[0]"))
    print('subject:',await E("decodeURIComponent(document.querySelector('#uOutlook').href.split('subject=')[1])"))
    print('hint shown:',await E("!document.querySelector('#uThreadHint').hidden"))
    await E("document.querySelector('[data-t=setup]').click()");await W()
    await pg.uncheck('#sOneThread');await E("document.querySelector('#setupForm button[type=submit],#setupForm .pri')?.click()");await W(600)
    print('saved oneThread:',await E(f"__DATA.projects['{PID}'].oneThread"))
    await E("document.querySelector('[data-t=update]').click()");await W()
    print('off subject:',await E("decodeURIComponent(document.querySelector('#uOutlook').href.split('subject=')[1])"),'| first line:',await E("document.querySelector('#uMail').innerText.split('\\n')[0]"),'| hint hidden:',await E("document.querySelector('#uThreadHint').hidden"))
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
