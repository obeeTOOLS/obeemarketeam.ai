import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestWebhookPublish } from '../lib/apiClient';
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
  return {
    url: effective.url.trim(),
    provider: effective.provider,
    authHeader: effective.authHeader,
    accountTag: override?.accountTag?.trim() || '',
    isDedicated,
    brandName: matchedBrand?.brandName || brandName,
  };
}

interface UseAutoPublishSchedulerOptions {
  items: ContentQueueItem[];
  brands: BrandBrain[];
  webhookProfiles: WebhookProfilesStore;
  enabled: boolean;
  onUpdateItem: (item: ContentQueueItem) => void;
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
  }>;
  dueCount: number;
  upcomingCount: number;
  isRunning: boolean;
  lastCheckedAt: number;
  runDueNow: () => Promise<number>;
}

const POLL_INTERVAL_MS = 20_000;
const ERROR_RETRY_COOLDOWN_MS = 5 * 60_000;

export function useAutoPublishScheduler({
  items,
  brands,
  webhookProfiles,
  enabled,
  onUpdateItem,
  onAppendWebhookLog,
  onNotify,
}: UseAutoPublishSchedulerOptions): AutoPublishSchedulerState {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isRunning, setIsRunning] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const brandsRef = useRef(brands);
  brandsRef.current = brands;
  const profilesRef = useRef(webhookProfiles);
  profilesRef.current = webhookProfiles;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const onUpdateRef = useRef(onUpdateItem);
  onUpdateRef.current = onUpdateItem;
  const onLogRef = useRef(onAppendWebhookLog);
  onLogRef.current = onAppendWebhookLog;
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const failedAtRef = useRef<Map<string, number>>(new Map());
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

    const isInstagram = item.channel.toLowerCase().includes('instagram');
    if (isInstagram && !item.imageUrl?.trim() && !item.videoUrl?.trim()) {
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
      const res = await requestWebhookPublish({
        webhookUrl: resolved.url,
        provider: resolved.provider,
        authHeader: resolved.authHeader,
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

      const dueItems = itemsRef.current
        .filter((item) => {
          if (!item.autoPublishEnabled) return false;
          if (item.status !== 'Approved' && item.status !== 'Scheduled') return false;
          if (inFlightIdsRef.current.has(item.id)) return false;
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
    const initialTimer = window.setTimeout(tick, 4000);
    const interval = window.setInterval(tick, POLL_INTERVAL_MS);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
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
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => a.scheduledMs - b.scheduledMs);
  }, [items, nowMs]);

  const dueCount = useMemo(
    () => armedItems.filter((entry) => entry.isDue).length,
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
