/* ================= RIVAL TOWER: rules =================
   A skyscraper full of rich rivals, one big investor per floor. Your 5 rarest investors play against them for their
   capital. Win = one floor up, the loot gets better. Floor 20 is the last named rival, after that the tower never ends
   and every rival is a little stronger. The fight itself is in 68-battle.js, no numbers are decided there. */
const TOP = 20, TSEC = { Tech: '#22B8E8', Finance: '#2EBD4F', 'Real estate': '#E8872E', Leisure: '#FF5C93', Energy: '#F2B600', All: '#C54CFF' };
const BEATS = { Tech: 'Finance', Finance: 'Real estate', 'Real estate': 'Leisure', Leisure: 'Energy', Energy: 'Tech' }; // key is strong against value
const SKILL = { Tech: 'Hacks: the next attack is weaker', Finance: 'Perfect hits hit harder', 'Real estate': 'Builds a shield', Leisure: 'Heals the team', Energy: 'Fills ALL IN faster', All: 'Strong against everyone' };
// name, sector, look and clothes (same fields as WLOOK in 30-avatar.js), what they say when you walk in
const RIVALS = [
  ['Penny Pincher', 'Finance', { look: 'glasses', fit: 'suit', hair: 'side', hairc: 7, shirt: '#6B7480', tie: '#8A5A2B' }, 'You want MY pennies?'],
  ['Landlord Larry', 'Real estate', { look: 'tophat', fit: 'suit', hair: 'short', hairc: 7, shirt: '#5B3A2A', tie: '#FFB000' }, 'Your rent just went up.'],
  ['Spam Caller Sam', 'Tech', { look: 'headset', fit: 'hoodie', hair: 'spiky', hairc: 3, shirt: '#2E5E8C' }, 'We tried to reach you!'],
  ['Captain Overdraft', 'Leisure', { look: 'captain', fit: 'suit', hair: 'curly', hairc: 7, shirt: '#1F3A5F', tie: '#E8432F', pants: '#FFFFFF' }, 'My yacht is on credit.'],
  ['The Loan Shark', 'Finance', { look: 'shark', fit: 'suit', shirt: '#23262E', tie: '#E8432F', pants: '#23262E' }, 'Interest is 900 percent.'],
  ['Gas Pump Gus', 'Energy', { look: 'hardhat', fit: 'overall', hair: 'buzz', hairc: 5, shirt: '#C0392B', pants: '#39414F' }, 'Prices only go up!'],
  ['Pop-up King', 'Tech', { look: 'crown', fit: 'hoodie', hair: 'bob', hairc: 9, shirt: '#8A2BD8' }, 'Click here to lose!'],
  ['Timeshare Tina', 'Leisure', { look: 'human', girl: 1, fit: 'suit', hair: 'long', hairc: 4, shirt: '#E0457B', tie: '#FFFFFF' }, 'Only 90 easy payments!'],
  ['Brick Baroness', 'Real estate', { look: 'human', girl: 1, fit: 'suit', hair: 'bun', hairc: 6, shirt: '#9A3B26', tie: '#FFC928' }, 'I own this street.'],
  ['The Big Bear', 'Finance', { look: 'bear', fit: 'suit', shirt: '#4A1520', tie: '#FFC928', pants: '#2B1015' }, 'The market is falling.'],
  ['Flip the Coin Guy', 'Tech', { look: 'shades', fit: 'tee', hair: 'short', hairc: 4, shirt: '#0EA5E0', pants: '#22252E' }, 'To the moon, bro!'],
  ['Windfall Wilma', 'Energy', { look: 'human', girl: 1, fit: 'vest', hair: 'pony', hairc: 6, shirt: '#3E8E4E', pants: '#46536E' }, 'You feel that breeze?'],
  ['Casino Cat', 'Leisure', { look: 'cat', fit: 'suit', shirt: '#7A0F22', tie: '#FFC928', pants: '#23262E' }, 'The house always wins.'],
  ['Skyscraper Sid', 'Real estate', { look: 'golem', fit: 'suit', shirt: '#4E5866', tie: '#E8872E' }, 'I am the building.'],
  ['Robo Trader 9000', 'Tech', { look: 'robot', fit: 'suit', shirt: '#1B2740', tie: '#22D3FF', pants: '#1B2740' }, 'PROFIT. PROFIT. PROFIT.'],
  ['Baron Blackout', 'Energy', { look: 'vampire', fit: 'suit', hair: 'side', hairc: 5, shirt: '#20242C', tie: '#C0262E', pants: '#20242C' }, 'Lights out for you.'],
  ['Island Collector', 'Leisure', { look: 'whale', fit: 'suit', shirt: '#17608A', tie: '#FFD24A', pants: '#F4F6F8' }, 'I buy one per week.'],
  ['Count Compound', 'Finance', { look: 'wizard', fit: 'suit', hair: 'long', hairc: 7, shirt: '#3A1FC0', tie: '#FFFFFF' }, 'I grow every second.'],
  ['The Auditor', 'Energy', { look: 'penguin', fit: 'suit', shirt: '#0F1218', tie: '#FFFFFF', pants: '#0F1218' }, 'Show me your papers.'],
  ['The Chairman', 'Finance', { look: 'crown', fit: 'suit', hair: 'long', hairc: 7, shirt: '#D9A400', tie: '#7A1030', pants: '#7A1030' }, 'So you made it to the top.']
];
const RGEAR = ['Bank Teller', 'Real Estate Agent', 'Call Center Agent', 'Yacht Captain', 'Hedge Fund Shark', 'Oil Baron', 'Spreadsheet Nerd', 'Surf Investor', 'Warehouse Worker', 'Bear Boss', 'Hamster Trader', '@wind', '@cards', '@tower', 'Tech Billionaire Bot', 'Vampire Banker', 'The Whale', 'Compound Interest Wizard', 'Black Hole Bank', 'King Midas']; // what they fight with (31-gear.js)
const bigFloor = f => f % 5 === 0;
function rivalAt(f) { const i = (f - 1) % TOP, r = RIVALS[i], n = Math.floor((f - 1) / TOP); return { f, i, name: r[0] + (n ? ' ' + ['II', 'III', 'IV', 'V'][Math.min(n, 4) - 1] : ''), sec: r[1], look: r[2], say: n ? 'Not you again!' : r[3], big: bigFloor(f), pw: rivalPower(f) } }
// up to floor 20 every rival is 30 % stronger than the one below, in the endless part 6 %
function rivalPower(f) { return 40 * Math.pow(1.3, Math.min(f, TOP) - 1) * Math.pow(1.06, Math.max(0, f - TOP)) * (bigFloor(f) ? 1.12 : 1) }
const TPOW = t => 10 * Math.pow(1.9, t - 1), MPOW = [1, 1.25, 1.6, 2.2];
const power = k => { const { u, m, s } = parseK(k); return TPOW(u.t) * MPOW[m] * Math.pow(1.35, s) };
// the 5 rarest investors, every one a different person
function towerTeam() {
  const best = {}; Object.keys(st.inv).forEach(k => { if (!(st.inv[k] > 0)) return; const id = parseK(k).u.id; if (!best[id] || power(k) > power(best[id])) best[id] = k });
  return Object.values(best).sort((a, b) => parseK(b).u.t - parseK(a).u.t || power(b) - power(a) || parseK(b).u.inc - parseK(a).u.inc).slice(0, 5)
}
const secMul = (a, b) => a === 'All' || BEATS[a] === b ? 1.5 : 1;
// what the team is worth against this rival, with the sector bonus
const teamPower = (keys, sec) => keys.reduce((s, k) => s + power(k) * (sec ? secMul(parseK(k).u.sec, sec) : 1), 0);
function chance(keys, r) { const q = teamPower(keys, r.sec) / r.pw; return q > 1.7 ? ['Easy', '#2EBD4F'] : q > 1.05 ? ['Good odds', '#62CB2B'] : q > .72 ? ['Hard, use your timing', '#F29A00'] : q > .5 ? ['Very hard', '#E8432F'] : ['Too strong for now', '#C0262E'] }
/* loot: money grows with the floor (minutes of your income), items get rarer the higher you are. No clovers here: those only come from workers at desks */
const TL_LOW = ['lucky', 'coffee', 'tax', 'energy'], TL_MID = ['potion', 'insider', 'umbrella', 'energy'], TL_HI = ['paint', 'star', 'potion'];
function towerLoot(f) {
  const items = {}, add = (k, n) => { items[k] = (items[k] || 0) + n }, p = (a, q) => a[(f * 7 + q * 3) % a.length];
  if (f === 5) add('paint', 1); else if (f === 10) { add('dust', 1); add('potion', 2) } else if (f === 15) { add('dust', 2); add('star', 1) } else if (f === TOP) add('rainbow', 1);
  else if (f > TOP) { if (f % 25 === 0) add('rainbow', 1); else if (bigFloor(f)) { add('dust', 1); add('star', 1) } else { add(p(TL_HI, 0), 1); add(p(TL_MID, 1), 1) } }
  else if (f < 5) add(p(TL_LOW, 0), 2); else if (f < 10) { add(p(TL_MID, 0), 1); add(p(TL_LOW, 1), 2) } else if (f < 15) add(p(TL_MID, 0), 3); else { add(p(TL_HI, 0), 1); add(p(TL_MID, 1), 2) }
  return { items, min: 3 + Math.min(f, 40) * .5 }
}
// farming: the last beaten rival can be fought again as often as you like. One item for sure, better ones by luck
const RLOOT = [['paint', 10, .05], ['star', 12, .05], ['dust', 15, .02], ['rainbow', TOP, .004]];
function reLoot(f) { const items = {}, l = f < 8 ? TL_LOW : Math.random() < .5 ? TL_LOW : TL_MID; items[l[Math.floor(Math.random() * l.length)]] = 1; RLOOT.forEach(([k, from, p]) => { if (f >= from && Math.random() < p) items[k] = (items[k] || 0) + 1 }); return { items, min: .4 + Math.min(f, 40) * .015 } }
function giveLoot(l) { grant(l.items); const g = Math.max(100, baseIncome() * 60 * l.min); st.cash += g; st.earned += g; return g }
const lootHTML = (l, cash) => `<span class="lt"><i class="coin">$</i>${cash ? '+$' + fmt(cash) : '$' + fmt(Math.max(100, baseIncome() * 60 * l.min))}</span>` + Object.keys(l.items).map(k => `<span class="lt" title="${ITEMS[k][0]}">${icon(k)}${l.items[k]}× ${ITEMS[k][0]}</span>`).join('');
const secTag = (s, on) => `<b class="sec${on ? ' on' : ''}" style="--sc:${TSEC[s]}">${s}</b>`;
function towerHTML() {
  const f = st.tower.f + 1, r = rivalAt(f), team = towerTeam(), odds_ = chance(team, r), L = towerLoot(f), weak = Object.keys(BEATS).find(k => BEATS[k] === r.sec), P0 = teamPower(team, r.sec);
  let h = `<div class="tw"><div class="twr" style="--sc:${TSEC[r.sec]}"><div class="pw">${rivalFace(r.i)}</div><div><small>${f > TOP ? 'Endless, floor ' + f : 'Floor ' + f + ' of ' + TOP}${r.big ? ', big rival' : ''}</small><h3>${esc(r.name)}</h3>${secTag(r.sec)}<small>Weak against ${weak}</small></div></div>
  <div class="twv"><div class="vs"><span><small>Your 5</small><b>${fmt(P0 * 10)}</b></span><i>vs</i><span><small>Rival</small><b>${fmt(r.pw * 10)}</b></span></div><span class="odd" style="background:${odds_[1]}">${odds_[0]}</span><button class="btn lime" data-act="fight" ${team.length ? '' : 'disabled'}>Go to floor ${f}</button></div></div>
  <div class="tw5">${team.map(k => { const { u, m, s } = parseK(k), str = secMul(u.sec, r.sec) > 1; return `<div class="${str ? 'str' : ''}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}</div><b>${esc(u.name)}${s ? ' ' + '★'.repeat(s) : ''}</b>${secTag(u.sec, str)}${str ? '<em>STRONG</em>' : ''}</div>` }).join('')}</div>
  <div class="row"><div class="grow"><h3>Loot for floor ${f}</h3><div class="lts">${lootHTML(L)}</div></div></div>`;
  h += `<p class="note">Your 5 rarest investors take part on their own. Tap when the ring closes: harder hits, better blocks. You never lose a worker. Auto-Invest waits while you are in the tower.</p>`;
  h += '<div class="row"><div class="grow"><h3>Coming up</h3><div class="ups">' + [1, 2, 3, 4, 5].map(i => { const q = rivalAt(f + i), l = Object.keys(towerLoot(f + i).items); return `<div class="${q.big ? 'big' : ''}"><small>${f + i}</small>${l.map(icon).join('')}<span>${esc(q.name)}</span></div>` }).join('') + '</div></div></div>';
  if (st.tower.f) { const c = RLOOT.filter(x => st.tower.f >= x[1]); h += `<div class="row"><div class="grow"><h3>Farm floor ${st.tower.f}: ${esc(rivalAt(st.tower.f).name)}</h3><small>1 item every win${c.length ? ', sometimes ' + c.map(x => ITEMS[x[0]][0]).join(', ') : '. Better items from floor 10 on'}</small></div><button class="btn aqua" data-act="rematch">Fight again</button></div>` }
  return h + `<div class="row"><div class="grow"><h3>Leaderboards</h3><small>Deals, rarest worker, richest, playtime, highest floor</small></div><button class="btn gold" data-act="goranks">Open</button></div>`
}
