# X-Intel Cosmos — Implementation Plan

## Prerequisites
- Create GitHub repo `Hugo-DL/x-intel-cosmos`
- Init Next.js 15 with TypeScript + Tailwind v4
- Copy `x-intel.sqlite` to project root for dev (gitignored)
- Symlink or configure DB path via env var `X_INTEL_DB_PATH`

## Task 1: Project scaffold + DB layer
**Files:** `package.json`, `next.config.ts`, `tailwind.config.ts`, `app/layout.tsx`, `lib/db.ts`, `lib/types.ts`, `.env.local`
**Steps:**
1. `npx create-next-app@latest x-intel-cosmos --typescript --tailwind --app --src-dir=false`
2. `npm install better-sqlite3 d3 d3-force` + `@types/better-sqlite3 @types/d3`
3. Create `lib/types.ts` with `Tweet`, `Author`, `TweetWithScore`, `ApiResponse` interfaces
4. Create `lib/db.ts` — `better-sqlite3` wrapper:
   - `getTweets(from: string, to: string, categories?: string[])` → joined tweets+authors
   - `getDateRange()` → min/max dates in DB
   - `getTrendingKeywords(from, to, limit)` → word frequency from tweet text
   - DB path from `process.env.X_INTEL_DB_PATH` defaulting to `~/.openclaw/data/x-intel/x-intel.sqlite`
5. Create `lib/scoring.ts` — engagement score calc, trusted author boost (load trusted-authors.json), bubble radius mapper
6. Set dark cosmic background in `app/layout.tsx` — `bg-[#0a0a0f] text-white min-h-screen`
**Verify:** `npm run dev` starts, layout renders dark background

## Task 2: API route
**Files:** `app/api/tweets/route.ts`
**Steps:**
1. `GET /api/tweets` with query params: `from`, `to`, `categories` (comma-separated), `limit` (default 500)
2. Call `db.getTweets()`, compute engagement scores via `scoring.ts`, sort by score desc
3. Extract trending keywords with `db.getTrendingKeywords()`
4. Return JSON: `{ tweets: TweetWithScore[], trending: string[], meta: { total, dateRange } }`
5. Add error handling for missing DB / invalid params
**Verify:** `curl localhost:3000/api/tweets?from=2026-04-27&to=2026-04-29` returns valid JSON with tweets

## Task 3: Starfield background + layout shell
**Files:** `components/Starfield.tsx`, `app/page.tsx`
**Steps:**
1. Starfield: canvas-based random dots with subtle twinkle animation, fixed position behind everything
2. Main page layout: full-viewport grid — cosmos canvas (center, 70% width), trending panel (right, 30%), timeline slider (bottom strip), category filters (top bar)
3. Wire up with placeholder content in each region
**Verify:** Page loads with starfield background, layout regions visible

## Task 4: CosmosCanvas — D3 force simulation
**Files:** `components/CosmosCanvas.tsx`, `lib/clustering.ts`
**Steps:**
1. `clustering.ts`: extract keywords from tweet text (stopword removal, frequency count), assign cluster IDs to tweets sharing top keywords
2. `CosmosCanvas.tsx`:
   - Fetch tweets from API on mount and when date range changes
   - Create D3 force simulation: `forceCenter`, `forceCollide` (radius-based), `forceManyBody` (slight repulsion), `forceX/Y` cluster gravity
   - Render on `<canvas>` for performance (not SVG — too many nodes)
   - Each bubble: radial gradient fill with category color + glow
   - Size = `sqrt(score) * scale`, clamped to 8-80px radius
   - Animation loop: `requestAnimationFrame` + simulation tick
3. Category color map: `{ DeFi: '#3b82f6', AI: '#a855f7', Crypto: '#eab308', 'Prediction Markets': '#22c55e', Macro: '#ef4444' }`
4. Smooth enter/exit animations when data changes (fade in/out over 500ms)
**Verify:** Bubbles render on screen, float and settle into clusters, sized correctly by engagement

## Task 5: Timeline slider
**Files:** `components/TimelineSlider.tsx`
**Steps:**
1. Horizontal range slider spanning full date range from API (`getDateRange`)
2. Draggable thumb + configurable window width selector (1d / 3d / 7d buttons)
3. Current date/range label centered above slider
4. On change: update API query params, trigger CosmosCanvas re-render with animation
5. Play/pause button: auto-advances slider by 1 hour per 500ms (with smooth bubble transitions)
6. Style: translucent glass-morphism bar at bottom, category-colored tick marks for tweet density per day
**Verify:** Slider moves, bubbles animate in/out as date range shifts, play button auto-advances

## Task 6: Hover + click interactions
**Files:** `components/TweetCard.tsx`, update `CosmosCanvas.tsx`
**Steps:**
1. Canvas hit detection: track mouse position, find nearest bubble within radius
2. Hover: show floating `TweetCard` near cursor — author name (@handle), follower count, tweet text (truncated 200 chars), engagement metrics row (❤️ 💬 🔁 💭), category badge
3. Hovered bubble: slight scale-up + brighter glow
4. Click: expand card with full tweet text + "Open on X →" link
5. Card styling: dark glass-morphism panel with category-colored border accent
**Verify:** Hover shows card, click expands it, link opens X in new tab

## Task 7: Category filters + trending panel
**Files:** `components/CategoryFilters.tsx`, `components/TrendingPanel.tsx`
**Steps:**
1. CategoryFilters: row of toggle pills at top, each with category color dot + label + count
   - Active = filled with glow, inactive = outline only
   - Toggle re-fetches API with updated categories param
   - Excluded bubbles animate out (shrink → fade)
2. TrendingPanel: right sidebar, top 10 keywords for current window
   - Each keyword sized by frequency (larger text = more frequent)
   - Click keyword → highlight matching bubbles (others dim to 20% opacity)
   - Animated: keywords slide up/down as rankings change between windows
**Verify:** Filters toggle categories with animation, trending keywords update with slider, click highlights work

## Task 8: Sentiment ambient glow
**Files:** `components/SentimentGlow.tsx`, update `lib/scoring.ts`
**Steps:**
1. Simple keyword sentiment: bullish words (moon, bullish, surge, ath, pump, launch, breakout) = +1, bearish words (crash, dump, bearish, fear, rug, scam, liquidat) = -1
2. Aggregate across visible tweets, weighted by engagement score
3. Map to color: warm purple-pink (bullish) ↔ cool blue-gray (bearish), neutral = base cosmic dark
4. Render as subtle radial gradient overlay behind bubbles, smooth CSS transition on change
**Verify:** Background shifts warm/cool as slider moves through bullish/bearish periods

## Task 9: Polish + deploy
**Files:** various
**Steps:**
1. Loading states: skeleton shimmer while API fetches
2. Empty states: "No tweets in this window" with cosmic illustration
3. Performance: virtualize if >500 bubbles, throttle slider updates to 16ms
4. Responsive: stack trending panel below on tablet, hide on mobile with toggle
5. Add README.md with screenshot, setup instructions, env vars
6. Create `.env.local.example` with `X_INTEL_DB_PATH`
7. Deploy to Vercel (Hugo's org)
**Verify:** Lighthouse performance score >80, smooth on 4k+ tweets, deployed and accessible
