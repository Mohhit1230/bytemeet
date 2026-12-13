/**
 * Message List Component
 *
 * WhatsApp-style chronological message list with date separator pills
 * and consistent vertical bubble spacing
 */

'use client';

import { useState } from 'react';
import { MessageBubble, type ChatMessageItem } from './MessageBubble';
import { formatChatDateDivider, getChatDateKey } from '@/lib/chatFormat';

interface MessageListProps {
  messages: ChatMessageItem[];
  loading: boolean;
  memberAvatars?: Map<string, string>;
  skipInitialAnimation?: boolean;
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function MessageList({
  messages,
  loading,
  memberAvatars,
  skipInitialAnimation = false,
}: MessageListProps) {
  const [initialIds] = useState<Set<string>>(() =>
    skipInitialAnimation ? new Set(messages.map((m) => m.id)) : new Set()
  );

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-20">
        <div className="space-y-3 text-center">
          <div className="relative mx-auto h-10 w-10">
            <div className="border-accent/20 absolute inset-0 rounded-full border-2" />
            <div className="border-accent absolute inset-0 animate-spin rounded-full border-2 border-t-transparent" />
          </div>
          <p className="text-xs text-zinc-400">Loading group messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col pb-4">
      {messages.map((message, index) => {
        const prev = index > 0 ? messages[index - 1] : null;
        const currentDateKey = getChatDateKey(message.created_at);
        const prevDateKey = prev ? getChatDateKey(prev.created_at) : '';
        const showDateDivider = !prev || currentDateKey !== prevDateKey;

        const prevTime = prev ? new Date(prev.created_at).getTime() : 0;
        const currTime = new Date(message.created_at).getTime();

        const sameSenderAsPrev =
          !showDateDivider &&
          Boolean(prev) &&
          String(prev?.user_id) === String(message.user_id) &&
          Math.abs(currTime - prevTime) <= GROUP_WINDOW_MS;

        const spacingClass =
          index === 0 || showDateDivider
            ? ''
            : sameSenderAsPrev
              ? 'mt-1.5'
              : 'mt-3.5';

        const shouldAnimate = !initialIds.has(message.id);

        return (
          <div key={message.id}>
            {showDateDivider && (
              <div className="my-4 flex items-center justify-center">
                <span className="rounded-lg border border-white/[0.08] bg-[#0a0c12] px-3 py-1 text-[11px] font-medium text-zinc-400 shadow-sm">
                  {formatChatDateDivider(message.created_at)}
                </span>
              </div>
            )}

            <MessageBubble
              message={message}
              delay={shouldAnimate ? Math.min(index, 6) * 0.025 : 0}
              avatarUrl={memberAvatars?.get(message.user_id)}
              animate={shouldAnimate}
              isFirstInGroup={!sameSenderAsPrev}
              spacingClass={spacingClass}
            />
          </div>
        );
      })}
    </div>
  );
}

export default MessageList;
