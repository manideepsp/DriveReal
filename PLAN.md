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

**Target: 5,765 matched buildings (60%).** Position and footprint are already real, so the work is finding heights.

### What counts as matched

| Status | Rule |
|---|---|
| Photo-matched | Modelled individually from openly licensed photos, and passed a separate review against them. The height source is still recorded; a height guessed from photos is labelled as such. |
| Data-matched | Real footprint, plus a height from OpenStreetMap or an open height dataset that passes the quality checks in A3. |
| Guessed | Everything else, including buildings where the dataset has no usable value. |

- Satellite heights are model estimates, not surveys. They count as data-matched, but the source and expected error are recorded.
- Mapped floor counts are real, but turning them into metres assumes a floor height. They are recorded as `osm-levels` and reported on their own line.
- Each building counts once. Facade style is generated, so it never makes a building matched.
- If good data runs out below 60%, the real figure is reported. The rules are not loosened to reach the target.

## Stage 1: Buildings

### A. Data match
- [ ] A1. Check Open Buildings 2.5D Temporal for this map: coverage, latest year, licence, height error, and whether it downloads without an account
- [ ] A2. Check other open height data the same way (GlobalBuildingAtlas first, then GHSL and others) and choose the order of preference
- [ ] A3. Set quality checks: minimum footprint overlap, plausible height range, agreement between datasets, and comparison with buildings of known height
- [ ] A4. Write `tools/build-heights.ps1` to make `data/heights.js`, with height, source, year and confidence for each building
- [ ] A5. Use the real heights in the game, and update collisions, roof signs and landmark surroundings to match
- [ ] A6. Refresh type and name from OpenStreetMap where mapped
- [ ] A7. Write `data/SOURCES.md` with licences and attribution, and add the credits to the game
- [ ] A8. Report the matched percentage by source

### B. Facades
At least 8 Hyderabad styles for each type, with varied colours, chosen by building type and height.
- [ ] B1. Facade system: shared texture sheets, instanced details, near / middle / far levels of detail
- [ ] B2. Glass offices (8+)
- [ ] B3. Apartment blocks (8+)
- [ ] B4. Hostels (8+)
- [ ] B5. Small shop buildings (8+)
- [ ] B6. Independent houses (8+)
- [ ] B7. Balconies, water tanks, stair heads and other rooftop details
- [ ] B8. Shopfronts, using real names only where OpenStreetMap has them, otherwise blank signs

### C. Landmarks
- [ ] C1. Split `js/landmarks.js` into one file per landmark in `js/landmarks/`, so work can run in parallel
- [ ] C2. Search Wikimedia Commons and Mapillary for every named or large building; list photo counts and licences in `reference/INDEX.md`
- [ ] C3. Decide which buildings have enough photos (at least 3 usable, showing 2 or more sides), sort largest first, and add one checkbox for each below
- [ ] C4. Separate review of the six existing landmarks, then fix the biggest differences
  - [ ] Cyber Towers
  - [ ] Cyber Gateway (only 3 photos)
  - [ ] Durgam Cheruvu cable bridge (not a building, so not in the percentages)
  - [ ] Inorbit Mall
  - [ ] HITEC City metro station
  - [ ] Shilparamam entrance (not in the building data, so not in the percentages)
- [ ] C5. Model each new landmark: build, separate review, fix, commit
  - (list added by C3)

### D. Debug view
- [ ] D1. Key that colours buildings as photo-matched, data-matched or guessed, with a legend
- [ ] D2. Live percentages and counts, plus the height source of the building in front of the car
- [ ] D3. Automatic check that no guessed height is counted as matched and every shown name exists in OpenStreetMap

**Stage 1 is done when** the debug view shows at least 60% matched, or the shortfall is explained.

## Stage 2: Street life
Parked bikes, parked autos, stalls, awnings and overhead wires are already in the game; these items build on them.
- [ ] 2.1. Moving traffic that keeps left, follows lanes and avoids the player: cars and buses
- [ ] 2.2. Moving autos
- [ ] 2.3. Moving motorbikes and scooters with riders
- [ ] 2.4. Junction behaviour, queues and collisions with the player
- [ ] 2.5. More varied stalls and parked bikes
- [ ] 2.6. More varied overhead wires and poles

## Stage 3: Night
- [ ] 3.1. Day / night switch with a night sky
- [ ] 3.2. Lit windows, varied by building type
- [ ] 3.3. Street lights
- [ ] 3.4. Headlights and tail lights for the player and traffic
- [ ] 3.5. Lit signs, stalls and landmarks

## Stage 4: Rain
- [ ] 4.1. Rain switch, falling rain and overcast sky
- [ ] 4.2. Wet roads
- [ ] 4.3. Puddles with reflections
- [ ] 4.4. Tyre spray and splashes
- [ ] 4.5. Reduced grip in the wet

## Stage 5: Camera effects
- [ ] 5.1. Bloom
- [ ] 5.2. Motion blur
- [ ] 5.3. Colour grading
- [ ] 5.4. Quality setting that turns effects down when fps drops below 60

## How the work is split
- The orchestrator alone edits shared files: `index.html`, `js/world.js`, `js/street.js`, `js/main.js`, `js/car.js`, `data/` and this plan.
- At most 3 subagents run at once, on photo research and landmarks. Each writes only its own `js/landmarks/<name>.js` and `reference/<name>/`.
- The subagent that reviews a landmark is never the one that built it. It compares renders with the photos and lists differences.
- Browser tests and fps measurements are run by the orchestrator, with fps runs one at a time.

## Rules
- No Google Maps or Street View imagery.
- Every photo has its source, author and licence recorded.
- The Mapillary token stays in `mapillarycreds.txt`, which git ignores. It is used only by download tools, never by the game, and never appears in code, logs or commits.
- No invented business name on a real building.
- A guessed height is never counted as matched.

## Risks
- **Height accuracy:** satellite heights can be several metres out, and small houses packed together may blur into one another.
- **Data dates:** Open Buildings 2.5D covers 2016-2023, so newer towers may be missing or too low.
- **Tall towers:** its heights are expected to be between 0 and 100 m, so taller towers need another source.
- **Photos:** Mapillary has at least 100 images around each of Cyber Towers, Cyber Gateway and Inorbit Mall, but their quality and angles are unchecked. Other buildings may have few, so photo-matched buildings will be a small share. Most of the 60% must come from height data.
- **Speed:** the last measurement was 97-135 fps on the GTX 1650. Traffic, night lights, reflections and camera effects will use up that margin.