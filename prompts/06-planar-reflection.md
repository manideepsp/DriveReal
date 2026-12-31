# Step 6: Planar reflection

**Goal:** wet roads and the lake mirror the city like real water: sharp in puddles, long soft streaks on wet asphalt, almost nothing on soaked soil.

**Problem now:** at night wet ground under street lamps is a milky grey veil. By day open fields look flooded. Flyover decks reflect nothing. The lake shows only the sky. The mirror picture is drawn with everything in it, also things it can never show.

**Build**
1. **Mirror height follows the road:** at ground level it is 0, on a flyover it is the deck. Everything below the mirror is cut off with a slanted near plane. On ramps the reflection fades out, because a flat mirror cannot be right there.
2. **Wet asphalt:** reflections drawn out vertically and broken up by the surface, so lamps, signs and brake lights leave long streaks. No grey veil.
3. **Puddles:** sharp, with ripples from the drops.
4. **Soil and grass:** dark and damp, not mirrors.
5. **The lake** mirrors its banks, buildings and the bridge in all weather, bent by the waves. The mirror only runs when the lake is near.
6. **Cost:** leave out of the mirror what cannot be seen in it (ground, road marks, grass, small details). Picture size by quality level: half on high, about a third on medium, off on low.

**Limits:** no more than 5% slower in rain, nothing in dry places away from the lake.

**Accept when:** reflections line up with what they show at ground level and on a deck, the lake mirrors the shore, and the rain test passes.

## Result
- **Speed**, old and new version in turn at six places: dry day 112.4 to 112.0 fps, rainy day 85.0 to 87.9, rainy night 89.9 to 91.3. No measurable cost, although the picture in the mirror is bigger. On the lake bridge, where the mirror now also runs in dry weather, single runs gave 95 and 90 before, 91 and 97 after.
- **Right place** (`tools/tests/mirror.js`): points at three distances and heights fall on their reflection exactly, on the road and on a deck 7 m up. In dry weather the mirror runs at 1 of the 10 places tested, the lake bridge.
- **Rounds:** the lake mirror first also ran at Mindspace, 230 m from the water, so it now needs water in front and within 170 m. Waves scattered the picture too much close to the water and are now calmer with distance.
- Mirror, night, rain and effects tests passed with 0 errors.
- **Known limits:** there is one mirror, so on a wet bridge deck the deck has it and the lake below shows only the sky. On ramps the reflection fades out.