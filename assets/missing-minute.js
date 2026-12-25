// Browncraft 2.11.0 · The Missing Minute (handoff I.1, first quest loop).
// Mixed into World3D (end of world3d.js). World3D calls storyAfterZone() at the end of buildZone,
// storyObjective() wherever it sets a fresh objective, updateStory() each unpaused frame,
// and storyEvidence() when a Fragment is claimed. app.js calls storyEvidence('resin') when realm resin is taken.
// The logic functions below are pure so tools/verify-missing-minute.mjs can test them without a scene.
import * as THREE from 'three';

export const MM_STAGES = ['none', 'faltered', 'evidence', 'complete'];
export const MM_EVIDENCE = ['clue', 'resin', 'fragment'];

// Trainer lines. "When you come back..." and the journal lead are from the narrative handoff.
// The three acknowledgment lines are a draft suggestion for 2.11, to be replaced by Rob's own.
export const MM_TEXT = {
  falterScrape: 'A bench scrapes. The Brownwell drains, all the way to silence.',
  falterSurge: 'Then it surges back, as if nothing happened.',
  falterTrainer: 'Trainer: When you come back, see if the well’s still doing that.',
  activeObjective: 'The Brownwell stopped before it surged. Take any Pootal and bring back proof of the break: a sign of it, realm resin or a Fragment.',
  realmHint: 'Something near the Pootal looks wrong.',
  carryObjective: 'You carry proof of the break. Return to A’jol and show the trainer at the Brownwell.',
  clueFound: 'The trickle stops dead for a breath, then surges. The same break as the well.',
  resinFound: 'The resin is still warm. The Brown around it went quiet for a breath when you picked it up.',
  ack: {
    clue: 'Trainer: Stopped, then surged? Same as ours. So it isn’t only the well.',
    resin: 'Trainer: Resin from out there, still warm. Look, the water steadied the moment you set it down.',
    fragment: 'Trainer: A Fragment. More than I asked for. Set it by the fork and watch the water.'
  },
  lead: 'The well stopped before it surged. Look for the same break in an outer realm.'
};

export function normalizeStory(raw) {
  const mm = raw && typeof raw === 'object' ? raw.missingMinute || {} : {};
  let stage = MM_STAGES.includes(mm.stage) ? mm.stage : 'none';
  let evidence = MM_EVIDENCE.includes(mm.evidence) ? mm.evidence : null;
  if (stage === 'evidence' && !evidence) stage = 'faltered';
  if (stage === 'none' || stage === 'faltered') evidence = null;
  return { missingMinute: { stage, evidence } };
}

const mmOf = story => normalizeStory(story).missingMinute;
const withMM = mm => ({ missingMinute: { ...mm } });

// Arriving anywhere. Only A’jol advances the loop; revisits after the first never replay anything.
export function storyOnArrive(story, zoneId) {
  const mm = mmOf(story);
  if (zoneId !== 'hearth') return { story: withMM(mm), event: null };
  if (mm.stage === 'none') return { story: withMM({ stage: 'faltered', evidence: null }), event: 'falter' };
  if (mm.stage === 'evidence') return { story: withMM({ stage: 'complete', evidence: mm.evidence }), event: 'return' };
  return { story: withMM(mm), event: null };
}

// Any one piece of evidence counts, and only once the well has faltered.
export function storyOnEvidence(story, kind) {
  const mm = mmOf(story);
  if (!MM_EVIDENCE.includes(kind) || mm.stage !== 'faltered') return { story: withMM(mm), changed: false };
  return { story: withMM({ stage: 'evidence', evidence: kind }), changed: true };
}

export function storyObjectiveFor(story, zoneId, base) {
  const mm = mmOf(story);
  if (mm.stage === 'faltered') return zoneId === 'hearth' ? MM_TEXT.activeObjective : zoneId === 'stillwater' ? base : `${base} ${MM_TEXT.realmHint}`;
  if (mm.stage === 'evidence') return zoneId === 'hearth' ? MM_TEXT.activeObjective : MM_TEXT.carryObjective;
  return base;
}

export const storyShowsClue = (story, procedural) => !!procedural && mmOf(story).stage === 'faltered';

// Brownwell water and light, normal and after the loop. The changed well runs warmer and steadier.
const WELL = {
  normal: { color: 0x557f83, emissive: 0x244a50, light: 0x73c8d2 },
  changed: { color: 0x8a6a3c, emissive: 0x5a3a14, light: 0xe0a85a }
};

export const missingMinuteMethods = {
  storyMM() { return mmOf(this.state.story); },

  // End of buildZone, every zone.
  storyAfterZone(zone) {
    if (this.editorMode || this.levelPreview) return;
    this.state.story = normalizeStory(this.state.story);
    this._mmFx = null; this.mmClue = null;
    const procedural = !!zone.procedural;
    if(zone.id==='hearth'&&this.isPrologue?.()){this.buildWellMarks();this.applyWellLook(false);return;}
    if (zone.id === 'hearth') {
      const { story, event } = storyOnArrive(this.state.story, 'hearth');
      this.state.story = story;
      this.buildWellMarks();
      if (event === 'falter') this._mmFx = { kind: 'falter', t: 0, len: 6.2, said: 0 };
      if (event === 'return') this._mmFx = { kind: 'return', t: 0, len: 2.4, said: 0, evidence: story.missingMinute.evidence };
      if (event) this.saveProgress();
      this.applyWellLook(event === 'return' ? false : undefined);
      if (event === 'falter' && this.hearthCrystal?.userData.mmFork) this.hearthCrystal.userData.mmFork.visible = false;
    } else if (storyShowsClue(this.state.story, procedural)) {
      this.buildClue();
    }
    this.storyObjective();
  },

  storyObjective() {
    if (this.editorMode || this.levelPreview) return;
    this.state.objective = storyObjectiveFor(this.state.story, this.zone?.id, this.state.objective);
  },

  storyEvidence(kind) {
    if (this.editorMode || this.levelPreview) return false;
    const { story, changed } = storyOnEvidence(this.state.story, kind);
    if (!changed) return false;
    this.state.story = story;
    if (kind === 'clue') this.say(MM_TEXT.clueFound);
    if (kind === 'resin') this.say(MM_TEXT.resinFound);
    if (kind !== 'fragment') {
      this.state.objective = MM_TEXT.carryObjective;
      this.popup('proof of the break', '#d7a55b', this.playerObj.position);
    }
    this.saveProgress();
    this.emit();
    return true;
  },

  // The fork the trainer sets on the rim, and three strokes on the lip that light once the loop is done.
  buildWellMarks() {
    const well = this.hearthCrystal; if (!well) return;
    const metal = new THREE.MeshStandardMaterial({ color: 0x8c8478, metalness: 0.7, roughness: 0.35 });
    const fork = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), metal); handle.rotation.z = Math.PI / 2; fork.add(handle);
    for (let i = 0; i < 3; i++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5), metal);
      tine.rotation.z = Math.PI / 2; tine.position.set(0.28, 0, (i - 1) * 0.04);
      if (i === 2) { tine.rotation.y = 0.55; tine.position.x = 0.26; tine.position.z += 0.03; }
      fork.add(tine);
    }
    const spot = well.userData.forkSpot || { x: 1.35, y: 0.6, z: 0.35, turn: -0.4 };
    fork.position.set(spot.x, spot.y, spot.z); fork.rotation.y = spot.turn;
    fork.visible = this.storyMM().stage !== 'none';
    well.add(fork);
    const strokes = [];
    // The rebuilt well has real cuts in its rim, one for each Fragment, so it needs no strokes.
    if (!well.userData.brownwell) for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a2c20, emissive: 0xe0a85a, emissiveIntensity: 0 }));
      const a = -0.55 + i * 0.16; m.position.set(Math.cos(a) * 1.5, 0.58, Math.sin(a) * 1.5); m.rotation.y = -a;
      well.add(m); strokes.push(m);
    }
    well.userData.mmFork = fork; well.userData.mmStrokes = strokes;
  },

  applyWellLook(changed = this.storyMM().stage === 'complete') {
    const well = this.hearthCrystal; if (!well) return;
    const look = changed ? WELL.changed : WELL.normal;
    const w = well.userData.waterGlow, g = well.userData.glow;
    if (w) { w.material.color.setHex(look.color); w.material.emissive.setHex(look.emissive); }
    if (g) g.color.setHex(look.light);
    for (const s of well.userData.mmStrokes || []) s.material.emissiveIntensity = changed ? 0.9 : 0;
    if (well.userData.mmFork) well.userData.mmFork.visible = this.storyMM().stage !== 'none';
    well.userData.mmChanged = changed;
  },

  // A stone ring with a trickle that stops and surges, placed near the arrival point on every landing type.
  buildClue() {
    const p = this.pootalTile; if (!p) return;
    const t = this.nearestWalkable(p.x + 3, p.y + 1) || this.nearestWalkable(p.x, p.y + 3); if (!t) return;
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 8, 18), new THREE.MeshStandardMaterial({ color: 0x5b5246, roughness: 0.95 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshStandardMaterial({ color: 0x6b4a26, emissive: 0x7a4a18, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.14; g.add(disc);
    const light = new THREE.PointLight(0xe0a85a, 0.9, 4.5); light.position.y = 0.7; g.add(light);
    g.position.copy(this.worldPos(t.x, t.y)); g.name = 'MissingMinuteClue';
    this.zoneGroup.add(g);
    this.mmClue = { obj: g, disc, light, found: false };
    this.addInteract('mm-clue', 'a stalled trickle', 'Study', g, 2.6, () => this.studyClue());
  },

  studyClue() {
    const c = this.mmClue; if (!c || c.found) return;
    c.found = true;
    this.interactables = this.interactables.filter(i => i.id !== 'mm-clue');
    c.disc.material.emissiveIntensity = 0.15; c.light.intensity = 0.2;
    this.storyEvidence('clue');
  },

  // Each unpaused frame. Replaces the Brownwell's old pulse and runs the falter and return beats.
  updateStory(dt, time) {
    const well = this.hearthCrystal;
    if (this.mmClue && !this.mmClue.found) {
      const beat = (time % 5) / 5, still = beat > 0.62 && beat < 0.8;
      this.mmClue.disc.material.emissiveIntensity = still ? 0.05 : beat < 0.84 && beat >= 0.8 ? 1.4 : 0.6 + Math.sin(time * 3) * 0.1;
      this.mmClue.light.intensity = still ? 0.1 : 0.9;
    }
    if (!well) return;
    const w = well.userData.waterGlow, g = well.userData.glow, changed = well.userData.mmChanged;
    let level = 1, spike = 0;
    const fx = this._mmFx;
    if (fx) {
      if(this.state.prologue==='reveal'&&(this.ajolInterior||this.playerObj?.position.distanceTo(well.position)>8))return;
      fx.t += dt;
      if (fx.kind === 'falter') {
        // drain 0.8s to 2.4s, silence to 4.4s, surge at 4.4s, settle by 6.2s
        if (fx.t > 0.8 && fx.said < 1) { fx.said = 1; this.say(MM_TEXT.falterScrape); }
        if (fx.t > 4.4 && fx.said < 2) { fx.said = 2; this.say(MM_TEXT.falterSurge); }
        if (fx.t > 5.6 && fx.said < 3 && this.state.prologue!=='reveal') { fx.said = 3; this.applyWellLook(false); this.say(MM_TEXT.falterTrainer); this.storyObjective(); this.emit(); }
        level = fx.t < 0.8 ? 1 : fx.t < 2.4 ? 1 - (fx.t - 0.8) / 1.6 : fx.t < 4.4 ? 0 : 1;
        spike = fx.t >= 4.4 && fx.t < 5.2 ? 1 - (fx.t - 4.4) / 0.8 : 0;
      } else {
        // the one sputter on return, then the changed well
        level = fx.t < 0.5 ? 1 - fx.t / 0.5 : fx.t < 1.0 ? 0 : 1;
        spike = fx.t >= 1.0 && fx.t < 1.5 ? 1 - (fx.t - 1.0) / 0.5 : 0;
        if (fx.t > 1.0 && fx.said < 1) {
          fx.said = 1; this.applyWellLook(true);
          this.state.objective = MM_TEXT.lead;
          this.say(MM_TEXT.ack[fx.evidence] || MM_TEXT.ack.clue);
          this.popup('the well answers', '#e0a85a', well.position);
        }
      }
      if(fx.t>=fx.len){this._mmFx=null;if(fx.kind==='falter'&&this.state.prologue==='reveal')this.completePrologue();}
    }
    if (w) {
      const pulse = changed ? 0.62 + Math.sin(time * 0.9) * 0.05 : 0.48 + Math.sin(time * 1.7) * 0.13;
      w.material.emissiveIntensity = pulse * level + spike * 1.6;
      if (well.userData.brownwell) well.userData.brownwell.fill(level, spike);
      else w.material.opacity = 0.2 + 0.48 * Math.max(level, spike);
      w.rotation.z = time * (changed ? 0.02 : 0.05) * level;
    }
    if (g) g.intensity = ((changed ? 1.6 + Math.sin(time * 0.9) * 0.1 : 1.35 + Math.sin(time * 2.0) * 0.32) * level) + spike * 2.4;
  }
};
