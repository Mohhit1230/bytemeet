'use client';

import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { SubjectCard } from '@/components/subject/SubjectCard';
import { CreateSubjectModal } from '@/components/subject/CreateSubjectModal';
import { JoinSubjectModal } from '@/components/subject/JoinSubjectModal';
import { useSubjects } from '@/hooks/useSubjects';
import { useAuth } from '@/hooks/useAuth';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { NotificationBell } from '@/components/notifications';
import { SettingsView } from '@/components/dashboard/SettingsView';
import type { Subject } from '@/types/database';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { subjects, loading, refetch: refetchSubjects } = useSubjects();
  const [filterType, setFilterType] = useState<'all' | 'owned' | 'joined'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [activeNav, setActiveNav] = useState<'dashboard' | 'settings'>('dashboard');

  const containerRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (sidebarRef.current) {
        gsap.fromTo(
          sidebarRef.current,
          { x: -16, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }
        );
      }
      if (mainRef.current) {
        gsap.fromTo(
          mainRef.current,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, delay: 0.05, ease: 'power3.out' }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!showUserMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUserMenu]);

  const ownedSubjects = (subjects?.owned || []) as Subject[];
  const joinedSubjects = (subjects?.joined || []) as Subject[];
  const pendingSubjects = (subjects?.pending || []) as Subject[];
  const totalCount = ownedSubjects.length + joinedSubjects.length;

  const getFilteredSubjects = () => {
    let list: Subject[] = [];
    if (filterType === 'all') {
      list = [...ownedSubjects, ...joinedSubjects];
    } else if (filterType === 'owned') {
      list = ownedSubjects;
    } else {
      list = joinedSubjects;
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      return list.filter(
        (sub) =>
          sub.name.toLowerCase().includes(query) ||
          (sub.description || '').toLowerCase().includes(query)
      );
    }

    return list;
  };

  const filteredSubjects = getFilteredSubjects();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ProtectedRoute>
      <div
        ref={containerRef}
        className="scrollbar-hide flex h-screen overflow-hidden bg-black text-zinc-100"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Left Navigation Rail */}
        <aside
          ref={sidebarRef}
          className="fixed top-0 bottom-0 left-0 z-40 hidden w-[236px] flex-col border-r border-white/[0.08] bg-black lg:flex"
        >
          {/* Brand */}
          <div className="flex h-16 items-center border-b border-white/[0.16] px-5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              aria-label="ByteMeet logotype"
              role="img"
              viewBox="455 200 155 35"
              width="132"
              height="32"
            >
              <path
                d="M477.407 204.873q2.88 0 3.953 1.35 1.074 1.35.415 3.99-.351 1.41-1.307 2.475-.955 1.065-2.451 1.65t-3.476.585l.457-1.35q.93 0 2.066.255 1.137.255 2.101.9t1.411 1.8-.002 2.955q-.493 1.98-1.453 3.24-.959 1.26-2.181 1.95t-2.485.945-2.374.255h-7.47q-.78 0-1.174-.525t-.2-1.305l4.324-17.34q.194-.78.85-1.305t1.436-.525Zm-1.423 3.54h-5.34l.51-.48-1.354 5.43-.293-.27h5.4q.87 0 1.703-.57.832-.57 1.101-1.65.322-1.29-.178-1.875-.499-.585-1.549-.585m-1.809 8.22h-5.46l.33-.24-1.579 6.33-.225-.3h5.7q1.38 0 2.373-.735t1.36-2.205q.337-1.35-.054-1.95-.39-.6-1.103-.75-.712-.15-1.342-.15m23.86-6.81q.78 0 1.159.525t.185 1.305l-3.179 12.75q-.688 2.76-2.131 4.395t-3.362 2.355-4.079.72q-.96 0-2.003-.15t-1.658-.45q-.803-.39-1.002-.975t.176-1.245q.487-.87 1.165-1.185.679-.315 1.279-.075.442.15 1.144.465.701.315 1.721.315 1.38 0 2.389-.375t1.694-1.26 1.067-2.415l.501-2.01.451.72q-.757.99-1.683 1.635t-2.058.975-2.482.33q-1.59 0-2.592-.735t-1.336-2.04.084-2.985l2.184-8.76q.194-.78.835-1.305t1.421-.525 1.159.525.185 1.305l-1.915 7.68q-.486 1.95.171 2.745t2.187.795q1.05 0 1.871-.405.82-.405 1.409-1.2.588-.795.872-1.935l1.915-7.68q.194-.78.835-1.305t1.421-.525m5.801.3h7.11q.72 0 1.08.48t.181 1.2q-.172.69-.768 1.155t-1.316.465h-7.11q-.72 0-1.08-.48t-.181-1.2q.172-.69.768-1.155t1.316-.465m4.145-3.75q.78 0 1.144.525t.17 1.305l-3.329 13.35q-.104.42-.007.69.098.27.353.39t.585.12q.36 0 .694-.135t.723-.135q.42 0 .668.39t.076 1.08q-.21.84-1.259 1.38-1.05.54-2.1.54-.63 0-1.369-.105-.738-.105-1.312-.51t-.815-1.245.126-2.31l3.366-13.5q.194-.78.85-1.305t1.436-.525m11.353 19.8q-2.55 0-4.16-1.065-1.609-1.065-2.158-2.895t.027-4.14q.673-2.7 2.243-4.605t3.595-2.925 4.004-1.02q1.53 0 2.738.63t1.985 1.725 1.033 2.535-.148 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53-.936 2.43q-.404 1.62-.009 2.745.394 1.125 1.313 1.71t2.119.585q1.11 0 1.815-.18t1.174-.435.843-.435q.608-.27 1.088-.27.66 0 .982.45.323.45.174 1.05-.202.81-1.207 1.47-.945.66-2.478 1.155t-3.033.495"
                fill="#fff"
              />
              <path
                d="M536.99 204.843q.42 0 .829.225t.559.585l4.492 11.22-1.485-.06 10.253-11.16q.772-.81 1.672-.81.72 0 1.163.51.442.51.24 1.32l-4.33 17.37q-.195.78-.836 1.305t-1.481.525-1.234-.525-.199-1.305l3.523-14.13 1.102.27-8.446 9.33q-.352.33-.817.57t-.877.21q-.398.03-.743-.21t-.533-.57l-3.471-9.06 1.176-1.59-3.784 15.18q-.195.78-.806 1.305t-1.391.525q-.75 0-1.099-.525t-.154-1.305l4.33-17.37q.187-.75.877-1.29t1.47-.54m24.618 21.33q-2.55 0-4.16-1.065-1.609-1.065-2.158-2.895t.027-4.14q.673-2.7 2.243-4.605t3.595-2.925 4.004-1.02q1.53 0 2.738.63t1.985 1.725 1.033 2.535-.148 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53-.936 2.43q-.404 1.62-.009 2.745.394 1.125 1.313 1.71t2.119.585q1.11 0 1.815-.18t1.174-.435.843-.435q.608-.27 1.088-.27.66 0 .982.45.323.45.174 1.05-.202.81-1.207 1.47-.945.66-2.478 1.155t-3.033.495m17.697 0q-2.55 0-4.159-1.065-1.61-1.065-2.158-2.895-.549-1.83.027-4.14.673-2.7 2.243-4.605t3.594-2.925 4.005-1.02q1.53 0 2.738.63t1.985 1.725 1.032 2.535-.147 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53q-.57.96-.936 2.43-.404 1.62-.01 2.745.395 1.125 1.314 1.71t2.119.585q1.11 0 1.815-.18t1.173-.435q.469-.255.844-.435.607-.27 1.087-.27.66 0 .983.45t.173 1.05q-.202.81-1.206 1.47-.945.66-2.478 1.155t-3.034.495m14.32-16.05h7.11q.72 0 1.08.48t.181 1.2q-.172.69-.768 1.155t-1.316.465h-7.11q-.72 0-1.08-.48t-.181-1.2q.172-.69.768-1.155t1.316-.465m4.145-3.75q.78 0 1.144.525t.17 1.305l-3.329 13.35q-.105.42-.007.69t.353.39.585.12q.36 0 .693-.135.334-.135.724-.135.42 0 .668.39t.076 1.08q-.21.84-1.259 1.38-1.05.54-2.1.54-.63 0-1.369-.105t-1.313-.51-.814-1.245.126-2.31l3.366-13.5q.194-.78.85-1.305t1.436-.525"
                fill="#e94d37"
              />
            </svg>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1.5 px-3 py-4">
            <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">
              Menu
            </p>
            <button
              onClick={() => setActiveNav('dashboard')}
              className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                activeNav === 'dashboard'
                  ? 'border border-white/[0.08] bg-[#0d0d12] text-white'
                  : 'border border-transparent text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200'
              }`}
            >
              {activeNav === 'dashboard' && (
                <span className="bg-accent absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full" />
              )}
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    activeNav === 'dashboard'
                      ? 'bg-accent/15 text-accent'
                      : 'bg-white/[0.03] text-zinc-400'
                  }`}
                >
                  <svg className="h-[18px] w-[18px]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm-1 7a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4zm10 0a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v7zm1-10h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1z" />
                  </svg>
                </span>
                <span>Subjects</span>
              </span>
              {totalCount > 0 && (
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                  {totalCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNav('settings')}
              className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                activeNav === 'settings'
                  ? 'border border-white/[0.08] bg-[#0d0d12] text-white'
                  : 'border border-transparent text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200'
              }`}
            >
              {activeNav === 'settings' && (
                <span className="bg-accent absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full" />
              )}
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  activeNav === 'settings'
                    ? 'bg-accent/15 text-accent'
                    : 'bg-white/[0.03] text-zinc-400'
                }`}
              >
                <svg
                  className="h-[18px] w-[18px]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </span>
              <span>Settings</span>
            </button>

            {/* Quick Create / Join Shortcuts in Sidebar */}
            <div className="pt-5">
              <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">
                Quick Actions
              </p>
              <div className="space-y-1.5">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-accent hover:bg-accent-dark flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  New Subject
                </button>
                <button
                  onClick={() => setIsJoinModalOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#0a0a0e] px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.15] hover:bg-[#121218] hover:text-white"
                >
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                    />
                  </svg>
                  Join with Code
                </button>
              </div>
            </div>
          </nav>

          {/* Bottom User Card */}
          <div className="border-t border-white/[0.16] p-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#08080b] p-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar username={user?.username || 'U'} avatarUrl={user?.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-100">{user?.username}</p>
                  <p className="truncate text-[11px] font-normal text-zinc-500">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-red-400"
                title="Sign out"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main
          ref={mainRef}
          className="bg-room-surface flex min-w-0 flex-1 flex-col overflow-hidden lg:ml-[236px]"
        >
          {/* Top Command Bar */}
          <header className="bg-room-sidebar/95 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.16] px-4 backdrop-blur-xl sm:px-6 lg:px-8">
            {/* Left: Mobile Nav Switcher or Desktop Search */}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex items-center gap-2 lg:hidden">
                <div className="bg-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white">
                  B
                </div>
                <div className="bg-room-well flex items-center rounded-lg border border-white/[0.06] p-0.5">
                  <button
                    onClick={() => setActiveNav('dashboard')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeNav === 'dashboard' ? 'bg-room-elevated text-white' : 'text-zinc-400'
                    }`}
                  >
                    Subjects
                  </button>
                  <button
                    onClick={() => setActiveNav('settings')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeNav === 'settings' ? 'bg-room-elevated text-white' : 'text-zinc-400'
                    }`}
                  >
                    Settings
                  </button>
                </div>
              </div>

              {activeNav === 'dashboard' && (
                <div className="hidden max-w-md flex-1 sm:block">
                  <div className="relative">
                    <svg
                      className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search subjects..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-room-well focus:border-accent/50 w-full rounded-xl border border-white/[0.17] py-2 pr-9 pl-10 text-sm text-white placeholder-zinc-500 transition-colors outline-none"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200"
                        title="Clear search"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Quick Actions + Notifications + User Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {activeNav === 'dashboard' && (
                <>
                  <button
                    onClick={() => setIsJoinModalOpen(true)}
                    className="bg-room-elevated hover:bg-room-card hidden h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] px-3 text-xs font-medium text-zinc-200 transition-colors sm:inline-flex lg:hidden"
                  >
                    Join Code
                  </button>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-accent hover:bg-accent-dark inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white transition-colors lg:hidden"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>New</span>
                  </button>
                </>
              )}

              <NotificationBell />

              <div className="h-6 w-px bg-white/[0.08]" />

              {/* User Menu Dropdown */}
              <div ref={userMenuRef} className="relative">
                <button
                  onClick={() => setShowUserMenu((prev) => !prev)}
                  className="bg-room-elevated hover:bg-room-card flex items-center gap-2 rounded-full border border-white/[0.07] p-1 pr-3 transition-colors"
                >
                  <UserAvatar
                    username={user?.username || 'U'}
                    avatarUrl={user?.avatarUrl}
                    size="sm"
                  />
                  <span className="hidden max-w-[110px] truncate text-xs font-medium text-zinc-200 sm:block">
                    {user?.username}
                  </span>
                  <svg className="hidden h-3.5 w-3.5 text-zinc-500 sm:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showUserMenu && (
                  <div className="bg-room-elevated absolute right-0 z-50 mt-2 w-52 rounded-xl border border-white/[0.08] p-1.5 shadow-2xl shadow-black/70">
                    <div className="border-b border-white/[0.06] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-white">{user?.username}</p>
                      <p className="truncate text-[11px] font-normal text-zinc-400">{user?.email}</p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <button
                        onClick={() => {
                          setActiveNav('settings');
                          setShowUserMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
                      >
                        Account Settings
                      </button>
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Content Container */}
          {activeNav === 'settings' ? (
            <div
              className="scrollbar-hide min-h-0 flex-1 overflow-y-auto"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <SettingsView />
              </div>
            </div>
          ) : (
            <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-4 pt-6 sm:px-6 lg:px-8 lg:pt-7">
              {/* Fixed Workspace Header & Filters */}
              <div className="shrink-0">
                {/* Hero Header + Summary Metrics */}
                <div className="mb-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-zinc-500 uppercase">
                      Workspace Overview
                    </p>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      {getGreeting()}, <span className="text-accent">{user?.username}</span>
                    </h1>
                    <p className="mt-1 text-sm text-zinc-400">
                      Pick a study room to collaborate, or create a new subject space.
                    </p>
                  </div>

                  {/* Compact Summary Stats */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="rounded-xl border border-white/[0.08] bg-[#111520] px-4 py-3">
                      <p className="text-[11px] font-medium text-zinc-400">Total Rooms</p>
                      <p className="mt-1 text-xl font-bold text-white tabular-nums">{totalCount}</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#111520] px-4 py-3">
                      <p className="text-[11px] font-medium text-zinc-400">Owned</p>
                      <p className="text-accent mt-1 text-xl font-bold tabular-nums">
                        {ownedSubjects.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#111520] px-4 py-3">
                      <p className="text-[11px] font-medium text-zinc-400">Joined</p>
                      <p className="mt-1 text-xl font-bold text-zinc-200 tabular-nums">
                        {joinedSubjects.length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pending Requests Strip */}
                {pendingSubjects.length > 0 && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-[#111520] px-4 py-3">
                    <div className="flex items-center gap-2.5 text-sm">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      <span className="font-medium text-zinc-200">
                        {pendingSubjects.length} pending join{' '}
                        {pendingSubjects.length === 1 ? 'request' : 'requests'}
                      </span>
                      <span className="text-xs text-zinc-400">
                        ({pendingSubjects.map((s) => s.name).join(', ')})
                      </span>
                    </div>
                    <span className="text-xs text-amber-300/90">Awaiting owner approval</span>
                  </div>
                )}

                {/* Mobile Search */}
                <div className="mb-4 sm:hidden">
                  <div className="relative">
                    <svg
                      className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search subjects..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-room-well focus:border-accent/50 w-full rounded-xl border border-white/[0.08] py-2.5 pr-4 pl-10 text-sm text-white placeholder-zinc-500 outline-none"
                    />
                  </div>
                </div>

                {/* Filter Tabs + Actions */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
                  <div className="bg-room-well flex items-center gap-1 rounded-xl border border-white/[0.07] p-1">
                    {[
                      { id: 'all', label: 'All', count: totalCount },
                      { id: 'owned', label: 'Owned', count: ownedSubjects.length },
                      { id: 'joined', label: 'Joined', count: joinedSubjects.length },
                    ].map((tab) => {
                      const isActive = filterType === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setFilterType(tab.id as 'all' | 'owned' | 'joined')}
                          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            isActive
                              ? 'bg-[#161b28] text-white shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] ${
                              isActive ? 'bg-accent/15 text-accent' : 'bg-white/[0.04] text-zinc-500'
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">
                      Showing {filteredSubjects.length} of {totalCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scrollable Subjects Grid */}
              <div
                className="scrollbar-hide min-h-0 flex-1 overflow-y-auto pt-1 pb-6 lg:pb-8"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {loading ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex min-h-[204px] flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111520]"
                      >
                        <div className="space-y-4 p-5">
                          <div className="flex items-center justify-between">
                            <div className="h-5 w-16 animate-pulse rounded-full bg-white/[0.08]" />
                            <div className="h-7 w-16 animate-pulse rounded-lg bg-white/[0.05]" />
                          </div>
                          <div className="space-y-2.5 pt-1">
                            <div className="h-5 w-3/4 animate-pulse rounded-md bg-white/[0.09]" />
                            <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.05]" />
                            <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/[0.05]" />
                          </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0c0f18] px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 animate-pulse rounded-full bg-white/[0.08]" />
                            <div className="h-3 w-16 animate-pulse rounded bg-white/[0.06]" />
                          </div>
                          <div className="h-3 w-16 animate-pulse rounded bg-white/[0.07]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredSubjects.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111520] px-6 py-16 text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#161b28]">
                      <svg className="text-accent h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      {searchQuery ? 'No matching subjects' : 'No subjects yet'}
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-zinc-400">
                      {searchQuery
                        ? `No rooms matched "${searchQuery}". Try another keyword or clear your search.`
                        : 'Create your own study room or join an existing one with an invite code.'}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      {searchQuery ? (
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setFilterType('all');
                          }}
                          className="bg-room-elevated hover:bg-room-card rounded-xl border border-white/[0.08] px-4 py-2 text-xs font-semibold text-white transition-colors"
                        >
                          Clear Filters
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => setIsModalOpen(true)}
                            className="bg-accent hover:bg-accent-dark rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors"
                          >
                            Create Subject
                          </button>
                          <button
                            onClick={() => setIsJoinModalOpen(true)}
                            className="bg-room-elevated hover:bg-room-card rounded-xl border border-white/[0.08] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors"
                          >
                            Join with Code
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 pb-2 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredSubjects.map((subject, index) => (
                      <SubjectCard key={subject.id} subject={subject} delay={index * 0.03} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        <CreateSubjectModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => refetchSubjects()}
        />

        <JoinSubjectModal
          isOpen={isJoinModalOpen}
          onClose={() => setIsJoinModalOpen(false)}
          onSuccess={() => refetchSubjects()}
        />
      </div>
    </ProtectedRoute>
  );
}
