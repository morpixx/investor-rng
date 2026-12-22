/* ================= PLAYER, INPUT, CAMERA ================= */
const P = { x: 0, y: .3, z: 0, vx: 0, vz: 0, vy: 0, ground: true, face: 0, coyote: 0, buf: 0, wasAir: false, stepT: 0 };
let pBag = null, player = null, pAv = null, pTag = null, pShadow = null;
let yaw = Math.PI, pitch = .38, dist = 10.5, camD = 10.5, camUp = 0, shake = 0, lookY = 0;
const camPos = new T.Vector3(), keys = {}; let joy = { x: 0, y: 0 }, near = null;
function buildPlayer() {
  pAv = makeAvatar({ shirt: '#0EA5E0', pants: '#3A62A8', look: 'cap', fit: 'hoodie', hair: 'short', hairc: HAIRC[1], skin: '#E0AC69', capc: 0xFF4F8B, shoes: '#FFFFFF', sole: '#C3CDD8' }); player = pAv.g; S.add(player);
  const pb = new T.Group(); part(.16, .42, .6, mat(0x7A4A2A, { roughness: .4 }), 0, -.5, 0, pb, { r: .05 }); [-.1, .1].forEach(z => part(.05, .12, .04, mat(0x4A2C18), 0, -.12, z, pb, { r: .01 })); part(.06, .05, .26, mat(0x4A2C18), 0, -.02, 0, pb, { r: .02 }); [-.18, .18].forEach(z => part(.17, .07, .07, mat(0xE8C04A), 0, -.16, z, pb, { r: .01 })); pAv.la.add(pb); pb.position.set(0, -.2, .02); pBag = pb;
  pShadow = blobShadow(.9); S.add(pShadow); updTag();
  const h = st.pos ? { x: st.pos[0], z: st.pos[2], face: 0 } : myHome(); P.x = h.x; P.z = h.z; P.y = st.pos ? st.pos[1] : .3; P.face = h.face; yaw = h.face + Math.PI;
  if (app.clientHeight > app.clientWidth) { dist = camD = 14; pitch = .4 }
}
function updTag() { if (!player) return; if (pTag) { player.remove(pTag); pTag.material.map.dispose(); pTag.material.dispose() } const n = (st.gp.vip ? 'VIP · ' : '') + (st.title || 'You'); pTag = tagSprite(n, st.gp.vip ? '#FFB800' : '#0EA5E0', Math.max(1.6, n.length * .15)); pTag.position.set(0, 3.45, 0); player.add(pTag); updAura() }
// achievement auras around the player: golden, rainbow, collector
let auraM = null;
const AURAS = { eternal: ['Golden aura', 0xFFC928], mega: ['Rainbow aura', 0xFF4FD8], coll: ['Collector aura', 0x22D3FF] };
function updAura() {
  if (!player) return; if (auraM) { player.remove(auraM); auraM = null } const a = st.aura && st.ach[st.aura] && AURAS[st.aura]; if (!a) return;
  const m = new T.MeshBasicMaterial({ color: a[1], transparent: true, opacity: .7, side: T.DoubleSide, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }); if (st.aura === 'mega') RAINBOW.push(m);
  auraM = new T.Group(); const r = new T.Mesh(new T.RingGeometry(.95, 1.35, 36), m); r.rotation.x = -Math.PI / 2; r.position.y = .06; auraM.add(r);
  const c = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 3.2, 28, 1, true), m.clone()); c.material.opacity = .12; c.position.y = 1.6; auraM.add(c); player.add(auraM);
}
const bagQ = new T.Quaternion(), bagT = new T.Quaternion(), bagY = new T.Vector3(0, 1, 0);
function jump() { if (!cine) P.buf = .12 }
function inputVec() {
  if (cine) return [0, 0];
  let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x, iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + joy.y;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l } return [ix, iy]
}
function movePlayer(dt) {
  if (cine && cine.hold) return; // a cutscene moves the player itself
  const [ix, iy] = inputVec(); const run = keys.shift ? 1.55 : 1, sp = 9 * run;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const tx = (fx * iy + rx * ix) * sp, tz = (fz * iy + rz * ix) * sp, has = Math.hypot(ix, iy) > .05;
  const k = has ? 1 - Math.exp(-dt * (P.ground ? 11 : 4)) : 1 - Math.exp(-dt * (P.ground ? 13 : 2));
  P.vx = lerp(P.vx, tx, k); P.vz = lerp(P.vz, tz, k);
  if (P.ground) P.coyote = .1; else P.coyote -= dt; if (P.buf > 0) P.buf -= dt;
  if (P.buf > 0 && P.coyote > 0) { P.vy = 22; P.ground = false; P.coyote = 0; P.buf = 0; SFX.jump() }
  P.vy -= 70 * dt; if (P.vy < -60) P.vy = -60;
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt, ny = P.y + P.vy * dt;
  const rad = .62; let gnd = 0;
  const cols = COL.concat(deskCols);
  for (const c of cols) {
    if (c.top < 0) continue; const px = clamp(nx, c.x0, c.x1), pz = clamp(nz, c.z0, c.z1), dx = nx - px, dz = nz - pz, d2 = dx * dx + dz * dz;
    if (d2 >= rad * rad) continue; const step = c.top - P.y;
    // stand on it if we are above it, or step up onto curbs, sidewalks and low steps
    if (P.y >= c.top - .35 || (P.ground && step > 0 && step <= .65)) { if (d2 < rad * rad * .7 || step <= .65) gnd = Math.max(gnd, c.top); continue }
    if (ny < c.top - .05 && ny + 2.8 > c.y0) { if (d2 > 1e-6) { const d = Math.sqrt(d2), pu = (rad - d) / d; nx += dx * pu; nz += dz * pu } else { nx = P.x; nz = P.z } }
  }
  if (ny <= gnd) { if (!P.ground && P.vy < -14) { pAv.squash = clamp(-P.vy / 120, .08, .28); dust(nx, gnd, nz, 6); SFX.land() } ny = gnd; P.vy = 0; P.ground = true } else if (ny > gnd + .06) P.ground = false;
  P.x = nx; P.y = ny; P.z = nz;
  const spd = Math.hypot(P.vx, P.vz);
  const f0 = P.face; if (spd > .5 && has) { const tf = Math.atan2(P.vx, P.vz); let d = tf - P.face; d = wrapA(d); P.face += d * Math.min(1, dt * 14) }
  player.position.set(P.x, P.y, P.z); player.rotation.y = P.face; pShadow.position.set(P.x, gnd + .03, P.z); pShadow.material.opacity = clamp(1 - (P.y - gnd) / 6, .2, 1);
  { let tr = P.face - f0; tr = wrapA(tr); pAv.turn = tr / Math.max(dt, .001) } pAv.look = near && spd < 1 ? lookAt(pAv, near.x, P.y + 1.8, near.z, 6) : null;
  if (pAv.A.act && pAv.A.act.emote && (spd > 1 || !P.ground)) stopAct(pAv);
  animAvatar(pAv, dt, !P.ground ? 'air' : spd > .5 ? 'walk' : 'idle', spd, P.vy);
  if (pBag) { pBag.parent.getWorldQuaternion(bagQ).invert(); bagT.setFromAxisAngle(bagY, P.face); bagQ.multiply(bagT); pBag.quaternion.slerp(bagQ, 1 - Math.exp(-dt * 16)) } // the briefcase always hangs down
  if (P.ground && spd > 6) { P.stepT -= dt * spd; if (P.stepT < 0) { P.stepT = 5.5; dust(P.x - P.vx * .03, gnd, P.z - P.vz * .03, 1) } }
  near = null; let nd = 1e9; INTER.forEach(it => { if (!it.allFl && curFloor) return; const d = Math.hypot(P.x - it.x, P.z - it.z); if (d < it.r && d < nd) { nd = d; near = it } });
  const pr = $('#prompt'); if (near) { pr.hidden = false; $('#pt').textContent = near.label } else pr.hidden = true;
}
// share of the camera arm (0 to 1) that is free of walls for a view direction
function camFree(yw, pt) {
  const hx = P.x, hy = P.y + 2.4, hz = P.z, cp = Math.cos(pt), dx = Math.sin(yw) * cp * dist, dy = Math.sin(pt) * dist, dz = Math.cos(yw) * cp * dist; let tmin = 1;
  for (const c of COL) {
    if (!c.cam || (curFloor && c.mine)) continue; let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, mn, mx] of [[hx, dx, c.x0, c.x1], [hy, dy, c.y0, c.top], [hz, dz, c.z0, c.z1]]) { if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { hit = false; break } } else { let a = (mn - o) / d, b = (mx - o) / d; if (a > b) { const q = a; a = b; b = q } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { hit = false; break } } }
    if (hit && t0 > 0 && t0 < tmin) tmin = t0;
  } return tmin;
}
// turns the camera to the most open side, starting with the view from behind the player
function freeYaw() { let best = P.face + Math.PI, bv = 0; for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const v = camFree(P.face + Math.PI + a, pitch) - Math.abs(a) * .08; if (v > bv) { bv = v; best = P.face + Math.PI + a } } return best }
function updCam(dt) {
  const sy = Math.max(0, P.y - 1); sun.target.position.set(P.x, sy, P.z); sun.position.set(P.x + sunOff.x, sy + sunOff.y, P.z + sunOff.z); fill.target.position.set(P.x, sy, P.z); fill.position.set(P.x - sunOff.x, sy + 30, P.z - sunOff.z);
  if (auraM) { auraM.rotation.y += dt * 1.2; auraM.children[0].material.opacity = .55 + Math.sin(clock * 3) * .2 }
  if (player) player.visible = !!cine || camD > 1.9; // no view from inside the head
  if (cine) { if (cine.hold) return; if (cine.cut) { cam.position.copy(cine.cp); cine.cut = false } else cam.position.addScaledVector(cine.lp.clone().sub(cam.position).normalize(), cine.drift * dt); if (shake > 0) { shake = Math.max(0, shake - dt); cam.position.y += (Math.random() - .5) * shake } cam.lookAt(cine.lp); return }
  const hx = P.x, hy = P.y + 2.4, hz = P.z;
  const open = curFloor ? 1 : camFree(yaw, pitch); let up = open < .62 ? Math.min(.6, (.62 - open) * 1.3) : 0; if (up && camFree(yaw, Math.min(1.25, pitch + up)) <= open) up = 0; camUp = lerp(camUp, up, 1 - Math.exp(-dt * 4)); // a wall close behind: look down from higher up instead of into the back of the head
  const pt = curFloor ? Math.max(pitch, .62) : Math.min(1.25, pitch + camUp), cp = Math.cos(pt); let cx, cy, cz;
  const tmin = camFree(yaw, pt);
  const want = tmin < 1 ? Math.max(.02, tmin - .05) : 1, target = dist * want;
  camD = target < camD ? target : lerp(camD, target, 1 - Math.exp(-dt * 6));
  cx = hx + Math.sin(yaw) * cp * camD; cy = Math.max(.6, hy + Math.sin(pt) * camD); cz = hz + Math.cos(yaw) * cp * camD;
  camPos.set(cx, cy, cz); cam.position.copy(camPos);
  if (shake > 0) { shake = Math.max(0, shake - dt); cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake }
  cam.lookAt(hx, hy + lookY, hz);
}
const sunOff = new T.Vector3(30, 46, 34);

/* ---------- input wiring ---------- */
const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'SELECT' || a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && cur) { closePanel(); return } if (cur || isTyping()) return; const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)) { keys[k] = true; e.preventDefault() }
  if (k === ' ') jump(); if (k === 'e' && near && !e.repeat && !cine) near.act(); if (k === 'f' && !e.repeat) $('#go').click(); if (k === 'g' && !e.repeat && !cine) emoMenu(); if (!$('#emo').hidden && k >= '1' && k <= '8') { doEmote(EMOTES[k - 1][0]); emoMenu(false) }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false });
addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false) });
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); jump() });
addEventListener('touchstart', () => { if (!TOUCH) { TOUCH = true; app.classList.add('touch'); fit() } }, { once: true, passive: true });
const jw = $('#joy'), kn = $('#knob'); let jid = null;
function jmove(e) { const r = jw.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const mx = r.width * .36, l = Math.hypot(dx, dy); if (l > mx) { dx *= mx / l; dy *= mx / l } joy = { x: dx / mx, y: -dy / mx }; const s = 140 / r.width; kn.style.transform = `translate(${dx * s}px,${dy * s}px)` }
jw.addEventListener('pointerdown', e => { jid = e.pointerId; jw.setPointerCapture(jid); jmove(e) });
jw.addEventListener('pointermove', e => { if (e.pointerId === jid) jmove(e) });
const jend = e => { if (e.pointerId !== jid) return; jid = null; joy = { x: 0, y: 0 }; kn.style.transform = '' }; jw.addEventListener('pointerup', jend); jw.addEventListener('pointercancel', jend);
// The page itself must never zoom: one thumb on a button and one finger on the camera look like a pinch to the phone.
// iOS ignores the zoom rules of the page in some cases, so gestures are stopped here too, and a zoomed page is put back
['gesturestart', 'gesturechange', 'gestureend', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || (e.scale && e.scale !== 1))) e.preventDefault() }, { passive: false });
let zfT = 0; function zoomFix() {
  const v = window.visualViewport, m = document.querySelector('meta[name=viewport]'); if (!v || !m || v.scale < 1.02 || performance.now() - zfT < 500) return; zfT = performance.now();
  const c = m.content; m.content = c.replace('maximum-scale=1,', 'maximum-scale=1.001, minimum-scale=1,'); setTimeout(() => { m.content = c; scrollTo(0, 0); fit() }, 60)
}
if (window.visualViewport) { visualViewport.addEventListener('resize', zoomFix); setInterval(zoomFix, 1500) }
const ptrs = new Map(); let pinch0 = 0, dist0 = 0;
cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = dist } });
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) dist = clamp(dist0 * pinch0 / d, 6, 36); return }
  yaw -= (e.clientX - p.x) * .006; pitch = clamp(pitch + (e.clientY - p.y) * .004, -.05, 1.25); p.x = e.clientX; p.y = e.clientY;
});
const pend = e => { ptrs.delete(e.pointerId); pinch0 = 0 }; cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('wheel', e => { dist = clamp(dist + e.deltaY * .012, 6, 36); e.preventDefault() }, { passive: false });
