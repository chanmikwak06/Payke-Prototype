// Onboarding survey · prototype_v.2 (Figma section 619:25098): Splash → O0 Welcome → O1–O5 → O6 Ready → Home.
// The same step screens are reused from Profile with { edit: true } (R1a–R1d): footer says Done, no Skip.
import { html, useState, useEffect, asset, cx } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, PaykeMark, Sheet, Label } from '../components.js';
import { CATEGORIES, ALERTS, PRIORITIES, CITIES, LANGUAGES, MORE_LANGUAGES } from '../data/products.js';

const STEPS = ['ob-language', 'ob-trip', 'ob-interests', 'ob-alerts', 'ob-priority'];
const fmt = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const tripLabel = d => d?.from && d?.to ? `${fmt(d.from)} – ${fmt(d.to)} · ${Math.round((new Date(d.to) - new Date(d.from)) / 864e5)} nights` : 'Dates not set';

// Progress shown as a small barcode that fills in (Figma: Center of the O1–O5 nav).
const ProgressCode = ({ step }) => html`<div aria-label=${`Step ${step + 1} of 5`} style=${{ display: 'flex', gap: 1.5, alignItems: 'center', height: 16 }}>
  ${Array.from({ length: 15 }, (_, i) => html`<i key=${i} style=${{ width: [1, 2, 1, 3, 1, 1, 2][i % 7], height: 16, background: i < (step + 1) * 3 ? 'var(--ink)' : '#d5d5d5', transition: 'background .4s' }}></i>`)}</div>`;

function Step({ step, edit, title, children, canContinue = true, onContinue, finishLabel = 'Continue', note }) {
  const app = useApp();
  const next = () => {
    onContinue?.();
    if (edit) return app.pop();
    const i = STEPS.indexOf(step);
    app.push(i < STEPS.length - 1 ? STEPS[i + 1] : 'ob-ready');
  };
  return html`<${Screen} label=${title.replace('\n', ' ')}>
    <${TopBar} center=${!edit && html`<${ProgressCode} step=${STEPS.indexOf(step)} />`}
      right=${!edit && html`<button class="btn sm glass press" style=${{ height: 36, fontSize: 14 }} onClick=${() => app.push(STEPS[STEPS.indexOf(step) + 1] || 'ob-ready')}>Skip</button>`} />
    <div class="body no-pad-b">
      <h1 class="t-hero fade-up" style=${{ whiteSpace: 'pre-line', margin: '16px 0 28px' }}>${title}</h1>
      ${children}
    </div>
    <div class="footer">${note && html`<p class="t-small" style=${{ textAlign: 'center', fontSize: 12 }}>${note}</p>`}
      <${Button} disabled=${!canContinue} onClick=${next}>${edit ? 'Done' : finishLabel}</${Button}></div>
  </${Screen}>`;
}

const Option = ({ on, onClick, children, sub }) => html`<button class=${cx('btn glass press')} aria-pressed=${on} onClick=${onClick}
  style=${{ height: 52, justifyContent: 'space-between', fontSize: 15, borderRadius: 26, background: on ? '#fff' : undefined }}>
  <span style=${{ textAlign: 'left' }}>${children}${sub && html`<br /><span class="t-small t-muted" style=${{ fontSize: 12 }}>${sub}</span>`}</span>${on && html`<${Icon} name="checkFig" size=${18} />`}</button>`;

export function Splash() {
  const app = useApp();
  useEffect(() => { const t = setTimeout(() => app.replace('welcome'), 2100); return () => clearTimeout(t); }, []);
  return html`<${Screen} label="Payke"><div class="spacer"></div><div class="center-col fade-up"><${PaykeMark} state="idle" /></div><div class="spacer"></div></${Screen}>`;
}

export function Welcome() {
  const app = useApp();
  return html`<${Screen} label="Welcome">
    <div style=${{ height: 52, display: 'flex', alignItems: 'center', gap: 8, padding: '0 24px', font: '600 18px/1 var(--sans)' }}><${Icon} name="logo" size=${22} />Payke</div>
    <div class="body no-pad-b">
      <h1 class="t-hero fade-up" style=${{ fontSize: 34, lineHeight: '40px', margin: '32px 0 12px' }}>Explore more.<br />Guess less.</h1>
      <p class="t-sub fade-up">Scan, understand and compare products anywhere you travel — in your language.</p>
      <img src=${asset('onboarding/welcome-collage.png')} alt="Japanese products framed by the Payke mark" class="fade-up" style=${{ width: 190, margin: '48px auto 0' }} />
    </div>
    <div class="footer">
      <${Button} onClick=${() => app.push('ob-language')}>Get started</${Button}>
      <${Button} onClick=${() => { app.setOnboarded(true); app.reset('scan'); }}>Scan a product</${Button}>
      <button class="link-btn" onClick=${() => { app.setOnboarded(true); app.reset('home'); app.say('Signed in (simulated)'); }}>I already have an account</button>
    </div></${Screen}>`;
}

export function Language({ params }) {
  const app = useApp(); const [lang, setLang] = useState(app.profile.language); const [more, setMore] = useState(false);
  const set = l => { setLang(l); app.setProfile(p => ({ ...p, language: l })); };
  return html`<${Step} step="ob-language" edit=${params.edit} title=${'Choose your\nlanguage'} canContinue=${!!lang}>
    <div class="stack-v stagger">${LANGUAGES.map(l => html`<${Option} key=${l} on=${lang === l} onClick=${() => set(l)}>${l}</${Option}>`)}
      ${MORE_LANGUAGES.includes(lang) && html`<${Option} on onClick=${() => {}}>${lang}</${Option}>`}
      <${Option} onClick=${() => setMore(true)}>More languages</${Option}></div>
    <p class="t-small t-muted" style=${{ marginTop: 16, fontSize: 12 }}>The prototype’s screens stay in English; your language sets voice recognition and Payke’s answers.</p>
    ${more && html`<${Sheet} label="More languages" onClose=${() => setMore(false)}>
      <h2 class="t-hero" style=${{ fontSize: 24, margin: '0 0 16px' }}>More languages</h2>
      <div class="stack-v" style=${{ overflow: 'auto' }}>${MORE_LANGUAGES.map(l => html`<${Option} key=${l} on=${lang === l} onClick=${() => { set(l); setMore(false); }}>${l}</${Option}>`)}</div></${Sheet}>`}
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
    <div class="no-drag" style=${{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, textAlign: 'center', font: '400 13px/1 var(--mono)' }}>
      ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => html`<span key=${'h' + i} class="t-muted" style=${{ padding: 6, fontSize: 10 }}>${d}</span>`)}
      ${Array.from({ length: first }, (_, i) => html`<span key=${'e' + i}></span>`)}
      ${Array.from({ length: days }, (_, i) => { const v = iso(i + 1), on = v === from || v === to;
        return html`<button key=${v} onClick=${() => tap(i + 1)} style=${{ height: 36, borderRadius: 18, background: on ? 'var(--ink)' : inRange(v) ? 'var(--paper)' : 'transparent', color: on ? '#fff' : 'inherit' }}>${i + 1}</button>`; })}</div>
    <div class="stack-v" style=${{ marginTop: 16 }}>
      <${Button} disabled=${!(from && to)} onClick=${() => { app.setProfile(p => ({ ...p, dates: { from, to } })); onClose(); }}>Done</${Button}>
      <button class="link-btn" onClick=${() => { app.setProfile(p => ({ ...p, dates: null })); onClose(); }}>Clear dates</button></div>
  </${Sheet}>`;
}

export function Interests({ params }) {
  const app = useApp(); const sel = app.profile.interests;
  const toggle = id => app.setProfile(p => ({ ...p, interests: p.interests.includes(id) ? p.interests.filter(x => x !== id) : [...p.interests, id] }));
  return html`<${Step} step="ob-interests" edit=${params.edit} title=${'What are you\nshopping for?'} canContinue=${sel.length > 0}>
    <div class="stagger" style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>${CATEGORIES.map(c => {
      const on = sel.includes(c.id);
      return html`<button key=${c.id} class="press" aria-pressed=${on} onClick=${() => toggle(c.id)} style=${{ display: 'grid', gap: 6, textAlign: 'left' }}>
        <span class="glass" style=${{ aspectRatio: '1', borderRadius: 18, display: 'grid', placeItems: 'center', position: 'relative', outline: on ? '2px solid var(--ink)' : 'none', outlineOffset: -1 }}>
          <img src=${asset(c.image)} alt="" style=${{ width: '70%', height: '70%', objectFit: 'contain' }} />
          <span style=${{ position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, background: on ? 'var(--ink)' : '#fff', border: '1px solid #ddd', display: 'grid', placeItems: 'center', color: '#fff' }}>${on && html`<${Icon} name="check" size=${12} color="#fff" />`}</span></span>
        <span style=${{ fontSize: 13 }}>${c.label}</span></button>`; })}</div>
    <p class="t-small t-muted" style=${{ marginTop: 16, fontSize: 12 }}>Your picks order search results and Home’s suggestions.</p>
  </${Step}>`;
}

export function Alerts({ params }) {
  const app = useApp(); const sel = app.profile.alerts;
  const toggle = id => app.setProfile(p => ({ ...p, alerts: id === 'none' ? [] : p.alerts.includes(id) ? p.alerts.filter(x => x !== id) : [...p.alerts, id] }));
  return html`<${Step} step="ob-alerts" edit=${params.edit} title=${'Anything\nto avoid?'} note="For severe allergies, always check the package.">
    <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>${[...ALERTS, { id: 'none', label: 'None' }].map(a => {
      const on = a.id === 'none' ? sel.length === 0 : sel.includes(a.id);
      return html`<button key=${a.id} class=${cx('pill glass glass-sm press', on && 'on')} aria-pressed=${on} onClick=${() => toggle(a.id)}>${a.label}</button>`; })}</div>
  </${Step}>`;
}

export function Priority({ params }) {
  const app = useApp(); const v = app.profile.priority;
  return html`<${Step} step="ob-priority" edit=${params.edit} title=${'What matters\nthe most?'} finishLabel="Finish">
    <div class="stack-v stagger">${[...PRIORITIES, { id: null, label: 'None' }].map(p => html`<${Option} key=${p.label} on=${v === p.id}
      onClick=${() => app.setProfile(x => ({ ...x, priority: p.id }))}>${p.label}</${Option}>`)}</div>
  </${Step}>`;
}

// O6 Ready: a receipt of the setup, then O6a/O6b: chevrons close in on the barcode → Home.
export function Ready() {
  const app = useApp(); const { profile } = app; const [closing, setClosing] = useState(null);
  const label = (list, all) => (list?.length ? list.map(id => all.find(x => x.id === id)?.label).join(', ') : 'None');
  const finish = target => { setClosing(target); setTimeout(() => { app.setOnboarded(true); app.reset(target); }, 1300); };
  const now = new Date();
  return html`<${Screen} label="You’re all set">
    <${TopBar} />
    ${closing ? html`<div class="spacer"></div><div class="center-col" style=${{ position: 'relative', height: 120 }}>
        <div style=${{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style=${{ animation: 'chev-l 1.1s var(--ios) both' }}><${Icon} name="chevL" size=${64} /></span>
          <span style=${{ display: 'flex', gap: 2, height: 56, alignItems: 'stretch', animation: 'code-shrink 1.1s var(--ios) both' }}>${Array.from({ length: 22 }, (_, i) => html`<i key=${i} style=${{ width: [2, 1, 3, 1, 2, 1, 1][i % 7], background: 'var(--ink)' }}></i>`)}</span>
          <span style=${{ animation: 'chev-r 1.1s var(--ios) both' }}><${Icon} name="chevR" size=${64} /></span></div>
        <style>${'@keyframes chev-l{to{transform:translateX(70px)}}@keyframes chev-r{to{transform:translateX(-70px)}}@keyframes code-shrink{70%{opacity:1}to{opacity:0;transform:scaleX(.2)}}'}</style>
      </div><div class="spacer"></div>`
    : html`<div class="body no-pad-b">
      <div class="center-col fade-up" style=${{ gap: 6 }}>
        <div style=${{ display: 'flex', gap: 2, height: 48 }}>${Array.from({ length: 30 }, (_, i) => html`<i key=${i} style=${{ width: [2, 1, 3, 1, 2, 1, 1, 3][i % 8], background: 'var(--ink)' }}></i>`)}</div>
        <p class="t-mono" style=${{ fontSize: 10 }}>EN - ${profile.city?.slice(0, 3).toUpperCase() || '000'} - ${String(profile.interests.length).padStart(3, '0')}</p></div>
      <p style=${{ font: '400 18px/24px var(--mono)', textAlign: 'center', margin: '28px 0 12px' }}>****You’re all set.****</p>
      <div style=${{ display: 'flex', justifyContent: 'space-between' }} class="t-mono"><span style=${{ fontSize: 11 }}>${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()} ${now.toTimeString().slice(0, 5)}</span><span style=${{ fontSize: 11 }}>NO. PK-0001</span></div>
      <div style=${{ borderTop: '1px dashed #ccc', margin: '10px 0' }}></div>
      ${[['Language', profile.language], ['Shopping in', profile.city ? `${profile.city}${profile.dates ? ' · ' + tripLabel(profile.dates) : ''}` : 'Not set'],
         ['Interests', label(profile.interests, CATEGORIES)], ['Alerts', label(profile.alerts, ALERTS)], ['Priority', PRIORITIES.find(p => p.id === profile.priority)?.label || 'None']]
        .map(([k, v]) => html`<div key=${k} style=${{ padding: '8px 0', borderBottom: '1px dashed #ddd' }}><p class="t-label" style=${{ fontSize: 9 }}>${k}</p><p style=${{ font: '400 13px/18px var(--mono)', margin: '2px 0 0' }}>${v}</p></div>`)}
    </div>
    <div class="footer"><${Button} onClick=${() => finish('home')}>Start exploring</${Button}><${Button} onClick=${() => finish('scan')}>Scan a product</${Button}></div>`}
  </${Screen}>`;
}
