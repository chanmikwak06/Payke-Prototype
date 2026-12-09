# Payke product data sources

Payke looks up products for **the United States, South Korea and Japan** through a small server
(`server/`). The server asks every source that fits the barcode, merges their answers, and records which
source each field came from. It never fills a field that no source returned. API keys stay in
`server/.env` on the server and never reach the browser.

## Running it

```bash
node server/index.mjs                # app + API on http://localhost:4193
node --test server/test.mjs          # offline tests (barcodes, merge rules, .env parsing)
node server/check-live.mjs           # live check: which sources answer for 5 sample barcodes (uses quota)
```

It needs Node 18 or later and has no dependencies. Copy `server/.env.example` to `server/.env` and add the
keys you have. Sources without keys are skipped automatically.

The API has three endpoints:

- `GET /api/product/:barcode` returns the merged product, with `fieldSources`, `sources`, `offers`/`prices` and `tried`.
- `GET /api/search?q=…&country=JP|KR|US` searches by name. Results whose barcode was issued in `country` come first.
- `GET /api/health` reports the server's status, along with each source and whether its keys are configured.

The app checks `/api/health` when it starts. If the server is reachable (on the same origin, or on
`localhost:4193` while previewing), the app uses it in two places:

- **Unknown barcodes:** the "Open what we found" button opens a product page built only from the sources' data.
- **Search results:** the "More from open product databases" section.

On GitHub Pages there is no server, so the app looks up barcodes directly in Open Food Facts and Open
Beauty Facts, as before. To use a hosted server, add `<meta name="payke-api" content="https://your-server">`
to `index.html` and list the Pages origin in `ALLOWED_ORIGINS`.

## How a barcode is routed

The GS1 prefix shows **which country issued the barcode**, not where the product was made or sold.

| Prefix | Market | Sources asked |
|---|---|---|
| 450–459, 490–499 | Japan | OFF, OBF, UPCitemdb, + Yahoo! JAPAN, Rakuten (with keys) |
| 880 | South Korea | OFF, OBF, UPCitemdb, + MFDS, Naver (with keys) |
| 000–019, 030–039, 060–139 | United States | USDA, OFF, OBF, UPCitemdb |
| anything else | — | OFF, OBF, UPCitemdb (and Go-UPC if paid) |

**Which source wins each field.** The most trusted source that has the field is used:

| Field | Order of trust |
|---|---|
| Name and brand | Government sources (MFDS, USDA), then the open databases (OFF/OBF), then commercial sources |
| Ingredients and nutrition | USDA, then OFF/OBF |
| Images | OFF/OBF, then shopping sources |
| Prices | Taken only from shopping sources that state a currency. They are listed per offer and summarised as min and median, kept per currency. |

To add a source or a country, write an adapter in `server/sources/` with this shape:

```js
{ id, name, countries, keys, configured(env), lookup(code, ctx), search?(q, ctx) }
```

Then add it to `SOURCES` and `PRIORITY` in `server/catalog.mjs`.

## Sources

Each source was checked on 2026‑12‑09. "Verified" means it was called live from this machine and
returned real data. Sources marked **not verified** were written from the provider's documentation and will be
tested once their keys are added. Run `node server/check-live.mjs` to verify them.

**Working now, no account needed:**

- **Open Food Facts** (global, food)
  - Cost and limit: free, no key. Rate-limited; send a User-Agent.
  - Licence: ODbL 1.0 (attribution, share-alike). Images are CC BY-SA.
  - Status: ✅ verified. Found the JP, US and KR test barcodes.
  - Note: its old `search.pl` now requires login for bots, so the newer `search.openfoodfacts.org` is used for search.
- **Open Beauty Facts** (global, cosmetics)
  - Cost and licence: same as Open Food Facts.
  - Status: ✅ verified. Found Senka Perfect Whip (JP).
- **UPCitemdb** (global, strongest for the US)
  - Cost and limit: free trial endpoint, **100 requests/day per IP, no key**. The paid DEV plan raises the limit.
  - Licence: commercial terms.
  - Status: ✅ verified. Found Diet Coke (US), Tsujiri, Pocari and Shin Ramyun.
  - Note: its price history has no currency, so Payke doesn't use it as a price.
- **USDA FoodData Central** (US, branded food)
  - Cost and limit: free. `DEMO_KEY` allows about 10 calls/hour; a free key from api.data.gov allows 1,000/hour.
  - Licence: public domain (CC0).
  - Status: ✅ verified with `DEMO_KEY`. Found Diet Coke by GTIN-14.

**Need a free account (keys go in `server/.env`):**

- **Yahoo! JAPAN Shopping** (Japan; shopping, prices, JAN search)
  - Cost: free with a Client ID.
  - Licence: Yahoo! JAPAN API terms (show credit; no bulk storage).
  - Status: ⏳ not verified (no key).
- **Rakuten Ichiba** (Japan; shopping, prices)
  - Cost: free with an application ID and access key.
  - Licence: Rakuten Web Service terms (credit link).
  - Status: ⏳ not verified (no key). The 2026 endpoint is used; the old one was retired in May 2026.
- **Naver Shopping** (Korea; shopping, prices)
  - Cost and limit: free with a Client ID and Secret, about 25,000 calls/day.
  - Licence: Naver Open API terms (attribution).
  - Status: ⏳ not verified (no key). Keyword search only, so the barcode is used as the keyword.
- **MFDS Food Safety Korea** (Korea, food)
  - Cost: free with an OpenAPI key.
  - Licence: Korea Open Government Licence.
  - Status: ⏳ not verified (no key). Uses the C005 barcode service; the service ID should be confirmed on first run.

**Paid, off until you approve the cost:**

- **Go-UPC** (global)
  - Cost: from **$74.95/month** for 5,000 calls; 7-day trial.
  - Licence: commercial.
  - Status: ⏸ off. Payke works without it.

## Accounts and keys you need to create

Each account below is free unless marked otherwise. Put the keys in `server/.env`, then run `node server/check-live.mjs`.

1. **USDA FoodData Central:** go to https://fdc.nal.usda.gov/api-key-signup and use your email. Set `FDC_API_KEY`.
   - This replaces the 10-per-hour demo key.
2. **Yahoo! JAPAN:** create a Yahoo! JAPAN ID, then register an app at https://e.developer.yahoo.co.jp/register. Choose the "client-side" type. Set `YAHOO_JP_CLIENT_ID`.
3. **Rakuten:** create a Rakuten ID, then register an app at https://webservice.rakuten.co.jp/. Set `RAKUTEN_APP_ID` and `RAKUTEN_ACCESS_KEY`.
   - If Rakuten asks for a site URL, also set `RAKUTEN_REFERER` to that URL.
4. **Naver:** create a Naver account, then register an app at https://developers.naver.com/apps and add the "검색" (Search) API. Set `NAVER_CLIENT_ID` and `NAVER_CLIENT_SECRET`.
5. **MFDS:** apply at https://www.foodsafetykorea.go.kr/api/ (an OpenAPI key, usually approved the same day). Set `MFDS_KEY`.
6. **Optional, paid:** Go-UPC (`GOUPC_KEY`) and a UPCitemdb paid plan (`UPCITEMDB_KEY`). Only add these if you decide the cost is worth it.

## Limits to know

- **Coverage is uneven.** The open databases are community-edited. Some entries are in another language: for example, Shin Ramyun's categories and ingredients are in Spanish. Some have no photo. Payke shows this data as found and labels it "not checked by Payke".
- **Search can't filter by country.** Neither open database can, so Payke ranks barcodes issued in the visitor's country first instead. Japanese and Korean shopping APIs (once keyed) give better local results.
- **Store prices and stock in "Where to find" are still simulated.** No public API gives per-store shelf stock. Shopping APIs give online prices only.
- **Quotas:** the UPCitemdb trial allows 100/day, and `DEMO_KEY` about 10/hour. The server caches lookups for 24 hours and searches for 6 hours (in memory), and limits each IP to 60 calls a minute.
- **Attribution:** product pages built from live data list their sources. Keep this if the app is published; OFF/OBF and the shopping APIs require it.
