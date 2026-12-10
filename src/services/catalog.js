// Live product data from the Payke server (server/index.mjs), when one is reachable.
// FUNCTIONAL with the server running (it merges Open Food Facts, Open Beauty Facts, UPCitemdb, USDA and any
// keyed sources). Without it (e.g. GitHub Pages) every call returns undefined and the app keeps its built-in data.
import { registerLive } from '../data/products.js';

// Optional hosted API: <meta name="payke-api" content="https://…"> in index.html. Locally the server is same-origin
// (port 4193) or, from the static preview on 4192, localhost:4193.
const candidates = () => [document.querySelector('meta[name="payke-api"]')?.content, '', /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:4193' : null]
  .filter((b, i, a) => b != null && a.indexOf(b) === i);
let base, missedAt = 0; // base: undefined = not probed yet, null = no server (probed again after 5 s, so a server started later is found)
export async function apiBase() {
  if (base != null || (base === null && Date.now() - missedAt < 5000)) return base; // '' = same origin
  for (const b of candidates()) {
    try { const r = await fetch(`${b}/api/health`, { signal: AbortSignal.timeout(1500) }); if (r.ok && (await r.json()).ok) return (base = b); } catch { /* next */ }
  }
  missedAt = Date.now();
  return (base = null);
}
const get = async path => { const b = await apiBase(); if (b == null) return undefined; const r = await fetch(b + path, { signal: AbortSignal.timeout(12000) }); return r.ok ? r.json() : null; };

export const COUNTRY = { Japan: 'JP', 'South Korea': 'KR', Korea: 'KR', 'United States': 'US', USA: 'US' };

/** Merged product for a barcode: object, null (not found anywhere), or undefined (no server). */
export async function lookupProduct(code) {
  try { const m = await get(`/api/product/${code}`); return m === undefined ? undefined : m?.found ? m : null; } catch { return undefined; }
}
/** Products with a barcode that match a query (so each can be opened). undefined = no server. */
export async function searchProducts(q, country) {
  try { const r = await get(`/api/search?q=${encodeURIComponent(q)}${country ? `&country=${country}` : ''}`); return r === undefined ? undefined : (r?.results || []).filter(x => x.code); } catch { return undefined; }
}

// Alert words matched in the source's own ingredient / allergen list (Payke's ids from ALERTS).
const ALERT_WORDS = {
  fragrance: /fragrance|parfum|perfume|香料|향료/i, alcohol: /\balcohol\b|ethanol|エタノール|에탄올/i, parabens: /paraben|パラベン|파라벤/i,
  gluten: /gluten|wheat|barley|\brye\b|小麦|밀/i, nuts: /peanut|almond|walnut|cashew|hazelnut|pistachio|\bnuts?\b|落花生|ナッツ|땅콩/i,
  dairy: /\bmilk|lactose|whey|casein|butter|cream|乳|우유/i, pork: /\bpork|gelatin|lard|豚|돼지/i, soy: /\bsoy|soya|大豆|대두/i,
};
const ALLERGEN_TAGS = { milk: 'dairy', gluten: 'gluten', nuts: 'nuts', peanuts: 'nuts', soybeans: 'soy' };
const CATEGORY = [[/beverage|drink|tea|coffee|soda|water/i, 'drinks'], [/snack|confection|biscuit|cake|chocolate|candy|noodle/i, 'snacks'],
  [/sunscreen|cleans|skin|face|serum|lotion|cosmetic|beauty/i, 'skincare'], [/medicine|supplement|pharma/i, 'medicine']];
const NAMES = { off: 'Open Food Facts', obf: 'Open Beauty Facts', upcitemdb: 'UPCitemdb', usda: 'USDA FoodData Central', goupc: 'Go-UPC', yahoojp: 'Yahoo! JAPAN Shopping', rakuten: 'Rakuten', naver: 'Naver Shopping', mfds: 'MFDS Food Safety Korea' };
const cap = s => s && s[0].toUpperCase() + s.slice(1);

/** Server result → the app's product shape, using only what the sources returned. Registered so screens can open it. */
// A Payke AI pick with no database entry: a product page from Claude's recommendation alone, marked not verified.
// `name` already carries the brand (RecCard adds it). No ingredients, so the page says Payke can't check alerts; a photo only when a database had one.
const FROM = { JP: 'Japan', KR: 'Korea', US: 'USA' };
export function aiProduct(it) {
  const name = it.name, slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const p = {
    id: `ai-${slug}`, live: true, ai: true, jan: null, name, nameJa: '', brand: it.brand || null,
    category: it.category || 'other', type: 'Product', sub: it.why || '', size: '', price: null, priceNote: null,
    image: it.live?.image || it.photo?.url || null,
    summary: it.why ? `${it.why.replace(/\.?$/, '.')}` : `${name}.`,
    glance: [['Brand', it.brand], ['From', FROM[it.country]], it.check && ['Check', it.check]].filter(x => x && x[1]),
    tags: [it.brand].filter(Boolean), contains: null, ingredients: null, ingredientsSource: '', howTo: [], howToSource: '',
    sources: [{ name: 'Payke AI pick (Claude’s general knowledge)' }, ...(it.photo ? [{ name: `photo from Wikipedia, “${it.photo.title}”` }] : [])],
  };
  registerLive(p);
  return p;
}

export function toLocal(m) {
  const text = m.ingredientsText || '';
  const parts = text ? text.split(/,(?![^()]*\))|、|;/).map(s => s.trim().replace(/\.$/, '')).filter(Boolean).slice(0, 40) : null;
  const fromAllergens = (m.allergens || []).map(a => ALLERGEN_TAGS[a]).filter(Boolean);
  const contains = parts || fromAllergens.length ? [...new Set([...Object.keys(ALERT_WORDS).filter(id => ALERT_WORDS[id].test(text)), ...fromAllergens])] : null;
  const cats = (m.categories || []).join(' ');
  const type = cap(m.categories?.at(-1)) || 'Product';
  const n = m.nutrition;
  const via = id => NAMES[id] || id;
  const p = {
    id: `live-${m.code}`, live: true, jan: m.code, janVerified: via(m.fieldSources?.name),
    name: m.name, nameJa: m.names?.ja || '', brand: m.brand || null,
    category: CATEGORY.find(([re]) => re.test(cats))?.[1] || 'other', type, sub: type, size: m.size || '',
    price: m.prices?.JPY?.median || null, priceNote: m.prices?.JPY ? `median of ${m.prices.JPY.count} listings` : null,
    image: m.images?.[0] || null,
    summary: [m.brand && `${type} by ${m.brand}.`, `From ${m.sources.map(s => s.name).join(', ')}.`].filter(Boolean).join(' '),
    glance: [['Brand', m.brand], ['Size', m.size], n?.energyKcal != null && ['Energy', `${Math.round(n.energyKcal)} kcal / ${n.per}`], n?.sugars != null && ['Sugars', `${n.sugars} g / ${n.per}`], ['Barcode', m.code]]
      .filter(x => x && x[1]),
    tags: [m.brand, m.size].filter(Boolean),
    contains,
    ingredients: parts ? parts.map(name => ({ name, role: '', alert: Object.keys(ALERT_WORDS).find(id => ALERT_WORDS[id].test(name)) })) : null,
    ingredientsSource: m.fieldSources?.ingredientsText ? `Source: ${via(m.fieldSources.ingredientsText)} · not checked by Payke` : '',
    howTo: [], howToSource: '',
    sources: m.sources,
  };
  registerLive(p);
  return p;
}
