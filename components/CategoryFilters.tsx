"use client";

import { CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_COLORS } from "@/lib/categories";
import type { CategorySlug } from "@/lib/types";

export function CategoryFilters({
  selected,
  counts,
  onToggle,
}: {
  selected: CategorySlug[];
  counts: Partial<Record<CategorySlug, number>>;
  onToggle: (slug: CategorySlug) => void;
}) {
  const selectedSet = new Set(selected);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {CATEGORY_ORDER.map((slug) => {
        const label = CATEGORY_LABELS[slug];
        const color = CATEGORY_COLORS[label];
        const active = selectedSet.has(slug);

        return (
          <button
            key={slug}
            type="button"
            onClick={() => onToggle(slug)}
            className={[
              "group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
              active
                ? "bg-white/10 text-white shadow-[0_0_24px_rgba(255,255,255,0.06)]"
                : "bg-transparent text-white/70 hover:text-white hover:bg-white/5",
            ].join(" ")}
            style={{
              borderColor: active ? `${color}aa` : "rgba(255,255,255,0.18)",
              boxShadow: active ? `0 0 24px ${color}22` : undefined,
            }}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="whitespace-nowrap">{label}</span>
            <span className="text-xs text-white/50 group-hover:text-white/70">
              {counts[slug] ?? 0}
            </span>
          </button>
        );
      })}
    </div>
  );
}

