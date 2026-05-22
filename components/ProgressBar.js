/**
 * @param {{
 *   processed: number;
 *   showing: number;
 *   totalComments: number | null;
 *   loading: boolean;
 *   filtering: boolean;
 * }} props
 */
export default function ProgressBar({
  processed,
  showing,
  totalComments,
  loading,
  filtering,
}) {
  if (!loading && processed === 0 && showing === 0) return null;

  const totalLabel =
    totalComments != null
      ? ` / ${totalComments.toLocaleString()}`
      : "";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600">
        <span>
          {filtering ? "Scanned" : "Loaded"}{" "}
          <strong className="text-zinc-900">
            {processed.toLocaleString()}
            {totalLabel}
          </strong>{" "}
          comments
        </span>
        <span>
          Showing <strong className="text-red-600">{showing}</strong>
          {filtering ? " matches" : ""}
        </span>
      </div>
      {loading && (
        <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-red-500" />
        </div>
      )}
    </div>
  );
}
