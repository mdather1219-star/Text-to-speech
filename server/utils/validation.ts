import {
  MAX_TEXT_LENGTH,
  findLanguage,
  findVoiceForLanguage,
  type VoiceOption,
} from '../config/voices.ts';

export interface ValidatedTtsRequest {
  text: string;
  language: string;
  voice: VoiceOption;
  style?: string;
  characterCount: number;
  wordCount: number;
}

export class ValidationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = statusCode;
  }
}

function sanitizeControlChars(input: string): string {
  // Preserve tabs, newlines, and printable characters; strip null bytes and non-printable ASCII controls
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function validateTtsPayload(body: unknown): ValidatedTtsRequest {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const record = body as Record<string, unknown>;

  if (typeof record.text !== 'string') {
    throw new ValidationError('The "text" field is required and must be a string.');
  }

  const cleanedText = sanitizeControlChars(record.text).trim();
  if (cleanedText.length === 0) {
    throw new ValidationError('Text cannot be empty. Please enter text to convert to speech.');
  }

  if (cleanedText.length > MAX_TEXT_LENGTH) {
    throw new ValidationError(
      `Text exceeds the maximum limit of ${MAX_TEXT_LENGTH.toLocaleString()} characters (received ${cleanedText.length.toLocaleString()}).`
    );
  }

  if (typeof record.language !== 'string' || !record.language.trim()) {
    throw new ValidationError('The "language" field is required.');
  }

  const languageCode = record.language.trim();
  const languageEntry = findLanguage(languageCode);
  if (!languageEntry) {
    throw new ValidationError(`Unsupported language "${languageCode}".`);
  }

  if (typeof record.voice !== 'string' || !record.voice.trim()) {
    throw new ValidationError('The "voice" field is required.');
  }

  const voiceEntry = findVoiceForLanguage(record.voice, languageCode);
  if (!voiceEntry) {
    throw new ValidationError(
      `Voice "${record.voice}" is invalid or does not belong to language "${languageCode}".`
    );
  }

  let sanitizedStyle: string | undefined;
  if (record.style !== undefined && record.style !== null) {
    if (typeof record.style !== 'string') {
      throw new ValidationError('Optional "style" field must be a string.');
    }
    const trimmedStyle = sanitizeControlChars(record.style).trim();
    if (trimmedStyle.length > 120) {
      throw new ValidationError('Speaking style instructions must be 120 characters or fewer.');
    }
    if (trimmedStyle.length > 0) {
      sanitizedStyle = trimmedStyle;
    }
  }

  const words = cleanedText.split(/\s+/).filter(Boolean);

  return {
    text: cleanedText,
    language: languageEntry.code,
    voice: voiceEntry,
    style: sanitizedStyle,
    characterCount: cleanedText.length,
    wordCount: words.length,
  };
}
