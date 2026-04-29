# X-Intel Cosmos — Design Doc

## Vision
A cosmic-scale data visualization dashboard that renders X-Intel tweets as an animated bubble galaxy. Users scrub a timeline slider to observe how trending topics and sentiment evolve across days. Each bubble = one tweet, sized by engagement, colored by category, clustered by topic gravity.

## Data Source
- **Database:** `~/.openclaw/data/x-intel/x-intel.sqlite`
- **Current data:** ~4,100 tweets, 124 authors, 5 lists, 7 days of history (growing daily)
- **Categories:** DeFi, AI, Crypto, Prediction Markets, Macro (+ subcategories from trusted-authors.json)
- **Schema:** tweets (id, tweet_id, author_handle, author_name, text, created_at, likes, retweets, replies, quotes, url, list_name, is_retweet), authors (handle, name, category, followers_count)

## Core Interactions

### 1. Cosmic Bubble View (main canvas)
- Each tweet = a bubble floating in 2D space
- **Size** = engagement score (likes + retweets×2 + quotes×3)
- **Color** = category (DeFi=blue, AI=purple, Crypto=gold, Prediction Markets=green, Macro=red)
- **Opacity** = recency within selected window (fresh=bright, aging=fading)
- Bubbles cluster by topic similarity (keyword/hashtag gravity)
- Smooth physics-based animation (d3-force or similar)
- Hover → tweet preview card (author, avatar placeholder, text snippet, metrics, link)
- Click → expand card with full text + direct X link

### 2. Timeline Slider
- Horizontal slider at bottom, scrubs through available date range
- Configurable window width (1 day, 3 days, 7 days)
- As slider moves: bubbles animate in/out, resize, reposition
- Current date/range displayed prominently
- Play button for auto-advance animation

### 3. Category Filters
- Toggle buttons for each category (DeFi/AI/Crypto/PM/Macro)
- Active categories glow, inactive fade to gray
- Filtering animates: excluded bubbles shrink and disappear

### 4. Trending Topics Panel (side)
- Top 5-10 keywords/hashtags for current time window
- Sized by frequency, animated as they rise/fall
- Click a topic → highlight related bubbles in the galaxy

### 5. Sentiment Indicator
- Ambient background color shift based on aggregate sentiment of visible tweets
- Simple heuristic: engagement-weighted positive/negative keyword scoring
- Gradient from warm (bullish) to cool (bearish)

## Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript)
- **Visualization:** D3.js (d3-force for physics simulation) + Canvas/WebGL for performance
- **Styling:** Tailwind CSS v4 + custom cosmic theme (dark background, glowing elements)
- **Data:** Static JSON export from SQLite (build-time) OR API route reading SQLite directly
- **Deployment:** Vercel (Hugo's org) or local dev server
- **DB access:** Better-sqlite3 in API route for server-side reads, JSON payload to client

## Design Language
- **Background:** Deep space black (#0a0a0f) with subtle star field
- **Bubbles:** Soft glow effect, category-colored with radial gradient
- **Typography:** Inter or Space Grotesk, light weights
- **Animations:** Smooth 60fps, eased transitions, no jank
- **Mobile:** Responsive but desktop-first (this is a power tool)

## Architecture

```
x-intel-cosmos/
├── app/
│   ├── layout.tsx          # Root layout, cosmic theme
│   ├── page.tsx            # Main dashboard page
│   └── api/
│       └── tweets/
│           └── route.ts    # API: query x-intel.sqlite by date range
├── components/
│   ├── CosmosCanvas.tsx    # Main D3 force simulation + canvas renderer
│   ├── TimelineSlider.tsx  # Date range scrubber with play/pause
│   ├── CategoryFilters.tsx # Toggle buttons per category
│   ├── TweetCard.tsx       # Hover/click detail card
│   ├── TrendingPanel.tsx   # Side panel with trending topics
│   ├── SentimentGlow.tsx   # Ambient background effect
│   └── Starfield.tsx       # Decorative background stars
├── lib/
│   ├── db.ts               # better-sqlite3 wrapper for x-intel.sqlite
│   ├── scoring.ts          # Engagement score + sentiment heuristics
│   ├── clustering.ts       # Topic extraction + bubble grouping
│   └── types.ts            # TypeScript interfaces
├── public/
│   └── ...
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

## API Design

### GET /api/tweets?from=YYYY-MM-DD&to=YYYY-MM-DD&categories=defi,ai
Returns:
```json
{
  "tweets": [
    {
      "id": "...",
      "author": { "handle": "...", "name": "...", "category": "defi", "followers": 12500 },
      "text": "...",
      "created_at": "...",
      "metrics": { "likes": 87, "retweets": 15, "replies": 38, "quotes": 9 },
      "score": 226,
      "url": "https://x.com/...",
      "list_name": "DeFi"
    }
  ],
  "trending": ["keyword1", "keyword2", ...],
  "meta": { "total": 423, "dateRange": ["2026-04-27", "2026-04-29"] }
}
```

## Engagement Score Formula
`score = likes + (retweets × 2) + (quotes × 3)`
Trusted authors (from trusted-authors.json): 5× boost to score.
Bubble radius: `sqrt(score) × scaleFactor` (capped min/max for visual balance).

## Out of Scope (v1)
- Real-time streaming (we batch-collect via cron)
- NLP-based topic clustering (v1 uses keyword/hashtag extraction)
- Author network graph view (cool but separate feature)
- Sentiment ML model (v1 uses simple keyword heuristics)
