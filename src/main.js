// App shell: device frame + side panel on desktop, full screen on phones; screen stack with
// push / pop / sheet transitions and an iOS-style swipe from the left edge to go back.
import { createRoot } from 'react-dom/client';
import { html, useState, useEffect, useRef, useLayoutEffect, cx } from './lib.js';
import { AppProvider, useApp } from './store.js';
import { Toast, preloadSvgs } from './components.js';
import { ROUTES, figmaUrl } from './screens/index.js';
import { frames } from './transitions.js';

// Every scrolling page fades its content out under the header once you scroll: glass top bar, or an edge fade (styles.css).
document.addEventListener('scroll', e => {
  const b = e.target; if (!b.classList?.contains('body')) return;
  const on = b.scrollTop > 0; b.classList.toggle('scrolled', on);
  const head = b.previousElementSibling, bar = head?.matches('.topbar, .glass-head') ? head : head?.querySelector(':scope > .topbar');
  bar?.classList.toggle('glassy', on);  // glass header (styles.css)
}, true);

const keyOf = (e, i) => `${i}:${e.name}`;
function ScreenView({ entry, className, style, refEl }) {
  const r = ROUTES[entry.name] || ROUTES.home;
  const params = { ...(r.defaults || {}), ...entry.params };
  return html`<div ref=${refEl} class=${cx('screen', className)} style=${style}><${r.C} params=${params} /></div>`;
}

function Stack() {
  const app = useApp(); const { stack, motion } = app;
  const prev = useRef(stack); const [out, setOut] = useState(null); // the screen leaving (push) or being popped
  const [drag, setDrag] = useState(null); const startX = useRef(null);
  const root = useRef(), topRef = useRef(), outRef = useRef();

  // Worked out during render (not only in the effect) so the leaving screen never drops out of the tree and remounts.
  const outFor = old => {
    const oldTop = old[old.length - 1], oldKey = keyOf(oldTop, old.length - 1);
    if (!motion.n || oldKey === keyOf(stack[stack.length - 1], stack.length - 1)) return undefined;
    if (!motion.trans || motion.trans.type === 'instant' || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    return { entry: oldTop, key: oldKey, back: motion.kind === 'pop', trans: motion.trans, n: motion.n };
  };
  const pending = prev.current !== stack ? outFor(prev.current) : undefined;
  useLayoutEffect(() => {
    if (prev.current === stack) return;
    const next = outFor(prev.current); prev.current = stack;
    if (next !== undefined) setOut(next);
  }, [motion.n]);

  // Play the Figma transition: entering + underneath keyframes, exact duration and easing.
  useLayoutEffect(() => {
    if (!out) return;
    const [enterK, underK] = frames(out.trans.type, out.back);
    const opt = { duration: out.trans.dur, easing: out.trans.ease, fill: 'both' };
    const anims = [];
    const a = (el, k) => el && k && anims.push(el.animate(k, opt));
    if (out.back) { a(outRef.current, enterK); a(topRef.current, underK); } else { a(topRef.current, enterK); a(outRef.current, underK); }
    let live = true;
    const done = () => { if (!live) return; live = false; anims.forEach(x => x.cancel()); setOut(null); };
    Promise.all(anims.map(x => x.finished)).catch(() => {}).then(done);
    const t = setTimeout(done, (out.trans.dur || 0) + 300); // a paused timeline (backgrounded tab) must not leave the old screen mounted
    return () => { live = false; clearTimeout(t); anims.forEach(x => x.cancel()); };
  }, [out && out.n]);

  // iOS edge swipe back (system gesture)
  const top = stack[stack.length - 1], under = stack[stack.length - 2];
  const canSwipe = stack.length > 1 && !['ob-ready', 'splash', 'welcome'].includes(top.name);
  const scale = () => root.current.getBoundingClientRect().width / root.current.offsetWidth;
  const onDown = e => { if (canSwipe && e.clientX - root.current.getBoundingClientRect().left < 22) startX.current = e.clientX; };
  const onMove = e => { if (startX.current != null) setDrag(Math.max(0, (e.clientX - startX.current) / scale())); };
  const onUp = () => {
    if (startX.current == null) return; startX.current = null;
    const w = root.current.offsetWidth, d = drag || 0;
    if (d > w * 0.33) {
      topRef.current?.animate([{ transform: `translateX(${d}px)` }, { transform: 'translateX(100%)' }], { duration: 220, easing: 'cubic-bezier(0.32,0.72,0,1)', fill: 'forwards' })
        .finished.then(() => { setDrag(null); app.pop('none'); });
    } else setDrag(null);
  };

  const shown = pending !== undefined ? pending : out;
  const outView = shown && html`<${ScreenView} key=${shown.key} entry=${shown.entry} className="is-under" refEl=${outRef} />`;
  return html`<div class="stack" ref=${root} onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}>
    ${/* one keyed array, so a screen that becomes the outgoing or underlying one keeps its DOM and state instead of remounting */ [
      drag != null && under && !shown && html`<${ScreenView} key=${keyOf(under, stack.length - 2)} entry=${under} className="is-under" style=${{ transform: `translateX(${-28 + (drag / 402) * 28}%)` }} />`,
      shown && !shown.back && outView,
      html`<${ScreenView} key=${keyOf(top, stack.length - 1)} entry=${top} refEl=${topRef} className=${drag != null ? 'dragging edge-shadow' : ''}
        style=${drag != null ? { transform: `translateX(${drag}px)` } : undefined} />`,
      shown && shown.back && outView,
    ].filter(Boolean)}
    <${Toast} />
  </div>`;
}

function Panel() {
  const app = useApp(); const top = app.top;
  const go = (name, params) => (name === 'home' ? app.reset('home') : app.push(name, params));
  const testScan = code => { if (app.top.name !== 'scan') app.push('scan'); setTimeout(() => dispatchEvent(new CustomEvent('payke:scan', { detail: code })), app.top.name === 'scan' ? 0 : 1400); };
  const jumps = [['Onboarding', () => { app.setOnboarded(false); app.reset('splash'); }], ['Home', () => go('home')], ['Results', () => go('results', { q: 'What do travelers pick up here?' })],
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
      <li><span class="tag tag-live">Live</span>Unknown barcodes and product search through the Payke server (Open Food Facts, Open Beauty Facts, UPCitemdb, USDA; more with keys) · run <code>node server/index.mjs</code>. Without it, barcodes go straight to Open Food Facts / Open Beauty Facts</li>
      <li><span class="tag tag-live">Live</span>Voice input and mic-level light bars (Chrome, Safari), Japanese read aloud for staff, share, copy, directions, flash, offline detection</li>
      <li><span class="tag tag-live">Live</span>Payke AI: questions, product answers, compare verdicts and photo recognition by a Claude model through the Payke server (your subscription via <code>claude auth login</code>, or <code>ANTHROPIC_API_KEY</code>). Without it, built-in rule answers, labelled as such</li>
      <li><span class="tag tag-live">Live</span>Saved, Recent, Compare and history persist on this device</li>
      <li><span class="tag tag-data">Real data</span>8 Japanese products, product photos from your Figma file, 6 JANs verified in open databases</li>
      <li><span class="tag tag-sim">Simulated</span>Store stock, store prices and walk times, sign-in, free-text translation</li>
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
