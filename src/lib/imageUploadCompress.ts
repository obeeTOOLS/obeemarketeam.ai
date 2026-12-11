export interface UploadedAuditImage {
  id: string;
  dataUrl: string;
  label: string;
  sizeKb: number;
}

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export async function compressImageFileForAudit(
  file: File,
  options?: { maxDim?: number; quality?: number; defaultLabel?: string }
): Promise<UploadedAuditImage> {
  const maxDim = options?.maxDim ?? 1280;
  const quality = options?.quality ?? 0.82;
  const mime = (file.type || '').toLowerCase();
  if (mime && !ALLOWED_IMAGE_MIME.has(mime)) {
    throw new Error('Format gambar harus PNG, JPG, atau WebP.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const compressedDataUrl = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => reject(new Error('File gambar tidak dapat diproses.'));
    img.src = rawDataUrl;
  });

  const approxBytes = Math.round((compressedDataUrl.length * 3) / 4);
  const label =
    file.name?.replace(/\.[^.]+$/, '').slice(0, 48) || options?.defaultLabel || 'Gambar Audit';

  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dataUrl: compressedDataUrl,
    label,
    sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
  };
}

export function extractImageFilesFromClipboard(
  clipboardData: DataTransfer | null | undefined
): File[] {
  if (!clipboardData) return [];
  const files: File[] = [];
  if (clipboardData.items) {
    for (let i = 0; i < clipboardData.items.length; i += 1) {
      const item = clipboardData.items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
  }
  if (files.length === 0 && clipboardData.files) {
    for (let i = 0; i < clipboardData.files.length; i += 1) {
      const file = clipboardData.files[i];
      if (file.type.startsWith('image/')) {
        files.push(file);
      }
    }
  }
  return files;
}
