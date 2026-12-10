// 03 · Scan (Figma 619:22754): S0 permission, S1a opening, S1 barcode, S1b found, S2 quick result, S3 photo,
// S5 not in Payke yet, S6 type the number, S7 camera access off.
import { html, useState, useEffect, useRef, asset, persist, cx, sleep } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, Sheet, Thumb, priceMeta, GlassIcon, AskBar, ListRow, Label } from '../components.js';
import { byJan, byId } from '../data/products.js';
import { photoData } from '../services/ai.js';
import { startCamera, stopStream, scanVideo, scanImage, lookupBarcode, validEan, vibrate } from '../services/device.js';
import { lookupProduct, toLocal } from '../services/catalog.js';

const corner = (pos, tight) => { // S0 permission art only
  const base = { position: 'absolute', width: 44, height: 44, borderColor: '#fff', borderStyle: 'solid', transition: 'all .3s cubic-bezier(0.34,1.4,0.64,1)', pointerEvents: 'none' };
  const inset = tight ? '30%' : '16px';
  return pos === 'tr' ? { ...base, top: tight ? '36%' : 16, right: inset, borderWidth: '5px 5px 0 0', borderTopRightRadius: 14 }
    : { ...base, bottom: tight ? '36%' : 16, left: inset, borderWidth: '0 0 5px 5px', borderBottomLeftRadius: 14 };
};

// Shared opener for a recognized product (barcode, typed number, photo).
export function useOpenProduct() {
  const app = useApp();
  return (id, how) => { app.addRecent(id, how); app.push('product', { id }); };
}

export function Scan({ params }) {
  const app = useApp();
  const [asked, setAsked] = useState(() => persist.get('camAsked', false));
  const [mode, setMode] = useState(params.mode || 'barcode');
  const [cam, setCam] = useState('idle'); // idle · opening · live · denied · none
  const [found, setFound] = useState(null); // { code, product }
  const [torch, setTorch] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => { if (!found) return setSheetOpen(false); const t = setTimeout(() => setSheetOpen(true), 500); return () => clearTimeout(t); }, [found]);
  const video = useRef(); const stream = useRef(); const scanner = useRef(); const fileIn = useRef();
  const foundRef = useRef(null); foundRef.current = found;

  const handleCode = async (code, how = 'Scanned · barcode') => {
    if (foundRef.current) return;
    vibrate(30);
    const p = byJan(code);
    if (!p) { scanner.current?.stop(); app.push('scan-unknown', { code }); return; }
    setFound({ code, product: p, how });
    app.addRecent(p.id, how);
  };

  useEffect(() => {
    if (!asked) return;
    let alive = true;
    (async () => {
      setCam('opening');
      try {
        stream.current = await startCamera(video.current);
        if (!alive) return stopStream(stream.current);
        await sleep(500); setCam('live');
        scanner.current = await scanVideo(video.current, c => handleCode(c));
      } catch (e) { if (alive) setCam(foundRef.current ? 'sim' : e?.name === 'NotAllowedError' ? 'denied' : 'none'); }
    })();
    return () => { alive = false; scanner.current?.stop(); stopStream(stream.current); };
  }, [asked]);
  useEffect(() => { // test codes from the side panel (desktop without a camera)
    const onTest = e => { persist.set('camAsked', true); setAsked(true); setCam(c => (c === 'none' || c === 'denied' ? 'sim' : c)); handleCode(e.detail, 'Scanned · barcode'); };
    addEventListener('payke:scan', onTest); return () => removeEventListener('payke:scan', onTest);
  }, []);

  const toggleTorch = async () => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track?.getCapabilities?.().torch) return app.say('Flash isn’t available on this device');
    await track.applyConstraints({ advanced: [{ torch: !torch }] }); setTorch(t => !t);
  };
  const fromImage = async file => {
    if (!file) return;
    const code = await scanImage(file);
    if (code) return handleCode(code, 'Scanned · photo');
    // No barcode in the picture: Payke AI reads the pack (Results shows "Looking at your photo" meanwhile).
    try { app.push('results', { q: 'What is this?', image: await photoData(file) }); } catch { app.say('Couldn’t read that image · try another'); }
  };
  const takePhoto = async () => {
    const v = video.current;
    if (!v?.videoWidth) return fileIn.current.click();
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(b => fromImage(b), 'image/jpeg', .85);
  };

  // S0 (619:22842): art 108 at y 252, title y 560, Allow camera y 696, Not now 28 below.
  if (!asked) return html`<${Screen} label="Scan with your camera">
    <${TopBar} close />
    <div style=${{ flex: 138 }}></div>
    <div class="fade-up" style=${{ position: 'relative', width: 108, height: 108, alignSelf: 'center', flex: 'none' }} aria-hidden="true">
      <img src=${asset('scan/permission-ink.svg')} alt="" style=${{ position: 'absolute', inset: 0 }} />
      <img src=${asset('scan/permission-glass.svg')} alt="" style=${{ position: 'absolute', left: -7, top: -9, width: 128, height: 128 }} /></div>
    <div style=${{ flex: 200 }}></div>
    <div style=${{ padding: '0 24px', display: 'grid', gap: 8, flex: 'none' }}><p class="t-title">Scan with your camera</p>
      <p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>Used only to read barcodes and package photos. Nothing is recorded or kept.</p></div>
    <div style=${{ padding: '58px 24px calc(var(--safe-bottom) + 38px)', flex: 'none' }}><${Button} onClick=${() => { persist.set('camAsked', true); setAsked(true); }}>Allow camera</${Button}>
      <button class="press" style=${{ display: 'block', margin: '28px auto 0', font: '500 16px/22px var(--sans)', color: 'var(--ink)' }} onClick=${() => app.pop()}>Not now</button></div></${Screen}>`;

  // S7 (619:22811): 32 icon, title 20 below, body; footer pt16 · two buttons · Open Settings link 44.
  if (cam === 'denied' || cam === 'none') return html`<${Screen} label="Camera access is off">
    <${TopBar} close />
    <div class="spacer"></div>
    <div class="center-col fade-up" style=${{ padding: '0 24px', textAlign: 'center' }}><${Icon} name="camOff" size=${32} />
      <p class="t-title" style=${{ marginTop: 20 }}>${cam === 'none' ? 'No camera found' : 'Camera access is off'}</p>
      <p style=${{ margin: '6px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${cam === 'none' ? 'This device has no camera Payke can use. Identify the product another way.' : 'Turn it on in Settings, or identify the product another way.'}</p></div>
    <div class="spacer"></div>
    <div style=${{ padding: '16px 24px calc(var(--safe-bottom) + 8px)', display: 'grid', gap: 12, flex: 'none' }}><${Button} onClick=${() => fileIn.current.click()}>Choose a Photo</${Button}><${Button} onClick=${() => app.push('scan-type')}>Type the number</${Button}>
      ${cam === 'denied' && html`<button class="press" style=${{ height: 44, justifySelf: 'center', font: '500 15px/20px var(--sans)', color: 'var(--graphite)' }} onClick=${() => app.say('Browser settings → Site settings → Camera')}>Open Settings</button>`}</div>
    <input ref=${fileIn} type="file" accept="image/*" hidden onChange=${e => fromImage(e.target.files[0])} /></${Screen}>`;

  const p = found?.product;
  // S1/S2 layout (619:22908 / 619:23092): camera card 354 × 610 r32 at (24, 70); controls 44 hit / 36 glass, inset 10.
  return html`<${Screen} label="Scan">
    <div style=${{ position: 'relative', margin: '8px 24px 0', flex: 1, minHeight: 0, borderRadius: 32, overflow: 'hidden', background: '#141414' }}>
      <video ref=${video} playsinline muted aria-label="Camera" style=${{ width: '100%', height: '100%', objectFit: 'cover', filter: cam === 'live' ? 'none' : 'blur(18px)', transition: 'filter .5s var(--resolve)', transform: 'scale(1.02)' }}></video>
      <button class="cam-btn press" aria-label="Close scanner" onClick=${() => app.pop()} style=${{ left: 10, top: 10 }}><span><${Icon} name="close" size=${20} /></span></button>
      <span role="status" class="cam-hint">${found ? html`Found it<span class="code">${found.code}</span>` : mode === 'photo' ? 'Fit the front of the pack' : cam === 'live' ? 'Point at the barcode' : cam === 'sim' ? 'Test scan (no camera)' : 'Opening camera…'}</span>
      <span class=${cx('cam-corner tr', found && 'found')}><img src=${asset('scan/corner-tr.svg')} alt="" /></span>
      <span class=${cx('cam-corner bl', found && 'found')}><img src=${asset('scan/corner-bl.svg')} alt="" /></span>
      ${mode === 'photo' ? html`<button class="cam-btn press" aria-label="Choose a photo" onClick=${() => fileIn.current.click()} style=${{ right: 10, bottom: 10 }}><span><${Icon} name="image" size=${20} /></span></button>`
        : html`<button class="cam-btn press" aria-label="Flash" aria-pressed=${torch} onClick=${toggleTorch} style=${{ right: 10, bottom: 10 }}><span style=${torch ? { background: '#fff', color: '#000' } : null}><${Icon} name="flash" size=${20} /></span></button>`}
    </div>
    <div style=${{ padding: '16px 24px calc(var(--safe-bottom) + 38px)', flex: 'none' }}>
      <div class="glass" role="tablist" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, borderRadius: 28, padding: 4, height: 56 }}>
        ${['barcode', 'photo'].map(m => html`<button key=${m} role="tab" aria-selected=${mode === m} onClick=${() => setMode(m)} class="press"
          style=${{ borderRadius: 24, textAlign: 'center', font: '500 16px/22px var(--sans)', color: mode === m ? 'var(--ink)' : 'var(--graphite)', background: mode === m ? '#fff' : 'transparent', boxShadow: mode === m ? '0 2px 8px rgba(0,0,0,.08)' : 'none', transition: 'background .3s, box-shadow .3s' }}>${m === 'barcode' ? 'Barcode' : 'Photo'}</button>`)}</div>
      <div style=${{ height: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        ${mode === 'barcode' ? html`<button class="press" style=${{ font: '500 16px/22px var(--sans)', color: 'var(--ink)' }} onClick=${() => app.push('scan-type')}>Type the barcode number</button>`
          : html`<div style=${{ width: '100%', alignSelf: 'flex-start', marginTop: 16 }}><${Button} onClick=${takePhoto}>Take photo</${Button}></div>`}</div>
    </div>
    <input ref=${fileIn} type="file" accept="image/*" capture="environment" hidden onChange=${e => fromImage(e.target.files[0])} />
    ${p && sheetOpen && html`<${Sheet} float label=${p.name} onClose=${() => setFound(null)}>
      <div style=${{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <span class="thumb" style=${{ width: 96, height: 96, borderRadius: 20 }}><img src=${asset(p.image)} alt="" style=${{ width: 80, height: 80 }} /></span>
        <div style=${{ paddingTop: 6, minWidth: 0 }}><p class="t-title">${p.name}</p>
          <p lang="ja" style=${{ margin: '4px 0 0', font: '400 13px/18px "Noto Sans JP", var(--sans)', color: '#6b6b6b' }}>${p.nameJa}</p>
          <p class="t-mono" style=${{ marginTop: 8, color: '#6b6b6b' }}>${priceMeta(p)}</p></div></div>
      <p style=${{ margin: '20px 0 0', font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${p.summary}</p>
      <div style=${{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>${p.tags.map(t => html`<span key=${t} class="chip">${t}</span>`)}</div>
      <div style=${{ marginTop: 20, display: 'grid', gap: 12 }}>
        <${Button} onClick=${() => app.push('product', { id: p.id })}>View details</${Button}>
        <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <${Button} onClick=${() => { app.addToCompare(p.id); app.push('compare'); }}>Compare</${Button}>
          <${Button} onClick=${() => app.toggleSave(p.id)}>${app.isSaved(p.id) ? 'Saved' : 'Save'}</${Button}></div></div>
    </${Sheet}>`}
  </${Screen}>`;
}

// S6 · Type the barcode number
const okLen = c => [8, 12, 13].includes(c.length); // EAN-8, UPC-A (US), EAN-13 / JAN
export function ScanType() {
  const app = useApp(); const open = useOpenProduct();
  const [code, setCode] = useState('');
  const add = d => setCode(c => (c + d).slice(0, 13));
  useEffect(() => {
    const k = e => { if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') setCode(c => c.slice(0, -1)); else if (e.key === 'Enter') look(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const look = () => {
    if (!okLen(code)) return app.say('Barcodes are 8, 12 or 13 digits');
    if (!validEan(code)) return app.say('That number doesn’t check out · try again');
    const p = byJan(code);
    if (p) open(p.id, 'Typed · barcode'); else app.push('scan-unknown', { code });
  };
  return html`<${Screen} label="Type the barcode number">
    <${TopBar} />
    <div class="body no-pad-b">
      <h1 class="t-title" style=${{ marginTop: 12 }}>Type the barcode number</h1>
      <p class="sources" style=${{ marginTop: 6 }}>8, 12 or 13 digits, printed under the bars</p>
      <div class="glass" style=${{ marginTop: 16, height: 56, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px 0 20px' }}>
        <span style=${{ font: '400 15px/20px var(--mono)', display: 'flex', alignItems: 'center' }}>${code}<i style=${{ width: 2, height: 22, marginLeft: 7, background: 'var(--ink)', animation: 'blink 1s steps(2) infinite' }}></i></span>
        <span class="sources">${code.length}</span></div>
      <div style=${{ marginTop: 16 }}><button class="btn glass press" style=${{ width: 'auto' }} disabled=${!okLen(code)} onClick=${look}>Look up</button></div>
    </div>
    <div style=${{ background: '#d4d4d4', padding: '6px 6px calc(var(--safe-bottom) + 41px)', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, flex: 'none' }}>  ${/* S6 keypad: keys 126 × 48 r8, gap 6, 20/26 Inter Medium */''}
      ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? html`<span key="sp"></span>` : html`<button key=${k} class="press" aria-label=${k === 'del' ? 'Delete' : k}
        onClick=${() => (k === 'del' ? setCode(c => c.slice(0, -1)) : add(k))} style=${{ height: 48, borderRadius: 8, background: k === 'del' ? 'transparent' : '#fff', font: '500 20px/26px var(--sans)', color: 'var(--ink)', display: 'grid', placeItems: 'center' }}>
        ${k === 'del' ? html`<img src=${asset('icons/key-delete.svg')} alt="" style=${{ width: 41, height: 39 }} />` : k}</button>`)}</div>
  </${Screen}>`;
}

// S5 · This barcode isn’t in Payke yet — with a live lookup in the open product databases.
export function ScanUnknown({ params }) {
  const app = useApp(); const [hit, setHit] = useState(undefined); const [live, setLive] = useState(null);
  useEffect(() => { // Payke server first (merged sources); without it, the open databases straight from the browser.
    let on = true;
    if (!app.online) { setHit(null); return; }
    lookupProduct(params.code).then(async m => {
      if (!on) return;
      if (m) { const p = toLocal(m); setLive(p); setHit({ name: p.name, brand: p.brand, size: p.size, image: p.image, source: m.sources.map(s => s.name).join(' · ') }); return; }
      const r = m === undefined ? await lookupBarcode(params.code) : null;
      if (on) setHit(r);
    });
    return () => { on = false; };
  }, [params.code]);
  return html`<${Screen} label="Barcode not in Payke">
    <${TopBar} close />
    <div class="body">
      <p class="sources" style=${{ marginTop: 12 }}>Barcode ${params.code}</p>
      <h1 class="t-title" style=${{ margin: '6px 0 10px' }}>This barcode isn’t in Payke yet</h1>
      <p style=${{ margin: 0, font: '400 14px/22px var(--sans)', color: 'var(--graphite)' }}>${hit ? 'But the open product databases know it. Their details aren’t checked by Payke yet.' : 'The front of the pack usually tells us more than the number. Try one of these:'}</p>
      ${hit === undefined && html`<p class="t-mono" style=${{ marginTop: 14, fontSize: 11 }}>Checking open product databases…</p>`}
      ${hit === null && app.online && html`<p class="t-mono" style=${{ marginTop: 14, fontSize: 11 }}>Not in the open product databases either.</p>`}
      ${hit && html`<div class="glass fade-up" style=${{ marginTop: 16, borderRadius: 18, padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
        ${hit.image && html`<${Thumb} p=${{ image: hit.image }} size=${48} />`}<div style=${{ minWidth: 0 }}><p class="t-body" style=${{ fontSize: 15 }}>${hit.name || 'Unnamed product'}</p>
        <p class="t-small" style=${{ fontSize: 12 }}>${[hit.brand, hit.size].filter(Boolean).join(' · ')}</p><p class="sources">Found in ${hit.source} · not checked by Payke</p></div></div>
        ${live && html`<div style=${{ marginTop: 12 }}><${Button} onClick=${() => { app.addRecent(live.id, 'Scanned · open databases'); app.push('product', { id: live.id }); }}>Open what we found</${Button}></div>`}`}
      <div style=${{ marginTop: 20 }}>
        <${ListRow} icon="camera" label="Take a photo of the front" onClick=${() => app.push('scan', { mode: 'photo' })} />
        <${ListRow} icon="search" label="Search by name" onClick=${() => (hit?.name ? app.push('results', { q: hit.name }) : app.reset('home'))} />
        <${ListRow} icon="pencil" label="Type the number again" onClick=${() => app.push('scan-type')} /></div>
    </div>
    <${AskBar} />
  </${Screen}>`;
}
