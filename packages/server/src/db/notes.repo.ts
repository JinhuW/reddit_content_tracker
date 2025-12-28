import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './index';
import type { PostNote } from '../types';

interface NoteRow {
  id: string;
  matched_post_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function rowToNote(row: NoteRow): PostNote {
  return {
    id: row.id,
    matchedPostId: row.matched_post_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getNotesByMatchId(matchedPostId: string): PostNote[] {
  const db = getDatabase();
  const rows = db.prepare(
    'SELECT * FROM post_notes WHERE matched_post_id = ? ORDER BY created_at DESC'
  ).all(matchedPostId) as NoteRow[];
  return rows.map(rowToNote);
}

export function getNoteById(id: string): PostNote | null {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM post_notes WHERE id = ?').get(id) as NoteRow | undefined;
  return row ? rowToNote(row) : null;
}

export function createNote(matchedPostId: string, content: string): PostNote {
  const db = getDatabase();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO post_notes (id, matched_post_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, matchedPostId, content, now, now);

  return getNoteById(id)!;
}

export function updateNote(id: string, content: string): PostNote | null {
  const db = getDatabase();
  const now = new Date().toISOString();

  const result = db.prepare('UPDATE post_notes SET content = ?, updated_at = ? WHERE id = ?')
    .run(content, now, id);

  if (result.changes === 0) return null;
  return getNoteById(id);
}

export function deleteNote(id: string): boolean {
  const db = getDatabase();
  const result = db.prepare('DELETE FROM post_notes WHERE id = ?').run(id);
  return result.changes > 0;
}
