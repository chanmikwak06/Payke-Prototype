// App shell: device frame + side panel on desktop, full screen on phones; screen stack with
// push / pop / sheet transitions and an iOS-style swipe from the left edge to go back.
import { createRoot } from 'react-dom/client';
import { html, useState, useEffect, useRef, useLayoutEffect, cx } from './lib.js';
import { AppProvider, useApp } from './store.js';
import { Toast, preloadSvgs } from './components.js';
import { ROUTES, figmaUrl } from './screens/index.js';

const keyOf = (e, i) => `${i}:${e.name}`;
function ScreenView({ entry, className, style }) {
  const r = ROUTES[entry.name] || ROUTES.home;
  const params = { ...(r.defaults || {}), ...entry.params };
  return html`<div class=${cx('screen', className)} style=${style}><${r.C} params=${params} /></div>`;
}

function Stack() {
  const app = useApp(); const { stack, motion } = app;
  const prev = useRef(stack); const [leaving, setLeaving] = useState(null); const [animating, setAnimating] = useState(false);
  const [drag, setDrag] = useState(null); const startX = useRef(null); const root = useRef();

  useLayoutEffect(() => {
    if (motion.n === 0) return;
    const old = prev.current; prev.current = stack;
    if (motion.type === 'pop' || motion.type === 'sheet-pop') {
      const e = old[old.length - 1];
      setLeaving({ entry: e, key: keyOf(e, old.length - 1) + ':out', cls: motion.type === 'pop' ? 'anim-pop-out' : 'anim-sheet-out' });
      const t = setTimeout(() => { setLeaving(null); root.current?.style.removeProperty('--drag-x'); }, 470); return () => clearTimeout(t);
    }
    setAnimating(true); const t = setTimeout(() => setAnimating(false), 520); return () => clearTimeout(t);
  }, [motion.n]);

  // edge swipe back
  const top = stack[stack.length - 1], under = stack[stack.length - 2];
  const canSwipe = stack.length > 1 && !top.sheet && !['ob-ready', 'splash'].includes(top.name);
  const onDown = e => { if (!canSwipe) return; const r = root.current.getBoundingClientRect(); if (e.clientX - r.left < 22) { startX.current = e.clientX; } };
  const onMove = e => { if (startX.current == null) return; const scale = root.current.getBoundingClientRect().width / root.current.offsetWidth; setDrag(Math.max(0, (e.clientX - startX.current) / scale)); };
  const onUp = () => {
    if (startX.current == null) return; startX.current = null;
    const w = root.current.offsetWidth;
    if (drag > w * 0.33) { root.current.style.setProperty('--drag-x', drag + 'px'); setDrag(null); app.pop(); } else setDrag(null);
  };

  const pushing = animating && motion.type === 'push', sheeting = animating && motion.type === 'sheet';
  const topCls = !animating ? '' : motion.type === 'push' ? 'anim-push edge-shadow' : motion.type === 'sheet' ? 'anim-sheet' : motion.type === 'fade' ? 'anim-fade' : '';
  const showUnder = under && (pushing || sheeting || drag != null);
  return html`<div class="stack" ref=${root} onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}>
    ${showUnder && html`<${ScreenView} key=${keyOf(under, stack.length - 2)} entry=${under} className=${cx('is-under', pushing && 'anim-push-under')}
      style=${drag != null ? { transform: `translateX(${-28 + (drag / 402) * 28}%)` } : undefined} />`}
    ${leaving && html`<${ScreenView} key=${leaving.key} entry=${leaving.entry} className=${cx(leaving.cls, 'is-under', leaving.cls === 'anim-pop-out' && 'edge-shadow')} />`}
    <${ScreenView} key=${keyOf(top, stack.length - 1)} entry=${top} className=${cx(topCls, leaving && leaving.cls === 'anim-pop-out' && 'anim-pop-under', drag != null && 'dragging edge-shadow')}
      style=${drag != null ? { transform: `translateX(${drag}px)` } : undefined} />
    <${Toast} />
  </div>`;
}

function Panel() {
  const app = useApp(); const top = app.top;
  const go = (name, params) => (name === 'home' ? app.reset('home') : app.push(name, params));
  const testScan = code => { if (app.top.name !== 'scan') app.push('scan'); setTimeout(() => dispatchEvent(new CustomEvent('payke:scan', { detail: code })), app.top.name === 'scan' ? 0 : 1400); };
  const jumps = [['Onboarding', () => app.reset('splash')], ['Home', () => go('home')], ['Results', () => go('results', { q: 'What do travelers pick up here?' })],
    ['Possible match', () => go('results', { q: 'Blue face wash in a tube?' })], ['Not sure yet', () => go('results', { q: 'The snack my friend posted, in a red box' })],
    ['Scan', () => go('scan')], ['Type number', () => go('scan-type')], ['Not in Payke', () => go('scan-unknown', { code: '4901234567894' })],
    ['Product', () => go('product', { id: 'senka-perfect-whip' })], ['Missing info', () => go('product', { id: 'tokyo-banana' })],
    ['Where to find', () => go('where', { id: 'senka-perfect-whip' })], ['Ask staff', () => go('staff', { id: 'senka-perfect-whip' })],
    ['Compare tray', () => go('compare')], ['Compare', () => go('compare-view')], ['Saved', () => go('saved')],
    ['Payke AI', () => go('ask', { id: 'senka-perfect-whip', q: 'Is it OK for sensitive skin?' })], ['Profile', () => go('profile')], ['History', () => go('history')]];
  return html`<aside class="panel" aria-label="Prototype controls">
    <div><h1>Payke · live prototype</h1><p style=${{ marginTop: 4 }}>Built from Interface Design V2. Now showing <b>${ROUTES[top.name]?.label}</b> · <a href=${figmaUrl(top.name)} target="_blank" rel="noopener">Figma frame</a></p></div>
    <div><h2>Jump to</h2><div class="jump">${jumps.map(([l, f]) => html`<button key=${l} onClick=${f}>${l}</button>`)}</div></div>
    <div><h2>Test without a camera</h2><div class="jump">
      <button onClick=${() => testScan('4550516474568')}>Scan Senka</button><button onClick=${() => testScan('45019517')}>Scan Pocari</button>
      <button onClick=${() => testScan('4534315000029')}>Scan Tokyo Banana</button><button onClick=${() => testScan('4901234567894')}>Scan unknown</button></div></div>
    <div class="row"><label><input type="checkbox" checked=${app.forceOffline} onChange=${e => app.setForceOffline(e.target.checked)} /> Simulate offline</label>
      <button class="btn-s" onClick=${app.resetAll}>Reset prototype</button></div>
    <div class="legend"><h2>What’s real</h2><ul>
      <li><span class="tag tag-live">Live</span>Barcode scanning with the camera (native detector or ZXing), photo barcode reading, typed JAN with check digit</li>
      <li><span class="tag tag-live">Live</span>Unknown barcodes looked up in Open Food Facts / Open Beauty Facts</li>
      <li><span class="tag tag-live">Live</span>Voice input and mic-level light bars (Chrome, Safari), Japanese read aloud for staff, share, copy, directions, flash, offline detection</li>
      <li><span class="tag tag-live">Live</span>Saved, Recent, Compare and history persist on this device</li>
      <li><span class="tag tag-data">Real data</span>8 Japanese products, product photos from your Figma file, 6 JANs verified in open databases</li>
      <li><span class="tag tag-sim">Simulated</span>Payke AI answers (rules over product data, no model), photo recognition without a barcode, store stock and prices, sign-in, free-text translation</li>
    </ul></div>
    <p style=${{ fontSize: 12 }}>Camera and mic need HTTPS on a phone. Locally, use <code>localhost</code>.</p>
  </aside>`;
}

function Device() {
  const ref = useRef();
  useEffect(() => {
    const fit = () => { if (!ref.current || innerWidth <= 760) return; const s = Math.min(1, (innerHeight - 40) / 874); ref.current.style.transform = `scale(${s})`; ref.current.style.margin = `${(874 * (s - 1)) / 2}px ${(402 * (s - 1)) / 2}px`; };
    fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
  }, []);
  return html`<div class="shell"><div class="device" ref=${ref}><${Stack} /></div><${Panel} /></div>`;
}

preloadSvgs().finally(() => createRoot(document.getElementById('root')).render(html`<${AppProvider}><${Device} /></${AppProvider}>`));
