import { NextResponse } from "next/server";

import { getDateRange } from "@/lib/db";
import type { MetaApiResponse } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const dateRange = getDateRange();
    const payload: MetaApiResponse = { dateRange };
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

