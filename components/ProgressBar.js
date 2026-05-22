/**
 * @param {{
 *   scanned: number;
 *   matched: number;
 *   totalComments: number | null;
 *   searching: boolean;
 * }} props
 */
export default function ProgressBar({
  scanned,
  matched,
  totalComments,
  searching,
}) {
  if (!searching && scanned === 0) return null;

  const totalLabel =
    totalComments != null
      ? ` / ${totalComments.toLocaleString()}`
      : "";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600">
        <span>
          Scanned{" "}
          <strong className="text-zinc-900">
            {scanned.toLocaleString()}
            {totalLabel}
          </strong>{" "}
          comments
        </span>
        <span>
          <strong className="text-red-600">{matched}</strong> matches
        </span>
      </div>
      {searching && (
        <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-red-500" />
        </div>
      )}
    </div>
  );
}
