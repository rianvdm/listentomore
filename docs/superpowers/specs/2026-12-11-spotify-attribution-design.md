# Design: Spotify attribution and v1 API trim

**Date:** 2026-12-11
**Status:** Approved by owner 2026-12-13
**Branch:** `spotify-attribution`

## Why

Spotify changed its developer programme on 2026-12-08. Development Mode apps are now on a **Personal tier** described as "for hobby projects, learning, and personal use", and an updated [Developer Policy](https://developer.spotify.com/policy) takes effect for existing apps on **2027-01-07**. listentomore is a public site on that tier.

The owner decided on 2026-12-10 to stay on the Spotify Web API rather than migrate to MusicBrainz. A public site can't fully meet a tier meant for personal use, so the aim is narrower: **close the gaps Spotify can see from the outside**, so the site doesn't hand Spotify an easy reason to revoke access.

Two gaps are visible today:

1. **No attribution.** Policy II.4.1 requires Spotify content to be attributed "by using the Spotify Marks", and II.4.2 requires a link back to the content on Spotify. Spotify's [design guidelines](https://developer.spotify.com/documentation/design) spell out how. The site shows Spotify cover art and metadata with no Spotify logo anywhere, and its links read "Spotify ↗", which is not one of the permitted strings.
2. **A public API that hands out Spotify data.** `/api/v1/album`, `/api/v1/artist`, and `/api/v1/links` return Spotify metadata, cover art, and track lists to any API key holder. Policy II.4.3 bans offering "metadata, cover art, and/or Audio Preview Clips as a standalone service or product".

## Who it's for and what success looks like

The audience is a Spotify reviewer, or anyone at Spotify, looking at the site or the Discord bot. Success: wherever they see Spotify art or metadata, they also see the Spotify logo and a correctly worded link to Spotify, and no API route returns Spotify data to outside callers. Ordinary visitors should notice a small, quiet addition and nothing else.

## Goals

1. Attribute Spotify content on every web surface that shows it, following approach A below.
2. Use Spotify's required link wording everywhere the site or bot links to Spotify.
3. Bring Spotify artwork presentation in line with the guidelines (corners, no animation).
4. Apply the same attribution to the Discord bot's messages.
5. Delete the three Spotify-backed v1 API routes.

## Non-goals

- **AI inputs.** Spotify's album and artist names go into the summary prompts, and insights uses a Spotify release-date lookup. Policy III.14 bans this, but the names can't be removed while pages are keyed by Spotify ID. The owner accepts this risk.
- **Link-preview images.** Album and artist pages keep Spotify art as `og:image`. No logo can accompany it there and the guidelines don't address the case.
- **Round artist photos.** The guidelines' no-crop rule covers album and podcast artwork only.
- **The streaming links row.** Spotify says its content shouldn't sit next to "similar services". Spotify, Apple Music, and Songlink links stay together; cross-service links are a core feature.
- **Spotify client IDs, tiers, quotas, and caching.** No change. Giving product-ai's playlist scripts their own client ID is a separate dashboard task.
- Anything about moving off the Spotify API.

## Anti-goals

- **Attributing content that isn't Spotify's.** A set whose art and text come from Last.fm must not get a Spotify logo. Using a Spotify ID only to build an internal `/album/<id>` link does not make a set Spotify content.
- **Implying endorsement.** No "Powered by Spotify", no Spotify green, no logo in the site header or next to the site's own name.
- **A broken page when an asset fails.** The logo is decoration around working content; a missing logo must not break layout or links.
- **Altering Spotify's marks.** The logo files are used exactly as Spotify ships them.

## Spotify's rules this design relies on

From the design guidelines and Policy, read 2026-12-10/11:

- Use the **full logo** (icon plus wordmark), at least **70px** wide. The icon alone, at least **21px**, only where there isn't room.
- Exclusion zone around the logo: half the icon's height.
- The green logo is only for pure black or white backgrounds. Elsewhere use the **black logo on light** backgrounds and the **white logo on dark**. The site's backgrounds are `#fafafa` and `#121212`, so it uses black and white.
- Don't rotate, stretch, recolour, or put the logo in a sentence.
- Link text must be one of **"OPEN SPOTIFY"**, **"PLAY ON SPOTIFY"**, or **"LISTEN ON SPOTIFY"**. The guidelines print these in capitals but say nothing about letter case, so the site uses the same words in mixed case ("Listen on Spotify", "Open Spotify"); decided 2026-12-14.
- Artwork: don't crop, animate, distort, overlay, or blur. Corners are 4px on small and medium devices and 8px on large.
- Content sets: "Never show more than 20 items in a content set. At the end of each content set, a link to the Spotify app."
- Metadata must be shown as Spotify provides it; truncation is allowed if the full text stays reachable.
- Official assets: [full logo ZIP](https://developer.spotify.com/images/guidelines/design/2024-spotify-full-logo.zip) and [icon ZIP](https://developer.spotify.com/images/guidelines/design/2024-spotify-logo-icon.zip). Both contain RGB SVGs and PNGs in black, white, and green.

## Approaches

Three ways to attribute were mocked up and shown to the owner.

| | What it looks like | Trade-off |
|---|---|---|
| **A. One attribution per set** (chosen) | Detail pages: logo under the cover, Spotify link reworded. Grids and lists: cards unchanged, one logo and one "Open Spotify" link at the end of the set. | Matches the "end of each content set" pattern in Spotify's guidelines and adds the least clutter. The set link can't point at each album. |
| B. Attribution on every card | Same detail pages. Every card also gets the Spotify icon and its own link. | Strictest reading of II.4.2. Six logos on a search page, and two competing links per card. |
| C. Footer only | One "from Spotify" line in the site footer. | Cheapest. The attribution doesn't sit with the content, so it's the easiest to reject. |

The owner picked **A**.

## Design

### Shared pieces

- **Logo.** One reusable piece that renders the official full logo at 78px wide, black in the light theme and white in the dark theme, switching with the site's existing `data-theme` attribute. Alt text "Spotify". Not wrapped in a sentence. Keep the exclusion zone clear.
- **Link wording.** Every user-facing link to Spotify reads `Listen on Spotify ↗` when it points at one album, artist, or track, and `Open Spotify ↗` when it closes a set. Uppercase as Spotify writes it, in the site's existing link colour.
- **Set line.** A row at the end of a set: logo on the left, `Open Spotify ↗` on the right, separated from the set by a thin rule. On narrow screens it may stack.

### Detail pages (`/album/:id`, `/artist/:id`)

- The logo sits directly under the cover (album) or photo (artist), left-aligned with it on desktop and centred with it on mobile.
- **Album page:** the Spotify link in the streaming list becomes `Listen on Spotify ↗`, still first, in both the server-rendered markup and the script that rewrites the list after streaming links load. The other links keep their current text.
- **Artist page:** it has no Spotify link today (`spotifyUrl` is loaded but never rendered). Add one `Listen on Spotify ↗` line to the info column, pointing at the artist on Spotify. *Designer's call: the mock-ups showed only the album page.*
- The title, release year, and genres stay as they are; the logo under the cover covers the block.

```
[ cover 220px ]   Released: 1998
                  Genres: downtempo | trip hop
[Spotify logo]    Streaming:
                  Listen on Spotify ↗
                  Apple Music ↗
                  More services ↗
```

### Sets

A set gets the set line when it **displays** Spotify art or Spotify-supplied text. From reading the code on 2026-12-11, these qualify:

| Surface | Spotify content shown | `Open Spotify` target |
|---|---|---|
| Album search results (`pages/album/search.tsx`) | art, artist, title, year | Spotify search for the same query |
| Artist search results (`pages/artist/search.tsx`) | image, name | Spotify search for the same query |
| Loved tracks on likes (`pages/user/likes.tsx`) | track art, per-track Spotify link | `https://open.spotify.com/` |
| Recommended artists on likes (`/api/internal/user-recommendations`) | artist images | `https://open.spotify.com/` |
| Insights album picks (`/api/internal/user-insights-recommendations`) | album art | `https://open.spotify.com/` |

The Spotify search URL is `https://open.spotify.com/search/<encoded query>`. It isn't documented, but Spotify's iOS app claims the path and it resolves on the web.

**The builder must confirm this inventory** by tracing every place Spotify-sourced images or text reach a page (start from `packages/services/spotify` and the `/api/internal/*` routes that call it) and add any surface that qualifies. Surfaces that only use Spotify IDs to build internal links (stats page link enrichment, genre pages, AI-text link enrichment) do not qualify. The home page's recent listens show Last.fm art; check that, and if it holds, only their per-item Spotify links change wording.

Per-item Spotify links inside a set become `Listen on Spotify ↗`. That includes the loved-track link, which reads "Listen ↗" today, and the home page's "Spotify ↗" links.

Loved tracks and recommended artists start with Last.fm art or none and swap in Spotify art from the browser. When the set line appears there is the builder's call, within the anti-goal above.

No set shows more than 20 Spotify items. Check and cap if one does.

### Artwork

- Spotify artwork uses a **4px** corner radius at the site's mobile breakpoint (768px) and below, and **8px** above it. Artwork shown at 100px or smaller stays at 4px at every width. Some rules use 10px today. *Designer's call on the breakpoint: Spotify says "small & medium devices" and "large devices" without defining them.*
- Spotify artwork does not animate. The grid hover effect (`.track-image:hover`, a lift and 3° tilt) is removed from sets that show Spotify art. *Designer's call, flagged for the owner: this effect is part of the site's character. The alternative is to keep it and accept the risk.*
- The insights album cards lift 2px as a whole on hover. That moves the card, not the artwork within it, and stays.
- Album art keeps its square aspect, so `object-fit: cover` on a square box is not a crop. Don't introduce any other crop.

### Discord bot (`apps/discord-bot`)

- `formatStreamingLinks` and the fallback link in the commands write `[Listen on Spotify](url)` in place of `[Spotify](url)`.
- When an embed shows Spotify art or Spotify-supplied names, its footer credits Spotify **in text only**, ahead of the existing hint, for example `Album art and details from Spotify · Type /listento to find an album`.
- No Spotify icon in Discord. *Designer's call:* one image has to serve both Discord themes, and neither background is pure black or white, so the green logo breaks Spotify's colour rule while the black or white one disappears in one theme. Discord also draws footer icons at about 20px, under the 21px minimum, and the zone's bot rules could block Discord's image proxy.
- The builder checks each of the six commands (`listento`, `listenurl`, `listenlast`, `whois`, `whatis`, `ask`) and applies this only where Spotify content is shown.

### v1 API

- Delete `/api/v1/album` (including `/api/v1/album/recommendations`, served from the same file), `/api/v1/artist`, and `/api/v1/links`: the route files and their mounts.
- All of `/api/*` sits behind API-key auth, so a request without a valid key still gets a 401. With a valid key, the removed paths fall through to the app's normal 404.
- Update what describes them: `docs/API.md`, the `GET /api` overview in `apps/web/src/api/index.ts`, and `README.md`. `/privacy`, `/about`, and `/tools` don't describe them.
- The routes have no tests of their own. `__tests__/middleware/session-scope.test.ts` uses `/api/v1/album` as its example public route; point it at a route that stays.
- Keep `/api/v1/genre`, `/api/v1/ask`, and `/api/v1/random-fact`; none calls Spotify. Don't change them.
- Evidence this is safe (production D1, 2026-12-11): three API keys exist, all the owner's; none used in the last 30 days; the only caller found in the owner's repos is the `bluesky-random-fact` Worker, which calls `random-fact`. That Worker's last Bluesky post was 2026-05-08, so it is already failing for an unrelated reason. Fixing it is out of scope.
- Remove code that only those routes used. Don't remove shared services.

### Other visible details

- **Theme colour.** `theme-color` is Spotify green (`#1DB954`) in `components/layout/Layout.tsx` and `public/manifest.json`, which tints mobile browser chrome on every page. Change both to the site's own background colour. *Designer's call, flagged for the owner.*
- **`/about` screenshot.** `public/images/about/album.webp` is a capture of the album page. Re-capture it with `apps/web/scripts/about-shots.mjs` once the album page has changed.
- **`/discord` screenshot.** The page embeds a bot-message image hosted at `file.elezea.com`, outside this repo, showing the old link wording. Replacing it needs a real capture after the bot deploys and an upload by the owner. It is a follow-up, not part of this build.

## Constraints

- Follow `AGENTS.md`: single Worker, Hono JSX, vanilla JS for progressive loading, `internalFetch()` for internal calls, `// ABOUTME:` headers, no hardcoded cache TTLs.
- Much of the affected markup is built as strings in inline client scripts. Attribution added there must escape values the same way the surrounding code does.
- Static files live in `apps/web/public` (`[assets]` in `wrangler.toml`).
- Work happens on the `spotify-attribution` branch in the main clone. No worktree.
- Should be deployed before 2027-01-07. Web and Discord bot deploy separately.

## Testing and verification

- Unit tests: with a valid API key, the removed v1 routes return 404 and the kept ones still respond. Link-formatting helpers produce the new wording. Server-rendered detail pages include the logo and the reworded link.
- Rendered check: screenshot album detail, artist detail, album search, artist search, likes, and insights at desktop and phone widths in light and dark themes, and read every screenshot. Confirm the right logo colour per theme, logo at least 70px wide, nothing overflowing, and no set line on a set without Spotify content.
- Discord: confirm one command's output in a test channel, or by inspecting the payload if no test channel is available. With no icon, the payload shows everything that matters.

## Process

- Implementation by Opus subagents; reviews by GPT-6.2 Sol (`high` per task, `xhigh` for the final whole-branch review).
- Reviewers get this threat model: the bar is what Spotify can see from outside. Findings that ask for the non-goals above are out of scope.

## Left to the builder

- How the logo is delivered (inline SVG or a static file) and how the theme switch is wired.
- Class names, exact spacing, and how the set line stacks on narrow screens.
- Whether the logo and set line are JSX components, string helpers for the inline scripts, or both.
- Exact Discord footer wording per command.
- Whether to add a short `## Design` note on Spotify attribution to `AGENTS.md` so future surfaces follow it.
