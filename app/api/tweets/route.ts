import { NextRequest, NextResponse } from "next/server";

import { getTweetsInRange } from "@/lib/db";
import { CATEGORY_COLORS, CATEGORY_LABELS, toDisplayCategorySlug } from "@/lib/categories";
import { bubbleRadiusFromScore, boostScoreForTrustedAuthor, engagementScore } from "@/lib/scoring";
import { topKeywordsFromTexts } from "@/lib/text";
import type { CategorySlug, TweetsApiResponse, TweetWithViz } from "@/lib/types";

export const runtime = "nodejs";

function parseLimit(raw: string | null): number {
  if (!raw) return 500;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 500;
  return Math.max(50, Math.min(1500, parsed));
}

function parseCategorySlugs(raw: string | null): CategorySlug[] {
  if (!raw) return ["defi", "ai", "crypto", "prediction-markets", "macro"];
  const parts = raw
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  const allowed = new Set<CategorySlug>(["defi", "ai", "crypto", "prediction-markets", "macro"]);
  const slugs = parts.filter((p): p is CategorySlug => allowed.has(p as CategorySlug));
  return slugs.length > 0 ? slugs : ["defi", "ai", "crypto", "prediction-markets", "macro"];
}

function parseFromToIso(params: URLSearchParams): { fromIso: string; toIso: string } {
  const from = params.get("from");
  const to = params.get("to");
  if (!from || !to) {
    throw new Error("Missing required query params: from, to");
  }

  const fromIso = toIsoStart(from);
  const toIso = toIsoEnd(to);
  return { fromIso, toIso };
}

function toIsoStart(value: string): string {
  // YYYY-MM-DD -> start of day UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T00:00:00.000Z`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid from: ${value}`);
  return date.toISOString();
}

function toIsoEnd(value: string): string {
  // YYYY-MM-DD -> end of day UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T23:59:59.999Z`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid to: ${value}`);
  return date.toISOString();
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const { fromIso, toIso } = parseFromToIso(url.searchParams);
    const limit = parseLimit(url.searchParams.get("limit"));
    const requestedCategories = parseCategorySlugs(url.searchParams.get("categories"));

    const rows = getTweetsInRange({ fromIso, toIso, limit: Math.max(limit * 2, 500) });

    const tweets: TweetWithViz[] = [];
    for (const row of rows) {
      const displayCategorySlug = toDisplayCategorySlug(row.author_category);
      if (!requestedCategories.includes(displayCategorySlug)) continue;

      const metrics = {
        likes: row.likes ?? 0,
        retweets: row.retweets ?? 0,
        replies: row.replies ?? 0,
        quotes: row.quotes ?? 0,
      };

      let score = engagementScore(metrics);
      score = boostScoreForTrustedAuthor({ score, authorHandle: row.author_handle });

      const displayCategory = CATEGORY_LABELS[displayCategorySlug];
      const color = CATEGORY_COLORS[displayCategory];

      tweets.push({
        id: row.id,
        tweetId: row.tweet_id,
        authorId: row.author_id,
        author: {
          handle: row.author_handle,
          name: row.author_name,
          followersCount: row.followers_count ?? null,
          rawCategory: row.author_category,
        },
        text: row.text,
        createdAt: row.created_at,
        metrics,
        url: row.url,
        listName: row.list_name,
        isRetweet: Boolean(row.is_retweet),
        isQuote: Boolean(row.is_quote),
        displayCategory,
        displayCategorySlug,
        color,
        score,
        radius: bubbleRadiusFromScore(score),
      });

      if (tweets.length >= limit) break;
    }

    tweets.sort((a, b) => b.score - a.score);

    const trending = topKeywordsFromTexts({
      texts: tweets.map((t) => t.text),
      limit: 10,
    });

    const payload: TweetsApiResponse = {
      tweets,
      trending,
      meta: {
        total: tweets.length,
        dateRange: { from: fromIso, to: toIso },
        appliedCategories: requestedCategories,
        limit,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const status = message.startsWith("Missing required query params") || message.startsWith("Invalid ")
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

