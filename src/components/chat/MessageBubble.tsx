/**
 * Message Bubble Component
 *
 * WhatsApp-style chat bubble:
 * - Outgoing (own/host) messages: right-aligned, no "You" label, no avatar, double-check + time inside bottom-right
 * - Incoming messages: left-aligned, avatar + colored sender name on first message of consecutive group, time inside bottom-right
 * - Supports text, emojis, voice notes, images, videos, and downloadable file attachments
 */

'use client';

import { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { formatChatClockTime, getSenderColorClass } from '@/lib/chatFormat';
import { parseChatMessageContent } from '@/lib/chatMedia';
import { ChatAttachmentView } from './ChatComposerActions';

export interface ChatMessageItem {
  id: string;
  user_id: string;
  username: string;
  avatar_url?: string;
  content: string;
  message_type: 'text' | 'file' | 'image';
  created_at: string;
}

interface MessageBubbleProps {
  message: ChatMessageItem;
  delay?: number;
  avatarUrl?: string;
  animate?: boolean;
  isFirstInGroup?: boolean;
  spacingClass?: string;
}

export function MessageBubble({
  message,
  delay = 0,
  avatarUrl,
  animate = true,
  isFirstInGroup = true,
  spacingClass = 'mt-3.5',
}: MessageBubbleProps) {
  const { user } = useAuth();
  const bubbleRef = useRef<HTMLDivElement>(null);

  const currentUserId = user?.id || user?._id;
  const isOwnMessage = Boolean(
    currentUserId && String(currentUserId) === String(message.user_id)
  );

  useEffect(() => {
    if (animate && bubbleRef.current) {
      gsap.fromTo(
        bubbleRef.current,
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, delay, ease: 'power2.out' }
      );
    }
  }, [delay, animate]);

  const timeLabel = formatChatClockTime(message.created_at);
  const senderColor = getSenderColorClass(message.username || 'Member');
  const { attachments, text } = parseChatMessageContent(message.content);

  return (
    <div
      ref={bubbleRef}
      className={`flex items-end gap-2 ${isOwnMessage ? 'justify-end' : 'justify-start'} ${spacingClass}`}
    >
      {/* Left Avatar Slot (Incoming messages only; spacer keeps consecutive bubbles aligned) */}
      {!isOwnMessage && (
        <div className="w-8 shrink-0">
          {isFirstInGroup ? (
            <UserAvatar
              username={message.username}
              avatarUrl={avatarUrl || message.avatar_url}
              size="sm"
            />
          ) : null}
        </div>
      )}

      {/* Bubble */}
      <div
        className={`relative max-w-[78%] min-w-[82px] px-3.5 py-2 shadow-sm sm:max-w-[68%] ${
          isOwnMessage
            ? `border border-[#e94d37]/30 bg-[#221311] text-zinc-100 ${
                isFirstInGroup ? 'rounded-2xl rounded-tr-[4px]' : 'rounded-2xl'
              }`
            : `border border-white/[0.08] bg-[#131722] text-zinc-100 ${
                isFirstInGroup ? 'rounded-2xl rounded-tl-[4px]' : 'rounded-2xl'
              }`
        }`}
      >
        {/* Sender Name inside first incoming bubble of group */}
        {!isOwnMessage && isFirstInGroup && (
          <p className={`mb-1 text-[11px] font-semibold ${senderColor}`}>
            {message.username}
          </p>
        )}

        {/* Uploaded Attachments (Voice note, Image, Video, File) */}
        {attachments.length > 0 && (
          <div className="space-y-1.5">
            {attachments.map((att, idx) => (
              <ChatAttachmentView key={`${att.name}-${idx}`} attachment={att} />
            ))}
          </div>
        )}

        {/* Message Text + Bottom-Right Timestamp */}
        {text ? (
          <div className="flow-root text-[13.5px] leading-relaxed wrap-break-word whitespace-pre-wrap">
            <span>{text}</span>
            <span
              className={`float-right mt-2 ml-3 inline-flex items-center gap-1 text-[10px] leading-none select-none ${
                isOwnMessage ? 'text-zinc-400' : 'text-zinc-500'
              }`}
            >
              <span>{timeLabel}</span>
              {isOwnMessage && (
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
              )}
            </span>
          </div>
        ) : (
          <div
            className={`flex items-center justify-end gap-1 pt-0.5 text-[10px] leading-none select-none ${
              isOwnMessage ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          >
            <span>{timeLabel}</span>
            {isOwnMessage && (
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
