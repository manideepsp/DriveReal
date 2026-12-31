# Prompt: turn HITEC City Drive into a realistic driving game

Written on 31 December 2026. Give this file to Claude Code together with PLAN.md, one stage at a time.

## The task
You are working on HITEC City Drive, a three.js driving game set in HITEC City and Madhapur, Hyderabad, built from open map data. Make it look more real and play like a proper game, on computers and phones. It will later be released as a Windows, iOS and Android app. Do not build those apps yet, but do nothing that would make them harder.

Work through the stages in order. For each: build it, test it, measure the frame rate, save screenshots, tick it in PLAN.md, commit, push to `main`, and check the live site. Do not wait for approval between items. Stop at the end of a stage and report.

## Rules that always hold
- Works offline, with no build step and no outside requests.
- At least 60 fps on a GTX 1650 with heavy traffic. On phones, aim for 30 fps on a mid-range Android phone.
- Every effect belongs to a quality level (low, medium, high), and automatic quality can turn it off.
- Everything can be done with touch, keyboard and mouse. Phones play in landscape only.
- Keep the interface style of `css/ui.css`: dark panels, one marigold accent, road-sign lettering.
- Existing tests in `tools/tests` keep passing. New features get their own test.
- No Google Maps or Street View images. Every photo, sound and model has a recorded source and a licence that allows sale in an app.
- Never claim something works on a real phone when it was only tested in an imitation.

## Stage 6: Interface and controls (done, see PLAN.md)

## Stage 7: GPU particles and reflections (items 1 and 2 done, 3 and 5 partly, see PLAN.md stage 7; item 4 open)
1. A particle system that runs on the graphics card, with one shared pool: positions are worked out in the shader or in float textures, never one by one in JavaScript. Move rain, splashes and tyre spray to it.
2. New particles: tyre smoke when sliding or braking hard, dust on dirt and dry verges, exhaust, sparks when scraping walls, leaves under trees.
3. Particles fade softly where they meet walls and the ground, and are lit by lamps and headlights at night.
4. Reflections of the surroundings on car paint and glass: a small cube picture around the player's car, refreshed one side per frame.
5. Screen-space reflections on wet roads, glass fronts and polished floors, falling back to the sky picture. Wet flyover decks must reflect buildings too.
6. A cheap version of puddle reflections for phones on medium quality.

## Stage 8: A more realistic world
1. Player's car: a detailed model with an interior, turning steering wheel, brake lights, indicators and number plate, in an invented make.
2. Traffic: better shapes for cars, autos, buses and motorbikes, with several variants each.
3. Trees and plants typical of Hyderabad, with leaves instead of plain facets, moving in the wind.
4. Contact shadows where objects meet the ground, and softer light under flyovers.
5. Road detail: worn paint, patches, manholes, potholes, speed breakers and tyre marks that stay for a while.
6. Sound, made in the browser or from licensed recordings: engine by revs, tyres, wind, rain, horns, metro trains, crashes. Volume settings and mute.
7. Driving feel: gears, weight shift, suspension over bumps, analogue steering on touch, and gamepad support.

## Stage 9: Make it a game
1. A short first drive that teaches steering, braking, the handbrake and parking.
2. Missions from real places: drop a passenger, deliver food in time, catch the metro, park in a tight spot, cross town in the rain. Clear goal, route line, timer, result screen with one to three stars.
3. Points for clean driving: keeping to the lane, stopping at red, smooth braking. Penalties for hits and red lights.
4. Coins, a garage with several cars, and upgrades to engine, tyres and brakes that can be felt.
5. Damage that can be seen, and a repair cost.
6. Free drive stays available without any mission.
7. Progress is saved on the device through one small storage module, so an app can replace it later. No accounts, no payments, no adverts unless the owner asks.

## Stage 10: Phones
1. Measure loading time, memory and frame rate on real phones, with the owner's help. The game now builds the whole city at the start; load it in pieces around the player instead.
2. A loading bar with real progress, and no long freeze.
3. Survive calls, app switching and a lost graphics context.
4. Haptics, left-handed layout, and controls the player can move.

## Stage 11: Release as apps (only when the owner says so)
1. One shell per platform around the same web files: for example Tauri or Electron for Windows, Capacitor for iOS and Android. Compare size, speed and upkeep before choosing.
2. An iOS build needs a Mac with Xcode, and both stores need paid developer accounts in the owner's name. The owner does these steps.
3. **Names and logos:** the game shows real business names and buildings. Before any release, list every one and ask the owner to get permission, replace them with invented names, or take legal advice.
4. Credits inside the app for OpenStreetMap (ODbL), Google Open Buildings (CC BY 4.0), photos, sounds and models.
5. Icons, splash screens, store pictures, a privacy text and age ratings.

## How to report
Say in plain words what changed, what was tested and how, the frame rates, and what is guessed, limited or not done.