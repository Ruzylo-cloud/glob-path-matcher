/**
 * Expands a single (non-nested) `{a,b,c}` brace group into multiple
 * pattern strings — e.g. `"*.{js,ts}"` -> `["*.js", "*.ts"]`. Handles
 * multiple brace groups in one pattern by recursing on each expansion.
 * Nested braces (`{a,{b,c}}`) are not supported — the first unmatched
 * inner `{...}` is expanded literally as written.
 */
export function expandBraces(pattern: string): string[] {
  const match = /\{([^{}]*)\}/.exec(pattern);
  if (!match) return [pattern];

  const [full, inner] = match;
  const options = inner.split(",");
  const results: string[] = [];

  for (const opt of options) {
    const expanded = pattern.slice(0, match.index) + opt + pattern.slice(match.index + full.length);
    results.push(...expandBraces(expanded));
  }

  return results;
}
