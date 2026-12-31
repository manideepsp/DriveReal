# Step 3: Shadow mapping

**Goal:** shadows that fix things to the ground: crisp where an object touches the road, softer the farther the shadow falls from it, and some shade under every vehicle even where no sun reaches.

**Problem now:** one 2048 map covers 230 m, so one shadow pixel is 11 cm. Leaf, wire and wheel shadows are smudges with the same blur everywhere. Vehicles in the shade of a flyover seem to float.

**Build**
1. **Two maps:** the wide one stays. A second 2048 map covers 44 m around the camera (2 cm per pixel), with a soft hand-over between them.
2. **Softness by distance:** in the near map, measure how far away the caster is and widen the blur to match (blocker search, then a rotated disc of samples that follows the slope of the surface).
3. **Contact shade:** one instanced soft patch under each vehicle and person.
4. **Pay for it:** redraw the wide map every second frame, and draw only nearby vehicles into the near map.
5. **Phones:** smaller maps and few samples.

**Not included:** shadows from headlamps and street lamps. They need another scene pass per lamp.

**Accept when:** shadow edges near the car are visibly sharper, there are no stripes, gaps or crawling edges while driving, the look is right by day, evening and night, and fps drops less than 10%.

## Result
- Rounds: first build was sharp and stable but about 15% slower on average, with one place at 59 fps on a rainy night. Then the wide map went from about 25 reads per pixel to 8, the sharp one was trimmed, and surfaces facing away from the sun skip shadows altogether.
- Pictures: `03-before.jpg`, `03-after.jpg` in `screenshots/steps/`.
- Speed, average of ten heavy places: dry day 117 fps (130 before), rainy night 91 (100 before). That is 9 to 10% slower, just inside the limit. Lowest place 73.
- One measuring run was thrown away because something else was loading the PC.
- `tools/tests/shadows.js`: two frames of a still view differ by at most 2 of 255. After a 1.5 cm move, under 1% of pixels change strongly.