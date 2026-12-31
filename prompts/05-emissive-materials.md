# Step 5: Emissive materials

**Goal:** everything that gives light in the city should look like a lamp, a lit room or a lit sign, not a white ball or a flat coloured rectangle.

**Problem now:** headlamps are large flat white discs. The lamp glass on vehicles does not glow, only a sprite in front of it does. By day the car's headlamps are white boxes. Lit windows are one flat colour. Shop boards turn black at night. No vehicle ever indicates.

**Build**
1. **Vehicle lamps:** head, tail, brake and indicator lamps glow in the vehicle's own material, one number per vehicle says which are on. Indicators blink before a turn or a lane change, and all four after a knock. Motorbikes ride with the headlamp on by day, as in India.
2. **Player's car:** a real lamp unit with two projectors and a daytime strip, indicators, reversing lamps, a lit instrument panel, and red light on the road behind when braking.
3. **Glow:** a small bright core with a faint halo that depends on the viewing angle and on rain. Dazzling only from the front.
4. **Windows:** behind each lit pane near the camera is a room with depth: floor, ceiling lamp, back wall, furniture, curtains. It is worked out in the shader, with no extra triangles. Far windows fade to the flat colour.
5. **Signs and signals:** shop boards are light boxes, small shops have a lamp inside, traffic lights are brighter than the scene so that they bloom.
6. **Road marks** throw headlamp light back.

**Limits:** no new light sources in the renderer, at most 5% slower at night, nothing slower by day.

**Accept when:** the lamps look right near and far, indicators match the turn taken, rooms shift correctly as you drive past, and the night and traffic tests pass.

## Result
- **Speed**, old and new version run in turn (old, new, new, old) at six places: day 115 to 109 fps, night 98 to 104. Runs of the same version differ by about as much, so there is no clear cost. By day it may be up to 5% slower, although nothing new is meant to run then.
- **Indicators** (`tools/tests/lamps.js`): of 148 turns driven, 147 were indicated on the right side. The one mismatch was a U-turn of about 180 degrees, where the measured angle does not say which way it went.
- **Rounds:** glows first sat beside the lamps, so each vehicle now has its own lamp positions. Tail lamps were washed out and got a dark surround and a purer red. Walls and vehicles beside street lamps were too bright and are now lit less from the side.
- Night, rain and traffic tests passed with 0 errors. In the bump test one case (a motorbike hit from the side) does not register as a hit; step 4 behaves the same.
- Still to improve in step 6: wet ground at night looks milky under street lamps.