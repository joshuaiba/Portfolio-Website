# On my board.

Joshua Bumatay’s physical archive of records, trips, shows, photographs and projects.

**Open preview/index.html first.** Pick a sleeve from either record rack, change the time window, then browse past the first set of jackets. The cabinet works offline with labeled example records. Choose Motion studies to try the paper, journal, folder and photo interactions. To load your own Spotify results, follow spotify/SETUP.md.

## Bring this into your repo

1. Open design/On-My-Board.pdf. The revised listening room is on page 3. All 17 desktop destinations and six mobile compositions are also supplied under design/screens. The two mobile JPGs each contain three views.
2. Copy the unpacked kit into a working branch, preserving its folder structure. Give your coding agent prompts/01-foundation.md and the repo. Continue in filename order through prompt 11. Each prompt names the relevant art, behaviors and acceptance checks.
3. Use assets/catalog.json for asset locations, native pixel dimensions and transparent aperture coordinates. build/routes.json maps page objects to those exact keys and gives their desktop placement. build/layers.md and build/motion.css specify the layer order, pivots, shadows and timing.
4. Supply photos using content/YOUR-PHOTO-LIST.md. Fill in content/collection.json and content/import-assets.csv as the real media arrives. Keep development artwork marked illustrative until replaced.
5. Follow spotify/SETUP.md for your private connection. The public site’s publication controls and persistent storage are implementation steps in the prompts.

| Folder | What it contains |
| --- | --- |
| assets/props | Individually cut transparent moving parts, including open photo and monitor apertures |
| assets/sleeves | Original interchangeable printed jackets |
| assets/surfaces | Repeatable board, walnut, paper and manila plus a separate shelf lip |
| assets/media | Illustrative print inserts for local development |
| design | Illustrated PDF, two visual references and route drawings |
| build | Route composition map, layer recipes and reusable motion CSS |
| preview | Offline cabinet and clickable motion studies |
| spotify | Optional local OAuth runner, provider adapter, setup and tests |
| content | Personal media questionnaire, draft data and intake manifest |
| prompts | Eleven ordered prompts for implementation and handoff |

The supplied photos illustrating trips, concerts and projects are concept studies. Personal originals, product captures and account-specific Spotify data come from Joshua. Official Spotify metadata, links and attribution are fetched when connected. Geometry, files and interactions in the working proof can be reused independently from the illustrative screen JPGs.
