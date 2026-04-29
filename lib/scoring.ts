import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { Tweet, TweetWithScore } from "./types";

export function computeEngagementScore(tweet: Pick<Tweet, "likes" | "retweets" | "quotes">) {
  const likes = Number(tweet.likes) || 0;
  const retweets = Number(tweet.retweets) || 0;
  const quotes = Number(tweet.quotes) || 0;
  return likes + retweets * 2 + quotes * 3;
}

type TrustedAuthorsFile = Record<string, { boost?: number }>;

function tryLoadTrustedAuthorsBoostMap(): Map<string, number> {
  // Optional file: if present, boosts certain authors (handle => multiplier)
  const filePath = path.join(process.cwd(), "trusted-authors.json");
  if (!fs.existsSync(filePath)) return new Map();

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as TrustedAuthorsFile;
    const map = new Map<string, number>();
    for (const [handle, value] of Object.entries(parsed)) {
      const boost = typeof value?.boost === "number" ? value.boost : 1;
      if (boost > 0) map.set(handle.toLowerCase(), boost);
    }
    return map;
  } catch {
    return new Map();
  }
}

const trustedBoostMap = tryLoadTrustedAuthorsBoostMap();

export function applyTrustedAuthorBoost(handle: string, score: number) {
  const boost = trustedBoostMap.get(handle.toLowerCase());
  if (!boost) return score;
  return score * boost;
}

export function scoreTweet(tweet: Tweet, authorHandle: string): number {
  const base = computeEngagementScore(tweet);
  return applyTrustedAuthorBoost(authorHandle, base);
}

export function scoreToBubbleRadius(score: number) {
  // Map to [8, 80] using sqrt to compress tail.
  const scaled = Math.sqrt(Math.max(0, score)) * 1.8;
  return Math.max(8, Math.min(80, scaled));
}

export function attachScores<T extends TweetWithScore>(tweets: Array<Omit<T, "engagement_score" | "bubble_radius"> & Partial<TweetWithScore>>) {
  return tweets.map((tweet) => {
    const engagementScore = scoreTweet(tweet as Tweet, tweet.author_handle);
    return {
      ...tweet,
      engagement_score: engagementScore,
      bubble_radius: scoreToBubbleRadius(engagementScore),
    } as T;
  });
}
