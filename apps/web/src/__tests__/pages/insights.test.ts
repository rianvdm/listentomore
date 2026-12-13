// ABOUTME: Tests for the insights page: the server-rendered week heading, refresh button and placeholders.
// ABOUTME: Also runs the page's client script against a stub DOM to check the summary and the album picks' Spotify set line.

import { describe, it, expect } from 'vitest';
import { UserInsightsPage } from '../../pages/user/insights';

const DUPLICATES_COPY = 'Counts exclude likely duplicate scrobbles.';

function renderPage(isOwner: boolean): string {
  return UserInsightsPage({
    username: 'testuser',
    lastfmUsername: 'testuser',
    isOwner,
    profileVisibility: 'public',
  }).toString();
}

// The page's own script is the inline one that fetches the summary; Layout's inline scripts don't.
function pageScript(pageHtml: string): string {
  const scripts = [...pageHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const script = scripts.find((s) => s.includes('/api/internal/user-insights-summary'));
  if (!script) throw new Error('No insights script found in the page');
  return script;
}

// A minimal DOM node: enough for the insights script to build, fill and hide elements.
class StubNode {
  readonly children: StubNode[] = [];
  className = '';
  hidden = false;
  disabled = false;
  private ownText = '';
  private listeners: Record<string, Array<() => void>> = {};

  constructor(
    readonly tagName: string,
    private readonly innerHtmlWrites: string[],
  ) {}

  get textContent(): string {
    return this.ownText + this.children.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    this.ownText = String(value);
    this.children.length = 0;
  }

  // Records every write; keeps only the text so assertions read what a visitor would see.
  set innerHTML(value: string) {
    this.innerHtmlWrites.push(value);
    this.textContent = value.replace(/<[^>]*>/g, '');
  }

  appendChild(child: StubNode): StubNode {
    this.children.push(child);
    return child;
  }

  addEventListener(type: string, listener: () => void): void {
    (this.listeners[type] ??= []).push(listener);
  }

  dispatch(type: string): void {
    for (const listener of this.listeners[type] ?? []) listener();
  }

  find(className: string): StubNode | undefined {
    for (const child of this.children) {
      if (child.className.split(' ').includes(className)) return child;
      const found = child.find(className);
      if (found) return found;
    }
    return undefined;
  }
}

interface ScriptRun {
  fetches: string[];
  innerHtmlWrites: string[];
  /** Every argument the script passed to any console method. */
  consoleArgs: unknown[];
  element(id: string): StubNode;
  settle(): Promise<void>;
}

/** A response body the test settles later: the script's json() waits on it. */
class Deferred {
  resolve!: (body: unknown) => void;
  reject!: (error: Error) => void;
  readonly promise = new Promise<unknown>((resolve, reject) => {
    this.resolve = resolve;
    this.reject = reject;
  });

  constructor() {
    // A body rejected before the script reads it is not an unhandled rejection; the script's own catch still runs.
    this.promise.catch(() => {});
  }
}

const deferred = (): Deferred => new Deferred();

/** A stubbed response: a body, a Deferred body, or a function that returns one for each request in turn. */
type StubResponse = unknown;

const bodyFor = (response: StubResponse, call: number): Promise<unknown> => {
  const body = typeof response === 'function' ? (response as (call: number) => unknown)(call) : response;
  return body instanceof Deferred ? body.promise : Promise.resolve(body);
};

const settle = async (): Promise<void> => {
  // Two macrotask turns let every then() chain in the script settle.
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
};

/**
 * Runs the page script with a stub document and internalFetch. Elements start hidden when the server HTML
 * renders them with the hidden attribute.
 */
async function runScript(
  pageHtml: string,
  summary: StubResponse,
  recommendations: StubResponse = { data: [] },
): Promise<ScriptRun> {
  const fetches: string[] = [];
  const innerHtmlWrites: string[] = [];
  const elements = new Map<string, StubNode>();

  const element = (id: string): StubNode => {
    let node = elements.get(id);
    if (!node) {
      node = new StubNode('div', innerHtmlWrites);
      const tag = pageHtml.match(new RegExp(`<[^>]*\\bid="${id}"[^>]*>`));
      node.hidden = tag !== null && /\shidden(?:[\s=>])/.test(tag[0]);
      elements.set(id, node);
    }
    return node;
  };

  const document = {
    getElementById: element,
    createElement: (tagName: string) => new StubNode(tagName, innerHtmlWrites),
    createTextNode: (text: string) => {
      const node = new StubNode('#text', innerHtmlWrites);
      node.textContent = text;
      return node;
    },
  };

  const responses: Record<string, StubResponse> = {
    '/api/internal/user-insights-summary': summary,
    '/api/internal/user-insights-recommendations': recommendations,
    '/api/internal/user-insights-cooldown': { canRefresh: true, cooldownSeconds: 0 },
  };
  const calls = new Map<string, number>();
  const internalFetch = (url: string) => {
    fetches.push(url);
    const path = url.split('?')[0];
    const call = calls.get(path) ?? 0;
    calls.set(path, call + 1);
    const body = bodyFor(path in responses ? responses[path] : { error: 'No stub' }, call);
    return Promise.resolve({ ok: true, status: 200, json: () => body });
  };

  const consoleArgs: unknown[] = [];
  const record = (...args: unknown[]): void => {
    consoleArgs.push(...args);
  };
  const quietConsole = { log: record, error: record, warn: record, info: record, debug: record };
  const noTimers = { setInterval: () => 0, clearInterval: () => {} };

  new Function('document', 'internalFetch', 'console', 'setInterval', 'clearInterval', pageScript(pageHtml))(
    document,
    internalFetch,
    quietConsole,
    noTimers.setInterval,
    noTimers.clearInterval,
  );
  await settle();

  return { fetches, innerHtmlWrites, consoleArgs, element, settle };
}

const PARAGRAPHS = [
  'You played Eternal Embers by Meltt start to finish three times.',
  'Nils Frahm sat underneath it all week.',
];
const week = {
  note: PARAGRAPHS.join('\n\n'),
  header: 'Your week',
  pulledAt: '2026-11-08T14:30:00.000Z',
  mode: 'note',
};

describe('UserInsightsPage', () => {
  const owner = renderPage(true);
  const visitor = renderPage(false);

  it('owner sees the heading "Your week"', () => {
    expect(owner).toContain('<h2>Your week</h2>');
    expect(owner).toContain('id="refresh-btn"');
  });

  it('a visitor sees "<username>\'s week" and no refresh button', () => {
    expect(visitor).toContain('<h2>testuser&#39;s week</h2>');
    expect(visitor).not.toContain('Your week');
    expect(visitor).not.toContain('id="refresh-btn"');
  });

  it('the client script writes the note with textContent, not marked.parse', () => {
    const script = pageScript(owner);
    expect(script).toContain('textContent');
    expect(script).not.toContain('marked.parse(data.data.content)');
    expect(script).not.toContain('enrichLinks(');
  });

  it('has no question element or style', () => {
    expect(owner).not.toContain('insights-question');
    expect(visitor).not.toContain('insights-question');
    expect(pageScript(owner)).not.toContain('question');
  });

  it('shows when the data was pulled and that counts exclude likely duplicate scrobbles', () => {
    expect(owner).toMatch(/<p[^>]*id="insights-meta"[^>]*\shidden/);
    expect(pageScript(owner)).toContain(DUPLICATES_COPY);
  });

  it('the loading text no longer says "Analyzing your listening"', () => {
    expect(owner).toContain('Reading your week...');
    expect(owner).not.toContain('Analyzing your listening');
    expect(visitor).toContain('Reading testuser&#39;s week...');
  });

  it('a "refreshing" response shows "Updating..." beside the note', () => {
    expect(pageScript(owner)).toContain('Updating...');
  });
});

describe('insights client script', () => {
  const owner = renderPage(true);
  const visitor = renderPage(false);

  it('fetches the summary for the profile', async () => {
    const run = await runScript(owner, { data: week });
    expect(run.fetches).toContain('/api/internal/user-insights-summary?username=testuser');
  });

  it('shows the note as one paragraph element per paragraph, and the meta line, to the owner', async () => {
    const run = await runScript(owner, { data: week });
    const summary = run.element('insights-summary');
    expect(summary.children.map((p) => [p.tagName, p.className, p.textContent])).toEqual([
      ['p', 'insights-note', PARAGRAPHS[0]],
      ['p', 'insights-note', PARAGRAPHS[1]],
    ]);
    const meta = run.element('insights-meta');
    expect(meta.hidden).toBe(false);
    expect(meta.textContent).toMatch(/^Updated .+\. Counts exclude likely duplicate scrobbles\.$/);
    expect(meta.textContent).not.toContain('2026-11-08T');
  });

  it('splits paragraphs on blank lines, including ones with spaces or extra newlines', async () => {
    const run = await runScript(owner, { data: { ...week, note: 'One.\n \nTwo.\n\n\nThree.' } });
    expect(run.element('insights-summary').children.map((p) => p.textContent)).toEqual(['One.', 'Two.', 'Three.']);
  });

  it('never parses response text as HTML', async () => {
    const hostile = { ...week, note: '<img src=x onerror="alert(1)">\n\n<b>bold</b>' };
    const run = await runScript(owner, { data: hostile });
    expect(run.element('insights-summary').children.map((p) => p.textContent)).toEqual([
      '<img src=x onerror="alert(1)">',
      '<b>bold</b>',
    ]);
    expect(run.innerHtmlWrites.join('\n')).not.toContain('<img');
    expect(run.innerHtmlWrites.join('\n')).not.toContain('<b>');
  });

  it('a visitor gets the line and the meta line, and no cooldown request', async () => {
    const line = "testuser played Meltt 31 times this week.";
    const run = await runScript(visitor, { data: { ...week, note: line, header: "testuser's week", mode: 'line' } });
    expect(run.element('insights-summary').children.map((p) => p.textContent)).toEqual([line]);
    expect(run.element('insights-meta').hidden).toBe(false);
    expect(run.fetches.some((url) => url.startsWith('/api/internal/user-insights-cooldown'))).toBe(false);
  });

  it('marks a refreshing note with "Updating..." on its last paragraph', async () => {
    const run = await runScript(owner, { data: { ...week, refreshing: true } });
    const [first, last] = run.element('insights-summary').children;
    expect(first.find('insights-updating')).toBeUndefined();
    expect(first.textContent).toBe(PARAGRAPHS[0]);
    expect(last.find('insights-updating')?.textContent).toBe('Updating...');
    expect(last.textContent).toBe(`${PARAGRAPHS[1]} Updating...`);
  });

  it('shows no "Updating..." on a settled note', async () => {
    const run = await runScript(owner, { data: week });
    expect(run.element('insights-summary').find('insights-updating')).toBeUndefined();
  });

  it('leaves out the time when pulledAt is not a date', async () => {
    const run = await runScript(owner, { data: { ...week, pulledAt: 'not a date' } });
    expect(run.element('insights-meta').textContent).toBe(DUPLICATES_COPY);
  });

  it('shows the sparse message as text and hides the meta line', async () => {
    const run = await runScript(owner, { data: null, sparse: true, message: 'Only <i>two</i> plays so far.' });
    expect(run.element('insights-summary').textContent).toBe('Only <i>two</i> plays so far.');
    expect(run.element('insights-meta').hidden).toBe(true);
  });

  it('shows the error message on an error response', async () => {
    const run = await runScript(owner, { error: 'Failed to load insights' });
    expect(run.element('insights-summary').textContent).toBe(
      'Unable to generate insights right now. Please try again later.',
    );
    expect(run.element('insights-meta').hidden).toBe(true);
  });

  it('hides the meta line while a refresh loads', async () => {
    const run = await runScript(owner, { data: week });
    expect(run.element('insights-meta').hidden).toBe(false);
    run.element('refresh-btn').dispatch('click');
    expect(run.element('insights-meta').hidden).toBe(true);
    expect(run.element('insights-summary').textContent).toBe('Reading your week...');
    expect(run.fetches).toContain('/api/internal/user-insights-summary?username=testuser&refresh=true');
    await run.settle();
    expect(run.element('insights-meta').hidden).toBe(false);
  });

  // The initial summary is still loading when Refresh is clicked, then answers after it.
  for (const [name, refreshed, summaryText] of [
    ['sparse', { data: null, sparse: true, message: 'Only two plays so far.' }, 'Only two plays so far.'],
    ['failed', { error: 'Failed' }, 'Unable to generate insights right now. Please try again later.'],
  ] as const) {
    it(`ignores the initial summary once a refresh started, then shows the ${name} refresh`, async () => {
      const initial = deferred();
      const refreshedSummary = deferred();
      const run = await runScript(owner, (call: number) => (call === 0 ? initial : refreshedSummary));
      run.element('refresh-btn').dispatch('click');
      initial.resolve({ data: week });
      await run.settle();
      expect(run.element('insights-summary').textContent).toBe('Reading your week...');
      refreshedSummary.resolve(refreshed);
      await run.settle();
      expect(run.element('insights-summary').textContent).toBe(summaryText);
      expect(run.element('insights-meta').hidden).toBe(true);
    });

    it(`keeps the ${name} refresh when the initial summary answers last`, async () => {
      const initial = deferred();
      const run = await runScript(owner, (call: number) => (call === 0 ? initial : refreshed));
      run.element('refresh-btn').dispatch('click');
      await run.settle();
      initial.resolve({ data: week });
      await run.settle();
      expect(run.element('insights-summary').textContent).toBe(summaryText);
      expect(run.element('insights-meta').hidden).toBe(true);
    });
  }

  it('logs a fixed code when the summary fails, never the response contents', async () => {
    const SENTINEL = 'upstream-body-9c1e';
    const rejected = deferred();
    rejected.reject(new SyntaxError(`Unexpected token in JSON: ${SENTINEL}`));
    const run = await runScript(owner, rejected);
    expect(run.element('insights-summary').textContent).toBe(
      'Unable to generate insights right now. Please try again later.',
    );
    expect(run.consoleArgs).toContain('[Insights] summary load failed');
    for (const arg of run.consoleArgs) {
      expect(arg).not.toBeInstanceOf(Error);
      expect(String(arg)).not.toContain(SENTINEL);
    }
  });

  it('renders no card and requests only the summary, recommendations and cooldown', async () => {
    expect(owner).not.toContain('insights-card');
    const run = await runScript(owner, { data: week });
    const paths = [...new Set(run.fetches.map((url) => url.split('?')[0]))].sort();
    expect(paths).toEqual([
      '/api/internal/user-insights-cooldown',
      '/api/internal/user-insights-recommendations',
      '/api/internal/user-insights-summary',
    ]);
  });
});

describe('insights album picks Spotify attribution', () => {
  const owner = renderPage(true);
  const SET_LINE = 'insights-spotify-set-line';
  const pick = (albumArt: string | null) => ({
    albumName: 'Dummy',
    artistName: 'Portishead',
    spotifyId: 'a1',
    artistSpotifyId: 'r1',
    albumArt,
    reason: 'Because you played Tricky.',
  });
  const withArt = { data: [pick('https://i.scdn.co/image/a'), pick(null)] };

  it('renders the picks set line hidden', () => {
    const match = owner.match(new RegExp(`(<div[^>]*\\bid="${SET_LINE}"[^>]*>)([\\s\\S]*?)</div>`));
    expect(match).not.toBeNull();
    expect(match![1]).toMatch(/\shidden(?:[\s=>])/);
    expect(match![2]).toContain('href="https://open.spotify.com/"');
  });

  it('shows the picks set line when a pick has Spotify art', async () => {
    const run = await runScript(owner, { data: week }, withArt);
    expect(run.element(SET_LINE).hidden).toBe(false);
  });

  it('keeps the picks set line hidden when no pick has art', async () => {
    const run = await runScript(owner, { data: week }, { data: [pick(null), pick(null)] });
    expect(run.element(SET_LINE).hidden).toBe(true);
  });

  for (const [name, answer] of [
    ['returns nothing', (picks: Deferred) => picks.resolve({ data: [] })],
    ['fails', (picks: Deferred) => picks.reject(new SyntaxError('Unexpected token'))],
  ] as const) {
    it(`hides the picks set line again while a refresh runs and when it ${name}`, async () => {
      const refreshedPicks = deferred();
      const run = await runScript(owner, { data: week }, (call: number) => (call === 0 ? withArt : refreshedPicks));
      expect(run.element(SET_LINE).hidden).toBe(false);
      run.element('refresh-btn').dispatch('click');
      expect(run.element(SET_LINE).hidden).toBe(true);
      answer(refreshedPicks);
      await run.settle();
      expect(run.element(SET_LINE).hidden).toBe(true);
    });

    // The initial picks are still loading when Refresh is clicked, then answer after it.
    it(`ignores initial picks that answer after a refresh started, then the refresh ${name}`, async () => {
      const initialPicks = deferred();
      const refreshedPicks = deferred();
      const run = await runScript(owner, { data: week }, (call: number) => (call === 0 ? initialPicks : refreshedPicks));
      run.element('refresh-btn').dispatch('click');
      const writesAtClick = run.innerHtmlWrites.length;
      initialPicks.resolve(withArt);
      await run.settle();
      expect(run.element(SET_LINE).hidden).toBe(true);
      expect(run.innerHtmlWrites.slice(writesAtClick).some((html) => html.includes('album-cards'))).toBe(false);
      answer(refreshedPicks);
      await run.settle();
      expect(run.element(SET_LINE).hidden).toBe(true);
    });
  }

  it('keeps refreshed picks and their set line when the initial picks fail after them', async () => {
    const initialPicks = deferred();
    const run = await runScript(owner, { data: week }, (call: number) => (call === 0 ? initialPicks : withArt));
    run.element('refresh-btn').dispatch('click');
    await run.settle();
    expect(run.element(SET_LINE).hidden).toBe(false);
    const writesAfterRefresh = run.innerHtmlWrites.length;
    initialPicks.reject(new SyntaxError('Unexpected token'));
    await run.settle();
    expect(run.element(SET_LINE).hidden).toBe(false);
    expect(run.innerHtmlWrites.length).toBe(writesAfterRefresh);
  });

  it('marks pick covers as small Spotify art', async () => {
    const run = await runScript(owner, { data: week }, withArt);
    const cards = run.innerHtmlWrites.filter((html) => html.includes('class="album-cards"')).at(-1) ?? '';
    expect(cards).toContain('class="album-card-image spotify-art spotify-art--small"');
  });

  // The model is asked for 4 picks but has returned as many as 16 (see packages/config/src/ai.ts).
  it('shows at most 20 picks, the most Spotify allows in one set', async () => {
    const picks = Array.from({ length: 25 }, (_, i) => ({ ...pick('https://i.scdn.co/image/a'), albumName: `Album ${i}` }));
    const run = await runScript(owner, { data: week }, { data: picks });
    const cards = run.innerHtmlWrites.filter((html) => html.includes('class="album-cards"')).at(-1) ?? '';
    expect(cards.match(/<div class="album-card">/g)).toHaveLength(20);
  });

  it('hides the picks set line when a sparse summary replaces the picks', async () => {
    const summary = deferred();
    const run = await runScript(owner, () => summary, withArt);
    expect(run.element(SET_LINE).hidden).toBe(false);
    summary.resolve({ data: null, sparse: true, message: 'Only two plays so far.' });
    await run.settle();
    expect(run.element(SET_LINE).hidden).toBe(true);
  });
});
