// Album search page component
// Renders immediately, loads results progressively via client-side JS

import type { Context } from 'hono';
import type { User } from '@listentomore/db';
import { Layout } from '../../components/layout';
import { Input, Button, LoadingSpinner, SpotifySetLine } from '../../components/ui';
import { escapeHtmlScript } from '../../utils/client-scripts';
import { jsonForInlineScript } from '../../utils/inline-script';
import { spotifySearchUrl } from '../../utils/spotify-attribution';

interface AlbumSearchProps {
  query: string;
  internalToken?: string;
  currentUser?: User | null;
}

export function AlbumSearchPage({ query, internalToken, currentUser }: AlbumSearchProps) {
  return (
    <Layout title="Search Albums" description="Search for albums on Spotify" noindex internalToken={internalToken} currentUser={currentUser}>
      <h1>💿 Search Albums</h1>

      {/* Search Form */}
      <form id="search-form" action="/album" method="get">
        <Input
          type="text"
          name="q"
          placeholder="Search for an album..."
          value={query}
          style={{ maxWidth: '300px' }}
        />
        <Button type="submit">Search</Button>
      </form>

      {/* Results container - populated by JS */}
      {query ? (
        <div class="section">
          <h2 class="section-title">Results for "{query}"</h2>
          <div id="search-results">
            <LoadingSpinner />
          </div>
          {/* Closes the set of Spotify results; the script reveals it once results render */}
          <SpotifySetLine id="spotify-set-line" href={spotifySearchUrl(query)} hidden />
        </div>
      ) : (
        <div class="section text-center">
          <p class="text-muted">
            Enter an album name to search.
          </p>
        </div>
      )}

      {/* Progressive loading script */}
      {query && (
        <script dangerouslySetInnerHTML={{ __html: `
          ${escapeHtmlScript}
          (function() {
            var query = ${jsonForInlineScript(query)};
            var container = document.getElementById('search-results');

            internalFetch('/api/internal/search?type=album&q=' + encodeURIComponent(query))
              .then(function(r) { return r.json(); })
              .then(function(response) {
                if (response.error) throw new Error(response.error);
                var results = response.data || [];

                if (results.length === 0) {
                  container.innerHTML = '<p class="text-center text-muted mt-4">No albums found for "' + escapeHtml(query) + '". Try a different search term.</p>';
                  return;
                }

                var html = '<div class="track-grid">';
                results.forEach(function(album) {
                  var year = album.releaseDate ? album.releaseDate.split('-')[0] : '';
                  html += '<a href="/album/' + escapeHtml(album.id) + '" class="track">';
                  if (album.image) {
                    html += '<img src="' + escapeHtml(album.image) + '" alt="' + escapeHtml(album.name) + '" class="track-image spotify-art" loading="lazy" onerror="this.onerror=null;this.src=\\'https://file.elezea.com/noun-no-image.png\\'" />';
                  } else {
                    html += '<div class="track-image" style="background:rgba(var(--c-accent-rgb),0.2);display:flex;align-items:center;justify-content:center;font-size:2rem;">' + escapeHtml(album.name.charAt(0)) + '</div>';
                  }
                  html += '<div class="track-content">';
                  html += '<p class="track-artist">' + escapeHtml(album.artist) + '</p>';
                  html += '<p class="track-name">' + escapeHtml(album.name) + '</p>';
                  if (year) html += '<p class="track-album">' + escapeHtml(year) + '</p>';
                  html += '</div></a>';
                });
                html += '</div>';
                container.innerHTML = html;
                document.getElementById('spotify-set-line').hidden = false;
              })
              .catch(function(e) {
                console.error('Search error:', e);
                container.innerHTML = '<p class="error-message">Search failed. Please try again.</p>';
              });
          })();
        ` }} />
      )}
    </Layout>
  );
}

// Route handler - renders immediately, no API call
export async function handleAlbumSearch(c: Context) {
  const query = c.req.query('q') || '';
  const internalToken = c.get('internalToken') as string;
  const currentUser = c.get('currentUser');
  return c.html(<AlbumSearchPage query={query} internalToken={internalToken} currentUser={currentUser} />);
}
