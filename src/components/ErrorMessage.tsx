import { AlertCircle, X } from 'lucide-react';
import type { AppErrorState } from '../types/tts';

interface ErrorMessageProps {
  error: AppErrorState | null;
  onDismiss: () => void;
}

export function ErrorMessage({ error, onDismiss }: ErrorMessageProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-red-900">
            {error.title}
            {error.statusCode ? ` (HTTP ${error.statusCode})` : ''}
          </p>
          <p className="text-sm text-red-800 mt-0.5 leading-snug">{error.message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error message"
        className="p-1.5 rounded-lg text-red-700 hover:bg-red-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
