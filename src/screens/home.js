// 01 · Home — shopping discovery: For you, Coupons, Explore products, Recently viewed. The ask bar and the header stay put.
// Payke AI states (Figma 619:22366: H2 Typing, H3/H4 Listening, H5 Didn’t catch that, H6 Thinking) take over only once you ask.
import { html, useState, useRef, useEffect, sleep, yen, asset } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, GlassIcon, Button, PaykeMark, AskBar, Icon, ProductRow, Pills, Sheet, TopBar, Marquee } from '../components.js';
import { CATEGORIES, PRODUCTS, COUPONS, STORES, USD_RATE, ALERTS, byId, prioritiesOf } from '../data/products.js';
import { hitAlerts } from './product.js';
import { listen } from '../services/device.js';
import { smartAsk, shownIn } from '../services/ai.js';

// Placeholder suggestions drawn from onboarding interests (PLACEHOLDER · ROTATION).
const HINTS = {
  skincare: 'A gentle vitamin C serum for dark spots?', drinks: 'What do locals drink on a hot day?', souvenirs: 'A good gift from Tokyo under ¥2,000?',
  snacks: 'What snacks do travelers pick up here?', cosmetics: 'Which sunscreen is the best value?', medicine: 'What do travelers pick up here?',
};

// Thinking (H6 / Q0 / A0): one full glass turn, then resolve.
// H6 → Q1 after 2.00 s (Figma connection)
export async function think(setMode, ms = 2000) { setMode('thinking'); await sleep(ms); }

const clamp2 = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const monthEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

// Section title with a chevron: tapping it opens the full list.
function Section({ title, note, onOpen, children }) {
  return html`<section style=${{ marginTop: 28 }}>
    <div style=${{ marginBottom: 12 }}>
      <button class="press" onClick=${onOpen} aria-label=${`${title}, see all`} style=${{ display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 32, margin: '-4px 0' }}>
        <h2 style=${{ margin: 0, font: '500 18px/24px var(--sans)', letterSpacing: '-0.1px' }}>${title}</h2><${Icon} name="chevR" size=${20} /></button>
      ${note && html`<p class="t-label" style=${{ marginTop: 4 }}>${note}</p>`}
    </div>${children}</section>`;
}

// Product tile: square photo card, name, guide price.
const Tile = ({ p, onClick, w }) => html`<button class="press" onClick=${onClick} style=${{ width: w, flex: w ? 'none' : undefined, minWidth: 0, textAlign: 'left', display: 'grid', gap: 8, alignContent: 'start' }}>
  <span class="thumb" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 20 }}>${p.image && html`<img src=${asset(p.image)} alt="" loading="lazy" style=${{ height: 'auto', aspectRatio: '1' }} />`}</span>
  <span style=${{ display: 'grid', gap: 2 }}><span style=${{ ...clamp2, font: '500 15px/20px var(--sans)' }}>${p.name}</span>
    <span class="t-mono" style=${{ fontSize: 12, lineHeight: '16px' }}>${p.price ? `≈ ${yen(p.price)}` : p.size}</span></span></button>`;

// Sale as a percentage: yen coupons against the product's guide price, or against the minimum spend ("up to").
const pctOf = c => {
  const pct = /^(\d+)%/.exec(c.off); if (pct) return `${pct[1]}% off`;
  const yenOff = +c.off.replace(/\D/g, ''), p = c.product && byId(c.product);
  return p?.price ? `${Math.round(yenOff / p.price * 100)}% off` : c.min ? `Up to ${Math.round(yenOff / c.min * 100)}% off` : c.off;
};
const placeOf = st => `${st.area} · ${st.walk} min walk`;

// Coupon card: sale %, place, valid until; the stub shows the store's logo. What it covers is on the sheet.
function Coupon({ c, onClick, w = 264 }) {
  const st = STORES.find(s => s.id === c.store);
  return html`<button class="press" onClick=${onClick} aria-label=${`${pctOf(c)} at ${st.name}, ${placeOf(st)}, until ${monthEnd()}`} style=${{ flex: 'none', width: w, minHeight: 104, display: 'flex', borderRadius: 20, background: 'var(--paper)', textAlign: 'left', overflow: 'hidden' }}>
    <span style=${{ flex: 1, minWidth: 0, padding: '14px 14px 14px 16px', display: 'grid', alignContent: 'space-between', gap: 6 }}>
      <span style=${{ display: 'grid', gap: 2 }}><span style=${{ font: '500 22px/28px var(--sans)', letterSpacing: '-0.3px' }}><${Marquee}>${pctOf(c)}</${Marquee}></span>
        <span class="t-small"><${Marquee}>${placeOf(st)}</${Marquee}></span></span>
      <span class="t-label">Until ${monthEnd()}</span></span>
    <span aria-hidden="true" style=${{ borderLeft: '1.5px dashed #d4d4d4', margin: '12px 0' }}></span>
    <span aria-hidden="true" style=${{ width: 92, flex: 'none', display: 'grid', placeItems: 'center' }}>
      <img src=${asset(st.logo)} alt="" style=${{ width: 68, height: 48, objectFit: 'contain' }} /></span>
  </button>`;
}

// Shared by the home sections and their full lists.
// For you: ranked from this traveler's own answers and activity.
function forYou(app) {
  const { profile } = app, { interests, alerts, city } = profile, prio = prioritiesOf(profile);
  const cat = id => CATEGORIES.find(c => c.id === id)?.label, alert = id => ALERTS.find(a => a.id === id)?.label.toLowerCase();
  const seen = app.recent.map(r => byId(r.id)).filter(Boolean);
  const picks = PRODUCTS.filter(p => p.image).map((p, i) => { // products still waiting for photos stay in Explore only
    const hits = hitAlerts(p, profile), viewed = seen.some(q => q.id === p.id), liked = interests.includes(p.category);
    const like = !viewed && seen.find(q => q.category === p.category);
    const gentle = !(p.contains || []).some(a => a === 'fragrance' || a === 'alcohol');
    const often = new Set(seen.filter(q => q.category === p.category).map(q => q.id)).size >= 2;
    const score = (liked ? 3 : 0) + (like ? 2 : 0) + (often ? 1 : 0) + (prio.includes('gentle') && gentle ? 1 : 0) - (viewed ? 1 : 0) - (hits.length ? 5 : 0);
    return { p, i, score };
  }).sort((a, b) => b.score - a.score || (prio.includes('value') ? a.p.price - b.p.price : a.i - b.i));
  const mine = interests.filter(i => PRODUCTS.some(p => p.category === i)).map(cat); // only interests that actually have picks
  const note = [mine.length ? `Based on ${mine.join(' · ')}` : seen.length ? 'Based on what you viewed' : 'Popular with travelers',
    city && `in ${city}`, alerts.length && `· avoiding ${alerts.map(alert).join(', ')}`, prio.includes('value') && '· best value first'].filter(Boolean).join(' ');
  return { ranked: picks.map(x => x.p), note };
}

function lists(app, cat) {
  const F = forYou(app);
  const explore = PRODUCTS.filter(p => cat === 'all' || p.category === cat);
  return {
    ranked: F.ranked, forYouNote: F.note, explore,
    couponNote: `${COUPONS.length} offers near you`,
    cats: [{ id: 'all', label: 'All' }, ...CATEGORIES.filter(c => PRODUCTS.some(p => p.category === c.id))],
  };
}
const Grid = ({ ps, open, how }) => html`<div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 12px', marginTop: 16 }}>${ps.map(p => html`<${Tile} key=${p.id} p=${p} onClick=${() => open(p.id, how)} />`)}</div>`;

function Discover({ app, open, setCoupon }) {
  const [cat, setCat] = useState('all');
  const L = lists(app, cat);
  const recent = app.recent.filter((r, i, a) => a.findIndex(x => x.id === r.id) === i).map(r => [r, byId(r.id)]).filter(([, p]) => p).slice(0, 5);
  const more = id => app.push('home-list', { id });
  return html`<div style=${{ paddingTop: 4 }}>
    <${Section} title="For you" note=${L.forYouNote} onOpen=${() => more('for-you')}>
      <div class="pills" style=${{ gap: 12 }}>${L.ranked.slice(0, 8).map(p => html`<${Tile} key=${p.id} w=${148} p=${p} onClick=${() => open(p.id, 'Opened from For you')} />`)}</div></${Section}>

    <${Section} title="Coupons" note=${L.couponNote} onOpen=${() => more('coupons')}>
      <div class="pills" style=${{ gap: 12 }}>${COUPONS.map(c => html`<${Coupon} key=${c.id} c=${c} onClick=${() => setCoupon(c)} />`)}</div></${Section}>

    <${Section} title="Explore products" onOpen=${() => more('explore')}>
      <${Pills} items=${L.cats} value=${cat} onChange=${setCat} />
      <${Grid} ps=${L.explore} open=${open} how="Opened from Explore" /></${Section}>

    ${recent.length > 0 && html`<${Section} title="Recently viewed" onOpen=${() => app.push('saved', { tab: 'recent' })}>
      <div>${recent.map(([r, p]) => html`<${ProductRow} key=${r.id} p=${p} meta=${p.price ? `≈ ${yen(p.price)}` : p.size} onClick=${() => open(p.id, 'Opened from Recent')} />`)}</div></${Section}>`}
  </div>`;
}

// Full list behind a section's chevron (Recently viewed opens Saved › Recent instead).
const LIST_TITLES = { 'for-you': 'For you', coupons: 'Coupons', explore: 'Explore products' };
export function HomeList({ params }) {
  const app = useApp(); const kind = LIST_TITLES[params.id] ? params.id : 'for-you';
  const [cat, setCat] = useState('all'); const [coupon, setCoupon] = useState(null);
  const open = (id, how) => { app.addRecent(id, how); app.push('product', { id }); };
  const L = lists(app, cat);
  return html`<${Screen} label=${LIST_TITLES[kind]}>
    <${TopBar} fade />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>${LIST_TITLES[kind]}</h1>
      ${kind !== 'explore' && html`<p class="sources" style=${{ marginTop: 6 }}>${kind === 'for-you' ? L.forYouNote : `Until ${monthEnd()}`}</p>`}  ${/* no counts on the full lists */''}
      ${kind === 'for-you' && html`<${Grid} ps=${L.ranked} open=${open} how="Opened from For you" />`}
      ${kind === 'coupons' && html`<div style=${{ display: 'grid', gap: 12, marginTop: 16 }}>${COUPONS.map(c => html`<${Coupon} key=${c.id} c=${c} w="100%" onClick=${() => setCoupon(c)} />`)}</div>`}
      ${kind === 'explore' && html`<div style=${{ marginTop: 16 }}><${Pills} items=${L.cats} value=${cat} onChange=${setCat} /></div><${Grid} ps=${L.explore} open=${open} how="Opened from Explore" />`}
    </div>
    ${coupon && html`<${CouponSheet} coupon=${coupon} setCoupon=${setCoupon} />`}
  </${Screen}>`;
}

// Coupon sheet: rendered at screen level so it sits above the ask bar.
function CouponSheet({ coupon, setCoupon }) {
  const st = STORES.find(s => s.id === coupon.store);
  const directions = () => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.q)}`, '_blank', 'noopener');
  return html`<${Sheet} label="Coupon" onClose=${() => setCoupon(null)}>
      <div style=${{ paddingTop: 8 }}>
        <div style=${{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 24, overflow: 'hidden', background: 'var(--paper)', display: 'grid', placeItems: 'center' }}>
          ${st.photo ? html`<img src=${asset(st.photo)} alt=${`${st.name} store front`} style=${{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: st.photoPos }} />`
            : html`<img src=${asset(st.logo)} alt=${st.name} style=${{ width: '46%', height: '46%', objectFit: 'contain' }} />`}
        </div>
        <div style=${{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
          <div style=${{ minWidth: 0 }}><p class="t-title">${st.name}</p>
            <p lang="ja" class="t-small" style=${{ marginTop: 2 }}>${st.jp}</p>
            <p class="t-mono" style=${{ marginTop: 6 }}>${placeOf(st)}</p></div>
          <p style=${{ margin: 0, flex: 'none', font: '500 28px/34px var(--sans)', letterSpacing: '-0.5px' }}>${pctOf(coupon)}</p>
        </div>
        <div style=${{ margin: '16px 0 8px', padding: '16px', borderRadius: 20, background: 'var(--paper)', textAlign: 'center', font: '500 20px/26px var(--mono)', letterSpacing: '.12em' }}>${coupon.code}</div>
        <p class="t-small" style=${{ textAlign: 'center' }}>Until ${monthEnd()} · show this at the register</p>
        <div style=${{ display: 'grid', gap: 8, marginTop: 16 }}>
          <${Button} onClick=${directions}>Directions</${Button}>
          <${Button} className="glass" onClick=${() => setCoupon(null)}>Done</${Button}></div>
      </div></${Sheet}>`;
}

export function Home() {
  const app = useApp(); const { profile } = app;
  const [mode, setMode] = useState('idle'); // idle · typing · listening · nospeech · thinking
  const [text, setText] = useState(''); const [question, setQuestion] = useState('');
  const [level, setLevel] = useState(0); const [voice, setVoice] = useState(null);
  const session = useRef(); const input = useRef(); const page = useRef();
  const [coupon, setCoupon] = useState(null);
  const openProduct = (id, how) => { app.addRecent(id, how); app.push('product', { id }); };
  const rotate = ['Ask Payke anything', ...profile.interests.map(i => HINTS[i]).filter(Boolean)];

  useEffect(() => { if (mode === 'typing') setTimeout(() => input.current?.focus(), 50); }, [mode]);
  useEffect(() => () => session.current?.cancel?.(), []);

  // H6 Thinking lasts as long as Payke AI does (at least one glass turn); Cancel drops the answer.
  const run = useRef(0);
  const ask = async (q, via) => {
    if (!q.trim()) return setMode('idle');
    if (!app.online) { app.say('You’re offline · Saved and Recent still open'); return setMode('idle'); }
    const n = ++run.current;
    setQuestion(q); setText('');
    const [answer] = await Promise.all([smartAsk(q, app), think(setMode, 800)]);
    if (n !== run.current) return;
    app.addHistory({ q, a: answer.summary, shown: shownIn(answer), kind: 'search', label: via === 'voice' ? 'Search · voice' : 'Search' });
    app.push('results', { q, answer });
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
  const langCaps = (profile.language || 'English').toUpperCase();
  // Smart Animate between H states (Figma connections): Cancel → H1 500 iOS, Try again → H3 400 breath, H6 Cancel → H1 400 breath, else 450 iOS.
  const [tr, setTr] = useState('450ms cubic-bezier(0.32,0.72,0,1)');
  const to = (m, t = '450ms cubic-bezier(0.32,0.72,0,1)') => { setTr(t); setMode(m); };
  const move = (hidden, dy) => ({ transition: `transform ${tr}, opacity ${tr}`, transform: hidden ? `translateY(${dy}px)` : 'none', opacity: hidden ? 0 : 1, pointerEvents: hidden ? 'none' : undefined });
  const label = { font: '500 12px/16px "Geist Mono", var(--mono)', letterSpacing: '0.24px', textTransform: 'uppercase', color: '#404040', margin: 0, textAlign: 'center' };
  const help = { font: '400 14px/22px var(--sans)', color: '#404040', margin: 0, textAlign: 'center' };
  const words = voice?.text?.trim().split(' ') || [];
  const level4 = [0.55, 1, 0.8, 0.65].map((k, i) => 6 + Math.round(10 * Math.min(1, level * k * (0.7 + ((i * 37) % 10) / 20))));

  return html`<${Screen} label="Home">
    <div class="glass-head" style=${{ position: 'relative', display: 'flex', justifyContent: 'space-between', padding: '4px 20px 0 24px', minHeight: 56 }}>
      <div style=${{ paddingTop: 9, ...move(mode === 'typing', -24) }} inert=${mode === 'typing' ? '' : undefined}><h1 class="t-title">Shopping in ${profile.city || 'Japan'}</h1>
        <p class="t-mono" style=${{ marginTop: 5 }}>$1 = ¥${USD_RATE}</p></div>
      <div style=${{ display: 'flex', gap: 4, ...move(mode === 'typing', -24) }} inert=${mode === 'typing' ? '' : undefined}><${GlassIcon} icon="bookmark" label="Saved" onClick=${() => app.push('saved')} /><${GlassIcon} icon="user" label="Profile" onClick=${() => app.push('profile')} /></div>
      <div style=${{ position: 'absolute', right: 28, top: 4, ...move(mode !== 'typing', 0) }} inert=${mode !== 'typing' ? '' : undefined}><${Button} sm onClick=${() => { to('idle', '500ms cubic-bezier(0.32,0.72,0,1)'); setText(''); }}>Cancel</${Button}></div>
    </div>
    ${!app.online && html`<div role="status" style=${{ margin: '8px 24px 0', display: 'flex', alignItems: 'center', gap: 8, minHeight: 56, padding: '10px 16px 10px 12px', borderRadius: 20, background: 'var(--paper)', font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>
      <${Icon} name="wifiOff" size=${18} /><span>Offline. Saved and Recent still open; asking needs a connection.</span></div>`}

    <div class="body" ref=${page} hidden=${mode !== 'idle'} style=${{ paddingBottom: 132 }}><${Discover} app=${app} open=${openProduct} setCoupon=${setCoupon} /></div>
    ${mode !== 'idle' && html`

<div style=${{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 184, position: 'relative', animation: `fade-in ${tr} both` }}>
      <div style=${{ position: 'relative' }}>  ${/* mark box stays put in every H state (Figma y 318); text hangs below it */''}
        ${mode === 'thinking' && html`<p class="t-title" style=${{ position: 'absolute', bottom: 'calc(100% - 11px)', left: '50%', width: 354, marginLeft: -177, textAlign: 'center', animation: `fade-in ${tr} both` }}>${question}</p>`}
        <${PaykeMark} state=${markState} level=${level} />
        ${mode === 'typing' && html`<form onSubmit=${e => { e.preventDefault(); if (text.trim()) setTr('450ms cubic-bezier(0.32,0.72,0,1)'); ask(text, 'typed'); }} style=${{ position: 'absolute', left: -20, right: -20, top: '50%', transform: 'translateY(-50%)' }}>
            <input ref=${input} value=${text} onInput=${e => setText(e.target.value)} enterkeyhint="search" aria-label="Ask Payke anything" placeholder="Ask Payke anything" class="home-field"
              style=${{ width: '100%', border: 0, outline: 0, background: 'transparent', textAlign: 'center', font: '500 20px/26px var(--sans)', letterSpacing: '-0.2px', caretColor: 'var(--ink)' }} /></form>`}
        ${mode === 'listening' && voice?.text && html`<p aria-live="polite" style=${{ position: 'absolute', left: '50%', width: 210, top: '50%', transform: 'translateY(-50%)', margin: '0 0 0 -105px', textAlign: 'center', font: '500 20px/26px var(--sans)', letterSpacing: '-0.2px', animation: `fade-in ${tr} both` }}>
            ${words.slice(0, -1).join(' ')}${words.length > 1 ? ' ' : ''}<span style=${{ color: 'var(--muted)' }}>${words[words.length - 1]}</span></p>`}
      <div key=${mode + (mode === 'listening' && voice?.text ? '-text' : '')} style=${{ position: 'absolute', top: 'calc(100% + 2px)', left: '50%', width: 354, marginLeft: -177, display: 'flex', flexDirection: 'column', alignItems: 'center', animation: `fade-in ${tr} both` }}>
        ${mode === 'listening' && html`<p style=${label}>Listening in ${langCaps}</p>
          ${voice?.text ? html`<div aria-hidden="true" style=${{ marginTop: 8, height: 26, width: 36, display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center' }}>${level4.map((h, i) => html`<i key=${i} style=${{ width: 4, height: h, borderRadius: 2, background: ['var(--scan)', 'var(--saved)', 'var(--compare)', 'var(--understand)'][i], transition: 'height .16s ease-in-out' }}></i>`)}</div>`
            : html`<p style=${{ ...help, marginTop: 8 }}>Try “Where can I find Tokyo Banana near me?”</p>`}`}
        ${mode === 'thinking' && html`<p class="ai-dot" style=${label}>Thinking</p><div style=${{ marginTop: 24 }}><${Button} sm onClick=${() => { run.current++; to('idle', '400ms cubic-bezier(0.45,0,0.55,1)'); }}>Cancel</${Button}></div>`}
        ${mode === 'nospeech' && html`<p class="t-body">I didn’t catch that.</p>
          <p style=${{ ...help, marginTop: 8 }}>Move a little closer, or type your question below.</p>
          <button class="btn glass press" style=${{ width: 'auto', marginTop: 24 }} onClick=${() => { setTr('400ms cubic-bezier(0.45,0,0.55,1)'); startVoice(); }}>Try again</button>`}
      </div>
      </div>
    </div>`}

    <div class="askbar-layer" style=${{ ...move(mode === 'typing' || mode === 'thinking', mode === 'typing' ? 96 : 24), position: 'absolute', inset: 0, pointerEvents: 'none' }} inert=${mode === 'typing' || mode === 'thinking' ? '' : undefined}>
      <${AskBar} onMark=${() => page.current?.scrollTo({ top: 0, behavior: 'smooth' })} disabled=${!app.online} placeholder=${app.online ? 'Ask Payke anything' : 'You’re offline'} rotate=${mode === 'idle' && app.online ? rotate : null} onFocusField=${() => to('typing')} onMic=${startVoice}
        voiceOn=${mode === 'listening' && voice ? { t0: voice.t0, onCancel: () => session.current?.cancel?.(), onStop: () => session.current?.stop?.() } : null} /></div>
    ${coupon && html`<${CouponSheet} coupon=${coupon} setCoupon=${setCoupon} />`}
  </${Screen}>`;
}
