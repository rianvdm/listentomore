// ABOUTME: Tests the shared Spotify attribution pieces: wording, URLs, logo markup, set line, and the styles they rely on.
// ABOUTME: Also guards the theme colour, which must not be Spotify green.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Layout } from '../../../components/layout';
import { SpotifyListenLink, SpotifyLogo, SpotifySetLine } from '../../../components/ui';
import { globalStyles } from '../../../styles/globals';
import {
  SPOTIFY_HOME_URL, SPOTIFY_LISTEN_LABEL, SPOTIFY_OPEN_LABEL, spotifySearchUrl,
} from '../../../utils/spotify-attribution';

const PUBLIC_DIR = path.join(__dirname, '../../../../public');

describe('spotify attribution wording and URLs', () => {
  it('uses the strings Spotify permits', () => {
    expect(SPOTIFY_LISTEN_LABEL).toBe('Listen on Spotify ↗');
    expect(SPOTIFY_OPEN_LABEL).toBe('Open Spotify ↗');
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
  it('never builds a link whose parsed path drops the query', () => {
    // "." and ".." are dot segments: a URL parser would collapse /search/. to /search/.
    expect(spotifySearchUrl('.')).toBe('https://open.spotify.com/');
    expect(spotifySearchUrl('..')).toBe('https://open.spotify.com/');
    expect(new URL(spotifySearchUrl('...')).pathname).toBe('/search/...');
    expect(new URL(spotifySearchUrl('AC/DC')).pathname).toBe('/search/AC%2FDC');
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
    expect(html).toMatch(/<a href="https:\/\/open\.spotify\.com\/search\/a%20b" target="_blank" rel="noopener noreferrer">Open Spotify ↗<\/a>/);
  });
  it('renders a visible set line when hidden is not set', () => {
    expect(SpotifySetLine({ id: 'y', href: SPOTIFY_HOME_URL }).toString()).not.toMatch(/\shidden/);
  });
  it('renders the listen link', () => {
    expect(SpotifyListenLink({ href: 'https://open.spotify.com/album/1' }).toString())
      .toBe('<a href="https://open.spotify.com/album/1" target="_blank" rel="noopener noreferrer">Listen on Spotify ↗</a>');
  });
});

describe('styles and theme colour', () => {
  it('defines the attribution and artwork rules', () => {
    expect(globalStyles).toMatch(/\.spotify-set-line\[hidden\]\s*\{[^}]*display:\s*none/);
    expect(globalStyles).toMatch(/\[data-theme='dark'\] \.spotify-logo-light\s*\{[^}]*display:\s*none/);
    expect(globalStyles).toMatch(/\.spotify-art:hover\s*\{[^}]*transform:\s*none/);
    expect(globalStyles).toMatch(/\.spotify-art--small\s*\{[^}]*border-radius:\s*4px/);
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
