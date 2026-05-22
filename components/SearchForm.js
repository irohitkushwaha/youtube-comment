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
  const canSearch = urlValid && keyword.trim().length > 0 && !loading;

  return (
    <form
      className="flex w-full flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSearch) onSearch();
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
          Keyword to find in comments
        </label>
        <input
          id="keyword"
          type="search"
          placeholder="e.g. tutorial, discount, timestamp"
          value={keyword}
          onChange={(e) => onKeywordChange(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-900 shadow-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
        />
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
        disabled={!canSearch}
        className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white shadow transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
      >
        {loading ? "Searching comments…" : "Search comments"}
      </button>
    </form>
  );
}
