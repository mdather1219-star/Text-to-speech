import { Router } from 'express';
import { createSpeech, getVoices, streamAudio } from '../controllers/ttsController.ts';
import { requireJsonContentType, ttsRateLimiter } from '../middleware/security.ts';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

apiRouter.get('/voices', getVoices);
apiRouter.post('/tts', requireJsonContentType, ttsRateLimiter, createSpeech);

export const audioRouter = Router();
audioRouter.get('/:filename', streamAudio);
