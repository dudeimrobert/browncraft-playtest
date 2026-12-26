// Browncraft Guardian actor. Loads a corrupted and a true model, plays their clips, keeps the
// screen faces clean, turns one form into the other when relieved, and drives steam and smoke.
// Written for three.js 0.184.0. See the integration notes for how to call it from world3d.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const GUARDIANS = Object.freeze({
  willowmourn: Object.freeze({ realm: 'fords', height: 3.72, walk: 1.3, castRelease: 2.3 }),
  vuldross: Object.freeze({ realm: 'steppe', height: 3.57, walk: 1.1, castRelease: 1.7 }),
  cindergut: Object.freeze({ realm: 'ember', height: 3.06, walk: .8, castRelease: 1.8 })
});
export const HEAL_AT = 1.7;            // seconds into relieved when the true form takes over
const LOOPS = new Set(['idle', 'walk', 'relieved_idle']);

// ---------------------------------------------------------------- loading
const sources = new Map();             // `${id}-${form}` -> promise of { scene, animations }
const actorCounts = new Map();
export function loadGuardian(id, form, { base = new URL('./models/guardians/', import.meta.url).href, loader = new GLTFLoader(), onProgress } = {}) {
  const key = `${id}-${form}`;
  if (!sources.has(key)) {
    const promise=loader.loadAsync(`${base}${key}.glb`, onProgress).catch(e => { if(sources.get(key)===promise)sources.delete(key); throw e; });
    sources.set(key,promise);
  }
  return sources.get(key);
}
// Detach both promises before awaiting pending loads; a new visit gets independent sources.
export async function releaseGuardian(id) {
  if(actorCounts.get(id)>0)return;
  const pending=['corrupted','true'].map(form=>{const key=`${id}-${form}`,p=sources.get(key);sources.delete(key);return p;});
  const disposed=new Set();
  const free=v=>{if(v&&!disposed.has(v)){disposed.add(v);v.dispose();}};
  for(const p of pending){
    if(!p)continue;
    const g=await p.catch(()=>null);
    g?.scene.traverse(o=>{
      if(!o.isMesh)return;
      free(o.geometry);if(o.skeleton)free(o.skeleton);
      for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture)free(v);free(m);}
    });
  }
}

// ---------------------------------------------------------------- steam and smoke
// Crumpled paper puffs in one draw call. They live in world space, so they trail behind a moving
// Guardian and keep drifting after the corrupted model is gone.
const VENTS = {
  steam_R: { kind: 'steam', side: -1 }, steam_L: { kind: 'steam', side: 1 }, smoke: { kind: 'smoke', side: 0 }
};
const KINDS = {
  steam: { rate: 9, life: [1.0, 1.7], size: [.06, .30], jet: 2.0, out: .75, rise: .60, drag: 2.4, drift: .12, young: [.82, .70, .54], old: [.70, .655, .59], heat: .12 },
  smoke: { rate: 7, life: [2.0, 3.1], size: [.09, .42], jet: .85, out: .10, rise: .46, drag: 1.5, drift: .30, young: [.85, .30, .09], old: [.235, .20, .215], heat: .16 }
};
const MAX_PUFFS = 96;
let puffGeometry;
function makePuffGeometry() {
  // A ball of overlapping lobes with flat facets, like balled-up paper
  let g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position, v = new THREE.Vector3(), lobes = [];
  for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + .5) / 11, a = i * 2.39996, r = Math.sqrt(1 - y * y); lobes.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let d = 0; for (const [q, l] of lobes.entries()) d = Math.max(d, (.86 + .14 * Math.sin(q * 5.1)) * Math.max(0, v.dot(l)) ** 7);
    const n = Math.sin(v.x * 13.1 + v.y * 7.7) * Math.sin(v.y * 11.3 + v.z * 9.1) * .035; v.multiplyScalar(.60 + .46 * d + n); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function puffMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 puff;varying vec2 vPuff;varying vec3 vPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPuff=puff;vPos=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vPuff;varying vec3 vPos;
float ph(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float pn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float n=pn(vPos*3.1+vPuff.y*17.)*.72+pn(vPos*8.+vPuff.y*5.)*.28;
if(n<vPuff.x)discard;                                           // tears open and wears away as it ages
float edge=(1.-smoothstep(vPuff.x,vPuff.x+.07,n))*step(.001,vPuff.x);
float crease=smoothstep(.60,.96,length(vPos));                  // folds between the lobes stay darker
float crayon=pn(vec3(vPos.x*5.+vPos.y*26.,vPos.y*5.-vPos.x*26.,vPos.z*9.));
diffuseColor.rgb*=mix(.56,1.07,crease)*mix(.74,1.12,smoothstep(.25,.75,crayon))*mix(1.,.6,edge);`);
  };
  m.customProgramCacheKey = () => 'browncraft-paper-puff-1';
  return m;
}
export class PaperPuffs {
  constructor({ seed = 7, density = 1 } = {}) {
    puffGeometry ??= makePuffGeometry();
    const g = new THREE.InstancedBufferGeometry(); g.index = puffGeometry.index; Object.assign(g.attributes, puffGeometry.attributes);
    this.attr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('puff', this.attr);
    this.mesh = new THREE.InstancedMesh(g, puffMaterial(), MAX_PUFFS); this.mesh.name = 'guardian-paper-puffs';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = false; this.mesh.raycast = () => {};
    this.live = []; this.vents = []; this.density = density; this.s = seed >>> 0; this.time = 0;
  }
  rnd() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // Point the vents at a model, or pass null to stop venting. Puffs already in the air carry on.
  attach(model) {
    this.vents = []; this.model = model;
    model?.traverse(o => { const v = o.isBone && VENTS[o.name]; if (v) this.vents.push({ bone: o, side: v.side, k: KINDS[v.kind], due: this.rnd() }); });
  }
  spawn(v, power, scale) {
    if (this.live.length >= MAX_PUFFS) return; const k = v.k, r = () => this.rnd(), o = _o.setFromMatrixPosition(v.bone.matrixWorld);
    _side.set(1, 0, 0).applyQuaternion(this.model.getWorldQuaternion(_q)).multiplyScalar(v.side * k.out);
    const push = .75 + .35 * power;
    this.live.push({
      k, scale, age: 0, life: k.life[0] + (k.life[1] - k.life[0]) * r(), big: (.6 + .7 * r()) * (.9 + .14 * power), seed: r(), tone: .93 + .12 * r(), phase: r() * 6.283,
      p: o.clone().add(_v.set(r() - .5, 0, r() - .5).multiplyScalar(.07 * scale)),
      v: new THREE.Vector3((r() - .5) * .8, k.jet * push * (.75 + .5 * r()), (r() - .5) * .8).add(_side).multiplyScalar(scale),
      q: new THREE.Quaternion().setFromEuler(_e.set(r() * 6.283, r() * 6.283, r() * 6.283)), axis: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), spin: (r() - .5) * 2.4
    });
  }
  update(dt) {
    this.time += dt;
    if (this.vents.length) {
      this.model.updateWorldMatrix(true, true); const scale = this.model.getWorldScale(_v).x;
      for (const v of this.vents) { const power = v.bone.scale.x; if (power < .08) continue; v.due += dt * v.k.rate * power * this.density; while (v.due >= 1) { v.due--; this.spawn(v, power, scale); } }
    }
    let n = 0; const mesh = this.mesh, C = mesh.instanceColor.array;
    this.live = this.live.filter(a => (a.age += dt) < a.life);
    if (this.live.length) _inv.copy(mesh.updateWorldMatrix(true, false) ?? mesh.matrixWorld).invert();
    for (const a of this.live) {
      const k = a.k, t = a.age / a.life, slow = Math.exp(-k.drag * dt);
      a.v.x = a.v.x * slow + (k.drift * a.scale + Math.sin(this.time * 1.7 + a.phase) * .34 * a.scale) * (1 - slow);
      a.v.y = a.v.y * slow + k.rise * a.scale * (1 - slow); a.v.z = a.v.z * slow + Math.cos(this.time * 1.3 + a.phase) * .34 * a.scale * (1 - slow);
      a.p.addScaledVector(a.v, dt); a.q.premultiply(_q.setFromAxisAngle(a.axis, a.spin * dt * (1 - .6 * t)));
      const grow = 1 - (1 - t) ** 2.4, size = (k.size[0] + (k.size[1] - k.size[0]) * grow) * a.big * a.scale * Math.min(1, a.age / .07);
      _m.compose(a.p, a.q, _v.setScalar(size)).premultiply(_inv).toArray(mesh.instanceMatrix.array, n * 16);
      const h = Math.min(1, t / k.heat); for (let c = 0; c < 3; c++) C[n * 3 + c] = (k.young[c] + (k.old[c] - k.young[c]) * h) * a.tone;
      this.attr.array[n * 2] = t < .36 ? 0 : (t - .36) / .64 * .86; this.attr.array[n * 2 + 1] = a.seed; n++;
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = this.attr.needsUpdate = true;
  }
  clear() { this.live = []; this.mesh.count = 0; }
  dispose() { this.clear(); this.vents = []; this.mesh.removeFromParent(); this.mesh.geometry.deleteAttribute('position'); this.mesh.geometry.deleteAttribute('normal'); this.mesh.geometry.deleteAttribute('uv'); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
const _o = new THREE.Vector3(), _side = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();

// ---------------------------------------------------------------- the actor
const reach = b => Math.max(b.scale.x, b.scale.y, b.scale.z);
export class GuardianActor {
  // Add actor.object where the Guardian stands and actor.puffs.mesh to the same parent as it.
  constructor(id, { density = 1, onHeal, options } = {}) {
    if (!GUARDIANS[id]) throw new Error(`Unknown Guardian ${id}`);
    actorCounts.set(id,(actorCounts.get(id)||0)+1);
    this.id = id; this.info = GUARDIANS[id]; this.onHeal = onHeal; this.options = options; this.forms = {}; this.form = null; this.clip = null; this.dead = false;
    this.object = new THREE.Group(); this.object.name = `guardian-${id}`; this.puffs = new PaperPuffs({ density });
  }
  async prepare(form) {
    if (this.forms[form]) return this.forms[form];
    const src = await loadGuardian(this.id, form, this.options); if (this.dead || this.forms[form]) return this.forms[form];
    const root = cloneSkinned(src.scene), faces = [], skeletons = new Set();
    root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.skeleton) skeletons.add(o.skeleton); } if (o.isBone && o.name.startsWith('face_')) faces.push(o); });
    const mixer = new THREE.AnimationMixer(root), actions = {}; for (const c of src.animations) actions[c.name] = mixer.clipAction(c);
    mixer.addEventListener('finished', e => { if (this.current?.mixer === mixer && e.action === this.action) this.finished(); });
    return this.forms[form] = { form, root, mixer, actions, faces, skeletons };
  }
  // Shows a form that has been prepared
  show(form) {
    const f = this.forms[form]; if (!f) return false; if (this.current === f) return true;
    if (this.current) { this.current.mixer.stopAllAction(); this.object.remove(this.current.root); }
    this.current = f; this.form = form; this.action = null; this.object.add(f.root); this.puffs.attach(f.root); return true;
  }
  // speed scales playback. at jumps into the clip. Loops ignore repeat calls, so this is safe to call every frame.
  play(name, { fade = .2, speed = 1, at = 0, restart = !LOOPS.has(name) } = {}) {
    const a = this.current?.actions[name]; if (!a) return false;
    if (this.clip === name && this.action === a && !restart) { a.timeScale = speed; return true; }
    const old = this.action; a.reset(); a.time = at; a.timeScale = speed; a.setLoop(LOOPS.has(name) ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.play();
    if (old && old !== a && fade > 0) { a.fadeIn(fade); old.fadeOut(fade); } else if (old && old !== a) old.stop();
    this.action = a; this.clip = name; return true;
  }
  finished() { if (this.clip === 'relieved') { if (this.form === 'true') this.play('relieved_idle', { fade: .35 }); } else this.play('idle', { fade: .3 }); }
  get relieved() { return this.form === 'true' && (this.clip === 'relieved' || this.clip === 'relieved_idle'); }
  // Both rigs share bones and timing, so the true form carries on from the same moment.
  heal() {
    const at = this.action?.time ?? HEAL_AT; if (!this.show('true')) return false;
    this.play('relieved', { fade: 0, at }); this.onHeal?.(this); return true;
  }
  update(dt) {
    const f = this.current; if (f) {
      f.mixer.update(dt);
      if (this.form === 'corrupted' && this.clip === 'relieved' && this.action.time >= HEAL_AT) this.heal();    // waits on its last pose if the true form is still loading
      this.settleFaces();
    }
    this.puffs.update(dt);
  }
  // One expression at a time, even while two clips blend. A squash on the winner is kept.
  settleFaces() { const f = this.current.faces; if (!f.length) return; const top = f.reduce((a, b) => reach(b) > reach(a) ? b : a); for (const b of f) b === top ? b.scale.divideScalar(reach(b)) : b.scale.setScalar(.001); }
  dispose() {
    if(this.dead)return;
    const count=(actorCounts.get(this.id)||1)-1;if(count)actorCounts.set(this.id,count);else actorCounts.delete(this.id);
    this.dead = true; for (const f of Object.values(this.forms)) { f.mixer.stopAllAction(); f.mixer.uncacheRoot(f.root); for (const s of f.skeletons) s.dispose(); }
    this.forms = {}; this.current = null; this.puffs.dispose(); this.object.removeFromParent();
  }
}
