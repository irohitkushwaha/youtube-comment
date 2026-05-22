"use client";

import { parseVideoId } from "@/lib/parseVideoId";

/**
 * @param {{
 *   url: string;
 *   keyword: string;
 *   sort: 'newest' | 'top';
 *   loading: boolean;
 *   onUrlChange: (v: string) => void;
 *   onKeywordChange: (v: string) => void;
 *   onSortChange: (v: 'newest' | 'top') => void;
 *   onSearch: () => void;
 * }} props
 */
export default function SearchForm({
  url,
  keyword,
  sort,
  loading,
  onUrlChange,
  onKeywordChange,
  onSortChange,
  onSearch,
}) {
  const videoId = parseVideoId(url);
  const urlValid = Boolean(videoId);
  const canSubmit = urlValid && !loading;
  const hasKeyword = keyword.trim().length > 0;

  return (
    <form
      className="flex w-full flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSearch();
      }}
    >
      <div>
        <label
          htmlFor="video-url"
          className="mb-1.5 block text-sm font-medium text-zinc-700"
        >
          YouTube video URL
        </label>
        <input
          id="video-url"
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-900 shadow-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
        />
        {url.trim() && !urlValid && (
          <p className="mt-1.5 text-sm text-red-600">
            Paste a valid YouTube watch, Shorts, or youtu.be link.
          </p>
        )}
        {urlValid && (
          <p className="mt-1.5 text-sm text-emerald-600">
            Video detected: {videoId}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="keyword"
          className="mb-1.5 block text-sm font-medium text-zinc-700"
        >
          Keyword <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <input
          id="keyword"
          type="search"
          placeholder="e.g. tutorial, @username, /discount|sale/i"
          value={keyword}
          onChange={(e) => onKeywordChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-900 shadow-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
        />
        <p className="mt-1.5 text-xs text-zinc-500">
          Matches comment text and author. Typos tolerated (e.g. &ldquo;tutoral&rdquo;
          → tutorial). Use <code className="rounded bg-zinc-100 px-1">/pattern/i</code>{" "}
          for regex.
        </p>
      </div>

      <fieldset className="flex flex-wrap gap-4">
        <legend className="sr-only">Sort comments by</legend>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="radio"
            name="sort"
            value="newest"
            checked={sort === "newest"}
            onChange={() => onSortChange("newest")}
            className="accent-red-600"
          />
          Newest first
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="radio"
            name="sort"
            value="top"
            checked={sort === "top"}
            onChange={() => onSortChange("top")}
            className="accent-red-600"
          />
          Top comments
        </label>
      </fieldset>

      <button
        type="submit"
        disabled={!canSubmit}
        className="rounded-lg bg-black px-6 py-3 font-semibold text-white shadow transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
      >
        {loading
          ? hasKeyword
            ? "Searching comments…"
            : "Loading comments…"
          : hasKeyword
            ? "Search comments"
            : "Reload comments"}
      </button>
    </form>
  );
}
