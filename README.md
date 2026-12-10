# Payke · live web prototype

A working, mobile-first prototype of **Payke — Interface Design V2** from the Figma file
[Payke Global — UX Foundation](https://www.figma.com/design/zilp3zDLqOjVf3hMqN6FdN/Payke-Global-%E2%80%94-UX-Foundation?node-id=619-22365),
rebuilt in React with the same tokens, type, Liquid Glass styles and Payke AI motion. The Figma file was only read, never changed.

**Live:** https://chanmikwak06.github.io/Payke-Prototype/ (GitHub Pages from `main`; push to update)

## Run it

```bash
python3 serve.py
```

Open http://localhost:4192. On a desktop you get the phone frame plus a control panel (jump to any screen,
test scans without a camera, simulate offline, reset). Under 760 px wide the app fills the screen like a native app.

Camera and microphone need a secure origin: `localhost` works on this computer. To use it on a phone, host the
folder on any HTTPS static host (for example GitHub Pages). It's plain files, with no build step.

### With live product data (US · Korea · Japan)

```bash
node server/index.mjs        # app + product API on http://localhost:4193
```

The server merges Open Food Facts, Open Beauty Facts, UPCitemdb and USDA (no keys needed), plus Yahoo! JAPAN,
Rakuten, Naver and MFDS once you add their free keys to `server/.env`. Unknown barcodes then open a real product
page and searches show matching products. See [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) for the sources, their limits, and the keys to create.

### Payke AI (a real model)

The same server runs Payke AI. It needs one of:

- **Your Claude subscription** (default, local use): run `claude auth login` once in Terminal. The server calls the `claude` CLI
  with no tools, so the model only reads what the server passes in. No extra cost; not for a public app.
- **An Anthropic API key** (to host Payke for other people): `ANTHROPIC_API_KEY=` in `server/.env`. Pay per use, roughly
  $15–25 per 1,000 questions on Sonnet (about a third of that on Haiku via `PAYKE_AI_MODEL`); check current API pricing.

How a recommendation is made (`server/ai.mjs`):

1. Claude (Sonnet by default) gets the question, your profile (country, interests, ingredients to avoid, priority), Saved,
   Recent, the last few questions with the products each answer showed, and Payke's checked product data.
2. It answers from its own product knowledge as well as Payke's data, and returns 3–6 specific products, each with a reason.
3. The answer shows at once. Then each product Claude named is looked up in the open databases; a sure match
   (same brand and product words) gets its real photo and opens its real product page. Japanese products are also
   looked up on Yahoo! JAPAN Shopping by the Japanese name and brand on the pack, when `YAHOO_JP_CLIENT_ID` is set in
   `server/.env` (free Client ID, needs a Japanese mobile number). A pick with no database photo can take the lead photo
   of a Wikipedia article whose title is that product and whose description says it is a food, drink or cosmetic (one
   batched request; JPG photos only, never a company, logo or generic word), credited on its product page. A pick with
   no match opens a product page built from Claude's recommendation alone, marked not verified.
4. Every card says how far Payke can vouch for it: Payke's checked product (price, ingredients) · "Open Food Facts ·
   not checked" · "Payke AI pick · not verified". The sources line names the same.

Rules the model follows: no invented prices, ingredients, reviews, stock or safety claims; maker claims are worded as
claims ("sold as fragrance-free"); "trending" answers say they're known favourites, not live data. If the model can't be
reached, the app uses the built-in rule answers and says "Payke AI is unavailable · built-in answer".

## What works, and what's simulated

| Feature | Status | How |
| --- | --- | --- |
| Barcode scanning with the camera | **Functional** | Native `BarcodeDetector` (Chrome, Android) or ZXing in JS (Safari, iOS, Firefox); EAN-13, EAN-8, UPC |
| Reading a barcode from a photo | **Functional** | Same detectors on the still image |
| Typing a barcode number | **Functional** | Keypad + JAN check-digit validation |
| Unknown barcodes | **Functional** (online) | Live lookup in Open Food Facts, then Open Beauty Facts |
| Flash | **Functional** where the camera supports torch | |
| Voice input + light bars | **Functional** in Chrome / Safari | Web Speech API + mic level from the Web Audio API; falls back to a typed-out sample sentence elsewhere |
| Japanese for staff | **Functional** | Tap the Japanese line on "Question shown" to hear it (speech synthesis) |
| Directions, Share, Copy | **Functional** | Google Maps link, Web Share / clipboard |
| Saved, Recent, Compare tray, AI history, profile | **Functional** | Stored on the device (localStorage) |
| Offline state | **Functional** | Real `navigator.onLine`, plus a "Simulate offline" switch |
| Payke AI answers (Home, Results, product questions, Saved, Compare) | **Functional** with the server | A Claude model (`server/ai.mjs`), grounded in Payke's product data and the open databases; uses your profile, Saved, Recent and the last questions. Without the server, built-in rule answers, labelled "built-in answer" |
| Photo recognition without a barcode | **Functional** with the server | Claude reads the brand and name on the pack, then matches Payke's products or the open databases; low confidence → "Not sure yet" |
| Home: For you, Explore products, Recently viewed | **Functional** | For you ranks Payke's products by your onboarding interests; Explore filters by category; Recently viewed reads your Recent list; Payke AI's mark appears only once you ask |
| Home: Coupons | **Simulated** | Sample offers in `COUPONS` (`src/data/products.js`), not real promotions; store logos (public domain) and store-front photos (CC BY-SA / CC0) from Wikimedia Commons, in `assets/stores/`; the photos show other branches except Loft and Don Quijote (Shibuya). Photo credits: Matsumoto Kiyoshi Sendai store by 七厩拓 (CC BY-SA 4.0), 7-Eleven Katsushika store by LERK (CC BY-SA 4.0), Daikoku Drug Osaka Semba store by Tokumeigakarinoaoshima (CC0), Shibuya Loft by Rs1421 (CC BY-SA 3.0), MEGA Don Quijote Shibuya by WhisperToMe (CC0); they run to the end of the current month |
| Store stock, store prices, walk times, map pins | **Simulated** | Illustrative values in `STORES`, copied from the Figma P5 example |
| "For you" insight and "More for you" on the product page | **Simulated** | Built from your alerts and priorities; "More for you" starts from a fixed list per category (`PAIRS`), then fills from the same category and your interests |
| Sign-in / Sync, Help, free-text translation | **Simulated** | Toasts explain |
| UI language | Partial | The language choice drives voice recognition; screens stay in English |

## Product data

Nine real Japanese products, with photos taken from the Figma file (Fino: a packshot supplied by the designer). Each field is tagged with its source in `src/data/products.js`.

| Product | JAN | Verified in |
| --- | --- | --- |
| Senka Perfect Whip 120 g | 4550516474568 | Open Beauty Facts |
| Melano CC Medicated Essence 20 mL | 4987241169658 | Open Beauty Facts |
| Skin Aqua Tone Up UV Essence 80 g | 4987241157754 | Open Beauty Facts |
| Fino Premium Touch Hair Mask 230 g | 4550516493583 | Open Beauty Facts (name, size; ingredients and directions read from its label photo) |
| Pocari Sweat 500 mL | 45019517 | Open Food Facts (ingredients, nutrition) |
| Tsujiri Matcha Milk 200 g | 4901305410197 | Open Food Facts (ingredients, milk + soy allergens) |
| Tokyo Banana 8 pcs | 4534315000029 | Open Food Facts (no ingredient list → "Missing info" state) |
| Biore UV Aqua Rich Essence 70 g | not verified | Found by photo or search only |
| Anessa Perfect UV Milk 60 mL | not verified | Found by photo or search only |

Cosmetic ingredient groups come from the maker's listings or the Figma copy. Prices are the Figma values or
typical Tokyo drugstore prices (guide only). The Fino photo is a packshot supplied by the designer,
background removed with macOS Vision; Fino has no "More photos" (those scenes were made in Figma; label photos are never used there). Note: the Figma compare screens call the lavender tube "Skin Aqua
Moisture Gel"; the photo and barcode are the **Tone Up UV Essence**, so the prototype uses that name.

## Source of truth

Everything follows the Figma page **Payke — Interface Design V2**:
- Layout, type, color, icons: exported with the Figma MCP (`get_design_context`, `download_assets`, icon set from 06 Design system).
- Keyframe motion (S0a opening, O6a/O6b): `get_motion_context`, copied value for value into `src/screens/opening.js`.
- Screen-to-screen transitions and timers: read from the prototype connections (`use_figma`, read-only) into `src/transitions.js`.
- Splash: the V2 splash frame plays "Splash Screen_v.4.mp4" (WEEK8 file, supplied by the designer, because Figma can't export video fills) for 2 s, then cuts to S0a.

Known limits:
- **Smart Animate between separate screens** runs as a crossfade with the connection's exact duration and easing; per-layer morphs are built where a screen owns them (Home mark, scan corners).
- **Skin Aqua name**: Figma says "Moisture Gel"; the photo and barcode are the Tone Up UV Essence, so the real name is used.
- **System keyboards** (H2, O2b) are the phone's own, not the drawn ones.
- **Subline font**: Figma uses Neue Haas Grotesk Text (not available on the web); Inter Regular stands in, as the design system notes.

## Files

| File | What it holds |
| --- | --- |
| `src/styles.css` | **Tokens** (Figma variables), glass, Payke AI mark motion, layout. Change a value here first |
| `src/components.js` | Reusable components, each named after its Figma component (pk/ask-bar, pk/glass-icon, …) |
| `src/screens/*.js` | One file per Figma section: onboarding, home, search, scan, product, compare, saved, ai, profile |
| `src/screens/index.js` | Route table: route → screen → Figma frame node |
| `src/data/products.js` | Products, categories, alerts, stores, staff questions |
| `src/services/ai.js` | Payke AI client (`smartAsk`, `smartAskProduct`, `smartCompare`, `smartPhoto`) with the rule-based fallbacks (`ask`, `askAboutProduct`, `buildCompare`) |
| `server/ai.mjs` | Payke AI on the server: prompts, grounding, model call (CLI or API) |
| `src/services/device.js` | Camera scanning, voice, speech, barcode lookup |
| `src/store.js` | App state + navigation stack (push / pop / sheet) |
| `assets/` | AI mark layers, icons, product, store and onboarding images exported from Figma |

## Updating from Figma

- **Color, type, radius, glass, timing:** edit the tokens at the top of `src/styles.css`.
- **A component changed:** edit the matching function in `src/components.js`; every screen using it follows.
- **A screen changed:** its file is named after the Figma section; each screen has the frame name in a comment.
- **New product:** add an entry in `PRODUCTS`, drop its photo in `assets/products/`.

Colour story: each brand colour is one thing Payke AI does for you, and it means only that, everywhere in the app
(tokens `--scan`, `--saved`, `--compare`, `--understand` in `src/styles.css`):

| Colour | Feature | Where it shows |
| --- | --- | --- |
| Blue | **Scan**: point the camera, Payke reads the barcode | camera corners turn blue when a code is read |
| Red | **Saved**: keep what you want to buy | the filled bookmark (Save button, menu, toast) |
| Green | **Compare**: pick between products | "Your pick" label and its outline on Compare |
| Yellow | **Understand**: Payke AI explains it in your words | a yellow dot beside "Thinking" and "AI suggestion" (yellow text is unreadable on white, so it is a dot, never text) |

Payke AI mark (`src/mark.js`, one canvas): the two black Ink strokes hold Payke AI's four features. Idle (Ticker): the
feature icons (scan, info for Understand until it has its own icon, compare, bookmark), each in its colour, roll up
through the space inside the chevrons every 2.2 s like a departure board. Listening: strokes part 25 pt and the icon
swells with mic level. Typing: strokes part for the words and the icons step aside. Thinking (Viewfinder): the chevrons
are two corners of a camera frame; four gradient colour lines finish the frame and chase round it. Reduced motion: one
still icon, state changes only. Other directions explored: `docs/mark-directions.html`.
