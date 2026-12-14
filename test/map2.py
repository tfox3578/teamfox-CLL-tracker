import asyncio,json
from playwright.async_api import async_playwright
html=open('new.html').read();mock=open('test/mock.js').read()
png=open('servpro-logo.png','rb').read()
PID='p8lad6ocfqo0wix3gv9h'
d=json.load(open('test/data_sum.json'));P=d['projects'][PID];P['mapOn']=True;P['showMap']=True
ZA=[k for k,z in d[f'projects/{PID}/zones'].items() if z['name']=='Zone A'][0]
ZB=[k for k,z in d[f'projects/{PID}/zones'].items() if z['name']=='Zone B'][0]
# old-format map on Zone B (rect + side walls) to test conversion
RB=[k for k,r in d[f'projects/{PID}/rooms'].items() if r['zoneId']==ZB]
d[f'projects/{PID}/maps']={ZB:{'gw':80,'gh':50,'rooms':[{'s':'old1','r':RB[0],'x':2,'y':2,'w':20,'h':10,'wl':{'L':'f','T':'2'}}],'doors':[{'o':'h','x':10,'y':12}],'floor':'','ceil':''}}
SAMPLE="""const _s=async()=>({text:''});_s.json=async(p,o)=>{window.__SAMPLE={tier:o&&o.modelTier,images:(o&&o.images||[]).length,mentionsL:/L-shaped/.test(p)};return {rooms:[
 {name:'Unit 310',points:[[2,2],[10,2],[10,20],[30,20],[30,28],[2,28]],curves:[]},
 {name:'Unit 309',points:[[10,2],[30,2],[30,20],[10,20]],curves:[]},
 {name:'',points:[[30,2],[38,2],[38,10],[30,10]],curves:[]},
 {name:'Unit 308',points:[[30,10],[50,10],[50,28],[30,28]],curves:[{edge:1,bulge:3}]}],
 doors:[{x:10,y:12,a:90},{x:30,y:6,a:90}]}};
const _u=window.claude.use;window.claude.use=async n=>n==='sample'?_s:_u(n);"""
async def route(r):
  u=r.request.url
  if u.endswith('.png'): await r.fulfill(body=png,content_type='image/png')
  elif u.startswith('http://t/'): await r.fulfill(body=html,content_type='text/html')
  else: await r.abort()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1280,'height':1000});await pg.route('**/*',route)
    await pg.add_init_script(f"window.__DATA={json.dumps(d)};window.__ROLE='mgr';window.print=()=>{{window.__pr=(window.__pr||0)+1}};localStorage.clear();"+mock+SAMPLE)
    await pg.goto(f'http://t/#p-{PID}');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-t=map]').click()");await pg.wait_for_timeout(300)
    await pg.set_input_files('#mapPhoto',files=[{'name':'plan.png','mimeType':'image/png','buffer':png}]);await pg.wait_for_timeout(1200)
    print('sample:',await pg.evaluate('window.__SAMPLE'))
    labels=lambda: pg.evaluate("[...document.querySelectorAll('#mapWrap svg text')].map(t=>t.textContent).filter(t=>t&&t!=='+')")
    print('labels:',await labels())
    last=lambda: pg.evaluate("(()=>{const w=window.__W.filter(x=>x[1].includes('/maps/')).slice(-1)[0];return w?w[2]:null})()")
    m=await last();print('saved rooms:',[(r['label'],len(r['p'])//2,r['cv']) for r in m['rooms']],'doors',m['doors'])
    async def M():
      return await pg.evaluate("(()=>{const s=document.querySelector('#mapWrap svg');const r=s.getBoundingClientRect();return [r.x,r.y,r.width,r.height,...s.getAttribute('viewBox').split(' ').map(Number)]})()")
    async def at(gx,gy):
      v=await M();return v[0]+(gx*10-v[4])/v[6]*v[2], v[1]+(gy*10-v[5])/v[7]*v[3]
    async def click(gx,gy): x,y=await at(gx,gy);await pg.mouse.click(x,y);await pg.wait_for_timeout(150)
    async def drag(pts):
      x,y=await at(*pts[0]);await pg.mouse.move(x,y);await pg.mouse.down()
      for q in pts[1:]:
        x,y=await at(*q);await pg.mouse.move(x,y,steps=6)
      await pg.mouse.up();await pg.wait_for_timeout(250)
    # done editing -> labels incl. "part of Unit 309"
    await pg.click('#mapMode');await pg.wait_for_timeout(200)
    print('labels after:',await labels())
    # paint the L-shaped room: its long bottom leg
    await pg.click('[data-mt=floor]')
    await drag([(4,22),(28,22),(28,26),(4,26),(4,22)])
    tab=lambda: pg.evaluate("[...document.querySelectorAll('.mside .mtab tbody tr')].map(t=>t.innerText.replace(/\\t/g,' | '))")
    print('after paint:',(await tab())[:3])
    # walls: full whole left wall of 310 (edge 5: [2,28]->[2,2]); then 2' partial along bottom (edge 4: [30,28]->[2,28]) half
    await pg.click('[data-mt=walls]');await pg.click('[data-mwh=f]');await click(2.3,15)
    await pg.click('[data-mwh="2"]');await drag([(29,27.7),(16,27.7)])
    print('walls:',(await tab())[:1],'|',await pg.evaluate("document.querySelector('.mside .panel').innerText.split('Walls:')[1]?.trim().slice(0,120)"))
    await pg.screenshot(path='test/map2_zone.png')
    # edit: select 310, add corner via +, drag corner, delete corner
    await pg.click('#mapMode');await pg.wait_for_timeout(200);await pg.click('[data-me=select]')
    await click(5,10)
    n0=await pg.evaluate("document.querySelectorAll('#mapWrap [data-v]').length");print('corners shown:',n0)
    mid=await pg.evaluate("(()=>{const c=document.querySelector('#mapWrap [data-mid=\"0\"]').getBoundingClientRect();return[c.x+c.width/2,c.y+c.height/2]})()")
    await pg.mouse.move(*mid);await pg.mouse.down();await pg.mouse.move(mid[0],mid[1]-25,steps=4);await pg.mouse.up();await pg.wait_for_timeout(250)
    print('corners after add:',await pg.evaluate("document.querySelectorAll('#mapWrap [data-v]').length"))
    await pg.click('#mapDelV');await pg.wait_for_timeout(200)
    print('corners after delete:',await pg.evaluate("document.querySelectorAll('#mapWrap [data-v]').length"))
    # any-shape tool: draw a 5-corner room at bottom area
    await pg.click('[data-me=shape]')
    for q in [(55,30),(70,30),(70,40),(62,46),(55,40)]: await click(*q)
    await click(55,30)
    print('rooms now:',len((await last())['rooms']),'pts of new:',len((await last())['rooms'][-1]['p'])//2)
    # room break: split Unit 308 (x30-50, y10-28) vertically at x=40
    await pg.click('[data-me=split]');await drag([(40,10.2),(40,27.8)])
    rs=(await last())['rooms'];print('after split rooms:',len(rs),[len(r['p'])//2 for r in rs])
    # curve: bend top wall of new room
    await pg.click('[data-me=curve]');await drag([(62,30.2),(62,27)])
    print('curves:',[r['cv'] for r in (await last())['rooms'] if r['cv']])
    # doorway on angled wall of the 5-corner shape
    await pg.click('[data-me=door]');await click(66,43)
    print('door angle:',(await last())['doors'][-1])
    await pg.screenshot(path='test/map2_edit.png')
    await pg.click('#mapMode');await pg.wait_for_timeout(200)
    await pg.screenshot(path='test/map2_done.png')
    # one room view of 310
    await pg.click('[data-mv=room]');await click(5,10);await pg.wait_for_timeout(200)
    await pg.screenshot(path='test/map2_room.png')
    # room dialog for Unit 309 (includes closet via door)
    await pg.evaluate("document.querySelector('[data-t=board]').click()");await pg.wait_for_timeout(200)
    await pg.evaluate("[...document.querySelectorAll('#bTable a,#bTable button.lnk')].find(a=>a.textContent.trim()==='Unit 310').click()");await pg.wait_for_timeout(400)
    print('room 310 dialog:',await pg.evaluate("document.querySelector('#rdMap')?.innerText.replace(/\\n/g,' ')"))
    await pg.keyboard.press('Escape')
    # Zone B old format
    await pg.evaluate("document.querySelector('[data-t=map]').click()");await pg.wait_for_timeout(200)
    await pg.click(f'[data-mz="{ZB}"]');await pg.wait_for_timeout(300)
    print('zone B table:',(await tab())[:1])
    # print room
    await pg.click(f'[data-mz="{ZA}"]');await pg.wait_for_timeout(300);await click(5,10)
    await pg.click('#mapPrint');await pg.wait_for_timeout(200);await pg.check('[name=mpr][value=room]');await pg.click('#dlgForm button[value=save]');await pg.wait_for_timeout(400)
    print('print room:',await pg.evaluate("document.querySelector('#printArea').innerText.replace(/\\n/g,' ').slice(0,220)"))
    await pg.evaluate("document.querySelector('[data-t=stake]').click()");await pg.wait_for_timeout(300)
    print('stake map svg:',await pg.evaluate("!!document.querySelector('#skBody [data-sec=map] svg path')"))
    print('ERR',await pg.evaluate('__ERR'));await b.close()
asyncio.run(main())
