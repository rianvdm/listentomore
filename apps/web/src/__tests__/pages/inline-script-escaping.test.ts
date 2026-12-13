// ABOUTME: Tests that page scripts keep hostile values inert: a query or API value can't close the inline
// ABOUTME: script element, and values written into innerHTML come out escaped in text and attributes.

import { describe, it, expect } from 'vitest';
import { AlbumSearchPage } from '../../pages/album/search';
import { ArtistSearchPage } from '../../pages/artist/search';
import { UserLikesPage } from '../../pages/user/likes';
import { escapeHtmlScript } from '../../utils/client-scripts';
import { runPageScript, type StubResponses } from '../utils/page-script';
import type { LovedTrack, TopArtist } from '@listentomore/lastfm';

const SCRIPT_BREAKOUT = '</script><script>alert(1)</script>';
const BREAKOUT_MARKUP = '</script><script>alert(1)';
const IMG_INJECTION = '<img src=x onerror=alert(1)>';

// Picks each search page's own inline script out of the Layout's.
const SEARCH_SCRIPT = "internalFetch('/api/internal/search";

const searchPages = [
  { name: 'album', render: (query: string) => AlbumSearchPage({ query }).toString() },
  { name: 'artist', render: (query: string) => ArtistSearchPage({ query }).toString() },
];

describe.each(searchPages)('$name search escaping', ({ render }) => {
  it('keeps a script-closing query inside the script', async () => {
    const html = render(SCRIPT_BREAKOUT);
    expect(html).not.toContain(BREAKOUT_MARKUP);
    const run = await runPageScript(html, {
      authenticated: false,
      responses: { '/api/internal/search': { data: [] } },
      marker: SEARCH_SCRIPT,
    });
    expect(run.fetches[0]).toContain(encodeURIComponent(SCRIPT_BREAKOUT));
  });

  it('escapes the query in the no-results message', async () => {
    const run = await runPageScript(render(IMG_INJECTION), {
      authenticated: false,
      responses: { '/api/internal/search': { data: [] } },
      marker: SEARCH_SCRIPT,
    });
    expect(run.html('search-results')).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(run.html('search-results')).not.toContain('<img src=x');
  });
});

describe('album search result escaping', () => {
  it('escapes a hostile result name and artist in text and attributes', async () => {
    const hostile = '"><img src=x onerror=alert(1)>';
    const run = await runPageScript(AlbumSearchPage({ query: 'x' }).toString(), {
      authenticated: false,
      responses: {
        '/api/internal/search': {
          data: [{ id: 'a1', name: hostile, artist: hostile, image: 'https://i.scdn.co/image/a', releaseDate: '1994' }],
        },
      },
      marker: SEARCH_SCRIPT,
    });
    expect(run.html('search-results')).not.toContain('<img src=x');
    // The card itself rendered (not the error fallback), with the name escaped in its text and its alt.
    const escaped = '&quot;&gt;&lt;img src=x onerror=alert(1)&gt;';
    expect(run.html('search-results')).toContain(`<p class="track-name">${escaped}</p>`);
    expect(run.html('search-results')).toContain(`alt="${escaped}"`);
  });
});

describe('likes page escaping', () => {
  const lovedTrack = (title: string): LovedTrack => ({
    artist: 'Portishead',
    title,
    image: null,
    dateLiked: '1 Dec 2026',
    songUrl: 'https://www.last.fm/music/Portishead/_/Roads',
  });
  const topArtists: TopArtist[] = [
    { name: 'Portishead', playcount: 42, url: 'https://www.last.fm/music/Portishead', image: '', tags: [], bio: '' },
  ];

  function render(title = 'Roads'): string {
    return UserLikesPage({
      username: 'testuser',
      lastfmUsername: 'testuser',
      lovedTracks: [lovedTrack(title)],
      topArtists,
    }).toString();
  }

  function run(responses: StubResponses) {
    return runPageScript(render(), { authenticated: false, responses });
  }

  it('keeps a script-closing track title inside the script', () => {
    expect(render(SCRIPT_BREAKOUT)).not.toContain(BREAKOUT_MARKUP);
  });

  it('escapes a hostile Spotify image URL in the swapped image', async () => {
    const page = await run({
      '/api/internal/search': {
        data: [{ image: 'https://i.scdn.co/x" onerror="alert(1)', url: 'https://open.spotify.com/track/1' }],
      },
    });
    expect(page.html('loved-image-0')).toContain('class="spotify-art"');
    expect(page.html('loved-image-0')).not.toContain('" onerror="alert(1)');
  });

  it('escapes a hostile recommended artist name', async () => {
    const page = await run({
      '/api/internal/user-recommendations': {
        data: [{ id: 'r1', name: IMG_INJECTION, image: 'https://i.scdn.co/image/r', basedOn: IMG_INJECTION }],
      },
    });
    expect(page.html('recommended-artists')).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(page.html('recommended-artists')).not.toContain('<img src=x');
  });
});

describe('shared client escapeHtml', () => {
  function escapeHtml(value: unknown): string {
    const fn = new Function(`${escapeHtmlScript}\nreturn escapeHtml;`)() as (value: unknown) => string;
    return fn(value);
  }

  it('escapes the five HTML-significant characters', () => {
    expect(escapeHtml('<a href="x">\'&')).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  });

  it('returns an empty string for null and undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('stringifies numbers', () => {
    expect(escapeHtml(1994)).toBe('1994');
  });
});

describe('shared client safeLinkUrl', () => {
  function safeLinkUrl(value: unknown): string {
    const fn = new Function(`${escapeHtmlScript}\nreturn safeLinkUrl;`)() as (value: unknown) => string;
    return fn(value);
  }

  it('passes an HTTPS URL through, escaped for an attribute', () => {
    expect(safeLinkUrl('https://open.spotify.com/album/1?si=a&b="c"')).toBe(
      'https://open.spotify.com/album/1?si=a&amp;b=&quot;c&quot;',
    );
  });

  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'data:text/html,x', 'http://example.com', '//example.com', ''])(
    'rejects %j',
    (url) => {
      expect(safeLinkUrl(url)).toBe('');
    },
  );

  it('rejects null and undefined', () => {
    expect(safeLinkUrl(null)).toBe('');
    expect(safeLinkUrl(undefined)).toBe('');
  });
});

describe('provider links', () => {
  it('never turns a javascript: URL from the Spotify search into a loved-track link', async () => {
    const lovedTracks = [{ artist: 'Portishead', title: 'Roads' }] as unknown as LovedTrack[];
    const html = UserLikesPage({
      username: 'viewer',
      lastfmUsername: 'viewer',
      lovedTracks,
      topArtists: [] as TopArtist[],
    } as Parameters<typeof UserLikesPage>[0]).toString();
    const run = await runPageScript(html, {
      authenticated: false,
      responses: { '/api/internal/search': { data: [{ image: null, url: 'javascript:alert(1)' }] } },
    });
    expect(run.html('loved-links-0')).not.toContain('javascript:');
  });
});
