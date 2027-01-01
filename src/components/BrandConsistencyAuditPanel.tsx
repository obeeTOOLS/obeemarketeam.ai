import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarRange,
  Check,
  CheckCircle2,
  ClipboardPaste,
  FileDown,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { requestBrandConsistencyAudit } from '../lib/apiClient';
import {
  compressImageFileForAudit,
  extractImageFilesFromClipboard,
  type UploadedAuditImage,
} from '../lib/imageUploadCompress';
import {
  getBrandVisualIdentity,
  getWibDateParts,
  getWibOffsetYmd,
  getWibTodayYmd,
  type BrandBrain,
  type BrandConsistencyAuditResult,
  type BrandConsistencyContentSample,
  type BrandConsistencyHealthStatus,
  type CampaignAnalysisOutput,
  type CampaignKit,
  type ContentQueueItem,
  type OutputLanguage,
  type PerformanceReportRecord,
} from '../shared/marketingTypes';
import { PromptCopyHelperBar } from './PromptCopyHelperBar';

interface BrandConsistencyAuditPanelProps {
  activeBrand: BrandBrain;
  campaigns: CampaignKit[];
  queueItems: ContentQueueItem[];
  language: OutputLanguage;
  inspectedReport?: PerformanceReportRecord | null;
  onClearInspectedReport?: () => void;
  onSavePerformanceReport?: (report: PerformanceReportRecord) => void;
  onOpenPrintModal?: (brandId?: string) => void;
  onAddQueueItems?: (items: ContentQueueItem[]) => void;
}

type PeriodPreset = 'this-month' | 'last-month' | 'last-30d' | 'custom';

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthLabelId(date: Date): string {
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function resolvePeriodPreset(preset: Exclude<PeriodPreset, 'custom'>): {
  startDate: string;
  endDate: string;
  label: string;
} {
  const wib = getWibDateParts();
  if (preset === 'this-month') {
    const start = new Date(wib.year, wib.monthIndex, 1);
    const end = new Date(wib.year, wib.monthIndex + 1, 0);
    return {
      startDate: formatYmd(start),
      endDate: formatYmd(end),
      label: getMonthLabelId(start),
    };
  }
  if (preset === 'last-month') {
    const start = new Date(wib.year, wib.monthIndex - 1, 1);
    const end = new Date(wib.year, wib.monthIndex, 0);
    return {
      startDate: formatYmd(start),
      endDate: formatYmd(end),
      label: getMonthLabelId(start),
    };
  }
  return {
    startDate: getWibOffsetYmd(-29),
    endDate: getWibTodayYmd(),
    label: '30 Hari Terakhir',
  };
}

function extractQueueItemDate(item: ContentQueueItem): string {
  const candidate =
    item.scheduledFor?.slice(0, 10) ||
    item.publishedAt?.slice(0, 10) ||
    item.updatedAt?.slice(0, 10) ||
    '';
  return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : '';
}

function stripBodyToExcerpt(body: string): string {
  return body
    .replace(/[#*_`>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 380);
}

function statusBadgeTone(status: BrandConsistencyHealthStatus): string {
  if (status === 'SELARAS') {
    return 'bg-[#E6F4EF] text-[#145C49] border-[#B7E1D3]';
  }
  if (status === 'MULAI BERGESER') {
    return 'bg-[#FEF3E2] text-[#A4550E] border-[#F6D6A8]';
  }
  return 'bg-[#FDECEC] text-[#A12626] border-[#F5C0C0]';
}

function scoreColorClass(score: number): string {
  if (score >= 78) return 'text-[#146C55]';
  if (score >= 55) return 'text-[#B86110]';
  return 'text-[#B42323]';
}

function severityTone(severity: 'Tinggi' | 'Sedang' | 'Rendah'): string {
  if (severity === 'Tinggi') return 'bg-[#FDECEC] text-[#A12626] border-[#F5C0C0]';
  if (severity === 'Sedang') return 'bg-[#FEF3E2] text-[#A4550E] border-[#F6D6A8]';
  return 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]';
}

function buildAnalysisBridge(audit: BrandConsistencyAuditResult): CampaignAnalysisOutput {
  const overallHealth =
    audit.healthStatus === 'SELARAS'
      ? 'Strong'
      : audit.healthStatus === 'MULAI BERGESER'
        ? 'Needs Attention'
        : 'Critical';

  return {
    overallHealth,
    executiveSummary: audit.executiveSummary,
    bottlenecks: audit.driftFindings.slice(0, 5).map((finding) => ({
      metric: finding.area,
      severity:
        finding.severity === 'Tinggi'
          ? 'High'
          : finding.severity === 'Rendah'
            ? 'Low'
            : 'Medium',
      diagnosis: `${finding.observedExecution} — Koreksi: ${finding.correctiveAction}`,
      rootCause: `Acuan standar: ${finding.expectedStandard}`,
    })),
    abTests: [],
    priorityActionPlan: audit.nextPeriodActionPlan.map(
      (step) => `[${step.role}] ${step.action} — Dampak: ${step.impact}`
    ),
  };
}

export const BrandConsistencyAuditPanel: React.FC<BrandConsistencyAuditPanelProps> = ({
  activeBrand,
  campaigns,
  queueItems,
  language,
  inspectedReport,
  onClearInspectedReport,
  onSavePerformanceReport,
  onOpenPrintModal,
  onAddQueueItems,
}) => {
  const initialRange = useMemo(() => resolvePeriodPreset('this-month'), []);
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('this-month');
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [periodLabel, setPeriodLabel] = useState(initialRange.label);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('all');
  const [selectedQueueIds, setSelectedQueueIds] = useState<string[]>([]);
  const [uploadedImages, setUploadedImages] = useState<UploadedAuditImage[]>([]);
  const [fieldNotes, setFieldNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [result, setResult] = useState<BrandConsistencyAuditResult | null>(null);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [queuedCorrections, setQueuedCorrections] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const visual = useMemo(() => getBrandVisualIdentity(activeBrand), [activeBrand]);

  // Campaigns belonging to active brand
  const brandCampaigns = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          c.brandId === activeBrand.id ||
          c.brandName.trim().toLowerCase() === activeBrand.brandName.trim().toLowerCase()
      ),
    [campaigns, activeBrand.id, activeBrand.brandName]
  );

  const selectedCampaign = useMemo(
    () =>
      selectedCampaignId === 'all'
        ? undefined
        : brandCampaigns.find((c) => c.id === selectedCampaignId),
    [brandCampaigns, selectedCampaignId]
  );

  // Content queue items belonging to active brand in date range
  const matchingQueueItems = useMemo(() => {
    const brandNorm = activeBrand.brandName.trim().toLowerCase();
    return queueItems
      .filter((item) => {
        if (item.brandName.trim().toLowerCase() !== brandNorm) return false;
        const itemDate = extractQueueItemDate(item);
        if (itemDate && startDate && itemDate < startDate) return false;
        if (itemDate && endDate && itemDate > endDate) return false;
        if (selectedCampaignId !== 'all' && item.campaignId && item.campaignId !== selectedCampaignId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => extractQueueItemDate(b).localeCompare(extractQueueItemDate(a)));
  }, [queueItems, activeBrand.brandName, startDate, endDate, selectedCampaignId]);

  // Auto-select up to 25 matching items whenever brand/range/campaign changes
  useEffect(() => {
    setSelectedQueueIds(matchingQueueItems.slice(0, 25).map((item) => item.id));
  }, [matchingQueueItems]);

  // Reset campaign filter when switching brand
  useEffect(() => {
    setSelectedCampaignId('all');
    setSavedReportId(null);
    setQueuedCorrections(false);
    setErrorMsg(null);
  }, [activeBrand.id]);

  // Load saved report if inspected from Progress Dashboard
  useEffect(() => {
    if (inspectedReport?.mode === 'brand-consistency' && inspectedReport.brandConsistencyAudit) {
      setResult(inspectedReport.brandConsistencyAudit);
      setSavedReportId(inspectedReport.id);
      setQueuedCorrections(false);
      setPeriodLabel(inspectedReport.brandConsistencyAudit.periodLabel || inspectedReport.periodLabel);
      if (inspectedReport.brandConsistencyAudit.startDate) {
        setStartDate(inspectedReport.brandConsistencyAudit.startDate);
      }
      if (inspectedReport.brandConsistencyAudit.endDate) {
        setEndDate(inspectedReport.brandConsistencyAudit.endDate);
      }
    }
  }, [inspectedReport]);

  // Channel count breakdown of selected queue items
  const selectedChannelSummary = useMemo(() => {
    const selectedSet = new Set(selectedQueueIds);
    const counts = new Map<string, number>();
    for (const item of matchingQueueItems) {
      if (!selectedSet.has(item.id)) continue;
      const ch = item.channel || 'Lainnya';
      counts.set(ch, (counts.get(ch) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [matchingQueueItems, selectedQueueIds]);

  const queueItemsWithInlineImages = useMemo(() => {
    const selectedSet = new Set(selectedQueueIds);
    return matchingQueueItems.filter(
      (item) =>
        selectedSet.has(item.id) &&
        typeof item.imageUrl === 'string' &&
        item.imageUrl.startsWith('data:image/')
    );
  }, [matchingQueueItems, selectedQueueIds]);

  const handleSelectPreset = (preset: PeriodPreset) => {
    setPeriodPreset(preset);
    if (preset === 'custom') {
      setPeriodLabel(`Periode ${startDate} s/d ${endDate}`);
      return;
    }
    const resolved = resolvePeriodPreset(preset);
    setStartDate(resolved.startDate);
    setEndDate(resolved.endDate);
    setPeriodLabel(resolved.label);
  };

  const handleCustomDateChange = (nextStart: string, nextEnd: string) => {
    setPeriodPreset('custom');
    setStartDate(nextStart);
    setEndDate(nextEnd);
    if (nextStart && nextEnd) {
      setPeriodLabel(`${nextStart} s/d ${nextEnd}`);
    }
  };

  const toggleQueueSelection = (id: string) => {
    setSelectedQueueIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 25) {
        setInfoNotice('Maksimal 25 konten sampel yang dianalisis dalam satu evaluasi berkala.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleAddImageFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMsg(null);
    const remainingSlots = Math.max(0, 6 - uploadedImages.length);
    if (remainingSlots === 0) {
      setErrorMsg('Maksimal 6 gambar Grid Feed / Poster per evaluasi.');
      return;
    }
    const nextList: UploadedAuditImage[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      try {
        const compressed = await compressImageFileForAudit(file, {
          maxDim: 1280,
          quality: 0.82,
          defaultLabel: `Visual Feed ${uploadedImages.length + nextList.length + 1}`,
        });
        nextList.push(compressed);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses file gambar.');
      }
    }
    if (nextList.length > 0) {
      setUploadedImages((prev) => [...prev, ...nextList].slice(0, 6));
    }
  };

  const handlePasteImages = async (e: React.ClipboardEvent) => {
    const files = extractImageFilesFromClipboard(e.clipboardData);
    if (files.length > 0) {
      e.preventDefault();
      await handleAddImageFiles(files);
    }
  };

  const handlePullQueuePosterSamples = () => {
    const remainingSlots = Math.max(0, 6 - uploadedImages.length);
    if (remainingSlots === 0 || queueItemsWithInlineImages.length === 0) return;
    const existingDataUrls = new Set(uploadedImages.map((img) => img.dataUrl));
    const additions: UploadedAuditImage[] = [];
    for (const item of queueItemsWithInlineImages) {
      if (additions.length >= remainingSlots) break;
      if (!item.imageUrl || existingDataUrls.has(item.imageUrl)) continue;
      additions.push({
        id: `qimg-${item.id}`,
        dataUrl: item.imageUrl,
        label: `${item.channel}: ${item.title}`.slice(0, 48),
        sizeKb: Math.max(1, Math.round((item.imageUrl.length * 3) / 4 / 1024)),
      });
    }
    if (additions.length > 0) {
      setUploadedImages((prev) => [...prev, ...additions].slice(0, 6));
      setInfoNotice(`${additions.length} poster dari Content Queue berhasil ditambahkan ke bukti visual.`);
    }
  };

  const handleRunAudit = async () => {
    setErrorMsg(null);
    setInfoNotice(null);

    const selectedSet = new Set(selectedQueueIds);
    const chosenItems = matchingQueueItems.filter((item) => selectedSet.has(item.id)).slice(0, 25);

    if (chosenItems.length === 0 && uploadedImages.length === 0 && fieldNotes.trim().length < 15) {
      setErrorMsg(
        'Pilih minimal 1 konten pada periode ini, unggah screenshot Grid Feed/Poster, atau isi catatan konteks lapangan minimal 15 karakter.'
      );
      return;
    }

    const contentSamples: BrandConsistencyContentSample[] = chosenItems.map((item) => ({
      title: item.title,
      channel: item.channel,
      contentType: item.contentType,
      status: item.status,
      date: extractQueueItemDate(item),
      bodyExcerpt: stripBodyToExcerpt(item.body || item.metadataSummary || ''),
      hasVisualAsset: Boolean(
        item.imageUrl || (item.carouselImageUrls && item.carouselImageUrls.length > 0) || item.videoUrl
      ),
    }));

    const campaignBrief = selectedCampaign
      ? {
          campaignName: selectedCampaign.orchestratorBrief?.campaignName || selectedCampaign.goal,
          objective: selectedCampaign.adObjective,
          corePositioning: selectedCampaign.orchestratorBrief?.corePositioning,
          primaryAngle: selectedCampaign.orchestratorBrief?.primaryAngle,
          offerSummary: selectedCampaign.orchestratorBrief?.offerSummary,
          doEmphasize: selectedCampaign.orchestratorBrief?.campaignGuardrails?.doEmphasize,
          avoidAngles: selectedCampaign.orchestratorBrief?.campaignGuardrails?.avoidAngles,
        }
      : undefined;

    setIsRunning(true);
    try {
      const response = await requestBrandConsistencyAudit({
        brand: activeBrand,
        periodLabel: periodLabel.trim() || `${startDate} s/d ${endDate}`,
        startDate,
        endDate,
        campaignBrief,
        contentSamples,
        visualImages: uploadedImages.map((img) => ({ dataUrl: img.dataUrl, label: img.label })),
        fieldNotes: fieldNotes.trim() || undefined,
        language,
      });

      setResult(response.data);
      setSavedReportId(null);
      setQueuedCorrections(false);
      onClearInspectedReport?.();

      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menjalankan evaluasi berkala Brand Brain. Silakan coba lagi.'
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveToCloud = () => {
    if (!result || !onSavePerformanceReport) return;
    const nowIso = new Date().toISOString();
    const reportId = savedReportId || `perf-brand-${Date.now()}`;
    const channelSummaryLabel =
      result.channelAlignmentBreakdown.length > 0
        ? result.channelAlignmentBreakdown
            .slice(0, 3)
            .map((c) => c.channel)
            .join(', ')
        : 'Multi-Kanal';

    const record: PerformanceReportRecord = {
      id: reportId,
      brandId: activeBrand.id,
      brandName: activeBrand.brandName,
      mode: 'brand-consistency',
      title: `Evaluasi Brand: ${result.periodLabel}${result.campaignName ? ` · ${result.campaignName}` : ''}`.slice(
        0,
        280
      ),
      channel: channelSummaryLabel.slice(0, 110),
      periodLabel: result.periodLabel.slice(0, 80),
      metricsSummary: `Skor Konsistensi ${result.overallConsistencyScore}/100 (${result.healthStatus}) · ${result.analyzedContentCount} Konten · ${result.analyzedVisualSamplesCount} Visual`,
      brandConsistencyAudit: result,
      analysis: buildAnalysisBridge(result),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onSavePerformanceReport(record);
    setSavedReportId(reportId);
    setInfoNotice('Hasil Evaluasi Bulanan Brand berhasil disimpan ke Riwayat Cloud & Progress Dashboard.');
  };

  const handleSendActionPlanToQueue = () => {
    if (!result || !onAddQueueItems) return;
    const nowIso = new Date().toISOString();
    const tomorrow = formatYmd(new Date(Date.now() + 86_400_000));
    const bodyLines = [
      `BRIEF KOREKSI BRAND PERIODE BERIKUTNYA (${result.periodLabel})`,
      `Skor Konsistensi: ${result.overallConsistencyScore}/100 (${result.healthStatus})`,
      '',
      'RINGKASAN EKSEKUTIF:',
      result.executiveSummary,
      '',
      'TEMUAN BRAND DRIFT UTAMA:',
      ...result.driftFindings.map(
        (f, i) =>
          `${i + 1}. [${f.severity}] ${f.area}\n   - Acuan: ${f.expectedStandard}\n   - Realita: ${f.observedExecution}\n   - Koreksi: ${f.correctiveAction}`
      ),
      '',
      'RENCANA TINDAKAN TIM:',
      ...result.nextPeriodActionPlan.map(
        (a, i) => `${i + 1}. [${a.role}] ${a.action} (Dampak: ${a.impact})`
      ),
    ].join('\n');

    const newItem: ContentQueueItem = {
      id: `q-brand-audit-${Date.now()}`,
      campaignId: selectedCampaign?.id,
      brandName: activeBrand.brandName,
      title: `Brief Koreksi Brand (${result.periodLabel}) — Skor ${result.overallConsistencyScore}/100`,
      agentSource: 'analyst',
      channel: 'Multi-Kanal',
      contentType: 'Brief Evaluasi & Guardrail Bulanan',
      body: bodyLines,
      metadataSummary: `Evaluasi Berkala Brand · ${result.healthStatus} · ${result.driftFindings.length} Temuan Drift`,
      status: 'Draft',
      scheduledFor: tomorrow,
      revisionCount: 0,
      updatedAt: nowIso,
    };

    onAddQueueItems([newItem]);
    setQueuedCorrections(true);
    setInfoNotice('Brief Koreksi Brand telah dikirim ke Content Queue untuk ditindaklanjuti tim.');
  };

  const pillarRows = result
    ? [
        {
          key: 'campaign',
          title: 'Keselarasan Campaign vs Eksekusi',
          subtitle: 'Positioning, angle utama & kesesuaian audiens lintas kanal',
          data: result.fourPillars.campaignVsExecution,
        },
        {
          key: 'vp',
          title: 'Value Proposition, Tone & Etika',
          subtitle: 'Ketajaman USP, kata terlarang & kepatuhan klaim industri',
          data: result.fourPillars.valuePropositionAndEthics,
        },
        {
          key: 'poster',
          title: 'Konsistensi Poster & Silent Selling',
          subtitle: 'Hook 3 detik, bukti/harga, trust badges & CTA pembelian',
          data: result.fourPillars.posterAndSilentSelling,
        },
        {
          key: 'visual',
          title: 'Visual Identity & Kerapian Grid Feed',
          subtitle: 'Kepatuhan warna HEX, tipografi, layout & harmoni feed',
          data: result.fourPillars.visualIdentityAndGridFeed,
        },
      ]
    : [];

  return (
    <div className="space-y-6" onPaste={handlePasteImages}>
      {/* Banner if inspecting historical report */}
      {inspectedReport?.mode === 'brand-consistency' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B7E1D3] bg-[#F2FAF7] px-4 py-3 text-sm text-[#145C49]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Sedang membuka arsip evaluasi tersimpan: <strong>{inspectedReport.title}</strong>
            </span>
          </div>
          {onClearInspectedReport && (
            <button
              type="button"
              onClick={() => {
                onClearInspectedReport();
                setResult(null);
                setSavedReportId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B7E1D3] bg-white px-3 py-1 text-xs font-medium text-[#145C49] hover:bg-[#E6F4EF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Mulai Evaluasi Baru
            </button>
          )}
        </div>
      )}

      {/* Setup Card: Scope + Brand Brain Benchmark + Evidence Inputs */}
      <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE2] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1A7A62]">
              Evaluasi Berkala Brand Brain &amp; Keselarasan Campaign
            </p>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-[#162A47]">
              Audit Brand Drift · {activeBrand.brandName}
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-[#5C6676]">
              Uji secara periodik apakah eksekusi konten multi-kanal, poster, dan tampilan Grid Feed tetap menjaga Value Proposition serta Visual Identity Brand Brain.
            </p>
          </div>
          <div className="text-right text-xs text-[#64748B]">
            <div className="font-mono font-semibold text-[#162A47]">3 Kredit AI</div>
            <div>Multimodal · Hingga 25 Konten &amp; 6 Visual</div>
          </div>
        </div>

        <div className="mt-4">
          <PromptCopyHelperBar variant="profile" />
        </div>

        {/* Brand Brain Benchmark Strip */}
        <div className="mt-5 rounded-xl border border-[#EBE4D9] bg-[#FAF6F0] px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#162A47]">
                <Palette className="h-4 w-4 text-[#1A7A62]" />
                <span>Acuan Visual Identity Aktif:</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                {[
                  { label: 'Primary', hex: visual.primaryColor },
                  { label: 'Secondary', hex: visual.secondaryColor },
                  { label: 'Accent', hex: visual.accentColor },
                ].map((swatch) => (
                  <span key={swatch.label} className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-3.5 w-3.5 rounded border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="text-[#64748B]">{swatch.label}</span>
                    <span className="font-mono font-medium text-[#162A47]">{swatch.hex}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6676]">
              <span>Font: <strong className="text-[#162A47]">{visual.fontStyle}</strong></span>
              <span>·</span>
              <span>Layout: <strong className="text-[#162A47]">{visual.layoutStyle}</strong></span>
              {visual.watermarkHandle && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[#162A47]">{visual.watermarkHandle}</span>
                </>
              )}
              <span>·</span>
              <span>
                Pantangan Kata:{' '}
                <strong className="font-mono text-[#162A47]">
                  {activeBrand.toneOfVoice.avoidWords?.length ?? 0}
                </strong>
              </span>
            </div>
          </div>
          {activeBrand.usp && (
            <p className="mt-2 border-t border-[#EAE2D6] pt-2 text-xs text-[#475569]">
              <strong className="text-[#162A47]">Acuan USP / VP:</strong>{' '}
              {activeBrand.usp.slice(0, 220)}
              {activeBrand.usp.length > 220 ? '…' : ''}
            </p>
          )}
        </div>

        {/* Scope Selection Grid */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Period & Campaign */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <CalendarRange className="h-3.5 w-3.5 text-[#1A7A62]" />
                Periode Evaluasi
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {(
                  [
                    { id: 'this-month', label: 'Bulan Ini' },
                    { id: 'last-month', label: 'Bulan Lalu' },
                    { id: 'last-30d', label: '30 Hari Terakhir' },
                    { id: 'custom', label: 'Kustom' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      periodPreset === preset.id
                        ? 'border-[#162A47] bg-[#162A47] text-white'
                        : 'border-[#E6DFD5] bg-white text-[#334155] hover:border-[#162A47]/40'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6676]">Tanggal Mulai</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleCustomDateChange(e.target.value, endDate)}
                  className="w-full rounded-lg border border-[#DCD3C6] bg-white px-3 py-2 font-mono text-xs text-[#162A47] focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5C6676]">Tanggal Akhir</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleCustomDateChange(startDate, e.target.value)}
                  className="w-full rounded-lg border border-[#DCD3C6] bg-white px-3 py-2 font-mono text-xs text-[#162A47] focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C6676]">
                Label Periode di Laporan
              </label>
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder="Misal: Evaluasi April 2026"
                maxLength={80}
                className="w-full rounded-lg border border-[#DCD3C6] bg-white px-3 py-2 text-sm text-[#162A47] focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#5C6676]">
                <Layers className="h-3.5 w-3.5 text-[#1A7A62]" />
                Fokus Campaign Acuan
              </label>
              <select
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                className="w-full rounded-lg border border-[#DCD3C6] bg-white px-3 py-2 text-sm text-[#162A47] focus:border-[#1A7A62] focus:outline-none"
              >
                <option value="all">Semua Campaign / Eksekusi Umum Brand</option>
                {brandCampaigns.map((camp) => (
                  <option key={camp.id} value={camp.id}>
                    {camp.orchestratorBrief?.campaignName || camp.goal}
                  </option>
                ))}
              </select>
              {selectedCampaign?.orchestratorBrief?.corePositioning && (
                <p className="mt-1.5 text-xs text-[#5C6676]">
                  Positioning: {selectedCampaign.orchestratorBrief.corePositioning.slice(0, 150)}
                  {selectedCampaign.orchestratorBrief.corePositioning.length > 150 ? '…' : ''}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C6676]">
                Catatan Konteks Lapangan (Opsional)
              </label>
              <textarea
                rows={3}
                value={fieldNotes}
                onChange={(e) => setFieldNotes(e.target.value)}
                placeholder="Contoh: Bulan ini fokus campaign Ramadan, admin baru pegang desain poster, ingin cek apakah warna feed & pesan utama masih konsisten..."
                className="w-full rounded-lg border border-[#DCD3C6] bg-white px-3 py-2 text-sm text-[#162A47] placeholder:text-[#94A3B8] focus:border-[#1A7A62] focus:outline-none"
              />
            </div>
          </div>

          {/* Right: Auto-pulled Multi-channel Queue Samples + Visual Uploader */}
          <div className="space-y-4 lg:col-span-7">
            {/* Auto-pulled Content Queue Samples */}
            <div className="rounded-xl border border-[#E6DFD5] bg-[#FDFBF8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#162A47]">
                    Sampel Konten Multi-Kanal ({selectedQueueIds.length}/{matchingQueueItems.length})
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Ditarik otomatis dari Content Queue sesuai periode aktif (maks. 25 item).
                  </p>
                </div>
                {matchingQueueItems.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedQueueIds(matchingQueueItems.slice(0, 25).map((i) => i.id))
                      }
                      className="font-medium text-[#1A7A62] hover:underline"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-[#CBD5E1]">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedQueueIds([])}
                      className="font-medium text-[#64748B] hover:underline"
                    >
                      Kosongkan
                    </button>
                  </div>
                )}
              </div>

              {selectedChannelSummary.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
                  {selectedChannelSummary.map(([ch, count], idx) => (
                    <React.Fragment key={ch}>
                      {idx > 0 && <span className="text-[#CBD5E1]">·</span>}
                      <span>
                        {ch} <strong className="font-mono text-[#162A47]">{count}</strong>
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              )}

              {matchingQueueItems.length === 0 ? (
                <div className="mt-3 rounded-lg border border-dashed border-[#D8CEC0] bg-white px-4 py-4 text-xs text-[#64748B]">
                  Belum ada item Content Queue untuk <strong>{activeBrand.brandName}</strong> pada
                  rentang <span className="font-mono">{startDate}</span> s/d{' '}
                  <span className="font-mono">{endDate}</span>. Anda tetap dapat menjalankan audit
                  dengan mengunggah screenshot Grid Feed / Poster di bawah atau meluaskan rentang tanggal.
                </div>
              ) : (
                <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {matchingQueueItems.slice(0, 40).map((item) => {
                    const checked = selectedQueueIds.includes(item.id);
                    const dateStr = extractQueueItemDate(item);
                    return (
                      <label
                        key={item.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                          checked
                            ? 'border-[#1A7A62]/40 bg-white'
                            : 'border-transparent bg-transparent hover:bg-white/70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleQueueSelection(item.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#1A7A62]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium text-[#162A47]">{item.title}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#64748B]">
                            <span>{item.channel}</span>
                            <span>·</span>
                            <span>{item.contentType}</span>
                            <span>·</span>
                            <span>{item.status}</span>
                            {dateStr && (
                              <>
                                <span>·</span>
                                <span className="font-mono">{dateStr}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Visual Grid Feed & Poster Uploader (0-6 images) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const files = Array.from(e.dataTransfer.files).filter((f) =>
                  f.type.startsWith('image/')
                );
                void handleAddImageFiles(files);
              }}
              className={`rounded-xl border p-4 transition ${
                isDragging
                  ? 'border-[#1A7A62] bg-[#F2FAF7]'
                  : 'border-[#E6DFD5] bg-[#FDFBF8]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-[#162A47]">
                    <ImagePlus className="h-4 w-4 text-[#1A7A62]" />
                    Bukti Visual Grid Feed &amp; Poster ({uploadedImages.length}/6)
                  </h4>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Unggah, drag-drop, atau tekan <kbd className="rounded border border-[#D8CEC0] bg-white px-1 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> screenshot profil Instagram/TikTok &amp; poster bulan ini untuk audit warna HEX &amp; visual identity.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {queueItemsWithInlineImages.length > 0 && uploadedImages.length < 6 && (
                    <button
                      type="button"
                      onClick={handlePullQueuePosterSamples}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD3C6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#162A47] hover:border-[#1A7A62]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#E87D1E]" />
                      Tarik Poster Queue ({queueItemsWithInlineImages.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadedImages.length >= 6}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#162A47] bg-white px-3 py-1.5 text-xs font-medium text-[#162A47] hover:bg-[#162A47] hover:text-white disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Pilih Gambar
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      void handleAddImageFiles(files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              {uploadedImages.length === 0 ? (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#D8CEC0] bg-white px-4 py-3 text-xs text-[#64748B]">
                  <span className="flex items-center gap-2">
                    <ClipboardPaste className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                    Tip: Screenshot 9–12 grid terakhir akun IG klien lalu tempel (Ctrl+V) langsung di sini.
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#94A3B8]">Opsional · Maks 6</span>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {uploadedImages.map((img, idx) => (
                    <div
                      key={img.id}
                      className="group relative overflow-hidden rounded-lg border border-[#E6DFD5] bg-white"
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.label}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedImages((prev) => prev.filter((item) => item.id !== img.id))
                        }
                        aria-label="Hapus gambar"
                        className="absolute right-1.5 top-1.5 rounded-full bg-[#162A47]/80 p-1 text-white hover:bg-[#B42323]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="border-t border-[#F1ECE4] px-2 py-1">
                        <input
                          type="text"
                          value={img.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setUploadedImages((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                            );
                          }}
                          className="w-full truncate bg-transparent text-[11px] font-medium text-[#162A47] focus:outline-none"
                        />
                        <div className="font-mono text-[10px] text-[#94A3B8]">{img.sizeKb} KB</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notices & Primary Run CTA */}
        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F5C0C0] bg-[#FDECEC] px-4 py-3 text-sm text-[#A12626]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {infoNotice && (
          <div className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-[#B7E1D3] bg-[#F2FAF7] px-4 py-3 text-sm text-[#145C49]">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setInfoNotice(null)}
              className="text-xs font-medium hover:underline"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE2] pt-4">
          <div className="text-xs text-[#64748B]">
            Siap mengaudit{' '}
            <strong className="font-mono text-[#162A47]">{selectedQueueIds.length}</strong> konten
            dan{' '}
            <strong className="font-mono text-[#162A47]">{uploadedImages.length}</strong> bukti
            visual untuk periode <strong className="text-[#162A47]">{periodLabel}</strong>.
          </div>
          <div className="flex items-center gap-2">
            {uploadedImages.length > 0 && (
              <button
                type="button"
                onClick={() => setUploadedImages([])}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#64748B] hover:text-[#B42323]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Visual
              </button>
            )}
            <button
              type="button"
              disabled={isRunning}
              onClick={() => void handleRunAudit()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#162A47] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E3A63] disabled:opacity-60"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menganalisis Keselarasan Brand…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-[#E87D1E]" />
                  Jalankan Evaluasi Bulanan Brand
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Audit Result Dossier */}
      {result && (
        <div ref={resultSectionRef} className="space-y-5">
          {/* Executive Verdict Card */}
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusBadgeTone(
                      result.healthStatus
                    )}`}
                  >
                    {result.healthStatus === 'SELARAS' ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    )}
                    {result.healthStatus}
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {result.periodLabel}
                    {result.campaignName ? ` · ${result.campaignName}` : ''} ·{' '}
                    <span className="font-mono">{result.analyzedContentCount}</span> Konten ·{' '}
                    <span className="font-mono">{result.analyzedVisualSamplesCount}</span> Visual
                  </span>
                </div>
                <h3 className="mt-2.5 text-xl font-bold tracking-tight text-[#162A47]">
                  Ringkasan Eksekutif Konsistensi Brand
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                  {result.executiveSummary}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end rounded-xl border border-[#EBE4D9] bg-[#FAF6F0] px-5 py-3.5 text-right">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Skor Konsistensi
                </span>
                <div
                  className={`mt-1 font-mono text-4xl font-bold tabular-nums leading-none ${scoreColorClass(
                    result.overallConsistencyScore
                  )}`}
                >
                  {result.overallConsistencyScore}
                  <span className="text-base font-normal text-[#94A3B8]">/100</span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#EFEAE2] pt-4">
              {onSavePerformanceReport && (
                <button
                  type="button"
                  onClick={handleSaveToCloud}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    savedReportId
                      ? 'border border-[#B7E1D3] bg-[#E6F4EF] text-[#145C49]'
                      : 'bg-[#1A7A62] text-white hover:bg-[#14644F]'
                  }`}
                >
                  {savedReportId ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  {savedReportId ? 'Tersimpan di Riwayat Cloud' : 'Simpan ke Riwayat Cloud'}
                </button>
              )}

              {onOpenPrintModal && (
                <button
                  type="button"
                  onClick={() => {
                    if (!savedReportId && onSavePerformanceReport) {
                      handleSaveToCloud();
                    }
                    onOpenPrintModal(activeBrand.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#162A47] bg-white px-4 py-2 text-xs font-semibold text-[#162A47] hover:bg-[#162A47] hover:text-white"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Cetak Laporan PDF Klien
                </button>
              )}

              {onAddQueueItems && (
                <button
                  type="button"
                  disabled={queuedCorrections}
                  onClick={handleSendActionPlanToQueue}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCD3C6] bg-[#FAF6F0] px-4 py-2 text-xs font-semibold text-[#162A47] hover:border-[#1A7A62] disabled:opacity-60"
                >
                  {queuedCorrections ? (
                    <Check className="h-3.5 w-3.5 text-[#1A7A62]" />
                  ) : (
                    <Send className="h-3.5 w-3.5 text-[#E87D1E]" />
                  )}
                  {queuedCorrections
                    ? 'Brief Koreksi Terkirim ke Queue'
                    : 'Kirim Brief Koreksi ke Content Queue'}
                </button>
              )}
            </div>
          </div>

          {/* 4-Pillar Scorecard */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pillarRows.map((pillar) => (
              <div
                key={pillar.key}
                className="flex flex-col justify-between rounded-2xl border border-[#E6DFD5] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#162A47]">{pillar.title}</h4>
                      <p className="mt-0.5 text-xs text-[#64748B]">{pillar.subtitle}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div
                        className={`font-mono text-2xl font-bold tabular-nums leading-none ${scoreColorClass(
                          pillar.data.score
                        )}`}
                      >
                        {pillar.data.score}
                      </div>
                      <span
                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadgeTone(
                          pillar.data.status
                        )}`}
                      >
                        {pillar.data.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#334155]">
                    {pillar.data.diagnosis}
                  </p>
                </div>
                <div className="mt-4 border-t border-[#F1ECE4] pt-3 text-xs">
                  <span className="font-semibold text-[#1A7A62]">Arah Koreksi: </span>
                  <span className="text-[#475569]">{pillar.data.correctiveAction}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Visual Identity & Grid Feed Breakdown */}
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 text-base font-bold text-[#162A47]">
                <Palette className="h-4 w-4 text-[#1A7A62]" />
                Audit Visual Identity &amp; Harmoni Grid Feed
              </h4>
              <span className="text-xs text-[#64748B]">
                {result.visualIdentityCheck.hasVisualSamples
                  ? `Terverifikasi dari ${result.analyzedVisualSamplesCount} bukti visual`
                  : 'Belum ada screenshot Grid Feed yang diunggah'}
              </span>
            </div>

            {!result.visualIdentityCheck.hasVisualSamples && (
              <div className="mt-3 rounded-xl border border-[#F6D6A8] bg-[#FEF9F0] px-4 py-2.5 text-xs text-[#9A4E0B]">
                Audit visual belum memeriksa tampilan aktual Grid Feed karena belum ada screenshot yang dilampirkan. Unggah 1–6 screenshot Grid Feed &amp; Poster lalu jalankan ulang untuk penilaian warna HEX dan layout yang menyeluruh.
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Keselarasan Palet Warna',
                  value: result.visualIdentityCheck.colorPaletteAlignment,
                },
                {
                  label: 'Tipografi & Ritme Layout',
                  value: result.visualIdentityCheck.typographyAndLayoutAlignment,
                },
                {
                  label: 'Logo & Watermark',
                  value: result.visualIdentityCheck.logoAndWatermarkConsistency,
                },
                {
                  label: 'Vonis Harmoni Grid Feed',
                  value: result.visualIdentityCheck.gridFeedHarmonyVerdict,
                },
              ].map((cell) => (
                <div key={cell.label} className="border-t border-[#EFEAE2] pt-3">
                  <div className="text-xs font-semibold text-[#162A47]">{cell.label}</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{cell.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Brand Drift Findings Table */}
          {result.driftFindings.length > 0 && (
            <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-bold text-[#162A47]">
                  Temuan Penyimpangan (Brand Drift)
                </h4>
                <span className="font-mono text-xs text-[#64748B]">
                  {result.driftFindings.length} temuan
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6DFD5] text-[11px] uppercase tracking-wider text-[#64748B]">
                      <th className="pb-2.5 pr-4 font-semibold">Area &amp; Risiko</th>
                      <th className="pb-2.5 pr-4 font-semibold">Acuan Brand / Campaign</th>
                      <th className="pb-2.5 pr-4 font-semibold">Realita Eksekusi</th>
                      <th className="pb-2.5 font-semibold">Tindakan Koreksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE4]">
                    {result.driftFindings.map((finding, idx) => (
                      <tr key={`${finding.area}-${idx}`} className="align-top">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[#162A47]">{finding.area}</div>
                          <span
                            className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${severityTone(
                              finding.severity
                            )}`}
                          >
                            Risiko {finding.severity}
                          </span>
                        </td>
                        <td className="py-3 pr-4 leading-relaxed text-[#475569]">
                          {finding.expectedStandard}
                        </td>
                        <td className="py-3 pr-4 leading-relaxed text-[#334155]">
                          {finding.observedExecution}
                        </td>
                        <td className="py-3 font-medium leading-relaxed text-[#145C49]">
                          {finding.correctiveAction}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bottom Split: Channel Breakdown & Next Period Action Plan */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {result.channelAlignmentBreakdown.length > 0 && (
              <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 lg:col-span-5">
                <h4 className="text-base font-bold text-[#162A47]">Keselarasan per Kanal</h4>
                <div className="mt-3 divide-y divide-[#F1ECE4]">
                  {result.channelAlignmentBreakdown.map((ch, idx) => (
                    <div key={`${ch.channel}-${idx}`} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#162A47]">
                          {ch.channel}{' '}
                          <span className="font-mono font-normal text-[#64748B]">
                            ({ch.itemCount} item)
                          </span>
                        </div>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadgeTone(
                            ch.status
                          )}`}
                        >
                          {ch.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">{ch.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`rounded-2xl border border-[#E6DFD5] bg-white p-5 ${
                result.channelAlignmentBreakdown.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <h4 className="text-base font-bold text-[#162A47]">
                Rencana Koreksi Periode Berikutnya
              </h4>
              <div className="mt-3 divide-y divide-[#F1ECE4]">
                {result.nextPeriodActionPlan.map((step, idx) => (
                  <div key={`${step.role}-${idx}`} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1A7A62]">
                        0{idx + 1}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wide text-[#162A47]">
                        {step.role}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[#1E293B]">
                      {step.action}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      <strong className="text-[#475569]">Target Dampak:</strong> {step.impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
