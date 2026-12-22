/* ================= ONE SCENE FOR EVERY TOP WORKER (Secret and rarer) =================
   What happens (src/62-pull.js runs it):
   1. the chart climbs to Legendary, then the lights fail. The dark is the same for Secret, Divine, Cosmic, Eternal and ???:
      white cracks grow with every heartbeat, nobody can know what is coming (BLACK)
   2. the dark breaks like glass and behind it plays the scene of this one worker. The worker is a dark figure in it.
      In the last 1.5 seconds the rarity is written letter by letter
   3. impact frames, light, name and income, then the worker shows a move of their own while the props stay behind them.
   SIG[unit id] = {
     c, c2       main and second light colour            bg [middle, edge, rays] of the background, full brightness
     dim         brightness of the background during the scene (0..1, default .4)     li  light on the props (0..1, default .55)
     len         seconds of the scene (3.6 to 4.8)
     make(k)     builds the props with the kit k (class Sg below) and may store things on k
     tick(k, dt, t, x)   every frame, t seconds, x 0..1        on: [[seconds, k => ...], ...]  single moments, in order
     pose        [clip, playAct options] for the reveal         hero(k, dt, t) / heroOn: the same two things after the reveal (t from 0)
     free(k)     only if something outside the kit has to be cleaned up }
   Rules: about 200 meshes at most (use k.many for more), no lights of its own, nothing in front of the worker at the end,
   leave x -3 to 3, y 0 to 4 in front of z -2 free for the reveal, all randomness and time from dt, never setTimeout. */
const SIG = {};
const sgBall = [new T.SphereGeometry(1, 24, 16), new T.SphereGeometry(1, 10, 7)], sgTor = {}, sgM = new T.Matrix4(), sgQ = new T.Quaternion(), sgE = new T.Euler(), sgP = new T.Vector3(), sgS = new T.Vector3();
class Sg {
  constructor(D, av) { this.D = D; this.av = av; this.g = new T.Group(); this.g.visible = false; this.own = []; this.t = 0; this.i = 0; this.fx = PB.fx; this.mode = ['idle', 0, 0]; this.stage = true; this.halo = .5; this.cam = { d: 9, y: 1.5, u: .3, a: .2, x: 0, k: 4 }; this.hcam = null; this.off = new T.Vector3(); this.bg = D.bg.map(c => new T.Color(c)) }
  // materials: lit() is shared, never change it. glow() and light() belong to the scene: colour and opacity may change
  lit(c, metal, rough) { return mat(c, { metalness: metal || 0, roughness: rough === undefined ? (metal ? .3 : .6) : rough }) }
  glow(c, k, o) { const m = new T.MeshBasicMaterial(Object.assign({ color: new T.Color(c).multiplyScalar(k || 1), toneMapped: false }, o)); this.own.push(m); return m }
  light(c, a, o) { return this.glow(c, 1, Object.assign({ transparent: true, opacity: a === undefined ? .5 : a, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }, o)) } // see-through light
  group(x, y, z, p) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); (p || this.g).add(g); return g }
  // shapes, all centred on x y z. p: parent, default the scene
  box(w, h, d, m, x, y, z, p, r) { return mesh(rbox(w, h, d, r), m, x || 0, y || 0, z || 0, p || this.g, { noCast: true }) }
  cyl(a, b, h, m, x, y, z, p, n) { return mesh(geoCyl(a, b, h, n || 20), m, x || 0, y || 0, z || 0, p || this.g, { noCast: true }) } // a top, b bottom radius
  ball(r, m, x, y, z, p, low) { const o = mesh(sgBall[low ? 1 : 0], m, x || 0, y || 0, z || 0, p || this.g, { noCast: true }); o.scale.setScalar(r); return o }
  ring(r, w, m, x, y, z, p, n) { const k = [r, w, n || 48].join(), o = mesh(sgTor[k] || (sgTor[k] = new T.TorusGeometry(r, w, 8, n || 48)), m, x || 0, y || 0, z || 0, p || this.g, { noCast: true }); return o } // stands upright, flat: rotation.x = PI / 2
  geo(g, m, x, y, z, p) { this.own.push(g); return mesh(g, m, x || 0, y || 0, z || 0, p || this.g, { noCast: true }) } // own geometry, is thrown away afterwards
  plate(pts, d, m, x, y, z, p) { return this.geo(new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(q[0], q[1]))), { depth: d, bevelEnabled: false }), m, x, y, z, p) }
  many(geo, m, n, p) { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); (p || this.g).add(o); this.own.push(o); for (let i = 0; i < n; i++) o.setMatrixAt(i, sgM.makeScale(0, 0, 0)); return o } // many of one shape, one draw call; colours: o.setColorAt
  put(o, i, x, y, z, s, rx, ry, rz) { sgM.compose(sgP.set(x, y, z), sgQ.setFromEuler(sgE.set(rx || 0, ry || 0, rz || 0)), Array.isArray(s) ? sgS.set(s[0], s[1], s[2]) : sgS.setScalar(s === undefined ? 1 : s)); o.setMatrixAt(i, sgM); o.instanceMatrix.needsUpdate = true }
  text(t, c, h, x, y, z, p, o) { // a word in the scene, h = height
    const k = document.createElement('canvas'), q = k.getContext('2d'), f = '700 96px Fredoka,"Trebuchet MS",sans-serif'; q.font = f; const w = Math.ceil(q.measureText(t).width) + 40; k.width = w; k.height = 128; q.font = f; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(t, w / 2, 68); const tx = new T.CanvasTexture(k); tx.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshBasicMaterial(Object.assign({ map: tx, color: c, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide }, o)), e = new T.Mesh(new T.PlaneGeometry(h * w / 128, h), m); e.position.set(x || 0, y || 0, z || 0); (p || this.g).add(e); this.own.push(tx, m, e.geometry); return e
  }
  // the worker
  at(x, y, z, ry, s) { this.av.g.position.set(x, y, z); if (ry !== undefined) this.av.g.rotation.y = ry; if (s !== undefined) this.av.g.scale.setScalar(s) }
  show(on) { this.av.g.visible = on }
  play(n, o) { stopAct(this.av); playAct(this.av, n, Object.assign({ full: true, fade: .1 }, o)) }
  // screen
  say(t, c) { if (!t) $('#pword').textContent = ''; else { $('#pword').classList.remove('slow'); pullWord(t, c || this.D.c) } }
  shake(v) { PU.kick = Math.max(PU.kick, v) }
  flash(v) { PU.fl = Math.max(PU.fl, v) }
  stop(s) { PU.stop = Math.max(PU.stop, s) } // the picture stands still for a moment, .05 to .12
}
Object.assign(SFX, {
  fail: () => { [0, .11, .3].forEach((d, i) => { noise(.05, 3600, .22, 'highpass', d); tone(120, .1, 'square', .05, d, 60) }); tone(420, 1.1, 'sawtooth', .06, .32, 24); tone(110, 1, 'sine', .28, .32, 24); noise(.5, 420, .2, 'lowpass', .32) },
  crackg: i => { noise(.05, 5200, .3 + i * .05, 'highpass'); for (let j = 0; j < 3 + i * 2; j++) { noise(.03, rnd(2600, 6800), .2, 'bandpass', .02 + j * .035); tone(rnd(1800, 4200), .05, 'triangle', .03, .02 + j * .035) } },
  shatter: () => { noise(.7, 5200, .4, 'highpass'); noise(.5, 900, .4, 'lowpass'); tone(90, .7, 'sine', .45, 0, 28); for (let i = 0; i < 16; i++) tone(rnd(1600, 6200), rnd(.12, .5), 'triangle', .035, rnd(.02, .7)) },
  whomp: f => { tone(f || 80, .5, 'sine', .42, 0, 28); noise(.25, 360, .3, 'lowpass') }, zap: () => { noise(.18, 3200, .28, 'bandpass'); tone(1800, .16, 'sawtooth', .05, 0, 120) }, swell: d => { tone(70, d || 1.2, 'sawtooth', .05, 0, 420); noise(d || 1.2, 1600, .1) }
});
// the dark before the scene: neutral white, the same for everybody
const BLACK = { beats: [.95, 1.65, 2.25, 2.7], end: 3, dec: 1.7, on: i => { SFX.heart(i); SFX.crackg(i); PU.crk = [.3, .7, 1.25, 3][i]; pullWord(['?', '? ?', '? ? ?', '? ? ?'][i], '#E8F0FF'); PB.fx.ring(CASEP, '#DCE8FF', 1.6 + i * .8, { a: .6 }); PB.fx.charge(CASEP, '#DCE8FF', .4, 8 + i * 4, 3.4) } };
const FAIL = [[.07, 1], [.13, .15], [.27, 1], [.32, .35], [9, 1]]; // the light flickers three times: [until second, darkness]
const failAt = t => { for (const [u, v] of FAIL) if (t < u) return v; return 1 };
/* the glass: one mesh in front of the camera, a web of triangles around the middle. crk: how far the cracks reach, brk 0..1: how far it has burst */
function buildGlass() {
  const R_ = [0, .1, .3, .64, 1.12, 1.8, 3.2], N = 13, P_ = R_.map((r, i) => Array.from({ length: N }, (_, j) => { const a = (j + (i % 2) * .5 + rnd(-.42, .42)) / N * 6.283, q = r * rnd(.74, 1.26); return [Math.cos(a) * q, Math.sin(a) * q * .92] })), pos = [], cen = [], bar = [], rd = [], ed = [], he = (a, b) => { const v = Math.sin((a[0] + b[0]) * 91.7 + (a[1] + b[1]) * 47.3) * 43758.5, h = v - Math.floor(v), rad = Math.abs(Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])) / Math.hypot(a[0] - b[0], a[1] - b[1]); return h < .25 + rad * .75 ? .35 + h * .9 : 0 }; // cracks run outwards more often than around
  const tri = (a, b, c) => { const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, r = Math.random(), E = [he(b, c), he(a, c), he(a, b)];[a, b, c].forEach((q, i) => { ed.push(...E); pos.push(q[0], q[1], 0); cen.push(x, y); bar.push(+(i === 0), +(i === 1), +(i === 2)); rd.push(r) }) };
  for (let i = 0; i < R_.length - 1; i++) for (let j = 0; j < N; j++) { const a = P_[i][j], b = P_[i][(j + 1) % N], c = P_[i + 1][j], d = P_[i + 1][(j + 1) % N]; if (i) { if (i % 2) { tri(a, b, d); tri(a, d, c) } else { tri(a, b, c); tri(b, d, c) } } else tri([0, 0], c, d) }
  const g = new T.BufferGeometry(); [['position', pos, 3], ['cen', cen, 2], ['bar', bar, 3], ['rd', rd, 1], ['ed', ed, 3]].forEach(([n, v, s]) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), s)));
  PB.gl = new T.ShaderMaterial({
    uniforms: { crk: { value: 0 }, brk: { value: 0 }, asp: { value: 1 }, px: { value: 1 }, lum: { value: 1 }, c: { value: new T.Color('#E6F0FF') } }, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec2 cen;attribute vec3 bar,ed;attribute float rd;uniform float brk,asp;varying vec3 b,w;varying vec2 p;varying float r;
void main(){b=bar;w=ed;p=position.xy;r=rd;vec2 d=position.xy-cen;float l=length(cen),k=clamp(brk*1.35-l*.1,0.,1.),s=rd>.5?1.:-1.,a=k*(1.5+rd*3.)*s;d.x*=cos(k*(3.+rd*5.));d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
vec2 q=cen+normalize(cen+1e-4)*k*(.7+rd*1.9)*(.5+l)+vec2(0.,-1.5*k*k);q+=d*(1.+k*(.5+rd*1.5));gl_Position=vec4(q.x/asp,q.y,0.,1.);}`,
    fragmentShader: `uniform float crk,brk,px,lum;uniform vec3 c;varying vec3 b,w;varying vec2 p;varying float r;
void main(){vec3 f=b/max(fwidth(b),vec3(1e-5)),v=brk>0.?vec3(1.):w;float l=length(p),o;vec3 E=(1.-smoothstep(vec3(px*.35),vec3(px*1.25),f/max(v,.01)))*v,H=(1.-smoothstep(vec3(0.),vec3(px*8.),f))*v;float e=max(max(E.x,E.y),E.z),h=max(max(H.x,H.y),H.z)*.12;
if(brk<=0.){o=1.-smoothstep(crk*.72,crk,l+(r-.5)*.3*crk);o*=(e+h)*lum;if(o<.01)discard;gl_FragColor=vec4(c*(.7+.5*lum),min(1.,o));}
else{o=1.-smoothstep(.45,1.,brk);gl_FragColor=vec4(mix(vec3(.004,.006,.014)+c*r*r*.16*(1.-b.y),c*1.2,min(1.,e+h)),o);}
#include <colorspace_fragment>
}` });
  PB.glass = new T.Mesh(g, PB.gl); PB.glass.frustumCulled = false; PB.glass.renderOrder = 9; PB.glass.visible = false; RS.add(PB.glass)
}
function glassTick(dt0) { // every frame of the stage
  const U = PB.gl.uniforms, on = PU.sgd && (PU.ph === 'dark' || (PU.ph === 'sig' && PU.brk < 1)); PB.glass.visible = !!on; if (!on) return; U.asp.value = RC.aspect; U.px.value = R.getPixelRatio() * (app.clientHeight < 500 ? 1 : 1.3);
  PU.crc = lerp(PU.crc || 0, PU.crk || 0, 1 - Math.exp(-dt0 * 22)); U.crk.value = PU.crc; U.lum.value = .3 + PU.hit * .7 + (PU.ris && !PU.cut ? .35 + Math.random() * .3 : 0); if (PU.ph === 'sig') PU.brk = Math.min(1, PU.brk + dt0 / .95); U.brk.value = PU.ph === 'sig' ? Math.max(.001, PU.brk) : 0
}
function sigBuild() { const D = PU.sgd, k = PU.sg = new Sg(D, PU.av); D.make(k); RS.add(k.g); pullCompile(k.g) }
function sigStart() {
  if (!PU.sg) sigBuild(); const k = PU.sg, { av } = PU; Object.assign(PU, { ph: 'sig', t: 0, brk: 0, nobox: true, bn: 0, wrd: false, hit: 0, fl: .25, kick: .8, up: k.cam.u, cd: k.cam.d + 1.5, cy: k.cam.y }); PB.fx.clear(); $('#pword').textContent = ''; SFX.shatter(); buzz([90, 30, 60]);
  k.g.visible = true; k.i = 0; av.g.visible = true; k.at(0, 0, .1, 0, 1); stopAct(av); silhouette(av, true)
}
function sigRun(k, list, t) { while (list && k.i < list.length && t >= list[k.i][0]) list[k.i++][1](k) }
function sigTick(dt) { // the scene with the dark figure
  const k = PU.sg, D = k.D, t = PU.t, x = Math.min(1, t / D.len); sigRun(k, D.on, t); if (D.tick) D.tick(k, dt, t, x); animAvatar(k.av, Math.max(dt, .0001), k.mode[0], k.mode[1], k.mode[2]);
  if (!PU.wrd && t > D.len - 1.5) { PU.wrd = true; const n = TIERS[PU.T].n, w = $('#pword'), d = 1.05 / Math.max(3, n.length); w.style.color = PWC[PU.T]; w.classList.remove('pop', 'fin'); w.classList.add('slow'); w.innerHTML = [...n].map((c, i) => `<i style="animation-delay:${(i * d).toFixed(2)}s;animation-duration:.45s">${c}</i>`).join(''); SFX.quake() }
  if (t > D.len - .7) PU.kick = Math.max(PU.kick, .3 + (t - D.len + .7) * .5); if (t >= D.len && (pullRdy || t > D.len + 4)) sigEnd()
}
function sigEnd() { const k = PU.sg; PU.ph = 'sil'; PU.t = 0; PU.em = 1; PU.dk = 0; PU.brk = 1; k.i = 0; k.av.g.rotation.set(0, 0, 0); k.show(true); k.at(0, 0, .1, 0, 1); k.mode = ['idle', 0, 0]; pullBoom() }
function sigHero(dt) { const k = PU.sg, D = k.D, av = k.av; k.off.set(0, 0, 0); k.ry = 0; k.sc = 1; sigRun(k, D.heroOn, PU.t); if (D.hero) D.hero(k, dt, PU.t); av.g.position.add(k.off); av.g.rotation.y += k.ry; av.g.scale.multiplyScalar(k.sc) }
function sigFree() { const k = PU.sg; PU.sg = null; PU.sgd = null; PU.brk = 1; if (PB.glass) PB.glass.visible = false; if (!k) return; try { if (k.D.free) k.D.free(k) } catch (e) { console.error(e) } RS.remove(k.g); sigBin.push(...k.own); sigClean() }
const sigBin = []; // things of finished scenes. Nothing is thrown away while the graphics card still prepares shaders: after a very quick tap that ended in an error
function sigClean() { if (pullBusy > 0) return; sigBin.splice(0).forEach(o => o.dispose && o.dispose()) }

/* Golden Bull: paws the ground far away in the dark, charges along a street of rising candles and breaks through a red wall */
bake('charge', .5, 24, true, 0, (p, u) => { const a = u * TAU; setJ(p, LT, .2, 0, 0); setJ(p, UT, .5, Math.sin(a) * .12, 0); setJ(p, HD, -.25, 0, 0);[[LUA, LLA, 1], [RUA, RLA, -1]].forEach(([h, f, s]) => { setJ(p, h, .95 + Math.sin(a) * s * .25, 0, s * .45); setJ(p, f, -.5, 0, 0) }); stepLeg(p, true, a, 1.05, .3, 1.7, .25, .5); stepLeg(p, false, a + Math.PI, 1.05, .3, 1.7, .25, .5); return Math.abs(Math.sin(a)) * .1 });
bake('paw', .9, 30, true, 0, (p, u) => { const e = Math.sin(u * TAU), f = Math.max(0, e); setJ(p, LT, .12, 0, 0); setJ(p, UT, .5, 0, 0); setJ(p, HD, -.1 - f * .15, 0, 0);[[LUA, LLA, 1], [RUA, RLA, -1]].forEach(([h, g, s]) => { setJ(p, h, .5, 0, s * .5); setJ(p, g, -.9, 0, -s * .2) }); setJ(p, LUL, -.35, .1, .1); setJ(p, LLL, .5, 0, 0); setJ(p, LF, -.1, 0, 0); setJ(p, RUL, .1 - .75 * f + .35 * Math.min(0, e), -.1, -.1); setJ(p, RLL, .4 + .9 * f, 0, 0); setJ(p, RF, .2, 0, 0) });
bake('roar', 2, 60, false, 0, (p, u) => { const q = smooth(u / .22), e = smooth((u - .22) / .1) * smooth((1 - u) / .14), w = Math.sin(u * TAU * 9) * .03 * e, c = q * (1 - smooth((u - .22) / .1)); setJ(p, UT, .5 * c - .3 * e, 0, w); setJ(p, HD, .35 * c - .4 * e, 0, w);[[LUA, LLA, 1], [RUA, RLA, -1]].forEach(([a, b, s]) => { setJ(p, a, .06 + .5 * c - .35 * e, 0, s * (.1 + .3 * c + 1.15 * e)); setJ(p, b, -.2 - .9 * c - .75 * e, 0, -s * .2 * e) });[[LUL, 1], [RUL, -1]].forEach(([a, s]) => { setJ(p, a, -.7 * c - .12 * e, s * .2, s * (.05 + .28 * e)); setJ(p, a + 1, 1.2 * c + .16 * e, 0, 0); setJ(p, a + 2, -.5 * c - .04 * e, 0, -s * .24 * e) }) });
SIG[23] = {
  c: '#FFC21A', c2: '#3BE06E', bg: ['#C98A00', '#2A1500', '#FFE27A'], dim: .3, li: .7, len: 4.3, pose: ['roar', {}],
  make(k) {
    k.up = []; k.gr = k.glow('#17B348', 1); k.rd = k.glow('#FF2B3E', 1); const wick = k.glow('#C8FFD8', .8); k.stage = false;
    for (let i = 0; i < 9; i++) [-1, 1].forEach(s => { const g = k.group(s * (3.1 + (i % 3) * .35), -1, -20 + i * 2.3), h = 1.6 + ((i * 7) % 5) * .5 + i * .18; k.box(.85, h, .85, k.gr, 0, h / 2, 0, g); k.box(.12, h + 1.2, .12, wick, 0, h / 2, 0, g); g.scale.y = .001; k.up.push({ g, z: g.position.z, t: -1 }) });
    k.wall = k.group(0, 0, -3.2); k.bricks = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const b = k.box(1.02, .74, .5, k.rd, (x - 2.5) * 1.08 + (y % 2) * .3 - .15, .37 + y * .8, 0, k.wall); b.userData.v = new T.Vector3(rnd(-1, 1) + (x - 2.5) * 1.6, rnd(1, 6), rnd(5, 13)); b.userData.w = rnd(-8, 8); k.bricks.push(b) } k.wall.visible = false;
    k.floor = k.box(9, .1, 40, k.lit('#2B1B06', .5, .4), 0, -.06, -14); k.eye = [-1, 1].map(s => { const e = k.ball(.07, k.glow('#FFE27A', 2), s * .15, 0, 0, null, true); return e }); k.arrow = k.plate([[-.7, 0], [.7, 0], [.7, 2.4], [1.7, 2.4], [0, 4.6], [-1.7, 2.4], [-.7, 2.4]], .4, k.glow('#3BE06E', 1), 0, -6, -6.5)
  },
  // the wall grows out of the ground only when the bull is close
  on: [[.35, k => { SFX.whomp(70); k.shake(.3); k.fx.sparks(new T.Vector3(.3, .1, -15), '#FFC21A', 16, 1.2) }], [1.15, k => { SFX.whomp(84); k.shake(.4); k.fx.sparks(new T.Vector3(.3, .1, -15), '#FFC21A', 22, 1.5); k.fx.smoke(new T.Vector3(0, .2, -15), 0x8A6A3A, 8, 1.6) }], [1.55, k => { SFX.swell(1.6); k.run = 1 }], [2.5, k => { k.wall.visible = true; SFX.clunk(2); k.shake(.4) }],
    [3.05, k => { SFX.shatter(); SFX.whomp(60); k.shake(1); k.flash(.6); k.stop(.09); k.hit = 1; k.fx.hit(new T.Vector3(0, 1.4, -2.8), '#FF4A3E', 2.2, { c2: '#FF2B3E' }); k.fx.ring(new T.Vector3(0, 1.4, -2.6), '#FFE27A', 6, { l: .6 }) }]],
  tick(k, dt, t) {
    const q = clamp((t - 1.55) / 1.5, 0, 1), z = t < 3.05 ? lerp(-15, -3, Math.pow(q, 1.35)) : lerp(-3, 0, 1 - Math.pow(1 - clamp((t - 3.05) / .55, 0, 1), 3)); k.at(0, 0, z, 0, 1.25); if (t < 1.55) { if (!k.pw) { k.pw = 1; k.play('paw', { loop: 9 }) } } else if (t < 3.45) { if (!k.ch) { k.ch = 1; k.play('charge', { loop: 9, sp: 1.5 }) } } else if (!k.st) { k.st = 1; k.play('power', { loop: 9 }) }
    k.eye.forEach((e, i) => { e.visible = t < 3; e.position.set(i ? .2 : -.2, 2.55 - (t < 1.55 ? .3 : .42), z + (t < 1.55 ? .95 : 1.2)); e.scale.setScalar(.09) }); k.wall.scale.y = Math.max(.001, easeOutBack(clamp((t - 2.5) / .3, 0, 1)));
    k.up.forEach(u => { if (u.t < 0 && k.run && z > u.z - 6) { u.t = 0; SFX.step(4 + (u.g.position.x > 0 ? 1 : 0)) } if (u.t >= 0) { u.t += dt * 3.4; u.g.scale.y = Math.max(.001, u.t < 1 ? easeOutBack(u.t) : 1) } });
    if (k.run && !k.hit && Math.random() < dt * 40) { k.fx.smoke(new T.Vector3(rnd(-.5, .5), .1, z - .6), 0x8A6A3A, 1, .8); k.fx.sparks(new T.Vector3(rnd(-.4, .4), .1, z), '#FFC21A', 2, .8) }
    if (k.hit) k.bricks.forEach(b => { const v = b.userData.v; v.y -= 11 * dt; b.position.addScaledVector(v, dt); b.rotation.x += b.userData.w * dt; b.rotation.z += b.userData.w * .7 * dt; b.scale.setScalar(Math.max(.001, b.scale.x - dt * .55)) });
    k.arrow.position.y = lerp(-6, -.2, smooth((t - 3.2) / .8)); k.halo = t < 1.55 ? .12 : .55; Object.assign(k.cam, t < 1.55 ? { d: 9.4, y: 1.5, u: -.4, a: .05, k: 3 } : t < 3.05 ? { d: 8.2 + q, y: 1.3, u: -.6, a: -.14, k: 5 } : { d: 8, y: 1.6, u: -.5, a: .16, k: 5 })
  },
  heroOn: [[.55, k => { SFX.whomp(66); k.shake(.7); k.fx.ring(new T.Vector3(0, .06, .5), '#FFC21A', 5, { o: 2, l: .7 }); k.fx.ring(new T.Vector3(0, 1.8, .3), '#FFE27A', 4, { l: .5 }) }]],
  hero(k, dt, t) { k.wall.visible = false; k.arrow.position.y = -.2 + Math.sin(t * 2) * .12; k.up.forEach((u, i) => { u.g.scale.y = 1 + Math.sin(t * 3 + i) * .06 }); if (Math.random() < dt * 14) k.fx.add({ k: FK.streak, o: 1, p: fxU.set(rnd(-4, 4), -.2, rnd(-4, -2)), v: fxV.set(0, rnd(3, 6), 0), c: '#3BE06E', s0: .04, s1: .02, h: 10, l: 1, fi: .2, b: 1.4 }) }
};
