// Browncraft 2.10.0 · Knight talents: "The Disciplined Vessel".
// Lore: a Knight channels The Brown through armor, endurance and controlled force. The tree follows the
// three principles of the Movement. Pressure is held force, Release is controlled discharge, Return is
// what comes back to the body. The Diarrhea is Release without restraint, so the deepest talents in every
// branch reward control rather than excess.
//
// One Talent Point per level (levels 2 to 30 give 29). The tree holds 40 ranks, so no Knight learns it all.
// A tier opens once enough points sit in that branch.

export const LEVEL_CAP = 30;
export const TIER_REQ = [0, 3, 5, 7, 10];

export const KNIGHT_TREE = {
  id: 'knight', name: 'The Disciplined Vessel',
  blurb: 'Hold the force. Spend it with intent. Let it return to you.',
  branches: [
    {
      id: 'pressure', name: 'Pressure', title: 'The Held Breath', role: 'Damage',
      lore: 'Vuldross taught that power must be held before it deserves release. The Knight holds it in steel.',
      talents: [
        { id: 'clenched', tier: 1, max: 3, name: 'Clenched Might', text: r => `+${r} Pressure (attribute).`, mods: r => ({ attr: { might: r } }) },
        { id: 'rhythm', tier: 1, max: 2, name: 'Marching Rhythm', text: r => `Auto-attacks swing ${7 * r}% faster.`, mods: r => ({ swingHaste: 0.07 * r }) },
        { id: 'pent', tier: 2, max: 3, name: 'Pent Force', text: r => `Brown Strike deals +${10 * r}% damage.`, mods: r => ({ strikeDmg: 0.10 * r }) },
        { id: 'grip', tier: 2, max: 1, name: 'Iron Grip', text: () => 'Auto-attack hits have a 25% chance to build an extra stack of Pressure.', mods: () => ({ extraPressure: 0.25 }) },
        { id: 'quake', tier: 3, max: 1, active: 'quake', name: 'Brownquake', text: () => 'New ability (4). Slam the ground and release all Pressure. Hits every foe within 5 m for 14 plus 9 per stack. 20 Brown, 16 s.', mods: () => ({ quake: true }) },
        { id: 'burden', tier: 4, max: 2, name: 'Burden-Breaker', text: r => `+${10 * r}% damage to Guardians and elites.`, mods: r => ({ bigDmg: 0.10 * r }) },
        { id: 'unburden', tier: 5, max: 1, name: 'The Great Unburdening', text: () => 'Brown Strike at 5 Pressure deals double damage and resets Fart Charge.', mods: () => ({ unburden: true }) }
      ]
    },
    {
      id: 'release', name: 'Release', title: 'The Measured Release', role: 'Control',
      lore: 'Cindergut could not stop releasing. A Knight releases exactly what the moment needs, and not a breath more.',
      talents: [
        { id: 'gut', tier: 1, max: 3, name: 'Deep Gut', text: r => `+${r} Gut (attribute).`, mods: r => ({ attr: { endurance: r } }) },
        { id: 'reserve', tier: 1, max: 2, name: 'Brown Reserve', text: r => `+${r} Brown (attribute).`, mods: r => ({ attr: { arcana: r } }) },
        { id: 'propulsion', tier: 2, max: 2, name: 'Propulsion', text: r => `Fart Charge reaches ${2 * r} m farther and recovers ${1.5 * r} s sooner.`, mods: r => ({ chargeRange: 2 * r, chargeCd: -1.5 * r }) },
        { id: 'gassed', tier: 2, max: 1, name: 'Lingering Cloud', text: () => 'Fart Charge leaves the target Gassed. It takes 12% more damage for 6 s.', mods: () => ({ gassed: 0.12 }) },
        { id: 'concussive', tier: 3, max: 1, name: 'Concussive Release', text: () => 'Fart Charge stuns for 2 s instead of 1 s, and now staggers Guardians too, breaking their wind-ups.', mods: () => ({ chargeStun: 2 }) },
        { id: 'control', tier: 4, max: 2, name: 'Controlled Release', text: r => `Abilities cost ${10 * r}% less Brown.`, mods: r => ({ costCut: 0.10 * r }) },
        { id: 'brownwake', tier: 4, max: 1, name: 'Brownwake', text: () => 'After Fart Charge, your next Brown Strike within 4 s costs nothing and deals +25%.', mods: () => ({ brownwake: true }) },
        { id: 'lastrelease', tier: 5, max: 1, name: 'The Last Release', text: () => 'Fart Charge holds 2 charges.', mods: () => ({ chargeCharges: 2 }) }
      ]
    },
    {
      id: 'return', name: 'Return', title: 'The Returning Vessel', role: 'Defense',
      lore: 'Willowmourn returned what fell to it. Return without patience is ruin; with patience it is how a Knight stays standing.',
      talents: [
        { id: 'fiber', tier: 1, max: 3, name: 'Thick Fiber', text: r => `+${r} Fiber (attribute).`, mods: r => ({ attr: { vitality: r } }) },
        { id: 'braced', tier: 1, max: 2, name: 'Braced Stance', text: r => `Guard costs ${15 * r}% less stamina per blow.`, mods: r => ({ blockCut: 0.15 * r }) },
        { id: 'rooted', tier: 2, max: 2, name: 'Rooted Shield', text: r => `Brown Shield holds up to ${25 + 8 * r}% of max health and lasts ${8 + 2 * r} s.`, mods: r => ({ shieldCap: 0.08 * r, shieldTime: 2 * r }) },
        { id: 'mirehide', tier: 2, max: 2, name: 'Mire Hide', text: r => `Take ${3 * r}% less damage.`, mods: r => ({ dmgCut: 0.03 * r }) },
        { id: 'soil', tier: 3, max: 1, active: 'soil', name: 'Return to Soil', text: () => 'New ability (5). Heal 20% of max health over 6 s. 25 Brown, 45 s.', mods: () => ({ soil: true }) },
        { id: 'recoil', tier: 4, max: 1, name: 'Recoil', text: () => 'When Brown Shield ends, it bursts for 40% of what it absorbed against your target.', mods: () => ({ recoil: 0.4 }) },
        { id: 'willow', tier: 4, max: 2, name: "Willow's Patience", text: r => `Brown Flask heals ${15 * r}% more.`, mods: r => ({ flaskHeal: 0.15 * r }) },
        { id: 'endures', tier: 5, max: 1, name: 'The Movement Endures', text: () => 'Once every 3 minutes, a killing blow leaves you at 1 health and raises Brown Shield.', mods: () => ({ endures: true }) }
      ]
    }
  ]
};

export const TALENT_BY_ID = Object.fromEntries(KNIGHT_TREE.branches.flatMap(b => b.talents.map(t => [t.id, { ...t, branch: b.id }])));

export const pointsForLevel = level => Math.max(0, Math.min(LEVEL_CAP, level | 0) - 1);
export const spentIn = (ranks, branchId) => KNIGHT_TREE.branches.find(b => b.id === branchId).talents.reduce((n, t) => n + (ranks[t.id] || 0), 0);
export const spentTotal = ranks => Object.entries(ranks || {}).reduce((n, [id, r]) => n + (TALENT_BY_ID[id] ? r : 0), 0);
export const pointsFree = (ranks, level) => pointsForLevel(level) - spentTotal(ranks);

// Why a talent can't take another rank, or '' when it can.
export function blockReason(ranks, level, id) {
  const t = TALENT_BY_ID[id]; if (!t) return 'Unknown talent';
  const r = ranks[id] || 0;
  if (r >= t.max) return 'Fully learned';
  if (pointsFree(ranks, level) <= 0) return 'No Talent Points';
  const need = TIER_REQ[t.tier - 1], have = spentIn(ranks, t.branch);
  if (have < need) return `Needs ${need} points in ${KNIGHT_TREE.branches.find(b => b.id === t.branch).name}`;
  return '';
}
export const canLearn = (ranks, level, id) => !blockReason(ranks, level, id);

// Ranks come from saves, so drop anything unknown, over its max, or past what the level allows.
export function sanitizeRanks(ranks, level) {
  const out = {};
  for (const [id, r] of Object.entries(ranks || {})) { const t = TALENT_BY_ID[id]; if (t && r > 0) out[id] = Math.min(t.max, r | 0); }
  // Replay in tier order so gates are honored, then stop when points run out.
  const order = Object.keys(out).sort((a, b) => TALENT_BY_ID[a].tier - TALENT_BY_ID[b].tier);
  const res = {}; let budget = pointsForLevel(level);
  for (const id of order) for (let i = 0; i < out[id] && budget > 0; i++) {
    if (!canLearn(res, LEVEL_CAP, id)) break;
    res[id] = (res[id] || 0) + 1; budget--;
  }
  return res;
}

export function talentMods(ranks) {
  const m = { attr: { might: 0, vitality: 0, arcana: 0, endurance: 0 }, swingHaste: 0, strikeDmg: 0, extraPressure: 0, quake: false, bigDmg: 0, unburden: false,
    chargeRange: 0, chargeCd: 0, gassed: 0, chargeStun: 1, costCut: 0, brownwake: false, chargeCharges: 1,
    blockCut: 0, shieldCap: 0, shieldTime: 0, dmgCut: 0, soil: false, recoil: 0, flaskHeal: 0, endures: false };
  for (const [id, r] of Object.entries(ranks || {})) {
    const t = TALENT_BY_ID[id]; if (!t || !r) continue;
    for (const [k, v] of Object.entries(t.mods(r))) {
      if (k === 'attr') for (const [a, n] of Object.entries(v)) m.attr[a] += n;
      else if (typeof v === 'boolean') m[k] = m[k] || v;
      else if (k === 'chargeStun' || k === 'chargeCharges') m[k] = Math.max(m[k], v);
      else m[k] += v;
    }
  }
  return m;
}

// The Knight's three core abilities and the two a talent can add. cd in seconds, cost in Brown.
export const KNIGHT_KIT = {
  charge: { key: 'charge', slot: 1, name: 'Fart Charge', cost: 22, cd: 10, cast: 0.48, dmg: [10, 14], range: 9.5 },
  strike: { key: 'strike', slot: 2, name: 'Brown Strike', cost: 18, cd: 6, cast: 0.42, dmg: [16, 22], reach: 3.6, perStack: 0.12 },
  guard: { key: 'guard', slot: 3, name: 'Brown Shield', cost: 30, cd: 20, cast: 0.4, cap: 0.25, absorb: 0.65, time: 8 },
  quake: { key: 'quake', slot: 4, name: 'Brownquake', cost: 20, cd: 16, cast: 0.55, base: 14, perStack: 9, radius: 5, talent: 'quake' },
  soil: { key: 'soil', slot: 5, name: 'Return to Soil', cost: 25, cd: 45, cast: 0.5, heal: 0.20, over: 6, talent: 'soil' }
};
export const AUTO_ATTACK = { swing: 2.0, dmg: [8, 12], reach: 3.3, brown: 2 };
export const PRESSURE_MAX = 5;
