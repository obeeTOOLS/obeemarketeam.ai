import { createHash } from 'crypto';

interface QueuedTask<T> {
  label: string;
  enqueuedAt: number;
  maxWaitMs?: number;
  run: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

// Adaptive outbound pacing settings for Gemini API calls
const NORMAL_MAX_CONCURRENCY = 2;
const BACKPRESSURE_MAX_CONCURRENCY = 1;
const NORMAL_MIN_DISPATCH_GAP_MS = 650;
const BACKPRESSURE_MIN_DISPATCH_GAP_MS = 1_800;
const DEFAULT_BACKPRESSURE_WINDOW_MS = 45_000;

let activeCount = 0;
let lastDispatchAt = 0;
let backpressureUntil = 0;
let drainTimer: ReturnType<typeof setTimeout> | null = null;
const taskQueue: Array<QueuedTask<unknown>> = [];

// Smart short-lived LRU/TTL cache + in-flight request deduplication
const MAX_CACHE_ENTRIES = 220;
const responseCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function isBackpressureActive(): boolean {
  return Date.now() < backpressureUntil;
}

function getEffectiveConcurrency(): number {
  return isBackpressureActive() ? BACKPRESSURE_MAX_CONCURRENCY : NORMAL_MAX_CONCURRENCY;
}

function getEffectiveDispatchGapMs(): number {
  return isBackpressureActive() ? BACKPRESSURE_MIN_DISPATCH_GAP_MS : NORMAL_MIN_DISPATCH_GAP_MS;
}

/**
 * Engages adaptive backpressure when any Gemini call hits 429 rate-limiting
 * or sustained 503 overload so queued calls automatically slow down instead of
 * piling up into repeated rate-limit rejections.
 */
export function notifyGeminiBackpressure(durationMs = DEFAULT_BACKPRESSURE_WINDOW_MS): void {
  const safeDuration = Math.max(10_000, Math.min(durationMs, 120_000));
  const nextUntil = Date.now() + safeDuration;
  if (nextUntil > backpressureUntil) {
    backpressureUntil = nextUntil;
  }
}

function scheduleDrain(delayMs: number): void {
  if (drainTimer) return;
  drainTimer = setTimeout(() => {
    drainTimer = null;
    drainQueue();
  }, Math.max(20, delayMs));
}

function drainQueue(): void {
  while (taskQueue.length > 0) {
    const now = Date.now();
    // Prune timed-out queue entries before checking concurrency
    const head = taskQueue[0];
    if (head.maxWaitMs && now - head.enqueuedAt > head.maxWaitMs) {
      taskQueue.shift();
      head.reject(
        new Error(`REQUEST_TIMEOUT: AI queue wait exceeded ${head.maxWaitMs}ms (${head.label})`)
      );
      continue;
    }

    if (activeCount >= getEffectiveConcurrency()) {
      return;
    }

    const gapMs = getEffectiveDispatchGapMs();
    const waitForGapMs = lastDispatchAt + gapMs - now;
    if (waitForGapMs > 0) {
      scheduleDrain(waitForGapMs);
      return;
    }

    const next = taskQueue.shift();
    if (!next) return;

    activeCount += 1;
    lastDispatchAt = Date.now();

    Promise.resolve()
      .then(() => next.run())
      .then(
        (result) => {
          activeCount = Math.max(0, activeCount - 1);
          next.resolve(result);
          drainQueue();
        },
        (err) => {
          activeCount = Math.max(0, activeCount - 1);
          next.reject(err);
          drainQueue();
        }
      );
  }
}

/**
 * Schedules an outbound Gemini SDK call through a FIFO pacing queue with
 * adaptive concurrency and minimum inter-request spacing.
 */
export function scheduleGeminiCall<T>(
  run: () => Promise<T>,
  options?: { label?: string; maxWaitMs?: number }
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    taskQueue.push({
      label: options?.label ?? 'gemini-call',
      enqueuedAt: Date.now(),
      maxWaitMs: options?.maxWaitMs,
      run: run as () => Promise<unknown>,
      resolve: resolve as (value: unknown) => void,
      reject,
    });
    drainQueue();
  });
}

function pruneCacheIfNeeded(): void {
  const now = Date.now();
  for (const [key, entry] of responseCache.entries()) {
    if (entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (!oldestKey) break;
    responseCache.delete(oldestKey);
  }
}

function cloneResult<T>(value: T): T {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value)) as T;
  }
}

export function buildAiCacheKey(namespace: string, parts: unknown[]): string {
  const hash = createHash('sha256');
  hash.update(namespace);
  hash.update('\u0000');
  for (const part of parts) {
    if (typeof part === 'string') {
      hash.update(part);
    } else if (part !== undefined) {
      try {
        hash.update(JSON.stringify(part));
      } catch {
        hash.update(String(part));
      }
    }
    hash.update('\u001f');
  }
  return `${namespace}:${hash.digest('hex')}`;
}

/**
 * Deduplicates simultaneous identical AI requests (in-flight coalescing) and
 * serves warm cached results for identical inputs within `ttlMs` so repeated
 * clicks or retries do not consume extra Gemini quota.
 * Only validated, successful non-empty results are cached.
 */
export async function runWithSmartAiCache<T>(params: {
  cacheKey: string;
  ttlMs: number;
  shouldCache?: (value: T) => boolean;
  compute: () => Promise<T>;
}): Promise<T> {
  const now = Date.now();
  const cached = responseCache.get(params.cacheKey);
  if (cached) {
    if (cached.expiresAt > now) {
      // Refresh LRU recency
      responseCache.delete(params.cacheKey);
      responseCache.set(params.cacheKey, cached);
      return cloneResult(cached.value as T);
    }
    responseCache.delete(params.cacheKey);
  }

  const existingInFlight = inFlightRequests.get(params.cacheKey);
  if (existingInFlight) {
    const sharedResult = (await existingInFlight) as T;
    return cloneResult(sharedResult);
  }

  const taskPromise = params
    .compute()
    .then((result) => {
      const okToCache = params.shouldCache ? params.shouldCache(result) : result !== undefined && result !== null;
      if (okToCache && params.ttlMs > 0) {
        pruneCacheIfNeeded();
        responseCache.set(params.cacheKey, {
          value: cloneResult(result),
          expiresAt: Date.now() + params.ttlMs,
        });
      }
      return result;
    })
    .finally(() => {
      inFlightRequests.delete(params.cacheKey);
    });

  inFlightRequests.set(params.cacheKey, taskPromise);
  const result = await taskPromise;
  return cloneResult(result);
}

/**
 * Runs an array of async task factories with bounded concurrency so heavy
 * multi-step workflows never unleash simultaneous request bursts.
 */
export async function runWithBoundedConcurrency<T>(
  taskFactories: Array<() => Promise<T>>,
  maxConcurrency = 2
): Promise<T[]> {
  if (taskFactories.length === 0) return [];
  const limit = Math.max(1, Math.min(maxConcurrency, taskFactories.length));
  const results = new Array<T>(taskFactories.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < taskFactories.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await taskFactories[index]();
    }
  }

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}
