// ================= Bucle, controles y dibujo del mundo =================
const canvas = $('#c'), ctx = canvas.getContext('2d', { alpha: false });
let mode = 'title', Z = 3, VW = 180, VH = 380, buf, g, lightC, lg, clock = 0, last = 0;
const cam = { x: 0, y: 0 }; let parts = [], walk = null, acting = null, hold = null, holdT = 0, joy = null, keys = {}, tgt = null, npcs = {}, anims = [], sleeping = false, fishing = null, beastT = 0, dirty = 0, stepAcc = 0;
const busy = () => !!modal || sleeping || !!fishing || mode !== 'play';
function resize() { const d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (!w || !h) return; canvas.width = w; canvas.height = h; Z = Math.max(1, Math.round(Math.min(w / (16 * 11.4), h / (16 * 15)))); VW = Math.ceil(w / Z); VH = Math.ceil(h / Z); buf = cv(VW, VH); g = cx2(buf); lightC = cv(VW, VH); lg = cx2(lightC); }
// ---------- Guardado ----------
function save() { if (!S || S.demo) return; try { const s = packSave(); const old = localStorage.getItem(SAVE); if (old && S.bk !== S.day) { localStorage.setItem(SAVEB, old); S.bk = S.day; } localStorage.setItem(SAVE, s); dirty = 0; } catch { toast('No se ha podido guardar', null, 1); } }
const saveSoon = () => { dirty = Math.max(dirty, .01); };
function loadSave() { for (const k of [SAVE, SAVEB]) { try { const s = localStorage.getItem(k); if (s) return unpack(s); } catch { } } return null; }
// ---------- Entrar ----------
function enterGame() {
  $('.title')?.remove(); mode = 'play'; hud.hidden = false; walk = acting = hold = joy = null; parts = []; if (solid(Math.floor(S.p.x), Math.floor(S.p.y))) { S.p.x = 10.5; S.p.y = 30.4; }
  buildHUD(); actKey = ''; syncAnimals(); placeNPCs(true); checkStep(); refreshHUD(true); snapCam();
  if (S.flags.feast && !S.end) setTimeout(() => { if (mode === 'play' && !modal) feastScene(); }, 600);
  if (S.step === 0 && S.day === 1) setTimeout(() => { if (!modal && S.step === 0) toast('Arrastra el dedo para moverte'); }, 700);
}
function syncAnimals() { anims = S.animals.map((a, i) => anims[i] || { x: CORRAL.x + 2 + hash(i, 1) * 4, y: CORRAL.y + 1.5 + hash(i, 2) * 3, tx: 0, ty: 0, w: 1 + i * .4, d: 1, m: 0 }); }
function npcSpot(id) { if (id === 'nauzet' && (S.step === 0 || S.step === 4)) return [12, 31]; const p = NPCS[id].path, h = S.t / 60; let r = p[0]; for (const q of p) if (h >= q[0]) r = q; if (S.flags.feast === S.day) return { nauzet: [19, 25], cande: [21, 24], yeray: [22, 26], guaci: [18, 24], airam: [18, 26], idaira: [22, 24] }[id]; return [r[1], r[2]]; }
function placeNPCs(snap) { for (const id in NPCS) { const [x, y] = npcSpot(id); let n = npcs[id]; if (!n || snap) n = npcs[id] = { x: x + .5, y: y + .7, dir: 'down', f: 0, path: null }; n.goal = key(x, y); } }
// ---------- Caminos ----------
function findPath(sx, sy, ok, max = 2600) { // anchura; ok(x,y) dice si es destino
  if (ok(sx, sy)) return []; const q = [[sx, sy]], from = new Map([[key(sx, sy), null]]); let i = 0;
  while (i < q.length && i < max) { const [x, y] = q[i++]; for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Y = y + b, k = key(X, Y); if (from.has(k) || solid(X, Y) || (a && b && (solid(x + a, y) || solid(x, y + b)))) continue; from.set(k, [x, y]); if (ok(X, Y)) { const r = [[X, Y]]; let p = [x, y]; while (p && !(p[0] === sx && p[1] === sy)) { r.unshift(p); p = from.get(key(...p)); } return r; } q.push([X, Y]); } }
  return null;
}
const feet = () => [Math.floor(S.p.x), Math.floor(S.p.y)];
function goTo(ok, then, auto) { const p = findPath(...feet(), ok); if (!p) return false; walk = { p, then, auto }; if (!p.length) { const t = walk.then; walk = null; if (t) t(); } return true; }
const near1 = (x, y) => (a, b) => Math.abs(a - x) + Math.abs(b - y) <= 1;
function face(x, y) { const dx = x - S.p.x, dy = y - S.p.y; S.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// ---------- Qué hay delante ----------
const BACT = {
  casa: openHouse, venta: () => openShop(0), taller: openWorkshop, establo: openRanch, faro: openChart,
  choza: () => dialog(null, ['La puerta está abierta y huele a laurel. En una pizarra pone: «Hoy a Jasconia le apetece: ' + itemName(S.beast.craving).toLowerCase() + '».']),
  cabana: () => dialog(null, ['Redes, anzuelos y una lista clavada en la pared. En el ' + SEAS[sea()].name + ' pican: ' + Object.values(FISH).filter((f) => f.seas.includes(sea()) && !f.rare).map((f) => f.name.toLowerCase()).join(', ') + '. Debajo, subrayado tres veces: «Y EL ATÚN REY».']),
};
const traderHere = () => S.day > 2 && TRADERS[sea()] ? sea() : null;
function interactAt(x, y) { // cosas que no son casillas de cultivo
  for (const id in npcs) { const n = npcs[id]; if (Math.hypot(n.x - x, n.y - y) < .95) return { label: 'Hablar', run: () => { const dx = S.p.x - n.x, dy = S.p.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); face(n.x, n.y); talkTo(id); }, at: [n.x, n.y] }; }
  if (traderHere() && Math.hypot(21 - x, 54.7 - y) < 1.2) return { label: 'Comerciar', run: openTrader, at: [21, 54.7] };
  const fx = Math.floor(x), fy = Math.floor(y); for (const b of BUILD) if (b.door[0] === fx && b.door[1] === fy) return { label: b.id === 'casa' ? 'Casa' : 'Entrar', run: BACT[b.id], at: [fx + .5, fy + .5] };
  if (fx === POINTS.cajon[0] && fy === POINTS.cajon[1]) return { label: 'Vender', run: openSell, at: [fx + .5, fy + .5] };
  if (fx === POINTS.comedero[0] && fy === POINTS.comedero[1]) return { label: 'Llenar', icon: 'hierba', run: fillTrough, at: [fx + .5, fy + .5] };
  for (let i = 0; i < anims.length; i++) { const a = anims[i], s = S.animals[i]; if (s && Math.hypot(a.x - x, a.y - y) < .85 && (s.prod || s.pet !== S.day)) return { label: s.prod ? 'Recoger' : 'Mimar', icon: s.prod ? ANIMALS[s.k].prod : null, run: () => touchAnimal(i), at: [a.x, a.y] }; }
  return null;
}
function touchAnimal(i) { const s = S.animals[i], a = anims[i], n = collect(s); if (n) { sfx('harvest'); toast(`+${n} ${ITEMS[ANIMALS[s.k].prod].name.toLowerCase()} de ${s.n}`, ANIMALS[s.k].prod); } if (petAnimal(s)) { sfx('heart'); burst(a.x, a.y - .8, '#ff7a8a', 5); if (!n) toast(`${s.n} te quiere un poco más`); } a.w = 1.5; a.m = 0; saveSoon(); }
function target() {
  const [dx, dy] = DV[S.p.dir], [fx, fy] = feet(), x = S.p.x + dx * .85, y = S.p.y - .15 + dy * .85;
  if (fy <= 9 && fx >= 18 && fx <= 22 && (S.p.dir === 'up' || fy === 8)) return { label: S.beast.awake ? 'Jasconia' : 'Mirar', run: openBeast };
  const it = interactAt(x, y) || interactAt(S.p.x, S.p.y); if (it) return it;
  const tx = Math.floor(x), ty = Math.floor(y);
  for (const [a, b] of [[tx, ty], [fx, fy]]) { const q = actionAt(a, b); if (q && !(q.a === 'fish' && (a === fx && b === fy))) return { label: q.label, act: q, x: a, y: b, icon: q.a === 'sow' ? S.sel : null, run: () => startAct(a, b, q.a) }; }
  const t = S.tiles[key(tx, ty)]; if (t && t.t && !t.c && !S.sel && !S.rip) return { label: 'Semillas', run: openSeeds, x: tx, y: ty };
  return null;
}
// ---------- Acciones ----------
function startAct(x, y, a) {
  const q = actionAt(x, y); if (!q || q.a !== a) return; const [fx, fy] = feet(); if (fx !== x || fy !== y) face(x + .5, y + .6);
  if (S.en < q.en) { toast('No te queda energía. Come algo o duerme.', null, 1); sfx('bad'); hold = null; return; }
  if (a === 'fish') { hold = null; return startFish(x, y); }
  acting = { x, y, a, t: 0, dur: a === 'tree' || a === 'rock' ? .36 : a === 'sow' || a === 'harvest' || a === 'pick' ? .2 : .28, done: 0 };
}
function finishAct(ac) {
  const r = doAction(ac.x, ac.y, S.p.dir); if (!r) return; if (r.fail) { toast(r.fail, null, 1); sfx('bad'); hold = null; return; }
  const cx = ac.x + .5, cy = ac.y + .5; S.t += .9;
  sfx({ weed: 'pick', pick: 'pick', bottle: 'pick', tree: r.broke ? 'break' : 'chop', rock: r.broke ? 'break' : 'rock', till: 'till', water: 'water', sow: 'sow', harvest: 'harvest', rip: 'pick' }[r.a]);
  const col = { weed: '#78c456', tree: '#8a5638', rock: '#a29aa9', till: '#8a5a38', water: '#8fd8f0', harvest: '#ffe27a', sow: '#e9d3a0', pick: '#ffffff', rip: '#78c456' }[r.a]; for (const [a, b] of r.cells.length ? r.cells : [[ac.x, ac.y]]) burst(a + .5, b + .4, col || '#fff', r.broke ? 12 : 5);
  if (r.hit && !r.broke) { const o = S.objs[key(ac.x, ac.y)]; if (o) o.sh = clock; }
  for (const [id, n] of r.got) toast('+' + n + ' ' + ITEMS[id].name.toLowerCase(), id);
  if (r.bottle !== undefined) { hold = null; dialog({ name: 'Mensaje en una botella', role: `${S.bottles} de ${BOTTLES.length}`, face: A.bottle.toDataURL() }, [BOTTLES[r.bottle]]); }
  if (checkStep()) sfx('win'); saveSoon();
}
function actDown() { if (busy()) return; startAudio(); walk = null; hold = { first: 1, kind: null }; holdT = 0; }
function actUp() { hold = null; if (walk && walk.auto) walk = null; }
function nextSame(kind) { // siguiente casilla para la misma faena
  const R = { till: 2, tree: 0, rock: 0, weed: 5, pick: 3, rip: 3 }[kind] ?? 7, [fx, fy] = feet(); let best = null, bs = 1e9; if (!R) { const q = tgt && tgt.act && tgt.act.a === kind ? tgt : null; return q ? [q.x, q.y] : null; }
  const lv = { till: S.tools.azada, water: S.tools.regadera, sow: S.tools.zurron }[kind] || 0;
  for (let y = fy - R; y <= fy + R; y++) for (let x = fx - R; x <= fx + R; x++) { const q = actionAt(x, y); if (!q || q.a !== kind) continue; let s = Math.hypot(x + .5 - S.p.x, y + .6 - S.p.y) + Math.abs(y - fy) * .35; if (lv > 1) { let c = 0; for (const [a, b] of area(2, x, y)) { const w = actionAt(a, b); if (w && w.a === kind) c++; } s -= c * .75; } if (s < bs) { bs = s; best = [x, y]; } }
  return best;
}
function goAct(x, y, kind, auto) { if (Math.hypot(x + .5 - S.p.x, y + .6 - S.p.y) < 1.35) return startAct(x, y, kind); if (!goTo(near1(x, y), () => startAct(x, y, kind), auto)) { hold = null; } }
// ---------- Pesca ----------
function startFish(x, y) {
  if (!fishStart()) return; S.t += 10; sfx('cast'); const e = el('div', 'fish', '<div class="tip">Espera a que pique…</div>'); ui.append(e); fishing = { e, x, y, st: 'wait', t: 1 + Math.random() * (S.tools.cana > 1 || S.event === 'atunes' ? 1.1 : 2.3), id: fishRoll(), down: 0 }; setTimeout(() => sfx('plop'), 260); checkStep();
  e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (!fishing) return; if (fishing.st === 'wait') return endFish(false, 'Has tirado demasiado pronto'); if (fishing.st === 'bite') return reel(); fishing.down = 1; }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, () => { if (fishing) fishing.down = 0; });
}
function reel() { const f = fishing, d = FISH[f.id] ? FISH[f.id].diff : 1; Object.assign(f, { st: 'reel', z: 40, v: 0, sz: 88 + S.tools.cana * 24 - d * 7, fy: 70, ft: 110, pr: .38, d, down: 1, g: 0 }); f.e.innerHTML = `<div class="box"><div class="tr"><div class="zn" style="height:${f.sz}px"></div><img class="px fi" alt="" src="${iconURL(f.id)}"></div><div class="pr"><i></i></div></div><div class="tip">Mantén pulsado para subir. Que el pez no salga de la barra.</div>`; }
function tickFish(dt) {
  const f = fishing; f.t -= dt;
  if (f.st === 'wait' && f.t <= 0) { f.st = 'bite'; f.t = 1.1; sfx('bite'); f.e.innerHTML = '<div class="bang">!</div><div class="tip">¡Toca ya!</div>'; if (navigator.vibrate) navigator.vibrate(40); }
  else if (f.st === 'bite' && f.t <= 0) endFish(false, 'Se ha ido');
  else if (f.st === 'reel') { const H0 = 266; f.v += (f.down ? 620 : -560) * dt; f.v *= Math.pow(.22, dt); f.z += f.v * dt; if (f.z < 0) { f.z = 0; f.v *= -.25; } if (f.z > H0 - f.sz) { f.z = H0 - f.sz; f.v *= -.25; }
    if (f.t <= 0) { f.t = .5 + Math.random() * (1.5 - f.d * .22); f.ft = 10 + Math.random() * (H0 - 56); } f.fy += (f.ft - f.fy) * Math.min(1, dt * (.9 + f.d * .5)); const inn = f.fy + 18 > f.z && f.fy + 18 < f.z + f.sz; f.g += dt; f.pr = clamp(f.pr + (inn ? .3 : f.g < 1 ? 0 : -.2 - f.d * .02) * dt, 0, 1);
    const zn = $('.zn', f.e); zn.style.bottom = f.z + 'px'; zn.classList.toggle('in', inn); $('.fi', f.e).style.bottom = f.fy + 'px'; $('.pr i', f.e).style.height = f.pr * 100 + '%'; if (f.pr >= 1) endFish(true); else if (f.pr <= 0) endFish(false, 'Se ha escapado'); }
}
function endFish(ok, msg) { const f = fishing; fishing = null; f.e.remove(); if (ok) { const nw = FISH[f.id] && !S.fish[f.id]; fishLand(f.id); sfx('win'); toast((nw ? '¡Nuevo! ' : '+1 ') + ITEMS[f.id].name, f.id); burst(f.x + .5, f.y + .3, '#c8f4ff', 12); } else { sfx('bad'); toast(msg); } saveSoon(); refreshHUD(true); }
// ---------- Dormir ----------
function goSleep(faint) {
  if (sleeping) return; sleeping = true; walk = acting = hold = null; const jy = $('#joy'); jy.hidden = true; joy = null; if (S.end === 'ancla') S.money += 150; $('#fade').classList.add('on'); sfx('sleep');
  setTimeout(() => { if (S.end === 'libre') S.beast.mood = Math.max(75, S.beast.mood); const r = sleep(); if (faint && S.day > 1) { } S.p = { x: 10.5, y: 30.4, dir: 'down' }; placeNPCs(true); syncAnimals(); parts = []; snapCam(); save(); refreshHUD(true); if (r.course.n || r.wake) sfx('call'); setTimeout(() => { sleeping = false; $('#fade').classList.remove('on'); morning(r); }, 550); }, 620);
}
// ---------- Efectos ----------
function burst(x, y, c, n) { for (let i = 0; i < n; i++) parts.push({ x: x * 16, y: y * 16, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 50, g: 150, l: .4 + Math.random() * .3, c, s: Math.random() < .5 ? 2 : 1 }); }
function beastHappy() { beastT = 2.4; for (let i = 0; i < 9; i++) parts.push({ x: 328 + (Math.random() - .5) * 90, y: 60 + Math.random() * 40, vx: (Math.random() - .5) * 14, vy: -18 - Math.random() * 16, g: 0, l: 1.4, c: '#ff7a8a', heart: 1 }); }
// ---------- Actualizar ----------
function free(x, y) { const r = .27; return !solid(Math.floor(x - r), Math.floor(y - .3)) && !solid(Math.floor(x + r), Math.floor(y - .3)) && !solid(Math.floor(x - r), Math.floor(y)) && !solid(Math.floor(x + r), Math.floor(y)); }
const speed = () => 5.2 * (1 + S.tools.botas * .22);
function movePlayer(vx, vy, dt) {
  const m = Math.hypot(vx, vy); if (m < .01) { S.p.mv = 0; return; } const sp = speed() * Math.min(1, m) * dt, nx = vx / m * sp, ny = vy / m * sp; const p = S.p, stuck = !free(p.x, p.y);
  if (stuck || free(p.x + nx, p.y)) p.x += nx; else if (Math.abs(vy) < .4 * m) { for (const s of [-1, 1]) if (free(p.x + nx, p.y + s * .45) && free(p.x, p.y + s * sp)) { p.y += s * sp * .8; break; } }
  if (stuck || free(p.x, p.y + ny)) p.y += ny; else if (Math.abs(vx) < .4 * m) { for (const s of [-1, 1]) if (free(p.x + s * .45, p.y + ny) && free(p.x + s * sp, p.y)) { p.x += s * sp * .8; break; } }
  p.dir = Math.abs(vx) > Math.abs(vy) * 1.05 ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'); p.mv = 1; stepAcc += sp;
}
function update(dt) {
  clock += dt; beastT = Math.max(0, beastT - dt); for (const p of parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } parts = parts.filter((p) => p.l > 0); if (parts.length > 160) parts.splice(0, parts.length - 160);
  if (fishing) tickFish(dt); updAnimals(dt); updNPCs(dt); if (mode !== 'play') return; if (dirty) { dirty += dt; if (dirty > 2.5) save(); }
  if (busy()) { S.p.mv = 0; return; }
  S.stats.play += dt; S.t += dt / MIN_REAL * timeRate(); if (S.t >= DAYEND) { toast('Medianoche. Te caes de sueño.'); return goSleep(true); }
  let vx = 0, vy = 0; if (joy && joy.on) { vx = joy.vx; vy = joy.vy; } if (keys.ArrowLeft || keys.a) vx = -1; if (keys.ArrowRight || keys.d) vx = 1; if (keys.ArrowUp || keys.w) vy = -1; if (keys.ArrowDown || keys.s) vy = 1;
  const moving = !!(vx || vy); if (moving) walk = null;
  if (acting) { acting.t += dt; S.p.mv = 0; if (!acting.done && acting.t > acting.dur * .5) { acting.done = 1; finishAct(acting); } if (acting && acting.t >= acting.dur) acting = null; }
  else if (vx || vy) movePlayer(vx, vy, dt);
  else if (walk) { const [x, y] = walk.p[0], tx = x + .5, ty = y + .62, dx = tx - S.p.x, dy = ty - S.p.y, d = Math.hypot(dx, dy), st = speed() * dt; if (d <= st) { S.p.x = tx; S.p.y = ty; walk.p.shift(); if (!walk.p.length) { const t = walk.then; walk = null; S.p.mv = 0; if (t) t(); } } else { S.p.x += dx / d * st; S.p.y += dy / d * st; S.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); S.p.mv = 1; stepAcc += st; } }
  else S.p.mv = 0;
  tgt = target(); setAct(tgt);
  if (hold) { holdT += dt; if (!acting && !walk) { if (hold.first) { hold.first = 0; if (tgt) { hold.kind = tgt.act ? tgt.act.a : null; const h = hold; tgt.run(); if (!h.kind) hold = null; } else hold = null; } else if (hold.kind && holdT > .32 && moving) { if (tgt && tgt.act && tgt.act.a === hold.kind) tgt.run(); } else if (hold.kind && holdT > .32) { const n = nextSame(hold.kind); if (n) goAct(n[0], n[1], hold.kind, 1); else hold = null; } } }
  refreshHUD();
}
function updNPCs(dt) {
  if (!S || S.demo) return; if (mode === 'play' && !busy()) placeNPCs(false);
  for (const id in npcs) { const n = npcs[id]; n.mv = 0; const [gx, gy] = n.goal.split(',').map(Number); if (modal) continue; if (Math.floor(n.x) === gx && Math.floor(n.y) === gy && !n.path) { n.idle = (n.idle || 0) - dt; if (n.idle < 0) { n.idle = 2 + Math.random() * 5; n.dir = pickR(['down', 'down', 'left', 'right', 'up']); } continue; } if (!n.path || n.pg !== n.goal) { n.path = findPath(Math.floor(n.x), Math.floor(n.y), (a, b) => a === gx && b === gy); n.pg = n.goal; if (!n.path) { n.x = gx + .5; n.y = gy + .7; continue; } }
    if (!n.path.length) { n.path = null; continue; } const [x, y] = n.path[0], dx = x + .5 - n.x, dy = y + .7 - n.y, d = Math.hypot(dx, dy), st = 2.1 * dt; if (d <= st) { n.x = x + .5; n.y = y + .7; n.path.shift(); if (!n.path.length) n.path = null; } else { n.x += dx / d * st; n.y += dy / d * st; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); n.mv = 1; } }
}
const pickR = (a) => a[Math.floor(Math.random() * a.length)];
function updAnimals(dt) { for (const a of anims) { a.w -= dt; if (a.w <= 0) { if (a.m) { a.m = 0; a.w = 1 + Math.random() * 3; } else { a.m = 1; a.w = 1 + Math.random() * 1.6; a.tx = CORRAL.x + 1.4 + Math.random() * (CORRAL.w - 2); a.ty = CORRAL.y + 1 + Math.random() * (CORRAL.h - 1.4); } } if (a.m) { const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d < .06) { a.m = 0; continue; } const nx = a.x + dx / d * dt * .9, ny = a.y + dy / d * dt * .9; if (!STATIC.has(key(Math.floor(nx), Math.floor(ny - .1)))) { a.x = nx; a.y = ny; } else a.m = 0; a.d = dx > 0 ? 1 : -1; } } }
// ---------- Cámara ----------
function camGoal() { if (mode === 'title') return [328 + Math.sin(clock * .09) * 70, 430 + Math.sin(clock * .06 + 1) * 210]; return [Math.round(S.p.x * 16), Math.round(S.p.y * 16) - 10 + 14]; }
function snapCam() { const [x, y] = camGoal(); cam.x = clamp(x - VW / 2, 0, Math.max(0, W * 16 - VW)); cam.y = clamp(y - VH / 2, -52, H * 16 - VH); if (VW > W * 16) cam.x = (W * 16 - VW) / 2; cam.x = Math.round(cam.x); cam.y = Math.round(cam.y); }
// ---------- Dibujo ----------
const PC = {}; // casillas labradas, por tipo y vecinos
function soilTile(wet, m) { const k = (wet ? 16 : 0) + m; if (PC[k]) return PC[k]; const a = wet ? '#5c3b2e' : '#8b5a39', b = wet ? '#4a2e26' : '#744729', l = wet ? '#6f4a38' : '#a57047'; return PC[k] = mk(16, 16, (P) => { P.r(0, 0, 16, 16, a); for (const y of [2, 7, 12]) { P.r(0, y, 16, 2, b); P.r(0, y + 2, 16, 1, l); } for (let i = 0; i < 7; i++) P.s(hash(i, m, 1) * 16 | 0, hash(i, m, 2) * 16 | 0, l); if (!(m & 1)) P.r(0, 0, 16, 1, b); if (!(m & 2)) { P.r(0, 15, 16, 1, b); P.r(0, 14, 16, 1, l); } if (!(m & 4)) { P.r(0, 0, 1, 16, b); } if (!(m & 8)) P.r(15, 0, 1, 16, b); if (!(m & 5)) P.clr(0, 0, 1, 1); if (!(m & 9)) P.clr(15, 0, 1, 1); if (!(m & 6)) P.clr(0, 15, 1, 1); if (!(m & 10)) P.clr(15, 15, 1, 1); }, null); }
function shadow(x, y, w) { g.fillStyle = '#1b2a3338'; g.fillRect(Math.round(x - w), Math.round(y - 2), w * 2, 3); g.fillRect(Math.round(x - w + 2), Math.round(y - 3), w * 2 - 4, 5); }
function bubble(x, y, id, txt) { const bob = Math.round(Math.sin(clock * 3) * 1.4); y += bob; g.fillStyle = INK; g.fillRect(x - 11, y - 21, 22, 20); g.fillRect(x - 12, y - 20, 24, 18); g.fillStyle = '#fff8e8'; g.fillRect(x - 11, y - 20, 22, 18); g.fillStyle = INK; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#fff8e8'; g.fillRect(x - 1, y - 2, 2, 2); if (id) g.drawImage(A.icon[id], x - 9, y - 20); else { g.fillStyle = txt || '#e0453f'; g.fillRect(x - 1, y - 17, 3, 8); g.fillRect(x - 1, y - 7, 3, 3); } }
function drawChar(fr, x, y, dir, mv, sp = 9) { const f = mv ? [1, 0, 2, 0][Math.floor(clock * sp) % 4] : 0; shadow(x, y, 6); g.drawImage(fr[dir][f], Math.round(x - 9), Math.round(y - 23)); }
function render() {
  const s = S ? sea() : 'calma', C = SEAS[s].water, cx = cam.x, cy = cam.y, moving = S && S.beast.awake; const ox = (x) => Math.round(x - cx), oy = (y) => Math.round(y - cy);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = C[0]; g.fillRect(0, 0, VW, VH);
  // olas
  const flow = moving ? clock * 7 : clock * 1.2; const c0 = Math.floor(cx / 20) - 1, r0 = Math.floor((cy - flow) / 14) - 1; for (let r = r0; r < r0 + VH / 14 + 3; r++) for (let c = c0; c < c0 + VW / 20 + 3; c++) { const h = hash(c, r, 40); if (h > .42) continue; const wx = c * 20 + hash(c, r, 41) * 12 + Math.sin(clock * .8 + r) * 2 - cx, wy = r * 14 + hash(c, r, 42) * 8 + flow - cy, ph = (Math.sin(clock * 1.6 + h * 40) + 1) / 2, L = 4 + h * 14; g.fillStyle = h < .08 ? C[2] : C[1]; g.fillRect(Math.round(wx), Math.round(wy), Math.round(L * (.5 + ph * .5)), 1); if (h < .2) g.fillRect(Math.round(wx + 2), Math.round(wy + 1), Math.round(L * .5 * ph), 1); }
  // aletas
  const fl = Math.sin(clock * (moving ? 1.1 : .3)); [[88, 196, 0, fl], [568, 196, 1, fl], [100, 806, 2, -fl], [556, 806, 3, -fl]].forEach(([x, y, i, k]) => { g.globalAlpha = .9; g.drawImage(A.flip[i], ox(x - 46 + (i % 2 ? 1 : -1) * k * 2), oy(y - 37 + k * 5)); }); g.globalAlpha = 1;
  g.drawImage(A.ground, -cx, -cy);
  // espuma
  g.fillStyle = '#ffffff70'; const x0 = Math.max(0, Math.floor(cx / 16)), x1 = Math.min(W - 1, Math.ceil((cx + VW) / 16)), y0 = Math.max(0, Math.floor(cy / 16)), y1 = Math.min(H - 1, Math.ceil((cy + VH) / 16) + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (terr(x, y) === T.SHALLOW && hash(x, y, 50) < .35) { const p = (clock * .35 + hash(x, y, 51)) % 1; g.globalAlpha = Math.sin(p * 3.14) * .55; g.fillRect(ox(x * 16 + hash(x, y, 52) * 8), oy(y * 16 + 4 + p * 7), 5 + hash(x, y, 53) * 6, 1); } g.globalAlpha = 1;
  if (!S) return;
  // tierra labrada
  const has2 = (x, y) => { const t = S.tiles[key(x, y)]; return t && t.t; };
  for (let y = Math.max(y0, UP.y); y <= Math.min(y1, LOWF.y + LOWF.h - 1); y++) for (let x = Math.max(x0, UP.x); x <= Math.min(x1, UP.x + UP.w - 1); x++) { const t = S.tiles[key(x, y)]; if (t && t.t) g.drawImage(soilTile(t.w, (has2(x, y - 1) ? 1 : 0) | (has2(x, y + 1) ? 2 : 0) | (has2(x - 1, y) ? 4 : 0) | (has2(x + 1, y) ? 8 : 0)), ox(x * 16), oy(y * 16)); }
  if (mode === 'play' && !busy() && tgt && tgt.x !== undefined) { const x = ox(tgt.x * 16), y = oy(tgt.y * 16), q = Math.floor(clock * 3) % 2; g.fillStyle = '#fff8e8'; for (const [a, b, u, v] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) { const X = x + a - u * q, Y = y + b - v * q; g.fillRect(Math.min(X, X + u * 3), Y, 4, 1); g.fillRect(X, Math.min(Y, Y + v * 3), 1, 4); } }
  // cosas ordenadas por profundidad
  const L = []; const add = (y, f) => L.push([y, f]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = key(x, y), o = S.objs[k], t = S.tiles[k], X = ox(x * 16), Y = oy(y * 16);
    if (o) add(y * 16 + 13, () => { const sh = o.sh && clock - o.sh < .2 ? Math.round(Math.sin(clock * 70) * 1.5) : 0; if (o.k === 'tree') { const sp = A.trees[o.v]; g.fillStyle = '#1b2a3330'; g.fillRect(X - 3, Y + 11, 22, 4); g.fillRect(X, Y + 10, 16, 6); g.drawImage(sp, X + 8 - sp.width / 2 + sh, Y + 15 - sp.height + 1); } else if (o.k === 'rock') { shadow(X + 8, Y + 14, 7); g.drawImage(A.rocks[o.v], X - 1 + sh, Y - 2); } else if (o.k === 'weed') g.drawImage(A.weed, X, Y); else if (o.k === 'bottle') g.drawImage(A.bottle, X - 1, Y - 2 + Math.round(Math.sin(clock * 2))); else { shadow(X + 8, Y + 14, 5); g.drawImage(A.icon[o.id], X - 1, Y - 2); if (Math.sin(clock * 2.2 + x * 3 + y) > .93) { g.fillStyle = '#fff'; g.fillRect(X + 11, Y + 1, 1, 3); g.fillRect(X + 10, Y + 2, 3, 1); } } });
    if (t && t.c) add(y * 16 + 12, () => { const d = CROPS[t.c.id], st = t.c.g >= d.need ? 3 : t.c.g <= 0 ? 0 : t.c.g < d.need * .5 ? 1 : 2; const sw = st > 1 ? Math.round(Math.sin(clock * 1.5 + x + y * .7) * .6) : 0; g.drawImage(A.crop[t.c.id][st], X - 1 + sw, Y - 11); });
    if (STATIC.has(k) && ((y === CORRAL.y - 1 || y === CORRAL.y + CORRAL.h) && x >= CORRAL.x && x <= CORRAL.x + CORRAL.w || (x === CORRAL.x || x === CORRAL.x + CORRAL.w) && y >= CORRAL.y - 1 && y <= CORRAL.y + CORRAL.h) && !(x === 32 && y === 28)) { if (!BUILD.some((b) => inR(x, y, b.x, b.y, b.w, b.h))) add(y * 16 + 14, () => g.drawImage(A.fence, X - 1, Y - 1)); } }
  for (const b of BUILD) { const sp = A.b[b.id], by = (b.y + b.h) * 16; if (oy(by) < -10 || oy(by - sp.height) > VH + 10) continue; add(by - 3, () => { g.fillStyle = '#1b2a3330'; g.fillRect(ox((b.x) * 16), oy(by) - 2, b.w * 16 + 3, 5); g.drawImage(sp, ox((b.x + b.w / 2) * 16 - sp.width / 2), oy(by - sp.height + 1)); }); }
  add((VOLC.y + VOLC.h) * 16 - 2, () => g.drawImage(A.volc, ox((VOLC.x + VOLC.w / 2) * 16 - 75), oy((VOLC.y + VOLC.h) * 16 - 125)));
  add(POINTS.cajon[1] * 16 + 14, () => g.drawImage(A.crate, ox(POINTS.cajon[0] * 16 - 1), oy(POINTS.cajon[1] * 16 - 4))); add(POINTS.comedero[1] * 16 + 12, () => { g.drawImage(A.trough, ox(POINTS.comedero[0] * 16 - 1), oy(POINTS.comedero[1] * 16)); if (S.trough > 0) { g.fillStyle = '#8fd45e'; g.fillRect(ox(POINTS.comedero[0] * 16 + 2), oy(POINTS.comedero[1] * 16 + 5), Math.min(12, 3 + S.trough), 3); } });
  anims.forEach((a, i) => { const s2 = S.animals[i]; if (!s2) return; add(a.y * 16, () => { const hen = s2.k === 'gallina', sp = (hen ? A.hen : A.goat)[(a.m && Math.floor(clock * 7) % 2 ? 2 : 0) + (a.d < 0 ? 1 : 0)], X = ox(a.x * 16), Y = oy(a.y * 16); shadow(X, Y, hen ? 5 : 8); g.drawImage(sp, X - sp.width / 2, Y - sp.height + 2); if (s2.prod) g.drawImage(A.icon[ANIMALS[s2.k].prod], X - 9, Y - sp.height - 14 + Math.round(Math.sin(clock * 3 + i))); }); });
  const tr = !S.demo && traderHere(); if (tr) { add(54.6 * 16, () => drawChar(A.npc[tr], ox(21 * 16), oy(54.6 * 16), 'up', 0)); add(55 * 16, () => g.drawImage(A.boat[tr], ox(22.2 * 16), oy(51.5 * 16 + Math.sin(clock * 1.3) * 2))); }
  if (!S.demo) for (const id in npcs) { const n = npcs[id]; add(n.y * 16, () => { const X = ox(n.x * 16), Y = oy(n.y * 16); drawChar(A.npc[id], X, Y, n.dir, n.mv, 7); const q = reqOf(id); if (id === 'nauzet' && (S.step === 0 || S.step === 4)) bubble(X, Y - 25, null, '#e0a020'); else if (q && !(S.flags.feast && !S.end) && S.npc[id].met) bubble(X, Y - 25, Object.keys(q.need)[0] === 'pez' ? 'sardina' : Object.keys(q.need)[0]); else if (!S.npc[id].met && S.step > 0) bubble(X, Y - 25, null, '#3f8fae'); }); }
  if (!S.demo) add(S.p.y * 16, () => { const X = ox(S.p.x * 16), Y = oy(S.p.y * 16); drawChar(A.look[S.look], X, Y, S.p.dir, S.p.mv, 10); if (acting) drawTool(X, Y); if (fishing) { const [dx, dy] = DV[S.p.dir], hx = ox(fishing.x * 16 + 8), hy = oy(fishing.y * 16 + 6) + Math.round(Math.sin(clock * (fishing.st === 'wait' ? 3 : 14)) * 1.5); g.fillStyle = '#8a5638'; for (let i = 0; i < 9; i++) g.fillRect(X + dx * (4 + i) + (dx ? 0 : 5), Y - 10 - i * .8 + dy * i * .5, 1, 2); g.fillStyle = '#ffffffb0'; const ax = X + dx * 13 + (dx ? 0 : 5), ay = Y - 17 + dy * 4; for (let i = 0; i <= 12; i++) g.fillRect(Math.round(ax + (hx - ax) * i / 12), Math.round(ay + (hy - ay) * i / 12 + Math.sin(i / 12 * 3.14) * 4), 1, 1); g.fillStyle = '#e0453f'; g.fillRect(hx - 1, hy - 2, 3, 2); g.fillStyle = '#fff'; g.fillRect(hx - 1, hy, 3, 1); } });
  L.sort((a, b) => a[0] - b[0]);
  // cabeza de Jasconia (al fondo)
  const aw = S.beast.awake, bl = clock % 5.2, hd = beastT > 0 ? 3 : !aw ? 2 : bl < .09 || (bl > .18 && bl < .27) ? 1 : bl < .18 ? 2 : S.beast.mood < 30 ? 1 : 0, hb = Math.round(Math.sin(clock * (aw ? 1.1 : .5)) * (aw ? 2 : 1)); g.drawImage(A.heads[hd], ox(328 - 62), oy(34 + hb));
  for (const [, f] of L) f();
  if (aw && !S.demo && S.beast.fed !== S.day) bubble(ox(328 + 58), oy(58 + hb), S.beast.craving);
  // vapor del volcán
  for (let i = 0; i < 7; i++) { const p = (clock * .16 + i / 7) % 1, r = 3 + p * 9; g.globalAlpha = (1 - p) * .5; g.fillStyle = '#fff6ee'; const vx = ox((VOLC.x + VOLC.w / 2) * 16 + Math.sin(p * 5 + i) * 5 + p * 9), vy = oy(VOLC.y * 16 - 38 - p * 46); g.fillRect(vx - r, vy - r * .6, r * 2, r * 1.2); g.fillRect(vx - r * .6, vy - r, r * 1.2, r * 2); } g.globalAlpha = 1;
  for (const p of parts) { const X = ox(p.x), Y = oy(p.y); g.globalAlpha = Math.min(1, p.l * 3); g.fillStyle = p.c; if (p.heart) { g.fillRect(X - 2, Y - 1, 2, 2); g.fillRect(X + 1, Y - 1, 2, 2); g.fillRect(X - 1, Y, 3, 2); g.fillRect(X, Y + 2, 1, 1); } else g.fillRect(X, Y, p.s, p.s); } g.globalAlpha = 1;
  weather(s); lights(ox, oy);
}
function drawTool(X, Y) { const [dx, dy] = DV[S.p.dir], k = acting.t / acting.dur, sw = k < .5 ? -1 + k * 2 : 0, hx = X + dx * 9 + (dx ? 0 : 6), hy = Y - 13 + dy * 4 + Math.round(sw * 7); const a = acting.a; if (a === 'sow' || a === 'harvest' || a === 'pick' || a === 'weed' || a === 'rip' || a === 'bottle') return; g.fillStyle = '#8a5638'; g.fillRect(hx, hy, 2, 10); if (a === 'water') { g.fillStyle = '#5f86a8'; g.fillRect(hx - 4, hy + 2, 8, 6); g.fillStyle = '#8fb8d0'; g.fillRect(hx - 4, hy + 2, 8, 1); g.fillStyle = '#8fd8f0'; if (k > .4) for (let i = 0; i < 4; i++) g.fillRect(hx - 4 + i * 3 + dx * 5, hy + 9 + (i * 5 + clock * 40) % 6, 1, 2); } else { g.fillStyle = '#c9d3dc'; if (a === 'till') g.fillRect(hx - 3, hy, 8, 2); else if (a === 'tree') g.fillRect(hx - (dx < 0 ? 4 : 0), hy, 5, 5); else { g.fillRect(hx - 4, hy + 1, 10, 2); g.fillRect(hx - 5, hy + 2, 2, 2); g.fillRect(hx + 5, hy + 2, 2, 2); } } }
let fogC = null; function fogSprite() { if (fogC) return fogC; fogC = cv(190, 84); const q = cx2(fogC); for (const [x, y, r] of [[60, 44, 40], [105, 38, 38], [140, 48, 36], [88, 50, 34]]) { const G = q.createRadialGradient(x, y, 2, x, y, r); G.addColorStop(0, '#eef4f8b0'); G.addColorStop(1, '#eef4f800'); q.fillStyle = G; q.fillRect(0, 0, 190, 84); } return fogC; }
function weather(s) {
  const n = VW * VH / 1500; if (S && raining()) { g.fillStyle = '#cfe6f5'; g.globalAlpha = .5; for (let i = 0; i < n; i++) { const x = (hash(i, 1, 60) * (VW + 40) - clock * 60 - cam.x * .9) % (VW + 40), y = (hash(i, 2, 60) * VH + clock * 330 - cam.y) % VH; const X = x < 0 ? x + VW + 40 : x, Y = y < 0 ? y + VH : y; g.fillRect(X | 0, Y | 0, 1, 5); g.fillRect((X | 0) - 1, (Y | 0) + 4, 1, 3); } g.globalAlpha = .16; g.fillStyle = '#28405f'; g.fillRect(0, 0, VW, VH); }
  if (s === 'bruma') { for (let i = 0; i < 10; i++) { const w = 190, x = ((hash(i, 2, 70) * 600 + clock * (5 + i) - cam.x) % (VW + w * 2) + VW + w * 2) % (VW + w * 2) - w, y = ((hash(i, 3, 70) * 900 - cam.y * .95) % (VH + 110) + VH + 110) % (VH + 110) - 80; g.globalAlpha = .34; g.drawImage(fogSprite(), Math.round(x), Math.round(y)); } g.fillStyle = '#e8f0f6'; g.globalAlpha = .14; g.fillRect(0, 0, VW, VH); }
  if (s === 'fuego') { g.globalAlpha = .15; g.fillStyle = '#f2994a'; g.fillRect(0, 0, VW, VH); g.globalAlpha = .7; for (let i = 0; i < n * .45; i++) { const x = ((hash(i, 1, 80) * VW + Math.sin(clock + i) * 6 + clock * 12 - cam.x) % VW + VW) % VW, y = ((hash(i, 2, 80) * VH + clock * (8 + hash(i, 3, 80) * 12) - cam.y) % VH + VH) % VH; g.fillStyle = i % 5 === 0 ? '#ff9a4a' : '#6b5a66'; g.fillRect(x | 0, y | 0, 1, 1); } }
  if (s === 'sol' && S.t < 1140) { g.globalAlpha = .09; g.fillStyle = '#ffe9a0'; g.fillRect(0, 0, VW, VH); g.globalAlpha = .75; g.fillStyle = '#fff4c0'; for (let i = 0; i < n * .3; i++) { const x = ((hash(i, 1, 90) * VW + Math.sin(clock * .7 + i * 2) * 8 - cam.x) % VW + VW) % VW, y = ((hash(i, 2, 90) * VH - clock * 6 - cam.y) % VH + VH) % VH; if (Math.sin(clock * 2 + i) > .2) g.fillRect(x | 0, y | 0, 1, 1); } }
  g.globalAlpha = 1;
}
const TINT = [[360, '#ffd9c4'], [450, '#ffffff'], [1020, '#ffffff'], [1110, '#ffc890'], [1170, '#c98fae'], [1240, '#6f74b8'], [1440, '#4a5196']];
function tintAt(t) { for (let i = 1; i < TINT.length; i++) if (t <= TINT[i][0]) { const a = TINT[i - 1], b = TINT[i]; return mix(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); } return TINT[TINT.length - 1][1]; }
function lights(ox, oy) {
  const t = S.demo ? 1105 : S.t, c = tintAt(t); if (c === '#ffffff') return; lg.globalCompositeOperation = 'source-over'; lg.fillStyle = c; lg.fillRect(0, 0, VW, VH);
  if (t > 1080) { const k = clamp((t - 1080) / 110, 0, 1); lg.globalCompositeOperation = 'lighter'; const li = (x, y, r, col, a) => { const X = ox(x), Y = oy(y); if (X < -r || Y < -r || X > VW + r || Y > VH + r) return; const q = lg.createRadialGradient(X, Y, 1, X, Y, r); q.addColorStop(0, col + Math.round(a * k * 255).toString(16).padStart(2, '0')); q.addColorStop(1, col + '00'); lg.fillStyle = q; lg.fillRect(X - r, Y - r, r * 2, r * 2); };
    for (const b of BUILD) li((b.x + b.w / 2) * 16, (b.y + b.h) * 16 - 6, 44, '#ffb860', .75); li(120, 288, 70 + Math.sin(clock * 2) * 5, '#ffe9a0', .9); li((VOLC.x + 4) * 16, VOLC.y * 16 - 34, 40, '#ff7a3a', .7); if (!S.demo) li(S.p.x * 16, S.p.y * 16 - 10, 52, '#ffd9a0', .62); li(328, 85, 60, '#8fd8c0', .35); if (S.flags.feast === S.day) li(20.5 * 16, 25 * 16, 110, '#ffc870', .8);
    for (const q in S.tiles) { const cr = S.tiles[q].c; if (cr && ripe(cr) && CROPS[cr.id].fam === 'bruma') { const [x, y] = q.split(',').map(Number); li(x * 16 + 8, y * 16 + 2, 16, '#a8c8ff', .6); } } }
  g.globalCompositeOperation = 'multiply'; g.drawImage(lightC, 0, 0); g.globalCompositeOperation = 'source-over';
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const el0 = now - last; if (el0 < 12) return; const dt = Math.min(.05, el0 / 1000); last = now;
  try { update(dt); if (mode === 'title') { const [x, y] = camGoal(); cam.x = Math.round(clamp(x - VW / 2, 0, Math.max(0, W * 16 - VW))); cam.y = Math.round(clamp(y - VH / 2, -10, H * 16 - VH)); } else snapCam(); render(); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, VW * Z, VH * Z); } catch (e) { window.__err = (e && e.stack) || String(e); console.error(e); }
}
// ---------- Entrada táctil y teclado ----------
const jEl = $('#joy');
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); startAudio(); if (busy() || joy) return; try { canvas.setPointerCapture(e.pointerId); } catch { } joy = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: 0, vx: 0, vy: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (!joy || e.pointerId !== joy.id) return; let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = Math.hypot(dx, dy); if (!joy.on && d > 9) { joy.on = 1; walk = null; jEl.hidden = false; jEl.style.left = joy.x + 'px'; jEl.style.top = joy.y + 'px'; } if (joy.on) { const m = Math.min(1, d / 34); joy.vx = d ? dx / d * m : 0; joy.vy = d ? dy / d * m : 0; const r = Math.min(d, 38); jEl.firstChild.style.transform = `translate(${dx / d * r || 0}px,${dy / d * r || 0}px)`; if (d > 62) { joy.x += dx / d * (d - 62); joy.y += dy / d * (d - 62); jEl.style.left = joy.x + 'px'; jEl.style.top = joy.y + 'px'; } } });
const endJoy = (e) => { if (!joy || e.pointerId !== joy.id) return; const j = joy; joy = null; jEl.hidden = true; if (!j.on && e.type === 'pointerup' && performance.now() - j.t < 500 && !busy()) tap(e.clientX, e.clientY); };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, endJoy);
function tap(px, py) {
  const k = canvas.width / innerWidth / Z, x = (px * k + cam.x) / 16, y = (py * k + cam.y) / 16, tx = Math.floor(x), ty = Math.floor(y); walk = null; if (acting) return;
  if (y < 8.2 && Math.abs(x - 20.5) < 4) return goTo((a, b) => b === 8 && a >= 19 && a <= 21, () => { S.p.dir = 'up'; openBeast(); });
  for (const id in npcs) { const n = npcs[id]; if (Math.abs(n.x - x) < .75 && y > n.y - 1.6 && y < n.y + .35) return goTo((a, b) => Math.hypot(a + .5 - n.x, b + .6 - n.y) < 1.6, () => { const q = interactAt(n.x, n.y); if (q) q.run(); }); }
  if (traderHere() && Math.hypot(x - 21.6, y - 54) < 1.8) return goTo((a, b) => b === 53, () => { S.p.dir = 'down'; openTrader(); });
  for (const b of BUILD) if (inR(tx, ty, b.x, b.y - 1, b.w, b.h + 1) || (b.door[0] === tx && b.door[1] === ty)) return goTo((a, c) => a === b.door[0] && c === b.door[1], () => { S.p.dir = 'up'; BACT[b.id](); });
  for (let i = 0; i < anims.length; i++) if (Math.hypot(anims[i].x - x, anims[i].y - .4 - y) < .8) return goTo((a, b) => Math.hypot(a + .5 - anims[i].x, b + .5 - anims[i].y) < 1.5, () => touchAnimal(i));
  const it = interactAt(tx + .5, ty + .5); if (it) return goTo(near1(tx, ty), it.run);
  const q = actionAt(tx, ty); if (q) { burst(tx + .5, ty + .5, '#fff8e8', 3); return goAct(tx, ty, q.a); }
  if (!solid(tx, ty)) { burst(x, y, '#fff8e8', 3); goTo((a, b) => a === tx && b === ty); }
}
addEventListener('keydown', (e) => { if (e.target.matches && e.target.matches('input,textarea')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = 1; if ((k === 'e' || k === ' ') && !e.repeat) { e.preventDefault(); if (fishing) fishing.e.dispatchEvent(new PointerEvent('pointerdown')); else if (!modal) actDown(); } if (k === 'Escape' && modal && $('.x', modal.el)) closeUI(); });
addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; delete keys[k]; if (k === 'e' || k === ' ') { if (fishing) fishing.down = 0; actUp(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') save(); joy = null; jEl.hidden = true; hold = null; keys = {}; if (au) au.c.suspend().catch(() => { }); } else if (au) au.c.resume().catch(() => { }); });
for (const t of ['pointerup', 'touchend']) addEventListener(t, () => { if (au) startAudio(); }, { passive: true }); // en iPhone solo soltar el dedo reactiva el sonido
addEventListener('pagehide', () => { if (mode === 'play') save(); }); addEventListener('blur', () => { keys = {}; }); addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60)); addEventListener('resize', resize); addEventListener('pointerdown', () => { if (au && au.c.state !== 'running') au.c.resume().catch(() => { }); }, true);
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (!e.target.closest('.pb,.dlg,textarea,input')) e.preventDefault(); }, { passive: false });
// ---------- Sin conexión ----------
async function offline() {
  if (!('serviceWorker' in navigator)) return setOffline('Este navegador no permite jugar sin conexión', false);
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); if (navigator.onLine) reg.update().catch(() => { });
    let rel = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || rel) return; rel = 1; if (mode === 'title' && !modal) location.reload(); else setOffline('Versión nueva lista: cierra la app y vuelve a abrirla', true); });
    await navigator.serviceWorker.ready; const url = new URL('index.html', location.href).href, mine = 'sanborondon-' + VERSION;
    for (let i = 0; i < 80; i++) {
      if (await caches.has(mine) && await (await caches.open(mine)).match(url)) { setOffline(navigator.onLine ? '✓ Listo para jugar sin conexión' : '✓ Jugando sin conexión', true); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); return; }
      if (i > 8) for (const k of await caches.keys()) if (k.startsWith('sanborondon-') && k !== mine && await (await caches.open(k)).match(url)) return setOffline('Versión nueva lista: cierra la app y vuelve a abrirla', true);
      await new Promise((r) => setTimeout(r, 300));
    }
    setOffline('Aún no está guardado para jugar sin conexión. Ábrelo otra vez con wifi.', false);
  } catch (e) { // sin red el registro puede fallar aunque el juego ya esté guardado: manda lo que haya en el móvil
    let ok = false; try { ok = !!navigator.serviceWorker.controller && !!(await caches.match(new URL('index.html', location.href).href, { cacheName: 'sanborondon-' + VERSION })); } catch { }
    setOffline(ok ? (navigator.onLine ? '✓ Listo para jugar sin conexión' : '✓ Jugando sin conexión') : 'No se ha podido guardar para jugar sin conexión', ok);
  }
}
// ---------- Arranque ----------
function demo() { newGame(0, ''); S.demo = 1; S.beast.awake = 1; for (let i = 0; i < 70; i++) { const c = Object.keys(CROPS), x = UP.x + i % 14, y = UP.y + Math.floor(i / 14); delete S.objs[key(x, y)]; S.tiles[key(x, y)] = { t: 1, w: 1, c: { id: c[Math.floor(x / 1) % c.length], g: 9 } }; } for (let i = 0; i < 70; i++) { const c = ['berros', 'papa', 'millo', 'seta'], x = LOWF.x + i % 14, y = LOWF.y + Math.floor(i / 14), k = key(x, y); delete S.objs[k]; if (x !== 20) S.tiles[k] = { t: 1, w: 1, c: { id: c[(y - LOWF.y) % 4], g: x % 5 ? 9 : 1 } }; } S.rng = 5; for (let i = 0; i < 3; i++) addAnimal('gallina'); addAnimal('cabra'); syncAnimals(); }
buildArt(); resize(); demo(); showTitle(); offline(); requestAnimationFrame(frame);
