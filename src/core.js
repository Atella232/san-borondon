// ================= Reglas del juego (sin dibujo: se pueden simular) =================
const W = 40, H = 58, DAY0 = 360, DAYEND = 1440, MIN_REAL = 14 / 60; // 1 hora de juego = 14 s
const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, FIELD: 4, LOW: 5, PATH: 6, ROCK: 7, PLAZA: 8, PIER: 9, SKIN: 10 };
const inR = (x, y, a, b, w, h) => x >= a && y >= b && x < a + w && y < b + h;
const key = (x, y) => x + ',' + y;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hash = (x, y, s = 0) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0; n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const UP = { x: 13, y: 29, w: 14, h: 6 }, LOWF = { x: 13, y: 37, w: 14, h: 5 };
const CORRAL = { x: 28, y: 30, w: 7, h: 5 };
const BUILD = [
  { id: 'casa',  x: 8,  y: 26, w: 4, h: 3, door: [10, 29], name: 'Tu casa' },
  { id: 'venta', x: 14, y: 20, w: 5, h: 3, door: [16, 23], name: 'La venta' },
  { id: 'taller', x: 23, y: 20, w: 4, h: 3, door: [24, 23], name: 'Taller' },
  { id: 'faro',  x: 6,  y: 21, w: 3, h: 3, door: [7, 24], name: 'Faro' },
  { id: 'choza', x: 29, y: 16, w: 3, h: 3, door: [30, 19], name: 'Choza de Idaira' },
  { id: 'establo', x: 30, y: 25, w: 4, h: 3, door: [31, 28], name: 'Casa de Guacimara' },
  { id: 'cabana', x: 24, y: 44, w: 3, h: 2, door: [25, 46], name: 'Cabaña de Airam' },
];
const VOLC = { x: 9, y: 14, w: 8, h: 5 };
const POINTS = { cajon: [12, 29], comedero: [29, 31], cabeza: [20, 8] };
const TERR = (() => {
  const g = Array.from({ length: H }, () => new Array(W).fill(T.DEEP));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.atan2(y - 32, x - 20);
    const d = Math.hypot((x + .5 - 20.5) / 17, (y + .5 - 31.5) / 19) + .025 * Math.sin(a * 5 + 1) + .02 * Math.sin(a * 9);
    g[y][x] = d < .87 ? T.GRASS : d < 1 ? T.SAND : d < 1.14 ? T.SHALLOW : T.DEEP;
  }
  const fill = (x, y, w, h, t) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = t; };
  fill(18, 8, 5, 5, T.SKIN);
  fill(20, 13, 1, 24, T.PATH); fill(18, 23, 5, 4, T.PLAZA); fill(15, 24, 11, 2, T.PLAZA); fill(20, 13, 1, 10, T.PATH);
  fill(7, 24, 11, 1, T.PATH); fill(26, 24, 6, 1, T.PATH); fill(30, 19, 1, 6, T.PATH); fill(31, 24, 1, 5, T.PATH);
  fill(10, 27, 11, 1, T.GRASS); fill(10, 29, 1, 1, T.PATH); fill(12, 27, 1, 16, T.PATH); fill(12, 28, 16, 1, T.PATH); fill(12, 35, 16, 2, T.PATH); fill(27, 28, 1, 15, T.PATH);
  fill(12, 42, 16, 1, T.PATH); fill(10, 29, 3, 1, T.PATH); fill(20, 26, 1, 3, T.PATH); fill(20, 43, 1, 4, T.PATH); fill(27, 28, 5, 1, T.PATH);
  fill(UP.x, UP.y, UP.w, UP.h, T.FIELD); fill(LOWF.x, LOWF.y, LOWF.w, LOWF.h, T.LOW);
  fill(20, 48, 2, 8, T.PIER);
  return g;
})();
const STATIC = (() => { // casillas que no se pisan nunca
  const s = new Set();
  for (const b of BUILD) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) s.add(key(x, y));
  for (let y = VOLC.y; y < VOLC.y + VOLC.h; y++) for (let x = VOLC.x; x < VOLC.x + VOLC.w; x++) s.add(key(x, y));
  s.add(key(...POINTS.cajon)); s.add(key(...POINTS.comedero));
  for (let x = CORRAL.x; x < CORRAL.x + CORRAL.w; x++) { if (x !== 31) s.add(key(x, CORRAL.y - 1)); s.add(key(x, CORRAL.y + CORRAL.h)); }
  for (let y = CORRAL.y - 1; y <= CORRAL.y + CORRAL.h; y++) { s.add(key(CORRAL.x + CORRAL.w, y)); if (y >= CORRAL.y) s.add(key(CORRAL.x, y)); }
  return s;
})();
const terr = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T.DEEP : TERR[y][x];
const isWater = (x, y) => terr(x, y) <= T.SHALLOW;
const isField = (x, y) => { const t = terr(x, y); return t === T.FIELD || t === T.LOW; };

let S = null; // estado de la partida
const rnd = () => { S.rng = (Math.imul(S.rng, 1664525) + 1013904223) >>> 0; return S.rng / 4294967296; };
const ri = (n) => Math.floor(rnd() * n), pick = (a) => a[ri(a.length)];

function newGame(look, name) {
  S = {
    v: 1, rng: (Date.now() ^ 0x5bd1e995) >>> 0, name: name || 'Tú', look: look || 0, day: 1, t: DAY0, money: 120, en: 100, maxEn: 100,
    p: { x: 10.5, y: 30.4, dir: 'down' }, inv: {}, sel: null, tiles: {}, objs: {},
    beast: { mood: 55, craving: 'papa', petted: 0, fed: 0, warn: 0, awake: 0 },
    sea: { x: 4, y: 4, stay: 0, seen: { '4,4': 1 }, silbo: null, silboDay: -9, rainDay: -9 },
    shells: {}, npc: {}, tools: { regadera: 0, azada: 0, zurron: 0, cana: 0, hacha: 0, acequia: 0, botas: 0, cama: 0 },
    animals: [], trough: 0, rip: 0, fish: {}, bottles: 0, recipes: ['gofio', 'mojo'], ship: {}, step: 0, flags: {}, event: null, end: null,
    stats: { harvest: 0, earned: 0, fish: 0, steps: 0, cooked: 0, gifts: 0, play: 0 }, log: [],
  };
  for (const id in NPCS) S.npc[id] = { pts: 0, met: 0, talk: 0, gift: 0, ev: 0, rq: 0, active: null, next: id === 'nauzet' ? 4 : 2 + ri(3), rnd: null };
  // vegetación inicial
  for (let y = 9; y < 47; y++) for (let x = 2; x < 38; x++) {
    if (!freeSpot(x, y)) continue;
    const h = hash(x, y, 7), forest = inR(x, y, 22, 13, 14, 11), rocky = inR(x, y, 5, 13, 14, 8);
    if (forest && h < .30) S.objs[key(x, y)] = { k: 'tree', v: ri(3) };
    else if (rocky && h < .20) S.objs[key(x, y)] = { k: 'rock', v: ri(2) };
    else if (!forest && !rocky && terr(x, y) === T.GRASS && h < .05) S.objs[key(x, y)] = { k: 'tree', v: ri(3) };
    else if (h > .90 && terr(x, y) === T.GRASS) S.objs[key(x, y)] = { k: 'weed' };
  }
  for (let y = 0; y < UP.h; y++) for (let x = 0; x < UP.w; x++) { // el bancal empieza descuidado
    const h = hash(x, y, 3); if (y < 3 && x < 7) continue;
    if (h < .13) S.objs[key(UP.x + x, UP.y + y)] = { k: 'weed' }; else if (h > .93) S.objs[key(UP.x + x, UP.y + y)] = { k: 'rock', v: 0 };
  }
  forage(); return S;
}
function freeSpot(x, y) { // hueco natural donde puede nacer algo
  const t = terr(x, y); if (t !== T.GRASS && t !== T.SAND) return false;
  if (STATIC.has(key(x, y)) || S.objs[key(x, y)]) return false;
  if (inR(x, y, CORRAL.x - 1, CORRAL.y - 2, CORRAL.w + 2, CORRAL.h + 3)) return false;
  for (const b of BUILD) if (inR(x, y, b.x - 1, b.y - 1, b.w + 2, b.h + 3)) return false;
  if (inR(x, y, 7, 29, 6, 3)) return false;
  for (const id in NPCS) for (const [, a, b] of NPCS[id].path) if (Math.abs(a - x) + Math.abs(b - y) <= 1) return false;
  return true;
}
function solid(x, y) {
  const t = terr(x, y); if (t <= T.SHALLOW || t === T.ROCK) return true;
  const k = key(x, y); if (STATIC.has(k)) return true;
  const o = S.objs[k]; return !!o && (o.k === 'tree' || o.k === 'rock');
}
const sea = () => seaAt(S.sea.x, S.sea.y);
const shellAt = (k) => k && k !== 'final' && S.shells[PLACES[k].sea];
const placeHere = () => { for (const k in PLACES) if (PLACES[k].x === S.sea.x && PLACES[k].y === S.sea.y) return k; if (finaleOpen() && S.sea.x === FINALE.x && S.sea.y === FINALE.y) return 'final'; return null; };
const shellCount = () => Object.keys(S.shells).length;
const finaleOpen = () => shellCount() >= 5;
const has = (id, n = 1) => (S.inv[id] || 0) >= n;
const fishTotal = () => Object.keys(FISH).reduce((a, k) => a + (S.inv[k] || 0), 0);
const count = (id) => id === 'pez' ? fishTotal() : (S.inv[id] || 0);
const hasAll = (need) => Object.entries(need).every(([k, n]) => count(k) >= n);
function give(id, n = 1) { S.inv[id] = (S.inv[id] || 0) + n; if (ITEMS[id].kind === 'semilla' && !S.sel) S.sel = id; }
function take(id, n = 1) {
  if (id === 'pez') { for (const k of Object.keys(FISH).sort((a, b) => FISH[a].price - FISH[b].price)) while (n > 0 && has(k)) { take(k); n--; } return; }
  S.inv[id] = (S.inv[id] || 0) - n; if (S.inv[id] <= 0) delete S.inv[id];
  if (S.sel === id && !S.inv[id]) S.sel = Object.keys(S.inv).find((k) => ITEMS[k].kind === 'semilla') || null;
}
const takeAll = (need) => { for (const k in need) take(k, need[k]); };
const itemName = (id) => id === 'pez' ? 'Pescado (cualquiera)' : ITEMS[id].name;

// ---------- Precios ----------
function priceMul(id) { const c = ITEMS[id].kind === 'cosecha' ? ITEMS[id].fam : null; if (!c) return 1; const s = sea(); return s === c ? .7 : (FAM[c].opp === s ? 1.6 : 1); }
const sellPrice = (id) => Math.max(1, Math.round(ITEMS[id].price * priceMul(id)));
function sell(id, n) { n = Math.min(n, S.inv[id] || 0); if (!n) return 0; const m = sellPrice(id) * n; take(id, n); S.money += m; S.stats.earned += m; return m; }
function seedStock() { // semillas de la venta
  const l = [...BASIC_SEEDS]; if (shellCount() >= 1) l.push(...MID_SEEDS); if (shellCount() >= 3) l.push(...TOP_SEEDS); return l;
}
const seedPrice = (c) => CROPS[c].seed;
function buy(id, n, cost) { if (S.money < cost * n) return false; S.money -= cost * n; give(id, n); return true; }

// ---------- Energía y tiempo ----------
const maxEnergy = () => 100 + shellCount() * 10 + S.tools.cama * 30;
function eat(id) { const e = ITEMS[id].e; if (!e || !has(id)) return 0; take(id); const b = S.en; S.en = Math.min(maxEnergy(), S.en + e); return Math.round(S.en - b); }
const timeRate = () => S.shells.sol ? .78 : 1;
const raining = () => sea() === 'lluvia' || S.flags.rainToday === S.day;

// ---------- Rumbo ----------
function pull() { // suma de lo que tira cada planta
  const f = { sol: 0, lluvia: 0, fuego: 0, bruma: 0 };
  for (const k in S.tiles) { const c = S.tiles[k].c; if (c) { const d = CROPS[c.id]; f[d.fam] += d.w * (.35 + .65 * Math.min(1, c.g / d.need)); } }
  const vx = f.fuego - f.lluvia, vy = f.sol - f.bruma;
  return { f, vx, vy, mag: Math.hypot(vx, vy) };
}
const PULL_MIN = 3, PULL_FAST = 26;
const DIRN = { '0,-1': 'norte', '0,1': 'sur', '1,0': 'este', '-1,0': 'oeste', '1,-1': 'nordeste', '1,1': 'sudeste', '-1,-1': 'noroeste', '-1,1': 'sudoeste' };
function course() {
  const p = pull(); let dx = 0, dy = 0, why = '';
  if (!S.beast.awake) return { ...p, dx, dy, n: 0, why: 'La isla está quieta' };
  if (S.sea.silbo) { [dx, dy] = S.sea.silbo; return lim({ ...p, dx, dy, n: 1, why: 'Has silbado el rumbo' }); }
  if (S.sea.stay && placeHere()) return { ...p, dx, dy, n: 0, why: 'Jasconia te espera aquí' };
  if (p.mag < PULL_MIN) return { ...p, dx, dy, n: 0, why: p.f.sol + p.f.lluvia + p.f.fuego + p.f.bruma < PULL_MIN ? 'Faltan cultivos que tiren' : 'Las fuerzas se anulan' };
  const a = Math.round(Math.atan2(p.vy, p.vx) / (Math.PI / 4)) * Math.PI / 4; dx = Math.round(Math.cos(a)); dy = Math.round(Math.sin(a));
  const n = p.mag >= PULL_FAST && S.beast.mood >= 50 ? 2 : 1;
  return lim({ ...p, dx, dy, n, why: n === 2 ? 'Nada con ganas: dos casillas' : '' });
}
function lim(c) { // no salirse de la carta; desliza por el borde
  const x = S.sea.x + c.dx, y = S.sea.y + c.dy;
  if (x < 0 || x >= MAPN) c.dx = 0; if (y < 0 || y >= MAPN) c.dy = 0;
  if (!c.dx && !c.dy) { c.n = 0; c.why = 'Aquí se acaba la carta'; } return c;
}
const canSilbo = () => !!S.shells.calma && S.day - S.sea.silboDay >= 3;
function silbar(d) { if (!canSilbo()) return false; S.sea.silbo = d; S.sea.silboDay = S.day; return true; }
const canRain = () => !!S.shells.lluvia && S.day - S.sea.rainDay >= 3;
function llover() { if (!canRain()) return false; S.sea.rainDay = S.day; S.flags.rainToday = S.day; wetAll(); return true; }
function wetAll(pred) { for (const k in S.tiles) if (S.tiles[k].t && (!pred || pred(k))) S.tiles[k].w = 1; }

// ---------- Acciones sobre una casilla ----------
const crop = (x, y) => { const t = S.tiles[key(x, y)]; return t && t.c; };
const ripe = (c) => c && c.g >= CROPS[c.id].need;
const inCorral = (x, y) => inR(x, y, CORRAL.x, CORRAL.y, CORRAL.w, CORRAL.h);
function actionAt(x, y) { // qué haría el botón aquí
  const k = key(x, y), o = S.objs[k], t = S.tiles[k];
  if (o) {
    if (o.k === 'weed') return { a: 'weed', label: 'Quitar', en: 1 };
    if (o.k === 'tree') return { a: 'tree', label: 'Talar', en: 3 };
    if (o.k === 'rock') return { a: 'rock', label: 'Picar', en: 3 };
    if (o.k === 'item') return { a: 'pick', label: 'Coger', en: 0 };
    if (o.k === 'bottle') return { a: 'bottle', label: 'Coger', en: 0 };
  }
  if (isField(x, y)) {
    if (S.rip) return t && t.c ? { a: 'rip', label: 'Arrancar', en: 0 } : null;
    if (t && t.c) { if (ripe(t.c)) return { a: 'harvest', label: 'Cosechar', en: 0 }; if (!t.w) return { a: 'water', label: 'Regar', en: 1 }; return null; }
    if (t && t.t) { if (S.sel && has(S.sel)) return { a: 'sow', label: 'Sembrar', en: 0 }; return null; }
    return { a: 'till', label: 'Arar', en: 2 };
  }
  if (isWater(x, y)) return { a: 'fish', label: 'Pescar', en: 7 };
  return null;
}
function area(lv, x, y, dir) { // casillas que cubre una herramienta según su nivel
  if (!lv) return [[x, y]];
  if (lv === 1) { const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]; return [[x, y], [x + dx, y + dy], [x + 2 * dx, y + 2 * dy]]; }
  const r = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) r.push([x + i, y + j]); return r;
}
function doAction(x, y, dir) {
  const act = actionAt(x, y); if (!act) return null;
  if (S.en < act.en) return { fail: 'No te queda energía. Come algo o duerme.' };
  const k = key(x, y), out = { a: act.a, x, y, got: [], cells: [] };
  const got = (id, n = 1) => { give(id, n); out.got.push([id, n]); };
  switch (act.a) {
    case 'weed': S.en -= 1; delete S.objs[k]; if (rnd() < .8) got('hierba'); break;
    case 'pick': { const it = S.objs[k].id; delete S.objs[k]; got(it); break; }
    case 'bottle': delete S.objs[k]; S.bottles++; out.bottle = S.bottles - 1; break;
    case 'tree': case 'rock': {
      const o = S.objs[k]; S.en -= 3; o.hp = (o.hp === undefined ? 4 : o.hp) - (S.tools.hacha ? 2 : 1); out.hit = 1;
      if (o.hp <= 0) {
        delete S.objs[k]; out.broke = 1;
        if (act.a === 'tree') { got('madera', 3 + ri(2)); if (rnd() < .18) got('laurel'); S.beast.mood = clamp(S.beast.mood - 1, 0, 100); }
        else { got('piedra', 3 + ri(2)); const r = rnd(); if (r < .08) got('obsid'); else if (r < .12) got('ambar'); }
      } break;
    }
    case 'till': for (const [a, b] of area(S.tools.azada, x, y, dir)) { const q = actionAt(a, b); if (q && q.a === 'till' && S.en >= (a === x && b === y ? 2 : 1)) { S.en -= a === x && b === y ? 2 : 1; S.tiles[key(a, b)] = { t: 1, w: raining() ? 1 : 0 }; out.cells.push([a, b]); } } break;
    case 'water': { S.en -= 1; for (const [a, b] of area(S.tools.regadera, x, y, dir)) { const t = S.tiles[key(a, b)]; if (t && t.t && !t.w) { t.w = 1; out.cells.push([a, b]); } } break; }
    case 'sow': { const id = S.sel, c = ITEMS[id].crop; for (const [a, b] of area(S.tools.zurron, x, y, dir)) { const t = S.tiles[key(a, b)]; if (t && t.t && !t.c && has(id)) { take(id); t.c = { id: c, g: 0 }; out.cells.push([a, b]); } } out.crop = c; S.flags.sown = 1; break; }
    case 'harvest': {
      const t = S.tiles[k], d = CROPS[t.c.id]; got(t.c.id, 1 + (rnd() < (S.beast.mood >= 70 ? .2 : .08) ? 1 : 0)); S.stats.harvest++; S.flags['h_' + t.c.id] = 1;
      if (d.re) t.c.g = d.need - d.re; else delete t.c; break;
    }
    case 'rip': delete S.tiles[k].c; break;
    case 'fish': out.fish = 1; break;
  }
  return out;
}
// ---------- Pesca ----------
function fishStart() { if (S.en < 7) return false; S.en -= 7; return true; }
function fishRoll() {
  const s = sea(), l = Object.keys(FISH).filter((k) => FISH[k].seas.includes(s));
  if (rnd() < .035 + (S.tools.cana * .01)) return 'atun';
  if (rnd() < .06) return pick(['concha', 'coral']);
  const w = l.filter((k) => !FISH[k].rare).map((k) => [k, 5 - FISH[k].diff]); let r = rnd() * w.reduce((a, b) => a + b[1], 0);
  for (const [k, q] of w) { r -= q; if (r <= 0) return k; } return 'sardina';
}
function fishLand(id) { give(id); if (FISH[id]) { S.fish[id] = (S.fish[id] || 0) + 1; S.stats.fish++; } }
// ---------- Jasconia ----------
function petBeast() { if (S.beast.petted === S.day) return false; S.beast.petted = S.day; S.beast.mood = clamp(S.beast.mood + 9, 0, 100); return true; }
function feedBeast(id) {
  if (S.beast.fed === S.day || !has(id)) return null; take(id); S.beast.fed = S.day; const love = id === S.beast.craving;
  S.beast.mood = clamp(S.beast.mood + (love ? 22 : ITEMS[id].kind === 'plato' ? 12 : 5), 0, 100); return love ? 'love' : 'ok';
}
const hearts = (id) => Math.min(5, Math.floor(S.npc[id].pts / 100));
function addPts(id, n) { S.npc[id].pts = clamp(S.npc[id].pts + n, 0, 520); }
// ---------- Encargos ----------
function reqOf(id) { const n = S.npc[id]; if (!n.active) return null; return n.active === 'r' ? n.rnd : NPCS[id].req[n.rq]; }
function maybeRequest(id) {
  const n = S.npc[id]; if (n.active || S.day < n.next) return;
  if (n.rq < NPCS[id].req.length) { if (hearts(id) >= n.rq - 1 && reqReady(NPCS[id].req[n.rq])) n.active = 's'; else if (S.day > 6) n.active = rndReq(n); }
  else n.active = rndReq(n);
}
function reqReady(q) { // no pedir lo que aún no se puede conseguir
  const sc = shellCount();
  for (const k in q.need) { const c = CROPS[k]; if (c && c.need >= 6 && sc < 1) return false; if (k === 'huevo' && !S.animals.some((a) => a.k === 'gallina')) return false; if (k === 'leche' && !S.animals.some((a) => a.k === 'cabra')) return false; if (RECIPES[k] && !S.recipes.includes(k)) return false; if (c && c.need >= 4 && c.need < 6 && S.day < 5) return false; }
  return true;
}
function rndReq(n) {
  const pool = seedStock().concat(Object.keys(CROPS).filter((c) => S.flags['h_' + c])); const c = pick(pool), k = c.need >= 6 ? 1 : 2 + ri(3);
  const q = CROPS[c].need >= 6 ? 1 + ri(2) : 2 + ri(4);
  n.rnd = { need: { [c]: q }, t: pick(['Hoy tengo antojo de ', 'Me vendría de perlas ', 'Si te sobra, me quedo con ']) + CROPS[c].name.toLowerCase() + ' (' + q + ').', ok: pick(['¡Qué maravilla! Gracias.', 'Justo lo que quería. Ya sabes dónde estoy.', 'Te debo una. Bueno, te la pago ya.']), money: Math.round(CROPS[c].price * q * 1.7 + 30) };
  return 'r';
}
function doRequest(id) {
  const q = reqOf(id), n = S.npc[id]; if (!q || !hasAll(q.need)) return null; takeAll(q.need); S.money += q.money; S.stats.earned += q.money;
  if (q.items) for (const k in q.items) give(k, q.items[k]); if (q.recipe && !S.recipes.includes(q.recipe)) S.recipes.push(q.recipe);
  if (q.animal) addAnimal(q.animal); if (q.mood) S.beast.mood = clamp(S.beast.mood + q.mood, 0, 100);
  addPts(id, n.active === 'r' ? 40 : 75); if (n.active === 's') n.rq++; n.active = null; n.rnd = null; n.next = S.day + 2 + ri(2); return q;
}
function giftTo(id, it) { const n = S.npc[id]; if (n.gift === S.day || !has(it)) return null; take(it); n.gift = S.day; S.stats.gifts++; const d = NPCS[id], r = d.love.includes(it) ? 'love' : d.like.includes(it) ? 'like' : 'meh'; addPts(id, { love: 55, like: 30, meh: 10 }[r]); return r; }
// ---------- Animales ----------
const ANAMES = { gallina: ['Perica', 'Mojita', 'Gofia', 'Chispa', 'Lola', 'Turrona'], cabra: ['Nube', 'Tiznada', 'Ruama', 'Luna', 'Canela'] };
const ANIMALS = { gallina: { name: 'Gallina', cost: 220, prod: 'huevo', every: 1, max: 5 }, cabra: { name: 'Cabra', cost: 520, prod: 'leche', every: 1, max: 4 } };
function addAnimal(k) { const n = S.animals.filter((a) => a.k === k).length; if (n >= ANIMALS[k].max) return false; S.animals.push({ k, n: ANAMES[k][n], love: 20, pet: 0, prod: 0 }); return true; }
function petAnimal(a) { if (a.pet === S.day) return false; a.pet = S.day; a.love = clamp(a.love + 12, 0, 100); return true; }
function collect(a) { if (!a.prod) return 0; const n = a.prod; a.prod = 0; give(ANIMALS[a.k].prod, n); return n; }
// ---------- Cocina ----------
function cook(id) { const r = RECIPES[id]; if (!S.recipes.includes(id) || !hasAll(r.need)) return false; takeAll(r.need); give(id); S.stats.cooked++; S.flags['c_' + id] = 1; return true; }
// ---------- Mejoras ----------
function upCost(id) { return UPGRADES[id].lv[S.tools[id]] || null; }
function upgrade(id) { const u = upCost(id); if (!u || S.money < u.cost || !hasAll({ madera: u.madera, piedra: u.piedra })) return false; S.money -= u.cost; if (u.madera) take('madera', u.madera); if (u.piedra) take('piedra', u.piedra); S.tools[id]++; if (id === 'acequia') wetUp(); return true; }
const wetUp = () => wetAll((k) => { const [x, y] = k.split(',').map(Number); return terr(x, y) === T.FIELD || S.tools.acequia > 1; });
// ---------- Ofrendas ----------
function offer(k) { const p = PLACES[k]; if (S.shells[p.sea] || placeHere() !== k || !hasAll(p.need)) return false; takeAll(p.need); S.shells[p.sea] = S.day; if (shellCount() >= 5) for (const r in FINALE.need) if (!S.recipes.includes(r)) S.recipes.push(r); S.maxEn = maxEnergy(); S.en = Math.min(maxEnergy(), S.en + 30); S.beast.mood = clamp(S.beast.mood + 15, 0, 100); return true; }
function offerFinal() { if (placeHere() !== 'final' || !hasAll(FINALE.need)) return false; takeAll(FINALE.need); S.flags.feast = S.day; return true; }

// ---------- Noche ----------
function forage() {
  const s = sea(), beach = [], wood = [];
  for (const k in S.objs) if (S.objs[k].k === 'item') delete S.objs[k];
  for (let y = 9; y < 52; y++) for (let x = 2; x < 38; x++) { if (!freeSpot(x, y)) continue; if (terr(x, y) === T.SAND) beach.push(key(x, y)); else if (inR(x, y, 22, 13, 14, 11)) wood.push(key(x, y)); }
  const put = (l, id) => { if (l.length) S.objs[pick(l)] = { k: 'item', id }; };
  const nb = 2 + ri(3); for (let i = 0; i < nb; i++) put(beach, rnd() < .5 ? 'lapa' : 'concha');
  const nw = 1 + ri(3); for (let i = 0; i < nw; i++) put(wood, rnd() < .6 ? 'mora' : 'laurel');
  const sp = { sol: 'coral', lluvia: 'laurel', fuego: 'obsid', bruma: 'ambar' }[s]; if (sp && rnd() < .45) put(rnd() < .5 ? beach : wood, sp);
  if (S.day > 3 && S.bottles < BOTTLES.length && !Object.values(S.objs).some((o) => o.k === 'bottle') && rnd() < .3) { const l = beach.filter((k) => +k.split(',')[1] > 40 && !S.objs[k]); if (l.length) S.objs[pick(l)] = { k: 'bottle' }; }
}
function sleep() { // pasa la noche; devuelve el parte de la mañana
  const rep = { lines: [], from: { ...S.sea }, sea0: sea() }, late = S.t >= DAYEND - 1;
  // 1. crecer
  const grown = growNight(); rep.grown = grown;
  // 2. animales
  let fed = 0; for (const a of S.animals) { if (S.trough > 0) { S.trough--; a.love = clamp(a.love + 4, 0, 100); fed++; a.prod = Math.min(3, a.prod + 1 + (a.love >= 80 && rnd() < .35 ? 1 : 0)); } else a.love = clamp(a.love - 8, 0, 100); }
  if (S.animals.length && fed < S.animals.length) rep.lines.push(['warn', 'Faltó comida en el comedero: ' + (S.animals.length - fed) + ' sin producir.']);
  // 3. ánimo de Jasconia
  const tilled = Object.keys(S.tiles).length, b = S.beast; let sank = false;
  if (b.awake) {
    b.mood = clamp(b.mood - 5 - Math.max(0, tilled - 60) * .07, 0, 100);
    if (b.warn && b.mood < 30) sank = true; b.warn = !sank && b.mood < 30 ? 1 : 0;
  }
  // 4. rumbo
  const c = course(); rep.course = c;
  for (let i = 0; i < c.n; i++) { const x = clamp(S.sea.x + c.dx, 0, MAPN - 1), y = clamp(S.sea.y + c.dy, 0, MAPN - 1); if (x === S.sea.x && y === S.sea.y) break; S.sea.x = x; S.sea.y = y; S.sea.seen[key(x, y)] = 1; S.stats.steps++; if (placeHere() && !shellAt(placeHere())) break; }
  if (c.n) S.sea.stay = placeHere() && !shellAt(placeHere()) ? 1 : 0; S.sea.silbo = null;
  // 5. nuevo día
  S.day++; S.t = DAY0; S.rip = 0; rep.sea1 = sea(); rep.place = placeHere();
  S.en = late ? maxEnergy() * .6 : maxEnergy(); if (late) rep.lines.push(['warn', 'Te dormiste de pie. Hoy te levantas con menos energía.']);
  for (const k in S.tiles) { const t = S.tiles[k]; t.w = 0; if (!t.c && rnd() < .12 && !t.keep) delete S.tiles[k]; }
  if (sea() === 'calma' && S.day > 3 && rnd() < .15) S.flags.rainToday = S.day;
  if (raining()) wetAll(); if (S.tools.acequia) wetUp();
  if (sank) { rep.sank = 1; flood(rep); b.mood = 42; }
  else if (b.warn) rep.lines.push(['warn', 'Jasconia está inquieta. Si sigue así, esta noche se sumerge y se moja la orilla.']);
  else if (b.awake && b.mood >= 75 && rnd() < .22) { give('perla'); rep.lines.push(['good', 'Jasconia te ha dejado una perla junto a la puerta.']); }
  b.craving = pick(cravePool());
  // 6. campo y sucesos
  regrowWild(); forage(); S.event = null;
  if (S.day > 3 && rnd() < .3) { const e = pick(EVENTS); S.event = e.id; if (e.mood) b.mood = clamp(b.mood + e.mood, 0, 100); if (e.items) for (const k in e.items) give(k, e.items[k]); if (e.seeds) give('s_' + pick(seedStock()), e.seeds); rep.lines.push(['good', e.t]); }
  for (const id in S.npc) maybeRequest(id);
  storyMorning(rep); S.ship = {}; return rep;
}
const cravePool = () => { const l = seedStock().filter((c) => S.flags['h_' + c]); return l.length ? l.concat(['lapa', 'mora']) : ['papa', 'lapa', 'mora']; };
function growNight() {
  const s = sea(); let n = 0;
  for (const k in S.tiles) { const t = S.tiles[k]; if (!t.c || !t.w) continue; const d = CROPS[t.c.id]; if (t.c.g >= d.need) continue;
    let m = s === d.fam ? 2 : FAM[d.fam].opp === s ? .5 : 1; if (S.beast.mood >= 70) m += .25; if (S.shells.fuego && rnd() < .25) m += 1;
    t.c.g = Math.min(d.need, t.c.g + m); if (t.c.g >= d.need) n++; }
  return n;
}
function flood(rep) {
  let lost = 0; for (const k in S.tiles) { const [x, y] = k.split(',').map(Number); if (terr(x, y) !== T.LOW) continue; if (S.shells.bruma) { S.tiles[k].w = 1; continue; } if (S.tiles[k].c) { if (rnd() < .75) { lost++; delete S.tiles[k]; } } else delete S.tiles[k]; }
  rep.lines.push(['warn', S.shells.bruma ? 'Jasconia se sumergió, pero las raíces de bruma aguantaron.' : lost ? 'Jasconia se sumergió. El mar se llevó ' + lost + ' plantas de la orilla.' : 'Jasconia se sumergió y el mar cubrió la orilla.']);
  give('coral', 1); give('concha', 2); rep.lines.push(['good', 'La marea dejó coral y conchas.']);
}
function regrowWild() {
  let tr = 0, rk = 0, wd = 0; for (const k in S.objs) { const o = S.objs[k].k; if (o === 'tree') tr++; if (o === 'rock') rk++; if (o === 'weed') wd++; }
  for (let i = 0; i < 90; i++) { const x = 2 + ri(36), y = 12 + ri(36); if (!freeSpot(x, y)) continue; const px = Math.floor(S.p.x), py = Math.floor(S.p.y); if (Math.abs(px - x) + Math.abs(py - y) < 3) continue;
    const f = inR(x, y, 22, 13, 14, 11), r = inR(x, y, 5, 13, 14, 8);
    if (f && tr < 34 && rnd() < .3) { S.objs[key(x, y)] = { k: 'tree', v: ri(3) }; tr++; } else if (r && rk < 16 && rnd() < .4) { S.objs[key(x, y)] = { k: 'rock', v: ri(2) }; rk++; } else if (terr(x, y) === T.GRASS && !f && !r && wd < 34 && rnd() < .3) { S.objs[key(x, y)] = { k: 'weed' }; wd++; } }
}
// ---------- Historia ----------
const STEPS = [
  { t: 'Habla con Don Nauzet. Está delante de tu casa.' },
  { t: 'Ara la tierra del bancal y siembra 6 papas.', ok: () => Object.values(S.tiles).filter((t) => t.c && t.c.id === 'papa').length >= 6 },
  { t: 'Riega las papas.', ok: () => { const l = Object.values(S.tiles).filter((t) => t.c); return l.length >= 6 && l.every((t) => t.w); } },
  { t: 'Vuelve a casa y duerme.' },
  { t: 'Algo se ha movido esta noche. Habla con Don Nauzet.' },
  { t: 'Sube por el camino del norte y rasca la cabeza de Jasconia.', ok: () => S.beast.petted > 0 },
  { t: 'Mira la carta de rumbos (la brújula de arriba).' },
  { t: 'Lleva 6 papas al Roque Dormido. Está al este: las papas tiran hacia allí.', ok: () => !!S.shells.calma },
  { t: 'Reúne las 5 caracolas. Cada mar guarda una.', ok: () => shellCount() >= 5 },
  { t: 'Lleva la isla a la Costa de Tenerife con 4 platos para la fiesta.', ok: () => !!S.flags.feast },
  { t: 'Decide el futuro de San Borondón.', ok: () => !!S.end },
  { t: 'San Borondón es tuya. Disfruta.' },
];
function objective() {
  if (S.step === 7 && placeHere() === 'roque') return 'Has llegado al Roque Dormido. Abre la carta y entrega 6 papas (' + Math.min(6, count('papa')) + '/6).';
  if (S.step === 8) { const p = placeHere(); if (p && p !== 'final' && !shellAt(p)) return PLACES[p].name + ': entrega ' + needText(PLACES[p].need) + '.'; return 'Reúne las 5 caracolas: ' + shellCount() + '/5. Mira la carta.'; }
  return STEPS[S.step].t;
}
const needText = (need) => Object.entries(need).map(([k, n]) => itemName(k).toLowerCase() + ' ' + Math.min(n, count(k)) + '/' + n).join(', ');
function checkStep() { let ch = false; while (STEPS[S.step].ok && STEPS[S.step].ok()) { S.step++; ch = true; } return ch; }
function storyMorning(rep) {
  if (S.step >= 1 && S.step <= 3) { S.step = 4; }
  if (!S.beast.awake && S.day >= 2) { S.beast.awake = 1; if (S.sea.x === 4 && S.sea.y === 4) { S.sea.x = 5; S.sea.y = 4; S.sea.stay = 1; S.sea.seen['5,4'] = 1; rep.wake = 1; rep.place = 'roque'; rep.sea1 = 'calma'; } }
}
// ---------- Guardado ----------
const SAVE = 'sanborondon.partida', SAVEB = 'sanborondon.partida.copia';
const packSave = () => JSON.stringify(S);
function unpack(str) { const o = JSON.parse(str); if (!o || o.v !== 1 || !o.inv || !o.beast || !o.sea) throw new Error('Partida no válida'); return o; }
