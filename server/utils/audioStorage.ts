import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const AUDIO_DIR = path.resolve(os.tmpdir(), 'sonora-tts-audio');
const AUDIO_TTL_MS = 15 * 60 * 1000; // 15 minutes ephemeral retention
const MAX_CACHED_FILES = 50;
const FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.wav$/i;

export interface StoredAudioRecord {
  id: string;
  filename: string;
  filePath: string;
  sizeBytes: number;
  createdAt: number;
}

const audioRegistry = new Map<string, StoredAudioRecord>();

function ensureAudioDir(): void {
  if (!fs.existsSync(AUDIO_DIR)) {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
  }
}

export function initAudioStorage(): void {
  ensureAudioDir();
  // Sweep expired files on a background timer without blocking process exit.
  const timer = setInterval(sweepExpiredAudio, 60_000);
  timer.unref();
}

export function saveTempAudio(wavBuffer: Buffer): StoredAudioRecord {
  ensureAudioDir();

  // Evict oldest entries if cache reaches maximum capacity.
  while (audioRegistry.size >= MAX_CACHED_FILES) {
    const oldestKey = audioRegistry.keys().next().value;
    if (!oldestKey) break;
    deleteAudioRecord(oldestKey);
  }

  const id = crypto.randomUUID();
  const filename = `${id}.wav`;
  const filePath = path.resolve(AUDIO_DIR, filename);

  if (!filePath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Resolved audio storage path escaped base directory.');
  }

  fs.writeFileSync(filePath, wavBuffer);

  const record: StoredAudioRecord = {
    id,
    filename,
    filePath,
    sizeBytes: wavBuffer.length,
    createdAt: Date.now(),
  };

  audioRegistry.set(filename, record);
  return record;
}

export function resolveSafeAudioFile(filename: string): StoredAudioRecord | null {
  if (!FILENAME_PATTERN.test(filename)) {
    return null;
  }

  const resolved = path.resolve(AUDIO_DIR, filename);
  if (!resolved.startsWith(AUDIO_DIR + path.sep)) {
    return null;
  }

  const record = audioRegistry.get(filename);
  if (record) {
    if (Date.now() - record.createdAt > AUDIO_TTL_MS) {
      deleteAudioRecord(filename);
      return null;
    }
    if (fs.existsSync(resolved)) {
      return record;
    }
    audioRegistry.delete(filename);
    return null;
  }

  // Fallback check if file exists on disk within TTL (e.g., hot reload)
  if (fs.existsSync(resolved)) {
    const stat = fs.statSync(resolved);
    if (Date.now() - stat.mtimeMs <= AUDIO_TTL_MS) {
      const recovered: StoredAudioRecord = {
        id: filename.replace(/\.wav$/i, ''),
        filename,
        filePath: resolved,
        sizeBytes: stat.size,
        createdAt: stat.mtimeMs,
      };
      audioRegistry.set(filename, recovered);
      return recovered;
    }
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup errors
    }
  }

  return null;
}

function deleteAudioRecord(filename: string): void {
  const existing = audioRegistry.get(filename);
  audioRegistry.delete(filename);
  if (existing && fs.existsSync(existing.filePath)) {
    try {
      fs.unlinkSync(existing.filePath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function sweepExpiredAudio(): void {
  const now = Date.now();
  for (const [filename, record] of audioRegistry.entries()) {
    if (now - record.createdAt > AUDIO_TTL_MS) {
      deleteAudioRecord(filename);
    }
  }
}
