import { analyzePost } from '../services/openrouter.service';
import { logger } from '../utils/logger';
import type { RedditPost, AIAnalysisResult } from '../types';

/**
 * Process a post through AI analysis
 */
export async function processWithAI(
  post: RedditPost,
  prompt: string,
  model?: string
): Promise<AIAnalysisResult> {
  try {
    logger.debug('Processing post with AI', { postId: post.id, model });
    const result = await analyzePost(post, prompt, model);
    logger.debug('AI analysis complete', { postId: post.id, match: result.match });
    return result;
  } catch (error) {
    logger.error('AI processing failed', { postId: post.id, error });
    // Return non-match on error to avoid false positives
    return {
      provider: 'openrouter',
      model: model || 'unknown',
      match: false,
      reason: `AI analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Batch process multiple posts with AI
 * Processes sequentially to respect rate limits
 */
export async function batchProcessWithAI(
  posts: RedditPost[],
  prompt: string,
  model?: string
): Promise<Map<string, AIAnalysisResult>> {
  const results = new Map<string, AIAnalysisResult>();

  for (const post of posts) {
    const result = await processWithAI(post, prompt, model);
    results.set(post.id, result);

    // Small delay between requests to be respectful of rate limits
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return results;
}
