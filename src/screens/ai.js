// 07 · Payke AI — ask about this product (Figma 619:24114): A0 Thinking, A1 Answer with sources, A1 · Menu.
// Answers come from services/ai.js (SIMULATED, rule-based over Payke's product data).
import { html, useState, useEffect, sleep } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Thumb, PaykeMark, Button, AskBar, Menu, Icon, Label } from '../components.js';
import { byId } from '../data/products.js';
import { askAboutProduct } from '../services/ai.js';

const Chip = ({ p }) => html`<span class="glass glass-sm" style=${{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, borderRadius: 18, padding: '0 14px 0 6px', fontSize: 13 }}>
  <${Thumb} p=${p} size=${26} />${p.name}</span>`;

export function Ask({ params }) {
  const app = useApp(); const p = byId(params.id);
  const [answer, setAnswer] = useState(null); const [menu, setMenu] = useState(false); const [state, setState] = useState('thinking');
  useEffect(() => {
    let on = true; setAnswer(null); setState('thinking');
    (async () => {
      if (!app.online) { await sleep(400); return on && setAnswer({ offline: true }); }
      await sleep(2200); if (!on) return;
      const a = askAboutProduct(params.q, p.id, app.profile);
      setState('resolve'); await sleep(250); if (!on) return;
      setAnswer(a); app.addHistory({ q: params.q, productId: p.id, kind: 'product' }); app.addRecent(p.id, 'Asked Payke');
    })();
    return () => { on = false; };
  }, [params.q, p.id]);
  const follow = q => app.replace('ask', { id: p.id, q });
  const copy = async () => { const t = [params.q, answer.lead, ...(answer.points || []).map(x => `${x.h}: ${x.body}`), ...(answer.steps || []), `Sources: ${answer.sources.join(', ')}`].join('\n');
    try { await navigator.clipboard.writeText(t); app.say('Answer copied'); } catch { app.say('Copy isn’t available here'); } };

  if (!answer) return html`<${Screen} label="Payke is thinking">
    <div class="center-col" style=${{ paddingTop: 8 }}><${Chip} p=${p} /></div>
    <div class="spacer"></div>
    <div class="center-col" style=${{ gap: 0 }}><p class="t-title fade-up" style=${{ maxWidth: 320, marginBottom: 24 }}>${params.q}</p>
      <${PaykeMark} state=${state} /><p class="t-label" style=${{ marginTop: 8 }}>Thinking</p>
      <div style=${{ marginTop: 16 }}><${Button} sm onClick=${() => app.pop()}>Cancel</${Button}></div></div>
    <div class="spacer"></div><div style=${{ height: 90 }}></div></${Screen}>`;

  if (answer.offline) return html`<${Screen} label="Offline"><${TopBar} center=${html`<${Chip} p=${p} />`} />
    <div class="body"><p class="t-body" style=${{ marginTop: 40 }}>Payke will answer when you’re back online.</p><p class="t-small">Saved, Recent and this product’s page still work offline.</p></div></${Screen}>`;

  return html`<${Screen} label="Payke AI answer">
    <${TopBar} center=${html`<${Chip} p=${p} />`} />
    <div class="body stagger">
      <div style=${{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '24px 0 14px' }}><span style=${{ marginTop: 2 }}><${Icon} name="logo" size=${22} /></span><h1 class="t-title">${params.q}</h1></div>
      <p class="t-body" style=${{ fontSize: 15 }}>${answer.lead}</p>
      ${answer.points?.map(x => html`<div key=${x.h} style=${{ marginTop: 16 }}><p class="t-body" style=${{ fontSize: 15 }}>${x.h}</p>
        <p class="t-sub" style=${{ marginTop: 2 }}>${x.body}${x.alert ? html` <button style=${{ textDecoration: 'underline', fontSize: 14, color: 'var(--graphite)' }} onClick=${() => app.push('ob-alerts', { edit: true })}>Your alerts</button>` : ''}</p></div>`)}
      ${answer.steps && html`<div style=${{ marginTop: 12 }}>${answer.steps.map((s, i) => html`<div key=${s} class="lrow" style=${{ fontSize: 14, gap: 16 }}><span class="t-mono" style=${{ fontSize: 11 }}>0${i + 1}</span>${s}</div>`)}</div>`}
      <p class="sources" style=${{ marginTop: 20 }}>Sources · ${answer.sources.join(' · ')}</p>
      ${answer.action === 'where' && html`<div style=${{ marginTop: 16 }}><${Button} onClick=${() => app.push('where', { id: p.id })}>Where to find it</${Button}></div>`}
      <${Label} style=${{ margin: '22px 0 10px' }}>Try next</${Label}>
      <div style=${{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>${answer.next.map(q => html`<button key=${q} class="pill glass glass-sm press" style=${{ height: 40, borderRadius: 20, fontSize: 15 }}
        onClick=${() => (q === 'Ask staff' ? app.push('staff', { id: p.id }) : /^Show /.test(q) ? app.push('results', { q }) : follow(q))}>${q}</button>`)}</div>
    </div>
    <${AskBar} placeholder="Ask a follow-up" trailing="more" onTrailing=${() => setMenu(true)} onAsk=${follow} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[{ icon: 'copy', label: 'Copy answer', onClick: copy }, { icon: 'flag', label: 'Report a problem', onClick: () => app.say('Thanks · report noted (simulated)') }]} />`}
  </${Screen}>`;
}
