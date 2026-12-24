# Roadmap

## Home product shortcuts
- [x] Compact wallet; MLBB Events button above Game Shop
- [x] Move Telegram/BIGO entry cards from Shop Digital to Home without changing checkout
- [x] Mytel/U9/ATOM shortcuts open Shop Mobile with operator selected
- [x] Verified phone/desktop links with replayed catalogue; live Home also shows VPS Telegram/BIGO and mobile shortcuts; no orders placed

## Telegram community invitation
- [x] Home header links to the user-provided Telegram group
- [x] Global invitation with corner X and Join; dismiss for this opening, show again on fresh load
- [x] Verified mobile/desktop X, navigation without reopening, fresh loads, Join and header destination (external navigation replayed)

## MLBB Events Center
- [x] Database: events, sync runs, seen source articles; image storage (operator-logos/mlbb-events)
- [x] Daily sync function (official MLBB Esports + MOONTON news, AI date extraction, pending review)
- [x] Daily schedule (07:00 Myanmar time)
- [x] Public /mlbb-events page + event cards
- [x] Mobile Home slider after first Game Shop row; desktop section after first Popular Games row
- [x] Mobile Legends game page entry
- [x] Admin MLBB Events page
- [x] Verify desktop + mobile previews (layout, with sample data)
- [ ] Redeploy stricter sync (year + event-name checks) — blocked: backend paused

- [ ] KGameShop dynamic backend: connect `_shared/kgameshop-fields.ts` to `kgameshop-order` (V2 nested `fields`, skip unsupported player check). Waits on owner approval, because saving backend code deploys it, and on VPS confirmation that POST /order accepts nested `fields`.

## Digital product placement
- [x] Partition BIGO/Telegram into Shop Digital using original VPS identities
- [x] Keep shared checkout and admin package editor
- [x] Verify mobile/desktop listing, options/prices and checkout selection with current VPS responses replayed; admin links checked with simulated role
- [ ] Paid order submission/automatic fulfillment verification — not performed; waits on owner-approved real purchase

## Guest browsing + login before checkout
- [x] Public storefront routes (Home, Game, Shop, category, product, MLBB events); account/admin pages stay protected
- [x] Guest Buy -> login/sign-up with selection saved and order review reopened after sign-in
- [x] Guests may read the four storefront switches (feature_flags policy)
- [x] Verified phone + desktop as guest and as a temporary customer; no order placed
- [ ] Real paid order after guest -> sign-in — not performed; waits on owner-approved purchase

## MLBB Events Center redesign (MLBBDex)
- [x] Saved MLBBDex copy (events, latest skins, update status) refreshed by the daily job; page reads only the saved copy
- [x] Dark premium page: hero banner, Starlight showcase, events, latest skins, calendar, data update information
- [x] Details, filters, sorting, month navigation, loading/empty/error states; verified on phone + desktop as a guest
- [ ] First automatic daily run with the new MLBBDex step — runs 07:00 Myanmar time; first data load was done by hand from the live API

## Store package reset and Telegram wording
- [x] Remove manual price without deleting product/order history; return to current saved MMK rate
- [x] Telegram username, purchase reminder and Stars/Premium heading only on Telegram pages
- [x] Verified phone/desktop with temporary admin and replayed package/rate writes; no real order or production price changes

## Global Seasonal Animation System
- [x] Separate settings table (public read, admin-only write); no existing table or data changed
- [x] Global overlay behind content: Rain, Snow, Normal, Thingyan, Thadingyut, Tazaungdaing, Myanmar New Year
- [x] Automatic choice by Myanmar date (festival first, then season, else Normal); manual mode; Low/Medium/High
- [x] Admin > Seasonal Effects page with preview before saving; customer on/off switch in Account > About
- [x] Verified phone + desktop as guest and with a temporary admin; test row and role removed afterwards
- [ ] Real low-end Android phone / Capacitor app check — not possible from here; waits on the owner trying the published app

## MyanMyanPay webhook
- [x] `mmpay_payments`, `mmpay_webhook_events`, service-only `mmpay_apply_webhook`; existing tables and balances untouched
- [x] `mmpay-webhook` deployed; signature unit tests pass; crediting rule checked with a throwaway account (removed)
- [x] Sandbox credentials saved (four MMPAY_* secrets)
- [x] Sandbox-only lock and 1,000–500,000 MMK limits in the webhook and on `mmpay_payments`
- [ ] Real signed sandbox webhook test — waits on the payment creation step; also shows whether MyanMyanPay enforces an IP allowlist
- [ ] Two `audit-probe` rows in `mmpay_webhook_events` — waits on the owner's decision to delete
- [ ] Payment creation (QR) step and customer UI — not requested yet; no payment row exists until then
