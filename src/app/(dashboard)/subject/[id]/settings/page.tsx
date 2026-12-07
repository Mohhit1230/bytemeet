/**
 * Room Settings Page
 *
 * Structured dark settings workspace with pitch-black sidebar, top navbar,
 * dark-blue obsidian cards (#111520), and crisp #141926 active nav selection
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import gsap from 'gsap';
import { useQuery } from '@tanstack/react-query';
import { useApolloClient, useMutation as useApolloMutation } from '@apollo/client/react';
import {
  GET_SUBJECT,
  PROMOTE_TO_OWNER,
  DEMOTE_OWNER,
} from '@/lib/graphql/operations';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { WorkspaceLoader } from '@/components/ui/WorkspaceLoader';
import { getRoomCache, setRoomCache, removeRoomCache } from '@/lib/roomSessionCache';
import {
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
  useRegenerateCodeMutation,
  useApproveRequestMutation,
  useRejectRequestMutation,
  useRemoveMemberMutation,
} from '@/hooks/queries';
import type { Subject, SubjectMember } from '@/types/database';

type SubjectWithRole = Subject & {
  members?: SubjectMember[];
  pendingRequests?: SubjectMember[];
  myRole?: string;
  myStatus?: string;
  inviteCode?: string;
  owner?: {
    id: string;
    _id?: string;
    username?: string;
    avatarUrl?: string;
  };
};

type SettingsCategory = 'general' | 'members' | 'notifications' | 'privacy' | 'danger';

interface CategoryItem {
  id: SettingsCategory;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}

const categories: CategoryItem[] = [
  {
    id: 'general',
    label: 'General',
    subtitle: 'Name, description & invites',
    icon: (
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    id: 'members',
    label: 'Members',
    subtitle: 'Join requests & roles',
    icon: (
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
  },
  {
    id: 'notifications',
    label: 'Notifications',
    subtitle: 'Email & push alerts',
    icon: (
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        />
      </svg>
    ),
  },
  {
    id: 'privacy',
    label: 'Privacy & Access',
    subtitle: 'Approval & visibility',
    icon: (
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      </svg>
    ),
  },
  {
    id: 'danger',
    label: 'Danger Zone',
    subtitle: 'Delete room permanently',
    icon: (
      <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
    ),
  },
];

interface MemberItemLike {
  id: string;
  role?: string;
  user_id?: string;
  username?: string;
  avatar_url?: string;
  joinedAt?: string;
  joined_at?: string;
  user?: {
    id?: string;
    username?: string;
    avatarUrl?: string;
  };
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? 'bg-accent' : 'bg-white/15'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function RoomSettingsPage() {
  const router = useRouter();
  const params = useParams();
  const subjectId = params.id as string;
  const client = useApolloClient();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('general');
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);

  const [notificationSettings, setNotificationSettings] = useState({
    emailOnJoinRequest: true,
    emailOnNewMessage: false,
    pushNotifications: true,
    muteAll: false,
  });
  const [privacySettings, setPrivacySettings] = useState({
    requireApproval: true,
    allowInviteLinks: true,
    hideFromSearch: false,
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const updateSubjectMutation = useUpdateSubjectMutation();
  const deleteSubjectMutation = useDeleteSubjectMutation();
  const regenerateCodeMutation = useRegenerateCodeMutation();
  const approveRequestMutation = useApproveRequestMutation();
  const rejectRequestMutation = useRejectRequestMutation();
  const removeMemberMutation = useRemoveMemberMutation();

  const [promoteToOwnerMutation, { loading: promoting }] = useApolloMutation(PROMOTE_TO_OWNER);
  const [demoteOwnerMutation, { loading: demoting }] = useApolloMutation(DEMOTE_OWNER);

  const {
    data: subjectData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['subject', subjectId],
    queryFn: async () => {
      const cached = getRoomCache<SubjectWithRole>(subjectId, 'subject');
      if (cached) {
        return cached;
      }
      const result = await client.query({
        query: GET_SUBJECT,
        variables: { id: subjectId },
        fetchPolicy: 'network-only',
      });
      const data = result.data as { subject: SubjectWithRole };
      if (data?.subject) {
        setRoomCache(subjectId, 'subject', data.subject);
      }
      return data.subject;
    },
    enabled: !!subjectId,
  });

  const forceRefreshSubject = async () => {
    removeRoomCache(subjectId, 'subject');
    await refetch();
  };

  const subject = subjectData;
  const isOwner = subject?.myRole?.toUpperCase() === 'OWNER';
  const roomName = nameDraft ?? subject?.name ?? '';
  const roomDescription = descriptionDraft ?? subject?.description ?? '';
  const inviteCode = subject?.inviteCode || subject?.invite_code || '';

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, []);

  useEffect(() => {
    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }
      );
    }
  }, [activeCategory]);

  useEffect(() => {
    if (subject && !isOwner) {
      router.push(`/subject/${subjectId}`);
    }
  }, [subject, isOwner, router, subjectId]);

  const handleSaveGeneral = async () => {
    if (!roomName.trim()) {
      toastError('Error', 'Room name cannot be empty');
      return;
    }
    try {
      await updateSubjectMutation.mutateAsync({
        id: subjectId,
        data: { name: roomName.trim(), description: roomDescription.trim() },
      });
      setNameDraft(null);
      setDescriptionDraft(null);
      await forceRefreshSubject();
      success('Settings saved', 'Room settings have been updated');
    } catch {
      toastError('Error', 'Failed to save settings');
    }
  };

  const handleRegenerateCode = async () => {
    try {
      await regenerateCodeMutation.mutateAsync(subjectId);
      await forceRefreshSubject();
      success('Link regenerated', 'New invite link has been generated');
    } catch {
      toastError('Error', 'Failed to regenerate link');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmText !== subject?.name) {
      toastError('Error', 'Please type the room name to confirm');
      return;
    }
    try {
      await deleteSubjectMutation.mutateAsync(subjectId);
      success('Room deleted', 'The room has been permanently deleted');
      router.push('/dashboard');
    } catch {
      toastError('Error', 'Failed to delete room');
    }
  };

  const handleCopyInviteCode = () => {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode);
    success('Copied', 'Invite code copied to clipboard');
  };

  const handleCopyInviteLink = () => {
    if (!inviteCode) return;
    const link = `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    success('Copied', 'Invite link copied to clipboard');
  };

  const handleApproveRequest = async (userId: string) => {
    try {
      await approveRequestMutation.mutateAsync({ subjectId, userId });
      await forceRefreshSubject();
      success('Request approved', 'The member has been added to the room');
    } catch {
      toastError('Error', 'Failed to approve request');
    }
  };

  const handleRejectRequest = async (userId: string) => {
    try {
      await rejectRequestMutation.mutateAsync({ subjectId, userId });
      await forceRefreshSubject();
      success('Request rejected', 'The join request has been rejected');
    } catch {
      toastError('Error', 'Failed to reject request');
    }
  };

  const handleRemoveMember = async (userId: string) => {
    try {
      await removeMemberMutation.mutateAsync({ subjectId, userId });
      await forceRefreshSubject();
      success('Member removed', 'The member has been removed from the room');
    } catch {
      toastError('Error', 'Failed to remove member');
    }
  };

  const handlePromoteToOwner = async (userId: string) => {
    try {
      await promoteToOwnerMutation({ variables: { subjectId, userId } });
      await forceRefreshSubject();
      success('Member Promoted', 'The member has been promoted to owner');
    } catch (err: unknown) {
      toastError('Error', err instanceof Error ? err.message : 'Failed to promote member');
    }
  };

  const handleDemoteOwner = async (userId: string) => {
    try {
      await demoteOwnerMutation({ variables: { subjectId, userId } });
      await forceRefreshSubject();
      success('Owner Demoted', 'The owner has been demoted to a regular member');
    } catch (err: unknown) {
      toastError('Error', err instanceof Error ? err.message : 'Failed to demote owner');
    }
  };

  const handleSavePreferences = (section: 'notifications' | 'privacy') => {
    try {
      if (typeof window !== 'undefined') {
        const key = `bytemeet_room_${section}_${subjectId}`;
        const value = section === 'notifications' ? notificationSettings : privacySettings;
        localStorage.setItem(key, JSON.stringify(value));
      }
      success(
        section === 'notifications' ? 'Preferences saved' : 'Settings saved',
        section === 'notifications'
          ? 'Notification preferences have been updated'
          : 'Privacy & access rules have been updated'
      );
    } catch {
      toastError('Error', 'Could not save preferences');
    }
  };

  if (isLoading) {
    return (
      <WorkspaceLoader
        title="Loading room settings"
        subtitle="Fetching room configuration..."
      />
    );
  }

  if (!subject) {
    return (
      <div className="bg-room-surface flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-zinc-400">Room not found</p>
        <button
          onClick={() => router.push('/dashboard')}
          className="bg-accent hover:bg-accent-dark rounded-xl px-4 py-2 text-xs font-semibold text-white"
        >
          Dashboard
        </button>
      </div>
    );
  }

  const approvedMembers = (subject.members || []) as MemberItemLike[];
  const pendingMembers = (subject.pendingRequests || []) as MemberItemLike[];
  const activeMeta = categories.find((c) => c.id === activeCategory) || categories[0];

  return (
    <div
      ref={containerRef}
      className="flex h-screen overflow-hidden bg-black text-zinc-100"
    >
      {/* Left Navigation Sidebar (Desktop) */}
      <aside className="hidden w-[252px] shrink-0 flex-col border-r border-white/[0.08] bg-black lg:flex">
        {/* Top Room Context */}
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.08] px-5">
          <div className="border-accent/30 bg-accent/15 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold">
            {subject.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{subject.name}</p>
            <p className="text-[11px] font-normal text-zinc-500">Room Settings</p>
          </div>
        </div>

        {/* Settings Categories */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">
            Configuration
          </p>
          {categories.map((category) => {
            const isActive = activeCategory === category.id;
            const isDanger = category.id === 'danger';
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={`relative flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                  isActive
                    ? isDanger
                      ? 'border-red-500/30 bg-red-500/12 text-red-200 shadow-sm'
                      : 'border-white/[0.11] bg-[#0f1420] text-white shadow-sm'
                    : 'border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                {isActive && (
                  <span
                    className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full ${
                      isDanger ? 'bg-red-500' : 'bg-accent'
                    }`}
                  />
                )}
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? isDanger
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-accent/18 text-accent'
                        : 'bg-white/[0.04] text-zinc-400'
                    }`}
                  >
                    {category.icon}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isDanger && isActive ? 'text-red-300' : ''
                      }`}
                    >
                      {category.label}
                    </p>
                    <p
                      className={`truncate text-[11px] font-normal ${
                        isActive ? 'text-zinc-400' : 'text-zinc-500'
                      }`}
                    >
                      {category.subtitle}
                    </p>
                  </div>
                </div>
                {category.id === 'members' && pendingMembers.length > 0 && (
                  <span className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {pendingMembers.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Back Actions */}
        <div className="space-y-2 border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={() => router.push(`/subject/${subjectId}`)}
            className="bg-accent hover:bg-accent-dark flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Room</span>
          </button>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-[#090c14] px-3.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-white/[0.14] hover:bg-[#0f1420] hover:text-zinc-100"
          >
            <span>Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="bg-room-surface flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="bg-room-sidebar flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(`/subject/${subjectId}`)}
              className="bg-room-elevated flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 hover:text-white lg:hidden"
              title="Back to Room"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="bg-accent h-2 w-2 shrink-0 rounded-full" />
                <h1 className="truncate text-base font-bold text-white">{activeMeta.label}</h1>
              </div>
              <p className="mt-0.5 truncate text-xs text-zinc-400">{activeMeta.subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full border border-white/[0.08] bg-[#0d111a] px-3 py-1 text-xs font-medium text-zinc-300 sm:inline-flex">
              {approvedMembers.length} {approvedMembers.length === 1 ? 'member' : 'members'}
            </span>
            <span className="border-accent/25 bg-accent/15 text-accent rounded-full border px-2.5 py-1 text-[11px] font-semibold">
              Owner
            </span>
          </div>
        </header>

        {/* Mobile Category Switcher */}
        <div className="border-b border-white/[0.07] bg-[#060608] px-4 py-2.5 lg:hidden">
          <div className="scrollbar-hide flex items-center gap-1.5 overflow-x-auto">
            {categories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-white/[0.11] bg-[#0f1420] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{category.label}</span>
                  {category.id === 'members' && pendingMembers.length > 0 && (
                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                      {pendingMembers.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <main
          className="scrollbar-hide min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div ref={contentRef} className="mx-auto w-full max-w-4xl space-y-6">
            {activeCategory === 'general' && (
              <>
                {/* Room Details Card */}
                <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">Room Details</h2>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Update your study room name and topic description.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5 p-6">
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label htmlFor="room-name" className="text-xs font-semibold text-zinc-200">
                          Room Name <span className="text-accent">*</span>
                        </label>
                        <span className="text-[11px] text-zinc-500 tabular-nums">
                          {roomName.trim().length}/100
                        </span>
                      </div>
                      <input
                        id="room-name"
                        type="text"
                        value={roomName}
                        onChange={(e) => setNameDraft(e.target.value)}
                        className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-4 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                        placeholder="Enter room name"
                      />
                    </div>

                    <div>
                      <label htmlFor="room-desc" className="mb-2 block text-xs font-semibold text-zinc-200">
                        Description
                      </label>
                      <textarea
                        id="room-desc"
                        value={roomDescription}
                        onChange={(e) => setDescriptionDraft(e.target.value)}
                        rows={4}
                        className="focus:border-accent/60 focus:ring-accent/15 w-full resize-none rounded-xl border border-white/[0.08] bg-[#06080d] px-4 py-2.5 text-sm leading-relaxed text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                        placeholder="Describe what this room is about..."
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end border-t border-white/[0.07] bg-[#090c14] px-6 py-4">
                    <button
                      type="button"
                      onClick={handleSaveGeneral}
                      disabled={updateSubjectMutation.isPending || !roomName.trim()}
                      className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50"
                    >
                      {updateSubjectMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </section>

                {/* Invite Code & Share Card */}
                <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">Invite Code & Link</h2>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Share either code or URL to invite classmates. Regenerating replaces the current code.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRegenerateCode}
                      disabled={regenerateCodeMutation.isPending}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#131826] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-[#192033] disabled:opacity-50"
                    >
                      <svg
                        className={`h-3.5 w-3.5 ${regenerateCodeMutation.isPending ? 'animate-spin' : ''}`}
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
                      {regenerateCodeMutation.isPending ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </div>

                  <div className="grid gap-4 p-6 md:grid-cols-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#06080d] p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-zinc-500">Invite Code</p>
                        <p className="text-accent mt-1 truncate font-mono text-base font-bold tracking-[0.2em]">
                          {inviteCode || '----------'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInviteCode}
                        className="inline-flex h-9 min-w-[92px] shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-[#0f1420] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-[#161c2c] hover:text-white"
                      >
                        Copy Code
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#06080d] p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-zinc-500">Invite URL</p>
                        <p className="mt-1.5 truncate font-mono text-xs text-zinc-300">
                          {typeof window !== 'undefined'
                            ? `${window.location.origin}/join/${inviteCode}`
                            : `/join/${inviteCode}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInviteLink}
                        className="inline-flex h-9 min-w-[92px] shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-[#0f1420] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-[#161c2c] hover:text-white"
                      >
                        Copy Link
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeCategory === 'members' && (
              <>
                {pendingMembers.length > 0 && (
                  <section className="overflow-hidden rounded-2xl border border-amber-500/25 bg-[#0d111a]">
                    <div className="flex items-center justify-between border-b border-amber-500/15 bg-[#090c14] px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        <div>
                          <h2 className="text-sm font-bold text-white">Pending Requests</h2>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            Approve or decline requests to join this room.
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                        {pendingMembers.length}
                      </span>
                    </div>
                    <div className="divide-y divide-white/[0.06]">
                      {pendingMembers.map((member) => {
                        const targetId = member.user?.id || member.user_id || '';
                        const username = member.user?.username || member.username || 'Unknown';
                        const avatar = member.user?.avatarUrl || member.avatar_url;
                        return (
                          <div
                            key={member.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                          >
                            <div className="flex items-center gap-3">
                              <UserAvatar username={username} avatarUrl={avatar} size="sm" />
                              <div>
                                <p className="text-sm font-medium text-white">{username}</p>
                                <p className="text-xs text-zinc-400">Requested to join</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleApproveRequest(targetId)}
                                disabled={approveRequestMutation.isPending}
                                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                              >
                                {approveRequestMutation.isPending ? 'Approving...' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectRequest(targetId)}
                                disabled={rejectRequestMutation.isPending}
                                className="rounded-lg border border-red-500/25 bg-red-500/10 px-3.5 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                              >
                                {rejectRequestMutation.isPending ? 'Rejecting...' : 'Reject'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-white">Room Members</h2>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Manage ownership roles and room access for members.
                      </p>
                    </div>
                    <span className="rounded-md border border-white/[0.08] bg-[#0f1420] px-2.5 py-0.5 text-xs font-semibold text-zinc-200">
                      {approvedMembers.length}
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {approvedMembers.map((member) => {
                      const targetId = member.user?.id || member.user_id || '';
                      const username = member.user?.username || member.username || 'Unknown';
                      const avatar = member.user?.avatarUrl || member.avatar_url;
                      const memberIsOwner = member.role?.toLowerCase() === 'owner';
                      const joinedRaw = member.joinedAt || member.joined_at;
                      return (
                        <div
                          key={member.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-[#131826]"
                        >
                          <div className="flex items-center gap-3">
                            <UserAvatar username={username} avatarUrl={avatar} size="sm" />
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-white">{username}</p>
                                {memberIsOwner && (
                                  <span className="border-accent/25 bg-accent/15 text-accent rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                                    Owner
                                  </span>
                                )}
                              </div>
                              {joinedRaw && (
                                <p className="text-xs text-zinc-500">
                                  Joined {new Date(joinedRaw).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {memberIsOwner &&
                              targetId !== subject.owner?.id &&
                              targetId !== user?.id && (
                                <button
                                  type="button"
                                  onClick={() => handleDemoteOwner(targetId)}
                                  disabled={demoting}
                                  className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 disabled:opacity-50"
                                >
                                  {demoting ? 'Updating...' : 'Remove Owner'}
                                </button>
                              )}

                            {!memberIsOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handlePromoteToOwner(targetId)}
                                  disabled={promoting}
                                  className="rounded-lg border border-white/[0.08] bg-[#0f1420] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#161c2c] disabled:opacity-50"
                                >
                                  {promoting ? 'Promoting...' : 'Make Owner'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMember(targetId)}
                                  disabled={removeMemberMutation.isPending}
                                  className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-red-500/15 hover:text-red-400 disabled:opacity-50"
                                  title="Remove member"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {activeCategory === 'notifications' && (
              <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
                <div className="border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
                  <h2 className="text-sm font-bold text-white">Notification Preferences</h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Configure email digests and live browser alerts for this room.
                  </p>
                </div>

                <div className="p-6">
                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#06080d]">
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Join Requests</p>
                        <p className="text-xs text-zinc-500">Email when someone requests to join</p>
                      </div>
                      <ToggleSwitch
                        checked={notificationSettings.emailOnJoinRequest}
                        onChange={(checked) =>
                          setNotificationSettings({ ...notificationSettings, emailOnJoinRequest: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Message Digests</p>
                        <p className="text-xs text-zinc-500">Email summaries for unread messages</p>
                      </div>
                      <ToggleSwitch
                        checked={notificationSettings.emailOnNewMessage}
                        onChange={(checked) =>
                          setNotificationSettings({ ...notificationSettings, emailOnNewMessage: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Browser Push Notifications</p>
                        <p className="text-xs text-zinc-500">Receive live alerts in your browser</p>
                      </div>
                      <ToggleSwitch
                        checked={notificationSettings.pushNotifications}
                        onChange={(checked) =>
                          setNotificationSettings({ ...notificationSettings, pushNotifications: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Mute All</p>
                        <p className="text-xs text-zinc-500">Pause notifications for this room</p>
                      </div>
                      <ToggleSwitch
                        checked={notificationSettings.muteAll}
                        onChange={(checked) =>
                          setNotificationSettings({ ...notificationSettings, muteAll: checked })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-white/[0.07] bg-[#090c14] px-6 py-4">
                  <button
                    type="button"
                    onClick={() => handleSavePreferences('notifications')}
                    className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    Save Preferences
                  </button>
                </div>
              </section>
            )}

            {activeCategory === 'privacy' && (
              <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
                <div className="border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
                  <h2 className="text-sm font-bold text-white">Privacy & Access</h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Manage join approvals, link sharing, and search visibility.
                  </p>
                </div>

                <div className="p-6">
                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#06080d]">
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Require Owner Approval</p>
                        <p className="text-xs text-zinc-500">
                          Hold new join requests until approved by an owner
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={privacySettings.requireApproval}
                        onChange={(checked) =>
                          setPrivacySettings({ ...privacySettings, requireApproval: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Allow Invite Links</p>
                        <p className="text-xs text-zinc-500">Let members copy and share the invite link</p>
                      </div>
                      <ToggleSwitch
                        checked={privacySettings.allowInviteLinks}
                        onChange={(checked) =>
                          setPrivacySettings({ ...privacySettings, allowInviteLinks: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-6 px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-white">Hide from Search</p>
                        <p className="text-xs text-zinc-500">Keep this room unlisted in search results</p>
                      </div>
                      <ToggleSwitch
                        checked={privacySettings.hideFromSearch}
                        onChange={(checked) =>
                          setPrivacySettings({ ...privacySettings, hideFromSearch: checked })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-white/[0.07] bg-[#090c14] px-6 py-4">
                  <button
                    type="button"
                    onClick={() => handleSavePreferences('privacy')}
                    className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    Save Settings
                  </button>
                </div>
              </section>
            )}

            {activeCategory === 'danger' && (
              <section className="overflow-hidden rounded-2xl border border-red-500/30 bg-[#0d111a]">
                <div className="flex items-center gap-3 border-b border-red-500/20 bg-[#090c14] px-6 py-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/15 text-red-400">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-red-400">Delete Room</h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Permanently erase this study room and all stored data.
                    </p>
                  </div>
                </div>

                <div className="p-6">
                  <p className="text-xs leading-relaxed text-zinc-400">
                    Deleting <span className="font-semibold text-zinc-200">{subject.name}</span> permanently
                    removes all chat messages, AI conversations, artifacts, and member associations. This action cannot be undone.
                  </p>

                  {!showDeleteConfirm ? (
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="rounded-xl border border-red-500/35 bg-red-500/12 px-4 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500 hover:text-white"
                      >
                        Delete this room
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3 rounded-xl border border-red-500/25 bg-[#06080d] p-4">
                      <p className="text-xs text-zinc-300">
                        Type <span className="font-mono font-bold text-red-400">{subject.name}</span> to confirm:
                      </p>
                      <input
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        className="w-full rounded-xl border border-red-500/35 bg-[#0d111a] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-red-500"
                        placeholder="Enter room name"
                      />
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={deleteConfirmText !== subject.name || deleteSubjectMutation.isPending}
                          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {deleteSubjectMutation.isPending ? 'Deleting...' : 'Permanently Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteConfirm(false);
                            setDeleteConfirmText('');
                          }}
                          className="rounded-xl border border-white/[0.08] bg-[#0f1420] px-4 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
