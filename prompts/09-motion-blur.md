# Step 9: Motion blur

**Goal:** speed that looks like film: what moves across the picture smears along its own path, what keeps pace with the camera stays sharp.

**Problem now:** the blur treats the whole city as standing still. An auto keeping pace beside you is smeared, one coming towards you is not smeared enough. Outlines of moving things stay hard, because the blur cannot reach past them. Wheels show frozen spokes at speed.

**Build**
1. **A picture of speeds** at half size: for every point, how far it moved on the screen since the last frame, from the camera's movement and the depth.
2. **Vehicles have their own movement:** the player's car and the eleven nearest vehicles are boxes in that picture, each with its own speed.
3. **Blur past the outline:** the largest speed of each neighbourhood is spread around it, and every sample is weighed by depth and by its own speed, so a fast thing smears over a still background, but a still thing in front is not smeared by what passes behind it.
4. **Wheels** of the player's car turn into a spinning disc at speed.
5. **Shutter** of 1/80 s whatever the frame rate, no blur after a jump of the camera or in the pause menu.

**Limits:** at most 4% slower. Only on high quality.

**Accept when:** a vehicle at the player's speed is as sharp as when standing, a crossing vehicle is smeared along its path, the player's car stays sharp, and the effects test passes.

## Result
- **Speed**, old and new version in turn at six places: day 111.1 to 112.0 fps, rainy night 93.1 to 94.2. No measurable cost.
- **Each vehicle by its own movement** (`tools/tests/blur.js`, pictures in `09-vehicles.jpg`), player at 72 km/h, fine detail on an auto beside the car: 11.0 when it keeps pace, 8.8 when it stands, 11.6 with nothing moving. The kerb drops from 10.4 to 6.1. The player's car keeps its detail (3.1 in all cases).
- **Rounds:** the vehicle boxes first used the simulated place instead of the drawn one, which lags a little behind, so the wrong points were treated as moving. They now use the drawn place and its real movement.
- Effects, night and traffic tests passed with 0 errors.
- **Known limits:** metro trains, people and the wheels of other vehicles do not have a movement of their own in the blur.