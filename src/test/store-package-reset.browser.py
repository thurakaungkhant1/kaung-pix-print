"""Admin reset regression with replayed writes only; requires a temporary admin auth session. No paid orders or production price changes."""
import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
D=Path("/tmp/browser/store-reset"); D.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20000)
async def run(b,w,h):
 ctx=await signed_in_context(b,viewport={'width':w,'height':h})
 rows=[{'id':990001,'name':'Custom 86 Diamonds','price':9999,'cost_price':4500,'points_value':5,'kgameshop_product_id':'test86','kgameshop_game':'mobile-legends','kgameshop_region':None}]
 rate=4500; writes=[]
 async def products(r):
  if r.request.method=='PATCH':
   p=r.request.post_data_json;writes.append(p);rows[0].update(p)
   await r.fulfill(json={'id':990001} if 'application/vnd.pgrst.object' in r.request.headers.get('accept','') else [rows[0]])
  elif r.request.method in ['DELETE','POST']: raise AssertionError('Product identity must be retained')
  else: await r.fulfill(json=rows)
 async def settings(r):
  nonlocal rate
  if r.request.method=='PATCH':rate=int(r.request.post_data_json['setting_value']);await r.fulfill(status=204)
  else:await r.fulfill(json={'setting_value':str(rate)} if 'application/vnd.pgrst.object' in r.request.headers.get('accept','') else [{'setting_value':str(rate)}])
 async def fn(r):
  if r.request.method=='GET':await r.fulfill(json={'fields':[{'key':'player_id','label':'Player ID'}]})
  else:
   assert r.request.post_data_json.get('action')=='balance','No purchases permitted'
   await r.fulfill(json={'balance':10,'currency':'USD','checked_at':'2026-12-17T09:00:00Z'})
 await ctx.route('**/rest/v1/products?**',products)
 await ctx.route('**/rest/v1/ad_settings?**',settings)
 await ctx.route('**/functions/v1/kgameshop-order**',fn)
 await ctx.route('https://study.kaungcomputer.com/api/kgameshop/games',lambda r:r.fulfill(body=(D/'games.json').read_text(),content_type='application/json'))
 async def vps(r):
  if 'k-Telegram' in r.request.url:await r.fulfill(body=(D/'telegram.json').read_text(),content_type='application/json')
  else:await r.fulfill(json={'products':[{'product_id':'test86','name':'86 Diamonds','price_usd':1.25}]})
 await ctx.route('https://study.kaungcomputer.com/api/kgameshop/products?**',vps)
 page=await ctx.new_page();page.on('pageerror',lambda e:print('PAGEERROR',e));page.on('dialog',lambda d:d.accept())
 try:
  await page.goto('http://localhost:8080/admin/kgameshop?g=mobile-legends',wait_until='domcontentloaded')
  await expect(page.get_by_role('button',name='Edit Custom 86 Diamonds',exact=True)).to_be_visible()
  await page.get_by_role('button',name='Edit Custom 86 Diamonds',exact=True).click()
  await expect(page.get_by_label('Selling price (MMK)',exact=True)).to_have_value('9999')
  await page.get_by_label('1 USD equals',exact=True).fill('5000')
  await page.get_by_role('button',name='Save Rate',exact=True).click()
  await expect(page.get_by_text('MMK rate saved',exact=True)).to_be_visible()
  await expect(page.get_by_label('Selling price (MMK)',exact=True)).to_have_value('9999')
  await page.get_by_role('button',name='Remove manual price for Custom 86 Diamonds',exact=True).click()
  await expect(page.get_by_text('No manual prices. All VPS packages use the MMK rate.',exact=True)).to_be_visible()
  assert writes[0]=={'kgameshop_region':'auto','price':6250,'cost_price':6250,'name':'86 Diamonds'},writes
  assert rows[0]['id']==990001 and rows[0]['points_value']==5
  await page.get_by_role('button',name='86 Diamonds $1.25 6,250 MMK',exact=True).click()
  await page.get_by_role('button',name='Add package to shop',exact=True).click()
  await expect(page.get_by_role('button',name='Edit 86 Diamonds',exact=True)).to_be_visible()
  assert len(writes)==2 and writes[1]['kgameshop_region'] is None
  print(f'{w}: admin manual price preserved on rate edit; reset uses saved rate; re-save updates same product (replayed writes only)')
  await page.goto('http://localhost:8080/game?g=k-Telegram',wait_until='domcontentloaded')
  await expect(page.get_by_role('heading',name='Select Stars and Premium',exact=True)).to_be_visible()
  await expect(page.get_by_role('textbox',name='Telegram username',exact=True)).to_be_visible()
  await expect(page.get_by_text('Check your Telegram username carefully before confirming your purchase.',exact=True)).to_be_visible()
  await expect(page.get_by_role('textbox',name='Player ID',exact=True)).to_have_count(0)
  await page.screenshot(path=str(D/f'telegram-{w}.png'))
  print(f'{w}: Telegram username, reminder and Stars/Premium heading verified; no order submitted')
 except Exception:
  print(page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(D/'failure.png'));raise
 finally:await ctx.close()
async def main():
 import subprocess
 for name,path in [("games","games"),("telegram","products?game=k-Telegram")]:
  subprocess.run(["curl", "-fsS", "https://study.kaungcomputer.com/api/kgameshop/"+path, "-o", str(D/f"{name}.json")], check=True)
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  await run(b,1280,1800);await run(b,393,852);await b.close()
asyncio.run(main())
