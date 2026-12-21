import assert from 'node:assert/strict';
import * as T from 'three';
import {makeRetroPass,normalizeRetro,retroSize,RETRO_MODES} from '../assets/retro-world.js';
const widths=[
 ['off',1920,1080,1920,1080],['soft',1920,1080,1152,648],
 ['soft',1440,900,864,540],['soft',3840,2160,2304,1296],
 ['soft',5120,1440,2304,648],['soft',390,844,234,506],
 ['soft',568,400,456,321],['soft',667,375,456,256],['soft',420,300,420,300],
 ['soft',0,0,1,1],['fine',900,450,416,208],['chunky',300,600,128,256]
];
for(const [mode,w,h,x,y] of widths)assert.deepEqual(retroSize(mode,w,h),[x,y]);
for(let w=100;w<=5000;w++){
 const standard=retroSize('off',w,Math.round(w*.66));
 const fine=retroSize('fine',w,Math.round(w*.66));
 const soft=retroSize('soft',w,Math.round(w*.66));
 assert.ok(soft[0]>=fine[0]&&soft[0]<=standard[0],`mode ordering at ${w}px`);
 if(w>416)assert.ok(soft[0]>fine[0],`Soft should stay sharper at ${w}px`);
}
assert.deepEqual(RETRO_MODES,['off','soft','fine','chunky']);
for(const mode of RETRO_MODES)assert.equal(normalizeRetro(mode),mode);
assert.equal(normalizeRetro('invalid'),'off');

const pass=makeRetroPass(), target={}, trace=[], renders=[];
const renderer={getRenderTarget:()=>target,setRenderTarget:t=>trace.push(t),render:(s,c)=>renders.push([s,c]),toneMappingExposure:1.2};
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
for(const [mode,levels,dither,blend] of [['soft',48,.16,.66],['fine',23,.45,0],['chunky',12,.78,0],['soft',48,.16,.66]]){
 trace.length=renders.length=0;
 pass.draw(renderer,scene,camera,mode,1920,1080);
 assert.deepEqual([trace[0].width,trace[0].height],retroSize(mode,1920,1080));
 assert.equal(trace[1],target);
 assert.equal(renders[0][0],scene);
 const u=renders[1][0].children[0].material.uniforms;
 assert.deepEqual([u.levels.value,u.amount.value,u.blend.value,u.exposure.value],[levels,dither,blend,1.2]);
}
pass.dispose();
console.log('PASS: render presets, 60% desktop/portrait sizing, 4K budget, legacy looks and render-target restoration.');
