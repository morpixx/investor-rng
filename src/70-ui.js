/* ================= HUD ================= */
function toast(msg, cls) { const d = document.createElement('div'); d.className = 'toast ' + (cls || 'g'); d.textContent = msg; const t = $('#toasts'); t.appendChild(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), 2800) }
let cardT = 0, banT = 0, ipoTold = false, hugoT = 0, lastL = 0;
function showCard(u, m, isNew) { const TT = TIERS[u.t]; $('#card').style.setProperty('--rc', TT.c); $('#ct').textContent = 'IR:' + u.tk; $('#cn').textContent = TT.n; $('#cu').textContent = u.name; $('#ci').textContent = '+$' + fmt(u.inc * MUT[m].m) + '/s'; $('#cm').textContent = m ? MUT[m].n : ''; $('#cnew').hidden = !isNew; $('#card').classList.add('on'); cardT = 1.2 + TT.l * .7 }
function showBan(u) { const b = $('#ban'); b.textContent = u.t === 11 ? 'FIRST EVER: ' + u.name + '!' : TIERS[u.t].n.toUpperCase() + '! ' + u.name; b.classList.add('on'); banT = 2.4 + TIERS[u.t].l * .6 }
function showBanText(t) { const b = $('#ban'); b.textContent = t; b.classList.add('on'); banT = 3.5 }
function drawClovers() {
  $('#clovers').innerHTML = CLV.filter(c => c[0] === 'g' || st.cl[c[0]] > 0 || st.armed === c[0]).map(([id, lab, col, , mm]) => { const n = st.cl[id], on = st.armed === id; return `<button class="cl gl" data-cl="${id}" style="--cc:${col}" aria-pressed="${on}" ${n ? '' : 'disabled'} aria-label="${lab}, ${n} left${on ? ', on the briefcase lock for the next deal' : ''}"><svg viewBox="0 0 18 20" width="20" height="22" aria-hidden="true"><g fill="${col}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g><path d="M9 9l5 10" stroke="${col}" stroke-width="2" stroke-linecap="round"/></svg>${n}</button>` }).join(''); drawGo(); if (ok3d) updSticker()
}
function drawGo() {
  const a = CLV.find(c => c[0] === st.armed), pr = $('#pr'), full = 364, pmax = 50 - 3 * st.up.pity;
  pr.setAttribute('stroke', a ? a[2] : '#A24CFF'); pr.setAttribute('stroke-dasharray', a ? full + ' ' + full : Math.round(full * clamp(1 - st.pity / pmax, 0, 1)) + ' ' + full);
  const tn = !st.tutEpic && st.deals < 15 ? 15 - st.deals : 0;
  $('#gs').textContent = a ? a[4] + ' luck' : st.luckyArmed ? '×10 luck' : tn ? 'Epic in ' + tn : st.pity > 0 ? 'Epic in ' + Math.max(0, st.pity) : 'Epic now!';
  $('#mx').textContent = '×' + (st.gp.mega ? 10 : 1 + st.up.multi); const au = $('#auto'); au.setAttribute('aria-pressed', !!(st.up.auto && st.autoOn)); au.hidden = au.disabled = !st.up.auto; au.title = st.up.auto ? '' : 'Unlock in Upgrades'
}
function drawFeed() { $('#feed').innerHTML = st.feed.slice(0, 3).reverse().map(([t, n]) => { const c = typeof t === 'number' ? TIERS[t].c : t, hi = typeof t !== 'number' || t >= 3; return `<div class="fd gl"${hi ? ` style="--fc:${c}"` : ''}><i style="background:${c}"></i><span>${esc(n)}</span></div>` }).join('') }
function drawNews() { if (ok3d) updNewsMarks(); const nw = $('#news'); $('#top').classList.toggle('act', !!(news || nextNews) || $('#sign').textContent.length > 22); nw.classList.toggle('up', !!(news && news.m > 1)); nw.classList.toggle('down', !!(news && news.m < 1)); $('#nw').textContent = news ? news.t : nextNews ? 'Insider: ' + nextNews[0] : 'Market calm' }
function drawBoosts() {
  const b = st.boost, L = []; if (b.coffee > 0) L.push(['Coffee ×2', b.coffee, '#8A5A2B']); if (b.energy > 0) L.push(['Speed ×2', b.energy, '#0EA5E0']); if (b.potion > 0) L.push(['Luck ×2', b.potion, '#A24CFF']); if (b.star > 0) L.push(['Server luck ×2', b.star, '#FFB000']); if (b.sl2 > 0) L.push(['Server luck ×2', b.sl2, '#FFB000']); if (b.sl5 > 0) L.push(['Server luck ×5', b.sl5, '#FFB000']); if (b.ny > 0) L.push(['New Year ×5 luck', b.ny, '#22D3FF']); if (b.umbrella > 0) L.push(['Umbrella', b.umbrella, '#FF4F8B']); if (b.crash > 0) L.push(['Crash ×0.75', b.crash, '#C21E5C']); if (rushOn()) L.push(['Rush ×10 luck', b.rush || 0, '#FFB000']); if (st.luckyArmed) L.push(['Lucky Deal', 0, '#3FB523']);
  const mx = app.classList.contains('slim') || app.clientHeight > app.clientWidth ? 1 : 2; if (L.length > mx) { L.sort((a, c) => (a[1] || 1e9) - (c[1] || 1e9)); const r = L.splice(mx).length; L.push(['+' + r, 0, '#7CC3E8']) } // one row: the ones that end first
  const h = L.map(([n, t, c]) => `<div class="chip gl" style="border-color:${c}">${n}${t ? ' ' + fmtT(t) : ''}</div>`).join(''); const el = $('#boosts'); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h }
}
function drawEvent() {
  const e = $('#ev'); let h = '';
  if (tax) h = `<button class="pink sm" id="evtax">Tax inspector! Tap to send him away · ${Math.ceil(tax.left)}s</button>`;
  else if (crash) h = `<div class="g evbox">STOP THE CRASH · $${fmt(crash.got)} / $${fmt(crash.goal)} · ${fmtT(crash.left)}<span class="bar gn"><b style="width:${Math.min(100, crash.got / crash.goal * 100)}%"></b></span></div>`;
  else if (busHere() && !cine) h = `<button class="gold sm" id="evbus">The coach bus is here! Open · ${st.coach.left > 60 ? Math.ceil(st.coach.left / 60) + ' min' : Math.ceil(st.coach.left) + 's'}</button>`;
  else if (rushOn()) h = `<div class="gold evbox">WALL STREET RUSH · ×10 LUCK${st.boost.rush ? ' (' + fmtT(st.boost.rush) + ')' : ''}</div>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; const b = $('#evtax'); if (b) b.onclick = shooTax; const q = $('#evbus'); if (q) q.onclick = () => openPanel('coach') }
}
const signText = () => (SIGNS[Math.min(st.ipo, 10)] + (curFloor ? ' · ' + floorName(curFloor) : '')).replaceAll(' · ', ' – ');
function drawStatic() { $('#sign').textContent = signText(); $('#lc').textContent = 'max ×' + luckCap(); app.classList.toggle('zones', !!st.set.zones); updVip() }
function drawAll() { drawClovers(); drawFeed(); drawNews(); drawBoosts(); drawStatic(); drawTut(); tickHud() }
function nextUp() { let b = null; UPG.forEach(u => { if (st.up[u.id] < u.max) { const c = cost(u); if (!b || c < b.c) b = { u, c } } }); return b }
function tickHud() {
  const inc = income(); $('#cv').textContent = '$' + fmt(st.cash); $('#cr').textContent = '+$' + fmt(inc) + '/s'; if (cur) $('#wcash').textContent = '$' + fmt(st.cash) + (cur === 'upgrades' && tab.up === 'shares' ? ' · ' + st.shares + ' shares' : '');
  const L = luckNow() * evMult(); $('#lv').textContent = 'LUCK ×' + (L < 100 ? L.toFixed(2) : fmt(L)); if (lastL && Math.abs(L - lastL) > 1e-6) { const lk = $('#luck'); lk.classList.remove('bump'); void lk.offsetWidth; lk.classList.add('bump'); if (L > lastL && !cur) toast('Luck ×' + lastL.toFixed(2) + ' → ×' + L.toFixed(2), 'lime') } lastL = L;
  const nu = nextUp(); $('#g1b').style.width = (nu ? Math.min(100, st.cash / nu.c * 100) : 100) + '%';
  const rq = ipoReq(), ready = st.cash >= rq; $('#g2').textContent = ready ? 'IPO READY!' : 'IPO ' + (st.ipo + 1); $('#g2b').style.width = Math.min(100, st.cash / rq * 100) + '%'; $('#g2v').textContent = ready ? 'TAP' : fmt(st.cash) + ' / ' + fmt(rq); $('#ipog').classList.toggle('ready', ready);
  if (ready && !ipoTold && st.tut >= TDONE) { ipoTold = true; hugoPop('$' + fmt(rq) + ' reached! Tap IPO: bigger office, you keep your team.', 7); SFX.fan() } if (!ready) ipoTold = false;
  if (st.tut === 2 && st.cash >= 100) tutGo(3);
  let aff = 0; UPG.forEach(u => { if (st.up[u.id] < u.max && st.cash >= cost(u)) aff++ }); SUPG.forEach(u => { if (st.sup[u.id] < u.max && st.shares >= scost(u)) aff++ }); const bu = $('#bdu'); bu.hidden = !aff; bu.textContent = aff;
  let it = 0; Object.values(st.items).forEach(v => it += v); const bi = $('#bdi'); bi.hidden = !it; bi.textContent = it;
  let mg = 0; Object.keys(st.inv).forEach(k => { if (st.inv[k] >= 3 && parseK(k).s < 3 && !st.locks[k]) mg++ }); const bw = $('#bdw'); bw.hidden = !mg; bw.textContent = mg;
  const tt = towerTeam(), nx = rivalAt(st.tower.f + 1); $('#bdt').hidden = !(tt.length && teamPower(tt, nx.sec) > nx.pw * 1.05); // strong enough for the next rival
  $('#dd').hidden = st.daily.last === today(); const qd = st.q.list.filter((i, j) => !st.q.got[j] && qVal(i) >= QPOOL[i][2]).length; $('#qd').hidden = !qd; $('#qs').textContent = st.q.got.filter(Boolean).length + '/3';
  $('#nt').textContent = news ? fmtT(news.left) : st.tut < TDONE ? '' : fmtT(newsT); $('#go').classList.toggle('cool', cool > 0);
  if (ok3d) bellRing.visible = st.cash >= rq;
  if (cur) refreshCosts(); drawBoosts(); drawEvent()
}

/* ================= TUTORIAL: 11 steps from the game plan, shown with a spotlight =================
   Onboarding rules used here: one action per step, the screen dims and only the target stays clickable,
   a hand points at it, Hugo says one short line, and the step moves on as soon as the action is done. */
const UPB = () => cur === 'upgrades' ? '#wb [data-act=up][data-id=luck]' : '[data-open=upgrades]';
const TUT = [
  { t: 'Tap INVEST to open your first deal!', at: () => '#go' },
  { t: '3 workers joined your team! They earn money every second.', next: 'Nice!' },
  { t: 'Keep investing! Your 15th deal is EPIC.', at: () => '#go' },
  { t: () => cur === 'upgrades' ? 'Buy LUCK. More luck = rarer workers!' : 'You have $100. Open UPGRADES!', at: UPB },
  { t: () => cur === 'workers' ? 'Tap PLACE BEST: your top team sits down.' : 'Open your TEAM.', at: () => cur === 'workers' ? '#wb [data-act=best]' : '[data-open=workers]' },
  { t: 'Keep investing! The Epic is coming…', at: () => '#go' },
  { t: () => st.cash >= 1000 ? (cur === 'upgrades' ? 'Buy AUTO-INVEST!' : 'You have $1,000! Open UPGRADES.') : 'EPIC! Now save $1,000 for AUTO-INVEST.', at: () => st.cash >= 1000 ? (cur === 'upgrades' ? '#wb [data-act=up][data-id=auto]' : '[data-open=upgrades]') : '#go' },
  { t: () => st.armed ? 'Now INVEST with ×100 luck!' : 'A lucky clover for you! Tap it.', at: () => st.armed ? '#go' : '#clovers .cl' },
  { t: () => cur === 'workers' ? 'Tap PLACE BEST, quick!' : 'BREAKING: Tech ×2 just for you! Open your TEAM.', at: () => cur === 'workers' ? '#wb [data-act=best]' : '[data-open=workers]' },
  { t: 'Workers at their desks sometimes find a clover. Rarer worker = better chance!', next: 'Cool' },
  { seq: [['Daily gift: free stuff every day.', '[data-open=daily]'], ['Quests: 3 new ones every day.', '[data-open=quests]'], ['Battle: beat rich rivals in the tower for loot!', '[data-open=tower]'], ["You're ready, boss! Here's a lucky Horseshoe.", null]] }];
let tsub = 0, spotSel = '';
function tutGo(n) {
  if (n === 5 && st.best >= 4) n = 6; st.tut = n; tsub = 0; if (cur && TUT[n] && (TUT[n].next || TUT[n].seq)) closePanel();
  if (n === 1) { [4, 5, 9].forEach(id => addUnit(UNITS[id], 0)); syncDesks(); SFX.fan() }
  if (n === 6) { SFX.fan(); hugoAv && playAct(hugoAv, 'cheer', { full: true }) }
  if (n === 7) { st.cl.g += 1; SFX.clover() }
  if (n === 8) practiceNews();
  if (n === TDONE) finishTut();
  drawTut(); drawClovers()
}
function finishTut() { if (!st.idx[4]) { [4, 5, 9].forEach(id => addUnit(UNITS[id], 0)); syncDesks() } checkAch(); if (st.charms.owned.horseshoe && !st.charms.eq.includes('horseshoe') && st.charms.eq.length < charmSlots()) st.charms.eq.push('horseshoe'); newsT = 120; drawAll(); setTimeout(() => { if (!st.visited) hugoPop('Take the SUBWAY to Wall Street: green globes in your yard!', 8) }, 2500) }
/* short lessons after the tutorial: each one comes once, at the moment it is useful */
let les = '', lesK = '';
const canMerge = () => Object.keys(st.inv).filter(k => st.inv[k] >= 3 && parseK(k).s < 3 && !st.locks[k]).sort((a, b) => eff(b, false) - eff(a, false))[0];
const LES = {
  merge: { t: () => `You have 3 × ${parseK(lesK).u.name}! Open your TEAM.`, at: () => '[data-open=workers]' },
  merge2: { t: () => `Tap MERGE: 3 become 1 worker with a star. Each star earns ×${STAR}!`, at: () => `#wb [data-act=merge][data-k="${lesK}"]` },
  lock: { t: 'LOCK keeps a worker safe: nobody can sell or merge them by accident.', at: () => '#wb [data-act=lock]', next: 'Got it', show: true } };
function lesGo(n) { les = n; if (!n) SP.on = false; drawTut() }
function lesTick() {
  if (!les) { if (st.tut < TDONE || st.taught.merge || cur || cine || busy || PU.on || st.gp.amerge || app.classList.contains('riding') || !$('#hugo').hidden) return; const k = canMerge(); if (!k) return; lesK = k; st.taught.merge = true; if (hugoAv) playAct(hugoAv, 'wave'); lesGo('merge'); return }
  if (les === 'merge' && cur === 'workers') lesGo('merge2'); if (les === 'merge2' && cur !== 'workers') lesGo(''); if (les === 'lock' && cur !== 'workers') lesGo(''); if ((les === 'merge' || les === 'merge2') && !((st.inv[lesK] || 0) >= 3)) { lesK = canMerge() || ''; if (!lesK) lesGo('') }
}
function tutStep() { const s = les ? LES[les] : TUT[st.tut]; if (!s) return null; if (s.seq) { const q = s.seq[tsub]; return { t: q[0], at: q[1], next: tsub < 3 ? 'Next' : "Let's go!", show: true } } return { t: typeof s.t === 'function' ? s.t() : s.t, at: s.at ? s.at() : null, next: s.next, show: s.show } }
function drawTut() { if (hugoBang) hugoBang.visible = st.tut < TDONE; spotTick() }
// every frame while the tutorial runs: keep the hole on the target, the hand and Hugo's line next to it.
// The page is only touched when something really changed, otherwise phones redraw the whole overlay all the time.
const SP = { v: {}, on: false, x: 0, y: 0, w: 0, h: 0, c: 0 };
const spSet = (k, v, f) => { if (SP.v[k] !== v) { SP.v[k] = v; f(v) } };
const spBox = (id, x, y, w, h) => { w = Math.max(0, w); h = Math.max(0, h); spSet(id, x + ',' + y + ',' + w + ',' + h, () => Object.assign($(id).style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })) };
function spotTick() {
  const sp = $('#spot'), off = (st.tut >= TDONE && !les) || cine || PU.on || cur === 'move' || app.classList.contains('riding'), s = off ? null : tutStep();
  if (!s) { spSet('hid', true, v => { sp.hidden = v }); SP.on = false; return } let sel = s.at, txt = s.t;
  if (sel && cur && !sel.startsWith('#wb')) { sel = '#wx'; txt = 'Close this window first.' }
  spSet('hid', false, v => { sp.hidden = v }); spSet('txt', txt, v => { $('#tipT').textContent = v }); spSet('nx', s.next || '', v => { $('#tipN').hidden = !v; $('#tipN').textContent = v }); spSet('skt', les ? 'Skip' : 'Skip tutorial', v => { $('#tipS').textContent = v }); spSet('sk', st.tut < 3 || !!s.next && !!les, v => { $('#tipS').hidden = v }); spSet('bt', !s.next && st.tut < 3, v => { $('#tipB').hidden = v });
  const el = sel && document.querySelector(sel), W = app.clientWidth, H = app.clientHeight, tip = $('#tip');
  let r = null; if (el) { const b = el.getBoundingClientRect(); if (b.width > 0 && b.height > 0) r = b }
  if (sel !== spotSel) { spotSel = sel; if (el && sel.startsWith('#wb')) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
  const pad = 8, go = r ? { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 } : null, had = SP.on; SP.on = !!r;
  if (go) { const f = had ? 1 - Math.exp(-16 * clamp(clock - SP.c, 0, .1)) : 1; ['x', 'y', 'w', 'h'].forEach(k => { const d = go[k] - SP[k]; SP[k] = Math.abs(d) < 1 || f === 1 ? go[k] : SP[k] + d * f }) } SP.c = clock;
  const x = Math.round(SP.x), y = Math.round(SP.y), w = Math.round(SP.w), h = Math.round(SP.h);
  spSet('nohole', !r, v => sp.classList.toggle('nohole', v)); spSet('show', !!s.show, v => sp.classList.toggle('show', v)); spSet('lost', !!sel && !r, v => sp.classList.toggle('lost', v)); // lost: never lock the screen when the target is missing
  if (r) { spBox('#hole', x, y, w, h); spSet('rd', el.matches('#go,.orb') ? '50%' : '18px', v => $('#hole').style.setProperty('--r', v)); spBox('#sbT', 0, 0, W, y); spBox('#sbB', 0, y + h, W, H - y - h); spBox('#sbL', 0, y, x, h); spBox('#sbR', x + w, y, W - x - w, h) }
  else { spBox('#sbT', 0, 0, W, H); ['#sbB', '#sbL', '#sbR'].forEach(id => spBox(id, 0, 0, 0, 0)) }
  if (r) { const hx = Math.round(go.x + go.w - 26), hy = Math.round(go.y + go.h - 18); spSet('hand', hx + ',' + hy, () => { $('#hand').style.transform = `translate(${hx}px,${hy}px)` }) }
  const tw = tip.offsetWidth, th = tip.offsetHeight; let tx, ty;
  if (!r) { tx = (W - tw) / 2; ty = (H - th) / 2 } else { const { x: hx, y: hy, w: hw, h: hh } = go; tx = clamp(hx + hw / 2 - tw / 2, 10 + SAFE.l, W - tw - 10 - SAFE.r); ty = hy + hh + 54 + th < H - 8 ? hy + hh + 50 : hy - th - 18; if (ty < 8) { ty = clamp(hy + hh / 2 - th / 2, 8, H - th - 8); tx = hx > W / 2 ? hx - tw - 24 : hx + hw + 24; tx = clamp(tx, 10 + SAFE.l, W - tw - 10 - SAFE.r) } }
  tx = Math.round(tx); ty = Math.round(ty); const [ox, oy] = (SP.v.tip || '-9,-9').split(',').map(Number); if (Math.abs(tx - ox) + Math.abs(ty - oy) > 2) spSet('tip', tx + ',' + ty, () => { tip.style.transform = `translate(${tx}px,${ty}px)` });
}
function hugoPop(t, sec) { if (st.tut < TDONE) return; const h = $('#hugo'); h.hidden = false; h.style.animation = 'none'; void h.offsetWidth; h.style.animation = ''; $('#hugoT').textContent = t; hugoT = sec || 5 }
$('#tipN').addEventListener('click', () => { SFX.click(); if (les) lesGo(''); else if (st.tut === 1) tutGo(2); else if (st.tut === 9) tutGo(10); else if (st.tut === 10) { if (tsub < 3) { tsub++; drawTut() } else tutGo(TDONE) } });
$('#tipS').addEventListener('click', () => { if (les) { lesGo(''); return } if (st.tut < 1) tutGo(1); if (st.tut < 7) st.cl.g += 1; if (news && news.practice) news = null; tutGo(TDONE) });

/* ================= PANELS ================= */
const UI_ = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const UICON = { auto: UI_('<path d="M4 12a8 8 0 0 1 14-5l2 2"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M4 20v-5h5"/>'), luck: UI_('<circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="8" r="3.5"/><circle cx="8" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/>'), speed: UI_('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'), desks: UI_('<path d="M3 10h18"/><path d="M5 10v10M19 10v10"/><rect x="8" y="4" width="8" height="6" rx="1"/>'), multi: UI_('<rect x="3" y="11" width="8" height="7" rx="1"/><rect x="13" y="11" width="8" height="7" rx="1"/><rect x="8" y="4" width="8" height="6" rx="1"/>'), pity: UI_('<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'), item: UI_('<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"/>'), off: UI_('<path d="M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z"/>'), inc: UI_('<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'), clover: UI_('<circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="8" r="3.5"/><circle cx="8" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/>'), mut: UI_('<path d="M6 3h12l3 6-9 12L3 9z"/>'), start: UI_('<path d="M5 19L19 5"/><path d="M9 5h10v10"/>') };
let cur = null, tab = { ranks: 'deals', up: 'cash', idx: 'all', it: 'items' }, resetArm = false, awayHtml = '';
const IPHONE = /iPhone|iPod/.test(navigator.userAgent), FRAMED = window.top !== window.self, STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const SHARE = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 15V3M8 6.5L12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';
const TITLES = { ipodone: 'IPO complete', subway: 'Subway', elevator: 'Elevator', workers: 'Your team', upgrades: 'Upgrades', items: 'Items and charms', index: 'Index', ranks: 'Leaderboards', tower: 'Rival Tower', coach: 'The coach bus', shop: 'Shop', daily: 'Daily reward', quests: 'Daily quests', settings: 'Settings', odds: 'Luck and odds', market: "Hugo's Hot Dogs & Deals", ipo: 'IPO bell', away: 'Welcome back', fs: 'Full screen', move: 'Your progress' };
function openPanel(id) { if (cine || PU.on) return; hideLoot(); cur = id; app.classList.add('panel'); $('#layer').hidden = false; $('#wt').textContent = TITLES[id]; $('.win').dataset.w = id; const ic = document.querySelector(`#hud [data-open=${id}] svg.i`); $('#wi').innerHTML = ic ? ic.outerHTML : ''; render(id); tickHud(); SFX.click(); if (!TOUCH) setTimeout(() => $('#wx').focus(), 0) }
function closePanel() { cur = null; mergeNote = ''; app.classList.remove('panel'); $('#layer').hidden = true; resetArm = false; cv.focus() }
$('#wx').addEventListener('click', closePanel); $('#scrim').addEventListener('click', closePanel);
function refreshCosts() { document.querySelectorAll('#wb [data-cost]').forEach(b => { b.disabled = (b.dataset.cur === 'sh' ? st.shares : st.cash) < +b.dataset.cost }) }
const H3 = t => `<h3 class="f sub">${t}</h3>`;
const tabsH = (key, list) => `<div class="tabs">${list.map(([k, n]) => `<button class="g" data-act="tab" data-g="${key}" data-t="${k}" aria-pressed="${tab[key] === k}">${n}</button>`).join('')}</div>`;
function render(id) {
  const wb = $('#wb'), sc = wb.scrollTop; let h = '';
  if (id === 'workers') {
    const keysAll = Object.keys(st.inv).sort((a, b) => eff(b, false) - eff(a, false));
    const muts = [['paint', 1, 'Gold'], ['dust', 2, 'Diamond'], ['rainbow', 3, 'Rainbow']].filter(x => st.items[x[0]]);
    const sb = setBonus(), SB = Object.keys(sb).map(k => k + ' +20%'); if (bullBear()) SB.push('Bull & Bear +50%');
    h = `<div class="bar2"><div class="stat"><small>Income</small><b>$${fmt(income())}/s</b></div><div class="stat"><small>Desks · room ${deskCap()}</small><b>${Math.min(st.desks.length, deskN())}/${deskN()}</b></div>${floorsFor(st.ipo) ? `<div class="stat"><small>Floors</small><b>${floorsFor(st.ipo) + 1}</b></div>` : ''}<div class="stat"><small>Team</small><b>${totalUnits()}/500</b></div><button class="btn lime" data-act="best">Place best</button>${mergeCount() > 1 ? `<button class="btn gold" data-act="mergeall">Merge all (${mergeCount()})</button>` : ''}</div>
  ${mergeNote ? `<p class="mnote" role="status">${esc(mergeNote)}</p>` : ''}<p class="note">${SB.length ? 'Set bonus: ' + SB.join(' · ') : '5 workers of one sector at desks give +20% for that sector.'}${muts.length ? ' Tap Gold, Diamond or Rainbow on a worker to use your items.' : ''}<br><b>Merge</b> turns 3 the same into one ★ that earns ×${STAR}. <b>Lock</b> keeps a worker safe from selling and merging. <b>Sell</b> pays 1 minute of income.</p><div class="cards">` +
      (keysAll.map(k => { const { u, m, s } = parseK(k); const od = onDesk(k), n = st.inv[k], lk = !!st.locks[k], c = TIERS[u.t].c;
        return `<div class="card wk${od ? ' on' : ''}" data-w="${k}" style="--rc:${c}"><div class="pw">${faceHTML(u.id, m)}<b>×${n}</b></div><div class="wi"><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><span class="in">$${fmt(eff(k))}/s</span><small><span class="ti">${TIERS[u.t].n}</span>${m ? ' <b class="mu m' + m + '">' + MUT[m].n + '</b>' : ''}${od ? ', ' + od + ' at desk' + (od > 1 ? 's' : '') : ''}<br>${ABIL[u.id] ? '★ ' + ABIL[u.id][0] : 'IR:' + u.tk + ', ' + u.sec}</small></div>
        <div class="cb">${n >= 3 && s < 3 && !lk ? `<button class="btn gold sm" data-act="merge" data-k="${k}">Merge 3 → ★ ×${STAR}</button>` : ''}${muts.filter(x => x[1] > m).map(x => `<button class="btn aqua sm" data-act="mut" data-k="${k}" data-i="${x[0]}" data-to="${x[1]}">${x[2]}</button>`).join('')}<button class="btn g sm" data-act="lock" data-k="${k}" aria-pressed="${lk}" >${lk ? 'Locked' : 'Lock'}</button>${!lk ? `<button class="btn g sm" data-act="sell" data-k="${k}">Sell $${fmt(eff(k) * 60 * mult())}</button>` : ''}</div></div>` }).join('') || '<p>No workers yet. Press INVEST!</p>') + '</div>'
  }
  if (id === 'upgrades') {
    h = tabsH('up', [['cash', 'Money'], ['shares', 'Shares (' + st.shares + ')'], ['coach', 'Coaches']]);
    const card = (u, l, c, btn) => `<div class="card up"><div class="ch"><span class="uic">${UICON[u.id] || UICON.luck}</span><div><h3>${u.n}</h3><small>${u.d(l)}</small></div></div>${u.max > 1 ? `<div class="lvl"><b style="width:${Math.min(100, l / u.max * 100)}%"></b><span>${Math.min(l, u.max)}/${u.max}</span></div>` : ''}${btn}</div>`;
    if (tab.up === 'cash') h += `<p class="note">Prices grow every level, ×${IPO_PRICE} after each IPO.</p><div class="cards">` + UPG.map(u => { const l = st.up[u.id], mx = l >= u.max, c = cost(u); return card(u, l, c, mx ? `<span class="btn g dis">${u.id === 'desks' && st.ipo < 10 ? 'FULL' : 'MAX'}</span>` : `<button class="btn lime" data-act="up" data-id="${u.id}" data-cost="${c}">$${fmt(c)}</button>`) }).join('') + '</div>';
    else if (tab.up === 'coach') h += coachListHTML();
    else h += `<p class="note">Shares come from IPOs. Share upgrades stay forever.</p><div class="cards">` + SUPG.map(u => { const l = st.sup[u.id], mx = l >= u.max, c = scost(u); return card(u, l, c, mx ? '<span class="btn g dis">MAX</span>' : `<button class="btn gold" data-act="sup" data-id="${u.id}" data-cur="sh" data-cost="${c}">${c} share${c > 1 ? 's' : ''}</button>`) }).join('') + '</div>'
  }
  if (id === 'coach') h = coachHTML();
  if (id === 'items') {
    h = tabsH('it', [['items', 'Items'], ['charms', 'Charms'], ['clovers', 'Clovers'], ['craft', 'Workshop']]);
    if (tab.it === 'items') h += '<div class="cards">' + Object.keys(ITEMS).map(k => { const n = st.items[k], rc = RARC[itemRar(k)] === '#FFFFFF' ? '#BFE3F5' : RARC[itemRar(k)]; return `<div class="card${n ? '' : ' off'}"><div class="ch"><span class="itc" style="--rc:${rc}">${icon(k)}</span><div><h3>${ITEMS[k][0]} <span class="cnt">×${n}</span></h3><small>${ITEMS[k][1]}</small></div></div><button class="btn aqua" data-act="use" data-id="${k}" ${n ? '' : 'disabled'}>${k === 'lucky' ? (st.luckyArmed ? 'Put away' : 'Get ready') : ['paint', 'dust', 'rainbow'].includes(k) ? 'Pick a worker' : 'Use'}</button></div>` }).join('') + `</div><p class="note">Drop odds: ${(() => { let tot = 0; DROPS.forEach(d => tot += d[1]); return DROPS.map(d => ITEMS[d[0]][0] + ' ' + (d[1] / tot * 100).toFixed(1) + '%').join(', ') })()}.</p>`;
    if (tab.it === 'charms') h += `<p class="note">${charmSlots()} slot${charmSlots() > 1 ? 's' : ''} (one more at IPO 3). Charms and decor stay after an IPO.</p><div class="cards">` + Object.keys(CHARMS).map(k => { const c = CHARMS[k], own = st.charms.owned[k], on = st.charms.eq.includes(k); return `<div class="card${own ? '' : ' off'}"><h3>${c[0]}</h3><small>${c[1]}${own ? '' : ' · not found yet'}</small>${own ? `<button class="btn ${on ? 'lime' : 'g'}" data-act="charm" data-id="${k}" aria-pressed="${on}">${on ? 'Equipped' : 'Equip'}</button>` : ''}</div>` }).join('') + Object.keys(DECOR).map(k => `<div class="card${st.decor[k] ? '' : ' off'}"><h3>${DECOR[k][0]}</h3><small>Office decor · ${DECOR[k][1]}${st.decor[k] ? ' · in your office' : ' · not found yet'}</small></div>`).join('') + '</div>';
    if (tab.it === 'clovers') h += `<p class="note">Only workers at desks find clovers, and only rarely: the rarer the worker, the better the chance. Tap a clover next to your luck to use it. Clovers stay after an IPO.</p><div class="cards">` + CLV.map(c => `<div class="card"><div class="ch"><span class="itc" style="--rc:${c[2]}"><svg viewBox="0 0 18 20"><g fill="${c[2]}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g></svg></span><div><h3>${c[1]} <span class="cnt">×${st.cl[c[0]]}</span></h3><small>${c[4]} luck for one deal, above the cap</small></div></div></div>`).join('') + '</div>';
    if (tab.it === 'craft') h += '<div class="cards">' + [['10 Lucky Deals', '1 Green clover', st.items.lucky >= 10], ['10 Green clovers', '1 Golden clover', st.cl.g >= 10], ['10 Golden clovers', '1 Diamond clover', st.cl.o >= 10], ['3 Gold Paint', '1 Diamond Dust', st.items.paint >= 3], ['5 Diamond Dust', '1 Rainbow Spray', st.items.dust >= 5]].map(([a, b, ok], i) => `<div class="card${ok ? '' : ' off'}"><h3>${a}</h3><small>→ ${b}</small><button class="btn lime" data-act="craft" data-i="${i}" ${ok ? '' : 'disabled'}>Craft</button></div>`).join('') + '</div>';
  }
  if (id === 'index') {
    const done = idxTiers(); h = tabsH('idx', [['all', 'Workers'], ['season', 'Seasonal'], ['ach', 'Achievements']]);
    if (tab.idx === 'all') h += `<div class="row"><div class="grow"><small>Found</small><div class="big">${idxFound()} / ${CORE.length}</div></div><div class="grow"><small>Full rarities</small><div class="big">${done} (luck +${done * 5}%)</div></div></div><div class="grid">` + CORE.map(u => st.idx[u.id] ? `<div class="ix" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id)}</div><b>${esc(u.name)}</b><small><span class="ti">${TIERS[u.t].n}</span><br>IR:${u.tk}, $${fmt(u.inc)}/s<br>${ABIL[u.id] ? '★ ' + ABIL[u.id][0] : u.sec}</small></div>` : `<div class="ix no" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, 0, true)}</div><b>????</b><small><span class="ti">${TIERS[u.t].n}</span></small></div>`).join('') + '</div>';
    if (tab.idx === 'season') h += `<p class="note">Seasonal workers are only in briefcases during their month and come back every year. They give no luck bonus, so missing one costs you nothing.</p><div class="grid">` + UNITS.filter(u => u.season).map(u => `<div class="ix${st.idx[u.id] ? '' : ' no'}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, 0, !st.idx[u.id])}</div><b>${st.idx[u.id] ? esc(u.name) : '????'}</b><small>${TIERS[u.t].n} · ${['', 'January', 'February', 'March', 'April', 'May', 'June', 'July and August', 'August', 'September', 'October', 'November', 'December'][u.season]}${inSeason(u) ? ' · in briefcases now' : ''}</small></div>`).join('') + '</div>';
    if (tab.idx === 'ach') h += `<p class="note">Pick a title to show above your head. Auras from Immortal, Megacorp Boss and Complete glow around you.</p>` + st.xtitles.map(t => `<div class="row"><div class="grow"><h3>${esc(t)}</h3><small>Shop title</small></div><button class="btn ${st.title === t ? 'lime' : 'g'}" data-act="title" data-t="${esc(t)}">${st.title === t ? 'Shown' : 'Show title'}</button></div>`).join('') + ACH.map(a => { const got = st.ach[a[0]], au = AURAS[a[0]]; return `<div class="row"${got ? '' : ' style="opacity:.6"'}><div class="grow"><h3>${a[1]}</h3><small>${a[2]} · Reward: ${a[5]}</small></div>${got ? `<div class="acts">${au ? `<button class="btn ${st.aura === a[0] ? 'lime' : 'g'}" data-act="aura" data-t="${a[0]}">${st.aura === a[0] ? 'Aura on' : 'Show aura'}</button>` : ''}<button class="btn ${st.title === a[1] ? 'lime' : 'g'}" data-act="title" data-t="${esc(a[1])}">${st.title === a[1] ? 'Shown' : 'Show title'}</button></div>` : '<span class="note">Locked</span>'}</div>` }).join('')
  }
  if (id === 'tower') h = towerHTML();
  if (id === 'ranks') {
    const { rows, ix } = rankRows(tab.ranks);
    h = tabsH('ranks', [['deals', 'Most deals'], ['rare', 'Rarest worker'], ['rich', 'Richest'], ['time', 'Playtime'], ['floor', 'Tower']]) + `<p class="note">Server board${tab.ranks === 'rare' ? ', sorted by rarity, then mutation' : ''}. Other names are sample players in this prototype; the global top 100 (all time and weekly) needs Roblox servers.</p>` +
      rows.map((r, i) => `<div class="row"${r[0] === 'You' ? ' style="box-shadow:0 0 0 2.5px var(--aqua)"' : ''}><b class="f" style="width:28px;font-size:20px">${i + 1}</b><div class="grow"><h3>${esc(r[0])}</h3></div><b class="f" style="font-size:17px">${rankVal(r, ix)}</b></div>`).join('')
  }
  if (id === 'shop') { const cardS = p => { const on = p[4] === 'pass' ? !!st.gp[p[0]] : p[4] === 'once' ? st.starter : false; return `<div class="card sh${on ? ' own' : ''}"><div class="ch"><div><h3>${esc(p[1])}</h3><small>${esc(p[2])}</small></div><span class="rbx">${p[3]} R$</span></div><button class="btn ${on ? 'lime' : 'pink'}" data-act="buyr" data-id="${p[0]}" ${p[4] === 'once' && on ? 'disabled' : ''}>${on ? (p[4] === 'pass' ? 'Owned · tap to remove' : 'Owned') : 'Test it free'}</button></div>` };
    h = `<p class="note">Prototype: every purchase can be tested for free.</p>` + H3('Gamepasses') + '<div class="cards">' + SHOPP.filter(p => p[4] === 'pass').map(cardS).join('') + '</div>' + H3('Boosts and packs') + '<div class="cards">' + SHOPP.filter(p => p[4] !== 'pass').map(cardS).join('') + '</div>' }
  if (id === 'daily') { const can = st.daily.last !== today(); h = `<div class="days">${DAILY.map((d, i) => `<div class="${i === st.daily.day ? 'now' : i < st.daily.day ? 'done' : ''}"><b>Day ${i + 1}</b>${d[0]}</div>`).join('')}</div><p class="note">Missing a day only pauses your streak.</p><button class="btn lime" data-act="daily" ${can ? '' : 'disabled'}>${can ? 'Claim day ' + (st.daily.day + 1) : 'Come back tomorrow'}</button>` }
  if (id === 'quests') h = st.q.list.map((qi, j) => { const q = QPOOL[qi], v = qVal(qi), done = v >= q[2]; return `<div class="row"><div class="grow"><h3>${q[1]}</h3><small>${q[0] === 'earn' ? (done ? 'Done' : '$' + fmt(st.q.prog.earnAmt || 0) + ' / $' + fmt(st.q.earn0)) : v + ' / ' + q[2]} · Reward: ${q[4]}</small><span class="bar gn" style="display:block;margin-top:6px"><b style="width:${q[0] === 'earn' ? Math.min(100, (st.q.prog.earnAmt || 0) / st.q.earn0 * 100) : v / q[2] * 100}%"></b></span></div><button class="btn lime" data-act="quest" data-i="${j}" ${done && !st.q.got[j] ? '' : 'disabled'}>${st.q.got[j] ? 'Claimed' : 'Claim'}</button></div>` }).join('') + `<div class="row"><div class="grow"><h3>All three done</h3><small>Bonus: 1 Green clover</small></div><button class="btn lime" data-act="qbonus" ${st.q.got.every(Boolean) && st.q.got.length === 3 && !st.q.bonus ? '' : 'disabled'}>${st.q.bonus ? 'Claimed' : 'Claim'}</button></div><p class="note">New quests every day.</p>`;
  if (id === 'odds') { const L = luckNow() * evMult(), o = odds(L); h = `<div class="row"><div class="grow"><small>Your luck</small><div class="big">×${L < 100 ? L.toFixed(2) : fmt(L)}</div><small>${CASES[caseIdx()].n} briefcase, cap ×${luckCap()}. Clovers, server luck and events go above the cap.</small></div></div>` + [...Array(11)].map((_, i) => 11 - i).map(t => `<div class="row" style="padding:8px 12px"><span class="sw3" style="background:${TIERS[t].c}"></span><div class="grow"><h3 style="font-size:16px">${TIERS[t].n}</h3></div><b>${o[t] >= .0005 ? (o[t] * 100).toFixed(2) + '%' : ''}${o[t] < .01 ? (o[t] >= .0005 ? ', ' : '') + '1 in ' + fmt(1 / o[t]) : ''}</b></div>`).join('') + `<p class="note">Odds add up to 100% and update live with boosts.</p>` }
  if (id === 'settings') {
    const sel = (sid, opts, v) => `<select id="${sid}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
    const rng = (sid, v) => `<input type="range" id="${sid}" min="0" max="100" value="${Math.round(v * 100)}" aria-label="${sid === 'smus' ? 'Music volume' : 'Effects volume'}">`, tg = (k, on) => `<button class="btn aqua" data-act="set" data-k="${k}">${on ? 'On' : 'Off'}</button>`;
    h = `<div class="row"><div class="grow"><h3>Music</h3><small>Calm lofi loop, faster during events</small></div>${rng('smus', st.set.mus)}</div>
  <div class="row"><div class="grow"><h3>Effects</h3></div>${rng('ssfx', st.set.sfx)}</div>
  <div class="row"><div class="grow"><h3>Graphics</h3><small>High: glow, colour grading, soft shadows. Medium: no glow. Low: for old phones</small></div>${sel('sgfx', [['high', 'High'], ['mid', 'Medium'], ['low', 'Low']], st.set.gfx)}</div>
  <div class="row"><div class="grow"><h3>Show big animations from</h3><small>Auto deals below this rarity only show in the feed</small></div>${sel('sa', TIERS.slice(1).map((t, i) => [i + 1, t.n]), st.set.anim)}</div>
  <div class="row"><div class="grow"><h3>Skip animations</h3><small>Only the card and the feed, no briefcase</small></div>${tg('skip', st.set.skip)}</div>
  <div class="row"><div class="grow"><h3>Auto-place</h3><small>A new worker who beats your weakest one sits down on their own. Market news is not counted, use Place best for that</small></div>${tg('autoPlace', st.set.autoPlace)}</div>
  <div class="row"><div class="grow"><h3>Time of day</h3></div>${sel('stime', [['auto', 'Day and night cycle'], ['day', 'Always day'], ['night', 'Always night']], st.set.time)}</div>
  <div class="row"><div class="grow"><h3>Auto-sell new duplicates</h3><small>Only for workers you already have in the index</small></div><div class="acts">${[1, 2, 3].map(t => `<button class="btn g" data-act="asell" data-t="${t}" aria-pressed="${!!st.autoSell[t]}">${TIERS[t].n}${st.autoSell[t] ? ' ✓' : ''}</button>`).join('')}</div></div>
  <div class="row"><div class="grow"><h3>Show Roblox reserved zones</h3><small>Where Roblox puts its own menu on phones</small></div><button class="btn aqua" data-act="set" data-k="zones">${st.set.zones ? 'On' : 'Off'}</button></div>
  ${H3('Prototype tools')}
  <div class="row"><div class="grow"><h3>Next deal rarity</h3><small>To preview every animation</small></div>${sel('spv', [[0, 'By the odds']].concat(TIERS.slice(1).map((t, i) => [i + 1, t.n])), st.set.preview)}</div>
  <div class="row"><div class="grow"><h3>Add things</h3></div><div class="acts"><button class="btn lime" data-act="cheat" data-v="m">+$1M</button><button class="btn lime" data-act="cheat" data-v="c">+3 green clovers</button><button class="btn gold" data-act="cheat" data-v="co">+3 golden clovers</button><button class="btn aqua" data-act="cheat" data-v="cd">+1 diamond clover</button><button class="btn lime" data-act="cheat" data-v="i">+1 of each item</button></div></div>
  <div class="row"><div class="grow"><h3>Add things</h3></div><div class="acts"><button class="btn lime" data-act="cheat" data-v="ipo">Money for the next IPO</button></div></div>
  <div class="row"><div class="grow"><h3>Start an event now</h3></div><div class="acts"><button class="btn gold" data-act="cheat" data-v="bus">Coach bus</button><button class="btn gold" data-act="cheat" data-v="rush">Wall Street Rush</button><button class="btn gold" data-act="cheat" data-v="crash">Big crash</button><button class="btn gold" data-act="cheat" data-v="tax">Tax inspector</button><button class="btn gold" data-act="cheat" data-v="news">Market news</button><button class="btn gold" data-act="cheat" data-v="ny">New Year ball drop (20 s)</button></div></div>
  <div class="row"><div class="grow"><h3>Your progress</h3><small>${saveBad ? 'This browser blocks saving. Copy your code.' : 'Saved on this device. Move it to another phone or into the iPhone icon with a code'}</small></div><button class="btn aqua" data-act="gomove">Save code</button></div>
  <div class="row"><div class="grow"><h3>Game version</h3><small>${VER === 'dev' ? 'Local copy' : VER}${verDate ? ', built ' + verDate : ''}. New versions load by themselves.${errLast ? '<br>Last problem: ' + esc(errLast.slice(0, 160)) : ''}</small></div>${VER === 'dev' ? '' : '<button class="btn g" data-act="ver">Check now</button>'}</div>
  <div class="row"><div class="grow"><h3>Start over</h3><small>Deletes your progress in this browser</small></div><button class="btn pink" data-act="reset">${resetArm ? 'Press again to confirm' : 'Reset'}</button></div>`
  }
  if (id === 'market') h = `<p class="note">New stock every 5 minutes, six slots, each one once per player. You see what you buy. Prices are seconds of your income. Next restock in ${fmtT(marketT)}.</p>` + market.map((o, i) => { const [nm, ds] = marketName(o.id); const c = Math.max(50, Math.ceil(baseIncome() * o.sec)); const owned = (o.id.startsWith('c:') && st.charms.owned[o.id.slice(2)]) || (o.id.startsWith('d:') && st.decor[o.id.slice(2)]); return `<div class="row"><div class="grow"><h3>${nm}</h3><small>${ds}</small></div>${o.sold ? '<span class="note">Sold</span>' : owned ? '<span class="note">Already yours</span>' : `<button class="btn lime" data-act="buym" data-i="${i}" data-cost="${c}">$${fmt(c)}</button>`}</div>` }).join('');
  if (id === 'market') { let tot = 0; MARKET.forEach(m => tot += m[1]); h += `<p class="note">Odds per slot: ${MARKET.map(m => marketName(m[0])[0] + ' ' + (m[1] / tot * 100).toFixed(1) + '%').join(', ')}.</p>` }
  if (id === 'ipo') { const rq = ipoReq(), ok = st.cash >= rq, left = UPG.filter(u => st.up[u.id] < u.max), nc = CASES.find(c => c.at === st.ipo + 1), lost = lostItems(), nl = SIGNS[Math.min(st.ipo + 1, 10)], mv = nl !== SIGNS[Math.min(st.ipo, 10)];
    h = `<div class="row"><div class="grow"><small>IPO ${st.ipo + 1} needs</small><div class="big">$${fmt(rq)}</div><span class="bar gn" style="display:block;margin:6px 0"><b style="width:${Math.min(100, st.cash / rq * 100)}%"></b></span><small>You have $${fmt(st.cash)}${ok ? '' : ' · about ' + fmtH(Math.max(0, rq - st.cash) / Math.max(1, income())) + ' at your income'}</small></div></div>
  <div class="row"><div class="grow"><h3>You get</h3><small>${floorsFor(st.ipo + 1) > floorsFor(st.ipo) ? `<b>A new floor for your team, ${FREE_DESKS} desks ready to use</b>, ` : ''}+${st.ipo + 1} share${st.ipo ? 's' : ''} for share upgrades, ${mv ? 'the move to ' + nl.replace(' · ', ', ') + ' with a new office inside' : 'a taller building'}${nc ? ', the ' + nc.n + ' briefcase (luck ×' + nc.b + ', cap ×' + nc.cap + ')' : ''}${st.ipo + 1 === 3 ? ', a second charm slot' : ''}</small></div></div>
  <div class="row"><div class="grow"><h3>${left.length ? 'Upgrades not maxed yet' : 'All upgrades maxed'}</h3><small>${left.length ? left.map(u => u.n + ' ' + st.up[u.id] + '/' + u.max).join(', ') + '. Finish them first or go public now, both work' : 'Nothing left to buy here. Time to go public'}</small></div>${left.length ? '<button class="btn lime" data-act="goups">Upgrades</button>' : ''}</div>
  <div class="kv"><div class="row"><div class="grow"><h3>You keep</h3><small>All workers with mutations and stars, all clovers, charms and decor, shares and share upgrades, briefcase tier, building, index, achievements, leaderboard values</small></div></div><div class="row"><div class="grow"><h3>You lose</h3><small>Money, all money upgrades (desks and Auto-Invest too), consumable items. New upgrade prices ×${IPO_PRICE}</small></div></div></div>
  ${lost.length ? `<div class="row" style="box-shadow:0 0 0 2.5px var(--pink)"><div class="grow"><h3>These items will be lost</h3><small>${lost.join(', ')}. Use them now?</small></div><button class="btn aqua" data-act="goitems">Open items</button></div>` : ''}
  <p class="note">After the IPO: ${lobbyBase() + FREE_DESKS * floorsFor(st.ipo + 1)} desks are ready, ${floorsFor(st.ipo + 1) > floorsFor(st.ipo) ? 'some of them on your new floor. Y' : 'y'}our best workers sit down on their own.</p>
  <button class="btn gold" data-act="ipo" ${ok ? '' : 'disabled'}>${ok ? 'Ring the bell' : 'Not enough money yet'}</button>` }
  if (id === 'subway') h = `<p class="note">Every plot has a stop. Pick where to ride.</p>` + SUBWAY.slice().sort((a, b) => (b.id === 'plaza') - (a.id === 'plaza') || (b.me - a.me)).map(d => { const here = Math.hypot(P.x - d.x, P.z - d.z) < 6; return `<div class="row"><div class="grow"><h3>${esc(d.name)}</h3><small>${d.id === 'plaza' ? 'The Exchange, IPO bell, leaderboards, hot dog stand' : d.me ? 'Your desks and the deal briefcase' : 'Visit another office'}</small></div>${here ? '<span class="note">You are here</span>' : `<button class="btn ${d.id === 'plaza' ? 'gold' : d.me ? 'lime' : 'aqua'}" data-act="ride" data-id="${d.id}">Ride</button>`}</div>` }).join('');
  if (id === 'elevator') { const nf = floorsFor(st.ipo); h = `<p class="note">Your best workers sit in the lobby, the next ones go upstairs. Deals open in the lobby.</p>`;
    for (let f = nf; f >= 0; f--) { const d = floorDesks(f); let b = null; d.ids.forEach(i => { if (!st.desks[i] || i >= deskN()) return; const u = parseK(st.desks[i]).u; if (!b || u.t > b.t) b = u });
      h += `<div class="row"><div class="grow"><h3>${floorName(f)}</h3><small>${d.own ? d.used + ' of ' + d.own + ' desks taken' + (d.own < d.tot ? ' · ' + (d.tot - d.own) + ' more to buy' : '') : d.tot + ' desks to buy in Upgrades'}${b ? ' · best: <b style="color:' + (b.t <= 1 ? '#5E6B7A' : TIERS[b.t].c) + '">' + esc(b.name) + '</b>' : ''}</small></div>${f === curFloor ? '<span class="note">You are here</span>' : `<button class="btn ${f ? 'aqua' : 'lime'}" data-act="floor" data-f="${f}">Go</button>`}</div>` }
    const nx = floorsFor(st.ipo + 1); if (nx > nf) h += `<p class="note">Next IPO: ${nx} floors, room for ${deskCap(st.ipo + 1)} desks.</p>` }
  if (id === 'away') h = awayHtml; if (id === 'ipodone') h = ipoDoneHtml;
  if (id === 'move') h = `<p>The game saves by itself on this device every few seconds. Closing the page is fine.</p>
  <div class="row"><div class="grow"><h3>Got a code?</h3><small>${st.deals < 1 ? 'Played before, for example in Safari? Paste your code to go on there. New here? Close this window.' : 'Loading a code replaces the progress on this device.'}</small><textarea id="cin" rows="2" placeholder="IRNG2…" aria-label="Paste your save code" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="note" id="cinfo" hidden></p></div><div class="acts"><button class="btn aqua" data-act="pastecode">Paste</button><button class="btn lime" data-act="loadcode">Load</button></div></div>
  <div class="row"><div class="grow"><h3>Take your progress with you</h3><small>For another phone, a computer or the iPhone icon. Keep the code to yourself.</small><textarea id="cout" rows="2" readonly aria-label="Your save code"></textarea></div><button class="btn lime" data-act="copycode">Copy code</button></div>`;
  if (id === 'fs') {
    const row = (n, t, d, x) => `<div class="row"><b class="stepn">${n}</b><div class="grow"><h3>${t}</h3><small>${d}</small></div>${x || ''}</div>`;
    h = IPHONE ? `<p>Apple doesn't let websites go full screen on iPhone. Start the game from an icon instead, then it fills the whole screen:</p>${FRAMED ? row('!', 'Open it in Safari first', 'morpixx.github.io/investor-rng') : ''}${row(1, 'Copy your progress', 'The icon has its own save, so take your code with you.', '<button class="btn aqua" data-act="copycode">Copy code</button>')}${row(2, 'Tap Share ' + SHARE, 'The square with the arrow. It can also be inside the menu next to the address.')}${row(3, 'Add to Home Screen', 'Scroll down in the list to find it.')}${row(4, 'Open the new icon', 'Paste the code there and turn the phone sideways.')}`
      : `<p>This browser blocks full screen here.</p>${row(1, 'Open the game in its own tab', 'Chrome, Edge, Firefox or Safari on a computer, Android or iPad.')}${row(2, 'Press the full screen button again', 'Many in-app browsers block it.')}`;
    h += '<button class="btn lime" data-act="close">Back to the game</button>';
  }
  wb.innerHTML = h; fillFaces(wb); wb.scrollTop = sc; if (id === 'workers' && flashK) { cardFlash(flashK[0], flashK[1]); flashK = null }
  if (id === 'move' || id === 'fs') makeCode();
  const on = (sid, f) => { const el = $('#' + sid); if (el) el.onchange = e => f(e.target.value) };
  on('sa', v => st.set.anim = +v); on('stime', v => { st.set.time = v; applySky() }); on('spv', v => st.set.preview = +v); on('sgfx', v => { st.set.gfx = v; st.set.gfxUser = true; setupPost(); applySky() });
  ['smus', 'ssfx'].forEach(sid => { const el = $('#' + sid); if (el) el.oninput = e => { st.set[sid === 'smus' ? 'mus' : 'sfx'] = e.target.value / 100; startMusic(); setVol() } });
  refreshCosts();
}
let codeNow = '', codeFor = null;
function makeCode() { codeNow = ''; codeOut().then(c => { codeNow = c; const f = $('#cout'); if (f) f.value = c }) }
function copyCode() {
  const ok = () => { SFX.coin(); toast('Code copied', 'lime') }, old = () => { const f = document.createElement('textarea'); f.value = codeNow; f.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.append(f); f.select(); f.setSelectionRange(0, codeNow.length); let y = false; try { y = document.execCommand('copy') } catch (e) { } f.remove(); y ? ok() : toast('Hold the code to copy it', 'pink') };
  if (!codeNow) return; try { navigator.clipboard.writeText(codeNow).then(ok, old) } catch (e) { old() }
}
// first press shows what is inside the code, second press loads it
async function loadCode(press) {
  const f = $('#cin'), t = f && f.value.trim(); if (!t) { if (press) f?.focus(); return } const d = await codeIn(t), i = $('#cinfo'); if (!i) return; i.hidden = false;
  if (!d) { codeFor = null; i.textContent = 'This code is not complete. Copy all of it and try again.'; if (press) SFX.no(); return }
  if (press && codeFor === t) { takeSave(d); return } codeFor = t; i.textContent = `Found: $${fmt(d.cash || 0)}, ${Math.floor(d.deals || 0)} deals, IPO ${d.ipo || 0}. Press Load${press ? ' again' : ''} to go on with it.`;
}
$('#wb').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act; saveT = 9; // save right after every press
  if (a === 'up') buyUp(b.dataset.id); if (a === 'sup') buySup(b.dataset.id); if (a === 'use') useItem(b.dataset.id);
  if (a === 'best') { bestPlace(true); if (news && news.m !== 1) qProg('news', 1); SFX.coin(); toast('Best workers placed'); render('workers'); if (st.tut === 4) tutGo(5); if (st.tut === 8 && news && news.practice) { news = null; drawNews(); updNewsMarks(); tutGo(9) } }
  if (a === 'merge') { mergeNote = ''; const k = b.dataset.k, y0 = b.getBoundingClientRect().top; merge(k); render('workers'); const c = document.querySelector(`#wb .wk[data-w="${k}"]`), b2 = c && c.querySelector('[data-act=merge]'); if (c) { c.classList.add('took'); if (b2) $('#wb').scrollTop += b2.getBoundingClientRect().top - y0 } } if (a === 'mergeall') { mergeAll(); render('workers') } if (a === 'sell') { sell(b.dataset.k); render('workers') }
  if (a === 'lock') { const k = b.dataset.k; if (st.locks[k]) delete st.locks[k]; else st.locks[k] = true; SFX.click(); render('workers') }
  if (a === 'mut') { mutate(b.dataset.k, b.dataset.i, +b.dataset.to); render('workers') }
  if (a === 'craft') craft(+b.dataset.i); if (a === 'charm') equipCharm(b.dataset.id);
  if (a === 'tab') { tab[b.dataset.g] = b.dataset.t; render(cur) }
  if (a === 'title') { st.title = b.dataset.t; updTag(); render('index') }
  if (a === 'daily') { grant(DAILY[st.daily.day][1]); toast('Claimed: ' + DAILY[st.daily.day][0], 'lime'); toast('Tomorrow: ' + DAILY[(st.daily.day + 1) % 7][0], 'g'); st.daily.day = (st.daily.day + 1) % 7; st.daily.last = today(); SFX.coin(); drawAll(); render('daily') }
  if (a === 'quest') { const j = +b.dataset.i; st.q.got[j] = true; grant(QPOOL[st.q.list[j]][3]); SFX.coin(); drawAll(); render('quests') }
  if (a === 'qbonus') { st.q.bonus = true; st.cl.g++; SFX.clover(); drawAll(); render('quests') }
  if (a === 'set') { st.set[b.dataset.k] = !st.set[b.dataset.k]; drawStatic(); render('settings') }
  if (a === 'asell') { const t = +b.dataset.t; st.autoSell[t] = !st.autoSell[t]; render('settings') }
  if (a === 'cheat') { const v = b.dataset.v; if (v === 'm') st.cash += 1e6; if (v === 'c') st.cl.g += 3; if (v === 'co') st.cl.o += 3; if (v === 'cd') st.cl.d += 1; if (v === 'i') Object.keys(st.items).forEach(k => st.items[k]++); if (v === 'bus') busCall(); if (v === 'rush') st.boost.rush = 180; if (v === 'crash') crashT = 0; if (v === 'tax') taxT = 0; if (v === 'news') { if (news) news.left = 0; newsT = 0; if (st.tut < TDONE) { toast('Market news starts after the tutorial'); } } if (v === 'ipo') st.cash = Math.max(st.cash, ipoReq()); if (v === 'ny') { nyTest = 20; drawStage() } SFX.coin(); drawAll(); if (['crash', 'tax', 'news', 'rush', 'ny'].includes(v)) closePanel() }
  if (a === 'reset') { if (!resetArm) { resetArm = true; render('settings'); return } resetArm = false; noSave = true; try { localStorage.removeItem(KEY); localStorage.removeItem(BAK) } catch (err) { } location.reload() }
  if (a === 'ver') { b.disabled = true; verCheck(true) }
  if (a === 'gomove') openPanel('move'); if (a === 'copycode') copyCode(); if (a === 'pastecode') { const f = $('#cin'); navigator.clipboard?.readText ? navigator.clipboard.readText().then(t => { f.value = t.slice(0, 400000); loadCode(false) }, () => f.focus()) : f.focus() } if (a === 'loadcode') loadCode(true)
  if (a === 'coach') coachBuy(b.dataset.id); if (a === 'chold') coachHold(b.dataset.id); if (a === 'busg') busBuy(b.dataset.id); if (a === 'gobus') openPanel('coach');
  if (a === 'buym') { const o = market[+b.dataset.i], c = +b.dataset.cost; if (st.cash < c || o.sold) return; st.cash -= c; o.sold = true; if (o.id === 'cg') st.cl.g++; else if (o.id.startsWith('c:')) st.charms.owned[o.id.slice(2)] = true; else if (o.id.startsWith('d:')) { st.decor[o.id.slice(2)] = true; buildDecor() } else st.items[o.id]++; SFX.coin(); drawAll(); render('market') }
  if (a === 'fight') btOpen(st.tower.f + 1); if (a === 'rematch') btOpen(st.tower.f); if (a === 'goranks') openPanel('ranks'); if (a === 'ipo') doIPO(); if (a === 'close') closePanel(); if (a === 'goitems') openPanel('items'); if (a === 'goups') { tab.up = 'cash'; openPanel('upgrades') } if (a === 'ride') rideSubway(b.dataset.id); if (a === 'floor') rideElevator(+b.dataset.f); if (a === 'seefloor') { teleport({ x: toW(myPlot, 5, ELEV.z)[0], z: toW(myPlot, 5, ELEV.z)[1], face: 0 }, true); rideElevator(floorsFor(st.ipo)) } if (a === 'goshares') { tab.up = 'shares'; openPanel('upgrades') }
  if (a === 'aura') { st.aura = st.aura === b.dataset.t ? '' : b.dataset.t; updAura(); render('index') }
  if (a === 'buyr') testBuy(b.dataset.id);
});
// prototype: test Robux purchases for free so their effects can be checked
function testBuy(id) {
  const p = SHOPP.find(x => x[0] === id); if (!p) return; const inc = baseIncome();
  if (p[4] === 'pass') { st.gp[id] = !st.gp[id]; if (id === 'desks5') { bestPlace(false); buildDesks() } if (id === 'amerge' && st.gp.amerge) Object.keys(st.inv).forEach(k => autoMerge(k)); if (id === 'vip') { updTag(); updVip() } toast(p[1] + (st.gp[id] ? ' is on (test)' : ' removed'), st.gp[id] ? 'lime' : 'g') }
  else if (id === 'starter') { if (st.starter) return; st.starter = true; st.charms.owned.cat = true; st.items.potion += 3; st.items.coffee += 5; if (!st.xtitles.includes('Founder')) st.xtitles.push('Founder'); toast('Starter Pack: Lucky Cat, 3 Luck Potions, 5 Coffee, title Founder', 'lime') }
  else { if (id === 'potion15') st.boost.potion += 900; if (id === 'sl2') { st.boost.sl2 += 900; showBanText('You started Server Luck ×2 for everyone (15 min)') } if (id === 'sl5') { st.boost.sl5 += 1800; showBanText('You started Server Luck ×5 for everyone (30 min)') } const cp = { cashS: 1800, cashM: 7200, cashL: 28800 }[id]; if (cp) { const g = inc * cp; st.cash += g; st.earned += g; toast(p[1] + ': +$' + fmt(g), 'lime') } }
  SFX.coin(); drawAll(); render('shop')
}
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.open)));
$('#hud').addEventListener('click', e => { const c = e.target.closest('.cl'); if (!c) return; const id = c.dataset.cl; if (st.cl[id] > 0) { st.armed = st.armed === id ? null : id; SFX.click(); drawClovers() } });
$('#go').addEventListener('click', () => { if (PU.on && !(cool <= 0 && PU.lv < 2 ? (pullEnd(true), !PU.on) : pullTap())) return; if (cool > 0 || cine) return; doDeal(true) });
$('#ride').addEventListener('pointerdown', e => { e.preventDefault(); if (rideSkip) rideSkip() });
$('#pull').addEventListener('pointerdown', e => { e.preventDefault(); pullTap() });
$('#auto').addEventListener('click', () => { if (!st.up.auto) return; st.autoOn = !st.autoOn; SFX.click(); drawGo() });
$('#prompt').addEventListener('click', () => { if (near) near.act() });
if (STANDALONE) $('#fsb').hidden = true; // started from the icon: already full screen
$('#fsb').addEventListener('click', () => { const d = document, el = d.documentElement, no = () => openPanel('fs'); try { if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return } const fn = el.requestFullscreen || el.webkitRequestFullscreen; if (!fn || (d.fullscreenEnabled === false && !d.webkitFullscreenEnabled)) return no(); d.addEventListener('fullscreenerror', no, { once: true }); d.addEventListener('webkitfullscreenerror', no, { once: true }); const p = fn.call(el); if (p && p.catch) p.catch(no) } catch (err) { no() } });
