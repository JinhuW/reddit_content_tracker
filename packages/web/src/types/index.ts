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

export interface PostNote {
  id: string;
  matchedPostId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupedMatches {
  ruleId: string;
  ruleName: string;
  subreddits: string[];
  matchCount: number;
  lastMatchAt: string | null;
}

// API Types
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

export interface AIModel {
  id: string;
  name: string;
  provider: string;
}

export interface StatsResponse {
  totalMatches: number;
  newMatches: number;
  resolvedMatches: number;
}

export type TimeRange = '5m' | '15m' | '30m' | '60m' | '24h' | '7d' | 'all';
export type Status = 'new' | 'viewed' | 'resolved';
