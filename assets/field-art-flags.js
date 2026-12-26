// Field site art is on by default. A single ?fieldArt=0 returns to the plain sites,
// and any one flag can still be set by hand, for example ?fieldReflectiveWater=texture.
// Outside a browser every flag reads as off, which is what the logic tests expect.
// Three flags pick a named look instead of on or off.
const LOOK={paperGround:'soft',paperDensity:'grove',paperFjartsFog:'bank'};
const OFF=new Set(['0','off','false']);
export function fieldFlags(){
 const loc=globalThis.location,q=new URLSearchParams(loc?.search||'');
 const on=!!loc&&typeof globalThis.document?.createElement==='function'&&!OFF.has(q.get('fieldArt'));
 return {get(name){
  if(q.has(name))return q.get(name);
  if(!on)return null;
  // A second full render of the river is the most expensive thing on site. Phones get the painted surface.
  if(name==='fieldReflectiveWater')return (globalThis.innerWidth||1280)<760||globalThis.matchMedia?.('(pointer: coarse)')?.matches?'texture':'1';
  return LOOK[name]||'1';
 }};
}
