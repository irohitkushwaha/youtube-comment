"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseVideoId } from "@/lib/parseVideoId";
import SearchForm from "@/components/SearchForm";
import VideoCard from "@/components/VideoCard";
import ProgressBar from "@/components/ProgressBar";
import ResultsList from "@/components/ResultsList";

const PAGE_SIZE = 15;

export default function Home() {
  const [url, setUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState("newest");
  const [videoMeta, setVideoMeta] = useState(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [done, setDone] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [results, setResults] = useState([]);
  const [scanned, setScanned] = useState(0);
  const [processed, setProcessed] = useState(0);
  const [loadError, setLoadError] = useState(null);
  const [activeKeyword, setActiveKeyword] = useState("");

  const [reviews, setReviews] = useState([
    {
      id: "r1",
      author: "Jessica M.",
      role: "Content Creator",
      rating: 5,
      text: "Saves me hours of scrolling! Best youtube comment search tool out there.",
    },
    {
      id: "r2",
      author: "David L.",
      role: "Social Media Manager",
      rating: 5,
      text: "The YouTube comment Finder by username actually works. No API key needed, instantly found my giveaway winner!",
    },
    {
      id: "r3",
      author: "Elena R.",
      role: "Academic Researcher",
      rating: 5,
      text: "Super fast and clean UI. I always use this comment finder youtube tool for checking video discussions.",
    },
    {
      id: "r4",
      author: "Michael S.",
      role: "YouTuber & Video Editor",
      rating: 5,
      text: "Finding specific viewer feedback on my tutorials used to be a nightmare. This comment finder youtube tool lets me search by keywords like 'bug' or 'error' in seconds.",
    },
    {
      id: "r5",
      author: "Sarah P.",
      role: "Digital Marketer",
      rating: 5,
      text: "Perfect for analyzing user sentiment and competitor videos. I run quick youtube comment search queries to see what features users are asking for.",
    },
    {
      id: "r6",
      author: "Ryan J.",
      role: "Contest & Giveaway Host",
      rating: 5,
      text: "My absolute favorite YouTube comment Finder by username. I host weekly giveaways and being able to find exact user comments instantly makes selection stress-free!",
    },
  ]);

  const [showAddReview, setShowAddReview] = useState(false);
  const [newReviewName, setNewReviewName] = useState("");
  const [newReviewRole, setNewReviewRole] = useState("");
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState("");
  const [addReviewSuccess, setAddReviewSuccess] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("yt_comment_finder_reviews");
    if (saved) {
      try {
        setReviews(JSON.parse(saved));
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const handleAddReview = useCallback((e) => {
    e.preventDefault();
    if (!newReviewName.trim() || !newReviewText.trim()) return;

    const newReview = {
      id: String(Date.now()),
      author: newReviewName.trim(),
      role: newReviewRole.trim() || "User",
      rating: newReviewRating,
      text: newReviewText.trim(),
    };

    setReviews((prev) => {
      const updated = [newReview, ...prev];
      localStorage.setItem("yt_comment_finder_reviews", JSON.stringify(updated));
      return updated;
    });

    setNewReviewName("");
    setNewReviewRole("");
    setNewReviewRating(5);
    setNewReviewText("");
    setAddReviewSuccess(true);
    setShowAddReview(false);

    setTimeout(() => {
      setAddReviewSuccess(false);
    }, 5000);
  }, [newReviewName, newReviewRole, newReviewRating, newReviewText]);

  const skipRef = useRef(0);
  const loadGenRef = useRef(0);

  const videoId = parseVideoId(url);
  const filtering = activeKeyword.trim().length > 0;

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

  const resetComments = useCallback(() => {
    skipRef.current = 0;
    setResults([]);
    setScanned(0);
    setProcessed(0);
    setDone(false);
    setHasMore(false);
    setLoadError(null);
    setActiveKeyword("");
  }, []);

  useEffect(() => {
    resetComments();
  }, [videoId, resetComments]);

  const fetchBatch = useCallback(
    async ({ reset, keywordOverride }) => {
      if (!videoId) return;

      const q = (keywordOverride ?? keyword).trim();
      const gen = ++loadGenRef.current;
      const isMore = !reset && skipRef.current > 0;

      if (reset) {
        skipRef.current = 0;
        setLoading(true);
        setResults([]);
        setScanned(0);
    setProcessed(0);
        setDone(false);
        setHasMore(false);
        setLoadError(null);
        setActiveKeyword(q);
      } else {
        setLoadingMore(true);
      }

      const params = new URLSearchParams({
        videoId,
        sort,
        skip: String(skipRef.current),
        limit: String(PAGE_SIZE),
      });
      if (q) params.set("q", q);

      try {
        const res = await fetch(`/api/search?${params}`);
        const data = await res.json();
        if (gen !== loadGenRef.current) return;

        if (!res.ok) {
          throw new Error(data.error || "Failed to load comments");
        }

        skipRef.current = data.nextSkip ?? skipRef.current;
        setScanned(data.scanned);
        setHasMore(Boolean(data.hasMore));
        setDone(!data.hasMore);

        setProcessed(data.processed ?? data.scanned);
        setResults((prev) => {
          const base = reset ? [] : prev;
          const seen = new Set(base.map((c) => c.id));
          const added = data.comments.filter((c) => !seen.has(c.id));
          return [...base, ...added];
        });
      } catch (err) {
        if (gen !== loadGenRef.current) return;
        setLoadError(
          err instanceof Error ? err.message : "Failed to load comments",
        );
        if (reset) setDone(true);
      } finally {
        if (gen !== loadGenRef.current) return;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [videoId, keyword, sort],
  );

  const startLoad = useCallback(
    (opts = {}) => {
      if (!videoId) return;
      fetchBatch({ reset: true, keywordOverride: opts.keyword });
    },
    [videoId, fetchBatch],
  );

  const loadMore = useCallback(() => {
    if (!videoId || loading || loadingMore || !hasMore) return;
    fetchBatch({ reset: false, keywordOverride: activeKeyword });
  }, [videoId, loading, loadingMore, hasMore, fetchBatch, activeKeyword]);

  useEffect(() => {
    if (!videoId || metaLoading || metaError || !videoMeta) return;
    startLoad({ keyword: activeKeyword });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load when video or sort changes
  }, [videoId, videoMeta, metaLoading, metaError, sort]);

  const handleUrlChange = useCallback((v) => {
    setUrl(v);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
        <Image
          src="/youtube-comment-finder.png"
          alt=""
          width={128}
          height={64}
          priority
          aria-hidden
          className="h-auto w-24 shrink-0 sm:w-28"
        />
        <div className="min-w-0 w-full flex-1 text-center sm:text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            YouTube Comment Finder
          </h1>
          <p className="mt-2 text-zinc-600 sm:mt-4">
            Paste a video URL to search youtube comments or browse comments, or search by keyword, username,
            or regex (typo-friendly).
          </p>
        </div>
      </header>

      <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <SearchForm
          url={url}
          keyword={keyword}
          sort={sort}
          loading={loading}
          onUrlChange={handleUrlChange}
          onKeywordChange={setKeyword}
          onSortChange={setSort}
          onSearch={() => startLoad()}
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

      {(loading || loadingMore || processed > 0 || scanned > 0) && (
        <section className="mb-6">
          <ProgressBar
            processed={filtering ? scanned : processed}
            showing={results.length}
            totalComments={videoMeta?.totalComments ?? null}
            loading={loading || loadingMore}
            filtering={filtering}
          />
        </section>
      )}

      {loadError && (
        <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </p>
      )}

      <section>
        <ResultsList
          results={results}
          videoId={videoId ?? ""}
          keyword={activeKeyword}
          loading={loading}
          loadingMore={loadingMore}
          done={done}
          scanned={scanned}
          filtering={filtering}
          hasMore={hasMore}
          onLoadMore={loadMore}
          hasVideo={Boolean(videoId && videoMeta)}
        />
      </section>

      {!videoId && (
        <>
          <section className="mt-12 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm text-zinc-700">
            <h2 className="mb-4 text-2xl font-bold text-zinc-900">The Ultimate YouTube Comment Finder</h2>
            <p className="mb-4">
              Looking for a specific comment on a viral video? Our <strong>YouTube comment finder</strong> is the perfect tool to help you search through thousands of comments instantly. Whether you want to perform a <strong>youtube comment search</strong> by keyword or find a specific user with our <strong>YouTube comment Finder by username</strong> feature, we've got you covered.
            </p>
            <h3 className="mb-2 text-xl font-semibold text-zinc-900">How to use this comment finder youtube tool?</h3>
            <ul className="mb-4 list-inside list-disc space-y-2">
              <li>Paste the URL of any YouTube video in the search bar.</li>
              <li>Enter a keyword, phrase, or username to filter the comments.</li>
              <li>Sort the results by newest or top comments.</li>
              <li>Instantly view the matching comments without needing any API keys!</li>
            </ul>
            <p>
              Finding comments has never been easier. Stop scrolling endlessly and start using the most efficient <strong>youtube comment finder</strong> today!
            </p>
          </section>

          {/* Testimonials section */}
          <section className="mt-12">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-2xl font-bold text-zinc-900 text-center sm:text-left">Loved by Content Creators & Researchers</h2>
              <button
                onClick={() => setShowAddReview((prev) => !prev)}
                className="self-center sm:self-auto rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                {showAddReview ? "Cancel Review" : "Write a Review"}
              </button>
            </div>

            {addReviewSuccess && (
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 text-center">
                Thank you! Your review has been added successfully.
              </div>
            )}

            {showAddReview && (
              <form onSubmit={handleAddReview} className="mb-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-zinc-900">Write a Review</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700">Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Jessica M."
                      value={newReviewName}
                      onChange={(e) => setNewReviewName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 text-sm shadow-sm outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-700">Role / Occupation</label>
                    <input
                      type="text"
                      placeholder="e.g. Content Creator"
                      value={newReviewRole}
                      onChange={(e) => setNewReviewRole(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 text-sm shadow-sm outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="mb-1 block text-sm font-medium text-zinc-700">Rating</span>
                  <div className="flex gap-2 text-2xl">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReviewRating(star)}
                        className={`transition hover:scale-110 ${
                          star <= newReviewRating ? "text-yellow-500" : "text-zinc-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <label className="mb-1 block text-sm font-medium text-zinc-700">Review Text</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your experience with our YouTube comment finder..."
                    value={newReviewText}
                    onChange={(e) => setNewReviewText(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 text-sm shadow-sm outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                  />
                </div>
                <div className="mt-5 flex gap-3">
                  <button
                    type="submit"
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    Submit Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddReview(false)}
                    className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-6 sm:grid-cols-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                  <p className="text-sm text-zinc-600 italic">
                    "{r.text}"
                  </p>
                  <div className="mt-4">
                    <div className="text-yellow-500 text-sm mb-1">
                      {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                    </div>
                    <p className="text-xs font-semibold text-zinc-900">{r.author}</p>
                    <p className="text-[10px] text-zinc-500">{r.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ section */}
          <section className="mt-12" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="mb-6 text-2xl font-bold text-zinc-900">Frequently Asked Questions</h2>
            <div className="space-y-4">
              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">What is a YouTube comment finder?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  A YouTube comment finder is a free tool that lets you search and filter comments on any public YouTube video. Paste a video URL, enter a keyword or username, and see matching comments without scrolling through thousands of replies manually.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">How do I use this YouTube comment search tool?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Copy the YouTube video link (watch, Shorts, or youtu.be), paste it into the URL field, optionally add a keyword or <strong>@username</strong>, choose newest or top comments, then click Search comments. Results load 15 at a time; use Load more to keep searching.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Can I use this as a YouTube comment Finder by username?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Yes. Type <strong>@username</strong> or the display name in the keyword field. The tool matches both comment text and author names, so you can find every comment from a specific person on that video.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Is this comment finder YouTube official?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  No. This is an independent comment finder YouTube viewers can use for research and moderation. It is not affiliated with, endorsed by, or operated by YouTube or Google.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Do I need a YouTube API key?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  No API key is required. The tool uses Innertube (youtubei.js) to fetch comments the same way the YouTube client does, so you can start a youtube comment search immediately.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">What video URLs are supported?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Standard watch links (<code>youtube.com/watch?v=...</code>), Shorts (<code>youtube.com/shorts/...</code>), and short links (<code>youtu.be/...</code>) are supported. Invalid or private videos may show an error.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Can I search comments with typos or regex?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Yes. Keyword search is typo-tolerant (e.g. "tutoral" can still match "tutorial"). For advanced filters, use regex syntax like <code>/discount|sale/i</code> in the keyword field.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Why do only 15 comments load at first?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Comments load in batches of 15 to keep the page fast and reduce load on YouTube’s systems. Click <strong>Load more</strong> to continue scanning until no more comments match your filter or the thread ends.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Can I search all comments on a video with millions of views?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  The tool scans through the comment thread progressively. Very large threads take longer; keyword or username filters help you find relevant comments without reading everything.
                </p>
              </details>

              <details className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-1.5 text-zinc-900">
                  <h3 className="font-semibold text-base">Is it free to use this youtube comment finder?</h3>
                  <span className="shrink-0 rounded-full bg-zinc-100 p-1.5 text-zinc-900 transition group-open:-rotate-180">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-4 leading-relaxed text-zinc-600 text-sm">
                  Yes. The YouTube comment finder is 100% free to use for searching public video comments by keyword, username, or regex.
                </p>
              </details>
            </div>
          </section>
        </>
      )}

      <footer className="mt-12 pb-6 text-center text-xs text-zinc-400">
        © 2026 YouTube Comment Finder. All rights reserved.
      </footer>
    </div>
  );
}
