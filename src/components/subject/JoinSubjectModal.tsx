/**
 * Join Subject Modal Component
 *
 * Modal for joining a subject/room using an invite code
 */

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import { useJoinSubjectMutation } from '@/hooks/queries';

interface JoinSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function extractInviteCode(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (trimmed.includes('/')) {
    const segments = trimmed.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1] || '';
    return lastSegment.replace(/\s+/g, '').toUpperCase().slice(0, 10);
  }
  return trimmed.replace(/\s+/g, '').toUpperCase().slice(0, 10);
}

export function JoinSubjectModal({ isOpen, onClose, onSuccess }: JoinSubjectModalProps) {
  const joinSubjectMutation = useJoinSubjectMutation();
  const loading = joinSubjectMutation.isPending;

  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen && overlayRef.current && modalRef.current) {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      );

      if (modalRef.current) {
        gsap.fromTo(
          modalRef.current,
          {
            scale: 0.95,
            opacity: 0,
            y: 16,
          },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            duration: 0.3,
            ease: 'power3.out',
          }
        );
      }
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (loading) return;
    if (overlayRef.current && modalRef.current) {
      const tl = gsap.timeline({
        onComplete: () => {
          onClose();
          setInviteCode('');
          setError(null);
          setSuccess(false);
        },
      });

      tl.to(modalRef.current, {
        scale: 0.95,
        opacity: 0,
        y: 12,
        duration: 0.2,
        ease: 'power2.in',
      }).to(
        overlayRef.current,
        {
          opacity: 0,
          duration: 0.15,
        },
        '-=0.1'
      );
    } else {
      onClose();
    }
  }, [loading, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInviteCode(extractInviteCode(text));
        setError(null);
      }
    } catch {
      // Clipboard access blocked by browser permission; user can paste manually
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedCode = inviteCode.trim().toUpperCase();
    if (!normalizedCode || normalizedCode.length !== 10) {
      setError('Please enter a valid 10-character invite code');
      return;
    }

    try {
      setError(null);
      await joinSubjectMutation.mutateAsync(normalizedCode);

      setSuccess(true);
      closeTimerRef.current = setTimeout(() => {
        onClose();
        setInviteCode('');
        setError(null);
        setSuccess(false);
        onSuccess?.();
      }, 1100);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to join subject';
      setError(errorMessage);

      if (modalRef.current) {
        gsap.to(modalRef.current, {
          keyframes: [
            { x: -8, duration: 0.08 },
            { x: 8, duration: 0.08 },
            { x: -6, duration: 0.08 },
            { x: 6, duration: 0.08 },
            { x: 0, duration: 0.05 },
          ],
          ease: 'power2.inOut',
        });
      }
    }
  };

  if (!isOpen) return null;

  const isReady = inviteCode.length === 10;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-subject-title"
    >
      {/* Overlay */}
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={handleClose}
      />

      {/* Modal Frame */}
      <div
        ref={modalRef}
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0e111a] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] bg-[#0a0d14] px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="border-accent/25 bg-accent/12 text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
            <div>
              <h2 id="join-subject-title" className="text-base font-bold text-white">
                Join with Invite Code
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Enter a 10-character code or paste an invite link from your team.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        {success ? (
          <div className="px-6 py-10 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/12">
              <svg
                className="h-7 w-7 text-emerald-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white">Request Sent</h3>
            <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-400">
              Your join request has been delivered. You&apos;ll see the room on your dashboard once approved.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="space-y-5 px-6 py-5">
              {error && (
                <div className="flex items-center gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
                  <svg className="h-4 w-4 shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Invite Code Field */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="inviteCode" className="text-xs font-semibold text-zinc-200">
                    Invite Code <span className="text-accent">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-medium tabular-nums ${
                      isReady ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {inviteCode.length}/10 {isReady ? 'Ready' : 'characters'}
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    id="inviteCode"
                    value={inviteCode}
                    onChange={(e) => {
                      setInviteCode(extractInviteCode(e.target.value));
                      if (error) setError(null);
                    }}
                    className={`focus:ring-accent/15 w-full rounded-xl border bg-[#07090e] py-3 pr-20 pl-4 font-mono text-lg font-bold tracking-[0.22em] text-white uppercase placeholder-zinc-600 transition-colors outline-none focus:ring-2 ${
                      error
                        ? 'border-red-500/60 focus:border-red-500'
                        : 'focus:border-accent/60 border-white/[0.09]'
                    }`}
                    placeholder="DXPVZ3DEKD"
                    disabled={loading}
                    autoFocus
                    autoComplete="off"
                    spellCheck={false}
                  />

                  <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
                    {inviteCode ? (
                      <button
                        type="button"
                        onClick={() => {
                          setInviteCode('');
                          setError(null);
                        }}
                        disabled={loading}
                        className="rounded-lg border border-white/[0.08] bg-[#141926] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-[#1a2030] hover:text-white"
                      >
                        Clear
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePasteFromClipboard}
                        disabled={loading}
                        className="rounded-lg border border-white/[0.08] bg-[#141926] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-[#1a2030] hover:text-white"
                      >
                        Paste
                      </button>
                    )}
                  </div>
                </div>

                {/* 10-character progress segments */}
                <div className="mt-2.5 grid grid-cols-10 gap-1.5">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-1 rounded-full transition-colors ${
                        index < inviteCode.length
                          ? isReady
                            ? 'bg-emerald-400'
                            : 'bg-accent'
                          : 'bg-white/[0.08]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Info Callout */}
              <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#111520] px-3.5 py-3">
                <div className="bg-accent/15 text-accent mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Codes are case-insensitive. You can also paste a full ByteMeet invite link and
                  we&apos;ll extract the code for you.
                </p>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.07] bg-[#0a0d14] px-6 py-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="rounded-xl border border-white/[0.08] bg-[#141926] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#1a2030] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !isReady}
                className="bg-accent hover:bg-accent-dark inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Joining...</span>
                  </>
                ) : (
                  <span>Join Room</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default JoinSubjectModal;
