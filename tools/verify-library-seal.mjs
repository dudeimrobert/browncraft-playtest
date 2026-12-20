import assert from 'node:assert/strict';
import {canReadSealedNote,fetchSealedNote,SEALED_NOTE} from '../assets/library-seal.js';
import {createSealedNoteHandler} from '../server/library-note-handler.mjs';
import {PUBLIC_FIELD_FOLIO} from '../assets/library-public-folio.js';
const story={missingMinute:{stage:'complete',evidence:'fragment'}};
const sluice={observed:true,brace:true,valve:true,gate:true,ledger:true};
const one={story,sluice,pootalKeys:{fords:true}};
const two={story,sluice,pootalKeys:{ember:true}};
assert.equal(canReadSealedNote(SEALED_NOTE,null),false);
assert.equal(canReadSealedNote(SEALED_NOTE,one),false); // Sluice and Fjarts are the same reach.
assert.equal(canReadSealedNote(SEALED_NOTE,two),true);
assert.equal(canReadSealedNote(SEALED_NOTE,{story,pootalKeys:{steppe:true,ember:true}}),true);
assert.equal(canReadSealedNote(SEALED_NOTE,{...two,story:{missingMinute:{stage:'evidence'}}}),false);
assert.equal(canReadSealedNote(SEALED_NOTE,{...two,sluice:{ledger:true}}),false);
assert.equal(canReadSealedNote('finale',{...two,pootalKeys:{fords:true,steppe:true,ember:true}}),false);
assert.equal(canReadSealedNote(SEALED_NOTE,JSON.parse(JSON.stringify(two))),true);
assert.equal(canReadSealedNote(SEALED_NOTE,{story,pootalKeys:{ember:true}}),false);
assert.ok(PUBLIC_FIELD_FOLIO.p.length>0);
let reads=0, requests=0;
const text=process.env.BROWNCRAFT_TEST_SEALED_TEXT||'A private fixture from the printer.';
const handle=createSealedNoteHandler({
 findActiveProgress:async r=>({'test-one':one,'test-two':two}[r.headers.get('authorization')]??null),
 loadManuscript:async()=>{reads++;return text;}
});
const request=(route=SEALED_NOTE,init={})=>new Request('https://game.example/.netlify/functions/library-sealed-note?id='+route,init);
assert.equal((await handle(request())).status,401);
assert.equal((await handle(request(SEALED_NOTE+'&story=complete&reachTruths=fords,ember',{headers:{authorization:'test-one'}}))).status,403);
assert.equal((await handle(request('finale',{headers:{authorization:'test-two'}}))).status,404);
assert.equal((await handle(request(SEALED_NOTE,{method:'POST',headers:{authorization:'test-two'}}))).status,405);
assert.equal(reads,0);
const blocked=await fetchSealedNote({progress:one,fetcher:()=>{requests++;throw Error('unexpected')}});
assert.deepEqual(blocked,{status:'locked'});
assert.equal(requests,0);
let seen;
const open=await fetchSealedNote({progress:two,fetcher:async(url,options)=>{
 requests++;assert.match(url,/\?id=field-notes-8$/);assert.equal(options.body,undefined);assert.equal(options.credentials,'same-origin');
 seen=await handle(new Request('https://game.example'+url,{headers:{authorization:'test-two'}}));return seen;
}});
assert.deepEqual(open,{status:'open',text});assert.equal(reads,1);
assert.match(seen.headers.get('cache-control'),/private, no-store/);
assert.deepEqual(await fetchSealedNote({progress:two,fetcher:async()=>new Response('<html>Offline</html>',{headers:{'Content-Type':'text/html'}})}),{status:'unavailable'});
const production=(await import('../netlify/functions/library-sealed-note.mjs')).default;
assert.equal((await production(request(SEALED_NOTE,{headers:{authorization:'test-two'}}))).status,401);
console.log('PASS: distinct truths, initial quest, malformed/old saves, character isolation, unshipped finale, locked network silence, server authorization, private manuscript delivery, cache and outage behavior.');
