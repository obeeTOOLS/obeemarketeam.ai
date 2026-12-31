import { lazy, type ComponentType } from 'react';

const RELOAD_STORAGE_KEY = 'marketeam_dynamic_import_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \S+ failed/i.test(
    message
  );
}

function tryGuardedReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const lastReloadAt = raw ? Number(raw) : 0;
    const now = Date.now();
    if (Number.isFinite(lastReloadAt) && now - lastReloadAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function clearDynamicImportReloadFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RELOAD_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      return mod;
    } catch (firstError) {
      if (!isDynamicImportError(firstError)) {
        throw firstError;
      }

      // Brief retry handles transient dev-server restart or brief network blip
      await new Promise((resolve) => setTimeout(resolve, 600));
      try {
        return await importer();
      } catch (secondError) {
        if (isDynamicImportError(secondError) && tryGuardedReload()) {
          // Keep Suspense pending while browser reloads the fresh module graph
          return new Promise<{ default: T }>(() => {});
        }
        throw secondError;
      }
    }
  });
}
