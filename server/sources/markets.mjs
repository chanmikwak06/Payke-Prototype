// Market and paid sources that need the user's own credentials. Each one is skipped until its keys are in server/.env.
// verified: false = written from the provider's documentation; not yet run against the live API (no keys here).
import { clean, digits } from '../util.mjs';

const offer = (price, currency, store, url) => (price > 0 ? { price: Number(price), currency, store: clean(store), url: url || null } : null);

// Go-UPC — paid (Developer plan $74.95/month for 5,000 calls; 7-day trial). Global coverage, good images.
export const goUpc = {
  id: 'goupc', name: 'Go-UPC', homepage: 'https://go-upc.com', license: 'Commercial (paid plan)', cost: 'Paid · from $74.95/month (7-day trial)',
  countries: ['*'], keys: ['GOUPC_KEY'], verified: false,
  configured: env => !!env.GOUPC_KEY,
  async lookup(code, { fetchJson, env }) {
    const d = await fetchJson(`https://go-upc.com/api/v1/code/${code}`, { headers: { Authorization: `Bearer ${env.GOUPC_KEY}` } });
    const p = d?.product;
    if (!p?.name) return null;
    return { source: 'goupc', url: `https://go-upc.com/search?q=${code}`, names: { en: clean(p.name) }, brand: clean(p.brand),
      images: p.imageUrl ? [p.imageUrl] : [], categories: p.category ? [clean(p.category)] : [], ingredientsText: clean(p.ingredients?.text) };
  },
};

// Yahoo! JAPAN Shopping — Item Search v3, searchable by JAN (jan_code). Free with a Yahoo! JAPAN ID Client ID (appid).
export const yahooJp = {
  id: 'yahoojp', name: 'Yahoo! JAPAN Shopping', homepage: 'https://developer.yahoo.co.jp/webapi/shopping/v3/itemsearch.html',
  license: 'Yahoo! JAPAN API terms (attribution required; no bulk storage)', cost: 'Free with a Client ID', countries: ['JP'], keys: ['YAHOO_JP_CLIENT_ID'], verified: false,
  configured: env => !!env.YAHOO_JP_CLIENT_ID,
  async lookup(code, ctx) { return this._q(`jan_code=${digits(code)}`, ctx, code); },
  async search(q, ctx) {
    const r = await this._q(`query=${encodeURIComponent(q)}`, ctx);
    return (r?.hits || []).map(h => ({ source: 'yahoojp', code: h.janCode || null, name: clean(h.name), brand: clean(h.brand?.name), image: h.image?.medium || null, price: h.price, currency: 'JPY' }));
  },
  async _q(param, { fetchJson, env }, code) {
    const d = await fetchJson(`https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?appid=${env.YAHOO_JP_CLIENT_ID}&${param}&results=20&sort=%2Bprice`);
    const hits = d?.hits || [];
    if (!code) return { hits };
    if (!hits.length) return null;
    return { source: 'yahoojp', url: `https://shopping.yahoo.co.jp/search?p=${code}`, names: { ja: clean(hits[0].name) }, brand: clean(hits[0].brand?.name),
      images: hits[0].image?.medium ? [hits[0].image.medium] : [], offers: hits.map(h => offer(h.price, 'JPY', h.seller?.name, h.url)).filter(Boolean) };
  },
};

// Rakuten Ichiba — Item Search (2026 endpoint: applicationId + accessKey). Keyword search; a JAN is used as the keyword.
export const rakuten = {
  id: 'rakuten', name: 'Rakuten Ichiba', homepage: 'https://webservice.rakuten.co.jp/documentation/ichiba-item-search',
  license: 'Rakuten Web Service terms (credit link required)', cost: 'Free with an application ID + access key', countries: ['JP'], keys: ['RAKUTEN_APP_ID', 'RAKUTEN_ACCESS_KEY'], verified: false,
  configured: env => !!(env.RAKUTEN_APP_ID && env.RAKUTEN_ACCESS_KEY),
  async _items(keyword, { fetchJson, env }) {
    const d = await fetchJson(`https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20220601?applicationId=${env.RAKUTEN_APP_ID}&accessKey=${env.RAKUTEN_ACCESS_KEY}&keyword=${encodeURIComponent(keyword)}&format=json&formatVersion=2&hits=20&sort=%2BitemPrice`,
      { headers: env.RAKUTEN_REFERER ? { Referer: env.RAKUTEN_REFERER } : {} });
    return d?.Items || [];
  },
  async lookup(code, ctx) {
    const items = await this._items(digits(code), ctx);
    if (!items.length) return null;
    return { source: 'rakuten', url: `https://search.rakuten.co.jp/search/mall/${code}/`, names: { ja: clean(items[0].itemName) },
      images: items[0].mediumImageUrls?.[0] ? [String(items[0].mediumImageUrls[0]).replace(/\?_ex=.*/, '')] : [],
      offers: items.map(i => offer(i.itemPrice, 'JPY', i.shopName, i.itemUrl)).filter(Boolean) };
  },
  async search(q, ctx) {
    return (await this._items(q, ctx)).map(i => ({ source: 'rakuten', code: null, name: clean(i.itemName), image: i.mediumImageUrls?.[0] || null, price: i.itemPrice, currency: 'JPY' }));
  },
};

// Naver Shopping Search — free with a Naver Developers app (Client ID + Secret), daily quota. Keyword search only.
export const naver = {
  id: 'naver', name: 'Naver Shopping', homepage: 'https://developers.naver.com/docs/serviceapi/search/shopping/shopping.md',
  license: 'Naver Open API terms (attribution; no bulk storage)', cost: 'Free with Client ID + Secret (daily quota)', countries: ['KR'], keys: ['NAVER_CLIENT_ID', 'NAVER_CLIENT_SECRET'], verified: false,
  configured: env => !!(env.NAVER_CLIENT_ID && env.NAVER_CLIENT_SECRET),
  async _items(query, { fetchJson, env }) {
    const d = await fetchJson(`https://openapi.naver.com/v1/search/shop.json?query=${encodeURIComponent(query)}&display=20&sort=asc`,
      { headers: { 'X-Naver-Client-Id': env.NAVER_CLIENT_ID, 'X-Naver-Client-Secret': env.NAVER_CLIENT_SECRET } });
    return d?.items || [];
  },
  async lookup(code, ctx) {
    const items = await this._items(digits(code), ctx);
    if (!items.length) return null;
    return { source: 'naver', url: `https://search.shopping.naver.com/search/all?query=${code}`, names: { ko: clean(items[0].title) }, brand: clean(items[0].brand || items[0].maker),
      images: items[0].image ? [items[0].image] : [], offers: items.map(i => offer(i.lprice, 'KRW', i.mallName, i.link)).filter(Boolean) };
  },
  async search(q, ctx) {
    return (await this._items(q, ctx)).map(i => ({ source: 'naver', code: null, name: clean(i.title), brand: clean(i.brand || i.maker), image: i.image || null, price: Number(i.lprice) || null, currency: 'KRW' }));
  },
};

// MFDS Food Safety Korea — 바코드제품정보 (C005): official product name and maker for Korean food barcodes. Free key from foodsafetykorea.go.kr.
export const mfds = {
  id: 'mfds', name: 'MFDS Food Safety Korea', homepage: 'https://www.foodsafetykorea.go.kr/api/openApiInfo.do',
  license: 'Korea Open Government License (공공누리)', cost: 'Free with an OpenAPI key', countries: ['KR'], keys: ['MFDS_KEY'], verified: false,
  configured: env => !!env.MFDS_KEY,
  async lookup(code, { fetchJson, env }) {
    const d = await fetchJson(`http://openapi.foodsafetykorea.go.kr/api/${env.MFDS_KEY}/C005/json/1/5/BAR_CD=${digits(code)}`);
    const row = d?.C005?.row?.[0];
    if (!row?.PRDLST_NM) return null;
    return { source: 'mfds', url: 'https://www.foodsafetykorea.go.kr', names: { ko: clean(row.PRDLST_NM) }, brand: clean(row.BSSH_NM),
      categories: row.PRDLST_DCNM ? [clean(row.PRDLST_DCNM)] : [] };
  },
};
