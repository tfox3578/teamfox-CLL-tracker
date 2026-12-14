import asyncio
from playwright.async_api import async_playwright
html=open('index.html').read();data=open('test/data.json').read();mock=open('test/mock.js').read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':900,'height':1000},device_scale_factor=2)
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={data};window.__ROLE='mgr';"+mock)
    await pg.goto('http://t/#p-p8lad6ocfqo0wix3gv9h');await pg.wait_for_timeout(700)
    E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    # example setup: stage, team, budget, narrative
    await E("""(async()=>{const P=__DATA.projects.p8lad6ocfqo0wix3gv9h;Object.assign(P,{stage:3,stageLog:{3:{at:Date.now()}},showBudget:true,burn:'42500',burnAsOf:'2026-12-12',rom:'180000',pcName:'[Coordinator name]',pcPhone:'[phone]',pcEmail:'[email]',pmName:'[PM name]',pmPhone:'[phone]',pmEmail:'[email]'});
      __DATA['projects/p8lad6ocfqo0wix3gv9h/narr']={'2026-12-12':{text:'Demo continued on both floors today. Units 208 and 308 are fully demoed and drying equipment is running in both. Drywall removal is underway in Units 307, 309 and 310 on the 3rd floor and in 209, 215 and the hallway on the 2nd floor. We found an extra layer of subfloor in Unit 310 and removed it.',share:true,inEmail:true,date:'2026-12-12'}};})()""")
    await E("document.querySelector('[data-t=zones]').click()");await W()
    await E("document.querySelector('[data-t=share]').click()");await W(600)
    await E("const t=document.querySelector('#repNote');t.value='Strong first day on site. Demolition is moving on both floors and drying has started in Units 208 and 308. Next week we finish demo in the remaining units, start drying where needed, and expect the first rooms to reach All Dry midweek.';t.dispatchEvent(new Event('input',{bubbles:true}))")
    await E("document.querySelector('#repAp').click()");await W(500)
    await E("document.querySelector('#repPrintB')&&0")
    rep=await E("document.querySelector('#printArea').innerHTML='';null")
    await E("const r=Object.values(__DATA['projects/p8lad6ocfqo0wix3gv9h/reports'])[0];r.id='2026-12-07'")
    await E("document.querySelector('[data-t=stake]').click()");await W(400)
    await E("document.querySelector('[data-rep]').click()");await W(400)
    el=await pg.query_selector('#dlg')
    await E("document.querySelector('#dlg').style.maxHeight='none';document.querySelector('#dlg').style.width='860px'")
    await el.screenshot(path='Weekly report example.png')
    print(await E('__ERR'))
    await b.close()
asyncio.run(main())
