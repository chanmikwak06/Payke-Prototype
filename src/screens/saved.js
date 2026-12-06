// 06 · Saved (Figma 619:24048): V1 Saved (grouped by your categories), V3 Recent (by day), V0 Nothing saved yet.
import { html, useState, dayLabel, clock } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Pills, ProductRow, Button, AskBar, Icon, Label, Thumb } from '../components.js';
import { byId, CATEGORIES } from '../data/products.js';

export function Saved() {
  const app = useApp(); const [tab, setTab] = useState('saved');
  const items = app.saved.map(byId).filter(Boolean);
  const open = id => { app.addRecent(id, 'Opened from Saved'); app.push('product', { id }); };
  const order = [...app.profile.interests, ...CATEGORIES.map(c => c.id)].filter((v, i, a) => a.indexOf(v) === i);
  const groups = order.map(c => [CATEGORIES.find(x => x.id === c), items.filter(p => p.category === c)]).filter(([, ps]) => ps.length);
  const days = app.recent.reduce((acc, r) => { const d = dayLabel(r.at); (acc[d] = acc[d] || []).push(r); return acc; }, {});

  return html`<${Screen} label="Saved">
    <${TopBar} />
    <div class="body">
      <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0 14px' }}>
        <h1 class="t-title">Saved</h1>${tab === 'saved' && items.length > 0 && html`<${Button} sm onClick=${() => app.push('staff-show', { id: items[0].id, en: 'Do you have this product?', ja: 'この商品はありますか？' })}>Ask staff</${Button}>`}</div>
      ${(items.length > 0 || app.recent.length > 0) && html`<${Pills} items=${[{ id: 'saved', label: 'Saved' }, { id: 'recent', label: 'Recent' }]} value=${tab} onChange=${setTab} />`}
      <div key=${tab} class="fade-up">
      ${tab === 'saved' && (items.length ? groups.map(([c, ps]) => html`<div key=${c.id}><${Label} style=${{ margin: '20px 0 2px' }}>${c.label} · ${ps.length}</${Label}>
          ${ps.map(p => html`<${ProductRow} key=${p.id} p=${p} onClick=${() => open(p.id)} />`)}</div>`)
        : html`<div class="center-col" style=${{ marginTop: 150, gap: 8 }}><${Icon} name="bookmark" size=${24} /><p class="t-body" style=${{ fontSize: 18 }}>Nothing saved yet</p>
            <p class="t-small">Save a product from its page (tap … then Save). Your list stays with you, ready to show staff.</p></div>`)}
      ${tab === 'recent' && Object.entries(days).map(([d, rs]) => html`<div key=${d}><${Label} style=${{ margin: '20px 0 2px' }}>${d}</${Label}>
          ${rs.map(r => { const p = byId(r.id); return p && html`<${ProductRow} key=${r.id + r.at} p=${p} sub=${r.how} meta=${clock(r.at)} onClick=${() => app.push('product', { id: p.id })} />`; })}</div>`)}
      </div>
    </div>
    <${AskBar} placeholder=${items.length ? 'Ask about your list' : 'Ask Payke anything'} onAsk=${q => app.push('results', { q })} />
  </${Screen}>`;
}
