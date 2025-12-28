import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { getDatabase, closeDatabase } from './db';
import { startMonitor, stopMonitor } from './services/monitor.service';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.PORT || '3001', 10);

async function main(): Promise<void> {
  try {
    // Initialize database
    getDatabase();
    logger.info('Database initialized');

    // Start the HTTP server
    const server = app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}`);
    });

    // Start the monitor service
    startMonitor();

    // Graceful shutdown
    const shutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received, shutting down gracefully...`);

      stopMonitor();

      server.close(() => {
        logger.info('HTTP server closed');
        closeDatabase();
        process.exit(0);
      });

      // Force exit after timeout
      setTimeout(() => {
        logger.warn('Force exit after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught exception', { error: error.message, stack: error.stack });
      process.exit(1);
    });

    process.on('unhandledRejection', (reason: unknown) => {
      logger.error('Unhandled rejection', { reason });
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

main();
