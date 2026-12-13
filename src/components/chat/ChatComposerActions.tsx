'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { ParsedAttachment } from '@/lib/chatMedia';

const EMOJI_CATEGORIES: { label: string; emojis: string[] }[] = [
  {
    label: 'Smileys',
    emojis: [
      '😀', '😂', '🥹', '😊', '😍', '🤩', '😎', '🤔',
      '😮', '😢', '😭', '😡', '🥳', '🤯', '😴', '🙏',
      '👍', '👎', '👏', '🔥', '💯', '✨', '❤️', '🎉',
    ],
  },
  {
    label: 'Study & Work',
    emojis: [
      '📚', '📖', '📝', '✏️', '💡', '🧠', '💻', '🖥️',
      '⌨️', '📎', '📌', '📊', '📈', '✅', '❌', '⚠️',
      '⏳', '🎯', '🚀', '🔍', '💬', '🎧', '🎙️', '☕',
    ],
  },
];

interface EmojiPickerButtonProps {
  onSelect: (emoji: string) => void;
  disabled?: boolean;
}

export function EmojiPickerButton({ onSelect, disabled }: EmojiPickerButtonProps) {
  const [open, setOpen] = useState(false);
  const [tabIdx, setTabIdx] = useState(0);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={pickerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-45 ${
          open
            ? 'bg-accent/15 text-accent'
            : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
        }`}
        title="Insert emoji"
      >
        <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute bottom-12 left-0 z-40 w-68 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0e111a] shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
          <div className="flex items-center gap-1 border-b border-white/[0.07] bg-[#0a0d14] px-2.5 py-2">
            {EMOJI_CATEGORIES.map((cat, idx) => (
              <button
                key={cat.label}
                type="button"
                onClick={() => setTabIdx(idx)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  tabIdx === idx
                    ? 'bg-[#171d2c] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-8 gap-1 p-2.5">
            {EMOJI_CATEGORIES[tabIdx].emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onSelect(emoji);
                  setOpen(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-transform hover:scale-110 hover:bg-white/[0.07]"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface VoiceRecorderControlsProps {
  onRecorded: (file: File, durationSec: number) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  onRecordingStateChange?: (recording: boolean) => void;
}

export function VoiceRecorderButton({
  onRecorded,
  onError,
  disabled,
  onRecordingStateChange,
}: VoiceRecorderControlsProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);
  const cancelledRef = useRef(false);

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanup();
    };
  }, []);

  const startRecording = async () => {
    if (disabled || isRecording) return;

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError?.('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      cancelledRef.current = false;
      elapsedRef.current = 0;
      setElapsed(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, elapsedRef.current);
        const type = recorder.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunksRef.current, { type });
        const wasCancelled = cancelledRef.current;

        cleanup();
        setIsRecording(false);
        onRecordingStateChange?.(false);

        if (!wasCancelled && blob.size > 0) {
          const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type });
          onRecorded(file, finalDuration);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      onRecordingStateChange?.(true);

      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);
    } catch {
      cleanup();
      onRecordingStateChange?.(false);
      onError?.('Microphone permission denied or unavailable.');
    }
  };

  const stopAndSend = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelledRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanup();
      setIsRecording(false);
      onRecordingStateChange?.(false);
    }
  };

  if (isRecording) {
    return (
      <div className="flex flex-1 items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
          <span className="font-mono text-xs font-semibold text-white tabular-nums">
            {formatDuration(elapsed)}
          </span>
          <span className="hidden text-xs text-zinc-400 sm:inline">Recording voice note...</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cancelRecording}
            className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#141926] px-2.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/15"
            title="Discard voice note"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            <span>Cancel</span>
          </button>

          <button
            type="button"
            onClick={stopAndSend}
            className="bg-accent hover:bg-accent-dark flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white transition-colors"
            title="Send voice note"
          >
            <span>Send</span>
            <svg className="h-3.5 w-3.5 rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startRecording}
      disabled={disabled}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-45"
      title="Record voice note"
    >
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
        />
      </svg>
    </button>
  );
}

export function PendingTimerIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-label="Uploading"
    >
      <circle cx="12" cy="13" r="8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4l2.5 1.5M9.5 3h5" />
    </svg>
  );
}

export function ChatAttachmentView({ attachment }: { attachment: ParsedAttachment }) {
  if (attachment.kind === 'voice' && attachment.url) {
    return (
      <div className="mb-1.5 flex flex-col gap-1.5 rounded-xl border border-white/[0.08] bg-[#0a0c12] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
            <span className="bg-accent h-2 w-2 rounded-full" />
            Voice Note
          </span>
          {attachment.durationSec ? (
            <span className="font-mono text-[10px] text-zinc-400">
              {formatDuration(attachment.durationSec)}
            </span>
          ) : null}
        </div>
        <audio
          controls
          preload="metadata"
          src={attachment.url}
          className="h-8 w-56 max-w-full sm:w-64"
        />
      </div>
    );
  }

  if (attachment.kind === 'image' && attachment.url) {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-1.5 block overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c12]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.url}
          alt={attachment.name}
          className="max-h-64 w-full object-cover"
        />
      </a>
    );
  }

  if (attachment.kind === 'video' && attachment.url) {
    return (
      <div className="mb-1.5 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c12]">
        <video
          controls
          preload="metadata"
          src={attachment.url}
          className="max-h-64 w-full"
        />
      </div>
    );
  }

  const ext = attachment.name.includes('.')
    ? attachment.name.split('.').pop()?.toUpperCase().slice(0, 4) || 'FILE'
    : 'FILE';

  const cardInner = (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0a0c12] px-3 py-2.5 transition-colors hover:border-white/[0.16]">
      <div className="bg-accent/15 text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold">
        {ext}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-white">{attachment.name}</p>
        <p className="text-[11px] text-zinc-500">
          {attachment.size || 'Attachment'}
        </p>
      </div>
      {attachment.url && (
        <svg className="h-4 w-4 shrink-0 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
      )}
    </div>
  );

  if (attachment.url) {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-1.5 block max-w-xs"
      >
        {cardInner}
      </a>
    );
  }

  return <div className="mb-1.5 max-w-xs">{cardInner}</div>;
}
