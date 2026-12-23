// Optional floor-hugging occlusion under specific authored props. No lights,
// global shadows, textures, extra collision, or modification of GLB bounds.
// One tiny alpha-feathered geometry per prop, following its own native parent.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const enabled=()=>fieldFlags().get('fieldContactArt')==='1';
// Authored contact areas measured against Blender component footprints, in
// prop-local metres. [cx,cz,rx,rz,angle,roundness,alpha].
// Multi-island repair wrap uses separate offcut, rolled bundle, and cord marks.
const patches={
 'sluice-repair-wrap':[
   [-.21,-.08,.347,.135,.16,3.2,.36],
   [-.135,.127,.247,.105,-.13,3,.31],
   [.27,.09,.165,.169,0,2,.22],
   [.415,.172,.079,.072,0,2,.15],
 ],
 'sluice-keeper-crate':[[0,.002,.369,.277,0,5,.38]],
 'gauge-relief-toolroll':[[0,0,.245,.164,.015,4.5,.34]],
 'gauge-stonecutters-tray':[[0,0,.379,.236,0,5,.37]],
};
const elev=.0018;
function geometry(shapes){
 const positions=[],colors=[],indices=[];
 const N=24,scales=[.36,.73,.88,1],alphas=[1,.90,.38,0];
 for(const [x,z,rx,rz,a,n,alpha] of shapes){
   const center=positions.length/3;
   const c=Math.cos(a),s=Math.sin(a);
   positions.push(x,elev,z);colors.push(1,1,1,alpha);
   for(let k=0;k<scales.length;k++){
     for(let i=0;i<N;i++){
       const theta=2*Math.PI*i/N;
       const u=Math.cos(theta),v=Math.sin(theta);
       // Superellipse rounded rectangles, never a hard square.
       // Slight deterministic 1% outer-edge unevenness echoes the paper.
       const r=scales[k]*(1+.009*Math.sin(i*2.4+k));
       const xx=rx*Math.sign(u)*Math.pow(Math.abs(u),2/n)*r;
       const zz=rz*Math.sign(v)*Math.pow(Math.abs(v),2/n)*r;
       positions.push(x+c*xx+s*zz,elev,z-s*xx+c*zz);
       colors.push(1,1,1,alpha*alphas[k]);
     }
   }
   for(let i=0;i<N;i++){
     const j=(i+1)%N;
     indices.push(center,center+1+j,center+1+i);
     for(let k=0;k<scales.length-1;k++){
       const b=center+1+k*N,d=b+N;
       indices.push(b+i,d+j,d+i,b+i,b+j,d+j);
     }
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(indices);g.computeBoundingSphere();
 return g;
}
export function mountFieldContactArt(prop){
 if(!enabled()||!prop?.parent || !prop.userData?.storyScenic)return null;
 const asset=prop.userData.asset,shapes=patches[asset];
 if(!shapes)return null;
 const existing=prop.parent.children.find(o=>o.userData.contactOwner===prop.uuid);
 if(existing)return existing;
 const m=new T.MeshBasicMaterial({color:asset.startsWith('gauge')?0x4b3320:0x20271c,vertexColors:true,transparent:true,
 depthWrite:false,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const shadow=new T.Mesh(geometry(shapes),m);
 shadow.name='Contact paper shadow | '+asset;
 shadow.userData={contactArt:true,contactOwner:prop.uuid};
 shadow.position.copy(prop.position);shadow.quaternion.copy(prop.quaternion);shadow.scale.copy(prop.scale);
 shadow.renderOrder=3;shadow.raycast=()=>{};prop.parent.add(shadow);
 // Native zone teardown already disposes descendant geometry/materials.
 // Explicit disposal used if the prop itself is individually removed.
 const drop=()=>{shadow.removeFromParent();shadow.geometry.dispose();shadow.material.dispose();prop.removeEventListener('removed',drop);};
 prop.addEventListener('removed',drop); shadow.userData.dispose=drop;
 return shadow;
}
