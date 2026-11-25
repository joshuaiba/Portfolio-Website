# Design the places map (art)

Joshua wants his favorite places, and everywhere else he has been, shown as a
paper map pinned to the board with thumbtacks. This prompt produces the
artwork; `13-places-map-build.md` turns it into a page. Match the rest of the
kit: the same navy cork board (`assets/surfaces/board.webp`), warm light
falling from the upper left, matte papers, small soft contact shadows,
photographic rather than illustrated. Keep every word out of the artwork —
place names, titles and the masthead are live text added in code.

## 1. Screen studies (reference only, like design/screens)

Make two plates the same way as the existing screens, so the build can be
checked with `?overlay`:

- `design/screens/20-places.jpg` — 1586 × 992 px (the 1440 × 900 desktop
  frame). Paste-ready prompt:

  > Overhead photograph of a navy blue cork pinboard, warm late-afternoon
  > window light raking from the upper left. Pinned across the center is a
  > large vintage paper world map, softly faded cream paper with pale
  > blue-green oceans, hand-tinted pastel land, fine fold creases forming a
  > grid of rectangles, slightly curled lower right corner. The map is in a
  > flat equirectangular projection and fills about 80% of the frame width.
  > Four brass flat-head thumbtacks hold the map's corners. About twenty
  > round-head push pins are stuck into the map at real places: four larger
  > coral-red pins over Lake Tahoe (California), San Francisco, Tokyo, and
  > Rome, and smaller ivory and nickel pins scattered over other countries.
  > Each coral pin casts a short soft shadow toward the lower right. A torn
  > cream paper tag with a strip of masking tape sits at the upper left of
  > the board (blank, no writing). A thin cream paper band across the very
  > top edge, blank. No text anywhere, no legible lettering on the map,
  > no compass rose labels. Photorealistic, shallow depth texture, 35 mm,
  > muted film color.

- `design/screens/21-places-mobile.jpg` — 512 × 1024 px, the phone view:

  > The same navy pinboard and the same vintage paper world map, cropped to a
  > tall phone screen: the map sits near the top at full width, rotated
  > nothing, with coral, ivory and nickel push pins in the same places. Below
  > it, three blank cream index cards pinned in a column with brass tacks,
  > for a list of places. Same upper-left warm light. No text anywhere.

## 2. Cut-out assets (what the page is built from)

Deliver each as a **transparent WebP** (alpha channel, no background, no
baked-in drop shadow unless noted), lit from the upper left, at the sizes
given. Add each to `assets/catalog.json` with `file`, `size` and
`"alpha": true`, using these keys:

| Key | Size (px) | Paste-ready prompt / notes |
| --- | --- | --- |
| `map-world` | 2400 × 1200 | *Vintage paper world map seen perfectly flat from directly above, **plate carrée / equirectangular projection covering longitude −180° to 180° across the full width and latitude 90° N to 90° S top to bottom**, faded cream paper, pale blue-green oceans, hand-tinted pastel continents, thin coastlines, faint fold creases in a 4 × 3 grid, deckled edges, no text, no labels, no graticule numbers, isolated on a transparent background.* The projection and bounds matter: pins are placed by latitude and longitude, so the map must be exactly 2:1 and edge-to-edge equirectangular. |
| `pin-push-coral` | 160 × 220 | *Single round-head push pin, glossy coral-red plastic head, short steel needle, viewed from above at a slight angle so the head is a circle with the needle peeking out lower right, isolated on transparent background.* Featured places. |
| `pin-push-ivory` | 120 × 165 | Same pin, warm ivory head. Other places abroad. |
| `pin-push-nickel` | 120 × 165 | Same pin, brushed nickel head. Places at home. |
| `pin-shadow` | 160 × 120 | Soft, blurry, warm-black contact shadow for one pin, offset toward the lower right, 35% opacity, transparent background. Reused under every pin so shadows follow the light. |
| `flag-paper` | 520 × 180 | *Small torn cream paper tag, slightly curled, blank, isolated on transparent background* — the place name is written on it in live text when a pin is selected. |

Optional: `thread-red` (a loose red sewing thread, 1600 × 200, transparent)
if you want to connect home to the featured places.

## 3. Acceptance for the art

- Map is exactly 2:1, equirectangular, full −180…180 / 90…−90 bounds; test by
  checking that Greenwich and the equator fall at the exact center lines.
- No text or lettering anywhere in any file.
- Light comes from the upper left in every piece; shadows fall lower right.
- Pins read clearly at 20 px wide on a phone.
