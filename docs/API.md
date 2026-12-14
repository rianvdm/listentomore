# Listen To More API

A REST API for AI-written genre summaries, a music chat, and random music facts.

**Base URL:** `https://listentomore.com`

---

## Endpoints Overview

| Endpoint | Method | Description |
|----------|--------|-------------|
| [`/api/v1/genre`](#genre) | GET | AI-generated genre information |
| [`/api/v1/random-fact`](#random-fact) | GET | Random music trivia |
| [`/api/v1/ask`](#ask-chat) | POST | Chat with the music AI assistant |

---

## Table of Contents

- [Authentication](#authentication)
- [Rate Limits](#rate-limits)
- [Endpoints](#endpoints)
  - [Genre](#genre)
  - [Random Fact](#random-fact)
  - [Ask (Chat)](#ask-chat)
- [Error Handling](#error-handling)
- [Getting an API Key](#getting-an-api-key)

---

## Authentication

All API requests require the `X-API-Key` header.

```bash
curl -H "X-API-Key: your_api_key" \
  "https://listentomore.com/api/v1/genre?q=shoegaze"
```

---

## Rate Limits

| Tier | Requests/Minute | Description |
|------|-----------------|-------------|
| Standard | 60 | Default tier for new API keys |
| Premium | 300 | Higher limits for approved applications |

Rate limit headers are included in all responses:

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | Maximum requests per minute |
| `X-RateLimit-Remaining` | Requests remaining in current window |
| `X-RateLimit-Reset` | Unix timestamp when the limit resets |

---

## Endpoints

### Genre

Get AI-generated information about a music genre.

```
GET /api/v1/genre
```

#### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `q` | string | Yes | Genre name (e.g., "shoegaze", "trip hop") |

#### Example Request

```bash
curl -H "X-API-Key: your_key" \
  "https://listentomore.com/api/v1/genre?q=shoegaze"
```

#### Example Response

```json
{
  "data": {
    "name": "shoegaze",
    "slug": "shoegaze",
    "url": "https://listentomore.com/genre/shoegaze",
    "summary": {
      "content": "**Shoegaze** is a subgenre of alternative rock that emerged in the United Kingdom during the late 1980s...[1] The name comes from the tendency of musicians to stare at their effects pedals during performances. Key characteristics include heavily distorted guitars, obscured vocals, and a wall of sound production style...",
      "citations": [
        "https://en.wikipedia.org/wiki/Shoegaze",
        "https://www.allmusic.com/style/shoegaze"
      ]
    }
  }
}
```

---

### Random Fact

Get a random music fact from the cached pool.

```
GET /api/v1/random-fact
```

#### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `exclude` | string | No | Comma-separated list of fact hashes to skip |

#### Example Request

```bash
curl -H "X-API-Key: your_key" \
  "https://listentomore.com/api/v1/random-fact"
```

#### Example Response

```json
{
  "data": {
    "fact": "Did you know R.E.M.'s 1983 debut album \"Murmur\" was so acclaimed that Rolling Stone named it Album of the Year over Michael Jackson's \"Thriller,\" helping move American college rock into the musical mainstream?",
    "hash": "e5dd5831",
    "timestamp": "2025-12-07T15:00:18.377Z"
  }
}
```

#### Using the Exclude Parameter

To avoid receiving the same fact, pass previously received hashes:

```bash
curl -H "X-API-Key: your_key" \
  "https://listentomore.com/api/v1/random-fact?exclude=e5dd5831,a1b2c3d4"
```

If all facts in the pool are excluded, the newest fact is returned with a `warning` field.

---

### Ask (Chat)

Chat with the music AI assistant. Powered by Claude.

```
POST /api/v1/ask
```

#### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `question` | string | Yes | Your question about music |

#### Example Request

```bash
curl -X POST \
  -H "X-API-Key: your_key" \
  -H "Content-Type: application/json" \
  -d '{"question": "What albums should I listen to if I like OK Computer?"}' \
  "https://listentomore.com/api/v1/ask"
```

#### Example Response

```json
{
  "data": {
    "question": "What albums should I listen to if I like OK Computer?",
    "answer": "If you enjoy OK Computer, I'd recommend exploring these albums:\n\n1. **Kid A** by Radiohead - The natural next step, where the band pushed further into electronic territory.\n\n2. **Homogenic** by Björk - Shares OK Computer's blend of organic and electronic sounds with an operatic edge.\n\n3. **The Moon & Antarctica** by Modest Mouse - Expansive, existential rock with similar thematic depth.\n\n4. **Lift Your Skinny Fists Like Antennas to Heaven** by Godspeed You! Black Emperor - Epic post-rock that captures the same sense of technological unease.\n\n5. **69 Love Songs** by The Magnetic Fields - Different sonically, but shares the ambitious scope and clever songwriting."
  }
}
```

---

## Error Handling

Errors return JSON with an `error` field and an HTTP status code. The exception is an unknown endpoint, which returns the site's HTML 404 page.

### Error Response Format

```json
{
  "error": "Error type",
  "message": "Detailed error message",
  "details": "Additional context (development only)"
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| `400` | Bad Request - Missing or invalid parameters |
| `401` | Unauthorized - Invalid or missing API key |
| `404` | Not Found - Unknown endpoint |
| `429` | Too Many Requests - Rate limit exceeded |
| `500` | Internal Server Error - Something went wrong |

### Example Error Responses

**Missing parameter:**
```json
{
  "error": "Missing required parameter: q"
}
```

**No facts available:**
```json
{
  "error": "No facts available",
  "message": "Fact pool is empty. Please try again later."
}
```

**Rate limited:**
```json
{
  "error": "Rate limit exceeded",
  "message": "Too many requests. Please wait before making more requests."
}
```

---

## Getting an API Key

API keys are currently issued manually. To request access:

1. **Open an issue** on the [GitHub repository](https://github.com/rianvdm/listentomore)
2. **Email:** elezea.com/contact

Include a brief description of how you plan to use the API.

**Important:** Keep your API key secure and never expose it in client-side code.

---

## Caching

Responses are cached to improve performance and reduce load on upstream services:

| Data Type | Cache Duration |
|-----------|---------------|
| AI summaries | 120-180 days |

Cached responses are indistinguishable from fresh responses. If you need to force a refresh of cached data, contact the administrator.

---

## Changelog

### v1.2.0 (December 2026)

- **Breaking change:** Removed `/api/v1/album`, `/api/v1/album/recommendations`, `/api/v1/artist`, and `/api/v1/links`. Spotify's Developer Policy does not allow offering its metadata or cover art through a standalone API.

### v1.1.0 (December 2025)

- **Breaking change:** Replaced `youtube` link with `songlink` in album and links endpoints
- Songlink URLs provide access to all streaming platforms via [Odesli/Songlink](https://odesli.co/)
- Removed `confidence.youtube` field (no longer applicable)

### v1.0.0 (December 2025)

Initial public API release with:
- Album details with AI summaries and streaming links
- Album recommendations
- Cross-platform streaming links
- Artist details with AI summaries
- Genre information
- Chat endpoint
