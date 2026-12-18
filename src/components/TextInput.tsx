import { RotateCcw, Sparkles } from 'lucide-react';

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onLoadSample: () => void;
  maxLength: number;
  disabled?: boolean;
  languageName: string;
}

export function TextInput({
  value,
  onChange,
  onClear,
  onLoadSample,
  maxLength,
  disabled = false,
  languageName,
}: TextInputProps) {
  const charCount = value.length;
  const trimmed = value.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const isOverLimit = charCount > maxLength;
  const isNearLimit = !isOverLimit && charCount >= Math.floor(maxLength * 0.85);
  const estimatedSeconds = wordCount > 0 ? Math.max(1, Math.round((wordCount / 145) * 60)) : 0;

  return (
    <section aria-labelledby="script-editor-heading" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 id="script-editor-heading" className="text-base font-semibold text-slate-900">
            Script Input
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter or paste written text to convert into speech
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>Insert {languageName} sample</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={disabled || charCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="tts-text-input" className="sr-only">
          Text to convert to speech
        </label>
        <textarea
          id="tts-text-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          rows={8}
          placeholder="Type or paste your text here..."
          aria-invalid={isOverLimit}
          aria-describedby="tts-text-metrics"
          className={`w-full resize-y min-h-[210px] rounded-lg border bg-slate-50/60 px-4 py-3.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
            isOverLimit
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
          } disabled:opacity-60`}
        />
      </div>

      <div
        id="tts-text-metrics"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
      >
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span
            className={
              isOverLimit
                ? 'text-red-600 font-semibold'
                : isNearLimit
                  ? 'text-amber-600 font-medium'
                  : 'text-slate-700 font-medium'
            }
          >
            {charCount.toLocaleString()} / {maxLength.toLocaleString()} chars
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}</span>
          {estimatedSeconds > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>~{estimatedSeconds}s est.</span>
            </>
          )}
        </div>

        {isOverLimit ? (
          <span className="text-red-600 font-medium">
            Exceeds limit by {(charCount - maxLength).toLocaleString()} characters
          </span>
        ) : (
          <span>Maximum {maxLength.toLocaleString()} characters per request</span>
        )}
      </div>
    </section>
  );
}
