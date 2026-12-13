// ABOUTME: Serialises server values for interpolation into inline <script> blocks.
// ABOUTME: Escapes characters that could close the script element, open an HTML comment, or end a JS line.

// JSON.stringify leaves these characters raw. As \uXXXX escapes they mean the same inside a JS string
// literal, but the HTML parser can no longer see `</script>` or `<!--`, and U+2028/U+2029 can't break
// older JS parsers' string literals.
const INLINE_SCRIPT_ESCAPES: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

/**
 * Returns `value` as a JavaScript expression that is safe to place inside an inline `<script>`.
 * Use this, never bare JSON.stringify, for every server value written into a page script.
 * `undefined` becomes `null`, since JSON.stringify(undefined) returns undefined rather than a string.
 */
export function jsonForInlineScript(value: unknown): string {
  if (value === undefined) return 'null';
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => INLINE_SCRIPT_ESCAPES[char]);
}
