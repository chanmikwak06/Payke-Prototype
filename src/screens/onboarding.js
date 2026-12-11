// Onboarding survey · prototype_v.2 (Figma section 619:25098): O1–O5 → O6 Ready → Home. Splash and Welcome are in opening.js.
// The same step screens are reused from Profile with { edit: true } (R1a–R1d): footer says Done, no Skip.
import { html, useState, useEffect, useRef, asset, reducedMotion } from '../lib.js';
import { animate } from 'motion';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, Sheet, Label } from '../components.js';
import { CATEGORIES, ALERTS, PRIORITIES, CITIES, LANGUAGES, MORE_LANGUAGES, prioritiesOf } from '../data/products.js';

const STEPS = ['ob-language', 'ob-trip', 'ob-interests', 'ob-alerts', 'ob-priority'];
const fmt = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const tripLabel = d => d?.from && d?.to ? `${fmt(d.from)} – ${fmt(d.to)} · ${Math.round((new Date(d.to) - new Date(d.from)) / 864e5)} nights` : 'Dates not set';

// pk/progress (Figma O1–O5 nav center): 15 bars, 69 × 16; three more fill in at each step.
const BARS = [[0, 3], [5.5, 1], [9, 4], [15.5, 1], [19, 2], [23.5, 5], [31, 1], [34.5, 3], [40, 1], [43.5, 4], [50, 1], [53.5, 2], [58, 1], [61.5, 3], [67, 2]];
const ProgressCode = ({ step }) => html`<div role="img" aria-label=${`Step ${step + 1} of 5`} style=${{ position: 'relative', width: 69, height: 16 }}>
  ${BARS.map(([x, w], i) => html`<i key=${i} style=${{ position: 'absolute', left: x, top: 0, width: w, height: 16, background: i < (step + 1) * 3 ? 'var(--ink)' : '#ccc', transition: 'background .45s cubic-bezier(0.32,0.72,0,1)' }}></i>`)}</div>`;

// O1–O5 layout (Figma 619:25136): Nav 52 (pk/glass-back 44 · pk/progress · Skip 44) · Content pt32 px24 gap12 ·
// Large Title 34/41 −0.34 · Space 28 · options · Footer pt16 pb8 px24.
function Step({ step, edit, title, children, canContinue = true, onContinue, finishLabel = 'Continue', note }) {
  const app = useApp();
  const next = () => {
    onContinue?.();
    if (edit) return app.pop();
    const i = STEPS.indexOf(step);
    app.push(i < STEPS.length - 1 ? STEPS[i + 1] : 'ob-ready');
  };
  return html`<${Screen} label=${title.replace('\n', ' ')}>
    <div style=${{ height: 52, display: 'flex', alignItems: 'center', padding: '0 24px', flex: 'none' }}>
      <div style=${{ width: 110 }}><button class="press glass glass-sm" aria-label="Back" onClick=${() => app.pop()} style=${{ width: 44, height: 44, borderRadius: 22, display: 'grid', placeItems: 'center' }}><${Icon} name="chevL" size=${22} /></button></div>
      <div style=${{ flex: 1, display: 'flex', justifyContent: 'center' }}>${!edit && html`<${ProgressCode} step=${STEPS.indexOf(step)} />`}</div>
      <div style=${{ width: 110, display: 'flex', justifyContent: 'flex-end' }}>${!edit && html`<button class="btn sm glass glass-sm press" style=${{ height: 44, padding: '0 16px', fontSize: 16 }} onClick=${() => app.push(STEPS[STEPS.indexOf(step) + 1] || 'ob-ready')}>Skip</button>`}</div>
    </div>
    <div class="body no-pad-b" style=${{ paddingTop: 32, paddingBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h1 style=${{ whiteSpace: 'pre-line', margin: 0, font: '500 34px/41px var(--sans)', letterSpacing: '-0.34px' }}>${title}</h1>
      <div style=${{ height: 28, flex: 'none' }}></div>
      ${children}
    </div>
    <div style=${{ padding: '16px 24px calc(var(--safe-bottom) + 8px)', display: 'grid', gap: 12, flex: 'none' }}>${note && html`<p class="t-small" style=${{ textAlign: 'center', fontSize: 12 }}>${note}</p>`}
      <${Button} disabled=${!canContinue} onClick=${next}>${edit ? 'Done' : finishLabel}</${Button}></div>
  </${Screen}>`;
}

// Option row (Figma "Option · …"): 56 tall, radius 28, px20, label 16 (CJK 17 in Noto Sans), selected = 20 pt check.
const CJK = { '한국어': 'Noto Sans KR', '繁體中文': 'Noto Sans TC', '简体中文': 'Noto Sans TC', '日本語': 'Noto Sans JP' };
const Option = ({ on, onClick, children, sub }) => html`<button class="btn glass press" aria-pressed=${on} onClick=${onClick}
  style=${{ height: 56, borderRadius: 28, padding: '0 20px', justifyContent: 'space-between', flex: 'none' }}>
  <span style=${{ textAlign: 'left', ...(CJK[children] ? { fontFamily: `"${CJK[children]}", var(--sans)`, fontSize: 17 } : { fontSize: 16 }) }}>${children}${sub && html`<br /><span class="t-small t-muted" style=${{ fontSize: 12 }}>${sub}</span>`}</span>${on && html`<${Icon} name="check" size=${20} />`}</button>`;

export function Language({ params }) {
  const app = useApp(); const [lang, setLang] = useState(app.profile.language); const [more, setMore] = useState(false);
  const set = l => { setLang(l); app.setProfile(p => ({ ...p, language: l })); };
  return html`<${Step} step="ob-language" edit=${params.edit} title=${'Choose your\nlanguage'} canContinue=${!!lang}>
    <div style=${{ display: 'grid', gap: 12 }}>${LANGUAGES.map(l => html`<${Option} key=${l} on=${lang === l} onClick=${() => set(l)}>${l}</${Option}>`)}
      ${MORE_LANGUAGES.includes(lang) && html`<${Option} on onClick=${() => {}}>${lang}</${Option}>`}
      <${Option} onClick=${() => setMore(true)}>More languages</${Option}></div>
    ${more && html`<${Sheet} label="More languages" onClose=${() => setMore(false)}>
      <h2 style=${{ margin: 0, font: '500 34px/41px var(--sans)', letterSpacing: '-0.34px' }}>More languages</h2>
      <div style=${{ height: 28, flex: 'none' }}></div>
      <div style=${{ display: 'grid', gap: 12, overflow: 'auto' }}>${MORE_LANGUAGES.map(l => html`<${Option} key=${l} on=${lang === l} onClick=${() => { set(l); setMore(false); }}>${l}</${Option}>`)}</div></${Sheet}>`}
  </${Step}>`;
}

export function Trip({ params }) {
  const app = useApp(); const { profile } = app;
  const [q, setQ] = useState(''); const [searching, setSearching] = useState(false); const [dates, setDates] = useState(false);
  const matches = CITIES.filter(([c, k]) => (c + ' ' + k).toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  const pick = ([city, country]) => { app.setProfile(p => ({ ...p, city, country })); setSearching(false); setQ(''); };
  return html`<${Step} step="ob-trip" edit=${params.edit} title=${'Where are you\nshopping?'} canContinue=${!!profile.city}>
    <label class="btn glass" style=${{ height: 48, justifyContent: 'flex-start', gap: 10, borderRadius: 24 }}>
      <${Icon} name="search" size=${18} /><input aria-label="Search a city" placeholder="Search a city" value=${q} onFocus=${() => setSearching(true)}
        onInput=${e => setQ(e.target.value)} style=${{ border: 0, outline: 0, background: 'transparent', flex: 1, fontSize: 15 }} /></label>
    ${searching ? html`<div style=${{ marginTop: 8 }}>${matches.map(m => html`<button key=${m[0]} class="lrow press" onClick=${() => pick(m)}>
        <${Icon} name="pin" size=${18} /><span>${m[0]}<br /><span class="t-small t-muted" style=${{ fontSize: 12 }}>${m[1]}</span></span></button>`)}</div>`
      : html`<div class="stack-v" style=${{ marginTop: 12 }}>
        ${profile.city && html`<${Option} on onClick=${() => setSearching(true)}>${profile.city}, ${profile.country}</${Option}>`}
        <${Label} style=${{ marginTop: 20 }}>Dates · optional</${Label}>
        <${Option} onClick=${() => setDates(true)}>${profile.dates?.from ? tripLabel(profile.dates) : 'Add dates'}</${Option}></div>`}
    ${dates && html`<${DatesSheet} onClose=${() => setDates(false)} />`}
  </${Step}>`;
}

function DatesSheet({ onClose }) {
  const app = useApp(); const [from, setFrom] = useState(app.profile.dates?.from); const [to, setTo] = useState(app.profile.dates?.to);
  const [month, setMonth] = useState(11); // December 2026
  const days = new Date(2026, month + 1, 0).getDate(), first = new Date(2026, month, 1).getDay();
  const iso = d => `2026-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const tap = d => { const v = iso(d); if (!from || (from && to) || v < from) { setFrom(v); setTo(null); } else setTo(v); };
  const inRange = v => from && to && v >= from && v <= to;
  return html`<${Sheet} label="When are you going?" onClose=${onClose}>
    <h2 class="t-hero" style=${{ fontSize: 24, margin: '0 0 14px' }}>When are you going?</h2>
    <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      ${[['Arrive', from], ['Leave', to]].map(([l, v]) => html`<div key=${l} class="glass" style=${{ borderRadius: 14, padding: '8px 12px' }}><p class="t-label">${l}</p><p class="t-body" style=${{ fontSize: 14 }}>${v ? fmt(v) : 'Select'}</p></div>`)}</div>
    <p class="t-small t-muted" style=${{ margin: '8px 0 12px', fontSize: 12 }}>${from && !to ? 'Now tap the day you leave.' : 'Tap the day you arrive.'}</p>
    <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><p class="t-body" style=${{ fontSize: 14 }}>${new Date(2026, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
      <span><button class="back" aria-label="Previous month" onClick=${() => setMonth(m => Math.max(0, m - 1))}><${Icon} name="chevL" size=${16} /></button><button class="back" aria-label="Next month" onClick=${() => setMonth(m => Math.min(11, m + 1))}><${Icon} name="chevR" size=${16} /></button></span></div>
    <div class="no-drag" style=${{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', columnGap: 0, rowGap: 4, textAlign: 'center', font: '400 13px/1 var(--mono)' }}>
      ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => html`<span key=${'h' + i} class="t-muted" style=${{ padding: 6, fontSize: 10 }}>${d}</span>`)}
      ${Array.from({ length: first }, (_, i) => html`<span key=${'e' + i}></span>`)}
      ${Array.from({ length: days }, (_, i) => { const v = iso(i + 1), on = v === from || v === to, wd = (first + i) % 7;
        // one gray band across the range; ends round at the trip ends and at week/month edges
        const l = v === from || wd === 0 || i === 0 ? 20 : 0, r = v === to || wd === 6 || i === days - 1 ? 20 : 0;
        return html`<span key=${v} style=${{ background: inRange(v) ? 'var(--paper)' : 'transparent', borderRadius: `${l}px ${r}px ${r}px ${l}px` }}><button onClick=${() => tap(i + 1)} class=${on ? 'day-on' : ''} style=${{ width: '100%', height: 40, borderRadius: 20, background: on ? undefined : 'transparent', color: 'var(--ink)' }}>${i + 1}</button></span>`; })}</div>
    <div class="stack-v" style=${{ marginTop: 16 }}>
      <${Button} disabled=${!(from && to)} onClick=${() => { app.setProfile(p => ({ ...p, dates: { from, to } })); onClose(); }}>Done</${Button}>
      <button class="link-btn" onClick=${() => { app.setProfile(p => ({ ...p, dates: null })); onClose(); }}>Clear dates</button></div>
  </${Sheet}>`;
}

export function Interests({ params }) {
  const app = useApp(); const sel = app.profile.interests;
  const toggle = id => app.setProfile(p => ({ ...p, interests: p.interests.includes(id) ? p.interests.filter(x => x !== id) : [...p.interests, id] }));
  return html`<${Step} step="ob-interests" edit=${params.edit} title=${'What are you\nshopping for?'} canContinue=${sel.length > 0}>
    <div class="stagger" style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', columnGap: 12, rowGap: 24 }}>${CATEGORIES.map(c => {
      const on = sel.includes(c.id);
      return html`<button key=${c.id} class="press" aria-pressed=${on} onClick=${() => toggle(c.id)} style=${{ display: 'grid', gap: 6, textAlign: 'left' }}>
        <span style=${{ height: 110, borderRadius: 20, background: '#f0f0f0', display: 'grid', placeItems: 'center', position: 'relative' }}>
          <img src=${asset(c.image)} alt="" style=${{ width: 70, height: 70, objectFit: 'contain' }} />
          <span class="glass glass-sm" style=${{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, display: 'grid', placeItems: 'center' }}>${on && html`<${Icon} name="check" size=${16} />`}</span></span>
        <span style=${{ fontSize: 13 }}>${c.label}</span></button>`; })}</div>
  </${Step}>`;
}

export function Alerts({ params }) {
  const app = useApp(); const sel = app.profile.alerts;
  const answered = params.edit || app.profile.alertsSet || sel.length > 0;
  const toggle = id => app.setProfile(p => ({ ...p, alertsSet: true, alerts: id === 'none' ? [] : p.alerts.includes(id) ? p.alerts.filter(x => x !== id) : [...p.alerts, id] }));
  return html`<${Step} step="ob-alerts" edit=${params.edit} title=${'Anything\nto avoid?'} canContinue=${answered} note="For severe allergies, always check the package.">
    <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>${[...ALERTS, { id: 'none', label: 'None' }].map(a => {
      const on = a.id === 'none' ? answered && sel.length === 0 : sel.includes(a.id);
      return html`<button key=${a.id} class="btn glass press" aria-pressed=${on} onClick=${() => toggle(a.id)} style=${{ width: 'auto', height: 56, borderRadius: 28, padding: '0 20px', gap: 10, fontSize: 16 }}>${a.label}${on && html`<${Icon} name="check" size=${20} />`}</button>`; })}</div>
  </${Step}>`;
}

export function Priority({ params }) {
  const app = useApp(); const answered = app.profile.priority !== undefined, sel = prioritiesOf(app.profile);
  // Pick as many as matter; None clears them.
  const toggle = id => app.setProfile(x => { const cur = prioritiesOf(x); return { ...x, priority: id === null ? [] : cur.includes(id) ? cur.filter(v => v !== id) : [...cur, id] }; });
  return html`<${Step} step="ob-priority" edit=${params.edit} title=${'What matters\nthe most?'} finishLabel="Finish" canContinue=${answered}>
    <div class="stack-v stagger">${[...PRIORITIES, { id: null, label: 'None' }].map(p => html`<${Option} key=${p.label} on=${p.id === null ? answered && !sel.length : sel.includes(p.id)}
      onClick=${() => toggle(p.id)}>${p.label}</${Option}>`)}</div>
  </${Step}>`;
}

// O6 Ready (Figma 619:26546). Arrives from O5 instantly; its own keyframes fade the O5 ghost out and build the
// receipt in. Start exploring → O6a (barcode drops to centre, chevrons in) → O6b (chevrons close in) → H1, played as
// one continuous move. Layer positions are from O6/O6a/O6b, relative to the nav (y 62) and the 402 frame's centre line (x 201).
const CODE_BARS = [[12.5, 7.5], [26.25, 2.5], [35, 10], [51.25, 2.5], [60, 5], [71.25, 12.5], [90, 2.5], [98.75, 7.5], [112.5, 2.5], [121.25, 10], [137.5, 2.5], [146.25, 5], [157.5, 2.5], [166.25, 7.5], [180, 5]];
const CODE_X = [28.75, 67.5, 102.5, 136.25, 171.25];
const LANG_CODE = { English: 'EN', '한국어': 'KO', '繁體中文': 'ZH', '简体中文': 'ZH', '日本語': 'JA' };
// The receipt's code line reads back the answers: language · city · interests · alerts · priority.
const codeText = p => [LANG_CODE[p.language] || (p.language ? p.language.slice(0, 2).toUpperCase() : '—'), p.city ? p.city.slice(0, 3).toUpperCase() : '—', String(p.interests?.length || 0), String(p.alerts?.length || 0), String(prioritiesOf(p).length)];
const mono = (size, lh, track, weight = 400) => ({ font: `${weight} ${size}px/${lh}px "Geist Mono", var(--mono)`, letterSpacing: track });
const EXPO_E = [0.16, 1, 0.3, 1];

const ReadyCode = ({ profile }) => html`<div data-k="code" aria-label="Barcode · ready" role="img" style=${{ position: 'absolute', left: 'calc(50% - 99.75px)', top: 6, width: 197.5, height: 55 }}>
  ${CODE_BARS.map(([x, w], i) => html`<i key=${i} style=${{ position: 'absolute', left: x, top: 0, width: w, height: 40, background: 'var(--ink)' }}></i>`)}
  <div data-k="guards">${[0, 5, 190, 195].map(x => html`<i key=${x} style=${{ position: 'absolute', left: x, top: 0, width: 2.5, height: 55, background: 'var(--ink)' }}></i>`)}
  ${codeText(profile).map((t, i) => html`<span key=${i} style=${{ position: 'absolute', left: CODE_X[i], top: 42, transform: 'translateX(-50%)', ...mono(11, 14, '0.2px'), color: 'var(--ink)' }}>${t}</span>`)}</div>
</div>`;

const Chevron = ({ side, k, left, top }) => html`<img data-k=${k} src=${asset(`opening/glyph-${side}.svg`)} alt="" style=${{ position: 'absolute', left, top, width: 59.1, height: 89.6, opacity: 0, pointerEvents: 'none' }} />`;

export function Ready() {
  const app = useApp(); const { profile } = app; const root = useRef(null); const [busy, setBusy] = useState(false);
  const label = (list, all) => (list?.length ? list.map(id => all.find(x => x.id === id)?.label).join(', ') : 'None');
  const q = k => root.current.querySelector(`[data-k="${k}"]`);
  useEffect(() => { // O5 → O6 keyframes
    if (reducedMotion()) { root.current.querySelectorAll('[data-k^="ghost"]').forEach(el => (el.style.opacity = 0)); return; }
    // Figma keyframes (start s → end s); holding the first value until `start` keeps elements hidden before they enter.
    const kf = (k, props, start, end, ease) => animate(q(k), Object.fromEntries(Object.entries(props).map(([p, [a, b]]) => [p, [a, a, b]])), { duration: end, times: [0, start / end, 1], ease: ['linear', ease] });
    const runs = [
      ...['ghost-content', 'ghost-footer', 'ghost-skip'].map(k => kf(k, { opacity: [1, 0] }, 0, 0.24, 'easeOut')),
      kf('code', { scale: [0.4, 1], y: [-4.5, 0] }, 0.06, 0.72, [0.4, 0, 0.2, 1]),
      kf('guards', { opacity: [0, 1] }, 0.42, 0.72, 'easeOut'),
      kf('content', { opacity: [0, 1], y: [12, 0] }, 0.3, 0.78, 'easeOut'),
      kf('footer', { opacity: [0, 1], y: [8, 0] }, 0.42, 0.84, 'easeOut'),
    ];
    return () => runs.forEach(r => r.stop?.());
  }, []);
  const start = async () => {
    if (busy) return; setBusy(true);
    if (!reducedMotion()) {
      // One continuous move (storyboard O6a → O6b → H1): the barcode drops to centre, the chevrons slide in and scan
      // across it, each bar vanishing as a chevron passes over it, and they land on the Home mark's ink
      // (H1: L 147.2, 373.9 · R 196.1, 353.1). The logo then fades out and Home dissolves in.
      const code = q('code'), L = q('chev-l'), R = q('chev-r');
      const cr = code.getBoundingClientRect(), s = cr.width / code.offsetWidth; // screen px per CSS px (the phone frame may be scaled)
      const mid = el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
      const lc = mid(L), rc = mid(R);
      const scan = p => { // p: 0 → 1 along the close; the scan line is each chevron's centre
        const lx = -30 + 168 * p, rx = 30 - 165.5 * p, y = 3.9 * p;
        L.style.transform = `translate(${lx}px, ${y}px)`; R.style.transform = `translate(${rx}px, ${y}px)`;
        const left = Math.max(0, (lc + lx * s - cr.left) / s), right = Math.max(0, (cr.right - rc - rx * s) / s);
        code.style.clipPath = `inset(0 ${right}px 0 ${left}px)`;
      };
      scan(0);
      await Promise.all([
        animate(code, { y: 314 }, { duration: 0.7, ease: EXPO_E }),
        animate(0, 1, { duration: 1.25, delay: 0.5, ease: [0.25, 0, 0.15, 1], onUpdate: scan }),  // the scan starts as the barcode lands in the middle
        animate(code, { opacity: 0 }, { duration: 0.6, delay: 1.15, ease: [0.45, 0, 0.55, 1] }), // then the bars left inside the mark fade out as Home comes in
        ...['content', 'footer', 'back'].map(k => animate(q(k), { opacity: 0 }, { duration: 0.4, ease: 'easeOut' })),
        ...[L, R].map(el => animate(el, { opacity: [0, 1] }, { duration: 0.3, delay: 0.2, ease: 'easeOut' })), // the logo appears as the barcode lands
      ]);
      await Promise.all([L, R].map(el => animate(el, { opacity: 0 }, { duration: 0.35, ease: [0.45, 0, 0.55, 1] }))); // then the logo fades out and Home comes in
      [L, R].forEach(el => (el.style.visibility = 'hidden')); // motion re-commits the earlier fade-in's opacity 1 here, which flashed the logo back under Home
    }
    app.setOnboarded(true); app.reset('home');
  };
  const now = new Date();
  const date = `${String(now.getDate()).padStart(2, '0')} ${now.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${now.getFullYear()}  ${now.toTimeString().slice(0, 5)}`;
  const rows = [['Language', profile.language || 'Not set'], ['Shopping in', profile.city ? `${profile.city}${profile.dates ? ' · ' + tripLabel(profile.dates) : ''}` : 'Not set'],
    ['Interests', label(profile.interests, CATEGORIES), true], ['Alerts', label(profile.alerts, ALERTS), true], ['Priority', profile.priority === undefined ? 'Not set' : label(prioritiesOf(profile), PRIORITIES), true]];
  return html`<${Screen} label="You’re all set"><div ref=${root} style=${{ display: 'contents' }}>
    <div style=${{ height: 52, position: 'relative', flex: 'none', zIndex: 2 }}>
      <button data-k="back" class="press glass glass-sm" aria-label="Back" onClick=${() => app.pop()} style=${{ position: 'absolute', left: 24, top: 4, width: 44, height: 44, borderRadius: 22, display: 'grid', placeItems: 'center' }}><${Icon} name="chevL" size=${22} /></button>
      <span data-k="ghost-skip" aria-hidden="true" class="btn sm glass glass-sm" style=${{ position: 'absolute', right: 24, top: 4, height: 44, padding: '0 16px', fontSize: 16, opacity: 0, pointerEvents: 'none' }}>Skip</span>
      <${ReadyCode} profile=${profile} />
      <${Chevron} side="left" k="chev-l" left="calc(50% - 192px)" top=${305.7} />
      <${Chevron} side="right" k="chev-r" left="calc(50% + 130.1px)" top=${285} />
      <div data-k="ghost-content" aria-hidden="true" inert="" style=${{ position: 'absolute', top: 52, left: 0, right: 0, height: 248, overflow: 'hidden', padding: '32px 24px 0', opacity: 0, pointerEvents: 'none' }}>
        <p style=${{ whiteSpace: 'pre-line', margin: 0, font: '500 34px/41px var(--sans)', letterSpacing: '-0.34px' }}>${'What matters\nthe most?'}</p>
        <div style=${{ height: 28 + 12 }}></div>
        <div style=${{ display: 'grid', gap: 12 }}>${PRIORITIES.slice(0, 4).map(p => html`<${Option} key=${p.id} on=${prioritiesOf(profile).includes(p.id)}>${p.label}</${Option}>`)}</div>
      </div>
    </div>
    <div data-k="content" class="body no-pad-b" style=${{ padding: '32px 24px 16px', display: 'flex', flexDirection: 'column', gap: 21 }}>
      <div style=${{ height: 17, flex: 'none' }}></div>
      <h1 style=${{ margin: 0, textAlign: 'center', ...mono(20, 41, '-0.2px', 500), color: 'var(--ink)' }}>****You’re all set.****</h1>
      <div style=${{ display: 'flex', justifyContent: 'space-between', ...mono(11, 14, '0.44px'), color: '#404040', whiteSpace: 'pre' }}><span>${date}</span><span>NO. PK-0001</span></div>
      <div style=${{ height: 1, flex: 'none', background: 'repeating-linear-gradient(90deg, var(--ink) 0 3px, transparent 3px 6px)' }}></div>
      <div>${rows.map(([k, v, tag], i) => html`<div key=${k} style=${{ padding: '6px 0', display: 'grid', gap: 4, background: i < rows.length - 1 ? 'repeating-linear-gradient(90deg, #bfbfbf 0 2px, transparent 2px 5px) bottom / 100% 1px no-repeat' : 'none' }}>
        <p style=${{ margin: 0, ...mono(11, 16, '0.22px', 500), color: '#6b6b6b', textTransform: 'uppercase' }}>${k}</p>
        <p style=${{ margin: 0, ...mono(14, 22, 0), color: tag ? '#404040' : 'var(--ink)' }}>${v}</p></div>`)}</div>
    </div>
    <div style=${{ position: 'relative', flex: 'none' }}>
      <div data-k="footer" style=${{ padding: '16px 24px calc(var(--safe-bottom) + 8px)', display: 'grid', gap: 12 }}>
        <${Button} onClick=${start}>Start exploring</${Button}>
        <${Button} onClick=${() => { if (busy) return; app.setOnboarded(true); app.reset('scan'); }}>Scan a product</${Button}></div>
      <div data-k="ghost-footer" aria-hidden="true" inert="" style=${{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '16px 24px calc(var(--safe-bottom) + 8px)', opacity: 0, pointerEvents: 'none' }}><${Button} disabled>Finish</${Button}></div>
    </div>
  </div></${Screen}>`;
}
