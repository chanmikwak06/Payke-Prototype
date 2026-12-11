// node unwhite.mjs <in.bmp> <out.png> [tolerance 0-255, default 18] [x y w h crop first]
// Flat packshot on white → transparent PNG: near-white pixels become transparent only where they connect to the
// border (flood fill, so white inside the pack stays), 1 px soft edge, then cropped to the product. Input: sips BMP.
import fs from 'node:fs'; import zlib from 'node:zlib';
const [, , inp, out, tolArg, ...cr] = process.argv; const tol = +(tolArg ?? 18);
const b = fs.readFileSync(inp); const off = b.readUInt32LE(10), W0 = b.readInt32LE(18), H0s = b.readInt32LE(22), bpp = b.readUInt16LE(28);
const H0 = Math.abs(H0s), row = Math.ceil(W0 * bpp / 32) * 4, bytes = bpp / 8;
const [cx, cy, W, H] = cr.length ? cr.map(Number) : [0, 0, W0, H0];
const px = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sy = H0s > 0 ? H0 - 1 - (y + cy) : y + cy, s = off + sy * row + (x + cx) * bytes, d = (y * W + x) * 4;
  px[d] = b[s + 2]; px[d + 1] = b[s + 1]; px[d + 2] = b[s]; px[d + 3] = bytes === 4 ? b[s + 3] : 255; }
const near = i => px[i * 4 + 3] < 8 || (255 - px[i * 4] <= tol && 255 - px[i * 4 + 1] <= tol && 255 - px[i * 4 + 2] <= tol);
const bg = new Uint8Array(W * H); const st = [];
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) { const i = st.pop(); if (bg[i] || !near(i)) continue; bg[i] = 1; const x = i % W, y = (i / W) | 0;
  if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W); }
let x0 = W, x1 = -1, y0 = H, y1 = -1;
for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0;
  if (bg[i]) { px[i * 4 + 3] = 0; continue; }
  const nb = (x > 0 && bg[i - 1]) + (x < W - 1 && bg[i + 1]) + (y > 0 && bg[i - W]) + (y < H - 1 && bg[i + W]);
  if (nb) px[i * 4 + 3] = Math.round(px[i * 4 + 3] * (1 - nb * 0.15));
  if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
const cw = x1 - x0 + 1, ch = y1 - y0 + 1, raw = Buffer.alloc((cw * 4 + 1) * ch);
for (let y = 0; y < ch; y++) { raw[y * (cw * 4 + 1)] = 0; px.copy(raw, y * (cw * 4 + 1) + 1, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1 + 1) * 4); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const v of buf) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(cw, 0); ihdr.writeUInt32BE(ch, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('ok', W0, H0, '→', cw, ch);
