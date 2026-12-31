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