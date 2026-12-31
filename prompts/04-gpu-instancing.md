# Step 4: GPU instancing

**Goal:** more things on screen for less work. Win back the speed the first three steps used, then spend part of it on roadside life.

**Problem now:** a car 100 m away has as many triangles as one beside you. Parked motorbikes are drawn in full detail up to 240 m away. The city's concrete is one mesh, drawn whole in every pass. Open ground is bare.

**Build**
1. **Distant models:** every vehicle and person gets a second, simple instanced model, used beyond about 40 m. Wide-map shadows always use the simple ones.
2. **Parked vehicles:** the same two levels.
3. **Culling:** split city-wide meshes into tiles, so whatever is off screen costs nothing, in shadows and reflections too.
4. **Grass:** thousands of instanced tufts around the camera. Positions are worked out once per ground cell and kept. The vertex shader grows them with the grassy patches of step 2, sways them, and shrinks them away with distance. None on roads, paths, buildings or water.
5. **Phones:** fewer tufts and a shorter range.

**Limits:** no visible jump when a model changes, at most three extra draw calls for grass, no hitch while driving fast.

**Accept when:** triangles per frame fall by at least a third at the heavy places, fps returns to at least the level before step 3, no grass grows on any road, and the traffic tests still pass.

## Result
- **Triangles** in view fell by 28 to 48% at the three places counted (1.39M to 1.00M, 2.31M to 1.21M, 1.44M to 1.01M), with the grass included. So the "at least a third" goal was met at one place and just missed at the other two (28% and 30%).
- **Speed goal not met.** Average of ten heavy places: dry day 113 fps, rainy night 93. That is level with step 3 (117 and 91), not back to step 2 (130 and 100). The limit is now the script and the number of draw calls, not triangles. Single places differ by 10 to 20% between runs.
- **Grass:** about 98,000 tufts checked at 34 places, none on a road or in a building. One draw call. At 108 km/h the cells keep up (at most 3 waiting).
- **Rounds:** first tiles were too small (more draw calls, so slower) and were made larger. Grass was too regular and turned grey in rain. Palm fronds looked like planks and are now folded, arching fronds with separate leaflets.
- **Hitches:** `tools/tests/hitch.js` found a one-time stop of 307 ms when a new material first came into view. Shaders and pictures are now prepared while loading (about half a second), and the longest stop there is 39 ms.
- Traffic, metro, driving, walls, night and rain tests passed with 0 errors.