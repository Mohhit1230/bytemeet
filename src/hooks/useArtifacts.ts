/**
 * useArtifacts Hook (GraphQL Version)
 *
 * Hook for managing canvas artifacts using GraphQL
 * Drop-in replacement for REST-based useArtifacts
 */

'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { getRoomCache, setRoomCache } from '@/lib/roomSessionCache';
import {
  GET_ARTIFACTS,
  GET_MY_ARTIFACTS,
  GET_ARTIFACT,
  // GET_ARTIFACT_STATS,
  CREATE_ARTIFACT,
  DELETE_ARTIFACT,
  TRACK_ARTIFACT_VIEW,
  TRACK_ARTIFACT_DOWNLOAD,
} from '@/lib/graphql/operations';

// =============================================================================
// TYPES
// =============================================================================

export type ArtifactType = 'code' | 'image' | 'pdf' | 'diagram' | 'markdown' | 'html';

export type ProgrammingLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'csharp'
  | 'cpp'
  | 'go'
  | 'rust'
  | 'php'
  | 'ruby'
  | 'swift'
  | 'kotlin'
  | 'sql'
  | 'html'
  | 'css'
  | 'json'
  | 'yaml'
  | 'markdown'
  | 'shell'
  | 'plaintext';

export interface Artifact {
  _id: string; // Maintain _id for backward compatibility with UI components
  id: string;
  type: ArtifactType;
  title: string;
  content: string;
  description?: string;
  language?: ProgrammingLanguage;
  fileName?: string;
  fileUrl?: string;
  fileSize?: number;
  displaySize?: string;
  diagramType?: string;
  isAiGenerated?: boolean;
  metadata?: {
    width?: number;
    height?: number;
    size?: number;
    pageCount?: number;
    duration?: number;
    mimeType?: string;
    thumbnailUrl?: string;
    url?: string;
    lastModified?: string;
    author?: string;
    tags?: string[];
  };
  createdBy: {
    id: string;
    username: string;
    email: string;
    avatarUrl?: string;
  };
  subjectId?: string;
  viewCount: number;
  downloadCount: number;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export function useArtifacts(subjectId?: string) {
  const [activeArtifact, setActiveArtifact] = useState<Artifact | null>(null);
  const [sessionArtifacts, setSessionArtifacts] = useState<Artifact[] | null>(() =>
    subjectId ? getRoomCache<Artifact[]>(subjectId, 'artifacts') : null
  );
  const [refetching, setRefetching] = useState(false);
  const client = useApolloClient();

  const hasInitialSessionCache = useMemo(
    () => Boolean(subjectId && getRoomCache<Artifact[]>(subjectId, 'artifacts') !== null),
    [subjectId]
  );

  // Sync state if subjectId changes
  useEffect(() => {
    setSessionArtifacts(subjectId ? getRoomCache<Artifact[]>(subjectId, 'artifacts') : null);
  }, [subjectId]);

  // Queries (skipped when already cached in sessionStorage)
  const {
    data: artifactsData,
    loading: queryLoading,
    error,
  } = useQuery<any>(subjectId ? GET_ARTIFACTS : GET_MY_ARTIFACTS, {
    variables: {
      subjectId: subjectId || '',
      filter: {},
    },
    skip: !subjectId || hasInitialSessionCache,
    fetchPolicy: 'network-only',
  });

  const normalizeArtifact = useCallback((artifact: any): Artifact => {
    return {
      _id: artifact.id, // Ensure internal _id is mapped from GraphQL id
      id: artifact.id,
      type: (artifact.type || '').toLowerCase() as ArtifactType,
      title: artifact.title,
      content: artifact.content,
      fileUrl: artifact.fileUrl,
      fileName: artifact.fileName,
      fileSize: artifact.fileSize,
      displaySize: artifact.displaySize,
      diagramType: artifact.diagramType ? artifact.diagramType.toLowerCase() : undefined,
      language: artifact.language ? artifact.language.toLowerCase() : undefined,
      isAiGenerated: artifact.isAiGenerated,
      createdBy: {
        id: artifact.createdBy?.id || '',
        username: artifact.createdBy?.username || 'Unknown',
        email: '', // Not returned by default fragment
        avatarUrl: artifact.createdBy?.avatarUrl,
      },
      viewCount: artifact.viewCount || 0,
      downloadCount: artifact.downloadCount || 0,
      tags: [],
      isPublic: false,
      createdAt: artifact.createdAt,
      updatedAt: artifact.createdAt,
    };
  }, []);

  // Persist first fetch into sessionStorage
  useEffect(() => {
    if (!subjectId || !artifactsData) return;
    const rawList =
      artifactsData?.artifacts?.nodes ||
      artifactsData?.artifacts ||
      artifactsData?.myArtifacts ||
      [];
    const normalized = rawList.map(normalizeArtifact);
    setSessionArtifacts(normalized);
    setRoomCache(subjectId, 'artifacts', normalized);
  }, [subjectId, artifactsData, normalizeArtifact]);

  // Mutations
  const [createMutation] = useMutation<any>(CREATE_ARTIFACT);
  const [deleteMutation] = useMutation(DELETE_ARTIFACT);
  const [trackViewMutation] = useMutation(TRACK_ARTIFACT_VIEW);
  const [trackDownloadMutation] = useMutation(TRACK_ARTIFACT_DOWNLOAD);

  // Create Artifact
  const createArtifact = useCallback(
    async (input: any) => {
      try {
        const graphqlInput = {
          ...input,
          subjectId,
          type: input.type ? input.type.toUpperCase() : undefined,
          language: input.language ? input.language.toUpperCase() : undefined,
          diagramType: input.diagramType ? input.diagramType.toUpperCase() : undefined,
        };

        const { data } = await createMutation({
          variables: { input: graphqlInput },
          update: (cache, { data: { createArtifact } }) => {
            if (!subjectId) return;

            const existing = cache.readQuery({
              query: GET_ARTIFACTS,
              variables: { subjectId, filter: {} },
            }) as any;

            if (existing && existing.artifacts) {
              cache.writeQuery({
                query: GET_ARTIFACTS,
                variables: { subjectId, filter: {} },
                data: {
                  artifacts: [createArtifact, ...existing.artifacts],
                },
              });
            }
          },
        });
        const normalized = normalizeArtifact(data.createArtifact);
        if (subjectId) {
          const current = getRoomCache<Artifact[]>(subjectId, 'artifacts') || [];
          const updated = [normalized, ...current.filter((a) => a.id !== normalized.id)];
          setSessionArtifacts(updated);
          setRoomCache(subjectId, 'artifacts', updated);
        }
        return normalized;
      } catch (err) {
        console.error('Error creating artifact:', err);
        throw err;
      }
    },
    [createMutation, normalizeArtifact, subjectId]
  );

  // Delete Artifact
  const deleteArtifact = useCallback(
    async (id: string) => {
      await deleteMutation({
        variables: { id },
      });
      if (subjectId) {
        const current = getRoomCache<Artifact[]>(subjectId, 'artifacts') || [];
        const updated = current.filter((a) => a.id !== id && a._id !== id);
        setSessionArtifacts(updated);
        setRoomCache(subjectId, 'artifacts', updated);
      }
    },
    [deleteMutation, subjectId]
  );

  // Get Single Artifact
  const getArtifact = useCallback(
    async (id: string) => {
      try {
        const { data } = await client.query<any>({
          query: GET_ARTIFACT,
          variables: { id },
          fetchPolicy: 'network-only',
        });

        if (data?.artifact) {
          const artifact = normalizeArtifact(data.artifact);
          setActiveArtifact(artifact);
          return artifact;
        }
        return null;
      } catch (err) {
        console.error('Error fetching artifact:', err);
        return null;
      }
    },
    [client, normalizeArtifact]
  );

  // Track View
  const trackView = useCallback(
    async (id: string) => {
      try {
        await trackViewMutation({
          variables: { id },
          optimisticResponse: () => ({
            trackArtifactView: true,
          }),
        });
      } catch (err) {
        console.error('Error tracking view:', err);
      }
    },
    [trackViewMutation]
  );

  // Track Download
  const trackDownload = useCallback(
    async (id: string) => {
      try {
        await trackDownloadMutation({
          variables: { id },
        });
      } catch (err) {
        console.error('Error tracking download:', err);
      }
    },
    [trackDownloadMutation]
  );

  const refetch = useCallback(async () => {
    if (!subjectId) return null;
    setRefetching(true);
    try {
      const result = await client.query<any>({
        query: GET_ARTIFACTS,
        variables: {
          subjectId,
          filter: {},
        },
        fetchPolicy: 'network-only',
      });
      const rawList =
        result.data?.artifacts?.nodes ||
        result.data?.artifacts ||
        [];
      const normalized = rawList.map(normalizeArtifact);
      setSessionArtifacts(normalized);
      setRoomCache(subjectId, 'artifacts', normalized);
      return result;
    } finally {
      setRefetching(false);
    }
  }, [client, subjectId, normalizeArtifact]);

  const resolvedArtifacts = useMemo(() => {
    if (sessionArtifacts !== null) return sessionArtifacts;
    return (
      artifactsData?.artifacts?.nodes ||
      artifactsData?.artifacts ||
      artifactsData?.myArtifacts ||
      []
    ).map(normalizeArtifact);
  }, [sessionArtifacts, artifactsData, normalizeArtifact]);

  const loading = refetching || (!hasInitialSessionCache && sessionArtifacts === null && queryLoading);

  return {
    artifacts: resolvedArtifacts,
    activeArtifact,
    loading,
    error,
    createArtifact,
    deleteArtifact,
    getArtifact,
    setActiveArtifact,
    trackView,
    trackDownload,
    refetch,
  };
}

export default useArtifacts;
