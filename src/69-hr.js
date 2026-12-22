/* ================= HR DEPARTMENT AND FUSION LAB (tabs in the Team window) =================
   Recruiters: a worker leaves the desk and makes deals of their own, with your luck times their own luck, every 10
   seconds, also while you are away. They only bring Rare or better, the rest is paid out as money.
   Fusion: three certain workers become one that no briefcase has. A wrong mix costs nothing and says how many fit. */
const HR_T = 10, HRL = [0, 1, 1.3, 1.7, 2.3, 3, 5, 8, 12, 18, 30, 50], HR_AT = [1, 3, 6, 9]; // own luck by rarity, IPOs that open a table
const hrN = () => HR_AT.filter(i => st.ipo >= i || st.hold.n).length + (st.gp.hr2 && (st.ipo >= 1 || st.hold.n) ? 2 : 0);
const hrLuck = k => { const { u, s } = parseK(k); return HRL[u.t] * (1 + .25 * s) }, hrOn = () => st.hr.s.slice(0, hrN());
function hrPut(k) { if (!(st.inv[k] > 0) || st.hr.s.length >= hrN() || st.locks[k]) return; removeUnit(k, 1); st.hr.s.push(k); if (st.set.autoPlace) bestPlace(false); else syncDesks(); SFX.lvl(); teamReact('wave', 1.6); drawAll(); save() }
function hrBack(i) { const k = st.hr.s[i]; if (!k) return; st.hr.s.splice(i, 1); st.inv[k] = (st.inv[k] || 0) + 1; placeNew(k); syncDesks(); SFX.click(); drawAll(); save() }
const rollMut = () => { const mb = 1 + .05 * st.sup.mut, r = Math.random(); return r < MUT[3].p * mb ? 3 : r < (MUT[2].p + MUT[3].p) * mb ? 2 : r < (MUT[1].p + MUT[2].p + MUT[3].p) * mb ? 1 : 0 };
function hrTick(dt) {
  const L = hrOn(); if (!L.length || BT.on || cine) return; st.hr.t -= dt; if (st.hr.t > 0) return; st.hr.t = Math.max(0, st.hr.t + HR_T);
  L.forEach(k => {
    const t = rollTier(luckNow() * hrLuck(k)), u = pick(pool(t)), m = rollMut(); st.hr.n++; if (t < 3 && !m) { const g = u.inc * 60 * mult(); st.cash += g; st.earned += g; return }
    const o = addUnit(u, m), e = { u, m, isNew: o.isNew, k: o.k, sold: o.sold || 0 }, r = { best: e, all: [e], item: null, deskI: -1 }; st.hr.log.unshift([t, u.name, parseK(k).u.name]); st.hr.log.length = Math.min(5, st.hr.log.length); if (!e.sold && pullWorthy(r)) pullLater(r)
  }); syncDesks(); checkAch(); if (cur === 'workers' && tab.wk === 'hr') render('workers')
}
// everything the recruiters did while the game was closed: counted first, handed in at the end
function hrAway(sec) {
  const L = hrOn(), n = Math.floor(sec / HR_T); if (!L.length || n < 1) return ''; const by = {}, tc = {}; let cash = 0, best = null;
  L.forEach(k => { const lu = luckNow() * hrLuck(k); for (let i = 0; i < n; i++) { const t = rollTier(lu), u = pick(pool(t)), m = rollMut(); if ((t < 3 && !m) || (st.autoSell[t] && !m && st.idx[u.id])) { cash += u.inc * 60 * mult(); continue } const q = keyOf(u.id, m, 0); by[q] = (by[q] || 0) + 1; tc[t] = (tc[t] || 0) + 1; if (!best || t > best.u.t || (t === best.u.t && m > best.m)) best = { u, m, k: q } } });
  if (best) best.isNew = !st.idx[best.u.id]; Object.keys(by).forEach(q => { st.inv[q] = (st.inv[q] || 0) + by[q]; const u = parseK(q).u; st.idx[u.id] = true; if (u.t > st.best) st.best = u.t; if (parseK(q).m === 3) st.stats.rainbow += by[q]; if (st.gp.amerge) autoMerge(q) });
  st.hr.n += n * L.length; st.cash += cash; st.earned += cash; if (st.set.autoPlace) bestPlace(false); trimInv(true);
  if (best && best.u.t >= 5 && ok3d && !st.set.skip) { best.sold = 0; pullLater({ best, all: [best], item: null, deskI: -1 }) }
  const txt = Object.keys(tc).sort((a, b) => b - a).slice(0, 4).map(t => tc[t] + ' ' + TIERS[t].n).join(', '); return `<p>Your recruiters made ${fmt(n * L.length)} deals${txt ? ' and hired ' + txt : ''}.</p>`
}
let hrPick = false;
function hrHTML() {
  if (!hrN()) return `<div class="row"><div class="grow"><h3>The HR department opens with your first IPO</h3><small>Recruiters hire new workers for you, also while you are away.</small></div></div>`;
  const N = hrN(), nx = HR_AT.find(i => st.ipo < i && !st.hold.n);
  let h = `<p class="note">A recruiter does not earn money. They make a deal of their own every ${HR_T} seconds with <b>your luck times their own luck</b>, also while you are away. They bring Rare workers or better, the rest is paid out as money.${nx ? ` The next table opens at IPO ${nx}.` : ''}</p><div class="cards">`;
  for (let i = 0; i < N; i++) { const k = st.hr.s[i]; if (k) { const { u, m, s } = parseK(k); h += `<div class="card wk on" data-ra="${u.t}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}</div><div class="wi"><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><span class="in">Own luck ×${+hrLuck(k).toFixed(1)}</span><small><span class="ti">${TIERS[u.t].n}</span></small></div><div class="cb"><button class="btn g sm" data-act="hrback" data-i="${i}">Back to the team</button></div></div>` } else h += `<div class="card"><h3>Free table</h3><small>Pick somebody below</small></div>` }
  h += '</div>'; if (st.hr.log.length) h += `<p class="note">Last hired: ${st.hr.log.map(l => `<b>${esc(l[1])}</b> by ${esc(l[2])}`).join(', ')}. ${fmt(st.hr.n)} deals in total.</p>`;
  if (st.hr.s.length < N) h += H3('Who should recruit?') + '<div class="cards">' + Object.keys(st.inv).filter(k => !st.locks[k]).sort((a, b) => hrLuck(b) - hrLuck(a)).slice(0, 18).map(k => { const { u, m, s } = parseK(k); return `<div class="card wk" data-ra="${u.t}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}<b>×${st.inv[k]}</b></div><div class="wi"><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><span class="in">Own luck ×${+hrLuck(k).toFixed(1)}</span><small>${onDesk(k) >= st.inv[k] ? 'At a desk, earns $' + fmt(eff(k)) + '/s' : 'Not at a desk'}</small></div><div class="cb"><button class="btn lime sm" data-act="hrput" data-k="${k}">Make recruiter</button></div></div>` }).join('') + '</div>';
  return h
}
/* ---------- fusion ---------- */
// result (in UNITS, season 99), the three workers, the hint in the recipe book
const FUS = [['Podcast Parrot', [0, 5, 10], 'Fresh coffee, a headset and a beak'], ['Pizza Drone', [1, 9, 11], 'Somebody delivers, somebody codes, somebody bakes'], ['Landlord Fox', [7, 13, 14], 'A good talker, a clever lawyer and a house key'], ['Hamster Banker', [8, 12, 16], 'Something small that trades, a broker and a purr'], ['Court Shark', [13, 17, 18], 'A lawyer, sharp teeth and a man in black and white'], ['Oil Admiral', [6, 19, 20], 'Heavy boxes, a ship and a lot of oil'], ['Treasure Golem', [2, 22, 27], 'One cleans, one digs, one guards'], ['Market Mech', [21, 23, 24], 'Two old rivals climb into one machine'], ['Dragon Hamster', [8, 30, 31], 'Something tiny between a king and a fire']].map(([n, ids, hint]) => ({ u: UNITS.find(u => u.name === n), ids, hint }));
const FUS_AT = 2, fusOpen = () => st.ipo >= FUS_AT || st.hold.n > 0, fusFound = () => FUS.filter(r => st.idx[r.u.id]).length;
let fusSel = [], fusMsg = '';
const fusBest = id => Object.keys(st.inv).filter(k => +k.split('|')[0] === id && st.inv[k] > 0 && !st.locks[k]).sort((a, b) => eff(a) - eff(b)); // weakest first, so nothing good is lost by accident
function fusToggle(k) { fusMsg = ''; const i = fusSel.indexOf(k), id = k.split('|')[0]; if (i >= 0) fusSel.splice(i, 1); else { fusSel = fusSel.filter(x => x.split('|')[0] !== id); if (fusSel.length >= 3) fusSel.shift(); fusSel.push(k) } SFX.click() }
function fuse() {
  fusSel = fusSel.filter(k => st.inv[k] > 0 && !st.locks[k]); if (fusSel.length !== 3 || !fusOpen()) return null; const ps = fusSel.map(parseK), ids = ps.map(p => p.u.id), hit = r => r.ids.filter(i => ids.includes(i)).length, r = FUS.find(x => hit(x) === 3);
  if (!r) { const b = Math.max(...FUS.map(hit)); fusMsg = b === 2 ? 'Bubbles! Two of the three belong together.' : 'Nothing happens. No two of them belong together.'; SFX.no(); return null }
  const m = Math.min(...ps.map(p => p.m)), s = Math.min(...ps.map(p => p.s)), isNew = !st.idx[r.u.id], nk = keyOf(r.u.id, m, s); fusSel.forEach(k => removeUnit(k, 1)); st.inv[nk] = (st.inv[nk] || 0) + 1; st.idx[r.u.id] = true; if (r.u.t > st.best) st.best = r.u.t; st.stats.fusions++; placeNew(nk); if (st.set.autoPlace) bestPlace(false); else syncDesks(); passXP(100); fusSel = []; fusMsg = '';
  checkAch(); drawAll(); save(); const e = { u: r.u, m, isNew, k: nk, sold: 0 }; closePanel(); if (ok3d && !st.set.skip && !PU.on && !cine) pullStart({ best: e, all: [e], item: null, deskI: -1 }); else { showCard(r.u, m, isNew); SFX.fan() } return nk
}
function fusHTML() {
  if (!fusOpen()) return `<div class="row"><div class="grow"><h3>The Fusion Lab opens at IPO ${FUS_AT}</h3><small>Three certain workers become one that no briefcase has.</small></div></div>`;
  fusSel = fusSel.filter(k => st.inv[k] > 0 && !st.locks[k]); const face = k => { const { u, m } = parseK(k); return `<button class="fs" data-act="fsel" data-k="${k}" data-ra="${u.t}" style="--rc:${TIERS[u.t].c}"><span class="pw">${faceHTML(u.id, m)}</span><b>${esc(u.name)}</b></button>` }, seen = {};
  const list = Object.keys(st.inv).filter(k => { const p = parseK(k); return !st.locks[k] && p.u.season !== 99 }).sort((a, b) => parseK(b).u.t - parseK(a).u.t || eff(a) - eff(b)).filter(k => { const id = k.split('|')[0], m = k; if (seen[id]) return false; seen[id] = m; return true });
  let h = `<p class="note">Put in three different workers. The right three become one <b>new worker that no briefcase has</b>. A wrong mix costs nothing. If all three are Gold (or have a star), the new one is too.</p><div class="fsl">${[0, 1, 2].map(i => fusSel[i] ? face(fusSel[i]) : '<span class="fs no">?</span>').join('<i>+</i>')}<button class="btn gold" data-act="fuse" ${fusSel.length === 3 ? '' : 'disabled'}>Fuse</button></div>${fusMsg ? `<p class="mnote" role="status">${fusMsg}</p>` : ''}`;
  h += H3('Your workers') + `<div class="fsg">${list.map(k => { const { u, m } = parseK(k); return `<button class="fs${fusSel.some(x => x.split('|')[0] === String(u.id)) ? ' on' : ''}" data-act="fsel" data-k="${k}" data-ra="${u.t}" style="--rc:${TIERS[u.t].c}"><span class="pw">${faceHTML(u.id, m)}</span><b>${esc(u.name)}</b></button>` }).join('')}</div>`;
  return h + H3(`Recipes ${fusFound()} of ${FUS.length}`) + '<div class="cards">' + FUS.map((r, i) => { const got = st.idx[r.u.id], can = got && r.ids.every(id => fusBest(id).length); return `<div class="card wk${got ? ' on' : ''}" data-ra="${r.u.t}" style="--rc:${TIERS[r.u.t].c}"><div class="pw">${faceHTML(r.u.id, 0, !got)}</div><div class="wi"><h3>${got ? esc(r.u.name) : '????'}</h3>${got ? `<span class="in">$${fmt(r.u.inc)}/s</span>` : ''}<small><span class="ti">${TIERS[r.u.t].n}</span><br>${got ? r.ids.map(id => esc(UNITS[id].name)).join(' + ') : r.hint}</small></div>${got ? `<div class="cb"><button class="btn aqua sm" data-act="ffill" data-i="${i}" ${can ? '' : 'disabled'}>${can ? 'Put them in' : 'Somebody is missing'}</button></div>` : ''}</div>` }).join('') + '</div>'
}
