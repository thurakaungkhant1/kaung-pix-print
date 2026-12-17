"""Home: the extra Mobile Legends tiles under the MLBB Events block are gone (phone + desktop)."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path(__file__).parent / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)

async def run(browser, name, viewport, first_row):
    page = await (await browser.new_context(viewport=viewport)).new_page()
    page.on("pageerror", lambda e: print(f"[{name}] PAGEERROR:", e))
    try:
        await page.goto("http://localhost:8080/", wait_until="domcontentloaded")
        events = page.get_by_role("region", name="MLBB Events").filter(visible=True)
        await expect(events).to_be_visible()
        tiles = page.get_by_role("img", name="Mobile Legends").filter(visible=True)
        await expect(tiles).to_have_count(first_row)
        await page.screenshot(path=SHOTS / f"{name}-home.png")
        print(f"[{name}] ok: only the first game row ({first_row} tiles) remains; nothing extra under MLBB Events")
    except Exception:
        print(await page.locator("body").aria_snapshot())
        raise

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        await run(b, "phone", {"width": 393, "height": 1200}, 3)
        await run(b, "desktop", {"width": 1280, "height": 1800}, 6)
        await b.close()

asyncio.run(main())
