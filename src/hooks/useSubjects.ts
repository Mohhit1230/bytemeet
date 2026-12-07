/**
 * useSubjects Hook (GraphQL Version)
 *
 * Hook for managing subjects/rooms using GraphQL
 * Drop-in replacement for REST-based useSubjects
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { useAuth } from '@/hooks/useAuth';
import {
  getDashboardSubjectsCache,
  setDashboardSubjectsCache,
  clearDashboardSubjectsCache,
  getRoomCache,
  setRoomCache,
  removeRoomCache,
} from '@/lib/roomSessionCache';
import {
  GET_MY_SUBJECTS,
  GET_SUBJECT,
  CREATE_SUBJECT,
  UPDATE_SUBJECT,
  DELETE_SUBJECT,
  JOIN_SUBJECT,
  REGENERATE_INVITE_CODE,
  APPROVE_JOIN_REQUEST,
  REJECT_JOIN_REQUEST,
  REMOVE_MEMBER,
} from '@/lib/graphql/operations';

// =============================================================================
// TYPES
// =============================================================================

interface SubjectOwner {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string;
}

interface SubjectMember {
  id: string;
  user: {
    id: string;
    username: string;
    email: string;
    avatarUrl?: string;
  };
  role: 'owner' | 'member';
  status: 'approved' | 'pending';
  joinedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  inviteCode: string;
  owner: SubjectOwner;
  members: SubjectMember[];
  memberCount: number;
  myRole?: 'owner' | 'member';
  myStatus?: 'approved' | 'pending';
  createdAt: string;
}

interface CachedSubjectsData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  owned: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  joined: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pending: any[];
}

export function useSubjects() {
  const client = useApolloClient();
  const { user } = useAuth();
  const userId = user?.id || user?._id || '';

  const [sessionSubjects, setSessionSubjects] = useState<CachedSubjectsData | null>(() =>
    userId ? getDashboardSubjectsCache<CachedSubjectsData>(userId) : null
  );
  const [refetching, setRefetching] = useState(false);

  const hasInitialSessionCache = useMemo(
    () => Boolean(userId && getDashboardSubjectsCache<CachedSubjectsData>(userId) !== null),
    [userId]
  );

  useEffect(() => {
    setSessionSubjects(userId ? getDashboardSubjectsCache<CachedSubjectsData>(userId) : null);
  }, [userId]);

  // Query my subjects (skipped when already cached in sessionStorage)
  const {
    data,
    loading: queryLoading,
    error,
  } = useQuery<any>(GET_MY_SUBJECTS, {
    skip: !userId || hasInitialSessionCache,
    fetchPolicy: 'cache-first',
  });

  // Persist first fetch into sessionStorage
  useEffect(() => {
    if (!userId || !data?.mySubjects) return;
    const payload: CachedSubjectsData = {
      owned: data.mySubjects.owned || [],
      joined: data.mySubjects.joined || [],
      pending: data.mySubjects.pending || [],
    };
    setSessionSubjects(payload);
    setDashboardSubjectsCache(userId, payload);
  }, [userId, data]);

  // Debug logging
  console.log('[useSubjects] loading:', queryLoading, 'data:', data, 'error:', error?.message);

  // Mutations
  const [createMutation] = useMutation<any>(CREATE_SUBJECT);
  const [updateMutation] = useMutation<any>(UPDATE_SUBJECT);
  const [deleteMutation] = useMutation<any>(DELETE_SUBJECT);
  const [joinMutation] = useMutation<any>(JOIN_SUBJECT);
  const [regenerateMutation] = useMutation<any>(REGENERATE_INVITE_CODE);
  const [approveMutation] = useMutation<any>(APPROVE_JOIN_REQUEST);
  const [rejectMutation] = useMutation<any>(REJECT_JOIN_REQUEST);
  const [removeMutation] = useMutation<any>(REMOVE_MEMBER);

  // Create subject
  const createSubject = useCallback(
    async (name: string, description?: string) => {
      const { data } = await createMutation({
        variables: { input: { name, description } },
        refetchQueries: [{ query: GET_MY_SUBJECTS }],
      });
      clearDashboardSubjectsCache(userId || undefined);
      return data?.createSubject;
    },
    [createMutation, userId]
  );

  // Update subject
  const updateSubject = useCallback(
    async (id: string, updates: { name?: string; description?: string }) => {
      const { data } = await updateMutation({
        variables: { id, input: updates },
        refetchQueries: [{ query: GET_SUBJECT, variables: { id } }],
      });
      clearDashboardSubjectsCache(userId || undefined);
      removeRoomCache(id, 'subject');
      return data?.updateSubject;
    },
    [updateMutation, userId]
  );

  // Delete subject
  const deleteSubject = useCallback(
    async (id: string) => {
      await deleteMutation({
        variables: { id },
        refetchQueries: [{ query: GET_MY_SUBJECTS }],
      });
      clearDashboardSubjectsCache(userId || undefined);
      removeRoomCache(id, 'subject');
    },
    [deleteMutation, userId]
  );

  // Join subject
  const joinSubject = useCallback(
    async (inviteCode: string) => {
      const { data } = await joinMutation({
        variables: { inviteCode },
        refetchQueries: [{ query: GET_MY_SUBJECTS }],
      });
      clearDashboardSubjectsCache(userId || undefined);
      return data?.joinSubject;
    },
    [joinMutation, userId]
  );

  // Regenerate invite code
  const regenerateInviteCode = useCallback(
    async (subjectId: string) => {
      const { data } = await regenerateMutation({
        variables: { subjectId },
      });
      removeRoomCache(subjectId, 'subject');
      return data?.regenerateInviteCode;
    },
    [regenerateMutation]
  );

  // Approve join request
  const approveJoinRequest = useCallback(
    async (subjectId: string, userId: string) => {
      await approveMutation({
        variables: { subjectId, userId },
        refetchQueries: [{ query: GET_SUBJECT, variables: { id: subjectId } }],
      });
      removeRoomCache(subjectId, 'subject');
      removeRoomCache(subjectId, 'pending_requests');
    },
    [approveMutation]
  );

  // Reject join request
  const rejectJoinRequest = useCallback(
    async (subjectId: string, userId: string) => {
      await rejectMutation({
        variables: { subjectId, userId },
        refetchQueries: [{ query: GET_SUBJECT, variables: { id: subjectId } }],
      });
      removeRoomCache(subjectId, 'subject');
      removeRoomCache(subjectId, 'pending_requests');
    },
    [rejectMutation]
  );

  // Remove member
  const removeMember = useCallback(
    async (subjectId: string, userId: string) => {
      await removeMutation({
        variables: { subjectId, userId },
        refetchQueries: [{ query: GET_SUBJECT, variables: { id: subjectId } }],
      });
      removeRoomCache(subjectId, 'subject');
    },
    [removeMutation]
  );

  // Get single subject (served from sessionStorage after first load)
  const getSubject = useCallback(
    async (id: string) => {
      const cached = getRoomCache<any>(id, 'subject');
      if (cached) {
        client.writeQuery({
          query: GET_SUBJECT,
          variables: { id },
          data: { subject: cached },
        });
        return cached;
      }

      const { data } = await client.query<any>({
        query: GET_SUBJECT,
        variables: { id },
        fetchPolicy: 'network-only',
      });
      if (data?.subject) {
        setRoomCache(id, 'subject', data.subject);
      }
      return data?.subject;
    },
    [client]
  );

  const refetch = useCallback(async () => {
    if (!userId) return null;
    setRefetching(true);
    try {
      const result = await client.query<any>({
        query: GET_MY_SUBJECTS,
        fetchPolicy: 'network-only',
      });
      if (result.data?.mySubjects) {
        const payload: CachedSubjectsData = {
          owned: result.data.mySubjects.owned || [],
          joined: result.data.mySubjects.joined || [],
          pending: result.data.mySubjects.pending || [],
        };
        setSessionSubjects(payload);
        setDashboardSubjectsCache(userId, payload);
      }
      return result;
    } finally {
      setRefetching(false);
    }
  }, [client, userId]);

  const resolvedSubjects: CachedSubjectsData = sessionSubjects ?? {
    owned: data?.mySubjects?.owned || [],
    joined: data?.mySubjects?.joined || [],
    pending: data?.mySubjects?.pending || [],
  };

  const loading =
    refetching ||
    (!userId ? true : !hasInitialSessionCache && sessionSubjects === null && queryLoading);

  return {
    subjects: resolvedSubjects,
    loading,
    error,
    refetch,
    createSubject,
    updateSubject,
    deleteSubject,
    joinSubject,
    regenerateInviteCode,
    approveJoinRequest,
    rejectJoinRequest,
    removeMember,
    getSubject,
  };
}

export default useSubjects;
