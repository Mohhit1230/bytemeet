/**
 * useSupabaseChat Hook
 *
 * Real-time chat hook using Supabase subscriptions
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { useCachedMessages } from '@/hooks/useCachedMessages';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Message {
  id: string;
  subject_id: string;
  user_id: string;
  username: string;
  content: string;
  message_type: 'text' | 'file' | 'image';
  created_at: string;
}

export function useSupabaseChat(subjectId: string) {
  const { user } = useAuth();
  const {
    cachedMessages: _cachedMessages,
    getFromCache,
    saveToCache,
    addMessageToCache,
  } = useCachedMessages(subjectId);
  const initialCached = getFromCache();
  const [messages, setMessages] = useState<Message[]>(initialCached ?? []);
  const [loading, setLoading] = useState(initialCached === null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch initial messages (served from sessionStorage after first load)
   */
  const fetchMessages = useCallback(
    async (force = false) => {
      try {
        setError(null);

        if (!force) {
          const cached = getFromCache();
          if (cached !== null) {
            setMessages(cached);
            setLoading(false);
            return;
          }
        }

        setLoading(true);

        // No cache (or forced refresh), fetch from Supabase
        const { data, error: fetchError } = await supabase
          .from('friend_messages')
          .select('*')
          .eq('subject_id', subjectId)
          .order('created_at', { ascending: true })
          .limit(100);

        if (fetchError) throw fetchError;

        const messageData = data || [];
        setMessages(messageData);
        saveToCache(messageData);
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error');
        console.error('Fetch messages error:', e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [subjectId, getFromCache, saveToCache]
  );

  /**
   * Send a message
   */
  const sendMessage = useCallback(
    async (content: string, messageType: 'text' | 'file' | 'image' = 'text') => {
      if (!user || !content.trim()) return;

      try {
        const { error: insertError } = await supabase.from('friend_messages').insert({
          subject_id: subjectId,
          user_id: user._id,
          username: user.username,
          content: content.trim(),
          message_type: messageType,
        });

        if (insertError) throw insertError;
      } catch (err: unknown) {
        console.error('Send message error:', err);
        throw err;
      }
    },
    [user, subjectId]
  );

  /**
   * Subscribe to real-time updates
   */
  useEffect(() => {
    fetchMessages();

    const channel = supabase
      .channel(`friend_messages:${subjectId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friend_messages',
          filter: `subject_id=eq.${subjectId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === newMessage.id) ? prev : [...prev, newMessage]
          );
          addMessageToCache(newMessage);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId, fetchMessages]);

  const refetch = useCallback(() => fetchMessages(true), [fetchMessages]);

  return {
    messages,
    loading,
    error,
    sendMessage,
    refetch,
  };
}

export default useSupabaseChat;
