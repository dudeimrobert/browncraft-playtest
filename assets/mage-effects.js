import * as T from 'three';
const amber=0xffcd73,orange=0xff914e,mint=0x8ef1ce,root=0x9ce567;
const up=(p,y)=>p.clone().add(new T.Vector3(0,y,0));
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function fx(world,obj,delay,duration,animate){
  (world.mageFX ||= []).push({obj,t:-delay,duration,animate});obj.visible=delay<=0;world.scene.add(obj);
}
function mat(color,opacity=.9){return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});}
function ring(w,p,r,color,delay=0,scale=1.5,height=.08){
  const o=new T.Mesh(new T.RingGeometry(r*.88,r,32),mat(color));o.position.copy(up(p,height));o.rotation.x=-Math.PI/2;
  fx(w,o,delay,.63,(u)=>{o.scale.setScalar(.38+u*scale);o.material.opacity=.8*(1-u);});
}
function shell(w,p){
  const o=new T.Mesh(new T.SphereGeometry(1.12,14,10),mat(amber,.3));o.position.copy(up(p,1.05));
  fx(w,o,.13,.82,u=>{o.scale.setScalar(.7+u*.48);o.material.opacity=.35*(1-u);});
}
function shot(w,from,to,color,size,delay=0,dur=.29,bow=.24){
  const o=new T.Mesh(new T.SphereGeometry(size,9,6),mat(color));o.position.copy(from);
  fx(w,o,delay,dur,u=>{o.position.copy(from).lerp(to,u);o.position.y+=Math.sin(u*Math.PI)*bow;o.scale.setScalar(.8+Math.sin(u*Math.PI)*.45);o.material.opacity=.97-u*.38;});
}
function tether(w,a,b,color,delay=.02){
  const center=a.clone().lerp(b,.55);center.y+=1.8;
  const curve=new T.QuadraticBezierCurve3(a,center,b);
  const o=new T.Mesh(new T.TubeGeometry(curve,13,.048,5,false),mat(color));
  fx(w,o,delay,.32,u=>{o.material.opacity=.85*(1-u);});
}
function motes(w,c,col,n,inward=false,delay=0){
  const o=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:col,size:.14,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}));
  const n0=reduced()?Math.min(5,n):n;const array=new Float32Array(n0*3);o.geometry.setAttribute('position',new T.BufferAttribute(array,3));
  o.position.copy(c);
  fx(w,o,delay,.58,u=>{let r=inward?(1-u)*1.45:.1+u*1.45;
    for(let i=0;i<n0;i++){const a=i/n0*Math.PI*2+u*(inward?1.6:.45);array[3*i]=Math.cos(a)*r;array[3*i+1]=((i%4)-1.4)*r*.28;array[3*i+2]=Math.sin(a)*r;}
    o.geometry.attributes.position.needsUpdate=true;o.material.opacity=.97*(1-u);});
}
export function fireMageFX(w,r,p,target,flags={}){
  if(!w.scene)return;
  const a=up(p,1.35), b=target?up(target,1.18):a;
  switch(r.name){
    case 'Hold In':motes(w,a,amber,16,true);ring(w,p,1.35,amber,.1,1);shell(w,p);break;
    case 'Push Out':
      shot(w,a,b,orange,.28+.07*(r.spent||0));
      ring(w,target,1.65,orange,.23,1.55,1.12);motes(w,b,amber,10+3*(r.spent||0),false,.25);
      for(let i=0;i<(r.spent||0);i++)ring(w,target,1.5+i*.27,amber,.26+i*.065,1.5);
      break;
    case 'Push In':shot(w,a,b,orange,.2);motes(w,b,orange,9,false,.18);shot(w,b,a,amber,.12,.26,.37,.7);ring(w,p,.66,amber,.56);break;
    case 'Pull Back':
      ring(w,p,(r.slowRadius||4)*.65,mint);motes(w,a,mint,12);
      if(flags.landing){ring(w,flags.landing,r.landingSlow?(r.slowRadius||4)*.65:.93,mint,.14);motes(w,up(flags.landing,.8),mint,6,false,.1);}
      break;
    case 'Pull Out':tether(w,a,b,mint);if(flags.interrupted){ring(w,target,1.34,mint,.12,1.75,1.25);motes(w,b,amber,15,false,.13);}break;
    case 'Hold Back':tether(w,a,up(target,.25),amber);if(flags.snared){ring(w,target,1.22,root,.09,.84);motes(w,up(target,.25),root,14,true,.12);ring(w,target,1.15,root,.43,.94);}break;
  }
}
const destroy=o=>{o.removeFromParent();o.geometry.dispose();o.material.dispose();};
export function tickMageFX(w,dt){
  for(let i=(w.mageFX?.length||0)-1;i>=0;i--){const f=w.mageFX[i];f.t+=dt;
    if(f.t>=f.duration){destroy(f.obj);w.mageFX.splice(i,1);continue;}
    if(f.t>=0){f.obj.visible=true;f.animate(f.t/f.duration);}
  }
}
export function clearMageFX(w){for(const f of w.mageFX||[])destroy(f.obj);w.mageFX=[];}
