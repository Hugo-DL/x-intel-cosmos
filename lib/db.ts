import "server-only";

import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";

export interface DbTweetRow {
  id: number;
  tweet_id: string;
  author_id: string;
  author_handle: string | null;
  author_name: string | null;
  text: string;
  created_at: string;
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
  url: string | null;
  list_name: string | null;
  is_retweet: number;
  is_quote: number;
  followers_count: number | null;
  author_category: string | null;
}

let dbSingleton: Database.Database | null = null;

function resolveDbPath(): string {
  const raw = process.env.X_INTEL_DB_PATH || "./x-intel.sqlite";
  if (raw.startsWith("~")) {
    // next server runs in node; normalize ~ to home for local dev convenience
    const home = process.env.HOME ?? "";
    return path.join(home, raw.slice(1));
  }
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

function getDb(): Database.Database {
  if (dbSingleton) return dbSingleton;

  const dbPath = resolveDbPath();
  if (!fs.existsSync(dbPath)) {
    throw new Error(
      `SQLite DB not found at ${dbPath}. Set X_INTEL_DB_PATH or place x-intel.sqlite in the project root.`,
    );
  }

  dbSingleton = new Database(dbPath, { readonly: true, fileMustExist: true });
  dbSingleton.pragma("journal_mode = WAL");
  return dbSingleton;
}

export function getDateRange(): { min: string; max: string } {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
        MIN(date(created_at)) AS min_date,
        MAX(date(created_at)) AS max_date
       FROM tweets`,
    )
    .get() as { min_date: string | null; max_date: string | null };

  if (!row?.min_date || !row?.max_date) {
    throw new Error("Could not read date range from tweets table.");
  }

  return { min: row.min_date, max: row.max_date };
}

export function getTweetsInRange(opts: {
  fromIso: string;
  toIso: string;
  limit: number;
}): DbTweetRow[] {
  const db = getDb();
  const statement = db.prepare(
    `SELECT
      t.id,
      t.tweet_id,
      t.author_id,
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
      t.is_quote,
      a.followers_count AS followers_count,
      a.category AS author_category
    FROM tweets t
    LEFT JOIN authors a
      ON a.user_id = t.author_id
    WHERE t.created_at >= @fromIso
      AND t.created_at <= @toIso
    ORDER BY t.created_at DESC
    LIMIT @limit`,
  );

  return statement.all({
    fromIso: opts.fromIso,
    toIso: opts.toIso,
    limit: opts.limit,
  }) as DbTweetRow[];
}

export function getTweetTextsInRange(opts: {
  fromIso: string;
  toIso: string;
  limit: number;
}): { text: string }[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT text
       FROM tweets
       WHERE created_at >= @fromIso
         AND created_at <= @toIso
       ORDER BY created_at DESC
       LIMIT @limit`,
    )
    .all({
      fromIso: opts.fromIso,
      toIso: opts.toIso,
      limit: opts.limit,
    }) as { text: string }[];
}

