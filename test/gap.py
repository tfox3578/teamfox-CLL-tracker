import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
async def route(r):
  if r.request.url.startswith('http://t/'):await r.fulfill(body=html,content_type='text/html')
  else:await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':820});await pg.route('**/*',route)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(700)
    E=pg.evaluate;W=lambda n=250:pg.wait_for_timeout(n)
    async def ptr(pts):
      # pts in grid units
      js=f"""(()=>{{const s=document.querySelector('#mapWrap svg');const m=s.getScreenCTM();const P=(x,y)=>{{const q=s.createSVGPoint();q.x=x*10;q.y=y*10;return q.matrixTransform(m)}};const pts={json.dumps(pts)};
       let q=P(...pts[0]);s.dispatchEvent(new PointerEvent('pointerdown',{{clientX:q.x,clientY:q.y,bubbles:true,pointerId:1,detail:1}}));
       for(const p of pts.slice(1)){{q=P(...p);s.dispatchEvent(new PointerEvent('pointermove',{{clientX:q.x,clientY:q.y,bubbles:true,pointerId:1}}))}}
       window.dispatchEvent(new PointerEvent('pointerup',{{bubbles:true,pointerId:1}}))}})()"""
      await E(js);await W()
    stat=lambda n:E(f"(()=>{{const t=[...document.querySelectorAll('#v-map .mside tr')].find(r=>r.cells[0]?.textContent.trim()==='{n}');return t?t.innerText.replace(/\\t/g,' '):null}})()")
    await E("document.querySelector('[data-t=map]').click()");await W()
    print('before 310:',await stat('Unit 310'))
    await E("document.querySelector('#mapMode').click()");await W()
    print('tools:',await E("[...document.querySelectorAll('[data-me]')].map(b=>b.textContent).join(' | ')"))
    await E("document.querySelector('[data-me=gap]').click()");await W()
    # whole shared wall 309/310 at x=18
    await ptr([[18,15]])
    print('gaps after tap:',await E("JSON.stringify(Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/maps'])[0].gaps)"))
    # partial on 310 outer full-height wall x=4, y 10..30
    await ptr([[4,10],[4,20],[4,30]])
    print('gaps after drag:',await E("JSON.stringify(Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/maps'])[0].gaps)"))
    # closet: remove door, open to 307
    await E("document.querySelector('[data-me=door]').click()");await W()
    await ptr([[49,14]])
    print('doors:',await E("Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/maps'])[0].doors.length"))
    await E("document.querySelector('[data-me=gap]').click()");await W()
    await ptr([[54,9]])
    print('closet label:',await E("[...document.querySelectorAll('#mapWrap text')].map(t=>t.textContent).filter(t=>t.includes('part of'))"))
    await pg.screenshot(path='test/gap_edit.png')
    # restore wall at x=18 by tapping opening
    await ptr([[18,15]])
    print('gaps after restore:',await E("JSON.stringify(Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/maps'])[0].gaps)"))
    await E("document.querySelector('#mapMode').click()");await W(700)
    print('after 310:',await stat('Unit 310'))
    print('saved gaps:',await E(f"JSON.stringify(__DATA['projects/{PID}/maps'][Object.keys(__DATA['projects/{PID}/maps'])[0]].gaps)"))
    await E("document.querySelector('#mapUndo').click()");await W()
    print('undo gaps:',await E("JSON.stringify(Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/maps'])[0].gaps)"))
    await pg.screenshot(path='test/gap_view.png')
    await E("document.querySelector('[data-t=stake]').click()");await W()
    print('stake svg ok:',await E("!!document.querySelector('#v-stake svg.msvg')"))
    print('ERR',errs,await E("window.__ERR||[]"))
asyncio.run(main())
