'use client';

export interface UploadedImageResult {
  key: string;
  folder: string;
  url: string;
  storage?: 'r2' | 'local' | 'inline';
}

export interface UploadContextParams {
  scope: 'portal-carousel' | 'business' | 'unit' | 'blog' | 'general';
  businessId?: string;
  sectionId?: string;
  unitId?: string;
}

/**
 * Client-side canvas compression targeting fast (<250 KB) WebP delivery.
 * Falls back cleanly to the original File when already small or canvas fails.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (file.size < 300 * 1024 || file.type === 'image/gif') return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1920;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const compressed = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, '') + '.webp',
            { type: 'image/webp' },
          );
          resolve(compressed);
        },
        'image/webp',
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/** Compress (if needed) and upload an image to POST /api/upload with auto-prepared server path. */
export async function uploadImageToServer(
  rawFile: File,
  ctx: UploadContextParams,
): Promise<UploadedImageResult> {
  const file = await compressImageForUpload(rawFile);
  const form = new FormData();
  form.append('file', file);
  form.append('scope', ctx.scope);
  if (ctx.businessId) form.append('business_id', ctx.businessId);
  if (ctx.sectionId) form.append('section_id', ctx.sectionId);
  if (ctx.unitId) form.append('unit_id', ctx.unitId);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Upload failed (${res.status})`);
  }
  return (await res.json()) as UploadedImageResult;
}
