'use client';

import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { useAIChat } from '@/hooks/useAIChat';
import { useUploadArtifactMutation } from '@/hooks/queries';
import { useAuth } from '@/hooks/useAuth';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useQuery } from '@apollo/client/react';
import { GET_SUBJECT } from '@/lib/graphql/operations';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface AIChatProps {
  subjectId: string;
}

interface PendingMessage {
  content: string;
  timestamp: Date;
}

interface UserBase {
  id: string;
  _id?: string;
  username: string;
  avatarUrl: string;
}

interface SubjectData {
  subject: {
    id: string;
    owner: UserBase;
    members?: Array<{
      user: UserBase;
    }>;
  };
}

export function AIChat({ subjectId }: AIChatProps) {
  const { messages, loading, sending, isStreaming, streamingContent, sendMessage } =
    useAIChat(subjectId);
  const uploadArtifactMutation = useUploadArtifactMutation(subjectId);
  const { user } = useAuth();
  const [inputValue, setInputValue] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<PendingMessage | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [skipInitialAnimation] = useState(() =>
    Boolean(getRoomCache<boolean>(subjectId, 'ai_chat_animated'))
  );
  const prevCountRef = useRef(skipInitialAnimation ? messages.length : 0);
  const hasMarkedAnimatedRef = useRef(skipInitialAnimation);

  // Fetch subject details to get member avatars
  const { data: subjectData } = useQuery<SubjectData>(GET_SUBJECT, {
    variables: { id: subjectId },
    skip: !subjectId,
    fetchPolicy: 'cache-first'
  });

  const memberAvatars = useMemo(() => {
    const map = new Map<string, string>();
    if (subjectData?.subject) {
      // Add owner
      if (subjectData.subject.owner) {
        map.set(subjectData.subject.owner.id, subjectData.subject.owner.avatarUrl);
        // Also map _id just in case
        if (subjectData.subject.owner._id) map.set(subjectData.subject.owner._id, subjectData.subject.owner.avatarUrl);
      }
      // Add members
      if (subjectData.subject.members) {
        subjectData.subject.members.forEach((m: any) => {
          if (m.user) {
            map.set(m.user.id, m.user.avatarUrl);
            if (m.user._id) map.set(m.user._id, m.user.avatarUrl);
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

  // Clear pending message when real message appears
  useEffect(() => {
    if (pendingMessage && messages.length > 0) {
      const lastUserMsg = messages.filter(m => m.role === 'user').pop();
      if (lastUserMsg && lastUserMsg.content === pendingMessage.content) {
        setPendingMessage(null);
      }
    }
  }, [messages, pendingMessage]);

  const handleSend = async () => {
    if (!inputValue.trim() && !attachedFile) return;

    let messageText = inputValue;
    const currentInput = inputValue;

    // Clear input immediately for better UX
    setInputValue('');

    // If file is attached, upload it first and mention in the message
    if (attachedFile) {
      setUploading(true);
      try {
        const artifact = await uploadArtifactMutation.mutateAsync({ file: attachedFile });
        if (artifact) {
          messageText = `[Attached file: ${attachedFile.name}]\n\n${currentInput}`;
        }
      } catch (err) {
        console.error('File upload failed:', err);
        // Restore input on failure
        setInputValue(currentInput);
        setUploading(false);
        return;
      } finally {
        setUploading(false);
        setAttachedFile(null);
      }
    }

    if (messageText.trim()) {
      // Set pending message for optimistic UI
      setPendingMessage({
        content: messageText.trim(),
        timestamp: new Date()
      });

      // Send the message
      await sendMessage(messageText);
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

  return (
    <div className="bg-room-surface flex h-full flex-col text-zinc-100">
      {/* Header */}
      {/* <div className="flex items-center justify-between border-b border-white/5 bg-bg-300 p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-900/20">
            <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-[#131316]"></div>
          </div>
          <div>
            <h2 className="font-bold text-white">AI Tutor</h2>
            <p className="text-xs text-gray-400">✨ Powered by advanced AI • Always ready to help</p>
          </div>
        </div>

        <button className="flex items-center gap-2 rounded-lg border border-white/10 bg-bg-200 px-3 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:text-white hover:bg-white/5">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Open Panel
          <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
        </button>
      </div> */}

      {/* Messages Area */}
      <div className="scrollbar-hide flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col space-y-6">
        {messages.length === 0 && !isStreaming && (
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
          // User requested: All user messages on right side, AI on left.
          const isUser = msg.role === 'user';
          const isAssistant = msg.role === 'assistant';

          // Identity check for Avatar
          const isActuallyMe = isUser && (msg.user_id === user?._id || String(msg.user_id) === String(user?._id));

          return (
            <div
              key={`${msg.role}-${msg.id || idx}-${idx}`}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {/* Left side Avatar (Only Assistant) */}
              {isAssistant && (
                <div className="bg-room-elevated border-accent/30 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                </div>
              )}

              <div className={`max-w-[80%] space-y-2`}>
                <div
                  className={`flex items-center gap-2 text-xs text-gray-500 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <span className="font-medium text-gray-300">
                    {isUser ? (msg.username || 'User') : 'AI Tutor'}
                  </span>
                  <span>
                    {new Date(msg.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* File Attachment Card */}
                {msg.content.includes('[Attached file:') &&
                  (() => {
                    const fileMatch = msg.content.match(/\[Attached file: ([^\]]+)\]/);
                    const fileName = fileMatch?.[1] || 'File';
                    const isPdf = fileName.toLowerCase().endsWith('.pdf');
                    const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName);

                    return (
                      <div className="bg-room-elevated flex max-w-xs items-center gap-3 rounded-xl border border-white/[0.07] p-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${isPdf ? 'bg-accent/15' : isImage ? 'bg-white/[0.06]' : 'bg-white/[0.06]'
                            }`}
                        >
                          {isPdf ? (
                            <svg
                              className="h-5 w-5 text-red-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                              />
                            </svg>
                          ) : isImage ? (
                            <svg
                              className="h-5 w-5 text-emerald-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="h-5 w-5 text-blue-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">{fileName}</p>
                          <p className="flex items-center gap-1 text-xs text-gray-500">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${isPdf ? 'bg-red-400' : isImage ? 'bg-emerald-400' : 'bg-blue-400'}`}
                            />
                            {isPdf ? 'PDF Document' : isImage ? 'Image' : 'File'}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                {/* Message Content */}
                {(() => {
                  // Remove file attachment prefix from content for display
                  const displayContent = msg.content
                    .replace(/\[Attached file: [^\]]+\]\n*/g, '')
                    .trim();
                  if (!displayContent) return null;

                  return (
                    <div
                      className={`rounded-2xl p-4 text-sm leading-relaxed ${isActuallyMe
                        ? 'border border-[#e94d37]/35 bg-[#1b110f] text-zinc-100'
                        : isAssistant
                          ? 'bg-room-elevated border border-white/[0.08] text-zinc-100'
                          : 'bg-room-card border border-white/[0.08] text-zinc-100'
                        }`}
                    >
                      {/* Check if content has code block */}
                      {displayContent.includes('```') ? (
                        <div className="space-y-3">
                          {displayContent.split(/(```[\s\S]*?```)/g).map((part, i) => {
                            if (part.startsWith('```')) {
                              const match = part.match(/```(\w+)?\n?([\s\S]*?)```/);
                              const lang = match?.[1] || 'code';
                              const code = match?.[2] || part.replace(/```/g, '');
                              return (
                                <div
                                  key={i}
                                  className="bg-room-well overflow-hidden rounded-lg border border-white/[0.08] font-mono text-xs"
                                >
                                  <div className="bg-room-elevated flex items-center justify-between border-b border-white/[0.06] px-4 py-2">
                                    <span className="text-zinc-400">{lang}</span>
                                    <button
                                      type="button"
                                      onClick={() => navigator.clipboard?.writeText(code.trim())}
                                      className="rounded px-2 py-0.5 text-[11px] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
                                    >
                                      Copy
                                    </button>
                                  </div>
                                  <pre className="overflow-x-auto p-4 whitespace-pre-wrap text-zinc-200">
                                    {code.trim()}
                                  </pre>
                                </div>
                              );
                            }
                            return part.trim() ? <p key={i}>{part}</p> : null;
                          })}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{displayContent}</p>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Right side Avatar (Only User) */}
              {isUser && (
                <UserAvatar
                  username={msg.username || 'User'}
                  avatarUrl={msg.user_id ? memberAvatars.get(msg.user_id) : undefined}
                  size="sm"
                />
              )}
            </div>
          );
        })}

        {/* Pending User Message (Optimistic UI) */}
        {pendingMessage && !messages.some(m => m.role === 'user' && m.content === pendingMessage.content) && (
          <div className="flex gap-3 justify-end animate-fadeIn">
            <div className="max-w-[80%] space-y-2">
              <div className="flex items-center gap-2 text-xs text-gray-500 flex-row-reverse">
                <span className="font-medium text-gray-300">{user?.username}</span>
                <span>Sending...</span>
              </div>
              <div className="rounded-2xl border border-[#e94d37]/35 bg-[#1b110f] p-4 text-sm leading-relaxed text-zinc-100 opacity-85">
                <p className="whitespace-pre-wrap">{pendingMessage.content}</p>
              </div>
            </div>
            <div className="bg-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        )}

        {/* Streaming response */}
        {isStreaming && streamingContent && (
          <div className="flex gap-3">
            <div className="bg-room-elevated border-accent/30 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div className="max-w-[80%] space-y-2">
              {/* AI Tutor Label - shown during streaming */}
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="font-medium text-gray-300">AI Tutor</span>
                <span>
                  {new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span className="text-accent flex items-center gap-1">
                  <span className="bg-accent h-1.5 w-1.5 animate-pulse rounded-full"></span>
                  typing
                </span>
              </div>
              {/* Streaming Content */}
              <div className="bg-room-elevated/90 rounded-2xl border border-white/[0.07] p-4 text-sm text-zinc-200">
                <p className="whitespace-pre-wrap">{streamingContent}</p>
                <span className="bg-accent ml-1 inline-block h-4 w-2 animate-pulse"></span>
              </div>
            </div>
          </div>
        )}

        {/* AI Thinking Indicator - Improved Design */}
        {sending && !streamingContent && (
          <div className="flex gap-3 animate-fadeIn">
            <div className="bg-room-elevated border-accent/30 text-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
              <svg className="h-4 w-4 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <div className="max-w-[80%] space-y-2">
              {/* AI Tutor Label - shown during thinking */}
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="font-medium text-gray-300">AI Tutor</span>
                <span>
                  {new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              {/* Thinking Indicator */}
              <div className="bg-room-elevated/90 flex items-center gap-3 rounded-2xl border border-white/[0.07] px-4 py-3">
                <span className="text-sm text-zinc-400">AI is thinking</span>
                <div className="flex items-center gap-1">
                  <div
                    className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full"
                    style={{ animationDelay: '0ms' }}
                  />
                  <div
                    className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full"
                    style={{ animationDelay: '150ms' }}
                  />
                  <div
                    className="bg-accent h-1.5 w-1.5 animate-bounce rounded-full"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="shrink-0 px-4 pt-2 pb-4 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
        {/* Attached File Preview */}
        {attachedFile && (
          <div className="bg-room-elevated mb-3 flex items-center gap-3 rounded-xl border border-white/[0.08] p-3">
            <div className="bg-accent/15 flex h-10 w-10 items-center justify-center rounded">
              <svg
                className="text-accent h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{attachedFile.name}</p>
              <p className="text-xs text-gray-500">{(attachedFile.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              onClick={removeAttachment}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        )}

        <div className="bg-room-well focus-within:border-accent/50 relative flex items-center rounded-xl border border-white/[0.08] p-2 pl-4 transition-colors">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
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
            accept="image/*,.pdf,.txt,.js,.ts,.py,.java,.cpp,.c"
          />
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask the AI tutor..."
            className="scrollbar-hide w-full resize-none bg-transparent px-4 py-3 text-sm text-white placeholder-gray-500 outline-none"
            rows={1}
            style={{ minHeight: '44px' }}
            disabled={isLoading}
          />

          <div className="flex items-center justify-between px-2 pb-1">
            <div className="flex items-center gap-2">
              <button
                onClick={handleSend}
                disabled={(!inputValue.trim() && !attachedFile) || isLoading}
                className="from-accent to-accent-dark shadow-accent/20 flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br text-white shadow-lg transition-all hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <svg
                    className="h-4 w-4 rotate-45"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

