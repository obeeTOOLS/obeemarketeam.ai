import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquareQuote,
  Plus,
  Radar,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  requestAlgorithmRadar,
  requestAudienceVoiceResearch,
  requestCompetitorGapResearch,
} from '../lib/apiClient';
import {
  ALGORITHM_RADAR_PLATFORMS,
  buildWinningContentMemorySnippets,
  extractActiveAlgorithmRuleStrings,
  getWibTodayYmd,
  WIB_TIME_ZONE,
  type ActiveAlgorithmPlaybook,
  type AlgorithmRadarOutput,
  type AlgorithmRadarPlatform,
  type AlgorithmRuleEntry,
  type AudienceRecommendedFormat,
  type AudienceVoiceItem,
  type AudienceVoiceOutput,
  type BrandBrain,
  type CompetitorGapIdea,
  type CompetitorGapOutput,
  type ContentQueueItem,
  type OutputLanguage,
  type PerformanceMemorySnippet,
  type PerformanceReportRecord,
  type ResearchRadarStore,
} from '../shared/marketingTypes';

type RadarSubTab = 'algorithm' | 'competitor' | 'audience';

interface ResearchRadarViewProps {
  activeBrand: BrandBrain;
  store: ResearchRadarStore;
  queueItems?: ContentQueueItem[];
  performanceReports?: PerformanceReportRecord[];
  canEdit: boolean;
  onUpdatePlaybook: (nextPlaybook: ActiveAlgorithmPlaybook) => void;
  onSaveAlgorithmReport: (platform: AlgorithmRadarPlatform, report: AlgorithmRadarOutput) => void;
  onSaveCompetitorReport: (brandId: string, report: CompetitorGapOutput) => void;
  onSaveAudienceReport: (brandId: string, report: AudienceVoiceOutput) => void;
  onAddQueueItem: (item: ContentQueueItem) => void;
  onJumpToQueue: () => void;
  onNotify: (message: string) => void;
}

function formatScannedTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: WIB_TIME_ZONE,
  });
}

function getTodayYmd(): string {
  return getWibTodayYmd();
}

function getStatusMeta(status: 'official' | 'observation' | 'myth_debunked') {
  if (status === 'official') {
    return {
      label: 'Resmi Platform',
      className: 'bg-[#EEF7F4] text-[#14634F] border-[#B6DDD2]',
    };
  }
  if (status === 'myth_debunked') {
    return {
      label: 'Mitos Dibantah',
      className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    };
  }
  return {
    label: 'Observasi Kreator',
    className: 'bg-[#FFF7ED] text-[#C65F0E] border-[#FED7AA]',
  };
}

function getDirectionMeta(direction: 'boosted' | 'reduced' | 'shifted') {
  if (direction === 'boosted') {
    return {
      label: 'Sinyal Naik',
      icon: ArrowUpRight,
      className: 'text-[#14634F]',
    };
  }
  if (direction === 'reduced') {
    return {
      label: 'Diturunkan',
      icon: ArrowDownRight,
      className: 'text-[#B91C1C]',
    };
  }
  return {
    label: 'Pergeseran',
    icon: RefreshCw,
    className: 'text-[#C65F0E]',
  };
}

function buildQueueItemFromCompetitorGap(
  brand: BrandBrain,
  idea: CompetitorGapIdea
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const ctLower = idea.contentType.toLowerCase();
  const isVideo = ctLower.includes('reel') || ctLower.includes('tiktok') || ctLower.includes('video');
  const isCarousel = ctLower.includes('carousel') || ctLower.includes('slide');
  const isStory = ctLower.includes('story');

  let body = '';
  if (isCarousel) {
    const slides = [
      `Slide 1 (Cover): ${idea.hook}`,
      ...idea.outlinePoints.map((pt, idx) => `Slide ${idx + 2}: ${pt}`),
      `Slide ${idea.outlinePoints.length + 2} (CTA): ${idea.cta}`,
    ];
    body = `${slides.join('\n\n')}\n\nAngle Pembeda: ${idea.angle}`;
  } else if (isVideo) {
    body = [
      `[HOOK 0-3s]\n${idea.hook}`,
      `[BODY]\n${idea.outlinePoints.map((pt, idx) => `${idx + 1}. ${pt}`).join('\n')}`,
      `[CTA]\n${idea.cta}`,
      `\nAngle Pembeda vs Kompetitor: ${idea.angle}`,
    ].join('\n\n');
  } else if (isStory) {
    const frames = idea.outlinePoints.slice(0, 2);
    body = [
      `FRAME 1 (HOOK): ${idea.hook}`,
      `FRAME 2 (INTERAKSI): ${frames[0] || idea.angle}`,
      `FRAME 3 (BUKTI/PENJELASAN): ${frames[1] || idea.whyCompetitorsMissIt}`,
      `FRAME 4 (CTA): ${idea.cta}`,
    ].join('\n\n');
  } else {
    body = [
      idea.hook,
      idea.outlinePoints.map((pt, idx) => `${idx + 1}. ${pt}`).join('\n'),
      idea.cta,
      `\nCatatan Riset Celah Kompetitor: ${idea.whyCompetitorsMissIt}`,
    ].join('\n\n');
  }

  return {
    id: `q_gap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: brand.brandName,
    title: idea.title.slice(0, 240),
    agentSource: 'researcher',
    channel: idea.channel || 'Instagram',
    contentType: idea.contentType || 'Instagram Carousel (4:5)',
    body,
    metadataSummary: `Celah Kompetitor · ${idea.angle.slice(0, 140)}`,
    status: 'Draft',
    scheduledFor: getTodayYmd(),
    scheduledTime: '09:00',
    mediaType: isVideo ? 'video' : isCarousel ? 'carousel' : 'image',
    imageAspectRatio: isStory || isVideo ? '9:16' : isCarousel ? '4:5' : '4:5',
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

function buildQueueItemFromAudienceVoice(
  brand: BrandBrain,
  item: AudienceVoiceItem
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const fmt = item.recommendedFormat;
  const isStory = fmt === 'IG Story Q&A';
  const isVideo = fmt === 'Reels / TikTok';
  const isCarousel = fmt === 'Carousel';

  let channel = 'Instagram';
  let contentType = 'Instagram Carousel (4:5)';
  let body = '';

  if (isStory) {
    channel = 'Instagram';
    contentType = 'Instagram Story Series (9:16 · 4 Frame)';
    body = [
      `FRAME 1 (HOOK): ${item.suggestedHook}\n[STIKER IG: Poll "Pernah ngalamin ini juga? (Sering! / Jarang)"]`,
      `FRAME 2 (PERTANYAAN AUDIENS): "${item.rawAudiencePhrase}"\n[STIKER IG: Question Box "Kalau versi kamu gimana?"]`,
      `FRAME 3 (JAWABAN PRAKTIS): ${item.contentAngle}`,
      `FRAME 4 (CTA): ${item.cta}\n[STIKER IG: Link / DM]`,
    ].join('\n\n');
  } else if (isVideo) {
    channel = 'Instagram Reels / TikTok';
    contentType = 'Reels / TikTok Video (30-45s)';
    body = [
      `[HOOK 0-3s]\n${item.suggestedHook}`,
      `[SUARA NYATA AUDIENS]\n"${item.rawAudiencePhrase}"`,
      `[BODY / JAWABAN]\n${item.contentAngle}`,
      `[CTA]\n${item.cta}`,
    ].join('\n\n');
  } else if (isCarousel) {
    channel = 'Instagram';
    contentType = 'Instagram Carousel (4:5)';
    body = [
      `Slide 1 (Cover): ${item.suggestedHook}`,
      `Slide 2 (Pertanyaan yang Sering Muncul): "${item.rawAudiencePhrase}"`,
      `Slide 3 (Akar Masalah): ${item.questionOrPain}`,
      `Slide 4 (Jawaban & Solusi ${brand.brandName}): ${item.contentAngle}`,
      `Slide 5 (CTA): ${item.cta}`,
    ].join('\n\n');
  } else {
    channel = 'SEO Blog';
    contentType = 'Artikel SEO & FAQ';
    body = [
      `Pertanyaan Audiens: ${item.questionOrPain}`,
      `Kalimat Asli Pencarian: "${item.rawAudiencePhrase}"`,
      `Pembuka / Hook:\n${item.suggestedHook}`,
      `Sudut Pandang & Jawaban Lengkap:\n${item.contentAngle}`,
      `CTA Penutup:\n${item.cta}`,
    ].join('\n\n');
  }

  return {
    id: `q_voc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: brand.brandName,
    title: item.title.slice(0, 240),
    agentSource: 'researcher',
    channel,
    contentType,
    body,
    metadataSummary: `Suara Audiens (${item.intentType}) · "${item.rawAudiencePhrase.slice(0, 110)}"`,
    status: 'Draft',
    scheduledFor: getTodayYmd(),
    scheduledTime: '12:00',
    mediaType: isVideo ? 'video' : isCarousel ? 'carousel' : 'image',
    imageAspectRatio: isStory || isVideo ? '9:16' : '4:5',
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function ResearchRadarView({
  activeBrand,
  store,
  queueItems = [],
  performanceReports = [],
  canEdit,
  onUpdatePlaybook,
  onSaveAlgorithmReport,
  onSaveCompetitorReport,
  onSaveAudienceReport,
  onAddQueueItem,
  onJumpToQueue,
  onNotify,
}: ResearchRadarViewProps) {
  const [subTab, setSubTab] = useState<RadarSubTab>('algorithm');
  const [selectedPlatform, setSelectedPlatform] = useState<AlgorithmRadarPlatform>('Instagram');
  const [algoFocusNote, setAlgoFocusNote] = useState('');
  const [algoLoading, setAlgoLoading] = useState(false);

  const [extraCompetitorsInput, setExtraCompetitorsInput] = useState('');
  const [compFocusNote, setCompFocusNote] = useState('');
  const [compLoading, setCompLoading] = useState(false);

  const [audienceFocusTopic, setAudienceFocusTopic] = useState('');
  const [audienceFormatFilter, setAudienceFormatFilter] = useState<'Semua' | AudienceRecommendedFormat>('Semua');
  const [audienceLoading, setAudienceLoading] = useState(false);

  const [newRulePlatform, setNewRulePlatform] = useState<AlgorithmRadarPlatform | 'Semua Platform'>('Instagram');
  const [newRuleText, setNewRuleText] = useState('');

  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [copiedPhrase, setCopiedPhrase] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const language: OutputLanguage = activeBrand.defaultLanguage || 'id';
  const currentAlgoReport = store.algorithmByPlatform[selectedPlatform] ?? null;
  const currentCompReport = store.competitorGapByBrand[activeBrand.id] ?? null;
  const currentAudienceReport = store.audienceVoiceByBrand[activeBrand.id] ?? null;

  const activeRuleStrings = useMemo(
    () => extractActiveAlgorithmRuleStrings(store.playbook),
    [store.playbook]
  );

  const flsrMemorySummary = useMemo(() => {
    const normalizedBrand = activeBrand.brandName.trim().toLowerCase();
    const winningSnippets = buildWinningContentMemorySnippets(
      queueItems,
      activeBrand.brandName
    );
    let winningCount = 0;
    let underperformCount = 0;
    for (const item of queueItems) {
      if (!item.postPerformance) continue;
      if (normalizedBrand && item.brandName.trim().toLowerCase() !== normalizedBrand) continue;
      if (item.postPerformance.status === 'winning') winningCount += 1;
      else if (item.postPerformance.status === 'underperform') underperformCount += 1;
    }
    const brandReports = performanceReports
      .filter(
        (rep) =>
          rep.brandId === activeBrand.id ||
          rep.brandName.trim().toLowerCase() === normalizedBrand
      )
      .slice(0, 2);
    const reportSnippets: PerformanceMemorySnippet[] = brandReports.map((rep) => ({
      title: rep.title,
      mode: rep.mode,
      channel: rep.channel,
      periodLabel: rep.periodLabel,
      metricsSummary: rep.metricsSummary,
      overallHealth: rep.analysis.overallHealth,
      topBottlenecks: rep.analysis.bottlenecks
        .slice(0, 2)
        .map((b) => `${b.metric} (${b.severity}): ${b.diagnosis}`),
      topActions: rep.analysis.priorityActionPlan.slice(0, 2),
    }));
    return {
      snippets: [...winningSnippets, ...reportSnippets].slice(0, 4),
      winningCount,
      underperformCount,
      reportCount: brandReports.length,
    };
  }, [queueItems, performanceReports, activeBrand.id, activeBrand.brandName]);

  const filteredVoiceItems = useMemo(() => {
    if (!currentAudienceReport) return [];
    if (audienceFormatFilter === 'Semua') return currentAudienceReport.voiceItems;
    return currentAudienceReport.voiceItems.filter(
      (item) => item.recommendedFormat === audienceFormatFilter
    );
  }, [currentAudienceReport, audienceFormatFilter]);

  async function handleScanAlgorithm() {
    if (algoLoading) return;
    setAlgoLoading(true);
    setErrorBanner(null);
    try {
      const res = await requestAlgorithmRadar({
        brand: activeBrand,
        platform: selectedPlatform,
        focusNote: algoFocusNote.trim() || undefined,
        language,
      });
      onSaveAlgorithmReport(selectedPlatform, res.data);
      onNotify(
        `Radar Algoritma ${selectedPlatform} selesai dipindai (${res.data.sources.length} sumber web).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memindai Radar Algoritma.';
      setErrorBanner(msg);
      onNotify(msg);
    } finally {
      setAlgoLoading(false);
    }
  }

  async function handleScanCompetitors() {
    if (compLoading) return;
    setCompLoading(true);
    setErrorBanner(null);
    try {
      const customList = extraCompetitorsInput
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6);
      const res = await requestCompetitorGapResearch({
        brand: activeBrand,
        customCompetitors: customList,
        focusNote: compFocusNote.trim() || undefined,
        language,
      });
      onSaveCompetitorReport(activeBrand.id, res.data);
      onNotify(
        `Radar Kompetitor & ${res.data.contentGaps.length} ide celah konten siap untuk ${activeBrand.brandName}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memindai Kompetitor & Celah Konten.';
      setErrorBanner(msg);
      onNotify(msg);
    } finally {
      setCompLoading(false);
    }
  }

  async function handleScanAudience() {
    if (audienceLoading) return;
    setAudienceLoading(true);
    setErrorBanner(null);
    try {
      const res = await requestAudienceVoiceResearch({
        brand: activeBrand,
        focusTopic: audienceFocusTopic.trim() || undefined,
        language,
        performanceMemory:
          flsrMemorySummary.snippets.length > 0 ? flsrMemorySummary.snippets : undefined,
      });
      onSaveAudienceReport(activeBrand.id, res.data);
      setAudienceFormatFilter('Semua');
      onNotify(
        `Riset Suara Audiens selesai (${res.data.voiceItems.length} pertanyaan & hook siap pakai).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memindai Suara Audiens.';
      setErrorBanner(msg);
      onNotify(msg);
    } finally {
      setAudienceLoading(false);
    }
  }

  function handleToggleMasterPlaybook() {
    if (!canEdit) return;
    const next: ActiveAlgorithmPlaybook = {
      ...store.playbook,
      enabled: !store.playbook.enabled,
      updatedAt: new Date().toISOString(),
    };
    onUpdatePlaybook(next);
    onNotify(
      next.enabled
        ? 'Aturan Algoritma Workspace AKTIF — semua agen AI otomatis menyesuaikan.'
        : 'Aturan Algoritma Workspace dijeda sementara.'
    );
  }

  function handleAddSingleRule(platform: AlgorithmRadarPlatform | 'Semua Platform', ruleText: string, sourceDate?: string) {
    if (!canEdit) return;
    const clean = ruleText.trim().slice(0, 220);
    if (!clean) return;
    const exists = store.playbook.rules.some(
      (r) => r.platform === platform && r.rule.toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      onNotify('Aturan ini sudah ada di Playbook Aktif Workspace.');
      return;
    }
    const entry: AlgorithmRuleEntry = {
      id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      platform,
      rule: clean,
      sourceDate: sourceDate || getTodayYmd(),
      active: true,
    };
    const nextRules = [entry, ...store.playbook.rules].slice(0, 20);
    onUpdatePlaybook({
      enabled: true,
      updatedAt: new Date().toISOString(),
      rules: nextRules,
    });
    onNotify(`Aturan ${platform} ditambahkan ke Playbook Aktif Workspace.`);
  }

  function handleApplyAllSuggestedRules(report: AlgorithmRadarOutput) {
    if (!canEdit) return;
    const candidates = report.suggestedActiveRules.filter((r) => r.trim().length > 0);
    if (candidates.length === 0) return;

    const existingKeys = new Set(
      store.playbook.rules.map((r) => `${r.platform}::${r.rule.trim().toLowerCase()}`)
    );
    const additions: AlgorithmRuleEntry[] = [];
    const today = getTodayYmd();
    for (const rule of candidates) {
      const clean = rule.trim().slice(0, 220);
      const key = `${report.platform}::${clean.toLowerCase()}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        additions.push({
          id: `alg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${additions.length}`,
          platform: report.platform,
          rule: clean,
          sourceDate: today,
          active: true,
        });
      }
    }

    if (additions.length === 0) {
      onNotify(`Semua rekomendasi aturan ${report.platform} sudah aktif di Workspace.`);
      return;
    }

    const nextRules = [...additions, ...store.playbook.rules].slice(0, 20);
    onUpdatePlaybook({
      enabled: true,
      updatedAt: new Date().toISOString(),
      rules: nextRules,
    });
    onNotify(
      `${additions.length} aturan algoritma ${report.platform} diaktifkan untuk seluruh agen AI Workspace.`
    );
  }

  function handleToggleRule(ruleId: string) {
    if (!canEdit) return;
    const nextRules = store.playbook.rules.map((r) =>
      r.id === ruleId ? { ...r, active: !r.active } : r
    );
    onUpdatePlaybook({
      ...store.playbook,
      updatedAt: new Date().toISOString(),
      rules: nextRules,
    });
  }

  function handleDeleteRule(ruleId: string) {
    if (!canEdit) return;
    const nextRules = store.playbook.rules.filter((r) => r.id !== ruleId);
    onUpdatePlaybook({
      ...store.playbook,
      updatedAt: new Date().toISOString(),
      rules: nextRules,
    });
  }

  function handleAddManualRule(e: React.FormEvent) {
    e.preventDefault();
    if (!newRuleText.trim()) return;
    handleAddSingleRule(newRulePlatform, newRuleText.trim(), getTodayYmd());
    setNewRuleText('');
  }

  function handleSendGapToQueue(idea: CompetitorGapIdea, key: string) {
    if (!canEdit) return;
    const queueItem = buildQueueItemFromCompetitorGap(activeBrand, idea);
    onAddQueueItem(queueItem);
    setSentIds((prev) => ({ ...prev, [key]: true }));
    onNotify(`Ide celah "${idea.title}" masuk ke Content Queue sebagai Draft.`);
  }

  function handleSendVoiceToQueue(item: AudienceVoiceItem, key: string) {
    if (!canEdit) return;
    const queueItem = buildQueueItemFromAudienceVoice(activeBrand, item);
    onAddQueueItem(queueItem);
    setSentIds((prev) => ({ ...prev, [key]: true }));
    onNotify(`Ide suara audiens "${item.title}" masuk ke Content Queue sebagai Draft.`);
  }

  function handleCopyPhrase(phrase: string) {
    navigator.clipboard?.writeText(phrase).catch(() => {});
    setCopiedPhrase(phrase);
    window.setTimeout(() => setCopiedPhrase((cur) => (cur === phrase ? null : cur)), 1600);
  }

  return (
    <div className="space-y-5">
      {/* Top Intelligence Header */}
      <section className="bg-[#162A47] text-white rounded-2xl p-5 sm:p-6 border border-[#243E63]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F59E3F] uppercase tracking-wider">
              <Radar className="w-4 h-4" />
              <span>Riset &amp; Radar Intelijen Live-Web</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Pantau Algoritma, Celah Kompetitor &amp; Suara Nyata Audiens
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Riset langsung ke web untuk <strong className="text-white">{activeBrand.brandName}</strong>.
              Aturan algoritma yang Anda aktifkan di sini otomatis ikut membimbing AI di Campaign Studio,
              Kalender 30 Hari, Story Harian AI, Rapikan Caption IG, dan Guardrail — tanpa mengubah alur kerja harian Anda.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            <div className="flex items-center gap-3 bg-[#1E385D] border border-[#325484] rounded-xl px-3.5 py-2.5">
              <div>
                <div className="text-[11px] text-slate-300 font-medium">
                  Playbook Algoritma AI
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-white">
                  {store.playbook.enabled ? (
                    <span className="text-[#5EEAD4]">
                      {activeRuleStrings.length} Aturan Aktif
                    </span>
                  ) : (
                    <span className="text-slate-400">Dijeda</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={!canEdit}
                onClick={handleToggleMasterPlaybook}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  store.playbook.enabled
                    ? 'bg-[#1A7A62] hover:bg-[#14634F] text-white'
                    : 'bg-[#334155] hover:bg-[#475569] text-slate-200'
                }`}
              >
                {store.playbook.enabled ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          </div>
        </div>

        {/* 3 Segmented Sub-Tabs */}
        <div className="mt-5 pt-4 border-t border-[#243E63] flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'algorithm' as RadarSubTab,
                label: 'Radar Algoritma Platform',
                icon: TrendingUp,
              },
              {
                id: 'competitor' as RadarSubTab,
                label: 'Kompetitor & Celah Konten',
                icon: Target,
              },
              {
                id: 'audience' as RadarSubTab,
                label: 'Tren & Suara Audiens',
                icon: MessageSquareQuote,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubTab(tab.id);
                  setErrorBanner(null);
                }}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#E87D1E] text-white'
                    : 'bg-[#1E385D] text-slate-200 hover:bg-[#274775] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {errorBanner && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-xl px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 1: RADAR ALGORITMA PLATFORM + ACTIVE PLAYBOOK SIDEBAR       */}
      {/* =================================================================== */}
      {subTab === 'algorithm' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols: Platform Scanner & Verified Report */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#162A47]">
                    Pilih Platform &amp; Pindai Perubahan Algoritma
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Memisahkan pengumuman resmi platform, pola observasi kreator, dan mitos yang sudah tidak berlaku.
                  </p>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#64748B] whitespace-nowrap">
                  2 Kredit / Scan
                </span>
              </div>

              {/* Platform Selector */}
              <div className="flex flex-wrap gap-2">
                {ALGORITHM_RADAR_PLATFORMS.map((platform) => {
                  const isSelected = selectedPlatform === platform;
                  const hasSaved = Boolean(store.algorithmByPlatform[platform]);
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => setSelectedPlatform(platform)}
                      className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#162A47] text-white border-[#162A47]'
                          : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:border-[#E87D1E]'
                      }`}
                    >
                      <span>{platform}</span>
                      {hasSaved && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isSelected ? 'bg-[#5EEAD4]' : 'bg-[#1A7A62]'
                          }`}
                          title="Sudah ada hasil pindaian tersimpan"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Focus Input + Scan CTA */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={algoFocusNote}
                  onChange={(e) => setAlgoFocusNote(e.target.value)}
                  placeholder={`Fokus opsional (mis. jangkauan Carousel, Reels non-follower, atau pengaruh hashtag di ${selectedPlatform})...`}
                  className="flex-1 h-10 px-3.5 text-xs sm:text-sm bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#E87D1E]"
                />
                <button
                  type="button"
                  onClick={handleScanAlgorithm}
                  disabled={algoLoading}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#E87D1E] hover:bg-[#D16D14] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {algoLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memindai Web...</span>
                    </>
                  ) : (
                    <>
                      <Radar className="w-4 h-4" />
                      <span>Scan Update {selectedPlatform}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Loading Skeleton */}
            {algoLoading && (
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4 animate-pulse">
                <div className="h-4 w-48 bg-[#EFE9DF] rounded" />
                <div className="h-16 w-full bg-[#FAF6F0] rounded-xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="h-28 bg-[#FAF6F0] rounded-xl" />
                  <div className="h-28 bg-[#FAF6F0] rounded-xl" />
                </div>
                <div className="h-24 bg-[#FAF6F0] rounded-xl" />
              </div>
            )}

            {/* Empty State */}
            {!algoLoading && !currentAlgoReport && (
              <div className="bg-white border border-dashed border-[#D8CFC3] rounded-2xl p-8 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-[#E87D1E] flex items-center justify-center mx-auto">
                  <Radar className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="font-display text-base font-bold text-[#162A47]">
                    Belum Ada Pindaian Algoritma {selectedPlatform}
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Klik tombol scan untuk menarik ringkasan perubahan algoritma terbaru dari Google Search,
                    dampak spesifik ke <strong>{activeBrand.brandName}</strong>, dan aturan siap aktifkan ke seluruh agen AI.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleScanAlgorithm}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F59E3F]" />
                  <span>Mulai Scan Algoritma {selectedPlatform}</span>
                </button>
              </div>
            )}

            {/* Populated Algorithm Radar Report */}
            {!algoLoading && currentAlgoReport && (
              <div className="space-y-4">
                {/* Summary & One-Click Apply Bar */}
                <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F0EAE1]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[#162A47]">
                          Ringkasan Algoritma {currentAlgoReport.platform}
                        </h3>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] text-[#475569]">
                          {currentAlgoReport.timeframeLabel}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[#64748B] mt-0.5">
                        Dipindai: {formatScannedTime(currentAlgoReport.scannedAt)} ·{' '}
                        {currentAlgoReport.groundingUsed
                          ? `Riset Web Langsung (${currentAlgoReport.sources.length} sumber)`
                          : 'Sintesis Fundamental Platform'}
                      </p>
                    </div>
                    {canEdit && currentAlgoReport.suggestedActiveRules.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleApplyAllSuggestedRules(currentAlgoReport)}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1A7A62] hover:bg-[#14634F] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          Aktifkan {currentAlgoReport.suggestedActiveRules.length} Aturan ke Workspace
                        </span>
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-[#1E293B] leading-relaxed">
                    {currentAlgoReport.executiveSummary}
                  </p>

                  {/* Boosted vs Declining 2-Column Matrix */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                    <div className="bg-[#F4FBF8] border border-[#CBE7DD] rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#14634F] uppercase tracking-wide">
                        <ArrowUpRight className="w-4 h-4" />
                        <span>Sinyal yang Sedang Naik</span>
                      </div>
                      <ul className="space-y-1.5">
                        {currentAlgoReport.boostedSignals.map((sig, idx) => (
                          <li key={idx} className="text-xs text-[#1E293B] flex items-start gap-2 leading-relaxed">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62] shrink-0 mt-0.5" />
                            <span>{sig}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#FEF7F7] border border-[#F8D0D0] rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#B91C1C] uppercase tracking-wide">
                        <ArrowDownRight className="w-4 h-4" />
                        <span>Taktik yang Menurun / Hindari</span>
                      </div>
                      <ul className="space-y-1.5">
                        {currentAlgoReport.decliningSignals.map((sig, idx) => (
                          <li key={idx} className="text-xs text-[#1E293B] flex items-start gap-2 leading-relaxed">
                            <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
                            <span>{sig}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Verified Changes & Debunked Myths */}
                <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-3.5">
                  <h3 className="font-display text-sm font-bold text-[#162A47] uppercase tracking-wider">
                    Detail Perubahan, Observasi &amp; Mitos ({currentAlgoReport.changes.length})
                  </h3>
                  <div className="divide-y divide-[#F0EAE1]">
                    {currentAlgoReport.changes.map((chg, idx) => {
                      const statusMeta = getStatusMeta(chg.status);
                      const dirMeta = getDirectionMeta(chg.signalDirection);
                      const DirIcon = dirMeta.icon;
                      return (
                        <div key={idx} className="py-4 first:pt-1 last:pb-0 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${dirMeta.className}`}
                              >
                                <DirIcon className="w-3.5 h-3.5" />
                                <span>{dirMeta.label}</span>
                              </span>
                              <span className="font-mono text-[11px] text-[#64748B]">
                                {chg.effectivePeriod}
                              </span>
                            </div>
                            {chg.sourceLabel && (
                              <span className="text-[11px] text-[#64748B]">
                                Sumber: {chg.sourceLabel}
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-[#162A47]">{chg.title}</h4>
                          <p className="text-xs text-[#334155] leading-relaxed">{chg.summary}</p>

                          <div className="bg-[#FAF6F0] border border-[#ECE4D8] rounded-xl p-3 space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#162A47]">
                              Dampak untuk {activeBrand.brandName}:
                            </div>
                            <p className="text-xs text-[#475569] leading-relaxed">
                              {chg.brandImpact}
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                            <p className="text-xs text-[#14634F] font-medium">
                              <strong className="font-semibold">Aturan Aksi:</strong> {chg.actionRule}
                            </p>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAddSingleRule(
                                    currentAlgoReport.platform,
                                    chg.actionRule,
                                    chg.effectivePeriod
                                  )
                                }
                                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#FAF6F0] hover:bg-[#162A47] text-[#162A47] hover:text-white border border-[#DDD4C7] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Jadikan Aturan Aktif</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Brand-Specific Adjustments + Web Sources */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2.5">
                    <h4 className="font-display text-xs font-bold text-[#162A47] uppercase tracking-wider">
                      Checklist Penyesuaian · {activeBrand.brandName}
                    </h4>
                    <ul className="space-y-2">
                      {currentAlgoReport.brandSpecificAdjustments.map((adj, idx) => (
                        <li key={idx} className="text-xs text-[#334155] flex items-start gap-2 leading-relaxed">
                          <span className="font-mono text-[11px] font-bold text-[#E87D1E] shrink-0">
                            0{idx + 1}
                          </span>
                          <span>{adj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47] uppercase tracking-wider">
                      <Globe className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Referensi Web Terverifikasi ({currentAlgoReport.sources.length})</span>
                    </div>
                    {currentAlgoReport.sources.length === 0 ? (
                      <p className="text-xs text-[#64748B]">
                        Pindaian ini menggunakan sintesis prinsip platform terbaru. Klik Scan ulang untuk mencoba pencarian web baru.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {currentAlgoReport.sources.map((src, idx) => (
                          <li key={idx}>
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-start gap-1.5 text-xs text-[#1D4ED8] hover:underline leading-snug"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{src.title || src.uri}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right 4 cols: Active Workspace Algorithm Playbook (Closed-Loop Control) */}
          <aside className="xl:col-span-4 bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 space-y-4 xl:sticky xl:top-20">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F0EAE1]">
              <div>
                <h3 className="font-display text-sm font-bold text-[#162A47]">
                  Aturan Algoritma Aktif Workspace
                </h3>
                <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
                  Otomatis disuntikkan ke prompt AI saat Anda generate Campaign, Kalender 30 Hari, Story Harian, Caption IG, &amp; Guardrail.
                </p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-[#1A7A62] shrink-0">
                {activeRuleStrings.length}/{store.playbook.rules.length}
              </span>
            </div>

            {store.playbook.rules.length === 0 ? (
              <div className="bg-[#FAF6F0] border border-dashed border-[#DDD4C7] rounded-xl p-4 text-center space-y-1.5">
                <p className="text-xs font-semibold text-[#162A47]">
                  Belum ada aturan algoritma aktif
                </p>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  Scan platform di sebelah kiri lalu klik <strong>&quot;Aktifkan Aturan ke Workspace&quot;</strong>, atau tambahkan aturan manual Anda di bawah.
                </p>
              </div>
            ) : (
              <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {store.playbook.rules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`rounded-xl border p-2.5 flex items-start gap-2.5 transition-colors ${
                      rule.active && store.playbook.enabled
                        ? 'bg-[#FAF6F0] border-[#DDD4C7]'
                        : 'bg-slate-50 border-slate-200 opacity-65'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={rule.active}
                      disabled={!canEdit}
                      onChange={() => handleToggleRule(rule.id)}
                      aria-label={`Aktifkan aturan ${rule.platform}`}
                      className="mt-0.5 rounded border-[#CBD5E1] text-[#1A7A62] focus:ring-[#1A7A62]"
                    />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#C65F0E]">
                          {rule.platform}
                        </span>
                        {rule.sourceDate && (
                          <span className="font-mono text-[10px] text-[#94A3B8]">
                            {rule.sourceDate}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#162A47] leading-snug">{rule.rule}</p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(rule.id)}
                        aria-label="Hapus aturan"
                        className="p-1 text-[#94A3B8] hover:text-[#B91C1C] transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {/* Manual Rule Input */}
            {canEdit && (
              <form onSubmit={handleAddManualRule} className="pt-3 border-t border-[#F0EAE1] space-y-2">
                <div className="text-[11px] font-semibold text-[#162A47]">
                  Tambah Aturan Manual / Temuan Lapangan
                </div>
                <select
                  value={newRulePlatform}
                  onChange={(e) =>
                    setNewRulePlatform(e.target.value as AlgorithmRadarPlatform | 'Semua Platform')
                  }
                  className="w-full h-8 px-2.5 text-xs bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg text-[#162A47] focus:outline-none focus:border-[#E87D1E]"
                >
                  <option value="Semua Platform">Semua Platform</option>
                  {ALGORITHM_RADAR_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newRuleText}
                    onChange={(e) => setNewRuleText(e.target.value)}
                    placeholder="Contoh: Tutup slide terakhir dengan ajakan DM/Save..."
                    className="flex-1 h-9 px-3 text-xs bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#E87D1E]"
                  />
                  <button
                    type="submit"
                    disabled={!newRuleText.trim()}
                    className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              </form>
            )}
          </aside>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: RADAR KOMPETITOR & CELAH KONTEN                          */}
      {/* =================================================================== */}
      {subTab === 'competitor' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#162A47]">
                  Radar Kompetitor &amp; Celah Konten · {activeBrand.brandName}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Membaca daftar kompetitor dari Brand Brain lalu mencari topik yang belum digarap kompetitor agar konten Anda langsung menonjol.
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#64748B] whitespace-nowrap">
                2 Kredit / Scan
              </span>
            </div>

            {activeBrand.competitors.length > 0 && (
              <div className="text-xs text-[#475569] bg-[#FAF6F0] border border-[#ECE4D8] rounded-xl px-3.5 py-2.5">
                <strong className="text-[#162A47]">Kompetitor dari Brand Brain:</strong>{' '}
                {activeBrand.competitors.join(' · ')}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={extraCompetitorsInput}
                onChange={(e) => setExtraCompetitorsInput(e.target.value)}
                placeholder="Tambah kompetitor / akun pembanding ekstra (pisahkan koma)..."
                className="h-10 px-3.5 text-xs sm:text-sm bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#E87D1E]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={compFocusNote}
                  onChange={(e) => setCompFocusNote(e.target.value)}
                  placeholder="Fokus opsional (mis. konten edukasi kelas pemula, promo Ramadan)..."
                  className="flex-1 h-10 px-3.5 text-xs sm:text-sm bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#E87D1E]"
                />
                <button
                  type="button"
                  onClick={handleScanCompetitors}
                  disabled={compLoading}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#E87D1E] hover:bg-[#D16D14] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {compLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memindai...</span>
                    </>
                  ) : (
                    <>
                      <Target className="w-4 h-4" />
                      <span>Scan Celah Konten</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {compLoading && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-3 animate-pulse">
              <div className="h-4 w-56 bg-[#EFE9DF] rounded" />
              <div className="h-24 bg-[#FAF6F0] rounded-xl" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="h-36 bg-[#FAF6F0] rounded-xl" />
                <div className="h-36 bg-[#FAF6F0] rounded-xl" />
              </div>
            </div>
          )}

          {!compLoading && !currentCompReport && (
            <div className="bg-white border border-dashed border-[#D8CFC3] rounded-2xl p-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-[#E87D1E] flex items-center justify-center mx-auto">
                <Target className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-display text-base font-bold text-[#162A47]">
                  Belum Ada Peta Kompetitor untuk {activeBrand.brandName}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Jalankan scan untuk memetakan format dominan kompetitor, kelemahan mereka, dan 5–6 ide celah konten siap klik ke Content Queue.
                </p>
              </div>
              <button
                type="button"
                onClick={handleScanCompetitors}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F59E3F]" />
                <span>Scan Kompetitor Sekarang</span>
              </button>
            </div>
          )}

          {!compLoading && currentCompReport && (
            <div className="space-y-4">
              {/* Overview & Competitor Table */}
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EAE1]">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#162A47]">
                      Peta Persaingan Konten · {currentCompReport.brandName}
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      Dipindai: {formatScannedTime(currentCompReport.scannedAt)} ·{' '}
                      {currentCompReport.competitorsAnalyzed.length} pembanding ·{' '}
                      {currentCompReport.sources.length} sumber web
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onJumpToQueue}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FAF6F0] hover:bg-[#EFE7DC] border border-[#DDD4C7] text-xs font-semibold text-[#162A47]"
                  >
                    <span>Buka Content Queue</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {currentCompReport.marketOverview}
                </p>

                {/* Competitor Patterns Table */}
                <div className="overflow-x-auto border border-[#ECE4D8] rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF6F0] border-b border-[#ECE4D8] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                        <th className="py-2.5 px-3.5">Kompetitor / Pembanding</th>
                        <th className="py-2.5 px-3.5">Format Dominan</th>
                        <th className="py-2.5 px-3.5">Angle Utama</th>
                        <th className="py-2.5 px-3.5">Celah &amp; Blindspot</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAE1] text-xs">
                      {currentCompReport.competitorPatterns.map((pat, idx) => (
                        <tr key={idx} className="hover:bg-[#FDFBF8] align-top">
                          <td className="py-3 px-3.5 font-bold text-[#162A47] whitespace-nowrap">
                            {pat.competitor}
                          </td>
                          <td className="py-3 px-3.5 text-[#334155]">
                            {pat.dominantFormats.join(', ')}
                          </td>
                          <td className="py-3 px-3.5 text-[#334155]">
                            {pat.mainAngles.join(' · ')}
                          </td>
                          <td className="py-3 px-3.5 text-[#C65F0E] font-medium leading-relaxed">
                            {pat.weaknessOrBlindspot}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Content Gap Cards with 1-Click Send to Queue */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#162A47] uppercase tracking-wider">
                  Ide Celah Konten Siap Eksekusi ({currentCompReport.contentGaps.length})
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {currentCompReport.contentGaps.map((idea, idx) => {
                    const sendKey = `gap_${currentCompReport.scannedAt}_${idx}`;
                    const isSent = Boolean(sentIds[sendKey]);
                    return (
                      <article
                        key={sendKey}
                        className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#1A7A62]">
                              {idea.channel} · {idea.contentType}
                            </span>
                            <span className="font-mono text-[#94A3B8]">GAP #0{idx + 1}</span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[#162A47] leading-snug">
                            {idea.title}
                          </h4>
                          <p className="text-xs text-[#C65F0E] bg-[#FFF7ED] border border-[#FED7AA] rounded-lg px-3 py-2 leading-relaxed">
                            <strong>Kenapa kompetitor melewatkan ini:</strong> {idea.whyCompetitorsMissIt}
                          </p>
                          <div className="text-xs text-[#1E293B] space-y-1">
                            <div className="font-semibold text-[#162A47]">Hook Pembuka:</div>
                            <p className="italic text-[#334155]">&ldquo;{idea.hook}&rdquo;</p>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wide">
                              Kerangka Poin / Slide
                            </div>
                            <ul className="space-y-1">
                              {idea.outlinePoints.map((pt, pIdx) => (
                                <li key={pIdx} className="text-xs text-[#334155] flex items-start gap-2">
                                  <span className="font-mono text-[10px] font-bold text-[#1A7A62] mt-0.5">
                                    {pIdx + 1}.
                                  </span>
                                  <span>{pt}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F0EAE1] flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#64748B] truncate">
                            CTA: {idea.cta}
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleSendGapToQueue(idea, sendKey)}
                              disabled={isSent}
                              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                isSent
                                  ? 'bg-[#EEF7F4] text-[#14634F] border border-[#B6DDD2]'
                                  : 'bg-[#162A47] hover:bg-[#E87D1E] text-white'
                              }`}
                            >
                              {isSent ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Masuk Queue</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Kirim ke Content Queue</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {currentCompReport.sources.length > 0 && (
                <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47] uppercase tracking-wider">
                    <Globe className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Sumber Riset Web ({currentCompReport.sources.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {currentCompReport.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#1D4ED8] hover:underline"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="max-w-[260px] truncate">{src.title || src.uri}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: TREN & SUARA AUDIENS                                     */}
      {/* =================================================================== */}
      {subTab === 'audience' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#162A47]">
                  Tren &amp; Suara Nyata Audiens · {activeBrand.brandName}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Menggali pertanyaan, keluhan, dan kalimat asli yang sering dicari audiens di niche <strong>{activeBrand.industryNiche}</strong>.
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#64748B] whitespace-nowrap">
                2 Kredit / Scan
              </span>
            </div>

            {flsrMemorySummary.snippets.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-[#EEF7F4] border border-[#B6DDD2] text-xs text-[#14634F]">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <strong>Feedback Loop FLSR Aktif:</strong> AI otomatis mempelajari{' '}
                  {[
                    flsrMemorySummary.winningCount > 0
                      ? `${flsrMemorySummary.winningCount} Winning Content`
                      : '',
                    flsrMemorySummary.underperformCount > 0
                      ? `${flsrMemorySummary.underperformCount} Underperform`
                      : '',
                    flsrMemorySummary.reportCount > 0
                      ? `${flsrMemorySummary.reportCount} laporan audit`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}{' '}
                  brand ini saat meriset hook &amp; sudut konten baru.
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={audienceFocusTopic}
                onChange={(e) => setAudienceFocusTopic(e.target.value)}
                placeholder={`Topik fokus opsional (kosongkan untuk riset otomatis niche "${activeBrand.industryNiche}")...`}
                className="flex-1 h-10 px-3.5 text-xs sm:text-sm bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#E87D1E]"
              />
              <button
                type="button"
                onClick={handleScanAudience}
                disabled={audienceLoading}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#E87D1E] hover:bg-[#D16D14] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {audienceLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menggali Suara Audiens...</span>
                  </>
                ) : (
                  <>
                    <MessageSquareQuote className="w-4 h-4" />
                    <span>Riset Suara Audiens</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {audienceLoading && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-3 animate-pulse">
              <div className="h-4 w-52 bg-[#EFE9DF] rounded" />
              <div className="h-20 bg-[#FAF6F0] rounded-xl" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="h-32 bg-[#FAF6F0] rounded-xl" />
                <div className="h-32 bg-[#FAF6F0] rounded-xl" />
              </div>
            </div>
          )}

          {!audienceLoading && !currentAudienceReport && (
            <div className="bg-white border border-dashed border-[#D8CFC3] rounded-2xl p-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-[#1A7A62] flex items-center justify-center mx-auto">
                <MessageSquareQuote className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-display text-base font-bold text-[#162A47]">
                  Belum Ada Riset Suara Audiens untuk {activeBrand.brandName}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Temukan kalimat asli yang audiens ketik di kolom pencarian &amp; komentar, lalu ubah langsung menjadi ide Carousel, Reels, IG Story Q&amp;A, atau Artikel SEO.
                </p>
              </div>
              <button
                type="button"
                onClick={handleScanAudience}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F59E3F]" />
                <span>Mulai Riset Suara Audiens</span>
              </button>
            </div>
          )}

          {!audienceLoading && currentAudienceReport && (
            <div className="space-y-4">
              {/* Summary + Rising Topics + Exact Vocabulary */}
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EAE1]">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#162A47]">
                      Suara Audiens · {currentAudienceReport.focusTopic}
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      Dipindai: {formatScannedTime(currentAudienceReport.scannedAt)} ·{' '}
                      {currentAudienceReport.voiceItems.length} temuan ·{' '}
                      {currentAudienceReport.sources.length} sumber web
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onJumpToQueue}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FAF6F0] hover:bg-[#EFE7DC] border border-[#DDD4C7] text-xs font-semibold text-[#162A47]"
                  >
                    <span>Buka Content Queue</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {currentAudienceReport.executiveSummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#FAF6F0] border border-[#ECE4D8] rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-[#162A47] uppercase tracking-wider">
                      Topik &amp; Pencarian yang Sedang Naik
                    </div>
                    <ul className="space-y-1.5">
                      {currentAudienceReport.risingTopics.map((topic, idx) => (
                        <li key={idx} className="text-xs text-[#334155] flex items-start gap-2">
                          <TrendingUp className="w-3.5 h-3.5 text-[#1A7A62] shrink-0 mt-0.5" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#FAF6F0] border border-[#ECE4D8] rounded-xl p-4 space-y-2">
                    <div className="text-xs font-bold text-[#162A47] uppercase tracking-wider">
                      Bahasa Asli Audiens (Klik untuk Salin ke Hook)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentAudienceReport.exactVocabulary.map((phrase, idx) => {
                        const isCopied = copiedPhrase === phrase;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleCopyPhrase(phrase)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#162A47] hover:text-white border border-[#DDD4C7] text-xs text-[#162A47] transition-colors"
                          >
                            <span>&ldquo;{phrase}&rdquo;</span>
                            {isCopied ? (
                              <Check className="w-3 h-3 text-[#1A7A62]" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-60" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Format Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#162A47] uppercase tracking-wider">
                  Pertanyaan Audiens → Ide Konten ({filteredVoiceItems.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(['Semua', 'Carousel', 'Reels / TikTok', 'IG Story Q&A', 'Artikel SEO'] as const).map(
                    (fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setAudienceFormatFilter(fmt)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                          audienceFormatFilter === fmt
                            ? 'bg-[#162A47] text-white border-[#162A47]'
                            : 'bg-white text-[#475569] border-[#DDD4C7] hover:border-[#162A47]'
                        }`}
                      >
                        {fmt}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Voice Items Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredVoiceItems.map((item, idx) => {
                  const sendKey = `voc_${currentAudienceReport.scannedAt}_${idx}_${item.title}`;
                  const isSent = Boolean(sentIds[sendKey]);
                  return (
                    <article
                      key={sendKey}
                      className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#1A7A62]">
                            {item.recommendedFormat}
                          </span>
                          <span className="font-mono text-[#64748B] uppercase">
                            {item.intentType}
                          </span>
                        </div>

                        <div className="bg-[#FAF6F0] border border-[#ECE4D8] rounded-xl px-3.5 py-2.5 text-xs text-[#162A47] italic leading-relaxed">
                          &ldquo;{item.rawAudiencePhrase}&rdquo;
                        </div>

                        <h4 className="font-display text-base font-bold text-[#162A47] leading-snug">
                          {item.title}
                        </h4>

                        <p className="text-xs text-[#334155] leading-relaxed">
                          <strong className="text-[#162A47]">Hook:</strong> {item.suggestedHook}
                        </p>

                        <p className="text-xs text-[#475569] leading-relaxed">
                          {item.contentAngle}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#F0EAE1] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#64748B] truncate">
                          CTA: {item.cta}
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleSendVoiceToQueue(item, sendKey)}
                            disabled={isSent}
                            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isSent
                                ? 'bg-[#EEF7F4] text-[#14634F] border border-[#B6DDD2]'
                                : 'bg-[#162A47] hover:bg-[#E87D1E] text-white'
                            }`}
                          >
                            {isSent ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Masuk Queue</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" />
                                <span>Kirim ke Content Queue</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {currentAudienceReport.sources.length > 0 && (
                <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47] uppercase tracking-wider">
                    <Globe className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Sumber Riset Web ({currentAudienceReport.sources.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {currentAudienceReport.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#1D4ED8] hover:underline"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="max-w-[260px] truncate">{src.title || src.uri}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
