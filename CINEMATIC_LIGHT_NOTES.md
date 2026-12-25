# Cinematic light test, the three field sites (J-023, J-028, J-033)

Branch staging/desert-night, on top of staging/cinematic-light 5459131. Not live.
This replaces 5459131. The Drowned Sluice and Last Wick looks are the same as in that build.

## Turn it on and off
- Menu, Settings, Cinematic light (test). On by default in this build and remembered on the device.
- Or add ?cinematic=0 to the address.
- It runs in the Drowned Sluice, the Keeper's House, Last Wick Refuge, the Siltworks and Pump House 03, and only with World render on Standard. Every other realm is unchanged.

## Drowned Sluice
- Moonlight from behind, amber lamps that light the haze, low mist over the water.
- The river stays brighter than the film, because watching it is the first clue.

## Last Wick Refuge
- Cold ash light on dark brick, a red haze over the ember bed, and glow on every fire.
- The light follows the real furnace. In a surge the haze swells and the cold light drains away.
- When the last wick is lit, each lantern on the cinder road glows as it catches.

## Siltworks
- Desert night. Indigo sky with stars, warm moonlit sand, violet haze in the ravine, amber lamps.
- Both dials have their own light. The upstream glow sits behind the dial, so the needle stays clear.
- Before the wheel opens, the lamps by it flicker with the shaking. After, they hold steady, and the upstream dial slowly turns red as its needle climbs.
- The flicker stays under three flashes a second and stops for players who ask for reduced motion.
- The foundry is dimmer than the dials, so the yard does not look like the source of the pressure.
- The Pump House lamp is always lit.
- Pass 29 valve, pump and pipe models are unchanged. Teal and red are held against the blue light.

## Relief steam (new, in the Siltworks itself)
- assets/gauge-relief-steam.js. It shows with the cinematic light on or off.
- Small spits with each shake, a burst for about five seconds when the wheel opens, then a thin wisp.
- Every jet blows away from the dial. One draw call, fewer puffs on phones, off for reduced motion.
- A saved game with the wheel already open shows the wisp only.

## All three
- A small light on the player, so they read from above.
- assets/cinematic-look.js changes the lights for each frame, draws, then puts every value back. Nothing is saved into the realm.
- No models, collision, puzzle rules or story text changed.
- Phones get a lighter version. A slow computer moves to it by itself. Add ?cinematicTier=lite or full to force one.
- If it fails, the game returns to standard light.

## Checked
- npm test, including tools/verify-cinematic-look.mjs and tools/verify-gauge-steam.mjs.
- Chrome with software rendering at 1100x720. The Siltworks also at 390x844, before the wheel, 0.7, 2.4 and 9 seconds after it opens, both dials up close, and inside Pump House 03.
- The Sluice and Last Wick were captured again and look the same.

## Not checked
- Frame rate on a real computer or phone. This is the main open question.
- Any of the three puzzles played start to finish by a person with the look on.

## Approvals
- Rob approved the Drowned Sluice and Last Wick looks on 2026-12-24.
- Still needed: the Siltworks desert night and the relief steam.
- The settings text is for the test only and needs Rob's approval before it goes live.
