# Build progress — Payke app (overnight run, Dec 9 2026)

Brief: /Users/chanmikwak/Downloads/Payke_Claude_Prompt.md (user approved everything inside this project; review at 10 AM Dec 9).
Last updated: 2026-12-09 04:03 PST (a session updates this at every checkpoint; if it was updated < 40 min ago another session is active).

## Done
- Splash plays the v4 frames on a canvas, cuts to S0a at 2 s; every launch opens on the splash (pushed).
- 1–3: splash mark drawn at the Home mark's size/place; S0a glyphs start there; O6b chevrons land on the Home ink, then Home dissolves in (a7e3f5e).
- 4: onboarding starts empty, Continue waits for an answer, glass options/chips/badges with a check (3b287db).
- 5–6: P1 overview and P5/P5b Where to find simplified (db6f14d).
- 7: dead ends removed: Back to Home in product/compare menus; Onboarding jump replays the survey (4ae164e).
- 8, 10: whole-app review and flow test: fixed a stale Scan screen after a stalled transition, live products in the scan sheet, row consistency (7ba7641).
- 9: product data system: server/ + docs/DATA_SOURCES.md; OFF, OBF, UPCitemdb, USDA verified live; JP/KR keyed sources wired, waiting for keys (2ba6b57).

## Remaining
Nothing from the brief. See "Needs your attention" below.

## Notes for the morning

### Completed
- Splash → onboarding → Home: the splash mark is drawn at the Home mark's exact size and place. The S0a glyphs start there. On Ready, the chevrons land on the Home mark before Home dissolves in.
- Onboarding:
  - Nothing is preselected.
  - Continue waits for an answer.
  - Options, chips and tiles use the Figma Liquid Glass styles with a check. There are no black buttons.
- Product page (P1) is simpler: photo, name, price, a short summary and fact tiles. "For you" is a single row.
- Where to find (P5/P5b): map with price pins, one glass card for the chosen store, and a short list of other stores sorted by price.
- No dead ends: product and compare menus have Back to Home, and every screen has back or close.
- Product data system for US, Korea and Japan:
  - `server/` with merged sources and per-field provenance; it never invents data.
  - Full write-up in `docs/DATA_SOURCES.md`.
  - Run it with `node server/index.mjs`, then open http://localhost:4193.
- The app uses the server when it's running:
  - Unknown barcodes open a real product page from the open databases.
  - Search shows "More from open product databases".
  - Typed lookup accepts 12-digit US barcodes.
  - On GitHub Pages it falls back to direct Open Food Facts / Open Beauty Facts, as before.
- Tested every jump route, the scan, type, unknown → live product → save flow, and the onboarding gating. There are no console errors.

### Judgment calls (easy to change)
- The Home mark size is the standard. The splash video's mark is scaled to ×0.825 to match it.
- Returning users see splash → Home. Only a reset sends them through onboarding again.
- Store photos were removed from P5 to cut noise. Store prices and stock are still simulated, and the screen says so.
- "Back to Home" uses the Payke logo icon, because the icon set has no house icon.
- Product rows always show size and price; Tsujiri used to show "Powder".

### Needs your attention
- Keys to create, all free (steps in docs/DATA_SOURCES.md): USDA (`FDC_API_KEY`), Yahoo! JAPAN (`YAHOO_JP_CLIENT_ID`), Rakuten (`RAKUTEN_APP_ID` + `RAKUTEN_ACCESS_KEY`), Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`), MFDS (`MFDS_KEY`).
  - Put them in `server/.env`, then run `node server/check-live.mjs`.
  - Those five adapters are written but **not verified** until the keys exist.
- Go-UPC is paid (from $74.95/month) and is left off. Only add it if you approve the cost.
- Data quality: the open databases are community data, and some entries are in other languages (e.g. Shin Ramyun's categories are in Spanish). Live pages are labelled "not checked by Payke".
- The live data only works where the server runs. To have it on the phone or GitHub Pages, the server needs hosting (any Node host). Then add the `payke-api` meta tag, as described in the docs.
- Animations couldn't be judged visually overnight: with the display off, the browser froze them. Transitions are worth a look on a real device.
