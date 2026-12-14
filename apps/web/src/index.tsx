// Main entry point for the Listen To More web application
// Built with Hono on Cloudflare Workers

import { Hono } from 'hono';
import type { Context } from 'hono';
import { SITE_CONFIG, CACHE_CONFIG, getTtlSeconds } from '@listentomore/config';
import { Database } from '@listentomore/db';
import { SpotifyService } from '@listentomore/spotify';
import { LastfmService } from '@listentomore/lastfm';
import { StreamingLinksService } from '@listentomore/streaming-links';
import { MusicBrainzService } from '@listentomore/musicbrainz';
import { AIService } from '@listentomore/ai';
// Note: CACHE_CONFIG and getTtlSeconds used in scheduled() for cron jobs
import {
  corsMiddleware,
  originValidationMiddleware,
  securityHeadersMiddleware,
} from './middleware/security';
import {
  authMiddleware,
  requireAuth,
  userRateLimitMiddleware,
  apiLoggingMiddleware,
} from './middleware/auth';
import { internalAuthMiddleware } from './middleware/internal-auth';
import { sessionMiddleware } from './middleware/session';
import { crawlerLoggingMiddleware } from './middleware/crawler-logging';
import { generateInternalToken } from './utils/internal-token';
import { getWaitUntil } from './utils/wait-until';
import { Layout } from './components/layout';
import { NotFoundPage } from './components/ui';
import { handleAlbumSearch } from './pages/album/search';
import { handleAlbumDetail } from './pages/album/detail';
import { handleArtistSearch } from './pages/artist/search';
import { handleArtistDetail } from './pages/artist/detail';
import { handleGenreDetail } from './pages/genre/detail';
import { handleGenreSearch } from './pages/genre/search';
import { handleUserStats } from './pages/user/stats';
import { handleUserLikes } from './pages/user/likes';
import { handleUserInsights } from './pages/user/insights';
import { handleStatsLookup } from './pages/stats/entry';
import { handleLookup } from './pages/lookup';
import { ROBOTS_TXT } from './robots';
import { handleSitemap } from './sitemap';
import { handleLogin } from './pages/auth/login';
import { handleLastfmAuth, handleLastfmCallback, handleLogout } from './pages/auth/lastfm';
import { handleAccount, handleAccountProfile, handleAccountPrivacy, handleAccountDelete } from './pages/account';
import { ToolsPage } from './pages/tools';
import { PrivacyPage } from './pages/legal/privacy';
import { TermsPage } from './pages/legal/terms';
import { AboutPage } from './pages/about';
import { DiscordPage } from './pages/discord';
import { getMusicBrainzLimiter } from './utils/musicbrainz-limiter';
import { enrichLinksScript } from './utils/client-scripts';
import { SPOTIFY_LISTEN_LABEL } from './utils/spotify-attribution';
import { loadCachedRecentTrack, recentTrackKey } from './utils/recent-track-cache';
import type { RecentTrackData } from './utils/recent-track-cache';
import { apiRoutes } from './api';
import type { Bindings, Variables } from './types';

/** Escape a string for safe interpolation into HTML. */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Workers custom spans API for this request, if the runtime provides one.
 * Hono's executionCtx getter throws when there is no ExecutionContext
 * (app.request() in tests), so fall back to no tracing. Hono types its own
 * ExecutionContext without `tracing`, hence the cast.
 */
function getTracing(c: Context<{ Bindings: Bindings; Variables: Variables }>): Tracing | undefined {
  try {
    return (c.executionCtx as { tracing?: Tracing }).tracing;
  } catch {
    return undefined;
  }
}

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Apply security headers to all responses
app.use('*', securityHeadersMiddleware());

// Log social crawler requests for debugging
app.use('*', crawlerLoggingMiddleware);

// Apply CORS middleware (needs to run before other middleware)
app.use('*', async (c, next) => {
  const middleware = corsMiddleware({ ENVIRONMENT: c.env.ENVIRONMENT });
  return middleware(c, next);
});

// Apply origin validation to API routes (in production)
app.use('/api/*', async (c, next) => {
  const middleware = originValidationMiddleware({ ENVIRONMENT: c.env.ENVIRONMENT });
  return middleware(c, next);
});

// Middleware to initialize services (must run before auth middleware)
app.use('*', async (c, next) => {
  // Initialize database first (needed by auth middleware)
  c.set('db', new Database(c.env.DB));

  const waitUntil = getWaitUntil(c);

  // Primary Spotify service (album/artist pages, search)
  const spotify = new SpotifyService({
    clientId: c.env.SPOTIFY_CLIENT_ID,
    clientSecret: c.env.SPOTIFY_CLIENT_SECRET,
    cache: c.env.CACHE,
    waitUntil,
  });
  c.set('spotify', spotify);

  // Secondary Spotify service for streaming-links (rate limit isolation)
  // Falls back to primary if secondary credentials not configured
  const spotifyStreaming = c.env.SPOTIFY_STREAMING_CLIENT_ID
    ? new SpotifyService({
      clientId: c.env.SPOTIFY_STREAMING_CLIENT_ID!,
      clientSecret: c.env.SPOTIFY_STREAMING_CLIENT_SECRET!,
      cache: c.env.CACHE,
      waitUntil,
    })
    : spotify;
  c.set('spotifyStreaming', spotifyStreaming);

  c.set(
    'lastfm',
    new LastfmService({
      apiKey: c.env.LASTFM_API_KEY,
      username: c.env.LASTFM_USERNAME,
      cache: c.env.CACHE,
    })
  );

  c.set(
    'streamingLinks',
    new StreamingLinksService(c.env.CACHE, {
      youtubeApiKey: c.env.YOUTUBE_API_KEY,
      appleMusic:
        c.env.APPLE_TEAM_ID && c.env.APPLE_KEY_ID && c.env.APPLE_PRIVATE_KEY
          ? {
            teamId: c.env.APPLE_TEAM_ID,
            keyId: c.env.APPLE_KEY_ID,
            privateKey: c.env.APPLE_PRIVATE_KEY,
          }
          : undefined,
      musicbrainz: new MusicBrainzService(
        c.env.CACHE,
        getMusicBrainzLimiter(c.env.MUSICBRAINZ_RATE_LIMITER)
      ),
      waitUntil,
    })
  );

  c.set(
    'ai',
    new AIService({
      openaiApiKey: c.env.OPENAI_API_KEY,
      anthropicApiKey: c.env.ANTHROPIC_API_KEY,
      cache: c.env.CACHE,
      tracing: getTracing(c),
    })
  );

  // Generate internal API token for this request (used by progressive loading)
  const internalToken = await generateInternalToken(c.env.INTERNAL_API_SECRET);
  c.set('internalToken', internalToken);

  // Initialize user session context (will be populated by session middleware)
  c.set('currentUser', null);
  c.set('isAuthenticated', false);

  await next();
});

// Apply session middleware to validate user sessions (after db is initialized).
// /api/internal/* skips the eager lookup and loads it on demand; see middleware/session.ts.
app.use('*', sessionMiddleware);

// Apply auth middleware to API routes (validates API key if present)
app.use('/api/*', authMiddleware());

// Require authentication for all API routes except auth and internal endpoints
app.use('/api/*', async (c, next) => {
  // Skip auth requirement for key creation endpoint (uses admin secret instead)
  if (c.req.path === '/api/auth/keys') {
    return next();
  }
  // Skip auth for internal endpoints (they use signed token auth instead)
  if (c.req.path.startsWith('/api/internal/')) {
    return next();
  }
  return requireAuth()(c, next);
});

// Apply user-based rate limiting to API routes (after auth, so we know the tier)
// Skip rate limiting for internal endpoints (used by page progressive loading)
app.use('/api/*', async (c, next) => {
  if (c.req.path.startsWith('/api/internal/')) {
    return next();
  }
  return userRateLimitMiddleware()(c, next);
});

// Apply API usage logging (after all other middleware)
app.use('/api/*', apiLoggingMiddleware());

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    name: SITE_CONFIG.name,
    timestamp: new Date().toISOString(),
  });
});

// robots.txt - content and rationale live in robots.ts
app.get('/robots.txt', (c) => {
  return c.text(ROBOTS_TXT, 200, {
    'Content-Type': 'text/plain',
    'Cache-Control': 'public, max-age=86400',
  });
});

// sitemap.xml - static pages plus pages with a cached AI summary; see sitemap.ts
app.get('/sitemap.xml', handleSitemap);

// Home page - different experience for logged-in vs logged-out users
app.get('/', async (c) => {
  const ai = c.get('ai');
  const internalToken = c.get('internalToken');
  const currentUser = c.get('currentUser');

  // Get day greeting for logged-in users
  const userTimezone = (c.req.raw.cf as { timezone?: string } | undefined)?.timezone || 'UTC';
  const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: userTimezone }).format(new Date());

  // Fetch random fact (cached hourly)
  const randomFact = await ai.getRandomFact().catch(() => null);

  // Logged-in user experience
  if (currentUser) {
    const username = currentUser.username || currentUser.lastfm_username;
    return c.html(
      <Layout
        title="Home"
        description="Discover music, explore albums, and track your listening habits"
        url="https://listentomore.com/"
        internalToken={internalToken}
        currentUser={currentUser}
      >
        <header class="hero" style={{ paddingBottom: '1rem' }}>
          <h1>Happy {dayName}, {currentUser.display_name || username}!</h1>
          {randomFact?.fact && (
            <p class="hero-subtitle" style={{ marginBottom: '1rem' }}>{randomFact.fact}</p>
          )}
        </header>

        <nav class="quick-links">
          <a href={`/u/${username}`} class="quick-link">📊 Your Stats</a>
          <a href={`/u/${username}/insights`} class="quick-link">🎯 Insights</a>
          <a href={`/u/${username}/likes`} class="quick-link">❤️ Likes</a>
        </nav>

        <main>
          {/* Album Search */}
          <h2 style={{ marginBottom: 0, marginTop: '1em' }}>Explore an album</h2>
          <form id="search-form" action="/album" method="get">
            <input
              type="text"
              name="q"
              placeholder="Search for an album..."
              class="input"
              style={{ maxWidth: '300px' }}
            />
            <button type="submit" class="button">Search</button>
          </form>

          {/* Community Feed */}
          <h2>What the community is listening to</h2>
          <p id="user-listens-updated" class="text-muted text-center" style={{ marginTop: '-0.5em', marginBottom: '1em' }}>Loading...</p>
          <div id="user-listens-container">
            <div class="loading-container">
              <span class="spinner">↻</span>
              <span class="loading-text">Loading...</span>
            </div>
          </div>

          {/* Progressive loading script */}
          <script dangerouslySetInnerHTML={{
            __html: `
              ${enrichLinksScript}

              (function() {
                 var MAX_ITEMS = 8;

                 function escapeHtml(str) {
                   return String(str)
                     .replace(/&/g, '&amp;')
                     .replace(/</g, '&lt;')
                     .replace(/>/g, '&gt;')
                     .replace(/"/g, '&quot;')
                     .replace(/'/g, '&#39;');
                 }

                 internalFetch('/api/internal/user-listens')
                   .then(function(res) { return res.json(); })
                   .then(function(result) {
                     var container = document.getElementById('user-listens-container');
                     if (!container) return;

                     if (result.error || !result.data || result.data.length === 0) {
                       container.innerHTML = '<p class="text-center text-muted">No recent listens available.</p>';
                       document.getElementById('user-listens-updated').textContent = '';
                       return;
                     }

                     var updatedEl = document.getElementById('user-listens-updated');
                     if (updatedEl && result.lastUpdated) {
                       var date = new Date(result.lastUpdated);
                       var timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                       updatedEl.textContent = 'Last updated ' + timeStr;
                     } else if (updatedEl) {
                       updatedEl.textContent = '';
                     }

                     var listens = result.data.slice(0, MAX_ITEMS);
                     var html = '<div class="track-list" id="user-listens-list">';
                     listens.forEach(function(listen, index) {
                       var albumName = escapeHtml(listen.album || listen.track);
                       var artistName = escapeHtml(listen.artist);
                       var username = escapeHtml(listen.username);
                       var nowPlayingBadge = listen.nowPlaying ? ' <span style="color: var(--accent-color);">▶ Now</span>' : '';
                       html += '<div class="track-item" data-index="' + index + '">';
                       html += '<div class="track-item-image" id="listen-image-' + index + '">';
                       html += '<a href="/album?q=' + encodeURIComponent(listen.artist + ' ' + (listen.album || listen.track)) + '">';
                       if (listen.image) {
                         html += '<img src="' + escapeHtml(listen.image) + '" alt="' + albumName + ' by ' + artistName + '" loading="lazy" onerror="this.onerror=null;this.src=\\'https://file.elezea.com/noun-no-image.png\\'"/>';
                       } else {
                         html += '<div class="placeholder-image"><span class="spinner">↻</span></div>';
                       }
                       html += '</a></div>';
                       html += '<div class="track-item-content">';
                       html += '<p><strong><a href="/album?q=' + encodeURIComponent(listen.artist + ' ' + (listen.album || listen.track)) + '">' + albumName + '</a></strong>' + nowPlayingBadge + '</p>';
                       html += '<p><a href="/artist?q=' + encodeURIComponent(listen.artist) + '">' + artistName + '</a></p>';
                       html += '<p id="listen-sentence-' + index + '" class="text-muted"><span class="loading-inline">Loading...</span></p>';
                       html += '<p id="listen-links-' + index + '"><a href="/u/' + username + '">' + username + "'s page →</a></p>";
                       html += '</div></div>';
                     });
                     html += '</div>';
                     container.innerHTML = html;
                    enrichLinks('user-listens-list');

                    listens.forEach(function(listen, index) {
                      internalFetch('/api/internal/artist-sentence?name=' + encodeURIComponent(listen.artist))
                        .then(function(r) { return r.json(); })
                        .then(function(data) {
                          var el = document.getElementById('listen-sentence-' + index);
                          if (el && data.data && data.data.sentence) {
                            el.textContent = data.data.sentence;
                            el.className = 'text-muted';
                          } else if (el) {
                            el.textContent = '';
                          }
                        })
                        .catch(function() {
                          var el = document.getElementById('listen-sentence-' + index);
                          if (el) el.textContent = '';
                        });

                      if (listen.album && listen.artist) {
                        internalFetch('/api/internal/search-album-by-artist?artist=' + encodeURIComponent(listen.artist) + '&album=' + encodeURIComponent(listen.album))
                          .then(function(r) { return r.json(); })
                          .then(function(data) {
                            if (data.data && data.data[0] && data.data[0].id) {
                              var albumId = data.data[0].id;
                              var spotifyUrl = data.data[0].url;
                              internalFetch('/api/internal/streaming-links?spotifyId=' + encodeURIComponent(albumId) + '&type=album')
                                .then(function(r) { return r.json(); })
                                .then(function(linkData) {
                                  var linksEl = document.getElementById('listen-links-' + index);
                                  if (linksEl) {
                                    var existingContent = linksEl.innerHTML;
                                    var links = '<a href="' + spotifyUrl + '" target="_blank" rel="noopener noreferrer">${SPOTIFY_LISTEN_LABEL}</a>';
                                    if (linkData.data && linkData.data.appleUrl) {
                                      links += ' • <a href="' + linkData.data.appleUrl + '" target="_blank" rel="noopener noreferrer">Apple Music ↗</a>';
                                    }
                                    linksEl.innerHTML = links + ' • ' + existingContent;
                                  }
                                })
                                .catch(function() {
                                  var linksEl = document.getElementById('listen-links-' + index);
                                  if (linksEl) {
                                    var existingContent = linksEl.innerHTML;
                                    linksEl.innerHTML = '<a href="' + spotifyUrl + '" target="_blank" rel="noopener noreferrer">${SPOTIFY_LISTEN_LABEL}</a> • ' + existingContent;
                                  }
                                });
                            }
                          })
                          .catch(function(err) {
                            console.error('Error fetching Spotify data:', err);
                          });
                      }
                    });
                  })
                  .catch(function(err) {
                    console.error('Failed to load user listens:', err);
                    var container = document.getElementById('user-listens-container');
                    if (container) {
                      container.innerHTML = '<p class="text-center text-muted">Failed to load recent listens.</p>';
                    }
                  });
              })();
            `
          }} />
        </main>
      </Layout>
    );
  }

  // Logged-out user experience - conversion-focused
  return c.html(
    <Layout
      title="Home"
      description="Discover music, explore albums, and track your listening habits"
      url="https://listentomore.com/"
      internalToken={internalToken}
      currentUser={currentUser}
    >
      {/* Hero Section */}
      <section class="hero">
        <div class="hero-illustration">
          <span class="hero-vinyl">💿</span>
        </div>
        <h1>Discover your music story</h1>
        <p class="hero-subtitle">
          AI-powered insights into your listening habits. See your stats, discover your favorite tracks, and share your taste with the world.
        </p>
        <div class="hero-cta">
          <a href="/login" class="button">Get Started with Last.fm</a>
          <a href="/u/bordesak" class="hero-secondary-link">See an example profile →</a>
        </div>
      </section>

      {/* Feature Cards */}
      <section class="features">
        <h2>What you can do</h2>
        <div class="feature-grid">
          <div class="feature-card">
            <div class="feature-card-icon">📊</div>
            <h3>Your Stats</h3>
            <p>See your top artists, albums, and tracks across different time periods.</p>
          </div>
          <div class="feature-card">
            <div class="feature-card-icon">🎯</div>
            <h3>Weekly Insights</h3>
            <p>AI-powered analysis of your listening patterns with personalized observations.</p>
          </div>
          <div class="feature-card">
            <div class="feature-card-icon">💿</div>
            <h3>Album Discovery</h3>
            <p>Search any album for AI summaries, reviews, and streaming links.</p>
          </div>
          <div class="feature-card">
            <div class="feature-card-icon">🤖</div>
            <h3>Discord Bot</h3>
            <p>Share album details and streaming links in any Discord server.</p>
          </div>
        </div>
      </section>

      <main>
        {/* Album Search - available to everyone */}
        <h2 style={{ marginBottom: 0 }}>Explore any album</h2>
        <form id="search-form" action="/album" method="get">
          <input
            type="text"
            name="q"
            placeholder="Search for an album..."
            class="input"
            style={{ maxWidth: '300px' }}
          />
          <button type="submit" class="button">Search</button>
        </form>

        {/* Community Feed */}
        <h2>What the community is listening to</h2>
        <p id="user-listens-updated" class="text-muted text-center" style={{ marginTop: '-0.5em', marginBottom: '1em' }}>Loading...</p>
        <div id="user-listens-container">
          <div class="loading-container">
            <span class="spinner">↻</span>
            <span class="loading-text">Loading...</span>
          </div>
        </div>

        {/* Progressive loading script */}
        <script dangerouslySetInnerHTML={{
          __html: `
            ${enrichLinksScript}

            (function() {
              var MAX_ITEMS = 8;

              function escapeHtml(str) {
                return String(str)
                  .replace(/&/g, '&amp;')
                  .replace(/</g, '&lt;')
                  .replace(/>/g, '&gt;')
                  .replace(/"/g, '&quot;')
                  .replace(/'/g, '&#39;');
              }

              internalFetch('/api/internal/user-listens')
                .then(function(res) { return res.json(); })
                .then(function(result) {
                  var container = document.getElementById('user-listens-container');
                  if (!container) return;

                  if (result.error || !result.data || result.data.length === 0) {
                    container.innerHTML = '<p class="text-center text-muted">No recent listens available.</p>';
                    document.getElementById('user-listens-updated').textContent = '';
                    return;
                  }

                  // Update "last updated" text in user's local timezone
                  var updatedEl = document.getElementById('user-listens-updated');
                  if (updatedEl && result.lastUpdated) {
                    var date = new Date(result.lastUpdated);
                    var timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                    updatedEl.textContent = 'Last updated ' + timeStr;
                  } else if (updatedEl) {
                    updatedEl.textContent = '';
                  }

                  // Limit to MAX_ITEMS
                  var listens = result.data.slice(0, MAX_ITEMS);

                  // Build list HTML
                  var html = '<div class="track-list" id="user-listens-list">';
                  listens.forEach(function(listen, index) {
                    var albumName = escapeHtml(listen.album || listen.track);
                    var artistName = escapeHtml(listen.artist);
                    var username = escapeHtml(listen.username);
                    var nowPlayingBadge = listen.nowPlaying ? ' <span style="color: var(--accent-color);">▶ Now</span>' : '';

                    html += '<div class="track-item" data-index="' + index + '">';
                    html += '<div class="track-item-image" id="listen-image-' + index + '">';
                    html += '<a href="/album?q=' + encodeURIComponent(listen.artist + ' ' + (listen.album || listen.track)) + '">';
                    if (listen.image) {
                      html += '<img src="' + escapeHtml(listen.image) + '" alt="' + albumName + ' by ' + artistName + '" loading="lazy" onerror="this.onerror=null;this.src=\\'https://file.elezea.com/noun-no-image.png\\'"/>';
                    } else {
                      html += '<div class="placeholder-image"><span class="spinner">↻</span></div>';
                    }
                    html += '</a></div>';
                    html += '<div class="track-item-content">';
                    html += '<p><strong><a href="/album?q=' + encodeURIComponent(listen.artist + ' ' + (listen.album || listen.track)) + '">' + albumName + '</a></strong>' + nowPlayingBadge + '</p>';
                    html += '<p><a href="/artist?q=' + encodeURIComponent(listen.artist) + '">' + artistName + '</a></p>';
                    html += '<p id="listen-sentence-' + index + '" class="text-muted"><span class="loading-inline">Loading...</span></p>';
                    html += '<p id="listen-links-' + index + '"><a href="/u/' + username + '">' + username + "'s page →</a></p>";
                    html += '</div></div>';
                  });
                  html += '</div>';
                  container.innerHTML = html;

                  // Enrich album and artist links with Spotify IDs
                  enrichLinks('user-listens-list');

                  // Progressive loading: fetch artist sentences and streaming links
                  listens.forEach(function(listen, index) {
                    // Fetch artist sentence
                    internalFetch('/api/internal/artist-sentence?name=' + encodeURIComponent(listen.artist))
                      .then(function(r) { return r.json(); })
                      .then(function(data) {
                        var el = document.getElementById('listen-sentence-' + index);
                        if (el && data.data && data.data.sentence) {
                          el.textContent = data.data.sentence;
                          el.className = 'text-muted';
                        } else if (el) {
                          el.textContent = '';
                        }
                      })
                      .catch(function() {
                        var el = document.getElementById('listen-sentence-' + index);
                        if (el) el.textContent = '';
                      });

                    // Fetch streaming links (using precise field-filter search)
                    if (listen.album && listen.artist) {
                      internalFetch('/api/internal/search-album-by-artist?artist=' + encodeURIComponent(listen.artist) + '&album=' + encodeURIComponent(listen.album))
                        .then(function(r) { return r.json(); })
                        .then(function(data) {
                          if (data.data && data.data[0] && data.data[0].id) {
                            var albumId = data.data[0].id;
                            var spotifyUrl = data.data[0].url;
                            internalFetch('/api/internal/streaming-links?spotifyId=' + encodeURIComponent(albumId) + '&type=album')
                              .then(function(r) { return r.json(); })
                              .then(function(linkData) {
                                var linksEl = document.getElementById('listen-links-' + index);
                                if (linksEl) {
                                  var existingContent = linksEl.innerHTML;
                                  // Build separate Spotify and Apple Music links
                                  var links = '<a href="' + spotifyUrl + '" target="_blank" rel="noopener noreferrer">${SPOTIFY_LISTEN_LABEL}</a>';
                                  if (linkData.data && linkData.data.appleUrl) {
                                    links += ' • <a href="' + linkData.data.appleUrl + '" target="_blank" rel="noopener noreferrer">Apple Music ↗</a>';
                                  }
                                  linksEl.innerHTML = links + ' • ' + existingContent;
                                }
                              })
                              .catch(function() {
                                // Fall back to Spotify URL only
                                var linksEl = document.getElementById('listen-links-' + index);
                                if (linksEl) {
                                  var existingContent = linksEl.innerHTML;
                                  linksEl.innerHTML = '<a href="' + spotifyUrl + '" target="_blank" rel="noopener noreferrer">${SPOTIFY_LISTEN_LABEL}</a> • ' + existingContent;
                                }
                              });
                          }
                        })
                        .catch(function(err) {
                          console.error('Error fetching Spotify data:', err);
                        });
                    }
                  });
                })
                .catch(function(err) {
                  console.error('Failed to load user listens:', err);
                  var container = document.getElementById('user-listens-container');
                  if (container) {
                    container.innerHTML = '<p class="text-center text-muted">Failed to load recent listens.</p>';
                  }
                });
            })();
          `
        }} />

        {/* Final CTA */}
        <div class="cta-box">
          <p><strong>Want to see your music here?</strong></p>
          <a href="/login" class="button">Get Started with Last.fm</a>
        </div>
      </main>
    </Layout>
  );
});

// Album routes
app.get('/album', handleAlbumSearch);
app.get('/album/:id', handleAlbumDetail);

// Name-based lookup (lastfm-mcp links): redirects to an album or artist page, or to search
app.get('/lookup', handleLookup);

// Artist routes
app.get('/artist', handleArtistSearch);
app.get('/artist/:id', handleArtistDetail);

// Genre routes
app.get('/genre', handleGenreSearch);
app.get('/genre/:slug', handleGenreDetail);

// Auth routes
app.get('/login', handleLogin);
app.get('/auth/lastfm', handleLastfmAuth);
app.get('/auth/lastfm/callback', handleLastfmCallback);
app.get('/auth/logout', handleLogout);

// Account routes
app.get('/account', handleAccount);
app.post('/account/profile', handleAccountProfile);
app.post('/account/privacy', handleAccountPrivacy);
app.post('/account/delete', handleAccountDelete);

// Stats routes (legacy - redirect to login)
app.get('/stats', (c) => c.redirect('/login'));
app.get('/stats/lookup', handleStatsLookup);

// User routes
app.get('/u/:username', handleUserStats);
app.get('/u/:username/likes', handleUserLikes);
app.get('/u/:username/insights', handleUserInsights);

// About, Tools, Discord, and legal pages
app.get('/about', (c) => c.html(<AboutPage currentUser={c.get('currentUser')} />));
app.get('/tools', (c) => c.html(<ToolsPage currentUser={c.get('currentUser')} />));
app.get('/discord', (c) => c.html(<DiscordPage currentUser={c.get('currentUser')} />));
app.get('/privacy', (c) => c.html(<PrivacyPage currentUser={c.get('currentUser')} />));
app.get('/terms', (c) => c.html(<TermsPage currentUser={c.get('currentUser')} />));

// Widget endpoint for external sites (public, no auth required)
// Replicates the api-lastfm-recenttracks worker functionality for elezea.com
app.get('/widget/recent', async (c) => {
  const format = c.req.query('format');
  const username = c.req.query('username') || 'bordesak';
  const kvKey = `widget:recent:${username}`;

  const renderHtml = (artist: string, album: string, trackName: string) =>
    `♫ Most recently I listened to <strong>${escapeHtml(album || trackName)}</strong> by <strong>${escapeHtml(artist)}</strong>. <a href="https://listentomore.com/u/${encodeURIComponent(username)}" target="_blank">See more »</a>`;

  // Fast path: read from KV (populated every 5 minutes by the scheduled handler).
  // When Last.fm is flaking, this path still returns the last known-good track.
  const cached = await c.env.CACHE.get<{ artist: string; album: string; track: string }>(kvKey, 'json');
  if (cached) {
    if (format === 'html') {
      return new Response(renderHtml(cached.artist, cached.album, cached.track), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return c.json({
      last_artist: cached.artist,
      last_album: cached.album,
    });
  }

  // Bootstrap path: cold KV (first request after deploy, new user, or expired entry).
  // Do one live fetch and seed the cache so subsequent requests hit the fast path.
  try {
    const lastfm = new LastfmService({
      apiKey: c.env.LASTFM_API_KEY,
      username,
    });

    const track = await lastfm.getMostRecentTrack();

    if (!track) {
      if (format === 'html') {
        return new Response('♫ No recent tracks found.', {
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      return c.json({ error: 'No recent tracks found' }, 404);
    }

    await c.env.CACHE.put(
      kvKey,
      JSON.stringify({ artist: track.artist, album: track.album, track: track.name }),
      { expirationTtl: 604800 }
    );

    if (format === 'html') {
      return new Response(renderHtml(track.artist, track.album, track.name), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    return c.json({
      last_artist: track.artist,
      last_album: track.album,
    });
  } catch (error) {
    console.error('Widget recent error:', error);
    if (format === 'html') {
      return new Response('♫ Unable to load music info.', {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return c.json({ error: 'Failed to fetch recent track' }, 500);
  }
});

// =============================================================================
// API Routes
// =============================================================================

// Apply internal auth middleware for progressive loading endpoints
app.use('/api/internal/*', internalAuthMiddleware());

// Prevent browser/edge caching of internal API responses
app.use('/api/internal/*', async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate');
});

// Mount all API routes (v1, internal, admin)
app.route('/api', apiRoutes);

// 404 handler
app.notFound((c) => {
  return c.html(<NotFoundPage />, 404);
});

// Scheduled handler for CRON jobs (runs every 5 minutes)
async function scheduled(
  _event: ScheduledEvent,
  env: Bindings,
  _ctx: ExecutionContext
): Promise<void> {
  const now = new Date();
  const minute = now.getMinutes();
  console.log(`[CRON] Running scheduled task at ${now.toISOString()}`);

  // Generate random fact only at the top of the hour (minute 0-4)
  // This avoids expensive OpenAI calls every 5 minutes
  if (minute < 5) {
    const ai = new AIService({
      openaiApiKey: env.OPENAI_API_KEY,
      anthropicApiKey: env.ANTHROPIC_API_KEY,
      cache: env.CACHE,
    });

    try {
      const result = await ai.generateAndStoreRandomFact();
      console.log(`[CRON] Generated new fact: ${result.fact.substring(0, 50)}...`);
    } catch (error) {
      console.error('[CRON] Failed to generate random fact:', error);
    }
  }

  // Delete expired sign-in sessions once an hour. They hold the IP address and user agent of the
  // sign-in, and validateSession only removes one when its owner comes back with the old cookie.
  if (minute < 5) {
    try {
      const deleted = await new Database(env.DB).deleteExpiredSessions();
      console.log(`[CRON] Deleted ${deleted} expired sessions`);
    } catch (error) {
      console.error('[CRON] Failed to delete expired sessions:', error);
    }
  }

  // Pre-warm user listens cache (runs every 5 minutes)
  try {
    const db = new Database(env.DB);
    const users = await db.getPublicUsersWithLastfm();
    console.log(`[CRON] Found ${users.length} public users with Last.fm usernames`);

    // ===== Fetch Last.fm data (batched, rate-limited) =====
    const BATCH_SIZE = 4;
    const BATCH_DELAY_MS = 1000;
    const startTime = Date.now();
    let lastfmSuccessCount = 0;
    let lastfmErrorCount = 0;

    type TrackData = RecentTrackData;
    const userTracks: (TrackData | null)[] = [];
    const totalBatches = Math.ceil(users.length / BATCH_SIZE);

    console.log(`[CRON] Phase 1: Fetching Last.fm data for ${users.length} users in ${totalBatches} batches`);

    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const batchStart = batchIndex * BATCH_SIZE;
      const batch = users.slice(batchStart, batchStart + BATCH_SIZE);
      const batchStartTime = Date.now();

      const batchResults = await Promise.all(
        batch.map(async (user) => {
          if (!user.lastfm_username) return null;
          try {
            const userLastfm = new LastfmService({
              apiKey: env.LASTFM_API_KEY,
              username: user.lastfm_username,
            });
            const track = await userLastfm.getMostRecentTrack();
            if (track) {
              lastfmSuccessCount++;
              const trackData = {
                username: user.username || user.lastfm_username,
                artist: track.artist,
                album: track.album,
                track: track.name,
                image: track.image, // Last.fm image as fallback
                playedAt: track.playedAt,
                nowPlaying: track.nowPlaying,
              };
              // Persist for /widget/recent so the widget keeps working when Last.fm flakes.
              // 7-day TTL: if the CRON has been broken for a week, stale is no longer useful.
              await env.CACHE.put(
                recentTrackKey(user.lastfm_username),
                JSON.stringify(trackData),
                { expirationTtl: 604800 }
              );
              return trackData;
            }
          } catch (error) {
            lastfmErrorCount++;
            console.error(`[CRON] Failed to fetch recent track for ${user.lastfm_username}:`, error);
            // Keep the user on the list with their last saved track rather than dropping them for 5 minutes.
            return loadCachedRecentTrack(env.CACHE, user.lastfm_username);
          }
          return null;
        })
      );

      userTracks.push(...batchResults);

      const batchDuration = Date.now() - batchStartTime;
      console.log(`[CRON] Last.fm batch ${batchIndex + 1}/${totalBatches} complete (${batchDuration}ms)`);

      // Delay before next batch (except for the last one)
      if (batchIndex < totalBatches - 1) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }

    const totalDuration = Date.now() - startTime;
    console.log(`[CRON] Last.fm fetch complete: ${lastfmSuccessCount} tracks, ${lastfmErrorCount} errors in ${totalDuration}ms`);

    // Filter and sort
    const nullCount = userTracks.filter(t => t === null).length;
    console.log(`[CRON] API results: ${userTracks.length - nullCount} tracks, ${nullCount} failures`);
    const validTracks = userTracks.filter((t): t is NonNullable<typeof t> => t !== null);
    validTracks.sort((a, b) => {
      if (a.nowPlaying && !b.nowPlaying) return -1;
      if (!a.nowPlaying && b.nowPlaying) return 1;
      if (!a.playedAt && !b.playedAt) return 0;
      if (!a.playedAt) return 1;
      if (!b.playedAt) return -1;
      return new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime();
    });

    // Cache with 7-minute TTL (cron runs every 5 min, gives 2 min overlap)
    const CACHE_KEY = 'user-listens:v2:recent';
    const CACHE_TTL_SECONDS = getTtlSeconds(CACHE_CONFIG.lastfm.userListens);
    const cacheData = {
      tracks: validTracks,
      lastUpdated: new Date().toISOString(),
      version: 2, // Version marker to detect stale workers (v1 wrote bare array, v2 writes object)
    };
    console.log(`[CRON] Caching ${validTracks.length} tracks to key "${CACHE_KEY}" with TTL ${CACHE_TTL_SECONDS}s`);
    await env.CACHE.put(CACHE_KEY, JSON.stringify(cacheData), {
      expirationTtl: CACHE_TTL_SECONDS,
    });

    // Verify write succeeded by reading back
    const verification = await env.CACHE.get(CACHE_KEY);
    if (verification) {
      const parsed = JSON.parse(verification);
      if (parsed.version === 2 && parsed.tracks?.length === validTracks.length) {
        console.log(`[CRON] Pre-warmed user listens cache with ${validTracks.length} tracks (verified)`);
      } else {
        console.log(`[CRON] WARNING: Cache verification mismatch! Expected v2 with ${validTracks.length} tracks, got v${parsed.version || 1} with ${parsed.tracks?.length ?? parsed.length} tracks`);
      }
    } else {
      console.log(`[CRON] WARNING: Cache write verification failed - key not found after write`);
    }
  } catch (error) {
    console.error('[CRON] Failed to pre-warm user listens cache:', error);
  }
}

// Durable Object classes must be exported from the Worker entry point
export { MusicBrainzRateLimiterDO } from './durable-objects/musicbrainz-rate-limiter';

export default {
  fetch: app.fetch,
  scheduled,
};
