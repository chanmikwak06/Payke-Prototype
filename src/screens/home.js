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
    setVoice({ t0: Date.now(), text: '' }); setMode('listening');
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

  return html`<${Screen} label="Home">
    <div style=${{ display: 'flex', justifyContent: 'space-between', padding: '4px 16px 0 24px', minHeight: 56 }}>
      <div style=${{ paddingTop: 9 }}><h1 class="t-title">Shopping in ${profile.city || 'Japan'}</h1>
        <p class="t-mono" style=${{ marginTop: 5 }}>${tripLabel(profile.dates)}</p></div>
      ${mode === 'typing' ? html`<${Button} sm onClick=${() => { setMode('idle'); setText(''); }}>Cancel</${Button}>`
        : html`<div style=${{ display: 'flex' }}><${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} /><${GlassIcon} icon="user" label="Profile" onClick=${() => app.push('profile')} /></div>`}
    </div>
    ${!app.online && html`<div class="alert glass glass-sm" style=${{ margin: '8px 24px 0' }}><${Icon} name="wifiOff" size=${16} /><span>Offline. Saved and Recent still open; asking needs a connection.</span></div>`}

    <div style=${{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 90, position: 'relative' }}>
      ${mode === 'thinking' && html`<p class="t-title fade-up" style=${{ textAlign: 'center', maxWidth: 320, marginBottom: 28 }}>${question}</p>`}
      <div style=${{ position: 'relative' }}>
        <${PaykeMark} state=${markState} level=${level} />
        ${mode === 'typing' && html`<form onSubmit=${e => { e.preventDefault(); ask(text, 'typed'); }} style=${{ position: 'absolute', left: -6, right: -6, top: '50%', transform: 'translateY(-50%)' }}>
            <input ref=${input} value=${text} onInput=${e => setText(e.target.value)} enterkeyhint="search" aria-label="Ask Payke anything" placeholder="Ask Payke anything"
              style=${{ width: '100%', border: 0, outline: 0, background: 'transparent', textAlign: 'left', font: '500 20px/26px var(--sans)', caretColor: 'var(--ink)' }} /></form>`}
        ${mode === 'listening' && voice?.text && html`<p class="fade-up" aria-live="polite" style=${{ position: 'absolute', left: -38, right: -38, top: '50%', transform: 'translateY(-50%)', margin: 0, textAlign: 'center', font: '500 18px/24px var(--sans)' }}>${voice.text}</p>`}
      </div>
      ${mode === 'idle' && html`<p class="t-body fade-up" style=${{ marginTop: 4 }}>What are you looking for?</p>`}
      ${mode === 'listening' && html`<p class="t-label" style=${{ marginTop: 8 }}>Listening in ${langCaps}</p>
        ${!voice?.text && html`<p class="t-small fade-up" style=${{ marginTop: 10 }}>Try “Where can I find Tokyo Banana near me?”</p>`}`}
      ${mode === 'thinking' && html`<p class="t-label" style=${{ marginTop: 8 }}>Thinking</p><div style=${{ marginTop: 16 }}><${Button} sm onClick=${() => setMode('idle')}>Cancel</${Button}></div>`}
      ${mode === 'nospeech' && html`<div class="center-col fade-up" style=${{ gap: 8, marginTop: 4 }}><p class="t-body">I didn’t catch that.</p>
        <p class="t-small">Move a little closer, or type your question below.</p><div style=${{ marginTop: 12 }}><${Button} sm onClick=${startVoice}>Try again</${Button}></div></div>`}
    </div>

    ${mode !== 'typing' && mode !== 'thinking' && html`<${AskBar} disabled=${!app.online} placeholder=${app.online ? 'Ask Payke anything' : 'You’re offline'} rotate=${mode === 'idle' && app.online ? rotate : null} onFocusField=${() => setMode('typing')} onMic=${startVoice}
      voiceOn=${mode === 'listening' && voice ? { t0: voice.t0, onCancel: () => session.current?.cancel?.(), onStop: () => session.current?.stop?.() } : null} />`}
  </${Screen}>`;
}
