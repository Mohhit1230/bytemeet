/**
 * Create Subject Modal
 *
 * Modal for creating a new subject/room with GSAP animations
 */

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import gsap from 'gsap';
import { useSubjects } from '@/hooks/useSubjects';
import type { Subject } from '@/types/database';

interface CreateSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (subject: Subject) => void;
}

export function CreateSubjectModal({ isOpen, onClose, onSuccess }: CreateSubjectModalProps) {
  const { createSubject } = useSubjects();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [formErrors, setFormErrors] = useState<{ name?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && overlayRef.current && modalRef.current) {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      );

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
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (loading) return;
    if (overlayRef.current && modalRef.current) {
      const tl = gsap.timeline({
        onComplete: () => {
          onClose();
          setFormData({ name: '', description: '' });
          setFormErrors({});
          setSubmitError(null);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (formErrors[name as keyof typeof formErrors]) {
      setFormErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const validateForm = (): boolean => {
    const errors: { name?: string } = {};
    const trimmedName = formData.name.trim();

    if (!trimmedName) {
      errors.name = 'Subject name is required';
    } else if (trimmedName.length < 3) {
      errors.name = 'Subject name must be at least 3 characters';
    } else if (trimmedName.length > 100) {
      errors.name = 'Subject name cannot exceed 100 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);
      setSubmitError(null);
      const subject = await createSubject(
        formData.name.trim(),
        formData.description.trim() || undefined
      );

      setLoading(false);
      onClose();
      setFormData({ name: '', description: '' });
      setFormErrors({});
      onSuccess?.(subject);
    } catch (err: unknown) {
      setLoading(false);
      setSubmitError(err instanceof Error ? err.message : 'Failed to create subject');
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

  const trimmedLength = formData.name.trim().length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-subject-title"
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
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <div>
              <h2 id="create-subject-title" className="text-base font-bold text-white">
                Create New Subject
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Launch a study room with chat, AI tutor, video, and canvas.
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

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-5 px-6 py-5">
            {submitError && (
              <div className="flex items-center gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
                <svg className="h-4 w-4 shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{submitError}</span>
              </div>
            )}

            {/* Subject Name */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="name" className="text-xs font-semibold text-zinc-200">
                  Subject Name <span className="text-accent">*</span>
                </label>
                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    trimmedLength > 100 ? 'text-red-400' : 'text-zinc-500'
                  }`}
                >
                  {trimmedLength}/100
                </span>
              </div>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`focus:ring-accent/15 w-full rounded-xl border bg-[#07090e] px-4 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors outline-none focus:ring-2 ${
                  formErrors.name
                    ? 'border-red-500/60 focus:border-red-500'
                    : 'focus:border-accent/60 border-white/[0.09]'
                }`}
                placeholder="e.g., Data Structures & Algorithms"
                disabled={loading}
                autoFocus
              />
              {formErrors.name && (
                <p className="mt-1.5 text-xs font-medium text-red-400">{formErrors.name}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="description" className="text-xs font-semibold text-zinc-200">
                  Description
                </label>
                <span className="text-[11px] text-zinc-500">Optional</span>
              </div>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                className="focus:border-accent/60 focus:ring-accent/15 w-full resize-none rounded-xl border border-white/[0.09] bg-[#07090e] px-4 py-2.5 text-sm leading-relaxed text-white placeholder-zinc-500 transition-colors outline-none focus:ring-2"
                placeholder="Topics covered, goals, or study schedule for this room..."
                disabled={loading}
              />
            </div>

            {/* Invite Info Callout */}
            <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#111520] px-3.5 py-3">
              <div className="bg-accent/15 text-accent mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                  />
                </svg>
              </div>
              <p className="text-xs leading-relaxed text-zinc-400">
                A unique <span className="font-semibold text-zinc-200">10-character invite code</span>{' '}
                and share link will be created automatically so classmates can request to join.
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
              disabled={loading}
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
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Subject</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateSubjectModal;
