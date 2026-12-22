/* ================= ICONS: one sheet of small 3D pictures (icons.webp, 8 columns, made by tools/icons) ================= */
const ICN = ['lucky', 'coffee', 'tax', 'energy', 'potion', 'insider', 'umbrella', 'paint', 'dust', 'star', 'rainbow', 'cg', 'co', 'cd', 'cm', 'horseshoe', 'cat', 'coin', 'watch', 'aquarium', 'cooler', 'bull', 'auto', 'luck', 'speed', 'desks', 'multi', 'pity', 'item', 'off', 'inc', 'clover', 'mut', 'start', 'mega', 'vip', 'luck15', 'cash2', 'charm', 'desks5', 'amerge', 'off2', 'fast', 'hr2', 'ipass', 'pack', 'title', 'm_team', 'm_up', 'm_items', 'm_index', 'm_battle', 'm_shop', 'm_gift', 'm_quest', 'm_set', 'm_bell', 'm_rank', 'm_case', 'm_news', 'cash', 'share', 'xp', 'lock'];
const ICROW = 8;
// k: name in the sheet, c: extra class. Unknown names show the gift box
const ic3 = (k, c) => { let i = ICN.indexOf(k); if (i < 0) i = ICN.indexOf('m_gift'); return `<i class="ic3${c ? ' ' + c : ''}" style="background-position:${i % 8 * 100 / 7}% ${Math.floor(i / 8) * 100 / (ICROW - 1)}%" aria-hidden="true"></i>` };
const tile = (k, col) => `<span class="itc"${col ? ` style="--rc:${col}"` : ''}>${ic3(k)}</span>`;
// colour of the card behind an item or clover (workers always have the colour of their rarity)
const ITC = { lucky: '#6BE07A', coffee: '#FFA65C', tax: '#4FD9C0', energy: '#5CB4FF', potion: '#C48BFF', insider: '#FFD54A', umbrella: '#FF8FC0', paint: '#FFC02E', dust: '#66D9FF', star: '#A58BFF', rainbow: '#FF86D0', cg: '#62DC74', co: '#FFC62E', cd: '#6CD2FF', cm: '#FF5A6E' };
const SHOPI = { starter: 'pack', potion15: 'potion', sl2: 'star', sl5: 'star', cashS: 'cash', cashM: 'cash', cashL: 'start' };
// picture of a reward: { potion: 1 }, { cg: 1 }, { tt: 'Title' }, { charm: 'cat' }
const rewI = r => { const k = r && Object.keys(r)[0]; return !k ? 'm_gift' : k === 'tt' || k === 'title' ? 'title' : k === 'charm' || k === 'decor' ? r[k] : k };
