// ABOUTME: Tests Spotify attribution on the likes page: set lines under loved tracks and recommended artists,
// ABOUTME: revealed only once Spotify art renders, the spotify-art class on Spotify images, and the listen link wording.

import { describe, it, expect } from 'vitest';
import { UserLikesPage } from '../../pages/user/likes';
import { runPageScript, type StubResponses } from '../utils/page-script';
import type { LovedTrack, TopArtist } from '@listentomore/lastfm';

const LOVED_TRACKS: LovedTrack[] = [
  {
    artist: 'Portishead',
    title: 'Roads',
    image: 'https://lastfm.freetls.fastly.net/roads.jpg',
    dateLiked: '1 Dec 2026',
    songUrl: 'https://www.last.fm/music/Portishead/_/Roads',
  },
  { artist: 'Low', title: 'Lullaby', image: null, dateLiked: '30 Nov 2026', songUrl: 'https://www.last.fm/music/Low/_/Lullaby' },
];

const TOP_ARTISTS: TopArtist[] = [
  { name: 'Portishead', playcount: 42, url: 'https://www.last.fm/music/Portishead', image: '', tags: [], bio: '' },
];

function render({ lovedTracks = LOVED_TRACKS, topArtists = TOP_ARTISTS } = {}): string {
  return UserLikesPage({ username: 'testuser', lastfmUsername: 'testuser', lovedTracks, topArtists }).toString();
}

function run(responses: StubResponses) {
  return runPageScript(render(), { authenticated: false, responses });
}

// The set line's markup: its opening tag (attributes in any order) and the link inside it.
function setLine(html: string, id: string): { tag: string; body: string } | null {
  const match = html.match(new RegExp(`(<div[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)</div>`));
  return match ? { tag: match[1], body: match[2] } : null;
}

describe('likes page Spotify attribution', () => {
  it('renders both set lines hidden, pointing at Spotify', () => {
    const html = render();
    for (const id of ['loved-spotify-set-line', 'recommended-spotify-set-line']) {
      const line = setLine(html, id);
      expect(line, id).not.toBeNull();
      expect(line!.tag).toMatch(/\shidden(?:[\s=>])/);
      expect(line!.body).toContain('href="https://open.spotify.com/"');
    }
  });

  it('renders no loved set line when there are no loved tracks', () => {
    expect(render({ lovedTracks: [] })).not.toContain('id="loved-spotify-set-line"');
  });

  it('renders no recommended set line when there are no top artists', () => {
    expect(render({ topArtists: [] })).not.toContain('id="recommended-spotify-set-line"');
  });

  it('leaves the server-rendered Last.fm image without the spotify-art class', () => {
    const html = render();
    expect(html).toMatch(/<img src="https:\/\/lastfm\.freetls\.fastly\.net\/roads\.jpg"/);
    expect(html).not.toMatch(/<img[^>]*roads\.jpg[^>]*spotify-art/);
  });

  it("shows the loved set line once a track's Spotify art lands", async () => {
    const page = await run({
      '/api/internal/search': { data: [{ image: 'https://i.scdn.co/image/t', url: 'https://open.spotify.com/track/1' }] },
    });
    expect(page.html('loved-image-0')).toContain('class="spotify-art"');
    expect(page.html('loved-links-0')).toContain(
      '<a href="https://open.spotify.com/track/1" target="_blank" rel="noopener noreferrer">Listen on Spotify ↗</a>',
    );
    expect(page.html('loved-links-0')).not.toContain('Listen ↗');
    expect(page.prop('loved-spotify-set-line', 'hidden')).toBe(false);
  });

  // A link alone leaves the Last.fm art in place, so the set shows no Spotify art to attribute.
  it('keeps the loved set line hidden when a match has a link but no art', async () => {
    const page = await run({
      '/api/internal/search': { data: [{ image: null, url: 'https://open.spotify.com/track/1' }] },
    });
    expect(page.html('loved-links-0')).toContain(
      '<a href="https://open.spotify.com/track/1" target="_blank" rel="noopener noreferrer">Listen on Spotify ↗</a>',
    );
    expect(page.html('loved-image-0')).toBe('');
    expect(page.prop('loved-spotify-set-line', 'hidden')).toBeUndefined();
  });

  it('keeps the loved set line hidden when no track matches on Spotify', async () => {
    const page = await run({ '/api/internal/search': { data: [] } });
    expect(page.prop('loved-spotify-set-line', 'hidden')).toBeUndefined();
    expect(page.html('loved-image-0')).toBe('');
  });

  it('shows the recommended set line when an artist has a Spotify image', async () => {
    const page = await run({
      '/api/internal/user-recommendations': {
        data: [
          { id: 'r1', name: 'Tricky', image: 'https://i.scdn.co/image/r', basedOn: 'Portishead' },
          { id: null, name: 'Lamb', image: null, basedOn: 'Portishead' },
        ],
      },
    });
    expect(page.html('recommended-artists')).toContain('class="track-image spotify-art"');
    expect(page.prop('recommended-spotify-set-line', 'hidden')).toBe(false);
  });

  it('keeps the recommended set line hidden when no artist has a Spotify image', async () => {
    const page = await run({
      '/api/internal/user-recommendations': {
        data: [
          { id: 'r1', name: 'Tricky', image: null, basedOn: 'Portishead' },
          { id: null, name: 'Lamb', image: null, basedOn: 'Portishead' },
        ],
      },
    });
    expect(page.html('recommended-artists')).toContain('Tricky');
    expect(page.prop('recommended-spotify-set-line', 'hidden')).toBeUndefined();
  });
});
