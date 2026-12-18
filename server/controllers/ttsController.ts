import fs from 'node:fs';
import type { Request, Response } from 'express';
import { MAX_TEXT_LENGTH, SUPPORTED_LANGUAGES, VOICE_CATALOG } from '../config/voices.ts';
import { synthesizeSpeech, TtsServiceError } from '../services/ttsService.ts';
import { resolveSafeAudioFile, saveTempAudio } from '../utils/audioStorage.ts';
import { validateTtsPayload, ValidationError } from '../utils/validation.ts';

export function getVoices(_req: Request, res: Response): void {
  const languageFilter =
    typeof _req.query.language === 'string' ? _req.query.language.trim() : '';

  const voices = languageFilter
    ? VOICE_CATALOG.filter((v) => v.language === languageFilter)
    : VOICE_CATALOG;

  res.status(200).json({
    success: true,
    maxTextLength: MAX_TEXT_LENGTH,
    languages: SUPPORTED_LANGUAGES,
    voices,
  });
}

export async function createSpeech(req: Request, res: Response): Promise<void> {
  try {
    const validated = validateTtsPayload(req.body);

    const synthesis = await synthesizeSpeech({
      text: validated.text,
      language: validated.language,
      voice: validated.voice,
      style: validated.style,
    });

    const stored = saveTempAudio(synthesis.wavBuffer);

    res.status(201).json({
      success: true,
      id: stored.id,
      audioUrl: `/audio/${stored.filename}`,
      format: 'wav',
      mimeType: synthesis.mimeType,
      durationSeconds: synthesis.durationSeconds,
      sizeBytes: stored.sizeBytes,
      characterCount: validated.characterCount,
      wordCount: validated.wordCount,
      language: validated.language,
      voice: {
        id: validated.voice.id,
        name: validated.voice.name,
        gender: validated.voice.gender,
        accent: validated.voice.accent,
      },
    });
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
      });
      return;
    }

    if (err instanceof TtsServiceError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
      });
      return;
    }

    console.error('Unexpected TTS synthesis error:', err);
    res.status(500).json({
      success: false,
      error: 'An unexpected server error occurred while generating audio.',
    });
  }
}

export function streamAudio(req: Request, res: Response): void {
  const filenameParam = req.params.filename;
  const filename = Array.isArray(filenameParam) ? filenameParam[0] : filenameParam;

  if (!filename) {
    res.status(400).json({ success: false, error: 'Audio filename is required.' });
    return;
  }

  const record = resolveSafeAudioFile(filename);
  if (!record) {
    res.status(404).json({
      success: false,
      error: 'Generated audio file was not found or has expired.',
    });
    return;
  }

  const totalSize = record.sizeBytes;
  const isDownload = req.query.download === '1' || req.query.download === 'true';

  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=300');

  if (isDownload) {
    const shortId = record.id.slice(0, 8);
    res.setHeader('Content-Disposition', `attachment; filename="sonora-speech-${shortId}.wav"`);
  }

  const rangeHeader = req.headers.range;
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
      return;
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Number.parseInt(match[2], 10) : totalSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
      res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
      return;
    }

    const clampedEnd = Math.min(end, totalSize - 1);
    const chunkSize = clampedEnd - start + 1;

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${clampedEnd}/${totalSize}`);
    res.setHeader('Content-Length', String(chunkSize));
    fs.createReadStream(record.filePath, { start, end: clampedEnd }).pipe(res);
    return;
  }

  res.status(200);
  res.setHeader('Content-Length', String(totalSize));
  fs.createReadStream(record.filePath).pipe(res);
}
