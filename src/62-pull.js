/* ================= THE PULL: a new worker on a stage of its own =================
   1. the briefcase falls in and rattles  2. a stock chart climbs candle by candle, every candle is one rarity higher and recolours the stage
   3. rare workers show as a dark shape first  4. light, the worker lands, name and income  5. the worker runs to the office.
   Mythic and rarer: after Legendary the lights go out and every rarity plays a scene of its own (ACT), then a breath of silence.
   Out of the black screen the worker slowly appears together with the rarity, then impact frames and light. Rules: docs/vfx/02-reveal.md
   Secret and rarer: the dark is the same for all of them, it breaks like glass, then every worker has a scene of their own (63-a-scenes.js).
   It is drawn over the world with its own camera, so walls never hide it and it works on every floor. */
const PU = { on: false, solid: false, ph: '', t: 0, alpha: 0, q: [], wait: [], last: -99 };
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
    uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, ray: { value: new T.Color() }, t: { value: 0 }, al: { value: 0 }, rays: { value: 0 }, asp: { value: 1 }, cy: { value: .1 }, fl: { value: 0 }, dk: { value: 0 }, hit: { value: 0 }, imp: { value: 0 }, ln: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: `uniform vec3 a,b,ray;uniform float t,al,rays,asp,cy,fl,dk,hit,imp,ln;varying vec2 v;
void main(){vec2 p=v-vec2(0.,cy);p.x*=asp;float r=length(p),an=atan(p.y,p.x);
float s=smoothstep(-.1,.1,sin(an*10.+t*.4)),s2=smoothstep(.1,.5,sin(an*6.-t*.27+1.3));
vec3 c=mix(a,b,smoothstep(0.,1.45,r));c+=ray*(s*.16+s2*.1)*rays*(1.-smoothstep(.25,1.7,r));c+=ray*exp(-r*r*5.)*.35*rays;
vec2 g=abs(fract(vec2(p.x*2.6+t*.12,p.y*2.6))-.5);c+=ray*smoothstep(.478,.5,max(g.x,g.y))*.05*(1.-rays*.7);
c*=1.-dk;c+=ray*(exp(-r*r*5.)*.55+exp(-r*r*40.)*.5)*hit*dk;
if(imp+ln>0.){float ce=floor((an/6.28318+.5)*72.),h=fract(sin(ce*91.7+floor(t*(imp>0.?0.:14.)))*437.5),l=step(.42+h*.8,r)*step(.45,fract(h*7.3));c+=ray*l*ln*.3;if(imp>1.5)c=mix(ray*1.5+.55,vec3(.012),l);else if(imp>.5)c=mix(vec3(.012),ray*1.6+.4,l);}
c=mix(c,ray*1.6+.4,fl);gl_FragColor=vec4(c,max(al,fl*al));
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
  PB.fx = new Vfx(RS, 5); buildGlass(); buildCase();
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
function pullWanted(r, manual) { if (!ok3d || st.set.skip) return false; if (manual) return !cur; return pullWorthy(r) && pullFree() }
// deals of the team (Auto-Invest): new workers from Epic up and everything from Legendary up. When Legendary has become
// common for you (better than 1 in 150) it plays the short version, at most every 40 seconds
function pullWorthy(r) {
  if (!ok3d || st.set.skip || st.tut < TDONE) return false; const { u, isNew } = r.best, t = u.t, a = st.set.anim;
  return (isNew && t >= Math.min(a, 4) && t >= 4 && a <= 7) || (t >= a && (isNew || t >= 8 || (t >= 6 && clock - PU.last > 25) || (t >= 5 && clock - PU.last > (chanceOf(t) < 1 / 150 ? 8 : 40)) || (t >= 4 && chanceOf(t) < 1 / 400 && clock - PU.last > 60)))
}
const pullFree = () => !cur && !cine && !PU.on && !les && !busy && !app.classList.contains('riding') && !app.classList.contains('fighting');
// something is in the way (a window, another reveal, the subway): rare drops wait and are shown as soon as the screen is free
function pullLater(r) { releaseDesk(r.deskI); r.deskI = -1; const W = PU.wait; W.push(r); if (W.length > 4) { let w = 0; W.forEach((x, i) => { if (x.best.u.t < W[w].best.u.t || (x.best.u.t === W[w].best.u.t && !x.best.isNew)) w = i }); W.splice(w, 1) } W.sort((a, b) => b.best.u.t - a.best.u.t) }
let waitT = 0; function waitTick(dt) { if (!PU.wait.length || !pullFree()) { waitT = 0; return } waitT += dt; if (waitT > (PU.wait[0].best.u.t >= 6 ? .6 : 6)) { waitT = 0; pullStart(PU.wait.shift()) } }
// how special is this rarity for you right now? The big show is only for workers you rarely get at your current luck
const chanceOf = t => { let p = 0; odds(luckNow() * evMult()).forEach((v, i) => { if (i >= t) p += v }); return p };
let darkLast = -999; const isWow = (t, isNew) => t >= 6 && (isNew || t >= 8 || (chanceOf(t) < 1 / 2500 && clock - darkLast > 180));
// shaders for the new worker are built next to the running game while the case still falls and climbs. Without this the
// phone stops right before the reveal. The dark shape waits until they are ready (at most 3 seconds)
let pullRdy = true, pullCN = 0, pullCP = 0, pullBusy = 0; // pullBusy: all preparations that still run, also those of a reveal that was skipped
function pullCompile(obj) {
  const n = pullCN, old = R.getRenderTarget(); pullCP++; pullBusy++; pullRdy = false; const ok = () => { pullBusy--; sigClean(); if (n === pullCN && --pullCP <= 0) pullRdy = true };
  try { R.setRenderTarget(composer ? composer.readBuffer : null); R.compileAsync(obj, RC, RS).then(ok, ok) } catch (e) { ok() } R.setRenderTarget(old)
}
function pullStart(r) {
  if (!RS) buildPull(); buildCase(); const { u, isNew } = r.best, t = u.t; if (!PB.chart) { PB.chart = new T.Group(); RS.add(PB.chart) }
  const wow = isWow(t, isNew) || (r.clv === 'm' && t >= 6), lv = wow || (t >= 4 && isNew) || (t >= 5 && chanceOf(t) < 1 / 400) ? 2 : t >= 4 || (isNew && t === 3) ? 1 : 0, sp = lv === 2 ? 1 : clamp(1.5 / Math.max(.5, coolNow()), 1, 1.8);
  Object.assign(PU, { on: true, solid: false, ph: 'drop', t: 0, tt: 0, r, u, T: t, lv, wow, sp, k: 0, st: 0, can: [], col: 0, mix: 0, kick: 0, jolt: 0, fl: 0, rays: .25, open: 0, ringT: 9, last: clock, others: [], cd: lv === 2 ? 11.5 : 10.6, cy: 1.05, hx: 0, frz: 0, up: 1.5, age: 0, pn: 0, ph0: '', done: false, pre: [], more: r.all.filter(e => e !== r.best).slice(0, 9), vault: false, dk: 0, hit: 0, bn: 0, ris: 0, imp: 0, stop: 0, suck: 0, nobox: false, boom: false, em: 0, amb: 0, sh: Math.random() * 99, sgd: wow && !RM ? SIG[u.id] || null : null, sg: null, crk: 0, crc: 0, brk: 0, clv: r.clv || '' }); pullCN++; pullCP = 0; PB.glass.visible = false; PB.fx.clear(); PB.sil.color.set(0x060914);
  PV.a.copy(PCOL[0][0]); PV.b.copy(PCOL[0][1]); PV.r.copy(PCOL[0][2]);
  const av = PU.av = workerAvatar(r.best.k); av.g.visible = false; av.g.position.set(0, .5, 0); av.g.rotation.y = 0; av.g.scale.setScalar(.4); RS.add(av.g); PU.mats = null; pullCompile(av.g);
  PU.box = PB.case; PB.shards.visible = false; PB.case.visible = PB.safe.visible = false; PU.box.visible = true; PU.box.position.set(0, 7, 0); PU.box.rotation.set(0, -.35, 0); PU.box.scale.setScalar(1); PB.lid.rotation.x = 0; PB.door.rotation.y = 0; PB.wheel.rotation.z = 0; PB.leak.material.color.set('#FFF6D8');
  PB.chart.visible = true; PB.chart.position.set(0, .3, -2.6); PB.chart.scale.setScalar(1); PB.cone.material.opacity = 0; PB.halo.material.opacity = 0; PB.ring.visible = false; PB.conf.visible = PB.coin.visible = PB.stars.visible = PB.moon.visible = PB.beams.visible = false;
  app.classList.add('pulling'); app.classList.toggle('pullbig', lv === 2); const el = $('#pull'); el.hidden = false; el.classList.remove('lit'); el.classList.toggle('big', lv === 2); $('#pword').textContent = ''; $('#pinfo').innerHTML = ''; SFX.whoosh();
}
const PSTEP = k => { const { lv, T: t, wow } = PU; if (lv === 0) return .1; if (wow && k === 5) return .5; if (lv === 1) return k >= t ? .26 : .13; return k >= t ? .62 : k === t - 1 && wow ? .42 : .15 + k * .025 }; // the last step makes you wait
function pullStepUp() {
  const k = ++PU.k, c = PWC[k]; if (k === 2 && PU.sgd && !PU.sg) sigBuild(); pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c); PU.col = k; PU.mix = 0; PU.jolt = 1; PU.kick = PU.lv === 2 ? .12 + k * .03 : .06; SFX.step(k); PB.leak.material.color.set(c).multiplyScalar(1.5);
  { const g = PU.can[PU.can.length - 1].g, s = PB.chart.scale.x, at = new T.Vector3(PB.chart.position.x + g.position.x * s, PB.chart.position.y + (g.position.y + 1) * s, PB.chart.position.z + .3); PB.fx.sparks(at, c, 3 + k, .35 + k * .04); if (k >= 3) PB.fx.ring(at, c, .5 + k * .12); if (PU.lv) PB.fx.charge(CASEP, c, .3, 4 + k, 2.2) }
  if (k < PU.T || PU.lv < 2) { if (k < PU.T) pullWord(TIERS[k].n, c) } else pullWord('?', c);
}
/* ---- lights out (Mythic and rarer): every rarity has its own scene ----
   beats: moments in seconds, end: when the ground starts to shake, on(i): what a beat does, tick: every frame, x runs 0..1 */
const CASEP = new T.Vector3(0, .8, .3), HOLEP = new T.Vector3(0, 1.75, -.2), CLOCKP = new T.Vector3(0, 1.75, -1.2); // case, black hole, clock
const tall = H => (q, x) => { q.h = H / Math.max(.01, q.s0 + (q.s1 - q.s0) * q.e(x)) }; // a light of fixed height whose width changes
const actLeft = () => PU.A.end + 1.15 - PU.t; // seconds until the end of the dark
const ACT = {
  6: { beats: [.5, 1.05, 1.5, 1.85], end: 2.3, dec: 1.9, on: i => { SFX.heart(i); PB.fx.ring(CASEP, '#FF1F45', 1.8 + i * .7); PB.fx.sparks(CASEP, '#FF3B55', 6 + i * 5, .5 + i * .16); PB.fx.charge(CASEP, '#FF1F45', .42, 12 + i * 5, 3.4); if (i > 1) for (let j = 0; j < i; j++) { const a = rnd(0, 6.28); PB.fx.bolt(CASEP, new T.Vector3(Math.cos(a) * 3.4, 1 + Math.sin(a) * 2.6, 0), '#FF4F6E', .7) } } },
  7: { beats: [.45, .95, 1.45, 2, 2.3, 2.6], end: 3, dec: .75, key: 1, vis: .9, on: i => { // spotlights on a vault, then its bolts shoot back
    if (i < 3) { SFX.clunk(i); const x = [-3.6, 3.6, 0][i]; PB.fx.add({ k: FK.gate, p: fxU.set(x * .62, 3.4, -.8), r: [-.52, .52, 0][i], c: '#FFD98A', s0: 1.15, l: actLeft(), a: .5, h: 4.2, fi: .02, fo: .96, e: 'l' }) } else { SFX.lock(i - 3); const at = [new T.Vector3(-1.25, 1.2, .6), new T.Vector3(1.25, 1.2, .6), new T.Vector3(0, 2.05, .6)][i - 3]; PB.fx.hit(at, '#FFB800', .55, { smoke: 0 }) } } },
  8: { beats: [.5, 1.1, 1.7], end: 2.5, dec: 1.2, on: i => { // a line of light splits the dark, wider with every chord
    SFX.choir(i); if (i === 0) PB.fx.add({ k: FK.gate, p: fxU.set(0, 2.4, -.6), c: '#FFE9A8', s0: .12, s1: 3.4, l: actLeft(), fn: tall(6.5), fi: .04, fo: .97, e: 'i', b: 1.2 }); PB.fx.ring(CASEP, '#FFE9A8', 2.4 + i, { l: .8 }); PB.fx.rise(CASEP, '#FFD24A', 14 + i * 8, 2.2, { v: new T.Vector3(0, 2.4, 0) }) },
    tick: (dt, x) => { if (Math.random() < dt * (14 + x * 40)) PB.fx.add({ k: FK.glow, p: fxU.set(rnd(-4.5, 4.5), rnd(3.5, 5.5), rnd(-1.5, 1.5)), v: fxV.set(rnd(-.3, .3), rnd(-1.6, -.7), 0), c: '#FFF1C0', s0: rnd(.05, .12), l: rnd(1.2, 2), fi: .2, b: 1.5 }) } },
  9: { beats: [.4, 1, 1.6, 2.15], end: 2.6, dec: 1.4, on: i => { // a black hole eats the case and the stars
    SFX.gong(i); if (i === 0) PB.fx.add({ k: FK.hole, p: HOLEP, c: '#8A6BFF', c1: '#FFB36B', s0: .2, s1: 2.5, l: actLeft(), add: 0, fi: .05, fo: .985, e: 'o', b: 1.3 }); PB.fx.ring(HOLEP, '#B7A6FF', 1, { s0: 4.6, s1: .4, l: .6, e: 'i' }) },
    tick: (dt, x) => { for (let i = 0; i < (RM ? 1 : 3); i++) { const a = rnd(0, 6.28), d = rnd(3, 6.5); PB.fx.add({ k: i ? FK.streak : FK.glow, o: i ? 1 : 0, p: fxU.set(Math.cos(a) * d, HOLEP.y + Math.sin(a) * d * .75, rnd(-1, 1)), to: HOLEP.clone(), sw: 2.6, c: ['#FFFFFF', '#B7A6FF', '#FFC58A'][i], s0: i ? .035 : .1, s1: .02, h: 9, l: rnd(.7, 1.2), fi: .3, fo: .95, b: 1.4, e: 'l' }) } PU.suck = clamp((x - .35) / .6, 0, 1) } },
  10: { beats: [.35, .8, 1.2, 1.55, 1.85, 2.1, 2.3, 2.75], end: 3.05, dec: 1.6, on: i => { // a clock runs back, faster and faster, and stops
    if (i < 7) SFX.tick(i); else { SFX.toll(); PB.fx.ring(CLOCKP, '#DCE8F5', 4.6, { l: .9 }); PU.kick = .6 }
    if (i === 0) { for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, big = j % 3 === 0; PB.fx.add({ k: FK.cube, p: fxU.set(CLOCKP.x + Math.sin(a) * 2.45, CLOCKP.y + Math.cos(a) * 2.45, CLOCKP.z), r: -a, c: big ? '#FFFFFF' : '#9FB4D0', s0: .001, s1: big ? .075 : .045, h: big ? 3.6 : 3, l: actLeft() - j * .04, d: j * .04, add: 0, b: 1.3, fo: .97, e: 'o' }) }
      [[1.35, .075, 1, '#CFE4FF'], [2.05, .05, 12, '#FFFFFF']].forEach(([L, w, n, c]) => { const T0 = 2.4, h = w; PB.fx.add({ k: FK.cube, p: CLOCKP, c, s0: h, l: actLeft(), h: L / 2 / h, add: 0, b: 1.4, fi: .05, fo: .97, e: 'l', fn: q => { const y = Math.min(1, q.t / T0), a = n * .62 * 6.283 * (1 - y * y); q.r = -a; q.p.set(CLOCKP.x + Math.sin(a) * L / 2, CLOCKP.y + Math.cos(a) * L / 2, CLOCKP.z + .05) } }) }); PB.fx.add({ k: FK.ring, p: CLOCKP, c: '#9FB4D0', s0: 2.85, s1: 2.85, l: actLeft(), a: .5, fo: .97, fn: q => { q.sd = .5 } }) } } },
  11: { beats: [.4, .95, 1.5, 2.05], end: 2.6, dec: 1.5, on: i => { // somebody unknown buys the whole city: towers shoot up behind the case
    SFX.glitch(); SFX.clunk(i); app.classList.add('glitch'); setTimeout(() => { if (PU.ph === 'dark') app.classList.remove('glitch') }, 160); pullWord(['UNKNOWN BUYER', 'BUYING THE BLOCK', 'BUYING THE CITY', '100% SOLD'][i], i % 2 ? '#22D3FF' : '#FF6BE6');
    for (let j = 0; j < 5; j++) { const k = i * 5 + j, x = ((k * 7) % 20 - 9.5) * .62, H = rnd(1.4, 3.6) + i * .35, w = rnd(.2, .3); PB.fx.add({ k: FK.bar, p: fxU.set(x, -.3, -3 - (k % 3) * .5), c: k % 2 ? '#FF2BD6' : '#22D3FF', s0: w, l: 14, d: j * .05, add: 0, b: .9, fo: .98, fn: q => { const g = easeOutBack(Math.min(1, q.t / .45)) * H; q.h = g / 2 / w; q.p.y = -.4 + g / 2 } }) } } }
};
/* ---- impact frames, the dark shape and the light after it ---- */
const DCOL = ['#FF1F45', '#FFB800', '#FFE9A8', '#6A3DFF', '#CFE4FF', '#FF2BD6'].map(c => new T.Color(c)); // Mythic to ???
const buzz = n => { try { if (!RM && navigator.vibrate) navigator.vibrate(n) } catch (e) { } };
function pullDark() {
  const A = PU.sgd ? BLACK : ACT[PU.T]; Object.assign(PU, { ph: 'dark', t: 0, bn: 0, hit: 0, ris: 0, cut: false, A, end: RM ? A.beats[0] + .5 : A.end }); PU.col = PU.T; $('#pword').textContent = ''; darkLast = clock; PU.kick = .3; PU.fl = 0; PB.fx.clear(); if (PU.sgd) SFX.fail(); else SFX.dark(); buzz(60);
  if (PU.T === 7 && !PU.sgd) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.visible = true; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } // a vault stands there when the light comes back
}
function darkBeat() { const i = PU.bn++; PU.hit = Math.min(1.25, .8 + i * .1); PU.jolt = 1; PU.kick = .25 + i * .08; PU.sq = .5; PU.A.on(i); buzz(35 + i * 12) }
function pullDarkEnd() { while (PU.k < PU.T) { const k = ++PU.k; pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c) } PU.can.forEach(c => { c.t = 9 }); if (PU.T === 7 && !PU.vault && !PU.sgd) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } PU.box.visible = true; PU.box.rotation.z = 0; PU.box.position.y = 0; PU.col = PU.T; PB.leak.material.color.set(PWC[PU.T]).multiplyScalar(1.5); PU.dk = 0; PU.hit = 0; PB.shards.visible = false; PU.suck = 0; app.classList.remove('glitch'); if (PU.T === 9 || PU.sgd) PU.nobox = true }
function pullConfetti(L) {
  const cols = [PWC[PU.T], '#FFFFFF', '#FFD24A', PWC[PU.T], '#7EE33E'], c = new T.Color(); [[PB.conf, [24, 60, 110][L], 1], [PB.coin, [6, 14, 26][L], 0]].forEach(([im, n, cf]) => { im.visible = !RM; im.count = n; im.P.forEach((q, i) => { if (i >= n) return; const a = Math.random() * 6.28, s = rnd(1.5, 5); q.p.set(0, 1.1, -.5); q.v.set((Math.cos(a) < 0 ? -1 : 1) * rnd(1.3, 5.2), rnd(4, 9.5), -Math.abs(Math.sin(a)) * s * .5 - .2); q.r.set(rnd(0, 6), rnd(0, 6), 0); q.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-4, 4)); q.s = rnd(.8, 1.4); if (cf) im.setColorAt(i, c.set(cols[i % 5])) }); if (im.instanceColor) im.instanceColor.needsUpdate = true })
}
const pM = new T.Matrix4(), pQ = new T.Quaternion(), pS = new T.Vector3();
function pullParts(im, dt, cf) { if (!im.visible) return; for (let i = 0; i < im.count; i++) { const q = im.P[i]; q.v.y -= (cf ? 7 : 16) * dt; if (cf) { q.v.x *= 1 - dt * 1.3; q.v.z *= 1 - dt * 1.3; if (q.v.y < -1.7) q.v.y = -1.7 } q.p.addScaledVector(q.v, dt); if (!cf && q.p.y < .06 && Math.hypot(q.p.x, q.p.z) < 2.5 && q.v.y < 0) { q.v.y *= -.45; q.p.y = .06; q.v.x *= .6; q.v.z *= .6 } q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; pM.compose(q.p, pQ.setFromEuler(q.r), pS.setScalar(q.s)); im.setMatrixAt(i, pM) } im.instanceMatrix.needsUpdate = true }
function silhouette(av, on) { if (on && PU.mats) return; if (av.face) av.face.visible = !on; if (on) { PU.mats = []; av.g.traverse(o => { if (o.isMesh) { PU.mats.push([o, o.material]); o.material = PB.sil } }) } else if (PU.mats) { PU.mats.forEach(([o, m]) => { o.material = m }); PU.mats = null } }
const EMT = t => RM ? .9 : t >= 10 ? 4 : t >= 8 ? 3.6 : 3.2; // seconds the worker needs to come out of the dark
function pullEmerge() { // the screen stays black. Slowly an outline, then a figure, then a face, and letter by letter the rarity
  const { T: t, av } = PU, c = PWC[t], n = TIERS[t].n; Object.assign(PU, { ph: 'sil', t: 0, boom: false, em: 0, fl: 0, kick: 0, dk: 1, hit: 0, cd: 9 * (RC.aspect < 1 ? 1 + (1 - RC.aspect) * .75 : 1), up: -.35, cy: 1.35 }); if (t !== 11) PB.fx.clear(); av.g.visible = true; av.g.position.set(0, 0, .1); av.g.scale.setScalar(1); stopAct(av); playAct(av, 'power', { full: true, loop: 9, fade: .01 });
  const w = $('#pword'); w.style.color = c; w.classList.remove('pop', 'fin'); w.classList.add('slow'); const d = EMT(t) * .72 / Math.max(3, n.length); w.innerHTML = [...n].map((x, i) => `<i style="animation-delay:${(.35 + i * d).toFixed(2)}s">${x}</i>`).join(''); SFX.emerge(EMT(t)); buzz([20, 300, 20, 300, 30, 250, 40]); if (t === 9) { PB.stars.visible = PB.moon.visible = true; PB.moon.position.set(9, -7, -16) }
}
function pullBoom() { PU.boom = true; const w = $('#pword'); w.classList.remove('slow'); w.textContent = ''; SFX.boom(); SFX.burst(PU.T); buzz(260); if (PU.T !== 11) PB.fx.clear(); if (RM) { pullLit(); return } PU.imp = .14; silhouette(PU.av, true) }
function pullOpen() { // the case bursts open
  if (PU.sgd) { sigStart(); return }
  if (PU.wow) { pullEmerge(); return }
  const { T: t, lv, av } = PU, c = PWC[t]; PU.t = 0; PU.fl = RM ? .15 : [.2, .3, .45][lv]; PU.ringT = 0; PB.ring.visible = true; PU.kick = [.22, .42, .7][lv]; av.g.visible = true; SFX.burst(t); PB.fx.hit(CASEP, c, [.6, .95, 1.35][lv], { ground: 0, sc: 0x6D7488 });
  if (lv === 2) { PU.ph = 'sil'; silhouette(av, true); pullWord('?', c) } else pullLit()
}
function pullLit() { // light on: here is your new worker
  const { T: t, lv, av, r, u } = PU, m = r.best.m, TT = TIERS[t]; silhouette(av, false); PU.ph = 'hero'; PU.t = 0; PU.land = false; PU.y0 = av.g.position.y; PU.imp = 0; PU.boom = false; if (PU.sg) { PU.sg.i = 0; PB.cone.material.opacity = 0 } if (lv === 2) { $('#pword').classList.remove('slow'); PU.fl = RM ? .15 : .4; PU.kick = PU.wow ? 1 : .5; PU.ringT = 0; PU.stop = RM ? 0 : .09; SFX.fan(); if (t !== 11) app.classList.remove('glitch'); PB.fx.hit(new T.Vector3(0, 1.1, -.4), PWC[t], PU.wow ? 1.7 : 1.1, { smoke: 0 }); if (PU.wow) { const at = new T.Vector3(0, 1.1, -.6); PB.fx.ring(at, '#FFFFFF', 5.5, { d: .06, l: .6 }); PB.fx.ring(new T.Vector3(0, .05, 0), PWC[t], 7, { o: 2, l: .8 }); if (t === 9 && !PU.sg) ['#B7A6FF', '#FFB36B', '#FFFFFF'].forEach((c, i) => PB.fx.ring(at, c, 6 + i, { d: .06 * i, l: .8 })) } if (t === 8 && !PU.sg) PB.beams.visible = true; if (t === 11) { app.classList.add('glitch'); SFX.glitch() } } SFX.pling(t); pullConfetti(lv);
  pullWord(TT.n, PWC[t], true); const odds = u.season === 99 ? 'Fusion' : t >= 3 ? '1 in ' + fmt(DEN[t]) : '';
  $('#pinfo').innerHTML = `<strong>${esc(u.name)}</strong><span class="ln"><b>+$${fmt(u.inc * MUT[m].m)}/s</b>${m ? `<i class="mu m${m}">${MUT[m].n} ×${MUT[m].m}</i>` : ''}${r.best.isNew ? '<i class="nw">NEW</i>' : ''}${r.best.sold ? '<i class="mu">Sold +$' + fmt(r.best.sold) + '</i>' : ''}${odds ? `<em>${odds}</em>` : ''}</span>`; $('#pull').classList.add('lit');
  if (t === 10 && !(PU.sgd && PU.sgd.frz === 0)) { app.classList.add('timestop'); PU.frz = .9 }
  // more workers from the same deal line up on both sides
  PU.pre.forEach((a, i) => { if (i >= PU.more.length) dropAvatar(a) }); PU.more.forEach((e, i) => { const a = PU.pre[i] || workerAvatar(e.k), row = i < 4 ? 0 : 1, j = row ? i - 4 : i, sd = j % 2 ? 1 : -1, n = j >> 1, wide = RC.aspect > 1.1; a.g.position.set(sd * (wide ? 2.5 + n * 1.75 + row * .8 : 1.25 + n * 1.1), row ? .7 : -.28, row ? -2.6 : -1.1); a.g.rotation.y = -sd * .22; a.g.scale.setScalar(.001); RS.add(a.g); const c = new T.Color(TIERS[e.u.t].c), d = new T.Mesh(geoCyl(.62, .66, .1, 24), new T.MeshBasicMaterial({ color: c.multiplyScalar(1.1), toneMapped: false })); d.position.copy(a.g.position); d.position.y -= .06; RS.add(d); const tg = tagSprite(e.sold ? 'Sold +$' + fmt(e.sold) : e.u.name + (e.m ? ' · ' + MUT[e.m].n : ''), TIERS[e.u.t].c, 2.1); tg.position.set(a.g.position.x, a.g.position.y + (wide ? 2.35 : 2.1), a.g.position.z); tg.visible = false; RS.add(tg); PU.others.push({ a, d, tg, t: -.1 - i * .07 }) }); PU.pre = []; PU.more = [];
}
function pullEnd(quick) {
  const { r, u, av, T: t } = PU; if (!PU.on) return; crumb(''); sigFree(); PB.fx.clear(); PU.nobox = false; PU.pre.forEach(a => dropAvatar(a)); PU.pre = []; PU.dk = PU.hit = 0; PB.hemi.intensity = 1.9; PB.key.intensity = 2.6; PB.rim.intensity = 3; PB.shards.visible = PB.veil.visible = false; PB.chart.visible = true; silhouette(av, false); PU.on = false; PU.ph = ''; app.classList.remove('pullbig', 'timestop', 'glitch'); $('#pull').classList.remove('lit'); $('#pull').hidden = true; clearTimeout(PU.hud); PU.hud = setTimeout(() => { if (!PU.on) app.classList.remove('pulling') }, quick ? 450 : 60);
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
  if (PU.ph === 'sig') { if (PU.t > .4) sigEnd(); return false }
  if (PU.ph === 'sil') { if (PU.t > .15 && !PU.boom) PU.wow ? pullBoom() : pullLit(); return false } if (PU.ph === 'dark') { if (PU.t < .7) return false; pullDarkEnd(); pullOpen(); return false }
  if (PU.wow) { while (PU.k < 5) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; PU.box.rotation.z = 0; pullDark(); return false } while (PU.k < PU.T) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; pullOpen(); if (PU.ph === 'sil') pullLit(); return false
}
// what floats around the new worker while the name is shown: quiet, and different for every rarity
function pullAmb(dt, t, lv) {
  if (lv === 0 || dt <= 0 || PU.t < .3 || PU.sg) return; PU.amb -= dt; if (PU.amb > 0) return; const f = PB.fx, c = PWC[t], a = rnd(0, 6.28), at = fxU.set(Math.cos(a) * rnd(1, 2.2), rnd(0, .4), Math.sin(a) * rnd(.4, 1.6)); PU.amb = RM ? .3 : [.2, .2, .2, .2, .12, .08, .06, .07, .05, .05, .09, .05][t];
  if (t === 6 && Math.random() < .12) { const x = rnd(-2.6, 2.6); f.bolt(new T.Vector3(x, 4.6, -1.5), new T.Vector3(x + rnd(-.8, .8), 0, -1.2), '#FF5B78', .6); f.sparks(new T.Vector3(x, .1, -1.2), '#FF5B78', 6, .4); return }
  if (t === 8) { f.add({ k: FK.glow, p: fxU.set(rnd(-4, 4), rnd(3.5, 5), rnd(-2, 1)), v: fxV.set(rnd(-.4, .4), rnd(-1.5, -.7), 0), c: '#FFF1C0', s0: rnd(.05, .13), l: 2, fi: .2, b: 1.5 }); return }
  if (t === 9) { f.add({ k: FK.glow, p: at, c: a > 3 ? '#B7A6FF' : '#FFC58A', s0: rnd(.06, .13), s1: .03, l: 1.6, fi: .2, b: 1.6, sw: 0, fn: (q, x) => { const b = a + x * 5; q.p.set(Math.cos(b) * 1.7, .4 + x * 2.2, .4 + Math.sin(b) * 1.1) } }); return }
  if (t === 10) { const j = Math.floor(rnd(0, 12)) * Math.PI / 6; f.add({ k: FK.cube, p: fxV.set(CLOCKP.x + Math.sin(j) * 2.5, CLOCKP.y + Math.cos(j) * 2.5, CLOCKP.z), r: -j, c: '#DCE8F5', s0: .06, h: 3.4, l: .9, fi: .3, add: 0, b: 1.3 }); return }
  if (t === 11) { f.add({ k: FK.cube, p: at, v: fxV.set(0, rnd(1, 2.6), 0), c: a > 3 ? '#FF2BD6' : '#22D3FF', s0: rnd(.05, .12), s1: .02, l: 1.4, r: a, vr: 2, add: 0, b: 1.4 }); return }
  f.add({ k: t >= 6 ? FK.streak : FK.glow, o: t >= 6 ? 1 : 0, p: at, v: fxV.set(rnd(-.2, .2), rnd(1.4, 3.2), 0), c, s0: t >= 6 ? .03 : rnd(.06, .13), s1: .02, h: 10, l: rnd(.7, 1.2), fi: .2, b: 1.5 })
}
// a deal with the Mythical clover: the case comes down in red lightning and does not calm down until the dark
const REDC = ['#4A0614', '#14020A', '#FF2338'].map(c => new T.Color(c)); let redT = 0;
const redOn = () => PU.clv === 'm' && (PU.ph === 'drop' || PU.ph === 'climb');
function redBolt(w) { const x = rnd(-.7, .7); PB.fx.bolt(new T.Vector3(x + rnd(-2.4, 2.4), 5.4, rnd(-1.6, -.4)), new T.Vector3(x, rnd(.5, 1.1), .2), Math.random() < .3 ? '#FFD0D4' : '#FF2338', w) }
function redTick(dt, landed) {
  if (landed) { const c = new T.Vector3(0, .12, .1); PB.fx.ring(c, '#FF2338', 4.2, { o: 2 }); PB.fx.sparks(new T.Vector3(0, .6, .3), '#FF5B4D', RM ? 6 : 26, 1.1); if (!RM) for (let i = 0; i < 3; i++) redBolt(.9); PU.kick = .3; PU.fl = Math.max(PU.fl, RM ? 0 : .35); SFX.zap(); buzz([30, 20, 60]); redT = .22 }
  if (!PU.done) return; redT -= dt; if (redT > 0) return; redT = RM ? .7 : rnd(.12, .3); if (!RM) { redBolt(rnd(.4, .75)); PU.jolt = Math.max(PU.jolt, .35); if (Math.random() < .45) SFX.zap() } PB.fx.rise(new T.Vector3(0, .1, .2), '#FF4A3D', 3, 1.5)
}
const emgR = () => PU.ph === 'sil' && PU.wow;
function updPull(dt0) {
  if (!PU.on) return; let dt = dt0; if (PU.imp > 0) PU.imp = Math.max(0, PU.imp - dt0); if (PU.stop > 0) { PU.stop -= dt0; dt = 0 } if (PU.frz > 0 && PU.ph === 'hero' && PU.t > .35) { PU.frz -= dt0; dt = 0 } dt *= PU.ph === 'hero' || PU.ph === 'sil' || PU.ph === 'sig' ? 1 : PU.ph === 'dark' ? 1.2 : PU.sp; PU.t += dt; PU.tt += dt; PU.age += dt0; if (PU.age > 30) { oops('reveal', new Error('stuck in ' + PU.ph + ' tier ' + PU.T)); return } if (PU.pre.length < PU.more.length && PU.ph !== 'drop' && ++PU.pn % 4 === 0) PU.pre.push(workerAvatar(PU.more[PU.pre.length].k)); // the others of a multi deal: one at a time
  const { av, T: t, lv, box } = PU, big = lv === 2; if (PU.ph !== PU.ph0) { PU.ph0 = PU.ph; crumb('reveal ' + PU.ph + ' T' + t) }
  if (PU.ph === 'drop') { // falls in, squashes, rattles
    const d = .3, p = Math.min(1, PU.t / d); box.position.y = 6.5 * (1 - p * p); if (p >= 1 && !PU.done) { PU.done = true; SFX.drop(); PU.kick = .16; PU.sq = 1; PU.ringT = .35; if (PU.clv === 'm') redTick(0, true) } const w = big ? .55 : .1; if (p >= 1) { const q = PU.t - d; box.rotation.z = Math.sin(q * 55) * .05 * (big ? 1 : .5); if (big && PU.t - dt < d + .15 && PU.t >= d + .15) SFX.rattle() } if (PU.t > d + w) { PU.ph = 'climb'; PU.t = 0; PU.st = 0; box.rotation.z = 0; pullStepUp() }
  } else if (PU.ph === 'climb') { const need = PSTEP(PU.k); PU.st += dt; const wait = PU.k >= t; if (wait && big) { box.rotation.z = Math.sin(PU.tt * 60) * .035 * (PU.st / need); box.position.y = Math.abs(Math.sin(PU.tt * 26)) * .05; if (PU.st < .02 + dt) SFX.riser() } if (PU.st > need) { PU.st = 0; box.rotation.z = 0; if (PU.wow && PU.k === 5) pullDark(); else if (PU.k < t) pullStepUp(); else pullOpen() }
  } else if (PU.ph === 'dark') { const A = PU.A, q = (PU.t - PU.end) / (RM ? .3 : .75);
    if (q < 0) { if (PU.bn < A.beats.length && PU.t >= A.beats[PU.bn]) darkBeat(); if (A.tick) A.tick(dt, PU.t / A.end) }
    else if (q < 1) { if (!PU.ris) { PU.ris = 1; SFX.quake(); buzz([40, 30, 60, 20, 90, 20, 200]); PB.fx.charge(t === 9 ? HOLEP : CASEP, PWC[t], .7, RM ? 10 : 46, 4.6) } if (A.tick) A.tick(dt, 1); PU.kick = .35 + q * .5; PU.hit = .55 + q * .7; PU.jolt = Math.max(PU.jolt, q * .8); box.rotation.z = Math.sin(PU.tt * 70) * .06 * (.4 + q); box.position.y = Math.abs(Math.sin(PU.tt * 31)) * .16 * q; box.position.x = Math.sin(PU.tt * 53) * .06 * q }
    else if (!PU.cut) { PU.cut = true; PU.hit = 0; PU.kick = 0; PU.jolt = 0; box.visible = false; box.position.x = 0; PB.fx.m.visible = false; $('#pword').textContent = '' } // one breath of nothing
    else if (PU.t - PU.end > (RM ? .3 : .75) + .3 && (pullRdy || PU.t - PU.end > 5)) { pullDarkEnd(); pullOpen() }
  } else if (PU.ph === 'sig') sigTick(dt); else if (PU.ph === 'sil' && PU.wow) { // out of the dark: light creeps over the outline first, then over the whole worker; mist and embers in the colour of the rarity
    const x = PU.em = Math.min(1, PU.t / EMT(t)); if (PU.boom) { if (PU.imp <= 0) pullLit() } else {
      if (Math.random() < dt * 9) { const a = rnd(0, 6.28); PB.fx.add({ k: FK.smoke, p: fxU.set(Math.cos(a) * rnd(.6, 2.6), rnd(-.1, .15), Math.sin(a) * 1.4), v: fxV.set(rnd(-.25, .25), rnd(.05, .2), 0), c: PWC[t], s0: .7, s1: rnd(1.3, 1.9), l: 2.2, a: .13 + x * .1, add: 1, fi: .35, fo: .5, r: a, vr: rnd(-.2, .2), e: 'l' }) }
      if (Math.random() < dt * (6 + x * 34)) { const a = rnd(0, 6.28); PB.fx.add({ k: x > .6 && a > 4 ? FK.streak : FK.glow, o: x > .6 && a > 4 ? 1 : 0, p: fxU.set(Math.cos(a) * rnd(.9, 2.6), rnd(-.1, .3), Math.sin(a) * 1.3), v: fxV.set(rnd(-.15, .15), rnd(.5, 1.2) + x * 2.4, 0), c: PWC[t], s0: rnd(.04, .1), s1: .02, h: 9, l: rnd(1, 1.8), fi: .2, b: 1.5 }) }
      if (x > .55) PU.kick = Math.max(PU.kick, (x - .55) * .75); PU.hit = .04 + x * x * .62; av.g.rotation.y = -.5 + x * .5; if (x >= 1) pullBoom()
    } animAvatar(av, Math.max(dt, .0001), 'idle', 0, 0)
  } else if (PU.ph === 'sil') { const p = Math.min(1, PU.t / 1.15), e = 1 - Math.pow(1 - p, 3); av.g.position.set(0, .25 + e * .75, .1); av.g.scale.setScalar(.35 + .65 * Math.min(1, e * 1.3)); av.g.rotation.y = (1 - e) * -7.2; animAvatar(av, dt, 'air', 0, 2); if (p >= 1 && (pullRdy || PU.t > 4)) pullLit() }
  else if (PU.ph === 'hero') {
    const d = big ? .3 : .42, p = Math.min(1, PU.t / d), y0 = big ? PU.y0 : .45; av.g.position.set(0, lerp(y0, 0, p * p) + Math.sin(p * Math.PI) * (big ? .2 : .75), lerp(.1, .55, p)); av.g.scale.setScalar(big ? 1 : lerp(.4, 1, easeOutBack(Math.min(1, p * 1.2)))); if (!big) av.g.rotation.y = (1 - p) * -6.28; else av.g.rotation.y = 0;
    if (p >= 1 && !PU.land) { PU.land = true; PU.kick = big ? .3 : .08; av.squash = .24; PU.ringT = big ? 0 : .3; av.mood = 'happy'; av.moodT = 9; SFX.land(); PB.fx.smoke(new T.Vector3(0, .1, .5), 0xB9C4D8, big ? 9 : 5, big ? .9 : .6, { a: .4 }); if (lv) PB.fx.ring(new T.Vector3(0, .06, .5), PWC[t], 1.8 + lv * .7, { o: 2 }); if (PU.sg) { const q = PU.sg.D.pose || ['raise']; playAct(av, q[0], Object.assign({ full: true, sp: 1, fade: .1 }, q[1])) } else playAct(av, t >= 6 ? 'raise' : t >= 3 ? 'cheer' : 'wave', { full: t >= 3, sp: 1.15, from: t >= 3 ? 0 : .25, loop: big ? 9 : 0 }) }
    animAvatar(av, Math.max(dt, .0001), PU.land ? 'idle' : 'air', 0, p < .5 ? 5 : -8);
    pullAmb(dt, t, lv); if (PU.sg) sigHero(dt); const hold = (big ? (PU.sg ? 5 : t >= 7 ? 4 : 3) : lv === 1 ? 1.35 : PU.r.best.isNew ? 1.25 : .8) + PU.others.length * .1; if (PU.t > hold / (big ? 1 : PU.sp)) { PU.ph = 'out'; PU.t = 0; stopAct(av); SFX.jump() }
  } else if (PU.ph === 'out') { const p = Math.min(1, PU.t / .3); av.g.position.y = p * p * 7; av.g.scale.set(1 - p * .15, 1 + p * .3, 1 - p * .15); animAvatar(av, dt, 'air', 0, 6); if (p >= 1) { pullEnd(false); return } }
  // the stage itself
  if (redOn()) redTick(dt, false);
  const lit = PU.ph === 'hero' || PU.ph === 'out', sig = PU.ph === 'sig', sil = PU.ph === 'sil' || sig, SGk = sig || lit || PU.boom ? PU.sg : null, SC = sig ? SGk : null, C = SC ? SC.bg : redOn() ? REDC : PCOL[PU.col], f = 1 - Math.exp(-dt0 * 9); if (SC) { const q = SC.D.dim === undefined ? .4 : SC.D.dim; [[PV.a, 0, q], [PV.b, 1, q], [PV.r, 2, Math.min(1, q + .25)]].forEach(([v, i, m]) => { v.r = lerp(v.r, C[i].r * m, f); v.g = lerp(v.g, C[i].g * m, f); v.b = lerp(v.b, C[i].b * m, f) }) } else if (t === 11 && (lit || sil)) { PV.a.setHSL((clock * .5) % 1, .9, .2); PV.r.setHSL((clock * .5 + .4) % 1, 1, .48) } else { PV.a.lerp(C[0], f); PV.r.lerp(C[2], f) } if (!SC) PV.b.lerp(C[1], f); if (PU.ph === 'dark') { if (PU.sgd) PV.r.set('#DCE8FF'); else PV.r.copy(DCOL[Math.max(0, PU.col - 6)]) }
  const al = PU.ph === 'out' ? 1 - PU.t / .3 : Math.min(1, PU.tt / .18); PU.alpha = al * (big ? 1 : .86); PU.solid = big && al >= 1; PU.fl = Math.max(0, PU.fl - dt0 * 3.2); PU.rays = lerp(PU.rays, lit ? 1 : emgR() ? .3 : sig ? .45 : sil ? 1.5 : .15 + (PU.k / 11) * .7, f); PU.jolt = Math.max(0, PU.jolt - dt0 * 5); PU.sq = Math.max(0, (PU.sq || 0) - dt0 * 5);
  const U = PB.bg.uniforms; U.a.value.copy(PV.a); U.b.value.copy(PV.b); U.ray.value.copy(PV.r); U.t.value += dt * (sil && !sig ? 3 : 1); U.al.value = PU.alpha; U.rays.value = PU.rays; U.asp.value = RC.aspect; U.fl.value = PU.fl; const dark = PU.ph === 'dark', emg = sil && PU.wow && !sig, ex = emg ? PU.em : 0; PU.dk = dark || emg ? Math.min(1, PU.dk + dt0 * 14) : Math.max(0, PU.dk - dt0 * 9); if (dark && PU.sgd && PU.t < .55) PU.dk = failAt(PU.t); const lx = 1 - PU.dk * .985; const A = dark ? PU.A : null, im = PU.imp > .07 ? 1 : PU.imp > 0 ? 2 : 0; U.imp.value = im; U.ln.value = PU.wow && PU.ph === 'hero' ? Math.max(0, 1 - PU.t * 1.1) : 0; if (im) PB.sil.color.setScalar(im === 1 ? 3 : .004); else PB.sil.color.set(0x060914); if (dark && !PU.ris) PU.hit = Math.max(.1 * Math.min(1, PU.bn), PU.hit - dt0 * A.dec); U.dk.value = PU.dk; U.hit.value = PU.hit; PB.hemi.intensity = 1.9 * lx; PB.key.intensity = 2.6 * lx + (A && A.key ? PU.hit * 2.2 : 0); PB.rim.intensity = 3 * lx + (dark ? PU.hit * 5 : 0); if (emg) { PB.hemi.intensity = .03 + ex * ex * .5; PB.key.intensity = Math.pow(ex, 3) * 1.6; PB.rim.intensity = 16 * Math.min(1, ex * 2.4) * (1 - ex * .55) } if (sig) { const q = SGk.D.li === undefined ? .55 : SGk.D.li; PB.hemi.intensity = 1.9 * q; PB.key.intensity = 2.6 * q; PB.rim.intensity = 5 } PB.rim.color.copy(PV.r); PB.rm.color.copy(PV.r).multiplyScalar((.9 + PU.jolt * .9) * lx + (dark ? PU.hit * .3 : 0) + ex * .22); if (dark) { PB.leak.material.color.copy(PV.r).multiplyScalar(PU.bn ? .1 + PU.hit * 1.7 : 0); PB.sm.color.copy(PV.r).multiplyScalar(Math.min(1.3, PU.hit * 1.1)); PB.shards.children.forEach((m, i) => { m.scale.set(m.userData.w * (.5 + PU.hit), .55 + PU.hit * .5, 1); m.rotation.z += dt0 * (i % 2 ? .12 : -.12) * (PU.ris ? 3 : 1) }) }
  // case: opens a little more with every candle, then bursts
  const op = lit || sil ? 1 : (PU.k / 11) * .16 + PU.jolt * (dark ? .16 : .09); PU.open = lit || sil ? lerp(PU.open, 1, 1 - Math.exp(-dt0 * 16)) : op; PB.lid.rotation.x = -PU.open * 2.1; if (PU.vault) { PB.wheel.rotation.z += dt * (sil || lit ? 0 : 2 + PU.k); PB.door.rotation.y = lit || sil ? -PU.open * 2 : -PU.jolt * .06 }
  const bs = 1 + PU.jolt * .07 - PU.sq * .0; { const k = 1 - PU.suck; box.scale.set((bs + PU.sq * .14) * k, (bs - PU.sq * .24) * k * (1 + PU.suck * .8), (bs + PU.sq * .14) * k); if (PU.suck) { box.position.y = lerp(0, HOLEP.y, PU.suck * PU.suck); box.rotation.z = PU.suck * 5 } } if (emg) box.position.z = -1.5; if (lit) { box.position.z = lerp(box.position.z, -1.5, f); box.position.y = lerp(box.position.y, 0, f) }
  PB.leak.scale.y = 1 + PU.jolt * 2; PB.cone.material.color.copy(PV.r); PB.cone.material.opacity = (sig ? 0 : lit ? .25 : sil ? .55 : .1 + PU.k * .035) * (PU.ph === 'drop' ? 0 : 1) * al * (1 - PU.dk); PB.cone.position.z = box.position.z; PB.halo.material.color.copy(PV.r); PB.halo.material.opacity = (lit ? .5 : sig ? SGk.halo : sil ? .85 : .12) * al * (1 - PU.dk) + (dark ? Math.min(.95, PU.hit * .8) : 0) + ex * ex * .55; PB.shade.material.opacity = av.g.visible ? clamp(1 - av.g.position.y / 3, .15, .9) : PU.ph === 'drop' ? PU.t : .9;
  if (PU.ringT < 1) { PU.ringT += dt0 * 1.9; const q = Math.min(1, PU.ringT), e = 1 - Math.pow(1 - q, 2); PB.ring.visible = true; PB.ring.scale.setScalar(.6 + e * 4.2); PB.ring.material.color.copy(PV.r); PB.ring.material.opacity = 1 - q } else PB.ring.visible = false;
  // chart: stays centred while it grows; behind the worker it becomes the backdrop
  const n = Math.max(1, PU.k), fit = Math.min(1, 7 / (n * .86 + 1), 2.9 / (n * .46 + 1.5)), cs = lerp(PB.chart.scale.x, fit * (RC.aspect < 1 ? .62 : 1), f); PB.chart.scale.setScalar(cs); PB.chart.position.x = lerp(PB.chart.position.x, -(n - 1) * .43 * cs, f); PB.chart.position.y = lerp(PB.chart.position.y, lit || sil ? .1 : 1.35, f); PB.chart.position.z = lerp(PB.chart.position.z, lit || sil ? -4.6 : -1.9, f);
  if (sig) { PB.halo.position.set(av.g.position.x, av.g.position.y + 1.7, av.g.position.z - 1.4) } else PB.halo.position.set(0, 1.7, -1.6); PU.can.forEach(c => { c.t += dt * 6; c.g.scale.y = Math.max(.001, c.t < 1 ? easeOutBack(c.t) : 1); c.m.opacity = (lit ? (PU.others.length ? .18 : .5) : sil ? .3 : 1) * al * (1 - PU.dk) }); PB.stage.forEach(o => { o.visible = al > .5 && !im && !(sig && !SGk.stage) }); if (PU.sg) PU.sg.g.visible = !!SGk && al > .5 && !im; PU.box.visible = al > .5 && !(dark && PU.cut) && !im && !emg && !PU.nobox && PU.suck < .98; PB.chart.visible = !dark && !im && !emg && !SGk; PB.cone.visible = PB.halo.visible = !im; PB.shade.visible = !im && !sig; if (im) PB.ring.visible = false; PB.veil.visible = PU.dk > .01; PB.veil.material.uniforms.o.value = emg ? (im ? 0 : 1 - Math.pow(ex, .9) * .8) : PU.dk * (dark && PU.sgd ? 1 - Math.min(.12, PU.hit * .1) : dark ? 1 - Math.min(A.vis || .62, PU.hit * (A.vis ? .85 : .55)) : 1); if (PU.ph === 'out' && al < .6) PB.conf.visible = PB.coin.visible = false; if (PU.ph === 'out') $('#pbox').style.opacity = al; else if (PU.t < .1) $('#pbox').style.opacity = 1;
  PU.others.forEach(o => { o.t += dt; if (o.t > 0) { const p = Math.min(1, o.t / .3); o.a.g.scale.setScalar(Math.max(.001, easeOutBack(p) * .62) * (PU.ph === 'out' ? al : 1)); o.tg.visible = p >= 1 && PU.ph !== 'out'; if (!o.w) { o.w = 1; SFX.click(); o.a.mood = 'happy'; o.a.moodT = 4; playAct(o.a, 'wave', { from: .25 }) } } o.d.visible = o.t > 0 && al > .5; animAvatar(o.a, Math.max(dt, .0001), 'idle', 0, 0) });
  pullParts(PB.conf, dt, true); pullParts(PB.coin, dt, false); if (PB.moon.visible && !emgR()) { PB.moon.position.y = lerp(PB.moon.position.y, 5.5, dt * 1.4); PB.moon.rotation.y += dt * .2; PB.stars.rotation.z += dt * .02 } if (PB.beams.visible) PB.beams.children.forEach((b, i) => { b.material.opacity = (lit ? .5 : 1) * (.13 + Math.sin(clock * 2 + i) * .07) * al });
  PB.fx.update(PU.frz > 0 && dt === 0 ? 0 : im ? 0 : PU.stop > 0 ? dt0 * .25 : dt0); if (dark && PU.cut) PB.fx.m.visible = false; if (im) PB.fx.m.visible = false; glassTick(dt0);
  // camera: creeps in while the chart climbs; for the big ones close and low at the reveal, then it pulls back; drifts around the worker
  const port = RC.aspect < 1 ? 1 + (1 - RC.aspect) * .75 : 1, near = PU.wow && lit && PU.t < .95, wantD = (dark ? 9.6 - Math.min(1.6, PU.bn * .3) - PU.ris * .5 : sil ? (PU.wow ? 8.6 - PU.em * 2.2 : 10) : near ? 6 : lit ? (PU.others.length ? 11.6 : 9.5) : 10.6 - PU.k * .1) * port, wantY = near ? 1.45 : lit ? 1.3 : sil ? (PU.wow ? 1.35 : 1.75) : dark ? 1.5 : 1.3 + PU.k * .04, wantU = near ? -.55 : sil && PU.wow ? -.45 : lit ? .7 : 1.5;
  const kc = sig ? SGk.cam : lit && SGk && !near ? SGk.hcam : null, ke = kc && kc.k ? 1 - Math.exp(-dt0 * kc.k) : 0; PU.up = lerp(PU.up === undefined ? 1.5 : PU.up, kc ? kc.u : wantU, ke || 1 - Math.exp(-dt0 * 6)); PU.cd = lerp(PU.cd, kc ? kc.d * port : wantD, ke || 1 - Math.exp(-dt0 * (sil ? 3 : 6))); PU.cy = lerp(PU.cy, kc ? kc.y : wantY, ke || 1 - Math.exp(-dt0 * 5)); PU.cx = lerp(PU.cx || 0, kc ? kc.x || 0 : 0, ke || 1 - Math.exp(-dt0 * 6)); PU.ca = lerp(PU.ca || 0, sig ? kc.a : 0, ke || f);
  const a = sig ? PU.ca : (lit ? (near ? .22 - PU.t * .3 : Math.sin(PU.t * .55) * .16) : sil && PU.wow ? .3 - PU.em * .22 : big ? -.22 + PU.tt * .05 : -.12); RC.position.set(PU.cx + Math.sin(a) * PU.cd, Math.max(.25, PU.cy + PU.up), Math.cos(a) * PU.cd); RC.lookAt(PU.cx, PU.cy, 0);
  PU.kick = Math.max(0, PU.kick - dt0 * 1.3); if (!RM && PU.kick > 0 && !im) { const k = Math.min(1, PU.kick), q = k * k, n = (PU.sh += dt0 * 14); RC.position.x += vnoise(n, 1) * q * .4; RC.position.y += vnoise(n, 2) * q * .3; RC.rotateZ(vnoise(n, 3) * q * .1); RC.rotateX(vnoise(n, 4) * q * .02) }
}
