import {
  Bell,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DatabaseBackup,
  Download,
  FileJson,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAgencyBridgeStatus,
  requestSendTelegramTestAlert,
  type AgencyBridgeStatusInfo,
} from '../lib/apiClient';
import {
  deleteCloudQueueSnapshot,
  listCloudQueueSnapshots,
  saveCloudQueueSnapshot,
} from '../lib/cloudSync';
import type {
  BrandBrain,
  ContentQueueItem,
  QueueSnapshotRecord,
  ResearchRadarStore,
} from '../shared/marketingTypes';

interface AgencyHubModalProps {
  cloudWorkspaceId: string | null;
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  items: ContentQueueItem[];
  researchRadarStore?: ResearchRadarStore;
  onSyncAllBrandsResearchMemory?: () => number;
  onRestoreItems: (result: {
    updatedItems: ContentQueueItem[];
    newItems: ContentQueueItem[];
  }) => void;
  onAddItems: (newItems: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

type AgencyHubTab = 'backup' | 'memory-telegram' | 'hermes';

function formatShortWib(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso || '—';
  const d = new Date(ms + 7 * 60 * 60 * 1000);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi} WIB`;
}

function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function sanitizeBrandsForHermesExport(brands: BrandBrain[]): Array<Record<string, unknown>> {
  return brands.map((b) => ({
    id: b.id,
    brandMode: b.brandMode || 'business',
    brandName: b.brandName,
    industryNiche: b.industryNiche,
    productDetails: b.productDetails,
    usp: b.usp,
    targetAudience: b.targetAudience,
    toneOfVoice: b.toneOfVoice,
    competitors: b.competitors,
    defaultLanguage: b.defaultLanguage || 'id',
    personalProfile: b.personalProfile || null,
    valuePropositionArchitecture: b.valuePropositionArchitecture || null,
    researchMemory: b.researchMemory || null,
  }));
}

function buildHermesSkillMarkdown(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `---
name: marketeam-agency-bridge
description: Run brand-aware market research, algorithm radar, competitor gap analysis, audience voice discovery, content generation, and Telegram agency alerts through MARKETEAM Agency Bridge.
version: 1.0.0
---

# MARKETEAM Agency Bridge Skill for Hermes Agent

Use this skill whenever the user asks to research trends, scan competitors, analyze audience voice, repurpose news or YouTube videos, write Threads narratives, build daily Instagram Story packs, or send a morning brief to Telegram for any brand managed in MARKETEAM.

## Authentication & Environment Variables
- Base URL: \`${cleanBase}/api/agent-bridge\`
- Required Secret Env Var (set locally in your Hermes environment, NEVER commit to git):
  - \`MARKETEAM_HERMES_API_KEY\` (must match \`HERMES_AGENT_API_KEY\` configured on MARKETEAM server)
- Brand Context File: place exported \`brands-context.json\` in your Hermes workspace so you always pass the exact \`brand\` object (including \`researchMemory\`) in POST bodies.

## Standard HTTP Headers
\`\`\`
Authorization: Bearer $MARKETEAM_HERMES_API_KEY
Content-Type: application/json
\`\`\`

## Available Endpoints

1. **Check Bridge Capabilities**
   - \`GET ${cleanBase}/api/agent-bridge/capabilities\`
2. **Algorithm Radar**
   - \`POST ${cleanBase}/api/agent-bridge/research/algorithm\`
   - Body: \`{ "brand": <BrandBrain>, "platform": "Instagram" | "TikTok" | "Threads" | "Facebook" | "YouTube Shorts" | "LinkedIn", "focusNote": "optional", "language": "id" }\`
3. **Competitor Gap Radar**
   - \`POST ${cleanBase}/api/agent-bridge/research/competitor\`
   - Body: \`{ "brand": <BrandBrain>, "customCompetitors": ["optional"], "focusNote": "optional", "language": "id" }\`
4. **Audience Voice & Pain Points**
   - \`POST ${cleanBase}/api/agent-bridge/research/audience\`
   - Body: \`{ "brand": <BrandBrain>, "focusTopic": "optional", "language": "id" }\`
5. **News-to-Content Drafts**
   - \`POST ${cleanBase}/api/agent-bridge/generate/news\`
   - Body: \`{ "brand": <BrandBrain>, "newsUrl": "https://...", "formats": ["carousel","reels_script","feed_caption"], "perspective": "community_story", "language": "id" }\`
6. **YouTube-to-Content Drafts**
   - \`POST ${cleanBase}/api/agent-bridge/generate/youtube\`
   - Body: \`{ "brand": <BrandBrain>, "youtubeUrl": "https://youtube.com/watch?v=...", "formats": ["carousel","reels_script","feed_caption"], "splitMode": "single_angle", "language": "id" }\`
7. **Threads Narrative Story**
   - \`POST ${cleanBase}/api/agent-bridge/generate/threads\`
   - Body: \`{ "brand": <BrandBrain>, "topicOrPremise": "...", "storyStyle": "micro-story", "postCount": 5, "language": "id" }\`
8. **Daily Instagram Story Pack**
   - \`POST ${cleanBase}/api/agent-bridge/generate/story\`
   - Body: \`{ "brand": <BrandBrain>, "storyTheme": "auto-surprise", "topicHint": "optional", "language": "id" }\`
9. **Send Agency Brief to Telegram**
   - \`POST ${cleanBase}/api/agent-bridge/telegram/send\`
   - Body: \`{ "message": "Plain text summary..." }\`

## Output Format for Importing Drafts Back Into MARKETEAM
When asked to produce drafts for MARKETEAM Content Queue import, output a JSON array with this schema so the user can paste it into **Agency Hub & Hermes -> Impor Draft dari Hermes (JSON)**:
\`\`\`json
[
  {
    "brandName": "obeeAcademy",
    "title": "Judul konten ringkas",
    "channel": "Instagram",
    "contentType": "Carousel",
    "body": "Isi caption / naskah lengkap siap edit di Visual Studio...",
    "scheduledFor": "2026-12-25",
    "scheduledTime": "09:00",
    "metadataSummary": "Riset Hermes Agent"
  }
]
\`\`\`
`;
}

export function AgencyHubModal({
  cloudWorkspaceId,
  brands,
  activeBrand,
  items,
  researchRadarStore,
  onSyncAllBrandsResearchMemory,
  onRestoreItems,
  onAddItems,
  onNotify,
  onClose,
}: AgencyHubModalProps) {
  const [activeTab, setActiveTab] = useState<AgencyHubTab>('backup');

  // Tab 1: Snapshots state
  const [snapshots, setSnapshots] = useState<QueueSnapshotRecord[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [deletingSnapshotId, setDeletingSnapshotId] = useState<string | null>(null);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);
  const [selectedRestoreIds, setSelectedRestoreIds] = useState<Set<string>>(new Set());
  const [snapshotError, setSnapshotError] = useState<string | null>(null);

  // Tab 2 & 3: Server status & Telegram test
  const [agencyStatus, setAgencyStatus] = useState<AgencyBridgeStatusInfo | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [sendingTelegramTest, setSendingTelegramTest] = useState(false);
  const [telegramTestResult, setTelegramTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Tab 3: Hermes draft JSON import
  const [hermesJsonText, setHermesJsonText] = useState('');
  const [hermesImportError, setHermesImportError] = useState<string | null>(null);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);

  const loadSnapshots = useCallback(async () => {
    if (!cloudWorkspaceId) return;
    setLoadingSnapshots(true);
    setSnapshotError(null);
    try {
      const list = await listCloudQueueSnapshots(cloudWorkspaceId);
      setSnapshots(list);
    } catch (err) {
      setSnapshotError(
        err instanceof Error ? err.message : 'Gagal memuat daftar snapshot dari Cloud.'
      );
    } finally {
      setLoadingSnapshots(false);
    }
  }, [cloudWorkspaceId]);

  const loadAgencyStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const status = await fetchAgencyBridgeStatus();
      setAgencyStatus(status);
    } catch {
      // Keep graceful fallback
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshots();
    void loadAgencyStatus();
  }, [loadSnapshots, loadAgencyStatus]);

  const currentItemsById = useMemo(() => {
    const map = new Map<string, ContentQueueItem>();
    items.forEach((it) => map.set(it.id, it));
    return map;
  }, [items]);

  const selectedSnapshot = useMemo(
    () => snapshots.find((s) => s.id === selectedSnapshotId) ?? null,
    [snapshots, selectedSnapshotId]
  );

  const snapshotDiffRows = useMemo(() => {
    if (!selectedSnapshot) return [];
    return selectedSnapshot.items.map((snapItem) => {
      const live = currentItemsById.get(snapItem.id);
      if (!live) {
        return { snapItem, diffState: 'missing' as const, live: undefined };
      }
      const snapHasStrongStatus =
        snapItem.status === 'Scheduled' || snapItem.status === 'Published';
      const liveDowngradedStatus =
        live.status === 'Draft' || live.status === 'In Production';
      const snapHasMedia = Boolean(
        snapItem.imageUrl ||
          snapItem.videoUrl ||
          (snapItem.carouselImageUrls && snapItem.carouselImageUrls.length > 0)
      );
      const liveHasMedia = Boolean(
        live.imageUrl ||
          live.videoUrl ||
          (live.carouselImageUrls && live.carouselImageUrls.length > 0)
      );
      const needsAttention =
        (snapHasStrongStatus && liveDowngradedStatus) ||
        (snapHasMedia && !liveHasMedia) ||
        (Boolean(snapItem.scheduledFor) && !live.scheduledFor);
      return {
        snapItem,
        diffState: needsAttention ? ('downgraded' as const) : ('same' as const),
        live,
      };
    });
  }, [selectedSnapshot, currentItemsById]);

  function handleInspectSnapshot(snap: QueueSnapshotRecord) {
    setSelectedSnapshotId(snap.id);
    const defaultSelected = new Set<string>();
    for (const snapItem of snap.items) {
      const live = currentItemsById.get(snapItem.id);
      if (!live) {
        defaultSelected.add(snapItem.id);
        continue;
      }
      const snapHasStrongStatus =
        snapItem.status === 'Scheduled' || snapItem.status === 'Published';
      const liveDowngradedStatus =
        live.status === 'Draft' || live.status === 'In Production';
      const snapHasMedia = Boolean(
        snapItem.imageUrl ||
          snapItem.videoUrl ||
          (snapItem.carouselImageUrls && snapItem.carouselImageUrls.length > 0)
      );
      const liveHasMedia = Boolean(
        live.imageUrl ||
          live.videoUrl ||
          (live.carouselImageUrls && live.carouselImageUrls.length > 0)
      );
      if (
        (snapHasStrongStatus && liveDowngradedStatus) ||
        (snapHasMedia && !liveHasMedia) ||
        (Boolean(snapItem.scheduledFor) && !live.scheduledFor)
      ) {
        defaultSelected.add(snapItem.id);
      }
    }
    setSelectedRestoreIds(defaultSelected);
  }

  async function handleCreateManualSnapshot() {
    if (!cloudWorkspaceId) {
      onNotify('Cloud Sync belum aktif di sesi ini.');
      return;
    }
    if (items.length === 0) {
      onNotify('Antrean konten masih kosong — tidak ada data untuk di-snapshot.');
      return;
    }
    setSavingSnapshot(true);
    setSnapshotError(null);
    try {
      const saved = await saveCloudQueueSnapshot(cloudWorkspaceId, items, {
        trigger: 'manual',
      });
      const scheduledCount = saved.items.filter((it) => it.status === 'Scheduled').length;
      onNotify(
        `Snapshot manual tersimpan aman (${saved.itemCount} konten, ${scheduledCount} terjadwal).`
      );
      await loadSnapshots();
    } catch (err) {
      setSnapshotError(err instanceof Error ? err.message : 'Gagal menyimpan snapshot manual.');
    } finally {
      setSavingSnapshot(false);
    }
  }

  async function handleDeleteSnapshot(snapshotId: string) {
    if (!cloudWorkspaceId) return;
    setDeletingSnapshotId(snapshotId);
    try {
      await deleteCloudQueueSnapshot(cloudWorkspaceId, snapshotId);
      if (selectedSnapshotId === snapshotId) {
        setSelectedSnapshotId(null);
      }
      setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId));
      onNotify('Snapshot lama berhasil dihapus.');
    } catch (err) {
      setSnapshotError(err instanceof Error ? err.message : 'Gagal menghapus snapshot.');
    } finally {
      setDeletingSnapshotId(null);
    }
  }

  function handleApplySelectiveRestore() {
    if (!selectedSnapshot || selectedRestoreIds.size === 0) return;
    const nowIso = new Date().toISOString();
    const updatedItems: ContentQueueItem[] = [];
    const newItems: ContentQueueItem[] = [];

    for (const snapItem of selectedSnapshot.items) {
      if (!selectedRestoreIds.has(snapItem.id)) continue;
      const live = currentItemsById.get(snapItem.id);
      if (live) {
        updatedItems.push({
          ...live,
          ...snapItem,
          // NEVER destroy existing Visual Studio draft on a live item
          visualDraft: live.visualDraft ?? snapItem.visualDraft,
          updatedAt: nowIso,
        });
      } else {
        newItems.push({
          ...snapItem,
          updatedAt: nowIso,
        });
      }
    }

    onRestoreItems({ updatedItems, newItems });
    onNotify(
      `Pemulihan selesai: ${updatedItems.length} konten diperbarui & ${newItems.length} konten hilang dikembalikan.`
    );
    setSelectedSnapshotId(null);
  }

  async function handleSendTelegramTest() {
    setSendingTelegramTest(true);
    setTelegramTestResult(null);
    try {
      await requestSendTelegramTestAlert();
      setTelegramTestResult({
        ok: true,
        message: 'Pesan tes berhasil dikirim ke Telegram Anda! Cek aplikasi Telegram sekarang.',
      });
      onNotify('Tes alarm Telegram terkirim!');
    } catch (err) {
      setTelegramTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal mengirim tes alarm Telegram.',
      });
    } finally {
      setSendingTelegramTest(false);
    }
  }

  function handleDownloadSkillFile() {
    const baseUrl =
      agencyStatus?.publicBaseUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://marketeam-app.vercel.app');
    const md = buildHermesSkillMarkdown(baseUrl);
    downloadTextFile(md, 'MARKETEAM_HERMES_SKILL.md', 'text/markdown;charset=utf-8');
    onNotify('File MARKETEAM_HERMES_SKILL.md berhasil diunduh (tanpa rahasia/token).');
  }

  function handleDownloadBrandsContext() {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'MARKETEAM Agency Hub',
      note: 'Sanitized Brand Brain context including live researchMemory (zero credentials or binary data URLs).',
      brands: sanitizeBrandsForHermesExport(brands),
    };
    downloadTextFile(
      JSON.stringify(payload, null, 2),
      'brands-context.json',
      'application/json;charset=utf-8'
    );
    onNotify(`Konteks ${brands.length} Brand Brain berhasil diekspor ke brands-context.json.`);
  }

  function handleImportHermesDrafts() {
    setHermesImportError(null);
    const trimmed = hermesJsonText.trim();
    if (!trimmed) {
      setHermesImportError('Tempel hasil JSON dari Hermes Agent terlebih dahulu.');
      return;
    }

    let parsed: unknown;
    try {
      const cleaned = trimmed
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      setHermesImportError(
        'Format JSON tidak valid. Pastikan Anda menempel blok JSON array/object yang utuh dari Hermes.'
      );
      return;
    }

    let rawList: unknown[] = [];
    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.drafts)) rawList = obj.drafts;
      else if (Array.isArray(obj.items)) rawList = obj.items;
      else rawList = [obj];
    }

    const nowIso = new Date().toISOString();
    const baseStamp = Date.now();
    const newDrafts: ContentQueueItem[] = [];

    for (let i = 0; i < rawList.length && newDrafts.length < 30; i += 1) {
      const entry = rawList[i];
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      const title = typeof row.title === 'string' ? row.title.trim().slice(0, 180) : '';
      const body = typeof row.body === 'string' ? row.body.trim().slice(0, 12_000) : '';
      if (!title && !body) continue;

      const requestedBrand =
        typeof row.brandName === 'string' && row.brandName.trim()
          ? row.brandName.trim()
          : activeBrand.brandName;
      const matchedBrand = brands.find(
        (b) => b.brandName.trim().toLowerCase() === requestedBrand.toLowerCase()
      );
      const safeBrandName = matchedBrand ? matchedBrand.brandName : activeBrand.brandName;

      const safeChannel =
        typeof row.channel === 'string' && row.channel.trim()
          ? row.channel.trim().slice(0, 60)
          : 'Instagram';
      const safeContentType =
        typeof row.contentType === 'string' && row.contentType.trim()
          ? row.contentType.trim().slice(0, 80)
          : 'Carousel';
      const rawDate = typeof row.scheduledFor === 'string' ? row.scheduledFor.trim() : '';
      const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
      const rawTime = typeof row.scheduledTime === 'string' ? row.scheduledTime.trim() : '';
      const safeTime = /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : '09:00';
      const safeMeta =
        typeof row.metadataSummary === 'string' && row.metadataSummary.trim()
          ? row.metadataSummary.trim().slice(0, 260)
          : 'Diimpor dari Hermes Agent Bridge';

      newDrafts.push({
        id: `hermes_${baseStamp}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        brandName: safeBrandName,
        title: title || `Draft Hermes #${i + 1}`,
        channel: safeChannel,
        contentType: safeContentType,
        body: body || title,
        status: 'Draft',
        scheduledFor: safeDate,
        scheduledTime: safeTime,
        autoPublishEnabled: false,
        agentSource: 'copywriter',
        revisionCount: 0,
        metadataSummary: safeMeta,
        updatedAt: nowIso,
      });
    }

    if (newDrafts.length === 0) {
      setHermesImportError(
        'Tidak ditemukan draft valid (setiap item wajib memiliki minimal field "title" atau "body").'
      );
      return;
    }

    onAddItems(newDrafts);
    setHermesJsonText('');
    onNotify(
      `${newDrafts.length} draft baru dari Hermes ditambahkan sebagai Draft (jadwal & Visual Studio lama tidak tersentuh).`
    );
  }

  const publicBridgeUrl = `${(
    agencyStatus?.publicBaseUrl ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/+$/, '')}/api/agent-bridge`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Agency Hub dan Hermes Bridge"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#162A47] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#FBBF24]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                Agency Hub &amp; Hermes Bridge
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Backup Snapshot Harian • Memori Riset Brand • Alarm Telegram • Koneksi Hermes Agent
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
              activeTab === 'backup'
                ? 'border-[#E87D1E] text-[#162A47] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <DatabaseBackup className="w-3.5 h-3.5 text-[#E87D1E]" />
            <span>Backup &amp; Snapshot Queue</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('memory-telegram')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
              activeTab === 'memory-telegram'
                ? 'border-[#E87D1E] text-[#162A47] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Memori Riset &amp; Alarm Telegram</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hermes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
              activeTab === 'hermes'
                ? 'border-[#E87D1E] text-[#162A47] bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#6D28D9]" />
            <span>Hermes Agent Bridge</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Auto-Backup Harian Cloud Aktif (100% Aman &amp; Non-Destruktif)</span>
                  </div>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    MARKETEAM otomatis menyimpan cadangan antrean konten Anda 1x setiap hari (retensi 14 hari terakhir) ke Cloud Firestore tanpa pernah menyentuh jadwal atau desain Visual Studio aktif.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCreateManualSnapshot()}
                  disabled={savingSnapshot || !cloudWorkspaceId || items.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {savingSnapshot ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <DatabaseBackup className="w-3.5 h-3.5 text-[#FBBF24]" />
                  )}
                  <span>Simpan Snapshot Sekarang</span>
                </button>
              </div>

              {snapshotError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {snapshotError}
                </div>
              )}

              {/* Snapshot list or Diff viewer */}
              {selectedSnapshot ? (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#162A47]">
                        Pratinjau Pemulihan: {selectedSnapshot.label}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Hanya item yang Anda centang yang akan dipulihkan. Desain Visual Studio yang sudah ada tetap dipertahankan.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSnapshotId(null)}
                        className="h-8 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                      >
                        Kembali
                      </button>
                      <button
                        type="button"
                        disabled={selectedRestoreIds.size === 0}
                        onClick={handleApplySelectiveRestore}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-40"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan {selectedRestoreIds.size} Terpilih</span>
                      </button>
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {snapshotDiffRows.map(({ snapItem, diffState }) => {
                      const checked = selectedRestoreIds.has(snapItem.id);
                      return (
                        <label
                          key={snapItem.id}
                          className="flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedRestoreIds((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(snapItem.id);
                                else next.delete(snapItem.id);
                                return next;
                              });
                            }}
                            className="mt-0.5 rounded border-slate-300 text-[#E87D1E] focus:ring-[#E87D1E]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {snapItem.title}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {snapItem.brandName}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  diffState === 'missing'
                                    ? 'bg-red-100 text-red-700'
                                    : diffState === 'downgraded'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {diffState === 'missing'
                                  ? 'Hilang di Queue'
                                  : diffState === 'downgraded'
                                    ? 'Status/Media Berbeda'
                                    : 'Sudah Ada'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {snapItem.channel} • {snapItem.status}
                              {snapItem.scheduledFor
                                ? ` • Jadwal ${snapItem.scheduledFor} ${snapItem.scheduledTime || ''}`
                                : ''}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Riwayat Snapshot Tersimpan ({snapshots.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => void loadSnapshots()}
                      disabled={loadingSnapshots}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#162A47] hover:text-[#E87D1E]"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingSnapshots ? 'animate-spin' : ''}`}
                      />
                      <span>Muat Ulang</span>
                    </button>
                  </div>

                  {loadingSnapshots ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#E87D1E]" />
                      <span>Memuat daftar snapshot Cloud...</span>
                    </div>
                  ) : snapshots.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      Belum ada snapshot tersimpan. Klik &ldquo;Simpan Snapshot Sekarang&rdquo; untuk membuat cadangan pertama Anda.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {snapshots.map((snap) => (
                        <div
                          key={snap.id}
                          className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:border-slate-300"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#162A47]">
                                {snap.label}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                  snap.trigger === 'auto-daily'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {snap.trigger === 'auto-daily' ? 'Auto Harian' : 'Manual'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                              <Clock className="w-3 h-3" />
                              <span>{formatShortWib(snap.createdAt)}</span>
                              <span>•</span>
                              <span>{snap.itemCount} konten</span>
                              <span>•</span>
                              <span>
                                {snap.items.filter((it) => it.status === 'Scheduled').length}{' '}
                                terjadwal
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleInspectSnapshot(snap)}
                              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-slate-100 hover:bg-slate-200 rounded-lg"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Bandingkan &amp; Pulihkan</span>
                            </button>
                            <button
                              type="button"
                              disabled={deletingSnapshotId === snap.id}
                              onClick={() => void handleDeleteSnapshot(snap.id)}
                              className="w-8 h-8 inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                              title="Hapus snapshot ini"
                            >
                              {deletingSnapshotId === snap.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'memory-telegram' && (
            <div className="space-y-5">
              {/* Research Memory Section */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-2">
                      <Brain className="w-4 h-4 text-[#0F766E]" />
                      <span>Memori Riset Aktif per Brand Brain</span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Setiap hasil Radar Algoritma, Celah Kompetitor, &amp; Suara Audiens otomatis disuling ke memori Brand sehingga semua generator AI langsung menulis lebih tajam.
                    </p>
                  </div>
                  {onSyncAllBrandsResearchMemory && (
                    <button
                      type="button"
                      onClick={() => {
                        const synced = onSyncAllBrandsResearchMemory();
                        onNotify(
                          synced > 0
                            ? `Memori riset berhasil disinkronkan ke ${synced} Brand Brain.`
                            : 'Belum ada data Radar Riset baru untuk disinkronkan. Jalankan Radar Riset terlebih dahulu.'
                        );
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#99F6E4]" />
                      <span>Sinkronkan Semua Riset ke Memori Brand</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {brands.map((b) => {
                    const mem = b.researchMemory;
                    const insightCount = mem
                      ? mem.competitorBlindspots.length +
                        mem.winningGapAngles.length +
                        mem.audienceVerbatimPhrases.length +
                        mem.audienceTopQuestions.length +
                        mem.risingTopics.length +
                        mem.algorithmRules.length
                      : 0;
                    const hasPendingReports = Boolean(
                      researchRadarStore?.competitorGapByBrand?.[b.id] ||
                        researchRadarStore?.audienceVoiceByBrand?.[b.id] ||
                        Object.keys(researchRadarStore?.algorithmByPlatform || {}).length > 0
                    );
                    return (
                      <div
                        key={b.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#162A47] truncate">
                            {b.brandName}
                          </p>
                          {mem && insightCount > 0 ? (
                            <p className="text-[11px] text-emerald-700 mt-0.5">
                              Aktif: {insightCount} sinyal riset tersimpan •{' '}
                              {formatShortWib(mem.updatedAt)}
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {hasPendingReports
                                ? 'Laporan riset tersedia — klik tombol Sinkronkan di atas.'
                                : 'Belum ada memori riset. Jalankan Radar Riset untuk brand ini.'}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                            mem && insightCount > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {mem && insightCount > 0 ? 'Aktif' : 'Kosong'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Telegram Alerts Section */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#E87D1E]" />
                      <span>Alarm Instan Telegram (Gratis Selamanya)</span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Otomatis mengirim notifikasi ke HP Anda setiap kali pengiriman Webhook Make.com atau penjadwalan Cloud QStash mengalami error.
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      agencyStatus?.telegramConfigured
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {loadingStatus ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : agencyStatus?.telegramConfigured ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {agencyStatus?.telegramConfigured
                        ? 'Telegram Aktif di Server'
                        : 'Belum Dikonfigurasi di Vercel'}
                    </span>
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1.5">
                  <p className="font-semibold text-[#162A47]">
                    Cara Aktivasi Cepat (100% Gratis, 2 Menit):
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                    <li>
                      Buka Telegram, chat ke <span className="font-semibold">@BotFather</span> lalu ketik{' '}
                      <span className="font-mono bg-white px-1 rounded border">/newbot</span> untuk mendapatkan token bot Anda.
                    </li>
                    <li>
                      Kirim 1 pesan bebas ke bot baru Anda, lalu cek Chat ID Anda via{' '}
                      <span className="font-semibold">@userinfobot</span>.
                    </li>
                    <li>
                      Tambahkan 2 Environment Variables di Vercel Project Settings:{' '}
                      <span className="font-mono bg-white px-1 rounded border">TELEGRAM_BOT_TOKEN</span> dan{' '}
                      <span className="font-mono bg-white px-1 rounded border">TELEGRAM_CHAT_ID</span>, lalu Redeploy.
                    </li>
                  </ol>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={sendingTelegramTest || !agencyStatus?.telegramConfigured}
                    onClick={() => void handleSendTelegramTest()}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg disabled:opacity-45"
                  >
                    {sendingTelegramTest ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5 text-[#FBBF24]" />
                    )}
                    <span>Kirim Tes Alarm Telegram</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadAgencyStatus()}
                    disabled={loadingStatus}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
                    <span>Cek Ulang Status Server</span>
                  </button>
                </div>

                {telegramTestResult && (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                      telegramTestResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {telegramTestResult.message}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'hermes' && (
            <div className="space-y-5">
              {/* Bridge Status & Downloads */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-2">
                      <Bot className="w-4 h-4 text-[#6D28D9]" />
                      <span>Hermes Agent Bridge API (Nous Research)</span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Hubungkan Hermes Agent agar dapat memanggil Radar Riset, Generator Konten, dan Briefing Telegram langsung melalui server MARKETEAM.
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      agencyStatus?.hermesBridgeConfigured
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {agencyStatus?.hermesBridgeConfigured ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {agencyStatus?.hermesBridgeConfigured
                        ? 'API Key Bridge Aktif'
                        : 'Atur HERMES_AGENT_API_KEY di Vercel'}
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <span className="text-[11px] font-semibold text-slate-500">Base URL:</span>
                  <code className="text-xs font-mono text-[#162A47] break-all flex-1">
                    {publicBridgeUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(publicBridgeUrl);
                      setCopiedEndpoint(true);
                      window.setTimeout(() => setCopiedEndpoint(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
                  >
                    {copiedEndpoint ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedEndpoint ? 'Disalin' : 'Salin'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadSkillFile}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh MARKETEAM_HERMES_SKILL.md</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBrandsContext}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-[#162A47] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
                  >
                    <FileJson className="w-3.5 h-3.5 text-[#0F766E]" />
                    <span>Unduh brands-context.json ({brands.length} Brand)</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Keamanan: File Skill &amp; JSON yang diunduh <span className="font-semibold text-slate-700">tidak mengandung API key atau token rahasia apa pun</span>. Simpan kunci rahasia Anda (minimal 24 karakter acak) di Vercel sebagai <span className="font-mono">HERMES_AGENT_API_KEY</span> dan di lingkungan Hermes Anda sebagai <span className="font-mono">MARKETEAM_HERMES_API_KEY</span>.
                </p>
              </div>

              {/* Safe Draft Import from Hermes */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-2">
                    <Upload className="w-4 h-4 text-[#E87D1E]" />
                    <span>Impor Draft dari Hermes (JSON)</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Tempel output JSON dari Hermes Agent di bawah. Semua item akan masuk sebagai <span className="font-semibold text-slate-800">Draft baru</span> sehingga tidak mungkin menimpa jadwal atau desain Visual Studio yang sudah ada.
                  </p>
                </div>

                <textarea
                  value={hermesJsonText}
                  onChange={(e) => {
                    setHermesJsonText(e.target.value);
                    if (hermesImportError) setHermesImportError(null);
                  }}
                  rows={5}
                  placeholder={`[\n  {\n    "brandName": "${activeBrand.brandName}",\n    "title": "Judul konten dari riset Hermes",\n    "channel": "Instagram",\n    "contentType": "Carousel",\n    "body": "Isi naskah siap edit..."\n  }\n]`}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#E87D1E]/40 focus:border-[#E87D1E]"
                />

                {hermesImportError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {hermesImportError}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleImportHermesDrafts}
                    disabled={!hermesJsonText.trim()}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-45"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Impor sebagai Draft Baru</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
