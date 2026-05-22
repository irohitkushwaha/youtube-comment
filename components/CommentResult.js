/**
 * @param {string} text
 * @param {string} keyword
 */
function highlightText(text, keyword) {
  if (!keyword) return text;
  const parts = text.split(
    new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"),
  );
  return parts.map((part, i) =>
    part.toLowerCase() === keyword.toLowerCase() ? (
      <mark
        key={i}
        className="rounded bg-yellow-200 px-0.5 font-medium text-zinc-900"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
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

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-red-200">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-zinc-900">{comment.author}</span>
        <span className="text-xs text-zinc-500">
          {comment.published}
          {comment.likes ? ` · ${comment.likes} likes` : ""}
        </span>
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
        {highlightText(comment.text, keyword)}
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
