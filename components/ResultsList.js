import CommentResult from "./CommentResult";

/**
 * @param {{
 *   results: Array<{ id: string; author: string; text: string; likes: string; published: string }>;
 *   videoId: string;
 *   keyword: string;
 *   loading: boolean;
 *   loadingMore: boolean;
 *   done: boolean;
 *   scanned: number;
 *   filtering: boolean;
 *   hasMore: boolean;
 *   onLoadMore: () => void;
 *   hasVideo: boolean;
 * }} props
 */
export default function ResultsList({
  results,
  videoId,
  keyword,
  loading,
  loadingMore,
  done,
  scanned,
  filtering,
  hasMore,
  onLoadMore,
  hasVideo,
}) {
  if (!hasVideo && !loading && results.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center text-sm text-zinc-500">
        Paste a YouTube URL to load comments. Add a keyword to filter matches.
      </p>
    );
  }

  if (hasVideo && !loading && !loadingMore && results.length === 0 && done) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-6 py-8 text-center">
        <p className="font-medium text-amber-900">
          {filtering ? "No matches found" : "No comments found"}
        </p>
        <p className="mt-1 text-sm text-amber-800">
          {filtering ? (
            <>
              Scanned {scanned.toLocaleString()} comments for &ldquo;{keyword}
              &rdquo;. Try another keyword or sort order.
            </>
          ) : (
            <>Comments may be disabled on this video.</>
          )}
        </p>
      </div>
    );
  }

  if (results.length === 0 && loading) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center text-sm text-zinc-500">
        Loading comments…
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {done && results.length > 0 && !hasMore && (
        <p className="text-sm text-zinc-600">
          {filtering ? (
            <>
              Done — scanned {scanned.toLocaleString()} comments, showing{" "}
              <strong>{results.length}</strong> match
              {results.length === 1 ? "" : "es"}.
            </>
          ) : (
            <>
              Loaded <strong>{results.length}</strong> comment
              {results.length === 1 ? "" : "s"}.
            </>
          )}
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
      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className="mx-auto mt-2 rounded-lg border border-zinc-300 bg-white px-8 py-3 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-black hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loadingMore ? "Loading…" : "Show more"}
        </button>
      )}
    </div>
  );
}
