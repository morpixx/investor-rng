/* ================= WORLD UPDATE ================= */
function updWorld(dt) {
  cars.forEach(c => { const p = loopPos(c.s, c.L), q = loopPos(c.s + 3.5, c.L); const dx = P.x - q.x, dz = P.z - q.z; const blocked = dx * dx + dz * dz < 10 || (cine && cine.truckZone && Math.abs(q.z - PLOT_Z + 3.6) < 2 && Math.abs(q.x - myPlot.cx) < 14); c.v = lerp(c.v, blocked ? 0 : c.v0, 1 - Math.exp(-dt * 5)); c.s += c.v * dt; c.g.position.set(p.x, 0, p.z); c.g.rotation.y = p.h; c.g.visible = (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 14400 });
  walkers.forEach(w => {
    const av = w.av, far = w.w ? (w.w[0] - P.x) ** 2 + (w.w[1] - P.z) ** 2 > 3600 : (av.g.position.x - P.x) ** 2 + (av.g.position.z - P.z) ** 2 > 6400; av.g.visible = !far; if (w.sh) w.sh.visible = !far; if (far) return;
    if (w.sit) { animAvatar(av, dt, 'sit', 0, 0); return }
    if (w.still) { animAvatar(av, dt, 'idle', 0, 0); return }
    if (w.skate) { const k = w.skate; k.a += k.v * dt; const x = k.cx + Math.cos(k.a) * k.r, z = k.cz + Math.sin(k.a) * k.r; av.g.position.set(x, .26, z); av.g.rotation.y = Math.atan2(-Math.sin(k.a), Math.cos(k.a)) * -1 + Math.PI; animAvatar(av, dt, 'walk', 4, 0); return }
    const y0 = w.prom ? .2 : .22;
    if (w.wait > 0) { w.wait -= dt; animAvatar(av, dt, 'idle', 0, 0); if (w.wait <= 0) { if (w.prom) { w.tx = rnd(-3.5, 3.5); w.tz = w.sg * pick([38, 44, 52, 58, 76, 84]) } else { const wp = pick(WALK_PTS); w.tx = wp[0] + rnd(-2, 2); w.tz = wp[1] + rnd(-2, 2) } } }
    else { const dx = w.tx - av.g.position.x, dz = w.tz - av.g.position.z, d = Math.hypot(dx, dz); if (d < .4) w.wait = rnd(1.5, 5); else { const sp = 3.6; av.g.position.x += dx / d * sp * dt; av.g.position.z += dz / d * sp * dt; av.g.rotation.y = Math.atan2(dx, dz); animAvatar(av, dt, 'walk', sp, 0) } }
    // the promenade crosses the cross street at |z| 61..73: walk on the road level there
    av.g.position.y = w.prom && Math.abs(av.g.position.z) > 61 && Math.abs(av.g.position.z) < 73 ? 0 : y0; if (w.sh) w.sh.position.set(av.g.position.x, av.g.position.y + .03, av.g.position.z);
  });
  birds.forEach(b => {
    if (b.fly > 0) { b.fly -= dt; b.v.y += dt * 3; b.g.position.addScaledVector(b.v, dt); b.g.rotation.z = Math.sin(clock * 30) * .3; if (b.fly <= 0) { b.g.position.set(rnd(-24, 24), .22, rnd(-18, 18)); b.g.rotation.z = 0 } return }
    b.t -= dt; b.h.rotation.x = b.t % 1 < .2 ? .6 : 0; if (b.t < 0) { b.t = rnd(1, 3); b.g.rotation.y = rnd(0, 6) }
    if (Math.hypot(P.x - b.g.position.x, P.z - b.g.position.z) < 3.5) { b.fly = 4; const a = Math.atan2(b.g.position.x - P.x, b.g.position.z - P.z); b.v.set(Math.sin(a) * 6, 4, Math.cos(a) * 6); b.g.rotation.y = a }
  });
  steams.forEach(s => { s.t -= dt; if (s.t < 0) { s.t = .35; const p = sprite(TX.puff, 1, 1, { opacity: .5 }); p.position.set(s.x + rnd(-.3, .3), .2, s.z + rnd(-.3, .3)); S.add(p); anim((tt, d2) => { p.position.y += d2 * 1.6; const k = 1 + tt * 1.6; p.scale.set(k, k, 1); p.material.opacity = Math.max(0, .5 - tt * .25); if (tt > 2) { S.remove(p); p.material.dispose(); return false } }) } });
  if (!RM) { clouds.forEach(c => { const a = Math.atan2(c.position.z, c.position.x) + dt * .004; const r = Math.hypot(c.position.x, c.position.z); c.position.x = Math.cos(a) * r; c.position.z = Math.sin(a) * r }); bubbles.forEach(b => { b.position.y += b.userData.v * dt; b.position.x += Math.sin(clock + b.userData.v * 9) * dt * .3; if (b.position.y > 14) { b.position.y = .5; b.position.x = rnd(-28, 28); b.position.z = rnd(-20, 20) } }) }
  RAINBOW.forEach(m => { m.color.setHSL((clock * .25) % 1, .9, .55); m.emissive.setHSL((clock * .25) % 1, .9, .3) });
  deskVis.forEach((v, i) => { if (!v) return; if (v.hold) v.av.g.scale.setScalar(.01); else if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt * 3); v.av.g.scale.setScalar(Math.max(.01, easeOutBack(v.pop))) } animAvatar(v.av, dt, 'sit', 0, 0); if (v.aura) { v.aura.visible = !v.hold; v.aura.rotation.z += dt * .8; v.aura.material.opacity = .5 + Math.sin(clock * 3 + i) * .25 } const ds = deskSlots[i], near = ds.fl === curFloor && Math.hypot(P.x - ds.wx, P.z - ds.wz) < 20; v.tag.visible = !v.hold && near; if (v.mark) { v.mark.visible = !v.hold && near; v.mark.position.y = ds.wy + 4.1 + Math.sin(clock * 4 + i) * .1 } });
  if (hugoAv) { animAvatar(hugoAv, dt, 'idle', 0, 0); const [hx, hz] = [hugoAv.g.position.x, hugoAv.g.position.z]; if (Math.hypot(P.x - hx, P.z - hz) < 8) { const a = Math.atan2(P.x - hx, P.z - hz); let d = a - hugoAv.g.rotation.y; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; hugoAv.g.rotation.y += d * Math.min(1, dt * 5) } if (hugoBang && hugoBang.visible) hugoBang.position.y = 3.9 + Math.sin(clock * 4) * .1 }
  if (inspectorAv && inspectorAv.g.visible) animAvatar(inspectorAv, dt, 'idle', 0, 0);
  if (bellRing && bellRing.visible) { bellRing.rotation.z += dt; bellRing.material.opacity = .5 + Math.sin(clock * 4) * .3 }
  coinT += dt; if (coinT > 1.6) { coinT = 0; const vis = []; deskVis.forEach((v, i) => { if (v && !v.hold && deskSlots[i].fl === curFloor) vis.push(i) }); if (vis.length) { incI++; const i = vis[incI % vis.length], s = deskSlots[i]; if (Math.hypot(P.x - s.wx, P.z - s.wz) < 22) { const k = st.desks[i], e = eff(k, true) * mult() * 2.2; popAt(s.wx, s.wy + 3.4, s.wz + (myPlot.rot ? 1.2 : -1.2), '#3FB523', '+$' + fmt(e), 1.9); if (!cine && !cur && incI % 3 === 0) { const [sx, sy] = toScreen(new T.Vector3(s.wx, s.wy + 3.4, s.wz)); if (sx > 0 && sy > 0 && sx < app.clientWidth && sy < app.clientHeight) hudFly('coinf', '$', sx, sy, $('#cash .coin'), 0, .6) } } } }
  if (curFloor && P.y < floorY(curFloor - 1) - 2) setFloor(0); // fell out somehow: back to the lobby
  updNight(dt); if (subBeacon) { subBeacon.visible = st.tut >= TDONE && !st.visited; subBeacon.material.opacity = .25 + Math.sin(clock * 3) * .1 }
  if (!st.visited && Math.abs(P.x) < 32 && Math.abs(P.z) < 24) st.visited = true;
  if (stageBall) { stageBall.visible = nyLeft !== null || st.boost.ny > 0; if (nyLeft !== null) stageBall.position.y = 1.6 + 6.6 * clamp(nyLeft / 60, 0, 1); stageBall.rotation.y += dt }
  if (riverMat) riverMat.color.setHSL(.57, .58, .42 + Math.sin(clock * .7) * .02);
  if (tickerTex) tickerTex.offset.x = (tickerTex.offset.x + dt * .03) % 1;
}

/* ================= LOOP ================= */
let incI = 0;
// places on the plaza where people like to stand (free of the stage, the lounge, the rink and the Exchange)
const WALK_PTS = [[-6, -8], [2, -10], [8, -6], [6, 6], [-4, 9], [3, 12], [10, 12], [-2, 18], [-24, 18], [24, 16], [-26, -10], [24, -12], [0, 4], [-8, 14], [12, -14]];
let last = performance.now(), clock = 0, acc = 0, clT = 0, saveT = 0, todT = 0, boardT = 0, fpsT = 0, fpsN = 0, slow = 0, stageT = 0, rushT = 0;
const DEBUG = location.search.includes('debug');
// Hugo announces the Wall Street Rush from Friday on
function rushTell() { if (st.tut < TDONE || !rushSoon() || rushOn()) return; rushT -= 1; if (rushT <= 0) { rushT = 1800; setTimeout(() => hugoPop('Wall Street Rush on Saturday at 19:00 CET: ×10 luck for everyone for 30 minutes!', 7), 4000) } }
function fit() {
  // HUD is laid out for a 900 x 400 landscape phone (430 x 860 portrait) and scaled to the screen
  const w = app.clientWidth, h = app.clientHeight; const k = w >= h ? clamp(Math.min(w / 900, h / 400), .72, 1.6) : clamp(Math.min(w / 440, h / 860), .72, 1.4); app.style.setProperty('--k', k.toFixed(3));
  if (R) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (composer) { composer.setSize(w, h); if (bloom) bloom.resolution.set(w / 2, h / 2) } }
}
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
  const inc = income(); st.cash += inc * dt; st.earned += inc * dt; st.play += dt;
  if (st.q.list.some(i => QPOOL[i][0] === 'earn')) { st.q.prog.earnAmt = (st.q.prog.earnAmt || 0) + inc * dt; if (st.q.prog.earnAmt >= st.q.earn0) st.q.prog.earn = 1 }
  Object.keys(st.boost).forEach(k => { if (st.boost[k] > 0) st.boost[k] = Math.max(0, st.boost[k] - dt) });
  if (cool > 0) cool = Math.max(0, cool - dt);
  if (st.up.auto && st.autoOn && cool <= 0 && !cine) doDeal(false);
  if (hugoT > 0) { hugoT -= dt; if (hugoT <= 0) $('#hugo').hidden = true } if (st.tut < TDONE) spotTick()
  nyTick(dt); stageT += dt; if (stageT > 1) { stageT = 0; drawStage(); rushTell() }
  clT += dt; if (clT >= 60) { clT = 0; cloverTick() }
  newsTick(dt); crashTick(dt); taxTick(dt);
  marketT -= dt; if (marketT <= 0) { restock(); if (cur === 'market') render('market') }
  if (st.set.time === 'auto') { st.tod = (st.tod + dt / 1200) % 1; todT += dt; if (todT > 1) { todT = 0; applySky() } }
  if (cardT > 0) { cardT -= dt; if (cardT <= 0) $('#card').classList.remove('on') }
  if (banT > 0) { banT -= dt; if (banT <= 0) $('#ban').classList.remove('on') }
  questsToday();
  if (ok3d) {
    movePlayer(dt); updWorld(dt); for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; if (a.f(a.t, dt) === false) anims.splice(i, 1) } updCam(dt);
    if (composer) composer.render(); else R.render(S, cam);
    fpsT += dt; fpsN++; if (fpsT > 3) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (!DEBUG && !lowGfx && fps < (gfxLevel === 'high' ? 40 : 26)) { slow++; if (slow >= 2) { slow = 0; st.set.gfx = gfxLevel === 'high' ? 'mid' : 'low'; setupPost(); applySky(); toast('Graphics set to ' + (st.set.gfx === 'mid' ? 'Medium' : 'Low') + ' for a smoother game (Settings)') } } else slow = 0 }
    boardT += dt; if (boardT > 6) { boardT = 0; drawBoards() }
  }
  acc += dt; if (acc > .12) { acc = 0; tickHud() }
  saveT += dt; if (saveT > 10) { saveT = 0; checkAch(); save() }
  requestAnimationFrame(loop)
}

/* ================= BOOT ================= */
function start(data) {
  load(data); questsToday(); st.armed = null;
  new ResizeObserver(fit).observe(app); fit();
  const sf = st.floor || 0; // building the world resets the floor, so remember where you were
  try { initRenderer(); buildWorld(); buildPlayer(); ok3d = true; if (sf > 0 && sf <= floorsFor(st.ipo)) setFloor(sf, { move: Math.abs(P.y - floorY(sf - 1)) > 1 }); else if (P.y > 3) { const h = myHome(); P.x = h.x; P.z = h.z; P.y = .3 } } catch (err) { console.error(err); ok3d = false; $('#load').textContent = 'The 3D world could not start in this browser. Try another browser or device.' }
  applySky();
  const away = Math.min((Date.now() - (st.last || Date.now())) / 1000, (2 + st.up.off * .5) * 3600);
  if (away > 60 && st.desks.length) {
    const rate = (st.gp.off2 ? 1 : .5) * (onDeskId(28) ? 1.1 : 1), g = baseIncome() * away * rate; st.cash += g; st.earned += g; const found = [0, 0, 0], mins = away / 60;
    st.desks.slice(0, deskN()).forEach(k => { CLCH[parseK(k).u.t].forEach((c, j) => { const mean = c * mins * (1 + .05 * st.sup.clover); found[j] += Math.floor(mean) + (Math.random() < mean % 1 ? 1 : 0) }) }); st.cl.g += found[0]; st.cl.o += found[1]; st.cl.d += found[2];
    awayHtml = `<p class="big">+$${fmt(g)}</p><p>While you were away for ${fmtH(away)}, your workers earned money at ${Math.round(rate * 100)}% speed${found.some(Boolean) ? ' and found ' + [found[0] && found[0] + ' green', found[1] && found[1] + ' golden', found[2] && found[2] + ' diamond'].filter(Boolean).join(', ') + ' clovers' : ''}.</p><button class="btn lime" data-act="close">Back to work</button>`; setTimeout(() => openPanel('away'), 500)
  }
  if (!st.daily.last && st.daily.day === 0 && st.deals === 0) { grant(DAILY[0][1]); st.daily.day = 1; st.daily.last = today() } // progress never starts at zero
  restock(); syncDesks(); drawAll(); fit(); updAura();
  if (ok3d) { $('#load').hidden = true; requestAnimationFrame(t => { last = t; loop(t) }) }
}
if (DEBUG) window.__ir = { teleport, P, applySky, doIPO, get cine() { return cine }, get fx() { return fxMode }, lootFx, dropPackage, rideSubway, rideElevator, get floor() { return curFloor }, rebuild: () => { buildPlayerBuilding(); buildDesks(); buildDecor() }, camAt: (a, b2) => { cine = a ? { cp: new T.Vector3(...a), lp: new T.Vector3(...b2), cut: true, drift: 0 } : null }, get busy() { return busy }, get dbg() { return { lamps: LAMPS.length, pool: poolMat && poolMat.opacity, halo: haloMat && haloMat.opacity, dayF, dyn: dynL.map(l => +l.intensity.toFixed(1)), ol: officeLight && officeLight.intensity, calls: R.info.render.calls } }, get st() { return st }, setYaw: v => yaw = v, setPitch: v => pitch = v, setDist: v => { dist = camD = v }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, geos: R.info.memory.geometries, tex: R.info.memory.textures }) };
window.claude?.hot?.snapshot?.(() => { save(); return JSON.parse(JSON.stringify(st)) });
addEventListener('visibilitychange', () => { if (document.hidden) save() });
const boot = d => { const go = () => start(d); const f = document.fonts && document.fonts.ready; if (f) Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(go); else go() };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? null);
