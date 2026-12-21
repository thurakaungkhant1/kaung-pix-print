"""Seasonal Effects regression as a guest: theme choice, festival priority, off switches, no click blocking. Settings responses are replayed; nothing is written."""
import asyncio, json, sys
from pathlib import Path
from playwright.async_api import async_playwright, expect

S = Path("/tmp/browser/seasonal/screenshots"); S.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)
BASE = "http://localhost:8080"
FEST = {"thingyan": {"start": "", "end": ""}, "new_year": {"start": "", "end": ""}, "thadingyut": {"start": "", "end": ""}, "tazaungdaing": {"start": "", "end": ""}}

async def ctx_for(browser, w, h, config, **kw):
    ctx = await browser.new_context(viewport={"width": w, "height": h}, **kw)
    await ctx.route("**/rest/v1/seasonal_effects_settings**", lambda r: r.fulfill(json={"config": config}))
    await ctx.route("https://study.kaungcomputer.com/api/kgameshop/games", lambda r: r.fulfill(json={"ok": True, "games": []}))
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    return ctx, page

async def home(page, path="/"):
    await page.goto(BASE + path, wait_until="domcontentloaded")

async def settled(page):
    MARK = "Popular Games" if page.viewport_size["width"] >= 1024 else "Game Shop"
    # entry transitions fade the page in; wait until the Game Shop heading is fully opaque
    await expect(page.get_by_text(MARK).filter(visible=True).first).to_be_visible()
    await page.wait_for_function("""(MARK) => { const el = [...document.querySelectorAll('h2,h3,p,span')].find(e => e.textContent.trim() === MARK && e.offsetParent); if (!el) return false; for (let n = el; n; n = n.parentElement) if (getComputedStyle(n).opacity !== '1') return false; return true; }""", MARK)

async def run(browser, w, h):
    tag = f"{w}x{h}"
    layer = lambda p: p.get_by_test_id("seasonal-layer")
    # 1. nothing saved yet -> automatic -> cool season today -> snow
    ctx, page = await ctx_for(browser, w, h, {})
    try:
        await home(page)
        await expect(layer(page)).to_have_attribute("data-theme", "snow")
        await expect(layer(page).locator(".sfx-p")).to_have_count(18)
        style = await layer(page).evaluate("e => { const s = getComputedStyle(e); return [s.pointerEvents, s.zIndex, s.position]; }")
        assert style == ["none", "-1", "fixed"], style
        hits = await page.evaluate("""() => { const out = []; for (let x = 20; x < innerWidth; x += 60) for (let y = 20; y < innerHeight; y += 60) { const el = document.elementFromPoint(x, y); if (el && el.closest('.sfx-layer')) out.push([x, y]); } return out; }""")
        assert hits == [], hits
        await settled(page)
        await page.screenshot(path=str(S / f"snow-{w}.png"))
        print(f"{tag}: default shows snow (18 flakes), behind content, never the click target")
        # route change keeps the same layer element
        await layer(page).evaluate("e => { e.dataset.mark = 'kept'; }")
        link = page.get_by_role("link", name="Shop").filter(visible=True).first
        await link.click()
        await expect(page).not_to_have_url(BASE + "/")
        await expect(layer(page)).to_have_attribute("data-mark", "kept")
        print(f"{tag}: navigation works through the overlay and the animation is not restarted ({page.url})")
        await home(page, "/auth/login")
        await expect(page.get_by_role("button", name="Sign In").first).to_be_visible()
        await expect(layer(page)).to_have_count(0)
        print(f"{tag}: sign-in page stays unchanged (no overlay)")
    except Exception:
        print("FAILED at", page.url); print((await page.locator("body").aria_snapshot())[:3000]); await page.screenshot(path=str(S / "failure.png")); raise
    finally:
        await ctx.close()

    # 2. manual themes, with greeting on Thingyan / New Year
    for theme in ["rain", "normal", "thingyan", "thadingyut", "tazaungdaing", "new_year"]:
        ctx, page = await ctx_for(browser, w, h, {"enabled": True, "mode": "manual", "manualTheme": theme, "intensity": "high", "festivals": FEST})
        await home(page)
        await expect(layer(page)).to_have_attribute("data-theme", theme)
        if theme in ("thingyan", "new_year"):
            await expect(page.get_by_test_id("seasonal-greeting")).to_have_text("Happy Thingyan!" if theme == "thingyan" else "Happy Myanmar New Year!")
        else:
            await expect(page.get_by_test_id("seasonal-greeting")).to_have_count(0)
        await settled(page)
        await page.screenshot(path=str(S / f"{theme}-{w}.png"))
        await ctx.close()
    print(f"{tag}: manual mode shows each chosen theme; greeting only on Thingyan and Myanmar New Year")

    # 3. festival dates covering today win over the season; ended festival does not
    fest = {**FEST, "thadingyut": {"start": "2026-12-20", "end": "2026-12-23"}}
    ctx, page = await ctx_for(browser, w, h, {"enabled": True, "mode": "auto", "festivals": fest}); await home(page)
    await expect(layer(page)).to_have_attribute("data-theme", "thadingyut"); await ctx.close()
    fest = {**FEST, "thadingyut": {"start": "2026-10-20", "end": "2026-10-23"}}
    ctx, page = await ctx_for(browser, w, h, {"enabled": True, "mode": "auto", "festivals": fest}); await home(page)
    await expect(layer(page)).to_have_attribute("data-theme", "snow"); await ctx.close()
    print(f"{tag}: automatic mode gives a running festival priority, and falls back to the season after it ends")

    # 4. off switches
    async def expect_off(label, config, **kw):
        ctx, page = await ctx_for(browser, w, h, config, **kw)
        if label == "customer switch":
            await ctx.add_init_script("if (location.origin === 'http://localhost:8080') localStorage.setItem('kaung_seasonal_effects_off', '1')")
        async with page.expect_response("**/rest/v1/seasonal_effects_settings**"):
            await home(page)
        await expect(page.locator("#root > *").first).to_be_attached()
        await expect(layer(page)).to_have_count(0)
        assert not await page.evaluate("document.documentElement.classList.contains('sfx-on')")
        await ctx.close()
    await expect_off("admin off", {"enabled": False, "mode": "manual", "manualTheme": "rain"})
    await expect_off("reduced motion", {}, reduced_motion="reduce")
    await expect_off("customer switch", {})
    print(f"{tag}: no animation when the admin turns it off, the device asks for reduced motion, or the customer switched it off")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        for w, h in [(393, 852), (1280, 1800)]:
            await run(b, w, h)
        await b.close()
asyncio.run(main())
