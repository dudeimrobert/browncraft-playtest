import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const flag=()=>fieldFlags().get('fieldPaperMaterials')==='1';
export function dressFieldMaterials(scene,assignments,project=false){
 if(!flag())return;
 const loader=new T.TextureLoader(),created=[];
 const map=(name,suffix,color)=>loader.loadAsync(new URL('./models/scenery/field-textures/'+name+'-'+suffix+'.png',import.meta.url).href).then(t=>{
   t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;created.push(t);return t;
 });
 const pending=new Map();
 for(const [name] of assignments)if(!pending.has(name))pending.set(name,Promise.all([map(name,'albedo',true),map(name,'roughness',false),map(name,'height',false)]));
 Promise.all([...pending.values()]).then(async()=>{
  // Scene group must still be attached to a zone when the material finishes.
  let root=scene;while(root.parent)root=root.parent;if(!root.isScene){created.forEach(t=>t.dispose());return;}
  for(const [name,mats,tint] of assignments){
    const [base,rough,bump]=await pending.get(name);
    for(const m of mats){
      m.map?.dispose();m.map=base;m.roughnessMap=rough;m.bumpMap=bump;
      m.userData.fieldPaper=true;m.bumpScale=name.includes('boardwalk')?.025:.016;m.roughness=1;m.color.setHex(tint??0xffffff);m.needsUpdate=true;
    }
    if(project)scene.traverse(o=>{
      if(!o.isMesh||!mats.includes(o.material))return;
      const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=o.geometry.attributes.uv;
      if(!p||!uv||!n)return;
      for(let i=0;i<p.count;i++){
        const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));
        uv.setXY(i,(nx>.65&&!name.includes('boardwalk')?p.getZ(i):p.getX(i))/3.8,(ny>.65?p.getZ(i):p.getY(i))/3.8);
      }
      uv.needsUpdate=true;
    });
  }
  scene.userData.ochreMaterials=true;
 }).catch(e=>{created.forEach(t=>t.dispose());console.warn('Keeping field site material fallback',e);});
}
