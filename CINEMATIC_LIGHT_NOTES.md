# Cinematic light test on the Drowned Sluice (J-023)

Branch staging/cinematic-sluice, on top of the Pootal gate e789af4. Not live. A test for Rob to judge.
The target is the approved Drowned Sluice film (J-020).

## Turn it on and off
- Menu, Settings, Cinematic light (test). On by default in this build and remembered on the device.
- Or add ?cinematic=0 to the address.
- It runs only in the Drowned Sluice and the Keeper's House, and only with World render on Standard. Every other realm is unchanged.

## What it does
- Moonlight from behind in place of the warm daylight.
- Amber lamps that light the haze around them.
- Low mist over the water and banks.
- Glow on the lamps, fires, runes and Pootal.
- Teal shadows, warm highlights, darker edges and light grain.
- A small light on the player, so they read from above.
- The river stays brighter than the film, because watching it is the first clue.

## How it works
- assets/cinematic-look.js changes the lights for each frame, draws, then puts every value back. Nothing is saved into the realm.
- No models, collision, puzzle rules or story text changed.
- Phones get a lighter version. A slow computer moves to it by itself. Add ?cinematicTier=lite or full to force one.
- If it fails, the game returns to standard light.

## Checked
- npm test, including the new tools/verify-cinematic-look.mjs.
- Chrome with software rendering at 1100x720 and 390x844: arrival, works, open gate, riverbed, house, Keeper's House, the settings switch, and three trips to A'jol and back.
- Texture growth over those trips is two per return in A'jol, the same as without the look (J-015).

## Not checked
- Frame rate on a real computer or phone. This is the main open question.
- The full puzzle played start to finish by a person with the look on.

## Needs Rob's approval
- The look.
- New settings text: "Cinematic light (test)" and "Drowned Sluice only. Needs World render on Standard."
