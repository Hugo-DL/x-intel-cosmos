const BULLISH_TOKENS = [
  "moon",
  "bullish",
  "surge",
  "ath",
  "pump",
  "launch",
  "breakout",
];

const BEARISH_TOKENS = [
  "crash",
  "dump",
  "bearish",
  "fear",
  "rug",
  "scam",
  "liquidat", // matches liquidation / liquidated
];

export function tweetSentiment(text: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const token of BULLISH_TOKENS) {
    if (lower.includes(token)) score += 1;
  }
  for (const token of BEARISH_TOKENS) {
    if (lower.includes(token)) score -= 1;
  }
  return score;
}

export function aggregateSentiment(opts: { tweets: Array<{ text: string; score: number }> }): number {
  let weighted = 0;
  let weightTotal = 0;

  for (const tweet of opts.tweets) {
    const sentiment = tweetSentiment(tweet.text);
    const weight = Math.max(1, tweet.score);
    weighted += sentiment * weight;
    weightTotal += weight;
  }

  if (weightTotal === 0) return 0;
  // Normalize to roughly [-1, 1] for UI mapping.
  const normalized = weighted / weightTotal;
  return Math.max(-1, Math.min(1, normalized));
}

