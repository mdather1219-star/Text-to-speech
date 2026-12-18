export const MAX_TEXT_LENGTH = 3000;

export type GeminiVoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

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
  geminiVoice: GeminiVoiceName;
  language: string;
  languageLabel: string;
  gender: 'Female' | 'Male';
  accent: string;
  style: string;
  defaultStylePrompt: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en-US',
    name: 'English (US)',
    nativeName: 'English',
    region: 'United States',
    sampleText:
      'Welcome to Sonora Studio. Enter any passage here, choose a language and voice profile, and synthesize natural speech with instant playback and WAV download.',
  },
  {
    code: 'en-GB',
    name: 'English (UK)',
    nativeName: 'English',
    region: 'United Kingdom',
    sampleText:
      'Good morning. Today we are exploring how clean REST APIs connect a responsive browser workspace to modern neural speech synthesis.',
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    region: 'India',
    sampleText:
      'सोनोरा स्टूडियो में आपका स्वागत है। यहाँ अपना पाठ लिखें, अपनी पसंदीदा भाषा और आवाज़ चुनें, और तुरंत स्पष्ट ऑडियो सुनें।',
  },
  {
    code: 'gu-IN',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    region: 'India',
    sampleText:
      'સોનોરા સ્ટુડિયોમાં આપનું સ્વાગત છે. અહીં તમારું લખાણ દાખલ કરો, ભાષા અને અવાજ પસંદ કરો અને તરત જ સ્પષ્ટ ઓડિયો બનાવો.',
  },
  {
    code: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    region: 'India',
    sampleText:
      'सोनोरा स्टुडिओमध्ये आपले स्वागत आहे. येथे तुमचा मजकूर लिहा, भाषा आणि आवाज निवडा आणि त्वरित स्पष्ट ऑडिओ तयार करा.',
  },
  {
    code: 'es-ES',
    name: 'Spanish',
    nativeName: 'Español',
    region: 'Spain',
    sampleText:
      'Bienvenido a Sonora Studio. Escribe o pega cualquier texto, selecciona un idioma y una voz, y genera audio natural listo para reproducir o descargar.',
  },
  {
    code: 'fr-FR',
    name: 'French',
    nativeName: 'Français',
    region: 'France',
    sampleText:
      'Bienvenue dans Sonora Studio. Saisissez votre texte, choisissez une voix expressive et écoutez immédiatement le rendu audio.',
  },
  {
    code: 'de-DE',
    name: 'German',
    nativeName: 'Deutsch',
    region: 'Germany',
    sampleText:
      'Willkommen bei Sonora Studio. Geben Sie einen beliebigen Text ein, wählen Sie eine Stimme aus und erzeugen Sie natürliche Sprachausgabe.',
  },
  {
    code: 'ja-JP',
    name: 'Japanese',
    nativeName: '日本語',
    region: 'Japan',
    sampleText:
      'ソノラスタジオへようこそ。テキストを入力し、言語と音声を選択すると、自然な音声をすぐに生成して再生できます。',
  },
  {
    code: 'pt-BR',
    name: 'Portuguese (BR)',
    nativeName: 'Português',
    region: 'Brazil',
    sampleText:
      'Bem-vindo ao Sonora Studio. Digite ou cole seu texto, escolha um idioma e uma voz e gere áudio natural com reprodução imediata.',
  },
];

const VOICE_PROFILES: Array<{
  geminiVoice: GeminiVoiceName;
  label: string;
  gender: 'Female' | 'Male';
  style: string;
  defaultStylePrompt: string;
}> = [
  {
    geminiVoice: 'Kore',
    label: 'Kore',
    gender: 'Female',
    style: 'Clear, balanced, broadcast-ready',
    defaultStylePrompt: 'Clear, articulate, natural studio narrator',
  },
  {
    geminiVoice: 'Zephyr',
    label: 'Zephyr',
    gender: 'Female',
    style: 'Bright, warm, conversational',
    defaultStylePrompt: 'Warm, friendly, engaging conversational tone',
  },
  {
    geminiVoice: 'Puck',
    label: 'Puck',
    gender: 'Male',
    style: 'Upbeat, crisp, approachable',
    defaultStylePrompt: 'Upbeat, clear, approachable presenter',
  },
  {
    geminiVoice: 'Charon',
    label: 'Charon',
    gender: 'Male',
    style: 'Calm, measured, documentary',
    defaultStylePrompt: 'Calm, steady, thoughtful documentary voice',
  },
  {
    geminiVoice: 'Fenrir',
    label: 'Fenrir',
    gender: 'Male',
    style: 'Deep, resonant, authoritative',
    defaultStylePrompt: 'Confident, resonant, grounded studio voice',
  },
];

export const VOICE_CATALOG: VoiceOption[] = SUPPORTED_LANGUAGES.flatMap((lang) =>
  VOICE_PROFILES.map((profile) => ({
    id: `${lang.code.toLowerCase()}-${profile.geminiVoice.toLowerCase()}`,
    name: `${profile.label} (${lang.name})`,
    geminiVoice: profile.geminiVoice,
    language: lang.code,
    languageLabel: lang.name,
    gender: profile.gender,
    accent: lang.region,
    style: profile.style,
    defaultStylePrompt: profile.defaultStylePrompt,
  }))
);

export function findLanguage(code: string): LanguageOption | undefined {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
}

export function findVoiceForLanguage(voiceInput: string, languageCode: string): VoiceOption | undefined {
  const normalized = voiceInput.trim().toLowerCase();
  return VOICE_CATALOG.find(
    (v) =>
      v.language === languageCode &&
      (v.id.toLowerCase() === normalized ||
        v.name.toLowerCase() === normalized ||
        v.geminiVoice.toLowerCase() === normalized)
  );
}
