# Plan: realistic HITEC City

Branch: `realistic`. An item is ticked only after its checks pass.

**For every item:** test it, check fps on the GTX 1650 (target 60), save a screenshot in `screenshots/`, tick it here, commit. The game must keep working offline.

## Starting point

| | Buildings | Share of 9,608 |
|---|---|---|
| Real position and footprint (OpenStreetMap) | 9,608 | 100% |
| Height tagged in OpenStreetMap | 5 | 0.05% |
| Only a floor count tagged in OpenStreetMap | 142 | 1.5% |
| Height guessed by the game | 9,461 | 98.5% |

**No percentage target.** The first target of 60% was dropped on 30 December 2026 because open data cannot reach it (see the result below). The accuracy rules stay.

### What counts as matched

| Status | Rule |
|---|---|
| Photo-matched | Modelled individually from openly licensed photos, and passed a separate review against them. The height source is still recorded; a height guessed from photos is labelled as such. |
| Data-matched | Real footprint, plus a height from OpenStreetMap or an open height dataset that passes the quality checks in A3. |
| Low confidence | Satellite height from 2022 where 2023 disagrees. Used because it beats the guess, shown separately, **never counted as matched**. |
| Guessed | Everything else, including buildings where the dataset has no usable value. |

- Satellite heights are model estimates, not surveys. They count as data-matched, but the source and expected error are recorded.
- Mapped floor counts are real, but turning them into metres assumes a floor height. They are recorded as `osm-levels` and reported on their own line.
- Each building counts once. Facade style is generated, so it never makes a building matched.
- The rules are not loosened to raise the figure.

## Current work order (user's decisions, 30 December 2026)

Do these in order and commit after each one. **Do not start stage 2 until the user says so.**

- [x] 1. Qualcomm: replaced by a plain unnamed building, counted as "guessed". The old model stays in `js/landmarks/qualcomm.js` but is not loaded.
- [x] 2. Cognine lane. Use the free photos that show the lane. Model Cognine's building and Sree Lakshmi Heaven's Woman's Hostel (near Metro Pillar C-1728) with their real names in plain lettering. Add generic eateries, stalls, parked bikes and wires. List what is guessed. Add a key that jumps to the lane.
- [x] 3. Processor load: profile it and fix the biggest costs. Target 60 fps at all test places with the browser and editor open. Report before and after.
- [x] 4. (approved by the user; now on all 9,518 ordinary buildings) Facades: tell the user whether the new styles are on all generic buildings. If not, show 4 street-level screenshots and **stop for approval**.
- [x] 5. (done: T-Hub, the Mindspace gate, T-Works and Sattva Knowledge City. The user chose the last two because no open photo shows the outside of The Westin, Cognizant or Hard Rock Cafe.) After that approval, model 4 more landmarks with usable photos, chosen from T-Hub, The Westin, Cognizant, Hard Rock Cafe and the Mindspace gate. Then stage 1 is finished.

Results of item 3 on the GTX 1650, old and new version run one after the other with the browser and editor open: HITEC City 48 to 89 fps, Ayyappa Society 58 to 90, facade street 2 42 to 72, IKEA 39 to 75. Other places: 60 or more, except single low readings at Inorbit Mall (38) and a view beside Mindspace Social (58) that were 61-85 when repeated. Main fixes: simple trees and no small props far away, 5,000 fixed objects no longer updated every frame, fewer and larger batches, small details cast shadows only nearby.

Item 4: 434 of 9,605 drawn buildings have the new facades. A test copy with them on 9,518 buildings ran at 78-84 fps where the current version ran at 70-90, and took about 1.3 to 2 s longer to load.

Progress so far: seven landmarks committed in `04310a9`; all 12 driving tests ran without errors on that version. The facade styles now cover all 9,518 ordinary buildings: 127-246 fps at ten places with the computer otherwise quiet, all 12 driving tests without errors.
## Stage 1: Buildings

### A. Data match
- [x] A1. Check Open Buildings 2.5D Temporal for this map: coverage, latest year, licence, height error, and whether it downloads without an account
- [x] A2. (results under "Other height data" below; Open Buildings first, then mapped floors and tags) Check other open height data the same way (GlobalBuildingAtlas first, then GHSL and others) and choose the order of preference
- [x] A3. Set quality checks: minimum footprint overlap, plausible height range, agreement between datasets, and comparison with buildings of known height
- [x] A4. Write `tools/build-heights.ps1` to make `data/heights.js`, with height, source, year and confidence for each building
- [x] A5. Use the real heights in the game, and update collisions, roof signs and landmark surroundings to match
- [ ] A6. Refresh type and name from OpenStreetMap where mapped
- [x] A7. Write `data/SOURCES.md` with licences and attribution, and add the credits to the game
- [x] A8. Report the matched percentage by source

#### Result: 49.1%, short of the 60% target

4,719 of 9,613 buildings in the map data have a usable height; 60% would be 5,768. The game uses these heights. It draws 9,608 of the buildings, of which 4,717 (49.1%) are matched; the B key shows this. Speed on the GTX 1650 with the new heights: 84-107 fps at ten places.

| Source | Buildings | Share |
|---|---|---|
| Open Buildings 2.5D Temporal 2023 (satellite estimate, CC BY 4.0 / ODbL) | 4,572 | 47.6% |
| OpenStreetMap floor count, metres assumed | 142 | 1.5% |
| OpenStreetMap height tag | 5 | 0.1% |
| Guessed | 4,894 | 50.9% |

Accuracy: for the 79 buildings that pass every check and have a mapped floor count, the median difference is about 3 m (18%), and one in five is off by more than 8.7 m. This assumes 3.4 m a floor, so it is a rough check.

First check failed by each guessed building: footprint under 48 m2 2,089; under half the footprint seen as a building 1,474; 2022 and 2023 disagree 1,247; type (roof, station, construction) 56; uneven height 25; out of range 3.

The checks stay as they are. Dropping the 2022/2023 agreement check would add at most 1,275 buildings and pass 60%, but where floors are mapped, buildings failing only that check are off by a median of 32% (28 buildings) against 18%.

Other height data:
- 3D-GloBFP: downloaded and rejected. Almost no relation to mapped floors (r = 0.12, against 0.93 for Open Buildings on the same 89 buildings). Its data files also carry no licence on Figshare, although the Zenodo record says CC BY 4.0.
- Microsoft building footprints: no heights in this area.
- GlobalBuildingAtlas: not used, heights are CC BY-NC.
- OpenStreetMap on 29 December 2026: 161 buildings with a height or floor count, against 147 in this map, so refreshing it (A6) adds about 14.
- GHSL: not downloaded, but shown to be no help. Its finest height grid has 100 m cells, and only 46 guessed buildings cover even a quarter of one.

**60% is out of reach with every source combined.** 1,048 more buildings are needed. Photos could add at most 791 (all buildings with 3 or more Mapillary images from 2 or more sides, counting ones that are already matched), GHSL at most 46 and an OpenStreetMap refresh about 14: 851 in total, or about 58%.

### A+. Low-confidence heights
- [x] Test the satellite heights where 2022 and 2023 disagree, and use them if they beat the guesses

| On 25 buildings with a mapped floor count where the years differ | Average error | Closer than the guess |
|---|---|---|
| Game's guess | 5.5 m | |
| 2022 estimate | 3.4 m | 15 of 25 |
| 2023 estimate | 6.4 m | 10 of 25 |

The 2022 estimate is used. It also wins if a floor is taken as 3.0 m or 3.8 m instead of 3.4 m, but 25 buildings are too few to be sure (97.5% range of the gain: -0.4 to 4.8 m), and it was chosen after seeing both years. Buildings the 2022 data does not show at all keep the guess.

### B. Facades
Order: the streets around the start point first, then stop for approval before the rest of the map.
At least 8 Hyderabad styles for each type, with varied colours, chosen by building type and height.
**Approved by the user on 30 December 2026 and used on all 9,518 ordinary buildings.** The styles are built in `js/facades.js`, first tried on 434 buildings within 700 m of the start point: 9 office, 8 apartment, 8 hostel, 8 shop and 8 house styles, all of them in use. Speed on the GTX 1650: 83-109 fps at eight places. Screenshots: `screenshots/facades-1` to `facades-4`. Which building gets which kind is a guess from its size, floors, mapped type and street, not real data.

- [x] B1. Facade system: shared texture sheets, instanced details, near / middle / far levels of detail
- [x] B2. Glass offices (8+)
- [x] B3. Apartment blocks (8+)
- [x] B4. Hostels (8+)
- [x] B5. Small shop buildings (8+)
- [x] B6. Independent houses (8+)
- [x] B7. Balconies, water tanks, stair heads and other rooftop details
- [x] B8. Shopfronts, using real names only where OpenStreetMap has them, otherwise blank signs

### C. Landmarks
- [ ] C1. Split `js/landmarks.js` into one file per landmark in `js/landmarks/`, so work can run in parallel
- [ ] C2. Search Wikimedia Commons and Mapillary for every named or large building; list photo counts and licences in `reference/INDEX.md`
  - Mapillary counted. Still to do: look at the images, and match the Commons files to buildings
- [ ] C3. Decide which buildings have enough photos (at least 3 usable, showing 2 or more sides), sort largest first, and add one checkbox for each below
- [x] C4. Separate review of the six existing landmarks, then fix the biggest differences. All six passed on 30 December 2026; photo and game side by side in `screenshots/compare-*.jpg`, guesses listed in each `reference/*/SOURCES.md`
  - [x] Cyber Towers
  - [x] Cyber Gateway (only 3 photos; the place of the entrance canopy is a guess)
  - [x] Durgam Cheruvu cable bridge (not a building, so not in the percentages)
  - [x] Inorbit Mall
  - [x] HITEC City metro station
  - [x] Shilparamam entrance (not in the building data, so not in the percentages)
- [ ] C5. Model each new landmark: build, separate review, fix, commit. The user's preference: model as many real buildings as possible from Mapillary photos. A box is ticked only after the review passes and the tests and fps are checked.
  - [x] IKEA: built, review passed, tested
  - [x] Mindspace Social and its junction: built, review passed, tested
  - [x] Mercedes-Benz showroom, Madhapur: built, review passed, tested
  - Qualcomm (Mindspace Building 7): demolished, so taken out of the game on 30 December 2026
  - [x] ITC Kohenur: built, review passed, tested
    - [ ] Smaller review points: hall and canopy glass off the drives, glass edges, base under the name wall, parapet posts, name stone, gate shape, paler rails
  - [x] My Home Bhooja: built, review passed after one last beam fix, tested
  - Fps on the GTX 1650 (30 December 2026, 1896 x 954, computer idle): IKEA 80 to 87, Mindspace Social 126, Qualcomm 96, ITC Kohenur 155, the same as the version before these landmarks. With a browser and an editor also busy, both versions fall to between 46 and 57 at IKEA and Inorbit Mall.
  - [x] Cut the processor work per frame, so busy views stay above 60 while other programs run (IKEA view: 1,241 draw calls before, 461 after)
  - [x] Mindspace gate: built from one photo, review passed, tested
  - [ ] Mindspace road and the other Mindspace buildings
  - [x] Cognine Technologies lane: built. The look of Cognine and of the hostel is guessed (no free photo). A.C.K Bhavan, the white block, the blue block and the corner shops at the lane mouth passed a photo review; the mauve block did not, because its mapped outline is too narrow. The map link on its own contact page puts 207 Kavuri Hills Phase 2 Rd at 17.43801, 78.39414, inside building row 2611 (game position 1074, 893; height 16.8 m from satellite data). This is the position of the address, so the building still needs confirming. No open photo found so far shows it clearly.
  - [x] Red faceted building on Kavuri Hills Road, at the junction about 100 m west of there: built from Commons 'Kavuri Hills Road (48229).jpg' (Syced, CC0) and Mapillary 291432626039875 (gunmac, CC BY-SA 4.0), review passed, tested. Name not known, so none is shown.
  - [x] T-Hub: built from two photos, review passed, tested
  - [x] T-Works: built from one photo, review passed, tested
  - [x] Sattva Knowledge City: slab and C-shaped building, built from two photos, review passed, tested. The C-shaped building's 70 m height is estimated from the photos.
  - [ ] The Westin ("eastern hotel" is taken to mean this): open photos show only its rooms, lobby, pool and views out
  - [ ] Cognizant Technologies: no usable open photo found
  - [x] Cafe Niloufer: built, review passed, tested
  - [x] Hard Rock Cafe, in Sattva Knowledge City (not in OpenStreetMap; one listing shows it as closed). See 11.11
  - (list added by C3)

### D. Debug view
- [x] D1. Key that colours buildings as photo-matched, data-matched or guessed, with a legend
- [x] D2. Live percentages and counts, plus the height source of the building in front of the car
- [ ] D3. Automatic check that no guessed height is counted as matched and every shown name exists in OpenStreetMap
  - Checked by hand so far: no guessed height is counted as matched. Two landmark names, Cyber Towers and Cyber Gateway, come from their photo sources, not from an OpenStreetMap building name.

#### Stage 1 clean-up (30 December 2026)

The six older landmarks and the red building on Kavuri Hills Road each passed a separate review; all 12 driving tests ran without errors. Speed on the GTX 1650 at 1896 x 954 with resolution locked at 100% and the browser and editor open:

| Place | fps | Place | fps |
|---|---|---|---|
| HITEC City start | 99 | Mindspace Social | 104 |
| Mindspace flyover | 116 | Mercedes-Benz | 95 |
| Ayyappa Society | 101 | Cafe Niloufer | 113 |
| Durgam Cheruvu bridge road | 105 | ITC Kohenur | 108 |
| Facade streets 1 to 4 | 116, 95, 114, 110 | My Home Bhooja | 154 |
| Cyber Towers | 111 | Cognine lane | 137 |
| Cyber Gateway | 57, then 77, 86, 88 | Sree Lakshmi hostel | 124 |
| Cable bridge | 80, then 88, 84 | T-Hub | 105 |
| Metro station | 108 | Mindspace gate | 131 |
| Inorbit Mall | 101 | T-Works | 130 |
| Shilparamam | 114 | Knowledge City | 143 |
| IKEA | 107 | Red building | 145 |

**Stage 1 ends with item 5 of the current work order** (user's decision, 30 December 2026). Boxes still open above are leftovers, not finished work.

## Stage 2: Street life
Finished on 30 December 2026. Traffic, pedestrians and collisions are in `js/traffic.js`; stalls, parked bikes, poles and wires in `js/street.js`. Built on HITEC City Road first (commit `6c1b551`), then citywide.
- [x] 2.1. Moving traffic that keeps left, follows lanes and avoids the player: cars, vans and buses
- [x] 2.2. Moving autos
- [x] 2.3. Moving motorbikes and scooters with riders
- [x] 2.4. Junction behaviour, queues and collisions with the player
- [x] 2.5. More varied stalls and parked bikes, with customers; people walk on the pavements
- [x] 2.6. More varied overhead wires and poles

**Traffic key:** T switches traffic off, light (up to 55 vehicles) and heavy (up to 175, the default). Vehicles exist only within about 300 m of the player. About half are two-wheelers and a fifth autos. All designs are generic, with no brand names.

**How it works:** every road direction is checked every 3 m for walls, piers and flyover ramps, and vehicles only use the clear part. Approaches to a junction take turns; there are no visible signals. A vehicle that has stood still for a long time is taken away when it is out of view or far off, so a jam cannot last.

**Known limits**
- Traffic stays off lanes the map leaves blocked or too narrow, such as Durgam Cheruvu Road where the cable bridge ramp crosses it low down, one side of Shilpa Layout Flyover, and many narrow back streets. It also stays off service roads.
- Bodies may touch by up to about 5 cm in a tight queue.
- Pedestrians step out of the car's way and are never hit. They do not cross the road.
- The driving test on the Kothaguda-Kondapur Flyover stops against the parapet part of the way along. It did the same in stage 1.

**Speed** on the GTX 1650, average fps, heavy traffic, resolution locked at 100%, browser and editor open. Stage 1 was measured again just after stage 2, one at a time. Single readings move by 20 to 50% between runs as the laptop heats up and other programs work; two earlier runs of unfinished stage 2 versions had places under 60, as did stage 1 itself.

| Place | Stage 1, no traffic | Stage 2, heavy traffic |
|---|---|---|
| HITEC City start | 74 | 81 |
| Mindspace flyover | 131 | 98 |
| Ayyappa Society | 129 | 104 |
| Durgam Cheruvu bridge road | 83 | 95 |
| Facade street 1 | 51 | 90 |
| Facade street 2 | 98 | 92 |
| Facade street 3 | 112 | 82 |
| Facade street 4 | 112 | 93 |
| Cyber Towers | 114 | 103 |
| Cyber Gateway | 123 | 94 |
| Cable bridge | 118 | 100 |
| Metro station | 115 | 101 |
| Inorbit Mall | 104 | 69 |
| Shilparamam | 122 | 128 |
| IKEA | 104 | 105 |
| Mindspace Social | 111 | 88 |
| Mercedes-Benz | 109 | 106 |
| Cafe Niloufer | 67 | 124 |
| ITC Kohenur | 79 | 127 |
| My Home Bhooja | 115 | 138 |
| Cognine lane | 106 | 79 |
| Sree Lakshmi hostel | 98 | 111 |
| T-Hub | 101 | 85 |
| Mindspace gate | 99 | 114 |
| T-Works | 50 | 65 |
| Knowledge City | 91 | 110 |
| Red building | 106 | 97 |

**Tests** are in `tools/tests/`: `run.ps1 -js <file>` runs `driving.js` (the 12 driving tests), `traffic.js` (bumps, R, the T key, a parked player, random driving in traffic), `fps.js` (the 27 places) and `soak.js` (the 10-minute drive).

**10-minute automatic drive** in heavy traffic: 3.92 km at eight places, no errors. The longest wait was 51 s; 51 stuck vehicles were taken away out of view or far off, of 3,281 created. Memory after clean-up: 449.8 MB after half a minute, 452.1 MB at the end. Half-minute fps averages: 74 to 131. Once-a-second checks saw one overlap deeper than 8 cm and one contact with a wall, pier or ramp.

A last check that refuses any move into a wall, pier or building was added after that drive and after the fps table. With it, `walls.js` made 236006 vehicle checks at the same eight places: 0 in a wall, pier or building, 7 overlaps deeper than 8 cm (deepest 0.93 m), longest wait 57 s. The four places picked for a repeat fps run (HITEC City start, Inorbit Mall, Cognine lane, T-Works) gave 88, 106, 113, 107 fps. The full 10-minute drive and all 27 places were not repeated after this change.

### Metro stations and trains
Requested by the user on 30 December 2026, built on 31 December. In `js/metro.js`; signals and crossings in `js/traffic.js`; map data in `data/metro.js`. Sources and guesses: `reference/metro/SOURCES.md`. Key **N** goes round the four stations and shows the next trains.
- [x] Madhapur, Durgam Cheruvu and Raidurg stations, to the standard of HITEC City
- [x] Stairs, lifts and entrances on both sides at all four, joined to the concourse; escalators everywhere except one side of Durgam Cheruvu, where there is no room
- [x] Dividers along the metro road, footpaths with kerbs and guard rails near the stations, 32 painted crossings, signals at the 6 mapped junctions that could be matched
- [x] Trains both ways on a fixed timetable, with smooth braking, timed stops, opening doors and a turnback at Raidurg
- [x] Traffic stops at red lights and before crossings; people cross, use the stairs, wait on the platforms, board and get off

**Checks** (`tools/tests/metro.js`): every station gets a train each way every 180 s, trains never come closer than the distance between the two tracks, no driving lane is blocked, and no main road closed to cars. One 750 m stretch is now too narrow for buses. In 180 s at the Cyber Towers junction 3 of 208 vehicles entered on red, and 1 once-a-second check found a vehicle touching someone crossing. All 12 driving tests and the traffic tests ran without errors on the final code. The fps table and the 10-minute drive are from just before the divider was carried on under the stations; it still has short gaps there. In 241,708 vehicle checks after that change nothing was in a wall, 3 touched a flyover ramp and 9 overlapped another vehicle by more than 8 cm (deepest 0.44 m).

Average fps with heavy traffic, resolution locked at 100%. The two columns come from different runs, so differences also reflect how warm and busy the laptop was.

| Place | Before the metro | With the metro |
|---|---|---|
| HITEC City start | 81 | 117 |
| Mindspace flyover | 98 | 148 |
| Ayyappa Society | 104 | 149 |
| Durgam Cheruvu bridge road | 95 | 154 |
| Facade street 1 | 90 | 155 |
| Facade street 2 | 92 | 128 |
| Facade street 3 | 82 | 161 |
| Facade street 4 | 93 | 148 |
| Cyber Towers | 103 | 145 |
| Cyber Gateway | 94 | 163 |
| Cable bridge | 100 | 158 |
| Madhapur station | - | 146 |
| Durgam Cheruvu station | - | 116 |
| Raidurg station | - | 130 |
| Metro station | 101 | 90 |
| Inorbit Mall | 69 | 109 |
| Shilparamam | 128 | 144 |
| IKEA | 105 | 124 |
| Mindspace Social | 88 | 125 |
| Mercedes-Benz | 106 | 125 |
| Cafe Niloufer | 124 | 160 |
| ITC Kohenur | 127 | 160 |
| My Home Bhooja | 138 | 144 |
| Cognine lane | 79 | 138 |
| Sree Lakshmi hostel | 111 | 127 |
| T-Hub | 85 | 105 |
| Mindspace gate | 114 | 110 |
| T-Works | 65 | 121 |
| Knowledge City | 110 | 121 |
| Red building | 97 | 118 |

**10-minute automatic drive** with the metro running and heavy traffic: 4.34 km, no errors, nothing in a wall, longest wait 36 s, 69 stuck vehicles taken away of 3,565 created, 2 overlaps deeper than 8 cm in once-a-second checks. Memory after clean-up: 477.3 MB after half a minute, 480.4 MB at the end. Half-minute fps averages: 115 to 162.

### After stage 2: traffic fixes and phones
31 December 2026.
- [x] Vehicles no longer overlap: 0 deeper than 8 cm in 242,962 checks at eight places (9 before). A blocked move is now undone exactly, and new vehicles look at ones standing crossways
- [x] Red lights: in 7 minutes at seven places no vehicle entered on red; 2 of 111 rolled a few centimetres over the line
- [x] Touch controls (`js/touch.js`): direction pad on the left, brake and accelerator on the right, menu for the rest. Shown on phones and tablets, or at the first touch
- [x] Phones get a quarter of the facade texture memory, smaller shadows, lower resolution and light traffic. Tested only with made-up touches in a phone-sized window, **not on a real phone**

## Stage 3: Night
Finished on 31 December 2026. In `js/air.js`. Key **K** (or Day / night in the touch menu) goes from day to evening to night.
- [x] 3.1. Day / evening / night switch with a night sky, stars and moonlight
- [x] 3.2. Lit windows, varied by building type
- [x] 3.3. Street lights: 8,928 lamps, including flyovers, stalls, stations and tubes under the metro line
- [x] 3.4. Headlights and tail lights for the player and traffic
- [x] 3.5. Lit signs, stalls and landmarks

**How it works:** all lamps are painted once into one map seen from above, and every material reads it, so lamps cost almost nothing per frame. Which windows are lit is random per room. Vehicle beams are drawn within 150 m and glows within 260 m.

**Limits:** lamps and beams cast no shadows, so light can pass through a wall. Where lamps stand is a guess, except that they follow the mapped main roads.

**Checks** (`tools/tests/night.js`): day looks the same after a round trip, and no textures build up over 12 switches. Fps at night in heavy traffic at ten places: 120 to 158.
## Stage 4: Rain
Finished on 31 December 2026. In `js/rain.js` and `js/air.js`. Key **U** (or Rain in the touch menu), at any time of day.
- [x] 4.1. Rain switch, falling rain and overcast sky; no drops right around the camera under a flyover or in a station
- [x] 4.2. Wet roads: darker, shinier, with smeared reflections of lamps and windows
- [x] 4.3. Puddles with reflections of the real scene and spreading rings
- [x] 4.4. Tyre spray for the player and traffic, splashes on the ground; some people carry umbrellas
- [x] 4.5. Reduced grip in the wet: from the same speed the car needs about 48% more road to stop, and slides more. Traffic drives slower

**How it works:** the scene is drawn a second time from below the road, at 40% size and on every second frame, and the wet ground shows that picture.

**Limits:** roads on flyovers reflect only the sky, not the buildings. Phones do the same everywhere, to save work. The ground under flyovers gets wet too. Where puddles lie is random.

**Checks** (`tools/tests/rain.js`): switching weather and time 22 times leaves no extra textures behind; driving, traffic and wall tests pass in the rain at night with no overlaps. Fps in rain at night with heavy traffic at ten places: 68 to 117.
## Stage 5: Camera effects
Finished on 31 December 2026. In `js/effects.js`. Key **V** (or Quality in the touch menu) goes from automatic to high, medium and low.
- [x] 5.1. Bloom: lamps, vehicle lights and glints glow
- [x] 5.2. Motion blur: the roadside streaks with speed, the player's car stays sharp
- [x] 5.3. Colour grading for each time of day, slightly darker corners, and no visible steps in the night sky
- [x] 5.4. Quality setting that turns effects down when fps drops below 60

**Levels:** high has everything, medium has no motion blur, low has no effects and no mirrored puddles. Automatic starts at high (low on phones). After about 4 seconds below 57 fps it goes one level down, and after low it lowers the resolution. It never goes back up by itself; pressing V does that. A level picked by hand is kept, but the resolution can still drop.

**Limits:** the first seconds after loading are slower while the graphics card prepares.

**Checks** (`tools/tests/effects.js`): with a computer slowed down on purpose, quality went high, medium, low, then lower resolution; one hitch of 0.4 seconds changed nothing. Fps with every effect and heavy traffic, day, all 30 places: 75 to 132. Night, ten places: 84 to 114. Rain at night, ten places: 74 to 99, except the start point, which gave 58 to 63 right after loading and 90 once warm.
## Stage 6: Interface and controls
Finished on 31 December 2026. In `css/ui.css`, `js/ui.js`, `js/touch.js` and `js/device.js`. The stages after this one are described in `PROMPT.md`.
- [x] 6.1. New look: title screen over the live city, pause menu, places, settings, controls and map, all usable with touch, mouse or keyboard
- [x] 6.2. New driving display: road name, round map, speed dial, pause and camera buttons
- [x] 6.3. Phones and tablets are recognised and play only in landscape. Held upright, the game stops and asks to be turned
- [x] 6.4. Full screen starts with the tap on Drive, and Exit in the pause menu leaves it
- [x] 6.5. Thumb controls: left and right, brake and accelerator, and a handbrake bar between them. They follow the screen height, with three sizes to choose from
- [x] 6.6. Settings are remembered on the device

**Limits:** iPhones may not give web pages full screen. There the title screen explains how to add the game to the Home Screen, which opens it without browser bars. Phones were imitated on the PC, **not tested for real**.

**Checks:** `tools/tests/ui.js` goes through every screen with buttons and keys. `tools/tests/touch.js` ran at four device sizes from 640x320 to 1080x810, and nothing overlaps.

## Stage 7: Ten graphics steps
Finished on 31 December 2026. Each step has its own prompt with goal, limits and result in `prompts/`, and before and after pictures in `screenshots/steps/`.
- [x] 7.1. Procedural modeling
- [x] 7.2. PBR materials
- [x] 7.3. Shadow mapping
- [x] 7.4. GPU instancing
- [x] 7.5. Emissive materials: vehicle lamps, indicators, rooms behind windows, lit signs
- [x] 7.6. Planar reflection: wet roads, flyover decks, the lake
- [x] 7.7. Volumetric light: sun shafts, lamp cones, headlight beams
- [x] 7.8. Rain and GPU particles
- [x] 7.9. Motion blur by each vehicle's own movement
- [x] 7.10. Color grading: film curve, six looks, automatic exposure

**Speed at the end** (GTX 1650, 1080p window, heavy traffic, high quality, ten places): day 116 fps on average, evening 98 to 105, night 113, rainy night 87. The lowest single place was 69 in rain at night. One evening run gave 55 at T-Hub, two repeats gave 113 and 111.

**Checks:** all tests in `tools/tests` listed in the step files pass. Eight automatic drives of five minutes: seven finished clean, with steady memory. One stopped answering and could not be reproduced. The likely cause is an extra browser tab that pushed the game into the background, but this is **not proven**.

**Limits:** phones were imitated only. Low quality has no mirror, light in the air, motion blur or looks.

## Stage 8: Speed and loading
Goal: 60 fps at full resolution, details kept, on computers and phones.
- [x] 8.1. Limit of 60 fps with an even pace, quality that recovers after a slow moment, lighter drawing for phones and weak graphics chips
- [x] 8.2. Loading screen (`js/loading.js`): a skyline that lights up as a car drives along the bar. The city is built in parts, and the bar follows how long they take. The first picture is drawn behind the loading screen, so its freeze of about 4.6 s no longer comes after the menu appears
- [ ] 8.3. Weak chips and phones: fewer triangles and draw calls, smaller shadow maps. The Intel chip in the test laptop reached 16 to 35 fps, at 55 to 85% resolution
- [x] 8.4. Rain at night with heavy traffic: stay on high quality at 60 fps. See 11.9

## Stage 9: Lake, hills and Road No. 45

The full prompt is in `prompts/11-lake-hills-and-road-45.md`.

- [x] 9.1. Water: the lake has a bed that is seen bent through the waves, puddles bend the asphalt, raindrops sit on the camera. Phones and low quality have no camera drops. Road paint under puddles does not bend
- [x] 9.2. Hills (`js/hills.js`, `data/ground.js` from `tools/build-ground.ps1`). Heights: SRTM through Terrain Tiles on AWS, smoothed over about 40 m, slopes eased beside roads. Driving is still worked out on a flat map; the graphics card lifts the picture, and slopes pull on the car. Flyover decks run evenly over dips
- [x] 9.3. The map reaches Jubilee Hills check post (`data/map-east.js` from `tools/build-east.ps1`): 191 roads and 1,013 buildings within 250 m of Road No. 45, Road No. 1 and Road No. 36. 615 of the buildings (60.7%) have a matched height, 135 a low-confidence one, the rest are guessed
- [x] 9.4. Lake park (`js/landmarks/lake-park.js`): walk, lamps, jetty, open-air theatre, fountain, woods, boats that steer themselves. Where these stand and how they look is a likeness
- [x] 9.5. Bridge lights: five programmes on stays, pylons, railing and deck, mirrored in the lake on computers. News reports disagree on the real programme, so this follows their common points
- [x] 9.6. Nine pubs with mapped names (`js/landmarks/pubs.js`). Terraces and lights are a likeness. The Hoppery and Zero 40 are left out: the map has no building at their spots
- [x] 9.7. Three supercar shapes without makes, rare in traffic, seven parked
- [x] 9.8. `js/platform.js`: saving, pausing, vibration, full screen, links and recovery after lost graphics, all replaceable by an app
- [x] 9.9. iLabs campus by the western approach: the egg-shaped glass Oval Office, iLabs Centre and the low building with dark roof panels, from two aerial photos; forest on the hills round the lake (8,175 trees)
- [ ] 9.9b. Further landmark buildings along Road No. 45 and Road No. 36
- [x] 9.10. Approach roads of the cable bridge compared with the two aerial photos: the curve past iLabs, the touch-down east of the bridge and the long flyover to Road No. 45 agree. Murals on the retaining wall are not modelled
- [x] 9.11. Three supercars to drive (Settings, Car): 0 to 100 km/h in 3.2 to 3.5 s, top speed 173 to 182 km/h; the city car 6.3 s and 138 km/h. Test: `tools/tests/cars.js`
- [x] 9.13. Ramps without steps (reported by the owner): 4,126 steps of up to 84 cm down to 2 of 7 cm; the land height under crossing flyovers evened out as well. Test: `tools/tests/ramps.js`
- [x] 9.14. New things easy to find: the game starts at the lake park beside two supercars; the map shows hills, forest and markers that can be chosen; Places begins with a short list

## Stage 10: the real park, level roads, real fronts

- [x] 10.1. Roads level from side to side on slopes; cars stay stiff on hills
- [x] 10.2. Durgam Cheruvu Lakefront park: gate, square, parking, gardens, play area, gym, statues, fountain show, footpath
- [x] 10.3. Cable bridge approaches after street photos
- [x] 10.4. Prost, Broadway, NCC House, Mouri Tech and two more fronts after street photos; barriers on the Road 45 flyover
- [ ] 10.5. AKAN, Inorbit tower and Road 36 pubs: place or photo still missing
- [x] 9.12. List of files, licences and real names for the app stores: `CREDITS.md`. Which real names to keep is the owner's decision

## Stage 11: brakes, cars, crashes

- [x] 11.1. Brake lights that show by day and night, on the player's car and all traffic, with a third light on cars. The player's tail lamps had been drawn with another lamp's shader
- [x] 11.2. Cars with real differences, shown in Settings: city car 155 km/h, 7.0 s to 100, 43 m to stop; supercar 335, 3.0, 30; grand tourer 308, 3.5, 33; track car 293, 2.8, 26
- [x] 11.3. Crashes: momentum and spin shared by mass, loose tyres after a hard knock, dents in the sheet metal, bits of glass, steam from a broken car, less power. Motorbikes fall over and get up again. R repairs. Test: `tools/tests/crash.js`
- [x] 11.4. Eight fronts on Road No. 36 after street photos, Buffalo Wild Wings among them, with paved forecourts (`js/landmarks/road-36.js`)
- [x] 11.5. Ground layers share one shader: 93 programs down to 84, preparing them takes about 10 s instead of 16 on the test laptop. Starting earlier, beside the building work, was tried and gave nothing: both need the same processor cores
- [x] 11.6. Recovery after lost graphics, and the return to the last place, work again (a comment had switched them off)
- [ ] 11.7. Loading: fewer and smaller shaders, faster roads, stalls, traffic and map. Good enough for now (owner, 2 January 2027)
- [x] 11.8. Brand names altered on all signs, in the menus and under the road name; marks replaced with plain shapes
- [x] 11.9. Far fewer draw calls (`js/packs.js`): fixed parts of the city that share a material lie in one buffer, cut into cells of 160 m, and are sent in one multi-draw call. Parts that would look thinner than a third of a pixel are left out. T-Hub 725 calls down to 248, lake gate 494 to 259, bridge 490 to 185. Far trees are fixed shapes. The same pictures as before to within 0.03 of 255, apart from rain and trees
- [x] 11.10. A pause of up to 0.9 s in the first seconds of driving came from the browser clearing used memory after loading. It is made to do that behind the loading screen (computers only)
- [x] 11.11. Hard Rock Cafe at Sattva Knowledge City (`js/landmarks/hard-rock.js`), named by the owner in place of Heart Cup. Building and floor from press reports; the front is a likeness

Night, rain and heavy traffic on the GTX 1650 at full quality and 1896 by 988, driving, before and after 11.9: Mercedes-Benz corner 58 and 102 pictures a second, HITEC City Metro 77 and 113, T-Hub 55 and 106 (`run.ps1 -paced`, `hitch.js`).

Measured on the GTX 1650 at 1896 by 988, full quality, one picture from start to finish: road in rain 13.9 ms, road dry 11.3, bridge 12.1, road with heavy traffic 12.3 (60 a second allows 16.7). About 6 to 7 ms of that is the processor's share.

Speed on the GTX 1650, milliseconds a picture, before and after 9.2 to 9.8: road dry 11.1 and 11.1, road in rain 14.3 to 15.9 and 13.3, bridge dry 9.1 and 10.9, bridge in rain 10.5 to 11.7 and 12.2. The ground is drawn from the top layer down and in tiles, so what a road covers is not shaded. Not timed yet: night, the Intel chip, a real phone. Memory while loading peaked at about 3.1 GB on the laptop (2.8 GB before the hills); now about 2.6 GB. Imitating a phone: 2.6 GB before, 1.9 to 2.5 GB now. What was done: corners shared between triangles (5.3 to 2.7 million), one channel for the sheet of names and two for the wall reliefs, no second copy of pictures and shapes once the graphics card has them, and plain growing memory instead of lists while building. Still too much for small phones: more of 8.3. A pause of a third of a second at HITEC City station is gone, because materials of far things are now prepared while loading, which takes about 3 s longer.

## Stage 12: Cinematic light

The owner's list of 2 January 2027, one step at a time. The full prompt, with limits and results, is `prompts/12-cinematic-light.md`.

- [x] 12.1. HDRI sky: four photographed skies, and the real sun of Hyderabad moving through them (`js/sun.js`), with the moon, morning to night without breaks, and lens flare. Test: `tools/tests/sun.js`
- [x] 12.2. Environment map: the real skyline in car paint and glass, from a map of every building's height, without extra drawing
- [x] 12.3. Ambient occlusion, high quality only
- [x] 12.4. Soft shadow: one rule for the near and the wide map
- [ ] 12.5. Texture
- [ ] 12.6. Normal maps
- [ ] 12.7. Water shader
- [ ] 12.8. Planar reflection: cheaper and sharper
- [ ] 12.9. Volumetric light
- [ ] 12.10. Particles
- [ ] 12.11. Path tracing, as a photo mode

## How the work is split
- The orchestrator alone edits shared files: `index.html`, `js/world.js`, `js/street.js`, `js/main.js`, `js/car.js`, `data/` and this plan.
- At most 3 subagents run at once, on photo research and landmarks. Each writes only its own `js/landmarks/<name>.js` and `reference/<name>/`.
- The subagent that reviews a landmark is never the one that built it. It compares renders with the photos and lists differences.
- Browser tests and fps measurements are run by the orchestrator, with fps runs one at a time.

## Rules
- No Google Maps or Street View imagery.
- Every photo has its source, author and licence recorded.
- The Mapillary token stays in `mapillarycreds.txt`, which git ignores. It is used only by download tools, never by the game, and never appears in code, logs or commits.
- Business names are shown slightly altered (`js/names.js`), by the owner's decision of 1 January 2027. New buildings go through the same list.
- A guessed height is never counted as matched.

## Risks
- **Height accuracy:** satellite heights can be several metres out, and small houses packed together may blur into one another.
- **Data dates:** Open Buildings 2.5D covers 2016-2023, so newer towers may be missing or too low.
- **Tall towers:** its heights are expected to be between 0 and 100 m, so taller towers need another source.
- **Photos:** Mapillary has at least 100 images around each of Cyber Towers, Cyber Gateway and Inorbit Mall, but their quality and angles are unchecked. Other buildings may have few, so photo-matched buildings will be a small share. Most of the 60% must come from height data.
- **Speed:** the last measurement was 97-135 fps on the GTX 1650. Traffic, night lights, reflections and camera effects will use up that margin.