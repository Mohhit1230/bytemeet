export type RoomCacheKey =
  | 'friend_messages'
  | 'ai_messages'
  | 'artifacts'
  | 'video_token'
  | 'friend_chat_animated'
  | 'ai_chat_animated';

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
