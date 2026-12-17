"""Browser regression: run after creating an approved temporary auth-session.
Mocks event data and admin role recognition only; no purchases or event saves.
Run: python3 src/test/mlbb-popup.browser.py
"""
import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
Path('/tmp/browser/event-popup').mkdir(parents=True, exist_ok=True)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser, viewport={'width':1280,'height':1800})
  now=datetime.now(timezone.utc)
  event={'id':'00000000-0000-4000-8000-000000000001','title':'Popup regression check','description':'Test-only event response','category':'diamond','verification':'tentative','review_status':'approved','show_topup':True,'popup_enabled':True,'popup_starts_at':(now-timedelta(hours=1)).isoformat(),'popup_ends_at':(now+timedelta(days=1)).isoformat(),'starts_at':now.isoformat(),'ends_at':(now+timedelta(days=1)).isoformat(),'origin':'manual','image_permitted':False,'created_at':now.isoformat(),'updated_at':now.isoformat()}
  await context.route('**/rest/v1/mlbb_events?*',lambda route:route.fulfill(json=[event]))
  await context.route('**/rest/v1/mlbb_event_sync_runs?*',lambda route:route.fulfill(json=[]))
  await context.route('**/rest/v1/rpc/has_role',lambda route:route.fulfill(json=True))
  await context.route('https://study.kaungcomputer.com/api/kgameshop/games',lambda route:route.fulfill(json={'ok':True,'games':[]}))
  page=await context.new_page()
  page.on('pageerror',lambda e:print('PAGEERROR:',e))
  try:
   for width,height in [(1280,1800),(390,844)]:
    await page.set_viewport_size({'width':width,'height':height})
    await page.goto('http://localhost:8080/about',wait_until='domcontentloaded')
    await page.evaluate("sessionStorage.removeItem('mlbb-popup-dismissed')")
    await page.reload(wait_until='domcontentloaded')
    dialog=page.get_by_role('dialog',name='Popup regression check',exact=True)
    await expect(dialog).to_be_visible()
    await dialog.get_by_role('button',name='Top Up Diamonds',exact=True).click()
    await expect(page).to_have_url('http://localhost:8080/game?g=mobile-legends')
    await expect(dialog).to_have_count(0)
    await expect(page.get_by_role('dialog')).to_have_count(0)
    await page.screenshot(path=f'/tmp/browser/event-popup/customer-{width}.png')
    print('PASS customer',width,'top-up route opens without popup')
    await page.goto('http://localhost:8080/admin/mlbb-events',wait_until='domcontentloaded')
    await page.get_by_role('button',name='Add',exact=True).click()
    form=page.get_by_role('dialog',name='Add event',exact=True)
    # Existing form labels are not bound to inputs; first textbox is the name.
    await form.get_by_role('textbox').first.fill('Unsaved popup draft')
    await form.get_by_role('button',name='Preview popup',exact=True).click()
    preview=page.get_by_role('dialog',name='Unsaved popup draft',exact=True)
    await expect(preview).to_be_visible()
    await expect(preview.get_by_role('button',name='Top Up Diamonds',exact=True)).to_be_disabled()
    await page.screenshot(path=f'/tmp/browser/event-popup/preview-{width}.png')
    await preview.get_by_role('button',name='Close',exact=True).click()
    await expect(form).to_be_visible()
    await expect(form.get_by_role('textbox').first).to_have_value('Unsaved popup draft')
    await expect(page).to_have_url('http://localhost:8080/admin/mlbb-events')
    await form.get_by_role('button',name='Cancel',exact=True).click()
    print('PASS admin',width,'preview does not navigate; unsaved draft retained')
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/event-popup/failure.png')
   raise
  await browser.close()
asyncio.run(main())
