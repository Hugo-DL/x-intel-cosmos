export type TweetCategory =
  | "DeFi"
  | "AI"
  | "Crypto"
  | "Prediction Markets"
  | "Macro";

export type IsoDateTimeString = string;

export interface Tweet {
  id: number;
  tweet_id: string;
  author_handle: string;
  author_name: string;
  text: string;
  created_at: IsoDateTimeString;
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
  url: string;
  list_name: TweetCategory | string;
  is_retweet: 0 | 1;
}

export interface Author {
  handle: string;
  name: string;
  category: TweetCategory | string;
  followers_count: number;
}

export interface TweetWithScore extends Tweet {
  author_followers_count: number;
  author_category: TweetCategory | string;
  engagement_score: number;
  bubble_radius: number;
}

export interface DateRange {
  minDate: string; // YYYY-MM-DD
  maxDate: string; // YYYY-MM-DD
}

export interface ApiResponse {
  tweets: TweetWithScore[];
  trending: Array<{ keyword: string; count: number }>;
  meta: {
    total: number;
    dateRange: DateRange;
  };
}

