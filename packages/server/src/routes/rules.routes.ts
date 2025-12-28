import { Router, Request, Response } from 'express';
import * as rulesRepo from '../db/rules.repo';
import { logger } from '../utils/logger';
import type { CreateRuleRequest, UpdateRuleRequest } from '../types';

const router = Router();

// GET /api/rules - List all rules
router.get('/', (_req: Request, res: Response) => {
  try {
    const rules = rulesRepo.getAllRules();
    res.json(rules);
  } catch (error) {
    logger.error('Failed to get rules', { error });
    res.status(500).json({ error: 'Failed to get rules' });
  }
});

// GET /api/rules/:id - Get single rule
router.get('/:id', (req: Request, res: Response) => {
  try {
    const rule = rulesRepo.getRuleById(req.params.id);
    if (!rule) {
      return res.status(404).json({ error: 'Rule not found' });
    }
    res.json(rule);
  } catch (error) {
    logger.error('Failed to get rule', { error });
    res.status(500).json({ error: 'Failed to get rule' });
  }
});

// POST /api/rules - Create rule
router.post('/', (req: Request, res: Response) => {
  try {
    const data = req.body as CreateRuleRequest;

    if (!data.name || !data.subreddits?.length) {
      return res.status(400).json({ error: 'Name and subreddits are required' });
    }

    const rule = rulesRepo.createRule(data);
    logger.info('Rule created', { ruleId: rule.id, name: rule.name });
    res.status(201).json(rule);
  } catch (error) {
    logger.error('Failed to create rule', { error });
    res.status(500).json({ error: 'Failed to create rule' });
  }
});

// PUT /api/rules/:id - Update rule
router.put('/:id', (req: Request, res: Response) => {
  try {
    const data = req.body as UpdateRuleRequest;
    const rule = rulesRepo.updateRule(req.params.id, data);

    if (!rule) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    logger.info('Rule updated', { ruleId: rule.id });
    res.json(rule);
  } catch (error) {
    logger.error('Failed to update rule', { error });
    res.status(500).json({ error: 'Failed to update rule' });
  }
});

// DELETE /api/rules/:id - Delete rule
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const deleted = rulesRepo.deleteRule(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    logger.info('Rule deleted', { ruleId: req.params.id });
    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete rule', { error });
    res.status(500).json({ error: 'Failed to delete rule' });
  }
});

// PATCH /api/rules/:id/toggle - Toggle rule enabled/disabled
router.patch('/:id/toggle', (req: Request, res: Response) => {
  try {
    const rule = rulesRepo.toggleRule(req.params.id);

    if (!rule) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    logger.info('Rule toggled', { ruleId: rule.id, enabled: rule.enabled });
    res.json(rule);
  } catch (error) {
    logger.error('Failed to toggle rule', { error });
    res.status(500).json({ error: 'Failed to toggle rule' });
  }
});

export default router;
