// Shared kit for the ten Payke AI directions (explore/glass-0N, explore/island-0N).
// A direction calls boot({...}) with its rationale and a mount(screen, ctl) that returns set(state, prev).
// The kit owns: the phone (status bar, real Island cut-out, home indicator), the Payke product page behind,
// the 11-state scrubber (click, ←/→, Play), the ask → think → search → respond sequence, and the real Payke mark.
import { startMark, BOX } from '/src/mark.js';

export const STATES = [
  ['idle', 'Idle'], ['activated', 'Activated'], ['typing', 'Typing'], ['listening', 'Listening'], ['thinking', 'Thinking'],
  ['searching', 'Searching'], ['responding', 'Responding'], ['completed', 'Completed'], ['followup', 'Follow-up'], ['error', 'Error'], ['dismissed', 'Dismissed'],
];

// One real conversation, from the app's own answer for this product (Senka Perfect Whip, fragrance alert on).
export const C = {
  product: { name: 'Senka Perfect Whip', ja: 'センカ パーフェクトホイップ', price: '≈ ¥528', usd: '$3.36 · 120 g', img: '/assets/products/senka-perfect-whip.png' },
  q: 'Is it OK for sensitive skin?',
  lead: 'Payke can’t promise that. Two things to know:',
  points: [['It contains fragrance', 'That’s one of your alerts. Fragrance is a common irritant for sensitive skin.'],
           ['Its listing doesn’t mention sensitive skin', 'The maker describes a fine foam that cleans thoroughly; there’s no sensitive-skin claim to rely on.']],
  sources: ['Maker page · senka.jp', 'Ingredient list (JP)', 'Your alerts · Fragrance'],
  follow: ['Anything fragrance-free?', 'How do I use it?'],
  follow2: ['How do I use it?', 'Where to find it'],
  fq: 'Anything fragrance-free?',
  fa: 'No fragrance-free face wash is in Payke yet. For the step after washing, this lotion is fragrance-free:',
  picks: [['Hada Labo Gokujyun Premium', 'Face lotion · 170 mL', '/assets/products/hada-labo-premium.png']],
  err: 'No connection, so Payke can’t check the maker page. Your alerts still apply: it contains fragrance.',
};

// timings of the answer sequence (ms); a direction may read them for its own motion
export const T = { think: 1300, search: 1500, respond: 1700 };

const ICON_NAMES = ['scan', 'info', 'compare', 'bookmark']; // Scan, Understand, Compare, Saved (as in the app)
let svgs;
const loadSvgs = () => (svgs ||= Promise.all(['/assets/ai/ink.svg', ...ICON_NAMES.map(n => `/assets/icons/${n}.svg`)].map(u => fetch(u).then(r => r.text()))));

/** The real Payke mark on a canvas, `size` px for the 180-unit mark. read() → mark state (idle|listening|column|thinking|resolve), level() → 0..1 */
export function mark(size, read, level = () => 0) {
  const c = document.createElement('canvas'); c.className = 'kit-mark';
  const k = size / 180; c.style.width = BOX.w * k + 'px'; c.style.height = BOX.h * k + 'px'; c.style.margin = `${BOX.top * k}px 0 0 ${BOX.left * k}px`;
  const holder = document.createElement('span'); holder.style.cssText = `display:inline-block;width:${size}px;height:${size}px;overflow:visible;position:relative;flex:none`;
  c.style.position = 'absolute'; c.style.left = 0; c.style.top = 0; holder.append(c);
  loadSvgs().then(([ink, ...icons]) => startMark(c, ink, () => ({ state: read(), level: level() }), icons));
  return holder;
}
/** Kit state → the mark's own states */
export const markState = s => ({ listening: 'listening', typing: 'column', thinking: 'thinking', searching: 'thinking', responding: 'resolve', completed: 'resolve', followup: 'thinking' }[s] || 'idle');

export const h = (tag, attrs = {}, ...kids) => { const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'style' && typeof v === 'object' ? Object.assign(el.style, v) : k.startsWith('on') ? el.addEventListener(k.slice(2), v) : el.setAttribute(k, v);
  el.append(...kids.flat().filter(x => x != null && x !== false)); return el; };

/** Types text into el, char by char; returns a cancel function. */
export function typeInto(el, text, ms = 45, done) { let i = 0, id; const step = () => { el.textContent = text.slice(0, ++i); if (i < text.length) id = setTimeout(step, ms); else done?.(); }; id = setTimeout(step, ms); return () => clearTimeout(id); }

/** A fake mic level 0..1 (speech-like envelope) for the listening state */
export const voice = () => { const t = performance.now() / 1000; return Math.max(0, 0.45 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.2 * Math.sin(t * 17)); };

export function boot({ id, kind, title, one, meta, mount, badge }) {
  document.title = `${id} · ${title} · Payke AI directions`;
  document.body.className = 'kit';
  const screen = h('div', { class: 'kit-screen' });
  const app = h('div', { class: 'kit-app', 'aria-hidden': 'true' },
    h('div', { class: 'top' }, h('span', { class: 'back glass glass-sm' }, '‹')),
    h('div', { class: 'shot' }, h('img', { src: C.product.img, alt: '' })),
    h('h1', {}, C.product.name), h('div', { class: 'ja' }, C.product.ja),
    h('div', { class: 'price' }, C.product.price, h('small', {}, C.product.usd)),
    h('div', { class: 'alert' }, '⚠︎  Contains fragrance, one of your alerts'),
    h('div', { class: 'tabs2' }, h('b', {}, 'Overview'), h('span', {}, 'Ingredients'), h('span', {}, 'How to use')),
    h('p', {}, 'A micro-foam face wash that cleans thoroughly without stripping.'));
  const island = h('div', { class: 'kit-island' });
  const phone = h('div', { class: 'kit-phone' }, app, screen, h('div', { class: 'kit-status' }, h('span', {}, '9:41'), h('i')), island, h('div', { class: 'kit-home' }));
  const wrap = h('div', { class: 'kit-stagewrap' }, phone);

  let state = 'idle', timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const btns = STATES.map(([s, label]) => h('button', { onclick: () => { clear(); go(s); } }, label));
  const play = h('button', { class: 'play', onclick: () => playAll() }, '▶ Play all');
  const sec = (name, body) => h('section', { class: 'kit-sec' }, h('h2', {}, name), ...[].concat(body).map(b => typeof b === 'string' ? h('p', {}, b) : h('ul', {}, ...b.map(x => h('li', {}, x)))));
  const panel = h('div', { class: 'kit-panel' },
    h('div', {}, h('div', { class: 'crumb' }, h('a', { href: '../index.html' }, '← All ten directions'), h('span', {}, `${kind === 'glass' ? 'Liquid Glass' : 'Dynamic Island'} · ${id}`)),
      h('h1', {}, title), h('p', { class: 'one' }, one), badge && h('div', { style: { marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' } }, ...badge.map(([cls, t]) => h('span', { class: `kit-badge ${cls}` }, t)))),
    h('div', {}, h('div', { class: 'kit-states' }, ...btns, play), h('p', { class: 'kit-hint' }, 'The prototype is live: tap the bar, type, press Return, tap the mic. Or scrub the states here (← →).')),
    sec('Concept', meta.concept), sec('Purpose', meta.purpose), sec('UX', meta.ux), sec('Brand', meta.brand), sec('Visual', meta.visual), sec('Motion', meta.motion),
    sec('Feasibility', meta.feasibility), sec('Trade-offs', meta.tradeoffs),
    h('div', { class: 'kit-sec two' }, sec('Strengths', [meta.strengths]), sec('Weaknesses', [meta.weaknesses])));
  document.body.append(wrap, panel);

  // fit the phone to the window height
  const fit = () => { const k = Math.min(1, (innerHeight - 48) / 894); phone.style.transform = `scale(${k})`; wrap.style.width = 402 * k + 'px'; wrap.style.height = 874 * k + 'px'; };
  fit(); addEventListener('resize', fit);

  const ctl = {
    get state() { return state; }, island, app, screen,
    go: s => go(s),
    /** run the answer: thinking → searching → responding → completed (or a follow-up's version) */
    ask: (follow = false) => { clear(); go(follow ? 'followup' : 'thinking');
      const seq = follow ? [[T.think + T.search, 'responding'], [T.think + T.search + T.respond, 'completed']]
                         : [[T.think, 'searching'], [T.think + T.search, 'responding'], [T.think + T.search + T.respond, 'completed']];
      seq.forEach(([ms, s]) => timers.push(setTimeout(() => go(s), ms))); },
    after: (ms, fn) => timers.push(setTimeout(fn, ms)),
    followed: false,
  };
  const set = mount(screen, ctl);
  function go(s) { const prev = state; state = s; if (s === 'followup') ctl.followed = true; if (s === 'idle' || s === 'dismissed') ctl.followed = false;
    btns.forEach((b, i) => b.classList.toggle('on', STATES[i][0] === s)); set(s, prev); }
  function playAll() { clear(); let t = 0; const dur = { typing: 2200, listening: 2200, thinking: T.think, searching: T.search, responding: T.respond, completed: 1800, followup: T.think + T.search, error: 2200, dismissed: 1600 };
    STATES.forEach(([s]) => { timers.push(setTimeout(() => go(s), t)); t += dur[s] || 1400; }); timers.push(setTimeout(() => go('idle'), t)); }
  addEventListener('keydown', e => { if (e.target.closest('input,textarea,[contenteditable]')) return;
    const i = STATES.findIndex(([s]) => s === state); if (e.key === 'ArrowRight') { clear(); go(STATES[Math.min(10, i + 1)][0]); } if (e.key === 'ArrowLeft') { clear(); go(STATES[Math.max(0, i - 1)][0]); } });
  go(new URLSearchParams(location.search).get('state') || 'idle');
  return ctl;
}

/** Page shell every direction's index.html uses */
export const HEAD = `<link rel="stylesheet" href="/src/styles.css"><link rel="stylesheet" href="/explore/kit/kit.css">`;

/** The answer's content for a state, shared so directions differ in container and motion, not in words.
 *  Returns an element; `onChip(text)` handles the follow-up chips, `onRetry` the error's retry. */
export function answerFor(s, { onChip, onRetry, followed } = {}) {
  const q = h('div', { class: 'kit-q' }, C.q);
  const src = (n, live) => h('div', { class: 'kit-srcs' }, ...C.sources.slice(0, n).map((x, i) => h('div', { class: `kit-src ${live && i === n - 1 ? 'live' : ''}` }, (live && i === n - 1 ? 'Reading · ' : '✓ ') + x)));
  const body = (stagger) => h('div', { class: `kit-ans ${stagger ? 'stagger' : ''}` }, h('p', { class: 'lead' }, C.lead),
    ...C.points.map(([t, d]) => h('div', { class: 'pt' }, h('b', {}, t), h('span', {}, d))));
  const chips = () => h('div', { class: 'kit-chips' }, ...(followed ? C.follow2 : C.follow).map(f => h('button', { class: 'kit-chip', onclick: () => onChip?.(f) }, f)));
  const pick = (stagger) => h('div', { class: `kit-ans ${stagger ? 'stagger' : ''}` }, h('div', { class: 'kit-q' }, C.fq), h('p', { class: 'lead' }, C.fa),
    ...C.picks.map(([n, m, img]) => h('div', { class: 'kit-pick' }, h('img', { src: img, alt: '' }), h('div', {}, h('b', {}, n), h('span', {}, m)))));
  switch (s) {
    case 'thinking': return h('div', {}, q, src(1, true));
    case 'searching': return h('div', {}, q, src(3, true));
    case 'responding': return followed ? h('div', {}, pick(true)) : h('div', {}, q, body(true));
    case 'completed': return followed ? h('div', {}, pick(false), chips()) : h('div', {}, q, body(false), h('div', { class: 'kit-src', style: { margin: '10px 0 12px' } }, C.sources.join(' · ')), chips());
    case 'followup': return h('div', {}, h('div', { class: 'kit-q dim' }, C.q), h('div', { class: 'kit-q' }, C.fq), src(1, true));
    case 'error': return h('div', {}, q, h('p', { class: 'kit-err' }, C.err), h('div', { class: 'kit-chips' }, h('button', { class: 'kit-chip', onclick: () => onRetry?.() }, 'Try again')));
    default: return h('div');
  }
}

/** The standard Payke ask bar + keyboard, for directions whose idea lives elsewhere (the Island ones).
 *  Returns { bar, kb, sync(s) }; sync moves it with the keyboard and sets its words per state. */
export function askBar(ctl, getSt, getLevel = () => 0, q = C.q) {
  const input = h('input', { placeholder: 'Ask about this product', 'aria-label': 'Ask Payke',
    onfocus: () => getSt() === 'idle' && ctl.go('activated'), oninput: () => ctl.state !== 'typing' && ctl.go('typing'),
    onkeydown: e => { if (e.key === 'Enter' && input.value.trim()) ctl.ask(ctl.state === 'completed'); } });
  const bar = h('div', { class: 'kit-bar' }, mark(26, () => markState(getSt()), getLevel), input,
    h('button', { class: 'kit-mic', 'aria-label': 'Speak', onclick: () => ctl.go(getSt() === 'listening' ? 'idle' : 'listening') }, h('img', { src: '/assets/icons/mic.svg', alt: '', width: 22 })));
  const kb = h('div', { class: 'kit-kb', 'aria-hidden': 'true' });
  let stop;
  const sync = s => { stop?.(); const up = s === 'activated' || s === 'typing'; bar.classList.toggle('up', up); kb.classList.toggle('on', up);
    const open = ['thinking', 'searching', 'responding', 'completed', 'followup', 'error'].includes(s);
    if (s !== 'typing') input.value = '';
    input.placeholder = { listening: 'Listening…', activated: 'Ask anything about Senka Perfect Whip' }[s] || (open ? 'Ask a follow-up' : 'Ask about this product');
    if (s === 'typing' && document.activeElement !== input) stop = typeInto({ set textContent(v) { input.value = v; } }, q, 55);
    if (!up) input.blur(); };
  return { bar, kb, input, sync };
}

/** Morph the Island cut-out: w, h, r (radius), y (top), extra CSS. The real one is 126 × 37 at top 11. */
export const ISLAND = { w: 126, h: 37, r: 18.5, y: 11 };
export function islandTo(el, { w = 126, h: hh = 37, r = 18.5, y = 11, ...rest } = {}) {
  Object.assign(el.style, { width: w + 'px', height: hh + 'px', marginLeft: -w / 2 + 'px', borderRadius: r + 'px', top: y + 'px', ...rest }); }

/** The mark for black backgrounds (Island, Live Activity): white chevrons; .spin adds the Viewfinder's four colours chasing round. */
export const islandMark = (size = 22) => h('span', { class: 'kit-imark', style: { width: size + 'px', height: size + 'px' } }, h('img', { src: '/assets/icons/logo.svg', alt: '' }));
