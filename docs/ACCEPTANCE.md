# Acceptance pass (prompt 11)

Run on 24 November 2026 against the dev server and the production build.

## Automated checks

| Check | Result |
| --- | --- |
| `npm run check` (Astro + TypeScript) | 0 errors, 0 warnings |
| `npm test` (36 tests: site model, shelves, intake, server, Spotify adapter) | all pass |
| `npm run build` (public) | 7 static pages + studio / API functions; no illustrative photos shipped, no draft markers |
| `SHOW_DRAFTS=true npm run build` | 17 pages including every trip, show and project |

## Every route at 320, 375, 768, 1024 and 1440 px

All 16 public routes (`/`, `/music`, `/live`, both shows, `/field-trips`, four
trips, `/projects`, three projects, `/photos`, `/index`) were loaded at each
width and checked for: horizontal overflow, broken images, exactly one `h1`,
links and buttons without an accessible name, duplicate ids, console
errors. **No issues at any width.** `/studio` refuses to be framed
(`X-Frame-Options: DENY`) by design.

Desktop compositions were aligned against their plates with the dev-only
`?overlay` view (board, listening room, After hours, both shows, field trips,
Newport, workshop, case files, photo roll). Phone layouts follow
`13-mobilea.jpg` and `14-mobileb.jpg`.

## Interaction

- **Board**: six objects, each one link; Tab order masthead → print →
  ticket → sleeve → passport → floppy → strip; tap targets verified at
  375 px; pinned paper lifts about its tack, which stays still; the disc
  slides ~20 px and only the disc turns; the passport title rides on the
  cover, which sits centered in its pocket.
- **Listening room**: first and last record on both shelves; all three
  windows; rapid selection (one spin, jacket and note in sync); paging to
  the end; arrows step a row; empty shelves, 429 with Retry-After, and
  errors (`?simulate=empty|429|error|slow`); stale range responses dropped.
- **Spotify (server)**: PKCE start, forged state refused, denial reported,
  encrypted tokens, single refresh, revoked grant disconnects, publish /
  unpublish / disconnect clear the public snapshot (unit tests + curl).
- **Lightbox**: keyboard open, ←/→, Escape, focus returns to the same frame;
  on the photo roll the open frame is in the URL and Back closes it.
- **Journal**: page turn between trips (cross-document view transition).
- **Workshop**: folder toggles, 6 px pull, monitor crossfade, Open project
  follows; overlapping tabs reachable by tap.
- **Studio**: sign-in with rate limit; cross-site posts refused; draft save,
  stale-tab conflict (values kept), publish rules, preview, upload with
  EXIF/GPS removed and original encrypted.
- **Without hover or animation**: every destination is a plain link in
  server-rendered HTML; all motion is transform-only and switched off by
  `prefers-reduced-motion: reduce` (verified the rule is loaded; the OS
  setting itself could not be emulated in this browser).

## Missing personal media (everything is a draft until supplied)

| Collection | Needed |
| --- | --- |
| Lake Tahoe, Japan, Rome, San Francisco | Cover, two details, optional clip, a note in your words, dates |
| Places map | Artwork from `prompts/12-places-map-art.md`; every other place you've been abroad in `content/collection.json → places` |
| Camp Flog Gnaw, Daniel Caesar | 4–6 photos each, optional clip (moments, venue and date are in) |
| Spyglass, Yardsale, Flock, Second Grader, Highlander Hub | Overview, main interaction and result screens; one-line summary, role, stack, links, evidence |
| About | Bio line (design wording is used until then), optional portrait |

Use the studio (Photos tab) or `npm run import-media` (see
`docs/CONTENT-INTAKE.md`).

## Remaining setup for production

1. `npm run owner:setup`, then add the printed secrets and `SITE_URL` to
   Vercel (see `docs/OWNER-SETUP.md`).
2. Add Vercel KV / Upstash (Redis) and Blob storage; create a deploy hook
   (`DEPLOY_HOOK_URL`).
3. Spotify: create or open your app, register
   `{SITE_URL}/studio/spotify/callback`, set `SPOTIFY_CLIENT_ID`, then
   connect from the studio's Music tab **in your own browser**, preview,
   and publish. A real authorization has not been run yet; it needs your
   account.
4. Check `/index` on a Vercel preview deployment (route name collides with
   the conventional `index` and should be confirmed on the real host).
