/**
 * Subject Card Component
 *
 * Clean, dark obsidian workspace card for each subject/room.
 */

'use client';

import React, { useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { UserAvatar, UserAvatarGroup } from '@/components/ui/UserAvatar';
import type { Subject, SubjectMember } from '@/types/database';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';

type SubjectCardData = Subject & {
  role?: string;
  status?: string;
  myRole?: string;
  myStatus?: string;
  inviteCode?: string;
  memberCount?: number;
  owner?: {
    id?: string;
    username?: string;
    avatarUrl?: string;
  };
  members?: SubjectMember[];
};

interface SubjectCardProps {
  subject: SubjectCardData;
  delay?: number;
}

export function SubjectCard({ subject, delay = 0 }: SubjectCardProps) {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const { success } = useToast();
  const { user } = useAuth();

  const role = subject.myRole || subject.role || '';
  const status = subject.myStatus || subject.status || '';
  const isOwner = role.toUpperCase() === 'OWNER';
  const inviteCode = subject.inviteCode || subject.invite_code || '';
  const memberCount = subject.memberCount ?? subject.members?.length ?? 1;

  useEffect(() => {
    if (!cardRef.current) return;

    gsap.fromTo(
      cardRef.current,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, delay, ease: 'power3.out' }
    );
  }, [delay]);

  const handleClick = () => {
    router.push(`/subject/${subject.id}`);
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inviteCode) return;

    const ownerName = isOwner ? user?.username : subject.owner?.username;
    const link = ownerName
      ? `${window.location.origin}/${ownerName}/${encodeURIComponent(subject.name)}/${inviteCode}`
      : `${window.location.origin}/join/${inviteCode}`;

    navigator.clipboard.writeText(link);
    success('Copied', 'Invite link copied to clipboard');
  };

  const renderBadge = () => {
    if (status.toUpperCase() === 'PENDING') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Pending
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
          isOwner
            ? 'border-accent/30 bg-accent/12 text-accent'
            : 'border-white/8 bg-white/4 text-zinc-300'
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${isOwner ? 'bg-accent' : 'bg-zinc-400'}`} />
        {isOwner ? 'Owner' : 'Member'}
      </span>
    );
  };

  return (
    <div
      ref={cardRef}
      onClick={handleClick}
      className="group relative flex h-full min-h-51 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/8 bg-[#11141e] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/16 hover:bg-[#161b28] hover:shadow-xl hover:shadow-black/60"
    >
      {/* Top Body */}
      <div className="p-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          {renderBadge()}

          {inviteCode && (
            <button
              onClick={handleCopyLink}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/3 px-2.5 text-[11px] font-medium text-zinc-400 transition-colors hover:border-white/15 hover:bg-white/[0.07] hover:text-white"
              title="Copy invite link"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
              <span>Share</span>
            </button>
          )}
        </div>

        <h3 className="group-hover:text-accent-light mt-4 line-clamp-1 text-lg font-semibold tracking-tight text-white transition-colors">
          {subject.name}
        </h3>

        <div className="mt-1.5 min-h-10">
          {subject.description ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-zinc-400">
              {subject.description}
            </p>
          ) : (
            <p className="text-sm text-zinc-600">No description added yet</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-white/6 bg-[#080a10] px-5 py-3">
        <div className="flex items-center gap-2.5">
          {subject.members && subject.members.length > 0 ? (
            <UserAvatarGroup
              users={subject.members.map((m) => ({
                username: m.username,
                avatarUrl: m.avatar_url,
                isOnline: false,
              }))}
              max={3}
              size="xs"
              className="bg-transparent"
            />
          ) : subject.owner?.username ? (
            <UserAvatar
              username={subject.owner.username}
              avatarUrl={subject.owner.avatarUrl}
              size="xs"
            />
          ) : null}
          <span className="text-xs font-medium text-zinc-400">
            {memberCount} {memberCount === 1 ? 'member' : 'members'}
          </span>
        </div>

        <span className="group-hover:text-accent inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 transition-colors">
          Open Room
          <svg
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </span>
      </div>
    </div>
  );
}

export default SubjectCard;
