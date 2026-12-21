"""Invitation shows per fresh opening, not per navigation; links use the owner's group."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path(__file__).parent / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
TITLE = "Telegram Group ကို Join လုပ်ထားပါ"
URL = "https://t.me/kaungdigitalstoreuser"
expect.set_options(timeout=15_000)

async def check(browser, name, viewport):
    context = await browser.new_context(viewport=viewport)
    # Check external navigation without relying on Telegram being available.
    await context.route("https://t.me/**", lambda route: route.fulfill(status=200, body="Telegram destination"))
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: message.type == "error" and print("CONSOLE:", message.text))
    dialog = page.get_by_role("dialog", name=TITLE, exact=True)
    try:
        await page.goto("http://localhost:8080/", wait_until="domcontentloaded")
        await expect(dialog).to_be_visible()
        await expect(dialog.get_by_role("link", name="Join Telegram Group", exact=True)).to_have_attribute("href", URL)
        await page.screenshot(path=SHOTS / f"{name}-invitation.png", animations="disabled")
        await dialog.get_by_role("button", name="Close", exact=True).click()
        await expect(dialog).to_have_count(0)
        header = page.get_by_role("link", name="Join our Telegram group", exact=True).filter(visible=True)
        await expect(header).to_have_attribute("href", URL)
        await page.get_by_role("link", name="Shop", exact=True).filter(visible=True).click()
        await expect(page).to_have_url("http://localhost:8080/game?view=shop")
        await expect(dialog).to_have_count(0)
        await page.get_by_role("link", name="Home", exact=True).filter(visible=True).click()
        await expect(header).to_be_visible()
        await expect(dialog).to_have_count(0)
        print(name, "ok: X closes; navigation back to Home stays dismissed")

        await page.reload(wait_until="domcontentloaded")
        await expect(dialog).to_be_visible()
        async with context.expect_page() as popup_info:
            await dialog.get_by_role("link", name="Join Telegram Group", exact=True).click()
        popup = await popup_info.value
        await expect(popup).to_have_url(URL)
        await popup.close()
        await expect(dialog).to_have_count(0)
        await expect(header).to_be_visible()
        print(name, "ok: fresh load shows; Join opens correct group and dismisses")

        async with context.expect_page() as header_popup_info:
            await header.click()
        header_popup = await header_popup_info.value
        await expect(header_popup).to_have_url(URL)
        await header_popup.close()
        await expect(dialog).to_have_count(0)
        await page.reload(wait_until="domcontentloaded")
        await expect(dialog).to_be_visible()
        await page.keyboard.press("Escape")
        await expect(dialog).to_have_count(0)
        assert not errors, errors
        print(name, "ok: header opens correct group; next fresh opening shows again")
    except Exception:
        print("FAILED:", page.url)
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=SHOTS / f"{name}-failure.png")
        raise
    finally:
        await context.close()

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        await check(browser, "phone", {"width": 393, "height": 852})
        await check(browser, "desktop", {"width": 1280, "height": 1800})
        await browser.close()

asyncio.run(main())