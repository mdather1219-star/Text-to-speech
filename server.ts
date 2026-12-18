import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { corsMiddleware, securityHeaders } from './server/middleware/security.ts';
import { apiRouter, audioRouter } from './server/routes/ttsRoutes.ts';
import { initAudioStorage } from './server/utils/audioStorage.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  initAudioStorage();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '64kb' }));

  // Handle malformed JSON payloads gracefully with HTTP 400
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({
        success: false,
        error: 'Malformed JSON request body.',
      });
      return;
    }
    next(err);
  });

  app.use('/api', apiRouter);
  app.use('/audio', audioRouter);

  // Return JSON 404 for unknown API or audio paths before SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, error: 'API endpoint not found.' });
  });
  app.use('/audio', (_req, res) => {
    res.status(404).json({ success: false, error: 'Audio resource not found.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sonora Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
