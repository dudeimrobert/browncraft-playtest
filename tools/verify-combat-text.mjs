import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const vendor = new URL('../assets/vendor/three/', import.meta.url);
registerHooks({ resolve(specifier, ctx, next) {
  if (specifier === 'three') return next(new URL('build/three.module.js', vendor).href, ctx);
  if (specifier.startsWith('three/addons/')) return next(new URL('examples/jsm/' + specifier.slice('three/addons/'.length), vendor).href, ctx);
  return next(specifier,ctx);
} });
const fakeCanvas = () => {
  const canvas = { width:300,height:150,operations:[] };
  let x=0,sx=1;
  const ctx={
    measureText(text){const n=Number.parseInt(this.font.match(/\d+px/)[0],10);const w=text.length*n*.63;return {width:w,actualBoundingBoxLeft:w/2+2,actualBoundingBoxRight:w/2,actualBoundingBoxAscent:n*.77,actualBoundingBoxDescent:n*.18};},
    save(){},restore(){x=0;sx=1;},translate(dx){x+=dx;},scale(s){sx*=s;},
    strokeText(text,dx,y){const m=this.measureText(text);assert(m.actualBoundingBoxLeft*sx<x-6);assert(m.actualBoundingBoxRight*sx<canvas.width-x-6);assert(y-m.actualBoundingBoxAscent>6);assert(y+m.actualBoundingBoxDescent<canvas.height-6);},
    fillText(text){canvas.operations.push(text);}
  };
  canvas.getContext=()=>ctx;
  return canvas;
};
globalThis.document={createElement:fakeCanvas};
globalThis.HTMLElement=class {};
const elements=new Map();globalThis.customElements={get:elements.get.bind(elements),define:elements.set.bind(elements)};
const THREE=await import('three');
const { createCombatTextBitmap }=await import('../assets/combat-text.js');
await import('../assets/world3d.js');
const World=elements.get('world-3d');
const labels=['-128,574','THE GREAT UNBURDENING','Out of range','shield 38','+1234 Brown Essence','THE MOVEMENT ENDURES','-247 Ember Scorch','guard broken'];
for(const label of labels){
  const canvas=fakeCanvas(), res=createCombatTextBitmap(canvas,label,'#fff');
  assert.equal(res.lines.join(' '),label);
  assert.equal(canvas.operations.join(' '),label);
}
const measure=fakeCanvas().getContext();
measure.font='700 74px Georgia, serif';
assert(measure.measureText(labels[1]).width>256);
const savedRandom=Math.random;
try{
  Math.random=()=>.5;
  let projections=0;
  for(const width of [320,390,640,1024])for(const height of [220,500])for(const z of [-7,-28]){
    const camera=new THREE.PerspectiveCamera(50,width/height,.5,400);
    const world=Object.create(World.prototype);
    Object.assign(world,{popups:[],camera,scene:new THREE.Scene(),_popupViewport:{width,height}});
    camera.updateMatrixWorld();
    for(const [nx,ny] of [[-.99,.93],[.98,.85],[-.94,-.82],[.92,-.89],[0,0]]){
      const ndcZ=new THREE.Vector3(0,0,z).project(camera).z;
      const origin=new THREE.Vector3(nx,ny,ndcZ).unproject(camera);
      origin.y-=2.28;
      world.popup(labels[projections%labels.length],'#ffd27a',origin);
      projections++;
    }
    world.updatePopups(.5);world.placePopups();
    for(const q of world.popups){
      assert(q.sp.visible,'edge sprite visible');
      const p=q.sp.position.clone().project(camera), m=camera.projectionMatrix.elements;
      const w=q.sp.scale.x*width*m[0]/2,h=q.sp.scale.y*height*m[5]/2;
      assert.equal(q.sp.material.sizeAttenuation,false);
      assert((1-Math.abs(p.x))*width>=w+15.99,'inside horizontal edges');
      assert((1-Math.abs(p.y))*height>=h+15.99,'inside vertical edges');
    }
    world.updatePopups(.56);assert.equal(world.popups.length,0);
    assert.equal(world.scene.children.length,0);
  }
  console.log('PASS: '+labels.length+' full labels with padded ink bounds, '+projections+' Three.js edge placements, and cleanup. Font metrics simulated; browser raster QA is separate.');
}finally{Math.random=savedRandom;}
