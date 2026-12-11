// 06 · Saved (Figma 619:24048): V1 Saved (grouped by your categories), V3 Recent (by day), V0 Nothing saved yet.
// Dec 2026: Saved opens as a Collection (collection.js: drag the field of packs, tap one for everything about it); List keeps V1.
import { html, useState, dayLabel, clock } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Pills, ProductRow, AskBar, Icon, Label, Thumb } from '../components.js';
import { byId, CATEGORIES } from '../data/products.js';
import { Collection } from './collection.js';

export function Saved({ params }) {
  const app = useApp(); const [tab, setTab] = useState(params?.tab || 'saved'); const [view, setView] = useState('grid');
  const items = app.saved.map(byId).filter(Boolean);
  const open = id => { app.addRecent(id, 'Opened from Saved'); app.push('product', { id }); };
  const order = [...app.profile.interests, ...CATEGORIES.map(c => c.id)].filter((v, i, a) => a.indexOf(v) === i);
  const groups = order.map(c => [CATEGORIES.find(x => x.id === c), items.filter(p => p.category === c)]).filter(([, ps]) => ps.length);
  const days = app.recent.reduce((acc, r) => { const d = dayLabel(r.at); (acc[d] = acc[d] || []).push(r); return acc; }, {});

  const field = tab === 'saved' && view === 'grid' && items.length > 0;
  const head = html`<div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, minHeight: 44 }}>
        <h1 class="t-title">Saved${items.length > 0 && html` <span class="t-mono" style=${{ marginLeft: 4 }}>${items.length}</span>`}</h1>
        ${tab === 'saved' && items.length > 0 && html`<button class="btn glass sm press" style=${{ height: 36, padding: '0 14px', font: '500 14px/18px var(--sans)' }}
          onClick=${() => setView(v => (v === 'grid' ? 'list' : 'grid'))} aria-label=${view === 'grid' ? 'Show as a list' : 'Show as a collection'}>${view === 'grid' ? 'List' : 'Collection'}</button>`}</div>
      ${(items.length > 0 || app.recent.length > 0) && html`<div style=${{ marginTop: 12 }}><${Pills} items=${[{ id: 'saved', label: 'Saved' }, { id: 'recent', label: 'Recent' }]} value=${tab} onChange=${setTab} /></div>`}`;
  if (field) return html`<${Screen} label="Saved">
    <${TopBar} fade />
    <div class="saved-head">${head}</div>
    <div style=${{ position: 'absolute', inset: 0 }}><${Collection} items=${items} onOpenPage=${open} shift=${64} /></div>
    <${AskBar} placeholder="Ask about your list" onAsk=${q => app.push('results', { q, focus: items.map(p => p.id) })} />
  </${Screen}>`;

  return html`<${Screen} label="Saved">
    <${TopBar} fade />
    <div class="body">
      ${head}
      <div key=${tab} class="fade-up" style=${{ paddingTop: 16 }}>
      ${tab === 'saved' && (items.length ? groups.map(([c, ps]) => html`<div key=${c.id}><p class="sources" style=${{ margin: '12px 0 4px' }}>${c.label} · ${ps.length}</p>
          ${ps.map(p => html`<${ProductRow} key=${p.id} p=${p} onClick=${() => open(p.id)} />`)}</div>`)
        : html`<div style=${{ marginTop: 152, display: 'grid', justifyItems: 'center', textAlign: 'center' }}><${Icon} name="bookmark" size=${32} />
            <p class="t-title" style=${{ marginTop: 20 }}>Nothing saved yet</p>
            <p style=${{ margin: '6px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Save a product from its page (tap … then Save). Your list stays with you, ready to show staff.</p></div>`)}
      ${tab === 'recent' && Object.entries(days).map(([d, rs]) => html`<div key=${d}><p class="sources" style=${{ margin: '12px 0 4px' }}>${d}</p>
          ${rs.map(r => { const p = byId(r.id); return p && html`<${ProductRow} key=${r.id + r.at} p=${p} sub=${r.how} meta=${clock(r.at)} onClick=${() => app.push('product', { id: p.id })} />`; })}</div>`)}
      </div>
    </div>
    <${AskBar} placeholder=${items.length ? 'Ask about your list' : 'Ask Payke anything'} onAsk=${q => app.push('results', { q, focus: items.length ? items.map(p => p.id) : undefined })} />
  </${Screen}>`;
}
