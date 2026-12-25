// Juega partidas automáticas con las reglas reales para medir el ritmo. Uso: node tools/sim.mjs [partidas] [torpeza]
import fs from 'node:fs'; import vm from 'node:vm';
const rd = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace("'use strict';", '');
const N = +process.argv[2] || 20, CLUMSY = +process.argv[3] || 1.6, VERB = process.argv.includes('-v');
const bot = `
function run(CL, verb, seed) {
  newGame(0, 'Bot'); S.rng = seed; S.sel = null;
  const log = [], prod = [], goldAt = {}; let mins = 0; const cells = [];
  const F = [UP, LOWF].flatMap((r) => { const a = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) a.push([x, y]); return a; });
  give('s_papa', 12); S.step = 1; let pos = [10, 30];
  const spend = (m) => { S.t += m * timeRate(); }, go = (x, y) => { spend((Math.abs(x - pos[0]) + Math.abs(y - pos[1])) * .86 * CL); pos = [x, y]; };
  const act = (x, y) => { if (S.t > 1400) return null; const a = actionAt(x, y); if (!a || S.en < a.en) { if (a) { for (const f of ['mora', 'lapa', 'gofio']) if (has(f)) { eat(f); if (S.en >= a.en) break; } if (S.en < a.en) return null; } else return null; } go(x, y); spend(1.5 * CL); return doAction(x, y, 'right'); };
  // qué falta por entregar
  const wants = () => { const w = {}; const add = (n) => { for (const k in n) w[k] = (w[k] || 0) + n[k]; };
    if (!S.shells.calma) { add(PLACES.roque.need); return w; }
    for (const k of ['barco', 'playa', 'catarata', 'dragon']) if (!S.shells[PLACES[k].sea]) add(PLACES[k].need);
    add({ papa: 4, pimienta: 1, berros: 2, name: 1, platano: 1, millo: 1, te: 2, luna: 1 }); return w; };
  const target = () => { if (!S.shells.calma) return 'roque'; const o = [['barco'], ['playa'], ['catarata'], ['dragon']].map((a) => a[0]).filter((k) => !S.shells[k === 'barco' ? 'bruma' : k === 'playa' ? 'sol' : k === 'catarata' ? 'lluvia' : 'fuego']);
    const rdy = o.filter((k) => hasAll(PLACES[k].need)); const d = (k) => Math.max(Math.abs(PLACES[k].x - S.sea.x), Math.abs(PLACES[k].y - S.sea.y));
    if (rdy.length) return rdy.sort((a, b) => d(a) - d(b))[0]; return null; };
  offerAny = () => { const p = placeHere(); if (p && p !== 'final') { const s = PLACES[p].sea; if (!S.shells[s] && hasAll(PLACES[p].need)) { offer(p); log.push('d' + S.day + ' caracola ' + s + ' $' + S.money); } } };
  while (S.day < 120 && !S.flags.feast) {
    if (S.beast.awake) { offerAny(); if (S.day % 2 === 0 || S.beast.mood < 55) { go(20, 9); petBeast(); const c = S.beast.craving; if (has(c, 3)) feedBeast(c); } }
    if (placeHere() === 'final' && hasAll(FINALE.need)) offerFinal();
    // semillas
    const need = wants(), tg = target(), shop = seedStock().concat((TRADERS[sea()] || { seeds: [] }).seeds);
    const planted = {}; for (const k in S.tiles) { const c = S.tiles[k].c; if (c) planted[c.id] = (planted[c.id] || 0) + 1; }
    const cap = S.tools.regadera >= 2 ? 90 : S.tools.regadera === 1 ? 60 : 38; let live = Object.values(planted).reduce((a, b) => a + b, 0);
    const buyS = (c, n) => { n = Math.min(n, cap - live, Math.floor((S.money) / CROPS[c].seed)); if (n > 0 && shop.includes(c)) { buy('s_' + c, n, CROPS[c].seed); live += n; planted[c] = (planted[c] || 0) + n; } };
    for (const c in need) if (CROPS[c]) { const miss = need[c] - count(c) - (planted[c] || 0) * (CROPS[c].re ? 2 : 1); if (miss > 0) buyS(c, CROPS[c].re ? Math.ceil(miss / 2) : miss); }
    let goal = tg ? PLACES[tg] : null; if (finaleOpen()) goal = FINALE;
    if (goal) { const dx = goal.x - S.sea.x, dy = goal.y - S.sea.y; const fams = []; if (dx > 0) fams.push('papa'); if (dx < 0) fams.push('berros'); if (dy > 0) fams.push('millo'); if (dy < 0) fams.push('seta'); for (const f of fams) buyS(f, Math.floor((cap - live) / fams.length)); if (canSilbo() && (dx || dy)) silbar([Math.sign(dx), Math.sign(dy)]); }
    else { const best = shop.filter((c) => FAM[CROPS[c].fam].opp !== sea()).sort((a, b) => (CROPS[b].price - CROPS[b].seed) / CROPS[b].need - (CROPS[a].price - CROPS[a].seed) / CROPS[a].need); buyS(best[0], 10); if (best[1]) buyS(best[1], 10); }
    // campo
    for (const [x, y] of F) { const t = S.tiles[key(x, y)]; if (t && t.c && ripe(t.c)) act(x, y); }
    const seeds = Object.keys(S.inv).filter((k) => k.startsWith('s_'));
    let left = seeds.reduce((a, k) => a + S.inv[k], 0);
    for (const [x, y] of F) { if (left <= 0) break; const k = key(x, y); if (S.objs[k]) { if (S.objs[k].k === 'weed') act(x, y); else continue; } if (S.tiles[k] && S.tiles[k].c) continue; if (S.en < 30 && !S.tiles[k]) break; if (!S.tiles[k]) act(x, y); S.sel = Object.keys(S.inv).find((q) => q.startsWith('s_')) || null; if (S.sel) act(x, y); left = Object.keys(S.inv).filter((q) => q.startsWith('s_')).reduce((a, q) => a + S.inv[q], 0); }
    for (const [x, y] of F) { const t = S.tiles[key(x, y)]; if (t && t.c && !t.w) act(x, y); }
    // recoger, vecinos, encargos
    for (const k of Object.keys(S.objs)) { const o = S.objs[k]; if (o && (o.k === 'item' || o.k === 'bottle') && S.t < 1100) { const [x, y] = k.split(',').map(Number); act(x, y); } }
    for (const id in NPCS) { if (S.t > 1150) break; go(20, 25); spend(4 * CL); addPts(id, 12); const q = reqOf(id); if (q && hasAll(q.need) && !Object.keys(q.need).some((k) => need[k] && count(k) - q.need[k] < need[k])) { doRequest(id); log.push('d' + S.day + ' encargo ' + id); } }
    for (const a of S.animals) { collect(a); petAnimal(a); } while (S.trough < 8 && has('hierba')) { take('hierba'); S.trough++; }
    if (S.animals.length && S.trough < 4 && S.money > 200) { S.money -= 50; S.trough += 5; }
    if (goal && S.beast.awake) { const c = course(), dx = Math.sign(goal.x - S.sea.x), dy = Math.sign(goal.y - S.sea.y); if (dx * c.vx + dy * c.vy < 0) for (const k in S.tiles) { const t = S.tiles[k]; if (t.c && CROPS[t.c.id].re) { const d = FAM[CROPS[t.c.id].fam].dir; if (d[0] * dx + d[1] * dy < 0) delete t.c; } } }
    // cocinar para la fiesta
    for (const r in FINALE.need) if (!count(r) && cook(r)) log.push('d' + S.day + ' plato ' + r);
    // vender lo que sobra
    for (const k of Object.keys(S.inv)) { const it = ITEMS[k]; if (it.kind === 'semilla' || ['madera', 'piedra', 'hierba'].includes(k) || FINALE.need[k]) continue; const keep = (need[k] || 0) + (k === 'huevo' ? 5 : k === S.beast.craving ? 3 : 0); if (count(k) > keep && priceMul(k) >= 1) sell(k, count(k) - keep); else if (count(k) > keep + 20) sell(k, count(k) - keep); }
    // talar/picar y pescar con lo que quede
    if (S.day > 2) { let n = 0; for (const k of Object.keys(S.objs)) { const o = S.objs[k]; if (!o || S.en < 15 || n > 3 || S.t > 1250) break; if ((o.k === 'tree' && count('madera') < 40) || (o.k === 'rock' && count('piedra') < 40)) { const [x, y] = k.split(',').map(Number); while (S.objs[k] && S.en >= 3 && act(x, y)); n++; } } }
    while (S.en > 40 && S.t < 1300) { fishStart(); spend(55); const f = fishRoll(); if (rnd() < .75) fishLand(f); }
    for (const u of ['regadera', 'azada', 'zurron', 'regadera', 'acequia', 'azada', 'zurron', 'cana', 'cama']) if (upCost(u) && S.money > upCost(u).cost + 150 && upgrade(u)) log.push('d' + S.day + ' mejora ' + u + ' ' + S.tools[u]);
    if (!S.animals.length && S.money > 420 && shellCount() >= 1) { S.money -= 220; addAnimal('gallina'); log.push('d' + S.day + ' gallina'); }
    if ([5, 10, 15, 20, 30, 40].includes(S.day)) goldAt[S.day] = S.money + '/' + S.stats.earned;
    const real = (S.t - 360) * MIN_REAL / timeRate() / 60; mins += real + .6; // +36 s de menús y diálogos
    if (S.sea.stay && !(placeHere() && placeHere() !== 'final' && !S.shells[PLACES[placeHere()].sea] && !hasAll(PLACES[placeHere()].need) && placeHere() === 'roque')) S.sea.stay = 0;
    if (placeHere() === 'final') S.sea.stay = 1;
    const from = key(S.sea.x, S.sea.y); pos = [10, 30]; const r = sleep(); if (r.sank) log.push('d' + S.day + ' inmersión'); if (verb) console.log('d' + S.day, from + '>' + key(S.sea.x, S.sea.y), 'mag', r.course.mag.toFixed(1), 'obj', target(), 'mood', S.beast.mood | 0, '$' + S.money, JSON.stringify(S.inv));
  }
  return { days: S.day, mins, shells: shellCount(), feast: !!S.flags.feast, earned: S.stats.earned, log, goldAt, recipes: S.recipes.length, reqs: Object.values(S.npc).map((n) => n.rq), pos: key(S.sea.x, S.sea.y), inv: JSON.stringify(S.inv) + JSON.stringify(S.shells) + ' $' + S.money, miss: Object.keys(FINALE.need).filter((k) => !count(k)) };
}
let offerAny; globalThis.OUT = []; for (let i = 0; i < ${N}; i++) OUT.push(run(${CLUMSY}, ${VERB}, 1234567 * (i + 1) >>> 0));`;
const ctx = vm.createContext({ console, Math, Date, JSON }); vm.runInContext(rd('data.js') + rd('core.js') + bot, ctx);
const o = ctx.OUT, med = (f) => o.map(f).sort((a, b) => a - b)[o.length >> 1];
if (process.argv.includes('-f')) for (const [i, r] of o.entries()) if (!r.feast) console.log('SIN TERMINAR', i, r.log.slice(-6), 'faltan', r.miss, 'recetas', r.recipes, 'mar', r.pos, r.inv);
if (N <= 2) for (const r of o) console.log(r.log.join('\n'), r.goldAt, 'encargos', r.reqs, 'faltan', r.miss);
console.log({ partidas: o.length, terminan: o.filter((r) => r.feast).length, dias: [Math.min(...o.map((r) => r.days)), med((r) => r.days), Math.max(...o.map((r) => r.days))], horas: (med((r) => r.mins) / 60).toFixed(2), ganado: med((r) => r.earned), caracolas: med((r) => r.shells) });
