'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { authApi } from '@/lib/api';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export function SettingsView() {
  const { user, logout, updateProfile } = useAuth();
  const { success, error: toastError } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [bioDraft, setBioDraft] = useState<string | null>(null);

  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [removeAvatarRequested, setRemoveAvatarRequested] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const editPanelRef = useRef<HTMLFormElement>(null);
  const viewPanelRef = useRef<HTMLDivElement>(null);
  const passwordFormRef = useRef<HTMLFormElement>(null);
  const passwordSummaryRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentUsername = usernameDraft ?? user?.username ?? '';
  const currentEmail = emailDraft ?? user?.email ?? '';
  const currentBio = bioDraft ?? user?.bio ?? '';
  const displayedAvatarUrl = removeAvatarRequested
    ? undefined
    : avatarPreviewUrl || user?.avatarUrl;

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
    }
  }, []);

  // Revoke preview URL on change or unmount
  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  // Animate Edit Profile open / view transition
  useEffect(() => {
    const target = isEditing ? editPanelRef.current : viewPanelRef.current;
    if (!target) return;
    gsap.fromTo(
      target,
      { opacity: 0, y: 12, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'power3.out' }
    );
  }, [isEditing]);

  // Animate Change Password open / summary transition
  useEffect(() => {
    const target = isChangingPassword ? passwordFormRef.current : passwordSummaryRef.current;
    if (!target) return;
    gsap.fromTo(
      target,
      { opacity: 0, y: 10, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.26, ease: 'power3.out' }
    );
  }, [isChangingPassword]);

  const clearPendingAvatar = useCallback(() => {
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setRemoveAvatarRequested(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const closeEditWithAnimation = useCallback(() => {
    const finish = () => {
      setIsEditing(false);
      setProfileError('');
      setUsernameDraft(null);
      setEmailDraft(null);
      setBioDraft(null);
      clearPendingAvatar();
    };

    if (editPanelRef.current) {
      gsap.to(editPanelRef.current, {
        opacity: 0,
        y: -8,
        scale: 0.985,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: finish,
      });
    } else {
      finish();
    }
  }, [clearPendingAvatar]);

  const closePasswordWithAnimation = useCallback(() => {
    const finish = () => {
      setIsChangingPassword(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordError('');
    };

    if (passwordFormRef.current) {
      gsap.to(passwordFormRef.current, {
        opacity: 0,
        y: -8,
        scale: 0.985,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: finish,
      });
    } else {
      finish();
    }
  }, []);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not available';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileError('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setProfileError('Profile photo must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    setProfileError('');
    setRemoveAvatarRequested(false);
    setSelectedAvatarFile(file);
    setAvatarPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');

    if (!currentUsername.trim() || !currentEmail.trim()) {
      setProfileError('Username and email address are required.');
      return;
    }

    setSavingProfile(true);
    try {
      let nextAvatarUrl: string | undefined;

      if (selectedAvatarFile) {
        const uploadRes = await authApi.updateProfile({ avatar: selectedAvatarFile });
        nextAvatarUrl = uploadRes?.data?.avatarUrl;
      } else if (removeAvatarRequested) {
        nextAvatarUrl = '';
      }

      await updateProfile({
        username: currentUsername.trim(),
        email: currentEmail.trim(),
        bio: currentBio.trim(),
        ...(nextAvatarUrl !== undefined ? { avatarUrl: nextAvatarUrl } : {}),
      });

      success('Profile updated', 'Your account details have been saved');
      closeEditWithAnimation();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      setProfileError(msg);
      toastError('Update failed', msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await updateProfile({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      success('Password updated', 'Your password has been changed');
      closePasswordWithAnimation();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update password';
      setPasswordError(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-5xl space-y-6 pb-8 text-zinc-100">
      {/* Page Title Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-zinc-500 uppercase">
            Account Settings
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Profile & Security
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage your profile identity, photo, password, and active session.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0d111a] px-4 py-2.5">
          <p className="text-[11px] font-medium text-zinc-500">Member Since</p>
          <p className="mt-0.5 text-xs font-semibold text-zinc-200">
            {formatDate(user?.createdAt)}
          </p>
        </div>
      </div>

      {/* Profile Overview / Edit Card */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
          <div>
            <h2 className="text-sm font-bold text-white">Profile Information</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              How your photo, name, and bio appear to members across study rooms.
            </p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="bg-accent hover:bg-accent-dark rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              Edit Profile
            </button>
          )}
        </div>

        {isEditing ? (
          <form ref={editPanelRef} onSubmit={handleSaveDetails}>
            <div className="space-y-5 p-6">
              {profileError && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
                  {profileError}
                </div>
              )}

              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                {/* Interactive Avatar Picker */}
                <div className="flex shrink-0 flex-col items-center gap-2.5 sm:items-start">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={savingProfile}
                    className="group relative h-24 w-24 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#06080d] transition-colors hover:border-white/[0.25]"
                    title="Change profile photo"
                  >
                    {avatarPreviewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarPreviewUrl}
                        alt="Selected profile preview"
                        className="h-full w-full object-cover"
                      />
                    ) : displayedAvatarUrl ? (
                      <Image
                        src={displayedAvatarUrl}
                        alt={user?.username || 'User avatar'}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <UserAvatar username={user?.username || 'U'} size="lg" />
                      </div>
                    )}

                    <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 opacity-0 transition-opacity group-hover:opacity-100">
                      <svg
                        className="h-5 w-5 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span className="text-[10px] font-semibold text-white">Change</span>
                    </span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileSelect}
                    className="hidden"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={savingProfile}
                      className="rounded-lg border border-white/[0.08] bg-[#0f1420] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#161c2c]"
                    >
                      Upload Photo
                    </button>
                    {displayedAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAvatarFile(null);
                          setAvatarPreviewUrl((prev) => {
                            if (prev) URL.revokeObjectURL(prev);
                            return null;
                          });
                          setRemoveAvatarRequested(true);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        disabled={savingProfile}
                        className="rounded-lg px-2 py-1 text-[11px] font-medium text-red-400 transition-colors hover:bg-red-500/10"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="settings-username" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                      Username <span className="text-accent">*</span>
                    </label>
                    <input
                      id="settings-username"
                      type="text"
                      value={currentUsername}
                      onChange={(e) => setUsernameDraft(e.target.value)}
                      disabled={savingProfile}
                      className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-email" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                      Email Address <span className="text-accent">*</span>
                    </label>
                    <input
                      id="settings-email"
                      type="email"
                      value={currentEmail}
                      onChange={(e) => setEmailDraft(e.target.value)}
                      disabled={savingProfile}
                      className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="settings-bio" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                      Bio
                    </label>
                    <textarea
                      id="settings-bio"
                      rows={3}
                      value={currentBio}
                      onChange={(e) => setBioDraft(e.target.value)}
                      disabled={savingProfile}
                      placeholder="Write a short note about what you are studying..."
                      className="focus:border-accent/60 focus:ring-accent/15 w-full resize-none rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.07] bg-[#090c14] px-6 py-4">
              <button
                type="button"
                onClick={closeEditWithAnimation}
                disabled={savingProfile}
                className="rounded-xl border border-white/[0.08] bg-[#0f1420] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#161c2c] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div ref={viewPanelRef} className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#06080d]">
              {user?.avatarUrl ? (
                <Image
                  src={user.avatarUrl}
                  alt={user.username || 'User avatar'}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <UserAvatar username={user?.username || 'U'} size="lg" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xl font-bold text-white">{user?.username || 'Username'}</h3>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
              <p className="mt-0.5 text-sm text-zinc-400">{user?.email || 'No email available'}</p>
              <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-zinc-300">
                {user?.bio || 'No bio added yet. Click Edit Profile to introduce yourself.'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Account Summary & Password Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Account Details */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a] lg:col-span-5">
          <div className="border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
            <h2 className="text-sm font-bold text-white">Account Details</h2>
            <p className="mt-0.5 text-xs text-zinc-400">Your registered identity and status.</p>
          </div>

          <div className="p-6">
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#06080d]">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <span className="text-xs text-zinc-500">Username</span>
                <span className="truncate text-xs font-semibold text-zinc-200">
                  {user?.username || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <span className="text-xs text-zinc-500">Email</span>
                <span className="truncate text-xs font-semibold text-zinc-200">
                  {user?.email || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <span className="text-xs text-zinc-500">Joined</span>
                <span className="text-xs font-semibold text-zinc-200">
                  {formatDate(user?.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Security / Password Card */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d111a] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#090c14] px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-white">Password & Security</h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Keep your account secure with a strong password.
              </p>
            </div>
            {!isChangingPassword && (
              <button
                type="button"
                onClick={() => setIsChangingPassword(true)}
                className="rounded-xl border border-white/[0.09] bg-[#0f1420] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-[#161c2c] hover:text-white"
              >
                Change Password
              </button>
            )}
          </div>

          {isChangingPassword ? (
            <form ref={passwordFormRef} onSubmit={handleChangePassword}>
              <div className="space-y-4 p-6">
                {passwordError && (
                  <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
                    {passwordError}
                  </div>
                )}

                <div>
                  <label htmlFor="current-password" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                    Current Password
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                    }
                    disabled={savingPassword}
                    placeholder="Enter current password"
                    className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                      New Password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                      }
                      disabled={savingPassword}
                      placeholder="At least 6 characters"
                      className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                    />
                  </div>

                  <div>
                    <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold text-zinc-200">
                      Confirm Password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                      }
                      disabled={savingPassword}
                      placeholder="Re-enter new password"
                      className="focus:border-accent/60 focus:ring-accent/15 w-full rounded-xl border border-white/[0.08] bg-[#06080d] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 transition-colors outline-none focus:ring-2"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.07] bg-[#090c14] px-6 py-4">
                <button
                  type="button"
                  onClick={closePasswordWithAnimation}
                  disabled={savingPassword}
                  className="rounded-xl border border-white/[0.08] bg-[#0f1420] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-[#161c2c] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="bg-accent hover:bg-accent-dark rounded-xl px-5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          ) : (
            <div ref={passwordSummaryRef} className="p-6">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#06080d] px-4 py-4">
                <div>
                  <p className="text-xs font-semibold text-zinc-200">Account Password</p>
                  <p className="mt-1 tracking-[0.22em] text-zinc-500">••••••••••••</p>
                </div>
                <span className="rounded-lg border border-white/[0.08] bg-[#0f1420] px-2.5 py-1 text-[11px] font-medium text-zinc-400">
                  Protected
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Session / Sign Out Card */}
      <section className="overflow-hidden rounded-2xl border border-red-500/25 bg-[#0d111a]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h2 className="text-sm font-bold text-red-400">Sign Out</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              End your current session on this browser. You can sign back in anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/12 px-4 py-2.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500 hover:text-white"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
