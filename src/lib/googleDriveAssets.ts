import type { MediaVaultAsset, MediaVaultCategory } from './mediaVault';

export const LEGACY_GOOGLE_DRIVE_FOLDER_ID = '1z3OYUGbrblUv8QgkhY1BrboNolidWagQ';
export const DEFAULT_GOOGLE_DRIVE_FOLDER_ID = '1jLHOF1Z5MJMF2fafkVG6Ce3i1R43xo6Q';
export const DEFAULT_GOOGLE_DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DEFAULT_GOOGLE_DRIVE_FOLDER_ID}`;

const DRIVE_FOLDER_STORAGE_KEY = 'marketeam_drive_folder_id_v1';
const DRIVE_SAVED_FOLDERS_KEY = 'marketeam_drive_saved_folders_v1';
const DRIVE_BRAND_SUBFOLDERS_KEY = 'marketeam_drive_brand_subfolders_v1';

export interface DriveFolderItem {
  id: string;
  name: string;
}

export interface SavedDriveFolder {
  id: string;
  label: string;
  isDefault?: boolean;
  addedAt: string;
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

export class DriveApiDisabledError extends Error {
  enableUrl: string | null;
  constructor(message: string, enableUrl: string | null = null) {
    super(message);
    this.name = 'DriveApiDisabledError';
    this.enableUrl = enableUrl;
  }
}

export function parseDriveFolderId(rawInput: string): string | null {
  const trimmed = rawInput.trim().replace(/^["'<]+|["'>]+$/g, '');
  if (!trimmed) return null;

  // Match /folders/<id> (supports /drive/folders/, /drive/u/0/folders/, /drive/mobile/folders/)
  const foldersMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (foldersMatch?.[1]) return foldersMatch[1];

  // Match ?id=<id> or &id=<id> (supports open?id=, folderview?id=, embeddedfolderview?id=)
  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryMatch?.[1]) return queryMatch[1];

  // Match raw Drive folder ID
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;

  return null;
}

export function normalizeDriveFolderId(rawInput?: string | null): string {
  const parsed = rawInput ? parseDriveFolderId(rawInput) : null;
  if (!parsed || parsed === LEGACY_GOOGLE_DRIVE_FOLDER_ID) {
    return DEFAULT_GOOGLE_DRIVE_FOLDER_ID;
  }
  return parsed;
}

export function buildDriveFolderUrl(folderId: string): string {
  return `https://drive.google.com/drive/folders/${normalizeDriveFolderId(folderId)}`;
}

function createDefaultSavedFolder(): SavedDriveFolder {
  return {
    id: DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
    label: 'Pustaka Utama (Semua Brand)',
    isDefault: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  };
}

export function loadSavedDriveFolders(): SavedDriveFolder[] {
  const fallback = [createDefaultSavedFolder()];
  try {
    const raw = localStorage.getItem(DRIVE_SAVED_FOLDERS_KEY);
    if (!raw) {
      const currentActive = loadSavedDriveFolderId();
      if (currentActive !== DEFAULT_GOOGLE_DRIVE_FOLDER_ID) {
        return [
          ...fallback,
          {
            id: currentActive,
            label: 'Folder Pustaka Tersimpan',
            addedAt: new Date().toISOString(),
          },
        ];
      }
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return fallback;

    const seen = new Set<string>();
    const cleaned: SavedDriveFolder[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rawId = typeof item.id === 'string' ? parseDriveFolderId(item.id) : null;
      if (!rawId) continue;
      const normalizedId =
        rawId === LEGACY_GOOGLE_DRIVE_FOLDER_ID ? DEFAULT_GOOGLE_DRIVE_FOLDER_ID : rawId;
      if (seen.has(normalizedId)) continue;
      seen.add(normalizedId);
      cleaned.push({
        id: normalizedId,
        label:
          typeof item.label === 'string' && item.label.trim()
            ? item.label.trim().slice(0, 64)
            : normalizedId === DEFAULT_GOOGLE_DRIVE_FOLDER_ID
              ? 'Pustaka Utama (Semua Brand)'
              : 'Folder Drive',
        isDefault: Boolean(item.isDefault) || normalizedId === DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
      });
    }
    return cleaned.length > 0 ? cleaned : fallback;
  } catch {
    return fallback;
  }
}

export function saveSavedDriveFolders(folders: SavedDriveFolder[]): void {
  try {
    const safeList = folders.length > 0 ? folders : [createDefaultSavedFolder()];
    localStorage.setItem(DRIVE_SAVED_FOLDERS_KEY, JSON.stringify(safeList));
  } catch {
    // ignore storage errors
  }
}

export function upsertSavedDriveFolder(
  rawLinkOrId: string,
  label?: string
): { folder: SavedDriveFolder; list: SavedDriveFolder[] } | null {
  const parsedId = parseDriveFolderId(rawLinkOrId);
  if (!parsedId) return null;
  const cleanId =
    parsedId === LEGACY_GOOGLE_DRIVE_FOLDER_ID ? DEFAULT_GOOGLE_DRIVE_FOLDER_ID : parsedId;

  const list = loadSavedDriveFolders();
  const existingIdx = list.findIndex((f) => f.id === cleanId);
  const cleanLabel = (label || '').trim().slice(0, 64);

  if (existingIdx >= 0) {
    const updated: SavedDriveFolder = {
      ...list[existingIdx],
      label: cleanLabel || list[existingIdx].label,
    };
    const nextList = list.map((f, i) => (i === existingIdx ? updated : f));
    saveSavedDriveFolders(nextList);
    return { folder: updated, list: nextList };
  }

  const nextFolder: SavedDriveFolder = {
    id: cleanId,
    label: cleanLabel || `Folder Pustaka #${list.length + 1}`,
    isDefault: cleanId === DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
    addedAt: new Date().toISOString(),
  };
  const nextList = [...list, nextFolder];
  saveSavedDriveFolders(nextList);
  return { folder: nextFolder, list: nextList };
}

export function updateSavedDriveFolder(
  oldId: string,
  rawLinkOrId: string,
  label: string
): { folder: SavedDriveFolder; list: SavedDriveFolder[] } | null {
  const parsedId = parseDriveFolderId(rawLinkOrId);
  if (!parsedId) return null;
  const cleanId =
    parsedId === LEGACY_GOOGLE_DRIVE_FOLDER_ID ? DEFAULT_GOOGLE_DRIVE_FOLDER_ID : parsedId;

  const list = loadSavedDriveFolders();
  const cleanLabel = label.trim().slice(0, 64) || 'Folder Pustaka';
  const targetIdx = list.findIndex((f) => f.id === oldId);

  let nextList: SavedDriveFolder[];
  let updated: SavedDriveFolder;

  if (targetIdx >= 0) {
    updated = {
      ...list[targetIdx],
      id: cleanId,
      label: cleanLabel,
      isDefault: list[targetIdx].isDefault || cleanId === DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
    };
    const seen = new Set<string>();
    nextList = [];
    for (let i = 0; i < list.length; i++) {
      const candidate = i === targetIdx ? updated : list[i];
      if (seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      nextList.push(candidate);
    }
  } else {
    updated = {
      id: cleanId,
      label: cleanLabel,
      isDefault: cleanId === DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
      addedAt: new Date().toISOString(),
    };
    nextList = [...list.filter((f) => f.id !== cleanId), updated];
  }

  saveSavedDriveFolders(nextList);
  if (loadSavedDriveFolderId() === oldId) {
    try {
      localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, cleanId);
    } catch {
      // ignore storage errors
    }
  }
  return { folder: updated, list: nextList };
}

export function removeSavedDriveFolder(folderId: string): SavedDriveFolder[] {
  const list = loadSavedDriveFolders();
  if (list.length <= 1) return list;
  const nextList = list.filter((f) => f.id !== folderId);
  const safeList = nextList.length > 0 ? nextList : [createDefaultSavedFolder()];
  saveSavedDriveFolders(safeList);
  if (loadSavedDriveFolderId() === folderId) {
    try {
      localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, safeList[0].id);
    } catch {
      // ignore storage errors
    }
  }
  return safeList;
}

export function renameSavedDriveFolderIfGeneric(
  folderId: string,
  detectedName: string
): SavedDriveFolder[] {
  const cleanName = detectedName.trim().slice(0, 64);
  if (!cleanName) return loadSavedDriveFolders();
  const list = loadSavedDriveFolders();
  const idx = list.findIndex((f) => f.id === folderId);
  if (idx < 0) return list;
  const current = list[idx];
  const isGeneric =
    /^Folder (Pustaka|Drive)/i.test(current.label) || current.label === 'Folder Aset Drive';
  if (!isGeneric) return list;
  const nextList = list.map((f, i) => (i === idx ? { ...f, label: cleanName } : f));
  saveSavedDriveFolders(nextList);
  return nextList;
}

export function loadSavedDriveFolderId(): string {
  try {
    const saved = localStorage.getItem(DRIVE_FOLDER_STORAGE_KEY);
    if (saved) {
      const parsed = parseDriveFolderId(saved);
      if (parsed) {
        if (parsed === LEGACY_GOOGLE_DRIVE_FOLDER_ID) {
          localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, DEFAULT_GOOGLE_DRIVE_FOLDER_ID);
          return DEFAULT_GOOGLE_DRIVE_FOLDER_ID;
        }
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GOOGLE_DRIVE_FOLDER_ID;
}

export function saveDriveFolderId(rawFolderIdOrUrl: string): string {
  const normalized = normalizeDriveFolderId(rawFolderIdOrUrl);
  try {
    localStorage.setItem(DRIVE_FOLDER_STORAGE_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  // Ensure the active folder is also present in the saved folder list
  const list = loadSavedDriveFolders();
  if (!list.some((f) => f.id === normalized)) {
    saveSavedDriveFolders([
      ...list,
      {
        id: normalized,
        label:
          normalized === DEFAULT_GOOGLE_DRIVE_FOLDER_ID
            ? 'Pustaka Utama (Semua Brand)'
            : `Folder Pustaka #${list.length + 1}`,
        isDefault: normalized === DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
        addedAt: new Date().toISOString(),
      },
    ]);
  }
  return normalized;
}

function normalizeBrandMatchKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function findMatchingBrandSubfolder(
  subfolders: DriveFolderItem[],
  brandName: string
): DriveFolderItem | null {
  const brandKey = normalizeBrandMatchKey(brandName);
  if (!brandKey || subfolders.length === 0) return null;

  // 1. Exact normalized match (e.g. "Bukti Indonesia" <-> "Bukti_Indonesia" / "buktiindonesia")
  const exact = subfolders.find((sf) => normalizeBrandMatchKey(sf.name) === brandKey);
  if (exact) return exact;

  // 2. Contains / prefix match (e.g. "Bukti Indonesia" <-> "04 - Bukti Indonesia Assets")
  if (brandKey.length >= 3) {
    const partial = subfolders.find((sf) => {
      const folderKey = normalizeBrandMatchKey(sf.name);
      return (
        folderKey.length >= 3 && (folderKey.includes(brandKey) || brandKey.includes(folderKey))
      );
    });
    if (partial) return partial;
  }

  // 3. Multi-word token match (e.g. "Bukti Indonesia" <-> "BI - Bukti" or "Bukti ID")
  const tokens = brandName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4);
  if (tokens.length > 0) {
    const tokenMatch = subfolders.find((sf) => {
      const folderKey = normalizeBrandMatchKey(sf.name);
      return tokens.some((tok) => folderKey.includes(tok));
    });
    if (tokenMatch) return tokenMatch;
  }

  return null;
}

function loadBrandSubfolderMap(): Record<string, DriveFolderItem> {
  try {
    const raw = localStorage.getItem(DRIVE_BRAND_SUBFOLDERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, DriveFolderItem>) : {};
  } catch {
    return {};
  }
}

export function rememberBrandSubfolder(
  rootFolderId: string,
  brandName: string,
  folder: DriveFolderItem
): void {
  const brandKey = normalizeBrandMatchKey(brandName);
  if (!brandKey || !folder.id) return;
  try {
    const map = loadBrandSubfolderMap();
    map[`${normalizeDriveFolderId(rootFolderId)}::${brandKey}`] = {
      id: folder.id,
      name: folder.name,
    };
    localStorage.setItem(DRIVE_BRAND_SUBFOLDERS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getRememberedBrandSubfolder(
  rootFolderId: string,
  brandName: string
): DriveFolderItem | null {
  const brandKey = normalizeBrandMatchKey(brandName);
  if (!brandKey) return null;
  const map = loadBrandSubfolderMap();
  const hit = map[`${normalizeDriveFolderId(rootFolderId)}::${brandKey}`];
  return hit && hit.id ? hit : null;
}

export interface ResolvedBrandDriveTarget {
  folderId: string;
  folderUrl: string;
  folderName: string;
  rootFolderId: string;
  isBrandSubfolder: boolean;
}

export function resolvePreferredBrandDriveTarget(brandName: string): ResolvedBrandDriveTarget {
  const rootFolderId = loadSavedDriveFolderId();
  const savedFolders = loadSavedDriveFolders();
  const activeSaved = savedFolders.find((f) => f.id === rootFolderId);

  // 1. If a specific custom saved folder label directly matches this brand, prefer it
  const brandKey = normalizeBrandMatchKey(brandName);
  const directSavedMatch = savedFolders.find(
    (f) => !f.isDefault && brandKey.length >= 3 && normalizeBrandMatchKey(f.label).includes(brandKey)
  );
  if (directSavedMatch) {
    return {
      folderId: directSavedMatch.id,
      folderUrl: buildDriveFolderUrl(directSavedMatch.id),
      folderName: directSavedMatch.label,
      rootFolderId,
      isBrandSubfolder: true,
    };
  }

  // 2. If we already discovered this brand's subfolder inside the active root folder, link straight to it
  const remembered = getRememberedBrandSubfolder(rootFolderId, brandName);
  if (remembered) {
    return {
      folderId: remembered.id,
      folderUrl: buildDriveFolderUrl(remembered.id),
      folderName: remembered.name,
      rootFolderId,
      isBrandSubfolder: true,
    };
  }

  // 3. Fallback to the active root folder
  return {
    folderId: rootFolderId,
    folderUrl: buildDriveFolderUrl(rootFolderId),
    folderName: activeSaved?.label || 'Pustaka Utama',
    rootFolderId,
    isBrandSubfolder: false,
  };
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
    let reason = '';
    try {
      const payload = (await res.json()) as {
        error?: { message?: string; errors?: Array<{ reason?: string }> };
      };
      if (payload?.error?.message) {
        detail = payload.error.message;
      }
      if (payload?.error?.errors?.[0]?.reason) {
        reason = payload.error.errors[0].reason;
      }
    } catch {
      // ignore json parse failure
    }

    const lowerDetail = detail.toLowerCase();
    if (
      reason === 'accessNotConfigured' ||
      lowerDetail.includes('has not been used in project') ||
      lowerDetail.includes('api has not been used') ||
      lowerDetail.includes('drive.googleapis.com') && lowerDetail.includes('disabled')
    ) {
      const urlMatch = detail.match(/https:\/\/console\.[^\s)]+/i);
      throw new DriveApiDisabledError(
        'Layanan Google Drive API belum aktif (atau baru saja diaktifkan dan masih menunggu propagasi 1–2 menit). Klik tombol Aktifkan di bawah bila belum menyala, lalu klik Segarkan.',
        urlMatch?.[0] ?? null
      );
    }

    if (
      reason === 'insufficientPermissions' ||
      lowerDetail.includes('insufficient authentication scopes') ||
      lowerDetail.includes('access_token_scope_insufficient')
    ) {
      throw new DriveAuthExpiredError(
        'Izin akses Google Drive belum diberikan pada sesi login ini. Silakan masuk ulang dengan Google dan setujui akses baca Google Drive.'
      );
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
