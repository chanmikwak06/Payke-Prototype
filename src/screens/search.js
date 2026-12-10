// 02 · Search & Discovery (Figma 619:22662): Q1 Results — All, Q2 filtered, Q3 Possible match, Q4 Not sure yet.
// A question gets an answer, not a feed: Payke repeats your words, says why each product fits, and shows sources.
import { html, useState, useMemo, useEffect, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, ProductRow, Pills, Button, AskBar, Icon, priceMeta, Thumb } from '../components.js';
import { byId, CATEGORIES, ALERTS, registerLive } from '../data/products.js';
import { smartAsk, smartPhoto, shownIn, groundItems } from '../services/ai.js';
import { hitAlerts } from './product.js';
import { searchProducts, lookupProduct, toLocal, aiProduct, COUNTRY } from '../services/catalog.js';

// Q1: 26 mark · gap 10 · question 20/26, 12 below the nav.
const Question = ({ children }) => html`<div style=${{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '12px 0 0' }}>
  <span style=${{ flex: 'none', display: 'flex' }}><${Icon} name="logo" size=${26} /></span><h1 class="t-title">${children}</h1></div>`;

// One card per Payke AI recommendation, labelled by how far Payke can vouch for it (see server/ai.mjs ground()):
// Payke's checked product · open-database match (opens its real page) · Claude's pick, not verified (opens a page
// built from the recommendation alone).
const SRC = { off: 'Open Food Facts', obf: 'Open Beauty Facts', upcitemdb: 'UPCitemdb', usda: 'USDA', yahoojp: 'Yahoo! JAPAN Shopping' };
export function RecCard({ it }) {
  const app = useApp(); const [busy, setBusy] = useState(false);
  const open = (id, how) => { app.addRecent(id, how); app.push('product', { id }); };
  const alertNote = p => { const hit = hitAlerts(p, app.profile); return hit.length ? `Contains ${hit.map(a => ALERTS.find(x => x.id === a)?.label).join(' and ').toLowerCase()}, one of your alerts` : null; };
  if (it.id) { const p = byId(it.id); return p ? html`<${ProductRow} p=${p} sub=${it.why || undefined} note=${alertNote(p)} onClick=${() => open(p.id, 'Recommended by Payke AI')} />` : null; }
  const openLive = async () => { setBusy(true); const m = await lookupProduct(it.live.code); setBusy(false);
    if (!m) return app.say('Couldn’t load that product · try again');
    let p = toLocal(m);
    if (!/[a-z]/i.test(p.name || '')) p = { ...p, name: it.name, nameJa: p.nameJa || p.name }; // a Japanese shop title: show Claude's English name, keep the Japanese under it
    if (!p.image && it.photo) p = { ...p, image: it.photo.url, sources: [...p.sources, { name: `photo from Wikipedia, “${it.photo.title}”` }] };
    registerLive(p);
    open(p.id, 'Recommended by Payke AI'); };
  const brandWords = it.brand.toLowerCase().replace(/\(.*\)/, '').split(/\s+/).filter(w => w.length > 2);
  const name = brandWords.length && !brandWords.some(w => it.name.toLowerCase().includes(w)) ? `${it.brand.replace(/ \(.*\)$/, '')} ${it.name}` : it.name;
  return html`<div style=${{ opacity: busy ? 0.5 : 1 }}><${ProductRow} p=${{ name, image: it.live?.image || it.photo?.url }} sub=${it.why}
    meta=${it.source === 'db' ? `${SRC[it.live.source] || it.live.source} · not checked` : (it.pending ? 'Payke AI pick · checking…' : 'Payke AI pick · not verified')} note=${it.check || null}
    onClick=${() => (it.source === 'db' ? openLive() : open(aiProduct({ ...it, name }).id, 'Recommended by Payke AI'))} /></div>`;
}

// Answers by screen (its params object lives in the back stack), so coming back from a product shows the same answer
// instead of asking again: only the top screen stays mounted.
const ANSWERS = new WeakMap();

export function Results({ params }) {
  const app = useApp();
  // The answer comes with the screen from Home (params.answer), or is asked here (follow-ups, photos, history). null = thinking.
  const [res, setRes] = useState(() => ANSWERS.get(params) || null);
  useEffect(() => { if (res) ANSWERS.set(params, res); }, [res]);
  useEffect(() => { let on = true;
    if (ANSWERS.has(params)) setRes(ANSWERS.get(params));
    else if (params.notThis) setRes({ kind: 'unsure' });
    else if (params.answer) setRes(params.answer);
    else { setRes(null);
      (params.image ? smartPhoto(params.image, app) : smartAsk(params.q || '', app, params.focus)).then(r => {
        if (!on) return; setRes(r);
        if (!params.image) app.addHistory({ q: params.q, a: r.summary, shown: shownIn(r), kind: params.focus ? 'compare' : 'search', label: params.label || 'Search' });
      }); }
    return () => { on = false; }; }, [params.q, params.n, params.notThis, params.answer, params.image]);
  // Once the answer shows, match Claude's own picks to real database entries; their cards gain a photo and open a real page.
  useEffect(() => { let on = true; if (res?.items?.some(i => i.pending)) groundItems(res, app, params.focus).then(r => on && setRes(r)); return () => { on = false; }; }, [res]);
  const [filter, setFilter] = useState('all');
  const followUp = q => app.replace('results', { q, n: Date.now() }); // n: asking the same words again (a retry) still re-asks
  // Shown only for the built-in rules, when the model can't be reached.
  const byline = r => (r.engine === 'rules' ? `${r.aiError ? 'Payke AI is unavailable · built-in answer' : 'Built-in answer'}${r.sources?.length ? ' · ' + r.sources.join(' · ') : ''}`
    : `Written by Payke AI${r.sources?.length ? ' · from ' + r.sources.join(' · ') : ''}`);
  const open = (id, how = 'Opened from a search') => { app.addRecent(id, how); app.push('product', { id }); };
  // Beyond Payke's own list: matching products from the open databases, via the Payke server (when it is running).
  const [more, setMore] = useState(null); const [opening, setOpening] = useState(null);
  useEffect(() => { let on = true; setMore(null);
    if (params.q && !params.image && app.online) searchProducts(params.q, COUNTRY[app.profile.country]).then(r => on && setMore(r || null));
    return () => { on = false; }; }, [params.q]);
  const openLive = async item => {
    setOpening(item.code);
    const m = await lookupProduct(item.code); setOpening(null);
    if (m) open(toLocal(m).id, 'Opened from open databases'); else app.say('Couldn’t load that product · try again');
  };

  const moreList = res?.engine === 'rules' ? more : null; // raw database matches only back up the built-in answers
  let body;
  if (!res) {
    body = html`<p class="sources ai-dot" role="status" style=${{ marginTop: 16 }}>${params.image ? 'Looking at your photo' : 'Thinking'}</p>`;
  } else if (res.kind === 'results') {
    const items = (res.items || res.products.map(id => ({ id, source: 'payke' }))).filter(it => !it.id || byId(it.id)); // Payke ids must still exist
    const catOf = it => (it.id ? byId(it.id).category : it.category);
    const cats = [{ id: 'all', label: 'All' }, ...CATEGORIES.filter(c => items.some(it => catOf(it) === c.id))];
    const shown = items.filter(it => filter === 'all' || catOf(it) === filter);
    body = html`<div class="fade-up">
      <p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${res.summary}</p>
      ${res.engine === 'rules' ? html`<p class="sources byline" style=${{ margin: '8px 0 20px' }}>${byline(res)}</p>` : html`<div style=${{ height: 20 }}></div>`}  ${/* only when Payke AI couldn't answer; each card still says how far Payke vouches for it */''}
      ${cats.length > 2 && html`<${Pills} items=${cats} value=${filter} onChange=${setFilter} />`}
      <div class="stagger" key=${filter} style=${{ marginTop: 12 }}>${shown.map(it => html`<${RecCard} key=${it.id || it.name} it=${it} />`)}</div></div>`;
  } else if (res.kind === 'possible') { // Q3 · Possible match (619:22715)
    const p = byId(res.product);
    body = html`<div class="fade-up">
      <p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${res.summary}</p>
      ${res.engine !== 'rules' && html`<p class="sources" style=${{ marginTop: 8 }}>${res.confidence === 'high' ? 'Read from the pack by Payke AI' : 'Payke AI’s best guess · scan the barcode to be sure'}</p>`}
      <p class="sources" style=${{ marginTop: 24 }}>Possible match</p>
      <div style=${{ marginTop: 12, display: 'grid', gap: 4 }}>
        <button class="press" style=${{ height: 240, borderRadius: 24, background: 'var(--paper)', border: 0, display: 'flex', justifyContent: 'center', paddingTop: 20 }} onClick=${() => open(p.id)} aria-label=${`Open ${p.name}`}>
          <img src=${asset(p.image)} alt="" onError=${e => (e.target.style.visibility = 'hidden')} style=${{ width: 200, height: 200, objectFit: 'contain', mixBlendMode: 'multiply' }} /></button>
        <div style=${{ height: 8 }}></div>
        <p class="t-body">${p.name}</p><p class="t-mono" style=${{ color: '#6b6b6b' }}>${priceMeta(p)}</p></div>
      <div style=${{ marginTop: 20 }}><${Button} className="r22" onClick=${() => app.replace('results', { q: params.q, notThis: true })}>Not this one</${Button}></div></div>`;
  } else if (params.notThis) {
    body = html`<div class="fade-up"><p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>Then I can’t tell which one it is. A clearer photo of the front, or the barcode, will tell us.</p>
      <div style=${{ marginTop: 24 }}><${Button} onClick=${() => app.push('scan', { mode: 'barcode' })}>Scan the barcode</${Button}></div></div>`;
  } else { // Q4 · Not sure yet (619:22733)
    body = html`<div class="fade-up"><p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${res.summary}</p>
      ${res.aiError && html`<p class="sources" style=${{ marginTop: 8 }}>Payke AI is unavailable · built-in answer</p>`}
      <div style=${{ marginTop: 24 }}><${Button} onClick=${() => app.push('scan', { mode: 'photo' })}>Choose a photo</${Button}></div></div>`;
  }

  return html`<${Screen} label="Search results">
    <${TopBar} fade right=${html`<${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} />`} />
    <div class="body"><${Question}>${params.q}</${Question}>${body}
      ${moreList?.length > 0 && html`<p class="sources" style=${{ marginTop: 32 }}>More from open product databases · not checked by Payke</p>
        <div style=${{ marginTop: 4 }}>${moreList.slice(0, 5).map(x => html`<button key=${x.code} class="prow press" onClick=${() => openLive(x)} style=${{ opacity: opening && opening !== x.code ? 0.5 : 1 }}>
          <${Thumb} p=${{ image: x.image }} /><span style=${{ flex: 1, minWidth: 0, textAlign: 'left' }}><span style=${{ display: 'block', font: '500 16px/20px var(--sans)' }}>${x.name}</span>
          ${x.why && html`<span class="t-small" style=${{ display: 'block' }}>${x.why}</span>`}<span style=${{ display: 'block', marginTop: 2, font: '400 12px/16px var(--mono)', color: '#6b6b6b', textTransform: 'uppercase' }}>${[x.brand, x.size].filter(Boolean).join(' · ') || x.source}</span></span>
          ${opening === x.code ? html`<span class="t-mono" style=${{ fontSize: 11 }}>Loading…</span>` : html`<${Icon} name="chevR" size=${20} />`}</button>`)}</div>`}
      ${res?.next?.length > 0 && html`<p class="sources" style=${{ marginTop: 32 }}>Try next</p>
        <div style=${{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10, marginTop: 8 }}>${res.next.map(q => html`<button key=${q} class="glass press" style=${{ minHeight: 44, borderRadius: 22, padding: '11px 18px', textAlign: 'left', font: '500 16px/22px var(--sans)', color: 'var(--ink)' }} onClick=${() => followUp(q)}>${q}</button>`)}</div>`}</div>
    <div class="bottom-fade"></div>
    <${AskBar} placeholder="Ask a follow-up" onAsk=${followUp} />
  </${Screen}>`;
}
