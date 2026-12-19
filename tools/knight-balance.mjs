// Browncraft 2.10.0 · Knight balance model. Steady-state fight math against Guardians and realm foes.
// Usage: node tools/knight-balance.mjs   (prints a table; exits 1 if a design target is missed)
// It uses the real talent data and the real Guardian formulas from realm-build.js. Only the starter kit is counted,
// so these are the floor a Knight reaches from levels and talents alone. Found gear is on top.
import { guardianStats } from '../assets/guardian-encounters.js';
import { talentMods, KNIGHT_KIT as K, AUTO_ATTACK as A, PRESSURE_MAX, pointsForLevel } from '../assets/knight-talents.js';

// Recommended path: survive first, then hit harder, then the control and capstones.
export const PATH = [
  'fiber', 'clenched', 'fiber', 'clenched', 'rhythm', 'rhythm', 'clenched', 'pent', 'pent', 'quake',  // 2-11: Pressure 8, Brownquake at 11
  'fiber', 'mirehide', 'mirehide', 'soil', 'rooted',                                                   // 12-16: Return 7, Return to Soil at 15
  'grip', 'burden', 'burden', 'pent', 'unburden',                                                      // 17-21: Pressure full, Great Unburdening at 21
  'willow', 'willow', 'rooted', 'recoil', 'endures',                                                   // 22-26: Return capstone at 26
  'gut', 'gut', 'reserve', 'propulsion'                                                                // 27-30
];
export const ranksAt = (level, path = PATH) => { const r = {}; for (const id of path.slice(0, pointsForLevel(level))) r[id] = (r[id] || 0) + 1; return r; };

const BASE = { vitality: 2, might: 2, arcana: 2, endurance: 2 };
// Knight starter kit: Rusty Sword (Pressure +1), Wooden Guard and Worn Tunic (Fiber +1 each).
const STARTER = { might: 1, vitality: 2 };
export function knight(level, ranks) {
  const m = talentMods(ranks), a = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, v + (m.attr[k] || 0) + (STARTER[k] || 0)]));
  return { level, m, hp: 75 + (a.vitality - 1) * 12 + (level - 1) * 3, focus: 60 + (a.arcana - 1) * 14 + (level - 1) * 2, ap: 1 + (a.might - 1) * 0.13 };
}
const avg = ([lo, hi]) => (lo + hi) / 2;

// Guardian at f Fragments held (realm-build.js). f=3 stands in for The Diarrhea's first true vessel: the
// same formula one step past the three known Guardians.
export const guardian = f => {
  const { hp, damage } = guardianStats(f);
  // Facing and distance determine effective cadence; approximate a mix of sweeps and casts at close range.
  return { hp, dmg: avg(damage)*1.06, period:3.15, big:true };
};

// skill: share of Guardian blows the player blocks or dodges. 0.35 is a careful player, not a perfect one.
export function fight(k, foe, { skill = 0.35, flasks = 2 } = {}) {
  const m = k.m, big = foe.big ? 1 + m.bigDmg : 1;
  const swing = A.swing / (1 + m.swingHaste), autoRate = 1 / swing;
  const costMul = 1 - m.costCut;
  const chargeCd = Math.max(4, K.charge.cd + m.chargeCd) / m.chargeCharges ** 0.5;
  const gassedUp = m.gassed ? Math.min(1, 6 / chargeCd) * m.gassed : 0;
  const dmgMul = big * (1 + gassedUp);
  // Brown budget: regen 3.4/s plus 2 per auto hit, spent on Shield, Soil and Charge first, Strike gets the rest.
  const regen = 3.4 + autoRate * A.brown;
  let spend = (K.guard.cost / K.guard.cd + (m.soil ? K.soil.cost / K.soil.cd : 0) + K.charge.cost / chargeCd) * costMul;
  const strikeCost = K.strike.cost * costMul * (m.brownwake ? Math.max(0, 1 - chargeCd / K.strike.cd / 6) : 1);
  const strikeRate = Math.max(0, Math.min(1 / K.strike.cd, (regen - spend) / strikeCost));
  const gen = autoRate * (1 + m.extraPressure);
  const stacks = strikeRate ? Math.min(PRESSURE_MAX, gen / strikeRate) : 0;
  let strike = avg(K.strike.dmg) * k.ap * (1 + m.strikeDmg) * (1 + K.strike.perStack * stacks);
  if (m.unburden && stacks >= PRESSURE_MAX - 0.01) strike *= 2;
  if (m.brownwake) strike *= 1 + 0.25 * Math.min(1, K.strike.cd / chargeCd);
  const dps = (avg(A.dmg) * k.ap * autoRate + strike * strikeRate + avg(K.charge.dmg) * k.ap / chargeCd) * dmgMul;
  const ttk = foe.hp / dps;
  // Incoming. Fart Charge stuns (bosses included); Concussive makes it long enough to break a wind-up.
  // Guardians shrug off the base 1 s stun; Concussive Release is what makes them flinch.
  const stun = foe.big ? (m.chargeStun > 1 ? m.chargeStun : 0) : m.chargeStun;
  const uptime = 1 - Math.min(0.5, stun / chargeCd);
  const raw = foe.dmg / foe.period * uptime * (1 - skill) * (1 - m.dmgCut);
  const shieldCap = (K.guard.cap + m.shieldCap) * k.hp, shieldDur = K.guard.time + m.shieldTime;
  const shieldPerSec = Math.min(shieldCap, raw * 0.65 * shieldDur) / K.guard.cd;
  const recoil = m.recoil ? shieldPerSec * m.recoil * dmgMul : 0;
  const heal = (m.soil ? K.soil.heal * k.hp / K.soil.cd : 0);
  const net = Math.max(0.01, raw - shieldPerSec - heal);
  const pool = k.hp + flasks * 34 * (1 + m.flaskHeal) + (m.endures ? shieldCap : 0);
  const survive = pool / net;
  const ttk2 = foe.hp / (dps + recoil);
  return { dps: dps + recoil, ttk: ttk2, survive, margin: survive / ttk2 };
}

// A realm foe at depth 0, standard archetype, with the 2.10.0 level scaling (2.5% a level past the expected level).
export const realmFoe = (level, f, tier = 1) => {
  const base = [{ hp: 88, d: [12, 18] }, { hp: 110, d: [15, 21] }, { hp: 128, d: [18, 25] }][tier - 1];
  const tierMul = t => 1 + 0.23 * (t - 1);
  const s = (1 + 0.025 * Math.max(0, level - (1 + 2 * f))) * tierMul(1 + f) / tierMul(tier);
  return { hp: base.hp * s, dmg: avg(base.d) * s, period: 1.9, big: false };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const levels = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 30];
  const rows = [];
  for (const L of levels) {
    const k = knight(L, ranksAt(L));
    const g = [0, 1, 2, 3].map(f => fight(k, guardian(f)));
    const foe = fight(k, realmFoe(L, Math.min(2, Math.floor((L - 1) / 7))));
    rows.push({ L, hp: k.hp, ap: k.ap.toFixed(2), dps: g[0].dps.toFixed(1), foe: foe.margin.toFixed(2), g0: g[0].margin.toFixed(2), g1: g[1].margin.toFixed(2), g2: g[2].margin.toFixed(2), g3: g[3].margin.toFixed(2) });
  }
  console.log('Margin = time you survive / time to kill. Under 1 you lose. Careful play (35% of blows avoided), 2 flasks, starter gear only.');
  console.table(rows);
  // Design targets: the start is hard, each Guardian opens up a few levels later, the fourth tier needs the capstones.
  const at = (L, f, skill=.35) => fight(knight(L, ranksAt(L)), guardian(f), {skill}).margin;
  const checks = [
    ['First Guardian is a loss at level 1', at(1, 0) < 1],
    ['First Guardian is winnable by level 7', at(7, 0) >= 1.15],
    ['Second Guardian is a loss before level 7', at(4, 1) < 1],
    ['Second Guardian rewards clean reads at level 13', at(13, 1, .55) >= 1.15 && at(13, 1, 0) < 1],
    ['Third Guardian is a loss at level 10', at(10, 2) < 1],
    ['Third Guardian rewards clean reads at level 19', at(19, 2, .60) >= 1.15 && at(19, 2, 0) < 1],
    ['Fourth tier is a loss at level 16', at(16, 3) < 1],
    ['Fourth tier is winnable by level 26', at(26, 3) >= 1.1],
    ['Level 30 never trivializes the fourth tier', at(30, 3) < 4]
  ];
  let bad = 0; for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'MISS'}  ${name}`); if (!ok) bad++; }
  process.exitCode = bad ? 1 : 0;
}
