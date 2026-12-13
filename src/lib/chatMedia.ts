import axios from 'axios';
import api from '@/lib/api';

export interface UploadedChatMedia {
  url: string;
  name: string;
  size: string;
  bytes: number;
  mimeType: string;
}

export interface ParsedAttachment {
  kind: 'image' | 'voice' | 'video' | 'file';
  name: string;
  size?: string;
  durationSec?: number;
  url?: string;
}

export interface ParsedMessageContent {
  attachments: ParsedAttachment[];
  text: string;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function uploadChatMediaFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedChatMedia> {
  onProgress?.(5);

  const sigResponse = await api.get('/artifacts/upload-signature');
  const sigData = sigResponse.data?.data as
    | {
        signature: string;
        timestamp: number;
        folder: string;
        cloudName: string;
        apiKey: string;
      }
    | undefined;

  if (!sigData?.signature || !sigData.cloudName || !sigData.apiKey) {
    throw new Error('File upload is not configured on the server.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sigData.apiKey);
  formData.append('timestamp', String(sigData.timestamp));
  formData.append('signature', sigData.signature);
  formData.append('folder', sigData.folder);

  const cloudinaryRes = await axios.post<{ secure_url: string }>(
    `https://api.cloudinary.com/v1_1/${sigData.cloudName}/auto/upload`,
    formData,
    {
      onUploadProgress: (progressEvent) => {
        if (!onProgress) return;
        const total = progressEvent.total ?? file.size;
        if (total > 0) {
          const ratio = Math.min(1, progressEvent.loaded / total);
          onProgress(Math.min(98, Math.max(5, Math.round(5 + ratio * 93))));
        }
      },
    }
  );

  onProgress?.(100);

  return {
    url: cloudinaryRes.data.secure_url,
    name: file.name,
    size: formatFileSize(file.size),
    bytes: file.size,
    mimeType: file.type,
  };
}

export function buildMediaMessageContent(
  media: UploadedChatMedia,
  extraText: string,
  options?: { isVoiceNote?: boolean; durationSec?: number }
): string {
  let tag = '';
  if (options?.isVoiceNote) {
    const secs = Math.max(1, Math.round(options.durationSec || 1));
    tag = `[Voice note: ${secs}s](${media.url})`;
  } else if (media.mimeType.startsWith('image/')) {
    tag = `[Attached image: ${media.name} | ${media.size}](${media.url})`;
  } else if (media.mimeType.startsWith('video/')) {
    tag = `[Attached video: ${media.name} | ${media.size}](${media.url})`;
  } else {
    tag = `[Attached file: ${media.name} | ${media.size}](${media.url})`;
  }

  const trimmed = extraText.trim();
  return trimmed ? `${tag}\n${trimmed}` : tag;
}

const TOKEN_REGEX =
  /\[(Voice note|Attached image|Attached video|Attached file):\s*([^\]]+)\](?:\((https?:\/\/[^\s)]+)\))?/g;

export function parseChatMessageContent(rawContent: string): ParsedMessageContent {
  const attachments: ParsedAttachment[] = [];

  const cleanedText = rawContent
    .replace(TOKEN_REGEX, (_match, kindLabel: string, meta: string, url?: string) => {
      if (kindLabel === 'Voice note') {
        const secs = parseInt(meta, 10);
        attachments.push({
          kind: 'voice',
          name: 'Voice note',
          durationSec: Number.isFinite(secs) ? secs : undefined,
          url,
        });
      } else {
        const parts = meta.split('|').map((s) => s.trim());
        const name = parts[0] || 'File';
        const size = parts[1];
        const lower = name.toLowerCase();
        const isImg =
          kindLabel === 'Attached image' || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(lower);
        const isVid =
          kindLabel === 'Attached video' || /\.(mp4|webm|mov|mkv)$/i.test(lower);

        attachments.push({
          kind: isImg ? 'image' : isVid ? 'video' : 'file',
          name,
          size,
          url,
        });
      }
      return '';
    })
    .replace(/^\n+|\n+$/g, '')
    .trim();

  return {
    attachments,
    text: cleanedText,
  };
}
