import { Router, Request, Response } from 'express';
import * as matchesRepo from '../db/matches.repo';
import { logger } from '../utils/logger';
import type { MatchFilters } from '../types';

const router = Router();

// GET /api/matches/grouped - Get matches grouped by rule
router.get('/grouped', (req: Request, res: Response) => {
  try {
    const filters: MatchFilters = {
      status: req.query.status as MatchFilters['status'],
      timeRange: req.query.timeRange as MatchFilters['timeRange'],
      hideResolved: req.query.hideResolved === 'true',
    };

    const grouped = matchesRepo.getGroupedMatches(filters);
    res.json(grouped);
  } catch (error) {
    logger.error('Failed to get grouped matches', { error });
    res.status(500).json({ error: 'Failed to get grouped matches' });
  }
});

// GET /api/matches - List matches for a rule
router.get('/', (req: Request, res: Response) => {
  try {
    const ruleId = req.query.ruleId as string;

    if (!ruleId) {
      return res.status(400).json({ error: 'ruleId is required' });
    }

    const filters: MatchFilters = {
      ruleId,
      status: req.query.status as MatchFilters['status'],
      timeRange: req.query.timeRange as MatchFilters['timeRange'],
      hideResolved: req.query.hideResolved === 'true',
    };

    const matches = matchesRepo.getMatchesByRule(ruleId, filters);
    res.json(matches);
  } catch (error) {
    logger.error('Failed to get matches', { error });
    res.status(500).json({ error: 'Failed to get matches' });
  }
});

// GET /api/matches/:id - Get single match with notes
router.get('/:id', (req: Request, res: Response) => {
  try {
    const match = matchesRepo.getMatchById(req.params.id);

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    res.json(match);
  } catch (error) {
    logger.error('Failed to get match', { error });
    res.status(500).json({ error: 'Failed to get match' });
  }
});

// PATCH /api/matches/:id/status - Update match status
router.patch('/:id/status', (req: Request, res: Response) => {
  try {
    const { status } = req.body;

    if (!['new', 'viewed', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const match = matchesRepo.updateMatchStatus(req.params.id, status);

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    logger.info('Match status updated', { matchId: match.id, status });
    res.json(match);
  } catch (error) {
    logger.error('Failed to update match status', { error });
    res.status(500).json({ error: 'Failed to update match status' });
  }
});

// PATCH /api/matches/:id/rating - Update match rating
router.patch('/:id/rating', (req: Request, res: Response) => {
  try {
    const { rating } = req.body;

    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const match = matchesRepo.updateMatchRating(req.params.id, rating);

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    logger.info('Match rating updated', { matchId: match.id, rating });
    res.json(match);
  } catch (error) {
    logger.error('Failed to update match rating', { error });
    res.status(500).json({ error: 'Failed to update match rating' });
  }
});

export default router;
