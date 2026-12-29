import React, { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  requestInsightEvaluatorProviders,
  requestOrganicInsightEvaluation,
} from '../lib/apiClient';
import { buildBusinessMachineMicroToolDeepLink } from '../lib/businessMachineBridge';
import { buildQueueItemFromInsightIdea } from '../lib/exporters';
import {
  compressImageFileForAudit,
  extractImageFilesFromClipboard,
  type UploadedAuditImage,
} from '../lib/imageUploadCompress';
import {
  downloadSampleOrganicInsightsCsv,
  parseOrganicInsightsFile,
} from '../lib/organicInsightsFileParser';
import type {
  BrandBrain,
  ContentQueueItem,
  InsightBreakthroughIdea,
  InsightChecklistVerdict,
  InsightEvaluationScope,
  InsightEvaluatorProvider,
  InsightEvaluatorProviderStatus,
  InsightExtractedMetrics,
  OrganicInsightEvaluationResult,
  OrganicSpreadsheetSummary,
  OutputLanguage,
} from '../shared/marketingTypes';

interface OrganicInsightEvaluatorPanelProps {
  activeBrand: BrandBrain;
  language: OutputLanguage;
  onChangeLanguage: (lang: OutputLanguage) => void;
  publishedBrandQueueItems: ContentQueueItem[];
  initialResult?: OrganicInsightEvaluationResult | null;
  onSaveInsightReport?: (result: OrganicInsightEvaluationResult, contextTitle?: string) => void;
  onApplyExtractedMetricsToManual?: (extracted: InsightExtractedMetrics) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
}

const SCOPE_OPTIONS: Array<{
  id: InsightEvaluationScope;
  label: string;
  hint: string;
}> = [
  {
    id: 'auto',
    label: 'Otomatis Deteksi',
    hint: 'AI kenali dasbor, CSV/Excel Meta, atau postingan',
  },
  {
    id: 'account-dashboard',
    label: 'Evaluasi Mingguan / Akun',
    hint: 'Checklist A–D: Tayangan, Non-Pengikut, Rasio Komen & Pola Posting',
  },
  {
    id: 'single-post',
    label: 'Kinerja 1 Postingan',
    hint: 'Bedah Hook 3 detik, retensi, DM Shares, Saves & CTA',
  },
];

const DEFAULT_PROVIDERS: InsightEvaluatorProviderStatus[] = [
  { id: 'gemini', label: 'Gemini AI', configured: true, engineHint: 'Gemini Helium Vision' },
  { id: 'meta-ai', label: 'Meta / Groq AI', configured: false, engineHint: 'Groq Vision Auto / OpenRouter' },
  { id: 'claude', label: 'Claude AI', configured: false, engineHint: 'Claude Sonnet (Anthropic/OpenRouter)' },
];

function verdictTone(verdict: InsightChecklistVerdict): {
  badge: string;
  bar: string;
  cardBorder: string;
  label: string;
} {
  if (verdict === 'SEHAT') {
    return {
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-500',
      cardBorder: 'border-emerald-200 bg-emerald-50/30',
      label: 'SEHAT',
    };
  }
  if (verdict === 'KRITIS') {
    return {
      badge: 'bg-rose-100 text-rose-800 border-rose-200',
      bar: 'bg-rose-500',
      cardBorder: 'border-rose-200 bg-rose-50/35',
      label: 'KRITIS',
    };
  }
  return {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
    cardBorder: 'border-amber-200 bg-amber-50/35',
    label: 'PERLU REVISI',
  };
}

function toolBadgeTone(tool: InsightBreakthroughIdea['targetTool']): string {
  switch (tool) {
    case 'KinetikFlow':
      return 'bg-[#162A47] text-white';
    case 'obeeMotion':
      return 'bg-[#1A7A62] text-white';
    case 'CutFlow':
      return 'bg-[#E87D1E] text-white';
    default:
      return 'bg-[#475569] text-white';
  }
}

export const OrganicInsightEvaluatorPanel: React.FC<OrganicInsightEvaluatorPanelProps> = ({
  activeBrand,
  language,
  onChangeLanguage,
  publishedBrandQueueItems,
  initialResult = null,
  onSaveInsightReport,
  onApplyExtractedMetricsToManual,
  onAddQueueItems,
  onNotify,
}) => {
  const [screenshots, setScreenshots] = useState<UploadedAuditImage[]>([]);
  const [spreadsheetSummary, setSpreadsheetSummary] = useState<OrganicSpreadsheetSummary | null>(
    null
  );
  const [fileError, setFileError] = useState<string | null>(null);
  const [scope, setScope] = useState<InsightEvaluationScope>('auto');
  const [selectedReviewer, setSelectedReviewer] = useState<InsightEvaluatorProvider>('gemini');
  const [providers, setProviders] = useState<InsightEvaluatorProviderStatus[]>(DEFAULT_PROVIDERS);
  const [selectedQueueId, setSelectedQueueId] = useState('');
  const [contextNote, setContextNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultsByProvider, setResultsByProvider] = useState<
    Partial<Record<InsightEvaluatorProvider, OrganicInsightEvaluationResult>>
  >(() => (initialResult ? { [initialResult.reviewerUsed || 'gemini']: initialResult } : {}));
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [queuedIdeaIds, setQueuedIdeaIds] = useState<Record<string, boolean>>({});
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const sheetInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void requestInsightEvaluatorProviders().then((list) => {
      if (active && list.length > 0) {
        setProviders(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const prevBrandIdRef = useRef(activeBrand.id);

  useEffect(() => {
    if (prevBrandIdRef.current !== activeBrand.id) {
      prevBrandIdRef.current = activeBrand.id;
      setScreenshots([]);
      setSpreadsheetSummary(null);
      setFileError(null);
      setSelectedQueueId('');
      setContextNote('');
      setError(null);
      setQueuedIdeaIds({});
      setResultsByProvider({});
    }
  }, [activeBrand.id]);

  useEffect(() => {
    if (initialResult) {
      const prov = initialResult.reviewerUsed || 'gemini';
      setSelectedReviewer(prov);
      setResultsByProvider((prev) => ({ ...prev, [prov]: initialResult }));
      setError(null);
    }
  }, [initialResult]);

  const result = resultsByProvider[selectedReviewer] ?? null;

  async function addImageFiles(files: File[]) {
    if (!files.length) return;
    setError(null);
    const remaining = Math.max(0, 4 - screenshots.length);
    if (remaining === 0) {
      setError('Maksimal 4 screenshot insight sekaligus. Hapus salah satu untuk mengganti.');
      return;
    }
    try {
      const processed: UploadedAuditImage[] = [];
      for (let i = 0; i < Math.min(files.length, remaining); i += 1) {
        const compressed = await compressImageFileForAudit(files[i], {
          maxDim: 1280,
          quality: 0.84,
          defaultLabel: `Screenshot Insight ${screenshots.length + i + 1}`,
        });
        processed.push(compressed);
      }
      setScreenshots((prev) => [...prev, ...processed].slice(0, 4));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file gambar screenshot.');
    }
  }

  async function handleSpreadsheetFile(file: File) {
    setFileError(null);
    setError(null);
    try {
      const parsed = await parseOrganicInsightsFile(file);
      setSpreadsheetSummary(parsed);
      onNotify(
        `${parsed.totalPosts} konten berhasil dibaca dari "${parsed.fileName}" (${parsed.totalViews.toLocaleString('id-ID')} tayangan).`
      );
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Gagal membaca file CSV/Excel.');
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLDivElement>) {
    const pasted = extractImageFilesFromClipboard(e.clipboardData);
    if (pasted.length > 0) {
      e.preventDefault();
      void addImageFiles(pasted);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const allFiles = Array.from(e.dataTransfer.files || []);
    const imageFiles = allFiles.filter((f) => f.type.startsWith('image/'));
    const dataFile = allFiles.find((f) => /\.(csv|xlsx|tsv)$/i.test(f.name));
    if (imageFiles.length > 0) {
      void addImageFiles(imageFiles);
    }
    if (dataFile) {
      void handleSpreadsheetFile(dataFile);
    }
  }

  async function handleRunEvaluation(overrideProvider?: InsightEvaluatorProvider) {
    if (isEvaluating) return;
    const targetProvider = overrideProvider ?? selectedReviewer;
    if (overrideProvider) {
      setSelectedReviewer(overrideProvider);
    }

    if (screenshots.length === 0 && !spreadsheetSummary && contextNote.trim().length < 15) {
      setError(
        'Unggah minimal 1 screenshot Insights, file CSV/Excel Meta Business Suite, atau tulis ringkasan angka insight minimal 15 karakter di catatan.'
      );
      return;
    }

    setIsEvaluating(true);
    setError(null);
    setQueuedIdeaIds({});

    const pickedQueueItem = selectedQueueId
      ? publishedBrandQueueItems.find((it) => it.id === selectedQueueId)
      : undefined;

    const combinedNote = [
      pickedQueueItem
        ? `Konten terkait di Content Queue: "${pickedQueueItem.title}" (${pickedQueueItem.channel} · ${pickedQueueItem.status})`
        : '',
      contextNote.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const res = await requestOrganicInsightEvaluation({
        brand: activeBrand,
        reviewer: targetProvider,
        insightImages: screenshots.map((s) => ({ dataUrl: s.dataUrl, label: s.label })),
        spreadsheetSummary: spreadsheetSummary ?? undefined,
        scope,
        contextNote: combinedNote || undefined,
        language,
      });
      setResultsByProvider((prev) => ({ ...prev, [targetProvider]: res.data }));
      onSaveInsightReport?.(
        res.data,
        pickedQueueItem?.title ||
          spreadsheetSummary?.fileName ||
          `${res.data.scopeLabel} · ${res.data.extractedMetrics.platform}`
      );
      onNotify(
        `Evaluasi ${res.data.reviewerLabel || targetProvider} selesai (Skor ${res.data.overallScore}/100) & tersimpan ke Cloud.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengevaluasi insight konten.');
    } finally {
      setIsEvaluating(false);
    }
  }

  function handleCopyText(key: string, text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(key);
    window.setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1800);
    onNotify(`${label} disalin ke clipboard.`);
  }

  function handleCopyIdea(idea: InsightBreakthroughIdea) {
    const text = [
      `JUDUL: ${idea.title}`,
      `TOOL REKOMENDASI: ${idea.targetTool} (${idea.format} · ~${idea.estimatedDurationSec}d)`,
      `HOOK 3 DETIK:\n${idea.hook3Sec}`,
      `NASKAH:\n${idea.scriptBody}`,
      `CTA: ${idea.ctaLine}`,
      idea.tiktokCaption ? `CAPTION:\n${idea.tiktokCaption}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    handleCopyText(idea.id, text, `Naskah "${idea.title}"`);
  }

  function handleQueueSingleIdea(idea: InsightBreakthroughIdea, idx: number) {
    const item = buildQueueItemFromInsightIdea(idea, {
      brandName: activeBrand.brandName,
      staggerIndex: idx,
    });
    onAddQueueItems([item]);
    setQueuedIdeaIds((prev) => ({ ...prev, [idea.id]: true }));
    onNotify(`"${idea.title}" ditambahkan ke Content Queue (${activeBrand.brandName}).`);
  }

  function handleQueueAllIdeas() {
    if (!result || result.breakthroughIdeas.length === 0) return;
    const items = result.breakthroughIdeas.map((idea, idx) =>
      buildQueueItemFromInsightIdea(idea, {
        brandName: activeBrand.brandName,
        staggerIndex: idx,
      })
    );
    onAddQueueItems(items);
    const nextMap: Record<string, boolean> = {};
    result.breakthroughIdeas.forEach((idea) => {
      nextMap[idea.id] = true;
    });
    setQueuedIdeaIds(nextMap);
    onNotify(
      `${items.length} ide konten perbaikan berhasil masuk ke Content Queue (${activeBrand.brandName}).`
    );
  }

  const overallTone = result ? verdictTone(result.verdict) : null;
  const cachedProviders = Object.keys(resultsByProvider) as InsightEvaluatorProvider[];

  return (
    <div className="space-y-6" onPaste={handlePaste}>
      {/* Upload & Config Card */}
      <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1A7A62]">
              <ShieldCheck className="w-4 h-4" />
              <span>MARKETEAM Insight Evaluator · Checklist A–D</span>
            </div>
            <h3 className="text-base font-bold text-[#162A47] mt-1">
              Upload File CSV/Excel Meta atau Screenshot Insights untuk Evaluasi Mingguan Lengkap
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Otomatis menghitung <strong>Rasio Komen (target 1%)</strong>, <strong>Simpan vs Like</strong>, <strong>3 Konten Teratas &amp; Terbawah</strong>, <strong>Pola Posting</strong>, keputusan <strong>DUPLIKASI / HENTIKAN / PERBAIKI 1 ANGKA</strong>, serta <strong>3 naskah perbaikan</strong> siap kirim ke KinetikFlow, obeeMotion, atau CutFlow.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg shrink-0">
            Brand: {activeBrand.brandName}
          </span>
        </div>

        {/* Multi-AI Reviewer Selector */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
              <Bot className="w-4 h-4 text-[#E87D1E]" />
              <span>Pilih AI Evaluator (Bisa Bandingkan Second Opinion)</span>
            </div>
            {cachedProviders.length > 1 && (
              <span className="text-[11px] font-semibold text-[#1A7A62]">
                {cachedProviders.length} hasil AI tersimpan di sesi ini — klik tab AI untuk membandingkan
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {providers.map((prov) => {
              const active = selectedReviewer === prov.id;
              const hasCached = Boolean(resultsByProvider[prov.id]);
              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => {
                    setSelectedReviewer(prov.id);
                    setError(null);
                  }}
                  className={`text-left p-3 rounded-xl border transition-colors ${
                    active
                      ? 'border-[#162A47] bg-[#162A47]/5'
                      : 'border-[#E6DFD5] bg-[#FAF6F0]/50 hover:bg-[#FAF6F0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">{prov.label}</span>
                    <div className="flex items-center gap-1.5">
                      {hasCached && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#162A47] text-white rounded">
                          Skor {resultsByProvider[prov.id]?.overallScore}
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${
                          prov.configured
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {prov.configured ? 'Siap' : 'Perlu Key'}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1 truncate">{prov.engineHint}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dual Upload Area: CSV/Excel Meta Business Suite + Screenshot Insights */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-xl border-2 border-dashed p-4 transition-colors ${
            isDragging
              ? 'border-[#1A7A62] bg-[#1A7A62]/5'
              : 'border-[#DDD4C7] bg-[#FAF6F0]/60'
          }`}
        >
          {/* Left: CSV / Excel Meta Business Suite Upload */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#1A7A62]/10 text-[#1A7A62] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#162A47]">
                  1. Upload File CSV / Excel (.xlsx) Meta Dashboard
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Ekspor langsung dari <strong>Meta Business Suite → Insights → Konten</strong> (kolom Views, Reach, Likes, Comments, Shares, Saves, Publish Time).
                </div>
              </div>
            </div>

            <input
              ref={sheetInputRef}
              type="file"
              accept=".csv,.xlsx,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleSpreadsheetFile(file);
                e.target.value = '';
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => sheetInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{spreadsheetSummary ? 'Ganti CSV / Excel' : 'Upload CSV / Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSampleOrganicInsightsCsv(activeBrand.brandName)}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Contoh CSV</span>
              </button>
              {spreadsheetSummary && (
                <button
                  type="button"
                  onClick={() => setSpreadsheetSummary(null)}
                  className="inline-flex items-center gap-1 h-8 px-2 text-xs font-medium text-[#DF5B42] hover:bg-rose-50 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            {fileError && (
              <p className="text-[11px] font-medium text-[#DF5B42]" role="alert">
                {fileError}
              </p>
            )}

            {spreadsheetSummary && (
              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5] space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#162A47] truncate">
                    {spreadsheetSummary.fileName}
                  </span>
                  <span className="font-mono font-semibold text-[#1A7A62] shrink-0">
                    {spreadsheetSummary.totalPosts} konten · {spreadsheetSummary.dateRangeLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[#162A47]">
                  <div className="bg-white rounded px-2 py-1 border border-[#E6DFD5]">
                    <div className="text-[10px] text-[#64748B] font-sans">Tayangan</div>
                    <div className="font-bold">{spreadsheetSummary.totalViews.toLocaleString('id-ID')}</div>
                  </div>
                  <div className="bg-white rounded px-2 py-1 border border-[#E6DFD5]">
                    <div className="text-[10px] text-[#64748B] font-sans">Rasio Komen</div>
                    <div
                      className={`font-bold ${
                        spreadsheetSummary.commentRatePct < 1 ? 'text-[#DF5B42]' : 'text-[#1A7A62]'
                      }`}
                    >
                      {spreadsheetSummary.commentRatePct}%{' '}
                      <span className="font-sans text-[9px]">(Target 1%)</span>
                    </div>
                  </div>
                  <div className="bg-white rounded px-2 py-1 border border-[#E6DFD5]">
                    <div className="text-[10px] text-[#64748B] font-sans">Simpan / Like</div>
                    <div className="font-bold">
                      {spreadsheetSummary.totalSaves}/{spreadsheetSummary.totalLikes}
                      {spreadsheetSummary.savesExceedLikes && (
                        <span className="ml-1 text-[#1A7A62]">★</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-[#475569]">
                  <strong className="text-[#162A47]">Pola Posting:</strong>{' '}
                  {spreadsheetSummary.postingPatternSummary}
                </div>
              </div>
            )}
          </div>

          {/* Right: Screenshot Insights Upload / Paste */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#162A47]/10 text-[#162A47] flex items-center justify-center shrink-0">
                <ImagePlus className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#162A47]">
                  2. Upload / Paste (Ctrl+V) Screenshot Insights (Opsional jika pakai CSV)
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Cocok untuk Dasbor HP IG (Pengikut vs Non-Pengikut, Beranda, Kinerja) atau grafik Retensi Reels. Bisa digabung dengan CSV!
                </div>
              </div>
            </div>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) void addImageFiles(files);
                e.target.value = '';
              }}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Pilih Screenshot ({screenshots.length}/4)</span>
              </button>
              <span className="text-[11px] text-[#64748B]">atau tekan Ctrl+V di sini</span>
            </div>

            {screenshots.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {screenshots.map((img) => (
                  <div
                    key={img.id}
                    className="relative bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg overflow-hidden"
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.label}
                      className="w-full h-20 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setScreenshots((prev) => prev.filter((item) => item.id !== img.id))
                      }
                      aria-label={`Hapus ${img.label}`}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#162A47]/85 text-white flex items-center justify-center hover:bg-[#DF5B42]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scope + Context */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SCOPE_OPTIONS.map((opt) => {
            const active = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`text-left p-2.5 rounded-xl border transition-colors ${
                  active
                    ? 'border-[#1A7A62] bg-[#1A7A62]/5'
                    : 'border-[#E6DFD5] bg-[#FAF6F0]/50 hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="text-xs font-bold text-[#162A47]">{opt.label}</div>
                <div className="text-[11px] text-[#64748B] mt-0.5">{opt.hint}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {publishedBrandQueueItems.length > 0 && (
            <div>
              <label
                htmlFor="ins-queue-link"
                className="block text-xs font-semibold text-[#475569] mb-1.5"
              >
                Tautkan ke Konten di Queue (Opsional)
              </label>
              <select
                id="ins-queue-link"
                value={selectedQueueId}
                onChange={(e) => setSelectedQueueId(e.target.value)}
                className="w-full h-10 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              >
                <option value="">— Evaluasi mingguan akun / tidak ditautkan —</option>
                {publishedBrandQueueItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    [{it.status} · {it.channel}] {it.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={publishedBrandQueueItems.length > 0 ? '' : 'md:col-span-2'}>
            <label
              htmlFor="ins-context-note"
              className="block text-xs font-semibold text-[#475569] mb-1.5"
            >
              Catatan Lapangan / Target Minggu Depan (Opsional)
            </label>
            <input
              id="ins-context-note"
              type="text"
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="Contoh: Minggu ke-3, fokus kejar komentar minimal 1% & pecah jangkauan Non-Pengikut..."
              className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6DFD5]">
          <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
            <button
              type="button"
              onClick={() => onChangeLanguage('id')}
              className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                language === 'id' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              Bahasa Indonesia
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={() => void handleRunEvaluation()}
            className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Mengevaluasi dengan{' '}
                  {providers.find((p) => p.id === selectedReviewer)?.label || 'AI'}...
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  Evaluasi Checklist A–D ({providers.find((p) => p.id === selectedReviewer)?.label})
                </span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 text-xs font-medium text-[#DF5B42] bg-[#DF5B42]/5 border border-[#DF5B42]/30 rounded-xl"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results Scorecard (Parts A, B, C, D) */}
      {result && overallTone && (
        <div className="space-y-5">
          {/* Header Score & Part A Metrics */}
          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E6DFD5]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold border rounded-md ${overallTone.badge}`}
                  >
                    {result.verdict === 'SEHAT' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    <span>{overallTone.label}</span>
                  </span>
                  {result.reviewerLabel && (
                    <span className="text-[11px] font-bold text-[#162A47] bg-[#FAF6F0] border border-[#E6DFD5] px-2 py-0.5 rounded-md">
                      Evaluator: {result.reviewerLabel}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#64748B]">
                    {result.scopeLabel} · {result.extractedMetrics.platform} (
                    {result.extractedMetrics.periodLabel})
                  </span>
                </div>
                <h4 className="text-lg font-bold text-[#162A47] leading-snug">
                  {result.headlineDiagnosis}
                </h4>
                <p className="text-sm text-[#475569] leading-relaxed">{result.executiveSummary}</p>
              </div>

              <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#FAF6F0] border border-[#E6DFD5] shrink-0">
                <div className="text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Skor Kinerja
                  </div>
                  <div className="text-3xl font-black font-mono tabular-nums text-[#162A47] leading-none mt-0.5">
                    {result.overallScore}
                    <span className="text-sm font-semibold text-[#64748B]">/100</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Part A: Angka Terbaca */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                  <BarChart3 className="w-4 h-4 text-[#1A7A62]" />
                  <span>A. Angka Minggu Ini (Terbaca Otomatis)</span>
                </div>
                {onApplyExtractedMetricsToManual && (
                  <button
                    type="button"
                    onClick={() => onApplyExtractedMetricsToManual(result.extractedMetrics)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] hover:underline"
                  >
                    <span>Salin ke Form Manual</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {result.extractedMetrics.views !== undefined && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Tayangan</div>
                    <div className="font-mono font-bold text-sm text-[#162A47] mt-0.5 tabular-nums">
                      {result.extractedMetrics.views.toLocaleString('id-ID')}
                      {result.extractedMetrics.viewsDeltaPct && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#1A7A62]">
                          {result.extractedMetrics.viewsDeltaPct}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {result.extractedMetrics.reach !== undefined && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Jangkauan / Pemirsa</div>
                    <div className="font-mono font-bold text-sm text-[#162A47] mt-0.5 tabular-nums">
                      {result.extractedMetrics.reach.toLocaleString('id-ID')}
                    </div>
                  </div>
                )}
                {result.extractedMetrics.nonFollowerSharePct !== undefined && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Non-Pengikut</div>
                    <div
                      className={`font-mono font-bold text-sm mt-0.5 tabular-nums ${
                        result.extractedMetrics.nonFollowerSharePct < 30
                          ? 'text-[#DF5B42]'
                          : 'text-[#1A7A62]'
                      }`}
                    >
                      {result.extractedMetrics.nonFollowerSharePct}%
                    </div>
                  </div>
                )}
                {result.extractedMetrics.commentRatePct !== undefined && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Rasio Komen (Target 1%)</div>
                    <div
                      className={`font-mono font-bold text-sm mt-0.5 tabular-nums ${
                        result.extractedMetrics.commentRatePct < 1
                          ? 'text-[#DF5B42]'
                          : 'text-[#1A7A62]'
                      }`}
                    >
                      {result.extractedMetrics.commentRatePct}%
                      {result.extractedMetrics.comments !== undefined && (
                        <span className="ml-1 text-[10px] font-normal text-[#64748B]">
                          ({result.extractedMetrics.comments})
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {result.extractedMetrics.saves !== undefined && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Simpan vs Like</div>
                    <div className="font-mono font-bold text-sm text-[#162A47] mt-0.5 tabular-nums">
                      {result.extractedMetrics.saves}
                      {result.extractedMetrics.likes !== undefined
                        ? ` / ${result.extractedMetrics.likes}`
                        : ''}
                      {result.extractedMetrics.savesExceedLikes && (
                        <span className="ml-1.5 text-[10px] font-sans font-bold text-[#1A7A62]">
                          Simpan &gt; Like!
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {(result.extractedMetrics.newFollows !== undefined ||
                  result.extractedMetrics.followersCount !== undefined) && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5]">
                    <div className="text-[11px] text-[#64748B]">Pengikut</div>
                    <div className="font-mono font-bold text-sm text-[#162A47] mt-0.5 tabular-nums">
                      {result.extractedMetrics.followersCount !== undefined
                        ? result.extractedMetrics.followersCount.toLocaleString('id-ID')
                        : '—'}
                      {result.extractedMetrics.newFollows !== undefined && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#1A7A62]">
                          +{result.extractedMetrics.newFollows}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {(result.extractedMetrics.topFormatSummary ||
                result.extractedMetrics.postingFrequencySummary) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#475569]">
                  {result.extractedMetrics.topFormatSummary && (
                    <div className="bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg px-3 py-2">
                      <strong className="text-[#162A47]">Komposisi Format:</strong>{' '}
                      {result.extractedMetrics.topFormatSummary}
                    </div>
                  )}
                  {result.extractedMetrics.postingFrequencySummary && (
                    <div className="bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg px-3 py-2">
                      <strong className="text-[#162A47]">Pola Posting:</strong>{' '}
                      {result.extractedMetrics.postingFrequencySummary}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Checklist Cards */}
          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#E87D1E]" />
              <h4 className="text-sm font-bold text-[#162A47]">
                Audit Checklist Kinerja ({result.checklist.length} Pilar)
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {result.checklist.map((item) => {
                const tone = verdictTone(item.verdict);
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${tone.cardBorder}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          {item.category}
                        </span>
                        <div className="text-sm font-bold text-[#162A47] leading-snug">
                          {item.label}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-xs font-bold text-[#162A47] tabular-nums">
                          {item.score}/100
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold border rounded-md ${tone.badge}`}
                        >
                          {tone.label}
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-white/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${tone.bar}`}
                        style={{ width: `${Math.max(4, item.score)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/80 border border-[#E6DFD5]/80 rounded-lg p-2">
                      <div>
                        <div className="text-[#64748B]">Terbaca</div>
                        <div className="font-semibold text-[#162A47] mt-0.5">
                          {item.observedValue}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#64748B]">Target Sehat</div>
                        <div className="font-semibold text-[#1A7A62] mt-0.5">
                          {item.targetBenchmark}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#334155] leading-relaxed">
                      <strong className="text-[#162A47]">Diagnosis:</strong> {item.diagnosis}
                    </p>
                    <p className="text-xs text-[#162A47] bg-white/90 border border-[#E6DFD5] rounded-lg px-2.5 py-2 leading-relaxed">
                      <strong className="text-[#1A7A62]">Aksi Perbaikan:</strong>{' '}
                      {item.recommendation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Part B: Analisa 3 Teratas & 3 Terbawah */}
          {((result.topWinningPosts && result.topWinningPosts.length > 0) ||
            (result.bottomLosingPosts && result.bottomLosingPosts.length > 0)) && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
              <div className="text-sm font-bold text-[#162A47]">
                B. Analisa Konten Teratas (Menang) &amp; Terbawah (Kalah)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                    <TrendingUp className="w-4 h-4" />
                    <span>Konten Menang (Kenapa Menang?)</span>
                  </div>
                  {(result.topWinningPosts ?? []).map((post, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white rounded-lg border border-emerald-200/80 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[#162A47] leading-snug">
                          #{idx + 1} · {post.title}
                        </div>
                        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                          {post.viewsLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B]">{post.format}</div>
                      <p className="text-xs text-[#334155] leading-relaxed">{post.reason}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-rose-50/40 border border-rose-200 space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 uppercase tracking-wider">
                    <TrendingDown className="w-4 h-4" />
                    <span>Konten Kalah (Kenapa Kalah?)</span>
                  </div>
                  {(result.bottomLosingPosts ?? []).map((post, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white rounded-lg border border-rose-200/80 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[#162A47] leading-snug">
                          #{idx + 1} · {post.title}
                        </div>
                        <span className="text-[10px] font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded shrink-0">
                          {post.viewsLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B]">{post.format}</div>
                      <p className="text-xs text-[#334155] leading-relaxed">{post.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Part C: Keputusan Minggu Depan (Duplikasi / Hentikan / Perbaiki 1 Angka) */}
          {result.weeklyDecision && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#162A47]">
                  C. Keputusan Minggu Depan — DUPLIKASI · HENTIKAN · PERBAIKI 1 ANGKA
                </div>
                {result.weeklyDecision.recommendedCta && (
                  <span className="px-2.5 py-1 text-xs font-bold bg-[#E87D1E]/15 text-[#B45309] rounded-lg">
                    CTA Minggu Depan: {result.weeklyDecision.recommendedCta}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    1. DUPLIKASI (Buat Sekuelnya)
                  </div>
                  <p className="text-xs text-[#162A47] leading-relaxed">
                    {result.weeklyDecision.duplicateContent}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
                    2. HENTIKAN (1 Hal yang Di-Stop)
                  </div>
                  <p className="text-xs text-[#162A47] leading-relaxed">
                    {result.weeklyDecision.stopHabit}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    3. PERBAIKI 1 ANGKA: {result.weeklyDecision.fixOneMetricLabel}
                  </div>
                  <p className="text-xs text-[#162A47] leading-relaxed">
                    {result.weeklyDecision.fixOneMetricAction}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {result.weeklyDecision.postingPatternVerdict && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-[#334155]">
                    <strong className="text-[#162A47]">Evaluasi Pola Posting:</strong>{' '}
                    {result.weeklyDecision.postingPatternVerdict}
                  </div>
                )}
                {result.weeklyDecision.recommendedSchedule.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-bold text-[#162A47]">
                      <CalendarClock className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Jadwal Upload:</span>
                    </span>
                    {result.weeklyDecision.recommendedSchedule.map((slot, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-[11px] font-semibold bg-white border border-[#E6DFD5] text-[#162A47] rounded-md"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Part D: 3 Rencana Konten Siap Produksi */}
          {result.breakthroughIdeas.length > 0 && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#E87D1E]">
                    D. Rencana 3 Konten Minggu Depan Siap Produksi
                  </div>
                  <h4 className="text-base font-bold text-[#162A47] mt-0.5">
                    {result.breakthroughIdeas.length} Ide Konten Pemecah Bottleneck ({activeBrand.brandName})
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Langsung diformat ringkas + keyword CTA agar terbawa utuh ke KinetikFlow, obeeMotion, atau CutFlow dari Content Queue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleQueueAllIdeas}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D16D14] rounded-lg whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Kirim Semua ({result.breakthroughIdeas.length}) ke Content Queue</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {result.breakthroughIdeas.map((idea, idx) => {
                  const isQueued = Boolean(queuedIdeaIds[idea.id]);
                  const isCopied = copiedId === idea.id;
                  return (
                    <div
                      key={idea.id}
                      className="flex flex-col justify-between bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl p-4 space-y-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${toolBadgeTone(
                              idea.targetTool
                            )}`}
                          >
                            {idea.targetTool}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-white border border-[#E6DFD5] text-[#475569] rounded-md">
                            {idea.format} · ~{idea.estimatedDurationSec}d
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#E87D1E]/15 text-[#B45309] rounded-md">
                            CTA: {idea.ctaKeyword}
                          </span>
                        </div>

                        <h5 className="text-sm font-bold text-[#162A47] leading-snug">
                          #{idx + 1} · {idea.title}
                        </h5>

                        <div className="text-[11px] font-medium text-[#1A7A62]">
                          Target: {idea.bottleneckSolved}
                        </div>

                        <div className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#E87D1E]">
                            Hook 3 Detik
                          </div>
                          <p className="text-xs font-semibold text-[#162A47] leading-snug">
                            “{idea.hook3Sec}”
                          </p>
                        </div>

                        <div className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                            Naskah Ringkas
                          </div>
                          <p className="text-xs text-[#334155] whitespace-pre-line leading-relaxed max-h-40 overflow-y-auto">
                            {idea.scriptBody}
                          </p>
                        </div>

                        <div className="text-xs text-[#162A47] bg-white border border-[#E6DFD5] rounded-lg px-2.5 py-2">
                          <strong className="text-[#1A7A62]">CTA:</strong> {idea.ctaLine}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#E6DFD5]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyIdea(idea)}
                            className="inline-flex items-center justify-center gap-1 flex-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                <span>Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isQueued}
                            onClick={() => handleQueueSingleIdea(idea, idx)}
                            className={`inline-flex items-center justify-center gap-1 flex-1 h-8 px-2.5 text-xs font-semibold rounded-lg ${
                              isQueued
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-[#162A47] hover:bg-[#1E3A63] text-white'
                            }`}
                          >
                            {isQueued ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Di Queue</span>
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>+ Queue</span>
                              </>
                            )}
                          </button>
                        </div>
                        <a
                          href={
                            buildBusinessMachineMicroToolDeepLink(activeBrand, {
                              channel: /instagram|tiktok|threads|youtube|ads/i.test(idea.format)
                                ? idea.format
                                : `Instagram ${idea.format}`,
                              title: idea.title,
                              hook: idea.hook3Sec,
                              body: idea.scriptBody,
                              cta:
                                idea.ctaLine ||
                                (idea.ctaKeyword ? `Komen "${idea.ctaKeyword}"` : ''),
                            }).url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Jadikan ide konten ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                          className="inline-flex items-center justify-center gap-1.5 w-full h-8 px-2.5 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-lg transition-colors"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                          <span>Jadikan Micro-Tool</span>
                          <ExternalLink className="w-3 h-3 text-[#6366F1]" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Template Laporan Mingguan Siap Salin */}
          {result.weeklyReportTemplateText && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                  <FileText className="w-4 h-4 text-[#1A7A62]" />
                  <span>Template Laporan Mingguan (Siap Salin ke WhatsApp / Notion / Arsip)</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'weekly-report',
                      result.weeklyReportTemplateText || '',
                      'Laporan Mingguan'
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg"
                >
                  {copiedId === 'weekly-report' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Laporan Mingguan</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-xs text-[#334155] whitespace-pre-wrap font-sans leading-relaxed">
                {result.weeklyReportTemplateText}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
