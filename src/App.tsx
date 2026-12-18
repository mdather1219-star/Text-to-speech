import { Clock, Play, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiReferenceSection } from './components/ApiReferenceSection';
import { AudioPlayer } from './components/AudioPlayer';
import { DownloadButton } from './components/DownloadButton';
import { ErrorMessage } from './components/ErrorMessage';
import { GenerateButton } from './components/GenerateButton';
import { LanguageSelector } from './components/LanguageSelector';
import { TextInput } from './components/TextInput';
import { VoiceSelector } from './components/VoiceSelector';
import { ApiClientError, fetchVoicesCatalog, generateSpeech } from './services/ttsApi';
import type {
  AppErrorState,
  GeneratedClip,
  LanguageOption,
  VoiceOption,
} from './types/tts';

const DEFAULT_MAX_CHARS = 3000;

function mapErrorTitle(statusCode?: number): string {
  switch (statusCode) {
    case 400:
      return 'Invalid Request';
    case 401:
      return 'Authentication Error';
    case 403:
      return 'Access Denied';
    case 404:
      return 'Resource Not Found';
    case 429:
      return 'Rate Limit Reached';
    case 503:
      return 'Service Unavailable';
    case 500:
      return 'Server Error';
    default:
      return 'Connection Error';
  }
}

export default function App() {
  const [languages, setLanguages] = useState<LanguageOption[]>([]);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [maxTextLength, setMaxTextLength] = useState<number>(DEFAULT_MAX_CHARS);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(true);

  const [text, setText] = useState<string>(
    'Welcome to Sonora Studio. Enter any passage here, choose a language and voice profile, and synthesize natural speech with instant playback and WAV download.'
  );
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en-US');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('en-us-kore');
  const [speakingStyle, setSpeakingStyle] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<AppErrorState | null>(null);
  const [activeClip, setActiveClip] = useState<GeneratedClip | null>(null);
  const [history, setHistory] = useState<GeneratedClip[]>([]);

  const loadCatalog = useCallback(async () => {
    setIsCatalogLoading(true);
    try {
      const catalog = await fetchVoicesCatalog();
      setLanguages(catalog.languages);
      setVoices(catalog.voices);
      if (catalog.maxTextLength) {
        setMaxTextLength(catalog.maxTextLength);
      }

      if (catalog.languages.length > 0) {
        const defaultLang =
          catalog.languages.find((l) => l.code === 'en-US')?.code ?? catalog.languages[0].code;
        setSelectedLanguage((prev) =>
          catalog.languages.some((l) => l.code === prev) ? prev : defaultLang
        );
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({
          statusCode: err.statusCode,
          title: mapErrorTitle(err.statusCode),
          message: err.message,
        });
      } else {
        setError({
          title: 'Failed to Load Voices',
          message: 'Could not retrieve supported languages and voices from the server.',
        });
      }
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const voicesForLanguage = useMemo(
    () => voices.filter((v) => v.language === selectedLanguage),
    [voices, selectedLanguage]
  );

  const currentLanguageObj = useMemo(
    () => languages.find((l) => l.code === selectedLanguage),
    [languages, selectedLanguage]
  );

  // Keep selectedVoiceId synchronized when language changes
  useEffect(() => {
    if (voicesForLanguage.length === 0) return;
    const stillValid = voicesForLanguage.some((v) => v.id === selectedVoiceId);
    if (!stillValid) {
      setSelectedVoiceId(voicesForLanguage[0].id);
    }
  }, [voicesForLanguage, selectedVoiceId]);

  const handleLanguageChange = (nextLanguage: string) => {
    setSelectedLanguage(nextLanguage);
    setError(null);
    const matching = voices.filter((v) => v.language === nextLanguage);
    if (matching.length > 0) {
      setSelectedVoiceId(matching[0].id);
    }
  };

  const handleLoadSample = () => {
    setError(null);
    if (currentLanguageObj?.sampleText) {
      setText(currentLanguageObj.sampleText);
    }
  };

  const handleClear = () => {
    setText('');
    setError(null);
  };

  const handleNewScript = () => {
    setText('');
    setSpeakingStyle('');
    setError(null);
    const editor = document.getElementById('tts-text-input');
    editor?.focus();
  };

  const handleGenerate = async () => {
    setError(null);

    const trimmed = text.trim();
    if (!trimmed) {
      setError({
        statusCode: 400,
        title: 'Empty Text',
        message: 'Please enter or paste some text before generating speech.',
      });
      return;
    }

    if (trimmed.length > maxTextLength) {
      setError({
        statusCode: 400,
        title: 'Character Limit Exceeded',
        message: `Your text is ${trimmed.length.toLocaleString()} characters long. Please shorten it to ${maxTextLength.toLocaleString()} characters or fewer.`,
      });
      return;
    }

    if (!selectedLanguage || !selectedVoiceId) {
      setError({
        statusCode: 400,
        title: 'Selection Required',
        message: 'Please select a language and voice profile before generating speech.',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateSpeech({
        text: trimmed,
        language: selectedLanguage,
        voice: selectedVoiceId,
        style: speakingStyle.trim() || undefined,
      });

      const clip: GeneratedClip = {
        id: result.id,
        audioUrl: result.audioUrl,
        textPreview: trimmed.length > 90 ? `${trimmed.slice(0, 90)}...` : trimmed,
        language: result.language,
        languageLabel: currentLanguageObj?.name ?? result.language,
        voiceName: result.voice.name,
        gender: result.voice.gender,
        durationSeconds: result.durationSeconds,
        sizeBytes: result.sizeBytes,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setActiveClip(clip);
      setHistory((prev) => [clip, ...prev].slice(0, 8));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({
          statusCode: err.statusCode,
          title: mapErrorTitle(err.statusCode),
          message: err.message,
        });
      } else {
        setError({
          title: 'Synthesis Failed',
          message: 'An unexpected error occurred while generating speech.',
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#workspace"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sonora Studio
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#workspace"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Studio
            </a>
            <a
              href="#voices"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Voices
            </a>
            <a
              href="#api-reference"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              API Reference
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewScript}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              New Script
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="workspace" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page Heading */}
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Text-to-Speech Studio
          </h1>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Convert written text into natural speech across multiple languages and voices, then play, scrub, or download the generated WAV audio.
          </p>
        </div>

        {/* Workspace 2-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column: Script Input, Error Banner, Audio Player, Session History */}
          <div className="lg:col-span-7 space-y-6">
            <TextInput
              value={text}
              onChange={(val) => {
                setText(val);
                if (error) setError(null);
              }}
              onClear={handleClear}
              onLoadSample={handleLoadSample}
              maxLength={maxTextLength}
              disabled={isGenerating}
              languageName={currentLanguageObj?.name ?? 'Sample'}
            />

            <ErrorMessage error={error} onDismiss={() => setError(null)} />

            <AudioPlayer clip={activeClip} isGenerating={isGenerating} />

            {/* Session Clips History */}
            <section aria-labelledby="session-clips-heading" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 id="session-clips-heading" className="text-sm font-semibold text-slate-900">
                    Session Clips
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Temporary clips expire automatically after 15 minutes
                  </p>
                </div>

                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear List</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Generated audio clips from this session will appear here for quick replay and download.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 mt-2">
                  {history.map((item) => {
                    const isCurrent = activeClip?.id === item.id;
                    return (
                      <li
                        key={item.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {item.textPreview}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                            <span className="font-sans">{item.languageLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{item.voiceName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.durationSeconds.toFixed(1)}s</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-sans">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {item.createdAt}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveClip(item)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                              isCurrent
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Play className="w-3 h-3" aria-hidden="true" />
                            <span>{isCurrent ? 'Loaded' : 'Load'}</span>
                          </button>
                          <DownloadButton audioUrl={item.audioUrl} clipId={item.id} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Configuration Rail */}
          <aside aria-label="Voice configuration" className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 lg:sticky lg:top-24">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Voice Configuration</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose the spoken language, voice persona, and delivery tone
              </p>
            </div>

            {isCatalogLoading ? (
              <div className="space-y-4">
                <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-48 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            ) : (
              <>
                <LanguageSelector
                  languages={languages}
                  selectedLanguage={selectedLanguage}
                  onSelect={handleLanguageChange}
                  disabled={isGenerating}
                />

                <VoiceSelector
                  voices={voicesForLanguage}
                  selectedVoiceId={selectedVoiceId}
                  onSelect={(id) => {
                    setSelectedVoiceId(id);
                    if (error) setError(null);
                  }}
                  speakingStyle={speakingStyle}
                  onStyleChange={setSpeakingStyle}
                  disabled={isGenerating}
                />

                <div className="pt-2">
                  <GenerateButton
                    onClick={handleGenerate}
                    isLoading={isGenerating}
                    disabled={
                      isCatalogLoading ||
                      text.trim().length === 0 ||
                      text.length > maxTextLength ||
                      !selectedVoiceId
                    }
                  />
                </div>
              </>
            )}
          </aside>
        </div>

        <ApiReferenceSection
          languages={languages}
          voices={voices}
          selectedLanguage={selectedLanguage}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Sonora Studio · React, Express &amp; Neural Speech Synthesis</span>
          <span>Temporary audio files are automatically purged after 15 minutes</span>
        </div>
      </footer>
    </div>
  );
}
