// Public API v1 Routes
// All routes require API key auth (via X-API-Key header)
// Auth and rate limiting applied globally via /api/* middleware in main app

import { Hono } from 'hono';
import type { Bindings, Variables } from '../../types';
import { genreRoutes } from './genre';
import { askRoutes } from './ask';
import { randomFactRoutes } from './random-fact';

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// Mount route handlers. The album, artist, and links routes returned Spotify
// metadata and art; Spotify's Developer Policy bans offering that as a standalone API.
app.route('/genre', genreRoutes);
app.route('/ask', askRoutes);
app.route('/random-fact', randomFactRoutes);

export const v1Routes = app;
