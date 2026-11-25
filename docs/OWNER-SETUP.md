# Owner setup: studio, storage and Spotify

The public pages are static. The private studio (`/studio`) and the small API
(`/api/*`) run as Vercel functions. Everything secret lives in environment
variables, never in the repo.

## 1. Owner secrets

```bash
npm run owner:setup
```

The script asks for your studio password (12+ characters, not echoed) and
writes `OWNER_PASSWORD_HASH`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY` and
`CRON_SECRET` into your git-ignored `.env`. For production, run
`npm run owner:setup -- --print` and add the printed values in
**Vercel → Project → Settings → Environment Variables**.

Locally, use the site at `http://127.0.0.1:4321` (the dev server listens only
on loopback, and Spotify's local redirect must use `127.0.0.1`).
Set `SITE_URL` to the site's public origin (for example
`https://your-domain.com`, no trailing slash).

Changing `TOKEN_ENCRYPTION_KEY` makes stored Spotify tokens unreadable; you
would simply connect Spotify again.

## 2. Storage (production)

Add a Redis database from **Vercel → Storage** (Upstash). Vercel sets
`KV_REST_API_URL` and `KV_REST_API_TOKEN` for you. For uploaded photos add a
**Blob** store; Vercel sets `BLOB_READ_WRITE_TOKEN`.

Originals are always encrypted before storage. To keep them in a private
Blob store as well, add a second (private) Blob store and expose its token as
`BLOB_PRIVATE_READ_WRITE_TOKEN`.

Vercel functions accept uploads up to about 4.5 MB; the studio resizes larger
photos in the browser first. For full-size originals and video clips use the
intake sheet (`docs/CONTENT-INTAKE.md`).

Local development needs neither: state is kept in the git-ignored `.data/`
folder.

## 3. Publishing content

Studio edits are saved as drafts in storage. **Publish** copies an entry's
public fields into the published collection and calls `DEPLOY_HOOK_URL` so the
static pages rebuild with it. Create the hook in **Vercel → Project → Settings
→ Git → Deploy Hooks** (branch: `main`) and set `DEPLOY_HOOK_URL`.

## 4. Spotify

1. In the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard),
   create (or open) a Web API app you control. If it is in development mode,
   add your own Spotify account under **User Management**.
2. Register this exact redirect URI:
   - production: `{SITE_URL}/studio/spotify/callback`
   - local: `http://127.0.0.1:4321/studio/spotify/callback` (Spotify does not
     accept `localhost`; open the dev site at `http://127.0.0.1:4321` and set
     `SITE_URL=http://127.0.0.1:4321`)
3. Set `SPOTIFY_CLIENT_ID`. No client secret is needed (PKCE).
4. Sign in at `/studio`, open **Music**, choose **Connect Spotify** and
   approve `user-top-read` on Spotify's own page.
5. Choose **Preview** to see the listening room with your live data
   (private), then **Publish** to share a snapshot. It refreshes daily via
   Vercel Cron (`/api/cron/music`, authorized with `CRON_SECRET`).
   **Unpublish** or **Disconnect** deletes the public snapshot immediately.

To revoke the app's access entirely, also remove it under **Apps** in your
Spotify account settings.

## What is stored

| Key | Contents |
| --- | --- |
| `session:*` | Owner session ids (7-day expiry) |
| `spotify:tokens` | Access and refresh token, AES-256-GCM encrypted |
| `music:snapshot` | The shared listening snapshot (public data only) |
| `content:draft`, `content:published` | Studio drafts and the published collection, versioned |
| Blob `public/*` | Public photo derivatives (re-encoded, location metadata removed) |
| Blob `originals/*` | Your original uploads, encrypted |
