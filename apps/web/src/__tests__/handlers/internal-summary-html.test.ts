// ABOUTME: Tests that the internal AI summary routes return the summary as sanitised HTML.
// ABOUTME: The browser inserts that HTML as-is, so raw HTML from the model must never survive into it.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import type { Database, Session, User } from '@listentomore/db';
import { albumInternalRoutes } from '../../api/internal/album';
import { artistInternalRoutes } from '../../api/internal/artist';
import { genreInternalRoutes } from '../../api/internal/genre';
import type { InternalAppContext } from '../../types';

const ALBUM_ID = '6MxGJsAzHR2ekEmelJ7Poy';
const ARTIST_ID = '4Z8W4fKeB5YxbusRsdQVPb';
const USER = { id: 'user-1', username: 'test' } as User;
const SESSION = { id: 'session-1', user_id: USER.id, expires_at: '2999-01-01T00:00:00Z' } as Session;
const SIGNED_IN = { headers: { Cookie: 'ltm_session=token' } };

const HOSTILE = 'A **landmark** record. <img src=x onerror=alert(1)> <script>alert(2)</script> [x](javascript:alert(3))';
const FALLBACK = 'Not enough information available.';

const ai = {
  getAlbumDetail: vi.fn(),
  getAlbumRecommendations: vi.fn(),
  getArtistSummary: vi.fn(),
  getGenreSummary: vi.fn(),
};

function buildApp() {
  const db = {
    getSessionByToken: vi.fn().mockResolvedValue(SESSION),
    getUser: vi.fn().mockResolvedValue(USER),
    updateSessionActivity: vi.fn().mockResolvedValue(undefined),
    upsertEntityPage: vi.fn().mockResolvedValue(undefined),
  };
  const spotify = {
    getAlbum: vi.fn().mockResolvedValue({ id: ALBUM_ID, name: 'OK Computer', artist: 'Radiohead', releaseDate: '1997-05-21' }),
    getArtist: vi.fn().mockResolvedValue({ id: ARTIST_ID, name: 'Radiohead' }),
  };
  const app = new Hono<InternalAppContext>();
  app.use('*', async (c, next) => {
    c.set('db', db as unknown as Database);
    c.set('spotify', spotify as never);
    c.set('ai', ai as never);
    await next();
  });
  app.route('/api/internal', albumInternalRoutes);
  app.route('/api/internal', artistInternalRoutes);
  app.route('/api/internal', genreInternalRoutes);
  return app;
}

// Each route, the AI call behind it, and the field of that call's result holding the Markdown.
const ROUTES = [
  { path: `/api/internal/album-summary?spotifyId=${ALBUM_ID}`, call: ai.getAlbumDetail, field: 'content' },
  { path: `/api/internal/album-recommendations?spotifyId=${ALBUM_ID}`, call: ai.getAlbumRecommendations, field: 'content' },
  { path: `/api/internal/artist-summary?spotifyId=${ARTIST_ID}`, call: ai.getArtistSummary, field: 'summary' },
  { path: '/api/internal/genre-summary?name=Shoegaze', call: ai.getGenreSummary, field: 'content' },
];

describe('internal AI summary routes return sanitised HTML', () => {
  let app: Hono<InternalAppContext>;

  beforeEach(() => {
    vi.clearAllMocks();
    app = buildApp();
  });

  for (const { path, call, field } of ROUTES) {
    const route = path.split('?')[0];

    it(`${route} renders the Markdown and escapes raw HTML from the model`, async () => {
      call.mockResolvedValue({ [field]: HOSTILE });

      const res = await app.request(path, SIGNED_IN);
      const body = (await res.json()) as { data: Record<string, string>; html: string };

      expect(res.status).toBe(200);
      expect(body.data[field]).toBe(HOSTILE);
      expect(body.html).toContain('<strong>landmark</strong>');
      expect(body.html).not.toContain('<img');
      expect(body.html).not.toContain('<script');
      expect(body.html).not.toContain('javascript:');
      expect(body.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    });

    it(`${route} returns null HTML for the model's "no information" reply`, async () => {
      call.mockResolvedValue({ [field]: FALLBACK });

      const body = (await (await app.request(path, SIGNED_IN)).json()) as { html: string | null };

      expect(body.html).toBeNull();
    });

    it(`${route} keeps the placeholder links the summary carries`, async () => {
      call.mockResolvedValue({ [field]: 'Try <a href="/album?q=Kid%20A">Kid A</a>.' });

      const body = (await (await app.request(path, SIGNED_IN)).json()) as { html: string };

      expect(body.html).toContain('<a href="/album?q=Kid%20A">Kid A</a>');
    });
  }
});
