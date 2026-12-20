import {cisternLead} from './drowned-sluice.js';

// Only a verified finale completion, not a Fragment count, opens finale notes.
export const SEALED_NOTE='field-notes-8';
export const SEALED_NOTE_PATH='/.netlify/functions/library-sealed-note';
export function canReadSealedNote(id,progress){
  if(id!==SEALED_NOTE||!progress)return false;
  return progress.story?.missingMinute?.stage==='complete'&&cisternLead(progress.sluice,progress.pootalKeys);
}
export async function fetchSealedNote({id=SEALED_NOTE,progress,signal,fetcher=globalThis.fetch}){
  if(!canReadSealedNote(id,progress))return {status:'locked'};
  try {
    // No character save or unlock flags are sent. The server must resolve
    // the authenticated active character and independently check progress.
    const response=await fetcher(SEALED_NOTE_PATH+'?id='+id,{signal,cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Accept:'application/json'}});
    if(!response.ok||!response.headers.get('content-type')?.startsWith('application/json'))return {status:'unavailable'};
    const body=await response.json();
    if(body.id!==id||typeof body.text!=='string'||!body.text.trim()||body.text.length>4000)return {status:'unavailable'};
    return {status:'open',text:body.text.trim()};
  }catch{return {status:'unavailable'};}
}
