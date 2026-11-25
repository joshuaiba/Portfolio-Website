# Connect your listening room

Opening preview/index.html directly runs the offline collection. To show your actual music privately on your computer, use Node.js 20+ and the included loopback server.

1. In your Spotify Developer Dashboard, create or select a Web API app you control. Add your Spotify account to its user list if its access mode requires it. Copy the client ID into your local environment.
2. In the app settings register this exact redirect URI: http://127.0.0.1:8787/auth/callback
3. From the unzipped On-My-Board directory, run the commands below. Replace the sample client ID locally.
4. Open http://127.0.0.1:8787/ and choose **Connect Spotify**. Spotify asks for access to top items. The browser returns to the cabinet and fills both shelves.
5. Choose any record or change the time window. Scroll to the end of each shelf and select More when Spotify returns a continuation. Track records use the returned album artwork; artist records use the returned artist image. Both are shown whole on a paper mount. Missing art falls back to an original printed jacket. The liner note links to the selected Spotify item. The local sample reads metadata; audio is available through that Spotify link.
6. Choose **Disconnect Spotify** to clear the running session. Stopping the process clears all sessions. To revoke the app’s grant with Spotify, use the apps section of your Spotify account settings.

```sh
export SPOTIFY_CLIENT_ID='your-client-id'
node spotify/local.mjs
```

The runner uses Authorization Code with PKCE, a single-use state, a browser-bound HttpOnly cookie and server-side in-memory tokens. The exact loopback origin is intentional. A client secret is unnecessary for this PKCE implementation. Your Spotify password is entered only on Spotify. No credentials belong in the ZIP, repo, prompts or chat.

**Endpoints.** GET /v1/me/top/tracks and GET /v1/me/top/artists, scope user-top-read. Each request uses the selected time_range, limit=50 and the current offset. A response may contain fewer items. Original affinity order is retained. Ranges are approximately four weeks, six months and one year. The provider’s total and continuation determine the available collection. There is no play-count estimate.

**Production integration.** Use prompt 05 to bind authorization to your actual private studio login, add persistent encrypted token storage and define the permitted public projection. Confirm your account’s current app eligibility and the intended public use, show the owner a preview and sharing choice before publishing. Add a privacy notice and invalidate snapshots on disconnect/unpublish. The supplied local server binds only to the loopback interface. It has no public publishing endpoint.

**Error states.** If a request returns 403, check the app’s access mode, owner eligibility and allowlist. On 429, wait the reported Retry-After interval before retrying. Expired access is refreshed once. Following a revoked grant, disconnect, then connect again. Empty shelves show their own message. Offline fixtures are labeled separately.

**Verification.** Run `node --test spotify/test.mjs` for the provider adapter tests. Completing a real account authorization is the final integration check.

Official documentation:

- [User top items](https://developer.spotify.com/documentation/web-api/reference/get-users-top-artists-and-tracks)
- [PKCE flow](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow)
- [Redirect URIs](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri)
- [Access modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes)
- [Design and attribution](https://developer.spotify.com/documentation/design)
- [Developer policy](https://developer.spotify.com/policy)
