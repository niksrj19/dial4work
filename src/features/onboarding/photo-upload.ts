'use client';

import { api } from '@/lib/api/client';
import type { Me } from '../types';

/** Shrinks a camera photo to max 1080px JPEG (~150–300 KB) before upload — saves data on slow networks. */
export async function compressImage(file: File, maxSide = 1080, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), 'image/jpeg', quality));
}

/**
 * R2 upload in 3 steps: ask the API for a signed URL → PUT the file straight to R2 →
 * tell the API it's done (it verifies the file and saves the public URL).
 */
export async function uploadProfilePhoto(file: File): Promise<Me> {
  const blob = await compressImage(file);
  const presign = await api<{ key: string; uploadUrl: string; headers: Record<string, string> }>('/me/photo/upload-url', {
    method: 'POST',
    body: { contentType: 'image/jpeg', sizeBytes: blob.size },
  });
  const put = await fetch(presign.uploadUrl, { method: 'PUT', body: blob, headers: { 'Content-Type': 'image/jpeg' } });
  if (!put.ok) throw new Error('upload_failed');
  return api<Me>('/me/photo', { method: 'PUT', body: { key: presign.key } });
}
