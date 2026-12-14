// Formatting utilities for Discord bot

/**
 * Capitalize the first letter of each word
 */
export function capitalizeWords(str: string): string {
  return str.replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Build the album URL using Spotify ID (new format)
 */
export function albumUrl(spotifyId: string): string {
  return `https://listentomore.com/album/${spotifyId}`;
}

/**
 * Build the artist URL using Spotify ID (new format)
 */
export function artistUrl(spotifyId: string): string {
  return `https://listentomore.com/artist/${spotifyId}`;
}

/**
 * Build the genre URL using slug
 */
export function genreUrl(genre: string): string {
  const slug = genre.toLowerCase().replace(/\s+/g, '-');
  return `https://listentomore.com/genre/${encodeURIComponent(slug)}`;
}

/**
 * Link to one album or track on Spotify, worded as Spotify's guidelines require
 */
export function spotifyListenLink(url: string): string {
  return `[Listen on Spotify](${url})`;
}

/**
 * What an embed shows that came from Spotify: its art and names, names only, or nothing
 */
export type SpotifyCredit = 'art-and-details' | 'details' | 'none';

/**
 * Credit for a resolved streaming link. A lookup that resolved through Spotify
 * carries a Spotify URL and Spotify's names; its thumbnail, when present, is
 * Spotify's art. Without a Spotify URL the names are Apple Music's.
 */
export function spotifyCreditFor(links: {
  spotifyUrl?: string | null;
  thumbnailUrl?: string | null;
}): SpotifyCredit {
  if (!links.spotifyUrl) return 'none';
  return links.thumbnailUrl ? 'art-and-details' : 'details';
}

/**
 * Embed footer text, crediting Spotify ahead of the hint for what the embed
 * shows from Spotify. Text only: Discord gets no logo.
 */
export function embedFooterText(hint: string, credit: SpotifyCredit): string {
  if (credit === 'art-and-details') return `Album art and details from Spotify · ${hint}`;
  if (credit === 'details') return `Details from Spotify · ${hint}`;
  return hint;
}

/**
 * Format streaming links as a compact line for Discord messages
 */
export function formatStreamingLinks(links: {
  pageUrl?: string;
  spotifyUrl?: string;
  appleUrl?: string;
  deezerUrl?: string;
}): string {
  const parts: string[] = [];

  if (links.pageUrl) parts.push(`[SongLink](${links.pageUrl})`);
  if (links.spotifyUrl) parts.push(spotifyListenLink(links.spotifyUrl));
  if (links.appleUrl) parts.push(`[Apple Music](${links.appleUrl})`);
  if (links.deezerUrl) parts.push(`[Deezer](${links.deezerUrl})`);

  return parts.join(' • ');
}
