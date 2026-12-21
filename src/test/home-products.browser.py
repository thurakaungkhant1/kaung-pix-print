import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
D=Path(__file__).parent
expect.set_options(timeout=20000)
async def check(b,w,h):
 ctx=await b.new_context(viewport={'width':w,'height':h})
 async def flags(r):
  values=[{'key':'kgameshop_game_list','enabled':True},{'key':'kgameshop_merge_manual','enabled':False}]
  if 'key=eq.' in r.request.url: await r.fulfill(json={'enabled':True})
  else: await r.fulfill(json=values)
 await ctx.route('**/rest/v1/feature_flags?**',flags)
 await ctx.route('https://study.kaungcomputer.com/api/kgameshop/games',lambda r:r.fulfill(json={'ok':True,'games':[{'game':'k-Telegram','name':'Telegram'},{'game':'k-bigo','name':'BIGO LIVE Diamond'},{'game':'k-mlbb-global','name':'Mobile Legends'}]}))
 await ctx.route('**/rest/v1/mobile_operators?**',lambda r:r.fulfill(json=[{'name':'Mytel','logo_url':None},{'name':'U9','logo_url':None},{'name':'ATOM','logo_url':None}]))
 await ctx.route('**/rest/v1/digital_categories?**',lambda r:r.fulfill(json=[{'id':'1','name':'Gift Cards','icon':'🎁','is_active':True}]))
 await ctx.route('**/rest/v1/products?**',lambda r:r.fulfill(json=[{'id':1,'name':'Mytel 1000','price':1000,'category':'Phone Top-up','status':'available'},{'id':2,'name':'U9 1000','price':1000,'category':'Phone Top-up','status':'available'},{'id':3,'name':'ATOM 1000','price':1000,'category':'Phone Top-up','status':'available'}]))
 await ctx.route('**/functions/v1/kgameshop-order?**',lambda r:r.fulfill(json={'fields':[{'key':'player_id','label':'Telegram username'}]}))
 await ctx.route('https://study.kaungcomputer.com/api/kgameshop/products?**',lambda r:r.fulfill(json={'products':[]}))
 page=await ctx.new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 try:
  await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
  await page.get_by_role('dialog',name='Telegram Group ကို Join လုပ်ထားပါ',exact=True).get_by_role('button',name='Close',exact=True).click()
  region=page.get_by_role('region',name='Featured products',exact=True).filter(visible=True)
  await expect(region.get_by_role('link',name='Telegram Top up',exact=True)).to_be_visible()
  await expect(region.get_by_role('link',name='BIGO LIVE Diamond Top up',exact=True)).to_be_visible()
  await expect(region.get_by_role('link',name='MLBB Events',exact=True)).to_have_attribute('href','/mlbb-events')
  await page.screenshot(path=D/f'home-{w}.png',animations='disabled')
  if w<1000:
   box=await region.bounding_box(); assert box['y']+box['height']<650,box
  for op in ['Mytel','U9','ATOM']:
   await region.get_by_role('link',name=op,exact=True).click()
   await expect(page.get_by_role('tab',name='Mobile',exact=True)).to_have_attribute('data-state','active')
   await expect(page.get_by_role('heading',name='Choose your operator',exact=True)).to_be_visible()
   await expect(page.get_by_role('button',name='Show all',exact=True)).to_be_visible()
   await page.get_by_role('link',name='Home',exact=True).filter(visible=True).click()
   await expect(region.get_by_role('link',name=op,exact=True)).to_be_visible()
  await region.get_by_role('link',name='Telegram Top up',exact=True).click()
  await expect(page).to_have_url('http://localhost:8080/game?view=shop&g=k-Telegram')
  await expect(page.get_by_role('heading',name='Select Stars and Premium',exact=True)).to_be_visible()
  await page.get_by_role('link',name='Home',exact=True).filter(visible=True).click()
  await region.get_by_role('link',name='BIGO LIVE Diamond Top up',exact=True).click()
  await expect(page).to_have_url('http://localhost:8080/game?view=shop&g=k-bigo')
  await page.get_by_role('link',name='Shop',exact=True).filter(visible=True).click()
  await page.get_by_role('tab',name='Digital',exact=True).click()
  await expect(page.get_by_role('heading',name='Digital Products',exact=True)).to_be_visible()
  await expect(page.get_by_role('button',name='Telegram Tap to browse')).to_have_count(0)
  await expect(page.get_by_role('button',name='BIGO LIVE Diamond Tap to browse')).to_have_count(0)
  await page.get_by_role('link',name='Home',exact=True).filter(visible=True).click()
  await region.get_by_role('link',name='MLBB Events',exact=True).click()
  await expect(page).to_have_url('http://localhost:8080/mlbb-events')
  assert not errors,errors
  print(w,'passed: compact Home; mobile shortcuts; original VPS details; no VPS cards in Shop; Events link')
 except Exception:
  print(await page.locator('body').aria_snapshot());await page.screenshot(path=D/'failure.png');raise
 finally:await ctx.close()
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  await check(b,393,852);await check(b,1280,1800);await b.close()
asyncio.run(main())
