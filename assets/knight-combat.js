import {mageFree,mageBlock,sanitizeMageRanks} from './mage-talents.js';
// Browncraft 2.10.0 · Combat kit, auto-attack, Pressure, automatic leveling and talents.
// Mixed into World3D (end of world3d.js). World3D calls the hooks named in the comments below.
import * as THREE from 'three';
import { KNIGHT_KIT, AUTO_ATTACK, PRESSURE_MAX, LEVEL_CAP, talentMods, sanitizeRanks, canLearn, blockReason, pointsFree, pointsForLevel, TALENT_BY_ID } from './knight-talents.js?v=2.11.0';

const rnd = (a, b) => a + Math.random() * (b - a);
const ENDURE_CD = 180;
const KEYS = ['charge', 'strike', 'guard', 'quake', 'soil'];

export const knightMethods = {
  // ---- state -------------------------------------------------------------
  isKnight() { return this.state.discipline === 'knight'; },
  tm() { return this._tm || (this._tm = talentMods(this.isKnight() ? this.state.talentRanks : {})); },
  refreshTalents() { this._tm = null; this.applyDerivedStats(false); this.syncKit(); this.mark?.(); },
  talentAttr(k) { return this.tm().attr[k] || 0; },
  kitCost(key) { const k = KNIGHT_KIT[key]; if (!k) return 0; if (key === 'strike' && this.brownwakeT > 0) return 0; return Math.round(k.cost * (1 - this.tm().costCut)); },
  kitCd(key) { const k = KNIGHT_KIT[key]; return key === 'charge' ? Math.max(4, k.cd + this.tm().chargeCd) : k.cd; },
  kitLearned(key) { const k = KNIGHT_KIT[key]; return !k.talent || !!this.tm()[k.talent]; },
  ensureKitState() {
    this.cd ||= Object.fromEntries(KEYS.map(k => [k, 0]));
    if (this.chargeStock == null) this.chargeStock = this.tm().chargeCharges;
    this.swingT ??= 0; this.state.pressure ??= 0;
  },
  // The HUD reads state.kit; only rebuilt when something visible changes.
  syncKit() {
    this.ensureKitState();
    const s = this.state, knight = this.isKnight();
    if (!knight) {
      s.kit = [
        { key: 'bolt', slot: 1, name: 'Brown Bolt', learned: true, cd: 0, cdMax: 0, cost: 22, ready: s.focus >= 22 },
        { key: 'heavy', slot: 2, name: 'Heavy Strike', learned: true, cd: 0, cdMax: 0, cost: 0, ready: s.stam >= 32 },
        { key: 'mend', slot: 3, name: 'Brown Mend', learned: true, cd: 0, cdMax: 0, cost: 30, ready: s.focus >= 30 }
      ];
      return;
    }
    const maxCharges = this.tm().chargeCharges;
    s.kit = KEYS.map(key => {
      const k = KNIGHT_KIT[key], learned = this.kitLearned(key), cost = this.kitCost(key);
      const charges = key === 'charge' ? this.chargeStock : null;
      const cd = key === 'charge' && charges > 0 ? 0 : this.cd[key];
      return { key, slot: k.slot, name: k.name, learned, cost, cd: Math.max(0, cd), cdMax: this.kitCd(key), charges: maxCharges > 1 && key === 'charge' ? charges : null,
        ready: learned && cd <= 0 && s.focus >= cost, free: key === 'strike' && this.brownwakeT > 0 };
    }).filter(x => x.learned || x.slot <= 3);
  },

  // ---- leveling ------------------------------------------------------------
  // Hook: World3D.awardXP. Levels happen the moment the bar fills. Talent Points wait at the Brownwell.
  awardXP(amount, reason) {
    const s = this.state;
    if (s.level >= LEVEL_CAP) { s.xp = 0; s.log = `${reason || 'Victory'}. You stand at the peak of the Movement.`; this.emit(); return; }
    s.xp += amount;
    this.popup('+' + amount + ' Brown Essence', '#c9a15a', this.playerObj.position);
    const gained = this.catchUpLevels(true);
    s.log = gained
      ? `${reason || 'Victory'}. Level ${s.level}. ${this.isKnight() ? 'A Talent Point waits at the Brownwell in A’jol.' : 'Your strength grows.'}`
      : `${reason || 'Victory'} — ${amount} Brown Essence gathered.`;
    this.saveProgress();
    this.emit();
  },
  catchUpLevels(loud) {
    const s = this.state; let gained = 0;
    s.xpNext = this.xpForLevel(s.level);
    while (s.level < LEVEL_CAP && s.xp >= s.xpNext) {
      s.xp -= s.xpNext; s.level += 1; gained++;
      s.xpNext = this.xpForLevel(s.level);
    }
    if (s.level >= LEVEL_CAP) s.xp = 0;
    if (gained) {
      this.applyDerivedStats(true);
      if (loud) {
        this.popup('LEVEL ' + s.level, '#ffd27a', this.playerObj.position);
        this.cameraKick = Math.max(this.cameraKick || 0, 0.12);
        this.levelFlash = 1.2;
      }
      s.talentPoints = this.isKnight() ? pointsFree(s.talentRanks, s.level) : s.discipline==='mage' ? mageFree(s.talentRanks,s.level) : pointsForLevel(s.level);
    }
    return gained;
  },
  // Hook: the Brownwell's interact. Opens the talent screen with learning allowed.
  levelUp() { this.openTalents(true); },
  openTalents(atWell) {
    this.atWell = !!atWell;
    this.dispatchEvent(new CustomEvent('talents-open', { detail: { atWell: this.atWell } }));
  },
  talentInfo() {
    const s = this.state;
    return { level: s.level, knight: this.isKnight(), mage: s.discipline==='mage', ranks: { ...s.talentRanks }, free: this.isKnight() ? pointsFree(s.talentRanks, s.level) : s.discipline==='mage' ? mageFree(s.talentRanks,s.level) : pointsForLevel(s.level), atWell: !!this.atWell };
  },
  learnTalent(id) {
    const s = this.state;
    if (!this.atWell) return 'Talents are learned at the Brownwell in A’jol.';
    const mage=s.discipline==='mage';
    if (!this.isKnight()&&!mage) return 'This discipline’s tree is not written yet.';
    const why = (mage?mageBlock:blockReason)(s.talentRanks, s.level, id); if (why) return why;
    s.talentRanks = { ...s.talentRanks, [id]: (s.talentRanks[id] || 0) + 1 };
    s.talentPoints = (mage?mageFree:pointsFree)(s.talentRanks, s.level);
    this.refreshTalents();
    this.saveProgress();
    this.emit();
    return '';
  },
  resetTalents() {
    if (!this.atWell) return 'Only the Brownwell can unmake what it gave.';
    this.state.talentRanks = {}; this.state.talentPoints = pointsFree({}, this.state.level);
    this.state.pressure = 0; this.chargeStock = null;
    this.refreshTalents(); this.saveProgress(); this.emit(); return '';
  },
  // Hook: loadProgress. Drops impossible ranks and lands any level the old Brownwell was holding back.
  loadTalents(d) {
    const s = this.state;
    const sanitize=s.discipline==='mage'?sanitizeMageRanks:sanitizeRanks;
    s.talentRanks = sanitize(d?.talentRanks || {}, s.level);
    this._tm = null;
    this.catchUpLevels(false);
    s.talentRanks = sanitize(s.talentRanks, s.level);
    s.talentPoints = this.isKnight() ? pointsFree(s.talentRanks, s.level) : s.discipline==='mage' ? mageFree(s.talentRanks,s.level) : pointsForLevel(s.level);
  },

  // ---- abilities -----------------------------------------------------------
  // Keys 1-5 and the HUD buttons land here.
  useSkill(key) {
    const s = this.state;
    if (s.hp <= 0) return;
    if (s.discipline==='mage') { if(key==='heavy'||key==='strike')this.strike('heavy'); return; }
    if (!this.isKnight()) {
      if (key === 'charge' || key === 'bolt') { s.spell = 'bolt'; this.cast(); }
      else if (key === 'strike' || key === 'heavy') this.strike('heavy');
      else if (key === 'guard' || key === 'mend') { s.spell = 'mend'; this.cast(); }
      return;
    }
    const k = KNIGHT_KIT[key];
    if (!k) return;
    if (!this.kitLearned(key)) { this.say(`${k.name} is not learned. Seek it at the Brownwell.`); return; }
    const self = key === 'guard' || key === 'soil';
    if (s.mode !== 'fight' && !self) { this.say('Nothing here to strike.'); return; }
    if (this.act_ || this.dodging || this.stagger) return;
    this.ensureKitState();
    const onCd = key === 'charge' ? this.chargeStock <= 0 : this.cd[key] > 0;
    if (onCd) { this.say(`${k.name} is not ready.`); return; }
    if (!self && key !== 'quake' && (!this.lockOn || this.lockOn.hp <= 0)) { this.say('Select an enemy first.'); return; }
    if (key === 'charge') {
      const range = k.range + this.tm().chargeRange;
      if (this.lockOn.obj.position.distanceTo(this.playerObj.position) > range) { this.popup('Out of range', '#f05245', this.playerObj.position); this.say('Out of range'); return; }
    }
    const cost = this.kitCost(key);
    if (s.focus < cost) { this.say('Your Brown Reserve is spent.'); return; }
    s.focus -= cost;
    if (key === 'charge') { this.chargeStock -= 1; if (this.cd.charge <= 0) this.cd.charge = this.kitCd('charge'); }
    else this.cd[key] = this.kitCd(key);
    if (key === 'strike') {
      // Brown Strike rides the melee swing; damage is settled in the hit (see strikeMul).
      this.act_ = { kind: 'strike', t: 0, done: false, wake: this.brownwakeT > 0 };
      this.brownwakeT = 0;
      this.stamHold = 0.4;
    } else {
      const sp = { ...k, cast: k.cast };
      this.act_ = { kind: 'spell', spell: sp, t: 0, done: false, foe: self ? null : this.lockOn };
    }
    if (!self && this.lockOn) this.faceObj(this.playerObj, this.lockOn.obj.position);
    this.swingT = Math.max(this.swingT || 0, 0.5);
    this.syncKit(); this.mark();
  },
  // Kept for the old Q binding and the "cast" HUD act.
  cast() {
    if(this.state.discipline==='mage'){this.say('Tap two words on the Mage book.');return;}
    if (this.isKnight()) { this.useSkill(this.state.spell === 'guard' ? 'guard' : 'charge'); return; }
    const s = this.state;
    if (s.mode !== 'fight' && s.spell !== 'mend') { this.say('Nothing here to strike.'); return; }
    if (this.act_ || this.dodging || this.stagger || s.hp <= 0) return;
    const sp = s.spell === 'mend' ? { key: 'mend', name: 'Brown Mend', cost: 30, cast: 0.62, heal: 24 } : { key: 'bolt', name: 'Brown Bolt', cost: 22, cast: 0.5, dmg: [12, 17] };
    if (!sp.heal && (!this.lockOn || this.lockOn.hp <= 0)) { this.say('Select an enemy first.'); return; }
    if (s.focus < sp.cost) { this.say('Your Brown Reserve is spent.'); return; }
    s.focus -= sp.cost;
    this.act_ = { kind: 'spell', spell: sp, t: 0, done: false, foe: sp.heal ? null : this.lockOn };
    if (!sp.heal && this.lockOn) this.faceObj(this.playerObj, this.lockOn.obj.position);
    this.mark();
  },
  swapSpell() { /* 2.10.0: every ability has its own key. */ },

  // Hook: the spell branch of World3D's action update, for Knight abilities. Returns true if handled.
  knightSpellTick(a, dt) {
    const sp = a.spell; if (!sp || !KNIGHT_KIT[sp.key]) return false;
    const s = this.state;
    if (sp.key === 'charge' && a.t >= 0.12 && a.t <= sp.cast + 0.12) {
      const dir = new THREE.Vector3(Math.sin(this.playerObj.rotation.y), 0, Math.cos(this.playerObj.rotation.y));
      this.slide(this.playerObj, dir, Math.min(dt, 0.04) * 16);
      const foe = a.foe;
      if (!a.done && foe?.hp > 0 && foe.obj.position.distanceTo(this.playerObj.position) < 2.8) { a.done = true; this.chargeLanded(foe); }
    }
    if (!a.done && a.t >= sp.cast) {
      a.done = true;
      if (sp.key === 'guard') this.raiseShield(false);
      else if (sp.key === 'charge') { this.popup('Out of range', '#f05245', this.playerObj.position); s.log = 'Out of range'; this.mark(); }
      else if (sp.key === 'quake') this.brownquake();
      else if (sp.key === 'soil') { this.soilT = KNIGHT_KIT.soil.over; this.soilRate = KNIGHT_KIT.soil.heal * s.hpMax / KNIGHT_KIT.soil.over; this.popup('RETURN TO SOIL', '#a7d68a', this.playerObj.position); s.log = 'The Brown returns to you.'; this.mark(); }
    }
    return true;
  },
  chargeLanded(foe) {
    const tm = this.tm(), s = this.state;
    this.hurtFoe(foe, Math.round(rnd(...KNIGHT_KIT.charge.dmg) * s.attackPower * this.buffMul('atk')), '#cfa974');
    this.popup('FART CHARGE', '#cfa974', this.playerObj.position);
    if (foe.hp <= 0) return;
    // Guardians shrug off the plain stun. Concussive Release makes them flinch and drop their wind-up.
    const concussive = tm.chargeStun > 1;
    if (!foe.boss || concussive) {
      this.clearEnemyAttack(foe); foe.ai = 'chase'; foe.at = 0; foe.stunT = foe.boss ? Math.min(tm.chargeStun, 2) : tm.chargeStun;
      this.popup(foe.boss ? 'staggered' : 'stunned', '#f0d9a8', foe.obj.position);
    }
    if (tm.gassed) { foe.gassedT = 6; this.popup('gassed', '#b9c46a', foe.obj.position); }
    if (tm.brownwake) this.brownwakeT = 4;
  },
  raiseShield(fromEndure) {
    const s = this.state, tm = this.tm(), cap = Math.round(s.hpMax * (KNIGHT_KIT.guard.cap + tm.shieldCap));
    s.shield = Math.min(cap, Math.max(0, s.shield) + cap);
    this.shieldT = KNIGHT_KIT.guard.time + tm.shieldTime;
    this.shieldAbsorbed = 0;
    if (this.shieldVisual) this.shieldVisual.visible = true;
    s.log = fromEndure ? 'The Movement endures. You do not fall.' : `Brown Shield absorbs 65% of incoming damage, up to ${cap}, for ${this.shieldT} seconds.`;
    this.mark();
  },
  // Hook: World3D.regen when the shield runs out.
  shieldEnded() {
    const r = this.tm().recoil, got = this.shieldAbsorbed || 0; this.shieldAbsorbed = 0;
    if (!r || got < 1) return;
    const foe = this.lockOn?.hp > 0 ? this.lockOn : this.foes()[0];
    if (!foe) return;
    this.hurtFoe(foe, Math.max(1, Math.round(got * r)), '#e6b46b');
    this.popup('RECOIL', '#e6b46b', this.playerObj.position);
  },
  brownquake() {
    const s = this.state, k = KNIGHT_KIT.quake, stacks = s.pressure || 0;
    const dmg = (k.base + k.perStack * stacks) * s.attackPower * this.buffMul('atk');
    let hits = 0;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.obj.position.distanceTo(this.playerObj.position) > k.radius) continue;
      if (!e.engaged) this.engage?.(e);
      this.hurtFoe(e, Math.round(dmg * rnd(0.92, 1.08))); hits++;
    }
    s.pressure = 0;
    this.cameraKick = Math.max(this.cameraKick || 0, 0.32);
    this.popup(stacks ? `BROWNQUAKE ×${stacks}` : 'BROWNQUAKE', '#d9a35a', this.playerObj.position);
    s.log = hits ? `The ground gives way under ${hits} foe${hits > 1 ? 's' : ''}.` : 'The ground shakes for no one.';
    this.mark();
  },

  // ---- auto-attack and Pressure ------------------------------------------------
  // Hook: World3D's melee hit. Multiplier for the swing kind, and Pressure bookkeeping.
  meleeMul(kind) {
    if (kind !== 'strike' || !this.isKnight()) return 1;
    const tm = this.tm(), stacks = this.state.pressure || 0;
    let m = (1 + tm.strikeDmg) * (1 + KNIGHT_KIT.strike.perStack * stacks);
    if (this.act_?.wake) m *= 1.25;
    if (tm.unburden && stacks >= PRESSURE_MAX) m *= 2;
    return m;
  },
  afterMelee(kind, hit) {
    const s = this.state;
    if (!this.isKnight() || !hit) return;
    if (kind === 'auto') {
      const add = 1 + (Math.random() < this.tm().extraPressure ? 1 : 0);
      s.pressure = Math.min(PRESSURE_MAX, (s.pressure || 0) + add);
      s.focus = Math.min(s.focusMax, s.focus + AUTO_ATTACK.brown);
    } else if (kind === 'strike') {
      const stacks = s.pressure || 0;
      if (this.tm().unburden && stacks >= PRESSURE_MAX) { this.chargeStock = this.tm().chargeCharges; this.cd.charge = 0; this.popup('THE GREAT UNBURDENING', '#ffd27a', this.playerObj.position); }
      else if (stacks) this.popup(`RELEASE ×${stacks}`, '#d9a35a', this.playerObj.position);
      s.pressure = 0;
    }
    this.syncKit();
  },
  // Hook: World3D.regen every frame.
  knightTick(dt) {
    this.ensureKitState();
    const s = this.state, tm = this.tm();
    let changed = false;
    for (const k of KEYS) {
      if (this.cd[k] > 0) {
        this.cd[k] = Math.max(0, this.cd[k] - dt);
        if (k === 'charge' && this.cd.charge === 0 && this.chargeStock < tm.chargeCharges) { this.chargeStock++; if (this.chargeStock < tm.chargeCharges) this.cd.charge = this.kitCd('charge'); }
        changed = true;
      }
    }
    if (this.chargeStock > tm.chargeCharges) this.chargeStock = tm.chargeCharges;
    if (this.brownwakeT > 0) { this.brownwakeT = Math.max(0, this.brownwakeT - dt); changed = true; }
    if (this.endureCd > 0) this.endureCd = Math.max(0, this.endureCd - dt);
    if (this.soilT > 0 && s.hp > 0) { const step = Math.min(dt, this.soilT); this.soilT -= step; s.hp = Math.min(s.hpMax, s.hp + this.soilRate * step); changed = true; }
    for (const e of this.enemies || []) if (e.gassedT > 0) e.gassedT = Math.max(0, e.gassedT - dt);
    // Pressure bleeds away out of combat: it is held, not hoarded.
    if (s.mode !== 'fight' && s.pressure > 0) { this.pressureDecay = (this.pressureDecay || 0) + dt; if (this.pressureDecay > 2.5) { s.pressure--; this.pressureDecay = 0; changed = true; } }
    if (this.levelFlash > 0) this.levelFlash = Math.max(0, this.levelFlash - dt);
    this.autoTick(dt);
    if (changed) { this.syncKit(); this.mark(); }
  },
  // Every discipline swings on its own while locked on and in reach.
  autoTick(dt) {
    const s = this.state, foe = this.lockOn;
    s.autoAttack = !!(s.mode === 'fight' && foe && foe.hp > 0);
    if (!s.autoAttack || s.hp <= 0) { this.swingT = Math.min(this.swingT || 0, 0.35); return; }
    this.swingT = Math.max(0, (this.swingT || 0) - dt);
    if (this.swingT > 0 || this.act_ || this.dodging || this.stagger || this.blocking || this.paused) return;
    if (foe.obj.position.distanceTo(this.playerObj.position) > AUTO_ATTACK.reach + 0.4) return;
    this.act_ = { kind: 'auto', t: 0, done: false };
    this.faceObj(this.playerObj, foe.obj.position);
    this.swingT = AUTO_ATTACK.swing / (1 + this.tm().swingHaste);
  },

  // ---- damage hooks ----------------------------------------------------------
  // Hook: top of World3D.hurtFoe.
  talentDmg(foe, dmg) {
    const tm = this.tm();
    let m = 1;
    if (foe.gassedT > 0) m *= 1 + tm.gassed;
    if (foe.boss || foe.elite) m *= 1 + tm.bigDmg;
    return Math.round(dmg * m);
  },
  // Hook: World3D.hurtPlayer before the shield. Returns damage after Mire Hide.
  talentTaken(taken) { return Math.max(1, Math.round(taken * (1 - this.tm().dmgCut))); },
  blockCost(base) { return base * (1 - this.tm().blockCut); },
  flaskHeal(base) { return Math.round(base * (1 + this.tm().flaskHeal)); },
  // Hook: World3D.hurtPlayer when a blow would kill. True if The Movement Endures saved you.
  tryEndure() {
    if (!this.tm().endures || this.endureCd > 0) return false;
    this.endureCd = ENDURE_CD;
    this.state.hp = 1;
    this.raiseShield(true);
    this.popup('THE MOVEMENT ENDURES', '#ffd27a', this.playerObj.position);
    return true;
  }
};

export { LEVEL_CAP, TALENT_BY_ID, canLearn };
