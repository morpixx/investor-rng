/* ================= RENDERER, SCENE, LIGHT ================= */
let R, S, cam, composer, bloom, grade, hemi, sun, fill, skyMat, envTex = null, ok3d = false, lowGfx = false, gfxLevel = 'high';
const COL = [];            // colliders: {x0,x1,z0,z1,y0,top,cam}
const emis = [], lampMats = [], neonMats = [];
function initRenderer() {
  R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.fog = new T.Fog(0xBFE2F5, 70, 330);
  const pm = new T.PMREMGenerator(R); envTex = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  cam = new T.PerspectiveCamera(55, 1, .1, 1200);
  // key light (sun), sky/ground fill, and a cool back light so shadow sides keep their shape
  hemi = new T.HemisphereLight(0xCFE7FF, 0x8A7356, 1.05); S.add(hemi);
  sun = new T.DirectionalLight(0xFFE2B8, 3.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 240 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035;
  S.add(sun); S.add(sun.target);
  fill = new T.DirectionalLight(0x9CC4FF, .45); S.add(fill); S.add(fill.target);
  // sky dome: gradient, warm haze at the horizon, sun disc
  skyMat = new T.ShaderMaterial({
    uniforms: { top: { value: new T.Color('#2E8FE6') }, mid: { value: new T.Color('#9FD8F7') }, bot: { value: new T.Color('#E9F6FF') }, haze: { value: new T.Color('#FFE6CC') }, sunDir: { value: new T.Vector3(-.5, .6, -.5).normalize() }, sunCol: { value: new T.Color('#FFF1D6') }, glow: { value: 1 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,bot,haze,sunCol,sunDir;uniform float glow;varying vec3 vP;void main(){vec3 p=normalize(vP);float h=p.y;vec3 c=h>0.?mix(mid,top,pow(smoothstep(0.,.62,h),.8)):mix(mid,bot,smoothstep(0.,-.2,h));c=mix(c,haze,pow(1.-abs(h),9.)*.55);float s=max(dot(p,sunDir),0.);c+=sunCol*(smoothstep(.9986,.9994,s)*1.6+pow(s,90.)*.5+pow(s,7.)*.16)*glow;gl_FragColor=vec4(c,1.);}',
    side: T.BackSide, depthWrite: false, fog: false
  });
  const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), skyMat); sky.renderOrder = -1; S.add(sky);
  setupPost();
}
// final colour grade in display space: saturation, contrast, tint, vignette (like Roblox ColorCorrection)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.16 }, con: { value: 1.07 }, vig: { value: .15 }, tint: { value: new T.Vector3(1.02, 1, .97) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float sat,con,vig;uniform vec3 tint;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;c*=tint;vec2 d=vUv-.5;c*=1.-vig*dot(d,d)*2.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}'
};
/* A slow phone during play: only the resolution, the glow and the shadow rhythm go down. That costs nothing. A lower graphics level
   needs new shaders for the whole city (the game stands still for seconds, with an empty picture), so it waits for the next start. */
const EASE = { high: [1, .8, .66, .55], mid: [1, .85, .72, .6], low: [1, .85, .72] }, BELOW = { high: 'mid', mid: 'low', low: 'low' }; let easeN = 0, baseR = 1, shN = 0, fitW = 0, fitH = 0;
function easeDown() {
  const L = EASE[gfxLevel]; if (easeN >= L.length - 1) return; easeN++; if (easeN > 1) st.set.gfxTop = BELOW[gfxLevel]; if (bloom) bloom.enabled = false;
  const r = Math.max(.7, baseR * L[easeN]); R.setPixelRatio(r); if (composer) composer.setPixelRatio(r); fitW = 0; fit();
}
// another level, chosen in Settings: everything is prepared behind the loading screen
function newLevel(v) {
  const el = $('#load'); el.textContent = 'Changing the graphics…'; el.hidden = false; st.set.gfx = v; st.set.gfxUser = true;
  setTimeout(() => { try { setupPost(); applySky(); drawFrame(); if (!PU.on && !cine) warmStage(() => drawFrame()); drawFrame(); keepShaders() } catch (e) { oops('graphics', e) } el.hidden = true; last = performance.now() }, 90);
}
// quality: high = bloom + grade + soft shadows, mid = grade only, low = plain render
function setupPost() {
  gfxLevel = st.set.gfx === 'low' ? 'low' : st.set.gfx === 'mid' ? 'mid' : 'high'; lowGfx = gfxLevel === 'low';
  if (composer) { composer.dispose(); composer = null } bloom = null; grade = null;
  const dpr = window.devicePixelRatio || 1, sm = gfxLevel === 'high' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null } }
  R.shadowMap.type = gfxLevel === 'low' ? T.PCFShadowMap : T.PCFSoftShadowMap;
  easeN = 0; fitW = 0; R.shadowMap.autoUpdate = true; R.setPixelRatio(baseR = lowGfx ? 1 : Math.min(dpr, gfxLevel === 'high' ? (TOUCH ? 1.75 : 2) : (TOUCH ? 1.25 : 1.5)));
  if (lowGfx) { fit(); return }
  const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: gfxLevel === 'high' ? (TOUCH ? 2 : 4) : 2 });
  composer = new EffectComposer(R, rt); worldPass = new RenderPass(S, cam); composer.addPass(worldPass); pullPass = new OverPass(); composer.addPass(pullPass);
  if (gfxLevel === 'high') { bloom = new UnrealBloomPass(new T.Vector2(256, 256), .3, .5, .9); composer.addPass(bloom) }
  composer.addPass(new OutputPass()); grade = new ShaderPass(GradeShader); composer.addPass(grade);
  fit();
}

/* ================= MATERIALS AND GEOMETRY ================= */
const MC = {};
const envMats = [];
function mat(c, o) { const k = c + (o ? JSON.stringify(o) : ''); if (MC[k]) return MC[k]; const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o || {})); if (m.metalness > .3 || m.roughness < .2) { m.envMap = envTex; m.envMapIntensity = .9; envMats.push(m) } return MC[k] = m }
const GC = {};
function rbox(w, h, d, r) { r = r === undefined ? Math.min(.22, Math.min(w, h, d) * .12) : r; const k = [w, h, d, r].map(v => v.toFixed(3)).join(); return GC[k] || (GC[k] = new RoundedBoxGeometry(w, h, d, 2, r)) }
const geoCyl = (a, b, h, s) => { const k = 'c' + [a, b, h, s].join(); return GC[k] || (GC[k] = new T.CylinderGeometry(a, b, h, s || 14)) };
function mesh(g, m, x, y, z, p, o) { const ms = new T.Mesh(g, m); ms.position.set(x, y, z); ms.castShadow = !(o && o.noCast); ms.receiveShadow = true; (p || S).add(ms); return ms }
// box resting on y (bottom at y); rounded unless o.sharp
function part(w, h, d, m, x, y, z, p, o) { o = o || {}; const g = o.sharp ? new T.BoxGeometry(w, h, d) : rbox(w, h, d, o.r); return mesh(g, m, x, y + h / 2, z, p, o) }
function collide(x0, x1, z0, z1, y0, top, camB) { COL.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, top, cam: !!camB }) }

/* Static batch: merges many static parts per material into one mesh */
class Batch {
  constructor() { this.g = new Map() }
  add(geo, m, x, y, z, ry, sx, sy, sz) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(M);
    ['position', 'normal', 'uv'].forEach(a => { if (!g.attributes[a]) { const n = g.attributes.position.count; g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * (a === 'uv' ? 2 : 3)), a === 'uv' ? 2 : 3)) } });
    Object.keys(g.attributes).forEach(a => { if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a) });
    if (!this.g.has(m)) this.g.set(m, []); this.g.get(m).push(g)
  }
  box(w, h, d, m, x, y, z, o) { o = o || {}; this.add(o.sharp ? new T.BoxGeometry(w, h, d) : rbox(w, h, d, o.r), m, x, y + h / 2, z, o.ry); if (o.col) collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, o.col === 'cam') }
  done(p, cast = true) { this.g.forEach((list, m) => { const merged = mergeGeometries(list, false); list.forEach(g => g.dispose()); const ms = new T.Mesh(merged, m); ms.castShadow = cast; ms.receiveShadow = true; (p || S).add(ms) }); this.g.clear() }
}

/* ================= CANVAS TEXTURES ================= */
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep[0], rep[1]); return t }
const shade = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v * (1 + a)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')' };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
const TX = {};
function makeTextures() {
  TX.brick = ctex(256, 256, (g, w, h) => { g.fillStyle = '#7E3A2A'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { g.fillStyle = shade('#B95A40', (Math.random() - .5) * .22); g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1.5, r * 16 + 1.5, 29, 13) } });
  TX.marble = ctex(512, 512, (g, w, h) => { g.fillStyle = '#EFEBE4'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = shade('#EFEBE4', (Math.random() - .5) * .05); g.fillRect(c * 128, r * 128, 128, 128); g.save(); g.beginPath(); g.rect(c * 128, r * 128, 128, 128); g.clip(); g.lineWidth = 2.5; for (let k = 0; k < 2; k++) { g.strokeStyle = 'rgba(150,142,132,' + rnd(.08, .2) + ')'; const x = c * 128 + rnd(0, 128), y = r * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd(-20, 40), y + 40, x + rnd(-30, 50), y + 90, x + rnd(10, 60), y + 128); g.stroke() } g.restore(); g.strokeStyle = 'rgba(120,112,100,.28)'; g.lineWidth = 2; g.strokeRect(c * 128, r * 128, 128, 128) } });
  TX.concrete = ctex(512, 512, (g, w, h) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#D5D9DD' : '#C2C9D0'; g.fillRect(c * 128, r * 128, 128, 128); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(c * 128, r * 128, 128, 3); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(c * 128, r * 128 + 125, 128, 3); g.fillRect(c * 128 + 125, r * 128, 3, 128) } for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(40,50,60,.07)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3) } });
  // the chart board on the garage wall: a growth curve and three goals
  TX.board = ctex(1024, 416, g => { g.fillStyle = '#F7F8F4'; g.fillRect(0, 0, 1024, 416); g.strokeStyle = 'rgba(60,90,130,.14)'; g.lineWidth = 2; for (let x = 40; x < 640; x += 60) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 370); g.stroke() } for (let y = 40; y < 380; y += 55) { g.beginPath(); g.moveTo(40, y); g.lineTo(620, y); g.stroke() } g.strokeStyle = '#2B3446'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 34); g.lineTo(40, 372); g.lineTo(630, 372); g.stroke(); g.strokeStyle = '#1FA64A'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.beginPath(); [[56, 340], [140, 300], [210, 318], [300, 230], [370, 252], [480, 130], [600, 62]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.fillStyle = '#1FA64A'; g.beginPath(); g.moveTo(628, 36); g.lineTo(566, 50); g.lineTo(606, 100); g.fill();
    g.fillStyle = '#1D2738'; g.font = '700 50px Fredoka, Arial'; g.fillText('Garage goals', 680, 84); g.font = '600 38px Fredoka, Arial'; ['Hire a team', 'Buy more desks', 'Go public'].forEach((t, i) => { const y = 160 + i * 82; g.strokeStyle = '#1D2738'; g.lineWidth = 5; g.strokeRect(682, y - 30, 34, 34); if (!i) { g.strokeStyle = '#E8432F'; g.lineWidth = 8; g.beginPath(); g.moveTo(686, y - 14); g.lineTo(698, y); g.lineTo(724, y - 38); g.stroke() } g.fillStyle = '#1D2738'; g.fillText(t, 736, y) }) });
  // plaza pavers: warm stone, 4x4 per tile, slight tint per stone, darker joints
  TX.tiles = ctex(256, 256, (g, w, h) => { g.fillStyle = '#A8977B'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const big = (r + c) % 2; g.fillStyle = shade(big ? '#E4D7BF' : '#D3C2A4', (Math.random() - .5) * .07); g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(c * 64 + 2, r * 64 + 2, 60, 4) } });
  TX.stud = ctex(64, 64, (g, w, h) => { g.fillStyle = '#C7D2DE'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.arc(34, 35, 16, 0, 7); g.fill(); g.fillStyle = '#DDE6EF'; g.beginPath(); g.arc(32, 32, 16, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(28, 27, 6, 0, 7); g.fill() });
  TX.asph = ctex(256, 256, (g, w, h) => { g.fillStyle = '#3A4049'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = Math.random(); g.fillStyle = v > .5 ? 'rgba(255,255,255,' + Math.random() * .07 + ')' : 'rgba(0,0,0,' + Math.random() * .12 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2) } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += rnd(-18, 18); y += rnd(-18, 18); g.lineTo(x, y) } g.stroke() } });
  TX.walk = ctex(128, 128, (g, w, h) => { g.fillStyle = '#9C968C'; g.fillRect(0, 0, w, h); [[0, 0], [64, 0], [0, 64], [64, 64]].forEach(([x, y]) => { g.fillStyle = shade('#D2CCC2', (Math.random() - .5) * .06); g.fillRect(x + 1.5, y + 1.5, 61, 61) }) });
  TX.blob = ctex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h) });
  TX.bubble = ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 20, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.04)'); gr.addColorStop(.8, 'rgba(200,240,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(44, 40, 14, 8, -.6, 0, 7); g.fill() });
  TX.coin = ctex(64, 64, (g) => { g.fillStyle = '#FFC928'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#6B3E00'; g.font = '900 34px Nunito, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 32, 35) });
  // night light textures: soft round glow, the light spilling out of a door, a headlight cone
  TX.glow = ctex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128) });
  TX.spill = ctex(128, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const gx = g.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.2, 'rgba(0,0,0,0)'); gx.addColorStop(.8, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 128, 128) });
  TX.cone = ctex(64, 128, g => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(24, 128); g.lineTo(40, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.closePath(); g.fill() });
  TX.poster = ctex(512, 205, g => { const gr = g.createLinearGradient(0, 0, 0, 205); gr.addColorStop(0, '#0896D4'); gr.addColorStop(1, '#053056'); g.fillStyle = gr; g.fillRect(0, 0, 512, 205); g.strokeStyle = '#5BE38B'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); [[30, 170], [100, 140], [160, 155], [230, 100], [300, 120], [370, 60], [440, 75], [490, 25]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.fillStyle = '#fff'; g.font = '700 40px Fredoka, Arial'; g.fillText('INVESTOR RNG', 26, 52); g.font = '700 22px Nunito, Arial'; g.fillStyle = '#FFD24A'; g.fillText('TO THE MOON!', 28, 86) });
  // office floors and the view out of the Midtown and Wall Street windows
  TX.wood = ctex(256, 256, g => { for (let r = 0; r < 8; r++) { g.fillStyle = shade('#B07A4C', (Math.random() - .5) * .16); g.fillRect(0, r * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, r * 32, 256, 2); const off = Math.random() * 256; g.fillRect(off, r * 32, 2, 32); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(Math.random() * 256, r * 32 + 6 + Math.random() * 20, 40, 1.5) } });
  TX.carpet = ctex(128, 128, g => { g.fillStyle = '#C9CED6'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2) } g.strokeStyle = 'rgba(255,255,255,.08)'; g.strokeRect(1, 1, 126, 126) });
  TX.cityview = ctex(512, 132, g => { const gr = g.createLinearGradient(0, 0, 0, 132); gr.addColorStop(0, '#7CC7F2'); gr.addColorStop(1, '#DDF3FF'); g.fillStyle = gr; g.fillRect(0, 0, 512, 132); for (let i = 0; i < 26; i++) { const w = rnd(14, 34), h = rnd(30, 120), x = i * 20 + rnd(-6, 6); g.fillStyle = shade('#6F8FB0', rnd(-.2, .2)); g.fillRect(x, 132 - h, w, h); g.fillStyle = 'rgba(255,240,190,.7)'; for (let y = 132 - h + 6; y < 128; y += 9) for (let xx = x + 3; xx < x + w - 4; xx += 7) if (Math.random() > .55) g.fillRect(xx, y, 3, 4) } });
  TX.plus = ctex(64, 64, g => { g.strokeStyle = 'rgba(126,227,62,.9)'; g.lineWidth = 5; g.setLineDash([8, 6]); g.strokeRect(5, 5, 54, 54); g.setLineDash([]); g.fillStyle = 'rgba(126,227,62,.95)'; g.fillRect(28, 16, 8, 32); g.fillRect(16, 28, 32, 8) });
  // clover stickers for the briefcase lock
  TX.clov = CLV.map(c => ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = c[2]; [[22, 22], [42, 22], [22, 42], [42, 42]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill() }); g.strokeStyle = c[2]; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 32); g.lineTo(44, 56); g.stroke() }));
  TX.up = ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#2EBD4F'; g.beginPath(); g.moveTo(32, 10); g.lineTo(54, 38); g.lineTo(40, 38); g.lineTo(40, 54); g.lineTo(24, 54); g.lineTo(24, 38); g.lineTo(10, 38); g.closePath(); g.fill() });
  TX.down = ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#E8334F'; g.beginPath(); g.moveTo(32, 54); g.lineTo(54, 26); g.lineTo(40, 26); g.lineTo(40, 10); g.lineTo(24, 10); g.lineTo(24, 26); g.lineTo(10, 26); g.closePath(); g.fill() });
  TX.chart = ctex(256, 256, g => { g.fillStyle = 'rgba(4,18,31,.55)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 42.6); g.lineTo(256, i * 42.6); g.stroke(); g.beginPath(); g.moveTo(i * 42.6, 0); g.lineTo(i * 42.6, 256); g.stroke() } });
  TX.awning = ctex(256, 64, g => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#FFF3E0' : '#D9342B'; g.fillRect(i * 25.6, 0, 25.6, 64) } });
  TX.moon = ctex(256, 128, g => { g.fillStyle = '#E4E0D8'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,112,100,' + rnd(.15, .4) + ')'; g.beginPath(); g.arc(rnd(0, 256), rnd(0, 128), rnd(3, 14), 0, 7); g.fill() } });
  TX.graffiti = ctex(1024, 444, g => { g.clearRect(0, 0, 1024, 444); const cols = ['#FF4F8B', '#22D3FF', '#FFD24A', '#7EE33E', '#A24CFF', '#FF9F1A'];
    for (let i = 0; i < 14; i++) { g.fillStyle = pick(cols); g.globalAlpha = .55; g.beginPath(); g.ellipse(rnd(40, 984), rnd(60, 400), rnd(30, 90), rnd(20, 60), rnd(0, 3), 0, 7); g.fill() } g.globalAlpha = 1;
    [['IR', 200, 250, 210], ['BKLN', 560, 200, 150], ['TO THE MOON', 640, 380, 74], ['HUGO', 230, 400, 84]].forEach(([t, x, y, sz], i) => { g.font = '900 ' + sz + 'px Fredoka, Arial'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = sz * .16; g.strokeStyle = '#1B1B22'; g.strokeText(t, x, y); g.fillStyle = cols[i % cols.length]; g.fillText(t, x, y); g.lineWidth = sz * .04; g.strokeStyle = '#fff'; g.strokeText(t, x, y) }) });
  TX.puff = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64) });
}
const FAC = {};
// window pictures. Houses: double-hung windows with frame, sill and blinds on a brick or stone wall. Towers: thin mullions, sky in the glass.
function facade(key, base, cols, rows, glass, style) {
  if (FAC[key]) return FAC[key];
  const GL = { blue: ['#CDEBFA', '#6FB2DA', '#8CC4E4'], teal: ['#D2F5EC', '#5FB7A6', '#7FCBBB'], dark: ['#A9C4E6', '#3E5F8F', '#5577A8'], purple: ['#DAD0FF', '#5A48B0', '#7565C6'], gold: ['#5A5A6E', '#22222C', '#34343F'] }[style] || ['#CDEBFA', '#6FB2DA', '#8CC4E4'];
  const W = Math.min(1024, cols * 128), H = Math.min(1024, rows * (rows === 1 ? 160 : 150)), on = [], bl = []; for (let i = 0; i < cols * rows; i++) { on.push(Math.random() < .55); bl.push(Math.random()) }
  const draw = lit => (g, w, h) => {
    g.fillStyle = lit ? '#000' : base; g.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows, brick = !glass && style !== 'deco' && parseInt(base.slice(1, 3), 16) > parseInt(base.slice(5, 7), 16) * 1.55;
    if (!lit && !glass) { // wall: brick courses or stone blocks
      const bh = brick ? 10 : 30, bwid = brick ? 26 : 64; for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = r % 2 ? -bwid / 2 : 0; x < w; x += bwid) { g.fillStyle = shade(base, (Math.random() - .5) * (brick ? .16 : .06)); g.fillRect(x + 1, y + 1, bwid - (brick ? 2 : 1.5), bh - (brick ? 2 : 1.5)) }
      if (style === 'deco') for (let c = 0; c <= cols; c++) { g.fillStyle = 'rgba(120,90,40,.4)'; g.fillRect(c * cw - 5, 0, 10, h) }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, x = c * cw + cw * (glass ? .035 : .23), y = r * rh + rh * (glass ? .03 : .2), ww = cw * (glass ? .93 : .54), hh = rh * (glass ? .8 : .58), arch = style === 'arch';
      const shape = (o) => { o = o || 0; g.beginPath(); if (arch) { g.moveTo(x - o, y + hh + o); g.lineTo(x - o, y + ww / 2); g.arc(x + ww / 2, y + ww / 2, ww / 2 + o, Math.PI, 0); g.lineTo(x + ww + o, y + hh + o); g.closePath() } else g.rect(x - o, y - o, ww + o * 2, hh + o * 2) };
      if (lit) { if (on[i]) { g.fillStyle = ['#FFD98A', '#FFE7B0', '#FFC56B'][i % 3]; shape(); g.fill(); if (!glass) { g.fillStyle = '#000'; g.fillRect(x, y + hh * .47, ww, 4) } } continue }
      if (glass) { const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, GL[0]); gr.addColorStop(.55, bl[i] > .75 ? GL[2] : GL[1]); gr.addColorStop(1, GL[2]); g.fillStyle = gr; g.fillRect(x, y, ww, hh); if (bl[i] < .16) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, ww, hh) } g.fillStyle = shade(GL[1], -.18); g.fillRect(c * cw, r * rh + rh * .86, cw, rh * .14); if (style === 'gold') { g.strokeStyle = '#FFC928'; g.lineWidth = 6; g.strokeRect(x, y, ww, hh) } continue }
      g.fillStyle = 'rgba(40,25,20,.22)'; g.save(); g.translate(5, 6); shape(8); g.fill(); g.restore(); g.fillStyle = brick ? '#F3E9D8' : '#FFFFFF'; shape(8); g.fill(); // frame with a soft shadow
      const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, '#A9D8F2'); gr.addColorStop(1, '#4F86B4'); g.fillStyle = gr; shape(); g.fill();
      if (!arch && bl[i] < .5) { g.fillStyle = ['#F6E7C8', '#E9D0C0', '#D7E3EC'][i % 3]; g.fillRect(x, y, ww, hh * (.16 + bl[i] * .6)); g.fillStyle = 'rgba(0,0,0,.07)'; for (let k = 0; k < hh * (.16 + bl[i] * .6) - 3; k += 7) g.fillRect(x, y + k, ww, 2) }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + ww * .15, y + hh); g.lineTo(x + ww * .5, y + hh * .52); g.lineTo(x + ww * .75, y + hh * .52); g.lineTo(x + ww * .4, y + hh); g.fill();
      g.fillStyle = brick ? '#F3E9D8' : '#FFFFFF'; g.fillRect(x, y + hh * .47, ww, 6); if (arch) g.fillRect(x + ww / 2 - 2.5, y, 5, hh);
      g.fillStyle = shade(brick ? '#E4D5BC' : '#F2ECDF', -.04); g.fillRect(x - 14, y + hh + 6, ww + 28, 10); g.fillStyle = 'rgba(40,25,20,.25)'; g.fillRect(x - 12, y + hh + 16, ww + 24, 4);
    }
  };
  const m = new T.MeshStandardMaterial({ map: ctex(W, H, draw(false)), emissiveMap: ctex(W >> 1, H >> 1, (g, w, h) => { g.scale(.5, .5); draw(true)(g, W, H) }), emissive: 0xffffff, emissiveIntensity: 0, roughness: glass ? .3 : .75, metalness: glass ? .15 : 0 });
  emis.push(m); const roof = mat(0x5E6370), f = [m, m, roof, roof, m, m]; f.grid = [cols, rows]; f.glass = glass; return FAC[key] = f
}
const NEON = [['BLIPCO', '#22D3FF'], ['NOODLR', '#FF4F8B'], ['QUBIX', '#7EE33E'], ['ORBIT SODA', '#FFB800'], ['ZIGGY JOE', '#A24CFF']];
function neonMat(text, col) { const t = ctex(512, 136, g => { g.fillStyle = '#0B1020'; rr(g, 0, 0, 512, 136, 22); g.fill(); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 18; rr(g, 12, 12, 488, 112, 16); g.stroke(); g.fillStyle = '#fff'; g.font = '900 70px Fredoka, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 24; g.fillText(text, 256, 72, 460); g.fillStyle = col; g.shadowBlur = 0; g.globalAlpha = .45; g.fillText(text, 256, 72, 460) }); const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .7, roughness: .4 }); neonMats.push(m); return m }
const ownT = t => { t.userData.own = 1; return t }; // made for one object: goes away with it
function sweep(root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map && m.map.userData.own) { m.map.dispose(); m.dispose(); const i = emis.indexOf(m); if (i >= 0) emis.splice(i, 1) } }) }) }
function signTex(text, bg, fg, w, h, font) { return ownT(ctex(w || 512, h || 128, (g, W, H) => { g.fillStyle = '#fff'; rr(g, 0, 0, W, H, 18); g.fill(); g.fillStyle = bg; rr(g, 8, 8, W - 16, H - 16, 12); g.fill(); g.fillStyle = fg; g.font = font || '900 64px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4, W - 40) })) }
// street sign that is lit from inside at night
function signMat(t) { const m = new T.MeshStandardMaterial({ map: t, roughness: .45, emissive: 0xFFFFFF, emissiveMap: t, emissiveIntensity: (1 - dayF) * .9 }); emis.push(m); return m }
function pillTex(text, col) { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d'); g.font = '900 50px Nunito, Arial, sans-serif'; const tw = Math.min(490, g.measureText(text).width + 64), x = (512 - tw) / 2; g.fillStyle = col; rr(g, x, 8, tw, 96, 48); g.fill(); g.fillStyle = '#E6F0F8'; rr(g, x + 6, 14, tw - 12, 84, 42); g.fill(); g.fillStyle = '#053056'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 58, tw - 44); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return ownT(t) }
function sprite(t, sx, sy, o) { const s = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: t, transparent: true, depthWrite: false }, o || {}))); s.scale.set(sx, sy, 1); return s }
function tagSprite(text, col, w) { return sprite(pillTex(text, col), w || 2.6, (w || 2.6) * .219, { toneMapped: false, fog: false }) }
