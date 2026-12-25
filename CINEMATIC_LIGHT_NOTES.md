# Cinematic light test, Drowned Sluice and Last Wick (J-023 and J-028)

Branch staging/cinematic-light, on top of the Pootal gate e789af4. Not live.
This replaces the Sluice-only build fab3e50. The Sluice look is the same.

## Turn it on and off
- Menu, Settings, Cinematic light (test). On by default in this build and remembered on the device.
- Or add ?cinematic=0 to the address.
- It runs in the Drowned Sluice, the Keeper's House and Last Wick Refuge, and only with World render on Standard. Every other realm is unchanged.

## Drowned Sluice
- Moonlight from behind, amber lamps that light the haze, low mist over the water.
- The river stays brighter than the film, because watching it is the first clue.

## Last Wick Refuge
- Cold ash light on dark brick, a red haze over the ember bed, and glow on every fire.
- The light follows the real furnace. Between surges the lanes are cold and clear. In a surge the haze swells, the wall lights up and the cold light drains away.
- The draught lamps keep only a little haze so their lean stays readable.
- When the last wick is lit, each lantern on the cinder road glows as it catches.
- Surge timing, safe spots and rules did not change.

## Both
- A small light on the player, so they read from above.
- assets/cinematic-look.js changes the lights for each frame, draws, then puts every value back. Nothing is saved into the realm.
- No models, collision, puzzle rules or story text changed.
- Phones get a lighter version. A slow computer moves to it by itself. Add ?cinematicTier=lite or full to force one.
- If it fails, the game returns to standard light.

## Checked
- npm test, including tools/verify-cinematic-look.mjs, which also checks that the light follows the furnace.
- Chrome with software rendering at 1100x720 and 390x844. Last Wick was checked between surges, as the draw starts, in a surge, and with the road lit.

## Not checked
- Frame rate on a real computer or phone. This is the main open question.
- Either puzzle played start to finish by a person with the look on.

## Approvals
- Rob approved the Drowned Sluice look on 2026-12-24.
- Still needed: the Last Wick look, and the settings text "Cinematic light (test)" and "Drowned Sluice and Last Wick. Needs World render on Standard."
