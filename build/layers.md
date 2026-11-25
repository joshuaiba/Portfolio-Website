# Layer assembly

Use the finished JPGs in design/screens as the composition reference. Every key in routes.json resolves to a path and native size in assets/catalog.json. Box coordinates are percentages in the order left, top, width, height from the full desktop viewport. They describe each object group’s footprint. The route plates govern exact alignment. Within each group paint in listed order, back to front. Keep the masthead above the board.

| Scene | Stack and pivot | Input and timing |
| --- | --- | --- |
| Pinned print or ticket | Soft contact shadow, print or stub, live label, separate tack at top center | Tilt the free edge 1–2° about the pin over 180 ms. Keep the anchored link and tack still. |
| Vinyl | Backboard, translated disc wrapper containing the rotating disc and nonrotating glint, jacket, shelf lip | Reveal approximately 12–24 px on focus. Selection exposes about 45% over 420 ms. Change both jacket and note in one render. |
| Record racks | Walnut back, original cover, label underneath, independent horizontal ledge | Use one button per record with a visible rank and name. Scroll one row at a time. Fetch more only when its continuation is requested. |
| Passport | Raised cover behind a stationary pocket front and translucent tape | Translate the cover upward on focus, hover or activation. Keep the pocket seam anchored. |
| Journal | Entire spread, independent right leaf, map, photos, tape | Put content that travels inside the leaf wrapper. Hinge around the spine; crossfade to the next spread in 300–450 ms. Use instant replacement for reduced motion. |
| Project file | Preview image behind the monitor bezel, back files, selected file in front, floppy | Pull the active tab 6 px. Crossfade its actual product image in approximately 180 ms. Keep the Open project link stable. |
| Contact sheet | Photos underneath apertures, film borders above them, captions in document flow | Give each exposure a button and a meaningful name. Open the full print with a brief fade. Escape closes and focus returns to the same frame. |
| Studio / index | Stationary main sheet, clip, selected tab, text or form controls | The clip stays fixed. Form labels, controls, error messages and status are ordinary HTML. |

For masks, read aperturesPx on print-frame, photo-strip, film-strip and monitor. Each rectangle is [x,y,width,height] measured in the asset’s own pixels. Divide by asset width/height to get percentage offsets. Place media behind the transparent hole, extending by 1–2 px to avoid hairline seams. Put the cutout above with pointer-events:none. Use object-fit:cover for personal photos and contain for product screenshots. Keep provider artwork unaltered on a separate unobstructed surface.

Surface tiles can repeat. Use CSS drop-shadow on moving cutouts so the shadow follows the actual silhouette. Keep paper textures matte and moving shadows small. The animation proof uses the supplied bitmaps directly. Build pages as selectable, responsive DOM content.
