# Spotify Attribution and v1 API Trim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the Spotify logo and Spotify's required link wording on every web and Discord surface that shows Spotify content, and delete the three v1 API routes that hand out Spotify data.

**Architecture:** One small shared module holds the wording, the Spotify URLs, and three server-rendered JSX pieces (logo, set line, listen link). Set lines are always server-rendered with the `hidden` attribute and the final `href`; client scripts only flip `hidden`, so no attribution markup is ever built as a string in the browser. Spotify artwork gets one CSS class, `spotify-art`, that carries the corner radius and removes the hover animation.

**Tech Stack:** Hono JSX on Cloudflare Workers, vanilla JS inline scripts, Vitest, pnpm + Turborepo. Discord bot is a separate Worker in `apps/discord-bot`.

**Spec:** `docs/superpowers/specs/2026-12-11-spotify-attribution-design.md` (approved 2026-12-13). Read it before starting any task; its Non-goals and Anti-goals bind every task.

## Global Constraints

- Follow `AGENTS.md`: single Worker, Hono JSX, vanilla JS for progressive loading, `internalFetch()` for internal calls, `// ABOUTME:` headers on new files, 2-space indent, single quotes, semicolons.
- Work on branch `spotify-attribution` in the main clone at `/Users/rian/git/listentomore`. No worktree. Do not push. Do not deploy.
- Link wording, exact strings: `LISTEN ON SPOTIFY ↗` for a link to one album, artist, or track; `OPEN SPOTIFY ↗` for the link that closes a set. Discord uses `LISTEN ON SPOTIFY` with no arrow.
- Logo: the two official files already in the repo, `apps/web/public/images/spotify/Full_Logo_Black_RGB.svg` and `Full_Logo_White_RGB.svg`. Never edit, recolour, or inline them. Rendered 78px wide, height from the file's own ratio (no `height` attribute), `alt="Spotify"`, at least 11px of clear space on every side.
- Black logo in the light theme, white logo when `<html data-theme="dark">`. The switch is CSS only.
- No Spotify green (`#1DB954`, `#1ED760`) anywhere. No "Powered by Spotify". No logo in the header or footer.
- A set gets a set line only when it displays Spotify art or Spotify-supplied text. Using a Spotify ID to build an internal link does not count. Last.fm art never gets a Spotify logo.
- Every new `<a>` to Spotify has `target="_blank" rel="noopener noreferrer"`.
- An element hidden with the `hidden` attribute needs a `[hidden] { display: none; }` rule if its class sets `display`.
- Don't touch: AI prompts, `og:image`, the round artist photos on artist search, the order or presence of Apple Music and "More services" links, cache TTLs, Spotify service code in `packages/services/spotify`.
- Commit after each task. Commit messages end with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Test commands: `pnpm --filter @listentomore/web exec vitest run <file>`, `pnpm --filter @listentomore/web test`, `pnpm --filter @listentomore/discord-bot test`, `pnpm typecheck`.

## Review Focus

Each line names an input the spec implies and the task whose tests pin it.

1. **A search query with URL-special characters** (`AC/DC & friends?`, quotes, non-ASCII). The `OPEN SPOTIFY` link must land on a Spotify search for the same text, as one encoded path segment. Pinned in Task 1.
2. **A set where nothing matched on Spotify** (no loved track found, every recommended artist without an image, every pick without art). The set shows no Spotify content, so no set line may appear. Pinned in Task 4.
3. **A search with no results, or a failed search request.** The set line stays hidden. Pinned in Task 3.
4. **Insights refresh after picks were shown.** While the refresh runs, and if it returns nothing or fails, the set line is hidden again. Pinned in Task 4.
5. **`/listenurl` given an Apple Music link.** Names come from Apple and there is no Spotify art, so the embed footer must not credit Spotify. Pinned in Task 5.

## Surface inventory (traced 2026-12-13)

The spec asks the builder to confirm where Spotify content reaches a page. Traced from every `c.get('spotify')` call and every `<img>` in `apps/web/src`:

| Surface | Spotify content displayed | Handled in |
|---|---|---|
| `/album/:id`, `/artist/:id` | cover or photo, names, year | Task 2 |
| `/album?q=`, `/artist?q=` results | art, names, year | Task 3 |
| Likes: loved tracks | track art swapped in by the browser, track link | Task 4 |
| Likes: recommended artists | artist images | Task 4 |
| Insights: album picks | album art | Task 4 |
| Home: recent listens | none (Last.fm art); only the per-item Spotify link | Task 4, wording only |
| Stats page, genre pages, `/widget/recent`, AI-text link enrichment, `pages/lookup.ts` | none (Last.fm art, or Spotify IDs used only for internal links and redirects) | no change |

If a task turns up a surface missing from this table, stop and report it rather than deciding alone.

---

### Task 1: Shared attribution pieces, artwork class, theme colour

**Files:**
- Create: `apps/web/src/utils/spotify-attribution.ts`
- Create: `apps/web/src/components/ui/SpotifyAttribution.tsx`
- Modify: `apps/web/src/components/ui/index.ts` (export the three components)
- Modify: `apps/web/src/styles/globals.ts` (append a "Spotify attribution" block at the end)
- Modify: `apps/web/src/components/layout/Layout.tsx:68`
- Modify: `apps/web/public/manifest.json:8`
- Modify: `AGENTS.md` (new section, see Step 6)
- Already present, commit with this task: `apps/web/public/images/spotify/Full_Logo_Black_RGB.svg`, `Full_Logo_White_RGB.svg`
- Test: `apps/web/src/__tests__/components/ui/spotify-attribution.test.ts`

**Interfaces:**
- Produces, from `utils/spotify-attribution.ts`:
  - `SPOTIFY_LISTEN_LABEL = 'LISTEN ON SPOTIFY ↗'`
  - `SPOTIFY_OPEN_LABEL = 'OPEN SPOTIFY ↗'`
  - `SPOTIFY_HOME_URL = 'https://open.spotify.com/'`
  - `spotifySearchUrl(query: string): string`
- Produces, from `components/ui` (re-exported by `index.ts`):
  - `SpotifyLogo()`: `<span class="spotify-logo">` holding two `<img>` tags, classes `spotify-logo-light` (black file) and `spotify-logo-dark` (white file), each `alt="Spotify" width="78"`.
  - `SpotifySetLine({ id, href, hidden }: { id: string; href: string; hidden?: boolean })`: `<div class="spotify-set-line" id={id} hidden={hidden}>` holding `<SpotifyLogo />` then an `<a>` with text `SPOTIFY_OPEN_LABEL`.
  - `SpotifyListenLink({ href }: { href: string })`: an `<a>` with text `SPOTIFY_LISTEN_LABEL`.
- Produces, CSS classes: `spotify-logo`, `spotify-logo-light`, `spotify-logo-dark`, `spotify-set-line`, `spotify-art`, `spotify-art--small`.

- [ ] **Step 1: Write the failing tests**

```ts
// ABOUTME: Tests the shared Spotify attribution pieces: wording, URLs, logo markup, set line, and the styles they rely on.
// ABOUTME: Also guards the theme colour, which must not be Spotify green.
import fs from 'node:fs';
import path from 'node:path';
import { Layout } from '../../../components/layout';
import { SpotifyListenLink, SpotifyLogo, SpotifySetLine } from '../../../components/ui';
import { globalStyles } from '../../../styles/globals';
import {
  SPOTIFY_HOME_URL, SPOTIFY_LISTEN_LABEL, SPOTIFY_OPEN_LABEL, spotifySearchUrl,
} from '../../../utils/spotify-attribution';

const PUBLIC_DIR = path.join(__dirname, '../../../../public');

describe('spotify attribution wording and URLs', () => {
  it('uses the strings Spotify permits', () => {
    expect(SPOTIFY_LISTEN_LABEL).toBe('LISTEN ON SPOTIFY ↗');
    expect(SPOTIFY_OPEN_LABEL).toBe('OPEN SPOTIFY ↗');
    expect(SPOTIFY_HOME_URL).toBe('https://open.spotify.com/');
  });
  it('encodes a query as one path segment', () => {
    expect(spotifySearchUrl('AC/DC & friends?')).toBe('https://open.spotify.com/search/AC%2FDC%20%26%20friends%3F');
    expect(spotifySearchUrl('Sigur Rós "Ágætis"')).toBe('https://open.spotify.com/search/Sigur%20R%C3%B3s%20%22%C3%81g%C3%A6tis%22');
  });
  it('trims the query and falls back to the Spotify home page when it is blank', () => {
    expect(spotifySearchUrl('  dummy  ')).toBe('https://open.spotify.com/search/dummy');
    expect(spotifySearchUrl('   ')).toBe('https://open.spotify.com/');
  });
});

describe('SpotifyLogo', () => {
  const html = SpotifyLogo().toString();
  it('renders both official files at 78px with alt text and no height attribute', () => {
    expect(html).toMatch(/<img[^>]*class="spotify-logo-light"[^>]*>/);
    expect(html).toMatch(/<img[^>]*class="spotify-logo-dark"[^>]*>/);
    expect(html).toContain('src="/images/spotify/Full_Logo_Black_RGB.svg"');
    expect(html).toContain('src="/images/spotify/Full_Logo_White_RGB.svg"');
    expect(html.match(/alt="Spotify"/g)).toHaveLength(2);
    expect(html.match(/width="78"/g)).toHaveLength(2);
    expect(html).not.toContain('height=');
  });
  it('ships the logo files it points at', () => {
    for (const name of ['Full_Logo_Black_RGB.svg', 'Full_Logo_White_RGB.svg']) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, 'images/spotify', name))).toBe(true);
    }
  });
});

describe('SpotifySetLine and SpotifyListenLink', () => {
  it('renders a hidden set line with the logo and the closing link', () => {
    const html = SpotifySetLine({ id: 'x-set-line', href: 'https://open.spotify.com/search/a%20b', hidden: true }).toString();
    expect(html).toMatch(/<div[^>]*class="spotify-set-line"[^>]*id="x-set-line"[^>]*hidden/);
    expect(html).toContain('class="spotify-logo"');
    expect(html).toMatch(/<a href="https:\/\/open\.spotify\.com\/search\/a%20b" target="_blank" rel="noopener noreferrer">OPEN SPOTIFY ↗<\/a>/);
  });
  it('renders a visible set line when hidden is not set', () => {
    expect(SpotifySetLine({ id: 'y', href: SPOTIFY_HOME_URL }).toString()).not.toMatch(/\shidden/);
  });
  it('renders the listen link', () => {
    expect(SpotifyListenLink({ href: 'https://open.spotify.com/album/1' }).toString())
      .toBe('<a href="https://open.spotify.com/album/1" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>');
  });
});

describe('styles and theme colour', () => {
  it('defines the attribution and artwork rules', () => {
    expect(globalStyles).toContain('.spotify-set-line[hidden]');
    expect(globalStyles).toMatch(/\[data-theme='dark'\] \.spotify-logo-light\s*\{[^}]*display:\s*none/);
    expect(globalStyles).toMatch(/\.spotify-art:hover\s*\{[^}]*transform:\s*none/);
    expect(globalStyles).toContain('.spotify-art--small');
  });
  it('uses the site background as theme colour, never Spotify green', () => {
    const html = Layout({ title: 'x', children: '' }).toString();
    expect(html).toContain('<meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)"');
    expect(html).toContain('<meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)"');
    expect(html.toLowerCase()).not.toContain('1db954');
    const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'manifest.json'), 'utf8'));
    expect(manifest.theme_color).toBe('#fafafa');
  });
});
```

If Hono's JSX serialises attributes in a different order than a regex assumes, loosen that regex to be order-independent; do not reorder the assertions' meaning.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/components/ui/spotify-attribution.test.ts`
Expected: FAIL, cannot resolve `../../../utils/spotify-attribution`.

- [ ] **Step 3: Write `utils/spotify-attribution.ts` and `components/ui/SpotifyAttribution.tsx`** with the interfaces above, and export the components from `components/ui/index.ts`.

- [ ] **Step 4: Add the CSS block at the end of `globals.ts`**

Values the spec pins:

- `.spotify-logo`: `display: inline-block; line-height: 0; margin: 11px 0;`. Its images: `width: 78px; height: auto; border-radius: 0; max-width: none;`.
- `.spotify-logo-dark { display: none; }`, then `[data-theme='dark'] .spotify-logo-light { display: none; }` and `[data-theme='dark'] .spotify-logo-dark { display: inline; }`.
- `.spotify-set-line`: flex row, logo left and link right (`justify-content: space-between; align-items: center`), `max-width: 800px`, centred, `border-top: 1px solid rgba(var(--c-base-rgb), 0.1)`, horizontal padding matching `.track-grid` (`0 1rem`), top margin so it reads as the end of the set above. `.spotify-set-line[hidden] { display: none; }`. At `max-width: 500px` it may stack (`flex-direction: column; align-items: flex-start`).
- `.spotify-art`: `border-radius: 8px; transition: none;`. `.spotify-art:hover { transform: none; }`. Inside `@media (max-width: 768px)`: `.spotify-art { border-radius: 4px; }`. `.spotify-art--small { border-radius: 4px; }` at every width.

`.spotify-art` has to beat `.image-text-wrapper img`, `.track-item-image img`, and `.track-image:hover`, which are more specific or equal. Write the selectors as `img.spotify-art` (and `img.spotify-art:hover`) so they tie or win, and keep the block last in the file. The test regexes above must still match (`\.spotify-art:hover` matches `img.spotify-art:hover`).

Leave `.track-image:hover` itself in place: the stats page uses it for Last.fm art.

- [ ] **Step 5: Change the theme colour**

In `Layout.tsx`, replace the single `theme-color` meta with the two media-qualified metas the test expects. In `manifest.json`, set `"theme_color": "#fafafa"`. Leave `background_color` alone.

- [ ] **Step 6: Add a `## Spotify Attribution` section to `AGENTS.md`**, before `## Releases`, five lines at most: any surface that displays Spotify art or Spotify-supplied text needs `SpotifyLogo` beside it (detail pages) or a `SpotifySetLine` after it (sets); links to Spotify use `SPOTIFY_LISTEN_LABEL` / `SPOTIFY_OPEN_LABEL` from `utils/spotify-attribution.ts`; Spotify artwork images carry class `spotify-art`; never Spotify green, never a logo on Last.fm content; point to the spec for the reasons.

- [ ] **Step 7: Run the tests and typecheck**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/components` then `pnpm --filter @listentomore/web typecheck`
Expected: PASS, no type errors.

- [ ] **Step 8: Commit**

```bash
git add apps/web/public/images/spotify apps/web/public/manifest.json apps/web/src/utils/spotify-attribution.ts apps/web/src/components apps/web/src/styles/globals.ts apps/web/src/__tests__/components/ui/spotify-attribution.test.ts AGENTS.md
git commit -m "Add shared Spotify attribution pieces and drop the green theme colour"
```

---

### Task 2: Album and artist detail pages

**Files:**
- Modify: `apps/web/src/pages/album/detail.tsx` (hero markup ~132-170, inline script ~227 and ~235)
- Modify: `apps/web/src/pages/artist/detail.tsx` (hero markup ~104-132)
- Modify: `apps/web/src/styles/globals.ts` (`.image-text-wrapper img` rules ~621-637)
- Test: `apps/web/src/__tests__/handlers/detail-attribution.test.ts`

**Interfaces:**
- Consumes: `SpotifyLogo`, `SpotifyListenLink` from `components/ui`; `SPOTIFY_LISTEN_LABEL` from `utils/spotify-attribution`; CSS class `spotify-art`.
- Produces: CSS class `detail-cover` (a column holding the cover image and the logo).

- [ ] **Step 1: Write the failing tests**

Render the pages by calling the exported components directly (`AlbumDetailPage`, `ArtistDetailPage`) with `.toString()`, the way `__tests__/pages/insights.test.ts` renders its page. Use `runPageScript` from `__tests__/utils/page-script.ts` for the album script.

Album fixture: `{ id: '6dVIqQ8qmQ5GBnJ9shOYGE', name: 'OK Computer', artist: 'Radiohead', artistId: '4Z8W4fKeB5YxbusRsdQVPb', image: 'https://i.scdn.co/image/cover', releaseYear: '1997', genres: [], spotifyUrl: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE' }`.
Artist fixture: `{ id: '4Z8W4fKeB5YxbusRsdQVPb', name: 'Radiohead', image: 'https://i.scdn.co/image/photo', genres: [], spotifyUrl: 'https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb' }`.

Tests and assertions:

- `album page puts the logo under the cover`: html matches `/<div class="detail-cover">[\s\S]*?<img[^>]*class="spotify-art"[\s\S]*?class="spotify-logo"[\s\S]*?<\/div>/`.
- `album page words the server-rendered Spotify link as Spotify requires`: html matches `/id="streaming-links">\s*<a href="https:\/\/open\.spotify\.com\/album\/6dVIqQ8qmQ5GBnJ9shOYGE" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗<\/a>/` and does not match `/>\s*Spotify ↗/`.
- `album script keeps the Spotify link first and the other links unchanged`: `runPageScript(html, { authenticated: false, responses: { '/api/internal/streaming-links': { data: { appleUrl: 'https://music.apple.com/x', songlinkUrl: 'https://album.link/x' } } } })`, then `run.html('streaming-links')` equals `'<a href="https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a><br/><a href="https://music.apple.com/x" target="_blank" rel="noopener noreferrer">Apple Music ↗</a><br/><a href="https://album.link/x" target="_blank" rel="noopener noreferrer">More services ↗</a><br/>'`.
- `album script falls back to the Spotify link alone when streaming links fail`: with no stubbed response, `run.html('streaming-links')` equals `'<a href="https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>'`.
- `artist page puts the logo under the photo`: same `detail-cover` regex as the album.
- `artist page links to the artist on Spotify after the popular albums`: html matches `/id="popular-albums"[\s\S]*?<a href="https:\/\/open\.spotify\.com\/artist\/4Z8W4fKeB5YxbusRsdQVPb" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗<\/a>/`, and that link sits inside the `no-wrap-text` column (assert the match index is before the index of `id="similar-artists"`).
- `not-found pages carry no Spotify logo`: `AlbumDetailPage({ album: null, error: 'Album not found' })` and the artist equivalent do not contain `spotify-logo`.

- [ ] **Step 2: Run and confirm failure**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/handlers/detail-attribution.test.ts`
Expected: FAIL on the `detail-cover` and wording assertions.

- [ ] **Step 3: Album page**

Wrap the cover `<img>` in `<div class="detail-cover">`, give the image `class="spotify-art"`, and put `<SpotifyLogo />` after it inside the wrapper. Replace the server-rendered `Spotify ↗` anchor with `<SpotifyListenLink href={album.spotifyUrl} />`. In the inline script, both `Spotify ↗` strings become `${SPOTIFY_LISTEN_LABEL}` (interpolated from the import, not retyped).

- [ ] **Step 4: Artist page**

Same `detail-cover` wrapper, class, and logo. Add `<p><SpotifyListenLink href={artist.spotifyUrl} /></p>` as the last child of the `no-wrap-text` column, after `#popular-albums`.

- [ ] **Step 5: CSS**

`.image-text-wrapper img` matches every image in the wrapper, so it would now also restyle the logo. Retarget those rules (base and the 768px block) at `.detail-cover > img.spotify-art`, and drop their `border-radius: 10px` so `spotify-art` sets the radius. `.detail-cover`: `display: flex; flex-direction: column; align-items: flex-start; flex-shrink: 0;`, and `align-items: center` inside the 768px block so the logo centres with the cover on phones. The cover keeps `max-width: 220px`. Confirm nothing else in the repo relies on `.image-text-wrapper img` (`grep -rn "image-text-wrapper" apps/web/src`).

- [ ] **Step 6: Run the tests**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/handlers src/__tests__/components src/__tests__/pages` and `pnpm --filter @listentomore/web typecheck`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/pages/album/detail.tsx apps/web/src/pages/artist/detail.tsx apps/web/src/styles/globals.ts apps/web/src/__tests__/handlers/detail-attribution.test.ts
git commit -m "Attribute Spotify on album and artist pages"
```

---

### Task 3: Album and artist search results

**Files:**
- Modify: `apps/web/src/pages/album/search.tsx`
- Modify: `apps/web/src/pages/artist/search.tsx`
- Modify: `apps/web/src/__tests__/utils/page-script.ts`
- Test: `apps/web/src/__tests__/pages/search-attribution.test.ts`

**Interfaces:**
- Consumes: `SpotifySetLine` from `components/ui`; `spotifySearchUrl` from `utils/spotify-attribution`; class `spotify-art`.
- Produces, in `page-script.ts`:
  - `runPageScript(pageHtml, { authenticated, responses, marker })`, where the new optional `marker?: string` (default `'function enrichLinks('`) picks the inline script that contains it.
  - `PageScriptRun.prop(id: string, name: string): unknown`: the value the script left on a property of the stub element, `undefined` if it never set one.
- Produces: element id `spotify-set-line` on both search pages.

- [ ] **Step 1: Extend `page-script.ts`** with `marker` and `prop` as above. Stub elements are plain objects, so `prop` reads the property straight off the stored element. Existing callers must keep working unchanged.

- [ ] **Step 2: Write the failing tests**

Render with `AlbumSearchPage({ query }).toString()` / `ArtistSearchPage({ query }).toString()`. Run scripts with `marker: "internalFetch('/api/internal/search"`.

- `album search renders a hidden set line pointing at the same search on Spotify`: for `query: 'AC/DC'`, html matches `/<div[^>]*class="spotify-set-line"[^>]*id="spotify-set-line"[^>]*hidden/` and contains `href="https://open.spotify.com/search/AC%2FDC"`.
- `album search without a query renders no set line`: `query: ''` html does not contain `spotify-set-line"`.
- `album search shows the set line once results render`: response `{ '/api/internal/search': { data: [{ id: 'a1', name: 'Dummy', artist: 'Portishead', image: 'https://i.scdn.co/image/a', releaseDate: '1994-08-22' }] } }`; `run.prop('spotify-set-line', 'hidden')` is `false`; `run.html('search-results')` contains `class="track-image spotify-art"`.
- `album search keeps the set line hidden with no results`: response `{ data: [] }`; `run.prop('spotify-set-line', 'hidden')` is `undefined`.
- `album search keeps the set line hidden when the search fails`: response `{ error: 'boom' }`; `undefined`.
- The same five tests for artist search, with result `{ id: 'r1', name: 'Portishead', image: 'https://i.scdn.co/image/p' }`. The artist image keeps its inline `border-radius:50%` (assert `run.html('search-results')` contains both `spotify-art` and `border-radius:50%`).

- [ ] **Step 3: Run and confirm failure**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/pages/search-attribution.test.ts`
Expected: FAIL, no `spotify-set-line` in the page.

- [ ] **Step 4: Implement on both pages**

After the `#search-results` div, inside the `query ?` branch, render `<SpotifySetLine id="spotify-set-line" href={spotifySearchUrl(query)} hidden />`. In the script, after `container.innerHTML = html;` on the results path only, set `document.getElementById('spotify-set-line').hidden = false;`. Add `spotify-art` to the result `<img>` class. Don't add it to the letter placeholder `<div>`, which is not Spotify artwork.

- [ ] **Step 5: Run the tests**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/pages src/__tests__/handlers` and `pnpm --filter @listentomore/web typecheck`
Expected: PASS, including the existing users of `runPageScript`.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/pages/album/search.tsx apps/web/src/pages/artist/search.tsx apps/web/src/__tests__/utils/page-script.ts apps/web/src/__tests__/pages/search-attribution.test.ts
git commit -m "Close search result sets with Spotify attribution"
```

---

### Task 4: Likes, insights picks, and home page link wording

**Files:**
- Modify: `apps/web/src/pages/user/likes.tsx` (markup ~74-120, script ~165-211)
- Modify: `apps/web/src/pages/user/insights.tsx` (markup ~73-80, script ~176-260)
- Modify: `apps/web/src/index.tsx` (four `Spotify ↗` strings at ~390, ~401, ~608, ~620)
- Test: `apps/web/src/__tests__/pages/likes-attribution.test.ts`
- Test: `apps/web/src/__tests__/pages/insights.test.ts` (extend)
- Test: `apps/web/src/__tests__/pages/home-links.test.ts`

**Interfaces:**
- Consumes: `SpotifySetLine`; `SPOTIFY_HOME_URL`, `SPOTIFY_LISTEN_LABEL`; `runPageScript` with `prop` (Task 3); class `spotify-art`.
- Produces: element ids `loved-spotify-set-line`, `recommended-spotify-set-line`, `insights-spotify-set-line`.

- [ ] **Step 1: Write the failing likes tests**

Render `UserLikesPage` with two loved tracks (`{ artist: 'Portishead', title: 'Roads', image: 'https://lastfm.freetls.fastly.net/roads.jpg' }`, `{ artist: 'Low', title: 'Lullaby' }`), top artists present, and whatever other props the component requires (read `UserLikesPageProps`).

- `renders both set lines hidden, pointing at Spotify`: html matches `/id="loved-spotify-set-line"[^>]*hidden/` and `/id="recommended-spotify-set-line"[^>]*hidden/` (attribute order may differ; match both orders), each with `href="https://open.spotify.com/"`.
- `renders no loved set line when there are no loved tracks`, and `no recommended set line when there are no top artists`.
- `shows the loved set line once a track's Spotify art lands`: response `{ '/api/internal/search': { data: [{ image: 'https://i.scdn.co/image/t', url: 'https://open.spotify.com/track/1' }] } }`. Then `run.html('loved-image-0')` contains `class="spotify-art"`, `run.html('loved-links-0')` contains `<a href="https://open.spotify.com/track/1" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>` and not `Listen ↗`, and `run.prop('loved-spotify-set-line', 'hidden')` is `false`.
- `keeps the loved set line hidden when no track matches on Spotify` (Review Focus 2): response `{ data: [] }`; `prop` is `undefined`; `run.html('loved-image-0')` is `''`.
- `shows the recommended set line when an artist has a Spotify image`: response `{ '/api/internal/user-recommendations': { data: [{ id: 'r1', name: 'Tricky', image: 'https://i.scdn.co/image/r', basedOn: 'Portishead' }, { id: null, name: 'Lamb', image: null, basedOn: 'Portishead' }] } }`; `run.html('recommended-artists')` contains `class="track-image spotify-art"`; `prop('recommended-spotify-set-line', 'hidden')` is `false`.
- `keeps the recommended set line hidden when no artist has a Spotify image` (Review Focus 2): every artist `image: null`; `undefined`.

- [ ] **Step 2: Write the failing insights tests** in the existing `insights.test.ts`, using its own stub harness (`StubNode` already has `hidden`):

- `renders the picks set line hidden`: html matches `/id="insights-spotify-set-line"[^>]*hidden/` with `href="https://open.spotify.com/"`.
- `shows the picks set line when a pick has Spotify art`: picks response with one `albumArt: 'https://i.scdn.co/image/a'`; the node's `hidden` is `false`.
- `keeps the picks set line hidden when no pick has art` (Review Focus 2): all `albumArt: null`; `hidden` stays `true`.
- `hides the picks set line again while a refresh runs and when it returns nothing` (Review Focus 4): load picks with art, trigger the refresh the way the existing refresh tests do, answer with `{ data: [] }` or an error; `hidden` is `true`.

- [ ] **Step 3: Write the failing home page test**

Use the worker harness from `__tests__/middleware/session-scope.test.ts` (import the worker, same env and `Database.prototype` spies). Request `/` anonymous and signed in. For each, the html contains `LISTEN ON SPOTIFY ↗</a>` and does not match `/>Spotify ↗<\/a>/`.

- [ ] **Step 4: Run and confirm failure**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/pages/likes-attribution.test.ts src/__tests__/pages/insights.test.ts src/__tests__/pages/home-links.test.ts`
Expected: FAIL on the new tests only.

- [ ] **Step 5: Likes page**

Render `<SpotifySetLine id="loved-spotify-set-line" href={SPOTIFY_HOME_URL} hidden />` right after the `#loved-tracks` list (only in the `hasLovedTracks` branch), and `<SpotifySetLine id="recommended-spotify-set-line" href={SPOTIFY_HOME_URL} hidden />` right after `#recommended-artists` (only in the `hasTopArtists` branch). In the script: the swapped-in loved image gets `class="spotify-art"`; the loved link text becomes `${SPOTIFY_LISTEN_LABEL}`; unhide `loved-spotify-set-line` when a Spotify image or link is written for any track; the recommended artist `<img>` gets `spotify-art` added; unhide `recommended-spotify-set-line` only if at least one artist in the response has `image`. The server-rendered Last.fm `<img>` in the JSX gets no class.

- [ ] **Step 6: Insights page**

Render `<SpotifySetLine id="insights-spotify-set-line" href={SPOTIFY_HOME_URL} hidden />` right after `#insights-recommendations`. In `renderAlbumCards`, unhide it only if some album has `albumArt`. Wherever the script resets or replaces `#insights-recommendations` with a spinner, an empty message, or an error message, set the set line's `hidden` back to `true`. The 80px `.album-card-image` already has a 4px radius and no animation; leave its CSS alone and leave the `.album-card:hover` lift in place.

- [ ] **Step 7: Home page**

In `index.tsx`, replace the four `Spotify ↗` link texts with `${SPOTIFY_LISTEN_LABEL}`. Nothing else on the home page changes: its art is Last.fm's, so it gets no logo and no set line.

- [ ] **Step 8: Check the 20-item rule.** Spotify allows at most 20 items in a set. Find the caps on loved tracks (the likes handler), recommended artists (`MAX_RESULTS` in `api/internal/user.ts`), insights picks, and search results (`api/internal/search.ts`), and state each number in the report. Expected: all 8 or fewer. If one can exceed 20, cap it at 20 and add a test.

- [ ] **Step 9: Run the tests**

Run: `pnpm --filter @listentomore/web test` and `pnpm --filter @listentomore/web typecheck`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add apps/web/src/pages/user/likes.tsx apps/web/src/pages/user/insights.tsx apps/web/src/index.tsx apps/web/src/__tests__/pages
git commit -m "Attribute Spotify on likes and insights, and reword home page links"
```

---

### Task 5: Discord bot

**Files:**
- Modify: `apps/discord-bot/src/lib/format.ts`
- Modify: `apps/discord-bot/src/commands/listento.ts` (~90, ~108-110)
- Modify: `apps/discord-bot/src/commands/listenurl.ts` (~96-98)
- Test: `apps/discord-bot/src/lib/__tests__/format.test.ts`

**Interfaces:**
- Produces, from `format.ts`:
  - `spotifyListenLink(url: string): string` returns `` `[LISTEN ON SPOTIFY](${url})` ``
  - `embedFooterText(hint: string, creditSpotify: boolean): string` returns `` `Album art and details from Spotify · ${hint}` `` when `creditSpotify`, else `hint` unchanged.
  - `formatStreamingLinks` uses `spotifyListenLink` for its Spotify part; order and other labels unchanged.

- [ ] **Step 1: Write the failing tests** (update any existing assertion that expects `[Spotify](`):

```ts
describe('spotifyListenLink', () => {
  it('uses the wording Spotify requires', () => {
    expect(spotifyListenLink('https://open.spotify.com/album/1')).toBe('[LISTEN ON SPOTIFY](https://open.spotify.com/album/1)');
  });
});

describe('formatStreamingLinks', () => {
  it('words the Spotify link as Spotify requires and leaves the others alone', () => {
    expect(formatStreamingLinks({
      pageUrl: 'https://album.link/x',
      spotifyUrl: 'https://open.spotify.com/album/1',
      appleUrl: 'https://music.apple.com/x',
    })).toBe('[SongLink](https://album.link/x) • [LISTEN ON SPOTIFY](https://open.spotify.com/album/1) • [Apple Music](https://music.apple.com/x)');
  });
});

describe('embedFooterText', () => {
  it('credits Spotify ahead of the hint when the embed shows Spotify content', () => {
    expect(embedFooterText('Type /listento to find an album', true)).toBe('Album art and details from Spotify · Type /listento to find an album');
  });
  it('leaves the hint alone when it does not', () => {
    expect(embedFooterText('Type /listenurl to fetch another URL.', false)).toBe('Type /listenurl to fetch another URL.');
  });
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `pnpm --filter @listentomore/discord-bot test`
Expected: FAIL, `spotifyListenLink` is not exported.

- [ ] **Step 3: Implement the two helpers and update `formatStreamingLinks`.**

- [ ] **Step 4: Use them in the commands**

- `listento.ts`: the fallback link becomes `spotifyListenLink(spotifyResult.url)`; the footer becomes `embedFooterText('Type /listento to find an album', true)` (title, year, and thumbnail all come from Spotify). `listenlast` delegates here and needs no change.
- `listenurl.ts`: the footer becomes `embedFooterText('Type /listenurl to fetch another URL.', creditSpotify)` with `creditSpotify = parseStreamingUrl(songUrl).platform === 'spotify'` (import `parseStreamingUrl` from `@listentomore/streaming-links`). A Spotify URL yields Spotify names and, for albums, Spotify art; an Apple Music URL yields Apple names and no thumbnail (Review Focus 5). Confirm this against `packages/services/streaming-links/src/index.ts:325-540` before relying on it, and say so in the report if it doesn't hold.
- `whois.ts`, `whatis.ts`, `ask.ts`: read each and confirm it shows no Spotify art or Spotify-supplied text. Expected: no change.

- [ ] **Step 5: Run tests and typecheck**

Run: `pnpm --filter @listentomore/discord-bot test` and `pnpm --filter @listentomore/discord-bot typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/discord-bot/src
git commit -m "Credit Spotify in Discord bot messages"
```

---

### Task 6: Delete the Spotify-backed v1 API routes

**Files:**
- Delete: `apps/web/src/api/v1/album.ts`, `apps/web/src/api/v1/artist.ts`, `apps/web/src/api/v1/links.ts`
- Modify: `apps/web/src/api/v1/index.ts`
- Modify: `apps/web/src/api/index.ts` (the `endpoints.v1` overview)
- Modify: `docs/API.md`
- Modify: `README.md:47-48`
- Modify: `apps/web/src/__tests__/middleware/session-scope.test.ts:254-260`
- Test: `apps/web/src/__tests__/handlers/v1-routes.test.ts`

**Interfaces:**
- Consumes: nothing from other tasks. Independent of Tasks 1-5.

- [ ] **Step 1: Write the failing test**

Use the worker harness from `session-scope.test.ts` (import the worker, same env, same `Database.prototype` spies), and add `vi.spyOn(Database.prototype, 'validateApiKey')` resolving to a standard-tier `ParsedApiKey` with `scopes: ['read']` (build the object from the `ApiKey` type in `packages/db/src/schema.ts`). Stub whatever else `requireAuth`'s rate limiter and usage logging call on `Database` so requests reach the router. Send `X-API-Key: test-key`.

- `removed routes return 404 with a valid key`: `it.each` over `/api/v1/album?artist=a&album=b`, `/api/v1/album/recommendations?artist=a&album=b`, `/api/v1/artist?q=a`, `/api/v1/links?artist=a&album=b`; status `404`.
- `removed routes still return 401 without a key`: same four paths, no header; status `401`.
- `genre still responds`: `GET /api/v1/genre` with the key; status `400`, body `{ error: 'Missing required parameter: q' }`.
- `ask still responds`: `POST /api/v1/ask` with the key and JSON body `{}`; status `400`, body `{ error: 'Missing required field: question' }`.
- `random-fact still responds`: `GET /api/v1/random-fact` with the key and an empty mock KV; status `503`, body `error` is `'No facts available'`.
- `the overview no longer lists the removed routes`: `GET /api` with the key; `Object.keys(body.endpoints.v1)` equals `['genre', 'ask', 'randomFact']`.

- [ ] **Step 2: Run and confirm failure**

Run: `pnpm --filter @listentomore/web exec vitest run src/__tests__/handlers/v1-routes.test.ts`
Expected: the 404 and overview tests FAIL; the others pass.

- [ ] **Step 3: Delete the three route files and their imports and mounts in `v1/index.ts`.** Trim the `endpoints.v1` object in `api/index.ts` to `genre`, `ask`, `randomFact`.

- [ ] **Step 4: Remove code only those routes used.** `grep -rn` each helper, type, and import the deleted files referenced. Remove what has no remaining caller. Do not remove shared services (`spotify`, `spotifyStreaming`, `streamingLinks`, `ai` are all used elsewhere). `pnpm typecheck` flags leftovers through `noUnusedLocals`.

- [ ] **Step 5: Point the session-scope test at a kept route**: `/api/v1/genre?q=a`, same assertions.

- [ ] **Step 6: Update the docs**

- `docs/API.md`: remove the Album, Album Recommendations, Streaming Links, and Artist rows, table-of-contents entries, and sections; replace the Authentication example that calls `/api/v1/album` with one calling `/api/v1/genre?q=shoegaze`; fix any error example that uses a removed route; add a changelog entry `### v1.2.0 (December 2026)`, marked as a breaking change: "Removed `/api/v1/album`, `/api/v1/album/recommendations`, `/api/v1/artist`, and `/api/v1/links`. Spotify's Developer Policy does not allow offering its metadata or cover art through a standalone API."
- `README.md`: reword the REST API paragraph so it describes what remains (genre summaries, the music chat, random facts) and keeps the link to `docs/API.md`.
- Leave `docs/_ARCHIVE/` untouched.

- [ ] **Step 7: Run everything**

Run: `pnpm --filter @listentomore/web test` and `pnpm typecheck`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A apps/web/src/api apps/web/src/__tests__ docs/API.md README.md
git commit -m "Remove the v1 API routes that returned Spotify data"
```

---

### Task 7: Rendered check and `/about` screenshot (run by the controller, not a subagent)

**Files:**
- Modify: `apps/web/public/images/about/album.webp`

- [ ] **Step 1: Full suite.** `pnpm test` and `pnpm typecheck` from the repo root. Expected: PASS.

- [ ] **Step 2: Start local dev.** `pnpm dev` (needs `apps/web/.dev.vars`), following the header of `apps/web/scripts/about-shots.mjs` for the local D1 migration and the seeded public user.

- [ ] **Step 3: Screenshot the six surfaces** with `node /Users/rian/git/product-ai/.claude/skills/designing-web-ui/scripts/shoot.mjs <url> <out-dir>` (desktop and phone, light and dark): `/album/6dVIqQ8qmQ5GBnJ9shOYGE`, an artist page, `/album?q=dummy`, `/artist?q=portishead`, `/u/bordesak/likes`, `/u/bordesak/insights`. Read every screenshot and confirm: black logo in light, white in dark; logo at least 70px wide with clear space; nothing overflowing at phone width; set line present under each Spotify set and absent from the home page and stats sections; corners 8px on desktop and 4px on phone; no hover tilt on search results.

- [ ] **Step 4: Re-capture the About album tile.** `pnpm --filter @listentomore/web run about-shots`, keep only the change to `album.webp` (`git checkout` the other five if they changed), and run `pnpm --filter @listentomore/web exec vitest run src/__tests__/pages/about-images.test.ts`. Expected: PASS.

- [ ] **Step 5: Discord payload check.** Read the `listento` and `listenurl` message payloads in the code after Task 5 and confirm the content line and footer read as the spec says. No icon is involved, so the payload shows everything.

- [ ] **Step 6: Commit**

```bash
git add apps/web/public/images/about/album.webp
git commit -m "Re-capture the About page album screenshot"
```

---

## After the plan

Not part of this build; each needs the owner:

- Deploy the web Worker and the Discord bot (separately) before 2027-01-07.
- After the bot deploys, capture a real `/listento` message and replace the `/discord` page image on `file.elezea.com`.
- A release, if the owner wants one, follows the release-notes contract in `AGENTS.md`.
