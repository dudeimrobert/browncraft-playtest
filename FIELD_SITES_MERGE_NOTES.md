# Field sites and realm art, merged build (2026-12-23)

Branch `staging/field-sites-merged`, built on production main `dbf065c`. Not live and not pushed.

## What is in it
- Drowned Sluice through Pass 41, with Keeper's House Pass 46 as the interior.
- Burden Gauge Siltworks Pass 29. This replaces the Pass 22 Gauge that shipped inside the Sluice archives.
- Last Wick Refuge with its Blender art pass.
- Weeping Fjarts paper art through the Bogkeeper chest.
- A'jol paper grove and folded reeds.

## Left out on purpose
- The Fjarts silt paper ground, marked discarded in the Dev Log.
- The A'jol kraft willow placement, marked test only.
- The Great Bellows furnace for Last Wick, which is still concept art.

## Changed while merging
- The art is on by default. It used to need about 60 URL flags. `?fieldArt=0` turns it off, and any single flag can still be set by hand. The switch is `assets/field-art-flags.js`.
- Phones and touch screens get painted river water in place of the mirrored river. `?fieldReflectiveWater=1` forces the mirror.
- The keeper room steps down from Pass 46 to V3 to V1 if a model fails. The stool, waders, bucket and sandbags have collision.
- The Pump House 03 receiver switches on and off. It does not touch quests, gear or saves and starts off on every visit.

## Revision 2
- The Pump House night shift log is now ImageGen art. The typeset sheet and the lines drawn over it are gone.

## Player text
Approved by Rob on 2026-12-23: the receiver prompts and two messages, and the night shift log, including Nell and Pip.
Still needs approval: all Last Wick lines, as listed in LAST_WICK_REFUGE_NOTES.md.

## Apply
From a clone of browncraft-playtest:

    git fetch /path/to/Browncraft-Field-Sites-Merged-2026-12-23-r2.bundle staging/field-sites-merged:staging/field-sites-merged
    git switch staging/field-sites-merged
    npm install
    npm test
