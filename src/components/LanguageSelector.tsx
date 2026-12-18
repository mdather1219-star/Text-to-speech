import { Globe } from 'lucide-react';
import type { LanguageOption } from '../types/tts';

interface LanguageSelectorProps {
  languages: LanguageOption[];
  selectedLanguage: string;
  onSelect: (languageCode: string) => void;
  disabled?: boolean;
}

export function LanguageSelector({
  languages,
  selectedLanguage,
  onSelect,
  disabled = false,
}: LanguageSelectorProps) {
  const current = languages.find((lang) => lang.code === selectedLanguage);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2">
        <label htmlFor="language-select" className="text-sm font-medium text-slate-900">
          Language
        </label>
        {current && (
          <span className="text-xs text-slate-500">
            {current.nativeName} · {current.region}
          </span>
        )}
      </div>

      <div className="relative">
        <Globe
          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <select
          id="language-select"
          value={selectedLanguage}
          onChange={(e) => onSelect(e.target.value)}
          disabled={disabled || languages.length === 0}
          className="w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60"
        >
          {languages.length === 0 ? (
            <option value="">Loading languages...</option>
          ) : (
            languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.code})
              </option>
            ))
          )}
        </select>
        <svg
          className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
}
