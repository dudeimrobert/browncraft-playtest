# Browncraft Alpha 2.10.0 · The Disciplined Vessel

Released 2026-11-27. Install the full zip, or copy the patch zip over a 2.9.5 folder. Old saves load and keep their level.

## What changed
- **Knight controls.** 1 is Fart Charge, 2 is Brown Strike (new), 3 or Q is Brown Shield. Talents can add 4 (Brownquake) and 5 (Return to Soil). F is the flask. The old Light and Heavy buttons and the E swap are gone.
- **Auto-attack, every class.** Once you're locked on to a foe and in reach, you swing on your own every 2 seconds. Blocking, dodging and abilities pause it.
- **Pressure (Knight).** Each auto-attack hit adds 1 Pressure (max 5) and returns 2 Brown. Brown Strike releases it: +12% damage per stack. Shown as five diamonds above the auto-attack light. It drains when you leave combat.
- **Cooldowns.** Fart Charge 10 s, Brown Strike 6 s, Brown Shield 20 s. The ability bar sweeps while each one recovers and shows the Brown cost when it's ready.
- **Automatic leveling.** You level the moment the Brown Essence bar fills, with a full heal. Each level gives 1 Talent Point (29 by the level 30 cap). Points are spent at the Brownwell in A'jol. Press N anywhere to view the tree read-only.
- **Knight talent tree.** See below. Other classes bank their points until their trees are written.
- **Trader, rebuilt.** The trader's wares on the left (Supplies, Upgrades, Attune, Buy back), your bag on the right with a sell price on every item, and your wallet and messages along the bottom. On phones, Wares and Your bag are two tabs.
- **Character creator, rebuilt.** The model sits in the centre, frogs on the left, classes on the right, and the Head, Build and Skin sliders along the bottom. Naming and confirmation sit centred under the model. There's a random name die and skin presets, the class panel shows starting stats, abilities and gear, and leaving the name empty gives a clear message instead of a browser pop-up.

## Talent icons (added 2026-11-28, same build)
- All 23 Knight talents use the art lead's painted icons (Browncraft_Knight_Talent_Icons.zip in BROWNCRAFT/_Artwork/Talent Icons), stored as assets/talents/<talent id>.webp at 128 px.
- The icon is the base tile. States are overlays: dimmed when available but unlearned, full color when learnable or learned, grey when the tier is locked, with a gold edge once learned.
- The detail panel shows the selected talent's icon.
- Brownquake (key 4) and Return to Soil (key 5) use their talent icons on the ability bar. Keys 1–3 keep their drawn glyphs, which are outside this pack.
- verify-knight-talents.mjs now checks every talent has its icon.

## Balance changes
- Guardian base raised from 360 HP and 18–24 damage to 420 HP and 20–26 damage. Fragment scaling is unchanged (+44% HP and +20% damage per Fragment held).
- Realm foes scale 2.5% per level past the expected level, down from 6%, so your talents now outgrow them.
- Brown Shield holds up to 25% of max health (was 30%). Rooted Shield raises it.
- Fart Charge no longer stuns Guardians unless you have Concussive Release. Ordinary foes are still stunned for 1 s.

## Knight talents: The Disciplined Vessel
Three branches named for the three principles of the Movement. A tier opens once enough points are in that branch: 0, 3, 5, 7, then 10 for the capstone. The tree has 40 ranks and the cap gives 29 points, so no Knight learns it all.

| Tier | Pressure · The Held Breath (damage) | Release · The Measured Release (control) | Return · The Returning Vessel (defense) |
|---|---|---|---|
| 1 | Clenched Might (3): +1 Pressure attribute per rank. Marching Rhythm (2): auto-attack 7% faster per rank | Deep Gut (3): +1 Gut per rank. Brown Reserve (2): +1 Brown per rank | Thick Fiber (3): +1 Fiber per rank. Braced Stance (2): Guard costs 15% less stamina per rank |
| 2 | Pent Force (3): Brown Strike +10% per rank. Iron Grip (1): 25% chance of an extra Pressure | Propulsion (2): Fart Charge +2 m reach and 1.5 s faster per rank. Lingering Cloud (1): target Gassed, +12% damage taken for 6 s | Rooted Shield (2): shield +8% max health and +2 s per rank. Mire Hide (2): 3% less damage taken per rank |
| 3 | **Brownquake (key 4):** releases all Pressure, hitting every foe within 5 m for 14 + 9 per stack. 20 Brown, 16 s | Concussive Release (1): Fart Charge stuns 2 s and staggers Guardians, breaking their wind-ups | **Return to Soil (key 5):** heals 20% of max health over 6 s. 25 Brown, 45 s |
| 4 | Burden-Breaker (2): +10% damage to Guardians and elites per rank | Controlled Release (2): abilities cost 10% less Brown per rank. Brownwake (1): after Fart Charge, the next Brown Strike within 4 s is free and +25% | Recoil (1): when Brown Shield ends, it bursts for 40% of what it absorbed. Willow's Patience (2): flask heals 15% more per rank |
| 5 | The Great Unburdening: Brown Strike at 5 Pressure does double damage and resets Fart Charge | The Last Release: Fart Charge holds 2 charges | The Movement Endures: once every 3 minutes, a killing blow leaves you at 1 health with Brown Shield up |

Lore anchors: Pressure draws on Vuldross (power held before release), Release on Cindergut (release without restraint), Return on Willowmourn (return without patience). The capstones are the cure for each corruption, and so the counter to the Diarrhea.

## Balance model
`tools/knight-balance.mjs` uses the real talent data and Guardian formulas, and runs as part of `npm test`. Margin = time you survive ÷ time to kill. Below 1 you lose. It assumes careful play (35% of Guardian blows blocked or dodged), 2 flasks and starter gear only, following the recommended build in that file. G3 is a stand-in for the Diarrhea's first vessel: the same formula one Fragment past the three known Guardians.

| Level | HP | G0 | G1 | G2 | G3 |
|---|---|---|---|---|---|
| 1 | 111 | 0.91 | 0.50 | 0.32 | 0.22 |
| 4 | 144 | 1.22 | 0.70 | 0.44 | 0.30 |
| 7 | 153 | 1.56 | 0.90 | 0.58 | 0.39 |
| 10 | 162 | 1.83 | 1.06 | 0.69 | 0.47 |
| 13 | 183 | 2.06 | 1.19 | 0.78 | 0.55 |
| 16 | 192 | 2.73 | 1.50 | 0.95 | 0.66 |
| 19 | 201 | 3.44 | 1.89 | 1.20 | 0.83 |
| 22 | 210 | 4.08 | 2.23 | 1.41 | 0.97 |
| 25 | 219 | 5.40 | 2.96 | 1.87 | 1.30 |
| 30 | 234 | 6.66 | 3.63 | 2.30 | 1.59 |

Reading it: the first Guardian is beyond a fresh Knight and fair around level 3–4. The second opens around level 10–11, the third around 16, and the fourth tier around 22 with the capstones. Found gear sits on top of these numbers.

## Old saves
- Levels the old Brownwell was holding back land on load.
- Every level past 1 becomes a Talent Point to spend at the Brownwell.
- Attributes gained from the old growth system are kept.

## Tests
- npm test: 19 suites plus 9 balance targets, all passing. New: verify-knight-talents.mjs and knight-balance.mjs.
- Browser at 1440 × 900, 1280 × 720 and 390 × 844:
  - Auto-attack lands and builds Pressure. Brown Strike spends it. Shield and Charge go on cooldown.
  - 800 Essence takes level 1 to 5 with 4 points. Learning is refused away from the Brownwell. Learned ranks change stats and survive a reload.
  - The trader buys and sells on both layouts with no sideways overflow.
  - The creator places frogs left, model centre, classes right, confirm under the model and sliders at the bottom. It creates a character.
  - The 2.9.x Pootal loop, save migration and layout tests still pass. No console errors.

## Not in this build
- Painted icons for Fart Charge, Brown Strike and Brown Shield (keys 1–3).
- Talent trees for the Warlock, Rogue and Shaman. They get auto-attack and keys 1–3 (Bolt, Heavy Strike, Mend), and their points are banked.
- The Diarrhea as an encounter. The balance model plans for it as the fourth tier.
