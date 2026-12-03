// Browser-only: call from event handlers. Re-encodes a photo as WebP within a maximum edge length.
export interface ResizedImage { blob: Blob; width: number; height: number }

export async function resizeImage(file: Blob, maxEdge: number, quality = 0.86): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (context === null) { throw new Error('Image processing is not available in this browser'); }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
  return { blob, width, height };
}

export function thumbnailUrl(url: string): string {
  return url.startsWith('/api/public/images/') && !url.includes('?') ? `${url}?size=thumb` : url;
}
