// Procedural realm checks: every passage must be playable, fair, and different from the last.
import assert from 'node:assert/strict';
import { generateRealm, rewardProfile, REALM_THEMES, PROCEDURAL_REALMS, MOVEMENT, GROUND, PATH, WATER, ROCK, AREA, passageName } from '../assets/realm-gen.js';
import { REALMS } from '../assets/pootal-progression.js';
import { rollLoot, CATALOG } from '../assets/items.js';

const show = process.argv.includes('--show');
assert.deepEqual(PROCEDURAL_REALMS, ['fords', 'steppe', 'ember']);
for (const id of PROCEDURAL_REALMS) assert(REALMS.find(r => r.id === id && r.boss), id + ' must be a Guardian realm');

const SEEDS = 160;
const stats = {};
for (const id of PROCEDURAL_REALMS) {
  const theme = REALM_THEMES[id];
  const layouts = new Set(), movements = new Set();
  let enemies = 0, elites = 0, minE = 99, maxE = 0, caches = 0, hazards = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const seed = (s * 2654435761) >>> 0;
    const r = generateRealm(id, seed, { level: theme.expectedLevel });
    const again = generateRealm(id, seed, { level: theme.expectedLevel });
    assert.deepEqual(Array.from(r.type), Array.from(again.type), 'same seed must give the same passage');
    assert.equal(JSON.stringify(r.packs), JSON.stringify(again.packs));
    assert.equal(r.cols * r.rows, r.type.length); assert.equal(r.height.length, r.type.length); assert.equal(r.tint.length, r.type.length * 3);
    assert(r.rows >= theme.rows[0] && r.rows <= theme.rows[1]);
    assert(Array.from(r.height).every(Number.isFinite)); assert(Array.from(r.tint).every(v => v > 0 && v < 1.8));
    const at = (x, y) => r.type[y * r.cols + x], reach = (x, y) => r.reach[y * r.cols + x] === 1;
    const open = (x, y) => at(x, y) === GROUND || at(x, y) === PATH;
    // The Guardian arena is fixed at the far end of every passage.
    assert.deepEqual(r.arena, { x: 21, y: 11, r: 7 }, 'arena must not move');
    assert.deepEqual(r.boss, { x: 21, y: 11 });
    assert(r.spawn.y > r.rows - 10 && r.pootal.y === r.rows - 9, 'Pootal landing stays at the near end');
    // Everything the player needs must be reachable on foot.
    for (const [label, p] of [['spawn', r.spawn], ['pootal', r.pootal], ['arena', r.arena], ['gate', r.gate], ['seep', r.seep]]) assert(open(p.x, p.y) && reach(p.x, p.y), `${id} ${seed} ${label} unreachable`);
    for (const c of r.clearings) assert(reach(c.x, c.y), 'clearing unreachable');
    for (const c of r.caches) assert(reach(c.x, c.y), 'cache unreachable');
    for (const p of r.packs) for (const m of p.members) {
      assert(reach(m.x, m.y), 'enemy placed off the walkable map');
      assert(Math.hypot(m.x - r.spawn.x, m.y - r.spawn.y) > 9.5, 'no enemy may stand inside aggro range of the landing');
      assert(Math.hypot(m.x - r.arena.x, m.y - r.arena.y) > r.arena.r + 6, 'no pack may be dragged into the Guardian fight');
      assert(m.hp > 0 && m.damage[0] > 0 && m.damage[1] >= m.damage[0] && m.xp > 0 && m.speed > 0);
      assert(theme.roster.some(n => n.name === m.base), 'only the realm roster may spawn');
    }
    // The arena has exactly one way in.
    let mouths = 0;
    for (let y = 0; y < r.rows; y++) for (let x = 0; x < r.cols; x++) {
      const d = Math.hypot(x - r.arena.x, y - r.arena.y);
      if (d > r.arena.r + 3.2 || r.area[y * r.cols + x] !== AREA.arena) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (y + dy) * r.cols + x + dx, a = r.area[k];
        if (a !== AREA.arena && a !== AREA.wall && open(x + dx, y + dy)) { mouths++; assert(Math.abs(x + dx - r.arena.x) <= 2 && y + dy > r.arena.y, `${id} ${seed} arena wall breached at ${x + dx},${y + dy}`); }
      }
    }
    assert(mouths >= 1 && mouths <= 3, 'arena must open only at its south mouth');
    // Map edge stays closed.
    for (let x = 0; x < r.cols; x++) { assert(!reach(x, 0)); assert(!reach(x, r.rows - 1)); }
    for (const h of r.hazards) assert(Math.hypot(h.x - r.spawn.x, h.y - r.spawn.y) >= 11 || h.arena, 'landing must be free of hazards');
    const n = r.summary.enemies; enemies += n; elites += r.summary.elites; minE = Math.min(minE, n); maxE = Math.max(maxE, n); caches += r.caches.length; hazards += r.hazards.length;
    layouts.add(Array.from(r.type).join('')); movements.add(r.movement.id);
    if (show && s <= 2) {
      console.log(`\n${id} seed ${seed} passage ${r.passage} · ${r.movement.name} · ${JSON.stringify(r.summary)}`);
      const glyph = Array.from({ length: r.rows }, (_, y) => Array.from({ length: r.cols }, (_, x) => ' .~#'[[GROUND, PATH, WATER, ROCK].indexOf(at(x, y))] === ' ' ? (reach(x, y) ? ',' : ' ') : ' .~#'[[GROUND, PATH, WATER, ROCK].indexOf(at(x, y))]));
      const mark = (p, ch) => { if (glyph[p.y]?.[p.x]) glyph[p.y][p.x] = ch; };
      r.packs.forEach(p => p.members.forEach(m => mark(m, m.elite ? 'E' : 'e'))); r.caches.forEach(c => mark(c, c.kind === 'chest' ? 'C' : 't')); r.hazards.forEach(h => mark({ x: Math.round(h.x), y: Math.round(h.y) }, '!'));
      mark(r.pootal, 'O'); mark(r.spawn, '@'); mark(r.arena, 'G'); mark(r.seep, 'S');
      console.log(glyph.map(l => l.join('')).join('\n'));
    }
  }
  assert.equal(layouts.size, SEEDS, 'every seed must lay the realm out differently');
  assert.equal(movements.size, 3, 'all three Movements must occur');
  assert(minE >= 5, `${id} passages must never be empty (min ${minE})`); assert(maxE <= 22, `${id} passages must stay beatable (max ${maxE})`);
  stats[id] = { avgEnemies: +(enemies / SEEDS).toFixed(1), min: minE, max: maxE, avgElites: +(elites / SEEDS).toFixed(1), avgCaches: +(caches / SEEDS).toFixed(1), avgHazards: +(hazards / SEEDS).toFixed(1) };
}
// Difficulty follows the lore order of the realms, and depth within a realm.
const sample = id => generateRealm(id, 4242, { level: REALM_THEMES[id].expectedLevel, movement: 'return' });
const avgHp = r => r.packs.flatMap(p => p.members).filter(m => !m.elite && m.arche === 'standard').reduce((s, m, _, a) => s + m.hp / a.length, 0);
assert(REALM_THEMES.fords.hp < REALM_THEMES.steppe.hp && REALM_THEMES.steppe.hp < REALM_THEMES.ember.hp);
{
  const near = [], far = [];
  for (let s = 1; s <= 60; s++) for (const p of generateRealm('fords', s * 7919, { movement: 'return' }).packs) for (const m of p.members) if (!m.elite && m.arche === 'standard') (p.depth < 0.4 ? near : far).push(m.hp);
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  assert(mean(far) > mean(near) * 1.1, 'foes deeper in the realm must be tougher');
}
// A cleared realm is calmer: no Guardian, fewer hazards.
{
  const live = generateRealm('ember', 99, { movement: 'release' }), calm = generateRealm('ember', 99, { movement: 'release', cleared: true });
  assert(live.boss && !calm.boss); assert(calm.hazards.length < live.hazards.length); assert(!calm.hazards.some(h => h.arena));
}
// Over-levelled characters still meet resistance.
assert(generateRealm('fords', 5, { level: 9, movement: 'return' }).packs[0].members[0].hp > generateRealm('fords', 5, { level: 1, movement: 'return' }).packs[0].members[0].hp);
// Movement modifiers.
{
  const count = m => { let n = 0; for (let s = 1; s <= 40; s++) n += generateRealm('steppe', s * 104729, { movement: m }).summary.enemies; return n; };
  assert(count('release') > count('return') && count('return') > count('pressure'), 'Release crowds the realm; Pressure thins it');
  let returning = 0; for (let s = 1; s <= 40; s++) returning += generateRealm('steppe', s * 31, { movement: 'return' }).packs.flatMap(p => p.members).filter(m => m.affix === 'returned').length;
  assert(returning > 10, 'Return lets the fallen rise in any realm');
}
// Rewards scale with realm, depth, and source, and draw from the catalog's own loot pools.
const shallow = rewardProfile({ zone: 'fords', depth: 0, movement: 'return' }), deep = rewardProfile({ zone: 'ember', depth: 1, elite: true, movement: 'pressure' });
assert(deep.luck > shallow.luck && deep.croaks[1] > shallow.croaks[1] && deep.itemChance === 1);
assert.deepEqual(rewardProfile({ zone: 'fords', cache: 'chest' }).pools.slice(0, 1), ['chest']);
assert(rewardProfile({ zone: 'steppe', boss: true }).trophy.chance === 1);
for (const pool of ['chest', 'trash_pile', 'crate', 'elite_enemy']) assert(CATALOG.some(i => i.loot_pools.includes(pool)), 'catalog pool ' + pool);
{
  const rarityRank = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
  const mean = luck => { let s = 0, n = 0, seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) { const it = rollLoot({ level: 10, pools: ['chest', 'elite_enemy'], luck, rng }); if (it) { s += rarityRank[it.rarity]; n++; } } return s / n; };
  assert(mean(2.5) > mean(0) + 0.15, 'luck must shift drops toward rarer items');
  const chestOnly = rollLoot({ level: 10, pools: ['trash_pile'], rng: () => 0.5 }); assert(chestOnly.loot_pools.includes('trash_pile'));
  assert(rollLoot({ level: 1, elite: false }) !== undefined, 'legacy rollLoot signature still works');
}
assert.equal(passageName(0xabcd1234), 'B9F9'); assert.notEqual(passageName(1234), passageName(777));
assert.deepEqual(Object.keys(MOVEMENT), ['pressure', 'release', 'return']);
console.log('PASS: procedural realms —', SEEDS, 'passages per realm, deterministic seeds, unique layouts, fixed single-mouth Guardian arena, full reachability, safe landing, lore rosters, depth/realm/level scaling, Movement modifiers, cleared-realm calm, loot pools and luck.', JSON.stringify(stats));
