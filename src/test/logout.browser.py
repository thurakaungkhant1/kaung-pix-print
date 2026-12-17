import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=20000)
B='http://localhost:8080'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for width,height in [(393,852),(1280,1800)]:
   ctx=await signed_in_context(browser,viewport={'width':width,'height':height})
   page=await ctx.new_page()
   page.on('pageerror',lambda e: print('PAGEERROR:',e))
   try:
    await page.goto(B+'/account',wait_until='domcontentloaded')
    await expect(page.get_by_role('tab',name='Security',exact=True)).to_be_visible()
    await expect(page).to_have_url(B+'/account')
    await page.get_by_role('tab',name='Security',exact=True).click()
    async with page.expect_response(lambda r: '/auth/v1/logout' in r.url) as response:
     await page.get_by_role('button',name='Logout',exact=True).click()
    print('logout response:', (await response.value).status)
    await page.wait_for_function("!Object.keys(localStorage).some(k => k.startsWith('sb-') && k.endsWith('-auth-token') && localStorage.getItem(k))")
    await expect(page).to_have_url(B+'/')
    await expect(page.get_by_role('heading',name='Welcome Back',exact=True)).to_have_count(0)
    await page.screenshot(path=f'/tmp/browser/logout/home-{width}.png')
    print(f'ok {width}: Logout opens public Home, not Login')
    await page.reload(wait_until='domcontentloaded')
    await expect(page).to_have_url(B+'/')
    await expect(page.get_by_text('Game Shop',exact=True).filter(visible=True).first).to_be_visible() if width<1024 else await expect(page.get_by_role('link',name='Login',exact=True).filter(visible=True).first).to_be_visible()
    print(f'ok {width}: guest Home remains available after reload')
    await page.goto(B+'/account',wait_until='domcontentloaded')
    await expect(page.get_by_role('heading',name='Welcome Back',exact=True)).to_be_visible()
    await expect(page).to_have_url(B+'/auth/login?redirectTo=%2Faccount')
    print(f'ok {width}: Account still requires sign-in after Logout')
   except Exception:
    print('FAILED',page.url); print(await page.locator('body').aria_snapshot()); raise
   finally: await ctx.close()
  await browser.close()
asyncio.run(main())
