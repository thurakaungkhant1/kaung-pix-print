"""Seasonal Effects admin page. Needs a temporary admin session and writes the real settings row: remove that row and the role afterwards.
Checks: preview, validation, save and apply, guest sees it, customer switch."""
import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

S = Path("/tmp/browser/seasonal-admin/screenshots"); S.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)
BASE = "http://localhost:8080"
GAMES = "https://study.kaungcomputer.com/api/kgameshop/games"

async def run(browser, w, h):
    tag = f"{w}x{h}"
    ctx = await signed_in_context(browser, viewport={"width": w, "height": h})
    await ctx.route(GAMES, lambda r: r.fulfill(json={"ok": True, "games": []}))
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    page.on("console", lambda m: m.type == "error" and print("CONSOLE:", m.text[:300]))
    page.on("requestfailed", lambda r: print("REQFAILED:", r.url[:120], r.failure))
    glob = page.get_by_test_id("seasonal-layer")
    prev = page.get_by_test_id("seasonal-preview-layer")
    try:
        await page.goto(BASE + "/admin/seasonal-effects", wait_until="domcontentloaded")
        await expect(page.get_by_role("heading", name="Seasonal Effects")).to_be_visible()
        await expect(page.get_by_label("Mode", exact=True)).to_have_value("auto")
        await expect(page.get_by_test_id("sfx-live-theme")).to_contain_text("Snow")
        await expect(prev).to_have_attribute("data-theme", "snow")
        # preview only: other themes and intensity, nothing published
        await page.get_by_label("Preview theme", exact=True).select_option("tazaungdaing")
        await expect(prev).to_have_attribute("data-theme", "tazaungdaing")
        await page.get_by_label("Intensity", exact=True).select_option("high")
        await expect(prev.locator(".sfx-p")).to_have_count(18)
        await expect(glob).to_have_attribute("data-theme", "snow")
        await expect(glob).to_have_attribute("data-intensity", "medium")
        await prev.locator("xpath=..").screenshot(path=str(S / f"preview-{w}.png"))
        print(f"{tag}: preview changes theme and intensity without touching what customers see")
        # validation
        await page.get_by_label("Thingyan start", exact=True).fill("2027-04-13")
        await page.get_by_role("button", name="Save and apply", exact=True).click()
        await expect(page.get_by_text("Thingyan: set both the start and end date, or leave both empty.")).to_be_visible()
        await page.get_by_role("button", name="Clear Thingyan dates", exact=True).click()
        await expect(page.get_by_label("Thingyan start", exact=True)).to_have_value("")
        print(f"{tag}: half-filled festival dates are refused")
        # manual + save -> applies at once
        await page.get_by_label("Mode", exact=True).select_option("manual")
        await page.get_by_label("Manual theme", exact=True).select_option("thadingyut")
        await page.get_by_label("Preview theme", exact=True).select_option("live")
        await expect(prev).to_have_attribute("data-theme", "thadingyut")
        await page.get_by_role("button", name="Save and apply", exact=True).click()
        await expect(page.get_by_text("Seasonal effects saved")).to_be_visible()
        await expect(glob).to_have_attribute("data-theme", "thadingyut")
        await expect(glob).to_have_attribute("data-intensity", "high")
        # a reload reads it back
        await page.reload(wait_until="domcontentloaded")
        await expect(page.get_by_label("Manual theme", exact=True)).to_have_value("thadingyut")
        print(f"{tag}: manual Thadingyut / high saved, applied immediately and kept after reload")
        # a guest on another device sees it
        g = await browser.new_context(viewport={"width": w, "height": h})
        await g.route(GAMES, lambda r: r.fulfill(json={"ok": True, "games": []}))
        gp = await g.new_page()
        gp.on("requestfailed", lambda r: print("GUEST REQFAILED:", r.url[:120], r.failure))
        gp.on("response", lambda r: "seasonal_effects" in r.url and print("GUEST RESP", r.status))
        await gp.goto(BASE + "/", wait_until="domcontentloaded")
        await expect(gp.get_by_test_id("seasonal-layer")).to_have_attribute("data-theme", "thadingyut")
        # guest cannot open the admin page
        await gp.goto(BASE + "/admin/seasonal-effects", wait_until="domcontentloaded")
        await expect(gp.get_by_role("heading", name="Seasonal Effects")).to_have_count(0)
        await expect(gp).not_to_have_url(BASE + "/admin/seasonal-effects")
        await g.close()
        print(f"{tag}: a guest sees the saved theme and cannot open the admin page")
        # automatic with a festival running today (Myanmar date)
        today = await page.evaluate("new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Yangon'}).format(new Date())")
        await page.get_by_label("Mode", exact=True).select_option("auto")
        await page.get_by_label("Tazaungdaing start", exact=True).fill(today)
        await page.get_by_label("Tazaungdaing end", exact=True).fill(today)
        await expect(page.get_by_test_id("sfx-live-theme")).to_contain_text("Tazaungdaing")
        await page.get_by_role("button", name="Clear Tazaungdaing dates", exact=True).click()
        await expect(page.get_by_test_id("sfx-live-theme")).to_contain_text("Snow")
        # season dates are editable: move the cool season away from today -> Normal
        await page.get_by_label("Snow starts month", exact=True).select_option("1")
        await expect(page.get_by_test_id("sfx-live-theme")).to_contain_text("Normal")
        await page.get_by_label("Snow starts month", exact=True).select_option("11")
        print(f"{tag}: automatic mode follows festival dates first, then the editable season dates")
        # switch off for everyone, then restore the starting values
        await page.get_by_role("switch", name="Seasonal effects").click()
        await page.get_by_role("button", name="Save and apply", exact=True).click()
        await expect(glob).to_have_count(0)
        await page.get_by_role("switch", name="Seasonal effects").click()
        await page.get_by_label("Intensity", exact=True).select_option("medium")
        await page.get_by_role("button", name="Save and apply", exact=True).click()
        await expect(glob).to_have_attribute("data-theme", "snow")
        await expect(glob).to_have_attribute("data-intensity", "medium")
        print(f"{tag}: admin off switch removes the animation; automatic / medium restored")
        # admin menu entry
        await page.goto(BASE + "/admin", wait_until="domcontentloaded")
        if w >= 1024:
            await page.get_by_role("button", name="Seasonal Effects").filter(visible=True).first.click()
            await expect(page).to_have_url(BASE + "/admin/seasonal-effects")
            print(f"{tag}: Admin sidebar opens Seasonal Effects")
        # customer's own switch
        await page.goto(BASE + "/account", wait_until="domcontentloaded")
        await page.get_by_role("tab", name="About").click()
        sw = page.get_by_role("switch", name="Seasonal animations")
        await expect(sw).to_be_checked()
        await expect(glob).to_have_attribute("data-theme", "snow")
        await sw.click()
        await expect(glob).to_have_count(0)
        await page.reload(wait_until="domcontentloaded")
        await page.get_by_role("tab", name="About").click()
        await expect(page.get_by_role("switch", name="Seasonal animations")).not_to_be_checked()
        await expect(glob).to_have_count(0)
        await page.get_by_role("switch", name="Seasonal animations").click()
        await expect(glob).to_have_attribute("data-theme", "snow")
        print(f"{tag}: customer can turn animations off and on from Account; the choice survives a reload")
    except Exception:
        print("FAILED at", page.url); print((await page.locator("body").aria_snapshot())[:3500]); await page.screenshot(path=str(S / "failure.png")); raise
    finally:
        await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        for w, h in [(393, 852), (1280, 1800)]:
            await run(b, w, h)
        await b.close()
asyncio.run(main())
