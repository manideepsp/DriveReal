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
| Lettering | Fonts already on the player's device; none is shipped | | |

There are no sound files, no photos and no downloaded 3D models in the game.

## Used for reference only, not part of the game

Photos in `reference/`, each with author and licence in the `SOURCES.md` beside it (mostly CC BY-SA 4.0, some CC BY, CC BY-SA 3.0, CC0 and public domain). They are in the public repository, so those files must keep their credits. Leave the folder out of the app packages.

## Real names shown in the game

To decide before a store release: keep each name, get permission, or switch to an invented one. Names on a map are normal, but names and lettering on modelled buildings are more sensitive, and stores can ask about trademarks.

- Modelled by hand with their lettering: Cyber Towers, Cyber Gateway (HITEC City), Inorbit Mall, Shilparamam, IKEA, Mindspace Social, Mercedes-Benz showroom, Cafe Niloufer, ITC Kohenur, My Home Bhooja and Club Luxe, Cognine Technologies, A.C.K Bhavan, T-Hub, T-Works, Sattva Knowledge City, JPMorgan Chase & Co., Qualcomm, Hyderabad Metro stations.
- Modelled without lettering: iLabs Oval Office, iLabs Centre, Durgam Cheruvu cable bridge, the building the menu calls Red building.
- Shops on Road No. 36, names in plain letters without logos: Vijay Sales, Trisha Silks, ecco, Skechers, Birkenstock, Nike, Manyavar, Mohey, FOID, Aertsen, Priyam, Forever New. Brand owners may object to their names in a game sold in a store.
- Pubs and cafes, where only the name and the spot are real: Prost, Broadway, Shake Stir Muddle, Froid, Heart Cup Cafe, Hall of Fame, Tonique, Repete, 36 DownTown. Buffalo Wild Wings on Road No. 36 follows a street photo. **Alcohol:** pub names may raise the age rating.
- Shop and office boards along the roads: names from OpenStreetMap in `data/places.js`.
- Vehicles carry no makes or badges. The supercars follow the general layout of such cars and copy none.

## Personal data

The game sends nothing while playing. It saves settings and the last place on the device only.