/* ================= THE PULL: a new worker on a stage of its own =================
   1. the briefcase falls in and rattles  2. a stock chart climbs candle by candle, every candle is one rarity higher and recolours the stage
   3. rare workers show as a dark shape first  4. light, the worker lands, name and income  5. the worker runs to the office.
   Mythic and rarer: after Legendary the lights go out. In the dark the case beats like a heart and tears open, then silence, then the hit.
   It is drawn over the world with its own camera, so walls never hide it and it works on every floor. */
const PU = { on: false, solid: false, ph: '', t: 0, alpha: 0, q: [], last: -99 };
let RS = null, RC = null, pullPass = null, worldPass = null; const view = { scene: null, cam: null };
// stage colours per rarity: middle, edge, rays
const PCOL = [['#2A4A78', '#0A1530', '#6FA8E8'], ['#5F7288', '#141C2B', '#DCE8F5'], ['#1F8A45', '#052015', '#8CFFAA'], ['#1C66D8', '#04123A', '#8CC8FF'], ['#7A2BD8', '#17053C', '#D9A6FF'], ['#E08A00', '#3A1400', '#FFE27A'], ['#E0214F', '#38000F', '#FF9FB6'], ['#3A3F55', '#050609', '#FFD24A'], ['#FFC21A', '#7A3E00', '#FFFFFF'], ['#3A1FC0', '#03020F', '#B7A6FF'], ['#8FA3C0', '#1B2230', '#FFFFFF'], ['#FF2BD6', '#12002B', '#22D3FF']].map(a => a.map(c => new T.Color(c)));
const PV = { a: new T.Color(), b: new T.Color(), r: new T.Color() };
class OverPass { constructor() { this.enabled = false; this.needsSwap = false; this.clear = false; this.renderToScreen = false } setSize() { } dispose() { } render(r, wb, rb) { const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.renderToScreen ? null : rb); if (this.clear) r.clear(); else r.clearDepth(); r.render(RS, RC); r.autoClear = ac } }
function drawFrame() {
  const s = view.scene || S, c = view.cam || cam, a = app.clientWidth / Math.max(1, app.clientHeight); if (c.aspect !== a) { c.aspect = a; c.updateProjectionMatrix() }
  if (PU.on && RC.aspect !== a) { RC.aspect = a; RC.updateProjectionMatrix() }
  if (composer) { worldPass.scene = s; worldPass.camera = c; worldPass.enabled = !(PU.on && PU.solid); pullPass.enabled = PU.on; pullPass.clear = PU.solid; composer.render(); return }
  if (!(PU.on && PU.solid)) R.render(s, c); if (PU.on) { R.autoClear = false; if (PU.solid) R.clear(); else R.clearDepth(); R.render(RS, RC); R.autoClear = true }
}
const PB = {}; // parts of the stage
function buildPull() {
  RS = new T.Scene(); RC = new T.PerspectiveCamera(34, 1, .1, 200);
  PB.hemi = new T.HemisphereLight(0xEAF4FF, 0x8A7A90, 1.9); RS.add(PB.hemi); const k = PB.key = new T.DirectionalLight(0xFFF0DC, 2.6); k.position.set(4, 7, 9); RS.add(k); PB.rim = new T.DirectionalLight(0xFFFFFF, 3); PB.rim.position.set(-5, 6, -7); RS.add(PB.rim);
  PB.bg = new T.ShaderMaterial({
    uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, ray: { value: new T.Color() }, t: { value: 0 }, al: { value: 0 }, rays: { value: 0 }, asp: { value: 1 }, cy: { value: .1 }, fl: { value: 0 }, dk: { value: 0 }, hit: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: `uniform vec3 a,b,ray;uniform float t,al,rays,asp,cy,fl,dk,hit;varying vec2 v;
void main(){vec2 p=v-vec2(0.,cy);p.x*=asp;float r=length(p),an=atan(p.y,p.x);
float s=smoothstep(-.1,.1,sin(an*10.+t*.4)),s2=smoothstep(.1,.5,sin(an*6.-t*.27+1.3));
vec3 c=mix(a,b,smoothstep(0.,1.45,r));c+=ray*(s*.16+s2*.1)*rays*(1.-smoothstep(.25,1.7,r));c+=ray*exp(-r*r*5.)*.35*rays;
vec2 g=abs(fract(vec2(p.x*2.6+t*.12,p.y*2.6))-.5);c+=ray*smoothstep(.478,.5,max(g.x,g.y))*.05*(1.-rays*.7);
c*=1.-dk;c+=ray*(exp(-r*r*5.)*.55+exp(-r*r*40.)*.5)*hit*dk;c=mix(c,ray*1.6+.4,fl);gl_FragColor=vec4(c,max(al,fl*al));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), PB.bg); q.frustumCulled = false; q.renderOrder = -10; RS.add(q);
  // round stage with a glowing rim
  const dark = mat(0x1B2740, { roughness: .35, metalness: .35 }), dk2 = mat(0x26365A, { roughness: .4, metalness: .35 }); PB.rm = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const st1 = mesh(geoCyl(2.5, 2.62, .3, 48), dk2, 0, -.15, 0, RS, { noCast: true }), st2 = mesh(geoCyl(3.5, 3.7, .34, 48), dark, 0, -.47, 0, RS, { noCast: true }); PB.stage = [st1, st2];
  [[2.52, -.03], [3.54, -.33]].forEach(([r, y]) => { const t = new T.Mesh(new T.TorusGeometry(r, .045, 6, 64), PB.rm); t.rotation.x = Math.PI / 2; t.position.y = y; RS.add(t); PB.stage.push(t) });
  PB.shade = blobShadow(1.1); PB.shade.position.y = .02; RS.add(PB.shade);
  // expanding ring and light cone
  PB.ring = new T.Mesh(new T.RingGeometry(.82, 1, 48), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide })); PB.ring.rotation.x = -Math.PI / 2; PB.ring.position.y = .06; RS.add(PB.ring);
  const sp = TX.spill.clone(); sp.wrapS = sp.wrapT = T.ClampToEdgeWrapping; sp.needsUpdate = true;
  PB.cone = new T.Mesh(new T.CylinderGeometry(1.9, .75, 5, 28, 1, true), new T.MeshBasicMaterial({ map: sp, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide })); PB.cone.position.set(0, 2.9, 0); PB.cone.scale.y = 1; RS.add(PB.cone);
  PB.halo = sprite(TX.glow, 7, 7, { blending: T.AdditiveBlending, toneMapped: false }); PB.halo.position.set(0, 1.7, -1.6); RS.add(PB.halo);
  // confetti and coins, one draw call each
  const im = (g, m, n) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.instanceMatrix.setUsage(T.DynamicDrawUsage); x.visible = false; RS.add(x); x.P = Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), s: 1 })); for (let i = 0; i < n; i++) x.setColorAt(i, new T.Color('#fff')); return x };
  PB.conf = im(new T.PlaneGeometry(.17, .11), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 110); PB.coin = im(geoCyl(.16, .16, .05, 14), mat(0xFFC928, { metalness: .9, roughness: .25 }), 26);
  PB.stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: 900 }, (_, i) => i % 3 === 2 ? rnd(-30, -12) : rnd(-26, 26))), 3)), new T.PointsMaterial({ color: 0xffffff, size: .13, toneMapped: false })); PB.stars.visible = false; RS.add(PB.stars);
  PB.moon = new T.Mesh(new T.SphereGeometry(5, 28, 18), new T.MeshBasicMaterial({ map: TX.moon })); PB.moon.visible = false; RS.add(PB.moon);
  PB.beams = new T.Group(); for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.CylinderGeometry(.25, .9, 16, 12, 1, true), new T.MeshBasicMaterial({ color: 0xFFE9A0, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide })); b.position.set((i - 3) * 1.9, 6, -4 - (i % 2)); b.rotation.z = (i - 3) * -.12; PB.beams.add(b) } PB.beams.visible = false; RS.add(PB.beams);
  PB.sil = new T.MeshBasicMaterial({ color: 0x060914 });
  // blades of light that break out of the case in the dark: bright at the case, black at the far end
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array([-.03, 0, 0, .03, 0, 0, .3, 11, 0, -.03, 0, 0, .3, 11, 0, -.3, 11, 0]), 3)); sg.setAttribute('color', new T.BufferAttribute(new Float32Array([1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]), 3));
  PB.sm = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide }); PB.shards = new T.Group(); PB.shards.position.set(0, .6, -.95); for (let i = 0; i < 16; i++) { const m = new T.Mesh(sg, PB.sm); m.rotation.z = i * 2.399 + rnd(-.2, .2); m.userData.w = rnd(.6, 1.5); PB.shards.add(m) } PB.shards.visible = false; RS.add(PB.shards); PB.shards.children.forEach(m => { m.renderOrder = 4 }); PB.ring.renderOrder = PB.halo.renderOrder = 4;
  // the darkness itself: a black sheet over stage, case and chart. Light (blades, ring, glow, the slit of the case) is drawn after it
  PB.veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float o;void main(){gl_FragColor=vec4(0.,0.,0.,o);}' })); PB.veil.frustumCulled = false; PB.veil.renderOrder = 3; PB.veil.visible = false; RS.add(PB.veil);
  buildCase();
}
// the briefcase, seen from close up: it changes with your IPO level
function buildCase() {
  const ci = caseIdx(); if (PB.case && PB.caseI === ci) return; if (PB.case) RS.remove(PB.case); PB.caseI = ci; const C = CASES[ci], g = new T.Group(), m = mat(C.col, { metalness: C.met * .8, roughness: C.met ? .3 : .5 }), ed = mat([0x5A3218, 0x8F9AA8, 0xB07A00, 0x4FC3E8, 0xFFC928][ci], { metalness: ci ? .8 : .1, roughness: .35 }), gold = mat(0xFFC928, { metalness: .9, roughness: .25 });
  const half = (p, up) => { part(2.5, .46, 1.7, m, 0, 0, 0, p, { r: .12 }); [-1, 1].forEach(k => { part(.16, .5, 1.74, ed, k * 1.02, -.02, 0, p, { r: .05 }); [-1, 1].forEach(q => part(.34, .3, .34, gold, k * 1.13, up ? .2 : -.02, q * .73, p, { r: .08 })) }) };
  const base = new T.Group(); g.add(base); half(base); PB.lid = new T.Group(); PB.lid.position.set(0, .46, -.85); g.add(PB.lid); const top = new T.Group(); top.position.z = .85; PB.lid.add(top); half(top, true);
  [-.62, .62].forEach(x => { part(.3, .26, .1, gold, x, .3, .87, g, { r: .03 }) }); part(.9, .1, .1, ed, 0, .3, 1.1, g, { r: .04 }); [-.42, .42].forEach(x => part(.1, .1, .28, ed, x, .3, .98, g, { r: .03 }));
  // money inside and the glow that leaks out
  for (let i = 0; i < 6; i++) part(.62, .12, .5, mat(i % 2 ? 0x6FCB5A : 0x5AB548, { roughness: .8 }), -.72 + (i % 3) * .72, .42, i < 3 ? -.35 : .3, g, { r: .02 });
  PB.leak = new T.Mesh(new T.BoxGeometry(2.36, .1, 1.62), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true })); PB.leak.renderOrder = 4; PB.leak.position.y = .5; g.add(PB.leak); PB.case = g; g.visible = false; RS.add(g);
  if (!PB.safe) { const v = new T.Group(), sm = mat(0x8C96A3, { metalness: .85, roughness: .32 }), sd = mat(0x5E6875, { metalness: .8, roughness: .4 }); part(2.3, 2, 1.7, sm, 0, 0, 0, v, { r: .12 }); [-1, 1].forEach(x => [.05, 1.75].forEach(y => part(.3, .2, .3, sd, x, y, .75, v, { r: .06 }))); PB.door = new T.Group(); PB.door.position.set(-.85, 1, .86); v.add(PB.door); part(1.7, 1.6, .16, sd, .85, -.8, 0, PB.door, { r: .08 }); const w = mesh(geoCyl(.44, .44, .12, 28), gold, .85, 0, .14, PB.door); w.rotation.x = Math.PI / 2; PB.wheel = new T.Group(); PB.wheel.position.set(.85, 0, .24); PB.door.add(PB.wheel); [0, 1.05, 2.1].forEach(a => { const b = part(1.05, .09, .09, gold, 0, -.045, 0, PB.wheel, { r: .03 }); b.rotation.z = a }); const hole = new T.Mesh(new T.PlaneGeometry(1.5, 1.4), PB.leak.material); hole.position.set(0, 1, .857); hole.renderOrder = 4; v.add(hole); PB.safe = v; v.visible = false; RS.add(v) }
}
const candleGeo = () => PB.cg || (PB.cg = [rbox(.62, 1, .4, .07), new T.BoxGeometry(.08, 1, .08)]);
function pullCandle(i, c) { // one candle of the chart, grows from its bottom
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.15), toneMapped: false, transparent: true }), [bg, wg] = candleGeo(), h = 1 + (i % 2) * .28, b = new T.Mesh(bg, m), w = new T.Mesh(wg, m); b.scale.y = h; b.position.y = h / 2; w.scale.y = h + .8; w.position.y = h / 2 + .08; g.add(b, w); g.position.set(i * .86, i * .46, 0); g.scale.y = .001; PB.chart.add(g); PU.can.push({ g, m, t: 0 })
}
const pullWord = (txt, c, fin) => { const w = $('#pword'); w.textContent = txt; w.style.color = c; w.classList.remove('pop', 'fin'); void w.offsetWidth; w.classList.add(fin ? 'fin' : 'pop') };
const PWC = ['#fff', '#D7E0EA', '#5BE37A', '#6CB8FF', '#C58BFF', '#FFC933', '#FF6B8E', '#FFD24A', '#FFE680', '#A694FF', '#E6EEF8', '#FF6BE6'];
// is the pull shown on the stage, or only next to the table?
function pullWanted(r, manual) {
  if (!ok3d || st.set.skip) return false; if (manual) return !cur; const u = r.best.u;
  return !cur && !cine && !PU.on && st.tut >= TDONE && !les && u.t >= Math.max(4, st.set.anim) && (r.best.isNew || u.t >= 8 || (chanceOf(u.t) < 1 / 400 && clock - PU.last > 60))
}
// how special is this rarity for you right now? The big show is only for workers you rarely get at your current luck
const chanceOf = t => { let p = 0; odds(luckNow() * evMult()).forEach((v, i) => { if (i >= t) p += v }); return p };
let darkLast = -999; const isWow = (t, isNew) => t >= 6 && (isNew || t >= 8 || (chanceOf(t) < 1 / 2500 && clock - darkLast > 180));
// shaders for the new worker are built next to the running game while the case still falls and climbs. Without this the
// phone stops right before the reveal. The dark shape waits until they are ready (at most 3 seconds)
let pullRdy = true, pullCN = 0;
function pullCompile(obj) {
  const n = ++pullCN, old = R.getRenderTarget(); pullRdy = false; const ok = () => { if (n === pullCN) pullRdy = true };
  try { R.setRenderTarget(composer ? composer.readBuffer : null); R.compileAsync(obj, RC, RS).then(ok, ok) } catch (e) { ok() } R.setRenderTarget(old)
}
function pullStart(r) {
  if (!RS) buildPull(); buildCase(); const { u, isNew } = r.best, t = u.t; if (!PB.chart) { PB.chart = new T.Group(); RS.add(PB.chart) }
  const wow = isWow(t, isNew), lv = wow || (t >= 4 && isNew) || (t >= 5 && chanceOf(t) < 1 / 400) ? 2 : t >= 4 || (isNew && t === 3) ? 1 : 0, sp = lv === 2 ? 1 : clamp(1.5 / Math.max(.5, coolNow()), 1, 1.8);
  Object.assign(PU, { on: true, solid: false, ph: 'drop', t: 0, tt: 0, r, u, T: t, lv, wow, sp, k: 0, st: 0, can: [], col: 0, mix: 0, kick: 0, jolt: 0, fl: 0, rays: .25, open: 0, ringT: 9, last: clock, others: [], cd: lv === 2 ? 11.5 : 10.6, cy: 1.05, hx: 0, frz: 0, age: 0, pn: 0, ph0: '', done: false, pre: [], more: r.all.filter(e => e !== r.best).slice(0, 9), vault: false, dk: 0, hit: 0, bn: 0, ris: 0 });
  PV.a.copy(PCOL[0][0]); PV.b.copy(PCOL[0][1]); PV.r.copy(PCOL[0][2]);
  const av = PU.av = workerAvatar(r.best.k); av.g.visible = false; av.g.position.set(0, .5, 0); av.g.rotation.y = 0; av.g.scale.setScalar(.4); RS.add(av.g); PU.mats = null; pullCompile(av.g);
  PU.box = PB.case; PB.shards.visible = false; PB.case.visible = PB.safe.visible = false; PU.box.visible = true; PU.box.position.set(0, 7, 0); PU.box.rotation.set(0, -.35, 0); PU.box.scale.setScalar(1); PB.lid.rotation.x = 0; PB.door.rotation.y = 0; PB.wheel.rotation.z = 0; PB.leak.material.color.set('#FFF6D8');
  PB.chart.visible = true; PB.chart.position.set(0, .3, -2.6); PB.chart.scale.setScalar(1); PB.cone.material.opacity = 0; PB.halo.material.opacity = 0; PB.ring.visible = false; PB.conf.visible = PB.coin.visible = PB.stars.visible = PB.moon.visible = PB.beams.visible = false;
  app.classList.add('pulling'); app.classList.toggle('pullbig', lv === 2); const el = $('#pull'); el.hidden = false; el.classList.remove('lit'); el.classList.toggle('big', lv === 2); $('#pword').textContent = ''; $('#pinfo').innerHTML = ''; SFX.whoosh();
}
const PSTEP = k => { const { lv, T: t, wow } = PU; if (lv === 0) return .1; if (wow && k === 5) return .5; if (lv === 1) return k >= t ? .26 : .13; return k >= t ? .62 : k === t - 1 && wow ? .42 : .15 + k * .025 }; // the last step makes you wait
function pullStepUp() {
  const k = ++PU.k, c = PWC[k]; pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c); PU.col = k; PU.mix = 0; PU.jolt = 1; PU.kick = PU.lv === 2 ? .12 + k * .03 : .06; SFX.step(k); PB.leak.material.color.set(c).multiplyScalar(1.5);
  if (k < PU.T || PU.lv < 2) { if (k < PU.T) pullWord(TIERS[k].n, c) } else pullWord('?', c);
}
/* ---- lights out (Mythic and rarer) ---- */
const DCOL = ['#FF1F45', '#FFB800', '#FFE9A8', '#6A3DFF', '#CFE4FF', '#FF2BD6'].map(c => new T.Color(c)); // Mythic to ???
const buzz = n => { try { if (!RM && navigator.vibrate) navigator.vibrate(n) } catch (e) { } };
function pullDark() {
  Object.assign(PU, { ph: 'dark', t: 0, bn: 0, nb: .62, hit: 0, ris: 0, cut: false, bc: [3, 4, 4, 5, 5, 6][PU.T - 6] - (PU.r.best.isNew || PU.T > 7 ? 0 : 1) }); $('#pword').textContent = ''; darkLast = clock; PU.kick = .3; PU.fl = 0; SFX.dark(); buzz(60);
}
function darkBeat() { // every beat is brighter and harder, and its colour climbs to the real rarity
  const i = PU.bn++, c = Math.min(PU.T, 6 + i); PU.col = c; PU.hit = .75 + i * .1; PU.jolt = 1; PU.kick = .22 + i * .1; PU.sq = .5; PU.ringT = .1; PB.shards.visible = true; PB.shards.children.forEach((m, j) => { m.visible = j < (i + 1) * 3 }); SFX.heart(i); buzz(35 + i * 15);
  if (i === 0 && PU.T === 7) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.visible = true; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } // for a Secret a vault stands there when the light comes back
}
function pullDarkEnd() { while (PU.k < PU.T) { const k = ++PU.k; pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c) } PU.can.forEach(c => { c.t = 9 }); if (PU.T === 7 && !PU.vault) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } PU.box.visible = true; PU.box.rotation.z = 0; PU.box.position.y = 0; PU.col = PU.T; PB.leak.material.color.set(PWC[PU.T]).multiplyScalar(1.5); PU.dk = 0; PU.hit = 0; PB.shards.visible = false; pullWord('?', PWC[PU.T]) }
function pullConfetti(L) {
  const cols = [PWC[PU.T], '#FFFFFF', '#FFD24A', PWC[PU.T], '#7EE33E'], c = new T.Color(); [[PB.conf, [24, 60, 110][L], 1], [PB.coin, [6, 14, 26][L], 0]].forEach(([im, n, cf]) => { im.visible = !RM; im.count = n; im.P.forEach((q, i) => { if (i >= n) return; const a = Math.random() * 6.28, s = rnd(1.5, 5); q.p.set(0, 1.1, 0); q.v.set(Math.cos(a) * s, rnd(4, 9.5), Math.sin(a) * s * .6 + .8); q.r.set(rnd(0, 6), rnd(0, 6), 0); q.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-4, 4)); q.s = rnd(.8, 1.4); if (cf) im.setColorAt(i, c.set(cols[i % 5])) }); if (im.instanceColor) im.instanceColor.needsUpdate = true })
}
const pM = new T.Matrix4(), pQ = new T.Quaternion(), pS = new T.Vector3();
function pullParts(im, dt, cf) { if (!im.visible) return; for (let i = 0; i < im.count; i++) { const q = im.P[i]; q.v.y -= (cf ? 7 : 16) * dt; if (cf) { q.v.x *= 1 - dt * 1.3; q.v.z *= 1 - dt * 1.3; if (q.v.y < -1.7) q.v.y = -1.7 } q.p.addScaledVector(q.v, dt); if (!cf && q.p.y < .06 && Math.hypot(q.p.x, q.p.z) < 2.5 && q.v.y < 0) { q.v.y *= -.45; q.p.y = .06; q.v.x *= .6; q.v.z *= .6 } q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; pM.compose(q.p, pQ.setFromEuler(q.r), pS.setScalar(q.s)); im.setMatrixAt(i, pM) } im.instanceMatrix.needsUpdate = true }
function silhouette(av, on) { if (av.face) av.face.visible = !on; if (on) { PU.mats = []; av.g.traverse(o => { if (o.isMesh) { PU.mats.push([o, o.material]); o.material = PB.sil } }) } else if (PU.mats) { PU.mats.forEach(([o, m]) => { o.material = m }); PU.mats = null } }
function pullOpen() { // the case bursts open
  const { T: t, lv, av } = PU; PU.t = 0; PU.fl = RM ? .15 : [.25, .4, .6][lv]; PU.ringT = 0; PB.ring.visible = true; PU.kick = lv === 2 ? .5 : .15; av.g.visible = true; SFX.burst(t);
  if (lv === 2) { PU.ph = 'sil'; silhouette(av, true); if (t === 8) PB.beams.visible = true; if (t === 9) { PB.stars.visible = PB.moon.visible = true; PB.moon.position.set(9, -7, -16) } if (t === 11) { app.classList.add('glitch'); SFX.glitch() } } else pullLit();
}
function pullLit() { // light on: here is your new worker
  const { T: t, lv, av, r, u } = PU, m = r.best.m, TT = TIERS[t]; silhouette(av, false); PU.ph = 'hero'; PU.t = 0; PU.land = false; PU.y0 = av.g.position.y; if (lv === 2) { PU.fl = RM ? .15 : .5; PU.kick = .45; PU.ringT = 0; SFX.fan() } SFX.pling(t); pullConfetti(lv);
  pullWord(TT.n, PWC[t], true); const odds = t >= 3 ? '1 in ' + fmt(DEN[t]) : '';
  $('#pinfo').innerHTML = `<strong>${esc(u.name)}</strong><span class="ln"><b>+$${fmt(u.inc * MUT[m].m)}/s</b>${m ? `<i class="mu m${m}">${MUT[m].n} ×${MUT[m].m}</i>` : ''}${r.best.isNew ? '<i class="nw">NEW</i>' : ''}${r.best.sold ? '<i class="mu">Sold +$' + fmt(r.best.sold) + '</i>' : ''}${odds ? `<em>${odds}</em>` : ''}</span>`; $('#pull').classList.add('lit');
  if (t === 10) { app.classList.add('timestop'); PU.frz = .9 }
  // more workers from the same deal line up on both sides
  PU.pre.forEach((a, i) => { if (i >= PU.more.length) dropAvatar(a) }); PU.more.forEach((e, i) => { const a = PU.pre[i] || workerAvatar(e.k), row = i < 4 ? 0 : 1, j = row ? i - 4 : i, sd = j % 2 ? 1 : -1, n = j >> 1, wide = RC.aspect > 1.1; a.g.position.set(sd * (wide ? 2.5 + n * 1.75 + row * .8 : 1.25 + n * 1.1), row ? .7 : -.28, row ? -2.6 : -1.1); a.g.rotation.y = -sd * .22; a.g.scale.setScalar(.001); RS.add(a.g); const c = new T.Color(TIERS[e.u.t].c), d = new T.Mesh(geoCyl(.62, .66, .1, 24), new T.MeshBasicMaterial({ color: c.multiplyScalar(1.1), toneMapped: false })); d.position.copy(a.g.position); d.position.y -= .06; RS.add(d); const tg = tagSprite(e.sold ? 'Sold +$' + fmt(e.sold) : e.u.name + (e.m ? ' · ' + MUT[e.m].n : ''), TIERS[e.u.t].c, 2.1); tg.position.set(a.g.position.x, a.g.position.y + (wide ? 2.35 : 2.1), a.g.position.z); tg.visible = false; RS.add(tg); PU.others.push({ a, d, tg, t: -.1 - i * .07 }) }); PU.pre = []; PU.more = [];
}
function pullEnd(quick) {
  const { r, u, av, T: t } = PU; if (!PU.on) return; crumb(''); PU.pre.forEach(a => dropAvatar(a)); PU.pre = []; PU.dk = PU.hit = 0; PB.hemi.intensity = 1.9; PB.key.intensity = 2.6; PB.rim.intensity = 3; PB.shards.visible = PB.veil.visible = false; PB.chart.visible = true; silhouette(av, false); PU.on = false; PU.ph = ''; app.classList.remove('pullbig', 'timestop', 'glitch'); $('#pull').classList.remove('lit'); $('#pull').hidden = true; clearTimeout(PU.hud); PU.hud = setTimeout(() => { if (!PU.on) app.classList.remove('pulling') }, quick ? 450 : 60);
  RS.remove(av.g); PU.can.forEach(c => { PB.chart.remove(c.g); c.m.dispose() }); PU.can = []; PU.others.forEach(o => { RS.remove(o.a.g); RS.remove(o.d); RS.remove(o.tg); o.d.material.dispose(); o.tg.material.map.dispose(); o.tg.material.dispose(); dropAvatar(o.a) }); PU.others = []; stopAct(av); av.g.scale.setScalar(1); av.g.rotation.set(0, 0, 0);
  if (curFloor || cine) { dropAvatar(av); releaseDesk(r.deskI) } else jumpOut(r, av);
  if (r.item) itemGot(r.item, true); pullAfter(u); if (PU.q.length && !cine && !cur) pullStart(PU.q.shift()); else { PU.q.forEach(x => releaseDesk(x.deskI)); PU.q.length = 0 }
}
// what the city sees after a very rare worker
function pullAfter(u) {
  if (u.t < 7) return; showBan(u); if (u.t === 8) divineFx(); if (u.t === 9) cosmicFx(new T.Vector3(P.x, 6, P.z)); if (u.t === 11) updStatue(); teamReact('cheer', 2.4); playersReact(); if (!cine && pAv && P.ground && Math.hypot(P.vx, P.vz) < 1) { playAct(pAv, 'cheer', { full: true }); pAv.A.act.emote = true }
}
// a tap: first shows the worker at once, then closes. true = the stage is free again
function pullTap() {
  if (!PU.on) return true; if (PU.ph === 'hero') { if (PU.t > (PU.lv === 2 ? .5 : .1)) { pullEnd(true); return !PU.on } return false } if (PU.ph === 'out') { pullEnd(true); return !PU.on }
  if (PU.ph === 'sil') { if (PU.t > .15) pullLit(); return false } if (PU.ph === 'dark') { if (PU.t < .7) return false; pullDarkEnd(); pullOpen(); SFX.boom(); if (PU.ph === 'sil') pullLit(); return false }
  if (PU.wow) { while (PU.k < 5) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; PU.box.rotation.z = 0; pullDark(); return false } while (PU.k < PU.T) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; pullOpen(); if (PU.ph === 'sil') pullLit(); return false
}
function updPull(dt0) {
  if (!PU.on) return; let dt = dt0; if (PU.frz > 0 && PU.ph === 'hero' && PU.t > .35) { PU.frz -= dt0; dt = 0 } dt *= PU.ph === 'hero' || PU.ph === 'sil' ? 1 : PU.sp; PU.t += dt; PU.tt += dt; PU.age += dt0; if (PU.age > 30) { oops('reveal', new Error('stuck in ' + PU.ph + ' tier ' + PU.T)); return } if (PU.pre.length < PU.more.length && PU.ph !== 'drop' && ++PU.pn % 4 === 0) PU.pre.push(workerAvatar(PU.more[PU.pre.length].k)); // the others of a multi deal: one at a time
  const { av, T: t, lv, box } = PU, big = lv === 2; if (PU.ph !== PU.ph0) { PU.ph0 = PU.ph; crumb('reveal ' + PU.ph + ' T' + t) }
  if (PU.ph === 'drop') { // falls in, squashes, rattles
    const d = .3, p = Math.min(1, PU.t / d); box.position.y = 6.5 * (1 - p * p); if (p >= 1 && !PU.done) { PU.done = true; SFX.drop(); PU.kick = .16; PU.sq = 1; PU.ringT = .35 } const w = big ? .55 : .1; if (p >= 1) { const q = PU.t - d; box.rotation.z = Math.sin(q * 55) * .05 * (big ? 1 : .5); if (big && PU.t - dt < d + .15 && PU.t >= d + .15) SFX.rattle() } if (PU.t > d + w) { PU.ph = 'climb'; PU.t = 0; PU.st = 0; box.rotation.z = 0; pullStepUp() }
  } else if (PU.ph === 'climb') { const need = PSTEP(PU.k); PU.st += dt; const wait = PU.k >= t; if (wait && big) { box.rotation.z = Math.sin(PU.tt * 60) * .035 * (PU.st / need); box.position.y = Math.abs(Math.sin(PU.tt * 26)) * .05; if (PU.st < .02 + dt) SFX.riser() } if (PU.st > need) { PU.st = 0; box.rotation.z = 0; if (PU.wow && PU.k === 5) pullDark(); else if (PU.k < t) pullStepUp(); else pullOpen() }
  } else if (PU.ph === 'dark') {
    if (PU.bn < PU.bc) { if (PU.t >= PU.nb) { darkBeat(); PU.nb += Math.max(.38, .6 - .05 * PU.bn) } }
    else { const q = (PU.t - PU.nb) / (RM ? .35 : .8); if (q < 0) { } else if (q < 1) { if (!PU.ris) { PU.ris = 1; SFX.quake(); buzz([40, 30, 60, 20, 90, 20, 200]) } PU.kick = .3 + q * .75; PU.hit = .55 + q * .7; PU.jolt = Math.max(PU.jolt, q * .8); PB.shards.children.forEach((m, j) => { m.visible = j < 6 + q * 12 }); box.rotation.z = Math.sin(PU.tt * 70) * .06 * (.4 + q); box.position.y = Math.abs(Math.sin(PU.tt * 31)) * .16 * q; box.position.x = Math.sin(PU.tt * 53) * .06 * q }
      else if (!PU.cut) { PU.cut = true; PU.hit = 0; PU.kick = 0; PU.jolt = 0; PB.shards.visible = false; box.visible = false; box.position.x = 0 } // one breath of nothing
      else if (PU.t - PU.nb > (RM ? .35 : .8) + .3) { pullDarkEnd(); pullOpen(); PU.fl = RM ? .15 : .95; PU.kick = 1.1; SFX.boom(); buzz(260) } }
  } else if (PU.ph === 'sil') { const p = Math.min(1, PU.t / 1.15), e = 1 - Math.pow(1 - p, 3); av.g.position.set(0, .25 + e * .75, .1); av.g.scale.setScalar(.35 + .65 * Math.min(1, e * 1.3)); av.g.rotation.y = (1 - e) * -7.2; animAvatar(av, dt, 'air', 0, 2); if (p >= 1 && (pullRdy || PU.t > 4)) pullLit() }
  else if (PU.ph === 'hero') {
    const d = big ? .3 : .42, p = Math.min(1, PU.t / d), y0 = big ? PU.y0 : .45; av.g.position.set(0, lerp(y0, 0, p * p) + Math.sin(p * Math.PI) * (big ? .2 : .75), lerp(.1, .55, p)); av.g.scale.setScalar(big ? 1 : lerp(.4, 1, easeOutBack(Math.min(1, p * 1.2)))); if (!big) av.g.rotation.y = (1 - p) * -6.28; else av.g.rotation.y = 0;
    if (p >= 1 && !PU.land) { PU.land = true; PU.kick = big ? .3 : .08; av.squash = .24; PU.ringT = big ? 0 : .3; av.mood = 'happy'; av.moodT = 9; SFX.land(); playAct(av, t >= 6 ? 'raise' : t >= 3 ? 'cheer' : 'wave', { full: t >= 3, sp: 1.15, from: t >= 3 ? 0 : .25, loop: big ? 9 : 0 }) }
    animAvatar(av, Math.max(dt, .0001), PU.land ? 'idle' : 'air', 0, p < .5 ? 5 : -8);
    const hold = (big ? (t >= 7 ? 4.2 : 3.2) : lv === 1 ? 1.35 : PU.r.best.isNew ? 1.25 : .8) + PU.others.length * .1; if (PU.t > hold / (big ? 1 : PU.sp)) { PU.ph = 'out'; PU.t = 0; stopAct(av); SFX.jump() }
  } else if (PU.ph === 'out') { const p = Math.min(1, PU.t / .3); av.g.position.y = p * p * 7; av.g.scale.set(1 - p * .15, 1 + p * .3, 1 - p * .15); animAvatar(av, dt, 'air', 0, 6); if (p >= 1) { pullEnd(false); return } }
  // the stage itself
  const lit = PU.ph === 'hero' || PU.ph === 'out', sil = PU.ph === 'sil', C = PCOL[PU.col], f = 1 - Math.exp(-dt0 * 9); if (t === 11 && (lit || sil)) { PV.a.setHSL((clock * .5) % 1, .9, .2); PV.r.setHSL((clock * .5 + .4) % 1, 1, .48) } else { PV.a.lerp(C[0], f); PV.r.lerp(C[2], f) } PV.b.lerp(C[1], f); if (PU.ph === 'dark') PV.r.copy(DCOL[Math.max(0, PU.col - 6)]);
  const al = PU.ph === 'out' ? 1 - PU.t / .3 : Math.min(1, PU.tt / .18); PU.alpha = al * (big ? 1 : .86); PU.solid = big && al >= 1; PU.fl = Math.max(0, PU.fl - dt0 * 3.2); PU.rays = lerp(PU.rays, lit ? 1 : sil ? 1.5 : .15 + (PU.k / 11) * .7, f); PU.jolt = Math.max(0, PU.jolt - dt0 * 5); PU.sq = Math.max(0, (PU.sq || 0) - dt0 * 5);
  const U = PB.bg.uniforms; U.a.value.copy(PV.a); U.b.value.copy(PV.b); U.ray.value.copy(PV.r); U.t.value += dt * (sil ? 3 : 1); U.al.value = PU.alpha; U.rays.value = PU.rays; U.asp.value = RC.aspect; U.fl.value = PU.fl; const dark = PU.ph === 'dark'; PU.dk = dark ? Math.min(1, PU.dk + dt0 * 14) : Math.max(0, PU.dk - dt0 * 9); const lx = 1 - PU.dk * .985; if (dark && !PU.ris) PU.hit = Math.max(.1 * Math.min(1, PU.bn), PU.hit - dt0 * 1.9); U.dk.value = PU.dk; U.hit.value = PU.hit; PB.hemi.intensity = 1.9 * lx; PB.key.intensity = 2.6 * lx; PB.rim.intensity = 3 * lx + (dark ? PU.hit * 5 : 0); PB.rim.color.copy(PV.r); PB.rm.color.copy(PV.r).multiplyScalar((.9 + PU.jolt * .9) * lx + (dark ? PU.hit * .3 : 0)); if (dark) { PB.leak.material.color.copy(PV.r).multiplyScalar(PU.bn ? .1 + PU.hit * 1.7 : 0); PB.sm.color.copy(PV.r).multiplyScalar(Math.min(1.3, PU.hit * 1.1)); PB.shards.children.forEach((m, i) => { m.scale.set(m.userData.w * (.5 + PU.hit), .55 + PU.hit * .5, 1); m.rotation.z += dt0 * (i % 2 ? .12 : -.12) * (PU.ris ? 3 : 1) }) }
  // case: opens a little more with every candle, then bursts
  const op = lit || sil ? 1 : (PU.k / 11) * .16 + PU.jolt * (dark ? .16 : .09); PU.open = lit || sil ? lerp(PU.open, 1, 1 - Math.exp(-dt0 * 16)) : op; PB.lid.rotation.x = -PU.open * 2.1; if (PU.vault) { PB.wheel.rotation.z += dt * (sil || lit ? 0 : 2 + PU.k); PB.door.rotation.y = lit || sil ? -PU.open * 2 : -PU.jolt * .06 }
  const bs = 1 + PU.jolt * .07 - PU.sq * .0; box.scale.set(bs + PU.sq * .14, bs - PU.sq * .24, bs + PU.sq * .14); if (lit) { box.position.z = lerp(box.position.z, -1.5, f); box.position.y = lerp(box.position.y, 0, f) }
  PB.leak.scale.y = 1 + PU.jolt * 2; PB.cone.material.color.copy(PV.r); PB.cone.material.opacity = (lit ? .25 : sil ? .55 : .1 + PU.k * .035) * (PU.ph === 'drop' ? 0 : 1) * al * (1 - PU.dk); PB.cone.position.z = box.position.z; PB.halo.material.color.copy(PV.r); PB.halo.material.opacity = (lit ? .5 : sil ? .85 : .12) * al * (1 - PU.dk) + (dark ? Math.min(.95, PU.hit * .8) : 0); PB.shade.material.opacity = av.g.visible ? clamp(1 - av.g.position.y / 3, .15, .9) : PU.ph === 'drop' ? PU.t : .9;
  if (PU.ringT < 1) { PU.ringT += dt0 * 1.9; const q = Math.min(1, PU.ringT), e = 1 - Math.pow(1 - q, 2); PB.ring.visible = true; PB.ring.scale.setScalar(.6 + e * 4.2); PB.ring.material.color.copy(PV.r); PB.ring.material.opacity = 1 - q } else PB.ring.visible = false;
  // chart: stays centred while it grows; behind the worker it becomes the backdrop
  const n = Math.max(1, PU.k), fit = Math.min(1, 7 / (n * .86 + 1), 2.9 / (n * .46 + 1.5)), cs = lerp(PB.chart.scale.x, fit * (RC.aspect < 1 ? .62 : 1), f); PB.chart.scale.setScalar(cs); PB.chart.position.x = lerp(PB.chart.position.x, -(n - 1) * .43 * cs, f); PB.chart.position.y = lerp(PB.chart.position.y, lit || sil ? .1 : 1.35, f); PB.chart.position.z = lerp(PB.chart.position.z, lit || sil ? -4.6 : -1.9, f);
  PU.can.forEach(c => { c.t += dt * 6; c.g.scale.y = Math.max(.001, c.t < 1 ? easeOutBack(c.t) : 1); c.m.opacity = (lit ? (PU.others.length ? .18 : .5) : sil ? .3 : 1) * al * (1 - PU.dk) }); PB.stage.forEach(o => { o.visible = al > .5 }); PU.box.visible = al > .5 && !(dark && PU.cut); PB.chart.visible = !dark; PB.veil.visible = PU.dk > .01; PB.veil.material.uniforms.o.value = PU.dk * (dark ? 1 - Math.min(.62, PU.hit * .55) : 1); if (PU.ph === 'out' && al < .6) PB.conf.visible = PB.coin.visible = false; if (PU.ph === 'out') $('#pbox').style.opacity = al; else if (PU.t < .1) $('#pbox').style.opacity = 1;
  PU.others.forEach(o => { o.t += dt; if (o.t > 0) { const p = Math.min(1, o.t / .3); o.a.g.scale.setScalar(Math.max(.001, easeOutBack(p) * .62) * (PU.ph === 'out' ? al : 1)); o.tg.visible = p >= 1 && PU.ph !== 'out'; if (!o.w) { o.w = 1; SFX.click(); o.a.mood = 'happy'; o.a.moodT = 4; playAct(o.a, 'wave', { from: .25 }) } } o.d.visible = o.t > 0 && al > .5; animAvatar(o.a, Math.max(dt, .0001), 'idle', 0, 0) });
  pullParts(PB.conf, dt, true); pullParts(PB.coin, dt, false); if (PB.moon.visible) { PB.moon.position.y = lerp(PB.moon.position.y, 5.5, dt * 1.4); PB.moon.rotation.y += dt * .2; PB.stars.rotation.z += dt * .02 } if (PB.beams.visible) PB.beams.children.forEach((b, i) => { b.material.opacity = (lit ? .5 : 1) * (.13 + Math.sin(clock * 2 + i) * .07) * al });
  // camera: creeps in while the chart climbs, jumps back at the reveal, then drifts around the worker
  const port = RC.aspect < 1 ? 1 + (1 - RC.aspect) * .75 : 1, wantD = (PU.ph === 'dark' ? 9.4 - Math.min(1.8, PU.bn * .42) - PU.ris * .5 : sil ? 10 : lit ? (PU.others.length ? 11.6 : 9.5) : 10.6 - PU.k * .1) * port, wantY = lit ? 1.3 : sil ? 1.75 : 1.3 + PU.k * .04; PU.cd = lerp(PU.cd, wantD, 1 - Math.exp(-dt0 * (sil ? 3 : 7))); PU.cy = lerp(PU.cy, wantY, 1 - Math.exp(-dt0 * 5)); PU.kick = Math.max(0, PU.kick - dt0 * 1.3); const k = RM ? 0 : PU.kick * .32, a = (lit ? Math.sin(PU.t * .55) * .16 : big ? -.22 + PU.tt * .05 : -.12); RC.position.set(Math.sin(a) * PU.cd + rnd(-k, k), PU.cy + (lit ? .7 : 1.5) + rnd(-k, k), Math.cos(a) * PU.cd); RC.lookAt(0, PU.cy, 0); if (k > .03) RC.rotateZ(rnd(-k, k) * .16);
}
