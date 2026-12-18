import { Check } from 'lucide-react';
import type { VoiceOption } from '../types/tts';

interface VoiceSelectorProps {
  voices: VoiceOption[];
  selectedVoiceId: string;
  onSelect: (voiceId: string) => void;
  speakingStyle: string;
  onStyleChange: (style: string) => void;
  disabled?: boolean;
}

export function VoiceSelector({
  voices,
  selectedVoiceId,
  onSelect,
  speakingStyle,
  onStyleChange,
  disabled = false,
}: VoiceSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-sm font-medium text-slate-900">Voice Profile</span>
          <span className="text-xs text-slate-500 tabular-nums">
            {voices.length} {voices.length === 1 ? 'voice' : 'voices'} available
          </span>
        </div>

        {voices.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
            Select a language to view available voices.
          </div>
        ) : (
          <div role="radiogroup" aria-label="Voice selection" className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-white">
            {voices.map((voice) => {
              const isSelected = voice.id === selectedVoiceId;
              return (
                <button
                  key={voice.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelect(voice.id)}
                  disabled={disabled}
                  className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 disabled:opacity-60 ${
                    isSelected
                      ? 'bg-blue-50/70 text-slate-900'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {voice.geminiVoice}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                        {voice.gender}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500 truncate">{voice.accent}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{voice.style}</p>
                  </div>

                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="speaking-style-input" className="text-sm font-medium text-slate-900">
            Delivery Style
          </label>
          <span className="text-xs text-slate-500">Optional</span>
        </div>
        <input
          id="speaking-style-input"
          type="text"
          value={speakingStyle}
          maxLength={120}
          disabled={disabled}
          onChange={(e) => onStyleChange(e.target.value)}
          placeholder="e.g. Calm documentary narrator, warm news anchor"
          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60"
        />
      </div>
    </div>
  );
}
