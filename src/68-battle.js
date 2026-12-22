/* ================= RIVAL TOWER: the fight =================
   Five investors against one big rival, for the rival's capital. Your people attack one after the other, you tap when
   the ring closes. When the rival winds up, the same tap blocks. Good taps fill ALL IN: all five at once.
   Own scene and camera (like the subway). Feel rules (hit stop, telegraphs, one readable strike): docs/vfx/03-impact-and-battle.md */
const BT = { on: false, ph: '', t: 0 }, BA = {}; let BS = null, BC = null, BF = null, BSH = null;
const GUARD = { [UT]: [.16, -.3, 0], [HD]: [-.06, .26, 0], [LUA]: [-.95, 0, .16], [LLA]: [-1.45, 0, 0], [RUA]: [-.35, 0, -.3], [RLA]: [-1.95, 0, 0], [LUL]: [-.5, .12, .07], [LLL]: [.72, 0, 0], [LF]: [-.22, 0, 0], [RUL]: [.16, -.2, -.1], [RLL]: [.5, 0, 0], [RF]: [-.5, 0, 0] };
const gd = o => Object.assign({}, GUARD, o);
bake('guard', 1.05, 24, true, 0, (p, u) => { const s = Math.sin(u * TAU); poseKeys(p, 0, [[0, 0, gd({ [UT]: [.16 + s * .035, -.3, 0], [LUA]: [-.95 + s * .06, 0, .16], [RUA]: [-.35 + s * .06, 0, -.3], [LLL]: [.72 + s * .08, 0, 0], [RLL]: [.5 + s * .08, 0, 0] })], [1, 0, GUARD]]) });
bake('swing', .95, 40, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.3, 0, gd({ [UT]: [.12, -.95, .05], [HD]: [-.05, .7, 0], [RUA]: [.75, 0, -1.15], [RLA]: [-1.15, 0, 0], [LUA]: [-1.2, 0, .1], [LLA]: [-.7, 0, 0], [LUL]: [-.35, .2, .08], [LLL]: [.85, 0, 0], [RLL]: [.95, 0, 0] })],
  [.42, 0, gd({ [UT]: [.12, -1.02, .05], [HD]: [-.05, .75, 0], [RUA]: [.85, 0, -1.2], [RLA]: [-1.2, 0, 0], [LUA]: [-1.25, 0, .1], [LLA]: [-.6, 0, 0], [LUL]: [-.4, .2, .08], [LLL]: [.9, 0, 0], [RLL]: [1, 0, 0] })],
  [.5, 0, gd({ [UT]: [.34, .72, 0], [HD]: [-.18, -.5, 0], [RUA]: [-1.6, 0, .2], [RLA]: [-.08, 0, 0], [LUA]: [.6, 0, .5], [LLA]: [-1.1, 0, 0], [LUL]: [-1, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.55, -.1, -.08], [RLL]: [.3, 0, 0], [RF]: [.2, 0, 0] })],
  [.7, 0, gd({ [UT]: [.36, 1.05, 0], [HD]: [-.18, -.7, 0], [RUA]: [-1.35, 0, .75], [RLA]: [-.25, 0, 0], [LUA]: [.7, 0, .55], [LLA]: [-1.1, 0, 0], [LUL]: [-1, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.55, -.1, -.08], [RLL]: [.3, 0, 0], [RF]: [.2, 0, 0] })], [1, 0, GUARD]]));
const UPA = { [LUA]: [-2.95, 0, .1], [RUA]: [-2.95, 0, -.1], [LLA]: [-.55, 0, 0], [RLA]: [-.55, 0, 0] }, DNA = { [UT]: [.78, 0, 0], [HD]: [-.45, 0, 0], [LUA]: [-.72, 0, .05], [RUA]: [-.72, 0, -.05], [LLA]: [-.1, 0, 0], [RLA]: [-.1, 0, 0], [LUL]: [-1.15, .16, .12], [RUL]: [-1.15, -.16, -.12], [LLL]: [1.65, 0, 0], [RLL]: [1.65, 0, 0], [LF]: [-.5, 0, 0], [RF]: [-.5, 0, 0] };
bake('slam', 1, 42, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.22, 0, Object.assign({ [UT]: [-.3, 0, 0], [HD]: [-.1, 0, 0], [LUL]: [-.9, .1, .1], [RUL]: [-.5, -.1, -.1], [LLL]: [1.4, 0, 0], [RLL]: [1.2, 0, 0], [LF]: [.3, 0, 0], [RF]: [.3, 0, 0] }, UPA)],
  [.42, 0, Object.assign({ [UT]: [-.42, 0, 0], [HD]: [.05, 0, 0], [LUL]: [-.9, .1, .1], [RUL]: [-.5, -.1, -.1], [LLL]: [1.4, 0, 0], [RLL]: [1.2, 0, 0], [LF]: [.3, 0, 0], [RF]: [.3, 0, 0] }, UPA)],
  [.5, 0, DNA], [.74, 0, DNA], [1, 0, GUARD]]));
bake('cast', 1, 42, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.3, 0, gd({ [UT]: [.1, -.75, 0], [HD]: [-.05, .55, 0], [RUA]: [.6, 0, -.25], [RLA]: [-1.45, 0, 0], [LUA]: [-.45, 0, -.45], [LLA]: [-1.5, 0, 0], [RLL]: [.95, 0, 0], [LLL]: [.9, 0, 0] })], [.43, 0, gd({ [UT]: [.1, -.85, 0], [HD]: [-.05, .6, 0], [RUA]: [.7, 0, -.25], [RLA]: [-1.5, 0, 0], [LUA]: [-.4, 0, -.5], [LLA]: [-1.5, 0, 0], [RLL]: [1, 0, 0], [LLL]: [.95, 0, 0] })],
  [.5, 0, gd({ [UT]: [.26, .05, 0], [HD]: [-.2, 0, 0], [RUA]: [-1.5, 0, .1], [RLA]: [-.05, 0, 0], [LUA]: [-1.5, 0, -.1], [LLA]: [-.05, 0, 0], [LUL]: [-.95, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.5, -.1, -.08], [RLL]: [.25, 0, 0], [RF]: [.2, 0, 0] })],
  [.74, 0, gd({ [UT]: [.16, .02, 0], [HD]: [-.15, 0, 0], [RUA]: [-1.6, 0, .1], [RLA]: [-.15, 0, 0], [LUA]: [-1.6, 0, -.1], [LLA]: [-.15, 0, 0], [LUL]: [-.9, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.45, -.1, -.08], [RLL]: [.25, 0, 0], [RF]: [.2, 0, 0] })], [1, 0, GUARD]]));
bake('ouch', .55, 22, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.2, 0, { [UT]: [-.5, .22, 0], [HD]: [-.4, 0, .1], [LUA]: [-1, 0, .95], [RUA]: [-1, 0, -.95], [LLA]: [-.6, 0, 0], [RLA]: [-.6, 0, 0], [LUL]: [-.55, .1, .08], [RUL]: [.1, -.1, -.1], [LLL]: [.6, 0, 0], [RLL]: [.4, 0, 0], [RF]: [-.4, 0, 0] }], [.45, 0, { [UT]: [-.4, .18, 0], [HD]: [-.3, 0, .08], [LUA]: [-.8, 0, .8], [RUA]: [-.8, 0, -.8], [LLA]: [-.7, 0, 0], [RLA]: [-.7, 0, 0], [LUL]: [-.5, .1, .08], [RUL]: [.1, -.1, -.1], [LLL]: [.6, 0, 0], [RLL]: [.4, 0, 0], [RF]: [-.4, 0, 0] }], [1, 0, GUARD]]));
const CROSS = gd({ [UT]: [.3, 0, 0], [HD]: [.05, 0, 0], [LUA]: [-1.3, 0, -.45], [LLA]: [-1.35, 0, -.5], [RUA]: [-1.3, 0, .45], [RLA]: [-1.35, 0, .5], [LUL]: [-.8, .1, .1], [LLL]: [1.15, 0, 0], [RUL]: [-.35, -.1, -.1], [RLL]: [1.1, 0, 0], [LF]: [-.35, 0, 0], [RF]: [-.7, 0, 0] });
bake('blockp', .8, 26, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.14, 0, CROSS], [.66, 0, CROSS], [1, 0, GUARD]]));
bake('ko', 1.5, 48, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.14, .02, { [UT]: [-.5, 0, 0], [HD]: [-.5, 0, 0], [LUA]: [-1.5, 0, 1], [RUA]: [-1.5, 0, -1] }], [.42, -.22, { [LT]: [-.85, 0, 0], [UT]: [-.25, 0, 0], [HD]: [-.2, 0, 0], [LUA]: [-2.2, 0, .9], [RUA]: [-2.2, 0, -.9], [LUL]: [-.7, .1, .15], [RUL]: [-.35, -.1, -.15], [LLL]: [.7, 0, 0], [RLL]: [.4, 0, 0] }],
  [.6, -.74, { [LT]: [-1.52, 0, 0], [HD]: [-.1, 0, 0], [LUA]: [-2.5, 0, .9], [RUA]: [-2.5, 0, -.9], [LUL]: [-.75, .1, .2], [RUL]: [-.55, -.1, -.2], [LLL]: [.5, 0, 0], [RLL]: [.2, 0, 0] }], [.72, -.64, { [LT]: [-1.45, 0, 0], [UT]: [.1, 0, 0], [HD]: [.2, 0, 0], [LUA]: [-1.2, 0, 1.1], [RUA]: [-1.2, 0, -1.1], [LUL]: [-.35, .1, .2], [RUL]: [-.25, -.1, -.2], [LLL]: [.4, 0, 0], [RLL]: [.2, 0, 0] }],
  [.85, -.76, { [LT]: [-1.55, 0, 0], [LUA]: [-.2, 0, 1.35], [RUA]: [-.2, 0, -1.35], [LLA]: [-.2, 0, 0], [RLA]: [-.2, 0, 0], [LUL]: [-.02, .1, .22], [RUL]: [-.02, -.1, -.22], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }], [1, -.76, { [LT]: [-1.55, 0, 0], [LUA]: [-.2, 0, 1.35], [RUA]: [-.2, 0, -1.35], [LLA]: [-.2, 0, 0], [RLA]: [-.2, 0, 0], [LUL]: [-.02, .1, .22], [RUL]: [-.02, -.1, -.22], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }]]), false);
const BOSSY = { [UT]: [-.07, 0, 0], [HD]: [.12, 0, 0], [LUA]: [-.72, 0, -.3], [LLA]: [-1.35, 0, -.95], [RUA]: [-.62, 0, .3], [RLA]: [-1.3, 0, .95], [LUL]: [-.04, .16, .12], [RUL]: [-.04, -.16, -.12], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }; // arms crossed, waiting for you
bake('bossy', 2.4, 30, true, 0, (p, u) => { const s = Math.sin(u * TAU); poseKeys(p, 0, [[0, 0, Object.assign({}, BOSSY, { [UT]: [-.07 + s * .025, 0, 0], [HD]: [.12 - s * .03, Math.sin(u * TAU + 1) * .1, 0] })], [1, 0, BOSSY]]) });
// the rival: a long, clear wind-up (hit at 62 %), once with both fists, once as a throw
const RUP = { [UT]: [-.38, 0, 0], [HD]: [.12, 0, 0], [LUA]: [-2.85, 0, .35], [RUA]: [-2.85, 0, -.35], [LLA]: [-.8, 0, 0], [RLA]: [-.8, 0, 0], [LUL]: [-.15, .2, .16], [RUL]: [-.15, -.2, -.16], [LLL]: [.3, 0, 0], [RLL]: [.3, 0, 0], [LF]: [-.15, 0, 0], [RF]: [-.15, 0, 0] };
bake('rslam', 1.6, 60, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.16, 0, DNA], [.4, 0, RUP], [.55, 0, Object.assign({}, RUP, { [UT]: [-.48, 0, 0] })], [.62, 0, DNA], [.8, 0, DNA], [1, 0, GUARD]]));
bake('rthrow', 1.6, 60, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.38, 0, gd({ [UT]: [-.3, -.8, 0], [HD]: [0, .65, 0], [RUA]: [-2.6, 0, -.7], [RLA]: [-1.2, 0, 0], [LUA]: [-1.4, 0, .1], [LLA]: [-.3, 0, 0], [LUL]: [-.75, .1, .06], [LLL]: [.8, 0, 0] })], [.5, 0, gd({ [UT]: [-.36, -.9, 0], [HD]: [0, .7, 0], [RUA]: [-2.7, 0, -.75], [RLA]: [-1.3, 0, 0], [LUA]: [-1.45, 0, .1], [LLA]: [-.3, 0, 0], [LUL]: [-.8, .1, .06], [LLL]: [.85, 0, 0] })], [.58, 0, gd({ [UT]: [.45, .7, 0], [HD]: [-.3, -.5, 0], [RUA]: [-1.3, 0, .2], [RLA]: [-.1, 0, 0], [LUA]: [.5, 0, .5], [LUL]: [-.95, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.5, -.1, -.1], [RLL]: [.3, 0, 0] })], [.78, 0, gd({ [UT]: [.5, .85, 0], [HD]: [-.3, -.6, 0], [RUA]: [-.8, 0, .4], [RLA]: [-.3, 0, 0], [LUA]: [.5, 0, .5], [LUL]: [-.95, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.5, -.1, -.1], [RLL]: [.3, 0, 0] })], [1, 0, GUARD]]));

/* ---------- the arena: one floor of the tower, new light and view every 5 floors ---------- */
const ZONES = [ // sky top, sky bottom, sun colour, sun power, sky light, ground light, sky light power, glow of the city windows, accent
  ['#1F74D2', '#BFE2FF', 0xFFEFD2, 3, 0xE4F2FF, 0x8C8070, 1.35, .1, '#E0B040'], ['#35408F', '#FFA868', 0xFFB878, 2.7, 0xFFDCC0, 0x6E5F78, 1.35, .75, '#FF9A3C'],
  ['#040922', '#2C4688', 0xB4CAFF, 2.4, 0xC4D3FF, 0x545074, 1.75, 1.5, '#38BDF8'], ['#3A1A52', '#FFC46E', 0xFFCB8A, 2.8, 0xFFE4CC, 0x74566A, 1.4, .9, '#F5C542'], ['#03020D', '#4A1E8E', 0xD6B8FF, 2.2, 0xD8CCFF, 0x5A5080, 2, 1.7, '#C54CFF']];
const zoneOf = f => Math.floor((f - 1) / 5) % ZONES.length;
function buildArena() {
  BS = new T.Scene(); BC = new T.PerspectiveCamera(40, 1, .1, 400); BF = new Vfx(BS, 6); BSH = new Shake(); BS.environment = null;
  BA.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1.5); BA.sun = new T.DirectionalLight(0xffffff, 2.6); BA.sun.position.set(-5, 11, -7); const c = BA.sun.shadow.camera; c.left = -12; c.right = 12; c.top = 10; c.bottom = -8; c.near = 1; c.far = 34; BA.sun.shadow.mapSize.set(1024, 1024); BA.sun.shadow.bias = -.0012; BA.sun.shadow.normalBias = .03;
  BA.fill = new T.DirectionalLight(0xFFF3E2, 1.25); BA.fill.position.set(-7, 6, 10); BA.glow = new T.PointLight(0xff3020, 0, 14, 1.6); BA.glow.position.set(2.6, 3, 1.6); BS.add(BA.hemi, BA.sun, BA.sun.target, BA.fill, BA.glow);
  BA.sky = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b;uniform float s;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){float y=clamp(v.y*1.7+.12,0.,1.);vec3 c=mix(b,a,pow(y,.7));vec2 q=vec2(atan(v.z,v.x)*38.,v.y*60.);float r=h(floor(q));c+=step(.985,r)*smoothstep(.35,.0,length(fract(q)-.5))*s*smoothstep(.05,.35,v.y);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const sk = new T.Mesh(new T.SphereGeometry(180, 32, 20), BA.sky); sk.renderOrder = -9; BS.add(sk);
  // floor: big polished stone slabs with a brass ring where the rival stands
  const ft = ctex(1024, 1024, g => { for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { g.fillStyle = shade((r + q) % 2 ? '#4C5464' : '#454C5C', (Math.random() - .5) * .07); g.fillRect(q * 128, r * 128, 128, 128); g.save(); g.beginPath(); g.rect(q * 128, r * 128, 128, 128); g.clip(); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(220,228,245,${rnd(.03, .1)})`; g.lineWidth = rnd(.6, 2.4); g.beginPath(); let x = q * 128 + rnd(0, 128), y = r * 128 + rnd(0, 128); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(-40, 40); y += rnd(-40, 40); g.lineTo(x, y) } g.stroke() } g.restore(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(q * 128, r * 128, 128, 2); g.fillRect(q * 128, r * 128, 2, 128); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(q * 128, r * 128 + 2, 128, 2) } }); ft.repeat.set(2.4, 2);
  const fm = new T.MeshStandardMaterial({ map: ft, roughness: .32, metalness: .12, envMap: envTex, envMapIntensity: .55 }); const fl = new T.Mesh(new T.PlaneGeometry(40, 32), fm); fl.rotation.x = -Math.PI / 2; fl.position.set(2, 0, 0); fl.receiveShadow = true; BS.add(fl);
  const brass = mat(0xD8A83C, { metalness: .85, roughness: .28 }), dark = mat(0x232938, { roughness: .45, metalness: .3 }), wall = mat(0x39415A, { roughness: .75 }), wood = mat(0x5A3423, { roughness: .45 }), leather = mat(0x1C2029, { roughness: .5 }), leaf = mat(0x2F8F4A, { roughness: .8 }), gold = mat(0xF2B92E, { metalness: .9, roughness: .26 });
  BA.acc = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .4 }); BA.lamp = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xFFF1DA, emissiveIntensity: 1.35 });
  const ring = (r0, r1, x, z, m) => { const q = new T.Mesh(new T.RingGeometry(r0, r1, 56), m); q.rotation.x = -Math.PI / 2; q.position.set(x, .012, z); q.receiveShadow = true; BS.add(q) }; ring(2.7, 2.88, 3.6, 0, brass); ring(3.05, 3.1, 3.6, 0, brass);
  const B = new Batch(); // window walls behind and at the side, desk, statues
  for (let x = -14; x <= 14; x += 4) B.box(.34, 9, .5, dark, x, 0, -8.2, { sharp: true }); [0, 4.4, 8.6].forEach(y => B.box(30, y ? .22 : .5, .42, dark, 0, y, -8.2, { sharp: true })); for (let z = -8; z <= 8; z += 4) B.box(.5, 9, .34, dark, 14, 0, z, { sharp: true }); [0, 4.4, 8.6].forEach(y => B.box(.42, y ? .22 : .5, 17, dark, 14, y, 0, { sharp: true }));
  B.box(31, .5, 19, wall, 0, 9, 0, { sharp: true }); [-8, -2, 4, 10].forEach(x => { B.box(.5, .14, 15, BA.lamp, x, 8.88, 0, { sharp: true }) }); B.box(30, .06, .1, BA.acc, 0, .52, -7.95, { sharp: true }); B.box(.1, .06, 16, BA.acc, 13.75, .52, 0, { sharp: true });
  B.box(1.7, 1.25, 5, wood, 10.4, 0, 0); B.box(2, .16, 5.4, leather, 10.4, 1.25, 0); B.box(.1, .7, 4.4, brass, 9.52, .3, 0, { sharp: true }); B.box(.4, 3.2, 2.2, leather, 12.7, .6, 0, { r: .18 }); B.box(1.4, .35, 2.1, leather, 12.1, 1, 0, { r: .14 }); [-1.1, 1.1].forEach(z => B.box(1.3, .22, .24, leather, 12.1, 1.75, z, { r: .08 }));
  [-6, 6].forEach(z => { B.add(geoCyl(.55, .7, 1.3, 20), dark, 11.6, .65, z); B.add(geoCyl(.75, .75, .12, 20), brass, 11.6, 1.34, z) }); [0, 1, 2, 3, 4, 5].forEach(i => { const lv = i > 2 ? i > 4 ? 2 : 1 : 0, n = lv ? lv === 2 ? 0 : i - 3.5 : i - 1; B.box(.78, .26, .36, gold, 8.2, lv * .27, -5.7 + n * .42, { r: .05 }) });
  [[-8.5, -6.6], [7.2, -7], [-1.5, -7.1]].forEach(([x, z]) => { B.add(geoCyl(.55, .42, 1, 16), brass, x, .5, z); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + (i % 3) * .22; B.add(new T.SphereGeometry(.42, 8, 6), leaf, x + Math.cos(a) * r, 1.35 + i * .16, z + Math.sin(a) * r, a, 1, .8, 1) } }); B.done(BS);
  const gl = new T.MeshStandardMaterial({ color: 0xBFE2FF, transparent: true, opacity: .1, roughness: .05, metalness: .2, envMap: envTex, envMapIntensity: .7, depthWrite: false }); [[30, 0, -8.15, 0], [17, 13.95, 0, -Math.PI / 2]].forEach(([w, x, z, r]) => { const q = new T.Mesh(new T.PlaneGeometry(w, 9), gl); q.position.set(x, 4.5, z); q.rotation.y = r; q.renderOrder = 2; BS.add(q) });
  // golden bull and bear busts on the two pedestals
  [[-6, 1], [6, 0]].forEach(([z, bull]) => { const g = new T.Group(); g.position.set(11.6, 1.4, z); g.rotation.y = -Math.PI / 2; BS.add(g); part(.8, .8, .8, gold, 0, .1, 0, g, { r: .2 }); part(.46, .34, .3, gold, 0, .2, .5, g, { r: .1 }); [-1, 1].forEach(k => bull ? (part(.42, .14, .14, brass, k * .55, .75, .05, g), part(.14, .36, .14, brass, k * .74, .78, .05, g)) : mesh(new T.SphereGeometry(.17, 12, 8), gold, k * .34, .96, 0, g)) });
  // the city outside: towers get lower the higher you climb
  const wt = ctex(256, 256, g => { g.fillStyle = '#5B6A86'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) { g.fillStyle = shade('#8FA9CC', (Math.random() - .5) * .35); g.fillRect(q * 21.3 + 4, r * 16 + 4, 13, 9) } }), et = ctex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) if (Math.random() < .42) { g.fillStyle = pick(['#FFD79A', '#FFE9C4', '#BFE0FF', '#FFC46B']); g.fillRect(q * 21.3 + 4, r * 16 + 4, 13, 9) } });
  BA.tow = new T.MeshStandardMaterial({ map: wt, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 }); const C = new Batch(), city = BA.city = new T.Group(); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 74; i++) { const side = i % 5 < 3, d = 26 + rn() * 95, w = 7 + rn() * 9, h = 34 + rn() * 46, x = side ? -70 + rn() * 170 : 14 + d, z = side ? -8 - d : -80 + rn() * 130, g = new T.BoxGeometry(w, h, w), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 9, uv.getY(k) * h / 12); C.add(g, BA.tow, x, h / 2 - 44, z) } C.done(city, false); city.children.forEach(m => { m.receiveShadow = false }); BS.add(city);
  // the screen on the wall shows the rival's share price, it falls with every hit
  BA.cc = document.createElement('canvas'); BA.cc.width = 640; BA.cc.height = 300; BA.ct = new T.CanvasTexture(BA.cc); BA.ct.colorSpace = T.SRGBColorSpace; const sm = new T.MeshBasicMaterial({ map: BA.ct, toneMapped: false }); part(6.7, 3.4, .3, dark, 1.2, 2.55, -7.6, BS, { r: .1 }); const sc = new T.Mesh(new T.PlaneGeometry(6.35, 2.98), sm); sc.position.set(1.2, 4.25, -7.43); BS.add(sc);
  // things that fly: a coin as big as a table for the rival, a glowing ball for Energy
  BA.coin = new T.Group(); const cn = mesh(geoCyl(.95, .95, .26, 28), gold, 0, 0, 0, BA.coin), cr = mesh(new T.TorusGeometry(.9, .1, 8, 28), brass, 0, .13, 0, BA.coin); cr.rotation.x = Math.PI / 2; cn.castShadow = true; BA.coin.visible = false; BS.add(BA.coin);
  BA.shd = new T.Mesh(new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { o: { value: 0 } }, vertexShader: 'varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);y=position.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float o;varying vec3 n,e;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.6);float g=smoothstep(.93,1.,fract(y*7.))*.25;gl_FragColor=vec4(vec3(.35,.8,1.)*(f+g*.5+.03)*o,1.);}' })); BA.shd.scale.set(4.6, 3.7, 5.4); BA.shd.position.set(-3.6, 0, 0); BA.shd.visible = false; BS.add(BA.shd);
  // two guards of the rival at the desk
  BA.folk = [[8.4, -3.9, -1.35], [8.4, 4.6, -1.75]].map(([x, z, r], i) => { const a = makeAvatar({ key: 'guard' + i, look: 'shades', fit: 'suit', hair: i ? 'buzz' : 'side', hairc: HAIRC[5], skin: SKINS[i ? 3 : 1], shirt: '#1B1F2A', pants: '#1B1F2A', tie: '#1B1F2A' }); a.g.position.set(x, 0, z); a.g.rotation.y = r; BS.add(a.g); const b = blobShadow(.8); b.position.set(x, .02, z); BS.add(b); return a })
}
function arenaLook(f) {
  const [a, b, sc, sp, hs, hg, hp, wg, ac] = ZONES[zoneOf(f)]; BA.sky.uniforms.a.value.set(a); BA.sky.uniforms.b.value.set(b); BA.sky.uniforms.s.value = wg > .6 ? 1 : 0; BA.sun.color.set(sc); BA.hemi.color.set(hs); BA.hemi.groundColor.set(hg); BA.L = [sp, hp, 1.25]; BA.tow.emissiveIntensity = wg; BA.tow.color.set(wg > 1 ? 0x59657F : 0xffffff); BA.acc.color.set(ac); BA.acc.emissive.set(ac); BA.city.position.y = -Math.min(34, 1.15 * Math.min(f, 15) + .2 * f); BA.sun.castShadow = !lowGfx
}
function btChart(v) {
  const L = BT.price; if (v !== undefined) L.push(v); const g = BA.cc.getContext('2d'), W = 640, H = 300; g.fillStyle = '#070B16'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(120,160,220,.16)'; g.lineWidth = 2; for (let y = 90; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  g.font = '900 34px Overpass, Arial'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(BT.r.name.toUpperCase(), 22, 40, 400); const p = Math.round(L[L.length - 1] * 100); g.textAlign = 'right'; g.fillStyle = p < 50 ? '#FF4A5E' : '#37E07A'; g.fillText(p + '%', W - 22, 40);
  const n = Math.max(14, L.length), w = (W - 40) / n; for (let i = 1; i < L.length; i++) { const y0 = 84 + (1 - L[i - 1]) * 190, y1 = 84 + (1 - L[i]) * 190, dn = L[i] < L[i - 1]; g.fillStyle = dn ? '#FF4A5E' : '#37E07A'; g.fillRect(20 + i * w + w * .42, Math.min(y0, y1) - 9, w * .16, Math.abs(y1 - y0) + 18); g.fillRect(20 + i * w + w * .12, Math.min(y0, y1), w * .76, Math.max(6, Math.abs(y1 - y0))) } BA.ct.needsUpdate = true
}
function rivalAvatar(i) { const r = RIVALS[i], o = r[2]; return makeAvatar(Object.assign({ key: 'r' + i, gear: RGEAR[i], skin: SKINS[(i * 5 + 1) % 6], fit: 'suit', hair: 'side' }, o, { hairc: HAIRC[o.hairc === undefined ? i % 10 : o.hairc] })) }

/* ---------- start and end ---------- */
const HOME = [[-2.7, 0], [-3.5, 2.15], [-3.5, -2.15], [-4.9, 3.6], [-4.9, -3.6]], RX = 3.6, OHIT = .72, OLEN = 1.14, RHIT = .99;
const btEl = id => $('#bt' + id), btSay = (t, c) => { const e = btEl('C'); e.className = c || ''; e.innerHTML = t; void e.offsetWidth; e.classList.add('on'); BT.sayT = 1.1 }, btCap = v => '$' + fmt(Math.max(0, v) * 1000);
function btOpen(f, end) {
  if (cine || PU.on || BT.on || !ok3d) return; const keys = towerTeam(); if (!keys.length) { toast('Hire a worker first', 'pink'); return } closePanel(); hideLoot(); $('#hugo').hidden = true; stopAct(pAv); P.vx = P.vz = 0;
  cine = { cp: new T.Vector3(), lp: new T.Vector3(), cut: false, drift: 0, hold: true, battle: true }; app.classList.add('cine', 'fighting'); $('#bt').hidden = false; Object.assign(BT, { on: true, end: !!end, run: { n: 0, cash: 0, items: {} }, farm: 0, hpK: 1, autoT: -1, from: Math.max(0, f - 1), keys, tap: 0 }); btAwake(true); btShut(f)
}
const btGo = f => { BT.from = BT.f; BT.keys = towerTeam(); BT.autoT = -1; btShut(f) };
// AUTO: the team plays alone. Phones keep the screen on while it runs
let awake = null; function btAwake(on) { try { if (on && st.tower.auto && !awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (!BT.on || !st.tower.auto) l.release(); else { awake = l; l.addEventListener('release', () => { if (awake === l) awake = null }) } }, () => 0); else if (awake && !(on && st.tower.auto)) { awake.release(); awake = null } } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && BT.on) btAwake(true) });
function btAutoUI() { const b = btEl('U'), on = !!st.tower.auto; b.setAttribute('aria-pressed', on); b.textContent = on ? 'AUTO on' : 'AUTO off' }
function btAuto() { st.tower.auto = !st.tower.auto; SFX.click(); btAutoUI(); btAwake(true); if (!st.tower.auto) { BT.autoT = -1; btCount() } else if (!btEl('R').hidden) BT.autoT = 4; save() }
// what comes next when nobody taps
function btNextUp() {
  if (BT.end) return BT.won ? BT.f + 1 : endStart(); if (BT.won) { if (BT.first) return BT.f < MAXF ? BT.f + 1 : BT.f; BT.farm++; if (BT.farm >= 10 && st.tower.f < MAXF) { BT.farm = 0; return st.tower.f + 1 } return BT.f } return st.tower.f || 1
}
function btRunOn() { const f = btNextUp(); if (BT.end && !BT.won) { BT.run = { n: 0, cash: 0, items: {} }; BT.hpK = 1 } btGo(f) }
const btCount = () => { const e = $('#btcd'); if (e) e.textContent = BT.autoT > 0 ? 'AUTO goes on in ' + Math.ceil(BT.autoT) : '' };
function btShut(f) { btEl('R').hidden = true; $('#bt').classList.remove('done'); BT.f = f; btPh('shut'); btEl('D').classList.add('shut'); btEl('Dn').textContent = BT.from || 'L'; SFX.clunk(1) }
function btPh(p) { BT.ph = p; BT.t = 0; BT.did = {} }
const btOnce = (k, at, f) => { if (BT.t >= at && !BT.did[k]) { BT.did[k] = 1; f() } };
function btClear() { if (BT.team) BT.team.forEach(m => { BS.remove(m.av.g, m.sh); dropAvatar(m.av); m.sh.geometry.dispose(); m.sh.material.dispose() }); if (BT.riv) { BS.remove(BT.riv.av.g, BT.riv.sh); dropAvatar(BT.riv.av); BT.riv.sh.geometry.dispose(); BT.riv.sh.material.dispose() } BT.team = BT.riv = null; if (BF) BF.clear() }
function btSetup() {
  if (!BS) buildArena(); btClear(); const r = BT.r = rivalAt(BT.f, BT.end); arenaLook(BT.f);
  BT.team = BT.keys.map((k, i) => { const { u } = parseK(k), av = workerAvatar(k), sh = blobShadow(.8); BS.add(av.g, sh); const m = { k, u, av, sh, hx: HOME[i][0], hz: HOME[i][1], pw: power(k), sec: u.sec, x: HOME[i][0], y: 0, z: HOME[i][1], ry: Math.PI / 2, a: null, kn: 0 }; av.g.rotation.y = m.ry; return m });
  const sc = r.big ? 2.2 : 1.85, av = rivalAvatar(r.i), sh = blobShadow(1.5); av.g.scale.setScalar(sc); BS.add(av.g, sh); BT.riv = { av, sh, sc, x: RX, y: 0, kn: 0, vk: 0, h: 3 * sc }; av.g.rotation.y = -Math.PI / 2; av.g.position.set(RX, 0, 0);
  const sum = BT.team.reduce((s, m) => s + m.pw, 0); Object.assign(BT, { sum, hp: sum * 4, hpM: sum * 4, rp: r.pw * (r.big ? 7.4 : 6.6), rpM: r.pw * (r.big ? 7.4 : 6.6), sup: 0, sh: 0, ord: 0, rn: 0, hs: 0, slow: 1, dim: 0, kick: 0, price: [1], tapAt: -9, grade: 0, want: false, combo: 0, best: 0, hits: 0, sayT: 0, cx: 0, lite: null });
  BT.cp = null; btChart(); btEl('N').textContent = r.name; btEl('S').style.setProperty('--sc', TSEC[r.sec]); btEl('Sec').innerHTML = secTag(r.sec, true); BT.hp = BT.hpM * Math.min(1, BT.hpK); btEl('F').textContent = BT.end ? 'Wave ' + BT.f + (st.tower.e ? ', best ' + st.tower.e : '') : 'Floor ' + BT.f + ' of ' + MAXF; btAutoUI(); btBars(true); btEl('H').textContent = ''; btEl('O').className = ''; btEl('G').className = ''; btEl('Gt').textContent = '…';
  view.scene = BS; view.cam = BC; btCam(1); updBattle0(.016); try { drawFrame(); keepShaders() } catch (e) { oops('battle picture', e) }
}
function btLeave() { if (!BT.on || BT.ph === 'leave') return; btEl('R').hidden = true; btPh('leave'); btEl('D').classList.add('shut'); btEl('Dn').textContent = 'L'; SFX.clunk(0) }
function btEnd() {
  btClear(); view.scene = view.cam = null; cine = null; BT.on = false; BT.ph = ''; app.classList.remove('cine', 'fighting'); btAwake(false); if (BT.end && BT.run.n) toast(`Endless run: ${BT.run.n} wave${BT.run.n > 1 ? 's' : ''}, +$${fmt(BT.run.cash)}`, 'gold'); applySky(); drawAll(); save(); setTimeout(() => { btEl('D').classList.remove('shut') }, 30); setTimeout(() => { if (!BT.on) $('#bt').hidden = true }, 520)
}

/* ---------- taps ---------- */
function btTap() {
  if (!BT.on) return; const own = BT.ph === 'own', rv = BT.ph === 'riv'; if (BT.ph === 'intro' && BT.t > .35) { BT.t = Math.max(BT.t, BT.introT - .3); return } if (!own && !rv) return;
  if (BT.grade) return; const d = BT.t - (own ? OHIT : BT.rhit); if (d < -.44 || d > .14) return; const a = Math.abs(d); BT.grade = a < .075 ? 3 : a < .17 ? 2 : 1; btEl('G').classList.add('hit'); setTimeout(() => btEl('G').classList.remove('hit'), 120);
  if (own && d > 0 && BT.did.hit && BT.grade > 1) btStrike(BT.cur, true) // a tap just after the hit still counts, the rest of the damage follows at once
  if (BT.grade === 1) { btWord(d < 0 ? 'EARLY' : 'LATE', '#B7C4D6'); BT.combo = 0; SFX.no() }
}
function btAll() { if (BT.on && BT.sup >= 1 && !BT.want && BT.ph !== 'win' && BT.ph !== 'lose') { BT.want = true; SFX.lvl(); btEl('S').classList.add('go') } }
/* ---------- numbers and bars ---------- */
const bV = new T.Vector3();
function btAt(x, y, z) { bV.set(x, y, z).project(BC); return [(bV.x * .5 + .5) * app.clientWidth, (.5 - bV.y * .5) * app.clientHeight] }
function btNum(t, x, y, z, c, big) { const [a, b] = btAt(x, y, z), d = document.createElement('b'); d.textContent = t; d.style.cssText = `left:${Math.round(clamp(a + rnd(-14, 14), 40, app.clientWidth - 40))}px;top:${Math.round(Math.max(92 * parseFloat(app.style.getPropertyValue('--k') || 1), b))}px;color:${c}`; if (big) d.className = 'big'; const p = btEl('P'); p.appendChild(d); while (p.children.length > 9) p.firstChild.remove(); setTimeout(() => d.remove(), 950) }
function btWord(t, c) { btSay(`<b style="color:${c}">${t}</b>`, 'w') }
function btBars(now) {
  const q = (id, v) => { const e = btEl(id), s = 'scaleX(' + clamp(v, 0, 1).toFixed(3) + ')'; if (e.style.transform !== s) e.style.transform = s }; q('A', BT.hp / BT.hpM); q('B', BT.rp / BT.rpM); if (now) { q('A2', 1); q('B2', 1) } else { q('A2', BT.hp / BT.hpM); q('B2', BT.rp / BT.rpM) } q('E', BT.sup); const a = btCap(BT.hp), b = btCap(BT.rp); if (btEl('An').textContent !== a) btEl('An').textContent = a; if (btEl('Bn').textContent !== b) btEl('Bn').textContent = b; const s = btEl('S'), on = BT.sup >= 1; if (s.classList.contains('on') !== on) s.classList.toggle('on', on)
}
/* ---------- hits ---------- */
const KIND = { Finance: 'swing', 'Real estate': 'slam', Tech: 'cast', Energy: 'cast', Leisure: 'spin', All: 'slam' };
const btChest = () => new T.Vector3(BT.riv.x - .75 * BT.riv.sc, BT.riv.h * .52, .5);
function btStop(t) { BT.hs = Math.max(BT.hs, RM ? 0 : t) }
// one of your people hits. extra: the tap came just after the hit, add only what the tap is worth
function btStrike(m, extra) {
  const g = BT.grade, q0 = st.tower.auto ? 1 : .8, q = [q0, .8, 1.25, 1.6][g] * (g === 3 && m.sec === 'Finance' ? 1.2 : 1), str = secMul(m.sec, BT.r.sec), dmg = m.pw * str * (extra ? q - q0 : q) * rnd(.96, 1.04), p = btChest(), c = TSEC[m.sec], P_ = extra ? .5 : [.6, .6, .85, 1.15][g] + (str > 1 ? .12 : 0);
  if (!extra) {
    if (m.sec === 'Finance') { BF.slash(p, '#FFE27A', 2.1 * P_, rnd(-.9, -.3)); BF.cubes(p, '#FFC928', 10, P_) } if (m.sec === 'Leisure') BF.slash(p, '#FF9CC2', 2.2 * P_, rnd(.3, .9));
    if (m.sec === 'Tech') { const h = new T.Vector3(m.x + 1, 2, m.z); BF.bolt(h, p, '#7CE8FF', .9); BF.bolt(h, p, '#FFFFFF', .5, { d: .04 }) } if (m.sec === 'Real estate' || m.sec === 'All') { BF.ring(new T.Vector3(p.x, .06, .4), c, 4.2, { o: 2, l: .5 }); BF.smoke(new T.Vector3(p.x, .3, .8), 0xB7A894, 6, 1.1); BF.cubes(p, '#C96A3A', 12, 1) }
  }
  BF.hit(p, c, P_, { ground: 0, c2: m.sec === 'Finance' ? '#FFC928' : c }); btHurt(dmg, P_, str > 1, g === 3); if (extra) return;
  if (m.sec === 'Leisure') { const h = Math.min(BT.hpM - BT.hp, BT.hpM * (g > 1 ? .035 : .02)); if (h > 0) { BT.hp += h; BT.team.forEach(o => BF.rise(new T.Vector3(o.x, .3, o.z), '#6CF08A', 4, .6)); btNum('+' + btCap(h), -4, 3.4, 0, '#7CF59A') } }
  if (m.sec === 'Tech') BT.sh = Math.min(.5, BT.sh + (g > 1 ? .25 : .12)); if (m.sec === 'Real estate') BT.sh = Math.min(.5, BT.sh + (g > 1 ? .28 : .14)); if (!g && st.tower.auto) BT.sup = Math.min(1, BT.sup + .05);
  if (g > 1) { BT.sup = Math.min(1, BT.sup + (g === 3 ? .16 : .1) + (m.sec === 'Energy' ? .07 : 0)); BT.combo++; BT.best = Math.max(BT.best, BT.combo); BT.hits++ } if (g === 3) btWord('PERFECT' + (BT.combo > 2 ? ' ×' + BT.combo : ''), '#FFE14A'); else if (g === 2) btWord('GOOD', '#8CF06A')
}
function btHurt(dmg, P_, str, crit) {
  const R_ = BT.riv, p = btChest(); BT.rp = Math.max(0, BT.rp - dmg); R_.vk += 5.5 * P_; R_.av.squash = Math.max(R_.av.squash, .1 + .1 * P_); if (BT.ph !== 'riv') playAct(R_.av, 'ouch', { full: true, sp: 1.15, fade: .06 }); R_.av.mood = 'wow'; R_.av.moodT = .6;
  btNum('-' + btCap(dmg), p.x + .4, R_.h * .86, 0, str ? '#FFD24A' : '#FFFFFF', crit || P_ > 1.2); btStop(P_ > 1.4 ? .16 : P_ > 1 ? .1 : .05); BSH.add(.2 + .28 * P_); BT.kick = Math.max(BT.kick, .5 * P_); btChart(BT.rp / BT.rpM);
  noise(.12, 700 + 500 * P_, .3, 'lowpass'); tone(170, .16, 'square', .07, 0, 60); tone(90, .22, 'sine', .3 * Math.min(1.2, P_), 0, 38); if (crit) { tone(1320, .3, 'triangle', .08, .02); tone(1980, .35, 'sine', .05, .06) } if (str && !BT.did.str) { BT.did.str = 1; btNum('STRONG', p.x - .3, R_.h * 1.02, 0, '#FFD24A') }
  if (BT.rp <= 0 && BT.ph !== 'win') btWin()
}
function btGuard(dmg, big) {
  const g = BT.grade, sv = BT.sh, k = g === 3 ? .12 : g === 2 ? .42 : !g && st.tower.auto ? .75 : 1, d = dmg * k * (1 - sv); BT.sh = 0; BA.shd.userData.t = sv > 0 || g > 1 ? .5 : 0; const c = g === 3 ? '#7CE8FF' : g === 2 ? '#8CB8FF' : '#FF4A3C', mid = new T.Vector3(-2.2, 1.7, .3);
  BF.hit(mid, c, g > 1 ? .9 : big ? 1.6 : 1.15, { ground: 0 }); if (g < 2) BF.smoke(new T.Vector3(-3, .3, .5), 0x9A8F88, 7, 1.3); BT.hp = Math.max(0, BT.hp - d); BSH.add(g > 1 ? .28 : big ? .85 : .6); btStop(g === 3 ? .12 : g === 2 ? .05 : .1); BT.kick = .5;
  BT.team.forEach((m, i) => { m.kn = g === 3 ? .15 : g === 2 ? .5 : big ? 2 : 1.2; if (g > 1) playAct(m.av, 'blockp', { full: true, from: .1, sp: 1, fade: .04 }); else playAct(m.av, 'ouch', { full: true, sp: .85, fade: .05 }); m.av.squash = .16; m.av.mood = g > 1 ? 'focus' : 'sad'; m.av.moodT = .9 });
  if (g > 1) { tone(g === 3 ? 1046 : 660, .25, 'triangle', .12); noise(.08, 3600, .25, 'highpass'); BT.combo++; BT.best = Math.max(BT.best, BT.combo); BT.hits++; BT.sup = Math.min(1, BT.sup + (g === 3 ? .14 : .08)) } else { noise(.35, 420, .4, 'lowpass'); tone(80, .4, 'sine', .4, 0, 30); BT.combo = 0 }
  if (d > 0) btNum('-' + btCap(d), -3.2, 3.6, .5, '#FF7A6B', k === 1); if (g === 3) { btWord('PERFECT BLOCK', '#7CE8FF'); BT.lite = .16 } else if (g === 2) btWord('BLOCKED', '#A9CCFF'); else if (sv > 0) btWord('SHIELD', '#7CD8FF');
  if (BT.hp <= 0) btLose()
}
function btWin() {
  BT.face = app.clientHeight > app.clientWidth ? .5 : .75; const f = BT.f, R_ = BT.riv, p = btChest(); btPh('win'); btEl('O').className = ''; btStop(.17); BT.slow = .24; BSH.add(1); BT.kick = 1.3; BF.hit(p, '#FFD24A', 2, { ground: 0 }); BF.ring(p, '#FFFFFF', 7, { l: .6 }); for (let i = 0; i < 3; i++) BF.cubes(p, ['#FFC928', '#FFE27A', '#37E07A'][i], 14, 1.5, { d: i * .05 }); playAct(R_.av, 'ko', { full: true, fade: .08 }); R_.ko = true; BA.coin.visible = false; SFX.boom(); $('#flash').classList.contains('on') || fadeFlash();
  const first = !BT.end && f > st.tower.f, l = BT.end ? endLoot(f) : first ? towerLoot(f) : reLoot(f); BT.loot = l; BT.first = first; BT.won = true; BT.hpK = BT.end ? BT.hp / BT.hpM + .35 : 1; if (first) { st.tower.f = f; passXP(25) } st.tower.w++; btEl('H').textContent = ''; BT.cash = giveLoot(l);
  if (BT.end) { BT.rec = f > st.tower.e; st.tower.e = Math.max(st.tower.e, f); const q = BT.run; q.n++; q.cash += BT.cash; Object.keys(l.items).forEach(k => { q.items[k] = (q.items[k] || 0) + l.items[k] }) } checkAch(); save()
}
function btLose() { btPh('lose'); BT.won = false; btEl('H').textContent = ''; btEl('O').className = ''; BT.slow = .5; BA.coin.visible = false; SFX.dark(); BT.team.forEach(m => { playAct(m.av, 'ko', { full: true, sp: 1.1, fade: .1 }); m.ko = true; m.av.mood = 'sad'; m.av.moodT = 9 }) }
function btResult(win) {
  const r = BT.r, e = btEl('R'), left = Math.round(BT.rp / BT.rpM * 100), weak = Object.keys(BEATS).find(k => BEATS[k] === r.sec), nx = BT.f + 1;
  const cd = '<p id="btcd" class="cd"></p>'; if (BT.end) e.innerHTML = `<h2${BT.run.n ? '' : ' class="no"'}>${BT.run.n ? 'You reached wave ' + BT.f : esc(r.name) + ' wins'}</h2><p>${BT.run.n && st.tower.e === BT.f - 1 && BT.rec ? '<b>New record!</b> ' : 'Record: wave ' + st.tower.e + '. '}${BT.run.n} rival${BT.run.n === 1 ? '' : 's'} beaten in this run.</p>${BT.run.n ? `<div class="lts">${lootHTML(BT.run, BT.run.cash)}</div>` : ''}${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button><button class="btn lime" data-b="on">New run</button></div>`;
  else e.innerHTML = win ? `<h2>${BT.first ? (BT.f === MAXF ? 'Top of the tower!' : 'Floor ' + BT.f + ' cleared') : 'Floor ' + BT.f + ' beaten again'}</h2><p>${BT.first && BT.f === ENDF ? '<b>Endless mode is open now!</b>' : esc(r.name) + ' is broke.' + (BT.best > 2 ? ' Best combo ×' + BT.best + '.' : '')}</p><div class="lts">${lootHTML(BT.loot, BT.cash)}</div>${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button>${BT.first && nx <= MAXF ? `<button class="btn lime" data-b="next">Up to floor ${nx}</button>` : '<button class="btn lime" data-b="again">Fight again</button>'}</div>`
    : `<h2 class="no">${esc(r.name)} wins</h2><p>${left}% of the capital was left. ${BT.hits < 6 ? 'Tap when the ring closes: it hits up to twice as hard and blocks damage.' : `${weak} workers are strong here. Rarer workers, stars and Gold, Diamond or Rainbow make your 5 stronger.`}</p>${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button>${st.tower.f && BT.f > st.tower.f ? `<button class="btn aqua" data-b="farm">Farm ${st.tower.f}</button>` : ''}<button class="btn lime" data-b="again">Try again</button></div>`;
  e.hidden = false; BT.autoT = st.tower.auto ? (win ? 3 : 5) : -1; btCount(); $('#bt').classList.add('done'); if (win) { SFX.fan(); setTimeout(() => SFX.coin(), 350) }
}

/* ---------- every frame ---------- */
function btRing(k, col, x, y, z) { // the closing ring: on the target and around the button
  const e = btEl('O'), b = btEl('Gr'); if (k === null) { if (e.className) { e.className = ''; b.style.opacity = 0 } return } const [a, c] = btAt(x, y, z), s = 1 + 1.7 * clamp(1 - k, 0, 1); if (e.className !== 'on ' + col) { e.className = 'on ' + col; b.style.opacity = 1; btEl('G').className = col } e.style.transform = `translate(${a.toFixed(1)}px,${c.toFixed(1)}px)`; e.firstChild.style.transform = `scale(${s.toFixed(3)})`; b.style.transform = `scale(${(1 + .75 * clamp(1 - k, 0, 1)).toFixed(3)})`
}
function btMove(m, i, dt) { // where one of your people is, from their own attack clock
  const a = m.a; let x = m.hx, z = m.hz, y = 0, mode = 'idle', sp = 0, spin = 0; m.kn = Math.max(0, m.kn - dt * 5); x -= m.kn * .5;
  if (a) {
    a.t += dt; const t = a.t, tx = BT.riv.x - 1.15 * BT.riv.sc - .45, tz = m.hz * .18 + .25, k = a.kind;
    if (k === 'cast') { const q = smooth(t / .3) * (1 - smooth((t - .9) / .3)); x += 1 * q } else {
      const jump = k === 'slam', p = clamp((t - (jump ? .2 : 0)) / (jump ? .46 : .42), 0, 1), b = clamp((t - .94) / .36, 0, 1), q = (jump ? p : ease01(p)) * (1 - ease01(b)); x = lerp(m.hx, tx, q); z = lerp(m.hz, tz, q); if (jump) y = Math.sin(p * Math.PI) * 2.9; if (b > 0) y = Math.sin(b * Math.PI) * 1.1; if (!jump && p > 0 && p < 1) { mode = 'walk'; sp = 9.5 } if (k === 'spin') spin = smooth((t - .4) / .42) * TAU
    }
    if (t >= 1.32) m.a = null
  }
  m.x = x; m.y = y; m.z = z; const g = m.av.g; g.position.set(x, y, z); if (BT.ph === 'win' && BT.t > .7) m.ry = lerp(m.ry, BT.face, 1 - Math.exp(-dt * 5)); g.rotation.y = m.ry - spin + (m.hz * .06); if (!m.ko) { if (!m.a && !m.av.A.act && BT.ph !== 'win' && BT.ph !== 'intro') playAct(m.av, 'guard', { full: true, loop: 1e9, sp: 1 + i * .05, fade: .2 }) } else if (m.av.A.act && m.av.A.act.name === 'ko' && m.av.A.act.t > 1.45) m.av.A.act.sp = 0;
  animAvatar(m.av, dt, mode, sp, 0); m.sh.position.set(x, .02, z); m.sh.material.opacity = clamp(1 - y * .22, .25, 1) * (lowGfx ? 1 : .55)
}
function updBattle0(dt) { // everything that moves in the scene
  BT.team.forEach((m, i) => btMove(m, i, dt)); const R_ = BT.riv, av = R_.av, a = av.A.act; R_.vk -= R_.kn * 60 * dt; R_.vk *= Math.exp(-9 * dt); R_.kn = clamp(R_.kn + R_.vk * dt, -.4, 1.4); R_.x = RX + R_.kn; av.g.position.set(R_.x, R_.y, 0);
  if (R_.ko) { if (a && a.name === 'ko' && a.t > 1.45) a.sp = 0 } else if (!a && BT.ph !== 'intro' && BT.ph !== 'lose') playAct(av, 'guard', { full: true, loop: 1e9, sp: .8, fade: .25 }); animAvatar(av, dt, 'idle', 0, 0); R_.sh.position.set(R_.x, .021, 0); R_.sh.material.opacity = lowGfx ? 1 : .55;
  BA.folk.forEach(f => animAvatar(f, dt, 'idle', 0, 0)); const s = BA.shd, u = s.userData; if (u.t > 0) { u.t -= dt; s.visible = true; s.material.uniforms.o.value = 1.7 * clamp(u.t / .5, 0, 1); s.scale.set(4.6 + (.5 - u.t), 3.7 + (.5 - u.t), 5.4 + (.5 - u.t)) } else s.visible = BT.sh > 0 && BT.ph !== 'win' && BT.ph !== 'lose', s.visible && (s.material.uniforms.o.value = .34 + Math.sin(clock * 5) * .08);
  const d = 1 - BT.dim * .55; BA.sun.intensity = BA.L[0] * d; BA.hemi.intensity = BA.L[1] * d; BA.fill.intensity = BA.L[2] * d; BF.update(dt)
}
const bP = new T.Vector3(), bL = new T.Vector3(), bA = new T.Vector3();
function btCam(k) {
  const por = app.clientHeight > app.clientWidth, R_ = BT.riv, big = BT.r.big ? 1 : 0; let f = por ? 56 : 40; if (por) { bP.set(-13.6, 7.4, 4.2); bL.set(1.6, 2.5 + big * .3, -.1) } else { bP.set(-7.6 - big * .5, 4.4, 10 + big * .7); bL.set(.55, 2.35 + big * .35, -.4) }
  if (BT.ph === 'intro') { const t = BT.t, p = ease01(clamp((t - BT.introT + .95) / .95, 0, 1)), e = clamp(t / (BT.introT - .6), 0, 1); bA.set(R_.x - (por ? 5.6 : 4.4) + e * .5, .9 + e * .35, por ? 1.6 : 2.7 - e * .6); bP.lerpVectors(bA, bP, p); bA.set(R_.x, R_.h * .62, 0); bL.lerpVectors(bA, bL, p); k = 1 }
  else if (BT.ph === 'win') { const e = ease01(clamp(BT.t / .5, 0, 1)); bA.set(R_.x - 5.4, 2.4, por ? 3 : 6.4); bP.lerp(bA, e * .62); bA.set(R_.x + .6, 1.3, 0); bL.lerp(bA, e * .7); if (BT.t > .75) { const q = ease01(clamp((BT.t - .75) / .8, 0, 1)); if (por) bA.set(-.4, 3.6, 9.6); else bA.set(1.6, 2.5, 8.6); bP.lerp(bA, q); if (por) bA.set(-3.7, .4, 0); else bA.set(-.9, 1.7, -.4); bL.lerp(bA, q) } }
  else { const c = BT.cx; bP.x += c * .9; bP.z -= Math.abs(c) * .5; bL.x += c * 1.1; if (BT.dim) { bP.lerp(bL, .12 * BT.dim) } }
  if (!BT.cp) { BT.cp = bP.clone(); BT.cl = bL.clone(); BT.fv = f } BT.cp.lerp(bP, k); BT.cl.lerp(bL, k); BT.fv = lerp(BT.fv, f - BT.kick * 5, Math.min(1, k * 2.5)); BC.position.copy(BT.cp); BC.lookAt(BT.cl); if (Math.abs(BC.fov - BT.fv) > .01) { BC.fov = BT.fv; BC.updateProjectionMatrix() }
}
function updBattle(dt0) {
  if (!BT.on) return; const ph = BT.ph;
  if (ph === 'shut') { BT.t += dt0; if (BT.t > .5) { btSetup(); btPh('count') } return }
  if (ph === 'count') { BT.t += dt0; const n = Math.round(lerp(BT.from, BT.f, ease01(clamp(BT.t / .65, 0, 1)))); if (String(n || 'L') !== btEl('Dn').textContent) { btEl('Dn').textContent = n || 'L'; SFX.tick(n) } if (BT.t > .8) { BT.introT = BT.from === BT.f || (BT.from && (st.tower.auto || BT.end)) ? 1.2 : 2.5; BT.from = BT.f; btPh('intro'); btEl('D').classList.remove('shut'); SFX.ding() } return }
  if (ph === 'leave') { BT.t += dt0; if (BT.t > .5) btEnd(); return }
  let dt = dt0; if (BT.hs > 0) { BT.hs -= dt0; dt = dt0 * .05 } else dt = dt0 * BT.slow; BT.t += dt; const t = BT.t, R_ = BT.riv; BT.kick = Math.max(0, BT.kick - dt0 * 3.2); if (BT.sayT > 0) { BT.sayT -= dt0; if (BT.sayT <= 0) btEl('C').classList.remove('on') }
  let cx = 0, dim = 0;
  if (ph === 'intro') {
    btOnce('n', .1, () => { btEl('C').className = ''; btEl('C').innerHTML = `<small>${BT.end ? 'Wave ' : 'Floor '}${BT.f}</small><b>${esc(BT.r.name)}</b><i>${esc(BT.r.say)}</i>`; btEl('C').className = 'n on'; BT.sayT = BT.introT - .5; playAct(R_.av, BT.r.big ? 'power' : 'bossy', { full: true, loop: BT.introT - .5, fade: .3 }); if (BT.introT > 2) { SFX.gong(0); R_.av.mood = 'talk'; R_.av.moodT = 1.3 } });
    if (BT.introT > 2) btOnce('st', .55, () => { BSH.add(BT.r.big ? .7 : .35); BF.ring(new T.Vector3(R_.x, .06, 0), TSEC[BT.r.sec], 5, { o: 2, l: .6 }); BF.smoke(new T.Vector3(R_.x - .5, .2, .8), 0xA9AEBB, 6, 1.4); noise(.4, 300, .4, 'lowpass') });
    btOnce('c', BT.introT - .8, () => BT.team.forEach((m, i) => { if (i % 2 === 0) playAct(m.av, 'power', { full: true, loop: .7, fade: .15 }) })); if (t >= BT.introT) { btSay('<b>GO!</b>', 'w'); SFX.bell(); btNext() }
  }
  if (ph === 'own') {
    const m = BT.cur; cx = .75; btOnce('s', 0, () => { const kd = KIND[m.sec]; m.a = { t: 0, kind: kd } }); const cl = { swing: ['swing', .475], slam: ['slam', .5], cast: ['cast', .5], spin: ['swing', .475] }[KIND[m.sec]]; btOnce('p', OHIT - cl[1], () => playAct(m.av, cl[0], { full: true, fade: .08 }));
    if (KIND[m.sec] === 'cast') btOnce('ch', .16, () => BF.charge(new T.Vector3(m.x + 1.3, 1.9, m.z), TSEC[m.sec], .45, 14, 1.6)); if (m.sec === 'Energy') btOnce('orb', OHIT - .17, () => { const a = new T.Vector3(m.x + 1.6, 2, m.z); BF.add({ k: FK.glow, p: a, to: btChest(), c: '#FFD24A', s0: 1.1, s1: .8, l: .17, fo: .95, b: 1.6 }); BF.add({ k: FK.core, p: a, to: btChest(), c: '#FFF3C0', s0: .6, s1: .5, l: .17, add: 0, fo: .95 }) });
    if (t < OHIT + .05) { const p = btChest(); btRing(clamp((t - .06) / (OHIT - .06), 0, 1), 'own', p.x + .5, R_.h * .55, .2) } else btRing(null); btOnce('hit', OHIT, () => { btStrike(m); }); if (BT.ph === 'own' && t >= OLEN) btNext()
  }
  if (ph === 'riv') {
    const big = BT.bigA, H = BT.rhit; cx = -.55; dim = big ? smooth(t / .4) * (1 - smooth((t - H) / .25)) * .75 : 0; const thr = BT.rk === 1;
    btOnce('s', 0, () => { const sp = RHIT / H; playAct(R_.av, thr ? 'rthrow' : 'rslam', { full: true, sp, fade: .12 }); R_.av.mood = 'focus'; R_.av.moodT = H; if (big) { btSay('<b style="color:#FF5A48">BIG ATTACK</b>', 'w'); SFX.riser() } else tone(150, .5, 'sawtooth', .05, 0, 320); BF.charge(new T.Vector3(R_.x - .5, R_.h * .95, .3), '#FF4A3C', H * .8, big ? 26 : 14, big ? 3.4 : 2.3) }); BA.glow.intensity = 40 * smooth(t / (H * .8)) * (1 - smooth((t - H) / .15)) * (big ? 1.7 : 1);
    if (thr) { const q = clamp((t - H + .24) / .24, 0, 1), c = BA.coin; c.visible = t > H - .66 && t < H; if (q <= 0) c.position.set(R_.x + .3, R_.h * 1.12, .7); else c.position.set(lerp(R_.x + .3, -2.4, q), lerp(R_.h * 1.12, 1.7, q) + Math.sin(q * Math.PI) * .6, lerp(.7, .3, q)); c.rotation.set(t * 9, 0, t * 5); c.scale.setScalar(clamp((t - H + .66) / .2, .01, 1) * (big ? 1.7 : 1.1)) }
    else { R_.y = Math.sin(clamp((t - H + .42) / .42, 0, 1) * Math.PI) * (big ? 1.6 : .8); btOnce('w', H - .03, () => { for (let i = 0; i < 4; i++) BF.ring(new T.Vector3(R_.x - 1.4 - i * 1.25, .07, .2), i % 2 ? '#FFB08A' : '#FF5A48', 3 + i * .5, { o: 2, l: .36, d: i * .035 }); BF.smoke(new T.Vector3(R_.x - 1.5, .2, .6), 0xA39A94, 8, 1.4) }) }
    if (t < H + .05) btRing(clamp((t - H + .95) / .95, 0, 1), 'blk', -3.3, 1.9, .3); else btRing(null); btOnce('hit', H + .065, () => { btGuard(BT.r.pw * .52 * (1 + .13 * (BT.rn - 1)) * (big ? 1.7 : 1) * rnd(.96, 1.04), big) }); if (BT.lite) btOnce('ctr', H + .2, () => { const w = BT.lite; BT.lite = null; const p = btChest(); BF.bolt(new T.Vector3(-2, 1.8, .3), p, '#7CE8FF', 1); BF.hit(p, '#7CE8FF', .7); btHurt(BT.sum * w * 1.6, .7) }); if (BT.ph === 'riv' && t >= H + .55) { R_.y = 0; BA.glow.intensity = 0; btNext() }
  }
  if (ph === 'sup') {
    dim = smooth(t / .25) * (1 - smooth((t - 1.75) / .3)); cx = .6; btOnce('s', 0, () => { btSay('<b style="color:#FFD24A">ALL IN!</b>', 'w hu'); SFX.riser(); BT.team.forEach(m => { playAct(m.av, 'power', { full: true, loop: .5, fade: .1 }); BF.charge(new T.Vector3(m.x, 1.8, m.z), TSEC[m.sec], .5, 9, 1.8) }) });
    BT.team.forEach((m, i) => { const at = .55 + i * .13; btOnce('j' + i, at, () => { m.a = { t: .2, kind: 'slam' }; playAct(m.av, 'slam', { full: true, from: .2, fade: .06 }) }); btOnce('h' + i, at + .46, () => { const p = btChest(), c = TSEC[m.sec], last = i === BT.team.length - 1, d = m.pw * secMul(m.sec, BT.r.sec) * 1.7; p.x += rnd(-.4, .4); p.y += rnd(-.9, .9); BF.hit(p, c, last ? 2 : .85, { ground: 0 }); BF.slash(p, c, last ? 3.6 : 2, rnd(-1.5, 1.5)); if (BT.ph === 'sup') btHurt(d, last ? 1.9 : .75, false, last) }) }); if (BT.ph === 'sup' && t >= .55 + BT.team.length * .13 + 1.05) btNext()
  }
  if (ph === 'win') {
    if (t > .32) BT.slow = 1; btOnce('d', .62, () => { BSH.add(.6); BF.smoke(new T.Vector3(R_.x + 1, .2, .6), 0xA9AEBB, 10, 1.8); BF.ring(new T.Vector3(R_.x + 1, .06, 0), '#FFFFFF', 6, { o: 2, l: .6 }); noise(.4, 260, .5, 'lowpass') }); btOnce('ch', .7, () => { BT.team.forEach((m, i) => { m.a = null; stopAct(m.av); playAct(m.av, ['cheer', 'raise', 'cheer', 'dance', 'cheer'][i], { full: true, loop: 60, fade: .2 }); m.av.mood = 'happy'; m.av.moodT = 60 }) });
    for (let i = 0; i < 5; i++) btOnce('co' + i, .8 + i * .22, () => BF.cubes(new T.Vector3(rnd(-6, -1), 6.5, rnd(-2, 2)), pick(['#FFC928', '#FF5C93', '#37E07A', '#38BDF8']), 14, 1, { g: 5, l: 1.7 })); if (BT.end) btOnce('r', 1.9, () => btGo(BT.f + 1)); else btOnce('r', 1.75, () => btResult(true)); if (BT.end && BT.ph === 'win') btOnce('lt', .75, () => btSay(`<b style="color:#FFD24A">+$${fmt(BT.cash)}</b>${Object.keys(BT.loot.items).map(k => icon(k)).join('')}`, 'w lo'))
  }
  if (ph === 'lose') { if (t > .4) BT.slow = 1; btOnce('l', .5, () => { stopAct(R_.av); playAct(R_.av, 'cheer', { full: true, loop: 3.4, fade: .2 }); R_.av.mood = 'happy'; R_.av.moodT = 6; R_.y = 0; BA.glow.intensity = 0 }); btOnce('r', 1.7, () => btResult(false)) }
  if (st.tower.auto && BT.sup >= 1 && !BT.want) btAll(); if (BT.autoT > 0 && !btEl('R').hidden) { const o = Math.ceil(BT.autoT); BT.autoT -= dt0; if (BT.autoT <= 0) { btRunOn(); return } if (Math.ceil(BT.autoT) !== o) btCount() }
  if (BT.ph === 'win' || BT.ph === 'lose') { btRing(null); BA.glow.intensity = 0; if (BT.ph === 'win') R_.y = Math.max(0, R_.y - dt * 6) }
  BT.cx = lerp(BT.cx, cx, 1 - Math.exp(-dt0 * 4)); BT.dim = lerp(BT.dim, dim, 1 - Math.exp(-dt0 * 12)); updBattle0(dt); btCam(1 - Math.exp(-dt0 * 7)); BSH.apply(BC, dt0, 1.1); btBars()
}
// who is next: three of yours, the rival, two of yours, the rival. Every third attack of the rival is a big one
function btNext() {
  btRing(null); BT.grade = 0; if (BT.want) { BT.want = false; BT.sup = 0; btEl('S').classList.remove('go'); btPh('sup'); btEl('G').className = ''; btEl('Gt').textContent = '…'; return } const n = BT.team.length, seq = []; for (let i = 0; i < n; i++) { seq.push(i); if (i === Math.min(2, n - 1) || (i === n - 1 && n > 3)) seq.push(-1) } const q = seq[BT.ord++ % seq.length], hint = !st.tower.seen;
  if (q >= 0) { BT.cur = BT.team[q]; btPh('own'); btEl('Gt').textContent = 'HIT'; btEl('G').className = 'own'; if (hint) btEl('H').textContent = 'Tap when the ring closes!' }
  else { BT.rn++; BT.bigA = BT.rn % 3 === 0; BT.rk = BT.rn % 2 ? 0 : 1; BT.rhit = BT.bigA ? 1.35 : RHIT; btPh('riv'); btEl('Gt').textContent = 'BLOCK'; btEl('G').className = 'blk'; if (hint) btEl('H').textContent = 'Now tap to BLOCK!' }
  if (hint && BT.rn > 2) { st.tower.seen = true; btEl('H').textContent = '' }
}
$('#bt').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && b.id !== 'btG') return; e.preventDefault(); btTap() });
$('#bt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'btS') btAll(); if (b.id === 'btU') btAuto(); if (b.id === 'btX') { SFX.click(); btLeave() } const a = b.dataset.b; if (!a || BT.ph === 'shut') return; SFX.click(); if (a === 'out') btLeave(); if (a === 'next') btGo(BT.f + 1); if (a === 'again') btGo(BT.f); if (a === 'farm') btGo(st.tower.f); if (a === 'on') btRunOn() });
addEventListener('keydown', e => { if (!BT.on || e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest && e.target.closest('#btR')) return; e.preventDefault(); btTap() } if (e.code === 'KeyE') btAll(); if (e.code === 'Escape') btLeave() });
