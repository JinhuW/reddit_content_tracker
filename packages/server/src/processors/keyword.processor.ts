import type { RedditPost } from '../types';

export interface KeywordMatchResult {
  matched: boolean;
  matchedKeywords: string[];
}

/**
 * Check if a post matches the keyword criteria
 * - Must contain at least one "include" keyword (if any are specified)
 * - Must NOT contain any "exclude" keywords
 */
export function matchesKeywords(
  post: RedditPost,
  includeKeywords: string[],
  excludeKeywords: string[]
): KeywordMatchResult {
  const searchText = `${post.title} ${post.selftext}`.toLowerCase();
  const matchedKeywords: string[] = [];

  // Check exclude keywords first - if any match, reject immediately
  for (const keyword of excludeKeywords) {
    if (searchText.includes(keyword.toLowerCase())) {
      return { matched: false, matchedKeywords: [] };
    }
  }

  // If no include keywords specified, consider it a match
  if (includeKeywords.length === 0) {
    return { matched: true, matchedKeywords: [] };
  }

  // Check include keywords - need at least one match
  for (const keyword of includeKeywords) {
    if (searchText.includes(keyword.toLowerCase())) {
      matchedKeywords.push(keyword);
    }
  }

  return {
    matched: matchedKeywords.length > 0,
    matchedKeywords,
  };
}

/**
 * Test keyword matching with sample input
 */
export function testKeywordMatch(
  title: string,
  body: string,
  includeKeywords: string[],
  excludeKeywords: string[]
): KeywordMatchResult {
  const mockPost: RedditPost = {
    id: 'test',
    subreddit: 'test',
    title,
    selftext: body,
    author: 'test',
    permalink: '/test',
    created_utc: Date.now() / 1000,
    url: 'https://reddit.com/test',
  };

  return matchesKeywords(mockPost, includeKeywords, excludeKeywords);
}
