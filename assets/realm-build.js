import {dressFieldPootal} from './field-paper-props.js';
import {buildPootalGate} from './pootal-gate.js';
import { dressBogkeeperChests } from './bogkeeper-chest.js';
import { dressFjartsBoulders } from './fjarts-kraft-boulders.js';
// Browncraft Alpha 2.7.0 — scene construction for procedural realms, the rune Pootal, and A'jol set dressing.
export { GUARDIAN_BASE } from './guardian-encounters.js';
import { guardianStats, GUARDIAN_PATTERNS } from './guardian-encounters.js';
// These methods are mixed into World3D (see the end of world3d.js). They read the plan made by realm-gen.js
// and build it with instanced scenery so a passage twice the size of the old realms costs fewer draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { generateRealm, randomSeed, REALM_THEMES, WATER, ROCK, PATH, AREA } from './realm-gen.js?v=2.11.0';
import { realmInfo } from './pootal-progression.js?v=2.11.0';

const TILE = 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const HAZARD_LOOK = {
  resin: { base: 0xb8771f, ring: 0xffc45a, burst: 0xffc45a, opacity: 0.4 },
  steam: { base: 0x9c7a52, ring: 0xf2d7a8, burst: 0xfff1d6, opacity: 0.42 },
  vent: { base: 0x8a2c10, ring: 0xff7a30, burst: 0xffa040, opacity: 0.6 }
};
const POOTAL_STONE = { hearth: 0x9a927e, fords: 0x86907a, steppe: 0xa8906c, ember: 0x7a655a, stillwater: 0x8e927f };

// Merge simple shapes into one vertex-coloured geometry so a whole prop is a single instanced draw.
function kit(parts) {
  const list = parts.map(([geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  });
  const merged = mergeGeometries(list, false);
  list.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

function swirlTexture() {
  const size = 256, cv = document.createElement('canvas'); cv.width = cv.height = size;
  const cx = cv.getContext('2d');
  const grad = cx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#fff0b8'); grad.addColorStop(0.35, '#e0a84e'); grad.addColorStop(0.75, '#8a5424'); grad.addColorStop(1, '#3a2010');
  cx.fillStyle = grad; cx.fillRect(0, 0, size, size);
  cx.globalCompositeOperation = 'lighter';
  for (let arm = 0; arm < 5; arm++) {
    cx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const a = arm * (Math.PI * 2 / 5) + t * 5.2, r = 6 + t * (size / 2 - 10);
      const x = size / 2 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r;
      if (t === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
    }
    cx.strokeStyle = `rgba(255,220,140,${0.16 + arm * 0.02})`; cx.lineWidth = 9 - arm; cx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const realmMethods = {
  foeScale(e) { return e.baseScale || (e.boss ? 1.72 : 1.2); },

  // ------------------------------------------------------------------ plan
  beginRealm(zone) {
    const params = new URLSearchParams(globalThis.location?.search || '');
    const forced = this._nextRealmSeed ?? (params.get('realm') === zone.id && params.has('seed') ? Number(params.get('seed')) : null);
    this._nextRealmSeed = null;
    const seed = Number.isFinite(forced) && forced !== null ? forced >>> 0 : randomSeed();
    const o = this._realmOpts || {};
    const realm = generateRealm(zone.id, seed, { level: this.state.level, cleared: !!this.state.bossKills[zone.id], movement: params.get('movement') || undefined, guardian: o.guardian, blend: o.blend, fragments: o.fragments });
    this.realm = realm;
    this.cols = realm.cols; this.rows = realm.rows; this.w = this.cols * TILE; this.h = this.rows * TILE;
    this.type = realm.type; this.height = realm.height;
    return realm;
  },

  realmBlocked(x, y) {
    const t = this.type[y * this.cols + x];
    return t === WATER || t === ROCK;
  },

  realmTintAt(gx, gy, out) {
    const r = this.realm, cx = Math.min(r.cols - 1, Math.max(0, gx)), cy = Math.min(r.rows - 1, Math.max(0, gy));
    const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(r.cols - 1, x0 + 1), y1 = Math.min(r.rows - 1, y0 + 1), fx = cx - x0, fy = cy - y0;
    for (let ch = 0; ch < 3; ch++) {
      const a = r.tint[(y0 * r.cols + x0) * 3 + ch], b = r.tint[(y0 * r.cols + x1) * 3 + ch], c = r.tint[(y1 * r.cols + x0) * 3 + ch], d = r.tint[(y1 * r.cols + x1) * 3 + ch];
      out[ch] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
    }
    return out;
  },

  paintRealmTerrain(geo) {
    const p = geo.attributes.position, colors = new Float32Array(p.count * 3), rgb = [1, 1, 1];
    for (let i = 0; i < p.count; i++) {
      const g = this.gridOf(p.getX(i), p.getZ(i));
      this.realmTintAt(g.x, g.y, rgb);
      colors[i * 3] = rgb[0]; colors[i * 3 + 1] = rgb[1]; colors[i * 3 + 2] = rgb[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  },

  // --------------------------------------------------------------- scenery
  instanceRealmModel(key, items, baseHeight, name) {
    if (!items.length) return null;
    const prototype = this.cloneModelAsset(key, 1, { axis: 'y' });
    if (!prototype) return null;
    prototype.updateMatrixWorld(true);
    const pieces = [];
    prototype.traverse(o => { if (o.isMesh) pieces.push(o); });
    const batches = pieces.map((piece, i) => {
      const batch = new THREE.InstancedMesh(piece.geometry, piece.material, items.length);
      batch.name = `${name}-${i}`; batch.userData.modelAsset = key; batch.castShadow = false; batch.receiveShadow = true;
      this.zoneGroup.add(batch);
      return batch;
    });
    const transform = new THREE.Matrix4(), instance = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), scale = new THREE.Vector3();
    items.forEach((it, slot) => {
      const h = baseHeight * it.s, wob = 0.9 + ((slot * 37) % 20) / 100;
      e.set(0, it.r, 0); q.setFromEuler(e); scale.set(h * wob, h, h * (1.9 - wob));
      transform.compose(this.worldPos(it.x, it.y, 0.01), q, scale);
      pieces.forEach((piece, j) => { instance.multiplyMatrices(transform, piece.matrixWorld); batches[j].setMatrixAt(slot, instance); });
    });
    batches.forEach(b => { b.instanceMatrix.needsUpdate = true; b.computeBoundingSphere(); });
    return batches;
  },

  scatterKit(name, geometry, material, items, opts = {}) {
    if (!items.length) { geometry.dispose(); material.dispose(); return null; }
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.name = name; mesh.castShadow = false; mesh.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), scale = new THREE.Vector3();
    items.forEach((it, i) => {
      const pos = this.worldPos(it.x, it.y, opts.lift || 0);
      if (opts.y !== undefined) pos.y = opts.y;
      e.set(opts.tilt ? Math.sin(it.r * 3) * opts.tilt : 0, it.r, opts.tilt ? Math.cos(it.r * 5) * opts.tilt : 0); q.setFromEuler(e);
      const s = it.s * (opts.scale || 1);
      scale.set(s * (opts.squash ? 1.25 : 1), s * (opts.squash ? 0.72 : 1), s);
      m.compose(pos, q, scale); mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    this.zoneGroup.add(mesh);
    return mesh;
  },

  buildRealmScenery() {
    const r = this.realm, id = r.id, by = {};
    for (const p of r.props) (by[p.k] ||= []).push(p);
    const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, ...o });
    const stone = id === 'steppe' ? 0x7e6c5b : id === 'ember' ? 0x4a3d36 : 0x56564f;

    const stockRocks = this.scatterKit('realm-boulders', new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: stone, roughness: 0.98, flatShading: true }), by.boulder || [], { lift: -0.25, squash: true, tilt: 0.5 });
    if (id === 'fords') void dressFjartsBoulders(this, stockRocks, by.boulder || []);

    // Weeping Fjarts: the supplied willow, instanced. Emberpood: the supplied ember-cap, from sprout to landmark giant.
    const willows = [...(by.willow || []), ...(by.willowLow || []).map(p => ({ ...p, s: p.s * 0.72 }))];
    if (!this.instanceRealmModel('willow', willows, 6.8, 'realm-willow')) willows.slice(0, 18).forEach(p => this.willowTree(p.x, p.y, p.s));
    const caps = (by.giantShroom || []).map(p => ({ ...p, s: p.s / 3 }));
    if (!this.instanceRealmModel('mushroom', caps, 3, 'realm-embercap')) caps.slice(0, 16).forEach(p => this.emberFungus(p.x, p.y, p.s * 1.4));

    const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
    const half = r2 => new THREE.SphereGeometry(r2, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const blade = (w, h) => new THREE.PlaneGeometry(w, h);
    const ruinColor = id === 'steppe' ? 0x8a7a66 : id === 'ember' ? 0x4d423c : 0x5d5a53, moss = id === 'fords' ? 0x55623a : ruinColor;
    this.scatterKit('realm-ruins', kit([
      [new THREE.BoxGeometry(0.46, 1.9, 0.46), ruinColor, [0, 0.95, 0]], [new THREE.BoxGeometry(0.62, 0.2, 0.62), ruinColor, [0, 1.96, 0]],
      [new THREE.BoxGeometry(0.7, 0.24, 0.7), ruinColor, [0, 0.12, 0]], [new THREE.BoxGeometry(0.5, 0.14, 0.5), moss, [0, 2.1, 0], [0, 0.4, 0.08]]
    ]), std({ flatShading: true }), by.ruin || [], { tilt: 0.07 });
    this.scatterKit('realm-mesas', kit([
      [cyl(0.42, 0.56, 1.5), 0x826347, [0, 0.75, 0]], [cyl(0.6, 0.64, 0.42, 9), 0xa37b52, [0, 1.66, 0]], [cyl(0.34, 0.4, 0.5), 0x8d6c4b, [0.12, 2.1, 0.05]]
    ]), std({ flatShading: true }), by.mesa || []);
    this.scatterKit('realm-spires', kit([
      [cyl(0.12, 0.34, 3.2, 6), 0x2b2927, [0, 1.6, 0]], [cyl(0.05, 0.09, 1.3, 5), 0x2b2927, [0.36, 2.5, 0], [0, 0, -0.75]], [cyl(0.05, 0.09, 1.1, 5), 0x33302c, [-0.32, 2.1, 0.05], [0, 0, 0.8]]
    ]), std({ flatShading: true }), by.spire || [], { tilt: 0.1 });
    this.scatterKit('realm-roots', kit([
      [new THREE.IcosahedronGeometry(0.5, 1), 0x4f4a34, [0, 0.22, 0], [0, 0, 0], [1.4, 0.7, 1.1]],
      [cyl(0.08, 0.12, 1.2, 6), 0x45362a, [0.2, 0.38, 0.1], [0.2, 0.3, 0.9]], [cyl(0.08, 0.12, 1.2, 6), 0x45362a, [-0.22, 0.38, -0.12], [-0.3, 1.2, -0.8]], [cyl(0.07, 0.11, 1.0, 6), 0x3c3126, [0, 0.4, 0.26], [0.9, 2.2, 0.2]]
    ]), std({ flatShading: true }), by.root || []);
    this.scatterKit('realm-shrooms', kit([
      [cyl(0.07, 0.1, 0.6, 7), 0x8d7d69, [0, 0.3, 0]], [half(0.28), 0x7f5a3d, [0, 0.58, 0], [0, 0, 0], [1.05, 0.7, 1]],
      [cyl(0.06, 0.08, 0.42, 7), 0x8d7d69, [0.26, 0.21, 0.1]], [half(0.2), 0x8a6444, [0.26, 0.4, 0.1], [0, 0, 0], [1.05, 0.7, 1]],
      [cyl(0.05, 0.07, 0.3, 7), 0x8d7d69, [-0.2, 0.15, 0.18]], [half(0.16), 0x74503a, [-0.2, 0.28, 0.18], [0, 0, 0], [1.05, 0.7, 1]]
    ]), std(), by.shroom || []);
    this.scatterKit('realm-embercaps', kit([
      [cyl(0.16, 0.26, 1.3, 8), 0x5f4332, [0, 0.65, 0]], [half(0.6), 0xc2602e, [0, 1.3, 0], [0, 0, 0], [1.1, 0.7, 1.1]],
      [cyl(0.09, 0.14, 0.7, 7), 0x5f4332, [0.5, 0.35, 0.2]], [half(0.34), 0xd0702f, [0.5, 0.7, 0.2], [0, 0, 0], [1.1, 0.7, 1.1]]
    ]), std({ roughness: 0.6, emissive: 0xff5a1a, emissiveIntensity: 0.34 }), by.emberCap || []);
    const shrubColor = id === 'ember' ? 0x5a4a3a : 0xa08b4d;
    this.scatterKit('realm-shrubs', kit([0, 1, 2, 3, 4].map(i => [blade(0.52, 0.34 + (i % 3) * 0.1), shrubColor, [Math.sin(i * 2.1) * 0.16, 0.18, Math.cos(i * 1.7) * 0.16], [0, i * 1.26, Math.sin(i * 3) * 0.4]])), std({ side: THREE.DoubleSide }), by.shrub || []);
    const reedColor = id === 'steppe' ? 0x98855f : id === 'ember' ? 0x6a5540 : 0x7f8450;
    this.scatterKit('realm-reeds', kit([0, 1, 2, 3, 4, 5, 6].map(i => [blade(0.12, 1.5 + (i % 4) * 0.25), reedColor, [Math.sin(i * 2.4) * 0.27, 0.78 + (i % 4) * 0.1, Math.cos(i * 1.9) * 0.27], [0, i * 0.9, Math.sin(i * 2) * 0.09]])), std({ side: THREE.DoubleSide }), by.reed || [], { lift: 0.02 });
    this.scatterKit('realm-lilies', kit([0, 1, 2, 3, 4].map(i => [new THREE.CircleGeometry(0.18 + (i % 3) * 0.06, 10), 0x6b7e3c, [Math.sin(i * 2.3) * 0.45, i * 0.004, Math.cos(i * 1.3) * 0.45], [-Math.PI / 2, 0, 0]])), std({ side: THREE.DoubleSide }), by.lily || [], { y: -0.36 });
    this.scatterKit('realm-ventlets', kit([
      [cyl(0.4, 0.5, 0.22, 12), 0x8f6b46, [0, 0.05, 0]], [new THREE.CircleGeometry(0.32, 14), 0xd9a066, [0, 0.17, 0], [-Math.PI / 2, 0, 0]]
    ]), std({ side: THREE.DoubleSide, emissive: 0x8b5a26, emissiveIntensity: 0.25 }), by.ventlet || []);

    // Rune stones: ancient markers at each clearing. Their glow takes the colour of the passage's Movement.
    const glow = { pressure: 0xe0a04a, release: 0xff7a3a, return: 0x8fe0c2 }[r.movement.id];
    this.realmRunes = [];
    for (const p of by.runestone || []) {
      const g = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.52, 2.5, 4), new THREE.MeshStandardMaterial({ color: ruinColor, roughness: 1, flatShading: true }));
      slab.position.y = 1.25; slab.rotation.y = Math.PI / 4; g.add(slab);
      const runeMat = new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 1.3, roughness: 0.5 });
      [[0, 1.75, 0.2, 0.3], [0.05, 1.35, 0.26, 0.3], [-0.04, 0.95, 0.16, 0.34]].forEach(([x, y, w, z], i) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.05), runeMat); bar.position.set(x, y, z - (2.5 - y) * 0.02); bar.rotation.z = (i - 1) * 0.5; g.add(bar);
        const back = bar.clone(); back.position.z = -bar.position.z; g.add(back);
      });
      g.position.copy(this.worldPos(p.x, p.y)); g.scale.setScalar(p.s); g.name = 'Rune stone';
      this.zoneGroup.add(g); this.realmRunes.push(runeMat);
    }
    this.buildAmbientParticles();
  },

  // ---------------------------------------------------------------- actors
  async buildRealmActors() {
    const r = this.realm;
    this.spawn = { ...r.spawn };
    this.playerObj = await this.buildFrogKnight(0xc9a15a);
    this.playerObj.name = 'wanderer';
    this.playerObj.userData.syncGear?.(this.characterGear);
    this.playerObj.scale.setScalar(1.15 * (this.playerObj.userData.customization?.overallScale || 1));
    this.playerObj.position.copy(this.worldPos(this.spawn.x, this.spawn.y));
    this.zoneGroup.add(this.playerObj);

    this.enemies = [];
    r.packs.forEach((pack, packIndex) => pack.members.forEach(m => {
      const obj = this.buildEnemyFigure(0x3d332c, 0x2a1e1e, m.elite ? 0xe0b04a : 0xb2422f, 0xb2422f, 0x6b4a3a, { ...r.theme.look, elite: m.elite, affix: m.affix, arche: m.arche });
      obj.scale.setScalar(m.scale);
      obj.position.copy(this.worldPos(m.x, m.y));
      this.zoneGroup.add(obj);
      this.enemies.push({
        name: m.name, obj, hp: m.hp, hpMax: m.hp, home: this.worldPos(m.x, m.y), xp: m.xp, boss: false, damage: m.damage, bossMove: null,
        engaged: false, cool: 0, wander: rnd(0, 3), dest: null, ai: 'idle', at: 0, flash: 0, hitDone: false, introduced: false,
        baseScale: m.scale, speed: m.speed, windup: m.windup, elite: m.elite, affix: m.affix, arche: m.arche, pack: packIndex, depth: pack.depth, homeRealm: m.home
      });
    }));
    if (r.boss) {
      const bossInfo = realmInfo(this.zone.id);
      const obj = this.buildGuardianRig(bossInfo.model) || this.figure(0x3d332c, 0x2a1e1e, 0xb2422f, 0xb2422f, 0x6b4a3a, 'enemy');
      obj.scale.setScalar(1.72);
      obj.position.copy(this.worldPos(r.boss.x, r.boss.y));
      obj.userData.ring.material.color.setHex(0xd9752b);
      const bossLight = new THREE.PointLight(0x8b3a22, 1.6, 9); bossLight.position.y = 3.1; obj.add(bossLight);
      this.zoneGroup.add(obj);
      const f = r.fragments ?? 0;
      const {hp:bossHp, damage:bossDmg}=guardianStats(f);
      const enemy = {
        name: bossInfo.boss, obj, hp: bossHp, hpMax: bossHp, home: this.worldPos(r.boss.x, r.boss.y), xp: 175 + 75 * (f || 0), boss: true,
        damage: bossDmg, bossMove: 'boughSweep', guardianPattern:GUARDIAN_PATTERNS[this.zone.id], speed:4.15,
        engaged: false, cool: 0, wander: rnd(0, 3), dest: null, ai: 'idle', at: 0, flash: 0, hitDone: false, introduced: false, depth: 1
      };
      if (enemy.bossMove === 'boughSweep') { enemy.telegraph = this.buildBoughSweepTelegraph(); this.zoneGroup.add(enemy.telegraph); }
      this.enemies.push(enemy);
    }
    this.state.enemies = this.enemies.filter(e => e.hp > 0).length;
    const d = 30;
    this.camera.position.copy(this.playerObj.position).add(new THREE.Vector3(0, d * 0.74, d * 0.72));
    this.controls.target.copy(this.playerObj.position).add(new THREE.Vector3(0, 1.3, 0));
  },

  // --------------------------------------------------------------- hazards
  buildRealmHazards() {
    this.realmHazards = []; this.realmBursts = [];
    const r = this.realm; if (!r) return;
    for (const h of r.hazards) {
      const look = HAZARD_LOOK[h.kind], R = h.r * TILE * (h.kind === 'resin' ? 0.62 : 0.8), group = new THREE.Group();
      group.position.copy(this.worldPos(h.x, h.y, 0.09)); group.name = h.name;
      const base = new THREE.Mesh(new THREE.CircleGeometry(R, 26), new THREE.MeshBasicMaterial({ color: look.base, transparent: true, opacity: look.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      base.rotation.x = -Math.PI / 2; group.add(base);
      let ring = null, burst = null;
      if (h.kind !== 'resin') {
        ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.9, R, 36), new THREE.MeshBasicMaterial({ color: look.ring, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; group.add(ring);
        burst = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.85, 5.5, 12, 1, true), new THREE.MeshBasicMaterial({ color: look.burst, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        burst.position.y = 2.75; burst.visible = false; group.add(burst);
      }
      this.zoneGroup.add(group);
      this.realmHazards.push({ ...h, R, group, base, ring, burst, last: 0, tick: 0, burstT: 0 });
    }
  },

  environDamage(amount, label, color = '#e0a84e') {
    // Slow decay never lands the killing blow; it only leaves the wanderer exposed.
    const s = this.state, taken = Math.min(amount, Math.max(0, s.hp - 1));
    if (taken <= 0) return;
    s.hp -= taken; s.flash = (s.flash || 0) + 1;
    this.popup(`-${taken} ${label}`, color, this.playerObj.position);
    this.mark();
  },

  spawnRealmBurst(position, radius, damage, name, delay = 0.9) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.08, radius, 40), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(position).setY(this.groundY(position) + 0.12);
    this.zoneGroup.add(ring);
    this.realmBursts.push({ ring, radius, damage, name, delay, t: 0, done: false });
  },

  updateRealm(dt, time) {
    if (!this.realm) return;
    for (const cache of this.realmCaches || []) cache.obj.userData.bogkeeper?.tick(dt);
    const p = this.playerObj.position, alive = this.state.mode !== 'dead', tier = this.realm.theme.tier;
    for (const h of this.realmHazards || []) {
      const d = Math.hypot(p.x - h.group.position.x, p.z - h.group.position.z);
      if (d > 80) continue;
      if (h.kind === 'resin') {
        h.base.material.opacity = 0.36 + Math.sin(time * 1.3 + h.phase) * 0.07;
        if (alive && d < h.R * 0.92 && !(this.dodging && this.dodging.t < 0.3)) {
          if (!(this.slowT > 0.3)) this.applySlow(1.1);
          h.tick += dt;
          if (h.tick > 0.9) { h.tick = 0; this.environDamage(2 + tier, 'resin'); if (this.state.log !== 'Weeping resin clings to you. It is trying to return you early.') this.say('Weeping resin clings to you. It is trying to return you early.'); }
        } else h.tick = 0;
        continue;
      }
      const phase = (time + h.phase) % h.period, lead = 1.4, build = phase > h.period - lead ? (phase - (h.period - lead)) / lead : 0;
      h.ring.material.opacity = build * 0.75; h.ring.scale.setScalar(0.45 + build * 0.55);
      h.base.material.opacity = HAZARD_LOOK[h.kind].opacity * (0.7 + build * 0.5);
      if (phase < h.last) {
        h.burstT = 0.42;
        const dmg = Math.round(rnd(7, 11) * (1 + (tier - 1) * 0.3) * (1 + h.depth * 0.3));
        if (alive && d < h.R + 0.35) this.hurtPlayer(dmg, { name: `The ${h.name}`, obj: h.group });
        for (const e of this.enemies) if (e.hp > 0 && e.engaged && !e.boss && Math.hypot(e.obj.position.x - h.group.position.x, e.obj.position.z - h.group.position.z) < h.R + 0.35) this.hurtFoe(e, Math.round(dmg * 1.6), '#ffb37a');
      }
      h.last = phase;
      if (h.burstT > 0) { h.burstT = Math.max(0, h.burstT - dt); h.burst.visible = true; h.burst.material.opacity = (h.burstT / 0.42) * 0.55; h.burst.scale.set(1 + (1 - h.burstT / 0.42) * 0.3, 1, 1 + (1 - h.burstT / 0.42) * 0.3); }
      else if (h.burst.visible) h.burst.visible = false;
    }
    for (let i = (this.realmBursts || []).length - 1; i >= 0; i--) {
      const b = this.realmBursts[i]; b.t += dt;
      const k = Math.min(1, b.t / b.delay);
      b.ring.material.opacity = b.done ? Math.max(0, 0.9 - (b.t - b.delay) * 3) : 0.2 + k * 0.5;
      if (!b.done && b.t >= b.delay) {
        b.done = true;
        if (alive && Math.hypot(p.x - b.ring.position.x, p.z - b.ring.position.z) < b.radius) this.hurtPlayer(b.damage, { name: b.name, obj: b.ring });
      }
      if (b.t > b.delay + 0.3) { this.zoneGroup.remove(b.ring); b.ring.geometry.dispose(); b.ring.material.dispose(); this.realmBursts.splice(i, 1); }
    }
    if (this.realmRunes) { const pulse = 1.05 + Math.sin(time * 1.8) * 0.4; for (const m of this.realmRunes) m.emissiveIntensity = pulse; }
    if (this.realmSeep && !this.realmSeep.used) this.realmSeep.glow.material.emissiveIntensity = 0.9 + Math.sin(time * 2.2) * 0.35;
    this._mapT = (this._mapT || 0) + dt;
    if (this._mapT > 0.2) { this._mapT = 0; this.updateRealmMinimap(); }
  },

  // ---------------------------------------------------------------- caches
  cardboardChest() {
    const g = new THREE.Group(), card = new THREE.MeshStandardMaterial({ color: 0xb08a58, roughness: 0.95, flatShading: true }), tape = new THREE.MeshStandardMaterial({ color: 0x6e5a3c, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.0), card); body.position.y = 0.43; g.add(body);
    const lid = new THREE.Group(); lid.position.set(0, 0.86, -0.5);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.2, 1.06), card); top.position.set(0, 0.1, 0.5); lid.add(top);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 1.1), tape); strap.position.set(0, 0.1, 0.5); lid.add(strap);
    g.add(lid);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 1.03), tape); band.position.y = 0.43; g.add(band);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.08), new THREE.MeshStandardMaterial({ color: 0xe0b04a, emissive: 0xc98a2b, emissiveIntensity: 1.1, roughness: 0.4, metalness: 0.5 })); lock.position.set(0, 0.74, 0.53); g.add(lock);
    g.userData.lid = lid; g.userData.lock = lock; g.name = 'Cardboard chest';
    return g;
  },

  trashPile() {
    const g = new THREE.Group(), junk = [0x6a5a48, 0x7a6a50, 0x4f5a4a, 0x8a7350, 0x5a4a40];
    for (let i = 0; i < 7; i++) {
      const lump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.1, 0), new THREE.MeshStandardMaterial({ color: junk[i % junk.length], roughness: 1, flatShading: true }));
      lump.position.set(Math.sin(i * 2.4) * 0.5, 0.18 + (i % 2) * 0.16, Math.cos(i * 1.7) * 0.45); lump.scale.set(1.2, 0.7, 1); lump.rotation.set(i, i * 2, i * 3); g.add(lump);
    }
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0x8c8270, roughness: 0.5, metalness: 0.6 })); can.position.set(0.2, 0.52, 0.1); can.rotation.z = 1.1; g.add(can);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x4f6b4a, roughness: 0.3, transparent: true, opacity: 0.8 })); bottle.position.set(-0.3, 0.5, -0.1); bottle.rotation.x = 0.5; g.add(bottle);
    g.name = 'Trash pile';
    return g;
  },

  buildRealmCaches() {
    this.realmCaches = []; this.realmSeep = null;
    const r = this.realm; if (!r) return;
    r.caches.forEach((c, i) => {
      const obj = c.kind === 'chest' ? this.cardboardChest() : this.trashPile();
      obj.position.copy(this.worldPos(c.x, c.y)); obj.rotation.y = (i * 1.7) % 6.28;
      this.zoneGroup.add(obj);
      const cache = { ...c, id: `cache-${r.id}-${r.seed}-${i}`, obj, opened: false, label: c.hoard ? 'the Guardian’s hoard' : c.kind === 'chest' ? 'the cardboard chest' : 'the trash pile' };
      this.realmCaches.push(cache);
      this.addInteract(cache.id, cache.label, 'Search', obj, 3.4, () => this.searchCache(cache));
    });
    if (r.id === 'fords') void dressBogkeeperChests(this,r,this.realmCaches);
    // Brown seep: one refill, about halfway to the Guardian.
    const seep = new THREE.Group(), stoneMat = new THREE.MeshStandardMaterial({ color: 0x5b564c, roughness: 1, flatShading: true });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.5, 9), stoneMat); basin.position.y = 0.25; seep.add(basin);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), new THREE.MeshStandardMaterial({ color: 0x8a5a26, emissive: 0xc98a3a, emissiveIntensity: 1.1, roughness: 0.25, side: THREE.DoubleSide }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.52; seep.add(glow);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 5), stoneMat); spout.position.set(0, 0.75, -0.9); seep.add(spout);
    seep.position.copy(this.worldPos(r.seep.x, r.seep.y)); seep.name = 'Brown seep';
    this.zoneGroup.add(seep);
    this.realmSeep = { obj: seep, glow, used: false };
    this.addInteract('seep', 'the Brown seep', 'Drink from', seep, 3.4, () => this.drinkSeep());
  },

  searchCache(cache) {
    if (cache.opened) return;
    if (this.playerObj.position.distanceTo(cache.obj.position) > 7) { this.say('Move closer to search it.'); return; }
    this.dispatchEvent(new CustomEvent('corpse-loot', { detail: { enemyId: cache.id, name: cache.hoard ? 'Guardian’s hoard' : cache.kind === 'chest' ? 'Cardboard chest' : 'Trash pile', boss: false, elite: !!cache.hoard, zone: this.zone.id, resin: cache.hoard || !this.realm.blend || Math.random() < 0.6 ? this.zone.id : this.realm.blend, cache: cache.kind, depth: cache.depth, movement: this.realm.movement.id } }));
  },

  closeCache(id) {
    const cache = this.realmCaches?.find(c => c.id === id);
    if (!cache) return false;
    if (cache.opened) return true;
    cache.opened = true;
    this.interactables = this.interactables.filter(i => i.id !== id);
    if (cache.obj.userData.bogkeeper) cache.obj.userData.bogkeeper.open();
    else if (cache.obj.userData.lid) { cache.obj.userData.lid.rotation.x = -1.9; cache.obj.userData.lock.material.emissiveIntensity = 0; }
    else cache.obj.scale.set(1, 0.45, 1);
    this.say(cache.kind === 'chest' ? 'The chest is empty now. Somebody packed it carefully, once.' : 'Nothing left in the pile but the smell.');
    return true;
  },

  drinkSeep() {
    const seep = this.realmSeep; if (!seep || seep.used) return;
    seep.used = true;
    this.state.flasks = this.state.flasksMax;
    this.state.hp = Math.min(this.state.hpMax, this.state.hp + Math.round(this.state.hpMax * 0.35));
    seep.glow.material.emissiveIntensity = 0.05; seep.glow.material.color.setHex(0x2a2018);
    this.interactables = this.interactables.filter(i => i.id !== 'seep');
    this.popup('flasks refilled', '#f0d9a8', this.playerObj.position);
    this.say('The seep runs dry as you drink. The Brown gives once here, not twice.');
  },

  // --------------------------------------------------------------- minimap
  buildRealmMinimap() {
    const r = this.realm;
    if (!r || this.editorMode || typeof document === 'undefined') { this.removeRealmMinimap(); return; }
    let cv = this.realmMap;
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'realm-minimap'; cv.setAttribute('aria-label', 'Passage map');
      cv.style.cssText = 'position:absolute;right:12px;top:86px;z-index:4;border:1px solid rgba(201,161,90,.55);border-radius:6px;background:#0c0d0a;opacity:.86;image-rendering:pixelated;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.45)';
      cv.addEventListener('click', () => { this._mapSmall = !this._mapSmall; this.sizeRealmMinimap(); });
      this.appendChild(cv); this.realmMap = cv;
    }
    cv.width = r.cols; cv.height = r.rows; cv.hidden = false;
    this.sizeRealmMinimap();
    const pal = {
      fords: { ground: [58, 72, 50], path: [150, 116, 72], water: [34, 74, 78], rock: [70, 72, 64] },
      steppe: { ground: [122, 100, 74], path: [176, 140, 98], water: [150, 104, 56], rock: [84, 70, 56] },
      ember: { ground: [70, 50, 44], path: [128, 96, 80], water: [176, 70, 28], rock: [38, 30, 28] }
    }[r.id];
    const base = new Uint8ClampedArray(r.cols * r.rows * 4);
    for (let k = 0; k < r.type.length; k++) {
      const t = r.type[k], c = t === WATER ? pal.water : t === ROCK ? pal.rock : t === PATH ? pal.path : pal.ground;
      const arena = r.area[k] === AREA.arena;
      base[k * 4] = c[0] + (arena ? 26 : 0); base[k * 4 + 1] = c[1]; base[k * 4 + 2] = c[2]; base[k * 4 + 3] = 255;
    }
    this.realmMapBase = base; this.realmSeen = new Uint8Array(r.cols * r.rows);
    this.updateRealmMinimap();
  },

  sizeRealmMinimap() {
    const cv = this.realmMap, r = this.realm; if (!cv || !r) return;
    const narrow = (this.clientWidth || globalThis.innerWidth || 900) < 560;
    const width = this._mapSmall ? 34 : narrow ? 74 : 104;
    cv.style.width = width + 'px'; cv.style.height = Math.round(width * r.rows / r.cols) + 'px';
    cv.style.top = narrow ? '78px' : '86px';
  },

  removeRealmMinimap() { if (this.realmMap) this.realmMap.hidden = true; },

  updateRealmMinimap() {
    const cv = this.realmMap, r = this.realm; if (!cv || !r || cv.hidden || !this.playerObj) return;
    const g = this.gridOf(this.playerObj.position.x, this.playerObj.position.z), px = Math.round(g.x), py = Math.round(g.y), seen = this.realmSeen, R = 9;
    for (let y = Math.max(0, py - R); y <= Math.min(r.rows - 1, py + R); y++) for (let x = Math.max(0, px - R); x <= Math.min(r.cols - 1, px + R); x++) if ((x - px) ** 2 + (y - py) ** 2 <= R * R) seen[y * r.cols + x] = 1;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(r.cols, r.rows), base = this.realmMapBase;
    for (let k = 0; k < seen.length; k++) {
      const f = seen[k] ? 1 : 0.2;
      img.data[k * 4] = base[k * 4] * f; img.data[k * 4 + 1] = base[k * 4 + 1] * f; img.data[k * 4 + 2] = base[k * 4 + 2] * f; img.data[k * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const dot = (x, y, color, s = 2) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x) - (s >> 1), Math.round(y) - (s >> 1), s, s); };
    dot(r.pootal.x, r.pootal.y, '#e8c06a', 3);
    if (r.boss && !this.guardianDown) dot(r.arena.x, r.arena.y, '#e0553a', 3);
    for (const c of this.realmCaches || []) if (!c.opened && seen[c.y * r.cols + c.x]) dot(c.x, c.y, c.kind === 'chest' ? '#f2d27a' : '#a39a80', 2);
    if (this.realmSeep && !this.realmSeep.used && seen[r.seep.y * r.cols + r.seep.x]) dot(r.seep.x, r.seep.y, '#d08a3a', 2);
    for (const e of this.enemies || []) if (e.hp > 0 && e.engaged) { const eg = this.gridOf(e.obj.position.x, e.obj.position.z); dot(eg.x, eg.y, '#ff6a4a', 2); }
    dot(px, py, '#ffffff', 3);
  },

  // ----------------------------------------------------------- rune Pootal
  // Massive carved ring, glowing runes, a stepped dais, and two braziers: the Pootal of the title art and the lore bible.
  buildRunePootal() {
    // The teaser gate stands in every realm. Everything below is the fallback if its files do not load.
    if (this.pootalGateKit) return buildPootalGate(this.pootalGateKit, this.zone?.id);
    const group = new THREE.Group(), zone = this.zone?.id || 'hearth';
    const stone = new THREE.MeshStandardMaterial({ color: POOTAL_STONE[zone] || POOTAL_STONE.hearth, roughness: 0.96, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x6a6456, roughness: 1, flatShading: true });
    const CY = 3.75, RAD = 2.9, legacy=[];
    // Dais: three worn steps.
    [[4.6, 0.26, 0.13], [3.9, 0.24, 0.38], [3.2, 0.24, 0.62]].forEach(([rad, h, y], i) => {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.12, h, 10), i === 0 ? dark : stone); step.position.y = y; step.scale.z = 0.62; step.rotation.y = i * 0.2; group.add(step);legacy.push(step);
    });
    // Ring of carved blocks.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RAD, 0.62, 6, 18), stone); ring.position.y = CY; ring.castShadow = true; group.add(ring);legacy.push(ring);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.17, block = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.02, 1.36), i % 3 === 0 ? dark : stone);
      block.position.set(Math.cos(a) * RAD, CY + Math.sin(a) * RAD, 0); block.rotation.z = a + Math.PI / 2; block.scale.setScalar(0.92 + (i % 4) * 0.045); group.add(block);legacy.push(block);
    }
    // Runes on both faces.
    const runeMat = new THREE.MeshStandardMaterial({ color: 0xe8b860, emissive: 0xffb84a, emissiveIntensity: 1.2, roughness: 0.5 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      for (const face of [0.7, -0.7]) {
        const rune = new THREE.Group(); rune.position.set(Math.cos(a) * RAD, CY + Math.sin(a) * RAD, face); rune.rotation.z = a + Math.PI / 2;
        const bars = [[0.11, 0.62, 0, 0, 0], [0.42, 0.1, 0, 0.16 - (i % 3) * 0.16, (i % 2 ? 0.5 : -0.4)], [0.3, 0.1, 0, -0.2 + (i % 2) * 0.12, (i % 3 ? -0.6 : 0.7)]];
        bars.forEach(([w, h, x, y, rot]) => { const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), runeMat); bar.position.set(x, y, 0); bar.rotation.z = rot; rune.add(bar); });
        group.add(rune);
      }
    }
    const swirl = swirlTexture();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(RAD - 0.5, 44), new THREE.MeshStandardMaterial({ color: 0x59321c, map: swirl, emissive: 0xb87b39, emissiveMap: swirl, emissiveIntensity: 1.0, transparent: true, opacity: 0.94, side: THREE.DoubleSide }));
    disc.position.y = CY; group.add(disc);
    const inner = new THREE.Mesh(new THREE.RingGeometry(RAD - 0.72, RAD - 0.5, 40), new THREE.MeshStandardMaterial({ color: 0xcaa66b, emissive: 0xb47b3f, emissiveIntensity: 0.7, side: THREE.DoubleSide }));
    inner.position.set(0, CY, 0.02); group.add(inner);
    const light = new THREE.PointLight(0xd4a366, 2.8, 18); light.position.set(0, CY, 0.6); group.add(light);
    // Buttress stones and braziers.
    [-1, 1].forEach(side => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.86, 2.6, 5), stone); foot.position.set(side * (RAD + 0.75), 1.3, 0); foot.rotation.y = 0.4 * side; foot.castShadow = true; group.add(foot);legacy.push(foot);
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.1, 6), dark); pedestal.position.set(side * 3.9, 0.55, 2.3); group.add(pedestal);legacy.push(pedestal);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.34, 0.36, 8), stone); bowl.position.set(side * 3.9, 1.26, 2.3); group.add(bowl);legacy.push(bowl);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 7), new THREE.MeshStandardMaterial({ color: 0xffc070, emissive: 0xff9a3a, emissiveIntensity: 2.2, transparent: true, opacity: 0.92 })); flame.position.set(side * 3.9, 1.8, 2.3); group.add(flame);
      (group.userData.flames ||= []).push(flame);
    });
    // Sized so the ring still frames, not fills, a portrait phone screen.
    const body = new THREE.Group(); body.scale.setScalar(0.86); [...group.children].forEach(child => body.add(child)); group.add(body);
    group.userData.isPootal = true; group.userData.disc = disc; group.userData.inner = inner; group.userData.runes = runeMat;
    void dressFieldPootal(this,group,body,legacy);
    return group;
  },

  // ------------------------------------------------------- A'jol dressing
  // Placed from the supplied visual guidance (Swamp Meadow Crossroads Tile, Marsh Entrance, Stitched Preview):
  // streams with falls and lily pads, mossy boulders on their banks, plank bridges, ruin pillars at the road ends,
  // lantern stones around the Brownwell, and weeping willows with amber sap at the rim.
  // Everything is a named, separate object so the Realm Workshop can move, tint, or hide it.
  buildAjolDressing() {
    const rng = (() => { let a = 0x41a70c; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const streams = [
      [[4.6, 0.4], [5.4, 3], [6.2, 5.6], [7.9, 8.2], [8.6, 10.2], [10.2, 12.4]],
      [[6.6, 21.2], [8.6, 23], [10.4, 25.2], [11.8, 27.4], [12.6, 30], [12.8, 33.2]]
    ];
    const ponds = [[31.2, 5.6], [30.6, 23.4], [22.4, 29.6], [3.2, 29.4]];
    const along = (line, step) => { const out = []; for (let i = 0; i < line.length - 1; i++) { const [ax, ay] = line[i], [bx, by] = line[i + 1], len = Math.hypot(bx - ax, by - ay); for (let d = 0; d < len; d += step) out.push({ x: ax + (bx - ax) * d / len, y: ay + (by - ay) * d / len, nx: -(by - ay) / len, ny: (bx - ax) / len }); } return out; };
    // Trees already placed by the approved layout: keep clear of them.
    const taken = (this.levelProject?.realms?.hearth?.objects || []).filter(o => /^tree:|^landmark:/.test(o.id)).map(o => this.gridOf(o.position[0], o.position[2]));
    const clear = (x, y, d) => !taken.some(t => Math.hypot(t.x - x, t.y - y) < d);
    const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, ...o });

    const boulders = [], reeds = [], lilies = [];
    streams.forEach(line => along(line, 0.9).forEach((p, i) => {
      for (const side of [-1, 1]) if (rng() < 0.62) boulders.push({ x: p.x + p.nx * side * (1.15 + rng() * 0.4), y: p.y + p.ny * side * (1.15 + rng() * 0.4), s: 0.34 + rng() * 0.42, r: rng() * 6.28 });
      if (rng() < 0.5) reeds.push({ x: p.x + p.nx * (rng() < 0.5 ? -1 : 1) * 1.5, y: p.y + p.ny * 1.5, s: 0.7 + rng() * 0.5, r: rng() * 6.28 });
      if (i % 2 === 0) lilies.push({ x: p.x + (rng() - 0.5) * 0.9, y: p.y + (rng() - 0.5) * 0.9, s: 0.8 + rng() * 0.6, r: rng() * 6.28 });
    }));
    ponds.forEach(([x, y]) => { for (let i = 0; i < 5; i++) { const a = rng() * 6.28, d = rng() * 1.6; lilies.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, s: 0.8 + rng() * 0.7, r: rng() * 6.28 }); if (i < 3) reeds.push({ x: x + Math.cos(a) * 2.1, y: y + Math.sin(a) * 2.1, s: 0.8 + rng() * 0.5, r: rng() * 6.28 }); } });
    this.scatterKit('ajol-bank-stones', new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x5f5f55, roughness: 0.98, flatShading: true }), boulders, { lift: -0.05, squash: true, tilt: 0.5 });
    const blade = (w, h) => new THREE.PlaneGeometry(w, h);
    this.scatterKit('ajol-reeds', kit([0, 1, 2, 3, 4, 5, 6].map(i => [blade(0.12, 1.4 + (i % 4) * 0.25), 0x7f8450, [Math.sin(i * 2.4) * 0.27, 0.74 + (i % 4) * 0.1, Math.cos(i * 1.9) * 0.27], [0, i * 0.9, Math.sin(i * 2) * 0.09]])), std({ side: THREE.DoubleSide }), reeds, { lift: 0.02 });
    this.scatterKit('ajol-lilies', kit([0, 1, 2, 3, 4].map(i => [new THREE.CircleGeometry(0.18 + (i % 3) * 0.06, 10), i % 2 ? 0x6b7e3c : 0x7d8f45, [Math.sin(i * 2.3) * 0.45, i * 0.004, Math.cos(i * 1.3) * 0.45], [-Math.PI / 2, 0, 0]])), std({ side: THREE.DoubleSide }), lilies, { lift: 0.05 });

    // Falls where the tile paints them, with a little mist.
    this.ajolFalls = [];
    [[5.0, 1.6, 0.25], [11.2, 26.0, 0.6]].forEach(([x, y, rot], i) => {
      const fall = new THREE.Group();
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.0), new THREE.MeshStandardMaterial({ color: 0x55564d, roughness: 1, flatShading: true })); ledge.position.set(0, 0.45, -0.4); fall.add(ledge);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3, 1, 6), new THREE.MeshBasicMaterial({ color: 0xd9f0ec, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); sheet.position.set(0, 0.5, 0.14); sheet.rotation.x = -0.25; fall.add(sheet);
      const foam = new THREE.Mesh(new THREE.CircleGeometry(1.1, 18), new THREE.MeshBasicMaterial({ color: 0xe6f4f0, transparent: true, opacity: 0.35, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.06, 0.9); fall.add(foam);
      fall.position.copy(this.worldPos(x, y)); fall.rotation.y = rot; fall.name = `A’jol waterfall ${i + 1}`;
      this.zoneGroup.add(fall); this.ajolFalls.push({ sheet, foam, phase: i * 1.7 });
    });

    // Plank bridges over each stream.
    [[7.2, 7.1, -0.62], [9.6, 24.2, -0.86]].forEach(([x, y, rot], i) => {
      const bridge = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5c4630, roughness: 0.95, flatShading: true }), dark = new THREE.MeshStandardMaterial({ color: 0x3f3122, roughness: 1 });
      for (let p = 0; p < 9; p++) { const plank = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 2.1), p % 3 ? wood : dark); plank.position.set((p - 4) * 0.5, 0.32 + Math.sin(p / 8 * Math.PI) * 0.12, (p % 2) * 0.05); plank.rotation.y = (p % 3 - 1) * 0.04; bridge.add(plank); }
      for (const [px, pz] of [[-2.2, -1], [-2.2, 1], [2.2, -1], [2.2, 1]]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.3, 6), dark); post.position.set(px, 0.65, pz); bridge.add(post); }
      for (const pz of [-1, 1]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.5, 5), dark); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.15, pz); bridge.add(rail); }
      bridge.position.copy(this.worldPos(x, y, 0.02)); bridge.rotation.y = rot; bridge.name = `A’jol plank bridge ${i + 1}`;
      this.zoneGroup.add(bridge);
    });

    // Ruin pillars frame the three open road ends; the Pootal closes the fourth.
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x625f56, roughness: 1, flatShading: true }), mossMat = new THREE.MeshStandardMaterial({ color: 0x56633a, roughness: 1, flatShading: true });
    const pillar = (x, y, h, name, broken) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 1.1), stoneMat); base.position.y = 0.2; g.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, h, 7), stoneMat); shaft.position.y = 0.4 + h / 2; g.add(shaft);
      if (!broken) { const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), stoneMat); cap.position.y = 0.55 + h; g.add(cap); }
      const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mossMat); moss.scale.set(1.1, 0.4, 1.1); moss.position.y = (broken ? 0.42 : 0.72) + h; g.add(moss);
      g.position.copy(this.worldPos(x, y)); g.rotation.y = rng() * 0.6; g.rotation.z = broken ? (rng() - 0.5) * 0.12 : 0; g.name = name;
      this.zoneGroup.add(g); return g;
    };
    [['west', 1.4, 14.2, 1.4, 19.0], ['east', 32.4, 14.2, 32.4, 19.0], ['south', 14.6, 32.4, 19.6, 32.4]].forEach(([dir, ax, ay, bx, by]) => {
      pillar(ax, ay, 3.4, `A’jol ${dir} road pillar`, false); pillar(bx, by, 2.1, `A’jol ${dir} road pillar (broken)`, true);
    });

    // Lantern stones at the four corners of the Brownwell plaza.
    this.ajolLanterns = [];
    const lanternStone = new THREE.MeshStandardMaterial({ color: 0x8c8676, roughness: 1, flatShading: true });
    [[14.2, 13.6], [19.9, 13.6], [14.2, 19.4], [19.9, 19.4]].forEach(([x, y], i) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6), lanternStone); post.position.y = 0.75; g.add(post);
      const mat = new THREE.MeshStandardMaterial({ color: 0xe8b860, emissive: 0xffa84a, emissiveIntensity: 1.5, roughness: 0.4 });
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.22, 0.2, 6), lanternStone); cup.position.y = 1.58; g.add(cup);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), mat); lamp.position.y = 1.92; g.add(lamp);
      g.position.copy(this.worldPos(x, y)); g.name = `Brownwell lantern stone ${i + 1}`;
      this.zoneGroup.add(g); this.ajolLanterns.push({ mat, phase: i * 1.3 });
    });

    // Weeping willows with amber sap, wherever the rim is still open.
    const spots = [[1.6, 4.2, 1.1], [9.6, 1.4, 0.95], [1.4, 20.2, 1.05], [15.2, 31.2, 0.9], [31.8, 8.6, 1.1], [32.2, 26.4, 1.0], [24.6, 32.2, 0.95], [1.8, 30.6, 1.05]].filter(([x, y]) => clear(x, y, 2.4));
    const amber = new THREE.MeshStandardMaterial({ color: 0xd8a45b, emissive: 0xc77b1f, emissiveIntensity: 1.2, roughness: 0.35 });
    spots.forEach(([x, y, s], i) => {
      const tree = this.cloneModelAsset('willow', 6.8 * s, { axis: 'y' }); if (!tree) return;
      tree.position.add(this.worldPos(x, y, 0.01)); tree.rotation.y = rng() * 6.28; tree.name = `A’jol weeping willow ${i + 1}`;
      for (let d = 0; d < 5; d++) { const drop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), amber); const a = rng() * 6.28, rad = (1.3 + rng() * 1.2) * s; drop.scale.y = 1.6; drop.position.copy(this.worldPos(x, y)).add(new THREE.Vector3(Math.cos(a) * rad, (1.6 + rng() * 1.6) * s, Math.sin(a) * rad)); drop.name = 'Amber sap'; drop.userData.sapOf = tree; (tree.userData.editorCompanions ||= []).push(drop); this.zoneGroup.add(drop); }
      this.zoneGroup.add(tree);
    });
  },

  updateAjolDressing(time) {
    if (this.ajolFalls) for (const f of this.ajolFalls) { f.sheet.material.opacity = 0.45 + Math.sin(time * 6 + f.phase) * 0.12; f.foam.scale.setScalar(1 + Math.sin(time * 2.4 + f.phase) * 0.08); f.foam.material.opacity = 0.28 + Math.sin(time * 3.1 + f.phase) * 0.08; }
    if (this.ajolLanterns) for (const l of this.ajolLanterns) l.mat.emissiveIntensity = 1.35 + Math.sin(time * 2.6 + l.phase) * 0.3;
  }
};

export { REALM_THEMES };
