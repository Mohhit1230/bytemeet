'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export interface RoomUnreadCounts {
  ai: number;
  chat: number;
}

interface UseRoomUnreadChatsOptions {
  subjectId: string;
  isAiVisible: boolean;
  isChatVisible: boolean;
}

interface StoredReadTimestamps {
  ai?: string;
  chat?: string;
}

interface FriendMsgRow {
  id: string;
  subject_id: string;
  user_id: string;
  username: string;
  content: string;
  message_type: 'text' | 'file' | 'image';
  created_at: string;
}

interface AIMsgRow {
  id: string;
  subject_id: string;
  user_id: string | null;
  username: string | null;
  content: string;
  role: 'user' | 'assistant';
  created_at: string;
}

function getReadStorageKey(userId: string, subjectId: string): string {
  return `bytemeet_chat_read_${userId || 'anon'}_${subjectId}`;
}

function readStoredTimestamps(key: string): StoredReadTimestamps {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as StoredReadTimestamps) : {};
  } catch {
    return {};
  }
}

function writeStoredTimestamp(key: string, kind: 'ai' | 'chat', isoTimestamp: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readStoredTimestamps(key);
    localStorage.setItem(key, JSON.stringify({ ...current, [kind]: isoTimestamp }));
  } catch {
    // Ignore storage errors
  }
}

export function useRoomUnreadChats({
  subjectId,
  isAiVisible,
  isChatVisible,
}: UseRoomUnreadChatsOptions) {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id || '';
  const storageKey = getReadStorageKey(currentUserId, subjectId);

  const [unreadCounts, setUnreadCounts] = useState<RoomUnreadCounts>({ ai: 0, chat: 0 });
  const visibilityRef = useRef({ ai: isAiVisible, chat: isChatVisible });

  useEffect(() => {
    visibilityRef.current = { ai: isAiVisible, chat: isChatVisible };
    if (subjectId && isAiVisible) {
      writeStoredTimestamp(storageKey, 'ai', new Date().toISOString());
    }
    if (subjectId && isChatVisible) {
      writeStoredTimestamp(storageKey, 'chat', new Date().toISOString());
    }
  }, [isAiVisible, isChatVisible, storageKey, subjectId]);

  const markChatRead = useCallback(
    (kind: 'ai' | 'chat') => {
      if (!subjectId) return;
      writeStoredTimestamp(storageKey, kind, new Date().toISOString());
      setUnreadCounts((prev) => (prev[kind] === 0 ? prev : { ...prev, [kind]: 0 }));
    },
    [storageKey, subjectId]
  );

  // Load initial unread counts & subscribe to live messages while inside the room
  useEffect(() => {
    if (!subjectId) return;

    let cancelled = false;

    const loadInitialUnread = async () => {
      const stored = readStoredTimestamps(storageKey);

      const [friendRes, aiRes] = await Promise.all([
        supabase
          .from('friend_messages')
          .select('id, user_id, created_at')
          .eq('subject_id', subjectId)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('ai_messages')
          .select('id, user_id, role, created_at')
          .eq('subject_id', subjectId)
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      if (cancelled) return;

      let nextChatUnread = 0;
      if (!visibilityRef.current.chat && friendRes.data) {
        const lastChatRead = stored.chat;
        nextChatUnread = friendRes.data.filter((row) => {
          const isFromMe = currentUserId && String(row.user_id) === String(currentUserId);
          if (isFromMe) return false;
          return !lastChatRead || row.created_at > lastChatRead;
        }).length;
      } else if (visibilityRef.current.chat && friendRes.data?.[0]?.created_at) {
        writeStoredTimestamp(storageKey, 'chat', friendRes.data[0].created_at);
      }

      let nextAiUnread = 0;
      if (!visibilityRef.current.ai && aiRes.data) {
        const lastAiRead = stored.ai;
        nextAiUnread = aiRes.data.filter((row) => {
          const isFromMe =
            row.role === 'user' &&
            Boolean(currentUserId && row.user_id && String(row.user_id) === String(currentUserId));
          if (isFromMe) return false;
          return !lastAiRead || row.created_at > lastAiRead;
        }).length;
      } else if (visibilityRef.current.ai && aiRes.data?.[0]?.created_at) {
        writeStoredTimestamp(storageKey, 'ai', aiRes.data[0].created_at);
      }

      setUnreadCounts({ ai: nextAiUnread, chat: nextChatUnread });
    };

    loadInitialUnread();

    const channel = supabase
      .channel(`room_unread:${subjectId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friend_messages',
          filter: `subject_id=eq.${subjectId}`,
        },
        (payload) => {
          const newMsg = payload.new as FriendMsgRow;

          const existingCache = getRoomCache<{ messages: FriendMsgRow[]; timestamp: number }>(
            subjectId,
            'friend_messages'
          );
          if (existingCache && !existingCache.messages.some((m) => m.id === newMsg.id)) {
            setRoomCache(subjectId, 'friend_messages', {
              messages: [...existingCache.messages, newMsg].slice(-100),
              timestamp: Date.now(),
            });
          }

          const isFromMe = Boolean(
            currentUserId && String(newMsg.user_id) === String(currentUserId)
          );
          if (visibilityRef.current.chat || isFromMe) {
            writeStoredTimestamp(storageKey, 'chat', newMsg.created_at);
            return;
          }

          setUnreadCounts((prev) => ({ ...prev, chat: prev.chat + 1 }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ai_messages',
          filter: `subject_id=eq.${subjectId}`,
        },
        (payload) => {
          const newMsg = payload.new as AIMsgRow;

          const existingAiCache = getRoomCache<AIMsgRow[]>(subjectId, 'ai_messages');
          if (existingAiCache && !existingAiCache.some((m) => m.id === newMsg.id)) {
            setRoomCache(
              subjectId,
              'ai_messages',
              [...existingAiCache, newMsg].slice(-50)
            );
          }

          const isFromMe =
            newMsg.role === 'user' &&
            Boolean(currentUserId && newMsg.user_id && String(newMsg.user_id) === String(currentUserId));
          if (visibilityRef.current.ai || isFromMe) {
            writeStoredTimestamp(storageKey, 'ai', newMsg.created_at);
            return;
          }

          setUnreadCounts((prev) => ({ ...prev, ai: prev.ai + 1 }));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [subjectId, currentUserId, storageKey]);

  const effectiveUnread: RoomUnreadCounts = {
    ai: isAiVisible ? 0 : unreadCounts.ai,
    chat: isChatVisible ? 0 : unreadCounts.chat,
  };

  return { unreadCounts: effectiveUnread, markChatRead };
}
