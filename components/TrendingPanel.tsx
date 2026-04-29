"use client";

import { useEffect, useMemo, useState } from "react";

import type { TweetCategory } from "@/lib/types";

export default function TrendingPanel(props: {
  from: string;
  to: string;
  categories: TweetCategory[];
  highlightKeyword: string | null;
  onHighlightKeyword: (keyword: string | null) => void;
}) {
  const [keywords, setKeywords] = useState<Array<{ keyword: string; count: number }>>([]);

  const categoriesKey = useMemo(() => props.categories.slice().sort().join(","), [props.categories]);

  useEffect(() => {
    let cancelled = false;
    const url = new URL("/api/tweets", window.location.origin);
    url.searchParams.set("from", props.from);
    url.searchParams.set("to", props.to);
    if (props.categories.length > 0) url.searchParams.set("categories", props.categories.join(","));
    url.searchParams.set("limit", "1");

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setKeywords(Array.isArray(data?.trending) ? data.trending : []);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [props.from, props.to, categoriesKey, props.categories]);

  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Trending</h2>
        {props.highlightKeyword ? (
          <button
            type="button"
            onClick={() => props.onHighlightKeyword(null)}
            className="text-xs text-white/60 hover:text-white"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {keywords.length === 0 ? (
          <div className="text-xs text-white/50">No trending keywords yet.</div>
        ) : (
          keywords.map(({ keyword, count }) => {
            const active = props.highlightKeyword === keyword;
            const size = Math.min(18, 12 + Math.log2(Math.max(1, count)) * 2);
            return (
              <button
                key={keyword}
                type="button"
                onClick={() => props.onHighlightKeyword(active ? null : keyword)}
                className={[
                  "rounded-full border px-3 py-1 transition",
                  active
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-white/10 bg-transparent text-white/70 hover:bg-white/5 hover:text-white",
                ].join(" ")}
                style={{ fontSize: `${size}px`, lineHeight: "1.1" }}
                title={`${count} mentions`}
              >
                {keyword}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

