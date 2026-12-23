// Scenic-only paired stonecutter side stands. Keep the native record board,
// existing tray, collider, interaction anchor and puzzle untouched.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GAUGE_FIXTURES,gaugeGround} from './burden-gauge.js';
const enabled=()=>fieldFlags().get('fieldGaugeRecordBench')==='1';
const attached=o=>{while(o.parent)o=o.parent;return o.isScene;};
const pos=[10,1.5,-15.65], pad=.002;
function release(source){
 const geos=new Set(),mats=new Set(),textures=new Set();
 source?.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material??[])){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
 source?.removeFromParent();for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();
}
export function mountGaugeRecordWorkbench(group,fixtures,story){
 if(!enabled())return null;
 const report={mode:'waiting',triangles:0,draws:0,disposed:false};group.userData.gaugeRecordWorkbench=report;
 let mounted,disposed=false;
 const ready=(async()=>{
   let candidate;
   try {
     const f=await fixtures?.ready;if(!f?.screens)return report.mode='stock board fallback';
     const s=await story?.ready;if(!s?.tray)return report.mode='stock tray fallback';
     if(disposed||!attached(group))return report.mode='detached';
     const board=group.getObjectByName('Modeled worker record board'), tray=story.status?.tray;
     if(!board||!tray)return report.mode='missing fixture';
     candidate=(await new GLTFLoader().loadAsync(new URL('./models/scenery/gauge-record-workbench.glb',import.meta.url).href)).scene;
     if(disposed||!attached(group))return report.mode='detached';
     group.updateMatrixWorld(true);candidate.position.set(...pos);candidate.updateMatrixWorld(true);
     const boardBounds=new T.Box3().setFromObject(board),trayBounds=new T.Box3().setFromObject(tray),bb=new T.Box3().setFromObject(candidate),rect=GAUGE_FIXTURES[3];
     // Verify actual fitted geometry by side, rather than one AABB over open center.
     const sides=[new T.Box3(),new T.Box3()],v=new T.Vector3();let tris=0,meshes=0;
     candidate.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry,p=g.attributes.position;if(!g.attributes.uv||!g.attributes.normal||!p)throw Error('Missing workbench attributes');
       tris+=(g.index?.count??p.count)/3;
       const sideFlags=new Uint8Array(p.count);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(![v.x,v.y,v.z].every(Number.isFinite)||Math.abs(v.x-pos[0])<.40)throw Error('Occupied center or malformed geometry');const side=v.x<pos[0]?0:1;sideFlags[i]=side;sides[side].expandByPoint(v);}
       const count=g.index?.count??p.count;for(let i=0;i<count;i+=3){const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,c=g.index?g.index.getX(i+2):i+2;if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(c)||Math.min(a,b,c)<0||Math.max(a,b,c)>=p.count||sideFlags[a]!==sideFlags[b]||sideFlags[b]!==sideFlags[c])throw Error('Unsafe triangle across existing central tray');}
       o.castShadow=false;o.receiveShadow=true;o.raycast=()=>{};
     });
     if(meshes!==1||tris!==2456||bb.min.x<rect[0]+pad||bb.max.x>rect[1]-pad||bb.min.z<rect[2]+pad||bb.max.z>rect[3]-pad||Math.abs(bb.min.y-gaugeGround(pos[0],pos[2]))>.001||bb.max.y>1.87)throw Error('Unsafe record stand fit');
     // Require original actual board and tray geometry to remain wholly clear.
     if(bb.min.z<boardBounds.max.z+pad||sides.some(b=>b.intersectsBox(trayBounds)))throw Error('Original board or tray overlap');
     candidate.name='Gauge record bench | paired low stands';candidate.userData.artOnly=true;candidate.userData.storyScenic=true;group.add(candidate);mounted=candidate;candidate=null;
     Object.assign(report,{mode:'ready',triangles:tris,draws:meshes,bounds:[bb.min.toArray(),bb.max.toArray()],sideBounds:sides.map(x=>[x.min.toArray(),x.max.toArray()]),boardGap:bb.min.z-boardBounds.max.z,trayGap:Math.min(trayBounds.min.x-sides[0].max.x,sides[1].min.x-trayBounds.max.x)});
     return report.mode;
   }catch(e){console.warn('Keeping record board without optional workbench',e);return report.mode='asset or fit fallback';}
   finally{if(candidate)release(candidate);}
 })();
 return {ready,report,dispose(){if(disposed)return;disposed=true;report.disposed=true;release(mounted);mounted=null;}};
}
