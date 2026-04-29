const bullishWords = [
  "moon",
  "bullish",
  "surge",
  "ath",
  "pump",
  "launch",
  "breakout",
  "rally",
  "uptrend",
];

const bearishWords = [
  "crash",
  "dump",
  "bearish",
  "fear",
  "rug",
  "scam",
  "liquidat",
  "downtrend",
];

export function scoreTweetSentiment(text: string) {
  const lower = (text ?? "").toLowerCase();
  let score = 0;
  for (const word of bullishWords) {
    if (lower.includes(word)) score += 1;
  }
  for (const word of bearishWords) {
    if (lower.includes(word)) score -= 1;
  }
  return score;
}

export function aggregateSentiment(items: Array<{ text: string; engagement_score: number }>) {
  let weightedSum = 0;
  let weightTotal = 0;
  for (const item of items) {
    const s = scoreTweetSentiment(item.text);
    const w = Math.max(1, Math.sqrt(Math.max(0, item.engagement_score ?? 0)));
    weightedSum += s * w;
    weightTotal += w;
  }
  if (weightTotal === 0) return 0;
  // Normalize roughly into [-1, 1] by squashing.
  const raw = weightedSum / weightTotal;
  return Math.max(-1, Math.min(1, raw / 3));
}

