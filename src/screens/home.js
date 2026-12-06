// 01 · Home — Payke AI entry (Figma section 619:22366): H1 Idle, H2 Typing, H3/H4 Listening, H5 Didn’t catch that, H6 Thinking.
// One rule: your words go between the brackets; the mark shows what Payke is doing.
import { html, useState, useRef, useEffect, sleep } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, GlassIcon, Button, PaykeMark, AskBar, Icon } from '../components.js';
import { CATEGORIES } from '../data/products.js';
import { listen } from '../services/device.js';
import { tripLabel } from './onboarding.js';

// Placeholder suggestions drawn from onboarding interests (PLACEHOLDER · ROTATION).
const HINTS = {
  skincare: 'A gentle vitamin C serum for dark spots?', drinks: 'What do locals drink on a hot day?', souvenirs: 'A good gift from Tokyo under ¥2,000?',
  snacks: 'What snacks do travelers pick up here?', cosmetics: 'Which sunscreen is the best value?', medicine: 'What do travelers pick up here?',
};

// Thinking (H6 / Q0 / A0): one full glass turn, then resolve.
// H6 → Q1 after 2.00 s (Figma connection)
export async function think(setMode, ms = 2000) { setMode('thinking'); await sleep(ms); }

export function Home() {
  const app = useApp(); const { profile } = app;
  const [mode, setMode] = useState('idle'); // idle · typing · listening · nospeech · thinking
  const [text, setText] = useState(''); const [question, setQuestion] = useState('');
  const [level, setLevel] = useState(0); const [voice, setVoice] = useState(null);
  const session = useRef(); const input = useRef();
  const rotate = ['Ask Payke anything', ...profile.interests.map(i => HINTS[i]).filter(Boolean)];

  useEffect(() => { if (mode === 'typing') setTimeout(() => input.current?.focus(), 50); }, [mode]);
  useEffect(() => () => session.current?.cancel?.(), []);

  const ask = async (q, via) => {
    if (!q.trim()) return setMode('idle');
    if (!app.online) { app.say('You’re offline · Saved and Recent still open'); return setMode('idle'); }
    setQuestion(q); setText('');
    await think(setMode);
    app.addHistory({ q, kind: 'search', label: via === 'voice' ? 'Search · voice' : 'Search' });
    app.push('results', { q });
    setMode('idle'); setQuestion('');
  };
  const startVoice = async () => {
    if (!app.online) return app.say('Voice needs a connection');
    setVoice({ t0: Date.now(), text: '' }); to('listening', '400ms cubic-bezier(0.45,0,0.55,1)');
    session.current = await listen({
      language: profile.language, onLevel: setLevel,
      onText: t => setVoice(v => v && { ...v, text: t }),
      onEnd: reason => {
        setLevel(0);
        setVoice(v => {
          if (reason === 'done' && v?.text) setTimeout(() => ask(v.text, 'voice'), 350);
          else if (reason === 'cancel') setMode('idle');
          else if (reason === 'denied') { setMode('idle'); app.say('Microphone is off · type instead'); }
          else setMode('nospeech');
          return null;
        });
      },
    });
  };

  const markState = mode === 'thinking' ? 'thinking' : mode === 'typing' || (mode === 'listening' && voice?.text) ? 'column' : mode === 'listening' ? 'listening' : 'idle';
  const langCaps = (profile.language === 'English' ? 'English' : profile.language).toUpperCase();
  // Smart Animate between H states (Figma connections): Cancel → H1 500 iOS, Try again → H3 400 breath, H6 Cancel → H1 400 breath, else 450 iOS.
  const [tr, setTr] = useState('450ms cubic-bezier(0.32,0.72,0,1)');
  const to = (m, t = '450ms cubic-bezier(0.32,0.72,0,1)') => { setTr(t); setMode(m); };
  const move = (hidden, dy) => ({ transition: `transform ${tr}, opacity ${tr}`, transform: hidden ? `translateY(${dy}px)` : 'none', opacity: hidden ? 0 : 1, pointerEvents: hidden ? 'none' : undefined });
  const label = { font: '500 12px/16px "Geist Mono", var(--mono)', letterSpacing: '0.24px', textTransform: 'uppercase', color: '#404040', margin: 0, textAlign: 'center' };
  const help = { font: '400 14px/22px var(--sans)', color: '#404040', margin: 0, textAlign: 'center' };
  const words = voice?.text?.trim().split(' ') || [];
  const level4 = [0.55, 1, 0.8, 0.65].map((k, i) => 6 + Math.round(10 * Math.min(1, level * k * (0.7 + ((i * 37) % 10) / 20))));

  return html`<${Screen} label="Home">
    <div style=${{ position: 'relative', display: 'flex', justifyContent: 'space-between', padding: '4px 20px 0 24px', minHeight: 56 }}>
      <div style=${{ paddingTop: 9, ...move(mode === 'typing', -24) }} inert=${mode === 'typing' ? '' : undefined}><h1 class="t-title">Shopping in ${profile.city || 'Japan'}</h1>
        <p class="t-mono" style=${{ marginTop: 5 }}>${tripLabel(profile.dates)}</p></div>
      <div style=${{ display: 'flex', gap: 4, ...move(mode === 'typing', -24) }} inert=${mode === 'typing' ? '' : undefined}><${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} /><${GlassIcon} icon="user" label="Profile" onClick=${() => app.push('profile')} /></div>
      <div style=${{ position: 'absolute', right: 28, top: 4, ...move(mode !== 'typing', 0) }} inert=${mode !== 'typing' ? '' : undefined}><${Button} sm onClick=${() => { to('idle', '500ms cubic-bezier(0.32,0.72,0,1)'); setText(''); }}>Cancel</${Button}></div>
    </div>
    ${!app.online && html`<div role="status" style=${{ position: 'absolute', left: 24, right: 24, top: 140, zIndex: 3, display: 'flex', alignItems: 'center', gap: 8, minHeight: 56, padding: '10px 16px 10px 12px', borderRadius: 20, background: 'var(--paper)', font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>
      <${Icon} name="wifiOff" size=${18} /><span>Offline. Saved and Recent still open; asking needs a connection.</span></div>`}  ${/* E3 619:24225: overlays, so the mark stays at y 318 */''}

    <div style=${{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 184, position: 'relative' }}>
      <div style=${{ position: 'relative' }}>  ${/* mark box stays put in every H state (Figma y 318); text hangs below it */''}
        ${mode === 'thinking' && html`<p class="t-title" style=${{ position: 'absolute', bottom: 'calc(100% - 11px)', left: '50%', width: 354, marginLeft: -177, textAlign: 'center', animation: `fade-in ${tr} both` }}>${question}</p>`}
        <${PaykeMark} state=${markState} level=${level} />
        ${mode === 'typing' && html`<form onSubmit=${e => { e.preventDefault(); if (text.trim()) setTr('450ms cubic-bezier(0.32,0.72,0,1)'); ask(text, 'typed'); }} style=${{ position: 'absolute', left: -20, right: -20, top: '50%', transform: 'translateY(-50%)' }}>
            <input ref=${input} value=${text} onInput=${e => setText(e.target.value)} enterkeyhint="search" aria-label="Ask Payke anything" placeholder="Ask Payke anything" class="home-field"
              style=${{ width: '100%', border: 0, outline: 0, background: 'transparent', textAlign: 'center', font: '500 20px/26px var(--sans)', letterSpacing: '-0.2px', caretColor: 'var(--ink)' }} /></form>`}
        ${mode === 'listening' && voice?.text && html`<p aria-live="polite" style=${{ position: 'absolute', left: '50%', width: 210, top: '50%', transform: 'translateY(-50%)', margin: '0 0 0 -105px', textAlign: 'center', font: '500 20px/26px var(--sans)', letterSpacing: '-0.2px', animation: `fade-in ${tr} both` }}>
            ${words.slice(0, -1).join(' ')}${words.length > 1 ? ' ' : ''}<span style=${{ color: 'var(--muted)' }}>${words[words.length - 1]}</span></p>`}
      <div key=${mode + (mode === 'listening' && voice?.text ? '-text' : '')} style=${{ position: 'absolute', top: 'calc(100% + 2px)', left: '50%', width: 354, marginLeft: -177, display: 'flex', flexDirection: 'column', alignItems: 'center', animation: `fade-in ${tr} both` }}>
        ${mode === 'idle' && (app.online ? html`<p class="t-body">What are you looking for?</p>` : html`<p style=${{ margin: 0, font: '500 16px/22px var(--sans)', color: '#6b6b6b' }}>Payke will answer when you’re back online.</p>`)}
        ${mode === 'listening' && html`<p style=${label}>Listening in ${langCaps}</p>
          ${voice?.text ? html`<div aria-hidden="true" style=${{ marginTop: 8, height: 26, width: 36, display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center' }}>${level4.map((h, i) => html`<i key=${i} style=${{ width: 4, height: h, borderRadius: 2, background: ['var(--yellow)', 'var(--red)', 'var(--blue)', 'var(--green)'][i], transition: 'height .16s ease-in-out' }}></i>`)}</div>`
            : html`<p style=${{ ...help, marginTop: 8 }}>Try “Where can I find Tokyo Banana near me?”</p>`}`}
        ${mode === 'thinking' && html`<p style=${label}>Thinking</p><div style=${{ marginTop: 24 }}><${Button} sm onClick=${() => to('idle', '400ms cubic-bezier(0.45,0,0.55,1)')}>Cancel</${Button}></div>`}
        ${mode === 'nospeech' && html`<p class="t-body">I didn’t catch that.</p>
          <p style=${{ ...help, marginTop: 8 }}>Move a little closer, or type your question below.</p>
          <button class="btn glass press" style=${{ width: 'auto', marginTop: 24 }} onClick=${() => { setTr('400ms cubic-bezier(0.45,0,0.55,1)'); startVoice(); }}>Try again</button>`}
      </div>
      </div>
    </div>

    <div class="askbar-layer" style=${{ ...move(mode === 'typing' || mode === 'thinking', mode === 'typing' ? 96 : 24), position: 'absolute', inset: 0, pointerEvents: 'none' }} inert=${mode === 'typing' || mode === 'thinking' ? '' : undefined}>
      <${AskBar} disabled=${!app.online} placeholder=${app.online ? 'Ask Payke anything' : 'You’re offline'} rotate=${mode === 'idle' && app.online ? rotate : null} onFocusField=${() => to('typing')} onMic=${startVoice}
        voiceOn=${mode === 'listening' && voice ? { t0: voice.t0, onCancel: () => session.current?.cancel?.(), onStop: () => session.current?.stop?.() } : null} /></div>
  </${Screen}>`;
}
