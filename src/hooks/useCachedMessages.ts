/**
 * useCachedMessages Hook
 *
 * Message caching for better performance (placeholder for Redis integration)
 * Currently uses in-memory caching, can be upgraded to Redis later
 */

'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from 'react';
import { getRoomCache, setRoomCache, removeRoomCache } from '@/lib/roomSessionCache';

interface Message {
  id: string;
  subject_id: string;
  user_id: string;
  username: string;
  content: string;
  message_type: 'text' | 'file' | 'image';
  created_at: string;
}

interface CacheEntry {
  messages: Message[];
  timestamp: number;
}

const CACHE_DURATION = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds
const MAX_CACHED_MESSAGES = 100;

export function useCachedMessages(subjectId: string) {
  const [cachedMessages, setCachedMessages] = useState<Message[]>([]);

  /**
   * Get messages from sessionStorage cache
   */
  const getFromCache = useCallback((): Message[] | null => {
    const entry = getRoomCache<CacheEntry>(subjectId, 'friend_messages');

    if (!entry) return null;

    // Check if cache is still valid (within 2 days)
    const isExpired = Date.now() - entry.timestamp > CACHE_DURATION;

    if (isExpired) {
      removeRoomCache(subjectId, 'friend_messages');
      return null;
    }

    return entry.messages;
  }, [subjectId]);

  /**
   * Save messages to sessionStorage cache
   */
  const saveToCache = useCallback(
    (messages: Message[]) => {
      // Only cache the most recent messages
      const messagesToCache = messages.slice(-MAX_CACHED_MESSAGES);

      setRoomCache<CacheEntry>(subjectId, 'friend_messages', {
        messages: messagesToCache,
        timestamp: Date.now(),
      });

      setCachedMessages(messagesToCache);
    },
    [subjectId]
  );

  /**
   * Add a single message to sessionStorage cache
   */
  const addMessageToCache = useCallback(
    (message: Message) => {
      const entry = getRoomCache<CacheEntry>(subjectId, 'friend_messages');
      const existing = entry ? entry.messages : [];

      if (existing.some((m) => m.id === message.id)) {
        return;
      }

      const updatedMessages = [...existing, message].slice(-MAX_CACHED_MESSAGES);

      setRoomCache<CacheEntry>(subjectId, 'friend_messages', {
        messages: updatedMessages,
        timestamp: Date.now(),
      });

      setCachedMessages(updatedMessages);
    },
    [subjectId]
  );

  /**
   * Clear cache for subject
   */
  const clearCache = useCallback(() => {
    removeRoomCache(subjectId, 'friend_messages');
    setCachedMessages([]);
  }, [subjectId]);

  /**
   * Load cached messages on mount
   */
  useEffect(() => {
    const cached = getFromCache();
    if (cached) {
      setCachedMessages((prev) => {
        // Prevent unnecessary updates
        if (prev.length === cached.length && prev[0]?.id === cached[0]?.id) {
          return prev;
        }
        return cached;
      });
    }
  }, [getFromCache]);

  return {
    cachedMessages,
    getFromCache,
    saveToCache,
    addMessageToCache,
    clearCache,
  };
}

export default useCachedMessages;

/**
 * TODO: Redis Integration
 *
 * To upgrade to Redis:
 * 1. Install Redis client: npm install ioredis
 * 2. Create Redis connection in backend
 * 3. Create API endpoints:
 *    - GET /api/cache/messages/:subjectId
 *    - POST /api/cache/messages/:subjectId
 * 4. Replace in-memory Map with Redis calls
 * 5. Use Redis TTL for automatic expiration
 *
 * Benefits:
 * - Persistent cache across sessions
 * - Shared cache between users
 * - Better performance with large datasets
 * - Automatic cleanup with TTL
 */
