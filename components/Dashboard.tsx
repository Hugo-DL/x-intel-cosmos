"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/categories";
import { aggregateSentiment } from "@/lib/sentiment";
import type { CategorySlug, MetaApiResponse, TrendingKeyword, TweetWithViz, TweetsApiResponse } from "@/lib/types";
import { Starfield } from "./Starfield";
import { SentimentGlow } from "./SentimentGlow";
import { CategoryFilters } from "./CategoryFilters";
import { CosmosCanvas } from "./CosmosCanvas";
import { TimelineSlider } from "./TimelineSlider";
import { TrendingPanel } from "./TrendingPanel";

function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function Dashboard() {
  const [meta, setMeta] = useState<MetaApiResponse | null>(null);
  const [windowDays, setWindowDays] = useState<1 | 3 | 7>(3);
  const [hourIndex, setHourIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [selectedCategories, setSelectedCategories] = useState<CategorySlug[]>(CATEGORY_ORDER);
  const [highlightedKeyword, setHighlightedKeyword] = useState<string | null>(null);

  const [tweets, setTweets] = useState<TweetWithViz[]>([]);
  const [trending, setTrending] = useState<TrendingKeyword[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const response = await fetch("/api/meta", { cache: "no-store" });
        if (!response.ok) throw new Error(`Meta API error: ${response.status}`);
        const data = (await response.json()) as MetaApiResponse;
        setMeta(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load meta");
      }
    };
    void run();
  }, []);

  const timeline = useMemo(() => {
    if (!meta) return null;
    const minStart = new Date(`${meta.dateRange.min}T00:00:00.000Z`);
    const maxEnd = new Date(`${meta.dateRange.max}T23:59:59.999Z`);
    const windowHours = windowDays * 24;
    const totalHours = Math.max(1, Math.floor((maxEnd.getTime() - minStart.getTime()) / (60 * 60 * 1000)));
    const maxHourIndex = Math.max(0, totalHours - windowHours);
    return { minStart, maxEnd, windowHours, totalHours, maxHourIndex };
  }, [meta, windowDays]);

  // Initialize hourIndex once we know the timeline.
  useEffect(() => {
    if (!timeline) return;
    setHourIndex((prev) => clamp(prev || timeline.maxHourIndex, 0, timeline.maxHourIndex));
  }, [timeline]);

  const { fromIso, toIso } = useMemo(() => {
    if (!timeline) return { fromIso: "", toIso: "" };
    const start = addHours(timeline.minStart, hourIndex);
    const end = addHours(start, timeline.windowHours);
    return { fromIso: start.toISOString(), toIso: end.toISOString() };
  }, [timeline, hourIndex]);

  useEffect(() => {
    if (!timeline || !playing) return;
    const id = window.setInterval(() => {
      setHourIndex((i) => (i >= timeline.maxHourIndex ? 0 : i + 1));
    }, 500);
    return () => window.clearInterval(id);
  }, [timeline, playing]);

  useEffect(() => {
    if (!timeline) return;
    if (!fromIso || !toIso) return;

    setLoading(true);
    setError(null);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const timer = window.setTimeout(async () => {
      try {
        const categoriesParam = selectedCategories.join(",");
        const response = await fetch(
          `/api/tweets?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}&categories=${encodeURIComponent(
            categoriesParam,
          )}&limit=500`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) {
          const json = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(json?.error ?? `Tweets API error: ${response.status}`);
        }
        const data = (await response.json()) as TweetsApiResponse;
        setTweets(data.tweets);
        setTrending(data.trending);
      } catch (e) {
        if ((e as { name?: string }).name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Failed to load tweets");
      } finally {
        setLoading(false);
      }
    }, 75);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [timeline, fromIso, toIso, selectedCategories]);

  useEffect(() => {
    // If categories change, remove highlight to avoid confusing empty highlights.
    setHighlightedKeyword(null);
  }, [selectedCategories]);

  const sentiment = useMemo(() => aggregateSentiment({ tweets: tweets.map((t) => ({ text: t.text, score: t.score })) }), [tweets]);

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<CategorySlug, number>> = {};
    for (const tweet of tweets) {
      counts[tweet.displayCategorySlug] = (counts[tweet.displayCategorySlug] ?? 0) + 1;
    }
    return counts;
  }, [tweets]);

  const toggleCategory = (slug: CategorySlug) => {
    setSelectedCategories((prev) => {
      const set = new Set(prev);
      if (set.has(slug)) set.delete(slug);
      else set.add(slug);
      const next = CATEGORY_ORDER.filter((s) => set.has(s));
      return next.length > 0 ? next : prev; // never allow empty selection
    });
  };

  return (
    <div className="relative flex-1">
      <Starfield />
      <SentimentGlow sentiment={sentiment} />

      <div className="relative z-10 flex h-screen flex-col gap-4 p-4 md:p-6">
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">X-Intel Cosmos</h1>
              <div className="text-xs text-white/60">
                {meta ? (
                  <span>
                    Range: {meta.dateRange.min} → {meta.dateRange.max}
                  </span>
                ) : (
                  <span>Loading date range…</span>
                )}
              </div>
            </div>
            {loading ? <div className="text-xs text-white/60">Fetching…</div> : null}
          </div>

          <CategoryFilters selected={selectedCategories} counts={categoryCounts} onToggle={toggleCategory} />
        </header>

        {error ? (
          <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {error}
            <div className="mt-2 text-xs text-red-100/70">
              DB path: <code className="rounded bg-black/20 px-1.5 py-0.5">X_INTEL_DB_PATH</code> (or{" "}
              <code className="rounded bg-black/20 px-1.5 py-0.5">./x-intel.sqlite</code>)
            </div>
          </div>
        ) : null}

        <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
          <div className="min-h-0 overflow-hidden rounded-2xl border border-white/10 bg-black/15">
            <CosmosCanvas tweets={tweets} fromIso={fromIso} toIso={toIso} highlightedKeyword={highlightedKeyword} />
          </div>
          <aside className="min-h-0">
            <TrendingPanel
              trending={trending}
              highlightedKeyword={highlightedKeyword}
              onSelect={setHighlightedKeyword}
            />
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-white/70">
              <div className="font-semibold text-white/90">Legend</div>
              <div className="mt-2 space-y-1">
                {CATEGORY_ORDER.map((slug) => (
                  <div key={slug} className="flex items-center justify-between">
                    <span className="text-white/70">{CATEGORY_LABELS[slug]}</span>
                    <span className="tabular-nums text-white/50">{categoryCounts[slug] ?? 0}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </main>

        <footer className="shrink-0">
          {timeline ? (
            <TimelineSlider
              fromIso={fromIso}
              toIso={toIso}
              hourIndex={hourIndex}
              maxHourIndex={timeline.maxHourIndex}
              windowDays={windowDays}
              playing={playing}
              onChangeHourIndex={(next) => setHourIndex(clamp(next, 0, timeline.maxHourIndex))}
              onTogglePlay={() => setPlaying((p) => !p)}
              onChangeWindowDays={(next) => setWindowDays(next)}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
              Loading timeline…
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}

