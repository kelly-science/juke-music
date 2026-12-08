# Juke Music 0.1.21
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

Remember sign-in is off by default. It stores tokens in local browser storage only when explicitly enabled. A remembered connection reloads cached metadata immediately and refreshes when stale (15 minutes). Sign out clears local Plex metadata and audio downloads; Demo mode clears remembered credentials but retains the cache until sign-out. The service worker caches only static app files, never token-bearing Plex requests. Media URLs may include Plex tokens because HTML audio/image elements cannot set custom headers; do not share those URLs. Use a trusted personal device.

## Included / experimental
- PIN authentication and server discovery (secure local, remote, relay probing), manual HTTPS connection, music library selector.
- Paged tracks and playlist reads, original direct play, experimental MP3 transcode quality choices, Media Session controls, play reporting at 90%.
- IndexedDB metadata and explicit per-song offline downloads (song menu); browser quotas/eviction apply. The offline library can be reopened after reload only if Remember sign-in is enabled. Offline audio codec support depends on the browser.
- PWA shell, manifest, app icons, version.json, light/dark layouts.

The browser client is newly implemented from the prior Juke architecture, not a direct source port. Live Plex authorization, streaming, transcode, CORS and iOS background playback require testing against a real server/device. No automatic rolling two-song cache, writable playlists/ratings, queue restoration, gapless playback, or Cover Flow in this build. These are follow-up passes. No proxy included. When shipping future versions, update version.json, service worker cache name and visible version together.

## 0.1.1 — Build 2
- Replaced toolbar and library navigation glyphs with inline SVG icons.
- Enlarged playback and settings icons and extended the desktop volume slider.
- Updated the PWA shell cache to refresh installed clients.

## 0.1.2 — Build 3
- Persistent account/server-scoped IndexedDB snapshots for song metadata, playlist lists and opened playlist contents. Artists, albums, genres and smart views derive from the cached tracks.
- Cache-first startup; stale snapshots refresh while the app is open and visible. Manual Refresh Library forces a sync without stopping playback or resetting the current view. Failed refreshes retain the last successful snapshot.
- Lazy album artwork caching, deduplicated concurrent requests, maximum four requests at a time, 150 MB artwork cap (oldest saved images evicted first). Explicit song downloads remain separate. Artwork requires readable CORS responses; direct image fallback is not guaranteed offline.
- Settings shows cache size and last library sync. Remember sign-in is required to reopen a Plex library after reload. Sign out clears stored Plex data. Browser storage eviction remains possible. Existing audio downloads are preserved by the database upgrade. Older unscoped metadata snapshots are not reused; one successful online sync is required after upgrading.

## 0.1.3 — Build 4
- Discover → Mixes for You requests the actual Plex music section hubs using `includeMyMixes=1`; mix metadata and contents are cached per account/library. Availability and returned playlist formats depend on the server's music analysis, recommendations and account. Demo mixes are explicitly examples. Reference: https://python-plexapi.readthedocs.io/en/latest/modules/library.html
- Artist and album links drill into the multi-pane browser. Desktop shows artist, albums and songs side by side; narrow screens navigate one pane at a time. Back returns to the parent. List mode remains available.
- Shuffle beside Play All starts the visible collection in randomized order. Toolbar shuffle reorders only upcoming queue entries, preserving the playing track and history; turning it off restores the remaining original order. Repeat cycles off/all/one.
- Settings → Version & updates checks a cache-busted `version.json` on the deployment origin, requests a service-worker update and offers reload. Reloading stops playback; it is not automatic during listening.
- Animated navigation, pane changes, queue entrance, dialogs, menus, toast and interaction states; reduced-motion preference respected.
- Verification: Node syntax checks, deterministic queue tests, fixture-based Plex mix retrieval and isolated Chromium demo interaction tests passed. Live Plex and real service-worker deployment/updates were not tested in this environment.

## 0.1.5 — Build 6
- Restores the Build 4 Classic Light and Classic Dark styles. Frosty is opt-in and adapts Folio Notes' neutral gray glass and pill material without outlines or gradients.
- Independent sidebar navigation and scroll memory per tab/playlist for the open session; artist and album pane scroll positions are tracked separately.
- Local playback snapshots save queue IDs/order, current song, elapsed position, shuffle and repeat. Restored playback is paused until Play. Save every five seconds while listening, plus pause, seek and page exit. Plex restoration requires Remember sign-in; sign-out clears Plex playback snapshots. Only IDs present in the current library are restored. No stream URLs or tokens in playback snapshots.
- No changes to the IndexedDB schema, library cache or offline audio.

## 0.1.6 — Build 7
- Reuses artist, album and song pane DOM when their data has not changed. Playback updates song selection and indicators without rebuilding the library. Genuine navigation retains detail-pane transitions.
- Frosty only: shared 10px radius for player, artwork and selection highlights; translucent header and view controls above the scrolling content; measured header insets and sticky table headings; subtle neutral material separation for sidebar and browser panes. Classic themes retain their layout and styling.
- No changes to Plex authentication, library caches or playback-session storage.

## 0.1.7 — Build 8
- Retain now-playing artwork when its source and album image path are unchanged, including play/pause and same-album track changes.
- Reconcile Up Next rows by track identity and occurrence; defer queue rendering when hidden. Preserve existing artwork elements and only request new images as needed.
- Remove the title strip and move Settings to the server row (gear icon). All three themes retain their styles.

## 0.1.8 — Build 9
- Restored missing resetMixes and openMixes helpers removed in Build 7. The missing reset blocked library activation, credential persistence and demo/sign-out transitions.
- Library startup falls back to live Plex sync if local cache initialization fails; validates cached snapshots and isolates playback restoration failures. Remember sign-in remains opt-in. Existing database and cache keys are preserved.
- Version and service worker bumped; no storage reset needed.

## 0.1.9 — Build 10
- Stable bounded 48 MB in-memory artwork URLs, 512 MB persistent artwork cap, deduplicated reads/fetches, cached recent views and playlist snapshots, shared sort collator.
- Opt-in full album artwork prefetch during sync or on demand; one background request at a time; cache limits still apply.
- Optional rolling queue cache (current track plus 2/5/10/20 upcoming tracks), separate 250 MB disposable audio store, selected streaming quality, playback prefers explicit offline downloads then cached queue audio. App must remain open for prefetch.
- Browser persistence request, quota estimate, eviction of disposable caches only, bounded downloads, quota retry. Explicit downloads and metadata are never automatically evicted by this app. Browser may still clear site storage. IndexedDB upgrade preserves existing stores.
- Full artwork prefetch skips already-saved keys and does not evict existing media just to fill the cache. If space runs out, further artwork is skipped; normal browsing can still replace older artwork.
- Validation: syntax checks and fixture-based cache logic tests passed. Browser navigation was blocked by environment policy; live Plex, Safari and end-to-end playback were not verified.

## 0.1.10 — Build 11
- Virtualized artist, album and track lists mount viewport rows plus overscan; full collection remains available to playback. Cached per-view sorting and group indexes reduce repeated processing.
- Plex 256px JPEG thumbnails replace original artwork requests. Existing artwork can be cleared separately in Settings to reclaim space; old artwork remains available as an offline fallback. Prefetch is optional.
- Removed the full-content opacity animation on navigation. Existing audio caches and sign-in are retained. Sign-out now clears temporary queue audio as well.
- On upgrade, automatic bulk artwork prefetch is switched off once (can be re-enabled). The in-memory image URL cache is also limited to 256 entries. Large queues are virtualized.

## 0.1.11 — Build 12: Approved design release
- Integrated standalone design preview v26 into the production modules, retaining the original Plex authorization, browser database, library caches, offline downloads and session storage keys.
- Five themes: Classic Light, Classic Dark, Frosty, Frosty Light and Leopard. Frosty themes support optional Adaptive Color and Elastic Glass feedback. Leopard uses metallic playback controls and custom colored sidebar artwork.
- Direct song playback, queue replacement confirmation, clear queue and a speaker indicator in place of song-row selection. Fixed virtual row striping.
- Double-tap/pinch zoom suppression where supported; normal scrolling and editable-field selection remain available. Browser accessibility overrides can still apply.
- New orange speaker PWA icon at 192px, 512px and 180px Apple touch size. Existing installations may retain the old icon until reinstalled.
- Updated app version and service-worker shell cache. Existing preferences are retained; fresh installs default to Leopard.

## Build 13 — Artist and Album Mix Builders
- Discover → Artist Mix Builder or Album Mix Builder: select up to 12 seeds, set duration and discovery, optionally favor ratings/play counts. Generate, then Play Mix (with queue replacement confirmation).
- Uses Plex `/library/metadata/{id}/nearest` for sonic similarity, not Plexamp’s unverified private multi-seed endpoint. Previously cached tracks lacking parent IDs use track-level nearest results. Only tracks in the active library are included. Discovery is a target proportion, not a guarantee. If analysis is unavailable, generation falls back to selected items and reports it.
- Save Mix stores a reusable recipe in existing IndexedDB metadata, scoped to the current library/account. Save to Plex creates a normal audio playlist containing the generated songs (not a Plexamp station).
- Continuous mode generates successive two-hour batches from the same candidate pool as playback reaches the end, while the current app session is open. It may repeat songs across batches. Clearing/replacing the queue stops continuous mode. The existing rolling audio cache covers queued songs.
- No database schema change; existing themes, preferences, credentials and downloads are retained.

## 0.1.13 — Build 14
- Short lists have lightweight rubber-band feedback for touch and wheel gestures; reduced-motion preference disables it.
- Up Next displays only upcoming songs, retaining the internal sequence for Previous and Repeat.
- Create a regular Plex playlist with at least one song, add songs from the song menu, and rename, remove or reorder entries via Edit Playlist. Smart playlist membership is managed by Plex. Playlist writes require connectivity and are not queued offline.
- No database migration.

## 0.1.14 — Build 15
- Artist and album context menus (right click, trackpad secondary click, keyboard context menu, touch long press), including full-collection playback, queue insertion, Plex playlist addition, native artist radio and offline downloads.
- Song context menus add Plex sonic similarity playback. Radio loads the server's initial queue window, not a continuous station. Plex discovery availability depends on server configuration.
- Bulk playlist writes use batches of up to 500 songs. Interrupted writes may partially succeed; inspect Plex before retrying. Bulk offline downloads are sequential, cancellable and subject to existing safe storage limits.

## 0.1.15 — Build 16
- Short-list bounce uses a damped frame-based spring with up to 48px travel. Wheel input is passive and bounded; touch retains direct rubber-band feedback.
- Temporary translated overflow is clipped and the bounce resets on focus loss, backgrounding, pointer interaction, reduced-motion changes or a list becoming scrollable.
- No changes to Plex, playlists, queues or the storage schema.

## 0.1.16 — Build 17
- Removed the custom short-list bounce; native scrolling is restored. Elastic Glass press animations remain.
- Sidebar navigation retains button elements during view switches, and both Frosty themes scroll sidebar content behind the glass title bar.
- Up Next supports pointer drag handles, auto-scroll, and keyboard Up/Down reordering. The playing track and played prefix are preserved; manual order becomes the shuffle baseline.
- Existing storage schema and Plex integration are unchanged.

## 0.1.17 — Build 18
- Adaptive Color 2.0: separate full-artwork control accent and weighted outer 18% glass tint, using perceptual OKLab clustering. Small accent details are filtered by coverage; neutral colors remain eligible and matching hues are allowed.
- Conservative detection of narrow, uniform black/white artwork frames with a clear interior boundary. Ambiguous or colored frames are retained.
- Contrast safeguards adjust active glyph colors and dark filled controls against computed palette surfaces. Actual translucent compositing depends on browser and underlying content.
- Existing 48px artwork sample, 64-entry in-memory palette cache, theme restrictions and stored preferences remain unchanged. No new network requests or database migration.

## Build 19
Settings now opens in the main canvas, with Appearance, Playback, Plex Connection, Library Cache, Offline & Storage, and About & Updates categories. Adaptive Color favors distinct, representative artwork accents while retaining perimeter-weighted glass.

## Build 20

- iTunes-style cascading Genres, Artists and Albums browser above Songs.
- Resizable columns, double-click auto-fit, pinned song header and fixed-width Songs table.
- Frosty glass overlays and consistent Leopard list typography from preview v38.
- Settings > Appearance > Reset Columns restores column widths and browser height.
- New orange glass music-note PWA icon with separate maskable asset.

## Build 21 — remote connection recovery
Plex account sign-in enables automatic rediscovery of the same server's HTTPS local, remote and relay endpoints. The remembered endpoint is checked when opening the library; network changes and failed read requests trigger recovery. Settings → Plex Connection shows the selected endpoint type and offers Test / Reconnect Plex. Manual URL/token connections remain limited to that endpoint; use Plex account sign-in to enable discovery. No insecure HTTP fallback is introduced. Plex Relay may be bandwidth-limited; playback can use 320 kbps MP3 instead of original quality on relay or after a failed original-quality stream. Downloads still request their selected quality. Playback recovery is bounded and preserves the queue and position; autoplay policy can require pressing Play again. Native Plexamp can work even where browser CORS, TLS or private-network restrictions block Juke. Playlist writes are not automatically replayed.

## Build 22 — global search
Search All Music in the sidebar searches cached metadata in the active library, including artists, albums, songs and playlist names. The main Search page groups results with category tabs and See All. The toolbar field remains a current-view filter. No additional Plex network requests are required per keystroke.

## Build 23 — unified toolbar search
The existing top-right field searches the active music library and displays grouped results in the main canvas. The sidebar and duplicate main search fields are removed. Clear the search, press Escape in the field, or use Back to return to the originating view. Artist Mix Builder, Album Mix Builder and Mixes for You retain their contextual toolbar filters, identified by the field placeholder. Mix selections and draft settings are unchanged. No additional network requests or storage migration.

### Build 24 — Pinned library and playlist artwork

Settings → Appearance → Sidebar offers independent Show Pinned Library and Playlist Cover Artwork toggles (both default on). Hiding pins preserves library-scoped shortcuts. Disabling playlist covers restores regular sidebar glyphs. Plex playlist cover metadata is used when available, with a cached-track or glyph fallback. The Leopard search category strip and docked, animated Up Next panel are included.

### Build 25 — Custom playlist covers
Playlist covers prefer explicit Plex poster metadata, then the selected poster from the metadata posters endpoint, then the current metadata thumb and Plex composite. Playlist-specific cache keys include artwork metadata and a manual refresh revision. Settings → Library Cache → Refresh Playlist Covers refreshes playlist metadata and bypasses previous playlist thumbnails without clearing album art or downloaded audio. Fallback to cached track artwork or a playlist glyph if no server cover is available. Older cached playlist metadata is refreshed independently when opening a library. Server poster support varies.
