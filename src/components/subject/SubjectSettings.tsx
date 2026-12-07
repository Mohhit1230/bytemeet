/**
 * Subject Settings Modal
 *
 * Modal for editing subject settings (owner only)
 */

'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import {
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
  useRegenerateCodeMutation,
} from '@/hooks/queries';
import type { Subject } from '@/types/database';

interface SubjectSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  subject: Subject & { inviteCode?: string };
  onUpdate?: (subject: Subject) => void;
}

export function SubjectSettings({ isOpen, onClose, subject, onUpdate }: SubjectSettingsProps) {
  const updateSubjectMutation = useUpdateSubjectMutation();
  const deleteSubjectMutation = useDeleteSubjectMutation();
  const regenerateCodeMutation = useRegenerateCodeMutation();
  const loading =
    updateSubjectMutation.isPending ||
    deleteSubjectMutation.isPending ||
    regenerateCodeMutation.isPending;

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const currentName = nameDraft ?? subject?.name ?? '';
  const currentDescription = descriptionDraft ?? subject?.description ?? '';
  const inviteCode = subject?.inviteCode || subject?.invite_code || '';

  useEffect(() => {
    if (isOpen && overlayRef.current && modalRef.current) {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25 });
      gsap.fromTo(
        modalRef.current,
        { scale: 0.95, opacity: 0, y: 14 },
        { scale: 1, opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }
      );
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (loading) return;
    if (overlayRef.current && modalRef.current) {
      gsap.to(modalRef.current, { scale: 0.95, opacity: 0, y: 10, duration: 0.2 });
      gsap.to(overlayRef.current, {
        opacity: 0,
        duration: 0.15,
        onComplete: () => {
          setNameDraft(null);
          setDescriptionDraft(null);
          setShowDeleteConfirm(false);
          setCodeCopied(false);
          onClose();
        },
      });
    } else {
      onClose();
    }
  }, [loading, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const handleUpdate = async () => {
    if (!currentName.trim()) return;
    try {
      const updated = await updateSubjectMutation.mutateAsync({
        id: subject.id,
        data: { name: currentName.trim(), description: currentDescription.trim() },
      });
      setNameDraft(null);
      setDescriptionDraft(null);
      onUpdate?.(updated);
      handleClose();
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  const handleRegenerateCode = async () => {
    try {
      const updated = await regenerateCodeMutation.mutateAsync(subject.id);
      onUpdate?.(updated);
      setCodeCopied(false);
    } catch (err) {
      console.error('Regenerate code error:', err);
    }
  };

  const handleCopyCode = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 3000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSubjectMutation.mutateAsync(subject.id);
      handleClose();
      window.location.href = '/dashboard';
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-settings-title"
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={handleClose}
      />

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
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h2 id="subject-settings-title" className="text-base font-bold text-white">
                Room Settings
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Edit room details, invite code, or manage deletion.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            aria-label="Close settings modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          {/* Name */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-200">Room Name</label>
            <input
              type="text"
              value={currentName}
              onChange={(e) => setNameDraft(e.target.value)}
              disabled={loading}
              className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.09] bg-[#07090e] px-4 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors outline-none focus:ring-2"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-200">Description</label>
            <textarea
              value={currentDescription}
              onChange={(e) => setDescriptionDraft(e.target.value)}
              rows={3}
              disabled={loading}
              className="focus:border-accent/60 focus:ring-accent/15 w-full resize-none rounded-xl border border-white/[0.09] bg-[#07090e] px-4 py-2.5 text-sm leading-relaxed text-white placeholder-zinc-500 transition-colors outline-none focus:ring-2"
            />
          </div>

          {/* Invite Code */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111520] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">Invite Code</span>
              <span className="text-[11px] text-zinc-400">Share with classmates</span>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-accent flex-1 rounded-xl border border-white/[0.08] bg-[#07090e] px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.18em]">
                {inviteCode || '----------'}
              </code>
              <button
                type="button"
                onClick={handleCopyCode}
                disabled={loading || !inviteCode}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  codeCopied
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/[0.08] bg-[#141926] text-zinc-200 hover:border-white/[0.16] hover:bg-[#1a2030]'
                }`}
                title="Copy invite code"
              >
                {codeCopied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleRegenerateCode}
                disabled={loading}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141926] text-zinc-300 transition-colors hover:border-white/[0.16] hover:bg-[#1a2030] hover:text-white disabled:opacity-50"
                title="Regenerate invite code"
              >
                <svg
                  className={`h-4 w-4 ${regenerateCodeMutation.isPending ? 'animate-spin' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="rounded-xl border border-red-500/25 bg-red-500/[0.05] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-red-400">Danger Zone</h3>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Permanently delete this room and its messages.
                </p>
              </div>
              {!showDeleteConfirm && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
                >
                  Delete Room
                </button>
              )}
            </div>

            {showDeleteConfirm && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-red-500/20 pt-3">
                <p className="text-xs text-zinc-300">Are you sure? This cannot be undone.</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="rounded-lg border border-white/[0.08] bg-[#141926] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.07] bg-[#0a0d14] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-xl border border-white/[0.08] bg-[#141926] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#1a2030] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={loading || !currentName.trim()}
            className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SubjectSettings;
