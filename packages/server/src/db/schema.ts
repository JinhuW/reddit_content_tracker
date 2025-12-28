import Database from 'better-sqlite3';
import { logger } from '../utils/logger';

export function initializeDatabase(db: Database.Database): void {
  logger.info('Initializing database schema...');

  // Create rules table
  db.exec(`
    CREATE TABLE IF NOT EXISTS rules (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      enabled INTEGER DEFAULT 1,
      subreddits TEXT NOT NULL,
      tracking_period_minutes INTEGER DEFAULT 60,
      keywords_include TEXT,
      keywords_exclude TEXT,
      ai_enabled INTEGER DEFAULT 0,
      ai_provider TEXT,
      ai_model TEXT,
      ai_prompt TEXT,
      notifications TEXT,
      auto_reply_enabled INTEGER DEFAULT 0,
      auto_reply_prompt TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create matched_posts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS matched_posts (
      id TEXT PRIMARY KEY,
      rule_id TEXT NOT NULL,
      reddit_post_id TEXT NOT NULL UNIQUE,
      subreddit TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT,
      author TEXT NOT NULL,
      post_url TEXT NOT NULL,
      reddit_created_at TEXT,
      matched_keywords TEXT,
      ai_analysis TEXT,
      status TEXT DEFAULT 'new',
      rating INTEGER,
      resolved_at TEXT,
      matched_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (rule_id) REFERENCES rules(id) ON DELETE CASCADE
    )
  `);

  // Create post_notes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS post_notes (
      id TEXT PRIMARY KEY,
      matched_post_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (matched_post_id) REFERENCES matched_posts(id) ON DELETE CASCADE
    )
  `);

  // Create processed_posts table (for deduplication)
  db.exec(`
    CREATE TABLE IF NOT EXISTS processed_posts (
      reddit_post_id TEXT PRIMARY KEY,
      rule_id TEXT NOT NULL,
      processed_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_matched_posts_status ON matched_posts(status);
    CREATE INDEX IF NOT EXISTS idx_matched_posts_matched_at ON matched_posts(matched_at);
    CREATE INDEX IF NOT EXISTS idx_matched_posts_rule_id ON matched_posts(rule_id);
    CREATE INDEX IF NOT EXISTS idx_post_notes_matched_post_id ON post_notes(matched_post_id);
    CREATE INDEX IF NOT EXISTS idx_processed_posts_rule_id ON processed_posts(rule_id);
  `);

  logger.info('Database schema initialized successfully');
}
