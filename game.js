import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ================= CORE HELPERS ================= */
const $ = s => document.querySelector(s);
const app = $('#app'), cv = $('#gl');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let TOUCH = matchMedia('(pointer: coarse)').matches;
if (TOUCH) app.classList.add('touch');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() };
const MONTH = new Date().getMonth() + 1;
function fmt(n) { n = Math.max(0, n); if (n < 1000) return String(Math.floor(n)); const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp']; let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++ } return (n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n)) + u[i] }
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const fmtH = s => Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min';

/* ================= DATA (from the game design document) ================= */
const TIERS = [null,
  { n: 'Common', c: '#9AA6B5', l: 0, h: 1.0 }, { n: 'Uncommon', c: '#45C25B', l: 0, h: 1.3 }, { n: 'Rare', c: '#2E8BFF', l: 0, h: 1.7 },
  { n: 'Epic', c: '#A24CFF', l: 1, h: 2.4 }, { n: 'Legendary', c: '#FFB000', l: 1, h: 3.0 }, { n: 'Mythic', c: '#FF3B6B', l: 2, h: 4.2 },
  { n: 'Secret', c: '#2B2F3A', l: 2, h: 5.2 }, { n: 'Divine', c: '#F2C200', l: 3, h: 34 }, { n: 'Cosmic', c: '#5A3DFF', l: 3, h: 62 },
  { n: 'Eternal', c: '#8FA3C0', l: 4, h: 30 }, { n: '???', c: '#FF2BD6', l: 4, h: 30 }];
const DEN = [0, 0, 4, 10, 50, 250, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8];
const UNITS = [
  [1, 'Coffee Intern', 'COFE', 1, 'Tech', 'human'], [1, 'Mail Carrier', 'PSTM', 1, 'Real estate', 'cap'], [1, 'Janitor', 'MOPP', 2, 'Energy', 'human'], [1, 'Bank Teller', 'TELR', 3, 'Finance', 'human'],
  [2, 'Accountant', 'ACCT', 5, 'Finance', 'glasses'], [2, 'Call Center Agent', 'CALL', 6, 'Tech', 'headset'], [2, 'Warehouse Worker', 'BOXX', 8, 'Energy', 'hardhat'], [2, 'Salesperson', 'SELL', 10, 'Leisure', 'human'],
  [3, 'Hamster Trader', 'HMST', 25, 'Finance', 'hamster'], [3, 'Spreadsheet Nerd', 'GRID', 30, 'Tech', 'glasses'], [3, 'Influencer Parrot', 'PRRT', 40, 'Leisure', 'parrot'], [3, 'Pizza Tycoon', 'PIZZ', 50, 'Leisure', 'chef'],
  [4, 'Stockbroker', 'BRKR', 150, 'Finance', 'human'], [4, 'Lawyer Fox', 'LAWF', 200, 'Real estate', 'fox'], [4, 'Real Estate Agent', 'RLTR', 250, 'Real estate', 'human'], [4, 'Startup Founder', 'IDEA', 300, 'Tech', 'cap'],
  [5, 'Banker Cat', 'MEOW', 1e3, 'Finance', 'cat'], [5, 'Hedge Fund Shark', 'SHRK', 1300, 'Finance', 'shark'], [5, 'Penguin Auditor', 'PNGU', 1600, 'Energy', 'penguin'], [5, 'Yacht Captain', 'YACH', 2e3, 'Leisure', 'captain'],
  [6, 'Oil Baron', 'OILB', 1e4, 'Energy', 'tophat'], [6, 'Tech Billionaire Bot', 'BOTS', 15e3, 'Tech', 'robot'], [6, 'Gold Rush Grandpa', 'NUGG', 2e4, 'Real estate', 'hardhat'],
  [7, 'Golden Bull', 'GBUL', 25e4, 'Finance', 'bull'], [7, 'Bear Boss', 'BRBS', 3e5, 'Finance', 'bear'], [7, 'The Whale', 'WHAL', 35e4, 'Leisure', 'whale'], [7, 'The Insider', 'INSD', 4e5, 'Tech', 'shades'], [7, 'Vault Golem', 'VLTG', 45e4, 'Real estate', 'golem'], [7, 'Compound Interest Wizard', 'WZRD', 5e5, 'Energy', 'wizard'],
  [8, 'Mercury, God of Trade', 'MRKR', 4e6, 'Finance', 'winged'], [8, 'King Midas', 'MIDA', 5e6, 'Real estate', 'crown'], [8, 'Golden Dragon', 'DRGN', 6e6, 'Energy', 'dragon'],
  [9, 'Moon Property Shark', 'MOON', 8e7, 'Real estate', 'astro'], [9, 'Planet Broker', 'ORBT', 1e8, 'Tech', 'astro'], [9, 'Black Hole Bank', 'HOLE', 12e7, 'Finance', 'void'],
  [10, 'The Invisible Hand', 'HAND', 2e9, 'Finance', 'ghost'], [10, 'Time-Traveling Investor', 'TMTX', 25e8, 'Tech', 'tophat'],
  [11, 'The Megacorp', 'MEGA', 5e10, 'All', 'mega'],
  // seasonal workers: only in briefcases during their month, they come back every year
  [5, 'Christmas Elf Accountant', 'ELFA', 1800, 'Leisure', 'elf', 12], [6, 'Vampire Banker', 'VAMP', 18e3, 'Finance', 'vampire', 10],
  [5, 'Easter Bunny Broker', 'BUNY', 1700, 'Finance', 'bunny', 4], [6, 'Surf Investor', 'SURF', 16e3, 'Leisure', 'surfer', 7]
].map(([t, name, tk, inc, sec, look, season], id) => ({ id, t, name, tk, inc, sec, look, season: season || 0 }));
const CORE = UNITS.filter(u => !u.season);
const inSeason = u => !u.season || u.season === MONTH || (u.season === 7 && MONTH === 8);
const pool = t => UNITS.filter(u => u.t === t && inSeason(u));
const MUT = [{ n: '', m: 1 }, { n: 'Gold', m: 2, p: .02 }, { n: 'Diamond', m: 5, p: .002 }, { n: 'Rainbow', m: 10, p: .0002 }];
const CLCH = { 1: [.001, .0001, .00001], 2: [.002, .0002, .00002], 3: [.004, .0004, .00004], 4: [.008, .0008, .00008], 5: [.015, .0015, .00015], 6: [.03, .003, .0003], 7: [.05, .005, .0005], 8: [.08, .008, .0008], 9: [.12, .012, .0012], 10: [.18, .018, .0018], 11: [.25, .025, .0025] };
const CLV = [['g', 'Green clover', '#3FB523', 100, '×100'], ['o', 'Golden clover', '#E0A000', 1e3, '×1,000'], ['d', 'Diamond clover', '#22B0E0', 1e4, '×10,000']];
const CASES = [{ n: 'Leather', at: 0, b: 1, cap: 10, col: 0x7A4A2A, met: 0 }, { n: 'Aluminium', at: 1, b: 1.5, cap: 25, col: 0xC3CCD6, met: .8 }, { n: 'Gold', at: 3, b: 2, cap: 100, col: 0xFFC928, met: .9 }, { n: 'Diamond', at: 6, b: 3, cap: 300, col: 0x9BEAFF, met: .3 }, { n: 'Wall Street', at: 10, b: 5, cap: 1000, col: 0x1C1C24, met: .6 }];
const UPG = [
  { id: 'auto', n: 'Auto-Invest', d: () => 'Your team invests by itself', max: 1, b: 1000, f: 1 },
  { id: 'luck', n: 'Luck', d: l => 'Rarer workers · now +' + (l * 5) + '%', max: 50, b: 100, f: 1.4 },
  { id: 'speed', n: 'Deal speed', d: l => 'Faster deals · now ' + (1.5 * Math.pow(.96, l)).toFixed(2) + ' s', max: 20, b: 150, f: 1.5 },
  { id: 'desks', n: 'Desks', d: () => deskN() >= deskCap() ? 'Building full · IPO adds floors' : 'More workers earn · now ' + deskN() + ' of ' + deskCap(), get max() { return Math.max(0, deskCap() - deskBase()) }, b: 300, f: 1.3, k: 30, f2: 1.08 },
  { id: 'multi', n: 'Multi-Deal', d: l => 'More workers per deal · now ×' + (1 + l), max: 4, b: 5e4, f: 6 },
  { id: 'pity', n: 'Guarantee', d: l => 'Epic at least every ' + (50 - 3 * l) + ' deals', max: 10, b: 1000, f: 1.6 },
  { id: 'item', n: 'Item chance', d: l => 'Bonus item chance · now ' + (5 + l) + '%', max: 15, b: 5000, f: 1.7 },
  { id: 'off', n: 'Offline time', d: l => 'Earn while away · up to ' + (2 + l * .5) + ' h', max: 8, b: 1000, f: 2 }];
const SUPG = [
  { id: 'inc', n: 'Income multiplier', d: l => 'More money · now +' + l * 10 + '%', max: 50, b: 1, f: 1.3 },
  { id: 'clover', n: 'Clover finder', d: l => 'More clovers · now +' + l * 5 + '%', max: 20, b: 5, f: 1.5 },
  { id: 'mut', n: 'Mutation chance', d: l => 'More Gold, Diamond, Rainbow · now +' + l * 5 + '%', max: 20, b: 3, f: 1.4 },
  { id: 'start', n: 'Start capital', d: l => 'Start every IPO with $' + fmt(l ? 5000 * Math.pow(4, l - 1) : 0), max: 10, b: 2, f: 1.6 }];
const ITEMS = {
  lucky: ['Lucky Deal', 'Your next deal gets ×10 luck (within the cap)'], coffee: ['Coffee', 'Double income for 2 min'],
  tax: ['Tax Refund', 'Get 10 min of income right now'], energy: ['Energy Drink', 'Deals twice as fast for 5 min'],
  potion: ['Luck Potion', '×2 luck for 10 min'], insider: ['Insider Tip', 'Shows the next market news 1 min early'],
  umbrella: ['Bailout Umbrella', 'Blocks bad market news for 15 min'], paint: ['Gold Paint', 'Turns one worker gold (×2)'],
  dust: ['Diamond Dust', 'Turns one worker diamond (×5)'], star: ['Server Luck Star', '×2 luck for everyone on the server for 5 min'],
  rainbow: ['Rainbow Spray', 'Turns one worker rainbow (×10)']};
// item rarity for the drop animation: 0 common (≥10%), 1 rare (≥3%), 2 epic (≥0.8%), 3 legendary
const itemRar = id => { const d = DROPS.find(x => x[0] === id); const p = d ? d[1] : 1; return p >= 10 ? 0 : p >= 3 ? 1 : p >= .8 ? 2 : 3 };
const RARC = ['#FFFFFF', '#2E8BFF', '#A24CFF', '#FFB000'], RARN = ['Common', 'Rare', 'Epic', 'Legendary'];
const DROPS = [['lucky', 25], ['coffee', 20], ['tax', 20], ['energy', 10], ['potion', 10], ['insider', 5], ['umbrella', 4], ['paint', 3.5], ['dust', 1.5], ['star', .8], ['rainbow', .2]];
const CHARMS = { horseshoe: ['Horseshoe', '+10% luck', { luck: .1 }], cat: ['Lucky Cat', '+10% income', { inc: .1 }], coin: ['Lucky Coin', '+25% luck', { luck: .25 }], watch: ['Golden Watch', '+15% deal speed', { speed: .15 }] };
const DECOR = { aquarium: ['Aquarium', '+3% income', .03], cooler: ['Golden Water Cooler', '+5% income', .05], bull: ['Bull Statue', '+10% income', .10] };
// text, sector, multiplier, duration (s), weight: durations from the game plan
const NEWS = [['Tech boom! Tech workers earn ×3', 'Tech', 3, 180, 15], ['Rate cut! Finance earns ×2', 'Finance', 2, 300, 15], ['Housing rally! Real estate earns ×2', 'Real estate', 2, 300, 15], ['Holiday season! Leisure earns ×3', 'Leisure', 3, 180, 15], ['Bull market! Everyone earns ×1.5', '*', 1.5, 180, 10], ['Job fair! Luck ×2 for everyone', 'luck', 2, 180, 10], ['Gold rush! Gold chance ×2', 'gold', 2, 300, 5], ['Energy crisis! Energy earns ×0.5', 'Energy', .5, 180, 10], ['Bear market! Everyone earns ×0.75', '*', .75, 120, 5]];
const DAILY = [['5 Lucky Deals', { lucky: 5 }], ['3 Coffee and 1 Tax Refund', { coffee: 3, tax: 1 }], ['1 Green clover', { cg: 1 }], ['2 Luck Potions', { potion: 2 }], ['2 Green clovers', { cg: 2 }], ['1 Gold Paint', { paint: 1 }], ['1 Golden clover', { co: 1 }]];
const QPOOL = [['deals', 'Make 500 deals', 500, { lucky: 2 }, '2 Lucky Deals'], ['epic', 'Hire 3 Epic or better', 3, { potion: 1 }, '1 Luck Potion'], ['legend', 'Hire 1 Legendary or better', 1, { cg: 1 }, '1 Green clover'], ['earn', 'Earn 30 minutes of your income', 1, { tax: 1 }, '1 Tax Refund'], ['news', 'React to market news with Place best', 1, { coffee: 2 }, '2 Coffee'], ['merge', 'Merge once', 1, { paint: 1 }, '1 Gold Paint'], ['ups', 'Buy 5 upgrades', 5, { energy: 1 }, '1 Energy Drink'], ['clover', 'Use 1 clover', 1, { lucky: 3 }, '3 Lucky Deals']];
const ACH = [
  ['boss', 'New Boss', 'Finish the tutorial', s => s.tut >= TDONE, { charm: 'horseshoe' }, 'Horseshoe charm'],
  ['busy', 'Busy Bee', 'Make 1,000 deals', s => s.deals >= 1e3, { lucky: 3 }, '3 Lucky Deals'],
  ['machine', 'Deal Machine', 'Make 100,000 deals', s => s.deals >= 1e5, { charm: 'watch' }, 'Golden Watch charm'],
  ['legend', 'Deal Legend', 'Make 1,000,000 deals', s => s.deals >= 1e6, { co: 1 }, '1 Golden clover'],
  ['purple', 'Purple Moment', 'Hire your first Epic', s => s.best >= 4, { coffee: 3 }, '3 Coffee'],
  ['goldie', 'Golden Touch', 'Hire your first Legendary', s => s.best >= 5, { cg: 1 }, '1 Green clover'],
  ['myth', 'Myth Hunter', 'Hire your first Mythic', s => s.best >= 6, { potion: 2 }, '2 Luck Potions'],
  ['agent', 'Secret Agent', 'Hire your first Secret', s => s.best >= 7, { charm: 'coin' }, 'Lucky Coin charm'],
  ['demi', 'Demigod', 'Hire your first Divine', s => s.best >= 8, { co: 1 }, '1 Golden clover'],
  ['astro', 'Astronaut', 'Hire your first Cosmic', s => s.best >= 9, { cd: 1 }, '1 Diamond clover'],
  ['eternal', 'Immortal', 'Hire your first Eternal', s => s.best >= 10, {}, 'Golden aura'],
  ['mega', 'Megacorp Boss', 'Hire The Megacorp', s => s.best >= 11, {}, 'Rainbow aura and the statue'],
  ['ipo1', 'Rookie Trader', 'Finish your first IPO', s => s.ipo >= 1, { tax: 3 }, '3 Tax Refunds'],
  ['ipo10', 'Market Pro', 'Finish 10 IPOs', s => s.ipo >= 10, { decor: 'bull' }, 'Bull Statue'],
  ['coll50', 'Collector', 'Find half of the index', s => idxFound() >= 19, { decor: 'aquarium' }, 'Aquarium'],
  ['coll', 'Complete', 'Find every worker in the index', s => idxFound() >= CORE.length, {}, 'Collector aura'],
  ['lucky', 'Lucky Duck', 'Find your first Diamond clover', s => s.stats.dfound >= 1, { co: 1 }, '1 Golden clover'],
  ['rainbow', 'Rainbow Kid', 'Get your first Rainbow worker', s => s.stats.rainbow >= 1, { rainbow: 1 }, '1 Rainbow Spray'],
  ['mil', 'Millionaire', 'Earn $1M in total', s => s.earned >= 1e6, { tax: 3 }, '3 Tax Refunds'],
  ['bil', 'Billionaire', 'Earn $1B in total', s => s.earned >= 1e9, { decor: 'cooler' }, 'Golden Water Cooler'],
  ['tril', 'Trillionaire', 'Earn $1T in total', s => s.earned >= 1e12, { cd: 1 }, '1 Diamond clover']];
// Robux products from the game plan: id, name, effect, price, kind (pass = gamepass, once = one-time, dp = developer product)
const SHOPP = [['mega', 'Mega-Deal ×10', 'Every deal brings 10 workers (replaces Multi-Deal)', 600, 'pass'], ['vip', 'VIP', 'Income ×1.5, VIP tag, VIP lounge on the plaza', 133, 'pass'], ['luck15', 'Luck ×1.5', 'Permanent ×1.5 luck (within the cap)', 133, 'pass'], ['cash2', '2× Cash', 'Permanent double income', 100, 'pass'], ['charm', '+1 Charm slot', 'A third slot for charms', 66, 'pass'], ['desks5', '+5 Desks', 'Every office starts with 10 desks instead of 5', 66, 'pass'], ['amerge', 'Auto Merge', 'Merges three of a kind for you (locked workers excluded)', 50, 'pass'], ['off2', 'Offline ×2', 'Offline income at 100% instead of 50%', 50, 'pass'], ['fast', 'Fast Deals', 'Wait between deals −30%', 33, 'pass'],
  ['starter', 'Starter Pack', 'Lucky Cat charm (+10% income), 3 Luck Potions, 5 Coffee and the Founder title. Once, no timer', 33, 'once'], ['potion15', 'Luck Potion', '×2 luck for 15 min', 16, 'dp'], ['sl2', 'Server Luck ×2', '×2 luck for everyone on the server for 15 min', 33, 'dp'], ['sl5', 'Server Luck ×5', '×5 luck for everyone on the server for 30 min', 133, 'dp'], ['cashS', 'Cash Pack S', '30 min of your income', 16, 'dp'], ['cashM', 'Cash Pack M', '2 h of your income', 50, 'dp'], ['cashL', 'Cash Pack L', '8 h of your income', 133, 'dp']];
// worker abilities (from Epic up, examples from the game plan)
const ABIL = { 13: ['Free deal', '5% chance that a deal makes the next one ready right away'], 25: ['Big splash', '+10% income for every Leisure worker at a desk'], 28: ['Compound interest', '+10% offline income'], 30: ['Golden touch', '+1% Gold chance on every deal'], 35: ['Invisible hand', 'Your desks ignore bad market news'] };
const SETS = ['Tech', 'Finance', 'Energy', 'Real estate', 'Leisure'];
const TDONE = 11; // tutorial finished
// sample players for the prototype: name, IPOs, deals, rarest tier, earned, playtime (s)
const BOTS = [['CoinKid_09', 2, 48210, 7, 3.1e8, 52e3], ['ToTheMoon', 6, 120400, 8, 2.2e9, 98e3], ['hamsterfan77', 0, 9050, 6, 4.1e6, 8e3], ['BrooklynBoss', 3, 33300, 7, 9.9e7, 31e3], ['xXInvestorXx', 4, 75800, 7, 6.4e8, 64e3], ['Lil_Broker', 1, 2100, 5, 3.2e5, 2e3], ['WallStWendy', 10, 210000, 9, 1.4e10, 160e3]];
const SIGNS = ['Brooklyn · Garage', 'Brooklyn · Pizzeria Office', 'Brooklyn · Loft', 'Midtown · Office Floor', 'Midtown · Green Tower', 'Midtown · Art Deco', 'Midtown · Glass Tower', 'Midtown · Neon Tower', 'Midtown · Twist Tower', 'Midtown · Black Tower', 'Wall Street · HQ'];
const BNAMES = ['GARAGE INC.', 'OFFICE', 'THE LOFT', 'OFFICES', 'GREEN CO.', 'DECO HOUSE', 'GLASS TOWER', 'NEON TOWER', 'TWIST TOWER', 'BLACK TOWER', 'HQ'];
const district = ipo => ipo >= 10 ? 2 : ipo >= 3 ? 1 : 0; // 0 Brooklyn, 1 Midtown, 2 Wall Street

/* ================= STATE ================= */
const KEY = 'investor-rng-v2';
const fresh = () => ({
  v: 2, tv: 2, mapv: 2, visited: false, cash: 0, earned: 0, deals: 0, play: 0, best: 0, ipo: 0, shares: 0,
  up: { auto: 0, luck: 0, speed: 0, desks: 0, multi: 0, pity: 0, item: 0, off: 0 },
  sup: { inc: 0, clover: 0, mut: 0, start: 0 },
  inv: {}, locks: {}, desks: [], idx: {}, feed: [],
  items: { lucky: 0, coffee: 0, tax: 0, energy: 0, potion: 0, insider: 0, umbrella: 0, paint: 0, dust: 0, star: 0, rainbow: 0 },
  cl: { g: 0, o: 0, d: 0 }, armed: null, luckyArmed: false, pity: 50, pityL: 500,
  charms: { owned: {}, eq: [] }, decor: {}, ach: {}, title: '', aura: '', xtitles: [],
  stats: { dfound: 0, rainbow: 0, merges: 0 },
  boost: { coffee: 0, energy: 0, potion: 0, umbrella: 0, star: 0, crash: 0, rush: 0, sl2: 0, sl5: 0, ny: 0 },
  gp: {}, starter: false, newsHist: [],
  tut: 0, tutEpic: false, autoOn: true, autoSell: {},
  daily: { day: 0, last: '' }, q: { date: '', list: [], prog: {}, got: [], bonus: false, earn0: 0 },
  set: { mus: .4, sfx: .8, anim: 6, skip: false, autoPlace: true, zones: false, time: 'auto', preview: 0, gfx: 'high' },
  last: Date.now(), tod: .32, pos: null
});
let st = fresh();
function load(data) {
  let d = data && data.v === 2 ? data : null;
  if (!d) { try { d = JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) { d = null } }
  if (d && typeof d === 'object' && d.v === 2) {
    const f = fresh(); st = Object.assign(f, d);
    ['up', 'sup', 'items', 'cl', 'boost', 'daily', 'q', 'set', 'stats', 'charms', 'gp'].forEach(k => st[k] = Object.assign(f[k], d[k] || {}));
    if (d.mapv !== 2) { st.mapv = 2; st.pos = null } // the map changed: start at your office
    if (!d.tv) { st.tv = 2; st.tut = d.tut >= 6 ? TDONE : Math.min(d.tut || 0, 2) } // saves from the first prototype
    if (typeof d.set?.sound === 'boolean' && !d.set.sound) { st.set.mus = 0; st.set.sfx = 0 }
  }
}
function save() { st.last = Date.now(); if (player) st.pos = [P.x, P.y, P.z]; try { localStorage.setItem(KEY, JSON.stringify(st)) } catch (e) { } }

/* ================= FORMULAS ================= */
const keyOf = (id, m, s) => id + '|' + m + '|' + (s || 0);
const parseK = k => { const [a, b, c] = k.split('|'); return { u: UNITS[+a], m: +b, s: +(c || 0) } };
// money upgrade prices grow with each level and ×15 with every IPO (like the IPO goal), so every new office is a real new run
const IPO_PRICE = 15;
// desks get cheaper per level after level k (f2), so the upper floors of the big towers can still be filled
const cost = u => { const l = st.up[u.id], g = u.k ? Math.pow(u.f, Math.min(l, u.k)) * Math.pow(u.f2, Math.max(0, l - u.k)) : Math.pow(u.f, l); return Math.ceil(u.b * g * Math.pow(IPO_PRICE, st.ipo)) };
const scost = u => Math.ceil(u.b * Math.pow(u.f, st.sup[u.id]));
const caseIdx = () => { let c = 0; CASES.forEach((x, i) => { if (st.ipo >= x.at) c = i }); return c };
// desks: 12 in the lobby, 8 on every upper floor. More floors come with every IPO, so the building limits your desks
const LOBBY_DESKS = 12, PER_FLOOR = 8;
const deskBase = () => 5 + (st.gp.desks5 ? 5 : 0);
const deskCap = (ipo = st.ipo) => LOBBY_DESKS + PER_FLOOR * floorsFor(ipo);
const deskN = () => Math.min(deskCap(), deskBase() + st.up.desks);
// balance from the economy simulation: first IPO after ~15-25 min, the second after ~1 h, then hours
const IPO_BASE = 1e8, IPO_STEP = 15;
const ipoReq = () => IPO_BASE * Math.pow(IPO_STEP, st.ipo);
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
function luckRaw() { const c = CASES[caseIdx()]; return c.b * (1 + .05 * st.up.luck) * (1 + charm('luck')) * (1 + .05 * idxTiers()) * (st.boost.potion > 0 ? 2 : 1) * (st.gp.luck15 ? 1.5 : 1) }
function luckCap() { return CASES[caseIdx()].cap }
function luckNow() { return Math.min(luckRaw(), luckCap()) }
const serverLuck = () => Math.max(st.boost.star > 0 ? 2 : 1, st.boost.sl2 > 0 ? 2 : 1, st.boost.sl5 > 0 ? 5 : 1);
function evMult() { let m = 1; if (news && news.k === 'luck') m *= news.m; m *= serverLuck(); if (rushOn()) m *= 10; if (st.boost.ny > 0) m *= 5; return m }
function secMult(sec) { if (!news || news.k === 'luck' || news.k === 'gold') return 1; if (news.m < 1 && (st.boost.umbrella > 0 || onDeskId(35))) return 1; if (news.k === '*' || sec === 'All' || news.k === sec) return news.m; return 1 }
function eff(k, withNews) { const { u, m, s } = parseK(k); return u.inc * MUT[m].m * Math.pow(4, s) * (withNews ? secMult(u.sec) : 1) }
function mult() { return (1 + .1 * st.sup.inc) * (1 + charm('inc')) * (1 + decorInc()) * (st.gp.vip ? 1.5 : 1) * (st.gp.cash2 ? 2 : 1) }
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
  if (!isNew && st.autoSell[u.t] && m === 0) { const g = u.inc * 60 * mult(); st.cash += g; return { isNew, sold: true } }
  let k = keyOf(u.id, m, 0); st.inv[k] = (st.inv[k] || 0) + 1;
  const tot = totalUnits(); if (tot >= 400 && !inv80) { inv80 = true; toast('Inventory 80% full: merge or sell workers, or turn on auto-sell in Settings', 'gold') } if (tot > 500) sellWeakest();
  if (st.set.autoPlace) placeNew(k); else if (st.desks.length < deskN()) st.desks.push(k);
  if (st.gp.amerge) k = autoMerge(k) || k;
  return { isNew, k };
}
function autoMerge(k) { let cur = k, out = null; while (cur && (st.inv[cur] || 0) >= 3 && !st.locks[cur] && parseK(cur).s < 3) { out = merge(cur, true); cur = out } return out }
function sellWeakest() { let w = null; Object.keys(st.inv).forEach(k => { const { u } = parseK(k); if (st.locks[k] || u.t > 1) return; if (onDesk(k) >= st.inv[k]) return; if (!w || eff(k) < eff(w)) w = k }); if (w) { removeUnit(w, 1); toast('Inventory full: sold one ' + parseK(w).u.name) } }
function removeUnit(k, n) { st.inv[k] -= n; if (st.inv[k] <= 0) { delete st.inv[k]; delete st.locks[k] } while (onDesk(k) > (st.inv[k] || 0)) { const i = st.desks.lastIndexOf(k); st.desks.splice(i, 1) } }
function placeNew(k) { const n = deskN(); if (st.desks.length < n) { st.desks.push(k); return } let wi = -1, wv = Infinity; st.desks.forEach((d, i) => { const v = eff(d, false); if (v < wv) { wv = v; wi = i } }); if (eff(k, false) > wv && onDesk(k) < st.inv[k]) st.desks[wi] = k }
function bestPlace(withNews) { const all = []; Object.keys(st.inv).forEach(k => { for (let i = 0; i < st.inv[k]; i++) all.push(k) }); all.sort((a, b) => eff(b, withNews) - eff(a, withNews)); st.desks = all.slice(0, deskN()); syncDesks() }
function merge(k, quiet) {
  const { u, m, s } = parseK(k); if (s >= 3 || (st.inv[k] || 0) < 3 || st.locks[k]) return null;
  removeUnit(k, 3); const nk = keyOf(u.id, m, s + 1); st.inv[nk] = (st.inv[nk] || 0) + 1; placeNew(nk);
  st.stats.merges++; qProg('merge', 1); SFX.fan(); mergeFx(u, m, s + 1); if (!quiet) toast('Merged into ' + u.name + ' ' + '★'.repeat(s + 1), 'gold'); syncDesks(); checkAch(); return nk
}
function sell(k) { if (st.locks[k] || !st.inv[k]) return; const g = eff(k) * 60 * mult(); removeUnit(k, 1); st.cash += g; SFX.coin(); toast('Sold for $' + fmt(g)); syncDesks() }
function mutate(k, item, to) { const { u, m, s } = parseK(k); if (m >= to || !st.items[item] || !st.inv[k]) return; st.items[item]--; const wasDesk = onDesk(k) >= st.inv[k]; removeUnit(k, 1); const nk = keyOf(u.id, to, s); st.inv[nk] = (st.inv[nk] || 0) + 1; if (to === 3) st.stats.rainbow++; placeNew(nk); if (wasDesk) bestPlace(false); SFX.fan(); syncDesks(); mutateFx(nk, to); checkAch() }

/* ================= DEALS ================= */
let cool = 0, busy = false, cine = null, ipoDoneHtml = '';
function doDeal(manual) {
  if (cool > 0 || cine) return false;
  const n = st.gp.mega ? 10 : 1 + st.up.multi, a = CLV.find(c => c[0] === st.armed), cap = luckCap(), base = luckNow(), ev = evMult(), res = [];
  for (let i = 0; i < n; i++) {
    let L = base; if (i === 0) { if (st.luckyArmed) L = Math.min(L * 10, cap); if (a) L *= a[3] } L *= ev;
    let t = rollTier(L); if (i === 0 && st.set.preview) t = st.set.preview; res.push(t)
  }
  st.pity -= n; st.pityL -= n; const mx = Math.max(...res);
  if (!st.tutEpic && st.deals < 15 && st.deals + n >= 15) { if (mx < 4) res[n - 1] = 4; st.tutEpic = true }
  else if (st.pityL <= 0 && mx < 5) res[n - 1] = 5; else if (st.pity <= 0 && mx < 4) res[n - 1] = 4;
  const mx2 = Math.max(...res); if (mx2 >= 4) st.pity = 50 - 3 * st.up.pity; if (mx2 >= 5) st.pityL = 500;
  const usedClover = !!a; if (a) { st.cl[a[0]]--; st.armed = null; qProg('clover', 1) }
  if (st.luckyArmed) { st.luckyArmed = false; st.items.lucky-- }
  const gm = (news && news.k === 'gold' ? news.m : 1) * (1 + .05 * st.sup.mut), mb = 1 + .05 * st.sup.mut, midas = onDeskId(30) ? .01 : 0; let best = null; const all = [];
  res.forEach(t => {
    const u = pick(pool(t)); let m = 0; const r = Math.random();
    if (r < MUT[3].p * mb) m = 3; else if (r < (MUT[2].p + MUT[3].p) * mb) m = 2; else if (r < MUT[1].p * gm + midas + (MUT[2].p + MUT[3].p) * mb) m = 1;
    const out = addUnit(u, m); if (t >= 4) qProg('epic', 1); if (t >= 5) qProg('legend', 1);
    st.feed.unshift([t, u.name]); const e = { u, m, isNew: out.isNew, k: out.k }; all.push(e); if (!best || t > best.u.t || (t === best.u.t && m > best.m)) best = e
  });
  st.feed.length = Math.min(st.feed.length, 3);
  let item = null; if (Math.random() < .05 + .01 * st.up.item) { let tot = 0; DROPS.forEach(d => tot += d[1]); let r = Math.random() * tot; item = 'lucky'; for (const d of DROPS) { r -= d[1]; if (r <= 0) { item = d[0]; break } } st.items[item]++ }
  st.deals += n; qProg('deals', n); cool = coolNow();
  if (onDeskId(13) && Math.random() < .05) { cool = 0; deskPop(deskIndexOfId(13), '#E8732C', 'Free deal!') }
  syncDesks();
  const show = (manual || best.u.t >= st.set.anim) && !st.set.skip && !curFloor; // the briefcase is in the lobby: upstairs you get the card
  if (show) { SFX.deal(); queueReveal({ best, all, item, deskI: holdDesk(best.k) }) } else { if (manual || best.u.t >= st.set.anim) { showCard(best.u, best.m, best.isNew); SFX.pling(best.u.t); if (curFloor && best.u.t >= 7 && !st.set.skip) showBan(best.u) } if (item) itemGot(item, manual) }
  if (best.u.t >= 6 && player) pAv.mood = 'wow', pAv.moodT = 1.6;
  if (st.tut === 0) tutGo(1); if (st.tut === 5 && st.best >= 4) tutGo(6); if (st.tut === 7 && usedClover) tutGo(8);
  checkAch(); drawAll(); return true;
}

/* ================= UPGRADES, ITEMS, IPO ================= */
function buyUp(id) {
  const u = UPG.find(x => x.id === id); if (st.up[id] >= u.max) return; const c = cost(u); if (st.cash < c) { SFX.no(); toast('Not enough money'); return }
  st.cash -= c; st.up[id]++; qProg('ups', 1); const lv = st.up[id];
  if ([10, 25, 50].includes(lv)) { SFX.fan(); confetti(); toast(u.n + ' level ' + lv + '!', 'gold') } else SFX.lvl();
  if (id === 'desks') { bestPlace(false); buildDesks() } if (id === 'auto') { st.autoOn = true; if (st.tut === 6) tutGo(7) } if (id === 'luck' && st.tut === 3) tutGo(4);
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
  const R = [['lucky', 10, 'cl', 'g'], ['cl:g', 10, 'cl', 'o'], ['cl:o', 10, 'cl', 'd'], ['paint', 3, 'it', 'dust'], ['dust', 5, 'it', 'rainbow']][i];
  const have = R[0].startsWith('cl:') ? st.cl[R[0][3]] : st.items[R[0]]; if (have < R[1]) return;
  if (R[0].startsWith('cl:')) st.cl[R[0][3]] -= R[1]; else st.items[R[0]] -= R[1];
  if (R[2] === 'cl') st.cl[R[3]]++; else st.items[R[3]]++; SFX.clover(); drawAll(); render('items')
}
function equipCharm(c) { const e = st.charms.eq, i = e.indexOf(c); if (i >= 0) e.splice(i, 1); else { if (e.length >= charmSlots()) e.shift(); e.push(c) } SFX.click(); drawAll(); render('items') }
function lostItems() { return Object.keys(ITEMS).filter(k => st.items[k] > 0).map(k => st.items[k] + ' ' + ITEMS[k][0]) }
function doIPO() {
  if (st.cash < ipoReq() || cine) return;
  const from = district(st.ipo), oldFloors = floorsFor(st.ipo), before = { cs: CASES[caseIdx()], sign: SIGNS[Math.min(st.ipo, 10)], fl: oldFloors, cap: deskCap(), units: totalUnits() }; st.ipo++; st.shares += st.ipo;
  st.cash = st.sup.start ? 5000 * Math.pow(4, st.sup.start - 1) : 0;
  Object.keys(st.up).forEach(k => st.up[k] = 0); Object.keys(st.items).forEach(k => st.items[k] = 0); st.luckyArmed = false;
  st.boost = { coffee: 0, energy: 0, potion: 0, umbrella: 0, star: 0, crash: 0, rush: 0, sl2: 0, sl5: 0, ny: 0 };
  if (st.charms.eq.length > charmSlots()) st.charms.eq.length = charmSlots();
  bestPlace(false); closePanel(); checkAch(); drawAll(); save();
  const cs = CASES[caseIdx()], nl = SIGNS[Math.min(st.ipo, 10)], fl = floorsFor(st.ipo);
  ipoDoneHtml = `<p class="big">IPO ${st.ipo} done!</p>
  <div class="row"><div class="grow"><h3>Office</h3><small>${before.sign} → <b>${nl}</b> · ${before.fl} → ${fl} floor${fl === 1 ? '' : 's'}, new interior</small></div></div>
  ${deskCap() > before.cap ? `<div class="row"><div class="grow"><h3>Room for ${deskCap()} desks</h3><small>Was ${before.cap}. The new floors have ${PER_FLOOR} desks each: buy Desks in Upgrades, then take the elevator in your lobby.</small></div></div>` : ''}
  <div class="row"><div class="grow"><h3>Briefcase</h3><small>${before.cs.n === cs.n ? cs.n + ' (next one at a later IPO)' : before.cs.n + ' → <b>' + cs.n + '</b> · luck ×' + before.cs.b + ' → ×' + cs.b + ', max ×' + before.cs.cap + ' → ×' + cs.cap}</small></div></div>
  <div class="row"><div class="grow"><h3>+${st.ipo} share${st.ipo > 1 ? 's' : ''}</h3><small>Spend them in Upgrades → Shares: more income, clovers, mutations, start money</small></div><button class="btn gold" data-act="goshares">Spend</button></div>
  <div class="row"><div class="grow"><h3>Your team stays</h3><small>All ${before.units} workers kept. Your best 5 sit at the desks.</small></div></div>
  <div class="row"><div class="grow"><h3>Prices ×${IPO_PRICE}</h3><small>Money upgrades start again, ${IPO_PRICE}× pricier. Next IPO at $${fmt(ipoReq())}.</small></div></div>
  <button class="btn lime" data-act="close">Let's go!</button>`;
  ipoCinematic({ n: st.ipo, moved: district(st.ipo) !== from, grow: fl !== oldFloors });
}

/* ================= EVENTS ================= */
function pickNews() { const negOK = !st.newsHist.slice(-3).some(Boolean); const L = NEWS.filter(x => negOK || x[2] >= 1); let tot = 0; L.forEach(x => tot += x[4]); let r = Math.random() * tot; for (const x of L) { r -= x[4]; if (r <= 0) return x } return L[0] }
function startNews(nw) { news = { t: nw[0], k: nw[1], m: nw[2], left: nw[3], neg: nw[2] < 1 }; st.newsHist.push(nw[2] < 1); st.newsHist = st.newsHist.slice(-3); SFX.news(); drawNews(); updTicker(); hugoSays(nw[0]) }
function newsTick(dt) {
  if (news) { news.left -= dt; if (news.left <= 0) { const pr = news.practice; news = null; newsT = pr ? 120 : rnd(240, 480); drawNews(); updTicker(); if (pr && st.tut === 8) tutGo(9) } return }
  if (st.tut < TDONE) return; // the first real news comes 2 minutes after the tutorial
  newsT -= dt; if (newsT <= 0) { const nw = nextNews || pickNews(); nextNews = null; startNews(nw) }
}
function practiceNews() { news = { t: 'Tech boom, just for you! Tech workers earn ×2 for 60 s', k: 'Tech', m: 2, left: 60, practice: true }; SFX.news(); drawNews(); updTicker(); hugoSays() }
function restock() {
  market = []; let tot = 0; MARKET.forEach(p => tot += p[1]); for (let i = 0; i < 6; i++) { let r = Math.random() * tot, p = MARKET[0]; for (const x of MARKET) { r -= x[1]; if (r <= 0) { p = x; break } } market.push({ id: p[0], sec: p[2], sold: false }) } marketT = 300
}
const MARKET = [['coffee', 20, 120], ['potion', 18, 600], ['energy', 15, 300], ['tax', 15, 500], ['umbrella', 10, 600], ['paint', 8, 1800], ['dust', 5, 7200], ['c:cat', 3, 3600], ['c:watch', 2, 3600], ['d:aquarium', 1.5, 3600], ['c:coin', 1, 14400], ['d:cooler', 1, 7200], ['d:bull', .4, 28800], ['cg', .1, 3600]];
function marketName(id) { if (id === 'cg') return ['Green clover', '×100 luck for one deal']; if (id.startsWith('c:')) { const c = CHARMS[id.slice(2)]; return [c[0] + ' (charm)', c[1]] } if (id.startsWith('d:')) { const d = DECOR[id.slice(2)]; return [d[0] + ' (decor)', d[1]] } return ITEMS[id] }
function cloverTick() {
  const n = Math.min(st.desks.length, deskN()), cm = 1 + .05 * st.sup.clover;
  for (let i = 0; i < n; i++) {
    const { u } = parseK(st.desks[i]); const ch = CLCH[u.t];
    for (let j = 2; j >= 0; j--) if (Math.random() < ch[j] * cm) {
      const c = CLV[j]; st.cl[c[0]]++; if (j === 2) st.stats.dfound++; SFX.clover(j); deskPop(i, c[2], '+1 ' + c[1], j);
      if (j === 0) toast(u.name + ' found a green clover!', 'lime'); if (j === 1) { st.feed.unshift([c[2], 'Golden clover']); st.feed.length = Math.min(st.feed.length, 3); drawFeed(); toast(u.name + ' found a golden clover!', 'gold') } if (j === 2) showBanText('Server: You found a Diamond clover!');
      break
    }
  }
  drawClovers(); checkAch()
}
function crashTick(dt) {
  if (st.tut < TDONE) return;
  if (crash) { crash.left -= dt; crash.got += income() * dt; if (crash.got >= crash.goal) { crash = null; grant({ potion: 1, cg: 1 }); SFX.fan(); showBanText('Crash stopped! +1 Luck Potion, +1 Green clover'); }
    else if (crash.left <= 0) { crash = null; st.boost.crash = 300; SFX.no(); showBanText('The market crashed: income ×0.75 for 5 min') } drawEvent(); return }
  crashT -= dt; if (crashT <= 0 && baseIncome() > 0) { crashT = rnd(2700, 4500); crash = { left: 600, got: 0, goal: baseIncome() * 600 * 1.2 }; SFX.news(); hugoSays('Big crash coming! Earn the goal in 10 minutes to stop it.'); drawEvent() }
}
function taxTick(dt) {
  if (st.tut < TDONE) return;
  if (tax) { tax.left -= dt; if (tax.left <= 0) { tax = null; hideInspector() } drawEvent(); return }
  taxT -= dt; if (taxT <= 0) { taxT = rnd(300, 600); tax = { left: 10 }; showInspector(); SFX.news(); drawEvent() }
}
function shooTax() { if (!tax) return; tax = null; hideInspector(); st.items.tax++; SFX.coin(); toast('The tax inspector left. +1 Tax Refund', 'lime'); drawEvent(); drawAll() }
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
function qProg(kind, n) { const q = st.q; q.list.forEach(i => { if (QPOOL[i][0] === kind) q.prog[kind] = (q.prog[kind] || 0) + n }) }
function qVal(i) { const q = QPOOL[i]; if (q[0] === 'earn') return st.q.prog.earn || 0; return Math.min(q[2], st.q.prog[q[0]] || 0) }

/* ================= RENDERER, SCENE, LIGHT ================= */
let R, S, cam, composer, bloom, grade, hemi, sun, fill, skyMat, envTex = null, ok3d = false, lowGfx = false, gfxLevel = 'high';
const COL = [];            // colliders: {x0,x1,z0,z1,y0,top,cam}
const emis = [], lampMats = [], neonMats = [];
function initRenderer() {
  R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  S = new T.Scene(); S.fog = new T.Fog(0xBFE2F5, 70, 330);
  const pm = new T.PMREMGenerator(R); envTex = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  cam = new T.PerspectiveCamera(55, 1, .1, 1200);
  // key light (sun), sky/ground fill, and a cool back light so shadow sides keep their shape
  hemi = new T.HemisphereLight(0xCFE7FF, 0x8A7356, 1.05); S.add(hemi);
  sun = new T.DirectionalLight(0xFFE2B8, 3.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 240 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035;
  S.add(sun); S.add(sun.target);
  fill = new T.DirectionalLight(0x9CC4FF, .45); S.add(fill); S.add(fill.target);
  // sky dome: gradient, warm haze at the horizon, sun disc
  skyMat = new T.ShaderMaterial({
    uniforms: { top: { value: new T.Color('#2E8FE6') }, mid: { value: new T.Color('#9FD8F7') }, bot: { value: new T.Color('#E9F6FF') }, haze: { value: new T.Color('#FFE6CC') }, sunDir: { value: new T.Vector3(-.5, .6, -.5).normalize() }, sunCol: { value: new T.Color('#FFF1D6') }, glow: { value: 1 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,bot,haze,sunCol,sunDir;uniform float glow;varying vec3 vP;void main(){vec3 p=normalize(vP);float h=p.y;vec3 c=h>0.?mix(mid,top,pow(smoothstep(0.,.62,h),.8)):mix(mid,bot,smoothstep(0.,-.2,h));c=mix(c,haze,pow(1.-abs(h),9.)*.55);float s=max(dot(p,sunDir),0.);c+=sunCol*(smoothstep(.9986,.9994,s)*1.6+pow(s,90.)*.5+pow(s,7.)*.16)*glow;gl_FragColor=vec4(c,1.);}',
    side: T.BackSide, depthWrite: false, fog: false
  });
  const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), skyMat); sky.renderOrder = -1; S.add(sky);
  setupPost();
}
// final colour grade in display space: saturation, contrast, tint, vignette (like Roblox ColorCorrection)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.16 }, con: { value: 1.07 }, vig: { value: .28 }, tint: { value: new T.Vector3(1.02, 1, .97) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float sat,con,vig;uniform vec3 tint;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;c*=tint;vec2 d=vUv-.5;c*=1.-vig*dot(d,d)*2.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}'
};
// quality: high = bloom + grade + soft shadows, mid = grade only, low = plain render
function setupPost() {
  gfxLevel = st.set.gfx === 'low' ? 'low' : st.set.gfx === 'mid' ? 'mid' : 'high'; lowGfx = gfxLevel === 'low';
  if (composer) { composer.dispose(); composer = null } bloom = null; grade = null;
  const dpr = window.devicePixelRatio || 1, sm = gfxLevel === 'high' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null } }
  R.shadowMap.type = gfxLevel === 'low' ? T.PCFShadowMap : T.PCFSoftShadowMap;
  if (lowGfx) { R.setPixelRatio(1); fit(); return }
  R.setPixelRatio(Math.min(dpr, gfxLevel === 'high' ? (TOUCH ? 1.75 : 2) : (TOUCH ? 1.25 : 1.5)));
  const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: gfxLevel === 'high' ? (TOUCH ? 2 : 4) : 2 });
  composer = new EffectComposer(R, rt); composer.addPass(new RenderPass(S, cam));
  if (gfxLevel === 'high') { bloom = new UnrealBloomPass(new T.Vector2(256, 256), .3, .5, .9); composer.addPass(bloom) }
  composer.addPass(new OutputPass()); grade = new ShaderPass(GradeShader); composer.addPass(grade);
  fit();
}

/* ================= MATERIALS AND GEOMETRY ================= */
const MC = {};
const envMats = [];
function mat(c, o) { const k = c + (o ? JSON.stringify(o) : ''); if (MC[k]) return MC[k]; const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o || {})); if (m.metalness > .3 || m.roughness < .2) { m.envMap = envTex; m.envMapIntensity = .9; envMats.push(m) } return MC[k] = m }
const GC = {};
function rbox(w, h, d, r) { r = r === undefined ? Math.min(.22, Math.min(w, h, d) * .12) : r; const k = [w, h, d, r].map(v => v.toFixed(3)).join(); return GC[k] || (GC[k] = new RoundedBoxGeometry(w, h, d, 2, r)) }
const geoCyl = (a, b, h, s) => { const k = 'c' + [a, b, h, s].join(); return GC[k] || (GC[k] = new T.CylinderGeometry(a, b, h, s || 14)) };
function mesh(g, m, x, y, z, p, o) { const ms = new T.Mesh(g, m); ms.position.set(x, y, z); ms.castShadow = !(o && o.noCast); ms.receiveShadow = true; (p || S).add(ms); return ms }
// box resting on y (bottom at y); rounded unless o.sharp
function part(w, h, d, m, x, y, z, p, o) { o = o || {}; const g = o.sharp ? new T.BoxGeometry(w, h, d) : rbox(w, h, d, o.r); return mesh(g, m, x, y + h / 2, z, p, o) }
function collide(x0, x1, z0, z1, y0, top, camB) { COL.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, top, cam: !!camB }) }

/* Static batch: merges many static parts per material into one mesh */
class Batch {
  constructor() { this.g = new Map() }
  add(geo, m, x, y, z, ry, sx, sy, sz) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(M);
    ['position', 'normal', 'uv'].forEach(a => { if (!g.attributes[a]) { const n = g.attributes.position.count; g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * (a === 'uv' ? 2 : 3)), a === 'uv' ? 2 : 3)) } });
    Object.keys(g.attributes).forEach(a => { if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a) });
    if (!this.g.has(m)) this.g.set(m, []); this.g.get(m).push(g)
  }
  box(w, h, d, m, x, y, z, o) { o = o || {}; this.add(o.sharp ? new T.BoxGeometry(w, h, d) : rbox(w, h, d, o.r), m, x, y + h / 2, z, o.ry); if (o.col) collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, o.col === 'cam') }
  done(p, cast = true) { this.g.forEach((list, m) => { const merged = mergeGeometries(list, false); list.forEach(g => g.dispose()); const ms = new T.Mesh(merged, m); ms.castShadow = cast; ms.receiveShadow = true; (p || S).add(ms) }); this.g.clear() }
}

/* ================= CANVAS TEXTURES ================= */
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep[0], rep[1]); return t }
const shade = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v * (1 + a)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')' };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
const TX = {};
function makeTextures() {
  TX.brick = ctex(256, 256, (g, w, h) => { g.fillStyle = '#7E3A2A'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { g.fillStyle = shade('#B95A40', (Math.random() - .5) * .22); g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1.5, r * 16 + 1.5, 29, 13) } });
  TX.marble = ctex(256, 256, (g, w, h) => { g.fillStyle = '#ECE8E1'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,150,140,.35)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h * .3, Math.random() * w, h * .7, Math.random() * w, h); g.stroke() } g.strokeStyle = 'rgba(120,110,100,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h) });
  // plaza pavers: warm stone, 4x4 per tile, slight tint per stone, darker joints
  TX.tiles = ctex(256, 256, (g, w, h) => { g.fillStyle = '#A8977B'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const big = (r + c) % 2; g.fillStyle = shade(big ? '#E4D7BF' : '#D3C2A4', (Math.random() - .5) * .07); g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(c * 64 + 2, r * 64 + 2, 60, 4) } });
  TX.stud = ctex(64, 64, (g, w, h) => { g.fillStyle = '#C7D2DE'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.arc(34, 35, 16, 0, 7); g.fill(); g.fillStyle = '#DDE6EF'; g.beginPath(); g.arc(32, 32, 16, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(28, 27, 6, 0, 7); g.fill() });
  TX.asph = ctex(256, 256, (g, w, h) => { g.fillStyle = '#3A4049'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = Math.random(); g.fillStyle = v > .5 ? 'rgba(255,255,255,' + Math.random() * .07 + ')' : 'rgba(0,0,0,' + Math.random() * .12 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2) } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += rnd(-18, 18); y += rnd(-18, 18); g.lineTo(x, y) } g.stroke() } });
  TX.walk = ctex(128, 128, (g, w, h) => { g.fillStyle = '#9C968C'; g.fillRect(0, 0, w, h); [[0, 0], [64, 0], [0, 64], [64, 64]].forEach(([x, y]) => { g.fillStyle = shade('#D2CCC2', (Math.random() - .5) * .06); g.fillRect(x + 1.5, y + 1.5, 61, 61) }) });
  TX.blob = ctex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h) });
  TX.bubble = ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 20, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.04)'); gr.addColorStop(.8, 'rgba(200,240,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(44, 40, 14, 8, -.6, 0, 7); g.fill() });
  TX.coin = ctex(64, 64, (g) => { g.fillStyle = '#FFC928'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#6B3E00'; g.font = '900 34px Nunito, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 32, 35) });
  // night light textures: soft round glow, the light spilling out of a door, a headlight cone
  TX.glow = ctex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128) });
  TX.spill = ctex(128, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const gx = g.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.2, 'rgba(0,0,0,0)'); gx.addColorStop(.8, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 128, 128) });
  TX.cone = ctex(64, 128, g => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(24, 128); g.lineTo(40, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.closePath(); g.fill() });
  TX.poster = ctex(512, 205, g => { const gr = g.createLinearGradient(0, 0, 0, 205); gr.addColorStop(0, '#0896D4'); gr.addColorStop(1, '#053056'); g.fillStyle = gr; g.fillRect(0, 0, 512, 205); g.strokeStyle = '#5BE38B'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); [[30, 170], [100, 140], [160, 155], [230, 100], [300, 120], [370, 60], [440, 75], [490, 25]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.fillStyle = '#fff'; g.font = '700 40px Fredoka, Arial'; g.fillText('INVESTOR RNG', 26, 52); g.font = '700 22px Nunito, Arial'; g.fillStyle = '#FFD24A'; g.fillText('TO THE MOON!', 28, 86) });
  // office floors and the view out of the Midtown and Wall Street windows
  TX.wood = ctex(256, 256, g => { for (let r = 0; r < 8; r++) { g.fillStyle = shade('#B07A4C', (Math.random() - .5) * .16); g.fillRect(0, r * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, r * 32, 256, 2); const off = Math.random() * 256; g.fillRect(off, r * 32, 2, 32); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(Math.random() * 256, r * 32 + 6 + Math.random() * 20, 40, 1.5) } });
  TX.carpet = ctex(128, 128, g => { g.fillStyle = '#C9CED6'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2) } g.strokeStyle = 'rgba(255,255,255,.08)'; g.strokeRect(1, 1, 126, 126) });
  TX.cityview = ctex(512, 132, g => { const gr = g.createLinearGradient(0, 0, 0, 132); gr.addColorStop(0, '#7CC7F2'); gr.addColorStop(1, '#DDF3FF'); g.fillStyle = gr; g.fillRect(0, 0, 512, 132); for (let i = 0; i < 26; i++) { const w = rnd(14, 34), h = rnd(30, 120), x = i * 20 + rnd(-6, 6); g.fillStyle = shade('#6F8FB0', rnd(-.2, .2)); g.fillRect(x, 132 - h, w, h); g.fillStyle = 'rgba(255,240,190,.7)'; for (let y = 132 - h + 6; y < 128; y += 9) for (let xx = x + 3; xx < x + w - 4; xx += 7) if (Math.random() > .55) g.fillRect(xx, y, 3, 4) } });
  TX.plus = ctex(64, 64, g => { g.strokeStyle = 'rgba(126,227,62,.9)'; g.lineWidth = 5; g.setLineDash([8, 6]); g.strokeRect(5, 5, 54, 54); g.setLineDash([]); g.fillStyle = 'rgba(126,227,62,.95)'; g.fillRect(28, 16, 8, 32); g.fillRect(16, 28, 32, 8) });
  // clover stickers for the briefcase lock
  TX.clov = CLV.map(c => ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = c[2]; [[22, 22], [42, 22], [22, 42], [42, 42]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill() }); g.strokeStyle = c[2]; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 32); g.lineTo(44, 56); g.stroke() }));
  TX.up = ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#2EBD4F'; g.beginPath(); g.moveTo(32, 10); g.lineTo(54, 38); g.lineTo(40, 38); g.lineTo(40, 54); g.lineTo(24, 54); g.lineTo(24, 38); g.lineTo(10, 38); g.closePath(); g.fill() });
  TX.down = ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#E8334F'; g.beginPath(); g.moveTo(32, 54); g.lineTo(54, 26); g.lineTo(40, 26); g.lineTo(40, 10); g.lineTo(24, 10); g.lineTo(24, 26); g.lineTo(10, 26); g.closePath(); g.fill() });
  TX.chart = ctex(256, 256, g => { g.fillStyle = 'rgba(4,18,31,.55)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 42.6); g.lineTo(256, i * 42.6); g.stroke(); g.beginPath(); g.moveTo(i * 42.6, 0); g.lineTo(i * 42.6, 256); g.stroke() } });
  TX.awning = ctex(256, 64, g => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#FFF3E0' : '#D9342B'; g.fillRect(i * 25.6, 0, 25.6, 64) } });
  TX.moon = ctex(256, 128, g => { g.fillStyle = '#E4E0D8'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,112,100,' + rnd(.15, .4) + ')'; g.beginPath(); g.arc(rnd(0, 256), rnd(0, 128), rnd(3, 14), 0, 7); g.fill() } });
  TX.graffiti = ctex(1024, 444, g => { g.clearRect(0, 0, 1024, 444); const cols = ['#FF4F8B', '#22D3FF', '#FFD24A', '#7EE33E', '#A24CFF', '#FF9F1A'];
    for (let i = 0; i < 14; i++) { g.fillStyle = pick(cols); g.globalAlpha = .55; g.beginPath(); g.ellipse(rnd(40, 984), rnd(60, 400), rnd(30, 90), rnd(20, 60), rnd(0, 3), 0, 7); g.fill() } g.globalAlpha = 1;
    [['IR', 200, 250, 210], ['BKLN', 560, 200, 150], ['TO THE MOON', 640, 380, 74], ['HUGO', 230, 400, 84]].forEach(([t, x, y, sz], i) => { g.font = '900 ' + sz + 'px Fredoka, Arial'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = sz * .16; g.strokeStyle = '#1B1B22'; g.strokeText(t, x, y); g.fillStyle = cols[i % cols.length]; g.fillText(t, x, y); g.lineWidth = sz * .04; g.strokeStyle = '#fff'; g.strokeText(t, x, y) }) });
  TX.puff = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64) });
}
const FAC = {};
function facade(key, base, cols, rows, glass, style) {
  if (FAC[key]) return FAC[key];
  const GL = { blue: ['#9EE3FF', '#2F86C8'], teal: ['#B8FFF0', '#2A9C88'], dark: ['#7FA8D8', '#1A2F52'], purple: ['#C8B8FF', '#3A2A88'], gold: ['#3A3A48', '#0E0E14'] }[style] || ['#9EE3FF', '#2F86C8'];
  const draw = lit => (g, w, h) => {
    g.fillStyle = lit ? '#000' : base; g.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows;
    if (!lit && style === 'deco') for (let c = 0; c <= cols; c++) { g.fillStyle = 'rgba(120,90,40,.35)'; g.fillRect(c * cw - 3, 0, 6, h) }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * (glass ? .06 : .2), y = r * rh + rh * (glass ? .08 : .18), ww = cw * (glass ? .88 : .6), hh = rh * (glass ? .84 : .58);
      const shape = () => { g.beginPath(); if (style === 'arch') { g.moveTo(x, y + hh); g.lineTo(x, y + ww / 2); g.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, y + hh); g.closePath() } else g.rect(x, y, ww, hh) };
      if (lit) { if (Math.random() < .6) { g.fillStyle = '#FFD98A'; shape(); g.fill() } }
      else { if (!glass) { g.fillStyle = style === 'arch' ? '#E8DCC8' : '#F4ECDD'; g.fillRect(x - 3, y - 3, ww + 6, hh + 6) } const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, glass ? GL[0] : '#5BA6E0'); gr.addColorStop(1, glass ? GL[1] : '#24619C'); g.fillStyle = gr; shape(); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, y + (style === 'arch' ? ww / 2 : 0), ww * .3, hh - (style === 'arch' ? ww / 2 : 0)); if (style === 'gold') { g.strokeStyle = '#FFC928'; g.lineWidth = 4; g.strokeRect(x, y, ww, hh) } }
    }
  };
  const m = new T.MeshStandardMaterial({ map: ctex(256, 256, draw(false)), emissiveMap: ctex(256, 256, draw(true)), emissive: 0xffffff, emissiveIntensity: 0, roughness: glass ? .2 : .6, metalness: glass ? .3 : 0 });
  emis.push(m); const roof = mat(0x5E6370); return FAC[key] = [m, m, roof, roof, m, m]
}
const NEON = [['BLIPCO', '#22D3FF'], ['NOODLR', '#FF4F8B'], ['QUBIX', '#7EE33E'], ['ORBIT SODA', '#FFB800'], ['ZIGGY JOE', '#A24CFF']];
function neonMat(text, col) { const t = ctex(512, 136, g => { g.fillStyle = '#0B1020'; rr(g, 0, 0, 512, 136, 22); g.fill(); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 18; rr(g, 12, 12, 488, 112, 16); g.stroke(); g.fillStyle = '#fff'; g.font = '900 70px Fredoka, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 24; g.fillText(text, 256, 72, 460); g.fillStyle = col; g.shadowBlur = 0; g.globalAlpha = .45; g.fillText(text, 256, 72, 460) }); const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .7, roughness: .4 }); neonMats.push(m); return m }
function signTex(text, bg, fg, w, h, font) { return ctex(w || 512, h || 128, (g, W, H) => { g.fillStyle = '#fff'; rr(g, 0, 0, W, H, 18); g.fill(); g.fillStyle = bg; rr(g, 8, 8, W - 16, H - 16, 12); g.fill(); g.fillStyle = fg; g.font = font || '900 64px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4, W - 40) }) }
function pillTex(text, col) { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d'); g.font = '900 50px Nunito, Arial, sans-serif'; const tw = Math.min(490, g.measureText(text).width + 64), x = (512 - tw) / 2; g.fillStyle = col; rr(g, x, 8, tw, 96, 48); g.fill(); g.fillStyle = '#fff'; rr(g, x + 6, 14, tw - 12, 84, 42); g.fill(); g.fillStyle = '#053056'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 58, tw - 44); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t }
function sprite(t, sx, sy, o) { const s = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: t, transparent: true, depthWrite: false }, o || {}))); s.scale.set(sx, sy, 1); return s }
function tagSprite(text, col, w) { const s = sprite(pillTex(text, col), w || 2.6, (w || 2.6) * .219); return s }

/* ================= AVATARS ================= */
const FACES = {};
function faceTex(kind) {
  if (FACES[kind]) return FACES[kind];
  const t = ctex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.lineCap = 'round';
    const eye = (x, y, closed, big) => { if (closed) { g.strokeStyle = '#1B1B22'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 10, y); g.quadraticCurveTo(x, y + 6, x + 10, y); g.stroke(); return } g.fillStyle = '#1B1B22'; g.beginPath(); g.ellipse(x, y, big ? 12 : 9, big ? 15 : 13, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3, y - 5, big ? 5 : 4, 0, 7); g.fill() };
    if (kind === 'robot' || kind === 'robotB') { g.fillStyle = '#22D3FF'; rr(g, 26, 44, 30, 16, 6); g.fill(); rr(g, 72, 44, 30, 16, 6); g.fill(); g.fillStyle = '#22D3FF'; g.fillRect(40, 86, 48, 6); return }
    if (kind === 'cool' || kind === 'coolB') { g.fillStyle = '#111'; rr(g, 18, 40, 40, 22, 8); g.fill(); rr(g, 70, 40, 40, 22, 8); g.fill(); g.fillRect(56, 46, 16, 5); g.strokeStyle = '#1B1B22'; g.lineWidth = 6; g.beginPath(); g.moveTo(46, 88); g.quadraticCurveTo(64, 98, 82, 86); g.stroke(); return }
    const closed = kind.endsWith('B'), wow = kind === 'wow', animal = kind.startsWith('animal');
    eye(42, 52, closed, wow); eye(86, 52, closed, wow);
    g.fillStyle = 'rgba(255,120,140,.45)'; g.beginPath(); g.ellipse(28, 76, 10, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(100, 76, 10, 6, 0, 0, 7); g.fill();
    if (animal) { g.fillStyle = '#E86B7E'; g.beginPath(); g.ellipse(64, 72, 7, 5, 0, 0, 7); g.fill() }
    g.strokeStyle = '#1B1B22'; g.lineWidth = 6;
    if (wow) { g.fillStyle = '#1B1B22'; g.beginPath(); g.ellipse(64, 92, 9, 11, 0, 0, 7); g.fill() }
    else { g.beginPath(); g.moveTo(46, 86); g.quadraticCurveTo(64, 102, 82, 86); g.stroke() }
  });
  return FACES[kind] = t;
}
const HEADC = { hamster: '#D08A4C', cat: '#F2A33A', fox: '#E8732C', penguin: '#20242C', bull: '#F5C542', bear: '#7A4E2D', whale: '#3E78C9', shark: '#8A97A8', parrot: '#39C24F', dragon: '#F5C542', robot: '#B8C4D2', golem: '#8C96A3', void: '#14121E', bunny: '#F2EEF2' };
const ANIMAL = new Set(['hamster', 'cat', 'fox', 'penguin', 'bull', 'bear', 'whale', 'shark', 'parrot', 'dragon', 'bunny']);
function decorate(head, look, hm, s, o) {
  const dk = mat(0x1B1B22), wh = mat(0xffffff), z = s / 2 + .01;
  const c = (a, b, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(geoCyl(a, b, h, seg || 14), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const cone = (r, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(new T.ConeGeometry(r, h, seg || 10), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const sph = (r, m, x, y, zz) => mesh(new T.SphereGeometry(r, 12, 10), m, x, y, zz, head);
  switch (look) {
    case 'glasses': part(.56, .1, .04, dk, 0, .4, z + .02, head, { r: .02 }); break;
    case 'headset': part(.86, .08, .14, dk, 0, s, 0, head); sph(.13, dk, -.42, .36, 0); part(.2, .05, .05, dk, -.3, .2, z, head, { r: .02 }); break;
    case 'hardhat': c(.44, .46, .22, mat(0xFFC21A), 0, s + .1, 0); c(.52, .52, .04, mat(0xFFC21A), 0, s, .04); break;
    case 'cap': c(.4, .42, .18, mat(o.capc || 0xE8432F), 0, s + .08, 0); part(.6, .05, .36, mat(o.capc || 0xE8432F), 0, s - .02, .45, head, { r: .02 }); break;
    case 'chef': c(.38, .34, .45, wh, 0, s + .22, 0); break;
    case 'captain': c(.44, .44, .16, wh, 0, s + .07, 0); part(.6, .05, .3, dk, 0, s - .02, .46, head, { r: .02 }); break;
    case 'tophat': c(.32, .32, .52, dk, 0, s + .26, 0); c(.52, .52, .04, dk, 0, s, 0); c(.33, .33, .1, mat(0xC0262E), 0, s + .06, 0); break;
    case 'crown': { const gm = mat(0xFFC928, { metalness: .9, roughness: .25 }); c(.4, .4, .2, gm, 0, s + .08, 0); [[-.3, 0], [.3, 0], [0, -.3], [0, .3]].forEach(([x, zz]) => cone(.08, .22, gm, x, s + .28, zz)); break }
    case 'wizard': cone(.42, .95, mat(0x6A3DD9), 0, s + .48, 0); c(.56, .56, .04, mat(0x6A3DD9), 0, s, 0); sph(.06, mat(0xFFE066, { emissive: 0xFFE066, emissiveIntensity: 1 }), 0, s + .98, 0); break;
    case 'winged': c(.42, .42, .2, mat(0xD7DEE8, { metalness: .8, roughness: .3 }), 0, s + .06, 0); part(.06, .3, .44, wh, -.45, s - .1, -.05, head); part(.06, .3, .44, wh, .45, s - .1, -.05, head); break;
    case 'shades': break;
    case 'flatcap': c(.42, .45, .13, mat(0x6B5B4B, { roughness: .9 }), 0, s + .05, -.02); part(.62, .05, .32, mat(0x5A4A3B, { roughness: .9 }), 0, s - .02, .4, head, { r: .02 }); break;
    case 'elf': cone(.36, .7, mat(0x2BA84A), 0, s + .35, -.05, -.35); sph(.08, wh, 0, s + .62, -.28); cone(.06, .2, hm, -.42, .42, 0, 0, 1.2); cone(.06, .2, hm, .42, .42, 0, 0, -1.2); break;
    case 'vampire': part(.8, .5, .08, mat(0x2A0A12), 0, .1, -.42, head); part(.08, .12, .04, wh, -.1, .2, z + .01, head, { r: .02 }); part(.08, .12, .04, wh, .1, .2, z + .01, head, { r: .02 }); break;
    case 'bunny': part(.14, .5, .08, hm, -.18, s, 0, head); part(.14, .5, .08, hm, .18, s, 0, head); break;
    case 'surfer': c(.42, .44, .12, mat(0xFFD24A), 0, s + .04, 0); break;
    case 'hamster': c(.13, .13, .06, mat(0xF2B48A), -.28, s + .02, 0, Math.PI / 2); c(.13, .13, .06, mat(0xF2B48A), .28, s + .02, 0, Math.PI / 2); break;
    case 'cat': cone(.14, .26, hm, -.22, s + .1, 0, 0, 0, 4); cone(.14, .26, hm, .22, s + .1, 0, 0, 0, 4); break;
    case 'fox': cone(.14, .28, hm, -.22, s + .11, 0, 0, 0, 4); cone(.14, .28, hm, .22, s + .11, 0, 0, 0, 4); part(.34, .18, .2, wh, 0, .04, z + .06, head); break;
    case 'penguin': part(.56, .44, .04, wh, 0, .08, z, head, { r: .02 }); cone(.08, .22, mat(0xFF9F1A), 0, .3, z + .11, Math.PI / 2); break;
    case 'bull': cone(.08, .38, wh, -.46, s - .1, 0, 0, 1.2); cone(.08, .38, wh, .46, s - .1, 0, 0, -1.2); part(.36, .2, .12, mat(0xE9A53A), 0, .06, z + .04, head); break;
    case 'bear': c(.13, .13, .06, hm, -.28, s + .04, 0, Math.PI / 2); c(.13, .13, .06, hm, .28, s + .04, 0, Math.PI / 2); part(.3, .18, .12, mat(0xC9986A), 0, .06, z + .04, head); break;
    case 'whale': part(.7, .2, .04, mat(0xDCE8F5), 0, .04, z, head, { r: .02 }); break;
    case 'shark': cone(.3, .4, hm, 0, s + .18, -.05, 0, 0, 3); part(.56, .1, .04, wh, 0, .1, z, head, { r: .02 }); break;
    case 'parrot': cone(.09, .26, mat(0xFFC21A), 0, .3, z + .12, Math.PI / 2); part(.12, .24, .3, mat(0xE8432F), 0, s, 0, head); break;
    case 'dragon': cone(.07, .4, mat(0xE8432F), -.22, s + .16, -.1, -.4); cone(.07, .4, mat(0xE8432F), .22, s + .16, -.1, -.4); part(.36, .2, .2, hm, 0, .04, z + .06, head); break;
    case 'robot': c(.03, .03, .36, mat(0x888888), 0, s + .18, 0); sph(.08, mat(0xFF3B6B, { emissive: 0xFF3B6B, emissiveIntensity: 1.5 }), 0, s + .4, 0); break;
    case 'astro': { const hl = mesh(new T.SphereGeometry(.62, 18, 14), new T.MeshStandardMaterial({ color: 0xCDEBFF, transparent: true, opacity: .3, roughness: .05, metalness: .2 }), 0, s / 2, 0, head, { noCast: true }); hl.renderOrder = 2; break }
    case 'void': { const r = mesh(new T.TorusGeometry(.62, .05, 8, 28), mat(0xA24CFF, { emissive: 0xA24CFF, emissiveIntensity: 2 }), 0, s / 2, 0, head); r.rotation.x = Math.PI / 2; break }
  }
}
function faceKind(look) { if (look === 'robot') return 'robot'; if (look === 'shades') return 'cool'; if (ANIMAL.has(look)) return 'animal'; return 'smile' }
function makeAvatar(o) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const sh = o.mat || mat(new T.Color(o.shirt).getHex()), pa = o.matP || mat(new T.Color(o.pants || '#2B3446').getHex());
  const hc = o.matH || mat(new T.Color(HEADC[o.look] || o.skin || '#F2C08B').getHex());
  const skin = o.mat || mat(new T.Color(o.skin || '#F2C08B').getHex());
  part(1.02, 1.02, .54, sh, 0, 1, 0, body, { r: .12 });
  if (o.tie) part(.16, .5, .04, mat(o.tie), 0, 1.42, .28, body, { r: .02 });
  const head = new T.Group(); head.position.set(0, 2.02, 0); body.add(head);
  const s = (o.look === 'whale' || o.look === 'golem') ? .9 : .74;
  part(s, s, s, hc, 0, 0, 0, head, { r: s * .2 });
  let face = null;
  if (o.look !== 'ghost') { const fk = faceKind(o.look); face = new T.Mesh(new T.PlaneGeometry(.62, .62), new T.MeshStandardMaterial({ map: faceTex(fk), transparent: true, alphaTest: .4, roughness: .6 })); face.position.set(0, s * .48, s / 2 + .012); head.add(face); face.userData.kind = fk }
  decorate(head, o.look, hc, s, o); if (o.hat) decorate(head, o.hat, hc, s, o);
  if (o.hood) part(.9, .5, .34, sh, 0, 1.78, -.3, body, { r: .15 });
  const limb = (x, y, m, hand, foot) => { const p = new T.Group(); p.position.set(x, y, 0); body.add(p); part(.46, .98, .46, m, 0, -1, 0, p, { r: .1 }); if (hand) part(.44, .2, .44, hand, 0, -1.02, 0, p, { r: .1 }); if (foot) part(.48, .18, .54, foot, 0, -1, .03, p, { r: .07 }); return p };
  const shoe = mat(0x23252C);
  g.traverse(o => { if (o.isMesh) o.castShadow = false }); body.children[0].castShadow = true;
  const av = { g, body, head, face, la: limb(-.76, 1.96, sh, skin), ra: limb(.76, 1.96, sh, skin), ll: limb(-.26, 1.02, pa, null, shoe), rl: limb(.26, 1.02, pa, null, shoe), blinkT: rnd(1, 4), mood: '', moodT: 0, squash: 0, ph: Math.random() * 6, wave: 0 };
  return av;
}
function setFace(av, kind) { if (!av.face) return; const base = av.face.userData.kind; let k = base; if (kind === 'blink') k = base + 'B'; if (kind === 'wow' && base !== 'robot' && base !== 'cool') k = 'wow'; const t = faceTex(k); if (av.face.material.map !== t) { av.face.material.map = t; av.face.material.needsUpdate = true } }
function animAvatar(av, dt, mode, speed, vy) {
  av.ph += dt * (mode === 'walk' ? Math.max(4, speed * .95) : 2);
  av.blinkT -= dt; if (av.moodT > 0) av.moodT -= dt;
  if (av.blinkT < 0) { setFace(av, 'blink'); if (av.blinkT < -.12) { av.blinkT = rnd(2.5, 5); setFace(av, av.moodT > 0 ? av.mood : '') } } else setFace(av, av.moodT > 0 ? av.mood : '');
  const { la, ra, ll, rl, body } = av; const s = Math.sin(av.ph);
  if (mode === 'sit') { ll.rotation.x = rl.rotation.x = -1.45; la.rotation.x = -1.15 + Math.sin(av.ph * 4.5) * .08; ra.rotation.x = -1.15 + Math.sin(av.ph * 4.5 + 1.6) * .08; body.position.y = Math.abs(Math.sin(av.ph * .5)) * .015 }
  else if (mode === 'air') { const up = vy > 0 ? 1 : .6; la.rotation.x = ra.rotation.x = lerp(la.rotation.x, -2.7 * up, dt * 12); la.rotation.z = .25; ra.rotation.z = -.25; ll.rotation.x = lerp(ll.rotation.x, .45, dt * 12); rl.rotation.x = lerp(rl.rotation.x, -.25, dt * 12) }
  else if (mode === 'walk') { const a = clamp(speed / 9, .35, 1.25); la.rotation.x = s * .95 * a; ra.rotation.x = -s * .95 * a; ll.rotation.x = -s * .85 * a; rl.rotation.x = s * .85 * a; la.rotation.z = ra.rotation.z = 0; body.position.y = Math.abs(Math.cos(av.ph)) * .09 * a }
  else { const b = Math.sin(av.ph) * .05; la.rotation.x = lerp(la.rotation.x, b, dt * 8); ra.rotation.x = lerp(ra.rotation.x, -b, dt * 8); la.rotation.z = lerp(la.rotation.z, .06, dt * 8); ra.rotation.z = lerp(ra.rotation.z, -.06, dt * 8); ll.rotation.x = lerp(ll.rotation.x, 0, dt * 10); rl.rotation.x = lerp(rl.rotation.x, 0, dt * 10); body.position.y = lerp(body.position.y, 0, dt * 8) }
  if (av.wave > 0) { av.wave -= dt; ra.rotation.x = -2.9; ra.rotation.z = -.3 + Math.sin(av.ph * 6) * .35 }
  if (av.squash > 0) av.squash = Math.max(0, av.squash - dt * 1.6);
  const q = av.squash; body.scale.set(1 + q * .6, 1 - q, 1 + q * .6);
}
const SKINS = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC', '#F2C08B'];
const RAINBOW = [];
function workerAvatar(k) {
  const { u, m } = parseK(k); const tc = TIERS[u.t].c; let mt = null, mh = null;
  if (m === 1) mt = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x5a3c00, emissiveIntensity: .25 });
  if (m === 2) mt = mat(0x9BEAFF, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a7fa0, emissiveIntensity: .4 });
  if (m === 3 || u.look === 'mega') { mt = new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: .6, roughness: .3 }); RAINBOW.push(mt); if (u.look === 'mega') mh = mt }
  if (u.look === 'ghost') { mt = new T.MeshStandardMaterial({ color: 0xDDE6F2, transparent: true, opacity: .32, roughness: .2 }); mh = mt }
  return makeAvatar({ shirt: tc, mat: mt, matH: mh, look: u.look, skin: SKINS[u.id % SKINS.length], tie: u.t >= 4 && !mt ? '#ffffff' : null });
}
function blobShadow(r) { const b = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TX.blob, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b }

/* ================= WORLD =================
   Map: the Wall Street plaza in the middle, a ring road, two rows of city blocks, then the plot street with
   four plots on each side (north and south). Your office is about ten seconds away on foot, or one subway ride. */
const PLOTS = [];          // {cx, cz, rot, owner, ipo, g}
let officeLight = null, myPlot = null, bldG = null, flG = [], roofG = null, roomG = null, flCol = null, curFloor = 0, deskCols = [], yardG = null, scafG = null, deskSlots = [], deskVis = [], decorG = null, brief, lid, bodyMat, sticker, vaultG, vaultDoor, chartG, chartTop, bellG, bellRing, tickerTex, tickerMat, statueG, hugoAv, hugoTag, hugoBang, hugoSh, inspectorAv = null, stageTex = null, stageBall = null, vipCol = null;
const CHART_TOP = 5.4, TABLE_Z = -13.6, BELL = { x: 12.4, z: 0 };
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
function tree(B, x, z, pot) { const y = pot ? 1.22 : .2; if (pot) { B.box(2.2, 1, 2.2, mat(0xB9B2A6), x, .22, z); collide(x - 1.1, x + 1.1, z - 1.1, z + 1.1, 0, 1.22) } else collide(x - .3, x + .3, z - .3, z + .3, 0, 3); B.add(geoCyl(.2, .28, 2.2, 8), mat(0x7A5233), x, y + 1.1, z); B.add(new T.IcosahedronGeometry(1.7, 1), mat(0x55C24A, { roughness: .8, flatShading: true }), x, y + 3, z) }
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
  buildCars(); buildWalkers(); buildBirds(); buildSky(); buildNightLights();
}

/* ---------- plaza ---------- */
function buildExchange(B) {
  const mar = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 }), mar2 = mat(0xE4DED3, { roughness: .4 }), gold = mat(0xFFC928, { metalness: .9, roughness: .25 });
  for (let i = 0; i < 3; i++) B.box(1.2, .5 * (i + 1), 24, mar2, 15.2 + i * 1.1, .22, 0, { col: true });
  B.box(12, 1.7, 24, mar, 23, .22, 0, { col: 'cam' });
  B.box(10.5, 11, 22, mar, 24, 1.9, 0, { col: 'cam' });
  for (let i = 0; i < 8; i++) { const z = -9.5 + i * 2.72; B.add(geoCyl(.55, .62, 8.6, 18), mar2, 18, 1.9 + 4.3, z); B.box(1.5, .4, 1.5, mar2, 18, 1.9, z, { sharp: true }); B.box(1.5, .4, 1.5, mar2, 18, 10.1, z, { sharp: true }); collide(17.4, 18.6, z - .6, z + .6, 0, 10.5) }
  B.box(2.2, 1.4, 23, mar2, 18.2, 10.5, 0);
  const tri = new T.Shape(); tri.moveTo(-11.5, 0); tri.lineTo(11.5, 0); tri.lineTo(0, 3.6); tri.closePath();
  const pg = new T.ExtrudeGeometry(tri, { depth: 2, bevelEnabled: false }); pg.rotateY(Math.PI / 2); B.add(pg, mar, 17.2, 11.9, 0);
  B.box(.3, .5, 23.4, gold, 17.05, 11.85, 0, { sharp: true });
  // ticker band on the entablature
  tickerTex = new T.CanvasTexture(document.createElement('canvas')); tickerMat = new T.MeshBasicMaterial({ map: tickerTex, toneMapped: false });
  const tk = mesh(new T.PlaneGeometry(22, 1), tickerMat, 17.06, 11.2, 0, S, { noCast: true }); tk.rotation.y = -Math.PI / 2; updTicker();
  const sg = mesh(new T.PlaneGeometry(9, 1.5), new T.MeshStandardMaterial({ map: signTex('THE EXCHANGE', '#0B3A66', '#FFD24A', 768, 128, '900 76px Overpass, Arial'), roughness: .4 }), 17.15, 13.1, 0, S, { noCast: true }); sg.rotation.y = -Math.PI / 2;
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
function updStatue() { if (!statueG || statueG.userData.done || st.best < 11) return; statueG.userData.done = true; const av = makeAvatar({ shirt: '#FFC928', mat: mat(0xFFC928, { metalness: .9, roughness: .25 }), look: 'crown' }); av.g.position.set(0, 1.9, 0); av.ra.rotation.x = -2.6; statueG.add(av.g); statueG.userData.plaque.material.map = signTex('YOU', '#2B2F3A', '#FFD24A', 512, 128); statueG.userData.plaque.material.needsUpdate = true }
function buildHotDog(B) {
  const x = 7, z = 17; const g = new T.Group(); g.position.set(x, .22, z); g.rotation.y = Math.PI; S.add(g);
  part(2.8, 1.2, 1.4, mat(0xF4F6F8), 0, .35, 0, g); part(2.84, .34, 1.44, mat(0xE8432F), 0, 1.2, 0, g); part(2.9, .12, 1.5, mat(0xC0C8D0, { metalness: .6, roughness: .3 }), 0, 1.54, 0, g);
  [[-1.1, -.55], [1.1, -.55], [-1.1, .55], [1.1, .55]].forEach(([a, b]) => { const w = mesh(geoCyl(.24, .24, .16, 14), mat(0x222222), a, .24, b, g); w.rotation.x = Math.PI / 2 });
  mesh(geoCyl(.05, .05, 2.4, 8), mat(0x999999), 0, 2.8, 0, g);
  const um = new T.ConeGeometry(2.1, .9, 16, 1, true); const umb = mesh(um, new T.MeshStandardMaterial({ map: ctex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#FFD24A' : '#FF4F8B'; c.fillRect(i * 32, 0, 32, 64) } }), side: T.DoubleSide, roughness: .6 }), 0, 4.2, 0, g);
  const v = makeAvatar({ shirt: '#FFFFFF', look: 'chef', skin: '#C68642', tie: '#E8432F' }); v.g.position.set(0, 0, -1.4); g.add(v.g); walkers.push({ av: v, still: true });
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
  const sub = new T.Group(); sub.position.set(-19, .22, 18); sub.rotation.y = Math.PI / 2; S.add(sub); buildSubway(sub); collide(-20, -18, 16.3, 19.7, 0, 1.2);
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
  collide(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 0, 9);
  for (let i = 0; i < 2; i++) { const av = makeAvatar({ shirt: i ? '#FF4F8B' : '#22D3FF', look: 'human', skin: SKINS[i + 2] }); S.add(av.g); walkers.push({ av, skate: { cx: x, cz: z, r: 4.6 + i * .9, a: i * 3, v: .55 - i * .1 } }) }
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
  [-13.6, 13.6].forEach(x => B.box(.8, 1.1, 10, mat(0x3F9A3A, { roughness: .9, flatShading: true }), x, .24, -5, { r: .3 }));
  if (dist === 1) [-6.5, 6.5].forEach(x => { B.box(1.6, .6, 1.6, mat(0xE7EEF5, { metalness: .5, roughness: .3 }), x, .24, -1.4); B.add(new T.IcosahedronGeometry(.8, 1), mat(0x55C24A, { roughness: .8, flatShading: true }), x, 1.6, -1.4) });
  if (dist === 2) for (let i = 0; i < 6; i++) B.add(geoCyl(.16, .2, .9, 12), mat(0xFFC928, { metalness: .85, roughness: .25 }), -6.5 + i * 2.6, .69, -.6);
}
function plotCols(p) { colL(p, -14, 14, -10.2, 0, 0, .24); [-13.6, 13.6].forEach(x => colL(p, x - .4, x + .4, -10, 0, 0, 1.34)) }
function buildYardG() { if (!yardG) return; while (yardG.children.length) { const c = yardG.children.pop(); if (c.geometry) c.geometry.dispose() } const B = new Batch(); yardInto(B, myPlot); B.done(yardG) }
function buildPlot(p) {
  p.g = plotGroup(p); const B = new Batch(), dist = district(p.ipo); plotCols(p);
  // a subway entrance on every plot (game plan): it takes you to the plaza and back
  const sub = new T.Group(); sub.position.set(-9.5, .24, -4.2); p.g.add(sub); buildSubway(sub); colL(p, -11.2, -7.8, -5.2, -3.2, 0, 1.2);
  { const [x, z] = toW(p, -9.5, -1.6); SUBWAY.push({ id: p.me ? 'home' : 'p' + PLOTS.indexOf(p), name: p.me ? 'Your office' : p.owner + "'s office", x, z, face: p.rot ? 0 : Math.PI, me: !!p.me }); INTER.push({ x, z, r: 2.6, label: 'Ride the subway', act: () => openPanel('subway') }) }
  lamp(B, -12.6, -1, 4.4, .24); lamp(B, 12.6, -1, 4.4, .24);
  if (p.me) { const bm = new T.MeshBasicMaterial({ color: 0x7CFF9A, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); subBeacon = new T.Mesh(new T.CylinderGeometry(1.4, 1.8, 30, 20, 1, true), bm); subBeacon.position.set(-9.5, 15, -4.2); p.g.add(subBeacon); subBeacon.visible = false;
    B.done(p.g); yardG = new T.Group(); p.g.add(yardG); buildYardG(); bldG = new T.Group(); p.g.add(bldG); buildPlayerBuilding(); buildDesks(); buildDealTable(); buildDecor(); buildHugo(); return }
  yardInto(B, p); buildShell(B, p, p.ipo, false); B.done(p.g);
  const s = tagSprite(p.owner + (p.ipo ? ' · IPO ' + p.ipo : ''), ['#0EA5E0', '#7EE33E', '#FFB800'][dist], 4.2); const [x, z] = toW(p, 0, -10); s.position.set(x, 11 + floorsFor(p.ipo) * 3.6, z); S.add(s);
  // other offices have a few workers and their lights on
  const dB = new Batch(), wood = mat(0x8F5E3C, { roughness: .6 }); for (let i = 0; i < 4; i++) { const x = -6 + i * 4; dB.box(3, 1.36, 1.3, wood, x, .26, -17.6); const av = workerAvatar(keyOf(pick(CORE.filter(u => u.t <= 2 + p.ipo)).id, 0, 0)); av.g.position.set(x, .2, -19); p.g.add(av.g); walkers.push({ av, sit: true, w: toW(p, x, -19) }) } dB.done(p.g);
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
  let wall; if (sp.wall === 'brick') { const t = TX.brick.clone(); t.needsUpdate = true; t.repeat.set(4.5, 2.2); wall = new T.MeshStandardMaterial({ map: t, color: sp.tint || 0xffffff, roughness: .8 }) } else if (sp.wall === 'glass') wall = mat(sp.col, { roughness: .15, metalness: .4 }); else if (sp.wall === 'stone') wall = mat(sp.col, { roughness: .7 }); else wall = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 });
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
  if (R === 'garden') { RB.box(20, .3, 20, mat(0x5DBB4A, { roughness: .95 }), 0, ry, zc, { sharp: true }); [[-6, -27], [6, -27], [-6, -15], [6, -15], [0, -21]].forEach(([x, z]) => { RB.add(geoCyl(.15, .2, 1.6, 8), mat(0x7A5233), x, ry + 1.1, z); RB.add(new T.IcosahedronGeometry(1.3, 1), mat(0x55C24A, { roughness: .8, flatShading: true }), x, ry + 2.5, z) }) }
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
  const sg = new T.Mesh(new T.PlaneGeometry(8, 1.8), new T.MeshStandardMaterial({ map: signTex(name, sp.sign, sp.gold ? '#FFD24A' : '#fff'), roughness: .4 })); sg.position.set(0, 8, -9.98); par.add(sg);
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
  return { stud: () => { const t = TX.stud.clone(); t.needsUpdate = true; t.repeat.set(18, 18); return new T.MeshStandardMaterial({ map: t, roughness: .6 }) }, wood: () => { const t = TX.wood.clone(); t.needsUpdate = true; t.repeat.set(5, 5); return new T.MeshStandardMaterial({ map: t, roughness: .55 }) }, darkwood: () => { const t = TX.wood.clone(); t.needsUpdate = true; t.repeat.set(5, 5); return new T.MeshStandardMaterial({ map: t, color: 0x6B4A36, roughness: .4 }) }, carpet: () => { const t = TX.carpet.clone(); t.needsUpdate = true; t.repeat.set(6, 6); return new T.MeshStandardMaterial({ map: t, color: y.fcol || 0x5B8FE0, roughness: .95 }) }, marble: () => { const t = TX.marble.clone(); t.needsUpdate = true; t.repeat.set(4, 4); return new T.MeshStandardMaterial({ map: t, color: y.fcol || 0xffffff, roughness: .18, metalness: .1 }) } }[y.floor]();
}
function buildInterior(y) {
  const IB = new Batch(), gold = mat(0xFFC928, { metalness: .85, roughness: .25 });
  const fm = floorMat(y);
  const fl = mesh(new T.PlaneGeometry(21.4, 21.4), fm, 0, .26, -21, bldG, { noCast: true }); fl.rotation.x = -Math.PI / 2;
  if (y.wall) { const w = mat(y.wall, { roughness: .8 }), sk = y.gold || y.trimGold ? gold : mat(0x8F5E3C, { roughness: .6 }); IB.box(20.4, 8.2, .1, w, 0, .26, -31.2, { sharp: true }); IB.box(.1, 8.2, 20.6, w, -10.2, .26, -21, { sharp: true }); IB.box(.1, 8.2, 20.6, w, 10.2, .26, -21, { sharp: true }); IB.box(20.4, .5, .14, sk, 0, .26, -31.1, { sharp: true }); IB.box(.14, .5, 20.6, sk, -10.1, .26, -21, { sharp: true }); IB.box(.14, .5, 20.6, sk, 10.1, .26, -21, { sharp: true }); if (y.gold || y.trimGold) { IB.box(20.4, .2, .14, gold, 0, 7.8, -31.1, { sharp: true }); IB.box(.14, .2, 20.6, gold, -10.1, 7.8, -21, { sharp: true }); IB.box(.14, .2, 20.6, gold, 10.1, 7.8, -21, { sharp: true }) } }
  if (y.garage) { // a real garage: boxes, tires, a workbench, an oil stain
    const card = mat(0xC9955B, { roughness: .9 }); [[-8.6, -30.2, 0], [-7.4, -30.3, 0], [-8.1, -30.1, 1.1], [8.6, -29.8, 0]].forEach(([x, z, yy]) => IB.box(1.1, 1.1, 1.1, card, x, .26 + yy, z));
    [0, .42, .84].forEach(h => IB.add(geoCyl(.55, .55, .4, 18), mat(0x1C1C1C, { roughness: .9 }), 8.7, .46 + h, -12.4));
    IB.box(4, .2, 1.2, mat(0x6E4A2E), 6.5, 1.3, -30.4); IB.box(.15, 1.3, 1, mat(0x555B66), 4.7, .26, -30.4); IB.box(.15, 1.3, 1, mat(0x555B66), 8.3, .26, -30.4);
    const st2 = mesh(new T.CircleGeometry(1.4, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .25, depthWrite: false }), -4, .27, -15.8, bldG, { noCast: true }); st2.rotation.x = -Math.PI / 2;
    const sg = mesh(new T.PlaneGeometry(6, 1.6), new T.MeshStandardMaterial({ map: signTex('GARAGE INC.', '#8A5A2B', '#FFF3C4'), roughness: .7 }), 0, 6, -31.25, bldG, { noCast: true });
  } else { const ps = mesh(new T.PlaneGeometry(y.window ? 6 : 8, y.window ? 2.4 : 3.2), new T.MeshBasicMaterial({ map: TX.poster }), y.window ? -6.5 : 0, y.window ? 6.6 : 5.4, -31.1, bldG, { noCast: true }); if (y.window) ps.position.x = 0, ps.position.y = 7.2 }
  if (y.window) { const wv = mesh(new T.PlaneGeometry(17, 4.4), new T.MeshBasicMaterial({ map: TX.cityview }), 0, 3.8, -31.12, bldG, { noCast: true }); IB.box(17.4, .2, .2, y.gold ? gold : mat(0x5E6370, { metalness: .5, roughness: .3 }), 0, 1.5, -31.05, { sharp: true }); IB.box(17.4, .2, .2, y.gold ? gold : mat(0x5E6370, { metalness: .5, roughness: .3 }), 0, 5.9, -31.05, { sharp: true }); for (let i = -2; i <= 2; i++) IB.box(.16, 4.4, .16, mat(0x5E6370, { metalness: .5, roughness: .3 }), i * 4.2, 1.6, -31.05, { sharp: true }) }
  if (y.ticker && tickerTex) { const tk = mesh(new T.PlaneGeometry(14, 1.2), tickerMat, -10.08, 6.4, -21, bldG, { noCast: true }); tk.rotation.y = Math.PI / 2 }
  if (y.strip) { const sm = mat(y.strip, { emissive: y.strip, emissiveIntensity: 1.6 }); IB.box(20.4, .14, .14, sm, 0, 8.2, -31.05, { sharp: true }); IB.box(.14, .14, 20.6, sm, -10.05, 8.2, -21, { sharp: true }); IB.box(.14, .14, 20.6, sm, 10.05, 8.2, -21, { sharp: true }); IB.box(20.4, .1, .1, sm, 0, .5, -31.05, { sharp: true }) }
  if (y.loft) { const steel = mat(0x2B2F3A, { metalness: .6, roughness: .4 }); [-14, -21, -28].forEach(z => IB.box(21, .5, .4, steel, 0, 8.2, z, { sharp: true })); IB.box(9, 3.6, .1, mat(0xE8DCC8, { roughness: .8 }), 0, 3, -31.2, { sharp: true }) }
  if (y.jungle) [[-9.3, -16], [9.3, -16], [-9.3, -24], [9.3, -24]].forEach(([x, z]) => { IB.box(1, .8, 1, mat(0xFFFFFF), x, .26, z); IB.add(new T.IcosahedronGeometry(1, 1), mat(0x3FA34D, { roughness: .8, flatShading: true }), x, 2.1, z) });
  if (y.plants) [[-9.4, -12.2], [9.4, -12.2], [-9.4, -30.2], [9.4, -30.2]].forEach(([x, z]) => { IB.box(1.2, .9, 1.2, y.gold ? gold : mat(0xE7EEF5), x, .26, z); IB.add(new T.IcosahedronGeometry(.8, 1), mat(0x55C24A, { roughness: .8, flatShading: true }), x, 1.9, z) });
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
  if (!bldG) return; while (bldG.children.length) { const c = bldG.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose() }) }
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
function buildDesks() {
  if (!myPlot) return; deskSlots.forEach(s => { myPlot.g.remove(s.g) }); deskVis.forEach(v => { if (v) removeDeskVis(v) }); deskSlots = []; deskVis = []; deskCols = [];
  const y = OSTY[ostage(st.ipo)], wood = mat(y.desk, y.goldDesk ? { metalness: .85, roughness: .25 } : { roughness: .6 }), dark = mat(0x26324A, { roughness: .4 }), chair = mat(y.chair), scr = mat(0x8FDFFF, { emissive: 0x5FC8FF, emissiveIntensity: .7 });
  if (ghostG) myPlot.g.remove(ghostG); ghostG = new T.Group(); myPlot.g.add(ghostG); const gm = new T.MeshBasicMaterial({ color: 0x7EE33E, transparent: true, opacity: .09, depthWrite: false });
  const cap = deskCap(), n = deskN(), idx = [];
  for (let i = 0; i < Math.min(LOBBY_DESKS, cap); i++) idx.push(i);
  if (curFloor) { const a = LOBBY_DESKS + (curFloor - 1) * PER_FLOOR; for (let i = a; i < Math.min(a + PER_FLOOR, cap); i++) idx.push(i) }
  idx.forEach(i => {
    const sl = slotOf(i), b = flBase(sl.fl), x = sl.x, z = sl.z;
    if (i >= n) { mesh(new T.BoxGeometry(3, 1.36, 1.4), gm, x, b + .26 + .68, z, ghostG, { noCast: true }); mesh(PLANE_FLAT(1.2, 1.2), new T.MeshBasicMaterial({ map: TX.plus, transparent: true, depthWrite: false }), x, b + .29, z - 1.3, ghostG, { noCast: true }); return }
    const g = new T.Group(); g.position.set(x, b + .26, z); myPlot.g.add(g);
    part(3, .16, 1.4, wood, 0, 1.2, 0, g); [[-1.35, -.55], [1.35, -.55], [-1.35, .55], [1.35, .55]].forEach(([a, c]) => part(.14, 1.2, .14, wood, a, 0, c, g, { sharp: true }));
    part(1.2, .76, .1, dark, .55, 1.36, -.45, g); mesh(new T.PlaneGeometry(1.04, .62), scr, .55, 1.74, -.39, g, { noCast: true }); if (y.dual) { part(1.2, .76, .1, dark, -.75, 1.36, -.45, g); mesh(new T.PlaneGeometry(1.04, .62), scr, -.75, 1.74, -.39, g, { noCast: true }) }
    part(1.2, .16, 1.1, chair, 0, .7, -1.25, g); part(1.2, 1.1, .16, chair, 0, .86, -1.8, g);
    const [wx, wz] = toW(myPlot, x, z); const [ax, az] = toW(myPlot, x - 1.5, z - 1.9), [bx, bz] = toW(myPlot, x + 1.5, z + .7);
    const s = { g, x, z, wx, wz, fl: sl.fl, wy: b, col: { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), y0: b, top: b + 1.62 } }; deskSlots[i] = s; deskCols.push(s.col)
  });
  syncDesks();
}
// the elevator: same spot on every floor, the door faces into the room
function buildElevator(par, by, f) {
  const g = new T.Group(); par.add(g); const y = OSTY[ostage(st.ipo)], gy = y.gold || y.goldDesk || y.trimGold;
  const frame = mat(gy ? 0xFFC928 : 0x9AA4B0, { metalness: .85, roughness: .25 }), door = mat(0xDDE3EA, { metalness: .75, roughness: .28 }), dark = mat(0x1C2230, { roughness: .6 });
  part(.3, 3.5, 3.6, frame, ELEV.x + .2, by, ELEV.z, g, { r: .06 });
  part(.12, 2.9, 1.3, door, ELEV.x - .02, by, ELEV.z - .67, g, { r: .03 }); part(.12, 2.9, 1.3, door, ELEV.x - .02, by, ELEV.z + .67, g, { r: .03 }); part(.13, 2.9, .05, dark, ELEV.x - .03, by, ELEV.z, g, { sharp: true });
  const t = signTex(f ? String(f + 1) : 'L', '#1C1C24', '#FFB000', 256, 128, '900 88px Overpass, Arial, sans-serif'), disp = mesh(new T.PlaneGeometry(.9, .45), new T.MeshBasicMaterial({ map: t, toneMapped: false }), ELEV.x + .03, by + 3.1, ELEV.z, g, { noCast: true }); disp.rotation.y = -Math.PI / 2;
  part(.1, .55, .28, frame, ELEV.x + .02, by + 1.15, ELEV.z - 2.05, g, { r: .03 }); mesh(new T.SphereGeometry(.07, 10, 8), mat(0x7EE33E, { emissive: 0x7EE33E, emissiveIntensity: 1.6 }), ELEV.x - .06, by + 1.5, ELEV.z - 2.05, g, { noCast: true });
  const ring = mesh(new T.RingGeometry(.95, 1.2, 36), new T.MeshBasicMaterial({ color: 0x7EE33E, transparent: true, opacity: .55, depthWrite: false, toneMapped: false }), 8.2, by + .04, ELEV.z, g, { noCast: true }); ring.rotation.x = -Math.PI / 2;
  const tg = tagSprite('Elevator', '#0EA5E0', 2.2); tg.position.set(ELEV.x - .3, by + 4.4, ELEV.z); g.add(tg);
}
// the floor you ride to: low walls and glass, no ceiling, so the camera looks in from above (like a doll house)
function buildRoom(f) {
  if (roomG) { bldG.remove(roomG); roomG.traverse(o => { if (o.geometry) o.geometry.dispose() }); roomG = null }
  if (!f) return;
  const y = OSTY[ostage(st.ipo)], sp = BSPEC[Math.min(st.ipo, 10)], fy = floorY(f - 1), IB = new Batch(), gold = mat(0xFFC928, { metalness: .85, roughness: .25 }), gy = y.gold || y.trimGold;
  roomG = new T.Group(); bldG.add(roomG);
  const fl = mesh(new T.PlaneGeometry(20.6, 20.6), floorMat(y), 0, fy + .02, -21, roomG, { noCast: true }); fl.rotation.x = -Math.PI / 2;
  let wm; if (sp.wall === 'brick') { const t = TX.brick.clone(); t.needsUpdate = true; t.repeat.set(4.5, .45); wm = new T.MeshStandardMaterial({ map: t, color: sp.tint || 0xffffff, roughness: .8 }) } else if (sp.wall === 'marble') wm = new T.MeshStandardMaterial({ map: TX.marble, roughness: .35 }); else if (sp.wall === 'stone') wm = mat(sp.col, { roughness: .7 }); else wm = mat(sp.gold ? 0x1C1C24 : 0x34405A, { roughness: .45, metalness: .3 });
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
  const pot = gy ? gold : mat(0xE7EEF5), leaf = mat(0x55C24A, { roughness: .8, flatShading: true });
  [[-9.3, -30.3], [9.3, -30.3], [-9.3, -11.8]].forEach(([x, z]) => { IB.box(1.1, .85, 1.1, pot, x, fy, z); IB.add(new T.IcosahedronGeometry(y.jungle ? 1.1 : .8, 1), leaf, x, fy + (y.jungle ? 2.1 : 1.8), z) });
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
  if (o.move !== false) { const [x, z] = toW(myPlot, 7.6, ELEV.z), [ax, az] = toW(myPlot, 5, ELEV.z); P.x = x; P.z = z; P.y = f ? floorY(f - 1) + .02 : .3; P.vx = P.vz = P.vy = 0; P.ground = true; P.face = Math.atan2(ax - x, az - z); yaw = P.face + Math.PI }
  const sg = $('#sign'); if (sg) sg.textContent = SIGNS[Math.min(st.ipo, 10)] + (f ? ' · ' + floorName(f) : '');
}
function rideElevator(f) {
  if (cine || f === curFloor) return; closePanel(); SFX.ding(); fadeFlash(); setFloor(f);
  const d = floorDesks(f); toast(floorName(f) + ': ' + (d.own ? d.used + ' of ' + d.own + ' desks taken' : 'no desks bought here yet'), 'g');
}
function removeDeskVis(v) { myPlot.g.remove(v.av.g); myPlot.g.remove(v.sh); S.remove(v.tag); if (v.aura) myPlot.g.remove(v.aura); if (v.mark) S.remove(v.mark); v.tag.material.map.dispose(); v.tag.material.dispose() }
function syncDesks() {
  if (!ok3d) return;
  deskSlots.forEach((s, i) => {
    const k = st.desks[i] || null, v = deskVis[i]; if (v && v.k === k) return; if (v) { removeDeskVis(v); deskVis[i] = null } if (!k) return;
    const { u, s: stars } = parseK(k); const av = workerAvatar(k); av.g.position.set(s.x, s.wy + .2, s.z - 1.2); myPlot.g.add(av.g); av.g.scale.setScalar(.01);
    const sh = blobShadow(1); sh.position.set(s.x, s.wy + .29, s.z - 1.2); myPlot.g.add(sh);
    const tag = tagSprite(u.name + (stars ? ' ' + '★'.repeat(stars) : ''), TIERS[u.t].c, 2.6); tag.position.set(s.wx, s.wy + 4, s.wz + (myPlot.rot ? 1.2 : -1.2)); S.add(tag);
    let aura = null; if (u.t >= 5) { aura = mesh(new T.RingGeometry(1, 1.45, 32), new T.MeshBasicMaterial({ color: new T.Color(TIERS[u.t].c), transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false, toneMapped: false }), s.x, s.wy + .3, s.z - 1.2, myPlot.g, { noCast: true }); aura.rotation.x = -Math.PI / 2 }
    deskVis[i] = { k, av, sh, tag, aura, pop: 0, hold: false, mark: null, mk: 0 };
  });
  updNewsMarks();
}
function updNewsMarks() {
  deskVis.forEach((v, i) => {
    if (!v) return; const u = parseK(v.k).u, m = secMult(u.sec), want = m > 1 ? 1 : m < 1 ? -1 : 0;
    if (v.mk === want) return; if (v.mark) { S.remove(v.mark); v.mark = null } v.mk = want; if (!want) return;
    const s = sprite(want > 0 ? TX.up : TX.down, .8, .8, { depthTest: false }); s.renderOrder = 5; s.position.set(deskSlots[i].wx, deskSlots[i].wy + 4.7, deskSlots[i].wz + (myPlot.rot ? 1.2 : -1.2)); S.add(s); v.mark = s;
  });
}
function chartIn() { chartG.visible = true; chartTop.visible = true; chartG.scale.y = .01; anim(tt => { chartG.scale.y = Math.max(.01, easeOutBack(Math.min(1, tt / .18))); return tt < .18 }) }
function chartOut() { anim(tt => { chartG.scale.y = Math.max(.01, 1 - tt / .2); if (tt >= .2) { chartG.visible = false; chartTop.visible = true; return false } }) }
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
const hugoOutfit = d => [{ shirt: '#7A8794', hood: true, hat: 'flatcap', pants: '#3A4A66' }, { shirt: '#FFFFFF', tie: '#0479B0', pants: '#2B3446' }, { shirt: '#22283A', tie: '#C0262E', hat: 'tophat', pants: '#22283A' }][d];
function makeHugo() { const o = Object.assign({ look: 'hamster' }, hugoOutfit(district(st.ipo))); const av = makeAvatar(o); av.g.scale.setScalar(.92); return av }
function rebuildHugo() { if (!hugoAv) return; const p = hugoAv.g.position.clone(), r = hugoAv.g.rotation.y; S.remove(hugoAv.g); hugoAv = makeHugo(); hugoAv.g.position.copy(p); hugoAv.g.rotation.y = r; S.add(hugoAv.g); dust(p.x, .3, p.z, 6) }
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
  chartG = new T.Group(); chartG.position.set(0, 1.45, Z - .8); chartG.visible = false; g.add(chartG); const fr = mat(0x0479B0, { metalness: .5, roughness: .3 }), fh = CHART_TOP - 1.45;
  part(.1, fh, .1, fr, -1.7, 0, 0, chartG, { sharp: true }); part(.1, fh, .1, fr, 1.7, 0, 0, chartG, { sharp: true }); part(3.5, .1, .1, fr, 0, 0, 0, chartG, { sharp: true });
  chartTop = part(3.5, .12, .12, mat(0x22D3FF, { emissive: 0x22D3FF, emissiveIntensity: .8 }), 0, fh - .06, 0, chartG, { sharp: true });
  mesh(new T.PlaneGeometry(3.4, fh - .1), new T.MeshBasicMaterial({ map: TX.chart, transparent: true, opacity: .85, depthWrite: false }), 0, fh / 2, -.02, chartG, { noCast: true });
  const [ix, iz] = toW(myPlot, 0, Z + 2.6); INTER.push({ x: ix, z: iz, r: 2.8, label: 'Open a deal', act: () => doDeal(true) });
}
function chartBreak(at, col) {
  chartTop.visible = false; SFX.crack(); sparks(at, col, 26); const [x, z] = toW(myPlot, 0, TABLE_Z - .8);
  [-1, 1].forEach(sd => { const pc = new T.Mesh(new T.BoxGeometry(1.6, .12, .12), chartTop.material); pc.position.set(x + sd * .9 * (myPlot.rot ? -1 : 1), CHART_TOP - .06, z); S.add(pc); const v = new T.Vector3(sd * rnd(2, 3.5) * (myPlot.rot ? -1 : 1), rnd(3, 5), rnd(-1, 1)), rz = rnd(4, 9) * sd;
    anim((tt, dt) => { v.y -= 14 * dt; pc.position.addScaledVector(v, dt); pc.rotation.z += rz * dt; if (pc.position.y < .3 || tt > 2) { S.remove(pc); pc.geometry.dispose(); return false } }) });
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
  INTER.push({ x, z, r: 2.6, label: 'Talk to Hugo', act: () => { hugoAv.wave = 1.2; if (st.tut < TDONE) { drawTut() } else hugoPop(pick(['Rare workers find clovers more often.', 'News changes who earns more. Hit PLACE BEST!', 'Your workers stay after an IPO.', 'Ring the IPO bell at the Exchange!', 'Merge 3 of a kind: ★ = ×4 income.', '5 workers of one sector: +20%!', 'Golden Bull + Bear Boss: +50%!', 'The subway takes you to Wall Street in seconds.', 'More floors = more desks. Take the elevator!']), 5) } });
}
function showInspector() {
  if (!myPlot) return; if (!inspectorAv) { inspectorAv = makeAvatar({ shirt: '#4A4F5C', look: 'tophat', skin: '#F5CBA7', tie: '#C0262E' }); S.add(inspectorAv.g) }
  const [x, z] = toW(myPlot, -4, -6.5); inspectorAv.g.position.set(x, .24, z); inspectorAv.g.rotation.y = myPlot.rot ? Math.PI : 0; inspectorAv.g.visible = true; inspectorAv.mood = 'wow'; inspectorAv.moodT = 10;
  INTER.push({ x, z, r: 2.6, label: 'Send the inspector away', act: shooTax, tax: true }); popAt(x, 3.6, z, '#FF4F8B', 'Tax inspector!')
}
// subway entrance: green railings, globe lamps, stairs going down
function buildSubway(g) {
  const rail = mat(0x1F4D3A, { metalness: .5, roughness: .4 }), step = mat(0x555B66, { roughness: .8 });
  part(3.4, .2, 2.2, mat(0x3A3F48), 0, 0, 0, g); for (let i = 0; i < 4; i++) part(2.6, .1, .4, step, 0, .2 - i * .001, .6 - i * .45, g, { sharp: true });
  part(3.4, 1.1, .1, rail, 0, .2, -1.05, g); part(.1, 1.1, 2.2, rail, -1.7, .2, 0, g); part(.1, 1.1, 2.2, rail, 1.7, .2, 0, g);
  [-1.7, 1.7].forEach(x => { mesh(geoCyl(.06, .06, 2.6, 8), rail, x, 1.3, 1.05, g); const gm = mat(0x7CFF9A, { emissive: 0x3BFF6A, emissiveIntensity: .9 }); mesh(new T.SphereGeometry(.28, 14, 10), gm, x, 2.75, 1.05, g) });
  const sm = new T.MeshStandardMaterial({ map: signTex('SUBWAY', '#0E6B3A', '#fff', 512, 128), roughness: .4 }); mesh(new T.PlaneGeometry(2.8, .7), sm, 0, 2.3, 1.08, g, { noCast: true }); const bk = mesh(new T.PlaneGeometry(2.8, .7), sm, 0, 2.3, 1.02, g, { noCast: true }); bk.rotation.y = Math.PI; part(2.9, .78, .04, rail, 0, 1.91, 1.05, g, { sharp: true });
}
// the ride: a short trip in a subway car, then you come up the stairs at the stop you picked
function rideSubway(id) {
  const d = SUBWAY.find(x => x.id === id); if (!d || cine) return; closePanel(); const r = $('#ride'); $('#rideT').textContent = 'Next stop: ' + d.name; r.hidden = false; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); SFX.train();
  app.classList.add('riding'); setTimeout(() => { teleport({ x: d.x + Math.sin(d.face) * 1.6, z: d.z + Math.cos(d.face) * 1.6, face: d.face }, true); if (d.id === 'plaza') st.visited = true }, 1100);
  setTimeout(() => { r.hidden = true; app.classList.remove('riding') }, 2000);
}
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
function block(B, F, x0, x1, z0, z1, hMin, hMax, shops, seed) {
  // a row of buildings with shop fronts facing the street at z0 (or z1 when facing north)
  const w = x1 - x0, n = Math.max(1, Math.round(w / 12)), bw = w / n, d = z1 - z0, front = shops > 0 ? z0 : z1, dir = shops > 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const cx = x0 + bw * (i + .5), h = hMin + ((seed * 7 + i * 13) % (hMax - hMin + 1)), f = F[(seed + i) % F.length];
    B.add(new T.BoxGeometry(bw - .4, h, d), f[0], cx, .2 + h / 2, (z0 + z1) / 2); B.box(bw, .5, d + .3, mat(0x5E6370), cx, .2 + h, (z0 + z1) / 2, { sharp: true }); collide(cx - bw / 2, cx + bw / 2, z0, z1, 0, h + .7, true);
    if (shops) { const k = (seed + i) % SHOPS.length, c = SHOPC[k % SHOPC.length]; B.add(new T.BoxGeometry(bw - 2, .26, 1.8), mat(c), cx, 4.3, front + dir * .9); B.add(new T.BoxGeometry(bw - 2.4, 3.2, .1), shopWinMat, cx, 1.9, front + dir * .06);
      const sgn = mesh(new T.PlaneGeometry(Math.min(6, bw - 3), 1.1), new T.MeshStandardMaterial({ map: signTex(SHOPS[k], '#0E6B3A', '#fff'), roughness: .5 }), cx, 5.2, front + dir * .08, S, { noCast: true }); if (dir < 0) sgn.rotation.y = Math.PI; LAMPS.push({ x: cx, z: front + dir * 2.5, y: 4, shop: true }) }
  }
}
const SHOPS = ['DELI', 'BAGELS', 'LAUNDRY', 'BOOKS', 'SNEAKERS', 'COFFEE', 'DINER', 'ARCADE', 'PIZZA SLICE', 'FLOWERS', 'TOYS', 'NOODLES'], SHOPC = [0x2BA84A, 0x2B7BE0, 0xE8432F, 0xFFB800, 0xA24CFF];
let shopWinMat = null;
function buildCity(B) {
  const F = [facade('c1', '#B98A6E', 4, 6), facade('c2', '#C9B79C', 3, 7), facade('c3', '#8FA2B8', 4, 8), facade('c4', '#A9634B', 4, 5), facade('c5', '#E1D3BC', 5, 6), facade('g1', '#6FB3D6', 6, 12, true)];
  shopWinMat = new T.MeshStandardMaterial({ color: 0x9ED8F0, roughness: .15, metalness: .3, emissive: 0xFFD98A, emissiveIntensity: 0 });
  [1, -1].forEach((sg, si) => {
    [[8.5, 63.5], [-63.5, -8.5]].forEach(([x0, x1], xi) => {
      // row 1: shops face the ring road side and the cross street side; row 2: shops face the plot street
      const near = sg > 0 ? [38.5, 48.5] : [-48.5, -38.5], far = sg > 0 ? [48.5, 58.5] : [-58.5, -48.5], r2 = sg > 0 ? ROW2 : [-ROW2[1], -ROW2[0]];
      block(B, F, x0, x1, near[0], near[1], 14, 30, sg, si * 4 + xi); block(B, F, x0, x1, far[0], far[1], 16, 34, -sg, si * 4 + xi + 2); block(B, F, x0, x1, r2[0], r2[1], 8, 12, -sg, si * 4 + xi + 5);
    });
  });
  // east of the plaza: Wall Street office towers; west: a small park
  for (let i = 0; i < 4; i++) { const z = -27 + i * 18, h = 40 + i * 9; B.add(new T.BoxGeometry(17, h, 14), F[5][0], 55, .2 + h / 2, z); collide(46.5, 63.5, z - 7, z + 7, 0, h, true) }
  const grass = mat(0x5DBB4A, { roughness: .95 }); slab(B, -63.5, -46.5, -33.5, 33.5, .3, grass); [[-50, -26], [-58, -12], [-50, 2], [-58, 16], [-50, 28], [-55, -2]].forEach(([x, z]) => tree(B, x, z, false));
  { const pond = mesh(new T.CircleGeometry(4.5, 32), new T.MeshStandardMaterial({ color: 0x3A8FCB, roughness: .1, metalness: .2, envMap: envTex }), -55, .32, 8, S, { noCast: true }); pond.rotation.x = -Math.PI / 2 }
  // skyline behind the plots, the far ring, the Wall Street skyscraper
  for (let i = 0; i < 20; i++) { const x = -95 + i * 10, h = 24 + ((i * 13) % 40); if (x < -88) continue; [-1, 1].forEach(sg => B.add(new T.BoxGeometry(9, h, 9), F[(i + (sg > 0 ? 2 : 0)) % 5][0], x, h / 2, sg * (142 + (i % 3) * 7))) }
  for (let i = 0; i < 9; i++) { const z = -100 + i * 25, h = 50 + (i * 17) % 50; B.add(new T.BoxGeometry(14, h, 14), F[5][0], 96, h / 2, z) }
  const gold = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x7a5200, emissiveIntensity: .5 });
  B.add(new T.BoxGeometry(18, 110, 18), F[5][0], 122, 55, 0); B.box(19, 3, 19, gold, 122, 110, 0, { sharp: true }); B.add(new T.ConeGeometry(5, 18, 8), gold, 122, 122, 0);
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
  const shirts = ['#2E8BFF', '#45C25B', '#FFB000', '#A24CFF', '#FF4F8B', '#0EA5E0', '#E8432F', '#22D3FF', '#7EE33E', '#FFD24A'];
  for (let i = 0; i < 10; i++) { const av = makeAvatar({ shirt: shirts[i], look: ['human', 'cap', 'glasses', 'headset', 'human', 'cap', 'human', 'glasses', 'cap', 'human'][i], skin: SKINS[i % 6], capc: 0x2E8BFF }); S.add(av.g); const sh = blobShadow(.8); S.add(sh);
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

/* ================= PLAYER, INPUT, CAMERA ================= */
const P = { x: 0, y: .3, z: 0, vx: 0, vz: 0, vy: 0, ground: true, face: 0, coyote: 0, buf: 0, wasAir: false, stepT: 0 };
let player = null, pAv = null, pTag = null, pShadow = null;
let yaw = Math.PI, pitch = .3, dist = 9.5, camD = 9.5, shake = 0, lookY = 0;
const camPos = new T.Vector3(), keys = {}; let joy = { x: 0, y: 0 }, near = null;
function buildPlayer() {
  pAv = makeAvatar({ shirt: '#0EA5E0', pants: '#1E2A44', look: 'cap', skin: '#E0AC69', capc: 0xFF4F8B }); player = pAv.g; S.add(player);
  const pb = new T.Group(); part(.56, .4, .16, mat(0x7A4A2A, { roughness: .4 }), 0, -.22, 0, pb, { r: .05 }); part(.2, .06, .06, mat(0x4A2C18), 0, .2, 0, pb, { r: .02 }); pAv.ra.add(pb); pb.position.set(0, -1.02, .28);
  pShadow = blobShadow(.9); S.add(pShadow); updTag();
  const h = st.pos ? { x: st.pos[0], z: st.pos[2], face: 0 } : myHome(); P.x = h.x; P.z = h.z; P.y = st.pos ? st.pos[1] : .3; P.face = h.face; yaw = h.face + Math.PI;
  if (app.clientHeight > app.clientWidth) { dist = camD = 14; pitch = .4 }
}
function updTag() { if (!player) return; if (pTag) { player.remove(pTag); pTag.material.map.dispose(); pTag.material.dispose() } const n = (st.gp.vip ? 'VIP · ' : '') + (st.title || 'You'); pTag = tagSprite(n, st.gp.vip ? '#FFB800' : '#0EA5E0', Math.max(1.6, n.length * .15)); pTag.position.set(0, 3.45, 0); player.add(pTag); updAura() }
// achievement auras around the player: golden, rainbow, collector
let auraM = null;
const AURAS = { eternal: ['Golden aura', 0xFFC928], mega: ['Rainbow aura', 0xFF4FD8], coll: ['Collector aura', 0x22D3FF] };
function updAura() {
  if (!player) return; if (auraM) { player.remove(auraM); auraM = null } const a = st.aura && st.ach[st.aura] && AURAS[st.aura]; if (!a) return;
  const m = new T.MeshBasicMaterial({ color: a[1], transparent: true, opacity: .7, side: T.DoubleSide, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }); if (st.aura === 'mega') RAINBOW.push(m);
  auraM = new T.Group(); const r = new T.Mesh(new T.RingGeometry(.95, 1.35, 36), m); r.rotation.x = -Math.PI / 2; r.position.y = .06; auraM.add(r);
  const c = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 3.2, 28, 1, true), m.clone()); c.material.opacity = .12; c.position.y = 1.6; auraM.add(c); player.add(auraM);
}
function jump() { if (!cine) P.buf = .12 }
function inputVec() {
  if (cine) return [0, 0];
  let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x, iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + joy.y;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l } return [ix, iy]
}
function movePlayer(dt) {
  const [ix, iy] = inputVec(); const run = keys.shift ? 1.55 : 1, sp = 9 * run;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const tx = (fx * iy + rx * ix) * sp, tz = (fz * iy + rz * ix) * sp, has = Math.hypot(ix, iy) > .05;
  const k = has ? 1 - Math.exp(-dt * (P.ground ? 11 : 4)) : 1 - Math.exp(-dt * (P.ground ? 13 : 2));
  P.vx = lerp(P.vx, tx, k); P.vz = lerp(P.vz, tz, k);
  if (P.ground) P.coyote = .1; else P.coyote -= dt; if (P.buf > 0) P.buf -= dt;
  if (P.buf > 0 && P.coyote > 0) { P.vy = 22; P.ground = false; P.coyote = 0; P.buf = 0; SFX.jump() }
  P.vy -= 70 * dt; if (P.vy < -60) P.vy = -60;
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt, ny = P.y + P.vy * dt;
  const rad = .62; let gnd = 0;
  const cols = COL.concat(deskCols);
  for (const c of cols) {
    if (c.top < 0) continue; const px = clamp(nx, c.x0, c.x1), pz = clamp(nz, c.z0, c.z1), dx = nx - px, dz = nz - pz, d2 = dx * dx + dz * dz;
    if (d2 >= rad * rad) continue; const step = c.top - P.y;
    // stand on it if we are above it, or step up onto curbs, sidewalks and low steps
    if (P.y >= c.top - .35 || (P.ground && step > 0 && step <= .65)) { if (d2 < rad * rad * .7 || step <= .65) gnd = Math.max(gnd, c.top); continue }
    if (ny < c.top - .05 && ny + 2.8 > c.y0) { if (d2 > 1e-6) { const d = Math.sqrt(d2), pu = (rad - d) / d; nx += dx * pu; nz += dz * pu } else { nx = P.x; nz = P.z } }
  }
  if (ny <= gnd) { if (!P.ground && P.vy < -14) { pAv.squash = clamp(-P.vy / 120, .08, .28); dust(nx, gnd, nz, 6); SFX.land() } ny = gnd; P.vy = 0; P.ground = true } else if (ny > gnd + .06) P.ground = false;
  P.x = nx; P.y = ny; P.z = nz;
  const spd = Math.hypot(P.vx, P.vz);
  if (spd > .5 && has) { const tf = Math.atan2(P.vx, P.vz); let d = tf - P.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; P.face += d * Math.min(1, dt * 14) }
  player.position.set(P.x, P.y, P.z); player.rotation.y = P.face; pShadow.position.set(P.x, gnd + .03, P.z); pShadow.material.opacity = clamp(1 - (P.y - gnd) / 6, .2, 1);
  animAvatar(pAv, dt, !P.ground ? 'air' : spd > .6 ? 'walk' : 'idle', spd, P.vy);
  if (P.ground && spd > 6) { P.stepT -= dt * spd; if (P.stepT < 0) { P.stepT = 5.5; dust(P.x - P.vx * .03, gnd, P.z - P.vz * .03, 1) } }
  near = null; let nd = 1e9; INTER.forEach(it => { if (!it.allFl && curFloor) return; const d = Math.hypot(P.x - it.x, P.z - it.z); if (d < it.r && d < nd) { nd = d; near = it } });
  const pr = $('#prompt'); if (near) { pr.hidden = false; $('#pt').textContent = near.label } else pr.hidden = true;
}
function updCam(dt) {
  const sy = Math.max(0, P.y - 1); sun.target.position.set(P.x, sy, P.z); sun.position.set(P.x + sunOff.x, sy + sunOff.y, P.z + sunOff.z); fill.target.position.set(P.x, sy, P.z); fill.position.set(P.x - sunOff.x, sy + 30, P.z - sunOff.z);
  if (auraM) { auraM.rotation.y += dt * 1.2; auraM.children[0].material.opacity = .55 + Math.sin(clock * 3) * .2 }
  if (cine) { if (cine.cut) { cam.position.copy(cine.cp); cine.cut = false } else cam.position.addScaledVector(cine.lp.clone().sub(cam.position).normalize(), cine.drift * dt); if (shake > 0) { shake = Math.max(0, shake - dt); cam.position.y += (Math.random() - .5) * shake } cam.lookAt(cine.lp); return }
  const hx = P.x, hy = P.y + 2.4, hz = P.z;
  const pt = curFloor ? Math.max(pitch, .62) : pitch, cp = Math.cos(pt); let cx, cy, cz;
  let tmin = 1; const dx = Math.sin(yaw) * cp * dist, dy = Math.sin(pt) * dist, dz = Math.cos(yaw) * cp * dist;
  for (const c of COL) {
    if (!c.cam || (curFloor && c.mine)) continue; let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, mn, mx] of [[hx, dx, c.x0, c.x1], [hy, dy, c.y0, c.top], [hz, dz, c.z0, c.z1]]) { if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { hit = false; break } } else { let a = (mn - o) / d, b = (mx - o) / d; if (a > b) { const q = a; a = b; b = q } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { hit = false; break } } }
    if (hit && t0 > 0 && t0 < tmin) tmin = t0;
  }
  const want = tmin < 1 ? Math.max(.12, tmin - .05) : 1, target = dist * want;
  camD = target < camD ? target : lerp(camD, target, 1 - Math.exp(-dt * 6));
  cx = hx + Math.sin(yaw) * cp * camD; cy = Math.max(.6, hy + Math.sin(pt) * camD); cz = hz + Math.cos(yaw) * cp * camD;
  camPos.set(cx, cy, cz); cam.position.copy(camPos);
  if (shake > 0) { shake = Math.max(0, shake - dt); cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake }
  cam.lookAt(hx, hy + lookY, hz);
}
const sunOff = new T.Vector3(30, 46, 34);

/* ---------- input wiring ---------- */
const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'SELECT' || a.tagName === 'INPUT') };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && cur) { closePanel(); return } if (cur || isTyping()) return; const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)) { keys[k] = true; e.preventDefault() }
  if (k === ' ') jump(); if (k === 'e' && near && !e.repeat && !cine) near.act(); if (k === 'f' && !e.repeat) $('#go').click();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false });
addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false) });
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); jump() });
addEventListener('touchstart', () => { if (!TOUCH) { TOUCH = true; app.classList.add('touch') } }, { once: true, passive: true });
const jw = $('#joy'), kn = $('#knob'); let jid = null;
function jmove(e) { const r = jw.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const mx = r.width * .36, l = Math.hypot(dx, dy); if (l > mx) { dx *= mx / l; dy *= mx / l } joy = { x: dx / mx, y: -dy / mx }; const s = 140 / r.width; kn.style.transform = `translate(${dx * s}px,${dy * s}px)` }
jw.addEventListener('pointerdown', e => { jid = e.pointerId; jw.setPointerCapture(jid); jmove(e) });
jw.addEventListener('pointermove', e => { if (e.pointerId === jid) jmove(e) });
const jend = e => { if (e.pointerId !== jid) return; jid = null; joy = { x: 0, y: 0 }; kn.style.transform = '' }; jw.addEventListener('pointerup', jend); jw.addEventListener('pointercancel', jend);
const ptrs = new Map(); let pinch0 = 0, dist0 = 0;
cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = dist } });
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) dist = clamp(dist0 * pinch0 / d, 6, 36); return }
  yaw -= (e.clientX - p.x) * .006; pitch = clamp(pitch + (e.clientY - p.y) * .004, -.05, 1.25); p.x = e.clientX; p.y = e.clientY;
});
const pend = e => { ptrs.delete(e.pointerId); pinch0 = 0 }; cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('wheel', e => { dist = clamp(dist + e.deltaY * .012, 6, 36); e.preventDefault() }, { passive: false });

/* ================= AUDIO: effects and a soft lofi loop, separate volumes ================= */
let AC = null, sfxG = null, musG = null, noiseB = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return null } sfxG = AC.createGain(); sfxG.connect(AC.destination); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; musG = AC.createGain(); musG.connect(lp).connect(AC.destination); const n = AC.sampleRate; noiseB = AC.createBuffer(1, n, n); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; setVol() }
  if (AC.state === 'suspended') AC.resume(); return AC
}
function setVol() { if (!AC) return; sfxG.gain.value = st.set.sfx; musG.gain.value = st.set.mus * .55 }
function tone(f, d, type, v, delay, to) {
  try {
    if (st.set.sfx <= 0) return; const A = ac(); if (!A) return;
    const t0 = A.currentTime + (delay || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .15, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(sfxG); o.start(t0); o.stop(t0 + d + .05)
  } catch (e) { }
}
function noise(d, f, v, type, delay) { try { if (st.set.sfx <= 0) return; const A = ac(); if (!A) return; const t = A.currentTime + (delay || 0), s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; fl.type = type || 'bandpass'; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(sfxG); s.start(t, Math.random() * .5); s.stop(t + d + .05) } catch (e) { } }
const SFX = {
  click: () => tone(700, .06, 'sine', .07), deal: () => { tone(320, .05, 'square', .04); tone(480, .06, 'square', .04, .07) }, drop: () => tone(160, .12, 'triangle', .1, 0, 90),
  pling: t => { const f = 420 * Math.pow(2, (t - 1) / 4); tone(f, .25 + t * .05, 'sine', .13); if (t >= 4) tone(f * 1.5, .3 + t * .05, 'sine', .07, .08); if (t >= 8) tone(f * 2, .6 + t * .05, 'sine', .06, .2) },
  fan: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .35, 'triangle', .1, i * .09)), coin: () => { tone(988, .08, 'square', .04); tone(1318, .18, 'square', .04, .08) },
  lvl: () => [660, 880, 1175].forEach((f, i) => tone(f, .16, 'triangle', .08, i * .06)),
  ding: () => { tone(1318, .5, 'sine', .1); tone(1046, .7, 'sine', .09, .16) }, bell: () => [523, 1046, 1568, 2093].forEach((f, i) => tone(f, 2.2 - i * .3, 'sine', .13 / (i + 1))),
  clover: j => { j = j || 0; tone(1200 + j * 200, .15, 'sine', .09); tone(1600 + j * 300, .3 + j * .15, 'sine', .09, .12); if (j) tone(2400 + j * 300, .4 + j * .2, 'sine', .06, .26) },
  jump: () => tone(300, .12, 'sine', .05, 0, 620), land: () => tone(140, .08, 'triangle', .06), no: () => tone(180, .15, 'square', .04), news: () => { tone(880, .12, 'triangle', .07); tone(660, .18, 'triangle', .07, .12); tone(990, .25, 'triangle', .07, .26) }, whoosh: () => tone(900, .3, 'sine', .05, 0, 200),
  crack: () => { noise(.25, 2400, .3); tone(220, .2, 'square', .05, 0, 80) }, build: () => { for (let i = 0; i < 8; i++) { noise(.05, 3000, .18, 'bandpass', i * .22); tone(300, .05, 'square', .03, i * .22) } },
  train: () => { noise(1.6, 300, .25, 'lowpass'); for (let i = 0; i < 6; i++) noise(.08, 1200, .12, 'bandpass', .15 + i * .22); tone(660, .5, 'sine', .05, 1.2); tone(550, .6, 'sine', .05, 1.45) },
  loot: r => { const f = [880, 990, 1175, 1400][r]; tone(f, .12, 'triangle', .08); tone(f * 1.25, .2, 'triangle', .08, .1); if (r >= 2) tone(f * 1.5, .35, 'sine', .07, .2); if (r >= 3) [1, 1.25, 1.5, 2].forEach((m, i) => tone(f * m, .3, 'sine', .05, .35 + i * .08)) },
  horn: () => { tone(330, .25, 'sawtooth', .05); tone(415, .25, 'sawtooth', .04) }, pop: () => noise(.3, 900, .25, 'lowpass'),
  glitch: () => { for (let i = 0; i < 26; i++) tone(rnd(120, 1800), .06, 'square', .05, i * .09); tone(800, 2.6, 'sawtooth', .04, 0, 60) }
};
const PROG = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; // Fmaj7 Em7 Dm7 Cmaj7
const MUS = { next: 0, step: 0, timer: 0 }, mtof = n => 440 * Math.pow(2, (n - 69) / 12);
function mnote(f, t, d, type, v, att) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(musG); o.start(t); o.stop(t + d + .05) }
function mhit(t, k) {
  if (k === 'k') { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + .18); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(musG); o.start(t); o.stop(t + .3); return }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; f.type = k === 's' ? 'bandpass' : 'highpass'; f.frequency.value = k === 's' ? 1800 : 7000; g.gain.setValueAtTime(k === 's' ? .16 : .04, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 's' ? .18 : .05)); s.connect(f).connect(g).connect(musG); s.start(t, Math.random() * .5); s.stop(t + .25)
}
function musicTick() {
  if (!AC || st.set.mus <= 0 || document.hidden) return;
  const fast = rushOn() || !!crash || st.boost.ny > 0 || nyLeft !== null, e8 = 60 / (fast ? 100 : 76) / 2;
  if (MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
  while (MUS.next < AC.currentTime + .35) {
    const s = MUS.step % 32, ch = PROG[Math.floor(s / 8)], tt = MUS.next + (s % 2 ? e8 * .16 : 0), b = s % 8;
    if (b === 0) ch.forEach((n, i) => mnote(mtof(n), tt + i * .015, e8 * 8.5, 'triangle', .04, .25));
    if (b === 0 || b === 5) mnote(mtof(ch[0] - 12), tt, e8 * 2.5, 'sine', .15, .02);
    if (Math.random() < (s % 2 ? .2 : .3)) mnote(mtof(pick(ch) + 12 + pick([0, 0, 2])), tt, e8 * 2, 'sine', .045, .005);
    if (b === 0 || (b === 3 && fast)) mhit(tt, 'k'); if (b === 4) mhit(tt, 's'); if (fast || s % 2 === 0) mhit(tt, 'h');
    MUS.next += e8; MUS.step++;
  }
}
function startMusic() { if (MUS.timer || !ac()) return; MUS.timer = setInterval(musicTick, 100) }
addEventListener('pointerdown', startMusic); addEventListener('keydown', startMusic);

/* ================= ONE-OFF ANIMATIONS ================= */
const anims = [];
function anim(f) { anims.push({ t: 0, f }) }
const easeOutBack = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
const easeOutBounce = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375 };
function popAt(x, y, z, col, txt, w) { const s = tagSprite(txt, col, w || 2.2); s.position.set(x, y, z); S.add(s); anim(tt => { s.position.y = y + tt * 1.1; s.material.opacity = Math.max(0, 1 - tt / 1.8); if (tt > 1.8) { S.remove(s); s.material.map.dispose(); s.material.dispose(); return false } }) }
function dust(x, y, z, n) {
  for (let i = 0; i < n; i++) { const s = sprite(TX.puff, .6, .6, { opacity: .7 }); const a = Math.random() * 6.28, v = n > 1 ? 2.5 : .6; s.position.set(x, y + .2, z); S.add(s); const vx = Math.cos(a) * v, vz = Math.sin(a) * v;
    anim((tt, dt) => { s.position.x += vx * dt; s.position.z += vz * dt; s.position.y += dt * .6; const k = .6 + tt * 1.6; s.scale.set(k, k, 1); s.material.opacity = Math.max(0, .7 - tt * 1.2); if (tt > .6) { S.remove(s); s.material.dispose(); return false } }) }
}
let coinT = 0;
function coinPop(x, z) { const s = sprite(TX.coin, .55, .55); s.position.set(x, 3.0, z); S.add(s); anim(tt => { s.position.y = 3 + tt * .9; s.material.opacity = Math.max(0, 1 - tt / 1.2); if (tt > 1.2) { S.remove(s); s.material.dispose(); return false } }) }
function burst(at, L, col) {
  const n = [6, 10, 16, 26, 34][L];
  for (let i = 0; i < n; i++) {
    const bill = i % 3 !== 2, m = new T.Mesh(bill ? new T.PlaneGeometry(.44, .22) : new T.OctahedronGeometry(.1), new T.MeshBasicMaterial({ color: bill ? 0x6FCB5A : (col || 0xFFD24A), side: T.DoubleSide, transparent: true, toneMapped: bill }));
    m.position.copy(at); S.add(m); const v = new T.Vector3(rnd(-2, 2), rnd(2, 5), rnd(-2, 2)), r = new T.Vector3(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    anim((tt, dt) => { v.y -= 6 * dt; m.position.addScaledVector(v, dt); m.rotation.x += r.x * dt; m.rotation.y += r.y * dt; m.material.opacity = Math.max(0, 1 - tt / 1.7); if (tt > 1.7) { S.remove(m); m.geometry.dispose(); m.material.dispose(); return false } })
  }
}
function sparks(at, col, n) { for (let i = 0; i < (n || 18); i++) { const s = sprite(TX.puff, .35, .35, { color: col, blending: T.AdditiveBlending }); s.position.copy(at); S.add(s); const v = new T.Vector3(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 7)); anim((tt, dt) => { v.y -= 9 * dt; s.position.addScaledVector(v, dt); s.material.opacity = Math.max(0, 1 - tt / .8); if (tt > .8) { S.remove(s); s.material.dispose(); return false } }) } }
function fireworks(sec) { let t = 0, nx = 0; const cols = [0xFF4F8B, 0xFFD24A, 0x22D3FF, 0x7EE33E, 0xA24CFF, 0xFFFFFF]; anim((tt, dt) => { t += dt; if (t > nx) { nx = t + rnd(.25, .5); const at = new T.Vector3(rnd(-20, 20), rnd(24, 40), rnd(-12, 12)), c = pick(cols); SFX.pop(); for (let i = 0; i < 34; i++) { const s = sprite(TX.puff, .9, .9, { color: c, blending: T.AdditiveBlending, fog: false }); s.position.copy(at); S.add(s); const v = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(7, 10)); anim((q, d2) => { v.multiplyScalar(1 - d2 * 1.4); v.y -= 3 * d2; s.position.addScaledVector(v, d2); s.material.opacity = Math.max(0, 1 - q / 1.5); if (q > 1.5) { S.remove(s); s.material.dispose(); return false } }) } } return tt < sec }) }
function ringBell() { const b = bellG.userData.bell; anim(tt => { b.rotation.z = Math.sin(tt * 14) * .55 * Math.max(0, 1 - tt / 1.8); return tt < 1.8 }); burst(new T.Vector3(9.4, 4, 0), 4); shake = .3 }
function fadeFlash() { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on') }
const toScreen = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * app.clientWidth, (1 - p.y) / 2 * app.clientHeight] };

/* ---------- HUD effects: confetti, flying shares and coins, merge and mutation cards, achievement badge ---------- */
function hudFly(cls, html, x0, y0, el, delay, size) {
  const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'fly ' + cls; d.innerHTML = html; d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; $('#fxl').appendChild(d);
  setTimeout(() => { d.style.transform = `translate(${r.left + r.width / 2 - x0}px,${r.top + r.height / 2 - y0}px) scale(${size || .5})`; d.style.opacity = '.2' }, 30 + (delay || 0)); setTimeout(() => d.remove(), 900 + (delay || 0)); return d
}
function confetti() { if (RM) return; const cols = ['#FF4F8B', '#FFD24A', '#22D3FF', '#7EE33E', '#A24CFF']; for (let i = 0; i < 26; i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.left = rnd(30, 70) + '%'; d.style.background = pick(cols); d.style.setProperty('--dx', rnd(-160, 160) + 'px'); d.style.animationDelay = rnd(0, .25) + 's'; $('#fxl').appendChild(d); setTimeout(() => d.remove(), 1800) } }
function cardHtml(u, m, s) { return `<header style="background:${TIERS[u.t].c}"><b>IR:${u.tk}</b><span>${TIERS[u.t].n}</span></header><div><strong>${esc(u.name)}${s ? ' ' + '★'.repeat(s) : ''}</strong><span>${m ? MUT[m].n : ''}</span></div>` }
function mergeFx(u, m, s) {
  const w = document.createElement('div'); w.className = 'mfx'; w.innerHTML = [0, 1, 2].map(i => `<div class="mc g" style="--i:${i - 1}">${cardHtml(u, m, s - 1)}</div>`).join('') + '<div class="mflash"></div>'; $('#fxt').appendChild(w);
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('go')));
  setTimeout(() => { w.innerHTML = `<div class="mc g res">${cardHtml(u, m, s)}</div>`; w.classList.add('done') }, 520); setTimeout(() => w.remove(), 1900)
}
function mutateFx(k, to) {
  const { u } = parseK(k), col = ['#fff', '#FFC928', '#7FE3FF', '#FF4FD8'][to], i = st.desks.indexOf(k);
  const w = document.createElement('div'); w.className = 'mfx mut m' + to; w.innerHTML = `<div class="mc g res">${cardHtml(u, to, parseK(k).s)}</div>`; $('#fxt').appendChild(w); setTimeout(() => w.remove(), 1700);
  if (i >= 0 && deskSlots[i] && deskSlots[i].fl === curFloor) { const s = deskSlots[i]; sparks(new T.Vector3(s.wx, s.wy + 2.6, s.wz), new T.Color(col), 30); popAt(s.wx, s.wy + 4.2, s.wz, col, MUT[to].n + '!') }
}
function achBadge(a) { const d = document.createElement('div'); d.className = 'achb gold'; d.innerHTML = `<small>Achievement</small><b>${esc(a[1])}</b><span>${esc(a[5])}</span>`; $('#fxt').appendChild(d); setTimeout(() => d.remove(), 3600) }

/* ---------- item icons (simple vector pictures) and the loot drop ---------- */
const ICON = {
  lucky: '<rect x="6" y="12" width="36" height="24" rx="5" fill="#3FB523"/><circle cx="6" cy="24" r="4" fill="#fff"/><circle cx="42" cy="24" r="4" fill="#fff"/><text x="24" y="30" text-anchor="middle" font-family="Fredoka,Arial" font-weight="700" font-size="15" fill="#fff">×10</text>',
  coffee: '<path d="M12 18h22v14a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" fill="#fff" stroke="#8A5A2B" stroke-width="3"/><path d="M34 22h3a5 5 0 0 1 0 10h-3" fill="none" stroke="#8A5A2B" stroke-width="3"/><rect x="14" y="20" width="18" height="6" fill="#8A5A2B"/><path d="M18 8c-2 3 2 4 0 7M25 8c-2 3 2 4 0 7" stroke="#B8C4D2" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  tax: '<path d="M13 6h22v36l-4-3-3 3-4-3-4 3-3-3-4 3z" fill="#fff" stroke="#3B6A92" stroke-width="3" stroke-linejoin="round"/><text x="24" y="29" text-anchor="middle" font-family="Fredoka,Arial" font-weight="700" font-size="17" fill="#1C8A14">$</text>',
  energy: '<rect x="14" y="6" width="20" height="36" rx="5" fill="#0EA5E0" stroke="#035E8A" stroke-width="3"/><path d="M26 12l-7 13h6l-3 11 8-14h-6z" fill="#FFD24A"/>',
  potion: '<path d="M19 6h10v10l9 16a7 7 0 0 1-6 10H16a7 7 0 0 1-6-10l9-16z" fill="#A24CFF" stroke="#5A1FA0" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="32" r="3" fill="#E9D2FF"/><circle cx="28" cy="27" r="2" fill="#E9D2FF"/>',
  insider: '<rect x="7" y="10" width="34" height="28" rx="3" fill="#fff" stroke="#3B6A92" stroke-width="3"/><rect x="11" y="14" width="12" height="10" fill="#0EA5E0"/><path d="M27 16h10M27 21h10M11 29h26M11 33h20" stroke="#3B6A92" stroke-width="2.5"/>',
  umbrella: '<path d="M6 24a18 18 0 0 1 36 0z" fill="#FF4F8B" stroke="#C21E5C" stroke-width="3" stroke-linejoin="round"/><path d="M24 24v13a4 4 0 0 1-8 0" fill="none" stroke="#3B6A92" stroke-width="3" stroke-linecap="round"/>',
  paint: '<path d="M12 16h24l-3 24H15z" fill="#FFC928" stroke="#B07800" stroke-width="3" stroke-linejoin="round"/><ellipse cx="24" cy="16" rx="12" ry="4" fill="#FFE27A" stroke="#B07800" stroke-width="3"/><path d="M30 16c0 6 4 6 4 10" stroke="#FFC928" stroke-width="4" fill="none" stroke-linecap="round"/>',
  dust: '<path d="M10 18l6-8h16l6 8-14 22z" fill="#9BEAFF" stroke="#1F86D6" stroke-width="3" stroke-linejoin="round"/><path d="M10 18h28M16 10l4 8 4 22M32 10l-4 8-4 22" stroke="#1F86D6" stroke-width="2" fill="none"/>',
  star: '<path d="M24 5l5.6 12 13 1.5-9.7 8.8 2.7 12.9L24 33.8 12.4 40.2l2.7-12.9-9.7-8.8 13-1.5z" fill="#FFD24A" stroke="#B07800" stroke-width="3" stroke-linejoin="round"/>',
  rainbow: '<rect x="17" y="14" width="14" height="28" rx="4" fill="#fff" stroke="#3B6A92" stroke-width="3"/><rect x="20" y="8" width="8" height="6" fill="#3B6A92"/><path d="M8 12a16 16 0 0 1 10-6" stroke="#FF4F8B" stroke-width="3" fill="none"/><path d="M6 18a20 20 0 0 1 8-10" stroke="#FFD24A" stroke-width="3" fill="none"/><path d="M5 24a24 24 0 0 1 5-12" stroke="#22D3FF" stroke-width="3" fill="none"/>'
};
const icon = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[k] || ICON.lucky}</svg>`;
// loot drop rules: never over an open window, during a cutscene or the subway ride; from Auto-Invest only Rare and
// better items get the animation (common ones just bump the Items badge), and at most one every 25 seconds
const lootQ = []; let lootOn = false, lootLast = -99;
function itemGot(item, manual) {
  const R = itemRar(item), quiet = cur || cine || app.classList.contains('riding') || (!manual && (R < 1 || clock - lootLast < 25));
  if (quiet) { bumpItems(); if (!cur && !cine) { st.feed.unshift([RARC[R] === '#FFFFFF' ? '#7EE33E' : RARC[R], '+1 ' + ITEMS[item][0]]); st.feed.length = Math.min(st.feed.length, 3); drawFeed() } return }
  lootLast = clock; if (manual) dropPackage(item); lootFx(item)
}
function bumpItems() { const b = $('#bdi'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump') }
function lootFx(item) { if (lootOn) { if (lootQ.length < 1) lootQ.push(item); return } if (cur) { bumpItems(); return } lootOn = true;
  const R = itemRar(item), big = R >= 2, c = RARC[R] === '#FFFFFF' ? '#7EE33E' : RARC[R], d = document.createElement('div'); d.className = 'loot' + (big ? ' big' : ''); d.style.setProperty('--rc', c);
  const ib = $('[data-open=items]').getBoundingClientRect(); if (big) { d.style.left = '50%'; d.style.top = '44%' } else { d.style.left = (ib.right + 92) + 'px'; d.style.top = Math.max(110, ib.top + ib.height / 2 + 20) + 'px' }
  d.innerHTML = `<div class="rays"></div><div class="box"><div class="bod"></div><div class="rib"></div><div class="lid"></div></div><div class="itm">${icon(item)}</div><div class="nm"><small>${RARN[R].toUpperCase()}</small>${esc(ITEMS[item][0])}</div>`;
  $('#fxl').appendChild(d); setTimeout(() => SFX.loot(R), 800); if (big) setTimeout(confetti, 900);
  setTimeout(() => { if (!cur) { const it = d.querySelector('.itm').getBoundingClientRect(); const f = hudFly('item', icon(item), it.left + it.width / 2, it.top + it.height / 2, $('[data-open=items]'), 0, .45); f.style.setProperty('--rc', c) } d.style.transition = 'opacity .25s'; d.style.opacity = '0'; setTimeout(bumpItems, 800) }, big ? 2000 : 1600);
  setTimeout(() => { d.remove(); lootOn = false; if (lootQ.length && !cur) lootFx(lootQ.shift()); else lootQ.length = 0 }, big ? 2300 : 1900);
}
function hideLoot() { document.querySelectorAll('#fxl .loot, #fxl .fly.item').forEach(e => e.remove()); lootOn = false; lootQ.length = 0 }

/* ---------- deal reveal: briefcase drops, locks click, the chart arrow rises ---------- */
const revQ = [];
function queueReveal(r) { if (busy || cine) { revQ.push(r); if (revQ.length > 6) { let wi = 0; revQ.forEach((x, i) => { if (x.best.u.t < revQ[wi].best.u.t) wi = i }); releaseDesk(revQ.splice(wi, 1)[0].deskI) } return } reveal(r) }
function nextReveal() { busy = false; if (revQ.length && !cine) reveal(revQ.shift()) }
function reveal(r) {
  const { u, m, isNew } = r.best, TT = TIERS[u.t], L = TT.l; SFX.pling(u.t);
  if (!ok3d) { showCard(u, m, isNew); releaseDesk(r.deskI); return }
  busy = true; const col = new T.Color(TT.c); if (u.t >= 7) showBan(u);
  const vault = u.t === 7, box = vault ? vaultG : brief; if (vault) { brief.visible = false; vaultG.visible = true; vaultDoor.rotation.y = 0 }
  const drop = .32; box.position.y = 3.4; anim(tt => { const p = Math.min(1, tt / drop); box.position.y = 1.39 + (1 - easeOutBounce(p)) * 2; if (p >= 1) { SFX.drop(); return false } });
  chartIn(); if (r.all.length > 1) miniCases(r.all.filter(e => e !== r.best));
  const H = TT.h, n = Math.max(4, Math.round(Math.min(H, 10) * 1.6)), pts = [];
  for (let i = 0; i <= n; i++) { const p = i / n, y = 1.75 + p * H, zz = Math.min(1, (p * H) / 3) * 2.6, x = (i > 0 && i < n) ? (i % 2 ? .32 : -.18) : 0; const [wx, wz] = toW(myPlot, x, TABLE_Z + zz); pts.push(new T.Vector3(wx, y, wz)) }
  const path = new T.CurvePath(); for (let i = 0; i < n; i++) path.add(new T.LineCurve3(pts[i], pts[i + 1]));
  const segs = n * 10, rad = 8, geo = new T.TubeGeometry(path, segs, H > 10 ? .24 : .13, rad, false), mt = new T.MeshBasicMaterial({ color: col, transparent: true, toneMapped: false });
  mt.color.multiplyScalar(L >= 1 ? 1.6 : 1.1);
  const tube = new T.Mesh(geo, mt); S.add(tube); geo.setDrawRange(0, 0);
  const head = new T.Mesh(new T.ConeGeometry(H > 10 ? .6 : .32, H > 10 ? 1.4 : .62, 12), mt); S.add(head);
  const dur = [.3, .7, 1.15, 2.1, 2.4][L], hold = [.4, .8, 1.2, 1.8, 2.2][L], t0 = drop + .14; let fired = false, broke = false; const up = new T.Vector3(0, 1, 0);
  anim(tt => { if (tt < drop) return; const q = easeOutBack(Math.min(1, (tt - drop) / .2)); if (vault) vaultDoor.rotation.y = -1.9 * q; else lid.rotation.x = -1.9 * q; if (tt - drop < .02) SFX.deal(); return tt < drop + .2 });
  anim(tt => {
    if (tt < t0) return; const p = Math.min(1, (tt - t0) / dur), e = 1 - Math.pow(1 - p, 2);
    geo.setDrawRange(0, Math.floor(e * segs) * rad * 6);
    const tip = path.getPointAt(Math.max(.001, e)), tan = path.getTangentAt(Math.max(.001, e)); head.position.copy(tip); head.quaternion.setFromUnitVectors(up, tan.normalize());
    if (!broke && tip.y > CHART_TOP) { broke = true; chartBreak(tip, col) }
    if (L >= 3) lookY = Math.min(tip.y - P.y - 2.4, u.t === 9 ? 22 : 15) * .45;
    if (p >= 1 && !fired) {
      fired = true; showCard(u, m, isNew); burst(tip, L, col); if (L >= 2) { shake = .45; sparks(tip, col, 24) } if (u.t >= 7) SFX.fan(); jumpOut(r); if (r.item) itemGot(r.item, true)
      if (u.t === 8) divineFx(); if (u.t === 9) cosmicFx(tip); if (u.t === 10) app.classList.add('timestop'); if (u.t === 11) { app.classList.add('glitch'); SFX.glitch(); updStatue() }
    }
    if (tt > t0 + dur + hold) {
      const q = Math.min(1, (tt - t0 - dur - hold) / .35); mt.opacity = 1 - q;
      if (q >= 1) { S.remove(tube); S.remove(head); geo.dispose(); head.geometry.dispose(); mt.dispose(); lid.rotation.x = 0; lookY = 0; if (vault) { vaultG.visible = false; brief.visible = true } chartOut(); app.classList.remove('timestop', 'glitch'); nextReveal(); return false }
    }
  });
}
function miniCases(list) {
  const n = list.length, bm = mat(CASES[caseIdx()].col, { metalness: CASES[caseIdx()].met, roughness: .35 });
  list.forEach((e, i) => {
    const g = new T.Group(); g.position.set((i - (n - 1) / 2) * .9, 3, TABLE_Z + 2.2); myPlot.g.add(g);
    part(.6, .16, .4, bm, 0, 0, 0, g, { r: .04 }); const ld = new T.Group(); ld.position.set(0, .16, -.2); g.add(ld); part(.6, .05, .4, bm, 0, 0, .2, ld, { r: .03 });
    const TT = TIERS[e.u.t], h = Math.min(TT.h, 3.2) * .8, col = new T.Color(TT.c), mt = new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.3), transparent: true, toneMapped: false });
    const bar = new T.Mesh(new T.CylinderGeometry(.06, .06, 1, 8), mt); bar.scale.y = .001; g.add(bar); const tip = new T.Mesh(new T.ConeGeometry(.14, .3, 10), mt); tip.visible = false; g.add(tip);
    const dl = .1 + i * .03;
    anim(tt => {
      const p = clamp((tt - dl) / .3, 0, 1); g.position.y = .26 + (1 - easeOutBounce(p)) * 2.5; ld.rotation.x = -1.9 * easeOutBack(clamp((tt - dl - .32) / .2, 0, 1));
      const w = clamp((tt - dl - .45) / .45, 0, 1), e2 = 1 - Math.pow(1 - w, 2); bar.scale.y = Math.max(.001, h * e2); bar.position.y = .2 + h * e2 / 2; tip.visible = w > 0; tip.position.y = .32 + h * e2;
      if (w >= 1 && !g.userData.b) { g.userData.b = 1; if (e.u.t >= 4) sparks(tip.getWorldPosition(new T.Vector3()), col, 10) }
      if (tt > dl + 1.7) { const f = clamp((tt - dl - 1.7) / .3, 0, 1); mt.opacity = 1 - f; g.scale.setScalar(Math.max(.01, 1 - f)); if (f >= 1) { myPlot.g.remove(g); bar.geometry.dispose(); tip.geometry.dispose(); mt.dispose(); return false } }
    });
  });
}
// the new worker jumps out of the briefcase and runs to its desk
function jumpOut(r) {
  const i = r.deskI, [fx, fz] = toW(myPlot, 0, TABLE_Z), from = new T.Vector3(fx, 1.7, fz); let to;
  if (i >= 0 && deskSlots[i] && !deskSlots[i].fl) { const s = deskSlots[i], [wx, wz] = toW(myPlot, s.x, s.z - 1.2); to = new T.Vector3(wx, .3, wz) } else if (floorsFor(st.ipo) && deskKeys().indexOf(r.best.k) >= LOBBY_DESKS) { const [wx, wz] = toW(myPlot, 8.4, ELEV.z); to = new T.Vector3(wx, .3, wz) } else { const [wx, wz] = toW(myPlot, rnd(-1.5, 1.5), TABLE_Z + 3); to = new T.Vector3(wx, .3, wz) } // upstairs workers run to the elevator
  const av = workerAvatar(r.best.k); av.g.scale.setScalar(.35); av.g.position.copy(from); av.g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); S.add(av.g);
  anim((tt, dt) => { const p = Math.min(1, tt / .75); av.g.position.lerpVectors(from, to, p); av.g.position.y += Math.sin(p * Math.PI) * 2.2; av.g.scale.setScalar(lerp(.35, .95, p)); animAvatar(av, dt, 'air', 0, p < .5 ? 1 : -1); if (p >= 1) { S.remove(av.g); dust(to.x, .3, to.z, 5); releaseDesk(i); return false } })
}
function divineFx() {
  setFx('gold'); const [x, z] = toW(myPlot, 0, TABLE_Z), m = new T.MeshBasicMaterial({ color: 0xFFD24A, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const beam = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 140, 24, 1, true), m); beam.position.set(x, 70, z); S.add(beam);
  anim(tt => { m.opacity = .55 * (1 - tt / 10) * (.85 + Math.sin(tt * 8) * .15); beam.rotation.y += .01; if (tt > 10) { S.remove(beam); beam.geometry.dispose(); m.dispose(); if (fxMode === 'gold') setFx(null); return false } })
}
function cosmicFx(tip) {
  setFx('space'); showBanText('To the moon!'); const moon = new T.Mesh(new T.SphereGeometry(8, 32, 20), new T.MeshBasicMaterial({ map: TX.moon, fog: false })); moon.position.set(tip.x + 6, tip.y + 26, tip.z); S.add(moon);
  anim(tt => { moon.rotation.y += .003; if (tt > 7) { S.remove(moon); moon.geometry.dispose(); moon.material.dispose(); if (fxMode === 'space') setFx(null); return false } })
}

/* ---------- IPO: the bell rings, shares fly in, scaffolding goes up and the building grows ---------- */
function shot(px, py, pz, lx, ly, lz, drift) { cine.cp.set(px, py, pz); cine.lp.set(lx, ly, lz); cine.cut = true; cine.drift = drift || 0 }
function ipoCinematic(o) {
  revQ.forEach(r => releaseDesk(r.deskI)); revQ.length = 0;
  cine = { t: 0, o, cp: new T.Vector3(), lp: new T.Vector3(), cut: false, drift: 0, done: {} }; app.classList.add('cine');
  teleport({ x: BELL.x - 2, z: BELL.z, face: Math.PI / 2 }, true); shot(BELL.x - 12, 7.4, 8.5, BELL.x, 3, BELL.z, .4); walkers.forEach(w => { if (!w.still && !w.skate && !w.sit && !w.prom && Math.hypot(w.av.g.position.x - BELL.x + 4, w.av.g.position.z - 3) < 9) { w.av.g.position.x -= 14; w.tx = w.av.g.position.x; w.tz = w.av.g.position.z } });
  const T0 = o.moved ? 5.6 : 3.1, ev = (k, at, f) => { if (cine.t >= at && !cine.done[k]) { cine.done[k] = 1; f() } };
  let truck = null;
  anim((tt, dt) => {
    if (!cine) return false; cine.t = tt;
    ev('ring', .5, () => { pAv.wave = 1.6; ringBell(); SFX.bell() });
    ev('shares', 1.1, () => { showBanText('IPO ' + o.n + '! +' + o.n + ' share' + (o.n > 1 ? 's' : '') + ' for share upgrades'); const [sx, sy] = toScreen(new T.Vector3(BELL.x, 3.4, BELL.z)); for (let i = 0; i < Math.min(12, 2 + o.n * 2); i++) hudFly('share', 'IR', sx + rnd(-30, 30), sy + rnd(-20, 20), $('[data-open=upgrades]'), i * 70, .4) });
    ev('cut', 2.7, () => { teleport(myHome(), true); fadeFlash(); const [cx, cz] = toW(myPlot, 15, 9), [lx, lz] = toW(myPlot, 0, -20); shot(cx, 14 + floorsFor(st.ipo) * 1.2, cz, lx, 5 + floorsFor(st.ipo) * 1.8, lz, .3) });
    if (o.moved) {
      ev('truck', 3.0, () => { truck = buildTruck(); truck.position.set(-80, 0, PLOT_Z - 3.6); truck.rotation.y = Math.PI / 2; SFX.horn() });
      if (truck && tt < 5.3) { const p = clamp((tt - 3) / 2.2, 0, 1); truck.position.x = lerp(-80, myPlot.cx + 4, 1 - Math.pow(1 - p, 3)); truck.children.forEach(c => { if (c.userData.wheel) c.rotation.x += dt * 8 * (1 - p) }) }
      ev('move', 5.3, () => { fadeFlash(); SFX.whoosh(); buildYardG(); rebuildHugo(); showBanText('Moving day: welcome to ' + SIGNS[Math.min(st.ipo, 10)] + '!') });
    }
    ev('scaf', T0, () => { scaffold(true); SFX.build() });
    ev('grow', T0 + .9, () => { buildPlayerBuilding(); buildDesks(); buildDecor(); bldG.scale.y = .2; for (let i = 0; i < 10; i++) { const [x, z] = toW(myPlot, rnd(-11, 11), rnd(-30, -9)); dust(x, .3, z, 4) } });
    if (tt > T0 + .9 && tt < T0 + 2.6) bldG.scale.y = lerp(.2, 1, easeOutBack(clamp((tt - T0 - .9) / 1.5, 0, 1)));
    ev('unscaf', T0 + 2.7, () => { bldG.scale.y = 1; scaffold(false); SFX.fan(); confetti(); if (!o.moved) showBanText(SIGNS[Math.min(st.ipo, 10)] + ': ' + floorsFor(st.ipo) + ' floor' + (floorsFor(st.ipo) === 1 ? '' : 's') + ' now') });
    if (truck && tt > T0 + 2.8) { truck.position.x += dt * 14 * clamp(tt - T0 - 2.8, 0, 1) }
    if (tt > T0 + 3.8) { if (truck) { S.remove(truck) } cine = null; app.classList.remove('cine'); fadeFlash(); drawAll(); save(); nextReveal(); setTimeout(() => openPanel('ipodone'), 400); return false }
  });
}

/* ================= SKY AND TIME OF DAY ================= */
let fxMode = null, dayF = 1;
function setFx(m) { fxMode = m; applySky() }
const CC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
function applySky() {
  const mode = st.set.time; let d; if (mode === 'day') d = 1; else if (mode === 'night') d = 0; else { const s = Math.sin(st.tod * Math.PI * 2 - Math.PI / 2); d = clamp((s + .25) / .5, 0, 1) } dayF = d;
  // the sun walks from north-west (morning) to south-west (evening); low sun = long, warm shadows
  const dayP = mode === 'auto' ? clamp((st.tod - .22) / .56, 0, 1) : .2, az = 4.2 - dayP * 1.6, el = .45 + Math.sin(dayP * Math.PI) * .45;
  sunOff.set(Math.cos(az) * Math.cos(el) * 60, Math.sin(el) * 60, Math.sin(az) * Math.cos(el) * 60);
  const low = 1 - clamp((el - .45) / .45, 0, 1); // 1 = near the horizon
  let top = CC('#050B26', '#2E8FE6', d), mid = CC('#1B2C5E', '#9FD8F7', d), bot = CC('#2A3B6E', '#E9F6FF', d), haze = CC('#3B3F70', low > .5 ? '#FFD2A8' : '#FFE6CC', d);
  if (fxMode === 'gold') { top = new T.Color('#FF9A00'); mid = new T.Color('#FFE27A'); bot = new T.Color('#FFF6D6'); haze = new T.Color('#FFF0B0') }
  if (fxMode === 'space') { top = new T.Color('#01020C'); mid = new T.Color('#140F44'); bot = new T.Color('#2A1F6E'); haze = new T.Color('#2A1F6E') }
  if (!ok3d) return;
  const U = skyMat.uniforms; U.top.value.copy(top); U.mid.value.copy(mid); U.bot.value.copy(bot); U.haze.value.copy(haze); U.glow.value = fxMode === 'space' ? 0 : lerp(.12, 1, d);
  U.sunDir.value.copy(sunOff).normalize(); U.sunCol.value.copy(CC('#9FB6FF', low > .5 ? '#FFD9A8' : '#FFF1D6', d));
  S.fog.color.copy(mid.clone().lerp(haze, .35)); S.fog.near = fxMode === 'space' ? 200 : 70;
  hemi.intensity = lerp(.45, 1.05, d) * (fxMode === 'space' ? .6 : 1); hemi.color.copy(CC('#6C80C0', fxMode === 'gold' ? '#FFE6A0' : '#CFE7FF', d)); hemi.groundColor.copy(CC('#2A2A3A', '#8A7356', d));
  sun.intensity = lerp(.8, 3.9 - low * .5, d); sun.color.copy(CC('#9FB6FF', '#FFEBD0', d).lerp(new T.Color('#FFB36B'), low * .35 * d));
  fill.intensity = lerp(.12, .45, d);
  if (officeLight) officeLight.intensity = lerp(40, 24, d);
  const nt = 1 - d; if (poolMat) { poolMat.opacity = nt * .5; spillMat.opacity = nt * .45; haloMat.opacity = nt * .75; starMat.opacity = nt; headMat && (headMat.opacity = nt * .4); if (shopWinMat) shopWinMat.emissiveIntensity = nt * 1.1; moon.material.opacity = clamp(nt * 1.4 - .2, 0, 1); moon.position.copy(sunOff).normalize().multiplyScalar(-640); moon.position.y = Math.abs(moon.position.y) + 120 }
  envMats.forEach(m => m.envMapIntensity = lerp(.12, .9, d));
  emis.forEach(m => m.emissiveIntensity = (1 - d) * 1.15); lampMats.forEach(m => m.emissiveIntensity = (1 - d) * 3); neonMats.forEach(m => m.emissiveIntensity = lerp(1.6, .7, d));
  if (bloom) { bloom.strength = lerp(.5, .3, d); bloom.threshold = .92 }
  if (grade) { const G = grade.uniforms; G.sat.value = lerp(1.05, 1.16, d); G.con.value = lerp(1.1, 1.07, d); G.tint.value.set(lerp(.93, 1.02, d), lerp(.97, 1, d), lerp(1.08, .97, d)); if (fxMode === 'gold') G.tint.value.set(1.08, 1.02, .88) }
  R.toneMappingExposure = lerp(1.15, 1.05, d);
}
function hugoSays(t) { if (!hugoAv) return; hugoAv.wave = 1.4; hugoAv.mood = 'wow'; hugoAv.moodT = 1.5; if (t && st.tut >= TDONE) hugoPop(t, 6) }

/* ================= HUD ================= */
function toast(msg, cls) { const d = document.createElement('div'); d.className = 'toast ' + (cls || 'g'); d.textContent = msg; const t = $('#toasts'); t.appendChild(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), 2800) }
let cardT = 0, banT = 0, ipoTold = false, hugoT = 0, lastL = 0;
function showCard(u, m, isNew) { const TT = TIERS[u.t]; $('#card').style.setProperty('--rc', TT.c); $('#ct').textContent = 'IR:' + u.tk; $('#cn').textContent = TT.n; $('#cu').textContent = u.name; $('#ci').textContent = '+$' + fmt(u.inc * MUT[m].m) + '/s'; $('#cm').textContent = m ? MUT[m].n : ''; $('#cnew').hidden = !isNew; $('#card').classList.add('on'); cardT = 1.2 + TT.l * .7 }
function showBan(u) { const b = $('#ban'); b.textContent = u.t === 11 ? 'FIRST EVER: ' + u.name + '!' : TIERS[u.t].n.toUpperCase() + '! ' + u.name; b.classList.add('on'); banT = 2.4 + TIERS[u.t].l * .6 }
function showBanText(t) { const b = $('#ban'); b.textContent = t; b.classList.add('on'); banT = 3.5 }
function drawClovers() {
  $('#clovers').innerHTML = CLV.map(([id, lab, col, , mm]) => { const n = st.cl[id], on = st.armed === id; return `<button class="cl g" data-cl="${id}" style="--cc:${col}" aria-pressed="${on}" ${n ? '' : 'disabled'} aria-label="${lab}, ${n} left${on ? ', on the briefcase lock for the next deal' : ''}"><svg viewBox="0 0 18 20" width="20" height="22" aria-hidden="true"><g fill="${col}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g><path d="M9 9l5 10" stroke="${col}" stroke-width="2" stroke-linecap="round"/></svg>${n}</button>` }).join(''); drawGo(); if (ok3d) updSticker()
}
function drawGo() {
  const a = CLV.find(c => c[0] === st.armed), pr = $('#pr'), full = 364, pmax = 50 - 3 * st.up.pity;
  pr.setAttribute('stroke', a ? a[2] : '#A24CFF'); pr.setAttribute('stroke-dasharray', a ? full + ' ' + full : Math.round(full * clamp(1 - st.pity / pmax, 0, 1)) + ' ' + full);
  const tn = !st.tutEpic && st.deals < 15 ? 15 - st.deals : 0;
  $('#gs').textContent = a ? a[4] + ' luck' : st.luckyArmed ? '×10 luck' : tn ? 'Epic in ' + tn : st.pity > 0 ? 'Epic in ' + Math.max(0, st.pity) : 'Epic now!';
  $('#mx').textContent = '×' + (st.gp.mega ? 10 : 1 + st.up.multi); const au = $('#auto'); au.setAttribute('aria-pressed', !!(st.up.auto && st.autoOn)); au.disabled = !st.up.auto; au.title = st.up.auto ? '' : 'Unlock in Upgrades'
}
function drawFeed() { $('#feed').innerHTML = st.feed.slice(0, 3).reverse().map(([t, n]) => { const c = typeof t === 'number' ? TIERS[t].c : t, hi = typeof t !== 'number' || t >= 3; return `<div class="fd g"${hi ? ` style="box-shadow:0 0 0 1.5px ${c},0 3px 0 rgba(5,48,86,.2)"` : ''}><i style="background:${c}"></i><span>${esc(n)}</span></div>` }).join('') }
function drawNews() { if (ok3d) updNewsMarks(); const nw = $('#news'); nw.classList.toggle('up', !!(news && news.m > 1)); nw.classList.toggle('down', !!(news && news.m < 1)); $('#nw').textContent = news ? news.t : nextNews ? 'Insider: ' + nextNews[0] : 'Market calm' }
function drawBoosts() {
  const b = st.boost, L = []; if (b.coffee > 0) L.push(['Coffee ×2', b.coffee, '#8A5A2B']); if (b.energy > 0) L.push(['Speed ×2', b.energy, '#0EA5E0']); if (b.potion > 0) L.push(['Luck ×2', b.potion, '#A24CFF']); if (b.star > 0) L.push(['Server luck ×2', b.star, '#FFB000']); if (b.sl2 > 0) L.push(['Server luck ×2', b.sl2, '#FFB000']); if (b.sl5 > 0) L.push(['Server luck ×5', b.sl5, '#FFB000']); if (b.ny > 0) L.push(['New Year ×5 luck', b.ny, '#22D3FF']); if (b.umbrella > 0) L.push(['Umbrella', b.umbrella, '#FF4F8B']); if (b.crash > 0) L.push(['Crash ×0.75', b.crash, '#C21E5C']); if (rushOn()) L.push(['Rush ×10 luck', b.rush || 0, '#FFB000']); if (st.luckyArmed) L.push(['Lucky Deal', 0, '#3FB523']);
  const h = L.map(([n, t, c]) => `<div class="chip g" style="box-shadow:0 0 0 1.5px ${c},0 3px 0 rgba(5,48,86,.2)">${n}${t ? ' ' + fmtT(t) : ''}</div>`).join(''); const el = $('#boosts'); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h }
}
function drawEvent() {
  const e = $('#ev'); let h = '';
  if (tax) h = `<button class="pink sm" id="evtax">Tax inspector! Tap to send him away · ${Math.ceil(tax.left)}s</button>`;
  else if (crash) h = `<div class="g evbox">STOP THE CRASH · $${fmt(crash.got)} / $${fmt(crash.goal)} · ${fmtT(crash.left)}<span class="bar gn"><b style="width:${Math.min(100, crash.got / crash.goal * 100)}%"></b></span></div>`;
  else if (rushOn()) h = `<div class="gold evbox">WALL STREET RUSH · ×10 LUCK${st.boost.rush ? ' (' + fmtT(st.boost.rush) + ')' : ''}</div>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; const b = $('#evtax'); if (b) b.onclick = shooTax }
}
function drawStatic() { $('#sign').textContent = SIGNS[Math.min(st.ipo, 10)] + (curFloor ? ' · ' + floorName(curFloor) : ''); $('#lc').textContent = 'max ×' + luckCap(); app.classList.toggle('zones', !!st.set.zones); updVip() }
function drawAll() { drawClovers(); drawFeed(); drawNews(); drawBoosts(); drawStatic(); drawTut(); tickHud() }
function nextUp() { let b = null; UPG.forEach(u => { if (st.up[u.id] < u.max) { const c = cost(u); if (!b || c < b.c) b = { u, c } } }); return b }
function tickHud() {
  const inc = income(); $('#cv').textContent = '$' + fmt(st.cash); $('#cr').textContent = '+$' + fmt(inc) + '/s'; if (cur) $('#wcash').textContent = '$' + fmt(st.cash) + (cur === 'upgrades' && tab.up === 'shares' ? ' · ' + st.shares + ' shares' : '');
  const L = luckNow() * evMult(); $('#lv').textContent = 'LUCK ×' + (L < 100 ? L.toFixed(2) : fmt(L)); if (lastL && Math.abs(L - lastL) > 1e-6) { const lk = $('#luck'); lk.classList.remove('bump'); void lk.offsetWidth; lk.classList.add('bump'); if (L > lastL && !cur) toast('Luck ×' + lastL.toFixed(2) + ' → ×' + L.toFixed(2), 'lime') } lastL = L;
  const nu = nextUp(); $('#g1b').style.width = (nu ? Math.min(100, st.cash / nu.c * 100) : 100) + '%';
  const rq = ipoReq(), ready = st.cash >= rq; $('#g2').textContent = ready ? 'IPO READY!' : 'IPO ' + (st.ipo + 1); $('#g2b').style.width = Math.min(100, st.cash / rq * 100) + '%'; $('#g2v').textContent = ready ? 'TAP' : fmt(st.cash) + ' / ' + fmt(rq); $('#ipog').classList.toggle('ready', ready);
  if (ready && !ipoTold && st.tut >= TDONE) { ipoTold = true; hugoPop('$' + fmt(rq) + ' reached! Tap IPO: bigger office, you keep your team.', 7); SFX.fan() } if (!ready) ipoTold = false;
  $('#ixn').textContent = idxFound() + '/' + CORE.length;
  if (st.tut === 2 && st.cash >= 100) tutGo(3);
  let aff = 0; UPG.forEach(u => { if (st.up[u.id] < u.max && st.cash >= cost(u)) aff++ }); SUPG.forEach(u => { if (st.sup[u.id] < u.max && st.shares >= scost(u)) aff++ }); const bu = $('#bdu'); bu.hidden = !aff; bu.textContent = aff;
  let it = 0; Object.values(st.items).forEach(v => it += v); const bi = $('#bdi'); bi.hidden = !it; bi.textContent = it;
  let mg = 0; Object.keys(st.inv).forEach(k => { if (st.inv[k] >= 3 && parseK(k).s < 3 && !st.locks[k]) mg++ }); const bw = $('#bdw'); bw.hidden = !mg; bw.textContent = mg;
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
  { t: 'Workers find clovers by themselves. Rarer worker = more clovers!', next: 'Cool' },
  { seq: [['Daily gift: free stuff every day.', '[data-open=daily]'], ['Quests: 3 new ones every day.', '[data-open=quests]'], ['Ranks: beat everyone on the server!', '[data-open=ranks]'], ["You're ready, boss! Here's a lucky Horseshoe.", null]] }];
let tsub = 0, spotSel = '';
function tutGo(n) {
  if (n === 5 && st.best >= 4) n = 6; st.tut = n; tsub = 0; if (cur && TUT[n] && (TUT[n].next || TUT[n].seq)) closePanel();
  if (n === 1) { [4, 5, 9].forEach(id => addUnit(UNITS[id], 0)); syncDesks(); SFX.fan() }
  if (n === 6) { SFX.fan(); hugoAv && (hugoAv.wave = 1.5) }
  if (n === 7) { st.cl.g += 1; SFX.clover() }
  if (n === 8) practiceNews();
  if (n === TDONE) finishTut();
  drawTut(); drawClovers()
}
function finishTut() { if (!st.idx[4]) { [4, 5, 9].forEach(id => addUnit(UNITS[id], 0)); syncDesks() } checkAch(); if (st.charms.owned.horseshoe && !st.charms.eq.includes('horseshoe') && st.charms.eq.length < charmSlots()) st.charms.eq.push('horseshoe'); newsT = 120; $('#spot').hidden = true; drawAll(); setTimeout(() => { if (!st.visited) hugoPop('Take the SUBWAY to Wall Street: green globes in your yard!', 8) }, 2500) }
function tutStep() { const s = TUT[st.tut]; if (!s) return null; if (s.seq) { const q = s.seq[tsub]; return { t: q[0], at: q[1], next: tsub < 3 ? 'Next' : "Let's go!", show: true } } return { t: typeof s.t === 'function' ? s.t() : s.t, at: s.at ? s.at() : null, next: s.next } }
function drawTut() { if (st.tut >= TDONE) { $('#spot').hidden = true; if (hugoBang) hugoBang.visible = false; return } if (hugoBang) hugoBang.visible = true; spotTick(true) }
// every frame while the tutorial runs: keep the hole on the target, the hand and Hugo's line next to it
function spotTick(force) {
  const sp = $('#spot'); if (st.tut >= TDONE) { sp.hidden = true; return } if (cine || app.classList.contains('riding')) { sp.hidden = true; return }
  const s = tutStep(); if (!s) return; let sel = s.at, txt = s.t;
  if (sel && cur && !sel.startsWith('#wb')) { sel = '#wx'; txt = 'Close this window first.' }
  sp.hidden = false; $('#tipT').textContent = txt; const tb = $('#tipB'); tb.hidden = !s.next && st.tut < 3; $('#tipN').hidden = !s.next; $('#tipN').textContent = s.next || ''; $('#tipS').hidden = st.tut < 3;
  const el = sel && document.querySelector(sel), W = app.clientWidth, H = app.clientHeight;
  let r = null; if (el) { const b = el.getBoundingClientRect(); if (b.width > 0 && b.height > 0) r = b }
  if (sel !== spotSel) { spotSel = sel; if (el && sel.startsWith('#wb')) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
  sp.classList.toggle('nohole', !r); const hole = $('#hole'), hand = $('#hand'), tip = $('#tip'), pad = 8;
  const hx = r ? r.left - pad : W / 2, hy = r ? r.top - pad : H / 2, hw = r ? r.width + pad * 2 : 0, hh = r ? r.height + pad * 2 : 0;
  Object.assign(hole.style, { left: hx + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px', borderRadius: el && el.matches('#go,.orb') ? '50%' : '18px' });
  const blk = (id, x, y, w, h) => Object.assign($(id).style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
  const open = r && !s.show; // in "show" steps the button is only shown, not pressed
  if (open) { blk('#sbT', 0, 0, W, hy); blk('#sbB', 0, hy + hh, W, H - hy - hh); blk('#sbL', 0, hy, hx, hh); blk('#sbR', hx + hw, hy, W - hx - hw, hh) } else { blk('#sbT', 0, 0, W, H); blk('#sbB', 0, 0, 0, 0); blk('#sbL', 0, 0, 0, 0); blk('#sbR', 0, 0, 0, 0) }
  hand.style.display = r ? '' : 'none'; if (r) { hand.style.left = (hx + hw - 26) + 'px'; hand.style.top = (hy + hh - 18) + 'px' }
  const tw = tip.offsetWidth, th = tip.offsetHeight; let tx, ty;
  if (!r) { tx = (W - tw) / 2; ty = (H - th) / 2 } else { tx = clamp(hx + hw / 2 - tw / 2, 10, W - tw - 10); ty = hy + hh + 54 + th < H - 8 ? hy + hh + 50 : hy - th - 18; if (ty < 8) { ty = clamp(hy + hh / 2 - th / 2, 8, H - th - 8); tx = hx > W / 2 ? hx - tw - 24 : hx + hw + 24; tx = clamp(tx, 10, W - tw - 10) } }
  tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
}
function hugoPop(t, sec) { if (st.tut < TDONE) return; const h = $('#hugo'); h.hidden = false; h.style.animation = 'none'; void h.offsetWidth; h.style.animation = ''; $('#hugoT').textContent = t; hugoT = sec || 5 }
$('#tipN').addEventListener('click', () => { SFX.click(); if (st.tut === 1) tutGo(2); else if (st.tut === 9) tutGo(10); else if (st.tut === 10) { if (tsub < 3) { tsub++; drawTut() } else tutGo(TDONE) } });
$('#tipS').addEventListener('click', () => { if (st.tut < 1) tutGo(1); if (st.tut < 7) st.cl.g += 1; if (news && news.practice) news = null; tutGo(TDONE) });

/* ================= PANELS ================= */
const UI_ = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const UICON = { auto: UI_('<path d="M4 12a8 8 0 0 1 14-5l2 2"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M4 20v-5h5"/>'), luck: UI_('<circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="8" r="3.5"/><circle cx="8" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/>'), speed: UI_('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'), desks: UI_('<path d="M3 10h18"/><path d="M5 10v10M19 10v10"/><rect x="8" y="4" width="8" height="6" rx="1"/>'), multi: UI_('<rect x="3" y="11" width="8" height="7" rx="1"/><rect x="13" y="11" width="8" height="7" rx="1"/><rect x="8" y="4" width="8" height="6" rx="1"/>'), pity: UI_('<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'), item: UI_('<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"/>'), off: UI_('<path d="M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z"/>'), inc: UI_('<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'), clover: UI_('<circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="8" r="3.5"/><circle cx="8" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/>'), mut: UI_('<path d="M6 3h12l3 6-9 12L3 9z"/>'), start: UI_('<path d="M5 19L19 5"/><path d="M9 5h10v10"/>') };
let cur = null, tab = { ranks: 'deals', up: 'cash', idx: 'all', it: 'items' }, resetArm = false, awayHtml = '';
const TITLES = { ipodone: 'IPO complete', subway: 'Subway', elevator: 'Elevator', workers: 'Your team', upgrades: 'Upgrades', items: 'Items and charms', index: 'Index', ranks: 'Leaderboards', shop: 'Shop', daily: 'Daily reward', quests: 'Daily quests', settings: 'Settings', odds: 'Luck and odds', market: "Hugo's Hot Dogs & Deals", ipo: 'IPO bell', away: 'Welcome back', fs: 'Full screen' };
function openPanel(id) { if (cine) return; hideLoot(); cur = id; app.classList.add('panel'); $('#layer').hidden = false; $('#wt').textContent = TITLES[id]; render(id); tickHud(); SFX.click(); if (!TOUCH) setTimeout(() => $('#wx').focus(), 0) }
function closePanel() { cur = null; app.classList.remove('panel'); $('#layer').hidden = true; resetArm = false; cv.focus() }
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
    h = `<div class="bar2"><div class="stat"><small>Income</small><b>$${fmt(income())}/s</b></div><div class="stat"><small>Desks · room ${deskCap()}</small><b>${Math.min(st.desks.length, deskN())}/${deskN()}</b></div>${floorsFor(st.ipo) ? `<div class="stat"><small>Floors</small><b>${floorsFor(st.ipo) + 1}</b></div>` : ''}<div class="stat"><small>Team</small><b>${totalUnits()}/500</b></div><button class="btn lime" data-act="best">Place best</button></div>
  <p class="note">${SB.length ? 'Set bonus: ' + SB.join(' · ') : 'Tip: 5 workers of one sector at desks = +20% for that sector.'}${muts.length ? ' · Tap Gold, Diamond or Rainbow on a worker to use your items.' : ''}</p><div class="cards">` +
      (keysAll.map(k => { const { u, m, s } = parseK(k); const od = onDesk(k), n = st.inv[k], lk = !!st.locks[k], c = TIERS[u.t].c;
        return `<div class="card wk${od ? ' on' : ''}" style="--rc:${c}"><div class="wh"><b>IR:${u.tk}</b><span>${TIERS[u.t].n}</span></div><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><small>${m ? '<b class="mu m' + m + '">' + MUT[m].n + '</b> · ' : ''}$${fmt(eff(k))}/s · ×${n}${od ? ' · ' + od + ' at desk' + (od > 1 ? 's' : '') : ''}${ABIL[u.id] ? '<br>★ ' + ABIL[u.id][0] : ''}</small>
        <div class="cb">${n >= 3 && s < 3 && !lk ? `<button class="btn gold sm" data-act="merge" data-k="${k}">Merge 3</button>` : ''}${muts.filter(x => x[1] > m).map(x => `<button class="btn aqua sm" data-act="mut" data-k="${k}" data-i="${x[0]}" data-to="${x[1]}">${x[2]}</button>`).join('')}<button class="btn g sm" data-act="lock" data-k="${k}" aria-pressed="${lk}" aria-label="${lk ? 'Unlock' : 'Lock'}">${lk ? '🔒' : '🔓'}</button>${!lk ? `<button class="btn g sm" data-act="sell" data-k="${k}">Sell $${fmt(eff(k) * 60 * mult())}</button>` : ''}</div></div>` }).join('') || '<p>No workers yet. Press INVEST!</p>') + '</div>'
  }
  if (id === 'upgrades') {
    h = tabsH('up', [['cash', 'Money'], ['shares', 'Shares (' + st.shares + ')']]);
    const card = (u, l, c, btn) => `<div class="card up"><div class="ch"><span class="uic">${UICON[u.id] || UICON.luck}</span><div><h3>${u.n}</h3><small>${u.d(l)}</small></div></div>${u.max > 1 ? `<div class="lvl"><b style="width:${Math.min(100, l / u.max * 100)}%"></b><span>${Math.min(l, u.max)}/${u.max}</span></div>` : ''}${btn}</div>`;
    if (tab.up === 'cash') h += `<p class="note">Prices grow every level, ×${IPO_PRICE} after each IPO.</p><div class="cards">` + UPG.map(u => { const l = st.up[u.id], mx = l >= u.max, c = cost(u); return card(u, l, c, mx ? `<span class="btn g dis">${u.id === 'desks' && st.ipo < 10 ? 'FULL' : 'MAX'}</span>` : `<button class="btn lime" data-act="up" data-id="${u.id}" data-cost="${c}">$${fmt(c)}</button>`) }).join('') + '</div>';
    else h += `<p class="note">Shares come from IPOs. Share upgrades stay forever.</p><div class="cards">` + SUPG.map(u => { const l = st.sup[u.id], mx = l >= u.max, c = scost(u); return card(u, l, c, mx ? '<span class="btn g dis">MAX</span>' : `<button class="btn gold" data-act="sup" data-id="${u.id}" data-cur="sh" data-cost="${c}">${c} share${c > 1 ? 's' : ''}</button>`) }).join('') + '</div>'
  }
  if (id === 'items') {
    h = tabsH('it', [['items', 'Items'], ['charms', 'Charms'], ['clovers', 'Clovers'], ['craft', 'Workshop']]);
    if (tab.it === 'items') h += '<div class="cards">' + Object.keys(ITEMS).map(k => { const n = st.items[k], rc = RARC[itemRar(k)] === '#FFFFFF' ? '#BFE3F5' : RARC[itemRar(k)]; return `<div class="card${n ? '' : ' off'}"><div class="ch"><span class="itc" style="--rc:${rc}">${icon(k)}</span><div><h3>${ITEMS[k][0]} <span class="cnt">×${n}</span></h3><small>${ITEMS[k][1]}</small></div></div><button class="btn aqua" data-act="use" data-id="${k}" ${n ? '' : 'disabled'}>${k === 'lucky' ? (st.luckyArmed ? 'Put away' : 'Get ready') : ['paint', 'dust', 'rainbow'].includes(k) ? 'Pick a worker' : 'Use'}</button></div>` }).join('') + `</div><p class="note">Drop odds: ${(() => { let tot = 0; DROPS.forEach(d => tot += d[1]); return DROPS.map(d => ITEMS[d[0]][0] + ' ' + (d[1] / tot * 100).toFixed(1) + '%').join(', ') })()}.</p>`;
    if (tab.it === 'charms') h += `<p class="note">${charmSlots()} slot${charmSlots() > 1 ? 's' : ''} (one more at IPO 3). Charms and decor stay after an IPO.</p><div class="cards">` + Object.keys(CHARMS).map(k => { const c = CHARMS[k], own = st.charms.owned[k], on = st.charms.eq.includes(k); return `<div class="card${own ? '' : ' off'}"><h3>${c[0]}</h3><small>${c[1]}${own ? '' : ' · not found yet'}</small>${own ? `<button class="btn ${on ? 'lime' : 'g'}" data-act="charm" data-id="${k}" aria-pressed="${on}">${on ? 'Equipped' : 'Equip'}</button>` : ''}</div>` }).join('') + Object.keys(DECOR).map(k => `<div class="card${st.decor[k] ? '' : ' off'}"><h3>${DECOR[k][0]}</h3><small>Office decor · ${DECOR[k][1]}${st.decor[k] ? ' · in your office' : ' · not found yet'}</small></div>`).join('') + '</div>';
    if (tab.it === 'clovers') h += `<p class="note">Workers at desks find clovers on their own, rarer ones more often. Tap a clover next to your luck to use it. Clovers stay after an IPO.</p><div class="cards">` + CLV.map(c => `<div class="card"><div class="ch"><span class="itc" style="--rc:${c[2]}"><svg viewBox="0 0 18 20"><g fill="${c[2]}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g></svg></span><div><h3>${c[1]} <span class="cnt">×${st.cl[c[0]]}</span></h3><small>${c[4]} luck for one deal, above the cap</small></div></div></div>`).join('') + '</div>';
    if (tab.it === 'craft') h += '<div class="cards">' + [['10 Lucky Deals', '1 Green clover', st.items.lucky >= 10], ['10 Green clovers', '1 Golden clover', st.cl.g >= 10], ['10 Golden clovers', '1 Diamond clover', st.cl.o >= 10], ['3 Gold Paint', '1 Diamond Dust', st.items.paint >= 3], ['5 Diamond Dust', '1 Rainbow Spray', st.items.dust >= 5]].map(([a, b, ok], i) => `<div class="card${ok ? '' : ' off'}"><h3>${a}</h3><small>→ ${b}</small><button class="btn lime" data-act="craft" data-i="${i}" ${ok ? '' : 'disabled'}>Craft</button></div>`).join('') + '</div>';
  }
  if (id === 'index') {
    const done = idxTiers(); h = tabsH('idx', [['all', 'Workers'], ['season', 'Seasonal'], ['ach', 'Achievements']]);
    if (tab.idx === 'all') h += `<div class="row"><div class="grow"><small>Found</small><div class="big">${idxFound()} / ${CORE.length}</div></div><div class="grow"><small>Full rarities</small><div class="big">${done} (luck +${done * 5}%)</div></div></div><div class="grid">` + CORE.map(u => st.idx[u.id] ? `<div class="ix" style="--rc:${TIERS[u.t].c}"><b>${esc(u.name)}</b><small>IR:${u.tk} · ${TIERS[u.t].n}<br>$${fmt(u.inc)} / s · ${u.sec}${ABIL[u.id] ? '<br>' + ABIL[u.id][0] : ''}</small></div>` : `<div class="ix no" style="--rc:${TIERS[u.t].c}"><b>????</b><small>${TIERS[u.t].n}</small></div>`).join('') + '</div>';
    if (tab.idx === 'season') h += `<p class="note">Seasonal workers are only in briefcases during their month and come back every year. They give no luck bonus, so missing one costs you nothing.</p><div class="grid">` + UNITS.filter(u => u.season).map(u => `<div class="ix${st.idx[u.id] ? '' : ' no'}" style="--rc:${TIERS[u.t].c}"><b>${st.idx[u.id] ? esc(u.name) : '????'}</b><small>${TIERS[u.t].n} · ${['', 'January', 'February', 'March', 'April', 'May', 'June', 'July and August', 'August', 'September', 'October', 'November', 'December'][u.season]}${inSeason(u) ? ' · in briefcases now' : ''}</small></div>`).join('') + '</div>';
    if (tab.idx === 'ach') h += `<p class="note">Pick a title to show above your head. Auras from Immortal, Megacorp Boss and Complete glow around you.</p>` + st.xtitles.map(t => `<div class="row"><div class="grow"><h3>${esc(t)}</h3><small>Shop title</small></div><button class="btn ${st.title === t ? 'lime' : 'g'}" data-act="title" data-t="${esc(t)}">${st.title === t ? 'Shown' : 'Show title'}</button></div>`).join('') + ACH.map(a => { const got = st.ach[a[0]], au = AURAS[a[0]]; return `<div class="row"${got ? '' : ' style="opacity:.6"'}><div class="grow"><h3>${a[1]}</h3><small>${a[2]} · Reward: ${a[5]}</small></div>${got ? `<div class="acts">${au ? `<button class="btn ${st.aura === a[0] ? 'lime' : 'g'}" data-act="aura" data-t="${a[0]}">${st.aura === a[0] ? 'Aura on' : 'Show aura'}</button>` : ''}<button class="btn ${st.title === a[1] ? 'lime' : 'g'}" data-act="title" data-t="${esc(a[1])}">${st.title === a[1] ? 'Shown' : 'Show title'}</button></div>` : '<span class="note">Locked</span>'}</div>` }).join('')
  }
  if (id === 'ranks') {
    const { rows, ix } = rankRows(tab.ranks);
    h = tabsH('ranks', [['deals', 'Most deals'], ['rare', 'Rarest worker'], ['rich', 'Richest'], ['time', 'Playtime']]) + `<p class="note">Server board${tab.ranks === 'rare' ? ', sorted by rarity, then mutation' : ''}. Other names are sample players in this prototype; the global top 100 (all time and weekly) needs Roblox servers.</p>` +
      rows.map((r, i) => `<div class="row"${r[0] === 'You' ? ' style="box-shadow:0 0 0 2.5px var(--aqua)"' : ''}><b class="f" style="width:28px;font-size:20px">${i + 1}</b><div class="grow"><h3>${esc(r[0])}</h3></div><b class="f" style="font-size:17px">${rankVal(r, ix)}</b></div>`).join('')
  }
  if (id === 'shop') { const cardS = p => { const on = p[4] === 'pass' ? !!st.gp[p[0]] : p[4] === 'once' ? st.starter : false; return `<div class="card sh${on ? ' own' : ''}"><div class="ch"><div><h3>${esc(p[1])}</h3><small>${esc(p[2])}</small></div><span class="rbx">${p[3]} R$</span></div><button class="btn ${on ? 'lime' : 'pink'}" data-act="buyr" data-id="${p[0]}" ${p[4] === 'once' && on ? 'disabled' : ''}>${on ? (p[4] === 'pass' ? 'Owned · tap to remove' : 'Owned') : 'Test it free'}</button></div>` };
    h = `<p class="note">Prototype: every purchase can be tested for free.</p>` + H3('Gamepasses') + '<div class="cards">' + SHOPP.filter(p => p[4] === 'pass').map(cardS).join('') + '</div>' + H3('Boosts and packs') + '<div class="cards">' + SHOPP.filter(p => p[4] !== 'pass').map(cardS).join('') + '</div>' }
  if (id === 'daily') { const can = st.daily.last !== today(); h = `<div class="days">${DAILY.map((d, i) => `<div class="${i === st.daily.day ? 'now' : i < st.daily.day ? 'done' : ''}"><b>Day ${i + 1}</b>${d[0]}</div>`).join('')}</div><p class="note">Missing a day only pauses your streak.</p><button class="btn lime" data-act="daily" ${can ? '' : 'disabled'}>${can ? 'Claim day ' + (st.daily.day + 1) : 'Come back tomorrow'}</button>` }
  if (id === 'quests') h = st.q.list.map((qi, j) => { const q = QPOOL[qi], v = qVal(qi), done = v >= q[2]; return `<div class="row"><div class="grow"><h3>${q[1]}</h3><small>${q[0] === 'earn' ? (done ? 'Done' : '$' + fmt(st.q.prog.earnAmt || 0) + ' / $' + fmt(st.q.earn0)) : v + ' / ' + q[2]} · Reward: ${q[4]}</small><span class="bar gn" style="display:block;margin-top:6px"><b style="width:${q[0] === 'earn' ? Math.min(100, (st.q.prog.earnAmt || 0) / st.q.earn0 * 100) : v / q[2] * 100}%"></b></span></div><button class="btn lime" data-act="quest" data-i="${j}" ${done && !st.q.got[j] ? '' : 'disabled'}>${st.q.got[j] ? 'Claimed' : 'Claim'}</button></div>` }).join('') + `<div class="row"><div class="grow"><h3>All three done</h3><small>Bonus: 1 Green clover</small></div><button class="btn lime" data-act="qbonus" ${st.q.got.every(Boolean) && st.q.got.length === 3 && !st.q.bonus ? '' : 'disabled'}>${st.q.bonus ? 'Claimed' : 'Claim'}</button></div><p class="note">New quests every day.</p>`;
  if (id === 'odds') { const L = luckNow() * evMult(), o = odds(L); h = `<div class="row"><div class="grow"><small>Your luck</small><div class="big">×${L < 100 ? L.toFixed(2) : fmt(L)}</div><small>${CASES[caseIdx()].n} briefcase, cap ×${luckCap()}. Clovers, server luck and events go above the cap.</small></div></div>` + [...Array(11)].map((_, i) => 11 - i).map(t => `<div class="row" style="padding:8px 12px"><span class="sw3" style="background:${TIERS[t].c}"></span><div class="grow"><h3 style="font-size:16px">${TIERS[t].n}</h3></div><b>${(o[t] * 100) < .0001 ? (o[t] * 100).toExponential(1) : (o[t] * 100).toFixed(o[t] < .01 ? 5 : 2)}%</b></div>`).join('') + `<p class="note">Odds add up to 100% and update live with boosts.</p>` }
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
  <div class="row"><div class="grow"><h3>Add things</h3></div><div class="acts"><button class="btn lime" data-act="cheat" data-v="m">+$1M</button><button class="btn lime" data-act="cheat" data-v="c">+3 clovers</button><button class="btn lime" data-act="cheat" data-v="i">+1 of each item</button></div></div>
  <div class="row"><div class="grow"><h3>Add things</h3></div><div class="acts"><button class="btn lime" data-act="cheat" data-v="ipo">Money for the next IPO</button></div></div>
  <div class="row"><div class="grow"><h3>Start an event now</h3></div><div class="acts"><button class="btn gold" data-act="cheat" data-v="rush">Wall Street Rush</button><button class="btn gold" data-act="cheat" data-v="crash">Big crash</button><button class="btn gold" data-act="cheat" data-v="tax">Tax inspector</button><button class="btn gold" data-act="cheat" data-v="news">Market news</button><button class="btn gold" data-act="cheat" data-v="ny">New Year ball drop (20 s)</button></div></div>
  <div class="row"><div class="grow"><h3>Start over</h3><small>Deletes your progress in this browser</small></div><button class="btn pink" data-act="reset">${resetArm ? 'Press again to confirm' : 'Reset'}</button></div>`
  }
  if (id === 'market') h = `<p class="note">New stock every 5 minutes, six slots, each one once per player. You see what you buy. Prices are seconds of your income. Next restock in ${fmtT(marketT)}.</p>` + market.map((o, i) => { const [nm, ds] = marketName(o.id); const c = Math.max(50, Math.ceil(baseIncome() * o.sec)); const owned = (o.id.startsWith('c:') && st.charms.owned[o.id.slice(2)]) || (o.id.startsWith('d:') && st.decor[o.id.slice(2)]); return `<div class="row"><div class="grow"><h3>${nm}</h3><small>${ds}</small></div>${o.sold ? '<span class="note">Sold</span>' : owned ? '<span class="note">Already yours</span>' : `<button class="btn lime" data-act="buym" data-i="${i}" data-cost="${c}">$${fmt(c)}</button>`}</div>` }).join('');
  if (id === 'market') { let tot = 0; MARKET.forEach(m => tot += m[1]); h += `<p class="note">Odds per slot: ${MARKET.map(m => marketName(m[0])[0] + ' ' + (m[1] / tot * 100).toFixed(1) + '%').join(', ')}.</p>` }
  if (id === 'ipo') { const rq = ipoReq(), ok = st.cash >= rq, nc = CASES.find(c => c.at === st.ipo + 1), lost = lostItems(), nl = SIGNS[Math.min(st.ipo + 1, 10)], mv = nl !== SIGNS[Math.min(st.ipo, 10)];
    h = `<div class="row"><div class="grow"><small>IPO ${st.ipo + 1} needs</small><div class="big">$${fmt(rq)}</div><span class="bar gn" style="display:block;margin:6px 0"><b style="width:${Math.min(100, st.cash / rq * 100)}%"></b></span><small>You have $${fmt(st.cash)}${ok ? '' : ' · about ' + fmtH(Math.max(0, rq - st.cash) / Math.max(1, income())) + ' at your income'}</small></div></div>
  <div class="row"><div class="grow"><h3>You get</h3><small>+${st.ipo + 1} share${st.ipo ? 's' : ''} for share upgrades, ${mv ? 'the move to ' + nl + ' with a new office inside' : 'a bigger building with more floors'}${nc ? ', the ' + nc.n + ' briefcase (luck ×' + nc.b + ', cap ×' + nc.cap + ')' : ''}${st.ipo + 1 === 3 ? ', a second charm slot' : ''}</small></div></div>
  <div class="kv"><div class="row"><div class="grow"><h3>You keep</h3><small>All workers with mutations and stars, all clovers, charms and decor, shares and share upgrades, briefcase tier, building, index, achievements, leaderboard values</small></div></div><div class="row"><div class="grow"><h3>You lose</h3><small>Money, all money upgrades (desks and Auto-Invest too), consumable items. New upgrade prices ×${IPO_PRICE}</small></div></div></div>
  ${lost.length ? `<div class="row" style="box-shadow:0 0 0 2.5px var(--pink)"><div class="grow"><h3>These items will be lost</h3><small>${lost.join(', ')}. Use them now?</small></div><button class="btn aqua" data-act="goitems">Open items</button></div>` : ''}
  <p class="note">After the IPO: 5 desks, your start capital from share upgrades, and your best workers sit down on their own.</p>
  <button class="btn gold" data-act="ipo" ${ok ? '' : 'disabled'}>${ok ? 'Ring the bell' : 'Not enough money yet'}</button>` }
  if (id === 'subway') h = `<p class="note">Every plot has a stop. Pick where to ride.</p>` + SUBWAY.slice().sort((a, b) => (b.id === 'plaza') - (a.id === 'plaza') || (b.me - a.me)).map(d => { const here = Math.hypot(P.x - d.x, P.z - d.z) < 6; return `<div class="row"><div class="grow"><h3>${esc(d.name)}</h3><small>${d.id === 'plaza' ? 'The Exchange, IPO bell, leaderboards, hot dog stand' : d.me ? 'Your desks and the deal briefcase' : 'Visit another office'}</small></div>${here ? '<span class="note">You are here</span>' : `<button class="btn ${d.id === 'plaza' ? 'gold' : d.me ? 'lime' : 'aqua'}" data-act="ride" data-id="${d.id}">Ride</button>`}</div>` }).join('');
  if (id === 'elevator') { const nf = floorsFor(st.ipo); h = `<p class="note">Your best workers sit in the lobby, the next ones go upstairs. Deals open in the lobby.</p>`;
    for (let f = nf; f >= 0; f--) { const d = floorDesks(f); let b = null; for (let i = d.a; i < d.a + d.used; i++) { const u = parseK(st.desks[i]).u; if (!b || u.t > b.t) b = u }
      h += `<div class="row"><div class="grow"><h3>${floorName(f)}</h3><small>${d.own ? d.used + ' of ' + d.own + ' desks taken' + (d.own < d.tot ? ' · ' + (d.tot - d.own) + ' more to buy' : '') : d.tot + ' desks to buy in Upgrades'}${b ? ' · best: <b style="color:' + (b.t <= 1 ? '#5E6B7A' : TIERS[b.t].c) + '">' + esc(b.name) + '</b>' : ''}</small></div>${f === curFloor ? '<span class="note">You are here</span>' : `<button class="btn ${f ? 'aqua' : 'lime'}" data-act="floor" data-f="${f}">Go</button>`}</div>` }
    const nx = floorsFor(st.ipo + 1); if (st.ipo < 10 && nx > nf) h += `<p class="note">Next IPO: ${nx} floors, room for ${deskCap(st.ipo + 1)} desks.</p>` }
  if (id === 'away') h = awayHtml; if (id === 'ipodone') h = ipoDoneHtml;
  if (id === 'fs') h = `<p>This browser doesn't let web pages go full screen. iPhones and many in-app browsers block it.</p><div class="row"><div class="grow"><h3>On iPhone</h3><small>Turn the phone sideways. For the real thing, open the page in Safari, tap Share, then Add to Home Screen, and start it from the new icon.</small></div></div><div class="row"><div class="grow"><h3>On a computer, Android or iPad</h3><small>Open the page in its own browser tab and press the full screen button again.</small></div></div><p class="note">The finished game runs full screen in the Roblox app.</p><button class="btn lime" data-act="close">Back to the game</button>`;
  wb.innerHTML = h; wb.scrollTop = sc;
  const on = (sid, f) => { const el = $('#' + sid); if (el) el.onchange = e => f(e.target.value) };
  on('sa', v => st.set.anim = +v); on('stime', v => { st.set.time = v; applySky() }); on('spv', v => st.set.preview = +v); on('sgfx', v => { st.set.gfx = v; setupPost(); applySky() });
  ['smus', 'ssfx'].forEach(sid => { const el = $('#' + sid); if (el) el.oninput = e => { st.set[sid === 'smus' ? 'mus' : 'sfx'] = e.target.value / 100; startMusic(); setVol() } });
  refreshCosts();
}
$('#wb').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
  if (a === 'up') buyUp(b.dataset.id); if (a === 'sup') buySup(b.dataset.id); if (a === 'use') useItem(b.dataset.id);
  if (a === 'best') { bestPlace(true); if (news && news.m !== 1) qProg('news', 1); SFX.coin(); toast('Best workers placed'); render('workers'); if (st.tut === 4) tutGo(5); if (st.tut === 8 && news && news.practice) { news = null; drawNews(); updNewsMarks(); tutGo(9) } }
  if (a === 'merge') { merge(b.dataset.k); render('workers') } if (a === 'sell') { sell(b.dataset.k); render('workers') }
  if (a === 'lock') { const k = b.dataset.k; if (st.locks[k]) delete st.locks[k]; else st.locks[k] = true; SFX.click(); render('workers') }
  if (a === 'mut') { mutate(b.dataset.k, b.dataset.i, +b.dataset.to); render('workers') }
  if (a === 'craft') craft(+b.dataset.i); if (a === 'charm') equipCharm(b.dataset.id);
  if (a === 'tab') { tab[b.dataset.g] = b.dataset.t; render(cur) }
  if (a === 'title') { st.title = b.dataset.t; updTag(); render('index') }
  if (a === 'daily') { grant(DAILY[st.daily.day][1]); toast('Claimed: ' + DAILY[st.daily.day][0], 'lime'); st.daily.day = (st.daily.day + 1) % 7; st.daily.last = today(); SFX.coin(); drawAll(); render('daily') }
  if (a === 'quest') { const j = +b.dataset.i; st.q.got[j] = true; grant(QPOOL[st.q.list[j]][3]); SFX.coin(); drawAll(); render('quests') }
  if (a === 'qbonus') { st.q.bonus = true; st.cl.g++; SFX.clover(); drawAll(); render('quests') }
  if (a === 'set') { st.set[b.dataset.k] = !st.set[b.dataset.k]; drawStatic(); render('settings') }
  if (a === 'asell') { const t = +b.dataset.t; st.autoSell[t] = !st.autoSell[t]; render('settings') }
  if (a === 'cheat') { const v = b.dataset.v; if (v === 'm') st.cash += 1e6; if (v === 'c') st.cl.g += 3; if (v === 'i') Object.keys(st.items).forEach(k => st.items[k]++); if (v === 'rush') st.boost.rush = 180; if (v === 'crash') crashT = 0; if (v === 'tax') taxT = 0; if (v === 'news') { if (news) news.left = 0; newsT = 0; if (st.tut < TDONE) { toast('Market news starts after the tutorial'); } } if (v === 'ipo') st.cash = Math.max(st.cash, ipoReq()); if (v === 'ny') { nyTest = 20; drawStage() } SFX.coin(); drawAll(); if (['crash', 'tax', 'news', 'rush', 'ny'].includes(v)) closePanel() }
  if (a === 'reset') { if (!resetArm) { resetArm = true; render('settings'); return } resetArm = false; try { localStorage.removeItem(KEY) } catch (err) { } location.reload() }
  if (a === 'buym') { const o = market[+b.dataset.i], c = +b.dataset.cost; if (st.cash < c || o.sold) return; st.cash -= c; o.sold = true; if (o.id === 'cg') st.cl.g++; else if (o.id.startsWith('c:')) st.charms.owned[o.id.slice(2)] = true; else if (o.id.startsWith('d:')) { st.decor[o.id.slice(2)] = true; buildDecor() } else st.items[o.id]++; SFX.coin(); drawAll(); render('market') }
  if (a === 'ipo') doIPO(); if (a === 'close') closePanel(); if (a === 'goitems') openPanel('items'); if (a === 'ride') rideSubway(b.dataset.id); if (a === 'floor') rideElevator(+b.dataset.f); if (a === 'goshares') { tab.up = 'shares'; openPanel('upgrades') }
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
$('#go').addEventListener('click', () => { if (cool > 0 || busy) return; doDeal(true) });
$('#auto').addEventListener('click', () => { if (!st.up.auto) return; st.autoOn = !st.autoOn; SFX.click(); drawGo() });
$('#prompt').addEventListener('click', () => { if (near) near.act() });
$('#fsb').addEventListener('click', () => { const d = document, el = d.documentElement, no = () => openPanel('fs'); try { if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return } const fn = el.requestFullscreen || el.webkitRequestFullscreen; if (!fn || (d.fullscreenEnabled === false && !d.webkitFullscreenEnabled)) return no(); d.addEventListener('fullscreenerror', no, { once: true }); d.addEventListener('webkitfullscreenerror', no, { once: true }); const p = fn.call(el); if (p && p.catch) p.catch(no) } catch (err) { no() } });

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
