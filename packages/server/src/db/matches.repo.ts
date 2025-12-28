import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './index';
import type { MatchedPost, GroupedMatches, MatchFilters, AIAnalysisResult, RedditPost } from '../types';
import { getTimeRangeMinutes } from '../types';
import { getNotesByMatchId } from './notes.repo';

interface MatchRow {
  id: string;
  rule_id: string;
  rule_name?: string;
  reddit_post_id: string;
  subreddit: string;
  title: string;
  body: string | null;
  author: string;
  post_url: string;
  reddit_created_at: string | null;
  matched_keywords: string | null;
  ai_analysis: string | null;
  status: string;
  rating: number | null;
  resolved_at: string | null;
  matched_at: string;
  updated_at: string;
}

function rowToMatch(row: MatchRow, includeNotes = false): MatchedPost {
  const match: MatchedPost = {
    id: row.id,
    ruleId: row.rule_id,
    ruleName: row.rule_name,
    redditPostId: row.reddit_post_id,
    subreddit: row.subreddit,
    title: row.title,
    body: row.body ?? '',
    author: row.author,
    postUrl: row.post_url,
    redditCreatedAt: row.reddit_created_at ?? '',
    matchedKeywords: row.matched_keywords ? JSON.parse(row.matched_keywords) : [],
    aiAnalysis: row.ai_analysis ? JSON.parse(row.ai_analysis) : undefined,
    status: row.status as 'new' | 'viewed' | 'resolved',
    rating: row.rating ?? undefined,
    resolvedAt: row.resolved_at ?? undefined,
    matchedAt: row.matched_at,
    updatedAt: row.updated_at,
  };

  if (includeNotes) {
    match.notes = getNotesByMatchId(row.id);
  }

  return match;
}

function buildWhereClause(filters: MatchFilters): { where: string; params: (string | number)[] } {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filters.ruleId) {
    conditions.push('m.rule_id = ?');
    params.push(filters.ruleId);
  }

  if (filters.status) {
    conditions.push('m.status = ?');
    params.push(filters.status);
  }

  if (filters.hideResolved) {
    conditions.push("m.status != 'resolved'");
  }

  if (filters.timeRange && filters.timeRange !== 'all') {
    const minutes = getTimeRangeMinutes(filters.timeRange);
    if (minutes) {
      conditions.push("m.matched_at >= datetime('now', ?)");
      params.push(`-${minutes} minutes`);
    }
  }

  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

export function getGroupedMatches(filters: MatchFilters): GroupedMatches[] {
  const db = getDatabase();
  const { where, params } = buildWhereClause(filters);

  const sql = `
    SELECT
      r.id as rule_id,
      r.name as rule_name,
      r.subreddits,
      COUNT(m.id) as match_count,
      MAX(m.matched_at) as last_match_at
    FROM rules r
    LEFT JOIN matched_posts m ON r.id = m.rule_id
      ${where ? where.replace('WHERE', 'AND') : ''}
    GROUP BY r.id
    HAVING match_count > 0
    ORDER BY match_count DESC
  `;

  const rows = db.prepare(sql).all(...params) as {
    rule_id: string;
    rule_name: string;
    subreddits: string;
    match_count: number;
    last_match_at: string | null;
  }[];

  return rows.map((row) => ({
    ruleId: row.rule_id,
    ruleName: row.rule_name,
    subreddits: JSON.parse(row.subreddits),
    matchCount: row.match_count,
    lastMatchAt: row.last_match_at,
  }));
}

export function getMatchesByRule(ruleId: string, filters: MatchFilters): MatchedPost[] {
  const db = getDatabase();
  const filterWithRule = { ...filters, ruleId };
  const { where, params } = buildWhereClause(filterWithRule);

  const sql = `
    SELECT m.*, r.name as rule_name
    FROM matched_posts m
    JOIN rules r ON m.rule_id = r.id
    ${where}
    ORDER BY m.matched_at DESC
    LIMIT 100
  `;

  const rows = db.prepare(sql).all(...params) as MatchRow[];
  return rows.map((row) => rowToMatch(row));
}

export function getMatchById(id: string): MatchedPost | null {
  const db = getDatabase();
  const row = db.prepare(`
    SELECT m.*, r.name as rule_name
    FROM matched_posts m
    JOIN rules r ON m.rule_id = r.id
    WHERE m.id = ?
  `).get(id) as MatchRow | undefined;

  return row ? rowToMatch(row, true) : null;
}

export function createMatch(
  ruleId: string,
  post: RedditPost,
  matchedKeywords: string[],
  aiAnalysis?: AIAnalysisResult
): MatchedPost {
  const db = getDatabase();
  const id = uuidv4();
  const now = new Date().toISOString();
  const postUrl = `https://reddit.com${post.permalink}`;

  const stmt = db.prepare(`
    INSERT INTO matched_posts (
      id, rule_id, reddit_post_id, subreddit, title, body, author,
      post_url, reddit_created_at, matched_keywords, ai_analysis,
      status, matched_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    ruleId,
    post.id,
    post.subreddit,
    post.title,
    post.selftext,
    post.author,
    postUrl,
    new Date(post.created_utc * 1000).toISOString(),
    JSON.stringify(matchedKeywords),
    aiAnalysis ? JSON.stringify(aiAnalysis) : null,
    'new',
    now,
    now
  );

  return getMatchById(id)!;
}

export function updateMatchStatus(id: string, status: 'new' | 'viewed' | 'resolved'): MatchedPost | null {
  const db = getDatabase();
  const now = new Date().toISOString();

  const updates = ['status = ?', 'updated_at = ?'];
  const values: (string | null)[] = [status, now];

  if (status === 'resolved') {
    updates.push('resolved_at = ?');
    values.push(now);
  }

  values.push(id);
  const result = db.prepare(`UPDATE matched_posts SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  if (result.changes === 0) return null;
  return getMatchById(id);
}

export function updateMatchRating(id: string, rating: number): MatchedPost | null {
  const db = getDatabase();
  const now = new Date().toISOString();

  const result = db.prepare('UPDATE matched_posts SET rating = ?, updated_at = ? WHERE id = ?')
    .run(rating, now, id);

  if (result.changes === 0) return null;
  return getMatchById(id);
}

export function isPostProcessed(redditPostId: string, ruleId: string): boolean {
  const db = getDatabase();
  const row = db.prepare(
    'SELECT 1 FROM processed_posts WHERE reddit_post_id = ? AND rule_id = ?'
  ).get(redditPostId, ruleId);
  return !!row;
}

export function markPostProcessed(redditPostId: string, ruleId: string): void {
  const db = getDatabase();
  db.prepare(
    'INSERT OR IGNORE INTO processed_posts (reddit_post_id, rule_id) VALUES (?, ?)'
  ).run(redditPostId, ruleId);
}

export function getStats(timeRange?: string): {
  total: number;
  new: number;
  resolved: number;
} {
  const db = getDatabase();
  let timeCondition = '';
  const params: string[] = [];

  if (timeRange && timeRange !== 'all') {
    const minutes = getTimeRangeMinutes(timeRange);
    if (minutes) {
      timeCondition = "WHERE matched_at >= datetime('now', ?)";
      params.push(`-${minutes} minutes`);
    }
  }

  const row = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new,
      SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved
    FROM matched_posts
    ${timeCondition}
  `).get(...params) as { total: number; new: number; resolved: number };

  return row;
}
