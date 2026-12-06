// 02 · Search & Discovery (Figma 619:22662): Q1 Results — All, Q2 filtered, Q3 Possible match, Q4 Not sure yet.
// A question gets an answer, not a feed: Payke repeats your words, says why each product fits, and shows sources.
import { html, useState, useMemo, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, ProductRow, Pills, Button, AskBar, Icon, priceMeta } from '../components.js';
import { byId, CATEGORIES } from '../data/products.js';
import { ask } from '../services/ai.js';

const Question = ({ children }) => html`<div style=${{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '8px 0 12px' }}>
  <span style=${{ marginTop: 2, flex: 'none' }}><${Icon} name="logo" size=${22} /></span><h1 class="t-title">${children}</h1></div>`;

export function Results({ params }) {
  const app = useApp();
  const res = useMemo(() => (params.notThis ? { kind: 'unsure' } : params.possible ? { kind: 'possible', product: params.possible, summary: 'Most likely this one, from your photo. Several products look alike, so scan the barcode to be sure.' } : ask(params.q || '', app.profile)), [params.q, params.notThis, params.possible, app.profile]);
  const [filter, setFilter] = useState('all');
  const followUp = q => { app.addHistory({ q, kind: 'search', label: 'Search' }); app.replace('results', { q }); };
  const open = (id, how = 'Opened from a search') => { app.addRecent(id, how); app.push('product', { id }); };

  let body;
  if (res.kind === 'results') {
    const products = res.products.map(byId);
    const cats = [{ id: 'all', label: 'All' }, ...app.profile.interests.map(id => CATEGORIES.find(c => c.id === id)).filter(c => products.some(p => p.category === c.id))];
    const shown = products.filter(p => filter === 'all' || p.category === filter);
    body = html`<div class="fade-up">
      <p class="t-sub" style=${{ color: 'var(--graphite)' }}>${res.summary}</p>
      <p class="sources" style=${{ margin: '10px 0 16px' }}>${res.sources.length} sources · ${res.sources.join(' · ')}</p>
      ${cats.length > 2 && html`<${Pills} items=${cats} value=${filter} onChange=${setFilter} />`}
      <div class="stagger" key=${filter} style=${{ marginTop: 8 }}>${shown.map(p => html`<${ProductRow} key=${p.id} p=${p} note=${res.notes[p.id]} onClick=${() => open(p.id)} />`)}</div></div>`;
  } else if (res.kind === 'possible') {
    const p = byId(res.product);
    body = html`<div class="fade-up">
      <p class="t-sub">${res.summary}</p>
      <p class="t-label" style=${{ margin: '20px 0 10px' }}>Possible match</p>
      <button class="hero-photo press" style=${{ width: '100%', border: 0 }} onClick=${() => open(p.id)} aria-label=${`Open ${p.name}`}><img src=${asset(p.image)} alt="" /></button>
      <p class="t-body" style=${{ marginTop: 14 }}>${p.name}</p><p class="t-mono">${priceMeta(p)}</p>
      <div style=${{ marginTop: 18 }}><${Button} onClick=${() => app.replace('results', { q: params.q, notThis: true })}>Not this one</${Button}></div></div>`;
  } else {
    body = html`<div class="fade-up"><p class="t-sub">${params.notThis ? 'Then I can’t tell which one it is from a description alone. A photo of the pack, or a screenshot of the post, will tell us.' : res.summary}</p>
      <div style=${{ marginTop: 20 }}><${Button} onClick=${() => app.push('scan', { mode: 'photo' })}>Choose a photo</${Button}></div></div>`;
  }

  return html`<${Screen} label="Search results">
    <${TopBar} right=${html`<${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} />`} />
    <div class="body"><${Question}>${params.q}</${Question}>${body}</div>
    <${AskBar} placeholder="Ask a follow-up" onAsk=${followUp} />
  </${Screen}>`;
}
