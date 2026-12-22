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
// chance per minute that a worker AT A DESK finds a green, golden, diamond clover. Deals never give clovers
const CLCH = { 1: .0005, 2: .001, 3: .002, 4: .004, 5: .007, 6: .015, 7: .025, 8: .04, 9: .06, 10: .09, 11: .12 }; for (const t in CLCH) CLCH[t] = [CLCH[t], CLCH[t] / 10, CLCH[t] / 100];
// strong enough that even at luck ×1 a green one is always Epic or better, a golden one Legendary or better, a diamond one Mythic or better (see DEN)
const CLV = [['g', 'Green clover', '#3FB523', 250, '×250'], ['o', 'Golden clover', '#E0A000', 5e3, '×5,000'], ['d', 'Diamond clover', '#22B0E0', 1e5, '×100,000']], CLMIN = ['Epic', 'Legendary', 'Mythic'];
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
const TDONE = 11; // tutorial finished
// sample players for the prototype: name, IPOs, deals, rarest tier, earned, playtime (s)
const BOTS = [['CoinKid_09', 2, 48210, 7, 3.1e8, 52e3, 11], ['ToTheMoon', 6, 120400, 8, 2.2e9, 98e3, 19], ['hamsterfan77', 0, 9050, 6, 4.1e6, 8e3, 4], ['BrooklynBoss', 3, 33300, 7, 9.9e7, 31e3, 14], ['xXInvestorXx', 4, 75800, 7, 6.4e8, 64e3, 16], ['Lil_Broker', 1, 2100, 5, 3.2e5, 2e3, 2], ['WallStWendy', 10, 210000, 9, 1.4e10, 160e3, 33]];
const SIGNS = ['Brooklyn · Garage', 'Brooklyn · Pizzeria Office', 'Brooklyn · Loft', 'Midtown · Office Floor', 'Midtown · Green Tower', 'Midtown · Art Deco', 'Midtown · Glass Tower', 'Midtown · Neon Tower', 'Midtown · Twist Tower', 'Midtown · Black Tower', 'Wall Street · HQ'];
const BNAMES = ['GARAGE INC.', 'OFFICE', 'THE LOFT', 'OFFICES', 'GREEN CO.', 'DECO HOUSE', 'GLASS TOWER', 'NEON TOWER', 'TWIST TOWER', 'BLACK TOWER', 'HQ'];
const district = ipo => ipo >= 10 ? 2 : ipo >= 3 ? 1 : 0; // 0 Brooklyn, 1 Midtown, 2 Wall Street

/* ================= STATE ================= */
const KEY = 'investor-rng-v2';
const fresh = () => ({
  v: 2, tv: 2, mapv: 2, bal: 2, goal0: 0, visited: false, cash: 0, earned: 0, deals: 0, play: 0, best: 0, ipo: 0, shares: 0,
  up: { auto: 0, luck: 0, speed: 0, desks: 0, multi: 0, pity: 0, item: 0, off: 0 },
  sup: { inc: 0, clover: 0, mut: 0, start: 0 },
  inv: {}, locks: {}, desks: [], idx: {}, feed: [],
  items: { lucky: 0, coffee: 0, tax: 0, energy: 0, potion: 0, insider: 0, umbrella: 0, paint: 0, dust: 0, star: 0, rainbow: 0 },
  cl: { g: 0, o: 0, d: 0 }, armed: null, luckyArmed: false, pity: 50, pityL: 1000,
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
  if (!d.tv) { st.tv = 2; st.tut = d.tut >= 6 ? TDONE : Math.min(d.tut || 0, 2) } // saves from the first prototype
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
    let t = rollTier(L); if (i === 0 && st.set.preview) t = st.set.preview; res.push(t)
  }
  st.pity -= n; st.pityL -= n; const mx = Math.max(...res);
  if (!st.tutEpic && st.deals < 15 && st.deals + n >= 15) { if (mx < 4) res[n - 1] = 4; st.tutEpic = true }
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
  const r = { best, all, item, deskI: best.sold ? -1 : holdDesk(best.k) }, stage = pullWanted(r, manual), show = stage || (best.u.t >= st.set.anim && !st.set.skip && !curFloor);
  if (stage) { if (PU.on) { if (PU.q.length < 2) PU.q.push(r); else releaseDesk(r.deskI) } else pullStart(r) } else if (!manual && pullWorthy(r)) { pullLater(r); if (item) itemGot(item, false) } else if (show) { SFX.deal(); queueReveal(r) }
  else { releaseDesk(r.deskI); if (manual) { showCard(best.u, best.m, best.isNew); SFX.pling(best.u.t); if (best.u.t >= 7 && !st.set.skip) showBan(best.u) } if (item) itemGot(item, manual) }
  if (!manual && !stage) autoPop(r); if (stage && !manual) SFX.deal(); else if (ok3d && stage && !curFloor && pAv && P.ground && Math.hypot(P.x - toW(myPlot, 0, TABLE_Z)[0], P.z - toW(myPlot, 0, TABLE_Z)[1]) < 5) playAct(pAv, 'interact', { sp: 1.7 });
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
function startNews(nw) { news = { t: nw[0], k: nw[1], m: nw[2], left: nw[3], neg: nw[2] < 1 }; st.newsHist.push(nw[2] < 1); st.newsHist = st.newsHist.slice(-3); SFX.news(); drawNews(); updTicker(); hugoSays(nw[0]); teamReact(nw[2] >= 1 ? 'cheer' : 'palm', 2.2, ['Tech', 'Finance', 'Energy', 'Leisure', 'Real estate'].includes(nw[1]) ? nw[1] : null) }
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
function marketName(id) { if (id === 'cg') return ['Green clover', CLV[0][4] + ' luck for one deal, always ' + CLMIN[0] + ' or better']; if (id.startsWith('c:')) { const c = CHARMS[id.slice(2)]; return [c[0] + ' (charm)', c[1]] } if (id.startsWith('d:')) { const d = DECOR[id.slice(2)]; return [d[0] + ' (decor)', d[1]] } return ITEMS[id] }
function cloverTick() {
  const n = Math.min(st.desks.length, deskN()), cm = 1 + .05 * st.sup.clover;
  for (let i = 0; i < n; i++) {
    const { u } = parseK(st.desks[i]); const ch = CLCH[u.t];
    for (let j = 2; j >= 0; j--) if (Math.random() < ch[j] * cm) {
      const c = CLV[j]; st.cl[c[0]]++; if (j === 2) st.stats.dfound++; SFX.clover(j); deskPop(i, c[2], '+1 ' + c[1], j); cloverFx(i, j);
      if (j === 0) toast(u.name + ' found a green clover!', 'lime'); if (j === 1) { st.feed.unshift([c[2], 'Golden clover']); st.feed.length = Math.min(st.feed.length, 3); drawFeed(); toast(u.name + ' found a golden clover!', 'gold') } if (j === 2) showBanText('Server: You found a Diamond clover!');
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

/* ================= RENDERER, SCENE, LIGHT ================= */
let R, S, cam, composer, bloom, grade, hemi, sun, fill, skyMat, envTex = null, ok3d = false, lowGfx = false, gfxLevel = 'high';
const COL = [];            // colliders: {x0,x1,z0,z1,y0,top,cam}
const emis = [], lampMats = [], neonMats = [];
function initRenderer() {
  R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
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
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.16 }, con: { value: 1.07 }, vig: { value: .15 }, tint: { value: new T.Vector3(1.02, 1, .97) } },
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
  composer = new EffectComposer(R, rt); worldPass = new RenderPass(S, cam); composer.addPass(worldPass); pullPass = new OverPass(); composer.addPass(pullPass);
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
  TX.marble = ctex(512, 512, (g, w, h) => { g.fillStyle = '#EFEBE4'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = shade('#EFEBE4', (Math.random() - .5) * .05); g.fillRect(c * 128, r * 128, 128, 128); g.save(); g.beginPath(); g.rect(c * 128, r * 128, 128, 128); g.clip(); g.lineWidth = 2.5; for (let k = 0; k < 2; k++) { g.strokeStyle = 'rgba(150,142,132,' + rnd(.08, .2) + ')'; const x = c * 128 + rnd(0, 128), y = r * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd(-20, 40), y + 40, x + rnd(-30, 50), y + 90, x + rnd(10, 60), y + 128); g.stroke() } g.restore(); g.strokeStyle = 'rgba(120,112,100,.28)'; g.lineWidth = 2; g.strokeRect(c * 128, r * 128, 128, 128) } });
  TX.concrete = ctex(512, 512, (g, w, h) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#D5D9DD' : '#C2C9D0'; g.fillRect(c * 128, r * 128, 128, 128); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(c * 128, r * 128, 128, 3); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(c * 128, r * 128 + 125, 128, 3); g.fillRect(c * 128 + 125, r * 128, 3, 128) } for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(40,50,60,.07)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3) } });
  // the chart board on the garage wall: a growth curve and three goals
  TX.board = ctex(1024, 416, g => { g.fillStyle = '#F7F8F4'; g.fillRect(0, 0, 1024, 416); g.strokeStyle = 'rgba(60,90,130,.14)'; g.lineWidth = 2; for (let x = 40; x < 640; x += 60) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 370); g.stroke() } for (let y = 40; y < 380; y += 55) { g.beginPath(); g.moveTo(40, y); g.lineTo(620, y); g.stroke() } g.strokeStyle = '#2B3446'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 34); g.lineTo(40, 372); g.lineTo(630, 372); g.stroke(); g.strokeStyle = '#1FA64A'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.beginPath(); [[56, 340], [140, 300], [210, 318], [300, 230], [370, 252], [480, 130], [600, 62]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.fillStyle = '#1FA64A'; g.beginPath(); g.moveTo(628, 36); g.lineTo(566, 50); g.lineTo(606, 100); g.fill();
    g.fillStyle = '#1D2738'; g.font = '700 50px Fredoka, Arial'; g.fillText('Garage goals', 680, 84); g.font = '600 38px Fredoka, Arial'; ['Hire a team', 'Buy more desks', 'Go public'].forEach((t, i) => { const y = 160 + i * 82; g.strokeStyle = '#1D2738'; g.lineWidth = 5; g.strokeRect(682, y - 30, 34, 34); if (!i) { g.strokeStyle = '#E8432F'; g.lineWidth = 8; g.beginPath(); g.moveTo(686, y - 14); g.lineTo(698, y); g.lineTo(724, y - 38); g.stroke() } g.fillStyle = '#1D2738'; g.fillText(t, 736, y) }) });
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
// window pictures. Houses: double-hung windows with frame, sill and blinds on a brick or stone wall. Towers: thin mullions, sky in the glass.
function facade(key, base, cols, rows, glass, style) {
  if (FAC[key]) return FAC[key];
  const GL = { blue: ['#CDEBFA', '#6FB2DA', '#8CC4E4'], teal: ['#D2F5EC', '#5FB7A6', '#7FCBBB'], dark: ['#A9C4E6', '#3E5F8F', '#5577A8'], purple: ['#DAD0FF', '#5A48B0', '#7565C6'], gold: ['#5A5A6E', '#22222C', '#34343F'] }[style] || ['#CDEBFA', '#6FB2DA', '#8CC4E4'];
  const W = Math.min(1024, cols * 128), H = Math.min(1024, rows * (rows === 1 ? 160 : 150)), on = [], bl = []; for (let i = 0; i < cols * rows; i++) { on.push(Math.random() < .55); bl.push(Math.random()) }
  const draw = lit => (g, w, h) => {
    g.fillStyle = lit ? '#000' : base; g.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows, brick = !glass && style !== 'deco' && parseInt(base.slice(1, 3), 16) > parseInt(base.slice(5, 7), 16) * 1.55;
    if (!lit && !glass) { // wall: brick courses or stone blocks
      const bh = brick ? 10 : 30, bwid = brick ? 26 : 64; for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = r % 2 ? -bwid / 2 : 0; x < w; x += bwid) { g.fillStyle = shade(base, (Math.random() - .5) * (brick ? .16 : .06)); g.fillRect(x + 1, y + 1, bwid - (brick ? 2 : 1.5), bh - (brick ? 2 : 1.5)) }
      if (style === 'deco') for (let c = 0; c <= cols; c++) { g.fillStyle = 'rgba(120,90,40,.4)'; g.fillRect(c * cw - 5, 0, 10, h) }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, x = c * cw + cw * (glass ? .035 : .23), y = r * rh + rh * (glass ? .03 : .2), ww = cw * (glass ? .93 : .54), hh = rh * (glass ? .8 : .58), arch = style === 'arch';
      const shape = (o) => { o = o || 0; g.beginPath(); if (arch) { g.moveTo(x - o, y + hh + o); g.lineTo(x - o, y + ww / 2); g.arc(x + ww / 2, y + ww / 2, ww / 2 + o, Math.PI, 0); g.lineTo(x + ww + o, y + hh + o); g.closePath() } else g.rect(x - o, y - o, ww + o * 2, hh + o * 2) };
      if (lit) { if (on[i]) { g.fillStyle = ['#FFD98A', '#FFE7B0', '#FFC56B'][i % 3]; shape(); g.fill(); if (!glass) { g.fillStyle = '#000'; g.fillRect(x, y + hh * .47, ww, 4) } } continue }
      if (glass) { const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, GL[0]); gr.addColorStop(.55, bl[i] > .75 ? GL[2] : GL[1]); gr.addColorStop(1, GL[2]); g.fillStyle = gr; g.fillRect(x, y, ww, hh); if (bl[i] < .16) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, ww, hh) } g.fillStyle = shade(GL[1], -.18); g.fillRect(c * cw, r * rh + rh * .86, cw, rh * .14); if (style === 'gold') { g.strokeStyle = '#FFC928'; g.lineWidth = 6; g.strokeRect(x, y, ww, hh) } continue }
      g.fillStyle = 'rgba(40,25,20,.22)'; g.save(); g.translate(5, 6); shape(8); g.fill(); g.restore(); g.fillStyle = brick ? '#F3E9D8' : '#FFFFFF'; shape(8); g.fill(); // frame with a soft shadow
      const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, '#A9D8F2'); gr.addColorStop(1, '#4F86B4'); g.fillStyle = gr; shape(); g.fill();
      if (!arch && bl[i] < .5) { g.fillStyle = ['#F6E7C8', '#E9D0C0', '#D7E3EC'][i % 3]; g.fillRect(x, y, ww, hh * (.16 + bl[i] * .6)); g.fillStyle = 'rgba(0,0,0,.07)'; for (let k = 0; k < hh * (.16 + bl[i] * .6) - 3; k += 7) g.fillRect(x, y + k, ww, 2) }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + ww * .15, y + hh); g.lineTo(x + ww * .5, y + hh * .52); g.lineTo(x + ww * .75, y + hh * .52); g.lineTo(x + ww * .4, y + hh); g.fill();
      g.fillStyle = brick ? '#F3E9D8' : '#FFFFFF'; g.fillRect(x, y + hh * .47, ww, 6); if (arch) g.fillRect(x + ww / 2 - 2.5, y, 5, hh);
      g.fillStyle = shade(brick ? '#E4D5BC' : '#F2ECDF', -.04); g.fillRect(x - 14, y + hh + 6, ww + 28, 10); g.fillStyle = 'rgba(40,25,20,.25)'; g.fillRect(x - 12, y + hh + 16, ww + 24, 4);
    }
  };
  const m = new T.MeshStandardMaterial({ map: ctex(W, H, draw(false)), emissiveMap: ctex(W >> 1, H >> 1, (g, w, h) => { g.scale(.5, .5); draw(true)(g, W, H) }), emissive: 0xffffff, emissiveIntensity: 0, roughness: glass ? .3 : .75, metalness: glass ? .15 : 0 });
  emis.push(m); const roof = mat(0x5E6370), f = [m, m, roof, roof, m, m]; f.grid = [cols, rows]; f.glass = glass; return FAC[key] = f
}
const NEON = [['BLIPCO', '#22D3FF'], ['NOODLR', '#FF4F8B'], ['QUBIX', '#7EE33E'], ['ORBIT SODA', '#FFB800'], ['ZIGGY JOE', '#A24CFF']];
function neonMat(text, col) { const t = ctex(512, 136, g => { g.fillStyle = '#0B1020'; rr(g, 0, 0, 512, 136, 22); g.fill(); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 18; rr(g, 12, 12, 488, 112, 16); g.stroke(); g.fillStyle = '#fff'; g.font = '900 70px Fredoka, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 24; g.fillText(text, 256, 72, 460); g.fillStyle = col; g.shadowBlur = 0; g.globalAlpha = .45; g.fillText(text, 256, 72, 460) }); const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .7, roughness: .4 }); neonMats.push(m); return m }
const ownT = t => { t.userData.own = 1; return t }; // made for one object: goes away with it
function sweep(root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map && m.map.userData.own) { m.map.dispose(); m.dispose(); const i = emis.indexOf(m); if (i >= 0) emis.splice(i, 1) } }) }) }
function signTex(text, bg, fg, w, h, font) { return ownT(ctex(w || 512, h || 128, (g, W, H) => { g.fillStyle = '#fff'; rr(g, 0, 0, W, H, 18); g.fill(); g.fillStyle = bg; rr(g, 8, 8, W - 16, H - 16, 12); g.fill(); g.fillStyle = fg; g.font = font || '900 64px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4, W - 40) })) }
// street sign that is lit from inside at night
function signMat(t) { const m = new T.MeshStandardMaterial({ map: t, roughness: .45, emissive: 0xFFFFFF, emissiveMap: t, emissiveIntensity: (1 - dayF) * .9 }); emis.push(m); return m }
function pillTex(text, col) { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d'); g.font = '900 50px Nunito, Arial, sans-serif'; const tw = Math.min(490, g.measureText(text).width + 64), x = (512 - tw) / 2; g.fillStyle = col; rr(g, x, 8, tw, 96, 48); g.fill(); g.fillStyle = '#E6F0F8'; rr(g, x + 6, 14, tw - 12, 84, 42); g.fill(); g.fillStyle = '#053056'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 58, tw - 44); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return ownT(t) }
function sprite(t, sx, sy, o) { const s = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: t, transparent: true, depthWrite: false }, o || {}))); s.scale.set(sx, sy, 1); return s }
function tagSprite(text, col, w) { return sprite(pillTex(text, col), w || 2.6, (w || 2.6) * .219, { toneMapped: false, fog: false }) }

/* ================= ANIMATION CLIPS =================
   Made by tools/bake_clips.py. Motion: KayKit by Kay Lousberg and RobotExpressive by Tomas Laulhe, both CC0.
   name: [frames, seconds, loop, ground speed, data: per frame root xyz /8192, then 15 joint quaternions xyz /32767] */
const CLIPD = {
  idle: [16, 1.0667, 1, 0.051, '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'],
  walk: [26, 1.0667, 1, 1.39, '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'],
  run: [24, 0.8, 1, 5.502, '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'],
  jump: [15, 0.6, 0, 0, 'AAAp/wAAAAAAAAAAAAAAAAAAAAAAAAAAAB5K+aw0k8YAAAAAUB19LHfXWxZQCf7JGNAAAAAALxmx2tQsafQAAAAASiUAAAAA/OUAAAAAafQAAAAASiUAAAAA/OUAAAAAAACd/gAAAAAAAAAApQEAAAAAAAAAAAAAIR8R+4E1l8MAAAAAbR4lLQ3XtxdxBwvJbswAAAAAmhrK2Sot6/Dk/zgAIy4AAAAATeBsAKX/6/AcAMj/Iy4AAAAATeCU/1sAAABb/QAAAAAAAAAAaQUAAAAAAAAAAAAAgyE8/0I3e70AAAAAoCBXLtjVfRobAwvHEcUAAAAAWx0Y2DIux+qd/8AAnz0AAAAA6tVEAbD+x+pjAED/nz0AAAAA6tW8/lABAAC1+wAAAAAAAAAAWAoAAAAAAAAAAAAAUCTvBDw5wLYAAAAA3SJDL7rTmx1C/cfEG70AAAAAJiCe1hgw0eQ0/4gBmEwAAAAADMseAjH90eTMAHj+mEwAAAAADMvi/c8CAAAD+gAAAAAAAAAAaA8AAAAAAAAAAAAA4CYjC9w6MbEAAAAAhSQYL8zQXSD09uDCl7YAAAAAOyJW1tYyPOC6/n8CUFgAAAAApsGiAmP7POBGAYH9UFgAAAAApsFe/Z0EAACo+AAAAAAAAAAAbhMAAAAAAAAAAAAAtyhXENY7oa0AAAAAuSVXLdPNSyKw8a/BarIAAAAAryPk18o1Zt1P/m0D7V8AAAAA2rq6AsT5Zt2xAZP87V8AAAAA2rpG/TwGAAD19wAAAAAAAAAAfRUAAAAAAAAAAAAAlSkVEzo8D6wAAAAAGScDKujLNCPr7i/Bj7AAAAAAHyVj2/c3KtwW/vcDZmMAAAAAgrepAuL4KtzqAQn8ZmMAAAAAgrdX/R4HAAAa+gAAAAAAAAAAlhAAAAAAAAAAAAAAbylgEF48Aq0AAAAAPi2xI1TQ9iLS8T7B6rEAAAAANitP4mQ08dvT/eUD3mIAAAAAPr7wAhD5sNlYAvv7n2UAAAAA0bo9/UMHAABrAAAAAAAAAAAAxgEAAAAAAAAAAAAAeCn7CbM8V68AAAAAnTqXFw7fyCK6+ITBcbUAAAAAhjj67igmZ9kp/W8DXlwAAAAAvdvrAyr6P9G7Axv8iWgAAAAArcrB/HAHAAA1BQAAAAAAAAAAi/YAAAAAAAAAAAAA1ChwCYlAx64AAAAA/0SwCiPsbCLT+TS+e7UAAAAAtEJA/NoWWdi//BgDQVEAAAAAavqpBFn7JMoGBUT8hWgAAAAA5ts8/KUHAAAqBgAAAAAAAAAADvUAAAAAAAAAAAAAiyEND1lKx7AAAAAA90YQAW/wWRyr9Ma0rLcAAAAA/kPeBR0NjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMHAAAqBgAAAAAAAAAAvvcAAAAAAAAAAAAA4xa/EVhRG7oAAAAAiUJb+0HzihIK8vit6cEAAAAAgz7vCi4FjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMHAAAqBgAAAAAAAAAAXPsAAAAAAAAAAAAAJBIWFIFSH74AAAAA0T/5+YD06Q2077ysYcYAAAAAajvkC2sCjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMHAAAqBgAAAAAAAAAAhP4AAAAAAAAAAAAAuBDmFtRRx70AAAAAGj/t+Xj0ewze7Emt78UAAAAAxTrhC2sCjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMHAAAqBgAAAAAAAAAAAAAAAAAAAAAAAAAADBA2GH5Rn70AAAAAwz7p+XD0zguL65CtvMUAAAAAdjrdC28CjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMH'],
  air: [13, 1.0667, 1, 0.111, 'AAAqBgAAAAAAAAAAAAAAAAAAAAAAAAAADBA2GH5Rn70AAAAAwz7p+XD0zguL65CtvMUAAAAAdjrdC28CjNiv/AkD7E0AAAAAZgHMBKH7vMhRBU/8OWgAAAAA7d8d/LMHAADmBQAAAAAZAQAAmQDn/hEAAAAAAAAASxDMGINRkb0AAAAANT4e+jb1NwzN6nCtNsUAAAAALzqOC+UBldix+7QChEwAAAAAFwPSBLz7KMlMBMz76mgAAAAAXN49/L4HAABBBQAAAADJAwAABwI5/DsAAAAAAAAA6xA9GpFRZL0AAAAA4Dyn+hb3KQ0R6S6tJcQAAAAAaTnKCo4AzthC+e8B2kgAAAAASwfcBPf7T8rVAYb6hmoAAAAAhtqV/OYHAABjBAAAAABpBwAA4AOa+HcAAAAAAAAA2BE0HKpREL0AAAAAJTt2+5j5TA7r5u2sMcMAAAAAITi8CbH+c9ny9QYBUkMAAAAAJA3YBDT8MsyJ/r34hGwAAAAAUdUr/TgIAAB6AwAAAAA2CwAAqwXP9LcAAAAAAAAA6hJAHs9RnLwAAAAAajln/DL8XA/x5MCsvsIAAAAAjTaXCK38ldp18kAAoDwAAAAAkRPEBGT8ks4b+8/2Y24AAAAA38/1/aoIAACzAgAAAABxDgAAggaV8dsAAAAAAAAAMBR8HyNSI7wAAAAAMThG/Wj+bBAF5ICs0sIAAAAALjWYB+b6A9x778b/7zUAAAAAaBmnBID879Ay+B710G8AAAAAOMvO/iEJAAA6AgAAAABmEAAA5wWe78gAAAAAAAAAghVQH65SzLsAAAAAzzfQ/cb/iRGC5BasEsMAAAAAkjQAB8X5Jd2t7Zb/QzEAAAAAPB2RBI38htJt9hL0m3AAAAAAcMho/3AJAAA6AgAAAABmEAAAIgSc740AAAAAAAAAWxbGHTJTzLsAAAAAVjjL/dT/ZBIQ5qSrG8MAAAAAEDUMB735Jd2t7Zb/QzEAAAAAPB2RBI38htJt9hL0m3AAAAAAcMho/3AJAACzAgAAAABxDgAAzAGQ8VIAAAAAAAAAbRZiG3dTM7wAAAAAjDk8/Yr+rRIs6Fmr+MIAAAAAcja1B9P6A9x778b/7zUAAAAAaBmnBID879Ay+B710G8AAAAAOMvO/iEJAAB6AwAAAAA2CwAAzP/K9DMAAAAAAAAArBUfGV5Tz7wAAAAABTti/Fj8HxIl6mGrEMMAAAAADTi0CJr8ldp18kAAoDwAAAAAkRPEBGT8ks4b+8/2Y24AAAAA38/1/aoIAABjBAAAAABpBwAA/P6X+C4AAAAAAAAAHRTsF+RSWL0AAAAAaDx4+7X5kRBD69yrlsMAAAAATjnPCaL+c9ny9QYBUkMAAAAAJA3YBDT8MsyJ/r34hGwAAAAAUdUr/TgIAABBBQAAAADJAwAAI/84/CUAAAAAAAAAPxKzF0JSn70AAAAAlj2r+if3fQ6k65ascsQAAAAAEDrTCoUAzthC+e8B2kgAAAAASwfcBPf7T8rVAYb6hmoAAAAAhtqV/OYHAADmBQAAAAAZAQAArf/n/g8AAAAAAAAAthD9F7pRp70AAAAAbT4f+jv1owyf60KtU8UAAAAAYjqQC+EBldix+7QChEwAAAAAFwPSBLz7KMlMBMz76mgAAAAAXN49/L4H'],
  land: [17, 0.6667, 0, 0, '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'],
  sitFloor: [40, 4, 1, 0.001, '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'],
  cheer: [34, 1.6667, 0, 0, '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'],
  interact: [27, 1.3, 0, 0, 'AAC0/gAAAACGBQAAAAAAAAAAAAD9+wAACyRh8Csg7cYAAAAApxKkKejWECAfB8zh3MMAAAAAGh2J2d4omv6Y9rcKCRkAAAAAQerGFsjwcfj3+zv8EiMAAAAA++TS8oIGAACf/gAAcACKBTcATv+uAEAAkQBj+9H/riNo70QgqcYAAAAAaBIYKWPajyCzBp7g1b4AAAAA5RzP1Ewlqv2F9j8KaBoAAAAAXenFFtbwQPft+7X7JSUAAAAAq+MF8+YGAABv/gAAewGSBbQAwv1QAtAA0wHp+Wn/2SI37YcgJcYAAAAApBGlJ07i0B/cBcvdE7YAAAAAPBtay0ocn/th9jIJMh0AAAAAgefIFvvwrfTY+4j6bykAAAAA6OB788EHAAAv/gAAFwOdBWEBrPveBJEBhAOD993+qiE16vwgtsUAAAAA9w9AJSbtGRo6BT3Zvq8AAAAAYBbRwSIO9Pg99soHZyAAAAAAQuXYFjnxWPG8++n4hy4AAAAAhN0m9N0IAADs/QAAAQWoBRQCl/nwB1ICNgWH9FH+ayAd55Ehn8UAAAAAWg2SIvX3LhBGBbjTJ64AAAAA8A67u4D/QfYi9mAGLiMAAAAAKePxFn/x++2d+z73MDMAAAAARtrf9PYJAAC4/QAAGwewBakCC/hiC+ICeAb78On9WB+H5DgiSsYAAAAAcgm4IKn/tQT4BeHNQ7IAAAAAbAVouYH2+vMd9k8FySQAAAAAqeEJF7bxFut6++31hzYAAAAAt9d59coKAACb/QAAMwmzBQUDWvfoDiIDCQcf7br9eh7B4swi9McAAAAAWwRMILgCyfv7Bb3IrbgAAAAAbft+uCb1ZvIz9s4E9SQAAAAA9eAWF9Hx6uhW+zz1SjgAAAAACdbP9TQLAACS/QAAIAuvBSoDcvdHEhkD8wYX6cz9gh1z4Q4jWcsAAAAALQDyIgABaPgpBIzEzbwAAAAASPOwt6r5avFe9sQELSQAAAAA1eAWF9LxbOc5+xj1zzgAAAAAHtXm9UoLAACH/QAA0wymBUIDrPdYFQQDvgY25fT9Hhz23/kiF9AAAAAAH/7FJ4r9iPhHAejAfb0AAAAAnu2etsn+gPCH9sEEoyMAAAAAnuATF8/xGuYj+//0PTkAAAAAVtT79V0LAAB9/QAAKQ6bBU4DCfjSF+ICaQbp4TD+Ohpt3oYi7NUAAAAAiv0xLUX4Kfua/TW+VrsAAAAAbuqNtXgEve+r9sEEWSMAAAAAXOAQF8rxEeUV+/L0jjkAAAAAwNMM9m4LAAB0/QAAIQ+RBVQDfPipGbgCAQZj33T+Thgm3e8hk9sAAAAAUf2MMV/yUv79+XG8ebgAAAAAsujstIYKKe/G9sMEMyMAAAAAIeAMF8XxUOQM++r0xTkAAAAAVtMY9noLAABw/QAAkA+LBVYDA/l/GocCigU23rj+Wxe83I4hit4AAAAA3vxZM0LtewCF9867b7YAAAAAWOhOta8Q5u7U9sUEKCMAAAAAAuALF8Lx+uMJ++j02zkAAAAAKdMe9n8LAABy/QAAiA+KBVEDlPl4GlMCDQU03vb+xxdC3ZEhFt4AAAAAWPwmM5fpkQE69h68S7UAAAAAJ+motnIW9e7W9s8EFSMAAAAADuAKF8HxCuQL+/T0wTkAAAAAO9MY9nkLAAB//QAADQ+JBTYDLPqqGRsCjQQZ3yr/IRl23sMhmdsAAAAA9vxuMtTmjwML9fW9RrMAAAAA6uuXuIkbdO/X9v4EuSIAAAAAaOAIF7vxn+QW+zD1KDkAAAAAudP49VILAACT/QAARg6JBQwDyfpbGOIBDASQ4Fj/5BoG4PshRtgAAAAAZ/6eMYXkcwb18+jAvLAAAAAAEvD6uikgQvDY9koFJSIAAAAA+uAEF7Lxk+Un+5L1LjgAAAAAhtTG9RMLAACu/QAALw2JBdACaPuFFqkBiwOd4n7/2hzk4SQijNQAAAAAiAC/MJ3iQApT8+jENq4AAAAAhfXuvT0kYPHY9rUFWyEAAAAAwuEAF6Tx6eY8+xn2yzYAAAAAp9WB9bwKAADN/QAA5wuJBYoCCPxYFG8BDAMN5Z7/yB7j4zYi49AAAAAA+gLZL+zgig5M83TJNKwAAAAAmvtiwcInsPLY9jIGbyAAAAAAq+L6FpPxguhU+7f2ITUAAAAAAdcy9VUKAADv/QAAcQqKBTsCpfzcETYBkQLX57n/fyDs5Scipc0AAAAAlQX0LmjfExMo9DDOPqsAAAAA9gFCxWkqLvTV9sAGah8AAAAAr+P0Fn/xWept+2n3LTMAAAAAktjc9N8JAAAR/gAA5AiKBeYBPf02D/8AGgLR6s7/9CHq5/8h5coAAAAAKwgTLv3dbRe+9b7SVKsAAAAAKQhPyTIswfXR9lcHXB4AAAAAveTuFmnxVOyG+yX4DDEAAAAARNqE9GIJAAAy/gAATAeJBY8Bzf17DMsAqwHl7d7/ByPD6b8h3cgAAAAAlQo8LajcIBsT+LTWzKwAAAAAxA0uzeksXvfK9vMHUB0AAAAAzOXnFlDxZ+6e++T4xy4AAAAAD9wu9OEIAABS/gAAtwWJBTgBU/7GCZsARAHy8Ov/yiN163QhaMcAAAAAxQxvLGPbCB7N+g/aU68AAAAAqRKx0N0s9PjD9owITxwAAAAA0ubhFjbxffCz+5/5cywAAAAA393c82AIAABt/gAAOQSJBecAy/44B3AA6ADV8/T/MyTo7CMhn8YAAAAAmg60Kzfa0x+8/Z/c9LIAAAAAfRaM0zAscfq59h0JZhsAAAAAwefaFhzxgPLG+0/6KCoAAAAApN+S8+YHAACG/gAA2wKIBZwANP/hBEoAmQB69vr/XyQk7tUgSMYAAAAAHRALKyTZyCCbAJ3eL7cAAAAAaxnY1UMrzfuw9qIJmRoAAAAAl+jUFgPxYPTX++/6+icAAAAATuFR83QHAACZ/gAAtgGHBV0AiP/rAisAWQCx+P3/WCQX75EgV8YAAAAAOhF8Kj3Y6SAmAwLgpLsAAAAASRt711Qq7vyn9hEK9BkAAAAARenPFuzw/PXk+3X7ESYAAAAAv+Id8xQHAACo/gAAywCHBSsAyv9aARQAKAB2+v//OiTO71ogkcYAAAAACBIJKoXXpSA/BQPhwr8AAAAAcByl2Iwp1P2f9moKdBkAAAAAzunKFtnwS/fu+9/7fCQAAAAA7uP08sYGAACw/gAAOwCGBQ0A8f9kAAYACwCM+wAAGiQ38Dkgz8YAAAAAehLBKRXXQyCTBpPhocIAAAAA8BxK2RApYf6a9qEKKBkAAAAAIOrIFs3wHPj0+yD8fCMAAAAAreTc8pYGAAC0/gAAAACGBQAAAAAAAAAAAAD9+wAACyRh8Csg7cYAAAAApxKkKejWECAfB8zh3MMAAAAAGh2J2d4omv6Y9rcKCRkAAAAAQerGFsjwcfj3+zv8EiMAAAAA++TS8oIG'],
  use: [33, 1.6, 0, 0, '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'],
  throw: [34, 1.3667, 0, 0, 'AACt/gAAAACGBQAAAAAAAAAAAAD9+wAANybl9iI07cYAAAAApxKkKejW0CBuAV/N3MMAAAAAGh2J2d4o4QXA+CIGHxUAAAAAL+f4HoHzcfj3+zv8EiMAAAAA++TS8oIGAACs/gAAAABOBQAA0f+I/wAAJgCr/AAArSau9z00TcUAAAAADBNnKXjXQCHFAV/NhcMAAAAAmBym2EInVQXv+BMG3hUAAAAA/+b2Hnnzsfgy/Df86yIAAAAA5+SZ8psGAACr/gAAAAC/BAAAWv9W/v//hwBp/gEApieU+YM0i8EAAAAA6xO3KNXYXiKWAkvNpcIAAAAAMhtY1hoj/wNo+fMFmRcAAAAAnubzHmjzVvnJ/Cv8gSIAAAAAuuQH8tsGAACp/gAAAADmAwAAp/6J/Pv/GgEMAQQAnCgx/PI0vrwAAAAA6hR8J7naASS+AwDNZMEAAAAAxBjB0rIcHgIi+s8F2RkAAAAARObyHlbzVfqr/RP8ziEAAAAAguQt8T8HAACn/gAAAADTAgAAwv0++vP/1gFrBAoAEikd/5k147cAAAAAshWmJd7c+yUZBVbM9b8AAAAAIxUFzlkU6v8V+7YFNxwAAAAAHebzHknzp/vH/uj7yiAAAAAAUeQd8MMHAACo/gAAAACPAQAAtfyL9+X/tAJpCBQAgCjpAaQ26bMAAAAA5BUsIwHfEih0Bg7Lib4AAAAAIBAvyHQKjf06/LkFYB4AAAAAUub2HkLzTf0PAKH7WB8AAAAAQuTh7mQIAACr/gAAAAAvAAAAkfue9M//pgPADCMA2CY8BCY4QbEAAAAAVhVDIPjg/SmNBx3JRr0AAAAAHwrRwQoAMvt9/d4FLCAAAAAA5ub6Hj7zOP9rAT37ch0AAAAAZ+SQ7RgJAACw/gAAAADC/gAAY/qZ8bL/nwQ8ETcANiTgBSQ6IrAAAAAA4xMaHbfidysdCHzGQ7wAAAAAtQN2uyz28/jQ/icGhyEAAAAA0+f+HjrzXgHKArz6CxsAAAAA1OQ07NMJAAC2/gAAAABX/QAAOPma7o7/lQWuFVEA3CC0Bos8nLAAAAAAfhHdGUTkNCzQBzTDjrsAAAAAnv2gte/t5PYmAJMGbCIAAAAADun/HjbzugMcBB76DxgAAAAAn+Xa6osKAAC9/gAAAAD/+wAAHvjH62X/fAbYGXQAKx2iBjA/u7IAAAAAJg62FrPlrSsZBlC/NbsAAAAAyPjQsIvoH/VrARwHzyIAAAAAier+Hi/zUQZMBWf5TBQAAAAA7+aK6SwLAADE/gAAAADL+gAAIfdA6Tr/SQeMHZ8AlxnjBcJBA7YAAAAAPgq/EyTnfimjAhK7K7sAAAAAu/VarVTmrvOSArUHzSIAAAAAHuz8HiTzJwlLBqH4lg8AAAAA5uhL6J8LAADK/gAAAADG+QAATfYg5xD/9AejINIAbxbBBAFE4bkAAAAAQwYDEazoMyUz/cu2WbsAAAAAvfR2q0jnkvKNA04IgiIAAAAAqe32HhXzewwIB9X3MAkAAAAA+OsZ58ALAADU/gAAAAAA+QAArfWC5ev+dQj3IhAB9ROOA7xFl70AAAAAzgKMDljqVR7M9duyr7sAAAAA/vVuq0br0fFPBNkIESIAAAAAAO/vHgDzWRB1Bw/34wAAAAAAY/D75XcLAADS/gAAAACP+AAAUvWW5ND+vQhHJFkBhxK6ArtGDMAAAAAAsQBtDDXsdhQD7Z+vNbwAAAAAw/marS/ydfHBBEUJoiEAAAAA6e/jHuPy8BDHB5/2QAAAAAAAofCI5eALAABV/wAAAAAZ+QAAMfZX5Yz+GggII/UBeBLfAj5Hkb4AAAAAqQLqC+fuhAQz4eet0boAAAAAQgELtIL7HO+gA2MJZicAAAAACO96Hdzxsgs1Bwn3vQoAAAAAqO6y5hIMAABhAQAAAADC/AAAkfsH62/9DgTwGeQDZxNyBKBIMLUAAAAAiw/UEdb0XuPh0wyxWbsAAAAAjQvxw/AHeudg/fIH6DwAAAAAwu7NFaHvDfwmAgX5DSMAAAAAqvMA7H4IAAA4AwAAAAAbAwAA0ARG9ef73vyECfMG9BLxBVJLKqwAAAAAhSJeHhn9usVA1/ewB9cAAAAAswd3zDoUeObl9AoEYE0AAAAAG/irCH7ylfIy93n5AykAAAAAAANq9LkBAAABAgAAAADDCQAAnQ6CAMP6XfX89+0JMg/1BbhOk6sAAAAAny/rK3IBcs8d1o6x0cgAAAAAaxPetlYLCvSf7bYBTlIAAAAAMALL/AD7jO8H6qP2zSgAAAAAsP1+/2wBAACV/wAAAAAEDgAAtBX7Bzf6w/AC7aYLXAv4Bc9Qc7EAAAAASTF0Mw4A/9sg47uz8rcAAAAACBTSonvzgAQH6cIDok8AAAAASQeM9p4BRPKY4IrzEiQAAAAAsvDxBx8GAADU/gAAAAADDwAAIxnYCQ/69O+H6vYLqwymCEdQarcAAAAAUiuENLj9Ed/L7Hu1DLgAAAAARw58nATszAkK6AYFIE0AAAAAzAgp9QsDSfRI3u/yxCAAAAAAVO3TCRAIAADS/gAAAADHDgAAzhqcCTn6FPEG668L5g7cCqBOCL4AAAAAViQuMuf7S+Sy7+W2prUAAAAASAxomVLr9Qhe6PoEYEwAAAAATwiu9R4CXfQr30fzECEAAAAA2ewSCfEHAADP/gAAAABSDgAAqBsUCav6EvPl6zELmA8tC+RM+8UAAAAA4h40Lsn6Dup+8vq4QLIAAAAAvQv3l0HsPQb26LUEIkwAAAAA4QbQ9l4AhvTb4PDzkiEAAAAA/OulB7YHAADK/gAAAACsDQAAvhtPCFX7p/UZ7YAKfQ92Ch5L480AAAAAMBt9KY/6MvDk9BC8sK4AAAAAnQxdmBnvRgLJ6W8EFUwAAAAAbQSe+Ob9xvQs49j0JiIAAAAA5uq1BWwHAADF/gAAAADkDAAAMxtmByT8fviL7qYJSQ97CVZJfdQAAAAARRn/JPX6ovay9hvAqKsAAAAAvQ6bmtDz4f3H6lQE4EsAAAAA+gAa+/D6GvXg5eX1sCIAAAAAwul4AxsHAADA/gAAAAABDAAAGRpnBgf9U/st8KkIew+xCJtHn9gAAAAAVhmeIaz7Wv3I97/Em6kAAAAA5RHTnkz6tPno63sESksAAAAAePxR/rH3f/XV6AT3HSMAAAAAq+gRAc0GAAAz/wAAAAAMCwAAfRhhBe393P3w8Y8HbhBVCAJGZNkAAAAAextWIFf8PAQv+EPJ2KgAAAAAlRX/pB4CY/Yu7eIEEkoAAAAA9fZHAnX08fXo6yL4ZiMAAAAAs+ed/ooGAACD/wAAAAAPCgAAbxZhBL7+u//A82AGwxLDBwxE6NYAAAAA6h3YIAb72wos+MDMoakAAAAAChm8rHgKiPSl7msF1kcAAAAA1fDhBqfxafb37in5iCMAAAAA6OY8/FgGAAB0/wAAAAAVCQAAEhRxA2r/twCK9SUFHBZzBnxB6tIAAAAA8x77Ie72uhAn+PnO0KsAAAAArBtitXkSMvRP8OcFUkQAAAAA5OrIC5fv3/bm8Q/6jSMAAAAAR+YB+joGAAAv/wAAAAAnCAAAIRGUAt//3AA99+gD4RlDBKc+qM4AAAAAbR6aI8XwnxWf+PPPaa8AAAAASB1XvogZXvUj8jsGKj8AAAAA7OWrEH/uTveg9M36fyMAAAAAzOX99zAGAADj/gAAAABNBwAAJQ3GAR4AtwDH+LYC0h0YAco7BssAAAAAfBx2JX/ppBkS+uPPQbQAAAAAAR7uxj8f4PcH9FsGGDgAAAAAoOI3FXLusPcN91/7ZSMAAAAAdOU89jgGAAC4/gAAAACXBgAAnwgTAS0AfgAR+qgBQyF//RA5rsgAAAAAdRkzJ1/irxxN/CfPprkAAAAACB5Rzm8jhfvL9VAG8i4AAAAAs+EQGWnvAPgL+cX7SCMAAAAAO+XV9E0GAACt/gAAAAAIBgAAcQSFACEAQwAS+84A4iM9+qc2dMcAAAAARBaHKHvc4R6r/k3OpL4AAAAAsh0n1GImuf9G9zgGhyQAAAAA1+IWHPTwPPiU+gf8LSMAAAAAFuXF82UGAACt/gAAAACrBQAAVAEmAAwAFQC7+zsAjyXh9+I0AccAAAAAvxNXKX/YRSCVAKXNUsIAAAAATB0F2DAovgNR+CYGfhoAAAAAYOUhHpryYviT+y38GiMAAAAAAuUW83oGAACt/gAAAACGBQAAAAAAAAAAAAD9+wAANybl9iI07cYAAAAApxKkKejW0CBuAV/N3MMAAAAAGh2J2d4o4QXA+CIGHxUAAAAAL+f4HoHzcfj3+zv8EiMAAAAA++TS8oIG'],
  raise: [39, 2.1, 0, 0, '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'],
  robot: [67, 3.3333, 1, 0, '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'],
  wave: [38, 1.8333, 0, 0, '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'],
  thumbs: [33, 1.5833, 0, 0, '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'],
  yes: [26, 1.6667, 0, 0, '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'],
  no: [26, 1.6667, 0, 0, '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']
};

/* ================= AVATARS =================
   One character = 15 joints with the same names as a Roblox R15 body, so every clip can be reused in Roblox Studio.
   All parts of a character are merged into one skinned mesh (plus one per special material): 2 to 4 draw calls each. */
const JN = ['LowerTorso', 'UpperTorso', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', 'RightUpperLeg', 'RightLowerLeg', 'RightFoot'];
const JP = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13];
const AX = .655, LX = .235; // arm and leg distance from the middle
const JR = [[0, 1.04, 0], [0, 1.26, 0], [0, 2.02, 0], [AX, 1.86, 0], [AX, 1.46, 0], [AX, 1.12, 0], [-AX, 1.86, 0], [-AX, 1.46, 0], [-AX, 1.12, 0], [LX, 1, 0], [LX, .56, 0], [LX, .16, 0], [-LX, 1, 0], [-LX, .56, 0], [-LX, .16, 0]];
const [LT, UT, HD, LUA, LLA, LH, RUA, RLA, RH, LUL, LLL, LF, RUL, RLL, RF] = JN.map((_, i) => i);

/* ---------- faces ---------- */
const FACES = {}, FACEM = {};
function faceTex(kind) {
  if (FACES[kind]) return FACES[kind];
  const i = kind.indexOf('_'), base = i < 0 ? kind : kind.slice(0, i), ex = i < 0 ? '' : kind.slice(i + 1);
  const t = ctex(256, 256, g => {
    g.scale(2, 2); g.clearRect(0, 0, 128, 128); g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = '#1B1B22', line = (w, c, f) => { g.strokeStyle = c || ink; g.lineWidth = w; g.beginPath(); f(); g.stroke() };
    if (base === 'robot') {
      const c = ex === 'wow' ? '#7EE33E' : '#22D3FF'; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 10;
      if (ex === 'blink' || ex === 'sleep') { g.fillRect(26, 50, 30, 5); g.fillRect(72, 50, 30, 5) } else { rr(g, 26, 40, 30, 22, 7); g.fill(); rr(g, 72, 40, 30, 22, 7); g.fill() }
      if (ex === 'talk') { rr(g, 44, 82, 40, 14, 5); g.fill() } else for (let k = 0; k < 4; k++) g.fillRect(41 + k * 12, 86 + (ex === 'happy' ? (k % 3 ? 5 : 0) : 0), 9, 6); return
    }
    const cool = base === 'cool', animal = base === 'animal', girl = base === 'girl', brow = (l, r) => { line(5, 'rgba(27,27,34,.75)', () => { g.moveTo(30, l); g.lineTo(52, r) }); line(5, 'rgba(27,27,34,.75)', () => { g.moveTo(98, l); g.lineTo(76, r) }) };
    const eye = x => {
      const y = 52, out = x < 64 ? -1 : 1;
      if (ex === 'blink' || ex === 'sleep') { line(7, ink, () => { g.moveTo(x - 10, y + 2); g.quadraticCurveTo(x, y + 8, x + 10, y + 2) }); return }
      if (ex === 'happy') { line(7, ink, () => { g.moveTo(x - 11, y + 5); g.quadraticCurveTo(x, y - 11, x + 11, y + 5) }); return }
      const big = ex === 'wow', w = big ? 13 : 10.5, h = big ? 17 : 15.5;
      g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3, y - 5, big ? 5 : 4.2, 0, 7); g.fill(); g.beginPath(); g.arc(x + 3.5, y + 5, 2, 0, 7); g.fill();
      if (girl) { line(4, ink, () => { g.moveTo(x + out * 7, y - 9); g.lineTo(x + out * 14, y - 15) }); line(4, ink, () => { g.moveTo(x + out * 9, y - 4); g.lineTo(x + out * 16, y - 8) }) }
    };
    if (cool) { g.fillStyle = '#111'; rr(g, 16, 38, 42, 25, 9); g.fill(); rr(g, 70, 38, 42, 25, 9); g.fill(); g.fillRect(54, 44, 20, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(24, 42); g.lineTo(36, 42); g.lineTo(26, 58); g.lineTo(20, 58); g.fill(); g.beginPath(); g.moveTo(78, 42); g.lineTo(90, 42); g.lineTo(80, 58); g.lineTo(74, 58); g.fill() }
    else { eye(42); eye(86); if (ex === 'sad') brow(36, 28); else if (ex === 'wow') brow(24, 22); else if (ex === 'focus') brow(28, 35) }
    g.fillStyle = 'rgba(255,110,130,.4)'; g.beginPath(); g.ellipse(26, 77, 11, 6.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(102, 77, 11, 6.5, 0, 0, 7); g.fill();
    if (animal) { g.fillStyle = '#E86B7E'; g.beginPath(); g.ellipse(64, 71, 7.5, 5.5, 0, 0, 7); g.fill() }
    const open = (w, h, y) => { g.fillStyle = '#5A1420'; g.beginPath(); g.moveTo(64 - w, y); g.quadraticCurveTo(64, y - 3, 64 + w, y); g.quadraticCurveTo(64 + w * .8, y + h, 64, y + h); g.quadraticCurveTo(64 - w * .8, y + h, 64 - w, y); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(64 - w, y - 4, w * 2, 8); g.fillStyle = '#F0677D'; g.beginPath(); g.ellipse(64, y + h, w * .6, h * .4, 0, 0, 7); g.fill(); g.restore() };
    if (ex === 'wow') { g.fillStyle = '#5A1420'; g.beginPath(); g.ellipse(64, 94, 9, 12, 0, 0, 7); g.fill() }
    else if (ex === 'happy') open(20, 20, 84); else if (ex === 'talk') open(13, 14, 86);
    else if (ex === 'sad') line(6, ink, () => { g.moveTo(50, 97); g.quadraticCurveTo(64, 85, 78, 97) });
    else if (ex === 'sleep') { g.fillStyle = '#5A1420'; g.beginPath(); g.ellipse(64, 92, 6, 5, 0, 0, 7); g.fill() }
    else if (cool) line(6, ink, () => { g.moveTo(48, 90); g.quadraticCurveTo(66, 99, 82, 86) });
    else line(6, ink, () => { g.moveTo(47, 86); g.quadraticCurveTo(64, 102, 81, 86) });
  });
  return FACES[kind] = t;
}
const faceMat = k => FACEM[k] || (FACEM[k] = new T.MeshStandardMaterial({ map: faceTex(k), transparent: true, alphaTest: .35, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
const HEADC = { hamster: '#D08A4C', cat: '#F2A33A', fox: '#E8732C', penguin: '#20242C', bull: '#F5C542', bear: '#7A4E2D', whale: '#3E78C9', shark: '#8A97A8', parrot: '#39C24F', dragon: '#F5C542', robot: '#B8C4D2', golem: '#8C96A3', void: '#14121E', bunny: '#F2EEF2' };
const ANIMAL = new Set(['hamster', 'cat', 'fox', 'penguin', 'bull', 'bear', 'whale', 'shark', 'parrot', 'dragon', 'bunny']);
// hats, ears, snouts. Written for a head of .76, the caller scales the group to the real head
function decorate(head, look, hm, s, o) {
  const dk = mat(0x1B1B22), wh = mat(0xffffff), z = s / 2 + .01, pk = mat(0xF29CA8);
  const c = (a, b, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(geoCyl(a, b, h, seg || 18), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const cone = (r, h, m, x, y, zz, rx, rz, seg) => { const ms = mesh(new T.ConeGeometry(r, h, seg || 12), m, x, y, zz, head); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; return ms };
  const sph = (r, m, x, y, zz, sx, sy, sz) => { const q = mesh(new T.SphereGeometry(r, 14, 10), m, x, y, zz, head); if (sx) q.scale.set(sx, sy, sz); return q };
  const dome = (m, y, h, w) => { const q = mesh(new T.SphereGeometry(.5, 20, 9, 0, 6.2832, 0, Math.PI / 2), m, 0, y, 0, head); q.scale.set((w || .92), h * 2, (w || .92)); return q };
  const brim = (m, y, len, tilt) => { const q = mesh(geoCyl(.36, .36, .05, 20), m, 0, y, s / 2 + .27 - .36 * len, head); q.scale.set(1.04, 1, len); q.rotation.x = tilt || .12 };
  const ear = (x, y, r, m, inner) => { sph(r, m, x, y, 0, 1, 1, .5); if (inner) sph(r * .6, inner, x, y, .06, 1, 1, .4) };
  const pear = (x, w, h, m, inner) => { const q = cone(w, h, m, x, s + h * .32, -.02, 0, x > 0 ? -.18 : .18, 4); q.scale.z = .55; if (inner) { const r = cone(w * .55, h * .62, inner, x, s + h * .24, .075, 0, x > 0 ? -.18 : .18, 4); r.scale.z = .4 } };
  switch (look) {
    case 'glasses': [-1, 1].forEach(k => { const t = mesh(new T.TorusGeometry(.13, .026, 8, 20), dk, k * .17, .44, z + .02, head) }); part(.08, .03, .03, dk, 0, .43, z + .02, head, { r: .01 }); [-1, 1].forEach(k => part(.03, .03, .4, dk, k * .41, .43, .2, head, { r: .01 })); break;
    case 'headset': { const t = mesh(new T.TorusGeometry(.44, .04, 8, 20, Math.PI), dk, 0, .42, 0, head); sph(.14, dk, -.44, .38, 0, .6, 1, 1); sph(.14, dk, .44, .38, 0, .6, 1, 1); part(.04, .04, .34, dk, -.42, .24, .22, head, { r: .015 }); sph(.045, dk, -.36, .24, .42); break }
    case 'hardhat': dome(mat(0xFFC21A), s * .74, .38, 1); c(.56, .56, .05, mat(0xFFC21A), 0, s * .74, .05); part(.12, .1, .9, mat(0xFFD95A), 0, s * .74 + .3, 0, head, { r: .05 }); break;
    case 'cap': { const m = mat(o.capc || 0xE8432F), m2 = mat(new T.Color(o.capc || 0xE8432F).multiplyScalar(.72).getHex()); dome(m, s * .7, .36, .97); c(.487, .487, .07, m2, 0, s * .7 + .02, 0, 0, 0, 24); brim(m, s * .7 + .01, 1.15, .1); sph(.045, m2, 0, s * .7 + .36, 0); break }
    case 'chef': c(.4, .38, .22, wh, 0, s + .02, 0); [0, 1, 2, 3, 4].forEach(k => { const a = k / 5 * 6.28; sph(.22, wh, Math.cos(a) * .2, s + .24, Math.sin(a) * .2) }); sph(.24, wh, 0, s + .32, 0); break;
    case 'captain': c(.5, .42, .2, wh, 0, s + .06, 0); c(.43, .43, .1, dk, 0, s - .06, 0); brim(dk, s - .08, .9, .16); sph(.06, mat(0xFFC928, { metalness: .9, roughness: .25 }), 0, s + .03, .46); break;
    case 'tophat': c(.36, .34, .56, dk, 0, s + .28, 0, 0, 0, 22); c(.56, .56, .05, dk, 0, s - .01, 0, 0, 0, 24); c(.355, .355, .11, mat(0xC0262E), 0, s + .07, 0, 0, 0, 22); break;
    case 'crown': { const gm = mat(0xFFC928, { metalness: .9, roughness: .25 }); c(.42, .4, .2, gm, 0, s + .06, 0, 0, 0, 20); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; cone(.09, .26, gm, Math.sin(a) * .36, s + .26, Math.cos(a) * .36); sph(.045, mat([0xE8334F, 0x22A7F0, 0x3FC25A][k % 3], { emissive: [0xE8334F, 0x22A7F0, 0x3FC25A][k % 3], emissiveIntensity: .5 }), Math.sin(a) * .42, s + .08, Math.cos(a) * .42) } break }
    case 'wizard': cone(.44, .95, mat(0x6A3DD9), 0, s + .46, 0, -.06); c(.62, .62, .05, mat(0x6A3DD9), 0, s, 0, 0, 0, 24); c(.43, .43, .1, mat(0xFFD24A), 0, s + .06, 0); sph(.07, mat(0xFFE066, { emissive: 0xFFE066, emissiveIntensity: 1 }), 0, s + .94, -.05); part(.36, .5, .16, mat(0xF4F6F8), 0, -.3, z - .04, head, { r: .08 }); break;
    case 'winged': dome(mat(0xD7DEE8, { metalness: .8, roughness: .3 }), s * .72, .36, .98); [-1, 1].forEach(k => [0, 1, 2].forEach(q => { const w = part(.06, .16, .42 - q * .09, wh, k * .49, s * .66 + q * .13, -.1 - q * .05, head, { r: .03 }); w.rotation.x = .35 })); break;
    case 'shades': break;
    case 'flatcap': dome(mat(0x6B5B4B, { roughness: .9 }), s * .74, .26, 1.02); brim(mat(0x5A4A3B, { roughness: .9 }), s * .74, .8, .2); break;
    case 'elf': cone(.42, .78, mat(0x2BA84A), 0, s + .3, -.06, -.3); c(.45, .45, .13, wh, 0, s * .84, 0); sph(.1, wh, 0, s + .62, -.26); [-1, 1].forEach(k => { const e = cone(.08, .3, hm, k * .48, .42, 0, 0, k * -1.2); e.scale.z = .5 }); break;
    case 'vampire': { const cp = part(.96, .5, .1, mat(0x7A0F22), 0, -.06, -.42, head, { r: .05 }); part(.05, .1, .04, wh, -.09, .12, z + .01, head, { r: .02 }); part(.05, .1, .04, wh, .09, .12, z + .01, head, { r: .02 }); break }
    case 'bunny': [-1, 1].forEach(k => { const e = sph(.12, hm, k * .17, s + .3, 0, 1, 3.2, .6); e.rotation.z = k * -.12; const q = sph(.07, pk, k * .17, s + .3, .06, 1, 3.2, .5); q.rotation.z = k * -.12 }); sph(.13, wh, -.08, .17, z - .02, 1, .8, .6); sph(.13, wh, .08, .17, z - .02, 1, .8, .6); break;
    case 'surfer': { const m = mat(0xFFD24A); c(.445, .445, .1, m, 0, s * .8, 0, 0, 0, 22); break }
    case 'hamster': ear(-.3, s + .02, .16, hm, pk); ear(.3, s + .02, .16, hm, pk); sph(.15, mat(0xFFF1DC), -.1, .17, z - .04, 1, .85, .7); sph(.15, mat(0xFFF1DC), .1, .17, z - .04, 1, .85, .7); part(.1, .1, .03, wh, 0, .04, z + .06, head, { r: .015 }); sph(.05, mat(0x5A2A20), 0, .27, z + .05); break;
    case 'cat': pear(-.24, .17, .34, hm, pk); pear(.24, .17, .34, hm, pk); sph(.12, wh, -.08, .18, z - .03, 1, .8, .7); sph(.12, wh, .08, .18, z - .03, 1, .8, .7); sph(.045, pk, 0, .25, z + .05); [-1, 1].forEach(k => [-.02, .06].forEach(q => { const w = part(.22, .015, .015, dk, k * .3, .17 + q, z + .02, head, { r: .005 }); w.rotation.z = k * (q * 3) })); break;
    case 'fox': pear(-.25, .2, .44, hm, dk); pear(.25, .2, .44, hm, dk); { const q = cone(.2, .42, wh, 0, .2, z + .12, Math.PI / 2, 0, 14); q.scale.z = .8 } sph(.06, dk, 0, .22, z + .32); break;
    case 'penguin': part(.62, .5, .05, wh, 0, .06, z - .02, head, { r: .02 }); { const q = cone(.1, .24, mat(0xFF9F1A), 0, .24, z + .14, Math.PI / 2, 0, 12); q.scale.x = 1.5 } break;
    case 'bull': [-1, 1].forEach(k => { const h1 = c(.1, .12, .24, wh, k * .48, s * .8, 0, 0, k * 1.35); const h2 = cone(.1, .34, wh, k * .62, s * .8 + .17, 0, 0, k * -.12) }); part(.46, .26, .2, mat(0xF7DDB0), 0, .02, z + .05, head, { r: .09 }); [-1, 1].forEach(k => sph(.035, dk, k * .1, .17, z + .16)); { const t = mesh(new T.TorusGeometry(.09, .022, 8, 16), mat(0xFFFFFF, { metalness: .8, roughness: .2 }), 0, .06, z + .17, head) } break;
    case 'bear': ear(-.31, s + .02, .15, hm, mat(0xC9986A)); ear(.31, s + .02, .15, hm, mat(0xC9986A)); sph(.2, mat(0xC9986A), 0, .16, z - .02, 1.1, .85, .8); sph(.06, dk, 0, .25, z + .13); break;
    case 'whale': part(.72, .24, .06, mat(0xDCE8F5), 0, .02, z - .03, head, { r: .03 }); [-1, 1].forEach(k => { const q = sph(.1, mat(0x9BE0FF, { emissive: 0x4FB8F0, emissiveIntensity: .4 }), k * .08, s + .2, 0, .6, 1.3, .6); q.rotation.z = k * -.5 }); c(.05, .05, .16, mat(0x9BE0FF), 0, s + .06, 0); break;
    case 'shark': { const q = cone(.3, .52, hm, 0, s + .18, -.08, -.25, 0, 4); q.scale.x = .35 } part(.6, .16, .06, wh, 0, .08, z - .02, head, { r: .03 }); for (let k = -2; k <= 2; k++) cone(.045, .09, wh, k * .11, .06, z + .05, Math.PI, 0, 4); break;
    case 'parrot': { const q = cone(.13, .3, mat(0xFFC21A), 0, .22, z + .12, Math.PI / 2 + .35, 0, 12); q.scale.x = .8 } [[0xE8432F, 0], [0xFFC21A, -.14], [0x2E8BFF, -.27]].forEach(([cc, zz], k) => { const f = sph(.09, mat(cc), 0, s + .12 - k * .02, zz + .06, .5, 2.1 - k * .3, 1); f.rotation.x = -.35 }); break;
    case 'dragon': [-1, 1].forEach(k => cone(.09, .5, mat(0xE8432F), k * .24, s + .16, -.12, -.5)); part(.5, .24, .26, hm, 0, .03, z + .08, head, { r: .09 }); [-1, 1].forEach(k => sph(.035, dk, k * .13, .2, z + .2)); [0, 1, 2].forEach(k => cone(.08, .2, mat(0xE8432F), 0, s + .06 - k * .16, -.12 - k * .17, -.5 - k * .4, 0, 4)); break;
    case 'robot': c(.03, .03, .3, mat(0x888888), 0, s + .14, 0); sph(.085, mat(0xFF3B6B, { emissive: 0xFF3B6B, emissiveIntensity: 1.5 }), 0, s + .32, 0); [-1, 1].forEach(k => c(.12, .12, .1, mat(0x6E7A8A, { metalness: .6, roughness: .3 }), k * .43, .38, 0, 0, Math.PI / 2)); part(.68, .5, .03, mat(0x10182A, { roughness: .25 }), 0, .12, z - .01, head, { r: .012 }); break;
    case 'astro': { const hl = mesh(new T.SphereGeometry(.62, 18, 14), new T.MeshStandardMaterial({ color: 0xCDEBFF, transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false }), 0, s / 2, 0, head, { noCast: true }); hl.renderOrder = 2; break }
    case 'void': { const r = mesh(new T.TorusGeometry(.62, .05, 8, 28), mat(0xA24CFF, { emissive: 0xA24CFF, emissiveIntensity: 2 }), 0, s / 2, 0, head); r.rotation.x = Math.PI / 2; break }
  }
}
// tails, fins and wings on the body: bx(joint, w, h, d, material, x, y, z, radius) in standing coordinates
function tail(look, hm, add) {
  const wh = mat(0xffffff), red = mat(0xE8432F), S1 = (j, r, m, x, y, z, sx, sy, sz, rx) => { const q = add(j, new T.SphereGeometry(r, 12, 9), m, x, y, z); q.scale.set(sx, sy, sz); if (rx) q.rotation.x = rx };
  if (look === 'fox') { S1(LT, .2, hm, 0, 1.02, -.5, 1, 1, 1.9, .5); S1(LT, .19, hm, 0, 1.32, -.78, 1, 1.5, 1, -.2); S1(LT, .13, wh, 0, 1.6, -.76, 1, 1.3, 1) }
  if (look === 'cat') { S1(LT, .08, hm, 0, 1.02, -.42, 1, 1, 2.4, .3); S1(LT, .08, hm, 0, 1.24, -.6, 1, 2.6, 1); S1(LT, .085, hm, 0, 1.46, -.54, 1, 1, 1.4, .5) }
  if (look === 'dragon') { S1(LT, .2, hm, 0, .92, -.42, 1, .9, 1.8, -.3); S1(LT, .13, hm, 0, .72, -.82, 1, .9, 2, -.2); [-1, 1].forEach(k => S1(UT, .3, red, k * .5, 1.75, -.42, 1.3, .9, .12)) }
  if (look === 'shark') { S1(UT, .26, hm, 0, 1.75, -.36, .22, 1.1, 1, -.5); S1(LT, .16, hm, 0, 1, -.46, .5, .9, 1.8); S1(LT, .2, hm, 0, 1.08, -.8, .22, 1.7, .7, -.3) }
  if (look === 'whale') { S1(LT, .17, hm, 0, 1, -.46, .8, .8, 1.8); [-1, 1].forEach(k => S1(LT, .2, hm, k * .2, 1.04, -.86, 1.2, .25, .8)) }
  if (look === 'bunny' || look === 'hamster' || look === 'bear') S1(LT, look === 'bunny' ? .17 : .1, look === 'bunny' ? wh : hm, 0, 1.06, -.32, 1, 1, 1);
  if (look === 'parrot') { [[0xE8432F, -.1], [0xFFC21A, 0], [0x2E8BFF, .1]].forEach(([c, x]) => S1(LT, .1, mat(c), x, .92, -.46, .6, .4, 3, -.4)) }
  if (look === 'penguin') S1(LT, .12, hm, 0, .94, -.32, 1.3, .5, 1.6, -.3);
}
function faceKind(look) { if (look === 'robot') return 'robot'; if (look === 'shades') return 'cool'; if (ANIMAL.has(look)) return 'animal'; return 'smile' }

/* ---------- hair: a closed rounded shell over the head plus a few locks, `cap` = a hat covers the top ---------- */
const HAIRC = ['#2B1B12', '#4A2E1B', '#7A4A24', '#B9783A', '#E3B95B', '#23222B', '#A33B1E', '#8C8F99', '#5B3A8C', '#C9485B'];
function hair(head, style, col, s, cap) {
  const m = mat(new T.Color(col).getHex(), { roughness: .75 }), w = s + .06, h = s / 2, p = (a, b, d, x, y, z, r, rx, rz, ry) => { const q = mesh(rboxC(a, b, d, r === undefined ? .08 : r), m, x, y + b / 2, z, head); q.rotation.set(rx || 0, ry || 0, rz || 0); return q };
  const ball = (r, x, y, z) => mesh(new T.SphereGeometry(r, 10, 8), m, x, y, z, head);
  // shell from height y0 up to just above the head; the front edge stays behind the face
  const shell = (y0, dp) => cap ? p(w + .08, s * .7 - Math.min(y0, .16), s * .56, 0, Math.min(y0, .16), -.25, .12) : p(w + .1, s + .07 - y0, s * (dp || .92), 0, y0, -.09, .2);
  const locks = (y0, z, d) => cap ? [-1, 1].forEach(k => p(.07, s * .68 - y0 - .02, .14, k * (w / 2 + .01), y0 + .02, .12, .03)) : [-1, 1].forEach(k => p(.1, s * .66 - y0, d || .2, k * (w / 2 + .012), y0, z === undefined ? h - .16 : z, .045));
  switch (style) {
    case 'short': shell(.3); locks(.36); if (!cap) { p(w * .62, .19, .2, -.12, s - .16, h - .03, .09, .1, .16); p(w * .42, .17, .19, .22, s - .15, h - .03, .08, .1, -.3) } break;
    case 'side': shell(.28); locks(.32); if (!cap) { p(w + .1, .24, s * .8, .03, s - .06, .05, .12, .06, -.13); p(w * .72, .2, .2, .1, s - .17, h - .02, .09, .1, -.2) } break;
    case 'spiky': shell(.32); locks(.4); if (!cap) [[0, .1, .3], [-.24, .06, .2], [.24, .06, .2], [-.13, .24, .16], [.14, .25, .16], [0, -.12, .28], [-.24, -.16, .2], [.24, -.16, .2]].forEach(([x, z, k]) => { const c = mesh(new T.ConeGeometry(.15, .26 + k * .5, 8), m, x, s + .08 + k * .2, z, head); c.rotation.set(z * 1.6 + .1, 0, -x * 1.7) }); break;
    case 'curly': shell(.3); if (!cap) [[-.28, .34], [0, .38], [.28, .34], [-.36, .04], [.36, .04], [0, .06], [-.24, -.26], [.24, -.26], [0, -.34]].forEach(([x, z], i) => ball(.19 + (i % 3) * .02, x, s + .02 - Math.abs(x) * .14, z)); [-1, 1].forEach(k => { ball(.15, k * (w / 2), s * .62, .1); ball(.16, k * (w / 2), s * .4, -.12) }); [-.24, 0, .24].forEach(x => ball(.18, x, s * .36, -h - .02)); break;
    case 'bob': shell(-.02); [-1, 1].forEach(k => p(.13, s * .8, .3, k * (w / 2 + .02), -.02, h - .24, .06)); if (!cap) p(w * .92, .2, .16, 0, s - .2, h - .01, .07); break;
    case 'long': shell(-.1); p(w + .06, .86, .22, 0, -.7, -h - .04, .1); [-1, 1].forEach(k => p(.15, 1.1, .2, k * (w / 2 + .01), -.46, h - .2, .07)); if (!cap) [-1, 1].forEach(k => p(w * .54, .19, .17, k * .2, s - .16, h - .02, .08, .08, k * -.28)); break;
    case 'pony': shell(.3); locks(.3); ball(.15, 0, s * .8, -h - .16); p(.24, .7, .22, 0, .04, -h - .24, .1, -.12); if (!cap) p(w * .8, .19, .18, -.05, s - .17, h - .02, .08, .1, .14); break;
    case 'bun': shell(.3); locks(.3); if (!cap) { ball(.23, 0, s + .22, -.14); [-1, 1].forEach(k => p(w * .52, .18, .17, k * .2, s - .15, h - .02, .08, .08, k * -.24)) } break;
    case 'buzz': cap ? shell(.4) : p(w + .05, s * .52, s * .86, 0, s * .52, -.07, .18); break;
  }
}
/* ---------- building one character ---------- */
const avMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 });
const RIGC = {}; // merged geometry of characters that appear more than once (workers)
const plain = m => m.isMeshStandardMaterial && !m.transparent && !m.map && m.metalness < .3 && m.emissive.getHex() === 0 && !m.userData.own;
const C_ = c => mat(new T.Color(c).getHex());
// moves every mesh under the bones into skinned geometry, grouped by material
function mergeRig(bones, root) {
  root.updateMatrixWorld(true); const by = new Map(), V = new T.Vector3(), N3 = new T.Matrix3(), kill = [];
  bones.forEach((b, bi) => b.children.slice().forEach(c => { if (c.isBone) return; kill.push(c); c.traverse(o => { if (!o.isMesh) return; const m = o.material.userData.to || (plain(o.material) ? avMat : o.material); if (!by.has(m)) by.set(m, []); by.get(m).push([o, bi]) }) }));
  const res = [];
  by.forEach((list, m) => {
    let n = 0; list.forEach(([o]) => { n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count });
    const P3 = new Float32Array(n * 3), No = new Float32Array(n * 3), Co = m.vertexColors ? new Float32Array(n * 3) : null, SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4); let k = 0;
    list.forEach(([o, bi]) => {
      const gp = o.geometry.attributes.position, gn = o.geometry.attributes.normal, ix = o.geometry.index, cnt = ix ? ix.count : gp.count, c = o.material.color; N3.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < cnt; i++, k++) {
        const j = ix ? ix.getX(i) : i; V.fromBufferAttribute(gp, j).applyMatrix4(o.matrixWorld).toArray(P3, k * 3); V.fromBufferAttribute(gn, j).applyMatrix3(N3).normalize().toArray(No, k * 3);
        if (Co) { Co[k * 3] = c.r; Co[k * 3 + 1] = c.g; Co[k * 3 + 2] = c.b } SI[k * 4] = bi; SW[k * 4] = 255;
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P3, 3)); g.setAttribute('normal', new T.BufferAttribute(No, 3)); if (Co) g.setAttribute('color', new T.BufferAttribute(Co, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4, true)); res.push([g, m]);
  });
  kill.forEach(c => c.parent.remove(c)); return res;
}
const RIGSPH = new T.Sphere(new T.Vector3(0, 1.7, 0), 3.2);
/* o: shirt, pants, skin, look, hat, hair, hairc, tie, hood, fit (suit, tee, polo, hoodie, vest, apron, overall), capc, shoes,
      mat / matH (special materials for body and head), key (cache key) */
function makeAvatar(o) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const bones = JN.map((n, i) => { const b = new T.Bone(); b.name = n; const p = JP[i], a = JR[i], q = p < 0 ? [0, 0, 0] : JR[p]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); return b }); bones.forEach((b, i) => (JP[i] < 0 ? body : bones[JP[i]]).add(b)); const gb = GEAR[o.gear]; if (gb) gearBones(bones, body, o.lo);
  const s = (o.look === 'whale' || o.look === 'golem') ? .96 : .84, hw = s + .06, fk = o.look === 'ghost' ? null : (o.girl && faceKind(o.look) === 'smile' ? 'girl' : faceKind(o.look));
  let geos = o.key && RIGC[o.key];
  if (!geos) { LO = o.lo ? 1 : 0;
    const sp = !!o.mat, sh = o.mat || C_(o.shirt), pa = o.matP || C_(o.pants || '#46536E'), skin = o.mat || C_(o.skin || '#F2C08B'), hc = o.matH || C_(HEADC[o.look] || o.skin || '#F2C08B'), fit = sp ? '' : o.fit || 'polo';
    const paw = !sp && HEADC[o.look] && !o.mat ? hc : skin, shoe = C_(o.shoes || '#2B2E38'), sole = C_(o.sole || '#8E99A6'), wh = C_('#FFFFFF'), dark = new T.Color(o.shirt || '#888').multiplyScalar(.74), dk = mat(dark.getHex());
    // box on joint j, given in standing body coordinates (y = bottom)
    const bx = (j, w, h, d, m, x, y, z, r) => mesh(r > .06 ? rboxC(w, h, d, r) : rboxL(w, h, d, r === undefined ? .05 : r), m, x - JR[j][0], y + h / 2 - JR[j][1], z - JR[j][2], bones[j]);
    const add = (j, geo, m, x, y, z) => mesh(geo, m, x - JR[j][0], y - JR[j][1], z - JR[j][2], bones[j]);
    const cyl = (j, r, w, m) => { const c = mesh(geoCyl(r, r, w, 14), m, 0, 0, 0, bones[j]); c.rotation.z = Math.PI / 2 };
    const over = fit === 'overall';
    bx(LT, .92, .34, .5, pa, 0, .93, 0, .13); bx(UT, .98, .86, .53, sh, 0, 1.21, 0, .17); add(UT, geoCyl(.19, .21, .16, 14), skin, 0, 2.06, 0);
    if (!sp && !over) { bx(LT, .95, .09, .525, C_('#3A2618'), 0, 1.17, 0, .035); bx(LT, .15, .11, .03, mat(0xE8C04A), 0, 1.16, .262, .015) }
    [[LUA, LLA, LH, LUL, LLL, LF, 1], [RUA, RLA, RH, RUL, RLL, RF, -1]].forEach(([ua, la, ha, ul, ll, ft, sd]) => {
      const x = sd * AX, lx = sd * LX, bare = !sp && (fit === 'tee' || fit === 'vest' || fit === 'apron'), slv = bare ? skin : sh;
      bx(ua, .33, .6, .38, slv, x, 1.42, 0, .15); if (bare) bx(ua, .36, .36, .41, sh, x, 1.7, 0, .15); // shoulder and upper arm
      cyl(la, .155, .29, slv); bx(la, .315, .46, .35, slv, x, 1.07, 0, .13); if (fit === 'suit') bx(la, .325, .07, .36, wh, x, 1.06, 0, .03); if (fit === 'hoodie') bx(la, .345, .1, .38, dk, x, 1.06, 0, .045);
      bx(ha, .3, .3, .32, paw, x, .84, .01, .135); bx(ha, .11, .17, .13, paw, x - sd * .13, .95, .13, .05);
      bx(ul, .45, .6, .48, pa, lx, .46, 0, .13); cyl(ll, .205, .42, pa); bx(ll, .43, .5, .44, pa, lx, .1, 0, .1);
      bx(ft, .45, .2, .66, shoe, lx, .035, .08, .095); bx(ft, .47, .07, .69, sole, lx, 0, .08, .03);
    });
    if (!sp) {
      if (fit === 'suit') {
        bx(UT, .32, .52, .03, wh, 0, 1.46, .254, .012); [-1, 1].forEach(k => { const l = bx(UT, .15, .56, .04, dk, k * .16, 1.42, .264, .018); l.rotation.z = k * -.24 }); bx(UT, .05, .05, .02, dk, 0, 1.36, .27, .01); bx(UT, .05, .05, .02, dk, 0, 1.27, .27, .01); bx(UT, .15, .06, .02, wh, .3, 1.68, .268, .01);
        const tm = C_(o.tie || '#C0262E'); bx(UT, .13, .1, .06, tm, 0, 1.86, .265, .025); bx(UT, .13, .38, .035, tm, 0, 1.49, .272, .014); bx(UT, .46, .1, .46, wh, 0, 1.98, 0, .045);
      } else if (fit === 'polo') { bx(UT, .5, .1, .5, dk, 0, 1.98, 0, .045); bx(UT, .13, .3, .03, dk, 0, 1.68, .254, .012); [1.73, 1.85].forEach(y => bx(UT, .045, .045, .02, wh, 0, y, .272, .01)) }
      else if (fit === 'tee') bx(UT, .46, .07, .46, dk, 0, 2, 0, .03);
      else if (fit === 'hoodie') { bx(UT, .78, .44, .34, dk, 0, 1.68, -.27, .15); bx(UT, .56, .13, .54, dk, 0, 1.96, 0, .06); bx(UT, .58, .26, .05, dk, 0, 1.3, .252, .022); [-1, 1].forEach(k => bx(UT, .035, .24, .025, wh, k * .1, 1.68, .27, .012)) }
      else if (fit === 'vest') { const y = mat(0xFFE14A, { emissive: 0x554400, emissiveIntensity: .4 }); [-1, 1].forEach(k => { bx(UT, .24, .74, .57, C_('#FF7A1A'), k * .33, 1.24, 0, .1); bx(UT, .08, .7, .585, y, k * .27, 1.26, 0, .02) }); bx(UT, 1.0, .09, .575, y, 0, 1.42, 0, .03) }
      else if (fit === 'apron') { bx(UT, .68, .6, .04, wh, 0, 1.24, .255, .018); bx(LT, .78, .36, .05, wh, 0, .8, .262, .022); [-1, 1].forEach(k => bx(UT, .08, .26, .54, wh, k * .28, 1.82, 0, .02)); bx(UT, .46, .09, .5, C_(o.tie || '#E8432F'), 0, 1.98, 0, .035) }
      else if (over) { bx(UT, .7, .46, .04, pa, 0, 1.22, .255, .02); [-1, 1].forEach(k => { bx(UT, .13, .84, .56, pa, k * .28, 1.23, 0, .06); bx(UT, .08, .08, .02, mat(0xE8C04A), k * .28, 1.64, .285, .01) }); bx(LT, .95, .14, .53, pa, 0, 1.16, 0, .05) }
      if (o.pack) { const pk = C_(o.pack); bx(UT, .66, .72, .3, pk, 0, 1.24, -.4, .12); bx(UT, .48, .3, .1, C_('#FFFFFF').color.getHex() === pk.color.getHex() ? dk : mat(pk.color.clone().multiplyScalar(.75).getHex()), 0, 1.3, -.56, .045); [-1, 1].forEach(k => bx(UT, .11, .72, .56, pk, k * .3, 1.3, 0, .05)) }
      if (o.badge) { bx(UT, .02, .4, .02, C_(o.badge), .1, 1.58, .268, .005); bx(UT, .16, .2, .02, wh, .1, 1.4, .272, .01); bx(UT, .1, .06, .02, C_(o.badge), .1, 1.51, .278, .005) }
      if (HEADC[o.look]) tail(o.look, hc, add); if (o.look === 'vampire') bx(UT, 1.1, 1.3, .08, mat(0x7A0F22), 0, .78, -.32, .04);
    }
    mesh(rboxC(hw, s, s, s * .29, 3), hc, 0, s / 2, 0, bones[HD]); if (!HEADC[o.look] && !sp) [-1, 1].forEach(k => { const e = mesh(new T.SphereGeometry(.1, 10, 8), hc, k * hw / 2, s * .42, 0, bones[HD]); e.scale.set(.6, 1.1, .8) });
    const hat = o.hat || o.look, covered = ['cap', 'hardhat', 'chef', 'captain', 'tophat', 'crown', 'wizard', 'winged', 'flatcap', 'elf', 'surfer'].includes(hat);
    if (!sp && !HEADC[o.look] && !['astro', 'ghost', 'mega'].includes(o.look) && o.hair !== 'none') hair(bones[HD], o.hair || 'short', o.hairc || HAIRC[0], s, covered);
    const dg = new T.Group(); dg.scale.set(hw / .76, s / .76, s / .76); bones[HD].add(dg); decorate(dg, o.look, hc, .76, o); if (o.hat) decorate(dg, o.hat, hc, .76, o);
    let kf = null; if (gb) { const K = new Kit(bones, o.mut); gb(K); kf = K.f; if (o.lo) bones[GL].children.slice().forEach(c => bones[GL].remove(c)) } // the left hand stays free at the desk
    geos = mergeRig(bones, g); geos.kf = kf; if (o.key) RIGC[o.key] = geos;
  }
  LO = 0; g.updateMatrixWorld(true); const sk = new T.Skeleton(bones), low = gfxLevel === 'low';
  geos.forEach(([geo, m]) => { const sm = new T.SkinnedMesh(geo, m); sm.castShadow = !m.transparent && !low; sm.receiveShadow = true; sm.boundingSphere = RIGSPH; body.add(sm); sm.bind(sk, new T.Matrix4()) });
  let face = null; if (fk) { face = new T.Mesh(faceGeo(hw, s, s * .29), faceMat(fk)); face.position.set(0, s * .5, s / 2 + (o.look === 'penguin' || o.look === 'robot' ? .03 : .008)); bones[HD].add(face); face.userData.kind = fk }
  const av = { g, body, bones, face, la: bones[LH], ra: bones[RH], head: bones[HD], blinkT: rnd(1, 4), mood: '', moodT: 0, squash: 0, ph: Math.random() * 6, wave: 0, look: null, shared: !!o.key, A: newAnim() }; if (gb) av.gear = Object.assign({ t: Math.random() * 9, w: 0, lo: !!o.lo }, geos.kf);
  sampleClip(CLIP.idle, 0, av.A.out); return av;
}
// the face follows the rounded front of the head, so it never floats in front of it
const FGEO = {}; function faceGeo(w, h, r) { const k = [w, h].join(); if (FGEO[k]) return FGEO[k]; const q = h * .9, g = new T.PlaneGeometry(q, q, 10, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const dx = Math.max(0, Math.abs(a.getX(i)) - (w / 2 - r)), dy = Math.max(0, Math.abs(a.getY(i)) - (h / 2 - r)); a.setZ(i, -(r - Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)))) } g.computeVertexNormals(); return FGEO[k] = g }
let LO = 0; // characters you only see from a few steps away get one bevel step less
const RBC = {}; function rboxC(w, h, d, r, seg) { if (LO) seg = seg > 2 ? 2 : 1; r = Math.min(r, Math.min(w, h, d) * .48); const k = [w, h, d, r, seg || 2].map(v => v.toFixed(3)).join(); return RBC[k] || (RBC[k] = new RoundedBoxGeometry(w, h, d, seg || 2, r)) }
// light rounded box for characters: one bevel step with smooth normals
const RBL = {}; function rboxL(w, h, d, r) { r = Math.min(r, Math.min(w, h, d) * .48); const k = [w, h, d, r].map(v => v.toFixed(3)).join(); return RBL[k] || (RBL[k] = new RoundedBoxGeometry(w, h, d, 1, r)) }
const MOODS = new Set(['happy', 'talk', 'sad', 'sleep', 'wow', 'focus']);
function setFace(av, ex) { if (!av.face) return; const m = faceMat(av.face.userData.kind + (ex ? '_' + ex : '')); if (av.face.material !== m) av.face.material = m }
const SKINS = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC', '#F2C08B'];
const RAINBOW = [];
/* how each worker looks: fit, hair, hair colour, trousers, extras. Workers that are not listed get a look from their number */
const WLOOK = {
  'Coffee Intern': { fit: 'apron', hair: 'pony', hairc: 4, girl: 1, pants: '#3B4A66' }, 'Mail Carrier': { fit: 'polo', hair: 'short', hairc: 1, pack: '#7A4A24', shirt: '#5C7FA8', capc: 0x3D5C86 }, 'Janitor': { fit: 'overall', hair: 'buzz', hairc: 7, pants: '#3D6B8F', shirt: '#E8D9B8' }, 'Bank Teller': { fit: 'suit', hair: 'side', hairc: 2, tie: '#2E8BFF' },
  'Accountant': { fit: 'suit', hair: 'side', hairc: 1, tie: '#1B1B22' }, 'Call Center Agent': { fit: 'polo', hair: 'bob', hairc: 6, girl: 1, badge: '#FF4F8B' }, 'Warehouse Worker': { fit: 'vest', hair: 'buzz', hairc: 0 }, 'Salesperson': { fit: 'suit', hair: 'spiky', hairc: 3, tie: '#FFB000' },
  'Hamster Trader': { fit: 'suit', tie: '#FFB000' }, 'Spreadsheet Nerd': { fit: 'polo', hair: 'curly', hairc: 1, badge: '#7EE33E' }, 'Influencer Parrot': { fit: 'hoodie' }, 'Pizza Tycoon': { fit: 'apron', hair: 'short', hairc: 5 },
  'Stockbroker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#E8432F', pants: '#38415A' }, 'Lawyer Fox': { fit: 'suit', tie: '#1B1B22' }, 'Real Estate Agent': { fit: 'suit', hair: 'long', hairc: 4, girl: 1, tie: '#FF4F8B' }, 'Startup Founder': { fit: 'hoodie', hair: 'short', hairc: 2, pants: '#4A5C7A', shoes: '#FFFFFF' },
  'Banker Cat': { fit: 'suit', tie: '#1C8A14' }, 'Hedge Fund Shark': { fit: 'suit', tie: '#E8432F', pants: '#38415A' }, 'Penguin Auditor': { fit: 'suit', tie: '#0EA5E0' }, 'Yacht Captain': { fit: 'suit', hair: 'short', hairc: 7, tie: '#1F3A5F', pants: '#FFFFFF', shoes: '#FFFFFF' },
  'Oil Baron': { fit: 'suit', hair: 'short', hairc: 7, tie: '#FFC928', pants: '#3B4150' }, 'Gold Rush Grandpa': { fit: 'overall', hair: 'curly', hairc: 7, pants: '#5B4630', shirt: '#C0392B' }, 'The Insider': { fit: 'suit', hair: 'side', hairc: 5, tie: '#1B1B22', pants: '#2E323E' },
  'Podcast Parrot': { fit: 'hoodie', shirt: '#7A35C9' }, 'Pizza Drone': { fit: 'suit', shirt: '#D9412E', tie: '#FFD24A' }, 'Landlord Fox': { fit: 'suit', shirt: '#7A4A24', tie: '#FFB000' }, 'Hamster Banker': { fit: 'suit', shirt: '#1F3A5F', tie: '#FFC928' }, 'Court Shark': { fit: 'suit', shirt: '#23262E', tie: '#FFFFFF' }, 'Oil Admiral': { fit: 'suit', hair: 'short', hairc: 7, shirt: '#14161D', tie: '#FFC928' }, 'Treasure Golem': { fit: 'overall', pants: '#5B4630', shirt: '#D9A400' }, 'Market Mech': { fit: 'suit', shirt: '#D9A400', tie: '#E8432F' }, 'Dragon Hamster': { fit: 'suit', shirt: '#7A0F22', tie: '#FFC928' },
  'Christmas Elf Accountant': { fit: 'polo', hair: 'none' }, 'Vampire Banker': { fit: 'suit', hair: 'side', hairc: 5, tie: '#C0262E', pants: '#2E323E' }, 'Surf Investor': { fit: 'tee', hair: 'long', hairc: 4, pants: '#22A7C9' }, 'Mercury, God of Trade': { fit: 'tee', hair: 'curly', hairc: 4, pants: '#F4F6F8' }, 'King Midas': { fit: 'suit', hair: 'long', hairc: 7, tie: '#FFC928', pants: '#7A1030' }
};
const HSTY = ['short', 'side', 'spiky', 'curly', 'bob', 'long', 'pony', 'bun', 'buzz'], GIRLS = new Set(['bob', 'long', 'pony', 'bun']);
function workerAvatar(k, lo) {
  const { u, m } = parseK(k), tc = TIERS[u.t].c, key = 'w' + u.id + '|' + m + (lo ? '|lo' : ''); let mt = null, mh = null;
  if (!RIGC[key]) {
    if (m === 1) mt = mat(0xFFC928, { metalness: .9, roughness: .25, emissive: 0x5a3c00, emissiveIntensity: .25 });
    if (m === 2) mt = mat(0x9BEAFF, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a7fa0, emissiveIntensity: .4 });
    if (m === 3 || u.look === 'mega') { mt = new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: .6, roughness: .3 }); mt.userData.own = 1; RAINBOW.push(mt); if (u.look === 'mega') mh = mt }
    if (u.look === 'ghost') { mt = new T.MeshStandardMaterial({ color: 0xDDE6F2, transparent: true, opacity: .32, roughness: .2 }); mh = mt }
  }
  const w = WLOOK[u.name] || {};
  return makeAvatar(Object.assign({ key, gear: u.name, look: u.look, skin: SKINS[u.id % SKINS.length], fit: u.t >= 4 ? 'suit' : 'polo', hair: HSTY[u.id % 9], tie: u.t >= 4 ? '#ffffff' : null, pants: u.t >= 4 ? '#' + new T.Color(tc).lerp(new T.Color('#1B2030'), .78).getHexString() : null }, w, m ? { mut: m, pants: ['#8A5C0C', '#2C6E9C', '#2B2145'][m - 1] } : null, { shirt: w.shirt || tc, hairc: HAIRC[w.hairc === undefined ? u.id % 10 : w.hairc], mat: mt, matH: mh, lo }));
}
// a random passer-by
function townie(i) { const h = HSTY[i * 5 % 9]; return { lo: 1, shirt: ['#2E8BFF', '#45C25B', '#FFB000', '#A24CFF', '#FF4F8B', '#0EA5E0', '#E8432F', '#22D3FF', '#7EE33E', '#FFD24A'][i % 10], pants: ['#46536E', '#5F7699', '#7A6044', '#3B4150', '#8A98A6'][i * 3 % 5], fit: ['tee', 'suit', 'hoodie', 'polo', 'tee', 'suit', 'hoodie'][i % 7], tie: '#C0262E', hair: h, girl: GIRLS.has(h), hairc: HAIRC[i * 7 % 10], skin: SKINS[i % 6], look: ['human', 'cap', 'glasses', 'headset', 'human', 'human', 'shades', 'human', 'cap', 'human'][i % 10], capc: [0x2E8BFF, 0xE8432F, 0x22283A][i % 3], shoes: ['#23252C', '#FFFFFF', '#E8432F'][i % 3], pack: i % 5 === 2 ? '#3B6EA5' : null, key: 't' + i } }
function blobShadow(r) { const b = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TX.blob, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; return b }

/* ================= GEAR: every worker fights with a tool of their own =================
   Weapons, holo screens, wings, capes and things that float around them, all built from simple shapes. The parts hang on five
   extra bones (right grip, left grip, float, left wing, right wing) and are merged into the character, so a worker with
   gear needs only one to three draw calls more. At a desk the weapon is carried on the back.
   Shapes: b box, c cylinder, n cone, o ball, t ring, e flat shape with thickness. Middle of the shape = x, y, z.
   Colours: '#hex' = normal, M() = metal, G() = glows, H() = see-through hologram. In a hand: grip at 0, the blade goes up (+y), front = +z. */
const GR = 15, GL = 16, OB = 17, WL = 18, WR = 19, TOK = {}, GMAT = {};
function gmat(k) {
  if (GMAT[k]) return GMAT[k]; let m;
  if (k === 'm') { m = new T.MeshStandardMaterial({ vertexColors: true, metalness: .82, roughness: .3, envMap: envTex }); m.envMapIntensity = 1 }
  if (k === 'g') m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  if (k === 'h') m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  return GMAT[k] = m
}
const tok = (kind, c, i) => { const k = kind + c + i; return TOK[k] || (TOK[k] = { color: new T.Color(c).multiplyScalar(i), userData: { to: gmat(kind) } }) };
const M = c => LO ? mat(new T.Color(c).getHex()) : tok('m', c, 1), G = (c, i) => tok('g', c, i || 1.25), H = c => tok('h', c, 1), mk = c => typeof c === 'string' ? mat(new T.Color(c).getHex()) : c;
const GOLD_ = '#F5B52E', STEEL = '#B9C4D2', INK = '#1B1F2B', RGOLD = '#E08A3C';
// Gold, Diamond and Rainbow versions: the whole outfit takes the colour, so you see it from far away
const MUTG = [['#7A4A06', '#FFD95E'], ['#1C86D8', '#D6F6FF']], TC = new T.Color(), THSL = {};
function mutTint(m, k, x, y) {
  const to = m.userData.to, glow = to && to !== gmat('m'); if (k < 3 && glow) return m; m.color.getHSL(THSL); const l = Math.sqrt(THSL.l);
  if (k === 3) TC.setHSL((((y * .32 + x * .22 + THSL.h * .15) % 1) + 1) % 1, .9, glow ? .58 : .42 + l * .2); else TC.set(MUTG[k - 1][0]).lerp(new T.Color(MUTG[k - 1][1]), clamp(l * 1.15, 0, 1));
  return { color: TC.clone(), userData: { to: glow ? to : LO ? avMat : gmat('m') } }
}
class Kit {
  constructor(bones, mut) { this.mut = mut || 0; this.B = bones; this.g = null; this.f = { spin: 0, r: 0, l: 0, wing: 0 } }
  to(bone, x, y, z, rx, ry, rz, s) { const g = this.g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); g.rotation.set(rx || 0, ry || 0, rz || 0); if (s) g.scale.setScalar(s); this.B[bone].add(g); return this }
  R(s, y) { this.f.r = 1; return this.to(GR, 0, y || 0, 0, 0, 0, 0, s) } L(s, y) { this.f.l = 1; return this.to(GL, 0, y || 0, 0, 0, 0, 0, s) }
  F(spin) { if (spin) this.f.spin = spin; return this.to(OB) }
  body(x, y, z, rx, ry, rz) { return this.to(UT, x || 0, (y || 1.26) - 1.26, z || 0, rx, ry, rz) } // standing coordinates on the chest
  put(geo, c, x, y, z, o) { let m = mk(c); if (this.mut) { const p = this.g.position; m = mutTint(m, this.mut, p.x + (x || 0), p.y + (y || 0)) } const q = mesh(geo, m, x || 0, y || 0, z || 0, this.g); if (o) { q.rotation.set(o.x || 0, o.y || 0, o.z || 0); if (o.s) q.scale.set(o.s[0], o.s[1], o.s[2]) } return this }
  b(w, h, d, c, x, y, z, o) { return this.put(rboxL(w, h, d, o && o.r !== undefined ? o.r : Math.min(.05, Math.min(w, h, d) * .3)), c, x, y, z, o) }
  c(a, b, h, c, x, y, z, o) { return this.put(geoCyl(a, b, h, LO ? 10 : (o && o.n) || 16), c, x, y, z, o) }
  n(r, h, c, x, y, z, o) { return this.put(new T.ConeGeometry(r, h, (o && o.n) || 12), c, x, y, z, o) }
  o(r, c, x, y, z, o) { return this.put(new T.SphereGeometry(r, LO ? 10 : 14, LO ? 7 : 10), c, x, y, z, o) }
  t(R, r, c, x, y, z, o) { return this.put(new T.TorusGeometry(R, r, 6, (o && o.n) || 24, o && o.a || 6.2832), c, x, y, z, o) }
  e(pts, d, c, x, y, z, o) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), v = Math.min(.035, d * .35), g = new T.ExtrudeGeometry(s, { depth: d - v * 2, bevelEnabled: true, bevelThickness: v, bevelSize: v, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + v); return this.put(g, c, x, y, z, o) }
  grip(h, c, r, y) { return this.c(r || .06, r || .06, h, c, 0, y || 0, 0).o((r || .06) * 1.6, M(GOLD_), 0, (y || 0) - h / 2, 0) }
  on(j) { return this.to(j, -JR[j][0], -JR[j][1], -JR[j][2]) } // parts on joint j in standing coordinates
  // armour over the suit. w: c chest, a arms, l legs
  armor(c, t, w) {
    w = w || 'cal';
    if (w.includes('c')) { this.on(UT); this.e([[-.47, .28], [-.2, .34], [0, .26], [.2, .34], [.47, .28], [.5, -.02], [.24, -.26], [0, -.34], [-.24, -.26], [-.5, -.02]], .13, c, 0, 1.71, .27); this.b(.9, .66, .12, c, 0, 1.66, -.27, { r: .04 }); this.b(.7, .1, .1, c, 0, 1.36, .255); this.b(.62, .045, .115, t, 0, 1.445, .25, { r: .01 }); this.on(LT); this.b(1, .13, .57, c, 0, 1.2, 0, { r: .04 }); this.e([[-.15, .1], [.15, .1], [.17, -.04], [0, -.18], [-.17, -.04]], .09, t, 0, 1.2, .29) }
    if (w.includes('a')) [[LLA, 1], [RLA, -1]].forEach(([j, k]) => { this.on(j); this.b(.4, .3, .44, c, k * AX, 1.2, 0, { r: .07 }); this.b(.425, .05, .465, t, k * AX, 1.31, 0, { r: .02 }) });
    if (w.includes('l')) [[LLL, LUL, 1], [RLL, RUL, -1]].forEach(([j, q, k]) => { this.on(j); this.b(.49, .34, .52, c, k * LX, .33, .005, { r: .07 }); this.b(.505, .05, .54, t, k * LX, .2, .005, { r: .02 }); this.on(q); this.e([[-.17, .1], [0, .17], [.17, .1], [.13, -.12], [0, -.18], [-.13, -.12]], .1, c, k * LX, .6, .26) });
    return this }
  // clothes: shoulder pads, cape, glowing core on the chest, visor over the eyes, belt
  pads(c, trim, big) { const s = big || 1;[[LUA, 1], [RUA, -1]].forEach(([j, k]) => { this.to(j, k * .03, .1, 0); this.o(.3 * s, c, 0, 0, 0, { s: [1, .72, 1.05] }); if (trim) this.t(.285 * s, .035, trim, 0, -.05, 0, { x: Math.PI / 2 }) }); return this }
  spikes(c) { [[LUA, 1], [RUA, -1]].forEach(([j, k]) => { this.to(j, k * .06, .22, 0);[-.12, .12].forEach(z => this.n(.085, .3, c, k * .06, .06, z, { z: -k * .55 })) }); return this }
  cape(c, lin, len) { const L = len || 1.25; this.body(0, 1.98, -.3); this.b(.98, .16, .12, c, 0, 0, 0); this.b(1.06, L * .52, .07, c, 0, -L * .27, -.06, { x: .1 }); this.b(1.24, L * .52, .07, c, 0, -L * .74, -.15, { x: .17 }); if (lin) this.b(1.26, .07, .085, lin, 0, -L * .99, -.2, { x: .17 }); return this }
  core(c, ring) { this.body(0, 1.68, .35); this.c(.15, .15, .05, ring || M(STEEL), 0, 0, 0, { x: Math.PI / 2 }); this.c(.1, .1, .065, c, 0, 0, .005, { x: Math.PI / 2 }); return this }
  visor(c, f) { this.to(HD, 0, .45, .44); this.b(.8, .2, .1, c, 0, 0, 0, { r: .05 }); if (f) this.b(.94, .07, .5, f, 0, .1, -.24, { r: .03 }); return this }
  wings(s, fn) { this.f.wing = s;[[WL, 1], [WR, -1]].forEach(([j, k]) => { this.to(j); fn(k) }); return this }
  coin(r, x, y, z, o) { this.c(r, r, r * .3, M(GOLD_), x, y, z, Object.assign({ x: Math.PI / 2 }, o)); return this.b(r * .3, r * 1, r * .42, '#FFF0B0', x, y, z, { y: o && o.y || 0, r: .01 }) }
  screen(w, h, c, x, y, z, ry, seed) { const g0 = this.g, g = this.g = new T.Group(); g.position.set(x, y, z); g.rotation.set(0, ry || 0, 0); g0.add(g); this.b(w, h, .02, H(c), 0, 0, 0, { r: .005 }); [[0, h / 2, w, .035], [0, -h / 2, w, .035]].forEach(q => this.b(q[2], q[3], .035, G(c), q[0], q[1], 0, { r: .005 })); [[-w / 2, h], [w / 2, h]].forEach(q => this.b(.035, q[1], .035, G(c), q[0], 0, 0, { r: .005 })); let s = seed || 3; const n = Math.max(3, Math.round(h / .13)); for (let i = 1; i < n; i++) { s = s * 16807 % 2147483647; const l = w * (.25 + (s % 100) / 180); this.b(l, .035, .03, G(i % 3 ? c : '#FFFFFF', i % 3 ? 1 : .9), -w / 2 + .08 + l / 2, h / 2 - i * h / n, .01, { r: .004 }) } this.g = g0; return this }
  candle(c, x, y, z, w, h, wick) { this.b(w, h, w * .7, c, x, y, z, { r: .015 }); return this.b(w * .16, h + (wick || .2), w * .16, c, x, y, z, { r: .005 }) }
}
const arrowPts = (w, h, sw) => [[-sw, 0], [sw, 0], [sw, h * .55], [w, h * .55], [0, h], [-w, h * .55], [-sw, h * .55]], bladePts = (w, h) => [[-w, 0], [w, 0], [w * .86, h * .8], [0, h], [-w * .86, h * .8]];
const GEAR = {
  /* common */
  'Coffee Intern': k => { k.R().grip(.44, '#3A2618').c(.2, .15, .62, '#F7EFE2', 0, .56, 0).c(.215, .19, .26, '#7A4A24', 0, .54, 0).c(.225, .225, .08, '#FFFFFF', 0, .9, 0).c(.05, .05, .3, '#E8432F', .06, 1.05, 0, { z: -.2 }).o(.1, '#FFFFFF', -.05, 1.12, 0).o(.075, '#FFFFFF', .02, 1.28, .02).o(.05, '#FFFFFF', -.04, 1.42, 0); k.body(0, 1.6, -.42).c(.24, .24, .7, M('#D9DEE6'), 0, 0, 0).c(.25, .25, .1, '#E8432F', 0, .2, 0).o(.07, G('#FF5A3C'), 0, 0, -.24) },
  'Mail Carrier': k => { k.R().grip(.4, '#3A2618').c(.13, .13, 1.15, '#E9D3A8', 0, .72, 0).c(.14, .14, .1, '#C0392B', 0, .4, 0).c(.14, .14, .1, '#C0392B', 0, 1.05, 0).c(.15, .15, .05, '#8A5A2B', 0, 1.3, 0); k.L(1, .1).b(.86, .62, .1, '#FDF6E3', 0, .1, .16).e([[-.42, .3], [.42, .3], [0, -.06]], .05, '#E6D8B8', 0, .1, .225).c(.1, .1, .06, G('#FF4A3C'), 0, .1, .26, { x: Math.PI / 2 }) },
  'Janitor': k => { k.R().c(.045, .045, 2.3, '#B07A3E', 0, .25, 0).c(.09, .09, .14, M(STEEL), 0, 1.35, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; k.c(.045, .075, .52, i % 2 ? '#8FD8FF' : '#FFFFFF', Math.cos(a) * .13, 1.58, Math.sin(a) * .13, { x: Math.sin(a) * -.35, z: Math.cos(a) * -.35 + Math.PI }) } k.o(.1, G('#5FD0FF'), .3, 1.75, 0).o(.06, G('#5FD0FF'), -.34, 1.6, .1).o(.045, G('#FFFFFF'), .1, 1.98, .1) },
  'Bank Teller': k => { k.R().grip(.4, INK).b(.28, .34, .3, M('#3E7DD8'), 0, .34, 0); for (let i = 0; i < 6; i++) k.c(.19, .19, .11, M(i % 2 ? GOLD_ : '#FFD978'), 0, .58 + i * .125, 0); k.L().c(.2, .2, .28, M(GOLD_), 0, .1, .1).c(.21, .21, .07, '#2E8BFF', 0, .1, .1) },
  /* uncommon */
  'Accountant': k => { k.R().grip(.36, '#F2A8B4', .1).c(.1, .1, 1.35, '#FFC928', 0, .85, 0, { n: 6 }).c(.105, .105, .12, M(STEEL), 0, .2, 0).n(.1, .3, '#F3D9B1', 0, 1.67, 0, { n: 6 }).n(.045, .13, INK, 0, 1.76, 0, { n: 6 }); k.L(1, .1).b(.8, 1.05, .14, '#2B3142', 0, .12, .16).b(.64, .24, .06, G('#8CFFAA', .9), 0, .46, .23); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) k.b(.16, .14, .06, c === 2 ? '#FF7A3C' : '#E6ECF4', -.22 + c * .22, .16 - r * .2, .23) },
  'Call Center Agent': k => { k.R().grip(.36, INK).n(.36, .7, '#FF4F8B', 0, .72, 0, { x: Math.PI, n: 18 }).t(.35, .05, '#FFFFFF', 0, 1.06, 0, { x: Math.PI / 2 }).c(.09, .12, .22, '#FFFFFF', 0, .3, 0);[1.25, 1.45].forEach((y, i) => k.t(.24 + i * .14, .028, G('#FF8CB8'), 0, y, 0, { x: Math.PI / 2 })); k.visor(G('#22D3FF', .9), '#2B3142'); k.F().screen(.6, .42, '#22D3FF', 1.02, .55, .35, -.45, 7) },
  'Warehouse Worker': k => { k.R().c(.06, .06, 1.7, '#8A5A2B', 0, .4, 0).b(.86, .6, .6, '#C98F4E', 0, 1.3, 0).b(.9, .1, .64, '#8A5A2B', 0, 1.06, 0).b(.9, .1, .64, '#8A5A2B', 0, 1.54, 0).b(.1, .56, .64, '#8A5A2B', -.38, 1.3, 0).b(.1, .56, .64, '#8A5A2B', .38, 1.3, 0).e(arrowPts(.13, .32, .055), .04, '#E8432F', 0, 1.14, .32); k.pads('#FFC21A', INK) },
  'Salesperson': k => { k.R().grip(.36, INK).b(.98, .68, .24, '#8E3B22', 0, .62, 0, { r: .06 }).b(1, .08, .26, M(GOLD_), 0, .66, 0).t(.13, .035, INK, 0, 1, 0, { a: Math.PI }).b(.12, .14, .3, M(GOLD_), -.26, .66, 0).b(.12, .14, .3, M(GOLD_), .26, .66, 0).b(.5, .05, .17, G('#7CFF9A'), 0, .98, 0); k.F().e([[-.34, .12], [.3, .2], [.42, 0], [.3, -.2], [-.34, -.12]], .06, '#FF4F8B', 1.05, .5, .1).b(.36, .06, .08, '#FFFFFF', 1.08, .5, .1) },
  /* rare */
  'Hamster Trader': k => { const s = (c, h) => { k.grip(.38, INK).b(.42, .09, .16, M(GOLD_), 0, .22, 0).b(.24, h * .62, .13, G(c, 1.05), 0, .3 + h * .42, 0, { r: .04 }).b(.055, h, .055, G(c, 1.3), 0, .32 + h * .5, 0) }; k.R(); s('#3BE06E', 1.7); k.L(); s('#FF4A5E', 1.35); k.pads('#FFB000', M(GOLD_), .85) },
  'Spreadsheet Nerd': k => { k.R().grip(.3, INK).b(.22, .22, .18, '#2B3142', 0, .24, 0).c(.04, .04, .6, M(STEEL), 0, .6, 0).o(.13, G('#7EE33E'), 0, 1, 0).t(.24, .03, G('#7EE33E'), 0, 1, 0).t(.24, .03, G('#7EE33E'), 0, 1, 0, { y: Math.PI / 2 }); k.L(1.1).b(.74, .06, .5, M('#2B3142'), 0, .02, .2).b(.62, .02, .28, G('#7EE33E', .55), 0, .055, .14).b(.74, .5, .05, M('#2B3142'), 0, .3, .47, { x: .28 }).b(.66, .42, .03, G('#0E3B1C', 1), 0, .3, .435, { x: .28 }).b(.66, .42, .02, G('#0E3B1C', 1), 0, .3, .51, { x: .28 }).b(.26, .26, .03, G('#7EE33E', 1.3), 0, .3, .52, { x: .28, z: .785 }).b(.1, .1, .05, G('#0E3B1C'), 0, .3, .525, { x: .28, z: .785 }); k.visor(G('#7EE33E', .85), INK); k.F().screen(.74, .52, '#7EE33E', 1.12, .62, .3, -.5, 11).screen(.5, .36, '#5FE0FF', 1.05, .05, .42, -.5, 5).screen(.5, .36, '#5FE0FF', -1.24, .95, -.12, .4, 9); k.body(0, 1.55, -.42).b(.62, .72, .26, '#2B3142', 0, 0, 0).b(.4, .06, .28, G('#7EE33E'), 0, .16, 0).b(.4, .06, .28, G('#7EE33E'), 0, -.04, 0).c(.02, .02, .7, INK, .24, .6, 0).o(.045, G('#FF4A5E'), .24, .96, 0) },
  'Influencer Parrot': k => { k.R().c(.045, .045, 1.5, INK, 0, .3, 0).t(.46, .075, G('#FFF3E0', 1.15), 0, 1.5, 0).b(.3, .52, .07, INK, 0, 1.5, 0).b(.24, .42, .08, G('#FF5C93', .95), 0, 1.51, .006); k.F();[[1, .75, '#FF4F8B'], [1.25, .3, '#FF8CB8'], [-1.35, .55, '#FF4F8B']].forEach(([x, y, c], i) => k.o(.1, G(c), x - .07, y, 0).o(.1, G(c), x + .07, y, 0).n(.155, .22, G(c), x, y - .11, 0, { x: Math.PI })) },
  'Pizza Tycoon': k => { k.R().grip(.44, '#8A3B22').c(.05, .05, .6, M(STEEL), 0, .5, 0).c(.46, .46, .06, M('#DDE4EC'), 0, 1.15, 0, { x: Math.PI / 2, n: 24 }).c(.12, .12, .14, '#E8432F', 0, 1.15, 0, { x: Math.PI / 2 }).b(.16, .5, .16, '#E8432F', 0, .8, 0); k.L(1, .05).c(.56, .56, .1, '#D98B3A', 0, .12, .18, { x: Math.PI / 2, n: 22 }).c(.47, .47, .12, '#FFD35A', 0, .12, .185, { x: Math.PI / 2, n: 22 });[[0, .3], [.26, .1], [-.24, .18], [-.12, -.16], [.16, -.2]].forEach(([x, y]) => k.c(.1, .1, .14, '#C8321F', x, .12 + y, .19, { x: Math.PI / 2 })) },
  /* epic */
  'Stockbroker': k => { k.armor('#3A2768', M(GOLD_), 'a'); k.R(1.08).grip(.5, '#2B3142').b(.5, .08, .2, M(GOLD_), 0, .28, 0).e([[-.13, 0], [.13, 0], [.17, 1.4], [.02, 1.85], [-.13, 1.5]], .1, M('#D5DEE9'), 0, .32, 0);[.5, .74, .98, 1.22, 1.46].forEach((y, i) => k.b(.1, .13 + (i % 2) * .05, .13, G(i % 3 === 1 ? '#FF4A5E' : '#3BE06E'), .01, y, 0, { r: .01 })); k.pads('#3A2768', M(GOLD_)).cape('#5B2BB8', M(GOLD_), 1.1); k.F().e(arrowPts(.16, .5, .07), .06, G('#3BE06E'), 1.15, .35, 0) },
  'Lawyer Fox': k => { k.armor('#1B1F2B', M(GOLD_), 'a'); k.R(1.05).c(.065, .065, 1.9, '#6B3A20', 0, .45, 0).t(.08, .03, M(GOLD_), 0, .9, 0, { x: Math.PI / 2 }).c(.32, .32, .95, '#8E4B26', 0, 1.45, 0, { z: Math.PI / 2 }).c(.34, .34, .11, M(GOLD_), -.38, 1.45, 0, { z: Math.PI / 2 }).c(.34, .34, .11, M(GOLD_), .38, 1.45, 0, { z: Math.PI / 2 }).c(.34, .34, .07, M(GOLD_), 0, 1.45, 0, { z: Math.PI / 2 }); k.L(1, .05).b(.62, .78, .16, '#7A1030', 0, .1, .16).b(.56, .72, .18, '#FFF3DC', .03, .1, .16).b(.36, .06, .2, M(GOLD_), 0, .28, .16).b(.06, .4, .2, M(GOLD_), 0, .12, .16); k.cape('#1B1F2B', '#C0262E', 1.3).pads('#1B1F2B', M(GOLD_)) },
  'Real Estate Agent': k => { k.R(1.05).grip(.42, '#FF4F8B').t(.22, .06, M(GOLD_), 0, -.42, 0).c(.075, .075, 1.55, M(GOLD_), 0, .95, 0).t(.12, .035, M(GOLD_), 0, .3, 0, { x: Math.PI / 2 }).b(.36, .14, .13, M(GOLD_), .2, 1.62, 0).b(.28, .14, .13, M(GOLD_), .17, 1.36, 0).b(.36, .14, .13, M(GOLD_), .2, 1.12, 0).o(.07, G('#FF8CB8'), 0, 1.78, 0); k.L(1, .05).e([[-.42, -.4], [.42, -.4], [.42, .22], [0, .62], [-.42, .22]], .13, '#FFF6EA', 0, .06, .16).e([[-.54, .18], [0, .7], [.54, .18], [.54, .3], [0, .84], [-.54, .3]], .17, '#FF4F8B', 0, .04, .16).b(.2, .34, .17, '#8E3B22', 0, -.17, .17).b(.17, .17, .17, G('#FFE27A'), -.25, .12, .17).b(.17, .17, .17, G('#FFE27A'), .25, .12, .17); k.pads('#FF4F8B', M(GOLD_)) },
  'Startup Founder': k => { k.R().grip(.42, INK).c(.05, .05, .7, M(STEEL), 0, .5, 0).c(.13, .13, .22, M(STEEL), 0, .92, 0).o(.29, G('#FFE27A', 1.2), 0, 1.28, 0).t(.4, .028, G('#FFB000'), 0, 1.28, 0, { x: 1.1 }); k.body(0, 1.62, -.44);[-1, 1].forEach(s => k.c(.18, .18, .72, M('#E6ECF4'), s * .23, 0, 0).n(.18, .26, '#FF7A1A', s * .23, .48, 0).c(.1, .15, .14, INK, s * .23, -.42, 0).n(.13, .42, G('#FFB000'), s * .23, -.68, 0, { x: Math.PI }).n(.07, .26, G('#FFFFFF'), s * .23, -.6, 0, { x: Math.PI })); k.visor('#FF7A1A', INK) },
  /* legendary */
  'Banker Cat': k => { k.armor(M(GOLD_), '#1C8A14', 'l'); const cl = s => { k.b(.42, .4, .42, M(GOLD_), 0, .02, 0, { r: .1 });[-.13, 0, .13].forEach(x => k.e([[-.055, 0], [.055, 0], [.02, .95], [-.05, .78]], .06, G('#FFE9A8', .95), x, .18, .08, { x: .12 })) }; k.R(); cl(1); k.L(); cl(-1); k.pads(M(GOLD_), '#1C8A14', 1.1).cape('#0F5A2A', M(GOLD_), 1.2); k.F(.8);[0, 1, 2, 3].forEach(i => { const a = i * 1.571; k.coin(.17, Math.cos(a) * 1.35, .3 + (i % 2) * .4, Math.sin(a) * 1.35, { y: 0 }) }) },
  'Hedge Fund Shark': k => { k.armor(M('#51607A'), G('#5FE0FF', .9)); k.R(1.08).c(.06, .06, 2.1, M('#51607A'), 0, .3, 0).b(.62, .1, .13, M(STEEL), 0, 1.36, 0);[-.29, 0, .29].forEach(x => k.e([[-.05, 0], [.05, 0], [.05, .36], [.12, .32], [0, .66], [-.12, .32], [-.05, .36]], .08, x ? M(STEEL) : G('#5FE0FF'), x, 1.38, 0)); k.o(.1, G('#5FE0FF'), 0, 1.26, .04); k.pads(M('#51607A'), G('#5FE0FF', .8), 1.12).spikes(M(STEEL)).core(G('#5FE0FF'), M('#51607A')); k.F().e(arrowPts(.18, .5, .07), .07, G('#FF4A5E'), 1.2, .7, 0, { z: Math.PI }) },
  'Penguin Auditor': k => { k.armor(M('#51607A'), M(GOLD_), 'al'); k.R(1.05).c(.075, .075, 1.15, '#8E3B22', 0, .4, 0).o(.15, '#8E3B22', 0, -.2, 0).b(.8, .3, .56, M(GOLD_), 0, 1.1, 0).b(.86, .16, .62, '#2B3142', 0, 1.33, 0).b(.8, .06, .56, G('#FF4A3C'), 0, 1.44, 0); k.L(1, .05).t(.4, .08, M(GOLD_), 0, .3, .16).c(.36, .36, .03, H('#9BE8FF'), 0, .3, .16, { x: Math.PI / 2 }).c(.06, .06, .5, '#2B3142', 0, -.3, .16).b(.2, .05, .04, G('#FFFFFF'), -.12, .44, .2, { z: .7 }); k.pads('#1B2740', M(GOLD_)); k.cape('#0EA5E0', M(GOLD_), 1.05) },
  'Yacht Captain': k => { k.armor(M('#51607A'), M(GOLD_), 'al'); k.R(1.12).c(.075, .075, 1.75, M('#51607A'), 0, .55, 0).t(.15, .05, M(GOLD_), 0, -.44, 0).b(.62, .12, .13, M(GOLD_), 0, -.1, 0).t(.52, .085, M('#51607A'), 0, .98, 0, { a: Math.PI, z: 0 }).e([[-.16, 0], [.16, 0], [0, .34]], .13, M('#51607A'), -.52, .94, 0, { z: .5 }).e([[-.16, 0], [.16, 0], [0, .34]], .13, M('#51607A'), .52, .94, 0, { z: -.5 }).n(.13, .3, M(GOLD_), 0, 1.6, 0); k.pads('#FFFFFF', M(GOLD_)).cape('#1F3A5F', M(GOLD_), 1.25); k.F(.6);[0, 2.1, 4.2].forEach(a => k.o(.13, G('#5FD0FF', .9), Math.cos(a) * 1.4, .1, Math.sin(a) * 1.4).o(.07, G('#FFFFFF'), Math.cos(a) * 1.4, .3, Math.sin(a) * 1.4 + .1)) },
  'Christmas Elf Accountant': k => { k.R(1.05).c(.085, .085, 1.5, '#FFFFFF', 0, .55, 0).t(.24, .085, '#FFFFFF', .24, 1.3, 0, { a: Math.PI });[0, .3, .6, .9, 1.2].forEach((y, i) => k.c(.092, .092, .13, G('#FF3B4E', .85), 0, y - .05, 0)); k.o(.1, G('#FF3B4E'), .48, 1.28, 0); k.body(0, 1.5, -.46).o(.44, '#C0262E', 0, 0, 0).b(.2, .16, .2, '#FFFFFF', 0, .46, 0).b(.26, .26, .26, '#2BA84A', .2, .6, .02).b(.06, .28, .28, M(GOLD_), .2, .6, .02) },
  'Easter Bunny Broker': k => { k.R(1.05).grip(.34, '#3FA34D', .1).n(.27, 1.35, '#FF8A2B', 0, .92, 0, { x: 0 });[.5, .8, 1.1].forEach((y, i) => k.t(.23 - i * .055, .02, '#E06A10', 0, y, 0, { x: Math.PI / 2 }));[-.15, 0, .15].forEach(x => k.n(.06, .4, '#3FA34D', x, .1, .1, { z: -x * 3, x: Math.PI - .5 })); k.F(.7);['#FF8CB8', '#8CE8FF', '#FFE27A'].forEach((c, i) => { const a = i * 2.09; k.o(.15, c, Math.cos(a) * 1.35, .3, Math.sin(a) * 1.35, { s: [1, 1.3, 1] }).t(.14, .025, '#FFFFFF', Math.cos(a) * 1.35, .3, Math.sin(a) * 1.35, { x: Math.PI / 2 }) }); k.pads('#FFB6D2', '#FFFFFF') },
  /* mythic */
  'Oil Baron': k => { k.armor(M('#3B4150'), G('#FF8A1E')); k.R(1.12).grip(.42, INK).c(.17, .2, .42, M('#51607A'), 0, .36, 0).c(.23, .23, .1, M(GOLD_), 0, .58, 0).n(.25, 1.2, M(STEEL), 0, 1.22, 0, { n: 8 });[0, 1, 2, 3].forEach(i => k.t(.215 - i * .05, .035, G('#FF8A1E'), 0, .78 + i * .25, 0, { x: Math.PI / 2 + .25 })); k.body(0, 1.62, -.5).c(.32, .32, .92, '#C0262E', 0, 0, 0).t(.325, .035, M(STEEL), 0, .22, 0, { x: Math.PI / 2 }).t(.325, .035, M(STEEL), 0, -.22, 0, { x: Math.PI / 2 }).b(.2, .26, .1, G('#FFB000'), 0, 0, -.3); k.pads(M('#3B4150'), G('#FF8A1E'), 1.18).spikes(M(GOLD_)).core(G('#FF8A1E'), M(GOLD_)) },
  'Tech Billionaire Bot': k => { k.armor(M('#DDE4EC'), G('#22D3FF')); k.R(1.1).b(.46, .5, .46, M('#DDE4EC'), 0, .06, 0, { r: .12 }).c(.2, .25, .7, M('#51607A'), 0, .6, 0).t(.23, .045, G('#22D3FF'), 0, .48, 0, { x: Math.PI / 2 }).t(.22, .045, G('#22D3FF'), 0, .7, 0, { x: Math.PI / 2 }).c(.13, .13, .1, G('#D8FBFF', 1.4), 0, .97, 0); k.L().b(.46, .5, .46, M('#DDE4EC'), 0, .06, 0, { r: .12 }).e(bladePts(.13, 1.25), .06, G('#22D3FF', 1.1), 0, .3, .06); k.pads(M('#DDE4EC'), G('#22D3FF'), 1.2).core(G('#22D3FF', 1.4)); k.wings(.5, s => [0, 1, 2].forEach(i => k.e([[0, 0], [s * (1.15 - i * .22), .34], [s * (1.3 - i * .25), .06], [s * .1, -.16]], .05, i === 1 ? G('#22D3FF', 1.1) : M('#DDE4EC'), 0, .42 - i * .4, -.04 * i, { z: s * (.35 - i * .38) }))) },
  'Gold Rush Grandpa': k => { k.armor(M('#8A5A2B'), M(GOLD_), 'al'); k.R(1.12).c(.07, .07, 1.95, '#8A5A2B', 0, .42, 0).e([[-.95, -.16], [-.5, .1], [0, .2], [.5, .1], [.95, -.16], [.5, .3], [0, .42], [-.5, .3]], .15, M(GOLD_), 0, 1.2, 0).b(.24, .34, .24, M('#51607A'), 0, 1.44, 0).n(.09, .26, G('#FFE27A'), -.93, 1.1, 0, { z: 2.3 }).n(.09, .26, G('#FFE27A'), .93, 1.1, 0, { z: -2.3 }); k.to(HD, 0, .78, .42).c(.13, .13, .12, M(STEEL), 0, 0, 0, { x: Math.PI / 2 }).c(.1, .1, .14, G('#FFF3C0', 1.5), 0, 0, .01, { x: Math.PI / 2 }); k.body(0, 1.32, .3);[-.3, -.1, .1, .3].forEach(x => k.c(.07, .07, .34, '#D8321F', x, 0, 0).c(.02, .02, .12, G('#FFB000'), x, .22, 0)); k.F(.5);[0, 1.25, 2.5, 3.75, 5].forEach((a, i) => k.put(new T.IcosahedronGeometry(.13 + (i % 2) * .06), M(GOLD_), Math.cos(a) * 1.45, .1 + (i % 3) * .28, Math.sin(a) * 1.45)) },
  'Vampire Banker': k => { k.armor(M('#2B2F45'), G('#FF2B3E')); k.R(1.12).c(.06, .06, 2.25, INK, 0, .3, 0).e([[0, 0], [.4, .2], [.95, .1], [1.28, -.4], [.85, -.1], [.38, -.06], [0, -.16]], .08, G('#FF2B3E', .95), 0, 1.3, 0).o(.13, G('#FF2B3E'), 0, 1.36, 0).n(.09, .3, M(STEEL), 0, 1.55, 0); k.pads(INK, G('#FF2B3E', .8)); k.wings(1, s => k.e([[0, .3], [s * .5, .75], [s * 1.35, .6], [s * 1.05, .22], [s * 1.12, -.2], [s * .72, -.04], [s * .55, -.5], [s * .25, -.16], [0, -.3]], .06, '#3A0B18', 0, .1, 0)) },
  'Surf Investor': k => { k.R(1.1).c(.055, .055, 1.9, M(GOLD_), 0, .3, 0).b(.5, .08, .1, M(GOLD_), 0, 1.24, 0);[-.24, 0, .24].forEach(x => k.n(.075, .46 + (x ? 0 : .16), G('#5FE0FF'), x, 1.48 + (x ? 0 : .08), 0)); k.body(0, 1.75, -.42, 0, 0, .22).o(.5, '#FFD24A', 0, 0, 0, { s: [.75, 2.7, .16] }).b(.1, 2.4, .1, '#FF4F8B', 0, 0, -.05).b(.1, 2.4, .1, '#FF4F8B', 0, 0, .05); k.F(.9);[0, 1.57, 3.14, 4.71].forEach(a => k.o(.12, G('#5FD0FF', .95), Math.cos(a) * 1.4, -.5, Math.sin(a) * 1.4)) },
  /* secret */
  'Golden Bull': k => { k.armor(M(GOLD_), G('#3BE06E')); k.R(1.15).c(.07, .07, 2, M('#8A5A14'), 0, .25, 0).e(arrowPts(.52, 1.15, .2), .16, G('#3BE06E', 1.05), 0, 1.05, 0).e(arrowPts(.62, 1.3, .27), .1, M(GOLD_), 0, .99, 0).t(.12, .05, M(GOLD_), 0, .92, 0, { x: Math.PI / 2 }); k.pads(M(GOLD_), G('#3BE06E'), 1.28).spikes('#FFF3DC').core(G('#3BE06E'), M(GOLD_)).cape('#0F6A2E', M(GOLD_), 1.3); k.F(.5);[0, 1, 2].forEach(i => { const a = i * 2.09; k.candle(G('#3BE06E'), Math.cos(a) * 1.6, .1 + i * .3, Math.sin(a) * 1.6, .18, .42 + i * .1) }) },
  'Bear Boss': k => { k.armor(M('#3A3F55'), G('#FF2B3E')); k.R(1.18).grip(.62, '#5B1420', .075).b(.75, .13, .24, M('#51607A'), 0, .38, 0).e([[-.24, 0], [.24, 0], [.24, .95], [.5, .95], [0, 1.75], [-.5, .95], [-.24, .95]], .13, M('#3A3F55'), 0, .44, 0).e([[-.1, 0], [.1, 0], [.1, .98], [.28, .98], [0, 1.45], [-.28, .98], [-.1, .98]], .17, G('#FF2B3E'), 0, .52, 0); k.L().b(.44, .42, .44, M('#3A3F55'), 0, .02, 0, { r: .1 });[-.13, 0, .13].forEach(x => k.n(.06, .5, G('#FF5A48'), x, .4, .1)); k.pads(M('#3A3F55'), G('#FF2B3E'), 1.3).spikes(M('#8A93A5')).core(G('#FF2B3E'), M('#3A3F55')).cape('#5B1420', '#1B1F2B', 1.3); k.F(-.5);[0, 1, 2].forEach(i => { const a = i * 2.09; k.candle(G('#FF2B3E'), Math.cos(a) * 1.65, .7 - i * .3, Math.sin(a) * 1.65, .18, .42 + i * .1) }) },
  'The Whale': k => { k.armor(M('#2A6FC9'), M(GOLD_)); k.R(1.18).c(.075, .075, 2.1, M('#2A6FC9'), 0, .3, 0).t(.42, .07, M(GOLD_), 0, 1.78, 0, { a: Math.PI, z: Math.PI });[-.42, 0, .42].forEach(x => k.n(.11, x ? .42 : .7, G('#5FE0FF'), x, x ? 1.96 : 1.85, 0)); k.o(.16, G('#5FE0FF', 1.5), 0, 1.36, 0); k.pads(M('#2A6FC9'), M(GOLD_), 1.2).cape('#123C7A', M(GOLD_), 1.25); k.F(.6); for (let i = 0; i < 8; i++) { const a = i * .785; i % 2 ? k.o(.17, G('#4FB8F0', .95), Math.cos(a) * 1.6, .2 + (i % 4) * .14, Math.sin(a) * 1.6) : k.coin(.17, Math.cos(a) * 1.6, .1 + (i % 4) * .14, Math.sin(a) * 1.6) } k.t(1.6, .035, G('#5FE0FF', .9), 0, -.55, 0, { x: Math.PI / 2, n: 40 }) },
  'The Insider': k => { k.armor(M('#2B2F45'), G('#C04CFF')); k.R(1.12).grip(.55, INK).b(.36, .07, .3, G('#C04CFF'), 0, .3, 0).e([[-.07, 0], [.07, 0], [.13, 1.3], [.06, 1.95], [-.05, 1.4]], .06, M('#2B2F45'), 0, .34, 0).e([[.05, 0], [.08, 0], [.15, 1.3], [.07, 1.96], [.09, 1.3]], .08, G('#C04CFF', 1.2), 0, .34, 0); k.L().b(.62, .05, .42, INK, 0, .02, .26).b(.52, .03, .3, G('#C04CFF', .8), 0, .06, .26); k.visor(G('#C04CFF', 1.1), INK).pads(INK, G('#C04CFF')).cape('#17142A', G('#C04CFF', .9), 1.35); k.F().screen(.9, .62, '#C04CFF', 1.35, .75, .25, -.45, 13).screen(.62, .44, '#22D3FF', 1.3, .02, .4, -.5, 5).screen(.8, .55, '#C04CFF', -1.55, .95, -.1, .42, 17).screen(.56, .4, '#22D3FF', -1.5, .3, -.2, .42, 8) },
  'Vault Golem': k => { k.armor(M('#6E7A8A'), G('#FFB800')); k.R(1.15).b(.58, .6, .58, M('#6E7A8A'), 0, .02, 0, { r: .12 }).b(.62, .12, .62, G('#FFB800'), 0, .06, 0).b(.3, .2, .3, '#8C96A3', 0, .4, 0); k.L(1.15, .1).c(.82, .82, .2, M('#6E7A8A'), 0, .15, .2, { x: Math.PI / 2, n: 24 }).c(.64, .64, .25, M('#A9B4C2'), 0, .15, .2, { x: Math.PI / 2, n: 24 }).t(.3, .05, M(GOLD_), 0, .15, .36).c(.1, .1, .16, G('#FFB800'), 0, .15, .34, { x: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const a = i * .785; k.c(.06, .06, .08, M(GOLD_), Math.cos(a) * .73, .15 + Math.sin(a) * .73, .31, { x: Math.PI / 2 }) } [0, 1, 2].forEach(i => k.b(.66, .05, .05, M(GOLD_), 0, .15, .37, { z: i * 1.047 })); k.pads('#7C8794', G('#FFB800'), 1.4).core(G('#FFB800', 1.4), M('#6E7A8A')); k.F(.4);[0, 1.57, 3.14, 4.71].forEach((a, i) => k.b(.4, .16, .2, M(GOLD_), Math.cos(a) * 1.7, .1 + (i % 2) * .5, Math.sin(a) * 1.7, { y: -a })) },
  'Compound Interest Wizard': k => { k.armor('#4B1FA0', M(GOLD_), 'a'); k.R(1.15).c(.06, .075, 2.3, '#5B3A1E', 0, .25, 0).t(.3, .055, M(GOLD_), 0, 1.72, 0, { a: 4.4, z: -.6 }).put(new T.OctahedronGeometry(.24), G('#B388FF', 1.3), 0, 1.74, 0, { s: [.8, 1.3, .8] }); k.L(1, .05).b(.6, .1, .5, '#4B1FA0', 0, .1, .22).b(.54, .06, .44, '#FFF6DC', 0, .17, .22).b(.3, .03, .04, G('#B388FF'), 0, .21, .22).b(.2, .03, .04, G('#B388FF'), 0, .21, .32); k.cape('#4B1FA0', M(GOLD_), 1.35).pads('#4B1FA0', M(GOLD_), 1.1); k.F(.7); for (let i = 0; i < 6; i++) { const a = i * 1.047, s = .12 + i * .035; k.coin(s, Math.cos(a) * 1.55, -.3 + i * .22, Math.sin(a) * 1.55) } k.t(1.55, .03, G('#B388FF'), 0, .2, 0, { x: Math.PI / 2 + .22, n: 40 }) },
  /* divine */
  'Mercury, God of Trade': k => { k.armor(M(GOLD_), '#FFFFFF'); k.R(1.18).c(.055, .055, 2.2, M(GOLD_), 0, .3, 0).o(.17, G('#FFE9A8', 1.4), 0, 1.5, 0).t(.2, .04, M('#7CF0C0'), 0, 1.12, 0, { x: .6, y: .5 }).t(.17, .04, M('#7CF0C0'), 0, .84, 0, { x: -.6, y: -.5 });[-1, 1].forEach(s => [0, 1].forEach(i => k.e([[0, 0], [s * (.62 - i * .16), .3 - i * .12], [s * .5, .02 - i * .08], [0, -.12]], .06, '#FFFFFF', 0, 1.46 - i * .13, 0))); k.wings(1, s => [0, 1, 2, 3].forEach(i => k.e([[0, .1], [s * (1.7 - i * .3), .62 - i * .34], [s * (1.62 - i * .3), .28 - i * .36], [s * .1, -.16]], .06, i ? '#FFFFFF' : G('#FFF3C0', .95), 0, .25 - i * .16, -.03 * i))); [LF, RF].forEach((j, q) => { const s = q ? -1 : 1; k.to(j, 0, 0, 0).e([[0, 0], [s * .1, .3], [s * .34, .42], [s * .22, .02]], .06, '#FFFFFF', s * .22, .02, -.12) }); k.pads(M(GOLD_), null, 1.1).core(G('#FFE9A8', 1.4), M(GOLD_)); k.to(HD).t(.52, .04, G('#FFE9A8', 1.3), 0, 1.35, 0, { x: Math.PI / 2 }) },
  'King Midas': k => { k.armor(M(GOLD_), G('#FF4A5E')); k.R(1.2).c(.07, .07, 1.9, M(GOLD_), 0, .3, 0).t(.13, .05, M('#C0262E'), 0, 1.16, 0, { x: Math.PI / 2 }).o(.29, G('#FFD24A', 1.25), 0, 1.5, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.n(.08, .36, M(GOLD_), Math.cos(a) * .27, 1.72, Math.sin(a) * .27) } k.L(1.15).b(.44, .5, .46, M(GOLD_), 0, .02, 0, { r: .12 }).t(.24, .05, G('#FF4A5E'), 0, -.16, 0, { x: Math.PI / 2 }).coin(.24, 0, .5, .05); k.cape('#9A1030', '#FFFFFF', 1.45).pads('#FFFFFF', M(GOLD_), 1.25).core(G('#FF4A5E'), M(GOLD_)); k.F(.6);[0, 1.05, 2.1, 3.14, 4.19, 5.24].forEach((a, i) => i % 2 ? k.coin(.2, Math.cos(a) * 1.75, .4, Math.sin(a) * 1.75) : k.b(.44, .18, .22, M(GOLD_), Math.cos(a) * 1.75, -.1, Math.sin(a) * 1.75, { y: -a, z: .2 })) },
  'Golden Dragon': k => { k.armor(M(GOLD_), G('#FF7A1A')); k.R(1.2).grip(.55, '#7A1030', .075).b(.72, .13, .24, M(GOLD_), 0, .34, 0).n(.09, .3, M(GOLD_), -.4, .42, 0, { z: .7 }).n(.09, .3, M(GOLD_), .4, .42, 0, { z: -.7 }).e([[-.16, 0], [.16, 0], [.28, .45], [.17, .8], [.3, 1.2], [.08, 1.95], [-.02, 1.5], [-.26, 1.35], [-.12, .85], [-.27, .5]], .1, G('#FF7A1A', 1.1), 0, .4, 0).e([[-.07, 0], [.07, 0], [.12, .5], [.06, .85], [.1, 1.15], [.02, 1.55], [-.09, 1.1], [-.04, .8], [-.1, .45]], .14, G('#FFE27A', 1.3), 0, .42, 0); k.wings(1, s => { k.e([[0, .2], [s * .7, 1], [s * 1.95, .95], [s * 1.55, .45], [s * 1.7, -.1], [s * 1.12, .1], [s * .95, -.5], [s * .5, -.12], [0, -.3]], .06, '#C0262E', 0, .1, 0);[[.7, 1, .5], [1.95, .95, 1.15], [1.7, -.1, .2]].forEach(([x, y]) => k.e([[0, .06], [s * x, y + .05], [s * x, y - .06], [0, -.06]], .11, M(GOLD_), 0, .1, 0)) }); k.pads(M(GOLD_), G('#FF7A1A'), 1.25).spikes(M(GOLD_)).core(G('#FF7A1A', 1.4), M(GOLD_)); k.F(1.2);[0, 2.09, 4.19].forEach(a => k.o(.15, G('#FF7A1A'), Math.cos(a) * 1.6, -.1, Math.sin(a) * 1.6).n(.13, .36, G('#FFD24A'), Math.cos(a) * 1.6, .14, Math.sin(a) * 1.6)) },
  /* cosmic */
  'Moon Property Shark': k => { k.armor(M('#DDE4EC'), G('#5FB4FF')); k.R(1.2).c(.055, .055, 2.4, M('#DDE4EC'), 0, .4, 0).b(.86, .56, .05, '#2F4FD8', .46, 1.3, 0).c(.17, .17, .07, '#FFFFFF', .46, 1.3, 0, { x: Math.PI / 2 }).n(.1, .4, G('#9BC4FF', 1.4), 0, 1.8, 0); k.body(0, 1.62, -.52).b(.86, .95, .36, M('#DDE4EC'), 0, 0, 0, { r: .1 });[-1, 1].forEach(s => k.c(.17, .13, .3, M('#51607A'), s * .27, -.58, 0).n(.16, .55, G('#5FB4FF'), s * .27, -.95, 0, { x: Math.PI }).n(.08, .34, G('#FFFFFF', 1.3), s * .27, -.86, 0, { x: Math.PI })); k.pads(M('#DDE4EC'), G('#5FB4FF'), 1.2).core(G('#5FB4FF', 1.4)); k.F(.45).o(.36, '#D8D4C8', 1.7, .7, 0).o(.1, '#A9A598', 1.88, .85, .24).o(.08, '#A9A598', 1.6, .55, .32).o(.12, '#8AA0C8', -1.5, .1, .7).o(.09, G('#9BC4FF'), -.5, .8, -1.6) },
  'Planet Broker': k => { k.armor(M('#3A1FC0'), G('#B7A6FF')); k.R(1.2).c(.065, .065, 1.95, M('#3A1FC0'), 0, .3, 0).t(.12, .045, M(GOLD_), 0, 1.02, 0, { x: Math.PI / 2 }).o(.43, '#E8872E', 0, 1.5, 0).t(.445, .035, '#FFC98A', 0, 1.6, 0, { x: Math.PI / 2 }).t(.44, .035, '#B85A1A', 0, 1.42, 0, { x: Math.PI / 2 }).t(.68, .055, G('#B7A6FF', 1.1), 0, 1.5, 0, { x: 1.2, y: .25, n: 32 }); k.cape('#17103F', G('#B7A6FF'), 1.4).pads(M('#3A1FC0'), G('#B7A6FF'), 1.2).core(G('#B7A6FF', 1.4), M('#3A1FC0')); k.F(.7).t(1.7, .025, G('#B7A6FF'), 0, .1, 0, { x: Math.PI / 2 + .15, n: 48 });[['#5FB4FF', .2, 0], ['#3BC46E', .15, 1.4], ['#FF6B8E', .24, 2.9], ['#FFE27A', .13, 4.4]].forEach(([c, r, a]) => k.o(r, G(c, .85), Math.cos(a) * 1.7, .1 - Math.sin(a) * .25, Math.sin(a) * 1.7)) },
  'Black Hole Bank': k => { k.armor(M('#2B2145'), G('#A24CFF')); k.R(1.22).c(.06, .06, 2.5, M('#2B2145'), 0, .3, 0).e([[0, 0], [.45, .28], [1.05, .2], [1.5, -.38], [.95, -.02], [.42, .0], [0, -.2]], .1, '#0B0814', 0, 1.45, 0).e([[0, .04], [.45, .34], [1.08, .25], [1.55, -.42], [1.06, .14], [.45, .22], [0, -.04]], .13, G('#A24CFF', 1.35), 0, 1.45, 0).o(.18, '#05030A', 0, 1.48, 0).t(.24, .04, G('#FFB36B', 1.4), 0, 1.48, 0, { x: 1.2 }); k.cape('#0B0814', G('#A24CFF'), 1.45).pads('#0B0814', G('#A24CFF'), 1.25).spikes(M('#2B2145')); k.F(1).o(.32, '#05030A', 1.75, .75, 0).t(.46, .05, G('#FFB36B', 1.3), 1.75, .75, 0, { x: 1.25 }).t(.56, .025, G('#A24CFF', 1.3), 1.75, .75, 0, { x: 1.25 });[1.2, 2.4, 3.6, 4.8].forEach((a, i) => k.put(new T.OctahedronGeometry(.1 + i * .02), G('#A24CFF'), Math.cos(a) * 1.7, .1 + i * .18, Math.sin(a) * 1.7)) },
  /* eternal and the last one */
  'The Invisible Hand': k => { const hand = s => { k.b(.62, .66, .26, G('#DCE8F5', .8), 0, 0, 0, { r: .12 });[-.22, -.07, .08, .23].forEach((x, i) => k.b(.13, .52 - Math.abs(i - 1.5) * .07, .18, G('#DCE8F5', .85), x, .52, 0, { r: .06 })); k.b(.15, .42, .18, G('#DCE8F5', .85), s * .42, .08, .02, { z: -s * .75, r: .06 }).b(.72, .2, .34, M(GOLD_), 0, -.42, 0) }; const g = (x, s) => { k.F(); k.g.position.set(x, .55, -.15); k.g.rotation.set(0, 0, s * .2); k.g.scale.setScalar(1.25); hand(s) }; g(-1.75, 1); g(1.75, -1); k.R(1.1).grip(.4, M(GOLD_)).coin(.42, 0, .75, 0).t(.5, .04, G('#FFFFFF', 1.2), 0, .75, 0); k.cape('#E9F1FA', M(GOLD_), 1.5) },
  'Time-Traveling Investor': k => { k.armor(M(RGOLD), G('#7CE8FF')); k.R(1.22).grip(.5, '#5B3A1E', .075).t(.26, .06, M(RGOLD), 0, .4, 0).e([[-.08, 0], [.08, 0], [.08, .95], [.26, 1.05], [0, 1.85], [-.26, 1.05], [-.08, .95]], .1, M('#E6EEF8'), 0, .6, 0).e([[-.03, 0], [.03, 0], [.03, 1], [.11, 1.08], [0, 1.55], [-.11, 1.08], [-.03, 1]], .14, G('#7CE8FF', 1.3), 0, .62, 0); k.L(1.1, .1).c(.72, .72, .13, M(RGOLD), 0, .15, .2, { x: Math.PI / 2, n: 28 }).c(.6, .6, .16, '#FFF6E3', 0, .15, .2, { x: Math.PI / 2, n: 28 }); for (let i = 0; i < 12; i++) { const a = i * .5236; k.b(i % 3 ? .035 : .06, i % 3 ? .09 : .15, .2, INK, Math.sin(a) * .5, .15 + Math.cos(a) * .5, .2, { z: -a }) } k.b(.06, .4, .22, INK, .08, .29, .2, { z: -.5 }).b(.045, .5, .23, G('#7CE8FF'), -.12, .29, .2, { z: .45 }); k.pads(M(RGOLD), G('#7CE8FF'), 1.2).cape('#5B3A1E', M(RGOLD), 1.35).core(G('#7CE8FF', 1.4), M(RGOLD)); k.F(-.8);[0, 2.09, 4.19].forEach((a, q) => { const x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75, y = .1 + q * .3; k.t(.24, .07, M(q % 2 ? GOLD_ : RGOLD), x, y, z, { y: -a + 1.57 }); for (let i = 0; i < 6; i++) { const b = i * 1.047; k.b(.1, .1, .1, M(q % 2 ? GOLD_ : RGOLD), x + Math.cos(b) * .33 * Math.sin(a), y + Math.sin(b) * .33, z - Math.cos(b) * .33 * Math.cos(a)) } }) },
  'The Megacorp': k => { k.armor(M('#DDE4EC'), G('#FF2BD6')); k.R(1.3).grip(.62, INK, .08).b(.9, .15, .28, M('#DDE4EC'), 0, .4, 0).o(.12, G('#FFFFFF', 1.5), 0, .4, .14).e(bladePts(.27, 1.95), .1, G('#FF2BD6', 1.1), 0, .48, 0).e(bladePts(.15, 1.72), .15, G('#22D3FF', 1.3), 0, .5, 0).e(bladePts(.05, 1.5), .19, G('#FFFFFF', 1.5), 0, .52, 0); k.pads(M('#DDE4EC'), G('#FF2BD6'), 1.35).core(G('#22D3FF', 1.6)).cape('#12002B', G('#FF2BD6'), 1.5); k.wings(.6, s => [[1.7, 1.2, '#FF2BD6'], [1.5, .75, '#FFD24A'], [1.25, .3, '#22D3FF'], [.95, -.1, '#7EE33E']].forEach(([x, y, c], i) => { k.e([[s * .2, 0], [s * (x - .2), y], [s * x, y + .5], [s * (x + .16), y + .1], [s * .5, -.2]], .06, G(c, 1.15), 0, .1 - i * .06, -.04 * i) })); k.F(.55); for (let i = 0; i < 6; i++) { const a = i * 1.047, h = .5 + (i % 3) * .22; k.b(.24, h, .24, M('#51607A'), Math.cos(a) * 1.9, -.3 + h / 2, Math.sin(a) * 1.9, { y: -a }).b(.26, .06, .26, G(['#FF2BD6', '#22D3FF', '#FFD24A'][i % 3], 1.3), Math.cos(a) * 1.9, -.1, Math.sin(a) * 1.9, { y: -a }) } },
  /* fusions carry the tool of one of their three until the Roblox version gives them their own */
  /* only for rivals in the tower */
  '@wind': k => { k.R(1.1).c(.06, .08, 2, '#FFFFFF', 0, .35, 0).c(.12, .12, .3, M(STEEL), 0, 1.4, .06, { x: Math.PI / 2 }).o(.12, G('#7EE33E'), 0, 1.4, .24);[0, 2.094, 4.189].forEach(a => k.e([[-.05, .08], [.09, .1], [.12, .4], [.02, 1.05], [-.05, .5]], .05, '#FFFFFF', 0, 1.4, .18, { z: a })); k.pads('#3E8E4E', '#FFFFFF').armor('#2F6B3C', G('#7EE33E'), 'al'); k.F(1.6);[0, 2.09, 4.19].forEach(a => k.b(.5, .04, .04, G('#D8FFE0'), Math.cos(a) * 1.5, .2, Math.sin(a) * 1.5, { y: -a + 1.57 })) },
  '@cards': k => { k.R(1.1).grip(.4, INK);[-.5, -.17, .17, .5].forEach((r, i) => k.b(.42, .74, .035, '#FFFDF5', -Math.sin(r) * .72, .3 + Math.cos(r) * .62, i * .04, { z: r }).b(.16, .16, .045, G(i % 2 ? '#1B1F2B' : '#FF2B3E', 1), -Math.sin(r) * .72, .3 + Math.cos(r) * .62, i * .04, { z: r + .785 })); k.L(.66, -.2).c(.66, .66, .12, '#5B1420', 0, .1, .18, { x: Math.PI / 2, n: 24 }).t(.64, .05, M(GOLD_), 0, .1, .2); for (let i = 0; i < 12; i++) { const a = i * .5236; k.b(.15, .2, .16, i % 2 ? '#C0262E' : INK, Math.sin(a) * .48, .1 + Math.cos(a) * .48, .18, { z: -a }) } k.c(.16, .16, .2, M(GOLD_), 0, .1, .18, { x: Math.PI / 2 }).o(.06, '#FFFFFF', .3, .28, .28); k.pads(INK, M(GOLD_), 1.1).cape('#7A0F22', M(GOLD_), 1.3); k.F(.6);[0, 1.57, 3.14, 4.71].forEach((a, i) => k.c(.18, .18, .07, i % 2 ? '#C0262E' : '#2E8BFF', Math.cos(a) * 1.6, .1 + (i % 2) * .4, Math.sin(a) * 1.6, { x: 1.2 }).t(.13, .025, '#FFFFFF', Math.cos(a) * 1.6, .1 + (i % 2) * .4, Math.sin(a) * 1.6, { x: 1.2 + 1.57 })) },
  '@rocket': k => { k.R(1.15).grip(.4, INK).c(.24, .24, 1.15, '#F4F6F8', 0, .95, 0, { n: 18 }).n(.24, .5, '#E8432F', 0, 1.77, 0, { n: 18 }).c(.25, .25, .1, INK, 0, 1.2, 0, { n: 18 }).c(.1, .1, .06, G('#7CE8FF'), 0, 1.35, .22, { x: Math.PI / 2 }); [0, 2.09, 4.19].forEach(a => k.b(.05, .4, .3, '#E8432F', Math.cos(a) * .3, .5, Math.sin(a) * .3, { y: -a + 1.57 })); k.n(.2, .5, G('#FFB000', 1.3), 0, .2, 0, { x: Math.PI }); k.L(1, .05).c(.03, .03, .1, INK, 0, .02, 0).o(.24, '#C4552D', 0, .3, 0).t(.36, .02, G('#FFB37A'), 0, .3, 0, { x: 1.2 }); k.pads('#F4F6F8', G('#7CE8FF'), 1.1).armor('#E7ECF2', INK, 'a'); k.F(.7); [0, 2.09, 4.19].forEach(a => k.b(.34, .2, .03, G('#7CE8FF'), Math.cos(a) * 1.6, .6, Math.sin(a) * 1.6, { y: -a + 1.57 }).o(.09, '#DDE3EA', Math.cos(a + .6) * 1.6, .3, Math.sin(a + .6) * 1.6)) },
  '@tower': k => { k.R(1.15).c(.09, .09, 1, M(STEEL), 0, .1, 0).b(.62, .14, .62, '#8C96A3', 0, .66, 0).b(.5, 1.15, .5, '#3E5C86', 0, 1.3, 0).b(.34, .3, .34, '#5B7FB0', 0, 2, 0).c(.025, .04, .5, M(STEEL), 0, 2.35, 0).o(.06, G('#FF4A3C'), 0, 2.62, 0); for (let y = 0; y < 5; y++) [-.14, 0, .14].forEach(x => { k.b(.08, .11, .515, G((y + x * 10) % 2 > .5 ? '#FFE27A' : '#FFF3C0', 1.05), x, .9 + y * .2, 0, { r: .005 }).b(.515, .11, .08, G('#FFE27A', 1), 0, .9 + y * .2, x, { r: .005 }) }); k.pads('#7C8794', M('#E8872E'), 1.35).armor(M('#5B6675'), G('#FF9A3C')); k.F(.4);[0, 2.09, 4.19].forEach(a => k.b(.7, .06, .2, M('#E8872E'), Math.cos(a) * 1.7, .2, Math.sin(a) * 1.7, { y: -a }).b(.7, .06, .2, M('#E8872E'), Math.cos(a) * 1.7, .44, Math.sin(a) * 1.7, { y: -a }).b(.7, .24, .05, M('#E8872E'), Math.cos(a) * 1.7, .32, Math.sin(a) * 1.7, { y: -a })) }
};
const HOLDP = new Float32Array(3 + 15 * 4);
// how the arms carry something: elbow bent, blade upright beside the shoulder
let holdOk = false; function holdPose() { if (!holdOk) { holdOk = true; for (let j = 0; j < 15; j++) setJ(HOLDP, j, 0, 0, 0); setJ(HOLDP, RUA, -.42, 0, -.4); setJ(HOLDP, RLA, -1.02, 0, 0); setJ(HOLDP, LUA, -.5, 0, .22); setJ(HOLDP, LLA, -1, 0, 0) } return HOLDP }
const FOLLOW = new Set(['swing', 'slam', 'cast', 'rslam', 'rthrow', 'ko']);
const gQ = new T.Quaternion(), gA = new T.Quaternion(), gB = new T.Quaternion(), gC = new T.Quaternion(), gE = new T.Euler(), G90 = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.25);
// the hand carries the grip: normally the blade points up, in an attack it follows the hand
function gearPose(av, dt, F) {
  const g = av.gear, B = av.bones, A = av.A; g.t += dt; const t = g.t;
  B[OB].position.y = 1.5 + Math.sin(t * 1.9) * .06; B[OB].rotation.y = g.spin ? t * g.spin : Math.sin(t * .9) * .05;
  if (g.wing) { const f = (Math.sin(t * 2.4) * .16 - .22) * g.wing; B[WL].rotation.set(0, -f, Math.sin(t * 2.4 + .6) * .06 * g.wing); B[WR].rotation.set(0, f, -Math.sin(t * 2.4 + .6) * .06 * g.wing) }
  if (g.lo) return; const a = A.act, want = a && FOLLOW.has(a.name) ? a.w : 0; g.w = lerp(g.w, want, 1 - Math.exp(-dt * 16));
  for (let s = 0; s < 2; s++) {
    if (s ? !g.l : !g.r) continue; gQ.set(F[3], F[4], F[5], F[6]); for (const j of s ? [UT, LUA, LLA, LH] : [UT, RUA, RLA, RH]) { const o = 3 + j * 4; gQ.multiply(gA.set(F[o], F[o + 1], F[o + 2], F[o + 3])) }
    gB.setFromEuler(gE.set(.16 + Math.sin(t * 1.7 + s) * .03, 0, (s ? -1 : 1) * (.27 + Math.sin(t * 1.3 + s * 2) * .025))); gC.copy(gQ).multiply(G90); gB.slerp(gC, g.w * (s ? .85 : 1)); B[s ? GL : GR].quaternion.copy(gQ.invert()).multiply(gB)
  }
}
// adds the five bones and the parts to a character that is being built. In lo (at a desk) the weapon goes on the back
function gearBones(bones, body, lo) {
  const add = (p, x, y, z) => { const b = new T.Bone(); b.position.set(x, y, z); p.add(b); bones.push(b); return b };
  if (lo) { add(bones[UT], -.1, .02, -.42).rotation.set(0, 0, -.62); add(bones[UT], .2, .2, -.36).scale.setScalar(.001) } else { add(bones[RH], 0, -.14, .05); add(bones[LH], 0, -.14, .05) }
  add(body, 0, 1.5, 0); add(bones[UT], .2, .5, -.34); add(bones[UT], -.2, .5, -.34)
}

[['Podcast Parrot', 'Call Center Agent'], ['Pizza Drone', 'Pizza Tycoon'], ['Landlord Fox', 'Real Estate Agent'], ['Hamster Banker', 'Banker Cat'], ['Court Shark', 'Lawyer Fox'], ['Oil Admiral', 'Yacht Captain'], ['Treasure Golem', 'Gold Rush Grandpa'], ['Market Mech', 'Golden Bull'], ['Dragon Hamster', 'Golden Dragon']].forEach(([a, b]) => { GEAR[a] = GEAR[b] });

/* the legends of the tower: parodies with made-up names, you know them by clothes and tool. No brands, no logos */
const beard = (k, c, full) => { k.to(HD, 0, 0, 0).b(.3, .13, .12, c, 0, .03, .41, { r: .04 }).b(.34, .04, .05, c, 0, .285, .42, { r: .015 }); if (full) k.b(.8, .16, .5, c, 0, .06, .2, { r: .06 }); return k };
Object.assign(GEAR, {
  // ukulele and ice cream
  '@ukulele': k => { const W = '#B5662C'; k.R(1.1).grip(.3, '#5B3414').c(.05, .05, .9, '#5B3414', 0, .5, 0).b(.17, .28, .08, '#3A2010', 0, 0, 0).c(.36, .36, .16, W, 0, 1.12, 0, { x: Math.PI / 2, n: 22 }).c(.29, .29, .16, W, 0, 1.58, 0, { x: Math.PI / 2, n: 22 }).c(.13, .13, .17, '#1B1008', 0, 1.3, .006, { x: Math.PI / 2 }).b(.24, .05, .19, '#3A2010', 0, 1.62, 0);[-.045, -.015, .015, .045].forEach(x => k.b(.01, 1.5, .012, '#FFF3D6', x, .88, .1)); k.L(1.1, .05).n(.17, .42, '#D9A25A', 0, .06, 0, { x: Math.PI }).o(.19, '#FFF1F4', 0, .36, 0).o(.16, '#FF9DBB', 0, .58, 0).o(.05, '#D32D3F', 0, .76, 0); k.to(HD, 0, .6, .44).b(.24, .05, .06, '#DADDE3', -.18, .03, 0, { z: .12 }).b(.24, .05, .06, '#DADDE3', .18, .03, 0, { z: -.12 }); k.F(.8);[0, 1, 2, 3].forEach(i => { const a = i * 1.571; k.coin(.17, Math.cos(a) * 1.35, .3 + (i % 2) * .4, Math.sin(a) * 1.35) }) },
  // computer mouse on a cable as a flail, floppy disk as a shield
  '@floppy': k => { k.R().grip(.6, '#D8D2C0').c(.025, .025, .6, INK, .1, .62, 0, { z: -.35 }).c(.025, .025, .5, INK, .33, 1.05, 0, { z: -.6 }).b(.5, .7, .34, '#EFE9DA', .52, 1.42, 0, { r: .15 }).b(.2, .28, .06, '#C9C2AE', .4, 1.56, .16, { r: .03 }).b(.2, .28, .06, '#C9C2AE', .64, 1.56, .16, { r: .03 }); k.L(1.1).b(.95, .95, .09, '#23408F', 0, .1, .2, { r: .03 }).b(.5, .3, .11, M(STEEL), 0, .4, .2, { r: .01 }).b(.1, .22, .12, INK, .12, .4, .2, { r: .01 }).b(.7, .4, .11, '#F7F4EA', 0, -.12, .2, { r: .01 });[0, 1, 2].forEach(i => k.b(.56, .025, .12, '#8FA0C8', 0, -.02 - i * .1, .2, { r: .005 })); k.body(0, 1.99, 0).b(.56, .1, .54, '#FFFFFF', 0, 0, 0, { r: .03 }); k.F().screen(.74, .52, '#4FA8FF', 1.18, .62, .3, -.5, 11).screen(.5, .36, '#4FA8FF', -1.24, .8, -.12, .4, 9) },
  // surfboard, glasses for another world, gold chain
  '@surf': k => { k.R(1.05).e([[-.12, -.5], [.12, -.5], [.27, .2], [.27, 1], [.16, 1.6], [0, 1.95], [-.16, 1.6], [-.27, 1], [-.27, .2]], .1, '#F6FAFF', 0, 0, 0).b(.07, 2.1, .125, '#2E8BFF', 0, .62, 0, { r: .01 }).b(.5, .16, .125, '#FF7A3D', 0, .95, 0, { r: .01 }); k.to(HD, 0, .7, .36).b(.86, .3, .24, '#F2F4F7', 0, 0, .06, { r: .09 }).b(.74, .2, .05, G('#6FD6FF', .8), 0, 0, .18, { r: .03 }).b(.96, .09, .7, '#3A3F4A', 0, 0, -.34, { r: .03 }); k.body(0, 1.8, .27).t(.2, .032, M(GOLD_), 0, 0, 0, { x: -.25, s: [1, 1.15, 1] }); k.F(.5);[0, 1, 2, 3, 4].forEach(i => { const a = i * 1.257; k.b(.26, .18, .04, G(['#4FA8FF', '#FFFFFF'][i % 2]), Math.cos(a) * 1.45, .4 + (i % 2) * .4, Math.sin(a) * 1.45, { y: -a + 1.57 }) }) },
  // parcel hammer, padded vest, parcel drones
  '@parcel': k => { const C = '#C98F4E', T1 = '#8A5A2B', box = (x, y, z, s) => { k.b(.42 * s, .34 * s, .42 * s, C, x, y, z).b(.44 * s, .05, .1 * s, T1, x, y + .13 * s, z) }; k.R(1.05).c(.06, .06, 1.7, INK, 0, .4, 0).b(.95, .62, .62, C, 0, 1.35, 0).b(.97, .1, .64, T1, 0, 1.35, 0).b(.12, .64, .64, T1, 0, 1.35, 0).b(.3, .2, .03, '#FFFFFF', .28, 1.5, .31); k.body(0, 1.6, 0);[-1, 1].forEach(x => [0, .23, .46].forEach(y => k.b(.44, .21, .66, '#22304A', x * .27, -.33 + y, 0, { r: .08 }))); k.b(.05, .7, .68, M(STEEL), 0, -.1, 0, { r: .01 }).b(.6, .12, .6, '#22304A', 0, .37, 0, { r: .05 }); k.F(.8);[0, 2.09, 4.19].forEach((a, i) => { const x = Math.cos(a) * 1.45, z = Math.sin(a) * 1.45, y = .5 + i * .22; box(x, y, z, .8); k.b(.62, .03, .06, INK, x, y + .24, z).c(.17, .17, .015, G('#BFE9FF', .8), x - .3, y + .28, z).c(.17, .17, .015, G('#BFE9FF', .8), x + .3, y + .28, z) }) },
  // a glass slab that glows and an idea on a stick
  '@idea': k => { k.R(1.05).c(.05, .05, 1.3, M('#DDE2E8'), 0, .3, 0).c(.14, .1, .24, M(STEEL), 0, 1.05, 0).o(.32, G('#FFF2B8', 1.2), 0, 1.42, 0).n(.05, .2, G('#FFFFFF'), 0, 1.4, 0);[0, 1, 2, 3, 4, 5].forEach(i => { const a = i * 1.047; k.b(.05, .2, .05, G('#FFE27A'), Math.sin(a) * .56, 1.42 + Math.cos(a) * .56, 0, { z: -a }) }); k.L(1.15).b(.6, 1.05, .08, M('#23262E'), 0, .16, .2, { r: .04 }).b(.52, .95, .09, G('#EAF6FF', .95), 0, .16, .203, { r: .03 });[0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(i => k.b(.11, .11, .1, G(['#FF5C6E', '#FFB000', '#2EBD4F', '#2E8BFF', '#A24CFF', '#22D3FF', '#FF8CB8', '#8A98A6', '#E8872E'][i]), -.15 + (i % 3) * .15, .45 - Math.floor(i / 3) * .19, .205, { r: .02 })); k.body(0, 2, 0).b(.56, .17, .56, '#191B22', 0, 0, 0, { r: .05 }); beard(k, '#A9ACB5') },
  // graphics card as a sword, leather jacket
  '@chip': k => { k.R(1.05).grip(.4, INK).b(.56, 1.6, .16, '#22262E', 0, 1.1, 0).b(.6, .06, .2, G('#7EE33E'), 0, .3, 0).b(.05, 1.6, .19, G('#7EE33E', 1.1), .29, 1.1, 0).b(.12, 1.1, .05, M(GOLD_), -.33, 1.15, 0);[.62, 1.1, 1.58].forEach(y => { k.t(.2, .03, M(STEEL), 0, y, .09).c(.05, .05, .05, G('#7EE33E'), 0, y, .1, { x: Math.PI / 2 });[0, 1, 2].forEach(i => k.b(.32, .045, .02, '#59616E', 0, y, .09, { z: i * 1.047 })) }); const L = '#101217', J = M('#2A2D36'); k.on(UT).b(.42, .86, .64, J, -.3, 1.55, 0, { r: .1 }).b(.42, .86, .64, J, .3, 1.55, 0, { r: .1 }).e([[0, 0], [.2, .34], [.05, .4], [-.06, .1]], .06, L, .1, 1.62, .33).e([[0, 0], [-.2, .34], [-.05, .4], [.06, .1]], .06, L, -.1, 1.62, .33).b(.03, .3, .03, M(STEEL), .3, 1.4, .33, { z: .4 }); k.pads(J, null, .95); k.L(1).b(.5, .5, .1, '#1E5B2E', 0, .1, .18).b(.3, .3, .13, M('#3A3F4A'), 0, .1, .18).b(.16, .16, .15, G('#7EE33E'), 0, .1, .18);[-.18, -.06, .06, .18].forEach(x => k.b(.04, .66, .06, M(GOLD_), x, .1, .18)); k.F(.6);[0, 2.09, 4.19].forEach(a => k.b(.22, .22, .05, '#1E5B2E', Math.cos(a) * 1.5, .6, Math.sin(a) * 1.5, { y: -a + 1.57 }).b(.1, .1, .07, G('#7EE33E'), Math.cos(a) * 1.5, .6, Math.sin(a) * 1.5, { y: -a + 1.57 })) },
  // old New York: an oil tower as a hammer, a bag of money, monocle and a big moustache
  '@derrick': k => { const S = M('#4A4F5A'); k.R(1.05).grip(.5, '#5B3414').b(.62, .1, .62, '#5B3414', 0, .32, 0);[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => k.c(.032, .04, 1.55, S, x * .15, 1.1, z * .15, { x: -z * .13, z: x * .13 }));[.6, .95, 1.3, 1.65].forEach((y, i) => { const w = .5 - i * .1; k.b(w, .05, w, S, 0, y, 0) }); k.b(.26, .14, .26, '#8A5A2B', 0, 1.92, 0).o(.12, INK, 0, 2.12, 0).n(.09, .34, INK, 0, 2.3, 0).o(.07, INK, .18, 2.3, 0).o(.06, INK, -.17, 2.22, .06); k.L(1.1).o(.4, '#C9A66B', 0, -.05, .16, { s: [1, 1.05, .85] }).c(.13, .2, .2, '#C9A66B', 0, .38, .16).t(.14, .035, '#7A4A24', 0, .31, .16, { x: Math.PI / 2 }).c(.17, .17, .05, M(GOLD_), 0, -.05, .5, { x: Math.PI / 2 }); k.to(HD, 0, 0, 0).t(.14, .025, M(GOLD_), .18, .47, .45).c(.012, .012, .4, M(GOLD_), .33, .27, .44).b(.24, .09, .1, '#E6E8EC', -.11, .255, .44, { z: .22, r: .04 }).b(.24, .09, .1, '#E6E8EC', .11, .255, .44, { z: -.22, r: .04 }); k.pads('#23262E', M(GOLD_), .95); k.F(.7);[0, 2.09, 4.19].forEach((a, i) => { const x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5; k.c(.17, .17, .42, '#2B3142', x, .5 + i * .15, z).t(.17, .02, M(GOLD_), x, .6 + i * .15, z, { x: Math.PI / 2 }).t(.17, .02, M(GOLD_), x, .4 + i * .15, z, { x: Math.PI / 2 }) }) },
  // hot air balloon and a little plane
  '@balloon': k => { k.R(1.05).c(.045, .045, 1, '#8A5A2B', 0, .3, 0).b(.32, .24, .32, '#8A5A2B', 0, .86, 0);[[-.14, -.14], [.14, -.14], [-.14, .14], [.14, .14]].forEach(([x, z]) => k.c(.012, .012, .4, '#F3E3C0', x, 1.14, z)); k.n(.4, .5, '#E8432F', 0, 1.42, 0, { x: Math.PI, n: 18 }).o(.5, '#E8432F', 0, 1.85, 0, { s: [1, .95, 1] }).t(.49, .05, '#FFFFFF', 0, 1.85, 0, { x: Math.PI / 2 }).t(.4, .04, '#FFD24A', 0, 2.13, 0, { x: Math.PI / 2 }); beard(k, '#E8D6A6'); k.F(.9);[0, 3.14].forEach(a => { const x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5; k.b(.16, .16, .62, '#F6F8FB', x, .7, z, { r: .07 }).b(.8, .03, .18, '#E8432F', x, .7, z).b(.05, .2, .14, '#E8432F', x, .84, z - .24) }) }
});

/* ================= CHARACTER ANIMATION =================
   Clips (25-clips.js) are sampled and blended here: a base state (idle, walk to run blend, jump, land, sit, dance),
   one-shot actions on top (wave, cheer, ...), then small live touches: head turns to what matters, the body leans into
   curves, hands reach real things (keyboard, mug, phone). Quaternions are stored flat: out[3 + joint * 4]. */
const CLIP = {}, NJ = 15, PL = 3 + NJ * 4;
Object.keys(CLIPD).forEach(k => {
  const [n, dur, loop, sp, b64] = CLIPD[k], bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const raw = new Int16Array(u8.buffer), data = new Float32Array(n * PL);
  for (let f = 0; f < n; f++) { const a = f * 48, o = f * PL; for (let i = 0; i < 3; i++) data[o + i] = raw[a + i] / 8192; for (let j = 0; j < NJ; j++) { const x = raw[a + 3 + j * 3] / 32767, y = raw[a + 4 + j * 3] / 32767, z = raw[a + 5 + j * 3] / 32767, q = o + 3 + j * 4; data[q] = x; data[q + 1] = y; data[q + 2] = z; data[q + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)) } }
  CLIP[k] = { n, dur, loop: !!loop, sp, data };
});
// normalised lerp between two flat poses, only for joints j0..j1
function mixPose(a, ao, b, bo, w, out, j0, j1) {
  for (let j = j0; j < j1; j++) {
    const p = ao + 3 + j * 4, q = bo + 3 + j * 4, o = 3 + j * 4; const s = a[p] * b[q] + a[p + 1] * b[q + 1] + a[p + 2] * b[q + 2] + a[p + 3] * b[q + 3] < 0 ? -w : w, v = 1 - w;
    const x = a[p] * v + b[q] * s, y = a[p + 1] * v + b[q + 1] * s, z = a[p + 2] * v + b[q + 2] * s, r = a[p + 3] * v + b[q + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + r * r) || 1);
    out[o] = x * l; out[o + 1] = y * l; out[o + 2] = z * l; out[o + 3] = r * l;
  }
}
function sampleClip(c, t, out) {
  const x = c.loop ? ((t / c.dur) % 1 + 1) % 1 * c.n : clamp(t / c.dur, 0, 1) * (c.n - 1), i = Math.min(c.n - 1, Math.floor(x)), k = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), f = x - i, D = c.data, a = i * PL, b = k * PL;
  for (let e = 0; e < 3; e++) out[e] = D[a + e] + (D[b + e] - D[a + e]) * f; mixPose(D, a, D, b, f, out, 0, NJ); return out;
}
const Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), QE = new T.Euler(), TP1 = new Float32Array(PL), TP2 = new Float32Array(PL), TP3 = new Float32Array(PL), M4 = new T.Matrix4();
// turns joint j by Euler angles in the space of its parent
function turnJ(p, j, x, y, z) { const o = 3 + j * 4; Q0.setFromEuler(QE.set(x, y, z, 'YXZ')); Q1.set(p[o], p[o + 1], p[o + 2], p[o + 3]).premultiply(Q0); p[o] = Q1.x; p[o + 1] = Q1.y; p[o + 2] = Q1.z; p[o + 3] = Q1.w }
function setJ(p, j, x, y, z) { const o = 3 + j * 4; Q0.setFromEuler(QE.set(x, y, z, 'YXZ')); p[o] = Q0.x; p[o + 1] = Q0.y; p[o + 2] = Q0.z; p[o + 3] = Q0.w }
/* two-bone reach: puts a hand on a point given in chest space (origin = waist joint, standing directions) */
const vS = new T.Vector3(), vD = new T.Vector3(), vN = new T.Vector3(), vQ = new T.Vector3(), vX = new T.Vector3(), vU = new T.Vector3(), vV = new T.Vector3(), vZ = new T.Vector3();
function reach(p, left, x, y, z, w, wrist, out) {
  if (w <= .001) return; const sd = left ? 1 : -1, ja = left ? LUA : RUA, L1 = .4, L2 = .46; vS.set(sd * AX, .6, 0); vD.set(x, y, z).sub(vS); const D = clamp(vD.length(), .2, L1 + L2 - .012); vN.copy(vD).normalize();
  vQ.set(sd * (out === undefined ? .45 : out), -.75, -.6); vQ.addScaledVector(vN, -vQ.dot(vN)).normalize(); // elbows point down, back and a little out
  const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); vU.copy(vN).multiplyScalar(a).addScaledVector(vQ, h).normalize(); vV.copy(vN).multiplyScalar(D - a).addScaledVector(vQ, -h).normalize(); vX.crossVectors(vN, vQ).normalize();
  const fr = (d, q) => { const y1 = d.clone().negate(); vZ.crossVectors(vX, y1); q.setFromRotationMatrix(M4.makeBasis(vX, y1, vZ)) };
  fr(vU, Q0); fr(vV, Q1); Q1.premultiply(Q0.clone().invert()); const set = (j, q) => { const o = 3 + j * 4, s = p[o] * q.x + p[o + 1] * q.y + p[o + 2] * q.z + p[o + 3] * q.w < 0 ? -w : w; let X = p[o] * (1 - w) + q.x * s, Y = p[o + 1] * (1 - w) + q.y * s, Z = p[o + 2] * (1 - w) + q.z * s, W = p[o + 3] * (1 - w) + q.w * s; const l = 1 / (Math.hypot(X, Y, Z, W) || 1); p[o] = X * l; p[o + 1] = Y * l; p[o + 2] = Z * l; p[o + 3] = W * l };
  set(ja, Q0); set(ja + 1, Q1); Q0.setFromEuler(QE.set(wrist || 0, 0, 0)); set(ja + 2, Q0);
}
// height of the lowest shoe corner over the ground for a pose
const fA = new T.Quaternion(), fB = new T.Quaternion(), fV = new T.Vector3(), fP = new T.Vector3();
function footLow(p) {
  let low = 9; for (const c of [[LUL, LLL, LF], [RUL, RLL, RF]]) {
    fA.set(p[3], p[4], p[5], p[6]); fP.set(p[0], JR[0][1] + p[1], p[2]); let pr = LT;
    for (const j of c) { const a = JR[j], b = JR[pr], o = 3 + j * 4; fV.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).applyQuaternion(fA); fP.add(fV); fA.multiply(fB.set(p[o], p[o + 1], p[o + 2], p[o + 3])); pr = j }
    for (let k = 0; k < 4; k++) { fV.set(k & 1 ? .19 : -.19, -.16, k & 2 ? .36 : -.2).applyQuaternion(fA); low = Math.min(low, fP.y + fV.y) }
  } return low;
}
/* ---------- our own clips for everything you see most: idle, walk, run, jump, fall, land, wave, cheer, raise, watch, stretch ----------
   Written for these short square bodies: big clear poses, both feet planted, arms close to the body. */
const TAU = Math.PI * 2, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
function bake(name, dur, n, loop, sp, f, ground) {
  const data = new Float32Array(n * PL), p = new Float32Array(PL);
  for (let i = 0; i < n; i++) { p.fill(0); for (let j = 0; j < NJ; j++) p[6 + j * 4] = 1; const lift = f(p, loop ? i / n : i / (n - 1)) || 0; if (ground !== false) p[1] -= footLow(p); p[1] += lift; data.set(p, i * PL) }
  CLIP[name] = { n, dur, loop, sp, data };
}
// key poses: [time 0..1, height, {joint: [x, y, z]}]; joints that are left out stay straight
function poseKeys(p, u, K) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = smooth((u - a[0]) / Math.max(1e-4, b[0] - a[0])), Z = [0, 0, 0];
  for (let j = 0; j < NJ; j++) { const x = a[2][j] || Z, y = b[2][j] || Z; setJ(p, j, lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k)) } return lerp(a[1], b[1], k);
}
// one leg of a step: phase 0 = passing under the body on the way forward, a quarter later = reaching forward
function stepLeg(p, left, ph, amp, bias, bend, soft, lean) {
  const sd = left ? 1 : -1, a = left ? LUL : RUL, c = Math.cos(ph), hip = -(bias + amp * Math.sin(ph)), knee = soft + bend * Math.pow(Math.max(0, Math.cos(ph + .45)), 1.25), st = clamp(.5 - c * 1.6, 0, 1), off = clamp(-Math.sin(ph) * 1.4 - .3, 0, 1) * st;
  setJ(p, a, hip, 0, sd * .02); setJ(p, a + 1, knee, 0, 0); setJ(p, a + 2, lerp(-.12, clamp(-(hip + knee + lean), -.5, .7), st) + off * .5, 0, 0);
}
bake('idle', 4, 48, true, 0, (p, u) => {
  const b = Math.sin(u * TAU * 2), w = Math.sin(u * TAU), x = w * .035; p[0] = x;
  setJ(p, LT, 0, w * .03, w * .012); setJ(p, UT, .015 + b * .022, w * .04, -w * .02); setJ(p, HD, -.02 - b * .03, -w * .05, w * .015);
  setJ(p, LUL, -.02, .14, -x + .03); setJ(p, RUL, -.02, -.14, -x - .03); setJ(p, LLL, .04, 0, 0); setJ(p, RLL, .04, 0, 0); setJ(p, LF, -.02, 0, x - .03); setJ(p, RF, -.02, 0, x + .03);
  const z = .1 + b * .028; setJ(p, LUA, .06 + b * .03, 0, z); setJ(p, RUA, .06 - b * .02, 0, -z); setJ(p, LLA, -.2 - b * .03, 0, -.05); setJ(p, RLA, -.24 - b * .04, 0, .05);
});
bake('walk', .86, 30, true, 2.35, (p, u) => {
  const f = u * TAU, s = Math.sin(f), c = Math.cos(f); p[0] = -c * .035;
  setJ(p, LT, .02, s * -.12, c * .035); setJ(p, UT, .05, s * .24, c * -.05); setJ(p, HD, -.04 + Math.cos(f * 2) * .025, s * -.12, 0);
  stepLeg(p, true, f, .56, .06, .8, .08, .02); stepLeg(p, false, f + Math.PI, .56, .06, .8, .08, .02);
  setJ(p, RUA, .04 - s * .62, 0, -.1); setJ(p, LUA, .04 + s * .62, 0, .1); setJ(p, RLA, -.35 - Math.max(0, s) * .45, 0, .06); setJ(p, LLA, -.35 - Math.max(0, -s) * .45, 0, -.06);
});
bake('run', .56, 28, true, 8.2, (p, u) => {
  const f = u * TAU, s = Math.sin(f), c = Math.cos(f); p[0] = -c * .03;
  setJ(p, LT, .1, s * -.2, c * .05); setJ(p, UT, .16, s * .42, c * -.07); setJ(p, HD, -.2 + Math.cos(f * 2) * .03, s * -.22, 0);
  stepLeg(p, true, f, .98, .22, 1.5, .18, .1); stepLeg(p, false, f + Math.PI, .98, .22, 1.5, .18, .1);
  setJ(p, RUA, .18 - s * 1.12, .3 * Math.max(0, s), -.16); setJ(p, LUA, .18 + s * 1.12, -.3 * Math.max(0, -s), .16); setJ(p, RLA, -1.5 - s * .3, 0, .1); setJ(p, LLA, -1.5 + s * .3, 0, -.1);
  return .17 * Math.pow(Math.max(0, -Math.cos(f * 2)), 1.2);
});
bake('jump', .5, 16, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, { [UT]: [.3, 0, 0], [HD]: [.05, 0, 0], [LUA]: [.8, 0, .3], [RUA]: [.8, 0, -.3], [LLA]: [-.4, 0, 0], [RLA]: [-.4, 0, 0], [LUL]: [-.7, 0, 0], [RUL]: [-.7, 0, 0], [LLL]: [1.2, 0, 0], [RLL]: [1.2, 0, 0], [LF]: [-.4, 0, 0], [RF]: [-.4, 0, 0] }],
  [.28, 0, { [UT]: [-.08, 0, 0], [HD]: [-.2, 0, 0], [LUA]: [-2.7, 0, .15], [RUA]: [-2.7, 0, -.15], [LLA]: [-.3, 0, 0], [RLA]: [-.3, 0, 0], [LUL]: [.1, 0, 0], [RUL]: [.05, 0, 0], [LLL]: [.1, 0, 0], [RLL]: [.1, 0, 0], [LF]: [.6, 0, 0], [RF]: [.6, 0, 0] }],
  [1, 0, { [UT]: [.06, .12, 0], [HD]: [-.05, -.1, 0], [LUA]: [-2.2, 0, .55], [RUA]: [-2.3, 0, -.55], [LLA]: [-.6, 0, 0], [RLA]: [-.6, 0, 0], [LUL]: [-1.15, 0, .05], [RUL]: [.1, 0, -.05], [LLL]: [1.5, 0, 0], [RLL]: [.75, 0, 0], [LF]: [.3, 0, 0], [RF]: [.5, 0, 0] }]]), false);
bake('air', .7, 20, true, 0, (p, u) => {
  const s = Math.sin(u * TAU), c = Math.cos(u * TAU); setJ(p, UT, .1, s * .08, 0); setJ(p, HD, .1, 0, 0); setJ(p, LUA, -2.1 + s * .35, 0, .8 + c * .2); setJ(p, RUA, -2.1 - s * .35, 0, -.8 + c * .2); setJ(p, LLA, -.6, 0, 0); setJ(p, RLA, -.6, 0, 0);
  setJ(p, LUL, -.55 + s * .25, 0, .1); setJ(p, RUL, -.15 - s * .25, 0, -.1); setJ(p, LLL, .85, 0, 0); setJ(p, RLL, .6, 0, 0); setJ(p, LF, .25, 0, 0); setJ(p, RF, .35, 0, 0);
}, false);
bake('land', .46, 18, false, 0, (p, u) => { poseKeys(p, u, [
  [0, 0, { [UT]: [.15, 0, 0], [LUA]: [-1.2, 0, .8], [RUA]: [-1.2, 0, -.8], [LLA]: [-.5, 0, 0], [RLA]: [-.5, 0, 0], [LUL]: [-.3, .1, .06], [RUL]: [-.3, -.1, -.06], [LLL]: [.5, 0, 0], [RLL]: [.5, 0, 0], [LF]: [-.2, 0, 0], [RF]: [-.2, 0, 0] }],
  [.3, 0, { [UT]: [.5, 0, 0], [HD]: [-.25, 0, 0], [LUA]: [.5, 0, .55], [RUA]: [.5, 0, -.55], [LLA]: [-.5, 0, 0], [RLA]: [-.5, 0, 0], [LUL]: [-1.15, .15, .1], [RUL]: [-1.15, -.15, -.1], [LLL]: [1.75, 0, 0], [RLL]: [1.75, 0, 0], [LF]: [-.6, 0, 0], [RF]: [-.6, 0, 0] }],
  [1, 0, { [UT]: [.015, 0, 0], [LUA]: [.06, 0, .1], [RUA]: [.06, 0, -.1], [LLA]: [-.2, 0, 0], [RLA]: [-.24, 0, 0], [LUL]: [-.02, .14, .03], [RUL]: [-.02, -.14, -.03], [LLL]: [.04, 0, 0], [RLL]: [.04, 0, 0] }]]) });
bake('wave', 1.7, 48, false, 0, (p, u) => {
  const e = smooth(u / .16) * smooth((1 - u) / .18), w = Math.sin(u * TAU * 3.5) * e, hop = Math.max(0, Math.sin(u * TAU * 1.75)) * e; setJ(p, LT, 0, 0, .05 * e); setJ(p, UT, -.04 * e, .16 * e, .1 * e); setJ(p, HD, -.06 * e, -.12 * e, -.14 * e + w * .05);
  setJ(p, RUA, -.2 * e, 0, -.1 - 2.45 * e); setJ(p, RLA, -.24 * (1 - e), 0, (-.35 + w * .55) * e); setJ(p, RH, 0, 0, w * .25); setJ(p, LUA, .06 + .1 * e, 0, .1 + .14 * e); setJ(p, LLA, -.2 - .3 * e, 0, 0);
  setJ(p, LUL, -.02, .14, .03 - .05 * e); setJ(p, RUL, -.02, -.14, -.03 - .05 * e); setJ(p, LF, 0, 0, 0); p[0] = .03 * e; return hop * .03;
});
bake('power', 2.4, 48, true, 0, (p, u) => { // feet apart, fists down, chest out: a strong outline
  const b = Math.sin(u * TAU), t = Math.sin(u * TAU * 6) * .012; setJ(p, UT, -.14 + b * .03, 0, t); setJ(p, HD, .1 - b * .05, 0, 0); [[LUA, LLA, LUL, LLL, LF, 1], [RUA, RLA, RUL, RLL, RF, -1]].forEach(([a, f, h, k, o, s]) => { setJ(p, a, .1, 0, s * (.62 + b * .04) + t); setJ(p, f, -.75, 0, -s * .35); setJ(p, h, -.12, s * .3, s * .3); setJ(p, k, .16, 0, 0); setJ(p, o, -.04, 0, -s * .28) });
});
bake('cheer', 1.8, 54, false, 0, (p, u) => {
  const e = smooth(u / .12) * smooth((1 - u) / .15), h = Math.sin(clamp((u - .1) / .72, 0, 1) * Math.PI * 3), up = Math.abs(h) * e, k = (1 - Math.abs(h)) * e; setJ(p, UT, .16 * k - .1 * up, 0, 0); setJ(p, HD, -.24 * up, 0, 0);
  [[LUA, LLA, 1], [RUA, RLA, -1]].forEach(([a, b, sd]) => { setJ(p, a, .06 - 2.6 * e - .25 * up, 0, sd * (.1 + .25 * e)); setJ(p, b, -.2 - 1.25 * k, 0, 0) });
  [[LUL, 1], [RUL, -1]].forEach(([a, sd]) => { setJ(p, a, -.02 - .75 * k - .2 * up, sd * .14, sd * (.03 + .14 * up)); setJ(p, a + 1, .04 + 1.35 * k + .5 * up, 0, 0); setJ(p, a + 2, -.02 - .6 * k + .4 * up, 0, 0) }); return up * .55;
});
bake('raise', 2.3, 64, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, { [LUA]: [.06, 0, .1], [RUA]: [.06, 0, -.1], [LLA]: [-.2, 0, 0], [RLA]: [-.24, 0, 0] }],
  [.17, 0, { [UT]: [.45, -.3, 0], [HD]: [.15, .1, 0], [LUA]: [.35, 0, .3], [RUA]: [.5, 0, -.35], [LLA]: [-.8, 0, 0], [RLA]: [-1.5, 0, 0], [LUL]: [-.85, .15, .05], [RUL]: [-.85, -.15, -.05], [LLL]: [1.4, 0, 0], [RLL]: [1.4, 0, 0], [LF]: [-.55, 0, 0], [RF]: [-.55, 0, 0] }],
  [.32, 0, { [UT]: [-.14, .35, .05], [HD]: [-.38, -.2, 0], [LUA]: [.35, 0, .72], [RUA]: [-3.02, 0, -.12], [LLA]: [-1.35, 0, -.75], [RLA]: [-.05, 0, 0], [LUL]: [-.12, .25, .22], [RUL]: [.05, -.2, -.22], [LLL]: [.12, 0, 0], [RLL]: [.02, 0, 0], [LF]: [0, 0, -.2], [RF]: [0, 0, .2] }],
  [.82, 0, { [UT]: [-.1, .3, .04], [HD]: [-.3, -.18, 0], [LUA]: [.35, 0, .7], [RUA]: [-2.94, 0, -.14], [LLA]: [-1.35, 0, -.75], [RLA]: [-.12, 0, 0], [LUL]: [-.12, .25, .22], [RUL]: [.05, -.2, -.22], [LLL]: [.12, 0, 0], [RLL]: [.02, 0, 0], [LF]: [0, 0, -.2], [RF]: [0, 0, .2] }],
  [1, 0, { [LUA]: [.06, 0, .1], [RUA]: [.06, 0, -.1], [LLA]: [-.2, 0, 0], [RLA]: [-.24, 0, 0] }]]));
bake('watch', 2.6, 40, false, 0, (p, u) => { const e = smooth(u / .16) * smooth((1 - u) / .16), t = Math.sin(clamp((u - .35) / .35, 0, 1) * TAU * 2) * e; setJ(p, RUA, .06 - .95 * e, .35 * e, -.1 - .1 * e); setJ(p, RLA, -.24 - 1.35 * e, 0, .5 * e); setJ(p, RH, 0, -.5 * e, 0); setJ(p, HD, .34 * e, -.3 * e, 0); setJ(p, UT, .06 * e, -.08 * e, 0); setJ(p, LUA, .06, 0, .1); setJ(p, LLA, -.2, 0, 0); setJ(p, LF, Math.min(0, t) * .25, 0, 0) });
bake('stretch', 2.8, 44, false, 0, (p, u) => { const e = smooth(u / .28) * smooth((1 - u) / .22), w = Math.sin(clamp((u - .3) / .45, 0, 1) * TAU) * e; [[LUA, LLA, 1], [RUA, RLA, -1]].forEach(([a, b, sd]) => { setJ(p, a, .06 - 2.95 * e, 0, sd * (.1 + .12 * e)); setJ(p, b, -.2 - .25 * e, 0, 0) }); setJ(p, UT, -.2 * e, 0, w * .2); setJ(p, HD, -.3 * e, 0, w * .12); setJ(p, LF, .22 * e, 0, 0); setJ(p, RF, .22 * e, 0, 0); return 0 });
/* our own dance: 24 beats at 126 bpm in three parts (pumps, hands in the air, point and spin), baked into a clip like the others */
(() => {
  const dur = 24 / 2.1, n = 230, data = new Float32Array(n * PL), p = new Float32Array(PL), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
  for (let f = 0; f < n; f++) {
    const b = f / n * 24, w = Math.sin(b * Math.PI), dn = .5 - .5 * Math.cos(b * Math.PI * 2), part = Math.floor(b / 8), u = b % 8, mix = sm((u - 7.4) / .6), W = [0, 0, 0]; W[part] = 1 - mix; W[(part + 1) % 3] += mix;
    const spin = part === 2 && u > 3.5 && u < 6 ? sm((u - 3.5) / 2) * Math.PI * 2 : 0, L = Math.max(0, -w) ** 1.5, R_ = Math.max(0, w) ** 1.5, side = .13 * W[0] + .05 * W[1] + .1 * W[2];
    p.fill(0); p[0] = w * side; setJ(p, LT, 0, w * .16 + spin, w * -.1); setJ(p, UT, .04 + dn * .06, w * -.3, w * .16); setJ(p, HD, -.06 + dn * .14, w * .2, w * -.1);
    const leg = (a, l, sd) => { const k = .22 * dn + .75 * l * (1 - W[1] * .6); setJ(p, a, -k * .95, 0, sd * (.1 + .12 * l) + w * .1); setJ(p, a + 1, k * 1.7, 0, 0); setJ(p, a + 2, -k * .75, 0, -sd * .08 - w * .05) }; leg(LUL, L, 1); leg(RUL, R_, -1);
    const A = [[-.5 + w * .75, .32, -1.7, -.5 - w * .75, -.32, -1.7], [-2.75, -.12 + w * .32, -.35 - dn * .5, -2.75, .12 + w * .32, -.35 - dn * .5], w > 0 ? [-.35, .5, -1.9, -2.5, -.55, -.12] : [-2.5, .55, -.12, -.35, -.5, -1.9]], q = [0, 0, 0, 0, 0, 0]; const s2 = sm(Math.abs(w) * 1.6), rest = [-1.2, .5, -1.6, -1.2, -.5, -1.6]; for (let i = 0; i < 6; i++) { A[2][i] = lerp(rest[i], A[2][i], s2); for (let k = 0; k < 3; k++) q[i] += A[k][i] * W[k] }
    setJ(p, LUA, q[0], 0, q[1]); setJ(p, LLA, q[2], 0, 0); setJ(p, LH, 0, 0, 0); setJ(p, RUA, q[3], 0, q[4]); setJ(p, RLA, q[5], 0, 0); setJ(p, RH, 0, 0, 0); p[1] -= footLow(p); data.set(p, f * PL);
  }
  CLIP.dance = { n, dur, loop: true, sp: 0, data };
})();
function newAnim() { return { st: '', t: 0, ph: Math.random(), fadeT: 1, fadeD: .01, from: new Float32Array(PL), out: new Float32Array(PL), act: null, ly: 0, lp: 0, lean: 0, acc: 0, sp0: 0, sp: 0, air: 0, fid: rnd(4, 12), sit: null } }
function goState(A, s, fade) { if (A.st === s) return; if (A.st) { A.from.set(A.out); A.fadeT = 0; A.fadeD = fade } A.st = s; A.t = 0 }
/* one-shot action on top of the base state. o: full (whole body), fade, loop (seconds to repeat), sp (speed), from, to */
function playAct(av, name, o) { const c = CLIP[name]; if (!c) return; o = o || {}; av.A.act = { c, name, idle: !!o.idle, t: o.from || 0, end: o.loop ? o.loop : (o.to || c.dur), rep: !!o.loop, el: 0, sp: o.sp || 1, full: !!o.full, fade: o.fade || .16, w: 0, now: new Float32Array(PL) } }
function stopAct(av) { const a = av.A.act; if (a) a.end = Math.min(a.end, (a.rep ? a.el : a.t) + a.fade * a.sp) }
const isActing = av => !!av.A.act && !av.A.act.idle;
/* mode: idle, walk (blends walk to run by speed), air, sit, dance */
function animAvatar(av, dt, mode, speed, vy) {
  const A = av.A, T_ = TP1; av.ph += dt * 2; A.t += dt;
  // face
  av.blinkT -= dt; if (av.moodT > 0) av.moodT -= dt; const md = av.moodT > 0 && MOODS.has(av.mood) ? av.mood : '';
  if (av.blinkT < 0 && md !== 'happy' && md !== 'sleep') { setFace(av, 'blink'); if (av.blinkT < -.11) av.blinkT = Math.random() < .2 ? .12 : rnd(2.2, 5) } else setFace(av, md === 'talk' ? (Math.sin(av.ph * 9) + Math.sin(av.ph * 5.3) > 0 ? 'talk' : '') : md);
  if (av.wave > 0) { if (!A.act) playAct(av, 'wave'); av.wave = 0 }
  if (A.act && A.act.idle && mode !== 'idle') stopAct(av);
  // base state
  A.sp = lerp(A.sp, speed || 0, 1 - Math.exp(-dt * 12)); const s = A.sp;
  if (mode === 'air') { A.air += dt; if (A.st !== 'jump' && A.st !== 'fall') { if (vy > 2) goState(A, 'jump', .07); else if (A.air > .09) goState(A, 'fall', .22) } else if (A.st === 'jump' && vy < -7) goState(A, 'fall', .2) }
  else {
    const was = A.st === 'jump' || A.st === 'fall'; if (was) A.landed = A.air; A.air = 0;
    if (mode === 'walk') goState(A, 'move', was ? .1 : .16); else if (mode === 'sit' || mode === 'dance') goState(A, mode, .3);
    else if (was && A.landed > .25) goState(A, 'land', .06); else if (A.st !== 'land' || A.t > .44) goState(A, 'idle', A.st === 'land' ? .22 : .2);
  }
  if (A.st === 'move') {
    // walk (2.35 units per second) blends into run (8.2): both clips run on one shared phase so the feet stay in step
    const w = clamp((s - 3) / 3.4, 0, 1), W = CLIP.walk, U = CLIP.run, gs = lerp(W.sp, U.sp, w), cyc = lerp(1 / W.dur, 1 / U.dur, w) * clamp(s / gs, .6, lerp(1.8, 1.32, w)); A.ph = (A.ph + cyc * dt) % 1;
    if (w < .999) sampleClip(W, A.ph * W.dur, T_); if (w > .001) { const B = w < .999 ? TP2 : T_; sampleClip(U, A.ph * U.dur, B); if (w < .999) { mixPose(T_, 0, B, 0, w, T_, 0, NJ); for (let e = 0; e < 3; e++) T_[e] = lerp(T_[e], B[e], w) } }
    T_[1] -= footLow(T_) * (1 - w * w); // only a real run leaves the ground
  } else if (A.st === 'jump') sampleClip(CLIP.jump, A.t, T_); else if (A.st === 'fall') { sampleClip(CLIP.air, A.t, T_) }
  else if (A.st === 'land') sampleClip(CLIP.land, A.t, T_); else if (A.st === 'dance') sampleClip(CLIP.dance, A.t, T_);
  else if (A.st === 'sit') poseSit(av, T_, dt); else { sampleClip(CLIP.idle, A.t, T_); A.fid -= dt; if (A.fid < 0) { A.fid = rnd(6, 13); if (Math.random() < .4 && !A.act && !av.look && s < .3) playAct(av, Math.random() < .6 ? 'watch' : 'stretch', { full: false, fade: .25, idle: true }); else { A.fy = rnd(-.7, .7); A.fd = rnd(1.2, 2.6) } } if (A.fd > 0) A.fd -= dt }
  if (A.st === 'jump' || A.st === 'fall') T_[1] = clamp(T_[1], -.12, .1);
  // cross-fade from the pose we had when the state changed
  const O = A.out; if (A.fadeT < A.fadeD) { A.fadeT += dt; let k = Math.min(1, A.fadeT / A.fadeD); k = k * k * (3 - 2 * k); mixPose(A.from, 0, T_, 0, k, O, 0, NJ); for (let e = 0; e < 3; e++) O[e] = lerp(A.from[e], T_[e], k) } else O.set(T_);
  // action on top
  const a = A.act; TP3.set(O);
  if (a) {
    a.t += dt * a.sp; a.el += dt; const left = (a.rep ? a.end - a.el : (a.end - a.t) / a.sp); a.w = Math.min(1, Math.min(a.el, Math.max(0, left)) / a.fade); const w = a.w * a.w * (3 - 2 * a.w);
    const c = a.c; sampleClip(c, a.rep && !c.loop ? a.t % c.dur : a.t, TP2); if (a.full) { mixPose(O, 0, TP2, 0, w, TP3, 0, NJ); for (let e = 0; e < 3; e++) TP3[e] = lerp(O[e], TP2[e], w) } else mixPose(O, 0, TP2, 0, w, TP3, UT, LUL);
    if (left <= 0) A.act = null;
  }
  // a tool in the hand: the arm carries it, unless a big move uses the arms
  if (av.gear && !av.gear.lo && mode !== 'sit') { const h = (1 - (a ? a.w : 0)) * (A.st === 'move' ? .8 : .94), H_ = holdPose(); if (h > .01) { if (av.gear.r) mixPose(TP3, 0, H_, 0, h, TP3, RUA, RH + 1); if (av.gear.l) mixPose(TP3, 0, H_, 0, h, TP3, LUA, LH + 1) } }
  // live touches
  const F = TP3; let hy = 0, hp = 0; if (av.look) { hy = clamp(av.look[0], -1.15, 1.15); hp = clamp(av.look[1] || 0, -.6, .6) } else if (A.st === 'idle' && A.fd > 0) hy = A.fy;
  const kl = 1 - Math.exp(-dt * 6); A.ly += (hy - A.ly) * kl; A.lp += (hp - A.lp) * kl; if (Math.abs(A.ly) + Math.abs(A.lp) > .004) { turnJ(F, HD, A.lp * .8, A.ly * .72, 0); turnJ(F, UT, A.lp * .12, A.ly * .28, 0) }
  if (mode === 'walk' || Math.abs(A.lean) > .002) { A.lean += (clamp((av.turn || 0) * .035 * Math.min(1, s / 8), -.22, .22) - A.lean) * (1 - Math.exp(-dt * 9)); const ac = clamp(((speed || 0) - A.sp0) / Math.max(dt, .001) * .004, -.16, .16); A.acc += (ac - A.acc) * (1 - Math.exp(-dt * 8)); turnJ(F, LT, A.acc, 0, -A.lean); turnJ(F, HD, 0, 0, A.lean * .5) } A.sp0 = speed || 0;
  if (av.squash > 0) av.squash = Math.max(0, av.squash - dt * 1.6); A.str = lerp(A.str || 0, mode === 'air' ? clamp((vy || 0) * .005, -.03, .1) : 0, 1 - Math.exp(-dt * 14)); const q = av.squash - A.str; av.body.scale.set(1 + q * .6, 1 - q, 1 + q * .6);
  applyPose(av, F); if (av.gear) gearPose(av, dt, F);
}
function applyPose(av, F) { const B = av.bones; B[0].position.set(F[0], JR[0][1] + F[1], F[2]); for (let j = 0; j < NJ; j++) { const o = 3 + j * 4; B[j].quaternion.set(F[o], F[o + 1], F[o + 2], F[o + 3]) } }
// frees the graphics memory of a character that is not used any more (shared worker geometry stays)
function dropAvatar(av) { av.body.children.forEach(c => { if (c.isSkinnedMesh) { c.skeleton.dispose(); if (!av.shared) c.geometry.dispose() } }) }

/* ---------- sitting: work at the desk, or relax on a bench ----------
   Every job is a set of hand points in chest space, a head angle and a lean. The values glide to each other, so a worker
   really lifts the mug from the desk, drinks, puts it back and goes on typing. */
const SEAT = -.34; // hips below standing height when sitting
const HANDS = { // [left x, y, z, right x, y, z, head yaw, head pitch, lean forward, wrist]
  type: [.26, .3, .6, -.26, .3, .6, 0, .16, .1, -.1], mouse: [.26, .3, .6, -.62, .3, .58, -.05, .12, .08, -.1], read: [.42, .28, .5, -.42, .28, .5, .1, .2, .05, -.1],
  think: [.5, .3, .46, -.16, .72, .42, .3, -.12, -.06, .5], sip: [.4, .3, .5, -.14, .78, .46, 0, -.12, -.08, .3], phone: [.3, .3, .55, -.5, .92, .14, .25, 0, -.04, .6],
  stretch: [.62, 1.22, -.05, -.62, 1.22, -.05, 0, -.4, -.2, 0], cheer: [.55, 1.2, .2, -.55, 1.2, .2, 0, -.25, -.04, 0], palm: [.3, .3, .55, -.08, .86, .42, 0, .4, .16, .8], sleep: [.3, .3, .5, -.3, .3, .5, .2, .55, .34, 0],
  wave: [.3, .3, .55, -.86, 1.05, .28, 0, -.05, 0, 0], knees: [.3, -.06, .38, -.3, -.06, .38, 0, .05, 0, 0], tablet: [.2, .34, .42, -.2, .34, .42, 0, .34, .06, .3]
};
const JOBS = [['type', 46, 4, 9], ['mouse', 18, 3, 6], ['read', 10, 2, 5], ['think', 8, 2.5, 4.5], ['sip', 7, 3.2, 3.2], ['phone', 6, 4, 8], ['stretch', 4, 2.4, 2.4]];
function setJob(av, job, sec) { const Z = av.A.sit || (av.A.sit = newSit()); if (Z.job !== job) { Z.job = job; Z.jt = 0 } Z.dur = sec }
function newSit() { return { job: 'type', jt: 0, dur: rnd(1, 6), v: Float32Array.from(HANDS.type), burst: 0, tap: 0, bench: false } }
function poseSit(av, p, dt) {
  const Z = av.A.sit || (av.A.sit = newSit()), n = av.ph; Z.jt += dt;
  if (Z.jt > Z.dur) { if (Z.bench) { Z.job = pick(['knees', 'knees', 'tablet', 'phone']); Z.dur = rnd(5, 12) } else { let r = Math.random() * 99; const j = JOBS.find(q => (r -= q[1]) < 0) || JOBS[0]; Z.job = j[0] === Z.job ? 'type' : j[0]; Z.dur = rnd(j[2], j[3]) } Z.jt = 0 }
  const J = Z.job, H = HANDS[J], v = Z.v, k = 1 - Math.exp(-dt * (J === 'cheer' ? 11 : 6.5)); for (let i = 0; i < 10; i++) v[i] += (H[i] - v[i]) * k;
  p.fill(0); for (let j = 0; j < NJ; j++) p[6 + j * 4] = 1; p[1] = SEAT;
  // typing comes in bursts, each hand has its own rhythm
  let l = 0, r = 0, lx = 0, rx = 0; if (J === 'type') { const on = Math.sin(n * .7) + Math.sin(n * 1.13 + 2) > -.7 ? 1 : 0; Z.burst += (on - Z.burst) * Math.min(1, dt * 8); const b = Z.burst; l = Math.max(0, Math.sin(n * 9.3)) * .045 * b; r = Math.max(0, Math.sin(n * 8.1 + 1.7)) * .045 * b; lx = Math.sin(n * 2.3) * .05 * b; rx = Math.sin(n * 1.9 + 1) * .05 * b }
  if (J === 'mouse') { rx = Math.sin(n * 1.4) * .05 + Math.sin(n * 3.1) * .02; r = Math.sin(n * 2.2) * .008 }
  let ry = 0; if (J === 'sip') { const q = Z.jt / 3.2; if (q < .22 || q > .8) { ry = -1 } } const mug = ry; // reach for the mug first, lift it, then put it back
  const RX = v[3] + rx, RY = v[4] + r, RZ = v[5];
  const br = Math.sin(n * .85) * .012, sway = Math.sin(n * .31) * .03 + Math.sin(n * .73) * .015, bob = J === 'cheer' ? Math.abs(Math.sin(n * 4.2)) * .06 : 0; p[1] += bob + br * .3;
  setJ(p, LT, 0, 0, 0); setJ(p, UT, v[8] + br, sway, sway * .3); const nod = J === 'phone' || av.mood === 'talk' ? Math.sin(n * 2.6) * .05 : 0; setJ(p, HD, v[7] - v[8] * .5 + nod + (J === 'type' ? Math.sin(n * .5) * .05 : 0), v[6] + (J === 'read' ? Math.sin(n * .8) * .22 : 0) - sway, 0);
  const tapOn = J === 'phone' || J === 'think', tp = tapOn ? Math.max(0, Math.sin(n * 5)) * .16 : 0;
  setJ(p, LUL, -1.5, .1, 0); setJ(p, LLL, 1.46, 0, 0); setJ(p, LF, .04, 0, 0); setJ(p, RUL, -1.5, -.1, 0); setJ(p, RLL, 1.46, 0, 0); setJ(p, RF, .04 - tp, 0, 0);
  if (mug) { Z.mx = (Z.mx || 0) + (1 - (Z.mx || 0)) * Math.min(1, dt * 9) } else Z.mx = (Z.mx || 0) * Math.exp(-dt * 5); const m = J === 'sip' || Z.mx > .02 ? Z.mx : 0;
  reach(p, true, v[0] + lx, v[1] + l, v[2], 1, v[9]); reach(p, false, lerp(RX, -.62, m), lerp(RY, .34, m) + (J === 'wave' ? 0 : 0), lerp(RZ, .62, m), 1, v[9]);
  if (J === 'wave') { turnJ(p, RLA, 0, 0, Math.sin(n * 7) * .4) }
  showProp(av, 'mug', J === 'sip' && Z.jt > .55 && Z.jt < 2.95); showProp(av, 'phone', J === 'phone' && Z.jt > .35); showProp(av, 'tablet', J === 'tablet');
  if (J === 'cheer' || J === 'wave') { av.mood = 'happy'; av.moodT = .3 } else if (J === 'phone') { av.mood = 'talk'; av.moodT = .3 } else if (J === 'palm') { av.mood = 'sad'; av.moodT = .3 } else if (J === 'sleep') { av.mood = 'sleep'; av.moodT = .3 } else if (J === 'stretch' && Z.jt > .5) { av.mood = 'sleep'; av.moodT = .2 }
}
// small things in the right hand
const PROPG = {};
function showProp(av, k, on) {
  if (!av.props) { if (!on) return; av.props = {} } const o = av.props[k]; if (o) { o.visible = on; return } if (!on) return;
  if (!PROPG[k]) { const g = new T.Group(); if (k === 'mug') { const c = mesh(geoCyl(.12, .1, .2, 14), mat(0xFFFFFF, { roughness: .3 }), 0, 0, 0, g, { noCast: true }); c.position.y = .02; mesh(geoCyl(.1, .1, .01, 12), mat(0x5A3418), 0, .12, 0, g, { noCast: true }); const h = mesh(new T.TorusGeometry(.07, .02, 6, 12), mat(0xFFFFFF, { roughness: .3 }), -.13, .02, 0, g, { noCast: true }); h.rotation.z = Math.PI } if (k === 'phone') part(.13, .3, .05, mat(0x15151C, { roughness: .3 }), 0, -.15, 0, g, { r: .02 }); if (k === 'tablet') { part(.5, .04, .36, mat(0x15151C, { roughness: .3 }), 0, 0, 0, g, { r: .02 }); const s = mesh(PLANE_FLAT(.44, .3), mat(0x8FDFFF, { emissive: 0x5FC8FF, emissiveIntensity: .7 }), 0, .045, 0, g, { noCast: true }) } PROPG[k] = g }
  const g = PROPG[k].clone(); av.props[k] = g; av.bones[RH].add(g); if (k === 'mug') { g.position.set(.05, -.2, .16); g.rotation.set(1.1, 0, 0) } if (k === 'phone') { g.position.set(.1, -.1, .02); g.rotation.set(.3, 0, 0) } if (k === 'tablet') { g.position.set(.2, -.26, .12); g.rotation.set(1.2, 0, 0) }
}
// head angles from an avatar to a point in the world, or null when it is behind or too far
function lookAt(av, x, y, z, max) { const g = av.g.position, e = av.g.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14], dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d > max || d < .3) return null; let a = Math.atan2(dx, dz) - Math.atan2(e[8], e[10]); a = wrapA(a); if (Math.abs(a) > 1.9) return null; return [a, -Math.atan2(y - oy - 2.3, d)] }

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
function rankRows(k) { const r = rarest(); const me = ['You', st.deals, r.v, st.earned, st.play, r.best, st.tower.f]; const rows = [me].concat(BOTS.map(b => [b[0], b[2], b[3] * 10, b[4], b[5], null, b[6]])); const ix = { deals: 1, rare: 2, rich: 3, time: 4, floor: 6 }[k]; rows.sort((a, b) => b[ix] - a[ix]); return { rows, ix } }
function rankVal(r, ix) { if (ix === 2) { if (r[5]) return r[5].u.name + (r[5].m ? ' (' + MUT[r[5].m].n + ')' : ''); return r[2] ? TIERS[Math.floor(r[2] / 10)].n : 'None' } return ix === 6 ? (r[6] ? 'Floor ' + r[6] : 'None') : ix === 1 ? fmt(r[1]) : ix === 3 ? '$' + fmt(r[3]) : Math.floor(r[4] / 3600) + ' h ' + Math.floor(r[4] % 3600 / 60) + ' m' }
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
const floorsFor = ipo => ipo > 10 ? Math.min(24, ipo + 2) : [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 12][ipo]; // upper floors: at least one more with every IPO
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
// desk i in the order of deskOrder()
function slotOf(i) { const [f, j] = deskOrder()[i]; return { fl: f, x: DESK_X[j % 4], z: f ? UP_DZ[j >> 2] : DESK_Z[j >> 2] } }
function floorDesks(f) { const ids = [], n = deskN(), m = Math.min(st.desks.length, n); deskOrder().forEach(([g], i) => { if (g === f) ids.push(i) }); return { ids, tot: ids.length, own: ids.filter(i => i < n).length, used: ids.filter(i => i < m).length } }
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
  deskOrder().forEach(([f], i) => { if (i < cap && (f === 0 || f === curFloor)) idx.push(i) });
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
  const sg = $('#sign'); if (sg) sg.textContent = signText();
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

/* ================= LIFE: workers, passers-by, other players, emotes ================= */
const angDiff = (a, b) => { let d = b - a; d = wrapA(d); return d };
// one step towards a point: turns smoothly, walks, returns true on arrival
function stepTo(av, x, z, sp, dt) {
  const p = av.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), a = d > .02 ? angDiff(av.g.rotation.y, Math.atan2(dx, dz)) * (1 - Math.exp(-dt * 10)) : 0;
  av.g.rotation.y += a; av.turn = a / Math.max(dt, .001); const m = Math.min(d, sp * dt); if (d > 1e-4) { p.x += dx / d * m; p.z += dz / d * m } return d - m < .03;
}
function turnTo(av, ang, dt, k) { const a = angDiff(av.g.rotation.y, ang); av.g.rotation.y += a * (1 - Math.exp(-dt * (k || 8))) }
// ground height under a point (curbs, sidewalks, plaza, low steps)
function groundAt(x, z, y) { let g = 0; for (const c of COL) if (c.top > g && c.top <= y + .7 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) g = c.top; return g }

/* ---------- workers at their desks ---------- */
let wkSkip = 0;
function updWorkers(dt) {
  const [mx, mz] = toW(myPlot, 0, -20), dist2 = (P.x - mx) ** 2 + (P.z - mz) ** 2; let run = true;
  if (dist2 > 1600 && !cine) { wkSkip += dt; if (dist2 > 8100 || wkSkip < .1) run = false; else { dt = wkSkip; wkSkip = 0 } } else wkSkip = 0;
  deskVis.forEach((v, i) => {
    if (!v) return; const ds = deskSlots[i], here = ds.fl === curFloor; if (v.hold) v.av.g.scale.setScalar(.01); else if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt * 3); v.av.g.scale.setScalar(Math.max(.01, easeOutBack(v.pop))) }
    v.av.g.visible = v.sh.visible = v.plate.visible = here && !v.hold; const d = Math.hypot(P.x - ds.wx, P.z - ds.wz), near2 = here && d < 20;
    if (here && run) {
      const av = v.av; av.look = d < 7 && Math.abs(P.y - ds.wy) < 3 ? lookAt(av, P.x, P.y + 2.3, P.z, 7) : null; v.hi = (v.hi || 0) - dt;
      if (d < 4.2 && v.hi <= 0 && av.look && !cine) { v.hi = rnd(25, 60); if (Math.random() < .7) setJob(av, 'wave', 1.7) }
      animAvatar(av, dt, 'sit', 0, 0);
    }
    if (v.aura) { v.aura.visible = here && !v.hold; v.aura.rotation.z += dt * .8; v.aura.material.opacity = .5 + Math.sin(clock * 3 + i) * .25 }
    v.tag.visible = !v.hold && near2 && (d < 7.5 || curFloor > 0); if (v.mark) { v.mark.visible = !v.hold && near2; v.mark.position.y = ds.wy + 4.1 + Math.sin(clock * 4 + i) * .1 }
  });
}
// the whole team (or one sector) reacts: cheer, palm (bad news), stretch ...
function teamReact(job, sec, sector) { if (!ok3d) return; deskVis.forEach(v => { if (v && !v.hold && (!sector || parseK(v.k).u.sec === sector || parseK(v.k).u.sec === 'All')) setTimeout(() => setJob(v.av, job, sec + rnd(-.3, .5)), rnd(0, 350)) }) }

/* ---------- the new worker jumps out of the briefcase, says hello and runs to the desk ---------- */
const runners = [];
function jumpOut(r, av0) {
  const i = r.deskI, k = r.best.k, L = (x, z) => toW(myPlot, x, z), face0 = myPlot.rot ? Math.PI : 0;
  if (!k || r.best.sold || !ok3d || runners.length >= 4) { if (av0) dropAvatar(av0); releaseDesk(i); return }
  const slot = i >= 0 && deskSlots[i] && !deskSlots[i].fl ? deskSlots[i] : null, up = !slot && floorsFor(st.ipo) > 0 && deskKeys().indexOf(k) >= 0 && slotOf(deskKeys().indexOf(k)).fl > 0, u = r.best.u;
  const sx = (slot ? (slot.x < 0 ? -1 : 1) : pick([-1, 1])) * rnd(1.5, 2), lz = TABLE_Z - 2.2, path = [];
  if (slot) { const ax = Math.abs(slot.x) > 5 ? Math.sign(slot.x) * 5 : 0, sd = Math.sign(ax - slot.x) || 1; path.push([ax, lz], [ax, slot.z - 1], [slot.x + sd * 1.25, slot.z - 1]) } else if (up) path.push([6, lz], [8.6, ELEV.z]);
  const av = av0 || workerAvatar(k), [fx, fz] = L(0, TABLE_Z), [tx, tz] = L(sx, lz), sh = blobShadow(.8); av.g.position.set(fx, 1.7, fz); av.g.scale.setScalar(.3); av.g.rotation.y = face0; S.add(av.g); S.add(sh); const job = { av }; runners.push(job);
  let ph = 0, t = 0, wp = 0, total = 0; const hello = av0 ? .1 : u.t >= 4 ? 1.35 : u.t >= 2 ? .5 : .12, sp = 7.5 + Math.min(4, u.t * .4);
  const end = () => { S.remove(av.g); S.remove(sh); sh.geometry.dispose(); sh.material.dispose(); dropAvatar(av); const n = runners.indexOf(job); if (n >= 0) runners.splice(n, 1) };
  const seat = () => { const v = i >= 0 && deskVis[i]; if (v && v.hold) { if (v.k === k && ph === 4) { v.pop = 1; v.av.g.scale.setScalar(1); v.av.A.out.set(av.A.out); v.av.A.st = 'idle' } v.hold = false } end() };
  anim((tt, dt) => {
    t += dt; total += dt; if (cine || curFloor || total > 9) { ph = 0; seat(); return false }
    sh.position.set(av.g.position.x, .3, av.g.position.z);
    if (ph === 0) { // flight out of the briefcase with a spin
      const p = Math.min(1, t / .62); av.g.position.set(lerp(fx, tx, p), lerp(1.7, .26, p) + Math.sin(p * Math.PI) * 2, lerp(fz, tz, p)); av.g.scale.setScalar(lerp(.3, 1, easeOutBack(Math.min(1, p * 1.25)))); av.g.rotation.y = face0 + (1 - p) * (u.t >= 4 ? 9.4 : 3.1); animAvatar(av, dt, 'air', 0, p < .5 ? 5 : -9);
      if (p >= 1) { ph = 1; t = 0; av.squash = .22; dust(tx, .26, tz, 5); if (u.t >= 4) { av.mood = 'happy'; av.moodT = 2.2; playAct(av, u.t >= 6 ? 'raise' : 'cheer', { full: true, sp: 1.25 }) } else if (u.t >= 2) { av.mood = 'happy'; av.moodT = 1; playAct(av, 'wave', { sp: 1.6, from: .3 }) } }
    } else if (ph === 1) { animAvatar(av, dt, 'idle', 0, 0); if (t > hello + .25) { stopAct(av); if (path.length) { ph = 2; t = 0 } else { ph = 5; t = 0 } } }
    else if (ph === 2) { const [x, z] = L(...path[wp]), done = stepTo(av, x, z, sp, dt); animAvatar(av, dt, 'walk', sp, 0); if (done && ++wp >= path.length) { ph = slot ? 3 : 6; t = 0; if (slot) av.sx = [av.g.position.x, av.g.position.z] } }
    else if (ph === 3) { // hop onto the chair
      const [x, z] = L(slot.x, slot.z - 1), p = Math.min(1, t / .38); av.g.position.set(lerp(av.sx[0], x, p), .26 + Math.sin(p * Math.PI) * .35, lerp(av.sx[1], z, p)); turnTo(av, face0, dt, 14); animAvatar(av, dt, 'sit', 0, 0); if (p >= 1) { ph = 4; seat(); return false }
    } else if (ph === 5) { // no free desk: into the team list
      animAvatar(av, dt, 'idle', 0, 0); const p = Math.min(1, t / .3); av.g.scale.setScalar(Math.max(.01, 1 - p)); if (p >= 1) { sparks(new T.Vector3(av.g.position.x, 1.4, av.g.position.z), new T.Color(TIERS[u.t].c), 10); if (!cur && !cine) { const [px, py] = toScreen(new T.Vector3(av.g.position.x, 1.6, av.g.position.z)); if (px > 0 && py > 0 && px < app.clientWidth && py < app.clientHeight) hudFly('coinf', '+1', px, py, $('[data-open=workers]'), 0, .6) } seat(); return false }
    } else { animAvatar(av, dt, 'idle', 0, 0); const p = Math.min(1, t / .35); av.g.scale.setScalar(Math.max(.01, 1 - p)); if (p >= 1) { SFX.ding(); seat(); return false } }
  });
}

/* ---------- passers-by ---------- */
function updWalkers(dt) {
  walkers.forEach(w => {
    const av = w.av, gx = w.w ? w.w[0] : av.g.position.x, gz = w.w ? w.w[1] : av.g.position.z, d2 = (gx - P.x) ** 2 + (gz - P.z) ** 2, far = d2 > (w.w ? 3600 : 6400); av.g.visible = !far; if (w.sh) w.sh.visible = !far; if (far) return;
    let q = dt; if (d2 > 1200) { w.sk = (w.sk || 0) + dt; if (w.sk < .07) return; q = w.sk; w.sk = 0 } // far away: fewer animation steps
    if (w.sit) { animAvatar(av, q, 'sit', 0, 0); return }
    const near2 = d2 < 40; w.hi = (w.hi || 0) - q; av.look = near2 ? lookAt(av, P.x, P.y + 2.3, P.z, 7) : null;
    if (near2 && w.hi <= 0 && av.look && Math.abs(av.look[0]) < 1.2 && !w.skate) { w.hi = rnd(20, 45); if (w.hail || Math.random() < .55) { playAct(av, 'wave'); av.mood = 'happy'; av.moodT = 1.6; if (w.wait > 0) w.wait = Math.max(w.wait, 2) } }
    if (w.still) { if (w.hail && w.hi < 12 && w.hi > 11.9) playAct(av, 'use'); animAvatar(av, q, 'idle', 0, 0); return }
    if (w.skate) { const k = w.skate, a0 = k.a; k.a += k.v * q; const x = k.cx + Math.cos(k.a) * k.r, z = k.cz + Math.sin(k.a) * k.r; av.g.position.set(x, .26, z); av.g.rotation.y = Math.atan2(-Math.sin(k.a) * k.v, Math.cos(k.a) * k.v); av.turn = -k.v * 6; animAvatar(av, q, 'walk', 1.7, 0); turnBones(av, k); return }
    const y0 = w.prom ? .2 : .22;
    if (w.wait > 0) { w.wait -= q; av.turn = 0; animAvatar(av, q, 'idle', 0, 0); if (w.wait <= 0) { if (w.prom) { w.tx = rnd(-3.5, 3.5); w.tz = w.sg * pick([38, 44, 52, 58, 76, 84]) } else { const wp = pick(WALK_PTS); w.tx = wp[0] + rnd(-2, 2); w.tz = wp[1] + rnd(-2, 2) } } }
    else { const sp = w.sp || (w.sp = rnd(1.7, 2.6)); if (stepTo(av, w.tx, w.tz, sp, q)) { w.wait = rnd(1.5, 6); if (Math.random() < .3) playAct(av, pick(['use', 'yes', 'thumbs', 'no'])) } animAvatar(av, q, 'walk', sp, 0) }
    // the promenade crosses the cross street at |z| 61..73: walk on the road level there
    av.g.position.y = w.prom && Math.abs(av.g.position.z) > 61 && Math.abs(av.g.position.z) < 73 ? 0 : y0; if (w.sh) w.sh.position.set(av.g.position.x, av.g.position.y + .03, av.g.position.z);
  });
}
// skaters glide: long slow strides with the arms behind the back
function turnBones(av, k) { const s = Math.sin(clock * 2.2 + k.r); av.bones[LT].rotation.set(.16, 0, s * .12); av.body.position.y = 0 }

/* ---------- other players: run between their office and the plaza, jump, dance and chat ---------- */
const PLY = [];
const CHAT = ['W pull!!', 'gg', 'who has Golden Bull?', 'my hamster is a legend', 'one more deal…', 'IPO soon!', 'lucky clover!!', 'need 3 more Interns', 'nice office!', 'brb subway', 'how do u get Diamond?', 'LETS GOOO', 'market is up!', 'the bell!!', 'trade?', 'Whale at 2% luck lol', 'follow me'];
const PFIT = [{ fit: 'hoodie', shirt: '#FF4F8B', hair: 'spiky', hairc: HAIRC[8], pants: '#22283A' }, { fit: 'tee', shirt: '#7EE33E', look: 'cap', capc: 0x22283A, hair: 'short', pants: '#4A5C7A', pack: '#FF4F8B' }, { fit: 'suit', shirt: '#A24CFF', tie: '#FFD24A', hair: 'long', girl: 1, hairc: HAIRC[4], pants: '#2B3446' }, { fit: 'hoodie', shirt: '#FFB000', look: 'fox', pants: '#3A2A22' }, { fit: 'suit', shirt: '#1E2433', tie: '#E8432F', look: 'crown', hair: 'side', hairc: HAIRC[5], pants: '#1E2433' }];
function chatTex(t) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 40px Fredoka, Arial, sans-serif'; const w = Math.ceil(g.measureText(t).width) + 56; c.width = w; c.height = 96; g.font = '700 40px Fredoka, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,.96)'; rr(g, 2, 2, w - 4, 70, 26); g.fill(); g.beginPath(); g.moveTo(w / 2 - 14, 70); g.lineTo(w / 2 + 14, 70); g.lineTo(w / 2, 92); g.fill(); g.fillStyle = '#12304A'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, 39); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return [x, w / 96] }
// a speech bubble over any character
function say(av, text, sec) {
  if (av.bub) { av.bub.t = 99 } const [tx, r] = chatTex(text), s = sprite(tx, .62 * r, .62, { depthTest: true }); s.renderOrder = 6; s.position.y = 4.05; s.material.toneMapped = false; av.g.add(s); const b = av.bub = { t: 0 };
  anim((tt, dt) => { b.t += dt; const k = b.t < .18 ? easeOutBack(b.t / .18) : b.t > sec ? Math.max(0, 1 - (b.t - sec) / .15) : 1; s.scale.set(.62 * r * k, .62 * k, 1); if (b.t > sec + .15) { av.g.remove(s); tx.dispose(); s.material.dispose(); if (av.bub === b) av.bub = null; return false } });
}
function buildPlayers() {
  PLOTS.filter(p => p.bot).slice(0, gfxLevel === 'low' ? 3 : 5).forEach((p, i) => {
    const av = makeAvatar(Object.assign({ skin: SKINS[i * 2 % 6], look: 'human', shoes: '#FFFFFF', sole: PFIT[i].shirt }, PFIT[i])), sg = p.rot ? 1 : -1; S.add(av.g); const sh = blobShadow(.9); S.add(sh); const tag = tagSprite(p.owner, ['#0EA5E0', '#45A82E', '#E08A00'][district(p.ipo)] || '#0EA5E0', Math.max(1.8, p.owner.length * .17)); tag.position.y = 3.4; av.g.add(tag);
    const b = { av, sh, p, sg, i, x: p.cx + rnd(-3, 3), z: sg * 95, y: .3, vy: 0, path: [], at: 'home', wait: rnd(0, 4), sp: rnd(8, 10), jt: rnd(2, 6), chat: rnd(4, 18), gr: true }; if (i % 2) { b.at = 'plaza'; const q = pick(WALK_PTS); b.x = q[0]; b.z = q[1] } av.g.position.set(b.x, .3, b.z); PLY.push(b);
  });
}
/* crowns for the three richest bosses: gold, silver, bronze */
const CROWN = []; let myPlace = 0;
function crownMesh(i) {
  if (!CROWN[i]) { const l = [new T.CylinderGeometry(.36, .32, .16, 20, 1, false).toNonIndexed()]; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, c = new T.ConeGeometry(.12, .3, 8).toNonIndexed(), b = new T.SphereGeometry(.055, 8, 6).toNonIndexed(); c.translate(Math.sin(a) * .27, .2, Math.cos(a) * .27); b.translate(Math.sin(a) * .27, .37, Math.cos(a) * .27); l.push(c, b) } CROWN[i] = [mergeGeometries(l, false), mat([0xFFC928, 0xDCE6F0, 0xD98A4A][i], { metalness: .8, roughness: .25, emissive: [0x6A4400, 0x3A4654, 0x4A2408][i], emissiveIntensity: .5 })] }
  const m = new T.Mesh(CROWN[i][0], CROWN[i][1]); m.position.y = 4.05; return m;
}
function updCrowns() {
  const top = rankRows('rich').rows.slice(0, 3).map(r => r[0]), put = (av, n) => { if (!av) return; const i = top.indexOf(n); if (av.crownI === i) return; if (av.crown) av.g.remove(av.crown); av.crownI = i; av.crown = i >= 0 ? crownMesh(i) : null; if (av.crown) av.g.add(av.crown) };
  PLY.forEach(b => put(b.av, b.p.owner)); put(pAv, 'You'); const me = top.indexOf('You') + 1;
  if (me && (!myPlace || me < myPlace) && st.crown !== me) { toast('You are the number ' + me + ' boss on the server!', 'gold'); SFX.fan(); sparks(new T.Vector3(P.x, P.y + 3.6, P.z), new T.Color(['#FFC928', '#DCE6F0', '#D98A4A'][me - 1]), 40) } myPlace = st.crown = me;
}
function nextTrip(b) {
  const s = b.sg, cx = b.p.cx, q = () => rnd(-1.6, 1.6);
  if (b.at === 'home') { b.path = [[cx + q(), s * 95.5], [cx + q(), s * 84.4], [q(), s * 84.4], [q(), s * 60], [q(), s * 38], [q(), s * 25]]; const w = pick(WALK_PTS); b.path.push([w[0] + q(), w[1] + q()]); b.at = 'plaza' }
  else if (Math.random() < .6) { const w = pick(WALK_PTS); b.path = [[w[0] + q(), w[1] + q()]] }
  else { b.path = [[q(), s * 22], [q(), s * 38], [q(), s * 60], [q(), s * 84.4], [cx + q(), s * 84.4], [cx + q(), s * 95.5]]; b.at = 'home' }
}
function updPlayers(dt) {
  PLY.forEach(b => {
    const av = b.av, d2 = (b.x - P.x) ** 2 + (b.z - P.z) ** 2, cd = (b.x - cam.position.x) ** 2 + (b.y + 2 - cam.position.y) ** 2 + (b.z - cam.position.z) ** 2, vis = d2 < 8100 && cd > (cine ? 90 : 5); av.g.visible = b.sh.visible = vis; let moving = false; b.jt -= dt; b.chat -= dt; b.stuck = (b.stuck || 0);
    if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { stopAct(av); nextTrip(b) } }
    else if (b.path.length) {
      const [x, z] = b.path[0], px = b.x, pz = b.z; moving = true; av.g.position.x = b.x; av.g.position.z = b.z; if (stepTo(av, x, z, b.sp, dt)) b.path.shift(); let nx = av.g.position.x, nz = av.g.position.z;
      for (const c of COL) { if (c.top < b.y + .7 || c.y0 > b.y + 2.4) continue; const qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), ex = nx - qx, ez = nz - qz, e2 = ex * ex + ez * ez; if (e2 < .3 && e2 > 1e-6) { const e = Math.sqrt(e2), pu = (.548 - e) / e; nx += ex * pu; nz += ez * pu } }
      b.x = nx; b.z = nz; const mv = Math.hypot(b.x - px, b.z - pz); b.stuck = mv < b.sp * dt * .25 ? b.stuck + dt : 0; if (b.stuck > .5 && b.gr) { b.vy = 20; b.gr = false } if (b.stuck > 2.5) { b.path.length = 0; b.stuck = 0 }
      if (b.jt < 0 && b.gr) { b.jt = rnd(2.5, 9); b.vy = 22; b.gr = false } if (!b.path.length) { b.wait = rnd(3, 9); if (Math.random() < .6) { const e = pick(['dance', 'wave', 'cheer', 'dance', 'robot', 'thumbs']); playAct(av, e, e === 'dance' || e === 'robot' ? { full: true, loop: b.wait - .4 } : { full: e === 'cheer' }); av.mood = 'happy'; av.moodT = b.wait } }
    }
    const g = groundAt(b.x, b.z, b.y); if (!b.gr || b.y > g + .06) { b.vy -= 70 * dt; b.y += b.vy * dt; b.gr = false; if (b.y <= g) { if (b.vy < -14) av.squash = .12; b.y = g; b.vy = 0; b.gr = true } } else b.y = g;
    av.g.position.set(b.x, b.y, b.z); b.sh.position.set(b.x, g + .03, b.z); if (!vis) return;
    if (b.chat < 0) { b.chat = rnd(14, 40); if (d2 < 900) say(av, pick(CHAT), 3.4) }
    if (!moving) { av.look = d2 < 80 ? lookAt(av, P.x, P.y + 2.3, P.z, 9) : null; av.turn = 0 } else av.look = null;
    animAvatar(av, dt, !b.gr ? 'air' : moving ? 'walk' : 'idle', moving ? b.sp : 0, b.vy);
  });
}
function playersReact(text) { PLY.forEach(b => { if ((b.x - P.x) ** 2 + (b.z - P.z) ** 2 < 900) { setTimeout(() => say(b.av, text || pick(['WOW', 'gg!!', 'no way', 'W']), 2.6), rnd(200, 900)); if (b.wait > 0) playAct(b.av, 'cheer', { full: true }) } }) }

/* ---------- your emotes ---------- */
const EMOTES = [['wave', 'Wave', {}], ['dance', 'Dance', { full: true, loop: 120 }], ['robot', 'Robot', { full: true, loop: 60 }], ['cheer', 'Cheer', { full: true }], ['thumbs', 'Thumbs', {}], ['sit', 'Sit', { full: true, loop: 900 }], ['magic', 'Power', { full: true }], ['rain', 'Money!', { full: true }]];
function doEmote(id) {
  if (!pAv || cine || !P.ground) return; const e = EMOTES.find(x => x[0] === id); if (!e) return; const clip = { sit: 'sitFloor', rain: 'throw', magic: 'raise' }[id] || id; if (isActing(pAv) && pAv.A.act.emote && pAv.A.act.id === id && e[2].loop) { stopAct(pAv); return } if (id === 'rain' && isActing(pAv) && pAv.A.act.id === id) return; playAct(pAv, clip, Object.assign({ fade: .2 }, e[2])); pAv.A.act.emote = true; pAv.A.act.id = id; pAv.mood = 'happy'; pAv.moodT = id === 'dance' ? 8 : 2; SFX.click();
  if (id === 'magic') setTimeout(() => sparks(new T.Vector3(P.x, P.y + 2.2, P.z), new T.Color('#A24CFF'), 30), 900);
  if (id === 'rain') setTimeout(() => { const at = new T.Vector3(P.x + Math.sin(P.face) * .8, P.y + 3, P.z + Math.cos(P.face) * .8); burst(at, 3); SFX.coin() }, 520);
  st.stats.emotes = (st.stats.emotes || 0) + 1; if (['wave', 'dance', 'robot', 'cheer'].includes(id)) PLY.forEach(b => { if (b.wait > 0 && (b.x - P.x) ** 2 + (b.z - P.z) ** 2 < 100) { b.wait = Math.max(b.wait, 5); setTimeout(() => playAct(b.av, id, id === 'dance' || id === 'robot' ? { full: true, loop: 4.5 } : { full: id === 'cheer' }), rnd(300, 900)) } });
}

/* ---------- Hugo: looks at you, talks with his hands, dances when you can go public ---------- */
let hgT = 0, hgHi = 0;
function updHugo(dt) {
  if (!hugoAv) return; const av = hugoAv, x = av.g.position.x, z = av.g.position.z, d = Math.hypot(P.x - x, P.z - z); if (d > 70 && !cine) return;
  const talk = !$('#hugo').hidden, ready = st.tut >= TDONE && st.cash >= ipoReq(); hgT -= dt; hgHi -= dt; av.look = d < 12 ? lookAt(av, P.x, P.y + 2.3, P.z, 12) : null; av.turn = 0;
  if (d < 9) { const a = Math.atan2(P.x - x, P.z - z); if (Math.abs(angDiff(av.g.rotation.y, a)) > .5 || av.trn) { av.trn = Math.abs(angDiff(av.g.rotation.y, a)) > .08; turnTo(av, a, dt, 5) } }
  if (talk) { av.mood = 'talk'; av.moodT = .4; if (hgT <= 0 && !isActing(av)) { hgT = rnd(1.6, 2.8); playAct(av, pick(['use', 'interact', 'yes', 'use'])) } }
  else if (ready && hgT <= 0) { hgT = 9; playAct(av, 'dance', { full: true, loop: 5 }); av.mood = 'happy'; av.moodT = 5 }
  else if (d < 7 && hgHi <= 0) { hgHi = 45; playAct(av, 'wave'); av.mood = 'happy'; av.moodT = 1.8 }
  animAvatar(av, dt, 'idle', 0, 0); if (hugoBang && hugoBang.visible) hugoBang.position.y = 3.9 + Math.sin(clock * 4) * .1;
}

function emoMenu(on) { const m = $('#emo'); m.hidden = on === undefined ? !m.hidden : !on; $('#emb').setAttribute('aria-expanded', !m.hidden) }
$('#emo').innerHTML = EMOTES.map((e, i) => `<button data-emo="${e[0]}"><kbd>${i + 1}</kbd>${e[1]}</button>`).join('');
$('#emo').addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if (b) { doEmote(b.dataset.emo); emoMenu(false) } });
$('#emb').addEventListener('click', () => { SFX.click(); emoMenu() });

/* ================= PLAYER, INPUT, CAMERA ================= */
const P = { x: 0, y: .3, z: 0, vx: 0, vz: 0, vy: 0, ground: true, face: 0, coyote: 0, buf: 0, wasAir: false, stepT: 0 };
let pBag = null, player = null, pAv = null, pTag = null, pShadow = null;
let yaw = Math.PI, pitch = .38, dist = 10.5, camD = 10.5, camUp = 0, lookY = 0;
const camPos = new T.Vector3(), keys = {}; let joy = { x: 0, y: 0 }, near = null;
function buildPlayer() {
  pAv = makeAvatar({ shirt: '#0EA5E0', pants: '#3A62A8', look: 'cap', fit: 'hoodie', hair: 'short', hairc: HAIRC[1], skin: '#E0AC69', capc: 0xFF4F8B, shoes: '#FFFFFF', sole: '#C3CDD8' }); player = pAv.g; S.add(player);
  const pb = new T.Group(); part(.16, .42, .6, mat(0x7A4A2A, { roughness: .4 }), 0, -.5, 0, pb, { r: .05 }); [-.1, .1].forEach(z => part(.05, .12, .04, mat(0x4A2C18), 0, -.12, z, pb, { r: .01 })); part(.06, .05, .26, mat(0x4A2C18), 0, -.02, 0, pb, { r: .02 }); [-.18, .18].forEach(z => part(.17, .07, .07, mat(0xE8C04A), 0, -.16, z, pb, { r: .01 })); pAv.la.add(pb); pb.position.set(0, -.2, .02); pBag = pb;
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
const bagQ = new T.Quaternion(), bagT = new T.Quaternion(), bagY = new T.Vector3(0, 1, 0);
function jump() { if (!cine) P.buf = .12 }
function inputVec() {
  if (cine) return [0, 0];
  let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x, iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + joy.y;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l } return [ix, iy]
}
function movePlayer(dt) {
  if (cine && cine.hold) return; // a cutscene moves the player itself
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
  const f0 = P.face; if (spd > .5 && has) { const tf = Math.atan2(P.vx, P.vz); let d = tf - P.face; d = wrapA(d); P.face += d * Math.min(1, dt * 14) }
  player.position.set(P.x, P.y, P.z); player.rotation.y = P.face; pShadow.position.set(P.x, gnd + .03, P.z); pShadow.material.opacity = clamp(1 - (P.y - gnd) / 6, .2, 1);
  { let tr = P.face - f0; tr = wrapA(tr); pAv.turn = tr / Math.max(dt, .001) } pAv.look = near && spd < 1 ? lookAt(pAv, near.x, P.y + 1.8, near.z, 6) : null;
  if (pAv.A.act && pAv.A.act.emote && (spd > 1 || !P.ground)) stopAct(pAv);
  animAvatar(pAv, dt, !P.ground ? 'air' : spd > .5 ? 'walk' : 'idle', spd, P.vy);
  if (pBag) { pBag.parent.getWorldQuaternion(bagQ).invert(); bagT.setFromAxisAngle(bagY, P.face); bagQ.multiply(bagT); pBag.quaternion.slerp(bagQ, 1 - Math.exp(-dt * 16)) } // the briefcase always hangs down
  if (P.ground && spd > 6) { P.stepT -= dt * spd; if (P.stepT < 0) { P.stepT = 5.5; dust(P.x - P.vx * .03, gnd, P.z - P.vz * .03, 1) } }
  near = null; let nd = 1e9; INTER.forEach(it => { if (!it.allFl && curFloor) return; const d = Math.hypot(P.x - it.x, P.z - it.z); if (d < it.r && d < nd) { nd = d; near = it } });
  const pr = $('#prompt'); if (near) { pr.hidden = false; $('#pt').textContent = near.label } else pr.hidden = true;
}
// share of the camera arm (0 to 1) that is free of walls for a view direction
function camFree(yw, pt) {
  const hx = P.x, hy = P.y + 2.4, hz = P.z, cp = Math.cos(pt), dx = Math.sin(yw) * cp * dist, dy = Math.sin(pt) * dist, dz = Math.cos(yw) * cp * dist; let tmin = 1;
  for (const c of COL) {
    if (!c.cam || (curFloor && c.mine)) continue; let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, mn, mx] of [[hx, dx, c.x0, c.x1], [hy, dy, c.y0, c.top], [hz, dz, c.z0, c.z1]]) { if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { hit = false; break } } else { let a = (mn - o) / d, b = (mx - o) / d; if (a > b) { const q = a; a = b; b = q } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { hit = false; break } } }
    if (hit && t0 > 0 && t0 < tmin) tmin = t0;
  } return tmin;
}
// turns the camera to the most open side, starting with the view from behind the player
function freeYaw() { let best = P.face + Math.PI, bv = 0; for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const v = camFree(P.face + Math.PI + a, pitch) - Math.abs(a) * .08; if (v > bv) { bv = v; best = P.face + Math.PI + a } } return best }
function updCam(dt) {
  const sy = Math.max(0, P.y - 1); sun.target.position.set(P.x, sy, P.z); sun.position.set(P.x + sunOff.x, sy + sunOff.y, P.z + sunOff.z); fill.target.position.set(P.x, sy, P.z); fill.position.set(P.x - sunOff.x, sy + 30, P.z - sunOff.z);
  if (auraM) { auraM.rotation.y += dt * 1.2; auraM.children[0].material.opacity = .55 + Math.sin(clock * 3) * .2 }
  if (player) player.visible = !!cine || camD > 1.9; // no view from inside the head
  if (cine) { if (cine.hold) return; if (cine.cut) { cam.position.copy(cine.cp); cine.cut = false } else cam.position.addScaledVector(cine.lp.clone().sub(cam.position).normalize(), cine.drift * dt); cam.lookAt(cine.lp); WSH.apply(cam, dt, 1.4); return }
  const hx = P.x, hy = P.y + 2.4, hz = P.z;
  const open = curFloor ? 1 : camFree(yaw, pitch); let up = open < .62 ? Math.min(.6, (.62 - open) * 1.3) : 0; if (up && camFree(yaw, Math.min(1.25, pitch + up)) <= open) up = 0; camUp = lerp(camUp, up, 1 - Math.exp(-dt * 4)); // a wall close behind: look down from higher up instead of into the back of the head
  const pt = curFloor ? Math.max(pitch, .62) : Math.min(1.25, pitch + camUp), cp = Math.cos(pt); let cx, cy, cz;
  const tmin = camFree(yaw, pt);
  const want = tmin < 1 ? Math.max(.02, tmin - .05) : 1, target = dist * want;
  camD = target < camD ? target : lerp(camD, target, 1 - Math.exp(-dt * 6));
  cx = hx + Math.sin(yaw) * cp * camD; cy = Math.max(.6, hy + Math.sin(pt) * camD); cz = hz + Math.cos(yaw) * cp * camD;
  camPos.set(cx, cy, cz); cam.position.copy(camPos);
  cam.lookAt(hx, hy + lookY, hz); WSH.apply(cam, dt, 1);
}
const sunOff = new T.Vector3(30, 46, 34);

/* ---------- input wiring ---------- */
const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'SELECT' || a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && cur) { closePanel(); return } if (cur || isTyping()) return; const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)) { keys[k] = true; e.preventDefault() }
  if (k === ' ') jump(); if (k === 'e' && near && !e.repeat && !cine) near.act(); if (k === 'f' && !e.repeat) $('#go').click(); if (k === 'g' && !e.repeat && !cine) emoMenu(); if (!$('#emo').hidden && k >= '1' && k <= '8') { doEmote(EMOTES[k - 1][0]); emoMenu(false) }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false });
addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false) });
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); jump() });
addEventListener('touchstart', () => { if (!TOUCH) { TOUCH = true; app.classList.add('touch'); fit() } }, { once: true, passive: true });
const jw = $('#joy'), kn = $('#knob'); let jid = null;
function jmove(e) { const r = jw.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const mx = r.width * .36, l = Math.hypot(dx, dy); if (l > mx) { dx *= mx / l; dy *= mx / l } joy = { x: dx / mx, y: -dy / mx }; const s = 140 / r.width; kn.style.transform = `translate(${dx * s}px,${dy * s}px)` }
jw.addEventListener('pointerdown', e => { jid = e.pointerId; jw.setPointerCapture(jid); jmove(e) });
jw.addEventListener('pointermove', e => { if (e.pointerId === jid) jmove(e) });
const jend = e => { if (e.pointerId !== jid) return; jid = null; joy = { x: 0, y: 0 }; kn.style.transform = '' }; jw.addEventListener('pointerup', jend); jw.addEventListener('pointercancel', jend);
// The page itself must never zoom: one thumb on a button and one finger on the camera look like a pinch to the phone.
// iOS ignores the zoom rules of the page in some cases, so gestures are stopped here too, and a zoomed page is put back
['gesturestart', 'gesturechange', 'gestureend', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || (e.scale && e.scale !== 1))) e.preventDefault() }, { passive: false });
let zfT = 0; function zoomFix() {
  const v = window.visualViewport, m = document.querySelector('meta[name=viewport]'); if (!v || !m || v.scale < 1.02 || performance.now() - zfT < 500) return; zfT = performance.now();
  const c = m.content; m.content = c.replace('maximum-scale=1,', 'maximum-scale=1.001, minimum-scale=1,'); setTimeout(() => { m.content = c; scrollTo(0, 0); fit() }, 60)
}
if (window.visualViewport) { visualViewport.addEventListener('resize', zoomFix); setInterval(zoomFix, 1500) }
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
const acOn = A => A && A.state === 'running'; // a stopped audio system (music app, call) would only collect sounds that never end
let acT = 0, AC = null, sfxG = null, musG = null, noiseB = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return null } sfxG = AC.createGain(); sfxG.connect(AC.destination); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; musG = AC.createGain(); musG.connect(lp).connect(AC.destination); const n = AC.sampleRate; noiseB = AC.createBuffer(1, n, n); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; setVol() }
  if (AC.state !== 'running') { const n = performance.now(); if (n - acT > 700) { acT = n; try { AC.resume().catch(() => 0) } catch (e) { } } } return AC
}
function setVol() { if (!AC) return; sfxG.gain.value = st.set.sfx; musG.gain.value = st.set.mus * .55 }
function tone(f, d, type, v, delay, to) {
  try {
    if (st.set.sfx <= 0) return; const A = ac(); if (!acOn(A)) return;
    const t0 = A.currentTime + (delay || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .15, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(sfxG); o.start(t0); o.stop(t0 + d + .05)
  } catch (e) { }
}
function noise(d, f, v, type, delay) { try { if (st.set.sfx <= 0) return; const A = ac(); if (!acOn(A)) return; const t = A.currentTime + (delay || 0), s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; fl.type = type || 'bandpass'; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(sfxG); s.start(t, Math.random() * .5); s.stop(t + d + .05) } catch (e) { } }
const SFX = {
  click: () => tone(700, .06, 'sine', .07), deal: () => { tone(320, .05, 'square', .04); tone(480, .06, 'square', .04, .07) }, drop: () => tone(160, .12, 'triangle', .1, 0, 90),
  pling: t => { const f = 420 * Math.pow(2, (t - 1) / 4); tone(f, .25 + t * .05, 'sine', .13); if (t >= 4) tone(f * 1.5, .3 + t * .05, 'sine', .07, .08); if (t >= 8) tone(f * 2, .6 + t * .05, 'sine', .06, .2) },
  fan: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .35, 'triangle', .1, i * .09)), coin: () => { tone(988, .08, 'square', .04); tone(1318, .18, 'square', .04, .08) },
  lvl: () => [660, 880, 1175].forEach((f, i) => tone(f, .16, 'triangle', .08, i * .06)),
  ding: () => { tone(1318, .5, 'sine', .1); tone(1046, .7, 'sine', .09, .16) }, bell: () => [523, 1046, 1568, 2093].forEach((f, i) => tone(f, 2.2 - i * .3, 'sine', .13 / (i + 1))),
  clover: j => { j = j || 0; tone(1200 + j * 200, .15, 'sine', .09); tone(1600 + j * 300, .3 + j * .15, 'sine', .09, .12); if (j) tone(2400 + j * 300, .4 + j * .2, 'sine', .06, .26) },
  jump: () => tone(300, .12, 'sine', .05, 0, 620), land: () => tone(140, .08, 'triangle', .06), no: () => tone(180, .15, 'square', .04), news: () => { tone(880, .12, 'triangle', .07); tone(660, .18, 'triangle', .07, .12); tone(990, .25, 'triangle', .07, .26) }, whoosh: () => tone(900, .3, 'sine', .05, 0, 200),
  step: k => { const f = 330 * Math.pow(2, k / 5); tone(f, .16, 'triangle', .11); tone(f * 2, .1, 'square', .025); noise(.05, 1800, .1) }, rattle: () => { for (let i = 0; i < 5; i++) noise(.04, 900 + i * 120, .16, 'bandpass', i * .07) }, riser: () => { noise(.62, 1400, .12); tone(180, .62, 'sawtooth', .035, 0, 720) },
  dark: () => { tone(420, .55, 'sawtooth', .07, 0, 32); tone(120, .5, 'sine', .2, 0, 30); noise(.3, 500, .16, 'lowpass') }, heart: i => { tone(62 + i * 5, .2, 'sine', .42, 0, 34); tone(54 + i * 5, .26, 'sine', .34, .15, 30); noise(.09, 260, .2, 'lowpass'); tone(660 + i * 130, .5, 'triangle', .03 + i * .008) },
  tick: i => { noise(.03, 3400, .3, 'highpass'); tone(i % 2 ? 1500 : 1900, .04, 'square', .05); tone(120, .07, 'sine', .16, 0, 60) }, toll: () => [98, 196, 294, 392, 523].forEach((f, i) => tone(f, 2.6 - i * .3, 'sine', .22 / (i * .6 + 1))),
  clunk: i => { noise(.12, 500, .4, 'lowpass'); tone(92 + i * 8, .28, 'square', .06, 0, 40); tone(60, .25, 'sine', .35, 0, 32); noise(.5, 5200, .03, 'highpass', .05) }, lock: i => { noise(.06, 2600, .35); tone(180 + i * 50, .12, 'square', .07, 0, 70); tone(880 + i * 220, .35, 'triangle', .05, .02) },
  choir: i => [[262, 330, 392], [294, 370, 440], [349, 440, 523, 698]][i].forEach((f, j) => { tone(f, 1.5, 'triangle', .07, j * .02); tone(f * 2, 1.2, 'sine', .035, .05 + j * .02) }), gong: i => { tone(58 - i * 3, 1.2, 'sine', .38, 0, 34); tone(233 - i * 12, .9, 'triangle', .05, 0, 120); noise(.7, 700 + i * 200, .09) },
  emerge: d => { tone(55, d, 'sine', .001, 0, 58); [[65.4, 0], [98, .18], [130.8, .36], [196, .54], [261.6, .7]].forEach(([f, q], i) => { const l = d * (1 - q); tone(f, l, 'sawtooth', .016 + i * .004, d * q, f * 1.01); tone(f * 2, l, 'sine', .05, d * q) }); [0, .28, .52, .72, .87].forEach((q, i) => { tone(60 + i * 4, .24, 'sine', .3 + i * .04, d * q, 32); noise(.09, 260, .12, 'lowpass', d * q) }); noise(d * .5, 1800, .05, 'bandpass', d * .5) },
  quake: () => { for (let i = 0; i < 9; i++) noise(.12, 240 + i * 40, .16 + i * .02, 'lowpass', i * .085); tone(70, .8, 'sawtooth', .07, 0, 300); tone(240, .8, 'triangle', .05, 0, 1500); noise(.8, 2200, .1) }, boom: () => { tone(110, .9, 'sine', .5, 0, 26); noise(.7, 420, .42, 'lowpass'); noise(.35, 3000, .14, 'highpass') },
  burst: t => { noise(.45, t >= 5 ? 700 : 1600, .3, 'lowpass'); tone(90, .35, 'sine', .22, 0, 40); [1, 1.25, 1.5, 2].slice(0, t >= 5 ? 4 : t >= 3 ? 3 : 2).forEach((m, i) => tone(523 * m, .5 + t * .06, 'triangle', .08, i * .03)) },
  merge: s => { const f = 660 * Math.pow(1.19, s); tone(f, .09, 'triangle', .09); tone(f * 1.5, .22, 'triangle', .09, .07) },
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
  if (!acOn(AC) || st.set.mus <= 0 || document.hidden) return;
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
function dust(x, y, z, n) { // light dust, one soft puff per step
  const one = n === 1, k = one ? 2 : n + 2, c = 0xE9DDC8; for (let i = 0; i < k; i++) { const a = Math.random() * 6.28, v = one ? .7 : rnd(1.6, 3); wfx().add({ k: FK.smoke, p: fxU.set(x + rnd(-.12, .12), y + .12, z + rnd(-.12, .12)), v: fxV.set(Math.cos(a) * v, rnd(.3, .8), Math.sin(a) * v), c, s0: one ? .07 : .12, s1: one ? .2 : rnd(.28, .42), l: one ? .4 : .6, dr: 5, r: rnd(0, 6), a: .55, add: 0, fo: .2 }) }
}
let coinT = 0;
// a worker at a desk found a clover: they jump up, it glows, and it flies to the counter
const clvSvg = c => `<svg viewBox="0 0 24 24" fill="${c}"><circle cx="8" cy="8" r="4.4"/><circle cx="16" cy="8" r="4.4"/><circle cx="8" cy="16" r="4.4"/><circle cx="16" cy="16" r="4.4"/></svg>`;
function cloverFx(i, j) {
  const s = deskSlots[i], v = deskVis[i], c = CLV[j]; if (!ok3d || !s || s.fl !== curFloor || view.scene) return; const at = new T.Vector3(s.wx, s.wy + 2.6, s.wz); wfx().ring(at, c[2], 1.1 + j * .6); wfx().rise(at, c[2], 14 + j * 14, .9); wfx().sparks(at, c[2], 10 + j * 14, .6 + j * .25); if (v && !v.hold) { v.av.mood = 'happy'; v.av.moodT = 3; playAct(v.av, 'raise', { sp: 1.1 }) }
  if (cur || cine || PU.on) return; const q = at.clone().project(cam); if (q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) return; const t = $('#clovers .cl[data-cl="' + c[0] + '"]') || $('#clovers'); hudFly('item', clvSvg(c[2]), (q.x * .5 + .5) * app.clientWidth, (.5 - q.y * .5) * app.clientHeight, t, .5, .5)
}
function coinPop(x, z) { const s = sprite(TX.coin, .55, .55); s.position.set(x, 3.0, z); S.add(s); anim(tt => { s.position.y = 3 + tt * .9; s.material.opacity = Math.max(0, 1 - tt / 1.2); if (tt > 1.2) { S.remove(s); s.material.dispose(); return false } }) }
function burst(at, L, col) { // a deal at the table: notes and sparks, stronger for rarer workers
  const n = [5, 9, 14, 22, 30][L], c = col || 0xFFD24A, P = .55 + L * .16; if (L > 0) wfx().ring(at, c, 1 + L * .55); if (L > 1) wfx().hit(at, c, .45 + L * .2, { smoke: 0 }); else wfx().sparks(at, c, 5 + L * 5, .5 + L * .15);
  wfx().cubes(at, 0x6FCB5A, n, P, { h: .5, l: 1.5, g: 5, dr: 1.4 })
}
function sparks(at, col, n) { n = n || 18; wfx().ring(at, col, .6 + n * .03); wfx().sparks(at, col, Math.round(n * .7), .45 + n * .012); wfx().cubes(at, col, Math.round(n * .3), .6) }
function fireworks(sec) {
  let t = 0, nx = 0; const cols = [0xFF4F8B, 0xFFD24A, 0x22D3FF, 0x7EE33E, 0xA24CFF, 0xFFFFFF];
  anim((tt, dt) => { t += dt; if (t > nx) { nx = t + rnd(.3, .55); const at = new T.Vector3(rnd(-20, 20), rnd(24, 40), rnd(-12, 12)), c = pick(cols), c2 = pick(cols); SFX.pop(); wfx().add({ k: FK.star, p: at, s0: 5, s1: 6, l: .1, b: 1.6 });
      for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - y * y), a = i * 2.4, s = rnd(13, 16); wfx().add({ k: i % 3 ? FK.streak : FK.glow, o: i % 3 ? 1 : 0, p: at, v: fxV.set(Math.cos(a) * q * s, y * s, Math.sin(a) * q * s), c, c1: c2, s0: i % 3 ? .12 : .5, s1: .04, h: 8, l: rnd(1.1, 1.6), dr: 1.7, g: 4, b: 1.6, fo: .5, e: 'i' }) } }
    return t < sec })
}
function ringBell() { const b = bellG.userData.bell; anim(tt => { b.rotation.z = Math.sin(tt * 14) * .55 * Math.max(0, 1 - tt / 1.8); return tt < 1.8 }); burst(new T.Vector3(9.4, 4, 0), 4); WSH.add(.5) }
function fadeFlash() { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on') }
const toScreen = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * app.clientWidth, (1 - p.y) / 2 * app.clientHeight] };

/* ---------- HUD effects: confetti, flying shares and coins, merge and mutation cards, achievement badge ---------- */
function hudFly(cls, html, x0, y0, el, delay, size) {
  const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'fly ' + cls; d.innerHTML = html; d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; $('#fxl').appendChild(d);
  setTimeout(() => { d.style.transform = `translate(${r.left + r.width / 2 - x0}px,${r.top + r.height / 2 - y0}px) scale(${size || .5})`; d.style.opacity = '.2' }, 30 + (delay || 0)); setTimeout(() => d.remove(), 900 + (delay || 0)); return d
}
function confetti() { if (RM) return; const cols = ['#FF4F8B', '#FFD24A', '#22D3FF', '#7EE33E', '#A24CFF']; for (let i = 0; i < 26; i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.left = rnd(30, 70) + '%'; d.style.background = pick(cols); d.style.setProperty('--dx', rnd(-160, 160) + 'px'); d.style.animationDelay = rnd(0, .25) + 's'; $('#fxl').appendChild(d); setTimeout(() => d.remove(), 1800) } }
let flashK = null; // [worker key, colour]: the card that lights up at the next draw of the team window
// merging and mutating never cover the screen: the new card in the list lights up (cardFlash after the window is drawn),
// outside the window it is one line in the feed
function mergeFx(u, m, s) { if (cur) return; st.feed.unshift(['#FFC928', u.name + ' ' + '★'.repeat(s)]); st.feed.length = Math.min(st.feed.length, 3); drawFeed() }
function cardFlash(k, cls) { const c = document.querySelector(`#wb .wk[data-w="${k}"]`); if (!c) return; c.classList.remove('mg'); void c.offsetWidth; c.style.setProperty('--mc', cls || '#FFC928'); c.classList.add('mg') }
function mutateFx(k, to) {
  const { u } = parseK(k), col = ['#fff', '#FFC928', '#7FE3FF', '#FF4FD8'][to], i = st.desks.indexOf(k); flashK = [k, col];
  if (i >= 0 && deskSlots[i] && deskSlots[i].fl === curFloor) { const s = deskSlots[i]; sparks(new T.Vector3(s.wx, s.wy + 2.6, s.wz), new T.Color(col), 30); popAt(s.wx, s.wy + 4.2, s.wz, col, MUT[to].n + '!') }
}
function achBadge(a) { const d = document.createElement('div'); d.className = 'toast gold achb'; d.innerHTML = `<small>Achievement</small><b>${esc(a[1])}</b><span>${esc(a[5])}</span>`; const t = $('#toasts'); t.appendChild(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), 3600) }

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

/* ---------- every deal of the team: the case flips open and the new workers pop out as cards ---------- */
const CARDT = new Map(), CARDQ = []; let apB = false, apS = null;
function cardArt(k, tex) { // one worker card: rarity frame, portrait, name
  const { u, m } = parseK(k), g = tex.image.getContext('2d'), TT = TIERS[u.t], c = TT.c === '#2B2F3A' ? '#3A3F52' : TT.c, rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }; g.clearRect(0, 0, 192, 240);
  const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#' + new T.Color(c).lerp(fxW, .35).getHexString()); gr.addColorStop(1, c); g.fillStyle = m ? ['', '#FFC928', '#9BEAFF', '#FF6BE6'][m] : '#fff'; rr(4, 4, 184, 232, 26); g.fill(); g.fillStyle = gr; rr(13, 13, 166, 214, 18); g.fill();
  const f = FACE.get(u.id + '|' + m); if (f) { g.save(); rr(22, 22, 148, 148, 14); g.clip(); g.drawImage(f, 22, 22, 148, 148); g.restore() } g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 21px Fredoka, "Trebuchet MS", sans-serif'; const w = u.name.split(' '); let a = '', b = ''; w.forEach(x => { if (!b && g.measureText(a + ' ' + x).width < 156) a = (a + ' ' + x).trim(); else b = (b + ' ' + x).trim() }); if (b) { g.fillText(a, 96, 194, 158); g.fillText(b, 96, 217, 158) } else g.fillText(a, 96, 206, 158); tex.needsUpdate = true
}
function cardTex(k) { const p = k.split('|'), id = p[0] + '|' + p[1]; let t = CARDT.get(id); if (t) return t; if (CARDT.size > 70) { const o = CARDT.keys().next().value; CARDT.get(o).dispose(); CARDT.delete(o) } const c = document.createElement('canvas'); c.width = 192; c.height = 240; t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; CARDT.set(id, t); cardArt(k, t); if (!FACE.has(id)) CARDQ.push(k); return t }
function cardsTick() { if (!CARDQ.length) return; const k = CARDQ.shift(), p = k.split('|'), id = p[0] + '|' + p[1], t = CARDT.get(id); if (!t) return; if (!FACE.has(id)) { const f = faceShot(id); if (f) FACE.set(id, f) } cardArt(k, t) }
function autoPop(r) {
  if (!ok3d || apB || busy || curFloor || cine || PU.on || view.scene) return; const [tx, tz] = toW(myPlot, 0, TABLE_Z); if (Math.hypot(P.x - tx, P.z - tz) > 26) return;
  if (!apS) apS = Array.from({ length: 5 }, () => { const s = sprite(TX.glow, 1, 1, { toneMapped: false }); s.visible = false; s.renderOrder = 7; S.add(s); return s });
  const L = r.all.slice().sort((a, b) => b.u.t - a.u.t).slice(0, 5), n = L.length, t = r.best.u.t, col = TIERS[t].c === '#2B2F3A' ? '#FFD24A' : TIERS[t].c, cl = clamp(coolNow() * .95, .75, 1.5), sg = myPlot.rot ? -1 : 1, at = new T.Vector3(tx, 1.75, tz); apB = true; SFX.pop();
  const dx = at.x - cam.position.x, dz = at.z - cam.position.z, dl = Math.hypot(dx, dz) || 1, rx = -dz / dl, rz = dx / dl, big = t >= 4; wfx().ring(at, col, big ? 1.5 : .8); wfx().sparks(at, col, 4 + t * 3, .35 + t * .06); wfx().rise(at, col, 4 + t * 2, .7, { v: new T.Vector3(0, 2.6, 0) });
  L.forEach((e, i) => { const s = apS[i]; s.material.map = cardTex(e.k); s.material.opacity = 1; s.visible = true });
  const off = () => { apS.forEach(s => { s.visible = false }); if (!busy) lid.rotation.x = 0; apB = false };
  anim(tt => { if (busy || cine || PU.on || curFloor) { off(); return false } const p = tt / cl; if (p >= 1) { off(); return false }
    lid.rotation.x = -1.5 * (p < .75 ? easeOutBack(Math.min(1, tt / .16)) : Math.max(0, 1 - (p - .75) / .2));
    for (let i = 0; i < n; i++) { const s = apS[i], q = clamp((tt - .05 - i * .03) / .3, 0, 1), e = easeOutBack(q), slot = n === 1 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2), out = clamp((p - .72) / .28, 0, 1), k = (i ? 1.02 : 1.34) * (big && !i ? 1.18 : 1) * (.15 + .85 * e) * (1 - out * .5), x = slot * 1.32 * e; s.position.set(at.x + rx * x, at.y + .3 + 1.75 * e - Math.abs(slot) * .2 * e + out * out * 1.1, at.z + rz * x); s.scale.set(k, k * 1.25, 1); s.material.rotation = -slot * .1 * e; s.material.opacity = 1 - out }
  })
}

/* ---------- deal reveal: briefcase drops, locks click, the chart arrow rises ---------- */
const revQ = [];
function queueReveal(r) { if (busy || cine) { revQ.push(r); if (revQ.length > 6) { let wi = 0; revQ.forEach((x, i) => { if (x.best.u.t < revQ[wi].best.u.t) wi = i }); releaseDesk(revQ.splice(wi, 1)[0].deskI) } return } reveal(r) }
function nextReveal() { busy = false; if (revQ.length && !cine) reveal(revQ.shift()) }
// the small version next to the table, for the team's own deals: the case opens and a short chart climbs to the rarity
function reveal(r) {
  const { u, m, isNew } = r.best, t = u.t, col = new T.Color(TIERS[t].c); if (!ok3d) { showCard(u, m, isNew); releaseDesk(r.deskI); return }
  busy = true; const vault = t === 7, box = vault ? vaultG : brief; if (vault) { brief.visible = false; vaultG.visible = true; vaultDoor.rotation.y = 0 }
  const [cx, cz] = toW(myPlot, 0, TABLE_Z - .9), sg = myPlot.rot ? -1 : 1, can = []; let k = 0, fired = false; const t0 = .42, stp = .11, end = t0 + t * stp;
  anim((tt, dt) => {
    const p = Math.min(1, tt / .28); box.position.y = 1.39 + (1 - easeOutBounce(p)) * 1.6; const q = clamp((tt - .3) / .2, 0, 1), o = easeOutBack(q); if (tt < end + 1.6) { if (vault) vaultDoor.rotation.y = -1.9 * o * (q > 0 ? 1 : 0); else lid.rotation.x = -1.9 * o * (q > 0 ? 1 : 0) }
    while (k < t && tt > t0 + k * stp) { const c = new T.Color(k + 1 === 7 ? '#FFD24A' : TIERS[k + 1].c).multiplyScalar(1.2), mt = new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false }), g = new T.Group(), b = new T.Mesh(rbox(.34, .6, .24, .04), mt), w = new T.Mesh(new T.BoxGeometry(.05, .95, .05), mt); g.add(b, w); g.position.set(cx + sg * (k - (t - 1) / 2) * .44, 2.1 + k * .3, cz); S.add(g); can.push({ g, mt, t: 0 }); SFX.step(k + 1); k++ }
    can.forEach(c => { c.t += dt * 7; c.g.scale.setScalar(c.t < 1 ? Math.max(.01, easeOutBack(c.t)) : 1) });
    if (tt > end + .12 && !fired) { fired = true; showCard(u, m, isNew); SFX.pling(t); const [x, z] = toW(myPlot, 0, TABLE_Z); burst(new T.Vector3(x, 2.1, z), TIERS[t].l, col); if (r.item) itemGot(r.item, true); jumpOut(r); pullAfter(u) }
    if (tt > end + 1.5) { const f = clamp((tt - end - 1.5) / .3, 0, 1); can.forEach(c => { c.mt.opacity = 1 - f }); lid.rotation.x = -1.9 * (1 - f); if (f >= 1) { can.forEach(c => { S.remove(c.g); c.g.children[1].geometry.dispose(); c.mt.dispose() }); lid.rotation.x = 0; if (vault) { vaultG.visible = false; brief.visible = true } nextReveal(); return false } }
  });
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
    ev('ring', .5, () => { playAct(pAv, 'interact', { full: true, sp: 1.3 }); ringBell(); SFX.bell() }); ev('joy', 1.5, () => { playAct(pAv, 'cheer', { full: true }); pAv.mood = 'happy'; pAv.moodT = 2.5 });
    ev('shares', 1.1, () => { if (o.hold) { showBanText('Holding ' + o.hold + ' founded! Income ×3, luck +50%'); confetti(); return } showBanText('IPO ' + o.n + '! +' + o.n + ' share' + (o.n > 1 ? 's' : '') + ' for share upgrades'); const [sx, sy] = toScreen(new T.Vector3(BELL.x, 3.4, BELL.z)); for (let i = 0; i < Math.min(12, 2 + o.n * 2); i++) hudFly('share', 'IR', sx + rnd(-30, 30), sy + rnd(-20, 20), $('[data-open=upgrades]'), i * 70, .4) });
    ev('cut', 2.7, () => { teleport(myHome(), true); fadeFlash(); const [cx, cz] = toW(myPlot, 15, 9), [lx, lz] = toW(myPlot, 0, -20); shot(cx, 14 + floorsFor(st.ipo) * 1.2, cz, lx, 5 + floorsFor(st.ipo) * 1.8, lz, .3) });
    if (o.moved) {
      ev('truck', 3.0, () => { truck = buildTruck(); truck.position.set(-80, 0, PLOT_Z - 3.6); truck.rotation.y = Math.PI / 2; SFX.horn() });
      if (truck && tt < 5.3) { const p = clamp((tt - 3) / 2.2, 0, 1); truck.position.x = lerp(-80, myPlot.cx + 4, 1 - Math.pow(1 - p, 3)); truck.children.forEach(c => { if (c.userData.wheel) c.rotation.x += dt * 8 * (1 - p) }) }
      ev('move', 5.3, () => { fadeFlash(); SFX.whoosh(); buildYardG(); rebuildHugo(); showBanText('Moving day: welcome to ' + SIGNS[Math.min(st.ipo, 10)] + '!') });
    }
    ev('scaf', T0, () => { scaffold(true); SFX.build() });
    ev('grow', T0 + .9, () => { buildPlayerBuilding(); buildDesks(); buildDecor(); bldG.scale.y = .2; for (let i = 0; i < 10; i++) { const [x, z] = toW(myPlot, rnd(-11, 11), rnd(-30, -9)); dust(x, .3, z, 4) } });
    if (tt > T0 + .9 && tt < T0 + 2.6) bldG.scale.y = lerp(.2, 1, easeOutBack(clamp((tt - T0 - .9) / 1.5, 0, 1)));
    ev('unscaf', T0 + 2.7, () => { bldG.scale.y = 1; scaffold(false); SFX.fan(); confetti(); teamReact('cheer', 3); playAct(hugoAv, 'dance', { full: true, loop: 6 }); playersReact('gz on IPO!!'); if (!o.moved) showBanText(SIGNS[Math.min(st.ipo, 10)] + ': ' + floorsFor(st.ipo) + ' floor' + (floorsFor(st.ipo) === 1 ? '' : 's') + ' now') });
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
  hemi.intensity = lerp(.95, 1.95, d) * (fxMode === 'space' ? .6 : 1); hemi.color.copy(CC('#6C80C0', fxMode === 'gold' ? '#FFE6A0' : '#CFE7FF', d)); hemi.groundColor.copy(CC('#2A2A3A', '#B9A68C', d));
  sun.intensity = lerp(1.15, 3.1 - low * .3, d); sun.color.copy(CC('#9FB6FF', '#FFEBD0', d).lerp(new T.Color('#FFB36B'), low * .35 * d));
  fill.intensity = lerp(.25, .45, d);
  if (officeLight) officeLight.intensity = lerp(40, 24, d);
  const nt = 1 - d; if (poolMat) { poolMat.opacity = nt * .5; spillMat.opacity = nt * .45; haloMat.opacity = nt * .75; starMat.opacity = nt; headMat && (headMat.opacity = nt * .4); if (shopWinMat) shopWinMat.emissiveIntensity = nt * 1.1; moon.material.opacity = clamp(nt * 1.4 - .2, 0, 1); moon.position.copy(sunOff).normalize().multiplyScalar(-640); moon.position.y = Math.abs(moon.position.y) + 120 }
  envMats.forEach(m => m.envMapIntensity = lerp(.12, .9, d));
  emis.forEach(m => m.emissiveIntensity = (1 - d) * 1.15); lampMats.forEach(m => m.emissiveIntensity = (1 - d) * 3); neonMats.forEach(m => m.emissiveIntensity = lerp(1.6, .7, d));
  if (bloom) { bloom.strength = lerp(.5, .3, d); bloom.threshold = .92 }
  if (grade) { const G = grade.uniforms; G.sat.value = lerp(1.05, 1.1, d); G.con.value = lerp(1.08, 1.0, d); G.tint.value.set(lerp(.93, 1.01, d), lerp(.97, 1, d), lerp(1.08, .985, d)); if (fxMode === 'gold') G.tint.value.set(1.08, 1.02, .88) }
  R.toneMappingExposure = lerp(1.2, 1.12, d);
}
function hugoSays(t) { if (!hugoAv) return; playAct(hugoAv, 'wave'); hugoAv.mood = 'wow'; hugoAv.moodT = 1.5; if (t && st.tut >= TDONE) hugoPop(t, 6) }

/* ================= EFFECT KIT =================
   One set of effects for the reveal, the battle and the city. Rules and Roblox equivalents: docs/vfx.
   All particles of a scene are one draw call: every shape is drawn by the same small shader, light is added, smoke covers.
   A hit has layers: flash (2 to 3 frames), ring, core, sparks, cubes, smoke. */
const FK = { glow: 0, streak: 1, ring: 2, star: 3, smoke: 4, slash: 5, cube: 6, core: 7, plus: 8, bolt: 9, gate: 10, hole: 11, shield: 12, bar: 13 };
const FXN = 420, fxE = { o: u => 1 - Math.pow(1 - u, 3), i: u => u * u, l: u => u, b: u => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) };
let fxMat = null, fxGeo = null;
function fxMaterial() {
  return fxMat || (fxMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 iP;attribute vec4 iD,iS,iC,iE;varying vec2 u;varying vec4 k,e;
void main(){vec2 q=position.xy;u=q;k=iC;e=iE;float c=cos(iS.z),s=sin(iS.z);vec4 m;
if(iD.w<.5){vec2 r=q*iS.xy;m=modelViewMatrix*vec4(iP,1.);m.xy+=vec2(c*r.x-s*r.y,s*r.x+c*r.y);}
else if(iD.w<1.5){m=modelViewMatrix*vec4(iP,1.);vec3 d=(modelViewMatrix*vec4(iD.xyz,0.)).xyz;float l=length(d.xy);vec2 a=l>1e-4?d.xy/l:vec2(0.,1.);m.xyz+=vec3(-a.y,a.x,0.)*q.x*iS.x+normalize(d+vec3(0.,0.,1e-5))*q.y*iS.y;}
else{vec2 r=q*iS.xy;m=modelViewMatrix*vec4(iP+vec3(c*r.x-s*r.y,0.,s*r.x+c*r.y),1.);}
gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 u;varying vec4 k,e;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec2 p=u;float r=length(p),t=e.y,sd=e.w*19.,a=0.,K=e.x+.5;vec3 c=k.rgb,w=vec3(max(max(c.r,c.g),c.b))*.5+.75;
if(K<1.)a=pow(max(0.,1.-r),2.4);
else if(K<2.){float y=1.-abs(p.y);float d=abs(p.x)/max(.04,y);a=smoothstep(1.,.35,d);c=mix(w,c,smoothstep(.15,.7,d));}
else if(K<3.){float th=mix(.2,.035,t),d=abs(r-(.96-th*.5))/(th*.5);a=smoothstep(1.,.6,d);float q=n(p/max(r,.01)*2.6+sd);a*=smoothstep(t*1.7-.75,t*1.7-.55,q);c=mix(w,c,smoothstep(0.,.3,t+d*.5));}
else if(K<4.){float s=.045/(abs(p.x)*abs(p.y)*2.2+.012+r*r*.12);a=clamp(s*pow(max(0.,1.-r),1.6),0.,1.);c=mix(c,w,smoothstep(.35,.9,a));}
else if(K<5.){float q=n(p*1.9+sd)*.65+n(p*4.7+sd)*.35,d=r+(q-.5)*.6;a=smoothstep(.84,.76,d)*smoothstep(t*1.2-.25,t*1.2-.1,q);c*=mix(.62,1.12,smoothstep(-.1,.1,p.y*.8-p.x*.3+(q-.5)*.9));}
else if(K<6.){float g=atan(p.x,p.y)/3.14159,hd=mix(-.72,.72,smoothstep(0.,.42,t)),tl=mix(-.72,.8,smoothstep(.22,1.,t));float in1=length(p-vec2(0.,-.26))/.86,d=clamp((in1-1.)/.36,0.,1.);
 a=smoothstep(1.,.97,r)*smoothstep(1.,1.05,in1)*smoothstep(tl,tl+.3,g+(n(p*7.+sd)-.5)*.35)*smoothstep(hd+.02,hd-.02,g);c=mix(c,w*1.15,smoothstep(.45,.8,d));c=mix(c*.22,c,smoothstep(.02,.2,d));}
else if(K<7.){vec2 q=abs(p);float m=max(q.x,q.y);a=smoothstep(.98,.9,m);c*=mix(.55,1.25,step(0.,p.x+p.y));c=mix(c,w,step(.72,m)*.35);}
else if(K<8.){vec2 d=p/max(r,.01);float R=.42+.56*pow(n(d*3.1+sd),1.3)+.0,g=r/R,ho=smoothstep(.2,1.,t)*1.05;a=smoothstep(1.,.95,g)*smoothstep(ho-.04,ho+.02,g+(n(p*4.+sd)-.5)*.3);c=mix(w*1.25,c,smoothstep(.15,.7,g+t*.7));c=mix(c,c*.3,smoothstep(.84,.9,g));}
else if(K<9.){vec2 q=abs(p);a=max(step(q.x,.3)*step(q.y,.9),step(q.y,.3)*step(q.x,.9));}
else if(K<10.){float f=floor(t*7.),x=(n(vec2(p.y*2.6+sd,f*3.7))-.5)*1.3+(n(vec2(p.y*8.+sd,f*5.1))-.5)*.5;x*=1.-p.y*p.y;float d=abs(p.x-x);a=smoothstep(.13,.03,d)+smoothstep(.55,.0,d)*.28;c=mix(c,w*1.3,smoothstep(.12,.03,d));}
else if(K<11.){a=(exp(-p.x*p.x*7.)*.6+exp(-p.x*p.x*90.))*smoothstep(1.,.45,abs(p.y));c=mix(c,w*1.2,exp(-p.x*p.x*60.));}
else if(K<12.){float g=atan(p.y,p.x);float s=n(vec2(cos(g+r*5.-t*30.),sin(g+r*5.-t*30.))*2.2+r*3.);float d=smoothstep(.98,.4,r)*(.25+.95*s)*smoothstep(.34,.44,r)+exp(-pow((r-.4)*22.,2.))*1.5;c=mix(c,w*1.2,exp(-pow((r-.4)*22.,2.)));a=clamp(d+step(r,.38),0.,1.);c*=smoothstep(.36,.4,r);}
else if(K<13.){float f=smoothstep(.5,.97,r)*step(r,.985);vec2 q=p*5.;q.x+=.5*step(1.,mod(floor(q.y),2.));vec2 g=abs(fract(q)-.5);a=f*.85+step(r,.985)*(.12+smoothstep(.4,.48,max(g.x,g.y))*.22);c=mix(c,w,smoothstep(.9,.96,r));}
else{a=1.;vec2 q=fract(vec2(p.x*2.,p.y*6.));float g=step(.25,q.x)*step(q.x,.75)*step(.3,q.y)*step(q.y,.8);c=mix(c*.18,c,g*step(.45,h(floor(vec2(p.x*2.,p.y*6.))+sd)));}
a*=k.a;if(a<.004)discard;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-e.z));}` }))
}
const fxC = new T.Color(), fxW = new T.Color(1, 1, 1);
class Vfx {
  constructor(scene, order) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.B = {}; [['iP', 3], ['iD', 4], ['iS', 4], ['iC', 4], ['iE', 4]].forEach(([n, s]) => { const a = new T.InstancedBufferAttribute(new Float32Array(FXN * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); this.B[n] = a });
    this.m = new T.Mesh(g, fxMaterial()); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = order || 5; this.m.castShadow = this.m.receiveShadow = false; scene.add(this.m); this.L = []; this.free = []; this.scene = scene
  }
  /* o: k shape, p position, v speed, c colour, c1 end colour, s0 s1 size, h height factor, l life, d delay, a opacity, add 1 light 0 cover,
     g gravity, dr drag, r rotation, vr turn speed, o 1 along its path 2 flat on the ground, e size curve, fi fade in, fo fade out start, to pulled to this point, sw swirl, fl floor height, fn own rule */
  add(o) {
    if (this.L.length >= FXN) return null; const q = this.free.pop() || { p: new T.Vector3(), v: new T.Vector3(), s: new T.Vector3(), c: new T.Color(), c1: new T.Color(), w: new T.Vector3() };
    q.k = o.k || 0; q.p.copy(o.p); q.s.copy(o.p); o.v ? q.v.copy(o.v) : q.v.set(0, 0, 0); q.c.set(o.c === undefined ? 0xffffff : o.c); q.c1.set(o.c1 === undefined ? q.c : o.c1); q.s0 = o.s0 === undefined ? 1 : o.s0; q.s1 = o.s1 === undefined ? q.s0 : o.s1; q.h = o.h || 1; q.l = o.l || .5; q.t = -(o.d || 0); q.a = o.a === undefined ? 1 : o.a;
    q.ad = o.add === undefined ? 1 : o.add; q.g = o.g || 0; q.dr = o.dr || 0; q.r = o.r === undefined ? 0 : o.r; q.vr = o.vr || 0; q.o = o.o || 0; q.e = fxE[o.e || 'o']; q.fi = o.fi || 0; q.fo = o.fo === undefined ? .4 : o.fo; q.to = o.to || null; q.sw = o.sw || 0; q.fl = o.fl === undefined ? null : o.fl; q.fn = o.fn || null; q.sd = Math.random(); q.b = o.b || 1; this.L.push(q); return q
  }
  clear() { while (this.L.length) this.free.push(this.L.pop()); this.m.visible = false }
  update(dt) {
    const L = this.L, { iP, iD, iS, iC, iE } = this.B; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.t >= q.l) { L[i] = L[L.length - 1]; L.pop(); q.fn = q.to = null; this.free.push(q) } }
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; if (q.t < 0) continue; const x = q.t / q.l;
      if (q.to) { const z = x * x; q.p.lerpVectors(q.s, q.to, z); if (q.sw) { const a = q.sw * z, ox = q.p.x - q.to.x, oy = q.p.y - q.to.y, c = Math.cos(a), s = Math.sin(a); q.p.x = q.to.x + ox * c - oy * s; q.p.y = q.to.y + ox * s + oy * c } q.v.subVectors(q.to, q.p) }
      else { if (q.dr) q.v.multiplyScalar(Math.exp(-q.dr * dt)); q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.fl !== null && q.p.y < q.fl && q.v.y < 0) { q.p.y = q.fl; q.v.y *= -.4; q.v.x *= .6; q.v.z *= .6; q.vr *= .5 } }
      q.r += q.vr * dt; if (q.fn) q.fn(q, x, dt); const sz = q.s0 + (q.s1 - q.s0) * q.e(x), al = q.a * Math.min(1, q.fi ? x / q.fi : 1) * (x > q.fo ? 1 - (x - q.fo) / (1 - q.fo) : 1); if (al <= .004 || sz <= .001) continue; let hh = q.h; if (q.o === 1 && !q.to) hh *= clamp(q.v.length() * .12, .25, 1.6);
      const j = n * 4; iP.array[n * 3] = q.p.x; iP.array[n * 3 + 1] = q.p.y; iP.array[n * 3 + 2] = q.p.z; iD.array[j] = q.v.x; iD.array[j + 1] = q.v.y; iD.array[j + 2] = q.v.z; iD.array[j + 3] = q.o; iS.array[j] = sz; iS.array[j + 1] = sz * hh; iS.array[j + 2] = q.r; iS.array[j + 3] = 0;
      fxC.copy(q.c).lerp(q.c1, x); iC.array[j] = fxC.r * q.b; iC.array[j + 1] = fxC.g * q.b; iC.array[j + 2] = fxC.b * q.b; iC.array[j + 3] = al; iE.array[j] = q.k; iE.array[j + 1] = x; iE.array[j + 2] = q.ad; iE.array[j + 3] = q.sd; n++
    }
    this.m.geometry.instanceCount = n; this.m.visible = n > 0; if (n) [iP, iD, iS, iC, iE].forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true })
  }
  /* ---- finished effects. P = power: .5 small, 1 normal, 2 huge ---- */
  sparks(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), y = rnd(-.35, 1), s = rnd(5, 13) * P, q = Math.sqrt(Math.max(0, 1 - y * y)); this.add(Object.assign({ k: FK.streak, o: 1, p, v: fxV.set(Math.cos(a) * q * s, y * s + 1.5 * P, Math.sin(a) * q * s * .6), c: i % 3 ? c : 0xffffff, c1: c, s0: rnd(.035, .07) * Math.sqrt(P), s1: .01, h: rnd(9, 15), l: rnd(.26, .5), dr: 4.5, g: 9, b: 1.5, fo: .5, e: 'i' }, o)) } }
  cubes(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) this.add(Object.assign({ k: FK.cube, p, v: fxV.set(rnd(-4, 4) * P, rnd(2, 7.5) * P, rnd(-2, 3) * P), c: i % 4 ? c : 0xffffff, s0: rnd(.05, .12) * P, s1: .01, l: rnd(.5, .95), g: 13, dr: .8, r: rnd(0, 3), vr: rnd(-9, 9), add: 0, e: 'i', fo: .9 }, o)) }
  smoke(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.add(Object.assign({ k: FK.smoke, p: fxU.set(p.x + Math.cos(a) * .25 * P, p.y + rnd(-.1, .2) * P, p.z + Math.sin(a) * .2 * P), v: fxV.set(Math.cos(a) * rnd(1, 2.6) * P, rnd(.3, 1.3), Math.sin(a) * rnd(.6, 1.6) * P), c, s0: .22 * P, s1: rnd(.6, 1.05) * P, l: rnd(.5, .9), dr: 3.2, r: rnd(0, 6), vr: rnd(-.8, .8), a: .5, add: 0, fo: .25 }, o)) } }
  ring(p, c, s, o) { this.add(Object.assign({ k: FK.ring, p, c, s0: s * .15, s1: s, l: .42, b: 1.3, r: rnd(0, 6), fo: .55 }, o)) }
  hit(p, c, P, o) {
    P = P || 1; o = o || {}; const lite = RM ? .5 : 1; this.ring(p, c, 2.1 * P); if (o.ground !== undefined) this.ring(fxU.set(p.x, o.ground + .05, p.z), c, 3 * P, { o: 2, l: .5 });
    if (!RM) this.add({ k: FK.star, p, c: 0xffffff, s0: 2.7 * P, s1: 3 * P, l: .075, r: rnd(-.4, .4), b: 1.5, fo: .9 }); this.add({ k: FK.glow, p, c, s0: 2.6 * P, s1: 1.8 * P, l: .2, a: RM ? .4 : .9, fo: .1 }); this.add({ k: FK.core, p, c, s0: .7 * P, s1: 1.5 * P, l: .26, add: 0, b: 1.15, r: rnd(0, 6), fo: .8 });
    this.sparks(p, c, Math.round((8 + 12 * P) * lite), P); this.cubes(p, o.c2 === undefined ? c : o.c2, Math.round((3 + 6 * P) * lite), Math.sqrt(P)); if (o.smoke !== 0) this.smoke(p, o.sc === undefined ? 0x8D93A8 : o.sc, Math.round(2 + 4 * P), P, { d: .03 })
  }
  // light and dust are pulled in: the sign that something is about to happen
  charge(p, c, l, n, R, o) { const to = p.clone(); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = R * rnd(.7, 1.25); this.add(Object.assign({ k: i % 4 ? FK.streak : FK.glow, o: i % 4 ? 1 : 0, p: fxU.set(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + rnd(-.6, .6)), to, sw: 1.1, c: i % 5 ? c : 0xffffff, s0: i % 4 ? .05 : .2, s1: i % 4 ? .03 : .06, h: rnd(6, 11), l: l * rnd(.55, 1), d: l * rnd(0, .35), fi: .25, fo: .95, b: 1.4, e: 'l' }, o)) } }
  slash(p, c, s, r, o) { this.add(Object.assign({ k: FK.slash, p, c, s0: s * .92, s1: s * 1.08, l: .3, r: r || 0, add: 0, b: 1.2, fo: .8 }, o)) }
  bolt(a, b, c, w, o) { fxU.addVectors(a, b).multiplyScalar(.5); fxV.subVectors(b, a); const L = fxV.length() / 2; this.add(Object.assign({ k: FK.bolt, o: 1, p: fxU, v: fxV.normalize().multiplyScalar(.001), c, s0: w || .5, s1: w || .5, h: 1, l: .3, b: 1.6, fo: .5, fn: q => { q.h = L / (w || .5) / .25 } }, o)) }
  rise(p, c, n, R, o) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = R * Math.sqrt(Math.random()); this.add(Object.assign({ k: FK.glow, p: fxU.set(p.x + Math.cos(a) * d, p.y + rnd(0, .5), p.z + Math.sin(a) * d), v: fxV.set(0, rnd(.7, 1.7), 0), c, s0: rnd(.1, .2), s1: .03, l: rnd(.7, 1.3), d: rnd(0, .4), fi: .2, b: 1.4 }, o)) } }
}
const fxU = new T.Vector3(), fxV = new T.Vector3();
/* Camera shake: a trauma value that falls over time. The shake grows with its square, so small hits barely move the
   picture. Smooth noise and mostly rotation, never random jumps from frame to frame. */
const vnoise = (t, s) => { const i = Math.floor(t), f = t - i, h = x => { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }, k = f * f * (3 - 2 * f); return h(i) * (1 - k) + h(i + 1) * k };
class Shake {
  constructor() { this.tr = 0; this.t = Math.random() * 99 } add(v) { this.tr = Math.min(1, this.tr + v) } atLeast(v) { this.tr = Math.max(this.tr, v) }
  apply(c, dt, amp) { if (this.tr <= 0) return; this.t += dt * 13; if (!RM) { const a = this.tr * this.tr * (amp || 1), t = this.t; c.position.x += vnoise(t, 1) * a * .3; c.position.y += vnoise(t, 2) * a * .22; c.rotateZ(vnoise(t, 3) * a * .085); c.rotateX(vnoise(t, 4) * a * .03); c.rotateY(vnoise(t, 5) * a * .03) } this.tr = Math.max(0, this.tr - dt * 1.35) }
}
let WF = null; const wfx = () => WF || (WF = new Vfx(S, 6)); const WSH = new Shake(); // the city

/* ================= THE PULL: a new worker on a stage of its own =================
   1. the briefcase falls in and rattles  2. a stock chart climbs candle by candle, every candle is one rarity higher and recolours the stage
   3. rare workers show as a dark shape first  4. light, the worker lands, name and income  5. the worker runs to the office.
   Mythic and rarer: after Legendary the lights go out and every rarity plays a scene of its own (ACT), then a breath of silence.
   Out of the black screen the worker slowly appears together with the rarity, then impact frames and light. Rules: docs/vfx/02-reveal.md
   It is drawn over the world with its own camera, so walls never hide it and it works on every floor. */
const PU = { on: false, solid: false, ph: '', t: 0, alpha: 0, q: [], wait: [], last: -99 };
let RS = null, RC = null, pullPass = null, worldPass = null; const view = { scene: null, cam: null };
// stage colours per rarity: middle, edge, rays
const PCOL = [['#2A4A78', '#0A1530', '#6FA8E8'], ['#5F7288', '#141C2B', '#DCE8F5'], ['#1F8A45', '#052015', '#8CFFAA'], ['#1C66D8', '#04123A', '#8CC8FF'], ['#7A2BD8', '#17053C', '#D9A6FF'], ['#E08A00', '#3A1400', '#FFE27A'], ['#E0214F', '#38000F', '#FF9FB6'], ['#3A3F55', '#050609', '#FFD24A'], ['#FFC21A', '#7A3E00', '#FFFFFF'], ['#3A1FC0', '#03020F', '#B7A6FF'], ['#8FA3C0', '#1B2230', '#FFFFFF'], ['#FF2BD6', '#12002B', '#22D3FF']].map(a => a.map(c => new T.Color(c)));
const PV = { a: new T.Color(), b: new T.Color(), r: new T.Color() };
class OverPass { constructor() { this.enabled = false; this.needsSwap = false; this.clear = false; this.renderToScreen = false } setSize() { } dispose() { } render(r, wb, rb) { const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.renderToScreen ? null : rb); if (this.clear) r.clear(); else r.clearDepth(); r.render(RS, RC); r.autoClear = ac } }
function drawFrame() {
  const s = view.scene || S, c = view.cam || cam, a = app.clientWidth / Math.max(1, app.clientHeight); if (c.aspect !== a) { c.aspect = a; c.updateProjectionMatrix() }
  if (PU.on && RC.aspect !== a) { RC.aspect = a; RC.updateProjectionMatrix() }
  if (composer) { worldPass.scene = s; worldPass.camera = c; worldPass.enabled = !(PU.on && PU.solid); pullPass.enabled = PU.on; pullPass.clear = PU.solid; composer.render(); return }
  if (!(PU.on && PU.solid)) R.render(s, c); if (PU.on) { R.autoClear = false; if (PU.solid) R.clear(); else R.clearDepth(); R.render(RS, RC); R.autoClear = true }
}
const PB = {}; // parts of the stage
function buildPull() {
  RS = new T.Scene(); RC = new T.PerspectiveCamera(34, 1, .1, 200);
  PB.hemi = new T.HemisphereLight(0xEAF4FF, 0x8A7A90, 1.9); RS.add(PB.hemi); const k = PB.key = new T.DirectionalLight(0xFFF0DC, 2.6); k.position.set(4, 7, 9); RS.add(k); PB.rim = new T.DirectionalLight(0xFFFFFF, 3); PB.rim.position.set(-5, 6, -7); RS.add(PB.rim);
  PB.bg = new T.ShaderMaterial({
    uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, ray: { value: new T.Color() }, t: { value: 0 }, al: { value: 0 }, rays: { value: 0 }, asp: { value: 1 }, cy: { value: .1 }, fl: { value: 0 }, dk: { value: 0 }, hit: { value: 0 }, imp: { value: 0 }, ln: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: `uniform vec3 a,b,ray;uniform float t,al,rays,asp,cy,fl,dk,hit,imp,ln;varying vec2 v;
void main(){vec2 p=v-vec2(0.,cy);p.x*=asp;float r=length(p),an=atan(p.y,p.x);
float s=smoothstep(-.1,.1,sin(an*10.+t*.4)),s2=smoothstep(.1,.5,sin(an*6.-t*.27+1.3));
vec3 c=mix(a,b,smoothstep(0.,1.45,r));c+=ray*(s*.16+s2*.1)*rays*(1.-smoothstep(.25,1.7,r));c+=ray*exp(-r*r*5.)*.35*rays;
vec2 g=abs(fract(vec2(p.x*2.6+t*.12,p.y*2.6))-.5);c+=ray*smoothstep(.478,.5,max(g.x,g.y))*.05*(1.-rays*.7);
c*=1.-dk;c+=ray*(exp(-r*r*5.)*.55+exp(-r*r*40.)*.5)*hit*dk;
if(imp+ln>0.){float ce=floor((an/6.28318+.5)*72.),h=fract(sin(ce*91.7+floor(t*(imp>0.?0.:14.)))*437.5),l=step(.42+h*.8,r)*step(.45,fract(h*7.3));c+=ray*l*ln*.3;if(imp>1.5)c=mix(ray*1.5+.55,vec3(.012),l);else if(imp>.5)c=mix(vec3(.012),ray*1.6+.4,l);}
c=mix(c,ray*1.6+.4,fl);gl_FragColor=vec4(c,max(al,fl*al));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), PB.bg); q.frustumCulled = false; q.renderOrder = -10; RS.add(q);
  // round stage with a glowing rim
  const dark = mat(0x1B2740, { roughness: .35, metalness: .35 }), dk2 = mat(0x26365A, { roughness: .4, metalness: .35 }); PB.rm = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const st1 = mesh(geoCyl(2.5, 2.62, .3, 48), dk2, 0, -.15, 0, RS, { noCast: true }), st2 = mesh(geoCyl(3.5, 3.7, .34, 48), dark, 0, -.47, 0, RS, { noCast: true }); PB.stage = [st1, st2];
  [[2.52, -.03], [3.54, -.33]].forEach(([r, y]) => { const t = new T.Mesh(new T.TorusGeometry(r, .045, 6, 64), PB.rm); t.rotation.x = Math.PI / 2; t.position.y = y; RS.add(t); PB.stage.push(t) });
  PB.shade = blobShadow(1.1); PB.shade.position.y = .02; RS.add(PB.shade);
  // expanding ring and light cone
  PB.ring = new T.Mesh(new T.RingGeometry(.82, 1, 48), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide })); PB.ring.rotation.x = -Math.PI / 2; PB.ring.position.y = .06; RS.add(PB.ring);
  const sp = TX.spill.clone(); sp.wrapS = sp.wrapT = T.ClampToEdgeWrapping; sp.needsUpdate = true;
  PB.cone = new T.Mesh(new T.CylinderGeometry(1.9, .75, 5, 28, 1, true), new T.MeshBasicMaterial({ map: sp, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide })); PB.cone.position.set(0, 2.9, 0); PB.cone.scale.y = 1; RS.add(PB.cone);
  PB.halo = sprite(TX.glow, 7, 7, { blending: T.AdditiveBlending, toneMapped: false }); PB.halo.position.set(0, 1.7, -1.6); RS.add(PB.halo);
  // confetti and coins, one draw call each
  const im = (g, m, n) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.instanceMatrix.setUsage(T.DynamicDrawUsage); x.visible = false; RS.add(x); x.P = Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), s: 1 })); for (let i = 0; i < n; i++) x.setColorAt(i, new T.Color('#fff')); return x };
  PB.conf = im(new T.PlaneGeometry(.17, .11), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 110); PB.coin = im(geoCyl(.16, .16, .05, 14), mat(0xFFC928, { metalness: .9, roughness: .25 }), 26);
  PB.stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: 900 }, (_, i) => i % 3 === 2 ? rnd(-30, -12) : rnd(-26, 26))), 3)), new T.PointsMaterial({ color: 0xffffff, size: .13, toneMapped: false })); PB.stars.visible = false; RS.add(PB.stars);
  PB.moon = new T.Mesh(new T.SphereGeometry(5, 28, 18), new T.MeshBasicMaterial({ map: TX.moon })); PB.moon.visible = false; RS.add(PB.moon);
  PB.beams = new T.Group(); for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.CylinderGeometry(.25, .9, 16, 12, 1, true), new T.MeshBasicMaterial({ color: 0xFFE9A0, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide })); b.position.set((i - 3) * 1.9, 6, -4 - (i % 2)); b.rotation.z = (i - 3) * -.12; PB.beams.add(b) } PB.beams.visible = false; RS.add(PB.beams);
  PB.sil = new T.MeshBasicMaterial({ color: 0x060914 });
  // blades of light that break out of the case in the dark: bright at the case, black at the far end
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array([-.03, 0, 0, .03, 0, 0, .3, 11, 0, -.03, 0, 0, .3, 11, 0, -.3, 11, 0]), 3)); sg.setAttribute('color', new T.BufferAttribute(new Float32Array([1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]), 3));
  PB.sm = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, side: T.DoubleSide }); PB.shards = new T.Group(); PB.shards.position.set(0, .6, -.95); for (let i = 0; i < 16; i++) { const m = new T.Mesh(sg, PB.sm); m.rotation.z = i * 2.399 + rnd(-.2, .2); m.userData.w = rnd(.6, 1.5); PB.shards.add(m) } PB.shards.visible = false; RS.add(PB.shards); PB.shards.children.forEach(m => { m.renderOrder = 4 }); PB.ring.renderOrder = PB.halo.renderOrder = 4;
  // the darkness itself: a black sheet over stage, case and chart. Light (blades, ring, glow, the slit of the case) is drawn after it
  PB.veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float o;void main(){gl_FragColor=vec4(0.,0.,0.,o);}' })); PB.veil.frustumCulled = false; PB.veil.renderOrder = 3; PB.veil.visible = false; RS.add(PB.veil);
  PB.fx = new Vfx(RS, 5); buildCase();
}
// the briefcase, seen from close up: it changes with your IPO level
function buildCase() {
  const ci = caseIdx(); if (PB.case && PB.caseI === ci) return; if (PB.case) RS.remove(PB.case); PB.caseI = ci; const C = CASES[ci], g = new T.Group(), m = mat(C.col, { metalness: C.met * .8, roughness: C.met ? .3 : .5 }), ed = mat([0x5A3218, 0x8F9AA8, 0xB07A00, 0x4FC3E8, 0xFFC928][ci], { metalness: ci ? .8 : .1, roughness: .35 }), gold = mat(0xFFC928, { metalness: .9, roughness: .25 });
  const half = (p, up) => { part(2.5, .46, 1.7, m, 0, 0, 0, p, { r: .12 }); [-1, 1].forEach(k => { part(.16, .5, 1.74, ed, k * 1.02, -.02, 0, p, { r: .05 }); [-1, 1].forEach(q => part(.34, .3, .34, gold, k * 1.13, up ? .2 : -.02, q * .73, p, { r: .08 })) }) };
  const base = new T.Group(); g.add(base); half(base); PB.lid = new T.Group(); PB.lid.position.set(0, .46, -.85); g.add(PB.lid); const top = new T.Group(); top.position.z = .85; PB.lid.add(top); half(top, true);
  [-.62, .62].forEach(x => { part(.3, .26, .1, gold, x, .3, .87, g, { r: .03 }) }); part(.9, .1, .1, ed, 0, .3, 1.1, g, { r: .04 }); [-.42, .42].forEach(x => part(.1, .1, .28, ed, x, .3, .98, g, { r: .03 }));
  // money inside and the glow that leaks out
  for (let i = 0; i < 6; i++) part(.62, .12, .5, mat(i % 2 ? 0x6FCB5A : 0x5AB548, { roughness: .8 }), -.72 + (i % 3) * .72, .42, i < 3 ? -.35 : .3, g, { r: .02 });
  PB.leak = new T.Mesh(new T.BoxGeometry(2.36, .1, 1.62), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true })); PB.leak.renderOrder = 4; PB.leak.position.y = .5; g.add(PB.leak); PB.case = g; g.visible = false; RS.add(g);
  if (!PB.safe) { const v = new T.Group(), sm = mat(0x8C96A3, { metalness: .85, roughness: .32 }), sd = mat(0x5E6875, { metalness: .8, roughness: .4 }); part(2.3, 2, 1.7, sm, 0, 0, 0, v, { r: .12 }); [-1, 1].forEach(x => [.05, 1.75].forEach(y => part(.3, .2, .3, sd, x, y, .75, v, { r: .06 }))); PB.door = new T.Group(); PB.door.position.set(-.85, 1, .86); v.add(PB.door); part(1.7, 1.6, .16, sd, .85, -.8, 0, PB.door, { r: .08 }); const w = mesh(geoCyl(.44, .44, .12, 28), gold, .85, 0, .14, PB.door); w.rotation.x = Math.PI / 2; PB.wheel = new T.Group(); PB.wheel.position.set(.85, 0, .24); PB.door.add(PB.wheel); [0, 1.05, 2.1].forEach(a => { const b = part(1.05, .09, .09, gold, 0, -.045, 0, PB.wheel, { r: .03 }); b.rotation.z = a }); const hole = new T.Mesh(new T.PlaneGeometry(1.5, 1.4), PB.leak.material); hole.position.set(0, 1, .857); hole.renderOrder = 4; v.add(hole); PB.safe = v; v.visible = false; RS.add(v) }
}
const candleGeo = () => PB.cg || (PB.cg = [rbox(.62, 1, .4, .07), new T.BoxGeometry(.08, 1, .08)]);
function pullCandle(i, c) { // one candle of the chart, grows from its bottom
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.15), toneMapped: false, transparent: true }), [bg, wg] = candleGeo(), h = 1 + (i % 2) * .28, b = new T.Mesh(bg, m), w = new T.Mesh(wg, m); b.scale.y = h; b.position.y = h / 2; w.scale.y = h + .8; w.position.y = h / 2 + .08; g.add(b, w); g.position.set(i * .86, i * .46, 0); g.scale.y = .001; PB.chart.add(g); PU.can.push({ g, m, t: 0 })
}
const pullWord = (txt, c, fin) => { const w = $('#pword'); w.textContent = txt; w.style.color = c; w.classList.remove('pop', 'fin'); void w.offsetWidth; w.classList.add(fin ? 'fin' : 'pop') };
const PWC = ['#fff', '#D7E0EA', '#5BE37A', '#6CB8FF', '#C58BFF', '#FFC933', '#FF6B8E', '#FFD24A', '#FFE680', '#A694FF', '#E6EEF8', '#FF6BE6'];
// is the pull shown on the stage, or only next to the table?
function pullWanted(r, manual) { if (!ok3d || st.set.skip) return false; if (manual) return !cur; return pullWorthy(r) && pullFree() }
// deals of the team (Auto-Invest): new workers from Epic up and everything from Legendary up. When Legendary has become
// common for you (better than 1 in 150) it plays the short version, at most every 40 seconds
function pullWorthy(r) {
  if (!ok3d || st.set.skip || st.tut < TDONE) return false; const { u, isNew } = r.best, t = u.t, a = st.set.anim;
  return (isNew && t >= Math.min(a, 4) && t >= 4 && a <= 7) || (t >= a && (isNew || t >= 8 || (t >= 6 && clock - PU.last > 25) || (t >= 5 && clock - PU.last > (chanceOf(t) < 1 / 150 ? 8 : 40)) || (t >= 4 && chanceOf(t) < 1 / 400 && clock - PU.last > 60)))
}
const pullFree = () => !cur && !cine && !PU.on && !les && !busy && !app.classList.contains('riding') && !app.classList.contains('fighting');
// something is in the way (a window, another reveal, the subway): rare drops wait and are shown as soon as the screen is free
function pullLater(r) { releaseDesk(r.deskI); r.deskI = -1; const W = PU.wait; W.push(r); if (W.length > 4) { let w = 0; W.forEach((x, i) => { if (x.best.u.t < W[w].best.u.t || (x.best.u.t === W[w].best.u.t && !x.best.isNew)) w = i }); W.splice(w, 1) } W.sort((a, b) => b.best.u.t - a.best.u.t) }
let waitT = 0; function waitTick(dt) { if (!PU.wait.length || !pullFree()) { waitT = 0; return } waitT += dt; if (waitT > (PU.wait[0].best.u.t >= 6 ? .6 : 6)) { waitT = 0; pullStart(PU.wait.shift()) } }
// how special is this rarity for you right now? The big show is only for workers you rarely get at your current luck
const chanceOf = t => { let p = 0; odds(luckNow() * evMult()).forEach((v, i) => { if (i >= t) p += v }); return p };
let darkLast = -999; const isWow = (t, isNew) => t >= 6 && (isNew || t >= 8 || (chanceOf(t) < 1 / 2500 && clock - darkLast > 180));
// shaders for the new worker are built next to the running game while the case still falls and climbs. Without this the
// phone stops right before the reveal. The dark shape waits until they are ready (at most 3 seconds)
let pullRdy = true, pullCN = 0;
function pullCompile(obj) {
  const n = ++pullCN, old = R.getRenderTarget(); pullRdy = false; const ok = () => { if (n === pullCN) pullRdy = true };
  try { R.setRenderTarget(composer ? composer.readBuffer : null); R.compileAsync(obj, RC, RS).then(ok, ok) } catch (e) { ok() } R.setRenderTarget(old)
}
function pullStart(r) {
  if (!RS) buildPull(); buildCase(); const { u, isNew } = r.best, t = u.t; if (!PB.chart) { PB.chart = new T.Group(); RS.add(PB.chart) }
  const wow = isWow(t, isNew), lv = wow || (t >= 4 && isNew) || (t >= 5 && chanceOf(t) < 1 / 400) ? 2 : t >= 4 || (isNew && t === 3) ? 1 : 0, sp = lv === 2 ? 1 : clamp(1.5 / Math.max(.5, coolNow()), 1, 1.8);
  Object.assign(PU, { on: true, solid: false, ph: 'drop', t: 0, tt: 0, r, u, T: t, lv, wow, sp, k: 0, st: 0, can: [], col: 0, mix: 0, kick: 0, jolt: 0, fl: 0, rays: .25, open: 0, ringT: 9, last: clock, others: [], cd: lv === 2 ? 11.5 : 10.6, cy: 1.05, hx: 0, frz: 0, up: 1.5, age: 0, pn: 0, ph0: '', done: false, pre: [], more: r.all.filter(e => e !== r.best).slice(0, 9), vault: false, dk: 0, hit: 0, bn: 0, ris: 0, imp: 0, stop: 0, suck: 0, nobox: false, boom: false, em: 0, amb: 0, sh: Math.random() * 99 }); PB.fx.clear(); PB.sil.color.set(0x060914);
  PV.a.copy(PCOL[0][0]); PV.b.copy(PCOL[0][1]); PV.r.copy(PCOL[0][2]);
  const av = PU.av = workerAvatar(r.best.k); av.g.visible = false; av.g.position.set(0, .5, 0); av.g.rotation.y = 0; av.g.scale.setScalar(.4); RS.add(av.g); PU.mats = null; pullCompile(av.g);
  PU.box = PB.case; PB.shards.visible = false; PB.case.visible = PB.safe.visible = false; PU.box.visible = true; PU.box.position.set(0, 7, 0); PU.box.rotation.set(0, -.35, 0); PU.box.scale.setScalar(1); PB.lid.rotation.x = 0; PB.door.rotation.y = 0; PB.wheel.rotation.z = 0; PB.leak.material.color.set('#FFF6D8');
  PB.chart.visible = true; PB.chart.position.set(0, .3, -2.6); PB.chart.scale.setScalar(1); PB.cone.material.opacity = 0; PB.halo.material.opacity = 0; PB.ring.visible = false; PB.conf.visible = PB.coin.visible = PB.stars.visible = PB.moon.visible = PB.beams.visible = false;
  app.classList.add('pulling'); app.classList.toggle('pullbig', lv === 2); const el = $('#pull'); el.hidden = false; el.classList.remove('lit'); el.classList.toggle('big', lv === 2); $('#pword').textContent = ''; $('#pinfo').innerHTML = ''; SFX.whoosh();
}
const PSTEP = k => { const { lv, T: t, wow } = PU; if (lv === 0) return .1; if (wow && k === 5) return .5; if (lv === 1) return k >= t ? .26 : .13; return k >= t ? .62 : k === t - 1 && wow ? .42 : .15 + k * .025 }; // the last step makes you wait
function pullStepUp() {
  const k = ++PU.k, c = PWC[k]; pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c); PU.col = k; PU.mix = 0; PU.jolt = 1; PU.kick = PU.lv === 2 ? .12 + k * .03 : .06; SFX.step(k); PB.leak.material.color.set(c).multiplyScalar(1.5);
  { const g = PU.can[PU.can.length - 1].g, s = PB.chart.scale.x, at = new T.Vector3(PB.chart.position.x + g.position.x * s, PB.chart.position.y + (g.position.y + 1) * s, PB.chart.position.z + .3); PB.fx.sparks(at, c, 3 + k, .35 + k * .04); if (k >= 3) PB.fx.ring(at, c, .5 + k * .12); if (PU.lv) PB.fx.charge(CASEP, c, .3, 4 + k, 2.2) }
  if (k < PU.T || PU.lv < 2) { if (k < PU.T) pullWord(TIERS[k].n, c) } else pullWord('?', c);
}
/* ---- lights out (Mythic and rarer): every rarity has its own scene ----
   beats: moments in seconds, end: when the ground starts to shake, on(i): what a beat does, tick: every frame, x runs 0..1 */
const CASEP = new T.Vector3(0, .8, .3), HOLEP = new T.Vector3(0, 1.75, -.2), CLOCKP = new T.Vector3(0, 1.75, -1.2); // case, black hole, clock
const tall = H => (q, x) => { q.h = H / Math.max(.01, q.s0 + (q.s1 - q.s0) * q.e(x)) }; // a light of fixed height whose width changes
const actLeft = () => PU.A.end + 1.15 - PU.t; // seconds until the end of the dark
const ACT = {
  6: { beats: [.5, 1.05, 1.5, 1.85], end: 2.3, dec: 1.9, on: i => { SFX.heart(i); PB.fx.ring(CASEP, '#FF1F45', 1.8 + i * .7); PB.fx.sparks(CASEP, '#FF3B55', 6 + i * 5, .5 + i * .16); PB.fx.charge(CASEP, '#FF1F45', .42, 12 + i * 5, 3.4); if (i > 1) for (let j = 0; j < i; j++) { const a = rnd(0, 6.28); PB.fx.bolt(CASEP, new T.Vector3(Math.cos(a) * 3.4, 1 + Math.sin(a) * 2.6, 0), '#FF4F6E', .7) } } },
  7: { beats: [.45, .95, 1.45, 2, 2.3, 2.6], end: 3, dec: .75, key: 1, vis: .9, on: i => { // spotlights on a vault, then its bolts shoot back
    if (i < 3) { SFX.clunk(i); const x = [-3.6, 3.6, 0][i]; PB.fx.add({ k: FK.gate, p: fxU.set(x * .62, 3.4, -.8), r: [-.52, .52, 0][i], c: '#FFD98A', s0: 1.15, l: actLeft(), a: .5, h: 4.2, fi: .02, fo: .96, e: 'l' }) } else { SFX.lock(i - 3); const at = [new T.Vector3(-1.25, 1.2, .6), new T.Vector3(1.25, 1.2, .6), new T.Vector3(0, 2.05, .6)][i - 3]; PB.fx.hit(at, '#FFB800', .55, { smoke: 0 }) } } },
  8: { beats: [.5, 1.1, 1.7], end: 2.5, dec: 1.2, on: i => { // a line of light splits the dark, wider with every chord
    SFX.choir(i); if (i === 0) PB.fx.add({ k: FK.gate, p: fxU.set(0, 2.4, -.6), c: '#FFE9A8', s0: .12, s1: 3.4, l: actLeft(), fn: tall(6.5), fi: .04, fo: .97, e: 'i', b: 1.2 }); PB.fx.ring(CASEP, '#FFE9A8', 2.4 + i, { l: .8 }); PB.fx.rise(CASEP, '#FFD24A', 14 + i * 8, 2.2, { v: new T.Vector3(0, 2.4, 0) }) },
    tick: (dt, x) => { if (Math.random() < dt * (14 + x * 40)) PB.fx.add({ k: FK.glow, p: fxU.set(rnd(-4.5, 4.5), rnd(3.5, 5.5), rnd(-1.5, 1.5)), v: fxV.set(rnd(-.3, .3), rnd(-1.6, -.7), 0), c: '#FFF1C0', s0: rnd(.05, .12), l: rnd(1.2, 2), fi: .2, b: 1.5 }) } },
  9: { beats: [.4, 1, 1.6, 2.15], end: 2.6, dec: 1.4, on: i => { // a black hole eats the case and the stars
    SFX.gong(i); if (i === 0) PB.fx.add({ k: FK.hole, p: HOLEP, c: '#8A6BFF', c1: '#FFB36B', s0: .2, s1: 2.5, l: actLeft(), add: 0, fi: .05, fo: .985, e: 'o', b: 1.3 }); PB.fx.ring(HOLEP, '#B7A6FF', 1, { s0: 4.6, s1: .4, l: .6, e: 'i' }) },
    tick: (dt, x) => { for (let i = 0; i < (RM ? 1 : 3); i++) { const a = rnd(0, 6.28), d = rnd(3, 6.5); PB.fx.add({ k: i ? FK.streak : FK.glow, o: i ? 1 : 0, p: fxU.set(Math.cos(a) * d, HOLEP.y + Math.sin(a) * d * .75, rnd(-1, 1)), to: HOLEP.clone(), sw: 2.6, c: ['#FFFFFF', '#B7A6FF', '#FFC58A'][i], s0: i ? .035 : .1, s1: .02, h: 9, l: rnd(.7, 1.2), fi: .3, fo: .95, b: 1.4, e: 'l' }) } PU.suck = clamp((x - .35) / .6, 0, 1) } },
  10: { beats: [.35, .8, 1.2, 1.55, 1.85, 2.1, 2.3, 2.75], end: 3.05, dec: 1.6, on: i => { // a clock runs back, faster and faster, and stops
    if (i < 7) SFX.tick(i); else { SFX.toll(); PB.fx.ring(CLOCKP, '#DCE8F5', 4.6, { l: .9 }); PU.kick = .6 }
    if (i === 0) { for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, big = j % 3 === 0; PB.fx.add({ k: FK.cube, p: fxU.set(CLOCKP.x + Math.sin(a) * 2.45, CLOCKP.y + Math.cos(a) * 2.45, CLOCKP.z), r: -a, c: big ? '#FFFFFF' : '#9FB4D0', s0: .001, s1: big ? .075 : .045, h: big ? 3.6 : 3, l: actLeft() - j * .04, d: j * .04, add: 0, b: 1.3, fo: .97, e: 'o' }) }
      [[1.35, .075, 1, '#CFE4FF'], [2.05, .05, 12, '#FFFFFF']].forEach(([L, w, n, c]) => { const T0 = 2.4, h = w; PB.fx.add({ k: FK.cube, p: CLOCKP, c, s0: h, l: actLeft(), h: L / 2 / h, add: 0, b: 1.4, fi: .05, fo: .97, e: 'l', fn: q => { const y = Math.min(1, q.t / T0), a = n * .62 * 6.283 * (1 - y * y); q.r = -a; q.p.set(CLOCKP.x + Math.sin(a) * L / 2, CLOCKP.y + Math.cos(a) * L / 2, CLOCKP.z + .05) } }) }); PB.fx.add({ k: FK.ring, p: CLOCKP, c: '#9FB4D0', s0: 2.85, s1: 2.85, l: actLeft(), a: .5, fo: .97, fn: q => { q.sd = .5 } }) } } },
  11: { beats: [.4, .95, 1.5, 2.05], end: 2.6, dec: 1.5, on: i => { // somebody unknown buys the whole city: towers shoot up behind the case
    SFX.glitch(); SFX.clunk(i); app.classList.add('glitch'); setTimeout(() => { if (PU.ph === 'dark') app.classList.remove('glitch') }, 160); pullWord(['UNKNOWN BUYER', 'BUYING THE BLOCK', 'BUYING THE CITY', '100% SOLD'][i], i % 2 ? '#22D3FF' : '#FF6BE6');
    for (let j = 0; j < 5; j++) { const k = i * 5 + j, x = ((k * 7) % 20 - 9.5) * .62, H = rnd(1.4, 3.6) + i * .35, w = rnd(.2, .3); PB.fx.add({ k: FK.bar, p: fxU.set(x, -.3, -3 - (k % 3) * .5), c: k % 2 ? '#FF2BD6' : '#22D3FF', s0: w, l: 14, d: j * .05, add: 0, b: .9, fo: .98, fn: q => { const g = easeOutBack(Math.min(1, q.t / .45)) * H; q.h = g / 2 / w; q.p.y = -.4 + g / 2 } }) } } }
};
/* ---- impact frames, the dark shape and the light after it ---- */
const DCOL = ['#FF1F45', '#FFB800', '#FFE9A8', '#6A3DFF', '#CFE4FF', '#FF2BD6'].map(c => new T.Color(c)); // Mythic to ???
const buzz = n => { try { if (!RM && navigator.vibrate) navigator.vibrate(n) } catch (e) { } };
function pullDark() {
  const A = ACT[PU.T]; Object.assign(PU, { ph: 'dark', t: 0, bn: 0, hit: 0, ris: 0, cut: false, A, end: RM ? A.beats[0] + .5 : A.end }); PU.col = PU.T; $('#pword').textContent = ''; darkLast = clock; PU.kick = .3; PU.fl = 0; PB.fx.clear(); SFX.dark(); buzz(60);
  if (PU.T === 7) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.visible = true; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } // a vault stands there when the light comes back
}
function darkBeat() { const i = PU.bn++; PU.hit = Math.min(1.25, .8 + i * .1); PU.jolt = 1; PU.kick = .25 + i * .08; PU.sq = .5; PU.A.on(i); buzz(35 + i * 12) }
function pullDarkEnd() { while (PU.k < PU.T) { const k = ++PU.k; pullCandle(k - 1, TIERS[k].c === '#2B2F3A' ? '#FFD24A' : TIERS[k].c) } PU.can.forEach(c => { c.t = 9 }); if (PU.T === 7 && !PU.vault) { PB.case.visible = false; PU.vault = true; PU.box = PB.safe; PU.box.position.set(0, 0, 0); PU.box.rotation.set(0, 0, 0) } PU.box.visible = true; PU.box.rotation.z = 0; PU.box.position.y = 0; PU.col = PU.T; PB.leak.material.color.set(PWC[PU.T]).multiplyScalar(1.5); PU.dk = 0; PU.hit = 0; PB.shards.visible = false; PU.suck = 0; app.classList.remove('glitch'); if (PU.T === 9) PU.nobox = true }
function pullConfetti(L) {
  const cols = [PWC[PU.T], '#FFFFFF', '#FFD24A', PWC[PU.T], '#7EE33E'], c = new T.Color(); [[PB.conf, [24, 60, 110][L], 1], [PB.coin, [6, 14, 26][L], 0]].forEach(([im, n, cf]) => { im.visible = !RM; im.count = n; im.P.forEach((q, i) => { if (i >= n) return; const a = Math.random() * 6.28, s = rnd(1.5, 5); q.p.set(0, 1.1, -.5); q.v.set((Math.cos(a) < 0 ? -1 : 1) * rnd(1.3, 5.2), rnd(4, 9.5), -Math.abs(Math.sin(a)) * s * .5 - .2); q.r.set(rnd(0, 6), rnd(0, 6), 0); q.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-4, 4)); q.s = rnd(.8, 1.4); if (cf) im.setColorAt(i, c.set(cols[i % 5])) }); if (im.instanceColor) im.instanceColor.needsUpdate = true })
}
const pM = new T.Matrix4(), pQ = new T.Quaternion(), pS = new T.Vector3();
function pullParts(im, dt, cf) { if (!im.visible) return; for (let i = 0; i < im.count; i++) { const q = im.P[i]; q.v.y -= (cf ? 7 : 16) * dt; if (cf) { q.v.x *= 1 - dt * 1.3; q.v.z *= 1 - dt * 1.3; if (q.v.y < -1.7) q.v.y = -1.7 } q.p.addScaledVector(q.v, dt); if (!cf && q.p.y < .06 && Math.hypot(q.p.x, q.p.z) < 2.5 && q.v.y < 0) { q.v.y *= -.45; q.p.y = .06; q.v.x *= .6; q.v.z *= .6 } q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; pM.compose(q.p, pQ.setFromEuler(q.r), pS.setScalar(q.s)); im.setMatrixAt(i, pM) } im.instanceMatrix.needsUpdate = true }
function silhouette(av, on) { if (av.face) av.face.visible = !on; if (on) { PU.mats = []; av.g.traverse(o => { if (o.isMesh) { PU.mats.push([o, o.material]); o.material = PB.sil } }) } else if (PU.mats) { PU.mats.forEach(([o, m]) => { o.material = m }); PU.mats = null } }
const EMT = t => RM ? .9 : t >= 10 ? 4 : t >= 8 ? 3.6 : 3.2; // seconds the worker needs to come out of the dark
function pullEmerge() { // the screen stays black. Slowly an outline, then a figure, then a face, and letter by letter the rarity
  const { T: t, av } = PU, c = PWC[t], n = TIERS[t].n; Object.assign(PU, { ph: 'sil', t: 0, boom: false, em: 0, fl: 0, kick: 0, dk: 1, hit: 0, cd: 9 * (RC.aspect < 1 ? 1 + (1 - RC.aspect) * .75 : 1), up: -.35, cy: 1.35 }); if (t !== 11) PB.fx.clear(); av.g.visible = true; av.g.position.set(0, 0, .1); av.g.scale.setScalar(1); stopAct(av); playAct(av, 'power', { full: true, loop: 9, fade: .01 });
  const w = $('#pword'); w.style.color = c; w.classList.remove('pop', 'fin'); w.classList.add('slow'); const d = EMT(t) * .72 / Math.max(3, n.length); w.innerHTML = [...n].map((x, i) => `<i style="animation-delay:${(.35 + i * d).toFixed(2)}s">${x}</i>`).join(''); SFX.emerge(EMT(t)); buzz([20, 300, 20, 300, 30, 250, 40]); if (t === 9) { PB.stars.visible = PB.moon.visible = true; PB.moon.position.set(9, -7, -16) }
}
function pullBoom() { PU.boom = true; const w = $('#pword'); w.classList.remove('slow'); w.textContent = ''; SFX.boom(); SFX.burst(PU.T); buzz(260); if (PU.T !== 11) PB.fx.clear(); if (RM) { pullLit(); return } PU.imp = .14; silhouette(PU.av, true) }
function pullOpen() { // the case bursts open
  if (PU.wow) { pullEmerge(); return }
  const { T: t, lv, av } = PU, c = PWC[t]; PU.t = 0; PU.fl = RM ? .15 : [.2, .3, .45][lv]; PU.ringT = 0; PB.ring.visible = true; PU.kick = [.22, .42, .7][lv]; av.g.visible = true; SFX.burst(t); PB.fx.hit(CASEP, c, [.6, .95, 1.35][lv], { ground: 0, sc: 0x6D7488 });
  if (lv === 2) { PU.ph = 'sil'; silhouette(av, true); pullWord('?', c) } else pullLit()
}
function pullLit() { // light on: here is your new worker
  const { T: t, lv, av, r, u } = PU, m = r.best.m, TT = TIERS[t]; silhouette(av, false); PU.ph = 'hero'; PU.t = 0; PU.land = false; PU.y0 = av.g.position.y; PU.imp = 0; PU.boom = false; if (lv === 2) { $('#pword').classList.remove('slow'); PU.fl = RM ? .15 : .4; PU.kick = PU.wow ? 1 : .5; PU.ringT = 0; PU.stop = RM ? 0 : .09; SFX.fan(); if (t !== 11) app.classList.remove('glitch'); PB.fx.hit(new T.Vector3(0, 1.1, -.4), PWC[t], PU.wow ? 1.7 : 1.1, { smoke: 0 }); if (PU.wow) { const at = new T.Vector3(0, 1.1, -.6); PB.fx.ring(at, '#FFFFFF', 5.5, { d: .06, l: .6 }); PB.fx.ring(new T.Vector3(0, .05, 0), PWC[t], 7, { o: 2, l: .8 }); if (t === 9) ['#B7A6FF', '#FFB36B', '#FFFFFF'].forEach((c, i) => PB.fx.ring(at, c, 6 + i, { d: .06 * i, l: .8 })) } if (t === 8) PB.beams.visible = true; if (t === 11) { app.classList.add('glitch'); SFX.glitch() } } SFX.pling(t); pullConfetti(lv);
  pullWord(TT.n, PWC[t], true); const odds = u.season === 99 ? 'Fusion' : t >= 3 ? '1 in ' + fmt(DEN[t]) : '';
  $('#pinfo').innerHTML = `<strong>${esc(u.name)}</strong><span class="ln"><b>+$${fmt(u.inc * MUT[m].m)}/s</b>${m ? `<i class="mu m${m}">${MUT[m].n} ×${MUT[m].m}</i>` : ''}${r.best.isNew ? '<i class="nw">NEW</i>' : ''}${r.best.sold ? '<i class="mu">Sold +$' + fmt(r.best.sold) + '</i>' : ''}${odds ? `<em>${odds}</em>` : ''}</span>`; $('#pull').classList.add('lit');
  if (t === 10) { app.classList.add('timestop'); PU.frz = .9 }
  // more workers from the same deal line up on both sides
  PU.pre.forEach((a, i) => { if (i >= PU.more.length) dropAvatar(a) }); PU.more.forEach((e, i) => { const a = PU.pre[i] || workerAvatar(e.k), row = i < 4 ? 0 : 1, j = row ? i - 4 : i, sd = j % 2 ? 1 : -1, n = j >> 1, wide = RC.aspect > 1.1; a.g.position.set(sd * (wide ? 2.5 + n * 1.75 + row * .8 : 1.25 + n * 1.1), row ? .7 : -.28, row ? -2.6 : -1.1); a.g.rotation.y = -sd * .22; a.g.scale.setScalar(.001); RS.add(a.g); const c = new T.Color(TIERS[e.u.t].c), d = new T.Mesh(geoCyl(.62, .66, .1, 24), new T.MeshBasicMaterial({ color: c.multiplyScalar(1.1), toneMapped: false })); d.position.copy(a.g.position); d.position.y -= .06; RS.add(d); const tg = tagSprite(e.sold ? 'Sold +$' + fmt(e.sold) : e.u.name + (e.m ? ' · ' + MUT[e.m].n : ''), TIERS[e.u.t].c, 2.1); tg.position.set(a.g.position.x, a.g.position.y + (wide ? 2.35 : 2.1), a.g.position.z); tg.visible = false; RS.add(tg); PU.others.push({ a, d, tg, t: -.1 - i * .07 }) }); PU.pre = []; PU.more = [];
}
function pullEnd(quick) {
  const { r, u, av, T: t } = PU; if (!PU.on) return; crumb(''); PB.fx.clear(); PU.nobox = false; PU.pre.forEach(a => dropAvatar(a)); PU.pre = []; PU.dk = PU.hit = 0; PB.hemi.intensity = 1.9; PB.key.intensity = 2.6; PB.rim.intensity = 3; PB.shards.visible = PB.veil.visible = false; PB.chart.visible = true; silhouette(av, false); PU.on = false; PU.ph = ''; app.classList.remove('pullbig', 'timestop', 'glitch'); $('#pull').classList.remove('lit'); $('#pull').hidden = true; clearTimeout(PU.hud); PU.hud = setTimeout(() => { if (!PU.on) app.classList.remove('pulling') }, quick ? 450 : 60);
  RS.remove(av.g); PU.can.forEach(c => { PB.chart.remove(c.g); c.m.dispose() }); PU.can = []; PU.others.forEach(o => { RS.remove(o.a.g); RS.remove(o.d); RS.remove(o.tg); o.d.material.dispose(); o.tg.material.map.dispose(); o.tg.material.dispose(); dropAvatar(o.a) }); PU.others = []; stopAct(av); av.g.scale.setScalar(1); av.g.rotation.set(0, 0, 0);
  if (curFloor || cine) { dropAvatar(av); releaseDesk(r.deskI) } else jumpOut(r, av);
  if (r.item) itemGot(r.item, true); pullAfter(u); if (PU.q.length && !cine && !cur) pullStart(PU.q.shift()); else { PU.q.forEach(x => releaseDesk(x.deskI)); PU.q.length = 0 }
}
// what the city sees after a very rare worker
function pullAfter(u) {
  if (u.t < 7) return; showBan(u); if (u.t === 8) divineFx(); if (u.t === 9) cosmicFx(new T.Vector3(P.x, 6, P.z)); if (u.t === 11) updStatue(); teamReact('cheer', 2.4); playersReact(); if (!cine && pAv && P.ground && Math.hypot(P.vx, P.vz) < 1) { playAct(pAv, 'cheer', { full: true }); pAv.A.act.emote = true }
}
// a tap: first shows the worker at once, then closes. true = the stage is free again
function pullTap() {
  if (!PU.on) return true; if (PU.ph === 'hero') { if (PU.t > (PU.lv === 2 ? .5 : .1)) { pullEnd(true); return !PU.on } return false } if (PU.ph === 'out') { pullEnd(true); return !PU.on }
  if (PU.ph === 'sil') { if (PU.t > .15 && !PU.boom) PU.wow ? pullBoom() : pullLit(); return false } if (PU.ph === 'dark') { if (PU.t < .7) return false; pullDarkEnd(); pullOpen(); return false }
  if (PU.wow) { while (PU.k < 5) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; PU.box.rotation.z = 0; pullDark(); return false } while (PU.k < PU.T) pullStepUp(); PU.can.forEach(c => { c.t = 9 }); PU.box.position.y = 0; pullOpen(); if (PU.ph === 'sil') pullLit(); return false
}
// what floats around the new worker while the name is shown: quiet, and different for every rarity
function pullAmb(dt, t, lv) {
  if (lv === 0 || dt <= 0 || PU.t < .3) return; PU.amb -= dt; if (PU.amb > 0) return; const f = PB.fx, c = PWC[t], a = rnd(0, 6.28), at = fxU.set(Math.cos(a) * rnd(1, 2.2), rnd(0, .4), Math.sin(a) * rnd(.4, 1.6)); PU.amb = RM ? .3 : [.2, .2, .2, .2, .12, .08, .06, .07, .05, .05, .09, .05][t];
  if (t === 6 && Math.random() < .12) { const x = rnd(-2.6, 2.6); f.bolt(new T.Vector3(x, 4.6, -1.5), new T.Vector3(x + rnd(-.8, .8), 0, -1.2), '#FF5B78', .6); f.sparks(new T.Vector3(x, .1, -1.2), '#FF5B78', 6, .4); return }
  if (t === 8) { f.add({ k: FK.glow, p: fxU.set(rnd(-4, 4), rnd(3.5, 5), rnd(-2, 1)), v: fxV.set(rnd(-.4, .4), rnd(-1.5, -.7), 0), c: '#FFF1C0', s0: rnd(.05, .13), l: 2, fi: .2, b: 1.5 }); return }
  if (t === 9) { f.add({ k: FK.glow, p: at, c: a > 3 ? '#B7A6FF' : '#FFC58A', s0: rnd(.06, .13), s1: .03, l: 1.6, fi: .2, b: 1.6, sw: 0, fn: (q, x) => { const b = a + x * 5; q.p.set(Math.cos(b) * 1.7, .4 + x * 2.2, .4 + Math.sin(b) * 1.1) } }); return }
  if (t === 10) { const j = Math.floor(rnd(0, 12)) * Math.PI / 6; f.add({ k: FK.cube, p: fxV.set(CLOCKP.x + Math.sin(j) * 2.5, CLOCKP.y + Math.cos(j) * 2.5, CLOCKP.z), r: -j, c: '#DCE8F5', s0: .06, h: 3.4, l: .9, fi: .3, add: 0, b: 1.3 }); return }
  if (t === 11) { f.add({ k: FK.cube, p: at, v: fxV.set(0, rnd(1, 2.6), 0), c: a > 3 ? '#FF2BD6' : '#22D3FF', s0: rnd(.05, .12), s1: .02, l: 1.4, r: a, vr: 2, add: 0, b: 1.4 }); return }
  f.add({ k: t >= 6 ? FK.streak : FK.glow, o: t >= 6 ? 1 : 0, p: at, v: fxV.set(rnd(-.2, .2), rnd(1.4, 3.2), 0), c, s0: t >= 6 ? .03 : rnd(.06, .13), s1: .02, h: 10, l: rnd(.7, 1.2), fi: .2, b: 1.5 })
}
const emgR = () => PU.ph === 'sil' && PU.wow;
function updPull(dt0) {
  if (!PU.on) return; let dt = dt0; if (PU.imp > 0) PU.imp = Math.max(0, PU.imp - dt0); if (PU.stop > 0) { PU.stop -= dt0; dt = 0 } if (PU.frz > 0 && PU.ph === 'hero' && PU.t > .35) { PU.frz -= dt0; dt = 0 } dt *= PU.ph === 'hero' || PU.ph === 'sil' ? 1 : PU.ph === 'dark' ? 1.2 : PU.sp; PU.t += dt; PU.tt += dt; PU.age += dt0; if (PU.age > 30) { oops('reveal', new Error('stuck in ' + PU.ph + ' tier ' + PU.T)); return } if (PU.pre.length < PU.more.length && PU.ph !== 'drop' && ++PU.pn % 4 === 0) PU.pre.push(workerAvatar(PU.more[PU.pre.length].k)); // the others of a multi deal: one at a time
  const { av, T: t, lv, box } = PU, big = lv === 2; if (PU.ph !== PU.ph0) { PU.ph0 = PU.ph; crumb('reveal ' + PU.ph + ' T' + t) }
  if (PU.ph === 'drop') { // falls in, squashes, rattles
    const d = .3, p = Math.min(1, PU.t / d); box.position.y = 6.5 * (1 - p * p); if (p >= 1 && !PU.done) { PU.done = true; SFX.drop(); PU.kick = .16; PU.sq = 1; PU.ringT = .35 } const w = big ? .55 : .1; if (p >= 1) { const q = PU.t - d; box.rotation.z = Math.sin(q * 55) * .05 * (big ? 1 : .5); if (big && PU.t - dt < d + .15 && PU.t >= d + .15) SFX.rattle() } if (PU.t > d + w) { PU.ph = 'climb'; PU.t = 0; PU.st = 0; box.rotation.z = 0; pullStepUp() }
  } else if (PU.ph === 'climb') { const need = PSTEP(PU.k); PU.st += dt; const wait = PU.k >= t; if (wait && big) { box.rotation.z = Math.sin(PU.tt * 60) * .035 * (PU.st / need); box.position.y = Math.abs(Math.sin(PU.tt * 26)) * .05; if (PU.st < .02 + dt) SFX.riser() } if (PU.st > need) { PU.st = 0; box.rotation.z = 0; if (PU.wow && PU.k === 5) pullDark(); else if (PU.k < t) pullStepUp(); else pullOpen() }
  } else if (PU.ph === 'dark') { const A = PU.A, q = (PU.t - PU.end) / (RM ? .3 : .75);
    if (q < 0) { if (PU.bn < A.beats.length && PU.t >= A.beats[PU.bn]) darkBeat(); if (A.tick) A.tick(dt, PU.t / A.end) }
    else if (q < 1) { if (!PU.ris) { PU.ris = 1; SFX.quake(); buzz([40, 30, 60, 20, 90, 20, 200]); PB.fx.charge(t === 9 ? HOLEP : CASEP, PWC[t], .7, RM ? 10 : 46, 4.6) } if (A.tick) A.tick(dt, 1); PU.kick = .35 + q * .5; PU.hit = .55 + q * .7; PU.jolt = Math.max(PU.jolt, q * .8); box.rotation.z = Math.sin(PU.tt * 70) * .06 * (.4 + q); box.position.y = Math.abs(Math.sin(PU.tt * 31)) * .16 * q; box.position.x = Math.sin(PU.tt * 53) * .06 * q }
    else if (!PU.cut) { PU.cut = true; PU.hit = 0; PU.kick = 0; PU.jolt = 0; box.visible = false; box.position.x = 0; PB.fx.m.visible = false; $('#pword').textContent = '' } // one breath of nothing
    else if (PU.t - PU.end > (RM ? .3 : .75) + .3 && (pullRdy || PU.t - PU.end > 5)) { pullDarkEnd(); pullOpen() }
  } else if (PU.ph === 'sil' && PU.wow) { // out of the dark: light creeps over the outline first, then over the whole worker; mist and embers in the colour of the rarity
    const x = PU.em = Math.min(1, PU.t / EMT(t)); if (PU.boom) { if (PU.imp <= 0) pullLit() } else {
      if (Math.random() < dt * 9) { const a = rnd(0, 6.28); PB.fx.add({ k: FK.smoke, p: fxU.set(Math.cos(a) * rnd(.6, 2.6), rnd(-.1, .15), Math.sin(a) * 1.4), v: fxV.set(rnd(-.25, .25), rnd(.05, .2), 0), c: PWC[t], s0: .7, s1: rnd(1.3, 1.9), l: 2.2, a: .13 + x * .1, add: 1, fi: .35, fo: .5, r: a, vr: rnd(-.2, .2), e: 'l' }) }
      if (Math.random() < dt * (6 + x * 34)) { const a = rnd(0, 6.28); PB.fx.add({ k: x > .6 && a > 4 ? FK.streak : FK.glow, o: x > .6 && a > 4 ? 1 : 0, p: fxU.set(Math.cos(a) * rnd(.9, 2.6), rnd(-.1, .3), Math.sin(a) * 1.3), v: fxV.set(rnd(-.15, .15), rnd(.5, 1.2) + x * 2.4, 0), c: PWC[t], s0: rnd(.04, .1), s1: .02, h: 9, l: rnd(1, 1.8), fi: .2, b: 1.5 }) }
      if (x > .55) PU.kick = Math.max(PU.kick, (x - .55) * .75); PU.hit = .04 + x * x * .62; av.g.rotation.y = -.5 + x * .5; if (x >= 1) pullBoom()
    } animAvatar(av, Math.max(dt, .0001), 'idle', 0, 0)
  } else if (PU.ph === 'sil') { const p = Math.min(1, PU.t / 1.15), e = 1 - Math.pow(1 - p, 3); av.g.position.set(0, .25 + e * .75, .1); av.g.scale.setScalar(.35 + .65 * Math.min(1, e * 1.3)); av.g.rotation.y = (1 - e) * -7.2; animAvatar(av, dt, 'air', 0, 2); if (p >= 1 && (pullRdy || PU.t > 4)) pullLit() }
  else if (PU.ph === 'hero') {
    const d = big ? .3 : .42, p = Math.min(1, PU.t / d), y0 = big ? PU.y0 : .45; av.g.position.set(0, lerp(y0, 0, p * p) + Math.sin(p * Math.PI) * (big ? .2 : .75), lerp(.1, .55, p)); av.g.scale.setScalar(big ? 1 : lerp(.4, 1, easeOutBack(Math.min(1, p * 1.2)))); if (!big) av.g.rotation.y = (1 - p) * -6.28; else av.g.rotation.y = 0;
    if (p >= 1 && !PU.land) { PU.land = true; PU.kick = big ? .3 : .08; av.squash = .24; PU.ringT = big ? 0 : .3; av.mood = 'happy'; av.moodT = 9; SFX.land(); PB.fx.smoke(new T.Vector3(0, .1, .5), 0xB9C4D8, big ? 9 : 5, big ? .9 : .6, { a: .4 }); if (lv) PB.fx.ring(new T.Vector3(0, .06, .5), PWC[t], 1.8 + lv * .7, { o: 2 }); playAct(av, t >= 6 ? 'raise' : t >= 3 ? 'cheer' : 'wave', { full: t >= 3, sp: 1.15, from: t >= 3 ? 0 : .25, loop: big ? 9 : 0 }) }
    animAvatar(av, Math.max(dt, .0001), PU.land ? 'idle' : 'air', 0, p < .5 ? 5 : -8);
    pullAmb(dt, t, lv); const hold = (big ? (t >= 7 ? 4 : 3) : lv === 1 ? 1.35 : PU.r.best.isNew ? 1.25 : .8) + PU.others.length * .1; if (PU.t > hold / (big ? 1 : PU.sp)) { PU.ph = 'out'; PU.t = 0; stopAct(av); SFX.jump() }
  } else if (PU.ph === 'out') { const p = Math.min(1, PU.t / .3); av.g.position.y = p * p * 7; av.g.scale.set(1 - p * .15, 1 + p * .3, 1 - p * .15); animAvatar(av, dt, 'air', 0, 6); if (p >= 1) { pullEnd(false); return } }
  // the stage itself
  const lit = PU.ph === 'hero' || PU.ph === 'out', sil = PU.ph === 'sil', C = PCOL[PU.col], f = 1 - Math.exp(-dt0 * 9); if (t === 11 && (lit || sil)) { PV.a.setHSL((clock * .5) % 1, .9, .2); PV.r.setHSL((clock * .5 + .4) % 1, 1, .48) } else { PV.a.lerp(C[0], f); PV.r.lerp(C[2], f) } PV.b.lerp(C[1], f); if (PU.ph === 'dark') PV.r.copy(DCOL[Math.max(0, PU.col - 6)]);
  const al = PU.ph === 'out' ? 1 - PU.t / .3 : Math.min(1, PU.tt / .18); PU.alpha = al * (big ? 1 : .86); PU.solid = big && al >= 1; PU.fl = Math.max(0, PU.fl - dt0 * 3.2); PU.rays = lerp(PU.rays, lit ? 1 : emgR() ? .3 : sil ? 1.5 : .15 + (PU.k / 11) * .7, f); PU.jolt = Math.max(0, PU.jolt - dt0 * 5); PU.sq = Math.max(0, (PU.sq || 0) - dt0 * 5);
  const U = PB.bg.uniforms; U.a.value.copy(PV.a); U.b.value.copy(PV.b); U.ray.value.copy(PV.r); U.t.value += dt * (sil ? 3 : 1); U.al.value = PU.alpha; U.rays.value = PU.rays; U.asp.value = RC.aspect; U.fl.value = PU.fl; const dark = PU.ph === 'dark', emg = sil && PU.wow, ex = emg ? PU.em : 0; PU.dk = dark || emg ? Math.min(1, PU.dk + dt0 * 14) : Math.max(0, PU.dk - dt0 * 9); const lx = 1 - PU.dk * .985; const A = dark ? PU.A : null, im = PU.imp > .07 ? 1 : PU.imp > 0 ? 2 : 0; U.imp.value = im; U.ln.value = PU.wow && PU.ph === 'hero' ? Math.max(0, 1 - PU.t * 1.1) : 0; if (im) PB.sil.color.setScalar(im === 1 ? 3 : .004); else PB.sil.color.set(0x060914); if (dark && !PU.ris) PU.hit = Math.max(.1 * Math.min(1, PU.bn), PU.hit - dt0 * A.dec); U.dk.value = PU.dk; U.hit.value = PU.hit; PB.hemi.intensity = 1.9 * lx; PB.key.intensity = 2.6 * lx + (A && A.key ? PU.hit * 2.2 : 0); PB.rim.intensity = 3 * lx + (dark ? PU.hit * 5 : 0); if (emg) { PB.hemi.intensity = .03 + ex * ex * .5; PB.key.intensity = Math.pow(ex, 3) * 1.6; PB.rim.intensity = 16 * Math.min(1, ex * 2.4) * (1 - ex * .55) } PB.rim.color.copy(PV.r); PB.rm.color.copy(PV.r).multiplyScalar((.9 + PU.jolt * .9) * lx + (dark ? PU.hit * .3 : 0) + ex * .22); if (dark) { PB.leak.material.color.copy(PV.r).multiplyScalar(PU.bn ? .1 + PU.hit * 1.7 : 0); PB.sm.color.copy(PV.r).multiplyScalar(Math.min(1.3, PU.hit * 1.1)); PB.shards.children.forEach((m, i) => { m.scale.set(m.userData.w * (.5 + PU.hit), .55 + PU.hit * .5, 1); m.rotation.z += dt0 * (i % 2 ? .12 : -.12) * (PU.ris ? 3 : 1) }) }
  // case: opens a little more with every candle, then bursts
  const op = lit || sil ? 1 : (PU.k / 11) * .16 + PU.jolt * (dark ? .16 : .09); PU.open = lit || sil ? lerp(PU.open, 1, 1 - Math.exp(-dt0 * 16)) : op; PB.lid.rotation.x = -PU.open * 2.1; if (PU.vault) { PB.wheel.rotation.z += dt * (sil || lit ? 0 : 2 + PU.k); PB.door.rotation.y = lit || sil ? -PU.open * 2 : -PU.jolt * .06 }
  const bs = 1 + PU.jolt * .07 - PU.sq * .0; { const k = 1 - PU.suck; box.scale.set((bs + PU.sq * .14) * k, (bs - PU.sq * .24) * k * (1 + PU.suck * .8), (bs + PU.sq * .14) * k); if (PU.suck) { box.position.y = lerp(0, HOLEP.y, PU.suck * PU.suck); box.rotation.z = PU.suck * 5 } } if (emg) box.position.z = -1.5; if (lit) { box.position.z = lerp(box.position.z, -1.5, f); box.position.y = lerp(box.position.y, 0, f) }
  PB.leak.scale.y = 1 + PU.jolt * 2; PB.cone.material.color.copy(PV.r); PB.cone.material.opacity = (lit ? .25 : sil ? .55 : .1 + PU.k * .035) * (PU.ph === 'drop' ? 0 : 1) * al * (1 - PU.dk); PB.cone.position.z = box.position.z; PB.halo.material.color.copy(PV.r); PB.halo.material.opacity = (lit ? .5 : sil ? .85 : .12) * al * (1 - PU.dk) + (dark ? Math.min(.95, PU.hit * .8) : 0) + ex * ex * .55; PB.shade.material.opacity = av.g.visible ? clamp(1 - av.g.position.y / 3, .15, .9) : PU.ph === 'drop' ? PU.t : .9;
  if (PU.ringT < 1) { PU.ringT += dt0 * 1.9; const q = Math.min(1, PU.ringT), e = 1 - Math.pow(1 - q, 2); PB.ring.visible = true; PB.ring.scale.setScalar(.6 + e * 4.2); PB.ring.material.color.copy(PV.r); PB.ring.material.opacity = 1 - q } else PB.ring.visible = false;
  // chart: stays centred while it grows; behind the worker it becomes the backdrop
  const n = Math.max(1, PU.k), fit = Math.min(1, 7 / (n * .86 + 1), 2.9 / (n * .46 + 1.5)), cs = lerp(PB.chart.scale.x, fit * (RC.aspect < 1 ? .62 : 1), f); PB.chart.scale.setScalar(cs); PB.chart.position.x = lerp(PB.chart.position.x, -(n - 1) * .43 * cs, f); PB.chart.position.y = lerp(PB.chart.position.y, lit || sil ? .1 : 1.35, f); PB.chart.position.z = lerp(PB.chart.position.z, lit || sil ? -4.6 : -1.9, f);
  PU.can.forEach(c => { c.t += dt * 6; c.g.scale.y = Math.max(.001, c.t < 1 ? easeOutBack(c.t) : 1); c.m.opacity = (lit ? (PU.others.length ? .18 : .5) : sil ? .3 : 1) * al * (1 - PU.dk) }); PB.stage.forEach(o => { o.visible = al > .5 && !im }); PU.box.visible = al > .5 && !(dark && PU.cut) && !im && !emg && !PU.nobox && PU.suck < .98; PB.chart.visible = !dark && !im && !emg; PB.cone.visible = PB.halo.visible = PB.shade.visible = !im; if (im) PB.ring.visible = false; PB.veil.visible = PU.dk > .01; PB.veil.material.uniforms.o.value = emg ? (im ? 0 : 1 - Math.pow(ex, .9) * .8) : PU.dk * (dark ? 1 - Math.min(A.vis || .62, PU.hit * (A.vis ? .85 : .55)) : 1); if (PU.ph === 'out' && al < .6) PB.conf.visible = PB.coin.visible = false; if (PU.ph === 'out') $('#pbox').style.opacity = al; else if (PU.t < .1) $('#pbox').style.opacity = 1;
  PU.others.forEach(o => { o.t += dt; if (o.t > 0) { const p = Math.min(1, o.t / .3); o.a.g.scale.setScalar(Math.max(.001, easeOutBack(p) * .62) * (PU.ph === 'out' ? al : 1)); o.tg.visible = p >= 1 && PU.ph !== 'out'; if (!o.w) { o.w = 1; SFX.click(); o.a.mood = 'happy'; o.a.moodT = 4; playAct(o.a, 'wave', { from: .25 }) } } o.d.visible = o.t > 0 && al > .5; animAvatar(o.a, Math.max(dt, .0001), 'idle', 0, 0) });
  pullParts(PB.conf, dt, true); pullParts(PB.coin, dt, false); if (PB.moon.visible && !emgR()) { PB.moon.position.y = lerp(PB.moon.position.y, 5.5, dt * 1.4); PB.moon.rotation.y += dt * .2; PB.stars.rotation.z += dt * .02 } if (PB.beams.visible) PB.beams.children.forEach((b, i) => { b.material.opacity = (lit ? .5 : 1) * (.13 + Math.sin(clock * 2 + i) * .07) * al });
  PB.fx.update(PU.frz > 0 && dt === 0 ? 0 : im ? 0 : PU.stop > 0 ? dt0 * .25 : dt0); if (dark && PU.cut) PB.fx.m.visible = false; if (im) PB.fx.m.visible = false;
  // camera: creeps in while the chart climbs; for the big ones close and low at the reveal, then it pulls back; drifts around the worker
  const port = RC.aspect < 1 ? 1 + (1 - RC.aspect) * .75 : 1, near = PU.wow && lit && PU.t < .95, wantD = (dark ? 9.6 - Math.min(1.6, PU.bn * .3) - PU.ris * .5 : sil ? (PU.wow ? 8.6 - PU.em * 2.2 : 10) : near ? 6 : lit ? (PU.others.length ? 11.6 : 9.5) : 10.6 - PU.k * .1) * port, wantY = near ? 1.45 : lit ? 1.3 : sil ? (PU.wow ? 1.35 : 1.75) : dark ? 1.5 : 1.3 + PU.k * .04, wantU = near ? -.55 : sil && PU.wow ? -.45 : lit ? .7 : 1.5;
  PU.up = lerp(PU.up === undefined ? 1.5 : PU.up, wantU, 1 - Math.exp(-dt0 * 6)); PU.cd = lerp(PU.cd, wantD, 1 - Math.exp(-dt0 * (sil ? 3 : 6))); PU.cy = lerp(PU.cy, wantY, 1 - Math.exp(-dt0 * 5));
  const a = (lit ? (near ? .22 - PU.t * .3 : Math.sin(PU.t * .55) * .16) : sil && PU.wow ? .3 - PU.em * .22 : big ? -.22 + PU.tt * .05 : -.12); RC.position.set(Math.sin(a) * PU.cd, Math.max(.25, PU.cy + PU.up), Math.cos(a) * PU.cd); RC.lookAt(0, PU.cy, 0);
  PU.kick = Math.max(0, PU.kick - dt0 * 1.3); if (!RM && PU.kick > 0 && !im) { const k = Math.min(1, PU.kick), q = k * k, n = (PU.sh += dt0 * 14); RC.position.x += vnoise(n, 1) * q * .4; RC.position.y += vnoise(n, 2) * q * .3; RC.rotateZ(vnoise(n, 3) * q * .1); RC.rotateX(vnoise(n, 4) * q * .02) }
}

/* ================= SUBWAY: real stairs into the ground, a station, a train and a short film for every ride ================= */
const WELL = { w: 2.7, z0: -.2, z1: -4.9, d: 3.7 }; // stairwell in entrance coordinates (front at z 0, stairs go down to -z)
function buildSubway(g) {
  const iron = mat(0x1F5D43, { metalness: .4, roughness: .45 }), gold = mat(0xFFC928, { metalness: .8, roughness: .3 }), stone = mat(0xD8D2C6, { roughness: .8 }), W = WELL, hw = W.w / 2, L = W.z0 - W.z1, n = 10;
  // the hole is drawn before the ground: first the inside, then an invisible lid that only fills the depth buffer, so the ground skips it
  const B = new Batch(), tile = mat(0xEAF2F0, { roughness: .35 }), tread = mat(0x8A919C, { roughness: .8 }), glow = mat(0xFFF0C8, { emissive: 0xFFE2A0, emissiveIntensity: 1.5 }), band = mat(0x1E8A5A, { roughness: .4 });
  for (let i = 0; i < n; i++) { const z = W.z0 - (i + .5) * L / n, y = -(i + 1) * W.d / n; B.box(W.w, .12, L / n + .02, tread, 0, y, z, { sharp: true }); B.box(W.w, .06, .07, gold, 0, y + .1, z + L / n / 2 - .04, { sharp: true }); B.box(W.w, W.d / n + .04, .04, mat(0x5E6570), 0, y - W.d / n, z - L / n / 2, { sharp: true }) }
  [-1, 1].forEach(k => { B.box(.1, W.d + 1.5, L + .1, tile, k * (hw + .05), -W.d - 1.5, (W.z0 + W.z1) / 2, { sharp: true }); B.box(.06, .3, L, band, k * hw, -.75, (W.z0 + W.z1) / 2, { sharp: true }); B.box(.07, .1, L - .6, glow, k * (hw - .02), -1.05, (W.z0 + W.z1) / 2, { sharp: true }) });
  B.box(W.w, W.d + 1.5, .1, tile, 0, -W.d - 1.5, W.z1 - .05, { sharp: true }); B.box(W.w, .1, .8, glow, 0, -W.d + 2.1, W.z1 + .1, { sharp: true }); B.box(W.w + .2, .1, L, tread, 0, -W.d - 1.5, (W.z0 + W.z1) / 2, { sharp: true });
  const inn = new T.Group(); B.done(inn, false); inn.children.forEach(m => { m.renderOrder = -4; m.receiveShadow = false }); g.add(inn);
  const lid2 = new T.Mesh(new T.PlaneGeometry(W.w, L), new T.MeshBasicMaterial({ colorWrite: false })); lid2.rotation.x = -Math.PI / 2; lid2.position.set(0, .035, (W.z0 + W.z1) / 2); lid2.renderOrder = -2; g.add(lid2);
  // stone kerb, railing, two lamp posts and the sign over the stairs
  const K = new Batch(); [-1, 1].forEach(k => { K.box(.3, .34, L + .5, stone, k * (hw + .16), 0, (W.z0 + W.z1) / 2 - .1, { sharp: true }); K.box(.12, .1, L + .3, iron, k * (hw + .16), 1.22, (W.z0 + W.z1) / 2 - .1); K.box(.1, .06, L + .2, iron, k * (hw + .16), .62, (W.z0 + W.z1) / 2 - .1, { sharp: true }); for (let i = 0; i <= 9; i++) K.box(.06, .95, .06, iron, k * (hw + .16), .32, W.z0 - i * L / 9, { sharp: true }) });
  K.box(W.w + .6, .34, .3, stone, 0, 0, W.z1 - .2, { sharp: true }); K.box(W.w + .5, .1, .12, iron, 0, 1.22, W.z1 - .2); K.box(W.w + .4, .06, .1, iron, 0, .62, W.z1 - .2, { sharp: true }); for (let i = 0; i <= 6; i++) K.box(.06, .95, .06, iron, -hw + i * W.w / 6, .32, W.z1 - .2, { sharp: true });
  [-1, 1].forEach(k => { K.add(geoCyl(.1, .13, 4.3, 12), iron, k * (hw + .2), 2.15, W.z0 + .15); K.add(geoCyl(.24, .28, .3, 12), iron, k * (hw + .2), .15, W.z0 + .15); K.add(geoCyl(.2, .1, .16, 12), iron, k * (hw + .2), 4.32, W.z0 + .15) }); K.box(W.w + .5, .1, .12, iron, 0, 4.02, W.z0 + .15); K.done(g);
  const gm = mat(0x9BFFB4, { emissive: 0x3BFF6A, emissiveIntensity: .9 }); [-1, 1].forEach(k => mesh(new T.SphereGeometry(.32, 16, 12), gm, k * (hw + .2), 4.68, W.z0 + .15, g));
  const sm = signMat(signTex('SUBWAY', '#0E6B3A', '#fff', 512, 128)); [[.24, 0], [.06, Math.PI]].forEach(([z, r]) => { const s = mesh(new T.PlaneGeometry(2.7, .68), sm, 0, 3.66, W.z0 + z, g, { noCast: true }); s.rotation.y = r }); part(2.74, .72, .14, iron, 0, 3.3, W.z0 + .15, g, { sharp: true }); [-1, 1].forEach(k => { const s = mesh(new T.PlaneGeometry(2.4, .6), sm, k * (hw + .25), .82, (W.z0 + W.z1) / 2, g, { noCast: true }); s.rotation.y = k * Math.PI / 2 });
}
/* ---------- the station: its own scene ---------- */
let MS = null, MC2 = null; const MT = {};
const CAR = { L: 17, w: 4.6, h: 4.5, door: 2.5, dx: [-4.4, 4.4], z: -4.9 }; // one car; its doors are at x -4.4 and 4.4, the floor is level with the platform
function stationTex(name, sub) { return ctex(1024, 160, g => { g.fillStyle = '#12161F'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#fff'; g.fillRect(0, 14, 1024, 5); g.fillStyle = '#FFC21A'; g.beginPath(); g.arc(92, 88, 50, 0, 7); g.fill(); g.fillStyle = '#12161F'; g.font = '900 58px Overpass, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IR', 92, 92); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '900 70px Overpass, Arial'; g.fillText(name, 172, 92, 820) }) }
function buildMetro() {
  MS = new T.Scene(); MS.background = new T.Color(0x0B0F18); MS.fog = new T.Fog(0x0B0F18, 34, 90); MC2 = new T.PerspectiveCamera(46, 1, .1, 200);
  MT.hemi = new T.HemisphereLight(0xFFF6E4, 0x6E7A8C, 2.1); MS.add(MT.hemi); const k = new T.DirectionalLight(0xFFE9C4, 1.7); k.position.set(4, 9, 8); MS.add(k); MT.pass = new T.DirectionalLight(0xFFD9A0, 0); MT.pass.position.set(0, 3, -8); MS.add(MT.pass);
  const tileT = ctex(256, 256, g => { g.fillStyle = '#C9D3D0'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { g.fillStyle = shade('#F4F7F3', (Math.random() - .6) * .06); g.fillRect(c * 64 + (r % 2 ? 32 : 0) + 1.5, r * 32 + 1.5, 61, 29) } }), floorT = ctex(256, 256, g => { for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#B9BEC6' : '#A7ADB8'; g.fillRect(c * 128, r * 128, 128, 128); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(c * 128, r * 128, 128, 3) } });
  const tl = (w, h) => { const t = tileT.clone(); t.needsUpdate = true; t.repeat.set(w / 3, h / 2.4); return new T.MeshStandardMaterial({ map: t, roughness: .3 }) }, ft = floorT.clone(); ft.needsUpdate = true; ft.repeat.set(26, 4); const fm = new T.MeshStandardMaterial({ map: ft, roughness: .45 });
  const pg = MT.pg = new T.Group(); MS.add(pg); const B = new Batch(), green = mat(0x1E7A54, { roughness: .4, metalness: .3 }), dark = mat(0x2A313D, { roughness: .9 }), yel = mat(0xFFC21A, { roughness: .6 }), band = mat(0x1E8A5A, { roughness: .35 }), conc = mat(0x6B7482, { roughness: .9 }), rail = mat(0xAEB8C4, { metalness: .9, roughness: .3 }), wood = mat(0x9A6A44, { roughness: .6 }), lampM = mat(0xFFFFFF, { emissive: 0xFFF1D0, emissiveIntensity: 1.7 });
  B.box(104, 1.6, 10, fm, 0, -1.6, 2.5, { sharp: true }); B.box(104, .03, .75, yel, 0, 0, -2, { sharp: true }); for (let x = -51; x < 52; x += .5) B.add(geoCyl(.07, .09, .05, 6), mat(0xE0A300), x, .04, -2.1); B.box(104, .2, 6, dark, 0, -1.8, -5.2, { sharp: true });
  [-6.2, -3.7].forEach(z => B.box(104, .18, .16, rail, 0, -1.45, z, { sharp: true })); for (let x = -50; x < 51; x += 1.6) B.box(.5, .14, 4.2, mat(0x4A3B30, { roughness: .95 }), x, -1.6, -4.95, { sharp: true });
  const wm = tl(104, 8.4); B.box(104, 8.4, .4, wm, 0, -1.6, -7.9, { sharp: true }); B.box(104, .5, .1, band, 0, 4.6, -7.68, { sharp: true }); B.box(104, .3, .1, band, 0, .6, -7.68, { sharp: true }); const w2 = tl(104, 6.8); B.box(104, 6.8, .4, w2, 0, 0, 7.7, { sharp: true }); B.box(104, .5, .1, band, 0, 4.6, 7.46, { sharp: true });
  B.box(104, .4, 16, mat(0x3B4452, { roughness: .9 }), 0, 6.8, 0, { sharp: true }); for (let x = -50; x <= 50; x += 5) { B.box(.35, .5, 15.4, mat(0x2F3744), x, 6.35, 0, { sharp: true }) } [-.4, 4.6].forEach(z => { for (let x = -47.5; x < 50; x += 5) B.box(3.2, .12, .4, lampM, x, 6.5, z, { sharp: true }) });
  for (let x = -47.5; x < 50; x += 10) { if (Math.abs(x + 7.5) < 1) continue; B.box(.62, 6.8, .14, green, x, 0, -.9, { sharp: true }); [-.24, .24].forEach(d => B.box(.14, 6.8, .56, green, x + d, 0, -.9, { sharp: true })); B.box(.9, .35, .8, green, x, 0, -.9, { sharp: true }) }
  [[-19, 0], [9, 1], [22, 0]].forEach(([x]) => { B.box(3.6, .14, .95, wood, x, .85, 6.6); B.box(3.6, .7, .14, wood, x, 1.15, 7.05); [-1.5, 1.5].forEach(q => B.box(.14, .85, .8, dark, x + q, 0, 6.6, { sharp: true })) }); [[3, 0], [15, 1], [28, 0]].forEach(([x, i]) => { B.box(3.7, 2.7, .12, green, x, 1.7, 7.45, { sharp: true }) }); B.add(geoCyl(.42, .36, 1.1, 14), green, 5.6, .55, 6.7); B.box(1.5, 3.5, 1.1, mat(0xE8432F, { roughness: .4 }), 18.4, 0, 6.8, { r: .1 }); B.box(1.1, 1.7, .1, mat(0x9BE7FF, { emissive: 0x7FD4F5, emissiveIntensity: .8 }), 18.4, 1.5, 6.22, { sharp: true });
  // stairs on the left: from the street down to the platform
  for (let i = 0; i < 14; i++) { B.box(.62, .5, 3.4, conc, -13.2 - i * .62, i * .5, 4.4, { sharp: true }); B.box(.08, .07, 3.4, yel, -12.9 - i * .62, i * .5 + .45, 4.4, { sharp: true }) } B.box(.2, 6.8, 3.6, w2, -22.4, 0, 4.4, { sharp: true });
  [2.55, 6.25].forEach(z => { for (let i = 0; i < 8; i++) B.box(.08, 1, .08, green, -12.9 - i * 1.2, i * .97 + .3, z, { sharp: true }) }); B.done(pg);
  [2.55, 6.25].forEach(z => { const r = part(11.6, .1, .12, green, -17.3, 4.75, z, pg, { sharp: true }); r.rotation.z = -.68; r.position.y = 4.95 });
  const ps = new T.MeshStandardMaterial({ map: TX.poster, roughness: .5 }); [3, 15, 28].forEach(x => { const p = mesh(new T.PlaneGeometry(3.4, 2.4), ps, x, 3.05, 7.38, pg, { noCast: true }); p.rotation.y = Math.PI });
  MT.sign = new T.MeshStandardMaterial({ map: stationTex('Wall Street Plaza'), roughness: .5, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 }); [-14, 0, 14].forEach(x => { const s = mesh(new T.PlaneGeometry(6.6, 1.03), MT.sign, x + 3, 3.5, -7.66, pg, { noCast: true }) }); [-8.2, 10].forEach(x => { part(5.6, .96, .16, mat(0x12161F), x, 5, 1.2, pg, { sharp: true }); const s = mesh(new T.PlaneGeometry(5.5, .86), MT.sign, x, 5.48, 1.29, pg, { noCast: true }); [-2, 2].forEach(d => part(.06, .9, .06, dark, x + d, 5.9, 1.2, pg, { sharp: true })) });
  buildTrain(); MT.folk = []; MT.pblob = blobShadow(.9); MS.add(MT.pblob);
  // people waiting on the platform and passengers in the car
  [[-1, .1, 3.3, 'idle'], [7.4, .2, -2.9, 'idle'], [9.4, 6.4, Math.PI, 'sit'], [13, 1.2, -2.8, 'idle'], [-10.4, -.1, 2.9, 'idle']].forEach(([x, z, r, md], i) => { const a = makeAvatar(Object.assign(townie(i + 2), { lo: 0 })); a.g.position.set(x, md === 'sit' ? .42 : 0, z); a.g.rotation.y = r; MS.add(a.g); MT.folk.push({ a, md, plat: true }) });
  [[-6.9, -6.35, 0], [-1.6, -6.35, 0], [.6, -6.35, 0], [6.9, -6.35, 0]].forEach(([x, z, r], i) => { const a = makeAvatar(Object.assign(townie(i + 11), { lo: 0 })); a.g.position.set(x, .3, z - CAR.z); a.g.rotation.y = r; MT.train.add(a.g); MT.folk.push({ a, md: 'sit' }) });
  // tunnel for the ride: wall lamps rush past the windows
  const tg = MT.tun = new T.Group(); MS.add(tg); const TB = new Batch(); TB.box(120, 9, .3, mat(0x252C39, { roughness: 1 }), 0, -2, -9.6, { sharp: true }); for (let x = -60; x < 60; x += 6) { TB.box(.7, 9, .4, mat(0x333C4C, { roughness: 1 }), x, -2, -9.4, { sharp: true }); TB.box(1.1, .34, .2, mat(0xFFFFFF, { emissive: 0xFFC46B, emissiveIntensity: 3 }), x + 3, 3.1, -9.3, { sharp: true }) } [1.2, 1.7, 4.2].forEach(y => TB.box(120, .1, .12, mat(0x11161F), 0, y, -9.38, { sharp: true })); TB.done(tg, false); tg.visible = false;
}
function buildTrain() {
  const C = CAR, steel = mat(0xC9D2DC, { metalness: .55, roughness: .32 }), st2 = mat(0x9AA6B4, { metalness: .6, roughness: .35 }), stripe = mat(0x0E8F5A, { roughness: .35 }), inner = mat(0xEEF2F5, { roughness: .5 }), fl = mat(0x4A5262, { roughness: .8 }), seat = mat(0xFF9A3C, { roughness: .5 }), seat2 = mat(0xFFC21A, { roughness: .5 }), pole = mat(0xF2F5F8, { metalness: .8, roughness: .2 }), glass = mat(0x9FD4EE, { transparent: true, opacity: .28, roughness: .08 }), lamp = mat(0xFFFFFF, { emissive: 0xFFF6E0, emissiveIntensity: 1.5 }), black = mat(0x161B26, { roughness: .4 });
  const tr = MT.train = new T.Group(); MS.add(tr); const hw = C.w / 2, hl = C.L / 2, dd = C.door / 2, segs = [[-hl, C.dx[0] - dd], [C.dx[0] + dd, C.dx[1] - dd], [C.dx[1] + dd, hl]];
  const S0 = new Batch(), Fr = new Batch(), G0 = new Batch(); // body, platform side (hidden while filming inside), glass
  S0.box(C.L, .3, C.w, fl, 0, -.3, 0, { sharp: true }); S0.box(C.L, .8, C.w - .5, black, 0, -1.1, 0, { sharp: true }); S0.box(C.L, .22, C.w, st2, 0, C.h, 0, { r: .1 }); S0.box(C.L, .5, C.w - 1.2, steel, 0, C.h + .16, 0, { r: .2 }); S0.box(C.L, .1, C.w - .2, inner, 0, C.h - .1, 0, { sharp: true }); [-1, 1].forEach(k => S0.box(C.L - 1, .08, .34, lamp, 0, C.h - .16, k * 1.05, { sharp: true }));
  const wall = (B, z, k) => { segs.forEach(([a, b]) => { const w = b - a, x = (a + b) / 2, nw = Math.max(1, Math.round(w / 2.2)); B.box(w, 1.35, .16, steel, x, 0, z, { sharp: true }); B.box(w, .8, .16, steel, x, C.h - .8, z, { sharp: true }); B.box(w, .2, .2, stripe, x, 1.1, z, { sharp: true }); for (let i = 0; i <= nw; i++) B.box(.24, 2.4, .16, steel, clamp(a + i * w / nw, a + .12, b - .12), 1.3, z, { sharp: true }) }); C.dx.forEach(x => B.box(C.door, .55, .16, steel, x, C.h - .55, z, { sharp: true })) };
  wall(S0, -hw + .08); C.dx.forEach(x => S0.box(C.door, C.h, .14, st2, x, 0, -hw + .08, { sharp: true })); wall(Fr, hw - .08); G0.box(C.L, 2.3, .04, glass, 0, 1.35, -hw + .08, { sharp: true }); segs.forEach(([a, b]) => G0.box(b - a, 2.3, .04, glass, (a + b) / 2, 1.35, hw - .08, { sharp: true }));
  [-1, 1].forEach(k => S0.box(.14, C.h, C.w, steel, k * (hl - .07), 0, 0, { sharp: true })); segs.forEach(([a, b], i) => { S0.box(b - a - .5, .2, .95, i % 2 ? seat : seat2, (a + b) / 2, .82, -hw + .72); S0.box(b - a - .5, .85, .16, i % 2 ? seat : seat2, (a + b) / 2, 1, -hw + .26); S0.box(b - a - .8, .8, .7, st2, (a + b) / 2, 0, -hw + .6, { sharp: true }) });
  [-2.2, 2.2, -6.8, 6.8].forEach(x => { S0.add(geoCyl(.045, .045, C.h, 8), pole, x, C.h / 2, .15) }); S0.box(C.L - 1.4, .06, .06, pole, 0, 4.12, -.7, { sharp: true });
  for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) S0.box(1.5, .5, .04, mat([0x2E8BFF, 0xFF4F8B, 0xFFC21A, 0x45C25B, 0xA24CFF, 0xE8432F, 0x22D3FF][i + 3], { roughness: .5 }), i * 2.3, C.h - .72, -hw + .2, { sharp: true });
  const a = new T.Group(), f = new T.Group(), gl = new T.Group(); S0.done(a, false); Fr.done(f, false); G0.done(gl, false); MT.front = []; MT.doors = [];
  [-1, 0, 1].forEach(i => { const c = new T.Group(); c.position.x = i * (C.L + .5); tr.add(c); (i ? [a.clone(), f.clone(), gl.clone()] : [a, f, gl]).forEach((o, n) => { c.add(o); if (!i && n) MT.front.push(o) }); C.dx.forEach(x => [-1, 1].forEach(k => { const d = new T.Group(); part(C.door / 2, 1.4, .1, st2, 0, 0, 0, d, { sharp: true }); part(C.door / 2, .5, .1, st2, 0, C.h - 1.05, 0, d, { sharp: true }); [-1, 1].forEach(q => part(.16, 2.2, .1, st2, q * (C.door / 4 - .08), 1.35, 0, d, { sharp: true })); part(C.door / 2, 2.1, .03, glass, 0, 1.38, 0, d, { sharp: true }); part(.05, C.h - .55, .13, black, -k * (C.door / 4 - .02), 0, 0, d, { sharp: true }); d.position.set(x + k * C.door / 4, 0, hw - .2); d.userData = { x: d.position.x, k }; c.add(d); MT.doors.push(d); if (!i) MT.front.push(d) })) });
  // both ends: a cab face with lights and the line badge
  const face = k => { const g = new T.Group(); part(.5, C.h + .2, C.w - .1, steel, 0, -.1, 0, g, { r: .2 }); part(.1, 1.5, C.w - 1, black, k * .24, 2.2, 0, g, { r: .04 }); part(.12, .35, C.w - .4, stripe, k * .24, 1.2, 0, g, { sharp: true }); [-1.6, 1.6].forEach(z => { const l = mesh(geoCyl(.24, .24, .12, 16), mat(0xFFFFFF, { emissive: 0xFFF1C8, emissiveIntensity: 3 }), k * .28, .65, z, g); l.rotation.z = Math.PI / 2; const s = sprite(TX.glow, 2.6, 2.6, { color: 0xFFE9B0, blending: T.AdditiveBlending, opacity: .8 }); s.position.set(k * .5, .65, z); g.add(s) }); const b = mesh(geoCyl(.36, .36, .08, 22), mat(0xFFC21A, { emissive: 0xFFC21A, emissiveIntensity: .7 }), k * .3, 4, 0, g); b.rotation.z = Math.PI / 2; g.position.x = k * (1.5 * C.L + .75); tr.add(g) }; face(1); face(-1);
  MT.led = mesh(new T.PlaneGeometry(5.6, .58), new T.MeshBasicMaterial({ toneMapped: false }), 0, C.h - .56, -hw + .28, tr, { noCast: true }); tr.position.set(60, 0, C.z);
}
function metroDoors(q) { MT.doors.forEach(d => { d.position.x = d.userData.x + d.userData.k * q * (CAR.door / 2 - .06) }) }
function ledTex(t) { return ctex(1024, 106, g => { g.fillStyle = '#0A0D12'; g.fillRect(0, 0, 1024, 106); g.fillStyle = '#FFB53A'; g.font = '700 62px Overpass, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 58, 980) }) }
/* ---------- the ride ---------- */
// one hand on the pole while the car shakes
const hpQ = new T.Quaternion(), hpE = new T.Euler();
function holdPole(av, t) { const s = Math.sin(t * 7) * .05; av.bones[RUA].quaternion.setFromEuler(hpE.set(-2.25 + s, 0, -.32)); av.bones[RLA].quaternion.setFromEuler(hpE.set(-.55 - s, 0, 0)) }
const ease01 = p => p * p * (3 - 2 * p);
function entrance(d) { return { x: d.x + Math.sin(d.face) * -1.6, z: d.z + Math.cos(d.face) * -1.6, f: d.face } } // where the stairs start, and which way is out
function rideSubway(id) {
  const to = SUBWAY.find(x => x.id === id); if (!to || cine || PU.on) return; closePanel(); const land = { x: to.x + Math.sin(to.face) * 1.4, z: to.z + Math.cos(to.face) * 1.4, face: to.face };
  if (!ok3d || st.set.skip) { teleport(land); if (to.id === 'plaza') st.visited = true; return }
  if (!MS) buildMetro(); let from = null, bd = 1e9; SUBWAY.forEach(s => { const q = Math.hypot(s.x - P.x, s.z - P.z); if (q < bd) { bd = q; from = s } }); const near0 = bd < 9, A = entrance(from), Z = entrance(to), long = !st.rides || !ridden.has(id); st.rides = (st.rides || 0) + 1; ridden.add(id);
  const W = (e, lx, y, lz) => new T.Vector3(e.x + Math.cos(e.f) * lx + Math.sin(e.f) * lz, y, e.z - Math.sin(e.f) * lx + Math.cos(e.f) * lz), g = player, hw = CAR.w / 2;
  cine = { cp: new T.Vector3(), lp: new T.Vector3(), cut: true, drift: 0, hold: true, ride: true }; app.classList.add('cine', 'riding'); const el = $('#ride'); el.hidden = false; el.classList.remove('dark'); $('#rideT').textContent = 'Next stop: ' + to.name; if (pTag) pTag.visible = false; if (auraM) auraM.visible = false; pShadow.visible = false; stopAct(pAv); P.vx = P.vz = 0;
  const old = MT.led.material.map; MT.led.material.map = ledTex('Next stop: ' + to.name); MT.led.material.needsUpdate = true; if (old) old.dispose(); const sign = d => { const o = MT.sign.map; MT.sign.map = stationTex(d.name); if (o) o.dispose() }; sign(from);
  // shots: [name, seconds]; the first ride to a stop shows everything, later ones are shorter
  const list = long ? [['down', 1.75], ['wait', 2.5], ['board', 1.75], ['trip', 2.5], ['arrive', 2.9], ['up', 1.75]] : [['down', 1.5], ['trip', 1.7], ['up', 1.6]];
  // the ride ends with a view past the sign, towards the office or the plaza
  const [gx, gz] = to.id === 'plaza' ? [0, 0] : [to.x + Math.sin(to.face) * 6, to.z + (to.z > 0 ? 14 : -14)], sideOf = d => Math.sin(to.face + d) * (gx - to.x) + Math.cos(to.face + d) * (gz - to.z), dy = sideOf(.78) > sideOf(-.78) ? .78 : -.78, yawE = Z.f + Math.PI + dy, sd = -Math.sign(dy);
  const st0 = { i: -1, t: 0, dark: false }, fadeT = .2; let over = false; const order = v => g.traverse(o => { if (o.isMesh && !o.material.transparent) o.renderOrder = v });
  const pose = (x, y, z, r, mode, sp, dt) => { g.position.set(x, y, z); g.rotation.y = r; animAvatar(pAv, dt, mode, sp || 0, 0) }, bag = dt => { if (pBag) { pBag.parent.getWorldQuaternion(bagQ).invert(); bagT.setFromAxisAngle(bagY, g.rotation.y); bagQ.multiply(bagT); pBag.quaternion.slerp(bagQ, 1 - Math.exp(-dt * 16)) } };
  const inMetro = on => { if (on) { MS.add(g); view.scene = MS; view.cam = MC2 } else { S.add(g); view.scene = view.cam = null } };
  const enter = n => {
    order(0); MT.front.forEach(o => { o.visible = n !== 'trip' }); MT.tun.visible = n === 'trip'; MT.pg.visible = n !== 'trip'; MT.folk.forEach(f => { if (f.plat) f.a.g.visible = n !== 'trip' }); MT.train.children.forEach(c => { if (c.isGroup && Math.abs(c.position.x) > 5) c.visible = n !== 'trip' });
    if (n === 'down') { inMetro(false); order(-3) } if (n === 'up') { inMetro(false); order(-3); SFX.whoosh(); teleport({ x: Z.x, z: Z.z, face: Z.f }, true); if (to.id === 'plaza') st.visited = true } if (n === 'wait') { inMetro(true); SFX.train() } if (n === 'board') SFX.ding(); if (n === 'trip') { inMetro(true); SFX.train() } if (n === 'arrive' || n === 'up') $('#rideT').textContent = to.name; if (n === 'arrive') { inMetro(true); sign(to); SFX.train() }
  };
  const L = (a, b, p) => lerp(a, b, p), cam2 = (px, py, pz, lx, ly, lz, fov) => { if (RC2.f !== fov) { RC2.f = fov; MC2.fov = fov; MC2.updateProjectionMatrix() } MC2.position.set(px, py, pz); MC2.lookAt(lx, ly, lz) }, port = () => app.clientWidth < app.clientHeight ? 1.45 : 1;
  const play = (n, t, D, dt) => { // draws one shot at time t of D
    const p = clamp(t / D, 0, 1), e = ease01(p), k = port();
    if (n === 'down') { const z = L(near0 ? 1.5 : .8, WELL.z1 + .3, p), y = z < WELL.z0 ? .26 + (z - WELL.z0) / (WELL.z1 - WELL.z0) * -WELL.d : .26, v = W(A, 0, y, z); pose(v.x, y, v.z, A.f + Math.PI, 'walk', 3.6, dt); cam.position.copy(W(A, 3.9 * k - e * .7, 3.7 - e * .5, 4.9 * k - e * 1.1)); cine.lp.copy(W(A, 0, 1.75 - e * 1.1, -1.2 - e)); cam.lookAt(cine.lp) }
    if (n === 'up') { const q = clamp(t / (D - .35), 0, 1), z = L(WELL.z1 + .6, 3, q), y = z < WELL.z0 ? .26 + (z - WELL.z0) / (WELL.z1 - WELL.z0) * -WELL.d : .26, v = W(Z, 0, y, z); pose(v.x, y, v.z, Z.f, q < 1 ? 'walk' : 'idle', q < 1 ? 4.4 : 0, dt); P.x = v.x; P.z = v.z; P.y = Math.max(.3, y); P.face = Z.f; const a = W(Z, sd * 3.8 * k, 2.6, 6.2 * k), cp = Math.cos(pitch) * dist, b = new T.Vector3(v.x + Math.sin(yawE) * cp, P.y + 2.4 + Math.sin(pitch) * dist, v.z + Math.cos(yawE) * cp), m = ease01(clamp((t - D * .5) / (D * .5), 0, 1)), sw = new T.Vector3().lerpVectors(a, b, m); sw.add(W(Z, sd * 3.2 * Math.sin(m * Math.PI), Math.sin(m * Math.PI) * .8, 0).sub(W(Z, 0, 0, 0))); cam.position.copy(sw); cine.lp.set(v.x, Math.max(y, .1) + L(1.5, 2.4, m), v.z); cam.lookAt(cine.lp) }
    if (n === 'wait') { const s = Math.min(1, t / 1.95), x = L(-20.4, CAR.dx[0], s), sy = Math.max(0, (-12.9 - x) / .62 * .5), z = L(4.4, .4, ease01(clamp((x + 12) / 7, 0, 1))); pose(x, sy, z, s < 1 ? L(Math.PI / 2, Math.PI * .78, clamp((x + 12) / 6, 0, 1)) : L(Math.PI * .78, Math.PI, clamp((t - 1.95) / .25, 0, 1)), s < 1 ? 'walk' : 'idle', s < 1 ? 7.6 : 0, dt); MT.train.position.x = 62 * Math.pow(1 - clamp(t / 2.35, 0, 1), 2.2); metroDoors(0); cam2(L(3.2, 1.2, e) * k, L(2.5, 2.2, e), 6.6, L(-9, -3.4, e), L(2.1, 1.75, e), L(1.5, -1.5, e), 50 + (k - 1) * 40) }
    if (n === 'board') { const o = ease01(clamp(t / .4, 0, 1)) * (1 - ease01(clamp((t - 1.3) / .4, 0, 1))), s = clamp((t - .35) / .85, 0, 1), z = L(.4, CAR.z + .3, s); MT.train.position.x = 0; metroDoors(o); pose(CAR.dx[0], 0, z, Math.PI, s > 0 && s < 1 ? 'walk' : 'idle', s > 0 && s < 1 ? 4.6 : 0, dt); cam2(CAR.dx[0] + L(2.6, 1.5, e), L(2.5, 2.2, e), L(5.6, 4.1, e), CAR.dx[0], 1.75, -3, 46 + (k - 1) * 30) }
    if (n === 'trip') { const sw = Math.sin(t * 7) * .02, x = 2.88; MT.train.position.set(Math.sin(t * 9) * .02, Math.abs(Math.sin(t * 13)) * .025, CAR.z); metroDoors(0); MT.tun.position.x = -((t * 46) % 6); const fl = Math.max(0, Math.sin(t * 46 / 6 * Math.PI * 2)); MT.pass.intensity = fl * 1.6; MT.hemi.intensity = 1.75 + fl * .35; pose(x, .02, CAR.z - .3, .1, 'idle', 0, dt); pAv.body.rotation.z = sw * 2.2; holdPole(pAv, t); cam2(L(-2.4, -.6, e), L(2.5, 2.3, e) + sw, CAR.z + 5.4, L(k > 1 ? 1.4 : .9, 1.6, e), 1.95 + sw, CAR.z - .6, 52 + (k - 1) * 40) }
    if (n === 'arrive') { MT.pass.intensity = 0; MT.hemi.intensity = 2.1; const a = clamp(t / 1.15, 0, 1), o = ease01(clamp((t - 1.15) / .35, 0, 1)), s = clamp((t - 1.45) / 1.3, 0, 1); MT.train.position.x = -46 * Math.pow(1 - a, 2.2); metroDoors(o); pose(CAR.dx[1] + MT.train.position.x, 0, L(CAR.z + .4, 3.4, s), 0, s > 0 ? 'walk' : 'idle', s > 0 ? 6 : 0, dt); cam2(CAR.dx[1] + L(-6.5, -1.6, e), L(1.5, 2.1, e), L(5.6, 7, e), CAR.dx[1] + L(-2, 0, e), 1.8, -2, 48 + (k - 1) * 34) }
    if (n !== 'down' && n !== 'up') { MT.pblob.position.set(g.position.x, g.position.y + .03, g.position.z); MT.folk.forEach(f => { if (!f.a.g.visible || (n === 'trip') === !!f.plat) return; if (f.plat && Math.hypot(f.a.g.position.x - g.position.x, f.a.g.position.z - g.position.z) < 9) f.a.look = lookAt(f.a, MT.train.position.x * .4, 2, -4, 40); animAvatar(f.a, dt, f.md, 0, 0) }) } bag(dt);
  };
  const finish = () => { if (over) return; over = true; order(0); inMetro(false); MT.pass.intensity = 0; pAv.body.rotation.z = 0; if (pTag) pTag.visible = true; if (auraM) auraM.visible = true; pShadow.visible = true; cine = null; app.classList.remove('cine', 'riding'); el.hidden = true; el.classList.remove('dark'); const at = W(Z, 0, 0, 3); P.x = at.x; P.z = at.z; P.y = .4; P.vy = 0; P.face = Z.f; yaw = yawE; camD = dist; if (to.id === 'plaza') st.visited = true; if (rideSkip === skip) rideSkip = null };
  const skip = () => { if (st0.i < list.length - 1) { el.classList.add('dark'); st0.i = list.length - 2; st0.t = list[st0.i][1]; st0.jump = .12 } else finish() }; rideSkip = skip; let shown = '';
  anim((tt, dt) => {
    if (over) return false; if (st0.jump > 0) { st0.jump -= dt; if (st0.jump > 0) return } if (st0.i < 0) { st0.i = 0; st0.t = 0 } let [n, D] = list[st0.i]; if (st0.t >= D) { if (++st0.i >= list.length) { finish(); return false } st0.t = 0; [n, D] = list[st0.i] }
    if (shown !== st0.i) { shown = st0.i; enter(n); el.classList.toggle('sg', n === 'trip') } st0.t += dt; play(n, Math.min(st0.t, D), D, dt); const cut = n === 'wait' || n === 'board' && 0, dk = D - st0.t < fadeT && !(n === 'wait') && n !== 'up'; if (dk !== st0.dark) { st0.dark = dk; el.classList.toggle('dark', dk) }
  });
}
const ridden = new Set(), RC2 = { f: 0 }; let rideSkip = null;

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
  <div class="tw5">${team.map(k => { const { u, m, s } = parseK(k), str = secMul(u.sec, r.sec) > 1; return `<div class="${str ? 'str' : ''}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}</div><b>${esc(u.name)}${s ? ' ' + '★'.repeat(s) : ''}</b>${secTag(u.sec, str)}${str ? '<em>STRONG</em>' : ''}</div>` }).join('')}</div>`;
  if (end) { const q = rareTxt(99, 3); return h + `<div class="row"><div class="grow"><small>Your record</small><div class="big">${st.tower.e ? 'Wave ' + st.tower.e : 'None yet'}</div></div></div><p class="note">Every wave is 13% stronger. Between two waves your team gets 35% of its capital back. You keep all loot, also when you lose. Every wave pays money and has a 15% chance for an item, every 5th wave gives one for sure. Rare items on every 5th wave: ${q} (the best ones from wave 20, 30 and 50 on).</p>` }
  if (!top) h += `<div class="row"><div class="grow"><h3>Loot for floor ${f}</h3><div class="lts">${lootHTML(towerLoot(f))}</div></div></div>`;
  h += `<p class="note">Your 5 rarest investors take part on their own. Tap when the ring closes: harder hits, better blocks. You never lose a worker. Auto-Invest waits while you are in the tower.</p>`;
  const up = [1, 2, 3, 4, 5].filter(i => f + i <= MAXF); if (up.length) h += '<div class="row"><div class="grow"><h3>Coming up</h3><div class="ups">' + up.map(i => { const q = rivalAt(f + i), l = Object.keys(towerLoot(f + i).items); return `<div class="${q.big ? 'big' : ''}"><small>${f + i}</small>${l.map(icon).join('')}<span>${esc(q.name)}</span></div>` }).join('') + '</div></div></div>';
  if (st.tower.f && !top) { const c = rareTxt(st.tower.f, 1); h += `<div class="row"><div class="grow"><h3>Farm floor ${st.tower.f}: ${esc(rivalAt(st.tower.f).name)}</h3><small>Money every win, an item with ${pct(farmP(st.tower.f))} chance${c ? '. Rare: ' + c : '. Rare items from floor 10 on'}</small></div><button class="btn aqua" data-act="rematch">Fight again</button></div>` }
  return h + `<div class="row"><div class="grow"><h3>Leaderboards</h3><small>Deals, rarest worker, richest, playtime, highest floor</small></div><button class="btn gold" data-act="goranks">Open</button></div>`
}

/* ================= RIVAL TOWER: the fight =================
   Five investors against one big rival, for the rival's capital. Your people attack one after the other, you tap when
   the ring closes. When the rival winds up, the same tap blocks. Good taps fill ALL IN: all five at once.
   Own scene and camera (like the subway). Feel rules (hit stop, telegraphs, one readable strike): docs/vfx/03-impact-and-battle.md */
const BT = { on: false, ph: '', t: 0 }, BA = {}; let BS = null, BC = null, BF = null, BSH = null;
const GUARD = { [UT]: [.16, -.3, 0], [HD]: [-.06, .26, 0], [LUA]: [-.95, 0, .16], [LLA]: [-1.45, 0, 0], [RUA]: [-.35, 0, -.3], [RLA]: [-1.95, 0, 0], [LUL]: [-.5, .12, .07], [LLL]: [.72, 0, 0], [LF]: [-.22, 0, 0], [RUL]: [.16, -.2, -.1], [RLL]: [.5, 0, 0], [RF]: [-.5, 0, 0] };
const gd = o => Object.assign({}, GUARD, o);
bake('guard', 1.05, 24, true, 0, (p, u) => { const s = Math.sin(u * TAU); poseKeys(p, 0, [[0, 0, gd({ [UT]: [.16 + s * .035, -.3, 0], [LUA]: [-.95 + s * .06, 0, .16], [RUA]: [-.35 + s * .06, 0, -.3], [LLL]: [.72 + s * .08, 0, 0], [RLL]: [.5 + s * .08, 0, 0] })], [1, 0, GUARD]]) });
bake('swing', .95, 40, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.3, 0, gd({ [UT]: [.12, -.95, .05], [HD]: [-.05, .7, 0], [RUA]: [.75, 0, -1.15], [RLA]: [-1.15, 0, 0], [LUA]: [-1.2, 0, .1], [LLA]: [-.7, 0, 0], [LUL]: [-.35, .2, .08], [LLL]: [.85, 0, 0], [RLL]: [.95, 0, 0] })],
  [.42, 0, gd({ [UT]: [.12, -1.02, .05], [HD]: [-.05, .75, 0], [RUA]: [.85, 0, -1.2], [RLA]: [-1.2, 0, 0], [LUA]: [-1.25, 0, .1], [LLA]: [-.6, 0, 0], [LUL]: [-.4, .2, .08], [LLL]: [.9, 0, 0], [RLL]: [1, 0, 0] })],
  [.5, 0, gd({ [UT]: [.34, .72, 0], [HD]: [-.18, -.5, 0], [RUA]: [-1.6, 0, .2], [RLA]: [-.08, 0, 0], [LUA]: [.6, 0, .5], [LLA]: [-1.1, 0, 0], [LUL]: [-1, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.55, -.1, -.08], [RLL]: [.3, 0, 0], [RF]: [.2, 0, 0] })],
  [.7, 0, gd({ [UT]: [.36, 1.05, 0], [HD]: [-.18, -.7, 0], [RUA]: [-1.35, 0, .75], [RLA]: [-.25, 0, 0], [LUA]: [.7, 0, .55], [LLA]: [-1.1, 0, 0], [LUL]: [-1, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.55, -.1, -.08], [RLL]: [.3, 0, 0], [RF]: [.2, 0, 0] })], [1, 0, GUARD]]));
const UPA = { [LUA]: [-2.95, 0, .1], [RUA]: [-2.95, 0, -.1], [LLA]: [-.55, 0, 0], [RLA]: [-.55, 0, 0] }, DNA = { [UT]: [.78, 0, 0], [HD]: [-.45, 0, 0], [LUA]: [-.72, 0, .05], [RUA]: [-.72, 0, -.05], [LLA]: [-.1, 0, 0], [RLA]: [-.1, 0, 0], [LUL]: [-1.15, .16, .12], [RUL]: [-1.15, -.16, -.12], [LLL]: [1.65, 0, 0], [RLL]: [1.65, 0, 0], [LF]: [-.5, 0, 0], [RF]: [-.5, 0, 0] };
bake('slam', 1, 42, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.22, 0, Object.assign({ [UT]: [-.3, 0, 0], [HD]: [-.1, 0, 0], [LUL]: [-.9, .1, .1], [RUL]: [-.5, -.1, -.1], [LLL]: [1.4, 0, 0], [RLL]: [1.2, 0, 0], [LF]: [.3, 0, 0], [RF]: [.3, 0, 0] }, UPA)],
  [.42, 0, Object.assign({ [UT]: [-.42, 0, 0], [HD]: [.05, 0, 0], [LUL]: [-.9, .1, .1], [RUL]: [-.5, -.1, -.1], [LLL]: [1.4, 0, 0], [RLL]: [1.2, 0, 0], [LF]: [.3, 0, 0], [RF]: [.3, 0, 0] }, UPA)],
  [.5, 0, DNA], [.74, 0, DNA], [1, 0, GUARD]]));
bake('cast', 1, 42, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.3, 0, gd({ [UT]: [.1, -.75, 0], [HD]: [-.05, .55, 0], [RUA]: [.6, 0, -.25], [RLA]: [-1.45, 0, 0], [LUA]: [-.45, 0, -.45], [LLA]: [-1.5, 0, 0], [RLL]: [.95, 0, 0], [LLL]: [.9, 0, 0] })], [.43, 0, gd({ [UT]: [.1, -.85, 0], [HD]: [-.05, .6, 0], [RUA]: [.7, 0, -.25], [RLA]: [-1.5, 0, 0], [LUA]: [-.4, 0, -.5], [LLA]: [-1.5, 0, 0], [RLL]: [1, 0, 0], [LLL]: [.95, 0, 0] })],
  [.5, 0, gd({ [UT]: [.26, .05, 0], [HD]: [-.2, 0, 0], [RUA]: [-1.5, 0, .1], [RLA]: [-.05, 0, 0], [LUA]: [-1.5, 0, -.1], [LLA]: [-.05, 0, 0], [LUL]: [-.95, .05, .05], [LLL]: [1, 0, 0], [RUL]: [.5, -.1, -.08], [RLL]: [.25, 0, 0], [RF]: [.2, 0, 0] })],
  [.74, 0, gd({ [UT]: [.16, .02, 0], [HD]: [-.15, 0, 0], [RUA]: [-1.6, 0, .1], [RLA]: [-.15, 0, 0], [LUA]: [-1.6, 0, -.1], [LLA]: [-.15, 0, 0], [LUL]: [-.9, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.45, -.1, -.08], [RLL]: [.25, 0, 0], [RF]: [.2, 0, 0] })], [1, 0, GUARD]]));
bake('ouch', .55, 22, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.2, 0, { [UT]: [-.5, .22, 0], [HD]: [-.4, 0, .1], [LUA]: [-1, 0, .95], [RUA]: [-1, 0, -.95], [LLA]: [-.6, 0, 0], [RLA]: [-.6, 0, 0], [LUL]: [-.55, .1, .08], [RUL]: [.1, -.1, -.1], [LLL]: [.6, 0, 0], [RLL]: [.4, 0, 0], [RF]: [-.4, 0, 0] }], [.45, 0, { [UT]: [-.4, .18, 0], [HD]: [-.3, 0, .08], [LUA]: [-.8, 0, .8], [RUA]: [-.8, 0, -.8], [LLA]: [-.7, 0, 0], [RLA]: [-.7, 0, 0], [LUL]: [-.5, .1, .08], [RUL]: [.1, -.1, -.1], [LLL]: [.6, 0, 0], [RLL]: [.4, 0, 0], [RF]: [-.4, 0, 0] }], [1, 0, GUARD]]));
const CROSS = gd({ [UT]: [.3, 0, 0], [HD]: [.05, 0, 0], [LUA]: [-1.3, 0, -.45], [LLA]: [-1.35, 0, -.5], [RUA]: [-1.3, 0, .45], [RLA]: [-1.35, 0, .5], [LUL]: [-.8, .1, .1], [LLL]: [1.15, 0, 0], [RUL]: [-.35, -.1, -.1], [RLL]: [1.1, 0, 0], [LF]: [-.35, 0, 0], [RF]: [-.7, 0, 0] });
bake('blockp', .8, 26, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.14, 0, CROSS], [.66, 0, CROSS], [1, 0, GUARD]]));
bake('ko', 1.5, 48, false, 0, (p, u) => poseKeys(p, u, [
  [0, 0, GUARD], [.14, .02, { [UT]: [-.5, 0, 0], [HD]: [-.5, 0, 0], [LUA]: [-1.5, 0, 1], [RUA]: [-1.5, 0, -1] }], [.42, -.22, { [LT]: [-.85, 0, 0], [UT]: [-.25, 0, 0], [HD]: [-.2, 0, 0], [LUA]: [-2.2, 0, .9], [RUA]: [-2.2, 0, -.9], [LUL]: [-.7, .1, .15], [RUL]: [-.35, -.1, -.15], [LLL]: [.7, 0, 0], [RLL]: [.4, 0, 0] }],
  [.6, -.74, { [LT]: [-1.52, 0, 0], [HD]: [-.1, 0, 0], [LUA]: [-2.5, 0, .9], [RUA]: [-2.5, 0, -.9], [LUL]: [-.75, .1, .2], [RUL]: [-.55, -.1, -.2], [LLL]: [.5, 0, 0], [RLL]: [.2, 0, 0] }], [.72, -.64, { [LT]: [-1.45, 0, 0], [UT]: [.1, 0, 0], [HD]: [.2, 0, 0], [LUA]: [-1.2, 0, 1.1], [RUA]: [-1.2, 0, -1.1], [LUL]: [-.35, .1, .2], [RUL]: [-.25, -.1, -.2], [LLL]: [.4, 0, 0], [RLL]: [.2, 0, 0] }],
  [.85, -.76, { [LT]: [-1.55, 0, 0], [LUA]: [-.2, 0, 1.35], [RUA]: [-.2, 0, -1.35], [LLA]: [-.2, 0, 0], [RLA]: [-.2, 0, 0], [LUL]: [-.02, .1, .22], [RUL]: [-.02, -.1, -.22], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }], [1, -.76, { [LT]: [-1.55, 0, 0], [LUA]: [-.2, 0, 1.35], [RUA]: [-.2, 0, -1.35], [LLA]: [-.2, 0, 0], [RLA]: [-.2, 0, 0], [LUL]: [-.02, .1, .22], [RUL]: [-.02, -.1, -.22], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }]]), false);
const BOSSY = { [UT]: [-.07, 0, 0], [HD]: [.12, 0, 0], [LUA]: [-.72, 0, -.3], [LLA]: [-1.35, 0, -.95], [RUA]: [-.62, 0, .3], [RLA]: [-1.3, 0, .95], [LUL]: [-.04, .16, .12], [RUL]: [-.04, -.16, -.12], [LLL]: [.05, 0, 0], [RLL]: [.05, 0, 0] }; // arms crossed, waiting for you
bake('bossy', 2.4, 30, true, 0, (p, u) => { const s = Math.sin(u * TAU); poseKeys(p, 0, [[0, 0, Object.assign({}, BOSSY, { [UT]: [-.07 + s * .025, 0, 0], [HD]: [.12 - s * .03, Math.sin(u * TAU + 1) * .1, 0] })], [1, 0, BOSSY]]) });
// the rival: a long, clear wind-up (hit at 62 %), once with both fists, once as a throw
const RUP = { [UT]: [-.38, 0, 0], [HD]: [.12, 0, 0], [LUA]: [-2.85, 0, .35], [RUA]: [-2.85, 0, -.35], [LLA]: [-.8, 0, 0], [RLA]: [-.8, 0, 0], [LUL]: [-.15, .2, .16], [RUL]: [-.15, -.2, -.16], [LLL]: [.3, 0, 0], [RLL]: [.3, 0, 0], [LF]: [-.15, 0, 0], [RF]: [-.15, 0, 0] };
bake('rslam', 1.6, 60, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.16, 0, DNA], [.4, 0, RUP], [.55, 0, Object.assign({}, RUP, { [UT]: [-.48, 0, 0] })], [.62, 0, DNA], [.8, 0, DNA], [1, 0, GUARD]]));
bake('rthrow', 1.6, 60, false, 0, (p, u) => poseKeys(p, u, [[0, 0, GUARD], [.38, 0, gd({ [UT]: [-.3, -.8, 0], [HD]: [0, .65, 0], [RUA]: [-2.6, 0, -.7], [RLA]: [-1.2, 0, 0], [LUA]: [-1.4, 0, .1], [LLA]: [-.3, 0, 0], [LUL]: [-.75, .1, .06], [LLL]: [.8, 0, 0] })], [.5, 0, gd({ [UT]: [-.36, -.9, 0], [HD]: [0, .7, 0], [RUA]: [-2.7, 0, -.75], [RLA]: [-1.3, 0, 0], [LUA]: [-1.45, 0, .1], [LLA]: [-.3, 0, 0], [LUL]: [-.8, .1, .06], [LLL]: [.85, 0, 0] })], [.58, 0, gd({ [UT]: [.45, .7, 0], [HD]: [-.3, -.5, 0], [RUA]: [-1.3, 0, .2], [RLA]: [-.1, 0, 0], [LUA]: [.5, 0, .5], [LUL]: [-.95, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.5, -.1, -.1], [RLL]: [.3, 0, 0] })], [.78, 0, gd({ [UT]: [.5, .85, 0], [HD]: [-.3, -.6, 0], [RUA]: [-.8, 0, .4], [RLA]: [-.3, 0, 0], [LUA]: [.5, 0, .5], [LUL]: [-.95, .05, .05], [LLL]: [.95, 0, 0], [RUL]: [.5, -.1, -.1], [RLL]: [.3, 0, 0] })], [1, 0, GUARD]]));

/* ---------- the arena: one floor of the tower, new light and view every 5 floors ---------- */
const ZONES = [ // sky top, sky bottom, sun colour, sun power, sky light, ground light, sky light power, glow of the city windows, accent
  ['#1F74D2', '#BFE2FF', 0xFFEFD2, 3, 0xE4F2FF, 0x8C8070, 1.35, .1, '#E0B040'], ['#35408F', '#FFA868', 0xFFB878, 2.7, 0xFFDCC0, 0x6E5F78, 1.35, .75, '#FF9A3C'],
  ['#040922', '#2C4688', 0xB4CAFF, 2.4, 0xC4D3FF, 0x545074, 1.75, 1.5, '#38BDF8'], ['#3A1A52', '#FFC46E', 0xFFCB8A, 2.8, 0xFFE4CC, 0x74566A, 1.4, .9, '#F5C542'], ['#03020D', '#4A1E8E', 0xD6B8FF, 2.2, 0xD8CCFF, 0x5A5080, 2, 1.7, '#C54CFF']];
const zoneOf = f => Math.floor((f - 1) / 5) % ZONES.length;
function buildArena() {
  BS = new T.Scene(); BC = new T.PerspectiveCamera(40, 1, .1, 400); BF = new Vfx(BS, 6); BSH = new Shake(); BS.environment = null;
  BA.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1.5); BA.sun = new T.DirectionalLight(0xffffff, 2.6); BA.sun.position.set(-5, 11, -7); const c = BA.sun.shadow.camera; c.left = -12; c.right = 12; c.top = 10; c.bottom = -8; c.near = 1; c.far = 34; BA.sun.shadow.mapSize.set(1024, 1024); BA.sun.shadow.bias = -.0012; BA.sun.shadow.normalBias = .03;
  BA.fill = new T.DirectionalLight(0xFFF3E2, 1.25); BA.fill.position.set(-7, 6, 10); BA.glow = new T.PointLight(0xff3020, 0, 14, 1.6); BA.glow.position.set(2.6, 3, 1.6); BS.add(BA.hemi, BA.sun, BA.sun.target, BA.fill, BA.glow);
  BA.sky = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b;uniform float s;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){float y=clamp(v.y*1.7+.12,0.,1.);vec3 c=mix(b,a,pow(y,.7));vec2 q=vec2(atan(v.z,v.x)*38.,v.y*60.);float r=h(floor(q));c+=step(.985,r)*smoothstep(.35,.0,length(fract(q)-.5))*s*smoothstep(.05,.35,v.y);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const sk = new T.Mesh(new T.SphereGeometry(180, 32, 20), BA.sky); sk.renderOrder = -9; BS.add(sk);
  // floor: big polished stone slabs with a brass ring where the rival stands
  const ft = ctex(1024, 1024, g => { for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { g.fillStyle = shade((r + q) % 2 ? '#4C5464' : '#454C5C', (Math.random() - .5) * .07); g.fillRect(q * 128, r * 128, 128, 128); g.save(); g.beginPath(); g.rect(q * 128, r * 128, 128, 128); g.clip(); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(220,228,245,${rnd(.03, .1)})`; g.lineWidth = rnd(.6, 2.4); g.beginPath(); let x = q * 128 + rnd(0, 128), y = r * 128 + rnd(0, 128); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(-40, 40); y += rnd(-40, 40); g.lineTo(x, y) } g.stroke() } g.restore(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(q * 128, r * 128, 128, 2); g.fillRect(q * 128, r * 128, 2, 128); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(q * 128, r * 128 + 2, 128, 2) } }); ft.repeat.set(2.4, 2);
  const fm = new T.MeshStandardMaterial({ map: ft, roughness: .32, metalness: .12, envMap: envTex, envMapIntensity: .55 }); const fl = new T.Mesh(new T.PlaneGeometry(40, 32), fm); fl.rotation.x = -Math.PI / 2; fl.position.set(2, 0, 0); fl.receiveShadow = true; BS.add(fl);
  const brass = mat(0xD8A83C, { metalness: .85, roughness: .28 }), dark = mat(0x232938, { roughness: .45, metalness: .3 }), wall = mat(0x39415A, { roughness: .75 }), wood = mat(0x5A3423, { roughness: .45 }), leather = mat(0x1C2029, { roughness: .5 }), leaf = mat(0x2F8F4A, { roughness: .8 }), gold = mat(0xF2B92E, { metalness: .9, roughness: .26 });
  BA.acc = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .4 }); BA.lamp = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xFFF1DA, emissiveIntensity: 1.35 });
  const ring = (r0, r1, x, z, m) => { const q = new T.Mesh(new T.RingGeometry(r0, r1, 56), m); q.rotation.x = -Math.PI / 2; q.position.set(x, .012, z); q.receiveShadow = true; BS.add(q) }; ring(2.7, 2.88, 3.6, 0, brass); ring(3.05, 3.1, 3.6, 0, brass);
  const B = new Batch(); // window walls behind and at the side, desk, statues
  for (let x = -14; x <= 14; x += 4) B.box(.34, 9, .5, dark, x, 0, -8.2, { sharp: true }); [0, 4.4, 8.6].forEach(y => B.box(30, y ? .22 : .5, .42, dark, 0, y, -8.2, { sharp: true })); for (let z = -8; z <= 8; z += 4) B.box(.5, 9, .34, dark, 14, 0, z, { sharp: true }); [0, 4.4, 8.6].forEach(y => B.box(.42, y ? .22 : .5, 17, dark, 14, y, 0, { sharp: true }));
  B.box(31, .5, 19, wall, 0, 9, 0, { sharp: true }); [-8, -2, 4, 10].forEach(x => { B.box(.5, .14, 15, BA.lamp, x, 8.88, 0, { sharp: true }) }); B.box(30, .06, .1, BA.acc, 0, .52, -7.95, { sharp: true }); B.box(.1, .06, 16, BA.acc, 13.75, .52, 0, { sharp: true });
  B.box(1.7, 1.25, 5, wood, 10.4, 0, 0); B.box(2, .16, 5.4, leather, 10.4, 1.25, 0); B.box(.1, .7, 4.4, brass, 9.52, .3, 0, { sharp: true }); B.box(.4, 3.2, 2.2, leather, 12.7, .6, 0, { r: .18 }); B.box(1.4, .35, 2.1, leather, 12.1, 1, 0, { r: .14 }); [-1.1, 1.1].forEach(z => B.box(1.3, .22, .24, leather, 12.1, 1.75, z, { r: .08 }));
  [-6, 6].forEach(z => { B.add(geoCyl(.55, .7, 1.3, 20), dark, 11.6, .65, z); B.add(geoCyl(.75, .75, .12, 20), brass, 11.6, 1.34, z) }); [0, 1, 2, 3, 4, 5].forEach(i => { const lv = i > 2 ? i > 4 ? 2 : 1 : 0, n = lv ? lv === 2 ? 0 : i - 3.5 : i - 1; B.box(.78, .26, .36, gold, 8.2, lv * .27, -5.7 + n * .42, { r: .05 }) });
  [[-8.5, -6.6], [7.2, -7], [-1.5, -7.1]].forEach(([x, z]) => { B.add(geoCyl(.55, .42, 1, 16), brass, x, .5, z); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + (i % 3) * .22; B.add(new T.SphereGeometry(.42, 8, 6), leaf, x + Math.cos(a) * r, 1.35 + i * .16, z + Math.sin(a) * r, a, 1, .8, 1) } }); B.done(BS);
  const gl = new T.MeshStandardMaterial({ color: 0xBFE2FF, transparent: true, opacity: .1, roughness: .05, metalness: .2, envMap: envTex, envMapIntensity: .7, depthWrite: false }); [[30, 0, -8.15, 0], [17, 13.95, 0, -Math.PI / 2]].forEach(([w, x, z, r]) => { const q = new T.Mesh(new T.PlaneGeometry(w, 9), gl); q.position.set(x, 4.5, z); q.rotation.y = r; q.renderOrder = 2; BS.add(q) });
  // golden bull and bear busts on the two pedestals
  [[-6, 1], [6, 0]].forEach(([z, bull]) => { const g = new T.Group(); g.position.set(11.6, 1.4, z); g.rotation.y = -Math.PI / 2; BS.add(g); part(.8, .8, .8, gold, 0, .1, 0, g, { r: .2 }); part(.46, .34, .3, gold, 0, .2, .5, g, { r: .1 }); [-1, 1].forEach(k => bull ? (part(.42, .14, .14, brass, k * .55, .75, .05, g), part(.14, .36, .14, brass, k * .74, .78, .05, g)) : mesh(new T.SphereGeometry(.17, 12, 8), gold, k * .34, .96, 0, g)) });
  // the city outside: towers get lower the higher you climb
  const wt = ctex(256, 256, g => { g.fillStyle = '#5B6A86'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) { g.fillStyle = shade('#8FA9CC', (Math.random() - .5) * .35); g.fillRect(q * 21.3 + 4, r * 16 + 4, 13, 9) } }), et = ctex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) if (Math.random() < .42) { g.fillStyle = pick(['#FFD79A', '#FFE9C4', '#BFE0FF', '#FFC46B']); g.fillRect(q * 21.3 + 4, r * 16 + 4, 13, 9) } });
  BA.tow = new T.MeshStandardMaterial({ map: wt, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 }); const C = new Batch(), city = BA.city = new T.Group(); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 74; i++) { const side = i % 5 < 3, d = 26 + rn() * 95, w = 7 + rn() * 9, h = 34 + rn() * 46, x = side ? -70 + rn() * 170 : 14 + d, z = side ? -8 - d : -80 + rn() * 130, g = new T.BoxGeometry(w, h, w), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 9, uv.getY(k) * h / 12); C.add(g, BA.tow, x, h / 2 - 44, z) } C.done(city, false); city.children.forEach(m => { m.receiveShadow = false }); BS.add(city);
  // the screen on the wall shows the rival's share price, it falls with every hit
  BA.cc = document.createElement('canvas'); BA.cc.width = 640; BA.cc.height = 300; BA.ct = new T.CanvasTexture(BA.cc); BA.ct.colorSpace = T.SRGBColorSpace; const sm = new T.MeshBasicMaterial({ map: BA.ct, toneMapped: false }); part(6.7, 3.4, .3, dark, 1.2, 2.55, -7.6, BS, { r: .1 }); const sc = new T.Mesh(new T.PlaneGeometry(6.35, 2.98), sm); sc.position.set(1.2, 4.25, -7.43); BS.add(sc);
  // things that fly: a coin as big as a table for the rival, a glowing ball for Energy
  BA.coin = new T.Group(); const cn = mesh(geoCyl(.95, .95, .26, 28), gold, 0, 0, 0, BA.coin), cr = mesh(new T.TorusGeometry(.9, .1, 8, 28), brass, 0, .13, 0, BA.coin); cr.rotation.x = Math.PI / 2; cn.castShadow = true; BA.coin.visible = false; BS.add(BA.coin);
  BA.shd = new T.Mesh(new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { o: { value: 0 } }, vertexShader: 'varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);y=position.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float o;varying vec3 n,e;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.6);float g=smoothstep(.93,1.,fract(y*7.))*.25;gl_FragColor=vec4(vec3(.35,.8,1.)*(f+g*.5+.03)*o,1.);}' })); BA.shd.scale.set(4.6, 3.7, 5.4); BA.shd.position.set(-3.6, 0, 0); BA.shd.visible = false; BS.add(BA.shd);
  // two guards of the rival at the desk
  BA.folk = [[8.4, -3.9, -1.35], [8.4, 4.6, -1.75]].map(([x, z, r], i) => { const a = makeAvatar({ key: 'guard' + i, look: 'shades', fit: 'suit', hair: i ? 'buzz' : 'side', hairc: HAIRC[5], skin: SKINS[i ? 3 : 1], shirt: '#1B1F2A', pants: '#1B1F2A', tie: '#1B1F2A' }); a.g.position.set(x, 0, z); a.g.rotation.y = r; BS.add(a.g); const b = blobShadow(.8); b.position.set(x, .02, z); BS.add(b); return a })
}
function arenaLook(f) {
  const [a, b, sc, sp, hs, hg, hp, wg, ac] = ZONES[zoneOf(f)]; BA.sky.uniforms.a.value.set(a); BA.sky.uniforms.b.value.set(b); BA.sky.uniforms.s.value = wg > .6 ? 1 : 0; BA.sun.color.set(sc); BA.hemi.color.set(hs); BA.hemi.groundColor.set(hg); BA.L = [sp, hp, 1.25]; BA.tow.emissiveIntensity = wg; BA.tow.color.set(wg > 1 ? 0x59657F : 0xffffff); BA.acc.color.set(ac); BA.acc.emissive.set(ac); BA.city.position.y = -Math.min(34, 1.15 * Math.min(f, 15) + .2 * f); BA.sun.castShadow = !lowGfx
}
function btChart(v) {
  const L = BT.price; if (v !== undefined) L.push(v); const g = BA.cc.getContext('2d'), W = 640, H = 300; g.fillStyle = '#070B16'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(120,160,220,.16)'; g.lineWidth = 2; for (let y = 90; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  g.font = '900 34px Overpass, Arial'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(BT.r.name.toUpperCase(), 22, 40, 400); const p = Math.round(L[L.length - 1] * 100); g.textAlign = 'right'; g.fillStyle = p < 50 ? '#FF4A5E' : '#37E07A'; g.fillText(p + '%', W - 22, 40);
  const n = Math.max(14, L.length), w = (W - 40) / n; for (let i = 1; i < L.length; i++) { const y0 = 84 + (1 - L[i - 1]) * 190, y1 = 84 + (1 - L[i]) * 190, dn = L[i] < L[i - 1]; g.fillStyle = dn ? '#FF4A5E' : '#37E07A'; g.fillRect(20 + i * w + w * .42, Math.min(y0, y1) - 9, w * .16, Math.abs(y1 - y0) + 18); g.fillRect(20 + i * w + w * .12, Math.min(y0, y1), w * .76, Math.max(6, Math.abs(y1 - y0))) } BA.ct.needsUpdate = true
}
function rivalAvatar(i) { const r = RIVALS[i], o = r[2]; return makeAvatar(Object.assign({ key: 'r' + i, gear: RGEAR[i], skin: SKINS[(i * 5 + 1) % 6], fit: 'suit', hair: 'side' }, o, { hairc: HAIRC[o.hairc === undefined ? i % 10 : o.hairc] })) }

/* ---------- start and end ---------- */
const HOME = [[-2.7, 0], [-3.5, 2.15], [-3.5, -2.15], [-4.9, 3.6], [-4.9, -3.6]], RX = 3.6, OHIT = .72, OLEN = 1.14, RHIT = .99;
const btEl = id => $('#bt' + id), btSay = (t, c) => { const e = btEl('C'); e.className = c || ''; e.innerHTML = t; void e.offsetWidth; e.classList.add('on'); BT.sayT = 1.1 }, btCap = v => '$' + fmt(Math.max(0, v) * 1000);
function btOpen(f, end) {
  if (cine || PU.on || BT.on || !ok3d) return; const keys = towerTeam(); if (!keys.length) { toast('Hire a worker first', 'pink'); return } closePanel(); hideLoot(); $('#hugo').hidden = true; stopAct(pAv); P.vx = P.vz = 0;
  cine = { cp: new T.Vector3(), lp: new T.Vector3(), cut: false, drift: 0, hold: true, battle: true }; app.classList.add('cine', 'fighting'); $('#bt').hidden = false; Object.assign(BT, { on: true, end: !!end, run: { n: 0, cash: 0, items: {} }, farm: 0, hpK: 1, autoT: -1, from: Math.max(0, f - 1), keys, tap: 0 }); btAwake(true); btShut(f)
}
const btGo = f => { BT.from = BT.f; BT.keys = towerTeam(); BT.autoT = -1; btShut(f) };
// AUTO: the team plays alone. Phones keep the screen on while it runs
let awake = null; function btAwake(on) { try { if (on && st.tower.auto && !awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (!BT.on || !st.tower.auto) l.release(); else { awake = l; l.addEventListener('release', () => { if (awake === l) awake = null }) } }, () => 0); else if (awake && !(on && st.tower.auto)) { awake.release(); awake = null } } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && BT.on) btAwake(true) });
function btAutoUI() { const b = btEl('U'), on = !!st.tower.auto; b.setAttribute('aria-pressed', on); b.textContent = on ? 'AUTO on' : 'AUTO off' }
function btAuto() { st.tower.auto = !st.tower.auto; SFX.click(); btAutoUI(); btAwake(true); if (!st.tower.auto) { BT.autoT = -1; btCount() } else if (!btEl('R').hidden) BT.autoT = 4; save() }
// what comes next when nobody taps
function btNextUp() {
  if (BT.end) return BT.won ? BT.f + 1 : endStart(); if (BT.won) { if (BT.first) return BT.f < MAXF ? BT.f + 1 : BT.f; BT.farm++; if (BT.farm >= 10 && st.tower.f < MAXF) { BT.farm = 0; return st.tower.f + 1 } return BT.f } return st.tower.f || 1
}
function btRunOn() { const f = btNextUp(); if (BT.end && !BT.won) { BT.run = { n: 0, cash: 0, items: {} }; BT.hpK = 1 } btGo(f) }
const btCount = () => { const e = $('#btcd'); if (e) e.textContent = BT.autoT > 0 ? 'AUTO goes on in ' + Math.ceil(BT.autoT) : '' };
function btShut(f) { btEl('R').hidden = true; $('#bt').classList.remove('done'); BT.f = f; btPh('shut'); btEl('D').classList.add('shut'); btEl('Dn').textContent = BT.from || 'L'; SFX.clunk(1) }
function btPh(p) { BT.ph = p; BT.t = 0; BT.did = {} }
const btOnce = (k, at, f) => { if (BT.t >= at && !BT.did[k]) { BT.did[k] = 1; f() } };
function btClear() { if (BT.team) BT.team.forEach(m => { BS.remove(m.av.g, m.sh); dropAvatar(m.av); m.sh.geometry.dispose(); m.sh.material.dispose() }); if (BT.riv) { BS.remove(BT.riv.av.g, BT.riv.sh); dropAvatar(BT.riv.av); BT.riv.sh.geometry.dispose(); BT.riv.sh.material.dispose() } BT.team = BT.riv = null; if (BF) BF.clear() }
function btSetup() {
  if (!BS) buildArena(); btClear(); const r = BT.r = rivalAt(BT.f, BT.end); arenaLook(BT.f);
  BT.team = BT.keys.map((k, i) => { const { u } = parseK(k), av = workerAvatar(k), sh = blobShadow(.8); BS.add(av.g, sh); const m = { k, u, av, sh, hx: HOME[i][0], hz: HOME[i][1], pw: power(k), sec: u.sec, x: HOME[i][0], y: 0, z: HOME[i][1], ry: Math.PI / 2, a: null, kn: 0 }; av.g.rotation.y = m.ry; return m });
  const sc = r.big ? 2.2 : 1.85, av = rivalAvatar(r.i), sh = blobShadow(1.5); av.g.scale.setScalar(sc); BS.add(av.g, sh); BT.riv = { av, sh, sc, x: RX, y: 0, kn: 0, vk: 0, h: 3 * sc }; av.g.rotation.y = -Math.PI / 2; av.g.position.set(RX, 0, 0);
  const sum = BT.team.reduce((s, m) => s + m.pw, 0); Object.assign(BT, { sum, hp: sum * 4, hpM: sum * 4, rp: r.pw * (r.big ? 7.4 : 6.6), rpM: r.pw * (r.big ? 7.4 : 6.6), sup: 0, sh: 0, ord: 0, rn: 0, hs: 0, slow: 1, dim: 0, kick: 0, price: [1], tapAt: -9, grade: 0, want: false, combo: 0, best: 0, hits: 0, sayT: 0, cx: 0, lite: null });
  BT.cp = null; btChart(); btEl('N').textContent = r.name; btEl('S').style.setProperty('--sc', TSEC[r.sec]); btEl('Sec').innerHTML = secTag(r.sec, true); BT.hp = BT.hpM * Math.min(1, BT.hpK); btEl('F').textContent = BT.end ? 'Wave ' + BT.f + (st.tower.e ? ', best ' + st.tower.e : '') : 'Floor ' + BT.f + ' of ' + MAXF; btAutoUI(); btBars(true); btEl('H').textContent = ''; btEl('O').className = ''; btEl('G').className = ''; btEl('Gt').textContent = '…';
  view.scene = BS; view.cam = BC; btCam(1); updBattle0(.016); try { drawFrame(); keepShaders() } catch (e) { oops('battle picture', e) }
}
function btLeave() { if (!BT.on || BT.ph === 'leave') return; btEl('R').hidden = true; btPh('leave'); btEl('D').classList.add('shut'); btEl('Dn').textContent = 'L'; SFX.clunk(0) }
function btEnd() {
  btClear(); view.scene = view.cam = null; cine = null; BT.on = false; BT.ph = ''; app.classList.remove('cine', 'fighting'); btAwake(false); if (BT.end && BT.run.n) toast(`Endless run: ${BT.run.n} wave${BT.run.n > 1 ? 's' : ''}, +$${fmt(BT.run.cash)}`, 'gold'); applySky(); drawAll(); save(); setTimeout(() => { btEl('D').classList.remove('shut') }, 30); setTimeout(() => { if (!BT.on) $('#bt').hidden = true }, 520)
}

/* ---------- taps ---------- */
function btTap() {
  if (!BT.on) return; const own = BT.ph === 'own', rv = BT.ph === 'riv'; if (BT.ph === 'intro' && BT.t > .35) { BT.t = Math.max(BT.t, BT.introT - .3); return } if (!own && !rv) return;
  if (BT.grade) return; const d = BT.t - (own ? OHIT : BT.rhit); if (d < -.44 || d > .14) return; const a = Math.abs(d); BT.grade = a < .075 ? 3 : a < .17 ? 2 : 1; btEl('G').classList.add('hit'); setTimeout(() => btEl('G').classList.remove('hit'), 120);
  if (own && d > 0 && BT.did.hit && BT.grade > 1) btStrike(BT.cur, true) // a tap just after the hit still counts, the rest of the damage follows at once
  if (BT.grade === 1) { btWord(d < 0 ? 'EARLY' : 'LATE', '#B7C4D6'); BT.combo = 0; SFX.no() }
}
function btAll() { if (BT.on && BT.sup >= 1 && !BT.want && BT.ph !== 'win' && BT.ph !== 'lose') { BT.want = true; SFX.lvl(); btEl('S').classList.add('go') } }
/* ---------- numbers and bars ---------- */
const bV = new T.Vector3();
function btAt(x, y, z) { bV.set(x, y, z).project(BC); return [(bV.x * .5 + .5) * app.clientWidth, (.5 - bV.y * .5) * app.clientHeight] }
function btNum(t, x, y, z, c, big) { const [a, b] = btAt(x, y, z), d = document.createElement('b'); d.textContent = t; d.style.cssText = `left:${Math.round(clamp(a + rnd(-14, 14), 40, app.clientWidth - 40))}px;top:${Math.round(Math.max(92 * parseFloat(app.style.getPropertyValue('--k') || 1), b))}px;color:${c}`; if (big) d.className = 'big'; const p = btEl('P'); p.appendChild(d); while (p.children.length > 9) p.firstChild.remove(); setTimeout(() => d.remove(), 950) }
function btWord(t, c) { btSay(`<b style="color:${c}">${t}</b>`, 'w') }
function btBars(now) {
  const q = (id, v) => { const e = btEl(id), s = 'scaleX(' + clamp(v, 0, 1).toFixed(3) + ')'; if (e.style.transform !== s) e.style.transform = s }; q('A', BT.hp / BT.hpM); q('B', BT.rp / BT.rpM); if (now) { q('A2', 1); q('B2', 1) } else { q('A2', BT.hp / BT.hpM); q('B2', BT.rp / BT.rpM) } q('E', BT.sup); const a = btCap(BT.hp), b = btCap(BT.rp); if (btEl('An').textContent !== a) btEl('An').textContent = a; if (btEl('Bn').textContent !== b) btEl('Bn').textContent = b; const s = btEl('S'), on = BT.sup >= 1; if (s.classList.contains('on') !== on) s.classList.toggle('on', on)
}
/* ---------- hits ---------- */
const KIND = { Finance: 'swing', 'Real estate': 'slam', Tech: 'cast', Energy: 'cast', Leisure: 'spin', All: 'slam' };
const btChest = () => new T.Vector3(BT.riv.x - .75 * BT.riv.sc, BT.riv.h * .52, .5);
function btStop(t) { BT.hs = Math.max(BT.hs, RM ? 0 : t) }
// one of your people hits. extra: the tap came just after the hit, add only what the tap is worth
function btStrike(m, extra) {
  const g = BT.grade, q0 = st.tower.auto ? 1 : .8, q = [q0, .8, 1.25, 1.6][g] * (g === 3 && m.sec === 'Finance' ? 1.2 : 1), str = secMul(m.sec, BT.r.sec), dmg = m.pw * str * (extra ? q - q0 : q) * rnd(.96, 1.04), p = btChest(), c = TSEC[m.sec], P_ = extra ? .5 : [.6, .6, .85, 1.15][g] + (str > 1 ? .12 : 0);
  if (!extra) {
    if (m.sec === 'Finance') { BF.slash(p, '#FFE27A', 2.1 * P_, rnd(-.9, -.3)); BF.cubes(p, '#FFC928', 10, P_) } if (m.sec === 'Leisure') BF.slash(p, '#FF9CC2', 2.2 * P_, rnd(.3, .9));
    if (m.sec === 'Tech') { const h = new T.Vector3(m.x + 1, 2, m.z); BF.bolt(h, p, '#7CE8FF', .9); BF.bolt(h, p, '#FFFFFF', .5, { d: .04 }) } if (m.sec === 'Real estate' || m.sec === 'All') { BF.ring(new T.Vector3(p.x, .06, .4), c, 4.2, { o: 2, l: .5 }); BF.smoke(new T.Vector3(p.x, .3, .8), 0xB7A894, 6, 1.1); BF.cubes(p, '#C96A3A', 12, 1) }
  }
  BF.hit(p, c, P_, { ground: 0, c2: m.sec === 'Finance' ? '#FFC928' : c }); btHurt(dmg, P_, str > 1, g === 3); if (extra) return;
  if (m.sec === 'Leisure') { const h = Math.min(BT.hpM - BT.hp, BT.hpM * (g > 1 ? .035 : .02)); if (h > 0) { BT.hp += h; BT.team.forEach(o => BF.rise(new T.Vector3(o.x, .3, o.z), '#6CF08A', 4, .6)); btNum('+' + btCap(h), -4, 3.4, 0, '#7CF59A') } }
  if (m.sec === 'Tech') BT.sh = Math.min(.5, BT.sh + (g > 1 ? .25 : .12)); if (m.sec === 'Real estate') BT.sh = Math.min(.5, BT.sh + (g > 1 ? .28 : .14)); if (!g && st.tower.auto) BT.sup = Math.min(1, BT.sup + .05);
  if (g > 1) { BT.sup = Math.min(1, BT.sup + (g === 3 ? .16 : .1) + (m.sec === 'Energy' ? .07 : 0)); BT.combo++; BT.best = Math.max(BT.best, BT.combo); BT.hits++ } if (g === 3) btWord('PERFECT' + (BT.combo > 2 ? ' ×' + BT.combo : ''), '#FFE14A'); else if (g === 2) btWord('GOOD', '#8CF06A')
}
function btHurt(dmg, P_, str, crit) {
  const R_ = BT.riv, p = btChest(); BT.rp = Math.max(0, BT.rp - dmg); R_.vk += 5.5 * P_; R_.av.squash = Math.max(R_.av.squash, .1 + .1 * P_); if (BT.ph !== 'riv') playAct(R_.av, 'ouch', { full: true, sp: 1.15, fade: .06 }); R_.av.mood = 'wow'; R_.av.moodT = .6;
  btNum('-' + btCap(dmg), p.x + .4, R_.h * .86, 0, str ? '#FFD24A' : '#FFFFFF', crit || P_ > 1.2); btStop(P_ > 1.4 ? .16 : P_ > 1 ? .1 : .05); BSH.add(.2 + .28 * P_); BT.kick = Math.max(BT.kick, .5 * P_); btChart(BT.rp / BT.rpM);
  noise(.12, 700 + 500 * P_, .3, 'lowpass'); tone(170, .16, 'square', .07, 0, 60); tone(90, .22, 'sine', .3 * Math.min(1.2, P_), 0, 38); if (crit) { tone(1320, .3, 'triangle', .08, .02); tone(1980, .35, 'sine', .05, .06) } if (str && !BT.did.str) { BT.did.str = 1; btNum('STRONG', p.x - .3, R_.h * 1.02, 0, '#FFD24A') }
  if (BT.rp <= 0 && BT.ph !== 'win') btWin()
}
function btGuard(dmg, big) {
  const g = BT.grade, sv = BT.sh, k = g === 3 ? .12 : g === 2 ? .42 : !g && st.tower.auto ? .75 : 1, d = dmg * k * (1 - sv); BT.sh = 0; BA.shd.userData.t = sv > 0 || g > 1 ? .5 : 0; const c = g === 3 ? '#7CE8FF' : g === 2 ? '#8CB8FF' : '#FF4A3C', mid = new T.Vector3(-2.2, 1.7, .3);
  BF.hit(mid, c, g > 1 ? .9 : big ? 1.6 : 1.15, { ground: 0 }); if (g < 2) BF.smoke(new T.Vector3(-3, .3, .5), 0x9A8F88, 7, 1.3); BT.hp = Math.max(0, BT.hp - d); BSH.add(g > 1 ? .28 : big ? .85 : .6); btStop(g === 3 ? .12 : g === 2 ? .05 : .1); BT.kick = .5;
  BT.team.forEach((m, i) => { m.kn = g === 3 ? .15 : g === 2 ? .5 : big ? 2 : 1.2; if (g > 1) playAct(m.av, 'blockp', { full: true, from: .1, sp: 1, fade: .04 }); else playAct(m.av, 'ouch', { full: true, sp: .85, fade: .05 }); m.av.squash = .16; m.av.mood = g > 1 ? 'focus' : 'sad'; m.av.moodT = .9 });
  if (g > 1) { tone(g === 3 ? 1046 : 660, .25, 'triangle', .12); noise(.08, 3600, .25, 'highpass'); BT.combo++; BT.best = Math.max(BT.best, BT.combo); BT.hits++; BT.sup = Math.min(1, BT.sup + (g === 3 ? .14 : .08)) } else { noise(.35, 420, .4, 'lowpass'); tone(80, .4, 'sine', .4, 0, 30); BT.combo = 0 }
  if (d > 0) btNum('-' + btCap(d), -3.2, 3.6, .5, '#FF7A6B', k === 1); if (g === 3) { btWord('PERFECT BLOCK', '#7CE8FF'); BT.lite = .16 } else if (g === 2) btWord('BLOCKED', '#A9CCFF'); else if (sv > 0) btWord('SHIELD', '#7CD8FF');
  if (BT.hp <= 0) btLose()
}
function btWin() {
  BT.face = app.clientHeight > app.clientWidth ? .5 : .75; const f = BT.f, R_ = BT.riv, p = btChest(); btPh('win'); btEl('O').className = ''; btStop(.17); BT.slow = .24; BSH.add(1); BT.kick = 1.3; BF.hit(p, '#FFD24A', 2, { ground: 0 }); BF.ring(p, '#FFFFFF', 7, { l: .6 }); for (let i = 0; i < 3; i++) BF.cubes(p, ['#FFC928', '#FFE27A', '#37E07A'][i], 14, 1.5, { d: i * .05 }); playAct(R_.av, 'ko', { full: true, fade: .08 }); R_.ko = true; BA.coin.visible = false; SFX.boom(); $('#flash').classList.contains('on') || fadeFlash();
  const first = !BT.end && f > st.tower.f, l = BT.end ? endLoot(f) : first ? towerLoot(f) : reLoot(f); BT.loot = l; BT.first = first; BT.won = true; BT.hpK = BT.end ? BT.hp / BT.hpM + .35 : 1; if (first) { st.tower.f = f; passXP(25) } st.tower.w++; btEl('H').textContent = ''; BT.cash = giveLoot(l);
  if (BT.end) { BT.rec = f > st.tower.e; st.tower.e = Math.max(st.tower.e, f); const q = BT.run; q.n++; q.cash += BT.cash; Object.keys(l.items).forEach(k => { q.items[k] = (q.items[k] || 0) + l.items[k] }) } checkAch(); save()
}
function btLose() { btPh('lose'); BT.won = false; btEl('H').textContent = ''; btEl('O').className = ''; BT.slow = .5; BA.coin.visible = false; SFX.dark(); BT.team.forEach(m => { playAct(m.av, 'ko', { full: true, sp: 1.1, fade: .1 }); m.ko = true; m.av.mood = 'sad'; m.av.moodT = 9 }) }
function btResult(win) {
  const r = BT.r, e = btEl('R'), left = Math.round(BT.rp / BT.rpM * 100), weak = Object.keys(BEATS).find(k => BEATS[k] === r.sec), nx = BT.f + 1;
  const cd = '<p id="btcd" class="cd"></p>'; if (BT.end) e.innerHTML = `<h2${BT.run.n ? '' : ' class="no"'}>${BT.run.n ? 'You reached wave ' + BT.f : esc(r.name) + ' wins'}</h2><p>${BT.run.n && st.tower.e === BT.f - 1 && BT.rec ? '<b>New record!</b> ' : 'Record: wave ' + st.tower.e + '. '}${BT.run.n} rival${BT.run.n === 1 ? '' : 's'} beaten in this run.</p>${BT.run.n ? `<div class="lts">${lootHTML(BT.run, BT.run.cash)}</div>` : ''}${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button><button class="btn lime" data-b="on">New run</button></div>`;
  else e.innerHTML = win ? `<h2>${BT.first ? (BT.f === MAXF ? 'Top of the tower!' : 'Floor ' + BT.f + ' cleared') : 'Floor ' + BT.f + ' beaten again'}</h2><p>${BT.first && BT.f === ENDF ? '<b>Endless mode is open now!</b>' : esc(r.name) + ' is broke.' + (BT.best > 2 ? ' Best combo ×' + BT.best + '.' : '')}</p><div class="lts">${lootHTML(BT.loot, BT.cash)}</div>${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button>${BT.first && nx <= MAXF ? `<button class="btn lime" data-b="next">Up to floor ${nx}</button>` : '<button class="btn lime" data-b="again">Fight again</button>'}</div>`
    : `<h2 class="no">${esc(r.name)} wins</h2><p>${left}% of the capital was left. ${BT.hits < 6 ? 'Tap when the ring closes: it hits up to twice as hard and blocks damage.' : `${weak} workers are strong here. Rarer workers, stars and Gold, Diamond or Rainbow make your 5 stronger.`}</p>${cd}<div class="rb"><button class="btn g" data-b="out">Leave</button>${st.tower.f && BT.f > st.tower.f ? `<button class="btn aqua" data-b="farm">Farm ${st.tower.f}</button>` : ''}<button class="btn lime" data-b="again">Try again</button></div>`;
  e.hidden = false; BT.autoT = st.tower.auto ? (win ? 3 : 5) : -1; btCount(); $('#bt').classList.add('done'); if (win) { SFX.fan(); setTimeout(() => SFX.coin(), 350) }
}

/* ---------- every frame ---------- */
function btRing(k, col, x, y, z) { // the closing ring: on the target and around the button
  const e = btEl('O'), b = btEl('Gr'); if (k === null) { if (e.className) { e.className = ''; b.style.opacity = 0 } return } const [a, c] = btAt(x, y, z), s = 1 + 1.7 * clamp(1 - k, 0, 1); if (e.className !== 'on ' + col) { e.className = 'on ' + col; b.style.opacity = 1; btEl('G').className = col } e.style.transform = `translate(${a.toFixed(1)}px,${c.toFixed(1)}px)`; e.firstChild.style.transform = `scale(${s.toFixed(3)})`; b.style.transform = `scale(${(1 + .75 * clamp(1 - k, 0, 1)).toFixed(3)})`
}
function btMove(m, i, dt) { // where one of your people is, from their own attack clock
  const a = m.a; let x = m.hx, z = m.hz, y = 0, mode = 'idle', sp = 0, spin = 0; m.kn = Math.max(0, m.kn - dt * 5); x -= m.kn * .5;
  if (a) {
    a.t += dt; const t = a.t, tx = BT.riv.x - 1.15 * BT.riv.sc - .45, tz = m.hz * .18 + .25, k = a.kind;
    if (k === 'cast') { const q = smooth(t / .3) * (1 - smooth((t - .9) / .3)); x += 1 * q } else {
      const jump = k === 'slam', p = clamp((t - (jump ? .2 : 0)) / (jump ? .46 : .42), 0, 1), b = clamp((t - .94) / .36, 0, 1), q = (jump ? p : ease01(p)) * (1 - ease01(b)); x = lerp(m.hx, tx, q); z = lerp(m.hz, tz, q); if (jump) y = Math.sin(p * Math.PI) * 2.9; if (b > 0) y = Math.sin(b * Math.PI) * 1.1; if (!jump && p > 0 && p < 1) { mode = 'walk'; sp = 9.5 } if (k === 'spin') spin = smooth((t - .4) / .42) * TAU
    }
    if (t >= 1.32) m.a = null
  }
  m.x = x; m.y = y; m.z = z; const g = m.av.g; g.position.set(x, y, z); if (BT.ph === 'win' && BT.t > .7) m.ry = lerp(m.ry, BT.face, 1 - Math.exp(-dt * 5)); g.rotation.y = m.ry - spin + (m.hz * .06); if (!m.ko) { if (!m.a && !m.av.A.act && BT.ph !== 'win' && BT.ph !== 'intro') playAct(m.av, 'guard', { full: true, loop: 1e9, sp: 1 + i * .05, fade: .2 }) } else if (m.av.A.act && m.av.A.act.name === 'ko' && m.av.A.act.t > 1.45) m.av.A.act.sp = 0;
  animAvatar(m.av, dt, mode, sp, 0); m.sh.position.set(x, .02, z); m.sh.material.opacity = clamp(1 - y * .22, .25, 1) * (lowGfx ? 1 : .55)
}
function updBattle0(dt) { // everything that moves in the scene
  BT.team.forEach((m, i) => btMove(m, i, dt)); const R_ = BT.riv, av = R_.av, a = av.A.act; R_.vk -= R_.kn * 60 * dt; R_.vk *= Math.exp(-9 * dt); R_.kn = clamp(R_.kn + R_.vk * dt, -.4, 1.4); R_.x = RX + R_.kn; av.g.position.set(R_.x, R_.y, 0);
  if (R_.ko) { if (a && a.name === 'ko' && a.t > 1.45) a.sp = 0 } else if (!a && BT.ph !== 'intro' && BT.ph !== 'lose') playAct(av, 'guard', { full: true, loop: 1e9, sp: .8, fade: .25 }); animAvatar(av, dt, 'idle', 0, 0); R_.sh.position.set(R_.x, .021, 0); R_.sh.material.opacity = lowGfx ? 1 : .55;
  BA.folk.forEach(f => animAvatar(f, dt, 'idle', 0, 0)); const s = BA.shd, u = s.userData; if (u.t > 0) { u.t -= dt; s.visible = true; s.material.uniforms.o.value = 1.7 * clamp(u.t / .5, 0, 1); s.scale.set(4.6 + (.5 - u.t), 3.7 + (.5 - u.t), 5.4 + (.5 - u.t)) } else s.visible = BT.sh > 0 && BT.ph !== 'win' && BT.ph !== 'lose', s.visible && (s.material.uniforms.o.value = .34 + Math.sin(clock * 5) * .08);
  const d = 1 - BT.dim * .55; BA.sun.intensity = BA.L[0] * d; BA.hemi.intensity = BA.L[1] * d; BA.fill.intensity = BA.L[2] * d; BF.update(dt)
}
const bP = new T.Vector3(), bL = new T.Vector3(), bA = new T.Vector3();
function btCam(k) {
  const por = app.clientHeight > app.clientWidth, R_ = BT.riv, big = BT.r.big ? 1 : 0; let f = por ? 56 : 40; if (por) { bP.set(-13.6, 7.4, 4.2); bL.set(1.6, 2.5 + big * .3, -.1) } else { bP.set(-7.6 - big * .5, 4.4, 10 + big * .7); bL.set(.55, 2.35 + big * .35, -.4) }
  if (BT.ph === 'intro') { const t = BT.t, p = ease01(clamp((t - BT.introT + .95) / .95, 0, 1)), e = clamp(t / (BT.introT - .6), 0, 1); bA.set(R_.x - (por ? 5.6 : 4.4) + e * .5, .9 + e * .35, por ? 1.6 : 2.7 - e * .6); bP.lerpVectors(bA, bP, p); bA.set(R_.x, R_.h * .62, 0); bL.lerpVectors(bA, bL, p); k = 1 }
  else if (BT.ph === 'win') { const e = ease01(clamp(BT.t / .5, 0, 1)); bA.set(R_.x - 5.4, 2.4, por ? 3 : 6.4); bP.lerp(bA, e * .62); bA.set(R_.x + .6, 1.3, 0); bL.lerp(bA, e * .7); if (BT.t > .75) { const q = ease01(clamp((BT.t - .75) / .8, 0, 1)); if (por) bA.set(-.4, 3.6, 9.6); else bA.set(1.6, 2.5, 8.6); bP.lerp(bA, q); if (por) bA.set(-3.7, .4, 0); else bA.set(-.9, 1.7, -.4); bL.lerp(bA, q) } }
  else { const c = BT.cx; bP.x += c * .9; bP.z -= Math.abs(c) * .5; bL.x += c * 1.1; if (BT.dim) { bP.lerp(bL, .12 * BT.dim) } }
  if (!BT.cp) { BT.cp = bP.clone(); BT.cl = bL.clone(); BT.fv = f } BT.cp.lerp(bP, k); BT.cl.lerp(bL, k); BT.fv = lerp(BT.fv, f - BT.kick * 5, Math.min(1, k * 2.5)); BC.position.copy(BT.cp); BC.lookAt(BT.cl); if (Math.abs(BC.fov - BT.fv) > .01) { BC.fov = BT.fv; BC.updateProjectionMatrix() }
}
function updBattle(dt0) {
  if (!BT.on) return; const ph = BT.ph;
  if (ph === 'shut') { BT.t += dt0; if (BT.t > .5) { btSetup(); btPh('count') } return }
  if (ph === 'count') { BT.t += dt0; const n = Math.round(lerp(BT.from, BT.f, ease01(clamp(BT.t / .65, 0, 1)))); if (String(n || 'L') !== btEl('Dn').textContent) { btEl('Dn').textContent = n || 'L'; SFX.tick(n) } if (BT.t > .8) { BT.introT = BT.from === BT.f || (BT.from && (st.tower.auto || BT.end)) ? 1.2 : 2.5; BT.from = BT.f; btPh('intro'); btEl('D').classList.remove('shut'); SFX.ding() } return }
  if (ph === 'leave') { BT.t += dt0; if (BT.t > .5) btEnd(); return }
  let dt = dt0; if (BT.hs > 0) { BT.hs -= dt0; dt = dt0 * .05 } else dt = dt0 * BT.slow; BT.t += dt; const t = BT.t, R_ = BT.riv; BT.kick = Math.max(0, BT.kick - dt0 * 3.2); if (BT.sayT > 0) { BT.sayT -= dt0; if (BT.sayT <= 0) btEl('C').classList.remove('on') }
  let cx = 0, dim = 0;
  if (ph === 'intro') {
    btOnce('n', .1, () => { btEl('C').className = ''; btEl('C').innerHTML = `<small>${BT.end ? 'Wave ' : 'Floor '}${BT.f}</small><b>${esc(BT.r.name)}</b><i>${esc(BT.r.say)}</i>`; btEl('C').className = 'n on'; BT.sayT = BT.introT - .5; playAct(R_.av, BT.r.big ? 'power' : 'bossy', { full: true, loop: BT.introT - .5, fade: .3 }); if (BT.introT > 2) { SFX.gong(0); R_.av.mood = 'talk'; R_.av.moodT = 1.3 } });
    if (BT.introT > 2) btOnce('st', .55, () => { BSH.add(BT.r.big ? .7 : .35); BF.ring(new T.Vector3(R_.x, .06, 0), TSEC[BT.r.sec], 5, { o: 2, l: .6 }); BF.smoke(new T.Vector3(R_.x - .5, .2, .8), 0xA9AEBB, 6, 1.4); noise(.4, 300, .4, 'lowpass') });
    btOnce('c', BT.introT - .8, () => BT.team.forEach((m, i) => { if (i % 2 === 0) playAct(m.av, 'power', { full: true, loop: .7, fade: .15 }) })); if (t >= BT.introT) { btSay('<b>GO!</b>', 'w'); SFX.bell(); btNext() }
  }
  if (ph === 'own') {
    const m = BT.cur; cx = .75; btOnce('s', 0, () => { const kd = KIND[m.sec]; m.a = { t: 0, kind: kd } }); const cl = { swing: ['swing', .475], slam: ['slam', .5], cast: ['cast', .5], spin: ['swing', .475] }[KIND[m.sec]]; btOnce('p', OHIT - cl[1], () => playAct(m.av, cl[0], { full: true, fade: .08 }));
    if (KIND[m.sec] === 'cast') btOnce('ch', .16, () => BF.charge(new T.Vector3(m.x + 1.3, 1.9, m.z), TSEC[m.sec], .45, 14, 1.6)); if (m.sec === 'Energy') btOnce('orb', OHIT - .17, () => { const a = new T.Vector3(m.x + 1.6, 2, m.z); BF.add({ k: FK.glow, p: a, to: btChest(), c: '#FFD24A', s0: 1.1, s1: .8, l: .17, fo: .95, b: 1.6 }); BF.add({ k: FK.core, p: a, to: btChest(), c: '#FFF3C0', s0: .6, s1: .5, l: .17, add: 0, fo: .95 }) });
    if (t < OHIT + .05) { const p = btChest(); btRing(clamp((t - .06) / (OHIT - .06), 0, 1), 'own', p.x + .5, R_.h * .55, .2) } else btRing(null); btOnce('hit', OHIT, () => { btStrike(m); }); if (BT.ph === 'own' && t >= OLEN) btNext()
  }
  if (ph === 'riv') {
    const big = BT.bigA, H = BT.rhit; cx = -.55; dim = big ? smooth(t / .4) * (1 - smooth((t - H) / .25)) * .75 : 0; const thr = BT.rk === 1;
    btOnce('s', 0, () => { const sp = RHIT / H; playAct(R_.av, thr ? 'rthrow' : 'rslam', { full: true, sp, fade: .12 }); R_.av.mood = 'focus'; R_.av.moodT = H; if (big) { btSay('<b style="color:#FF5A48">BIG ATTACK</b>', 'w'); SFX.riser() } else tone(150, .5, 'sawtooth', .05, 0, 320); BF.charge(new T.Vector3(R_.x - .5, R_.h * .95, .3), '#FF4A3C', H * .8, big ? 26 : 14, big ? 3.4 : 2.3) }); BA.glow.intensity = 40 * smooth(t / (H * .8)) * (1 - smooth((t - H) / .15)) * (big ? 1.7 : 1);
    if (thr) { const q = clamp((t - H + .24) / .24, 0, 1), c = BA.coin; c.visible = t > H - .66 && t < H; if (q <= 0) c.position.set(R_.x + .3, R_.h * 1.12, .7); else c.position.set(lerp(R_.x + .3, -2.4, q), lerp(R_.h * 1.12, 1.7, q) + Math.sin(q * Math.PI) * .6, lerp(.7, .3, q)); c.rotation.set(t * 9, 0, t * 5); c.scale.setScalar(clamp((t - H + .66) / .2, .01, 1) * (big ? 1.7 : 1.1)) }
    else { R_.y = Math.sin(clamp((t - H + .42) / .42, 0, 1) * Math.PI) * (big ? 1.6 : .8); btOnce('w', H - .03, () => { for (let i = 0; i < 4; i++) BF.ring(new T.Vector3(R_.x - 1.4 - i * 1.25, .07, .2), i % 2 ? '#FFB08A' : '#FF5A48', 3 + i * .5, { o: 2, l: .36, d: i * .035 }); BF.smoke(new T.Vector3(R_.x - 1.5, .2, .6), 0xA39A94, 8, 1.4) }) }
    if (t < H + .05) btRing(clamp((t - H + .95) / .95, 0, 1), 'blk', -3.3, 1.9, .3); else btRing(null); btOnce('hit', H + .065, () => { btGuard(BT.r.pw * .52 * (1 + .13 * (BT.rn - 1)) * (big ? 1.7 : 1) * rnd(.96, 1.04), big) }); if (BT.lite) btOnce('ctr', H + .2, () => { const w = BT.lite; BT.lite = null; const p = btChest(); BF.bolt(new T.Vector3(-2, 1.8, .3), p, '#7CE8FF', 1); BF.hit(p, '#7CE8FF', .7); btHurt(BT.sum * w * 1.6, .7) }); if (BT.ph === 'riv' && t >= H + .55) { R_.y = 0; BA.glow.intensity = 0; btNext() }
  }
  if (ph === 'sup') {
    dim = smooth(t / .25) * (1 - smooth((t - 1.75) / .3)); cx = .6; btOnce('s', 0, () => { btSay('<b style="color:#FFD24A">ALL IN!</b>', 'w hu'); SFX.riser(); BT.team.forEach(m => { playAct(m.av, 'power', { full: true, loop: .5, fade: .1 }); BF.charge(new T.Vector3(m.x, 1.8, m.z), TSEC[m.sec], .5, 9, 1.8) }) });
    BT.team.forEach((m, i) => { const at = .55 + i * .13; btOnce('j' + i, at, () => { m.a = { t: .2, kind: 'slam' }; playAct(m.av, 'slam', { full: true, from: .2, fade: .06 }) }); btOnce('h' + i, at + .46, () => { const p = btChest(), c = TSEC[m.sec], last = i === BT.team.length - 1, d = m.pw * secMul(m.sec, BT.r.sec) * 1.7; p.x += rnd(-.4, .4); p.y += rnd(-.9, .9); BF.hit(p, c, last ? 2 : .85, { ground: 0 }); BF.slash(p, c, last ? 3.6 : 2, rnd(-1.5, 1.5)); if (BT.ph === 'sup') btHurt(d, last ? 1.9 : .75, false, last) }) }); if (BT.ph === 'sup' && t >= .55 + BT.team.length * .13 + 1.05) btNext()
  }
  if (ph === 'win') {
    if (t > .32) BT.slow = 1; btOnce('d', .62, () => { BSH.add(.6); BF.smoke(new T.Vector3(R_.x + 1, .2, .6), 0xA9AEBB, 10, 1.8); BF.ring(new T.Vector3(R_.x + 1, .06, 0), '#FFFFFF', 6, { o: 2, l: .6 }); noise(.4, 260, .5, 'lowpass') }); btOnce('ch', .7, () => { BT.team.forEach((m, i) => { m.a = null; stopAct(m.av); playAct(m.av, ['cheer', 'raise', 'cheer', 'dance', 'cheer'][i], { full: true, loop: 60, fade: .2 }); m.av.mood = 'happy'; m.av.moodT = 60 }) });
    for (let i = 0; i < 5; i++) btOnce('co' + i, .8 + i * .22, () => BF.cubes(new T.Vector3(rnd(-6, -1), 6.5, rnd(-2, 2)), pick(['#FFC928', '#FF5C93', '#37E07A', '#38BDF8']), 14, 1, { g: 5, l: 1.7 })); if (BT.end) btOnce('r', 1.9, () => btGo(BT.f + 1)); else btOnce('r', 1.75, () => btResult(true)); if (BT.end && BT.ph === 'win') btOnce('lt', .75, () => btSay(`<b style="color:#FFD24A">+$${fmt(BT.cash)}</b>${Object.keys(BT.loot.items).map(k => icon(k)).join('')}`, 'w lo'))
  }
  if (ph === 'lose') { if (t > .4) BT.slow = 1; btOnce('l', .5, () => { stopAct(R_.av); playAct(R_.av, 'cheer', { full: true, loop: 3.4, fade: .2 }); R_.av.mood = 'happy'; R_.av.moodT = 6; R_.y = 0; BA.glow.intensity = 0 }); btOnce('r', 1.7, () => btResult(false)) }
  if (st.tower.auto && BT.sup >= 1 && !BT.want) btAll(); if (BT.autoT > 0 && !btEl('R').hidden) { const o = Math.ceil(BT.autoT); BT.autoT -= dt0; if (BT.autoT <= 0) { btRunOn(); return } if (Math.ceil(BT.autoT) !== o) btCount() }
  if (BT.ph === 'win' || BT.ph === 'lose') { btRing(null); BA.glow.intensity = 0; if (BT.ph === 'win') R_.y = Math.max(0, R_.y - dt * 6) }
  BT.cx = lerp(BT.cx, cx, 1 - Math.exp(-dt0 * 4)); BT.dim = lerp(BT.dim, dim, 1 - Math.exp(-dt0 * 12)); updBattle0(dt); btCam(1 - Math.exp(-dt0 * 7)); BSH.apply(BC, dt0, 1.1); btBars()
}
// who is next: three of yours, the rival, two of yours, the rival. Every third attack of the rival is a big one
function btNext() {
  btRing(null); BT.grade = 0; if (BT.want) { BT.want = false; BT.sup = 0; btEl('S').classList.remove('go'); btPh('sup'); btEl('G').className = ''; btEl('Gt').textContent = '…'; return } const n = BT.team.length, seq = []; for (let i = 0; i < n; i++) { seq.push(i); if (i === Math.min(2, n - 1) || (i === n - 1 && n > 3)) seq.push(-1) } const q = seq[BT.ord++ % seq.length], hint = !st.tower.seen;
  if (q >= 0) { BT.cur = BT.team[q]; btPh('own'); btEl('Gt').textContent = 'HIT'; btEl('G').className = 'own'; if (hint) btEl('H').textContent = 'Tap when the ring closes!' }
  else { BT.rn++; BT.bigA = BT.rn % 3 === 0; BT.rk = BT.rn % 2 ? 0 : 1; BT.rhit = BT.bigA ? 1.35 : RHIT; btPh('riv'); btEl('Gt').textContent = 'BLOCK'; btEl('G').className = 'blk'; if (hint) btEl('H').textContent = 'Now tap to BLOCK!' }
  if (hint && BT.rn > 2) { st.tower.seen = true; btEl('H').textContent = '' }
}
$('#bt').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && b.id !== 'btG') return; e.preventDefault(); btTap() });
$('#bt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'btS') btAll(); if (b.id === 'btU') btAuto(); if (b.id === 'btX') { SFX.click(); btLeave() } const a = b.dataset.b; if (!a || BT.ph === 'shut') return; SFX.click(); if (a === 'out') btLeave(); if (a === 'next') btGo(BT.f + 1); if (a === 'again') btGo(BT.f); if (a === 'farm') btGo(st.tower.f); if (a === 'on') btRunOn() });
addEventListener('keydown', e => { if (!BT.on || e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest && e.target.closest('#btR')) return; e.preventDefault(); btTap() } if (e.code === 'KeyE') btAll(); if (e.code === 'Escape') btLeave() });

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
  for (let i = 0; i < N; i++) { const k = st.hr.s[i]; if (k) { const { u, m, s } = parseK(k); h += `<div class="card wk on" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}</div><div class="wi"><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><span class="in">Own luck ×${+hrLuck(k).toFixed(1)}</span><small><span class="ti">${TIERS[u.t].n}</span></small></div><div class="cb"><button class="btn g sm" data-act="hrback" data-i="${i}">Back to the team</button></div></div>` } else h += `<div class="card"><h3>Free table</h3><small>Pick somebody below</small></div>` }
  h += '</div>'; if (st.hr.log.length) h += `<p class="note">Last hired: ${st.hr.log.map(l => `<b>${esc(l[1])}</b> by ${esc(l[2])}`).join(', ')}. ${fmt(st.hr.n)} deals in total.</p>`;
  if (st.hr.s.length < N) h += H3('Who should recruit?') + '<div class="cards">' + Object.keys(st.inv).filter(k => !st.locks[k]).sort((a, b) => hrLuck(b) - hrLuck(a)).slice(0, 18).map(k => { const { u, m, s } = parseK(k); return `<div class="card wk" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, m)}<b>×${st.inv[k]}</b></div><div class="wi"><h3>${esc(u.name)}${s ? ' <span class="st">' + '★'.repeat(s) + '</span>' : ''}</h3><span class="in">Own luck ×${+hrLuck(k).toFixed(1)}</span><small>${onDesk(k) >= st.inv[k] ? 'At a desk, earns $' + fmt(eff(k)) + '/s' : 'Not at a desk'}</small></div><div class="cb"><button class="btn lime sm" data-act="hrput" data-k="${k}">Make recruiter</button></div></div>` }).join('') + '</div>';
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
  fusSel = fusSel.filter(k => st.inv[k] > 0 && !st.locks[k]); const face = k => { const { u, m } = parseK(k); return `<button class="fs" data-act="fsel" data-k="${k}" style="--rc:${TIERS[u.t].c}"><span class="pw">${faceHTML(u.id, m)}</span><b>${esc(u.name)}</b></button>` }, seen = {};
  const list = Object.keys(st.inv).filter(k => { const p = parseK(k); return !st.locks[k] && p.u.season !== 99 }).sort((a, b) => parseK(b).u.t - parseK(a).u.t || eff(a) - eff(b)).filter(k => { const id = k.split('|')[0], m = k; if (seen[id]) return false; seen[id] = m; return true });
  let h = `<p class="note">Put in three different workers. The right three become one <b>new worker that no briefcase has</b>. A wrong mix costs nothing. If all three are Gold (or have a star), the new one is too.</p><div class="fsl">${[0, 1, 2].map(i => fusSel[i] ? face(fusSel[i]) : '<span class="fs no">?</span>').join('<i>+</i>')}<button class="btn gold" data-act="fuse" ${fusSel.length === 3 ? '' : 'disabled'}>Fuse</button></div>${fusMsg ? `<p class="mnote" role="status">${fusMsg}</p>` : ''}`;
  h += H3('Your workers') + `<div class="fsg">${list.map(k => { const { u, m } = parseK(k); return `<button class="fs${fusSel.some(x => x.split('|')[0] === String(u.id)) ? ' on' : ''}" data-act="fsel" data-k="${k}" style="--rc:${TIERS[u.t].c}"><span class="pw">${faceHTML(u.id, m)}</span><b>${esc(u.name)}</b></button>` }).join('')}</div>`;
  return h + H3(`Recipes ${fusFound()} of ${FUS.length}`) + '<div class="cards">' + FUS.map((r, i) => { const got = st.idx[r.u.id], can = got && r.ids.every(id => fusBest(id).length); return `<div class="card wk${got ? ' on' : ''}" style="--rc:${TIERS[r.u.t].c}"><div class="pw">${faceHTML(r.u.id, 0, !got)}</div><div class="wi"><h3>${got ? esc(r.u.name) : '????'}</h3>${got ? `<span class="in">$${fmt(r.u.inc)}/s</span>` : ''}<small><span class="ti">${TIERS[r.u.t].n}</span><br>${got ? r.ids.map(id => esc(UNITS[id].name)).join(' + ') : r.hint}</small></div>${got ? `<div class="cb"><button class="btn aqua sm" data-act="ffill" data-i="${i}" ${can ? '' : 'disabled'}>${can ? 'Put them in' : 'Somebody is missing'}</button></div>` : ''}</div>` }).join('') + '</div>'
}

/* ================= INVEST PASS, HOLDING, HOSTILE TAKEOVER ================= */
/* ---------- Invest Pass: 30 levels in 28 days, a free row and a premium row ---------- */
const PASS_D = 28, PASS_N = 30, PASS_XP = 500, passSeason = () => Math.floor(Date.now() / 864e5 / PASS_D), passLeft = () => (passSeason() + 1) * PASS_D - Math.floor(Date.now() / 864e5);
const passLv = () => Math.min(PASS_N, Math.floor(st.pass.xp / PASS_XP));
// [free, premium] of a level: items, clovers (cg, co) or a title (tt)
function passRew(l) {
  const F = { 5: { paint: 1 }, 10: { cg: 1 }, 15: { dust: 1 }, 20: { cg: 2 }, 25: { star: 1 }, 30: { co: 1, tt: 'Season Finisher' } }, Q = { 1: { tt: 'Pass Holder' }, 5: { paint: 2 }, 10: { dust: 1 }, 15: { paint: 2, tt: 'Dealmaker' }, 20: { dust: 2 }, 25: { rainbow: 1 }, 30: { rainbow: 1, tt: 'Wall Street Legend' } }, i = l % 4;
  return [F[l] || [{ lucky: 2 }, { coffee: 2 }, { energy: 1 }, { tax: 1 }][i], Q[l] || [{ potion: 1 }, { lucky: 3 }, { tax: 2 }, { energy: 2 }][i]]
}
const rewTxt = r => Object.keys(r).map(k => k === 'tt' ? 'Title “' + r[k] + '”' : r[k] + ' ' + (k === 'cg' ? 'Green clover' : k === 'co' ? 'Golden clover' : ITEMS[k][0]) + (r[k] > 1 && k !== 'coffee' ? 's' : '')).join(', ');
function passCheck() { const s = passSeason(); if (st.pass.s !== s) { if (st.pass.s) st.gp.ipass = false; st.pass = { s, xp: 0, got: [], pgot: [] } } } // premium counts for one season
function passXP(n) { passCheck(); const a = passLv(); st.pass.xp = Math.min(PASS_N * PASS_XP, st.pass.xp + n); const b = passLv(); if (b > a && st.tut >= TDONE) toast('Invest Pass level ' + b + '! Pick up your reward in Quests', 'gold') }
let passT = 0; function passTick(dt) { passT += dt; if (passT < 20) return; passT -= 20; passXP(1) } // playing gives 180 per hour, quests give the most
const passOpen = () => { let n = 0; for (let l = 1; l <= passLv(); l++) { if (!st.pass.got.includes(l)) n++; if (st.gp.ipass && !st.pass.pgot.includes(l)) n++ } return n };
function passTake() { passCheck(); let n = 0; const get = r => { const o = Object.assign({}, r); if (o.tt) { if (!st.xtitles.includes(o.tt)) st.xtitles.push(o.tt); delete o.tt } grant(o); n++ }; for (let l = 1; l <= passLv(); l++) { const [f, p] = passRew(l); if (!st.pass.got.includes(l)) { st.pass.got.push(l); get(f) } if (st.gp.ipass && !st.pass.pgot.includes(l)) { st.pass.pgot.push(l); get(p) } } if (!n) return; SFX.fan(); toast(n + ' pass reward' + (n > 1 ? 's' : '') + ' picked up', 'gold'); drawAll(); save() }
function passHTML() {
  passCheck(); const lv = passLv(), xp = st.pass.xp - lv * PASS_XP, n = passOpen();
  return `<div class="row"><div class="grow"><h3>Level ${lv} of ${PASS_N}</h3><span class="bar gn" style="display:block;margin:6px 0"><b style="width:${lv >= PASS_N ? 100 : xp / PASS_XP * 100}%"></b></span><small>${lv >= PASS_N ? 'Finished!' : fmt(xp) + ' / ' + PASS_XP + ' XP'}. ${passLeft()} day${passLeft() === 1 ? '' : 's'} left. Quest 100 XP, all three 200, first win on a tower floor 25, fusion 100, IPO 300, playing 180 per hour.</small></div><button class="btn lime" data-act="ptake" ${n ? '' : 'disabled'}>${n ? 'Take ' + n : 'Nothing yet'}</button></div>
  ${st.gp.ipass ? '' : '<div class="row"><div class="grow"><h3>Premium row</h3><small>A second reward on every level. Levels you already have count at once. No worker and no luck is locked behind it.</small></div><button class="btn pink" data-act="buyr" data-id="ipass">100 R$, test it free</button></div>'}
  <div class="pgr"><b>Level</b><b>Free</b><b>Premium</b>${Array.from({ length: PASS_N }, (_, i) => { const l = i + 1, [f, p] = passRew(l), c = (r, got, on) => `<span class="${got ? 'got' : l <= lv && on ? 'can' : ''}">${rewTxt(r)}${got ? ' ✓' : ''}</span>`; return `<b class="${l <= lv ? 'can' : ''}">${l}</b>${c(f, st.pass.got.includes(l), true)}${c(p, st.pass.pgot.includes(l), st.gp.ipass)}` }).join('')}</div>`
}
/* ---------- Holding: after 10 IPOs a deeper restart with bigger, lasting bonuses ---------- */
const HOLD_AT = 10, holdInc = () => Math.pow(3, st.hold.n), holdLuck = () => 1 + .5 * st.hold.n;
let holdArm = false;
function doHolding() {
  if (st.ipo < HOLD_AT || cine || BT.on) return; const board = towerTeam(), f = fresh(), hn = st.hr.n;
  ['cash', 'ipo', 'shares', 'goal0', 'up', 'sup', 'inv', 'locks', 'desks', 'items', 'boost', 'pity', 'pityL', 'hr'].forEach(k => { st[k] = f[k] }); st.luckyArmed = false; st.armed = null; st.coach.hold = ''; st.coach.holdP = 0; st.hold.n++; st.hold.board = board; st.to.on = false; st.to.ev = null; PU.wait.length = 0; st.hr.n = hn;
  if (st.charms.eq.length > charmSlots()) st.charms.eq.length = charmSlots(); curFloor = 0; st.floor = 0; [4, 5, 9].forEach(i => { st.inv[keyOf(i, 0, 0)] = 1; st.idx[i] = true }); bestPlace(false); closePanel(); checkAch(); drawAll(); save();
  ipoDoneHtml = `<p class="big">Holding ${st.hold.n} founded!</p><div class="row"><div class="grow"><h3>Income ×${fmt(holdInc())} and luck ×${holdLuck()} forever</h3><small>The luck cap of every briefcase grows too.</small></div></div><div class="row"><div class="grow"><h3>Your board of directors</h3><small>${board.map(k => esc(parseK(k).u.name)).join(', ')} fight for you in the Rival Tower. They do not sit at desks any more.</small></div></div><div class="row"><div class="grow"><h3>All HR tables are open</h3><small>From the first minute, and the Fusion Lab too.</small></div></div><button class="btn lime" data-act="close">Let's go!</button>`;
  if (ok3d) ipoCinematic({ n: 0, hold: st.hold.n, moved: true, grow: true }); else openPanel('ipodone')
}
function holdHTML() {
  if (st.ipo < 8 && !st.hold.n) return ''; const ok = st.ipo >= HOLD_AT;
  return H3('Holding') + `<div class="row"><div class="grow"><h3>${st.hold.n ? 'You own ' + st.hold.n + ' holding' + (st.hold.n > 1 ? 's' : '') + ': income ×' + fmt(holdInc()) + ', luck ×' + holdLuck() : 'Found a holding'}</h3><small>${ok ? '' : `Possible from IPO ${HOLD_AT}. `}You start again in the garage at IPO 0, without your workers, shares and share upgrades. Each holding gives <b>income ×3 and luck +50% forever</b> (the cap grows too) and opens all HR tables. You keep the index, recipes, coaches, charms, decor, clovers, titles, tower floors and passes. Your 5 rarest investors become the board and keep fighting in the tower.</small></div>${ok ? `<button class="btn pink" data-act="holding">${holdArm ? 'Press again to confirm' : 'Found holding ' + (st.hold.n + 1)}</button>` : ''}</div>`
}
/* ---------- Hostile takeover: only for players who switch it on. In the prototype the others are sample players ---------- */
const TO_AT = 2, TO_T = 600, toOpen = () => st.ipo >= TO_AT || st.hold.n > 0;
// three different people, better than what your own deals bring (luck ×60). Price: 30 minutes of what they earn, at least 2 minutes of your income
function toOffers() { const L = []; for (let i = 0; L.length < 3 && i < 60; i++) { const t = clamp(Math.max(rollTier(luckNow() * 60), st.best - 3), 3, 9), u = pick(pool(t)); if (L.some(o => o.id === u.id)) continue; const m = Math.random() < .06 ? 1 : 0; L.push({ who: BOTS[Math.floor(Math.random() * BOTS.length)][0], id: u.id, m, price: Math.ceil(Math.max(5000, baseIncome() * 120, u.inc * MUT[m].m * 1800 * mult())), done: 0 }) } st.to.offers = L }
const TO_P = .55; // chance that the worker says yes. No: half of the money comes back
function toTry(i) { const o = st.to.offers[i]; if (!st.to.on || !o || o.done || st.cash < o.price) return; st.cash -= o.price; if (Math.random() < TO_P) { o.done = 1; st.to.w++; const u = UNITS[o.id], a = addUnit(u, o.m), e = { u, m: o.m, isNew: a.isNew, k: a.k, sold: a.sold || 0 }; syncDesks(); checkAch(); toast(u.name + ' leaves ' + o.who + ' and works for you now', 'lime'); SFX.fan(); if (!e.sold && u.t >= 5 && ok3d && !st.set.skip) pullLater({ best: e, all: [e], item: null, deskI: -1 }) } else { o.done = 2; st.cash += o.price / 2; toast(UNITS[o.id].name + ' stays with ' + o.who + '. Half of your money is back', 'pink'); SFX.no() } drawAll(); save() }
// somebody wants one of yours: never locked ones, never your 3 best, never above Mythic
function toTarget() { const top = Object.keys(st.inv).sort((a, b) => eff(b) - eff(a)).slice(0, 3); const L = Object.keys(st.inv).filter(k => { const u = parseK(k).u; return !st.locks[k] && !top.includes(k) && u.t >= 2 && u.t <= 6 && u.season !== 99 }); return L.length ? pick(L) : null }
function toTick(dt) {
  const O = st.to; if (!O.on || !toOpen() || BT.on || cine) return; if (O.ev) { O.ev.left -= dt; if (O.ev.left <= 0) toAnswer(false); return }
  O.t -= dt; if (O.t > 0) return; O.t = TO_T; toOffers(); if (cur === 'workers' && tab.wk === 'to') render('workers'); const k = toTarget(); if (!k) return; O.ev = { who: BOTS[Math.floor(Math.random() * BOTS.length)][0], k, left: 40, price: Math.ceil(eff(k) * 300 * mult()) }; SFX.news(); drawEvent()
}
function toAnswer(keep) { const O = st.to, e = O.ev; if (!e) return; if (keep) { if (st.cash < e.price) { toast('Not enough money', 'pink'); return } st.cash -= e.price; O.d++; toast(parseK(e.k).u.name + ' stays with you', 'lime'); SFX.coin() } else if (st.inv[e.k] > 0) { removeUnit(e.k, 1); const g = eff(e.k) * 900 * mult(); st.cash += g; O.l++; if (st.set.autoPlace) bestPlace(false); else syncDesks(); toast(parseK(e.k).u.name + ' went to ' + e.who + '. You got $' + fmt(g), 'gold'); SFX.coin() } O.ev = null; drawAll(); drawEvent(); save(); if (cur === 'workers') render('workers') }
const toBar = () => { const e = st.to.ev, u = parseK(e.k).u; return `<div class="pink evbox to">${esc(e.who)} wants your ${esc(u.name)}! ${e.left > 20 ? '40' : e.left > 10 ? '20' : '10'} s<span class="acts"><button class="btn lime sm" data-to="1">Keep, $${fmt(e.price)}</button><button class="btn g sm" data-to="0">Let go, +$${fmt(eff(e.k) * 900 * mult())}</button></span></div>` };
function toHTML() {
  if (!toOpen()) return `<div class="row"><div class="grow"><h3>Hostile takeover opens at IPO ${TO_AT}</h3><small>Poach workers from other players. Only for players who switch it on.</small></div></div>`; const O = st.to; if (O.on && !O.offers.length) toOffers();
  let h = `<div class="row"><div class="grow"><h3>Hostile takeover</h3><small>Off: nobody can touch your team. On: you can poach workers from other players, and about every 10 minutes somebody wants one of yours. You can always pay to keep them, or let them go for 15 minutes of their income. Locked workers, your 3 best and everybody above Mythic are safe.</small></div><button class="btn ${O.on ? 'lime' : 'g'}" data-act="toon" aria-pressed="${O.on}">${O.on ? 'On' : 'Off'}</button></div>`;
  if (!O.on) return h; h += H3('For grabs') + '<div class="cards">' + O.offers.map((o, i) => { const u = UNITS[o.id]; return `<div class="card wk" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, o.m)}</div><div class="wi"><h3>${esc(u.name)}</h3><span class="in">$${fmt(u.inc * MUT[o.m].m)}/s</span><small><span class="ti">${TIERS[u.t].n}</span>${o.m ? ' <b class="mu m' + o.m + '">' + MUT[o.m].n + '</b>' : ''}<br>works for ${esc(o.who)}</small></div><div class="cb">${o.done ? `<span class="btn g dis">${o.done === 1 ? 'Works for you now' : 'Said no'}</span>` : `<button class="btn lime sm" data-act="totry" data-i="${i}" data-cost="${o.price}">Offer $${fmt(o.price)}</button>`}</div></div>` }).join('') + '</div>';
  return h + `<p class="note">They say yes in ${Math.round(TO_P * 100)}% of all cases. If not, half of your money comes back. New names in ${fmtT(O.t)}. Poached: ${O.w}, defended: ${O.d}, lost: ${O.l}. The other players are samples in this prototype.</p>`
}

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
  else if (st.to.ev && !cine) h = toBar();
  else if (busHere() && !cine) h = `<button class="gold sm" id="evbus">The coach bus is here! Open · ${st.coach.left > 60 ? Math.ceil(st.coach.left / 60) + ' min' : Math.ceil(st.coach.left) + 's'}</button>`;
  else if (rushOn()) h = `<div class="gold evbox">WALL STREET RUSH · ×10 LUCK${st.boost.rush ? ' (' + fmtT(st.boost.rush) + ')' : ''}</div>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; const b = $('#evtax'); if (b) b.onclick = shooTax; const q = $('#evbus'); if (q) q.onclick = () => openPanel('coach'); e.querySelectorAll('[data-to]').forEach(t => { t.onclick = () => toAnswer(t.dataset.to === '1') }) }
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
  const tt = towerTeam(), nx = rivalAt(nextFloor()); $('#bdt').hidden = !(tt.length && st.tower.f < MAXF && teamPower(tt, nx.sec) > nx.pw * 1.05); // strong enough for the next rival
  $('#dd').hidden = st.daily.last === today(); const qd = st.q.list.filter((i, j) => !st.q.got[j] && qVal(i) >= QPOOL[i][2]).length; $('#qd').hidden = !(qd || hourReady() || passOpen()); $('#qs').textContent = st.q.got.filter(Boolean).length + '/3';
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
  { t: () => st.armed ? 'Now INVEST with ' + CLV[0][4] + ' luck!' : 'A lucky clover for you! Tap it.', at: () => st.armed ? '#go' : '#clovers .cl' },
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
let cur = null, tab = { ranks: 'deals', up: 'cash', idx: 'all', it: 'items', tw: 'fl', wk: 'team', qu: 'q' }, resetArm = false, awayHtml = '';
const IPHONE = /iPhone|iPod/.test(navigator.userAgent), FRAMED = window.top !== window.self, STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const SHARE = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 15V3M8 6.5L12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';
const TITLES = { ipodone: 'IPO complete', subway: 'Subway', elevator: 'Elevator', workers: 'Your team', upgrades: 'Upgrades', items: 'Items and charms', index: 'Index', ranks: 'Leaderboards', tower: 'Rival Tower', coach: 'The coach bus', shop: 'Shop', daily: 'Daily reward', quests: 'Daily quests', settings: 'Settings', odds: 'Luck and odds', market: "Hugo's Hot Dogs & Deals", ipo: 'IPO bell', away: 'Welcome back', fs: 'Full screen', move: 'Your progress' };
function openPanel(id) { if (cine || PU.on) return; hideLoot(); cur = id; app.classList.add('panel'); $('#layer').hidden = false; $('#wt').textContent = TITLES[id]; $('.win').dataset.w = id; const ic = document.querySelector(`#hud [data-open=${id}] svg.i`); $('#wi').innerHTML = ic ? ic.outerHTML : ''; render(id); $('#wb').scrollTop = 0; tickHud(); SFX.click(); if (!TOUCH) setTimeout(() => $('#wx').focus(), 0) }
function closePanel() { cur = null; mergeNote = ''; holdArm = false; fusMsg = ''; app.classList.remove('panel'); $('#layer').hidden = true; resetArm = false; cv.focus() }
$('#wx').addEventListener('click', closePanel); $('#scrim').addEventListener('click', closePanel);
function refreshCosts() { document.querySelectorAll('#wb [data-cost]').forEach(b => { b.disabled = (b.dataset.cur === 'sh' ? st.shares : st.cash) < +b.dataset.cost }) }
const H3 = t => `<h3 class="f sub">${t}</h3>`;
const tabsH = (key, list) => `<div class="tabs">${list.map(([k, n]) => `<button class="g" data-act="tab" data-g="${key}" data-t="${k}" aria-pressed="${tab[key] === k}">${n}</button>`).join('')}</div>`;
const QUT = () => [['q', 'Quests'], ['pass', 'Invest Pass' + (passOpen() ? ' (' + passOpen() + ')' : '')]];
const WKT = [['team', 'Team'], ['hr', 'Recruiters'], ['fus', 'Fusion Lab'], ['to', 'Takeover']];
function render(id) {
  const wb = $('#wb'), sc = wb.scrollTop; let h = '';
  if (id === 'workers' && tab.wk !== 'team') h = tabsH('wk', WKT) + (tab.wk === 'hr' ? hrHTML() : tab.wk === 'fus' ? fusHTML() : toHTML());
  else if (id === 'workers') {
    const keysAll = Object.keys(st.inv).sort((a, b) => eff(b, false) - eff(a, false));
    const muts = [['paint', 1, 'Gold'], ['dust', 2, 'Diamond'], ['rainbow', 3, 'Rainbow']].filter(x => st.items[x[0]]);
    const sb = setBonus(), SB = Object.keys(sb).map(k => k + ' +20%'); if (bullBear()) SB.push('Bull & Bear +50%');
    h = (st.ipo || st.hold.n ? tabsH('wk', WKT) : '') + `<div class="bar2"><div class="stat"><small>Income</small><b>$${fmt(income())}/s</b></div><div class="stat"><small>Desks · room ${deskCap()}</small><b>${Math.min(st.desks.length, deskN())}/${deskN()}</b></div>${floorsFor(st.ipo) ? `<div class="stat"><small>Floors</small><b>${floorsFor(st.ipo) + 1}</b></div>` : ''}<div class="stat"><small>Team</small><b>${totalUnits()}/500</b></div><button class="btn lime" data-act="best">Place best</button>${st.gp.amerge ? '<div class="stat"><small>Auto Merge</small><b>On</b></div>' : `<button class="btn pink am" data-act="buyr" data-id="amerge">Auto Merge, ${SHOPP.find(x => x[0] === 'amerge')[3]} R$</button>`}</div>
  ${mergeNote ? `<p class="mnote" role="status">${esc(mergeNote)}</p>` : ''}<p class="note">${SB.length ? 'Set bonus: ' + SB.join(' · ') + '.' : '5 workers of one sector at desks give +20% for that sector.'}${muts.length ? ' Tap Gold, Diamond or Rainbow on a worker to use your items.' : ''}<br><b>Merge</b> turns 3 the same into one ★ that earns ×${STAR}. ${st.gp.amerge ? 'Auto Merge does it for you.' : '<b>Auto Merge</b> does it for you, forever (free to test here).'} <b>Lock</b> keeps a worker safe from selling and merging. <b>Sell</b> pays 1 minute of income.</p><div class="cards">` +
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
    if (tab.it === 'clovers') h += `<p class="note">Only workers at desks find clovers, and only rarely: the rarer the worker, the better the chance. Tap a clover next to your luck to use it. Clovers stay after an IPO.</p><div class="cards">` + CLV.map((c, i) => `<div class="card"><div class="ch"><span class="itc" style="--rc:${c[2]}"><svg viewBox="0 0 18 20"><g fill="${c[2]}"><circle cx="5.5" cy="5.5" r="4"/><circle cx="12.5" cy="5.5" r="4"/><circle cx="5.5" cy="12.5" r="4"/><circle cx="12.5" cy="12.5" r="4"/></g></svg></span><div><h3>${c[1]} <span class="cnt">×${st.cl[c[0]]}</span></h3><small>${c[4]} luck for one deal, above the cap. Always ${CLMIN[i]} or better</small></div></div></div>`).join('') + '</div>';
    if (tab.it === 'craft') h += '<div class="cards">' + [['10 Lucky Deals', '1 Green clover', st.items.lucky >= 10], ['10 Green clovers', '1 Golden clover', st.cl.g >= 10], ['10 Golden clovers', '1 Diamond clover', st.cl.o >= 10], ['3 Gold Paint', '1 Diamond Dust', st.items.paint >= 3], ['5 Diamond Dust', '1 Rainbow Spray', st.items.dust >= 5]].map(([a, b, ok], i) => `<div class="card${ok ? '' : ' off'}"><h3>${a}</h3><small>→ ${b}</small><button class="btn lime" data-act="craft" data-i="${i}" ${ok ? '' : 'disabled'}>Craft</button></div>`).join('') + '</div>';
  }
  if (id === 'index') {
    const done = idxTiers(); h = tabsH('idx', [['all', 'Workers'], ['season', 'Special'], ['ach', 'Achievements']]);
    if (tab.idx === 'all') h += `<div class="row"><div class="grow"><small>Found</small><div class="big">${idxFound()} / ${CORE.length}</div></div><div class="grow"><small>Full rarities</small><div class="big">${done} (luck +${done * 5}%)</div></div></div><div class="grid">` + CORE.map(u => st.idx[u.id] ? `<div class="ix" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id)}</div><b>${esc(u.name)}</b><small><span class="ti">${TIERS[u.t].n}</span><br>IR:${u.tk}, $${fmt(u.inc)}/s<br>${ABIL[u.id] ? '★ ' + ABIL[u.id][0] : u.sec}</small></div>` : `<div class="ix no" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, 0, true)}</div><b>????</b><small><span class="ti">${TIERS[u.t].n}</span></small></div>`).join('') + '</div>';
    if (tab.idx === 'season') h += `<p class="note">Seasonal workers are only in briefcases during their month and come back every year. They give no luck bonus, so missing one costs you nothing.</p><div class="grid">` + UNITS.filter(u => u.season && u.season !== 99).map(u => `<div class="ix${st.idx[u.id] ? '' : ' no'}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, 0, !st.idx[u.id])}</div><b>${st.idx[u.id] ? esc(u.name) : '????'}</b><small>${TIERS[u.t].n} · ${['', 'January', 'February', 'March', 'April', 'May', 'June', 'July and August', 'August', 'September', 'October', 'November', 'December'][u.season]}${inSeason(u) ? ' · in briefcases now' : ''}</small></div>`).join('') + '</div>' + H3('Fusions, only from the Fusion Lab') + '<div class="grid">' + FUS.map(({ u }) => `<div class="ix${st.idx[u.id] ? '' : ' no'}" style="--rc:${TIERS[u.t].c}"><div class="pw">${faceHTML(u.id, 0, !st.idx[u.id])}</div><b>${st.idx[u.id] ? esc(u.name) : '????'}</b><small>${TIERS[u.t].n}${st.idx[u.id] ? '<br>$' + fmt(u.inc) + '/s' : ''}</small></div>`).join('') + '</div>';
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
  if (id === 'quests' && tab.qu === 'pass') h = tabsH('qu', QUT()) + passHTML(); else if (id === 'quests') h = tabsH('qu', QUT()) + `<div class="row"><div class="grow"><h3>Play for 1 hour today</h3><small>${st.hour.got ? 'Done, comes back tomorrow' : Math.floor(st.hour.t / 60) + ' / 60 min'} · Reward: 1 Diamond clover</small><span class="bar gn" style="display:block;margin-top:6px"><b style="width:${st.hour.t / HOUR * 100}%"></b></span></div><button class="btn aqua" data-act="hour" ${hourReady() ? '' : 'disabled'}>${st.hour.got ? 'Claimed' : 'Claim'}</button></div>` + st.q.list.map((qi, j) => { const q = QPOOL[qi], v = qVal(qi), done = v >= q[2]; return `<div class="row"><div class="grow"><h3>${q[1]}</h3><small>${q[0] === 'earn' ? (done ? 'Done' : '$' + fmt(st.q.prog.earnAmt || 0) + ' / $' + fmt(st.q.earn0)) : v + ' / ' + q[2]} · Reward: ${q[4]}</small><span class="bar gn" style="display:block;margin-top:6px"><b style="width:${q[0] === 'earn' ? Math.min(100, (st.q.prog.earnAmt || 0) / st.q.earn0 * 100) : v / q[2] * 100}%"></b></span></div><button class="btn lime" data-act="quest" data-i="${j}" ${done && !st.q.got[j] ? '' : 'disabled'}>${st.q.got[j] ? 'Claimed' : 'Claim'}</button></div>` }).join('') + `<div class="row"><div class="grow"><h3>All three done</h3><small>Bonus: 1 Green clover</small></div><button class="btn lime" data-act="qbonus" ${st.q.got.every(Boolean) && st.q.got.length === 3 && !st.q.bonus ? '' : 'disabled'}>${st.q.bonus ? 'Claimed' : 'Claim'}</button></div><p class="note">New quests every day.</p>`;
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
  <div class="row"><div class="grow"><h3>Start an event now</h3></div><div class="acts"><button class="btn gold" data-act="cheat" data-v="bus">Coach bus</button><button class="btn gold" data-act="cheat" data-v="to">Takeover offer</button><button class="btn gold" data-act="cheat" data-v="xp">+2 pass levels</button><button class="btn gold" data-act="cheat" data-v="hour">Skip to 1 hour played</button><button class="btn gold" data-act="cheat" data-v="rush">Wall Street Rush</button><button class="btn gold" data-act="cheat" data-v="crash">Big crash</button><button class="btn gold" data-act="cheat" data-v="tax">Tax inspector</button><button class="btn gold" data-act="cheat" data-v="news">Market news</button><button class="btn gold" data-act="cheat" data-v="ny">New Year ball drop (20 s)</button></div></div>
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
  <button class="btn gold" data-act="ipo" ${ok ? '' : 'disabled'}>${ok ? 'Ring the bell' : 'Not enough money yet'}</button>` + holdHTML() }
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
  if (a === 'merge') { mergeNote = ''; const k = b.dataset.k, y0 = b.getBoundingClientRect().top; merge(k); render('workers'); const c = document.querySelector(`#wb .wk[data-w="${k}"]`), b2 = c && c.querySelector('[data-act=merge]'); if (c) { c.classList.add('took'); if (b2) $('#wb').scrollTop += b2.getBoundingClientRect().top - y0 } } if (a === 'sell') { sell(b.dataset.k); render('workers') }
  if (a === 'lock') { const k = b.dataset.k; if (st.locks[k]) { delete st.locks[k]; if (st.gp.amerge && autoMerge(k)) syncDesks() } else st.locks[k] = true; SFX.click(); render('workers') }
  if (a === 'mut') { mutate(b.dataset.k, b.dataset.i, +b.dataset.to); render('workers') }
  if (a === 'craft') craft(+b.dataset.i); if (a === 'charm') equipCharm(b.dataset.id);
  if (a === 'tab') { tab[b.dataset.g] = b.dataset.t; render(cur); $('#wb').scrollTop = 0 }
  if (a === 'title') { st.title = b.dataset.t; updTag(); render('index') }
  if (a === 'daily') { grant(DAILY[st.daily.day][1]); toast('Claimed: ' + DAILY[st.daily.day][0], 'lime'); toast('Tomorrow: ' + DAILY[(st.daily.day + 1) % 7][0], 'g'); st.daily.day = (st.daily.day + 1) % 7; st.daily.last = today(); SFX.coin(); drawAll(); render('daily') }
  if (a === 'quest') { const j = +b.dataset.i; st.q.got[j] = true; grant(QPOOL[st.q.list[j]][3]); SFX.coin(); passXP(100); drawAll(); render('quests') }
  if (a === 'qbonus') { st.q.bonus = true; st.cl.g++; passXP(200); SFX.clover(); drawAll(); render('quests') }
  if (a === 'set') { st.set[b.dataset.k] = !st.set[b.dataset.k]; drawStatic(); render('settings') }
  if (a === 'asell') { const t = +b.dataset.t; st.autoSell[t] = !st.autoSell[t]; render('settings') }
  if (a === 'cheat') { const v = b.dataset.v; if (v === 'm') st.cash += 1e6; if (v === 'c') st.cl.g += 3; if (v === 'co') st.cl.o += 3; if (v === 'cd') st.cl.d += 1; if (v === 'i') Object.keys(st.items).forEach(k => st.items[k]++); if (v === 'bus') busCall(); if (v === 'to') { st.to.on = true; st.to.t = .1 } if (v === 'xp') passXP(1000); if (v === 'hour') { hourTick(0); st.hour.got = false; st.hour.t = HOUR - 5 } if (v === 'rush') st.boost.rush = 180; if (v === 'crash') crashT = 0; if (v === 'tax') taxT = 0; if (v === 'news') { if (news) news.left = 0; newsT = 0; if (st.tut < TDONE) { toast('Market news starts after the tutorial'); } } if (v === 'ipo') st.cash = Math.max(st.cash, ipoReq()); if (v === 'ny') { nyTest = 20; drawStage() } SFX.coin(); drawAll(); if (['crash', 'tax', 'news', 'rush', 'ny'].includes(v)) closePanel() }
  if (a === 'reset') { if (!resetArm) { resetArm = true; render('settings'); return } resetArm = false; noSave = true; try { localStorage.removeItem(KEY); localStorage.removeItem(BAK) } catch (err) { } location.reload() }
  if (a === 'ver') { b.disabled = true; verCheck(true) }
  if (a === 'gomove') openPanel('move'); if (a === 'copycode') copyCode(); if (a === 'pastecode') { const f = $('#cin'); navigator.clipboard?.readText ? navigator.clipboard.readText().then(t => { f.value = t.slice(0, 400000); loadCode(false) }, () => f.focus()) : f.focus() } if (a === 'loadcode') loadCode(true)
  if (a === 'hour') { hourTake(); render('quests') } if (a === 'hrput') { hrPut(b.dataset.k); render('workers') } if (a === 'hrback') { hrBack(+b.dataset.i); render('workers') } if (a === 'fsel') { fusToggle(b.dataset.k); render('workers') } if (a === 'fuse') { if (!fuse() && cur) { render('workers'); $('#wb').scrollTop = 0 } } if (a === 'ffill') { fusSel = FUS[+b.dataset.i].ids.map(id => fusBest(id)[0]).filter(Boolean); fusMsg = ''; SFX.click(); render('workers'); $('#wb').scrollTop = 0 }
  if (a === 'toon') { st.to.on = !st.to.on; if (!st.to.on) st.to.ev = null; SFX.click(); drawEvent(); save(); render('workers') } if (a === 'totry') { toTry(+b.dataset.i); if (cur) render('workers') } if (a === 'ptake') { passTake(); render('quests') } if (a === 'holding') { if (holdArm) { holdArm = false; doHolding() } else { holdArm = true; render('ipo') } }
  if (a === 'coach') coachBuy(b.dataset.id); if (a === 'chold') coachHold(b.dataset.id); if (a === 'busg') busBuy(b.dataset.id); if (a === 'gobus') openPanel('coach');
  if (a === 'buym') { const o = market[+b.dataset.i], c = +b.dataset.cost; if (st.cash < c || o.sold) return; st.cash -= c; o.sold = true; if (o.id === 'cg') st.cl.g++; else if (o.id.startsWith('c:')) st.charms.owned[o.id.slice(2)] = true; else if (o.id.startsWith('d:')) { st.decor[o.id.slice(2)] = true; buildDecor() } else st.items[o.id]++; SFX.coin(); drawAll(); render('market') }
  if (a === 'fight') btOpen(nextFloor()); if (a === 'rematch') btOpen(st.tower.f); if (a === 'endless') btOpen(endStart(), true); if (a === 'tauto') { st.tower.auto = !st.tower.auto; SFX.click(); save(); render('tower') } if (a === 'goranks') openPanel('ranks'); if (a === 'ipo') doIPO(); if (a === 'close') closePanel(); if (a === 'goitems') openPanel('items'); if (a === 'goups') { tab.up = 'cash'; openPanel('upgrades') } if (a === 'ride') rideSubway(b.dataset.id); if (a === 'floor') rideElevator(+b.dataset.f); if (a === 'seefloor') { teleport({ x: toW(myPlot, 5, ELEV.z)[0], z: toW(myPlot, 5, ELEV.z)[1], face: 0 }, true); rideElevator(floorsFor(st.ipo)) } if (a === 'goshares') { tab.up = 'shares'; openPanel('upgrades') }
  if (a === 'aura') { st.aura = st.aura === b.dataset.t ? '' : b.dataset.t; updAura(); render('index') }
  if (a === 'buyr') testBuy(b.dataset.id);
});
// prototype: test Robux purchases for free so their effects can be checked
function testBuy(id) {
  const p = SHOPP.find(x => x[0] === id); if (!p) return; const inc = baseIncome();
  if (p[4] === 'pass') { st.gp[id] = !st.gp[id]; if (id === 'desks5') { bestPlace(false); buildDesks() } if (id === 'amerge' && st.gp.amerge) { const n0 = totalUnits(), i0 = income(); Object.keys(st.inv).forEach(k => autoMerge(k)); if (st.set.autoPlace) bestPlace(false); else syncDesks(); const n = (n0 - totalUnits()) / 2; if (n) mergeNote = `Merged ${n} time${n === 1 ? '' : 's'}: +$${fmt(Math.max(0, income() - i0))}/s`; checkAch() } if (id === 'vip') { updTag(); updVip() } if (id === 'hr2') while (st.hr.s.length > hrN()) hrBack(st.hr.s.length - 1); toast(p[1] + (st.gp[id] ? ' is on (test)' : ' removed'), st.gp[id] ? 'lime' : 'g') }
  else if (id === 'starter') { if (st.starter) return; st.starter = true; st.charms.owned.cat = true; st.items.potion += 3; st.items.coffee += 5; if (!st.xtitles.includes('Founder')) st.xtitles.push('Founder'); toast('Starter Pack: Lucky Cat, 3 Luck Potions, 5 Coffee, title Founder', 'lime') }
  else { if (id === 'potion15') st.boost.potion += 900; if (id === 'sl2') { st.boost.sl2 += 900; showBanText('You started Server Luck ×2 for everyone (15 min)') } if (id === 'sl5') { st.boost.sl5 += 1800; showBanText('You started Server Luck ×5 for everyone (30 min)') } const cp = { cashS: 1800, cashM: 7200, cashL: 28800 }[id]; if (cp) { const g = inc * cp; st.cash += g; st.earned += g; toast(p[1] + ': +$' + fmt(g), 'lime') } }
  SFX.coin(); drawAll(); render(['quests', 'workers'].includes(cur) ? cur : 'shop')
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

/* ================= WORLD UPDATE ================= */
function updWorld(dt) {
  cars.forEach(c => { const p = loopPos(c.s, c.L), q = loopPos(c.s + 3.5, c.L); const dx = P.x - q.x, dz = P.z - q.z; const blocked = dx * dx + dz * dz < 10 || (cine && cine.truckZone && Math.abs(q.z - PLOT_Z + 3.6) < 2 && Math.abs(q.x - myPlot.cx) < 14); c.v = lerp(c.v, blocked ? 0 : c.v0, 1 - Math.exp(-dt * 5)); c.s += c.v * dt; c.g.position.set(p.x, 0, p.z); c.g.rotation.y = p.h; c.g.visible = (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < 14400 });
  updWalkers(dt); updPlayers(dt); updWorkers(dt); updDoors(dt);
  birds.forEach(b => {
    if (b.fly > 0) { b.fly -= dt; b.v.y += dt * 3; b.g.position.addScaledVector(b.v, dt); b.g.rotation.z = Math.sin(clock * 30) * .3; if (b.fly <= 0) { b.g.position.set(rnd(-24, 24), .22, rnd(-18, 18)); b.g.rotation.z = 0 } return }
    b.t -= dt; b.h.rotation.x = b.t % 1 < .2 ? .6 : 0; if (b.t < 0) { b.t = rnd(1, 3); b.g.rotation.y = rnd(0, 6) }
    if (Math.hypot(P.x - b.g.position.x, P.z - b.g.position.z) < 3.5) { b.fly = 4; const a = Math.atan2(b.g.position.x - P.x, b.g.position.z - P.z); b.v.set(Math.sin(a) * 6, 4, Math.cos(a) * 6); b.g.rotation.y = a }
  });
  steams.forEach(s => { s.t -= dt; if (s.t < 0) { s.t = .35; const p = sprite(TX.puff, 1, 1, { opacity: .5 }); p.position.set(s.x + rnd(-.3, .3), .2, s.z + rnd(-.3, .3)); S.add(p); anim((tt, d2) => { p.position.y += d2 * 1.6; const k = 1 + tt * 1.6; p.scale.set(k, k, 1); p.material.opacity = Math.max(0, .5 - tt * .25); if (tt > 2) { S.remove(p); p.material.dispose(); return false } }) } });
  if (!RM) { clouds.forEach(c => { const a = Math.atan2(c.position.z, c.position.x) + dt * .004; const r = Math.hypot(c.position.x, c.position.z); c.position.x = Math.cos(a) * r; c.position.z = Math.sin(a) * r }); bubbles.forEach(b => { b.position.y += b.userData.v * dt; b.position.x += Math.sin(clock + b.userData.v * 9) * dt * .3; if (b.position.y > 14) { b.position.y = .5; b.position.x = rnd(-28, 28); b.position.z = rnd(-20, 20) } }) }
  RAINBOW.forEach(m => { m.color.setHSL((clock * .25) % 1, .9, .55); if (m.emissive) m.emissive.setHSL((clock * .25) % 1, .9, .3) });
  updHugo(dt); if (inspectorAv && inspectorAv.g.visible) { inspectorAv.look = lookAt(inspectorAv, P.x, P.y + 2.3, P.z, 14); animAvatar(inspectorAv, dt, 'idle', 0, 0) }
  if (bellRing && bellRing.visible) { bellRing.rotation.z += dt; bellRing.material.opacity = .5 + Math.sin(clock * 4) * .3 }
  coinT += dt; if (coinT > 1.6) { coinT = 0; const vis = []; deskVis.forEach((v, i) => { if (v && !v.hold && deskSlots[i].fl === curFloor) vis.push(i) }); if (vis.length) { incI++; const i = vis[incI % vis.length], s = deskSlots[i]; if (Math.hypot(P.x - s.wx, P.z - s.wz) < 22) { const k = st.desks[i], e = eff(k, true) * mult() * 2.2; popAt(s.wx, s.wy + 3.1, s.wz + (myPlot.rot ? 1.2 : -1.2), '#3FB523', '+$' + fmt(e), 1.9); if (!cine && !cur && incI % 3 === 0) { const [sx, sy] = toScreen(new T.Vector3(s.wx, s.wy + 3.4, s.wz)); if (sx > 0 && sy > 0 && sx < app.clientWidth && sy < app.clientHeight) hudFly('coinf', '$', sx, sy, $('#cash .coin'), 0, .6) } } } }
  if (curFloor && P.y < floorY(curFloor - 1) - 2) setFloor(0); // fell out somehow: back to the lobby
  updNight(dt); if (subBeacon) { subBeacon.visible = !cine && st.tut >= TDONE && !st.visited; subBeacon.material.opacity = .25 + Math.sin(clock * 3) * .1 }
  if (!st.visited && Math.abs(P.x) < 32 && Math.abs(P.z) < 24) st.visited = true;
  if (stageBall) { stageBall.visible = nyLeft !== null || st.boost.ny > 0; if (nyLeft !== null) stageBall.position.y = 1.6 + 6.6 * clamp(nyLeft / 60, 0, 1); stageBall.rotation.y += dt }
  if (riverMat) riverMat.color.setHSL(.57, .58, .42 + Math.sin(clock * .7) * .02);
  if (tickerTex) tickerTex.offset.x = (tickerTex.offset.x + dt * .03) % 1;
}

/* ================= NEW VERSION CHECK =================
   Phones keep an opened page in memory for days. version.json always says which build is online:
   when it is a newer one, the game saves and opens it by itself, as soon as nothing important is on the screen. */
let verDate = '', verNew = '', verBusy = false;
async function verCheck(asked) {
  if (VER === 'dev' || verBusy) return; verBusy = true;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }), j = r.ok ? await r.json() : null;
    if (j && /^[\w.-]{4,40}$/.test(j.v || '')) { if (j.v === VER) { verDate = String(j.d || '').replace(/[^\w :,.-]/g, '').slice(0, 30); if (asked === true) { toast('You have the newest version', 'lime'); if (cur === 'settings') render('settings') } } else { verNew = j.v; verLoad(asked === true) } }
  } catch (e) { } verBusy = false;
}
function verLoad(asked) {
  if (!verNew || noSave) return; let tried = ''; try { tried = sessionStorage.getItem('ir-upd') || ''; } catch (e) { }
  if (tried.split('@')[0] === verNew && Date.now() - tried.split('@')[1] < 600000 && !asked) return; // the server still sends the old page: try again later instead of reloading in a circle
  if (!asked && ok3d && $('#load').hidden && (cur || cine || PU.on || st.tut < TDONE || les || app.classList.contains('riding'))) return; // later: the loop asks again
  try { sessionStorage.setItem('ir-upd', verNew + '@' + Date.now()) } catch (e) { } if (st.deals) save(); noSave = true; $('#load').textContent = 'New version! Loading…'; $('#load').hidden = false;
  const u = new URL(location.href); u.searchParams.set('v', verNew); location.replace(u.href);
}

/* ================= LOOP ================= */
let incI = 0;
// places on the plaza where people like to stand (free of the stage, the lounge, the rink and the Exchange)
const WALK_PTS = [[-6, -8], [2, -10], [8, -6], [6, 6], [-4, 9], [3, 12], [10, 12], [-2, 18], [-24, 12], [24, 16], [-26, -10], [24, -12], [0, 4], [-8, 14], [12, -14]];
let last = performance.now(), clock = 0, acc = 0, clT = 0, saveT = 0, todT = 0, boardT = 0, fpsT = 0, fpsN = 0, slow = 0, stageT = 0, rushT = 0;
const DEBUG = location.search.includes('debug');
// Hugo announces the Wall Street Rush from Friday on
function rushTell() { if (st.tut < TDONE || !rushSoon() || rushOn()) return; rushT -= 1; if (rushT <= 0) { rushT = 1800; setTimeout(() => hugoPop('Wall Street Rush on Saturday at 19:00 CET: ×10 luck for everyone for 30 minutes!', 7), 4000) } }
const SAFE = { l: 0, r: 0 }; // room for the camera cut-out
function fit() {
  const sc = getComputedStyle($('#safe')); SAFE.l = parseFloat(sc.paddingLeft) || 0; SAFE.r = parseFloat(sc.paddingRight) || 0;
  // HUD is laid out for a 900 x 400 landscape phone (430 x 860 portrait) and scaled to the screen
  const w = app.clientWidth, h = app.clientHeight; const k = w >= h ? clamp(Math.min(w / 900, h / 400), .72, 1.6) : clamp(Math.min(w / 440, h / 860), .72, 1.4); app.style.setProperty('--k', k.toFixed(3));
  // landscape: the middle column takes only the room that is left between the side groups (phones with a camera cut-out have less)
  let cw = w >= h ? 400 : 380, bw = 340; if (w >= h) {
    const L = s => $(s).getBoundingClientRect(), mid = w / 2, room = (a, b, max, min) => Math.floor(clamp((Math.min(mid - a, b - mid) - 7) * 2 / k, min, max));
    cw = room(L('#cash').right, L('#luck').left, 400, 230); bw = room(TOUCH ? L('#joy').right : 0, L('#multi').left, 340, 230) }
  app.style.setProperty('--cw', cw + 'px'); app.style.setProperty('--bw', bw + 'px'); app.classList.toggle('slim', cw < 360); app.classList.toggle('slimb', bw < 330);
  if (R) { R.setSize(w, h, false); if (composer) { composer.setSize(w, h); if (bloom) bloom.resolution.set(w / 2, h / 2) } }
}
// everything that happens in the game during dt seconds (no drawing)
function step(dt) {
  clock += dt;
  const inc = income(); st.cash += inc * dt; st.earned += inc * dt; st.play += dt;
  if (st.q.list.some(i => QPOOL[i][0] === 'earn')) { st.q.prog.earnAmt = (st.q.prog.earnAmt || 0) + inc * dt; if (st.q.prog.earnAmt >= st.q.earn0) st.q.prog.earn = 1 }
  Object.keys(st.boost).forEach(k => { if (st.boost[k] > 0) st.boost[k] = Math.max(0, st.boost[k] - dt) });
  if (cool > 0) cool = Math.max(0, cool - dt);
  if (st.up.auto && st.autoOn && cool <= 0 && !cine) doDeal(false);
  if (hugoT > 0) { hugoT -= dt; if (hugoT <= 0) $('#hugo').hidden = true } lesTick(); if (st.tut < TDONE || les) spotTick()
  nyTick(dt); stageT += dt; if (stageT > 1) { stageT = 0; drawStage(); rushTell() }
  clT += dt; if (clT >= 60) { clT = 0; cloverTick() }
  newsTick(dt); crashTick(dt); taxTick(dt); coachTick(dt); hrTick(dt); hourTick(dt); toTick(dt); passTick(dt);
  marketT -= dt; if (marketT <= 0) { restock(); if (cur === 'market') render('market') }
  if (st.set.time === 'auto') { st.tod = (st.tod + dt / 1200) % 1; todT += dt; if (todT > 1) { todT = 0; applySky() } }
  if (cardT > 0) { cardT -= dt; if (cardT <= 0) $('#card').classList.remove('on') }
  if (banT > 0) { banT -= dt; if (banT <= 0) $('#ban').classList.remove('on') }
  questsToday();
  if (ok3d) {
    if (BT.on && BT.ph !== 'shut' && BT.ph !== 'leave') { updBattle(dt); acc += dt; saveT += dt; if (acc > .12) { acc = 0; tickHud() } if (saveT > 3) { saveT = 0; save() } return } // the city waits while you are in the tower
    movePlayer(dt); updWorld(dt); updBus(dt); for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; if (!a) continue; a.t += dt; try { if (a.f(a.t, dt) === false) anims.splice(i, 1) } catch (e) { const j = anims.indexOf(a); if (j >= 0) anims.splice(j, 1); oops('animation', e) } } updCam(dt);
    if (WF) WF.update(dt); waitTick(dt); updPull(dt); updBattle(dt); boardT += dt; if (boardT > 6) { boardT = 0; drawBoards(); updCrowns() }
  }
  acc += dt; if (acc > .12) { acc = 0; tickHud() }
  saveT += dt; if (saveT > 3) { saveT = 0; checkAch(); save(); if (verNew) verLoad() }
}
// keep every shader that was built once: building it again during play is a visible hitch on phones
let keptN = 0; function keepShaders() { const L = R.info.programs; if (!L || L.length === keptN) return; L.forEach(p => { if (!p.kept) { p.kept = true; p.usedTimes++ } }); keptN = L.length }
// every shader of the reveal stage, for the current graphics level. The three workers together use all kinds of material (checked by a test)
let wasGfx = '';
function warmStage(draw) {
  pullStart({ best: { u: UNITS[0], m: 0, k: keyOf(UNITS[0].id, 2, 0), isNew: false }, all: [], item: null, deskI: -1 }); const more = [keyOf(30, 1, 0), keyOf(32, 0, 0), keyOf(9, 0, 0)].map((k, i) => { const a = workerAvatar(k); a.g.position.set(i * 3 - 1.5, 0, 0); RS.add(a.g); const g = tagSprite('x', '#fff', 1); a.g.add(g); return [a, g] }); PU.lv = 2; PB.veil.visible = PB.shards.visible = PB.beams.visible = PB.stars.visible = PB.moon.visible = PB.ring.visible = true; PU.av.g.visible = true; pullConfetti(2); pullParts(PB.conf, .01, true); pullParts(PB.coin, .01, false); PB.safe.visible = true; pullCandle(0, '#fff'); PU.alpha = 1; PB.fx.add({ p: CASEP, l: 9 }); PB.fx.update(.001); RC.position.set(0, 2, 11); RC.lookAt(0, 1.3, 0); draw(1); silhouette(PU.av, true); PU.solid = true; draw(1); silhouette(PU.av, false); more.forEach(([a, g]) => { a.g.remove(g); g.material.map.dispose(); g.material.dispose(); RS.remove(a.g); dropAvatar(a) }); RS.remove(PU.av.g); dropAvatar(PU.av); PU.can.forEach(c => PB.chart.remove(c.g)); PU.can = []; PU.on = false; PB.fx.clear(); $('#pull').hidden = true; app.classList.remove('pulling', 'pullbig'); keepShaders();
}
// behind the loading screen: draw every kind of material once, then pick the quality this phone can hold
function warmUp() {
  step(.016); const g = new T.Group(), px = new Uint8Array(4), gl = R.getContext(), fwd = cam.getWorldDirection(new T.Vector3()); g.position.copy(cam.position).addScaledVector(fwd, 6); S.add(g);
  const geo = new T.PlaneGeometry(.001, .001), mats = []; const add = o => { const m = new T.Mesh(geo, new T.MeshBasicMaterial(o)); m.frustumCulled = false; mats.push(m.material); g.add(m) }; const hid = []; S.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isSprite)) { o.frustumCulled = false; hid.push(o) } }); // the first frame draws the whole city, so nothing has to be prepared later
  [null, TX.moon || TX.puff].forEach(map => [true, false].forEach(tm => [T.FrontSide, T.DoubleSide].forEach(side => [true, false].forEach(fog => [true, false].forEach(transparent => add(Object.assign({ toneMapped: tm, side, fog, transparent }, map ? { map } : {}))))))); 
  [{}, { toneMapped: false }, { fog: false }, { toneMapped: false, fog: false }].forEach(o => { const s = sprite(TX.puff, .001, .001, o); s.frustumCulled = false; mats.push(s.material); g.add(s) });
  const gav = [[keyOf(9, 0, 0), 1], [keyOf(23, 0, 0)]].map(([k, lo]) => { const a = workerAvatar(k, lo); a.g.scale.setScalar(.002); g.add(a.g); return a }); // glowing, metal and hologram gear
  wfx().add({ p: g.position, s0: .01, l: 99 }); WF.update(.001);
  const draw = n => { const t = performance.now(); for (let i = 0; i < n; i++) drawFrame(); R.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n }; // readPixels waits for the GPU
  const auto = TOUCH && !st.set.gfxUser && !DEBUG; if (auto && st.set.gfx !== st.set.gfxTop) { st.set.gfx = st.set.gfxTop; setupPost(); applySky() } // gfxTop: what this phone could hold last time
  const speed = () => { draw(1); let b = draw(1); if (b < 60) for (let i = 0; i < 4; i++) b = Math.min(b, draw(3)); return b }; draw(1); hid.forEach(o => { o.frustumCulled = true }); keepShaders();
  if (auto) { if (st.set.gfx === 'high' && speed() > 19) { st.set.gfx = 'mid'; setupPost(); applySky() } if (st.set.gfx === 'mid' && speed() > 24) { st.set.gfx = 'low'; setupPost(); applySky(); draw(1) } } keepShaders();
  try { if (!MS) buildMetro(); view.scene = MS; view.cam = MC2; MC2.position.set(3, 2.4, 6.4); MC2.lookAt(-4, 1.8, -2); MT.train.position.x = 0; MT.tun.visible = true; draw(1); MT.tun.visible = false; MT.train.position.x = 60 } finally { view.scene = view.cam = null }
  warmStage(draw); wasGfx = gfxLevel;
  WF.clear(); gav.forEach(dropAvatar); S.remove(g); geo.dispose(); mats.forEach(m => m.dispose());
}
let frozen = false; // tests stop the clock and call step() themselves
/* One error must never stop the game: it is noted (Settings shows the last one), a running show is closed, play goes on. */
let errN = 0, errLast = ''; const ERRK = KEY + '-err', CRUMB = KEY + '-at';
function crumb(t) { try { t ? localStorage.setItem(CRUMB, VER + ' ' + t) : localStorage.removeItem(CRUMB) } catch (e) { } } // still there at the next start = the page died there
function noteErr(t) { errLast = String(t).slice(0, 600); try { localStorage.setItem(ERRK, errLast) } catch (e) { } }
function oops(where, e) {
  errN++; const t = VER + ' ' + where + ': ' + (e && e.message || e) + ' ' + String(e && e.stack || '').split('\n').slice(0, 5).join(' < ').replace(/https?:\/\/[^ )]*\//g, ''); if (t.slice(0, 200) !== errLast.slice(0, 200)) { console.error(e); noteErr(t) }
  if (PU.on) { try { pullEnd(true) } catch (x) { PU.on = false; PU.ph = ''; PU.pre = []; PU.others = []; PU.can = [] } PU.q.length = 0; $('#pull').hidden = true; app.classList.remove('pulling', 'pullbig', 'timestop', 'glitch') }
  if (BT.on) { BT.on = false; BT.ph = ''; $('#bt').hidden = true; btEl('D').classList.remove('shut') }
  if (cine) { cine = null; app.classList.remove('cine', 'riding', 'fighting'); $('#ride').hidden = true; view.scene = view.cam = null; if (player && player.parent !== S) S.add(player); pShadow.visible = true; if (pTag) pTag.visible = true; if (bldG) bldG.scale.y = 1 } busy = false
}
try { const at = localStorage.getItem(CRUMB); errLast = localStorage.getItem(ERRK) || ''; if (at) { noteErr('Stopped at: ' + at); localStorage.removeItem(CRUMB) } } catch (e) { }
let loopN = 0; const kick = () => { const id = ++loopN; const go = t => { if (id !== loopN) return; try { loop(t) } catch (e) { oops('frame', e) } requestAnimationFrame(go) }; requestAnimationFrame(go) };
setInterval(() => { if (loopN && !document.hidden && !frozen && performance.now() - last > 4000) { last = performance.now(); kick() } }, 2000); // the browser forgot our next frame
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); noteErr(VER + ' graphics memory lost'); setTimeout(() => { if (R && R.getContext().isContextLost()) { save(); location.reload() } }, 2500) });
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .1); last = now; if (!frozen) { try { step(dt) } catch (e) { oops('game', e) } }
  if (ok3d) {
    if (wasGfx && wasGfx !== gfxLevel && !PU.on && !cine) { warmStage(() => drawFrame()); wasGfx = gfxLevel; last = performance.now() } // new graphics level: build its reveal shaders now, not in the middle of a reveal
    facesTick(); drawFrame(); keepShaders();
    fpsT += dt; fpsN++; if (fpsT > 3) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (!DEBUG && !lowGfx && fps < (gfxLevel === 'high' ? 40 : 26)) { slow++; if (slow >= 2) { slow = 0; st.set.gfx = st.set.gfxTop = gfxLevel === 'high' ? 'mid' : 'low'; setupPost(); applySky(); toast('Graphics set to ' + (st.set.gfx === 'mid' ? 'Medium' : 'Low') + ' for a smoother game (Settings)') } } else slow = 0 }
  }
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
    awayHtml = `<p class="big">+$${fmt(g)}</p><p>While you were away for ${fmtH(away)}, your workers earned money at ${Math.round(rate * 100)}% speed${found.some(Boolean) ? ' and found ' + [found[0] && found[0] + ' green', found[1] && found[1] + ' golden', found[2] && found[2] + ' diamond'].filter(Boolean).join(', ') + ' clovers' : ''}.</p>${hrAway(away * (st.gp.off2 ? 1 : .5))}<button class="btn lime" data-act="close">Back to work</button>`; setTimeout(() => openPanel('away'), 500)
  }
  if (!st.daily.last && st.daily.day === 0 && st.deals === 0) { grant(DAILY[0][1]); st.daily.day = 1; st.daily.last = today() } // progress never starts at zero
  restock(); if (moreDesks) { bestPlace(false); setTimeout(() => hugoPop('New: every floor comes with ' + FREE_DESKS + ' free desks. Your team already sits there!', 8), 2500) } else syncDesks(); drawAll(); fit(); updAura();
  if (ok3d) { try { warmUp() } catch (err) { console.error(err) } $('#load').hidden = true; if (!hadSave && STANDALONE && IPHONE) setTimeout(() => openPanel('move'), 700); last = performance.now(); kick() }
}
if (DEBUG) window.__ir = { T, get S() { return S }, makeAvatar, workerAvatar, townie, animAvatar, playAct, setJob, step, doDeal, openPanel, closePanel, keys, freeze: v => { frozen = v }, get anims() { return anims.length }, get cur() { return cur }, get news() { return news }, startNews, teamReact, doEmote, say, get PLY() { return PLY }, jump: () => { P.buf = .12 }, get runners() { return runners }, get COL() { return COL }, groundAt, applyPose, sampleClip, CLIP, get pAv() { return pAv }, get deskVis() { return deskVis }, teleport, P, applySky, doIPO, get cine() { return cine }, get fx() { return fxMode }, lootFx, dropPackage, rideSubway, rideElevator, get floor() { return curFloor }, rebuild: () => { buildPlayerBuilding(); buildDesks(); buildDecor() }, camAt: (a, b2) => { cine = a ? { cp: new T.Vector3(...a), lp: new T.Vector3(...b2), cut: true, drift: 0 } : null }, get busy() { return busy || PU.on }, PU, get dbg() { return { lamps: LAMPS.length, pool: poolMat && poolMat.opacity, halo: haloMat && haloMat.opacity, dayF, dyn: dynL.map(l => +l.intensity.toFixed(1)), ol: officeLight && officeLight.intensity, calls: R.info.render.calls } }, get st() { return st }, setYaw: v => yaw = v, setPitch: v => pitch = v, setDist: v => { dist = camD = v }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, geos: R.info.memory.geometries, tex: R.info.memory.textures }) };
window.claude?.hot?.snapshot?.(() => { save(); return JSON.parse(JSON.stringify(st)) });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { saveCheck(); verCheck() } }); addEventListener('pageshow', e => { if (e.persisted) verCheck() }); setInterval(verCheck, 180000); addEventListener('pagehide', save); document.addEventListener('freeze', save);
try { navigator.storage?.persist?.() } catch (e) { } // ask the browser not to clear the save
const boot = d => { verCheck(); const go = () => start(d); const f = document.fonts && document.fonts.ready; if (f) Promise.race([f, new Promise(r => setTimeout(r, 1500))]).then(go); else go() };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? null);
