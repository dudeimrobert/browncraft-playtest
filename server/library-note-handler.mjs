import {canReadSealedNote,SEALED_NOTE} from '../assets/library-seal.js';

const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Vary':'Cookie, Authorization'};
// Wire findActiveProgress to a trusted, authenticated save store, never to
// state supplied in the request. Keep manuscript text in server-only config.
export function createSealedNoteHandler({findActiveProgress,loadManuscript}){
  return async request=>{
    const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
    if(request.method!=='GET')return reply(405,{status:'unavailable'});
    const id=new URL(request.url).searchParams.get('id');
    if(id!==SEALED_NOTE)return reply(404,{status:'unavailable'});
    try{
      const progress=await findActiveProgress(request);
      if(!progress)return reply(401,{status:'unavailable'});
      if(!canReadSealedNote(id,progress))return reply(403,{status:'locked'});
      const text=await loadManuscript(id);
      if(typeof text!=='string'||!text.trim()||text.length>4000)return reply(503,{status:'unavailable'});
      return reply(200,{id,text:text.trim()});
    }catch{return reply(503,{status:'unavailable'});}
  };
}
