// Reusable components. Each maps to a Figma component or repeated layer group (name in the comment),
// so a design change in Figma means editing one component here.
import { html, useState, useEffect, useRef, asset, cx, yen, reducedMotion } from './lib.js';
import { useApp } from './store.js';
import { usd } from './data/products.js';
import { listen } from './services/device.js';

/* ---------- inline SVG for the Payke AI mark layers (Figma: Payke AI → Ink, Glass · Top, Glass · Bottom)
   and the Payke icon set (Figma: 06 Design system → Icons, icon/[name], exported as-is) ---------- */
export const SVG = {};
export const ICONS = {};
const ICON_FILES = {
  chevL: 'chevron-left', chevR: 'chevron-right', close: 'close', plus: 'plus', more: 'more', search: 'search', pin: 'map-pin',
  share: 'share', compare: 'compare', warn: 'alert', camera: 'camera', pencil: 'edit', trash: 'trash', copy: 'document', flag: 'flag',
  image: 'image', flash: 'flash', wifiOff: 'wifi-off', info: 'info', camOff: 'camera-off', check: 'check', checkFig: 'check',
  bookmarkFill: 'bookmark-filled', bookmark: 'bookmark', scan: 'scan', user: 'user', mic: 'mic', logo: 'logo',
};
export async function preloadSvgs() {
  const files = { ink: 'ai/ink.svg', top: 'ai/glass-top.svg', bottom: 'ai/glass-bottom.svg' };
  await Promise.all([
    ...Object.entries(files).map(async ([k, f]) => {
      const t = await (await fetch(asset(f))).text();
      SVG[k] = t.replace(/ style="display: block;"/, '').replace(/preserveAspectRatio="none"/, 'preserveAspectRatio="xMidYMid meet"');
    }),
    ...[...new Set(Object.values(ICON_FILES))].map(async n => { ICONS[n] = await (await fetch(asset(`icons/${n}.svg`))).text(); }),
  ]);
}

// Icons use the Figma icon/* glyphs (fill = currentColor). Names the Figma set doesn't have fall back to a plain path.
const P = { check: 'M5 12.5l4.5 4.5L19 7.5' };
export function Icon({ name, size = 20, color }) {
  const svg = ICONS[ICON_FILES[name]];
  if (svg) return html`<span class="ic" aria-hidden="true" style=${{ width: size, height: size, color }} dangerouslySetInnerHTML=${{ __html: svg }}></span>`;
  return html`<svg width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke=${color || 'currentColor'} stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d=${P[name] || ''} /></svg>`;
}

/* ---------- iOS chrome (Figma: ios/status-bar, ios/home-indicator) ---------- */
export const StatusBar = ({ dark }) => html`
  <div class=${cx('status-bar', dark && 'on-dark')} aria-hidden="true"><span class="time">9:41</span><span class="island"></span>
    <span class="ind"><i style=${{ height: 4 }}></i><i style=${{ height: 6 }}></i><i style=${{ height: 8 }}></i><i style=${{ height: 10 }}></i><i></i></span></div>
  <div class="native-safe" aria-hidden="true"></div>`;
export const HomeIndicator = ({ dark }) => html`<div class=${cx('home-indicator', dark && 'on-dark')} aria-hidden="true"></div>`;

// Every screen: status bar, content, home indicator. Phones hide the drawn chrome and use safe areas.
export function Screen({ children, dark, className, style, label }) {
  return html`<section class=${cx('screen-inner', className)} style=${{ display: 'flex', flexDirection: 'column', height: '100%', background: dark ? '#111' : '#fff', ...style }} aria-label=${label}>
    <${StatusBar} dark=${dark} />${children}<${HomeIndicator} dark=${dark} /></section>`;
}

/* ---------- glass (Figma: pk/glass-icon · 36, pk/glass-icon · 56, pk/glass-button) ---------- */
export const GlassIcon = ({ icon, label, onClick, lg, children, className }) => html`
  <button class=${cx('g-icon press', lg && 'lg', className)} aria-label=${label} onClick=${onClick}>
    <span class=${cx('glass', !lg && 'glass-sm')}>${children || html`<${Icon} name=${icon} size=${lg ? 24 : 20} />`}</span></button>`;

export const Button = ({ children, onClick, disabled, dark, sm, className, style, type = 'button' }) => html`
  <button type=${type} class=${cx('btn press', dark ? 'btn-dark' : 'glass', sm && 'sm', className)} style=${style} onClick=${onClick} disabled=${disabled}>${children}</button>`;

export function TopBar({ back = true, onBack, right, center, close, fade }) {
  const app = useApp();
  return html`<div class=${cx('topbar', fade && 'fade')}>
    ${back ? html`<button class="back press" aria-label=${close ? 'Close' : 'Back'} onClick=${onBack || (() => app.pop())}>
      <span class="glass glass-sm"><${Icon} name=${close ? 'close' : 'chevL'} size=${20} /></span></button>` : html`<span style=${{ width: 44 }}></span>`}
    ${center && html`<div class="center">${center}</div>`}
    <div style=${{ display: 'flex', gap: 4 }}>${right}</div></div>`;
}

/* ---------- Payke AI mark (Figma: Payke AI · motion on Home) ---------- */
// state: idle (light sweep) · listening (strokes part 28 pt, light bars track level) · column (words between the brackets)
//        thinking (only the glass turns) · resolve
export function PaykeMark({ state = 'idle', level = 0, size = 180, children, style }) {
  const bars = [0.55, 1, 0.8, 0.65].map((k, i) => 6 + Math.round(28 * Math.min(1, level * k * (0.7 + ((i * 37) % 10) / 20))));
  const mask = `url("${asset('ai/glass-top.svg')}")`;
  return html`<div class=${cx('mark', `is-${state}`)} style=${{ transform: size !== 180 ? `scale(${size / 180})` : undefined, '--glass-mask': mask, ...style }} aria-hidden="true">
    <div class="layer ink" dangerouslySetInnerHTML=${{ __html: SVG.ink }}></div>
    <div class="glass-layer">
      <div class="layer glass-top" dangerouslySetInnerHTML=${{ __html: SVG.top }}></div>
      <div class="layer glass-bottom" dangerouslySetInnerHTML=${{ __html: SVG.bottom }}></div>
    </div>
    <div class="sweep"></div>
    <div class="bars">${bars.map((hgt, i) => html`<i key=${i} style=${{ height: state === 'listening' ? hgt : 6 }}></i>`)}</div>
    ${children}</div>`;
}

/* ---------- ask bar (Figma: pk/ask-bar) — one capsule: type, or tap the mic to speak ---------- */
// `voiceOn` (optional): Home runs voice itself on the stage → pass { t0, onCancel, onStop } and an onMic handler.
export function AskBar({ placeholder = 'Ask Payke anything', onAsk, trailing = 'scan', onTrailing, onFocusField, rotate, disabled, onMic, voiceOn }) {
  const app = useApp();
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [voice, setVoice] = useState(null); // { t0, text }
  const [ph, setPh] = useState(0);
  const session = useRef();
  const inputRef = useRef();
  useEffect(() => { // placeholder rotation every 4 s (Figma: PLACEHOLDER · ROTATION)
    if (!rotate || typing || voice || reducedMotion()) return;
    const t = setInterval(() => setPh(i => (i + 1) % rotate.length), 4000);
    return () => clearInterval(t);
  }, [rotate, typing, voice]);
  useEffect(() => { if (typing) inputRef.current?.focus(); }, [typing]);
  useEffect(() => () => session.current?.cancel?.(), []);
  const [, tick] = useState(0);
  useEffect(() => { if (!voice) return; const t = setInterval(() => tick(x => x + 1), 500); return () => clearInterval(t); }, [voice]);

  const startVoice = async () => {
    if (!app.online) return app.say('Voice needs a connection');
    setVoice({ t0: Date.now(), text: '' });
    session.current = await listen({
      language: app.profile.language,
      onText: tx => setVoice(v => v && { ...v, text: tx }),
      onEnd: reason => {
        setVoice(v => { if (reason === 'done' && v?.text) setTimeout(() => onAsk?.(v.text, 'voice'), 0); return null; });
        if (reason === 'denied') app.say('Microphone is off · type instead');
        if (reason === 'nospeech') app.say('I didn’t catch that · try again');
      },
    });
  };
  const submit = e => { e?.preventDefault(); const q = text.trim(); if (!q) return; setText(''); setTyping(false); onAsk?.(q, 'typed'); };
  useEffect(() => { if (!voiceOn) return; const t = setInterval(() => tick(x => x + 1), 500); return () => clearInterval(t); }, [voiceOn]);
  const live = voiceOn || voice;
  const secs = live ? Math.floor((Date.now() - live.t0) / 1000) : 0;
  const label = rotate ? rotate[ph] : placeholder;

  return html`<div class="askrow">
    ${live ? html`<div class="askbar glass listening" role="group" aria-label="Listening">
        <button class="mic press" aria-label="Cancel" onClick=${() => { if (voiceOn) return voiceOn.onCancel(); session.current?.cancel?.(); setVoice(null); }}><${Icon} name="close" size=${20} /></button>
        <span class="timer" aria-live="polite">0:${String(secs).padStart(2, '0')}</span>
        <button class="stop press" aria-label="Stop" onClick=${() => (voiceOn ? voiceOn.onStop() : session.current?.stop?.())}><i></i></button>
        ${voice?.text && html`<span class="sr" aria-live="polite">${voice.text}</span>`}
      </div>` : html`<form class="askbar glass" onSubmit=${submit} style=${disabled ? { opacity: .5 } : null}>
        <span class="mark24"><${Icon} name="logo" size=${24} /></span>
        ${typing ? html`<input ref=${inputRef} class="field" value=${text} enterkeyhint="search" aria-label=${placeholder}
            onInput=${e => setText(e.target.value)} onBlur=${() => !text && setTyping(false)} placeholder=${placeholder} />`
          : html`<button type="button" class="field" disabled=${disabled} onClick=${() => (onFocusField ? onFocusField() : setTyping(true))}>
              <span key=${ph} class=${rotate ? 'placeholder-rot' : ''}>${label}</span></button>`}
        <button type="button" class="mic press" aria-label="Speak" onClick=${onMic || startVoice} disabled=${disabled}><${Icon} name="mic" size=${24} /></button>
      </form>`}
    ${trailing && !live && html`<${GlassIcon} lg icon=${trailing === 'more' ? null : trailing === 'close' ? 'close' : 'scan'} label=${trailing === 'more' ? 'More actions' : trailing === 'close' ? 'Close' : 'Scan'}
      onClick=${onTrailing || (() => app.push('scan'))}>${trailing === 'more' ? html`<${Icon} name="more" size=${24} />` : null}</${GlassIcon}>`}
    ${voice?.text && !voiceOn && html`<div class="glass" style=${{ position: 'absolute', bottom: 68, left: 0, right: 0, borderRadius: 18, padding: '10px 14px', fontSize: 15 }}>${voice.text}</div>`}
  </div>`;
}

/* ---------- product row (Figma: result row, saved row, recent row) ---------- */
export const Thumb = ({ p, size = 72 }) => html`<span class="thumb" style=${{ width: size, height: size }}>${p.image ? html`<img src=${p.image.startsWith('http') ? p.image : asset(p.image)} alt="" loading="lazy" />` : null}</span>`;
export const priceMeta = p => [p.size, p.price && `≈ ${yen(p.price)}`, p.price && usd(p.price)].filter(Boolean).join(' · ');
export function ProductRow({ p, sub, meta, note, onClick }) {
  return html`<button class="prow press" onClick=${onClick}>
    <${Thumb} p=${p} />
    <span class="txt"><span class="name">${p.name}</span><span class="t-small">${sub ?? p.sub}</span>
      ${note && html`<span class="note"><${Icon} name="warn" size=${12} />${note}</span>`}
      <span class="t-mono">${meta ?? (p.category === 'drinks' && p.sizeNote ? p.sizeNote : priceMeta(p))}</span></span></button>`;
}

export const ListRow = ({ icon, label, value, onClick, chevron = true, style }) => html`
  <button class=${cx('lrow press', icon && 'has-icon')} style=${style} onClick=${onClick}>${icon && html`<${Icon} name=${icon} size=${24} />`}<span>${label}</span>
    ${value && html`<span class="val">${value}</span>`}${chevron && html`<span class="chev" style=${{ marginLeft: value ? -12 : 'auto' }}><${Icon} name="chevR" size=${24} /></span>`}</button>`;

export const Pills = ({ items, value, onChange, multi }) => html`
  <div class="pills" role=${multi ? 'group' : 'tablist'}>${items.map(it => {
    const on = multi ? value.includes(it.id) : value === it.id;
    return html`<button key=${it.id} role=${multi ? undefined : 'tab'} aria-pressed=${multi ? on : undefined} aria-selected=${multi ? undefined : on}
      class=${cx('pill glass glass-sm press', on && 'on')} onClick=${() => onChange(it.id)}>${it.label}</button>`; })}</div>`;

export const Tabs = ({ items, value, onChange }) => html`
  <div class="tabs" role="tablist">${items.map(it => html`<button key=${it.id} role="tab" aria-selected=${value === it.id}
    class=${cx('tab', value === it.id && 'on')} onClick=${() => onChange(it.id)}>${it.label}</button>`)}</div>`;

export const AlertBanner = ({ children, icon = 'warn' }) => html`<div class="alert" role="note"><${Icon} name=${icon} size=${24} /><span>${children}</span></div>`;

/* ---------- sheet with drag-to-dismiss (Figma: S2 Quick result, O1a, O2a) ---------- */
export function Sheet({ onClose, children, full, float, label }) {
  const ref = useRef(); const drag = useRef(null);
  const down = e => { if (e.target.closest('input,button,a,.no-drag')) return; drag.current = { y: e.clientY, dy: 0 }; ref.current.setPointerCapture?.(e.pointerId); };
  const move = e => { if (!drag.current) return; const dy = Math.max(0, e.clientY - drag.current.y); drag.current.dy = dy; ref.current.style.transform = `translateY(${dy}px)`; ref.current.style.animation = 'none'; };
  const up = () => { if (!drag.current) return; const { dy } = drag.current; drag.current = null; if (dy > 110) onClose(); else { ref.current.style.transition = 'transform .3s var(--ios)'; ref.current.style.transform = ''; setTimeout(() => ref.current && (ref.current.style.transition = ''), 300); } };
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return html`<div class="scrim" style=${float ? { background: 'rgba(0,0,0,.25)' } : null} onClick=${onClose}></div>
    <div ref=${ref} class=${cx('sheet', full && 'full', float && 'float')} role="dialog" aria-modal="true" aria-label=${label} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}>
      <div class="grabber"></div>${children}</div>`;
}

/* ---------- glass menu (Figma: E6 · Menu, C · Menu, A1 · Menu) ---------- */
export function Menu({ items, onClose }) {
  return html`<div class="scrim" style=${{ background: 'rgba(255,255,255,.6)' }} onClick=${onClose}></div>
    <div class="menu glass" role="menu">${items.map(it => html`<button key=${it.label} role="menuitem" onClick=${() => { onClose(); it.onClick(); }}>
      <${Icon} name=${it.icon} size=${24} />${it.label}</button>`)}</div>
    <div style=${{ position: 'absolute', right: 24, bottom: 'calc(var(--safe-bottom) + 8px)', zIndex: 43 }}><${GlassIcon} lg icon="close" label="Close menu" onClick=${onClose} /></div>`;
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return html`<div key=${toast.n} class="toast" role="status"><${Icon} name=${toast.text.startsWith('Saved') ? 'bookmarkFill' : 'check'} fill=${toast.text.startsWith('Saved')} size=${24} />${toast.text}</div>`;
}

export const Label = ({ children, style }) => html`<p class="t-label" style=${style}>${children}</p>`;
