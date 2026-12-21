"""Local build check: run from the repo root after `python3 build.py`.
Serves local/ on port 8765 and checks saving, reload, photos (/_blob/), a second tab and the viewer role."""
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', 'local'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U); await pg.wait_for_timeout(2500)
    print('status', await pg.inner_text('#status'), '| sw', await pg.evaluate('!!navigator.serviceWorker.controller'))
    await pg.click('#ftSample'); await pg.wait_for_timeout(2000)
    pid = await pg.evaluate("location.hash.slice(3)")
    r = await pg.evaluate("""(async()=>{const a=await FTPlatform.use('assets');const up=await a.upload(new File([new Uint8Array([137,80,78,71])],'x.png',{type:'image/png'}));const res=await fetch('/_blob/'+up.id);return [res.status,res.headers.get('content-type')]})()""")
    print('blob', r)
    pg2 = await ctx.new_page(); await pg2.goto(U + '#p-' + pid); await pg2.wait_for_timeout(2000)
    await pg.evaluate(f"(async()=>{{const db=await FTPlatform.use('db');await db.doc('projects/{pid}').update({{name:'Live test job'}})}})()"); await pg.wait_for_timeout(800)
    print('tab2 sees', await pg2.evaluate("document.querySelector('#projSel').selectedOptions[0].textContent"))
    await pg.reload(); await pg.wait_for_timeout(2000)
    print('after reload', await pg.evaluate("document.querySelector('#projSel').selectedOptions[0].textContent"))
    pv = await ctx.new_page(); await pv.goto(U + '?role=view#p-' + pid); await pv.wait_for_timeout(2000); print('viewer', await pv.inner_text('#status'))
    print('errs', errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
