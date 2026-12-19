import {enemyChallenge} from './guardian-encounters.js';
// Browncraft Alpha 2.7.0 — procedural realms.
// Every traverse through a Pootal lays the realm out again from a new seed.
// This module is pure data: no THREE, no DOM. world3d.js turns the result into a scene.
// Lore source: Realm Lore & Story Bible (working canon) and World and Character Notes.

export const GROUND = 0, PATH = 1, WATER = 2, ROCK = 3;
export const AREA = { wild: 0, trail: 1, clearing: 2, arena: 3, pocket: 4, landing: 5, wall: 6 };

// The Movement: Pressure begets Release, Release begets Return, Return begets Pressure.
// Each passage finds the realm leaning toward one of the three.
export const MOVEMENT = {
  pressure: {
    id: 'pressure', name: 'Pressure',
    omen: 'The Movement leans toward Pressure. Fewer things walk here, and each one holds more than it should.',
    pack: -1, hp: 1.28, dmg: 1.12, elite: 0.16, hazard: 0.8, hazardPace: 1.0, luck: 0.6, croaks: 1.0, returned: 0
  },
  release: {
    id: 'release', name: 'Release',
    omen: 'The Movement leans toward Release. The realm is venting: more of everything, and none of it held back.',
    pack: 1, hp: 0.84, dmg: 0.95, elite: 0.06, hazard: 1.45, hazardPace: 0.78, luck: 0.15, croaks: 1.35, returned: 0
  },
  return: {
    id: 'return', name: 'Return',
    omen: 'The Movement leans toward Return. What falls here may not stay fallen.',
    pack: 0, hp: 1.0, dmg: 1.0, elite: 0.1, hazard: 1.0, hazardPace: 1.0, luck: 0.3, croaks: 1.1, returned: 0.3
  }
};

// Fighting styles shared by the realm rosters.
export const ARCHETYPES = {
  standard:   { hp: 1.0,  dmg: 1.0,  speed: 3.4, windup: 0.62, scale: 1.2,  xp: 1.0 },
  skirmisher: { hp: 0.62, dmg: 0.82, speed: 4.7, windup: 0.46, scale: 1.02, xp: 0.9 },
  bruiser:    { hp: 1.5,  dmg: 1.3,  speed: 2.6, windup: 0.86, scale: 1.42, xp: 1.5 },
  suppliant:  { hp: 0.74, dmg: 0.9,  speed: 3.1, windup: 0.66, scale: 1.08, xp: 0.75 }
};

export const REALM_THEMES = {
  // Weeping Fjarts — Return. Mournwillow's resin returns the living to the soil too early.
  fords: {
    id: 'fords', tier: 1, expectedLevel: 1, principle: 'return',
    cols: 42, rows: [64, 74], water: 0.33, rock: 0.05, channels: [2, 3], fissures: 0, terraces: 0,
    border: WATER, shoulder: 0.2, trailWidth: 1.55,
    hp: 88, damage: [12, 18], xp: 35,
    roster: [
      { name: 'Ash Revenant', arche: 'standard', weight: 3 },
      { name: 'Mire Stalker', arche: 'skirmisher', weight: 3 },
      { name: 'Bone Suppliant', arche: 'suppliant', weight: 3, pair: true },
      { name: 'Hollow Warden', arche: 'bruiser', weight: 1, deep: 0.35 }
    ],
    elite: { prefix: 'Returned', affix: 'returned', note: 'rises once more before it stays down' },
    hazard: { kind: 'resin', name: 'weeping resin', density: 7 },
    look: { cardboard: 0xb9a57c, trim: 0x4a4a32, cape: 0x3d4a2c, glow: 0x9fe8d0 },
    tint: { ground: [0.74, 0.86, 0.72], path: [1.42, 1.08, 0.68], shore: [0.56, 0.70, 0.62], rock: [0.62, 0.64, 0.58], arena: [1.05, 0.9, 0.6] },
    trophy: { id: 'BC-RSN-0001', name: 'Amber Resin Bead', icon: '❖', description: 'Hardened Mournwillow resin. Whatever is sealed inside has not finished returning.' },
    scenery: { tree: 0.085, hero: 0.012, scatter: 0.11 },
    arenaName: 'the Weeping Hollow',
    blurbs: [
      'The willows have rearranged the crossings since anyone last came through.',
      'Amber resin drips where the path used to be. The Fjarts found another way for you.',
      'Roots have drawn the old trail under. A new one is still wet.'
    ]
  },
  // Assfall Steppes — Pressure. Vuldross refuses to release anything.
  steppe: {
    id: 'steppe', tier: 2, expectedLevel: 3, principle: 'pressure',
    cols: 42, rows: [66, 76], water: 0.09, rock: 0.2, channels: [0, 0], fissures: 0, terraces: 7,
    border: ROCK, shoulder: 1.1, trailWidth: 1.7,
    hp: 110, damage: [15, 21], xp: 48,
    roster: [
      { name: 'Cinder Warden', arche: 'standard', weight: 3 },
      { name: 'Pale Drifter', arche: 'skirmisher', weight: 3 },
      { name: 'Kiln Thrall', arche: 'suppliant', weight: 2, pair: true },
      { name: 'Ash-Choked Knight', arche: 'bruiser', weight: 2, deep: 0.25 }
    ],
    elite: { prefix: 'Burdened', affix: 'burdened', note: 'holds its ground and will not be staggered' },
    hazard: { kind: 'steam', name: 'pressure vent', density: 8 },
    look: { cardboard: 0xc9a877, trim: 0x7a5a3a, cape: 0x6b4a2e, glow: 0xf2c27a },
    tint: { ground: [0.84, 0.76, 0.68], path: [1.34, 1.16, 0.92], shore: [1.0, 0.78, 0.5], rock: [0.7, 0.62, 0.54], arena: [1.1, 0.86, 0.6] },
    trophy: { id: 'BC-RSN-0002', name: 'Brownstone Condensate', icon: '❖', description: 'Mineral crust from a terrace pool. It is warm, and it hums when squeezed.' },
    scenery: { tree: 0.03, hero: 0.03, scatter: 0.09 },
    arenaName: 'the Burdened Terrace',
    blurbs: [
      'The terraces have shifted under their own weight. The climb is not the one you remember.',
      'Something below pushed the steps into a new order.',
      'Old valves have seized and new vents have opened. The Steppes hold their breath differently today.'
    ]
  },
  // Emberpood — Release. Cindergut cannot stop venting.
  ember: {
    id: 'ember', tier: 3, expectedLevel: 5, principle: 'release',
    cols: 42, rows: [68, 78], water: 0.1, rock: 0.15, channels: [0, 0], fissures: 4, terraces: 0,
    border: ROCK, shoulder: 0.9, trailWidth: 1.65,
    hp: 128, damage: [18, 25], xp: 62,
    roster: [
      { name: 'Coalwright', arche: 'standard', weight: 3 },
      { name: 'Smouldering Hound', arche: 'skirmisher', weight: 3 },
      { name: 'Root Suppliant', arche: 'suppliant', weight: 2, pair: true },
      { name: 'The Long Ember', arche: 'bruiser', weight: 1, deep: 0.4 }
    ],
    elite: { prefix: 'Venting', affix: 'venting', note: 'bursts when it falls' },
    hazard: { kind: 'vent', name: 'ember vent', density: 9 },
    look: { cardboard: 0x8f6a4c, trim: 0x3a2018, cape: 0x5a1d14, glow: 0xff7a3a },
    tint: { ground: [0.95, 0.84, 0.8], path: [1.5, 1.2, 1.02], shore: [1.3, 0.7, 0.4], rock: [0.6, 0.52, 0.5], arena: [1.3, 0.8, 0.56] },
    trophy: { id: 'BC-RSN-0003', name: 'Emberpood Spore Cinder', icon: '❖', description: 'A fungal spore that never stopped burning. New life, released too fast to take root.' },
    scenery: { tree: 0.02, hero: 0.035, scatter: 0.08 },
    arenaName: 'the Last Flame',
    blurbs: [
      'The fires have eaten the old trail. Fresh caps already crowd a new one.',
      'A vent tore the ground open overnight. The wilds grew back around it in a different shape.',
      'Spores settled, burned, and settled again. Nothing here stands where it stood.'
    ]
  }
};

export const PROCEDURAL_REALMS = Object.keys(REALM_THEMES);

export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  try {
    if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] >>> 0;
  } catch (_) { /* fall through */ }
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export const passageName = seed => (((seed >>> 16) ^ seed) & 0xffff).toString(16).toUpperCase().padStart(4, '0');

function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), d = hash2(x0 + 1, y0 + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
function fbm(x, y, s) {
  return valueNoise(x, y, s) * 0.55 + valueNoise(x * 2.1, y * 2.1, s + 17) * 0.3 + valueNoise(x * 4.3, y * 4.3, s + 31) * 0.15;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function pickMovement(theme, rng, forced) {
  if (forced && MOVEMENT[forced]) return MOVEMENT[forced];
  // A realm leans toward its own Guardian's principle half the time.
  const ids = ['pressure', 'release', 'return'];
  if (rng() < 0.5) return MOVEMENT[theme.principle];
  return MOVEMENT[ids[Math.floor(rng() * 3)]];
}

function weighted(list, rng) {
  const total = list.reduce((s, e) => s + e.weight, 0);
  let roll = rng() * total;
  for (const e of list) { roll -= e.weight; if (roll < 0) return e; }
  return list[list.length - 1];
}

/**
 * Lay out one passage of a realm.
 * opts: { level, cleared, movement, guardian, blend, fragments }
 *   guardian: Guardian in the arena (default: !cleared). blend: a second realm id whose creatures share the passage.
 *   fragments: Fragments held. When set, difficulty follows Fragments instead of the realm's own tier (2.9.0).
 */
export function generateRealm(id, seed, opts = {}) {
  const theme = REALM_THEMES[id];
  if (!theme) throw new Error('No procedural theme for realm ' + id);
  seed = seed >>> 0;
  const rng = makeRng(seed);
  const level = Math.max(1, opts.level || 1);
  const cleared = !!opts.cleared;
  const guardian = opts.guardian ?? !cleared;
  const blendTheme = opts.blend && opts.blend !== id ? REALM_THEMES[opts.blend] : null;
  const fragments = Number.isFinite(opts.fragments) ? clamp(opts.fragments, 0, 3) : null;
  const movement = pickMovement(theme, rng, opts.movement);

  const cols = theme.cols;
  const rows = theme.rows[0] + Math.floor(rng() * (theme.rows[1] - theme.rows[0] + 1));
  const N = cols * rows;
  const idx = (x, y) => y * cols + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const type = new Uint8Array(N), area = new Uint8Array(N);
  const nSeed = seed & 0xffff;

  // ---- fixed anchors -------------------------------------------------------
  // The Guardian arena never moves: it waits at the far (north) end of every passage.
  const arena = { x: Math.floor(cols / 2), y: 11, r: 7 };
  const gate = { x: arena.x, y: arena.y + arena.r + 5 };
  const landingX = clamp(Math.round(cols / 2 + (rng() - 0.5) * 16), 9, cols - 10);
  const pootal = { x: landingX, y: rows - 9 };
  const spawn = { x: landingX, y: rows - 7 };
  const landing = { x: landingX, y: rows - 8, r: 4.4 };

  // ---- raw terrain ---------------------------------------------------------
  const wet = new Float32Array(N), hard = new Float32Array(N);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    wet[idx(x, y)] = fbm(x / 7.5, y / 7.5, nSeed + 3);
    hard[idx(x, y)] = fbm(x / 6.0, y / 6.0, nSeed + 101);
  }
  const quantile = (arr, frac) => {
    if (frac <= 0) return Infinity;
    const sorted = Float32Array.from(arr).sort();
    return sorted[Math.max(0, Math.min(N - 1, Math.floor(N * (1 - frac))))];
  };
  const wetCut = quantile(wet, theme.water), hardCut = quantile(hard, theme.rock);
  for (let i = 0; i < N; i++) type[i] = wet[i] >= wetCut ? WATER : hard[i] >= hardCut ? ROCK : GROUND;

  // Weeping Fjarts: slow channels cross the woodland east to west. Every one must be forded.
  const channelCount = theme.channels[0] + Math.floor(rng() * (theme.channels[1] - theme.channels[0] + 1));
  for (let c = 0; c < channelCount; c++) {
    const y0 = gate.y + 8 + ((rows - 22 - gate.y) * (c + 0.5)) / channelCount + (rng() - 0.5) * 4;
    const amp = 2 + rng() * 3.5, freq = 0.12 + rng() * 0.12, phase = rng() * 6.28, half = 1.3 + rng() * 0.9;
    for (let x = 0; x < cols; x++) {
      const cy = y0 + Math.sin(x * freq + phase) * amp;
      for (let y = Math.floor(cy - half - 1); y <= Math.ceil(cy + half + 1); y++)
        if (inside(x, y) && Math.abs(y - cy) <= half) type[idx(x, y)] = WATER;
    }
  }
  // Emberpood: fissures torn open by centuries of venting.
  for (let f = 0; f < theme.fissures; f++) {
    let x = 4 + rng() * (cols - 8), y = gate.y + 6 + rng() * (rows - gate.y - 24), a = rng() * 6.28;
    const len = 9 + Math.floor(rng() * 12);
    for (let s = 0; s < len; s++) {
      a += (rng() - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a) * 0.8;
      const cx = Math.round(x), cy = Math.round(y);
      if (!inside(cx, cy)) break;
      type[idx(cx, cy)] = WATER;
      if (rng() < 0.45 && inside(cx + 1, cy)) type[idx(cx + 1, cy)] = WATER;
    }
  }
  // Assfall Steppes: pressure terraces step up toward the Guardian. Risers are stone, broken by gaps.
  const terrace = new Float32Array(N);
  if (theme.terraces) {
    const depth = (rows - 16) / theme.terraces;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const wob = (fbm(x / 5, y / 9, nSeed + 55) - 0.5) * 3.2;
      const t = clamp((rows - 8 - y + wob) / depth, 0, theme.terraces);
      const step = Math.floor(t), edge = t - step;
      terrace[idx(x, y)] = step;
      if (edge < 0.16 && step > 0 && valueNoise(x / 2.3, y / 2.3, nSeed + 77) > 0.3 && type[idx(x, y)] !== WATER) type[idx(x, y)] = ROCK;
    }
  }

  // ---- trail ---------------------------------------------------------------
  const carveDisc = (cx, cy, r, t, a, ragged = 0) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      if (!inside(x, y)) continue;
      const rr = r + (ragged ? (valueNoise(x / 1.7, y / 1.7, nSeed + 9) - 0.5) * ragged : 0);
      if (Math.hypot(x - cx, y - cy) > rr) continue;
      const k = idx(x, y);
      if (area[k] === AREA.arena || area[k] === AREA.wall) continue;
      if (t !== null && !(t === GROUND && type[k] === PATH)) type[k] = t;
      if (a && (area[k] === AREA.wild || a === AREA.landing)) area[k] = a;
    }
  };
  const carveLine = (ax, ay, bx, by, width, a, wobbleSeed) => {
    const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len * 2));
    const nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, fade = Math.sin(t * Math.PI);
      const w = (valueNoise(t * len / 4.2, wobbleSeed, nSeed + 200) - 0.5) * 3.4 * fade;
      const px = ax + (bx - ax) * t + nx * w, py = ay + (by - ay) * t + ny * w;
      if (theme.shoulder > 0.5) carveDisc(px, py, width + theme.shoulder, GROUND, 0);
      carveDisc(px, py, width, PATH, a);
    }
  };

  const waypoints = [{ x: landing.x, y: landing.y - 5 }];
  {
    let y = landing.y - 5, x = landing.x;
    while (y - 9 > gate.y + 7) {
      y -= 8 + Math.floor(rng() * 4);
      x = clamp(Math.round(x + (rng() - 0.5) * 26), 7, cols - 8);
      // Keep the trail from running dead straight.
      if (Math.abs(x - waypoints[waypoints.length - 1].x) < 5) x = clamp(x + (rng() < 0.5 ? -7 : 7), 7, cols - 8);
      waypoints.push({ x, y });
    }
  }
  const route = [{ x: landing.x, y: landing.y }, ...waypoints, { x: gate.x, y: gate.y }];

  // Arena first, so later carving cannot breach its wall.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const d = Math.hypot(x - arena.x, y - arena.y), k = idx(x, y);
    if (d <= arena.r) { type[k] = d < 3.2 ? PATH : GROUND; area[k] = AREA.arena; }
    else if (d <= arena.r + 3.2) {
      const mouth = Math.abs(x - arena.x) <= 1.6 && y > arena.y;
      type[k] = mouth ? PATH : ROCK; area[k] = mouth ? AREA.arena : AREA.wall;
    }
  }
  for (let y = arena.y + arena.r; y <= gate.y; y++) for (let dx = -1; dx <= 1; dx++) {
    const k = idx(arena.x + dx, y);
    if (area[k] !== AREA.arena) { type[k] = PATH; area[k] = AREA.trail; }
  }

  for (let i = 0; i < route.length - 1; i++) carveLine(route[i].x, route[i].y, route[i + 1].x, route[i + 1].y, theme.trailWidth, AREA.trail, i * 13.7);
  const clearings = waypoints.map((w, i) => ({ x: w.x, y: w.y, r: 3.1 + rng() * 1.5, i }));
  for (const c of clearings) carveDisc(c.x, c.y, c.r, GROUND, AREA.clearing, 1.4);
  carveDisc(gate.x, gate.y, 3.4, GROUND, AREA.clearing, 1.0);
  carveDisc(landing.x, landing.y, landing.r, GROUND, AREA.landing, 0.8);
  for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) type[idx(landing.x + dx, landing.y + dy)] = PATH;

  // Side pockets: optional risk, better reward.
  const pockets = [];
  const pocketCount = 3 + Math.floor(rng() * 3);
  for (let p = 0, guard = 0; p < pocketCount && guard < 40; guard++) {
    const from = clearings[1 + Math.floor(rng() * Math.max(1, clearings.length - 1))] || clearings[0];
    const dir = from.x < cols / 2 ? 1 : -1;
    const side = rng() < 0.7 ? dir : -dir;
    const px = clamp(Math.round(from.x + side * (9 + rng() * 7)), 5, cols - 6);
    const py = clamp(Math.round(from.y + (rng() - 0.5) * 9), gate.y + 5, rows - 14);
    if (Math.abs(px - from.x) < 7) continue;
    if (pockets.some(q => Math.hypot(q.x - px, q.y - py) < 9)) continue;
    if (clearings.some(c => c !== from && Math.hypot(c.x - px, c.y - py) < 6.5)) continue;
    carveLine(from.x, from.y, px, py, 1.05, AREA.trail, 400 + p * 7.1);
    const r = 2.5 + rng() * 0.9;
    carveDisc(px, py, r, GROUND, AREA.pocket, 0.8);
    pockets.push({ x: px, y: py, r, from: from.i });
    p++;
  }
  // One or two detours so the trail is not a single corridor.
  const loops = clearings.length > 3 ? 1 + Math.floor(rng() * 2) : 0;
  for (let l = 0; l < loops; l++) {
    const i = Math.floor(rng() * (clearings.length - 2));
    const a = clearings[i], b = clearings[i + 2];
    const mx = clamp(Math.round((a.x + b.x) / 2 + (rng() < 0.5 ? -1 : 1) * (8 + rng() * 6)), 6, cols - 7), my = Math.round((a.y + b.y) / 2);
    carveLine(a.x, a.y, mx, my, 1.1, AREA.trail, 700 + l * 3.3);
    carveLine(mx, my, b.x, b.y, 1.1, AREA.trail, 800 + l * 3.3);
  }

  // Realm edge.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
    const ragged = edge + (valueNoise(x / 3, y / 3, nSeed + 404) - 0.5) * 2.2;
    if (edge < 2 || ragged < 2.4) { const k = idx(x, y); if (area[k] === AREA.wild) type[k] = theme.border; }
  }

  // ---- connectivity --------------------------------------------------------
  const blocked = k => type[k] === WATER || type[k] === ROCK;
  const reach = new Uint8Array(N);
  {
    const stack = [idx(spawn.x, spawn.y)]; reach[stack[0]] = 1;
    while (stack.length) {
      const k = stack.pop(), x = k % cols, y = (k / cols) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= cols - 1 || ny >= rows - 1) continue;
        const nk = idx(nx, ny);
        if (reach[nk] || blocked(nk)) continue;
        reach[nk] = 1; stack.push(nk);
      }
    }
  }
  const reachable = (x, y) => inside(x, y) && reach[idx(x, y)] === 1;

  // Distance from the trail, used to keep scenery off the walking line.
  const trailDist = new Float32Array(N).fill(99);
  {
    const queue = [];
    for (let k = 0; k < N; k++) if (area[k] === AREA.trail || area[k] === AREA.clearing || area[k] === AREA.landing || area[k] === AREA.arena || area[k] === AREA.pocket) { trailDist[k] = 0; queue.push(k); }
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q], x = k % cols, y = (k / cols) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue;
        const nk = idx(nx, ny);
        if (trailDist[nk] > trailDist[k] + 1) { trailDist[nk] = trailDist[k] + 1; queue.push(nk); }
      }
    }
  }

  // ---- heights and tint ----------------------------------------------------
  let height = new Float32Array(N);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = idx(x, y), t = type[k];
    const relief = (fbm(x / 4.5, y / 4.5, nSeed + 900) - 0.5) * 0.5;
    let h = t === WATER ? -1.3 : t === ROCK ? (area[k] === AREA.wall ? 3.1 : 2.2 + relief * 2) : t === PATH ? -0.1 : 0.34 + relief;
    if (area[k] === AREA.arena) h = t === PATH ? 0.05 : 0.16;
    if (theme.terraces && t !== WATER) h += terrace[k] * 0.62;
    height[k] = h;
  }
  for (let pass = 0; pass < 2; pass++) {
    const out = Float32Array.from(height);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (inside(x + dx, y + dy)) { sum += height[idx(x + dx, y + dy)]; n++; } }
      out[idx(x, y)] = sum / n;
    }
    height = out;
  }
  // Keep narrow channels wet and their banks dry after smoothing.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = idx(x, y);
    if (type[k] === WATER) height[k] = Math.min(height[k], -0.9);
    else if (type[k] !== ROCK) {
      const base = theme.terraces ? terrace[k] * 0.62 : 0;
      height[k] = Math.max(height[k], base - 0.12);
    }
  }

  const tint = new Float32Array(N * 3);
  const nearWater = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => inside(x + dx, y + dy) && type[idx(x + dx, y + dy)] === WATER);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = idx(x, y), t = type[k];
    let c = t === PATH ? theme.tint.path : t === ROCK ? theme.tint.rock : t === WATER ? theme.tint.shore : theme.tint.ground;
    if (t === GROUND && nearWater(x, y)) c = theme.tint.shore;
    if (area[k] === AREA.arena) c = t === PATH ? theme.tint.path : theme.tint.arena;
    const v = 0.9 + valueNoise(x / 2.1, y / 2.1, nSeed + 1234) * 0.2;
    tint[k * 3] = c[0] * v; tint[k * 3 + 1] = c[1] * v; tint[k * 3 + 2] = c[2] * v;
  }
  {
    const out = Float32Array.from(tint);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (let ch = 0; ch < 3; ch++) {
      let sum = 0, n = 0;
      for (const [dx, dy] of [[0, 0], [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(x + dx, y + dy)) { sum += tint[idx(x + dx, y + dy) * 3 + ch]; n++; }
      out[idx(x, y) * 3 + ch] = sum / n;
    }
    tint.set(out);
  }

  // ---- depth ---------------------------------------------------------------
  // 0 at the Pootal, 1 at the Guardian. Enemy strength and reward quality rise with it.
  const depthAt = y => clamp(1 - (y - gate.y) / (spawn.y - gate.y), 0, 1);
  // 2.9.0: with Fragments known, a realm's strength comes from how deep the player has gone, not which realm it is.
  const tierMul = t => 1 + 0.23 * (t - 1);
  // 2.10.0: 2.5% a level past the expected level (was 6%), so talents outgrow realm foes. See tools/knight-balance.mjs.
  const LVL_SCALE = 0.025;
  const scaleFor = t => (fragments === null ? 1 + LVL_SCALE * Math.max(0, level - t.expectedLevel)
    : (1 + LVL_SCALE * Math.max(0, level - (1 + 2 * fragments))) * tierMul(1 + fragments) / tierMul(t.tier));
  const lvlScale = scaleFor(theme);

  // ---- scenery -------------------------------------------------------------
  const props = [];
  const add = (k, x, y, s = 1, extra) => props.push({ k, x: +x.toFixed(2), y: +y.toFixed(2), s: +s.toFixed(2), r: +(rng() * 6.283).toFixed(2), ...(extra || {}) });
  const jitter = () => (rng() - 0.5) * 0.7;
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const k = idx(x, y), t = type[k], a = area[k], td = trailDist[k];
    const roll = rng();
    if (t === ROCK) {
      if (a === AREA.wall) { if (roll < 0.7) add('boulder', x + jitter(), y + jitter(), 1.3 + rng() * 1.1); }
      else if (roll < 0.58) add('boulder', x + jitter(), y + jitter(), 0.6 + rng() * 0.95);
      else if (id === 'steppe' && roll < 0.72) add('mesa', x, y, 0.9 + rng() * 1.1);
      else if (id === 'ember' && roll < 0.72) add('spire', x, y, 0.9 + rng() * 1.3);
      continue;
    }
    if (t === WATER) {
      if (id === 'fords' && roll < 0.05) add('lily', x + jitter(), y + jitter(), 0.7 + rng() * 0.6);
      continue;
    }
    if (a === AREA.arena || a === AREA.landing) continue;
    const shore = nearWater(x, y);
    if (shore && roll < (id === 'fords' ? 0.34 : 0.2)) { add('reed', x + jitter(), y + jitter(), 0.7 + rng() * 0.7); continue; }
    if (td < 1.5) {
      // Right beside the walking line: low dressing only.
      if (t !== PATH && roll < theme.scenery.scatter * 0.6) add(id === 'fords' ? 'shroom' : 'shrub', x + jitter(), y + jitter(), 0.5 + rng() * 0.5);
      continue;
    }
    if (roll < theme.scenery.tree) {
      if (id === 'fords') add(rng() < 0.62 ? 'willow' : 'willowLow', x + jitter(), y + jitter(), 0.72 + rng() * 0.6);
      else if (id === 'steppe') add('shrub', x + jitter(), y + jitter(), 0.7 + rng() * 0.6);
      else add('spire', x + jitter(), y + jitter(), 0.8 + rng() * 1.2);
    } else if (roll < theme.scenery.tree + theme.scenery.hero) {
      if (id === 'fords') add('root', x + jitter(), y + jitter(), 0.6 + rng() * 0.6);
      else if (id === 'steppe') add('mesa', x + jitter(), y + jitter(), 0.75 + rng() * 0.9);
      else add('giantShroom', x + jitter(), y + jitter(), td > 4 && rng() < 0.2 ? 8.5 + rng() * 4 : rng() < 0.4 ? 4.6 + rng() * 2.4 : 2.2 + rng() * 2);
    } else if (roll < theme.scenery.tree + theme.scenery.hero + theme.scenery.scatter) {
      if (id === 'fords') add(rng() < 0.5 ? 'shroom' : 'root', x + jitter(), y + jitter(), 0.5 + rng() * 0.5);
      else if (id === 'steppe') add(rng() < 0.75 ? 'shrub' : 'ventlet', x + jitter(), y + jitter(), 0.55 + rng() * 0.5);
      else add(rng() < 0.55 ? 'emberCap' : 'shrub', x + jitter(), y + jitter(), 0.5 + rng() * 0.6);
    }
  }
  // Ruin markers line the trail; rune stones mark each clearing and point the way on.
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i], b = route[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 3.5; d < len - 2; d += 6 + rng() * 3) {
      const t = d / len, side = rng() < 0.5 ? -1 : 1;
      const px = a.x + (b.x - a.x) * t - ((b.y - a.y) / len) * side * 2.6, py = a.y + (b.y - a.y) * t + ((b.x - a.x) / len) * side * 2.6;
      const cx = Math.round(px), cy = Math.round(py);
      if (inside(cx, cy) && !blocked(idx(cx, cy)) && area[idx(cx, cy)] !== AREA.arena) add('ruin', px, py, 0.8 + rng() * 0.5);
    }
  }
  clearings.forEach(c => add('runestone', c.x + (c.r - 0.8) * (c.x < cols / 2 ? -0.7 : 0.7), c.y - (c.r - 0.9) * 0.7, 1));
  add('runestone', gate.x - 2.6, gate.y - 1.2, 1.25);
  add('runestone', gate.x + 2.6, gate.y - 1.2, 1.25);
  // The arena is authored, not rolled: the same landmarks stand around every passage's Guardian.
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8, rx = arena.x + Math.cos(ang) * (arena.r + 1.5), ry = arena.y + Math.sin(ang) * (arena.r + 1.5);
    if (Math.abs(rx - arena.x) < 2.6 && ry > arena.y) continue;
    props.push({ k: id === 'fords' ? 'willow' : id === 'steppe' ? 'mesa' : 'giantShroom', x: +rx.toFixed(2), y: +ry.toFixed(2), s: id === 'fords' ? 1.25 : id === 'steppe' ? 2.3 : 9 + (i % 3) * 1.6, r: +(i * 0.9).toFixed(2), arena: true });
  }
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    props.push({ k: 'ruin', x: +(arena.x + Math.cos(ang) * 5.6).toFixed(2), y: +(arena.y + Math.sin(ang) * 5.6).toFixed(2), s: 1.5, r: 0, arena: true });
  }

  // ---- hazards -------------------------------------------------------------
  const hazards = [];
  const calm = cleared ? 0.45 : 1;
  const hazardCount = Math.round(theme.hazard.density * movement.hazard * calm);
  for (let h = 0, guard = 0; h < hazardCount && guard < 400; guard++) {
    const seg = Math.floor(rng() * (route.length - 1)), a = route[seg], b = route[seg + 1], t = 0.15 + rng() * 0.7;
    const off = (rng() - 0.5) * 5.5;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const hx = a.x + (b.x - a.x) * t - ((b.y - a.y) / len) * off, hy = a.y + (b.y - a.y) * t + ((b.x - a.x) / len) * off;
    const cx = Math.round(hx), cy = Math.round(hy);
    if (!reachable(cx, cy) || area[idx(cx, cy)] === AREA.arena || area[idx(cx, cy)] === AREA.landing) continue;
    if (Math.hypot(hx - spawn.x, hy - spawn.y) < 11) continue;
    if (hazards.some(o => Math.hypot(o.x - hx, o.y - hy) < 4.2)) continue;
    hazards.push({ kind: theme.hazard.kind, name: theme.hazard.name, x: +hx.toFixed(2), y: +hy.toFixed(2), r: theme.hazard.kind === 'resin' ? 1.2 + rng() * 0.5 : 1.25, period: (3.6 + rng() * 2.4) * movement.hazardPace, phase: rng() * 6, depth: depthAt(hy) });
    h++;
  }
  // Vuldross and Cindergut share their arenas with the vents that define them.
  if (guardian && theme.hazard.kind !== 'resin') {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      hazards.push({ kind: theme.hazard.kind, name: theme.hazard.name, x: +(arena.x + Math.cos(ang) * 4.2).toFixed(2), y: +(arena.y + Math.sin(ang) * 4.2).toFixed(2), r: 1.25, period: 5.2, phase: i * 1.3, depth: 1, arena: true });
    }
  }

  // ---- enemies -------------------------------------------------------------
  const packs = [];
  const safe = (x, y) => Math.hypot(x - spawn.x, y - spawn.y) > 12 && Math.hypot(x - arena.x, y - arena.y) > arena.r + 9.5;
  const makeMember = (depth, forceElite, forceArche, kind) => {
    // A blended passage draws about a third of its creatures from the second realm. They keep their own strength and resin.
    const home = blendTheme && !forceArche && rng() < 0.35 ? blendTheme : theme;
    const pool = home.roster.filter(r => !r.deep || depth >= r.deep);
    const pick = forceArche ? (home.roster.find(r => r.arche === forceArche) || weighted(pool, rng)) : weighted(pool, rng);
    const arche = ARCHETYPES[pick.arche];
    const elite = !!forceElite;
    let affix = elite ? home.elite.affix : null;
    if (!elite && movement.returned && pick.arche !== 'bruiser' && rng() < movement.returned) affix = 'returned';
    const challenge=enemyChallenge(depth,elite,kind);
    const hp = Math.round(home.hp * arche.hp * (1 + 0.35 * depth) * movement.hp * scaleFor(home) * challenge.hp);
    const dm = arche.dmg * (1 + 0.25 * depth) * movement.dmg * scaleFor(home) * challenge.damage;
    return {
      home: home.id,
      name: elite ? `${home.elite.prefix} ${pick.name}` : affix === 'returned' ? `Returning ${pick.name}` : pick.name,
      base: pick.name, arche: pick.arche, elite, affix, pair: !!pick.pair,
      hp, damage: [Math.round(home.damage[0] * dm), Math.round(home.damage[1] * dm)],
      xp: Math.round(home.xp * arche.xp * (1 + 0.5 * depth) * (elite ? 2.5 : 1)),
      speed: arche.speed * (affix === 'burdened' ? 0.85 : 1), windup: arche.windup, scale: arche.scale * (elite ? 1.18 : 1)
    };
  };
  const addPack = (cx, cy, size, { elite = false, kind = 'trail' } = {}) => {
    if (!safe(cx, cy)) return null;
    const depth = depthAt(cy), members = [];
    // Release crowds the realm, Pressure thins it. Neither empties nor floods a single fight.
    if (movement.pack > 0 && rng() < 0.55) size += 1;
    if (movement.pack < 0 && size > 1) size -= 1;
    size = clamp(size, 1, 3);
    for (let m = 0; m < size; m++) members.push(makeMember(depth, elite && m === 0, null, kind));
    // Suppliants never kneel alone.
    if (members.length === 1 && members[0].pair && !members[0].elite) members.push(makeMember(depth, false, 'suppliant'));
    const placed = [];
    members.forEach((mem, m) => {
      for (let tries = 0; tries < 14; tries++) {
        const ang = (m / members.length) * 6.283 + rng() * 1.2, rad = members.length === 1 ? tries * 0.4 : 1.3 + rng() * 1.1 + tries * 0.15;
        const mx = Math.round(cx + Math.cos(ang) * rad), my = Math.round(cy + Math.sin(ang) * rad);
        if (reachable(mx, my) && !placed.some(p => p.x === mx && p.y === my)) { placed.push({ ...mem, x: mx, y: my }); break; }
      }
    });
    if (!placed.length) return null;
    const pack = { x: cx, y: cy, depth: +depth.toFixed(2), kind, members: placed };
    packs.push(pack);
    return pack;
  };
  clearings.forEach((c, i) => {
    const depth = depthAt(c.y);
    const size = 1 + (depth > 0.45 ? 1 : 0) + (depth > 0.8 && rng() < 0.3 ? 1 : 0);
    addPack(c.x, c.y, size, { elite: rng() < movement.elite + depth * 0.1 });
  });
  for (let i = 1; i < route.length - 2; i++) {
    const a = route[i], b = route[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 13 && rng() < 0.4) addPack(Math.round((a.x + b.x) / 2), Math.round((a.y + b.y) / 2), 1, { kind: 'patrol' });
  }
  addPack(gate.x, gate.y + 5, 2, { elite: guardian && rng() < 0.55, kind: 'gate' });
  // Never leave a passage nearly empty.
  for (let i = 1, guard = 0; packs.reduce((n, p) => n + p.members.length, 0) < 5 && guard < 12; guard++, i++) {
    const a = route[1 + (i % (route.length - 2))], b = route[2 + (i % (route.length - 2))] || a;
    addPack(Math.round(a.x + (b.x - a.x) * (0.3 + rng() * 0.4)), Math.round(a.y + (b.y - a.y) * (0.3 + rng() * 0.4)), 1, { kind: 'patrol' });
  }

  // ---- caches --------------------------------------------------------------
  const caches = [];
  pockets.forEach((p, i) => {
    const depth = depthAt(p.y), guarded = rng() < 0.72;
    caches.push({ kind: 'chest', x: p.x, y: p.y, depth: +depth.toFixed(2), guarded });
    if (guarded) addPack(p.x, p.y + 1, depth > 0.6 ? 2 : 1, { elite: rng() < 0.4 + movement.elite, kind: 'pocket' });
  });
  for (let t = 0, guard = 0; t < 3 && guard < 80; guard++) {
    const c = clearings[Math.floor(rng() * clearings.length)], ang = rng() * 6.283;
    const tx = Math.round(c.x + Math.cos(ang) * (c.r - 0.6)), ty = Math.round(c.y + Math.sin(ang) * (c.r - 0.6));
    if (!reachable(tx, ty) || caches.some(o => Math.hypot(o.x - tx, o.y - ty) < 5)) continue;
    caches.push({ kind: 'trash', x: tx, y: ty, depth: +depthAt(ty).toFixed(2), guarded: false });
    t++;
  }
  // A Brown seep rises about halfway in: one refill, no more.
  const mid = clearings[Math.floor(clearings.length / 2)] || clearings[0];
  const seep = { x: mid.x + (mid.x < cols / 2 ? 1 : -1) * Math.max(1, Math.round(mid.r - 1.4)), y: mid.y + 1 };
  if (!reachable(seep.x, seep.y)) { seep.x = mid.x; seep.y = mid.y; }

  // No Guardian answers in a wild landing. Its ring stands empty, holding a hoard instead.
  if (!guardian) caches.push({ kind: 'chest', x: arena.x, y: arena.y, depth: 1, guarded: false, hoard: true });
  const boss = guardian ? { x: arena.x, y: arena.y } : null;
  const enemyCount = packs.reduce((s, p) => s + p.members.length, 0);
  const blurb = theme.blurbs[Math.floor(rng() * theme.blurbs.length)];

  return {
    id, seed, passage: passageName(seed), theme, movement, level, cleared, guardian: !!boss, blend: blendTheme ? blendTheme.id : null, fragments,
    cols, rows, type, height, tint, area, reach, trailDist,
    spawn, pootal, landing, arena, gate, boss, seep, route, clearings, pockets,
    props, hazards, packs, caches, blurb,
    depthAt,
    summary: {
      enemies: enemyCount, elites: packs.reduce((s, p) => s + p.members.filter(m => m.elite).length, 0),
      packs: packs.length, caches: caches.length, hazards: hazards.length, props: props.length, length: rows
    }
  };
}

/** Scale a corpse or cache reward by where and how it was earned. Used by app.js. */
export function rewardProfile(info = {}) {
  const theme = REALM_THEMES[info.zone], resinTheme = REALM_THEMES[info.resin] || theme;
  const tier = theme?.tier || 1, depth = clamp(info.depth || 0, 0, 1);
  const move = MOVEMENT[info.movement] || { luck: 0, croaks: 1 };
  const base = info.boss ? [100, 200] : info.cache === 'chest' ? [30, 90] : info.cache === 'trash' ? [4, 26] : info.elite ? [45, 120] : [1, 80];
  const croakScale = (1 + (tier - 1) * 0.35 + depth * 0.5) * move.croaks;
  return {
    croaks: [Math.round(base[0] * croakScale), Math.round(base[1] * croakScale)],
    itemChance: info.boss || info.elite || info.cache === 'chest' ? 1 : info.cache === 'trash' ? 0.7 : Math.min(0.9, 0.45 + depth * 0.3),
    bonusItemChance: info.boss ? 0.6 : info.cache === 'chest' ? 0.35 + depth * 0.25 : info.elite ? 0.25 : 0,
    pools: info.cache === 'chest' ? ['chest', 'elite_enemy'] : info.cache === 'trash' ? ['trash_pile', 'crate', 'common_enemy'] : info.boss || info.elite ? ['elite_enemy', 'enemy', 'common_enemy'] : ['common_enemy', 'enemy'],
    luck: (tier - 1) * 0.35 + depth * 0.6 + move.luck + (info.elite ? 0.6 : 0) + (info.boss ? 1.2 : 0) + (info.cache === 'chest' ? 0.8 : 0),
    // Realm resin (2.9.0): 10 of one kind crafts an Attunement Shard in A'jol. A blended passage drops the resin of the creature's own realm.
    trophy: resinTheme ? { ...resinTheme.trophy, chance: info.boss ? 1 : info.elite ? 0.6 : info.cache === 'chest' ? 1 : info.cache ? 0.15 : 0.15,
      amount: info.boss ? [3, 5] : info.elite ? [1, 2] : info.cache === 'chest' ? [2, 4] : [1, 1] } : null
  };
}
