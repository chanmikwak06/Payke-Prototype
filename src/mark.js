// Payke AI mark · living motion. The two black Ink strokes hold Payke AI's four features, one per brand colour:
// blue Scan, yellow Understand, green Compare, red Saved.
// Idle · Ticker: the feature icons roll up through the space inside the chevrons, like a departure board, each pausing in
// the middle. They swell a little with your voice while listening and step aside while you type.
// Thinking · Viewfinder: the chevrons are two corners of a camera frame, and four colour lines finish the frame and chase
// round it. Every value eases toward its state, so changes never jump.

const INK = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#000';
export const BOX = { w: 420, h: 240, left: -120, top: -30 };   // canvas around the 180 mark: room for the parted strokes
const CX = BOX.w / 2, CY = BOX.h / 2;

// Per state: Viewfinder speed, how much of the Ticker shows, how far the strokes part (Figma: 25 / 123), how much of the Viewfinder shows.
const STATES = {
  idle:      { speed: 0.5, ticker: 1, part: 0, vf: 0 },
  listening: { speed: 0.9, ticker: 1, part: 25, vf: 0 },
  column:    { speed: 0.3, ticker: 0, part: 123, vf: 0 }, // the icons step aside so the words read
  thinking:  { speed: 3.4, ticker: 0, part: 0, vf: 1 },
  resolve:   { speed: 0.6, ticker: 1, part: 0, vf: 0 },
};

let strokes; // Path2D for Ink L / Ink R, read once from the Figma Ink SVG
const inkPaths = svg => (strokes ||= ['Ink L', 'Ink R'].map(id => new Path2D(svg.match(new RegExp(`id="${id}" d="([^"]+)"`))[1])));
const iconPaths = svg => [...svg.matchAll(/<path[^>]* d="([^"]+)"/g)].map(m => new Path2D(m[1]));

/** Starts the mark on a canvas; read() returns { state, level } each frame; icons are the feature icon SVGs
 *  in colour order (Scan, Understand, Compare, Saved). Returns a stop function. */
export function startMark(canvas, inkSvg, read, icons) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = BOX.w * dpr; canvas.height = BOX.h * dpr;
  const [inkL, inkR] = inkPaths(inkSvg), glyphs = icons.map(iconPaths);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cur = { ...STATES[read().state] || STATES.idle, ticker: 0, level: 0 }; // the icons fade in on arrival
  let t = Math.random() * 20, tk = 0, last = performance.now(), raf;

  const frame = now => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const { state, level = 0 } = read();
    const target = STATES[state] || STATES.idle;
    const k = 1 - Math.exp(-dt * 7); // ~0.45 s to settle, like the Figma Smart Animate
    for (const key in target) cur[key] += (target[key] - cur[key]) * k;
    cur.level += (level - cur.level) * (1 - Math.exp(-dt * 14));
    if (!reduce.matches) { t += dt * cur.speed; tk += dt; } // reduced motion: one still icon, state changes only
    draw(ctx, dpr, cur, t, tk, inkL, inkR, glyphs, reduce.matches);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// Each colour runs deep → brand → bright (the Viewfinder lines); icons use brand → deeper so they read on white.
const RAMPS = [['#04223F', '#0C71B7', '#8FDCFF'], ['#6B4A00', '#F2CE47', '#FFF6C2'], ['#0A2E14', '#297B3D', '#C4F57A'], ['#4A0611', '#CD2038', '#FF9A9A']];
const ICON_DEEP = ['#04223F', '#B8901A', '#0A2E14', '#4A0611']; // yellow only deepens to gold: brown reads as dirty
const mix = (a, b, u) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return `rgb(${A.map((v, n) => Math.round(v + (B[n] - v) * u))})`; };
const RAMP = RAMPS.map(r => Array.from({ length: 24 }, (_, j) => { const s = j / 23; return s < 0.55 ? mix(r[0], r[1], s / 0.55) : mix(r[1], r[2], (s - 0.55) / 0.45); }));
const ease = s => s * s * (3 - 2 * s);

// Idle · Ticker: every 2.2 s the icon rolls up and the next one rolls in, clipped to the diamond inside the chevrons.
const TURN = 2.2, ICON = 30, ROLL = 56;
function drawTicker(ctx, tk, alpha, level, glyphs) {
  const ph = tk / TURN, k = Math.floor(ph) % 4, p = ease(Math.min(1, Math.max(0, (ph - Math.floor(ph) - 0.78) / 0.22)));
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.moveTo(0, -37); ctx.lineTo(37, 0); ctx.lineTo(0, 37); ctx.lineTo(-37, 0); ctx.closePath(); ctx.clip();
  [[k, -ROLL * p], [(k + 1) % 4, ROLL * (1 - p)]].forEach(([c, y]) => {
    const sc = (ICON / 24) * (1 + 0.25 * level);
    ctx.save(); ctx.translate(0, y); ctx.scale(sc, sc); ctx.translate(-12, -12);
    const g = ctx.createLinearGradient(3, 3, 21, 21); g.addColorStop(0, RAMPS[c][1]); g.addColorStop(1, ICON_DEEP[c]);
    ctx.fillStyle = g; glyphs[c].forEach(path => ctx.fill(path, 'evenodd'));
    ctx.restore();
  });
  ctx.restore();
}

// Thinking · Viewfinder
const vfPoint = th => { const c = Math.cos(th), s = Math.sin(th), x = 64 * Math.sign(c) * Math.abs(c) ** 0.55, y = 64 * Math.sign(s) * Math.abs(s) ** 0.55;
  return [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2]; }; // a rounded square turned 45°: the frame the chevrons are corners of
function drawViewfinder(ctx, t, alpha) {
  ctx.lineCap = 'round'; ctx.globalAlpha = alpha;
  for (let i = 0; i < 4; i++) {
    const head = t * 0.7 + i * Math.PI / 2, len = 0.9 + 0.35 * Math.sin(t * 1.2 + i), n = 50;
    let prev = vfPoint(head - len);
    for (let j = 1; j <= n; j++) {
      const s = j / n, q = vfPoint(head - len * (1 - s));
      ctx.strokeStyle = RAMP[i][Math.min(23, Math.floor(s * 24))]; ctx.lineWidth = 6.5 * (0.08 + 0.92 * Math.sin(Math.PI * s) ** 0.7);
      ctx.beginPath(); ctx.moveTo(...prev); ctx.lineTo(...q); ctx.stroke(); prev = q;
    }
  }
  ctx.globalAlpha = 1;
}

function drawStroke(ctx, path, dx) {
  ctx.save(); ctx.translate(dx - 58.5, -58.5); // Ink viewBox is 117, centred on the mark
  ctx.fillStyle = INK; ctx.fill(path);
  ctx.restore();
}

function draw(ctx, dpr, p, t, tk, inkL, inkR, glyphs, still) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, BOX.w, BOX.h);
  ctx.translate(CX, CY);
  drawStroke(ctx, inkL, -p.part); drawStroke(ctx, inkR, p.part);
  if (p.ticker > 0.01) drawTicker(ctx, tk, p.ticker, p.level, glyphs);
  if (p.vf > 0.01) drawViewfinder(ctx, still ? 1.2 : t, p.vf);
}
