import { Download } from 'lucide-react';
import { getAudioDownloadUrl } from '../services/ttsApi';

interface DownloadButtonProps {
  audioUrl: string;
  clipId: string;
  disabled?: boolean;
}

export function DownloadButton({ audioUrl, clipId, disabled = false }: DownloadButtonProps) {
  const href = getAudioDownloadUrl(audioUrl);
  const filename = `sonora-speech-${clipId.slice(0, 8)}.wav`;

  return (
    <a
      href={disabled ? undefined : href}
      download={filename}
      aria-disabled={disabled}
      onClick={(e) => {
        if (disabled) e.preventDefault();
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 hover:border-slate-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
      <span>Download WAV</span>
    </a>
  );
}
