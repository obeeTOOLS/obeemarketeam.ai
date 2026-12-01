import { useEffect, useState } from 'react';
import { AnalystView } from './components/AnalystView';
import { BlueprintView } from './components/BlueprintView';
import { BrandBrainView } from './components/BrandBrainView';
import { CampaignStudioView } from './components/CampaignStudioView';
import { ContentQueueView } from './components/ContentQueueView';
import { GuideView } from './components/GuideView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SeoStudioView } from './components/SeoStudioView';
import { TopNav, type WorkspaceTab } from './components/TopNav';
import { useAutoRotateSupport } from './hooks/useAutoRotateSupport';
import { exportJsonFile } from './lib/exporters';
import {
  buildWorkspaceBackupSnapshot,
  loadActiveBrandId,
  loadBrands,
  loadCampaigns,
  loadQueue,
  restoreWorkspaceBackupSnapshot,
  saveActiveBrandId,
  saveBrands,
  saveCampaigns,
  saveQueue,
  type WorkspaceBackupSnapshot,
} from './lib/storage';
import type {
  BrandBrain,
  CampaignKit,
  ContentQueueItem,
} from './shared/marketingTypes';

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
  const [pendingSeoQueueItemId, setPendingSeoQueueItemId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeBrand = brands.find((b) => b.id === activeBrandId) ?? brands[0];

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

  function notify(message: string) {
    setToastMessage(message);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }

  function handleSaveBrand(updated: BrandBrain) {
    setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  }

  function handleCreateBrand(brand: BrandBrain) {
    setBrands((prev) => [brand, ...prev]);
    setActiveBrandId(brand.id);
  }

  function handleDeleteBrand(id: string) {
    setBrands((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (next.length > 0 && activeBrandId === id) {
        setActiveBrandId(next[0].id);
      }
      return next;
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
  }

  function handleAddQueueItems(items: ContentQueueItem[]) {
    setQueueItems((prev) => [...items, ...prev]);
  }

  function handleUpdateQueueItem(updated: ContentQueueItem) {
    setQueueItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  function handleDeleteQueueItem(id: string) {
    setQueueItems((prev) => prev.filter((item) => item.id !== id));
  }

  function handleOpenQueueItemInSeo(item: ContentQueueItem) {
    const matchedBrand = brands.find(
      (b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()
    );
    if (matchedBrand && matchedBrand.id !== activeBrandId) {
      setActiveBrandId(matchedBrand.id);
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
    setCampaigns(snapshot.campaigns);
    setActiveCampaignId(snapshot.campaigns[0]?.id ?? null);
    setQueueItems(snapshot.queue);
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
        onSelectBrand={(id) => {
          setActiveBrandId(id);
          const selected = brands.find((b) => b.id === id);
          if (selected) {
            notify(`Konteks aktif beralih ke Brand Brain "${selected.brandName}".`);
          }
        }}
        queueCount={queueItems.length}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNotify={notify}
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
            onSelectBrand={setActiveBrandId}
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
            onSelectBrand={setActiveBrandId}
            campaigns={campaigns}
            items={queueItems}
            onUpdateItem={handleUpdateQueueItem}
            onAddItem={(item) => handleAddQueueItems([item])}
            onAddItems={handleAddQueueItems}
            onDeleteItem={handleDeleteQueueItem}
            onSendToSeoStudio={handleOpenQueueItemInSeo}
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
