import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
d=json.load(open('test/data_demo.json'));PID='p8lad6ocfqo0wix3gv9h'
d['projects'][PID].update(rdOn=True,docuSketch='https://example.com/docusketch/abc')
rooms=d[f'projects/{PID}/rooms'];r1=[k for k,v in rooms.items() if v.get('name')=='Unit 308'][0]
d[f'projects/{PID}/points']={'p1':{'roomId':r1,'n':2,'x':None,'y':None,'segs':[{'mat':'Drywall','meter':'Pin','goal':10,'from':'2026-12-14'}]}}
PNG=b'\x89PNG\r\n\x1a\n'+b'0'*40
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1180,'height':900})
    await pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.startswith('http://t/') else r.abort())
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';"+mock)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800);E=pg.evaluate;W=lambda n=300:pg.wait_for_timeout(n)
    await E("document.querySelector('[data-t=board]').click()");await W()
    await E("[...document.querySelectorAll('#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 308').click()");await W(600)
    n=await E("document.querySelectorAll('#rdScope [data-phk=scope]').length");print('scope cams',n,'room cam',await E("!!document.querySelector('#rdCam [data-phk=room]')"),'issue cam',await E("!!document.querySelector('#rdIssCam [data-phk=issue]')"),'point cam',await E("!!document.querySelector('#rdDryX [data-phk=point]')"))
    async def up(sel,count):
      async with pg.expect_file_chooser() as fc:
        await pg.click(sel)
      ch=await fc.value;await ch.set_files([{'name':f'IMG_{i}.jpg','mimeType':'image/jpeg','buffer':PNG} for i in range(count)]);await W(900)
    await up('#rdScope [data-phk=scope]',2)
    await up('#rdScope [data-phk=scope]',3)
    await up('#rdCam [data-phk=room]',1)
    await up('#rdDryX [data-phk=point]',1)
    await up('#rdIssCam [data-phk=issue]',1)
    print('uploaded names',await E("window.__UP"))
    print('badge',await E("document.querySelector('#rdScope [data-phk=scope] span')?.textContent"))
    print('grid captions',await E("[...document.querySelectorAll('#rdThumbs figcaption')].map(x=>x.textContent.replace('Delete','').trim()).slice(0,4)"))
    print('toast',await E("document.querySelector('#phToast')?.textContent"))
    await pg.click('#rdThumbs summary');await W()
    await E("const i=document.querySelector('[data-phshort]');i.value='Wet Ceiling';i.dispatchEvent(new Event('change',{bubbles:true}))");await W(500)
    await up('#rdScope [data-phk=scope]',1)
    print('after rename',await E("window.__UP.slice(-1)"))
    await pg.keyboard.press('Escape');await W()
    # zone
    await E("document.querySelector('[data-t=zones]').click()");await W()
    zb=await pg.query_selector('[data-z]')
    if zb:
      await zb.click();await W(500)
      await up('#zdPh [data-phk=zone]',1);print('zone name',await E("window.__UP.slice(-1)"))
      await pg.keyboard.press('Escape');await W()
    await E("document.querySelector('[data-t=share]').click()");await W(400)
    print('share list',await E("document.querySelectorAll('#shPhotos [data-share^=doc]').length"))
    await E("document.querySelector('#shPhotos [data-share^=doc]').click()");await W(400)
    await E("document.querySelector('[data-t=stake]').click()");await W(500)
    print('stake photos',await E("document.querySelectorAll('[data-sec=photos] img').length"),'docusketch',await E("!!document.querySelector('[data-sec=docs] a[href*=docusketch]')"))
    await E("document.querySelector('#printArea').innerHTML=dryReportHTML(false)")
    print('dry report photos',await E("document.querySelector('#printArea').innerText.includes('Reading photos')"))
    print('ERR',await E('__ERR'))
    await b.close()
asyncio.run(main())
