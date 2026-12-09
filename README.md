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
| Payke AI answers | **Simulated** | Rules over the product data in `src/data/products.js` (no language model). Answers still cite their sources |
| Photo recognition without a barcode | **Simulated** | Offers "Possible matches" ranked by your interests |
| Store stock, store prices, walk times, map pins | **Simulated** | Illustrative values in `STORES`, copied from the Figma P5 example |
| "For you" insight and "Pairs with this" on the product page | **Simulated** | Built from your alerts and priorities; pairs are a fixed list (`PAIRS`, skincare only) |
| Sign-in / Sync, Help, free-text translation | **Simulated** | Toasts explain |
| UI language | Partial | The language choice drives voice recognition; screens stay in English |

## Product data

Eight real Japanese products, with photos taken from the Figma file. Each field is tagged with its source in `src/data/products.js`.

| Product | JAN | Verified in |
| --- | --- | --- |
| Senka Perfect Whip 120 g | 4550516474568 | Open Beauty Facts |
| Melano CC Medicated Essence 20 mL | 4987241169658 | Open Beauty Facts |
| Skin Aqua Tone Up UV Essence 80 g | 4987241157754 | Open Beauty Facts |
| Pocari Sweat 500 mL | 45019517 | Open Food Facts (ingredients, nutrition) |
| Tsujiri Matcha Milk 200 g | 4901305410197 | Open Food Facts (ingredients, milk + soy allergens) |
| Tokyo Banana 8 pcs | 4534315000029 | Open Food Facts (no ingredient list → "Missing info" state) |
| Biore UV Aqua Rich Essence 70 g | not verified | Found by photo or search only |
| Anessa Perfect UV Milk 60 mL | not verified | Found by photo or search only |

Cosmetic ingredient groups come from the maker's listings or the Figma copy. Prices are the Figma values or
typical Tokyo drugstore prices (guide only). Note: the Figma compare screens call the lavender tube "Skin Aqua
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
- **Photo with no barcode** opens Q3 Possible match (no recognition model).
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
| `src/services/ai.js` | Simulated Payke AI (`ask`, `askAboutProduct`, `buildCompare`). Swap for a real model later; screens read only the returned shape |
| `src/services/device.js` | Camera scanning, voice, speech, barcode lookup |
| `src/store.js` | App state + navigation stack (push / pop / sheet) |
| `assets/` | AI mark layers, icons, product, store and onboarding images exported from Figma |

## Updating from Figma

- **Color, type, radius, glass, timing:** edit the tokens at the top of `src/styles.css`.
- **A component changed:** edit the matching function in `src/components.js`; every screen using it follows.
- **A screen changed:** its file is named after the Figma section; each screen has the frame name in a comment.
- **New product:** add an entry in `PRODUCTS`, drop its photo in `assets/products/`.

Payke AI motion follows the "Payke AI · motion on Home" spec: idle light sweep (1.6 s breath + 0.3 s hold),
listening (strokes part 28 pt, four light bars track mic level), words between the brackets, thinking (only the
glass turns, 0.8 s per quarter with overshoot), and the reduced-motion variants.
