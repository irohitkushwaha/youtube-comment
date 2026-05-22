import { Innertube } from "youtubei.js";
import { commentMatches } from "@/lib/commentSearch";

let yt;

async function getClient() {
  if (!yt) {
    yt = await Innertube.create({ retrieve_player: false });
  }
  return yt;
}

/** @param {import('youtubei.js').default.CommentView | null | undefined} comment */
function commentText(comment) {
  if (!comment?.content) return "";
  if (typeof comment.content === "string") return comment.content;
  if (typeof comment.content.text === "string") return comment.content.text;
  if (typeof comment.content.toString === "function") {
    return comment.content.toString();
  }
  return "";
}

/** @param {import('youtubei.js').default.CommentThread} thread */
function normalizeComment(thread) {
  const c = thread.comment;
  if (!c) return null;
  return {
    id: c.comment_id,
    author: c.author?.name ?? "Unknown",
    text: commentText(c),
    likes: c.like_count ?? "0",
    published: c.published_time ?? "",
  };
}

/** @param {string | undefined} text */
function parseCommentCount(text) {
  if (!text) return null;
  const s = String(text).replace(/,/g, "");
  const m = s.match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return null;
  let n = parseFloat(m[1]);
  const unit = (m[2] || "").toUpperCase();
  if (unit === "K") n *= 1000;
  else if (unit === "M") n *= 1_000_000;
  else if (unit === "B") n *= 1_000_000_000;
  return Math.round(n);
}

/** @param {string} videoId */
export async function getVideoMeta(videoId) {
  const client = await getClient();

  const info = await client.getBasicInfo(videoId);
  const thumbnails = info.basic_info.thumbnail ?? [];
  const bestThumb = [...thumbnails].sort(
    (a, b) => (b.width ?? 0) - (a.width ?? 0),
  )[0];

  let totalComments = null;
  try {
    const comments = await client.getComments(videoId);
    const countText =
      comments.header?.comments_count?.toString?.() ??
      comments.header?.count?.toString?.() ??
      info.comments_entry_point_header?.comment_count?.toString?.();
    totalComments = parseCommentCount(countText);
  } catch {
    const fallback =
      info.comments_entry_point_header?.comment_count?.toString?.();
    totalComments = parseCommentCount(fallback);
  }

  return {
    videoId,
    title: info.basic_info.title ?? "Unknown video",
    thumbnail:
      bestThumb?.url ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    totalComments,
  };
}

/**
 * @param {string} videoId
 * @param {{ sort?: 'TOP_COMMENTS' | 'NEWEST_FIRST', maxScan?: number }} [options]
 */
export async function* streamComments(
  videoId,
  { sort = "NEWEST_FIRST", maxScan = 5000 } = {},
) {
  const client = await getClient();
  let section = await client.getComments(videoId, sort);
  let scanned = 0;

  while (section && scanned < maxScan) {
    for (const thread of section.contents) {
      const comment = normalizeComment(thread);
      if (!comment) continue;
      yield comment;
      scanned++;
      if (scanned >= maxScan) return;
    }
    if (!section.has_continuation) return;
    section = await section.getContinuation();
  }
}

const BATCH_MAX_SCAN = 5000;

/**
 * Load a page of comments (optionally filtered by keyword).
 * @param {string} videoId
 * @param {{
 *   sort?: 'TOP_COMMENTS' | 'NEWEST_FIRST';
 *   skip?: number;
 *   limit?: number;
 *   keyword?: string;
 * }} [options]
 */
export async function loadCommentsBatch(
  videoId,
  { sort = "NEWEST_FIRST", skip = 0, limit = 15, keyword = "" } = {},
) {
  const query = keyword.trim();
  const filtering = query.length > 0;
  const comments = [];
  let scanned = 0;
  let skipped = 0;
  let hasMore = false;

  const iter = streamComments(videoId, {
    sort,
    maxScan: skip + BATCH_MAX_SCAN,
  })[Symbol.asyncIterator]();

  while (scanned < skip + BATCH_MAX_SCAN) {
    const { value, done } = await iter.next();
    if (done) break;
    scanned++;
    if (skipped < skip) {
      skipped++;
      continue;
    }
    if (filtering && !commentMatches(value, query)) continue;
    comments.push(value);
    if (comments.length >= limit) break;
  }

  if (comments.length >= limit) {
    while (scanned < skip + BATCH_MAX_SCAN) {
      const { value, done } = await iter.next();
      if (done) break;
      scanned++;
      if (filtering && !commentMatches(value, query)) continue;
      hasMore = true;
      break;
    }
  }

  return {
    comments,
    /** Total YouTube comments examined in the stream (includes hasMore peek). */
    scanned,
    /** Comments loaded so far (shown in UI) — excludes peek-ahead. */
    processed: skip + comments.length,
    hasMore,
    nextSkip: scanned,
  };
}
