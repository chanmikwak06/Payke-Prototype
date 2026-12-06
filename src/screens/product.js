// 04 · Product details (Figma 619:23164): P1 Overview, P1b Actions, P1c Saved, P2 Ingredients, P3 How to use,
// P5/P5b Where to find, P6/P7 Ask staff, E6 Missing info.
import { html, useState, useRef, asset, yen, cx } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, Tabs, AlertBanner, AskBar, Menu, Icon, Button, Thumb, priceMeta, Label, ListRow } from '../components.js';
import { byId, usd, ALERTS, PRIORITIES, STORES, STAFF_QUESTIONS } from '../data/products.js';

// "Pairs with this" (P1). SIMULATED: a fixed rule per category, not purchase data.
const SUNSCREENS = ['biore-uv-aqua-rich', 'anessa-perfect-uv-milk', 'skin-aqua-tone-up'];
const PAIRS = { skincare: { ids: SUNSCREENS, line: 'Travelers who scan this often check a sunscreen next.' } };
const plural = w => (/(s|sh|ch|x)$/.test(w) ? w + 'es' : w + 's');
import { speakJa } from '../services/device.js';

const alertLabel = id => ALERTS.find(a => a.id === id)?.label || id;
export const hitAlerts = (p, profile) => (p.contains || []).filter(a => profile.alerts.includes(a));

export function Product({ params }) {
  const app = useApp(); const p = byId(params.id);
  const [tab, setTab] = useState('overview'); const [menu, setMenu] = useState(false);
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
  const glance = p.price ? [...p.glance, ['Typical price', `≈ ${yen(p.price)} · ${usd(p.price)}${p.priceFor ? ` for ${p.priceFor}` : ''}`]] : p.glance;
  const prio = PRIORITIES.find(x => x.id === app.profile.priority);
  const pair = PAIRS[p.category]; const pairs = pair ? pair.ids.filter(id => id !== p.id).map(byId).filter(Boolean).slice(0, 3) : [];
  return html`<${Screen} label=${p.name}>
    <${TopBar} fade />
    <div class="body" ref=${scroller}>
      <div class="fade-up" style=${{ marginTop: 4, height: 300, borderRadius: 28, background: 'var(--paper)', display: 'flex', justifyContent: 'center', paddingTop: 25 }}>
        <img src=${asset(p.image)} alt=${p.name} style=${{ width: 250, height: 250, objectFit: 'contain', mixBlendMode: 'multiply' }} /></div>
      <div style=${{ position: 'relative', marginTop: 20, paddingRight: 54 }}>
        <h1 class="t-title">${p.name}</h1>
        <p lang="ja" style=${{ ...mono13, marginTop: 4, fontFamily: '"Noto Sans JP", var(--sans)' }}>${p.nameJa}</p>
        <p style=${{ ...mono13, marginTop: 6 }}>${priceMeta(p)}</p>
        <div style=${{ position: 'absolute', right: -4, top: -4 }}><${GlassIcon} icon="pin" label="Where to find" onClick=${() => app.push('where', { id: p.id })} /></div></div>
      ${p.contains === null ? html`<div style=${{ marginTop: 18 }}><${AlertBanner} icon="info">Payke can’t check your alerts yet: no ingredient list for this one</${AlertBanner}></div>`
        : hits.length ? html`<div style=${{ marginTop: 18 }}><${AlertBanner}>Contains ${hits.map(alertLabel).join(' and ').toLowerCase()}, ${hits.length > 1 ? 'two' : 'one'} of your alerts</${AlertBanner}></div>` : null}
      <div ref=${tabsRef} style=${{ marginTop: 20 }}><${Tabs} value=${tab} onChange=${pickTab} items=${[{ id: 'overview', label: 'Overview' }, { id: 'ingredients', label: 'Ingredients' }, { id: 'how', label: 'How to use' }]} /></div>
      <div key=${tab} style=${{ paddingTop: 16, animation: `fade-in ${tab === 'how' ? 400 : 450}ms cubic-bezier(0.32,0.72,0,1) both` }}>
        ${tab === 'overview' && html`<p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${p.summary}</p>
          <p class="sources" style=${{ margin: '20px 0 8px', letterSpacing: '.02em' }}>At a glance</p>
          ${glance.map(([k, v]) => html`<div key=${k} class="kv"><span>${k}</span><span style=${v === 'Not listed' ? { color: '#6b6b6b' } : null}>${v}</span></div>`)}`}
        ${tab === 'ingredients' && (p.ingredients ? html`<p class="sources" style=${{ marginBottom: 8 }}>Checked against your alerts</p>
          ${p.ingredients.map(i => { const mine = i.alert && app.profile.alerts.includes(i.alert);
            return html`<div key=${i.name} class="kv tall"><span class="name">${i.name}</span><span class=${cx('chip', mine && 'dark')}>${mine ? 'Your alert' : i.role}</span></div>`; })}
          <p class="sources" style=${{ marginTop: 12 }}>${p.ingredientsSource}</p>`
          : html`<p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Not listed. Payke never fills gaps with guesses; ask staff or check the box.</p>`)}
        ${tab === 'how' && html`<p class="sources" style=${{ marginBottom: 8 }}>Directions · from the package</p>
          ${p.howTo.map((s, i) => html`<div key=${s} class="kv tall" style=${{ justifyContent: 'flex-start', gap: 0 }}><span style=${{ width: 40, flex: 'none', font: '500 12px/16px var(--mono)', letterSpacing: '.02em', color: '#6b6b6b' }}>0${i + 1}</span><span class="name">${s}</span></div>`)}
          <p class="sources" style=${{ marginTop: 12 }}>${p.howToSource}</p>`}
      </div>
      ${hits.length > 0 && html`<p class="sources" style=${{ marginTop: 40 }}>For you · from your alerts and priorities</p>
        <div style=${{ display: 'flex', gap: 8, marginTop: 8 }}><span style=${{ flex: 'none', display: 'flex', marginLeft: -4 }}><${Icon} name="logo" size=${24} /></span>
          <p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${alertLabel(hits[0])} is one of your alerts. Payke checked nearby stores for ${alertLabel(hits[0]).toLowerCase()}-free ${plural(p.type.toLowerCase())}${prio ? `, sorted by ${prio.label.toLowerCase()}, your top priority` : ''}.</p></div>
        <div style=${{ marginTop: 8 }}><${ListRow} label=${`See ${alertLabel(hits[0]).toLowerCase()}-free alternatives`} onClick=${() => app.push('results', { q: `${alertLabel(hits[0])}-free ${p.type.toLowerCase()}` })} /></div>`}
      ${pairs.length > 0 && html`<p class="sources" style=${{ marginTop: 40 }}>Pairs with this</p>
        <p style=${{ margin: '8px 0 0', font: '400 14px/normal var(--sans)', color: 'var(--graphite)' }}>${pair.line}</p>
        <div style=${{ display: 'flex', gap: 12, padding: '8px 0', marginTop: 8 }}>${pairs.map(q => html`<button key=${q.id} class="press" style=${{ width: 110, flex: 'none', textAlign: 'left' }} onClick=${() => app.push('product', { id: q.id })}>
          <span class="thumb" style=${{ width: 110, height: 110, borderRadius: 20 }}><img src=${asset(q.image)} alt="" style=${{ width: 90, height: 90 }} /></span>
          <span style=${{ display: 'block', marginTop: 12, font: '400 13px/18px var(--sans)', color: 'var(--ink)' }}>${q.name}</span></button>`)}</div>`}
    </div>
    <div class="bottom-fade"></div>
    <${AskBar} placeholder="Ask about this product" onAsk=${askAbout} trailing="more" onTrailing=${() => setMenu(true)} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[
      { icon: app.isSaved(p.id) ? 'bookmarkFill' : 'bookmark', label: app.isSaved(p.id) ? 'Saved' : 'Save', onClick: () => app.toggleSave(p.id) },
      { icon: 'compare', label: 'Compare', onClick: () => { app.addToCompare(p.id); app.push('compare'); } },
      { icon: 'share', label: 'Share', onClick: share },
      { icon: 'pin', label: 'Where to find', onClick: () => app.push('where', { id: p.id }) }]} />`}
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
  const nearest = [...STORES].sort((a, b) => a.walk - b.walk)[0];
  const [sel, setSel] = useState(best.id);
  const store = STORES.find(s => s.id === sel);
  const others = STORES.filter(s => s.id !== sel).sort((a, b) => cost(a) - cost(b));
  const isBest = store.id === best.id, diff = cost(store) - cost(best), vsNear = cost(nearest) - cost(store);
  const t = '.4s cubic-bezier(0.32,0.72,0,1)';
  const len = Math.hypot(store.dx, store.dy), ang = Math.atan2(store.dy, store.dx) * 180 / Math.PI;
  return html`<${Screen} label="Where to find it">
    <${TopBar} fade />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Where to find it</h1>
      <p class="sources" style=${{ marginTop: 6 }}>${p.name} · ${STORES.length} stores within 15 min</p>
      <div style=${{ position: 'relative', height: 410, marginTop: 12 }} role="group" aria-label="Stores around you">
        <div style=${{ position: 'absolute', left: '50%', top: 200, width: 0, height: 0 }}>
          ${RINGS.map(([r, l]) => html`<i key=${l} style=${{ position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: '.5px solid #ccc' }}></i>
            <span key=${l + 't'} style=${{ position: 'absolute', top: r + 4, left: 0, transform: 'translateX(-50%)', font: '400 11px/14px var(--mono)', color: 'var(--muted)', whiteSpace: 'nowrap' }}>${l}</span>`)}
          <i style=${{ position: 'absolute', left: 0, top: -1, width: len, height: 2, background: 'var(--ink)', borderRadius: 1, transformOrigin: '0 50%', transform: `rotate(${ang}deg)`, transition: `width ${t}, transform ${t}` }}></i>
          <i style=${{ position: 'absolute', left: -6, top: -6, width: 12, height: 12, borderRadius: 6, background: 'var(--ink)' }}></i>
          <span style=${{ position: 'absolute', top: 10, left: 0, transform: 'translateX(-50%)', font: '400 11px/14px var(--mono)', color: 'var(--ink)' }}>YOU</span>
          ${STORES.map(s => { const on = s.id === sel, g = on ? 40 : 18, dot = on ? 14 : 6, gap = on ? 6 : 3;
            return html`<button key=${s.id} class="press" aria-label=${`${s.name}, ${yen(cost(s))}, ${STOCK[s.stock][0]}, ${s.walk} min walk`} aria-pressed=${on} onClick=${() => setSel(s.id)}
              style=${{ position: 'absolute', left: s.dx, top: s.dy, width: 0, height: 0, zIndex: on ? 2 : 1 }}>
              <span class="glass" style=${{ position: 'absolute', left: -g / 2, top: -g / 2, width: g, height: g, borderRadius: '50%', display: 'grid', placeItems: 'center', transition: `all ${t}` }}>
                <i style=${{ width: dot, height: dot, borderRadius: '50%', background: on ? 'var(--ink)' : 'var(--muted)', transition: `all ${t}` }}></i></span>
              <span style=${{ position: 'absolute', top: -21, [s.side === 'r' ? 'left' : 'right']: g / 2 + gap, display: 'grid', whiteSpace: 'nowrap', transition: `all ${t}` }}>
                <span style=${{ font: `500 ${on ? 26 : 14}px/22px var(--sans)`, color: on ? 'var(--ink)' : 'var(--graphite)', transition: `font-size ${t}` }}>${yen(cost(s))}</span>
                <span style=${{ display: 'flex', alignItems: 'center', gap: 4, font: `400 ${on ? 12 : 11}px/18px var(--sans)`, color: on ? 'var(--ink)' : '#6b6b6b' }}>
                  <i style=${{ width: 6, height: 6, borderRadius: 3, flex: 'none', ...(STOCK[s.stock][1] ? { background: STOCK[s.stock][1] } : { border: '1px solid var(--muted)' }) }}></i>${s.name}</span></span></button>`; })}
        </div>
      </div>
      <div key=${sel} style=${{ marginTop: 8, borderRadius: 24, background: 'rgba(255,255,255,.72)', border: '1px solid #fff', boxShadow: 'var(--glass-shadow-sm)', padding: 18, animation: `fade-in ${t} both` }}>
        <img src=${asset(store.photo)} alt=${store.name} style=${{ width: '100%', height: 160, borderRadius: 16, objectFit: 'cover', display: 'block' }} />
        <div style=${{ marginTop: 16, height: 19, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p class="sources">${isBest ? 'Best price nearby' : `${diff >= 0 ? '+' : '−'}${yen(Math.abs(diff))} vs best price`}</p><${StockPill} s=${store} /></div>
        <div style=${{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}><span class="t-hero" style=${{ font: '500 34px/41px var(--sans)', letterSpacing: 0 }}>${yen(cost(store))}</span><span class="t-mono" style=${{ color: 'var(--graphite)' }}>${usd(cost(store))}</span></div>
        <div style=${{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}><span class="t-body">${store.name}</span><span lang="ja" style=${{ font: '400 13px/18px "Noto Sans JP", var(--sans)', color: '#6b6b6b' }}>${store.jp}</span></div>
        <p class="sources" style=${{ marginTop: 4 }}>${store.walk} min walk · ${isBest ? (vsNear > 0 ? `${yen(vsNear)} less than the nearest store` : 'the nearest store') : `${yen(diff)} more than the best price`}</p>
      </div>
      <p class="sources" style=${{ marginTop: 32, paddingBottom: 4 }}>Other stores · by price</p>
      ${others.map(s => html`<button key=${s.id} class="press" onClick=${() => setSel(s.id)} style=${{ width: '100%', height: 62, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0', textAlign: 'left' }}>
        <span><span style=${{ display: 'block', font: '500 16px/19px var(--sans)', color: 'var(--ink)' }}>${s.name}</span>
          <span style=${{ display: 'block', marginTop: 2, font: '400 12px/16px var(--mono)', color: '#6b6b6b', textTransform: 'uppercase' }}>${yen(cost(s))} · ${usd(cost(s))} · ${s.walk} min</span></span><${StockPill} s=${s} /></button>`)}
    </div>
    <div class="bottom-fade"></div>
    <div class="askrow" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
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
    <div class="bottom-fade"></div>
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
