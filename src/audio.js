// ================= Música y sonidos (todo sintetizado) =================
let opt = { music: true, sfx: true }; try { opt = { ...opt, ...JSON.parse(localStorage.getItem('sanborondon.ajustes') || '{}') }; } catch { }
function saveOpt() { try { localStorage.setItem('sanborondon.ajustes', JSON.stringify(opt)); } catch { } if (au) au.mus.gain.setTargetAtTime(opt.music ? .5 : 0, au.c.currentTime, .1); }
let au = null;
function startAudio() {
  if (au) { if (au.c.state !== 'running') au.c.resume().catch(() => { }); return; }
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // respeta el modo silencio y no corta tu música
    const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createDynamicsCompressor(); out.connect(c.destination);
    const mus = c.createGain(), fx = c.createGain(), del = c.createDelay(.6), fb = c.createGain(), lp = c.createBiquadFilter(); mus.gain.value = opt.music ? .5 : 0; fx.gain.value = .55; del.delayTime.value = .33; fb.gain.value = .28; lp.type = 'lowpass'; lp.frequency.value = 2200;
    mus.connect(out); fx.connect(out); mus.connect(del); del.connect(lp); lp.connect(fb); fb.connect(del); fb.connect(out);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    au = { c, mus, fx, nb, next: 0, step: 0 }; c.resume().catch(() => { }); setInterval(schedule, 90);
  } catch { au = null; }
}
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function tone(m, t, dur, vol, type, dest, o = {}) { const c = au.c, os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(hz(m), t); if (o.to !== undefined) os.frequency.exponentialRampToValueAtTime(hz(o.to), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0008, t + dur); os.connect(g); if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); f.connect(dest); } else g.connect(dest); os.start(t); os.stop(t + dur + .03); }
function noise(t, dur, vol, f, q, dest, type = 'bandpass') { const c = au.c, s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = au.nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * .5, dur + .05); }
// Cada mar tiene su canción: acordes, tono y una melodía escrita en grados de la escala
const MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], MIN = [0, 2, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11];
const SONGS = {
  calma:  { bpm: 88,  root: 60, sc: MAJ, ch: [0, 4, 5, 3, 0, 4, 3, 4], mel: '4.32 1.2. 3.21 0... 4.56 7.6. 5.43 4... 4.32 1.2. 3.45 2... 3.21 0.1. 0... ....' },
  sol:    { bpm: 104, root: 62, sc: MAJ, ch: [0, 3, 0, 4, 5, 3, 4, 0], mel: '2424 5.4. 3535 6.5. 2424 7.6. 5432 1... 7675 6.5. 6564 5.4. 5453 4.3. 2.1. 0...' },
  lluvia: { bpm: 80,  root: 57, sc: DOR, ch: [0, 3, 0, 6, 5, 3, 0, 0], mel: '4... 3.2. 0... 2... 4... 6.5. 4... .... 7... 6.5. 4... 3.4. 2... 0.1. 0... ....' },
  fuego:  { bpm: 96,  root: 57, sc: MIN, ch: [0, 5, 6, 0, 3, 0, 4, 0], mel: '0.02 3.2. 0.02 4.3. 5.54 3.2. 4... .... 7.76 5.4. 5.54 3.2. 4.43 2.1. 0... ....' },
  bruma:  { bpm: 72,  root: 59, sc: LYD, ch: [0, 1, 0, 5, 3, 1, 0, 0], mel: '4... .6.. 3... .... 7... .4.. 5... .... 4... .2.. 3... .1.. 0... .... .... ....' },
};
function schedule() {
  if (!au || au.c.state !== 'running' || document.hidden) return; const c = au.c; if (au.next < c.currentTime) au.next = c.currentTime + .08;
  while (au.next < c.currentTime + .35) {
    const id = S ? sea() : 'calma', so = SONGS[id], st = 60 / so.bpm / 4 * 2, i = au.step % 64, loop = Math.floor(au.step / 64) % 4, t = au.next, night = S && S.t > 1200 && mode === 'play';
    if (opt.music) {
      const deg = (d) => so.root + so.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), ch = so.ch[Math.floor(i / 8)], m = au.mus, q = i % 8;
      if (q === 0) tone(deg(ch) - 24, t, st * 6, .3, 'triangle', m); if (q === 4 && !night) tone(deg(ch + 4) - 24, t, st * 3, .2, 'triangle', m);
      const arp = [0, 2, 4, 2, 7, 4, 2, 4][q]; if (!night || q % 2 === 0) { tone(deg(ch + arp), t, .42, .1, 'triangle', m); tone(deg(ch + arp) + 12, t, .12, .022, 'square', m, { lp: 2600 }); } // timple
      const n = so.mel.replace(/ /g, '')[i]; if (n && n !== '.' && loop !== 3 && !(night && loop % 2)) tone(deg(+n) + 12, t, st * 2.6, .085, loop === 2 ? 'triangle' : 'square', m, { lp: 1500, a: .02 });
      if (!night && loop && id !== 'bruma' && id !== 'lluvia') { if (q % 4 === 2) noise(t, .05, .05, 6500, 1, m); if (q === 0) noise(t, .08, .07, 160, 1, m); }
    }
    au.step++; au.next += st;
  }
}
function sfx(n) {
  if (!au || !opt.sfx || au.c.state !== 'running') return; const t = au.c.currentTime + .005, f = au.fx, T1 = (m, d, l, v, ty = 'square', o) => tone(m, t + d, l, v, ty, f, o);
  switch (n) {
    case 'ui': T1(79, 0, .06, .09); break; case 'talk': T1(66 + Math.random() * 5, 0, .035, .035); break;
    case 'till': noise(t, .11, .5, 380, 1.4, f); noise(t + .05, .1, .3, 900, 1, f); break; case 'water': noise(t, .25, .25, 2300, 1.2, f); noise(t + .08, .2, .18, 3400, 2, f); break;
    case 'sow': noise(t, .06, .25, 1500, 2, f); T1(72, .03, .07, .08, 'triangle'); break; case 'harvest': T1(76, 0, .08, .13); T1(83, .07, .13, .13); break; case 'pick': T1(81, 0, .07, .1, 'triangle'); T1(88, .05, .1, .1, 'triangle'); break;
    case 'chop': noise(t, .09, .6, 700, 1.5, f); T1(45, 0, .09, .25, 'triangle'); break; case 'rock': noise(t, .07, .5, 2600, 3, f); T1(90, 0, .05, .08); break; case 'break': noise(t, .3, .5, 500, .8, f); T1(40, 0, .2, .3, 'triangle'); break;
    case 'coin': T1(83, 0, .07, .1); T1(88, .07, .2, .1); break; case 'eat': noise(t, .07, .3, 1000, 2, f); noise(t + .12, .07, .3, 900, 2, f); T1(76, .22, .12, .08, 'triangle'); break;
    case 'bad': T1(52, 0, .14, .12); T1(48, .12, .2, .12); break; case 'cast': noise(t, .25, .2, 1800, 1, f); break; case 'plop': T1(74, 0, .16, .2, 'sine', { to: 55 }); break; case 'bite': T1(84, 0, .08, .2); T1(84, .11, .08, .2); break;
    case 'win': [67, 71, 74, 79].forEach((m, i) => T1(m, i * .08, .2, .1)); break; case 'heart': [74, 78, 81].forEach((m, i) => T1(m, i * .09, .25, .1, 'triangle')); break;
    case 'shell': [60, 64, 67, 71, 74, 79].forEach((m, i) => T1(m, i * .16, 1.4, .12, 'triangle', { a: .04 })); break; case 'sleep': [72, 67, 64, 60].forEach((m, i) => T1(m, i * .2, .5, .12, 'triangle')); break;
    case 'call': T1(43, 0, 1.3, .3, 'sine', { to: 50, a: .15 }); T1(55, .1, 1.2, .1, 'triangle', { to: 62, a: .2 }); break;
  }
}
