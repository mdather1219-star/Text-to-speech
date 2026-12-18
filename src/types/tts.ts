export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  region: string;
  sampleText: string;
}

export interface VoiceOption {
  id: string;
  name: string;
  geminiVoice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  language: string;
  languageLabel: string;
  gender: 'Female' | 'Male';
  accent: string;
  style: string;
  defaultStylePrompt: string;
}

export interface VoicesCatalogResponse {
  success: boolean;
  maxTextLength: number;
  languages: LanguageOption[];
  voices: VoiceOption[];
}

export interface TtsGenerateRequest {
  text: string;
  language: string;
  voice: string;
  style?: string;
}

export interface TtsGenerateResponse {
  success: boolean;
  id: string;
  audioUrl: string;
  format: 'wav';
  mimeType: 'audio/wav';
  durationSeconds: number;
  sizeBytes: number;
  characterCount: number;
  wordCount: number;
  language: string;
  voice: {
    id: string;
    name: string;
    gender: 'Female' | 'Male';
    accent: string;
  };
}

export interface GeneratedClip {
  id: string;
  audioUrl: string;
  textPreview: string;
  language: string;
  languageLabel: string;
  voiceName: string;
  gender: 'Female' | 'Male';
  durationSeconds: number;
  sizeBytes: number;
  createdAt: string;
}

export interface AppErrorState {
  statusCode?: number;
  title: string;
  message: string;
}
