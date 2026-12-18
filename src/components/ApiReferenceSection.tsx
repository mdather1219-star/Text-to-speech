import { useState } from 'react';
import type { LanguageOption, VoiceOption } from '../types/tts';

interface ApiReferenceSectionProps {
  languages: LanguageOption[];
  voices: VoiceOption[];
  selectedLanguage: string;
}

export function ApiReferenceSection({
  languages,
  voices,
  selectedLanguage,
}: ApiReferenceSectionProps) {
  const [filterLang, setFilterLang] = useState<string>('selected');

  const displayedVoices =
    filterLang === 'all'
      ? voices
      : voices.filter((v) => v.language === selectedLanguage);

  return (
    <div className="mt-12 space-y-10 border-t border-slate-200 pt-10">
      {/* Voice Catalog Directory */}
      <section id="voices" aria-labelledby="voice-directory-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="voice-directory-heading" className="text-xl font-semibold text-slate-900">
              Voice Directory
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Live voice inventory returned by <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET /api/voices</code>
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setFilterLang('selected')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterLang === 'selected'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active Language
            </button>
            <button
              type="button"
              onClick={() => setFilterLang('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterLang === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Languages ({languages.length})
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Voice</th>
                  <th className="py-3 px-4">Voice ID</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Gender</th>
                  <th className="py-3 px-4">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedVoices.map((voice) => (
                  <tr key={voice.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {voice.geminiVoice}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {voice.id}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {voice.languageLabel} <span className="font-mono text-xs text-slate-400">({voice.language})</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{voice.gender}</td>
                    <td className="py-2.5 px-4 text-slate-600">{voice.style}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* REST API Reference */}
      <section id="api-reference" aria-labelledby="api-reference-heading" className="space-y-4">
        <div>
          <h2 id="api-reference-heading" className="text-xl font-semibold text-slate-900">
            Backend REST API
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Express.js endpoints powering validation, rate limiting, and speech synthesis
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-blue-700">POST /api/tts</span>
              <span className="text-xs text-slate-500">Returns HTTP 201 on synthesis</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Validates text length, language support, voice ownership, and JSON Content-Type before synthesizing WAV audio server-side.
            </p>
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-slate-500">Request Body</p>
              <pre className="rounded-lg bg-slate-900 text-slate-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
{`{
  "text": "Hello, welcome to the Text-to-Speech application.",
  "language": "en-US",
  "voice": "en-us-kore"
}`}
              </pre>
              <p className="text-[11px] font-medium text-slate-500 pt-1">Response (201 Created)</p>
              <pre className="rounded-lg bg-slate-900 text-slate-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
{`{
  "success": true,
  "audioUrl": "/audio/3c9b7f1a-4b2e-4f90-8c1a-9f12c0a81b3e.wav",
  "format": "wav",
  "durationSeconds": 3.42
}`}
              </pre>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-900">GET /api/voices</span>
              <span className="text-xs text-slate-500">Returns HTTP 200</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Provides supported languages and available voice profiles, with optional <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">?language=en-US</code> filtering.
            </p>
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-slate-500">Response (200 OK)</p>
              <pre className="rounded-lg bg-slate-900 text-slate-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
{`{
  "success": true,
  "maxTextLength": 3000,
  "voices": [
    {
      "id": "en-us-kore",
      "name": "Kore (English (US))",
      "language": "en-US",
      "gender": "Female"
    }
  ]
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
