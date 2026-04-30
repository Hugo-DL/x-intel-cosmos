const STOPWORDS = new Set(
  [
    "the",
    "and",
    "for",
    "that",
    "with",
    "this",
    "from",
    "you",
    "your",
    "are",
    "was",
    "were",
    "have",
    "has",
    "had",
    "not",
    "but",
    "they",
    "their",
    "its",
    "it's",
    "out",
    "about",
    "into",
    "over",
    "under",
    "after",
    "before",
    "will",
    "just",
    "what",
    "when",
    "where",
    "why",
    "who",
    "how",
    "can",
    "could",
    "should",
    "would",
    "https",
    "http",
    "www",
    "com",
    "amp",
    "rt",
  ].map((w) => w.toLowerCase()),
);

export function extractKeywords(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[@#]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ");

  const tokens = cleaned
    .split(/\s+/g)
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => t.length >= 3)
    .filter((t) => !STOPWORDS.has(t));

  return tokens;
}

export function topKeywordsFromTexts(opts: { texts: string[]; limit: number }): Array<{ keyword: string; count: number }> {
  const counts = new Map<string, number>();
  for (const text of opts.texts) {
    for (const token of extractKeywords(text)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, opts.limit)
    .map(([keyword, count]) => ({ keyword, count }));
}

