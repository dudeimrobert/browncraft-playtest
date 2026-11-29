import assert from 'node:assert/strict';
import { CATALOG, rollLoot, tierWeights, TIER_ODDS, TIERS } from '../assets/items.js';
import { ITEM_ICON_IDS } from '../assets/item-icons.js';
const count = t => CATALOG.filter(i => i.tier === t).length;
assert.equal(count('worn'), 45); assert.equal(count('discarded'), 17);
for (const [src, row] of Object.entries(TIER_ODDS)) assert(Math.abs(row.reduce((a, b) => a + b, 0) - 100) < 1e-9, src + ' odds sum to 100');
for (const i of CATALOG.filter(i => /BC-(WRN|JNK)-01?\d\d\d/.test(i.id) && (i.tier === 'worn' || i.id >= 'BC-JNK-0113'))) assert(ITEM_ICON_IDS.has(i.id), 'icon for ' + i.id);
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tally = o => { const t = {}; for (let n = 0; n < 20000; n++) { const x = rollLoot({ ...o, rng }); t[x?.tier] = (t[x?.tier] || 0) + 1; } return t; };
// Guardians never drop below Brownmarked.
const g = tally({ level: 18, source: 'guardian', floor: 'brownmarked', realm: 'fords' });
for (const t of ['discarded', 'worn', 'kept']) assert(!g[t], 'guardian dropped ' + t);
assert(g.covenant > 0 && g.covenant < 200, 'covenant is rare: ' + g.covenant);
const g1 = tally({ level: 1, source: 'guardian', floor: 'brownmarked', realm: 'fords' }); assert(g1.brownmarked > 19000 && g1.covenant < 200, 'level-1 Guardian drops Brownmarked, Covenant stays rare: ' + JSON.stringify(g1));
// Realm items stay in their realm.
for (let n = 0; n < 4000; n++) { const x = rollLoot({ level: 1, realm: 'steppe', rng }); assert(!x.realm || x.realm === 'steppe'); }
// Common enemies mostly drop Discarded and Worn; Covenant never.
const c = tally({ level: 18, realm: 'ember' }); assert(!c.covenant); assert((c.discarded + c.worn) / 20000 > 0.75);
// Fragments shift Worn into Kept/Brownmarked; pity forces a tier.
assert(tierWeights({ fragments: 3 }).worn < tierWeights({ fragments: 0 }).worn);
assert.equal(rollLoot({ level: 18, force: 'covenant', rng }).tier, 'covenant');
assert(tierWeights({ source: 'elite', luck: 9 }).brownforged <= 2 * TIER_ODDS.elite[TIERS.indexOf('brownforged')] + 1e-9);
console.log('PASS: 2.8.1 loot tiers — 45 Worn + 17 Discarded with icons, odds per source, Guardian floor, realm pools, fragments shift, pity force, luck cap.', JSON.stringify(g));
// Trader: sell values follow tier, trader goods never drop, every good has an effect and art.
import { sellValue, SELL_BY_TIER, ITEM_BY_ID } from '../assets/items.js';
const order = ['discarded', 'worn', 'kept', 'brownmarked', 'brownbound', 'brownforged'];
for (let i = 1; i < order.length; i++) assert(SELL_BY_TIER[order[i]] > SELL_BY_TIER[order[i - 1]], 'sell values rise with tier');
for (const i of CATALOG) if (i.tier) assert(sellValue(i) >= SELL_BY_TIER[i.tier], i.id + ' sells for its tier');
assert.equal(sellValue(ITEM_BY_ID['BC-JNK-0113']), 3); assert.equal(sellValue(ITEM_BY_ID['BC-WRN-0001']), 8);
const goods = CATALOG.filter(i => i.buy_price); assert.equal(goods.length, 6);
for (const g of goods) { assert(g.use && ITEM_ICON_IDS.has(g.id) && g.tier === null, g.id); assert.equal(sellValue(g), Math.floor(g.buy_price / 4)); }
for (let n = 0; n < 20000; n++) assert(!rollLoot({ level: 18, source: 'chest', rng })?.buy_price, 'trader goods never drop');
console.log('PASS: A\'jol trader — tier sell values, 6 stock items with effects and art, stock never drops.');
