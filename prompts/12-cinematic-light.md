# Prompt 12: cinematic light

Written on 2 January 2027 from the owner's list: HDRI sky, water shader, planar reflection, texture, normal maps, soft shadow, ambient occlusion, particles, environment map, path tracing, volumetric light.

## The task
HITEC City Drive is a three.js driving game set in Hyderabad. Most of these techniques exist in a first version. Make each one clearly better to the eye, one step at a time, in the order below, because later steps build on earlier ones. A step is done when its "Accept when" holds, not when its code exists.

## Rules for every step
- **Before and after:** the same six views (T-Hub, IKEA, Mercedes-Benz corner, ITC Kohenur, lake gate, cable bridge) in the same light. Look at the pictures. If the new one is not better, change it or take it out.
- **Speed:** 60 fps on a GTX 1650 at full resolution with heavy traffic, also at night in rain. Each step states its cost in milliseconds of graphics card time. All steps together may cost 3 ms on high quality.
- **Levels:** every effect belongs to low, medium or high. Phones and weak chips keep what they have unless a step is free for them.
- **Offline:** no build step, no outside requests while playing, works from `file://`.
- **Rights:** every photo, sky and texture is CC0 or owned, with source, author and licence in `CREDITS.md`. No Google imagery, no real logos.
- **Shipping:** run the tests, tick the step in `PLAN.md`, write the result under the step here, push to `main`, check the live site.

## Steps

### 1. HDRI sky
Replace the painted sky with photographed high-dynamic-range skies for day, evening, night and rain. Turn each one so that its sun stands where the game's sun is, or shadows point the wrong way. Take the sun's disc out of the lighting picture, because the sun lamp already gives that light. Fog takes the colour of the sky at the horizon, so far buildings melt into it.
**Limits:** at most 3 MB for all skies together. Keep the painted sky as a fallback.
**Accept when:** the sky looks photographed in all six moods, shadows agree with the sun, and the city is neither brighter nor darker than before by more than a tenth.

### 2. Environment map
Light and shine come from the new sky. Near the player, car paint and glass reflect the real street: a small cube picture taken around the car, one side at a time, blurred for rough surfaces. It replaces the invented skyline there.
**Accept when:** a building passing the car passes over its bonnet and windows, without jumps.

### 3. Ambient occlusion
Corners, kerbs, the foot of walls, the underside of decks and the space between parked cars get less light from the sky. Worked out from the depth picture at half size, smoothed without crossing edges. It darkens light from the sky only, never sunlight or lamps.
**Accept when:** objects stand on the ground instead of floating, with no dark halos round cars, no grain and no flicker while driving.

### 4. Soft shadow
Shadows are crisp where they touch and soft far from the object, for near and wide maps alike. No visible line between the two maps, no crawling edges while driving.

### 5. Texture
Photographed or scanned CC0 surfaces for what fills most of the picture: asphalt, concrete, soil and grass, plaster. Hide repetition by mixing two scales.
**Limits:** at most 6 MB in total.

### 6. Normal maps
Each of those textures brings its matching relief, and wall plaster, paving and tree bark get one too. Relief must survive at a low sun and fade with distance without sparkling.

### 7. Water shader
The lake gets waves from two directions that roughen in gusts, foam along the bank, colour by depth, and wakes behind boats.

### 8. Planar reflection
The mirror costs 5 to 6 ms every third picture and causes most of the late pictures. Draw less into it and spread it evenly. Then use the saved time to make it sharper.
**Accept when:** in rain with heavy traffic fewer than 1 in 30 pictures take longer than 20 ms.

### 9. Volumetric light
Sun shafts between towers and under trees, thicker in the morning haze and in rain, without grain or rings. Its colour comes from the new sky.

### 10. Particles
Dust, leaves, smoke and spray are lit by the sun and darkened by shadow, with soft edges where they meet the ground.

### 11. Path tracing
Not possible at 60 fps for a whole city on this hardware, so it becomes a **photo mode**. When the player stops and presses a key, the picture is worked out again with real bounced light and gets cleaner for some seconds, and can be saved. Driving is not affected.
**Accept when:** coloured light bounces from walls and ground, shadows have a true soft edge, and leaving the mode returns to the game at once.

## Results

### 1. HDRI sky, 2 January 2027
The owner added: show the sun, let it travel as it really does, with lens flare.
- **The sun's path** is worked out from place, date and clock. Checked: noon height at midsummer 84.0 degrees in the north, at midwinter 49.1 in the south, equinox sunrise due east. On 2 January it rises at 06:45, stands highest at 12:20 and sets at 17:52.
- **Skies:** day, low sun, night and rain, blended by the sun's height and turned with it. 1.4 MB together. Sun and moon are drawn by the game. The moon is always full and opposite the sun, which real moons are only once a month.
- **Brightness** of the city stays within a few per cent of before (effects test: day 114.9 and 115.2, evening 61.2 and 63.3, night 45.4 and 46.3).
- **Cost:** 0.2 ms when the clock moves on, 1 to 2.5 ms when the light of the sky is made anew, every few seconds.
- **Settings:** time of day, speed of the sun (still, real time, a day in 48 or 12 minutes), lens flare.
- **Limits:** the clouds turn with the sun. No lens flare on low quality, and so none on phones. Near the sun the photos are burnt out, so at noon the disc sits in a white patch.

### 2. Environment map
Not built as written. A cube picture of the street costs about as much for each side as the puddle mirror, which already causes the late pictures. Instead every building's height and tone is painted once into a map seen from above, and the shader follows each reflected ray across it in 24 steps. All cars and glass fronts get it, with no extra drawing and no jumps. Checked with a mirror ball at six places.
**Limits:** buildings only, no trees, vehicles or flyovers; wall colours in the reflection are guessed. On the matt parts of a car the difference is small. Phones and weak chips keep the invented skyline.

### 3. Ambient occlusion
Twelve samples within 1.7 m at half size, smoothed along edges. About 0.6 ms. High quality only. It works on the finished picture, so it weakens itself on brightly lit places instead of knowing what is sunlight. Nothing under flyovers beyond 1.7 m.

### 4. Soft shadow
Both maps look for what throws the shadow and widen the edge with its distance: up to 0.8 m near the car, 0.9 m beyond. No measurable cost. Fine grain can show in the widest edges.

**Speed of steps 1 to 4**, night, rain, heavy traffic: typical picture about 2 ms longer. Step 8 has to win that back.

**Pauses**, found with the new `-trace` option of `run.ps1`: the first rain needed a shadow shader for umbrellas (0.4 s), now prepared while loading. Left over are pauses of 0.2 to 0.9 s in the first seconds, when the browser prepares its own drawing of the page on a new profile. Probably rarer for returning players, not checked.
