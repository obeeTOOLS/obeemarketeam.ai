export type MediaVaultCategory =
  | 'Mengajar'
  | 'Produksi Foto'
  | 'Produksi Video'
  | 'Behind The Scene'
  | 'Hasil Karya'
  | 'Lainnya';

export const MEDIA_VAULT_CATEGORIES: MediaVaultCategory[] = [
  'Mengajar',
  'Produksi Foto',
  'Produksi Video',
  'Behind The Scene',
  'Hasil Karya',
  'Lainnya',
];

export interface MediaVaultAsset {
  id: string;
  brandName: string;
  category: MediaVaultCategory;
  label: string;
  dataUrl: string;
  thumbDataUrl: string;
  width: number;
  height: number;
  createdAt: string;
}

const DB_NAME = 'marketeam_media_vault_v1';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser ini tidak mendukung IndexedDB untuk Pustaka Foto.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka database Pustaka Foto.'));
  });
}

export async function listMediaVaultAssets(): Promise<MediaVaultAsset[]> {
  try {
    const db = await openVaultDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as MediaVaultAsset[]) ?? [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca Pustaka Foto.'));
    });
  } catch {
    return [];
  }
}

export async function saveMediaVaultAssets(assets: MediaVaultAsset[]): Promise<void> {
  if (assets.length === 0) return;
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const asset of assets) {
      store.put(asset);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan foto ke Pustaka Foto.'));
  });
}

export async function deleteMediaVaultAsset(id: string): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus foto dari Pustaka Foto.'));
  });
}

export async function updateMediaVaultAssetCategory(
  id: string,
  category: MediaVaultCategory
): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const existing = getReq.result as MediaVaultAsset | undefined;
      if (existing) {
        store.put({ ...existing, category });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal memperbarui kategori foto.'));
  });
}

function renderResizedDataUrl(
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
    throw new Error('Browser gagal memproses kanvas foto.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

export function processPhotoFileForVault(
  file: File,
  meta: { brandName: string; category: MediaVaultCategory }
): Promise<MediaVaultAsset> {
  return new Promise((resolve, reject) => {
    if (file.size > 18 * 1024 * 1024) {
      reject(new Error(`File "${file.name}" melebihi batas 18 MB.`));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Gagal membaca file "${file.name}".`));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error(`Format gambar "${file.name}" tidak valid.`));
      img.onload = () => {
        try {
          const main = renderResizedDataUrl(img, 1440, 0.88);
          const thumb = renderResizedDataUrl(img, 360, 0.72);
          const cleanLabel = file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .trim()
            .slice(0, 60);

          resolve({
            id: `mv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            brandName: meta.brandName,
            category: meta.category,
            label: cleanLabel || 'Foto Aset',
            dataUrl: main.dataUrl,
            thumbDataUrl: thumb.dataUrl,
            width: main.width,
            height: main.height,
            createdAt: new Date().toISOString(),
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Gagal mengompresi foto.'));
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
