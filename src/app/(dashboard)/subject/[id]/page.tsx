'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { RoomLayout } from '@/components/room/RoomLayout';
import { WorkspaceLoader } from '@/components/ui/WorkspaceLoader';
import { useSubjects } from '@/hooks/useSubjects';
import type { Subject } from '@/types/database';

export default function SubjectRoomPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = params.id as string;
  const { getSubject } = useSubjects();

  const [subject, setSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSubject = async () => {
      try {
        setLoading(true);
        const data = await getSubject(subjectId);
        
        if (data) {
          setSubject(data);
        } else {
          router.push('/dashboard');
        }
      } catch (err: any) {
        console.error('Fetch subject error:', err);
        
        if (err.message?.includes('Access denied') || err.message?.includes('not found')) {
          router.push('/dashboard');
        } else {
          setError(err.message || 'Failed to load subject');
        }
      } finally {
        setLoading(false);
      }
    };

    if (subjectId) {
      fetchSubject();
    }
  }, [subjectId, router, getSubject]);

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="bg-room-canvas flex h-screen overflow-hidden text-zinc-100">
          {/* Desktop Sidebar Skeleton */}
          <aside className="hidden w-[228px] shrink-0 flex-col border-r border-white/[0.06] bg-black md:flex">
            <div className="flex h-14 items-center border-b border-white/[0.06] px-4">
              <div className="h-5 w-28 animate-pulse rounded-md bg-white/[0.07]" />
            </div>
            <div className="flex-1 space-y-2 px-3 py-4">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                >
                  <div className="h-8 w-8 animate-pulse rounded-lg bg-white/[0.06]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-20 animate-pulse rounded bg-white/[0.08]" />
                    <div className="h-2.5 w-14 animate-pulse rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-white/[0.06] p-3">
              <div className="h-14 animate-pulse rounded-xl bg-[#08080b]" />
              <div className="h-9 animate-pulse rounded-xl bg-white/[0.03]" />
            </div>
          </aside>

          {/* Main Room Column Skeleton */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="bg-room-sidebar flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-4 md:px-6">
              <div className="flex items-center gap-3">
                <span className="bg-accent/70 h-2 w-2 rounded-full" />
                <div className="h-4 w-24 animate-pulse rounded bg-white/[0.08]" />
                <div className="h-6 w-32 animate-pulse rounded-lg bg-white/[0.05]" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-8 w-20 animate-pulse rounded-lg bg-white/[0.06]" />
                <div className="h-8 w-8 animate-pulse rounded-full bg-white/[0.07]" />
              </div>
            </header>

            <div className="flex flex-1 p-2 sm:p-3">
              <div className="bg-room-surface flex flex-1 items-center justify-center rounded-2xl border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
                <WorkspaceLoader
                  fullScreen={false}
                  title="Opening study room"
                  subtitle="Syncing chat, AI tutor, and shared canvas..."
                />
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !subject) {
    return (
      <ProtectedRoute>
        <div className="bg-room-canvas flex min-h-screen items-center justify-center px-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.09] bg-[#0d111a] p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/12">
              <svg
                className="h-6 w-6 text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-white">Failed to Load Subject</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {error || 'Subject not found'}
            </p>
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-accent hover:bg-accent-dark mt-5 w-full rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <RoomLayout subject={subject} />
    </ProtectedRoute>
  );
}
