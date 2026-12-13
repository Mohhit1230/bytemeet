'use client';

import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { useAIChat } from '@/hooks/useAIChat';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useQuery } from '@apollo/client/react';
import { GET_SUBJECT } from '@/lib/graphql/operations';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';
import {
  formatChatClockTime,
  formatChatDateDivider,
  getChatDateKey,
  getSenderColorClass,
} from '@/lib/chatFormat';
import {
  buildMediaMessageContent,
  formatFileSize,
  parseChatMessageContent,
  uploadChatMediaFile,
} from '@/lib/chatMedia';
import {
  ChatAttachmentView,
  EmojiPickerButton,
  PendingTimerIcon,
  VoiceRecorderButton,
} from './ChatComposerActions';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const GROUP_WINDOW_MS = 5 * 60 * 1000;

interface AIChatProps {
  subjectId: string;
}

interface PendingMessage {
  content: string;
  timestamp: Date;
  voicePreviewUrl?: string;
  voiceDurationSec?: number;
}

interface UserBase {
  id: string;
  _id?: string;
  username: string;
  avatarUrl?: string;
}

interface SubjectData {
  subject: {
    id: string;
    owner?: UserBase;
    members?: Array<{
      user?: UserBase;
    }>;
  };
}

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded px-2 py-0.5 text-[11px] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function DoubleCheckIcon() {
  return (
    <svg
      className="text-accent h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      aria-label="Sent"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M2 12.5l4 4L14 8.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 13.5l3 3L20 8" />
    </svg>
  );
}

function AITutorAvatar() {
  return (
    <div className="bg-room-elevated border-accent/30 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-full border">
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    </div>
  );
}

export function AIChat({ subjectId }: AIChatProps) {
  const { messages, loading, sending, isStreaming, streamingContent, sendMessage } =
    useAIChat(subjectId);
  const { user } = useAuth();
  const { error: toastError } = useToast();
  const [inputValue, setInputValue] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<PendingMessage | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pendingVoiceUrlRef = useRef<string | null>(null);
  const [skipInitialAnimation] = useState(() =>
    Boolean(getRoomCache<boolean>(subjectId, 'ai_chat_animated'))
  );
  const prevCountRef = useRef(skipInitialAnimation ? messages.length : 0);
  const hasMarkedAnimatedRef = useRef(skipInitialAnimation);

  const currentUserId = user?.id || user?._id || '';

  const { data: subjectData } = useQuery<SubjectData>(GET_SUBJECT, {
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
            if (m.user._id) {
              map.set(m.user._id, m.user.avatarUrl);
            }
          }
        });
      }
    }
    return map;
  }, [subjectData]);

  useIsomorphicLayoutEffect(() => {
    if (skipInitialAnimation) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [skipInitialAnimation]);

  useEffect(() => {
    if (!loading && !hasMarkedAnimatedRef.current) {
      hasMarkedAnimatedRef.current = true;
      setRoomCache(subjectId, 'ai_chat_animated', true);
    }

    if (messages.length > prevCountRef.current || streamingContent || pendingMessage) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCountRef.current = messages.length;
  }, [messages, loading, subjectId, streamingContent, pendingMessage]);

  useEffect(() => {
    pendingVoiceUrlRef.current = pendingMessage?.voicePreviewUrl || null;
  }, [pendingMessage?.voicePreviewUrl]);

  useEffect(() => {
    return () => {
      if (pendingVoiceUrlRef.current) {
        URL.revokeObjectURL(pendingVoiceUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (pendingMessage && messages.length > 0) {
      const lastUserMsg = messages.filter((m) => m.role === 'user').pop();
      if (lastUserMsg && lastUserMsg.content === pendingMessage.content) {
        if (pendingMessage.voicePreviewUrl) {
          URL.revokeObjectURL(pendingMessage.voicePreviewUrl);
        }
        setPendingMessage(null);
      }
    }
  }, [messages, pendingMessage]);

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
    if ((!inputValue.trim() && !attachedFile) || uploading || sending) return;

    let messageText = inputValue;
    const currentInput = inputValue;
    const fileToUpload = attachedFile;

    setInputValue('');
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (fileToUpload) {
      setUploading(true);
      setUploadProgress(0);
      try {
        const uploaded = await uploadChatMediaFile(fileToUpload, setUploadProgress);
        messageText = buildMediaMessageContent(uploaded, currentInput);
      } catch (err) {
        console.error('File upload failed:', err);
        setInputValue(currentInput);
        setAttachedFile(fileToUpload);
        toastError('Upload failed', err instanceof Error ? err.message : 'Could not upload file');
        setUploading(false);
        setUploadProgress(0);
        return;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    }

    if (messageText.trim()) {
      setPendingMessage({
        content: messageText.trim(),
        timestamp: new Date(),
      });

      await sendMessage(messageText);
    }
  };

  const handleVoiceRecorded = async (file: File, durationSec: number) => {
    if (uploading || sending) return;
    const previewUrl = URL.createObjectURL(file);

    setPendingMessage({
      content: '',
      timestamp: new Date(),
      voicePreviewUrl: previewUrl,
      voiceDurationSec: durationSec,
    });

    try {
      const uploaded = await uploadChatMediaFile(file);
      const voiceText = buildMediaMessageContent(uploaded, '', {
        isVoiceNote: true,
        durationSec,
      });

      setPendingMessage({
        content: voiceText,
        timestamp: new Date(),
        voicePreviewUrl: previewUrl,
        voiceDurationSec: durationSec,
      });
      await sendMessage(voiceText);
    } catch (err) {
      URL.revokeObjectURL(previewUrl);
      setPendingMessage(null);
      toastError(
        'Voice note failed',
        err instanceof Error ? err.message : 'Could not send voice note'
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isLoading = sending || uploading;

  const getSenderKey = (msg: (typeof messages)[number]) =>
    msg.role === 'assistant' ? 'assistant' : String(msg.user_id || msg.username || 'self');

  const isOwnPrompt = (msg: (typeof messages)[number]) => {
    if (msg.role !== 'user') return false;
    if (currentUserId && msg.user_id) {
      return String(msg.user_id) === String(currentUserId);
    }
    if (!msg.user_id && msg.username && user?.username) {
      return msg.username === user.username;
    }
    return !msg.user_id && !msg.username;
  };

  const showPending =
    Boolean(pendingMessage) &&
    (!pendingMessage?.content ||
      !messages.some((m) => m.role === 'user' && m.content === pendingMessage.content));

  return (
    <div className="bg-room-surface flex h-full flex-col text-zinc-100">
      {/* Messages Area */}
      <div className="scrollbar-hide flex-1 overflow-y-auto px-4 pt-4 pb-3 sm:px-6">
        <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-end">
          {messages.length === 0 && !isStreaming && !showPending && (
            <div className="my-auto flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-room-elevated border-accent/25 text-accent mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg shadow-black/30">
                <svg
                  className="h-7 w-7"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-white">AI Tutor is ready</h2>
              <p className="mt-1 max-w-md text-sm text-zinc-400">
                Ask a question, upload notes or code, or start from a quick prompt below.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {[
                  'Explain the core concepts simply',
                  'Give me practice questions',
                  'Review and explain a code snippet',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setInputValue(prompt)}
                    className="bg-room-elevated hover:bg-room-card hover:border-accent/40 rounded-full border border-white/[0.08] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-all hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isAssistant = msg.role === 'assistant';
            const isMe = isOwnPrompt(msg);
            const prev = idx > 0 ? messages[idx - 1] : null;

            const currentDateKey = getChatDateKey(msg.created_at);
            const prevDateKey = prev ? getChatDateKey(prev.created_at) : '';
            const showDateDivider = !prev || currentDateKey !== prevDateKey;

            const prevTime = prev ? new Date(prev.created_at).getTime() : 0;
            const currTime = new Date(msg.created_at).getTime();
            const isGroupedWithPrev =
              !showDateDivider &&
              Boolean(prev) &&
              getSenderKey(prev!) === getSenderKey(msg) &&
              Math.abs(currTime - prevTime) <= GROUP_WINDOW_MS;
            const isFirstInGroup = !isGroupedWithPrev;

            const spacingClass =
              idx === 0 || showDateDivider
                ? ''
                : isGroupedWithPrev
                  ? 'mt-1.5'
                  : 'mt-3.5';

            const { attachments, text: displayContent } = parseChatMessageContent(msg.content);
            const hasCodeBlock = displayContent.includes('```');
            const timeLabel = formatChatClockTime(msg.created_at);
            const senderName = isAssistant ? 'AI Tutor' : msg.username || 'Member';
            const senderColorClass = isAssistant
              ? 'text-accent'
              : getSenderColorClass(senderName);

            return (
              <div key={`${msg.role}-${msg.id || idx}-${idx}`}>
                {showDateDivider && (
                  <div className="my-4 flex items-center justify-center">
                    <span className="rounded-lg border border-white/[0.08] bg-[#0a0c12] px-3 py-1 text-[11px] font-medium text-zinc-400 shadow-sm">
                      {formatChatDateDivider(msg.created_at)}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'} ${spacingClass}`}
                >
                  {/* Left Avatar Slot (Incoming only: AI Tutor or other member) */}
                  {!isMe && (
                    <div className="w-8 shrink-0">
                      {isFirstInGroup ? (
                        isAssistant ? (
                          <AITutorAvatar />
                        ) : (
                          <UserAvatar
                            username={msg.username || 'User'}
                            avatarUrl={msg.user_id ? memberAvatars.get(msg.user_id) : undefined}
                            size="sm"
                          />
                        )
                      ) : null}
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={`relative max-w-[82%] min-w-[82px] px-3.5 py-2 shadow-sm sm:max-w-[75%] ${
                      isMe
                        ? `border border-[#e94d37]/30 bg-[#221311] text-zinc-100 ${
                            isFirstInGroup ? 'rounded-2xl rounded-tr-[4px]' : 'rounded-2xl'
                          }`
                        : `border border-white/[0.08] bg-[#131722] text-zinc-100 ${
                            isFirstInGroup ? 'rounded-2xl rounded-tl-[4px]' : 'rounded-2xl'
                          }`
                    }`}
                  >
                    {/* Sender Name inside first incoming bubble only (Never "You" on host messages) */}
                    {!isMe && isFirstInGroup && (
                      <p className={`mb-1 text-[11px] font-semibold ${senderColorClass}`}>
                        {senderName}
                      </p>
                    )}

                    {/* Attachment / Voice Note Cards */}
                    {attachments.length > 0 && (
                      <div className="space-y-1.5">
                        {attachments.map((att, attIdx) => (
                          <ChatAttachmentView key={`${att.name}-${attIdx}`} attachment={att} />
                        ))}
                      </div>
                    )}

                    {/* Message Body + Bottom-Right Timestamp */}
                    {hasCodeBlock ? (
                      <div className="space-y-2.5 text-[13.5px] leading-relaxed">
                        {displayContent.split(/(```[\s\S]*?```)/g).map((part, i) => {
                          if (part.startsWith('```')) {
                            const match = part.match(/```(\w+)?\n?([\s\S]*?)```/);
                            const lang = match?.[1] || 'code';
                            const code = match?.[2] || part.replace(/```/g, '');
                            return (
                              <div
                                key={i}
                                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#07090e] font-mono text-xs"
                              >
                                <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0c0f18] px-3.5 py-2">
                                  <span className="text-zinc-400">{lang}</span>
                                  <CopyCodeButton code={code.trim()} />
                                </div>
                                <pre className="overflow-x-auto p-3.5 whitespace-pre-wrap text-zinc-200">
                                  {code.trim()}
                                </pre>
                              </div>
                            );
                          }
                          return part.trim() ? (
                            <p key={i} className="whitespace-pre-wrap">
                              {part}
                            </p>
                          ) : null;
                        })}

                        <div
                          className={`flex items-center justify-end gap-1 pt-0.5 text-[10px] leading-none select-none ${
                            isMe ? 'text-zinc-400' : 'text-zinc-500'
                          }`}
                        >
                          <span>{timeLabel}</span>
                          {isMe && <DoubleCheckIcon />}
                        </div>
                      </div>
                    ) : (
                      <div className="flow-root text-[13.5px] leading-relaxed wrap-break-word whitespace-pre-wrap">
                        {displayContent && <span>{displayContent}</span>}
                        <span
                          className={`float-right mt-2 ml-3 inline-flex items-center gap-1 text-[10px] leading-none select-none ${
                            isMe ? 'text-zinc-400' : 'text-zinc-500'
                          }`}
                        >
                          <span>{timeLabel}</span>
                          {isMe && <DoubleCheckIcon />}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Pending User Message (Right-aligned, NO "You" label, NO avatar; timer icon while uploading) */}
          {showPending && pendingMessage && (() => {
            if (pendingMessage.voicePreviewUrl) {
              const duration = pendingMessage.voiceDurationSec || 1;
              return (
                <div className="mt-3.5 flex items-end justify-end gap-2">
                  <div className="relative max-w-[82%] min-w-[82px] rounded-2xl rounded-tr-[4px] border border-[#e94d37]/30 bg-[#221311] px-3.5 py-2 text-zinc-100 shadow-sm sm:max-w-[75%]">
                    <ChatAttachmentView
                      attachment={{
                        kind: 'voice',
                        name: 'Voice note',
                        durationSec: duration,
                        url: pendingMessage.voicePreviewUrl,
                      }}
                    />
                    <div className="flex items-center justify-end pt-0.5 text-zinc-400 select-none">
                      <PendingTimerIcon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              );
            }

            const parsedPending = parseChatMessageContent(pendingMessage.content);
            return (
              <div className="mt-3.5 flex items-end justify-end gap-2">
                <div className="relative max-w-[82%] min-w-[82px] rounded-2xl rounded-tr-[4px] border border-[#e94d37]/30 bg-[#221311] px-3.5 py-2 text-zinc-100 opacity-90 shadow-sm sm:max-w-[75%]">
                  {parsedPending.attachments.length > 0 && (
                    <div className="space-y-1.5">
                      {parsedPending.attachments.map((att, attIdx) => (
                        <ChatAttachmentView key={`${att.name}-${attIdx}`} attachment={att} />
                      ))}
                    </div>
                  )}
                  <div className="flow-root text-[13.5px] leading-relaxed wrap-break-word whitespace-pre-wrap">
                    {parsedPending.text && <span>{parsedPending.text}</span>}
                    <span className="float-right mt-2 ml-3 inline-flex items-center gap-1 text-[10px] leading-none text-zinc-400 select-none">
                      <PendingTimerIcon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Streaming AI Response */}
          {isStreaming && streamingContent && (
            <div className="mt-3 flex items-end justify-start gap-2">
              <div className="w-8 shrink-0">
                <AITutorAvatar />
              </div>
              <div className="relative max-w-[82%] min-w-[100px] rounded-2xl rounded-tl-[4px] border border-white/[0.08] bg-[#131722] px-3.5 py-2 text-zinc-100 shadow-sm sm:max-w-[75%]">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-accent text-[11px] font-semibold">AI Tutor</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
                    <span className="bg-accent h-1.5 w-1.5 animate-pulse rounded-full" />
                    typing
                  </span>
                </div>
                <div className="flow-root text-[13.5px] leading-relaxed wrap-break-word whitespace-pre-wrap">
                  <span>{streamingContent}</span>
                  <span className="bg-accent ml-1 inline-block h-3.5 w-1.5 align-middle animate-pulse" />
                  <span className="float-right mt-2 ml-3 inline-flex items-center text-[10px] leading-none text-zinc-500 select-none">
                    {formatChatClockTime(new Date())}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* AI Thinking Indicator */}
          {sending && !streamingContent && (
            <div className="mt-3 flex items-end justify-start gap-2">
              <div className="w-8 shrink-0">
                <AITutorAvatar />
              </div>
              <div className="relative rounded-2xl rounded-tl-[4px] border border-white/[0.08] bg-[#131722] px-3.5 py-2.5 text-zinc-100 shadow-sm">
                <p className="text-accent mb-1 text-[11px] font-semibold">AI Tutor</p>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-zinc-400">Thinking</span>
                  <div className="flex items-center gap-1">
                    <span className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full" style={{ animationDelay: '0ms' }} />
                    <span className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full" style={{ animationDelay: '150ms' }} />
                    <span className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#0a0c12]/80 px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-4xl">
          {(attachedFile || uploading) && (
            <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#131722] p-2.5">
              <div className="bg-accent/15 text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold">
                {attachedFile?.name.split('.').pop()?.toUpperCase().slice(0, 4) || 'MEDIA'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-white">
                  {attachedFile ? attachedFile.name : 'Uploading media...'}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {uploading
                    ? `Uploading ${uploadProgress}%`
                    : attachedFile
                      ? formatFileSize(attachedFile.size)
                      : ''}
                </p>
              </div>
              {!uploading && (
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
                <EmojiPickerButton onSelect={handleInsertEmoji} disabled={isLoading} />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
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
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message AI Tutor..."
                  className="scrollbar-hide flex-1 resize-none bg-transparent px-1.5 py-2 text-sm text-white placeholder-zinc-500 outline-none"
                  rows={1}
                  style={{ minHeight: '38px' }}
                  disabled={isLoading}
                />
              </>
            )}

            <VoiceRecorderButton
              onRecorded={handleVoiceRecorded}
              onError={(msg) => toastError('Microphone error', msg)}
              disabled={isLoading}
              onRecordingStateChange={setIsRecordingVoice}
            />

            {!isRecordingVoice && (
              <button
                type="button"
                onClick={handleSend}
                disabled={(!inputValue.trim() && !attachedFile) || isLoading}
                className="bg-accent hover:bg-accent-dark shadow-accent/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-45"
                title="Send message"
              >
                {isLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <svg className="mt-0.5 -ml-0.5 h-4 w-4 rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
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
