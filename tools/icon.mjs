// Dibuja el icono (la tortuga-isla) en una rejilla de 36x36 y lo guarda en PNG.
import zlib from 'node:zlib';
import fs from 'node:fs';
const N = 36, px = Array.from({ length: N * N }, () => [0, 0, 0]);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) px[y * N + x] = hex(c); };
const ell = (cx, cy, rx, ry, c, f = () => true) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && f(x, y)) set(x, y, c); };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) set(x, y, y < 7 ? '#ffb35c' : y < 13 ? '#ff9a5e' : y < 19 ? '#f77f6e' : y < 22 ? '#d8657a' : '#1f6f8b');
ell(26, 9, 4.5, 4.5, '#fff0b8');
for (let y = 24; y < N; y += 4) for (let x = (y % 8); x < N; x += 9) { set(x, y, '#3f9bb0'); set(x + 1, y, '#3f9bb0'); set(x + 2, y, '#3f9bb0'); }
ell(16, 24, 14, 9, '#2f5d3a', (x, y) => y < 25);            // caparazón
ell(16, 23, 13, 8, '#4f9a4a', (x, y) => y < 22);
ell(16, 22, 12, 7, '#7cc255', (x, y) => y < 18);
for (let i = 0; i < 9; i++) for (let x = 13 - i; x <= 15 + i; x++) set(x, 7 + i, i < 2 ? '#fff4e6' : i < 3 && x % 2 ? '#fff4e6' : x > 14 ? '#6b4b57' : '#8d6470'); // volcán
set(14, 5, '#ffffff'); set(15, 4, '#ffffff'); set(15, 3, '#ffe9dc'); set(16, 2, '#ffe9dc');
for (const [x, y] of [[4, 21], [9, 20], [22, 20], [26, 22], [18, 21]]) { set(x, y, '#c7e86b'); set(x + 1, y, '#2f5d3a'); }
for (let x = 7; x < 12; x++) for (let y = 15; y < 19; y++) set(x, y, y === 15 ? '#c8553d' : '#fff4e6'); set(9, 17, '#6b3a2e'); set(9, 18, '#6b3a2e');
for (let y = 13; y < 18; y++) set(23, y, '#7a4b34'); ell(23, 12, 3.6, 2.2, '#2f7d4a'); ell(23, 11, 2.6, 1.2, '#57b05a');
ell(31, 23, 4, 3.4, '#5fa777'); ell(31, 22, 3.4, 2.4, '#86c98f'); set(32, 22, '#1b2a33'); set(32, 21, '#ffffff'); set(34, 24, '#3c7a58'); set(33, 24, '#3c7a58');
ell(9, 28, 5, 2, '#5fa777'); ell(24, 28, 4, 1.7, '#5fa777');
for (let x = 1; x < 34; x += 1) if (x % 5 < 3) set(x, 26, '#a7e0dc');
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), 8 + d.length); return o; };
for (const S of [180, 192, 512]) {
  const raw = Buffer.alloc((S * 3 + 1) * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = px[Math.floor(y * N / S) * N + Math.floor(x * N / S)]; raw.set(c, y * (S * 3 + 1) + 1 + x * 3); }
  const h = Buffer.alloc(13); h.writeUInt32BE(S, 0); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 2;
  fs.writeFileSync(new URL(`../icon-${S}.png`, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
