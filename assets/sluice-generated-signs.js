// Pass 41: sign and lore art sourced only from actual ImageGen raster
// textures. This module mounts their texture faces; it does not draw lettering.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const sluiceGeneratedSignsEnabled=()=>fieldFlags().get('fieldSluiceGeneratedSigns')==='1';
const dir='./models/scenery/sluice-generated-signs/';
const keys={'WATCH THE FEED':'watch-feed','BYPASS':'bypass','SERVICE WALK':'service','KEEPER’S HUT':'keeper'};
const paths=(key)=>new URL(dir+key+'.jpg',import.meta.url).href;
let loader;
function getTexture(key){loader??=new T.TextureLoader();return loader.loadAsync(paths(key)).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;});}
export function generatedSluiceSignMaterial(title){
 if(!sluiceGeneratedSignsEnabled()||!keys[title]||typeof document==='undefined')return null;
 const key=keys[title],m=new T.MeshStandardMaterial({color:0x80613f,roughness:.96,metalness:0,emissive:0x242018,emissiveIntensity:.22});
 m.name='ImageGen Sluice stock label | '+key;m.userData.imageGenKey=key;
 let active=true;const oldDispose=m.dispose.bind(m);m.dispose=()=>{active=false;m.map?.dispose();oldDispose()};
 getTexture(key).catch(async e=>{if(key==='keeper')throw e;return getTexture('legacy-'+key)}).then(t=>{if(!active){t.dispose();return;}m.color.set(0xffffff);m.map=t;m.needsUpdate=true;}).catch(e=>console.warn('Keeping original undecorated sign face',e));
 return m;
}
// The older closed facade uses one font-generated Text mesh; V3 packs its
// raised word into the shared cut-edge mesh. In V3 remove those exact 332
// glyph triangles from a private clone only once the generated sign loads.
export function removeOldKeeperGlyphs(front){
 const restore=[],owned=[];
 front.traverse(o=>{
  if(!o.isMesh)return;
  if(o.material?.name==='Untidy parchment'){restore.push(()=>o.visible=true);o.visible=false;return;}
  if(o.material?.name!=='Keeper V3 | edge'&& !o.name.includes('field-keeper-front-v3 | Keeper V3 | edge'))return;
  const old=o.geometry,p=old.attributes.position,ix=old.index;if(!ix)return;
  const glyph=i=>Math.abs(p.getX(i))<.24&&p.getY(i)>2.50&&p.getY(i)<2.61&&p.getZ(i)>.228&&p.getZ(i)<.232;
  const indices=[];let removed=0;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(glyph(a)&&glyph(b)&&glyph(c)){removed++;continue;}indices.push(a,b,c);}
  if(removed!==332)return;
  const geo=old.clone();geo.setIndex(indices);o.geometry=geo;owned.push(geo);restore.push(()=>o.geometry=old);
 });
 return {restore(){restore.forEach(f=>f());owned.forEach(g=>g.dispose());},glyphsRemoved:owned.length===1?332:0};
}
export function mountGeneratedKeeperLabel(group,hut,keeper){
 if(!sluiceGeneratedSignsEnabled()||!keeper)return null;
 const status={state:'loading',kind:'ImageGen',glyphsRemoved:0};group.userData.sluiceGeneratedKeeperSign=status;
 let active=true,root=null,glyphs=null,owned=[];
 // Avoid any change to the doorway, frame, collisions or interaction radius.
 const ready=Promise.all([keeper.promise,getTexture('keeper')]).then(([ok,t])=>{
  if(!active||!ok||!keeper.front||!group.parent?.parent){t.dispose();status.state='unmounted';return false;}
  root=new T.Group();root.name='ImageGen keeper sign under canopy';root.position.set(0,2.32,.445);hut.add(root);
  // Hung just below the awning: two folded strips and the actual flat image.
  const backG=new T.BoxGeometry(1.66,.37,.027),backM=new T.MeshStandardMaterial({color:0x795433,roughness:.96});
  const back=new T.Mesh(backG,backM);back.raycast=()=>{};back.receiveShadow=true;root.add(back);
  const faceG=new T.PlaneGeometry(1.63,.342),faceM=new T.MeshStandardMaterial({map:t,color:0xffffff,roughness:.96,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.09});
  const face=new T.Mesh(faceG,faceM);face.name='ImageGen KEEPER’S HUT / FEED RECORDS';face.position.z=.015;face.receiveShadow=true;face.raycast=()=>{};root.add(face);
  const hingeG=new T.BoxGeometry(.038,.14,.033),hingeM=new T.MeshStandardMaterial({color:0x6d5334,roughness:.94});
  for(const x of [-.64,.64]){const h=new T.Mesh(hingeG,hingeM);h.position.set(x,.23,-.012);h.raycast=()=>{};root.add(h);}
  glyphs=removeOldKeeperGlyphs(keeper.front);owned=[backG,backM,faceG,faceM,hingeG,hingeM,t];status.state='ready';status.glyphsRemoved=glyphs.glyphsRemoved;return true;
 }).catch(e=>{status.state='fallback';console.warn('Keeping prior keeper label',e);return false;});
 return {ready,status,dispose(){active=false;root?.removeFromParent();glyphs?.restore();owned.forEach(o=>o.dispose());owned=[];delete group.userData.sluiceGeneratedKeeperSign;}};
}
export function loadGeneratedDiscoveryTexture(key){return getTexture(key);}
