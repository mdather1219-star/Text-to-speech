import type {
  TtsGenerateRequest,
  TtsGenerateResponse,
  VoicesCatalogResponse,
} from '../types/tts';

export class ApiClientError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
  }
}

export async function fetchVoicesCatalog(): Promise<VoicesCatalogResponse> {
  let response: Response;
  try {
    response = await fetch('/api/voices', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the backend server. Please check your connection and try again.'
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiClientError('Received an invalid response from the server.', response.status);
  }

  if (!response.ok) {
    const errorMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Failed to load voices (HTTP ${response.status}).`;
    throw new ApiClientError(errorMsg, response.status);
  }

  return data as VoicesCatalogResponse;
}

export async function generateSpeech(payload: TtsGenerateRequest): Promise<TtsGenerateResponse> {
  let response: Response;
  try {
    response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      'Network error: could not connect to the speech synthesis server. Please verify your connection and try again.'
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiClientError(
      `Server returned an unexpected non-JSON response (HTTP ${response.status}).`,
      response.status
    );
  }

  if (!response.ok) {
    const errorMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Speech synthesis failed with status ${response.status}.`;
    throw new ApiClientError(errorMsg, response.status);
  }

  return data as TtsGenerateResponse;
}

export function getAudioDownloadUrl(audioUrl: string): string {
  const separator = audioUrl.includes('?') ? '&' : '?';
  return `${audioUrl}${separator}download=1`;
}
