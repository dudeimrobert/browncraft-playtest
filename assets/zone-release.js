// Frees what a realm put on the graphics card once the player has left it (J-015).
// Art loaded from files is marked modelAsset, and the older cleanup skips it because some of
// it is shared. Freeing a shared texture or mesh is safe, three.js uploads it again on next
// use, but it costs a short hitch. So anything still in the scene, or in the shared model
// library that every visit draws from, is kept.
export function zoneArt(roots){
 const art=new Set(),seen=new Set();
 const texture=t=>{if(t?.isTexture)art.add(t);};
 const material=m=>{
  if(!m||seen.has(m))return;seen.add(m);
  for(const v of Object.values(m))texture(v);
  for(const u of Object.values(m.uniforms||{}))for(const v of [].concat(u?.value))texture(v);
 };
 for(const root of roots)root?.traverse?.(o=>{
  if(o.geometry?.isBufferGeometry)art.add(o.geometry);
  for(const m of [].concat(o.material||[]))material(m);
  if(o.customDepthMaterial)material(o.customDepthMaterial);
  if(o.isSkinnedMesh&&o.skeleton)art.add(o.skeleton);
 });
 return art;
}
export function releaseZoneArt(before,keepRoots){
 const keep=zoneArt(keepRoots);let freed=0;
 for(const item of before)if(!keep.has(item)&&!item.isRenderTargetTexture){item.dispose();freed++;}
 return freed;
}
