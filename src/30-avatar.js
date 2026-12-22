/* ================= AVATARS =================
   One character = 15 joints with the same names as a Roblox R15 body, so every clip can be reused in Roblox Studio.
   All parts of a character are merged into one skinned mesh (plus one per special material): 2 to 4 draw calls each. */
const JN = ['LowerTorso', 'UpperTorso', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', 'RightUpperLeg', 'RightLowerLeg', 'RightFoot'];
const JP = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
const AX = .655, LX = .235; // arm and leg distance from the middle
const JR = [[0, 1.04, 0], [0, 1.26, 0], [0, 2.02, 0], [AX, 1.86, 0], [AX, 1.46, 0], [AX, 1.12, 0], [-AX, 1.86, 0], [-AX, 1.46, 0], [-AX, 1.12, 0], [LX, 1, 0], [LX, .56, 0], [LX, .16, 0], [-LX, 1, 0], [-LX, .56, 0], [-LX, .16, 0]];
const [LT, UT, HD, LUA, LLA, LH, RUA, RLA, RH, LUL, LLL, LF, RUL, RLL, RF] = JN.map((_, i) => i);

/* ---------- faces ---------- */
const FACES = {}, FACEM = {};
function faceTex(kind) {
  if (FACES[kind]) return FACES[kind];
  const i = kind.indexOf('_'), base = i < 0 ? kind : kind.slice(0, i), ex = i < 0 ? '' : kind.slice(i + 1);
  const t = ctex(256, 256, g => {
    g.scale(2, 2); g.clearRect(0, 0, 128, 128); g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = '#1B1B22', line = (w, c, f) => { g.strokeStyle = c || ink; g.lineWidth = w; g.beginPath(); f(); g.stroke() };
    if (base === 'robot') {
      const c = ex === 'wow' ? '#7EE33E' : '#22D3FF'; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 10;
      if (ex === 'blink' || ex === 'sleep') { g.fillRect(26, 50, 30, 5); g.fillRect(72, 50, 30, 5) } else { rr(g, 26, 40, 30, 22, 7); g.fill(); rr(g, 72, 40, 30, 22, 7); g.fill() }
      if (ex === 'talk') { rr(g, 44, 82, 40, 14, 5); g.fill() } else for (let k = 0; k < 4; k++) g.fillRect(41 + k * 12, 86 + (ex === 'happy' ? (k % 3 ? 5 : 0) : 0), 9, 6); return
    }
    const cool = base === 'cool', animal = base === 'animal', girl = base === 'girl', brow = (l, r) => { line(5, 'rgba(27,27,34,.75)', () => { g.moveTo(30, l); g.lineTo(52, r) }); line(5, 'rgba(27,27,34,.75)', () => { g.moveTo(98, l); g.lineTo(76, r) }) };
    const eye = x => {
      const y = 52, out = x < 64 ? -1 : 1;
      if (ex === 'blink' || ex === 'sleep') { line(7, ink, () => { g.moveTo(x - 10, y + 2); g.quadraticCurveTo(x, y + 8, x + 10, y + 2) }); return }
      if (ex === 'happy') { line(7, ink, () => { g.moveTo(x - 11, y + 5); g.quadraticCurveTo(x, y - 11, x + 11, y + 5) }); return }
      const big = ex === 'wow', w = big ? 13 : 10.5, h = big ? 17 : 15.5;
      g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3, y - 5, big ? 5 : 4.2, 0, 7); g.fill(); g.beginPath(); g.arc(x + 3.5, y + 5, 2, 0, 7); g.fill();
      if (girl) { line(4, ink, () => { g.moveTo(x + out * 7, y - 9); g.lineTo(x + out * 14, y - 15) }); line(4, ink, () => { g.moveTo(x + out * 9, y - 4); g.lineTo(x + out * 16, y - 8) }) }
    };
    if (cool) { g.fillStyle = '#111'; rr(g, 16, 38, 42, 25, 9); g.fill(); rr(g, 70, 38, 42, 25, 9); g.fill(); g.fillRect(54, 44, 20, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(24, 42); g.lineTo(36, 42); g.lineTo(26, 58); g.lineTo(20, 58); g.fill(); g.beginPath(); g.moveTo(78, 42); g.lineTo(90, 42); g.lineTo(80, 58); g.lineTo(74, 58); g.fill() }
    else { eye(42); eye(86); if (ex === 'sad') brow(36, 28); else if (ex === 'wow') brow(24, 22); else if (ex === 'focus') brow(28, 35) }
    g.fillStyle = 'rgba(255,110,130,.4)'; g.beginPath(); g.ellipse(26, 77, 11, 6.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(102, 77, 11, 6.5, 0, 0, 7); g.fill();
    if (animal) { g.fillStyle = '#E86B7E'; g.beginPath(); g.ellipse(64, 71, 7.5, 5.5, 0, 0, 7); g.fill() }
    const open = (w, h, y) => { g.fillStyle = '#5A1420'; g.beginPath(); g.moveTo(64 - w, y); g.quadraticCurveTo(64, y - 3, 64 + w, y); g.quadraticCurveTo(64 + w * .8, y + h, 64, y + h); g.quadraticCurveTo(64 - w * .8, y + h, 64 - w, y); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(64 - w, y - 4, w * 2, 8); g.fillStyle = '#F0677D'; g.beginPath(); g.ellipse(64, y + h, w * .6, h * .4, 0, 0, 7); g.fill(); g.restore() };
    if (ex === 'wow') { g.fillStyle = '#5A1420'; g.beginPath(); g.ellipse(64, 94, 9, 12, 0, 0, 7); g.fill() }
    else if (ex === 'happy') open(20, 20, 84); else if (ex === 'talk') open(13, 14, 86);
    else if (ex === 'sad') line(6, ink, () => { g.moveTo(50, 97); g.quadraticCurveTo(64, 85, 78, 97) });
    else if (ex === 'sleep') { g.fillStyle = '#5A1420'; g.beginPath(); g.ellipse(64, 92, 6, 5, 0, 0, 7); g.fill() }
    else if (cool) line(6, ink, () => { g.moveTo(48, 90); g.quadraticCurveTo(66, 99, 82, 86) });
    else line(6, ink, () => { g.moveTo(47, 86); g.quadraticCurveTo(64, 102, 81, 86) });
  });
  return FACES[kind] = t;
}
const faceMat = k => FACEM[k] || (FACEM[k] = new T.MeshStandardMaterial({ map: faceTex(k), transparent: true, alphaTest: .35, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
const HEADC = { hamster: '#D08A4C', cat: '#F2A33A', fox: '#E8732C', penguin: '#20242C', bull: '#F5C542', bear: '#7A4E2D', whale: '#3E78C9', shark: '#8A97A8', parrot: '#39C24F', dragon: '#F5C542', robot: '#B8C4D2', golem: '#8C96A3', void: '#14121E', bunny: '#F2EEF2' };
const ANIMAL = new Set(['hamster', 'cat', 'fox', 'penguin', 'bull', 'bear', 'whale', 'shark', 'parrot', 'dragon', 'bunny']);
// hats, ears, snouts. Written for a head of .76, the caller scales the group to the real head
function decorate(head, look, hm, s, o) {
  const dk = mat(0x1B1B22), wh = mat(0xffffff), z = s / 2 + .01, pk = mat(0xF29CA8);
  const c = (a, b, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(geoCyl(a, b, h, seg || 18), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const cone = (r, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(new T.ConeGeometry(r, h, seg || 12), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const sph = (r, m, x, y, zz, sx, sy, sz) => { const q = mesh(new T.SphereGeometry(r, 14, 10), m, x, y, zz, head); if (sx) q.scale.set(sx, sy, sz); return q };
  const dome = (m, y, h, w) => { const q = mesh(new T.SphereGeometry(.5, 20, 9, 0, 6.2832, 0, Math.PI / 2), m, 0, y, 0, head); q.scale.set((w || .92), h * 2, (w || .92)); return q };
  const brim = (m, y, len, tilt) => { const q = mesh(geoCyl(.36, .36, .05, 20), m, 0, y, s / 2 + .27 - .36 * len, head); q.scale.set(1.04, 1, len); q.rotation.x = tilt || .12 };
  const ear = (x, y, r, m, inner) => { sph(r, m, x, y, 0, 1, 1, .5); if (inner) sph(r * .6, inner, x, y, .06, 1, 1, .4) };
  const pear = (x, w, h, m, inner) => { const q = cone(w, h, m, x, s + h * .32, -.02, 0, x > 0 ? -.18 : .18, 4); q.scale.z = .55; if (inner) { const r = cone(w * .55, h * .62, inner, x, s + h * .24, .075, 0, x > 0 ? -.18 : .18, 4); r.scale.z = .4 } };
  switch (look) {
    case 'glasses': [-1, 1].forEach(k => { const t = mesh(new T.TorusGeometry(.13, .026, 8, 20), dk, k * .17, .44, z + .02, head) }); part(.08, .03, .03, dk, 0, .43, z + .02, head, { r: .01 }); [-1, 1].forEach(k => part(.03, .03, .4, dk, k * .41, .43, .2, head, { r: .01 })); break;
    case 'headset': { const t = mesh(new T.TorusGeometry(.44, .04, 8, 20, Math.PI), dk, 0, .42, 0, head); sph(.14, dk, -.44, .38, 0, .6, 1, 1); sph(.14, dk, .44, .38, 0, .6, 1, 1); part(.04, .04, .34, dk, -.42, .24, .22, head, { r: .015 }); sph(.045, dk, -.36, .24, .42); break }
    case 'hardhat': dome(mat(0xFFC21A), s * .74, .38, 1); c(.56, .56, .05, mat(0xFFC21A), 0, s * .74, .05); part(.12, .1, .9, mat(0xFFD95A), 0, s * .74 + .3, 0, head, { r: .05 }); break;
    case 'cap': { const m = mat(o.capc || 0xE8432F), m2 = mat(new T.Color(o.capc || 0xE8432F).multiplyScalar(.72).getHex()); dome(m, s * .7, .36, .97); c(.487, .487, .07, m2, 0, s * .7 + .02, 0, 0, 0, 24); brim(m, s * .7 + .01, 1.15, .1); sph(.045, m2, 0, s * .7 + .36, 0); break }
    case 'chef': c(.4, .38, .22, wh, 0, s + .02, 0); [0, 1, 2, 3, 4].forEach(k => { const a = k / 5 * 6.28; sph(.22, wh, Math.cos(a) * .2, s + .24, Math.sin(a) * .2) }); sph(.24, wh, 0, s + .32, 0); break;
    case 'captain': c(.5, .42, .2, wh, 0, s + .06, 0); c(.43, .43, .1, dk, 0, s - .06, 0); brim(dk, s - .08, .9, .16); sph(.06, mat(0xFFC928, { metalness: .9, roughness: .25 }), 0, s + .03, .46); break;
    case 'tophat': c(.36, .34, .56, dk, 0, s + .28, 0, 0, 0, 22); c(.56, .56, .05, dk, 0, s - .01, 0, 0, 0, 24); c(.355, .355, .11, mat(0xC0262E), 0, s + .07, 0, 0, 0, 22); break;
    case 'crown': { const gm = mat(0xFFC928, { metalness: .9, roughness: .25 }); c(.42, .4, .2, gm, 0, s + .06, 0, 0, 0, 20); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; cone(.09, .26, gm, Math.sin(a) * .36, s + .26, Math.cos(a) * .36); sph(.045, mat([0xE8334F, 0x22A7F0, 0x3FC25A][k % 3], { emissive: [0xE8334F, 0x22A7F0, 0x3FC25A][k % 3], emissiveIntensity: .5 }), Math.sin(a) * .42, s + .08, Math.cos(a) * .42) } break }
    case 'wizard': cone(.44, .95, mat(0x6A3DD9), 0, s + .46, 0, -.06); c(.62, .62, .05, mat(0x6A3DD9), 0, s, 0, 0, 0, 24); c(.43, .43, .1, mat(0xFFD24A), 0, s + .06, 0); sph(.07, mat(0xFFE066, { emissive: 0xFFE066, emissiveIntensity: 1 }), 0, s + .94, -.05); part(.36, .5, .16, mat(0xF4F6F8), 0, -.3, z - .04, head, { r: .08 }); break;
    case 'winged': dome(mat(0xD7DEE8, { metalness: .8, roughness: .3 }), s * .72, .36, .98); [-1, 1].forEach(k => [0, 1, 2].forEach(q => { const w = part(.06, .16, .42 - q * .09, wh, k * .49, s * .66 + q * .13, -.1 - q * .05, head, { r: .03 }); w.rotation.x = .35 })); break;
    case 'shades': break;
    case 'flatcap': dome(mat(0x6B5B4B, { roughness: .9 }), s * .74, .26, 1.02); brim(mat(0x5A4A3B, { roughness: .9 }), s * .74, .8, .2); break;
    case 'elf': cone(.42, .78, mat(0x2BA84A), 0, s + .3, -.06, -.3); c(.45, .45, .13, wh, 0, s * .84, 0); sph(.1, wh, 0, s + .62, -.26); [-1, 1].forEach(k => { const e = cone(.08, .3, hm, k * .48, .42, 0, 0, k * -1.2); e.scale.z = .5 }); break;
    case 'vampire': { const cp = part(.96, .5, .1, mat(0x7A0F22), 0, -.06, -.42, head, { r: .05 }); part(.05, .1, .04, wh, -.09, .12, z + .01, head, { r: .02 }); part(.05, .1, .04, wh, .09, .12, z + .01, head, { r: .02 }); break }
    case 'bunny': [-1, 1].forEach(k => { const e = sph(.12, hm, k * .17, s + .3, 0, 1, 3.2, .6); e.rotation.z = k * -.12; const q = sph(.07, pk, k * .17, s + .3, .06, 1, 3.2, .5); q.rotation.z = k * -.12 }); sph(.13, wh, -.08, .17, z - .02, 1, .8, .6); sph(.13, wh, .08, .17, z - .02, 1, .8, .6); break;
    case 'surfer': { const m = mat(0xFFD24A); c(.445, .445, .1, m, 0, s * .8, 0, 0, 0, 22); break }
    case 'hamster': ear(-.3, s + .02, .16, hm, pk); ear(.3, s + .02, .16, hm, pk); sph(.15, mat(0xFFF1DC), -.1, .17, z - .04, 1, .85, .7); sph(.15, mat(0xFFF1DC), .1, .17, z - .04, 1, .85, .7); part(.1, .1, .03, wh, 0, .04, z + .06, head, { r: .015 }); sph(.05, mat(0x5A2A20), 0, .27, z + .05); break;
    case 'cat': pear(-.24, .17, .34, hm, pk); pear(.24, .17, .34, hm, pk); sph(.12, wh, -.08, .18, z - .03, 1, .8, .7); sph(.12, wh, .08, .18, z - .03, 1, .8, .7); sph(.045, pk, 0, .25, z + .05); [-1, 1].forEach(k => [-.02, .06].forEach(q => { const w = part(.22, .015, .015, dk, k * .3, .17 + q, z + .02, head, { r: .005 }); w.rotation.z = k * (q * 3) })); break;
    case 'fox': pear(-.25, .2, .44, hm, dk); pear(.25, .2, .44, hm, dk); { const q = cone(.2, .42, wh, 0, .2, z + .12, Math.PI / 2, 0, 14); q.scale.z = .8 } sph(.06, dk, 0, .22, z + .32); break;
    case 'penguin': part(.62, .5, .05, wh, 0, .06, z - .02, head, { r: .02 }); { const q = cone(.1, .24, mat(0xFF9F1A), 0, .24, z + .14, Math.PI / 2, 0, 12); q.scale.x = 1.5 } break;
    case 'bull': [-1, 1].forEach(k => { const h1 = c(.1, .12, .24, wh, k * .48, s * .8, 0, 0, k * 1.35); const h2 = cone(.1, .34, wh, k * .62, s * .8 + .17, 0, 0, k * -.12) }); part(.46, .26, .2, mat(0xF7DDB0), 0, .02, z + .05, head, { r: .09 }); [-1, 1].forEach(k => sph(.035, dk, k * .1, .17, z + .16)); { const t = mesh(new T.TorusGeometry(.09, .022, 8, 16), mat(0xFFFFFF, { metalness: .8, roughness: .2 }), 0, .06, z + .17, head) } break;
    case 'bear': ear(-.31, s + .02, .15, hm, mat(0xC9986A)); ear(.31, s + .02, .15, hm, mat(0xC9986A)); sph(.2, mat(0xC9986A), 0, .16, z - .02, 1.1, .85, .8); sph(.06, dk, 0, .25, z + .13); break;
    case 'whale': part(.72, .24, .06, mat(0xDCE8F5), 0, .02, z - .03, head, { r: .03 }); [-1, 1].forEach(k => { const q = sph(.1, mat(0x9BE0FF, { emissive: 0x4FB8F0, emissiveIntensity: .4 }), k * .08, s + .2, 0, .6, 1.3, .6); q.rotation.z = k * -.5 }); c(.05, .05, .16, mat(0x9BE0FF), 0, s + .06, 0); break;
    case 'shark': { const q = cone(.3, .52, hm, 0, s + .18, -.08, -.25, 0, 4); q.scale.x = .35 } part(.6, .16, .06, wh, 0, .08, z - .02, head, { r: .03 }); for (let k = -2; k <= 2; k++) cone(.045, .09, wh, k * .11, .06, z + .05, Math.PI, 0, 4); break;
    case 'parrot': { const q = cone(.13, .3, mat(0xFFC21A), 0, .22, z + .12, Math.PI / 2 + .35, 0, 12); q.scale.x = .8 } [[0xE8432F, 0], [0xFFC21A, -.14], [0x2E8BFF, -.27]].forEach(([cc, zz], k) => { const f = sph(.09, mat(cc), 0, s + .12 - k * .02, zz + .06, .5, 2.1 - k * .3, 1); f.rotation.x = -.35 }); break;
    case 'dragon': [-1, 1].forEach(k => cone(.09, .5, mat(0xE8432F), k * .24, s + .16, -.12, -.5)); part(.5, .24, .26, hm, 0, .03, z + .08, head, { r: .09 }); [-1, 1].forEach(k => sph(.035, dk, k * .13, .2, z + .2)); [0, 1, 2].forEach(k => cone(.08, .2, mat(0xE8432F), 0, s + .06 - k * .16, -.12 - k * .17, -.5 - k * .4, 0, 4)); break;
    case 'robot': c(.03, .03, .3, mat(0x888888), 0, s + .14, 0); sph(.085, mat(0xFF3B6B, { emissive: 0xFF3B6B, emissiveIntensity: 1.5 }), 0, s + .32, 0); [-1, 1].forEach(k => c(.12, .12, .1, mat(0x6E7A8A, { metalness: .6, roughness: .3 }), k * .43, .38, 0, 0, Math.PI / 2)); part(.68, .5, .03, mat(0x10182A, { roughness: .25 }), 0, .12, z - .01, head, { r: .012 }); break;
    case 'astro': { const hl = mesh(new T.SphereGeometry(.62, 18, 14), new T.MeshStandardMaterial({ color: 0xCDEBFF, transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false }), 0, s / 2, 0, head, { noCast: true }); hl.renderOrder = 2; break }
    case 'void': { const r = mesh(new T.TorusGeometry(.62, .05, 8, 28), mat(0xA24CFF, { emissive: 0xA24CFF, emissiveIntensity: 2 }), 0, s / 2, 0, head); r.rotation.x = Math.PI / 2; break }
  }
}
// tails, fins and wings on the body: bx(joint, w, h, d, material, x, y, z, radius) in standing coordinates
function tail(look, hm, add) {
  const wh = mat(0xffffff), red = mat(0xE8432F), S1 = (j, r, m, x, y, z, sx, sy, sz, rx) => { const q = add(j, new T.SphereGeometry(r, 12, 9), m, x, y, z); q.scale.set(sx, sy, sz); if (rx) q.rotation.x = rx };
  if (look === 'fox') { S1(LT, .2, hm, 0, 1.02, -.5, 1, 1, 1.9, .5); S1(LT, .19, hm, 0, 1.32, -.78, 1, 1.5, 1, -.2); S1(LT, .13, wh, 0, 1.6, -.76, 1, 1.3, 1) }
  if (look === 'cat') { S1(LT, .08, hm, 0, 1.02, -.42, 1, 1, 2.4, .3); S1(LT, .08, hm, 0, 1.24, -.6, 1, 2.6, 1); S1(LT, .085, hm, 0, 1.46, -.54, 1, 1, 1.4, .5) }
  if (look === 'dragon') { S1(LT, .2, hm, 0, .92, -.42, 1, .9, 1.8, -.3); S1(LT, .13, hm, 0, .72, -.82, 1, .9, 2, -.2); [-1, 1].forEach(k => S1(UT, .3, red, k * .5, 1.75, -.42, 1.3, .9, .12)) }
  if (look === 'shark') { S1(UT, .26, hm, 0, 1.75, -.36, .22, 1.1, 1, -.5); S1(LT, .16, hm, 0, 1, -.46, .5, .9, 1.8); S1(LT, .2, hm, 0, 1.08, -.8, .22, 1.7, .7, -.3) }
  if (look === 'whale') { S1(LT, .17, hm, 0, 1, -.46, .8, .8, 1.8); [-1, 1].forEach(k => S1(LT, .2, hm, k * .2, 1.04, -.86, 1.2, .25, .8)) }
  if (look === 'bunny' || look === 'hamster' || look === 'bear') S1(LT, look === 'bunny' ? .17 : .1, look === 'bunny' ? wh : hm, 0, 1.06, -.32, 1, 1, 1);
  if (look === 'parrot') { [[0xE8432F, -.1], [0xFFC21A, 0], [0x2E8BFF, .1]].forEach(([c, x]) => S1(LT, .1, mat(c), x, .92, -.46, .6, .4, 3, -.4)) }
  if (look === 'penguin') S1(LT, .12, hm, 0, .94, -.32, 1.3, .5, 1.6, -.3);
}
function faceKind(look) { if (look === 'robot') return 'robot'; if (look === 'shades') return 'cool'; if (ANIMAL.has(look)) return 'animal'; return 'smile' }

/* ---------- hair: a closed rounded shell over the head plus a few locks, `cap` = a hat covers the top ---------- */
const HAIRC = ['#2B1B12', '#4A2E1B', '#7A4A24', '#B9783A', '#E3B95B', '#23222B', '#A33B1E', '#8C8F99', '#5B3A8C', '#C9485B'];
function hair(head, style, col, s, cap) {
  const m = mat(new T.Color(col).getHex(), { roughness: .75 }), w = s + .06, h = s / 2, p = (a, b, d, x, y, z, r, rx, rz, ry) => { const q = mesh(rboxC(a, b, d, r === undefined ? .08 : r), m, x, y + b / 2, z, head); q.rotation.set(rx || 0, ry || 0, rz || 0); return q };
  const ball = (r, x, y, z) => mesh(new T.SphereGeometry(r, 10, 8), m, x, y, z, head);
  // shell from height y0 up to just above the head; the front edge stays behind the face
  const shell = (y0, dp) => cap ? p(w + .08, s * .7 - Math.min(y0, .16), s * .56, 0, Math.min(y0, .16), -.25, .12) : p(w + .1, s + .07 - y0, s * (dp || .92), 0, y0, -.09, .2);
  const locks = (y0, z, d) => cap ? [-1, 1].forEach(k => p(.07, s * .68 - y0 - .02, .14, k * (w / 2 + .01), y0 + .02, .12, .03)) : [-1, 1].forEach(k => p(.1, s * .66 - y0, d || .2, k * (w / 2 + .012), y0, z === undefined ? h - .16 : z, .045));
  switch (style) {
    case 'short': shell(.3); locks(.36); if (!cap) { p(w * .62, .19, .2, -.12, s - .16, h - .03, .09, .1, .16); p(w * .42, .17, .19, .22, s - .15, h - .03, .08, .1, -.3) } break;
    case 'side': shell(.28); locks(.32); if (!cap) { p(w + .1, .24, s * .8, .03, s - .06, .05, .12, .06, -.13); p(w * .72, .2, .2, .1, s - .17, h - .02, .09, .1, -.2) } break;
    case 'spiky': shell(.32); locks(.4); if (!cap) [[0, .1, .3], [-.24, .06, .2], [.24, .06, .2], [-.13, .24, .16], [.14, .25, .16], [0, -.12, .28], [-.24, -.16, .2], [.24, -.16, .2]].forEach(([x, z, k]) => { const c = mesh(new T.ConeGeometry(.15, .26 + k * .5, 8), m, x, s + .08 + k * .2, z, head); c.rotation.set(z * 1.6 + .1, 0, -x * 1.7) }); break;
    case 'curly': shell(.3); if (!cap) [[-.28, .34], [0, .38], [.28, .34], [-.36, .04], [.36, .04], [0, .06], [-.24, -.26], [.24, -.26], [0, -.34]].forEach(([x, z], i) => ball(.19 + (i % 3) * .02, x, s + .02 - Math.abs(x) * .14, z)); [-1, 1].forEach(k => { ball(.15, k * (w / 2), s * .62, .1); ball(.16, k * (w / 2), s * .4, -.12) }); [-.24, 0, .24].forEach(x => ball(.18, x, s * .36, -h - .02)); break;
    case 'bob': shell(-.02); [-1, 1].forEach(k => p(.13, s * .8, .3, k * (w / 2 + .02), -.02, h - .24, .06)); if (!cap) p(w * .92, .2, .16, 0, s - .2, h - .01, .07); break;
    case 'long': shell(-.1); p(w + .06, .86, .22, 0, -.7, -h - .04, .1); [-1, 1].forEach(k => p(.15, 1.1, .2, k * (w / 2 + .01), -.46, h - .2, .07)); if (!cap) [-1, 1].forEach(k => p(w * .54, .19, .17, k * .2, s - .16, h - .02, .08, .08, k * -.28)); break;
    case 'pony': shell(.3); locks(.3); ball(.15, 0, s * .8, -h - .16); p(.24, .7, .22, 0, .04, -h - .24, .1, -.12); if (!cap) p(w * .8, .19, .18, -.05, s - .17, h - .02, .08, .1, .14); break;
    case 'bun': shell(.3); locks(.3); if (!cap) { ball(.23, 0, s + .22, -.14); [-1, 1].forEach(k => p(w * .52, .18, .17, k * .2, s - .15, h - .02, .08, .08, k * -.24)) } break;
    case 'buzz': cap ? shell(.4) : p(w + .05, s * .52, s * .86, 0, s * .52, -.07, .18); break;
  }
}
/* ---------- building one character ---------- */
const avMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 });
const RIGC = {}; // merged geometry of characters that appear more than once (workers)
const plain = m => m.isMeshStandardMaterial && !m.transparent && !m.map && m.metalness < .3 && m.emissive.getHex() === 0 && !m.userData.own;
const C_ = c => mat(new T.Color(c).getHex());
// moves every mesh under the bones into skinned geometry, grouped by material
function mergeRig(bones, root) {
  root.updateMatrixWorld(true); const by = new Map(), V = new T.Vector3(), N3 = new T.Matrix3(), kill = [];
  bones.forEach((b, bi) => b.children.slice().forEach(c => { if (c.isBone) return; kill.push(c); c.traverse(o => { if (!o.isMesh) return; const m = o.material.userData.to || (plain(o.material) ? avMat : o.material); if (!by.has(m)) by.set(m, []); by.get(m).push([o, bi]) }) }));
  const res = [];
  by.forEach((list, m) => {
    let n = 0; list.forEach(([o]) => { n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count });
    const P3 = new Float32Array(n * 3), No = new Float32Array(n * 3), Co = m.vertexColors ? new Float32Array(n * 3) : null, SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4); let k = 0;
    list.forEach(([o, bi]) => {
      const gp = o.geometry.attributes.position, gn = o.geometry.attributes.normal, ix = o.geometry.index, cnt = ix ? ix.count : gp.count, c = o.material.color; N3.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < cnt; i++, k++) {
        const j = ix ? ix.getX(i) : i; V.fromBufferAttribute(gp, j).applyMatrix4(o.matrixWorld).toArray(P3, k * 3); V.fromBufferAttribute(gn, j).applyMatrix3(N3).normalize().toArray(No, k * 3);
        if (Co) { Co[k * 3] = c.r; Co[k * 3 + 1] = c.g; Co[k * 3 + 2] = c.b } SI[k * 4] = bi; SW[k * 4] = 255;
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P3, 3)); g.setAttribute('normal', new T.BufferAttribute(No, 3)); if (Co) g.setAttribute('color', new T.BufferAttribute(Co, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4, true)); res.push([g, m]);
  });
  kill.forEach(c => c.parent.remove(c)); return res;
}
const RIGSPH = new T.Sphere(new T.Vector3(0, 1.7, 0), 3.2);
/* o: shirt, pants, skin, look, hat, hair, hairc, tie, hood, fit (suit, tee, polo, hoodie, vest, apron, overall), capc, shoes,
      mat / matH (special materials for body and head), key (cache key) */
function makeAvatar(o) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const bones = JN.map((n, i) => { const b = new T.Bone(); b.name = n; const p = JP[i], a = JR[i], q = p < 0 ? [0, 0, 0] : JR[p]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); return b }); bones.forEach((b, i) => (JP[i] < 0 ? body : bones[JP[i]]).add(b)); const gb = GEAR[o.gear]; if (gb) gearBones(bones, body, o.lo);
  const s = (o.look === 'whale' || o.look === 'golem') ? .96 : .84, hw = s + .06, fk = o.look === 'ghost' ? null : (o.girl && faceKind(o.look) === 'smile' ? 'girl' : faceKind(o.look));
  let geos = o.key && RIGC[o.key];
  if (!geos) { LO = o.lo ? 1 : 0;
    const sp = !!o.mat, sh = o.mat || C_(o.shirt), pa = o.matP || C_(o.pants || '#46536E'), skin = o.mat || C_(o.skin || '#F2C08B'), hc = o.matH || C_(HEADC[o.look] || o.skin || '#F2C08B'), fit = sp ? '' : o.fit || 'polo';
    const paw = !sp && HEADC[o.look] && !o.mat ? hc : skin, shoe = C_(o.shoes || '#2B2E38'), sole = C_(o.sole || '#8E99A6'), wh = C_('#FFFFFF'), dark = new T.Color(o.shirt || '#888').multiplyScalar(.74), dk = mat(dark.getHex());
    // box on joint j, given in standing body coordinates (y = bottom)
    const bx = (j, w, h, d, m, x, y, z, r) => mesh(r > .06 ? rboxC(w, h, d, r) : rboxL(w, h, d, r === undefined ? .05 : r), m, x - JR[j][0], y + h / 2 - JR[j][1], z - JR[j][2], bones[j]);
    const add = (j, geo, m, x, y, z) => mesh(geo, m, x - JR[j][0], y - JR[j][1], z - JR[j][2], bones[j]);
    const cyl = (j, r, w, m) => { const c = mesh(geoCyl(r, r, w, 14), m, 0, 0, 0, bones[j]); c.rotation.z = Math.PI / 2 };
    const over = fit === 'overall';
    bx(LT, .92, .34, .5, pa, 0, .93, 0, .13); bx(UT, .98, .86, .53, sh, 0, 1.21, 0, .17); add(UT, geoCyl(.19, .21, .16, 14), skin, 0, 2.06, 0);
    if (!sp && !over) { bx(LT, .95, .09, .525, C_('#3A2618'), 0, 1.17, 0, .035); bx(LT, .15, .11, .03, mat(0xE8C04A), 0, 1.16, .262, .015) }
    [[LUA, LLA, LH, LUL, LLL, LF, 1], [RUA, RLA, RH, RUL, RLL, RF, -1]].forEach(([ua, la, ha, ul, ll, ft, sd]) => {
      const x = sd * AX, lx = sd * LX, bare = !sp && (fit === 'tee' || fit === 'vest' || fit === 'apron'), slv = bare ? skin : sh;
      bx(ua, .33, .6, .38, slv, x, 1.42, 0, .15); if (bare) bx(ua, .36, .36, .41, sh, x, 1.7, 0, .15); // shoulder and upper arm
      cyl(la, .155, .29, slv); bx(la, .315, .46, .35, slv, x, 1.07, 0, .13); if (fit === 'suit') bx(la, .325, .07, .36, wh, x, 1.06, 0, .03); if (fit === 'hoodie') bx(la, .345, .1, .38, dk, x, 1.06, 0, .045);
      bx(ha, .3, .3, .32, paw, x, .84, .01, .135); bx(ha, .11, .17, .13, paw, x - sd * .13, .95, .13, .05);
      bx(ul, .45, .6, .48, pa, lx, .46, 0, .13); cyl(ll, .205, .42, pa); bx(ll, .43, .5, .44, pa, lx, .1, 0, .1);
      bx(ft, .45, .2, .66, shoe, lx, .035, .08, .095); bx(ft, .47, .07, .69, sole, lx, 0, .08, .03);
    });
    if (!sp) {
      if (fit === 'suit') {
        bx(UT, .32, .52, .03, wh, 0, 1.46, .254, .012); [-1, 1].forEach(k => { const l = bx(UT, .15, .56, .04, dk, k * .16, 1.42, .264, .018); l.rotation.z = k * -.24 }); bx(UT, .05, .05, .02, dk, 0, 1.36, .27, .01); bx(UT, .05, .05, .02, dk, 0, 1.27, .27, .01); bx(UT, .15, .06, .02, wh, .3, 1.68, .268, .01);
        const tm = C_(o.tie || '#C0262E'); bx(UT, .13, .1, .06, tm, 0, 1.86, .265, .025); bx(UT, .13, .38, .035, tm, 0, 1.49, .272, .014); bx(UT, .46, .1, .46, wh, 0, 1.98, 0, .045);
      } else if (fit === 'polo') { bx(UT, .5, .1, .5, dk, 0, 1.98, 0, .045); bx(UT, .13, .3, .03, dk, 0, 1.68, .254, .012); [1.73, 1.85].forEach(y => bx(UT, .045, .045, .02, wh, 0, y, .272, .01)) }
      else if (fit === 'tee') bx(UT, .46, .07, .46, dk, 0, 2, 0, .03);
      else if (fit === 'hoodie') { bx(UT, .78, .44, .34, dk, 0, 1.68, -.27, .15); bx(UT, .56, .13, .54, dk, 0, 1.96, 0, .06); bx(UT, .58, .26, .05, dk, 0, 1.3, .252, .022); [-1, 1].forEach(k => bx(UT, .035, .24, .025, wh, k * .1, 1.68, .27, .012)) }
      else if (fit === 'vest') { const y = mat(0xFFE14A, { emissive: 0x554400, emissiveIntensity: .4 }); [-1, 1].forEach(k => { bx(UT, .24, .74, .57, C_('#FF7A1A'), k * .33, 1.24, 0, .1); bx(UT, .08, .7, .585, y, k * .27, 1.26, 0, .02) }); bx(UT, 1.0, .09, .575, y, 0, 1.42, 0, .03) }
      else if (fit === 'apron') { bx(UT, .68, .6, .04, wh, 0, 1.24, .255, .018); bx(LT, .78, .36, .05, wh, 0, .8, .262, .022); [-1, 1].forEach(k => bx(UT, .08, .26, .54, wh, k * .28, 1.82, 0, .02)); bx(UT, .46, .09, .5, C_(o.tie || '#E8432F'), 0, 1.98, 0, .035) }
      else if (over) { bx(UT, .7, .46, .04, pa, 0, 1.22, .255, .02); [-1, 1].forEach(k => { bx(UT, .13, .84, .56, pa, k * .28, 1.23, 0, .06); bx(UT, .08, .08, .02, mat(0xE8C04A), k * .28, 1.64, .285, .01) }); bx(LT, .95, .14, .53, pa, 0, 1.16, 0, .05) }
      if (o.pack) { const pk = C_(o.pack); bx(UT, .66, .72, .3, pk, 0, 1.24, -.4, .12); bx(UT, .48, .3, .1, C_('#FFFFFF').color.getHex() === pk.color.getHex() ? dk : mat(pk.color.clone().multiplyScalar(.75).getHex()), 0, 1.3, -.56, .045); [-1, 1].forEach(k => bx(UT, .11, .72, .56, pk, k * .3, 1.3, 0, .05)) }
      if (o.badge) { bx(UT, .02, .4, .02, C_(o.badge), .1, 1.58, .268, .005); bx(UT, .16, .2, .02, wh, .1, 1.4, .272, .01); bx(UT, .1, .06, .02, C_(o.badge), .1, 1.51, .278, .005) }
      if (HEADC[o.look]) tail(o.look, hc, add); if (o.look === 'vampire') bx(UT, 1.1, 1.3, .08, mat(0x7A0F22), 0, .78, -.32, .04);
    }
    mesh(rboxC(hw, s, s, s * .29, 3), hc, 0, s / 2, 0, bones[HD]); if (!HEADC[o.look] && !sp) [-1, 1].forEach(k => { const e = mesh(new T.SphereGeometry(.1, 10, 8), hc, k * hw / 2, s * .42, 0, bones[HD]); e.scale.set(.6, 1.1, .8) });
    const hat = o.hat || o.look, covered = ['cap', 'hardhat', 'chef', 'captain', 'tophat', 'crown', 'wizard', 'winged', 'flatcap', 'elf', 'surfer'].includes(hat);
    if (!sp && !HEADC[o.look] && !['astro', 'ghost', 'mega'].includes(o.look) && o.hair !== 'none') hair(bones[HD], o.hair || 'short', o.hairc || HAIRC[0], s, covered);
    const dg = new T.Group(); dg.scale.set(hw / .76, s / .76, s / .76); bones[HD].add(dg); decorate(dg, o.look, hc, .76, o); if (o.hat) decorate(dg, o.hat, hc, .76, o);
    let kf = null; if (gb) { const K = new Kit(bones, o.mut); gb(K); kf = K.f; if (o.lo) bones[GL].children.slice().forEach(c => bones[GL].remove(c)) } // the left hand stays free at the desk
    geos = mergeRig(bones, g); geos.kf = kf; if (o.key) RIGC[o.key] = geos;
  }
  LO = 0; g.updateMatrixWorld(true); const sk = new T.Skeleton(bones), low = gfxLevel === 'low';
  geos.forEach(([geo, m]) => { const sm = new T.SkinnedMesh(geo, m); sm.castShadow = !m.transparent && !low; sm.receiveShadow = true; sm.boundingSphere = RIGSPH; body.add(sm); sm.bind(sk, new T.Matrix4()) });
  let face = null; if (fk) { face = new T.Mesh(faceGeo(hw, s, s * .29), faceMat(fk)); face.position.set(0, s * .5, s / 2 + (o.look === 'penguin' || o.look === 'robot' ? .03 : .008)); bones[HD].add(face); face.userData.kind = fk }
  const av = { g, body, bones, face, la: bones[LH], ra: bones[RH], head: bones[HD], blinkT: rnd(1, 4), mood: '', moodT: 0, squash: 0, ph: Math.random() * 6, wave: 0, look: null, shared: !!o.key, A: newAnim() }; if (gb) av.gear = Object.assign({ t: Math.random() * 9, w: 0, lo: !!o.lo }, geos.kf);
  sampleClip(CLIP.idle, 0, av.A.out); return av;
}
// the face follows the rounded front of the head, so it never floats in front of it
const FGEO = {}; function faceGeo(w, h, r) { const k = [w, h].join(); if (FGEO[k]) return FGEO[k]; const q = h * .9, g = new T.PlaneGeometry(q, q, 10, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const dx = Math.max(0, Math.abs(a.getX(i)) - (w / 2 - r)), dy = Math.max(0, Math.abs(a.getY(i)) - (h / 2 - r)); a.setZ(i, -(r - Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)))) } g.computeVertexNormals(); return FGEO[k] = g }
let LO = 0; // characters you only see from a few steps away get one bevel step less
const RBC = {}; function rboxC(w, h, d, r, seg) { if (LO) seg = seg > 2 ? 2 : 1; r = Math.min(r, Math.min(w, h, d) * .48); const k = [w, h, d, r, seg || 2].map(v => v.toFixed(3)).join(); return RBC[k] || (RBC[k] = new RoundedBoxGeometry(w, h, d, seg || 2, r)) }
// light rounded box for characters: one bevel step with smooth normals
const RBL = {}; function rboxL(w, h, d, r) { r = Math.min(r, Math.min(w, h, d) * .48); const k = [w, h, d, r].map(v => v.toFixed(3)).join(); return RBL[k] || (RBL[k] = new RoundedBoxGeometry(w, h, d, 1, r)) }
const MOODS = new Set(['happy', 'talk', 'sad', 'sleep', 'wow', 'focus']);
function setFace(av, ex) { if (!av.face) return; const m = faceMat(av.face.userData.kind + (ex ? '_' + ex : '')); if (av.face.material !== m) av.face.material = m }
const SKINS = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC', '#F2C08B'];
const RAINBOW = [];
/* how each worker looks: fit, hair, hair colour, trousers, extras. Workers that are not listed get a look from their number */
const WLOOK = {
  'Coffee Intern': { fit: 'apron', hair: 'pony', hairc: 4, girl: 1, pants: '#3B4A66' }, 'Mail Carrier': { fit: 'polo', hair: 'short', hairc: 1, pack: '#7A4A24', shirt: '#5C7FA8', capc: 0x3D5C86 }, 'Janitor': { fit: 'overall', hair: 'buzz', hairc: 7, pants: '#3D6B8F', shirt: '#E8D9B8' }, 'Bank Teller': { fit: 'suit', hair: 'side', hairc: 2, tie: '#2E8BFF' },
  'Accountant': { fit: 'suit', hair: 'side', hairc: 1, tie: '#1B1B22' }, 'Call Center Agent': { fit: 'polo', hair: 'bob', hairc: 6, girl: 1, badge: '#FF4F8B' }, 'Warehouse Worker': { fit: 'vest', hair: 'buzz', hairc: 0 }, 'Salesperson': { fit: 'suit', hair: 'spiky', hairc: 3, tie: '#FFB000' },
  'Hamster Trader': { fit: 'suit', tie: '#FFB000' }, 'Spreadsheet Nerd': { fit: 'polo', hair: 'curly', hairc: 1, badge: '#7EE33E' }, 'Influencer Parrot': { fit: 'hoodie' }, 'Pizza Tycoon': { fit: 'apron', hair: 'short', hairc: 5 },
  'Stockbroker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#E8432F', pants: '#38415A' }, 'Lawyer Fox': { fit: 'suit', tie: '#1B1B22' }, 'Real Estate Agent': { fit: 'suit', hair: 'long', hairc: 4, girl: 1, tie: '#FF4F8B' }, 'Startup Founder': { fit: 'hoodie', hair: 'short', hairc: 2, pants: '#4A5C7A', shoes: '#FFFFFF' },
  'Banker Cat': { fit: 'suit', tie: '#1C8A14' }, 'Hedge Fund Shark': { fit: 'suit', tie: '#E8432F', pants: '#38415A' }, 'Penguin Auditor': { fit: 'suit', tie: '#0EA5E0' }, 'Yacht Captain': { fit: 'suit', hair: 'short', hairc: 7, tie: '#1F3A5F', pants: '#FFFFFF', shoes: '#FFFFFF' },
  'Oil Baron': { fit: 'suit', hair: 'short', hairc: 7, tie: '#FFC928', pants: '#3B4150' }, 'Gold Rush Grandpa': { fit: 'overall', hair: 'curly', hairc: 7, pants: '#5B4630', shirt: '#C0392B' }, 'The Insider': { fit: 'suit', hair: 'side', hairc: 5, tie: '#1B1B22', pants: '#2E323E' },
  'Podcast Parrot': { fit: 'hoodie', shirt: '#7A35C9' }, 'Pizza Drone': { fit: 'suit', shirt: '#D9412E', tie: '#FFD24A' }, 'Landlord Fox': { fit: 'suit', shirt: '#7A4A24', tie: '#FFB000' }, 'Hamster Banker': { fit: 'suit', shirt: '#1F3A5F', tie: '#FFC928' }, 'Court Shark': { fit: 'suit', shirt: '#23262E', tie: '#FFFFFF' }, 'Oil Admiral': { fit: 'suit', hair: 'short', hairc: 7, shirt: '#14161D', tie: '#FFC928' }, 'Treasure Golem': { fit: 'overall', pants: '#5B4630', shirt: '#D9A400' }, 'Market Mech': { fit: 'suit', shirt: '#D9A400', tie: '#E8432F' }, 'Dragon Hamster': { fit: 'suit', shirt: '#7A0F22', tie: '#FFC928' },
  'Christmas Elf Accountant': { fit: 'polo', hair: 'none' }, 'Vampire Banker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#C0262E', pants: '#2E323E' }, 'Surf Investor': { fit: 'tee', hair: 'long', hairc: 4, pants: '#22A7C9' }, 'Mercury, God of Trade': { fit: 'tee', hair: 'curly', hairc: 4, pants: '#F4F6F8' }, 'King Midas': { fit: 'suit', hair: 'long', hairc: 7, tie: '#FFC928', pants: '#7A1030' }
};
const HSTY = ['short', 'side', 'spiky', 'curly', 'bob', 'long', 'pony', 'bun', 'buzz'], GIRLS = new Set(['bob', 'long', 'pony', 'bun']);
function workerAvatar(k, lo) {
  const { u, m } = parseK(k), tc = TIERS[u.t].c, key = 'w' + u.id + '|' + m + (lo ? '|lo' : ''); let mt = null, mh = null;
  if (!RIGC[key]) {
    if (m === 1) mt = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x5a3c00, emissiveIntensity: .25 });
    if (m === 2) mt = mat(0x9BEAFF, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a7fa0, emissiveIntensity: .4 });
    if (m === 3 || u.look === 'mega') { mt = new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: .6, roughness: .3 }); mt.userData.own = 1; RAINBOW.push(mt); if (u.look === 'mega') mh = mt }
    if (u.look === 'ghost') { mt = new T.MeshStandardMaterial({ color: 0xDDE6F2, transparent: true, opacity: .32, roughness: .2 }); mh = mt }
  }
  const w = WLOOK[u.name] || {};
  return makeAvatar(Object.assign({ key, gear: u.name, look: u.look, skin: SKINS[u.id % SKINS.length], fit: u.t >= 4 ? 'suit' : 'polo', hair: HSTY[u.id % 9], tie: u.t >= 4 ? '#ffffff' : null, pants: u.t >= 4 ? '#' + new T.Color(tc).lerp(new T.Color('#1B2030'), .78).getHexString() : null }, w, m ? { mut: m, pants: ['#8A5C0C', '#2C6E9C', '#2B2145'][m - 1] } : null, { shirt: w.shirt || tc, hairc: HAIRC[w.hairc === undefined ? u.id % 10 : w.hairc], mat: mt, matH: mh, lo }));
}
// a random passer-by
function townie(i) { const h = HSTY[i * 5 % 9]; return { lo: 1, shirt: ['#2E8BFF', '#45C25B', '#FFB000', '#A24CFF', '#FF4F8B', '#0EA5E0', '#E8432F', '#22D3FF', '#7EE33E', '#FFD24A'][i % 10], pants: ['#46536E', '#5F7699', '#7A6044', '#3B4150', '#8A98A6'][i * 3 % 5], fit: ['tee', 'suit', 'hoodie', 'polo', 'tee', 'suit', 'hoodie'][i % 7], tie: '#C0262E', hair: h, girl: GIRLS.has(h), hairc: HAIRC[i * 7 % 10], skin: SKINS[i % 6], look: ['human', 'cap', 'glasses', 'headset', 'human', 'human', 'shades', 'human', 'cap', 'human'][i % 10], capc: [0x2E8BFF, 0xE8432F, 0x22283A][i % 3], shoes: ['#23252C', '#FFFFFF', '#E8432F'][i % 3], pack: i % 5 === 2 ? '#3B6EA5' : null, key: 't' + i } }
function blobShadow(r) { const b = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TX.blob, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b }
