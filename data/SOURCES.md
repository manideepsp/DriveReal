# Data sources

| File | Source | Licence |
|---|---|---|
| `map.js`, `map-east.js`, `places.js` | OpenStreetMap, (c) OpenStreetMap contributors, https://www.openstreetmap.org/copyright | ODbL 1.0 |
| `heights.js`, source 1 and 2 | OpenStreetMap height tags and floor counts | ODbL 1.0 |
| `heights.js`, source 3 | Open Buildings 2.5D Temporal Dataset, Google, June 2023 (2022 used as a check), https://sites.research.google/gr/open-buildings/temporal/ | CC BY 4.0, also offered under ODbL 1.0 |

`heights-east.js` was made the same way as `heights.js`. `ground.js`: SRTM elevation, courtesy of the U.S. Geological Survey (public domain), from https://registry.opendata.aws/terrain-tiles/, with roofs and towers filtered out and slopes eased near roads.

Changes made to the Open Buildings data: resampled to 1 m, median height taken inside each OpenStreetMap footprint, and buildings that fail the checks in `tools/build-heights.ps1` left out.

Source 4 in `heights.js` is the June 2022 estimate for buildings where 2022 and 2023 disagree. The game labels it low confidence and does not count it as matched.

Photo sources are listed in each `reference/<landmark>/SOURCES.md`.
