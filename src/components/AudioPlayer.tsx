import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { GeneratedClip } from '../types/tts';
import { DownloadButton } from './DownloadButton';

interface AudioPlayerProps {
  clip: GeneratedClip | null;
  isGenerating: boolean;
}

const WAVEFORM_BARS = 56;
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function AudioPlayer({ clip, isGenerating }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioError(null);
    setDuration(clip?.durationSeconds ?? 0);
    setWaveformPeaks([]);

    if (!clip) return;

    let cancelled = false;
    const controller = new AbortController();

    async function extractPeaks(audioUrl: string) {
      try {
        const res = await fetch(audioUrl, { signal: controller.signal });
        if (!res.ok) return;
        const arrayBuffer = await res.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        try {
          const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
          if (cancelled) return;
          const channelData = audioBuffer.getChannelData(0);
          const blockSize = Math.max(1, Math.floor(channelData.length / WAVEFORM_BARS));
          const peaks: number[] = [];

          for (let i = 0; i < WAVEFORM_BARS; i++) {
            const start = i * blockSize;
            const end = Math.min(channelData.length, start + blockSize);
            let maxAmp = 0;
            for (let j = start; j < end; j++) {
              const abs = Math.abs(channelData[j]);
              if (abs > maxAmp) maxAmp = abs;
            }
            peaks.push(Math.max(0.12, Math.min(1, maxAmp)));
          }

          setWaveformPeaks(peaks);
          if (Number.isFinite(audioBuffer.duration) && audioBuffer.duration > 0) {
            setDuration(audioBuffer.duration);
          }
        } finally {
          await ctx.close().catch(() => undefined);
        }
      } catch {
        // Waveform extraction is progressive enhancement; fallback bar remains active
      }
    }

    extractPeaks(clip.audioUrl);

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [clip]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !clip) return;

    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('Playback could not start. Please try again or download the WAV file.');
        setIsPlaying(false);
      }
    }
  };

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(duration) || duration <= 0) return;
    const clamped = Math.max(0, Math.min(duration, nextTime));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  if (isGenerating) {
    return (
      <section aria-label="Audio output generating" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1.5">
            <div className="h-4 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-52 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-8 w-28 bg-slate-100 rounded-lg animate-pulse" />
        </div>
        <div className="mt-5 space-y-4">
          <div className="h-14 w-full bg-slate-100 rounded-lg animate-pulse" />
          <div className="flex items-center justify-between">
            <div className="h-9 w-24 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  if (!clip) {
    return (
      <section aria-labelledby="audio-player-empty-heading" className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
          <Volume2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 id="audio-player-empty-heading" className="mt-3 text-sm font-semibold text-slate-900">
          Audio Output Ready
        </h2>
        <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Select a language and voice profile, then click Generate Speech to play, scrub, and download your WAV audio.
        </p>
      </section>
    );
  }

  const effectiveDuration = duration > 0 ? duration : clip.durationSeconds;
  const progressRatio = effectiveDuration > 0 ? Math.min(1, currentTime / effectiveDuration) : 0;
  const bars =
    waveformPeaks.length === WAVEFORM_BARS
      ? waveformPeaks
      : Array.from({ length: WAVEFORM_BARS }, (_, i) => 0.35 + ((i * 7) % 5) * 0.1);

  return (
    <section aria-labelledby="audio-player-heading" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <audio
        ref={audioRef}
        src={clip.audioUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
          }
          el.volume = isMuted ? 0 : volume;
          el.playbackRate = playbackRate;
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(effectiveDuration);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => {
          setIsPlaying(false);
          setAudioError('Audio file expired or failed to load. Please generate speech again.');
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <h2 id="audio-player-heading" className="text-base font-semibold text-slate-900">
            Generated Audio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {clip.languageLabel} · {clip.voiceName} · 24 kHz WAV ·{' '}
            <span className="font-mono tabular-nums">{formatFileSize(clip.sizeBytes)}</span>
          </p>
        </div>

        <DownloadButton audioUrl={clip.audioUrl} clipId={clip.id} />
      </div>

      {audioError && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {audioError}
        </p>
      )}

      {/* Waveform Scrub Visualization */}
      <div className="mt-5">
        <div
          className="h-14 flex items-center gap-[3px] px-2 rounded-lg bg-slate-50 border border-slate-100 cursor-pointer select-none"
          role="presentation"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            handleSeek(ratio * effectiveDuration);
          }}
        >
          {bars.map((peak, index) => {
            const barRatio = (index + 0.5) / bars.length;
            const isPlayed = barRatio <= progressRatio;
            return (
              <span
                key={index}
                className={`flex-1 rounded-full transition-colors ${
                  isPlayed ? 'bg-blue-600' : 'bg-slate-300'
                }`}
                style={{ height: `${Math.round(peak * 40)}px` }}
              />
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <label htmlFor="audio-seek-slider" className="sr-only">
            Seek audio playback position
          </label>
          <input
            id="audio-seek-slider"
            type="range"
            min={0}
            max={effectiveDuration || 1}
            step={0.05}
            value={Math.min(currentTime, effectiveDuration || 1)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-1.5 accent-blue-600 cursor-pointer"
          />
        </div>
      </div>

      {/* Transport Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
            {formatTimecode(currentTime)} / {formatTimecode(effectiveDuration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Speed selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg" role="group" aria-label="Playback speed">
            {SPEED_OPTIONS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setPlaybackRate(rate)}
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  playbackRate === rate
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Volume control */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <label htmlFor="audio-volume-slider" className="sr-only">
              Volume
            </label>
            <input
              id="audio-volume-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              className="w-20 h-1.5 accent-blue-600 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
