// ABOUTME: One source for the wording and URLs of links to Spotify, shared by components and client scripts.
// ABOUTME: Spotify's guidelines permit only these wordings (printed there in capitals; case is our choice); see docs/superpowers/specs/2026-12-11-spotify-attribution-design.md.

// For a link to one album, artist, or track.
export const SPOTIFY_LISTEN_LABEL = 'Listen on Spotify ↗';

// For the link that closes a set of Spotify content.
export const SPOTIFY_OPEN_LABEL = 'Open Spotify ↗';

export const SPOTIFY_HOME_URL = 'https://open.spotify.com/';

// A Spotify search for the query, encoded as a single path segment. A blank query opens Spotify's home page,
// and so does "." or "..": URL parsers resolve those as path segments, which would drop the query.
export function spotifySearchUrl(query: string): string {
  const trimmed = query.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') return SPOTIFY_HOME_URL;
  return `${SPOTIFY_HOME_URL}search/${encodeURIComponent(trimmed)}`;
}
