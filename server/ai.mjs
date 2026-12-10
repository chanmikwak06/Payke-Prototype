// Payke AI: a real Claude model, grounded in Payke's product data and the open product databases.
// Model access, in order:
//   1. ANTHROPIC_API_KEY in server/.env → Anthropic Messages API (pay per use; needed to host Payke for other people)
//   2. otherwise the local `claude` CLI, signed in with your Claude subscription (`claude auth login`); personal use only
// Rules the model gets, and the server enforces: products only from the candidates we pass in, facts only from their data,
// anything else is marked basis "ai" so the app can label it as a suggestion. The browser never sees a key.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRODUCTS, ALERTS, CATEGORIES, PRIORITIES, prioritiesOf } from '../src/data/products.js';
import { search as catalogSearch } from './catalog.mjs';
import { wikiPhotos } from './wikiphoto.mjs';

// Sonnet: Haiku answered follow-ups like "cheaper alternative?" poorly and was only ~2 s faster.
const CLI_MODEL = 'sonnet', API_MODEL = 'claude-sonnet-5-5';
const EMPTY_DIR = mkdtempSync(join(tmpdir(), 'payke-ai-')); // CLI runs here so no project files or CLAUDE.md shape its answers

export const aiProvider = env => (env.ANTHROPIC_API_KEY ? 'api' : 'cli');

/* ---------- model call ---------- */
async function callModel({ system, text, image }, env) {
  const content = [...(image ? [{ type: 'image', source: { type: 'base64', media_type: image.type, data: image.data } }] : []), { type: 'text', text }];
  return aiProvider(env) === 'api' ? callApi(system, content, env) : callCli(system, content, env);
}

async function callApi(system, content, env) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(Number(env.PAYKE_AI_TIMEOUT_MS) || 30e3),
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.PAYKE_AI_MODEL || API_MODEL, max_tokens: 1200, system, messages: [{ role: 'user', content }] }),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`Model API ${r.status}: ${d?.error?.message || 'error'}`);
  return d.content.filter(b => b.type === 'text').map(b => b.text).join('');
}

// Variables a parent Claude Code session sets would point the child at that session; drop them (a setup-token stays).
const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => k === 'CLAUDE_CODE_OAUTH_TOKEN' || !/^(CLAUDECODE|CLAUDE_CODE_|ANTHROPIC_BASE_URL)/.test(k)));
function callCli(system, content, env) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', env.PAYKE_AI_MODEL || CLI_MODEL, '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence',
      '--system-prompt', system, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'];
    const p = spawn(env.CLAUDE_BIN || 'claude', args, { cwd: EMPTY_DIR, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    // The model usually answers in 3–9 s; past 30 s the app's built-in answer serves the shopper better than waiting.
    const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('Model timed out')); }, Number(env.PAYKE_AI_TIMEOUT_MS) || 30e3);
    p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (err += d));
    p.on('error', e => { clearTimeout(timer); reject(new Error(e.code === 'ENOENT' ? 'Claude CLI not installed' : e.message)); });
    p.on('close', () => {
      clearTimeout(timer);
      // stream-json: one JSON event per line; the last one, type "result", holds the answer.
      let r; try { r = out.trim().split('\n').map(l => JSON.parse(l)).findLast(e => e.type === 'result'); } catch { /* below */ }
      if (!r) return reject(new Error(`Claude CLI: ${(err || out).slice(0, 200)}`));
      if (r.is_error) return reject(new Error(/log ?in/i.test(r.result) ? 'Claude CLI is not signed in: run `claude auth login`' : `Claude CLI: ${r.result}`));
      resolve(r.result);
    });
    p.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n');
  });
}

// The model answers with one JSON object; take it even if it wrapped it in prose or a code fence.
export function parseJson(s) {
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Model gave no JSON');
  return JSON.parse(s.slice(a, b + 1));
}

/* ---------- context ---------- */
const alertLabel = id => ALERTS.find(a => a.id === id)?.label || id;
// What the model may say about a product: only these fields, all from Payke's data or the open databases.
export const compact = p => p && ({
  id: p.id, name: p.name, nameJa: p.nameJa || undefined, brand: p.brand || undefined, type: p.type, category: p.category, size: p.size || undefined,
  guidePriceYen: p.price || undefined, priceNote: p.price ? p.priceNote || 'typical Tokyo price, not live' : 'no price in the sources',
  summary: p.summary, facts: p.glance?.length ? Object.fromEntries(p.glance) : undefined,
  alertIngredients: p.contains === null ? 'no ingredient list in the sources' : (p.contains || []).map(alertLabel),
  ingredients: p.ingredients?.map(i => (i.role ? `${i.name} (${i.role})` : i.name)).slice(0, 30), ingredientsSource: p.ingredientsSource || undefined,
  howTo: p.howTo?.length ? p.howTo : undefined, howToSource: p.howToSource || undefined,
  sunscreen: p.sunscreen || undefined, sensitiveSkinClaim: p.claims?.sensitive ?? undefined,
  sources: p.live ? p.sources?.map(s => s.name) : undefined,
});

function contextBlock(ctx = {}) {
  const pr = ctx.profile || {};
  return JSON.stringify({
    traveler: {
      language: pr.language || 'English', shoppingIn: [pr.city, pr.country].filter(Boolean).join(', ') || 'Japan', tripDates: pr.dates,
      interests: (pr.interests || []).map(id => CATEGORIES.find(c => c.id === id)?.label || id),
      avoidIngredients: (pr.alerts || []).map(alertLabel), priorities: prioritiesOf(pr).map(id => PRIORITIES.find(x => x.id === id)?.label || id),
    },
    savedList: ctx.saved?.slice(0, 12), recentlyViewed: ctx.recent?.slice(0, 8), conversationNewestFirst: ctx.conversation?.slice(0, 6),
  });
}

const RULES = `You are Payke AI: a knowledgeable, friendly shopping assistant for travelers in Japan, South Korea and the United States.
You know these markets well: drugstores, konbini, Don Quijote, Olive Young, Daiso, department-store food halls, the classic gifts, popular and seasonal products.
How to answer:
- Answer the question directly and helpfully, like a well-informed local friend. Recommend real, specific products (brand + product) people can actually find.
- Use Payke's checked products when they fit, but never limit yourself to them, and never talk about "our list", "the data" or "the database".
- Reply in the language the traveler writes in (if unclear, traveler.language). Keep it short: shoppers read on a phone in a store.
- Use the profile (interests, ingredients to avoid, priorities, where they are) and the conversation. Don't ask for things you already know; ask one follow-up only if the request is truly ambiguous.
- For open requests, prefer products without the traveler's avoided ingredients. Mention an avoided ingredient only where it plausibly applies (fragrance in cosmetics; alcohol in skincare or liquor-filled sweets; dairy, nuts, gluten, pork, soy in food). No generic "check the label" lines on every item.
- Just recommend; don't explain what you left out or what you checked, and never mention "my list", "checked products" or "general knowledge": the app labels sources.
- You may say a product is generally cheaper, mid-range or premium (no numbers unless from Payke's checked products).
- Say the traveler saved, viewed or asked about something only if it is in savedList, recentlyViewed or the conversation.
- "it", "this", "these", "cheaper", "the first one" refer to the products in the NEWEST conversation turn (conversationNewestFirst[0]).
Honesty:
- Never invent prices, ingredient lists, reviews, ratings, stock, store locations, or safety claims. Prices and ingredients may be stated only when they come from Payke's checked products (say "about" for prices).
- From general knowledge you may name products, what they are for, and how the maker positions them ("sold as fragrance-free", "made for sensitive skin"); the app labels these as unverified. If an avoided ingredient might be present, tell them to check the label.
- You can't see live trends, stock or prices: for "trending" or "now" questions, give products known to be popular and say so briefly.
- Medical or safety questions: don't promise; send them to a pharmacist.
- Output exactly one JSON object, no prose around it.`;

/* ---------- tasks ---------- */
const COUNTRY_CODE = { Japan: 'JP', 'South Korea': 'KR', Korea: 'KR', 'United States': 'US' };
const CATS = CATEGORIES.map(c => c.id);

// Does an open-database hit really name the product Claude recommended? Brand must match, and most of the product words.
const norm = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
export function sameProduct(item, hit) {
  const hay = norm(`${hit.brand || ''} ${hit.name || ''}`), tight = hay.replace(/ /g, '');
  const brand = norm(item.brand).split(' ').filter(w => w.length > 1 && !/^(japan|korea|usa|co|inc|ltd|corp|the)$/.test(w)); // "Nestlé Japan" → nestle
  const words = norm(item.name).split(' ').filter(w => w.length > 2 && !brand.includes(w));
  const has = w => hay.split(' ').includes(w) || tight.includes(w);
  const extra = hay.split(' ').filter(w => w.length > 2 && !words.includes(w) && !brand.some(b => w.includes(b) || b.includes(w))).length;
  return brand.length > 0 && (has(brand.join('')) || brand.some(w => w.length > 2 && has(w))) && words.length > 0 && words.every(has) && extra <= 2; // a variant ("Pocky panda wheat cracker") is not the product
}
// Same, for a Japanese shop listing (Yahoo! JAPAN titles are Japanese and carry pack sizes and set counts): every word of
// the name Claude gave as printed on the pack, and its Japanese brand when given, appear in the listing.
const normJa = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s・･()（）【】\[\]「」『』/／,，、。]+/g, ' ')  /* keeps ー: スーパー */.trim();
export function sameProductJa(item, hit) {
  if (!item.nameJa || !hit?.name) return false;
  const hay = normJa(`${hit.brand || ''} ${hit.name}`).replace(/ /g, '');
  const words = normJa(item.nameJa).split(' ').filter(Boolean);
  const brand = normJa(item.brandJa).replace(/ |製菓|製薬|食品|乳業|株式会社|\(株\)/g, ''); // 森永製菓 → 森永, as shop titles shorten it
  return words.length > 0 && words.every(w => hay.includes(w)) && (!brand || hay.includes(brand));
}
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

// Claude's recommended items → cards. Payke's own products by id; others grounded in the open databases (real photo,
// barcode, ingredients) when there's a sure match, else kept as Claude's unverified pick.
// lookup false = shape only (the app grounds them right after showing the answer, task "ground").
async function ground(list, ids, env, lookup = true) {
  const raw = (Array.isArray(list) ? list : []).filter(x => x?.name).slice(0, 6);
  return Promise.all(raw.map(async x => {
    const ref = x.ref || x.id;
    const base = { name: String(x.name).slice(0, 120), brand: String(x.brand || '').slice(0, 60), nameJa: x.nameJa ? String(x.nameJa).slice(0, 60) : undefined, brandJa: x.brandJa ? String(x.brandJa).slice(0, 30) : undefined, category: CATS.includes(x.category) ? x.category : 'other', why: String(x.why || '').slice(0, 200), check: x.check ? String(x.check).slice(0, 120) : '', country: ['JP', 'KR', 'US'].includes(x.country) ? x.country : undefined };
    if (ref && ids.has(ref)) return { ...base, id: ref, source: 'payke' };
    if (!lookup) return { ...base, source: 'ai', pending: true };
    const r = await within(catalogSearch(`${base.brand} ${base.name}`.trim().slice(0, 80), x.country || null, env).catch(() => null), 5000);
    let hit = r?.results?.find(h => h.code && sameProduct(base, h));
    if (!hit && base.nameJa && env.YAHOO_JP_CLIENT_ID) { // Japanese products: the Yahoo! JAPAN Shopping listing by the name on the pack
      const j = await within(catalogSearch(`${base.brandJa || ''} ${base.nameJa}`.trim().slice(0, 80), 'JP', env).catch(() => null), 5000);
      hit = j?.results?.find(h => h.code && h.image && sameProductJa(base, h));
    }
    return hit ? { ...base, source: 'db', live: hit } : { ...base, source: 'ai' };
  })).then(async out => { // no database has them: a Wikipedia photo, only from each product's own article (one batched request)
    const bare = out.filter(i => (i.source === 'ai' && !i.pending) || (i.source === 'db' && !i.live.image)); // and database matches with no photo
    const photos = bare.length ? (await within(wikiPhotos(bare), 6000)) || [] : [];
    bare.forEach((i, n) => { if (photos[n]) i.photo = photos[n]; });
    return out;
  });
}

// A request in natural language → recommended products, each marked by how far Payke can vouch for it:
// 'payke' (Payke's checked data) · 'db' (Claude's pick, matched to a real open-database entry) · 'ai' (Claude's knowledge only).
async function searchTask({ q, ctx }, env) {
  const focus = (ctx?.focus || []).filter(p => p && !PRODUCTS.some(x => x.id === p.id));
  const checked = [...PRODUCTS, ...focus].map(compact);
  const text = `Context: ${contextBlock(ctx)}
Today: ${new Date().toISOString().slice(0, 10)}
${ctx?.focus?.length ? `The traveler is looking at: ${ctx.focus.map(p => p.name).join(', ')}.\n` : ''}Payke's checked products (verified data): ${JSON.stringify(checked)}

Traveler: ${q}

Return {"kind":"results"|"unsure","summary":"2–3 sentences that answer directly and naturally","items":[{"ref":"<id of one of Payke's checked products, only if it is that exact product>","name":"product name as sold, in English","brand":"brand","category":"${CATS.join('|')}|other","country":"JP|KR|US (where it's from)","nameJa":"for products sold in Japan: the Japanese name printed on the pack of exactly this product (same flavor or variant), without brand or size; omit if unsure","brandJa":"the brand in Japanese as on the pack, if Japanese; else omit","why":"≤ 14 words: why it fits this traveler","check":"only if a real concern for this traveler: ≤ 10 words"}],"next":["2–3 short follow-up questions this traveler might ask next"]}.
Recommend 3–6 items, best first, that truly answer the request; respect any budget (only Payke's checked products have known prices, so for others don't state a price). Use "unsure" with no items only when no product could answer it (then say what would help).`;
  const out = parseJson(await callModel({ system: RULES, text }, env));
  const items = await ground(out.items, new Set(checked.map(c => c.id)), env, false);
  return {
    kind: items.length ? 'results' : 'unsure', summary: String(out.summary || ''), items,
    next: (out.next || []).map(String).slice(0, 3),
    sources: [...new Set([items.some(i => i.source === 'payke') && 'Payke product data', ...items.filter(i => i.source === 'db').map(i => SOURCE_NAMES[i.live.source] || i.live.source),
      items.some(i => i.source === 'ai') && 'Claude’s general knowledge (not verified)'].filter(Boolean))],
  };
}
const SOURCE_NAMES = { off: 'Open Food Facts', obf: 'Open Beauty Facts', upcitemdb: 'UPCitemdb', usda: 'USDA FoodData Central', yahoojp: 'Yahoo! JAPAN Shopping', rakuten: 'Rakuten', naver: 'Naver Shopping', mfds: 'MFDS' };

// A question about one product → { lead, points[{h, body, basis, alert}], steps, next, sources }
async function productTask({ q, product, ctx }, env) {
  const p = compact(product);
  const text = `Context: ${contextBlock(ctx)}
Product data: ${JSON.stringify(p)}

Question about this product: ${q}

Return {"lead":"one direct answer sentence","points":[{"h":"short heading","body":"one or two sentences","basis":"data"|"ai","alert":"<one of ${ALERTS.map(a => a.id).join('|')} if this point is about an ingredient the traveler avoids>"}],"steps":["only for how-to questions: the steps from howTo, translated"],"next":["2–3 short follow-up questions the traveler might ask next"],"items":[{"ref":"<id from Payke's checked products, if that exact product>","name":"","brand":"","category":"${CATS.join('|')}|other","country":"JP|KR|US","nameJa":"Japanese pack name, for products sold in Japan","brandJa":"Japanese brand, if Japanese","why":"≤ 14 words"}]}.
"items": only when they ask for alternatives, cheaper options, similar products or what goes with it: 2–4 real products; otherwise omit. Payke's checked products: ${JSON.stringify(PRODUCTS.filter(x => x.id !== product.id).map(x => ({ id: x.id, name: x.name, type: x.type, guidePriceYen: x.price, avoid: x.contains })))}
basis "data" = stated in the product data; "ai" = your general knowledge or advice (keep these few and cautious). At most 3 points. Omit "steps" unless asked how to use it.
If they ask where to buy it or about stock: Payke has no live store stock; say it's sold where the product data suggests only if stated, otherwise suggest drugstores/konbini generally as basis "ai", and include "Where can I find it?" in next.`;
  const out = parseJson(await callModel({ system: RULES, text }, env));
  const points = (out.points || []).slice(0, 3).map(x => ({ h: String(x.h || ''), body: String(x.body || ''), basis: x.basis === 'data' ? 'data' : 'ai', alert: x.basis === 'data' && ALERTS.some(a => a.id === x.alert) ? x.alert : undefined }));
  // Sources come from the product data itself, never from the model's wording.
  const named = s => s && (s.includes('Source: ') ? s.split('Source: ')[1].replace(/ · not checked by Payke$/, '')
    : s.replace(/^(Summarized|Translated|Key ingredients) from (the )?/i, '').replace(/^./, c => c.toUpperCase()));
  const items = out.items?.length ? await ground(out.items, new Set(PRODUCTS.map(x => x.id)), env) : undefined;
  const sources = [...new Set([named(product.ingredientsSource), out.steps?.length && named(product.howToSource), items?.some(i => i.source === 'ai') && 'Claude’s general knowledge (not verified)', ...(product.live ? (product.sources || []).map(x => x.name) : []),
    points.some(x => x.alert) && 'Your alerts'].filter(Boolean))];
  return {
    lead: String(out.lead || ''), points, steps: Array.isArray(out.steps) && out.steps.length ? out.steps.map(String).slice(0, 8) : undefined,
    next: (out.next || []).map(String).slice(0, 3), sources: sources.length ? sources : ['Payke product data'],
    suggested: points.some(x => x.basis === 'ai'),
    items,
  };
}

// Compare → { verdict, pick }
async function compareTask({ products, ctx }, env) {
  const ps = products.map(compact);
  const text = `Context: ${contextBlock(ctx)}
Products being compared: ${JSON.stringify(ps)}

Return {"verdict":"≤ 2 sentences: the meaningful difference and which one suits THIS traveler better, citing their priorities or ingredients to avoid","pick":"<id or null>"}.
Use only the data given; if prices are missing, don't compare prices.`;
  const out = parseJson(await callModel({ system: RULES, text }, env));
  return { verdict: String(out.verdict || ''), pick: ps.some(p => p.id === out.pick) ? out.pick : null };
}

// Photo of a pack (no barcode found) → { kind: 'possible', product | live, summary } or { kind: 'unsure', summary }
async function photoTask({ image, ctx }, env) {
  const cands = PRODUCTS.map(p => ({ id: p.id, name: p.name, nameJa: p.nameJa, brand: p.brand, looks: p.looks }));
  const text = `Context: ${contextBlock(ctx)}
Payke's checked products: ${JSON.stringify(cands)}

Identify the product in this photo from the brand and name printed on the pack. Return {"seen":"brand and product name as printed (romanized), or empty","search":"3–6 search keywords (brand + product, English or Japanese as printed)","short":"2–3 words: brand + the main product word, in English (e.g. Kit Kat matcha)","id":"<id from the list if it is clearly that exact product, else null>","confidence":"high"|"medium"|"low","summary":"one short sentence for the traveler naming what you see on the pack; don't mention lists, keywords or data"}.
Don't guess: if you can't read the pack, use confidence "low" and say what photo would help.`;
  const out = parseJson(await callModel({ system: RULES, text, image }, env));
  const summary = String(out.summary || '');
  if (out.id && PRODUCTS.some(p => p.id === out.id) && out.confidence !== 'low') return { kind: 'possible', product: out.id, summary, confidence: out.confidence };
  if (out.search && out.confidence !== 'low') {
    const country = COUNTRY_CODE[ctx?.profile?.country] || null;
    for (const q of [...new Set([out.search, out.short].filter(Boolean).map(String))]) { // exact words first, then the short form the databases match more often
      const r = await catalogSearch(q, country, env).catch(() => ({ results: [] }));
      const hit = r.results.find(x => x.code);
      if (hit) return { kind: 'possible', live: hit, seen: out.seen, summary: `${summary} Closest match in the open product databases below; scan the barcode to be sure.`, confidence: 'low' };
    }
  }
  return { kind: 'unsure', seen: out.seen || '', summary: summary || 'I can’t tell which product this is from the photo. Try the barcode, or a closer shot of the front.' };
}

// Second step of a search: match the model's own picks to open-database entries (photo, barcode) while the answer is on screen.
async function groundTask({ items, ctx }, env) {
  const focus = (ctx?.focus || []).map(p => p?.id).filter(Boolean);
  const out = await ground(items, new Set([...PRODUCTS.map(p => p.id), ...focus]), env);
  return { items: out, sources: [...new Set([...out.filter(i => i.source === 'db').map(i => SOURCE_NAMES[i.live.source] || i.live.source), ...(out.some(i => i.photo) ? ['Wikipedia (photos)'] : [])])] };
}

const TASKS = { search: searchTask, product: productTask, compare: compareTask, photo: photoTask, ground: groundTask };

/** Validates the request (it comes from the browser) and runs the task. */
export async function runAi(body, env) {
  const t = TASKS[body?.task];
  if (!t) return { error: 'Unknown task' };
  const q = String(body.q || '').trim().slice(0, 300);
  if ((body.task === 'search' || body.task === 'product') && !q) return { error: 'Empty question' };
  if (body.task === 'product' && !body.product?.name) return { error: 'No product' };
  if (body.task === 'compare' && !(Array.isArray(body.products) && body.products.length >= 2)) return { error: 'Need two products' };
  let image;
  if (body.task === 'photo') {
    const m = String(body.image || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return { error: 'No image' };
    image = { type: m[1], data: m[2] };
  }
  const products = body.task === 'compare' ? body.products.slice(0, 3) : undefined;
  if (body.task === 'ground' && !Array.isArray(body.items)) return { error: 'No items' };
  const t0 = Date.now();
  try { return { ...(await t({ q, product: body.product, products, image, items: body.items, ctx: body.ctx || {} }, env)), engine: aiProvider(env) }; }
  finally { console.log(`AI ${body.task} ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
}
