import cron from 'node-cron';
import { logger } from '../utils/logger';
import { getEnabledRules } from '../db/rules.repo';
import { createMatch, isPostProcessed, markPostProcessed } from '../db/matches.repo';
import { getNewPosts, sendPrivateMessage } from './reddit.service';
import { matchesKeywords } from '../processors/keyword.processor';
import { processWithAI } from '../processors/ai.processor';
import { generateReply } from './openrouter.service';
import { sendNotification as sendEmail } from './notification/email.service';
import { sendSMS } from './notification/sms.service';
import type { RedditPost, AlertRule } from '../types';

let cronJob: cron.ScheduledTask | null = null;

async function processRule(rule: AlertRule): Promise<number> {
  logger.info(`Processing rule: ${rule.name}`, { ruleId: rule.id });
  let matchCount = 0;

  for (const subreddit of rule.subreddits) {
    try {
      const posts = await getNewPosts(subreddit, 50);
      logger.debug(`Fetched ${posts.length} posts from r/${subreddit}`);

      for (const post of posts) {
        // Skip if already processed
        if (isPostProcessed(post.id, rule.id)) {
          continue;
        }

        // Check if post is within tracking period
        const postAge = (Date.now() / 1000 - post.created_utc) / 60; // in minutes
        if (postAge > rule.trackingPeriodMinutes) {
          markPostProcessed(post.id, rule.id);
          continue;
        }

        // Stage 1: Keyword matching
        const keywordResult = matchesKeywords(
          post,
          rule.keywordsInclude,
          rule.keywordsExclude
        );

        if (!keywordResult.matched) {
          markPostProcessed(post.id, rule.id);
          continue;
        }

        // Stage 2: AI analysis (if enabled)
        let aiAnalysis;
        if (rule.aiEnabled && rule.aiPrompt) {
          aiAnalysis = await processWithAI(post, rule.aiPrompt, rule.aiModel);

          if (!aiAnalysis.match) {
            markPostProcessed(post.id, rule.id);
            continue;
          }
        }

        // Create match record
        const match = createMatch(rule.id, post, keywordResult.matchedKeywords, aiAnalysis);
        matchCount++;
        logger.info(`New match found`, {
          ruleId: rule.id,
          ruleName: rule.name,
          postId: post.id,
          title: post.title.substring(0, 50),
        });

        // Send notifications
        await sendNotifications(rule, match, post);

        markPostProcessed(post.id, rule.id);
      }
    } catch (error) {
      logger.error(`Error processing subreddit r/${subreddit}`, { error });
    }
  }

  return matchCount;
}

async function sendNotifications(
  rule: AlertRule,
  match: ReturnType<typeof createMatch>,
  post: RedditPost
): Promise<void> {
  // Email notifications
  if (rule.notifications.email?.to?.length) {
    try {
      await sendEmail(rule.notifications.email.to, match, rule.name);
    } catch (error) {
      logger.error('Failed to send email notification', { error });
    }
  }

  // SMS notifications
  if (rule.notifications.sms?.to?.length) {
    try {
      await sendSMS(rule.notifications.sms.to, match, rule.name);
    } catch (error) {
      logger.error('Failed to send SMS notification', { error });
    }
  }

  // Auto-reply
  if (rule.autoReplyEnabled && rule.autoReplyPrompt) {
    try {
      const replyText = await generateReply(post, rule.autoReplyPrompt, rule.aiModel);
      await sendPrivateMessage(
        post.author,
        `Re: ${post.title.substring(0, 50)}`,
        replyText
      );
      logger.info('Auto-reply sent', { author: post.author });
    } catch (error) {
      logger.error('Failed to send auto-reply', { error });
    }
  }
}

async function runMonitorCycle(): Promise<void> {
  logger.info('Starting monitor cycle...');
  const startTime = Date.now();

  try {
    const rules = getEnabledRules();
    logger.info(`Found ${rules.length} enabled rules`);

    let totalMatches = 0;
    for (const rule of rules) {
      const matches = await processRule(rule);
      totalMatches += matches;
    }

    const duration = (Date.now() - startTime) / 1000;
    logger.info(`Monitor cycle complete`, { duration: `${duration}s`, totalMatches });
  } catch (error) {
    logger.error('Monitor cycle failed', { error });
  }
}

export function startMonitor(): void {
  const intervalMinutes = parseInt(process.env.MONITOR_INTERVAL_MINUTES || '5', 10);
  const cronExpression = `*/${intervalMinutes} * * * *`;

  logger.info(`Starting monitor with interval: ${intervalMinutes} minutes`);

  // Run immediately on start
  runMonitorCycle();

  // Schedule recurring runs
  cronJob = cron.schedule(cronExpression, runMonitorCycle);
}

export function stopMonitor(): void {
  if (cronJob) {
    cronJob.stop();
    cronJob = null;
    logger.info('Monitor stopped');
  }
}

export async function triggerManualRun(): Promise<void> {
  await runMonitorCycle();
}
