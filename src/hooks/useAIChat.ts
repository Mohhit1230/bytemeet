/**
 * useAIChat Hook
 *
 * Hook for managing AI chat with real-time sync via Supabase
 */

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { sendToAI, extractArtifacts, type AIMessage, type Artifact } from '@/services/ai.service';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface ChatMessage {
  id: string;
  subject_id: string;
  user_id: string | null;
  username: string | null;
  content: string;
  role: 'user' | 'assistant';
  created_at: string;
}

export function useAIChat(subjectId: string) {
  const { user } = useAuth();
  const initialCached = subjectId ? getRoomCache<ChatMessage[]>(subjectId, 'ai_messages') : null;
  const [messages, setMessages] = useState<ChatMessage[]>(initialCached ?? []);
  const [loading, setLoading] = useState(initialCached === null);
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Use a ref to track if we're currently in a send operation
  // Real-time handler will skip adding messages during send
  const isSendingRef = useRef(false);

  // Track IDs of messages we've added locally
  const addedMessageIds = useRef<Set<string>>(new Set());
  const messagesRef = useRef<ChatMessage[]>(initialCached ?? []);

  const appendMessage = useCallback(
    (newMessage: ChatMessage) => {
      if (messagesRef.current.some((m) => m.id === newMessage.id)) return;
      const next = [...messagesRef.current, newMessage].slice(-50);
      messagesRef.current = next;
      setMessages(next);
      setRoomCache(subjectId, 'ai_messages', next);
    },
    [subjectId]
  );

  /**
   * Fetch messages from Supabase (served from sessionStorage after first load)
   */
  const fetchMessages = useCallback(
    async (force = false) => {
      try {
        setError(null);

        if (!force) {
          const cached = getRoomCache<ChatMessage[]>(subjectId, 'ai_messages');
          if (cached !== null) {
            messagesRef.current = cached;
            setMessages(cached);
            setLoading(false);
            return;
          }
        }

        setLoading(true);

        const { data, error: fetchError } = await supabase
          .from('ai_messages')
          .select('*')
          .eq('subject_id', subjectId)
          .order('created_at', { ascending: true })
          .limit(50);

        if (fetchError) throw fetchError;

        const messageData = data || [];
        messagesRef.current = messageData;
        setMessages(messageData);
        setRoomCache(subjectId, 'ai_messages', messageData);
        // Clear tracked IDs
        addedMessageIds.current.clear();
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error');
        console.error('Fetch AI messages error:', e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [subjectId]
  );

  /**
   * Send message to AI
   */
  const sendMessage = useCallback(
    async (content: string) => {
      if (!user || !content.trim() || sending) return;

      try {
        setSending(true);
        isSendingRef.current = true;
        setError(null);
        setStreamingContent('');
        setIsStreaming(true);

        // Save user message to Supabase
        const userMessage = {
          subject_id: subjectId,
          user_id: user._id,
          username: user.username,
          content: content.trim(),
          role: 'user' as const,
        };

        const { data: savedUserMsg, error: userMsgError } = await supabase
          .from('ai_messages')
          .insert(userMessage)
          .select()
          .single();

        if (userMsgError) throw userMsgError;

        // Track this ID and add to local state + sessionStorage
        addedMessageIds.current.add(savedUserMsg.id);
        appendMessage(savedUserMsg);

        // Prepare messages for AI
        const aiMessages: AIMessage[] = messages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
          username: m.username || undefined,
        }));
        aiMessages.push({
          role: 'user',
          content: content.trim(),
          username: user.username,
        });

        // Get AI response with streaming
        let fullResponse = '';
        const { content: aiContent, artifacts: extractedArtifacts } = await sendToAI(
          aiMessages,
          (chunk) => {
            fullResponse += chunk;
            setStreamingContent(fullResponse);
          }
        );

        // Save AI response to Supabase
        const aiMessage = {
          subject_id: subjectId,
          user_id: null,
          username: 'AI Tutor',
          content: aiContent,
          role: 'assistant' as const,
        };

        const { data: savedAiMsg, error: aiMsgError } = await supabase
          .from('ai_messages')
          .insert(aiMessage)
          .select()
          .single();

        if (aiMsgError) throw aiMsgError;

        // Track this ID and add to local state + sessionStorage
        addedMessageIds.current.add(savedAiMsg.id);
        appendMessage(savedAiMsg);

        // Clear streaming state after message is added
        setIsStreaming(false);
        setStreamingContent('');

        // Update artifacts
        if (extractedArtifacts.length > 0) {
          setArtifacts((prev) => [...prev, ...extractedArtifacts]);
        }
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error('Unknown error');
        console.error('Send AI message error:', e);
        setError(e.message);
        setIsStreaming(false);
        setStreamingContent('');
      } finally {
        setSending(false);
        // Add a small delay before allowing real-time to add messages again
        setTimeout(() => {
          isSendingRef.current = false;
        }, 1000);
      }
    },
    [user, subjectId, messages, sending, appendMessage]
  );

  /**
   * Subscribe to real-time updates
   */
  useEffect(() => {
    fetchMessages();

    const channel = supabase
      .channel(`ai_messages:${subjectId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ai_messages',
          filter: `subject_id=eq.${subjectId}`,
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;

          // Skip if we're currently sending (we'll add the message ourselves)
          if (isSendingRef.current) {
            return;
          }

          // Skip if we've already added this message locally
          if (addedMessageIds.current.has(newMessage.id)) {
            return;
          }

          // Only add if not already in the list
          appendMessage(newMessage);

          // Extract artifacts from new messages
          if (newMessage.role === 'assistant') {
            const newArtifacts = extractArtifacts(newMessage.content);
            if (newArtifacts.length > 0) {
              setArtifacts((prev) => [...prev, ...newArtifacts]);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [subjectId, fetchMessages, appendMessage]);

  /**
   * Clear artifacts
   */
  const clearArtifacts = useCallback(() => {
    setArtifacts([]);
  }, []);

  const refetch = useCallback(() => fetchMessages(true), [fetchMessages]);

  return {
    messages,
    loading,
    sending,
    isStreaming,
    streamingContent,
    artifacts,
    error,
    sendMessage,
    clearArtifacts,
    refetch,
  };
}

export default useAIChat;
