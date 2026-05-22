import { highlightPattern } from "@/lib/commentSearch";

/**
 * @param {string} text
 * @param {RegExp | null} pattern
 */
function highlightWithPattern(text, pattern) {
  if (!pattern || !text) return text;

  const parts = [];
  let last = 0;
  pattern.lastIndex = 0;
  let match = pattern.exec(text);

  while (match) {
    const start = match.index;
    const end = start + match[0].length;
    if (end === 0) break;
    if (start > last) parts.push(text.slice(last, start));
    parts.push(
      <mark
        key={`${start}-${end}`}
        className="rounded bg-yellow-200 px-0.5 font-medium text-zinc-900"
      >
        {text.slice(start, end)}
      </mark>,
    );
    last = end;
    if (!pattern.global) break;
    match = pattern.exec(text);
  }

  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

/**
 * @param {{
 *   comment: { id: string; author: string; text: string; likes: string; published: string };
 *   videoId: string;
 *   keyword: string;
 * }} props
 */
export default function CommentResult({ comment, videoId, keyword }) {
  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}&lc=${comment.id}`;
  const pattern = highlightPattern(keyword);

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-red-200">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-zinc-900">
          {highlightWithPattern(comment.author, pattern)}
        </span>
        <span className="text-xs text-zinc-500">
          {comment.published}
          {comment.likes ? ` · ${comment.likes} likes` : ""}
        </span>
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
        {highlightWithPattern(comment.text, pattern)}
      </p>
      <a
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
      >
        View on YouTube →
      </a>
    </article>
  );
}
