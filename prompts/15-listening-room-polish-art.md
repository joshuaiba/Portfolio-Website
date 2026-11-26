# Polish the listening room: art for the image model

Paste everything under "Prompt" into an image-generation model. Attach these
files with it so the new art matches what is already there:

- a current screenshot of the listening room (the page as it looks today);
- `assets/surfaces/listening-room.webp` (the walnut cabinet photograph);
- `assets/props/liner-note.webp` (the aged paper note);
- `assets/props/vinyl.webp` (the record).

Save what comes back in one folder and hand it over; the build notes at the
end say what each file is for. Three of the seven improvements are code, not
art, and are listed there so nothing gets painted into an image by mistake.

---

## Prompt

I am polishing a web page called "The listening room": a photographed walnut
record cabinet with three shelves. Real album covers and artist photos from
Spotify are placed on the shelves by code. The attached screenshot shows the
problem: the covers are flat, sharp digital squares that look pasted onto a
warm, lamp-lit photograph. I need a small set of overlay and prop images so
the page's code can make them look like physical records sitting in that
cabinet.

Match the attached cabinet photograph exactly in mood: warm tungsten light
falling from the upper left, deep walnut browns, soft realistic shadows,
photographic, slightly worn mid-century objects. No text, lettering, logos,
numbers or watermarks in any image. Every prop is seen perfectly front-on,
flat to the camera, with no perspective and no cast shadow outside the object
(the page adds its own shadows).

Please produce these six files.

### 1. `mockup.png` (2560 × 1600, opaque)

Do this one first so I can approve the look. Repaint the attached screenshot
as a finished design with all of these changes:

- Every cover is a physical cardboard record sleeve: slightly softened
  corners, a thin lighter highlight along the top edge, a faint spine crease
  down the left edge, light edge wear, and the lamp's warm light falling
  across it so covers nearer the upper left are a touch brighter.
- The Top artists row shows six identical square sleeves, each filled edge to
  edge by its portrait, with no dark bars and no narrower sleeve.
- One record in the Top tracks row is selected: it is lifted a little off the
  ledge and forward, with a deeper shadow under it, like a record half pulled
  from the shelf.
- Covers fill about nine tenths of each bay's height, and the row starts
  further left.
- "Top tracks" and "Top artists" sit on small aged brass label holders with a
  cream card insert, fixed to the front edge of each shelf at the left.
- The paper liner note is shorter, ending just under its last line of text,
  with the small Spotify mark on that same last line.
- The record's centre label is tinted with the main colour of the featured
  cover.
- Outside the cabinet, the flat dark bars become a dim room wall: the
  cabinet's uprights cast a soft shadow that fades to near black (#1f1109) at
  the screen edges.

Keep the cabinet, shelf positions, header and the cover artwork itself as
they are in the screenshot. This file is a reference only.

### 2. `sleeve-overlay.png` (1024 × 1024, transparent PNG)

The wear and light of one cardboard record sleeve, with nothing printed on
it, to lay over any square cover. Only the sleeve's surface effects, on a
fully transparent background:

- softened, very slightly rounded and scuffed corners;
- a thin, soft, lighter highlight along the top edge and a faint darker edge
  along the bottom;
- a narrow vertical spine crease about 2% in from the left edge;
- faint ring wear (the ghost of the record's circle) and a few light scuffs,
  all very subtle;
- a gentle warm light falloff from upper left to lower right.

The centre must stay almost entirely clear so the artwork under it reads
cleanly. If you cannot output real transparency, paint the same effects on a
flat 50% grey (#808080) square instead and say so.

### 3. `sleeve-shape.png` (1024 × 1024, transparent PNG)

A plain white square with exactly the same softened corner shape and edge
wear outline as file 2, on a transparent background. Solid white inside, fully
transparent outside. This is a cut-out mask, so no texture, shading or grey.

### 4. `label-plate.png` (900 × 300, transparent PNG)

One small aged brass label holder of the kind screwed to library drawers and
record cabinets: a thin brass frame with a tiny screw at each end, holding a
blank cream card. The card is empty and takes up most of the plate, because
live text is set on it by code. Slight tarnish, warm light from the upper
left, front-on.

### 5. `vinyl-label.png` (800 × 800, transparent PNG)

The round paper centre label of a vinyl record, blank and unprinted, in a
neutral light grey so code can tint it any colour. Fine concentric pressing
rings, soft paper grain, a small dark spindle hole exactly in the centre.
Transparent outside the circle; the circle touches all four edges.

### 6. `room-wall.webp` (1600 × 1600, opaque)

The wall beside the cabinet: a dim, plain plaster wall in the same room at
night, lit only by spill from the same warm lamp. Very dark, between #1f1109
and #33190c, with soft uneven tone and fine texture. The right edge is the
brightest part and it fades smoothly to near black (#1f1109) at the left
edge. No objects, frames, windows or furniture. It must repeat seamlessly
from top to bottom.

---

## Build notes (for the code side, after the art comes back)

Art-backed:

1. **Sleeves** – cut each cover to `sleeve-shape.png` (CSS mask) and lay
   `sleeve-overlay.png` over it; the featured jacket uses the same pair.
2. **Label plates** – `label-plate.png` behind the two rack headings, seated
   on each ledge's front edge.
3. **Vinyl label** – `vinyl-label.png` over the disc's centre, tinted with the
   selected cover's dominant colour (sampled in the browser).
4. **Room** – `room-wall.webp` either side of the cabinet on wide screens,
   mirrored on the right.

Code only (no art needed):

5. **Artist row** – crop artist photos to fill the square; album covers stay
   whole.
6. **Selection** – lift the selected sleeve up and forward with a deeper
   shadow; drop the small cream mark.
7. **Layout** – larger covers, rows starting further left, and a liner note
   sized to its text with the Spotify mark on its last line.

`mockup.png` is the target to match; it is not shipped.
