// 2.9.0 Pootal progression: random landings, attunement odds, regional pull, Lodestone targeting, pity, Fragment-scaled realms.
import assert from 'node:assert/strict';
import { rollTraverse, guardianChance, pootalChoices, canTraverse, TRAVERSE, fragmentsHeld } from '../assets/pootal-progression.js';
import { generateRealm, rewardProfile } from '../assets/realm-gen.js';
import { CATALOG } from '../assets/items.js';
let seed = 11; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const N = 40000, tally = attune => { const t = { g: 0, realm: { fords: 0, steppe: 0, ember: 0 }, gRealm: { fords: 0, steppe: 0, ember: 0 }, blend: 0 };
  for (let i = 0; i < N; i++) { const r = rollTraverse({ attune, pity: 0, rng }); if (r.guardian) { t.g++; t.gRealm[r.realm]++; } t.realm[r.realm]++; if (r.blend) { t.blend++; assert(!r.guardian && r.blend !== r.realm); } } return t; };
const near = (a, b, tol = 0.012) => Math.abs(a - b) < tol;
const none = tally(null), shard = tally({ kind: 'shard', realm: 'steppe' }), lode = tally({ kind: 'lodestone', realm: 'ember' });
assert(near(none.g / N, 0.05) && near(shard.g / N, 0.15) && near(lode.g / N, 0.55), `guardian odds ${none.g / N} ${shard.g / N} ${lode.g / N}`);
for (const k in none.realm) assert(near(none.realm[k] / N, 1 / 3, 0.02), 'unattuned landings spread evenly');
assert(near(shard.realm.steppe / N, 0.5 + 0.5 / 3, 0.02), 'a shard pulls half of landings to its realm');
assert.equal(lode.gRealm.fords + lode.gRealm.steppe, 0, 'a Lodestone Guardian is always its own realm');
assert(near(none.blend / N, 0.95 * TRAVERSE.blend, 0.02), 'wild landings blend about 40% of the time');
// Pity: the 11th straight miss is certain, and a Guardian resets the counter.
assert.equal(guardianChance(null, 10), 1); let pity = 0, longest = 0, run = 0;
for (let i = 0; i < 20000; i++) { const r = rollTraverse({ pity, rng }); run = r.guardian ? 0 : run + 1; longest = Math.max(longest, run); pity = r.pity; if (r.guardian) assert.equal(r.pity, 0); }
assert(longest <= 10, 'never more than 10 traverses without a Guardian');
// Dialog: Guardian realms are never offered directly.
assert.deepEqual(pootalChoices('hearth').map(c => c.id), ['brown', 'stillwater']);
assert.deepEqual(pootalChoices('fords').map(c => c.id), ['hearth', 'stillwater']);
for(const id of ['fords','steppe','ember']) {assert(canTraverse(id,'stillwater'));assert(!canTraverse('stillwater',id));}
assert(canTraverse('stillwater','hearth')); assert(!canTraverse('fords','steppe'));
assert.equal(fragmentsHeld({ fords: true, ember: true }), 2);
// Realms: wild landings have no Guardian and a hoard; blends mix creatures; strength follows Fragments.
const wild = generateRealm('ember', 77, { level: 1, guardian: false, blend: 'fords', fragments: 0 });
assert(!wild.boss && wild.caches.some(c => c.hoard) && wild.blend === 'fords');
assert(wild.packs.some(p => p.members.some(m => m.home === 'fords')) && wild.packs.some(p => p.members.some(m => m.home === 'ember')));
const avg = (id, f) => { let s = 0, n = 0; for (let k = 1; k < 40; k++) for (const p of generateRealm(id, k, { level: 1 + 2 * f, guardian: false, fragments: f }).packs) for (const m of p.members) if (!m.elite) { s += m.hp; n++; } return s / n; };
assert(avg('ember', 0) < avg('ember', 3) * 0.7, 'Fragments make realms harder');
assert(avg('ember', 0) < avg('fords', 0) * 1.15, 'a first landing in Emberpood is no harder than Weeping Fjarts');
assert(generateRealm('fords', 5, { level: 1, guardian: true, fragments: 0 }).boss);
// Resin rates and the blend's resin.
const p = k => rewardProfile({ zone: 'ember', resin: 'fords', ...k }).trophy;
assert.equal(p({}).id, 'BC-RSN-0001'); assert.equal(p({}).chance, 0.15); assert.deepEqual(p({ elite: true }).amount, [1, 2]); assert.deepEqual(p({ cache: 'chest' }).amount, [2, 4]);
// Attunement items exist, never drop, and stack.
const atn = CATALOG.filter(i => i.attune); assert.equal(atn.length, 6); for (const i of atn) assert(i.max_stack === 20 && i.tier === null && i.loot_pools.length === 0);
console.log('PASS: Pootal progression — odds 5/15/55%, shard pull, Lodestone targeting, pity ≤10, no direct realm picks, wild hoards, blends, Fragment scaling, resin rates, 6 attunement items.');
