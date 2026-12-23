// optional field-only kit; legacy assets still independently load if absent
export async function loadFieldPaperScenes(loader,{shared,frame,brazier},optIn){
 if(optIn){
  try{
   const asset=await loader.loadAsync(shared),scenes=asset.scenes;
   if(scenes?.length!==2||scenes[0].children.length!==1||scenes[1].children.length!==1||
      scenes[0].children[0].name!=='Portal_Frame'||scenes[1].children[0].name!=='Brazier_Body')
      throw Error('Invalid field shared kit roots');
   return scenes;
  }catch(e){console.warn('Keeping separate field portal/brazier assets',e);}
 }
 return Promise.all([frame,brazier].map(url=>loader.loadAsync(url).then(a=>a.scene)));
}
