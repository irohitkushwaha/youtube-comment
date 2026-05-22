"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseVideoId } from "@/lib/parseVideoId";
import SearchForm from "@/components/SearchForm";
import VideoCard from "@/components/VideoCard";
import ProgressBar from "@/components/ProgressBar";
import ResultsList from "@/components/ResultsList";

export default function Home() {
  const [url, setUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState("newest");
  const [videoMeta, setVideoMeta] = useState(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState(null);

  const [searching, setSearching] = useState(false);
  const [done, setDone] = useState(false);
  const [results, setResults] = useState([]);
  const [scanned, setScanned] = useState(0);
  const [matched, setMatched] = useState(0);
  const [searchError, setSearchError] = useState(null);

  const eventSourceRef = useRef(null);

  const videoId = parseVideoId(url);

  useEffect(() => {
    if (!videoId) {
      setVideoMeta(null);
      setMetaError(null);
      return;
    }

    const controller = new AbortController();
    setMetaLoading(true);
    setMetaError(null);

    fetch(`/api/video?id=${encodeURIComponent(videoId)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load video");
        setVideoMeta(data);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setVideoMeta(null);
        setMetaError(err.message);
      })
      .finally(() => setMetaLoading(false));

    return () => controller.abort();
  }, [videoId]);

  const stopSearch = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => () => stopSearch(), [stopSearch]);

  const startSearch = useCallback(() => {
    if (!videoId || !keyword.trim()) return;

    stopSearch();
    setSearching(true);
    setDone(false);
    setResults([]);
    setScanned(0);
    setMatched(0);
    setSearchError(null);

    const params = new URLSearchParams({
      videoId,
      q: keyword.trim(),
      sort,
    });

    const es = new EventSource(`/api/search?${params}`);
    eventSourceRef.current = es;

    es.addEventListener("match", (e) => {
      const comment = JSON.parse(e.data);
      setResults((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
      setMatched((m) => m + 1);
    });

    es.addEventListener("progress", (e) => {
      const { scanned: s, matched: m } = JSON.parse(e.data);
      setScanned(s);
      setMatched(m);
    });

    es.addEventListener("done", (e) => {
      const { scanned: s, matched: m } = JSON.parse(e.data);
      setScanned(s);
      setMatched(m);
      setDone(true);
      setSearching(false);
      es.close();
    });

    es.addEventListener("failed", (e) => {
      const { message } = JSON.parse(e.data);
      setSearchError(message);
      setSearching(false);
      setDone(true);
      es.close();
    });

    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) return;
      setSearchError("Connection lost. Try again in a moment.");
      setSearching(false);
      es.close();
    };
  }, [videoId, keyword, sort, stopSearch]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6">
      <header className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
          YouTube Comment Finder
        </h1>
        <p className="mt-2 text-zinc-600">
          Paste a video URL, enter a keyword, and stream matching comments as
          they are found. No API key needed.
        </p>
      </header>

      <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <SearchForm
          url={url}
          keyword={keyword}
          sort={sort}
          loading={searching}
          onUrlChange={setUrl}
          onKeywordChange={setKeyword}
          onSortChange={setSort}
          onSearch={startSearch}
        />
      </section>

      {(metaLoading || videoMeta || metaError) && (
        <section className="mb-6">
          {metaError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {metaError}
            </p>
          ) : (
            <VideoCard meta={videoMeta} loading={metaLoading} />
          )}
        </section>
      )}

      {(searching || scanned > 0) && (
        <section className="mb-6">
          <ProgressBar
            scanned={scanned}
            matched={matched}
            totalComments={videoMeta?.totalComments ?? null}
            searching={searching}
          />
        </section>
      )}

      {searchError && (
        <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {searchError}
        </p>
      )}

      <section>
        <ResultsList
          results={results}
          videoId={videoId ?? ""}
          keyword={keyword}
          searching={searching}
          done={done}
          scanned={scanned}
          matched={matched}
        />
      </section>

      <footer className="mt-12 pb-6 text-center text-xs text-zinc-400">
        Uses youtubei.js (Innertube). Not affiliated with YouTube.
      </footer>
    </div>
  );
}
