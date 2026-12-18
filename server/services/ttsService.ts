import { GoogleGenAI } from '@google/genai';
import type { VoiceOption } from '../config/voices.ts';

// Dedicated module-scope audioAi client configured with v1beta for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export class TtsServiceError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'TtsServiceError';
    this.statusCode = statusCode;
  }
}

export interface SynthesisResult {
  wavBuffer: Buffer;
  durationSeconds: number;
  mimeType: 'audio/wav';
}

function estimateWavDurationSeconds(wavBuffer: Buffer): number {
  // Parse standard 44-byte WAV header if present; fall back to 24kHz mono 16-bit PCM rate
  if (wavBuffer.length > 44 && wavBuffer.toString('ascii', 0, 4) === 'RIFF') {
    const byteRate = wavBuffer.readUInt32LE(28);
    if (byteRate > 0) {
      const dataBytes = wavBuffer.length - 44;
      return Math.max(0.1, Number((dataBytes / byteRate).toFixed(2)));
    }
  }
  const fallbackByteRate = 24000 * 2;
  return Math.max(0.1, Number((wavBuffer.length / fallbackByteRate).toFixed(2)));
}

function mapProviderError(err: unknown): TtsServiceError {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  if (status === 401 || /API_KEY_INVALID|UNAUTHENTICATED/i.test(message)) {
    return new TtsServiceError(
      'Authentication with the Text-to-Speech service failed. Please verify the server API key in Settings > Secrets.',
      401
    );
  }

  if (status === 403 || /PERMISSION_DENIED/i.test(message)) {
    return new TtsServiceError(
      'Access to the Text-to-Speech service was denied. Please check your API key permissions in Settings > Secrets.',
      403
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(message)) {
    return new TtsServiceError(
      'Text-to-Speech quota or rate limit exceeded. Please wait a moment or check your billing tier in Settings > Secrets.',
      429
    );
  }

  if (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    /UNAVAILABLE|ECONNRESET|ETIMEDOUT|ENOTFOUND|fetch failed/i.test(message)
  ) {
    return new TtsServiceError(
      'The Text-to-Speech service is temporarily unavailable. Please try again in a moment.',
      503
    );
  }

  if (status === 400 || /INVALID_ARGUMENT/i.test(message)) {
    return new TtsServiceError(
      'The text or voice configuration could not be processed by the speech engine. Please adjust your input and retry.',
      400
    );
  }

  return new TtsServiceError('Unable to generate speech at this time. Please try again.', 500);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function synthesizeSpeech(params: {
  text: string;
  language: string;
  voice: VoiceOption;
  style?: string;
}): Promise<SynthesisResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new TtsServiceError(
      'Text-to-Speech service is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable synthesis.',
      503
    );
  }

  const effectiveStyle = params.style || params.voice.defaultStylePrompt;

  const attemptCall = async () => {
    return audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: params.text,
          annotations: [
            {
              type: 'speech_metadata',
              style: effectiveStyle,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: params.language,
            voice: params.voice.geminiVoice,
          },
        ],
      },
      store: false,
    });
  };

  let interaction;
  try {
    interaction = await attemptCall();
  } catch (firstErr) {
    const mapped = mapProviderError(firstErr);
    if (mapped.statusCode === 503) {
      // Single exponential backoff retry for transient upstream unavailability
      await sleep(500);
      try {
        interaction = await attemptCall();
      } catch (retryErr) {
        throw mapProviderError(retryErr);
      }
    } else {
      throw mapped;
    }
  }

  const audioData = interaction.output_audio?.data;
  if (!audioData) {
    throw new TtsServiceError(
      'The Text-to-Speech service returned an empty audio response. Please try again.',
      503
    );
  }

  const wavBuffer = Buffer.from(audioData, 'base64');
  return {
    wavBuffer,
    durationSeconds: estimateWavDurationSeconds(wavBuffer),
    mimeType: 'audio/wav',
  };
}
