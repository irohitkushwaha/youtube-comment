/**
 * @param {{
 *   meta: { title: string; thumbnail: string; totalComments: number | null; videoId: string } | null;
 *   loading?: boolean;
 * }} props
 */
export default function VideoCard({ meta, loading }) {
  if (loading) {
    return (
      <div className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm animate-pulse">
        <div className="h-24 w-40 shrink-0 rounded-lg bg-zinc-200" />
        <div className="flex flex-1 flex-col gap-2 py-1">
          <div className="h-5 w-3/4 rounded bg-zinc-200" />
          <div className="h-4 w-1/3 rounded bg-zinc-100" />
        </div>
      </div>
    );
  }

  if (!meta) return null;

  const commentLabel =
    meta.totalComments != null
      ? `${meta.totalComments.toLocaleString()} comments`
      : "Comment count unavailable";

  return (
    <div className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={meta.thumbnail}
        alt=""
        className="h-24 w-40 shrink-0 rounded-lg object-cover"
      />
      <div className="min-w-0 flex-1">
        <h2 className="line-clamp-2 text-lg font-semibold text-zinc-900">
          {meta.title}
        </h2>
        <p className="mt-1 text-sm text-zinc-500">{commentLabel}</p>
      </div>
    </div>
  );
}
