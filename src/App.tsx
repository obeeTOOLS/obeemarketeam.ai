import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { AnalystView } from './components/AnalystView';
import { BlueprintView } from './components/BlueprintView';
import { BrandBrainView } from './components/BrandBrainView';
import { CampaignStudioView } from './components/CampaignStudioView';
import { ContentQueueView } from './components/ContentQueueView';
import { GuideView } from './components/GuideView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SeoStudioView } from './components/SeoStudioView';
import { TopNav, type CloudSyncStatus, type WorkspaceTab } from './components/TopNav';
import { useAutoRotateSupport } from './hooks/useAutoRotateSupport';
import {
  clearKnownCloudTimestamps,
  deleteCloudBrand,
  deleteCloudQueueItem,
  ensureCloudWorkspaceInitialized,
  saveCloudWorkspaceMeta,
  subscribeCloudWorkspace,
  uploadBundleItemsToCloud,
  upsertCloudBrand,
  upsertCloudCalendar,
  upsertCloudCampaign,
  upsertCloudQueueItem,
  upsertCloudQueueItems,
  type LocalWorkspaceBundle,
} from './lib/cloudSync';
import { exportJsonFile } from './lib/exporters';
import { auth } from './lib/firebase';
import {
  consumeGoogleRedirectResult,
  parseGoogleAuthError,
  signInForCloudSync,
  signInForCloudSyncRedirect,
  signOutGoogleDrive,
  type GoogleAuthErrorDetail,
} from './lib/googleDriveAuth';
import {
  buildWorkspaceBackupSnapshot,
  loadActiveBrandId,
  loadBrands,
  loadCalendarsByBrand,
  loadCampaigns,
  loadQueue,
  loadWebhookLogs,
  loadWebhookProfiles,
  restoreWorkspaceBackupSnapshot,
  saveActiveBrandId,
  saveBrands,
  saveCalendarsByBrand,
  saveCampaigns,
  saveQueue,
  saveWebhookLogs,
  saveWebhookProfiles,
  type WorkspaceBackupSnapshot,
} from './lib/storage';
import type {
  BrandBrain,
  CampaignKit,
  ContentCalendarOutput,
  ContentQueueItem,
  WebhookDispatchLog,
  WebhookProfilesStore,
} from './shared/marketingTypes';

function formatCloudErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (raw.includes('auth/popup-blocked')) {
    return 'Popup login diblokir browser. Izinkan popup lalu coba lagi.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Domain aplikasi belum terdaftar di Firebase Authorized Domains.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Akses Cloud Sync ditolak. Pastikan email akun Google terverifikasi lalu masuk ulang.';
  }
  if (raw.includes('unavailable') || raw.includes('offline')) {
    return 'Perangkat sedang offline. Perubahan tetap aman secara lokal dan akan tersinkronisasi saat online.';
  }
  return 'Gagal menyinkronkan ke Cloud. Coba klik Sinkronkan Ulang.';
}

export default function App() {
  useAutoRotateSupport();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('campaign');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [brands, setBrands] = useState<BrandBrain[]>(() => loadBrands());
  const [activeBrandId, setActiveBrandId] = useState<string>(() =>
    loadActiveBrandId(loadBrands())
  );
  const [campaigns, setCampaigns] = useState<CampaignKit[]>(() => loadCampaigns());
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(
    () => loadCampaigns()[0]?.id ?? null
  );
  const [queueItems, setQueueItems] = useState<ContentQueueItem[]>(() => loadQueue());
  const [calendarsByBrand, setCalendarsByBrand] = useState<Record<string, ContentCalendarOutput>>(
    () => loadCalendarsByBrand()
  );
  const [webhookProfiles, setWebhookProfiles] = useState<WebhookProfilesStore>(() =>
    loadWebhookProfiles()
  );
  const [webhookLogs, setWebhookLogs] = useState<WebhookDispatchLog[]>(() => loadWebhookLogs());
  const [pendingSeoQueueItemId, setPendingSeoQueueItemId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real-time Cross-Device Cloud Sync State (Firebase Auth + Firestore)
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('signed-out');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudDomainIssue, setCloudDomainIssue] = useState<GoogleAuthErrorDetail | null>(null);
  const [popupHelpNeeded, setPopupHelpNeeded] = useState(false);
  const [isCloudBusy, setIsCloudBusy] = useState(false);

  const debouncedTimersRef = useRef<Map<string, number>>(new Map());
  const pendingCloudActiveBrandRef = useRef<string | null>(null);
  const latestBundleRef = useRef<LocalWorkspaceBundle>({
    brands,
    activeBrandId,
    campaigns,
    queue: queueItems,
    calendarsByBrand,
    webhookProfiles,
    webhookLogs,
  });

  latestBundleRef.current = {
    brands,
    activeBrandId,
    campaigns,
    queue: queueItems,
    calendarsByBrand,
    webhookProfiles,
    webhookLogs,
  };

  const activeBrand = brands.find((b) => b.id === activeBrandId) ?? brands[0];

  // Mirror all workspace collections to localStorage as fast offline cache
  useEffect(() => {
    saveBrands(brands);
  }, [brands]);

  useEffect(() => {
    saveActiveBrandId(activeBrandId);
  }, [activeBrandId]);

  useEffect(() => {
    saveCampaigns(campaigns);
  }, [campaigns]);

  useEffect(() => {
    saveQueue(queueItems);
  }, [queueItems]);

  useEffect(() => {
    saveCalendarsByBrand(calendarsByBrand);
  }, [calendarsByBrand]);

  useEffect(() => {
    saveWebhookProfiles(webhookProfiles);
  }, [webhookProfiles]);

  useEffect(() => {
    saveWebhookLogs(webhookLogs);
  }, [webhookLogs]);

  function clearDebouncedTimers() {
    for (const timerId of debouncedTimersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    debouncedTimersRef.current.clear();
  }

  function scheduleDebouncedCloudWrite(key: string, fn: () => Promise<void>, delayMs = 450) {
    const existing = debouncedTimersRef.current.get(key);
    if (existing) {
      window.clearTimeout(existing);
    }
    const timerId = window.setTimeout(() => {
      debouncedTimersRef.current.delete(key);
      void fn().catch((err) => {
        console.error('Cloud sync debounced write error:', err);
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));
      });
    }, delayMs);
    debouncedTimersRef.current.set(key, timerId);
  }

  function runImmediateCloudWrite(fn: (uid: string) => Promise<void>) {
    if (!cloudUser || !cloudUser.emailVerified) return;
    const uid = cloudUser.uid;
    void fn(uid).catch((err) => {
      console.error('Cloud sync write error:', err);
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(err));
    });
  }

  function notify(message: string) {
    setToastMessage(message);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }

  // Subscribe to Firebase Auth & real-time Firestore workspace listeners
  useEffect(() => {
    let cancelled = false;
    let unsubCloud: (() => void) | null = null;

    // Pick up any completed signInWithRedirect result (also hydrates Drive token in memory)
    void consumeGoogleRedirectResult().then((res) => {
      if (!cancelled && res) {
        setPopupHelpNeeded(false);
        notify(
          res.hasDriveAccess
            ? `Terhubung sebagai ${res.user.email || 'Akun Google'} (Cloud Sync + Google Drive aktif).`
            : `Terhubung sebagai ${res.user.email || 'Akun Google'} (Cloud Sync aktif).`
        );
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }
      clearDebouncedTimers();

      if (!user) {
        clearKnownCloudTimestamps();
        setCloudUser(null);
        setCloudStatus('signed-out');
        setCloudError(null);
        return;
      }

      setCloudUser(user);

      if (!user.emailVerified) {
        setCloudStatus('error');
        setCloudError('Email akun Google belum terverifikasi. Verifikasi email untuk mengaktifkan Cloud Sync.');
        return;
      }

      setCloudStatus('syncing');
      setCloudError(null);

      try {
        const initResult = await ensureCloudWorkspaceInitialized(
          user.uid,
          latestBundleRef.current
        );
        if (cancelled) return;

        if (initResult.migratedFromLocal) {
          notify(
            `Cloud Sync aktif! ${initResult.itemCount} data lokal dari perangkat ini berhasil diunggah ke Cloud.`
          );
        } else if (initResult.mergedFromLocal) {
          notify(
            `Cloud Sync aktif! ${initResult.itemCount} data lokal dari perangkat ini berhasil digabungkan ke Cloud.`
          );
        }

        unsubCloud = subscribeCloudWorkspace(user.uid, {
          onMeta: (meta) => {
            if (cancelled) return;
            if (meta.webhookProfiles) {
              setWebhookProfiles(meta.webhookProfiles);
            }
            if (meta.webhookLogs) {
              setWebhookLogs(meta.webhookLogs);
            }
            if (meta.activeBrandId) {
              pendingCloudActiveBrandRef.current = meta.activeBrandId;
              setBrands((currentBrands) => {
                if (currentBrands.some((b) => b.id === meta.activeBrandId)) {
                  setActiveBrandId(meta.activeBrandId);
                }
                return currentBrands;
              });
            }
            setCloudStatus('synced');
            setCloudError(null);
          },
          onBrands: (cloudBrands) => {
            if (cancelled || cloudBrands.length === 0) return;
            setBrands(cloudBrands);
            setActiveBrandId((prevId) => {
              const preferred = pendingCloudActiveBrandRef.current;
              if (preferred && cloudBrands.some((b) => b.id === preferred)) {
                return preferred;
              }
              if (cloudBrands.some((b) => b.id === prevId)) {
                return prevId;
              }
              return cloudBrands[0].id;
            });
            setCloudStatus('synced');
            setCloudError(null);
          },
          onQueue: (cloudQueue) => {
            if (cancelled) return;
            setQueueItems(cloudQueue);
            setCloudStatus('synced');
            setCloudError(null);
          },
          onCampaigns: (cloudCampaigns) => {
            if (cancelled) return;
            setCampaigns(cloudCampaigns);
            setActiveCampaignId((prev) => {
              if (prev && cloudCampaigns.some((c) => c.id === prev)) return prev;
              return cloudCampaigns[0]?.id ?? null;
            });
            setCloudStatus('synced');
            setCloudError(null);
          },
          onCalendars: (cloudCalendars) => {
            if (cancelled) return;
            setCalendarsByBrand(cloudCalendars);
            setCloudStatus('synced');
            setCloudError(null);
          },
          onError: (err) => {
            if (cancelled) return;
            console.error('Cloud workspace listener error:', err);
            setCloudStatus('error');
            setCloudError(formatCloudErrorMessage(err));
          },
        });

        setCloudStatus('synced');
      } catch (err) {
        if (cancelled) return;
        console.error('Cloud workspace initialization error:', err);
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));
      }
    });

    return () => {
      cancelled = true;
      clearDebouncedTimers();
      if (unsubCloud) unsubCloud();
      unsubAuth();
    };
  }, []);

  async function handleCloudSignIn() {
    setIsCloudBusy(true);
    setCloudError(null);
    setCloudDomainIssue(null);
    const startedAt = Date.now();

    // If popup stays open/white for >12s, reveal non-popup Redirect fallback + Backup option
    const stuckTimer = window.setTimeout(() => {
      setPopupHelpNeeded(true);
    }, 12_000);

    try {
      const { user, hasDriveAccess } = await signInForCloudSync();
      window.clearTimeout(stuckTimer);
      setPopupHelpNeeded(false);
      notify(
        hasDriveAccess
          ? `Terhubung sebagai ${user.email || 'Akun Google'} (Cloud Sync + Google Drive aktif).`
          : `Terhubung sebagai ${user.email || 'Akun Google'} (Cloud Sync aktif).`
      );
    } catch (err) {
      window.clearTimeout(stuckTimer);
      const parsed = parseGoogleAuthError(err);
      if (parsed.silent) {
        if (Date.now() - startedAt > 5_000) {
          setPopupHelpNeeded(true);
        }
        return;
      }
      if (parsed.isUnauthorizedDomain) {
        setCloudDomainIssue(parsed);
        setCloudStatus('error');
        setCloudError(parsed.message);
        notify(
          `Domain "${parsed.hostname}" perlu ditambahkan di Firebase Authorized Domains (klik tombol Cloud Sync untuk tautan cepat).`
        );
        return;
      }
      setPopupHelpNeeded(true);
      setCloudError(parsed.message);
      notify(parsed.message);
    } finally {
      window.clearTimeout(stuckTimer);
      setIsCloudBusy(false);
    }
  }

  async function handleCloudSignInRedirect() {
    setIsCloudBusy(true);
    setCloudError(null);
    try {
      notify('Mengalihkan ke halaman login Google tanpa popup...');
      await signInForCloudSyncRedirect();
    } catch (err) {
      const parsed = parseGoogleAuthError(err);
      setCloudError(parsed.message);
      notify(parsed.message);
      setIsCloudBusy(false);
    }
  }

  async function handleCloudSignOut() {
    setIsCloudBusy(true);
    try {
      clearDebouncedTimers();
      clearKnownCloudTimestamps();
      await signOutGoogleDrive();
      notify('Cloud Sync dinonaktifkan di perangkat ini. Data lokal tetap tersimpan aman.');
    } catch (err) {
      console.error('Sign out error:', err);
      notify('Gagal keluar dari akun Google. Coba lagi.');
    } finally {
      setIsCloudBusy(false);
    }
  }

  async function handleForceSyncLocalToCloud() {
    if (!cloudUser || !cloudUser.emailVerified) return;
    setIsCloudBusy(true);
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      const bundle = latestBundleRef.current;
      const count = await uploadBundleItemsToCloud(cloudUser.uid, bundle);
      await saveCloudWorkspaceMeta(cloudUser.uid, {
        activeBrandId: bundle.activeBrandId,
        webhookProfiles: bundle.webhookProfiles,
        webhookLogs: bundle.webhookLogs,
      });
      setCloudStatus('synced');
      notify(`Sinkronisasi selesai! ${count} item dari perangkat ini sudah diperbarui di Cloud.`);
    } catch (err) {
      console.error('Force sync error:', err);
      const friendly = formatCloudErrorMessage(err);
      setCloudStatus('error');
      setCloudError(friendly);
      notify(friendly);
    } finally {
      setIsCloudBusy(false);
    }
  }

  function handleSelectBrand(id: string, showToast = false) {
    setActiveBrandId(id);
    pendingCloudActiveBrandRef.current = id;
    runImmediateCloudWrite((uid) =>
      saveCloudWorkspaceMeta(uid, {
        activeBrandId: id,
        webhookProfiles: latestBundleRef.current.webhookProfiles,
        webhookLogs: latestBundleRef.current.webhookLogs,
      })
    );
    if (showToast) {
      const selected = brands.find((b) => b.id === id);
      if (selected) {
        notify(`Konteks aktif beralih ke Brand Brain "${selected.brandName}".`);
      }
    }
  }

  function handleSaveBrand(updated: BrandBrain) {
    setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    if (cloudUser && cloudUser.emailVerified) {
      const uid = cloudUser.uid;
      scheduleDebouncedCloudWrite(`brand:${updated.id}`, () => upsertCloudBrand(uid, updated), 450);
    }
  }

  function handleCreateBrand(brand: BrandBrain) {
    setBrands((prev) => [brand, ...prev]);
    setActiveBrandId(brand.id);
    pendingCloudActiveBrandRef.current = brand.id;
    runImmediateCloudWrite(async (uid) => {
      await upsertCloudBrand(uid, brand);
      await saveCloudWorkspaceMeta(uid, {
        activeBrandId: brand.id,
        webhookProfiles: latestBundleRef.current.webhookProfiles,
        webhookLogs: latestBundleRef.current.webhookLogs,
      });
    });
  }

  function handleDeleteBrand(id: string) {
    let nextActiveId = activeBrandId;
    setBrands((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (next.length > 0 && activeBrandId === id) {
        nextActiveId = next[0].id;
        setActiveBrandId(nextActiveId);
        pendingCloudActiveBrandRef.current = nextActiveId;
      }
      return next;
    });
    runImmediateCloudWrite(async (uid) => {
      await deleteCloudBrand(uid, id);
      if (nextActiveId !== id) {
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: nextActiveId,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
        });
      }
    });
  }

  function handleUpsertCampaign(kit: CampaignKit) {
    setCampaigns((prev) => {
      const exists = prev.some((c) => c.id === kit.id);
      if (exists) {
        return prev.map((c) => (c.id === kit.id ? kit : c));
      }
      return [kit, ...prev];
    });
    runImmediateCloudWrite((uid) => upsertCloudCampaign(uid, kit));
  }

  function handleAddQueueItems(items: ContentQueueItem[]) {
    setQueueItems((prev) => [...items, ...prev]);
    runImmediateCloudWrite((uid) => upsertCloudQueueItems(uid, items));
  }

  function handleUpdateQueueItem(updated: ContentQueueItem) {
    setQueueItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (cloudUser && cloudUser.emailVerified) {
      const uid = cloudUser.uid;
      scheduleDebouncedCloudWrite(`queue:${updated.id}`, () => upsertCloudQueueItem(uid, updated), 450);
    }
  }

  function handleDeleteQueueItem(id: string) {
    const timer = debouncedTimersRef.current.get(`queue:${id}`);
    if (timer) {
      window.clearTimeout(timer);
      debouncedTimersRef.current.delete(`queue:${id}`);
    }
    setQueueItems((prev) => prev.filter((item) => item.id !== id));
    runImmediateCloudWrite((uid) => deleteCloudQueueItem(uid, id));
  }

  function handleSaveCalendar(brandId: string, calendar: ContentCalendarOutput) {
    setCalendarsByBrand((prev) => ({ ...prev, [brandId]: calendar }));
    runImmediateCloudWrite((uid) => upsertCloudCalendar(uid, brandId, calendar));
  }

  function handleChangeWebhookProfiles(
    updater: (prev: WebhookProfilesStore) => WebhookProfilesStore
  ) {
    setWebhookProfiles((prev) => {
      const next = updater(prev);
      if (cloudUser && cloudUser.emailVerified) {
        const uid = cloudUser.uid;
        scheduleDebouncedCloudWrite(
          'meta:webhooks',
          () =>
            saveCloudWorkspaceMeta(uid, {
              activeBrandId: latestBundleRef.current.activeBrandId,
              webhookProfiles: next,
              webhookLogs: latestBundleRef.current.webhookLogs,
            }),
          500
        );
      }
      return next;
    });
  }

  function handleAppendWebhookLog(entry: WebhookDispatchLog) {
    setWebhookLogs((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      runImmediateCloudWrite((uid) =>
        saveCloudWorkspaceMeta(uid, {
          activeBrandId: latestBundleRef.current.activeBrandId,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: next,
        })
      );
      return next;
    });
  }

  function handleOpenQueueItemInSeo(item: ContentQueueItem) {
    const matchedBrand = brands.find(
      (b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()
    );
    if (matchedBrand && matchedBrand.id !== activeBrandId) {
      handleSelectBrand(matchedBrand.id, false);
    }
    setPendingSeoQueueItemId(item.id);
    setActiveTab('seo');
    notify(`Bahan "${item.title}" dimuat ke SEO & Script Studio.`);
  }

  function handleExportWorkspaceBackup() {
    const snapshot = buildWorkspaceBackupSnapshot({
      brands,
      activeBrandId,
      campaigns,
      queue: queueItems,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    exportJsonFile(snapshot, `marketeam-ai-backup-${stamp}.json`);
    notify(
      `Backup lengkap diunduh (${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue, ${snapshot.campaigns.length} Kampanye).`
    );
  }

  function handleRestoreWorkspaceBackup(snapshot: WorkspaceBackupSnapshot) {
    restoreWorkspaceBackupSnapshot(snapshot);
    setBrands(snapshot.brands);
    setActiveBrandId(snapshot.activeBrandId);
    pendingCloudActiveBrandRef.current = snapshot.activeBrandId;
    setCampaigns(snapshot.campaigns);
    setActiveCampaignId(snapshot.campaigns[0]?.id ?? null);
    setQueueItems(snapshot.queue);
    setCalendarsByBrand(snapshot.calendarsByBrand);
    setWebhookProfiles(snapshot.webhookProfiles);

    if (cloudUser && cloudUser.emailVerified) {
      const uid = cloudUser.uid;
      void (async () => {
        try {
          setCloudStatus('syncing');
          await uploadBundleItemsToCloud(uid, {
            brands: snapshot.brands,
            activeBrandId: snapshot.activeBrandId,
            campaigns: snapshot.campaigns,
            queue: snapshot.queue,
            calendarsByBrand: snapshot.calendarsByBrand,
            webhookProfiles: snapshot.webhookProfiles,
            webhookLogs: latestBundleRef.current.webhookLogs,
          });
          await saveCloudWorkspaceMeta(uid, {
            activeBrandId: snapshot.activeBrandId,
            webhookProfiles: snapshot.webhookProfiles,
            webhookLogs: latestBundleRef.current.webhookLogs,
          });
          setCloudStatus('synced');
          notify(
            `Workspace dipulihkan & disinkronkan ke Cloud (${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue).`
          );
        } catch (err) {
          console.error('Restore cloud sync error:', err);
          setCloudStatus('error');
          setCloudError(formatCloudErrorMessage(err));
        }
      })();
      return;
    }

    notify(
      `Workspace dipulihkan: ${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue, dan ${Object.keys(snapshot.calendarsByBrand).length} Kalender 30 Hari aktif!`
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6F0] text-[#162A47]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        brands={brands}
        activeBrand={activeBrand}
        onSelectBrand={(id) => handleSelectBrand(id, true)}
        queueCount={queueItems.length}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNotify={notify}
        cloudSync={{
          status: cloudStatus,
          userEmail: cloudUser?.email ?? null,
          userName: cloudUser?.displayName ?? null,
          errorMessage: cloudError,
          unauthorizedDomainHost: cloudDomainIssue?.hostname ?? null,
          unauthorizedDomainUrl: cloudDomainIssue?.consoleUrl ?? null,
          syncCounts: {
            brands: brands.length,
            campaigns: campaigns.length,
            queue: queueItems.length,
          },
          popupHelpNeeded,
          isBusy: isCloudBusy,
          onSignIn: () => void handleCloudSignIn(),
          onSignInRedirect: () => void handleCloudSignInRedirect(),
          onExportBackup: handleExportWorkspaceBackup,
          onSignOut: () => void handleCloudSignOut(),
          onForceSync: () => void handleForceSyncLocalToCloud(),
        }}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto pwa-safe-x py-5 sm:py-6 pwa-safe-bottom">
        {activeTab === 'campaign' && (
          <CampaignStudioView
            activeBrand={activeBrand}
            campaigns={campaigns}
            activeCampaignId={activeCampaignId}
            onSelectCampaign={setActiveCampaignId}
            onUpsertCampaign={handleUpsertCampaign}
            onAddQueueItems={handleAddQueueItems}
            onNotify={notify}
          />
        )}

        {activeTab === 'brand' && (
          <BrandBrainView
            brands={brands}
            activeBrand={activeBrand}
            workspaceCounts={{
              campaigns: campaigns.length,
              queue: queueItems.length,
            }}
            onSelectBrand={(id) => handleSelectBrand(id, false)}
            onSaveBrand={handleSaveBrand}
            onCreateBrand={handleCreateBrand}
            onDeleteBrand={handleDeleteBrand}
            onExportWorkspaceBackup={handleExportWorkspaceBackup}
            onRestoreWorkspaceBackup={handleRestoreWorkspaceBackup}
            onNotify={notify}
          />
        )}

        {activeTab === 'seo' && (
          <SeoStudioView
            activeBrand={activeBrand}
            campaigns={campaigns}
            queueItems={queueItems}
            initialQueueItemId={pendingSeoQueueItemId}
            onConsumeInitialQueueItem={() => setPendingSeoQueueItemId(null)}
            onAddQueueItems={handleAddQueueItems}
            onNotify={notify}
          />
        )}

        {activeTab === 'analyst' && (
          <AnalystView
            activeBrand={activeBrand}
            queueItems={queueItems}
            onAddQueueItems={handleAddQueueItems}
            onNotify={notify}
          />
        )}

        {activeTab === 'queue' && (
          <ContentQueueView
            brands={brands}
            activeBrand={activeBrand}
            onSelectBrand={(id) => handleSelectBrand(id, false)}
            campaigns={campaigns}
            items={queueItems}
            onUpdateItem={handleUpdateQueueItem}
            onAddItem={(item) => handleAddQueueItems([item])}
            onAddItems={handleAddQueueItems}
            onDeleteItem={handleDeleteQueueItem}
            onSendToSeoStudio={handleOpenQueueItemInSeo}
            calendarsByBrand={calendarsByBrand}
            onSaveCalendar={handleSaveCalendar}
            webhookProfiles={webhookProfiles}
            onChangeWebhookProfiles={handleChangeWebhookProfiles}
            webhookLogs={webhookLogs}
            onAppendWebhookLog={handleAppendWebhookLog}
            onNotify={notify}
          />
        )}

        {activeTab === 'blueprint' && <BlueprintView />}

        {activeTab === 'guide' && <GuideView onNavigate={setActiveTab} />}
      </main>

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pwa-toast-position fixed z-50 max-w-sm px-4 py-3 bg-[#162A47] text-white text-xs font-medium rounded-xl border border-[#2A456D] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
