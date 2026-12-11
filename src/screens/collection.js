// Saved · Collection view (Dec 2026, user request; reference: an "infinite mode" object grid).
// Saved products as packshots on paper tiles in an endless, freely draggable field. Tap a tile and it grows into a
// full card with everything Payke knows about the product, over the blurred field; close or pull down and it flies back.
// Why: travellers save what they saw in a shop. Recognition is visual (the pack), so the list becomes a wall of packs,
// and the card answers "what was this, what does it cost, is it OK for me" without leaving Saved.
import { html, useState, useEffect, useRef, useLayoutEffect, asset, yen, reducedMotion } from '../lib.js';
import { useApp } from '../store.js';
import { GlassIcon, AlertBanner, Icon, Button } from '../components.js';
import { usd, ALERTS, SHOTS } from '../data/products.js';
import { hitAlerts } from './product.js';

const TILE = 148, GAP = 14, CAP = 40;               // tile, gap, caption height
const CW = TILE + GAP, CH = TILE + CAP + GAP;        // one cell
const mod = (a, n) => ((a % n) + n) % n;
// Row step for the endless pattern (item = c + k·r mod n): pick the k that keeps the same pack out of the nearest cells.
// Columns are staggered, so the near neighbours are (0,±1), (±1,0), (±1,∓1) and (±1,±2); (±2,…) and (0,±2) matter less.
const NEAR = [[0, 1], [1, 0], [1, -1], [1, 1], [1, -2], [1, 2]], FAR = [[2, 0], [0, 2], [2, -1], [2, 1]];
export const rowStep = n => { let best = 1, bestScore = Infinity;
  for (let k = 1; k < Math.max(2, n); k++) { const hit = ([dc, dr]) => mod(dc + k * dr, n) === 0;
    const score = NEAR.filter(hit).length * 10 + FAR.filter(hit).length; if (score < bestScore) { bestScore = score; best = k; } }
  return best; };
const alertLabel = id => ALERTS.find(a => a.id === id)?.label || id;

/** items: saved products. Fewer than 6 → a still, staggered grid that springs back; 6 or more → the field repeats endlessly in every direction. */
export function Collection({ items, onOpenPage, shift = 0 }) { // shift: the visual centre sits this far below the middle (header above)
  const box = useRef(); const [size, setSize] = useState({ w: 402, h: 600 });
  const off = useRef({ x: 0, y: 0, vx: 0, vy: 0 }); const [, frame] = useState(0);
  const drag = useRef(null); const raf = useRef(); const slack = useRef(0); // bounded grid: how far up it may move (0 → up to -slack) before springing back
  const [open, setOpen] = useState(null); // { p, key, rect }
  const n = items.length, endless = n >= 6, k = rowStep(n); // under 6 a nearby repeat can't be avoided, so the field holds still

  useLayoutEffect(() => { const el = box.current; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // inertia after a fling; a bounded grid springs back inside its edges
  const coast = () => {
    cancelAnimationFrame(raf.current);
    const step = () => {
      const o = off.current; o.x += o.vx; o.y += o.vy; o.vx *= 0.93; o.vy *= 0.93;
      let ty = o.y;
      if (!endless) { o.x += (0 - o.x) * 0.12; ty = Math.max(-slack.current, Math.min(0, o.y)); o.y += (ty - o.y) * 0.12; }
      frame(f => f + 1);
      if (Math.hypot(o.vx, o.vy) > 0.15 || (!endless && Math.hypot(o.x, o.y - ty) > 0.5)) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  const down = e => { if (open) return; cancelAnimationFrame(raf.current); drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, id: e.pointerId }; };
  const move = e => {
    const d = drag.current; if (!d) return;
    const k = box.current.getBoundingClientRect().width / box.current.offsetWidth; // the desktop frame is scaled
    const dx = (e.clientX - d.x) / k, dy = (e.clientY - d.y) / k, dt = Math.max(8, performance.now() - d.t);
    d.moved += Math.abs(dx) + Math.abs(dy); if (d.moved > 6 && !d.cap) { box.current.setPointerCapture(d.id); d.cap = true; }
    const o0 = off.current.y, over = !endless && (o0 > 0 || o0 < -slack.current), rub = over ? 0.45 : 1;
    const o = off.current; o.x += dx * rub; o.y += dy * rub; o.vx = (dx / dt) * 16 * rub; o.vy = (dy / dt) * 16 * rub;
    d.x = e.clientX; d.y = e.clientY; d.t = performance.now(); frame(f => f + 1);
  };
  const up = () => { const d = drag.current; drag.current = null; if (d?.moved > 6 && !reducedMotion()) coast(); else if (d?.moved > 6) { off.current.vx = off.current.vy = 0; coast(); } };
  const wheel = e => { if (open) return; const o = off.current; o.x -= e.deltaX; o.y -= e.deltaY; if (!endless) coast(); frame(f => f + 1); };

  // cells in view (one ring of margin); bounded mode lays the items out once, centred
  const cells = [];
  if (endless) {
    const { x, y } = off.current, cx = size.w / 2 - TILE / 2, cy = size.h / 2 + shift - (TILE + CAP) / 2;
    const c0 = Math.floor((-x - cx) / CW) - 1, c1 = Math.ceil((size.w - x - cx) / CW) + 1;
    for (let c = c0; c <= c1; c++) {
      const stag = mod(c, 2) ? CH / 2 : 0;
      const r0 = Math.floor((-y - cy - stag) / CH) - 1, r1 = Math.ceil((size.h - y - cy - stag) / CH) + 1;
      for (let r = r0; r <= r1; r++) cells.push({ key: `${c},${r}`, p: items[mod(c + r * k, n)], x: cx + x + c * CW, y: cy + y + stag + r * CH });
    }
  } else {
    // the grid sits between the header (TOP) and the ask bar (BOTTOM); centred when it fits, else it starts at the top and scrolls
    const TOP = 232, BOTTOM = 116, cols = Math.min(2, n), rows = Math.ceil(n / cols), stag = cols > 1 ? CH / 2 : 0;
    const room = size.h - TOP - BOTTOM, tall = rows * CH + stag - GAP, x0 = (size.w - cols * CW + GAP) / 2, y0 = TOP + Math.max(0, (room - tall) / 2);
    slack.current = Math.max(0, tall - room);
    items.forEach((p, i) => cells.push({ key: p.id, p, x: x0 + off.current.x + (i % cols) * CW, y: y0 + off.current.y + Math.floor(i / cols) * CH + (i % cols) * stag }));
  }

  return html`<div ref=${box} class="collection" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} onWheel=${wheel}
      role="list" aria-label=${`${n} saved products. Drag to browse, tap one to see everything about it.`}>
    ${cells.map(({ key, p, x, y }) => {
      // slight depth: tiles far from the centre settle back a little, so the field reads as a surface you move over
      const d = Math.hypot(x + TILE / 2 - size.w / 2, y + TILE / 2 - size.h / 2 - shift), s = 1 - 0.1 * Math.min(1, d / (size.w * 0.9));
      const hidden = open && open.p.id === p.id && open.key === key;
      return html`<button key=${key} role="listitem" class="ctile press" style=${{ transform: `translate3d(${x}px, ${y}px, 0) scale(${s.toFixed(3)})`, opacity: hidden ? 0 : 1 }}
        aria-label=${`${p.name}${p.price ? `, about ${yen(p.price)}` : ''}`} onClick=${e => { /* a tap only counts if the pointer barely moved, so dragging never opens a card */ const el = e.currentTarget.querySelector('.ctile-shot'); if (drag.current?.moved > 6) return; setOpen({ p, key, rect: el.getBoundingClientRect() }); }}>
        <span class="ctile-shot">${p.image ? html`<img src=${asset(p.image)} alt="" draggable="false" />` : html`<span class="t-label">${p.brand}</span>`}</span>
        <span class="ctile-cap"><b>${p.name}</b><i>${p.price ? `≈ ${yen(p.price)}` : p.size || ''}</i></span></button>`;
    })}
    ${open && html`<${Card} key=${open.p.id} p=${open.p} from=${open.rect} box=${box} onClose=${() => setOpen(null)} onOpenPage=${onOpenPage} />`}
  </div>`;
}

// The card: the tile's packshot flies from where it was to the top of a full sheet; the sheet's content rises in after it.
function Card({ p, from, box, onClose, onOpenPage }) {
  const app = useApp(); const shot = useRef(); const sheet = useRef(); const [phase, setPhase] = useState('in');
  const pull = useRef(null); const [dy, setDy] = useState(0);
  const hits = hitAlerts(p, app.profile); const shots = SHOTS[p.id] || [];
  const k = () => box.current.getBoundingClientRect().width / box.current.offsetWidth;
  // FLIP: start the hero where the tile was
  const flip = () => { const a = from, b = shot.current.getBoundingClientRect(), s = k();
    return `translate(${(a.left - b.left) / s}px, ${(a.top - b.top) / s}px) scale(${a.width / b.width})`; };
  useLayoutEffect(() => {
    if (reducedMotion()) return setPhase('open');
    shot.current.style.transform = flip(); shot.current.style.transition = 'none';
    requestAnimationFrame(() => requestAnimationFrame(() => { shot.current.style.transition = ''; shot.current.style.transform = ''; setPhase('open'); }));
  }, []);
  const close = () => {
    if (reducedMotion()) return onClose();
    sheet.current.scrollTo({ top: 0 }); setPhase('out'); setDy(0);
    shot.current.style.transform = flip(); setTimeout(onClose, 420);
  };
  useEffect(() => { const esc = e => e.key === 'Escape' && close(); addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, []);
  // pull down from the top of the card to put it back
  const pd = e => { if (sheet.current.scrollTop <= 0) pull.current = { y: e.clientY }; };
  const pm = e => { if (!pull.current) return; const d = (e.clientY - pull.current.y) / k(); if (d > 0) { setDy(d); e.preventDefault(); } };
  const pu = () => { if (!pull.current) return; pull.current = null; if (dy > 110) close(); else setDy(0); };

  const show = phase === 'open';
  return html`<div class=${`ccard ${phase}`} role="dialog" aria-modal="true" aria-label=${p.name} onPointerDown=${e => e.stopPropagation()}>
    <div class="ccard-scrim" onClick=${close}></div>
    <div class="ccard-sheet" ref=${sheet} style=${dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : null}
      onPointerDown=${pd} onPointerMove=${pm} onPointerUp=${pu} onPointerCancel=${pu}>
      <div class="ccard-hero"><span class="ctile-shot big" ref=${shot}>${p.image ? html`<img src=${asset(p.image)} alt=${p.name} draggable="false" />` : html`<span class="t-label">${p.brand}</span>`}</span>
        <div style=${{ position: 'absolute', right: 12, top: 12 }}><${GlassIcon} icon="close" label="Close" onClick=${close} /></div></div>
      <div class="ccard-body" style=${{ opacity: show ? 1 : 0, transform: show ? 'none' : 'translateY(16px)' }}>
        <p class="t-label">${[p.brand, p.type].filter(Boolean).join(' · ')}</p>
        <h2 class="t-title" style=${{ fontSize: 26, lineHeight: '32px', letterSpacing: '-0.4px', marginTop: 6 }}>${p.name}</h2>
        ${p.nameJa && html`<p lang="ja" class="t-mono" style=${{ marginTop: 4, fontFamily: '"Noto Sans JP", var(--sans)', color: '#6b6b6b' }}>${p.nameJa}</p>`}
        <p style=${{ margin: '12px 0 0', display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>${p.price
          ? html`<span style=${{ font: '500 22px/28px var(--sans)' }}>≈ ${yen(p.price)}</span><span class="t-mono" style=${{ color: '#6b6b6b' }}>${[usd(p.price), p.priceNote, p.size].filter(Boolean).join(' · ')}</span>`
          : html`<span class="t-mono" style=${{ color: '#6b6b6b' }}>${[p.size, 'price not listed'].filter(Boolean).join(' · ')}</span>`}</p>
        ${p.contains === null ? html`<div style=${{ marginTop: 16 }}><${AlertBanner} icon="info">No ingredient list yet, so Payke can’t check your alerts</${AlertBanner}></div>`
          : hits.length ? html`<div style=${{ marginTop: 16 }}><${AlertBanner}>Contains ${hits.map(alertLabel).join(' and ').toLowerCase()}: on your alert list</${AlertBanner}></div>` : null}
        <div class="ccard-actions">
          <${Button} sm onClick=${() => onOpenPage(p.id)}>Full page</${Button}>
          ${!p.live && p.price && html`<${Button} sm onClick=${() => app.push('where', { id: p.id })}>Where to find</${Button}>`}
          <${Button} sm onClick=${() => { app.addToCompare(p.id); app.say('Added to Compare'); }}>Compare</${Button}>
          <${Button} sm onClick=${() => { app.toggleSave(p.id); close(); }}>Remove</${Button}>
        </div>
        <p class="lead" style=${{ marginTop: 22 }}>${p.summary}</p>
        <div class="facts">${p.glance.map(([key, v]) => html`<div key=${key}><span>${key}</span><b>${v}</b></div>`)}</div>
        ${shots.length > 0 && html`<p class="sources" style=${{ marginTop: 28 }}>More photos</p>
          <div class="ccard-shots">${shots.map(sh => html`<figure key=${sh.src}><img src=${asset(sh.src)} alt=${`${sh.title}: ${sh.text}`} loading="lazy" /><figcaption><b>${sh.title}</b> ${sh.text}</figcaption></figure>`)}</div>`}
        <p class="sources" style=${{ marginTop: 28 }}>Ingredients</p>
        ${p.ingredients ? p.ingredients.map(i => html`<div key=${i.name} class="ing"><span><b>${i.name}</b>${i.role && html`<small>${i.role}</small>`}</span>${i.alert && app.profile.alerts.includes(i.alert) && html`<em>Your alert</em>`}</div>`)
          : html`<p class="t-small" style=${{ marginTop: 6 }}>Not listed. Payke never fills gaps with guesses; check the box or ask staff.</p>`}
        <p class="sources" style=${{ marginTop: 28 }}>${p.howTab || 'How to use'}</p>
        ${p.howTo.length ? html`<ol class="steps">${p.howTo.map((s, i) => html`<li key=${s}><span>${i + 1}</span>${s}</li>`)}</ol>`
          : html`<p class="t-small" style=${{ marginTop: 6 }}>Not listed yet. Check the package, or ask staff.</p>`}
        <button class="btn glass press" style=${{ marginTop: 28, width: '100%' }} onClick=${() => app.push('ask', { id: p.id, q: `Tell me more about ${p.name}` })}>
          <${Icon} name="logo" size=${20} /> Ask Payke about it</button>
      </div>
    </div>
  </div>`;
}
