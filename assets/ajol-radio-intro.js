// Only profiles created with radioIntro participate; old saves keep their existing quest.
const stops=['radio','exit','portal','crystal','merchant','anvil','practice','report','done'];
export function restoreIntro(enabled,saved,mm){
  if(!enabled || (mm && mm!=='none')) return 'done';
  return stops.includes(saved)?saved:'radio';
}
export function advanceIntro(step,event){
  return step===event && step!=='done'?stops[stops.indexOf(step)+1]:step;
}
export function lessonHit(path,magic,label){
  return path==='mage'?magic:path==='knight'?label==='#cfa974':true;
}
export function hint(step,path){
  return ({
    radio:'A flash lights the canvas. Something on the writing desk is humming. Walk to it and tune the radio.',
    exit:'Radio: “The Brown is surging. Take me outside.” The bed restores you. Use the flap to leave.',
    portal:'Find the humming Pootal. Move or drag the camera until you can see the ring; inspect it up close.',
    crystal:'Radio: “Keep the ring behind you. Look for the Brownwell. That water feeds the camp.”',
    merchant:'Visit the trader. Inspect a piece of gear; you can leave without spending a Croak.',
    anvil:'Find the blacksmith’s anvil. This is where the camp keeps old equipment in service.',
    practice:path==='mage'?'At the training yard, target a dummy and cast Push + Out.':path==='knight'?'At the training yard, target a dummy, step back and use Fart Charge.':'At the training yard, select a dummy and land a hit.',
    report:'Radio: “Look at the well again. Tell me when the water stops.” Return to the Brownwell and inspect it.'
  })[step]||'';
}
