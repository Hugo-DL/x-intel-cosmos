"use client";

import { useMemo, useState } from "react";

import CategoryFilters from "./CategoryFilters";
import CosmosCanvas from "./CosmosCanvas";
import SentimentGlow from "./SentimentGlow";
import Starfield from "./Starfield";
import TimelineSlider from "./TimelineSlider";
import TrendingPanel from "./TrendingPanel";

import type { DateRange, TweetCategory } from "@/lib/types";

const ALL_CATEGORIES: TweetCategory[] = ["DeFi", "AI", "Crypto", "Prediction Markets", "Macro"];

function clampDate(dateString: string, min: string, max: string) {
  if (dateString < min) return min;
  if (dateString > max) return max;
  return dateString;
}

function addDays(dateString: string, days: number) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export default function DashboardClient({ initialDateRange }: { initialDateRange: DateRange }) {
  const [activeCategories, setActiveCategories] = useState<TweetCategory[]>(ALL_CATEGORIES);
  const [windowDays, setWindowDays] = useState<1 | 3 | 7>(3);
  const [cursorDate, setCursorDate] = useState(() => initialDateRange.maxDate);
  const [highlightKeyword, setHighlightKeyword] = useState<string | null>(null);

  const clampedCursorDate = clampDate(cursorDate, initialDateRange.minDate, initialDateRange.maxDate);
  const from = useMemo(() => {
    const raw = addDays(clampedCursorDate, -(windowDays - 1));
    return clampDate(raw, initialDateRange.minDate, initialDateRange.maxDate);
  }, [clampedCursorDate, initialDateRange.maxDate, initialDateRange.minDate, windowDays]);

  const to = clampedCursorDate;

  return (
    <main className="relative min-h-screen overflow-hidden">
      <Starfield />
      <SentimentGlow from={from} to={to} categories={activeCategories} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 border-b border-white/10 bg-black/30 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight">X-Intel Cosmos</h1>
              <p className="truncate text-xs text-white/60">
                {from} → {to} • {windowDays}d window
              </p>
            </div>
            <CategoryFilters
              activeCategories={activeCategories}
              onChange={setActiveCategories}
              from={from}
              to={to}
            />
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[1fr_360px]">
          <section className="relative min-h-[520px] overflow-hidden rounded-xl border border-white/10 bg-black/20">
            <CosmosCanvas
              from={from}
              to={to}
              categories={activeCategories}
              highlightKeyword={highlightKeyword}
              onTrending={setHighlightKeyword}
            />
          </section>

          <aside className="hidden lg:block">
            <TrendingPanel
              from={from}
              to={to}
              categories={activeCategories}
              highlightKeyword={highlightKeyword}
              onHighlightKeyword={setHighlightKeyword}
            />
          </aside>
        </div>

        <footer className="sticky bottom-0 z-20 border-t border-white/10 bg-black/30 backdrop-blur">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-3">
            <TimelineSlider
              dateRange={initialDateRange}
              cursorDate={clampedCursorDate}
              onCursorDate={setCursorDate}
              windowDays={windowDays}
              onWindowDays={setWindowDays}
            />
          </div>
        </footer>
      </div>
    </main>
  );
}

