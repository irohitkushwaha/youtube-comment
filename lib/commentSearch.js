/**
 * Comment search: plain (fuzzy), regex, text + author.
 * Shared by server filter (youtube.js) and client highlights (CommentResult).
 */

/** @param {string} raw */
export function parseSearchQuery(raw) {
  const q = raw.trim();
  if (!q) return { type: "none", raw: q };

  const regexWrap = q.match(/^\/(.+)\/([a-z]*)$/i);
  if (regexWrap) {
    try {
      new RegExp(regexWrap[1], regexWrap[2]);
      return {
        type: "regex",
        pattern: regexWrap[1],
        flags: regexWrap[2],
        raw: q,
      };
    } catch {
      /* fall through to plain */
    }
  }

  return {
    type: "plain",
    tokens: q.toLowerCase().split(/\s+/).filter(Boolean),
    raw: q,
  };
}

/** @param {string} a @param {string} b */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const rows = a.length + 1;
  const cols = b.length + 1;
  /** @type {number[]} */
  let prev = Array.from({ length: cols }, (_, i) => i);
  /** @type {number[]} */
  let curr = new Array(cols);

  for (let i = 1; i < rows; i++) {
    curr[0] = i;
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

/** @param {number} len */
export function maxEditDistance(len) {
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  if (len <= 10) return 2;
  return Math.min(3, Math.floor(len / 4));
}

/**
 * Typo-tolerant substring / word match.
 * @param {string} haystack
 * @param {string} needle
 */
export function fuzzyIncludes(haystack, needle) {
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();
  if (!n) return true;
  if (h.includes(n)) return true;

  const maxDist = maxEditDistance(n.length);
  if (maxDist === 0) return false;

  const words = h.split(/\W+/).filter(Boolean);
  const wordLimit = maxEditDistance(Math.max(n.length, 1));
  for (const word of words) {
    if (levenshtein(word, n) <= wordLimit) return true;
  }

  const winMax = n.length + maxDist;
  for (let start = 0; start < h.length; start++) {
    const minLen = Math.max(1, n.length - maxDist);
    const maxLen = Math.min(h.length - start, winMax);
    for (let len = minLen; len <= maxLen; len++) {
      if (levenshtein(h.slice(start, start + len), n) <= maxDist) return true;
    }
  }
  return false;
}

/**
 * @param {string} token
 * @param {string} text
 * @param {string} author
 */
function tokenMatchesComment(token, text, author) {
  if (token.startsWith("@")) {
    const name = token.slice(1);
    if (!name) return true;
    return fuzzyIncludes(author, name);
  }
  return fuzzyIncludes(text, token) || fuzzyIncludes(author, token);
}

/**
 * @param {{ text: string; author: string }} comment
 * @param {string} rawQuery
 */
export function commentMatches(comment, rawQuery) {
  const parsed = parseSearchQuery(rawQuery);
  if (parsed.type === "none") return true;

  const text = comment.text ?? "";
  const author = comment.author ?? "";

  if (parsed.type === "regex") {
    try {
      const re = new RegExp(parsed.pattern, parsed.flags);
      return re.test(text) || re.test(author);
    } catch {
      return false;
    }
  }

  return parsed.tokens.every((token) =>
    tokenMatchesComment(token, text, author),
  );
}

/**
 * Build a global RegExp for UI highlighting (exact tokens or regex body).
 * @param {string} rawQuery
 * @returns {RegExp | null}
 */
export function highlightPattern(rawQuery) {
  const parsed = parseSearchQuery(rawQuery);
  if (parsed.type === "none") return null;

  if (parsed.type === "regex") {
    try {
      const flags = parsed.flags.includes("g")
        ? parsed.flags
        : `${parsed.flags}g`;
      return new RegExp(parsed.pattern, flags);
    } catch {
      return null;
    }
  }

  const escaped = parsed.tokens
    .map((t) => (t.startsWith("@") ? t.slice(1) : t))
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter(Boolean);
  if (!escaped.length) return null;
  return new RegExp(`(${escaped.join("|")})`, "gi");
}
