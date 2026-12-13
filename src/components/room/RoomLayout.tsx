/**
 * Room Layout Component
 *
 * Ergonomic dark workspace with collapsible navigation rail,
 * unified command navbar, and flexible side-by-side split view.
 */

'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import gsap from 'gsap';
import { RoomNavbar } from './RoomNavbar';
import { RoomSidebar } from './RoomSidebar';
import { FriendsChat } from '../chat/FriendsChat';
import { VideoCall } from '../video/VideoCall';
import { AIChat } from '../chat/AIChat';
import { Canvas } from '../canvas/Canvas';
import { SubjectSettings } from '../subject/SubjectSettings';
import { useIsSmallScreen } from '@/hooks/useMediaQuery';
import { useRoomUnreadChats } from '@/hooks/useRoomUnreadChats';
import type { Subject, SubjectMember } from '@/types/database';

interface RoomLayoutProps {
  subject: Subject & { members?: SubjectMember[] };
}

export type ActiveSection = 'chat' | 'video' | 'ai' | 'canvas';
type RightPanelSection = 'ai' | 'chat' | 'canvas';

const rightPanelOptions: { id: RightPanelSection; label: string }[] = [
  { id: 'ai', label: 'AI Tutor' },
  { id: 'chat', label: 'Group Chat' },
  { id: 'canvas', label: 'Canvas' },
];

export function RoomLayout({ subject }: RoomLayoutProps) {
  const isSmallScreen = useIsSmallScreen();
  const [activeSection, setActiveSection] = useState<ActiveSection>('ai');
  const [rightSection, setRightSection] = useState<RightPanelSection>('canvas');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualSidebarState, setManualSidebarState] = useState<boolean | null>(null);
  const [isInVideoCall, setIsInVideoCall] = useState(false);

  // Split view state
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [rightPanelWidth, setRightPanelWidth] = useState(44); // percentage
  const [isResizing, setIsResizing] = useState(false);

  const approvedMembers = useMemo(
    () =>
      subject.members?.filter(
        (m: SubjectMember) => !m.status || m.status.toUpperCase() === 'APPROVED'
      ) || [],
    [subject.members]
  );

  // Owners can kick participants from video calls
  const isOwner = useMemo(() => {
    const subjectRole = (
      (subject as Subject & { myRole?: string; role?: string }).myRole ||
      (subject as Subject & { role?: string }).role ||
      ''
    ).toUpperCase();
    if (subjectRole === 'OWNER' || subjectRole === 'ADMIN') {
      return true;
    }

    const currentUserId = typeof window !== 'undefined' ? localStorage.getItem('userId') : null;
    if (!currentUserId || !subject.members) return false;

    const currentMember = subject.members.find(
      (m) =>
        (m as unknown as { user?: { id?: string } }).user?.id === currentUserId ||
        m.user_id === currentUserId
    );
    const memberRole = (currentMember?.role || '').toUpperCase();
    return memberRole === 'OWNER' || memberRole === 'ADMIN';
  }, [subject]);

  // Auto-collapse sidebar when in split view or active video call unless manually toggled
  const sidebarCollapsed =
    manualSidebarState !== null
      ? manualSidebarState
      : !isSmallScreen && (showRightPanel || isInVideoCall);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: 'power2.out' }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleSectionChange = useCallback(
    (next: ActiveSection) => {
      setActiveSection(next);
      // Avoid showing the same panel on both sides in split view
      if (next === rightSection) {
        if (next === 'ai') setRightSection('canvas');
        else if (next === 'canvas') setRightSection('ai');
        else setRightSection('ai');
      }
    },
    [rightSection]
  );

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!contentRef.current) return;

      const containerRect = contentRef.current.getBoundingClientRect();
      const newWidth = ((containerRect.right - e.clientX) / containerRect.width) * 100;
      setRightPanelWidth(Math.min(62, Math.max(28, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const getSectionTitle = () => {
    switch (activeSection) {
      case 'chat':
        return 'Group Chat';
      case 'video':
        return 'Video Call';
      case 'ai':
        return 'AI Tutor';
      case 'canvas':
        return 'Canvas';
      default:
        return '';
    }
  };

  const renderSection = (section: ActiveSection) => {
    switch (section) {
      case 'chat':
        return <FriendsChat subjectId={subject.id} />;
      case 'video':
        return (
          <VideoCall
            subjectId={subject.id}
            onCallStateChange={setIsInVideoCall}
            isOwner={isOwner}
          />
        );
      case 'ai':
        return <AIChat subjectId={subject.id} />;
      case 'canvas':
        return <Canvas subjectId={subject.id} />;
      default:
        return <AIChat subjectId={subject.id} />;
    }
  };

  const isSplitOpen = showRightPanel && !isSmallScreen;
  const isAiVisible = activeSection === 'ai' || (isSplitOpen && rightSection === 'ai');
  const isChatVisible = activeSection === 'chat' || (isSplitOpen && rightSection === 'chat');
  const { unreadCounts, markChatRead } = useRoomUnreadChats({
    subjectId: subject.id,
    isAiVisible,
    isChatVisible,
  });

  const handleSectionSelect = useCallback(
    (next: ActiveSection) => {
      handleSectionChange(next);
      if (next === 'ai' || next === 'chat') {
        markChatRead(next);
      }
    },
    [handleSectionChange, markChatRead]
  );

  const handleToggleRightPanel = useCallback(() => {
    setShowRightPanel((prev) => {
      const nextOpen = !prev;
      if (nextOpen && (rightSection === 'ai' || rightSection === 'chat')) {
        markChatRead(rightSection);
      }
      return nextOpen;
    });
  }, [rightSection, markChatRead]);

  return (
    <div
      ref={containerRef}
      className="selection:bg-accent/30 bg-room-canvas flex h-screen overflow-hidden text-zinc-100"
    >
      {/* Left Navigation Rail */}
      {!isSmallScreen && (
        <RoomSidebar
          activeSection={activeSection}
          onSectionChange={handleSectionSelect}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setManualSidebarState(!sidebarCollapsed)}
          subject={subject}
          unreadCounts={unreadCounts}
        />
      )}

      {/* Main Workspace Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <RoomNavbar
          subject={subject}
          sectionTitle={getSectionTitle()}
          onOpenSettings={() => setSettingsOpen(true)}
          isSmallScreen={isSmallScreen}
          activeSection={activeSection}
          onSectionChange={handleSectionSelect}
          showRightPanel={showRightPanel}
          onToggleRightPanel={handleToggleRightPanel}
          members={approvedMembers}
          unreadCounts={unreadCounts}
        />

        {/* Workspace Stage */}
        <div
          ref={contentRef}
          className="relative flex flex-1 gap-0 overflow-hidden p-2 sm:p-3"
        >
          {/* Primary Panel */}
          <div
            className={`bg-room-surface min-w-0 flex-1 overflow-hidden border border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${
              isSplitOpen ? 'rounded-2xl rounded-r-none border-r-0' : 'rounded-2xl'
            }`}
            style={{
              width: isSplitOpen ? `${100 - rightPanelWidth}%` : '100%',
            }}
          >
            <div className="h-full w-full overflow-hidden">{renderSection(activeSection)}</div>
          </div>

          {/* Resize Divider */}
          {isSplitOpen && (
            <div
              onMouseDown={handleMouseDown}
              className="group relative z-20 flex w-2 shrink-0 cursor-col-resize items-center justify-center"
              title="Drag to resize"
            >
              <div
                className={`h-full w-[2px] transition-colors ${
                  isResizing ? 'bg-accent' : 'group-hover:bg-accent/70 bg-white/[0.07]'
                }`}
              />
              <div className="bg-room-elevated group-hover:border-accent/50 absolute flex h-8 w-3.5 items-center justify-center rounded-full border border-white/[0.12] shadow-md transition-colors">
                <span className="h-3 w-[2px] rounded-full bg-zinc-400 group-hover:bg-white" />
              </div>
            </div>
          )}

          {/* Secondary Split Panel */}
          {isSplitOpen && (
            <div
              className="bg-room-surface flex flex-col overflow-hidden rounded-2xl rounded-l-none border border-l-0 border-white/[0.09] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
              style={{ width: `${rightPanelWidth}%` }}
            >
              {/* Split Panel Header */}
              <div className="bg-room-well flex h-11 shrink-0 items-center justify-between border-b border-white/[0.06] px-3">
                <div className="flex items-center gap-1 rounded-lg bg-white/[0.03] p-0.5">
                  {rightPanelOptions
                    .filter((opt) => opt.id !== activeSection)
                    .map((opt) => {
                      const optUnread =
                        opt.id === 'ai'
                          ? unreadCounts.ai
                          : opt.id === 'chat'
                            ? unreadCounts.chat
                            : 0;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setRightSection(opt.id);
                            if (opt.id === 'ai' || opt.id === 'chat') {
                              markChatRead(opt.id);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            rightSection === opt.id
                              ? 'bg-room-elevated text-white shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {optUnread > 0 && (
                            <span className="bg-accent inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] leading-none font-bold text-white">
                              {optUnread > 99 ? '99+' : optUnread}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      const prevLeft = activeSection;
                      setActiveSection(rightSection);
                      if (prevLeft === 'ai' || prevLeft === 'chat' || prevLeft === 'canvas') {
                        setRightSection(prevLeft);
                      }
                    }}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                    title="Swap panels"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={() => setShowRightPanel(false)}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                    title="Close split view"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-hidden">{renderSection(rightSection)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Settings Modal */}
      <SubjectSettings
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        subject={subject}
      />

      {isResizing && <div className="fixed inset-0 z-50 cursor-col-resize" />}
    </div>
  );
}

export default RoomLayout;
