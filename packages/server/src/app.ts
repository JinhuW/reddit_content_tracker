import express from 'express';
import cors from 'cors';
import path from 'path';
import rulesRoutes from './routes/rules.routes';
import matchesRoutes from './routes/matches.routes';
import notesRoutes from './routes/notes.routes';
import testRoutes from './routes/test.routes';
import statsRoutes from './routes/stats.routes';
import { logger } from './utils/logger';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.debug(`${req.method} ${req.path}`, {
      status: res.statusCode,
      duration: `${duration}ms`,
    });
  });
  next();
});

// API Routes
app.use('/api/rules', rulesRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api', notesRoutes); // /api/matches/:id/notes and /api/notes/:id
app.use('/api/test', testRoutes);
app.use('/api/config', testRoutes); // Reuse for /api/config/ai
app.use('/api/stats', statsRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const staticPath = path.join(__dirname, '../../web/dist');
  app.use(express.static(staticPath));

  // Handle SPA routing
  app.get('*', (_req, res) => {
    res.sendFile(path.join(staticPath, 'index.html'));
  });
}

// Error handling
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
