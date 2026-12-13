/**
 * Invite Modal Component
 *
 * Clean dark modal for sharing room invite code and join link
 */

'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  inviteCode: string;
  subjectName: string;
}

export function InviteModal({ isOpen, onClose, inviteCode, subjectName }: InviteModalProps) {
  const [copiedTarget, setCopiedTarget] = useState<'code' | 'link' | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inviteLink =
    typeof window !== 'undefined' && inviteCode
      ? `${window.location.origin}/join/${inviteCode}`
      : '';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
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
      gsap.fromTo(
        modalRef.current,
        { scale: 0.95, opacity: 0, y: 14 },
        { scale: 1, opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }
      );
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (overlayRef.current && modalRef.current) {
      gsap.to(modalRef.current, { scale: 0.95, opacity: 0, y: 10, duration: 0.2 });
      gsap.to(overlayRef.current, {
        opacity: 0,
        duration: 0.15,
        onComplete: () => {
          setCopiedTarget(null);
          onClose();
        },
      });
    } else {
      setCopiedTarget(null);
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const handleCopy = async (target: 'code' | 'link', text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedTarget(null), 2500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
    >
      {/* Backdrop */}
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={handleClose}
      />

      {/* Modal Frame */}
      <div
        ref={modalRef}
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/1 bg-[#0e111a] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/7 bg-[#0a0d14] px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="border-accent/25 bg-accent/12 text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 id="invite-modal-title" className="text-base font-bold text-white">
                Invite Members
              </h2>
              <p className="mt-0.5 truncate text-xs text-zinc-400">
                Share access to <span className="font-medium text-zinc-200">{subjectName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            aria-label="Close invite modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          {/* Invite Code */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">Invite Code</label>
              <span className="text-[11px] text-zinc-500">10 characters</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#07090e] p-1.5 pl-4">
              <code className="text-accent flex-1 truncate font-mono text-lg font-bold tracking-[0.22em]">
                {inviteCode || '----------'}
              </code>
              <button
                type="button"
                onClick={() => handleCopy('code', inviteCode)}
                disabled={!inviteCode}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                  copiedTarget === 'code'
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/[0.08] bg-[#141926] text-zinc-200 hover:border-white/[0.16] hover:bg-[#1a2030] hover:text-white'
                }`}
              >
                {copiedTarget === 'code' ? (
                  <>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Direct Invite Link */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">Direct Invite Link</label>
              <span className="text-[11px] text-zinc-500">One-click join URL</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#07090e] p-1.5 pl-3.5">
              <p className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-300">
                {inviteLink || `/join/${inviteCode}`}
              </p>
              <button
                type="button"
                onClick={() => handleCopy('link', inviteLink)}
                disabled={!inviteLink}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                  copiedTarget === 'link'
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/[0.08] bg-[#141926] text-zinc-200 hover:border-white/[0.16] hover:bg-[#1a2030] hover:text-white'
                }`}
              >
                {copiedTarget === 'link' ? (
                  <>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                      />
                    </svg>
                    <span>Copy Link</span>
                  </>
                )}
              </button>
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
              People using this code or link can submit a join request for this room. You can
              regenerate the code anytime in <span className="font-semibold text-zinc-200">Room Settings</span>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.07] bg-[#0a0d14] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-white/[0.08] bg-[#141926] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#1a2030]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => handleCopy('link', inviteLink)}
            disabled={!inviteLink}
            className="bg-accent hover:bg-accent-dark inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-40"
          >
            {copiedTarget === 'link' ? 'Invite Link Copied!' : 'Copy Invite Link'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default InviteModal;
