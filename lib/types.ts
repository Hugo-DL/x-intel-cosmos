export type CategoryLabel =
  | "DeFi"
  | "AI"
  | "Crypto"
  | "Prediction Markets"
  | "Macro";

export type CategorySlug = "defi" | "ai" | "crypto" | "prediction-markets" | "macro";

export type RawAuthorCategory =
  | "defi"
  | "ai"
  | "prediction-markets"
  | "macro"
  | "crypto"
  | "l1-l2"
  | "news"
  | "data"
  | "research-thread"
  | "thought-leader"
  | string
  | null;

export interface TweetMetrics {
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
}

export interface TweetAuthor {
  handle: string | null;
  name: string | null;
  followersCount: number | null;
  rawCategory: RawAuthorCategory;
}

export interface Tweet {
  id: number;
  tweetId: string;
  authorId: string;
  author: TweetAuthor;
  text: string;
  createdAt: string; // ISO string
  metrics: TweetMetrics;
  url: string | null;
  listName: string | null;
  isRetweet: boolean;
  isQuote: boolean;
}

export interface TweetWithViz extends Tweet {
  displayCategory: CategoryLabel;
  displayCategorySlug: CategorySlug;
  color: string;
  score: number;
  radius: number;
}

export interface TrendingKeyword {
  keyword: string;
  count: number;
}

export interface TweetsApiResponse {
  tweets: TweetWithViz[];
  trending: TrendingKeyword[];
  meta: {
    total: number;
    dateRange: { from: string; to: string };
    appliedCategories: CategorySlug[];
    limit: number;
  };
}

export interface MetaApiResponse {
  dateRange: { min: string; max: string };
}

