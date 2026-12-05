// 08 · Profile & system states (Figma 619:24184): R1 Profile, R1a–R1d edits (reuse onboarding steps), R1e Payke AI history.
// E3 Offline is handled on Home and in Payke AI; E6 Missing info on the product page.
import { html, dayLabel, clock } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, ListRow, Label, Button, Thumb, Icon } from '../components.js';
import { ALERTS, PRIORITIES, USD_RATE, byId } from '../data/products.js';
import { tripLabel } from './onboarding.js';

export function Profile() {
  const app = useApp(); const { profile: p } = app;
  const alerts = p.alerts.map(id => ALERTS.find(a => a.id === id)?.label).join(', ') || 'None';
  return html`<${Screen} label="Your trip and settings">
    <${TopBar} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 4 }}>Your trip and settings</h1>
      <p class="t-small" style=${{ marginTop: 6 }}>Change anything you set up at the start. Payke uses it to rank answers and check alerts.</p>
      <${Label} style=${{ margin: '20px 0 0' }}>Trip</${Label}>
      <${ListRow} label="Shopping in" value=${p.city || 'Not set'} onClick=${() => app.push('ob-trip', { edit: true })} />
      <${ListRow} label="Dates" value=${p.dates ? tripLabel(p.dates).replace(' · ', ' · ') : 'Not set'} onClick=${() => app.push('ob-trip', { edit: true })} />
      <${Label} style=${{ margin: '20px 0 0' }}>For you</${Label}>
      <${ListRow} label="Language" value=${p.language} onClick=${() => app.push('ob-language', { edit: true })} />
      <${ListRow} label="Alerts" value=${alerts} onClick=${() => app.push('ob-alerts', { edit: true })} />
      <${ListRow} label="What matters most" value=${PRIORITIES.find(x => x.id === p.priority)?.label.replace('Best ', '').replace(/^./, c => c.toUpperCase()) || 'None'} onClick=${() => app.push('ob-priority', { edit: true })} />
      <${ListRow} label="Currency" value=${`¥ with US$ (¥${USD_RATE} = $1)`} chevron=${false} />
      <${Label} style=${{ margin: '20px 0 0' }}>Payke AI</${Label}>
      <${ListRow} label="History" value=${`${app.history.length} chats · on this phone`} onClick=${() => app.push('history')} />
      <${Label} style=${{ margin: '20px 0 0' }}>Account</${Label}>
      <${ListRow} label="Sync" value="Sign in to keep Saved and Recent" onClick=${() => app.say('Sign-in is simulated in this prototype')} />
      <${ListRow} label="Help" onClick=${() => app.say('Help center isn’t part of this prototype')} />
    </div></${Screen}>`;
}

export function History() {
  const app = useApp();
  const days = app.history.reduce((acc, h) => { const d = dayLabel(h.at); (acc[d] = acc[d] || []).push(h); return acc; }, {});
  const reopen = h => (h.productId ? app.push('ask', { id: h.productId, q: h.q }) : h.kind === 'compare' ? app.push('compare-view') : app.push('results', { q: h.q }));
  return html`<${Screen} label="Payke AI history">
    <${TopBar} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 4 }}>Payke AI history</h1>
      <p class="t-small" style=${{ marginTop: 6 }}>Your questions stay on this phone. Tap one to pick up where you left off.</p>
      ${app.history.length === 0 && html`<p class="t-sub" style=${{ marginTop: 40, textAlign: 'center' }}>No questions yet.</p>`}
      ${Object.entries(days).map(([d, hs]) => html`<div key=${d}><${Label} style=${{ margin: '20px 0 2px' }}>${d}</${Label}>
        ${hs.map(h => { const p = h.productId && byId(h.productId);
          return html`<button key=${h.at + h.q} class="prow press" onClick=${() => reopen(h)}>
            ${p ? html`<${Thumb} p=${p} size=${40} />` : html`<span class="thumb" style=${{ width: 40, height: 40 }}><${Icon} name="logo" size=${18} /></span>`}
            <span class="txt"><span class="name" style=${{ fontSize: 14, whiteSpace: 'normal' }}>${h.q}</span>
              <span class="t-label" style=${{ fontSize: 9 }}>${p ? p.name : h.label || 'Search'} · ${clock(h.at)}</span></span><${Icon} name="chevR" size=${16} /></button>`; })}</div>`)}
    </div>
    ${app.history.length > 0 && html`<div class="footer"><${Button} onClick=${app.clearHistory}>Clear history</${Button}></div>`}
  </${Screen}>`;
}
