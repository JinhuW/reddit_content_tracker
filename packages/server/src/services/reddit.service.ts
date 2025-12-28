import Snoowrap from 'snoowrap';
import { logger } from '../utils/logger';
import type { RedditPost } from '../types';

let redditClient: Snoowrap | null = null;

function getClient(): Snoowrap {
  if (!redditClient) {
    const clientId = process.env.REDDIT_CLIENT_ID;
    const clientSecret = process.env.REDDIT_CLIENT_SECRET;
    const refreshToken = process.env.REDDIT_REFRESH_TOKEN;
    const userAgent = process.env.REDDIT_USER_AGENT || 'RedditAlertService/1.0';

    if (!clientId || !clientSecret || !refreshToken) {
      throw new Error('Reddit API credentials not configured. Please set REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, and REDDIT_REFRESH_TOKEN.');
    }

    redditClient = new Snoowrap({
      userAgent,
      clientId,
      clientSecret,
      refreshToken,
    });

    // Configure rate limiting
    redditClient.config({
      requestDelay: 1000,
      continueAfterRatelimitError: true,
      retryErrorCodes: [502, 503, 504, 522],
      maxRetryAttempts: 3,
    });
  }

  return redditClient;
}

export async function getNewPosts(subreddit: string, limit = 50): Promise<RedditPost[]> {
  try {
    const client = getClient();
    logger.debug(`Fetching posts from r/${subreddit}`, { limit });

    const posts = await client.getSubreddit(subreddit).getNew({ limit });

    return posts.map((post) => ({
      id: post.id,
      subreddit: post.subreddit.display_name,
      title: post.title,
      selftext: post.selftext || '',
      author: post.author.name,
      permalink: post.permalink,
      created_utc: post.created_utc,
      url: post.url,
    }));
  } catch (error) {
    logger.error(`Failed to fetch posts from r/${subreddit}`, { error });
    throw error;
  }
}

export async function sendPrivateMessage(
  username: string,
  subject: string,
  body: string
): Promise<void> {
  try {
    const client = getClient();
    logger.info(`Sending private message to u/${username}`, { subject });

    await client.composeMessage({
      to: username,
      subject,
      text: body,
    });

    logger.info(`Successfully sent message to u/${username}`);
  } catch (error) {
    logger.error(`Failed to send message to u/${username}`, { error });
    throw error;
  }
}

export async function testConnection(): Promise<boolean> {
  try {
    const client = getClient();
    const me = await client.getMe();
    logger.info(`Reddit connection successful. Logged in as u/${me.name}`);
    return true;
  } catch (error) {
    logger.error('Reddit connection test failed', { error });
    return false;
  }
}
