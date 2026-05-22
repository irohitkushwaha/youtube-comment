import { loadCommentsBatch } from "@/lib/youtube";

export const runtime = "nodejs";
export const maxDuration = 60;

const SORT_MAP = {
  newest: "NEWEST_FIRST",
  top: "TOP_COMMENTS",
  NEWEST_FIRST: "NEWEST_FIRST",
  TOP_COMMENTS: "TOP_COMMENTS",
};

const PAGE_SIZE = 15;

/** @param {Request} req */
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const videoId = searchParams.get("videoId");
  const q = (searchParams.get("q") || "").trim();
  const sortKey = searchParams.get("sort") || "newest";
  const skip = Math.max(0, parseInt(searchParams.get("skip") || "0", 10) || 0);
  const limit = Math.min(
    50,
    Math.max(1, parseInt(searchParams.get("limit") || String(PAGE_SIZE), 10) || PAGE_SIZE),
  );

  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return Response.json({ error: "Invalid video ID" }, { status: 400 });
  }

  const sort = SORT_MAP[sortKey] ?? "NEWEST_FIRST";

  try {
    const { comments, scanned, processed, hasMore, nextSkip } =
      await loadCommentsBatch(videoId, { sort, skip, limit, keyword: q });

    return Response.json({
      comments,
      scanned,
      processed,
      hasMore,
      nextSkip,
      loaded: comments.length,
      filtering: q.length > 0,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load comments";
    const friendly = message.toLowerCase().includes("comments")
      ? "Comments are disabled or unavailable on this video."
      : message;
    return Response.json({ error: friendly }, { status: 500 });
  }
}
