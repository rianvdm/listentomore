// ABOUTME: Tests which public v1 API routes exist, through the full worker with a valid API key.
// ABOUTME: The Spotify-backed routes are gone; genre, ask, and random-fact still answer.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Database } from '@listentomore/db';
import type { ParsedApiKey } from '@listentomore/db';
import { createMockKV } from '../utils/mocks';

// index.tsx re-exports a Durable Object class built on the Workers runtime module
vi.mock('cloudflare:workers', () => ({ DurableObject: class {} }));

const { default: worker } = await import('../../index');

const API_KEY = 'test-key';

const STANDARD_KEY: ParsedApiKey = {
  id: 'key-1',
  user_id: null,
  key_hash: 'hash',
  key_prefix: 'ltm_test',
  name: 'Test key',
  tier: 'standard',
  scopes: ['read'],
  rate_limit_rpm: null,
  request_count: 0,
  last_used_at: null,
  created_at: '2026-01-01T00:00:00Z',
  expires_at: null,
  revoked_at: null,
};

const REMOVED_ROUTES = [
  ['/api/v1/album?artist=a&album=b'],
  ['/api/v1/album/recommendations?artist=a&album=b'],
  ['/api/v1/artist?q=a'],
  ['/api/v1/links?artist=a&album=b'],
];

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

async function request(path: string, options: { key?: boolean; method?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (options.key ?? true) headers['X-API-Key'] = API_KEY;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const req = new Request(`https://listentomore.com${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const ctx = { waitUntil: vi.fn(), passThroughOnException: vi.fn(), props: {} } as unknown as ExecutionContext;
  return worker.fetch(req, createEnv() as never, ctx);
}

describe('public v1 API routes', () => {
  beforeEach(() => {
    vi.spyOn(Database.prototype, 'validateApiKey').mockResolvedValue(STANDARD_KEY);
    vi.spyOn(Database.prototype, 'incrementApiKeyUsage').mockResolvedValue();
    vi.spyOn(Database.prototype, 'logApiUsage').mockResolvedValue();
    vi.spyOn(Database.prototype, 'getSessionByToken').mockResolvedValue(null);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(REMOVED_ROUTES)('removed route %s returns 404 with a valid key', async (path) => {
    const res = await request(path);

    expect(res.status).toBe(404);
  });

  it.each(REMOVED_ROUTES)('removed route %s still returns 401 without a key', async (path) => {
    const res = await request(path, { key: false });

    expect(res.status).toBe(401);
  });

  it('genre still responds', async () => {
    const res = await request('/api/v1/genre');

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Missing required parameter: q' });
  });

  it('ask still responds', async () => {
    const res = await request('/api/v1/ask', { method: 'POST', body: {} });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Missing required field: question' });
  });

  it('random-fact still responds', async () => {
    const res = await request('/api/v1/random-fact');

    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('No facts available');
  });

  it('the overview no longer lists the removed routes', async () => {
    const res = await request('/api');

    expect(res.status).toBe(200);
    const body = (await res.json()) as { endpoints: { v1: Record<string, unknown> } };
    expect(Object.keys(body.endpoints.v1)).toEqual(['genre', 'ask', 'randomFact']);
  });
});
