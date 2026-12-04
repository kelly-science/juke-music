# Juke Music 0.1.1
A standalone, installable, iTunes-inspired Plex music player. No npm dependencies, build step or application server required. This initial foundation uses native JavaScript modules so GitHub Pages can serve the project directly.

## GitHub Desktop deployment
1. Extract the ZIP. Keep the `juke-music` folder intact.
2. In GitHub Desktop choose **File → Add Local Repository**, select that folder. If GitHub Desktop says it is not a Git repository, choose **create a repository** there. Do not create a second nested folder. Alternatively, run `git init -b main` in the extracted folder first.
3. Commit all files, then **Publish repository**. For free GitHub Pages hosting make it public. No personal media, credentials or Plex addresses are included in this project.
4. On GitHub, open the repository's **Settings → Pages**. Select **Deploy from a branch**, `main`, `/ (root)`, then **Save**. Once Pages reports a successful deployment, open the URL. For example, `https://kelly-science.github.io/juke-music/` if published to that account and repository name.
5. In Chrome or Edge use the browser's Install app option (or the sidebar Install button if available). On iPhone/iPad use Safari → Share → Add to Home Screen. On supported macOS Safari versions use File → Add to Dock.

Local testing: from the project directory run `python3 -m http.server 8080`, then open `http://localhost:8080/`. Opening index.html directly as a file is not supported because modules and service workers require HTTP(S).

## First launch
The demo has fictional metadata, original synthesized 18-second audio clips, and generated cover artwork. Several tracks share each album's demo clip. Double-click a song or use its play triangle. Search, sort, browse albums/artists/genres, smart views, queue controls, shuffle, repeat and themes are interactive. Playlist browsing is read-only in this build.

Click the gear → Sign in with Plex. Allow the popup, authorize with Plex, and select the server/music library. Alternatively enter a trusted HTTPS Plex endpoint and access token in Advanced. The server must allow browser requests (CORS) from your app origin. Plain LAN HTTP is blocked from GitHub Pages; secure plex.direct endpoints or an HTTPS reverse proxy can help. Browser private-network restrictions may also apply. Never disable browser security or publish a token.

Remember sign-in is off by default. It stores tokens in local browser storage only when explicitly enabled. A remembered connection reloads its cached metadata while attempting a refresh. Sign out clears local Plex metadata and audio downloads; Demo mode clears remembered credentials but retains the cache until sign-out. The service worker caches only static app files, never token-bearing Plex requests. Media URLs may include Plex tokens because HTML audio/image elements cannot set custom headers; do not share those URLs. Use a trusted personal device.

## Included / experimental
- PIN authentication and server discovery (secure local, remote, relay probing), manual HTTPS connection, music library selector.
- Paged tracks and playlist reads, original direct play, experimental MP3 transcode quality choices, Media Session controls, play reporting at 90%.
- IndexedDB metadata and explicit per-song offline downloads (song menu); browser quotas/eviction apply. The offline library can be reopened after reload only if Remember sign-in is enabled. Offline audio codec support depends on the browser.
- PWA shell, manifest, app icons, version.json, light/dark layouts.

The browser client is newly implemented from the prior Juke architecture, not a direct source port. Live Plex authorization, streaming, transcode, CORS and iOS background playback require testing against a real server/device. No automatic rolling two-song cache, writable playlists/ratings, queue restoration, gapless playback, artwork persistence, or Cover Flow in this build. These are follow-up passes. No proxy included. When shipping future versions, update version.json, service worker cache name and visible version together.

## 0.1.1 — Build 2
- Replaced toolbar and library navigation glyphs with inline SVG icons.
- Enlarged playback and settings icons and extended the desktop volume slider.
- Updated the PWA shell cache to refresh installed clients.
