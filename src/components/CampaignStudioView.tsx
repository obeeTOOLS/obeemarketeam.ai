import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Play,
  PlusCircle,
  RotateCw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  requestAgentRevision,
  requestContentCopy,
  requestMarketResearch,
  requestOrchestratorBrief,
  requestPerformanceAds,
  requestSeoArticle,
  subscribeApiRetryStatus,
  type ApiRetryStatus,
} from '../lib/apiClient';
import {
  buildQueueItemFromEmail,
  buildQueueItemFromGoogleAd,
  buildQueueItemFromLandingPage,
  buildQueueItemFromMetaAd,
  buildQueueItemFromSeo,
  buildQueueItemFromSocial,
  buildQueueItemFromVoiceOfCustomer,
  exportCampaignKitToMarkdown,
  exportJsonFile,
} from '../lib/exporters';
import { buildBusinessMachineMicroToolDeepLink } from '../lib/businessMachineBridge';
import {
  buildWinningContentMemorySnippets,
  CAMPAIGN_CHANNEL_PRESETS,
  DEFAULT_CAMPAIGN_CHANNEL_MIX,
  getCampaignChannelMixTotalPosts,
  isCommunityBrand,
  isPersonalBrand,
  sanitizeCampaignChannelMix,
  type AdObjective,
  type AgentKey,
  type BrandBrain,
  type CampaignChannelMix,
  type CampaignChannelPresetOption,
  type CampaignKit,
  type ContentEvidenceAngle,
  type ContentQueueItem,
  type ContentStrategyOutput,
  type CopywriterAbHookOption,
  type MarketResearchOutput,
  type OrchestratorBrief,
  type OutputLanguage,
  type PerformanceAdsOutput,
  type PerformanceMemorySnippet,
  type PerformanceReportRecord,
  type SeoContentOutput,
  type SocialPostItem,
  type StepStatus,
} from '../shared/marketingTypes';
import { ContentEvidencePackCard } from './ContentGroundingPanels';
import { RefineBar } from './RefineBar';

interface CampaignStudioViewProps {
  activeBrand: BrandBrain;
  campaigns: CampaignKit[];
  queueItems?: ContentQueueItem[];
  performanceReports?: PerformanceReportRecord[];
  activeCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
  onUpsertCampaign: (kit: CampaignKit) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
}

type ResultTab = 'brief' | 'research' | 'copy' | 'ads' | 'seo';

const SAMPLE_GOALS = [
  'Launch promo akhir tahun diskon 35% + bonus travel kit untuk pembeli pertama',
  'Kampanye edukasi 14 hari untuk membangun leads webinar gratis Q1',
  'Flash sale gajian 72 jam khusus bundling hemat untuk repeat customer',
];

const PERSONAL_SAMPLE_GOALS = [
  'Seri konten 7 hari cerita di balik layar proyek kreatif terbaru + pelajaran praktis untuk pemilik bisnis',
  'Membangun otoritas founder lewat opini tren visual branding & kolaborasi UMKM tanpa hard-selling',
  'Cerita perjalanan membangun tim kreatif dan undangan diskusi / kolaborasi proyek bersama komunitas',
];

const COMMUNITY_SAMPLE_GOALS = [
  'Publikasi agenda workshop & temu pelaku ekonomi kreatif daerah agar partisipasi anggota dan publik meningkat',
  'Open call kolaborasi & rekrutmen anggota/relawan baru untuk program pemberdayaan kreatif kuartal ini',
  'Seri sorotan karya pelaku lokal & rekap dampak kegiatan komunitas untuk membangun kebanggaan ekosistem',
];

function parseReferenceUrls(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

export function CampaignStudioView({
  activeBrand,
  campaigns,
  queueItems = [],
  performanceReports = [],
  activeCampaignId,
  onSelectCampaign,
  onUpsertCampaign,
  onAddQueueItems,
  onNotify,
}: CampaignStudioViewProps) {
  const [isComposingNew, setIsComposingNew] = useState(false);
  const [showGoalGuide, setShowGoalGuide] = useState(false);
  const goalInputRef = useRef<HTMLTextAreaElement | null>(null);

  const activeKit = isComposingNew
    ? null
    : (campaigns.find((c) => c.id === activeCampaignId) ?? campaigns[0] ?? null);

  const [goal, setGoal] = useState(activeKit?.goal ?? SAMPLE_GOALS[0]);
  const [adObjective, setAdObjective] = useState<AdObjective>(activeKit?.adObjective ?? 'Sales');
  const [language, setLanguage] = useState<OutputLanguage>(
    activeKit?.language ?? activeBrand.defaultLanguage
  );
  const [useSearchGrounding, setUseSearchGrounding] = useState(true);
  const [includeSeo, setIncludeSeo] = useState(false);
  const [marketRegion, setMarketRegion] = useState(
    activeKit?.marketResearch?.marketRegion || (activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia')
  );
  const [referenceUrlsText, setReferenceUrlsText] = useState(
    activeKit?.marketResearch?.referenceUrls?.join(', ') || ''
  );
  const [includeDataComparison, setIncludeDataComparison] = useState(false);
  const [evidenceAngle, setEvidenceAngle] = useState<ContentEvidenceAngle>('balanced');
  const [usePerformanceMemory, setUsePerformanceMemory] = useState(true);
  const [includeAbHooks, setIncludeAbHooks] = useState(true);
  const [channelMix, setChannelMix] = useState<CampaignChannelMix>(() =>
    activeKit?.channelMix
      ? sanitizeCampaignChannelMix(activeKit.channelMix, DEFAULT_CAMPAIGN_CHANNEL_MIX)
      : { ...DEFAULT_CAMPAIGN_CHANNEL_MIX }
  );

  const totalSelectedSocialPosts = getCampaignChannelMixTotalPosts(channelMix);

  function handleSelectChannelPreset(preset: CampaignChannelPresetOption) {
    setChannelMix({
      preset: preset.id,
      ...preset.mix,
    });
  }

  function handleAdjustSocialQuota(
    field:
      | 'instagramCarousel'
      | 'instagramStory'
      | 'instagramReels'
      | 'tiktokVideo'
      | 'linkedinAuthority',
    delta: number
  ) {
    setChannelMix((prev) => {
      const maxPerField = field === 'linkedinAuthority' || field === 'instagramStory' ? 6 : 8;
      const nextVal = Math.max(0, Math.min(maxPerField, (prev[field] ?? 0) + delta));
      if (nextVal === prev[field]) return prev;
      const candidate: CampaignChannelMix = {
        ...prev,
        preset: 'custom',
        [field]: nextVal,
      };
      const nextTotal = getCampaignChannelMixTotalPosts(candidate);
      if (nextTotal < 1 || nextTotal > 10) return prev;
      return candidate;
    });
  }

  function handleAdjustEmailQuota(delta: number) {
    setChannelMix((prev) => {
      const nextVal = Math.max(0, Math.min(3, prev.emailSequenceCount + delta));
      if (nextVal === prev.emailSequenceCount) return prev;
      return {
        ...prev,
        preset: 'custom',
        emailSequenceCount: nextVal,
      };
    });
  }

  const [isPipelineRunning, setIsPipelineRunning] = useState(false);
  const [stepStatuses, setStepStatuses] = useState<Record<ResultTab, StepStatus>>({
    brief: 'idle',
    research: 'idle',
    copy: 'idle',
    ads: 'idle',
    seo: 'idle',
  });
  const [stepErrors, setStepErrors] = useState<Partial<Record<ResultTab, string>>>({});
  const [activeResultTab, setActiveResultTab] = useState<ResultTab>('brief');

  const [revisingAgent, setRevisingAgent] = useState<AgentKey | null>(null);
  const [revisionError, setRevisionError] = useState<Partial<Record<AgentKey, string>>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [queuedVocKeys, setQueuedVocKeys] = useState<Record<string, boolean>>({});
  const [retryNotice, setRetryNotice] = useState<ApiRetryStatus | null>(null);

  // Inline manual edit states for Brief & Research
  const [isEditingBrief, setIsEditingBrief] = useState(false);
  const [briefDraft, setBriefDraft] = useState<{
    campaignName: string;
    corePositioning: string;
    primaryAngle: string;
    offerSummary: string;
    targetKpisText: string;
    researcherDir: string;
    copywriterDir: string;
    adsDir: string;
    seoDir: string;
  } | null>(null);

  const [isEditingResearch, setIsEditingResearch] = useState(false);
  const [researchDraft, setResearchDraft] = useState<{
    marketTrendsText: string;
    contentHooksText: string;
  } | null>(null);

  const brandPerformanceReports = useMemo(() => {
    return performanceReports
      .filter(
        (rep) =>
          rep.brandId === activeBrand.id ||
          rep.brandName.trim().toLowerCase() === activeBrand.brandName.trim().toLowerCase()
      )
      .slice(0, 3);
  }, [performanceReports, activeBrand.id, activeBrand.brandName]);

  const flsrWinningSnippets = useMemo(
    () => buildWinningContentMemorySnippets(queueItems, activeBrand.brandName),
    [queueItems, activeBrand.brandName]
  );

  const flsrLogCounts = useMemo(() => {
    const normalizedBrand = activeBrand.brandName.trim().toLowerCase();
    let winning = 0;
    let underperform = 0;
    for (const item of queueItems) {
      if (!item.postPerformance) continue;
      if (normalizedBrand && item.brandName.trim().toLowerCase() !== normalizedBrand) continue;
      if (item.postPerformance.status === 'winning') winning += 1;
      else if (item.postPerformance.status === 'underperform') underperform += 1;
    }
    return { winning, underperform, total: winning + underperform };
  }, [queueItems, activeBrand.brandName]);

  const hasAnyPerformanceMemory =
    brandPerformanceReports.length > 0 || flsrWinningSnippets.length > 0;

  function getActivePerformanceMemory(): PerformanceMemorySnippet[] | undefined {
    if (!usePerformanceMemory || !hasAnyPerformanceMemory) return undefined;
    const reportSnippets: PerformanceMemorySnippet[] = brandPerformanceReports.map((rep) => ({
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
    const merged = [...flsrWinningSnippets, ...reportSnippets].slice(0, 4);
    return merged.length > 0 ? merged : undefined;
  }

  function handleApplyAbHookToPost(postIdx: number, variant: CopywriterAbHookOption) {
    if (!activeKit?.contentStrategy) return;
    const nextPosts = activeKit.contentStrategy.socialPosts.map((item, idx) => {
      if (idx !== postIdx) return item;
      const nextVisual =
        variant.visualOpening3Sec &&
        !item.visualDirection.includes(variant.visualOpening3Sec)
          ? `[Opening 3 Detik · ${variant.label}] ${variant.visualOpening3Sec}\n${item.visualDirection}`
          : item.visualDirection;
      return {
        ...item,
        hook: variant.hook,
        visualDirection: nextVisual,
      };
    });
    onUpsertCampaign({
      ...activeKit,
      contentStrategy: {
        ...activeKit.contentStrategy,
        socialPosts: nextPosts,
      },
    });
    onNotify(`Hook utama diganti ke ${variant.label}.`);
  }

  function handleSendAbHookVariantToQueue(
    post: SocialPostItem,
    variant: CopywriterAbHookOption
  ) {
    if (!activeKit) return;
    const variantPost: SocialPostItem = {
      ...post,
      hook: variant.hook,
      visualDirection: variant.visualOpening3Sec
        ? `[Opening 3 Detik · ${variant.label}] ${variant.visualOpening3Sec}\n${post.visualDirection}`
        : post.visualDirection,
    };
    const item = buildQueueItemFromSocial(variantPost, {
      campaignId: activeKit.id,
      brandName: activeKit.brandName,
      revisionCount: activeKit.revisionCounts.copywriter ?? 0,
    });
    item.title = `[A/B ${variant.label}] ${item.title}`.slice(0, 120);
    onAddQueueItems([item]);
    onNotify(`${variant.label} (${post.platform}) dikirim ke Content Queue untuk A/B testing.`);
  }

  useEffect(() => {
    return subscribeApiRetryStatus(setRetryNotice);
  }, []);

  function handleStartNewCampaign() {
    if (isPipelineRunning) return;
    setIsComposingNew(true);
    onSelectCampaign(null);
    setGoal('');
    setAdObjective('Sales');
    setLanguage(activeBrand.defaultLanguage);
    setUseSearchGrounding(true);
    setIncludeSeo(false);
    setMarketRegion(activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia');
    setReferenceUrlsText('');
    setIncludeDataComparison(false);
    setEvidenceAngle('balanced');
    setChannelMix({ ...DEFAULT_CAMPAIGN_CHANNEL_MIX });
    setStepStatuses({
      brief: 'idle',
      research: 'idle',
      copy: 'idle',
      ads: 'idle',
      seo: 'idle',
    });
    setStepErrors({});
    setRevisionError({});
    setActiveResultTab('brief');
    setIsEditingBrief(false);
    setBriefDraft(null);
    setIsEditingResearch(false);
    setResearchDraft(null);
    onNotify(
      campaigns.length > 0
        ? 'Kanvas Campaign Baru bersih & siap diisi. Campaign sebelumnya tetap tersimpan di dropdown Riwayat.'
        : 'Form Campaign Baru berhasil dibersihkan dan siap diisi.'
    );
    window.requestAnimationFrame(() => {
      goalInputRef.current?.focus();
    });
  }

  function handleSelectHistoryCampaign(selectedId: string) {
    if (!selectedId) return;
    const picked = campaigns.find((c) => c.id === selectedId);
    setIsComposingNew(false);
    onSelectCampaign(selectedId);
    if (picked) {
      setGoal(picked.goal || '');
      setAdObjective(picked.adObjective || 'Sales');
      setLanguage(picked.language || activeBrand.defaultLanguage);
      setUseSearchGrounding(picked.useSearchGrounding ?? true);
      setIncludeSeo(picked.includeSeo ?? Boolean(picked.seoContent));
      setMarketRegion(
        picked.marketResearch?.marketRegion ||
          (picked.language === 'en' ? 'Global' : 'Indonesia')
      );
      setReferenceUrlsText(picked.marketResearch?.referenceUrls?.join(', ') || '');
      setChannelMix(
        picked.channelMix
          ? sanitizeCampaignChannelMix(picked.channelMix, DEFAULT_CAMPAIGN_CHANNEL_MIX)
          : { ...DEFAULT_CAMPAIGN_CHANNEL_MIX }
      );
    }
    setStepStatuses({
      brief: 'idle',
      research: 'idle',
      copy: 'idle',
      ads: 'idle',
      seo: 'idle',
    });
    setStepErrors({});
    setRevisionError({});
  }

  useEffect(() => {
    setIsEditingBrief(false);
    setBriefDraft(null);
    setIsEditingResearch(false);
    setResearchDraft(null);
    if (activeKit?.channelMix) {
      setChannelMix(sanitizeCampaignChannelMix(activeKit.channelMix, DEFAULT_CAMPAIGN_CHANNEL_MIX));
    }
  }, [activeKit?.id]);

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  }

  function setStep(step: ResultTab, status: StepStatus, err?: string) {
    setStepStatuses((prev) => ({ ...prev, [step]: status }));
    setStepErrors((prev) => ({ ...prev, [step]: err }));
  }

  function startBriefManualEdit() {
    if (!activeKit?.orchestratorBrief) return;
    const b = activeKit.orchestratorBrief;
    setBriefDraft({
      campaignName: b.campaignName,
      corePositioning: b.corePositioning,
      primaryAngle: b.primaryAngle,
      offerSummary: b.offerSummary,
      targetKpisText: b.targetKpis.join('\n'),
      researcherDir: b.agentDirectives.researcher,
      copywriterDir: b.agentDirectives.copywriter,
      adsDir: b.agentDirectives.adsSpecialist,
      seoDir: b.agentDirectives.seoWriter,
    });
    setIsEditingBrief(true);
  }

  function saveBriefManualEdit() {
    if (!activeKit?.orchestratorBrief || !briefDraft) return;
    const nextKpis = briefDraft.targetKpisText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    const updatedBrief: OrchestratorBrief = {
      ...activeKit.orchestratorBrief,
      campaignName: briefDraft.campaignName.trim() || activeKit.orchestratorBrief.campaignName,
      corePositioning: briefDraft.corePositioning.trim(),
      primaryAngle: briefDraft.primaryAngle.trim(),
      offerSummary: briefDraft.offerSummary.trim(),
      targetKpis: nextKpis.length > 0 ? nextKpis : activeKit.orchestratorBrief.targetKpis,
      agentDirectives: {
        researcher: briefDraft.researcherDir.trim(),
        copywriter: briefDraft.copywriterDir.trim(),
        adsSpecialist: briefDraft.adsDir.trim(),
        seoWriter: briefDraft.seoDir.trim(),
      },
    };
    onUpsertCampaign({ ...activeKit, orchestratorBrief: updatedBrief });
    setIsEditingBrief(false);
    setBriefDraft(null);
    onNotify('Perubahan manual pada Orchestrator Brief disimpan. Langkah Copywriter & Ads akan mengikuti brief terbaru ini.');
  }

  function startResearchManualEdit() {
    if (!activeKit?.marketResearch) return;
    const r = activeKit.marketResearch;
    const baseHooks =
      r.categorizedHooks && r.categorizedHooks.length > 0
        ? r.categorizedHooks.map((item) => item.hook)
        : r.contentHooks;
    setResearchDraft({
      marketTrendsText: r.marketTrends.join('\n'),
      contentHooksText: baseHooks.join('\n'),
    });
    setIsEditingResearch(true);
  }

  function saveResearchManualEdit() {
    if (!activeKit?.marketResearch || !researchDraft) return;
    const nextTrends = researchDraft.marketTrendsText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    const nextHooks = researchDraft.contentHooksText
      .split('\n')
      .map((line) => line.replace(/^[-•*\d.]+\s*/, '').trim())
      .filter(Boolean);

    const existingCat = activeKit.marketResearch.categorizedHooks;
    const updatedCategorized =
      existingCat && existingCat.length > 0 && nextHooks.length > 0
        ? nextHooks.map((hook, idx) => ({
            category: existingCat[idx]?.category || 'Custom',
            hook,
            visualOpening3Sec:
              existingCat[idx]?.visualOpening3Sec ||
              'Mulai dengan teks hook besar di layar + close-up ekspresi / demonstrasi langsung.',
          }))
        : existingCat;

    const updatedResearch: MarketResearchOutput = {
      ...activeKit.marketResearch,
      marketTrends: nextTrends.length > 0 ? nextTrends : activeKit.marketResearch.marketTrends,
      contentHooks: nextHooks.length > 0 ? nextHooks : activeKit.marketResearch.contentHooks,
      categorizedHooks: updatedCategorized,
    };
    onUpsertCampaign({ ...activeKit, marketResearch: updatedResearch });
    setIsEditingResearch(false);
    setResearchDraft(null);
    onNotify('Perubahan manual pada Market Research disimpan.');
  }

  async function runCampaignPipeline(mode: 'full' | 'checkpoint') {
    const trimmedGoal = goal.trim();
    if (!trimmedGoal || isPipelineRunning) return;

    const cleanRegion = marketRegion.trim() || (language === 'id' ? 'Indonesia' : 'Global');
    const parsedRefUrls = parseReferenceUrls(referenceUrlsText);
    const perfMemory = getActivePerformanceMemory();

    setIsEditingBrief(false);
    setIsEditingResearch(false);
    setIsPipelineRunning(true);
    setStepErrors({});
    setStepStatuses({
      brief: 'running',
      research: 'idle',
      copy: 'idle',
      ads: 'idle',
      seo: 'idle',
    });
    setActiveResultTab('brief');

    const cleanChannelMix = sanitizeCampaignChannelMix(channelMix, DEFAULT_CAMPAIGN_CHANNEL_MIX);

    const newKit: CampaignKit = {
      id: `cmp_${Date.now()}`,
      brandId: activeBrand.id,
      brandName: activeBrand.brandName,
      goal: trimmedGoal,
      adObjective,
      language,
      useSearchGrounding,
      includeSeo,
      channelMix: cleanChannelMix,
      createdAt: new Date().toISOString(),
      revisionCounts: {},
    };

    let workingKit = newKit;
    setIsComposingNew(false);
    onUpsertCampaign(workingKit);
    onSelectCampaign(workingKit.id);

    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    try {
      const briefRes = await requestOrchestratorBrief({
        brand: activeBrand,
        goal: trimmedGoal,
        adObjective,
        language,
        marketRegion: cleanRegion,
        performanceMemory: perfMemory,
        channelMix: cleanChannelMix,
      });
      workingKit = { ...workingKit, orchestratorBrief: briefRes.data };
      onUpsertCampaign(workingKit);
      setStep('brief', 'done');

      await pause(1600);
      setStep('research', 'running');
      setActiveResultTab('research');
      const researchRes = await requestMarketResearch({
        brand: activeBrand,
        goal: trimmedGoal,
        orchestratorBrief: workingKit.orchestratorBrief,
        language,
        useSearchGrounding,
        marketRegion: cleanRegion,
        referenceUrls: parsedRefUrls,
        performanceMemory: perfMemory,
      });
      workingKit = { ...workingKit, marketResearch: researchRes.data };
      onUpsertCampaign(workingKit);
      setStep('research', 'done');

      if (mode === 'checkpoint') {
        onNotify(
          'Checkpoint Brief & Market Research selesai! Silakan review atau edit manual, lalu klik "Lanjutkan ke Copywriter & Ads".'
        );
        return;
      }

      await pause(1600);
      setStep('copy', 'running');
      setActiveResultTab('copy');
      const copyRes = await requestContentCopy({
        brand: activeBrand,
        goal: trimmedGoal,
        orchestratorBrief: workingKit.orchestratorBrief,
        marketResearch: workingKit.marketResearch,
        language,
        referenceUrls: parsedRefUrls,
        includeDataComparison,
        evidenceAngle,
        marketRegion: cleanRegion,
        channelMix: cleanChannelMix,
        includeAbHooks,
        performanceMemory: perfMemory,
      });
      workingKit = { ...workingKit, contentStrategy: copyRes.data };
      onUpsertCampaign(workingKit);
      setStep('copy', 'done');

      await pause(1600);
      setStep('ads', 'running');
      setActiveResultTab('ads');
      const adsRes = await requestPerformanceAds({
        brand: activeBrand,
        goal: trimmedGoal,
        adObjective,
        orchestratorBrief: workingKit.orchestratorBrief,
        marketResearch: workingKit.marketResearch,
        language,
      });
      workingKit = { ...workingKit, performanceAds: adsRes.data };
      onUpsertCampaign(workingKit);
      setStep('ads', 'done');

      if (includeSeo) {
        await pause(1600);
        setStep('seo', 'running');
        setActiveResultTab('seo');
        const seoSeed = workingKit.orchestratorBrief?.campaignName || trimmedGoal;
        const seoRes = await requestSeoArticle({
          brand: activeBrand,
          seedKeyword: seoSeed,
          searchIntent: 'Commercial Investigation & Product Education',
          campaignContext: workingKit.orchestratorBrief?.corePositioning,
          language,
          referenceUrls: parsedRefUrls,
          includeDataComparison,
          evidenceAngle,
          marketRegion: cleanRegion,
        });
        workingKit = { ...workingKit, seoContent: seoRes.data };
        onUpsertCampaign(workingKit);
        setStep('seo', 'done');
      }

      onNotify(`Campaign Kit "${workingKit.orchestratorBrief?.campaignName || trimmedGoal}" selesai dibuat.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan tahapan agen.';
      setStepStatuses((prev) => {
        const next = { ...prev };
        (Object.keys(next) as ResultTab[]).forEach((k) => {
          if (next[k] === 'running') {
            next[k] = 'error';
            setStepErrors((ePrev) => ({ ...ePrev, [k]: msg }));
          }
        });
        return next;
      });
      onNotify(`Pipeline terhenti: ${msg}`);
    } finally {
      setIsPipelineRunning(false);
    }
  }

  function handleRunFullCampaign(e: FormEvent) {
    e.preventDefault();
    void runCampaignPipeline('full');
  }

  async function handleRetrySingleStep(startStep: ResultTab) {
    if (!activeKit || isPipelineRunning) return;
    setIsPipelineRunning(true);
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const orderedSteps: ResultTab[] = activeKit.includeSeo
      ? ['brief', 'research', 'copy', 'ads', 'seo']
      : ['brief', 'research', 'copy', 'ads'];
    const startIdx = orderedSteps.indexOf(startStep);
    const stepsToRun = startIdx >= 0 ? orderedSteps.slice(startIdx) : [startStep];

    let updated: CampaignKit = { ...activeKit };
    let currentStep: ResultTab = startStep;

    try {
      for (let i = 0; i < stepsToRun.length; i++) {
        const step = stepsToRun[i];
        // For downstream steps after the requested retry step, only run if they are not yet generated
        if (i > 0) {
          const alreadyDone =
            (step === 'research' && Boolean(updated.marketResearch)) ||
            (step === 'copy' && Boolean(updated.contentStrategy)) ||
            (step === 'ads' && Boolean(updated.performanceAds)) ||
            (step === 'seo' && Boolean(updated.seoContent));
          if (alreadyDone) continue;
          await pause(1600);
        }

        currentStep = step;
        setStep(step, 'running');
        setActiveResultTab(step);

        if (step === 'brief') {
          const res = await requestOrchestratorBrief({
            brand: activeBrand,
            goal: updated.goal,
            adObjective: updated.adObjective,
            language: updated.language,
            marketRegion:
              marketRegion.trim() ||
              updated.marketResearch?.marketRegion ||
              (updated.language === 'id' ? 'Indonesia' : 'Global'),
            performanceMemory: getActivePerformanceMemory(),
            channelMix: updated.channelMix ?? sanitizeCampaignChannelMix(channelMix, DEFAULT_CAMPAIGN_CHANNEL_MIX),
          });
          updated = { ...updated, orchestratorBrief: res.data };
        } else if (step === 'research') {
          const res = await requestMarketResearch({
            brand: activeBrand,
            goal: updated.goal,
            orchestratorBrief: updated.orchestratorBrief,
            language: updated.language,
            useSearchGrounding: updated.useSearchGrounding,
            marketRegion:
              marketRegion.trim() ||
              updated.marketResearch?.marketRegion ||
              (updated.language === 'id' ? 'Indonesia' : 'Global'),
            referenceUrls:
              parseReferenceUrls(referenceUrlsText).length > 0
                ? parseReferenceUrls(referenceUrlsText)
                : updated.marketResearch?.referenceUrls,
            performanceMemory: getActivePerformanceMemory(),
          });
          updated = { ...updated, marketResearch: res.data };
        } else if (step === 'copy') {
          const retryUrls =
            parseReferenceUrls(referenceUrlsText).length > 0
              ? parseReferenceUrls(referenceUrlsText)
              : updated.marketResearch?.referenceUrls;
          const retryRegion =
            marketRegion.trim() ||
            updated.marketResearch?.marketRegion ||
            (updated.language === 'id' ? 'Indonesia' : 'Global');
          const retryMix = sanitizeCampaignChannelMix(
            updated.channelMix ?? channelMix,
            DEFAULT_CAMPAIGN_CHANNEL_MIX
          );
          const res = await requestContentCopy({
            brand: activeBrand,
            goal: updated.goal,
            orchestratorBrief: updated.orchestratorBrief,
            marketResearch: updated.marketResearch,
            language: updated.language,
            referenceUrls: retryUrls,
            includeDataComparison,
            evidenceAngle,
            marketRegion: retryRegion,
            channelMix: retryMix,
            includeAbHooks,
            performanceMemory: getActivePerformanceMemory(),
          });
          updated = { ...updated, channelMix: retryMix, contentStrategy: res.data };
        } else if (step === 'ads') {
          const res = await requestPerformanceAds({
            brand: activeBrand,
            goal: updated.goal,
            adObjective: updated.adObjective,
            orchestratorBrief: updated.orchestratorBrief,
            marketResearch: updated.marketResearch,
            language: updated.language,
          });
          updated = { ...updated, performanceAds: res.data };
        } else if (step === 'seo') {
          const retryUrls =
            parseReferenceUrls(referenceUrlsText).length > 0
              ? parseReferenceUrls(referenceUrlsText)
              : updated.marketResearch?.referenceUrls;
          const retryRegion =
            marketRegion.trim() ||
            updated.marketResearch?.marketRegion ||
            (updated.language === 'id' ? 'Indonesia' : 'Global');
          const res = await requestSeoArticle({
            brand: activeBrand,
            seedKeyword: updated.orchestratorBrief?.campaignName || updated.goal,
            searchIntent: 'Commercial Investigation & Product Education',
            campaignContext: updated.orchestratorBrief?.corePositioning,
            language: updated.language,
            referenceUrls: retryUrls,
            includeDataComparison,
            evidenceAngle,
            marketRegion: retryRegion,
          });
          updated = { ...updated, seoContent: res.data };
        }

        onUpsertCampaign(updated);
        setStep(step, 'done');
      }

      onNotify('Tahap kampanye berhasil dijalankan hingga selesai.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan ulang tahap.';
      setStep(currentStep, 'error', msg);
    } finally {
      setIsPipelineRunning(false);
    }
  }

  async function handleReviseAgent(agent: AgentKey, feedback: string) {
    if (!activeKit) return;
    setRevisingAgent(agent);
    setRevisionError((prev) => ({ ...prev, [agent]: undefined }));

    try {
      const context = `Campaign Goal: ${activeKit.goal}. Objective: ${activeKit.adObjective}.`;
      if (agent === 'orchestrator' && activeKit.orchestratorBrief) {
        const res = await requestAgentRevision<OrchestratorBrief>({
          agent,
          brand: activeBrand,
          language: activeKit.language,
          previousOutput: activeKit.orchestratorBrief,
          feedback,
          campaignContext: context,
        });
        onUpsertCampaign({
          ...activeKit,
          orchestratorBrief: res.data,
          revisionCounts: {
            ...activeKit.revisionCounts,
            orchestrator: (activeKit.revisionCounts.orchestrator ?? 0) + 1,
          },
        });
      } else if (agent === 'researcher' && activeKit.marketResearch) {
        const res = await requestAgentRevision<MarketResearchOutput>({
          agent,
          brand: activeBrand,
          language: activeKit.language,
          previousOutput: activeKit.marketResearch,
          feedback,
          campaignContext: context,
        });
        onUpsertCampaign({
          ...activeKit,
          marketResearch: res.data,
          revisionCounts: {
            ...activeKit.revisionCounts,
            researcher: (activeKit.revisionCounts.researcher ?? 0) + 1,
          },
        });
      } else if (agent === 'copywriter' && activeKit.contentStrategy) {
        const res = await requestAgentRevision<ContentStrategyOutput>({
          agent,
          brand: activeBrand,
          language: activeKit.language,
          previousOutput: activeKit.contentStrategy,
          feedback,
          campaignContext: context,
        });
        onUpsertCampaign({
          ...activeKit,
          contentStrategy: {
            ...res.data,
            evidencePack: res.data.evidencePack ?? activeKit.contentStrategy.evidencePack,
          },
          revisionCounts: {
            ...activeKit.revisionCounts,
            copywriter: (activeKit.revisionCounts.copywriter ?? 0) + 1,
          },
        });
      } else if (agent === 'ads' && activeKit.performanceAds) {
        const res = await requestAgentRevision<PerformanceAdsOutput>({
          agent,
          brand: activeBrand,
          language: activeKit.language,
          previousOutput: activeKit.performanceAds,
          feedback,
          campaignContext: context,
        });
        onUpsertCampaign({
          ...activeKit,
          performanceAds: res.data,
          revisionCounts: {
            ...activeKit.revisionCounts,
            ads: (activeKit.revisionCounts.ads ?? 0) + 1,
          },
        });
      } else if (agent === 'seo' && activeKit.seoContent) {
        const res = await requestAgentRevision<SeoContentOutput>({
          agent,
          brand: activeBrand,
          language: activeKit.language,
          previousOutput: activeKit.seoContent,
          feedback,
          campaignContext: context,
        });
        onUpsertCampaign({
          ...activeKit,
          seoContent: {
            ...res.data,
            evidencePack: res.data.evidencePack ?? activeKit.seoContent.evidencePack,
          },
          revisionCounts: {
            ...activeKit.revisionCounts,
            seo: (activeKit.revisionCounts.seo ?? 0) + 1,
          },
        });
      }

      onNotify('Revisi agen selesai diterapkan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merevisi hasil agen.';
      setRevisionError((prev) => ({ ...prev, [agent]: msg }));
    } finally {
      setRevisingAgent(null);
    }
  }

  function handlePushEntireKitToQueue() {
    if (!activeKit) return;
    const items: ContentQueueItem[] = [];
    const meta = { campaignId: activeKit.id, brandName: activeKit.brandName };

    if (activeKit.contentStrategy) {
      const rev = activeKit.revisionCounts.copywriter ?? 0;
      activeKit.contentStrategy.socialPosts.forEach((p) =>
        items.push(buildQueueItemFromSocial(p, { ...meta, revisionCount: rev }))
      );
      activeKit.contentStrategy.emailSequence.forEach((em) =>
        items.push(buildQueueItemFromEmail(em, { ...meta, revisionCount: rev }))
      );
      if (activeKit.contentStrategy.landingPage?.heroHeadline?.trim()) {
        items.push(
          buildQueueItemFromLandingPage(activeKit.contentStrategy.landingPage, {
            ...meta,
            revisionCount: rev,
          })
        );
      }
    }

    if (activeKit.performanceAds) {
      const rev = activeKit.revisionCounts.ads ?? 0;
      activeKit.performanceAds.metaAds.forEach((ad) =>
        items.push(buildQueueItemFromMetaAd(ad, { ...meta, revisionCount: rev }))
      );
      activeKit.performanceAds.googleAds.forEach((ad) =>
        items.push(buildQueueItemFromGoogleAd(ad, { ...meta, revisionCount: rev }))
      );
    }

    if (activeKit.seoContent) {
      items.push(
        buildQueueItemFromSeo(activeKit.seoContent, {
          ...meta,
          revisionCount: activeKit.revisionCounts.seo ?? 0,
        })
      );
    }

    if (items.length === 0) {
      onNotify('Belum ada aset siap kirim pada kampanye ini.');
      return;
    }

    onAddQueueItems(items);
    onNotify(`${items.length} aset kampanye ditambahkan ke Content Queue.`);
  }

  const pipelineSteps: Array<{
    key: ResultTab;
    index: string;
    label: string;
    model: string;
    hasData: boolean;
  }> = [
    {
      key: 'brief',
      index: '01',
      label: 'Orchestrator Brief',
      model: 'gemini-4-hydrogen · Deep',
      hasData: Boolean(activeKit?.orchestratorBrief),
    },
    {
      key: 'research',
      index: '02',
      label: 'Market Researcher',
      model: 'gemini-4-hydrogen · Deep',
      hasData: Boolean(activeKit?.marketResearch),
    },
    {
      key: 'copy',
      index: '03',
      label: 'Content Copywriter',
      model: 'gemini-4-hydrogen · Fast',
      hasData: Boolean(activeKit?.contentStrategy),
    },
    {
      key: 'ads',
      index: '04',
      label: 'Performance Ads',
      model: 'gemini-4-hydrogen · Fast',
      hasData: Boolean(activeKit?.performanceAds),
    },
    ...(includeSeo || activeKit?.seoContent
      ? [
          {
            key: 'seo' as ResultTab,
            index: '05',
            label: 'SEO & Blog Writer',
            model: 'gemini-4-hydrogen · Fast',
            hasData: Boolean(activeKit?.seoContent),
          },
        ]
      : []),
  ];

  function resolveStepVisualStatus(step: ResultTab, hasData: boolean): StepStatus {
    if (stepStatuses[step] !== 'idle') return stepStatuses[step];
    return hasData ? 'done' : 'idle';
  }

  return (
    <div className="w-full space-y-6">
      {/* Main Ecosystem Navy-Header Generator Card */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              One-Click Campaign Generator
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {isPersonalBrand(activeBrand) ? (
                <>
                  Mode <strong className="font-semibold text-[#5EEAD4]">Personal Brand</strong> aktif untuk{' '}
                  <strong className="font-semibold text-[#F59E3F]">{activeBrand.brandName}</strong> — seluruh agen otomatis menulis dengan sudut pandang orang pertama (storytelling founder).
                </>
              ) : isCommunityBrand(activeBrand) ? (
                <>
                  Mode <strong className="font-semibold text-[#5EEAD4]">Komunitas / Organisasi</strong> aktif untuk{' '}
                  <strong className="font-semibold text-[#F59E3F]">{activeBrand.brandName}</strong> — seluruh agen otomatis memakai suara kolektif yang inklusif untuk program, event &amp; kolaborasi ekosistem.
                </>
              ) : (
                <>
                  Masukkan satu tujuan kampanye. Orchestrator akan memicu Researcher → Copywriter → Performance Ads mewarisi Brand Brain{' '}
                  <strong className="font-semibold text-[#F59E3F]">{activeBrand.brandName}</strong>.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isPipelineRunning}
              onClick={handleStartNewCampaign}
              title="Bersihkan form dan tampilan campaign sebelumnya untuk mulai menyusun campaign baru"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Campaign Baru</span>
            </button>

            {campaigns.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="campaign-history-select" className="text-xs text-slate-300 whitespace-nowrap">
                  Riwayat:
                </label>
                <select
                  id="campaign-history-select"
                  disabled={isPipelineRunning}
                  value={activeKit?.id ?? ''}
                  onChange={(e) => handleSelectHistoryCampaign(e.target.value)}
                  className="h-9 max-w-[240px] px-3 text-xs font-medium text-white bg-[#233D63] border border-[#355582] rounded-lg focus:border-[#E87D1E] focus:outline-none truncate disabled:opacity-50"
                >
                  {!activeKit && (
                    <option value="" disabled className="text-[#64748B] bg-white">
                      — Campaign Baru (Kosong) —
                    </option>
                  )}
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id} className="text-[#162A47] bg-white">
                      {c.orchestratorBrief?.campaignName || c.goal.slice(0, 40)} ({c.brandName})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Campaign Trigger Form */}
        <form onSubmit={handleRunFullCampaign} className="p-6 space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="campaign-goal-input" className="block text-sm font-semibold text-[#162A47]">
                {isPersonalBrand(activeBrand)
                  ? 'Tema Cerita / Tujuan Konten Personal'
                  : isCommunityBrand(activeBrand)
                  ? 'Agenda / Tujuan Publikasi Komunitas'
                  : 'Tujuan Kampanye (Campaign Goal)'}
              </label>
              <button
                type="button"
                onClick={() => setShowGoalGuide((prev) => !prev)}
                aria-expanded={showGoalGuide}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                  showGoalGuide
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#E87D1E]" />
                <span>Panduan Struktur Goal</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${showGoalGuide ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {showGoalGuide && (() => {
              const personal = isPersonalBrand(activeBrand);
              const community = isCommunityBrand(activeBrand);
              const brandLabel = activeBrand.brandName.trim() || 'Brand Ini';

              const scaffoldTemplate = personal
                ? `Buat seri konten [RUBRIK/TEMA SPESIFIK] dari sudut pandang praktisi ${brandLabel} untuk [AUDIENS SPESIFIK & MASALAHNYA]. Fokus pada [CERITA NYATA / BUKTI PROYEK / PELAJARAN PRAKTIS] tanpa nada menggurui. Format [1 IG Carousel 4:5 gaya Editorial / Before-After + 1 Reels]. Akhiri dengan CTA [SIMPAN / KOMEN KEYWORD / LINK BIO].`
                : community
                ? `Publikasikan agenda [NAMA PROGRAM / KEGIATAN KOMUNITAS] oleh ${brandLabel} untuk [ANGGOTA / PUBLIK / PARTNER SPESIFIK]. Sorot [MANFAAT NYATA, JADWAL/LOKASI & DAMPAK KOLABORASI]. Format [1 IG Carousel 4:5 gaya Social Card + 1 Reels]. Akhiri dengan CTA [DAFTAR / KOMEN KEYWORD / AJAK REKAN].`
                : `Buat kampanye [RUBRIK / TEMA / PENAWARAN SPESIFIK] untuk ${brandLabel} menargetkan [AUDIENS SPESIFIK & PAIN POINT-NYA]. Fokus pada [BUKTI NYATA / ANGKA / KEUNGGULAN UTAMA YANG MEMBEDAKAN]. Format [1 IG Carousel 4:5 gaya Editorial / Big Stat / Before-After + 1 Reels]. Akhiri dengan CTA [SIMPAN / KOMEN KEYWORD / KUNJUNGI WEBSITE].`;

              const sharpExample = personal
                ? `"Bedah proyek nyata pembenahan foto produk UMKM kopi untuk pemilik usaha F&B yang bingung kenapa iklannya sepi klik. Tampilkan kontras Before–After pencahayaan HP biasa dan 3 langkah teknis yang langsung bisa ditiru. Format 1 IG Carousel 4:5 gaya Before–After. CTA komen 'AUDIT' atau simpan postingan."`
                : community
                ? `"Publikasi Temu Kreatif & Workshop Visual UMKM di Yogyakarta untuk pelaku usaha lokal usia 22–40 tahun. Sorot jadwal, mentor praktisi, kuota terbatas 40 peserta, dan hasil nyata peserta sebelumnya. Format 1 IG Carousel 4:5 gaya Social Card + 1 Reels. CTA komen 'DAFTAR' atau klik link registrasi."`
                : `"Susun edisi [Rubrik/Topik] ${brandLabel} untuk [audiens spesifik, mis: profesional muda 20–36 tahun] yang bosan konten dangkal. Fokus pada 3 fakta/bukti lapangan terverifikasi beserta data atau lokasi nyatanya. Format 1 IG Carousel 4:5 gaya Big Stat/Editorial + Artikel SEO. Akhiri dengan CTA simpan & baca lengkap di website."`;

              return (
                <div className="mb-3 p-4 bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl space-y-3.5 text-xs text-[#334155]">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6DFD5]">
                    <div className="flex items-center gap-1.5 font-bold text-[#162A47]">
                      <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                      <span>
                        Rumus 5 Unsur Goal Tajam · Mode{' '}
                        {personal ? 'Personal Brand' : community ? 'Komunitas' : 'Bisnis / Media'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPipelineRunning}
                        onClick={() => {
                          setGoal(scaffoldTemplate);
                          setShowGoalGuide(false);
                          window.setTimeout(() => goalInputRef.current?.focus(), 60);
                        }}
                        className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-bold text-white bg-[#1A7A62] hover:bg-[#14624E] disabled:opacity-50 rounded-md transition-colors"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Sisipkan Kerangka ke Kotak Goal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowGoalGuide(false)}
                        className="inline-flex items-center justify-center w-7 h-7 text-[#64748B] hover:text-[#162A47] hover:bg-[#EFE7DC] rounded-md transition-colors"
                        aria-label="Tutup panduan struktur goal"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 5-Element Formula Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {[
                      {
                        num: '01',
                        title: 'Rubrik / Tema',
                        desc: 'Spesifik 1 topik, rubrik, atau promo (bukan umum).',
                      },
                      {
                        num: '02',
                        title: 'Audiens Fokus',
                        desc: 'Siapa pembacanya & masalah/minat utamanya.',
                      },
                      {
                        num: '03',
                        title: 'Bukti / Angle',
                        desc: 'Data, fakta lokasi, fitur unik, atau cerita nyata.',
                      },
                      {
                        num: '04',
                        title: 'Format & Gaya',
                        desc: 'Misal: Carousel 4:5 Big Stat / Before–After / Reels.',
                      },
                      {
                        num: '05',
                        title: 'CTA / Tujuan',
                        desc: 'Simpan, komen keyword, DM, atau klik website.',
                      },
                    ].map((step) => (
                      <div
                        key={step.num}
                        className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-0.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-[#E87D1E]">
                            {step.num}
                          </span>
                          <span className="font-bold text-[11px] text-[#162A47]">{step.title}</span>
                        </div>
                        <p className="text-[11px] text-[#64748B] leading-snug">{step.desc}</p>
                      </div>
                    ))}
                  </div>

                  {/* Wrong vs Right Example + 3 Key Settings */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                    <div className="lg:col-span-7 p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                      <div className="text-[11px] font-bold text-[#162A47]">
                        Perbandingan Penulisan
                      </div>
                      <p className="text-[11px] text-[#B91C1C] leading-snug">
                        <span className="font-bold">Hindari terlalu umum:</span> &ldquo;Buat konten
                        menarik tentang {brandLabel} biar banyak follower.&rdquo;
                      </p>
                      <p className="text-[11px] text-[#1A7A62] leading-snug">
                        <span className="font-bold">Contoh tajam:</span> {sharpExample}
                      </p>
                    </div>

                    <div className="lg:col-span-5 p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                      <div className="text-[11px] font-bold text-[#162A47]">
                        3 Setting Kunci di Bawahnya
                      </div>
                      <ul className="space-y-1 text-[11px] text-[#475569] leading-snug">
                        <li>
                          <strong className="text-[#162A47]">Ad Objective:</strong>{' '}
                          <code>Traffic</code> (media/artikel/edukasi), <code>Leads</code>{' '}
                          (DM/kolab/B2B), <code>Sales</code> (produk/kelas berbayar).
                        </li>
                        <li>
                          <strong className="text-[#162A47]">Kuota Kanal:</strong> Set <code>0</code>{' '}
                          pada kanal yang tidak dipakai agar kualitas hook lebih dalam.
                        </li>
                        <li>
                          <strong className="text-[#162A47]">Mode Aman:</strong> Klik{' '}
                          <strong>Brief &amp; Riset Dulu</strong> untuk cek fakta sebelum copy dibuat.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })()}
            <textarea
              ref={goalInputRef}
              id="campaign-goal-input"
              rows={2}
              required
              disabled={isPipelineRunning}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={
                isPersonalBrand(activeBrand)
                  ? 'Contoh: Seri cerita di balik layar proyek terbaru + pelajaran praktis membangun brand visual tanpa hard-selling...'
                  : isCommunityBrand(activeBrand)
                  ? 'Contoh: Publikasi agenda temu kreatif & workshop UMKM lokal agar lebih banyak pelaku ikut berkolaborasi...'
                  : 'Contoh: Launch promo akhir tahun diskon 35% + bonus travel kit untuk pembeli pertama...'
              }
              className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed disabled:bg-[#F7F3EC]"
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
              <span className="text-xs text-[#64748B]">Contoh cepat:</span>
              {(isPersonalBrand(activeBrand)
                ? PERSONAL_SAMPLE_GOALS
                : isCommunityBrand(activeBrand)
                ? COMMUNITY_SAMPLE_GOALS
                : SAMPLE_GOALS
              ).map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isPipelineRunning}
                  onClick={() => setGoal(sample)}
                  className="text-xs font-medium text-[#1A7A62] hover:text-[#14634F] hover:underline text-left"
                >
                  {sample.slice(0, 46)}...
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <span className="block text-xs font-semibold text-[#475569] mb-1.5">
                Ad Objective
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
                {(['Sales', 'Leads', 'Traffic'] as AdObjective[]).map((obj) => (
                  <button
                    key={obj}
                    type="button"
                    disabled={isPipelineRunning}
                    onClick={() => setAdObjective(obj)}
                    className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      adObjective === obj
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    {obj}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#475569] mb-1.5">
                Bahasa Output
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
                <button
                  type="button"
                  disabled={isPipelineRunning}
                  onClick={() => setLanguage('id')}
                  className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === 'id'
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  Bahasa Indonesia
                </button>
                <button
                  type="button"
                  disabled={isPipelineRunning}
                  onClick={() => setLanguage('en')}
                  className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === 'en'
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={isPipelineRunning || !goal.trim()}
                onClick={() => void runCampaignPipeline('checkpoint')}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs sm:text-sm font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#162A47]/30 hover:bg-[#F2EAE0] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                title="Jalankan Orchestrator Brief & Market Researcher dulu agar bisa direview atau diedit sebelum membuat Copy & Ads"
              >
                <span>Brief &amp; Riset Dulu</span>
              </button>
              <button
                type="submit"
                disabled={isPipelineRunning || !goal.trim()}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 h-10 px-5 text-xs sm:text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                {isPipelineRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menjalankan Tim AI...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Jalankan Semua</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Fokus Kanal & Kuota Format Konten */}
          <div className="p-4 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#E87D1E] shrink-0" />
                <span className="text-xs font-bold text-[#162A47] uppercase tracking-wide">
                  Fokus Kanal &amp; Kuota Format Konten
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#1A7A62] tabular-nums">
                Total Output: {totalSelectedSocialPosts} Naskah Sosmed
                {channelMix.emailSequenceCount > 0 ? ` · ${channelMix.emailSequenceCount} Email` : ''}
                {channelMix.includeLandingPage ? ' · 1 Landing Page' : ''}
              </span>
            </div>

            {/* 4 Quick Strategy Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {CAMPAIGN_CHANNEL_PRESETS.map((preset) => {
                const isSelected = channelMix.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isPipelineRunning}
                    onClick={() => handleSelectChannelPreset(preset)}
                    className={`p-2.5 text-left rounded-lg border transition-colors disabled:opacity-60 ${
                      isSelected
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:border-[#162A47]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold">{preset.label}</span>
                      {preset.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isSelected
                              ? 'bg-[#E87D1E] text-white'
                              : 'bg-[#FFF3E6] text-[#C25E0A]'
                          }`}
                        >
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        isSelected ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom Per-Format Quota Steppers */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
              {(
                [
                  {
                    key: 'instagramCarousel',
                    label: 'IG Carousel (4:5)',
                    val: channelMix.instagramCarousel,
                    max: 8,
                    onStep: (d: number) => handleAdjustSocialQuota('instagramCarousel', d),
                  },
                  {
                    key: 'instagramStory',
                    label: 'IG Story (9:16)',
                    val: channelMix.instagramStory ?? 0,
                    max: 6,
                    onStep: (d: number) => handleAdjustSocialQuota('instagramStory', d),
                  },
                  {
                    key: 'instagramReels',
                    label: 'IG Reels (9:16)',
                    val: channelMix.instagramReels,
                    max: 8,
                    onStep: (d: number) => handleAdjustSocialQuota('instagramReels', d),
                  },
                  {
                    key: 'tiktokVideo',
                    label: 'TikTok Video',
                    val: channelMix.tiktokVideo,
                    max: 8,
                    onStep: (d: number) => handleAdjustSocialQuota('tiktokVideo', d),
                  },
                  {
                    key: 'linkedinAuthority',
                    label: 'LinkedIn B2B',
                    val: channelMix.linkedinAuthority,
                    max: 6,
                    onStep: (d: number) => handleAdjustSocialQuota('linkedinAuthority', d),
                  },
                  {
                    key: 'emailSequenceCount',
                    label: 'Email Sequence',
                    val: channelMix.emailSequenceCount,
                    max: 3,
                    onStep: (d: number) => handleAdjustEmailQuota(d),
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                    item.val > 0
                      ? 'bg-white border-[#162A47]/25'
                      : 'bg-[#F7F3EC]/70 border-[#E6DFD5] opacity-75'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[#162A47] leading-tight">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={
                        isPipelineRunning ||
                        item.val <= 0 ||
                        (item.key !== 'emailSequenceCount' && totalSelectedSocialPosts <= 1)
                      }
                      onClick={() => item.onStep(-1)}
                      className="w-6 h-6 inline-flex items-center justify-center text-xs font-bold text-[#162A47] bg-[#F2EAE0] hover:bg-[#E6DFD5] disabled:opacity-35 rounded"
                      aria-label={`Kurangi ${item.label}`}
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-xs font-mono font-bold text-[#162A47] tabular-nums">
                      {item.val}
                    </span>
                    <button
                      type="button"
                      disabled={
                        isPipelineRunning ||
                        item.val >= item.max ||
                        (item.key !== 'emailSequenceCount' && totalSelectedSocialPosts >= 10)
                      }
                      onClick={() => item.onStep(1)}
                      className="w-6 h-6 inline-flex items-center justify-center text-xs font-bold text-white bg-[#162A47] hover:bg-[#223E66] disabled:opacity-35 rounded"
                      aria-label={`Tambah ${item.label}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#475569]">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={channelMix.includeLandingPage}
                  disabled={isPipelineRunning}
                  onChange={(e) =>
                    setChannelMix((prev) => ({
                      ...prev,
                      preset: 'custom',
                      includeLandingPage: e.target.checked,
                    }))
                  }
                  className="w-3.5 h-3.5 rounded border-[#CBD5E1] accent-[#1A7A62]"
                />
                <span className="font-medium text-[#162A47]">
                  Sertakan Copy Landing Page (Headline, Bullets &amp; FAQ)
                </span>
              </label>
              <span className="text-[#64748B]">
                Maks. 10 naskah sosmed per kampanye agar kualitas hook &amp; sudut pandang tetap tajam.
              </span>
            </div>
          </div>

          {/* Grounding Context: Market Region & Competitor/Reference URLs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-[#E6DFD5]">
            <div className="md:col-span-4">
              <label
                htmlFor="campaign-region-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] mb-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>Target Wilayah / Pasar</span>
              </label>
              <input
                id="campaign-region-input"
                type="text"
                disabled={isPipelineRunning}
                value={marketRegion}
                onChange={(e) => setMarketRegion(e.target.value)}
                placeholder="Contoh: Indonesia, Jabodetabek, Bali, Global"
                className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:bg-[#F7F3EC]"
              />
            </div>

            <div className="md:col-span-8">
              <label
                htmlFor="campaign-ref-urls"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] mb-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>URL Referensi / Kompetitor (Opsional, maks 3 URL pisahkan koma)</span>
              </label>
              <input
                id="campaign-ref-urls"
                type="text"
                disabled={isPipelineRunning}
                value={referenceUrlsText}
                onChange={(e) => setReferenceUrlsText(e.target.value)}
                placeholder="https://kompetitor.com/promo, https://brandreferensi.id"
                className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:bg-[#F7F3EC]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-3 border-t border-[#E6DFD5] text-xs text-[#334155]">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useSearchGrounding}
                disabled={isPipelineRunning}
                onChange={(e) => setUseSearchGrounding(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1A7A62]"
              />
              <span>Aktifkan Live Google Search Grounding pada Market Researcher</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={usePerformanceMemory && hasAnyPerformanceMemory}
                disabled={isPipelineRunning || !hasAnyPerformanceMemory}
                onChange={(e) => setUsePerformanceMemory(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1A7A62] disabled:opacity-40"
              />
              <span className={!hasAnyPerformanceMemory ? 'text-[#94A3B8]' : ''}>
                Gunakan Memori Audit &amp; Winning Content (FLSR)
                {hasAnyPerformanceMemory
                  ? ` (${[
                      brandPerformanceReports.length > 0
                        ? `${brandPerformanceReports.length} laporan audit`
                        : '',
                      flsrLogCounts.winning > 0 ? `${flsrLogCounts.winning} Winning` : '',
                      flsrLogCounts.underperform > 0
                        ? `${flsrLogCounts.underperform} Underperform`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')})`
                  : ' (belum ada log KPI / laporan di Campaign Analyst)'}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAbHooks}
                disabled={isPipelineRunning}
                onChange={(e) => setIncludeAbHooks(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1A7A62]"
              />
              <span>Sertakan 3 Variasi A/B Testing Hook untuk Reels &amp; TikTok (Agen 03)</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeDataComparison}
                disabled={isPipelineRunning}
                onChange={(e) => setIncludeDataComparison(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#E87D1E]"
              />
              <span>Perkuat Copy &amp; SEO dengan Data Statistik &amp; Komparasi (Google Search)</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSeo}
                disabled={isPipelineRunning}
                onChange={(e) => setIncludeSeo(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1A7A62]"
              />
              <span>Sertakan Artikel SEO &amp; Klaster Keyword (Agent 4)</span>
            </label>
          </div>

          {(includeDataComparison || parseReferenceUrls(referenceUrlsText).length > 0) && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 text-xs">
              <label
                htmlFor="campaign-evidence-angle"
                className="font-semibold text-[#162A47] whitespace-nowrap"
              >
                Sudut Pandang Referensi &amp; Data:
              </label>
              <select
                id="campaign-evidence-angle"
                disabled={isPipelineRunning}
                value={evidenceAngle}
                onChange={(e) => setEvidenceAngle(e.target.value as ContentEvidenceAngle)}
                className="h-8 px-2.5 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none sm:max-w-xs"
              >
                <option value="balanced">Seimbang (Auto)</option>
                <option value="opinion-review">Ulasan &amp; Reaksi Opini</option>
                <option value="data-education">Edukasi Berbasis Data</option>
                <option value="comparison">Komparasi (A vs B / Mitos vs Fakta)</option>
              </select>
            </div>
          )}
        </form>
      </section>

      {/* Orchestration Step Strip */}
      <div className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(22,42,71,0.04)]">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E6DFD5]">
          {pipelineSteps.map((step) => {
            const st = resolveStepVisualStatus(step.key, step.hasData);
            const isSelected = activeResultTab === step.key;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => setActiveResultTab(step.key)}
                className={`relative p-4 text-left transition-colors ${
                  isSelected ? 'bg-[#FAF6F0]' : 'bg-white hover:bg-[#FAF6F0]/60'
                }`}
              >
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-[3px] bg-[#E87D1E]"
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    {step.index}
                  </span>
                  {st === 'running' && (
                    <Loader2 className="w-4 h-4 text-[#E87D1E] animate-spin shrink-0" />
                  )}
                  {st === 'done' && (
                    <CheckCircle2 className="w-4 h-4 text-[#1A7A62] shrink-0" />
                  )}
                  {st === 'error' && (
                    <AlertCircle className="w-4 h-4 text-[#DF5B42] shrink-0" />
                  )}
                  {st === 'idle' && (
                    <Clock className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  )}
                </div>
                <div
                  className={`mt-2 text-sm font-bold truncate ${
                    isSelected ? 'text-[#162A47]' : 'text-[#334155]'
                  }`}
                >
                  {step.label}
                </div>
                <div className="mt-0.5 text-xs text-[#64748B] font-mono truncate">
                  {st === 'running'
                    ? retryNotice
                      ? `Mencoba ulang (${retryNotice.attempt}/${retryNotice.maxRetries})...`
                      : 'Memproses...'
                    : st === 'done'
                    ? 'Selesai'
                    : st === 'error'
                    ? 'Gagal'
                    : step.model}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Campaign Output Workspace */}
      {!activeKit ? (
        <div className="bg-white border border-[#E6DFD5] rounded-2xl p-10 text-center shadow-[0_2px_10px_rgba(22,42,71,0.04)]">
          <div className="w-10 h-1.5 rounded-full bg-[#1A7A62] mx-auto mb-4" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#162A47]">
            {isComposingNew ? 'Kanvas Campaign Baru Siap Digunakan' : 'Belum Ada Campaign Kit Aktif'}
          </h2>
          <p className="text-sm text-[#475569] mt-1.5 max-w-lg mx-auto">
            Tulis tujuan kampanye baru Anda di atas lalu klik <strong>Brief &amp; Riset Dulu</strong> atau{' '}
            <strong>Jalankan Semua</strong>.
            {campaigns.length > 0
              ? ' Campaign sebelumnya tetap aman dan bisa dibuka kembali kapan saja melalui dropdown Riwayat di pojok kanan atas.'
              : ' Tim agen AI akan menghasilkan riset audiens, naskah sosial & email, landing page, serta variasi iklan Meta & Google Ads secara berurutan.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
          {/* Kit Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6DFD5]">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#162A47] truncate">
                {activeKit.orchestratorBrief?.campaignName || activeKit.goal}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1">
                <span className="font-semibold text-[#162A47]">{activeKit.brandName}</span>
                <span aria-hidden="true">·</span>
                <span>Objective: {activeKit.adObjective}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeKit.language.toUpperCase()}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(activeKit.createdAt).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePushEntireKitToQueue}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Kirim Semua ke Queue</span>
              </button>
              <button
                type="button"
                onClick={() => exportCampaignKitToMarkdown(activeKit)}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => exportJsonFile(activeKit, `${activeKit.id}.json`)}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* Step Error Recovery Banner */}
          {stepErrors[activeResultTab] && (
            <div className="mt-5 p-4 bg-[#FEF2F0] border border-[#DF5B42]/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-[#9A3422]">
                <strong className="font-semibold">Tahap gagal dijalankan:</strong>{' '}
                {stepErrors[activeResultTab]}
              </div>
              <button
                type="button"
                disabled={isPipelineRunning}
                onClick={() => handleRetrySingleStep(activeResultTab)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-lg whitespace-nowrap shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Lanjutkan dari Tahap Ini</span>
              </button>
            </div>
          )}

          {/* Checkpoint Continuation Banner */}
          {!isPipelineRunning &&
            activeKit.orchestratorBrief &&
            activeKit.marketResearch &&
            (!activeKit.contentStrategy || !activeKit.performanceAds) && (
              <div className="mt-5 p-4 bg-[#FAF6F0] border border-[#1A7A62]/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#162A47]">
                    Checkpoint Strategi &amp; Riset Siap — Review Sebelum Produksi
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Periksa hasil Orchestrator Brief &amp; Market Researcher di bawah. Anda bisa klik <strong>Edit Manual</strong> atau revisi AI dulu sebelum membuat Copywriter &amp; Performance Ads.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleRetrySingleStep(activeKit.contentStrategy ? 'ads' : 'copy')
                  }
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap shrink-0"
                >
                  <span>Lanjutkan ke Copywriter &amp; Ads</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

          {/* TAB 1: ORCHESTRATOR BRIEF */}
          {activeResultTab === 'brief' && (
            <div className="pt-6">
              {!activeKit.orchestratorBrief ? (
                <StepPendingState
                  isRunning={stepStatuses.brief === 'running'}
                  label="Orchestrator sedang menyusun Strategic Campaign Brief..."
                  onRun={() => handleRetrySingleStep('brief')}
                />
              ) : isEditingBrief && briefDraft ? (
                <div className="space-y-5 p-5 bg-[#FAF6F0]/70 border border-[#DDD4C7] rounded-xl">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E6DFD5]">
                    <div>
                      <h3 className="text-sm font-bold text-[#162A47]">Edit Manual Orchestrator Brief</h3>
                      <p className="text-xs text-[#64748B]">
                        Perubahan di sini langsung menjadi acuan utama bagi Researcher, Copywriter, dan Ads Specialist.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingBrief(false);
                          setBriefDraft(null);
                        }}
                        className="inline-flex items-center gap-1 h-8 px-3 text-xs font-medium text-[#475569] bg-white border border-[#DDD4C7] rounded-md hover:bg-[#F7F3EC] whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Batal</span>
                      </button>
                      <button
                        type="button"
                        onClick={saveBriefManualEdit}
                        className="inline-flex items-center gap-1 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Brief</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#475569] mb-1">Nama Kampanye</label>
                    <input
                      type="text"
                      value={briefDraft.campaignName}
                      onChange={(e) => setBriefDraft({ ...briefDraft, campaignName: e.target.value })}
                      className="w-full h-9 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Core Positioning</label>
                      <textarea
                        rows={3}
                        value={briefDraft.corePositioning}
                        onChange={(e) => setBriefDraft({ ...briefDraft, corePositioning: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Primary Creative Angle</label>
                      <textarea
                        rows={3}
                        value={briefDraft.primaryAngle}
                        onChange={(e) => setBriefDraft({ ...briefDraft, primaryAngle: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Offer Framing</label>
                      <textarea
                        rows={3}
                        value={briefDraft.offerSummary}
                        onChange={(e) => setBriefDraft({ ...briefDraft, offerSummary: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Target KPIs (1 KPI per baris)</label>
                      <textarea
                        rows={3}
                        value={briefDraft.targetKpisText}
                        onChange={(e) => setBriefDraft({ ...briefDraft, targetKpisText: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E6DFD5]">
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Arahan untuk Market Researcher</label>
                      <textarea
                        rows={2}
                        value={briefDraft.researcherDir}
                        onChange={(e) => setBriefDraft({ ...briefDraft, researcherDir: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Arahan untuk Content Copywriter</label>
                      <textarea
                        rows={2}
                        value={briefDraft.copywriterDir}
                        onChange={(e) => setBriefDraft({ ...briefDraft, copywriterDir: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Arahan untuk Performance Ads</label>
                      <textarea
                        rows={2}
                        value={briefDraft.adsDir}
                        onChange={(e) => setBriefDraft({ ...briefDraft, adsDir: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#475569] mb-1">Arahan untuk SEO Writer</label>
                      <textarea
                        rows={2}
                        value={briefDraft.seoDir}
                        onChange={(e) => setBriefDraft({ ...briefDraft, seoDir: e.target.value })}
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#64748B]">
                      Blueprint strategi utama yang menjadi fondasi seluruh sub-agen.
                    </div>
                    <button
                      type="button"
                      disabled={isPipelineRunning}
                      onClick={startBriefManualEdit}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Manual</span>
                    </button>
                  </div>

                  {activeKit.orchestratorBrief.performanceInsightUsed &&
                    activeKit.orchestratorBrief.performanceInsightUsed.trim().length > 0 && (
                      <div className="p-4 bg-[#F3FAF7] border border-[#1A7A62]/35 rounded-xl flex items-start gap-3">
                        <TrendingUp className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                        <div className="text-xs text-[#162A47] leading-relaxed">
                          <span className="font-bold text-[#1A7A62] block mb-0.5">
                            Closed-Loop Learning dari Audit Performa Terakhir
                          </span>
                          {activeKit.orchestratorBrief.performanceInsightUsed}
                        </div>
                      </div>
                    )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-xs font-semibold text-[#64748B] mb-1.5">
                        Core Positioning
                      </h3>
                      <p className="text-sm text-[#162A47] leading-relaxed">
                        {activeKit.orchestratorBrief.corePositioning}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[#64748B] mb-1.5">
                        Primary Creative Angle
                      </h3>
                      <p className="text-sm text-[#162A47] leading-relaxed">
                        {activeKit.orchestratorBrief.primaryAngle}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#E6DFD5]">
                    <div>
                      <h3 className="text-xs font-semibold text-[#64748B] mb-1.5">
                        Offer Framing
                      </h3>
                      <p className="text-sm text-[#162A47] leading-relaxed">
                        {activeKit.orchestratorBrief.offerSummary}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[#64748B] mb-1.5">
                        Target KPIs
                      </h3>
                      <ul className="space-y-1.5 text-sm font-mono text-[#162A47] tabular-nums">
                        {activeKit.orchestratorBrief.targetKpis.map((kpi, i) => (
                          <li key={i}>• {kpi}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Funnel Map (Cold -> Warm -> Hot) */}
                  {activeKit.orchestratorBrief.funnelMap &&
                    activeKit.orchestratorBrief.funnelMap.length > 0 && (
                      <div className="pt-5 border-t border-[#E6DFD5]">
                        <h3 className="text-sm font-bold text-[#162A47] mb-3">
                          Peta Strategi Funnel (Cold → Warm → Hot)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {activeKit.orchestratorBrief.funnelMap.map((stage, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-bold uppercase tracking-wide text-[#D26D14]">
                                  0{idx + 1} · {stage.stage}
                                </span>
                                <span className="text-[11px] font-medium text-[#1A7A62] truncate">
                                  {stage.contentFormat}
                                </span>
                              </div>
                              <div className="text-xs font-bold text-[#162A47]">
                                {stage.objective}
                              </div>
                              <p className="text-xs text-[#334155] leading-relaxed">
                                {stage.keyMessage}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Messaging Pillars */}
                  {activeKit.orchestratorBrief.messagingPillars &&
                    activeKit.orchestratorBrief.messagingPillars.length > 0 && (
                      <div className="pt-5 border-t border-[#E6DFD5]">
                        <h3 className="text-sm font-bold text-[#162A47] mb-3">
                          Pilar Pesan Utama &amp; Bukti Pendukung
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {activeKit.orchestratorBrief.messagingPillars.map((pillar, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-2"
                            >
                              <div className="text-xs font-bold text-[#162A47]">
                                {idx + 1}. {pillar.pillar}
                              </div>
                              <p className="text-xs text-[#334155] leading-relaxed">
                                <span className="font-semibold text-[#475569]">Bukti: </span>
                                {pillar.proofPoint}
                              </p>
                              <p className="text-xs text-[#1A7A62] font-medium pt-1 border-t border-[#F1ECE4]">
                                Arah CTA: {pillar.ctaDirection}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Channel Priority & Campaign Guardrails */}
                  {((activeKit.orchestratorBrief.channelPriority &&
                    activeKit.orchestratorBrief.channelPriority.length > 0) ||
                    activeKit.orchestratorBrief.campaignGuardrails) && (
                    <div className="pt-5 border-t border-[#E6DFD5] grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {activeKit.orchestratorBrief.channelPriority &&
                        activeKit.orchestratorBrief.channelPriority.length > 0 && (
                          <div>
                            <h3 className="text-sm font-bold text-[#162A47] mb-3">
                              Prioritas Kanal Eksekusi
                            </h3>
                            <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                                    <th className="py-2 px-3 font-semibold">Kanal</th>
                                    <th className="py-2 px-3 font-semibold">Peran</th>
                                    <th className="py-2 px-3 font-semibold">Alasan Strategis</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E6DFD5]">
                                  {activeKit.orchestratorBrief.channelPriority.map((ch, idx) => (
                                    <tr key={idx}>
                                      <td className="py-2.5 px-3 font-bold text-[#162A47] whitespace-nowrap">
                                        {ch.channel}
                                      </td>
                                      <td
                                        className={`py-2.5 px-3 font-mono font-semibold whitespace-nowrap ${
                                          ch.role.toLowerCase().includes('primary')
                                            ? 'text-[#1A7A62]'
                                            : 'text-[#64748B]'
                                        }`}
                                      >
                                        {ch.role}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#334155]">{ch.rationale}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                      {activeKit.orchestratorBrief.campaignGuardrails && (
                        <div>
                          <h3 className="text-sm font-bold text-[#162A47] mb-3 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-[#1A7A62]" />
                            <span>Campaign Guardrails</span>
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 bg-[#F3FAF7] border border-[#1A7A62]/30 rounded-xl">
                              <div className="font-bold text-[#1A7A62] mb-1.5">Wajib Ditekankan</div>
                              <ul className="space-y-1 text-[#162A47]">
                                {activeKit.orchestratorBrief.campaignGuardrails.doEmphasize.map(
                                  (item, idx) => (
                                    <li key={idx}>• {item}</li>
                                  )
                                )}
                              </ul>
                            </div>
                            <div className="p-3.5 bg-[#FEF6F4] border border-[#DF5B42]/30 rounded-xl">
                              <div className="font-bold text-[#B93822] mb-1.5">Hindari Angle Ini</div>
                              <ul className="space-y-1 text-[#7F1D1D]">
                                {activeKit.orchestratorBrief.campaignGuardrails.avoidAngles.map(
                                  (item, idx) => (
                                    <li key={idx}>• {item}</li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-5 border-t border-[#E6DFD5]">
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Delegasi Tugas ke Sub-Agen
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { title: '01. Market Researcher', body: activeKit.orchestratorBrief.agentDirectives.researcher, accent: 'teal' },
                        { title: '02. Content Copywriter', body: activeKit.orchestratorBrief.agentDirectives.copywriter, accent: 'orange' },
                        { title: '03. Performance Ads Specialist', body: activeKit.orchestratorBrief.agentDirectives.adsSpecialist, accent: 'teal' },
                        { title: '04. SEO & Blog Writer', body: activeKit.orchestratorBrief.agentDirectives.seoWriter, accent: 'orange' },
                      ].map((dir) => (
                        <div
                          key={dir.title}
                          className={`p-4 bg-white rounded-xl border ${
                            dir.accent === 'teal' ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`block w-7 h-1 rounded-full mb-2.5 ${
                              dir.accent === 'teal' ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                            }`}
                          />
                          <div className="text-xs font-bold text-[#162A47]">{dir.title}</div>
                          <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">{dir.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <RefineBar
                    agentLabel="Orchestrator / Marketing Director"
                    revisionCount={activeKit.revisionCounts.orchestrator ?? 0}
                    isRevising={revisingAgent === 'orchestrator'}
                    error={revisionError.orchestrator}
                    suggestions={[
                      'Pertajam diferensiasi dari kompetitor utama',
                      'Fokuskan KPI pada akuisisi pembeli pertama',
                      'Buat sudut pandang lebih emosional dan mendesak',
                    ]}
                    onRevise={(fb) => handleReviseAgent('orchestrator', fb)}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MARKET RESEARCH */}
          {activeResultTab === 'research' && (
            <div className="pt-6">
              {!activeKit.marketResearch ? (
                <StepPendingState
                  isRunning={stepStatuses.research === 'running'}
                  label="Market Researcher sedang memetakan persona, VoC, celah kompetitor, dan tren..."
                  onRun={() => handleRetrySingleStep('research')}
                />
              ) : (
                <div className="space-y-8">
                  {/* Grounding Status & Manual Edit Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E6DFD5]">
                    <div className="flex items-start sm:items-center gap-2.5 text-xs">
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full shrink-0 mt-1 sm:mt-0 ${
                          activeKit.marketResearch.groundingStatus === 'live_web' ||
                          (activeKit.marketResearch.sources &&
                            activeKit.marketResearch.sources.length > 0)
                            ? 'bg-[#1A7A62]'
                            : activeKit.marketResearch.groundingStatus === 'fallback_no_sources'
                              ? 'bg-[#E87D1E]'
                              : 'bg-[#94A3B8]'
                        }`}
                      />
                      <div className="text-[#334155] leading-relaxed">
                        <span className="font-bold text-[#162A47]">
                          {activeKit.marketResearch.groundingStatus === 'live_web' ||
                          (activeKit.marketResearch.sources &&
                            activeKit.marketResearch.sources.length > 0)
                            ? 'Live Web Grounding Aktif'
                            : activeKit.marketResearch.groundingStatus === 'fallback_no_sources'
                              ? 'Mode Fallback (Tanpa Sumber Web Terverifikasi)'
                              : 'Mode Brand Brain Internal'}
                        </span>
                        {activeKit.marketResearch.marketRegion && (
                          <>
                            <span className="mx-1.5 text-[#94A3B8]" aria-hidden="true">·</span>
                            <span className="font-medium text-[#162A47]">
                              Wilayah: {activeKit.marketResearch.marketRegion}
                            </span>
                          </>
                        )}
                        {activeKit.marketResearch.groundingSummary && (
                          <span className="block sm:inline sm:ml-1.5 text-[#64748B]">
                            — {activeKit.marketResearch.groundingSummary}
                          </span>
                        )}
                      </div>
                    </div>

                    {!isEditingResearch ? (
                      <button
                        type="button"
                        disabled={isPipelineRunning}
                        onClick={startResearchManualEdit}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Hooks &amp; Tren</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingResearch(false);
                            setResearchDraft(null);
                          }}
                          className="inline-flex items-center gap-1 h-8 px-3 text-xs font-medium text-[#475569] bg-white border border-[#DDD4C7] rounded-md whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                        <button
                          type="button"
                          onClick={saveResearchManualEdit}
                          className="inline-flex items-center gap-1 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Riset</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditingResearch && researchDraft && (
                    <div className="p-4 bg-[#FAF6F0]/80 border border-[#DDD4C7] rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#162A47] mb-1.5">
                          Edit Scroll-Stopping Hooks (1 hook per baris)
                        </label>
                        <textarea
                          rows={6}
                          value={researchDraft.contentHooksText}
                          onChange={(e) =>
                            setResearchDraft({ ...researchDraft, contentHooksText: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#162A47] mb-1.5">
                          Edit Tren Pasar Terdeteksi (1 tren per baris)
                        </label>
                        <textarea
                          rows={6}
                          value={researchDraft.marketTrendsText}
                          onChange={(e) =>
                            setResearchDraft({ ...researchDraft, marketTrendsText: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Audience Personas
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeKit.marketResearch.personas.map((persona, idx) => (
                        <div
                          key={idx}
                          className={`p-4 bg-white rounded-xl border space-y-2.5 ${
                            idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`block w-7 h-1 rounded-full ${
                              idx % 2 === 0 ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                            }`}
                          />
                          <div className="text-sm font-bold text-[#162A47]">{persona.name}</div>
                          <p className="text-xs text-[#334155] leading-relaxed">{persona.profile}</p>
                          <div className="pt-2 border-t border-[#E6DFD5] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <div className="font-semibold text-[#162A47] mb-1">Keinginan Utama</div>
                              <ul className="space-y-1 text-[#334155]">
                                {persona.keyDesires.map((d, i) => (
                                  <li key={i}>• {d}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="font-semibold text-[#162A47] mb-1">Keraguan / Objection</div>
                              <ul className="space-y-1 text-[#334155]">
                                {persona.buyingObjections.map((o, i) => (
                                  <li key={i}>• {o}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Voice of Customer (VoC) */}
                  {activeKit.marketResearch.voiceOfCustomer &&
                    activeKit.marketResearch.voiceOfCustomer.length > 0 && (
                      <div className="pt-6 border-t border-[#E6DFD5]">
                        <h3 className="text-sm font-bold text-[#162A47] mb-3">
                          Voice of Customer (Bahasa &amp; Pertanyaan Asli Audiens)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activeKit.marketResearch.voiceOfCustomer.map((voc, idx) => {
                            const vocKey = `${activeKit.id}-voc-${idx}`;
                            const isVocQueued = Boolean(queuedVocKeys[vocKey]);
                            return (
                              <div
                                key={idx}
                                className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <p className="text-sm font-medium text-[#162A47] italic leading-snug">
                                    &ldquo;{voc.quoteOrQuestion}&rdquo;
                                  </p>
                                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-0.5 sm:gap-1.5 text-xs text-[#64748B]">
                                    <span className="font-semibold text-[#1A7A62]">{voc.sourceContext}</span>
                                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                                    <span>Emosi: {voc.underlyingEmotion}</span>
                                  </div>
                                </div>
                                <div className="pt-2.5 border-t border-[#E6DFD5]/80 flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => copyText(vocKey, `“${voc.quoteOrQuestion}”`)}
                                    className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-md hover:bg-[#F7F3EC] whitespace-nowrap transition-colors"
                                  >
                                    {copiedId === vocKey ? (
                                      <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                    <span>{copiedId === vocKey ? 'Disalin' : 'Salin'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isVocQueued}
                                    onClick={() => {
                                      onAddQueueItems([
                                        buildQueueItemFromVoiceOfCustomer(voc, {
                                          campaignId: activeKit.id,
                                          brandName: activeKit.brandName,
                                          revisionCount: activeKit.revisionCounts.researcher ?? 0,
                                        }),
                                      ]);
                                      setQueuedVocKeys((prev) => ({ ...prev, [vocKey]: true }));
                                      onNotify(
                                        'Kutipan Voice of Customer masuk ke Content Queue dengan Cover siap edit di Visual Studio.'
                                      );
                                    }}
                                    className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                                      isVocQueued
                                        ? 'bg-[#E6F4F0] text-[#1A7A62] border border-[#1A7A62]/30'
                                        : 'text-white bg-[#1A7A62] hover:bg-[#14634F]'
                                    }`}
                                  >
                                    {isVocQueued ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Di Queue</span>
                                      </>
                                    ) : (
                                      <>
                                        <PlusCircle className="w-3.5 h-3.5" />
                                        <span>Jadikan Hook → Queue</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  {/* Objection-Handling Matrix */}
                  {activeKit.marketResearch.objectionMatrix &&
                    activeKit.marketResearch.objectionMatrix.length > 0 && (
                      <div className="pt-6 border-t border-[#E6DFD5]">
                        <h3 className="text-sm font-bold text-[#162A47] mb-3">
                          Matriks Penanganan Keraguan (Objection-Handling Matrix)
                        </h3>
                        {/* Mobile stacked cards */}
                        <div className="md:hidden space-y-3">
                          {activeKit.marketResearch.objectionMatrix.map((row, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl space-y-2.5 text-xs"
                            >
                              <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                                  Keraguan Audiens
                                </div>
                                <div className="text-sm font-bold text-[#162A47] mt-0.5 leading-snug">
                                  {row.objection}
                                </div>
                              </div>
                              <div className="pt-2 border-t border-[#E6DFD5]/80 space-y-2">
                                <div>
                                  <span className="font-semibold text-[#475569]">Akar Kekhawatiran: </span>
                                  <span className="text-[#475569] leading-relaxed">{row.rootFear}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-[#162A47]">Rebuttal Terbaik: </span>
                                  <span className="text-[#162A47] font-medium leading-relaxed">
                                    {row.winningRebuttal}
                                  </span>
                                </div>
                                <div>
                                  <span className="font-semibold text-[#1A7A62]">Sudut Bukti: </span>
                                  <span className="text-[#1A7A62] leading-relaxed">{row.proofAngle}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop table */}
                        <div className="hidden md:block overflow-x-auto border border-[#E6DFD5] rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                                <th className="py-2.5 px-4 font-semibold">Keraguan Audiens</th>
                                <th className="py-2.5 px-4 font-semibold">Akar Kekhawatiran</th>
                                <th className="py-2.5 px-4 font-semibold">Rebuttal Terbaik</th>
                                <th className="py-2.5 px-4 font-semibold">Sudut Bukti (Proof)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6DFD5]">
                              {activeKit.marketResearch.objectionMatrix.map((row, idx) => (
                                <tr key={idx} className="hover:bg-[#FAF6F0]/60 align-top">
                                  <td className="py-3 px-4 font-bold text-[#162A47]">{row.objection}</td>
                                  <td className="py-3 px-4 text-[#475569]">{row.rootFear}</td>
                                  <td className="py-3 px-4 text-[#162A47] font-medium">{row.winningRebuttal}</td>
                                  <td className="py-3 px-4 text-[#1A7A62]">{row.proofAngle}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                  <div className="pt-6 border-t border-[#E6DFD5]">
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Analisis Celah Kompetitor
                    </h3>

                    {/* Mobile stacked cards */}
                    <div className="md:hidden space-y-3">
                      {activeKit.marketResearch.competitorGaps.map((gap, idx) => (
                        <div
                          key={idx}
                          className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl space-y-2.5 text-xs"
                        >
                          <div className="text-sm font-bold text-[#162A47] leading-snug">
                            {gap.competitor}
                          </div>
                          <div className="pt-2 border-t border-[#E6DFD5]/80 space-y-2">
                            <div>
                              <div className="text-[11px] font-semibold text-[#64748B]">
                                Positioning Saat Ini
                              </div>
                              <p className="text-[#334155] mt-0.5 leading-relaxed">{gap.positioning}</p>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-[#1A7A62]">
                                Celah Peluang untuk {activeBrand.brandName}
                              </div>
                              <p className="text-[#162A47] font-medium mt-0.5 leading-relaxed">
                                {gap.opportunityGap}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto border border-[#E6DFD5] rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                            <th className="py-2.5 px-4 font-semibold">Kompetitor</th>
                            <th className="py-2.5 px-4 font-semibold">Positioning Saat Ini</th>
                            <th className="py-2.5 px-4 font-semibold">Celah Peluang untuk {activeBrand.brandName}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E6DFD5]">
                          {activeKit.marketResearch.competitorGaps.map((gap, idx) => (
                            <tr key={idx} className="hover:bg-[#FAF6F0]/70 align-top">
                              <td className="py-3 px-4 font-bold text-[#162A47] min-w-[160px] max-w-[240px]">
                                {gap.competitor}
                              </td>
                              <td className="py-3 px-4 text-[#334155]">{gap.positioning}</td>
                              <td className="py-3 px-4 text-[#162A47]">{gap.opportunityGap}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#E6DFD5] grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#162A47] mb-3">
                        Ide Sudut Pandang Kampanye
                      </h3>
                      <div className="space-y-3">
                        {activeKit.marketResearch.campaignAngles.map((angle, idx) => (
                          <div key={idx} className="pb-3 border-b border-[#E6DFD5] last:border-b-0 space-y-1.5">
                            <div className="text-sm font-bold text-[#162A47] leading-snug">
                              {idx + 1}. {angle.angleTitle}
                            </div>
                            <div className="text-xs font-medium text-[#1A7A62] leading-snug">
                              Pemicu Emosi: {angle.emotionalTrigger}
                            </div>
                            <p className="text-xs text-[#475569] leading-relaxed">
                              {angle.rationale}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-5 pt-4 border-t border-[#E6DFD5]">
                        <div className="text-xs font-bold text-[#162A47] mb-2">
                          Tren Pasar Terdeteksi
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#334155] leading-relaxed">
                          {activeKit.marketResearch.marketTrends.map((trend, idx) => (
                            <li key={idx}>• {trend}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#162A47] mb-3">
                        {activeKit.marketResearch.categorizedHooks &&
                        activeKit.marketResearch.categorizedHooks.length > 0
                          ? 'Scroll-Stopping Hooks + Arah Visual 3 Detik Pertama'
                          : 'Scroll-Stopping Hooks'}
                      </h3>

                      {activeKit.marketResearch.categorizedHooks &&
                      activeKit.marketResearch.categorizedHooks.length > 0 ? (
                        <div className="space-y-3">
                          {activeKit.marketResearch.categorizedHooks.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-[#D26D14]">
                                    0{idx + 1} · {item.category}
                                  </span>
                                  <p className="text-sm font-semibold text-[#162A47] mt-0.5 leading-snug">
                                    {item.hook}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(
                                      `cathook-${idx}`,
                                      `${item.hook}\n[3s Visual: ${item.visualOpening3Sec}]`
                                    )
                                  }
                                  aria-label="Salin hook dan arah visual"
                                  className="p-1.5 text-[#64748B] hover:text-[#162A47] shrink-0"
                                >
                                  {copiedId === `cathook-${idx}` ? (
                                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                              <div className="text-xs text-[#475569] leading-relaxed">
                                <span className="font-semibold text-[#1A7A62]">Visual 3 Detik: </span>
                                {item.visualOpening3Sec}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <ol className="space-y-2 text-sm text-[#162A47]">
                          {activeKit.marketResearch.contentHooks.map((hook, idx) => (
                            <li
                              key={idx}
                              className="flex items-start justify-between gap-3 py-2 border-b border-[#E6DFD5] last:border-b-0"
                            >
                              <span className="leading-snug">
                                <span className="font-mono text-xs text-[#D26D14] font-semibold mr-2 tabular-nums">
                                  0{idx + 1}
                                </span>
                                {hook}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyText(`hook-${idx}`, hook)}
                                aria-label="Salin hook"
                                className="p-1.5 text-[#64748B] hover:text-[#162A47] shrink-0"
                              >
                                {copiedId === `hook-${idx}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>

                  {activeKit.marketResearch.sources && activeKit.marketResearch.sources.length > 0 && (
                    <div className="pt-5 border-t border-[#E6DFD5]">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#162A47] mb-2.5">
                        <Globe className="w-3.5 h-3.5 text-[#1A7A62]" />
                        <span>Sumber Referensi Live Web &amp; URL Context Grounding</span>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeKit.marketResearch.sources.map((src, idx) => (
                          <li key={idx}>
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-[#1A7A62] hover:underline truncate max-w-full"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <RefineBar
                    agentLabel="Market & Trend Researcher"
                    revisionCount={activeKit.revisionCounts.researcher ?? 0}
                    isRevising={revisingAgent === 'researcher'}
                    error={revisionError.researcher}
                    suggestions={[
                      'Buat hook jauh lebih tajam dan menyentuh rasa frustrasi audiens',
                      'Tambahkan persona pembeli skeptis yang sensitif harga',
                      'Perdalam analisis kelemahan kompetitor lokal & objection matrix',
                    ]}
                    onRevise={(fb) => handleReviseAgent('researcher', fb)}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONTENT COPYWRITER */}
          {activeResultTab === 'copy' && (
            <div className="pt-6">
              {!activeKit.contentStrategy ? (
                <StepPendingState
                  isRunning={stepStatuses.copy === 'running'}
                  label="Copywriter sedang menulis naskah Instagram, TikTok, LinkedIn, Email & Landing Page..."
                  onRun={() => handleRetrySingleStep('copy')}
                />
              ) : (
                <div className="space-y-8">
                  {activeKit.contentStrategy.evidencePack && (
                    <ContentEvidencePackCard evidencePack={activeKit.contentStrategy.evidencePack} />
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Social Media Scripts &amp; Captions ({activeKit.contentStrategy.socialPosts.length} Naskah)
                    </h3>
                    <div className="space-y-4">
                      {activeKit.contentStrategy.socialPosts.map((post, idx) => {
                        const fullCopy = `${post.hook}\n\n${post.body}\n\n${post.cta}\n\n${post.hashtags.join(' ')}`;
                        return (
                          <div
                            key={idx}
                            className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs text-[#475569]">
                                <span className="font-bold text-[#162A47]">{post.platform}</span>
                                <span aria-hidden="true">·</span>
                                <span>{post.format}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyText(`soc-${idx}`, fullCopy)}
                                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-md hover:bg-[#F7F3EC] whitespace-nowrap"
                                >
                                  {copiedId === `soc-${idx}` ? (
                                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedId === `soc-${idx}` ? 'Disalin' : 'Salin'}</span>
                                </button>
                                <a
                                  href={
                                    buildBusinessMachineMicroToolDeepLink(activeBrand, {
                                      channel: `${post.platform} ${post.format}`.trim(),
                                      title: post.hook,
                                      hook: post.hook,
                                      body: post.body,
                                      cta: post.cta,
                                    }).url
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Jadikan konten ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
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
                                      buildQueueItemFromSocial(post, {
                                        campaignId: activeKit.id,
                                        brandName: activeKit.brandName,
                                        revisionCount: activeKit.revisionCounts.copywriter ?? 0,
                                      }),
                                    ]);
                                    onNotify(`Konten ${post.platform} ditambahkan ke Content Queue.`);
                                  }}
                                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                  <span>Ke Queue</span>
                                </button>
                              </div>
                            </div>

                            <div className="text-sm font-bold text-[#162A47]">
                              {post.hook}
                            </div>

                            {Array.isArray(post.abHooks) && post.abHooks.length > 0 && (
                              <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                                    <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                                    <span>
                                      Variasi A/B Testing Hook ({post.abHooks.length} Varian)
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-[#64748B]">
                                    Uji 3 detik pertama agar mudah menemukan Winning Hook
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                  {post.abHooks.map((variant, vIdx) => {
                                    const isCurrentMain =
                                      variant.hook.trim().toLowerCase() ===
                                      post.hook.trim().toLowerCase();
                                    return (
                                      <div
                                        key={`${idx}-ab-${vIdx}`}
                                        className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                                          isCurrentMain
                                            ? 'bg-[#EEF7F4] border-[#1A7A62]/50'
                                            : 'bg-[#FAF6F0]/70 border-[#E6DFD5]'
                                        }`}
                                      >
                                        <div className="space-y-1.5">
                                          <div className="flex items-center justify-between gap-1.5">
                                            <span className="text-[11px] font-bold text-[#162A47]">
                                              {variant.label}
                                            </span>
                                            <span className="text-[10px] font-medium text-[#64748B] truncate max-w-[120px]">
                                              {variant.angle}
                                            </span>
                                          </div>
                                          <p className="text-xs font-semibold text-[#162A47] leading-snug">
                                            “{variant.hook}”
                                          </p>
                                          {variant.visualOpening3Sec && (
                                            <p className="text-[11px] text-[#475569] leading-relaxed">
                                              <span className="font-semibold text-[#162A47]">
                                                Visual 3s:{' '}
                                              </span>
                                              {variant.visualOpening3Sec}
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#E6DFD5]/80">
                                          <button
                                            type="button"
                                            disabled={isCurrentMain}
                                            onClick={() => handleApplyAbHookToPost(idx, variant)}
                                            className={`inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold rounded-md transition-colors ${
                                              isCurrentMain
                                                ? 'bg-[#1A7A62] text-white cursor-default'
                                                : 'bg-white text-[#162A47] border border-[#DDD4C7] hover:bg-[#F7F3EC]'
                                            }`}
                                          >
                                            {isCurrentMain && <Check className="w-3 h-3" />}
                                            <span>
                                              {isCurrentMain ? 'Dipakai' : 'Pakai Hook Ini'}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSendAbHookVariantToQueue(post, variant)
                                            }
                                            className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#14634F] bg-[#EEF7F4] hover:bg-[#DDF0EA] border border-[#B6DDD2] rounded-md transition-colors"
                                          >
                                            <PlusCircle className="w-3 h-3" />
                                            <span>Ke Queue</span>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed">
                              {post.body}
                            </p>
                            <div className="pt-2 border-t border-[#E6DFD5] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div>
                                <span className="font-semibold text-[#162A47]">CTA: </span>
                                <span className="text-[#334155]">{post.cta}</span>
                              </div>
                              <div>
                                <span className="font-semibold text-[#162A47]">Visual: </span>
                                <span className="text-[#334155]">{post.visualDirection}</span>
                              </div>
                            </div>
                            <div className="text-xs font-mono text-[#64748B]">
                              {post.hashtags.join(' ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {activeKit.contentStrategy.emailSequence.length > 0 ? (
                    <div className="pt-6 border-t border-[#E6DFD5]">
                      <h3 className="text-sm font-bold text-[#162A47] mb-3">
                        Email Sequence ({activeKit.contentStrategy.emailSequence.length}-Part Drip)
                      </h3>
                      <div className="space-y-4">
                        {activeKit.contentStrategy.emailSequence.map((email) => (
                          <div
                            key={email.emailNumber}
                            className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs text-[#475569]">
                                <span className="font-mono font-bold text-[#162A47] tabular-nums">
                                  Email #{email.emailNumber}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{email.stage}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onAddQueueItems([
                                    buildQueueItemFromEmail(email, {
                                      campaignId: activeKit.id,
                                      brandName: activeKit.brandName,
                                      revisionCount: activeKit.revisionCounts.copywriter ?? 0,
                                    }),
                                  ]);
                                  onNotify(`Email #${email.emailNumber} ditambahkan ke Content Queue.`);
                                }}
                                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Ke Queue</span>
                              </button>
                            </div>
                            <div className="text-sm font-bold text-[#162A47]">
                              Subject: {email.subjectLine}
                            </div>
                            <div className="text-xs text-[#64748B]">Preview: {email.previewText}</div>
                            <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed pt-1">
                              {email.bodyMarkdown}
                            </p>
                            <div className="text-xs font-semibold text-[#D26D14] pt-2 border-t border-[#E6DFD5]">
                              Tombol CTA: {email.ctaLabel}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {activeKit.contentStrategy.landingPage?.heroHeadline?.trim() ? (
                    <div className="pt-6 border-t border-[#E6DFD5]">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-sm font-bold text-[#162A47]">
                          Landing Page Conversion Copy
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            onAddQueueItems([
                              buildQueueItemFromLandingPage(activeKit.contentStrategy!.landingPage, {
                                campaignId: activeKit.id,
                                brandName: activeKit.brandName,
                                revisionCount: activeKit.revisionCounts.copywriter ?? 0,
                              }),
                            ]);
                            onNotify('Copy Landing Page ditambahkan ke Content Queue.');
                          }}
                          className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Ke Queue</span>
                        </button>
                      </div>
                      <div className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-4">
                        <div>
                          <div className="text-base font-bold text-[#162A47]">
                            {activeKit.contentStrategy.landingPage.heroHeadline}
                          </div>
                          <p className="text-sm text-[#475569] mt-1 leading-relaxed">
                            {activeKit.contentStrategy.landingPage.heroSubheadline}
                          </p>
                        </div>
                        <ul className="space-y-1.5 text-sm text-[#162A47]">
                          {activeKit.contentStrategy.landingPage.valueBullets.map((b, i) => (
                            <li key={i}>• {b}</li>
                          ))}
                        </ul>
                        <div className="text-xs text-[#475569]">
                          <strong className="text-[#162A47]">Arahan Social Proof:</strong>{' '}
                          {activeKit.contentStrategy.landingPage.socialProofPrompt}
                        </div>
                        <div className="pt-3 border-t border-[#E6DFD5] space-y-2.5">
                          <div className="text-xs font-bold text-[#162A47]">FAQ Penjawab Keraguan</div>
                          {activeKit.contentStrategy.landingPage.faqItems.map((faq, idx) => (
                            <div key={idx} className="text-xs">
                              <div className="font-semibold text-[#162A47]">{faq.question}</div>
                              <div className="text-[#475569] mt-0.5">{faq.answer}</div>
                            </div>
                          ))}
                        </div>
                        <div className="text-xs font-bold text-[#D26D14]">
                          Primary CTA: {activeKit.contentStrategy.landingPage.primaryCta}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <RefineBar
                    agentLabel="Content Strategist & Copywriter"
                    revisionCount={activeKit.revisionCounts.copywriter ?? 0}
                    isRevising={revisingAgent === 'copywriter'}
                    error={revisionError.copywriter}
                    suggestions={[
                      'Buat hook TikTok dan Instagram lebih provokatif',
                      'Persingkat semua email agar lebih punchy di bawah 120 kata',
                      'Tambahkan nuansa storytelling personal di postingan LinkedIn',
                    ]}
                    onRevise={(fb) => handleReviseAgent('copywriter', fb)}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PERFORMANCE ADS */}
          {activeResultTab === 'ads' && (
            <div className="pt-6">
              {!activeKit.performanceAds ? (
                <StepPendingState
                  isRunning={stepStatuses.ads === 'running'}
                  label="Performance Ads Specialist sedang merancang variasi Meta Ads & Google Ads (AIDA/PAS)..."
                  onRun={() => handleRetrySingleStep('ads')}
                />
              ) : (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Meta Ads Variations (AIDA / PAS + Creative Brief)
                    </h3>
                    <div className="space-y-4">
                      {activeKit.performanceAds.metaAds.map((ad, idx) => (
                        <div
                          key={idx}
                          className={`p-5 bg-white rounded-xl border space-y-4 ${
                            idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs text-[#475569]">
                              <span
                                aria-hidden="true"
                                className={`inline-block w-5 h-1 rounded-full ${
                                  idx % 2 === 0 ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                                }`}
                              />
                              <span className="font-bold text-[#162A47]">{ad.variationName}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold text-[#1A7A62]">{ad.framework}</span>
                              <span aria-hidden="true">·</span>
                              <span>CTA: {ad.ctaButton}</span>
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
                                title="Jadikan variasi iklan ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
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
                                      campaignId: activeKit.id,
                                      brandName: activeKit.brandName,
                                      revisionCount: activeKit.revisionCounts.ads ?? 0,
                                    }),
                                  ]);
                                  onNotify(`Meta Ad "${ad.variationName}" ditambahkan ke Content Queue.`);
                                }}
                                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Ke Queue</span>
                              </button>
                            </div>
                          </div>

                          <div>
                            <div className="text-sm font-bold text-[#162A47]">{ad.headline}</div>
                            <div className="text-xs text-[#64748B] mt-0.5">{ad.description}</div>
                            <p className="text-sm text-[#334155] whitespace-pre-line leading-relaxed mt-2">
                              {ad.primaryText}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E6DFD5] text-xs">
                            <div className="space-y-1.5">
                              <div className="font-bold text-[#162A47]">
                                Creative Brief ({ad.creativeBrief.format})
                              </div>
                              <p className="text-[#334155]">
                                <strong className="text-[#162A47]">3-Detik Pertama:</strong>{' '}
                                {ad.creativeBrief.visualHookFirst3Sec}
                              </p>
                              <p className="text-[#334155] leading-relaxed">
                                {ad.creativeBrief.scriptOutline}
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <div className="font-bold text-[#162A47]">Saran Targeting</div>
                              <p className="text-[#334155]">
                                <strong className="text-[#162A47]">Interests:</strong>{' '}
                                {ad.targetingSuggestions.interests.join(', ')}
                              </p>
                              <p className="text-[#334155]">
                                <strong className="text-[#162A47]">Lookalike:</strong>{' '}
                                {ad.targetingSuggestions.lookalikeIdea}
                              </p>
                              <p className="text-[#334155]">
                                <strong className="text-[#162A47]">Placements:</strong>{' '}
                                {ad.targetingSuggestions.placements.join(', ')}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#E6DFD5]">
                    <h3 className="text-sm font-bold text-[#162A47] mb-3">
                      Google Search Ads Variations
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeKit.performanceAds.googleAds.map((ad, idx) => (
                        <div
                          key={idx}
                          className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs">
                              <span className="font-bold text-[#162A47]">{ad.variationName}</span>
                              <span className="mx-1.5 text-[#94A3B8]">·</span>
                              <span className="font-mono text-[#1A7A62]">{ad.framework}</span>
                            </div>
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
                                title="Jadikan variasi iklan ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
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
                                      campaignId: activeKit.id,
                                      brandName: activeKit.brandName,
                                      revisionCount: activeKit.revisionCounts.ads ?? 0,
                                    }),
                                  ]);
                                  onNotify(`Google Ad "${ad.variationName}" ditambahkan ke Content Queue.`);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Ke Queue</span>
                              </button>
                            </div>
                          </div>

                          <div className="text-sm font-bold text-[#162A47] leading-snug">
                            {ad.headlines.join(' | ')}
                          </div>
                          <div className="space-y-1 text-xs text-[#334155]">
                            {ad.descriptions.map((d, i) => (
                              <p key={i}>{d}</p>
                            ))}
                          </div>
                          <div className="pt-2 border-t border-[#E6DFD5] text-xs space-y-1">
                            <div>
                              <span className="font-semibold text-[#162A47]">Sitelinks: </span>
                              <span className="text-[#475569]">{ad.sitelinks.join(' · ')}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-[#162A47]">Keywords: </span>
                              <span className="font-mono text-[#475569]">
                                {ad.keywordTargets.join(', ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <RefineBar
                    agentLabel="Performance Ads Specialist"
                    revisionCount={activeKit.revisionCounts.ads ?? 0}
                    isRevising={revisingAgent === 'ads'}
                    error={revisionError.ads}
                    suggestions={[
                      'Buat variasi PAS lebih agresif pada 2 kalimat pertama primary text',
                      'Fokuskan creative brief untuk format UGC creator berdurasi 15 detik',
                      'Tambahkan kata kunci Google Ads dengan niat beli (transactional) lebih tinggi',
                    ]}
                    onRevise={(fb) => handleReviseAgent('ads', fb)}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 5: OPTIONAL SEO */}
          {activeResultTab === 'seo' && (
            <div className="pt-6">
              {!activeKit.seoContent ? (
                <StepPendingState
                  isRunning={stepStatuses.seo === 'running'}
                  label="SEO & Blog Writer sedang menyusun klaster keyword dan artikel organik..."
                  onRun={() => handleRetrySingleStep('seo')}
                />
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-bold text-[#162A47]">
                        {activeKit.seoContent.metaTags.titleTag}
                      </div>
                      <div className="text-xs font-mono text-[#1A7A62] mt-0.5">
                        /{activeKit.seoContent.metaTags.slug}
                      </div>
                      <p className="text-xs text-[#475569] mt-1">
                        {activeKit.seoContent.metaTags.metaDescription}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onAddQueueItems([
                          buildQueueItemFromSeo(activeKit.seoContent!, {
                            campaignId: activeKit.id,
                            brandName: activeKit.brandName,
                            revisionCount: activeKit.revisionCounts.seo ?? 0,
                          }),
                        ]);
                        onNotify('Artikel SEO ditambahkan ke Content Queue.');
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Kirim Artikel ke Queue</span>
                    </button>
                  </div>

                  {activeKit.seoContent.evidencePack && (
                    <ContentEvidencePackCard evidencePack={activeKit.seoContent.evidencePack} />
                  )}

                  <div className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl max-h-[480px] overflow-y-auto">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-[#162A47] leading-relaxed">
                      {activeKit.seoContent.fullArticleMarkdown}
                    </pre>
                  </div>

                  <RefineBar
                    agentLabel="SEO & Blog Writer"
                    revisionCount={activeKit.revisionCounts.seo ?? 0}
                    isRevising={revisingAgent === 'seo'}
                    error={revisionError.seo}
                    suggestions={[
                      'Tambahkan tabel perbandingan dan FAQ di akhir artikel',
                      'Perkuat integrasi produk secara lebih natural pada bagian solusi',
                      'Buat judul dan meta description lebih mengundang klik (CTR tinggi)',
                    ]}
                    onRevise={(fb) => handleReviseAgent('seo', fb)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StepPendingState({
  isRunning,
  label,
  onRun,
}: {
  isRunning: boolean;
  label: string;
  onRun: () => void;
}) {
  return (
    <div className="py-12 text-center space-y-3">
      {isRunning ? (
        <>
          <Loader2 className="w-6 h-6 text-[#E87D1E] animate-spin mx-auto" />
          <p className="text-sm text-[#334155]">{label}</p>
        </>
      ) : (
        <>
          <p className="text-sm text-[#475569]">Tahap ini belum memiliki output pada kampanye aktif.</p>
          <button
            type="button"
            onClick={onRun}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Jalankan Tahap Ini</span>
          </button>
        </>
      )}
    </div>
  );
}
