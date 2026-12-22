/* ================= AVATARS =================
   One character = 15 joints with the same names as a Roblox R15 body, so every clip can be reused in Roblox Studio.
   All parts of a character are merged into one skinned mesh (plus one per special material): 2 to 4 draw calls each. */
const JN = ['LowerTorso', 'UpperTorso', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', 'RightUpperLeg', 'RightLowerLeg', 'RightFoot'];
const JP = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
const JR = [[0, 1.04, 0], [0, 1.26, 0], [0, 2.02, 0], [.745, 1.8, 0], [.745, 1.44, 0], [.745, 1.1, 0], [-.745, 1.8, 0], [-.745, 1.44, 0], [-.745, 1.1, 0], [.255, 1, 0], [.255, .56, 0], [.255, .16, 0], [-.255, 1, 0], [-.255, .56, 0], [-.255, .16, 0]];
const [LT, UT, HD, LUA, LLA, LH, RUA, RLA, RH, LUL, LLL, LF, RUL, RLL, RF] = JN.map((_, i) => i);

/* ---------- faces ---------- */
const FACES = {}, FACEM = {};
function faceTex(kind) {
  if (FACES[kind]) return FACES[kind];
  const i = kind.indexOf('_'), base = i < 0 ? kind : kind.slice(0, i), ex = i < 0 ? '' : kind.slice(i + 1);
  const t = ctex(128, 128, g => {
    g.clearRect(0, 0, 128, 128); g.lineCap = 'round'; g.lineJoin = 'round';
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
      const big = ex === 'wow', w = big ? 12 : 9.5, h = big ? 16 : 14;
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
function decorate(head, look, hm, s, o) {
  const dk = mat(0x1B1B22), wh = mat(0xffffff), z = s / 2 + .01;
  const c = (a, b, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(geoCyl(a, b, h, seg || 14), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const cone = (r, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(new T.ConeGeometry(r, h, seg || 10), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const sph = (r, m, x, y, zz) => mesh(new T.SphereGeometry(r, 12, 10), m, x, y, zz, head);
  switch (look) {
    case 'glasses': part(.56, .1, .04, dk, 0, .4, z + .02, head, { r: .02 }); break;
    case 'headset': part(.86, .08, .14, dk, 0, s, 0, head); sph(.13, dk, -.42, .36, 0); part(.2, .05, .05, dk, -.3, .2, z, head, { r: .02 }); break;
    case 'hardhat': c(.44, .46, .22, mat(0xFFC21A), 0, s + .1, 0); c(.52, .52, .04, mat(0xFFC21A), 0, s, .04); break;
    case 'cap': c(.4, .42, .18, mat(o.capc || 0xE8432F), 0, s + .08, 0); part(.6, .05, .36, mat(o.capc || 0xE8432F), 0, s - .02, .45, head, { r: .02 }); break;
    case 'chef': c(.38, .34, .45, wh, 0, s + .22, 0); break;
    case 'captain': c(.44, .44, .16, wh, 0, s + .07, 0); part(.6, .05, .3, dk, 0, s - .02, .46, head, { r: .02 }); break;
    case 'tophat': c(.32, .32, .52, dk, 0, s + .26, 0); c(.52, .52, .04, dk, 0, s, 0); c(.33, .33, .1, mat(0xC0262E), 0, s + .06, 0); break;
    case 'crown': { const gm = mat(0xFFC928, { metalness: .9, roughness: .25 }); c(.4, .4, .2, gm, 0, s + .08, 0); [[-.3, 0], [.3, 0], [0, -.3], [0, .3]].forEach(([x, zz]) => cone(.08, .22, gm, x, s + .28, zz)); break }
    case 'wizard': cone(.42, .95, mat(0x6A3DD9), 0, s + .48, 0); c(.56, .56, .04, mat(0x6A3DD9), 0, s, 0); sph(.06, mat(0xFFE066, { emissive: 0xFFE066, emissiveIntensity: 1 }), 0, s + .98, 0); break;
    case 'winged': c(.42, .42, .2, mat(0xD7DEE8, { metalness: .8, roughness: .3 }), 0, s + .06, 0); part(.06, .3, .44, wh, -.45, s - .1, -.05, head); part(.06, .3, .44, wh, .45, s - .1, -.05, head); break;
    case 'shades': break;
    case 'flatcap': c(.42, .45, .13, mat(0x6B5B4B, { roughness: .9 }), 0, s + .05, -.02); part(.62, .05, .32, mat(0x5A4A3B, { roughness: .9 }), 0, s - .02, .4, head, { r: .02 }); break;
    case 'elf': cone(.36, .7, mat(0x2BA84A), 0, s + .35, -.05, -.35); sph(.08, wh, 0, s + .62, -.28); cone(.06, .2, hm, -.42, .42, 0, 0, 1.2); cone(.06, .2, hm, .42, .42, 0, 0, -1.2); break;
    case 'vampire': part(.8, .5, .08, mat(0x2A0A12), 0, .1, -.42, head); part(.08, .12, .04, wh, -.1, .2, z + .01, head, { r: .02 }); part(.08, .12, .04, wh, .1, .2, z + .01, head, { r: .02 }); break;
    case 'bunny': part(.14, .5, .08, hm, -.18, s, 0, head); part(.14, .5, .08, hm, .18, s, 0, head); break;
    case 'surfer': c(.42, .44, .12, mat(0xFFD24A), 0, s + .04, 0); break;
    case 'hamster': c(.13, .13, .06, mat(0xF2B48A), -.28, s + .02, 0, Math.PI / 2); c(.13, .13, .06, mat(0xF2B48A), .28, s + .02, 0, Math.PI / 2); break;
    case 'cat': cone(.14, .26, hm, -.22, s + .1, 0, 0, 0, 4); cone(.14, .26, hm, .22, s + .1, 0, 0, 0, 4); break;
    case 'fox': cone(.14, .28, hm, -.22, s + .11, 0, 0, 0, 4); cone(.14, .28, hm, .22, s + .11, 0, 0, 0, 4); part(.34, .18, .2, wh, 0, .04, z + .06, head); break;
    case 'penguin': part(.56, .44, .04, wh, 0, .08, z, head, { r: .02 }); cone(.08, .22, mat(0xFF9F1A), 0, .3, z + .11, Math.PI / 2); break;
    case 'bull': cone(.08, .38, wh, -.46, s - .1, 0, 0, 1.2); cone(.08, .38, wh, .46, s - .1, 0, 0, -1.2); part(.36, .2, .12, mat(0xE9A53A), 0, .06, z + .04, head); break;
    case 'bear': c(.13, .13, .06, hm, -.28, s + .04, 0, Math.PI / 2); c(.13, .13, .06, hm, .28, s + .04, 0, Math.PI / 2); part(.3, .18, .12, mat(0xC9986A), 0, .06, z + .04, head); break;
    case 'whale': part(.7, .2, .04, mat(0xDCE8F5), 0, .04, z, head, { r: .02 }); break;
    case 'shark': cone(.3, .4, hm, 0, s + .18, -.05, 0, 0, 3); part(.56, .1, .04, wh, 0, .1, z, head, { r: .02 }); break;
    case 'parrot': cone(.09, .26, mat(0xFFC21A), 0, .3, z + .12, Math.PI / 2); part(.12, .24, .3, mat(0xE8432F), 0, s, 0, head); break;
    case 'dragon': cone(.07, .4, mat(0xE8432F), -.22, s + .16, -.1, -.4); cone(.07, .4, mat(0xE8432F), .22, s + .16, -.1, -.4); part(.36, .2, .2, hm, 0, .04, z + .06, head); break;
    case 'robot': c(.03, .03, .36, mat(0x888888), 0, s + .18, 0); sph(.08, mat(0xFF3B6B, { emissive: 0xFF3B6B, emissiveIntensity: 1.5 }), 0, s + .4, 0); break;
    case 'astro': { const hl = mesh(new T.SphereGeometry(.62, 18, 14), new T.MeshStandardMaterial({ color: 0xCDEBFF, transparent: true, opacity: .3, roughness: .05, metalness: .2 }), 0, s / 2, 0, head, { noCast: true }); hl.renderOrder = 2; break }
    case 'void': { const r = mesh(new T.TorusGeometry(.62, .05, 8, 28), mat(0xA24CFF, { emissive: 0xA24CFF, emissiveIntensity: 2 }), 0, s / 2, 0, head); r.rotation.x = Math.PI / 2; break }
  }
}
function faceKind(look) { if (look === 'robot') return 'robot'; if (look === 'shades') return 'cool'; if (ANIMAL.has(look)) return 'animal'; return 'smile' }

/* ---------- hair: 9 styles made of a few rounded blocks, `cap` = a hat covers the top ---------- */
const HAIRC = ['#2B1B12', '#4A2E1B', '#7A4A24', '#B9783A', '#E3B95B', '#1A1A20', '#A33B1E', '#8C8F99', '#5B3A8C', '#C9485B'];
function hair(head, style, col, s, cap) {
  const m = mat(new T.Color(col).getHex(), { roughness: .75 }), h = s / 2, p = (w, hh, d, x, y, z, r, rx, rz) => { const q = part(w, hh, d, m, x, y, z, head, { r: r === undefined ? .07 : r }); if (rx) q.rotation.x = rx; if (rz) q.rotation.z = rz; return q };
  if (!cap) p(s + .08, .2, s + .08, 0, s - .1, -.01, .09);
  const back = (y0, w) => p(w || s + .08, s - y0 - .02, .14, 0, y0, -h - .02, .06), sides = y0 => [-1, 1].forEach(k => p(.1, s - y0 - .04, s * .62, k * (h + .015), y0, -s * .17, .05));
  switch (style) {
    case 'short': back(.3); sides(.36); if (!cap) { p(s * .62, .14, .16, -.1, s - .1, h + .0, .06, 0, .12); p(.3, .13, .14, .2, s - .08, h - .01, .06, 0, -.2) } break;
    case 'side': back(.26); sides(.34); if (!cap) { p(s + .1, .2, s * .7, .02, s + .02, .02, .1, 0, -.08); p(s * .75, .17, .18, .06, s - .12, h + .01, .07, 0, -.16) } break;
    case 'spiky': back(.34); sides(.4); if (!cap) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, c = mesh(new T.ConeGeometry(.13, .34, 6), m, Math.cos(a) * h * .55, s + .13, Math.sin(a) * h * .55, head); c.rotation.set(Math.sin(a) * .55, 0, -Math.cos(a) * .55) } if (!cap) mesh(new T.ConeGeometry(.15, .4, 6), m, 0, s + .2, 0, head); break;
    case 'curly': { const b = (x, y, z, r) => mesh(new T.IcosahedronGeometry(r, 1), m, x, y, z, head); if (!cap) for (let i = 0; i < 9; i++) { const a = i / 8 * 6.28, k = i === 8 ? 0 : 1; b(Math.cos(a) * h * .72 * k, s + (k ? .02 : .1), Math.sin(a) * h * .72 * k, .2) } [-1, 1].forEach(k => { b(k * h, s * .62, -.08, .17); b(k * h, s * .36, -.12, .14) }); for (let i = -1; i < 2; i++) { b(i * .24, s * .6, -h, .19); b(i * .22, s * .3, -h, .16) } break }
    case 'bob': back(.04); sides(.06); [-1, 1].forEach(k => p(.12, s * .8, .22, k * (h + .01), .06, h - .12, .05)); if (!cap) p(s * .94, .16, .14, 0, s - .15, h + .01, .05); break;
    case 'long': back(-.62, s + .06); sides(-.1); [-1, 1].forEach(k => p(.15, 1, .17, k * (h - .03), -.38, h - .12, .06)); if (!cap) [-1, 1].forEach(k => p(s * .5, .15, .14, k * .18, s - .13, h + .01, .05, 0, k * -.22)); break;
    case 'pony': back(.3); sides(.36); p(.26, .24, .2, 0, s * .66, -h - .14, .09); p(.2, .62, .18, 0, .02, -h - .24, .08, -.16); if (!cap) p(s * .8, .15, .14, -.04, s - .13, h + .01, .06, 0, .12); break;
    case 'bun': back(.3); sides(.36); if (!cap) { mesh(new T.IcosahedronGeometry(.21, 1), m, 0, s + .2, -.12, head); [-1, 1].forEach(k => p(s * .48, .13, .13, k * .19, s - .11, h + .01, .05, 0, k * -.2)) } break;
    case 'buzz': p(s + .04, s * .36, s * .8, 0, s * .6, -s * .1, .08); break;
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
  bones.forEach((b, bi) => b.children.slice().forEach(c => { if (c.isBone) return; kill.push(c); c.traverse(o => { if (!o.isMesh) return; const m = plain(o.material) ? avMat : o.material; if (!by.has(m)) by.set(m, []); by.get(m).push([o, bi]) }) }));
  const res = [];
  by.forEach((list, m) => {
    let n = 0; list.forEach(([o]) => { n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count });
    const P3 = new Float32Array(n * 3), No = new Float32Array(n * 3), Co = m === avMat ? new Float32Array(n * 3) : null, SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4); let k = 0;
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
const RIGSPH = new T.Sphere(new T.Vector3(0, 1.5, 0), 2.6);
/* o: shirt, pants, skin, look, hat, hair, hairc, tie, hood, fit (suit, tee, polo, hoodie, vest, apron, overall), capc, shoes,
      mat / matH (special materials for body and head), key (cache key) */
function makeAvatar(o) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const bones = JN.map((n, i) => { const b = new T.Bone(); b.name = n; const p = JP[i], a = JR[i], q = p < 0 ? [0, 0, 0] : JR[p]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); return b }); bones.forEach((b, i) => (JP[i] < 0 ? body : bones[JP[i]]).add(b));
  const s = (o.look === 'whale' || o.look === 'golem') ? .9 : .76, fk = o.look === 'ghost' ? null : (o.girl && faceKind(o.look) === 'smile' ? 'girl' : faceKind(o.look));
  let geos = o.key && RIGC[o.key];
  if (!geos) {
    const sp = !!o.mat, sh = o.mat || C_(o.shirt), pa = o.matP || C_(o.pants || '#2B3446'), skin = o.mat || C_(o.skin || '#F2C08B'), hc = o.matH || C_(HEADC[o.look] || o.skin || '#F2C08B'), fit = sp ? '' : o.fit || 'polo';
    const paw = !sp && HEADC[o.look] && !o.mat ? hc : skin, shoe = C_(o.shoes || '#23252C'), sole = C_(o.sole || '#E9EDF2'), wh = C_('#FFFFFF'), dark = new T.Color(o.shirt || '#888').multiplyScalar(.72), dk = mat(dark.getHex());
    // box on joint j, given in standing body coordinates (y = bottom)
    const bx = (j, w, h, d, m, x, y, z, r) => mesh(rboxL(w, h, d, r === undefined ? .1 : r), m, x - JR[j][0], y + h / 2 - JR[j][1], z - JR[j][2], bones[j]);
    const cyl = (j, r, w, m) => { const c = mesh(geoCyl(r, r, w, 14), m, 0, 0, 0, bones[j]); c.rotation.z = Math.PI / 2 };
    const over = fit === 'overall';
    bx(LT, 1, .3, .53, pa, 0, .97, 0, .09); bx(UT, 1.04, .8, .55, sh, 0, 1.24, 0, .13);
    if (!sp && !over) { bx(LT, 1.03, .08, .565, C_('#3A2618'), 0, 1.2, 0, .03); bx(LT, .16, .1, .03, mat(0xE8C04A), 0, 1.19, .28, .015) }
    [[LUA, LLA, LH, LUL, LLL, LF, 1], [RUA, RLA, RH, RUL, RLL, RF, -1]].forEach(([ua, la, ha, ul, ll, ft, sd]) => {
      const x = sd * .745, lx = sd * .255, slv = fit === 'tee' || fit === 'vest' || fit === 'apron' ? skin : sh;
      bx(ua, .42, .66, .45, slv === skin && !sp ? skin : sh, x, 1.38, 0, .11); if (slv === skin && !sp) bx(ua, .455, .38, .485, sh, x, 1.67, 0, .11);
      cyl(la, .2, .4, slv); bx(la, .4, .46, .42, slv, x, 1.04, 0, .1); if (fit === 'suit') bx(la, .41, .07, .43, wh, x, 1.06, 0, .03); if (fit === 'hoodie') bx(la, .43, .1, .45, dk, x, 1.06, 0, .04);
      bx(ha, .37, .24, .38, paw, x, .9, 0, .12); bx(ha, .13, .15, .15, paw, x - sd * .17, .97, .1, .05);
      bx(ul, .485, .58, .5, pa, lx, .48, 0, .1); cyl(ll, .225, .46, pa); bx(ll, .46, .5, .46, pa, lx, .12, 0, .08);
      bx(ft, .5, .17, .66, shoe, lx, .04, .06, .08); bx(ft, .52, .06, .69, sole, lx, 0, .06, .03);
    });
    if (!sp) {
      if (fit === 'suit') {
        bx(UT, .34, .56, .03, wh, 0, 1.47, .268, .012); [-1, 1].forEach(k => { const l = bx(UT, .15, .56, .04, dk, k * .165, 1.46, .28, .015); l.rotation.z = k * -.2 }); bx(UT, .05, .05, .02, dk, 0, 1.38, .285, .01); bx(UT, .05, .05, .02, dk, 0, 1.29, .285, .01); bx(UT, .16, .06, .02, wh, .32, 1.72, .284, .01);
        const tm = C_(o.tie || '#C0262E'); bx(UT, .12, .09, .05, tm, 0, 1.92, .285, .02); const t = bx(UT, .13, .4, .03, tm, 0, 1.53, .292, .012); t.userData.t = 1; bx(UT, .52, .09, .56, wh, 0, 1.975, 0, .04);
      } else if (fit === 'polo') { bx(UT, .54, .09, .57, dk, 0, 1.97, 0, .04); bx(UT, .13, .3, .03, dk, 0, 1.69, .268, .01); [1.74, 1.86].forEach(y => bx(UT, .045, .045, .02, wh, 0, y, .288, .01)) }
      else if (fit === 'tee') bx(UT, .5, .06, .5, dk, 0, 1.99, 0, .03);
      else if (fit === 'hoodie') { bx(UT, .92, .42, .34, sh, 0, 1.74, -.3, .15); bx(UT, .62, .1, .6, dk, 0, 1.95, 0, .05); bx(UT, .6, .26, .05, dk, 0, 1.3, .268, .02); [-1, 1].forEach(k => bx(UT, .03, .24, .02, wh, k * .1, 1.68, .285, .01)) }
      else if (fit === 'vest') { const y = mat(0xFFE14A, { emissive: 0x554400, emissiveIntensity: .4 }); [-1, 1].forEach(k => { bx(UT, .2, .74, .59, C_('#FF7A1A'), k * .37, 1.26, 0, .05); bx(UT, .08, .76, .605, y, k * .3, 1.255, 0, .02) }); bx(UT, 1.06, .09, .6, y, 0, 1.42, 0, .03) }
      else if (fit === 'apron') { bx(UT, .72, .62, .04, wh, 0, 1.26, .27, .02); bx(LT, .8, .34, .05, wh, 0, .8, .28, .02); [-1, 1].forEach(k => bx(UT, .08, .26, .58, wh, k * .3, 1.8, 0, .02)); bx(UT, .5, .08, .57, C_(o.tie || '#E8432F'), 0, 1.97, 0, .03) }
      else if (over) { bx(UT, .74, .46, .04, pa, 0, 1.24, .27, .02); [-1, 1].forEach(k => { bx(UT, .13, .8, .6, pa, k * .3, 1.255, 0, .03); bx(UT, .08, .08, .02, mat(0xE8C04A), k * .3, 1.66, .305, .01) }); bx(LT, 1.03, .12, .56, pa, 0, 1.2, 0, .04) }
      if (o.pack) { const pk = C_(o.pack); bx(UT, .7, .7, .3, pk, 0, 1.26, -.42, .1); bx(UT, .5, .3, .1, C_('#FFFFFF').color.getHex() === pk.color.getHex() ? dk : mat(pk.color.clone().multiplyScalar(.75).getHex()), 0, 1.32, -.58, .04); [-1, 1].forEach(k => bx(UT, .11, .7, .58, pk, k * .3, 1.36, .01, .03)) }
      if (o.badge) { bx(UT, .02, .4, .02, C_(o.badge), .1, 1.6, .285, .005); bx(UT, .16, .2, .02, wh, .1, 1.42, .29, .01); bx(UT, .1, .06, .02, C_(o.badge), .1, 1.53, .296, .005) }
    }
    mesh(rboxL(s, s, s, s * .17), hc, 0, s / 2, 0, bones[HD]);
    const hat = o.hat || o.look, covered = ['cap', 'hardhat', 'chef', 'captain', 'tophat', 'crown', 'wizard', 'winged', 'flatcap', 'elf', 'surfer'].includes(hat);
    if (!sp && !HEADC[o.look] && !['astro', 'ghost', 'mega'].includes(o.look) && o.hair !== 'none') hair(bones[HD], o.hair || 'short', o.hairc || HAIRC[0], s, covered);
    decorate(bones[HD], o.look, hc, s, o); if (o.hat) decorate(bones[HD], o.hat, hc, s, o);
    geos = mergeRig(bones, g); if (o.key) RIGC[o.key] = geos;
  }
  g.updateMatrixWorld(true); const sk = new T.Skeleton(bones), low = gfxLevel === 'low';
  geos.forEach(([geo, m]) => { const sm = new T.SkinnedMesh(geo, m); sm.castShadow = !m.transparent && !low; sm.receiveShadow = true; sm.boundingSphere = RIGSPH; body.add(sm); sm.bind(sk, new T.Matrix4()) });
  let face = null; if (fk) { face = new T.Mesh(PLANE62, faceMat(fk)); face.position.set(0, s * .48, s / 2 + .012); face.scale.setScalar(s / .76); bones[HD].add(face); face.userData.kind = fk }
  const av = { g, body, bones, face, la: bones[LH], ra: bones[RH], head: bones[HD], blinkT: rnd(1, 4), mood: '', moodT: 0, squash: 0, ph: Math.random() * 6, wave: 0, look: null, shared: !!o.key, A: newAnim() };
  sampleClip(CLIP.idle, 0, av.A.out); return av;
}
const PLANE62 = new T.PlaneGeometry(.64, .64);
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
  'Stockbroker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#E8432F', pants: '#1E2433' }, 'Lawyer Fox': { fit: 'suit', tie: '#1B1B22' }, 'Real Estate Agent': { fit: 'suit', hair: 'long', hairc: 4, girl: 1, tie: '#FF4F8B' }, 'Startup Founder': { fit: 'hoodie', hair: 'short', hairc: 2, pants: '#4A5C7A', shoes: '#FFFFFF' },
  'Banker Cat': { fit: 'suit', tie: '#1C8A14' }, 'Hedge Fund Shark': { fit: 'suit', tie: '#E8432F', pants: '#1E2433' }, 'Penguin Auditor': { fit: 'suit', tie: '#0EA5E0' }, 'Yacht Captain': { fit: 'suit', hair: 'short', hairc: 7, tie: '#1F3A5F', pants: '#FFFFFF', shoes: '#FFFFFF' },
  'Oil Baron': { fit: 'suit', hair: 'short', hairc: 7, tie: '#FFC928', pants: '#22252E' }, 'Gold Rush Grandpa': { fit: 'overall', hair: 'curly', hairc: 7, pants: '#5B4630', shirt: '#C0392B' }, 'The Insider': { fit: 'suit', hair: 'side', hairc: 5, tie: '#1B1B22', pants: '#14161C' },
  'Christmas Elf Accountant': { fit: 'polo', hair: 'none' }, 'Vampire Banker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#C0262E', pants: '#14161C' }, 'Surf Investor': { fit: 'tee', hair: 'long', hairc: 4, pants: '#22A7C9' }, 'Mercury, God of Trade': { fit: 'tee', hair: 'curly', hairc: 4, pants: '#F4F6F8' }, 'King Midas': { fit: 'suit', hair: 'long', hairc: 7, tie: '#FFC928', pants: '#7A1030' }
};
const HSTY = ['short', 'side', 'spiky', 'curly', 'bob', 'long', 'pony', 'bun', 'buzz'], GIRLS = new Set(['bob', 'long', 'pony', 'bun']);
function workerAvatar(k) {
  const { u, m } = parseK(k), tc = TIERS[u.t].c, key = 'w' + u.id + '|' + m; let mt = null, mh = null;
  if (!RIGC[key]) {
    if (m === 1) mt = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x5a3c00, emissiveIntensity: .25 });
    if (m === 2) mt = mat(0x9BEAFF, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a7fa0, emissiveIntensity: .4 });
    if (m === 3 || u.look === 'mega') { mt = new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: .6, roughness: .3 }); mt.userData.own = 1; RAINBOW.push(mt); if (u.look === 'mega') mh = mt }
    if (u.look === 'ghost') { mt = new T.MeshStandardMaterial({ color: 0xDDE6F2, transparent: true, opacity: .32, roughness: .2 }); mh = mt }
  }
  const w = WLOOK[u.name] || {};
  return makeAvatar(Object.assign({ key, look: u.look, skin: SKINS[u.id % SKINS.length], fit: u.t >= 4 ? 'suit' : 'polo', hair: HSTY[u.id % 9], tie: u.t >= 4 ? '#ffffff' : null }, w, { shirt: w.shirt || tc, hairc: HAIRC[w.hairc === undefined ? u.id % 10 : w.hairc], mat: mt, matH: mh }));
}
// a random passer-by
function townie(i) { const h = HSTY[i * 5 % 9]; return { shirt: ['#2E8BFF', '#45C25B', '#FFB000', '#A24CFF', '#FF4F8B', '#0EA5E0', '#E8432F', '#22D3FF', '#7EE33E', '#FFD24A'][i % 10], pants: ['#2B3446', '#4A5C7A', '#5B4630', '#22252E', '#7A8794'][i * 3 % 5], fit: ['tee', 'suit', 'hoodie', 'polo', 'tee', 'suit', 'hoodie'][i % 7], tie: '#C0262E', hair: h, girl: GIRLS.has(h), hairc: HAIRC[i * 7 % 10], skin: SKINS[i % 6], look: ['human', 'cap', 'glasses', 'headset', 'human', 'human', 'shades', 'human', 'cap', 'human'][i % 10], capc: [0x2E8BFF, 0xE8432F, 0x22283A][i % 3], shoes: ['#23252C', '#FFFFFF', '#E8432F'][i % 3], pack: i % 5 === 2 ? '#3B6EA5' : null, key: 't' + i } }
function blobShadow(r) { const b = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TX.blob, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b }
