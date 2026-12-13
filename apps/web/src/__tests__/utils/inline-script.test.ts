// ABOUTME: Tests jsonForInlineScript, which serialises server values into inline <script> blocks
// ABOUTME: so a value can neither close the script element nor open an HTML comment.

import { describe, it, expect } from 'vitest';
import { jsonForInlineScript } from '../../utils/inline-script';

describe('jsonForInlineScript', () => {
  it('escapes a closing script tag and still parses back to the original', () => {
    const value = '</script><script>alert(1)</script>';
    const out = jsonForInlineScript(value);
    expect(out).not.toContain('<');
    expect(out).not.toContain('>');
    expect(JSON.parse(out)).toBe(value);
  });

  it('escapes an HTML comment opener', () => {
    expect(jsonForInlineScript('<!--')).not.toContain('<');
  });

  it('escapes ampersands', () => {
    const out = jsonForInlineScript('a & b');
    expect(out).not.toContain('&');
    expect(JSON.parse(out)).toBe('a & b');
  });

  it('escapes U+2028 and U+2029 and round-trips them', () => {
    const value = 'line\u2028sep\u2029para';
    const out = jsonForInlineScript(value);
    expect(out).not.toContain('\u2028');
    expect(out).not.toContain('\u2029');
    expect(JSON.parse(out)).toBe(value);
  });

  it('round-trips objects and arrays', () => {
    const value = [{ title: '</script>' }];
    expect(JSON.parse(jsonForInlineScript(value))).toEqual(value);
  });

  it('returns null for undefined', () => {
    expect(jsonForInlineScript(undefined)).toBe('null');
  });

  it('leaves ordinary values as plain JSON', () => {
    expect(jsonForInlineScript('Portishead')).toBe('"Portishead"');
    expect(jsonForInlineScript(null)).toBe('null');
  });
});
