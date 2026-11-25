# Build the places map

Use `design/screens/20-places.jpg`, `21-places-mobile.jpg` and the cut-outs
from `12-places-map-art.md`. Add a `/places` destination: link it from the
Field trips journal ("Everywhere I’ve been →"), the Index directory and the
board's passport pocket. Read `content/collection.json → places`: each place
has `slug`, `name`, `country`, `lat`, `lng`, `featured` and an optional
`trip` slug. Place pins by equirectangular math on `map-world`
(`x = (lng + 180) / 360`, `y = (90 − lat) / 180`, as percentages of the map
box). Featured places use coral pins and link to their trip page; others use
ivory (abroad) or nickel (home) pins. Each pin is one button or link with the
place name as its accessible name; selecting it raises a paper flag with the
name in live text and keeps it until another pin or Escape. Render the same
places as a grouped list (by country or continent) in document order below
the map: the list is the source of truth for screen readers and phones; the
map is an enhancement. On phones show the map full width with the list
beneath, without pinch-zoom. Pins drop in briefly on first view and never
move under reduced motion. Keep the masthead, board surface, upper-left
light and live-text rules from the rest of the site. Add places editing to
the studio (name, country, coordinates, featured, linked trip) and include
`places` in the public projection. Test every pin by keyboard and touch at
320–1440 px and check pin positions for Tokyo, Rome, San Francisco and Lake
Tahoe against real coordinates.
