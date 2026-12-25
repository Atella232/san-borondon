// ================= Dibujo: todo el pixel art se genera aquí =================
const TS = 16, INK = '#2b1d33';
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const cx2 = (c) => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
const hex2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const p = hex2(a), q = hex2(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = .25) => mix(c, '#fff6dc', t), dark = (c, t = .3) => mix(c, '#2b1d43', t);
function mk(w, h, fn, outline = INK) {
  const c = cv(w, h), g = cx2(c);
  const P = {
    g, w, h,
    s: (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); },
    r: (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), a, b); },
    e: (cx, cy, rx, ry, col, f) => { g.fillStyle = col; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + .01)) ** 2 + ((y - cy) / (ry + .01)) ** 2 <= 1 && (!f || f(x, y))) g.fillRect(x, y, 1, 1); },
    l: (x0, y0, x1, y1, col, t = 1) => { g.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t); },
    clr: (x, y, a, b) => g.clearRect(x, y, a, b),
  };
  fn(P);
  if (outline) {
    const im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8Array(w * h), o = hex2(outline);
    for (let i = 0; i < w * h; i++) src[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (src[i]) continue; if ((x && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y && src[i - w]) || (y < h - 1 && src[i + w])) { d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255; } }
    g.putImageData(im, 0, 0);
  }
  return c;
}
const flip = (c) => { const o = cv(c.width, c.height), g = cx2(o); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };

// ---------- Personajes ----------
const LOOKS = [
  { skin: '#f2c09a', hair: '#6b3a2a', style: 'short', shirt: '#e0553f', pants: '#3d5a8c' },
  { skin: '#c98a5e', hair: '#2d2230', style: 'long', shirt: '#f2b33d', pants: '#6a4a78' },
  { skin: '#f6d0b0', hair: '#d99a3a', style: 'bun', shirt: '#3f9c8c', pants: '#7a4a35' },
  { skin: '#8d5a3c', hair: '#231a24', style: 'curly', shirt: '#7fc060', pants: '#38506e' },
  { skin: '#eab48c', hair: '#a8432e', style: 'long', shirt: '#5a86d0', pants: '#8a4a44', hat: 'straw' },
  { skin: '#d9a077', hair: '#4a3a5e', style: 'short', shirt: '#b06ac0', pants: '#3a4a4a', hat: 'cap', hatc: '#3d4f86' },
];
const NLOOK = {
  nauzet: { skin: '#e3ad86', hair: '#eef0f2', style: 'short', shirt: '#33507e', pants: '#4a4152', hat: 'cap', hatc: '#27385c', beard: '#eef0f2' },
  cande: { skin: '#d49a70', hair: '#33232d', style: 'bun', shirt: '#f0b43c', pants: '#c9772f', skirt: 1, apron: '#fff4e2' },
  yeray: { skin: '#e0a57c', hair: '#5d3a28', style: 'short', shirt: '#d8693a', pants: '#4b5563', apron: '#7c5136', beard: '#5d3a28' },
  guaci: { skin: '#c4865a', hair: '#4a2c22', style: 'long', shirt: '#5f9a4c', pants: '#8a6a45', hat: 'straw', skirt: 1 },
  airam: { skin: '#9c6440', hair: '#1f1a26', style: 'curly', shirt: '#e9f1f4', stripe: '#3c78b4', pants: '#c7a15e' },
  idaira: { skin: '#ecc3a6', hair: '#b7a4dd', style: 'long', shirt: '#74509c', pants: '#543a78', skirt: 1, flower: '#ffd45e' },
  sol: { skin: '#c98a5e', hair: '#f3e6c0', style: 'curly', shirt: '#ffc93c', pants: '#b9791a', hat: 'straw' },
  lluvia: { skin: '#e8c0a4', hair: '#5b7d95', style: 'long', shirt: '#3f8fc4', pants: '#225f94', skirt: 1, hat: 'cap', hatc: '#2f6f9c' },
  fuego: { skin: '#a8663e', hair: '#d8492e', style: 'bun', shirt: '#7a2d2a', pants: '#3c2430', skirt: 1 },
  bruma: { skin: '#c6d3dc', hair: '#5d438f', style: 'short', shirt: '#4b4568', pants: '#2f2b45', hat: 'cap', hatc: '#3b3560', beard: '#a88be0' },
};
function charFrames(L) {
  const sh = (c) => dark(c, .22);
  const front = (f, back) => mk(18, 25, (P) => {
    const b = f ? 1 : 0, lx = f === 1 ? -1 : 0, rx = f === 2 ? -1 : 0, y0 = 1 + b;
    // piernas
    if (L.skirt) { P.r(5, 17, 8, 5, L.pants); P.r(4, 20, 10, 2, L.pants); P.r(6, 22, 2, 1 + lx + 1, '#4a2f2a'); P.r(10, 22, 2, 1 + rx + 1, '#4a2f2a'); }
    else { P.r(5, 17, 3, 5 + lx, L.pants); P.r(10, 17, 3, 5 + rx, L.pants); P.r(5, 17, 8, 2, L.pants); P.r(5, 22 + lx, 3, 1, '#4a2f2a'); P.r(10, 22 + rx, 3, 1, '#4a2f2a'); }
    // cuerpo
    P.r(5, y0 + 11, 8, 6, L.shirt); P.r(5, y0 + 15, 8, 2, sh(L.shirt));
    if (L.stripe) { P.r(5, y0 + 12, 8, 1, L.stripe); P.r(5, y0 + 14, 8, 1, L.stripe); P.r(5, y0 + 16, 8, 1, L.stripe); }
    if (L.apron && !back) P.r(6, y0 + 13, 6, 6 - b, L.apron);
    // brazos
    P.r(3, y0 + 11 + (f === 1 ? 0 : 0), 2, 4 + (f === 2 ? -1 : 0), sh(L.shirt)); P.r(13, y0 + 11, 2, 4 + (f === 1 ? -1 : 0), sh(L.shirt));
    P.r(3, y0 + 15 + (f === 2 ? -1 : 0), 2, 1, L.skin); P.r(13, y0 + 15 + (f === 1 ? -1 : 0), 2, 1, L.skin);
    // cabeza
    if (L.style === 'long') P.r(3, y0 + 4, 12, 10, sh(L.hair));
    P.r(4, y0 + 2, 10, 9, L.skin); P.r(5, y0 + 10, 8, 1, sh(L.skin));
    if (back) { P.r(4, y0 + 1, 10, L.style === 'short' ? 8 : 9, L.hair); P.r(4, y0 + 7, 10, 2, sh(L.hair)); if (L.style === 'long') P.r(4, y0 + 8, 10, 5, L.hair); }
    else {
      P.r(6, y0 + 6, 1, 2, INK); P.r(11, y0 + 6, 1, 2, INK); P.s(5, y0 + 8, '#e88f7a'); P.s(12, y0 + 8, '#e88f7a');
      if (L.beard) { P.r(5, y0 + 8, 8, 3, L.beard); P.r(8, y0 + 9, 2, 1, sh(L.skin)); P.r(6, y0 + 11, 6, 1, L.beard); } else P.r(8, y0 + 9, 2, 1, '#b5604f');
      P.r(4, y0 + 1, 10, 3, L.hair); P.r(3, y0 + 2, 1, 5, L.hair); P.r(14, y0 + 2, 1, 5, L.hair); P.r(4, y0 + 4, 2, 1, L.hair); P.r(8, y0 + 4, 3, 1, L.hair); P.r(5, y0 + 1, 5, 1, lite(L.hair));
      if (L.style === 'long') { P.r(3, y0 + 6, 1, 7, L.hair); P.r(14, y0 + 6, 1, 7, L.hair); }
    }
    if (L.style === 'bun') { P.e(9, y0 - .2, 2.4, 1.6, L.hair); }
    if (L.style === 'curly') { for (const [x, y] of [[3, 2], [5, 0], [8, 0], [11, 0], [14, 2], [3, 5], [14, 5]]) P.e(x, y0 + y, 1.4, 1.2, L.hair); P.s(6, y0, lite(L.hair)); }
    if (L.hat === 'straw') { P.r(5, y0 - 1, 8, 3, '#e8c36a'); P.r(1, y0 + 2, 16, 2, '#f1d58a'); P.r(5, y0 + 1, 8, 1, '#c8553d'); }
    if (L.hat === 'cap') { P.r(4, y0, 10, 3, L.hatc); P.r(5, y0 - 1, 8, 1, lite(L.hatc)); if (!back) P.r(3, y0 + 3, 12, 1, dark(L.hatc)); }
    if (L.flower) { P.r(12, y0 + 1, 2, 2, L.flower); }
  });
  const side = (f) => mk(18, 25, (P) => { // mira a la derecha
    const b = f ? 1 : 0, y0 = 1 + b;
    if (L.skirt) { P.r(6, 17, 7, 5, L.pants); P.r(5, 20, 9, 2, L.pants); P.r(f === 1 ? 5 : 7, 22, 3, 1, '#4a2f2a'); P.r(f === 1 ? 11 : 10, 22, 3, 1, '#4a2f2a'); }
    else if (!f) { P.r(7, 17, 4, 5, L.pants); P.r(7, 22, 5, 1, '#4a2f2a'); }
    else { const k = f === 1 ? 0 : 1; P.r(4 + k, 18, 3, 4 - k, L.pants); P.r(10, 18, 3, 3 + k, L.pants); P.r(6, 17, 6, 2, L.pants); P.r(4 + k, 22 - k, 3, 1, '#4a2f2a'); P.r(10, 21 + k, 4, 1, '#4a2f2a'); }
    P.r(6, y0 + 11, 6, 6, L.shirt); P.r(6, y0 + 15, 6, 2, sh(L.shirt)); if (L.stripe) for (const q of [12, 14, 16]) P.r(6, y0 + q, 6, 1, L.stripe); if (L.apron) P.r(10, y0 + 13, 2, 5, L.apron);
    const ax = f === 1 ? 10 : f === 2 ? 6 : 8; P.r(ax, y0 + 12, 2, 4, sh(L.shirt)); P.r(ax, y0 + 16, 2, 1, L.skin);
    if (L.style === 'long') P.r(3, y0 + 3, 6, 11, sh(L.hair));
    P.r(4, y0 + 2, 10, 9, L.skin); P.s(14, y0 + 7, L.skin); P.r(11, y0 + 6, 1, 2, INK); P.s(11, y0 + 8, '#e88f7a');
    if (L.beard) { P.r(8, y0 + 8, 6, 3, L.beard); P.r(9, y0 + 11, 4, 1, L.beard); } else P.r(12, y0 + 9, 2, 1, '#b5604f');
    P.r(4, y0 + 1, 10, 3, L.hair); P.r(3, y0 + 2, 5, 7, L.hair); P.r(5, y0 + 1, 5, 1, lite(L.hair)); if (L.style === 'long') P.r(3, y0 + 8, 4, 5, L.hair);
    if (L.style === 'bun') P.e(3, y0 + 1, 2, 2, L.hair);
    if (L.style === 'curly') { for (const [x, y] of [[3, 2], [5, 0], [8, 0], [11, 0], [13, 2], [3, 5], [4, 8]]) P.e(x, y0 + y, 1.4, 1.2, L.hair); }
    if (L.hat === 'straw') { P.r(5, y0 - 1, 8, 3, '#e8c36a'); P.r(1, y0 + 2, 16, 2, '#f1d58a'); P.r(5, y0 + 1, 8, 1, '#c8553d'); }
    if (L.hat === 'cap') { P.r(4, y0, 10, 3, L.hatc); P.r(5, y0 - 1, 8, 1, lite(L.hatc)); P.r(10, y0 + 3, 6, 1, dark(L.hatc)); }
    if (L.flower) P.r(8, y0 + 1, 2, 2, L.flower);
  });
  const r = [0, 1, 2].map(side);
  return { down: [0, 1, 2].map((f) => front(f, false)), up: [0, 1, 2].map((f) => front(f, true)), right: r, left: r.map(flip) };
}
// ---------- Vegetación ----------
function blob(P, cx, cy, rx, ry, c, seed) { // copa con luz y textura
  const d = dark(c, .3), l = lite(c, .22), l2 = lite(c, .42);
  P.e(cx, cy, rx, ry, d); P.e(cx - rx * .06, cy - ry * .14, rx * .92, ry * .84, c); P.e(cx - rx * .2, cy - ry * .34, rx * .62, ry * .5, l);
  for (let i = 0; i < rx * ry * .5; i++) { const a = hash(i, seed, 1) * 6.283, q = Math.sqrt(hash(i, seed, 2)), x = cx + Math.cos(a) * q * rx * .88, y = cy + Math.sin(a) * q * ry * .88; const h = hash(i, seed, 3); const up = (y - cy) / ry + (x - cx) / rx * .4; P.r(x, y, h < .5 ? 2 : 1, 1, up < -.35 ? (h < .5 ? l2 : c) : up < .2 ? (h < .5 ? l : d) : (h < .4 ? c : d)); }
}
const TREES = () => [
  mk(36, 44, (P) => { P.r(16, 28, 5, 14, '#7b4b33'); P.r(16, 28, 2, 14, '#9a6443'); P.r(14, 40, 9, 2, '#6a3f2c'); blob(P, 18, 24, 13, 9, '#3f8f4c', 1); blob(P, 18, 15, 11, 11, '#4aa253', 2); blob(P, 11, 20, 7, 6, '#46994f', 3); }),
  mk(36, 48, (P) => { P.r(16, 34, 4, 12, '#74462f'); P.r(16, 34, 1, 12, '#99623f'); for (let i = 0; i < 4; i++) { const y = 6 + i * 8, w = 6 + i * 3.2; for (let j = 0; j < 12; j++) { const q = Math.round(w * (j / 11) + 1); P.r(18 - q, y + j, q * 2, 1, j > 8 ? '#256046' : '#2f7a55'); P.r(18 - q, y + j, Math.max(1, q * .7), 1, j > 8 ? '#2f7a55' : '#439a68'); } for (let k = 0; k < w; k++) P.s(18 - w + k * 2, y + 11 + (k % 2), '#1f5440'); } }),
  mk(38, 46, (P) => { P.r(17, 22, 5, 22, '#8c6a55'); P.r(17, 22, 2, 22, '#b08a6e'); P.l(18, 26, 9, 15, '#8c6a55', 3); P.l(20, 26, 28, 15, '#8c6a55', 3); P.l(19, 24, 19, 13, '#8c6a55', 3); for (const [x, y, r] of [[9, 13, 8], [29, 13, 8], [19, 9, 10]]) { for (let a = 0; a < 14; a++) { const t = Math.PI + a / 13 * Math.PI; P.l(x, y + 2, x + Math.cos(t) * r, y + Math.sin(t) * r * .75, a % 2 ? '#3f8a6a' : '#5fb086', 2); } P.e(x, y + 1, r * .8, 2.4, '#2f6e55'); P.r(x - r * .5, y - 3, r, 1, '#8fd0a0'); } }),
];
const ROCKS = () => [
  mk(18, 18, (P) => { P.e(9, 11, 7, 5.4, '#6f6676'); P.e(8, 10, 6, 4.2, '#8d8494'); P.e(7, 8, 3.6, 2.2, '#b3abb8'); P.l(9, 11, 12, 14, '#5b5263'); P.s(4, 12, '#5b5263'); }),
  mk(18, 18, (P) => { P.e(6, 12, 4.4, 3.8, '#6d5a63'); P.e(11, 10, 5, 5.6, '#7a6670'); P.e(10, 8, 3.4, 3, '#a18c93'); P.e(5, 11, 2.4, 1.6, '#958088'); P.r(12, 12, 2, 1, '#5a4852'); }),
];
const WEED = () => mk(16, 16, (P) => { for (const [x, h, c] of [[4, 6, '#5fae4a'], [6, 9, '#78c456'], [8, 7, '#4f9a42'], [10, 10, '#78c456'], [12, 6, '#5fae4a']]) P.l(x + (x < 8 ? 1 : -1), 14, x, 14 - h, c); P.s(6, 4, '#ffe28a'); P.s(10, 3, '#fff'); }, '#3f7a3a');
const SOIL = {};
// ---------- Cultivos ----------
const CC = { papa: ['#5aa24a', '#c99a5e', '#f3e3a0'], pimienta: ['#4c9a48', '#e2402f'], uva: ['#5e9a4a', '#7a3f94'], millo: ['#6cb04a', '#ffd34d'], tomate: ['#58a24c', '#ef5236'], platano: ['#55b05a', '#ffdb4a'], sandia: ['#4c9a48', '#2f8a4a'], berros: ['#4fc06a', '#8ff0a0'], name: ['#3f9a6a', '#a8785a'], calabaza: ['#5aa24a', '#f28a2e'], seta: ['#8fb8e8', '#4f7fe0'], te: ['#4f9a86', '#b8f0d8'], luna: ['#5a8aa0', '#f4f7ff'], violeta: ['#4f8a5a', '#a05ae0'] };
function cropSprites(id) {
  const d = CROPS[id], [lf, fr, fr2] = CC[id], sh = d.shape, ld = dark(lf, .25), ll = lite(lf, .25);
  const leafP = (P, x, y, s, c) => { P.e(x, y, s, s * .6, c); };
  return [0, 1, 2, 3].map((st) => mk(18, 28, (P) => {
    const by = 25; // suelo
    if (st === 0) { for (const [x, y] of [[6, 21], [10, 23], [12, 20]]) { P.r(x, y, 2, 1, '#e9d3a0'); } return; }
    if (st === 1) { P.l(9, by - 1, 9, by - 5, ld); P.r(6, by - 7, 3, 2, lf); P.r(10, by - 6, 3, 2, ll); return; }
    const big = st === 3;
    if (sh === 'root') { for (const [x, y] of [[5, 5], [13, 5], [7, 8], [11, 8], [9, 6]]) { P.l(9, by - 1, x, by - y, ld); leafP(P, x, by - y, 2.6, x < 9 ? ll : lf); } if (big) { P.s(8, by - 11, '#fff'); P.s(12, by - 10, '#fff'); P.s(5, by - 8, '#fff'); P.e(5, by - 1, 2.2, 1.6, fr); P.e(13, by - 1, 2, 1.5, fr); P.s(4, by - 2, fr2); } }
    else if (sh === 'bush' || sh === 'leafbush') { const h = big ? 7 : 5; blob(P, 9, by - h, big ? 6.4 : 5, h, lf, 4); if (big) for (const [x, y] of [[5, 5], [9, 9], [12, 6], [8, 4], [13, 10], [6, 10]]) { if (sh === 'leafbush') { P.r(x, by - y - 2, 1, 3, fr); P.s(x + 1, by - y - 2, '#fff'); } else if (id === 'pimienta') { P.r(x, by - y, 1, 3, fr); P.s(x, by - y - 1, '#3a7a3a'); } else { P.e(x, by - y, 1.4, 1.4, fr); P.s(x - 1, by - y - 1, lite(fr, .5)); } } }
    else if (sh === 'vine') { P.r(4, by - 15, 1, 15, '#8a5a3a'); P.r(13, by - 15, 1, 15, '#8a5a3a'); P.r(3, by - 14, 12, 1, '#a8744c'); blob(P, 9, by - 13, big ? 6.5 : 5, 4, lf, 6); if (big) for (const x of [5, 9, 12]) { P.r(x, by - 9, 3, 2, fr); P.r(x, by - 7, 2, 2, dark(fr, .2)); P.s(x + 1, by - 5, fr); P.s(x, by - 9, lite(fr, .4)); } }
    else if (sh === 'stalk') { const h = big ? 18 : 12; for (const x of [6, 11]) { P.r(x, by - h, 2, h, lf); P.l(x, by - h + 6, x - 3, by - h + 3, ll); P.l(x + 1, by - h + 9, x + 4, by - h + 5, ll); if (big) { P.r(x, by - 13, 3, 6, fr); P.r(x, by - 13, 1, 6, lite(fr, .4)); P.r(x + 2, by - 9, 1, 3, lf); P.r(x, by - h - 2, 1, 2, '#e6b85a'); } } }
    else if (sh === 'palm') { const h = big ? 14 : 9; P.r(8, by - h, 3, h, '#8fae5a'); P.r(8, by - h, 1, h, '#b4cc78'); for (const [a, b] of [[-7, 1], [-5, -5], [0, -7], [5, -5], [8, 1]]) { P.l(9, by - h, 9 + a, by - h + b, a < 0 ? ll : lf, 2); } if (big) { P.r(11, by - h + 2, 3, 6, fr); P.r(12, by - h + 2, 1, 6, dark(fr, .2)); P.r(11, by - h + 8, 2, 1, '#7a4a78'); } }
    else if (sh === 'ground') { P.l(2, by - 3, 15, by - 2, ld); for (const [x, y] of [[4, 5], [9, 7], [14, 4]]) leafP(P, x, by - y, 3, x === 9 ? ll : lf); if (big) { if (id === 'sandia') { P.e(9, by - 4, 6, 4.4, fr); for (const x of [5, 8, 11]) P.l(x, by - 8, x, by - 1, '#8fd06a'); P.e(7, by - 6, 1.4, .8, '#b8ec90'); } else { P.e(9, by - 4, 6, 4.4, fr); P.e(9, by - 4, 2.4, 4.4, lite(fr, .25)); P.l(5, by - 7, 5, by - 1, dark(fr, .18)); P.l(13, by - 7, 13, by - 1, dark(fr, .18)); P.r(8, by - 10, 2, 2, '#5a7a3a'); } } }
    else if (sh === 'leaf') { for (const [x, y] of [[4, 3], [8, 5], [13, 3], [6, 7], [11, 7], [9, 2]]) leafP(P, x, by - y, big ? 2.8 : 2, y > 5 ? ll : lf); if (big) for (const [x, y] of [[6, 9], [11, 9], [8, 6]]) P.r(x, by - y, 2, 1, fr); }
    else if (sh === 'bigleaf') { for (const [x, y] of [[5, 9], [13, 8], [9, 13]]) { P.l(9, by - 1, x, by - y, ld); P.e(x, by - y, big ? 4 : 3, big ? 3.4 : 2.4, lf); P.l(x, by - y - 2, x, by - y + 2, ll); } if (big) { P.e(9, by - 1, 3.4, 1.8, fr); P.s(7, by - 2, lite(fr, .4)); } }
    else if (sh === 'mush') { for (const [x, h, s] of big ? [[6, 5, 3.4], [12, 8, 3.8], [9, 3, 2.4]] : [[8, 4, 2.4], [12, 3, 1.8]]) { P.r(x - 1, by - h, 2, h, '#e8f0fa'); P.e(x, by - h, s, s * .7, fr, (a, b) => b <= by - h); P.s(x - 1, by - h - 1, '#dff0ff'); if (big) P.s(x + 1, by - h - 2, '#dff0ff'); } }
    else if (sh === 'flower') { P.l(9, by - 1, 9, by - (big ? 11 : 8), ld); leafP(P, 6, by - 4, 2.6, lf); leafP(P, 12, by - 5, 2.6, ll); if (big) { for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [2, -2], [-2, 2]]) P.e(9 + a, by - 13 + b, 1.5, 1.5, fr); P.e(9, by - 13, 1.4, 1.4, id === 'luna' ? '#ffe27a' : '#ffd45e'); } else P.e(9, by - 9, 1.6, 2, fr); }
  }, '#24402f'));
}
// ---------- Iconos de objetos ----------
function icon(id) {
  const it = ITEMS[id];
  if (it.kind === 'semilla') { const o = cv(18, 18), q = cx2(o), bag = mk(11, 12, (P) => { P.r(2, 3, 7, 8, '#e2c08e'); P.r(2, 3, 7, 2, '#a8744c'); P.r(3, 1, 5, 2, '#e2c08e'); P.r(4, 7, 3, 2, FAM[it.fam].color); }); q.drawImage(icon(it.crop), 0, 0, 18, 18, 3, -1, 15, 15); q.drawImage(bag, 0, 6); return o; }
  return mk(18, 18, (P) => {
    if (it.kind === 'pez') { const [a, b] = it.c; if (id === 'morena') { P.l(3, 12, 7, 8, a, 3); P.l(7, 8, 11, 11, a, 3); P.l(11, 11, 14, 6, a, 3); P.s(15, 6, '#fff'); for (const [x, y] of [[4, 12], [8, 9], [12, 11]]) P.s(x, y, b); return; }
      P.e(8, 9, 5.6, 3.8, a); P.e(8, 11, 4.6, 1.8, b); P.l(13, 9, 16, 6, a, 2); P.l(13, 9, 16, 12, a, 2); P.r(7, 4, 4, 2, dark(a, .15)); P.r(4, 8, 1, 2, INK); P.s(4, 8, '#fff'); P.s(9, 8, lite(a, .5)); P.s(11, 9, lite(a, .5)); if (id === 'volador') P.l(8, 9, 13, 3, b, 2); if (id === 'atun') P.r(7, 3, 5, 1, '#ffd166'); return; }
    if (it.kind === 'cosecha') { const c = CC[id][1], l = CC[id][0]; switch (id) {
      case 'papa': P.e(7, 10, 4.6, 4, c); P.e(12, 11, 3.6, 3, dark(c, .12)); P.e(6, 8, 2, 1.2, lite(c)); P.s(8, 11, dark(c)); P.s(12, 12, dark(c)); break;
      case 'pimienta': P.l(5, 6, 12, 14, c, 3); P.l(9, 5, 14, 9, c, 3); P.r(4, 4, 3, 2, l); P.r(8, 3, 3, 2, l); P.l(6, 7, 10, 12, lite(c, .4)); break;
      case 'uva': for (const [x, y] of [[6, 7], [9, 7], [12, 7], [7, 10], [11, 10], [9, 13]]) { P.e(x, y, 1.8, 1.8, c); P.s(x - 1, y - 1, lite(c, .5)); } P.r(8, 3, 2, 2, '#7a5236'); P.e(12, 4, 2, 1.2, l); break;
      case 'millo': P.e(9, 9, 3, 6, c); for (let y = 4; y < 14; y += 2) for (const x of [7, 9, 11]) P.s(x, y, dark(c, .2)); P.l(5, 15, 5, 8, l, 2); P.l(12, 15, 13, 8, l, 2); break;
      case 'tomate': P.e(9, 10, 5.4, 4.8, c); P.e(7, 8, 1.8, 1.2, lite(c, .5)); P.r(7, 5, 5, 1, l); P.r(9, 3, 1, 3, l); break;
      case 'platano': P.l(4, 6, 7, 12, c, 3); P.l(7, 12, 13, 13, c, 3); P.r(4, 4, 2, 2, '#7a5236'); P.l(5, 7, 8, 11, lite(c, .5)); break;
      case 'sandia': P.e(9, 8, 7, 7, '#2f8a4a', (x, y) => y >= 8); P.e(9, 8, 5.6, 5.4, '#ef5a5a', (x, y) => y >= 8); for (const [x, y] of [[6, 10], [9, 11], [12, 10]]) P.s(x, y, INK); break;
      case 'berros': for (const [x, y] of [[6, 7], [11, 6], [8, 10], [12, 10], [5, 11]]) P.e(x, y, 2.4, 1.8, y > 8 ? l : c); P.r(8, 12, 2, 4, dark(l)); break;
      case 'name': P.e(8, 10, 5.4, 4, c); for (const x of [4, 7, 10]) P.l(x, 7, x + 1, 13, dark(c, .25)); P.l(13, 7, 15, 4, l, 2); break;
      case 'calabaza': P.e(9, 10, 6.6, 5, c); P.e(9, 10, 2.6, 5, lite(c, .25)); P.r(8, 3, 2, 3, '#5a7a3a'); P.l(5, 7, 5, 13, dark(c, .18)); P.l(13, 7, 13, 13, dark(c, .18)); break;
      case 'seta': P.r(7, 9, 4, 6, '#eef4fb'); P.e(9, 8, 6.4, 5, c, (x, y) => y <= 9); P.r(5, 6, 2, 1, '#dff0ff'); P.r(10, 5, 2, 1, '#dff0ff'); break;
      case 'te': P.e(6, 9, 3, 2, l); P.e(12, 7, 3, 2, c); P.e(9, 12, 3, 2, l); P.l(9, 15, 9, 6, dark(l)); break;
      default: P.l(9, 16, 9, 9, dark(l)); P.e(6, 13, 2, 1.2, l); for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [2, -2], [-2, 2]]) P.e(9 + a, 7 + b, 1.6, 1.6, c); P.e(9, 7, 1.4, 1.4, '#ffd45e'); } return; }
    switch (id) {
      case 'hierba': for (const [x, h] of [[5, 7], [7, 10], [9, 8], [11, 11], [13, 7]]) P.l(9, 15, x, 15 - h, h > 9 ? '#8fd45e' : '#5fae4a'); P.r(7, 12, 5, 1, '#e8c36a'); break;
      case 'madera': P.r(2, 9, 13, 5, '#9a6443'); P.r(2, 9, 13, 1, '#c08a5e'); P.e(14, 11, 2, 2.4, '#e8c090'); P.r(4, 5, 11, 4, '#8a5638'); P.r(4, 5, 11, 1, '#b07a50'); P.e(14, 7, 1.6, 2, '#e8c090'); break;
      case 'piedra': P.e(9, 11, 6, 4.4, '#7d7486'); P.e(8, 9, 4.4, 2.8, '#a29aa9'); P.r(6, 8, 3, 1, '#ccc5d0'); break;
      case 'huevo': P.e(9, 10, 4.4, 5.4, '#fbeedb'); P.e(7, 8, 1.4, 2, '#ffffff'); P.e(10, 13, 3, 1.6, '#e6cfb4'); break;
      case 'leche': P.r(5, 6, 8, 10, '#f7fbff'); P.r(6, 3, 6, 3, '#cfe0ea'); P.r(11, 6, 2, 10, '#d5e2ec'); P.r(6, 10, 5, 3, '#7ab0d0'); break;
      case 'lapa': P.e(9, 11, 6, 4, '#8a7a6a', (x, y) => y <= 12); P.l(9, 7, 5, 12, '#c2b096'); P.l(9, 7, 9, 12, '#c2b096'); P.l(9, 7, 13, 12, '#c2b096'); P.r(3, 12, 13, 1, '#e2b48a'); break;
      case 'concha': P.e(9, 9, 6, 5.6, '#f7c9b4', (x, y) => y <= 11); for (const x of [4, 7, 11, 14]) P.l(9, 14, x, 5, '#e08f7c'); P.r(7, 13, 4, 2, '#e08f7c'); break;
      case 'mora': for (const [x, y] of [[7, 8], [10, 8], [6, 11], [9, 11], [12, 11], [8, 13], [11, 13]]) { P.e(x, y, 1.6, 1.6, '#6a2f7a'); P.s(x - 1, y - 1, '#b070c0'); } P.r(8, 4, 3, 2, '#5fae4a'); break;
      case 'laurel': P.l(9, 16, 9, 3, '#5a7a3a'); for (const [x, y] of [[6, 12], [12, 10], [6, 7], [12, 5]]) P.e(x, y, 2.8, 1.5, y % 2 ? '#3f8f4c' : '#5fae5a'); break;
      case 'coral': P.l(9, 16, 9, 8, '#ff7f7a', 2); P.l(9, 11, 4, 5, '#ff7f7a', 2); P.l(10, 10, 14, 4, '#ff7f7a', 2); P.l(9, 8, 9, 3, '#ffa79a', 2); break;
      case 'ambar': P.e(9, 9, 5, 6, '#f0982e'); P.e(8, 7, 2.6, 3, '#ffd37a'); P.r(9, 10, 2, 2, '#7a4a1a'); break;
      case 'obsid': P.l(9, 2, 4, 14, '#3a3150', 3); P.l(9, 3, 13, 13, '#2a2340', 3); P.r(6, 8, 7, 7, '#33294a'); P.l(9, 4, 6, 12, '#8a7ac0'); break;
      case 'perla': P.e(9, 9, 5.4, 5.4, '#e8ecfa'); P.e(7, 7, 2, 2, '#ffffff'); P.e(11, 12, 2.4, 1.6, '#c3b8e8'); break;
      case 'malvasia': P.r(7, 2, 3, 5, '#5a2f5e'); P.r(5, 7, 7, 9, '#7a3f84'); P.r(5, 10, 7, 3, '#fff0d0'); P.r(6, 7, 1, 9, '#b070b8'); break;
      case 'queso': P.r(3, 8, 12, 6, '#ffd66a'); P.r(3, 6, 12, 2, '#d8893a'); P.e(7, 11, 1.2, 1, '#e0a83a'); P.e(12, 12, 1, 1, '#e0a83a'); break;
      case 'bizcocho': P.r(3, 9, 12, 6, '#e8b25e'); P.r(3, 7, 12, 3, '#fff0d0'); P.r(5, 6, 2, 2, '#ffdb4a'); P.r(10, 6, 2, 2, '#ffdb4a'); P.r(3, 12, 12, 1, '#c98a3e'); break;
      case 'gofio': P.e(9, 11, 6, 4, '#c99a5e'); P.e(8, 9, 4, 2, '#e6c088'); P.r(4, 14, 11, 1, '#f3efe4'); break;
      default: { const c = { mojo: ['#e2553a', '#e6c088'], caldo: ['#e8b86a', '#8fb8cf'], potaje: ['#5a9a4a', '#b8e08a'], tisana: ['#a88be0', '#e8dcff'] }[id] || ['#c99a5e', '#fff']; P.e(9, 9, 7, 6, '#4f7f9e', (x, y) => y >= 9); P.e(9, 9, 6.6, 2.4, c[0]); P.r(6, 8, 2, 1, c[1]); P.r(10, 9, 2, 1, c[1]); P.r(7, 14, 5, 1, '#3a6280'); P.s(7, 4, '#ffffff'); P.s(8, 3, '#ffffff'); P.s(11, 5, '#ffffff'); } }
  });
}
// ---------- Edificios ----------
function house(w, h, o) { // casa canaria: muro encalado, teja y madera
  const WW = w * 16 + 6, HH = h * 16 + 12;
  return mk(WW, HH, (P) => {
    const wy = Math.round(HH * .46), x0 = 4, x1 = WW - 4;
    P.r(x0, wy, x1 - x0, HH - wy - 1, o.wall); P.r(x0, HH - 5, x1 - x0, 4, dark(o.wall, .35)); P.r(x1 - 4, wy, 4, HH - wy - 5, dark(o.wall, .1));
    for (let i = 0; i < w * 5; i++) P.r(x0 + hash(i, w, 5) * (x1 - x0 - 3), wy + 4 + hash(i, w, 6) * (HH - wy - 12), 2, 1, dark(o.wall, .07));
    for (let y = 2; y < wy + 3; y++) { const q = Math.max(0, Math.round((8 - y) * .5)); P.r(1 + q, y, WW - 2 - q * 2, 1, (y % 5 === 4) ? dark(o.roof, .28) : y % 5 === 0 ? lite(o.roof, .2) : o.roof); }
    for (let y = 2; y < wy + 2; y += 5) for (let x = 2 + (y % 2) * 2; x < WW - 2; x += 5) P.r(x, y, 1, 4, dark(o.roof, .2));
    P.r(1, wy + 2, WW - 2, 1, dark(o.roof, .45)); P.r(x0, wy + 3, x1 - x0, 2, dark(o.wall, .22));
    const dx = o.door * 16 + 6, dy = HH - 19; P.r(dx - 1, dy - 1, 13, 18, dark(o.wood, .3)); P.r(dx, dy, 11, 17, o.wood); P.r(dx + 5, dy, 1, 17, dark(o.wood, .25)); P.r(dx + 8, dy + 8, 1, 2, '#ffd45e');
    for (const wx of o.win) { P.r(wx - 3, dy, 3, 9, o.wood); P.r(wx + 8, dy, 3, 9, o.wood); P.r(wx, dy, 8, 9, '#5f86a8'); P.r(wx, dy, 8, 1, dark(o.wood, .2)); P.r(wx + 3, dy, 1, 9, '#e9e2d0'); P.r(wx, dy + 4, 8, 1, '#e9e2d0'); P.r(wx + 1, dy + 1, 2, 2, '#bfe0f0'); P.r(wx - 2, dy + 9, 12, 2, dark(o.wood, .1)); P.r(wx, dy + 8, 2, 1, '#ef5b6c'); P.r(wx + 5, dy + 8, 2, 1, '#ffc93c'); }
    if (o.chim) { P.r(WW - 14, 0, 6, 8, dark(o.wall, .12)); P.r(WW - 15, 0, 8, 2, o.roof); }
    if (o.sign) { P.r(dx - 3, dy - 10, 17, 7, '#8a5638'); P.r(dx - 2, dy - 9, 15, 5, '#c08a5e'); o.sign(P, dx + 5, dy - 7); }
    if (o.awn) for (let i = 0; i < 6; i++) P.r(dx - 7 + i * 4, dy - 2, 4, 5 - (i % 2 ? 0 : 1), i % 2 ? '#fff4e2' : o.awn);
  });
}
const BSPR = () => ({
  casa: house(4, 3, { wall: '#fff3df', roof: '#cf5f3f', wood: '#3f7f6a', door: 2, win: [10], chim: 1 }),
  venta: house(5, 3, { wall: '#ffd98a', roof: '#c2543c', wood: '#7a4a34', door: 2, win: [10, 62], awn: '#e0553f', sign: (P, x) => { } }),
  taller: house(4, 3, { wall: '#e7efe9', roof: '#5b6f86', wood: '#8a5638', door: 1, win: [44], chim: 1 }),
  establo: house(4, 3, { wall: '#f7cdb4', roof: '#b5583f', wood: '#4a6f94', door: 1, win: [44] }),
  faro: mk(56, 104, (P) => { for (let y = 26; y < 100; y++) { const q = 9 + (y - 26) * .13; const band = Math.floor((y - 26) / 15) % 2; const c = band ? '#d9503f' : '#fff6e6'; P.r(27 - q, y, q * 2, 1, c); P.r(27 + q * .35, y, q * .65, 1, dark(c, .16)); } P.r(13, 23, 28, 4, '#4a4152'); P.r(17, 10, 20, 13, '#ffe9a0'); P.r(17, 10, 2, 13, '#4a4152'); P.r(35, 10, 2, 13, '#4a4152'); P.r(26, 10, 2, 13, '#4a4152'); P.e(27, 9, 11, 7, '#d9503f', (x, y) => y < 10); P.r(26, 0, 2, 3, '#4a4152'); P.r(22, 84, 11, 16, '#7a4a34'); P.r(23, 85, 9, 15, '#99623f'); P.r(24, 52, 6, 8, '#5f86a8'); }),
  choza: mk(56, 62, (P) => { P.e(28, 44, 21, 14, '#d8bb8e'); P.r(8, 36, 41, 16, '#d8bb8e'); for (let y = 2; y < 38; y++) { const q = Math.min(26, 3 + y * .66); for (let x = -q; x < q; x++) P.s(28 + x, y, hash(x | 0, y, 9) < .3 ? '#8f7a3e' : hash(x | 0, y, 8) < .3 ? '#d6be6c' : '#b59a50'); } P.r(22, 40, 12, 18, '#5d438f'); P.r(23, 41, 10, 17, '#7a5ab0'); P.r(12, 42, 7, 7, '#5f86a8'); P.r(38, 42, 7, 7, '#5f86a8'); for (const [x, y] of [[8, 34], [16, 37], [40, 36], [48, 33]]) { P.r(x, y, 2, 2, '#a05ae0'); P.s(x + 1, y + 2, '#4f8a5a'); } }),
  cabana: mk(54, 44, (P) => { for (let y = 2; y < 24; y++) { const q = Math.min(25, 12 + y * .8); P.r(27 - q, y, q * 2, 1, y % 5 === 0 ? '#2d6a8a' : '#3f8fae'); } P.r(27, 1, 1, 23, '#8fd0e0'); P.r(5, 24, 44, 17, '#c08a5e'); for (let x = 5; x < 49; x += 6) P.r(x, 24, 1, 17, '#8a5638'); P.r(22, 26, 11, 15, '#5f3d2a'); P.r(38, 28, 7, 6, '#5f86a8'); P.e(12, 32, 4, 4, '#ffffff'); P.e(12, 32, 2, 2, '#e0553f'); }),
});
const VOLCANO = () => mk(150, 128, (P) => {
  const cx = 75; for (let y = 8; y < 126; y++) { const t = (y - 8) / 118, q = 16 + 56 * Math.pow(t, 1.15);
    for (let x = Math.floor(-q); x < q; x++) { const n = Math.sin(x * .22 + Math.sin(y * .07) * 3) + Math.sin(x * .09 - y * .05) * .8 + hash(x, y >> 1, 4) * .7; const side = x / q; const edge = q - Math.abs(x) < 2 + hash(y, x > 0 ? 1 : 2, 3) * 4; if (edge && hash(x, y, 1) < .5 && q - Math.abs(x) < 2) continue;
      let c = n + side * 1.6 > 1 ? '#5c4a5e' : n + side * 1.6 > -.2 ? '#77617a' : '#957c92'; if (y < 34 + n * 5) c = n + side > .7 ? '#cbbfd6' : '#fdf3ee'; if (y > 104 + n * 6 && hash(x, y, 2) < .75) c = side > .2 ? '#467f48' : '#5da352'; P.s(cx + x, y, c); } }
  P.e(cx, 10, 15, 4.6, '#4a3448'); P.e(cx, 11, 12, 3, '#ff8a4a'); P.e(cx, 12, 8, 1.6, '#ffd37a');
});
// ---------- Jasconia ----------
const SK = { b: '#5f9f86', d: '#3f7a6a', l: '#86c4a0', ll: '#b5e2b8' };
const scaleEdge = (x, y, w = 11, h = 7) => { const q = Math.floor(y / h), u = (((x + (q % 2) * (w >> 1)) % w) + w) % w - (w >> 1), v = ((y % h) + h) % h; return v === Math.round((h - 1) - u * u * (h - 2) / ((w / 2) ** 2)); };
function skinTex(P, x0, y0, w, h, test) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (!test(x, y)) continue; const big = hash(Math.floor(x / 22), Math.floor(y / 18), 2); if (scaleEdge(x, y) && big < .62 && hash(x, y, 3) < .85) P.s(x, y, mix(SK.b, SK.d, .75)); else if (big < .3 && hash(x, y, 5) < .12) P.s(x, y, SK.l); } }
const HEADS = () => ['open', 'half', 'shut', 'happy'].map((m) => mk(124, 104, (P) => {
  const cx = 62, cy = 52; const inside = (x, y) => ((x - cx) / 50) ** 2 + ((y - cy) / 42) ** 2 < .9;
  P.e(cx, cy + 18, 34, 32, SK.d); P.e(cx, cy, 50, 42, SK.d); P.e(cx - 2, cy - 3, 47, 38, SK.b); P.e(cx - 8, cy - 14, 34, 20, SK.l);
  skinTex(P, 12, 10, 100, 84, inside); P.e(cx, cy + 20, 32, 19, '#a9d6ac'); P.e(cx - 3, cy + 17, 26, 13, '#c6e8bf');
  P.r(cx - 7, cy + 11, 3, 2, SK.d); P.r(cx + 5, cy + 11, 3, 2, SK.d);
  for (let i = -20; i <= 20; i++) P.r(cx + i, cy + 27 - Math.round((i * i) / (m === 'happy' ? 55 : 95)), 1, 2, '#2f5a50'); if (m === 'happy') { P.e(cx - 27, cy + 14, 5, 3, '#ef9a8a'); P.e(cx + 27, cy + 14, 5, 3, '#ef9a8a'); }
  for (const s of [-1, 1]) { const ex = cx + s * 29, ey = cy - 2; P.e(ex, ey, 14, 14, SK.d); if (m === 'open' || m === 'half') { P.e(ex, ey, 11, 11, '#fff8e8'); P.e(ex - s * 2, ey + 1, 7.6, 8.4, '#3a7f52'); P.e(ex - s * 2, ey + 1, 5, 6.2, '#1b2a33'); P.e(ex - s * 2 - 2, ey - 3, 2.4, 2.4, '#ffffff'); P.r(ex - s * 2 + 2, ey + 4, 2, 2, '#9fd8c0'); if (m === 'half') { P.e(ex, ey, 11.6, 11.6, SK.b, (x, y) => y < ey); P.r(ex - 11, ey, 23, 1, '#2f5a50'); } } else { P.e(ex, ey, 11.6, 11.6, SK.b); for (let i = -9; i <= 9; i++) P.r(ex + i, ey + (m === 'happy' ? -3 + Math.round(i * i / 12) : 4 - Math.round(i * i / 16)), 1, 2, '#2f5a50'); } }
  // musgo, flores y un arbolito en la coronilla
  for (let i = 0; i < 170; i++) { const a = hash(i, 1, 1) * 6.28, q = Math.sqrt(hash(i, 2, 1)), x = cx + Math.cos(a) * q * 30, y = 17 + Math.sin(a) * q * 8; P.r(x, y, 3, 2, hash(i, 3, 1) < .5 ? '#6fb84e' : '#8fd05e'); } for (const [x, y, c] of [[44, 16, '#ffd45e'], [52, 21, '#ffffff'], [76, 18, '#ff9ab0'], [84, 14, '#ffd45e'], [66, 23, '#ffffff']]) { P.r(x, y, 2, 2, c); }
  P.r(60, 6, 3, 9, '#7b4b33'); blob(P, 61, 6, 7, 5, '#4aa253', 9);
}));
const FLIPPER = () => mk(92, 74, (P) => { // aleta izquierda delantera
  const test = (x, y) => { const u = (x - 46) * .82 + (y - 37) * .57, v = -(x - 46) * .57 + (y - 37) * .82; return (u / 44) ** 2 + ((v + u * u * .004) / (15 + u * .12)) ** 2 < 1; };
  for (let y = 0; y < 74; y++) for (let x = 0; x < 92; x++) if (test(x, y)) P.s(x, y, test(x - 1, y - 4) ? SK.b : SK.l); skinTex(P, 0, 0, 92, 74, (x, y) => test(x, y) && test(x + 2, y + 2));
  for (let y = 0; y < 74; y++) for (let x = 0; x < 92; x++) if (test(x, y) && !test(x + 1, y + 4)) P.s(x, y, SK.d);
}, '#264f5c');
// ---------- Animales ----------
const HEN = () => { const f = (k) => mk(18, 18, (P) => { P.e(8, 11, 5, 4, '#fff4e2'); P.e(7, 12, 3, 2, '#e6d2b4'); P.e(12, 7, 2.8, 2.8, '#fff4e2'); P.r(12, 3, 2, 2, '#e2402f'); P.r(15, 7, 2, 1, '#f2a03c'); P.s(13, 7, INK); P.r(14, 9, 1, 2, '#e2402f'); P.r(2, 7, 2, 4, '#e6d2b4'); P.r(7 + k, 15, 1, 2, '#f2a03c'); P.r(10 - k, 15, 1, 2, '#f2a03c'); }); return [f(0), f(1)]; };
const GOAT = () => { const f = (k) => mk(24, 22, (P) => { P.e(10, 11, 7, 4.4, '#c79a6c'); P.e(9, 10, 5, 2.6, '#e2bb90'); P.r(14, 5, 6, 6, '#c79a6c'); P.r(19, 7, 2, 3, '#f2dcc0'); P.r(14, 1, 1, 4, '#6b5a4a'); P.r(17, 1, 1, 4, '#6b5a4a'); P.s(18, 7, INK); P.r(12, 5, 2, 2, '#9a7048'); P.r(18, 11, 1, 3, '#f2dcc0'); for (const [x, q] of [[5, k], [8, -k], [12, k], [15, -k]]) P.r(x + q, 14, 2, 6, '#9a7048'); P.r(2, 8, 2, 3, '#e2bb90'); }); return [f(0), f(1)]; };
const BOAT = (c) => mk(56, 58, (P) => { P.r(27, 4, 2, 38, '#7a4a34'); for (let y = 6; y < 34; y++) { const q = Math.round(3 + (y - 6) * .7); P.r(29, y, q, 1, y % 7 === 0 ? dark(c, .2) : c); P.r(27 - Math.round(q * .5), y, Math.round(q * .5), 1, lite(c, .25)); } for (let y = 40; y < 54; y++) { const q = 24 - Math.max(0, (y - 44)) * 1.1; P.r(28 - q, y, q * 2, 1, y < 43 ? '#c08a5e' : y % 4 === 0 ? '#6b3f2a' : '#8a5638'); } P.r(30, 1, 7, 4, '#ffd45e'); });
const FENCE = () => mk(18, 18, (P) => { P.r(3, 5, 3, 11, '#a8744c'); P.r(12, 5, 3, 11, '#a8744c'); P.r(1, 8, 16, 2, '#c08a5e'); P.r(1, 12, 16, 2, '#c08a5e'); P.r(3, 5, 1, 11, '#d6a878'); P.r(12, 5, 1, 11, '#d6a878'); });
const CRATE = () => mk(18, 20, (P) => { P.r(2, 6, 14, 12, '#a8744c'); P.r(2, 6, 14, 2, '#d6a878'); P.r(2, 11, 14, 1, '#7a4f34'); P.r(2, 15, 14, 1, '#7a4f34'); P.r(3, 3, 5, 3, '#ef5236'); P.r(9, 2, 4, 4, '#ffd34d'); P.r(12, 4, 3, 2, '#6cb04a'); });
const TROUGH = () => mk(18, 16, (P) => { P.r(1, 6, 16, 7, '#8a5638'); P.r(1, 6, 16, 2, '#c08a5e'); P.r(2, 13, 2, 2, '#6b3f2a'); P.r(14, 13, 2, 2, '#6b3f2a'); });
const BOTTLE = () => mk(18, 18, (P) => { P.r(7, 3, 3, 3, '#c08a5e'); P.r(6, 6, 6, 9, '#6fc0a8'); P.r(7, 8, 4, 5, '#fff0d0'); P.r(6, 6, 1, 9, '#c0f0dc'); });

const A = {}; // almacén de sprites
function buildArt() {
  A.trees = TREES(); A.rocks = ROCKS(); A.weed = WEED(); A.crop = {}; A.icon = {}; for (const c in CROPS) A.crop[c] = cropSprites(c); for (const i in ITEMS) A.icon[i] = icon(i);
  A.b = BSPR(); A.volc = VOLCANO(); A.heads = HEADS(); const f = FLIPPER(); A.flip = [f, flip(f)]; const v = (c) => { const o = cv(c.width, c.height), g = cx2(o); g.translate(0, c.height); g.scale(1, -1); g.drawImage(c, 0, 0); return o; }; A.flip.push(v(A.flip[0]), v(A.flip[1]));
  A.hen = HEN().flatMap((c) => [c, flip(c)]); A.goat = GOAT().flatMap((c) => [c, flip(c)]); A.boat = {}; for (const k in FAM) A.boat[k] = BOAT(FAM[k].color); A.fence = FENCE(); A.crate = CRATE(); A.trough = TROUGH(); A.bottle = BOTTLE();
  A.npc = {}; for (const k in NLOOK) A.npc[k] = charFrames(NLOOK[k]); A.look = LOOKS.map(charFrames); A.url = {};
  A.ground = bakeGround();
}
const iconURL = (id) => A.url[id] || (A.url[id] = A.icon[id].toDataURL());
function faceURL(fr) { const c = cv(18, 15); cx2(c).drawImage(fr.down[0], 0, 0); return c.toDataURL(); }
// ---------- Suelo ----------
function bakeGround() {
  const w = W * 16, h = H * 16, c = cv(w, h), g = cx2(c), im = g.createImageData(w, h), d = im.data, tm = new Uint8Array(w * h);
  const n2 = (x, y, s, k) => { const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, sm = (t) => t * t * (3 - 2 * t), U = sm(u), V = sm(v); return (hash(ix, iy, k) * (1 - U) + hash(ix + 1, iy, k) * U) * (1 - V) + (hash(ix, iy + 1, k) * (1 - U) + hash(ix + 1, iy + 1, k) * U) * V; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const base = terr(x >> 4, y >> 4); let t = base;
    if (![T.FIELD, T.LOW, T.PIER].includes(base)) { const wx = x + (n2(x, y, 7, 11) - .5) * 11, wy = y + (n2(x, y, 7, 12) - .5) * 11; const q = terr(Math.floor(wx / 16), Math.floor(wy / 16)); t = [T.FIELD, T.LOW, T.PIER].includes(q) ? base : q; }
    tm[y * w + x] = t;
  }
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : tm[y * w + x];
  const pal = { [T.SAND]: ['#f3dca0', '#e9cc8a', '#fbeabb'], [T.GRASS]: ['#7cc255', '#6cb34c', '#92d264'], [T.PATH]: ['#dcb87e', '#cfa86c', '#e9cb96'], [T.PLAZA]: ['#d9c4ae', '#c7b09a', '#e8d8c6'], [T.SKIN]: [SK.b, SK.d, SK.l], [T.FIELD]: ['#a87648', '#9a6a3f', '#b98757'], [T.LOW]: ['#9c7350', '#8e6646', '#ad8560'], [T.PIER]: ['#b98455', '#99683f', '#d3a273'], [T.ROCK]: ['#8d8494', '#6f6676', '#a29aa9'] };
  for (const k in pal) pal[k] = pal[k].map(hex2);
  const put = (i, c3, a = 255) => { d[i] = c3[0]; d[i + 1] = c3[1]; d[i + 2] = c3[2]; d[i + 3] = a; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = tm[y * w + x], i = (y * w + x) * 4; if (t === T.DEEP) continue;
    const r = hash(x, y, 21), n = n2(x, y, 22, 13);
    if (t === T.SHALLOW) { // placas del caparazón bajo el agua
      const a = Math.atan2(y - 512, x - 328), rr = Math.hypot((x - 328) / 272, (y - 504) / 304), pl = Math.abs(((a * 11 / Math.PI) % 1 + 1) % 1 - .5) > .455 || Math.abs(rr - 1.075) < .006; const land = at(x - 3, y) > 1 || at(x + 3, y) > 1 || at(x, y - 3) > 1 || at(x, y + 3) > 1;
      if (land && r < .9) put(i, [226, 248, 240], 190); else put(i, pl ? [38, 92, 92] : n > .55 ? [98, 176, 150] : [82, 158, 142], pl ? 150 : 125); continue; }
    const p = pal[t]; let col = n > .62 ? p[2] : n < .34 ? p[1] : p[0];
    if (t === T.GRASS) { if (r < .02) col = p[1]; else if (r > .985) col = p[2]; if (at(x, y + 1) !== T.GRASS && at(x, y + 1) !== t) col = [70, 128, 62]; else if (at(x, y + 2) !== T.GRASS) col = [88, 152, 70]; }
    else if (t === T.SAND) { if (r < .03) col = p[1]; if (at(x, y - 1) === T.GRASS || at(x, y - 2) === T.GRASS) col = [214, 180, 118]; if (at(x, y + 2) <= T.SHALLOW || at(x + 2, y) <= T.SHALLOW || at(x - 2, y) <= T.SHALLOW) col = [216, 188, 130]; }
    else if (t === T.PATH) { if (r < .05) col = p[1]; if (at(x, y - 1) === T.GRASS || at(x - 1, y) === T.GRASS || at(x + 1, y) === T.GRASS) col = [190, 148, 92]; }
    else if (t === T.PLAZA) { const by = Math.floor(y / 6), bx = (x + (by % 2) * 5) % 10; col = y % 6 === 0 || bx === 0 ? [176, 152, 132] : hash(Math.floor((x + (by % 2) * 5) / 10), by, 7) < .3 ? p[2] : hash(Math.floor((x + (by % 2) * 5) / 10), by, 8) < .3 ? p[1] : p[0]; }
    else if (t === T.SKIN) { const ed = Math.min(...[1, 2, 3, 4, 5].map((k) => at(x - k, y) !== T.SKIN || at(x + k, y) !== T.SKIN ? k : 9)); col = ed < 3 ? p[1] : n > .58 && r < .9 ? p[2] : p[0]; if (scaleEdge(x, y) && ed > 2) col = hex2(mix(SK.b, SK.d, .7)); else if (scaleEdge(x, y - 1) && ed > 2 && r < .7) col = hex2(mix(SK.b, SK.l, .7)); }
    else if (t === T.PIER) { col = y % 6 === 5 ? hex2('#7a4f34') : y % 6 === 0 ? p[2] : r < .1 ? p[1] : p[0]; if (at(x - 1, y) !== T.PIER || at(x + 1, y) !== T.PIER) col = hex2('#6b3f2a'); }
    else if (t === T.FIELD || t === T.LOW) { col = r < .08 ? p[1] : r > .95 ? p[2] : p[0]; if (n > .66 && r > .7) col = [122, 160, 78]; const f = t === T.FIELD ? UP : LOWF, X = f.x * 16, Y = f.y * 16, X1 = X + f.w * 16 - 1, Y1 = Y + f.h * 16 - 1; if (x < X + 2 || x > X1 - 2 || y < Y + 2) col = t === T.FIELD ? hex2('#8a7f86') : hex2('#7f8f96'); if (y > Y1 - 3) col = y > Y1 - 1 ? hex2('#5f5560') : hash(x >> 3, 1, 2) < .5 ? hex2('#a59aa0') : hex2('#8a7f86'); }
    put(i, col);
  }
  g.putImageData(im, 0, 0);
  // detalles sueltos
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = terr(x, y), q = hash(x, y, 31), px = x * 16 + 3 + Math.floor(hash(x, y, 32) * 9), py = y * 16 + 3 + Math.floor(hash(x, y, 33) * 9); if (STATIC.has(key(x, y))) continue;
    if (t === T.GRASS && q < .34) { g.fillStyle = '#5da347'; g.fillRect(px, py, 1, 3); g.fillRect(px + 2, py + 1, 1, 2); g.fillRect(px - 2, py + 1, 1, 2); }
    else if (t === T.GRASS && q > .86) { const c2 = ['#ffffff', '#ffd45e', '#ff9ab0', '#c9a4f0'][Math.floor(hash(x, y, 34) * 4)]; for (const [a, b] of [[0, 0], [5, 2], [2, 6]]) { g.fillStyle = '#4f9a42'; g.fillRect(px + a, py + b + 1, 1, 2); g.fillStyle = c2; g.fillRect(px + a - 1, py + b, 3, 1); g.fillRect(px + a, py + b - 1, 1, 1); } }
    else if (t === T.SAND && q < .1) { g.fillStyle = '#d3b278'; g.fillRect(px, py, 3, 1); g.fillRect(px + 1, py + 2, 4, 1); } else if (t === T.SAND && q > .95) { g.fillStyle = '#fff'; g.fillRect(px, py, 2, 1); g.fillStyle = '#ff9a8a'; g.fillRect(px, py + 1, 2, 1); } }
  return c;
}
