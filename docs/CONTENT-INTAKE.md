# Adding your photos, clips and words

Two ways in; both keep one media ID per photo everywhere it appears.

## A. The studio (photos, from anywhere)

Sign in at `/studio` → **Photos** → **Add a photo**. Describe it (alt text),
add a caption and credit, then set the crop focus while watching the print,
strip and square previews, and tick **OK to show publicly**. Edit the entry
(Trips / Shows / Projects), choose its cover, **Preview**, then **Publish**.
Photos over ~4 MB are resized in the browser before upload; keep the
full-size original yourself.

## B. The intake sheet (originals and clips, on your computer)

1. Put the files in `content/originals/` (git-ignored; never published).
2. In `content/import-assets.csv`, fill `originalFilename`, `alt`, `caption`,
   `credit` and, for anything that may be public, `publicApproved=true`.
   `focalX` / `focalY` (0–1) set the crop focus. Keep `mediaId` as is.
3. Run:

   ```bash
   npm run import-media
   ```

   Photos become `assets/photos/<mediaId>.webp` with location and camera data
   removed. Clips (`.mp4/.mov/.m4v/.webm`, needs `ffmpeg`) are re-encoded with
   all metadata removed, plus a poster frame. `content/collection.json` gets
   the records and the entry links.
4. Open `content/crop-preview.html` to check the crops, adjust the focus in
   the sheet and run again if needed.
5. Set the entry's `visibility` to `"public"` in `content/collection.json`
   (and the top-level `"visibility"` once anything is public), or publish it
   from the studio.

An entry appears publicly only with an approved, described cover photo
(trips, shows) or overview screen (projects). Unnamed entries stay hidden.
