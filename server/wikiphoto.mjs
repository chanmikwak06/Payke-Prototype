// A photo for Payke AI picks that no product database has: the lead image of a Wikipedia article whose title IS the
// product (English by name, Japanese by the name on the pack). Free, no key. Never a company, a category or a logo, so a
// pick with no article of its own simply has no photo. Wikipedia images need credit: the article title comes back with it.
// Polite use: one request per language for all picks (exact titles, Wikipedia follows redirects), never in parallel.

const UA = 'PaykePrototype/0.1 (local prototype)';
const cache = new Map(); // item key → photo | null (a real answer; refused requests are not remembered)
const tight = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s*[(（][^)）]*[)）]\s*/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const keyOf = it => `${it.brand}|${it.name}|${it.nameJa || ''}`;

/** Does this article title name the product itself? (exported for tests) */
export function titleFits(title, { name, brand, nameJa, brandJa }, lang) {
  const t = tight(title);
  if (lang === 'ja') return t.length >= 3 && !!nameJa && t === tight(nameJa) && !tight(brandJa).includes(t); // exact only
  const b = tight(brand);
  const ts = t.replace(/s$/, ''); // "Cup Noodles" for Cup Noodle
  return ts.length >= 4 && [tight(name), b + tight(name)].some(c => c.startsWith(ts)) && !b.includes(ts); // "Hi-Chew" for Hi-Chew Assorted, not "Morinaga"
}

// The article's one-line description must say it is a product people buy (a "Koala" or "Buldak" article is an animal or a dish).
const GOODS = { en: /\b(brand|candy|confection\w*|snack|chocolate|biscuit|cookie|gum|drink|beverage|soda|milk|tea|coffee|noodles?|ramen|cosmetic\w*|skin ?care|lotion|sunscreen|product|sweets?|cracker|chips?|jelly|gumm\w*|water|beer|sake)\b/i,
  ja: /菓子|飲料|ドリンク|麺|化粧|スキンケア|ブランド|商品|食品|飴|ガム|チョコ|グミ|スナック/ };
const NOT_GOODS = { en: /\b(dish|cuisine|recipe|animal|species|company|corporation|city|person)\b/i, ja: /料理|企業|会社/ };
export const descFits = (desc, lang) => !!desc && GOODS[lang].test(desc) && !NOT_GOODS[lang].test(desc);

// Titles to try for one pick: the name and its shorter forms ("Hi-Chew Assorted" → "Hi-Chew"), with and without the brand.
const enTitles = it => { const w = String(it.name).split(/\s+/).filter(Boolean);
  return [`${it.brand} ${it.name}`, ...w.map((_, i) => w.slice(0, w.length - i).join(' '))].map(s => s.trim()).filter(s => s.length >= 4); };
const jaTitles = it => (it.nameJa ? [it.nameJa.replace(/\s+/g, ''), it.nameJa.split(/\s+/)[0]] : []);

// One request: { asked title → { title, desc, url } } for titles that are real articles with a free lead photo (JPG).
async function lookup(lang, titles) {
  if (!titles.length) return {};
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|description&piprop=thumbnail&pithumbsize=400&titles=${encodeURIComponent(titles.slice(0, 50).join('|'))}`;
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`Wikipedia ${r.status}`); // throttled or down: not an answer
  const q = (await r.json())?.query || {};
  const to = {}; for (const m of [...(q.normalized || []), ...(q.redirects || [])]) to[m.from] = m.to;
  const pages = Object.fromEntries(Object.values(q.pages || {}).map(p => [p.title, p]));
  const out = {};
  for (const asked of titles) {
    let t = asked; for (let i = 0; i < 3 && to[t]; i++) t = to[t];
    const p = pages[t];
    if (p?.thumbnail?.source && /\.jpe?g(\?|$)/i.test(p.thumbnail.source) && !/logo|로고|ロゴ/i.test(decodeURIComponent(p.thumbnail.source))) /* photos are JPG; logos are PNG, SVG or named so */ out[asked] = { title: p.title, desc: p.description, url: p.thumbnail.source.replace(/\?utm_.*$/, '') };
  }
  return out;
}

/** Photos for several picks at once: an array of { url, title, page } | null, in the same order. */
export async function wikiPhotos(items) {
  const todo = items.filter(it => !cache.has(keyOf(it)));
  if (todo.length) {
    try {
      const en = await lookup('en', [...new Set(todo.flatMap(enTitles))]);
      const ja = await lookup('ja', [...new Set(todo.flatMap(jaTitles))]);
      for (const it of todo) {
        const first = (lang, found, titles) => { const f = titles.map(t => found[t]).find(f => f && titleFits(f.title, it, lang) && descFits(f.desc, lang)); return f && { lang, ...f }; };
        const f = first('en', en, enTitles(it)) || first('ja', ja, jaTitles(it));
        cache.set(keyOf(it), f ? { url: f.url, title: f.title, page: `https://${f.lang}.wikipedia.org/wiki/${encodeURIComponent(f.title.replace(/ /g, '_'))}` } : null);
      }
    } catch { /* refused or offline: no photos this time, ask again next time */ }
  }
  return items.map(it => cache.get(keyOf(it)) ?? null);
}
