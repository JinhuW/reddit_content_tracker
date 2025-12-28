import { Router, Request, Response } from 'express';
import * as notesRepo from '../db/notes.repo';
import { getMatchById } from '../db/matches.repo';
import { logger } from '../utils/logger';

const router = Router();

// GET /api/matches/:matchId/notes - List notes for a match
router.get('/matches/:matchId/notes', (req: Request, res: Response) => {
  try {
    const notes = notesRepo.getNotesByMatchId(req.params.matchId);
    res.json(notes);
  } catch (error) {
    logger.error('Failed to get notes', { error });
    res.status(500).json({ error: 'Failed to get notes' });
  }
});

// POST /api/matches/:matchId/notes - Add note to match
router.post('/matches/:matchId/notes', (req: Request, res: Response) => {
  try {
    const { content } = req.body;

    if (!content || typeof content !== 'string') {
      return res.status(400).json({ error: 'Content is required' });
    }

    // Verify match exists
    const match = getMatchById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const note = notesRepo.createNote(req.params.matchId, content);
    logger.info('Note created', { noteId: note.id, matchId: req.params.matchId });
    res.status(201).json(note);
  } catch (error) {
    logger.error('Failed to create note', { error });
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// PUT /api/notes/:noteId - Update note
router.put('/notes/:noteId', (req: Request, res: Response) => {
  try {
    const { content } = req.body;

    if (!content || typeof content !== 'string') {
      return res.status(400).json({ error: 'Content is required' });
    }

    const note = notesRepo.updateNote(req.params.noteId, content);

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    logger.info('Note updated', { noteId: note.id });
    res.json(note);
  } catch (error) {
    logger.error('Failed to update note', { error });
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// DELETE /api/notes/:noteId - Delete note
router.delete('/notes/:noteId', (req: Request, res: Response) => {
  try {
    const deleted = notesRepo.deleteNote(req.params.noteId);

    if (!deleted) {
      return res.status(404).json({ error: 'Note not found' });
    }

    logger.info('Note deleted', { noteId: req.params.noteId });
    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete note', { error });
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

export default router;
