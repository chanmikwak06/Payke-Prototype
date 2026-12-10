// 08 · Profile & system states (Figma 619:24184): R1 Profile, R1a–R1d edits (reuse onboarding steps), R1e Payke AI history.
// E3 Offline is handled on Home and in Payke AI; E6 Missing info on the product page.
import { html, dayLabel, clock, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, ListRow, Label, Button, Thumb, Icon } from '../components.js';
import { ALERTS, PRIORITIES, USD_RATE, byId, prioritiesOf } from '../data/products.js';
import { tripLabel } from './onboarding.js';

export function Profile() {
  const app = useApp(); const { profile: p } = app;
  const alerts = p.alerts.map(id => ALERTS.find(a => a.id === id)?.label).join(', ') || 'None';
  return html`<${Screen} label="Your trip and settings">
    <${TopBar} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Your trip and settings</h1>
      <p style=${{ margin: '6px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Change anything you set up at the start. Payke uses it to rank answers and check alerts.</p>
      <p class="sources" style=${{ margin: '18px 0 8px' }}>Trip</p>
      <${ListRow} label="Shopping in" value=${p.city || 'Not set'} onClick=${() => app.push('ob-trip', { edit: true })} />
      <${ListRow} label="Dates" value=${p.dates ? tripLabel(p.dates).replace(' · ', ' · ') : 'Not set'} onClick=${() => app.push('ob-trip', { edit: true })} />
      <p class="sources" style=${{ margin: '20px 0 8px' }}>For you</p>
      <${ListRow} label="Language" value=${p.language || 'Not set'} onClick=${() => app.push('ob-language', { edit: true })} />
      <${ListRow} label="Alerts" value=${alerts} onClick=${() => app.push('ob-alerts', { edit: true })} />
      <${ListRow} label="What matters most" value=${prioritiesOf(p).map(id => PRIORITIES.find(x => x.id === id)?.label.replace('Best ', '').replace(/^./, c => c.toUpperCase())).filter(Boolean).join(', ') || 'None'} onClick=${() => app.push('ob-priority', { edit: true })} />
      <${ListRow} label="Currency" value=${`¥ with US$ (¥${USD_RATE} = $1)`} onClick=${() => app.say('Currency is fixed to yen with US$ in this prototype')} />
      <p class="sources" style=${{ margin: '20px 0 8px' }}>Payke AI</p>
      <${ListRow} label="History" value=${`${app.history.length} chats · on this phone`} onClick=${() => app.push('history')} />
      <p class="sources" style=${{ margin: '20px 0 8px' }}>Account</p>
      <${ListRow} label="Sync" value="Sign in to keep Saved and Recent" onClick=${() => app.say('Sign-in is simulated in this prototype')} />
      <${ListRow} label="Help" onClick=${() => app.say('Help center isn’t part of this prototype')} />
    </div></${Screen}>`;
}

export function History() {
  const app = useApp();
  const days = app.history.reduce((acc, h) => { const d = dayLabel(h.at); (acc[d] = acc[d] || []).push(h); return acc; }, {});
  const reopen = h => (h.productId ? app.push('ask', { id: h.productId, q: h.q }) : h.kind === 'compare' ? app.push('compare-view') : app.push('results', { q: h.q }));
  return html`<${Screen} label="Payke AI history">
    <${TopBar} fade />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Payke AI history</h1>
      <p style=${{ margin: '6px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Your questions stay on this phone. Tap one to pick up where you left off.</p>
      ${app.history.length === 0 && html`<p class="t-sub" style=${{ marginTop: 40, textAlign: 'center' }}>No questions yet.</p>`}
      <div style=${{ marginTop: 18 }}>${Object.entries(days).map(([d, hs], gi) => html`<div key=${d}><p class="sources" style=${{ margin: `${gi ? 20 : 0}px 0 4px` }}>${d}</p>
        ${hs.map(h => { const p = h.productId && byId(h.productId);
          return html`<button key=${h.at + h.q} class="press" onClick=${() => reopen(h)} style=${{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #f0f0f0', textAlign: 'left' }}>
            <span class="thumb" style=${{ width: 44, height: 44, borderRadius: 12 }}>${p ? html`<img src=${asset(p.image)} alt="" style=${{ width: 36, height: 36, objectFit: 'contain' }} />` : html`<${Icon} name="logo" size=${32} />`}</span>
            <span style=${{ flex: 1, minWidth: 0 }}><span style=${{ display: 'block', font: '500 16px/19px var(--sans)', color: 'var(--ink)' }}>${h.q}</span>
              <span style=${{ display: 'block', marginTop: 2, font: '400 12px/16px var(--mono)', letterSpacing: '.02em', textTransform: 'uppercase', color: '#6b6b6b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${p ? p.name : h.label || 'Search'} · ${clock(h.at)}</span></span>
            <${Icon} name="chevR" size=${24} /></button>`; })}</div>`)}</div>
    </div>
    ${app.history.length > 0 && html`<div class="footer"><${Button} onClick=${app.clearHistory}>Clear history</${Button}></div>`}
  </${Screen}>`;
}
