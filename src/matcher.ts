import { expandBraces } from "./expand-braces";
import { segmentToRegexSource } from "./segment";

export interface GlobOptions {
  /** Match path-segment characters case-sensitively. Default true. */
  caseSensitive?: boolean;
  /**
   * If false (default), `*`/`**`/`?` never match a path segment that
   * starts with `.` (dotfile/dotdir), matching `.gitignore`/shell glob
   * convention — unless the pattern segment itself literally starts with
   * `.` (e.g. `.env*` still matches `.env.local`). Set true to allow
   * wildcards to match dotfiles.
   */
  dot?: boolean;
}

type Segment = "**" | { raw: string; regex: RegExp };

export interface CompiledMatcher {
  /** The original pattern string, including a leading "!" if present. */
  pattern: string;
  /** True if the pattern started with "!" (meaning: in list/negation context, this pattern un-matches). */
  negated: boolean;
  /** Tests a path against the pattern's own glob semantics (negation prefix has no effect here — see matchList). */
  test(path: string): boolean;
}

function compileVariant(variant: string, caseSensitive: boolean): Segment[] {
  return variant
    .split("/")
    .filter((s) => s.length > 0)
    .map((seg): Segment =>
      seg === "**"
        ? "**"
        : { raw: seg, regex: new RegExp("^" + segmentToRegexSource(seg) + "$", caseSensitive ? "" : "i") }
    );
}

function matchSegments(pattern: Segment[], path: string[], dot: boolean): boolean {
  if (pattern.length === 0) return path.length === 0;

  const [p, ...restP] = pattern;

  if (p === "**") {
    if (restP.length === 0) {
      if (!dot && path.some((s) => s.startsWith("."))) return false;
      return true;
    }
    for (let i = 0; i <= path.length; i++) {
      const consumed = path.slice(0, i);
      if (!dot && consumed.some((s) => s.startsWith("."))) continue;
      if (matchSegments(restP, path.slice(i), dot)) return true;
    }
    return false;
  }

  if (path.length === 0) return false;
  const [seg, ...restPath] = path;

  if (!dot && seg.startsWith(".") && !p.raw.startsWith(".")) return false;
  if (!p.regex.test(seg)) return false;

  return matchSegments(restP, restPath, dot);
}

/**
 * Compiles a glob pattern into a reusable matcher. Supports `*`, `**`
 * (spanning zero or more path segments), `?`, `[abc]`/`[a-z]`/`[!abc]`
 * character classes, `{a,b}` brace alternation, and a leading `!` negation
 * marker (tracked as `.negated`; `test()` itself ignores it — see
 * `matchList` for negation-order handling).
 */
export function compile(pattern: string, options: GlobOptions = {}): CompiledMatcher {
  const caseSensitive = options.caseSensitive ?? true;
  const dot = options.dot ?? false;

  let raw = pattern;
  let negated = false;
  if (raw.startsWith("!")) {
    negated = true;
    raw = raw.slice(1);
  }

  const variants = expandBraces(raw).map((v) => compileVariant(v, caseSensitive));

  return {
    pattern,
    negated,
    test(path: string): boolean {
      const pathSegs = path.split("/").filter((s) => s.length > 0);
      return variants.some((v) => matchSegments(v, pathSegs, dot));
    },
  };
}

/** Convenience one-shot match (equivalent to `compile(pattern, options).test(path)`). */
export function match(pattern: string, path: string, options: GlobOptions = {}): boolean {
  return compile(pattern, options).test(path);
}

/**
 * Applies `patterns` to `paths` in order with `.gitignore`-style
 * negation semantics: a path is included in the result if the LAST
 * pattern that matches it is not negated (an earlier match can be
 * un-matched by a later `!pattern`, and re-matched again after that).
 * Paths matched by no pattern are excluded.
 */
export function matchList(patterns: string[], paths: string[], options: GlobOptions = {}): string[] {
  const compiled = patterns.map((p) => compile(p, options));
  return paths.filter((path) => {
    let matched = false;
    for (const m of compiled) {
      if (m.test(path)) matched = !m.negated;
    }
    return matched;
  });
}
