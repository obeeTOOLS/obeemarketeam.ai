import { CheckCircle2, Clapperboard, Loader2, Send, Users, Webhook, XCircle } from 'lucide-react';
import { useState } from 'react';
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
}: WebhookPublishPanelProps) {
  const [showSamplePayload, setShowSamplePayload] = useState(false);
  const [guideTab, setGuideTab] = useState<'make' | 'n8n' | 'zapier'>('make');

  const brandOverride = getBrandOverride(profiles, activeBrand.id);
  const routingMode: WebhookRoutingMode = brandOverride.mode;
  const isDedicated = routingMode === 'dedicated';

  const effectiveConfig: WebhookConfig = isDedicated ? brandOverride : profiles.shared;
  const tokenScopeKey = isDedicated ? activeBrand.id : '__shared__';
  const activeAuthToken = authTokensByScope[tokenScopeKey] ?? '';
  const activeProvider = PROVIDERS.find((p) => p.id === effectiveConfig.provider) ?? PROVIDERS[0];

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
    source: 'Marketeam AI',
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

          <button
            type="button"
            onClick={() => setShowSamplePayload((prev) => !prev)}
            className="text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap shrink-0 self-start"
          >
            {showSamplePayload ? 'Tutup Contoh JSON' : 'Lihat Format JSON Multi-Akun'}
          </button>
        </div>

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

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DFD5]">
          <span className="text-xs text-[#64748B]">
            URL disimpan per klien di browser Anda; token auth hanya di memori sesi.{' '}
            {activeBrandReadyItems.length > 0 && (
              <strong className="text-[#162A47]">
                ({activeReadyWithVisualCount}/{activeBrandReadyItems.length} item {activeBrand.brandName} sudah punya poster / video)
              </strong>
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSending || !effectiveConfig.url.trim()}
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
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Klik <strong>Detect new values</strong> di modul Webhook Make.com lalu kirim 1 item dari Marketeam AI agar field baru <code className="font-mono text-[#162A47]">brandName</code> &amp; <code className="font-mono text-[#162A47]">accountTag</code> ikut terbaca di Iterator.
            </li>
            <li>
              Pada modul <strong>Router</strong>, buat 1 cabang untuk setiap klien dengan <strong>Filter</strong>:
              <span className="block mt-1 text-[#475569]">
                • <strong>Klien A (mis. {activeBrand.brandName}):</strong> Filter <code className="font-mono">2. brandName</code> Contains <code className="font-mono">{activeBrand.brandName}</code> (atau <code className="font-mono">2. accountTag</code> = <code className="font-mono">{sampleTag}</code>) <strong>AND</strong> <code className="font-mono">2. channel</code> Contains <code className="font-mono">Instagram</code> <strong>AND</strong> <code className="font-mono">2. imageUrl</code> Exists.<br />
                • <strong>Klien B, C, dst.:</strong> Cukup duplikasi cabang &amp; ganti Filter + pilih <strong>Page</strong> IG Business klien tersebut.
              </span>
            </li>
            <li>
              <strong>Tag Foto &amp; Undang Kolaborator (Instagram):</strong> Setiap item kini otomatis membawa <code className="font-mono text-[#162A47]">2. userTags</code>, <code className="font-mono text-[#162A47]">2. userTagsJson</code>, <code className="font-mono text-[#162A47]">2. collaborators</code>, <code className="font-mono text-[#162A47]">2. collaboratorsJson</code>, dan <code className="font-mono text-[#162A47]">2. hasCollaborators</code>.
              <span className="block mt-1 text-[#475569]">
                • <strong>Tag Foto saja:</strong> Di modul <em>Create a photo post</em> aktifkan <strong>Show advanced settings</strong> lalu petakan <strong>User Tags</strong> dari <code className="font-mono">2. userTags</code>.<br />
                • <strong>Undang Kolaborator (maks. 3 akun publik):</strong> Gunakan modul <strong>Instagram for Business → Make an API Call</strong> (koneksi login Facebook yang sama): buat container <code className="font-mono">POST /v21.0/{'{ig_user_id}'}/media</code> dengan parameter <code className="font-mono">image_url</code>, <code className="font-mono">caption</code>, <code className="font-mono">collaborators</code> (<code className="font-mono">2. collaboratorsJson</code>), &amp; <code className="font-mono">user_tags</code> (<code className="font-mono">2. userTagsJson</code>), lalu terbitkan dengan <code className="font-mono">POST /v21.0/{'{ig_user_id}'}/media_publish</code>.
              </span>
            </li>
            <li>
              <strong>Posting Terjadwal Otomatis (Tanggal + Jam WIB):</strong> Aktifkan saklar <em>Jadwalkan Auto-Publish</em> di editor konten dan pilih tanggal + jam WIB (tersedia preset Prime Time <code className="font-mono">09:00</code>, <code className="font-mono">12:00</code>, <code className="font-mono">17:00</code>, <code className="font-mono">19:30</code>).
              <span className="block mt-1 text-[#475569]">
                • <strong>Mode Langsung (Nol Setup):</strong> Selama Marketeam AI terbuka di laptop/HP, penjadwal bawaan otomatis menembak Webhook Make.com tepat saat jam WIB tiba dan menandai konten <em>Published</em>.<br />
                • <strong>Mode 24/7 (Tetap Tayang Saat Laptop Mati — Opsional):</strong> Setiap payload Webhook juga membawa <code className="font-mono">2. scheduledAtIso</code> (format ISO WIB) &amp; <code className="font-mono">2. scheduledAtUnix</code>. Anda bisa menyimpan kiriman ke Google Sheets / Make Data Store lalu memakai slot skenario aktif ke-2 gratis di Make.com (berjalan 4x sehari: 09.00, 12.00, 17.00, 19.30 WIB) untuk menerbitkan baris yang sudah jatuh tempo.
              </span>
            </li>
            <li>
              <strong>Checklist 3 Langkah Setup Video Reels &amp; TikTok di Make.com (Direct Upload hingga 100 MB):</strong>
              <span className="block mt-1 text-[#475569] space-y-1">
                <span className="block">
                  <strong>Langkah 1 — Deteksi Semua Field Baru (1 Klik):</strong> Buka modul <em>Webhook #1</em> di Make.com → klik <strong>Redetermine data structure</strong> → klik tombol <strong>Tes Struktur Reels &amp; TikTok</strong> di atas. Semua field (<code className="font-mono text-[#162A47]">2. isVideo</code>, <code className="font-mono text-[#162A47]">2. publishToInstagramReels</code>, <code className="font-mono text-[#162A47]">2. publishToTikTok</code>, <code className="font-mono text-[#162A47]">2. videoUrl</code>, <code className="font-mono text-[#162A47]">2. coverImageUrl</code>, <code className="font-mono text-[#162A47]">2. tiktokCaption</code>, <code className="font-mono text-[#162A47]">2. leadCtaKeyword</code>) otomatis muncul tanpa perlu unggah video dulu.
                </span>
                <span className="block">
                  <strong>Langkah 2 — Lindungi Cabang Foto Lama:</strong> Di filter cabang <em>Create a photo post</em> yang sudah aktif, tambahkan 1 syarat AND: <code className="font-mono">2. isVideo</code> Equal to <code className="font-mono">false</code> agar kiriman video tidak ikut masuk ke jalur foto.
                </span>
                <span className="block">
                  <strong>Langkah 3 — Tambah Cabang Reels &amp; TikTok:</strong><br />
                  • <strong>Cabang IG Reels:</strong> Filter <code className="font-mono">1. brandName</code> = klien <strong>AND</strong> <code className="font-mono">2. publishToInstagramReels</code> = <code className="font-mono">true</code> → modul <strong>Instagram for Business → Create a reel post</strong> (<code className="font-mono">Video URL: 2. videoUrl</code>, <code className="font-mono">Cover URL: 2. coverImageUrl</code>, <code className="font-mono">Caption: 2. body</code>).<br />
                  • <strong>Cabang TikTok:</strong> Filter <code className="font-mono">1. brandName</code> = klien <strong>AND</strong> <code className="font-mono">2. publishToTikTok</code> = <code className="font-mono">true</code> → modul <strong>TikTok</strong> / <strong>Buffer</strong> / <strong>Blotato</strong> (<code className="font-mono">Video URL: 2. videoUrl</code>, <code className="font-mono">Caption: 2. tiktokCaption</code>).
                </span>
              </span>
            </li>
            <li>
              Jika suatu klien memakai akun Make.com sendiri, cukup pilih kliennya di atas → aktifkan mode <strong>URL Webhook Khusus Klien Ini</strong> → tempel URL Webhook milik klien tersebut.
            </li>
          </ol>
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
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#162A47]">Riwayat Pengiriman Webhook (Multi-Klien)</h3>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {logs.length} log terakhir
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-[#DDD4C7] rounded-xl text-xs text-[#64748B]">
            Belum ada pengiriman webhook. Masukkan URL HTTPS Make.com / n8n / Zapier lalu klik <strong>Tes Ping</strong> untuk menguji koneksi.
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
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD5]">
                {logs.map((log) => (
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
                    <td className="py-2.5 px-4 text-[#334155] max-w-md truncate">{log.message}</td>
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
