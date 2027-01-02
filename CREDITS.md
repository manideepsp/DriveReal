# What the game contains, and who made it

For the app stores. This is a working list, not legal advice.

## Inside the game

| Part | Source | Licence | What it asks for |
|---|---|---|---|
| `lib/three.js` | three.js r170, https://threejs.org | MIT | Keep the licence text with the game |
| `data/map.js`, `data/map-east.js`, `data/places.js` | OpenStreetMap contributors, https://www.openstreetmap.org/copyright | ODbL 1.0 | Credit inside the game (done); the map data itself must stay available under the same licence (it is, in the public repository) |
| `data/heights.js`, `data/heights-east.js` | OpenStreetMap; Google Open Buildings 2.5D Temporal, https://sites.research.google/gr/open-buildings/temporal/ | ODbL 1.0; CC BY 4.0 | Credit inside the game (done); changes are described in `data/SOURCES.md` |
| `data/ground.js` | SRTM, courtesy of the U.S. Geological Survey, through https://registry.opendata.aws/terrain-tiles/ | Public domain, credit requested | Credit inside the game (done) |
| Code, shapes, textures, icons | Made for this game; textures are drawn by the code while loading | The owner's | |
| `data/sky.js` | Four skies from Poly Haven: [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) (Greg Zaal, Jarod Guest), [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky) (Greg Zaal, Jarod Guest), [Kloppenheim 02](https://polyhaven.com/a/kloppenheim_02_puresky) (Greg Zaal, Jarod Guest), [Kloofendal Overcast](https://polyhaven.com/a/kloofendal_overcast_puresky) (Greg Zaal). Cut to the upper half, turned and toned by `tools/build-sky.ps1` | CC0 | Nothing; named here out of courtesy |
| Lettering | Fonts already on the player's device; none is shipped | | |

Apart from the four sky photos there are no photos in the game, and no sound files or downloaded 3D models.

## Used for reference only, not part of the game

Photos in `reference/`, each with author and licence in the `SOURCES.md` beside it (mostly CC BY-SA 4.0, some CC BY, CC BY-SA 3.0, CC0 and public domain). They are in the public repository, so those files must keep their credits. Leave the folder out of the app packages.

## Brand names in the game

Brand names are altered a little everywhere a player can read them: on signs, in the line under the road name, and in the list of places. The owner decided this on 1 January 2027. The list is in `js/names.js`.

- **Modelled buildings and well-known brands:** a chosen spelling for each, such as IKAE, Inorbyt, Nyke, Starbaks and Stayt Bank of Indya.
- **Other shops, offices, hotels and houses from the map data:** one letter group of the name is changed by rule.
- **Kept as they are:** places, metro stations, temples and churches, public offices, Cyber Towers, Cyber Gateway, Shilparamam, plain words, and some names made only of plain words or names of gods.
- **Roads:** only brand names inside road names are altered.
- **Marks:** plain shapes stand in for the marks of Inorbit, Mindspace, Sattva, T-Hub and the ITC hotel, and for the state emblem. The Mercedes-AMG stripes and the Cafe Niloufer registered sign and year are left out.
- **Still real:** the map data files and the code contain the real names, to find the buildings. The building shapes and colours, such as the blue and yellow store, still follow the real ones.

**What this does not settle:** a similar spelling can still be a trademark problem when the shop is easy to recognise. Before selling the game, ask a lawyer, or switch the best-known ones to invented names. **Alcohol:** pubs may raise the age rating.

Vehicles carry no makes or badges. The supercars follow the general layout of such cars and copy none.
## Personal data

The game sends nothing while playing. It saves settings and the last place on the device only.