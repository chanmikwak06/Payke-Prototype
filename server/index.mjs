// Payke server: the app (static files) + the product data API, one process, no dependencies.
//   node server/index.mjs            → http://localhost:4193
// API keys live in server/.env (see .env.example) and never reach the browser.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './util.mjs';
import { lookup, search, describeSources, COUNTRIES } from './catalog.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const env = loadEnv(join(HERE, '.env'));
const PORT = Number(env.PORT || 4193), HOST = env.HOST || '127.0.0.1';
const ORIGINS = (env.ALLOWED_ORIGINS || 'http://localhost:4192,http://localhost:4193,https://chanmikwak06.github.io').split(',').map(s => s.trim());
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

// Per-IP limit so a public deployment can't burn the API quotas: 60 API calls a minute.
const hits = new Map();
const limited = ip => { const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60e3); w.push(now); hits.set(ip, w); return w.length > 60; };

const send = (res, code, body, headers = {}) => {
  res.writeHead(code, { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
};
const json = (res, code, data, origin) => send(res, code, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8',
  ...(origin && ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });

async function api(req, res, url) {
  const origin = req.headers.origin;
  if (req.method === 'OPTIONS') return send(res, 204, '', ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET', Vary: 'Origin' } : {});
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' }, origin);
  if (limited(req.socket.remoteAddress)) return json(res, 429, { error: 'Too many requests, try again in a minute' }, origin);
  try {
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, countries: COUNTRIES, sources: describeSources(env) }, origin);
    const m = url.pathname.match(/^\/api\/product\/(\d{8,14})$/);
    if (m) { const r = await lookup(m[1], env); return json(res, r.error ? 400 : 200, r, origin); }
    if (url.pathname === '/api/search') {
      const country = url.searchParams.get('country')?.toUpperCase();
      return json(res, 200, await search(url.searchParams.get('q'), COUNTRIES[country] ? country : null, env), origin);
    }
    return json(res, 404, { error: 'Unknown endpoint' }, origin);
  } catch (e) {
    return json(res, 502, { error: 'Lookup failed', detail: e.message }, origin);
  }
}

// Static: only index.html, src/ and assets/ are served (never server/, .env or dotfiles).
async function files(req, res, url) {
  let path = decodeURIComponent(url.pathname);
  if (path === '/') path = '/index.html';
  const rel = normalize(path).replace(/^[/\\]+/, '');
  if (!(rel === 'index.html' || rel.startsWith('src/') || rel.startsWith('assets/')) || rel.split(/[/\\]/).some(p => p.startsWith('.'))) return send(res, 404, 'Not found');
  const file = join(ROOT, rel);
  try {
    if (!(await stat(file)).isFile()) throw 0;
    send(res, 200, await readFile(file), { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
  } catch { send(res, 404, 'Not found'); }
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  (url.pathname.startsWith('/api/') ? api : files)(req, res, url);
}).listen(PORT, HOST, () => {
  const on = describeSources(env).filter(s => s.configured).map(s => s.id).join(', ');
  console.log(`Payke: http://localhost:${PORT}/  ·  API sources on: ${on}`);
});
