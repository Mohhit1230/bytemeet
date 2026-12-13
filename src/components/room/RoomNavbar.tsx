'use client';

import React, { useRef, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { useAuth } from '@/hooks/useAuth';
import { NotificationBell } from '@/components/notifications';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useToast } from '@/components/ui/Toast';
import { InviteModal } from '../subject/InviteModal';
import type { ActiveSection } from './RoomLayout';
import type { RoomUnreadCounts } from '@/hooks/useRoomUnreadChats';
import type { Subject, SubjectMember } from '@/types/database';

interface RoomNavbarProps {
  subject: Subject & { role?: string; inviteCode?: string };
  sectionTitle: string;
  onOpenSettings: () => void;
  isSmallScreen: boolean;
  activeSection: ActiveSection;
  onSectionChange: (section: ActiveSection) => void;
  showRightPanel?: boolean;
  onToggleRightPanel?: () => void;
  members?: SubjectMember[];
  unreadCounts?: RoomUnreadCounts;
}

const mobileNavItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = [
  {
    id: 'ai',
    label: 'AI',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
        />
      </svg>
    ),
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    ),
  },
  {
    id: 'canvas',
    label: 'Canvas',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
        />
      </svg>
    ),
  },
  {
    id: 'video',
    label: 'Video',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
        />
      </svg>
    ),
  },
];

export function RoomNavbar({
  subject,
  sectionTitle,
  onOpenSettings: _onOpenSettings,
  isSmallScreen,
  activeSection,
  onSectionChange,
  showRightPanel = false,
  onToggleRightPanel,
  members = [],
  unreadCounts,
}: RoomNavbarProps) {
  const router = useRouter();
  const navRef = useRef<HTMLDivElement>(null);
  const membersMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const { success } = useToast();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const role = (subject as Subject & { myRole?: string }).myRole || subject.role || '';
  const isOwner = role.toUpperCase() === 'OWNER';
  const inviteCode = subject.inviteCode || subject.invite_code || '';
  const memberCount =
    members.length || (subject as Subject & { memberCount?: number }).memberCount || 0;

  const handleCopyInviteLink = () => {
    if (!inviteCode) return;
    const link = `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    success('Copied', 'Invite link copied to clipboard');
    setShowProfileMenu(false);
  };

  useEffect(() => {
    if (navRef.current) {
      gsap.fromTo(
        navRef.current,
        { y: -12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }
      );
    }
  }, []);

  useEffect(() => {
    if (!showMembers && !showProfileMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (membersMenuRef.current && !membersMenuRef.current.contains(e.target as Node)) {
        setShowMembers(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMembers(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showMembers, showProfileMenu]);

  const previewMembers = members.slice(0, 4);

  return (
    <>
      <header
        ref={navRef}
        className="bg-room-sidebar z-20 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-4 md:px-6"
      >
        {/* Left: Section Context or Mobile Switcher */}
        <div className="flex min-w-0 items-center gap-3">
          {isSmallScreen ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-room-elevated flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-zinc-400 hover:text-white"
                title="Back to Dashboard"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="bg-room-well flex items-center gap-1 rounded-xl border border-white/[0.06] p-1">
                {mobileNavItems.map((item) => {
                  const isActive = activeSection === item.id;
                  const unreadCount =
                    item.id === 'ai'
                      ? unreadCounts?.ai || 0
                      : item.id === 'chat'
                        ? unreadCounts?.chat || 0
                        : 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSectionChange(item.id)}
                      className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-accent/15 text-accent'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {item.icon}
                      <span className="hidden xs:inline">{item.label}</span>
                      {unreadCount > 0 && (
                        <span className="bg-accent inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] leading-none font-bold text-white">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="bg-accent h-2 w-2 rounded-full" />
                <h1 className="truncate text-base font-semibold tracking-tight text-white">
                  {sectionTitle}
                </h1>
              </div>
              <span className="text-zinc-700">/</span>
              <span className="bg-room-elevated max-w-[220px] truncate rounded-lg border border-white/[0.06] px-2.5 py-1 text-xs font-medium text-zinc-300">
                {subject.name}
              </span>
            </div>
          )}
        </div>

        {/* Right: Members, Split View, Invite, Notifications, Settings, Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Compact Members Pill */}
          {!isSmallScreen && members.length > 0 && (
            <div ref={membersMenuRef} className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  setShowMembers((prev) => !prev);
                }}
                className="bg-room-elevated hover:bg-room-card flex items-center gap-2 rounded-full border border-white/[0.06] px-2.5 py-1 text-xs text-zinc-300 transition-colors"
                title="Room members"
              >
                <div className="flex -space-x-1.5">
                  {previewMembers.map((m, idx) => {
                    const memberName =
                      (m as unknown as { user?: { username?: string } }).user?.username ||
                      m.username ||
                      'U';
                    const memberAvatar =
                      (m as unknown as { user?: { avatarUrl?: string } }).user?.avatarUrl ||
                      m.avatar_url;
                    return (
                      <div key={m.id || idx} className="ring-room-sidebar rounded-full ring-2">
                        <UserAvatar username={memberName} avatarUrl={memberAvatar} size="xs" />
                      </div>
                    );
                  })}
                </div>
                <span className="font-medium text-zinc-400">{members.length}</span>
              </button>

              {showMembers && (
                <div className="bg-room-elevated absolute right-0 z-50 mt-2 w-60 rounded-xl border border-white/[0.08] p-2 shadow-2xl shadow-black/60">
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                      Members ({members.length})
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Active
                    </span>
                  </div>
                  <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">
                    {members.map((m, idx) => {
                      const memberName =
                        (m as unknown as { user?: { username?: string } }).user?.username ||
                        m.username ||
                        'User';
                      const memberAvatar =
                        (m as unknown as { user?: { avatarUrl?: string } }).user?.avatarUrl ||
                        m.avatar_url;
                      return (
                        <div
                          key={m.id || idx}
                          className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-white/[0.04]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <UserAvatar username={memberName} avatarUrl={memberAvatar} size="xs" />
                            <span className="truncate text-xs font-medium text-zinc-200">
                              {memberName}
                            </span>
                          </div>
                          {m.role?.toLowerCase() === 'owner' && (
                            <span className="bg-accent/15 text-accent rounded px-1.5 py-0.5 text-[10px] font-semibold">
                              Owner
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Split View Toggle */}
          {!isSmallScreen && onToggleRightPanel && (
            <button
              onClick={onToggleRightPanel}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all ${
                showRightPanel
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'bg-room-elevated hover:bg-room-card border-white/[0.07] text-zinc-300 hover:text-white'
              }`}
              title={showRightPanel ? 'Close split view' : 'Open split view'}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="M14 3v18" />
              </svg>
              <span className="hidden lg:inline">Split</span>
            </button>
          )}

          {/* Invite Button (Accent Kept Constant) */}
          <button
            onClick={() => setShowInviteModal(true)}
            className="bg-accent hover:bg-accent-dark shadow-accent/20 flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white shadow-md transition-all active:scale-95"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            <span className="hidden sm:inline">Invite</span>
          </button>

          {/* Notifications */}
          <div className="flex h-9 w-9 items-center justify-center">
            <NotificationBell />
          </div>

          {/* Profile Dropdown */}
          <div ref={profileMenuRef} className="relative ml-0.5">
            <button
              type="button"
              onClick={() => {
                setShowMembers(false);
                setShowProfileMenu((prev) => !prev);
              }}
              className={`bg-room-elevated hover:bg-room-card flex items-center gap-2 rounded-full border p-1 pr-2.5 transition-colors ${
                showProfileMenu ? 'border-accent/40 bg-room-card' : 'border-white/[0.08]'
              }`}
              aria-expanded={showProfileMenu}
              aria-haspopup="menu"
              title="Account menu"
            >
              <UserAvatar username={user?.username || ''} avatarUrl={user?.avatarUrl} size="sm" />
              <span className="hidden max-w-[100px] truncate text-xs font-medium text-zinc-200 md:block">
                {user?.username || 'Account'}
              </span>
              <svg
                className={`hidden h-3.5 w-3.5 text-zinc-400 transition-transform duration-150 sm:block ${
                  showProfileMenu ? 'rotate-180 text-white' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showProfileMenu && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0e111a] p-2 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
              >
                {/* User Summary Card */}
                <div className="mb-1.5 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3">
                  <UserAvatar
                    username={user?.username || 'U'}
                    avatarUrl={user?.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-white">
                        {user?.username || 'User'}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isOwner
                            ? 'bg-accent/15 text-accent border-accent/25 border'
                            : 'border border-white/[0.08] bg-white/[0.05] text-zinc-300'
                        }`}
                      >
                        {isOwner ? 'Owner' : 'Member'}
                      </span>
                    </div>
                    {user?.email && (
                      <p className="mt-0.5 truncate text-[11px] font-normal text-zinc-400">
                        {user.email}
                      </p>
                    )}
                  </div>
                </div>

                {/* Room Context */}
                <div className="mb-1.5 flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-500">
                  <span className="truncate">Room: {subject.name}</span>
                  <span className="shrink-0 font-medium text-zinc-400">
                    {memberCount} {memberCount === 1 ? 'member' : 'members'}
                  </span>
                </div>

                {/* Actions */}
                <div className="space-y-0.5 border-t border-white/[0.07] pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      router.push('/dashboard');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#161b28] hover:text-white"
                  >
                    <svg
                      className="h-4 w-4 text-zinc-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                      />
                    </svg>
                    <span>Dashboard</span>
                  </button>

                  {inviteCode && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopyInviteLink}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#161b28] hover:text-white"
                    >
                      <svg
                        className="h-4 w-4 text-zinc-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                        />
                      </svg>
                      <span>Copy Room Invite Link</span>
                    </button>
                  )}
                </div>

                {/* Sign Out */}
                <div className="mt-1.5 border-t border-white/[0.07] pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                      />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        inviteCode={subject.inviteCode || subject.invite_code || ''}
        subjectName={subject.name}
      />
    </>
  );
}

export default RoomNavbar;
