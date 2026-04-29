"use client";

import { useEffect, useMemo, useState } from "react";

import type { TweetCategory } from "@/lib/types";
import { aggregateSentiment } from "@/lib/sentiment";

export default function SentimentGlow(_props: {
  from: string;
  to: string;
  categories: TweetCategory[];
}) {
  const props = _props;
  const categoriesKey = useMemo(() => props.categories.slice().sort().join(","), [props.categories]);
  const [sentiment, setSentiment] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const url = new URL("/api/tweets", window.location.origin);
    url.searchParams.set("from", props.from);
    url.searchParams.set("to", props.to);
    url.searchParams.set("limit", "500");
    if (props.categories.length > 0) url.searchParams.set("categories", props.categories.join(","));

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const tweets = Array.isArray(data?.tweets) ? data.tweets : [];
        setSentiment(aggregateSentiment(tweets));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [props.from, props.to, categoriesKey, props.categories]);

  // -1 bearish -> cool, +1 bullish -> warm
  const warm = { r: 217, g: 70, b: 239 }; // purple-pink
  const cool = { r: 59, g: 130, b: 246 }; // blue
  const t = (sentiment + 1) / 2;
  const r = Math.round(cool.r + (warm.r - cool.r) * t);
  const g = Math.round(cool.g + (warm.g - cool.g) * t);
  const b = Math.round(cool.b + (warm.b - cool.b) * t);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[1] transition-[background] duration-700"
      style={{
        background: `radial-gradient(800px circle at 30% 30%, rgba(${r},${g},${b},0.18), rgba(10,10,15,0) 60%)`,
      }}
    />
  );
}
