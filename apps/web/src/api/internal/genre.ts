// Internal genre API routes for progressive loading

import { Hono } from 'hono';
import type { InternalAppContext } from '../../types';
import { requireSessionAuth } from '../../middleware/require-session-auth';
import { renderSummaryHtml } from '../../utils/public-summaries';

const app = new Hono<InternalAppContext>();

// Gated: genre summary is AI-generated and shown only to signed-in users
app.get('/genre-summary', requireSessionAuth, async (c) => {
  const name = c.req.query('name');

  if (!name) {
    return c.json({ error: 'Missing name parameter' }, 400);
  }

  try {
    const ai = c.get('ai');
    const result = await ai.getGenreSummary(name);
    return c.json({ data: result, html: renderSummaryHtml(result.content) });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Internal genre summary error for "${name}":`, errorMessage);
    return c.json({ error: 'Failed to generate genre summary' }, 500);
  }
});

export const genreInternalRoutes = app;
