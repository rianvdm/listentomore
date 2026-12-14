// User likes page - loved tracks and personalized artist recommendations
// URL: /u/:username/likes

import type { Context } from 'hono';
import { Layout } from '../../components/layout';
import { UserProfileNav } from '../../components/layout/UserProfileNav';
import { UserProfileHeader } from '../../components/layout/UserProfileHeader';
import { SpotifySetLine } from '../../components/ui';
import { enrichLinksScript, escapeHtmlScript } from '../../utils/client-scripts';
import { jsonForInlineScript } from '../../utils/inline-script';
import { SPOTIFY_HOME_URL, SPOTIFY_LISTEN_LABEL } from '../../utils/spotify-attribution';
import type { Database, User } from '@listentomore/db';
import type { TopArtist, LovedTrack } from '@listentomore/lastfm';

interface UserLikesPageProps {
  username: string;
  lastfmUsername: string;
  profileImage?: string;
  bio?: string | null;
  lovedTracks: LovedTrack[];
  topArtists: TopArtist[];
  internalToken?: string;
  currentUser?: User | null;
  isOwner?: boolean;
  profileVisibility?: 'public' | 'private';
}

export function UserLikesPage({
  username,
  lastfmUsername,
  profileImage,
  bio,
  lovedTracks,
  topArtists,
  internalToken,
  currentUser,
  isOwner,
  profileVisibility,
}: UserLikesPageProps) {
  const hasLovedTracks = lovedTracks.length > 0;
  const hasTopArtists = topArtists.length > 0;

  // Get most recent loved track date for display
  const lastUpdated = lovedTracks[0]?.dateLiked || null;

  return (
    <Layout
      title={`Likes from ${username}`}
      description={`Music likes from ${username} - loved tracks and artist discoveries`}
      url={`https://listentomore.com/u/${username}/likes`}
      internalToken={internalToken}
      currentUser={currentUser}
    >
      <UserProfileHeader username={username} lastfmUsername={lastfmUsername} profileImage={profileImage} bio={bio} />
      <UserProfileNav username={username} activePage="likes" />

      {isOwner && profileVisibility === 'private' && (
        <div class="notice notice-info" style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'rgba(var(--c-accent-rgb), 0.1)', borderRadius: '8px', textAlign: 'center' }}>
          🔒 Only you can see your profile. Go to <a href="/account">Account Settings</a> to make it public.
        </div>
      )}

      <main>
        <section id="likes">
          {/* Loved Tracks Section */}
          <h2>❤️ Recent Favorites</h2>
          <p class="text-center">
            <strong>Tracks {username} recently loved on Last.fm</strong>
            {lastUpdated && (
              <>
                <br />
                <span class="text-muted">Last updated {lastUpdated}</span>
              </>
            )}
          </p>

          {hasLovedTracks ? (
            <>
              <div id="loved-tracks" class="track-list">
                {lovedTracks.map((track, index) => (
                  <div key={`${track.artist}-${track.title}`} class="track-item" data-index={index}>
                    <div class="track-item-image" id={`loved-image-${index}`}>
                      {track.image ? (
                        <img src={track.image} alt={`${track.title} by ${track.artist}`} loading="lazy" onerror="this.onerror=null;this.src='https://file.elezea.com/noun-no-image.png'" />
                      ) : (
                        <div class="placeholder-image">
                          <span class="spinner">↻</span>
                        </div>
                      )}
                    </div>
                    <div class="track-item-content">
                      <p>
                        <strong>{track.title}</strong> by{' '}
                        <a href={`/artist?q=${encodeURIComponent(track.artist)}`}>{track.artist}</a>
                        <span id={`loved-links-${index}`} class="track-links"></span>
                      </p>
                      <p id={`loved-sentence-${index}`} class="text-muted">
                        <span class="loading-inline">Loading...</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Closes the set of Spotify track art; the script reveals it once a track's art or link lands */}
              <SpotifySetLine id="loved-spotify-set-line" href={SPOTIFY_HOME_URL} hidden />
            </>
          ) : (
            <p class="text-center text-muted">
              No loved tracks found.{' '}
              <a href={`https://www.last.fm/user/${lastfmUsername}`} target="_blank" rel="noopener noreferrer">
                Love some tracks on Last.fm
              </a>{' '}
              to see them here!
            </p>
          )}

          {/* Discover Artists Section */}
          <h2 style={{ marginTop: '4em' }}>🎵 Discover Similar Artists</h2>
          <p class="text-center">
            <strong>Based on {username}'s recent listening</strong>
          </p>
          {hasTopArtists ? (
            <>
              <div id="recommended-artists">
                <div class="loading-container">
                  <span class="spinner">↻</span>
                  <span class="loading-text">Finding recommendations...</span>
                </div>
              </div>
              {/* Closes the set of Spotify artist images; the script reveals it only when one renders */}
              <SpotifySetLine id="recommended-spotify-set-line" href={SPOTIFY_HOME_URL} hidden />
            </>
          ) : (
            <p class="text-center text-muted">
              We need more listening data to generate recommendations.{' '}
              <a href={`https://www.last.fm/user/${lastfmUsername}`} target="_blank" rel="noopener noreferrer">
                Listen to more music on Last.fm
              </a>{' '}
              and check back later!
            </p>
          )}
        </section>
      </main>

      {/* Progressive loading scripts */}
      <script dangerouslySetInnerHTML={{ __html: `
        ${enrichLinksScript}
        ${escapeHtmlScript}

        (function() {
          var username = ${jsonForInlineScript(username)};
          var lovedTracks = ${jsonForInlineScript(lovedTracks)};

          function showSetLine(id) {
            var setLine = document.getElementById(id);
            if (setLine) setLine.hidden = false;
          }

          // Enrich artist links with Spotify IDs
          enrichLinks('loved-tracks');

          // Fetch artist sentences and streaming links for loved tracks
          lovedTracks.forEach(function(track, index) {
            // Fetch artist sentence
            internalFetch('/api/internal/artist-sentence?name=' + encodeURIComponent(track.artist))
              .then(function(r) { return r.json(); })
              .then(function(data) {
                var el = document.getElementById('loved-sentence-' + index);
                if (el && data.data && data.data.sentence) {
                  el.textContent = data.data.sentence;
                  el.className = '';
                } else if (el) {
                  el.textContent = '';
                }
              })
              .catch(function() {
                var el = document.getElementById('loved-sentence-' + index);
                if (el) el.textContent = '';
              });

            // Fetch Spotify track data for image and streaming link. Only Spotify art reveals the set line: a link
            // alone leaves the Last.fm art in place.
            internalFetch('/api/internal/search?q=' + encodeURIComponent(track.artist + ' ' + track.title) + '&type=track')
              .then(function(r) { return r.json(); })
              .then(function(data) {
                if (data.data && data.data[0]) {
                  var spotifyTrack = data.data[0];

                  // Always try to update image from Spotify (better quality)
                  if (spotifyTrack.image) {
                    var imgEl = document.getElementById('loved-image-' + index);
                    if (imgEl) {
                      imgEl.innerHTML = '<img src="' + escapeHtml(spotifyTrack.image) + '" alt="' + escapeHtml(track.title + ' by ' + track.artist) + '" class="spotify-art" loading="lazy" onerror="this.onerror=null;this.src=\\'https://file.elezea.com/noun-no-image.png\\'"/>';
                      showSetLine('loved-spotify-set-line');
                    }
                  }

                  // Add Spotify track link
                  if (spotifyTrack.url) {
                    var linksEl = document.getElementById('loved-links-' + index);
                    if (linksEl) {
                      linksEl.innerHTML = ' \\u2022 <a href="' + safeLinkUrl(spotifyTrack.url) + '" target="_blank" rel="noopener noreferrer">${SPOTIFY_LISTEN_LABEL}</a>';
                    }
                  }
                }
              })
              .catch(function(err) {
                console.error('Error fetching Spotify data for track:', err);
              });
          });

          // Fetch recommended artists based on top artists
          ${hasTopArtists ? `
          internalFetch('/api/internal/user-recommendations?username=' + encodeURIComponent(username))
            .then(function(res) { return res.json(); })
            .then(function(result) {
              var container = document.getElementById('recommended-artists');
              if (!container) return;

              if (result.error || !result.data || result.data.length === 0) {
                container.innerHTML = '<p class="text-center text-muted">Unable to generate recommendations at this time.</p>';
                return;
              }

              var html = '<div class="track-grid">';
              var hasSpotifyImage = false;
              result.data.forEach(function(artist) {
                var href = artist.id ? '/artist/' + escapeHtml(artist.id) : '/artist?q=' + encodeURIComponent(artist.name);
                html += '<a href="' + href + '">';
                html += '<div class="track">';
                if (artist.image) {
                  hasSpotifyImage = true;
                  html += '<img src="' + escapeHtml(artist.image) + '" alt="' + escapeHtml(artist.name) + '" class="track-image spotify-art" loading="lazy" onerror="this.onerror=null;this.src=\\'https://file.elezea.com/noun-no-image.png\\'"/>';
                }
                html += '<div class="track-content">';
                html += '<p class="track-artist">' + escapeHtml(artist.name) + '</p>';
                if (artist.basedOn) {
                  html += '<p class="track-subtitle">Similar to ' + escapeHtml(artist.basedOn) + '</p>';
                }
                html += '</div></div></a>';
              });
              html += '</div>';
              container.innerHTML = html;
              if (hasSpotifyImage) showSetLine('recommended-spotify-set-line');
            })
            .catch(function(err) {
              console.error('Failed to load recommendations:', err);
              var container = document.getElementById('recommended-artists');
              if (container) {
                container.innerHTML = '<p class="text-center text-muted">Failed to load recommendations.</p>';
              }
            });
          ` : ''}
        })();
      ` }} />
    </Layout>
  );
}

// Private profile page - shown when profile is private and viewer is not owner
function PrivateProfile({ username, currentUser }: { username: string; currentUser?: User | null }) {
  return (
    <Layout
      title="Private Profile"
      currentUser={currentUser}
    >
      <div class="text-center" style={{ paddingTop: '4rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🔒 Private Profile</h1>
        <p>
          <strong>{username}</strong> has chosen to keep their listening stats private.
        </p>
        {!currentUser && (
          <p style={{ marginTop: '1.5rem' }}>
            <a href="/login" class="button">Sign In</a>
          </p>
        )}
      </div>
    </Layout>
  );
}

// 404 page for user not found
function UserNotFound({ username }: { username: string }) {
  return (
    <Layout title="User Not Found">
      <div class="text-center" style={{ paddingTop: '4rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>User not found</h1>
        <p>
          No user with username "<strong>{username}</strong>" exists in our system.
        </p>
        <p style={{ marginTop: '1rem', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto' }}>
          Want to create your own profile?{' '}
          <a href="/login">Sign in with Last.fm</a> to track your listening stats and get personalized recommendations.
        </p>
        <p class="mt-2">
          <a href="/stats" class="button">Try Another Username</a>
        </p>
      </div>
    </Layout>
  );
}

// Route handler
export async function handleUserLikes(c: Context) {
  const username = c.req.param('username');
  const db = c.get('db') as Database;
  const internalToken = c.get('internalToken') as string;
  const currentUser = c.get('currentUser') as User | null;

  // Look up user by lastfm_username first (canonical), then fall back to username
  let user = await db.getUserByLastfmUsername(username);
  if (!user) {
    user = await db.getUserByUsername(username);
  }

  if (!user || !user.lastfm_username) {
    return c.html(<UserNotFound username={username} />, 404);
  }

  const isOwner = currentUser?.id === user.id;

  // Check privacy - if private and not the owner, show private profile page
  if (user.profile_visibility === 'private' && !isOwner) {
    return c.html(
      <PrivateProfile username={user.lastfm_username} currentUser={currentUser} />
    );
  }

  // Create a LastfmService for this user's Last.fm account
  const { LastfmService } = await import('@listentomore/lastfm');
  const lastfm = new LastfmService({
    apiKey: c.env.LASTFM_API_KEY,
    username: user.lastfm_username,
    cache: c.env.CACHE,
  });

  // Fetch loved tracks, top artists, and user info in parallel
  const [lovedTracks, topArtists, userInfo] = await Promise.all([
    lastfm.getLovedTracks(5).catch(() => []),
    lastfm.getTopArtists('7day', 6).catch(() => []),
    lastfm.getUserInfo().catch(() => null),
  ]);

  const profileImage = userInfo?.image || undefined;

  return c.html(
    <UserLikesPage
      username={user.username || user.lastfm_username}
      lastfmUsername={user.lastfm_username}
      profileImage={profileImage}
      bio={user.bio}
      lovedTracks={lovedTracks}
      topArtists={topArtists}
      internalToken={internalToken}
      currentUser={currentUser}
      isOwner={isOwner}
      profileVisibility={user.profile_visibility}
    />
  );
}
