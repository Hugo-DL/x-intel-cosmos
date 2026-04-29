import type { TweetWithScore } from "./types";

const stopWords = new Set(
  [
    "the",
    "a",
    "an",
    "and",
    "or",
    "to",
    "of",
    "in",
    "for",
    "on",
    "with",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "it",
    "this",
    "that",
    "as",
    "at",
    "by",
    "from",
    "we",
    "you",
    "i",
    "they",
    "them",
    "our",
    "your",
    "their",
    "rt",
    "https",
    "http",
    "amp",
  ].map((w) => w.toLowerCase()),
);

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}#@_]+/gu, " ")
    .split(/\s+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .filter((t) => !stopWords.has(t));
}

export function extractTopKeyword(tweetText: string) {
  const tokens = tokenize(tweetText);
  if (tokens.length === 0) return "misc";

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  let top = "misc";
  let topCount = 0;
  for (const [token, count] of counts.entries()) {
    if (count > topCount) {
      top = token;
      topCount = count;
    }
  }

  return top;
}

export type ClusterAssignment = {
  clusterKey: string;
  clusterIndex: number;
};

export function assignClusters(tweets: TweetWithScore[]) {
  const frequency = new Map<string, number>();
  const tweetToKey = new Map<number, string>();

  for (const tweet of tweets) {
    const key = extractTopKeyword(tweet.text);
    tweetToKey.set(tweet.id, key);
    frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }

  const topKeys = [...frequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([key]) => key);

  const keyToIndex = new Map<string, number>();
  for (const [idx, key] of topKeys.entries()) keyToIndex.set(key, idx);

  const assignments = new Map<number, ClusterAssignment>();
  for (const tweet of tweets) {
    const key = tweetToKey.get(tweet.id) ?? "misc";
    const clusterKey = keyToIndex.has(key) ? key : "misc";
    const clusterIndex = keyToIndex.get(key) ?? topKeys.length; // misc cluster last
    assignments.set(tweet.id, { clusterKey, clusterIndex });
  }

  return {
    assignments,
    clusterKeys: [...topKeys, "misc"],
  };
}

