import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clapperboard,
  Cloud,
  Copy,
  Download,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Users,
  Webhook,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { downloadMakeScenarioBlueprint, type MakeBlueprintMode } from '../lib/makeBlueprint';
import type {
  BrandBrain,
  BrandWebhookOverride,
  ContentQueueItem,
  WebhookAuthHeader,
  WebhookConfig,
  WebhookDispatchLog,
  WebhookProfilesStore,
  WebhookProvider,
  WebhookRoutingMode,
} from '../shared/marketingTypes';

interface WebhookPublishPanelProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onSelectBrand: (id: string) => void;
  profiles: WebhookProfilesStore;
  authTokensByScope: Record<string, string>;
  onChangeSharedConfig: (next: WebhookConfig) => void;
  onChangeBrandOverride: (brandId: string, next: BrandWebhookOverride) => void;
  onChangeAuthToken: (scopeKey: string, token: string) => void;
  activeBrandReadyItems: ContentQueueItem[];
  allReadyItems: ContentQueueItem[];
  logs: WebhookDispatchLog[];
  isSending: boolean;
  onSendTestPing: () => Promise<void>;
  onSendReelsStructureTest: () => Promise<void>;
  onSendActiveBrandReady: () => Promise<void>;
  onSendAllClientsAutoRoute: () => Promise<void>;
  isCloudConnected?: boolean;
  syncStatus?: 'idle' | 'saving' | 'saved' | 'error';
  syncError?: string | null;
  lastSyncedAt?: string | null;
  onSaveToCloudNow?: () => Promise<void>;
  onReloadFromCloud?: () => Promise<void>;
}

const PROVIDERS: Array<{ id: WebhookProvider; label: string; placeholder: string; note: string }> = [
  {
    id: 'make',
    label: 'Make.com',
    placeholder: 'https://hook.eu1.make.com/xxxxxxxxxxxxxxxxxxxxxxxx',
    note: 'Cukup 1 Webhook Make.com untuk semua klien (pisahkan di Router pakai 2. brandName / 2. accountTag), atau pasang URL khusus per klien.',
  },
  {
    id: 'n8n',
    label: 'n8n',
    placeholder: 'https://n8n.domainanda.com/webhook/marketeam-publish',
    note: 'Gunakan node Webhook (method POST) + Split Out (body.items) + Switch berdasarkan brandName atau accountTag untuk multi-klien.',
  },
  {
    id: 'zapier',
    label: 'Zapier',
    placeholder: 'https://hooks.zapier.com/hooks/catch/123456/abcdef/',
    note: 'Pilih trigger "Webhooks by Zapier > Catch Hook" lalu gunakan Paths berdasarkan brandName / channel.',
  },
  {
    id: 'custom',
    label: 'Custom HTTPS',
    placeholder: 'https://api.domainanda.com/webhooks/marketeam',
    note: 'Endpoint server HTTPS milik Anda sendiri yang menerima JSON POST payload multi-klien terstruktur.',
  },
];

function getBrandOverride(
  profiles: WebhookProfilesStore,
  brandId: string
): BrandWebhookOverride {
  const existing = profiles.byBrand[brandId];
  if (existing) return existing;
  return {
    mode: 'shared',
    provider: profiles.shared.provider,
    url: '',
    authHeader: 'none',
    accountTag: '',
  };
}

export function WebhookPublishPanel({
  brands,
  activeBrand,
  onSelectBrand,
  profiles,
  authTokensByScope,
  onChangeSharedConfig,
  onChangeBrandOverride,
  onChangeAuthToken,
  activeBrandReadyItems,
  allReadyItems,
  logs,
  isSending,
  onSendTestPing,
  onSendReelsStructureTest,
  onSendActiveBrandReady,
  onSendAllClientsAutoRoute,
  isCloudConnected = false,
  syncStatus = 'idle',
  syncError = null,
  lastSyncedAt = null,
  onSaveToCloudNow,
  onReloadFromCloud,
}: WebhookPublishPanelProps) {
  const [showSamplePayload, setShowSamplePayload] = useState(false);
  const [guideTab, setGuideTab] = useState<'make' | 'n8n' | 'zapier'>('make');
  const [logStatusFilter, setLogStatusFilter] = useState<'all' | 'ok' | 'error'>('all');
  const [logBrandFilter, setLogBrandFilter] = useState<string>('ALL');
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);
  const [downloadedBlueprintNote, setDownloadedBlueprintNote] = useState<string | null>(null);

  function handleDownloadMakeBlueprint(mode: MakeBlueprintMode) {
    const filename = downloadMakeScenarioBlueprint({
      brandName: activeBrand.brandName,
      mode,
    });
    setDownloadedBlueprintNote(
      `File "${filename}" berhasil diunduh. Di Make.com: buat skenario baru → klik ikon titik tiga (...) di bawah → Import Blueprint.`
    );
    window.setTimeout(() => setDownloadedBlueprintNote(null), 8000);
  }

  const logBrands = useMemo(() => {
    const unique = Array.from(
      new Set(logs.map((l) => (l.brandName || 'Umum').trim()).filter(Boolean))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [logs]);

  const logCounts = useMemo(() => {
    let ok = 0;
    let error = 0;
    for (const l of logs) {
      if (l.ok) ok += 1;
      else error += 1;
    }
    return { all: logs.length, ok, error };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (logStatusFilter === 'ok' && !log.ok) return false;
      if (logStatusFilter === 'error' && log.ok) return false;
      if (logBrandFilter !== 'ALL' && (log.brandName || 'Umum') !== logBrandFilter) {
        return false;
      }
      return true;
    });
  }, [logs, logStatusFilter, logBrandFilter]);

  const brandOverride = getBrandOverride(profiles, activeBrand.id);
  const routingMode: WebhookRoutingMode = brandOverride.mode;
  const isDedicated = routingMode === 'dedicated';

  const effectiveConfig: WebhookConfig = isDedicated ? brandOverride : profiles.shared;
  const tokenScopeKey = isDedicated ? activeBrand.id : '__shared__';
  const activeAuthToken = authTokensByScope[tokenScopeKey] ?? '';
  const activeProvider = PROVIDERS.find((p) => p.id === effectiveConfig.provider) ?? PROVIDERS[0];
  const hasEffectiveUrl = Boolean(effectiveConfig.url.trim());
  const isEffectiveUrlHttps = /^https:\/\/.+/i.test(effectiveConfig.url.trim());
  const lastKnownLogHost = useMemo(() => {
    const recentOk = logs.find((l) => l.ok && l.urlHost?.trim());
    return recentOk?.urlHost?.trim() || logs.find((l) => l.urlHost?.trim())?.urlHost?.trim() || '';
  }, [logs]);

  const activeReadyWithVisualCount = activeBrandReadyItems.filter((item) =>
    Boolean(item.imageUrl || item.videoUrl)
  ).length;
  const otherBrandsReadyCount = Math.max(0, allReadyItems.length - activeBrandReadyItems.length);

  function updateEffectiveField(patch: Partial<WebhookConfig>) {
    if (isDedicated) {
      onChangeBrandOverride(activeBrand.id, {
        ...brandOverride,
        ...patch,
        mode: 'dedicated',
      });
    } else {
      onChangeSharedConfig({
        ...profiles.shared,
        ...patch,
      });
    }
  }

  function handleSwitchMode(nextMode: WebhookRoutingMode) {
    onChangeBrandOverride(activeBrand.id, {
      ...brandOverride,
      mode: nextMode,
    });
  }

  function handleChangeAccountTag(tag: string) {
    onChangeBrandOverride(activeBrand.id, {
      ...brandOverride,
      accountTag: tag,
    });
  }

  const sampleTag =
    brandOverride.accountTag?.trim() ||
    `@${activeBrand.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;

  const samplePayload = {
    event: 'marketeam.content.publish',
    source: 'Marketeam',
    provider: effectiveConfig.provider,
    sentAt: new Date().toISOString(),
    brandName: activeBrand.brandName,
    accountTag: sampleTag,
    itemCount: 1,
    items: [
      {
        id: 'q_example_01',
        brandName: activeBrand.brandName,
        accountTag: sampleTag,
        title: `Promo & Edukasi — ${activeBrand.brandName}`,
        channel: 'Instagram',
        contentType: 'Feed / Ads',
        status: 'Scheduled',
        scheduledFor: '2026-12-01',
        scheduledTimeWib: '19:30',
        scheduledAtIso: '2026-12-01T19:30:00+07:00',
        mediaType: 'video',
        isVideo: true,
        publishTargets: ['instagram_reels', 'tiktok'],
        publishToInstagramReels: true,
        publishToTikTok: true,
        videoUrl: 'https://your-blob.public.blob.vercel-storage.com/marketeam-video/reels.mp4',
        coverImageUrl: 'https://your-blob.public.blob.vercel-storage.com/marketeam-media/cover-9x16.jpg',
        videoDurationSec: 35,
        leadCtaKeyword: 'INFO',
        body: '[HOOK] ... caption Instagram Reels siap tayang ...\n\nMau info lengkap? Komen "INFO" di bawah!',
        tiktokCaption: 'Caption singkat khusus TikTok — komen "INFO" biar langsung aku DM detailnya! #reels #tiktok',
        metadataSummary: 'Campaign Kit / Kalender 30 Hari',
        imageUrl: 'https://your-blob.public.blob.vercel-storage.com/marketeam-media/cover-9x16.jpg',
        imageAspectRatio: '9:16',
      },
    ],
  };

  return (
    <div className="p-6 space-y-6">
      {/* Multi-Account Client Selector Strip */}
      <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#E87D1E] shrink-0" />
            <h2 className="text-sm font-bold text-[#162A47]">
              Pengaturan Multi-Akun / Multi-Klien ({brands.length} Brand)
            </h2>
          </div>
          <span className="text-xs text-[#64748B]">
            Pilih klien untuk mengatur tag akun atau URL Webhook khusus per klien.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {brands.map((brand) => {
            const ov = getBrandOverride(profiles, brand.id);
            const active = brand.id === activeBrand.id;
            const resolvedUrl = ov.mode === 'dedicated' ? ov.url : profiles.shared.url;
            const hasUrl = Boolean(resolvedUrl.trim());
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => onSelectBrand(brand.id)}
                className={`px-3 py-2 text-left rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : 'bg-[#FAF6F0]/70 text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>{brand.brandName}</span>
                  {ov.accountTag?.trim() && (
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        active ? 'text-[#FBBF77]' : 'text-[#64748B]'
                      }`}
                    >
                      {ov.accountTag.trim()}
                    </span>
                  )}
                </div>
                <div
                  className={`font-mono text-[11px] mt-0.5 ${
                    active
                      ? hasUrl
                        ? 'text-[#5EEAD4]'
                        : 'text-slate-300'
                      : hasUrl
                        ? 'text-[#1A7A62]'
                        : 'text-[#64748B]'
                  }`}
                >
                  {ov.mode === 'dedicated'
                    ? hasUrl
                      ? `Webhook Khusus (${ov.provider})`
                      : 'Webhook Khusus · Belum diisi'
                    : hasUrl
                      ? `Webhook Agensi (${profiles.shared.provider})`
                      : 'Webhook Agensi · Belum diisi'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Brand Webhook Configuration Card */}
      <div className="p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Webhook className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-[#162A47]">
                Webhook Auto-Publish — Klien Aktif: {activeBrand.brandName}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Gunakan 1 URL Webhook Agensi bersama (hemat skenario Make.com) atau pasang URL Webhook khusus untuk klien ini.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
            <button
              type="button"
              onClick={() =>
                handleDownloadMakeBlueprint(isDedicated ? 'single_brand' : 'multi_brand')
              }
              title="Unduh file template skenario Make.com (.json) siap impor — sudah termasuk Webhook, Iterator, dan Router Foto / Carousel / Reels"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span>Unduh Blueprint Make.com</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSamplePayload((prev) => !prev)}
              className="text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap shrink-0 px-1"
            >
              {showSamplePayload ? 'Tutup Contoh JSON' : 'Lihat Format JSON'}
            </button>
          </div>
        </div>

        {downloadedBlueprintNote && (
          <div className="px-3.5 py-2.5 bg-[#EEF7F4] border border-[#B6DDD2] rounded-lg text-xs text-[#14634F] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{downloadedBlueprintNote}</span>
          </div>
        )}

        {/* Routing Mode & Per-Client Account Tag */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3.5 bg-white border border-[#E6DFD5] rounded-lg">
          <div className="lg:col-span-7 space-y-1.5">
            <span className="block text-xs font-semibold text-[#162A47]">
              Mode Routing untuk {activeBrand.brandName}
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <label
                className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                  !isDedicated
                    ? 'border-[#1A7A62] bg-[#FAF6F0] font-semibold text-[#162A47]'
                    : 'border-[#DDD4C7] text-[#475569]'
                }`}
              >
                <input
                  type="radio"
                  name={`wh-mode-${activeBrand.id}`}
                  checked={!isDedicated}
                  onChange={() => handleSwitchMode('shared')}
                  className="accent-[#1A7A62]"
                />
                <span>1 Webhook Agensi Bersama (via Router)</span>
              </label>

              <label
                className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                  isDedicated
                    ? 'border-[#E87D1E] bg-[#FFF8F1] font-semibold text-[#162A47]'
                    : 'border-[#DDD4C7] text-[#475569]'
                }`}
              >
                <input
                  type="radio"
                  name={`wh-mode-${activeBrand.id}`}
                  checked={isDedicated}
                  onChange={() => handleSwitchMode('dedicated')}
                  className="accent-[#E87D1E]"
                />
                <span>URL Webhook Khusus Klien Ini</span>
              </label>
            </div>
          </div>

          <div className="lg:col-span-5">
            <label htmlFor="wh-account-tag" className="block text-xs font-semibold text-[#162A47] mb-1">
              Tag / Handle Akun Klien (untuk Filter Router)
            </label>
            <input
              id="wh-account-tag"
              type="text"
              value={brandOverride.accountTag || ''}
              onChange={(e) => handleChangeAccountTag(e.target.value)}
              placeholder={`Contoh: ${sampleTag}`}
              className="w-full h-9 px-3 font-mono text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
            />
          </div>
        </div>

        {/* Provider Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">
            Platform ({isDedicated ? `Khusus ${activeBrand.brandName}` : 'Agensi Bersama'}):
          </span>
          {PROVIDERS.map((p) => {
            const active = effectiveConfig.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => updateEffectiveField({ provider: p.id })}
                className={`h-8 px-3 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#475569]">{activeProvider.note}</p>

        {/* URL & Optional Session Auth Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label htmlFor="wh-url" className="block text-xs font-semibold text-[#162A47] mb-1">
              {isDedicated
                ? `URL Webhook Khusus ${activeBrand.brandName} (Wajib HTTPS)`
                : 'URL Webhook Agensi Bersama (Wajib HTTPS)'}
            </label>
            <input
              id="wh-url"
              type="url"
              value={effectiveConfig.url}
              onChange={(e) => updateEffectiveField({ url: e.target.value })}
              onBlur={() => {
                if (isCloudConnected && onSaveToCloudNow && effectiveConfig.url.trim()) {
                  void onSaveToCloudNow();
                }
              }}
              placeholder={activeProvider.placeholder}
              className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="wh-auth-header" className="block text-xs font-semibold text-[#162A47] mb-1">
              Header Autentikasi (Opsional)
            </label>
            <select
              id="wh-auth-header"
              value={effectiveConfig.authHeader}
              onChange={(e) =>
                updateEffectiveField({ authHeader: e.target.value as WebhookAuthHeader })
              }
              className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            >
              <option value="none">Tanpa Header Auth</option>
              <option value="Authorization">Authorization (Bearer)</option>
              <option value="X-API-Key">X-API-Key</option>
              <option value="X-Webhook-Secret">X-Webhook-Secret</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="wh-token" className="block text-xs font-semibold text-[#162A47] mb-1">
              Token / Secret (Memori Sesi)
            </label>
            <input
              id="wh-token"
              type="password"
              disabled={effectiveConfig.authHeader === 'none'}
              value={activeAuthToken}
              onChange={(e) => onChangeAuthToken(tokenScopeKey, e.target.value)}
              placeholder={
                effectiveConfig.authHeader === 'none'
                  ? 'Pilih header auth dulu'
                  : 'Hanya disimpan di sesi ini'
              }
              className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        {/* Cloud Sync Persistence Bar & Recovery Guidance */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white border border-[#E6DFD5] rounded-lg">
          <div className="flex items-start sm:items-center gap-2 text-xs min-w-0">
            {syncStatus === 'saving' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#162A47] font-medium">
                  Menyimpan pengaturan Webhook ke Cloud...
                </span>
              </>
            ) : syncStatus === 'error' ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-[#DF5B42] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#991B1B] font-medium">
                  Gagal simpan ke Cloud: {syncError || 'Coba klik Simpan ke Cloud ulang.'}
                </span>
              </>
            ) : syncStatus === 'saved' && hasEffectiveUrl ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#1A7A62] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#14634F] font-semibold">
                  URL Webhook tersimpan permanen di Cloud — aman saat logout atau pindah perangkat.
                  {lastSyncedAt && (
                    <span className="font-normal text-[#64748B] ml-1">
                      ({new Date(lastSyncedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB)
                    </span>
                  )}
                </span>
              </>
            ) : !hasEffectiveUrl ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-[#E87D1E] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#475569]">
                  Tempel URL Webhook HTTPS dari {activeProvider.label} di atas lalu klik{' '}
                  <strong className="text-[#162A47]">Simpan ke Cloud</strong> untuk mengaktifkan Tes Ping &amp; jadwal baru.
                  {lastKnownLogHost && (
                    <>
                      {' '}
                      (Host terakhir tercatat: <code className="font-mono text-[#162A47]">{lastKnownLogHost}</code>)
                    </>
                  )}
                </span>
              </>
            ) : !isEffectiveUrlHttps ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-[#DF5B42] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#991B1B] font-medium">
                  URL Webhook wajib diawali <code className="font-mono">https://</code> agar diterima server.
                </span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#64748B] shrink-0 mt-0.5 sm:mt-0" />
                <span className="text-[#475569]">
                  {isCloudConnected
                    ? 'Siap disimpan permanen ke Cloud agar tidak hilang saat logout / ganti akun.'
                    : 'Masuk dengan akun Google untuk menyinkronkan URL Webhook ke Cloud.'}
                </span>
              </>
            )}
          </div>

          {isCloudConnected && (
            <div className="flex items-center gap-2 shrink-0">
              {onReloadFromCloud && (
                <button
                  type="button"
                  disabled={syncStatus === 'saving'}
                  onClick={() => void onReloadFromCloud()}
                  title="Tarik ulang pengaturan URL Webhook terbaru langsung dari server Cloud"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-[#475569] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'saving' ? 'animate-spin' : ''}`} />
                  <span>Muat dari Cloud</span>
                </button>
              )}
              {onSaveToCloudNow && (
                <button
                  type="button"
                  disabled={syncStatus === 'saving' || !hasEffectiveUrl || !isEffectiveUrlHttps}
                  onClick={() => void onSaveToCloudNow()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  {syncStatus === 'saving' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Simpan ke Cloud</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DFD5]">
          <span className="text-xs text-[#64748B]">
            URL disinkronkan ke Cloud per workspace; token auth hanya di memori sesi.{' '}
            {activeBrandReadyItems.length > 0 && (
              <strong className="text-[#162A47]">
                ({activeReadyWithVisualCount}/{activeBrandReadyItems.length} item {activeBrand.brandName} sudah punya poster / video)
              </strong>
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSending || !hasEffectiveUrl}
              title={!hasEffectiveUrl ? 'Isi kolom URL Webhook HTTPS di atas terlebih dahulu untuk mengaktifkan Tes Ping' : undefined}
              onClick={onSendTestPing}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Tes Ping ({activeBrand.brandName})</span>
            </button>

            <button
              type="button"
              disabled={isSending || !effectiveConfig.url.trim()}
              onClick={onSendReelsStructureTest}
              title="Kirim 1 contoh payload lengkap (Video Reels + TikTok + Cover + Tag + Collab + Jadwal) agar Make.com langsung membaca semua field saat klik Redetermine data structure"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#C65F0E] bg-[#FFF5EA] hover:bg-[#FEEAD5] border border-[#E87D1E]/45 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Clapperboard className="w-3.5 h-3.5" />
              )}
              <span>Tes Struktur Reels &amp; TikTok</span>
            </button>

            <button
              type="button"
              disabled={isSending || !effectiveConfig.url.trim() || activeBrandReadyItems.length === 0}
              onClick={onSendActiveBrandReady}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>
                Kirim {activeBrand.brandName} ({activeBrandReadyItems.length})
              </span>
            </button>

            {otherBrandsReadyCount > 0 && (
              <button
                type="button"
                disabled={isSending || allReadyItems.length === 0}
                onClick={onSendAllClientsAutoRoute}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isSending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Users className="w-3.5 h-3.5" />
                )}
                <span>Auto-Route Semua Klien ({allReadyItems.length})</span>
              </button>
            )}
          </div>
        </div>

        {showSamplePayload && (
          <pre className="p-4 bg-white border border-[#E6DFD5] rounded-lg font-mono text-xs text-[#162A47] overflow-x-auto leading-relaxed">
            {JSON.stringify(samplePayload, null, 2)}
          </pre>
        )}
      </div>

      {/* Step-by-step Multi-Account Connection Guide */}
      <div className="p-5 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#162A47]">
              Panduan Multi-Akun / Multi-Klien (Make.com · n8n · Zapier)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Setiap item di <code className="font-mono text-[#162A47]">items[]</code> kini membawa <code className="font-mono text-[#162A47]">brandName</code> dan <code className="font-mono text-[#162A47]">accountTag</code> agar 1 skenario bisa melayani banyak akun klien sekaligus.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setGuideTab('make')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'make' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              Make.com (Rekomendasi)
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('n8n')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'n8n' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              n8n
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('zapier')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'zapier' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              Zapier
            </button>
          </div>
        </div>

        {guideTab === 'make' && (
          <div className="space-y-3 text-xs text-[#334155] leading-relaxed">
            {/* Quick Import Blueprint Strip */}
            <div className="p-3.5 bg-white border border-[#162A47]/20 rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-[#162A47]">
                  Impor Cepat: Template Blueprint Make.com (.json) Siap Pakai
                </div>
                <p className="text-[#475569]">
                  Sudah berisi susunan <strong>Custom Webhook → Iterator → Router (Foto Tunggal, Carousel Multi-Slide, &amp; Reels)</strong>. Di Make.com cukup klik <strong>Create a new scenario → ikon (...) di bawah → Import Blueprint</strong>, lalu pilih koneksi Instagram &amp; klik <strong>Add</strong> di modul Webhook #1.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadMakeBlueprint('single_brand')}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Blueprint 1 Akun</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadMakeBlueprint('multi_brand')}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>Blueprint Multi-Brand ({activeBrand.brandName})</span>
                </button>
              </div>
            </div>

            {/* Step 1: Structure */}
            <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-1">
              <div className="font-bold text-[#162A47]">
                1. Pondasi Skenario (Cukup 1 Skenario untuk Semua Brand)
              </div>
              <p className="text-[#475569]">
                Susunan modul: <strong>Webhook #1 (Custom webhook)</strong> → <strong>Iterator #2</strong> (Array: <code className="font-mono text-[#162A47]">1. items[]</code>) → <strong>Router</strong> → cabang-cabang per akun.
              </p>
              <p className="text-[#475569]">
                Agar seluruh field foto, Reels, TikTok, Tag &amp; Collab muncul di Make.com: klik <strong>Webhook #1</strong> → tekan <strong>↻ Detect new values</strong> (hingga muncul kotak biru <em>Listening for data</em>) → klik tombol <strong>Tes Struktur Reels &amp; TikTok</strong> di atas → setelah hijau, klik <strong>Save</strong>.
              </p>
            </div>

            {/* Step 2, 3 & 4: Photo vs Carousel vs Reels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-lg space-y-2">
                <div className="font-bold text-[#162A47]">
                  2. Cabang FOTO TUNGGAL (Per Brand)
                </div>
                <div className="space-y-1 text-[#475569]">
                  <div className="font-semibold text-[#162A47]">Filter (5 syarat AND):</div>
                  <div>• <code className="font-mono">1. brandName</code> → <em>Text: Equal to (case insensitive)</em> → <code className="font-mono">{activeBrand.brandName}</code></div>
                  <div>• <code className="font-mono">2. channel</code> → <em>Text: Equal to (case insensitive)</em> → <code className="font-mono">Instagram</code></div>
                  <div>• <code className="font-mono">2. imageUrl</code> → <em>Basic operators: Exists</em></div>
                  <div>• <code className="font-mono">2. isVideo</code> → <strong><em>Boolean operators: Is false</em></strong></div>
                  <div>• <code className="font-mono">2. isCarousel</code> → <strong><em>Boolean operators: Is false</em></strong></div>
                </div>
                <div className="space-y-1 text-[#475569] pt-1 border-t border-[#E6DFD5]">
                  <div className="font-semibold text-[#162A47]">Modul: Instagram for Business → Create a photo post</div>
                  <div>• <strong>Page:</strong> pilih akun IG klien</div>
                  <div>• <strong>Photo URL:</strong> <code className="font-mono">2. imageUrl</code></div>
                  <div>• <strong>Caption:</strong> <code className="font-mono">2. body</code></div>
                  <div>• <em>Opsional Tag Foto:</em> User Tags = <code className="font-mono">2. userTags</code></div>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-[#E87D1E]/40 rounded-lg space-y-2">
                <div className="font-bold text-[#B45309]">
                  3. Cabang CAROUSEL MULTI-SLIDE (Per Brand)
                </div>
                <div className="space-y-1 text-[#475569]">
                  <div className="font-semibold text-[#162A47]">Filter (3 syarat AND):</div>
                  <div>• <code className="font-mono">1. brandName</code> → <em>Text: Equal to (case insensitive)</em> → <code className="font-mono">{activeBrand.brandName}</code></div>
                  <div>• <code className="font-mono">2. channel</code> → <em>Text: Equal to (case insensitive)</em> → <code className="font-mono">Instagram</code></div>
                  <div>• <code className="font-mono">2. isCarousel</code> → <strong><em>Boolean operators: Is true</em></strong></div>
                </div>
                <div className="space-y-1 text-[#475569] pt-1 border-t border-[#E6DFD5]">
                  <div className="font-semibold text-[#162A47]">Modul: Instagram for Business → Create a Carousel Post</div>
                  <div>• <strong>Page:</strong> pilih akun IG klien</div>
                  <div>• <strong>Files:</strong> nyalakan saklar <strong>Map</strong> lalu pilih <code className="font-mono">2. carouselAttachments[]</code> <em>(otomatis berisi media_type + image_url semua slide!)</em></div>
                  <div>• <strong>Caption:</strong> <code className="font-mono">2. body</code></div>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-[#1A7A62]/35 rounded-lg space-y-2">
                <div className="font-bold text-[#1A7A62]">
                  4. Cabang INSTAGRAM REELS (Per Brand)
                </div>
                <div className="space-y-1 text-[#475569]">
                  <div className="font-semibold text-[#162A47]">Filter (3 syarat AND):</div>
                  <div>• <code className="font-mono">1. brandName</code> → <em>Text: Equal to (case insensitive)</em> → <code className="font-mono">{activeBrand.brandName}</code></div>
                  <div>• <code className="font-mono">2. publishToInstagramReels</code> → <strong><em>Boolean operators: Is true</em></strong></div>
                  <div>• <code className="font-mono">2. videoUrl</code> → <em>Basic operators: Exists</em></div>
                </div>
                <div className="space-y-1 text-[#475569] pt-1 border-t border-[#E6DFD5]">
                  <div className="font-semibold text-[#162A47]">Modul: Instagram for Business → Create a reel post</div>
                  <div>• <strong>Page:</strong> pilih akun IG klien</div>
                  <div>• <strong>Video URL:</strong> <code className="font-mono">2. videoUrl</code></div>
                  <div>• <strong>Caption:</strong> <code className="font-mono">2. body</code></div>
                  <div>• <strong>Cover Frame:</strong> <strong className="text-[#DF5B42]">KOSONGKAN</strong></div>
                  <div>• <strong>Share to Feed:</strong> pilih <strong>Yes</strong></div>
                </div>
              </div>
            </div>

            {/* Step 5: TikTok + Extra Features */}
            <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-2">
              <div className="font-bold text-[#162A47]">
                5. Cabang TIKTOK (Opsional — 1 Video Tayang Dual Platform)
              </div>
              <div className="text-[#475569] space-y-1">
                <div>
                  • <strong>Filter (3 syarat AND):</strong> <code className="font-mono">1. brandName</code> = nama brand <strong>AND</strong> <code className="font-mono">2. publishToTikTok</code> → <strong><em>Boolean operators: Is true</em></strong> <strong>AND</strong> <code className="font-mono">2. videoUrl</code> → <em>Basic operators: Exists</em>.
                </div>
                <div>
                  • <strong>Modul:</strong> <strong>TikTok</strong> / <strong>Buffer</strong> / <strong>Blotato</strong> → isi <strong>Video URL:</strong> <code className="font-mono">2. videoUrl</code> &amp; <strong>Caption:</strong> <code className="font-mono">2. tiktokCaption</code> (otomatis memakai versi TikTok singkat bila diisi, atau fallback ke caption utama).
                </div>
                <div className="pt-1 border-t border-[#E6DFD5]">
                  • <strong>Jadwal WIB &amp; Kolaborator:</strong> Saklar <em>Auto-Publish Terjadwal</em> menembak Webhook tepat di jam WIB selama Marketeam terbuka (payload juga membawa <code className="font-mono">2. scheduledAtIso</code>, <code className="font-mono">2. collaboratorsJson</code>, &amp; <code className="font-mono">2. leadCtaKeyword</code> untuk skenario lanjutan). Untuk klien dengan akun Make.com sendiri, pilih mode <strong>URL Webhook Khusus Klien Ini</strong> di atas.
                </div>
              </div>
            </div>
          </div>
        )}

        {guideTab === 'n8n' && (
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Gunakan node <strong>Webhook</strong> (<code className="font-mono">POST</code>) lalu <strong>Split Out</strong> pada <code className="font-mono text-[#162A47]">body.items</code>.
            </li>
            <li>
              Pasang node <strong>Switch</strong> berdasarkan <code className="font-mono text-[#162A47]">{'{{ $json.accountTag || $json.brandName }}'}</code> untuk memisahkan rute per akun klien.
            </li>
            <li>
              Di tiap cabang klien, kirim <code className="font-mono">{'{{ $json.imageUrl }}'}</code> dan <code className="font-mono">{'{{ $json.body }}'}</code> ke Meta Graph API / WordPress / Buffer menggunakan kredensial klien masing-masing.
            </li>
          </ol>
        )}

        {guideTab === 'zapier' && (
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Untuk Zapier, cara paling rapi mengelola banyak klien adalah memilih mode <strong>URL Webhook Khusus Klien Ini</strong> pada tiap Brand Brain di atas, sehingga tiap klien punya Zap tersendiri.
            </li>
            <li>
              Atau gunakan 1 Zap dengan <strong>Looping by Zapier</strong> pada <code className="font-mono text-[#162A47]">items</code> lalu <strong>Paths</strong> berdasarkan <code className="font-mono">brandName</code> dan <code className="font-mono">channel</code>.
            </li>
          </ol>
        )}
      </div>

      {/* Dispatch Logs */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-[#162A47]">
              Riwayat Pengiriman Webhook (Multi-Klien)
            </h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {filteredLogs.length}/{logs.length} log
            </span>
          </div>

          {logs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'Semua', count: logCounts.all },
                    { id: 'ok', label: 'Berhasil', count: logCounts.ok },
                    { id: 'error', label: 'Gagal', count: logCounts.error },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLogStatusFilter(opt.id)}
                    className={`h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      logStatusFilter === opt.id
                        ? opt.id === 'error'
                          ? 'bg-[#DF5B42] text-white'
                          : 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    {opt.label}{' '}
                    <span className="font-mono tabular-nums ml-0.5">({opt.count})</span>
                  </button>
                ))}
              </div>

              {logBrands.length > 1 && (
                <select
                  aria-label="Filter riwayat webhook per klien"
                  value={logBrandFilter}
                  onChange={(e) => setLogBrandFilter(e.target.value)}
                  className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                >
                  <option value="ALL">Semua Klien</option>
                  {logBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-[#DDD4C7] rounded-xl text-xs text-[#64748B]">
            Belum ada pengiriman webhook. Masukkan URL HTTPS Make.com / n8n / Zapier lalu klik <strong>Tes Ping</strong> untuk menguji koneksi.
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-6 text-center border border-[#E6DFD5] rounded-xl text-xs text-[#64748B] bg-[#FAF6F0]/60">
            Tidak ada log webhook yang cocok dengan filter aktif.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Waktu</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Klien / Brand</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Target</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Jumlah</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Respons</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Salin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD5]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF6F0]/70">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#475569] whitespace-nowrap">
                      {new Date(log.sentAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#162A47] whitespace-nowrap">
                      {log.brandName || 'Umum'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#162A47] whitespace-nowrap">
                      [{log.provider}] {log.urlHost}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#162A47] whitespace-nowrap">
                      {log.isTest
                        ? log.itemCount > 0
                          ? 'Tes Struktur (Video)'
                          : 'Tes Ping'
                        : `${log.itemCount} item`}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {log.ok ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#1A7A62]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>HTTP {log.statusCode}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#DF5B42]">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{log.statusCode > 0 ? `HTTP ${log.statusCode}` : 'Gagal'}</span>
                        </span>
                      )}
                    </td>
                    <td
                      className="py-2.5 px-4 text-[#334155] max-w-md truncate"
                      title={log.message}
                    >
                      {log.message}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          const detail = `[${new Date(log.sentAt).toLocaleString('id-ID')}] ${log.brandName || 'Umum'} · ${log.provider} (${log.urlHost}) · ${log.ok ? `HTTP ${log.statusCode}` : `ERROR ${log.statusCode || ''}`}\n${log.message}`;
                          navigator.clipboard?.writeText(detail);
                          setCopiedLogId(log.id);
                          setTimeout(() => setCopiedLogId(null), 1500);
                        }}
                        title="Salin detail log & respons webhook"
                        aria-label="Salin detail log webhook"
                        className="p-1.5 text-[#475569] hover:text-[#162A47] hover:bg-[#F2EAE0] rounded-md"
                      >
                        {copiedLogId === log.id ? (
                          <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
