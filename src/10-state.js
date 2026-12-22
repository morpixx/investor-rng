/* ================= STATE ================= */
const KEY = 'investor-rng-v2';
const fresh = () => ({
  v: 2, tv: 3, mapv: 2, bal: 2, goal0: 0, visited: false, cash: 0, earned: 0, deals: 0, play: 0, best: 0, ipo: 0, shares: 0,
  up: { auto: 0, luck: 0, speed: 0, desks: 0, multi: 0, pity: 0, item: 0, off: 0 },
  sup: { inc: 0, clover: 0, mut: 0, start: 0 },
  inv: {}, locks: {}, desks: [], idx: {}, feed: [],
  items: { lucky: 0, coffee: 0, tax: 0, energy: 0, potion: 0, insider: 0, umbrella: 0, paint: 0, dust: 0, star: 0, rainbow: 0 },
  cl: { g: 0, o: 0, d: 0, m: 0 }, armed: null, luckyArmed: false, pity: 50, pityL: 1000,
  charms: { owned: {}, eq: [] }, decor: {}, ach: {}, title: '', aura: '', xtitles: [],
  stats: { dfound: 0, rainbow: 0, merges: 0, fusions: 0 }, hr: { s: [], t: 10, n: 0, log: [] }, hold: { n: 0, board: [] }, pass: { s: 0, xp: 0, got: [], pgot: [] }, hour: { d: '', t: 0, got: false }, to: { on: false, t: 600, offers: [], ev: null, w: 0, d: 0, l: 0 },
  boost: { coffee: 0, energy: 0, potion: 0, umbrella: 0, star: 0, crash: 0, rush: 0, sl2: 0, sl5: 0, ny: 0 },
  gp: {}, starter: false, newsHist: [], tower: { f: 0, w: 0, seen: false, auto: false, e: 0 }, coach: { t: 600, left: 0, n: 0, stock: [], own: {}, hold: '', holdP: 0 },
  tut: 0, tutEpic: false, taught: {}, autoOn: true, autoSell: {},
  daily: { day: 0, last: '' }, q: { date: '', list: [], prog: {}, got: [], bonus: false, earn0: 0 },
  set: { mus: .4, sfx: .8, anim: 5, animv: 2, skip: false, autoPlace: true, zones: false, time: 'auto', preview: 0, gfx: 'high', gfxTop: 'high' },
  last: Date.now(), tod: .32, pos: null
});
let st = fresh();
// a save can come from an old version or from a pasted code, so check everything before using it
function tidy(d) {
  if (!d || typeof d !== 'object' || d.v !== 2) return null; const f = fresh();
  const walk = (v, n) => {
    if (typeof v === 'number') return isFinite(v) ? v : 0; if (typeof v === 'boolean' || v === null) return v; if (typeof v === 'string') return v.slice(0, 80).replace(/[<>"]/g, '');
    if (typeof v !== 'object' || n > 5) return null; if (Array.isArray(v)) return v.slice(0, 400).map(x => walk(x, n + 1));
    const o = {}; Object.keys(v).slice(0, 4000).forEach(k => { if (/^[\w|:. -]{1,60}$/.test(k) && k !== '__proto__') o[k] = walk(v[k], n + 1) }); return o };
  const o = walk(d, 0), kind = v => Array.isArray(v) ? 'list' : v === null ? 'null' : typeof v;
  Object.keys(f).forEach(k => { if (k in o && f[k] !== null && kind(o[k]) !== kind(f[k])) delete o[k] });
  ['up', 'sup', 'items', 'cl', 'boost', 'daily', 'q', 'set', 'stats', 'charms', 'gp', 'tower', 'coach', 'hr', 'hold', 'pass', 'to', 'hour'].forEach(k => { if (o[k]) Object.keys(f[k]).forEach(j => { if (j in o[k] && kind(o[k][j]) !== kind(f[k][j])) delete o[k][j] }) });
  const okKey = k => { const [a, b, c] = String(k).split('|'); return !!UNITS[+a] && !!MUT[+b] && +c >= 0 && +c <= 3 };
  if (o.inv) Object.keys(o.inv).forEach(k => { if (!okKey(k) || !(o.inv[k] > 0)) delete o.inv[k]; else o.inv[k] = Math.floor(o.inv[k]) });
  if (o.desks) o.desks = o.desks.filter(okKey); if (o.feed) o.feed = o.feed.filter(e => Array.isArray(e) && (TIERS[e[0]] || /^#[0-9a-f]{6}$/i.test(e[0])) && typeof e[1] === 'string');
  if (o.up) UPG.forEach(u => { if (u.id in o.up) o.up[u.id] = clamp(Math.floor(o.up[u.id]), 0, u.id === 'desks' ? 999 : u.max) }); if (o.sup) SUPG.forEach(u => { if (u.id in o.sup) o.sup[u.id] = clamp(Math.floor(o.sup[u.id]), 0, u.max) });
  ['cash', 'earned', 'deals', 'ipo', 'shares', 'tut'].forEach(k => { if (k in o) o[k] = Math.max(0, o[k]) }); if (o.ipo) o.ipo = Math.floor(o.ipo); if (o.tower) [['f', MAXF], ['w', 1e7], ['e', 1e4]].forEach(([k, mx]) => { if (k in o.tower) o.tower[k] = clamp(Math.floor(o.tower[k]), 0, mx) }); if (o.last > Date.now()) o.last = Date.now();
  if (o.coach) { const c = o.coach; if ('t' in c) c.t = clamp(c.t, 0, 600); if ('left' in c) c.left = clamp(c.left, 0, 300); if (c.stock) c.stock = c.stock.filter(q => Array.isArray(q) && (coachBy(q[0]) || BUSG[q[0]]) && q[1] > 0); if (c.own) Object.keys(c.own).forEach(k => { if (!coachBy(k)) delete c.own[k] }); if (c.hold && (!coachBy(c.hold) || !(c.holdP > 0))) { c.hold = ''; c.holdP = 0 } }
  if (o.hr) { const h = o.hr; if (h.s) h.s = h.s.filter(okKey).slice(0, 6); if (h.log) h.log = h.log.filter(l => Array.isArray(l) && l.length === 3 && typeof l[1] === 'string' && typeof l[2] === 'string').slice(0, 5); if ('t' in h) h.t = clamp(h.t, 0, 10); if ('n' in h) h.n = Math.max(0, h.n) }
  if (o.hold) { if (o.hold.board) o.hold.board = o.hold.board.filter(okKey).slice(0, 5); if ('n' in o.hold) o.hold.n = clamp(Math.floor(o.hold.n), 0, 50) }
  if (o.pass) { const lv = l => l.filter(x => x >= 1 && x <= 30); if (o.pass.got) o.pass.got = lv(o.pass.got); if (o.pass.pgot) o.pass.pgot = lv(o.pass.pgot); if ('xp' in o.pass) o.pass.xp = clamp(o.pass.xp, 0, 15000) }
  if (o.to) { const t = o.to; if (t.offers) t.offers = t.offers.filter(q => q && typeof q === 'object' && UNITS[q.id] && MUT[q.m] && q.price > 0 && typeof q.who === 'string').slice(0, 3); if ('t' in t) t.t = clamp(t.t, 0, 600); const e = t.ev; if (e && !(typeof e === 'object' && okKey(e.k) && typeof e.who === 'string' && e.left > 0 && e.price > 0)) t.ev = null }
  if (o.pos && !(Array.isArray(o.pos) && o.pos.length === 3 && o.pos.every(v => typeof v === 'number' && Math.abs(v) < 500))) o.pos = null;
  return o;
}
const BAK = KEY + '-bak', SID = Math.random().toString(36).slice(2); // SID: which open page wrote the save
let moreDesks = false, noSave = false, hadSave = false, saveBad = false;
const readSave = k => { try { return tidy(JSON.parse(localStorage.getItem(k) || 'null')) } catch (e) { return null } };
function load(data) {
  const d = tidy(data) || readSave(KEY) || readSave(BAK); if (!d) return; hadSave = true;
  const f = fresh(); st = Object.assign(f, d);
  ['up', 'sup', 'items', 'cl', 'boost', 'daily', 'q', 'set', 'stats', 'charms', 'gp', 'tower', 'coach', 'hr', 'hold', 'pass', 'to', 'hour'].forEach(k => st[k] = Object.assign(fresh()[k], d[k] || {}));
  st.up.desks = Math.min(st.up.desks, UPG.find(u => u.id === 'desks').max); // only now: the room for desks depends on the loaded IPO
  if (d.mapv !== 2) { st.mapv = 2; st.pos = null } // the map changed: start at your office
  if (d.tv !== 3) { st.tv = 3; st.tut = d.tv ? [0, 1, 1, 2, 3, 3, 3, 4][d.tut] ?? TDONE : d.tut >= 6 ? TDONE : Math.min(d.tut || 0, 1); if (st.tut >= TDONE) { st.taught.ready = st.taught.news = true; if (st.up.auto || st.ipo) st.taught.auto = true } if (st.tut === 4 && !st.cl.g) st.cl.g = 1 } // the tutorial got shorter: 5 steps
  if (d.bal !== 2) { st.bal = 2; moreDesks = floorsFor(st.ipo) > 0; st.goal0 = st.ipo || st.earned > 1e6 ? 5e8 * Math.pow(12, st.ipo) : 0 } // harder from the next office on
  if (d.set && d.set.animv !== 2) { st.set.animv = 2; if (st.set.anim === 6) st.set.anim = 5 } // Legendary now has its animation in Auto-Invest too
  if (typeof d.set?.sound === 'boolean' && !d.set.sound) { st.set.mus = 0; st.set.sfx = 0 }
  try { localStorage.setItem(BAK, JSON.stringify(st)) } catch (e) { } // second copy, used when the first one is damaged
}
function save() {
  if (noSave) return; st.last = Date.now(); st.sid = SID; if (player) st.pos = [P.x, P.y, P.z];
  try { localStorage.setItem(KEY, JSON.stringify(st)); saveBad = false } catch (e) { if (!saveBad) { saveBad = true; toast('This browser blocks saving. Private tab? Copy your save code in Settings.', 'pink') } }
}
// the game is open twice: the page you come back to takes over the newer progress
function saveCheck() { const d = readSave(KEY); if (d && d.sid && d.sid !== SID && d.last > st.last + 1500) { noSave = true; location.reload() } }
// save code: the whole progress as text, to move it to another device or into the iPhone icon
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s) };
const pipe = async (u8, tr) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(tr)).arrayBuffer());
async function codeOut() { save(); const u = new TextEncoder().encode(JSON.stringify(st)); try { if (window.CompressionStream) return 'IRNG2.' + b64(await pipe(u, new CompressionStream('deflate-raw'))) } catch (e) { } return 'IRNG1.' + b64(u) }
async function codeIn(t) {
  const m = String(t).replace(/\s+/g, '').match(/IRNG([12])\.([A-Za-z0-9+/=]+)/); if (!m || m[2].length > 400000) return null;
  try { let u = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)); if (m[1] === '2') u = await pipe(u, new DecompressionStream('deflate-raw')); return tidy(JSON.parse(new TextDecoder().decode(u))) } catch (e) { return null }
}
function takeSave(d) { d.last = Date.now(); try { save(); localStorage.setItem(BAK, localStorage.getItem(KEY) || ''); localStorage.setItem(KEY, JSON.stringify(d)); noSave = true; location.reload() } catch (e) { toast('This browser blocks saving', 'pink') } }

/* ================= FORMULAS ================= */
const keyOf = (id, m, s) => id + '|' + m + '|' + (s || 0);
const parseK = k => { const [a, b, c] = k.split('|'); return { u: UNITS[+a], m: +b, s: +(c || 0) } };
// money upgrade prices grow with each level and ×18 with every IPO (like the IPO goal), so every new office is a real new run
const IPO_PRICE = 18;
// desks get cheaper per level after level k (f2), so the upper floors of the big towers can still be filled
const cost = u => { const l = st.up[u.id], g = u.k ? Math.pow(u.f, Math.min(l, u.k)) * Math.pow(u.f2, Math.max(0, l - u.k)) : Math.pow(u.f, l); return Math.ceil(u.b * g * Math.pow(IPO_PRICE, st.ipo)) };
const scost = u => Math.ceil(u.b * Math.pow(u.f, st.sup[u.id]));
const caseIdx = () => { let c = 0; CASES.forEach((x, i) => { if (st.ipo >= x.at) c = i }); return c };
// desks: 12 in the lobby, 8 on every upper floor. Every IPO adds a floor, and FREE_DESKS of its desks are ready at once
const LOBBY_DESKS = 12, PER_FLOOR = 8, FREE_DESKS = 4;
const lobbyBase = () => 5 + (st.gp.desks5 ? 5 : 0), deskBase = () => lobbyBase() + FREE_DESKS * floorsFor(st.ipo);
// the order desks open: first the start desks in the lobby, then the free ones of every floor, then the ones you buy, bottom to top
let dOrd = null, dOrdK = ''; function deskOrder() {
  const b = lobbyBase(), F = floorsFor(st.ipo), key = b + '|' + F; if (key === dOrdK) return dOrd; const o = []; for (let j = 0; j < b; j++) o.push([0, j]); for (let f = 1; f <= F; f++) for (let j = 0; j < FREE_DESKS; j++) o.push([f, j]);
  for (let j = b; j < LOBBY_DESKS; j++) o.push([0, j]); for (let f = 1; f <= F; f++) for (let j = FREE_DESKS; j < PER_FLOOR; j++) o.push([f, j]); dOrdK = key; return dOrd = o
}
const deskCap = (ipo = st.ipo) => LOBBY_DESKS + PER_FLOOR * floorsFor(ipo);
const deskN = () => Math.min(deskCap(), deskBase() + st.up.desks);
// balance from a simulation with these rules : a perfect player reaches IPO 1 after ~15 min, IPO 2 after ~45, IPO 3 after ~2 h, most people need about twice as long
const IPO_BASE = 2.5e9, IPO_STEP = 18;
const ipoReq = () => { const r = IPO_BASE * Math.pow(IPO_STEP, st.ipo); return st.goal0 > 0 ? Math.min(r, st.goal0) : r }; // goal0: a run that was started with the old, lower goal keeps it
const charmSlots = () => 1 + (st.ipo >= 3 ? 1 : 0) + (st.gp.charm ? 1 : 0);
const deskKeys = () => st.desks.slice(0, deskN());
const onDeskId = id => deskKeys().some(k => +k.split('|')[0] === id);
const deskIndexOfId = id => deskKeys().findIndex(k => +k.split('|')[0] === id);
// set bonuses (Update 1): 5 workers of one sector at desks = +20% for that sector; Golden Bull + Bear Boss = +50%
function setBonus() { const cnt = {}; deskKeys().forEach(k => { const s = parseK(k).u.sec; cnt[s] = (cnt[s] || 0) + 1 }); const b = {}; SETS.forEach(s => { if ((cnt[s] || 0) >= 5) b[s] = .2 }); return b }
const bullBear = () => onDeskId(23) && onDeskId(24);
function charm(k) { let v = 0; st.charms.eq.forEach(c => { const e = CHARMS[c] && CHARMS[c][2]; if (e && e[k]) v += e[k] }); return v }
function decorInc() { let v = 0; Object.keys(st.decor).forEach(k => { if (st.decor[k] && DECOR[k]) v += DECOR[k][2] }); return v }
function idxFound() { let n = 0; CORE.forEach(u => { if (st.idx[u.id]) n++ }); return n }
function idxTiers() { let n = 0; for (let t = 1; t <= 11; t++) if (CORE.filter(u => u.t === t).every(u => st.idx[u.id])) n++; return n }
let news = null, newsT = 120, nextNews = null, marketT = 0, market = [], crash = null, crashT = 2700, taxT = 300, tax = null;
// Wall Street Rush: every Saturday 19:00-19:30 Berlin time (CET/CEST)
function berlin() { try { const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(x => p[x.type] = x.value); return { wd: p.weekday, h: +p.hour % 24, m: +p.minute } } catch (e) { const d = new Date(); return { wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()], h: (d.getUTCHours() + 1) % 24, m: d.getUTCMinutes() } } }
function rushOn() { if (st.boost.rush > 0) return true; const b = berlin(); return b.wd === 'Sat' && b.h === 19 && b.m < 30 }
function rushSoon() { const b = berlin(); return b.wd === 'Fri' || (b.wd === 'Sat' && b.h < 19) }
function luckRaw() { const c = CASES[caseIdx()]; return c.b * (1 + .05 * st.up.luck) * (1 + charm('luck')) * (1 + .05 * idxTiers()) * (st.boost.potion > 0 ? 2 : 1) * (st.gp.luck15 ? 1.5 : 1) * holdLuck() }
function luckCap() { return CASES[caseIdx()].cap * holdLuck() }
function luckNow() { return Math.min(luckRaw(), luckCap()) }
const serverLuck = () => Math.max(st.boost.star > 0 ? 2 : 1, st.boost.sl2 > 0 ? 2 : 1, st.boost.sl5 > 0 ? 5 : 1);
function evMult() { let m = 1; if (news && news.k === 'luck') m *= news.m; m *= serverLuck(); if (rushOn()) m *= 10; if (st.boost.ny > 0) m *= 5; return m }
function secMult(sec) { if (!news || news.k === 'luck' || news.k === 'gold') return 1; if (news.m < 1 && (st.boost.umbrella > 0 || onDeskId(35))) return 1; if (news.k === '*' || sec === 'All' || news.k === sec) return news.m; return 1 }
const STAR = 4; // every star: ×4 income
function eff(k, withNews) { const { u, m, s } = parseK(k); return u.inc * MUT[m].m * Math.pow(STAR, s) * (withNews ? secMult(u.sec) : 1) }
function mult() { return (1 + .1 * st.sup.inc) * (1 + charm('inc')) * (1 + decorInc()) * (1 + coachInc()) * holdInc() * (st.gp.vip ? 1.5 : 1) * (st.gp.cash2 ? 2 : 1) }
function deskSum(withNews) { const sb = setBonus(), wh = deskKeys().filter(k => +k.split('|')[0] === 25).length * .1; let s = 0; deskKeys().forEach(k => { const u = parseK(k).u; s += eff(k, withNews) * (1 + (sb[u.sec] || 0) + (u.sec === 'Leisure' ? wh : 0)) }); return s * (bullBear() ? 1.5 : 1) }
function income() { return deskSum(true) * mult() * (st.boost.coffee > 0 ? 2 : 1) * (st.boost.crash > 0 ? .75 : 1) }
function baseIncome() { return deskSum(false) * mult() }
function coolNow() { return 1.5 * Math.pow(.96, st.up.speed) * (1 - charm('speed')) * (st.boost.energy > 0 ? .5 : 1) * (st.gp.fast ? .7 : 1) }
function rollTier(L) { for (let t = 11; t >= 2; t--) if (Math.random() < Math.min(1, L / DEN[t])) return t; return 1 }
function odds(L) { const o = []; let rest = 1; for (let t = 11; t >= 2; t--) { const p = Math.min(1, L / DEN[t]); o[t] = rest * p; rest *= 1 - p } o[1] = rest; return o }
function totalUnits() { let n = 0; Object.values(st.inv).forEach(v => n += v); return n }
function grant(r) {
  Object.keys(r).forEach(k => {
    if (k === 'cg') st.cl.g += r[k]; else if (k === 'co') st.cl.o += r[k]; else if (k === 'cd') st.cl.d += r[k];
    else if (k === 'charm') st.charms.owned[r[k]] = true; else if (k === 'decor') { st.decor[r[k]] = true; buildDecor() }
    else st.items[k] = (st.items[k] || 0) + r[k]
  })
}

/* ================= WORKERS ================= */
const onDesk = k => st.desks.filter(x => x === k).length;
let inv80 = false;
function addUnit(u, m) {
  const isNew = !st.idx[u.id]; st.idx[u.id] = true; if (u.t > st.best) st.best = u.t;
  if (m === 3) st.stats.rainbow++;
  if (!isNew && st.autoSell[u.t] && m === 0) { const g = u.inc * 60 * mult(); st.cash += g; return { isNew, sold: g, k: keyOf(u.id, m, 0) } }
  let k = keyOf(u.id, m, 0); st.inv[k] = (st.inv[k] || 0) + 1;
  const tot = totalUnits(); if (tot >= 400 && !inv80) { inv80 = true; toast('Inventory 80% full: merge or sell workers, or turn on auto-sell in Settings', 'gold') } if (tot > 500) trimInv();
  if (st.set.autoPlace) placeNew(k); else if (st.desks.length < deskN()) st.desks.push(k);
  if (st.gp.amerge) k = autoMerge(k) || k;
  return { isNew, k };
}
function autoMerge(k) { let cur = k, out = null; while (cur && parseK(cur).s < 3 && !st.locks[cur]) { let nk = null; while ((st.inv[cur] || 0) >= 3) { const x = merge(cur, true); if (!x) break; nk = x } if (!nk) break; cur = out = nk } return out }
// more than 500 workers: the weakest spare ones are sold for the usual price. Never locked ones, never at a desk, never Mythic or better
let trimAt = -999; function trimInv(quiet) {
  let over = totalUnits() - 500, g = 0, n = 0; if (over <= 0) return; const L = Object.keys(st.inv).filter(k => !st.locks[k] && parseK(k).u.t < 6 && st.inv[k] > onDesk(k)).sort((a, b) => eff(a) - eff(b));
  for (const k of L) { if (over <= 0) break; const c = Math.min(over, st.inv[k] - onDesk(k)); g += eff(k) * 60 * mult() * c; over -= c; n += c; removeUnit(k, c) } st.cash += g; if (n && !quiet && clock - trimAt > 120) { trimAt = clock; toast('Team full: the weakest spare workers are sold. Merge some!', 'gold') }
}
function removeUnit(k, n) { st.inv[k] -= n; if (st.inv[k] <= 0) { delete st.inv[k]; delete st.locks[k] } while (onDesk(k) > (st.inv[k] || 0)) { const i = st.desks.lastIndexOf(k); st.desks.splice(i, 1) } }
function placeNew(k) { const n = deskN(); if (st.desks.length < n) { st.desks.push(k); return } let wi = -1, wv = Infinity; st.desks.forEach((d, i) => { const v = eff(d, false); if (v < wv) { wv = v; wi = i } }); if (eff(k, false) > wv && onDesk(k) < st.inv[k]) st.desks[wi] = k }
function bestPlace(withNews) { const all = []; Object.keys(st.inv).forEach(k => { for (let i = 0; i < st.inv[k]; i++) all.push(k) }); all.sort((a, b) => eff(b, withNews) - eff(a, withNews)); st.desks = all.slice(0, deskN()); syncDesks() }
function merge(k, quiet) {
  const { u, m, s } = parseK(k); if (s >= 3 || (st.inv[k] || 0) < 3 || st.locks[k]) return null;
  removeUnit(k, 3); const nk = keyOf(u.id, m, s + 1); st.inv[nk] = (st.inv[nk] || 0) + 1; placeNew(nk);
  st.stats.merges++; qProg('merge', 1); if (quiet === 2) return nk; SFX.merge(s); mergeFx(u, m, s + 1); flashK = [nk, '#FFC928']; syncDesks(); checkAch(); if (les === 'merge2') lesGo('lock'); return nk
}
// all merges with one tap, locked workers stay as they are
let mergeNote = '';
function sell(k) { if (st.locks[k] || !st.inv[k]) return; const g = eff(k) * 60 * mult(); removeUnit(k, 1); st.cash += g; SFX.coin(); toast('Sold for $' + fmt(g)); syncDesks() }
function mutate(k, item, to) { const { u, m, s } = parseK(k); if (m >= to || !st.items[item] || !st.inv[k]) return; st.items[item]--; const wasDesk = onDesk(k) >= st.inv[k]; removeUnit(k, 1); const nk = keyOf(u.id, to, s); st.inv[nk] = (st.inv[nk] || 0) + 1; if (to === 3) st.stats.rainbow++; placeNew(nk); if (wasDesk) bestPlace(false); SFX.fan(); syncDesks(); mutateFx(nk, to); checkAch() }

/* ================= DEALS ================= */
let cool = 0, busy = false, cine = null, ipoDoneHtml = '';
function doDeal(manual) {
  if (cool > 0 || cine) return false;
  const n = st.gp.mega ? 10 : 1 + st.up.multi, a = CLV.find(c => c[0] === st.armed), cap = luckCap(), base = luckNow(), ev = evMult(), res = [];
  for (let i = 0; i < n; i++) {
    let L = base; if (i === 0) { if (st.luckyArmed) L = Math.min(L * 10, cap); if (a) L *= a[3] } L *= ev;
    let t = rollTier(L); if (i === 0) { if (a && a[0] === 'm') t = Math.max(7, t); if (st.set.preview) t = st.set.preview } res.push(t)
  }
  st.pity -= n; st.pityL -= n; const mx = Math.max(...res);
  if (!st.tutEpic && st.deals + n >= TUTD) { if (mx < 4) res[n - 1] = 4; st.tutEpic = true }
  else if (st.pityL <= 0 && mx < 5) res[n - 1] = 5; else if (st.pity <= 0 && mx < 4) res[n - 1] = 4;
  const mx2 = Math.max(...res); if (mx2 >= 4) st.pity = 50 - 3 * st.up.pity; if (mx2 >= 5) st.pityL = 1000;
  const usedClover = !!a; if (a) { st.cl[a[0]]--; st.armed = null; qProg('clover', 1) }
  if (st.luckyArmed) { st.luckyArmed = false; st.items.lucky-- }
  const gm = (news && news.k === 'gold' ? news.m : 1) * (1 + .05 * st.sup.mut), mb = 1 + .05 * st.sup.mut, midas = onDeskId(30) ? .01 : 0; let best = null; const all = [];
  res.forEach(t => {
    const u = pick(pool(t)); let m = 0; const r = Math.random();
    if (r < MUT[3].p * mb) m = 3; else if (r < (MUT[2].p + MUT[3].p) * mb) m = 2; else if (r < MUT[1].p * gm + midas + (MUT[2].p + MUT[3].p) * mb) m = 1;
    const out = addUnit(u, m); if (t >= 4) qProg('epic', 1); if (t >= 5) qProg('legend', 1);
    st.feed.unshift([t, u.name]); const e = { u, m, isNew: out.isNew, k: out.k, sold: out.sold || 0 }; all.push(e); if (!best || t > best.u.t || (t === best.u.t && m > best.m)) best = e
  });
  st.feed.length = Math.min(st.feed.length, 3);
  let item = null; if (Math.random() < itemP(st.up.item)) { let tot = 0; DROPS.forEach(d => tot += d[1]); let r = Math.random() * tot; item = 'lucky'; for (const d of DROPS) { r -= d[1]; if (r <= 0) { item = d[0]; break } } st.items[item]++ }
  st.deals += n; qProg('deals', n); cool = coolNow();
  if (onDeskId(13) && Math.random() < .05) { cool = 0; deskPop(deskIndexOfId(13), '#E8732C', 'Free deal!') }
  syncDesks();
  const r = { best, all, item, clv: a ? a[0] : '', deskI: best.sold ? -1 : holdDesk(best.k) }, stage = pullWanted(r, manual), show = stage || (best.u.t >= st.set.anim && !st.set.skip && !curFloor);
  if (stage) { if (PU.on) { if (PU.q.length < 2) PU.q.push(r); else releaseDesk(r.deskI) } else pullStart(r) } else if (!manual && pullWorthy(r)) { pullLater(r); if (item) itemGot(item, false) } else if (show) { SFX.deal(); queueReveal(r) }
  else { releaseDesk(r.deskI); if (manual) { showCard(best.u, best.m, best.isNew); SFX.pling(best.u.t); if (best.u.t >= 7 && !st.set.skip) showBan(best.u) } if (item) itemGot(item, manual) }
  if (!manual && !stage) autoPop(r); if (stage && !manual) SFX.deal(); else if (ok3d && stage && !curFloor && pAv && P.ground && Math.hypot(P.x - toW(myPlot, 0, TABLE_Z)[0], P.z - toW(myPlot, 0, TABLE_Z)[1]) < 5) playAct(pAv, 'interact', { sp: 1.7 });
  if (st.tut === 0) tutGo(1); if (st.tut === 3 && st.best >= 4) tutGo(4); else if (st.tut === 4 && usedClover) tutGo(TDONE);
  checkAch(); drawAll(); return true;
}

/* ================= UPGRADES, ITEMS, IPO ================= */
function buyUp(id) {
  const u = UPG.find(x => x.id === id); if (st.up[id] >= u.max) return; const c = cost(u); if (st.cash < c) { SFX.no(); toast('Not enough money'); return }
  st.cash -= c; st.up[id]++; qProg('ups', 1); const lv = st.up[id];
  if ([10, 25, 50].includes(lv)) { SFX.fan(); confetti(); toast(u.n + ' level ' + lv + '!', 'gold') } else SFX.lvl();
  if (id === 'desks') { bestPlace(false); buildDesks() } if (id === 'auto') { st.autoOn = true; if (les === 'auto') lesAuto() } if (id === 'luck' && st.tut === 2) tutGo(3);
  drawAll(); if (cur) { render(cur); const b = document.querySelector('#wb [data-act=up][data-id=' + id + ']'); if (b) b.classList.add('pop') }
}
function buySup(id) { const u = SUPG.find(x => x.id === id); if (st.sup[id] >= u.max) return; const c = scost(u); if (st.shares < c) { SFX.no(); return } st.shares -= c; st.sup[id]++; SFX.lvl(); drawAll(); if (cur) render(cur) }
function useItem(id) {
  if (!st.items[id]) return;
  if (id === 'lucky') { st.luckyArmed = !st.luckyArmed; toast(st.luckyArmed ? 'Lucky Deal ready for your next deal' : 'Lucky Deal put away'); drawAll(); if (cur) render(cur); return }
  if (id === 'paint' || id === 'dust' || id === 'rainbow') { openPanel('workers'); toast('Pick a worker in the list and press ' + (id === 'paint' ? 'Gold' : id === 'dust' ? 'Diamond' : 'Rainbow')); return }
  st.items[id]--;
  if (id === 'coffee') st.boost.coffee += 120; if (id === 'energy') st.boost.energy += 300; if (id === 'potion') st.boost.potion += 600; if (id === 'umbrella') st.boost.umbrella += 900; if (id === 'star') { st.boost.star += 300; showBanText('You started Server Luck ×2 for everyone (5 min)') }
  if (id === 'tax') { const g = baseIncome() * 600; st.cash += g; st.earned += g; toast('Tax refund: +$' + fmt(g), 'lime') }
  if (id === 'insider') { if (!nextNews) nextNews = pickNews(); newsT = Math.min(newsT, 60); toast('Insider tip: next up is “' + nextNews[0] + '”', 'aqua') }
  SFX.coin(); drawAll(); if (cur) render(cur)
}
function craft(i) {
  const R = [['lucky', 10, 'cl', 'g'], ['cl:g', 10, 'cl', 'o'], ['cl:o', 10, 'cl', 'd'], ['cl:d', 10, 'cl', 'm'], ['paint', 3, 'it', 'dust'], ['dust', 5, 'it', 'rainbow']][i];
  const have = R[0].startsWith('cl:') ? st.cl[R[0][3]] : st.items[R[0]]; if (have < R[1]) return;
  if (R[0].startsWith('cl:')) st.cl[R[0][3]] -= R[1]; else st.items[R[0]] -= R[1]; if (st.armed && !st.cl[st.armed]) st.armed = null; // the one on the lock went into the craft
  if (R[2] === 'cl') st.cl[R[3]]++; else st.items[R[3]]++; SFX.clover(); drawAll(); render('items')
}
function equipCharm(c) { const e = st.charms.eq, i = e.indexOf(c); if (i >= 0) e.splice(i, 1); else { if (e.length >= charmSlots()) e.shift(); e.push(c) } SFX.click(); drawAll(); render('items') }
function lostItems() { return Object.keys(ITEMS).filter(k => st.items[k] > 0).map(k => st.items[k] + ' ' + ITEMS[k][0]) }
function doIPO() {
  if (st.cash < ipoReq() || cine) return;
  const from = district(st.ipo), oldFloors = floorsFor(st.ipo), before = { cs: CASES[caseIdx()], sign: SIGNS[Math.min(st.ipo, 10)], fl: oldFloors, cap: deskCap(), units: totalUnits() }; st.ipo++; st.goal0 = 0; st.shares += st.ipo;
  st.cash = st.sup.start ? 5000 * Math.pow(4, st.sup.start - 1) : 0;
  Object.keys(st.up).forEach(k => st.up[k] = 0); Object.keys(st.items).forEach(k => st.items[k] = 0); st.luckyArmed = false;
  st.boost = { coffee: 0, energy: 0, potion: 0, umbrella: 0, star: 0, crash: 0, rush: 0, sl2: 0, sl5: 0, ny: 0 };
  if (st.charms.eq.length > charmSlots()) st.charms.eq.length = charmSlots(); st.coach.hold = ''; st.coach.holdP = 0;
  bestPlace(false); passXP(300); closePanel(); checkAch(); drawAll(); save();
  const cs = CASES[caseIdx()], nl = SIGNS[Math.min(st.ipo, 10)], fl = floorsFor(st.ipo);
  ipoDoneHtml = `<p class="big">IPO ${st.ipo} done!</p>
  <div class="row"><div class="grow"><h3>Office</h3><small>${before.sign} → <b>${nl}</b> · ${before.fl} → ${fl} floor${fl === 1 ? '' : 's'}, new interior</small></div></div>
  ${deskCap() > before.cap ? `<div class="row"><div class="grow"><h3>Room for ${deskCap()} desks</h3><small>Was ${before.cap}. ${FREE_DESKS} desks on the new floor are ready, your team already sits there. The other ${PER_FLOOR - FREE_DESKS} you buy in Upgrades.</small></div><button class="btn aqua" data-act="seefloor">See floor ${fl + 1}</button></div>` : ''}
  <div class="row"><div class="grow"><h3>Briefcase</h3><small>${before.cs.n === cs.n ? cs.n + ' (next one at a later IPO)' : before.cs.n + ' → <b>' + cs.n + '</b> · luck ×' + before.cs.b + ' → ×' + cs.b + ', max ×' + before.cs.cap + ' → ×' + cs.cap}</small></div></div>
  <div class="row"><div class="grow"><h3>+${st.ipo} share${st.ipo > 1 ? 's' : ''}</h3><small>Spend them in Upgrades → Shares: more income, clovers, mutations, start money</small></div><button class="btn gold" data-act="goshares">Spend</button></div>
  <div class="row"><div class="grow"><h3>Your team stays</h3><small>All ${before.units} workers kept. Your best ${Math.min(deskN(), before.units)} sit at the desks.</small></div></div>
  <div class="row"><div class="grow"><h3>Prices ×${IPO_PRICE}</h3><small>Money upgrades start again, ${IPO_PRICE}× pricier. Next IPO at $${fmt(ipoReq())}.</small></div></div>
  <button class="btn lime" data-act="close">Let's go!</button>`;
  ipoCinematic({ n: st.ipo, moved: district(st.ipo) !== from, grow: fl !== oldFloors });
}

/* ================= EVENTS ================= */
function pickNews() { const negOK = !st.newsHist.slice(-3).some(Boolean); const L = NEWS.filter(x => negOK || x[2] >= 1); let tot = 0; L.forEach(x => tot += x[4]); let r = Math.random() * tot; for (const x of L) { r -= x[4]; if (r <= 0) return x } return L[0] }
function startNews(nw) { news = { t: nw[0], k: nw[1], m: nw[2], left: nw[3], neg: nw[2] < 1 }; st.newsHist.push(nw[2] < 1); st.newsHist = st.newsHist.slice(-3); SFX.news(); drawNews(); updTicker(); hugoSays(nw[0] + (st.taught.news ? '' : ' Open your TEAM and tap PLACE BEST!')); st.taught.news = true; teamReact(nw[2] >= 1 ? 'cheer' : 'palm', 2.2, ['Tech', 'Finance', 'Energy', 'Leisure', 'Real estate'].includes(nw[1]) ? nw[1] : null) }
function newsTick(dt) {
  if (news) { news.left -= dt; if (news.left <= 0) { news = null; newsT = rnd(240, 480); drawNews(); updTicker() } return }
  if (st.tut < TDONE) return; // the first real news comes 2 minutes after the tutorial
  newsT -= dt; if (newsT <= 0) { const nw = nextNews || pickNews(); nextNews = null; startNews(nw) }
}
function restock() {
  market = []; let tot = 0; MARKET.forEach(p => tot += p[1]); for (let i = 0; i < 6; i++) { let r = Math.random() * tot, p = MARKET[0]; for (const x of MARKET) { r -= x[1]; if (r <= 0) { p = x; break } } market.push({ id: p[0], sec: p[2], sold: false }) } marketT = 300
}
const MARKET = [['coffee', 20, 120], ['potion', 18, 600], ['energy', 15, 300], ['tax', 15, 500], ['umbrella', 10, 600], ['paint', 8, 1800], ['dust', 5, 7200], ['c:cat', 3, 3600], ['c:watch', 2, 3600], ['d:aquarium', 1.5, 3600], ['c:coin', 1, 14400], ['d:cooler', 1, 7200], ['d:bull', .4, 28800], ['cg', .1, 3600]];
function marketName(id) { if (id === 'cg') return ['Green clover', CLV[0][4] + ' luck for one deal, always ' + CLMIN[0] + ' or better']; if (id.startsWith('c:')) { const c = CHARMS[id.slice(2)]; return [c[0] + ' (charm)', c[1]] } if (id.startsWith('d:')) { const d = DECOR[id.slice(2)]; return [d[0] + ' (decor)', d[1]] } return ITEMS[id] }
function cloverTick() {
  const n = Math.min(st.desks.length, deskN()), cm = 1 + .05 * st.sup.clover;
  for (let i = 0; i < n; i++) {
    const { u } = parseK(st.desks[i]); const ch = CLCH[u.t];
    for (let j = CLV.length - 1; j >= 0; j--) if (Math.random() < ch[j] * cm) {
      const c = CLV[j]; st.cl[c[0]]++; if (j === 2) st.stats.dfound++; SFX.clover(j); drawClovers(); deskPop(i, c[2], '+1 ' + c[1], j); cloverFx(i, j);
      if (j === 0) toast(u.name + ' found a green clover!', 'lime'); if (j === 1 || j === 3) { st.feed.unshift([c[2], c[1]]); st.feed.length = Math.min(st.feed.length, 3); drawFeed() } if (j === 1) toast(u.name + ' found a golden clover!', 'gold'); if (j === 2) showBanText('Server: You found a Diamond clover!'); if (j === 3) showBanText('Server: You found a MYTHICAL clover!');
      break
    }
  }
  drawClovers(); checkAch()
}
function crashTick(dt) {
  if (st.tut < TDONE) return;
  if (crash) { crash.left -= dt; crash.got += income() * dt; if (crash.got >= crash.goal) { crash = null; grant({ potion: 1, cg: 1 }); SFX.fan(); teamReact('cheer', 3); showBanText('Crash stopped! +1 Luck Potion, +1 Green clover'); }
    else if (crash.left <= 0) { crash = null; st.boost.crash = 300; SFX.no(); showBanText('The market crashed: income ×0.75 for 5 min') } drawEvent(); return }
  crashT -= dt; if (crashT <= 0 && baseIncome() > 0) { crashT = rnd(2700, 4500); crash = { left: 600, got: 0, goal: baseIncome() * 600 * 1.2 }; SFX.news(); hugoSays('Big crash coming! Earn the goal in 10 minutes to stop it.'); teamReact('palm', 3); drawEvent() }
}
function taxTick(dt) {
  if (st.tut < TDONE) return;
  if (tax) { tax.left -= dt; if (tax.left <= 0) { tax = null; hideInspector() } drawEvent(); return }
  taxT -= dt; if (taxT <= 0) { taxT = rnd(300, 600); tax = { left: 10 }; showInspector(); SFX.news(); drawEvent() }
}
function shooTax() { if (!tax) return; tax = null; hideInspector(); teamReact('cheer', 1.6); st.items.tax++; SFX.coin(); toast('The tax inspector left. +1 Tax Refund', 'lime'); drawEvent(); drawAll() }
// New Year's ball drop: countdown on Dec 31, at midnight fireworks and ×5 luck for 15 min
let nyLeft = null, nyTest = null, nyPrev = null;
function nyTick(dt) {
  const d = new Date();
  if (nyTest !== null) { nyTest -= dt; nyLeft = Math.max(0, nyTest); if (nyTest <= 0) { nyTest = null; nyLeft = null; nyFire() } return }
  if (d.getMonth() === 11 && d.getDate() === 31) nyLeft = 86400 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds());
  else { if (nyPrev !== null && nyPrev < 5 && d.getMonth() === 0 && d.getDate() === 1) nyFire(); nyLeft = null }
  nyPrev = nyLeft;
}
function nyFire() { st.boost.ny = 900; SFX.fan(); showBanText('Happy New Year! ×5 luck for everyone for 15 min'); fireworks(22); drawAll() }
/* ================= ACHIEVEMENTS, QUESTS ================= */
function checkAch() { ACH.forEach(a => { if (!st.ach[a[0]] && a[3](st)) { st.ach[a[0]] = true; grant(a[4]); if (!st.title) st.title = a[1]; if (AURAS[a[0]]) st.aura = a[0]; SFX.fan(); achBadge(a); updTag() } }) }
function questsToday() {
  if (st.q.date === today()) return; let seed = 0; for (const c of today()) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const ids = QPOOL.map((q, i) => i); const list = []; while (list.length < 3) { seed = (seed * 7919 + 13) % 9973; const i = ids.splice(seed % ids.length, 1)[0]; list.push(i) }
  st.q = { date: today(), list, prog: {}, got: [false, false, false], bonus: false, earn0: baseIncome() * 1800 }
}
// one hour in the game on one day (does not have to be in one go) = a free Diamond clover, once a day
const HOUR = 3600; function hourTick(dt) { const h = st.hour; if (h.d !== today()) st.hour = { d: today(), t: 0, got: false }; const a = st.hour.t; st.hour.t = Math.min(HOUR, a + dt); if (a < HOUR && st.hour.t >= HOUR) { toast('One hour in the game! Free Diamond clover in Quests', 'aqua'); SFX.fan() } }
const hourReady = () => st.hour.d === today() && st.hour.t >= HOUR && !st.hour.got;
function hourTake() { if (!hourReady()) return; st.hour.got = true; st.cl.d++; SFX.clover(); drawAll(); save() }
function qProg(kind, n) { const q = st.q; q.list.forEach(i => { if (QPOOL[i][0] === kind) q.prog[kind] = (q.prog[kind] || 0) + n }) }
function qVal(i) { const q = QPOOL[i]; if (q[0] === 'earn') return st.q.prog.earn || 0; return Math.min(q[2], st.q.prog[q[0]] || 0) }
