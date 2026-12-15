import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
DL="const __u=window.claude.use;window.claude={use:async n=>n==='downloads'?(window.__NODL?null:{save:async o=>{window.__SAVED=o;return{status:'saved'}}}):__u(n)};"
async def route(r):
  if r.request.url.startswith('http://t/'):await r.fulfill(body=html,content_type='text/html')
  else:await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for role,w in (('mgr',390),('mgr',1440),('crew',390)):
      pg=await b.new_page(viewport={'width':w,'height':900});await pg.route('**/*',route);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='{role}';"+mock+DL)
      await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700);E=pg.evaluate
      await E("document.querySelector('[data-t=setup]').click()");await pg.wait_for_timeout(300)
      vis=await E("!!document.querySelector('#exportBox')&&!!document.querySelector('#exportBox').offsetParent")
      print(role,w,'export box visible:',vis)
      if role=='mgr':
        await E("document.querySelector('#expJson').click()");await pg.wait_for_timeout(300)
        s=await E("({f:__SAVED.filename,keys:Object.keys(JSON.parse(__SAVED.data)),rooms:JSON.parse(__SAVED.data).rooms.length,maps:JSON.parse(__SAVED.data).maps.length,msg:document.querySelector('#expMsg').textContent})");print(' json:',s)
        await E("document.querySelector('#expCsv').click()");await pg.wait_for_timeout(300)
        s=await E("({f:__SAVED.filename,lines:__SAVED.data.split('\\r\\n').slice(0,4)})");print(' csv:',s['f']);[print('   ',l) for l in s['lines']]
        if w==1440: await pg.screenshot(path='test/export.png',full_page=True)
      print(' errs',errs,await E('__ERR'))
asyncio.run(main())
