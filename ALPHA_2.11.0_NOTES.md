# Browncraft Alpha 2.11.0 · The Missing Minute

Built 2026-11-29. Copy the patch zip over a 2.10.1 folder. Old saves keep working and get the opening the next time they load into A’jol.

## What changed
- **The first quest loop (handoff I.1).** A’jol now has a story beat that starts, sends you out, and pays off when you come back.
- **The Brownwell falters.** The first time a character arrives in A’jol, the fountain drains to silence, stays dark for about two seconds, then surges back. The trainer's line comes next, "When you come back, see if the well’s still doing that.", and a bent fork appears on the rim.
- **Any evidence counts.** Bring back one of these:
  - **A stalled trickle.** It sits a few steps from the Pootal on every landing in the Weeping Fjarts, Assfall Steppes and Emberpood (Guardian domain, hoard and blended landings alike). Study it.
  - **Realm resin.** Taking any Amber Resin Bead, Brownstone Condensate or Emberpood Spore Cinder counts.
  - **A Fragment.** Claiming one counts at once.
  The first piece counts. After that no more clues appear.
- **One changed return.** Back in A’jol with evidence, the well sputters once and then runs warmer and steadier: amber water, an amber light, and three lit strokes on the lip. The trainer acknowledges what you brought, and the objective becomes the lead: "The well stopped before it surged. Look for the same break in an outer realm."
- **Coming back without evidence** keeps the objective active and fires no new crisis. The Bayou Bazaar doesn't count as the return.
- **Saved per character at each step.** The falter, the evidence and the return are saved as they happen. After a reload the changed well is already there and nothing replays.
- **Routing, loot and odds are unchanged.**

## Lines
- The trainer's falter line and the journal lead come from the narrative handoff.
- The three acknowledgment lines are draft suggestions and should be replaced:
  - Clue: "Stopped, then surged? Same as ours. So it isn’t only the well."
  - Resin: "Resin from out there, still warm. Look, the water steadied the moment you set it down."
  - Fragment: "A Fragment. More than I asked for. Set it by the fork and watch the water."
- All story text lives in `MM_TEXT` at the top of `assets/missing-minute.js`.

## Not in this build
- The child-and-Froglin rescue tutorial.
- A trainer character model. The trainer speaks through the log for now.
- Final art for the fork, the strokes and the stalled trickle. They are code shapes for now.
- I.2 and beyond.

## Code
- New `assets/missing-minute.js`: pure story logic plus a World3D mixin, in the same pattern as `knight-combat.js`.
- `assets/world3d.js`: saves `story`, calls the hooks at the end of `buildZone`, after travel and respawn objectives, and when a Fragment is claimed. The Brownwell's per-frame pulse moved into `updateStory`.
- `app.js`: taking realm resin from a corpse or cache counts as evidence.
- Version strings now read 2.11.0.

## Tests
- New `tools/verify-missing-minute.mjs` covers:
  - the falter
  - clue placement
  - clue, resin and Fragment evidence
  - the single changed return
  - no replay after a reload
  - the save hooks
- Every other unit suite passes.
- `tools/verify-rig-page.mjs` is listed in `npm test` but isn't in the repo or any patch, so `npm test` stops there.
- Not yet play-tested in a browser.
