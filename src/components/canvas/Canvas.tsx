'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  useUploadArtifactMutation,
  type ArtifactType,
} from '@/hooks/queries';
import { ArtifactViewer } from './ArtifactViewer';
import { Artifact as GraphQLArtifact, useArtifacts } from '@/hooks/useArtifacts';

interface CanvasProps {
  subjectId: string;
}

export function Canvas({ subjectId }: CanvasProps) {
  const {
    artifacts = [],
    loading,
    error: queryError,
    refetch: refetchArtifacts,
    trackDownload,
  } = useArtifacts(subjectId);
  const uploadArtifactMutation = useUploadArtifactMutation(subjectId);

  const [activeFilter, setActiveFilter] = useState<ArtifactType | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedArtifact, setSelectedArtifact] = useState<GraphQLArtifact | null>(null);

  // Viewer handlers
  const openViewer = (artifact: GraphQLArtifact) => {
    setSelectedArtifact(artifact);
    setViewerOpen(true);
  };

  const closeViewer = () => {
    setSelectedArtifact(null);
    setViewerOpen(false);
  };

  // const trackDownload = (artifactId: string) => {
  //   trackDownloadMutation.mutate(artifactId);
  // };

  const error = queryError?.message || null;

  // Filter definitions
  const filters = [
    { id: null, label: 'All', icon: '📁' },
    { id: 'code' as ArtifactType, label: 'Code', icon: '<>' },
    { id: 'image' as ArtifactType, label: 'Images', icon: '🖼️' },
    { id: 'pdf' as ArtifactType, label: 'PDFs', icon: '📄' },
    { id: 'diagram' as ArtifactType, label: 'Diagrams', icon: '📊' },
  ];

  const filteredArtifacts = activeFilter
    ? artifacts.filter((a: GraphQLArtifact) => a.type === activeFilter)
    : artifacts;

  const totalArtifacts = artifacts.length;
  const codeCount = artifacts.filter((a: GraphQLArtifact) => a.type === 'code').length;
  const imageCount = artifacts.filter((a: GraphQLArtifact) => a.type === 'image').length;

  // Group artifacts by type for display
  const imageArtifacts = filteredArtifacts.filter((a: GraphQLArtifact) => a.type === 'image');
  const pdfArtifacts = filteredArtifacts.filter((a: GraphQLArtifact) => a.type === 'pdf');
  const codeArtifacts = filteredArtifacts.filter((a: GraphQLArtifact) => a.type === 'code');

  // Handle file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploading) return;

    setUploading(true);
    setUploadProgress(0);
    try {
      await uploadArtifactMutation.mutateAsync({
        file,
        onProgress: (percent) => setUploadProgress(percent),
      });
      await refetchArtifacts();
      setUploadProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 250));
      // Reset file input
      e.target.value = '';
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Format file size
  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1d ago';
    return `${diffDays}d ago`;
  };

  return (
    <div className="bg-room-surface flex h-full flex-col text-zinc-100">
      {/* Canvas Header */}
      <div className="bg-room-well/70 shrink-0 border-b border-white/[0.06] px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-accent/15 border-accent/25 text-accent flex h-9 w-9 items-center justify-center rounded-xl border">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Canvas</h2>
              <p className="text-xs text-zinc-400">
                {totalArtifacts} artifacts • {codeCount} code • {imageCount} images
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => refetchArtifacts()}
              className="bg-room-card hover:bg-room-elevated flex px-3 text-xs font-semibold items-center gap-2 py-1.5 rounded-lg text-white transition-colors"
              title="Refresh artifacts"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>Refresh</span>
            </button>
            <label
              className={`relative flex min-w-[96px] items-center justify-center gap-2 overflow-hidden rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-all ${
                uploading
                  ? 'border-accent/40 cursor-not-allowed border bg-[#14141b]'
                  : 'bg-accent hover:bg-accent-dark cursor-pointer'
              }`}
            >
              {uploading && (
                <span
                  aria-hidden="true"
                  className="bg-accent absolute inset-y-0 left-0 transition-[width] duration-150 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {uploading ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/80 border-t-transparent" />
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                )}
                <span className="tabular-nums">
                  {uploading ? `${uploadProgress}%` : 'Upload'}
                </span>
              </span>
              <input
                type="file"
                disabled={uploading}
                className="hidden"
                onChange={handleFileUpload}
                accept="image/*,.pdf,.js,.ts,.py,.java,.cpp,.c,.go,.rs,.rb,.php"
              />
            </label>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {filters.map((filter) => (
            <button
              key={filter.id || 'all'}
              onClick={() => setActiveFilter(filter.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                activeFilter === filter.id
                  ? 'bg-room-elevated border-white/[0.14] text-white'
                  : 'border-transparent bg-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'
              }`}
            >
              <span>{filter.icon}</span>
              <span>{filter.label}</span>
              <span className="ml-0.5 text-[11px] opacity-60">
                {filter.id
                  ? artifacts.filter((a: GraphQLArtifact) => a.type === filter.id).length
                  : artifacts.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="scrollbar-hide flex-1 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="border-accent h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex h-40 items-center justify-center">
            <p className="text-red-400">{error}</p>
          </div>
        ) : filteredArtifacts.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5">
              <svg
                className="h-8 w-8 text-gray-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-gray-400">No artifacts yet. Upload files to get started!</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Images Section */}
            {imageArtifacts.length > 0 && (activeFilter === 'image' || activeFilter === null) && (
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="bg-room-elevated flex h-8 w-8 items-center justify-center rounded border border-white/[0.06]">
                    <svg
                      className="text-accent h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Images</h3>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-400">
                    {imageArtifacts.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {imageArtifacts.map((file: GraphQLArtifact) => (
                    <div
                      key={file._id}
                      onClick={() => openViewer(file)}
                      className="group bg-room-elevated hover:bg-room-card cursor-pointer overflow-hidden rounded-xl border border-white/[0.07] transition-all hover:border-white/[0.16]"
                    >
                      <div className="bg-room-well relative flex aspect-video items-center justify-center">
                        {file.fileUrl ? (
                          <Image
                            src={file.fileUrl}
                            alt={file.title}
                            fill
                            sizes="20"
                            className="object-cover"
                          />
                        ) : (
                          <svg
                            className="h-12 w-12 text-gray-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        )}
                      </div>
                      <div className="p-4">
                        <h4 className="truncate font-medium text-white">{file.title}</h4>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                            <span className="bg-accent h-1.5 w-1.5 rounded-full" />
                            image
                          </span>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-gray-500">
                          <span>{formatDate(file.createdAt)}</span>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">👁 {file.viewCount}</span>
                            <span className="flex items-center gap-1">⬇ {file.downloadCount}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Documents Section */}
            {pdfArtifacts.length > 0 && (activeFilter === 'pdf' || activeFilter === null) && (
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="bg-room-elevated flex h-8 w-8 items-center justify-center rounded border border-white/[0.06]">
                    <svg
                      className="text-accent h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Documents</h3>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-400">
                    {pdfArtifacts.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {pdfArtifacts.map((file: GraphQLArtifact) => (
                    <div
                      key={file._id}
                      onClick={() => openViewer(file)}
                      className="group bg-room-elevated hover:bg-room-card cursor-pointer overflow-hidden rounded-xl border border-white/[0.07] transition-all hover:border-white/[0.16]"
                    >
                      <div className="bg-room-well relative h-32 overflow-hidden">
                        {file.fileUrl ? (
                          <>
                            <iframe
                              src={file.fileUrl}
                              className="pointer-events-none h-32 w-full origin-center scale-[1.2] border-0 object-cover"
                              title={file.title}
                            />
                            <div className="absolute inset-0 bg-linear-to-t from-[#1a1a1e]/60 via-transparent to-transparent" />
                          </>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <div className="flex h-12 w-10 items-center justify-center rounded-sm bg-white shadow-lg">
                              <svg
                                className="h-6 w-6 text-red-500"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                />
                              </svg>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between">
                          <h4 className="flex-1 truncate font-medium text-white">{file.title}</h4>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="text-gray-500 hover:text-white"
                          >
                            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                            </svg>
                          </button>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                            <span className="bg-accent h-1.5 w-1.5 rounded-full" />
                            document
                          </span>
                          {file.fileSize && (
                            <>
                              <span className="text-xs text-gray-600">•</span>
                              <span className="text-xs text-gray-500">
                                {formatSize(file.fileSize)}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-gray-500">
                          <span>{formatDate(file.createdAt)}</span>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">👁 {file.viewCount}</span>
                            <span className="flex items-center gap-1">⬇ {file.downloadCount}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Code Section */}
            {codeArtifacts.length > 0 && (activeFilter === 'code' || activeFilter === null) && (
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="bg-room-elevated flex h-6 w-6 items-center justify-center rounded border border-white/[0.06]">
                    <svg
                      className="text-accent h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Code</h3>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-400">
                    {codeArtifacts.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {codeArtifacts.map((file: GraphQLArtifact) => (
                    <div
                      key={file._id}
                      onClick={() => openViewer(file)}
                      className="group bg-room-elevated hover:bg-room-card cursor-pointer overflow-hidden rounded-xl border border-white/[0.07] transition-all hover:border-white/[0.16]"
                    >
                      <div className="bg-room-well h-24 overflow-hidden p-4 font-mono text-xs text-zinc-400">
                        {file.content?.substring(0, 150) || 'No preview available'}...
                      </div>
                      <div className="p-4">
                        <h4 className="truncate font-medium text-white">{file.title}</h4>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                            <span className="bg-accent h-1.5 w-1.5 rounded-full" />
                            {file.language || 'code'}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-gray-500">
                          <span>{formatDate(file.createdAt)}</span>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">👁 {file.viewCount}</span>
                            <span className="flex items-center gap-1">⬇ {file.downloadCount}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Artifact Viewer Modal */}
      {viewerOpen && selectedArtifact && (
        <ArtifactViewer
          artifact={selectedArtifact as unknown as GraphQLArtifact}
          onClose={closeViewer}
          onDelete={() => {}}
          canDelete={false}
        />
      )}
    </div>
  );
}

