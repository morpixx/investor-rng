/* ================= COACH BUS =================
   A black and gold double-decker that stops in front of your office now and then. Every 10 minutes there is a 5 % chance,
   only the very first visit is certain, so everybody gets to know it. Coaches raise your income forever, each one can be
   hired once. They are expensive: you can hold one of them and pay later, the price stays the same until the next IPO. */
const BUS_EVERY = 600, BUS_CHANCE = .05, BUS_STAY = 300;
// id, name, rarity, income boost, seconds of income, part of the IPO goal (lowest price), what they say, clothes, gear
const COACHES = [
  ['kevin', 'Coach Kevin', 1, .10, 2400, .0004, 'One more deal! One more!', { look: 'human', fit: 'tee', shirt: '#E8432F', pants: '#22252E', hair: 'buzz', hairc: 0, skin: '#F2C08B', shoes: '#FFFFFF' }, '@gym'],
  ['patty', 'Pep Talk Patty', 2, .15, 4800, .002, 'You are all winners!', { look: 'cap', capc: 0xFF4F8B, girl: 1, fit: 'polo', shirt: '#45C25B', pants: '#FFFFFF', hair: 'pony', hairc: 4, skin: '#C68642', shoes: '#FF4F8B' }, '@pep'],
  ['sensei', 'Sensei Savings', 3, .20, 9000, .01, 'Breathe in. Buy low.', { look: 'human', fit: 'suit', shirt: '#FFFFFF', tie: '#1B1F2B', pants: '#FFFFFF', hair: 'bun', hairc: 7, skin: '#E8B27A', shoes: '#8A5A2B' }, '@sensei'],
  ['ninja', 'Negotiation Ninja', 4, .30, 18000, .04, 'You did not see this offer.', { look: 'human', fit: 'hoodie', shirt: '#23222E', pants: '#23222E', hair: 'none', skin: '#F2C08B', shoes: '#1B1B22' }, '@ninja'],
  ['hunter', 'The Headhunter', 5, .45, 36000, .15, 'I only bring you the best.', { look: 'shades', fit: 'suit', shirt: '#7A4A24', tie: '#FFC928', pants: '#3A2618', hair: 'side', hairc: 1, skin: '#8D5524' }, '@hunter'],
  ['general', 'General Growth', 6, .65, 72000, .4, 'Forward! Upward!', { look: 'captain', fit: 'suit', shirt: '#2F5B3A', tie: '#FFC928', pants: '#22402A', hair: 'short', hairc: 7, skin: '#F2C08B' }, '@general'],
  ['x', 'Coach X', 7, 1, 172800, 1, 'Nobody can know I was here.', { look: 'human', fit: 'suit', shirt: '#14121F', tie: '#22FFB0', pants: '#14121F', hair: 'none', skin: '#2B2F3A' }, '@x']
];
const coachBy = id => COACHES.find(c => c[0] === id);
// rare goods on the bus: id, name, what it does, seconds of income, part of the IPO goal, weight for the last shelf
const BUSG = { cg: ['Green clover', CLV[0][4] + ' luck for one deal, always ' + CLMIN[0] + ' or better', 3600, .002], co: ['Golden clover', CLV[1][4] + ' luck for one deal, always ' + CLMIN[1] + ' or better', 36000, .15], cd: ['Diamond clover', CLV[2][4] + ' luck for one deal, always ' + CLMIN[2] + ' or better', 144000, 1, 40], rainbow: ['Rainbow Spray', 'Turns one worker rainbow (×10)', 43200, .2, 40], star: ['Server Luck Star', '×2 luck for everyone on the server for 5 min', 7200, .01, 20] };
const BUSW = [0, 30, 24, 18, 12, 8, 6, 5]; // chance weights of the seats by rarity
function coachInc() { let v = 0; COACHES.forEach(c => { if (st.coach.own[c[0]]) v += c[3] }); return v }
const coachN = () => COACHES.filter(c => st.coach.own[c[0]]).length;
const busPrice = (sec, part) => { const v = Math.max(2000, baseIncome() * sec, ipoReq() * part), e = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 2)); return Math.ceil(v / e) * e };
const busHere = () => st.coach.left > 0;
function busStock() {
  const L = COACHES.filter(c => !st.coach.own[c[0]] && st.coach.hold !== c[0]), out = [];
  while (L.length && out.length < 3) { let tot = 0; L.forEach(c => tot += BUSW[c[2]]); let r = Math.random() * tot, i = 0; while (i < L.length - 1 && (r -= BUSW[L[i][2]]) > 0) i++; const c = L.splice(i, 1)[0]; out.push([c[0], busPrice(c[4], c[5])]) }
  out.sort((a, b) => coachBy(a[0])[2] - coachBy(b[0])[2]); let r = Math.random() * 100, last = 'cd'; for (const k of ['cd', 'rainbow', 'star']) { r -= BUSG[k][4]; if (r <= 0) { last = k; break } }
  return out.concat(['cg', 'co', last].map(k => [k, busPrice(BUSG[k][2], BUSG[k][3])]))
}
function busCall() { const C = st.coach; if (busHere()) return; C.n++; C.stock = busStock(); C.left = BUS_STAY; C.t = BUS_EVERY; showBanText('The coach bus stops at your office!'); SFX.horn(); setTimeout(() => SFX.horn(), 260); busShow(true); drawEvent() }
function coachTick(dt) {
  const C = st.coach; if (st.tut < TDONE || BT.on) return; // the bus waits while you are in the tower
  if (busHere()) { C.left -= dt; if (C.left <= 0) { C.left = 0; C.stock = []; busLeave(); drawEvent(); if (cur === 'coach') render('coach') } return }
  C.t -= dt; if (C.t > 0) return; C.t = BUS_EVERY; if (C.n === 0 || Math.random() < BUS_CHANCE) busCall()
}
// ---- buying ----
function coachBuy(id) {
  const c = coachBy(id), C = st.coach, off = C.stock.find(o => o[0] === id && !o[2]), price = C.hold === id ? C.holdP : off ? off[1] : 0; if (!c || !price || C.own[id] || st.cash < price) return;
  st.cash -= price; C.own[id] = true; if (C.hold === id) { C.hold = ''; C.holdP = 0 } if (off) off[2] = 1;
  SFX.fan(); buzz([30, 60, 90]); showBanText(c[1] + ' works for you: +' + Math.round(c[3] * 100) + '% income forever'); teamReact('cheer', 2.6); st.feed.unshift([c[2], c[1]]); st.feed.length = Math.min(st.feed.length, 3); coachMoveIn(id); drawAll(); save(); if (cur) render(cur)
}
function coachHold(id) {
  const C = st.coach, off = C.stock.find(o => o[0] === id && !o[2]); if (C.hold === id) { C.hold = ''; C.holdP = 0 } else { if (!off || C.own[id]) return; C.hold = id; C.holdP = off[1]; toast(coachBy(id)[1] + ' waits for you. Pay in Upgrades, Coaches', 'gold') } SFX.click(); save(); render(cur)
}
function busBuy(id) { const o = st.coach.stock.find(x => x[0] === id && !x[2]); if (!o || !BUSG[id] || st.cash < o[1]) return; st.cash -= o[1]; o[2] = 1; if (id === 'cg') st.cl.g++; else if (id === 'co') st.cl.o++; else if (id === 'cd') st.cl.d++; else st.items[id]++; SFX.clover(id === 'cd' ? 2 : id === 'co' ? 1 : 0); drawAll(); save(); render(cur) }
// ---- windows ----
const coachFace = (i, off) => `<canvas class="pf" width="132" height="132" data-p="c${i}|0${off ? '|x' : ''}" aria-hidden="true"></canvas>`;
function coachCard(c, price, o) {
  const i = COACHES.indexOf(c), own = st.coach.own[c[0]], held = st.coach.hold === c[0]; let b = '';
  if (own) b = '<span class="btn g dis">Works for you</span>'; else if (price) b = `<button class="btn lime" data-act="coach" data-id="${c[0]}" data-cost="${price}">$${fmt(price)}</button>${st.cash < price || held ? `<button class="btn g sm" data-act="chold" data-id="${c[0]}" aria-pressed="${held}">${held ? 'Stop holding' : 'Hold, pay later'}</button>` : ''}`; else b = '<span class="btn g dis">Comes with the bus</span>';
  return `<div class="card wk co${own ? ' on' : ''}" style="--rc:${TIERS[c[2]].c}"><div class="pw">${coachFace(i, !own && !price)}</div><div class="wi"><h3>${esc(c[1])}</h3><span class="in">+${Math.round(c[3] * 100)}% income</span><small><span class="ti">${TIERS[c[2]].n}</span>${o && o.q ? '<br>' + esc(c[6]) : ''}</small></div><div class="cb">${b}</div></div>`
}
const busOdds = () => { let t = 0; BUSW.forEach(w => t += w); return COACHES.map(c => c[1] + ' ' + (BUSW[c[2]] / t * 100).toFixed(0) + '%').join(', ') };
function coachHTML() { // the shop on the bus
  const C = st.coach; if (!busHere()) return '<p class="note">The bus is gone. It comes back: every 10 minutes there is a 5% chance.</p>' + coachListHTML();
  const cs = C.stock.filter(o => coachBy(o[0])), gs = C.stock.filter(o => BUSG[o[0]]);
  return `<p class="note">Every coach raises your income forever. The bus leaves in <b id="busleft">${fmtT(C.left)}</b>. Not enough money? Hold one coach: the price stays the same until your next IPO.</p>${cs.length ? `<div class="cards">${cs.map(o => coachCard(coachBy(o[0]), o[1], { q: 1 })).join('')}</div>` : '<p class="note">You already hired everybody!</p>'}
  ${H3('Rare goods')}<div class="cards">${gs.map(o => { const g = BUSG[o[0]]; return `<div class="card"><div class="ch"><span class="itc" style="--rc:#FFB000">${busIcon(o[0])}</span><div><h3>${g[0]}</h3><small>${g[1]}</small></div></div>${o[2] ? '<span class="btn g dis">Sold</span>' : `<button class="btn gold" data-act="busg" data-id="${o[0]}" data-cost="${o[1]}">$${fmt(o[1])}</button>`}</div>` }).join('')}</div>
  <p class="note">Three coaches ride along each time. Chance for each seat: ${busOdds()}. Third shelf: Diamond clover 40%, Rainbow Spray 40%, Server Luck Star 20%.</p>`
}
const busIcon = id => { const j = { cg: 0, co: 1, cd: 2 }[id]; return j === undefined ? icon(id) : `<svg viewBox="0 0 18 20" aria-hidden="true"><g fill="${CLV[j][2]}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g><path d="M9 9l5 10" stroke="${CLV[j][2]}" stroke-width="2" stroke-linecap="round"/></svg>` };
function coachListHTML() { // tab in Upgrades: everybody at a glance, also the one you hold
  const C = st.coach;
  return `<p class="note">${coachN()} of ${COACHES.length} coaches work for you: <b>+${Math.round(coachInc() * 100)}% income</b>. They come with the black and gold coach bus in front of your office. ${busHere() ? 'It is here right now!' : `Every 10 minutes there is a 5% chance, next one in ${fmtT(C.t)}.`}</p>${busHere() ? '<div class="row"><div class="grow"><h3>The coach bus is here</h3></div><button class="btn gold" data-act="gobus">Open</button></div>' : ''}<div class="cards">${COACHES.map(c => coachCard(c, C.hold === c[0] ? C.holdP : 0)).join('')}</div>`
}
// ---- the people ----
Object.assign(GEAR, {
  '@gym': k => { k.R().c(.05, .05, .95, M(STEEL), 0, 0, .02, { z: Math.PI / 2 }); [-1, 1].forEach(s => k.c(.3, .3, .13, INK, s * .36, 0, .02, { z: Math.PI / 2 }).c(.31, .31, .04, G('#FF4A3C'), s * .36, 0, .02, { z: Math.PI / 2 }).c(.21, .21, .1, INK, s * .48, 0, .02, { z: Math.PI / 2 })); k.on(HD).b(.98, .13, .9, '#FFFFFF', 0, 2.02 + .62, 0, { r: .05 }).b(.99, .04, .91, '#E8432F', 0, 2.02 + .62, 0, { r: .02 }); k.on(UT).b(.03, .5, .03, INK, .1, 1.72, .27).b(.14, .1, .1, M(GOLD_), .1, 1.46, .3); k.L().c(.09, .09, .34, '#3E9CFF', 0, .06, .04).c(.05, .05, .1, '#FFFFFF', 0, .28, .04) },
  '@pep': k => { k.R().grip(.36, INK).n(.36, .7, '#FFB000', 0, .72, 0, { x: Math.PI, n: 18 }).t(.35, .05, '#FFFFFF', 0, 1.06, 0, { x: Math.PI / 2 }).c(.09, .12, .22, '#FFFFFF', 0, .3, 0);[1.25, 1.45].forEach((y, i) => k.t(.24 + i * .14, .028, G('#FFE27A'), 0, y, 0, { x: Math.PI / 2 })); k.L(1, .05); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1 - i / 7.5, r = Math.sqrt(Math.max(0, 1 - y * y)); k.n(.09, .5, i % 2 ? '#FF4F8B' : '#FFFFFF', Math.cos(a) * r * .2, .1 + y * .2, .05 + Math.sin(a) * r * .2, { x: Math.sin(a) * r * 1.5, z: -Math.cos(a) * r * 1.5 + (y < 0 ? Math.PI : 0) }) } k.on(UT).e([[-.13, .14], [0, .2], [.13, .14], [.1, -.1], [0, -.18], [-.1, -.1]], .05, M(GOLD_), 0, 1.55, .28) },
  '@sensei': k => { k.R(1.05).c(.055, .055, 2.5, '#8A5A2B', 0, .35, 0);[1.15, 1.35].forEach(y => k.b(.1, .06, .1, M(GOLD_), 0, y, 0)); k.b(.72, .46, .06, '#6B3A20', 0, 1.72, 0).b(.6, .34, .08, '#F3E3C2', 0, 1.72, 0);[-.18, 0, .18].forEach((x, i) => { k.c(.012, .012, .36, INK, x, 1.72, .05); [0, 1, 2].forEach(j => k.o(.055, G(i === 1 ? '#FFB000' : '#FF4A3C'), x, 1.6 + j * .1 + (i === 1 && j === 2 ? .04 : 0), .05)) }); k.on(HD).b(.98, .14, .9, '#C0262E', 0, 2.62, 0, { r: .05 }).b(.12, .5, .04, '#C0262E', -.12, 2.4, -.5, { z: .25 }).b(.12, .42, .04, '#C0262E', .06, 2.42, -.5, { z: -.2 }); k.on(LT).b(1, .16, .58, '#1B1F2B', 0, 1.2, 0).b(.14, .4, .06, '#1B1F2B', .12, 1, .3, { z: .15 }) },
  '@ninja': k => { const s = () => k.grip(.42, INK).b(.26, .06, .16, M(GOLD_), 0, .24, 0).e([[-.06, 0], [.06, 0], [.1, .9], [.02, 1.35], [-.03, .95]], .05, M(STEEL), 0, .27, 0).e([[.04, 0], [.07, 0], [.12, .9], [.03, 1.36], [.07, .9]], .07, G('#A24CFF', 1.2), 0, .27, 0); k.R(); s(); k.L(); s(); k.on(HD).b(.95, .4, .9, '#23222E', 0, 2.2, 0, { r: .1 }).b(.95, .3, .9, '#23222E', 0, 2.78, 0, { r: .12 }).b(.96, .1, .91, G('#A24CFF', .9), 0, 2.7, 0, { r: .04 }).b(.1, .6, .05, '#A24CFF', .1, 2.4, -.52, { z: -.35 }).b(.1, .5, .05, '#A24CFF', -.08, 2.42, -.52, { z: .3 }); k.F(1.4);[0, 2.09, 4.19].forEach(a => k.put(new T.OctahedronGeometry(.17), M(STEEL), Math.cos(a) * 1.45, .2, Math.sin(a) * 1.45, { s: [1.3, 1.3, .3], y: -a })); k.armor(M('#2B2F45'), G('#A24CFF'), 'al') },
  '@hunter': k => { k.R(1.1).grip(.44, INK).c(.07, .07, .9, M(GOLD_), 0, .6, 0).c(.4, .2, .55, M(GOLD_), 0, 1.35, 0, { n: 20 }).c(.42, .42, .07, M('#FFE9A8'), 0, 1.64, 0, { n: 20 }).t(.2, .045, M(GOLD_), -.42, 1.4, 0).t(.2, .045, M(GOLD_), .42, 1.4, 0).put(new T.OctahedronGeometry(.17), G('#FFE27A', 1.3), 0, 1.82, 0); k.L(1, .06).b(.56, .74, .08, '#6B3A20', 0, .1, .14).b(.5, .62, .1, '#FFFDF5', 0, .06, .145).b(.3, .06, .12, M(STEEL), 0, .44, .14);[0, 1, 2].forEach(i => k.b(.32, .035, .12, i ? '#8FA3C0' : '#2BA84A', 0, .22 - i * .14, .15)); k.pads('#5B3418', M(GOLD_), 1.1).cape('#3A2618', M(GOLD_), 1.3).armor(M(GOLD_), '#5B3418', 'al'); k.F(.7);[0, 2.09, 4.19].forEach(a => k.b(.3, .38, .04, '#FFFDF5', Math.cos(a) * 1.55, .3, Math.sin(a) * 1.55, { y: -a + 1.57 }).b(.18, .1, .05, G('#FFB000'), Math.cos(a) * 1.55, .38, Math.sin(a) * 1.55, { y: -a + 1.57 })) },
  '@general': k => { k.R(1.15).c(.055, .055, 2.4, M(GOLD_), 0, .4, 0).b(1, .66, .05, '#C0262E', .54, 1.25, 0).e([[-.34, -.2], [-.12, .02], [.02, -.08], [.24, .16], [.16, .22], [.38, .26], [.36, .04], [.29, .1], [.04, -.18], [-.11, -.08], [-.29, -.26]], .08, G('#FFE27A'), .54, 1.24, 0).n(.1, .32, M(GOLD_), 0, 1.76, 0); k.pads(M('#2F5B3A'), M(GOLD_), 1.3).armor(M('#2F5B3A'), M(GOLD_)).cape('#7A1030', M(GOLD_), 1.4); k.on(UT);[['#FF4A5E', -.3], ['#2E8BFF', -.17], ['#7EE33E', -.04]].forEach(([c, x]) => k.b(.1, .1, .05, G(c), x, 1.88, .36).c(.055, .055, .05, M(GOLD_), x, 1.77, .37, { x: Math.PI / 2 })); k.F(.8);[0, 2.09, 4.19].forEach(a => { const x = Math.cos(a) * 1.65, z = Math.sin(a) * 1.65; k.c(.1, .1, .4, '#FFFFFF', x, .2, z).n(.1, .2, '#E8432F', x, .5, z).n(.09, .3, G('#FFB000'), x, -.12, z, { x: Math.PI }) }) },
  '@x': k => { k.R(1.2).c(.055, .055, 2.2, M('#2B2F45'), 0, .3, 0).t(.46, .08, M('#2B2F45'), 0, 1.72, 0).t(.36, .035, G('#22FFB0', 1.3), 0, 1.72, 0).b(.05, .3, .06, G('#FFFFFF', 1.4), 0, 1.84, 0).b(.22, .05, .06, G('#FFFFFF', 1.4), .09, 1.72, 0).c(.05, .05, .14, M(STEEL), 0, 2.24, 0); k.on(HD).b(1, .96, .5, '#14121F', 0, 2.5, -.26, { r: .16 }).b(1.02, .26, .98, '#14121F', 0, 2.9, -.02, { r: .12 }).b(.72, .17, .07, G('#22FFB0', 1.4), 0, 2.52, .44, { r: .05 }); k.pads(INK, G('#22FFB0'), 1.25).armor(M('#1B1F2B'), G('#22FFB0')).core(G('#22FFB0', 1.5), INK).cape('#0B0814', G('#22FFB0'), 1.5); k.wings(.5, s => [[1.35, .85], [1.2, .35], [.95, -.12]].forEach(([x, y], i) => k.b(.62, .4, .03, H('#22FFB0'), s * (x - .2), y, -.05 * i, { z: s * .2 }).b(.62, .035, .04, G('#22FFB0'), s * (x - .2), y + .2, -.05 * i, { z: s * .2 }).b(.4, .03, .04, G('#FFFFFF'), s * (x - .22), y, -.05 * i, { z: s * .5 }))); k.F(.6).t(1.6, .03, G('#22FFB0', 1.2), 0, -.2, 0, { x: Math.PI / 2, n: 44 });[0, 1.57, 3.14, 4.71].forEach(a => k.b(.34, .22, .03, G('#22FFB0', 1), Math.cos(a) * 1.6, -.2, Math.sin(a) * 1.6, { y: -a + 1.57 })) }
});
function coachAvatar(i, lo) { const c = COACHES[i], o = c[7]; return makeAvatar(Object.assign({ key: 'c' + i + (lo ? '|lo' : ''), gear: c[8], lo }, o, { hairc: HAIRC[o.hairc || 0] })) }
// ---- the bus: drives in, opens the door, three coaches step out ----
const BUSX = -23.8, BUSZ = 94, BUS = { g: null, ph: '', t: 0, avs: [], inter: null, col: null, lamp: null };
function buildBus() {
  const g = BUS.g = new T.Group(), B = new Batch(), bk = mat(0x15161D, { metalness: .5, roughness: .28 }), gd = mat(0xF2B52E, { metalness: .8, roughness: .3 }), gl = mat(0x24344A, { roughness: .1, metalness: .5 }), lit = mat(0xFFE2A0, { emissive: 0xFFC860, emissiveIntensity: .9 }), tire = mat(0x1C1C1C, { roughness: .8 }), rd = mat(0xB0182C, { roughness: .8 });
  B.box(9.4, 2, 2.6, bk, 0, .45, 0, { r: .28 }); B.box(9.3, 1.75, 2.54, bk, 0, 2.5, 0, { r: .3 }); B.box(9.44, .12, 2.64, gd, 0, 2.42, 0, { r: .04 }); B.box(9.44, .1, 2.64, gd, 0, .72, 0, { r: .03 }); B.box(8.6, .12, 2.2, gd, 0, 4.22, 0, { r: .05 });
  for (let i = 0; i < 6; i++) [1.29, -1.29].forEach(z => { B.box(1.2, .95, .06, i % 2 ? lit : gl, -3.6 + i * 1.4, 2.95, z, { r: .05 }); if (!(z > 0 && i === 4)) B.box(1.2, .82, .06, i % 3 === 1 ? lit : gl, -3.6 + i * 1.4, 1.35, z * 1.01, { r: .05 }) });
  B.box(.08, 1.2, 2.2, gl, 4.7, 1.2, 0, { r: .05 }); B.box(.08, 1.05, 2.2, gl, 4.64, 2.85, 0, { r: .05 }); B.box(1.15, 1.75, .1, mat(0xFFF1C4, { emissive: 0xFFD98A, emissiveIntensity: 1 }), 2, .5, 1.28, { r: .04 }); // the open door
  [-.85, .85].forEach(z => { B.box(.06, .26, .5, mat(0xFFF6C8, { emissive: 0xFFF2B0, emissiveIntensity: 1.4 }), 4.72, .78, z, { r: .05 }); B.box(.06, .22, .42, mat(0xFF3B3B, { emissive: 0xFF2020, emissiveIntensity: 1.2 }), -4.72, .8, z, { r: .04 }) });
  [[-3, 1.18], [3.4, 1.18], [-3, -1.18], [3.4, -1.18]].forEach(([x, z]) => { const w = geoCyl(.55, .55, .36, 20).clone(); w.rotateX(Math.PI / 2); B.add(w, tire, x, .55, z); const h = geoCyl(.26, .26, .4, 14).clone(); h.rotateX(Math.PI / 2); B.add(h, gd, x, .55, z) });
  B.done(g); const s = new T.MeshBasicMaterial({ map: signTex('THE COACH BUS', '#15161D', '#FFD24A', 1024, 128, '900 88px Overpass, Arial, sans-serif'), toneMapped: false }), pl = new T.PlaneGeometry(6.4, .8);
  [[0, 1.34, 0], [0, -1.34, Math.PI]].forEach(([x, z, r]) => { const m = mesh(pl, s, x, 2.18, z, g, { noCast: true }); m.rotation.y = r }); const f = mesh(new T.PlaneGeometry(1.9, .42), new T.MeshBasicMaterial({ map: signTex('+% INCOME', '#15161D', '#7CFF9A', 512, 116, '900 80px Overpass, Arial, sans-serif'), toneMapped: false }), 4.77, 2.55, 0, g, { noCast: true }); f.rotation.y = Math.PI / 2;
  const ex = BUS.ex = new T.Group(), E = new Batch(); for (let i = 0; i < 8; i++) E.box(.9, .07, 1.5, i % 2 ? gd : bk, -3.15 + i * .9, 2.32, 2, { r: .02 }); E.box(7.6, .05, 2.3, rd, 0, .28, 2.9, { r: .02 }); [[-3.7, 1.9], [3.7, 1.9], [-3.7, 3.9], [3.7, 3.9]].forEach(([x, z]) => { E.box(.12, 1.05, .12, gd, x, .25, z, { r: .04 }); E.add(new T.SphereGeometry(.13, 10, 8), gd, x, 1.38, z) }); E.done(ex); g.add(ex); // awning, red carpet, posts
  const sh = blobShadow(3.2); sh.scale.set(1.9, .75, 1); sh.position.y = .06; g.add(sh); const hl = new T.Mesh(PLANE_FLAT(4, 9), headMat); hl.rotation.y = 0; const hp = new T.Group(); hp.rotation.y = Math.PI / 2; hp.position.set(9, .08, 0); hp.add(hl); g.add(hp); hl.renderOrder = 2; S.add(g); g.visible = false
}
function busPeople() {
  busClear(); st.coach.stock.forEach(o => { const i = COACHES.findIndex(c => c[0] === o[0]); if (i < 0 || o[2]) return; const n = BUS.avs.length, c = COACHES[i], av = coachAvatar(i), x = BUSX - 2.5 + n * 2.5, z = BUSZ + 3.1, sh = blobShadow(.8), tag = tagSprite(c[1], TIERS[c[2]].c, 2.7), t2 = tagSprite('+' + Math.round(c[3] * 100) + '%', '#2BA84A', 2); av.g.position.set(x, .3, z); av.g.scale.setScalar(.001); S.add(av.g, sh, tag, t2); sh.position.set(x, .36, z); tag.position.set(x, 3.65, z); t2.position.set(x, 4.35, z); tag.visible = t2.visible = false;
    BUS.avs.push({ av, sh, tag, t2, id: c[0], c, d: .5 + n * .45, t: 0, next: rnd(3, 6) }) })
}
function busDrop(q) { S.remove(q.sh, q.tag, q.t2);[q.tag, q.t2].forEach(s => { s.material.map.dispose(); s.material.dispose() }); q.sh.geometry.dispose(); q.sh.material.dispose() }
function busClear() { BUS.avs.forEach(q => { S.remove(q.av.g); dropAvatar(q.av); busDrop(q) }); BUS.avs = [] }
function busShow(drive) {
  if (!ok3d || !S) return; if (!BUS.g) buildBus(); BUS.g.visible = true; BUS.ph = drive ? 'in' : 'here'; BUS.t = 0; BUS.ex.visible = !drive; BUS.g.position.set(drive ? -76 : BUSX, 0, BUSZ); if (!drive) busPeople(); busSolid(true)
}
function busSolid(on) {
  if (BUS.inter) { INTER.splice(INTER.indexOf(BUS.inter), 1); BUS.inter = null } if (BUS.col) { const i = COL.indexOf(BUS.col); if (i >= 0) COL.splice(i, 1); BUS.col = null } if (BUS.lamp) { const i = LAMPS.indexOf(BUS.lamp); if (i >= 0) LAMPS.splice(i, 1); BUS.lamp = null } if (!on || BUS.ph !== 'here') return;
  BUS.inter = { x: BUSX, z: BUSZ + 4, r: 4.6, label: 'The coach bus', act: () => openPanel('coach') }; INTER.push(BUS.inter); BUS.lamp = { x: BUSX, z: BUSZ + 5, y: 4.2 }; LAMPS.push(BUS.lamp); collide(BUSX - 4.7, BUSX + 4.7, BUSZ - 1.3, BUSZ + 1.3, 0, 4.3); BUS.col = COL[COL.length - 1];
  if (P.x > BUSX - 5 && P.x < BUSX + 5 && P.z > BUSZ - 1.7 && P.z < BUSZ + 1.7) P.z = BUSZ + 2.2 // nobody ends up inside the bus
}
function busLeave() { if (!BUS.g || !BUS.ph) return; BUS.ph = 'out'; BUS.t = 0; BUS.ex.visible = false; busSolid(false); SFX.horn(); busClear() }
function updBus(dt) {
  if (!ok3d) return; updCoachRoom(dt); if (!BUS.ph) { if (busHere()) busShow(false); return } if (!busHere() && BUS.ph !== 'out') { busLeave(); return } const g = BUS.g; BUS.t += dt; const t = BUS.t;
  if (BUS.ph === 'in') { const x = Math.min(1, t / 4.2), e = 1 - Math.pow(1 - x, 2.4); g.position.x = lerp(-76, BUSX, e); g.rotation.z = x < 1 ? -.02 * Math.sin(x * 3.14) : 0; g.position.y = Math.abs(Math.sin(t * 13)) * .03 * (1 - x); if (x >= 1) { BUS.ph = 'here'; BUS.t = 0; g.position.set(BUSX, 0, BUSZ); g.rotation.z = 0; BUS.ex.visible = true; SFX.clunk(0); wfx().hit(new T.Vector3(BUSX, .6, BUSZ + 2), '#FFD24A', .9, { ground: .3 }); busPeople(); busSolid(true) } }
  else if (BUS.ph === 'out') { const x = Math.min(1, t / 5); g.position.x = lerp(BUSX, 90, x * x * x); if (x >= 1) { BUS.ph = ''; g.visible = false } }
  if (BUS.ph !== 'here') return; const far = Math.hypot(P.x - BUSX, P.z - BUSZ) > 55 || curFloor > 0;
  BUS.avs.forEach(q => { q.t += dt; const s = clamp((q.t - q.d) / .4, 0, 1); if (s <= 0) return; if (!q.up) { q.up = true; q.tag.visible = q.t2.visible = true; wfx().hit(new T.Vector3(q.av.g.position.x, 1, q.av.g.position.z), TIERS[q.c[2]].c === '#2B2F3A' ? '#22FFB0' : TIERS[q.c[2]].c, .5, { ground: .3 }); SFX.ding(); playAct(q.av, 'cheer', { full: true }) } if (s < 1 || q.s !== 1) { q.s = s; q.av.g.scale.setScalar(Math.max(.001, easeOutBack(s))) }
    if (far) return; q.next -= dt; if (q.next < 0) { q.next = rnd(4, 8); playAct(q.av, pick(['cheer', 'wave', 'thumbs', 'yes', 'raise']), { full: false }) } q.av.g.rotation.y = 0; const dx = P.x - q.av.g.position.x, dz = P.z - q.av.g.position.z; q.av.look = Math.hypot(dx, dz) < 9 && dz > 0 ? [clamp(Math.atan2(dx, dz), -1, 1), 0] : null; animAvatar(q.av, dt, 'idle', 0, 0) })
}
// ---- hired coaches stand in your lobby and cheer the team on ----
const CR = { g: null, L: [], sig: '' }, crSpot = i => [[-7.6, -11.7], [-9.4, -12.4], [-7.6, -13.6], [-9.4, -14.3], [-7.6, -15.5], [-9.4, -16.2], [9.5, -11.9]][i];
function updCoachRoom(dt) {
  if (!myPlot) return; const ids = COACHES.map((c, i) => i).filter(i => st.coach.own[COACHES[i][0]]), sig = ids.join(); if (!CR.g) { CR.g = new T.Group(); myPlot.g.add(CR.g) }
  if (sig !== CR.sig) { CR.sig = sig; CR.L = CR.L.filter(q => { if (ids.includes(q.i)) return true; CR.g.remove(q.av.g, q.sh); dropAvatar(q.av); return false }); ids.forEach(i => { if (CR.L.some(q => q.i === i)) return; const [x, z] = crSpot(i), av = coachAvatar(i), sh = blobShadow(.8); av.g.position.set(x, .26, z); av.g.rotation.y = x < 0 ? .9 : -.9; sh.position.set(x, .29, z); CR.g.add(av.g, sh); CR.L.push({ i, av, sh, next: rnd(1, 5), walk: null }) }) }
  if (!CR.L.length) return; const vis = curFloor === 0; if (CR.g.visible !== vis) CR.g.visible = vis; if (!vis) return; const [ox, oz] = toW(myPlot, 0, -18); if (Math.hypot(P.x - ox, P.z - oz) > 46 && !CR.L.some(q => q.walk)) return;
  CR.L.forEach(q => {
    const w = q.walk, g = q.av.g; if (w) { const a = w.p[w.k], b = w.p[w.k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); w.s += 5.2 * dt; const f = Math.min(1, w.s / d); g.position.set(lerp(a[0], b[0], f), .26, lerp(a[1], b[1], f)); q.sh.position.set(g.position.x, .29, g.position.z); g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); animAvatar(q.av, dt, 'walk', 5.2, 0); if (f >= 1) { w.k++; w.s = 0; if (w.k >= w.p.length - 1) { q.walk = null; g.rotation.y = g.position.x < 0 ? .9 : -.9; playAct(q.av, 'cheer', { full: true }) } } return }
    q.next -= dt; if (q.next < 0) { q.next = rnd(5, 11); playAct(q.av, pick(['cheer', 'thumbs', 'yes', 'raise', 'wave']), { full: false }) } animAvatar(q.av, dt, 'idle', 0, 0)
  })
}
function coachMoveIn(id) { // from the bus into the office on foot
  if (!ok3d || !myPlot) return; const k = BUS.avs.findIndex(q => q.id === id); updCoachRoom(0); const q = CR.L.find(c => COACHES[c.i][0] === id); if (!q) return;
  if (k < 0) { playAct(q.av, 'cheer', { full: true }); return } const b = BUS.avs.splice(k, 1)[0], bx = b.av.g.position.x, bz = b.av.g.position.z; S.remove(b.av.g); dropAvatar(b.av); busDrop(b); wfx().hit(new T.Vector3(bx, 1.2, bz), '#FFD24A', 1.1, { ground: .3 });
  const loc = (x, z) => myPlot.rot ? [myPlot.cx - x, myPlot.cz - z] : [x - myPlot.cx, z - myPlot.cz], to = [q.av.g.position.x, q.av.g.position.z]; q.walk = { k: 0, s: 0, p: [loc(bx, bz), loc(-17, 100.5), [0, -9.5], [to[0] * .75, -11.2], to] }; q.av.g.position.set(q.walk.p[0][0], .26, q.walk.p[0][1])
}
