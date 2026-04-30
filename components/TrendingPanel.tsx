"use client";

import type { TrendingKeyword } from "@/lib/types";

function fontSizeForCount(count: number, maxCount: number): string {
  if (maxCount <= 0) return "text-sm";
  const t = count / maxCount;
  if (t > 0.85) return "text-2xl";
  if (t > 0.65) return "text-xl";
  if (t > 0.45) return "text-lg";
  return "text-sm";
}

export function TrendingPanel({
  trending,
  highlightedKeyword,
  onSelect,
}: {
  trending: TrendingKeyword[];
  highlightedKeyword: string | null;
  onSelect: (keyword: string | null) => void;
}) {
  const maxCount = trending.reduce((max, k) => Math.max(max, k.count), 0);

  return (
    <div className="h-full rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-white/90">Trending</h2>
        {highlightedKeyword ? (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-xs text-white/60 hover:text-white hover:underline"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="mt-4 space-y-2">
        {trending.length === 0 ? (
          <div className="text-sm text-white/50">No keywords for this window.</div>
        ) : null}

        {trending.map((item) => {
          const active = highlightedKeyword === item.keyword;
          return (
            <button
              key={item.keyword}
              type="button"
              onClick={() => onSelect(active ? null : item.keyword)}
              className={[
                "w-full rounded-lg px-3 py-2 text-left transition-colors",
                active ? "bg-white/10 text-white" : "hover:bg-white/5 text-white/80",
              ].join(" ")}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className={["font-semibold tracking-tight", fontSizeForCount(item.count, maxCount)].join(" ")}>
                  #{item.keyword}
                </span>
                <span className="text-xs text-white/50">{item.count}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

