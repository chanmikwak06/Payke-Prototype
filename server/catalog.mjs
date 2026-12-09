// Product catalog: asks every source that applies to a barcode or query, then merges what they return.
// Rules: a field is only filled from a source that returned it (no guessing), and every field records its source.
// Adding a country or source = write an adapter in sources/ and list it in SOURCES (and, if it is regional, its country code).
import { openFoodFacts, openBeautyFacts } from './sources/openfacts.mjs';
import { upcitemdb } from './sources/upcitemdb.mjs';
import { usda } from './sources/usda.mjs';
import { goUpc, yahooJp, rakuten, naver, mfds } from './sources/markets.mjs';
import { countryOf, digits, validGtin, fetchJson, cache } from './util.mjs';

export const SOURCES = [mfds, usda, openFoodFacts, openBeautyFacts, goUpc, yahooJp, rakuten, naver, upcitemdb];
export const COUNTRIES = { JP: 'Japan', KR: 'South Korea', US: 'United States' };

// Which source wins a field when several return it (first = most trusted for that field).
const PRIORITY = {
  name: ['mfds', 'usda', 'off', 'obf', 'goupc', 'upcitemdb', 'yahoojp', 'rakuten', 'naver'],
  brand: ['mfds', 'usda', 'off', 'obf', 'goupc', 'upcitemdb', 'yahoojp', 'naver'],
  size: ['usda', 'off', 'obf', 'upcitemdb'],
  images: ['off', 'obf', 'goupc', 'yahoojp', 'rakuten', 'naver', 'upcitemdb'],
  categories: ['off', 'obf', 'usda', 'mfds', 'goupc', 'upcitemdb'],
  ingredientsText: ['usda', 'off', 'obf', 'goupc'],
  allergens: ['off', 'obf'],
  nutrition: ['usda', 'off', 'obf'],
};
const LANGS = ['en', 'ja', 'ko'];

const applies = (s, country) => s.countries.includes('*') || (country && s.countries.includes(country));
const ctxFor = env => ({ env, fetchJson });

export function merge(code, partials, tried = []) {
  const got = partials.filter(Boolean);
  if (!got.length) return { code, found: false, country: countryOf(code), tried };
  const by = id => got.find(p => p.source === id);
  const pick = (field, ok = v => v != null && (!Array.isArray(v) || v.length)) => {
    for (const id of PRIORITY[field]) { const p = by(id); if (p && ok(p[field])) return [p[field], id]; }
    return [null, null];
  };
  const fieldSources = {};
  const take = (field, key = field) => { const [v, id] = pick(field); if (id) fieldSources[key] = id; return v; };

  // Names per language, each from the most trusted source that has that language.
  const names = {};
  for (const lang of [...LANGS, 'orig']) for (const id of PRIORITY.name) { const v = by(id)?.names?.[lang]; if (v) { names[lang] = { text: v, source: id }; break; } }
  const best = names.en || names.orig || names.ja || names.ko;
  if (best) fieldSources.name = best.source;

  const offers = got.flatMap(p => (p.offers || []).map(o => ({ ...o, source: p.source }))).sort((a, b) => a.price - b.price);
  const prices = {};
  for (const cur of new Set(offers.map(o => o.currency))) {
    const xs = offers.filter(o => o.currency === cur).map(o => o.price);
    prices[cur] = { min: xs[0], median: xs[Math.floor((xs.length - 1) / 2)], count: xs.length };
  }
  return {
    code, found: true, country: countryOf(code),
    name: best?.text || null, names: Object.fromEntries(Object.entries(names).map(([k, v]) => [k, v.text])),
    brand: take('brand'), size: take('size'), images: take('images') || [], categories: take('categories') || [],
    ingredientsText: take('ingredientsText'), allergens: take('allergens') || [], nutrition: take('nutrition'),
    offers, prices, fieldSources,
    sources: got.map(p => { const s = SOURCES.find(x => x.id === p.source); return { id: s.id, name: s.name, url: p.url, license: s.license }; }),
    tried,
  };
}

const lookups = cache(24 * 3600e3), searches = cache(6 * 3600e3);

export async function lookup(code, env) {
  const c = digits(code);
  if (!validGtin(c)) return { code: c, found: false, error: 'Not a valid barcode (check digit)' };
  const hit = lookups.get(c); if (hit) return hit;
  const country = countryOf(c);
  const use = SOURCES.filter(s => s.lookup && s.configured(env) && applies(s, country) && !(s.id === 'usda' && country !== 'US'));
  const ctx = ctxFor(env);
  const results = await Promise.allSettled(use.map(s => s.lookup(c, ctx)));
  const tried = use.map((s, i) => ({ id: s.id, ok: results[i].status === 'fulfilled', found: !!results[i].value, error: results[i].reason?.message }));
  const merged = merge(c, results.map(r => (r.status === 'fulfilled' ? r.value : null)), tried);
  // Don't cache failures caused by a source error (quota, timeout): try again next time.
  return tried.some(t => !t.ok) && !merged.found ? merged : lookups.set(c, merged);
}

export async function search(q, country, env) {
  const query = String(q || '').trim().slice(0, 80);
  if (query.length < 2) return { query, results: [] };
  const key = `${country}|${query.toLowerCase()}`; const hit = searches.get(key); if (hit) return hit;
  const use = SOURCES.filter(s => s.search && s.configured(env) && applies(s, country));
  const ctx = ctxFor(env);
  const results = await Promise.allSettled(use.map(s => s.search(query, ctx)));
  const seen = new Set(); const out = [];
  for (const r of results) for (const item of r.status === 'fulfilled' ? r.value : []) {
    const k = item.code || `${item.source}:${item.name}`;
    if (!item.name || seen.has(k)) continue; seen.add(k); out.push(item);
  }
  // Neither open database can filter by country, so barcodes issued in the visitor's country go first.
  if (country) out.sort((a, b) => (countryOf(b.code) === country) - (countryOf(a.code) === country));
  const res = { query, country: country || null, results: out.slice(0, 24), tried: use.map((s, i) => ({ id: s.id, ok: results[i].status === 'fulfilled' })) };
  return res.tried.some(t => !t.ok) ? res : searches.set(key, res);
}

export const describeSources = env => SOURCES.map(s => ({ id: s.id, name: s.name, countries: s.countries, configured: s.configured(env), keys: s.keys,
  cost: s.cost, license: s.license, lookup: !!s.lookup, search: !!s.search, verified: s.verified }));
