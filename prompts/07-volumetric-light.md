# Step 7: Volumetric light

**Goal:** the air itself catches light. Hyderabad's air has dust in it, and in the monsoon it is full of water.

**Problem now:** lamps and headlights light the surfaces, but the air between is perfectly clear. The low evening sun gives no shafts between buildings, pillars and trees.

**Build**
1. **One pass for all light in the air**, at a third of the screen size: walk along each line of sight in a few steps, add up the light that reaches each point, then smooth it without bleeding over edges.
2. **Sun shafts:** each step asks the existing wide sun shadow map whether it is in the sun. Strongest looking towards the sun, warm in the evening, faint at noon, none under rain clouds.
3. **Street lamps:** cones under the lamps, worked out from the lamp map that already exists, so thousands of lamps cost one lookup.
4. **Headlights:** beams of the player and of the six nearest vehicles, brighter when they come towards you.
5. **Weather:** thin in dry air, two to three times as thick in rain, thicker near the ground.

**Limits:** at most 5% slower on high. Fewer steps and a smaller picture on medium, off on low (phones). No flicker, no light leaking over the outline of near things.

**Accept when:** cones sit under the lamps and beams start at the headlamps, the scene does not turn grey, and the effects, night and rain tests pass.

## Result
- **Speed**, old and new version in turn at six places: rainy night 91.1 to 93.8 fps, evening 101.3 to 103.9. No measurable cost. (Measured before the rain air was made thinner, which changes no work.)
- **Flicker** (`tools/tests/volume.js`), slow drive on a rainy night: 3.248 without, 2.732 with. In the evening and on a dry night it was not higher either.
- **Brightness** in the middle of the picture on a rainy night: 96.6 without, 126.8 with. The first setting raised it to 138.6 and looked grey.
- **Rounds:** cones taken from the lamp map ran together into walls of fog, so the 20 nearest lamps are now summed exactly and the map gives only a faint haze. The evening sky was washed out. Distant wires looked dashed. Both are fixed.
- Night, rain and effects tests passed with 0 errors. Medium uses 10 steps instead of 18 and a smaller picture. Low (phones) has none.