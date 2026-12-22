/* ================= PORTRAITS: a small picture of every worker for the windows =================
   One picture per frame is drawn into a corner of the game canvas, copied, and painted over by the next game frame. */
const FACE = new Map(), FACEQ = [], FPX = 264; let FS3 = null, FCAM = null;
function faceHTML(id, m, off) { return `<canvas class="pf" width="132" height="132" data-p="${id}|${m || 0}${off ? '|x' : ''}" aria-hidden="true"></canvas>` }
function fillFaces(root) {
  FACEQ.length = 0; if (!ok3d) return;
  root.querySelectorAll('canvas.pf').forEach(c => { const f = FACE.get(c.dataset.p); if (f) c.getContext('2d').drawImage(f, 0, 0); else FACEQ.push(c) });
}
const rivalFace = i => `<canvas class="pf" width="132" height="132" data-p="r${i}" aria-hidden="true"></canvas>`;
function faceShot(key) {
  const [id, m, off] = key.split('|'), rv = key[0] === 'r' ? +key.slice(1) : -1, co = key[0] === 'c' ? parseInt(key.slice(1)) : -1, u = rv < 0 && co < 0 ? UNITS.find(q => String(q.id) === id) : null; if (!u && !RIVALS[rv] && !COACHES[co]) return null;
  if (!FS3) { if (!RS) buildPull(); FS3 = new T.Scene(); RS.children.filter(o => o.isLight).forEach(l => { const q = l.clone(); FS3.add(q); if (q.target) FS3.add(q.target) }); FS3.environment = RS.environment; FS3.fog = RS.fog; FCAM = new T.PerspectiveCamera(30, 1, .1, 30); FCAM.position.set(1.15, 2.75, 5.3); FCAM.lookAt(-.14, 2.3, 0); FS3.background = new T.Color() }
  const av = u ? workerAvatar(keyOf(u.id, +m, 0)) : co >= 0 ? coachAvatar(co) : rivalAvatar(rv); av.g.position.set(0, 0, 0); av.g.scale.setScalar(1); av.mood = rv < 0 ? 'happy' : 'focus'; av.moodT = 2; animAvatar(av, .016, 'idle', 0, 0); FS3.add(av.g);
  FS3.background.set(off ? '#A9BDD0' : u ? TIERS[u.t].c : co >= 0 ? TIERS[COACHES[co][2]].c : TSEC[RIVALS[rv][1]]); if (!off) FS3.background.lerp(new T.Color('#ffffff'), .28); if (off) silhouette(av, true);
  const pr = R.getPixelRatio(), s = FPX / pr, c = document.createElement('canvas'), cw = R.domElement.width, ch = R.domElement.height, tm = R.toneMappingExposure; c.width = c.height = 132;
  R.setRenderTarget(null); R.setViewport(0, 0, s, s); R.setScissor(0, 0, s, s); R.setScissorTest(true); R.render(FS3, FCAM); c.getContext('2d').drawImage(R.domElement, 0, ch - FPX, FPX, FPX, 0, 0, 132, 132); R.toneMappingExposure = tm;
  R.setScissorTest(false); R.setViewport(0, 0, cw / pr, ch / pr); FS3.remove(av.g); if (off) silhouette(av, false); dropAvatar(av); return c;
}
function facesTick() {
  if (!FACEQ.length) cardsTick(); while (FACEQ.length) { const c = FACEQ.shift(); if (!c.isConnected) continue; const k = c.dataset.p; let f = FACE.get(k), made = false; if (!f) { f = faceShot(k); made = true; if (!f) continue; FACE.set(k, f) } c.getContext('2d').drawImage(f, 0, 0); if (made) return }
}
