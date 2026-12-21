import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestCloudScheduleStatuses, requestWebhookPublish } from '../lib/apiClient';
import { claimScheduledQueueItemForPublish } from '../lib/cloudSync';
import {
  BrandBrain,
  buildScheduledWibInfo,
  ContentQueueItem,
  WebhookConfig,
  WebhookDispatchLog,
  WebhookProfilesStore,
} from '../shared/marketingTypes';

export interface ResolvedWebhookTarget {
  url: string;
  provider: WebhookConfig['provider'];
  authHeader: WebhookConfig['authHeader'];
  accountTag: string;
  isDedicated: boolean;
  brandName: string;
  scopeKey: string;
}

export function resolveWebhookTargetForBrandName(
  brands: BrandBrain[],
  webhookProfiles: WebhookProfilesStore,
  brandName: string
): ResolvedWebhookTarget {
  const matchedBrand = brands.find(
    (b) => b.brandName.toLowerCase() === brandName.trim().toLowerCase()
  );
  const override = matchedBrand ? webhookProfiles.byBrand[matchedBrand.id] : undefined;
  const isDedicated = override?.mode === 'dedicated';
  const effective = isDedicated ? override : webhookProfiles.shared;
  const scopeKey = isDedicated && matchedBrand ? matchedBrand.id : '__shared__';
  return {
    url: effective.url.trim(),
    provider: effective.provider,
    authHeader: effective.authHeader,
    accountTag: override?.accountTag?.trim() || '',
    isDedicated,
    brandName: matchedBrand?.brandName || brandName,
    scopeKey,
  };
}

interface UseAutoPublishSchedulerOptions {
  items: ContentQueueItem[];
  brands: BrandBrain[];
  webhookProfiles: WebhookProfilesStore;
  authTokensByScope?: Record<string, string>;
  cloudWorkspaceId?: string | null;
  enabled: boolean;
  onUpdateItem: (item: ContentQueueItem) => void;
  onUpdateItemImmediate?: (item: ContentQueueItem) => void;
  onAppendWebhookLog: (entry: WebhookDispatchLog) => void;
  onNotify: (msg: string) => void;
}

export interface AutoPublishSchedulerState {
  armedItems: Array<{
    item: ContentQueueItem;
    scheduledMs: number;
    isoWib: string;
    timeWib: string;
    isDue: boolean;
    isCloudScheduled: boolean;
  }>;
  dueCount: number;
  upcomingCount: number;
  isRunning: boolean;
  lastCheckedAt: number;
  runDueNow: () => Promise<number>;
}

const POLL_INTERVAL_MS = 20_000;
const ERROR_RETRY_COOLDOWN_MS = 5 * 60_000;
const CLOUD_STATUS_POLL_COOLDOWN_MS = 60_000;
const CLOUD_VERIFY_GRACE_MS = 20_000;
const CLOUD_UNKNOWN_EXPIRE_MS = 72 * 60 * 60 * 1000;

export function useAutoPublishScheduler({
  items,
  brands,
  webhookProfiles,
  authTokensByScope = {},
  cloudWorkspaceId = null,
  enabled,
  onUpdateItem,
  onUpdateItemImmediate,
  onAppendWebhookLog,
  onNotify,
}: UseAutoPublishSchedulerOptions): AutoPublishSchedulerState {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isRunning, setIsRunning] = useState(false);

  const tabLockIdRef = useRef(
    `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  );

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const brandsRef = useRef(brands);
  brandsRef.current = brands;
  const profilesRef = useRef(webhookProfiles);
  profilesRef.current = webhookProfiles;
  const authTokensRef = useRef(authTokensByScope);
  authTokensRef.current = authTokensByScope;
  const cloudWorkspaceIdRef = useRef(cloudWorkspaceId);
  cloudWorkspaceIdRef.current = cloudWorkspaceId;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const onUpdateRef = useRef(onUpdateItemImmediate ?? onUpdateItem);
  onUpdateRef.current = onUpdateItemImmediate ?? onUpdateItem;
  const onLogRef = useRef(onAppendWebhookLog);
  onLogRef.current = onAppendWebhookLog;
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const failedAtRef = useRef<Map<string, number>>(new Map());
  const cloudStatusCheckedAtRef = useRef<Map<string, number>>(new Map());
  const cloudStatusCheckingRef = useRef(false);
  const runningLoopRef = useRef(false);

  const dispatchSingleScheduledItem = useCallback(async (item: ContentQueueItem): Promise<boolean> => {
    if (inFlightIdsRef.current.has(item.id)) return false;

    const resolved = resolveWebhookTargetForBrandName(
      brandsRef.current,
      profilesRef.current,
      item.brandName
    );
    if (!resolved.url) {
      const msg = `URL Webhook untuk "${item.brandName}" belum diatur di tab Webhook Auto-Publish.`;
      onUpdateRef.current({
        ...item,
        autoPublishEnabled: false,
        autoPublishError: msg.slice(0, 300),
        updatedAt: new Date().toISOString(),
      });
      onNotifyRef.current(`Auto-Publish ditunda: ${msg}`);
      return false;
    }

    const activeAuthToken = authTokensRef.current[resolved.scopeKey]?.trim() || '';
    if (resolved.authHeader !== 'none' && !activeAuthToken) {
      const msg = `Webhook "${resolved.brandName}" memakai header ${resolved.authHeader} namun token sesi belum diisi di panel Webhook Auto-Publish.`;
      failedAtRef.current.set(item.id, Date.now());
      onUpdateRef.current({
        ...item,
        autoPublishError: msg.slice(0, 300),
        updatedAt: new Date().toISOString(),
      });
      onNotifyRef.current(`Auto-Publish "${item.title}" menunggu token: ${msg}`);
      return false;
    }

    const isInstagram = item.channel.toLowerCase().includes('instagram');
    const hasCarousel =
      Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0;
    if (isInstagram && !item.imageUrl?.trim() && !item.videoUrl?.trim() && !hasCarousel) {
      const msg =
        'Tambahkan poster/gambar publik atau video Reels MP4 sebelum mengaktifkan Auto-Publish Instagram.';
      onUpdateRef.current({
        ...item,
        autoPublishEnabled: false,
        autoPublishError: msg,
        updatedAt: new Date().toISOString(),
      });
      onNotifyRef.current(`Auto-Publish "${item.title}" ditunda: ${msg}`);
      return false;
    }

    inFlightIdsRef.current.add(item.id);
    try {
      // Atomic Firestore distributed lease prevents double-posting across open devices/tabs
      const wsId = cloudWorkspaceIdRef.current;
      if (wsId) {
        const claimed = await claimScheduledQueueItemForPublish(
          wsId,
          item.id,
          tabLockIdRef.current,
          90_000
        );
        if (!claimed) {
          return false;
        }
      }

      const res = await requestWebhookPublish({
        webhookUrl: resolved.url,
        provider: resolved.provider,
        authHeader: resolved.authHeader,
        authToken: activeAuthToken || undefined,
        brandName: resolved.brandName,
        accountTag: resolved.accountTag || undefined,
        items: [item],
        isTest: false,
      });

      const publishedTimestamp = res.data.sentAt || new Date().toISOString();
      failedAtRef.current.delete(item.id);

      onUpdateRef.current({
        ...item,
        status: 'Published',
        autoPublishEnabled: false,
        autoPublishError: undefined,
        autoPublishLockId: undefined,
        autoPublishLockedUntil: 0,
        publishedAt: item.publishedAt || publishedTimestamp,
        updatedAt: publishedTimestamp,
      });

      onLogRef.current({
        id: `wh_auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sentAt: publishedTimestamp,
        brandName: resolved.brandName,
        provider: resolved.provider,
        urlHost: res.data.urlHost,
        itemCount: res.data.itemCount,
        isTest: false,
        ok: true,
        statusCode: res.data.statusCode,
        message: `[Auto-Publish Terjadwal] ${item.title.slice(0, 80)}`,
      });

      onNotifyRef.current(
        `Auto-Publish berhasil! "${item.title}" [${resolved.brandName}] terkirim ke Webhook.`
      );
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Gagal mengirim ke Webhook.';
      failedAtRef.current.set(item.id, Date.now());
      onUpdateRef.current({
        ...item,
        autoPublishError: errMsg.slice(0, 300),
        autoPublishLockId: undefined,
        autoPublishLockedUntil: 0,
        updatedAt: new Date().toISOString(),
      });
      onLogRef.current({
        id: `wh_auto_err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sentAt: new Date().toISOString(),
        brandName: resolved.brandName,
        provider: resolved.provider,
        urlHost: (() => {
          try {
            return new URL(resolved.url).host;
          } catch {
            return resolved.url;
          }
        })(),
        itemCount: 1,
        isTest: false,
        ok: false,
        statusCode: 0,
        message: `[Auto-Publish Gagal] ${errMsg.slice(0, 180)}`,
      });
      onNotifyRef.current(`Auto-Publish "${item.title}" gagal: ${errMsg}`);
      return false;
    } finally {
      inFlightIdsRef.current.delete(item.id);
    }
  }, []);

  const checkAndDispatchDue = useCallback(
    async (ignoreCooldown = false): Promise<number> => {
      if (!enabledRef.current || runningLoopRef.current) return 0;

      const currentMs = Date.now();
      setNowMs(currentMs);

      // Verify real Upstash QStash delivery confirmation for elapsed Cloud 24/7 items before marking Published
      const elapsedCloudItems = itemsRef.current.filter((item) => {
        const msgId = item.cloudScheduleMessageId?.trim();
        if (!item.autoPublishEnabled || !msgId) return false;
        if (item.status !== 'Approved' && item.status !== 'Scheduled') return false;
        const cloudMs = item.cloudScheduleAtIso
          ? Date.parse(item.cloudScheduleAtIso)
          : buildScheduledWibInfo(item.scheduledFor, item.scheduledTime)?.ms ?? Number.NaN;
        if (!Number.isFinite(cloudMs) || currentMs < cloudMs + CLOUD_VERIFY_GRACE_MS) {
          return false;
        }
        if (!ignoreCooldown) {
          const lastChecked = cloudStatusCheckedAtRef.current.get(msgId);
          if (lastChecked && currentMs - lastChecked < CLOUD_STATUS_POLL_COOLDOWN_MS) {
            return false;
          }
        }
        return true;
      });

      if (elapsedCloudItems.length > 0 && !cloudStatusCheckingRef.current) {
        cloudStatusCheckingRef.current = true;
        try {
          const idsToCheck = elapsedCloudItems
            .map((it) => it.cloudScheduleMessageId?.trim() || '')
            .filter(Boolean)
            .slice(0, 25);
          idsToCheck.forEach((id) => cloudStatusCheckedAtRef.current.set(id, currentMs));

          const statusRes = await requestCloudScheduleStatuses(idsToCheck);
          if (statusRes.data?.configured && statusRes.data.statuses) {
            const nowIso = new Date().toISOString();
            for (const item of elapsedCloudItems) {
              const msgId = item.cloudScheduleMessageId?.trim();
              if (!msgId) continue;
              const verified = statusRes.data.statuses[msgId];
              if (!verified) continue;

              const resolved = resolveWebhookTargetForBrandName(
                brandsRef.current,
                profilesRef.current,
                item.brandName
              );
              let urlHost = resolved.url || 'cloud-qstash';
              try {
                if (resolved.url) urlHost = new URL(resolved.url).host;
              } catch {
                // keep fallback
              }

              if (verified.state === 'delivered') {
                cloudStatusCheckedAtRef.current.delete(msgId);
                const confirmedAt = verified.deliveredAtIso || item.cloudScheduleAtIso || nowIso;
                onUpdateRef.current({
                  ...item,
                  status: 'Published',
                  autoPublishEnabled: false,
                  autoPublishError: undefined,
                  autoPublishLockId: undefined,
                  autoPublishLockedUntil: 0,
                  cloudScheduleMessageId: undefined,
                  cloudScheduleAtIso: undefined,
                  publishedAt: item.publishedAt || confirmedAt,
                  updatedAt: nowIso,
                });
                onLogRef.current({
                  id: `wh_cloud_ok_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  sentAt: confirmedAt,
                  brandName: resolved.brandName,
                  provider: resolved.provider,
                  urlHost,
                  itemCount: 1,
                  isTest: false,
                  ok: true,
                  statusCode: verified.statusCode ?? 200,
                  message: `[Cloud 24/7 Terkonfirmasi Delivered] ${item.title.slice(0, 80)}`,
                });
                onNotifyRef.current(
                  `Cloud Auto-Publish terkonfirmasi terkirim! "${item.title}" [${resolved.brandName}] diterima Webhook.`
                );
              } else if (verified.state === 'failed') {
                cloudStatusCheckedAtRef.current.delete(msgId);
                const failReason =
                  verified.error || 'Server Cloud QStash gagal mengirim ke Webhook.';
                onUpdateRef.current({
                  ...item,
                  autoPublishEnabled: false,
                  autoPublishError: `Cloud QStash gagal: ${failReason}`.slice(0, 300),
                  autoPublishLockId: undefined,
                  autoPublishLockedUntil: 0,
                  cloudScheduleMessageId: undefined,
                  cloudScheduleAtIso: undefined,
                  updatedAt: nowIso,
                });
                onLogRef.current({
                  id: `wh_cloud_fail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  sentAt: nowIso,
                  brandName: resolved.brandName,
                  provider: resolved.provider,
                  urlHost,
                  itemCount: 1,
                  isTest: false,
                  ok: false,
                  statusCode: verified.statusCode ?? 0,
                  message: `[Cloud 24/7 GAGAL] ${item.title.slice(0, 60)} — ${failReason.slice(0, 120)}`,
                });
                onNotifyRef.current(
                  `Cloud Auto-Publish "${item.title}" GAGAL terkirim: ${failReason}`
                );
              } else if (verified.state === 'canceled') {
                cloudStatusCheckedAtRef.current.delete(msgId);
                onUpdateRef.current({
                  ...item,
                  autoPublishEnabled: false,
                  autoPublishError: 'Jadwal dibatalkan di server Cloud QStash (tidak terkirim).',
                  autoPublishLockId: undefined,
                  autoPublishLockedUntil: 0,
                  cloudScheduleMessageId: undefined,
                  cloudScheduleAtIso: undefined,
                  updatedAt: nowIso,
                });
              } else if (verified.state === 'pending' && verified.error) {
                const retryNote = `Cloud QStash sedang mencoba ulang (${verified.error})`.slice(0, 300);
                if (item.autoPublishError !== retryNote) {
                  onUpdateRef.current({
                    ...item,
                    autoPublishError: retryNote,
                    updatedAt: nowIso,
                  });
                }
              } else if (verified.state === 'unknown') {
                const cloudMs = item.cloudScheduleAtIso
                  ? Date.parse(item.cloudScheduleAtIso)
                  : buildScheduledWibInfo(item.scheduledFor, item.scheduledTime)?.ms ?? Number.NaN;
                if (Number.isFinite(cloudMs) && currentMs - cloudMs > CLOUD_UNKNOWN_EXPIRE_MS) {
                  cloudStatusCheckedAtRef.current.delete(msgId);
                  onUpdateRef.current({
                    ...item,
                    autoPublishEnabled: false,
                    autoPublishError:
                      'Log QStash sudah kedaluwarsa (>72 jam) tanpa konfirmasi Delivered — cek langsung di Make.com.',
                    cloudScheduleMessageId: undefined,
                    cloudScheduleAtIso: undefined,
                    updatedAt: nowIso,
                  });
                }
              }
            }
          }
        } catch {
          // Non-fatal: keep item as Scheduled and retry verification on next poll cycle
        } finally {
          cloudStatusCheckingRef.current = false;
        }
      }

      const dueItems = itemsRef.current
        .filter((item) => {
          if (!item.autoPublishEnabled) return false;
          // CRITICAL: Never double-fire in Browser when Cloud 24/7 (QStash) already owns the schedule!
          if (item.cloudScheduleMessageId?.trim()) return false;
          if (item.status !== 'Approved' && item.status !== 'Scheduled') return false;
          if (inFlightIdsRef.current.has(item.id)) return false;
          if (
            typeof item.autoPublishLockedUntil === 'number' &&
            item.autoPublishLockedUntil > currentMs &&
            item.autoPublishLockId &&
            item.autoPublishLockId !== tabLockIdRef.current
          ) {
            return false;
          }
          if (!ignoreCooldown) {
            const lastFail = failedAtRef.current.get(item.id);
            if (lastFail && currentMs - lastFail < ERROR_RETRY_COOLDOWN_MS) return false;
          }
          const info = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime);
          return Boolean(info && info.ms <= currentMs);
        })
        .sort((a, b) => {
          const aMs = buildScheduledWibInfo(a.scheduledFor, a.scheduledTime)?.ms ?? 0;
          const bMs = buildScheduledWibInfo(b.scheduledFor, b.scheduledTime)?.ms ?? 0;
          return aMs - bMs;
        });

      if (dueItems.length === 0) return 0;

      runningLoopRef.current = true;
      setIsRunning(true);
      let sentCount = 0;
      try {
        for (const item of dueItems) {
          const ok = await dispatchSingleScheduledItem(item);
          if (ok) sentCount += 1;
          if (dueItems.length > 1) {
            await new Promise((resolve) => window.setTimeout(resolve, 1100));
          }
        }
      } finally {
        runningLoopRef.current = false;
        setIsRunning(false);
        setNowMs(Date.now());
      }
      return sentCount;
    },
    [dispatchSingleScheduledItem]
  );

  useEffect(() => {
    const tick = () => {
      setNowMs(Date.now());
      if (enabledRef.current) {
        void checkAndDispatchDue(false);
      }
    };
    const handleVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible' && enabledRef.current) {
        tick();
      }
    };
    const initialTimer = window.setTimeout(tick, 4000);
    const interval = window.setInterval(tick, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibilityOrOnline);
    window.addEventListener('online', handleVisibilityOrOnline);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
      window.removeEventListener('online', handleVisibilityOrOnline);
    };
  }, [checkAndDispatchDue]);

  const armedItems = useMemo(() => {
    return items
      .filter(
        (item) =>
          item.autoPublishEnabled &&
          (item.status === 'Approved' || item.status === 'Scheduled')
      )
      .map((item) => {
        const info = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime);
        if (!info) return null;
        return {
          item,
          scheduledMs: info.ms,
          isoWib: info.isoWib,
          timeWib: info.timeWib,
          isDue: info.ms <= nowMs,
          isCloudScheduled: Boolean(item.cloudScheduleMessageId?.trim()),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => a.scheduledMs - b.scheduledMs);
  }, [items, nowMs]);

  const dueCount = useMemo(
    () => armedItems.filter((entry) => entry.isDue && !entry.isCloudScheduled).length,
    [armedItems]
  );

  const upcomingCount = armedItems.length - dueCount;

  const runDueNow = useCallback(() => checkAndDispatchDue(true), [checkAndDispatchDue]);

  return {
    armedItems,
    dueCount,
    upcomingCount,
    isRunning,
    lastCheckedAt: nowMs,
    runDueNow,
  };
}
