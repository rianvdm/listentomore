// ABOUTME: Tests the wording of the home page's per-album Spotify links, for anonymous and signed-in visitors.
// ABOUTME: Renders the home page through the full worker with D1 and the AI random fact stubbed out.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Database } from '@listentomore/db';
import type { Session, User } from '@listentomore/db';
import { AIService } from '@listentomore/ai';
import { createMockKV } from '../utils/mocks';

// index.tsx re-exports a Durable Object class built on the Workers runtime module
vi.mock('cloudflare:workers', () => ({ DurableObject: class {} }));

const { default: worker } = await import('../../index');

const SIGNED_IN_USER: User = {
  id: 'user-1',
  username: 'viewer',
  email: null,
  lastfm_username: 'viewer',
  lastfm_session_key: null,
  discogs_username: null,
  spotify_connected: 0,
  display_name: 'Viewer',
  avatar_url: null,
  bio: null,
  profile_visibility: 'public',
  signup_ref: null,
  timezone: null,
  last_login_at: null,
  login_count: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const ACTIVE_SESSION: Session = {
  id: 'session-1',
  user_id: SIGNED_IN_USER.id,
  token_hash: 'hash',
  user_agent: null,
  ip_address: null,
  created_at: '2026-01-01T00:00:00Z',
  expires_at: '2999-01-01T00:00:00Z',
  last_active_at: '2026-01-01T00:00:00Z',
};

function createEnv() {
  return {
    DB: {} as D1Database,
    CACHE: createMockKV(),
    MUSICBRAINZ_RATE_LIMITER: {
      idFromName: vi.fn(() => ({})),
      get: vi.fn(() => ({ reserve: vi.fn() })),
    },
    SPOTIFY_CLIENT_ID: 'id',
    SPOTIFY_CLIENT_SECRET: 'secret',
    LASTFM_API_KEY: 'lastfm',
    LASTFM_USERNAME: 'owner',
    OPENAI_API_KEY: 'openai',
    ANTHROPIC_API_KEY: 'anthropic',
    INTERNAL_API_SECRET: 'test-internal-secret',
  };
}

async function homePage(signedIn: boolean): Promise<string> {
  const headers: Record<string, string> = signedIn ? { Cookie: 'ltm_session=session-token' } : {};
  const ctx = { waitUntil: vi.fn(), passThroughOnException: vi.fn(), props: {} } as unknown as ExecutionContext;
  const res = await worker.fetch(new Request('https://listentomore.com/', { headers }), createEnv() as never, ctx);
  expect(res.status).toBe(200);
  return res.text();
}

describe('home page Spotify links', () => {
  beforeEach(() => {
    vi.spyOn(Database.prototype, 'getSessionByToken').mockResolvedValue(ACTIVE_SESSION);
    vi.spyOn(Database.prototype, 'getUser').mockResolvedValue(SIGNED_IN_USER);
    vi.spyOn(Database.prototype, 'updateSessionActivity').mockResolvedValue();
    vi.spyOn(Database.prototype, 'logApiUsage').mockResolvedValue();
    vi.spyOn(Database.prototype, 'updateUser').mockResolvedValue();
    // The random fact would otherwise call an AI provider when the KV pool is empty.
    vi.spyOn(AIService.prototype, 'getRandomFact').mockResolvedValue(null as never);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  for (const [name, signedIn] of [
    ['anonymous', false],
    ['signed-in', true],
  ] as const) {
    it(`labels each album's Spotify link Listen on Spotify for an ${name} visitor`, async () => {
      const html = await homePage(signedIn);
      if (signedIn) expect(html).toContain('id="user-menu-toggle"');
      expect(html).toContain('Listen on Spotify ↗</a>');
      expect(html).not.toMatch(/>Spotify ↗<\/a>/);
    });
  }
});
