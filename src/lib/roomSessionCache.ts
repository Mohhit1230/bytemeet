export type RoomCacheKey =
  | 'friend_messages'
  | 'ai_messages'
  | 'artifacts'
  | 'video_token'
  | 'friend_chat_animated'
  | 'ai_chat_animated'
  | 'subject'
  | 'pending_requests';

function buildKey(subjectId: string, key: RoomCacheKey): string {
  return `bytemeet:room:${subjectId}:${key}`;
}

export function getRoomCache<T>(subjectId: string, key: RoomCacheKey): T | null {
  if (typeof window === 'undefined' || !subjectId) return null;

  try {
    const raw = window.sessionStorage.getItem(buildKey(subjectId, key));
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`[roomSessionCache] Failed to read ${key}:`, error);
    return null;
  }
}

export function setRoomCache<T>(subjectId: string, key: RoomCacheKey, value: T): void {
  if (typeof window === 'undefined' || !subjectId) return;

  try {
    window.sessionStorage.setItem(buildKey(subjectId, key), JSON.stringify(value));
  } catch (error) {
    console.warn(`[roomSessionCache] Failed to write ${key}:`, error);
  }
}

export function removeRoomCache(subjectId: string, key: RoomCacheKey): void {
  if (typeof window === 'undefined' || !subjectId) return;

  try {
    window.sessionStorage.removeItem(buildKey(subjectId, key));
  } catch (error) {
    console.warn(`[roomSessionCache] Failed to remove ${key}:`, error);
  }
}

const DASHBOARD_SUBJECTS_PREFIX = 'bytemeet:dashboard:';

function buildDashboardSubjectsKey(userId: string): string {
  return `${DASHBOARD_SUBJECTS_PREFIX}${userId}:subjects`;
}

export function getDashboardSubjectsCache<T>(userId: string): T | null {
  if (typeof window === 'undefined' || !userId) return null;

  try {
    const raw = window.sessionStorage.getItem(buildDashboardSubjectsKey(userId));
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn('[roomSessionCache] Failed to read dashboard subjects:', error);
    return null;
  }
}

export function setDashboardSubjectsCache<T>(userId: string, value: T): void {
  if (typeof window === 'undefined' || !userId) return;

  try {
    window.sessionStorage.setItem(buildDashboardSubjectsKey(userId), JSON.stringify(value));
  } catch (error) {
    console.warn('[roomSessionCache] Failed to write dashboard subjects:', error);
  }
}

export function clearDashboardSubjectsCache(userId?: string): void {
  if (typeof window === 'undefined') return;

  try {
    if (userId) {
      window.sessionStorage.removeItem(buildDashboardSubjectsKey(userId));
      return;
    }

    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(DASHBOARD_SUBJECTS_PREFIX)) {
        window.sessionStorage.removeItem(k);
      }
    }
  } catch (error) {
    console.warn('[roomSessionCache] Failed to clear dashboard subjects:', error);
  }
}

const SESSION_USER_KEY = 'bytemeet:session:me';
const NOTIFICATIONS_PREFIX = 'bytemeet:notifications:';

export function getSessionUserCache<T>(): T | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(SESSION_USER_KEY);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn('[roomSessionCache] Failed to read session user:', error);
    return null;
  }
}

export function setSessionUserCache<T>(user: T): void {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.warn('[roomSessionCache] Failed to write session user:', error);
  }
}

export function clearSessionUserCache(): void {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.removeItem(SESSION_USER_KEY);
  } catch (error) {
    console.warn('[roomSessionCache] Failed to clear session user:', error);
  }
}

export function getSessionNotificationsCache<T>(userId: string): T | null {
  if (typeof window === 'undefined' || !userId) return null;

  try {
    const raw = window.sessionStorage.getItem(`${NOTIFICATIONS_PREFIX}${userId}`);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn('[roomSessionCache] Failed to read notifications:', error);
    return null;
  }
}

export function setSessionNotificationsCache<T>(userId: string, value: T): void {
  if (typeof window === 'undefined' || !userId) return;

  try {
    window.sessionStorage.setItem(`${NOTIFICATIONS_PREFIX}${userId}`, JSON.stringify(value));
  } catch (error) {
    console.warn('[roomSessionCache] Failed to write notifications:', error);
  }
}

export function clearAllSessionCaches(): void {
  if (typeof window === 'undefined') return;

  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith('bytemeet:')) {
        window.sessionStorage.removeItem(k);
      }
    }
  } catch (error) {
    console.warn('[roomSessionCache] Failed to clear session caches:', error);
  }
}
