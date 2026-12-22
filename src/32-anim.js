/* ================= CHARACTER ANIMATION =================
   Clips (25-clips.js) are sampled and blended here: a base state (idle, walk to run blend, jump, land, sit, dance),
   one-shot actions on top (wave, cheer, ...), then small live touches: head turns to what matters, the body leans into
   curves, hands reach real things (keyboard, mug, phone). Quaternions are stored flat: out[3 + joint * 4]. */
const CLIP = {}, NJ = 15, PL = 3 + NJ * 4;
Object.keys(CLIPD).forEach(k => {
  const [n, dur, loop, sp, b64] = CLIPD[k], bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const raw = new Int16Array(u8.buffer), data = new Float32Array(n * PL);
  for (let f = 0; f < n; f++) { const a = f * 48, o = f * PL; for (let i = 0; i < 3; i++) data[o + i] = raw[a + i] / 8192; for (let j = 0; j < NJ; j++) { const x = raw[a + 3 + j * 3] / 32767, y = raw[a + 4 + j * 3] / 32767, z = raw[a + 5 + j * 3] / 32767, q = o + 3 + j * 4; data[q] = x; data[q + 1] = y; data[q + 2] = z; data[q + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)) } }
  CLIP[k] = { n, dur, loop: !!loop, sp, data };
});
// normalised lerp between two flat poses, only for joints j0..j1
function mixPose(a, ao, b, bo, w, out, j0, j1) {
  for (let j = j0; j < j1; j++) {
    const p = ao + 3 + j * 4, q = bo + 3 + j * 4, o = 3 + j * 4; const s = a[p] * b[q] + a[p + 1] * b[q + 1] + a[p + 2] * b[q + 2] + a[p + 3] * b[q + 3] < 0 ? -w : w, v = 1 - w;
    const x = a[p] * v + b[q] * s, y = a[p + 1] * v + b[q + 1] * s, z = a[p + 2] * v + b[q + 2] * s, r = a[p + 3] * v + b[q + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + r * r) || 1);
    out[o] = x * l; out[o + 1] = y * l; out[o + 2] = z * l; out[o + 3] = r * l;
  }
}
function sampleClip(c, t, out) {
  const x = c.loop ? ((t / c.dur) % 1 + 1) % 1 * c.n : clamp(t / c.dur, 0, 1) * (c.n - 1), i = Math.min(c.n - 1, Math.floor(x)), k = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), f = x - i, D = c.data, a = i * PL, b = k * PL;
  for (let e = 0; e < 3; e++) out[e] = D[a + e] + (D[b + e] - D[a + e]) * f; mixPose(D, a, D, b, f, out, 0, NJ); return out;
}
const Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), QE = new T.Euler(), TP1 = new Float32Array(PL), TP2 = new Float32Array(PL), TP3 = new Float32Array(PL), M4 = new T.Matrix4();
// turns joint j by Euler angles in the space of its parent
function turnJ(p, j, x, y, z) { const o = 3 + j * 4; Q0.setFromEuler(QE.set(x, y, z, 'YXZ')); Q1.set(p[o], p[o + 1], p[o + 2], p[o + 3]).premultiply(Q0); p[o] = Q1.x; p[o + 1] = Q1.y; p[o + 2] = Q1.z; p[o + 3] = Q1.w }
function setJ(p, j, x, y, z) { const o = 3 + j * 4; Q0.setFromEuler(QE.set(x, y, z, 'YXZ')); p[o] = Q0.x; p[o + 1] = Q0.y; p[o + 2] = Q0.z; p[o + 3] = Q0.w }
/* two-bone reach: puts a hand on a point given in chest space (origin = waist joint, standing directions) */
const vS = new T.Vector3(), vD = new T.Vector3(), vN = new T.Vector3(), vQ = new T.Vector3(), vX = new T.Vector3(), vU = new T.Vector3(), vV = new T.Vector3(), vZ = new T.Vector3();
function reach(p, left, x, y, z, w, wrist, out) {
  if (w <= .001) return; const sd = left ? 1 : -1, ja = left ? LUA : RUA, L1 = .36, L2 = .43; vS.set(sd * .745, .54, 0); vD.set(x, y, z).sub(vS); const D = clamp(vD.length(), .2, L1 + L2 - .012); vN.copy(vD).normalize();
  vQ.set(sd * (out === undefined ? .45 : out), -.75, -.6); vQ.addScaledVector(vN, -vQ.dot(vN)).normalize(); // elbows point down, back and a little out
  const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); vU.copy(vN).multiplyScalar(a).addScaledVector(vQ, h).normalize(); vV.copy(vN).multiplyScalar(D - a).addScaledVector(vQ, -h).normalize(); vX.crossVectors(vN, vQ).normalize();
  const fr = (d, q) => { const y1 = d.clone().negate(); vZ.crossVectors(vX, y1); q.setFromRotationMatrix(M4.makeBasis(vX, y1, vZ)) };
  fr(vU, Q0); fr(vV, Q1); Q1.premultiply(Q0.clone().invert()); const set = (j, q) => { const o = 3 + j * 4, s = p[o] * q.x + p[o + 1] * q.y + p[o + 2] * q.z + p[o + 3] * q.w < 0 ? -w : w; let X = p[o] * (1 - w) + q.x * s, Y = p[o + 1] * (1 - w) + q.y * s, Z = p[o + 2] * (1 - w) + q.z * s, W = p[o + 3] * (1 - w) + q.w * s; const l = 1 / (Math.hypot(X, Y, Z, W) || 1); p[o] = X * l; p[o + 1] = Y * l; p[o + 2] = Z * l; p[o + 3] = W * l };
  set(ja, Q0); set(ja + 1, Q1); Q0.setFromEuler(QE.set(wrist || 0, 0, 0)); set(ja + 2, Q0);
}
// height of the lowest shoe corner over the ground for a pose
const fA = new T.Quaternion(), fB = new T.Quaternion(), fV = new T.Vector3(), fP = new T.Vector3();
function footLow(p) {
  let low = 9; for (const c of [[LUL, LLL, LF], [RUL, RLL, RF]]) {
    fA.set(p[3], p[4], p[5], p[6]); fP.set(p[0], JR[0][1] + p[1], p[2]); let pr = LT;
    for (const j of c) { const a = JR[j], b = JR[pr], o = 3 + j * 4; fV.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).applyQuaternion(fA); fP.add(fV); fA.multiply(fB.set(p[o], p[o + 1], p[o + 2], p[o + 3])); pr = j }
    for (let k = 0; k < 4; k++) { fV.set(k & 1 ? .2 : -.2, -.16, k & 2 ? .32 : -.2).applyQuaternion(fA); low = Math.min(low, fP.y + fV.y) }
  } return low;
}
/* our own dance: 24 beats at 126 bpm in three parts (pumps, hands in the air, point and spin), baked into a clip like the others */
(() => {
  const dur = 24 / 2.1, n = 230, data = new Float32Array(n * PL), p = new Float32Array(PL), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
  for (let f = 0; f < n; f++) {
    const b = f / n * 24, w = Math.sin(b * Math.PI), dn = .5 - .5 * Math.cos(b * Math.PI * 2), part = Math.floor(b / 8), u = b % 8, mix = sm((u - 7.4) / .6), W = [0, 0, 0]; W[part] = 1 - mix; W[(part + 1) % 3] += mix;
    const spin = part === 2 && u > 3.5 && u < 6 ? sm((u - 3.5) / 2) * Math.PI * 2 : 0, L = Math.max(0, -w) ** 1.5, R_ = Math.max(0, w) ** 1.5, side = .13 * W[0] + .05 * W[1] + .1 * W[2];
    p.fill(0); p[0] = w * side; setJ(p, LT, 0, w * .16 + spin, w * -.1); setJ(p, UT, .04 + dn * .06, w * -.3, w * .16); setJ(p, HD, -.06 + dn * .14, w * .2, w * -.1);
    const leg = (a, l, sd) => { const k = .22 * dn + .75 * l * (1 - W[1] * .6); setJ(p, a, -k * .95, 0, sd * (.1 + .12 * l) + w * .1); setJ(p, a + 1, k * 1.7, 0, 0); setJ(p, a + 2, -k * .75, 0, -sd * .08 - w * .05) }; leg(LUL, L, 1); leg(RUL, R_, -1);
    const A = [[-.5 + w * .75, .32, -1.7, -.5 - w * .75, -.32, -1.7], [-2.75, -.12 + w * .32, -.35 - dn * .5, -2.75, .12 + w * .32, -.35 - dn * .5], w > 0 ? [-.35, .5, -1.9, -2.5, -.55, -.12] : [-2.5, .55, -.12, -.35, -.5, -1.9]], q = [0, 0, 0, 0, 0, 0]; const s2 = sm(Math.abs(w) * 1.6), rest = [-1.2, .5, -1.6, -1.2, -.5, -1.6]; for (let i = 0; i < 6; i++) { A[2][i] = lerp(rest[i], A[2][i], s2); for (let k = 0; k < 3; k++) q[i] += A[k][i] * W[k] }
    setJ(p, LUA, q[0], 0, q[1]); setJ(p, LLA, q[2], 0, 0); setJ(p, LH, 0, 0, 0); setJ(p, RUA, q[3], 0, q[4]); setJ(p, RLA, q[5], 0, 0); setJ(p, RH, 0, 0, 0); p[1] -= footLow(p); data.set(p, f * PL);
  }
  CLIP.dance = { n, dur, loop: true, sp: 0, data };
})();
function newAnim() { return { st: '', t: 0, ph: Math.random(), fadeT: 1, fadeD: .01, from: new Float32Array(PL), out: new Float32Array(PL), act: null, ly: 0, lp: 0, lean: 0, acc: 0, sp0: 0, sp: 0, air: 0, fid: rnd(4, 12), sit: null } }
function goState(A, s, fade) { if (A.st === s) return; if (A.st) { A.from.set(A.out); A.fadeT = 0; A.fadeD = fade } A.st = s; A.t = 0 }
/* one-shot action on top of the base state. o: full (whole body), fade, loop (seconds to repeat), sp (speed), from, to */
function playAct(av, name, o) { const c = CLIP[name]; if (!c) return; o = o || {}; av.A.act = { c, name, t: o.from || 0, end: o.loop ? o.loop : (o.to || c.dur), rep: !!o.loop, el: 0, sp: o.sp || 1, full: !!o.full, fade: o.fade || .16, w: 0, now: new Float32Array(PL) } }
function stopAct(av) { const a = av.A.act; if (a) a.end = Math.min(a.end, (a.rep ? a.el : a.t) + a.fade * a.sp) }
const isActing = av => !!av.A.act;
/* mode: idle, walk (blends walk to run by speed), air, sit, dance */
function animAvatar(av, dt, mode, speed, vy) {
  const A = av.A, T_ = TP1; av.ph += dt * 2; A.t += dt;
  // face
  av.blinkT -= dt; if (av.moodT > 0) av.moodT -= dt; const md = av.moodT > 0 && MOODS.has(av.mood) ? av.mood : '';
  if (av.blinkT < 0 && md !== 'happy' && md !== 'sleep') { setFace(av, 'blink'); if (av.blinkT < -.11) av.blinkT = Math.random() < .2 ? .12 : rnd(2.2, 5) } else setFace(av, md === 'talk' ? (Math.sin(av.ph * 9) + Math.sin(av.ph * 5.3) > 0 ? 'talk' : '') : md);
  if (av.wave > 0) { if (!A.act) playAct(av, 'wave'); av.wave = 0 }
  // base state
  A.sp = lerp(A.sp, speed || 0, 1 - Math.exp(-dt * 12)); const s = A.sp;
  if (mode === 'air') { A.air += dt; if (A.st !== 'jump' && A.st !== 'fall') { if (vy > 2) goState(A, 'jump', .07); else if (A.air > .09) goState(A, 'fall', .22) } else if (A.st === 'jump' && vy < -7) goState(A, 'fall', .2) }
  else {
    const was = A.st === 'jump' || A.st === 'fall'; if (was) A.landed = A.air; A.air = 0;
    if (mode === 'walk') goState(A, 'move', was ? .1 : .16); else if (mode === 'sit' || mode === 'dance') goState(A, mode, .3);
    else if (was && A.landed > .25) goState(A, 'land', .06); else if (A.st !== 'land' || A.t > .42) goState(A, 'idle', A.st === 'land' ? .22 : .2);
  }
  if (A.st === 'move') {
    // walk (1.4 units per second) blends into run (5.5): both clips run on one shared phase so the feet stay in step
    const w = clamp((s - 2.4) / 2.6, 0, 1), W = CLIP.walk, U = CLIP.run, gs = lerp(W.sp, U.sp, w), cyc = lerp(1 / W.dur, 1 / U.dur, w) * clamp(s / gs, .55, 2.05); A.ph = (A.ph + cyc * dt) % 1;
    if (w < .999) sampleClip(W, A.ph * W.dur, T_); if (w > .001) { const B = w < .999 ? TP2 : T_; sampleClip(U, A.ph * U.dur, B); if (w < .999) { mixPose(T_, 0, B, 0, w, T_, 0, NJ); for (let e = 0; e < 3; e++) T_[e] = lerp(T_[e], B[e], w) } }
    T_[1] -= footLow(T_) * (1 - w * w); // only a real run leaves the ground
  } else if (A.st === 'jump') sampleClip(CLIP.jump, .3 + A.t * 1.1, T_); else if (A.st === 'fall') { sampleClip(CLIP.air, A.t, T_) }
  else if (A.st === 'land') sampleClip(CLIP.land, .06 + A.t * 1.25, T_); else if (A.st === 'dance') sampleClip(CLIP.dance, A.t, T_);
  else if (A.st === 'sit') poseSit(av, T_, dt); else { sampleClip(CLIP.idle, A.t, T_); A.fid -= dt; if (A.fid < 0) { A.fid = rnd(7, 15); A.fy = rnd(-.7, .7); A.fd = rnd(1.2, 2.6) } if (A.fd > 0) A.fd -= dt }
  if (A.st === 'jump' || A.st === 'fall') T_[1] = Math.max(T_[1], -.12);
  // cross-fade from the pose we had when the state changed
  const O = A.out; if (A.fadeT < A.fadeD) { A.fadeT += dt; let k = Math.min(1, A.fadeT / A.fadeD); k = k * k * (3 - 2 * k); mixPose(A.from, 0, T_, 0, k, O, 0, NJ); for (let e = 0; e < 3; e++) O[e] = lerp(A.from[e], T_[e], k) } else O.set(T_);
  // action on top
  const a = A.act; TP3.set(O);
  if (a) {
    a.t += dt * a.sp; a.el += dt; const left = (a.rep ? a.end - a.el : (a.end - a.t) / a.sp); a.w = Math.min(1, Math.min(a.el, Math.max(0, left)) / a.fade); const w = a.w * a.w * (3 - 2 * a.w);
    const c = a.c; sampleClip(c, a.rep && !c.loop ? a.t % c.dur : a.t, TP2); if (a.full) { mixPose(O, 0, TP2, 0, w, TP3, 0, NJ); for (let e = 0; e < 3; e++) TP3[e] = lerp(O[e], TP2[e], w) } else mixPose(O, 0, TP2, 0, w, TP3, UT, LUL);
    if (left <= 0) A.act = null;
  }
  // live touches
  const F = TP3; let hy = 0, hp = 0; if (av.look) { hy = clamp(av.look[0], -1.15, 1.15); hp = clamp(av.look[1] || 0, -.6, .6) } else if (A.st === 'idle' && A.fd > 0) hy = A.fy;
  const kl = 1 - Math.exp(-dt * 6); A.ly += (hy - A.ly) * kl; A.lp += (hp - A.lp) * kl; if (Math.abs(A.ly) + Math.abs(A.lp) > .004) { turnJ(F, HD, A.lp * .8, A.ly * .72, 0); turnJ(F, UT, A.lp * .12, A.ly * .28, 0) }
  if (mode === 'walk' || Math.abs(A.lean) > .002) { A.lean += (clamp((av.turn || 0) * .035 * Math.min(1, s / 8), -.22, .22) - A.lean) * (1 - Math.exp(-dt * 9)); const ac = clamp(((speed || 0) - A.sp0) / Math.max(dt, .001) * .004, -.16, .16); A.acc += (ac - A.acc) * (1 - Math.exp(-dt * 8)); turnJ(F, LT, A.acc, 0, -A.lean); turnJ(F, HD, 0, 0, A.lean * .5) } A.sp0 = speed || 0;
  if (av.squash > 0) av.squash = Math.max(0, av.squash - dt * 1.6); const q = av.squash; av.body.scale.set(1 + q * .6, 1 - q, 1 + q * .6);
  applyPose(av, F);
}
function applyPose(av, F) { const B = av.bones; B[0].position.set(F[0], JR[0][1] + F[1], F[2]); for (let j = 0; j < NJ; j++) { const o = 3 + j * 4; B[j].quaternion.set(F[o], F[o + 1], F[o + 2], F[o + 3]) } }
// frees the graphics memory of a character that is not used any more (shared worker geometry stays)
function dropAvatar(av) { av.body.children.forEach(c => { if (c.isSkinnedMesh) { c.skeleton.dispose(); if (!av.shared) c.geometry.dispose() } }) }

/* ---------- sitting: work at the desk, or relax on a bench ----------
   Every job is a set of hand points in chest space, a head angle and a lean. The values glide to each other, so a worker
   really lifts the mug from the desk, drinks, puts it back and goes on typing. */
const SEAT = -.34; // hips below standing height when sitting
const HANDS = { // [left x, y, z, right x, y, z, head yaw, head pitch, lean forward, wrist]
  type: [.26, .3, .6, -.26, .3, .6, 0, .16, .1, -.1], mouse: [.26, .3, .6, -.62, .3, .58, -.05, .12, .08, -.1], read: [.42, .28, .5, -.42, .28, .5, .1, .2, .05, -.1],
  think: [.5, .3, .46, -.16, .72, .42, .3, -.12, -.06, .5], sip: [.4, .3, .5, -.14, .78, .46, 0, -.12, -.08, .3], phone: [.3, .3, .55, -.5, .92, .14, .25, 0, -.04, .6],
  stretch: [.62, 1.22, -.05, -.62, 1.22, -.05, 0, -.4, -.2, 0], cheer: [.55, 1.2, .2, -.55, 1.2, .2, 0, -.25, -.04, 0], palm: [.3, .3, .55, -.08, .86, .42, 0, .4, .16, .8], sleep: [.3, .3, .5, -.3, .3, .5, .2, .55, .34, 0],
  wave: [.3, .3, .55, -.86, 1.05, .28, 0, -.05, 0, 0], knees: [.3, -.06, .38, -.3, -.06, .38, 0, .05, 0, 0], tablet: [.2, .34, .42, -.2, .34, .42, 0, .34, .06, .3]
};
const JOBS = [['type', 46, 4, 9], ['mouse', 18, 3, 6], ['read', 10, 2, 5], ['think', 8, 2.5, 4.5], ['sip', 7, 3.2, 3.2], ['phone', 6, 4, 8], ['stretch', 4, 2.4, 2.4]];
function setJob(av, job, sec) { const Z = av.A.sit || (av.A.sit = newSit()); if (Z.job !== job) { Z.job = job; Z.jt = 0 } Z.dur = sec }
function newSit() { return { job: 'type', jt: 0, dur: rnd(1, 6), v: Float32Array.from(HANDS.type), burst: 0, tap: 0, bench: false } }
function poseSit(av, p, dt) {
  const Z = av.A.sit || (av.A.sit = newSit()), n = av.ph; Z.jt += dt;
  if (Z.jt > Z.dur) { if (Z.bench) { Z.job = pick(['knees', 'knees', 'tablet', 'phone']); Z.dur = rnd(5, 12) } else { let r = Math.random() * 99; const j = JOBS.find(q => (r -= q[1]) < 0) || JOBS[0]; Z.job = j[0] === Z.job ? 'type' : j[0]; Z.dur = rnd(j[2], j[3]) } Z.jt = 0 }
  const J = Z.job, H = HANDS[J], v = Z.v, k = 1 - Math.exp(-dt * (J === 'cheer' ? 11 : 6.5)); for (let i = 0; i < 10; i++) v[i] += (H[i] - v[i]) * k;
  p.fill(0); for (let j = 0; j < NJ; j++) p[6 + j * 4] = 1; p[1] = SEAT;
  // typing comes in bursts, each hand has its own rhythm
  let l = 0, r = 0, lx = 0, rx = 0; if (J === 'type') { const on = Math.sin(n * .7) + Math.sin(n * 1.13 + 2) > -.7 ? 1 : 0; Z.burst += (on - Z.burst) * Math.min(1, dt * 8); const b = Z.burst; l = Math.max(0, Math.sin(n * 9.3)) * .045 * b; r = Math.max(0, Math.sin(n * 8.1 + 1.7)) * .045 * b; lx = Math.sin(n * 2.3) * .05 * b; rx = Math.sin(n * 1.9 + 1) * .05 * b }
  if (J === 'mouse') { rx = Math.sin(n * 1.4) * .05 + Math.sin(n * 3.1) * .02; r = Math.sin(n * 2.2) * .008 }
  let ry = 0; if (J === 'sip') { const q = Z.jt / 3.2; if (q < .22 || q > .8) { ry = -1 } } const mug = ry; // reach for the mug first, lift it, then put it back
  const RX = v[3] + rx, RY = v[4] + r, RZ = v[5];
  const br = Math.sin(n * .85) * .012, sway = Math.sin(n * .31) * .03 + Math.sin(n * .73) * .015, bob = J === 'cheer' ? Math.abs(Math.sin(n * 4.2)) * .06 : 0; p[1] += bob + br * .3;
  setJ(p, LT, 0, 0, 0); setJ(p, UT, v[8] + br, sway, sway * .3); const nod = J === 'phone' || av.mood === 'talk' ? Math.sin(n * 2.6) * .05 : 0; setJ(p, HD, v[7] - v[8] * .5 + nod + (J === 'type' ? Math.sin(n * .5) * .05 : 0), v[6] + (J === 'read' ? Math.sin(n * .8) * .22 : 0) - sway, 0);
  const tapOn = J === 'phone' || J === 'think', tp = tapOn ? Math.max(0, Math.sin(n * 5)) * .16 : 0;
  setJ(p, LUL, -1.5, .1, 0); setJ(p, LLL, 1.46, 0, 0); setJ(p, LF, .04, 0, 0); setJ(p, RUL, -1.5, -.1, 0); setJ(p, RLL, 1.46, 0, 0); setJ(p, RF, .04 - tp, 0, 0);
  if (mug) { Z.mx = (Z.mx || 0) + (1 - (Z.mx || 0)) * Math.min(1, dt * 9) } else Z.mx = (Z.mx || 0) * Math.exp(-dt * 5); const m = J === 'sip' || Z.mx > .02 ? Z.mx : 0;
  reach(p, true, v[0] + lx, v[1] + l, v[2], 1, v[9]); reach(p, false, lerp(RX, -.62, m), lerp(RY, .34, m) + (J === 'wave' ? 0 : 0), lerp(RZ, .62, m), 1, v[9]);
  if (J === 'wave') { turnJ(p, RLA, 0, 0, Math.sin(n * 7) * .4) }
  showProp(av, 'mug', J === 'sip' && Z.jt > .55 && Z.jt < 2.95); showProp(av, 'phone', J === 'phone' && Z.jt > .35); showProp(av, 'tablet', J === 'tablet');
  if (J === 'cheer' || J === 'wave') { av.mood = 'happy'; av.moodT = .3 } else if (J === 'phone') { av.mood = 'talk'; av.moodT = .3 } else if (J === 'palm') { av.mood = 'sad'; av.moodT = .3 } else if (J === 'sleep') { av.mood = 'sleep'; av.moodT = .3 } else if (J === 'stretch' && Z.jt > .5) { av.mood = 'sleep'; av.moodT = .2 }
}
// small things in the right hand
const PROPG = {};
function showProp(av, k, on) {
  if (!av.props) { if (!on) return; av.props = {} } const o = av.props[k]; if (o) { o.visible = on; return } if (!on) return;
  if (!PROPG[k]) { const g = new T.Group(); if (k === 'mug') { const c = mesh(geoCyl(.12, .1, .2, 14), mat(0xFFFFFF, { roughness: .3 }), 0, 0, 0, g, { noCast: true }); c.position.y = .02; mesh(geoCyl(.1, .1, .01, 12), mat(0x5A3418), 0, .12, 0, g, { noCast: true }); const h = mesh(new T.TorusGeometry(.07, .02, 6, 12), mat(0xFFFFFF, { roughness: .3 }), -.13, .02, 0, g, { noCast: true }); h.rotation.z = Math.PI } if (k === 'phone') part(.13, .3, .05, mat(0x15151C, { roughness: .3 }), 0, -.15, 0, g, { r: .02 }); if (k === 'tablet') { part(.5, .04, .36, mat(0x15151C, { roughness: .3 }), 0, 0, 0, g, { r: .02 }); const s = mesh(PLANE_FLAT(.44, .3), mat(0x8FDFFF, { emissive: 0x5FC8FF, emissiveIntensity: .7 }), 0, .045, 0, g, { noCast: true }) } PROPG[k] = g }
  const g = PROPG[k].clone(); av.props[k] = g; av.bones[RH].add(g); if (k === 'mug') { g.position.set(.05, -.2, .16); g.rotation.set(1.1, 0, 0) } if (k === 'phone') { g.position.set(.1, -.1, .02); g.rotation.set(.3, 0, 0) } if (k === 'tablet') { g.position.set(.2, -.26, .12); g.rotation.set(1.2, 0, 0) }
}
// head angles from an avatar to a point in the world, or null when it is behind or too far
function lookAt(av, x, y, z, max) { const g = av.g.position, e = av.g.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14], dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d > max || d < .3) return null; let a = Math.atan2(dx, dz) - Math.atan2(e[8], e[10]); while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; if (Math.abs(a) > 1.9) return null; return [a, -Math.atan2(y - oy - 2.3, d)] }
