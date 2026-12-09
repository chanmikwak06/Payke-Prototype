// Small helpers shared by the server and its source adapters. No dependencies.
import { readFileSync } from 'node:fs';

// server/.env (KEY=value lines) under real environment variables. Never committed; see .env.example.
export function loadEnv(path) {
  const file = {};
  try {
    for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m) file[m[1]] = m[2].replace(/(^|\s+)#.*$/, '').replace(/^(['"])(.*)\1$/, '$2');  // drop inline comments
    }
  } catch { /* no .env: only no-key sources run */ }
  return { ...file, ...process.env };
}

/* ---------- barcodes ---------- */
export const digits = s => String(s ?? '').replace(/\D/g, '');
export function validGtin(code) {
  const c = digits(code);
  if (![8, 12, 13, 14].includes(c.length)) return false;
  const body = c.slice(0, -1).split('').reverse();
  const sum = body.reduce((t, d, i) => t + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(c.at(-1));
}
export const gtin14 = code => digits(code).padStart(14, '0');
// GS1 company prefix → country that issued the barcode (not where it was made). Only the three launch markets.
export function countryOf(code) {
  const c = digits(code);
  if (c.length === 8) return /^4[59]/.test(c) ? 'JP' : null;
  const g = gtin14(c).slice(1); // as GTIN-13
  const p3 = Number(g.slice(0, 3));
  if ((p3 >= 450 && p3 <= 459) || (p3 >= 490 && p3 <= 499)) return 'JP';
  if (p3 === 880) return 'KR';
  if (p3 <= 19 || (p3 >= 30 && p3 <= 39) || (p3 >= 60 && p3 <= 139)) return 'US';
  return null;
}

/* ---------- text ---------- */
// UTF-8 bytes that were decoded as Windows-1252 ("ï¼ˆ" → "（"), as UPCitemdb sometimes returns.
const CP1252 = { 0x20ac: 0x80, 0x201a: 0x82, 0x192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x2c6: 0x88, 0x2030: 0x89, 0x160: 0x8a, 0x2039: 0x8b, 0x152: 0x8c, 0x17d: 0x8e,
  0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x2dc: 0x98, 0x2122: 0x99, 0x161: 0x9a, 0x203a: 0x9b, 0x153: 0x9c, 0x17e: 0x9e, 0x178: 0x9f };
export function fixMojibake(s) {
  if (typeof s !== 'string' || !/[ÂÃâãäåæçèéêëìíîïð]/.test(s)) return s;
  const bytes = [];
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c < 256) bytes.push(c); else if (CP1252[c] != null) bytes.push(CP1252[c]); else return s;
  }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes)); } catch { return s; }
}
export const clean = s => (typeof s === 'string' ? fixMojibake(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || null : null);

/* ---------- HTTP out ---------- */
export const UA = 'Payke/0.1 (product lookup prototype; +https://github.com/chanmikwak06/Payke-Prototype)';
export async function fetchJson(url, { headers = {}, timeout = 7000 } = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(timeout) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}

/* ---------- tiny TTL cache (memory) ---------- */
export function cache(ttlMs, max = 500) {
  const m = new Map();
  return {
    get(k) { const e = m.get(k); if (!e) return undefined; if (Date.now() > e.t) { m.delete(k); return undefined; } return e.v; },
    set(k, v) { if (m.size >= max) m.delete(m.keys().next().value); m.set(k, { v, t: Date.now() + ttlMs }); return v; },
  };
}
