// Device features: barcode scanning (camera), voice (speech recognition + mic level),
// speaking Japanese aloud, and live lookup of unknown barcodes. Each function reports whether
// the real capability was used, so screens can fall back to a clearly simulated path.

/* ---------- Barcode scanning (FUNCTIONAL where a camera is available) ---------- */
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
const validEan = code => {
  if (!/^\d{8}$|^\d{12,13}$/.test(code)) return false;
  const d = code.split('').map(Number), check = d.pop();
  const sum = d.reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
};
export { validEan };

export async function startCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('No camera API'), { code: 'unsupported' });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
  video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true;
  await video.play().catch(() => {});
  return stream;
}
export const stopStream = stream => stream?.getTracks().forEach(t => t.stop());

// Calls onCode(code) once per distinct EAN/UPC read. Uses the native BarcodeDetector when present
// (Chrome, Android), otherwise ZXing in JavaScript (Safari/iOS, Firefox). Returns stop().
export async function scanVideo(video, onCode) {
  let stopped = false, last = '';
  const emit = code => { if (!stopped && code && code !== last && validEan(code)) { last = code; onCode(code); } };
  if ('BarcodeDetector' in window) {
    const det = new window.BarcodeDetector({ formats: FORMATS });
    const tick = async () => {
      if (stopped) return;
      try { if (video.readyState >= 2) { const r = await det.detect(video); if (r[0]) emit(r[0].rawValue); } } catch { /* frame not ready */ }
      setTimeout(tick, 120);
    };
    tick();
    return { stop: () => { stopped = true; }, engine: 'BarcodeDetector' };
  }
  const { BrowserMultiFormatReader } = await import('@zxing/browser');
  const reader = new BrowserMultiFormatReader();
  const controls = await reader.decodeFromVideoElement(video, res => res && emit(res.getText()));
  return { stop: () => { stopped = true; controls.stop(); }, engine: 'ZXing' };
}

// Read a barcode from a still image (photo taken or chosen). Returns the code or null.
export async function scanImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    if ('BarcodeDetector' in window) {
      const r = await new window.BarcodeDetector({ formats: FORMATS }).detect(img);
      return r[0]?.rawValue || null;
    }
    const { BrowserMultiFormatReader } = await import('@zxing/browser');
    const res = await new BrowserMultiFormatReader().decodeFromImageUrl(url).catch(() => null);
    return res?.getText() || null;
  } catch { return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}

/* ---------- Unknown barcodes: live lookup (FUNCTIONAL when online) ---------- */
export async function lookupBarcode(code) {
  const ask = async host => {
    const r = await fetch(`https://world.${host}.org/api/v2/product/${code}.json?fields=product_name,product_name_ja,product_name_en,brands,quantity,image_front_small_url`, { signal: AbortSignal.timeout(6000) });
    const d = await r.json();
    if (d.status !== 1) return null;
    const p = d.product;
    return { name: p.product_name_en || p.product_name || p.product_name_ja, nameJa: p.product_name_ja, brand: p.brands, size: p.quantity, image: p.image_front_small_url, source: host === 'openfoodfacts' ? 'Open Food Facts' : 'Open Beauty Facts' };
  };
  try { return (await ask('openfoodfacts')) || (await ask('openbeautyfacts')); } catch { return null; }
}

/* ---------- Voice (FUNCTIONAL in Chrome / Safari; simulated elsewhere) ---------- */
const LANG = { English: 'en-US', '한국어': 'ko-KR', '繁體中文': 'zh-TW', '简体中文': 'zh-CN', '日本語': 'ja-JP' };
export const speechSupported = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);

// Starts listening. Callbacks: onLevel(0..1) ~every 240 ms (mic level), onText(text, final), onEnd(reason).
export async function listen({ language = 'English', onLevel, onText, onEnd }) {
  let stream, ctx, raf, rec, ended = false, lastSpeech = Date.now(), simTimer;
  const finish = reason => { if (ended) return; ended = true; cleanup(); onEnd?.(reason); };
  const cleanup = () => { cancelAnimationFrame(raf); clearInterval(simTimer); try { rec?.stop(); } catch {} stopStream(stream); ctx?.close?.(); };

  try { // mic level → the four light bars
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize); let t = 0;
    const loop = now => {
      an.getByteTimeDomainData(buf);
      let s = 0; for (const v of buf) s += ((v - 128) / 128) ** 2;
      const lvl = Math.min(1, Math.sqrt(s / buf.length) * 5);
      if (now - t > 80) { onLevel?.(lvl); t = now; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  } catch (e) {
    if (e?.name === 'NotAllowedError') { finish('denied'); return { stop: () => {}, real: false }; }
    let i = 0; simTimer = setInterval(() => onLevel?.(0.25 + 0.55 * Math.abs(Math.sin(i++ * 1.7))), 240);
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    rec = new SR(); rec.lang = LANG[language] || 'en-US'; rec.interimResults = true; rec.continuous = false;
    let text = '';
    rec.onresult = e => {
      lastSpeech = Date.now();
      text = Array.from(e.results).map(r => r[0].transcript).join(' ');
      onText?.(text, e.results[e.results.length - 1].isFinal);
    };
    rec.onerror = e => finish(e.error === 'not-allowed' ? 'denied' : e.error === 'no-speech' ? 'nospeech' : 'error');
    rec.onend = () => finish(text ? 'done' : 'nospeech');
    try { rec.start(); } catch { finish('error'); }
    const silence = setInterval(() => { if (Date.now() - lastSpeech > 6000) { clearInterval(silence); finish(text ? 'done' : 'nospeech'); } }, 500);
    return { stop: () => { try { rec.stop(); } catch { finish('done'); } }, cancel: () => finish('cancel'), real: true };
  }
  // SIMULATED transcript where the browser has no speech recognition (e.g. Firefox).
  const sample = 'Is there a gentle vitamin C serum for dark spots?'.split(' ');
  let k = 0; const timer = setInterval(() => {
    k++; onText?.(sample.slice(0, k).join(' '), k >= sample.length);
    if (k >= sample.length) { clearInterval(timer); setTimeout(() => finish('done'), 600); }
  }, 260);
  return { stop: () => { clearInterval(timer); finish('done'); }, cancel: () => { clearInterval(timer); finish('cancel'); }, real: false };
}

/* ---------- Speak Japanese for staff (FUNCTIONAL where speech synthesis exists) ---------- */
export function speakJa(text) {
  if (!('speechSynthesis' in window)) return false;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.95;
  const ja = speechSynthesis.getVoices().find(v => v.lang?.startsWith('ja')); if (ja) u.voice = ja;
  speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
}

export const vibrate = ms => navigator.vibrate?.(ms);
