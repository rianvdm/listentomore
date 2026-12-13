// ABOUTME: Spotify attribution components: the official logo, the line that closes a set of Spotify content, and the listen link.
// ABOUTME: The logo files are Spotify's own, used unmodified; CSS in globals.ts picks the black or white file per theme.

import { SPOTIFY_LISTEN_LABEL, SPOTIFY_OPEN_LABEL } from '../../utils/spotify-attribution';

// Width only, so the height follows the file's own aspect ratio.
const LOGO_WIDTH = 78;

export function SpotifyLogo() {
  return (
    <span class="spotify-logo">
      <img class="spotify-logo-light" src="/images/spotify/Full_Logo_Black_RGB.svg" alt="Spotify" width={LOGO_WIDTH} />
      <img class="spotify-logo-dark" src="/images/spotify/Full_Logo_White_RGB.svg" alt="Spotify" width={LOGO_WIDTH} />
    </span>
  );
}

interface SpotifySetLineProps {
  id: string;
  href: string;
  // Client scripts reveal the line once the set above it has rendered.
  hidden?: boolean;
}

export function SpotifySetLine({ id, href, hidden }: SpotifySetLineProps) {
  return (
    <div class="spotify-set-line" id={id} hidden={hidden}>
      <SpotifyLogo />
      <a href={href} target="_blank" rel="noopener noreferrer">{SPOTIFY_OPEN_LABEL}</a>
    </div>
  );
}

export function SpotifyListenLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">{SPOTIFY_LISTEN_LABEL}</a>
  );
}
