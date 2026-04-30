"use client";

import { useMemo } from "react";

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number,
) {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

export function SentimentGlow({ sentiment }: { sentiment: number }) {
  const style = useMemo(() => {
    const t = clamp01((sentiment + 1) / 2); // -1..1 -> 0..1
    const bearish = { r: 44, g: 86, b: 130 }; // blue-gray
    const neutral = { r: 20, g: 20, b: 40 }; // deep space
    const bullish = { r: 175, g: 80, b: 255 }; // purple-pink

    const left = mixRgb(bearish, neutral, Math.min(1, t * 2));
    const right = mixRgb(neutral, bullish, Math.max(0, (t - 0.5) * 2));

    const center = mixRgb(left, right, 0.5);

    return {
      background: `radial-gradient(60% 60% at 50% 45%, rgba(${center.r},${center.g},${center.b},0.32) 0%, rgba(${right.r},${right.g},${right.b},0.18) 35%, rgba(10,10,15,0) 70%)`,
    } as const;
  }, [sentiment]);

  return (
    <div
      className="fixed inset-0 -z-20 pointer-events-none transition-[background] duration-700 ease-out"
      style={style}
      aria-hidden="true"
    />
  );
}

