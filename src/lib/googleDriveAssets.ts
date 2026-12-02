import type { MediaVaultAsset, MediaVaultCategory } from './mediaVault';

export const DEFAULT_GOOGLE_DRIVE_FOLDER_ID = '1z3OYUGbrblUv8QgkhY1BrboNolidWagQ';
export const DEFAULT_GOOGLE_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DEFAULT_GOOGLE_DRIVE_FOLDER_ID}`;

const DRIVE_FOLDER_STORAGE_KEY = 'marketeam_drive_folder_id_v1';

export interface DriveFolderItem {
  id: string;
  name: string;
}

export interface DriveImageItem {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  modifiedTime?: string;
  size?: string;
}

export interface DriveFolderContents {
  folderId: string;
  folderName: string;
  subfolders: DriveFolderItem[];
  images: DriveImageItem[];
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Sesi Google Drive telah berakhir. Silakan masuk ulang dengan Google.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export function parseDriveFolderId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Match /folders/<id>
  const foldersMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (foldersMatch?.[1]) return foldersMatch[1];

  // Match ?id=<id> or &id=<id>
  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryMatch?.[1]) return queryMatch[1];

  // Match raw Drive folder ID
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;

  return null;
}

export function loadSavedDriveFolderId(): string {
  try {
    const saved = localStorage.getItem(DRIVE_FOLDER_STORAGE_KEY);
    if (saved && /^[a-zA-Z0-9_-]{10,}$/.test(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GOOGLE_DRIVE_FOLDER_ID;
}

export function saveDriveFolderId(folderId: string): void {
  try {
    localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, folderId);
  } catch {
    // ignore storage errors
  }
}

async function driveFetchJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }

  if (!res.ok) {
    let detail = `Google Drive merespons status ${res.status}.`;
    try {
      const payload = (await res.json()) as { error?: { message?: string } };
      if (payload?.error?.message) {
        detail = payload.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    if (res.status === 403 || res.status === 404) {
      throw new Error(
        `Folder tidak ditemukan atau akun Google Anda belum memiliki izin akses ke folder ini. (${detail})`
      );
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export async function listDriveFolderContents(
  accessToken: string,
  folderId: string
): Promise<DriveFolderContents> {
  const safeId = folderId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) {
    throw new Error('ID Folder Google Drive tidak valid.');
  }

  const metaUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    safeId
  )}?fields=id,name,mimeType&supportsAllDrives=true`;

  const folderMeta = await driveFetchJson<{ id: string; name: string; mimeType?: string }>(
    metaUrl,
    accessToken
  );

  const q = `'${safeId}' in parents and trashed = false and (mimeType = 'application/vnd.google-apps.folder' or mimeType contains 'image/')`;
  const listUrl =
    `https://www.googleapis.com/drive/v3/files?` +
    new URLSearchParams({
      q,
      fields: 'files(id,name,mimeType,thumbnailLink,modifiedTime,size)',
      orderBy: 'folder,modifiedTime desc',
      pageSize: '100',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    }).toString();

  const listData = await driveFetchJson<{
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      thumbnailLink?: string;
      modifiedTime?: string;
      size?: string;
    }>;
  }>(listUrl, accessToken);

  const files = Array.isArray(listData.files) ? listData.files : [];
  const subfolders: DriveFolderItem[] = [];
  const images: DriveImageItem[] = [];

  for (const f of files) {
    if (f.mimeType === 'application/vnd.google-apps.folder') {
      subfolders.push({ id: f.id, name: f.name });
    } else if (f.mimeType?.startsWith('image/')) {
      images.push({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        thumbnailLink: f.thumbnailLink,
        modifiedTime: f.modifiedTime,
        size: f.size,
      });
    }
  }

  return {
    folderId: folderMeta.id,
    folderName: folderMeta.name || 'Folder Aset Drive',
    subfolders,
    images,
  };
}

export interface DriveIndexedImageItem extends DriveImageItem {
  folderId: string;
  folderName: string;
}

export async function listDriveFolderImagesDeep(
  accessToken: string,
  rootContents: DriveFolderContents,
  maxSubfolders = 8
): Promise<DriveIndexedImageItem[]> {
  const seen = new Set<string>();
  const collected: DriveIndexedImageItem[] = [];

  const pushImages = (images: DriveImageItem[], folderId: string, folderName: string) => {
    for (const img of images) {
      if (seen.has(img.id)) continue;
      seen.add(img.id);
      collected.push({
        ...img,
        folderId,
        folderName,
      });
    }
  };

  pushImages(rootContents.images, rootContents.folderId, rootContents.folderName);

  const subTargets = rootContents.subfolders.slice(0, maxSubfolders);
  if (subTargets.length > 0 && collected.length < 80) {
    const settled = await Promise.allSettled(
      subTargets.map((sf) => listDriveFolderContents(accessToken, sf.id))
    );
    for (const result of settled) {
      if (result.status === 'fulfilled') {
        pushImages(result.value.images, result.value.folderId, result.value.folderName);
      } else if (result.reason instanceof DriveAuthExpiredError) {
        throw result.reason;
      }
      if (collected.length >= 80) break;
    }
  }

  return collected.slice(0, 80);
}

// Session-only in-memory cache so re-selecting a Drive photo is instant
const downloadedAssetCache = new Map<string, MediaVaultAsset>();
const thumbnailBlobUrlCache = new Map<string, string>();

export async function fetchDriveThumbnailBlobUrl(
  accessToken: string,
  fileId: string
): Promise<string | null> {
  const existing = thumbnailBlobUrlCache.get(fileId);
  if (existing) return existing;

  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        fileId
      )}?alt=media&supportsAllDrives=true`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!res.ok) return null;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    thumbnailBlobUrlCache.set(fileId, objUrl);
    return objUrl;
  } catch {
    return null;
  }
}

function resizeImageElement(
  img: HTMLImageElement,
  maxDim: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  const w0 = img.naturalWidth || img.width || 1;
  const h0 = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, maxDim / Math.max(w0, h0));
  const width = Math.max(160, Math.round(w0 * scale));
  const height = Math.max(160, Math.round(h0 * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser gagal memproses kanvas foto Google Drive.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

function inferCategoryFromFolderName(folderName: string): MediaVaultCategory {
  const lower = folderName.toLowerCase();
  if (lower.includes('ajar') || lower.includes('kelas') || lower.includes('workshop')) {
    return 'Mengajar';
  }
  if (lower.includes('video') || lower.includes('syuting') || lower.includes('reel')) {
    return 'Produksi Video';
  }
  if (lower.includes('bts') || lower.includes('behind') || lower.includes('balik')) {
    return 'Behind The Scene';
  }
  if (lower.includes('karya') || lower.includes('porto') || lower.includes('hasil')) {
    return 'Hasil Karya';
  }
  if (lower.includes('foto') || lower.includes('produksi') || lower.includes('studio')) {
    return 'Produksi Foto';
  }
  return 'Lainnya';
}

export async function fetchDriveImageAsMediaAsset(
  accessToken: string,
  file: DriveImageItem,
  meta: { brandName: string; folderName: string }
): Promise<MediaVaultAsset> {
  const cached = downloadedAssetCache.get(file.id);
  if (cached) return cached;

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}?alt=media&supportsAllDrives=true`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    throw new Error(`Gagal mengunduh foto "${file.name}" dari Google Drive (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Format gambar "${file.name}" tidak dapat dibaca browser.`));
      el.src = objectUrl;
    });

    const main = resizeImageElement(img, 1440, 0.88);
    const thumb = resizeImageElement(img, 360, 0.72);
    const cleanLabel = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim()
      .slice(0, 60);

    const asset: MediaVaultAsset = {
      id: `gdrive_${file.id}`,
      brandName: meta.brandName,
      category: inferCategoryFromFolderName(meta.folderName),
      label: cleanLabel || 'Foto Google Drive',
      dataUrl: main.dataUrl,
      thumbDataUrl: thumb.dataUrl,
      width: main.width,
      height: main.height,
      createdAt: file.modifiedTime || new Date().toISOString(),
    };

    downloadedAssetCache.set(file.id, asset);
    return asset;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
