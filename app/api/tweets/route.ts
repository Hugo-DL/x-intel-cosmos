import { NextResponse } from "next/server";

import { getDateRange, getTrendingKeywords, getTweets } from "@/lib/db";
import { attachScores } from "@/lib/scoring";
import type { ApiResponse } from "@/lib/types";

function parseCategories(raw: string | null) {
  if (!raw) return undefined;
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

function isYyyyMmDd(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const categories = parseCategories(url.searchParams.get("categories"));
    const limit = Number(url.searchParams.get("limit") ?? 500);

    if (!from || !to || !isYyyyMmDd(from) || !isYyyyMmDd(to)) {
      return NextResponse.json(
        { error: "Missing or invalid query params: from=YYYY-MM-DD&to=YYYY-MM-DD" },
        { status: 400 },
      );
    }

    const tweets = attachScores(
      getTweets({
        from,
        to,
        categories,
        limit: Number.isFinite(limit) ? limit : 500,
      }),
    ).sort((a, b) => b.engagement_score - a.engagement_score);

    const trending = getTrendingKeywords({ from, to, categories, limit: 10 });
    const dateRange = getDateRange();

    const response: ApiResponse = {
      tweets,
      trending,
      meta: {
        total: tweets.length,
        dateRange,
      },
    };

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        error: "Failed to query tweets",
        message,
      },
      { status: 500 },
    );
  }
}

