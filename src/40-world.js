/* ================= WORLD =================
   Map: the Wall Street plaza in the middle, a ring road, two rows of city blocks, then the plot street with
   four plots on each side (north and south). Your office is about ten seconds away on foot, or one subway ride. */
const PLOTS = [];          // {cx, cz, rot, owner, ipo, g}
let officeLight = null, myPlot = null, bldG = null, flG = [], roofG = null, roomG = null, flCol = null, curFloor = 0, deskCols = [], yardG = null, scafG = null, deskSlots = [], deskVis = [], decorG = null, brief, lid, bodyMat, sticker, vaultG, vaultDoor, bellG, bellRing, tickerTex, tickerMat, statueG, hugoAv, hugoTag, hugoBang, hugoSh, inspectorAv = null, stageTex = null, stageBall = null, vipCol = null;
const TABLE_Z = -13.6, BELL = { x: 12.4, z: 0 };
const PLOT_X = [-45, -15, 15, 45], PLOT_Z = 98, LIM = { x: 79, z: 134 };
const INTER = [], cars = [], walkers = [], birds = [], steams = [], clouds = [], bubbles = [], boards = [], LAMPS = [], SUBWAY = [];
let riverMat = null, subBeacon = null, ghostG = null;
// plot local -> world (rotation is 0 or PI)
function toW(p, x, z) { return p.rot ? [p.cx - x, p.cz - z] : [p.cx + x, p.cz + z] }
function colL(p, x0, x1, z0, z1, y0, top, camB) { const [a, b] = toW(p, x0, z0), [c, d] = toW(p, x1, z1); collide(a, c, b, d, y0, top, camB) }
// walkable raised ground: plaza, sidewalks and yards are low colliders you step onto
function slab(B, x0, x1, z0, z1, h, m) { B.box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, 0, (z0 + z1) / 2, { sharp: true }); collide(x0, x1, z0, z1, 0, h) }
const lampPole = () => mat(0x1F4D3A, { metalness: .5, roughness: .4 }), lampHead = () => { const m = mat(0xFFF3C4, { emissive: 0xFFE08A, emissiveIntensity: 0 }); if (!lampMats.includes(m)) lampMats.push(m); return m };
function lamp(B, x, z, h, y0) { y0 = y0 || .2; B.add(geoCyl(.1, .14, h, 8), lampPole(), x, y0 + h / 2, z); B.add(new T.SphereGeometry(.38, 14, 10), lampHead(), x, y0 + h + .3, z); collide(x - .2, x + .2, z - .2, z + .2, 0, y0 + h); LAMPS.push({ x, z, y: y0 + h + .3 }) }
// leaves: a loose cluster of soft balls in two greens (sunny top, darker below)
const LEAF = [0x6FD35A, 0x47AE46], leafM = i => mat(LEAF[i], { roughness: .85 });
function leaves(B, r, x, y, z, rich) {
  const q = (k, dx, dy, dz, i) => B.add(new T.SphereGeometry(r * k, rich ? 12 : 9, rich ? 8 : 6), leafM(i), x + dx * r, y + dy * r, z + dz * r), a0 = (x * 1.7 + z * .9) % 6.28; q(.78, 0, .28, 0, 0);
  for (let i = 0; i < 4; i++) { const a = a0 + i * 1.57, v = i % 2; q(.52 + v * .08, Math.cos(a) * .56, -.2 + v * .2, Math.sin(a) * .56, v ? 0 : 1) } q(.62, 0, -.3, 0, 1);
}
function tree(B, x, z, pot) { const y = pot ? 1.22 : .2; if (pot) { B.box(2.2, 1, 2.2, mat(0xB9B2A6), x, .22, z); collide(x - 1.1, x + 1.1, z - 1.1, z + 1.1, 0, 1.22) } else collide(x - .3, x + .3, z - .3, z + .3, 0, 3); B.add(geoCyl(.2, .28, 2.2, 8), mat(0x7A5233), x, y + 1.1, z); leaves(B, 1.75, x, y + 3.1, z, true) }
function zebra(B, x, z, alongZ, len) { const w = mat(0xF4F6F8, { roughness: .7 }); for (let i = -2; i <= 2; i++) alongZ ? B.box(.75, .04, len, w, x + i * 1.35, .015, z, { sharp: true }) : B.box(len, .04, .75, w, x, .015, z + i * 1.35, { sharp: true }) }

function buildWorld() {
  makeTextures(); initNightMats();
  const B = new Batch();
  const gt = TX.asph.clone(); gt.needsUpdate = true; gt.repeat.set(80, 80);
  const ground = mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ map: gt, roughness: .9 }), 0, 0, 0, S, { noCast: true }); ground.rotation.x = -Math.PI / 2;
  // plaza
  const tt = TX.tiles.clone(); tt.needsUpdate = true; tt.repeat.set(16, 12);
  const pz = part(64, .22, 48, new T.MeshStandardMaterial({ map: tt, roughness: .5 }), 0, 0, 0, S, { sharp: true, noCast: true }); collide(-32, 32, -24, 24, 0, .22);
  const curb = mat(0xC9C3B8); B.box(64.6, .26, .5, curb, 0, 0, 24.1, { sharp: true }); B.box(64.6, .26, .5, curb, 0, 0, -24.1, { sharp: true }); B.box(.5, .26, 48.6, curb, 32.1, 0, 0, { sharp: true }); B.box(.5, .26, 48.6, curb, -32.1, 0, 0, { sharp: true });
  buildExchange(B); buildBoards(); buildStatue(); buildHotDog(B); buildPlazaProps(B); buildStage(B); buildVip(B);
  if (MONTH === 12) buildChristmas(B);
  buildStreets(B); buildCity(B);
  // plots: 4 north, 4 south; you own the south one at x = -15
  let bi = 0;
  PLOT_X.forEach(cx => { const b = BOTS[bi++]; PLOTS.push({ cx, cz: -PLOT_Z, rot: 0, owner: b[0], ipo: b[1], bot: b }) });
  PLOT_X.forEach(cx => { if (cx === -15) { PLOTS.push(myPlot = { cx, cz: PLOT_Z, rot: 1, owner: 'You', ipo: 0, me: true }); return } const b = BOTS[bi++]; PLOTS.push({ cx, cz: PLOT_Z, rot: 1, owner: b[0], ipo: b[1], bot: b }) });
  PLOTS.forEach(p => buildPlot(p));
  B.done(S);
  buildCars(); buildWalkers(); buildPlayers(); buildBirds(); buildSky(); buildNightLights();
}

/* ---------- plaza ---------- */
function buildExchange(B) {
  const mar = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 }), mar2 = mat(0xE4DED3, { roughness: .4 }), gold = mat(0xFFC928, { metalness: .9, roughness: .25 });
  for (let i = 0; i < 3; i++) B.box(1.2, .5 * (i + 1), 24, mar2, 15.2 + i * 1.1, .22, 0, { col: true });
  B.box(12, 1.7, 24, mat(0xCFC7B8, { roughness: .6 }), 23, .22, 0, { col: 'cam' });
  const body = mat(0xEEE7DA, { roughness: .6 }), glassD = mat(0x3D6F9C, { roughness: .18, metalness: .35 }), fr = mat(0xC9BEA8, { roughness: .6 });
  B.box(10.5, 11, 22, body, 24, 1.9, 0, { col: 'cam' }); B.box(11.1, .7, 22.6, mar2, 24, 12.3, 0, { sharp: true }); B.box(10.8, .35, 22.3, fr, 24, 7.1, 0, { sharp: true });
  [-1, 1].forEach(k => { for (let i = 0; i < 5; i++) B.box(.7, 10.4, .35, mar2, 19.4 + i * 2.35, 1.9, k * 11.1, { sharp: true }); for (let i = 0; i < 4; i++) [2.9, 8.2].forEach(y => { B.box(1.35, 3.2, .16, fr, 20.57 + i * 2.35, y, k * 11.02, { sharp: true }); B.box(1.05, 2.9, .2, glassD, 20.57 + i * 2.35, y + .15, k * 11.03, { sharp: true }) }) });
  for (let i = 0; i < 9; i++) { B.box(.35, 10.4, .7, mar2, 29.3, 1.9, -10.6 + i * 2.65, { sharp: true }); if (i < 8) [2.9, 8.2].forEach(y => B.box(.2, 2.9, 1.2, glassD, 29.24, y, -9.28 + i * 2.65, { sharp: true })) }
  for (let i = 0; i < 8; i++) { const z = -9.5 + i * 2.72; B.add(geoCyl(.55, .62, 8.6, 18), mar2, 18, 1.9 + 4.3, z); B.box(1.5, .4, 1.5, mar2, 18, 1.9, z, { sharp: true }); B.box(1.5, .4, 1.5, mar2, 18, 10.1, z, { sharp: true }); collide(17.4, 18.6, z - .6, z + .6, 0, 10.5) }
  B.box(2.2, 1.4, 23, mar2, 18.2, 10.5, 0);
  const tri = new T.Shape(); tri.moveTo(-11.5, 0); tri.lineTo(11.5, 0); tri.lineTo(0, 3.6); tri.closePath();
  const pg = new T.ExtrudeGeometry(tri, { depth: 2, bevelEnabled: false }); pg.rotateY(Math.PI / 2); B.add(pg, body, 17.2, 11.9, 0);
  B.box(.3, .5, 23.4, gold, 17.05, 11.85, 0, { sharp: true });
  // ticker band on the entablature
  tickerTex = new T.CanvasTexture(document.createElement('canvas')); tickerMat = new T.MeshBasicMaterial({ map: tickerTex, toneMapped: false });
  const tk = mesh(new T.PlaneGeometry(22, 1), tickerMat, 17.06, 11.2, 0, S, { noCast: true }); tk.rotation.y = -Math.PI / 2; updTicker();
  const sg = mesh(new T.PlaneGeometry(9, 1.5), signMat(signTex('THE EXCHANGE', '#0B3A66', '#FFD24A', 768, 128, '900 76px Overpass, Arial')), 17.15, 13.1, 0, S, { noCast: true }); sg.rotation.y = -Math.PI / 2;
  // IPO bell on the top step
  bellG = new T.Group(); bellG.position.set(BELL.x, .22, BELL.z); bellG.rotation.y = Math.PI / 2; S.add(bellG); part(2.6, .5, 1.4, mar2, 0, 0, 0, bellG); collide(BELL.x - .8, BELL.x + .8, -1.4, 1.4, 0, .72);
  const wood = mat(0x8A6A20, { roughness: .5 }); part(.16, 3, .16, wood, 0, 0, -1, bellG); part(.16, 3, .16, wood, 0, 0, 1, bellG); part(.2, .2, 2.3, wood, 0, 3, 0, bellG);
  const bell = new T.Group(); bell.position.set(0, 3, 0); bellG.add(bell); mesh(new T.CylinderGeometry(.24, .6, .85, 20), gold, 0, -.5, 0, bell); mesh(new T.SphereGeometry(.12, 10, 8), wood, 0, -.95, 0, bell); bellG.userData.bell = bell;
  bellRing = mesh(new T.RingGeometry(1.9, 2.3, 40), new T.MeshBasicMaterial({ color: 0xFFC928, transparent: true, opacity: .8, side: T.DoubleSide, toneMapped: false }), BELL.x, .25, BELL.z, S, { noCast: true }); bellRing.rotation.x = -Math.PI / 2; bellRing.visible = false;
  const bs = tagSprite('IPO bell', '#FFB800', 2.4); bs.position.set(BELL.x, 4.6, BELL.z); S.add(bs);
  INTER.push({ x: BELL.x - 2.2, z: BELL.z, r: 3.2, label: 'Ring the IPO bell', act: () => openPanel('ipo') });
}
function updTicker() {
  if (!tickerTex) return; const c = tickerTex.image; c.width = 2048; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#04121F'; g.fillRect(0, 0, 2048, 64); g.font = '800 40px Overpass, Arial'; g.textBaseline = 'middle';
  const items = (news ? [[news.t, news.m >= 1]] : [['Market is calm', true]]).concat(CORE.slice(0, 24).map(u => ['IR:' + u.tk + ' ' + (Math.random() > .3 ? '▲' : '▼') + (Math.random() * 9).toFixed(1) + '%', Math.random() > .3]));
  let x = 20; items.forEach(([t, up]) => { g.fillStyle = up ? '#5BE38B' : '#FF6B8B'; g.fillText(t, x, 34); x += g.measureText(t).width + 60 });
  tickerTex.wrapS = T.RepeatWrapping; tickerTex.repeat.set(.5, 1); tickerTex.needsUpdate = true;
}
function buildBoards() {
  const names = [['deals', 'Most deals'], ['rare', 'Rarest worker'], ['rich', 'Richest company'], ['time', 'Playtime']];
  names.forEach(([k, n], i) => {
    const z = -13.5 + i * 9, c = document.createElement('canvas'); c.width = 512; c.height = 460; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const g = new T.Group(); g.position.set(-29.2, .22, z); g.rotation.y = Math.PI / 2; S.add(g);
    const post = mat(0x0479B0, { metalness: .4, roughness: .35 }); part(.3, 2, .3, post, -2.6, 0, 0, g); part(.3, 2, .3, post, 2.6, 0, 0, g);
    part(6.4, 5.8, .35, mat(0xffffff), 0, 1.8, -.1, g);
    mesh(new T.PlaneGeometry(6, 5.4), new T.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 4.7, .09, g, { noCast: true });
    collide(-29.6, -28.8, z - 3.3, z + 3.3, 0, 7.6, true);
    boards.push({ k, n, c, t });
  });
  INTER.push({ x: -26.5, z: 0, r: 7, label: 'Leaderboards', act: () => openPanel('ranks') });
  drawBoards();
}
// rarest worker you own: rarity first, then mutation (value = tier × 10 + mutation)
function rarest() { let best = null, v = 0; Object.keys(st.inv).forEach(k => { const { u, m } = parseK(k), x = u.t * 10 + m; if (x > v) { v = x; best = { u, m } } }); return { v, best } }
function rankRows(k) { const r = rarest(); const me = ['You', st.deals, r.v, st.earned, st.play, r.best]; const rows = [me].concat(BOTS.map(b => [b[0], b[2], b[3] * 10, b[4], b[5]])); const ix = { deals: 1, rare: 2, rich: 3, time: 4 }[k]; rows.sort((a, b) => b[ix] - a[ix]); return { rows, ix } }
function rankVal(r, ix) { if (ix === 2) { if (r[5]) return r[5].u.name + (r[5].m ? ' (' + MUT[r[5].m].n + ')' : ''); return r[2] ? TIERS[Math.floor(r[2] / 10)].n : 'None' } return ix === 1 ? fmt(r[1]) : ix === 3 ? '$' + fmt(r[3]) : Math.floor(r[4] / 3600) + ' h ' + Math.floor(r[4] % 3600 / 60) + ' m' }
function drawBoards() {
  boards.forEach(b => {
    const g = b.c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 460); gr.addColorStop(0, '#9AE8FF'); gr.addColorStop(.12, '#0896D4'); gr.addColorStop(.121, '#F2FBFF'); gr.addColorStop(1, '#DDF3FF'); g.fillStyle = gr; g.fillRect(0, 0, 512, 460);
    g.fillStyle = '#fff'; g.font = '700 40px Fredoka, Nunito, Arial'; g.textAlign = 'center'; g.fillText(b.n, 256, 42);
    const { rows, ix } = rankRows(b.k); g.textAlign = 'left';
    rows.slice(0, 8).forEach((r, i) => { const y = 92 + i * 46; if (r[0] === 'You') { g.fillStyle = 'rgba(14,165,224,.18)'; g.fillRect(10, y - 30, 492, 42) } g.fillStyle = '#053056'; g.font = '800 30px Nunito, Arial'; g.fillText((i + 1) + '. ' + r[0], 22, y); g.textAlign = 'right'; g.fillText(rankVal(r, ix), 492, y); g.textAlign = 'left' });
    b.t.needsUpdate = true;
  });
}
function buildStatue() {
  statueG = new T.Group(); statueG.position.set(-3, .22, 0); S.add(statueG);
  const mar = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 });
  part(3, 1.6, 3, mar, 0, 0, 0, statueG); part(3.6, .3, 3.6, mar, 0, 0, 0, statueG);
  const pl = mesh(new T.PlaneGeometry(2.2, .6), new T.MeshStandardMaterial({ map: signTex('????', '#2B2F3A', '#FFD24A', 512, 128), roughness: .4 }), 0, .8, 1.52, statueG, { noCast: true });
  statueG.userData.plaque = pl; collide(-4.5, -1.5, -1.5, 1.5, 0, 1.82);
  INTER.push({ x: -3, z: 2.6, r: 2.2, label: 'Read the plaque', act: () => toast(st.best >= 11 ? 'This statue celebrates you: the first to find The Megacorp.' : 'This statue waits for the first boss who finds the ??? worker.', 'g') });
  updStatue();
}
function updStatue() { if (!statueG || statueG.userData.done || st.best < 11) return; statueG.userData.done = true; const av = makeAvatar({ shirt: '#FFC928', mat: mat(0xFFC928, { metalness: .9, roughness: .25 }), look: 'crown' }); av.g.position.set(0, 1.9, 0); sampleClip(CLIP.cheer, .75, av.A.out); applyPose(av, av.A.out); statueG.add(av.g); statueG.userData.plaque.material.map = signTex('YOU', '#2B2F3A', '#FFD24A', 512, 128); statueG.userData.plaque.material.needsUpdate = true }
function buildHotDog(B) {
  const x = 7, z = 17; const g = new T.Group(); g.position.set(x, .22, z); g.rotation.y = Math.PI; S.add(g);
  part(2.8, 1.2, 1.4, mat(0xF4F6F8), 0, .35, 0, g); part(2.84, .34, 1.44, mat(0xE8432F), 0, 1.2, 0, g); part(2.9, .12, 1.5, mat(0xC0C8D0, { metalness: .6, roughness: .3 }), 0, 1.54, 0, g);
  [[-1.1, -.55], [1.1, -.55], [-1.1, .55], [1.1, .55]].forEach(([a, b]) => { const w = mesh(geoCyl(.24, .24, .16, 14), mat(0x222222), a, .24, b, g); w.rotation.x = Math.PI / 2 });
  mesh(geoCyl(.05, .05, 2.4, 8), mat(0x999999), 0, 2.8, 0, g);
  const um = new T.ConeGeometry(2.1, .9, 16, 1, true); const umb = mesh(um, new T.MeshStandardMaterial({ map: ctex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#FFD24A' : '#FF4F8B'; c.fillRect(i * 32, 0, 32, 64) } }), side: T.DoubleSide, roughness: .6 }), 0, 4.2, 0, g);
  const v = makeAvatar({ shirt: '#E8432F', look: 'chef', fit: 'apron', hair: 'curly', hairc: HAIRC[0], skin: '#C68642', tie: '#E8432F' }); v.g.position.set(0, 0, -1.4); g.add(v.g); walkers.push({ av: v, still: true, hail: true });
  const s = tagSprite("Hugo's Hot Dogs & Deals", '#FF4F8B', 4.6); s.position.set(x, 5.6, z); S.add(s);
  collide(x - 1.5, x + 1.5, z - 1.7, z + .8, 0, 1.6);
  INTER.push({ x, z: z - 2.4, r: 3, label: "Hugo's Hot Dogs & Deals", act: () => openPanel('market') });
}
function buildPlazaProps(B) {
  [-29, -21, -7, 7, 21, 29].forEach(x => [23, -23].forEach(z => lamp(B, x, z, 5)));
  [-12, 12].forEach(z => [-31, 31].forEach(x => { if (x < 0) lamp(B, x, z, 5) }));
  const bench = mat(0x8F5E3C, { roughness: .6 }), iron = mat(0x2B2F3A, { metalness: .5, roughness: .4 });
  [[-9, 20], [12, 20], [-9, -20]].forEach(([x, z]) => { B.box(3, .14, .9, bench, x, .85, z); B.box(3, .9, .14, bench, x, 1, z + (z > 0 ? .45 : -.45)); B.box(.12, .62, .8, iron, x - 1.3, .22, z); B.box(.12, .62, .8, iron, x + 1.3, .22, z); collide(x - 1.5, x + 1.5, z - .5, z + .5, 0, 1) });
  [[-26, 19], [26, 19], [-26, -19], [26, -19], [-4, 20], [-11, -20]].forEach(([x, z]) => tree(B, x, z, true));
  // the plaza subway station
  const sub = new T.Group(); sub.position.set(-18.2, .22, 18); sub.rotation.y = Math.PI / 2; S.add(sub); buildSubway(sub); collide(-23.5, -18.4, 16.2, 19.8, 0, 1.2);
  SUBWAY.push({ id: 'plaza', name: 'Wall Street Plaza', x: -16.6, z: 18, face: Math.PI / 2 }); INTER.push({ x: -16.6, z: 18, r: 2.6, label: 'Ride the subway', act: () => openPanel('subway') });
}
// event stage: shows the next event, the Wall Street Rush and the New Year countdown
function buildStage(B) {
  const x = 0, z = -18.5, dark = mat(0x22283A, { roughness: .5 }), truss = mat(0xC0C8D0, { metalness: .7, roughness: .3 });
  B.box(9, .8, 4.2, dark, x, .22, z, { col: true }); B.box(9.2, .16, .3, mat(0xFFC928, { metalness: .8, roughness: .3 }), x, .9, z + 2.05, { sharp: true }); B.box(3, .4, 1, dark, x, .22, z + 2.6, { col: true });
  [-4.3, 4.3].forEach(dx => { B.box(.3, 6.2, .3, truss, x + dx, 1.02, z - 1.8); collide(x + dx - .2, x + dx + .2, z - 2, z - 1.6, 0, 7.2) }); B.box(8.9, .3, .3, truss, x, 7.1, z - 1.8);
  const c = document.createElement('canvas'); c.width = 768; c.height = 320; stageTex = new T.CanvasTexture(c); stageTex.colorSpace = T.SRGBColorSpace;
  const scr = mesh(new T.PlaneGeometry(7.4, 3.1), new T.MeshBasicMaterial({ map: stageTex, toneMapped: false }), x, 4.9, z - 1.62, S, { noCast: true }); drawStage();
  // ball drop pole
  B.box(.22, 7.4, .22, truss, x + 3.4, 1.02, z - .4); const bm = mat(0xFFFFFF, { emissive: 0xFFE7A0, emissiveIntensity: 1.6, metalness: .3, roughness: .2 }); stageBall = mesh(new T.IcosahedronGeometry(.55, 2), bm, x + 3.4, 8.2, z - .4, S); stageBall.visible = false;
  INTER.push({ x, z: z + 3.6, r: 3, label: 'Event stage', act: () => toast(nyLeft !== null ? 'New Year countdown: ' + fmtT(nyLeft) : rushOn() ? 'Wall Street Rush is on: ×10 luck!' : 'Wall Street Rush every Saturday at 19:00 CET: ×10 luck for 30 min', 'gold') });
}
let stageKey = '';
function drawStage() {
  if (!stageTex) return; const b = berlin(); let t1 = 'NEXT EVENT', t2 = 'Wall Street Rush', t3 = 'Saturday 19:00 CET · ×10 luck', col = '#FFD24A';
  if (nyLeft !== null) { t1 = 'NEW YEAR'; t2 = fmtT(nyLeft).length > 5 ? Math.floor(nyLeft / 3600) + 'h ' + Math.floor(nyLeft % 3600 / 60) + 'm' : fmtT(nyLeft); t3 = 'Midnight: fireworks and ×5 luck'; col = '#22D3FF' }
  else if (st.boost.ny > 0) { t1 = 'HAPPY NEW YEAR'; t2 = '×5 luck'; t3 = fmtT(st.boost.ny) + ' left'; col = '#22D3FF' }
  else if (rushOn()) { t1 = 'LIVE NOW'; t2 = 'Wall Street Rush'; t3 = '×10 luck for everyone'; col = '#FF4F8B' }
  else if (crash) { t1 = 'BIG CRASH'; t2 = '$' + fmt(crash.got) + ' / $' + fmt(crash.goal); t3 = fmtT(crash.left) + ' left to stop it'; col = '#FF6B8B' }
  const key = t1 + t2 + t3; if (key === stageKey) return; stageKey = key;
  const g = stageTex.image.getContext('2d'); g.fillStyle = '#071A33'; g.fillRect(0, 0, 768, 320); g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(10, 10, 748, 300);
  g.textAlign = 'center'; g.fillStyle = col; g.font = '900 46px Overpass, Arial'; g.fillText(t1, 384, 82); g.fillStyle = '#fff'; g.font = '700 84px Fredoka, Arial'; g.fillText(t2, 384, 182, 720); g.fillStyle = '#9FD8F7'; g.font = '800 38px Nunito, Arial'; g.fillText(t3, 384, 262, 720); stageTex.needsUpdate = true;
}
// VIP lounge: only VIP pass holders get in
function buildVip(B) {
  const x0 = 16, x1 = 21.4, z0 = -23.4, z1 = -18.8, gold = mat(0xFFC928, { metalness: .85, roughness: .25 }), rope = mat(0xC21E5C, { roughness: .6 });
  B.box(x1 - x0, .06, z1 - z0, mat(0x9E1149, { roughness: .9 }), (x0 + x1) / 2, .22, (z0 + z1) / 2, { sharp: true });
  [[x0, z1], [x1, z1], [x0, z0 + 1.5], [x1, z0 + 1.5], [(x0 + x1) / 2 - 1, z1], [(x0 + x1) / 2 + 1, z1]].forEach(([x, z]) => { B.add(geoCyl(.06, .08, 1.1, 10), gold, x, .77, z); B.add(new T.SphereGeometry(.1, 10, 8), gold, x, 1.36, z) });
  B.box(1.8, .08, .08, rope, (x0 + (x0 + x1) / 2 - 1) / 2, 1.1, z1, { sharp: true }); B.box(1.8, .08, .08, rope, (x1 + (x0 + x1) / 2 + 1) / 2, 1.1, z1, { sharp: true }); B.box(.08, .08, 3.2, rope, x0, 1.1, z1 - 1.6, { sharp: true }); B.box(.08, .08, 3.2, rope, x1, 1.1, z1 - 1.6, { sharp: true });
  const sofa = mat(0x6A3DD9, { roughness: .7 }); B.box(3.2, .5, 1, sofa, (x0 + x1) / 2, .28, z0 + .6); B.box(3.2, .8, .3, sofa, (x0 + x1) / 2, .28, z0 + .15);
  const s = tagSprite('VIP lounge', '#FFB800', 2.6); s.position.set((x0 + x1) / 2, 2.6, z1); S.add(s);
  collide(x0, x1, z0, z0 + 1.1, 0, .78); vipCol = { x0: (x0 + x1) / 2 - 1, x1: (x0 + x1) / 2 + 1, z0: z1 - .2, z1: z1 + .2, y0: 0, top: 1.4, cam: false }; COL.push(vipCol); updVip();
  INTER.push({ x: (x0 + x1) / 2, z: z1 + 1.4, r: 2.2, label: 'VIP lounge', act: () => { if (st.gp.vip) toast('Welcome to the VIP lounge!', 'gold'); else { toast('The VIP pass opens this lounge', 'pink'); openPanel('shop') } } });
}
function updVip() { if (vipCol) vipCol.top = st.gp.vip ? -1 : 1.4 }
function buildChristmas(B) {
  const x = -16, z = 0; const ice = mesh(new T.CircleGeometry(6.6, 48), new T.MeshStandardMaterial({ color: 0xCFF2FF, roughness: .08, metalness: .1 }), x, .24, z, S, { noCast: true }); ice.rotation.x = -Math.PI / 2;
  B.add(geoCyl(.5, .6, 2, 10), mat(0x6B4A2E), x, 1.2, z); const gr = mat(0x1E8A3A, { roughness: .7, flatShading: true });
  [[3.4, 3, 2.2], [2.7, 2.8, 4.2], [2, 2.6, 6.1], [1.2, 2.2, 7.8]].forEach(([r, h, y]) => B.add(new T.ConeGeometry(r, h, 10), gr, x, y + h / 2, z));
  const cols = [0xFF4F8B, 0xFFD24A, 0x22D3FF, 0x7EE33E]; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 2.6 + (i / 26) * 6.5, rr2 = 3.2 * (1 - (y - 2.2) / 7.8) + .2; const m = mat(cols[i % 4], { emissive: cols[i % 4], emissiveIntensity: 1.6 }); B.add(new T.SphereGeometry(.16, 8, 6), m, x + Math.cos(a) * rr2, y, z + Math.sin(a) * rr2) }
  B.add(new T.OctahedronGeometry(.6), mat(0xFFE066, { emissive: 0xFFD24A, emissiveIntensity: 2 }), x, 10.6, z);
  collide(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 0, 9); collide(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 2.4, 6.5, true);
  for (let i = 0; i < 2; i++) { const av = makeAvatar(townie(i + 7)); S.add(av.g); walkers.push({ av, skate: { cx: x, cz: z, r: 4.6 + i * .9, a: i * 3, v: .55 - i * .1 } }) }
}

/* ---------- plots: yard in front (local z 0..-10), a 22 x 22 office behind it (local z -10..-32) ---------- */
function myHome() { const [x, z] = toW(myPlot, 2.2, -11.4); return { x, z, face: myPlot.rot ? 0 : Math.PI } }
function plotGroup(p) { const g = new T.Group(); g.position.set(p.cx, 0, p.cz); g.rotation.y = p.rot ? Math.PI : 0; S.add(g); return g }
function yardInto(B, p) {
  const dist = district(p.ipo), yt = TX.walk.clone(); yt.needsUpdate = true; yt.repeat.set(10, 4);
  const yard = [new T.MeshStandardMaterial({ map: yt, roughness: .85 }), new T.MeshStandardMaterial({ map: yt, color: 0xE8EEF5, roughness: .6 }), new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 })][dist];
  B.box(28, .24, 10.2, yard, 0, 0, -5.1, { sharp: true }); B.box(28, .28, .35, [mat(0xB1BAC4), mat(0xD7DEE8, { metalness: .5, roughness: .3 }), mat(0xFFC928, { metalness: .85, roughness: .25 })][dist], 0, 0, -.1, { sharp: true });
  B.box(28, .2, 24, mat(0x9AA6B4), 0, 0, -22, { sharp: true });
  // hedges between plots
  [-13.6, 13.6].forEach(x => B.box(.8, 1.1, 10, leafM(1), x, .24, -5, { r: .3 }));
  if (dist === 1) [-6.5, 6.5].forEach(x => { B.box(1.6, .6, 1.6, mat(0xE7EEF5, { metalness: .5, roughness: .3 }), x, .24, -1.4); leaves(B, .85, x, 1.65, -1.4) });
  if (dist === 2) for (let i = 0; i < 6; i++) B.add(geoCyl(.16, .2, .9, 12), mat(0xFFC928, { metalness: .85, roughness: .25 }), -6.5 + i * 2.6, .69, -.6);
}
function plotCols(p) { colL(p, -14, 14, -10.2, 0, 0, .24); [-13.6, 13.6].forEach(x => colL(p, x - .4, x + .4, -10, 0, 0, 1.34)) }
function buildYardG() { if (!yardG) return; while (yardG.children.length) { const c = yardG.children.pop(); if (c.geometry) c.geometry.dispose() } const B = new Batch(); yardInto(B, myPlot); B.done(yardG) }
function buildPlot(p) {
  p.g = plotGroup(p); const B = new Batch(), dist = district(p.ipo); plotCols(p);
  // a subway entrance on every plot (game plan): it takes you to the plaza and back
  const sub = new T.Group(); sub.position.set(-7.6, .24, -4.4); sub.rotation.y = Math.PI / 2; p.g.add(sub); buildSubway(sub); colL(p, -12.8, -7.8, -6.2, -2.6, 0, 1.2);
  { const [x, z] = toW(p, -6, -4.4); SUBWAY.push({ id: p.me ? 'home' : 'p' + PLOTS.indexOf(p), name: p.me ? 'Your office' : p.owner + "'s office", x, z, face: p.rot ? -Math.PI / 2 : Math.PI / 2, me: !!p.me }); INTER.push({ x, z, r: 2.6, label: 'Ride the subway', act: () => openPanel('subway') }) }
  lamp(B, -12.6, -1, 4.4, .24); lamp(B, 12.6, -1, 4.4, .24);
  if (p.me) { const bm = new T.MeshBasicMaterial({ color: 0x7CFF9A, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); subBeacon = new T.Mesh(new T.CylinderGeometry(1.4, 1.8, 30, 20, 1, true), bm); subBeacon.position.set(-10, 15, -4.4); p.g.add(subBeacon); subBeacon.visible = false;
    B.done(p.g); yardG = new T.Group(); p.g.add(yardG); buildYardG(); bldG = new T.Group(); p.g.add(bldG); buildPlayerBuilding(); buildDesks(); buildDealTable(); buildDecor(); buildHugo(); return }
  yardInto(B, p); buildShell(B, p, p.ipo, false); B.done(p.g);
  const s = tagSprite(p.owner + (p.ipo ? ' · IPO ' + p.ipo : ''), ['#0EA5E0', '#7EE33E', '#FFB800'][dist], 4.2); const [x, z] = toW(p, 0, -10); s.position.set(x, 11 + floorsFor(p.ipo) * 3.6, z); S.add(s);
  // other offices have a few workers and their lights on
  const dB = new Batch(), wood = mat(0x8F5E3C, { roughness: .6 }); for (let i = 0; i < 4; i++) { const x = -6 + i * 4; dB.box(3, .12, 1.3, wood, x, 1.2, -17.6); [-1.35, 1.35].forEach(q => dB.box(.12, .95, 1.1, wood, x + q, .26, -17.6)); dB.box(1.1, .7, .07, mat(0x1E2433, { roughness: .4 }), x, 1.52, -17.3); dB.box(1, .14, 1, mat(0x2E3A4E), x, .56, -18.65); dB.box(1, 1, .13, mat(0x2E3A4E), x, .8, -19.15); const av = workerAvatar(keyOf(pick(CORE.filter(u => u.t <= 2 + p.ipo)).id, 0, 0), 1); av.g.position.set(x, .26, -18.6); p.g.add(av.g); walkers.push({ av, sit: true, w: toW(p, x, -19) }) } dB.done(p.g);
}
const floorsFor = ipo => [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 12][Math.min(ipo, 10)];
const FLOOR_H = 3.6, SHELL_H = 9;
// every IPO has its own building: garage, pizzeria office, loft, three Midtown looks, four towers, the Wall Street HQ
const BSPEC = [
  { wall: 'brick', trim: 0x6E3D2E, fac: ['brown', '#A25E45', 5], sign: '#0E6B3A' },
  { wall: 'brick', trim: 0x6E3D2E, fac: ['brown', '#A25E45', 5], pizza: true, sign: '#0E6B3A' },
  { wall: 'brick', tint: 0xB98070, trim: 0x3A2A22, fac: ['loft', '#6E3426', 4, 'arch'], roof: 'water', sign: '#0E6B3A' },
  { wall: 'glass', col: 0x9FD9F2, trim: 0xE7EEF5, fac: ['glass', '#7FB8D8', 7, 'blue'], roof: 'ac', neon: true, sign: '#0479B0' },
  { wall: 'glass', col: 0x8FE3D0, trim: 0xE7EEF5, fac: ['glassT', '#4FA898', 7, 'teal'], roof: 'garden', neon: true, sign: '#0E8A6A' },
  { wall: 'stone', col: 0xE6D7B8, trim: 0xC9A24A, fac: ['deco', '#D9C59A', 6, 'deco'], roof: 'setback', neon: true, sign: '#8A5A00' },
  { wall: 'glass', col: 0x4A6A96, trim: 0xC0C8D0, fac: ['glassD', '#22395A', 8, 'dark'], roof: 'helipad', sign: '#0479B0' },
  { wall: 'glass', col: 0x4A4688, trim: 0xA24CFF, fac: ['glassP', '#26224A', 8, 'purple'], roof: 'crown', sign: '#5A1FA0' },
  { wall: 'glass', col: 0xCFEFFF, trim: 0xE7EEF5, fac: ['glassW', '#A9D8EC', 8, 'blue'], roof: 'spire', twist: true, sign: '#0479B0' },
  { wall: 'glass', col: 0x23232C, trim: 0xFFC928, fac: ['glassB', '#121218', 8, 'gold'], roof: 'spire', gold: true, sign: '#2B2F3A' },
  { wall: 'marble', trim: 0xFFC928, fac: ['marbleF', '#E9E3D8', 6], roof: 'hq', cols: true, gold: true, sign: '#2B2F3A' }];
function buildShell(B, p, ipo, isMe) {
  const sp = BSPEC[Math.min(ipo, 10)], dist = district(ipo), fl = floorsFor(ipo), H = SHELL_H, zc = -21;
  // your own building keeps every floor and the roof apart, so the floors above you can be hidden when you take the elevator
  const FB = [], RB = isMe ? new Batch() : B, fb = i => isMe ? (FB[i] || (FB[i] = new Batch())) : B;
  if (isMe) { flG = []; for (let i = 0; i < fl; i++) { const g = new T.Group(); bldG.add(g); flG.push(g) } roofG = new T.Group(); bldG.add(roofG) }
  let wall; if (sp.wall === 'brick') { const t = ownT(TX.brick.clone()); t.needsUpdate = true; t.repeat.set(4.5, 2.2); wall = new T.MeshStandardMaterial({ map: t, color: sp.tint || 0xffffff, roughness: .8 }) } else if (sp.wall === 'glass') wall = mat(sp.col, { roughness: .15, metalness: .4 }); else if (sp.wall === 'stone') wall = mat(sp.col, { roughness: .7 }); else wall = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 });
  const trim = mat(sp.trim, sp.gold || sp.trim === 0xE7EEF5 || sp.trim === 0xC0C8D0 ? { metalness: .8, roughness: .25 } : { roughness: .6 });
  B.box(22, H, .7, wall, 0, 0, -31.65); B.box(.7, H, 22, wall, -10.65, 0, zc); B.box(.7, H, 22, wall, 10.65, 0, zc);
  B.box(3, H, .7, wall, -9.5, 0, -10.35); B.box(3, H, .7, wall, 9.5, 0, -10.35); B.box(16, 2, .7, wall, 0, 7, -10.35);
  B.box(22.8, .6, 22.8, trim, 0, H, zc); B.box(22.8, .7, .5, trim, 0, H + .6, -9.85);
  if (sp.cols) [-9.5, 9.5].forEach(x => { B.add(geoCyl(.6, .7, H - .4, 18), mat(0xF2EEE6, { roughness: .35 }), x, (H - .4) / 2, -9.3); B.box(1.7, .5, 1.7, trim, x, H - .9, -9.3, { sharp: true }) });
  if (sp.wall === 'brick') B.box(16.4, .8, .8, mat(0xA9B3BF, { metalness: .5, roughness: .4 }), 0, 6.1, -10.9);
  if (sp.gold) [-11.05, 11.05].forEach(x => B.box(.14, H, .5, trim, x, 0, -10.3, { sharp: true }));
  const f = sp.fac, fac = facade(f[0], f[1], f[2], 1, f[3] && f[3] !== 'arch' && f[3] !== 'deco', f[3]);
  for (let i = 0; i < fl; i++) fb(i).add(new T.BoxGeometry(22.6, FLOOR_H, 22.6), fac[0], 0, H + .6 + FLOOR_H / 2 + i * FLOOR_H, zc, sp.twist ? i * .09 : 0);
  if (sp.wall === 'stone' || sp.gold) for (let i = 1; i < fl; i += 2) fb(i).box(23, .3, 23, trim, 0, H + .6 + i * FLOOR_H, zc, { sharp: true });
  const topY = H + .6 + fl * FLOOR_H, R = sp.roof, ry = topY + .6;
  if (fl) RB.box(23, .6, 23, trim, 0, topY, zc, sp.twist ? { ry: fl * .09 } : undefined);
  if (R === 'water') { const wd = mat(0x8A5A3A, { roughness: .8 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => RB.box(.2, 2.2, .2, wd, 5 + a, ry, -25 + b, { sharp: true })); RB.add(geoCyl(1.6, 1.6, 2.6, 16), wd, 5, ry + 3.5, -25); RB.add(new T.ConeGeometry(1.8, 1.2, 16), mat(0x3A2A22), 5, ry + 5.4, -25) }
  if (R === 'ac') { RB.box(4, 2.4, 4, mat(0x5E6370), 5, ry, -26); RB.box(2.6, 1.6, 2.6, mat(0x8C96A3, { metalness: .5, roughness: .4 }), -5, ry, -16) }
  if (R === 'garden') { RB.box(20, .3, 20, mat(0x5DBB4A, { roughness: .95 }), 0, ry, zc, { sharp: true }); [[-6, -27], [6, -27], [-6, -15], [6, -15], [0, -21]].forEach(([x, z]) => { RB.add(geoCyl(.15, .2, 1.6, 8), mat(0x7A5233), x, ry + 1.1, z); leaves(RB, 1.3, x, ry + 2.5, z) }) }
  if (R === 'setback') { RB.box(16, 5, 16, wall, 0, ry, zc); RB.box(16.6, .4, 16.6, trim, 0, ry + 5, zc, { sharp: true }); RB.box(10, 4, 10, wall, 0, ry + 5.4, zc); RB.box(10.6, .4, 10.6, trim, 0, ry + 9.4, zc, { sharp: true }); RB.add(geoCyl(.08, .08, 6, 8), trim, 0, ry + 12.8, zc) }
  if (R === 'helipad') { RB.add(geoCyl(7, 7, .3, 32), mat(0x2B2F3A, { roughness: .8 }), 0, ry + .15, zc); const y2 = mat(0xFFD24A, { roughness: .6 }); const ring = new T.TorusGeometry(5.6, .18, 6, 40); ring.rotateX(Math.PI / 2); RB.add(ring, y2, 0, ry + .32, zc); RB.box(.7, .06, 4.2, y2, -1.3, ry + .3, zc, { sharp: true }); RB.box(.7, .06, 4.2, y2, 1.3, ry + .3, zc, { sharp: true }); RB.box(2.6, .06, .7, y2, 0, ry + .3, zc, { sharp: true }) }
  if (R === 'crown') { const led = mat(0xC78BFF, { emissive: 0xA24CFF, emissiveIntensity: 1.4 }); const ring = new T.TorusGeometry(10.5, .25, 8, 40); ring.rotateX(Math.PI / 2); RB.add(ring, led, 0, ry + 2.5, zc); [[-11, -31.5], [11, -31.5], [-11, -10.5], [11, -10.5]].forEach(([x, z]) => RB.box(.3, topY - H, .3, led, x, H + .6, z, { sharp: true })); RB.box(14, 1.6, 14, wall, 0, ry, zc) }
  if (R === 'spire') { RB.box(12, 3, 12, trim, 0, ry, zc); RB.add(new T.ConeGeometry(1.2, 16, 8), trim, 0, ry + 11, zc); RB.add(new T.SphereGeometry(.5, 12, 8), mat(0xFF4F4F, { emissive: 0xFF2020, emissiveIntensity: 2 }), 0, ry + 19.2, zc) }
  if (R === 'hq') { RB.box(13, 3, 13, trim, 0, ry, zc); RB.add(new T.ConeGeometry(4.5, 9, 8), trim, 0, ry + 7.5, zc) }
  const par = isMe ? bldG : p.g, iron = mat(0x2B2F3A, { metalness: .5, roughness: .45 });
  if (sp.wall === 'brick') {
    const lv = [4.6]; for (let i = 0; i < fl; i++) lv.push(H + .6 + i * FLOOR_H + 1.4);
    lv.forEach((y, i) => { const E = i ? fb(i - 1) : B; E.box(1.2, .1, 5, iron, 11.6, y, -21, { sharp: true }); E.box(.06, 1, 5, iron, 12.18, y + .1, -21, { sharp: true }); [-23.5, -18.5].forEach(zz => E.box(.06, 1, .06, iron, 12.18, y + .1, zz, { sharp: true })); if (i) { const g = new T.BoxGeometry(.9, .08, 5.6); g.rotateX(Math.atan2(y - lv[i - 1], 4.4)); E.add(g, iron, 11.6, (y + lv[i - 1]) / 2 + .1, -21) } });
    const gw = new T.Mesh(new T.PlaneGeometry(18, 7.2), new T.MeshStandardMaterial({ map: TX.graffiti, transparent: true, roughness: .8 })); gw.position.set(-11.02, 3.8, -21); gw.rotation.y = -Math.PI / 2; par.add(gw);
  }
  if (sp.neon) { const k = Math.abs(Math.round(p.cx * 3 + p.cz)) % NEON.length, y = H + .6 + Math.max(1, fl) * FLOOR_H - 1.6, np = isMe ? roofG : par; const ns = new T.Mesh(new T.PlaneGeometry(8, 2.1), neonMat(NEON[k][0], NEON[k][1])); ns.position.set(0, y, -9.65); np.add(ns); const k2 = (k + 2) % NEON.length, ns2 = new T.Mesh(new T.PlaneGeometry(7, 1.9), neonMat(NEON[k2][0], NEON[k2][1])); ns2.position.set(11.32, y - FLOOR_H, -21); ns2.rotation.y = Math.PI / 2; np.add(ns2) }
  if (sp.pizza) { // the office above the pizzeria
    B.add(new T.BoxGeometry(16.4, .3, 1.8), new T.MeshStandardMaterial({ map: TX.awning, roughness: .7 }), 0, 6.75, -9.2);
    const pt = signTex('PIZZA', '#E8432F', '#FFF3C4'), pz = new T.Mesh(new T.PlaneGeometry(2.8, .8), new T.MeshStandardMaterial({ map: pt, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: .2, roughness: .5, side: T.DoubleSide })); neonMats.push(pz.material); pz.position.set(-9.5, 4.6, -8.7); pz.rotation.y = Math.PI / 2; par.add(pz);
    B.box(.08, .08, 1.6, iron, -9.5, 5.05, -9.3, { sharp: true });
  }
  const top = topY + .6;
  colL(p, -11, 11, -32, -31.3, 0, top, true); colL(p, -11, -10.3, -32, -10, 0, top, true); colL(p, 10.3, 11, -32, -10, 0, top, true);
  colL(p, -11, -8, -10.7, -10, 0, top, true); colL(p, 8, 11, -10.7, -10, 0, top, true); colL(p, -8, 8, -10.7, -10, 7, top, true); colL(p, -11, 11, -32, -10, H, isMe ? H + .6 : top, true);
  const name = isMe ? BNAMES[Math.min(ipo, 10)] : (p.owner.split('_')[0].replace(/[^A-Za-z]/g, '').slice(0, 12).toUpperCase() || 'OFFICE');
  const sg = new T.Mesh(new T.PlaneGeometry(8, 1.8), signMat(signTex(name, sp.sign, sp.gold ? '#FFD24A' : '#fff'))); sg.position.set(0, 8, -9.98); par.add(sg);
  // warm light spills out of the open door at night
  const spl = new T.Mesh(PLANE_FLAT(16, 9), spillMat); spl.position.set(0, .3, -5.6); spl.renderOrder = 2; par.add(spl);
  if (isMe) { FB.forEach((b, i) => b && b.done(flG[i])); RB.done(roofG) }
}
const PLANE_FLAT = (w, h) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); return g };
// the office inside changes with every IPO: garage, pizzeria office, loft, two Midtown floors, art deco, four towers, the HQ
const ostage = ipo => Math.min(ipo, 10);
const OSTY = [
  { floor: 'stud', desk: 0x8F5E3C, chair: 0x2E3A4E, lamp: 'bulb', garage: true },
  { floor: 'wood', wall: 0xF4EBDD, desk: 0x9A6A44, chair: 0x2E3A4E, lamp: 'pendant', rug: 0xC0392B, plants: true },
  { floor: 'darkwood', desk: 0x6E4A2E, chair: 0x1F2937, lamp: 'pendant', rug: 0x2E8B57, plants: true, loft: true },
  { floor: 'carpet', fcol: 0x5B8FE0, wall: 0xF7F9FC, desk: 0xF2F4F7, chair: 0x1F2937, lamp: 'panel', window: true, plants: true, dual: true },
  { floor: 'carpet', fcol: 0x4FAF7A, wall: 0xF4FBF7, desk: 0xFFFFFF, chair: 0x14532D, lamp: 'panel', window: true, plants: true, dual: true, jungle: true },
  { floor: 'darkwood', wall: 0xEDE3CC, desk: 0x3A2A22, chair: 0x7A1030, lamp: 'pendant', window: true, plants: true, dual: true, lounge: true, rug: 0x1F3A5F, trimGold: true },
  { floor: 'carpet', fcol: 0x8C96A3, wall: 0xE9EEF5, desk: 0x2B2F3A, chair: 0x111827, lamp: 'panel', window: true, plants: true, dual: true, lounge: true, ticker: true },
  { floor: 'marble', fcol: 0x6A6A80, wall: 0x2E2A45, desk: 0x1F1C33, chair: 0x3A2A88, lamp: 'panel', window: true, dual: true, lounge: true, ticker: true, strip: 0xA24CFF },
  { floor: 'marble', wall: 0xF2FAFF, desk: 0xFFFFFF, chair: 0x0EA5E0, lamp: 'panel', window: true, plants: true, dual: true, lounge: true, ticker: true, strip: 0x22D3FF },
  { floor: 'marble', fcol: 0x3A3A46, wall: 0x1C1C24, desk: 0x15151C, chair: 0x7A1030, lamp: 'chandelier', window: true, dual: true, lounge: true, ticker: true, gold: true },
  { floor: 'marble', wall: 0xF4EEDD, desk: 0xFFC928, chair: 0x7A1030, lamp: 'chandelier', window: true, plants: true, dual: true, lounge: true, ticker: true, gold: true, aisle: 0x9E1149, goldDesk: true }];
function floorMat(y) {
  return { stud: () => { const t = ownT(TX.concrete.clone()); t.needsUpdate = true; t.repeat.set(3, 3); return new T.MeshStandardMaterial({ map: t, roughness: .75 }) }, wood: () => { const t = ownT(TX.wood.clone()); t.needsUpdate = true; t.repeat.set(5, 5); return new T.MeshStandardMaterial({ map: t, roughness: .55 }) }, darkwood: () => { const t = ownT(TX.wood.clone()); t.needsUpdate = true; t.repeat.set(5, 5); return new T.MeshStandardMaterial({ map: t, color: 0x6B4A36, roughness: .4 }) }, carpet: () => { const t = ownT(TX.carpet.clone()); t.needsUpdate = true; t.repeat.set(6, 6); return new T.MeshStandardMaterial({ map: t, color: y.fcol || 0x5B8FE0, roughness: .95 }) }, marble: () => { const t = ownT(TX.marble.clone()); t.needsUpdate = true; t.repeat.set(4, 4); return new T.MeshStandardMaterial({ map: t, color: y.fcol || 0xffffff, roughness: .18, metalness: .1 }) } }[y.floor]();
}
function buildInterior(y) {
  const IB = new Batch(), gold = mat(0xFFC928, { metalness: .85, roughness: .25 });
  const fm = floorMat(y);
  const fl = mesh(new T.PlaneGeometry(21.4, 21.4), fm, 0, .26, -21, bldG, { noCast: true }); fl.rotation.x = -Math.PI / 2;
  if (y.wall) { const w = mat(y.wall, { roughness: .8 }), sk = y.gold || y.trimGold ? gold : mat(0x8F5E3C, { roughness: .6 }); IB.box(20.4, 8.2, .1, w, 0, .26, -31.2, { sharp: true }); IB.box(.1, 8.2, 20.6, w, -10.2, .26, -21, { sharp: true }); IB.box(.1, 8.2, 20.6, w, 10.2, .26, -21, { sharp: true }); IB.box(20.4, .5, .14, sk, 0, .26, -31.1, { sharp: true }); IB.box(.14, .5, 20.6, sk, -10.1, .26, -21, { sharp: true }); IB.box(.14, .5, 20.6, sk, 10.1, .26, -21, { sharp: true }); if (y.gold || y.trimGold) { IB.box(20.4, .2, .14, gold, 0, 7.8, -31.1, { sharp: true }); IB.box(.14, .2, 20.6, gold, -10.1, 7.8, -21, { sharp: true }); IB.box(.14, .2, 20.6, gold, 10.1, 7.8, -21, { sharp: true }) } }
  if (y.garage) { // a real garage: boxes, tires, a workbench, an oil stain
    const card = mat(0xC9955B, { roughness: .9 }); [[-8.6, -30.2, 0], [-7.4, -30.3, 0], [-8.1, -30.1, 1.1], [-6.3, -30.4, 0]].forEach(([x, z, yy]) => IB.box(1.1, 1.1, 1.1, card, x, .26 + yy, z));
    [0, .4, .8].forEach((h, i) => { const t = new T.TorusGeometry(.44, .2, 10, 22); t.rotateX(Math.PI / 2); IB.add(t, mat(0x4B515D, { roughness: .95 }), 9.2 + (i % 2) * .08, .47 + h, -12.2); IB.add(geoCyl(.3, .3, .22, 14), mat(0xAEB6C2, { metalness: .5, roughness: .4 }), 9.2 + (i % 2) * .08, .47 + h, -12.2) });
    const wd = mat(0x9A6A44, { roughness: .7 }), dkm = mat(0x3A4152, { roughness: .6 }), red = mat(0xE8432F, { roughness: .4 }), teal = mat(0x2FA7A0, { roughness: .85 });
    // a stage carpet under the deal table, a tired sofa with a lamp, a red fridge with a mug on top
    const rg = mesh(new T.CircleGeometry(2.7, 40), mat(0x2F7F8F, { roughness: .95 }), 0, .27, TABLE_Z, bldG, { noCast: true }); rg.rotation.x = -Math.PI / 2; const rg2 = mesh(new T.RingGeometry(2.15, 2.4, 40), mat(0xFFD98A, { roughness: .95 }), 0, .275, TABLE_Z, bldG, { noCast: true }); rg2.rotation.x = -Math.PI / 2;
    IB.box(1.2, .5, 3.4, teal, -9.3, .3, -14.4, { r: .16 }); IB.box(.42, 1.05, 3.4, teal, -9.85, .35, -14.4, { r: .16 }); [-1.7, 1.7].forEach(z => IB.box(1.25, .8, .4, teal, -9.3, .3, -14.4 + z, { r: .16 })); IB.box(.3, .4, .7, mat(0xFFB800, { roughness: .9 }), -9.5, .85, -15.4, { r: .12 });
    IB.box(1.1, .1, 1.7, wd, -7.6, .72, -14.4); [[-.4, -.7], [.4, -.7], [-.4, .7], [.4, .7]].forEach(([a, b]) => IB.box(.09, .46, .09, wd, -7.6 + a, .26, -14.4 + b)); IB.box(.62, .09, .62, mat(0xD9A05B, { roughness: .9 }), -7.6, .82, -14.1); IB.add(geoCyl(.09, .07, .18, 12), red, -7.75, .92, -14.95);
    IB.box(1.15, 2.5, 1.1, red, 9.35, .26, -14.5, { r: .1 }); IB.box(.06, .05, 1.02, dkm, 8.77, 1.75, -14.5, { sharp: true }); [1.1, 2.0].forEach(h => IB.box(.07, .5, .07, mat(0xE7EEF5, { metalness: .8, roughness: .2 }), 8.72, h, -14.12)); IB.add(geoCyl(.14, .11, .26, 14), mat(0xFFFFFF), 9.3, 2.9, -14.7);
    // shelves with boxes, a peg board with tools, a workbench, a chart board
    [1.5, 2.9].forEach(h => { IB.box(4.6, .1, .9, wd, 7.2, h, -30.7); [[5.5, .7, 0xC9955B], [6.5, .5, 0x5B8FE0], [7.4, .8, 0xC9955B], [8.5, .6, 0xE8432F]].forEach(([x, q, c], n) => IB.box(q, q * (.7 + (n % 2) * .25), .65, mat(c, { roughness: .85 }), x + (h > 2 ? .2 : 0), h + .1, -30.7)) }); [5, 9.4].forEach(x => IB.box(.1, 3, .8, dkm, x, .26, -30.7));
    IB.box(3.6, 1.9, .08, mat(0xC99A66, { roughness: .9 }), 7.2, 4.2, -31.2); [[5.9, .9, .1], [6.5, .7, .16], [7.2, 1, .08], [7.9, .6, .2], [8.5, .85, .1]].forEach(([x, l, w], n) => { IB.box(w, l, .06, n % 2 ? mat(0xAEB8C4, { metalness: .7, roughness: .3 }) : red, x, 5.75 - l, -31.12); IB.box(w + .16, .16, .07, dkm, x, 5.75 - l, -31.11) });
    const cb = mesh(new T.PlaneGeometry(6.4, 2.6), new T.MeshStandardMaterial({ map: TX.board, roughness: .6 }), -1, 4.6, -31.2, bldG, { noCast: true }); IB.box(6.7, .14, .16, wd, -1, 5.9, -31.2, { sharp: true }); IB.box(6.7, .14, .16, wd, -1, 3.18, -31.2, { sharp: true }); [-4.3, 2.3].forEach(x => IB.box(.14, 2.8, .16, wd, x, 3.2, -31.2, { sharp: true }));
    // a string of warm bulbs across the room
    const bm = [mat(0xFFE0A0, { emissive: 0xFFC860, emissiveIntensity: 1.8 }), mat(0x222833)]; [-13.2, -20, -26].forEach(z => { for (let i = 0; i <= 14; i++) { const x = -9.8 + i * 1.4, dy = Math.sin((i % 5) / 5 * Math.PI) * -.5; IB.add(new T.SphereGeometry(.13, 8, 6), bm[0], x, 6.75 + dy, z); if (i < 14) { const y2 = Math.sin(((i + 1) % 5) / 5 * Math.PI) * -.5, g = new T.CylinderGeometry(.02, .02, Math.hypot(1.4, y2 - dy), 4); g.rotateZ(Math.PI / 2 + Math.atan2(y2 - dy, 1.4)); IB.add(g, bm[1], x + .7, 6.9 + (dy + y2) / 2, z) } } });
  } else { const ps = mesh(new T.PlaneGeometry(y.window ? 6 : 8, y.window ? 2.4 : 3.2), new T.MeshBasicMaterial({ map: TX.poster }), y.window ? -6.5 : 0, y.window ? 6.6 : 5.4, -31.1, bldG, { noCast: true }); if (y.window) ps.position.x = 0, ps.position.y = 7.2 }
  if (y.window) { const wv = mesh(new T.PlaneGeometry(17, 4.4), new T.MeshBasicMaterial({ map: TX.cityview }), 0, 3.8, -31.12, bldG, { noCast: true }); IB.box(17.4, .2, .2, y.gold ? gold : mat(0x5E6370, { metalness: .5, roughness: .3 }), 0, 1.5, -31.05, { sharp: true }); IB.box(17.4, .2, .2, y.gold ? gold : mat(0x5E6370, { metalness: .5, roughness: .3 }), 0, 5.9, -31.05, { sharp: true }); for (let i = -2; i <= 2; i++) IB.box(.16, 4.4, .16, mat(0x5E6370, { metalness: .5, roughness: .3 }), i * 4.2, 1.6, -31.05, { sharp: true }) }
  if (y.ticker && tickerTex) { const tk = mesh(new T.PlaneGeometry(14, 1.2), tickerMat, -10.08, 6.4, -21, bldG, { noCast: true }); tk.rotation.y = Math.PI / 2 }
  if (y.strip) { const sm = mat(y.strip, { emissive: y.strip, emissiveIntensity: 1.6 }); IB.box(20.4, .14, .14, sm, 0, 8.2, -31.05, { sharp: true }); IB.box(.14, .14, 20.6, sm, -10.05, 8.2, -21, { sharp: true }); IB.box(.14, .14, 20.6, sm, 10.05, 8.2, -21, { sharp: true }); IB.box(20.4, .1, .1, sm, 0, .5, -31.05, { sharp: true }) }
  if (y.loft) { const steel = mat(0x2B2F3A, { metalness: .6, roughness: .4 }); [-14, -21, -28].forEach(z => IB.box(21, .5, .4, steel, 0, 8.2, z, { sharp: true })); IB.box(9, 3.6, .1, mat(0xE8DCC8, { roughness: .8 }), 0, 3, -31.2, { sharp: true }) }
  if (y.jungle) [[-9.3, -16], [9.3, -16], [-9.3, -24], [9.3, -24]].forEach(([x, z]) => { IB.box(1, .8, 1, mat(0xFFFFFF), x, .26, z); leaves(IB, 1.05, x, 2.1, z) });
  if (y.plants) [[-9.4, -12.2], [9.4, -12.2], [-9.4, -30.2], [9.4, -30.2]].forEach(([x, z]) => { IB.box(1.2, .9, 1.2, y.gold ? gold : mat(0xE7EEF5), x, .26, z); leaves(IB, .85, x, 1.9, z) });
  if (y.rug) { const r = mesh(new T.CircleGeometry(2.4, 32), mat(y.rug, { roughness: .95 }), 0, .27, TABLE_Z, bldG, { noCast: true }); r.rotation.x = -Math.PI / 2 }
  if (y.aisle) IB.box(2.4, .02, 6, mat(y.aisle, { roughness: .95 }), 0, .26, -12.8, { sharp: true });
  if (y.lounge) { const so = mat(y.gold ? 0x7A1030 : 0x3B5BA5, { roughness: .7 }); IB.box(1.1, .55, 3.2, so, -9.2, .26, -14.2); IB.box(.35, .9, 3.2, so, -9.75, .26, -14.2); IB.box(1.2, .5, 1.2, y.gold ? gold : mat(0x2B2F3A), -7.5, .26, -14.2) }
  // ceiling lights
  if (y.lamp === 'bulb') [-6, 0, 6].forEach(x => { IB.add(new T.SphereGeometry(.28, 12, 8), mat(0xFFF2C8, { emissive: 0xFFE08A, emissiveIntensity: 1.6 }), x, 7.3, -21); IB.box(.03, 1.4, .03, mat(0x222222), x, 7.5, -21, { sharp: true }) });
  if (y.lamp === 'pendant') [-6, 0, 6].forEach(x => { IB.add(new T.ConeGeometry(.7, .6, 18, 1, true), mat(0x2B2F3A, { roughness: .5 }), x, 7.2, -21); IB.add(new T.SphereGeometry(.22, 10, 8), mat(0xFFF2C8, { emissive: 0xFFE08A, emissiveIntensity: 1.6 }), x, 6.95, -21); IB.box(.03, 1.6, .03, mat(0x222222), x, 7.4, -21, { sharp: true }) });
  if (y.lamp === 'panel') [-6, 0, 6].forEach(x => [-16, -25].forEach(z => IB.box(3, .12, 1.4, mat(0xFFFFFF, { emissive: 0xFFF6E0, emissiveIntensity: 1.2 }), x, 8.5, z, { sharp: true })));
  if (y.lamp === 'chandelier') { const r = new T.TorusGeometry(1.6, .1, 8, 32); r.rotateX(Math.PI / 2); IB.add(r, gold, 0, 7.4, -21); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; IB.add(new T.SphereGeometry(.16, 8, 6), mat(0xFFF6D0, { emissive: 0xFFE08A, emissiveIntensity: 2 }), Math.cos(a) * 1.6, 7.6, -21 + Math.sin(a) * 1.6) } IB.box(.06, 1.2, .06, gold, 0, 7.5, -21, { sharp: true }) }
  IB.done(bldG, false);
}
function buildPlayerBuilding() {
  if (!bldG) return; while (bldG.children.length) { const c = bldG.children.pop(); sweep(c) }
  for (let i = COL.length - 1; i >= 0; i--) if (COL[i].mine) COL.splice(i, 1);
  const n0 = COL.length; const B = new Batch(); buildShell(B, myPlot, st.ipo, true);
  B.done(bldG); for (let i = n0; i < COL.length; i++) COL[i].mine = true;
  buildInterior(OSTY[ostage(st.ipo)]);
  officeLight = new T.PointLight(0xFFD8A8, 24, 26, 1.5); officeLight.position.set(0, 7.2, -19); bldG.add(officeLight);
  // the floor you stand on upstairs: off (top < 0) while you are in the lobby
  { const [a, b] = toW(myPlot, -10.3, -31.3), [c, d] = toW(myPlot, 10.3, -10.7); flCol = { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d), y0: 0, top: -1, cam: false, mine: true }; COL.push(flCol) }
  for (let i = INTER.length - 1; i >= 0; i--) if (INTER[i].elev) INTER.splice(i, 1);
  if (floorsFor(st.ipo) > 0) { buildElevator(bldG, .26, 0); const [x, z] = toW(myPlot, 8.2, ELEV.z); INTER.push({ x, z, r: 2.5, label: 'Take the elevator', act: () => openPanel('elevator'), elev: true, allFl: true }) }
  roomG = null; setFloor(Math.min(curFloor, floorsFor(st.ipo)), { move: false, desks: false });
  myPlot.ipo = st.ipo; if (bodyMat) { bodyMat.color.setHex(CASES[caseIdx()].col); bodyMat.metalness = CASES[caseIdx()].met }
}
const DESK_X = [-7.5, -2.5, 2.5, 7.5], DESK_Z = [-18.2, -22.8, -27.4], UP_DZ = [-20.6, -26.6];
// upper floors: floor i (0 = first floor above the lobby) has its surface at floorY(i)
const floorY = i => SHELL_H + .6 + i * FLOOR_H;
const flBase = f => f > 0 ? floorY(f - 1) - .26 : 0; // how much higher a floor's furniture sits than the lobby's
const floorName = f => f ? 'Floor ' + (f + 1) : 'Lobby';
const ELEV = { x: 9.9, z: -15.2 }; // the elevator door on the right wall, the same shaft on every floor
// desk i: the first 12 are in the lobby, then 8 on each floor going up
function slotOf(i) { if (i < LOBBY_DESKS) return { fl: 0, x: DESK_X[i % 4], z: DESK_Z[i >> 2] }; const j = i - LOBBY_DESKS; return { fl: 1 + Math.floor(j / PER_FLOOR), x: DESK_X[j % 4], z: UP_DZ[(j % PER_FLOOR) >> 2] } }
function floorDesks(f) { const a = f ? LOBBY_DESKS + (f - 1) * PER_FLOOR : 0, tot = f ? PER_FLOOR : LOBBY_DESKS, n = deskN(); return { a, tot, own: clamp(n - a, 0, tot), used: clamp(Math.min(st.desks.length, n) - a, 0, tot) } }
/* one work place, merged into a few meshes: desk with drawers, screens that face the worker, keyboard, mouse, mug, papers, swivel chair */
let scrT = null, scrB = null; const DESKC = {};
function screenTex() {
  if (scrT) return scrT; scrT = ctex(256, 160, g => {
    g.fillStyle = '#0B1B33'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#12305A'; g.fillRect(0, 0, 256, 20); g.fillStyle = '#7EE33E'; g.fillRect(8, 6, 60, 8); g.fillStyle = '#3B6A92'; for (let i = 0; i < 4; i++) g.fillRect(12, 40 + i * 28, 232, 1);
    let v = 118; for (let i = 0; i < 19; i++) { const n = clamp(v + rnd(-20, 14), 34, 138), up = n < v; g.fillStyle = up ? '#4BE07A' : '#FF5B6E'; g.fillRect(14 + i * 12, Math.min(v, n), 7, Math.max(4, Math.abs(v - n))); g.fillRect(17 + i * 12, Math.min(v, n) - 6, 1.5, Math.abs(v - n) + 12); v = n }
    g.strokeStyle = '#22D3FF'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 126); g.bezierCurveTo(80, 120, 130, 80, 242, 44); g.stroke()
  }); return scrT;
}
function deskMesh(g, y, i, wood, chair) {
  const key = ostage(st.ipo) + '|' + i % 4, wh = mat(0xF4F6F8, { roughness: .4 }), dk = mat(0x1E2433, { roughness: .4 }), gy = mat(0xAEB8C4, { metalness: .5, roughness: .35 }), old = y.garage;
  if (!DESKC[key]) {
    const h = new T.Group(), p = (w, hh, d, m, x, yy, z, r) => part(w, hh, d, m, x, yy, z, h, { r: r === undefined ? .03 : r });
    p(3, .12, 1.4, wood, 0, .94, 0, .05); if (old) [[-1.35, -.55], [1.35, -.55], [-1.35, .55], [1.35, .55]].forEach(([a, c]) => p(.13, .95, .13, wood, a, 0, c)); else { p(.1, .95, 1.26, wood, -1.42, 0, 0); p(.78, .95, 1.26, wood, 1.08, 0, 0); [.08, .38, .68].forEach(q => { p(.66, .24, .04, gy, 1.08, q, -.65); p(.22, .04, .05, dk, 1.08, q + .11, -.68) }); p(2.2, .5, .06, wood, -.3, .4, .58) }
    const mon = (x, ry) => { const m = new T.Group(); m.position.set(x, 1.06, .3); m.rotation.y = ry; h.add(m); part(.5, .04, .3, dk, 0, 0, 0, m, { r: .015 }); part(.09, .3, .07, dk, 0, .02, .04, m, { r: .02 }); part(.98, .6, .07, dk, 0, .2, 0, m, { r: .03 }); const s = mesh(new T.PlaneGeometry(.9, .52), scrB || (scrB = new T.MeshBasicMaterial({ map: screenTex(), toneMapped: false })), 0, .5, -.042, m, { noCast: true }); s.rotation.y = Math.PI; part(.16, .16, .02, mat(0x7EE33E, { emissive: 0x7EE33E, emissiveIntensity: .7 }), 0, .42, .037, m, { r: .008 }) };
    // a laptop with a low screen: the face and the typing hands stay in view
    p(1, .05, .64, gy, 0, 1.06, -.3, .02); p(.84, .012, .3, dk, 0, 1.11, -.24, .005); [-.33, -.24, -.15].forEach(z => p(.78, .008, .05, wh, 0, 1.121, z, .003)); p(.13, .06, .2, wh, -.72, 1.06, -.36, .025);
    { const l = new T.Group(); l.position.set(0, 1.09, .03); l.rotation.x = .42; h.add(l); part(1, .4, .035, gy, 0, 0, 0, l, { r: .015 }); const s = mesh(new T.PlaneGeometry(.92, .34), scrB || (scrB = new T.MeshBasicMaterial({ map: screenTex(), toneMapped: false })), 0, .2, -.02, l, { noCast: true }); s.rotation.y = Math.PI; part(.13, .13, .012, mat(0x7EE33E, { emissive: 0x7EE33E, emissiveIntensity: .7 }), 0, .13, .02, l, { r: .006 }) }
    if (y.dual) mon(1.12, -.75);
    if (i % 4 !== 2) { const c = mesh(geoCyl(.1, .08, .18, 12), mat([0xFF4F8B, 0x0EA5E0, 0xFFB000, 0x45C25B][i % 4], { roughness: .3 }), -.98, 1.15, -.34, h); mesh(geoCyl(.085, .085, .01, 12), mat(0x5A3418), -.98, 1.24, -.34, h) }
    if (i % 2) { p(.42, .05, .5, wh, .98, 1.06, -.36, .01); p(.4, .04, .48, mat(0xFFE7A8), 1, 1.11, -.34, .01) } else { p(.26, .2, .26, mat(0x9A6A44), -1.22, 1.06, .38, .04); mesh(new T.IcosahedronGeometry(.2, 2), mat(0x55C24A, { roughness: .8 }), -1.22, 1.38, .38, h) }
    // chair: five-star base, seat, back, arm rests
    const c = new T.Group(); c.position.set(0, 0, -1.08); h.add(c); if (old) { part(1, .1, .95, wood, 0, .33, 0, c, { r: .03 }); [[-.42, -.4], [.42, -.4], [-.42, .4], [.42, .4]].forEach(([a, z]) => part(.1, .34, .1, wood, a, 0, z, c, { r: .02 })); part(1, .9, .1, wood, 0, .5, -.44, c, { r: .03 }) }
    else { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, l = part(.09, .06, .44, dk, Math.sin(a) * .22, .05, Math.cos(a) * .22, c, { r: .02 }); l.rotation.y = a; mesh(new T.SphereGeometry(.06, 8, 6), dk, Math.sin(a) * .42, .06, Math.cos(a) * .42, c) } mesh(geoCyl(.06, .06, .3, 10), gy, 0, .22, 0, c); part(1.06, .14, 1, chair, 0, .3, 0, c, { r: .06 }); const b = part(1.02, 1.12, .13, chair, 0, .52, -.5, c, { r: .06 }); b.rotation.x = -.1 }
    // merge by material
    h.updateMatrixWorld(true); const by = new Map(); h.traverse(o => { if (!o.isMesh) return; const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrixWorld); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(gg) });
    DESKC[key] = [...by].map(([m, l]) => [mergeGeometries(l, false), m]);
  }
  DESKC[key].forEach(([geo, m]) => { const o = new T.Mesh(geo, m); o.castShadow = m !== scrB; o.receiveShadow = true; g.add(o) });
}
function buildDesks() {
  if (!myPlot) return; deskSlots.forEach(s => { myPlot.g.remove(s.g) }); deskVis.forEach(v => { if (v) removeDeskVis(v) }); deskSlots = []; deskVis = []; deskCols = [];
  const y = OSTY[ostage(st.ipo)], wood = mat(y.desk, y.goldDesk ? { metalness: .85, roughness: .25 } : { roughness: .6 }), chair = mat(y.chair);
  if (ghostG) { myPlot.g.remove(ghostG); ghostG.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose() } }) } ghostG = new T.Group(); myPlot.g.add(ghostG); const gm = new T.MeshBasicMaterial({ color: 0x7EE33E, transparent: true, opacity: .09, depthWrite: false });
  const cap = deskCap(), n = deskN(), idx = [];
  for (let i = 0; i < Math.min(LOBBY_DESKS, cap); i++) idx.push(i);
  if (curFloor) { const a = LOBBY_DESKS + (curFloor - 1) * PER_FLOOR; for (let i = a; i < Math.min(a + PER_FLOOR, cap); i++) idx.push(i) }
  idx.forEach(i => {
    const sl = slotOf(i), b = flBase(sl.fl), x = sl.x, z = sl.z;
    if (i >= n) { mesh(new T.BoxGeometry(3, 1.06, 1.4), gm, x, b + .26 + .53, z, ghostG, { noCast: true }); mesh(PLANE_FLAT(1.2, 1.2), new T.MeshBasicMaterial({ map: TX.plus, transparent: true, depthWrite: false }), x, b + .29, z - 1.3, ghostG, { noCast: true }); return }
    const g = new T.Group(); g.position.set(x, b + .26, z); myPlot.g.add(g);
    deskMesh(g, y, i, wood, chair);
    const [wx, wz] = toW(myPlot, x, z); const [ax, az] = toW(myPlot, x - 1.5, z - 1.9), [bx, bz] = toW(myPlot, x + 1.5, z + .7);
    const s = { g, x, z, wx, wz, fl: sl.fl, wy: b, col: { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), y0: b, top: b + 1.36 } }; deskSlots[i] = s; deskCols.push(s.col)
  });
  syncDesks();
}
// the elevator: same spot on every floor, the door faces into the room
let elevD = [];
function updDoors(dt) { elevD = elevD.filter(e => e.g.parent); elevD.forEach(e => { if (e.f !== curFloor) return; const [x, z] = toW(myPlot, ELEV.x, ELEV.z), o = Math.hypot(P.x - x, P.z - z) < 3.4 || runners.some(r => Math.hypot(r.av.g.position.x - x, r.av.g.position.z - z) < 2.6) ? 1 : 0; if (o && e.k < .02 && !e.o) SFX.whoosh(); e.o = o; e.k += (o - e.k) * (1 - Math.exp(-dt * 7)); const w = 1.3 - e.k * .9, c = 1.32 - w / 2; e.a.scale.z = e.b.scale.z = w / 1.3; e.a.position.z = ELEV.z - c; e.b.position.z = ELEV.z + c }) }
function buildElevator(par, by, f) {
  const g = new T.Group(); par.add(g); const y = OSTY[ostage(st.ipo)], gy = y.gold || y.goldDesk || y.trimGold;
  const frame = mat(gy ? 0xFFC928 : 0x9AA4B0, { metalness: .85, roughness: .25 }), door = mat(0xDDE3EA, { metalness: .75, roughness: .28 }), dark = mat(0x1C2230, { roughness: .6 });
  part(.3, 3.5, 3.6, frame, ELEV.x + .2, by, ELEV.z, g, { r: .06 });
  part(.06, 2.9, 2.6, mat(0xF6E7C8, { emissive: 0xFFE2A8, emissiveIntensity: .55 }), ELEV.x + .03, by, ELEV.z, g, { sharp: true }); elevD.push({ g, f, k: 0, a: part(.1, 2.9, 1.3, door, ELEV.x - .04, by, ELEV.z - .67, g, { r: .02 }), b: part(.1, 2.9, 1.3, door, ELEV.x - .04, by, ELEV.z + .67, g, { r: .02 }) });
  const t = signTex(f ? String(f + 1) : 'L', '#1C1C24', '#FFB000', 256, 128, '900 88px Overpass, Arial, sans-serif'), disp = mesh(new T.PlaneGeometry(.9, .45), new T.MeshBasicMaterial({ map: t, toneMapped: false }), ELEV.x + .03, by + 3.1, ELEV.z, g, { noCast: true }); disp.rotation.y = -Math.PI / 2;
  part(.1, .55, .28, frame, ELEV.x + .02, by + 1.15, ELEV.z - 2.05, g, { r: .03 }); mesh(new T.SphereGeometry(.07, 10, 8), mat(0x7EE33E, { emissive: 0x7EE33E, emissiveIntensity: 1.6 }), ELEV.x - .06, by + 1.5, ELEV.z - 2.05, g, { noCast: true });
  const ring = mesh(new T.RingGeometry(.95, 1.2, 36), new T.MeshBasicMaterial({ color: 0x7EE33E, transparent: true, opacity: .55, depthWrite: false, toneMapped: false }), 8.2, by + .04, ELEV.z, g, { noCast: true }); ring.rotation.x = -Math.PI / 2;
  const tg = tagSprite('Elevator', '#0EA5E0', 2.2); tg.position.set(ELEV.x - .3, by + 4.4, ELEV.z); g.add(tg);
}
// the floor you ride to: low walls and glass, no ceiling, so the camera looks in from above (like a doll house)
function buildRoom(f) {
  if (roomG) { bldG.remove(roomG); sweep(roomG); roomG = null }
  if (!f) return;
  const y = OSTY[ostage(st.ipo)], sp = BSPEC[Math.min(st.ipo, 10)], fy = floorY(f - 1), IB = new Batch(), gold = mat(0xFFC928, { metalness: .85, roughness: .25 }), gy = y.gold || y.trimGold;
  roomG = new T.Group(); bldG.add(roomG);
  const fl = mesh(new T.PlaneGeometry(20.6, 20.6), floorMat(y), 0, fy + .02, -21, roomG, { noCast: true }); fl.rotation.x = -Math.PI / 2;
  let wm; if (sp.wall === 'brick') { const t = ownT(TX.brick.clone()); t.needsUpdate = true; t.repeat.set(4.5, .45); wm = new T.MeshStandardMaterial({ map: t, color: sp.tint || 0xffffff, roughness: .8 }) } else if (sp.wall === 'marble') wm = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 }); else if (sp.wall === 'stone') wm = mat(sp.col, { roughness: .7 }); else wm = mat(sp.gold ? 0x1C1C24 : 0x34405A, { roughness: .45, metalness: .3 });
  const sill = 1.1, top = 3.4, rail = gy ? gold : mat(sp.trim, { metalness: .6, roughness: .3 });
  // walls fill the gap between the facade (22.6 wide) and the room (20.6 wide)
  IB.box(22.6, sill, 1, wm, 0, fy, -31.8, { sharp: true }); IB.box(22.6, sill, 1, wm, 0, fy, -10.2, { sharp: true }); IB.box(1, sill, 20.6, wm, -10.8, fy, -21, { sharp: true }); IB.box(1, sill, 20.6, wm, 10.8, fy, -21, { sharp: true });
  IB.box(22.8, .14, 1.1, rail, 0, fy + sill, -31.8, { sharp: true }); IB.box(22.8, .14, 1.1, rail, 0, fy + sill, -10.2, { sharp: true }); IB.box(1.1, .14, 20.6, rail, -10.8, fy + sill, -21, { sharp: true }); IB.box(1.1, .14, 20.6, rail, 10.8, fy + sill, -21, { sharp: true });
  IB.box(22.6, .2, .3, rail, 0, fy + top, -31.8, { sharp: true }); IB.box(22.6, .2, .3, rail, 0, fy + top, -10.2, { sharp: true }); IB.box(.3, .2, 22.6, rail, -10.8, fy + top, -21, { sharp: true }); IB.box(.3, .2, 22.6, rail, 10.8, fy + top, -21, { sharp: true });
  for (let k = -2; k <= 2; k++) { const o = k * 5.4; IB.box(.2, top - sill, .2, rail, o, fy + sill, -31.8, { sharp: true }); IB.box(.2, top - sill, .2, rail, o, fy + sill, -10.2, { sharp: true }); IB.box(.2, top - sill, .2, rail, -10.8, fy + sill, -21 + o, { sharp: true }); IB.box(.2, top - sill, .2, rail, 10.8, fy + sill, -21 + o, { sharp: true }) }
  const gl = new T.MeshStandardMaterial({ color: sp.gold ? 0xFFE6A0 : 0xBFE6FF, transparent: true, opacity: .1, roughness: .4, metalness: 0, depthWrite: false });
  [[22.4, .06, 0, -31.8], [22.4, .06, 0, -10.2], [.06, 22.4, -10.8, -21], [.06, 22.4, 10.8, -21]].forEach(([w, d, x, z]) => { const m = mesh(new T.BoxGeometry(w, top - sill, d), gl, x, fy + (sill + top) / 2, z, roomG, { noCast: true }); m.renderOrder = 3 });
  if (y.strip) { const sm = mat(y.strip, { emissive: y.strip, emissiveIntensity: 1.6 }); IB.box(20.6, .12, .12, sm, 0, fy + sill + .14, -31.2, { sharp: true }); IB.box(.12, .12, 20.6, sm, -10.25, fy + sill + .14, -21, { sharp: true }); IB.box(.12, .12, 20.6, sm, 10.25, fy + sill + .14, -21, { sharp: true }) }
  // a big floor number on the floor, so you always know where you are
  const ft = signTex(floorName(f).toUpperCase(), sp.sign, sp.gold ? '#FFD24A' : '#fff', 512, 128), fs = mesh(PLANE_FLAT(6.4, 1.6), new T.MeshStandardMaterial({ map: ft, roughness: .6 }), -1.5, fy + .04, -13.2, roomG, { noCast: true });
  // corners: plants, a sofa, a water cooler
  const pot = gy ? gold : mat(0xE7EEF5);
  [[-9.3, -30.3], [9.3, -30.3], [-9.3, -11.8]].forEach(([x, z]) => { IB.box(1.1, .85, 1.1, pot, x, fy, z); leaves(IB, y.jungle ? 1.15 : .85, x, fy + (y.jungle ? 2.1 : 1.8), z) });
  const so = mat(y.lounge ? (y.gold ? 0x7A1030 : 0x3B5BA5) : 0x5E6370, { roughness: .7 }); IB.box(1.1, .55, 3.2, so, -9.3, fy, -15.4); IB.box(.35, .95, 3.2, so, -9.85, fy, -15.4); IB.box(1.2, .45, 1.2, gy ? gold : mat(0x2B2F3A), -7.6, fy, -15.4);
  IB.add(geoCyl(.32, .32, 1.1, 14), mat(0xF4F6F8, { roughness: .4 }), 4.2, fy + .55, -11.6); IB.add(geoCyl(.28, .28, .55, 14), mat(0x7FD3FF, { transparent: true, opacity: .7, roughness: .1 }), 4.2, fy + 1.38, -11.6);
  IB.done(roomG);
  buildElevator(roomG, fy, f);
}
function setFloor(f, o) {
  o = o || {}; f = clamp(f | 0, 0, floorsFor(st.ipo)); curFloor = f; st.floor = f;
  flG.forEach((g, i) => { g.visible = !(f && i >= f - 1) }); if (roofG) roofG.visible = !f;
  buildRoom(f);
  if (flCol) { flCol.top = f ? floorY(f - 1) : -1; flCol.y0 = f ? floorY(f - 1) - .6 : 0 }
  if (officeLight) officeLight.position.set(0, f ? floorY(f - 1) + 4 : 7.2, f ? -21 : -19);
  if (o.desks !== false) buildDesks();
  if (o.move !== false) { const [x, z] = toW(myPlot, 7.6, ELEV.z), [ax, az] = toW(myPlot, 5, ELEV.z); P.x = x; P.z = z; P.y = f ? floorY(f - 1) + .02 : .3; P.vx = P.vz = P.vy = 0; P.ground = true; P.face = Math.atan2(ax - x, az - z); yaw = P.face + Math.PI; if (!f) { const [cx, cz] = toW(myPlot, 2.2, ELEV.z + 8); yaw = Math.atan2(cx - x, cz - z); if (camFree(yaw, pitch) < .5) yaw = freeYaw() } camD = dist }
  const sg = $('#sign'); if (sg) sg.textContent = SIGNS[Math.min(st.ipo, 10)] + (f ? ' · ' + floorName(f) : '');
}
function rideElevator(f) {
  if (cine || f === curFloor) return; closePanel(); SFX.ding(); fadeFlash(); setFloor(f);
  const d = floorDesks(f); toast(floorName(f) + ': ' + (d.own ? d.used + ' of ' + d.own + ' desks taken' : 'no desks bought here yet'), 'g');
}
function removeDeskVis(v) { myPlot.g.remove(v.plate); v.plate.geometry.dispose(); v.plate.material.map.dispose(); v.plate.material.dispose(); myPlot.g.remove(v.av.g); dropAvatar(v.av); myPlot.g.remove(v.sh); v.sh.geometry.dispose(); v.sh.material.dispose(); S.remove(v.tag); if (v.aura) { myPlot.g.remove(v.aura); v.aura.geometry.dispose(); v.aura.material.dispose() } if (v.mark) S.remove(v.mark); v.tag.material.map.dispose(); v.tag.material.dispose() }
function syncDesks() {
  if (!ok3d) return;
  deskSlots.forEach((s, i) => {
    const k = st.desks[i] || null, v = deskVis[i]; if (v && v.k === k) return; if (v) { removeDeskVis(v); deskVis[i] = null } if (!k) return;
    const { u, s: stars } = parseK(k); const av = workerAvatar(k, 1); av.g.position.set(s.x, s.wy + .26, s.z - 1.0); myPlot.g.add(av.g); av.g.scale.setScalar(.01); av.A.sit = newSit();
    const sh = blobShadow(1); sh.position.set(s.x, s.wy + .29, s.z - 1.2); myPlot.g.add(sh);
    const tag = tagSprite(u.name + (stars ? ' ' + '★'.repeat(stars) : ''), TIERS[u.t].c, 2.6); tag.position.set(s.wx, s.wy + 3.5, s.wz + (myPlot.rot ? 1 : -1)); S.add(tag);
    let aura = null; if (u.t >= 5) { aura = mesh(new T.RingGeometry(1, 1.45, 32), new T.MeshBasicMaterial({ color: new T.Color(TIERS[u.t].c), transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false, toneMapped: false }), s.x, s.wy + .3, s.z - 1.2, myPlot.g, { noCast: true }); aura.rotation.x = -Math.PI / 2 }
    const pt = signTex(u.name.toUpperCase(), '#' + new T.Color(TIERS[u.t].c).multiplyScalar(.72).getHexString(), '#fff', 512, 96, '900 46px Overpass, Arial, sans-serif'), plate = mesh(new T.PlaneGeometry(2.1, .394), new T.MeshStandardMaterial({ map: pt, roughness: .5, transparent: true }), s.x, s.wy + .26 + .66, s.z + .735, myPlot.g, { noCast: true });
    deskVis[i] = { k, av, sh, tag, aura, plate, pop: 0, hold: false, mark: null, mk: 0 };
  });
  updNewsMarks();
}
function updNewsMarks() {
  deskVis.forEach((v, i) => {
    if (!v) return; const u = parseK(v.k).u, m = secMult(u.sec), want = m > 1 ? 1 : m < 1 ? -1 : 0;
    if (v.mk === want) return; if (v.mark) { S.remove(v.mark); v.mark = null } v.mk = want; if (!want) return;
    const s = sprite(want > 0 ? TX.up : TX.down, .8, .8, { depthTest: false }); s.renderOrder = 5; s.position.set(deskSlots[i].wx, deskSlots[i].wy + 4.2, deskSlots[i].wz + (myPlot.rot ? 1.2 : -1.2)); S.add(s); v.mark = s;
  });
}
function holdDesk(k) { for (let i = 0; i < deskVis.length; i++) { const v = deskVis[i]; if (v && v.k === k && v.pop === 0 && !v.hold) { v.hold = true; return i } } return -1 }
function releaseDesk(i) { const v = i >= 0 && deskVis[i]; if (v) v.hold = false }
function updSticker() { if (!brief) return; const a = CLV.findIndex(c => c[0] === st.armed); sticker.visible = a >= 0; if (a >= 0) sticker.material.map = TX.clov[a]; const c = a >= 0 ? CLV[a][2] : st.luckyArmed ? '#3FB523' : null; bodyMat.emissive.set(c || '#000'); bodyMat.emissiveIntensity = c ? (a >= 0 ? .45 : .2) : 0 }
// bonus item: a small package falls down and opens
function buildTruck() {
  const g = new T.Group(), wh = mat(0xF4F6F8, { roughness: .5 });
  part(2.2, 2.4, 4.2, wh, 0, .55, -.6, g, { r: .12 }); part(2.1, 1.5, 1.6, mat(0xE8432F, { roughness: .4 }), 0, .55, 2.3, g, { r: .2 }); part(1.9, .7, .05, mat(0x1E3550, { roughness: .1, metalness: .5 }), 0, 1.3, 3.12, g, { r: .03 });
  [-1.11, 1.11].forEach(x => { const sg = new T.Mesh(new T.PlaneGeometry(3.6, 1), new T.MeshStandardMaterial({ map: signTex('MOVING DAY', '#0E6B3A', '#fff'), roughness: .5 })); sg.position.set(x, 1.9, -.6); sg.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(sg) });
  [[-1, 2.2], [1, 2.2], [-1, -1.6], [1, -1.6]].forEach(([x, z]) => { const w = mesh(geoCyl(.42, .42, .3, 16), mat(0x1C1C1C, { roughness: .8 }), x, .42, z, g); w.rotation.z = Math.PI / 2; w.userData.wheel = true });
  const sh = blobShadow(2.6); sh.scale.set(1, 2, 1); sh.position.y = .03; g.add(sh); S.add(g); return g
}
// scaffolding around your building while it grows
const hugoOutfit = d => [{ shirt: '#7A8794', fit: 'hoodie', hat: 'flatcap', pants: '#3A4A66' }, { shirt: '#3D7BD9', fit: 'suit', tie: '#FFB000', pants: '#46536E' }, { shirt: '#22283A', fit: 'suit', tie: '#C0262E', hat: 'tophat', pants: '#363E58' }][d];
function makeHugo() { const o = Object.assign({ look: 'hamster' }, hugoOutfit(district(st.ipo))); const av = makeAvatar(o); av.g.scale.setScalar(.92); return av }
function rebuildHugo() { if (!hugoAv) return; const p = hugoAv.g.position.clone(), r = hugoAv.g.rotation.y; S.remove(hugoAv.g); dropAvatar(hugoAv); hugoAv = makeHugo(); hugoAv.g.position.copy(p); hugoAv.g.rotation.y = r; S.add(hugoAv.g); dust(p.x, .3, p.z, 6) }
function hideInspector() { if (inspectorAv) inspectorAv.g.visible = false; for (let i = INTER.length - 1; i >= 0; i--) if (INTER[i].tax) INTER.splice(i, 1) }

function deskPop(i, col, txt, j) { const s = deskSlots[i]; if (s && s.fl === curFloor) popAt(s.wx, s.wy + 4.6, s.wz, col, txt, 2.4 + (j || 0) * .9) }
function buildDealTable() {
  const wood = mat(0x8F5E3C, { roughness: .5 }), g = myPlot.g, Z = TABLE_Z;
  mesh(geoCyl(.16, .16, 1, 10), wood, 0, .76, Z, g); mesh(geoCyl(1, 1, .14, 28), wood, 0, 1.32, Z, g); mesh(geoCyl(.9, .6, .3, 20), mat(0x6E4A2E), 0, .4, Z, g);
  const [ax, az] = toW(myPlot, -1, Z - 1), [bx, bz] = toW(myPlot, 1, Z + 1); collide(ax, bx, az, bz, 0, 1.39);
  brief = new T.Group(); brief.position.set(0, 1.39, Z); g.add(brief);
  bodyMat = new T.MeshStandardMaterial({ color: CASES[caseIdx()].col, metalness: CASES[caseIdx()].met, roughness: .35 });
  part(1.2, .3, .8, bodyMat, 0, 0, 0, brief, { r: .08 }); part(1.05, .03, .66, mat(0x6FCB5A), 0, .28, 0, brief, { sharp: true });
  [-.3, .3].forEach(x => part(.14, .1, .04, mat(0xFFC928, { metalness: .9, roughness: .25 }), x, .12, .41, brief, { r: .02 }));
  part(.36, .07, .07, mat(0x4A2C18), 0, .2, .46, brief, { r: .03 });
  lid = new T.Group(); lid.position.set(0, .3, -.4); brief.add(lid); part(1.2, .1, .8, bodyMat, 0, 0, .4, lid, { r: .05 });
  sticker = new T.Mesh(new T.PlaneGeometry(.2, .2), new T.MeshBasicMaterial({ map: TX.clov[0], transparent: true, toneMapped: false })); sticker.position.set(0, .14, .425); sticker.visible = false; brief.add(sticker);
  vaultG = new T.Group(); vaultG.position.set(0, 1.39, Z); vaultG.visible = false; g.add(vaultG); const steel = mat(0x8C96A3, { metalness: .9, roughness: .3 });
  part(1.2, .95, .9, steel, 0, 0, 0, vaultG, { r: .06 }); vaultDoor = new T.Group(); vaultDoor.position.set(-.36, .47, .46); vaultG.add(vaultDoor);
  const dr = mesh(geoCyl(.36, .36, .08, 28), mat(0xB8C4D2, { metalness: .95, roughness: .2 }), .36, 0, .04, vaultDoor); dr.rotation.x = Math.PI / 2; part(.5, .05, .05, mat(0xFFC928, { metalness: .9, roughness: .25 }), .36, -.025, .1, vaultDoor, { sharp: true }); part(.05, .5, .05, mat(0xFFC928, { metalness: .9, roughness: .25 }), .36, -.25, .1, vaultDoor, { sharp: true });
}
function buildDecor() {
  if (!myPlot) return; if (decorG) myPlot.g.remove(decorG); decorG = new T.Group(); myPlot.g.add(decorG);
  if (st.decor.aquarium) { part(3, 1.8, 1.1, new T.MeshStandardMaterial({ color: 0x7FD4F5, transparent: true, opacity: .6, roughness: .05 }), -7.5, 1.3, -30.4, decorG); part(3.1, 1.04, 1.2, mat(0x2B2F3A), -7.5, .26, -30.4, decorG); for (let i = 0; i < 3; i++) part(.34, .2, .12, mat([0xFF9F1A, 0xFF4F8B, 0xFFD24A][i], { emissive: [0xFF9F1A, 0xFF4F8B, 0xFFD24A][i], emissiveIntensity: .4 }), -8.2 + i * .7, 1.9 + i * .25, -30.4, decorG) }
  if (st.decor.cooler) { part(.8, 1.5, .8, mat(0xFFC928, { metalness: .9, roughness: .25 }), 7.5, .26, -30.4, decorG); mesh(geoCyl(.34, .34, .8, 14), new T.MeshStandardMaterial({ color: 0x9EE3FF, transparent: true, opacity: .7 }), 7.5, 2.2, -30.4, decorG) }
  if (st.decor.bull) { const gm = mat(0xFFC928, { metalness: .9, roughness: .25 }); part(2.2, 1.1, 1.1, gm, 6.5, 1.1, -13.2, decorG); part(.7, .7, .7, gm, 7.8, 1.6, -13.2, decorG); part(2.2, .3, .3, gm, 6.5, .26, -13.2, decorG) }
}
// bonus item: a package with a loot beam lands next to the briefcase, then opens
function dropPackage(item) {
  if (!ok3d || !myPlot) return; const [ox, oz] = toW(myPlot, 0, -20); if (Math.hypot(P.x - ox, P.z - oz) > 36) return;
  const R = itemRar(item), col = new T.Color(RARC[R]), x = rnd(1.6, 2.4), g = new T.Group(); g.position.set(x, 6, TABLE_Z + .4); myPlot.g.add(g);
  const br = mat(0xC98A4B, { roughness: .7 }), rib = mat(RARC[R] === '#FFFFFF' ? 0xFF4F8B : col.getHex(), { roughness: .4, emissive: col.getHex(), emissiveIntensity: .3 });
  part(.6, .44, .6, br, 0, 0, 0, g, { r: .05 }); part(.62, .45, .12, rib, 0, 0, 0, g, { sharp: true }); const lidG = new T.Group(); lidG.position.set(0, .44, -.31); g.add(lidG); part(.66, .12, .66, br, 0, 0, .31, lidG, { r: .03 }); part(.14, .14, .68, rib, 0, .02, .31, lidG, { sharp: true });
  const bm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), beam = new T.Mesh(new T.CylinderGeometry(.35, .5, 9, 16, 1, true), bm); beam.position.set(x, 4.8, TABLE_Z + .4); myPlot.g.add(beam);
  let opened = false; SFX.drop();
  anim(tt => { const p = Math.min(1, tt / .5); g.position.y = .26 + (1 - easeOutBounce(p)) * 5.7; g.rotation.y = tt * 2; bm.opacity = Math.min(.5, tt) * (tt > 1.4 ? Math.max(0, 1 - (tt - 1.4) / .5) : 1);
    if (tt > .6) { lidG.rotation.x = -2 * easeOutBack(Math.min(1, (tt - .6) / .25)); g.position.y += Math.sin(Math.min(1, (tt - .6) / .25) * Math.PI) * .2 }
    if (tt > .75 && !opened) { opened = true; SFX.coin(); const [wx, wz] = toW(myPlot, x, TABLE_Z + .4); sparks(new T.Vector3(wx, 1, wz), col, 18); popAt(wx, 1.8, wz, RARC[R] === '#FFFFFF' ? '#7EE33E' : RARC[R], '+1 ' + ITEMS[item][0]) }
    if (tt > 1.7) { const f = Math.min(1, (tt - 1.7) / .3); g.scale.setScalar(Math.max(.01, 1 - f)); if (f >= 1) { myPlot.g.remove(g); myPlot.g.remove(beam); beam.geometry.dispose(); bm.dispose(); return false } } });
}
function scaffold(on) {
  if (scafG) { const g = scafG; scafG = null; anim(tt => { g.scale.setScalar(Math.max(.01, 1 - tt / .3)); if (tt > .3) { myPlot.g.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose() }); return false } }) }
  if (!on) return; const g = new T.Group(); myPlot.g.add(g); scafG = g; const B = new Batch(), tube = mat(0xB0B8C2, { metalness: .6, roughness: .35 }), plank = mat(0xC98A4B, { roughness: .8 }), top = SHELL_H + .6 + floorsFor(st.ipo) * FLOOR_H + 1.4;
  [-11.8, -4, 4, 11.8].forEach(x => [-9.2, -32.8].forEach(z => B.box(.14, top, .14, tube, x, 0, z, { sharp: true })));
  for (let y = 2.4; y < top; y += 3.6) { B.box(23.8, .12, .12, tube, 0, y, -9.2, { sharp: true }); B.box(23.8, .14, 1.1, plank, 0, y + .07, -8.7, { sharp: true }); [-11.8, 11.8].forEach(x => B.box(.12, .12, 23.6, tube, x, y, -21, { sharp: true })) }
  B.done(g); g.scale.setScalar(.01); anim(tt => { g.scale.setScalar(Math.max(.01, easeOutBack(Math.min(1, tt / .4)))); return tt < .4 });
}
function buildHugo() {
  hugoAv = makeHugo(); const [x, z] = toW(myPlot, 6, -4); hugoAv.g.position.set(x, .24, z); hugoAv.g.rotation.y = myPlot.rot ? Math.PI : 0; S.add(hugoAv.g);
  hugoSh = blobShadow(.8); hugoSh.position.set(x, .27, z); S.add(hugoSh);
  hugoTag = tagSprite('Hugo', '#FF4F8B', 1.6); hugoTag.position.set(x, 3.3, z); S.add(hugoTag);
  hugoBang = tagSprite('!', '#FFB800', 1); hugoBang.position.set(x, 3.9, z); S.add(hugoBang);
  collide(x - .5, x + .5, z - .5, z + .5, 0, 2.7);
  INTER.push({ x, z, r: 2.6, label: 'Talk to Hugo', act: () => { playAct(hugoAv, pick(['wave', 'yes', 'thumbs'])); if (st.tut < TDONE) { drawTut() } else hugoPop(pick(['Rare workers find clovers more often.', 'News changes who earns more. Hit PLACE BEST!', 'Your workers stay after an IPO.', 'Ring the IPO bell at the Exchange!', 'Merge 3 of a kind: ★ = ×4 income.', '5 workers of one sector: +20%!', 'Golden Bull + Bear Boss: +50%!', 'The subway takes you to Wall Street in seconds.', 'More floors = more desks. Take the elevator!']), 5) } });
}
function showInspector() {
  if (!myPlot) return; if (!inspectorAv) { inspectorAv = makeAvatar({ shirt: '#4A4F5C', look: 'tophat', fit: 'suit', hair: 'short', hairc: HAIRC[7], skin: '#F5CBA7', tie: '#C0262E', pants: '#2B2F3A' }); S.add(inspectorAv.g) }
  const [x, z] = toW(myPlot, -4, -6.5); inspectorAv.g.position.set(x, .24, z); inspectorAv.g.rotation.y = myPlot.rot ? Math.PI : 0; inspectorAv.g.visible = true; inspectorAv.mood = 'wow'; inspectorAv.moodT = 10;
  INTER.push({ x, z, r: 2.6, label: 'Send the inspector away', act: shooTax, tax: true }); popAt(x, 3.6, z, '#FF4F8B', 'Tax inspector!')
}
// subway entrance: green railings, globe lamps, stairs going down
/* ---------- streets and city blocks ---------- */
// south half (z > 0) is mirrored to the north: ring road 24..36, block row 1 38.5..58.5, cross street 61..73,
// block row 2 75.5..82.5, plot street 85..96, sidewalk 96..98, plots from 98. Promenade x -6..6, side avenues x 66..78.
const ROW1 = [38.5, 58.5], ROW2 = [75.5, 82.5];
function buildStreets(B) {
  const yel = mat(0xF5C518, { roughness: .7 }), side = new T.MeshStandardMaterial({ map: (() => { const t = TX.walk.clone(); t.needsUpdate = true; t.repeat.set(1, 1); return t })(), roughness: .85 }), sw = mat(0xCFC9BF, { roughness: .85 });
  [1, -1].forEach(sg => {
    const Z = (a, b) => sg > 0 ? [a, b] : [-b, -a];
    // sidewalks around the blocks (with the promenade gap) and along the plot street
    [[8.5, 63.5], [-63.5, -8.5]].forEach(([x0, x1]) => { const [a, b] = Z(36, 61); slab(B, x0 - 2.5, x1 + 2.5, a, b, .2, sw); const [c, d] = Z(73, 85); slab(B, x0 - 2.5, x1 + 2.5, c, d, .2, sw) });
    { const [a, b] = Z(96, 98); slab(B, -78, 78, a, b, .2, sw) }
    // promenade: a wide pedestrian street from the plaza to the plot street
    { const [a, b] = Z(36, 61); slab(B, -6, 6, a, b, .2, side); const [c, d] = Z(73, 85); slab(B, -6, 6, c, d, .2, side) }
    [42, 50, 56].forEach(z => [-4.6, 4.6].forEach(x => tree(B, x, sg * z, true))); [78, 82].forEach(z => [-4.6, 4.6].forEach(x => tree(B, x, sg * z, true)));
    [46, 53, 80].forEach(z => [-5.2, 5.2].forEach(x => lamp(B, x, sg * z, 5)));
    // zebra crossings on the promenade and in front of every plot
    zebra(B, 0, sg * 30.2, true, 11.4); zebra(B, 0, sg * 67, true, 11.4); zebra(B, 0, sg * 90.5, true, 10.6); PLOT_X.forEach(x => zebra(B, x, sg * 90.5, true, 10.6));
    zebra(B, 20, sg * 30.2, true, 11.4); zebra(B, -20, sg * 30.2, true, 11.4);
    // lane dashes
    for (let x = -60; x <= 60; x += 6) { if (Math.abs(x) < 8 || [20, -20].some(c => Math.abs(c - x) < 4)) continue; B.box(3, .04, .3, yel, x, .01, sg * 30.2, { sharp: true }) }
    for (let x = -60; x <= 60; x += 6) { if (Math.abs(x) < 8) continue; B.box(3, .04, .3, yel, x, .01, sg * 67, { sharp: true }) }
    for (let x = -72; x <= 72; x += 6) { if (Math.abs(x) < 8 || PLOT_X.some(c => Math.abs(c - x) < 4.6)) continue; B.box(3, .04, .3, yel, x, .01, sg * 90.5, { sharp: true }) }
    PLOT_X.concat([-66, 66]).forEach(x => lamp(B, x + (x > 0 ? 7 : -7) * (Math.abs(x) === 66 ? 0 : 1), sg * 97, 5));
  });
  for (let z = -90; z <= 90; z += 6) [72, -72].forEach(x => B.box(.3, .04, 3, yel, x, .01, z, { sharp: true }));
  [-38, 38].forEach(x => { for (let z = -18; z <= 18; z += 6) B.box(.3, .04, 3, yel, x, .01, z, { sharp: true }) }); zebra(B, 38, 0, false, 11.4); zebra(B, -38, 0, false, 11.4);
  // sidewalks east and west of the ring road
  slab(B, 44, 66, -36, 36, .2, sw); slab(B, -66, -44, -36, 36, .2, sw);
}
const k0 = (a, b) => (a * 3 + b * 2) % 5;
// box whose window picture repeats by size: one window about 2.8 wide, one floor about 3.5 high
function tower(B, f, w, h, d, x, y, z, ry) {
  const [cols, rows] = f.grid, g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, k = f.glass ? 2.1 : 2.8, U = v => Math.max(1, Math.round(v / k)) / cols, V = Math.max(1, Math.round(h / 3.5)) / rows, sh = ((x * 7 + z * 3) % cols | 0) / cols;
  for (let i = 0; i < uv.count; i++) { const fc = i >> 2, s = fc < 2 ? U(d) : fc < 4 ? 0 : U(w); uv.setXY(i, uv.getX(i) * s + sh, uv.getY(i) * (fc > 1 && fc < 4 ? 0 : V)) } B.add(g, f[0], x, y + h / 2, z, ry);
}
function roofTop(B, x, y, z, w, d, k) {
  const gy = mat(0x7C8594, { roughness: .8 }), wd = mat(0x9A6644, { roughness: .85 }); B.box(w + .1, .7, .4, mat(0xB9AD9A, { roughness: .8 }), x, y, z - d / 2, { sharp: true }); B.box(w + .1, .7, .4, mat(0xB9AD9A, { roughness: .8 }), x, y, z + d / 2, { sharp: true });
  if (k % 3 === 0) { const a = x + w * .18, b = z + d * .1; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q]) => B.box(.18, 2.4, .18, mat(0x3B3F49), a + p * .9, y, b + q * .9, { sharp: true })); B.add(geoCyl(1.35, 1.4, 2.4, 14), wd, a, y + 3.5, b); [2.7, 3.5, 4.3].forEach(h => B.add(geoCyl(1.42, 1.42, .1, 14), mat(0x4A3324), a, y + h, b)); B.add(new T.ConeGeometry(1.6, 1, 14), mat(0x5B4030), a, y + 5.2, b) }
  if (k % 3 !== 1) { B.box(2.2, 1.3, 1.8, gy, x - w * .24, y, z - d * .18); B.add(geoCyl(.55, .55, .12, 14), mat(0x4B5261), x - w * .24, y + 1.36, z - d * .18) } if (k % 3 === 1) { B.box(3, 2.4, 3, gy, x + w * .1, y, z); B.add(geoCyl(.05, .05, 4.5, 6), mat(0x4B5261), x + w * .1, y + 4.4, z) }
}
function block(B, F, x0, x1, z0, z1, hMin, hMax, shops, seed) {
  // a row of buildings with shop fronts facing the street at z0 (or z1 when facing north)
  const w = x1 - x0, n = Math.max(1, Math.round(w / 12)), bw = w / n, d = z1 - z0, front = shops > 0 ? z0 : z1, dir = shops > 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const cx = x0 + bw * (i + .5), h = hMin + ((seed * 7 + i * 13) % (hMax - hMin + 1)), f = F[(seed + i) % F.length];
    const base = shops ? 5.7 : 0, band = mat([0xD9CBB2, 0xB9A58C, 0xCBD2DA, 0xE3D3B8, 0xA98B74][k0(seed, i)], { roughness: .75 }), zm = (z0 + z1) / 2;
    tower(B, f, bw - .4, h - base, d, cx, .2 + base, zm); if (base) { B.box(bw - .3, base, d + .06, band, cx, .2, zm, { sharp: true }); B.box(bw, .4, d + .5, mat(0xE9DFCC, { roughness: .7 }), cx, .2 + base, zm, { sharp: true }) }
    B.box(bw, .45, d + .5, mat(0xD8CCB6, { roughness: .75 }), cx, .2 + h, zm, { sharp: true }); B.box(bw - .5, .3, d - .2, mat(0x6B7280, { roughness: .9 }), cx, .65 + h, zm, { sharp: true }); roofTop(B, cx, .65 + h, zm, bw - .5, d, seed + i * 2); collide(cx - bw / 2, cx + bw / 2, z0, z1, 0, h + .7, true);
    if (shops) { const k = (seed + i) % SHOPS.length, c = SHOPC[k % SHOPC.length]; shopFront(B, k, cx, front, dir, bw, mat(c, { roughness: .7 }));
      const sgn = mesh(new T.PlaneGeometry(Math.min(6, bw - 3), 1.1), signMat(signTex(SHOPS[k], '#0E6B3A', '#fff')), cx, 5.2, front + dir * .08, S, { noCast: true }); if (dir < 0) sgn.rotation.y = Math.PI; LAMPS.push({ x: cx, z: front + dir * 2.5, y: 4, shop: true }) }
  }
}
const SHOPS = ['DELI', 'BAGELS', 'LAUNDRY', 'BOOKS', 'SNEAKERS', 'COFFEE', 'DINER', 'ARCADE', 'PIZZA SLICE', 'FLOWERS', 'TOYS', 'NOODLES'], SHOPC = [0x2BA84A, 0x2B7BE0, 0xE8432F, 0xFFB800, 0xA24CFF];
let shopWinMat = null;
// one picture with all twelve shop windows (4 x 3), used as colour and as light at night
function shopAtlas() {
  const c = document.createElement('canvas'), W = 512, H = 256; c.width = W * 4; c.height = H * 3; const g = c.getContext('2d');
  const G = [ // wall, shelf, product colours, product shape
    ['#FFE9C7', '#B98350', ['#E8432F', '#FFB800', '#2BA84A'], 'jar'], ['#FFF1D6', '#A9713E', ['#D99A4E', '#C27F35', '#E8B66B'], 'ring'], ['#DDF3FF', '#8FB6CC', ['#FFFFFF', '#2B7BE0', '#FF8FB4'], 'drum'], ['#F2E3CF', '#7A4B2A', ['#C0392B', '#1F6FB5', '#2E8B57', '#E1B12C'], 'book'],
    ['#EEF1F6', '#9AA5B8', ['#FF4F8B', '#0EA5E0', '#FFFFFF', '#FFB800'], 'shoe'], ['#EAD7C0', '#6B432A', ['#FFFFFF', '#C0392B', '#2F6F4F'], 'cup'], ['#FFE3E3', '#B4B9C4', ['#E8432F', '#FFFFFF', '#FFD24A'], 'cup'], ['#2A2350', '#4B3F8F', ['#22D3FF', '#FF4F8B', '#7EE33E'], 'arc'],
    ['#FFE6CC', '#B4532A', ['#FFC34D', '#E8432F'], 'pizza'], ['#EAF8E6', '#6D9B5A', ['#FF4F8B', '#FFD24A', '#A24CFF', '#FF7A3D'], 'flower'], ['#FFF0F7', '#6CB7E8', ['#FFB800', '#E8432F', '#2B7BE0', '#45C25B'], 'toy'], ['#FFE9D2', '#8C2F1F', ['#FFFFFF', '#E8432F', '#2B7BE0'], 'bowl']];
  const item = (t, x, y, s, col) => { g.fillStyle = col; const cir = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill() };
    if (t === 'ring') { cir(x, y - s * .5, s * .5); g.fillStyle = '#FFF1D6'; cir(x, y - s * .5, s * .17) }
    else if (t === 'drum') { rr(g, x - s * .6, y - s * 1.3, s * 1.2, s * 1.3, 6); g.fill(); g.fillStyle = '#37556B'; cir(x, y - s * .6, s * .38); g.fillStyle = '#A9DDF5'; cir(x, y - s * .6, s * .28) }
    else if (t === 'book') { for (let i = 0; i < 3; i++) { g.fillStyle = G[3][2][(i + (x | 0)) % 4]; g.fillRect(x - s * .5 + i * s * .34, y - s * (1 + (i % 2) * .16), s * .3, s * (1 + (i % 2) * .16)) } }
    else if (t === 'shoe') { rr(g, x - s * .6, y - s * .42, s * 1.2, s * .32, 6); g.fill(); rr(g, x - s * .6, y - s * .8, s * .6, s * .6, 7); g.fill(); g.fillStyle = '#25324A'; g.fillRect(x - s * .6, y - s * .1, s * 1.2, s * .1) }
    else if (t === 'cup') { g.beginPath(); g.moveTo(x - s * .38, y - s * .9); g.lineTo(x + s * .38, y - s * .9); g.lineTo(x + s * .26, y); g.lineTo(x - s * .26, y); g.fill(); g.fillStyle = 'rgba(60,30,10,.55)'; g.fillRect(x - s * .33, y - s * .6, s * .66, s * .26) }
    else if (t === 'arc') { rr(g, x - s * .5, y - s * 1.7, s, s * 1.7, 6); g.fill(); g.fillStyle = '#0B1026'; g.fillRect(x - s * .36, y - s * 1.45, s * .72, s * .6); g.fillStyle = '#FFE066'; cir(x - s * .15, y - s * .55, s * .1); cir(x + s * .15, y - s * .55, s * .1) }
    else if (t === 'pizza') { cir(x, y - s * .5, s * .56); g.fillStyle = '#FFE08A'; cir(x, y - s * .5, s * .44); g.fillStyle = '#C8321F'; [[-.2, -.65], [.2, -.6], [0, -.3]].forEach(q => cir(x + q[0] * s, y + q[1] * s, s * .1)) }
    else if (t === 'flower') { g.fillStyle = '#3E9B45'; g.fillRect(x - 2, y - s * .8, 4, s * .6); g.fillStyle = '#B9764A'; g.fillRect(x - s * .26, y - s * .34, s * .52, s * .34); g.fillStyle = col; for (let i = 0; i < 5; i++) cir(x + Math.cos(i * 1.257) * s * .22, y - s * .95 + Math.sin(i * 1.257) * s * .22, s * .16); g.fillStyle = '#FFF3B0'; cir(x, y - s * .95, s * .12) }
    else if (t === 'toy') { cir(x, y - s * .38, s * .38); cir(x, y - s * .92, s * .28); cir(x - s * .22, y - s * 1.14, s * .12); cir(x + s * .22, y - s * 1.14, s * .12); g.fillStyle = '#1B2233'; cir(x - s * .1, y - s * .94, s * .05); cir(x + s * .1, y - s * .94, s * .05) }
    else if (t === 'bowl') { g.beginPath(); g.arc(x, y - s * .5, s * .5, 0, Math.PI); g.fill(); g.strokeStyle = '#FFD98A'; g.lineWidth = 4; for (let i = -1; i < 2; i++) { g.beginPath(); g.arc(x + i * s * .22, y - s * .52, s * .16, Math.PI, 0); g.stroke() } }
    else { rr(g, x - s * .3, y - s * .8, s * .6, s * .8, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - s * .3, y - s * .55, s * .6, s * .24); g.fillStyle = '#5B4636'; g.fillRect(x - s * .24, y - s * .94, s * .48, s * .16) } };
  G.forEach(([wall, shelf, cols, t], k) => { const X = (k % 4) * W, Y = (k >> 2) * H; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, wall); gr.addColorStop(1, shelf); g.fillStyle = wall; g.fillRect(0, 0, W, H); g.globalAlpha = .35; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    [[118, 50], [226, 62]].forEach(([y, s], r) => { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + 10, 360, 10); for (let i = 0; i < 6; i++) item(t, 38 + i * 57, y, s * (.72 + ((i * 7 + r * 3 + k) % 4) * .05), cols[(i + r + k) % cols.length]); g.fillStyle = shelf; g.fillRect(0, y, 360, 11) });
    g.fillStyle = '#24384C'; g.fillRect(360, 0, 152, H); const dg = g.createLinearGradient(380, 0, 500, H); dg.addColorStop(0, '#D7F1FF'); dg.addColorStop(1, '#8CC7E6'); g.fillStyle = dg; g.fillRect(376, 20, 120, H - 34); g.fillStyle = '#24384C'; g.fillRect(376, 168, 120, 10); g.fillStyle = '#FFD24A'; g.fillRect(480, 118, 8, 44); // door
    g.fillStyle = '#E8432F'; rr(g, 400, 62, 72, 34, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 22px Fredoka, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 436, 80);
    g.fillStyle = 'rgba(255,255,255,.2)'; [[40, 46], [104, 18], [250, 60]].forEach(([x, w]) => { g.beginPath(); g.moveTo(x + 70, 0); g.lineTo(x + 70 + w, 0); g.lineTo(x + w - 20, H); g.lineTo(x - 20, H); g.fill() });
    g.fillStyle = '#24384C'; g.fillRect(0, 0, W, 12); g.fillRect(0, H - 14, W, 14); g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillRect(176, 0, 8, H); g.restore() });
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
// window with goods and a door, a slanted striped awning and a step
function shopFront(B, k, cx, front, dir, bw, col) {
  const w = bw - 2.4, pl = new T.PlaneGeometry(w, 3.5), uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (k % 4 + uv.getX(i)) / 4, 1 - (Math.floor(k / 4) + 1 - uv.getY(i)) / 3);
  B.add(pl, shopWinMat, cx, 1.98, front + dir * .07, dir < 0 ? Math.PI : 0); B.box(w + .3, .22, .5, mat(0xB9C0CB, { roughness: .8 }), cx, .2, front + dir * .2, { sharp: true });
  const n = Math.max(5, Math.round((bw - 1.6) / 1.05) | 1), sw = (bw - 1.6) / n, wh = mat(0xFFFFFF, { roughness: .7 });
  for (let i = 0; i < n; i++) { const m = i % 2 ? wh : col, x = cx - (bw - 1.6) / 2 + sw * (i + .5), a = new T.BoxGeometry(sw, .09, 1.75); a.rotateX(dir * .36); B.add(a, m, x, 4.28, front + dir * .84); B.add(new T.BoxGeometry(sw, .34, .07), m, x, 3.82, front + dir * 1.66) }
}
function buildCity(B) {
  const F = [facade('c1', '#B8674C', 4, 4), facade('c2', '#E0CBA6', 4, 4), facade('c3', '#8296AE', 4, 4), facade('c4', '#94503E', 4, 4), facade('c5', '#EBDCC2', 4, 4), facade('g1', '#5E93B4', 6, 6, true, 'blue')];
  const shT = shopAtlas(); shopWinMat = new T.MeshStandardMaterial({ map: shT, roughness: .25, emissive: 0xFFE2B0, emissiveMap: shT, emissiveIntensity: 0 });
  [1, -1].forEach((sg, si) => {
    [[8.5, 63.5], [-63.5, -8.5]].forEach(([x0, x1], xi) => {
      // row 1: shops face the ring road side and the cross street side; row 2: shops face the plot street
      const near = sg > 0 ? [38.5, 48.5] : [-48.5, -38.5], far = sg > 0 ? [48.5, 58.5] : [-58.5, -48.5], r2 = sg > 0 ? ROW2 : [-ROW2[1], -ROW2[0]];
      block(B, F, x0, x1, near[0], near[1], 14, 30, sg, si * 4 + xi); block(B, F, x0, x1, far[0], far[1], 16, 34, -sg, si * 4 + xi + 2); block(B, F, x0, x1, r2[0], r2[1], 8, 12, -sg, si * 4 + xi + 5);
    });
  });
  // east of the plaza: Wall Street office towers; west: a small park
  for (let i = 0; i < 4; i++) { const z = -27 + i * 18, h = 40 + i * 9; tower(B, F[5], 17, h, 14, 55, .2, z); B.box(17.3, .8, 14.3, mat(0xDCE6EE, { metalness: .4, roughness: .3 }), 55, .2, z, { sharp: true }); [.33, .66, 1].forEach(q => B.box(17.3, .5, 14.3, mat(0xDCE6EE, { metalness: .4, roughness: .3 }), 55, .2 + h * q, z, { sharp: true })); roofTop(B, 55, h + .7, z, 16, 13, i); collide(46.5, 63.5, z - 7, z + 7, 0, h, true) }
  const grass = mat(0x5DBB4A, { roughness: .95 }); slab(B, -63.5, -46.5, -33.5, 33.5, .3, grass); [[-50, -26], [-58, -12], [-50, 2], [-58, 16], [-50, 28], [-55, -2]].forEach(([x, z]) => tree(B, x, z, false));
  { const pond = mesh(new T.CircleGeometry(4.5, 32), new T.MeshStandardMaterial({ color: 0x3A8FCB, roughness: .1, metalness: .2, envMap: envTex }), -55, .32, 8, S, { noCast: true }); pond.rotation.x = -Math.PI / 2 }
  // skyline behind the plots, the far ring, the Wall Street skyscraper
  for (let i = 0; i < 20; i++) { const x = -95 + i * 10, h = 24 + ((i * 13) % 40); if (x < -88) continue; [-1, 1].forEach(sg => tower(B, F[(i + (sg > 0 ? 2 : 0)) % 5], 9, h, 9, x, 0, sg * (142 + (i % 3) * 7))) }
  for (let i = 0; i < 9; i++) { const z = -100 + i * 25, h = 50 + (i * 17) % 50; tower(B, F[5], 14, h, 14, 96, 0, z) }
  const gold = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x7a5200, emissiveIntensity: .5 });
  tower(B, F[5], 18, 110, 18, 122, 0, 0); B.box(19, 3, 19, gold, 122, 110, 0, { sharp: true }); B.add(new T.ConeGeometry(5, 18, 8), gold, 122, 122, 0);
  const ws = tagSprite('Wall Street', '#FFB800', 28); ws.material.fog = false; ws.position.set(122, 140, 0); S.add(ws);
  const far = mat(0xA9C1DC, { roughness: .9 }); for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, r = 230 + (i % 3) * 25, h = 30 + ((i * 11) % 60); B.add(new T.BoxGeometry(16, h, 16), far, Math.cos(a) * r, h / 2, Math.sin(a) * r) }
  // the river in the west with a made-up steel arch bridge
  const water = mesh(new T.PlaneGeometry(40, 520), new T.MeshStandardMaterial({ color: 0x2F7FB8, roughness: .12, metalness: .2, envMap: envTex, envMapIntensity: .8 }), -112, -.35, 0, S, { noCast: true }); water.rotation.x = -Math.PI / 2; riverMat = water.material;
  B.box(3, .6, 520, mat(0x8C8578, { roughness: .9 }), -90.5, -.6, 0, { sharp: true }); B.box(3, .6, 520, mat(0x8C8578, { roughness: .9 }), -133.5, -.6, 0, { sharp: true });
  const steel = mat(0x4E7FA8, { metalness: .6, roughness: .35 }), deck = mat(0x5E6370);
  B.box(52, .8, 8, deck, -112, 3.2, 8, { sharp: true }); [-95, -129].forEach(x => { B.box(3, 18, 3, steel, x, 0, 4.6); B.box(3, 18, 3, steel, x, 0, 11.4); B.box(3, 2, 9.8, steel, x, 15, 8) });
  for (let i = 0; i <= 16; i++) { const t = i / 16, x = -129 + t * 34, y = 4 + Math.sin(t * Math.PI) * 11; [4.6, 11.4].forEach(z => { B.box(2.2, .5, .5, steel, x, y, z, { sharp: true }); B.box(.16, y - 4, .16, steel, x, 4, z, { sharp: true }) }) }
  [-95, -129].forEach(x => [4.6, 11.4].forEach(z => { B.add(new T.SphereGeometry(.5, 10, 8), lampHead(), x, 18.6, z) }));
  // limits so nobody walks into the void
  collide(-LIM.x - 1, -LIM.x, -LIM.z - 4, LIM.z + 4, 0, 40); collide(LIM.x, LIM.x + 1, -LIM.z - 4, LIM.z + 4, 0, 40); collide(-LIM.x, LIM.x, LIM.z, LIM.z + 1, 0, 40); collide(-LIM.x, LIM.x, -LIM.z - 1, -LIM.z, 0, 40);
  // behind the plots: a wall of backyards
  [1, -1].forEach(sg => B.box(160, 4, 1, mat(0x8C6A55, { roughness: .9 }), 0, 0, sg * 133.5, { sharp: true }));
  [[-20, 30.2], [16, -30.2], [38, 10], [-30, 67], [40, -67], [-60, 90.5], [30, -90.5]].forEach(([x, z]) => { mesh(geoCyl(.7, .7, .05, 18), mat(0x2B2F3A, { metalness: .5, roughness: .4 }), x, .03, z, S, { noCast: true }); steams.push({ x, z, t: Math.random() * 2, list: [] }) });
}

/* ---------- moving things ---------- */
// three car loops: around the plaza, through the cross streets, along the plot streets
const LOOPS = [{ W: 38, H: 30.2, r: 6 }, { W: 70, H: 67, r: 7 }, { W: 74, H: 90.5, r: 7 }];
function loopPos(s, L) {
  const { W, H, r } = L, w = 2 * W, h = 2 * H, sx = w - 2 * r, sz = h - 2 * r, arc = Math.PI * r / 2, len = 2 * sx + 2 * sz + 4 * arc; s = ((s % len) + len) % len;
  const segs = [['l', -sx / 2, H, 1, 0, sx], ['a', sx / 2, sz / 2, 0], ['l', W, sz / 2, 0, -1, sz], ['a', sx / 2, -sz / 2, 1], ['l', sx / 2, -H, -1, 0, sx], ['a', -sx / 2, -sz / 2, 2], ['l', -W, -sz / 2, 0, 1, sz], ['a', -sx / 2, sz / 2, 3]];
  for (const g of segs) { const l = g[0] === 'l' ? g[5] : arc; if (s <= l) { if (g[0] === 'l') return { x: g[1] + g[3] * s, z: g[2] + g[4] * s, h: Math.atan2(g[3], g[4]) }; const a0 = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][g[3]], a = a0 - s / r; return { x: g[1] + Math.cos(a) * r, z: g[2] + Math.sin(a) * r, h: Math.atan2(Math.sin(a), -Math.cos(a)) } } s -= l }
  return { x: 0, z: 0, h: 0 }
}
let headMat = null;
function buildCar(col, taxi) {
  const g = new T.Group(), B = new Batch(), c = mat(col, { metalness: .3, roughness: .35 }), gl = mat(0x1E3550, { roughness: .1, metalness: .5 }), tire = mat(0x1C1C1C, { roughness: .8 });
  B.box(1.8, .85, 3.6, c, 0, .35, 0, { r: .25 }); B.box(1.6, .66, 2, gl, 0, 1.1, -.1, { r: .2 }); B.box(1.66, .12, 2.06, c, 0, 1.72, -.1, { r: .06 });
  if (taxi) { B.box(1.82, .12, 3.62, mat(0x1A1A1A), 0, .9, 0, { sharp: true }); B.box(.6, .26, .3, mat(0xFFF6C8, { emissive: 0xFFE08A, emissiveIntensity: .6 }), 0, 1.84, -.1) }
  [[-.82, 1.15], [.82, 1.15], [-.82, -1.15], [.82, -1.15]].forEach(([x, z]) => { const w = geoCyl(.38, .38, .3, 16).clone(); w.rotateZ(Math.PI / 2); B.add(w, tire, x, .38, z) });
  [-.58, .58].forEach(x => { B.box(.32, .16, .05, mat(0xFFF6C8, { emissive: 0xFFF2B0, emissiveIntensity: 1.4 }), x, .6, 1.81, { r: .03 }); B.box(.32, .14, .05, mat(0xFF3B3B, { emissive: 0xFF2020, emissiveIntensity: 1.2 }), x, .62, -1.81, { r: .03 }) });
  B.done(g); const sh = blobShadow(2.3); sh.scale.set(1, 1.8, 1); sh.position.y = .02; g.add(sh);
  const hl = new T.Mesh(PLANE_FLAT(3.4, 8), headMat); hl.position.set(0, .06, 6); hl.renderOrder = 2; g.add(hl); S.add(g); return g
}
function buildCars() {
  headMat = new T.MeshBasicMaterial({ map: TX.cone, color: 0xFFF1C8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const cols = [[0xF7C51E, 1], [0x3D7BD9, 0], [0xF7C51E, 1], [0xE8432F, 0], [0xF7C51E, 1], [0x2BA84A, 0]];
  LOOPS.forEach((L, li) => { const len = 2 * (2 * L.W - 2 * L.r) + 2 * (2 * L.H - 2 * L.r) + 2 * Math.PI * L.r, n = li ? 4 : 4; for (let i = 0; i < n; i++) { const [c, t] = cols[(li * 2 + i) % cols.length]; cars.push({ g: buildCar(c, t), s: len * i / n + li * 7, v: 9 + li, v0: 9 + li, L }) } });
}
function buildWalkers() {
  for (let i = 0; i < 10; i++) { const av = makeAvatar(townie(i)); S.add(av.g); const sh = blobShadow(.8); S.add(sh);
    const prom = i >= 6, w = { av, sh, tx: 0, tz: 0, wait: rnd(0, 3), prom }; if (prom) { const sg = i % 2 ? 1 : -1; av.g.position.set(rnd(-4, 4), .2, sg * rnd(38, 84)); w.sg = sg } else av.g.position.set(rnd(-20, 20), .22, rnd(-15, 15)); walkers.push(w) }
}
function buildBirds() { const bm = mat(0x8A94A6), hm = mat(0x5E6A7E); for (let i = 0; i < 10; i++) { const g = new T.Group(); part(.32, .26, .5, bm, 0, 0, 0, g, { r: .1 }); const h = new T.Group(); h.position.set(0, .26, .22); g.add(h); part(.2, .2, .2, hm, 0, 0, 0, h, { r: .06 }); part(.06, .04, .1, mat(0xFFB000), 0, .08, .12, h, { r: .01 }); g.position.set(rnd(-24, 24), .22, rnd(-18, 18)); g.rotation.y = rnd(0, 6); S.add(g); birds.push({ g, h, fly: 0, v: new T.Vector3(), t: rnd(0, 3) }) } }
function buildSky() {
  const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0x8AA6C8, emissiveIntensity: .2 });
  for (let i = 0; i < 12; i++) { const g = new T.Group(); [[0, 0, 4], [4, -.6, 3], [-3.8, -.8, 3], [1.6, 1.4, 2.8]].forEach(([x, y, r]) => { const o = new T.Mesh(new T.IcosahedronGeometry(r, 1), cm); o.position.set(x, y, 0); g.add(o) }); const a = i / 12 * Math.PI * 2; g.position.set(Math.cos(a) * 170, 60 + (i % 3) * 10, Math.sin(a) * 170); S.add(g); clouds.push(g) }
  for (let i = 0; i < 14; i++) { const s = sprite(TX.bubble, 1, 1); const r = .5 + Math.random() * .9; s.scale.set(r, r, 1); s.position.set(rnd(-28, 28), rnd(1, 12), rnd(-20, 20)); s.userData.v = rnd(.4, 1); S.add(s); bubbles.push(s) }
}
/* ---------- night: light pools under lamps, halos, a few real lights near you, stars and the moon ---------- */
let poolMat = null, haloMat = null, starMat = null, spillMat = null, moon = null; const dynL = [];
function initNightMats() {
  const add = (c, o) => new T.MeshBasicMaterial(Object.assign({ map: TX.glow, color: c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }, o || {}));
  poolMat = add(0xFFB45A); spillMat = add(0xFFC98A, { map: TX.spill });
}
function buildNightLights() {
  const n = LAMPS.length, M = new T.Matrix4(), pools = new T.InstancedMesh(PLANE_FLAT(9, 9), poolMat, n);
  LAMPS.forEach((l, i) => { const k = l.shop ? .75 : 1; M.makeScale(k, 1, k); M.setPosition(l.x, .27, l.z); pools.setMatrixAt(i, M) }); pools.renderOrder = 2; pools.frustumCulled = false; S.add(pools);
  const hp = new Float32Array(n * 3); LAMPS.forEach((l, i) => { hp[i * 3] = l.x; hp[i * 3 + 1] = l.shop ? -50 : l.y; hp[i * 3 + 2] = l.z }); const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3));
  haloMat = new T.PointsMaterial({ map: TX.glow, size: 2.4, color: 0xFFD89A, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); const halos = new T.Points(hg, haloMat); halos.frustumCulled = false; S.add(halos);
  for (let i = 0; i < 4; i++) { const L = new T.PointLight(0xFFC98A, 0, 14, 1.6); L.position.set(0, -50, 0); S.add(L); dynL.push(L) }
  const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, y = rnd(.08, 1), r = Math.sqrt(1 - y * y); sp[i * 3] = Math.cos(a) * r * 760; sp[i * 3 + 1] = y * 760; sp[i * 3 + 2] = Math.sin(a) * r * 760 }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); starMat = new T.PointsMaterial({ color: 0xFFFFFF, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); const stars = new T.Points(sg, starMat); stars.renderOrder = -1; stars.frustumCulled = false; S.add(stars);
  moon = new T.Mesh(new T.SphereGeometry(22, 24, 16), new T.MeshBasicMaterial({ map: TX.moon, color: 0xEDEAF6, fog: false, transparent: true, opacity: 0, depthWrite: false })); moon.renderOrder = -1; S.add(moon);
}
let dynT = 0;
function updNight(dt) {
  dynT -= dt; if (dynT > 0) return; dynT = .4; const night = 1 - dayF;
  if (night < .05) { dynL.forEach(L => L.intensity = 0); return }
  const near = LAMPS.filter(l => !l.shop).map(l => [l, (l.x - P.x) ** 2 + (l.z - P.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, dynL.length);
  dynL.forEach((L, i) => { const l = near[i]; if (!l) { L.intensity = 0; return } L.position.set(l[0].x, l[0].y - .4, l[0].z); L.intensity = night * 7 });
}
function teleport(t, quiet) { if (curFloor) setFloor(0, { move: false }); P.x = t.x; P.z = t.z; P.y = 0.4; P.vy = 0; P.face = t.face; yaw = t.face + Math.PI; if (!quiet) { SFX.whoosh(); fadeFlash() } }
