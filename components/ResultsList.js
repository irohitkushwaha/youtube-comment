import CommentResult from "./CommentResult";

/**
 * @param {{
 *   results: Array<{ id: string; author: string; text: string; likes: string; published: string }>;
 *   videoId: string;
 *   keyword: string;
 *   searching: boolean;
 *   done: boolean;
 *   scanned: number;
 *   matched: number;
 * }} props
 */
export default function ResultsList({
  results,
  videoId,
  keyword,
  searching,
  done,
  scanned,
  matched,
}) {
  if (!searching && results.length === 0 && !done) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center text-sm text-zinc-500">
        Paste a YouTube URL and enter a keyword to search comments.
      </p>
    );
  }

  if (done && results.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-6 py-8 text-center">
        <p className="font-medium text-amber-900">No matches found</p>
        <p className="mt-1 text-sm text-amber-800">
          Searched {scanned.toLocaleString()} comments for &ldquo;{keyword}
          &rdquo;. Try another keyword or sort order.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {done && (
        <p className="text-sm text-zinc-600">
          Done — searched {scanned.toLocaleString()} comments, found{" "}
          <strong>{matched}</strong> match{matched === 1 ? "" : "es"}.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {results.map((comment) => (
          <li key={comment.id}>
            <CommentResult
              comment={comment}
              videoId={videoId}
              keyword={keyword}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
