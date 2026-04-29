import "server-only";

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import Database from "better-sqlite3";

import type { DateRange, TweetCategory, TweetWithScore } from "./types";

function expandHome(filePath: string) {
  if (!filePath.startsWith("~")) return filePath;
  return path.join(os.homedir(), filePath.slice(1));
}

export function getDbPath() {
  const envPath = process.env.X_INTEL_DB_PATH?.trim();
  if (envPath) return expandHome(envPath);

  // Dev default: local sqlite in repo root if present.
  const localPath = path.join(process.cwd(), "x-intel.sqlite");
  if (fs.existsSync(localPath)) return localPath;

  return path.join(os.homedir(), ".openclaw/data/x-intel/x-intel.sqlite");
}

let dbSingleton: Database.Database | null = null;

function getDb() {
  if (dbSingleton) return dbSingleton;
  const dbPath = getDbPath();
  dbSingleton = new Database(dbPath, { readonly: true, fileMustExist: true });
  return dbSingleton;
}

export function getDateRange(): DateRange {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT
        MIN(date(created_at)) as min_date,
        MAX(date(created_at)) as max_date
      FROM tweets
    `.trim(),
    )
    .get() as { min_date: string | null; max_date: string | null };

  return {
    minDate: row?.min_date ?? "1970-01-01",
    maxDate: row?.max_date ?? "1970-01-01",
  };
}

export function getTweets(params: {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  categories?: string[];
  limit?: number;
}): Array<Omit<TweetWithScore, "engagement_score" | "bubble_radius">> {
  const db = getDb();
  const limit = Math.max(1, Math.min(5000, params.limit ?? 500));
  const categories = params.categories?.filter(Boolean) ?? [];

  const whereParts: string[] = ["date(t.created_at) BETWEEN @from AND @to"];
  if (categories.length > 0) {
    whereParts.push(
      `(COALESCE(a.category, t.list_name) IN (${categories.map((_, idx) => `@cat_${idx}`).join(", ")}))`,
    );
  }

  const statement = db.prepare(
    `
      SELECT
        t.id,
        t.tweet_id,
        t.author_handle,
        t.author_name,
        t.text,
        t.created_at,
        t.likes,
        t.retweets,
        t.replies,
        t.quotes,
        t.url,
        t.list_name,
        t.is_retweet,
        COALESCE(a.followers_count, 0) AS author_followers_count,
        COALESCE(a.category, t.list_name) AS author_category
      FROM tweets t
      LEFT JOIN authors a
        ON a.handle = t.author_handle
      WHERE ${whereParts.join(" AND ")}
      ORDER BY t.created_at DESC
      LIMIT @limit
    `.trim(),
  );

  const namedParams: Record<string, string | number> = {
    from: params.from,
    to: params.to,
    limit,
  };
  for (const [idx, category] of categories.entries()) {
    namedParams[`cat_${idx}`] = category;
  }

  return statement.all(namedParams) as Array<Omit<TweetWithScore, "engagement_score" | "bubble_radius">>;
}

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

export function getTrendingKeywords(params: {
  from: string;
  to: string;
  categories?: string[];
  limit?: number;
}): Array<{ keyword: string; count: number }> {
  const db = getDb();
  const categories = params.categories?.filter(Boolean) ?? [];
  const limit = Math.max(1, Math.min(50, params.limit ?? 10));

  const whereParts: string[] = ["date(t.created_at) BETWEEN @from AND @to"];
  if (categories.length > 0) {
    whereParts.push(
      `(COALESCE(a.category, t.list_name) IN (${categories.map((_, idx) => `@cat_${idx}`).join(", ")}))`,
    );
  }

  const statement = db.prepare(
    `
      SELECT t.text
      FROM tweets t
      LEFT JOIN authors a
        ON a.handle = t.author_handle
      WHERE ${whereParts.join(" AND ")}
      LIMIT 2000
    `.trim(),
  );

  const namedParams: Record<string, string> = { from: params.from, to: params.to };
  for (const [idx, category] of categories.entries()) {
    namedParams[`cat_${idx}`] = category;
  }

  const rows = statement.all(namedParams) as Array<{ text: string }>;
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const token of tokenize(row.text ?? "")) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([keyword, count]) => ({ keyword, count }));
}

export const CATEGORIES: TweetCategory[] = [
  "DeFi",
  "AI",
  "Crypto",
  "Prediction Markets",
  "Macro",
];
