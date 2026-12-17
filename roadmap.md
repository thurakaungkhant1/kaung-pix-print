# Roadmap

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
