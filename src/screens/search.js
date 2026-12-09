// 02 · Search & Discovery (Figma 619:22662): Q1 Results — All, Q2 filtered, Q3 Possible match, Q4 Not sure yet.
// A question gets an answer, not a feed: Payke repeats your words, says why each product fits, and shows sources.
import { html, useState, useMemo, useEffect, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, ProductRow, Pills, Button, AskBar, Icon, priceMeta, Thumb } from '../components.js';
import { byId, CATEGORIES } from '../data/products.js';
import { ask } from '../services/ai.js';
import { searchProducts, lookupProduct, toLocal, COUNTRY } from '../services/catalog.js';

// Q1: 26 mark · gap 10 · question 20/26, 12 below the nav.
const Question = ({ children }) => html`<div style=${{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '12px 0 0' }}>
  <span style=${{ flex: 'none', display: 'flex' }}><${Icon} name="logo" size=${26} /></span><h1 class="t-title">${children}</h1></div>`;

export function Results({ params }) {
  const app = useApp();
  const res = useMemo(() => (params.notThis ? { kind: 'unsure' } : params.possible ? { kind: 'possible', product: params.possible, summary: 'Most likely this one, from your photo. Several products look alike, so scan the barcode to be sure.' } : ask(params.q || '', app.profile)), [params.q, params.notThis, params.possible, app.profile]);
  const [filter, setFilter] = useState('all');
  const followUp = q => { app.addHistory({ q, kind: 'search', label: 'Search' }); app.replace('results', { q }); };
  const open = (id, how = 'Opened from a search') => { app.addRecent(id, how); app.push('product', { id }); };
  // Beyond Payke's own list: matching products from the open databases, via the Payke server (when it is running).
  const [more, setMore] = useState(null); const [opening, setOpening] = useState(null);
  useEffect(() => { let on = true; setMore(null);
    if (params.q && !params.possible && app.online) searchProducts(params.q, COUNTRY[app.profile.country]).then(r => on && setMore(r || null));
    return () => { on = false; }; }, [params.q]);
  const openLive = async item => {
    setOpening(item.code);
    const m = await lookupProduct(item.code); setOpening(null);
    if (m) open(toLocal(m).id, 'Opened from open databases'); else app.say('Couldn’t load that product · try again');
  };

  let body;
  if (res.kind === 'results') {
    const products = res.products.map(byId);
    const cats = [{ id: 'all', label: 'All' }, ...app.profile.interests.map(id => CATEGORIES.find(c => c.id === id)).filter(c => products.some(p => p.category === c.id))];
    const shown = products.filter(p => filter === 'all' || p.category === filter);
    body = html`<div class="fade-up">
      <p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${res.summary}</p>
      <p class="sources" style=${{ margin: '8px 0 20px' }}>${res.sources.length} sources · ${res.sources.join(' · ')}</p>
      ${cats.length > 2 && html`<${Pills} items=${cats} value=${filter} onChange=${setFilter} />`}
      <div class="stagger" key=${filter} style=${{ marginTop: 12 }}>${shown.map(p => html`<${ProductRow} key=${p.id} p=${p} note=${res.notes[p.id]} onClick=${() => open(p.id)} />`)}</div></div>`;
  } else if (res.kind === 'possible') { // Q3 · Possible match (619:22715)
    const p = byId(res.product);
    body = html`<div class="fade-up">
      <p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${res.summary}</p>
      <p class="sources" style=${{ marginTop: 24 }}>Possible match</p>
      <div style=${{ marginTop: 12, display: 'grid', gap: 4 }}>
        <button class="press" style=${{ height: 240, borderRadius: 24, background: 'var(--paper)', border: 0, display: 'flex', justifyContent: 'center', paddingTop: 20 }} onClick=${() => open(p.id)} aria-label=${`Open ${p.name}`}>
          <img src=${asset(p.image)} alt="" style=${{ width: 200, height: 200, objectFit: 'contain', mixBlendMode: 'multiply' }} /></button>
        <div style=${{ height: 8 }}></div>
        <p class="t-body">${p.name}</p><p class="t-mono" style=${{ color: '#6b6b6b' }}>${priceMeta(p)}</p></div>
      <div style=${{ marginTop: 20 }}><${Button} className="r22" onClick=${() => app.replace('results', { q: params.q, notThis: true })}>Not this one</${Button}></div></div>`;
  } else { // Q4 · Not sure yet (619:22733)
    body = html`<div class="fade-up"><p class="t-sub" style=${{ marginTop: 16, lineHeight: '22px' }}>${params.notThis ? 'Then I can’t tell which one it is from a description alone. A photo of the pack, or a screenshot of the post, will tell us.' : res.summary}</p>
      <div style=${{ marginTop: 24 }}><${Button} onClick=${() => app.push('scan', { mode: 'photo' })}>Choose a photo</${Button}></div></div>`;
  }

  return html`<${Screen} label="Search results">
    <${TopBar} fade right=${html`<${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} />`} />
    <div class="body"><${Question}>${params.q}</${Question}>${body}
      ${more?.length > 0 && html`<p class="sources" style=${{ marginTop: 32 }}>More from open product databases · not checked by Payke</p>
        <div style=${{ marginTop: 4 }}>${more.slice(0, 5).map(x => html`<button key=${x.code} class="prow press" onClick=${() => openLive(x)} style=${{ opacity: opening && opening !== x.code ? 0.5 : 1 }}>
          <${Thumb} p=${{ image: x.image }} /><span style=${{ flex: 1, minWidth: 0, textAlign: 'left' }}><span style=${{ display: 'block', font: '500 16px/20px var(--sans)' }}>${x.name}</span>
          <span style=${{ display: 'block', marginTop: 2, font: '400 12px/16px var(--mono)', color: '#6b6b6b', textTransform: 'uppercase' }}>${[x.brand, x.size].filter(Boolean).join(' · ') || x.source}</span></span>
          ${opening === x.code ? html`<span class="t-mono" style=${{ fontSize: 11 }}>Loading…</span>` : html`<${Icon} name="chevR" size=${20} />`}</button>`)}</div>`}</div>
    <div class="bottom-fade"></div>
    <${AskBar} placeholder="Ask a follow-up" onAsk=${followUp} />
  </${Screen}>`;
}
