/* ================= AUDIO: effects and a soft lofi loop, separate volumes ================= */
const acOn = A => A && A.state === 'running'; // a stopped audio system (music app, call) would only collect sounds that never end
let acT = 0, AC = null, sfxG = null, musG = null, noiseB = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return null } sfxG = AC.createGain(); sfxG.connect(AC.destination); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; musG = AC.createGain(); musG.connect(lp).connect(AC.destination); const n = AC.sampleRate; noiseB = AC.createBuffer(1, n, n); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; setVol() }
  if (AC.state !== 'running') { const n = performance.now(); if (n - acT > 700) { acT = n; try { AC.resume().catch(() => 0) } catch (e) { } } } return AC
}
function setVol() { if (!AC) return; sfxG.gain.value = st.set.sfx; musG.gain.value = st.set.mus * .55 }
function tone(f, d, type, v, delay, to) {
  try {
    if (st.set.sfx <= 0) return; const A = ac(); if (!acOn(A)) return;
    const t0 = A.currentTime + (delay || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .15, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(sfxG); o.start(t0); o.stop(t0 + d + .05)
  } catch (e) { }
}
function noise(d, f, v, type, delay) { try { if (st.set.sfx <= 0) return; const A = ac(); if (!acOn(A)) return; const t = A.currentTime + (delay || 0), s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; fl.type = type || 'bandpass'; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(sfxG); s.start(t, Math.random() * .5); s.stop(t + d + .05) } catch (e) { } }
const SFX = {
  click: () => tone(700, .06, 'sine', .07), deal: () => { tone(320, .05, 'square', .04); tone(480, .06, 'square', .04, .07) }, drop: () => tone(160, .12, 'triangle', .1, 0, 90),
  pling: t => { const f = 420 * Math.pow(2, (t - 1) / 4); tone(f, .25 + t * .05, 'sine', .13); if (t >= 4) tone(f * 1.5, .3 + t * .05, 'sine', .07, .08); if (t >= 8) tone(f * 2, .6 + t * .05, 'sine', .06, .2) },
  fan: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .35, 'triangle', .1, i * .09)), coin: () => { tone(988, .08, 'square', .04); tone(1318, .18, 'square', .04, .08) },
  lvl: () => [660, 880, 1175].forEach((f, i) => tone(f, .16, 'triangle', .08, i * .06)),
  ding: () => { tone(1318, .5, 'sine', .1); tone(1046, .7, 'sine', .09, .16) }, bell: () => [523, 1046, 1568, 2093].forEach((f, i) => tone(f, 2.2 - i * .3, 'sine', .13 / (i + 1))),
  clover: j => { j = j || 0; tone(1200 + j * 200, .15, 'sine', .09); tone(1600 + j * 300, .3 + j * .15, 'sine', .09, .12); if (j) tone(2400 + j * 300, .4 + j * .2, 'sine', .06, .26) },
  jump: () => tone(300, .12, 'sine', .05, 0, 620), land: () => tone(140, .08, 'triangle', .06), no: () => tone(180, .15, 'square', .04), news: () => { tone(880, .12, 'triangle', .07); tone(660, .18, 'triangle', .07, .12); tone(990, .25, 'triangle', .07, .26) }, whoosh: () => tone(900, .3, 'sine', .05, 0, 200),
  step: k => { const f = 330 * Math.pow(2, k / 5); tone(f, .16, 'triangle', .11); tone(f * 2, .1, 'square', .025); noise(.05, 1800, .1) }, rattle: () => { for (let i = 0; i < 5; i++) noise(.04, 900 + i * 120, .16, 'bandpass', i * .07) }, riser: () => { noise(.62, 1400, .12); tone(180, .62, 'sawtooth', .035, 0, 720) },
  dark: () => { tone(420, .55, 'sawtooth', .07, 0, 32); tone(120, .5, 'sine', .2, 0, 30); noise(.3, 500, .16, 'lowpass') }, heart: i => { tone(62 + i * 5, .2, 'sine', .42, 0, 34); tone(54 + i * 5, .26, 'sine', .34, .15, 30); noise(.09, 260, .2, 'lowpass'); tone(660 + i * 130, .5, 'triangle', .03 + i * .008) },
  tick: i => { noise(.03, 3400, .3, 'highpass'); tone(i % 2 ? 1500 : 1900, .04, 'square', .05); tone(120, .07, 'sine', .16, 0, 60) }, toll: () => [98, 196, 294, 392, 523].forEach((f, i) => tone(f, 2.6 - i * .3, 'sine', .22 / (i * .6 + 1))),
  clunk: i => { noise(.12, 500, .4, 'lowpass'); tone(92 + i * 8, .28, 'square', .06, 0, 40); tone(60, .25, 'sine', .35, 0, 32); noise(.5, 5200, .03, 'highpass', .05) }, lock: i => { noise(.06, 2600, .35); tone(180 + i * 50, .12, 'square', .07, 0, 70); tone(880 + i * 220, .35, 'triangle', .05, .02) },
  choir: i => [[262, 330, 392], [294, 370, 440], [349, 440, 523, 698]][i].forEach((f, j) => { tone(f, 1.5, 'triangle', .07, j * .02); tone(f * 2, 1.2, 'sine', .035, .05 + j * .02) }), gong: i => { tone(58 - i * 3, 1.2, 'sine', .38, 0, 34); tone(233 - i * 12, .9, 'triangle', .05, 0, 120); noise(.7, 700 + i * 200, .09) },
  emerge: d => { tone(55, d, 'sine', .001, 0, 58); [[65.4, 0], [98, .18], [130.8, .36], [196, .54], [261.6, .7]].forEach(([f, q], i) => { const l = d * (1 - q); tone(f, l, 'sawtooth', .016 + i * .004, d * q, f * 1.01); tone(f * 2, l, 'sine', .05, d * q) }); [0, .28, .52, .72, .87].forEach((q, i) => { tone(60 + i * 4, .24, 'sine', .3 + i * .04, d * q, 32); noise(.09, 260, .12, 'lowpass', d * q) }); noise(d * .5, 1800, .05, 'bandpass', d * .5) },
  quake: () => { for (let i = 0; i < 9; i++) noise(.12, 240 + i * 40, .16 + i * .02, 'lowpass', i * .085); tone(70, .8, 'sawtooth', .07, 0, 300); tone(240, .8, 'triangle', .05, 0, 1500); noise(.8, 2200, .1) }, boom: () => { tone(110, .9, 'sine', .5, 0, 26); noise(.7, 420, .42, 'lowpass'); noise(.35, 3000, .14, 'highpass') },
  burst: t => { noise(.45, t >= 5 ? 700 : 1600, .3, 'lowpass'); tone(90, .35, 'sine', .22, 0, 40); [1, 1.25, 1.5, 2].slice(0, t >= 5 ? 4 : t >= 3 ? 3 : 2).forEach((m, i) => tone(523 * m, .5 + t * .06, 'triangle', .08, i * .03)) },
  merge: s => { const f = 660 * Math.pow(1.19, s); tone(f, .09, 'triangle', .09); tone(f * 1.5, .22, 'triangle', .09, .07) },
  crack: () => { noise(.25, 2400, .3); tone(220, .2, 'square', .05, 0, 80) }, build: () => { for (let i = 0; i < 8; i++) { noise(.05, 3000, .18, 'bandpass', i * .22); tone(300, .05, 'square', .03, i * .22) } },
  train: () => { noise(1.6, 300, .25, 'lowpass'); for (let i = 0; i < 6; i++) noise(.08, 1200, .12, 'bandpass', .15 + i * .22); tone(660, .5, 'sine', .05, 1.2); tone(550, .6, 'sine', .05, 1.45) },
  loot: r => { const f = [880, 990, 1175, 1400][r]; tone(f, .12, 'triangle', .08); tone(f * 1.25, .2, 'triangle', .08, .1); if (r >= 2) tone(f * 1.5, .35, 'sine', .07, .2); if (r >= 3) [1, 1.25, 1.5, 2].forEach((m, i) => tone(f * m, .3, 'sine', .05, .35 + i * .08)) },
  horn: () => { tone(330, .25, 'sawtooth', .05); tone(415, .25, 'sawtooth', .04) }, pop: () => noise(.3, 900, .25, 'lowpass'),
  glitch: () => { for (let i = 0; i < 26; i++) tone(rnd(120, 1800), .06, 'square', .05, i * .09); tone(800, 2.6, 'sawtooth', .04, 0, 60) }
};
const PROG = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; // Fmaj7 Em7 Dm7 Cmaj7
const MUS = { next: 0, step: 0, timer: 0 }, mtof = n => 440 * Math.pow(2, (n - 69) / 12);
function mnote(f, t, d, type, v, att) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(musG); o.start(t); o.stop(t + d + .05) }
function mhit(t, k) {
  if (k === 'k') { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + .18); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(musG); o.start(t); o.stop(t + .3); return }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; f.type = k === 's' ? 'bandpass' : 'highpass'; f.frequency.value = k === 's' ? 1800 : 7000; g.gain.setValueAtTime(k === 's' ? .16 : .04, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 's' ? .18 : .05)); s.connect(f).connect(g).connect(musG); s.start(t, Math.random() * .5); s.stop(t + .25)
}
function musicTick() {
  if (!acOn(AC) || st.set.mus <= 0 || document.hidden) return;
  const fast = rushOn() || !!crash || st.boost.ny > 0 || nyLeft !== null, e8 = 60 / (fast ? 100 : 76) / 2;
  if (MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
  while (MUS.next < AC.currentTime + .35) {
    const s = MUS.step % 32, ch = PROG[Math.floor(s / 8)], tt = MUS.next + (s % 2 ? e8 * .16 : 0), b = s % 8;
    if (b === 0) ch.forEach((n, i) => mnote(mtof(n), tt + i * .015, e8 * 8.5, 'triangle', .04, .25));
    if (b === 0 || b === 5) mnote(mtof(ch[0] - 12), tt, e8 * 2.5, 'sine', .15, .02);
    if (Math.random() < (s % 2 ? .2 : .3)) mnote(mtof(pick(ch) + 12 + pick([0, 0, 2])), tt, e8 * 2, 'sine', .045, .005);
    if (b === 0 || (b === 3 && fast)) mhit(tt, 'k'); if (b === 4) mhit(tt, 's'); if (fast || s % 2 === 0) mhit(tt, 'h');
    MUS.next += e8; MUS.step++;
  }
}
function startMusic() { if (MUS.timer || !ac()) return; MUS.timer = setInterval(musicTick, 100) }
addEventListener('pointerdown', startMusic); addEventListener('keydown', startMusic);

/* ================= ONE-OFF ANIMATIONS ================= */
const anims = [];
function anim(f) { anims.push({ t: 0, f }) }
const easeOutBack = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
const easeOutBounce = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375 };
function popAt(x, y, z, col, txt, w) { const s = tagSprite(txt, col, w || 2.2); s.position.set(x, y, z); S.add(s); anim(tt => { s.position.y = y + tt * 1.1; s.material.opacity = Math.max(0, 1 - tt / 1.8); if (tt > 1.8) { S.remove(s); s.material.map.dispose(); s.material.dispose(); return false } }) }
function dust(x, y, z, n) { // light dust, one soft puff per step
  const one = n === 1, k = one ? 2 : n + 2, c = 0xE9DDC8; for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, v = one ? .7 : rnd(1.6, 3); wfx().add({ k: FK.smoke, p: fxU.set(x + rnd(-.12, .12), y + .12, z + rnd(-.12, .12)), v: fxV.set(Math.cos(a) * v, rnd(.3, .8), Math.sin(a) * v), c, s0: one ? .07 : .12, s1: one ? .2 : rnd(.28, .42), l: one ? .4 : .6, dr: 5, r: rnd(0, 6), a: .55, add: 0, fo: .2 }) }
}
let coinT = 0;
// a worker at a desk found a clover: they jump up, it glows, and it flies to the counter
const clvSvg = c => `<svg viewBox="0 0 24 24" fill="${c}"><circle cx="8" cy="8" r="4.4"/><circle cx="16" cy="8" r="4.4"/><circle cx="8" cy="16" r="4.4"/><circle cx="16" cy="16" r="4.4"/></svg>`;
function cloverFx(i, j) {
  const s = deskSlots[i], v = deskVis[i], c = CLV[j]; if (!ok3d || !s || s.fl !== curFloor || view.scene) return; const at = new T.Vector3(s.wx, s.wy + 2.6, s.wz); wfx().ring(at, c[2], 1.1 + j * .6); wfx().rise(at, c[2], 14 + j * 14, .9); wfx().sparks(at, c[2], 10 + j * 14, .6 + j * .25); if (v && !v.hold) { v.av.mood = 'happy'; v.av.moodT = 3; playAct(v.av, 'raise', { sp: 1.1 }) }
  if (cur || cine || PU.on) return; const q = at.clone().project(cam); if (q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) return; const t = $('#clovers .cl[data-cl="' + c[0] + '"]') || $('#clovers'); hudFly('item', clvSvg(c[2]), (q.x * .5 + .5) * app.clientWidth, (.5 - q.y * .5) * app.clientHeight, t, .5, .5)
}
function coinPop(x, z) { const s = sprite(TX.coin, .55, .55); s.position.set(x, 3.0, z); S.add(s); anim(tt => { s.position.y = 3 + tt * .9; s.material.opacity = Math.max(0, 1 - tt / 1.2); if (tt > 1.2) { S.remove(s); s.material.dispose(); return false } }) }
function burst(at, L, col) { // a deal at the table: notes and sparks, stronger for rarer workers
  const n = [5, 9, 14, 22, 30][L], c = col || 0xFFD24A, P = .55 + L * .16; if (L > 0) wfx().ring(at, c, 1 + L * .55); if (L > 1) wfx().hit(at, c, .45 + L * .2, { smoke: 0 }); else wfx().sparks(at, c, 5 + L * 5, .5 + L * .15);
  wfx().cubes(at, 0x6FCB5A, n, P, { h: .5, l: 1.5, g: 5, dr: 1.4 })
}
function sparks(at, col, n) { n = n || 18; wfx().ring(at, col, .6 + n * .03); wfx().sparks(at, col, Math.round(n * .7), .45 + n * .012); wfx().cubes(at, col, Math.round(n * .3), .6) }
function fireworks(sec) {
  let t = 0, nx = 0; const cols = [0xFF4F8B, 0xFFD24A, 0x22D3FF, 0x7EE33E, 0xA24CFF, 0xFFFFFF];
  anim((tt, dt) => { t += dt; if (t > nx) { nx = t + rnd(.3, .55); const at = new T.Vector3(rnd(-20, 20), rnd(24, 40), rnd(-12, 12)), c = pick(cols), c2 = pick(cols); SFX.pop(); wfx().add({ k: FK.star, p: at, s0: 5, s1: 6, l: .1, b: 1.6 });
      for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - y * y), a = i * 2.4, s = rnd(13, 16); wfx().add({ k: i % 3 ? FK.streak : FK.glow, o: i % 3 ? 1 : 0, p: at, v: fxV.set(Math.cos(a) * q * s, y * s, Math.sin(a) * q * s), c, c1: c2, s0: i % 3 ? .12 : .5, s1: .04, h: 8, l: rnd(1.1, 1.6), dr: 1.7, g: 4, b: 1.6, fo: .5, e: 'i' }) } }
    return t < sec })
}
function ringBell() { const b = bellG.userData.bell; anim(tt => { b.rotation.z = Math.sin(tt * 14) * .55 * Math.max(0, 1 - tt / 1.8); return tt < 1.8 }); burst(new T.Vector3(9.4, 4, 0), 4); WSH.add(.5) }
function fadeFlash() { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on') }
const toScreen = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * app.clientWidth, (1 - p.y) / 2 * app.clientHeight] };

/* ---------- HUD effects: confetti, flying shares and coins, merge and mutation cards, achievement badge ---------- */
function hudFly(cls, html, x0, y0, el, delay, size) {
  const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'fly ' + cls; d.innerHTML = html; d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; $('#fxl').appendChild(d);
  setTimeout(() => { d.style.transform = `translate(${r.left + r.width / 2 - x0}px,${r.top + r.height / 2 - y0}px) scale(${size || .5})`; d.style.opacity = '.2' }, 30 + (delay || 0)); setTimeout(() => d.remove(), 900 + (delay || 0)); return d
}
function confetti() { if (RM) return; const cols = ['#FF4F8B', '#FFD24A', '#22D3FF', '#7EE33E', '#A24CFF']; for (let i = 0; i < 26; i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.left = rnd(30, 70) + '%'; d.style.background = pick(cols); d.style.setProperty('--dx', rnd(-160, 160) + 'px'); d.style.animationDelay = rnd(0, .25) + 's'; $('#fxl').appendChild(d); setTimeout(() => d.remove(), 1800) } }
let flashK = null; // [worker key, colour]: the card that lights up at the next draw of the team window
// merging and mutating never cover the screen: the new card in the list lights up (cardFlash after the window is drawn),
// outside the window it is one line in the feed
function mergeFx(u, m, s) { if (cur) return; st.feed.unshift(['#FFC928', u.name + ' ' + '★'.repeat(s)]); st.feed.length = Math.min(st.feed.length, 3); drawFeed() }
function cardFlash(k, cls) { const c = document.querySelector(`#wb .wk[data-w="${k}"]`); if (!c) return; c.classList.remove('mg'); void c.offsetWidth; c.style.setProperty('--mc', cls || '#FFC928'); c.classList.add('mg') }
function mutateFx(k, to) {
  const { u } = parseK(k), col = ['#fff', '#FFC928', '#7FE3FF', '#FF4FD8'][to], i = st.desks.indexOf(k); flashK = [k, col];
  if (i >= 0 && deskSlots[i] && deskSlots[i].fl === curFloor) { const s = deskSlots[i]; sparks(new T.Vector3(s.wx, s.wy + 2.6, s.wz), new T.Color(col), 30); popAt(s.wx, s.wy + 4.2, s.wz, col, MUT[to].n + '!') }
}
function achBadge(a) { const d = document.createElement('div'); d.className = 'toast gold achb'; d.innerHTML = `<small>Achievement</small><b>${esc(a[1])}</b><span>${esc(a[5])}</span>`; const t = $('#toasts'); t.appendChild(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), 3600) }

/* ---------- item icons (simple vector pictures) and the loot drop ---------- */
const ICON = {
  lucky: '<rect x="6" y="12" width="36" height="24" rx="5" fill="#3FB523"/><circle cx="6" cy="24" r="4" fill="#fff"/><circle cx="42" cy="24" r="4" fill="#fff"/><text x="24" y="30" text-anchor="middle" font-family="Fredoka,Arial" font-weight="700" font-size="15" fill="#fff">×10</text>',
  coffee: '<path d="M12 18h22v14a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" fill="#fff" stroke="#8A5A2B" stroke-width="3"/><path d="M34 22h3a5 5 0 0 1 0 10h-3" fill="none" stroke="#8A5A2B" stroke-width="3"/><rect x="14" y="20" width="18" height="6" fill="#8A5A2B"/><path d="M18 8c-2 3 2 4 0 7M25 8c-2 3 2 4 0 7" stroke="#B8C4D2" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  tax: '<path d="M13 6h22v36l-4-3-3 3-4-3-4 3-3-3-4 3z" fill="#fff" stroke="#3B6A92" stroke-width="3" stroke-linejoin="round"/><text x="24" y="29" text-anchor="middle" font-family="Fredoka,Arial" font-weight="700" font-size="17" fill="#1C8A14">$</text>',
  energy: '<rect x="14" y="6" width="20" height="36" rx="5" fill="#0EA5E0" stroke="#035E8A" stroke-width="3"/><path d="M26 12l-7 13h6l-3 11 8-14h-6z" fill="#FFD24A"/>',
  potion: '<path d="M19 6h10v10l9 16a7 7 0 0 1-6 10H16a7 7 0 0 1-6-10l9-16z" fill="#A24CFF" stroke="#5A1FA0" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="32" r="3" fill="#E9D2FF"/><circle cx="28" cy="27" r="2" fill="#E9D2FF"/>',
  insider: '<rect x="7" y="10" width="34" height="28" rx="3" fill="#fff" stroke="#3B6A92" stroke-width="3"/><rect x="11" y="14" width="12" height="10" fill="#0EA5E0"/><path d="M27 16h10M27 21h10M11 29h26M11 33h20" stroke="#3B6A92" stroke-width="2.5"/>',
  umbrella: '<path d="M6 24a18 18 0 0 1 36 0z" fill="#FF4F8B" stroke="#C21E5C" stroke-width="3" stroke-linejoin="round"/><path d="M24 24v13a4 4 0 0 1-8 0" fill="none" stroke="#3B6A92" stroke-width="3" stroke-linecap="round"/>',
  paint: '<path d="M12 16h24l-3 24H15z" fill="#FFC928" stroke="#B07800" stroke-width="3" stroke-linejoin="round"/><ellipse cx="24" cy="16" rx="12" ry="4" fill="#FFE27A" stroke="#B07800" stroke-width="3"/><path d="M30 16c0 6 4 6 4 10" stroke="#FFC928" stroke-width="4" fill="none" stroke-linecap="round"/>',
  dust: '<path d="M10 18l6-8h16l6 8-14 22z" fill="#9BEAFF" stroke="#1F86D6" stroke-width="3" stroke-linejoin="round"/><path d="M10 18h28M16 10l4 8 4 22M32 10l-4 8-4 22" stroke="#1F86D6" stroke-width="2" fill="none"/>',
  star: '<path d="M24 5l5.6 12 13 1.5-9.7 8.8 2.7 12.9L24 33.8 12.4 40.2l2.7-12.9-9.7-8.8 13-1.5z" fill="#FFD24A" stroke="#B07800" stroke-width="3" stroke-linejoin="round"/>',
  rainbow: '<rect x="17" y="14" width="14" height="28" rx="4" fill="#fff" stroke="#3B6A92" stroke-width="3"/><rect x="20" y="8" width="8" height="6" fill="#3B6A92"/><path d="M8 12a16 16 0 0 1 10-6" stroke="#FF4F8B" stroke-width="3" fill="none"/><path d="M6 18a20 20 0 0 1 8-10" stroke="#FFD24A" stroke-width="3" fill="none"/><path d="M5 24a24 24 0 0 1 5-12" stroke="#22D3FF" stroke-width="3" fill="none"/>'
};
const icon = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[k] || ICON.lucky}</svg>`;
// loot drop rules: never over an open window, during a cutscene or the subway ride; from Auto-Invest only Rare and
// better items get the animation (common ones just bump the Items badge), and at most one every 25 seconds
const lootQ = []; let lootOn = false, lootLast = -99;
function itemGot(item, manual) {
  const R = itemRar(item), quiet = cur || cine || app.classList.contains('riding') || (!manual && (R < 1 || clock - lootLast < 25));
  if (quiet) { bumpItems(); if (!cur && !cine) { st.feed.unshift([RARC[R] === '#FFFFFF' ? '#7EE33E' : RARC[R], '+1 ' + ITEMS[item][0]]); st.feed.length = Math.min(st.feed.length, 3); drawFeed() } return }
  lootLast = clock; if (manual) dropPackage(item); lootFx(item)
}
function bumpItems() { const b = $('#bdi'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump') }
function lootFx(item) { if (lootOn) { if (lootQ.length < 1) lootQ.push(item); return } if (cur) { bumpItems(); return } lootOn = true;
  const R = itemRar(item), big = R >= 2, c = RARC[R] === '#FFFFFF' ? '#7EE33E' : RARC[R], d = document.createElement('div'); d.className = 'loot' + (big ? ' big' : ''); d.style.setProperty('--rc', c);
  const ib = $('[data-open=items]').getBoundingClientRect(); if (big) { d.style.left = '50%'; d.style.top = '44%' } else { d.style.left = (ib.right + 92) + 'px'; d.style.top = Math.max(110, ib.top + ib.height / 2 + 20) + 'px' }
  d.innerHTML = `<div class="rays"></div><div class="box"><div class="bod"></div><div class="rib"></div><div class="lid"></div></div><div class="itm">${icon(item)}</div><div class="nm"><small>${RARN[R].toUpperCase()}</small>${esc(ITEMS[item][0])}</div>`;
  $('#fxl').appendChild(d); setTimeout(() => SFX.loot(R), 800); if (big) setTimeout(confetti, 900);
  setTimeout(() => { if (!cur) { const it = d.querySelector('.itm').getBoundingClientRect(); const f = hudFly('item', icon(item), it.left + it.width / 2, it.top + it.height / 2, $('[data-open=items]'), 0, .45); f.style.setProperty('--rc', c) } d.style.transition = 'opacity .25s'; d.style.opacity = '0'; setTimeout(bumpItems, 800) }, big ? 2000 : 1600);
  setTimeout(() => { d.remove(); lootOn = false; if (lootQ.length && !cur) lootFx(lootQ.shift()); else lootQ.length = 0 }, big ? 2300 : 1900);
}
function hideLoot() { document.querySelectorAll('#fxl .loot, #fxl .fly.item').forEach(e => e.remove()); lootOn = false; lootQ.length = 0 }

/* ---------- every deal of the team: the case flips open and the new workers pop out as cards ---------- */
const CARDT = new Map(), CARDQ = []; let apB = false, apS = null;
function cardArt(k, tex) { // one worker card: rarity frame, portrait, name
  const { u, m } = parseK(k), g = tex.image.getContext('2d'), TT = TIERS[u.t], c = TT.c === '#2B2F3A' ? '#3A3F52' : TT.c, rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }; g.clearRect(0, 0, 192, 240);
  const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#' + new T.Color(c).lerp(fxW, .35).getHexString()); gr.addColorStop(1, c); g.fillStyle = m ? ['', '#FFC928', '#9BEAFF', '#FF6BE6'][m] : '#fff'; rr(4, 4, 184, 232, 26); g.fill(); g.fillStyle = gr; rr(13, 13, 166, 214, 18); g.fill();
  const f = FACE.get(u.id + '|' + m); if (f) { g.save(); rr(22, 22, 148, 148, 14); g.clip(); g.drawImage(f, 22, 22, 148, 148); g.restore() } g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 21px Fredoka, "Trebuchet MS", sans-serif'; const w = u.name.split(' '); let a = '', b = ''; w.forEach(x => { if (!b && g.measureText(a + ' ' + x).width < 156) a = (a + ' ' + x).trim(); else b = (b + ' ' + x).trim() }); if (b) { g.fillText(a, 96, 194, 158); g.fillText(b, 96, 217, 158) } else g.fillText(a, 96, 206, 158); tex.needsUpdate = true
}
function cardTex(k) { const p = k.split('|'), id = p[0] + '|' + p[1]; let t = CARDT.get(id); if (t) return t; if (CARDT.size > 70) { const o = CARDT.keys().next().value; CARDT.get(o).dispose(); CARDT.delete(o) } const c = document.createElement('canvas'); c.width = 192; c.height = 240; t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; CARDT.set(id, t); cardArt(k, t); if (!FACE.has(id)) CARDQ.push(k); return t }
function cardsTick() { if (!CARDQ.length) return; const k = CARDQ.shift(), p = k.split('|'), id = p[0] + '|' + p[1], t = CARDT.get(id); if (!t) return; if (!FACE.has(id)) { const f = faceShot(id); if (f) FACE.set(id, f) } cardArt(k, t) }
function autoPop(r) {
  if (!ok3d || apB || busy || curFloor || cine || PU.on || view.scene) return; const [tx, tz] = toW(myPlot, 0, TABLE_Z); if (Math.hypot(P.x - tx, P.z - tz) > 26) return;
  if (!apS) apS = Array.from({ length: 5 }, () => { const s = sprite(TX.glow, 1, 1, { toneMapped: false }); s.visible = false; s.renderOrder = 7; S.add(s); return s });
  const L = r.all.slice().sort((a, b) => b.u.t - a.u.t).slice(0, 5), n = L.length, t = r.best.u.t, col = TIERS[t].c === '#2B2F3A' ? '#FFD24A' : TIERS[t].c, cl = clamp(coolNow() * .95, .75, 1.5), sg = myPlot.rot ? -1 : 1, at = new T.Vector3(tx, 1.75, tz); apB = true; SFX.pop();
  const dx = at.x - cam.position.x, dz = at.z - cam.position.z, dl = Math.hypot(dx, dz) || 1, rx = -dz / dl, rz = dx / dl, big = t >= 4; wfx().ring(at, col, big ? 1.5 : .8); wfx().sparks(at, col, 4 + t * 3, .35 + t * .06); wfx().rise(at, col, 4 + t * 2, .7, { v: new T.Vector3(0, 2.6, 0) });
  L.forEach((e, i) => { const s = apS[i]; s.material.map = cardTex(e.k); s.material.opacity = 1; s.visible = true });
  const off = () => { apS.forEach(s => { s.visible = false }); if (!busy) lid.rotation.x = 0; apB = false };
  anim(tt => { if (busy || cine || PU.on || curFloor) { off(); return false } const p = tt / cl; if (p >= 1) { off(); return false }
    lid.rotation.x = -1.5 * (p < .75 ? easeOutBack(Math.min(1, tt / .16)) : Math.max(0, 1 - (p - .75) / .2));
    for (let i = 0; i < n; i++) { const s = apS[i], q = clamp((tt - .05 - i * .03) / .3, 0, 1), e = easeOutBack(q), slot = n === 1 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2), out = clamp((p - .72) / .28, 0, 1), k = (i ? 1.02 : 1.34) * (big && !i ? 1.18 : 1) * (.15 + .85 * e) * (1 - out * .5), x = slot * 1.32 * e; s.position.set(at.x + rx * x, at.y + .3 + 1.75 * e - Math.abs(slot) * .2 * e + out * out * 1.1, at.z + rz * x); s.scale.set(k, k * 1.25, 1); s.material.rotation = -slot * .1 * e; s.material.opacity = 1 - out }
  })
}

/* ---------- deal reveal: briefcase drops, locks click, the chart arrow rises ---------- */
const revQ = [];
function queueReveal(r) { if (busy || cine) { revQ.push(r); if (revQ.length > 6) { let wi = 0; revQ.forEach((x, i) => { if (x.best.u.t < revQ[wi].best.u.t) wi = i }); releaseDesk(revQ.splice(wi, 1)[0].deskI) } return } reveal(r) }
function nextReveal() { busy = false; if (revQ.length && !cine) reveal(revQ.shift()) }
// the small version next to the table, for the team's own deals: the case opens and a short chart climbs to the rarity
function reveal(r) {
  const { u, m, isNew } = r.best, t = u.t, col = new T.Color(TIERS[t].c); if (!ok3d) { showCard(u, m, isNew); releaseDesk(r.deskI); return }
  busy = true; const vault = t === 7, box = vault ? vaultG : brief; if (vault) { brief.visible = false; vaultG.visible = true; vaultDoor.rotation.y = 0 }
  const [cx, cz] = toW(myPlot, 0, TABLE_Z - .9), sg = myPlot.rot ? -1 : 1, can = []; let k = 0, fired = false; const t0 = .42, stp = .11, end = t0 + t * stp;
  anim((tt, dt) => {
    const p = Math.min(1, tt / .28); box.position.y = 1.39 + (1 - easeOutBounce(p)) * 1.6; const q = clamp((tt - .3) / .2, 0, 1), o = easeOutBack(q); if (tt < end + 1.6) { if (vault) vaultDoor.rotation.y = -1.9 * o * (q > 0 ? 1 : 0); else lid.rotation.x = -1.9 * o * (q > 0 ? 1 : 0) }
    while (k < t && tt > t0 + k * stp) { const c = new T.Color(k + 1 === 7 ? '#FFD24A' : TIERS[k + 1].c).multiplyScalar(1.2), mt = new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false }), g = new T.Group(), b = new T.Mesh(rbox(.34, .6, .24, .04), mt), w = new T.Mesh(new T.BoxGeometry(.05, .95, .05), mt); g.add(b, w); g.position.set(cx + sg * (k - (t - 1) / 2) * .44, 2.1 + k * .3, cz); S.add(g); can.push({ g, mt, t: 0 }); SFX.step(k + 1); k++ }
    can.forEach(c => { c.t += dt * 7; c.g.scale.setScalar(c.t < 1 ? Math.max(.01, easeOutBack(c.t)) : 1) });
    if (tt > end + .12 && !fired) { fired = true; showCard(u, m, isNew); SFX.pling(t); const [x, z] = toW(myPlot, 0, TABLE_Z); burst(new T.Vector3(x, 2.1, z), TIERS[t].l, col); if (r.item) itemGot(r.item, true); jumpOut(r); pullAfter(u) }
    if (tt > end + 1.5) { const f = clamp((tt - end - 1.5) / .3, 0, 1); can.forEach(c => { c.mt.opacity = 1 - f }); lid.rotation.x = -1.9 * (1 - f); if (f >= 1) { can.forEach(c => { S.remove(c.g); c.g.children[1].geometry.dispose(); c.mt.dispose() }); lid.rotation.x = 0; if (vault) { vaultG.visible = false; brief.visible = true } nextReveal(); return false } }
  });
}
function divineFx() {
  setFx('gold'); const [x, z] = toW(myPlot, 0, TABLE_Z), m = new T.MeshBasicMaterial({ color: 0xFFD24A, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const beam = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 140, 24, 1, true), m); beam.position.set(x, 70, z); S.add(beam);
  anim(tt => { m.opacity = .55 * (1 - tt / 10) * (.85 + Math.sin(tt * 8) * .15); beam.rotation.y += .01; if (tt > 10) { S.remove(beam); beam.geometry.dispose(); m.dispose(); if (fxMode === 'gold') setFx(null); return false } })
}
function cosmicFx(tip) {
  setFx('space'); showBanText('To the moon!'); const moon = new T.Mesh(new T.SphereGeometry(8, 32, 20), new T.MeshBasicMaterial({ map: TX.moon, fog: false })); moon.position.set(tip.x + 6, tip.y + 26, tip.z); S.add(moon);
  anim(tt => { moon.rotation.y += .003; if (tt > 7) { S.remove(moon); moon.geometry.dispose(); moon.material.dispose(); if (fxMode === 'space') setFx(null); return false } })
}

/* ---------- IPO: the bell rings, shares fly in, scaffolding goes up and the building grows ---------- */
function shot(px, py, pz, lx, ly, lz, drift) { cine.cp.set(px, py, pz); cine.lp.set(lx, ly, lz); cine.cut = true; cine.drift = drift || 0 }
function ipoCinematic(o) {
  revQ.forEach(r => releaseDesk(r.deskI)); revQ.length = 0;
  cine = { t: 0, o, cp: new T.Vector3(), lp: new T.Vector3(), cut: false, drift: 0, done: {} }; app.classList.add('cine');
  teleport({ x: BELL.x - 2, z: BELL.z, face: Math.PI / 2 }, true); shot(BELL.x - 12, 7.4, 8.5, BELL.x, 3, BELL.z, .4); walkers.forEach(w => { if (!w.still && !w.skate && !w.sit && !w.prom && Math.hypot(w.av.g.position.x - BELL.x + 4, w.av.g.position.z - 3) < 9) { w.av.g.position.x -= 14; w.tx = w.av.g.position.x; w.tz = w.av.g.position.z } });
  const T0 = o.moved ? 5.6 : 3.1, ev = (k, at, f) => { if (cine.t >= at && !cine.done[k]) { cine.done[k] = 1; f() } };
  let truck = null;
  anim((tt, dt) => {
    if (!cine) return false; cine.t = tt;
    ev('ring', .5, () => { playAct(pAv, 'interact', { full: true, sp: 1.3 }); ringBell(); SFX.bell() }); ev('joy', 1.5, () => { playAct(pAv, 'cheer', { full: true }); pAv.mood = 'happy'; pAv.moodT = 2.5 });
    ev('shares', 1.1, () => { if (o.hold) { showBanText('Holding ' + o.hold + ' founded! Income ×3, luck +50%'); confetti(); return } showBanText('IPO ' + o.n + '! +' + o.n + ' share' + (o.n > 1 ? 's' : '') + ' for share upgrades'); const [sx, sy] = toScreen(new T.Vector3(BELL.x, 3.4, BELL.z)); for (let i = 0; i < Math.min(12, 2 + o.n * 2); i++) hudFly('share', 'IR', sx + rnd(-30, 30), sy + rnd(-20, 20), $('[data-open=upgrades]'), i * 70, .4) });
    ev('cut', 2.7, () => { teleport(myHome(), true); fadeFlash(); const [cx, cz] = toW(myPlot, 15, 9), [lx, lz] = toW(myPlot, 0, -20); shot(cx, 14 + floorsFor(st.ipo) * 1.2, cz, lx, 5 + floorsFor(st.ipo) * 1.8, lz, .3) });
    if (o.moved) {
      ev('truck', 3.0, () => { truck = buildTruck(); truck.position.set(-80, 0, PLOT_Z - 3.6); truck.rotation.y = Math.PI / 2; SFX.horn() });
      if (truck && tt < 5.3) { const p = clamp((tt - 3) / 2.2, 0, 1); truck.position.x = lerp(-80, myPlot.cx + 4, 1 - Math.pow(1 - p, 3)); truck.children.forEach(c => { if (c.userData.wheel) c.rotation.x += dt * 8 * (1 - p) }) }
      ev('move', 5.3, () => { fadeFlash(); SFX.whoosh(); buildYardG(); rebuildHugo(); showBanText('Moving day: welcome to ' + SIGNS[Math.min(st.ipo, 10)] + '!') });
    }
    ev('scaf', T0, () => { scaffold(true); SFX.build() });
    ev('grow', T0 + .9, () => { buildPlayerBuilding(); buildDesks(); buildDecor(); bldG.scale.y = .2; for (let i = 0; i < 10; i++) { const [x, z] = toW(myPlot, rnd(-11, 11), rnd(-30, -9)); dust(x, .3, z, 4) } });
    if (tt > T0 + .9 && tt < T0 + 2.6) bldG.scale.y = lerp(.2, 1, easeOutBack(clamp((tt - T0 - .9) / 1.5, 0, 1)));
    ev('unscaf', T0 + 2.7, () => { bldG.scale.y = 1; scaffold(false); SFX.fan(); confetti(); teamReact('cheer', 3); playAct(hugoAv, 'dance', { full: true, loop: 6 }); playersReact('gz on IPO!!'); if (!o.moved) showBanText(SIGNS[Math.min(st.ipo, 10)] + ': ' + floorsFor(st.ipo) + ' floor' + (floorsFor(st.ipo) === 1 ? '' : 's') + ' now') });
    if (truck && tt > T0 + 2.8) { truck.position.x += dt * 14 * clamp(tt - T0 - 2.8, 0, 1) }
    if (tt > T0 + 3.8) { if (truck) { S.remove(truck) } cine = null; app.classList.remove('cine'); fadeFlash(); drawAll(); save(); nextReveal(); setTimeout(() => openPanel('ipodone'), 400); return false }
  });
}

/* ================= SKY AND TIME OF DAY ================= */
let fxMode = null, dayF = 1;
function setFx(m) { fxMode = m; applySky() }
const CC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
function applySky() {
  const mode = st.set.time; let d; if (mode === 'day') d = 1; else if (mode === 'night') d = 0; else { const s = Math.sin(st.tod * Math.PI * 2 - Math.PI / 2); d = clamp((s + .25) / .5, 0, 1) } dayF = d;
  // the sun walks from north-west (morning) to south-west (evening); low sun = long, warm shadows
  const dayP = mode === 'auto' ? clamp((st.tod - .22) / .56, 0, 1) : .2, az = 4.2 - dayP * 1.6, el = .45 + Math.sin(dayP * Math.PI) * .45;
  sunOff.set(Math.cos(az) * Math.cos(el) * 60, Math.sin(el) * 60, Math.sin(az) * Math.cos(el) * 60);
  const low = 1 - clamp((el - .45) / .45, 0, 1); // 1 = near the horizon
  let top = CC('#050B26', '#2E8FE6', d), mid = CC('#1B2C5E', '#9FD8F7', d), bot = CC('#2A3B6E', '#E9F6FF', d), haze = CC('#3B3F70', low > .5 ? '#FFD2A8' : '#FFE6CC', d);
  if (fxMode === 'gold') { top = new T.Color('#FF9A00'); mid = new T.Color('#FFE27A'); bot = new T.Color('#FFF6D6'); haze = new T.Color('#FFF0B0') }
  if (fxMode === 'space') { top = new T.Color('#01020C'); mid = new T.Color('#140F44'); bot = new T.Color('#2A1F6E'); haze = new T.Color('#2A1F6E') }
  if (!ok3d) return;
  const U = skyMat.uniforms; U.top.value.copy(top); U.mid.value.copy(mid); U.bot.value.copy(bot); U.haze.value.copy(haze); U.glow.value = fxMode === 'space' ? 0 : lerp(.12, 1, d);
  U.sunDir.value.copy(sunOff).normalize(); U.sunCol.value.copy(CC('#9FB6FF', low > .5 ? '#FFD9A8' : '#FFF1D6', d));
  S.fog.color.copy(mid.clone().lerp(haze, .35)); S.fog.near = fxMode === 'space' ? 200 : 70;
  hemi.intensity = lerp(.95, 1.95, d) * (fxMode === 'space' ? .6 : 1); hemi.color.copy(CC('#6C80C0', fxMode === 'gold' ? '#FFE6A0' : '#CFE7FF', d)); hemi.groundColor.copy(CC('#2A2A3A', '#B9A68C', d));
  sun.intensity = lerp(1.15, 3.1 - low * .3, d); sun.color.copy(CC('#9FB6FF', '#FFEBD0', d).lerp(new T.Color('#FFB36B'), low * .35 * d));
  fill.intensity = lerp(.25, .45, d);
  if (officeLight) officeLight.intensity = lerp(40, 24, d);
  const nt = 1 - d; if (poolMat) { poolMat.opacity = nt * .5; spillMat.opacity = nt * .45; haloMat.opacity = nt * .75; starMat.opacity = nt; headMat && (headMat.opacity = nt * .4); if (shopWinMat) shopWinMat.emissiveIntensity = nt * 1.1; moon.material.opacity = clamp(nt * 1.4 - .2, 0, 1); moon.position.copy(sunOff).normalize().multiplyScalar(-640); moon.position.y = Math.abs(moon.position.y) + 120 }
  envMats.forEach(m => m.envMapIntensity = lerp(.12, .9, d));
  emis.forEach(m => m.emissiveIntensity = (1 - d) * 1.15); lampMats.forEach(m => m.emissiveIntensity = (1 - d) * 3); neonMats.forEach(m => m.emissiveIntensity = lerp(1.6, .7, d));
  if (bloom) { bloom.strength = lerp(.5, .3, d); bloom.threshold = .92 }
  if (grade) { const G = grade.uniforms; G.sat.value = lerp(1.05, 1.1, d); G.con.value = lerp(1.08, 1.0, d); G.tint.value.set(lerp(.93, 1.01, d), lerp(.97, 1, d), lerp(1.08, .985, d)); if (fxMode === 'gold') G.tint.value.set(1.08, 1.02, .88) }
  R.toneMappingExposure = lerp(1.2, 1.12, d);
}
function hugoSays(t) { if (!hugoAv) return; playAct(hugoAv, 'wave'); hugoAv.mood = 'wow'; hugoAv.moodT = 1.5; if (t && st.tut >= TDONE) hugoPop(t, 6) }
