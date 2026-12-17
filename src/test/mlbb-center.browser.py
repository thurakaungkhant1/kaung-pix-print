"""MLBB Events Center: guest view on phone and desktop, using the saved data in the backend (no stubs)."""
import asyncio, re
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path(__file__).parent / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
BASE = "http://localhost:8080"

async def run(browser, name, viewport):
    context = await browser.new_context(viewport=viewport)
    page = await context.new_page()
    page.on("pageerror", lambda e: print(f"[{name}] PAGEERROR:", e))
    page.on("console", lambda m: m.type == "error" and print(f"[{name}] CONSOLE ERROR:", m.text))
    phone = name == "phone"
    async def tab(label):
        if phone:
            await page.get_by_role("tab", name=label).click()
    try:
        await page.goto(f"{BASE}/mlbb-events", wait_until="domcontentloaded")
        hero = page.get_by_role("region", name="Featured event")
        await expect(hero.get_by_role("heading", name="MLBB Events Center")).to_be_visible()
        await expect(hero.get_by_text("StarLight skin: Frostblade Duelist (Suyou)")).to_be_visible()
        await expect(hero.get_by_text("1 Dec 2026 – 31 Dec 2026")).to_be_visible()
        await expect(hero.get_by_text(re.compile(r"Ends (in \d+ days|today|tomorrow)"))).to_be_visible()
        await hero.screenshot(path=SHOTS / f"{name}-1-hero.png")
        if phone:
            first_screen = await page.evaluate("document.documentElement.scrollHeight")
            await page.screenshot(path=SHOTS / "phone-0-first-screen.png")
            assert first_screen <= 852 * 1.6, f"Starlight tab is still a long scroll: {first_screen}px"
        print(f"[{name}] 1 ok: hero shows the real Starlight event with dates and day countdown")

        await hero.get_by_role("button", name="View Details").click()
        dialog = page.get_by_role("dialog")
        await expect(dialog.get_by_text("Frostblade Duelist", exact=True)).to_be_visible()
        await expect(dialog.get_by_text("Community data", exact=True)).to_be_visible()
        assert "event=dex-" in page.url
        await dialog.screenshot(path=SHOTS / f"{name}-2-event-dialog.png")
        await dialog.get_by_role("button", name="Close").click()
        await expect(dialog).to_be_hidden()
        print(f"[{name}] 2 ok: event details open and close")

        star = page.get_by_role("region", name="Monthly Starlight")
        if phone:  # the banner already shows this month's Starlight, so the card is not repeated
            await expect(star.get_by_role("heading", name="Frostblade Duelist")).to_be_hidden()
        else:
            await expect(star.get_by_role("heading", name="Frostblade Duelist")).to_be_visible()
            await expect(star.get_by_text("Starlight · December 2026")).to_be_visible()
        await expect(star.get_by_role("button", name=re.compile("Kitsune's Shadow"))).to_be_visible()
        await star.screenshot(path=SHOTS / f"{name}-3-starlight.png")
        print(f"[{name}] 3 ok: Starlight showcase with previous Starlight skins")

        await tab("Events")
        ev = page.get_by_role("region", name="Upcoming Events")
        # Starlight lives in its own section; the data source lists no other event yet, so nothing is invented here.
        await expect(ev.get_by_text("No events announced yet")).to_be_visible()
        await expect(ev.get_by_role("listitem")).to_have_count(0)
        await expect(ev.get_by_role("group", name="Event status")).to_have_count(0)
        await ev.screenshot(path=SHOTS / f"{name}-4-events.png")
        print(f"[{name}] 4 ok: events list shows a clean empty state instead of a repeated Starlight card")

        await tab("Skins")
        sk = page.get_by_role("region", name="Latest Skins")
        await expect(sk.get_by_text("Showing 8 of 100 skins")).to_be_visible()
        await sk.get_by_role("button", name="Show more skins").click()
        await expect(sk.get_by_text("Showing 16 of 100 skins")).to_be_visible()
        await sk.get_by_role("button", name="Supreme", exact=True).click()
        await expect(sk.get_by_text("Showing 1 of 1 skins")).to_be_visible()
        await sk.get_by_role("button", name="All rarities").click()
        await sk.get_by_label("Sort").select_option("oldest")
        await expect(sk.get_by_role("listitem").first).to_contain_text("2025")
        await sk.get_by_label("Sort").select_option("newest")
        await expect(sk.get_by_role("listitem").first).to_contain_text("The Purifier")
        await sk.screenshot(path=SHOTS / f"{name}-5-skins.png")
        await sk.get_by_role("listitem").first.get_by_role("button").click()
        await expect(dialog.get_by_role("heading", name="The Purifier")).to_be_visible()
        await expect(dialog.get_by_text("Exquisite")).to_be_visible()
        await expect(dialog.get_by_text("November 2026")).to_be_visible()
        await dialog.screenshot(path=SHOTS / f"{name}-6-skin-dialog.png")
        await dialog.get_by_role("button", name="Close").click()
        await expect(dialog).to_be_hidden()
        print(f"[{name}] 5 ok: skins grid, rarity filter, sort, show more and skin details")

        await tab("Calendar")
        cal = page.get_by_role("region", name="Event Calendar")
        await expect(cal.get_by_text("December 2026", exact=True)).to_be_visible()
        await cal.get_by_role("button", name=re.compile(r"^17 December 2026, 1 item")).click()
        await expect(cal.get_by_text("17 December 2026", exact=True)).to_be_visible()
        await expect(cal.get_by_role("button", name=re.compile("StarLight skin: Frostblade Duelist"))).to_be_visible()
        await cal.screenshot(path=SHOTS / f"{name}-7-calendar.png")
        await cal.get_by_role("button", name="Previous month").click()
        await cal.get_by_role("button", name="Previous month").click()
        await expect(cal.get_by_text("October 2026", exact=True)).to_be_visible()
        await cal.get_by_role("button", name=re.compile("Ascendant of Flame")).click()
        await expect(dialog.get_by_role("heading", name="Ascendant of Flame")).to_be_visible()
        await dialog.get_by_role("button", name="Close").click()
        await cal.get_by_role("button", name="Next month").click()
        await cal.get_by_role("button", name="Next month").click()
        await cal.get_by_role("button", name="Next month").click()
        await expect(cal.get_by_text("January 2027", exact=True)).to_be_visible()
        await expect(cal.get_by_text("Nothing listed for this month")).to_be_visible()
        print(f"[{name}] 6 ok: calendar month navigation, day markers and item details")

        info = page.get_by_role("region", name="Data update information")
        if phone:
            await expect(info.get_by_text("· Up to date")).to_be_visible()
            await info.get_by_role("button", name="Details").click()
        await expect(info.get_by_text("Up to date", exact=True)).to_be_visible()
        await expect(info.get_by_role("link", name="MLBBDex public API")).to_be_visible()
        await expect(info.get_by_text("1 event · 100 skins received")).to_be_visible()
        await info.screenshot(path=SHOTS / f"{name}-8-info.png")
        page_bg = await page.evaluate("getComputedStyle(document.querySelector('section[aria-label=\\'Featured event\\']').parentElement.parentElement).backgroundColor")
        assert page_bg == "rgb(252, 253, 252)", f"Events page is not on the light background: {page_bg}"
        over = await page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        assert over <= 0, f"page overflows horizontally by {over}px"
        print(f"[{name}] 7 ok: data source, update times and status shown; no horizontal overflow")

        # Existing app navigation still works from this page.
        await page.get_by_role("region", name="Featured event").get_by_role("button", name="Top Up Diamonds").click()
        await expect(page).to_have_url(re.compile(r"/game\?g=mobile-legends"))
        await page.goto(f"{BASE}/", wait_until="domcontentloaded")
        bg = await page.evaluate("getComputedStyle(document.body).backgroundColor")
        print(f"[{name}] 8 ok: top-up link opens the existing game page; Home background stays {bg}")
    except Exception:
        print(f"[{name}] FAILED at", page.url)
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=SHOTS / f"{name}-failure.png")
        raise
    finally:
        await context.close()

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        await run(browser, "phone", {"width": 393, "height": 852})
        await run(browser, "desktop", {"width": 1280, "height": 1800})
        await browser.close()

asyncio.run(main())
