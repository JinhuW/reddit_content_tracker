import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './index';
import type { AlertRule, CreateRuleRequest, UpdateRuleRequest } from '../types';

interface RuleRow {
  id: string;
  name: string;
  enabled: number;
  subreddits: string;
  tracking_period_minutes: number;
  keywords_include: string | null;
  keywords_exclude: string | null;
  ai_enabled: number;
  ai_provider: string | null;
  ai_model: string | null;
  ai_prompt: string | null;
  notifications: string | null;
  auto_reply_enabled: number;
  auto_reply_prompt: string | null;
  created_at: string;
  updated_at: string;
}

function rowToRule(row: RuleRow): AlertRule {
  return {
    id: row.id,
    name: row.name,
    enabled: row.enabled === 1,
    subreddits: JSON.parse(row.subreddits),
    trackingPeriodMinutes: row.tracking_period_minutes,
    keywordsInclude: row.keywords_include ? JSON.parse(row.keywords_include) : [],
    keywordsExclude: row.keywords_exclude ? JSON.parse(row.keywords_exclude) : [],
    aiEnabled: row.ai_enabled === 1,
    aiProvider: row.ai_provider ?? undefined,
    aiModel: row.ai_model ?? undefined,
    aiPrompt: row.ai_prompt ?? undefined,
    notifications: row.notifications ? JSON.parse(row.notifications) : {},
    autoReplyEnabled: row.auto_reply_enabled === 1,
    autoReplyPrompt: row.auto_reply_prompt ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getAllRules(): AlertRule[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM rules ORDER BY created_at DESC').all() as RuleRow[];
  return rows.map(rowToRule);
}

export function getEnabledRules(): AlertRule[] {
  const db = getDatabase();
  const rows = db.prepare('SELECT * FROM rules WHERE enabled = 1 ORDER BY created_at DESC').all() as RuleRow[];
  return rows.map(rowToRule);
}

export function getRuleById(id: string): AlertRule | null {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM rules WHERE id = ?').get(id) as RuleRow | undefined;
  return row ? rowToRule(row) : null;
}

export function createRule(data: CreateRuleRequest): AlertRule {
  const db = getDatabase();
  const id = uuidv4();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO rules (
      id, name, subreddits, tracking_period_minutes,
      keywords_include, keywords_exclude,
      ai_enabled, ai_provider, ai_model, ai_prompt,
      notifications, auto_reply_enabled, auto_reply_prompt,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    data.name,
    JSON.stringify(data.subreddits),
    data.trackingPeriodMinutes ?? 60,
    data.keywordsInclude ? JSON.stringify(data.keywordsInclude) : null,
    data.keywordsExclude ? JSON.stringify(data.keywordsExclude) : null,
    data.aiEnabled ? 1 : 0,
    data.aiProvider ?? null,
    data.aiModel ?? null,
    data.aiPrompt ?? null,
    data.notifications ? JSON.stringify(data.notifications) : null,
    data.autoReplyEnabled ? 1 : 0,
    data.autoReplyPrompt ?? null,
    now,
    now
  );

  return getRuleById(id)!;
}

export function updateRule(id: string, data: UpdateRuleRequest): AlertRule | null {
  const db = getDatabase();
  const existing = getRuleById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const updates: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [now];

  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.enabled !== undefined) {
    updates.push('enabled = ?');
    values.push(data.enabled ? 1 : 0);
  }
  if (data.subreddits !== undefined) {
    updates.push('subreddits = ?');
    values.push(JSON.stringify(data.subreddits));
  }
  if (data.trackingPeriodMinutes !== undefined) {
    updates.push('tracking_period_minutes = ?');
    values.push(data.trackingPeriodMinutes);
  }
  if (data.keywordsInclude !== undefined) {
    updates.push('keywords_include = ?');
    values.push(JSON.stringify(data.keywordsInclude));
  }
  if (data.keywordsExclude !== undefined) {
    updates.push('keywords_exclude = ?');
    values.push(JSON.stringify(data.keywordsExclude));
  }
  if (data.aiEnabled !== undefined) {
    updates.push('ai_enabled = ?');
    values.push(data.aiEnabled ? 1 : 0);
  }
  if (data.aiProvider !== undefined) {
    updates.push('ai_provider = ?');
    values.push(data.aiProvider);
  }
  if (data.aiModel !== undefined) {
    updates.push('ai_model = ?');
    values.push(data.aiModel);
  }
  if (data.aiPrompt !== undefined) {
    updates.push('ai_prompt = ?');
    values.push(data.aiPrompt);
  }
  if (data.notifications !== undefined) {
    updates.push('notifications = ?');
    values.push(JSON.stringify(data.notifications));
  }
  if (data.autoReplyEnabled !== undefined) {
    updates.push('auto_reply_enabled = ?');
    values.push(data.autoReplyEnabled ? 1 : 0);
  }
  if (data.autoReplyPrompt !== undefined) {
    updates.push('auto_reply_prompt = ?');
    values.push(data.autoReplyPrompt);
  }

  values.push(id);
  db.prepare(`UPDATE rules SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  return getRuleById(id);
}

export function deleteRule(id: string): boolean {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM rules WHERE id = ?').run(id);
  return result.changes > 0;
}

export function toggleRule(id: string): AlertRule | null {
  const db = getDatabase();
  const existing = getRuleById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  db.prepare('UPDATE rules SET enabled = ?, updated_at = ? WHERE id = ?')
    .run(existing.enabled ? 0 : 1, now, id);

  return getRuleById(id);
}
