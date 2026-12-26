# Frog Trainer and Ol' Mudd in the test build (J-039)

2026-12-25, Claude. Rob approved the look of both and approved these two spots. Test build only, not main or live.

## What changed

- The Trainer stands beside the Brownwell, by the plank and fork on its rim. He is clear of the plain south space and both roads.
- Mudd sits on his crate on the Gullet deck, between Towpath Provisions and the Reed Reliquary, facing the aisle.
- The A'jol trader is unchanged.
- There is no new player text and no new prompt.

## How they behave

- When the log shows a line that starts with "Trainer:", he acts it out. Those lines were already in the story.
- He nods once when the player walks up, and turns a little toward them.
- If nobody is within 5.5 of him he runs the sword lesson about every 24 seconds. Reduced motion turns that off.
- Mudd plays until the player comes within about 3, then stops to listen. He starts again when they leave. The strumming is not timed to the music.

## For the team

- Code is assets/folk-actors.js. Models are in assets/models/folk/, 7.0 MB together. Each one loads only in its own zone and is freed on the way out.
- Trainer scale is 1.12 and Mudd is 1.2, so Mudd stands about three quarters of a stallkeeper.
- They carry a small glow of their own colour, because the night light left them too dark. No lights were added.
- On screens under 700 wide they use a soft contact shade instead of a real shadow.
- Add ?folk=0 to the address to leave both out. If a model fails to download, the space stays empty and walkable.
- They do not appear in the Realm Workshop.
- npm test has one new check, tools/verify-folk.mjs. 45 commands in all.

## Not tested

A real phone. Mudd adds about 38,600 triangles and 4 draw calls to the Gullet.
