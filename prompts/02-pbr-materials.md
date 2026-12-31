# Step 2: PBR materials

**Goal:** you can tell what a thing is made of by how it takes the light: asphalt, dusty soil, plaster, cast concrete, car paint, rubber, chrome, glass.

**Problem now:** the whole of a traffic vehicle has one roughness, so tyres shine like paint. Ground textures repeat visibly and look blurred close up. Walls are evenly clean from top to bottom. Glass and paint reflect an empty sky, as if there were no city around them. Fine relief sparkles while driving.

**Build**
1. **Vehicles:** roughness and metalness per part, stored in the vertices, so one material still draws every part: glossy paint, matt rubber, bright metal, smooth glass, cloth, skin. Parked vehicles share it.
2. **Asphalt:** finer stone, worn and tarred patches and stains that never repeat, with roughness changing along with colour.
3. **Ground:** soil with pebbles and dry stalks, mixed with grass by world position.
4. **Walls and concrete:** slow colour change over metres, dust splashed up at the foot, streaks running down.
5. **City in the reflections:** glass, paint and chrome reflect a rough skyline and ground below the sky. It is worked out in the shader and is not a real mirror (step 6 covers mirrors).
6. **Player's car:** fine metallic flakes, and road dust low on the body.
7. **Steady highlights:** roughness grows where the relief is finer than a pixel.

**Limits:** no new texture lookups on walls or roads, no extra draw calls, and no colour change that hides the photo-matched building colours.

**Accept when:** the pictures show clearly different materials by day, evening and in rain, the night test passes, and fps drops less than 8% at any heavy place.

## Result
- Rounds: first build; then calmer paint flakes, a lake with waves (it had shown ghost buildings), finer ashoka leaves, and lamps on traffic cars that no longer sink into the body.
- Pictures: `02-before.jpg`, `02-first-round.jpg`, `02-after.jpg` in `screenshots/steps/`.
- Speed: ten heavy places, single runs. Average unchanged on a dry day and about 1% lower on a rainy night; lowest 81 and, on a repeat, 78 fps. Single places move by 10 to 20% from run to run.
- Night and rain tests passed, with no growth in textures.