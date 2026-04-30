import type { CategoryLabel, CategorySlug, RawAuthorCategory } from "./types";

export const CATEGORY_ORDER: CategorySlug[] = [
  "defi",
  "ai",
  "crypto",
  "prediction-markets",
  "macro",
];

export const CATEGORY_LABELS: Record<CategorySlug, CategoryLabel> = {
  defi: "DeFi",
  ai: "AI",
  crypto: "Crypto",
  "prediction-markets": "Prediction Markets",
  macro: "Macro",
};

export const CATEGORY_COLORS: Record<CategoryLabel, string> = {
  DeFi: "#3b82f6",
  AI: "#a855f7",
  Crypto: "#eab308",
  "Prediction Markets": "#22c55e",
  Macro: "#ef4444",
};

export function toDisplayCategorySlug(rawCategory: RawAuthorCategory): CategorySlug {
  const raw = (rawCategory ?? "").toString().toLowerCase();
  if (raw === "defi") return "defi";
  if (raw === "ai") return "ai";
  if (raw === "prediction-markets") return "prediction-markets";
  if (raw === "macro") return "macro";
  if (raw === "crypto") return "crypto";
  return "crypto";
}

export function toDisplayCategoryLabel(rawCategory: RawAuthorCategory): CategoryLabel {
  return CATEGORY_LABELS[toDisplayCategorySlug(rawCategory)];
}

