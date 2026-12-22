/* ================= RIVAL TOWER: rules =================
   A skyscraper full of rich rivals, one big investor per floor. Your 5 rarest investors play against them for their
   capital. Win = one floor up, the loot gets better. The tower has 100 floors: the 20 named rivals come back stronger as
   II, III, IV and V. Endless mode opens after floor 20: one wave after the other until you lose or stop. AUTO plays by
   itself (weaker than your own taps). The fight itself is in 68-battle.js, no numbers are decided there. */
const TOP = 20, MAXF = 100, ENDF = 20, TSEC = { Tech: '#22B8E8', Finance: '#2EBD4F', 'Real estate': '#E8872E', Leisure: '#FF5C93', Energy: '#F2B600', All: '#C54CFF' };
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
  ['Fat Cat', 'Leisure', { look: 'cat', fit: 'suit', shirt: '#7A0F22', tie: '#FFC928', pants: '#23262E' }, 'I always land on my feet.'],
  ['Skyscraper Sid', 'Real estate', { look: 'golem', fit: 'suit', shirt: '#4E5866', tie: '#E8872E' }, 'I am the building.'],
  ['Robo Trader 9000', 'Tech', { look: 'robot', fit: 'suit', shirt: '#1B2740', tie: '#22D3FF', pants: '#1B2740' }, 'PROFIT. PROFIT. PROFIT.'],
  ['Baron Blackout', 'Energy', { look: 'vampire', fit: 'suit', hair: 'side', hairc: 5, shirt: '#20242C', tie: '#C0262E', pants: '#20242C' }, 'Lights out for you.'],
  ['Island Collector', 'Leisure', { look: 'whale', fit: 'suit', shirt: '#17608A', tie: '#FFD24A', pants: '#F4F6F8' }, 'I buy one per week.'],
  ['Count Compound', 'Finance', { look: 'wizard', fit: 'suit', hair: 'long', hairc: 7, shirt: '#3A1FC0', tie: '#FFFFFF' }, 'I grow every second.'],
  ['The Auditor', 'Energy', { look: 'penguin', fit: 'suit', shirt: '#0F1218', tie: '#FFFFFF', pants: '#0F1218' }, 'Show me your papers.'],
  ['The Chairman', 'Finance', { look: 'crown', fit: 'suit', hair: 'long', hairc: 7, shirt: '#D9A400', tie: '#7A1030', pants: '#7A1030' }, 'So you made it to the top.'],
  // the legends on their own floors: friendly parodies of famous business people with made-up names, no real photos, no real
  // brands. No politicians: Roblox does not allow them
  ['Warren Buffay', 'Finance', { look: 'glasses', fit: 'suit', hair: 'short', hairc: 7, skin: '#F5CBA7', shirt: '#2A3550', tie: '#C0262E', pants: '#2A3550' }, 'First lunch, then your money.'],
  ['Bill Gaits', 'Tech', { look: 'glasses', fit: 'plain', hair: 'side', hairc: 3, skin: '#F5CBA7', shirt: '#2F6FB5', pants: '#5A5F6B' }, 'Did you try to restart?'],
  ['Mark Zuckerbot', 'Leisure', { look: 'human', fit: 'tee', hair: 'short', hairc: 2, skin: '#FFE3C4', shirt: '#8A919C', pants: '#2E3A52', shoes: '#FFFFFF' }, 'I am a normal human. Hello.'],
  ['Jeff Bezoz', 'Real estate', { look: 'human', fit: 'plain', hair: 'none', skin: '#F5CBA7', shirt: '#F4F6F8', pants: '#3A4152' }, 'Your defeat arrives tomorrow.'],
  ['Elom Nusk', 'Energy', { look: 'human', fit: 'suit', hair: 'side', hairc: 1, skin: '#FFDBAC', shirt: '#14161D', tie: '#14161D', pants: '#14161D' }, 'Buy the tower? I bought Mars.'],
  ['Richard Bransom', 'Leisure', { look: 'human', fit: 'plain', hair: 'long', hairc: 4, skin: '#F5CBA7', shirt: '#F4F6F8', pants: '#3E5C86' }, 'Fun first. Then I win.'],
  ['Steve Jabs', 'Tech', { look: 'glasses', fit: 'plain', hair: 'buzz', hairc: 7, skin: '#F5CBA7', shirt: '#191B22', pants: '#4A6A94', shoes: '#DDE2E8' }, 'One more thing: you lose.'],
  ['Rocky Feller', 'Energy', { look: 'tophat', fit: 'suit', hair: 'short', hairc: 7, skin: '#F5CBA7', shirt: '#23262E', tie: '#7A5A1E', pants: '#3A3F4A' }, 'I built half of New York.'],
  ['Jensen Huge', 'Tech', { look: 'glasses', fit: 'plain', hair: 'side', hairc: 7, skin: '#F2C08B', shirt: '#101217', pants: '#14161D' }, 'The more you fight, the more I earn.']
];
const LEGEND = { 30: 25, 40: 26, 50: 27, 60: 20, 70: 21, 75: 28, 80: 22, 90: 23, 100: 24 };
const RGEAR = ['Bank Teller', 'Real Estate Agent', 'Call Center Agent', 'Yacht Captain', 'Hedge Fund Shark', 'Oil Baron', 'Spreadsheet Nerd', 'Surf Investor', 'Warehouse Worker', 'Bear Boss', 'Hamster Trader', '@wind', '@cards', '@tower', 'Tech Billionaire Bot', 'Vampire Banker', 'The Whale', 'Compound Interest Wizard', 'Black Hole Bank', 'King Midas', '@ukulele', '@floppy', '@surf', '@parcel', '@rocket', '@balloon', '@idea', '@derrick', '@chip']; // what they fight with (31-gear.js)
const bigFloor = f => f % 5 === 0;
function rivalAt(f, end) { const lg = end ? (f % 25 ? 0 : TOP + (f / 25 - 1) % (RIVALS.length - TOP)) : LEGEND[f] || 0, i = lg || (end ? (f * 7 + 5) % TOP : (f - 1) % TOP), r = RIVALS[i], n = end || lg ? 0 : Math.floor((f - 1) / TOP); return { f, i, name: r[0] + (n ? ' ' + ['II', 'III', 'IV', 'V'][Math.min(n, 4) - 1] : ''), sec: r[1], look: r[2], say: n ? ['Not you again!', 'I got richer since then.', 'This time I am prepared.', 'Nobody gets past me now.'][Math.min(n, 4) - 1] : r[3], big: bigFloor(f), pw: end ? endPower(f) : rivalPower(f) } }
// up to floor 20 every rival is 12 % stronger than the one below, then 6.8 %. Floor 100 needs a team of Cosmic and Eternal workers with stars
function rivalPower(f) { return 40 * Math.pow(1.12, Math.min(f, TOP) - 1) * Math.pow(1.068, Math.max(0, f - TOP)) * (bigFloor(f) ? 1.12 : 1) }
// endless: every wave 13 % stronger. A run starts at half of your record, so strong teams do not wait for a real rival
const endPower = w => 30 * Math.pow(1.13, w - 1) * (bigFloor(w) ? 1.12 : 1), endStart = () => 1 + Math.floor(st.tower.e / 2), nextFloor = () => Math.min(MAXF, st.tower.f + 1);
const TPOW = t => 10 * Math.pow(1.9, t - 1), MPOW = [1, 1.25, 1.6, 2.2];
const power = k => { const { u, m, s } = parseK(k); return TPOW(u.t) * MPOW[m] * Math.pow(1.35, s) };
// the 5 rarest investors, every one a different person
function towerTeam() {
  const best = {}; Object.keys(st.inv).concat(st.hr.s, st.hold.board).forEach(k => { const id = parseK(k).u.id; if (!best[id] || power(k) > power(best[id])) best[id] = k });
  return Object.values(best).sort((a, b) => parseK(b).u.t - parseK(a).u.t || power(b) - power(a) || parseK(b).u.inc - parseK(a).u.inc).slice(0, 5)
}
const secMul = (a, b) => a === 'All' || BEATS[a] === b ? 1.5 : 1;
// what the team is worth against this rival, with the sector bonus
const teamPower = (keys, sec) => keys.reduce((s, k) => s + power(k) * (sec ? secMul(parseK(k).u.sec, sec) : 1), 0);
function chance(keys, r) { const q = teamPower(keys, r.sec) / r.pw; return q > 1.7 ? ['Easy', '#2EBD4F'] : q > 1.05 ? ['Good odds', '#62CB2B'] : q > .72 ? ['Hard, use your timing', '#F29A00'] : q > .5 ? ['Very hard', '#E8432F'] : ['Too strong for now', '#C0262E'] }
/* loot: money grows with the floor (minutes of your income), items get rarer the higher you are. No clovers here: those only come from workers at desks */
const TL_LOW = ['lucky', 'coffee', 'tax', 'energy'], TL_MID = ['potion', 'insider', 'umbrella', 'energy'], TL_HI = ['paint', 'star', 'potion'];
function towerLoot(f) { // only for the first win on a floor
  const items = {}, add = (k, n) => { items[k] = (items[k] || 0) + n }, p = (a, q) => a[(f * 7 + q * 3) % a.length];
  if (f === MAXF) { add('rainbow', 2); add('star', 2) } else if (f === 50 || f === 75) { add('rainbow', 1); add('star', 1) } else if (f === 25) { add('dust', 2); add('star', 1) }
  else if (f % 10 === 0) { add('dust', 1); add(f < 40 ? 'potion' : 'star', 1) } else if (bigFloor(f)) add('paint', 1); else add(p(f < 20 ? TL_LOW : f < 50 || f % 3 ? TL_MID : TL_HI, 0), 1);
  return { items, min: 1.5 + f * .05 }
}
// farming (floors) and endless waves: money every win, items by luck. Only small items without tax refunds, so AUTO cannot print money
const FARM = ['lucky', 'coffee', 'energy', 'lucky', 'coffee', 'umbrella', 'insider', 'potion'];
const RLOOT = [['paint', 10, .015], ['star', 20, .012], ['dust', 30, .005], ['rainbow', 50, .001]]; // from which floor, chance per win
function luckLoot(p, lv, k) { const items = {}; if (Math.random() < p) items[pick(FARM)] = 1; RLOOT.forEach(([id, from, q]) => { if (lv >= from && Math.random() < q * k) items[id] = (items[id] || 0) + 1 }); return items }
const farmP = f => .25 + Math.min(f, 100) * .001, reLoot = f => ({ items: luckLoot(farmP(f), f, 1), min: .2 + Math.min(f, 100) * .003 });
const endLoot = w => ({ items: bigFloor(w) ? luckLoot(1, w, 3) : luckLoot(.15, w, 1), min: .1 + Math.min(w, 100) * .004 }); // every 5th wave is a big rival with a sure item
function giveLoot(l) { grant(l.items); const g = Math.max(100, baseIncome() * 60 * l.min); st.cash += g; st.earned += g; return g }
const lootHTML = (l, cash) => `<span class="lt"><i class="coin">$</i>${cash ? '+$' + fmt(cash) : '$' + fmt(Math.max(100, baseIncome() * 60 * l.min))}</span>` + Object.keys(l.items).map(k => `<span class="lt" title="${ITEMS[k][0]}">${icon(k)}${l.items[k]}× ${ITEMS[k][0]}</span>`).join('');
const secTag = (s, on) => `<b class="sec${on ? ' on' : ''}" style="--sc:${TSEC[s]}">${s}</b>`;
const pct = p => (p * 100 < 1 ? (p * 100).toFixed(1) : Math.round(p * 1000) / 10) + '%';
const rareTxt = (lv, k) => RLOOT.filter(x => lv >= x[1]).map(x => ITEMS[x[0]][0] + ' ' + pct(x[2] * k)).join(', ');
function towerHTML() {
  const end = tab.tw === 'end', open = st.tower.f >= ENDF, f = end ? endStart() : nextFloor(), top = !end && st.tower.f >= MAXF, r = rivalAt(f, end), team = towerTeam(), odds_ = chance(team, r), weak = Object.keys(BEATS).find(k => BEATS[k] === r.sec), P0 = teamPower(team, r.sec);
  let h = tabsH('tw', [['fl', 'Floors'], ['end', 'Endless']]);
  if (end && !open) return h + `<div class="row"><div class="grow"><h3>Endless opens after floor ${ENDF}</h3><small>One rival after the other until you lose or stop. You are at floor ${st.tower.f}.</small></div></div>`;
  h += `<div class="tw"><div class="twr" style="--sc:${TSEC[r.sec]}"><div class="pw">${rivalFace(r.i)}</div><div><small>${end ? 'Endless, starts at wave ' + f : top ? 'You beat all ' + MAXF + ' floors!' : 'Floor ' + f + ' of ' + MAXF}${r.big ? ', big rival' : ''}</small><h3>${esc(r.name)}</h3>${secTag(r.sec)}<small>Weak against ${weak}</small></div></div>
  <div class="twv"><div class="vs"><span><small>Your 5</small><b>${fmt(P0 * 10)}</b></span><i>vs</i><span><small>Rival</small><b>${fmt(r.pw * 10)}</b></span></div><span class="odd" style="background:${odds_[1]}">${odds_[0]}</span><button class="btn lime" data-act="${end ? 'endless' : top ? 'rematch' : 'fight'}" ${team.length ? '' : 'disabled'}>${end ? 'Start the run' : top ? 'Fight again' : 'Go to floor ' + f}</button></div></div>
  <div class="row"><div class="grow"><h3>AUTO</h3><small>${end ? 'Your team fights alone and starts a new run when it loses.' : 'Your team fights alone and climbs. When a rival is too strong, it farms the last floor and tries again.'} Your own taps hit harder. Keep the game open.</small></div><button class="btn ${st.tower.auto ? 'lime' : 'g'}" data-act="tauto" aria-pressed="${!!st.tower.auto}">${st.tower.auto ? 'On' : 'Off'}</button></div>
  <div class="tw5">${team.map(k => { const { u, m, s } = parseK(k), str = secMul(u.sec, r.sec) > 1; return `<div class="${str ? 'str' : ''}" data-ra="${u.t}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}</div><b>${esc(u.name)}${s ? ' ' + '★'.repeat(s) : ''}</b>${secTag(u.sec, str)}${str ? '<em>STRONG</em>' : ''}</div>` }).join('')}</div>`;
  if (end) { const q = rareTxt(99, 3); return h + `<div class="row"><div class="grow"><small>Your record</small><div class="big">${st.tower.e ? 'Wave ' + st.tower.e : 'None yet'}</div></div></div><p class="note">Every wave is 13% stronger. Between two waves your team gets 35% of its capital back. You keep all loot, also when you lose. Every wave pays money and has a 15% chance for an item, every 5th wave gives one for sure. Rare items on every 5th wave: ${q} (the best ones from wave 20, 30 and 50 on).</p>` }
  if (!top) h += `<div class="row"><div class="grow"><h3>Loot for floor ${f}</h3><div class="lts">${lootHTML(towerLoot(f))}</div></div></div>`;
  h += `<p class="note">Your 5 rarest investors take part on their own. Tap when the ring closes: harder hits, better blocks. You never lose a worker. Auto-Invest waits while you are in the tower.</p>`;
  const up = [1, 2, 3, 4, 5].filter(i => f + i <= MAXF); if (up.length) h += '<div class="row"><div class="grow"><h3>Coming up</h3><div class="ups">' + up.map(i => { const q = rivalAt(f + i), l = Object.keys(towerLoot(f + i).items); return `<div class="${q.big ? 'big' : ''}"><small>${f + i}</small>${l.map(icon).join('')}<span>${esc(q.name)}</span></div>` }).join('') + '</div></div></div>';
  if (st.tower.f && !top) { const c = rareTxt(st.tower.f, 1); h += `<div class="row"><div class="grow"><h3>Farm floor ${st.tower.f}: ${esc(rivalAt(st.tower.f).name)}</h3><small>Money every win, an item with ${pct(farmP(st.tower.f))} chance${c ? '. Rare: ' + c : '. Rare items from floor 10 on'}</small></div><button class="btn aqua" data-act="rematch">Fight again</button></div>` }
  return h + `<div class="row"><div class="grow"><h3>Leaderboards</h3><small>Deals, rarest worker, richest, playtime, highest floor</small></div><button class="btn gold" data-act="goranks">Open</button></div>`
}
