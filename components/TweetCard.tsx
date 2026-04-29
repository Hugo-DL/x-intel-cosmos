"use client";

import type { TweetWithScore } from "@/lib/types";

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

export default function TweetCard(props: {
  tweet: TweetWithScore;
  expanded: boolean;
  position: { x: number; y: number };
  onClose?: () => void;
}) {
  const borderColor =
    props.tweet.author_category === "DeFi"
      ? "#3b82f6"
      : props.tweet.author_category === "AI"
        ? "#a855f7"
        : props.tweet.author_category === "Crypto"
          ? "#eab308"
          : props.tweet.author_category === "Prediction Markets"
            ? "#22c55e"
            : props.tweet.author_category === "Macro"
              ? "#ef4444"
              : "rgba(255,255,255,0.25)";

  const text = props.expanded ? props.tweet.text : props.tweet.text.slice(0, 200);
  const showEllipsis = !props.expanded && props.tweet.text.length > 200;

  return (
    <div
      className="absolute z-30 w-[360px] max-w-[calc(100vw-24px)] rounded-xl border bg-black/50 p-4 text-sm shadow-2xl backdrop-blur"
      style={{
        left: props.position.x,
        top: props.position.y,
        borderColor,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-semibold">{props.tweet.author_name}</div>
          <div className="truncate text-xs text-white/60">
            @{props.tweet.author_handle} • {formatNumber(props.tweet.author_followers_count)} followers
          </div>
        </div>
        {props.expanded && props.onClose ? (
          <button
            type="button"
            onClick={props.onClose}
            className="rounded-md px-2 py-1 text-xs text-white/70 hover:bg-white/5 hover:text-white"
          >
            Close
          </button>
        ) : null}
      </div>

      <div className="mt-3 whitespace-pre-wrap text-white/90">
        {text}
        {showEllipsis ? <span className="text-white/60">…</span> : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/70">
        <span title="Likes">❤️ {formatNumber(props.tweet.likes)}</span>
        <span title="Replies">💬 {formatNumber(props.tweet.replies)}</span>
        <span title="Retweets">🔁 {formatNumber(props.tweet.retweets)}</span>
        <span title="Quotes">💭 {formatNumber(props.tweet.quotes)}</span>
        <span className="ml-auto rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
          {props.tweet.author_category}
        </span>
      </div>

      {props.expanded ? (
        <div className="mt-3">
          <a
            href={props.tweet.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs font-medium text-white/80 hover:text-white"
          >
            Open on X <span aria-hidden>→</span>
          </a>
        </div>
      ) : null}
    </div>
  );
}

