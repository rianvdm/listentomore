// ABOUTME: Tests Spotify attribution on album and artist search: a set line under the results that opens the same
// ABOUTME: search on Spotify, revealed only once Spotify results render, and the spotify-art class on result images.

import { describe, it, expect } from 'vitest';
import { AlbumSearchPage } from '../../pages/album/search';
import { ArtistSearchPage } from '../../pages/artist/search';
import { runPageScript, type StubResponses } from '../utils/page-script';

// Picks each search page's own inline script out of the Layout's.
const SEARCH_SCRIPT = "internalFetch('/api/internal/search";
const HIDDEN_SET_LINE = /<div[^>]*class="spotify-set-line"[^>]*id="spotify-set-line"[^>]*hidden/;
// The markup, not the bare class name: Layout inlines the stylesheet, which names .spotify-set-line on every page.
const SET_LINE_MARKUP = 'spotify-set-line"';

const cases = [
  {
    name: 'album',
    render: (query: string) => AlbumSearchPage({ query }).toString(),
    result: { id: 'a1', name: 'Dummy', artist: 'Portishead', image: 'https://i.scdn.co/image/a', releaseDate: '1994-08-22' },
    imageMarkup: /<img[^>]*class="track-image spotify-art"[^>]*>/,
  },
  {
    name: 'artist',
    render: (query: string) => ArtistSearchPage({ query }).toString(),
    result: { id: 'r1', name: 'Portishead', image: 'https://i.scdn.co/image/p' },
    // Artist photos stay round; the no-crop rule covers album artwork only.
    imageMarkup: /<img[^>]*class="track-image spotify-art"[^>]*style="border-radius:50%;"[^>]*>/,
  },
];

describe.each(cases)('$name search attribution', ({ name, render, result, imageMarkup }) => {
  function run(responses: StubResponses) {
    return runPageScript(render('Portishead'), { authenticated: false, responses, marker: SEARCH_SCRIPT });
  }

  it(`${name} search renders a hidden set line pointing at the same search on Spotify`, () => {
    const html = render('AC/DC');
    expect(html).toMatch(HIDDEN_SET_LINE);
    expect(html).toContain('href="https://open.spotify.com/search/AC%2FDC"');
  });

  it(`${name} search without a query renders no set line`, () => {
    expect(render('')).not.toContain(SET_LINE_MARKUP);
  });

  it(`${name} search shows the set line once results render`, async () => {
    const page = await run({ '/api/internal/search': { data: [result] } });
    expect(page.prop('spotify-set-line', 'hidden')).toBe(false);
    expect(page.html('search-results')).toMatch(imageMarkup);
  });

  it(`${name} search keeps the set line hidden with no results`, async () => {
    const page = await run({ '/api/internal/search': { data: [] } });
    expect(page.html('search-results')).toContain('found for');
    expect(page.prop('spotify-set-line', 'hidden')).toBeUndefined();
  });

  it(`${name} search keeps the set line hidden when the search fails`, async () => {
    const page = await run({ '/api/internal/search': { error: 'boom' } });
    expect(page.html('search-results')).toContain('Search failed');
    expect(page.prop('spotify-set-line', 'hidden')).toBeUndefined();
  });
});
