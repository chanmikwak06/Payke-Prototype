// Reusable components. Each maps to a Figma component or repeated layer group (name in the comment),
// so a design change in Figma means editing one component here.
import { html, useState, useEffect, useRef, asset, cx, yen, reducedMotion } from './lib.js';
import { useApp } from './store.js';
import { usd } from './data/products.js';
import { listen } from './services/device.js';

/* ---------- inline SVG for the Payke AI mark layers (Figma: Payke AI → Ink, Glass · Top, Glass · Bottom) ---------- */
export const SVG = {};
export async function preloadSvgs() {
  const files = { ink: 'ai/ink.svg', top: 'ai/glass-top.svg', bottom: 'ai/glass-bottom.svg' };
  await Promise.all(Object.entries(files).map(async ([k, f]) => {
    const t = await (await fetch(asset(f))).text();
    SVG[k] = t.replace(/ style="display: block;"/, '').replace(/preserveAspectRatio="none"/, 'preserveAspectRatio="xMidYMid meet"');
  }));
}

/* ---------- icons: 24 grid, 1.75 stroke, round caps (Figma icon/* family). Files exported from Figma are used where available. ---------- */
const P = {
  chevL: 'M15 5l-7 7 7 7', chevR: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
  more: null, search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
  pin: 'M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', compare: 'M4 8h13l-3-3M20 16H7l3 3',
  warn: 'M12 4l9 16H3L12 4zM12 10v4M12 17.2v.1', camera: 'M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4V8zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', copy: 'M8 4h8l4 4v12H8V4zM16 4v4h4M8 8H4v12h4',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5', image: 'M4 5h16v14H4V5zM4 16l5-5 4 4 2-2 5 5M15.5 9.5a1.5 1.5 0 1 0 0-.1', flash: 'M13 3L5 13h6l-1 8 8-10h-6l1-8z',
  wifiOff: 'M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.6M19 13a10 10 0 0 0-2.4-1.7M2 9.5a15 15 0 0 1 4.5-2.8M22 9.5A15 15 0 0 0 11 6', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.1',
  camOff: 'M3 3l18 18M9 5.5h6L16.5 8H20v10M17 19H4V8h3', speaker: 'M5 9v6h4l5 4V5L9 9H5zM17 9a4 4 0 0 1 0 6', check: 'M5 12.5l4.5 4.5L19 7.5',
  bookmarkFill: 'M7 4h10v16l-5-4-5 4V4z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', arrowUp: 'M12 19V5M6 11l6-6 6 6', directions: 'M12 3l9 9-9 9-9-9 9-9zM9 13v-2h5V9l2.5 2.5L14 14v-2h-3v1z',
};
export function Icon({ name, size = 20, fill = false, color }) {
  const file = { scan: 'icons/scan.svg', bookmark: 'icons/bookmark.svg', user: 'icons/user.svg', mic: 'icons/mic.svg', logo: 'icons/logo.svg', checkFig: 'icons/check.svg' }[name];
  if (file) return html`<img src=${asset(file)} width=${size} height=${size} alt="" />`;
  if (name === 'more') return html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill=${color || 'currentColor'} aria-hidden="true"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>`;
  return html`<svg width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true" fill=${fill ? (color || 'currentColor') : 'none'}
    stroke=${color || 'currentColor'} stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d=${P[name]} /></svg>`;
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

export const Button = ({ children, onClick, disabled, dark, sm, className, type = 'button' }) => html`
  <button type=${type} class=${cx('btn press', dark ? 'btn-dark' : 'glass', sm && 'sm', className)} onClick=${onClick} disabled=${disabled}>${children}</button>`;

export function TopBar({ back = true, onBack, right, center, close }) {
  const app = useApp();
  return html`<div class="topbar">
    ${back ? html`<button class="back press" aria-label=${close ? 'Close' : 'Back'} onClick=${onBack || (() => app.pop())}>
      <span class="glass glass-sm"><${Icon} name=${close ? 'close' : 'chevL'} size=${18} /></span></button>` : html`<span style=${{ width: 44 }}></span>`}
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
        ${voice.text && html`<span class="sr" aria-live="polite">${voice.text}</span>`}
      </div>` : html`<form class="askbar glass" onSubmit=${submit}>
        <span class="mark24"><${Icon} name="logo" size=${24} /></span>
        ${typing ? html`<input ref=${inputRef} class="field" value=${text} enterkeyhint="search" aria-label=${placeholder}
            onInput=${e => setText(e.target.value)} onBlur=${() => !text && setTyping(false)} placeholder=${placeholder} />`
          : html`<button type="button" class="field" disabled=${disabled} onClick=${() => (onFocusField ? onFocusField() : setTyping(true))}>
              <span key=${ph} class=${rotate ? 'placeholder-rot' : ''}>${label}</span></button>`}
        <button type="button" class="mic press" aria-label="Speak" onClick=${onMic || startVoice} disabled=${disabled}><${Icon} name="mic" size=${24} /></button>
      </form>`}
    ${trailing && html`<${GlassIcon} lg icon=${trailing === 'more' ? null : trailing === 'close' ? 'close' : 'scan'} label=${trailing === 'more' ? 'More actions' : trailing === 'close' ? 'Close' : 'Scan'}
      onClick=${onTrailing || (() => app.push('scan'))}>${trailing === 'more' ? html`<${Icon} name="more" size=${24} />` : null}</${GlassIcon}>`}
    ${voice?.text && !voiceOn && html`<div class="glass" style=${{ position: 'absolute', bottom: 68, left: 0, right: 0, borderRadius: 18, padding: '10px 14px', fontSize: 15 }}>${voice.text}</div>`}
  </div>`;
}

/* ---------- product row (Figma: result row, saved row, recent row) ---------- */
export const Thumb = ({ p, size = 52 }) => html`<span class="thumb" style=${{ width: size, height: size }}>${p.image ? html`<img src=${p.image.startsWith('http') ? p.image : asset(p.image)} alt="" loading="lazy" />` : null}</span>`;
export const priceMeta = p => [p.size, p.price && `≈ ${yen(p.price)}`, p.price && usd(p.price)].filter(Boolean).join(' · ');
export function ProductRow({ p, sub, meta, note, onClick }) {
  return html`<button class="prow press" onClick=${onClick}>
    <${Thumb} p=${p} />
    <span class="txt"><span class="name">${p.name}</span><span class="t-small">${sub ?? p.sub}</span>
      ${note && html`<span class="note"><${Icon} name="warn" size=${12} />${note}</span>`}
      <span class="t-mono" style=${{ fontSize: 12 }}>${meta ?? (p.category === 'drinks' && p.sizeNote ? p.sizeNote : priceMeta(p))}</span></span></button>`;
}

export const ListRow = ({ icon, label, value, onClick, chevron = true }) => html`
  <button class="lrow press" onClick=${onClick}>${icon && html`<${Icon} name=${icon} size=${20} />`}<span>${label}</span>
    ${value && html`<span class="val">${value}</span>`}${chevron && html`<span style=${{ marginLeft: value ? 0 : 'auto' }}><${Icon} name="chevR" size=${16} /></span>`}</button>`;

export const Pills = ({ items, value, onChange, multi }) => html`
  <div class="pills" role=${multi ? 'group' : 'tablist'}>${items.map(it => {
    const on = multi ? value.includes(it.id) : value === it.id;
    return html`<button key=${it.id} role=${multi ? undefined : 'tab'} aria-pressed=${multi ? on : undefined} aria-selected=${multi ? undefined : on}
      class=${cx('pill glass glass-sm press', on && 'on')} onClick=${() => onChange(it.id)}>${it.label}</button>`; })}</div>`;

export const Tabs = ({ items, value, onChange }) => html`
  <div class="tabs" role="tablist">${items.map(it => html`<button key=${it.id} role="tab" aria-selected=${value === it.id}
    class=${cx('tab', value === it.id && 'on')} onClick=${() => onChange(it.id)}>${it.label}</button>`)}</div>`;

export const AlertBanner = ({ children, icon = 'warn' }) => html`<div class="alert glass glass-sm" role="note"><${Icon} name=${icon} size=${18} /><span>${children}</span></div>`;

/* ---------- sheet with drag-to-dismiss (Figma: S2 Quick result, O1a, O2a) ---------- */
export function Sheet({ onClose, children, full, label }) {
  const ref = useRef(); const drag = useRef(null);
  const down = e => { if (e.target.closest('input,button,a,.no-drag')) return; drag.current = { y: e.clientY, dy: 0 }; ref.current.setPointerCapture?.(e.pointerId); };
  const move = e => { if (!drag.current) return; const dy = Math.max(0, e.clientY - drag.current.y); drag.current.dy = dy; ref.current.style.transform = `translateY(${dy}px)`; ref.current.style.animation = 'none'; };
  const up = () => { if (!drag.current) return; const { dy } = drag.current; drag.current = null; if (dy > 110) onClose(); else { ref.current.style.transition = 'transform .3s var(--ios)'; ref.current.style.transform = ''; setTimeout(() => ref.current && (ref.current.style.transition = ''), 300); } };
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return html`<div class="scrim" onClick=${onClose}></div>
    <div ref=${ref} class=${cx('sheet', full && 'full')} role="dialog" aria-modal="true" aria-label=${label} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}>
      <div class="grabber"></div>${children}</div>`;
}

/* ---------- glass menu (Figma: E6 · Menu, C · Menu, A1 · Menu) ---------- */
export function Menu({ items, onClose }) {
  return html`<div class="scrim" style=${{ background: 'rgba(255,255,255,.55)' }} onClick=${onClose}></div>
    <div class="menu glass" role="menu">${items.map(it => html`<button key=${it.label} role="menuitem" onClick=${() => { onClose(); it.onClick(); }}>
      <${Icon} name=${it.icon} size=${18} />${it.label}</button>`)}</div>
    <div style=${{ position: 'absolute', right: 24, bottom: 'calc(var(--safe-bottom) + 8px)', zIndex: 43 }}><${GlassIcon} lg icon="close" label="Close menu" onClick=${onClose} /></div>`;
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return html`<div key=${toast.n} class="toast" role="status"><${Icon} name=${toast.text.startsWith('Saved') ? 'bookmarkFill' : 'check'} fill=${toast.text.startsWith('Saved')} size=${16} />${toast.text}</div>`;
}

export const Label = ({ children, style }) => html`<p class="t-label" style=${style}>${children}</p>`;
