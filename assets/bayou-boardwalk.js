export const GULLET_CENTER=Object.freeze([24,15]);
export const GULLET_DECK_Y=1.05;
export const STILLWATER_PIER=Object.freeze([[11.2,22.5],[12.5,21.4],[13.9,20.25],[15.3,19.1],[16.6,18],[18,17]]);
const [sx,sz]=STILLWATER_PIER[0];
const [ex,ez]=STILLWATER_PIER.at(-1);
const dx=ex-sx,dz=ez-sz;
const project=(x,z)=>((x-sx)*dx+(z-sz)*dz)/(dx*dx+dz*dz);

export function bayouDeckHeight(x,z,bankY=.55) {
  if(x>=16.86&&x<=31.25&&z>=11.98&&z<=18.03)return GULLET_DECK_Y;
  const f=project(x,z);
  if(f<-.025||f>1.04||Math.hypot(x-sx-f*dx,z-sz-f*dz)>.77)return null;
  return bankY+Math.min(1,Math.max(0,f*4.7))*(GULLET_DECK_Y-bankY);
}
export function bayouClearStep(market,p,x,z,r=.24){
  if(!market?.group||!market?.colliders)return true;
  const center=market.group.position;
  for(const box of market.colliders){
    const overlap=(px,pz)=>{
      if(box.segment){
        const [[ax,az],[bx,bz]]=box.segment,dx=bx-ax,dz=bz-az;
        const lx=px-center.x-ax,lz=pz-center.z-az;
        const t=Math.min(1,Math.max(0,(lx*dx+lz*dz)/(dx*dx+dz*dz)));
        return Math.max(0,r+box.width-Math.hypot(lx-t*dx,lz-t*dz));
      }
      const ax=box.w*.5+r-Math.abs(px-center.x-box.x),az=box.d*.5+r-Math.abs(pz-center.z-box.z);
      return ax>0&&az>0?Math.min(ax,az):0;
    };
    const after=overlap(x,z);
    if(after>0&&after>=overlap(p.x,p.z))return false;
  }
  return true;
}

// A camera-only lead down the boarding route. Stay present at the first
// board and taper to ordinary player follow across the landing.
export function bayouPierLead(x,z) {
  const f=project(x,z);
  const lateral=Math.hypot(x-sx-f*dx,z-sz-f*dz);
  const clamp=n=>Math.min(1,Math.max(0,n));
  const smooth=n=>(n=clamp(n),n*n*(3-2*n));
  return smooth((f+.185)/.115)*smooth((1.17-f)/.32)*smooth((1.42-lateral)/.67);
}
