const REGEX_SPECIAL = /[.+^${}()|\\]/;

function escapeChar(c: string): string {
  return REGEX_SPECIAL.test(c) ? "\\" + c : c;
}

/**
 * Converts one glob path-segment (no `/`, braces already expanded) into a
 * regex source string. Supports `*` (any run of non-`/` chars, including
 * empty), `?` (exactly one non-`/` char), and `[...]`/`[!...]`/`[^...]`
 * character classes. Every other character is escaped safely.
 */
export function segmentToRegexSource(segment: string): string {
  let out = "";
  let i = 0;

  while (i < segment.length) {
    const c = segment[i];

    if (c === "*") {
      out += "[^/]*";
      i++;
    } else if (c === "?") {
      out += "[^/]";
      i++;
    } else if (c === "[") {
      let j = i + 1;
      let negate = false;
      if (segment[j] === "!" || segment[j] === "^") {
        negate = true;
        j++;
      }
      let body = "";
      while (j < segment.length && segment[j] !== "]") {
        body += segment[j];
        j++;
      }
      if (j >= segment.length) {
        // Unterminated class — treat the "[" as a literal character.
        out += "\\[";
        i++;
        continue;
      }
      const safeBody = body.replace(/\\/g, "\\\\");
      out += "[" + (negate ? "^" : "") + safeBody + "]";
      i = j + 1;
    } else {
      out += escapeChar(c);
      i++;
    }
  }

  return out;
}
