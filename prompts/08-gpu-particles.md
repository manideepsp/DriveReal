# Step 8: Rain and GPU particles

**Goal:** the street is alive: rain that catches the lamplight, spray behind wheels, water thrown up in puddles, exhaust smoke, dust off the road, steam at tea stalls, falling leaves.

**Problem now:** raindrops are lines one pixel wide, all equally bright, whether under a lamp or in the dark. Spray is moved by the processor every frame and hardly shows. In dry weather nothing flies at all.

**Build**
1. **One particle system on the graphics card.** A particle is written once, when it is born: place, speed, time, life, size, kind. The shader works out its whole flight from that. The processor does nothing for it afterwards. One draw call for all kinds.
2. **Kinds:** spray, thrown drops (streaks that fall), exhaust of autos, buses and vans, dust off the road, tyre smoke in slides and hard braking, sparks on a crash, steam at tea stalls, leaves under trees.
3. **Lighting:** particles and raindrops are lit by the street lamps (lamp map) and the player's headlights.
4. **Rain:** streaks with a real width, brighter under lamps and in the headlight beam. Splashes the same.
5. **Soft edges:** puffs fade where they meet the ground and close to the camera.
6. **Puddles:** water is thrown up where the picture really shows a puddle.

**Limits:** at most 3% slower, fewer particles on phones, no growth in memory.

**Accept when:** every kind appears only where it should, rain stays out from under flyovers, and the rain test passes.

## Result
- **Speed**, old and new version in turn at six places: rainy day 91.7 to 92.0 fps, dry night 106.4 to 109.5. No measurable cost. The processor spends about 0.01 ms a frame on all particles.
- **Right place** (`tools/tests/particles.js`): smoke only in a slide, dust only off the road, sparks only in a crash, spray and thrown drops only when moving in the rain, nothing from a parked car. The places where water is thrown up agree 100% with the puddles in the picture over a 64 m square.
- **Rounds:** the spray was far too thick at first (see `08-first-round.jpg`) and is now half as dense. Puffs were too ragged, leaves too rare.
- Rain, driving, traffic and particles tests passed with 0 errors. Switching weather and time over and over does not grow memory.
- **Known limits:** thrown drops are small and hard to see from the chase camera. Phones get about a third of the particles.