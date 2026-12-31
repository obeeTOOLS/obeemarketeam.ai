import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Loader2,
  Lock,
  Megaphone,
  MonitorPlay,
  Play,
  PlusCircle,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  requestAdsFromAnalysis,
  requestAgentRevision,
  requestCampaignAnalysis,
  requestOrganicContentAnalysis,
  requestOrganicRehooksFromAnalysis,
} from '../lib/apiClient';
import { buildBusinessMachineMicroToolDeepLink } from '../lib/businessMachineBridge';
import { downloadSampleAdsCsv, parseAdsReportCsv } from '../lib/csvMetricsParser';
import {
  buildQueueItemFromGoogleAd,
  buildQueueItemFromMetaAd,
  buildQueueItemFromOrganicRehook,
  exportJsonFile,
} from '../lib/exporters';
import type { ReportTimeframe } from '../lib/progressAnalytics';
import {
  getFeatureUpgradeMessage,
  type SubscriptionAccessEvaluation,
} from '../shared/saasTypes';
import {
  getBrandVisualIdentity,
  SAMPLE_METRICS_PRESETS,
  SAMPLE_ORGANIC_METRICS_PRESET,
  type AbTestRecommendation,
  type BrandBrain,
  type CampaignAnalysisOutput,
  type CampaignKit,
  type CampaignMetricsInput,
  type ContentQueueItem,
  type InsightExtractedMetrics,
  type OrganicInsightEvaluationResult,
  type OrganicMetricsInput,
  type OrganicRehookOutput,
  type OutputLanguage,
  type ParsedCsvCampaignRow,
  type PerformanceAdsOutput,
  type PerformanceReportRecord,
  type PosterVisualAuditResult,
} from '../shared/marketingTypes';
import { BrandConsistencyAuditPanel } from './BrandConsistencyAuditPanel';
import { ClientReportPrintModal } from './ClientReportPrintModal';
import { OrganicInsightEvaluatorPanel } from './OrganicInsightEvaluatorPanel';
import { PosterVisualAuditPanel } from './PosterVisualAuditPanel';
import { PostPerformanceLogPanel } from './PostPerformanceLogPanel';
import { ProgressDashboardPanel } from './ProgressDashboardPanel';
import { RefineBar } from './RefineBar';
import { TeleprompterModal } from './TeleprompterModal';

interface AnalystViewProps {
  brands?: BrandBrain[];
  activeBrand: BrandBrain;
  campaigns?: CampaignKit[];
  queueItems?: ContentQueueItem[];
  performanceReports?: PerformanceReportRecord[];
  workspaceName?: string;
  canEdit?: boolean;
  initialLabMode?: 'paid' | 'organic' | 'poster' | 'brand-consistency' | null;
  onConsumeInitialLabMode?: () => void;
  onSavePerformanceReport?: (report: PerformanceReportRecord) => void;
  onDeletePerformanceReport?: (reportId: string) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onUpdateQueueItem?: (item: ContentQueueItem) => void;
  onOpenPosterInVisualStudio?: (item: ContentQueueItem) => void;
  subscriptionAccess?: SubscriptionAccessEvaluation;
  onRequestUpgrade?: (reason?: string) => void;
  onNotify: (message: string) => void;
}

const ORGANIC_PLATFORMS = [
  'Instagram Reels',
  'TikTok',
  'YouTube Shorts',
  'YouTube Long-Form',
  'Instagram Carousel',
  'LinkedIn / Threads',
];

export function AnalystView({
  brands = [],
  activeBrand,
  campaigns = [],
  queueItems = [],
  performanceReports = [],
  workspaceName = 'Marketeam Studio',
  canEdit = true,
  initialLabMode = null,
  onConsumeInitialLabMode,
  onSavePerformanceReport,
  onDeletePerformanceReport,
  onAddQueueItems,
  onUpdateQueueItem,
  onOpenPosterInVisualStudio,
  subscriptionAccess,
  onRequestUpgrade,
  onNotify,
}: AnalystViewProps) {
  const canClientReport = subscriptionAccess
    ? subscriptionAccess.features.client_report_print
    : true;
  const openClientReportOrUpgrade = (brandFilter: string) => {
    if (!canClientReport) {
      const msg = getFeatureUpgradeMessage('client_report_print');
      if (onRequestUpgrade) onRequestUpgrade(msg);
      else onNotify(msg);
      return;
    }
    setPrintModalBrandFilter(brandFilter);
  };
  const [sectionTab, setSectionTab] = useState<'dashboard' | 'flsr-log' | 'lab'>(
    initialLabMode ? 'lab' : 'dashboard'
  );
  const loggedPostCount = useMemo(
    () =>
      queueItems.filter(
        (q) =>
          q.brandName.trim().toLowerCase() === activeBrand.brandName.trim().toLowerCase() &&
          Boolean(q.postPerformance?.loggedAt)
      ).length,
    [queueItems, activeBrand.brandName]
  );
  const [dashboardBrandFilter, setDashboardBrandFilter] = useState<string>('ALL');
  const [reportTimeframe, setReportTimeframe] = useState<ReportTimeframe>('30d');
  const [printModalBrandFilter, setPrintModalBrandFilter] = useState<string | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [inspectedBrandReport, setInspectedBrandReport] = useState<PerformanceReportRecord | null>(
    null
  );

  const [analystMode, setAnalystMode] = useState<
    'paid' | 'organic' | 'poster' | 'brand-consistency'
  >(initialLabMode ?? 'paid');
  const [organicSubMode, setOrganicSubMode] = useState<'evaluator' | 'manual'>('evaluator');
  const [inspectedInsightResult, setInspectedInsightResult] =
    useState<OrganicInsightEvaluationResult | null>(null);

  useEffect(() => {
    if (!initialLabMode) return;
    setSectionTab('lab');
    setAnalystMode(initialLabMode);
    onConsumeInitialLabMode?.();
  }, [initialLabMode, onConsumeInitialLabMode]);
  const [metrics, setMetrics] = useState<CampaignMetricsInput>(SAMPLE_METRICS_PRESETS[0]);
  const [organicMetrics, setOrganicMetrics] = useState<OrganicMetricsInput>(
    SAMPLE_ORGANIC_METRICS_PRESET
  );
  const [selectedOrganicQueueId, setSelectedOrganicQueueId] = useState<string>('');
  const [language, setLanguage] = useState<OutputLanguage>(activeBrand.defaultLanguage);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<CampaignAnalysisOutput | null>(null);
  const [revisionCount, setRevisionCount] = useState(0);
  const [isRevising, setIsRevising] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  // CSV Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvRows, setCsvRows] = useState<ParsedCsvCampaignRow[]>([]);
  const [selectedCsvIndex, setSelectedCsvIndex] = useState<number>(0);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Closed-Loop Challenger Ads state
  const [isGeneratingAds, setIsGeneratingAds] = useState(false);
  const [activeAbTestLabel, setActiveAbTestLabel] = useState<string | null>(null);
  const [challengerAds, setChallengerAds] = useState<PerformanceAdsOutput | null>(null);
  const [challengerError, setChallengerError] = useState<string | null>(null);

  // Closed-Loop Organic Re-Hook Scripts state
  const [isGeneratingRehooks, setIsGeneratingRehooks] = useState(false);
  const [activeRehookLabel, setActiveRehookLabel] = useState<string | null>(null);
  const [rehookResult, setRehookResult] = useState<OrganicRehookOutput | null>(null);
  const [rehookError, setRehookError] = useState<string | null>(null);
  const [teleprompterRehookIdx, setTeleprompterRehookIdx] = useState<number | null>(null);

  const effectiveBrands = useMemo(
    () => (brands.length > 0 ? brands : [activeBrand]),
    [brands, activeBrand]
  );

  function buildAuditMetricsSummary(
    mode: 'paid' | 'organic',
    paid: CampaignMetricsInput,
    org: OrganicMetricsInput
  ): string {
    if (mode === 'organic') {
      return `Views ${org.views.toLocaleString('id-ID')} · 3s Hold ${org.holdRate3s}% · Avg Watch ${org.avgWatchPct}% · Non-Follower ${org.nonFollowerPct}% · Shares ${org.dmShares} · Saves ${org.saves}`;
    }
    return `CTR ${paid.ctr}% · CPC ${paid.currency} ${paid.cpc.toLocaleString('id-ID')} · ROAS ${paid.roas}x · CVR ${paid.conversionRate}% · Spend ${paid.currency} ${paid.adSpend.toLocaleString('id-ID')}`;
  }

  function persistAnalysisToCloud(
    mode: 'paid' | 'organic',
    result: CampaignAnalysisOutput,
    existingId?: string | null
  ): string {
    const nowIso = new Date().toISOString();
    const id = existingId || `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const periodLabel = new Date().toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
    });
    const record: PerformanceReportRecord = {
      id,
      brandId: activeBrand.id,
      brandName: activeBrand.brandName,
      mode,
      title: mode === 'organic' ? organicMetrics.contentTitle : metrics.campaignTitle,
      channel: mode === 'organic' ? organicMetrics.platform : metrics.channel,
      periodLabel,
      metricsSummary: buildAuditMetricsSummary(mode, metrics, organicMetrics),
      paidMetrics: mode === 'paid' ? { ...metrics } : undefined,
      organicMetrics: mode === 'organic' ? { ...organicMetrics } : undefined,
      analysis: result,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    if (canEdit && onSavePerformanceReport) {
      onSavePerformanceReport(record);
    }
    return id;
  }

  function handleSaveInsightEvaluation(
    evalResult: OrganicInsightEvaluationResult,
    contextTitle?: string
  ) {
    if (!canEdit || !onSavePerformanceReport) return;
    const nowIso = new Date().toISOString();
    const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const em = evalResult.extractedMetrics;
    const summaryParts = [
      `Skor ${evalResult.overallScore}/100 (${evalResult.verdict})`,
      em.views !== undefined ? `Views ${em.views.toLocaleString('id-ID')}` : '',
      em.nonFollowerSharePct !== undefined ? `Non-Follower ${em.nonFollowerSharePct}%` : '',
      em.holdRate3sPct !== undefined ? `3s Hold ${em.holdRate3sPct}%` : '',
      em.dmShares !== undefined ? `Shares ${em.dmShares}` : '',
      em.saves !== undefined ? `Saves ${em.saves}` : '',
    ].filter(Boolean);

    const mappedAnalysis: CampaignAnalysisOutput = {
      overallHealth: `${evalResult.verdict} (${evalResult.overallScore}/100)`,
      executiveSummary: `${evalResult.headlineDiagnosis} — ${evalResult.executiveSummary}`.slice(
        0,
        750
      ),
      bottlenecks: evalResult.checklist
        .filter((c) => c.verdict !== 'SEHAT')
        .slice(0, 4)
        .map((c) => ({
          metric: c.label,
          severity: c.verdict === 'KRITIS' ? 'High' : 'Medium',
          diagnosis: c.diagnosis,
          rootCause: `Terbaca: ${c.observedValue} (Target: ${c.targetBenchmark}). ${c.recommendation}`,
        })),
      abTests: evalResult.breakthroughIdeas.slice(0, 3).map((idea) => ({
        hypothesis: idea.bottleneckSolved,
        variantA: `Pola konten saat ini (${evalResult.scopeLabel})`,
        variantB: `${idea.title} via ${idea.targetTool} (Hook: ${idea.hook3Sec})`,
        primaryMetric: 'Non-Follower Reach % & Retensi',
        expectedImpact: `Dorong aksi CTA keyword "${idea.ctaKeyword}"`,
      })),
      priorityActionPlan: evalResult.priorityFixes,
    };

    const record: PerformanceReportRecord = {
      id,
      brandId: activeBrand.id,
      brandName: activeBrand.brandName,
      mode: 'organic',
      title: contextTitle || `${evalResult.scopeLabel} · ${em.platform}`,
      channel: em.platform || 'Instagram',
      periodLabel: em.periodLabel || '30 Hari Terakhir',
      metricsSummary: summaryParts.join(' · '),
      insightEvaluation: evalResult,
      analysis: mappedAnalysis,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    onSavePerformanceReport(record);
    setActiveReportId(id);
  }

  function handleApplyExtractedToManual(extracted: InsightExtractedMetrics) {
    const plat = (extracted.platform || '').toLowerCase();
    const mappedPlatform = plat.includes('tiktok')
      ? 'TikTok'
      : plat.includes('youtube')
        ? 'YouTube Shorts'
        : plat.includes('threads') || plat.includes('linkedin')
          ? 'LinkedIn / Threads'
          : 'Instagram Reels';

    setOrganicMetrics((prev) => ({
      ...prev,
      platform: mappedPlatform,
      views: extracted.views ?? prev.views,
      holdRate3s: extracted.holdRate3sPct ?? prev.holdRate3s,
      avgWatchPct: extracted.avgWatchPct ?? prev.avgWatchPct,
      nonFollowerPct: extracted.nonFollowerSharePct ?? prev.nonFollowerPct,
      dmShares: extracted.dmShares ?? prev.dmShares,
      saves: extracted.saves ?? prev.saves,
      profileVisits: extracted.profileVisits ?? prev.profileVisits,
      newFollows: extracted.newFollows ?? prev.newFollows,
      notes: extracted.topFormatSummary
        ? `Diekstrak dari screenshot (${extracted.periodLabel}): ${extracted.topFormatSummary}`
        : prev.notes,
    }));
    setOrganicSubMode('manual');
    onNotify('Angka dari screenshot berhasil disalin ke Form Manual.');
  }

  function handleInspectSavedReport(report: PerformanceReportRecord) {
    setSectionTab('lab');
    setActiveReportId(report.id);
    if (report.mode === 'brand-consistency') {
      setAnalystMode('brand-consistency');
      setInspectedBrandReport(report);
      setError(null);
      onNotify(`Evaluasi Brand "${report.title}" dimuat dari riwayat Cloud.`);
      return;
    }
    setInspectedBrandReport(null);
    setAnalystMode(report.mode);
    if (report.mode === 'organic' && report.insightEvaluation) {
      setOrganicSubMode('evaluator');
      setInspectedInsightResult(report.insightEvaluation);
      setAnalysis(null);
      setChallengerAds(null);
      setRehookResult(null);
      setError(null);
      onNotify(`Evaluasi Insight "${report.title}" dimuat dari riwayat Cloud.`);
      return;
    }
    setInspectedInsightResult(null);
    if (report.mode === 'organic' && report.organicMetrics) {
      setOrganicSubMode('manual');
      setOrganicMetrics(report.organicMetrics);
    } else if (report.mode === 'paid' && report.paidMetrics) {
      setMetrics(report.paidMetrics);
    }
    setAnalysis(report.analysis);
    setChallengerAds(null);
    setRehookResult(null);
    setRevisionCount(0);
    setError(null);
    onNotify(`Audit "${report.title}" dimuat dari riwayat Cloud.`);
  }

  function updateField<K extends keyof CampaignMetricsInput>(
    key: K,
    value: CampaignMetricsInput[K]
  ) {
    setMetrics((prev) => ({ ...prev, [key]: value }));
  }

  function updateOrganicField<K extends keyof OrganicMetricsInput>(
    key: K,
    value: OrganicMetricsInput[K]
  ) {
    setOrganicMetrics((prev) => ({ ...prev, [key]: value }));
  }

  const publishedBrandQueueItems = useMemo(() => {
    const brandItems = queueItems.filter(
      (it) => it.brandName.toLowerCase() === activeBrand.brandName.toLowerCase()
    );
    return [...brandItems].sort((a, b) => {
      if (a.status === 'Published' && b.status !== 'Published') return -1;
      if (a.status !== 'Published' && b.status === 'Published') return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [queueItems, activeBrand.brandName]);

  const organicBenchmarks = useMemo(() => {
    const views = Math.max(0, organicMetrics.views);
    const dmSharesPer1k = views > 0 ? (organicMetrics.dmShares / views) * 1000 : 0;
    const saveRate = views > 0 ? (organicMetrics.saves / views) * 100 : 0;
    const followConv =
      organicMetrics.profileVisits > 0
        ? (organicMetrics.newFollows / organicMetrics.profileVisits) * 100
        : 0;
    const weakHook = organicMetrics.holdRate3s > 0 && organicMetrics.holdRate3s < 55;
    return { dmSharesPer1k, saveRate, followConv, weakHook };
  }, [organicMetrics]);

  function handlePickOrganicQueueItem(itemId: string) {
    setSelectedOrganicQueueId(itemId);
    if (!itemId) return;
    const found = queueItems.find((it) => it.id === itemId);
    if (!found) return;
    const ch = found.channel.toLowerCase();
    const mappedPlatform = ch.includes('tiktok')
      ? 'TikTok'
      : ch.includes('youtube')
      ? 'YouTube Long-Form'
      : ch.includes('linkedin')
      ? 'LinkedIn / Threads'
      : 'Instagram Reels';
    setOrganicMetrics((prev) => ({
      ...prev,
      contentTitle: found.title,
      platform: mappedPlatform,
    }));
  }

  async function handleAnalyzeOrganic(e: FormEvent) {
    e.preventDefault();
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setError(null);
    setChallengerAds(null);
    setChallengerError(null);
    setRehookResult(null);
    setRehookError(null);

    try {
      const res = await requestOrganicContentAnalysis({
        brand: activeBrand,
        organicMetrics,
        language,
      });
      setAnalysis(res.data);
      setRevisionCount(0);
      const savedId = persistAnalysisToCloud('organic', res.data, null);
      setActiveReportId(savedId);
      onNotify(
        canEdit
          ? 'Analisis performa konten organik selesai & otomatis tersimpan ke riwayat Cloud.'
          : 'Analisis performa konten organik & rencana eksperimen hook selesai dibuat.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menganalisis performa konten organik.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleGenerateOrganicRehooks(
    focusedAbTest?: AbTestRecommendation,
    label?: string
  ) {
    if (!analysis || isGeneratingRehooks) return;
    setIsGeneratingRehooks(true);
    setRehookError(null);
    setActiveRehookLabel(label ?? 'Seluruh Diagnosis Organik');

    try {
      const res = await requestOrganicRehooksFromAnalysis({
        brand: activeBrand,
        organicMetrics,
        analysis,
        focusedAbTest,
        language,
      });
      setRehookResult(res.data);
      onNotify('3 variasi script Re-Hook siap Teleprompter berhasil dibuat dari hasil audit organik.');
    } catch (err) {
      setRehookError(
        err instanceof Error
          ? err.message
          : 'Gagal menghasilkan 3 variasi script Re-Hook.'
      );
    } finally {
      setIsGeneratingRehooks(false);
    }
  }

  function handlePushAllRehooksToQueue() {
    if (!rehookResult) return;
    const items = rehookResult.variations.map((v) =>
      buildQueueItemFromOrganicRehook(v, {
        brandName: activeBrand.brandName,
        platform: rehookResult.targetPlatform || organicMetrics.platform,
        sourceTitle: organicMetrics.contentTitle,
      })
    );
    onAddQueueItems(items);
    onNotify(`${items.length} variasi script Re-Hook berhasil dikirim ke Content Queue.`);
  }

  function handleCsvFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const rows = parseAdsReportCsv(text);
        setCsvRows(rows);
        setSelectedCsvIndex(0);
        setMetrics(rows[0]);
        setAnalysis(null);
        setChallengerAds(null);
        onNotify(
          `${rows.length} baris kampanye berhasil dibaca dari "${file.name}". Baris pertama dimuat ke form.`
        );
      } catch (err) {
        setCsvError(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
      }
    };
    reader.onerror = () => {
      setCsvError('Tidak dapat membaca file CSV yang dipilih.');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setError(null);
    setChallengerAds(null);
    setChallengerError(null);

    try {
      const res = await requestCampaignAnalysis({
        brand: activeBrand,
        metrics,
        language,
      });
      setAnalysis(res.data);
      setRevisionCount(0);
      const savedId = persistAnalysisToCloud('paid', res.data, null);
      setActiveReportId(savedId);
      onNotify(
        canEdit
          ? 'Audit performa kampanye selesai & otomatis tersimpan ke riwayat Cloud.'
          : 'Audit performa kampanye dan rencana A/B testing selesai dibuat.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menganalisis performa kampanye.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleGenerateChallengerAds(focusedAbTest?: AbTestRecommendation, label?: string) {
    if (!analysis || isGeneratingAds) return;
    setIsGeneratingAds(true);
    setChallengerError(null);
    setActiveAbTestLabel(label ?? 'Seluruh Rekomendasi Audit');

    try {
      const res = await requestAdsFromAnalysis({
        brand: activeBrand,
        metrics,
        analysis,
        focusedAbTest,
        language,
      });
      setChallengerAds(res.data);
      onNotify('Variasi iklan Challenger (Meta & Google Ads) selesai dibuat dari hasil audit.');
    } catch (err) {
      setChallengerError(
        err instanceof Error ? err.message : 'Gagal menghasilkan variasi iklan optimasi.'
      );
    } finally {
      setIsGeneratingAds(false);
    }
  }

  function handlePushAllChallengerAdsToQueue() {
    if (!challengerAds) return;
    const items: ContentQueueItem[] = [];
    const meta = { brandName: activeBrand.brandName, revisionCount: 0 };
    challengerAds.metaAds.forEach((ad) => items.push(buildQueueItemFromMetaAd(ad, meta)));
    challengerAds.googleAds.forEach((ad) => items.push(buildQueueItemFromGoogleAd(ad, meta)));
    onAddQueueItems(items);
    onNotify(`${items.length} variasi iklan Challenger dikirim ke Content Queue.`);
  }

  async function handleRevise(feedback: string) {
    if (!analysis) return;
    setIsRevising(true);
    setRevisionError(null);
    try {
      const res = await requestAgentRevision<CampaignAnalysisOutput>({
        agent: 'analyst',
        brand: activeBrand,
        language,
        previousOutput: analysis,
        feedback,
        campaignContext:
          analystMode === 'organic'
            ? `Organic Content Metrics: ${JSON.stringify(organicMetrics)}`
            : `Metrics: ${JSON.stringify(metrics)}`,
      });
      setAnalysis(res.data);
      setRevisionCount((c) => c + 1);
      if (activeReportId && (analystMode === 'paid' || analystMode === 'organic')) {
        persistAnalysisToCloud(analystMode, res.data, activeReportId);
      }
      onNotify('Revisi laporan analisis selesai diterapkan & diperbarui di Cloud.');
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : 'Gagal merevisi analisis.');
    } finally {
      setIsRevising(false);
    }
  }

  function buildQueueItemFromPosterAudit(
    audit: PosterVisualAuditResult,
    intent: 'visual-studio' | 'copy-ads'
  ): ContentQueueItem {
    const nowIso = new Date().toISOString();
    const visual = getBrandVisualIdentity(activeBrand);
    const bestHeadline =
      audit.designerRevisionKit.headlineOptions[0] || `Revisi Poster ${activeBrand.brandName}`;
    const priceBadge = audit.designerRevisionKit.priceAndCostPerUseBadges[0] || '';
    const trustBadge = audit.designerRevisionKit.trustSignalReplacements[0] || '';
    const subcopy = [
      audit.designerRevisionKit.subheadlineProof,
      priceBadge ? `• ${priceBadge}` : '',
      trustBadge ? `• ${trustBadge}` : '',
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 220);
    const ctaText = audit.designerRevisionKit.footerCtaCopy.slice(0, 90);

    const bodySections = [
      `[HASIL REVISI AUDIT SILENT SELLING — SKOR AWAL VP ${audit.silentSellingScore}/100]`,
      '',
      `HEADLINE POSTER 4:5: ${bestHeadline}`,
      `SUB-HEADLINE: ${audit.designerRevisionKit.subheadlineProof}`,
      priceBadge
        ? `HARGA & HITUNG PAKAI: ${audit.designerRevisionKit.priceAndCostPerUseBadges.join(' | ')}`
        : '',
      trustBadge
        ? `TRUST BADGE PENGGANTI: ${audit.designerRevisionKit.trustSignalReplacements.join(' | ')}`
        : '',
      `FOOTER CTA: ${audit.designerRevisionKit.footerCtaCopy}`,
      '',
      '=== CAPTION SOSIAL MEDIA ===',
      audit.syncCopyDraft.captionDraft,
      '',
      '=== SKRIP FOLLOW-UP WHATSAPP ADMIN ===',
      audit.syncCopyDraft.whatsappFollowupScript,
      '',
      '=== ANGLE HOOK ADS (META / TIKTOK ADS) ===',
      audit.syncCopyDraft.adsHookAngle,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    return {
      id: `q_poster_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      brandName: activeBrand.brandName,
      agentSource: intent === 'visual-studio' ? 'copywriter' : 'ads',
      channel: intent === 'visual-studio' ? 'Instagram Feed 4:5' : 'Meta Ads & Copy',
      contentType:
        intent === 'visual-studio' ? 'Poster 4:5 (Revisi VP)' : 'Copy + Ads Hook (Revisi Poster)',
      title:
        intent === 'visual-studio'
          ? `Poster 4:5 · ${bestHeadline}`.slice(0, 110)
          : `Copy & Ads · ${bestHeadline}`.slice(0, 110),
      body: bodySections,
      metadataSummary: `Audit Silent Selling · Estetika ${audit.aestheticsScore}/100 · VP ${audit.silentSellingScore}/100 · Segmen: ${audit.targetSegmentLabel}`,
      status: 'Draft',
      scheduledFor: nowIso.slice(0, 10),
      revisionCount: 0,
      mediaType: 'image',
      imageAspectRatio: '4:5',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: visual.layoutStyle,
        fontStyle: visual.fontStyle,
        single: {
          aspectRatio: '4:5',
          badgeText: (priceBadge || activeBrand.brandName.toUpperCase()).slice(0, 42),
          headline: bestHeadline,
          subcopy,
          ctaText,
          reelsSafeZone: false,
          bgOverlayTone: 'brand-accent',
          bgOverlayOpacity: 65,
          bgTextTone: 'auto',
        },
        savedAt: nowIso,
      },
      updatedAt: nowIso,
    };
  }

  function severityStyle(severity: string): string {
    const s = severity.toLowerCase();
    if (s.includes('high') || s.includes('tinggi') || s.includes('critical')) {
      return 'text-[#DF5B42] font-bold';
    }
    if (s.includes('medium') || s.includes('sedang')) {
      return 'text-[#D26D14] font-bold';
    }
    return 'text-[#1A7A62] font-bold';
  }

  return (
    <div className="w-full space-y-6">
      {/* Top Executive Header & Workspace Switcher (Progress Dashboard vs Post-Publish Lab) */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Dashboard Progres Klien &amp; Campaign Analyst
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Pantau progres produksi lintas klien, cetak Laporan PDF A4 siap kirim, dan jalankan audit performa AI (<span className="font-mono text-xs text-[#5EEAD4]">Post-Publish Lab &amp; Paid Ads</span>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSectionTab('lab');
                setAnalystMode('poster');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Audit Poster (Silent Selling)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openClientReportOrUpgrade(
                  sectionTab === 'dashboard' ? dashboardBrandFilter : activeBrand.brandName
                )
              }
              title={
                canClientReport
                  ? 'Buka Laporan Performa Klien siap cetak/PDF'
                  : 'Tersedia di paket Agensi — klik untuk upgrade'
              }
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                canClientReport
                  ? 'text-white bg-[#E87D1E] hover:bg-[#D26D14]'
                  : 'text-white/95 bg-[#475569] hover:bg-[#334155] border border-[#FCD34D]/60'
              }`}
            >
              {canClientReport ? (
                <Printer className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
              )}
              <span>Laporan PDF Klien</span>
              {!canClientReport && (
                <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FCD34D]/20 text-[#FCD34D] rounded">
                  AGENSI
                </span>
              )}
            </button>
            {sectionTab === 'lab' &&
              analystMode === 'paid' &&
              SAMPLE_METRICS_PRESETS.map((preset, idx) => (
                <button
                  key={preset.campaignTitle}
                  type="button"
                  onClick={() => {
                    setMetrics(preset);
                    setCsvRows([]);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Skenario {idx + 1}</span>
                </button>
              ))}
            {sectionTab === 'lab' && analystMode === 'organic' && (
              <button
                type="button"
                onClick={() => {
                  setOrganicMetrics(SAMPLE_ORGANIC_METRICS_PRESET);
                  setSelectedOrganicQueueId('');
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Muat Contoh Reels</span>
              </button>
            )}
          </div>
        </div>

        {/* Primary Section Switcher */}
        <div className="px-6 py-3 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap p-1 bg-white border border-[#DDD4C7] rounded-lg gap-0.5">
            <button
              type="button"
              onClick={() => setSectionTab('dashboard')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                sectionTab === 'dashboard'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard Progres &amp; Klien</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('flsr-log')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                sectionTab === 'flsr-log'
                  ? 'bg-[#D97724] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Log KPI &amp; Winning Content</span>
              {loggedPostCount > 0 && (
                <span className="font-mono text-[11px] opacity-90 tabular-nums">
                  ({loggedPostCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('lab')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                sectionTab === 'lab'
                  ? 'bg-[#1A7A62] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Post-Publish Lab &amp; Audit AI</span>
              {performanceReports.length > 0 && (
                <span className="font-mono text-[11px] opacity-85 tabular-nums">
                  ({performanceReports.length})
                </span>
              )}
            </button>
          </div>

          <span className="text-xs text-[#64748B]">
            {sectionTab === 'dashboard'
              ? 'Ringkasan capaian semua brand, ritme mingguan, & cetak laporan PDF A4'
              : sectionTab === 'flsr-log'
                ? `Log KPI pasca-tayang ${activeBrand.brandName} · otomatis masuk Memori Feedback Loop ke Agen 02 & 03`
                : `Audit AI untuk Brand aktif: ${activeBrand.brandName} (otomatis tersimpan ke Cloud)`}
          </span>
        </div>

        {sectionTab === 'flsr-log' && (
          <div className="p-6 bg-[#FAF6F0]/40">
            <PostPerformanceLogPanel
              activeBrand={activeBrand}
              queueItems={queueItems}
              canEdit={canEdit}
              onUpdateQueueItem={onUpdateQueueItem}
              onNotify={onNotify}
            />
          </div>
        )}

        {/* Mode Switcher: Paid Ads Funnel vs Organic Creator vs Poster Silent Selling Audit */}
        {sectionTab === 'lab' && (
          <div className="px-6 py-3 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setAnalystMode('paid');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  analystMode === 'paid'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Iklan &amp; Funnel (Paid Ads)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalystMode('organic');
                  setError(null);
                  setChallengerAds(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  analystMode === 'organic'
                    ? 'bg-[#1A7A62] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Insight Evaluator &amp; Audit Organik</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalystMode('poster');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  analystMode === 'poster'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Audit Poster &amp; Visual VP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalystMode('brand-consistency');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  analystMode === 'brand-consistency'
                    ? 'bg-[#E87D1E] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Evaluasi Bulanan Brand</span>
              </button>
            </div>
            <span className="text-xs text-[#64748B]">
              {analystMode === 'paid'
                ? 'Audit CTR, CPC, ROAS, CSV Meta/Google Ads & buat iklan Challenger'
                : analystMode === 'organic'
                  ? 'Upload Screenshot IG/TikTok Insights (AI Vision) atau input manual untuk skor checklist 0–100 & 3 ide perbaikan'
                  : analystMode === 'poster'
                    ? 'Silent Selling Tester: Uji Estetika vs Kekuatan VP, Tabrakan Segmen, BPOM Guardrail & 3 Alat Uji VP'
                    : 'Audit Berkala (Bulanan/Kustom): Keselarasan Campaign, Value Proposition, Poster & Visual Identity Grid Feed'}
            </span>
          </div>
        )}

        {sectionTab === 'lab' && analystMode === 'brand-consistency' && (
          <div className="p-6 bg-[#FAF6F0]/40">
            <BrandConsistencyAuditPanel
              activeBrand={activeBrand}
              campaigns={campaigns}
              queueItems={queueItems}
              language={language}
              inspectedReport={inspectedBrandReport}
              onClearInspectedReport={() => setInspectedBrandReport(null)}
              onSavePerformanceReport={canEdit ? onSavePerformanceReport : undefined}
              onOpenPrintModal={() => openClientReportOrUpgrade(activeBrand.brandName)}
              onAddQueueItems={(items) => {
                onAddQueueItems(items);
                onNotify('Brief Koreksi Brand berhasil ditambahkan ke Content Queue.');
              }}
            />
          </div>
        )}

        {sectionTab === 'lab' && analystMode === 'poster' && (
          <div className="p-6 bg-[#FAF6F0]/40">
            <PosterVisualAuditPanel
              activeBrand={activeBrand}
              language={language}
              onCreateVisualStudioPoster={(audit) => {
                const draftItem = buildQueueItemFromPosterAudit(audit, 'visual-studio');
                if (onOpenPosterInVisualStudio) {
                  onOpenPosterInVisualStudio(draftItem);
                } else {
                  onAddQueueItems([draftItem]);
                  onNotify(`Draft Poster 4:5 "${draftItem.title}" ditambahkan ke Content Queue.`);
                }
              }}
              onSendCopyToQueue={(audit) => {
                const copyItem = buildQueueItemFromPosterAudit(audit, 'copy-ads');
                onAddQueueItems([copyItem]);
                onNotify(
                  `Draft Caption + Skrip WA + Ads Hook "${copyItem.title}" berhasil dikirim ke Content Queue.`
                );
              }}
              onNotify={onNotify}
            />
          </div>
        )}

        {sectionTab === 'lab' && analystMode === 'organic' && (
          <div className="bg-[#FAF6F0]/40">
            <div className="px-6 pt-4 pb-3 border-b border-[#E6DFD5] bg-[#FAF6F0]/70 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 bg-white border border-[#E6DFD5] rounded-lg gap-1">
                <button
                  type="button"
                  onClick={() => setOrganicSubMode('evaluator')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    organicSubMode === 'evaluator'
                      ? 'bg-[#1A7A62] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Evaluator Screenshot &amp; AI (Rekomendasi)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrganicSubMode('manual')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    organicSubMode === 'manual'
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Input Angka Manual &amp; Re-Hook</span>
                </button>
              </div>
              <span className="text-[11px] text-[#64748B]">
                {organicSubMode === 'evaluator'
                  ? 'Unggah screenshot Dasbor IG/TikTok atau Insight Postingan untuk audit skor 0–100 + 3 naskah perbaikan'
                  : 'Ketik manual 8 metrik organik untuk audit & 3 variasi script Re-Hook'}
              </span>
            </div>

            {organicSubMode === 'evaluator' ? (
              <div className="p-6">
                <OrganicInsightEvaluatorPanel
                  activeBrand={activeBrand}
                  language={language}
                  onChangeLanguage={setLanguage}
                  publishedBrandQueueItems={publishedBrandQueueItems}
                  initialResult={inspectedInsightResult}
                  onSaveInsightReport={handleSaveInsightEvaluation}
                  onApplyExtractedMetricsToManual={handleApplyExtractedToManual}
                  onAddQueueItems={onAddQueueItems}
                  onNotify={onNotify}
                />
              </div>
            ) : (
          <form onSubmit={handleAnalyzeOrganic} className="p-6 bg-white space-y-5">
            {publishedBrandQueueItems.length > 0 && (
              <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2">
                <label
                  htmlFor="org-queue-pick"
                  className="block text-xs font-bold text-[#162A47]"
                >
                  Pilih Konten dari Content Queue ({activeBrand.brandName}) — Opsional
                </label>
                <select
                  id="org-queue-pick"
                  value={selectedOrganicQueueId}
                  onChange={(e) => handlePickOrganicQueueItem(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                >
                  <option value="">— Isi judul konten secara manual —</option>
                  {publishedBrandQueueItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      [{it.status === 'Published' ? 'PUBLISHED' : it.status} · {it.channel}] {it.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="org-title" className="block text-xs font-semibold text-[#475569] mb-1.5">
                  Judul / Topik Konten yang Sudah Tayang
                </label>
                <input
                  id="org-title"
                  type="text"
                  required
                  value={organicMetrics.contentTitle}
                  onChange={(e) => updateOrganicField('contentTitle', e.target.value)}
                  className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-platform" className="block text-xs font-semibold text-[#475569] mb-1.5">
                  Platform Organik
                </label>
                <select
                  id="org-platform"
                  value={organicMetrics.platform}
                  onChange={(e) => updateOrganicField('platform', e.target.value)}
                  className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                >
                  {ORGANIC_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="org-views" className="block text-xs font-semibold text-[#475569] mb-1">
                  Total Views
                </label>
                <input
                  id="org-views"
                  type="number"
                  min={0}
                  value={organicMetrics.views}
                  onChange={(e) => updateOrganicField('views', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-hold" className="block text-xs font-semibold text-[#475569] mb-1">
                  3s Hold Rate (%)
                </label>
                <input
                  id="org-hold"
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  value={organicMetrics.holdRate3s}
                  onChange={(e) => updateOrganicField('holdRate3s', Number(e.target.value))}
                  className={`w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border rounded-lg focus:outline-none ${
                    organicBenchmarks.weakHook
                      ? 'text-[#DF5B42] border-[#DF5B42]/70 focus:border-[#DF5B42]'
                      : 'text-[#162A47] border-[#DDD4C7] focus:border-[#1A7A62]'
                  }`}
                />
              </div>
              <div>
                <label htmlFor="org-watch" className="block text-xs font-semibold text-[#475569] mb-1">
                  Avg Watch / Retensi (%)
                </label>
                <input
                  id="org-watch"
                  type="number"
                  step="0.5"
                  min={0}
                  max={200}
                  value={organicMetrics.avgWatchPct}
                  onChange={(e) => updateOrganicField('avgWatchPct', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-nonfol" className="block text-xs font-semibold text-[#475569] mb-1">
                  Non-Follower Reach (%)
                </label>
                <input
                  id="org-nonfol"
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  value={organicMetrics.nonFollowerPct}
                  onChange={(e) =>
                    updateOrganicField('nonFollowerPct', Number(e.target.value))
                  }
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-shares" className="block text-xs font-semibold text-[#475569] mb-1">
                  DM Shares
                </label>
                <input
                  id="org-shares"
                  type="number"
                  min={0}
                  value={organicMetrics.dmShares}
                  onChange={(e) => updateOrganicField('dmShares', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-saves" className="block text-xs font-semibold text-[#475569] mb-1">
                  Saves (Simpan)
                </label>
                <input
                  id="org-saves"
                  type="number"
                  min={0}
                  value={organicMetrics.saves}
                  onChange={(e) => updateOrganicField('saves', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-visits" className="block text-xs font-semibold text-[#475569] mb-1">
                  Profile Visits
                </label>
                <input
                  id="org-visits"
                  type="number"
                  min={0}
                  value={organicMetrics.profileVisits}
                  onChange={(e) => updateOrganicField('profileVisits', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-follows" className="block text-xs font-semibold text-[#475569] mb-1">
                  New Follows
                </label>
                <input
                  id="org-follows"
                  type="number"
                  min={0}
                  value={organicMetrics.newFollows}
                  onChange={(e) => updateOrganicField('newFollows', Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
            </div>

            {/* Instant Creator Rule-of-Thumb Benchmarks */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl text-xs">
              <div>
                <div className="text-[#64748B] font-medium">Status Hook 3 Detik</div>
                <div
                  className={`inline-flex items-center gap-1 font-bold mt-0.5 ${
                    organicBenchmarks.weakHook ? 'text-[#DF5B42]' : 'text-[#1A7A62]'
                  }`}
                >
                  {organicBenchmarks.weakHook ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>&lt;55% · Perlu Re-Hook</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>≥55% · Hook Kuat</span>
                    </>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[#64748B] font-medium">DM Shares / 1K Views</div>
                <div className="font-mono font-bold text-[#162A47] mt-0.5 tabular-nums">
                  {organicBenchmarks.dmSharesPer1k.toFixed(1)}x
                </div>
              </div>
              <div>
                <div className="text-[#64748B] font-medium">Save Rate</div>
                <div className="font-mono font-bold text-[#162A47] mt-0.5 tabular-nums">
                  {organicBenchmarks.saveRate.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-[#64748B] font-medium">Profile → Follow Conv.</div>
                <div className="font-mono font-bold text-[#162A47] mt-0.5 tabular-nums">
                  {organicBenchmarks.followConv.toFixed(1)}%
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="org-notes" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Catatan Lapangan (Hook Pembuka, Durasi Video, Jam Upload, Format Visual)
              </label>
              <textarea
                id="org-notes"
                rows={2}
                value={organicMetrics.notes}
                onChange={(e) => updateOrganicField('notes', e.target.value)}
                placeholder="Contoh: Durasi 52 detik, 3 detik pertama talking-head tanpa teks layar, drop tajam di detik ke-8..."
                className="w-full px-3.5 py-2 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6DFD5]">
              <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === 'id' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                  }`}
                >
                  Bahasa Indonesia
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === 'en' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                  }`}
                >
                  English
                </button>
              </div>

              <button
                type="submit"
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mendiagnosis Retensi &amp; Hook...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Audit Organik &amp; Rekomendasi Hook</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <p className="text-xs font-medium text-[#DF5B42]" role="alert">
                {error}
              </p>
            )}
          </form>
            )}
          </div>
        )}

        {sectionTab === 'lab' && analystMode === 'paid' && (
          <>
        {/* CSV Upload & Row Picker Strip */}
        <div className="px-6 py-4 bg-[#FAF6F0] border-b border-[#E6DFD5] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-[#1A7A62] shrink-0" />
              <div>
                <div className="text-xs font-bold text-[#162A47]">
                  Impor Laporan CSV Meta Ads / Google Ads
                </div>
                <div className="text-xs text-[#64748B]">
                  Mendukung kolom otomatis: Campaign Name, Spend, Impressions, Clicks, CTR, CPC, Conversions, ROAS, Frequency.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File CSV</span>
              </button>
              <button
                type="button"
                onClick={downloadSampleAdsCsv}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Contoh CSV</span>
              </button>
            </div>
          </div>

          {csvError && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {csvError}
            </p>
          )}

          {csvRows.length > 0 && (
            <div className="overflow-x-auto bg-white border border-[#E6DFD5] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                    <th className="py-2 px-3 font-semibold">Pilih Baris Kampanye dari CSV</th>
                    <th className="py-2 px-3 font-semibold">Platform</th>
                    <th className="py-2 px-3 font-semibold text-right">CTR</th>
                    <th className="py-2 px-3 font-semibold text-right">CPC</th>
                    <th className="py-2 px-3 font-semibold text-right">ROAS</th>
                    <th className="py-2 px-3 font-semibold text-right">Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD5]">
                  {csvRows.map((row, idx) => {
                    const isSelected = idx === selectedCsvIndex;
                    return (
                      <tr
                        key={`${row.campaignTitle}-${idx}`}
                        onClick={() => {
                          setSelectedCsvIndex(idx);
                          setMetrics(row);
                          setAnalysis(null);
                          setChallengerAds(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#FAF6F0] font-semibold' : 'hover:bg-[#FAF6F0]/60'
                        }`}
                      >
                        <td className="py-2.5 px-3 text-[#162A47]">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isSelected ? 'bg-[#E87D1E]' : 'bg-[#CBD5E1]'
                              }`}
                            />
                            <span className="truncate max-w-xs">{row.campaignTitle}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">{row.channel}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.ctr}%</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {row.cpc.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.roas}x</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {row.currency} {row.adSpend.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form onSubmit={handleAnalyze} className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="an-title" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Nama Kampanye
              </label>
              <input
                id="an-title"
                type="text"
                required
                value={metrics.campaignTitle}
                onChange={(e) => updateField('campaignTitle', e.target.value)}
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-channel" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Kanal Iklan / Platform
              </label>
              <input
                id="an-channel"
                type="text"
                required
                value={metrics.channel}
                onChange={(e) => updateField('channel', e.target.value)}
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label htmlFor="an-ctr" className="block text-xs font-semibold text-[#475569] mb-1">
                CTR (%)
              </label>
              <input
                id="an-ctr"
                type="number"
                step="0.01"
                value={metrics.ctr}
                onChange={(e) => updateField('ctr', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-cpc" className="block text-xs font-semibold text-[#475569] mb-1">
                CPC ({metrics.currency})
              </label>
              <input
                id="an-cpc"
                type="number"
                step="0.01"
                value={metrics.cpc}
                onChange={(e) => updateField('cpc', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-roas" className="block text-xs font-semibold text-[#475569] mb-1">
                ROAS (x)
              </label>
              <input
                id="an-roas"
                type="number"
                step="0.05"
                value={metrics.roas}
                onChange={(e) => updateField('roas', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-er" className="block text-xs font-semibold text-[#475569] mb-1">
                Engagement (%)
              </label>
              <input
                id="an-er"
                type="number"
                step="0.1"
                value={metrics.engagementRate}
                onChange={(e) => updateField('engagementRate', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-cvr" className="block text-xs font-semibold text-[#475569] mb-1">
                Conv. Rate (%)
              </label>
              <input
                id="an-cvr"
                type="number"
                step="0.05"
                value={metrics.conversionRate}
                onChange={(e) => updateField('conversionRate', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-spend" className="block text-xs font-semibold text-[#475569] mb-1">
                Ad Spend ({metrics.currency})
              </label>
              <input
                id="an-spend"
                type="number"
                step="1"
                value={metrics.adSpend}
                onChange={(e) => updateField('adSpend', Number(e.target.value))}
                className="w-full h-10 px-3 font-mono text-sm tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
            <div className="md:col-span-3">
              <label htmlFor="an-notes" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Konteks Tambahan (Frekuensi, Format Kreatif, Funnel, atau Catatan Lapangan)
              </label>
              <textarea
                id="an-notes"
                rows={2}
                value={metrics.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Contoh: Frekuensi iklan 3.8, traffic diarahkan ke homepage, belum pakai video UGC..."
                className="w-full px-3.5 py-2 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="an-currency" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Mata Uang
              </label>
              <select
                id="an-currency"
                value={metrics.currency}
                onChange={(e) => updateField('currency', e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              >
                <option value="IDR">IDR (Rp)</option>
                <option value="USD">USD ($)</option>
                <option value="SGD">SGD (S$)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6DFD5]">
            <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  language === 'id' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  language === 'en' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mendiagnosis Funnel...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Audit & Rekomendasi A/B Test</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {error}
            </p>
          )}
        </form>
          </>
        )}
      </section>

      {sectionTab === 'dashboard' && (
        <ProgressDashboardPanel
          brands={effectiveBrands}
          queueItems={queueItems}
          performanceReports={performanceReports}
          selectedBrandFilter={dashboardBrandFilter}
          onChangeBrandFilter={setDashboardBrandFilter}
          timeframe={reportTimeframe}
          onChangeTimeframe={setReportTimeframe}
          canEdit={canEdit}
          onOpenPrintReport={(brandFilter) => openClientReportOrUpgrade(brandFilter)}
          onInspectAuditReport={handleInspectSavedReport}
          onDeleteAuditReport={(id) => {
            onDeletePerformanceReport?.(id);
            if (activeReportId === id) {
              setActiveReportId(null);
            }
            onNotify('Riwayat audit performa dihapus dari Cloud.');
          }}
          onGoToAuditLab={() => setSectionTab('lab')}
          onGoToPeriodicBrandAudit={() => {
            setInspectedBrandReport(null);
            setSectionTab('lab');
            setAnalystMode('brand-consistency');
          }}
        />
      )}

      {sectionTab === 'lab' &&
        analystMode !== 'poster' &&
        analystMode !== 'brand-consistency' &&
        !(analystMode === 'organic' && organicSubMode === 'evaluator') &&
        analysis && (
        <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-6 shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E6DFD5]">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <span>
                  {analystMode === 'organic'
                    ? 'Status Kesehatan Konten Organik'
                    : 'Status Kesehatan Kampanye'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-[#162A47]">{analysis.overallHealth}</span>
              </div>
              <h2 className="text-lg font-bold text-[#162A47] mt-1">
                Ringkasan Eksekutif —{' '}
                {analystMode === 'organic' ? organicMetrics.contentTitle : metrics.campaignTitle}
              </h2>
              <p className="text-sm text-[#334155] mt-1.5 leading-relaxed max-w-3xl">
                {analysis.executiveSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {analystMode === 'paid' && (
                <button
                  type="button"
                  disabled={isGeneratingAds}
                  onClick={() => handleGenerateChallengerAds(undefined, 'Seluruh Audit Funnel')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  {isGeneratingAds ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Membuat Iklan...</span>
                    </>
                  ) : (
                    <>
                      <span>Generate Paket Iklan Optimasi</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
              {analystMode === 'organic' && (
                <button
                  type="button"
                  disabled={isGeneratingRehooks}
                  onClick={() => handleGenerateOrganicRehooks(undefined, 'Seluruh Diagnosis Organik')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  {isGeneratingRehooks ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Menulis 3 Script Re-Hook...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate 3 Script Re-Hook</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => openClientReportOrUpgrade(activeBrand.brandName)}
                title={
                  canClientReport
                    ? 'Cetak Laporan Performa Klien (PDF)'
                    : 'Tersedia di paket Agensi — klik untuk upgrade'
                }
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  canClientReport
                    ? 'text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE6DA] border border-[#DDD4C7]'
                    : 'text-[#64748B] bg-[#F8FAFC] hover:bg-[#FEF3E7] border border-[#FCD34D]'
                }`}
              >
                {canClientReport ? (
                  <FileText className="w-3.5 h-3.5 text-[#1A7A62]" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#D97706]" />
                )}
                <span>Cetak PDF Klien</span>
                {!canClientReport && (
                  <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7] text-[#B45309] border border-[#FCD34D] rounded">
                    AGENSI
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  exportJsonFile(
                    {
                      mode: analystMode,
                      metrics: analystMode === 'organic' ? organicMetrics : metrics,
                      analysis,
                      challengerAds,
                      rehookResult,
                      generatedAt: new Date().toISOString(),
                    },
                    analystMode === 'organic'
                      ? 'organic-content-analysis.json'
                      : 'campaign-analysis-report.json'
                  )
                }
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor JSON</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#162A47] mb-3">
              Diagnosis Bottleneck Funnel
            </h3>
            <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                    <th className="py-2.5 px-4 font-semibold">Metrik</th>
                    <th className="py-2.5 px-4 font-semibold">Severity</th>
                    <th className="py-2.5 px-4 font-semibold">Diagnosis</th>
                    <th className="py-2.5 px-4 font-semibold">Akar Masalah (Root Cause)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD5]">
                  {analysis.bottlenecks.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF6F0]/70">
                      <td className="py-3 px-4 font-mono font-bold text-[#162A47] whitespace-nowrap tabular-nums">
                        {item.metric}
                      </td>
                      <td className={`py-3 px-4 whitespace-nowrap ${severityStyle(item.severity)}`}>
                        {item.severity}
                      </td>
                      <td className="py-3 px-4 text-[#162A47] leading-relaxed">{item.diagnosis}</td>
                      <td className="py-3 px-4 text-[#475569] leading-relaxed">{item.rootCause}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E6DFD5]">
            <h3 className="text-sm font-bold text-[#162A47] mb-3">
              {analystMode === 'organic'
                ? 'Rekomendasi Eksperimen Hook & Retensi (Closed-Loop ke Script Re-Hook)'
                : 'Rekomendasi Eksperimen A/B Testing (Closed-Loop ke Ads Agent)'}
            </h3>
            <div className="space-y-3">
              {analysis.abTests.map((test, idx) => (
                <div
                  key={idx}
                  className={`p-4 bg-white border rounded-xl space-y-2.5 ${
                    idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-sm font-bold text-[#162A47]">
                      Eksperimen 0{idx + 1}: {test.hypothesis}
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#1A7A62] tabular-nums">
                      KPI: {test.primaryMetric}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                    <div className="p-3 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg">
                      <div className="font-semibold text-[#64748B] mb-1">Variant A (Kontrol)</div>
                      <p className="text-[#334155] leading-relaxed">{test.variantA}</p>
                    </div>
                    <div className="p-3 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg">
                      <div className="font-bold text-[#162A47] mb-1">Variant B (Challenger)</div>
                      <p className="text-[#162A47] leading-relaxed">{test.variantB}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DFD5]">
                    <div className="text-xs text-[#1A7A62] font-semibold">
                      Estimasi Dampak: {test.expectedImpact}
                    </div>
                    {analystMode === 'paid' && (
                      <button
                        type="button"
                        disabled={isGeneratingAds}
                        onClick={() =>
                          handleGenerateChallengerAds(
                            test,
                            `Eksperimen 0${idx + 1}: ${test.hypothesis}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-50 whitespace-nowrap"
                      >
                        <span>Buat Variasi Iklan dari A/B Test Ini</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {analystMode === 'organic' && (
                      <button
                        type="button"
                        disabled={isGeneratingRehooks}
                        onClick={() =>
                          handleGenerateOrganicRehooks(
                            test,
                            `Eksperimen 0${idx + 1}: ${test.hypothesis}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-50 whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#5EEAD4]" />
                        <span>Buat 3 Script Re-Hook dari A/B Test Ini</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {challengerError && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {challengerError}
            </p>
          )}

          {rehookError && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {rehookError}
            </p>
          )}

          {/* Closed-Loop Organic Re-Hook Scripts Output */}
          {rehookResult && (
            <div className="pt-6 border-t border-[#E6DFD5] space-y-5">
              <div className="bg-[#162A47] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#5EEAD4]">
                    Closed-Loop Organik · 3 Variasi Script Re-Hook ({rehookResult.targetPlatform || organicMetrics.platform})
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    Script Siap Rekam &amp; Teleprompter ({activeRehookLabel})
                  </h3>
                  {rehookResult.strategySummary && (
                    <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                      {rehookResult.strategySummary}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handlePushAllRehooksToQueue}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Kirim Semua ({rehookResult.variations.length}) ke Queue</span>
                </button>
              </div>

              <div className="space-y-4">
                {rehookResult.variations.map((variation, idx) => (
                  <div
                    key={idx}
                    className={`p-4 bg-[#FAF6F0]/70 border rounded-xl space-y-3 ${
                      idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-[#475569]">
                        <strong className="text-[#162A47] text-sm">
                          0{idx + 1}. {variation.variationName}
                        </strong>{' '}
                        ·{' '}
                        <span className="font-semibold text-[#1A7A62]">
                          {variation.hookAngle}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={
                            buildBusinessMachineMicroToolDeepLink(activeBrand, {
                              channel: rehookResult.targetPlatform || organicMetrics.platform,
                              title: variation.variationName,
                              hook: variation.opening3SecScript,
                              body: variation.fullRevisedScript,
                              cta: variation.ctaLine,
                            }).url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Jadikan script Re-Hook ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-md whitespace-nowrap transition-colors"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                          <span>Jadikan Micro-Tool</span>
                          <ExternalLink className="w-3 h-3 text-[#6366F1]" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setTeleprompterRehookIdx(idx)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#162A47] rounded-md whitespace-nowrap"
                        >
                          <MonitorPlay className="w-3.5 h-3.5 text-[#5EEAD4]" />
                          <span>Teleprompter</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAddQueueItems([
                              buildQueueItemFromOrganicRehook(variation, {
                                brandName: activeBrand.brandName,
                                platform:
                                  rehookResult.targetPlatform || organicMetrics.platform,
                                sourceTitle: organicMetrics.contentTitle,
                              }),
                            ]);
                            onNotify(
                              `Script Re-Hook "${variation.variationName}" masuk ke Content Queue.`
                            );
                          }}
                          className="inline-flex items-center gap-1 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Ke Queue</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                        <div className="font-bold text-[#E87D1E] mb-1">
                          Hook Pembuka 3 Detik Pertama
                        </div>
                        <p className="text-[#162A47] font-semibold leading-relaxed">
                          “{variation.opening3SecScript}”
                        </p>
                      </div>
                      <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                        <div className="font-bold text-[#1A7A62] mb-1">
                          Arahan Visual 3 Detik Pertama
                        </div>
                        <p className="text-[#334155] leading-relaxed">
                          {variation.visualCue3Sec}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-lg">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                        Naskah Lengkap (Siap Baca di Teleprompter)
                      </div>
                      <p className="text-sm text-[#162A47] whitespace-pre-line leading-relaxed">
                        {variation.fullRevisedScript}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-[#E6DFD5] text-xs text-[#475569]">
                        <strong className="text-[#162A47]">CTA Penutup:</strong>{' '}
                        {variation.ctaLine}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Closed-Loop Challenger Ads Output */}
          {challengerAds && (
            <div className="pt-6 border-t border-[#E6DFD5] space-y-5">
              <div className="bg-[#162A47] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#5EEAD4]">
                    Closed-Loop Output · Performance Ads Agent
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    Variasi Iklan Challenger ({activeAbTestLabel})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handlePushAllChallengerAdsToQueue}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Kirim Semua ke Queue</span>
                </button>
              </div>

              <div className="space-y-3">
                {challengerAds.metaAds.map((ad, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-[#FAF6F0]/60 border border-[#1A7A62]/45 rounded-xl space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-[#475569]">
                        <strong className="text-[#162A47]">{ad.variationName}</strong> ·{' '}
                        <span className="font-mono text-[#1A7A62] font-semibold">
                          Meta {ad.framework}
                        </span>{' '}
                        · CTA: {ad.ctaButton}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={
                            buildBusinessMachineMicroToolDeepLink(activeBrand, {
                              channel: 'Meta Ads',
                              title: ad.headline || ad.variationName,
                              hook: ad.creativeBrief?.visualHookFirst3Sec || ad.headline,
                              body: [ad.primaryText, ad.creativeBrief?.scriptOutline]
                                .filter(Boolean)
                                .join('\n\n'),
                              cta: ad.ctaButton,
                            }).url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Jadikan Challenger Meta Ad ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-md whitespace-nowrap transition-colors"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                          <span>Jadikan Micro-Tool</span>
                          <ExternalLink className="w-3 h-3 text-[#6366F1]" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onAddQueueItems([
                              buildQueueItemFromMetaAd(ad, {
                                brandName: activeBrand.brandName,
                                revisionCount: 0,
                              }),
                            ]);
                            onNotify(`Challenger Meta Ad "${ad.variationName}" masuk ke Queue.`);
                          }}
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Ke Queue</span>
                        </button>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#162A47]">{ad.headline}</div>
                    <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed">
                      {ad.primaryText}
                    </p>
                    <div className="text-xs text-[#475569] pt-2 border-t border-[#E6DFD5]">
                      <strong className="text-[#162A47]">
                        Creative Brief ({ad.creativeBrief.format}) — 3s Visual Hook:
                      </strong>{' '}
                      {ad.creativeBrief.visualHookFirst3Sec}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {challengerAds.googleAds.map((ad, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-[#FAF6F0]/60 border border-[#E87D1E]/55 rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#162A47]">
                        Google Ads — {ad.variationName}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <a
                          href={
                            buildBusinessMachineMicroToolDeepLink(activeBrand, {
                              channel: 'Google Ads',
                              title: ad.headlines?.[0] || ad.variationName,
                              hook: ad.headlines?.join(' | '),
                              body: ad.descriptions?.join(' '),
                              cta: ad.sitelinks?.[0] || '',
                            }).url
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Jadikan Challenger Google Ad ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline whitespace-nowrap"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                          <span>Jadikan Micro-Tool</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onAddQueueItems([
                              buildQueueItemFromGoogleAd(ad, {
                                brandName: activeBrand.brandName,
                                revisionCount: 0,
                              }),
                            ]);
                            onNotify(`Challenger Google Ad "${ad.variationName}" masuk ke Queue.`);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Ke Queue</span>
                        </button>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#162A47]">
                      {ad.headlines.join(' | ')}
                    </div>
                    <div className="text-xs text-[#334155] space-y-1">
                      {ad.descriptions.map((d, i) => (
                        <p key={i}>{d}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-5 border-t border-[#E6DFD5]">
            <h3 className="text-sm font-bold text-[#162A47] mb-2.5">
              Rencana Aksi Prioritas (48 Jam ke Depan)
            </h3>
            <ol className="space-y-1.5 text-sm text-[#162A47]">
              {analysis.priorityActionPlan.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#D26D14] mt-0.5 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <RefineBar
            agentLabel="Campaign Analyst & Optimizer"
            revisionCount={revisionCount}
            isRevising={isRevising}
            error={revisionError}
            suggestions={[
              'Fokuskan rencana A/B test pada efisiensi biaya CPC tanpa menambah budget iklan',
              'Tambahkan rekomendasi perbaikan halaman checkout dan penawaran bundling',
              'Berikan target angka perbaikan spesifik untuk minggu ke-1 dan minggu ke-2',
            ]}
            onRevise={handleRevise}
          />
        </div>
      )}

      {teleprompterRehookIdx !== null &&
        rehookResult &&
        rehookResult.variations[teleprompterRehookIdx] && (
          <TeleprompterModal
            title={`Re-Hook: ${rehookResult.variations[teleprompterRehookIdx].variationName}`}
            subtitle={`${activeBrand.brandName} · ${rehookResult.targetPlatform || organicMetrics.platform}`}
            scriptText={rehookResult.variations[teleprompterRehookIdx].fullRevisedScript}
            brand={activeBrand}
            language={language}
            onSaveScript={(updatedText) => {
              setRehookResult((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  variations: prev.variations.map((v, i) =>
                    i === teleprompterRehookIdx ? { ...v, fullRevisedScript: updatedText } : v
                  ),
                };
              });
              onNotify('Perubahan naskah Re-Hook tersimpan otomatis.');
            }}
            onClose={() => setTeleprompterRehookIdx(null)}
          />
        )}
      {printModalBrandFilter !== null && (
        <ClientReportPrintModal
          workspaceName={workspaceName}
          brands={effectiveBrands}
          queueItems={queueItems}
          performanceReports={performanceReports}
          initialBrandFilter={printModalBrandFilter}
          initialTimeframe={reportTimeframe}
          onClose={() => setPrintModalBrandFilter(null)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
