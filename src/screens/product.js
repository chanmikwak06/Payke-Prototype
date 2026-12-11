// 04 · Product details (Figma 619:23164): P1 Overview, P1b Actions, P1c Saved, P2 Ingredients, P3 How to use,
// P5/P5b Where to find, P6/P7 Ask staff, E6 Missing info.
import { html, useState, useRef, asset, yen } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, Tabs, AlertBanner, AskBar, Menu, Icon, Button, Thumb, priceMeta, Label, ListRow } from '../components.js';
import { byId, usd, ALERTS, STORES, STAFF_QUESTIONS, SHOTS, SHOT_NOTES, PRODUCTS } from '../data/products.js';

// "More for you" (P1, was "Pairs with this"). SIMULATED: a fixed rule per category, then the same category, then your interests; not purchase data.
const SUNSCREENS = ['biore-uv-aqua-rich', 'anessa-perfect-uv-milk', 'skin-aqua-tone-up'];
const TREATS = ['pocari-sweat', 'tsujiri-matcha-milk', 'tokyo-banana'];
const PAIRS = { skincare: { ids: SUNSCREENS, line: 'Travelers who scan this often check a sunscreen next.' },
  drinks: { ids: TREATS, line: 'Often picked up together at the same konbini.' }, souvenirs: { ids: TREATS, line: 'Often picked up together at the same konbini.' } };
const plural = w => (/(s|sh|ch|x)$/.test(w) ? w + 'es' : w + 's');
import { speakJa } from '../services/device.js';

const alertLabel = id => ALERTS.find(a => a.id === id)?.label || id;
export const hitAlerts = (p, profile) => (p.contains || []).filter(a => profile.alerts.includes(a));

const shotsFor = p => (p.live ? [] : SHOTS[p.id] || []);

export function Product({ params }) {
  const app = useApp(); const p = byId(params.id);
  const [tab, setTab] = useState('overview'); const [menu, setMenu] = useState(false); const [more, setMore] = useState(false);
  const scroller = useRef(); const tabsRef = useRef();
  if (!p) return html`<${Screen}><${TopBar} /><div class="body"><p class="t-body">Product not found.</p></div></${Screen}>`;
  const hits = hitAlerts(p, app.profile);
  const pickTab = t => { setTab(t); const el = tabsRef.current; if (el && scroller.current.scrollTop < el.offsetTop - 8) scroller.current.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); };
  const askAbout = (q, via) => app.push('ask', { id: p.id, q, via });
  const share = async () => {
    const data = { title: `${p.name} · Payke`, text: `${p.name} (${p.nameJa}) · ${priceMeta(p)}`, url: location.href };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(`${data.text}\n${data.url}`); app.say('Link copied'); } } catch { /* cancelled */ }
  };

  // P1 (619:23165): gallery 354 × 300 r28 · name block · alert · tabs 40 · tab body · recommendations.
  const mono13 = { font: '400 13px/18px var(--mono)', color: '#6b6b6b', margin: 0 };
  const ids = [...(PAIRS[p.category]?.ids || []), ...PRODUCTS.filter(q => q.category === p.category).map(q => q.id),
    ...PRODUCTS.filter(q => app.profile.interests.includes(q.category)).map(q => q.id), ...PRODUCTS.map(q => q.id)];
  const pairs = [...new Set(ids)].filter(id => id !== p.id).map(byId).filter(Boolean).slice(0, 3);
  return html`<${Screen} label=${p.name}>
    <${TopBar} fade />
    <div class="body" ref=${scroller}>
      <div class="fade-up shot hero">${p.image ? html`<img src=${asset(p.image)} alt=${p.name} style=${{ transform: 'scale(.88)' }} />` : html`<p class="sources">No photo in the sources yet</p>`}</div>
      <div style=${{ position: 'relative', marginTop: 20, paddingRight: 54 }}>
        <h1 class="t-title" style=${{ fontSize: 28, lineHeight: '34px', letterSpacing: '-0.5px' }}>${p.name}</h1>
        <p lang="ja" style=${{ ...mono13, marginTop: 4, fontFamily: '"Noto Sans JP", var(--sans)' }}>${p.nameJa}</p>
        <p style=${{ margin: '12px 0 0', display: 'flex', alignItems: 'baseline', gap: 8 }}>${p.price
          ? html`<span style=${{ font: '500 22px/28px var(--sans)', letterSpacing: '-0.22px' }}>≈ ${yen(p.price)}</span><span style=${mono13}>${[usd(p.price), p.priceFor && `for ${p.priceFor}`, p.priceNote, p.size].filter(Boolean).join(' · ')}</span>`
          : html`<span style=${mono13}>${[p.size, 'price not listed'].filter(Boolean).join(' · ')}</span>`}</p>
        ${!p.live && html`<div style=${{ position: 'absolute', right: -4, top: -4 }}><${GlassIcon} icon="pin" label="Where to find" onClick=${() => app.push('where', { id: p.id })} /></div>`}</div>
      ${p.contains === null ? html`<div style=${{ marginTop: 18 }}><${AlertBanner} icon="info">Payke can’t check your alerts yet: no ingredient list for this one</${AlertBanner}></div>`
        : hits.length ? html`<div style=${{ marginTop: 18 }}><${AlertBanner}>Contains ${hits.map(alertLabel).join(' and ').toLowerCase()}, ${hits.length > 1 ? 'two' : 'one'} of your alerts</${AlertBanner}></div>` : null}
      <div ref=${tabsRef} style=${{ marginTop: 20 }}><${Tabs} value=${tab} onChange=${pickTab} items=${[{ id: 'overview', label: 'Overview' }, { id: 'ingredients', label: 'Ingredients' }, { id: 'how', label: p.howTab || 'How to use' }]} /></div>
      <div key=${tab} style=${{ paddingTop: 16, animation: `fade-in ${tab === 'how' ? 400 : 450}ms cubic-bezier(0.32,0.72,0,1) both` }}>
        ${tab === 'overview' && html`<p class="lead">${p.summary.split(/(?<=\.)\s/)[0]}</p>
          <div class="facts">${p.glance.map(([k, v]) => html`<div key=${k}><span>${k}</span><b style=${v === 'Not listed' ? { color: '#6b6b6b', fontWeight: 400 } : null}>${v}</b></div>`)}</div>
          ${shotsFor(p).length > 0 && html`<${Button} className="more-photos" onClick=${() => setMore(m => !m)}>${more ? 'Hide photos' : 'More photos'}<span style=${{ display: 'inline-flex', transform: `rotate(${more ? -90 : 90}deg)`, transition: 'transform .3s' }}><${Icon} name="chevR" size=${20} /></span></${Button}>`}
          ${more && html`<div class="editorial">${shotsFor(p).map(sh => html`<figure key=${sh.src}>
            <div class=${`shot ${sh.kind}${sh.edge ? ' edge' : ''}`}><img src=${asset(sh.src)} alt=${`${sh.title}: ${sh.text}`} loading="lazy" style=${{ filter: sh.tone, objectPosition: sh.pos }} /></div>
            <figcaption><b>${sh.title}</b>${sh.text}</figcaption></figure>`)}
            <p class="note" style=${{ marginTop: 0 }}>${SHOT_NOTES[p.id] || 'First photo: the real product placed in an AI-made scene · others made with AI'}</p></div>`}`}
        ${tab === 'ingredients' && (p.ingredients ? html`<p class="lead">${p.ingredients.length} key ingredients, checked against your alerts</p>
          <div style=${{ marginTop: 8 }}>${p.ingredients.map(i => { const mine = i.alert && app.profile.alerts.includes(i.alert);
            return html`<div key=${i.name} class="ing"><span><b>${i.name}</b>${i.role && html`<small>${i.role}</small>`}</span>${mine && html`<em>Your alert</em>`}</div>`; })}</div>`
          : html`<p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Not listed. Payke never fills gaps with guesses; ask staff or check the box.</p>`)}
        ${tab === 'how' && !p.howTo.length && html`<p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Not listed yet. Check the package, or ask staff.</p>`}
        ${tab === 'how' && p.howTo.length > 0 && html`<p class="lead">${p.howKind === 'tips' ? `${p.howTo.length} tips` : `${p.howTo.length} steps, from the package directions`}</p>
          <ol class="steps">${p.howTo.map((s, i) => html`<li key=${s}><span>${i + 1}</span>${s}</li>`)}</ol>`}
      </div>
      ${hits.length > 0 && html`<p class="sources" style=${{ marginTop: 36 }}>For you</p>
        <button class="btn glass press" style=${{ marginTop: 8, justifyContent: 'flex-start', gap: 10, padding: '0 16px 0 14px' }} onClick=${() => app.push('results', { q: `${alertLabel(hits[0])}-free ${p.type.toLowerCase()}` })}>
          <${Icon} name="logo" size=${24} /><span style=${{ flex: 1, textAlign: 'left' }}>${alertLabel(hits[0])}-free ${plural(p.type.toLowerCase())}</span><${Icon} name="chevR" size=${20} /></button>`}
      ${pairs.length > 0 && html`<p class="sources" style=${{ marginTop: 36 }}>More for you</p>
        <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, alignItems: 'start', padding: '8px 0', marginTop: 8 }}>${pairs.map(q => html`<button key=${q.id} class="press" style=${{ display: 'grid', alignContent: 'start', gap: 2, minWidth: 0, textAlign: 'left' }} onClick=${() => app.push('product', { id: q.id })}>
          <span class="thumb" style=${{ width: '100%', height: 'auto', aspectRatio: '1', borderRadius: 20, marginBottom: 8 }}><img src=${asset(q.image)} alt="" style=${{ width: '82%', height: '82%' }} /></span>
          <span style=${{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 36, font: '500 13px/18px var(--sans)', color: 'var(--ink)' }}>${q.name}</span>
          <span class="t-mono" style=${{ fontSize: 12, lineHeight: '16px' }}>${q.price ? `≈ ${yen(q.price)}` : q.size}</span></button>`)}</div>`}
    </div>
    <${AskBar} placeholder="Ask about this product" onAsk=${askAbout} trailing="more" onTrailing=${() => setMenu(true)} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[
      { icon: app.isSaved(p.id) ? 'bookmarkFill' : 'bookmark', label: app.isSaved(p.id) ? 'Saved' : 'Save', onClick: () => app.toggleSave(p.id) },
      { icon: 'compare', label: 'Compare', onClick: () => { app.addToCompare(p.id); app.push('compare'); } },
      { icon: 'share', label: 'Share', onClick: share },
      ...(p.live ? [] : [{ icon: 'pin', label: 'Where to find', onClick: () => app.push('where', { id: p.id }) }]),
      { icon: 'logo', label: 'Back to Home', onClick: () => app.reset('home') }]} />`}
  </${Screen}>`;
}

// P5 / P5b · Where to find it (619:23472 / 619:23576). Map rings 250 m · 500 m · 1 km · 1.5 km around you; tapping a store
// smart-animates it to the selected pin (400 ms). Store data is illustrative (see data/products.js).
const RINGS = [[31.5, '250 M'], [63.5, '500 M'], [126.5, '1 KM'], [190, '1.5 KM']];
const STOCK = { in: ['In stock', '#2d9f00'], low: ['Low stock', '#d96c00'], out: ['Out of stock', '#be2727'], unknown: ['Stock unknown', null] };
const StockPill = ({ s }) => { const [label, c] = STOCK[s.stock]; return html`<span class="stock-pill" style=${c ? { background: c, color: '#fff', borderColor: c } : null}>${label}</span>`; };
export function Where({ params }) {
  const app = useApp(); const p = byId(params.id);
  const cost = s => Math.round(p.price * s.factor);
  const best = [...STORES].filter(s => s.stock !== 'out').sort((a, b) => cost(a) - cost(b))[0];
  const [sel, setSel] = useState(best.id);
  const store = STORES.find(s => s.id === sel);
  const others = STORES.filter(s => s.id !== sel).sort((a, b) => cost(a) - cost(b));
  const isBest = store.id === best.id, diff = cost(store) - cost(best);
  const t = '.4s cubic-bezier(0.32,0.72,0,1)';
  const len = Math.hypot(store.dx, store.dy), ang = Math.atan2(store.dy, store.dx) * 180 / Math.PI;
  return html`<${Screen} label="Where to find it">
    <${TopBar} fade />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Where to find it</h1>
      <p class="sources" style=${{ marginTop: 6 }}>${STORES.length} stores within 15 min · tap one to compare</p>
      <div style=${{ position: 'relative', height: 350, marginTop: 8 }} role="group" aria-label="Stores around you">
        <div style=${{ position: 'absolute', left: '50%', top: 168, width: 0, height: 0, transform: 'scale(.82)' }}>
          ${RINGS.map(([r, l]) => html`<i key=${l} style=${{ position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: '.6px solid #d9d9d9' }}></i>
            <span key=${l + 't'} style=${{ position: 'absolute', top: r + 3, left: 0, transform: 'translateX(-50%)', font: '400 11px/14px var(--mono)', color: 'var(--muted)', whiteSpace: 'nowrap' }}>${l}</span>`)}
          <i key=${store.id} style=${{ position: 'absolute', left: 0, top: -1, width: len, height: 2, background: 'var(--ink)', borderRadius: 1, transformOrigin: '0 50%', transform: `rotate(${ang}deg)`, animation: `line-out ${t} backwards` }}></i>${/* a new line per store, drawn straight out from you */''}
          <i style=${{ position: 'absolute', left: -6, top: -6, width: 12, height: 12, borderRadius: 6, background: 'var(--ink)' }}></i>
          <span style=${{ position: 'absolute', top: 10, left: 0, transform: 'translateX(-50%)', font: '400 11px/14px var(--mono)', color: 'var(--ink)' }}>YOU</span>
          ${STORES.map(s => { const on = s.id === sel, g = on ? 40 : 20, dot = on ? 14 : 8;
            return html`<button key=${s.id} class="press" aria-label=${`${s.name}, ${yen(cost(s))}, ${STOCK[s.stock][0]}, ${s.walk} min walk`} aria-pressed=${on} onClick=${() => setSel(s.id)}
              style=${{ position: 'absolute', left: s.dx, top: s.dy, width: 0, height: 0, zIndex: on ? 2 : 1 }}>
              <span class="glass" style=${{ position: 'absolute', left: -g / 2, top: -g / 2, width: g, height: g, borderRadius: '50%', display: 'grid', placeItems: 'center', transition: `all ${t}` }}>
                <i style=${{ width: dot, height: dot, borderRadius: '50%', background: on ? 'var(--ink)' : STOCK[s.stock][1] || 'var(--muted)', transition: `all ${t}` }}></i></span>
              <span style=${{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [s.side === 'r' ? 'left' : 'right']: g / 2 + 6, whiteSpace: 'nowrap', transition: `all ${t}`,
                font: `500 ${on ? 22 : 13}px/1 var(--sans)`, color: on ? 'var(--ink)' : '#6b6b6b' }}>${yen(cost(s))}</span></button>`; })}
        </div>
      </div>
      <div key=${sel} class="glass" style=${{ borderRadius: 24, padding: '16px 18px', animation: `fade-in ${t} both` }}>
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style=${{ font: '500 18px/22px var(--sans)' }}>${store.name}</span><${StockPill} s=${store} /></div>
        <p lang="ja" style=${{ margin: '2px 0 0', ...JA_STYLE }}>${store.jp}</p>
        <div style=${{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 12 }}><span style=${{ font: '500 34px/41px var(--sans)' }}>${yen(cost(store))}</span><span class="t-mono" style=${{ color: 'var(--graphite)' }}>${usd(cost(store))}</span></div>
        <p class="sources" style=${{ marginTop: 6 }}>${store.walk} min walk · ${isBest ? 'best price nearby' : `${yen(diff)} more than ${best.name}`}</p>
      </div>
      <p class="sources" style=${{ marginTop: 28, paddingBottom: 4 }}>Other stores · by price</p>
      ${others.map(s => html`<button key=${s.id} class="press" onClick=${() => setSel(s.id)} style=${{ width: '100%', height: 56, display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #f0f0f0', textAlign: 'left' }}>
        <i style=${{ width: 8, height: 8, borderRadius: 4, flex: 'none', ...(STOCK[s.stock][1] ? { background: STOCK[s.stock][1] } : { border: '1px solid var(--muted)' }) }} aria-label=${STOCK[s.stock][0]}></i>
        <span style=${{ flex: 1, font: '500 16px/20px var(--sans)', color: 'var(--ink)' }}>${s.name}<span style=${{ font: '400 12px/16px var(--mono)', color: '#6b6b6b', marginLeft: 8 }}>${s.walk} MIN</span></span>
        <span style=${{ font: '500 16px/20px var(--sans)' }}>${yen(cost(s))}</span></button>`)}
      <p class="sources" style=${{ marginTop: 10 }}>Store prices and stock are simulated in this prototype</p>
    </div>
    <div class="bottom-fade"></div>
    <div class="askrow" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <${Button} onClick=${() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.q)}`, '_blank', 'noopener')}>Directions</${Button}>
      <${Button} onClick=${() => app.push('staff-show', { id: p.id, en: 'Do you have this product?', ja: 'この商品はありますか？' })}>Ask staff</${Button}></div>
  </${Screen}>`;
}

// P6 · Ask staff — pick a question; staff see it in Japanese.
const JA_STYLE = { font: '400 13px/16px "Noto Sans JP", var(--sans)', color: '#6b6b6b' };
export function Staff({ params }) {
  const app = useApp(); const p = byId(params.id);
  return html`<${Screen} label="Ask staff">
    <${TopBar} fade />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12, lineHeight: '24px' }}>Ask staff</h1>
      <p class="sources" style=${{ marginTop: 8 }}>Pick a question · staff see it in Japanese</p>
      <div style=${{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 22 }}>
        <span class="thumb" style=${{ width: 56, height: 56, borderRadius: 14 }}><img src=${asset(p.image)} alt="" style=${{ width: 46, height: 46, objectFit: 'contain' }} /></span>
        <div><p style=${{ margin: 0, font: '500 16px/19px var(--sans)', color: 'var(--ink)' }}>${p.name}</p><p lang="ja" style=${{ margin: '2px 0 0', ...JA_STYLE }}>${p.nameJa}</p></div></div>
      <p class="sources" style=${{ marginTop: 32 }}>Suggested for this product</p>
      <div class="stack-v stagger" style=${{ gap: 8, marginTop: 4, paddingBottom: 24 }}>${STAFF_QUESTIONS.map(q => html`<button key=${q.en} class="glass press" onClick=${() => app.push('staff-show', { id: p.id, en: q.en, ja: q.ja })}
        style=${{ height: 64, borderRadius: 24, padding: '0 20px', textAlign: 'left', display: 'grid', alignContent: 'center', gap: 2 }}>
        <span style=${{ font: '500 16px/19px var(--sans)', color: 'var(--ink)' }}>${q.en}</span><span lang="ja" style=${{ ...JA_STYLE }}>${q.ja}</span></button>`)}</div>
    </div>
    <${AskBar} placeholder="Type your own question" trailing=${null} onAsk=${q => app.push('staff-show', { id: p.id, en: q, ja: null })} />
  </${Screen}>`;
}

// P7 · Question shown (619:23548) — hand the phone over. Tap the Japanese to hear it spoken.
const shortQ = en => en.replace(/^Do you have (a |this )?| in the store/g, '').replace(/^./, c => c.toUpperCase());
export function StaffShow({ params }) {
  const app = useApp(); const p = byId(params.id);
  const others = STAFF_QUESTIONS.filter(q => q.en !== params.en && q.en !== 'Do you have this product?').slice(0, 6);
  return html`<${Screen} label="Question for staff">
    <${TopBar} close />
    <div class="body">
      <div style=${{ marginTop: 4, height: 260, borderRadius: 28, background: 'var(--paper)', display: 'flex', justifyContent: 'center', paddingTop: 20 }}>
        <img src=${asset(p.image)} alt="" style=${{ width: 220, height: 220, objectFit: 'contain', mixBlendMode: 'multiply' }} /></div>
      <p lang="ja" style=${{ margin: '24px 0 0', font: '400 20px/28px "Noto Sans JP", var(--sans)', color: 'var(--ink)' }}>${p.nameJa}</p>
      ${params.ja ? html`<button class="press" onClick=${() => speakJa(`${p.nameJa}。${params.ja}`) || app.say('Speech isn’t available here')} aria-label="Play the question aloud in Japanese"
          style=${{ display: 'block', textAlign: 'left', marginTop: 18 }}><span lang="ja" style=${{ display: 'block', font: '400 30px/40px "Noto Sans JP", var(--sans)', color: 'var(--ink)' }}>${params.ja}</span></button>`
        : html`<p style=${{ margin: '18px 0 0', font: '500 30px/40px var(--sans)', color: 'var(--ink)' }}>${params.en}</p><p class="sources" style=${{ marginTop: 6 }}>Free-text translation is simulated in this prototype</p>`}
      ${params.ja && html`<p class="t-mono" style=${{ marginTop: 6, color: '#6b6b6b' }}>${params.en}</p>`}
      <p class="sources" style=${{ marginTop: 44 }}>Other questions</p>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>${others.map(q => html`<button key=${q.en} class="glass press" onClick=${() => app.replace('staff-show', { id: p.id, ...q })}
        style=${{ height: 44, borderRadius: 22, padding: '0 16px', font: '500 16px/22px var(--sans)', color: 'var(--ink)' }}>${shortQ(q.en)}</button>`)}</div>
    </div>
    <div class="footer"><${Button} onClick=${() => app.pop()}>Ask another question</${Button}></div>
  </${Screen}>`;
}
