// Splash · launch (→ S0a Discover → O0 Welcome), Figma 619:26706, and
// S0a Opening · Discover (A5 on v.2 Welcome), Figma 619:26828 → O0 Welcome, Figma 619:25102.
// Layout and motion are copied from Figma (get_design_context + get_motion_context). Do not tweak values here;
// change them in Figma and re-export.
import { html, useEffect, useLayoutEffect, useRef, asset, reducedMotion } from '../lib.js';
import { animate } from 'motion';
import { useApp, EMPTY_PROFILE } from '../store.js';
import { Screen, Button } from '../components.js';

/* ---------- Splash: the "Splash video · v4" fill, full bleed under the status bar ---------- */
// Figma connection: Splash (frame) · AFTER_TIMEOUT 2 s → S0a Opening · Discover · instant
// The v4 video (Splash Screen_v.4.mp4, 24 fps) plays as plain white in Chrome and Safari's <video>, so its frames
// 0–30 are played on a canvas instead; frames 30–119 are identical. Its last frame matches S0a's first frame.
// The video's mark (131 × 134, centre 201, 437) is drawn at the Home mark's size and place (H1 ink 108 × 111, centre 201.4, 408.5),
// so the splash lands exactly on Home. Canvas units are 3 per pt. It is drawn at the design size from the top-left, shifted by the
// phone's real status-bar height, the same way the Welcome layout is, so the mark sits where the opening's glyphs start.
// Measured: the video's last-frame ink lands 1.5 pt right and 2.55 pt low of the opening's start glyphs, so it is shifted by that.
const FIT_S = 0.825;
const FIT = [FIT_S, 0, 0, FIT_S, (201.35 + 0.333) * 3 - FIT_S * 604.0, 408.5 * 3 - FIT_S * 1310.6];
const SPLASH = Array.from({ length: 31 }, (_, i) => asset(`splash/frames/f${String(i).padStart(2, '0')}.webp`));
const preloadOpening = () => Promise.all([
  ...['opening/payke-logo-horizontal.svg', ...PIECES.map(p => p[1])].map(src => Object.assign(new Image(), { src: asset(src) }).decode().catch(() => null)),
  ...[['Noto Sans JP', '発見'], ['Noto Sans KR', '발견'], ['Noto Sans TC', '發現'], ['Inter', 'Discover']].map(([f, t]) => document.fonts?.load(`500 72px "${f}"`, t).catch(() => null)),
]);
export function Splash() {
  const app = useApp(); const cv = useRef();
  useEffect(() => {
    let raf, t, dead = false;
    const imgs = SPLASH.map(src => Object.assign(new Image(), { src }));
    Promise.all(imgs.map(i => i.decode())).catch(() => null).then(ok => {
      if (dead) return;
      if (ok) {
        const x = cv.current.getContext('2d'); let t0, last = -1;
        const draw = now => {
          t0 ??= now;
          const f = reducedMotion() ? 30 : Math.min(30, Math.floor((now - t0) * 24 / 1000));
          if (f !== last) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, 1208, 2622); x.setTransform(...FIT); x.drawImage(imgs[f], 0, 0); last = f; }
          if (f < 30) raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
      }
      // Hand over once the video has played (1.25 s), held still for 10 frames, and the opening's images and fonts are ready, so its first frame
      // lands on the splash's last one with nothing popping in; never wait past 3 s.
      const ready = app.onboarded ? null : Promise.race([preloadOpening(), new Promise(r => setTimeout(r, 3000))]);
      t = setTimeout(() => Promise.resolve(ready).then(() => !dead && (app.onboarded ? app.reset('home') : app.replace('welcome', { opening: true }, 'none'))), (30 + 10) * 1000 / 24);  // video's 30 frames, then a 10-frame still
    });
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);
  return html`<${Screen} label="Payke">
    <canvas ref=${cv} width="1208" height="2622" role="img" aria-label="Payke"
      style=${{ position: 'absolute', left: -1.83, top: 'calc(var(--safe-top) - 64.55px)', width: 402.67, height: 874, background: '#fff' }}></canvas>
  </${Screen}>`;
}

/* ---------- S0a Opening · Discover: one 2.98 s timeline (Figma timelineCohort, loopMode loop in the editor) ---------- */
const T = 2.98;
const EXPO = [0.16, 1, 0.3, 1];   // Figma easing (Resolve)
const IOS = [0.32, 0.72, 0, 1];   // Figma easing (iOS)
const fade = (t0, t1) => ['opacity', [0, 0, 1, 1], [0, t0, t1, 1], ['linear', 'easeOut', 'linear']];
const rise = (dist, t0, t1) => ['y', [dist, dist, 0, 0], [0, t0, t1, 1], ['linear', EXPO, 'linear']];
const drop = (o0, o1, y1, y2, y3) => [fade(o0, o1), ['y', [-480, -480, 0, -12, 0, 0], [0, o0, y1, y2, y3, 1], ['linear', 'easeIn', 'easeOut', 'easeIn', 'linear']]];
const word = (a, b, c, d) => [['y', [120, 120, 0, 0, -120, -120], [0, a, b, c, d, 1], ['linear', EXPO, 'linear', 'easeIn', 'linear']]];
const GT = [0, 0.0322, 0.1477, 0.4349, 0.5369, 0.5503, 0.698, 1];
const GE = ['linear', [0.4, 0, 0.2, 1], 'linear', EXPO, 'linear', IOS, 'linear'];  // first move eases out of the still splash mark instead of jumping off it
// Start state = the splash's last frame, which is drawn at the Home mark's size (×0.825), so the glyphs open from there.
const GS = [0.602, 0.602, 0.73, 0.73, 0.66, 0.66, 1, 1];
// The collage is drawn at K of its Figma size (its mark ~144 pt, between the survey mark's 108 and Figma's 179). The glyphs keep their
// on-screen path from the splash mark (same place and size at every keyframe) and only the landing pose is the smaller one.
const K = 0.8, C = [179.481 / 2, 183 / 2];
const inCollage = (g, xs, ys) => {
  const at = (i, d, a) => (i >= 6 ? d : (g[a] - C[a]) * (1 / K - 1) + d / K);  // keyframes 6–7 are the landing pose
  return [['scale', GS.map((v, i) => (i >= 6 ? v : v / K)), GT, GE], ['x', xs.map((d, i) => at(i, d, 0)), GT, GE], ['y', ys.map((d, i) => at(i, d, 1)), GT, GE]];
};

const TRACKS = {
  logo: [['opacity', [0, 0, 1, 1], [0, 0.6497, 0.755, 1], ['linear', 'easeOut', 'linear']]],
  headline: [fade(0.6846, 0.8154), rise(8, 0.6846, 0.8658)],  // a soft fade, not letter by letter
  subline: [fade(0.7517, 0.8809), rise(6, 0.7517, 0.9362)],
  matcha: drop(0.596, 0.6094, 0.7114, 0.7517, 0.7919),
  glyphR: inCollage([129.97, 74.42], [-15.9, -15.9, 80.09, 80.09, 105.51, 105.51, 0, 0], [-52.8, -52.8, 7.11, 7.11, 8.31, 8.31, 0, 0]),
  glyphL: inCollage([49.12, 108.58], [16.0, 16.0, -80.09, -80.09, -105.51, -105.51, 0, 0], [-66.2, -66.2, -2.11, -2.11, -3.31, -3.31, 0, 0]),
  sl1200: drop(0.6336, 0.647, 0.7584, 0.7987, 0.8389),
  rabbit: drop(0.5772, 0.5906, 0.6899, 0.7282, 0.7685),
  melano: drop(0.6711, 0.6846, 0.8054, 0.8456, 0.8859),
  fino: drop(0.6148, 0.6282, 0.7349, 0.7752, 0.8154),
  banana: drop(0.6523, 0.6658, 0.7819, 0.8221, 0.8624),
  start: [fade(0.7785, 0.9077), ['y', [12, 12, 0, 0], [0, 0.7785, 0.9631, 1], ['linear', EXPO, 'linear']]],
  scan: [fade(0.8054, 0.9346), ['y', [12, 12, 0, 0], [0, 0.8054, 0.9899, 1], ['linear', EXPO, 'linear']]],
  link: [fade(0.8322, 0.9379), ['y', [8, 8, 0, 0], [0, 0.8322, 0.9832, 1], ['linear', EXPO, 'linear']]],
  w1: word(0.0322, 0.1342, 0.1664, 0.247),
  w2: word(0.1664, 0.2685, 0.3007, 0.3812),
  w3: word(0.3007, 0.4027, 0.4349, 0.5154),
  w4: [['opacity', [1, 1, 0, 0], [0, 0.5503, 0.604, 1], ['linear', 'easeIn', 'linear']], ['scale', [0.72, 0.72, 0.5, 0.5], [0, 0.5503, 0.6174, 1], ['linear', 'easeIn', 'linear']],
    ['y', [120, 120, 0, 0], [0, 0.4349, 0.5369, 1], ['linear', EXPO, 'linear']]],
};
// Headline text animation (Figma: per character, left → right, 18 px up + fade, stagger 24.66 ms, 82.19 ms each, Resolve easing)

// Collage inside "Payke logo" (179.48 × 183), positions from Figma
const PIECES = [
  ['matcha', 'opening/matcha.png', { left: '15.6%', right: '45.37%', top: 17, aspectRatio: '1' }, 'cover'],
  ['glyphR', 'opening/glyph-right.svg', { top: 0, right: '0.22%', bottom: '18.67%', left: '45.04%' }],
  ['glyphL', 'opening/glyph-left.svg', { top: '18.67%', right: '45.26%', bottom: 0, left: 0 }],
  ['sl1200', 'opening/s-l1200.png', { left: '69.65%', right: '9.45%', top: 74, aspectRatio: '80 / 148' }, 'crop', { height: '100%', left: '-43.75%', width: '185%', top: 0 }],
  ['rabbit', 'opening/white-rabbit.png', { left: '56.6%', right: '17.06%', top: -12, aspectRatio: '91.596 / 123.18', mixBlendMode: 'multiply' }, 'contain'],
  ['melano', 'opening/melano-cc-cream.png', { left: '-2.79%', right: '80.81%', top: 44, aspectRatio: '2306 / 4096' }, 'cover'],
  ['fino', 'opening/fino.png', { left: '20.62%', right: '55.52%', top: 121, aspectRatio: '83 / 86' }, 'crop', { height: '157.85%', left: '-33.73%', top: '-58.14%', width: '163.56%' }],
  ['banana', 'opening/banana-milk.png', { left: '78.56%', right: '0.54%', top: 31, aspectRatio: '80 / 148', mixBlendMode: 'multiply' }, 'contain'],
];

const HEADLINE = ['Explore more.', 'Guess less.'];

export function Welcome({ params }) {
  const app = useApp(); const root = useRef();
  // Layout effect + pinned start pose: the finished layout never flashes for a frame on arrival (it read as a ghost logo).
  useLayoutEffect(() => {
    if (!params.opening || reducedMotion()) return;
    const q = k => root.current.querySelector(`[data-k="${k}"]`);
    const runs = [];
    for (const [k, tracks] of Object.entries(TRACKS)) {
      const el = q(k); if (!el) continue;
      // motion applies its first keyframe a frame late, so pin the start pose now, before the first paint
      const v0 = Object.fromEntries(tracks.map(([prop, values]) => [prop, values[0]]));
      if ('opacity' in v0) el.style.opacity = v0.opacity;
      el.style.transform = `translate(${v0.x || 0}px, ${v0.y || 0}px) scale(${v0.scale ?? 1})`;
      for (const [prop, values, times, ease] of tracks) runs.push(animate(el, { [prop]: values }, { duration: T, times, ease }));
    }
    return () => runs.forEach(r => r.stop?.());
  }, []);
  const opening = params.opening && !reducedMotion();
  return html`<${Screen} label="Welcome">
    <div ref=${root} style=${{ display: 'flex', flexDirection: 'column', flex: 1, position: 'relative' }}>
      <div style=${{ height: 52, display: 'flex', alignItems: 'center', padding: '0 24px', flex: 'none' }}>
        <img data-k="logo" src=${asset('opening/payke-logo-horizontal.svg')} alt="Payke" style=${{ width: 82.853, height: 26 }} /></div>
      <div style=${{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, padding: '32px 24px 16px', position: 'relative' }}>
        <h1 data-k="headline" style=${{ margin: 0, font: '500 40px/44px var(--sans)', letterSpacing: '-0.4px', color: 'var(--ink)' }}>
          ${HEADLINE.map((line, li) => html`<span key=${li} style=${{ display: 'block' }}>${line}</span>`)}</h1>
        <p data-k="subline" style=${{ margin: 0, fontSize: 17, lineHeight: 1.35, fontWeight: 400, color: 'var(--graphite)' }}>Scan, understand and compare products anywhere you travel — in your language.</p>
        <div style=${{ height: 28 }}></div>
        <div aria-hidden="true" style=${{ position: 'absolute', left: 110.46, top: 260, width: 179.481, height: 183, transform: `scale(${K})` }}>
          ${PIECES.map(([k, src, box, fit, crop]) => html`<div key=${k} data-k=${k} style=${{ position: 'absolute', ...box }}>
            ${fit === 'crop' ? html`<div style=${{ position: 'absolute', inset: 0, overflow: 'hidden' }}><img src=${asset(src)} alt="" style=${{ position: 'absolute', maxWidth: 'none', ...crop }} /></div>`
              : html`<img src=${asset(src)} alt="" style=${{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit || 'fill', maxWidth: 'none' }} />`}</div>`)}
        </div>
      </div>
      <div style=${{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 24px calc(var(--safe-bottom) + 8px)' }}>
        <div data-k="start"><${Button} onClick=${() => { app.setProfile(EMPTY_PROFILE); app.push('ob-language'); }}>Get started</${Button}></div>
        <div data-k="scan"><${Button} onClick=${() => { app.setOnboarded(true); app.reset('scan'); }}>Scan a product</${Button}></div>
        <button data-k="link" class="link-btn" style=${{ font: '500 15px/20px var(--sans)', color: 'var(--graphite)' }}
          onClick=${() => { app.setOnboarded(true); app.reset('home'); app.say('Signed in (simulated)'); }}>I already have an account</button>
      </div>
      ${opening && html`<div aria-hidden="true" style=${{ position: 'absolute', left: -1, top: 406 - 62, width: 402, height: 120, overflow: 'hidden', font: '500 72px/84px var(--sans)', letterSpacing: '-1.44px', textAlign: 'center', pointerEvents: 'none' }}>
        ${[['w1', '発見', 'Noto Sans JP'], ['w2', '발견', 'Noto Sans KR'], ['w3', '發現', 'Noto Sans TC'], ['w4', 'Discover', 'Inter']].map(([k, t, f]) => html`
          <p key=${k} data-k=${k} lang=${{ w1: 'ja', w2: 'ko', w3: 'zh-Hant', w4: 'en' }[k]} style=${{ position: 'absolute', left: 0, right: 0, top: 18, margin: 0, fontFamily: `"${f}", var(--sans)` }}>${t}</p>`)}</div>`}
    </div>
  </${Screen}>`;
}
