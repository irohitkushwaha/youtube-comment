---
name: yt comment finder mvp
overview: Build a free, no-install YouTube Comment Finder web app on Next.js + JavaScript using youtubei.js (no YouTube Data API key needed), deployed to Vercel. Streams matching comments progressively so it works within Vercel's serverless timeouts.
todos:
  - id: scaffold
    content: Scaffold Next.js 15 app (JS, App Router, Tailwind) and install youtubei.js
    status: pending
  - id: lib
    content: Build lib/parseVideoId.js (URL regex) and lib/youtube.js (Innertube client wrapper + streamComments async generator)
    status: pending
  - id: api-video
    content: Implement app/api/video/route.js to return video title, thumbnail, and total comment count
    status: pending
  - id: api-search
    content: Implement app/api/search/route.js as an SSE streaming endpoint that filters comments by keyword and emits match/progress/done/error events
    status: pending
  - id: ui-form
    content: "Build SearchForm component: URL input with live videoId parsing + keyword input + sort toggle (newest/top)"
    status: pending
  - id: ui-results
    content: Build VideoCard, ProgressBar, ResultsList, CommentResult components with match highlighting and 'View on YouTube' deep links (?lc=COMMENT_ID)
    status: pending
  - id: ui-page
    content: Wire up app/page.js to consume the SSE stream via EventSource and render results progressively
    status: pending
  - id: polish
    content: Add empty/error states (invalid URL, comments disabled, no matches), loading skeletons, basic SEO meta tags
    status: pending
  - id: deploy
    content: Test locally, push to GitHub, deploy to Vercel (no env vars needed)
    status: pending
isProject: false
---

# YouTube Comment Finder — Build Plan

## 1. Stack & Constraints

- **Framework:** Next.js 15 (App Router) — single app for frontend + API
- **Language:** JavaScript only (no TypeScript)
- **Styling:** Tailwind CSS (default Next.js setup)
- **Engine:** [`youtubei.js`](https://github.com/LuanRT/YouTube.js) (~5k stars, MIT, no API key, no quota)
- **Deploy:** Vercel (hobby tier compatible via streaming)
- **No external DB for MVP** — add Upstash Redis later if needed for caching

## 2. Architecture & Data Flow

```mermaid
flowchart LR
    User[User pastes YouTube URL + keyword] --> Page[Next.js page /]
    Page -->|POST /api/search SSE| API[Edge/Node route handler]
    API --> Engine[youtubei.js Innertube]
    Engine -->|continuation tokens| YT[YouTube Innertube]
    YT -->|comment batches| Engine
    Engine -->|filter keyword| API
    API -->|stream matches via SSE| Page
    Page -->|render incrementally| User
```

Key idea: the API route is a **streaming endpoint** (Server-Sent Events). As `youtubei.js` paginates through comments, we filter in-memory and `controller.enqueue()` each match. The browser shows results as they appear — no waiting for the full scrape.

## 3. Project Structure

```
yt-comment-finder/
├── app/
│   ├── layout.js              # Root layout + Tailwind
│   ├── page.js                # Homepage (URL input + keyword + results)
│   ├── globals.css            # Tailwind
│   └── api/
│       ├── video/route.js     # GET ?id=... → returns title, thumbnail, totalComments
│       └── search/route.js    # GET ?videoId=...&q=...&sort=... → SSE stream of matches
├── lib/
│   ├── youtube.js             # Wraps youtubei.js (singleton Innertube instance, fetchVideoMeta, streamComments)
│   └── parseVideoId.js        # Extract videoId from any YouTube URL format
├── components/
│   ├── SearchForm.js          # URL + keyword inputs, advanced filters
│   ├── VideoCard.js           # Thumbnail + title + total comment count
│   ├── CommentResult.js       # Single result with highlight + "View on YouTube" link
│   ├── ProgressBar.js         # "Searched 3,200 / 18,000 comments — 7 matches"
│   └── ResultsList.js         # Streams results in, sortable
├── public/
├── next.config.mjs
├── tailwind.config.js
├── postcss.config.js
├── package.json
├── jsconfig.json              # Path aliases (e.g. @/lib/youtube)
└── README.md
```

## 4. Core Implementation Details

### a) `lib/parseVideoId.js`
Single regex covering: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`, `youtube.com/embed/`, mobile, with timestamps. Returns `{ videoId }` or `null`.

### b) `lib/youtube.js`
```js
import { Innertube } from 'youtubei.js';

let yt;
async function getClient() {
  if (!yt) yt = await Innertube.create({ retrieve_player: false });
  return yt;
}

export async function getVideoMeta(videoId) { /* title, thumb, commentCount */ }

export async function* streamComments(videoId, { sort = 'NEWEST_FIRST', maxScan = 5000 } = {}) {
  const client = await getClient();
  let section = await client.getComments(videoId, sort);
  let scanned = 0;
  while (section && scanned < maxScan) {
    for (const c of section.contents) {
      yield c;
      scanned++;
      if (scanned >= maxScan) return;
    }
    if (!section.has_continuation) return;
    section = await section.getContinuation();
  }
}
```

### c) `app/api/search/route.js` — SSE streaming endpoint
- `export const runtime = 'nodejs';` (youtubei.js needs Node, not Edge)
- `export const maxDuration = 60;` (Vercel hobby max with streaming)
- Returns a `ReadableStream`. For each yielded comment, run case-insensitive substring match against `q`. On match, `enqueue` an SSE event with `{ author, text, likes, publishedTime, commentId }`. Periodically enqueue `progress` events for the progress bar.

### d) `app/page.js` — Frontend flow
1. User pastes URL → parse client-side → if valid, fire `/api/video?id=...` for thumbnail+title.
2. User types keyword + optional filters → click Search.
3. Open `EventSource('/api/search?videoId=...&q=...')` → append matches as they arrive.
4. Each result has a "View on YouTube" link: `https://www.youtube.com/watch?v=VID&lc=COMMENT_ID` (jumps to that exact comment).
5. After stream ends: show "Searched N comments, M matches." with optional "Load more" button (sends a continuation token).

## 5. Features in MVP (ship first)

- Paste URL → auto-detect, show video meta
- Keyword search (case-insensitive substring)
- Streaming results with highlighted matches
- Sort: newest / top
- Click result → opens exact comment on YouTube
- Progress indicator
- Graceful errors (comments disabled, invalid URL, scrape blocked)

## 6. Features for v2 (after MVP works)

- "Search within results" client-side refinement
- Filter by author / regex / exclude word
- CSV export
- Shareable URL: `/?v=VIDEO_ID&q=keyword`
- SEO landing pages for `/youtube-comment-search`, `/youtube-comment-finder` (same tool, different H1/meta)
- Cache via Upstash Redis (24h TTL on `videoId`)

## 7. Risks & Mitigations

- **Vercel 60s cap:** mitigated by streaming + 5k-comment scan window + "load more".
- **YouTube changes break `youtubei.js`:** the library is the most-maintained Node Innertube client; pin to latest, add error boundary with friendly message.
- **No PoToken on serverless:** use `Innertube.create({ retrieve_player: false })` — comments work without it.

## 8. Key Snippets

Parsing URLs ([lib/parseVideoId.js](lib/parseVideoId.js)):

```js
const RX = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/;
export function parseVideoId(input) {
  const m = String(input).match(RX);
  return m ? m[1] : null;
}
```

SSE stream skeleton ([app/api/search/route.js](app/api/search/route.js)):

```js
export const runtime = 'nodejs';
export const maxDuration = 60;

import { streamComments } from '@/lib/youtube';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const videoId = searchParams.get('videoId');
  const q = (searchParams.get('q') || '').toLowerCase();

  const stream = new ReadableStream({
    async start(ctrl) {
      const enc = new TextEncoder();
      const send = (event, data) =>
        ctrl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      let scanned = 0, matched = 0;
      try {
        for await (const c of streamComments(videoId)) {
          scanned++;
          const text = c.content?.text || '';
          if (text.toLowerCase().includes(q)) {
            matched++;
            send('match', { id: c.comment_id, author: c.author?.name, text, likes: c.vote_count?.text, published: c.published_time });
          }
          if (scanned % 50 === 0) send('progress', { scanned, matched });
        }
        send('done', { scanned, matched });
      } catch (e) {
        send('error', { message: e.message });
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' },
  });
}
```

## 9. Deploy

1. `npx create-next-app@latest yt-comment-finder --js --tailwind --app --no-src-dir`
2. `npm i youtubei.js`
3. Build out files above
4. `git push` to GitHub, import in Vercel, deploy. No env vars needed.
