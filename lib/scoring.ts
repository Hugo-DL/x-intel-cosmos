import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { TweetMetrics } from "./types";

const TRUSTED_AUTHORS_PATH = path.resolve(process.cwd(), "trusted-authors.json");

let trustedHandleSet: Set<string> | null = null;

function getTrustedHandleSet(): Set<string> {
  if (trustedHandleSet) return trustedHandleSet;

  try {
    const raw = fs.readFileSync(TRUSTED_AUTHORS_PATH, "utf8");
    const parsed = JSON.parse(raw) as { authors?: Array<{ handle?: string }> };
    const handles = (parsed.authors ?? [])
      .map((a) => (a.handle ?? "").trim().toLowerCase())
      .filter(Boolean);
    trustedHandleSet = new Set(handles);
    return trustedHandleSet;
  } catch {
    // It's acceptable for dev to run without this file, but the repo includes it.
    trustedHandleSet = new Set();
    return trustedHandleSet;
  }
}

export function engagementScore(metrics: TweetMetrics): number {
  return (
    (metrics.likes ?? 0) +
    (metrics.retweets ?? 0) * 2 +
    (metrics.quotes ?? 0) * 3
  );
}

export function boostScoreForTrustedAuthor(opts: {
  score: number;
  authorHandle: string | null;
}): number {
  const handle = (opts.authorHandle ?? "").trim().toLowerCase();
  if (!handle) return opts.score;
  return getTrustedHandleSet().has(handle) ? opts.score * 5 : opts.score;
}

export function bubbleRadiusFromScore(score: number): number {
  // A gentle curve; clamped for visual balance.
  const scaleFactor = 1.25;
  const radius = Math.sqrt(Math.max(0, score)) * scaleFactor;
  return Math.max(8, Math.min(80, radius));
}

