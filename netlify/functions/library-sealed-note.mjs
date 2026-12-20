import {createSealedNoteHandler} from '../../server/library-note-handler.mjs';

// Enable only after a trusted character progress service is in place. The
// current static Alpha saves progress locally; requests cannot attest it.
export default createSealedNoteHandler({
  findActiveProgress: async ()=>null,
  loadManuscript: async ()=>process.env.BROWNCRAFT_SEALED_FIELD_NOTE,
});
