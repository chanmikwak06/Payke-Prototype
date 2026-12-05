// 03 · Scan (Figma 619:22754): S0 permission, S1a opening, S1 barcode, S1b found, S2 quick result, S3 photo,
// S5 not in Payke yet, S6 type the number, S7 camera access off.
import { html, useState, useEffect, useRef, asset, persist, cx, sleep } from '../lib.js';
import { useApp } from '../store.js';
import { Screen, TopBar, Button, Icon, Sheet, Thumb, priceMeta, GlassIcon, AskBar, ListRow, Label } from '../components.js';
import { byJan, byId, PRODUCTS } from '../data/products.js';
import { startCamera, stopStream, scanVideo, scanImage, lookupBarcode, validEan, vibrate } from '../services/device.js';

const corner = (pos, tight) => {
  const base = { position: 'absolute', width: 44, height: 44, borderColor: '#fff', borderStyle: 'solid', transition: 'all .5s var(--overshoot)', pointerEvents: 'none' };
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
    app.push('matches', { photo: URL.createObjectURL(file) });
  };
  const takePhoto = async () => {
    const v = video.current;
    if (!v?.videoWidth) return fileIn.current.click();
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(b => fromImage(b), 'image/jpeg', .85);
  };

  if (!asked) return html`<${Screen} label="Scan with your camera">
    <${TopBar} close />
    <div class="spacer"></div>
    <div class="center-col fade-up" style=${{ gap: 10, padding: '0 32px' }}>
      <div style=${{ position: 'relative', width: 96, height: 96, marginBottom: 40 }}><span style=${{ ...corner('tr'), borderColor: 'var(--ink)', top: 0, right: 0 }}></span><span style=${{ ...corner('bl'), borderColor: 'var(--ink)', bottom: 0, left: 0 }}></span></div>
      <p class="t-body">Scan with your camera</p><p class="t-small">Used only to read barcodes and package photos. Nothing is recorded or kept.</p></div>
    <div class="spacer"></div>
    <div class="footer"><${Button} onClick=${() => { persist.set('camAsked', true); setAsked(true); }}>Allow camera</${Button}>
      <button class="link-btn" onClick=${() => app.pop()}>Not now</button></div></${Screen}>`;

  if (cam === 'denied' || cam === 'none') return html`<${Screen} label="Camera access is off">
    <${TopBar} close />
    <div class="spacer"></div>
    <div class="center-col fade-up" style=${{ gap: 8, padding: '0 32px' }}><${Icon} name="camOff" size=${28} />
      <p class="t-body" style=${{ marginTop: 8 }}>${cam === 'none' ? 'No camera found' : 'Camera access is off'}</p>
      <p class="t-small">${cam === 'none' ? 'This device has no camera Payke can use. Identify the product another way.' : 'Turn it on in Settings, or identify the product another way.'}</p></div>
    <div class="spacer"></div>
    <div class="footer"><${Button} onClick=${() => fileIn.current.click()}>Choose a Photo</${Button}><${Button} onClick=${() => app.push('scan-type')}>Type the number</${Button}>
      ${cam === 'denied' && html`<button class="link-btn" onClick=${() => app.say('Browser settings → Site settings → Camera')}>Open Settings</button>`}</div>
    <input ref=${fileIn} type="file" accept="image/*" hidden onChange=${e => fromImage(e.target.files[0])} /></${Screen}>`;

  const p = found?.product;
  return html`<${Screen} label="Scan">
    <div style=${{ position: 'relative', margin: '0 12px', flex: 'none', height: '62%', borderRadius: 36, overflow: 'hidden', background: '#1a1a1a' }}>
      <video ref=${video} playsinline muted aria-label="Camera" style=${{ width: '100%', height: '100%', objectFit: 'cover', filter: cam === 'live' ? 'none' : 'blur(18px)', transition: 'filter .5s var(--resolve)', transform: 'scale(1.02)' }}></video>
      <button class="press" aria-label="Close scanner" onClick=${() => app.pop()} style=${{ position: 'absolute', top: 14, left: 14, width: 34, height: 34, borderRadius: 17, border: '1.5px solid rgba(255,255,255,.8)', color: '#fff', display: 'grid', placeItems: 'center' }}><${Icon} name="close" size=${16} /></button>
      <span role="status" style=${{ position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', background: 'rgba(30,30,30,.55)', backdropFilter: 'blur(10px)', color: '#fff', borderRadius: 16, padding: found ? '6px 14px' : '7px 14px', fontSize: 13, textAlign: 'center', whiteSpace: 'nowrap' }}>
        ${found ? html`Found it<br /><span style=${{ font: '400 10px var(--mono)', opacity: .8 }}>${found.code}</span>` : mode === 'photo' ? 'Fit the front of the pack' : cam === 'live' ? 'Point at the barcode' : cam === 'sim' ? 'Test scan (no camera)' : 'Opening camera…'}</span>
      <span style=${corner('tr', !!found)}></span><span style=${corner('bl', !!found)}></span>
      ${mode === 'photo' ? html`<button class="press" aria-label="Choose a photo" onClick=${() => fileIn.current.click()} style=${{ position: 'absolute', right: 14, bottom: 14, width: 34, height: 34, borderRadius: 17, border: '1.5px solid rgba(255,255,255,.8)', color: '#fff', display: 'grid', placeItems: 'center' }}><${Icon} name="image" size=${16} /></button>`
        : html`<button class="press" aria-label="Flash" aria-pressed=${torch} onClick=${toggleTorch} style=${{ position: 'absolute', right: 14, bottom: 14, width: 34, height: 34, borderRadius: 17, border: '1.5px solid rgba(255,255,255,.8)', color: torch ? '#000' : '#fff', background: torch ? '#fff' : 'transparent', display: 'grid', placeItems: 'center' }}><${Icon} name="flash" size=${16} /></button>`}
    </div>
    <div style=${{ padding: '20px 24px 0', display: 'grid', gap: 16 }}>
      <div class="glass" role="tablist" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderRadius: 24, padding: 4, height: 48 }}>
        ${['barcode', 'photo'].map(m => html`<button key=${m} role="tab" aria-selected=${mode === m} onClick=${() => setMode(m)} class="press"
          style=${{ borderRadius: 20, fontSize: 15, fontWeight: 500, background: mode === m ? '#fff' : 'transparent', boxShadow: mode === m ? '0 1px 4px rgba(0,0,0,.08)' : 'none', transition: 'background .3s' }}>${m === 'barcode' ? 'Barcode' : 'Photo'}</button>`)}</div>
      ${mode === 'barcode' ? html`<button class="link-btn" onClick=${() => app.push('scan-type')}>Type the barcode number</button>` : html`<${Button} onClick=${takePhoto}>Take photo</${Button}>`}
    </div>
    <input ref=${fileIn} type="file" accept="image/*" capture="environment" hidden onChange=${e => fromImage(e.target.files[0])} />
    ${p && html`<${Sheet} label=${p.name} onClose=${() => setFound(null)}>
      <div style=${{ display: 'flex', gap: 14, alignItems: 'center' }}><${Thumb} p=${p} size=${64} />
        <div><p class="t-body" style=${{ fontSize: 17 }}>${p.name}</p><p class="t-small" style=${{ fontSize: 12 }}>${p.nameJa}</p><p class="t-mono" style=${{ fontSize: 11 }}>${priceMeta(p)}</p></div></div>
      <p class="t-small" style=${{ margin: '14px 0 10px' }}>${p.summary}</p>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>${p.tags.map(t => html`<span key=${t} class="chip">${t}</span>`)}</div>
      <div class="stack-v" style=${{ marginTop: 16 }}>
        <${Button} onClick=${() => app.push('product', { id: p.id })}>View details</${Button}>
        <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <${Button} onClick=${() => { app.addToCompare(p.id); app.push('compare'); }}>Compare</${Button}>
          <${Button} onClick=${() => app.toggleSave(p.id)}>${app.isSaved(p.id) ? 'Saved' : 'Save'}</${Button}></div></div>
      <p class="sources" style=${{ marginTop: 10, textAlign: 'center' }}>Barcode verified · ${p.janVerified === 'OBF' ? 'Open Beauty Facts' : 'Open Food Facts'}</p>
    </${Sheet}>`}
  </${Screen}>`;
}

// S6 · Type the barcode number
export function ScanType() {
  const app = useApp(); const open = useOpenProduct();
  const [code, setCode] = useState('');
  const add = d => setCode(c => (c + d).slice(0, 13));
  useEffect(() => {
    const k = e => { if (/^\d$/.test(e.key)) add(e.key); else if (e.key === 'Backspace') setCode(c => c.slice(0, -1)); else if (e.key === 'Enter') look(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const look = () => {
    if (!(code.length === 8 || code.length === 13)) return app.say('Barcodes are 8 or 13 digits');
    if (!validEan(code)) return app.say('That number doesn’t check out · try again');
    const p = byJan(code);
    if (p) open(p.id, 'Typed · barcode'); else app.push('scan-unknown', { code });
  };
  return html`<${Screen} label="Type the barcode number">
    <${TopBar} />
    <div class="body no-pad-b">
      <h1 class="t-title" style=${{ marginTop: 8 }}>Type the barcode number</h1>
      <p class="t-label" style=${{ marginTop: 6 }}>8 or 13 digits, printed under the bars</p>
      <div class="glass" style=${{ marginTop: 18, height: 52, borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px' }}>
        <span style=${{ font: '400 16px/1 var(--mono)', letterSpacing: '.04em' }}>${code}<span style=${{ animation: 'blink 1s steps(2) infinite' }}>|</span></span>
        <span class="t-mono" style=${{ fontSize: 11 }}>${code.length}/13</span></div>
      <div style=${{ marginTop: 14 }}><${Button} sm disabled=${!(code.length === 8 || code.length === 13)} onClick=${look}>Look up</${Button}></div>
      <p class="t-small t-muted" style=${{ marginTop: 18, fontSize: 12 }}>Try 4550516474568 (Senka Perfect Whip) or 45019517 (Pocari Sweat).</p>
    </div>
    <div style=${{ background: '#d4d6dc', padding: '8px 6px calc(var(--safe-bottom) + 6px)', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
      ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? html`<span key="sp"></span>` : html`<button key=${k} class="press" aria-label=${k === 'del' ? 'Delete' : k}
        onClick=${() => (k === 'del' ? setCode(c => c.slice(0, -1)) : add(k))} style=${{ height: 46, borderRadius: 8, background: k === 'del' ? 'transparent' : '#fff', boxShadow: k === 'del' ? 'none' : '0 1px 0 rgba(0,0,0,.28)', font: '400 22px/1 var(--sys)', display: 'grid', placeItems: 'center' }}>
        ${k === 'del' ? html`<${Icon} name="chevL" size=${20} />` : k}</button>`)}</div>
  </${Screen}>`;
}

// S5 · This barcode isn’t in Payke yet — with a live lookup in the open product databases.
export function ScanUnknown({ params }) {
  const app = useApp(); const [hit, setHit] = useState(undefined);
  useEffect(() => { let on = true; if (app.online) lookupBarcode(params.code).then(r => on && setHit(r)); else setHit(null); return () => { on = false; }; }, [params.code]);
  return html`<${Screen} label="Barcode not in Payke">
    <${TopBar} close />
    <div class="body">
      <p class="t-label" style=${{ marginTop: 8 }}>Barcode ${params.code}</p>
      <h1 class="t-title" style=${{ margin: '6px 0 8px' }}>This barcode isn’t in Payke yet</h1>
      <p class="t-small">The front of the pack usually tells us more than the number. Try one of these:</p>
      ${hit === undefined && html`<p class="t-mono" style=${{ marginTop: 14, fontSize: 11 }}>Checking open product databases…</p>`}
      ${hit && html`<div class="glass fade-up" style=${{ marginTop: 16, borderRadius: 18, padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
        ${hit.image && html`<${Thumb} p=${{ image: hit.image }} size=${48} />`}<div style=${{ minWidth: 0 }}><p class="t-body" style=${{ fontSize: 15 }}>${hit.name || 'Unnamed product'}</p>
        <p class="t-small" style=${{ fontSize: 12 }}>${[hit.brand, hit.size].filter(Boolean).join(' · ')}</p><p class="sources">Found in ${hit.source} · not checked by Payke</p></div></div>`}
      <div style=${{ marginTop: 16 }}>
        <${ListRow} icon="camera" label="Take a photo of the front" onClick=${() => app.push('scan', { mode: 'photo' })} />
        <${ListRow} icon="search" label="Search by name" onClick=${() => (hit?.name ? app.push('results', { q: hit.name }) : app.reset('home'))} />
        <${ListRow} icon="pencil" label="Type the number again" onClick=${() => app.push('scan-type')} /></div>
    </div>
    <${AskBar} />
  </${Screen}>`;
}

// After a photo with no barcode: Payke offers possible matches to pick from (Scenario A). SIMULATED ranking.
export function Matches({ params }) {
  const app = useApp(); const open = useOpenProduct();
  const ranked = [...PRODUCTS].sort((a, b) => (app.profile.interests.indexOf(a.category) + 10) % 10 - (app.profile.interests.indexOf(b.category) + 10) % 10).slice(0, 4);
  return html`<${Screen} label="Possible matches">
    <${TopBar} />
    <div class="body">
      <div style=${{ display: 'flex', gap: 14, alignItems: 'center', margin: '8px 0 16px' }}>
        ${params.photo && html`<img src=${params.photo} alt="Your photo" style=${{ width: 64, height: 64, objectFit: 'cover', borderRadius: 14 }} />`}
        <div><h1 class="t-title">Which one is it?</h1><p class="t-small">No barcode in the photo. Pick the product that matches.</p></div></div>
      <${Label}>Possible matches</${Label}>
      <div class="stagger">${ranked.map(p => html`<button key=${p.id} class="prow press" onClick=${() => open(p.id, 'Scanned · photo')}>
        <${Thumb} p=${p} /><span class="txt"><span class="name">${p.name}</span><span class="t-small">${p.sub}</span><span class="t-mono" style=${{ fontSize: 12 }}>${priceMeta(p)}</span></span></button>`)}</div>
      <div style=${{ marginTop: 16 }}><${Button} onClick=${() => app.push('scan-type')}>None of these · type the number</${Button}></div>
    </div></${Screen}>`;
}
