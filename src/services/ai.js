// Payke AI — SIMULATED. No language model is called: answers are built by rules from the product
// data in data/products.js and the traveler's profile, so every answer can name its sources.
// Swap `ask()` / `askAboutProduct()` for a real model call later; screens only read the returned shape.
import { PRODUCTS, CATEGORIES, ALERTS, byId, per10, STORES } from '../data/products.js';
import { yen } from '../lib.js';

const words = s => s.toLowerCase().replace(/[^\p{L}\p{N}¥ ]/gu, ' ').split(/\s+/).filter(Boolean);
const has = (q, ...keys) => keys.some(k => q.includes(k));
const alertLabel = id => ALERTS.find(a => a.id === id)?.label || id;
export const short = p => p.name.replace(/ (Medicated Essence|Perfect UV Milk|Tone Up UV Essence|UV Aqua Rich Essence)$/, '');

const SOURCE_NAMES = { OBF: 'Open Beauty Facts', OFF: 'Open Food Facts', FIGMA: 'Sundrug Online', MAKER: 'Maker listing', GUIDE: 'Guide price' };
const sourcesOf = (ps, extra = []) => {
  const set = new Set();
  ps.forEach(p => Object.values(p.src || {}).forEach(s => set.add(SOURCE_NAMES[s])));
  return [...extra, ...set].filter(Boolean).filter(x => x !== 'Guide price').slice(0, 3);
};

// Rank by the traveler's onboarding interests, then price for "Best value".
function rank(ps, profile) {
  const order = profile.interests || [];
  return [...ps].sort((a, b) => {
    const ia = order.indexOf(a.category), ib = order.indexOf(b.category);
    if ((ia < 0 ? 9 : ia) !== (ib < 0 ? 9 : ib)) return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib);
    return profile.priority === 'value' ? a.price - b.price : 0;
  });
}

// Discovery: a question about what to buy → results / possible match / not sure.
export function ask(question, profile) {
  const q = question.toLowerCase();
  const w = words(question);
  const interestNames = (profile.interests || []).map(id => CATEGORIES.find(c => c.id === id)?.label).filter(Boolean);
  const why = p => {
    const hit = (p.contains || []).filter(a => profile.alerts?.includes(a));
    return hit.length ? `Contains ${hit.map(alertLabel).join(' and ').toLowerCase()}, one of your alerts` : null;
  };
  const results = (ps, summary, extra = []) => ({
    kind: 'results', question, summary, products: rank(ps, profile).map(p => p.id),
    notes: Object.fromEntries(ps.map(p => [p.id, why(p)])), sources: sourcesOf(ps, extra),
  });

  // Description of how something looks, without a name → possible match (Q3) or not sure (Q4).
  const looksQuery = has(q, 'in a tube', 'in a box', 'red box', 'blue ', 'green ', 'yellow ', 'gold ', 'purple', 'pink ', 'posted', 'looks like', 'the one with');
  if (looksQuery) {
    const scored = PRODUCTS.map(p => ({ p, s: p.looks.filter(l => q.includes(l)).length + (q.includes(p.type.toLowerCase()) ? 1 : 0) }))
      .sort((a, b) => b.s - a.s);
    const [best, next] = scored;
    if (best.s >= 2 && best.s > (next?.s || 0)) {
      return { kind: 'possible', question, product: best.p.id,
        summary: `Most likely this one. Several ${best.p.brand.split(' ')[0]} ${best.p.type.toLowerCase()}es look alike, so scan the barcode to be sure.` };
    }
    return { kind: 'unsure', question,
      summary: 'I can’t tell which product that is from a description alone. A photo of the pack, or a screenshot of the post, will tell us.' };
  }
  if (has(q, 'sunscreen', 'spf', 'uv ', ' uv', 'sun ')) {
    const ps = PRODUCTS.filter(p => p.sunscreen);
    const cheapest = [...ps].sort((a, b) => per10(a) - per10(b))[0];
    return results(ps, `Three Japanese sunscreens travelers ask for most. For value, ${short(cheapest)} costs about ${yen(per10(cheapest))} per 10 g. All three are SPF50+ and PA++++.`);
  }
  if (has(q, 'vitamin c', 'serum', 'dark spot', 'spots', 'brighten')) {
    const p = byId('melano-cc');
    const hit = p.contains.filter(a => profile.alerts.includes(a));
    return results([p], `Melano CC is the best-known vitamin C spot serum in Japan.${hit.length ? ` It isn’t the gentlest pick for you: it contains ${hit.map(alertLabel).join(' and ').toLowerCase()}.` : ''}`);
  }
  if (has(q, 'face wash', 'cleanser', 'wash my face', 'foam')) {
    const ps = PRODUCTS.filter(p => p.type === 'Face wash');
    if (has(q, 'fragrance-free', 'fragrance free', 'no fragrance', 'unscented')) {
      return { kind: 'unsure', question, summary: 'None of the face washes Payke knows yet is listed as fragrance-free. Scan one on the shelf and Payke will check it against your alerts.' };
    }
    return results(ps, 'Senka Perfect Whip is the face wash travelers pick up most: thick foam, low price, sold in every drugstore.');
  }
  if (has(q, 'matcha', 'green tea', 'tea')) return results(PRODUCTS.filter(p => p.id === 'tsujiri-matcha-milk'), 'Tsujiri is a 160-year-old Uji tea house; its matcha milk powder is an easy gift that travels well.');
  if (has(q, 'drink', 'thirsty', 'electrolyte', 'hydrat', 'hangover', 'hot day')) return results(PRODUCTS.filter(p => p.category === 'drinks'), 'Pocari Sweat for rehydrating on a long day, and Tsujiri Matcha Milk if you want something to take home.');
  if (has(q, 'gift', 'souvenir', 'snack', 'omiyage', 'bring home', 'friends', 'coworkers')) {
    const budget = (q.match(/¥\s?([\d,]+)|([\d,]+)\s?yen/) || []).slice(1).find(Boolean);
    const max = budget ? Number(budget.replace(/,/g, '')) : Infinity;
    const ps = PRODUCTS.filter(p => ['souvenirs', 'snacks'].includes(p.category) || p.id === 'tsujiri-matcha-milk').filter(p => p.price <= max);
    return results(ps, `Tokyo Banana is the classic Tokyo gift${max < Infinity ? ` and fits under ${yen(max)}` : ''}; Tsujiri matcha milk is a lighter one to pack.`);
  }
  if (has(q, 'travelers', 'traveller', 'popular', 'best seller', 'bestseller', 'pick up', 'must buy', 'must-buy', 'recommend', 'what should i buy', 'trending')) {
    const ps = PRODUCTS.filter(p => !p.sunscreen);
    return results(ps, `Drugstore best-sellers and Tokyo’s classic gift. ${interestNames[0] || 'Skincare'} comes first because you picked it in setup.`, ['Good Luck Trip']);
  }
  // Name match ("tokyo banana", "pocari", "senka", "ポカリ" …)
  const named = PRODUCTS.filter(p => w.some(t => t.length > 2 && (p.name.toLowerCase().includes(t) || p.nameJa.includes(t) || p.brand.toLowerCase().includes(t))));
  if (named.length) {
    const where = has(q, 'where', 'find', 'near', 'buy');
    return results(named, where ? `${short(named[0])} is sold at drugstores and souvenir shops around ${profile.city || 'you'}. Open it to see the nearest store with stock.` : `Here’s what Payke knows about ${named.map(short).join(' and ')}.`);
  }
  // Category words
  const cat = CATEGORIES.find(c => q.includes(c.label.toLowerCase()) || q.includes(c.id));
  if (cat) {
    const ps = PRODUCTS.filter(p => p.category === cat.id);
    if (ps.length) return results(ps, `${cat.label} travelers${profile.city ? ' in ' + profile.city : ''} pick up most.`);
  }
  return { kind: 'unsure', question, summary: 'I don’t have a confident answer for that yet. Try naming the product, scanning its barcode, or taking a photo of the pack.' };
}

// Product questions (07 · Payke AI) → short, honest, sourced.
export function askAboutProduct(question, productId, profile) {
  const p = byId(productId);
  const q = question.toLowerCase();
  const alertsHit = (p.contains || []).filter(a => profile.alerts.includes(a));
  const src = (...s) => s.filter(Boolean);
  const base = { question, productId };

  if (has(q, 'sensitive', 'gentle', 'irritat', 'safe for', 'ok for', 'okay for', 'my skin')) {
    const points = [];
    if (p.contains === null) points.push({ h: 'There’s no ingredient list yet', body: 'Payke can’t check your alerts until the full list is added.' });
    alertsHit.forEach(a => points.push({ h: `It contains ${alertLabel(a).toLowerCase()}`, body: `That’s one of your alerts. ${alertLabel(a)} is a common irritant for sensitive skin.`, alert: a }));
    if (!p.claims?.sensitive) points.push({ h: 'Its listing doesn’t mention sensitive skin', body: `The maker describes it as ${p.describe || p.summary.split('.')[0].replace(/^A /, 'a ').toLowerCase()}; there’s no sensitive-skin claim to rely on.` });
    return { ...base, lead: `Payke can’t promise that. ${['One thing', 'Two things', 'Three things'][points.length - 1] || 'Things'} to know:`, points,
      sources: src(p.ingredientsSource?.split('Source: ')[1] ? `${p.ingredientsSource.split('Source: ')[1]} (ingredients, description)` : 'Maker listing', 'Your alerts'),
      next: [alertsHit.includes('fragrance') ? `Show fragrance-free ${p.type.toLowerCase()}es` : 'Is it tax-free?', 'How do I use it?'] };
  }
  if (has(q, 'how do i use', 'how to use', 'use it', 'directions', 'apply')) {
    if (!p.howTo.length) return { ...base, lead: 'The sources don’t list directions for this one. The package will, and staff can help.', points: [], sources: src(p.ingredientsSource), next: ['Ask staff'] };
    return { ...base, lead: `${p.howTo.length} steps, from the package:`, steps: p.howTo, sources: src(p.howToSource), next: ['Is it OK for sensitive skin?', 'Where can I find it?'] };
  }
  if (!p.price && has(q, 'where', 'find', 'near', 'store', 'buy', 'cheapest', 'price', 'cost', 'worth', 'value', 'expensive', 'cheap')) {
    return { ...base, lead: 'Payke doesn’t have store prices for this one yet. Staff can point you to it.', points: [], sources: src(p.ingredientsSource), next: ['Ask staff'] };
  }
  if (has(q, 'where', 'find', 'near', 'store', 'buy', 'cheapest')) {
    const best = [...STORES].filter(s => s.stock !== 'out').sort((a, b) => a.factor - b.factor)[0];
    return { ...base, lead: `Best price with stock: ${best.name}, ${best.walk} min walk, about ${yen(Math.round(p.price * best.factor))}.`,
      points: [{ h: 'Prices vary by store', body: 'Drugstores are usually cheapest; convenience stores cost more but open late.' }],
      sources: ['Store listings (illustrative in this prototype)'], next: ['Is it tax-free?', 'Ask staff'], action: 'where' };
  }
  if (has(q, 'tax', 'duty')) {
    return { ...base, lead: 'Usually yes at big drugstores, with your passport. Rules and minimums depend on the store.',
      points: [{ h: 'Ask at the counter', body: 'Show staff “免税できますか？” (Is it tax-free?) from Ask staff.' }],
      sources: ['Japan Tourism Agency guidance'], next: ['Ask staff', 'Where can I find it?'] };
  }
  const alertWord = ALERTS.find(a => q.includes(a.label.toLowerCase()) || (a.id === 'alcohol' && q.includes('ethanol')) || (a.id === 'dairy' && has(q, 'milk', 'lactose')));
  if (alertWord || has(q, 'contain', 'ingredient', 'allerg')) {
    if (p.contains === null) return { ...base, lead: 'Payke can’t check that yet: there’s no ingredient list for this one.', points: [], sources: ['Open Food Facts (no ingredients listed)'], next: ['Ask staff', 'How do I use it?'] };
    const id = alertWord?.id;
    const yes = id ? p.contains.includes(id) : p.contains.length > 0;
    return { ...base,
      lead: id ? (yes ? `Yes, it contains ${alertWord.label.toLowerCase()}.` : `${alertWord.label} isn’t on its ingredient list.`) : (yes ? `It contains ${p.contains.map(alertLabel).join(', ').toLowerCase()}.` : 'None of your alert ingredients are listed.'),
      points: p.ingredients.filter(i => !id || i.alert === id).slice(0, 3).map(i => ({ h: i.name, body: i.role })),
      sources: src(p.ingredientsSource), next: ['Is it OK for sensitive skin?', 'How do I use it?'] };
  }
  if (has(q, 'retinol', 'mix', 'together with', 'combine')) {
    return { ...base, lead: 'Payke can’t promise that. Ask a pharmacist at the drugstore counter.',
      points: [{ h: 'Why it matters', body: 'Strong actives used together can irritate skin. The pharmacist can check your exact products.' }],
      sources: ['Your question'], next: ['Ask staff', 'How do I use it?'] };
  }
  if (has(q, 'price', 'cost', 'worth', 'value', 'expensive', 'cheap')) {
    return { ...base, lead: `About ${yen(p.price)} in Tokyo drugstores${per10(p) ? `, roughly ${yen(per10(p))} per 10 ${p.size.includes('mL') ? 'mL' : 'g'}` : ''}.`,
      points: [{ h: 'Guide price', body: 'Prices change by store. Where to find shows nearby prices.' }], sources: ['Guide price'], next: ['Where can I find it?', 'Is it tax-free?'] };
  }
  return { ...base, lead: p.summary, points: p.glance.slice(0, 2).map(([h, body]) => ({ h, body })),
    sources: sourcesOf([p]), next: ['Is it OK for sensitive skin?', 'How do I use it?'] };
}

// Compare (05): criteria change by category; whatever is the same on all collapses to one line.
// C1/C2 rows. kind: text (default) · alert · price · bars (per 10 g or mL, lowest in ink).
export function buildCompare(ids, profile) {
  const ps = ids.map(byId).filter(Boolean);
  const sun = ps.length && ps.every(p => p.sunscreen);
  const hits = profile.alerts.filter(a => ps.some(p => p.contains?.includes(a)));
  const alertRows = hits.length
    ? hits.map(a => ({ label: `${alertLabel(a)} · Your alert`, kind: 'alert', cells: ps.map(p => (p.contains === null ? 'Not listed' : p.contains.includes(a) ? 'Yes' : 'No')) }))
    : [{ label: 'Your alerts', kind: 'alert', cells: ps.map(p => (p.contains === null ? 'Not listed' : 'None')) }];
  const rows = [
    ...(sun ? [{ label: 'Texture', cells: ps.map(p => p.sunscreen.texture) }, { label: 'Water resistance', cells: ps.map(p => p.sunscreen.water) }]
      : [{ label: 'Type', cells: ps.map(p => p.type) }, { label: 'Size', cells: ps.map(p => p.size) }]),
    ...alertRows,
    { label: 'Typical price', kind: 'price', cells: ps.map(p => p.price ?? null) },
    ...(ps.some(per10) ? [{ label: 'Price per 10 g or mL', kind: 'bars', cells: ps.map(per10) }] : []),
    ...(sun ? [{ label: 'Protection', cells: ps.map(p => p.sunscreen.spf) }] : []),
  ];
  const same = rows.filter(r => r.kind !== 'bars' && r.cells.every(c => c === r.cells[0]));
  const diff = rows.filter(r => !same.includes(r));
  let verdict = null;
  const key = sun ? per10 : p => p.price;
  const priced = ps.filter(key);
  if (priced.length >= 2 && profile.priority === 'value') {
    const sorted = [...priced].sort((a, b) => key(a) - key(b));
    const lo = sorted[0], hi = sorted[sorted.length - 1];
    verdict = `For value, your top priority: ${short(lo)} costs about ${yen(key(lo))}${sun ? ' per 10 g' : ''}, ${short(hi)} about ${yen(key(hi))}.${sun && same.some(r => r.label === 'Protection') ? ` Same SPF and PA on all ${ps.length === 3 ? 'three' : 'two'}.` : ''}`;
  } else if (ps.length >= 2 && profile.priority === 'gentle') {
    const clean = ps.filter(p => p.contains && !p.contains.some(a => profile.alerts.includes(a)));
    verdict = clean.length ? `For gentle ingredients: ${clean.map(short).join(' and ')} avoid${clean.length === 1 ? 's' : ''} your alerts.` : 'Every item here contains one of your alerts.';
  }
  return { products: ps, kind: sun ? 'sunscreens' : 'products', same, diff, verdict };
}
