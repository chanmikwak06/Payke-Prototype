# PROGRESS — Payke expansion, audit & AI exploration (started 2026-12-11)

This file is the progress log, task checklist and design decision record. A new session can resume from it alone.
WORK COMPLETE (main brief; backlog below). Last updated: 2026-12-11 10:37 PST · by the expansion session. **If this line is < 40 min old, another session is working: do not start.**

Previous run's log (Dec 9): `docs/PROGRESS-2026-12-09.md`.

## How to resume
- Repo worktree: `/Users/chanmikwak/Desktop/desktop/payke-prototype/.claude/worktrees/payke-expansion-7a6234`, branch `claude/payke-expansion-7a6234`.
- Saved state before this work: tag `saved-before-expansion` (commit dbf9995).
- Preview: `python3 serve.py 4201` (4192 may be busy with `main`). Prototypes: http://localhost:4201/explore/
- Pick the first unchecked item in the checklist, do it, tick it, add a log line, commit (`git add -A && git commit`). Never push.

## User's answers (2026-12-11, before sleeping)
1. Campaign / Model-Usage photos: use the maker's own official campaign or usage photos where they exist; otherwise mark the slot **missing** (no image generators, no paid APIs).
2. Downloads: approved from official maker **and** retailer pages (e.g. Rakuten `tshop.r10s.jp`, Shopify CDNs), plain requests only — never spoof headers. Originals go to the CD5 Week 13 folder `Payke Product Photography/<Category>/<slug>/`.
3. Shipping: **stay on this branch.** Commit, never push, never touch `main`.
4. AI prototypes: separate pages in this repo under `explore/` (`explore/glass-01..05/`, `explore/island-01..05/`, overview + evaluation at `explore/index.html`). The working app's Payke AI stays untouched.
6. (later message) "Don't ask anything; I approve all the permissions; it's your decision." New inputs:
   - Payke AI interaction references (use as reference, don't copy): x.com/builtbysasha/status/2129275862579339714, x.com/ios_app_builder/status/2129559320581095821, x.com/monablizuiux/status/2129855839368364112, x.com/rit3zh/status/2130055826073366813, x.com/heysatya_/status/2129861204831347075 — notes in `explore/REFERENCES.md`.
   - **Saved page redesign** in the style of x.com/sekachov/status/2129984399127245244: tapping a saved product reveals all its information. Explicitly requested, so it is built on this branch (still not pushed).
5. "Run until the usage limit, and when it resets, run again until it hits the limit again." → a local scheduled task `payke-expansion-resume` restarts work from this file (see below).

## Standing rules
Subscription only (no external providers / paid APIs / image generators / new tools / OmniRoute) · Figma `zilp3zDLqOjVf3hMqN6FdN` read-only · never commit `server/.env` · don't invent product data (unknown = empty) · keep the user's name and email private · AI mark direction in `src/mark.js` (Idle = Ticker, Thinking = Viewfinder) · don't overwrite approved products/photos · no major app redesign without approval.

## Tools
- `tools/frame.js` — `osascript -l JavaScript tools/frame.js <in> <out.png> [nocut]`: macOS Vision cutout (on-device) + Payke framing (transparent 900×900, product 78.6% high, max 60% wide). `swiftc` does not work on this Mac (SDK mismatch).

## Checklist
### 1 · Inspect & set up
- [x] Read guideline v1.0.0, manifest, app code, design tokens, mark.js, ai.js
- [x] Tracker + resume task
### 2 · Products
- [x] Missing front photos (all 9 done; all 32 collection products now have a front): KATE Lip Monster 05, Excel SR03, Shiseido curler 213, Shu Uemura Hard Formula 02, ROYCE Nama Au Lait, Jaga Pokkuru, Sugar Butter Tree, KitKat Uji Matcha, BOSS Rainbow Mountain
- [x] Thin overviews: KATE, Excel, Shiseido curler, Shu Uemura, Royce, KitKat
- [ ] (later, remaining capacity) Campaign + usage photos from makers for the 32 collection products (else mark missing)
- [ ] New products (each researched on maker pages): Skincare, Cosmetics, Souvenirs, Drinks
### 2b · Saved page redesign (user request)
- [x] Study the sekachov reference; build the new Saved page (tap → full product info) in Payke's design system — `src/screens/collection.js`
### 3–4 · Audit & fixes
- [x] Walk every flow (onboarding, home, search, scan, product, AI, compare, saved, coupons, recent, profile); log findings below
- [x] Fix clear bugs / inconsistencies (no redesign)
### 5–7 · AI directions (explore/)
- [x] Shared prototype kit (phone frame, state scrubber, tokens, mark) — explore/kit/ (kit.js: boot, mark, answerFor; ?state=<name> deep-links)
- [x] Liquid Glass 01–05 — G1 Lens, G2 Droplet, G3 Ticker, G4 Light, G5 Fold (explore/glass-0N/)
- [x] Dynamic Island 01–05 — I1 Slot, I2 Ink, I4 Viewfinder (in-app, HIG conflict flagged), I3 Live Activity (native), I5 Hang (in-app, Island-free); HIG notes in explore/HIG-NOTES.md
- [x] Test every state in each, refine (key states checked in the browser; no console errors)
### 8 · Evaluation
- [x] explore/index.html: ten directions, scored, recommendation — G3 Ticker in-app (+ G5's remembered dismiss, G4's rim chase while thinking); I3 Live Activity for the Island

## Log
- 10:37 I1–I5 and the evaluation page done. Main brief complete. Open: http://localhost:4201/explore/ (python3 serve.py 4201). Backlog: maker campaign/usage photos for the remaining products, more new products, the 3 minor audit items.
- 02:59 Usage limit reached. Done: kit, HIG notes, G1–G5 (each tested in the browser on key states). Next: I1–I5, then explore/index.html (scores + recommendation), then the final report.
- 02:49 Audit done (findings below); fixed History duplicates and Compare empty copy.
- 02:46 Saved → Collection (src/screens/collection.js): draggable field of packshot tiles; tap grows a tile into a full card (price, alerts for your profile, facts, maker photos, ingredients, how to use, Full page / Where to find / Compare / Remove, Ask Payke). List toggle keeps V1. Tested: 5 items (bounded, springs back), 9 items (endless), open/close, list toggle. Fixed: state line lost in a comment; tiles under the header; card under the ask bar.
- 02:37 New product: Toraya Small Yokan box of 5 (toraya-group.co.jp; 630 px sources, soft). MUJI toner parked: MUJI net store read-only, redirects.
- 02:35 All 9 missing fronts done (Sugar Butter Tree, KitKat, Jaga, BOSS added). New tool `tools/packshot.sh` (flat packs on white: border flood-fill, no Vision). Checked ROYCE in the app: More photos shows 'Photos from the maker'.
- 02:31 ROYCE, Excel, KATE, Shu Uemura, Shiseido curler: fronts + overviews; maker campaign/usage where clean. Tools crop.js, sheet.js, place.sh.
- 02:30 Asked the four questions; answers above. Old PROGRESS moved to docs/. Built `tools/frame.js`.

## Design decisions
- Photo sets live in the existing per-product folders `Payke 40 Product Collection/<Category>/<slug>/` (they already hold each shot plan): `01_Primary.png` (framed), `02_Campaign.jpg`, `03_Model.jpg`, `originals/`. Never overwrite an existing file. Sources in `docs/photo-sources.csv` (rights: not cleared, prototype review only).
- App: maker photos go to `assets/products/shots/<id>-campaign.jpg|usage.jpg` (≤1200 px), listed in `MAKER` in collection.js; More photos then says "Photos from the maker". No slot is ever filled with AI.
- Reject any image with retailer text, badges or watermarks unless a plain crop or the cutout removes them completely (crop only, no retouching).
- Renamed products keep their id (saved lists, history): Excel SR03 → Skinny Rich Shadow N SK03 (maker: SK03 succeeds SR03); Shu Uemura Hard 9 → Hard 10 (Jul 2026); Shiseido curler → 2024 renewal, no "213" claim.

- Saved Collection: under 6 saved items the grid is bounded (2 staggered columns, rubber-band) because an endless field would show the same pack next to itself; 6+ repeats endlessly with a row step chosen so neighbours differ. Reference R6 (sekachov) is used for the idea only (field of cut-outs, tap to grow, blur the rest); Payke's paper tiles, type and buttons stay.

## Audit findings
Walked every Jump-to screen plus Home → Coupons / Explore (42 products, 0 broken images, 0 tiles without a photo).
- FIXED · Payke AI history listed the same question again on every visit (3× "Is it OK for sensitive skin?"). `addHistory` now moves a repeat to the top.
- FIXED · Compare with 0 items said "Add at least one more item"; now "Add 2 or 3 items" (0) / "Add one more item" (1).
- FIXED (Saved) · see Log: Collection crash, header overlap, card under the ask bar.
- OPEN, minor (design call, not changed) · Coupons: "UNTIL DEC 31" appears in the header and again on every card.
- OPEN, minor · Where to find map: the ¥715 label sits on top of the YOU marker at this zoom.
- OPEN, minor copy · Not in Payke: "No match found either." reads oddly on its own; suggest "Not in the online databases either."
- OK · Scan (permission screen), Type number, Possible match, Not sure yet, Product (alerts, tabs), Ask staff, Payke AI thinking → answer, Profile, History, Onboarding splash.

## Photo status per product
slug · front · campaign · usage (✓ maker/retailer, — missing) · note
- royce-nama-au-lait · ✓ · ✓ texture · — · ROYCE official Rakuten store
- excel-skinny-rich-sr03 · ✓ (500 px source, soft) · — (all maker images carry text) · — · Rakuten 24
- kate-lip-monster-05 · ✓ box · — · — · Kanebo site blocked in browser; MATSUYA retailer
- shu-uemura-hard-02 · ✓ · ✓ sharpening · ✓ brow (cropped below headline) · shuuemura.jp
- shiseido-curler-213 · ✓ · ✓ mechanism · — · Shiseido-certified retailer
- sugar-butter-tree · ✓ · ✓ texture (sugarbuttertree.jp) · — · Grapestone official Rakuten store
- kitkat-uji-matcha · ✓ (renamed: Mini Koi Matcha, current nationwide matcha mini) · — · — · retailer
- jaga-pokkuru · ✓ Okhotsk salt box (one listing was the corn flavour: rejected) · — · — · Hokkaido retailer
- boss-rainbow · ✓ can (cropped from can + case shot) · — · — · liquor retailer
