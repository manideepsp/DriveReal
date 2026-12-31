# Step 1: Procedural modelling

**Goal:** nothing near the camera may look like a box, a flat extrusion or a faceted lump. All shapes are made in code, with no model files.

**Problem now:** the player's car is a side view stretched sideways. Trees and shrubs are green polyhedra with green trunks. Traffic cars have flat sides. People and riders are made of square bars.

**Build** (`js/shapes.js`, shared by the car, traffic, street and plants)
1. **Cars:** a lofted body. Cross-sections with a sill, bulging doors, a shoulder line and a crowned bonnet follow curves along the length. Front and rear are curved in plan with rounded corners and a bumper. Wheel arches are cut into the sides with a small flare. The cabin has a sloped windscreen, side windows, pillars and a crowned roof as separate parts. Add lamps that wrap round the corners, grille, mirrors, door gaps, handles and number plates. Invented shapes, no badges.
2. **Player's car:** the same body in finer detail, with seats, dashboard, steering wheel and driver behind the glass, and lathe-turned tyres with alloy wheels and brake discs.
3. **Traffic:** hatchback, saloon and SUV from the same function with fewer pieces. Rounded auto-rickshaw, bus and van. Motorbikes with round tyres, mudguards, tank, engine and exhaust.
4. **People and riders:** rounded, tapered limbs, shoulders, neck, hair, hands and shoes.
5. **Trees:** trunk with branches, and a crown of leaf cards whose normals point outwards, so light falls softly. Kinds seen in Hyderabad: neem, rain tree, ashoka and coconut palm. Neighbouring trees are mostly of one kind. A two-card picture stands in for far trees. Leaves move a little in the wind.
6. **Shrubs:** every green lump in the landmark files becomes a leafy shrub of the same size and colour, without editing each file.

**Limits:** traffic car under 3,000 triangles, near tree under 500, far tree 4. Sizes used for collisions do not change. Trees and buildings stay where they are.

**Accept when:** before and after pictures from the same places show the change clearly, driving, traffic and wall tests pass, there are no console errors, and fps stays above 60 at every place on the GTX 1650 with all effects.

## Result
- Rounds: first build; then the roof patch, bumper gap, pale leaves and auto-rickshaw nose; then the cabin interior, wheel arches, lamps and plates.
- Pictures: `screenshots/steps/01-before.jpg` and `01-after.jpg` (not all the views are the same).
- Triangles: cars about 4,150, motorbikes 3,000 to 4,200, auto 3,500, bus 3,650. That is over the 3,000 limit set above. Speed did not suffer, and step 4 adds simpler models for distant traffic.
- Speed at the ten heaviest places, high quality, heavy traffic: 82 to 164 fps on a dry day, 82 to 126 fps on a rainy night.
- Driving, traffic, wall and metro tests passed.