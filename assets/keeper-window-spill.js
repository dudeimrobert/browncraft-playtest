// Art-only, two small matte pools matching the actual facade glazing.
// No extra scene lights or new texture/surface interaction.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const enabled=()=>fieldFlags().get('fieldKeeperWindowSpill')==='1';
export function mountKeeperWindowSpill(hut){
 if(!enabled()||!hut?.parent||!hut.children.some(c=>c.name==='Enclosed keeper house facade'))return null;
 const prior=hut.getObjectByName('Keeper | feathered wax-window spill');
 if(prior)return prior;
 const positions=[],colors=[],indices=[],N=24;
 // Windows in the editable facade are at x +/-2.07, z=.04, y=1.61.
 // Light projects forward (+Z) onto dry soil, never into the house.
 // Slight asymmetry around the two windows avoids an artificial twin halo.
 for(const [x,width,length,alpha] of [[-2.07,.91,1.11,.145],[2.07,.95,1.22,.135]]){
   const base=positions.length/3;positions.push(x,.015,1.23);colors.push(1,1,1,alpha);
   const rings=[.34,.67,.91,1],strength=[.92,.46,.08,0];
   for(let k=0;k<rings.length;k++)for(let i=0;i<N;i++){
    const a=2*Math.PI*i/N,u=Math.cos(a),v=Math.sin(a),r=rings[k]*(1+.02*Math.sin(i*2.3+k));
    // Flatten near edge and widen forward: soft projected spill, not a light-disc decal.
    const z=Math.max(.23,1.23+length*v*r);
    const xx=x+width*u*r*(1+.15*v);
    positions.push(xx,.015,z);colors.push(1,1,1,alpha*strength[k]);
   }
   for(let i=0;i<N;i++){
    let j=(i+1)%N;indices.push(base,base+1+j,base+1+i);
    for(let k=0;k<rings.length-1;k++){let b=base+1+k*N,d=b+N;indices.push(b+i,d+j,d+i,b+i,b+j,d+j);}
   }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(indices);geo.computeBoundingSphere();
 const mat=new T.MeshBasicMaterial({color:0xd9974f,vertexColors:true,transparent:true,depthWrite:false,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new T.Mesh(geo,mat);mesh.name='Keeper | feathered wax-window spill';mesh.userData.windowSpill=true;mesh.renderOrder=2;mesh.raycast=()=>{};hut.add(mesh);
 return mesh;
}
