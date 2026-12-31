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