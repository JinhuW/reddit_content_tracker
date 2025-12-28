import OpenAI from 'openai';
import { logger } from '../utils/logger';
import type { RedditPost, AIAnalysisResult, TestPromptResponse } from '../types';

// OpenRouter uses OpenAI-compatible API
const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY || '',
  defaultHeaders: {
    'HTTP-Referer': 'https://reddit-alert-service.local',
    'X-Title': 'Reddit Alert Service',
  },
});

export interface AIModel {
  id: string;
  name: string;
  provider: string;
}

// Popular models available on OpenRouter
export const AVAILABLE_MODELS: AIModel[] = [
  { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic' },
  { id: 'anthropic/claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'Anthropic' },
  { id: 'anthropic/claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic' },
  { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI' },
  { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI' },
  { id: 'google/gemini-pro', name: 'Gemini Pro', provider: 'Google' },
  { id: 'mistralai/mistral-large', name: 'Mistral Large', provider: 'Mistral' },
];

export function getDefaultModel(): string {
  return process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3-haiku';
}

export async function analyzePost(
  post: RedditPost,
  prompt: string,
  model?: string
): Promise<AIAnalysisResult> {
  const selectedModel = model || getDefaultModel();

  const systemPrompt = `You are an AI assistant that analyzes Reddit posts.
Your task is to determine if a post matches certain criteria based on the user's prompt.
Always respond with valid JSON in this exact format:
{
  "match": true or false,
  "reason": "Brief explanation of why this post does or does not match"
}`;

  const userMessage = `${prompt}

---
Reddit Post to Analyze:

Title: ${post.title}
Subreddit: r/${post.subreddit}
Author: u/${post.author}
Content:
${post.selftext || '(no body text)'}
---

Analyze this post and respond with JSON only.`;

  try {
    logger.debug('Sending request to OpenRouter', { model: selectedModel });

    const response = await client.chat.completions.create({
      model: selectedModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content || '';

    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.warn('Failed to parse AI response as JSON', { content });
      return {
        provider: 'openrouter',
        model: selectedModel,
        match: false,
        reason: 'Failed to parse AI response',
        rawResponse: content,
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      provider: 'openrouter',
      model: selectedModel,
      match: Boolean(parsed.match),
      reason: parsed.reason || '',
      rawResponse: content,
    };
  } catch (error) {
    logger.error('OpenRouter API error', { error });
    throw error;
  }
}

export async function testPrompt(
  prompt: string,
  model: string,
  title: string,
  body: string
): Promise<TestPromptResponse> {
  const mockPost: RedditPost = {
    id: 'test_post',
    subreddit: 'test',
    title,
    selftext: body,
    author: 'test_user',
    permalink: '/r/test/comments/test/test_post',
    created_utc: Date.now() / 1000,
    url: 'https://reddit.com/r/test/comments/test/test_post',
  };

  const result = await analyzePost(mockPost, prompt, model);

  return {
    match: result.match,
    reason: result.reason,
    rawResponse: result.rawResponse || '',
  };
}

export async function generateReply(
  post: RedditPost,
  replyPrompt: string,
  model?: string
): Promise<string> {
  const selectedModel = model || getDefaultModel();

  const systemPrompt = `You are composing a Reddit private message.
Write a friendly, professional message based on the user's instructions.
Keep the message concise (under 200 words) and do not use markdown formatting.`;

  const userMessage = `${replyPrompt}

---
Original Post:
Title: ${post.title}
Subreddit: r/${post.subreddit}
Author: u/${post.author}
Content:
${post.selftext || '(no body text)'}
---

Write the private message now.`;

  try {
    const response = await client.chat.completions.create({
      model: selectedModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    return response.choices[0]?.message?.content || '';
  } catch (error) {
    logger.error('OpenRouter API error during reply generation', { error });
    throw error;
  }
}

export function listModels(): AIModel[] {
  return AVAILABLE_MODELS;
}
