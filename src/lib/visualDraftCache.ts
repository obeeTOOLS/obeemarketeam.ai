import type { QueueVisualDraft } from '../shared/marketingTypes';

const DB_NAME = 'marketeam_visual_drafts_v1';
const STORE_NAME = 'drafts';
const DB_VERSION = 1;

interface StoredVisualDraftRecord {
  itemId: string;
  draft: QueueVisualDraft;
  updatedAtMs: number;
}

const memoryFallback = new Map<string, QueueVisualDraft>();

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
    return memoryFallback.get(itemId) ?? null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(itemId);
      req.onsuccess = () => {
        const record = req.result as StoredVisualDraftRecord | undefined;
        resolve(record?.draft ?? memoryFallback.get(itemId) ?? null);
      };
      req.onerror = () => resolve(memoryFallback.get(itemId) ?? null);
    } catch {
      resolve(memoryFallback.get(itemId) ?? null);
    }
  });
}

export async function saveLocalVisualDraft(
  itemId: string,
  draft: QueueVisualDraft
): Promise<void> {
  if (!itemId) return;
  memoryFallback.set(itemId, draft);
  const db = await openDraftDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredVisualDraftRecord = {
        itemId,
        draft,
        updatedAtMs: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearLocalVisualDraft(itemId: string): Promise<void> {
  if (!itemId) return;
  memoryFallback.delete(itemId);
  const db = await openDraftDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(itemId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
