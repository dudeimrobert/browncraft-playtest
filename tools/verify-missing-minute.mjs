// 2.11.0 The Missing Minute: falter on arrival, one clue on every landing, any evidence counts, one changed return, saved and never replayed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { normalizeStory, storyOnArrive, storyOnEvidence, storyObjectiveFor, storyShowsClue, missingMinuteMethods, MM_TEXT } from '../assets/missing-minute.js';

// ---- pure logic --------------------------------------------------------------
const fresh = normalizeStory(null);
assert.deepEqual(fresh, { missingMinute: { stage: 'none', evidence: null } }, 'new and old saves start before the falter');
assert.equal(normalizeStory({ missingMinute: { stage: 'evidence' } }).missingMinute.stage, 'faltered', 'evidence without a kind falls back');
assert.equal(normalizeStory({ missingMinute: { stage: 'bogus', evidence: 'resin' } }).missingMinute.stage, 'none', 'junk stage is dropped');

let a = storyOnArrive(fresh, 'fords'); assert.equal(a.event, null, 'outer realms never start the loop');
a = storyOnArrive(fresh, 'hearth'); assert.equal(a.event, 'falter'); assert.equal(a.story.missingMinute.stage, 'faltered');
const faltered = a.story;
assert.equal(storyOnArrive(faltered, 'hearth').event, null, 'returning without evidence fires no new crisis');
assert.equal(storyObjectiveFor(faltered, 'hearth', 'x'), MM_TEXT.activeObjective, 'objective stays active at A’jol');
assert.ok(storyObjectiveFor(faltered, 'fords', 'Defeat it.').startsWith('Defeat it.'), 'realm objective keeps its own text');
assert.equal(storyObjectiveFor(faltered, 'stillwater', 'Bazaar.'), 'Bazaar.', 'the Bazaar is left alone');

assert.equal(storyOnEvidence(fresh, 'resin').changed, false, 'evidence before the falter does not count');
for (const kind of ['clue', 'resin', 'fragment']) {
  const e = storyOnEvidence(faltered, kind); assert.ok(e.changed, kind + ' counts');
  assert.equal(storyOnEvidence(e.story, 'clue').changed, false, 'only the first piece counts');
  assert.equal(storyObjectiveFor(e.story, 'ember', 'x'), MM_TEXT.carryObjective);
  const r = storyOnArrive(e.story, 'hearth'); assert.equal(r.event, 'return'); assert.deepEqual(r.story.missingMinute, { stage: 'complete', evidence: kind });
  assert.equal(storyOnArrive(r.story, 'hearth').event, null, 'no replay on revisit');
  assert.equal(storyObjectiveFor(r.story, 'hearth', 'base'), 'base', 'after the loop A’jol is back to normal');
  assert.equal(storyOnArrive(e.story, 'stillwater').event, null, 'the Bazaar is not the return');
}
assert.equal(storyOnEvidence(faltered, 'croaks').changed, false, 'unknown evidence is ignored');
assert.ok(storyShowsClue(faltered, true) && !storyShowsClue(faltered, false) && !storyShowsClue(fresh, true), 'clue only in outer realms while the loop is open');

// ---- mixin against a stand-in world --------------------------------------------
function makeWorld(story) {
  const w = Object.assign(Object.create(missingMinuteMethods), {
    state: { story, objective: 'base', log: '' }, interactables: [], zoneGroup: new THREE.Group(), saves: 0, emits: 0, popups: [],
    playerObj: { position: new THREE.Vector3() }, pootalTile: { x: 10, y: 20 },
    say(m) { this.state.log = m; }, popup(t) { this.popups.push(t); }, saveProgress() { this.saves++; }, emit() { this.emits++; },
    nearestWalkable(x, y) { return { x, y }; }, worldPos(x, y) { return new THREE.Vector3(x, 0, y); },
    addInteract(id, name, verb, obj, radius, action) { this.interactables.push({ id, name, verb, obj, radius, action }); }
  });
  return w;
}
function buildHearth(w) {
  const g = new THREE.Group();
  g.userData.waterGlow = new THREE.Mesh(new THREE.CircleGeometry(1, 8), new THREE.MeshPhysicalMaterial({ color: 0x557f83, emissive: 0x244a50 }));
  g.userData.glow = new THREE.PointLight(0x73c8d2, 1.5, 9);
  w.hearthCrystal = g; w.zone = { id: 'hearth' };
}
const run = (w, secs) => { for (let t = 0; t < secs; t += 0.05) w.updateStory(0.05, t); };

// first arrival: the well drains, goes silent, surges, then the trainer speaks
let w = makeWorld(normalizeStory(null)); buildHearth(w);
w.storyAfterZone({ id: 'hearth' });
assert.equal(w.storyMM().stage, 'faltered'); assert.equal(w.saves, 1, 'falter is saved at once');
assert.equal(w.hearthCrystal.userData.mmFork.visible, false, 'fork appears only when the trainer sets it down');
for (let t = 0; t < 3; t += 0.05) w.updateStory(0.05, t);
assert.ok(w.hearthCrystal.userData.glow.intensity < 0.01, 'the well is silent mid-falter');
run(w, 4);
assert.equal(w.state.log, MM_TEXT.falterTrainer); assert.equal(w.state.objective, MM_TEXT.activeObjective);
assert.equal(w.hearthCrystal.userData.mmFork.visible, true); assert.equal(w._mmFx, null, 'the falter plays once');

// any landing type: Guardian domain, hoard and blend all build through the same procedural path
for (const landing of ['guardian', 'hoard', 'blend']) {
  const r = makeWorld(w.state.story); r.zone = { id: 'steppe' }; r.state.objective = `landing ${landing}`;
  r.storyAfterZone({ id: 'steppe', procedural: true });
  assert.ok(r.mmClue && r.interactables.some(i => i.id === 'mm-clue'), `clue placed on ${landing} landing`);
  assert.ok(r.mmClue.obj.position.distanceTo(new THREE.Vector3(10, 0, 20)) < 5, 'clue sits near the arrival point');
}
const r = makeWorld(w.state.story); r.zone = { id: 'fords' };
r.storyAfterZone({ id: 'fords', procedural: true });
r.interactables.find(i => i.id === 'mm-clue').action();
assert.equal(r.storyMM().stage, 'evidence'); assert.equal(r.storyMM().evidence, 'clue');
assert.ok(!r.interactables.some(i => i.id === 'mm-clue'), 'clue is used up');
assert.equal(r.state.objective, MM_TEXT.carryObjective);
const r2 = makeWorld(r.state.story); r2.zone = { id: 'ember' }; r2.storyAfterZone({ id: 'ember', procedural: true });
assert.equal(r2.mmClue, null, 'no more clues once evidence is carried');

// return with resin instead: one sputter, the changed well, the acknowledgment and the lead
const resinStory = storyOnEvidence(normalizeStory({ missingMinute: { stage: 'faltered' } }), 'resin').story;
w = makeWorld(resinStory); buildHearth(w);
w.storyAfterZone({ id: 'hearth' });
assert.equal(w.storyMM().stage, 'complete'); assert.equal(w.hearthCrystal.userData.mmChanged, false, 'the change waits for the sputter');
run(w, 3);
assert.equal(w.hearthCrystal.userData.mmChanged, true, 'the fountain is visibly changed');
assert.equal(w.hearthCrystal.userData.waterGlow.material.color.getHex(), 0x8a6a3c);
assert.equal(w.state.log, MM_TEXT.ack.resin); assert.equal(w.state.objective, MM_TEXT.lead);
assert.equal(w.popups.length, 1);

// after a reload the changed well is already there and nothing replays
w = makeWorld(JSON.parse(JSON.stringify(w.state.story))); buildHearth(w);
w.storyAfterZone({ id: 'hearth' }); run(w, 7);
assert.equal(w._mmFx, null); assert.equal(w.hearthCrystal.userData.mmChanged, true); assert.equal(w.state.objective, 'base'); assert.equal(w.saves, 0);

// Fragment and resin hooks are wired, and the story is saved
const world = readFileSync(new URL('../assets/world3d.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
assert.ok(/story:normalizeStory\(s\.story\)/.test(world), 'saveProgress writes the story');
assert.ok(/this\.state\.story=normalizeStory\(d\.story\)/.test(world), 'loadProgress reads the story');
assert.ok(/this\.storyEvidence\('fragment'\)/.test(world), 'claiming a Fragment counts');
assert.ok(/this\.storyAfterZone\(zone\)/.test(world) && /this\.updateStory\(dt, time\)/.test(world), 'zone and frame hooks present');
assert.ok(/missingMinuteMethods\);/.test(world), 'mixin applied');
assert.ok(/startsWith\('BC-RSN-'\)\)world\?\.storyEvidence\?\.\('resin'\)/.test(app), 'taking realm resin counts');

console.log('Missing Minute OK: falter, clue on every landing, clue/resin/Fragment evidence, one changed return, no replay.');
