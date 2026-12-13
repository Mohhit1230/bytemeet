/**
 * Friends Chat Component (Group Chat)
 *
 * WhatsApp-style dark conversation stream for room members
 * Supports emojis, voice notes, images, and any document/archive/media file
 */

'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { useChat } from '@/hooks/useChat';
import { MessageList } from './MessageList';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { useQuery } from '@apollo/client/react';
import { GET_SUBJECT } from '@/lib/graphql/operations';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';
import {
  buildMediaMessageContent,
  formatFileSize,
  uploadChatMediaFile,
} from '@/lib/chatMedia';
import {
  ChatAttachmentView,
  EmojiPickerButton,
  PendingTimerIcon,
  VoiceRecorderButton,
} from './ChatComposerActions';

interface PendingVoiceMessage {
  tempId: string;
  previewUrl: string;
  durationSec: number;
  uploadedContent?: string;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface FriendsChatProps {
  subjectId: string;
}

export function FriendsChat({ subjectId }: FriendsChatProps) {
  const { messages, loading, sendMessage, subscribeToMessages } = useChat(subjectId);
  const { user: _user } = useAuth();
  const { error: toastError } = useToast();

  const [inputValue, setInputValue] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [sendingMedia, setSendingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [pendingVoices, setPendingVoices] = useState<PendingVoiceMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pendingVoicesRef = useRef<PendingVoiceMessage[]>([]);

  const [skipInitialAnimation] = useState(() =>
    Boolean(getRoomCache<boolean>(subjectId, 'friend_chat_animated'))
  );
  const prevCountRef = useRef(skipInitialAnimation ? messages.length : 0);
  const hasMarkedAnimatedRef = useRef(skipInitialAnimation);

  const { data: subjectData } = useQuery<{
    subject?: {
      owner?: { id: string; _id?: string; avatarUrl?: string };
      members?: Array<{ user?: { id: string; _id?: string; avatarUrl?: string } }>;
    };
  }>(GET_SUBJECT, {
    variables: { id: subjectId },
    skip: !subjectId,
    fetchPolicy: 'cache-first',
  });

  const memberAvatars = useMemo(() => {
    const map = new Map<string, string>();
    if (subjectData?.subject) {
      if (subjectData.subject.owner?.avatarUrl) {
        map.set(subjectData.subject.owner.id, subjectData.subject.owner.avatarUrl);
        if (subjectData.subject.owner._id) {
          map.set(subjectData.subject.owner._id, subjectData.subject.owner.avatarUrl);
        }
      }
      if (subjectData.subject.members) {
        subjectData.subject.members.forEach((m) => {
          if (m.user?.avatarUrl) {
            map.set(m.user.id, m.user.avatarUrl);
            if (m.user._id) map.set(m.user._id, m.user.avatarUrl);
          }
        });
      }
    }
    return map;
  }, [subjectData]);

  useEffect(() => {
    const unsubscribe = subscribeToMessages();
    return () => {
      unsubscribe();
    };
  }, [subjectId, subscribeToMessages]);

  useIsomorphicLayoutEffect(() => {
    if (skipInitialAnimation) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [skipInitialAnimation]);

  useEffect(() => {
    pendingVoicesRef.current = pendingVoices;
  }, [pendingVoices]);

  useEffect(() => {
    return () => {
      pendingVoicesRef.current.forEach((v) => URL.revokeObjectURL(v.previewUrl));
    };
  }, []);

  useEffect(() => {
    if (!loading && !hasMarkedAnimatedRef.current) {
      hasMarkedAnimatedRef.current = true;
      setRoomCache(subjectId, 'friend_chat_animated', true);
    }

    if (messages.length > prevCountRef.current || pendingVoices.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCountRef.current = messages.length;
  }, [messages, loading, subjectId, pendingVoices.length]);

  const handleInsertEmoji = (emoji: string) => {
    const el = inputRef.current;
    if (!el) {
      setInputValue((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? inputValue.length;
    const end = el.selectionEnd ?? inputValue.length;
    const next = inputValue.slice(0, start) + emoji + inputValue.slice(end);
    setInputValue(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSend = async () => {
    if ((!inputValue.trim() && !attachedFile) || sendingMedia) return;

    const textToSend = inputValue;
    const fileToSend = attachedFile;

    setInputValue('');
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (fileToSend) {
      setSendingMedia(true);
      setUploadProgress(0);
      try {
        const uploaded = await uploadChatMediaFile(fileToSend, setUploadProgress);
        const content = buildMediaMessageContent(uploaded, textToSend);
        const msgType = fileToSend.type.startsWith('image/') ? 'image' : 'file';
        await sendMessage(content, msgType);
      } catch (err) {
        setInputValue(textToSend);
        setAttachedFile(fileToSend);
        toastError(
          'Upload failed',
          err instanceof Error ? err.message : 'Could not upload file'
        );
      } finally {
        setSendingMedia(false);
        setUploadProgress(0);
      }
      return;
    }

    await sendMessage(textToSend, 'text');
  };

  const handleVoiceRecorded = async (file: File, durationSec: number) => {
    const tempId = `voice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const previewUrl = URL.createObjectURL(file);

    setPendingVoices((prev) => [...prev, { tempId, previewUrl, durationSec }]);

    try {
      const uploaded = await uploadChatMediaFile(file);
      const content = buildMediaMessageContent(uploaded, '', {
        isVoiceNote: true,
        durationSec,
      });

      setPendingVoices((prev) =>
        prev.map((item) => (item.tempId === tempId ? { ...item, uploadedContent: content } : item))
      );

      await sendMessage(content, 'file');
    } catch (err) {
      toastError(
        'Voice note failed',
        err instanceof Error ? err.message : 'Could not send voice note'
      );
    } finally {
      setPendingVoices((prev) => prev.filter((item) => item.tempId !== tempId));
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file);
    }
  };

  const removeAttachment = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="bg-room-surface flex h-full flex-col text-zinc-100">
      {/* Messages Area */}
      <div className="scrollbar-hide relative flex-1 overflow-y-auto px-4 pt-4 sm:px-6">
        {!loading && messages.length === 0 && pendingVoices.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <div className="bg-room-elevated mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.07]">
              <svg className="text-accent h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <h3 className="mb-1 text-base font-semibold text-white">Start the conversation</h3>
            <p className="max-w-xs text-sm text-zinc-400">
              Send messages, emojis, voice notes, images, or files to everyone in this group.
            </p>
          </div>
        ) : (
          <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-end">
            <MessageList
              messages={messages}
              loading={loading}
              memberAvatars={memberAvatars}
              skipInitialAnimation={skipInitialAnimation}
            />

            {pendingVoices
              .filter(
                (v) =>
                  !v.uploadedContent || !messages.some((m) => m.content === v.uploadedContent)
              )
              .map((v) => (
                <div key={v.tempId} className="mt-1.5 mb-2 flex items-end justify-end gap-2">
                  <div className="relative max-w-[78%] min-w-[82px] rounded-2xl rounded-tr-[4px] border border-[#e94d37]/30 bg-[#221311] px-3.5 py-2 text-zinc-100 shadow-sm sm:max-w-[68%]">
                    <ChatAttachmentView
                      attachment={{
                        kind: 'voice',
                        name: 'Voice note',
                        durationSec: v.durationSec,
                        url: v.previewUrl,
                      }}
                    />
                    <div className="flex items-center justify-end pt-0.5 text-zinc-400 select-none">
                      <PendingTimerIcon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              ))}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#0a0c12]/80 px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-4xl">
          {(attachedFile || sendingMedia) && (
            <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#131722] p-2.5">
              <div className="bg-accent/15 text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold">
                {attachedFile?.name.split('.').pop()?.toUpperCase().slice(0, 4) || 'MEDIA'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-white">
                  {attachedFile ? attachedFile.name : 'Uploading media...'}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {sendingMedia
                    ? `Uploading ${uploadProgress}%`
                    : attachedFile
                      ? formatFileSize(attachedFile.size)
                      : ''}
                </p>
              </div>
              {!sendingMedia && (
                <button
                  type="button"
                  onClick={removeAttachment}
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          )}

          <div className="focus-within:border-accent/50 relative flex items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#06080d] p-1.5 transition-colors">
            {!isRecordingVoice && (
              <>
                <EmojiPickerButton onSelect={handleInsertEmoji} disabled={sendingMedia} />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sendingMedia}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-45"
                  title="Attach file, image, video, or document"
                >
                  <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                    />
                  </svg>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message group..."
                  rows={1}
                  style={{ minHeight: '38px' }}
                  disabled={sendingMedia}
                  className="scrollbar-hide flex-1 resize-none bg-transparent px-1.5 py-2 text-sm text-white placeholder-zinc-500 outline-none"
                />
              </>
            )}

            <VoiceRecorderButton
              onRecorded={handleVoiceRecorded}
              onError={(msg) => toastError('Microphone error', msg)}
              disabled={sendingMedia}
              onRecordingStateChange={setIsRecordingVoice}
            />

            {!isRecordingVoice && (
              <button
                type="button"
                onClick={handleSend}
                disabled={(!inputValue.trim() && !attachedFile) || sendingMedia}
                className="bg-accent hover:bg-accent-dark shadow-accent/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-45"
                title="Send message"
              >
                {sendingMedia ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <svg
                    className="mt-0.5 -ml-0.5 h-4 w-4 rotate-45 transform"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
