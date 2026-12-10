import type { QueueVisualDraft } from '../shared/marketingTypes';

const DB_NAME = 'marketeam_visual_drafts_v1';
const STORE_NAME = 'drafts';
const DB_VERSION = 1;

export interface LocalVisualDraftEntry {
  draft: QueueVisualDraft;
  coverThumbDataUrl?: string;
  updatedAtMs: number;
}

interface StoredVisualDraftRecord {
  itemId: string;
  draft: QueueVisualDraft;
  coverThumbDataUrl?: string;
  updatedAtMs: number;
}

const memoryFallback = new Map<string, LocalVisualDraftEntry>();
const changeListeners = new Set<() => void>();

function notifyDraftCacheListeners(): void {
  for (const listener of changeListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeLocalVisualDraftChanges(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
}

function openDraftDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'itemId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadLocalVisualDraft(itemId: string): Promise<QueueVisualDraft | null> {
  if (!itemId) return null;
  const db = await openDraftDb();
  if (!db) {
    return memoryFallback.get(itemId)?.draft ?? null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(itemId);
      req.onsuccess = () => {
        const record = req.result as StoredVisualDraftRecord | undefined;
        if (record?.draft) {
          memoryFallback.set(itemId, {
            draft: record.draft,
            coverThumbDataUrl: record.coverThumbDataUrl,
            updatedAtMs: record.updatedAtMs,
          });
          resolve(record.draft);
          return;
        }
        resolve(memoryFallback.get(itemId)?.draft ?? null);
      };
      req.onerror = () => resolve(memoryFallback.get(itemId)?.draft ?? null);
    } catch {
      resolve(memoryFallback.get(itemId)?.draft ?? null);
    }
  });
}

export async function loadAllLocalVisualDrafts(): Promise<Record<string, LocalVisualDraftEntry>> {
  const result: Record<string, LocalVisualDraftEntry> = {};
  for (const [key, entry] of memoryFallback.entries()) {
    result[key] = entry;
  }
  const db = await openDraftDb();
  if (!db) return result;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredVisualDraftRecord[] | undefined) ?? [];
        for (const rec of records) {
          if (!rec?.itemId || !rec?.draft) continue;
          const entry: LocalVisualDraftEntry = {
            draft: rec.draft,
            coverThumbDataUrl: rec.coverThumbDataUrl,
            updatedAtMs: rec.updatedAtMs || 0,
          };
          const mem = result[rec.itemId];
          if (!mem || entry.updatedAtMs >= mem.updatedAtMs) {
            result[rec.itemId] = entry;
            memoryFallback.set(rec.itemId, entry);
          }
        }
        resolve(result);
      };
      req.onerror = () => resolve(result);
    } catch {
      resolve(result);
    }
  });
}

export async function saveLocalVisualDraft(
  itemId: string,
  draft: QueueVisualDraft,
  options?: { coverThumbDataUrl?: string }
): Promise<void> {
  if (!itemId) return;
  const nowMs = Date.now();
  const prevMem = memoryFallback.get(itemId);
  const initialThumb = options?.coverThumbDataUrl ?? prevMem?.coverThumbDataUrl;
  memoryFallback.set(itemId, {
    draft,
    coverThumbDataUrl: initialThumb,
    updatedAtMs: nowMs,
  });

  const db = await openDraftDb();
  if (!db) {
    notifyDraftCacheListeners();
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const writeRecord = (thumb?: string) => {
        const record: StoredVisualDraftRecord = {
          itemId,
          draft,
          ...(thumb ? { coverThumbDataUrl: thumb } : {}),
          updatedAtMs: nowMs,
        };
        memoryFallback.set(itemId, {
          draft,
          coverThumbDataUrl: thumb,
          updatedAtMs: nowMs,
        });
        store.put(record);
      };

      if (options?.coverThumbDataUrl !== undefined) {
        writeRecord(options.coverThumbDataUrl || undefined);
      } else {
        const getReq = store.get(itemId);
        getReq.onsuccess = () => {
          const existing = getReq.result as StoredVisualDraftRecord | undefined;
          writeRecord(existing?.coverThumbDataUrl ?? prevMem?.coverThumbDataUrl);
        };
        getReq.onerror = () => {
          writeRecord(prevMem?.coverThumbDataUrl);
        };
      }

      tx.oncomplete = () => {
        notifyDraftCacheListeners();
        resolve();
      };
      tx.onerror = () => {
        notifyDraftCacheListeners();
        resolve();
      };
      tx.onabort = () => {
        notifyDraftCacheListeners();
        resolve();
      };
    } catch {
      notifyDraftCacheListeners();
      resolve();
    }
  });
}

export async function saveLocalCoverThumbnail(
  itemId: string,
  coverThumbDataUrl: string,
  fallbackDraft?: QueueVisualDraft
): Promise<void> {
  if (!itemId || !coverThumbDataUrl) return;
  const nowMs = Date.now();
  const prevMem = memoryFallback.get(itemId);
  if (prevMem) {
    memoryFallback.set(itemId, {
      ...prevMem,
      coverThumbDataUrl,
      updatedAtMs: nowMs,
    });
  } else if (fallbackDraft) {
    memoryFallback.set(itemId, {
      draft: fallbackDraft,
      coverThumbDataUrl,
      updatedAtMs: nowMs,
    });
  }

  const db = await openDraftDb();
  if (!db) {
    notifyDraftCacheListeners();
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(itemId);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredVisualDraftRecord | undefined;
        const targetDraft = existing?.draft ?? prevMem?.draft ?? fallbackDraft;
        if (!targetDraft) return;
        const record: StoredVisualDraftRecord = {
          itemId,
          draft: targetDraft,
          coverThumbDataUrl,
          updatedAtMs: nowMs,
        };
        memoryFallback.set(itemId, {
          draft: targetDraft,
          coverThumbDataUrl,
          updatedAtMs: nowMs,
        });
        store.put(record);
      };
      tx.oncomplete = () => {
        notifyDraftCacheListeners();
        resolve();
      };
      tx.onerror = () => {
        notifyDraftCacheListeners();
        resolve();
      };
    } catch {
      notifyDraftCacheListeners();
      resolve();
    }
  });
}

export async function clearLocalVisualDraft(itemId: string): Promise<void> {
  if (!itemId) return;
  memoryFallback.delete(itemId);
  const db = await openDraftDb();
  if (!db) {
    notifyDraftCacheListeners();
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(itemId);
      tx.oncomplete = () => {
        notifyDraftCacheListeners();
        resolve();
      };
      tx.onerror = () => {
        notifyDraftCacheListeners();
        resolve();
      };
    } catch {
      notifyDraftCacheListeners();
      resolve();
    }
  });
}
