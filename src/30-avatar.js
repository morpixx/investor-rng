/* ================= AVATARS ================= */
const FACES = {};
function faceTex(kind) {
  if (FACES[kind]) return FACES[kind];
  const t = ctex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.lineCap = 'round';
    const eye = (x, y, closed, big) => { if (closed) { g.strokeStyle = '#1B1B22'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 10, y); g.quadraticCurveTo(x, y + 6, x + 10, y); g.stroke(); return } g.fillStyle = '#1B1B22'; g.beginPath(); g.ellipse(x, y, big ? 12 : 9, big ? 15 : 13, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3, y - 5, big ? 5 : 4, 0, 7); g.fill() };
    if (kind === 'robot' || kind === 'robotB') { g.fillStyle = '#22D3FF'; rr(g, 26, 44, 30, 16, 6); g.fill(); rr(g, 72, 44, 30, 16, 6); g.fill(); g.fillStyle = '#22D3FF'; g.fillRect(40, 86, 48, 6); return }
    if (kind === 'cool' || kind === 'coolB') { g.fillStyle = '#111'; rr(g, 18, 40, 40, 22, 8); g.fill(); rr(g, 70, 40, 40, 22, 8); g.fill(); g.fillRect(56, 46, 16, 5); g.strokeStyle = '#1B1B22'; g.lineWidth = 6; g.beginPath(); g.moveTo(46, 88); g.quadraticCurveTo(64, 98, 82, 86); g.stroke(); return }
    const closed = kind.endsWith('B'), wow = kind === 'wow', animal = kind.startsWith('animal');
    eye(42, 52, closed, wow); eye(86, 52, closed, wow);
    g.fillStyle = 'rgba(255,120,140,.45)'; g.beginPath(); g.ellipse(28, 76, 10, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(100, 76, 10, 6, 0, 0, 7); g.fill();
    if (animal) { g.fillStyle = '#E86B7E'; g.beginPath(); g.ellipse(64, 72, 7, 5, 0, 0, 7); g.fill() }
    g.strokeStyle = '#1B1B22'; g.lineWidth = 6;
    if (wow) { g.fillStyle = '#1B1B22'; g.beginPath(); g.ellipse(64, 92, 9, 11, 0, 0, 7); g.fill() }
    else { g.beginPath(); g.moveTo(46, 86); g.quadraticCurveTo(64, 102, 82, 86); g.stroke() }
  });
  return FACES[kind] = t;
}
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
function makeAvatar(o) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const sh = o.mat || mat(new T.Color(o.shirt).getHex()), pa = o.matP || mat(new T.Color(o.pants || '#2B3446').getHex());
  const hc = o.matH || mat(new T.Color(HEADC[o.look] || o.skin || '#F2C08B').getHex());
  const skin = o.mat || mat(new T.Color(o.skin || '#F2C08B').getHex());
  part(1.02, 1.02, .54, sh, 0, 1, 0, body, { r: .12 });
  if (o.tie) part(.16, .5, .04, mat(o.tie), 0, 1.42, .28, body, { r: .02 });
  const head = new T.Group(); head.position.set(0, 2.02, 0); body.add(head);
  const s = (o.look === 'whale' || o.look === 'golem') ? .9 : .74;
  part(s, s, s, hc, 0, 0, 0, head, { r: s * .2 });
  let face = null;
  if (o.look !== 'ghost') { const fk = faceKind(o.look); face = new T.Mesh(new T.PlaneGeometry(.62, .62), new T.MeshStandardMaterial({ map: faceTex(fk), transparent: true, alphaTest: .4, roughness: .6 })); face.position.set(0, s * .48, s / 2 + .012); head.add(face); face.userData.kind = fk }
  decorate(head, o.look, hc, s, o); if (o.hat) decorate(head, o.hat, hc, s, o);
  if (o.hood) part(.9, .5, .34, sh, 0, 1.78, -.3, body, { r: .15 });
  const limb = (x, y, m, hand, foot) => { const p = new T.Group(); p.position.set(x, y, 0); body.add(p); part(.46, .98, .46, m, 0, -1, 0, p, { r: .1 }); if (hand) part(.44, .2, .44, hand, 0, -1.02, 0, p, { r: .1 }); if (foot) part(.48, .18, .54, foot, 0, -1, .03, p, { r: .07 }); return p };
  const shoe = mat(0x23252C);
  g.traverse(o => { if (o.isMesh) o.castShadow = false }); body.children[0].castShadow = true;
  const av = { g, body, head, face, la: limb(-.76, 1.96, sh, skin), ra: limb(.76, 1.96, sh, skin), ll: limb(-.26, 1.02, pa, null, shoe), rl: limb(.26, 1.02, pa, null, shoe), blinkT: rnd(1, 4), mood: '', moodT: 0, squash: 0, ph: Math.random() * 6, wave: 0 };
  return av;
}
function setFace(av, kind) { if (!av.face) return; const base = av.face.userData.kind; let k = base; if (kind === 'blink') k = base + 'B'; if (kind === 'wow' && base !== 'robot' && base !== 'cool') k = 'wow'; const t = faceTex(k); if (av.face.material.map !== t) { av.face.material.map = t; av.face.material.needsUpdate = true } }
function animAvatar(av, dt, mode, speed, vy) {
  av.ph += dt * (mode === 'walk' ? Math.max(4, speed * .95) : 2);
  av.blinkT -= dt; if (av.moodT > 0) av.moodT -= dt;
  if (av.blinkT < 0) { setFace(av, 'blink'); if (av.blinkT < -.12) { av.blinkT = rnd(2.5, 5); setFace(av, av.moodT > 0 ? av.mood : '') } } else setFace(av, av.moodT > 0 ? av.mood : '');
  const { la, ra, ll, rl, body } = av; const s = Math.sin(av.ph);
  if (mode === 'sit') { ll.rotation.x = rl.rotation.x = -1.45; la.rotation.x = -1.15 + Math.sin(av.ph * 4.5) * .08; ra.rotation.x = -1.15 + Math.sin(av.ph * 4.5 + 1.6) * .08; body.position.y = Math.abs(Math.sin(av.ph * .5)) * .015 }
  else if (mode === 'air') { const up = vy > 0 ? 1 : .6; la.rotation.x = ra.rotation.x = lerp(la.rotation.x, -2.7 * up, dt * 12); la.rotation.z = .25; ra.rotation.z = -.25; ll.rotation.x = lerp(ll.rotation.x, .45, dt * 12); rl.rotation.x = lerp(rl.rotation.x, -.25, dt * 12) }
  else if (mode === 'walk') { const a = clamp(speed / 9, .35, 1.25); la.rotation.x = s * .95 * a; ra.rotation.x = -s * .95 * a; ll.rotation.x = -s * .85 * a; rl.rotation.x = s * .85 * a; la.rotation.z = ra.rotation.z = 0; body.position.y = Math.abs(Math.cos(av.ph)) * .09 * a }
  else { const b = Math.sin(av.ph) * .05; la.rotation.x = lerp(la.rotation.x, b, dt * 8); ra.rotation.x = lerp(ra.rotation.x, -b, dt * 8); la.rotation.z = lerp(la.rotation.z, .06, dt * 8); ra.rotation.z = lerp(ra.rotation.z, -.06, dt * 8); ll.rotation.x = lerp(ll.rotation.x, 0, dt * 10); rl.rotation.x = lerp(rl.rotation.x, 0, dt * 10); body.position.y = lerp(body.position.y, 0, dt * 8) }
  if (av.wave > 0) { av.wave -= dt; ra.rotation.x = -2.9; ra.rotation.z = -.3 + Math.sin(av.ph * 6) * .35 }
  if (av.squash > 0) av.squash = Math.max(0, av.squash - dt * 1.6);
  const q = av.squash; body.scale.set(1 + q * .6, 1 - q, 1 + q * .6);
}
const SKINS = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC', '#F2C08B'];
const RAINBOW = [];
function workerAvatar(k) {
  const { u, m } = parseK(k); const tc = TIERS[u.t].c; let mt = null, mh = null;
  if (m === 1) mt = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x5a3c00, emissiveIntensity: .25 });
  if (m === 2) mt = mat(0x9BEAFF, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a7fa0, emissiveIntensity: .4 });
  if (m === 3 || u.look === 'mega') { mt = new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: .6, roughness: .3 }); RAINBOW.push(mt); if (u.look === 'mega') mh = mt }
  if (u.look === 'ghost') { mt = new T.MeshStandardMaterial({ color: 0xDDE6F2, transparent: true, opacity: .32, roughness: .2 }); mh = mt }
  return makeAvatar({ shirt: tc, mat: mt, matH: mh, look: u.look, skin: SKINS[u.id % SKINS.length], tie: u.t >= 4 && !mt ? '#ffffff' : null });
}
function blobShadow(r) { const b = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TX.blob, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b }
