"use client";

import { useMemo } from "react";

import type { TweetCategory } from "@/lib/types";

const CATEGORY_COLORS: Record<TweetCategory, string> = {
  DeFi: "#3b82f6",
  AI: "#a855f7",
  Crypto: "#eab308",
  "Prediction Markets": "#22c55e",
  Macro: "#ef4444",
};

export default function CategoryFilters(props: {
  activeCategories: TweetCategory[];
  onChange: (next: TweetCategory[]) => void;
  from: string;
  to: string;
}) {
  const categories = useMemo(() => Object.keys(CATEGORY_COLORS) as TweetCategory[], []);

  const toggle = (category: TweetCategory) => {
    const isActive = props.activeCategories.includes(category);
    if (isActive) {
      props.onChange(props.activeCategories.filter((c) => c !== category));
    } else {
      props.onChange([...props.activeCategories, category]);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {categories.map((category) => {
        const active = props.activeCategories.includes(category);
        return (
          <button
            key={category}
            type="button"
            onClick={() => toggle(category)}
            className={[
              "group inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition",
              active
                ? "border border-white/10 bg-white/10 text-white shadow-[0_0_20px_rgba(255,255,255,0.08)]"
                : "border border-white/15 bg-transparent text-white/70 hover:bg-white/5 hover:text-white",
            ].join(" ")}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                background: CATEGORY_COLORS[category],
                boxShadow: active ? `0 0 12px ${CATEGORY_COLORS[category]}` : "none",
              }}
            />
            <span className="whitespace-nowrap">{category}</span>
          </button>
        );
      })}
    </div>
  );
}
