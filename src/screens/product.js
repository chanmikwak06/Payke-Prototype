// 04 · Product details (Figma 619:23164): P1 Overview, P1b Actions, P1c Saved, P2 Ingredients, P3 How to use,
// P5/P5b Where to find, P6/P7 Ask staff, E6 Missing info.
import { html, useState, useRef, asset, yen, cx } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, GlassIcon, Tabs, AlertBanner, AskBar, Menu, Icon, Button, Thumb, priceMeta, Label } from '../components.js';
import { byId, ALERTS, STORES, STAFF_QUESTIONS } from '../data/products.js';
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

  return html`<${Screen} label=${p.name}>
    <${TopBar} />
    <div class="body" ref=${scroller}>
      <div class="hero-photo fade-up"><img src=${asset(p.image)} alt=${p.name} /></div>
      <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 18 }}>
        <div><h1 class="t-title">${p.name}</h1><p class="t-small" style=${{ fontSize: 12, marginTop: 2 }}>${p.nameJa}</p><p class="t-mono" style=${{ fontSize: 12 }}>${priceMeta(p)}</p></div>
        <${GlassIcon} icon="pin" label="Where to find" onClick=${() => app.push('where', { id: p.id })} /></div>
      <div style=${{ marginTop: 14 }}>
        ${p.contains === null ? html`<${AlertBanner} icon="info">Payke can’t check your alerts yet: no ingredient list for this one.</${AlertBanner}>`
          : hits.length ? html`<${AlertBanner}>Contains ${hits.map(alertLabel).join(' and ').toLowerCase()}, ${hits.length > 1 ? 'two' : 'one'} of your alerts</${AlertBanner}>`
          : html`<${AlertBanner} icon="check">None of your alerts are listed</${AlertBanner}>`}</div>
      <div ref=${tabsRef} style=${{ marginTop: 14 }}><${Tabs} value=${tab} onChange=${pickTab} items=${[{ id: 'overview', label: 'Overview' }, { id: 'ingredients', label: 'Ingredients' }, { id: 'how', label: 'How to use' }]} /></div>
      <div key=${tab} class="fade-up" style=${{ paddingTop: 14, minHeight: 360 }}>
        ${tab === 'overview' && html`<p class="t-sub">${p.summary}</p>
          <${Label} style=${{ margin: '22px 0 4px' }}>At a glance</${Label}>
          ${p.glance.map(([k, v]) => html`<div key=${k} class="lrow" style=${{ fontSize: 14 }}><span class="t-muted" style=${{ fontWeight: 400 }}>${k}</span><span style=${{ marginLeft: 'auto' }}>${v}</span></div>`)}`}
        ${tab === 'ingredients' && (p.ingredients ? html`<${Label} style=${{ marginBottom: 6 }}>Checked against your alerts</${Label}>
          ${p.ingredients.map(i => { const mine = i.alert && app.profile.alerts.includes(i.alert);
            return html`<div key=${i.name} class="lrow" style=${{ fontSize: 14 }}><span>${i.name}</span><span style=${{ marginLeft: 'auto' }} class=${cx('badge', mine && 'dark')}>${mine ? 'Your alert' : i.role}</span></div>`; })}
          <p class="sources" style=${{ marginTop: 12 }}>${p.ingredientsSource}</p>`
          : html`<p class="t-sub">Not listed. Payke never fills gaps with guesses; ask staff or check the box.</p>`)}
        ${tab === 'how' && html`<${Label} style=${{ marginBottom: 6 }}>Directions · from the package</${Label}>
          ${p.howTo.map((s, i) => html`<div key=${s} class="lrow" style=${{ fontSize: 14, gap: 16 }}><span class="t-mono" style=${{ fontSize: 11 }}>0${i + 1}</span><span>${s}</span></div>`)}
          <p class="sources" style=${{ marginTop: 12 }}>${p.howToSource}</p>`}
      </div>
    </div>
    <${AskBar} placeholder="Ask about this product" onAsk=${askAbout} trailing="more" onTrailing=${() => setMenu(true)} />
    ${menu && html`<${Menu} onClose=${() => setMenu(false)} items=${[
      { icon: app.isSaved(p.id) ? 'bookmarkFill' : 'bookmark', label: app.isSaved(p.id) ? 'Saved' : 'Save', onClick: () => app.toggleSave(p.id) },
      { icon: 'compare', label: 'Compare', onClick: () => { app.addToCompare(p.id); app.push('compare'); } },
      { icon: 'share', label: 'Share', onClick: share },
      { icon: 'pin', label: 'Where to find', onClick: () => app.push('where', { id: p.id }) }]} />`}
  </${Screen}>`;
}

// P5 · Where to find it — stores around you on rings (250 m · 500 m · 1 km · 1.5 km). Store data is illustrative.
export function Where({ params }) {
  const app = useApp(); const p = byId(params.id);
  const inStock = STORES.filter(s => s.stock !== 'out');
  const cheapest = [...inStock].sort((a, b) => a.factor - b.factor)[0];
  const [sel, setSel] = useState(cheapest.id);
  const store = STORES.find(s => s.id === sel);
  const R = 150, ring = d => (d <= 250 ? d / 250 * .3 : d <= 500 ? .3 + (d - 250) / 250 * .25 : .55 + (d - 500) / 500 * .3) * R;
  const pos = s => { const a = s.angle * Math.PI / 180, r = ring(s.dist); return [R + Math.cos(a) * r, R + Math.sin(a) * r]; };
  const price = s => yen(Math.round(p.price * s.factor / 10) * 10 - 2);
  const stockDot = { in: 'var(--stock-in)', low: 'var(--stock-low)', out: 'var(--stock-out)', unknown: '#bbb' };
  return html`<${Screen} label="Where to find it">
    <${TopBar} />
    <div class="body no-pad-b" style=${{ display: 'flex', flexDirection: 'column' }}>
      <h1 class="t-title" style=${{ marginTop: 4 }}>Where to find it</h1>
      <p class="t-label" style=${{ marginTop: 4 }}>${p.name} · ${STORES.length} stores within 15 min</p>
      <svg viewBox=${`0 0 ${2 * R} ${2 * R}`} style=${{ width: '100%', maxWidth: 330, margin: '14px auto 0', overflow: 'visible' }} role="img" aria-label="Stores around you">
        ${[[.3, '250 m'], [.55, '500 m'], [.85, '1 km'], [1, '1.5 km']].map(([k, l]) => html`<g key=${l}><circle cx=${R} cy=${R} r=${k * R} fill="none" stroke="#e6e6e6" /><text x=${R} y=${R + k * R - 4} text-anchor="middle" style=${{ font: '400 7px var(--mono)', fill: '#aaa' }}>${l}</text></g>`)}
        <line x1=${R} y1=${R} x2=${pos(store)[0]} y2=${pos(store)[1]} stroke="var(--ink)" stroke-width="1.5" style=${{ transition: 'all .5s' }} />
        <circle cx=${R} cy=${R} r="5" fill="var(--ink)" /><text x=${R} y=${R + 16} text-anchor="middle" style=${{ font: '500 8px var(--mono)', fill: '#666' }}>YOU</text>
        ${STORES.map(s => { const [x, y] = pos(s), on = s.id === sel, left = x < R;
          return html`<g key=${s.id} role="button" tabindex="0" aria-label=${`${s.name}, ${price(s)}, ${s.dist} m`} onClick=${() => setSel(s.id)} onKeyDown=${e => e.key === 'Enter' && setSel(s.id)} style=${{ cursor: 'pointer' }}>
            <circle cx=${x} cy=${y} r=${on ? 6 : 4} fill=${on ? 'var(--ink)' : '#fff'} stroke="var(--ink)" stroke-width="1.5" />
            <text x=${x + (left ? -9 : 9)} y=${y - 2} text-anchor=${left ? 'end' : 'start'} style=${{ font: `500 ${on ? 15 : 9}px var(--sans)`, fill: 'var(--ink)', transition: 'font-size .3s' }}>${price(s)}</text>
            <circle cx=${x + (left ? -12 : 12) + (left ? -0 : 0)} cy=${y + 8} r="2" fill=${stockDot[s.stock]} />
            <text x=${x + (left ? -16 : 16)} y=${y + 10} text-anchor=${left ? 'end' : 'start'} style=${{ font: '400 7px var(--sans)', fill: '#777' }}>${s.name}</text></g>`; })}
      </svg>
      <div style=${{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>${[['in', 'In stock'], ['low', 'Low stock'], ['out', 'Out of stock'], ['unknown', 'Stock unknown']].map(([k, l]) => html`<span key=${k} class=${`stock ${k}`}>${l}</span>`)}</div>
      <div class="spacer"></div>
      <div key=${sel} class="fade-up" style=${{ borderRadius: 18, overflow: 'hidden', height: 120, margin: '14px 0 12px', position: 'relative' }}>
        <img src=${asset(store.photo)} alt=${store.name} style=${{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <span class="chip" style=${{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(255,255,255,.85)' }}>${store.name} · ${store.jp} · ${store.dist} m</span></div>
    </div>
    <div class="footer" style=${{ gridTemplateColumns: '1fr 1fr' }}>
      <${Button} onClick=${() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.q)}`, '_blank', 'noopener')}>Directions</${Button}>
      <${Button} onClick=${() => app.push('staff', { id: p.id })}>Ask staff</${Button}></div>
  </${Screen}>`;
}

// P6 · Ask staff — pick a question; staff see it in Japanese.
export function Staff({ params }) {
  const app = useApp(); const p = byId(params.id);
  return html`<${Screen} label="Ask staff">
    <${TopBar} />
    <div class="body">
      <h1 class="t-title" style=${{ marginTop: 4 }}>Ask staff</h1>
      <p class="t-label" style=${{ marginTop: 4 }}>Pick a question · staff see it in Japanese</p>
      <div style=${{ display: 'flex', gap: 12, alignItems: 'center', margin: '16px 0' }}><${Thumb} p=${p} size=${40} /><div><p class="t-body" style=${{ fontSize: 14 }}>${p.name}</p><p class="t-small" style=${{ fontSize: 11 }}>${p.nameJa}</p></div></div>
      <${Label} style=${{ marginBottom: 8 }}>Suggested for this product</${Label}>
      <div class="stack-v stagger" style=${{ gap: 8 }}>${STAFF_QUESTIONS.map(q => html`<button key=${q.en} class="glass glass-sm press" onClick=${() => app.push('staff-show', { id: p.id, en: q.en, ja: q.ja })}
        style=${{ borderRadius: 18, padding: '10px 16px', textAlign: 'left' }}><span class="t-body" style=${{ fontSize: 14 }}>${q.en}</span><br /><span class="t-small" style=${{ fontSize: 11 }}>${q.ja}</span></button>`)}</div>
    </div>
    <${AskBar} placeholder="Type your own question" trailing=${null} onAsk=${q => app.push('staff-show', { id: p.id, en: q, ja: null })} />
  </${Screen}>`;
}

// P7 · Question shown — hand the phone over. Tap the Japanese to hear it spoken.
export function StaffShow({ params }) {
  const app = useApp(); const p = byId(params.id);
  const others = STAFF_QUESTIONS.filter(q => q.en !== params.en).slice(0, 6);
  return html`<${Screen} label="Question for staff">
    <${TopBar} close />
    <div class="body">
      <div class="hero-photo" style=${{ aspectRatio: '352 / 230' }}><img src=${asset(p.image)} alt="" /></div>
      <p class="t-body" style=${{ marginTop: 18, fontSize: 15 }}>${p.nameJa}</p>
      ${params.ja ? html`<button class="press" onClick=${() => speakJa(`${p.nameJa}。${params.ja}`) || app.say('Speech isn’t available here')} aria-label="Play the question aloud in Japanese"
          style=${{ textAlign: 'left', marginTop: 12, display: 'flex', gap: 10, alignItems: 'center' }}><span class="t-hero" lang="ja">${params.ja}</span><${Icon} name="speaker" size=${20} /></button>`
        : html`<p class="t-hero" style=${{ marginTop: 12 }}>${params.en}</p><p class="sources" style=${{ marginTop: 6 }}>Free-text translation is simulated in this prototype</p>`}
      ${params.ja && html`<p class="t-mono" style=${{ marginTop: 6 }}>${params.en}</p>`}
      <${Label} style=${{ margin: '24px 0 8px' }}>Other questions</${Label}>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>${others.map(q => html`<button key=${q.en} class="pill glass glass-sm press" onClick=${() => app.replace('staff-show', { id: p.id, ...q })}>${q.en.replace(/^Do you have |\?$/g, '').replace(/^./, c => c.toUpperCase())}?</button>`)}</div>
    </div>
    <div class="footer"><${Button} onClick=${() => app.pop()}>Ask another question</${Button}></div>
  </${Screen}>`;
}
