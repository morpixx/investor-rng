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
function fmt(n) { n = Math.max(0, n); if (n < 1000) return String(Math.floor(n)); const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud']; let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++ } return (n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n)) + u[i] }
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const fmtH = s => Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min';

/* ================= DATA (from the game design document) ================= */
const TIERS = [null,
  { n: 'Common', c: '#9AA6B5', l: 0, h: 1.0 }, { n: 'Uncommon', c: '#45C25B', l: 0, h: 1.3 }, { n: 'Rare', c: '#2E8BFF', l: 0, h: 1.7 },
  { n: 'Epic', c: '#A24CFF', l: 1, h: 2.4 }, { n: 'Legendary', c: '#FFB000', l: 1, h: 3.0 }, { n: 'Mythic', c: '#FF3B6B', l: 2, h: 4.2 },
  { n: 'Secret', c: '#2B2F3A', l: 2, h: 5.2 }, { n: 'Divine', c: '#F2C200', l: 3, h: 34 }, { n: 'Cosmic', c: '#5A3DFF', l: 3, h: 62 },
  { n: 'Eternal', c: '#8FA3C0', l: 4, h: 30 }, { n: '???', c: '#FF2BD6', l: 4, h: 30 }];
// 1 in X at luck ×1. Mythic and rarer are moments you remember: about one per half hour in the first offices
const wrapA = a => isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0; // angle in -PI..PI without a loop: a broken number must never hang the page
const VER = (() => { try { return new URL(import.meta.url).searchParams.get('v') || 'dev' } catch (e) { return 'dev' } })(); // build.py puts the version behind game.js?v=
const DEN = [0, 0, 4, 16, 150, 3000, 1e5, 1.5e6, 2e7, 2e8, 2e9, 2e10];
const UNITS = [
  [1, 'Coffee Intern', 'COFE', 1, 'Tech', 'human'], [1, 'Mail Carrier', 'PSTM', 1, 'Real estate', 'cap'], [1, 'Janitor', 'MOPP', 2, 'Energy', 'human'], [1, 'Bank Teller', 'TELR', 3, 'Finance', 'human'],
  [2, 'Accountant', 'ACCT', 5, 'Finance', 'glasses'], [2, 'Call Center Agent', 'CALL', 6, 'Tech', 'headset'], [2, 'Warehouse Worker', 'BOXX', 8, 'Energy', 'hardhat'], [2, 'Salesperson', 'SELL', 10, 'Leisure', 'human'],
  [3, 'Hamster Trader', 'HMST', 25, 'Finance', 'hamster'], [3, 'Spreadsheet Nerd', 'GRID', 30, 'Tech', 'glasses'], [3, 'Influencer Parrot', 'PRRT', 40, 'Leisure', 'parrot'], [3, 'Pizza Tycoon', 'PIZZ', 50, 'Leisure', 'chef'],
  [4, 'Stockbroker', 'BRKR', 150, 'Finance', 'human'], [4, 'Lawyer Fox', 'LAWF', 200, 'Real estate', 'fox'], [4, 'Real Estate Agent', 'RLTR', 250, 'Real estate', 'human'], [4, 'Startup Founder', 'IDEA', 300, 'Tech', 'cap'],
  [5, 'Banker Cat', 'MEOW', 3e3, 'Finance', 'cat'], [5, 'Hedge Fund Shark', 'SHRK', 4e3, 'Finance', 'shark'], [5, 'Penguin Auditor', 'PNGU', 5e3, 'Energy', 'penguin'], [5, 'Yacht Captain', 'YACH', 6e3, 'Leisure', 'captain'],
  [6, 'Oil Baron', 'OILB', 8e4, 'Energy', 'tophat'], [6, 'Tech Billionaire Bot', 'BOTS', 12e4, 'Tech', 'robot'], [6, 'Gold Rush Grandpa', 'NUGG', 16e4, 'Real estate', 'hardhat'],
  [7, 'Golden Bull', 'GBUL', 2e6, 'Finance', 'bull'], [7, 'Bear Boss', 'BRBS', 24e5, 'Finance', 'bear'], [7, 'The Whale', 'WHAL', 28e5, 'Leisure', 'whale'], [7, 'The Insider', 'INSD', 32e5, 'Tech', 'shades'], [7, 'Vault Golem', 'VLTG', 36e5, 'Real estate', 'golem'], [7, 'Compound Interest Wizard', 'WZRD', 4e6, 'Energy', 'wizard'],
  [8, 'Mercury, God of Trade', 'MRKR', 4e7, 'Finance', 'winged'], [8, 'King Midas', 'MIDA', 5e7, 'Real estate', 'crown'], [8, 'Golden Dragon', 'DRGN', 6e7, 'Energy', 'dragon'],
  [9, 'Moon Property Shark', 'MOON', 8e8, 'Real estate', 'astro'], [9, 'Planet Broker', 'ORBT', 1e9, 'Tech', 'astro'], [9, 'Black Hole Bank', 'HOLE', 12e8, 'Finance', 'void'],
  [10, 'The Invisible Hand', 'HAND', 2e10, 'Finance', 'ghost'], [10, 'Time-Traveling Investor', 'TMTX', 25e9, 'Tech', 'tophat'],
  [11, 'The Megacorp', 'MEGA', 5e11, 'All', 'mega'],
  // seasonal workers: only in briefcases during their month, they come back every year
  [5, 'Christmas Elf Accountant', 'ELFA', 55e2, 'Leisure', 'elf', 12], [6, 'Vampire Banker', 'VAMP', 14e4, 'Finance', 'vampire', 10],
  [5, 'Easter Bunny Broker', 'BUNY', 52e2, 'Finance', 'bunny', 4], [6, 'Surf Investor', 'SURF', 13e4, 'Leisure', 'surfer', 7],
  // fusions (season 99): never in a briefcase, only from the Fusion Lab. Always add new workers at the end, saves use the number
  [4, 'Podcast Parrot', 'PODC', 450, 'Leisure', 'parrot', 99], [4, 'Pizza Drone', 'PZDR', 700, 'Tech', 'robot', 99], [5, 'Landlord Fox', 'RENT', 35e2, 'Real estate', 'fox', 99], [5, 'Hamster Banker', 'HBNK', 12e3, 'Finance', 'hamster', 99],
  [6, 'Court Shark', 'LAWS', 9e4, 'Finance', 'shark', 99], [6, 'Oil Admiral', 'NAVY', 22e4, 'Energy', 'captain', 99], [7, 'Treasure Golem', 'TRSR', 7e6, 'Real estate', 'golem', 99], [7, 'Market Mech', 'MECH', 9e6, 'Tech', 'robot', 99], [8, 'Dragon Hamster', 'HMDR', 22e7, 'Energy', 'hamster', 99]
].map(([t, name, tk, inc, sec, look, season], id) => ({ id, t, name, tk, inc, sec, look, season: season || 0 }));
const CORE = UNITS.filter(u => !u.season);
const inSeason = u => !u.season || u.season === MONTH || (u.season === 7 && MONTH === 8);
const pool = t => UNITS.filter(u => u.t === t && inSeason(u));
const MUT = [{ n: '', m: 1 }, { n: 'Gold', m: 2, p: .02 }, { n: 'Diamond', m: 5, p: .002 }, { n: 'Rainbow', m: 10, p: .0002 }];
// chance per minute that a worker AT A DESK finds a green, golden, diamond, mythical clover. Deals never give clovers
const CLCH = { 1: .0005, 2: .001, 3: .002, 4: .004, 5: .007, 6: .015, 7: .025, 8: .04, 9: .06, 10: .09, 11: .12 }; for (const t in CLCH) CLCH[t] = [CLCH[t], CLCH[t] / 10, CLCH[t] / 100, CLCH[t] / 1000];
// strong enough that even at luck ×1 a green one is always Epic or better, a golden one Legendary or better, a diamond one Mythic or better (see DEN).
// The mythical one is only found (green chance / 1000) or crafted, never sold or given away; doDeal lifts its first worker to Secret or better
const CLV = [['g', 'Green clover', '#3FB523', 250, '×250'], ['o', 'Golden clover', '#E0A000', 5e3, '×5,000'], ['d', 'Diamond clover', '#22B0E0', 1e5, '×100,000'], ['m', 'Mythical clover', '#FF2338', 1e6, '×1,000,000']], CLMIN = ['Epic', 'Legendary', 'Mythic', 'Secret'];
const CASES = [{ n: 'Leather', at: 0, b: 1, cap: 10, col: 0x7A4A2A, met: 0 }, { n: 'Aluminium', at: 1, b: 1.5, cap: 25, col: 0xC3CCD6, met: .8 }, { n: 'Gold', at: 3, b: 2, cap: 100, col: 0xFFC928, met: .9 }, { n: 'Diamond', at: 6, b: 3, cap: 300, col: 0x9BEAFF, met: .3 }, { n: 'Wall Street', at: 10, b: 5, cap: 1000, col: 0x1C1C24, met: .6 }];
// the last level of every upgrade must cost less than the IPO (checked by a simulation): first everything to the max, then ring the bell
const itemP = l => .04 + .008 * l; // chance of a bonus item per deal
const UPG = [
  { id: 'auto', n: 'Auto-Invest', d: () => 'Your team invests by itself', max: 1, b: 1000, f: 1 },
  { id: 'luck', n: 'Luck', d: l => 'Rarer workers · now +' + (l * 5) + '%', max: 50, b: 100, f: 1.37 },
  { id: 'speed', n: 'Deal speed', d: l => 'Faster deals · now ' + (1.5 * Math.pow(.96, l)).toFixed(2) + ' s', max: 20, b: 150, f: 1.85 },
  { id: 'desks', n: 'Desks', d: () => deskN() >= deskCap() ? 'Building full · every IPO adds a floor' : 'More workers earn · now ' + deskN() + ' of ' + deskCap(), get max() { return Math.max(0, deskCap() - deskBase()) }, b: 300, f: 1.3, k: 30, f2: 1.06 },
  { id: 'multi', n: 'Multi-Deal', d: l => 'More workers per deal · now ×' + (1 + l), max: 4, b: 3e6, f: 6 },
  { id: 'pity', n: 'Guarantee', d: l => 'Epic at least every ' + (50 - 3 * l) + ' deals', max: 10, b: 1000, f: 2.2 },
  { id: 'item', n: 'Item chance', d: l => 'Bonus item chance · now ' + (itemP(l) * 100).toFixed(1) + '%', max: 15, b: 5000, f: 2 },
  { id: 'off', n: 'Offline time', d: l => 'Earn while away · up to ' + (2 + l * .5) + ' h', max: 8, b: 1000, f: 3 }];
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
const QPOOL = [['deals', 'Make 500 deals', 500, { lucky: 2 }, '2 Lucky Deals'], ['epic', 'Hire 3 Epic or better', 3, { potion: 1 }, '1 Luck Potion'], ['legend', 'Hire 1 Legendary or better', 1, { potion: 1 }, '1 Luck Potion'], ['earn', 'Earn 30 minutes of your income', 1, { tax: 1 }, '1 Tax Refund'], ['news', 'React to market news with Place best', 1, { coffee: 2 }, '2 Coffee'], ['merge', 'Merge once', 1, { paint: 1 }, '1 Gold Paint'], ['ups', 'Buy 5 upgrades', 5, { energy: 1 }, '1 Energy Drink'], ['clover', 'Use 1 clover', 1, { lucky: 3 }, '3 Lucky Deals']];
const ACH = [
  ['boss', 'New Boss', 'Finish the tutorial', s => s.tut >= TDONE, { charm: 'horseshoe' }, 'Horseshoe charm'],
  ['busy', 'Busy Bee', 'Make 1,000 deals', s => s.deals >= 1e3, { lucky: 3 }, '3 Lucky Deals'],
  ['machine', 'Deal Machine', 'Make 100,000 deals', s => s.deals >= 1e5, { charm: 'watch' }, 'Golden Watch charm'],
  ['legend', 'Deal Legend', 'Make 1,000,000 deals', s => s.deals >= 1e6, { co: 1 }, '1 Golden clover'],
  ['purple', 'Purple Moment', 'Hire your first Epic', s => s.best >= 4, { coffee: 3 }, '3 Coffee'],
  ['goldie', 'Golden Touch', 'Hire your first Legendary', s => s.best >= 5, { energy: 2 }, '2 Energy Drinks'],
  ['myth', 'Myth Hunter', 'Hire your first Mythic', s => s.best >= 6, { potion: 2 }, '2 Luck Potions'],
  ['agent', 'Secret Agent', 'Hire your first Secret', s => s.best >= 7, { charm: 'coin' }, 'Lucky Coin charm'],
  ['demi', 'Demigod', 'Hire your first Divine', s => s.best >= 8, { dust: 1 }, '1 Diamond Dust'],
  ['astro', 'Astronaut', 'Hire your first Cosmic', s => s.best >= 9, { rainbow: 1 }, '1 Rainbow Spray'],
  ['eternal', 'Immortal', 'Hire your first Eternal', s => s.best >= 10, {}, 'Golden aura'],
  ['mega', 'Megacorp Boss', 'Hire The Megacorp', s => s.best >= 11, {}, 'Rainbow aura and the statue'],
  ['ipo1', 'Rookie Trader', 'Finish your first IPO', s => s.ipo >= 1, { tax: 3 }, '3 Tax Refunds'],
  ['ipo10', 'Market Pro', 'Finish 10 IPOs', s => s.ipo >= 10, { decor: 'bull' }, 'Bull Statue'],
  ['coll50', 'Collector', 'Find half of the index', s => idxFound() >= 19, { decor: 'aquarium' }, 'Aquarium'],
  ['coll', 'Complete', 'Find every worker in the index', s => idxFound() >= CORE.length, {}, 'Collector aura'],
  ['lucky', 'Lucky Duck', 'Find your first Diamond clover', s => s.stats.dfound >= 1, { co: 1 }, '1 Golden clover'],
  ['rainbow', 'Rainbow Kid', 'Get your first Rainbow worker', s => s.stats.rainbow >= 1, { rainbow: 1 }, '1 Rainbow Spray'],
  ['tow20', 'Tower Climber', 'Beat floor 20 of the Rival Tower', s => s.tower.f >= 20, { potion: 2 }, '2 Luck Potions'],
  ['tow100', 'King of the Tower', 'Beat all 100 floors of the Rival Tower', s => s.tower.f >= 100, { rainbow: 1 }, '1 Rainbow Spray'],
  ['end30', 'Never Ending', 'Beat wave 30 in Endless', s => s.tower.e >= 30, { dust: 1 }, '1 Diamond Dust'],
  ['fus1', 'Mad Scientist', 'Find your first fusion', s => fusFound() >= 1, { potion: 1 }, '1 Luck Potion'],
  ['fusall', 'Professor', 'Find every fusion recipe', s => fusFound() >= FUS.length, { rainbow: 1 }, '1 Rainbow Spray'],
  ['hr500', 'Head of HR', 'Recruiters make 500 deals', s => s.hr.n >= 500, { lucky: 3 }, '3 Lucky Deals'],
  ['hold1', 'Tycoon', 'Found your first holding', s => s.hold.n >= 1, { co: 1 }, '1 Golden clover'],
  ['mil', 'Millionaire', 'Earn $1M in total', s => s.earned >= 1e6, { tax: 3 }, '3 Tax Refunds'],
  ['bil', 'Billionaire', 'Earn $1B in total', s => s.earned >= 1e9, { decor: 'cooler' }, 'Golden Water Cooler'],
  ['tril', 'Trillionaire', 'Earn $1T in total', s => s.earned >= 1e12, { cd: 1 }, '1 Diamond clover']];
// Robux products from the game plan: id, name, effect, price, kind (pass = gamepass, once = one-time, dp = developer product)
const SHOPP = [['mega', 'Mega-Deal ×10', 'Every deal brings 10 workers (replaces Multi-Deal)', 600, 'pass'], ['vip', 'VIP', 'Income ×1.5, VIP tag, VIP lounge on the plaza', 133, 'pass'], ['luck15', 'Luck ×1.5', 'Permanent ×1.5 luck (within the cap)', 133, 'pass'], ['cash2', '2× Cash', 'Permanent double income', 100, 'pass'], ['charm', '+1 Charm slot', 'A third slot for charms', 66, 'pass'], ['desks5', '+5 Desks', 'Every office starts with 10 desks instead of 5', 66, 'pass'], ['amerge', 'Auto Merge', 'Merges three of a kind for you (locked workers excluded)', 50, 'pass'], ['off2', 'Offline ×2', 'Offline income at 100% instead of 50%', 50, 'pass'], ['fast', 'Fast Deals', 'Wait between deals −30%', 33, 'pass'], ['hr2', '+2 Recruiter tables', 'Two more recruiters in the HR department (from IPO 1)', 83, 'pass'], ['ipass', 'Invest Pass Premium', 'Second reward row of the Invest Pass, for this season (28 days)', 100, 'pass'],
  ['starter', 'Starter Pack', 'Lucky Cat charm (+10% income), 3 Luck Potions, 5 Coffee and the Founder title. Once, no timer', 33, 'once'], ['potion15', 'Luck Potion', '×2 luck for 15 min', 16, 'dp'], ['sl2', 'Server Luck ×2', '×2 luck for everyone on the server for 15 min', 33, 'dp'], ['sl5', 'Server Luck ×5', '×5 luck for everyone on the server for 30 min', 133, 'dp'], ['cashS', 'Cash Pack S', '30 min of your income', 16, 'dp'], ['cashM', 'Cash Pack M', '2 h of your income', 50, 'dp'], ['cashL', 'Cash Pack L', '8 h of your income', 133, 'dp']];
// worker abilities (from Epic up, examples from the game plan)
const ABIL = { 13: ['Free deal', '5% chance that a deal makes the next one ready right away'], 25: ['Big splash', '+10% income for every Leisure worker at a desk'], 28: ['Compound interest', '+10% offline income'], 30: ['Golden touch', '+1% Gold chance on every deal'], 35: ['Invisible hand', 'Your desks ignore bad market news'] };
const SETS = ['Tech', 'Finance', 'Energy', 'Real estate', 'Leisure'];
const TDONE = 5, TUTD = 6; // tutorial finished; the first Epic is guaranteed on deal number TUTD
// sample players for the prototype: name, IPOs, deals, rarest tier, earned, playtime (s)
const BOTS = [['CoinKid_09', 2, 48210, 7, 3.1e8, 52e3, 11], ['ToTheMoon', 6, 120400, 8, 2.2e9, 98e3, 19], ['hamsterfan77', 0, 9050, 6, 4.1e6, 8e3, 4], ['BrooklynBoss', 3, 33300, 7, 9.9e7, 31e3, 14], ['xXInvestorXx', 4, 75800, 7, 6.4e8, 64e3, 16], ['Lil_Broker', 1, 2100, 5, 3.2e5, 2e3, 2], ['WallStWendy', 10, 210000, 9, 1.4e10, 160e3, 33]];
const SIGNS = ['Brooklyn · Garage', 'Brooklyn · Pizzeria Office', 'Brooklyn · Loft', 'Midtown · Office Floor', 'Midtown · Green Tower', 'Midtown · Art Deco', 'Midtown · Glass Tower', 'Midtown · Neon Tower', 'Midtown · Twist Tower', 'Midtown · Black Tower', 'Wall Street · HQ'];
const BNAMES = ['GARAGE INC.', 'OFFICE', 'THE LOFT', 'OFFICES', 'GREEN CO.', 'DECO HOUSE', 'GLASS TOWER', 'NEON TOWER', 'TWIST TOWER', 'BLACK TOWER', 'HQ'];
const district = ipo => ipo >= 10 ? 2 : ipo >= 3 ? 1 : 0; // 0 Brooklyn, 1 Midtown, 2 Wall Street
