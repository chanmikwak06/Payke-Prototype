// 07 · Payke AI — ask about this product (Figma 619:24114): A0 Thinking, A1 Answer with sources, A1 · Menu.
// Answers come from services/ai.js (SIMULATED, rule-based over Payke's product data).
import { html, useState, useEffect, useLayoutEffect, useMemo, useRef, sleep, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Thumb, PaykeMark, Button, AskBar, Menu, Icon, Label } from '../components.js';
import { byId } from '../data/products.js';
import { askAboutProduct } from '../services/ai.js';

// Context chip (Figma "Context"): 188×48 paper capsule, white 36 tile, 13/18 name.
const Chip = ({ p }) => html`<span style=${{ display: 'inline-flex', alignItems: 'center', gap: 10, height: 48, borderRadius: 24, padding: '0 14px 0 6px', background: 'var(--paper)', marginTop: 12, whiteSpace: 'nowrap' }}>
  <span style=${{ width: 36, height: 36, borderRadius: 18, background: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><img src=${asset(p.image)} alt="" style=${{ width: 30, height: 30, objectFit: 'contain' }} /></span>
  <span style=${{ font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>${p.name}</span></span>`;

const SA = '450ms cubic-bezier(0.32,0.72,0,1)';
// A0 → A1 is one Smart Animate (A0 holds A1's layers at opacity 0): the mark shrinks 180 → 40 into the title row,
// the question moves from centre to beside it, the answer slides down 36 and fades in, the ask bar rises 24.
export function Ask({ params }) {
  const app = useApp(); const p = byId(params.id);
  const answer = useMemo(() => askAboutProduct(params.q, p.id, app.profile), [params.q, p.id]);
  const [phase, setPhase] = useState('thinking'); const [menu, setMenu] = useState(false); const [offline, setOffline] = useState(false);
  const qRef = useRef(); const [qShift, setQShift] = useState(null);
  useLayoutEffect(() => { const el = qRef.current; if (!el) return; // FLIP: where the A1 question must sit to look like A0
    const w = el.offsetWidth, h = el.offsetHeight; setQShift(`translate(${201 - w / 2 - 60}px, ${189 - h - 61}px)`); }, [params.q]);
  useEffect(() => {
    let on = true; setPhase('thinking');
    (async () => {
      if (!app.online) { await sleep(400); return on && setOffline(true); }
      await sleep(1600); if (!on) return; // A0 → A1 after 1.60 s
      setPhase('resolve'); await sleep(250); if (!on) return;
      setPhase('answer'); app.addHistory({ q: params.q, productId: p.id, kind: 'product' }); app.addRecent(p.id, 'Asked Payke');
    })();
    return () => { on = false; };
  }, [params.q, p.id]);
  const follow = q => app.replace('ask', { id: p.id, q });
  const copy = async () => { const t = [params.q, answer.lead, ...(answer.points || []).map(x => `${x.h}: ${x.body}`), ...(answer.steps || []), `Sources: ${answer.sources.join(', ')}`].join('\n');
    try { await navigator.clipboard.writeText(t); app.say('Answer copied'); } catch { app.say('Copy isn’t available here'); } };

  if (offline) return html`<${Screen} label="Offline"><${TopBar} center=${html`<${Chip} p=${p} />`} />
    <div class="body"><p class="t-body" style=${{ marginTop: 40 }}>Payke will answer when you’re back online.</p><p class="t-small">Saved, Recent and this product’s page still work offline.</p></div></${Screen}>`;

  const on = phase === 'answer';
  const fade = (dy, extra) => ({ opacity: on ? 1 : 0, transform: on ? 'none' : `translateY(${dy}px)`, transition: `opacity ${SA}, transform ${SA}`, pointerEvents: on ? null : 'none', ...extra });
  return html`<${Screen} label=${on ? 'Payke AI answer' : 'Payke is thinking'}>
    <div style=${{ position: 'relative' }}><${TopBar} center=${html`<${Chip} p=${p} />`} />
      <div style=${{ position: 'absolute', left: 20, top: 0, width: 44, height: 52, background: '#fff', opacity: on ? 0 : 1, transition: `opacity ${SA}`, pointerEvents: on ? 'none' : null, zIndex: 6 }}></div></div>
    <div class="body" style=${{ position: 'relative', overflowY: on ? 'auto' : 'hidden' }}>
      <div style=${{ position: 'absolute', left: 111, top: 204, width: 180, height: 180, transformOrigin: '0 0', transform: on ? 'translate(-94px, -150px) scale(.2222)' : 'none', transition: `transform ${SA}` }}>
        <${PaykeMark} state=${phase === 'thinking' ? 'thinking' : 'resolve'} /></div>
      <h1 ref=${qRef} class="t-title" style=${{ display: 'block', width: 'fit-content', maxWidth: 240, margin: '61px 0 0 36px', textAlign: on ? 'left' : 'center', transform: on || !qShift ? 'none' : qShift, transition: on ? `transform ${SA}` : 'none' }}>${params.q}</h1>
      <div style=${{ position: 'absolute', left: 0, right: 0, top: 383, display: 'grid', justifyItems: 'center', opacity: on ? 0 : 1, transition: `opacity ${SA}`, pointerEvents: on ? 'none' : null }}>
        <p class="sources" style=${{ color: 'var(--graphite)' }}>Thinking</p>
        <div style=${{ marginTop: 24 }}><${Button} sm style=${{ font: '500 16px/22px var(--sans)' }} onClick=${() => app.pop()}>Cancel</${Button}></div></div>
      <div style=${fade(-36)}>
        <p style=${{ margin: '20px 0 0', font: '500 16px/22px var(--sans)', color: 'var(--ink)' }}>${answer.lead}</p>
        ${answer.points && html`<div style=${{ marginTop: 20, display: 'grid', gap: 20 }}>${answer.points.map(x => html`<div key=${x.h}><p style=${{ margin: 0, font: '500 16px/22px var(--sans)', color: 'var(--ink)' }}>${x.h}</p>
          <p style=${{ margin: '2px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${x.body}${x.alert ? html` <button style=${{ textDecoration: 'underline', font: 'inherit', color: 'var(--graphite)' }} onClick=${() => app.push('ob-alerts', { edit: true })}>Your alerts</button>` : ''}</p></div>`)}</div>`}
        ${answer.steps && html`<div style=${{ marginTop: 12 }}>${answer.steps.map((st, i) => html`<div key=${st} class="kv tall" style=${{ justifyContent: 'flex-start', gap: 0 }}><span style=${{ width: 40, flex: 'none', font: '500 12px/16px var(--mono)', letterSpacing: '.02em', color: '#6b6b6b' }}>0${i + 1}</span><span class="name">${st}</span></div>`)}</div>`}
        <p class="sources" style=${{ marginTop: 18 }}>Sources · ${answer.sources.join(' · ')}</p>
        <p class="sources" style=${{ marginTop: 25 }}>Try next</p>
        <div style=${{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, marginTop: 6 }}>${answer.next.map(q => html`<button key=${q} class="glass press" style=${{ height: 44, borderRadius: 22, padding: '0 16px', font: '500 16px/22px var(--sans)', color: 'var(--ink)' }}
          onClick=${() => (q === 'Ask staff' ? app.push('staff', { id: p.id }) : /^Where can I find/.test(q) ? app.push('where', { id: p.id }) : /^Show /.test(q) ? app.push('results', { q }) : follow(q))}>${q}</button>`)}</div>
      </div>
    </div>
    <div class="bottom-fade" style=${{ opacity: on ? 1 : 0, transition: `opacity ${SA}` }}></div>
    <div class="askbar-layer" inert=${on ? null : ''} style=${{ position: 'absolute', inset: 0, zIndex: 10, ...fade(24), pointerEvents: 'none' }}>
      <${AskBar} placeholder="Ask a follow-up" trailing="more" onTrailing=${() => setMenu(true)} onAsk=${follow} /></div>
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[{ icon: 'copy', label: 'Copy answer', onClick: copy }, { icon: 'flag', label: 'Report a problem', onClick: () => app.say('Thanks · report noted (simulated)') }]} />`}
  </${Screen}>`;
}
