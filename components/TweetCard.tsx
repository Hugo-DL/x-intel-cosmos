"use client";

import type { TweetWithViz } from "@/lib/types";

function formatNumber(value: number | null | undefined): string {
  if (value == null) return "—";
  return Intl.NumberFormat("en", { notation: "compact" }).format(value);
}

export function TweetCard({
  tweet,
  x,
  y,
  pinned,
  onClose,
}: {
  tweet: TweetWithViz;
  x: number;
  y: number;
  pinned: boolean;
  onClose?: () => void;
}) {
  const metrics = tweet.metrics;
  const safeText = pinned ? tweet.text : tweet.text.slice(0, 200);

  return (
    <div
      className="absolute z-30 w-[360px] max-w-[80vw] rounded-xl border bg-white/5 backdrop-blur-md shadow-[0_0_40px_rgba(0,0,0,0.55)]"
      style={{
        left: x,
        top: y,
        borderColor: `${tweet.color}66`,
      }}
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ backgroundColor: `${tweet.color}22`, color: "white" }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tweet.color }} />
              {tweet.displayCategory}
            </span>
            <span className="text-xs text-white/70">{new Date(tweet.createdAt).toLocaleString()}</span>
          </div>
          <div className="mt-2 truncate text-sm font-semibold">
            {tweet.author.name ?? tweet.author.handle ?? "Unknown"}{" "}
            {tweet.author.handle ? (
              <span className="font-normal text-white/70">@{tweet.author.handle}</span>
            ) : null}
          </div>
          <div className="mt-1 text-xs text-white/60">
            Followers: {formatNumber(tweet.author.followersCount)}
          </div>
        </div>

        {pinned ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-xs text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close tweet card"
          >
            Close
          </button>
        ) : null}
      </div>

      <div className="px-4 pb-3 text-sm leading-relaxed text-white/90 whitespace-pre-wrap break-words">
        {safeText}
        {!pinned && tweet.text.length > 200 ? <span className="text-white/50">…</span> : null}
      </div>

      <div className="flex items-center justify-between gap-3 px-4 pb-4 text-xs text-white/70">
        <div className="flex items-center gap-3">
          <span title="Likes">❤️ {formatNumber(metrics.likes)}</span>
          <span title="Replies">💬 {formatNumber(metrics.replies)}</span>
          <span title="Retweets">🔁 {formatNumber(metrics.retweets)}</span>
          <span title="Quotes">💭 {formatNumber(metrics.quotes)}</span>
        </div>
        {pinned && tweet.url ? (
          <a
            href={tweet.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white hover:underline"
          >
            Open on X →
          </a>
        ) : null}
      </div>
    </div>
  );
}

