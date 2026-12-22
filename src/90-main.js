/* ================= WORLD UPDATE ================= */
function updWorld(dt) {
  cars.forEach(c => { const p = loopPos(c.s, c.L), q = loopPos(c.s + 3.5, c.L); const dx = P.x - q.x, dz = P.z - q.z; const blocked = dx * dx + dz * dz < 10 || (cine && cine.truckZone && Math.abs(q.z - PLOT_Z + 3.6) < 2 && Math.abs(q.x - myPlot.cx) < 14); c.v = lerp(c.v, blocked ? 0 : c.v0, 1 - Math.exp(-dt * 5)); c.s += c.v * dt; c.g.position.set(p.x, 0, p.z); c.g.rotation.y = p.h; c.g.visible = (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 14400 });
  updWalkers(dt); updPlayers(dt); updWorkers(dt); updDoors(dt);
  birds.forEach(b => {
    if (b.fly > 0) { b.fly -= dt; b.v.y += dt * 3; b.g.position.addScaledVector(b.v, dt); b.g.rotation.z = Math.sin(clock * 30) * .3; if (b.fly <= 0) { b.g.position.set(rnd(-24, 24), .22, rnd(-18, 18)); b.g.rotation.z = 0 } return }
    b.t -= dt; b.h.rotation.x = b.t % 1 < .2 ? .6 : 0; if (b.t < 0) { b.t = rnd(1, 3); b.g.rotation.y = rnd(0, 6) }
    if (Math.hypot(P.x - b.g.position.x, P.z - b.g.position.z) < 3.5) { b.fly = 4; const a = Math.atan2(b.g.position.x - P.x, b.g.position.z - P.z); b.v.set(Math.sin(a) * 6, 4, Math.cos(a) * 6); b.g.rotation.y = a }
  });
  steams.forEach(s => { s.t -= dt; if (s.t < 0) { s.t = .35; const p = sprite(TX.puff, 1, 1, { opacity: .5 }); p.position.set(s.x + rnd(-.3, .3), .2, s.z + rnd(-.3, .3)); S.add(p); anim((tt, d2) => { p.position.y += d2 * 1.6; const k = 1 + tt * 1.6; p.scale.set(k, k, 1); p.material.opacity = Math.max(0, .5 - tt * .25); if (tt > 2) { S.remove(p); p.material.dispose(); return false } }) } });
  if (!RM) { clouds.forEach(c => { const a = Math.atan2(c.position.z, c.position.x) + dt * .004; const r = Math.hypot(c.position.x, c.position.z); c.position.x = Math.cos(a) * r; c.position.z = Math.sin(a) * r }); bubbles.forEach(b => { b.position.y += b.userData.v * dt; b.position.x += Math.sin(clock + b.userData.v * 9) * dt * .3; if (b.position.y > 14) { b.position.y = .5; b.position.x = rnd(-28, 28); b.position.z = rnd(-20, 20) } }) }
  RAINBOW.forEach(m => { m.color.setHSL((clock * .25) % 1, .9, .55); if (m.emissive) m.emissive.setHSL((clock * .25) % 1, .9, .3) });
  updHugo(dt); if (inspectorAv && inspectorAv.g.visible) { inspectorAv.look = lookAt(inspectorAv, P.x, P.y + 2.3, P.z, 14); animAvatar(inspectorAv, dt, 'idle', 0, 0) }
  if (bellRing && bellRing.visible) { bellRing.rotation.z += dt; bellRing.material.opacity = .5 + Math.sin(clock * 4) * .3 }
  coinT += dt; if (coinT > 1.6) { coinT = 0; const vis = []; deskVis.forEach((v, i) => { if (v && !v.hold && deskSlots[i].fl === curFloor) vis.push(i) }); if (vis.length) { incI++; const i = vis[incI % vis.length], s = deskSlots[i]; if (Math.hypot(P.x - s.wx, P.z - s.wz) < 22) { const k = st.desks[i], e = eff(k, true) * mult() * 2.2; popAt(s.wx, s.wy + 3.1, s.wz + (myPlot.rot ? 1.2 : -1.2), '#3FB523', '+$' + fmt(e), 1.9); if (!cine && !cur && incI % 3 === 0) { const [sx, sy] = toScreen(new T.Vector3(s.wx, s.wy + 3.4, s.wz)); if (sx > 0 && sy > 0 && sx < app.clientWidth && sy < app.clientHeight) hudFly('coinf', '$', sx, sy, $('#cash .coin'), 0, .6) } } } }
  if (curFloor && P.y < floorY(curFloor - 1) - 2) setFloor(0); // fell out somehow: back to the lobby
  updNight(dt); if (subBeacon) { subBeacon.visible = !cine && st.tut >= TDONE && !st.visited; subBeacon.material.opacity = .25 + Math.sin(clock * 3) * .1 }
  if (!st.visited && Math.abs(P.x) < 32 && Math.abs(P.z) < 24) st.visited = true;
  if (stageBall) { stageBall.visible = nyLeft !== null || st.boost.ny > 0; if (nyLeft !== null) stageBall.position.y = 1.6 + 6.6 * clamp(nyLeft / 60, 0, 1); stageBall.rotation.y += dt }
  if (riverMat) riverMat.color.setHSL(.57, .58, .42 + Math.sin(clock * .7) * .02);
  if (tickerTex) tickerTex.offset.x = (tickerTex.offset.x + dt * .03) % 1;
}

/* ================= NEW VERSION CHECK =================
   Phones keep an opened page in memory for days. version.json always says which build is online:
   when it is a newer one, the game saves and opens it by itself, as soon as nothing important is on the screen. */
let verDate = '', verNew = '', verBusy = false;
async function verCheck(asked) {
  if (VER === 'dev' || verBusy) return; verBusy = true;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }), j = r.ok ? await r.json() : null;
    if (j && /^[\w.-]{4,40}$/.test(j.v || '')) { if (j.v === VER) { verDate = String(j.d || '').replace(/[^\w :,.-]/g, '').slice(0, 30); if (asked === true) { toast('You have the newest version', 'lime'); if (cur === 'settings') render('settings') } } else { verNew = j.v; verLoad(asked === true) } }
  } catch (e) { } verBusy = false;
}
function verLoad(asked) {
  if (!verNew || noSave) return; let tried = ''; try { tried = sessionStorage.getItem('ir-upd') || ''; } catch (e) { }
  if (tried.split('@')[0] === verNew && Date.now() - tried.split('@')[1] < 600000 && !asked) return; // the server still sends the old page: try again later instead of reloading in a circle
  if (!asked && ok3d && $('#load').hidden && (cur || cine || PU.on || st.tut < TDONE || les || app.classList.contains('riding'))) return; // later: the loop asks again
  try { sessionStorage.setItem('ir-upd', verNew + '@' + Date.now()) } catch (e) { } if (st.deals) save(); noSave = true; $('#load').textContent = 'New version! Loading…'; $('#load').hidden = false;
  const u = new URL(location.href); u.searchParams.set('v', verNew); location.replace(u.href);
}

/* ================= LOOP ================= */
let incI = 0;
// places on the plaza where people like to stand (free of the stage, the lounge, the rink and the Exchange)
const WALK_PTS = [[-6, -8], [2, -10], [8, -6], [6, 6], [-4, 9], [3, 12], [10, 12], [-2, 18], [-24, 12], [24, 16], [-26, -10], [24, -12], [0, 4], [-8, 14], [12, -14]];
let last = performance.now(), clock = 0, acc = 0, clT = 0, saveT = 0, todT = 0, boardT = 0, fpsT = 0, fpsN = 0, slow = 0, stageT = 0, rushT = 0;
const DEBUG = location.search.includes('debug');
// Hugo announces the Wall Street Rush from Friday on
function rushTell() { if (st.tut < TDONE || !rushSoon() || rushOn()) return; rushT -= 1; if (rushT <= 0) { rushT = 1800; setTimeout(() => hugoPop('Wall Street Rush on Saturday at 19:00 CET: ×10 luck for everyone for 30 minutes!', 7), 4000) } }
const SAFE = { l: 0, r: 0 }; // room for the camera cut-out
function fit() {
  const sc = getComputedStyle($('#safe')); SAFE.l = parseFloat(sc.paddingLeft) || 0; SAFE.r = parseFloat(sc.paddingRight) || 0;
  // HUD is laid out for a 900 x 400 landscape phone (430 x 860 portrait) and scaled to the screen
  const w = app.clientWidth, h = app.clientHeight; const k = w >= h ? clamp(Math.min(w / 900, h / 400), .72, 1.6) : clamp(Math.min(w / 440, h / 860), .72, 1.4); app.style.setProperty('--k', k.toFixed(3));
  // landscape: the middle column takes only the room that is left between the side groups (phones with a camera cut-out have less)
  let cw = w >= h ? 400 : 380, bw = 340; if (w >= h) {
    const L = s => $(s).getBoundingClientRect(), mid = w / 2, room = (a, b, max, min) => Math.floor(clamp((Math.min(mid - a, b - mid) - 7) * 2 / k, min, max));
    cw = room(L('#cash').right, L('#luck').left, 400, 230); bw = room(TOUCH ? L('#joy').right : 0, L('#multi').left, 340, 230) }
  app.style.setProperty('--cw', cw + 'px'); app.style.setProperty('--bw', bw + 'px'); app.classList.toggle('slim', cw < 360); app.classList.toggle('slimb', bw < 330);
  if (R && (w !== fitW || h !== fitH)) { fitW = w; fitH = h; R.setSize(w, h, false); if (composer) { composer.setSize(w, h); if (bloom) bloom.resolution.set(w / 2, h / 2) } if (loopN && ok3d && !R.getContext().isContextLost()) drawFrame() } // a new size empties the picture: draw it again at once
}
// everything that happens in the game during dt seconds (no drawing)
function step(dt) {
  clock += dt;
  const inc = income(); st.cash += inc * dt; st.earned += inc * dt; st.play += dt;
  if (st.q.list.some(i => QPOOL[i][0] === 'earn')) { st.q.prog.earnAmt = (st.q.prog.earnAmt || 0) + inc * dt; if (st.q.prog.earnAmt >= st.q.earn0) st.q.prog.earn = 1 }
  Object.keys(st.boost).forEach(k => { if (st.boost[k] > 0) st.boost[k] = Math.max(0, st.boost[k] - dt) });
  if (cool > 0) cool = Math.max(0, cool - dt);
  if (st.up.auto && st.autoOn && cool <= 0 && !cine) doDeal(false);
  if (hugoT > 0) { hugoT -= dt; if (hugoT <= 0) $('#hugo').hidden = true } lesTick(); if (st.tut < TDONE || les) spotTick()
  nyTick(dt); stageT += dt; if (stageT > 1) { stageT = 0; drawStage(); rushTell() }
  clT += dt; if (clT >= 60) { clT = 0; cloverTick() }
  newsTick(dt); crashTick(dt); taxTick(dt); coachTick(dt); hrTick(dt); hourTick(dt); toTick(dt); passTick(dt);
  marketT -= dt; if (marketT <= 0) { restock(); if (cur === 'market') render('market') }
  if (st.set.time === 'auto') { st.tod = (st.tod + dt / 1200) % 1; todT += dt; if (todT > 1) { todT = 0; applySky() } }
  if (cardT > 0) { cardT -= dt; if (cardT <= 0) $('#card').classList.remove('on') }
  if (banT > 0) { banT -= dt; if (banT <= 0) $('#ban').classList.remove('on') }
  questsToday();
  if (ok3d) {
    if (BT.on && BT.ph !== 'shut' && BT.ph !== 'leave') { updBattle(dt); acc += dt; saveT += dt; if (acc > .12) { acc = 0; tickHud() } if (saveT > 3) { saveT = 0; save() } return } // the city waits while you are in the tower
    movePlayer(dt); updWorld(dt); updBus(dt); for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; if (!a) continue; a.t += dt; try { if (a.f(a.t, dt) === false) anims.splice(i, 1) } catch (e) { const j = anims.indexOf(a); if (j >= 0) anims.splice(j, 1); oops('animation', e) } } updCam(dt);
    if (WF) WF.update(dt); waitTick(dt); updPull(dt); updBattle(dt); boardT += dt; if (boardT > 6) { boardT = 0; drawBoards(); updCrowns() }
  }
  acc += dt; if (acc > .12) { acc = 0; tickHud() }
  saveT += dt; if (saveT > 3) { saveT = 0; checkAch(); save(); if (verNew) verLoad() }
}
// keep every shader that was built once: building it again during play is a visible hitch on phones
let keptN = 0; function keepShaders() { const L = R.info.programs; if (!L || L.length === keptN) return; L.forEach(p => { if (!p.kept) { p.kept = true; p.usedTimes++ } }); keptN = L.length }
// every shader of the reveal stage, for the current graphics level. The three workers together use all kinds of material (checked by a test)
function warmStage(draw) {
  pullStart({ best: { u: UNITS[0], m: 0, k: keyOf(UNITS[0].id, 2, 0), isNew: false }, all: [], item: null, deskI: -1 }); const more = [keyOf(30, 1, 0), keyOf(32, 0, 0), keyOf(9, 0, 0)].map((k, i) => { const a = workerAvatar(k); a.g.position.set(i * 3 - 1.5, 0, 0); RS.add(a.g); const g = tagSprite('x', '#fff', 1); a.g.add(g); return [a, g] }); PU.lv = 2; PB.veil.visible = PB.shards.visible = PB.beams.visible = PB.stars.visible = PB.moon.visible = PB.ring.visible = true; PU.av.g.visible = true; pullConfetti(2); pullParts(PB.conf, .01, true); pullParts(PB.coin, .01, false); PB.safe.visible = true; pullCandle(0, '#fff'); PU.alpha = 1; PB.fx.add({ p: CASEP, l: 9 }); PB.fx.update(.001); RC.position.set(0, 2, 11); RC.lookAt(0, 1.3, 0); draw(1); silhouette(PU.av, true); PU.solid = true; draw(1); silhouette(PU.av, false); more.forEach(([a, g]) => { a.g.remove(g); g.material.map.dispose(); g.material.dispose(); RS.remove(a.g); dropAvatar(a) }); RS.remove(PU.av.g); dropAvatar(PU.av); PU.can.forEach(c => PB.chart.remove(c.g)); PU.can = []; PU.on = false; PB.fx.clear(); $('#pull').hidden = true; app.classList.remove('pulling', 'pullbig'); keepShaders();
}
// behind the loading screen: draw every kind of material once, then pick the quality this phone can hold
function warmUp() {
  step(.016); const g = new T.Group(), px = new Uint8Array(4), gl = R.getContext(), fwd = cam.getWorldDirection(new T.Vector3()); g.position.copy(cam.position).addScaledVector(fwd, 6); S.add(g);
  const geo = new T.PlaneGeometry(.001, .001), mats = []; const add = o => { const m = new T.Mesh(geo, new T.MeshBasicMaterial(o)); m.frustumCulled = false; mats.push(m.material); g.add(m) }; const hid = []; S.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isSprite)) { o.frustumCulled = false; hid.push(o) } }); // the first frame draws the whole city, so nothing has to be prepared later
  [null, TX.moon || TX.puff].forEach(map => [true, false].forEach(tm => [T.FrontSide, T.DoubleSide].forEach(side => [true, false].forEach(fog => [true, false].forEach(transparent => add(Object.assign({ toneMapped: tm, side, fog, transparent }, map ? { map } : {}))))))); 
  [{}, { toneMapped: false }, { fog: false }, { toneMapped: false, fog: false }].forEach(o => { const s = sprite(TX.puff, .001, .001, o); s.frustumCulled = false; mats.push(s.material); g.add(s) });
  const gav = [[keyOf(9, 0, 0), 1], [keyOf(23, 0, 0)]].map(([k, lo]) => { const a = workerAvatar(k, lo); a.g.scale.setScalar(.002); g.add(a.g); return a }); // glowing, metal and hologram gear
  wfx().add({ p: g.position, s0: .01, l: 99 }); WF.update(.001);
  const draw = n => { const t = performance.now(); for (let i = 0; i < n; i++) drawFrame(); R.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n }; // readPixels waits for the GPU
  const auto = TOUCH && !st.set.gfxUser && !DEBUG; if (auto && st.set.gfx !== st.set.gfxTop) { st.set.gfx = st.set.gfxTop; setupPost(); applySky() } // gfxTop: what this phone could hold last time
  const speed = () => { draw(1); let b = draw(1); if (b < 60) for (let i = 0; i < 4; i++) b = Math.min(b, draw(3)); return b }; draw(1); hid.forEach(o => { o.frustumCulled = true }); keepShaders();
  if (auto) { if (st.set.gfx === 'high' && speed() > 19) { st.set.gfx = 'mid'; setupPost(); applySky() } if (st.set.gfx === 'mid' && speed() > 24) { st.set.gfx = 'low'; setupPost(); applySky(); draw(1) } } keepShaders();
  try { if (!MS) buildMetro(); view.scene = MS; view.cam = MC2; MC2.position.set(3, 2.4, 6.4); MC2.lookAt(-4, 1.8, -2); MT.train.position.x = 0; MT.tun.visible = true; draw(1); MT.tun.visible = false; MT.train.position.x = 60 } finally { view.scene = view.cam = null }
  warmStage(draw);
  WF.clear(); gav.forEach(dropAvatar); S.remove(g); geo.dispose(); mats.forEach(m => m.dispose());
}
let frozen = false; // tests stop the clock and call step() themselves
/* One error must never stop the game: it is noted (Settings shows the last one), a running show is closed, play goes on. */
let errN = 0, errLast = ''; const ERRK = KEY + '-err', CRUMB = KEY + '-at';
function crumb(t) { try { t ? localStorage.setItem(CRUMB, VER + ' ' + t) : localStorage.removeItem(CRUMB) } catch (e) { } } // still there at the next start = the page died there
function noteErr(t) { errLast = String(t).slice(0, 600); try { localStorage.setItem(ERRK, errLast) } catch (e) { } }
function oops(where, e) {
  errN++; const t = VER + ' ' + where + ': ' + (e && e.message || e) + ' ' + String(e && e.stack || '').split('\n').slice(0, 5).join(' < ').replace(/https?:\/\/[^ )]*\//g, ''); if (t.slice(0, 200) !== errLast.slice(0, 200)) { console.error(e); noteErr(t) }
  if (PU.on) { try { pullEnd(true) } catch (x) { PU.on = false; PU.ph = ''; PU.pre = []; PU.others = []; PU.can = [] } PU.q.length = 0; $('#pull').hidden = true; app.classList.remove('pulling', 'pullbig', 'timestop', 'glitch') }
  if (BT.on) { BT.on = false; BT.ph = ''; $('#bt').hidden = true; btEl('D').classList.remove('shut') }
  if (cine) { cine = null; app.classList.remove('cine', 'riding', 'fighting'); $('#ride').hidden = true; view.scene = view.cam = null; if (player && player.parent !== S) S.add(player); pShadow.visible = true; if (pTag) pTag.visible = true; if (bldG) bldG.scale.y = 1 } busy = false
}
try { const at = localStorage.getItem(CRUMB); errLast = localStorage.getItem(ERRK) || ''; if (at) { noteErr('Stopped at: ' + at); localStorage.removeItem(CRUMB) } } catch (e) { }
let loopN = 0; const kick = () => { const id = ++loopN; const go = t => { if (id !== loopN) return; try { loop(t) } catch (e) { oops('frame', e) } requestAnimationFrame(go) }; requestAnimationFrame(go) };
setInterval(() => { if (loopN && !document.hidden && !frozen && performance.now() - last > 4000) { last = performance.now(); kick() } }, 2000); // the browser forgot our next frame
// the phone took the graphics memory away: say so, save, start again one level lower. In the background phones do this to every page, then the level stays
let lostG = false;
cv.addEventListener('webglcontextlost', e => {
  e.preventDefault(); if (lostG) return; lostG = true; frozen = true; crumb(''); noteErr(VER + ' graphics memory lost, ' + gfxLevel + (easeN ? '-' + easeN : '') + (PU.on ? ', reveal ' + PU.ph + ' ' + PU.u.id : cur ? ', window ' + cur : '')); if (!document.hidden) { st.set.gfx = st.set.gfxTop = BELOW[gfxLevel]; st.set.gfxUser = false } if (ok3d) save();
  let L = []; try { L = JSON.parse(sessionStorage.getItem(KEY + '-lost') || '[]').filter(t => Date.now() - t < 120e3); L.push(Date.now()); sessionStorage.setItem(KEY + '-lost', JSON.stringify(L)) } catch (x) { }
  const el = $('#load'), go = () => { if (document.hidden) document.addEventListener('visibilitychange', go, { once: true }); else location.reload() }; el.hidden = false;
  if (L.length > 3) { el.textContent = 'Your phone is out of graphics memory. Close other apps, then tap here. Your progress is saved.'; el.addEventListener('click', go, { once: true }) } else { el.textContent = 'One moment, the graphics restart. Your progress is saved.'; setTimeout(go, 1000) }
});
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .1); last = now; if (!frozen) { try { step(dt) } catch (e) { oops('game', e) } }
  if (ok3d) {
    if (easeN > 1) { R.shadowMap.autoUpdate = false; if (++shN % 2) R.shadowMap.needsUpdate = true } facesTick(); drawFrame(); keepShaders();
    fpsT += dt; fpsN++; if (fpsT > 2) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (!DEBUG && fps < (gfxLevel === 'high' && !easeN ? 40 : 27)) { if (++slow >= 2) { slow = 0; easeDown() } } else slow = 0 }
  }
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
    const rate = (st.gp.off2 ? 1 : .5) * (onDeskId(28) ? 1.1 : 1), g = baseIncome() * away * rate; st.cash += g; st.earned += g; const found = CLV.map(() => 0), mins = away / 60;
    st.desks.slice(0, deskN()).forEach(k => { CLCH[parseK(k).u.t].forEach((c, j) => { const mean = c * mins * (1 + .05 * st.sup.clover); found[j] += Math.floor(mean) + (Math.random() < mean % 1 ? 1 : 0) }) }); CLV.forEach((c, j) => { st.cl[c[0]] += found[j] });
    awayHtml = `<p class="big">+$${fmt(g)}</p><p>While you were away for ${fmtH(away)}, your workers earned money at ${Math.round(rate * 100)}% speed${found.some(Boolean) ? ' and found ' + [found[0] && found[0] + ' green', found[1] && found[1] + ' golden', found[2] && found[2] + ' diamond', found[3] && found[3] + ' mythical'].filter(Boolean).join(', ') + ' clovers' : ''}.</p>${hrAway(away * (st.gp.off2 ? 1 : .5))}<button class="btn lime" data-act="close">Back to work</button>`; setTimeout(() => openPanel('away'), 500)
  }
  if (!st.daily.last && st.daily.day === 0 && st.deals === 0) { grant(DAILY[0][1]); st.daily.day = 1; st.daily.last = today() } // progress never starts at zero
  restock(); if (moreDesks) { bestPlace(false); setTimeout(() => hugoPop('New: every floor comes with ' + FREE_DESKS + ' free desks. Your team already sits there!', 8), 2500) } else syncDesks(); drawAll(); fit(); updAura();
  if (ok3d) { try { warmUp() } catch (err) { console.error(err) } $('#load').hidden = true; if (!hadSave && STANDALONE && IPHONE) setTimeout(() => openPanel('move'), 700); last = performance.now(); kick() }
}
if (DEBUG) window.__ir = { T, get S() { return S }, makeAvatar, workerAvatar, townie, animAvatar, playAct, setJob, step, doDeal, openPanel, closePanel, keys, freeze: v => { frozen = v }, get anims() { return anims.length }, get cur() { return cur }, get news() { return news }, startNews, teamReact, doEmote, say, get PLY() { return PLY }, jump: () => { P.buf = .12 }, get runners() { return runners }, get COL() { return COL }, groundAt, applyPose, sampleClip, CLIP, get pAv() { return pAv }, get deskVis() { return deskVis }, teleport, P, applySky, doIPO, get cine() { return cine }, get fx() { return fxMode }, lootFx, dropPackage, rideSubway, rideElevator, get floor() { return curFloor }, rebuild: () => { buildPlayerBuilding(); buildDesks(); buildDecor() }, camAt: (a, b2) => { cine = a ? { cp: new T.Vector3(...a), lp: new T.Vector3(...b2), cut: true, drift: 0 } : null }, get busy() { return busy || PU.on }, PU, get dbg() { return { lamps: LAMPS.length, pool: poolMat && poolMat.opacity, halo: haloMat && haloMat.opacity, dayF, dyn: dynL.map(l => +l.intensity.toFixed(1)), ol: officeLight && officeLight.intensity, calls: R.info.render.calls } }, get st() { return st }, setYaw: v => yaw = v, setPitch: v => pitch = v, setDist: v => { dist = camD = v }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, geos: R.info.memory.geometries, tex: R.info.memory.textures }) };
window.claude?.hot?.snapshot?.(() => { save(); return JSON.parse(JSON.stringify(st)) });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { saveCheck(); verCheck() } }); addEventListener('pageshow', e => { if (e.persisted) verCheck() }); setInterval(verCheck, 180000); addEventListener('pagehide', save); document.addEventListener('freeze', save);
try { navigator.storage?.persist?.() } catch (e) { } // ask the browser not to clear the save
const boot = d => { verCheck(); const go = () => start(d); const f = document.fonts && document.fonts.ready; if (f) Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(go); else go() };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? null);
