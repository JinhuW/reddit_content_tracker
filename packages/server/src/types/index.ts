// Alert Rule Types
export interface AlertRule {
  id: string;
  name: string;
  enabled: boolean;
  subreddits: string[];
  trackingPeriodMinutes: number;
  keywordsInclude: string[];
  keywordsExclude: string[];
  aiEnabled: boolean;
  aiProvider?: string;
  aiModel?: string;
  aiPrompt?: string;
  notifications: NotificationConfig;
  autoReplyEnabled: boolean;
  autoReplyPrompt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationConfig {
  email?: { to: string[] };
  sms?: { to: string[] };
}

// Matched Post Types
export interface MatchedPost {
  id: string;
  ruleId: string;
  ruleName?: string;
  redditPostId: string;
  subreddit: string;
  title: string;
  body: string;
  author: string;
  postUrl: string;
  redditCreatedAt: string;
  matchedKeywords: string[];
  aiAnalysis?: AIAnalysisResult;
  status: 'new' | 'viewed' | 'resolved';
  rating?: number;
  resolvedAt?: string;
  matchedAt: string;
  updatedAt: string;
  notes?: PostNote[];
}

export interface AIAnalysisResult {
  provider: string;
  model: string;
  match: boolean;
  reason: string;
  confidence?: number;
  rawResponse?: string;
}

// Post Note Types
export interface PostNote {
  id: string;
  matchedPostId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// Grouped Matches Response
export interface GroupedMatches {
  ruleId: string;
  ruleName: string;
  subreddits: string[];
  matchCount: number;
  lastMatchAt: string | null;
}

// Reddit Post (from API)
export interface RedditPost {
  id: string;
  subreddit: string;
  title: string;
  selftext: string;
  author: string;
  permalink: string;
  created_utc: number;
  url: string;
}

// API Request/Response Types
export interface CreateRuleRequest {
  name: string;
  subreddits: string[];
  trackingPeriodMinutes?: number;
  keywordsInclude?: string[];
  keywordsExclude?: string[];
  aiEnabled?: boolean;
  aiProvider?: string;
  aiModel?: string;
  aiPrompt?: string;
  notifications?: NotificationConfig;
  autoReplyEnabled?: boolean;
  autoReplyPrompt?: string;
}

export interface UpdateRuleRequest extends Partial<CreateRuleRequest> {
  enabled?: boolean;
}

export interface TestPromptRequest {
  prompt: string;
  model: string;
  title: string;
  body: string;
}

export interface TestPromptResponse {
  match: boolean;
  reason: string;
  rawResponse: string;
}

export interface MatchFilters {
  ruleId?: string;
  status?: 'new' | 'viewed' | 'resolved';
  timeRange?: '5m' | '15m' | '30m' | '60m' | '24h' | '7d' | 'all';
  hideResolved?: boolean;
}

export interface StatsResponse {
  totalMatches: number;
  newMatches: number;
  resolvedMatches: number;
  matchesByRule: { ruleId: string; ruleName: string; count: number }[];
  matchesBySubreddit: { subreddit: string; count: number }[];
}

// Time range helper
export function getTimeRangeMinutes(range: string): number | null {
  const ranges: Record<string, number> = {
    '5m': 5,
    '15m': 15,
    '30m': 30,
    '60m': 60,
    '24h': 1440,
    '7d': 10080,
  };
  return ranges[range] ?? null;
}
