# PROGRESS — Payke expansion, audit & AI exploration (started 2026-12-11)

This file is the progress log, task checklist and design decision record. A new session can resume from it alone.
Last updated: 2026-12-11 02:30 PST · by the expansion session. **If this line is < 40 min old, another session is working: do not start.**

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
- [ ] Missing front photos: KATE Lip Monster 05, Excel SR03, Shiseido curler 213, Shu Uemura Hard Formula 02, ROYCE Nama Au Lait, Jaga Pokkuru, Sugar Butter Tree, KitKat Uji Matcha, BOSS Rainbow Mountain
- [ ] Thin overviews: KATE, Excel, Shiseido curler, Shu Uemura, Royce, KitKat
- [ ] Campaign + usage photos from makers for the 32 collection products (else mark missing)
- [ ] New products (each researched on maker pages): Skincare, Cosmetics, Souvenirs, Drinks
### 3–4 · Audit & fixes
- [ ] Walk every flow (onboarding, home, search, scan, product, AI, compare, saved, coupons, recent, profile); log findings below
- [ ] Fix clear bugs / inconsistencies (no redesign)
### 5–7 · AI directions (explore/)
- [ ] Shared prototype kit (phone frame, state scrubber, tokens, mark)
- [ ] Liquid Glass 01–05
- [ ] Dynamic Island 01–05 (with HIG / Live Activities research notes)
- [ ] Test every state in each, refine
### 8 · Evaluation
- [ ] explore/index.html: ten directions, scored, recommendation

## Log
- 02:30 Asked the four questions; answers above. Old PROGRESS moved to docs/. Built `tools/frame.js`.

## Design decisions
(added as made)

## Audit findings
(added as found)

## Photo status per product
(added as sourced: slug · front · campaign · usage · source URLs)
