"""Browser regression for guest browsing + sign-in before checkout.
Needs an approved temporary auth-session for the signed-in half. Places no order:
the order service is stubbed and any purchase call fails the run.
Run: python3 src/test/guest-checkout.browser.py
"""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=20000)
OUT = Path('/tmp/browser/guest'); OUT.mkdir(parents=True, exist_ok=True)
B = 'http://localhost:8080'
purchases = []

def watch(page):
    page.on('pageerror', lambda e: print('PAGEERROR:', e))
    def on_req(r):
        if r.method == 'POST' and ('/functions/v1/kgameshop-order' in r.url or 'rpc/purchase_' in r.url):
            purchases.append(r.url)
    page.on('request', on_req)

async def guest(browser, w, h):
    ctx = await browser.new_context(viewport={'width': w, 'height': h})
    page = await ctx.new_page(); watch(page)
    try:
        await page.goto(B + '/', wait_until='domcontentloaded')
        await expect(page.get_by_text('Game Shop').filter(visible=True).first).to_be_visible() if w < 1024 else await expect(page.get_by_role('link', name='Login', exact=True).first).to_be_visible()
        await expect(page).to_have_url(B + '/')
        print(f'ok {w}: home opens without sign-in')

        await page.goto(B + '/game?view=shop', wait_until='domcontentloaded')
        await expect(page.get_by_text('Telegram').filter(visible=True).first).to_be_visible()
        print(f'ok {w}: shop digital products visible to guest')

        await page.goto(B + '/game?g=mobile-legends', wait_until='domcontentloaded')
        pkg = page.get_by_role('button', name='86 Diamonds').filter(visible=True).first
        await expect(pkg).to_be_visible()
        await page.get_by_role('textbox', name='User ID').filter(visible=True).first.fill('12345678')
        await page.get_by_role('textbox', name='Zone ID').filter(visible=True).first.fill('1234')
        await pkg.click()
        await expect(page).to_have_url(B + '/auth/login?redirectTo=%2Fgame%3Fg%3Dmobile-legends')
        await expect(page.get_by_role('heading', name='Welcome Back')).to_be_visible()
        assert purchases == [], purchases
        saved = await page.evaluate("sessionStorage.getItem('kaung_pending_checkout')")
        assert saved and '12345678' in saved and '86 Diamonds' in saved
        print(f'ok {w}: guest buy shows sign-in, selection saved, no order request sent')
        await page.get_by_role('button', name='Create an account').click()
        await expect(page).to_have_url(B + '/auth/signup?redirectTo=%2Fgame%3Fg%3Dmobile-legends')
        print(f'ok {w}: sign-up keeps the return path')

        await page.goto(B + '/product/157', wait_until='domcontentloaded')
        buy = page.get_by_role('button', name='Buy Now').filter(visible=True).first
        await expect(buy).to_be_visible()
        await buy.click()
        await expect(page).to_have_url(B + '/auth/login?redirectTo=%2Fproduct%2F157')
        print(f'ok {w}: product page open to guest, buy asks for sign-in')

        for path in ['/account', '/orders', '/wallet-history', '/top-up', '/transaction-history']:
            await page.goto(B + path, wait_until='domcontentloaded')
            await expect(page).to_have_url(B + '/auth/login?redirectTo=' + path.replace('/', '%2F'))
        print(f'ok {w}: account, orders, wallet pages ask guest to sign in')
        await page.goto(B + '/admin', wait_until='domcontentloaded')
        await expect(page).to_have_url(B + '/')
        await expect(page.get_by_text('Admin Dashboard')).to_have_count(0)
        print(f'ok {w}: guest cannot open admin')
        return saved
    except Exception:
        print(page.url); print((await page.locator('body').aria_snapshot())[:3000])
        await page.screenshot(path=str(OUT / 'failure.png')); raise
    finally:
        await ctx.close()

async def member(browser, w, h, saved):
    ctx = await signed_in_context(browser, viewport={'width': w, 'height': h})
    async def order_fn(route):
        body = route.request.post_data_json or {}
        if body.get('action') == 'check_player':
            await route.fulfill(json={'ok': True, 'username': 'TestPlayer', 'can_pay': True})
        else:
            await route.abort()
    await ctx.route('**/functions/v1/kgameshop-order', lambda r: order_fn(r) if r.request.method == 'POST' else r.continue_())
    page = await ctx.new_page()
    page.on('pageerror', lambda e: print('PAGEERROR:', e))
    bought = []
    page.on('request', lambda r: r.method == 'POST' and ('rpc/purchase_' in r.url or ('kgameshop-order' in r.url and (r.post_data_json or {}).get('action') != 'check_player')) and bought.append(r.url))
    try:
        await page.goto(B + '/about', wait_until='domcontentloaded')
        await page.evaluate("v => sessionStorage.setItem('kaung_pending_checkout', v)", saved)
        await page.goto(B + '/game?g=mobile-legends', wait_until='domcontentloaded')
        dlg = page.get_by_role('dialog').filter(has_text='Quick Buy')
        await expect(dlg).to_be_visible()
        await expect(dlg.get_by_text('86 Diamonds').first).to_be_visible()
        await expect(page.get_by_role('textbox', name='User ID').filter(visible=True).first).to_have_value('12345678')
        await expect(page.get_by_role('textbox', name='Zone ID').filter(visible=True).first).to_have_value('1234')
        await expect(dlg.get_by_role('button', name='Confirm Purchase')).to_be_visible()
        await expect(page.get_by_text('TestPlayer').filter(visible=True).first).to_be_visible()
        assert bought == [], bought
        assert await page.evaluate("sessionStorage.getItem('kaung_pending_checkout')") is None
        await page.screenshot(path=str(OUT / f'restored-{w}.png'))
        print(f'ok {w}: after sign-in the order review reopens with package + IDs, nothing ordered')
        await page.goto(B + '/admin', wait_until='domcontentloaded')
        await expect(page).to_have_url(B + '/')
        print(f'ok {w}: ordinary customer cannot open admin')
    except Exception:
        print(page.url); print((await page.locator('body').aria_snapshot())[:3000])
        await page.screenshot(path=str(OUT / 'failure.png')); raise
    finally:
        await ctx.close()

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        for w, h in [(390, 844), (1280, 1800)]:
            saved = await guest(browser, w, h)
            await member(browser, w, h, saved)
        await browser.close()
asyncio.run(main())
