// 2.10.0 · Knight talent tree: structure, gates, point budget, save sanitizing and modifiers.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { KNIGHT_TREE, TALENT_BY_ID, TIER_REQ, LEVEL_CAP, pointsForLevel, pointsFree, canLearn, blockReason, sanitizeRanks, talentMods, KNIGHT_KIT, spentIn } from '../assets/knight-talents.js';
import { PATH, ranksAt } from './knight-balance.mjs';

// Structure: three branches named for the principles, five tiers each, capstone alone at the top.
assert.deepEqual(KNIGHT_TREE.branches.map(b => b.id), ['pressure', 'release', 'return']);
for (const b of KNIGHT_TREE.branches) {
  for (let t = 1; t <= 5; t++) assert(b.talents.some(x => x.tier === t), `${b.id} has tier ${t}`);
  assert.equal(b.talents.filter(x => x.tier === 5).length, 1, `${b.id} has one capstone`);
  for (const x of b.talents) { assert(x.max >= 1 && x.max <= 3); assert(typeof x.text(1) === 'string' && x.text(x.max).length > 10); }
}
const total = Object.values(TALENT_BY_ID).reduce((n, t) => n + t.max, 0);
assert.equal(pointsForLevel(LEVEL_CAP), 29);
assert(total > pointsForLevel(LEVEL_CAP) + 8, `the tree (${total}) must force choices at the cap`);
// Each branch's capstone is reachable with points from that branch alone.
for (const b of KNIGHT_TREE.branches) assert(b.talents.filter(t => t.tier < 5).reduce((n, t) => n + t.max, 0) >= TIER_REQ[4]);

// Gates: tier 2 needs 3 points in its own branch.
assert.equal(canLearn({}, 1, 'fiber'), false, 'level 1 has no points');
assert.equal(blockReason({}, 1, 'fiber'), 'No Talent Points');
assert.equal(canLearn({}, 5, 'pent'), false);
assert.match(blockReason({ fiber: 3 }, 8, 'pent'), /Pressure/, 'points elsewhere do not open Pressure');
assert(canLearn({ clenched: 3 }, 8, 'pent'));
assert.equal(canLearn({ clenched: 3 }, 8, 'clenched'), false, 'max ranks');
assert.equal(pointsFree({ clenched: 2 }, 6), 3);

// Saves: unknown, overfull, out-of-order and over-budget ranks are dropped.
assert.deepEqual(sanitizeRanks({ nope: 2, clenched: 9 }, 30), { clenched: 3 });
assert.deepEqual(sanitizeRanks({ pent: 2 }, 30), {}, 'tier 2 without tier 1 points');
assert.equal(Object.values(sanitizeRanks({ clenched: 3, rhythm: 2, fiber: 3 }, 4)).reduce((a, b) => a + b, 0), 3, 'level 4 keeps 3 ranks');

// The recommended path is legal at every level.
for (let L = 1; L <= LEVEL_CAP; L++) {
  const r = {}; for (const id of PATH.slice(0, pointsForLevel(L))) { assert(canLearn(r, L, id), `path step ${id} at level ${L}: ${blockReason(r, L, id)}`); r[id] = (r[id] || 0) + 1; }
  assert.deepEqual(r, ranksAt(L));
}
assert.equal(spentIn(ranksAt(30), 'pressure'), 13);

// Modifiers add up and the two talent abilities unlock keys 4 and 5.
const m = talentMods({ clenched: 3, fiber: 2, quake: 1, soil: 1, lastrelease: 1, concussive: 1 });
assert.deepEqual(m.attr, { might: 3, vitality: 2, arcana: 0, endurance: 0 });
assert(m.quake && m.soil); assert.equal(m.chargeCharges, 2); assert.equal(m.chargeStun, 2);
assert.equal(KNIGHT_KIT.charge.slot, 1); assert.equal(KNIGHT_KIT.strike.slot, 2); assert.equal(KNIGHT_KIT.guard.slot, 3);
assert.equal(KNIGHT_KIT.quake.talent, 'quake'); assert.equal(KNIGHT_KIT.soil.talent, 'soil');

// Every talent has its painted icon (art lead, 2.10.0).
for (const id of Object.keys(TALENT_BY_ID)) assert(existsSync(new URL(`../assets/talents/${id}.webp`, import.meta.url)), `icon for ${id}`);

console.log(`PASS: Knight talents — 3 branches, ${Object.keys(TALENT_BY_ID).length} talents, ${total} ranks for 29 points, tier gates, save sanitizing, legal recommended path, kit on keys 1-5, 23 icons.`);
