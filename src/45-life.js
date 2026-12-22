/* ================= LIFE: workers, passers-by, other players, emotes ================= */
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d };
// one step towards a point: turns smoothly, walks, returns true on arrival
function stepTo(av, x, z, sp, dt) {
  const p = av.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), a = d > .02 ? angDiff(av.g.rotation.y, Math.atan2(dx, dz)) * (1 - Math.exp(-dt * 10)) : 0;
  av.g.rotation.y += a; av.turn = a / Math.max(dt, .001); const m = Math.min(d, sp * dt); if (d > 1e-4) { p.x += dx / d * m; p.z += dz / d * m } return d - m < .03;
}
function turnTo(av, ang, dt, k) { const a = angDiff(av.g.rotation.y, ang); av.g.rotation.y += a * (1 - Math.exp(-dt * (k || 8))) }
// ground height under a point (curbs, sidewalks, plaza, low steps)
function groundAt(x, z, y) { let g = 0; for (const c of COL) if (c.top > g && c.top <= y + .7 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) g = c.top; return g }

/* ---------- workers at their desks ---------- */
let wkSkip = 0;
function updWorkers(dt) {
  const [mx, mz] = toW(myPlot, 0, -20), dist2 = (P.x - mx) ** 2 + (P.z - mz) ** 2; let run = true;
  if (dist2 > 1600 && !cine) { wkSkip += dt; if (dist2 > 8100 || wkSkip < .1) run = false; else { dt = wkSkip; wkSkip = 0 } } else wkSkip = 0;
  deskVis.forEach((v, i) => {
    if (!v) return; const ds = deskSlots[i], here = ds.fl === curFloor; if (v.hold) v.av.g.scale.setScalar(.01); else if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt * 3); v.av.g.scale.setScalar(Math.max(.01, easeOutBack(v.pop))) }
    v.av.g.visible = v.sh.visible = v.plate.visible = here && !v.hold; const d = Math.hypot(P.x - ds.wx, P.z - ds.wz), near2 = here && d < 20;
    if (here && run) {
      const av = v.av; av.look = d < 7 && Math.abs(P.y - ds.wy) < 3 ? lookAt(av, P.x, P.y + 2.3, P.z, 7) : null; v.hi = (v.hi || 0) - dt;
      if (d < 4.2 && v.hi <= 0 && av.look && !cine) { v.hi = rnd(25, 60); if (Math.random() < .7) setJob(av, 'wave', 1.7) }
      animAvatar(av, dt, 'sit', 0, 0);
    }
    if (v.aura) { v.aura.visible = here && !v.hold; v.aura.rotation.z += dt * .8; v.aura.material.opacity = .5 + Math.sin(clock * 3 + i) * .25 }
    v.tag.visible = !v.hold && near2 && (d < 7.5 || curFloor > 0); if (v.mark) { v.mark.visible = !v.hold && near2; v.mark.position.y = ds.wy + 4.1 + Math.sin(clock * 4 + i) * .1 }
  });
}
// the whole team (or one sector) reacts: cheer, palm (bad news), stretch ...
function teamReact(job, sec, sector) { if (!ok3d) return; deskVis.forEach(v => { if (v && !v.hold && (!sector || parseK(v.k).u.sec === sector || parseK(v.k).u.sec === 'All')) setTimeout(() => setJob(v.av, job, sec + rnd(-.3, .5)), rnd(0, 350)) }) }

/* ---------- the new worker jumps out of the briefcase, says hello and runs to the desk ---------- */
const runners = [];
function jumpOut(r, av0) {
  const i = r.deskI, k = r.best.k, L = (x, z) => toW(myPlot, x, z), face0 = myPlot.rot ? Math.PI : 0;
  if (!k || !ok3d || runners.length >= 4) { if (av0) dropAvatar(av0); releaseDesk(i); return }
  const slot = i >= 0 && deskSlots[i] && !deskSlots[i].fl ? deskSlots[i] : null, up = !slot && floorsFor(st.ipo) > 0 && deskKeys().indexOf(k) >= LOBBY_DESKS, u = r.best.u;
  const sx = (slot ? (slot.x < 0 ? -1 : 1) : pick([-1, 1])) * rnd(1.5, 2), lz = TABLE_Z - 2.2, path = [];
  if (slot) { const ax = Math.abs(slot.x) > 5 ? Math.sign(slot.x) * 5 : 0, sd = Math.sign(ax - slot.x) || 1; path.push([ax, lz], [ax, slot.z - 1], [slot.x + sd * 1.25, slot.z - 1]) } else if (up) path.push([6, lz], [8.6, ELEV.z]);
  const av = av0 || workerAvatar(k), [fx, fz] = L(0, TABLE_Z), [tx, tz] = L(sx, lz), sh = blobShadow(.8); av.g.position.set(fx, 1.7, fz); av.g.scale.setScalar(.3); av.g.rotation.y = face0; S.add(av.g); S.add(sh); const job = { av }; runners.push(job);
  let ph = 0, t = 0, wp = 0, total = 0; const hello = av0 ? .1 : u.t >= 4 ? 1.35 : u.t >= 2 ? .5 : .12, sp = 7.5 + Math.min(4, u.t * .4);
  const end = () => { S.remove(av.g); S.remove(sh); sh.geometry.dispose(); sh.material.dispose(); dropAvatar(av); const n = runners.indexOf(job); if (n >= 0) runners.splice(n, 1) };
  const seat = () => { const v = i >= 0 && deskVis[i]; if (v && v.hold) { if (v.k === k && ph === 4) { v.pop = 1; v.av.g.scale.setScalar(1); v.av.A.out.set(av.A.out); v.av.A.st = 'idle' } v.hold = false } end() };
  anim((tt, dt) => {
    t += dt; total += dt; if (cine || curFloor || total > 9) { ph = 0; seat(); return false }
    sh.position.set(av.g.position.x, .3, av.g.position.z);
    if (ph === 0) { // flight out of the briefcase with a spin
      const p = Math.min(1, t / .62); av.g.position.set(lerp(fx, tx, p), lerp(1.7, .26, p) + Math.sin(p * Math.PI) * 2, lerp(fz, tz, p)); av.g.scale.setScalar(lerp(.3, 1, easeOutBack(Math.min(1, p * 1.25)))); av.g.rotation.y = face0 + (1 - p) * (u.t >= 4 ? 9.4 : 3.1); animAvatar(av, dt, 'air', 0, p < .5 ? 5 : -9);
      if (p >= 1) { ph = 1; t = 0; av.squash = .22; dust(tx, .26, tz, 5); if (u.t >= 4) { av.mood = 'happy'; av.moodT = 2.2; playAct(av, u.t >= 6 ? 'raise' : 'cheer', { full: true, sp: 1.25 }) } else if (u.t >= 2) { av.mood = 'happy'; av.moodT = 1; playAct(av, 'wave', { sp: 1.6, from: .3 }) } }
    } else if (ph === 1) { animAvatar(av, dt, 'idle', 0, 0); if (t > hello + .25) { stopAct(av); if (path.length) { ph = 2; t = 0 } else { ph = 5; t = 0 } } }
    else if (ph === 2) { const [x, z] = L(...path[wp]), done = stepTo(av, x, z, sp, dt); animAvatar(av, dt, 'walk', sp, 0); if (done && ++wp >= path.length) { ph = slot ? 3 : 6; t = 0; if (slot) av.sx = [av.g.position.x, av.g.position.z] } }
    else if (ph === 3) { // hop onto the chair
      const [x, z] = L(slot.x, slot.z - 1), p = Math.min(1, t / .38); av.g.position.set(lerp(av.sx[0], x, p), .26 + Math.sin(p * Math.PI) * .35, lerp(av.sx[1], z, p)); turnTo(av, face0, dt, 14); animAvatar(av, dt, 'sit', 0, 0); if (p >= 1) { ph = 4; seat(); return false }
    } else if (ph === 5) { // no free desk: into the team list
      animAvatar(av, dt, 'idle', 0, 0); const p = Math.min(1, t / .3); av.g.scale.setScalar(Math.max(.01, 1 - p)); if (p >= 1) { sparks(new T.Vector3(av.g.position.x, 1.4, av.g.position.z), new T.Color(TIERS[u.t].c), 10); if (!cur && !cine) { const [px, py] = toScreen(new T.Vector3(av.g.position.x, 1.6, av.g.position.z)); if (px > 0 && py > 0 && px < app.clientWidth && py < app.clientHeight) hudFly('coinf', '+1', px, py, $('[data-open=workers]'), 0, .6) } seat(); return false }
    } else { animAvatar(av, dt, 'idle', 0, 0); const p = Math.min(1, t / .35); av.g.scale.setScalar(Math.max(.01, 1 - p)); if (p >= 1) { SFX.ding(); seat(); return false } }
  });
}

/* ---------- passers-by ---------- */
function updWalkers(dt) {
  walkers.forEach(w => {
    const av = w.av, gx = w.w ? w.w[0] : av.g.position.x, gz = w.w ? w.w[1] : av.g.position.z, d2 = (gx - P.x) ** 2 + (gz - P.z) ** 2, far = d2 > (w.w ? 3600 : 6400); av.g.visible = !far; if (w.sh) w.sh.visible = !far; if (far) return;
    let q = dt; if (d2 > 1200) { w.sk = (w.sk || 0) + dt; if (w.sk < .07) return; q = w.sk; w.sk = 0 } // far away: fewer animation steps
    if (w.sit) { animAvatar(av, q, 'sit', 0, 0); return }
    const near2 = d2 < 40; w.hi = (w.hi || 0) - q; av.look = near2 ? lookAt(av, P.x, P.y + 2.3, P.z, 7) : null;
    if (near2 && w.hi <= 0 && av.look && Math.abs(av.look[0]) < 1.2 && !w.skate) { w.hi = rnd(20, 45); if (w.hail || Math.random() < .55) { playAct(av, 'wave'); av.mood = 'happy'; av.moodT = 1.6; if (w.wait > 0) w.wait = Math.max(w.wait, 2) } }
    if (w.still) { if (w.hail && w.hi < 12 && w.hi > 11.9) playAct(av, 'use'); animAvatar(av, q, 'idle', 0, 0); return }
    if (w.skate) { const k = w.skate, a0 = k.a; k.a += k.v * q; const x = k.cx + Math.cos(k.a) * k.r, z = k.cz + Math.sin(k.a) * k.r; av.g.position.set(x, .26, z); av.g.rotation.y = Math.atan2(-Math.sin(k.a) * k.v, Math.cos(k.a) * k.v); av.turn = -k.v * 6; animAvatar(av, q, 'walk', 1.7, 0); turnBones(av, k); return }
    const y0 = w.prom ? .2 : .22;
    if (w.wait > 0) { w.wait -= q; av.turn = 0; animAvatar(av, q, 'idle', 0, 0); if (w.wait <= 0) { if (w.prom) { w.tx = rnd(-3.5, 3.5); w.tz = w.sg * pick([38, 44, 52, 58, 76, 84]) } else { const wp = pick(WALK_PTS); w.tx = wp[0] + rnd(-2, 2); w.tz = wp[1] + rnd(-2, 2) } } }
    else { const sp = w.sp || (w.sp = rnd(1.7, 2.6)); if (stepTo(av, w.tx, w.tz, sp, q)) { w.wait = rnd(1.5, 6); if (Math.random() < .3) playAct(av, pick(['use', 'yes', 'thumbs', 'no'])) } animAvatar(av, q, 'walk', sp, 0) }
    // the promenade crosses the cross street at |z| 61..73: walk on the road level there
    av.g.position.y = w.prom && Math.abs(av.g.position.z) > 61 && Math.abs(av.g.position.z) < 73 ? 0 : y0; if (w.sh) w.sh.position.set(av.g.position.x, av.g.position.y + .03, av.g.position.z);
  });
}
// skaters glide: long slow strides with the arms behind the back
function turnBones(av, k) { const s = Math.sin(clock * 2.2 + k.r); av.bones[LT].rotation.set(.16, 0, s * .12); av.body.position.y = 0 }

/* ---------- other players: run between their office and the plaza, jump, dance and chat ---------- */
const PLY = [];
const CHAT = ['W pull!!', 'gg', 'who has Golden Bull?', 'my hamster is a legend', 'one more deal…', 'IPO soon!', 'lucky clover!!', 'need 3 more Interns', 'nice office!', 'brb subway', 'how do u get Diamond?', 'LETS GOOO', 'market is up!', 'the bell!!', 'trade?', 'Whale at 2% luck lol', 'follow me'];
const PFIT = [{ fit: 'hoodie', shirt: '#FF4F8B', hair: 'spiky', hairc: HAIRC[8], pants: '#22283A' }, { fit: 'tee', shirt: '#7EE33E', look: 'cap', capc: 0x22283A, hair: 'short', pants: '#4A5C7A', pack: '#FF4F8B' }, { fit: 'suit', shirt: '#A24CFF', tie: '#FFD24A', hair: 'long', girl: 1, hairc: HAIRC[4], pants: '#2B3446' }, { fit: 'hoodie', shirt: '#FFB000', look: 'fox', pants: '#3A2A22' }, { fit: 'suit', shirt: '#1E2433', tie: '#E8432F', look: 'crown', hair: 'side', hairc: HAIRC[5], pants: '#1E2433' }];
function chatTex(t) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 40px Fredoka, Arial, sans-serif'; const w = Math.ceil(g.measureText(t).width) + 56; c.width = w; c.height = 96; g.font = '700 40px Fredoka, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,.96)'; rr(g, 2, 2, w - 4, 70, 26); g.fill(); g.beginPath(); g.moveTo(w / 2 - 14, 70); g.lineTo(w / 2 + 14, 70); g.lineTo(w / 2, 92); g.fill(); g.fillStyle = '#12304A'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, 39); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return [x, w / 96] }
// a speech bubble over any character
function say(av, text, sec) {
  if (av.bub) { av.bub.t = 99 } const [tx, r] = chatTex(text), s = sprite(tx, .62 * r, .62, { depthTest: true }); s.renderOrder = 6; s.position.y = 4.05; s.material.toneMapped = false; av.g.add(s); const b = av.bub = { t: 0 };
  anim((tt, dt) => { b.t += dt; const k = b.t < .18 ? easeOutBack(b.t / .18) : b.t > sec ? Math.max(0, 1 - (b.t - sec) / .15) : 1; s.scale.set(.62 * r * k, .62 * k, 1); if (b.t > sec + .15) { av.g.remove(s); tx.dispose(); s.material.dispose(); if (av.bub === b) av.bub = null; return false } });
}
function buildPlayers() {
  PLOTS.filter(p => p.bot).slice(0, gfxLevel === 'low' ? 3 : 5).forEach((p, i) => {
    const av = makeAvatar(Object.assign({ skin: SKINS[i * 2 % 6], look: 'human', shoes: '#FFFFFF', sole: PFIT[i].shirt }, PFIT[i])), sg = p.rot ? 1 : -1; S.add(av.g); const sh = blobShadow(.9); S.add(sh); const tag = tagSprite(p.owner, ['#0EA5E0', '#45A82E', '#E08A00'][district(p.ipo)] || '#0EA5E0', Math.max(1.8, p.owner.length * .17)); tag.position.y = 3.4; av.g.add(tag);
    const b = { av, sh, p, sg, i, x: p.cx + rnd(-3, 3), z: sg * 95, y: .3, vy: 0, path: [], at: 'home', wait: rnd(0, 4), sp: rnd(8, 10), jt: rnd(2, 6), chat: rnd(4, 18), gr: true }; if (i % 2) { b.at = 'plaza'; const q = pick(WALK_PTS); b.x = q[0]; b.z = q[1] } av.g.position.set(b.x, .3, b.z); PLY.push(b);
  });
}
/* crowns for the three richest bosses: gold, silver, bronze */
const CROWN = []; let myPlace = 0;
function crownMesh(i) {
  if (!CROWN[i]) { const l = [new T.CylinderGeometry(.36, .32, .16, 20, 1, false).toNonIndexed()]; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, c = new T.ConeGeometry(.12, .3, 8).toNonIndexed(), b = new T.SphereGeometry(.055, 8, 6).toNonIndexed(); c.translate(Math.sin(a) * .27, .2, Math.cos(a) * .27); b.translate(Math.sin(a) * .27, .37, Math.cos(a) * .27); l.push(c, b) } CROWN[i] = [mergeGeometries(l, false), mat([0xFFC928, 0xDCE6F0, 0xD98A4A][i], { metalness: .8, roughness: .25, emissive: [0x6A4400, 0x3A4654, 0x4A2408][i], emissiveIntensity: .5 })] }
  const m = new T.Mesh(CROWN[i][0], CROWN[i][1]); m.position.y = 4.05; return m;
}
function updCrowns() {
  const top = rankRows('rich').rows.slice(0, 3).map(r => r[0]), put = (av, n) => { if (!av) return; const i = top.indexOf(n); if (av.crownI === i) return; if (av.crown) av.g.remove(av.crown); av.crownI = i; av.crown = i >= 0 ? crownMesh(i) : null; if (av.crown) av.g.add(av.crown) };
  PLY.forEach(b => put(b.av, b.p.owner)); put(pAv, 'You'); const me = top.indexOf('You') + 1;
  if (me && (!myPlace || me < myPlace) && st.crown !== me) { toast('You are the number ' + me + ' boss on the server!', 'gold'); SFX.fan(); sparks(new T.Vector3(P.x, P.y + 3.6, P.z), new T.Color(['#FFC928', '#DCE6F0', '#D98A4A'][me - 1]), 40) } myPlace = st.crown = me;
}
function nextTrip(b) {
  const s = b.sg, cx = b.p.cx, q = () => rnd(-1.6, 1.6);
  if (b.at === 'home') { b.path = [[cx + q(), s * 95.5], [cx + q(), s * 84.4], [q(), s * 84.4], [q(), s * 60], [q(), s * 38], [q(), s * 25]]; const w = pick(WALK_PTS); b.path.push([w[0] + q(), w[1] + q()]); b.at = 'plaza' }
  else if (Math.random() < .6) { const w = pick(WALK_PTS); b.path = [[w[0] + q(), w[1] + q()]] }
  else { b.path = [[q(), s * 22], [q(), s * 38], [q(), s * 60], [q(), s * 84.4], [cx + q(), s * 84.4], [cx + q(), s * 95.5]]; b.at = 'home' }
}
function updPlayers(dt) {
  PLY.forEach(b => {
    const av = b.av, d2 = (b.x - P.x) ** 2 + (b.z - P.z) ** 2, cd = (b.x - cam.position.x) ** 2 + (b.y + 2 - cam.position.y) ** 2 + (b.z - cam.position.z) ** 2, vis = d2 < 8100 && cd > (cine ? 90 : 5); av.g.visible = b.sh.visible = vis; let moving = false; b.jt -= dt; b.chat -= dt; b.stuck = (b.stuck || 0);
    if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { stopAct(av); nextTrip(b) } }
    else if (b.path.length) {
      const [x, z] = b.path[0], px = b.x, pz = b.z; moving = true; av.g.position.x = b.x; av.g.position.z = b.z; if (stepTo(av, x, z, b.sp, dt)) b.path.shift(); let nx = av.g.position.x, nz = av.g.position.z;
      for (const c of COL) { if (c.top < b.y + .7 || c.y0 > b.y + 2.4) continue; const qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), ex = nx - qx, ez = nz - qz, e2 = ex * ex + ez * ez; if (e2 < .3 && e2 > 1e-6) { const e = Math.sqrt(e2), pu = (.548 - e) / e; nx += ex * pu; nz += ez * pu } }
      b.x = nx; b.z = nz; const mv = Math.hypot(b.x - px, b.z - pz); b.stuck = mv < b.sp * dt * .25 ? b.stuck + dt : 0; if (b.stuck > .5 && b.gr) { b.vy = 20; b.gr = false } if (b.stuck > 2.5) { b.path.length = 0; b.stuck = 0 }
      if (b.jt < 0 && b.gr) { b.jt = rnd(2.5, 9); b.vy = 22; b.gr = false } if (!b.path.length) { b.wait = rnd(3, 9); if (Math.random() < .6) { const e = pick(['dance', 'wave', 'cheer', 'dance', 'robot', 'thumbs']); playAct(av, e, e === 'dance' || e === 'robot' ? { full: true, loop: b.wait - .4 } : { full: e === 'cheer' }); av.mood = 'happy'; av.moodT = b.wait } }
    }
    const g = groundAt(b.x, b.z, b.y); if (!b.gr || b.y > g + .06) { b.vy -= 70 * dt; b.y += b.vy * dt; b.gr = false; if (b.y <= g) { if (b.vy < -14) av.squash = .12; b.y = g; b.vy = 0; b.gr = true } } else b.y = g;
    av.g.position.set(b.x, b.y, b.z); b.sh.position.set(b.x, g + .03, b.z); if (!vis) return;
    if (b.chat < 0) { b.chat = rnd(14, 40); if (d2 < 900) say(av, pick(CHAT), 3.4) }
    if (!moving) { av.look = d2 < 80 ? lookAt(av, P.x, P.y + 2.3, P.z, 9) : null; av.turn = 0 } else av.look = null;
    animAvatar(av, dt, !b.gr ? 'air' : moving ? 'walk' : 'idle', moving ? b.sp : 0, b.vy);
  });
}
function playersReact(text) { PLY.forEach(b => { if ((b.x - P.x) ** 2 + (b.z - P.z) ** 2 < 900) { setTimeout(() => say(b.av, text || pick(['WOW', 'gg!!', 'no way', 'W']), 2.6), rnd(200, 900)); if (b.wait > 0) playAct(b.av, 'cheer', { full: true }) } }) }

/* ---------- your emotes ---------- */
const EMOTES = [['wave', 'Wave', {}], ['dance', 'Dance', { full: true, loop: 120 }], ['robot', 'Robot', { full: true, loop: 60 }], ['cheer', 'Cheer', { full: true }], ['thumbs', 'Thumbs', {}], ['sit', 'Sit', { full: true, loop: 900 }], ['magic', 'Power', { full: true }], ['rain', 'Money!', { full: true }]];
function doEmote(id) {
  if (!pAv || cine || !P.ground) return; const e = EMOTES.find(x => x[0] === id); if (!e) return; const clip = { sit: 'sitFloor', rain: 'throw', magic: 'raise' }[id] || id; if (isActing(pAv) && pAv.A.act.emote && pAv.A.act.id === id && e[2].loop) { stopAct(pAv); return } if (id === 'rain' && isActing(pAv) && pAv.A.act.id === id) return; playAct(pAv, clip, Object.assign({ fade: .2 }, e[2])); pAv.A.act.emote = true; pAv.A.act.id = id; pAv.mood = 'happy'; pAv.moodT = id === 'dance' ? 8 : 2; SFX.click();
  if (id === 'magic') setTimeout(() => sparks(new T.Vector3(P.x, P.y + 2.2, P.z), new T.Color('#A24CFF'), 30), 900);
  if (id === 'rain') setTimeout(() => { const at = new T.Vector3(P.x + Math.sin(P.face) * .8, P.y + 3, P.z + Math.cos(P.face) * .8); burst(at, 3); SFX.coin() }, 520);
  st.stats.emotes = (st.stats.emotes || 0) + 1; if (['wave', 'dance', 'robot', 'cheer'].includes(id)) PLY.forEach(b => { if (b.wait > 0 && (b.x - P.x) ** 2 + (b.z - P.z) ** 2 < 100) { b.wait = Math.max(b.wait, 5); setTimeout(() => playAct(b.av, id, id === 'dance' || id === 'robot' ? { full: true, loop: 4.5 } : { full: id === 'cheer' }), rnd(300, 900)) } });
}

/* ---------- Hugo: looks at you, talks with his hands, dances when you can go public ---------- */
let hgT = 0, hgHi = 0;
function updHugo(dt) {
  if (!hugoAv) return; const av = hugoAv, x = av.g.position.x, z = av.g.position.z, d = Math.hypot(P.x - x, P.z - z); if (d > 70 && !cine) return;
  const talk = !$('#hugo').hidden, ready = st.tut >= TDONE && st.cash >= ipoReq(); hgT -= dt; hgHi -= dt; av.look = d < 12 ? lookAt(av, P.x, P.y + 2.3, P.z, 12) : null; av.turn = 0;
  if (d < 9) { const a = Math.atan2(P.x - x, P.z - z); if (Math.abs(angDiff(av.g.rotation.y, a)) > .5 || av.trn) { av.trn = Math.abs(angDiff(av.g.rotation.y, a)) > .08; turnTo(av, a, dt, 5) } }
  if (talk) { av.mood = 'talk'; av.moodT = .4; if (hgT <= 0 && !isActing(av)) { hgT = rnd(1.6, 2.8); playAct(av, pick(['use', 'interact', 'yes', 'use'])) } }
  else if (ready && hgT <= 0) { hgT = 9; playAct(av, 'dance', { full: true, loop: 5 }); av.mood = 'happy'; av.moodT = 5 }
  else if (d < 7 && hgHi <= 0) { hgHi = 45; playAct(av, 'wave'); av.mood = 'happy'; av.moodT = 1.8 }
  animAvatar(av, dt, 'idle', 0, 0); if (hugoBang && hugoBang.visible) hugoBang.position.y = 3.9 + Math.sin(clock * 4) * .1;
}

function emoMenu(on) { const m = $('#emo'); m.hidden = on === undefined ? !m.hidden : !on; $('#emb').setAttribute('aria-expanded', !m.hidden) }
$('#emo').innerHTML = EMOTES.map((e, i) => `<button data-emo="${e[0]}"><kbd>${i + 1}</kbd>${e[1]}</button>`).join('');
$('#emo').addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if (b) { doEmote(b.dataset.emo); emoMenu(false) } });
$('#emb').addEventListener('click', () => { SFX.click(); emoMenu() });
