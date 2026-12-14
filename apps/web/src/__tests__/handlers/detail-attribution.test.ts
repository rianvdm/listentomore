// ABOUTME: Tests Spotify attribution on the album and artist detail pages: the logo under the cover or photo,
// ABOUTME: and the Spotify link worded as Spotify requires, server-rendered and rewritten by the album script.

import { describe, it, expect } from 'vitest';
import { AlbumDetailPage } from '../../pages/album/detail';
import { ArtistDetailPage } from '../../pages/artist/detail';
import { runPageScript } from '../utils/page-script';

const ALBUM = {
  id: '6dVIqQ8qmQ5GBnJ9shOYGE',
  name: 'OK Computer',
  artist: 'Radiohead',
  artistId: '4Z8W4fKeB5YxbusRsdQVPb',
  image: 'https://i.scdn.co/image/cover',
  releaseYear: '1997',
  genres: [],
  spotifyUrl: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
};

const ARTIST = {
  id: '4Z8W4fKeB5YxbusRsdQVPb',
  name: 'Radiohead',
  image: 'https://i.scdn.co/image/photo',
  genres: [],
  spotifyUrl: 'https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb',
};

// The cover and the logo share one detail-cover wrapper, cover first: no </div> may fall between them.
const INSIDE_WRAPPER = String.raw`(?:(?!<\/div>)[\s\S])*?`;
const LOGO_UNDER_COVER = new RegExp(
  `<div class="detail-cover">${INSIDE_WRAPPER}<img[^>]*class="spotify-art"${INSIDE_WRAPPER}class="spotify-logo"${INSIDE_WRAPPER}<\\/div>`,
);
const ALBUM_LINK = '<a href="https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>';
// The markup, not the bare class name: Layout inlines the stylesheet, which names .spotify-logo on every page.
const LOGO_MARKUP = 'class="spotify-logo"';

function albumHtml(): string {
  return AlbumDetailPage({ album: ALBUM }).toString();
}

function artistHtml(): string {
  return ArtistDetailPage({ artist: ARTIST }).toString();
}

describe('Album detail page Spotify attribution', () => {
  it('album page puts the logo under the cover', () => {
    expect(albumHtml()).toMatch(LOGO_UNDER_COVER);
  });

  it('album page words the server-rendered Spotify link as Spotify requires', () => {
    const html = albumHtml();
    expect(html).toMatch(
      /id="streaming-links">\s*<a href="https:\/\/open\.spotify\.com\/album\/6dVIqQ8qmQ5GBnJ9shOYGE" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗<\/a>/,
    );
    expect(html).not.toMatch(/>\s*Spotify ↗/);
  });

  it('album script keeps the Spotify link first and the other links unchanged', async () => {
    const run = await runPageScript(albumHtml(), {
      authenticated: false,
      responses: {
        '/api/internal/streaming-links': {
          data: { appleUrl: 'https://music.apple.com/x', songlinkUrl: 'https://album.link/x' },
        },
      },
    });

    expect(run.html('streaming-links')).toBe(
      `${ALBUM_LINK}<br/>` +
        '<a href="https://music.apple.com/x" target="_blank" rel="noopener noreferrer">Apple Music ↗</a><br/>' +
        '<a href="https://album.link/x" target="_blank" rel="noopener noreferrer">More services ↗</a><br/>',
    );
  });

  it('album script falls back to the Spotify link alone when streaming links fail', async () => {
    const run = await runPageScript(albumHtml(), { authenticated: false });

    expect(run.html('streaming-links')).toBe(ALBUM_LINK);
  });
});

describe('Artist detail page Spotify attribution', () => {
  it('artist page puts the logo under the photo', () => {
    expect(artistHtml()).toMatch(LOGO_UNDER_COVER);
  });

  it('artist page links to the artist on Spotify after the popular albums', () => {
    const html = artistHtml();
    const link =
      '<p><a href="https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a></p>';
    const linkAt = html.indexOf(link);

    expect(linkAt).toBeGreaterThan(html.indexOf('id="popular-albums"'));
    // Last child of the no-wrap-text column: the column and the wrapper close right after it, then similar artists start.
    expect(html.slice(linkAt + link.length)).toMatch(/^<\/div><\/div><div id="similar-artists"/);
  });
});

describe('Detail not-found pages', () => {
  it('not-found pages carry no Spotify logo', () => {
    const albumNotFound = AlbumDetailPage({ album: null, error: 'Album not found' }).toString();
    const artistNotFound = ArtistDetailPage({ artist: null, error: 'Artist not found' }).toString();

    expect(albumNotFound).not.toContain(LOGO_MARKUP);
    expect(artistNotFound).not.toContain(LOGO_MARKUP);
  });
});
