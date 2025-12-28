import { Router, Request, Response } from 'express';
import { getDatabase } from '../db';
import { getStats } from '../db/matches.repo';
import { logger } from '../utils/logger';

const router = Router();

// GET /api/stats - Get dashboard statistics
router.get('/', (req: Request, res: Response) => {
  try {
    const timeRange = req.query.timeRange as string;
    const stats = getStats(timeRange);

    res.json({
      totalMatches: stats.total,
      newMatches: stats.new,
      resolvedMatches: stats.resolved,
    });
  } catch (error) {
    logger.error('Failed to get stats', { error });
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// GET /api/stats/by-rule - Stats grouped by rule
router.get('/by-rule', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const timeRange = req.query.timeRange as string;

    let timeCondition = '';
    const params: string[] = [];

    if (timeRange && timeRange !== 'all') {
      const ranges: Record<string, number> = {
        '5m': 5, '15m': 15, '30m': 30, '60m': 60, '24h': 1440, '7d': 10080,
      };
      const minutes = ranges[timeRange];
      if (minutes) {
        timeCondition = "AND m.matched_at >= datetime('now', ?)";
        params.push(`-${minutes} minutes`);
      }
    }

    const rows = db.prepare(`
      SELECT
        r.id as rule_id,
        r.name as rule_name,
        COUNT(m.id) as count
      FROM rules r
      LEFT JOIN matched_posts m ON r.id = m.rule_id ${timeCondition}
      GROUP BY r.id
      ORDER BY count DESC
    `).all(...params) as { rule_id: string; rule_name: string; count: number }[];

    res.json(rows.map((row) => ({
      ruleId: row.rule_id,
      ruleName: row.rule_name,
      count: row.count,
    })));
  } catch (error) {
    logger.error('Failed to get stats by rule', { error });
    res.status(500).json({ error: 'Failed to get stats by rule' });
  }
});

// GET /api/stats/by-subreddit - Stats grouped by subreddit
router.get('/by-subreddit', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const timeRange = req.query.timeRange as string;

    let timeCondition = '';
    const params: string[] = [];

    if (timeRange && timeRange !== 'all') {
      const ranges: Record<string, number> = {
        '5m': 5, '15m': 15, '30m': 30, '60m': 60, '24h': 1440, '7d': 10080,
      };
      const minutes = ranges[timeRange];
      if (minutes) {
        timeCondition = "WHERE matched_at >= datetime('now', ?)";
        params.push(`-${minutes} minutes`);
      }
    }

    const rows = db.prepare(`
      SELECT subreddit, COUNT(*) as count
      FROM matched_posts
      ${timeCondition}
      GROUP BY subreddit
      ORDER BY count DESC
    `).all(...params) as { subreddit: string; count: number }[];

    res.json(rows);
  } catch (error) {
    logger.error('Failed to get stats by subreddit', { error });
    res.status(500).json({ error: 'Failed to get stats by subreddit' });
  }
});

export default router;
