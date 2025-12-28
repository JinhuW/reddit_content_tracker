import { Router, Request, Response } from 'express';
import { testPrompt, listModels } from '../services/openrouter.service';
import { testKeywordMatch } from '../processors/keyword.processor';
import { logger } from '../utils/logger';
import type { TestPromptRequest } from '../types';

const router = Router();

// POST /api/test/prompt - Test AI prompt with sample post
router.post('/prompt', async (req: Request, res: Response) => {
  try {
    const { prompt, model, title, body } = req.body as TestPromptRequest;

    if (!prompt || !title) {
      return res.status(400).json({ error: 'prompt and title are required' });
    }

    const result = await testPrompt(prompt, model || '', title, body || '');
    res.json(result);
  } catch (error) {
    logger.error('Failed to test prompt', { error });
    res.status(500).json({
      error: 'Failed to test prompt',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// POST /api/test/keywords - Test keyword matching
router.post('/keywords', (req: Request, res: Response) => {
  try {
    const { title, body, includeKeywords, excludeKeywords } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }

    const result = testKeywordMatch(
      title,
      body || '',
      includeKeywords || [],
      excludeKeywords || []
    );

    res.json(result);
  } catch (error) {
    logger.error('Failed to test keywords', { error });
    res.status(500).json({ error: 'Failed to test keywords' });
  }
});

// GET /api/config/ai - Get available AI models
router.get('/config/ai', (_req: Request, res: Response) => {
  try {
    const models = listModels();
    res.json({
      models,
      defaultModel: process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3-haiku',
    });
  } catch (error) {
    logger.error('Failed to get AI config', { error });
    res.status(500).json({ error: 'Failed to get AI config' });
  }
});

export default router;
