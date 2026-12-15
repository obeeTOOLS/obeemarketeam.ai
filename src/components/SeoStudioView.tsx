import {
  Archive,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  ClipboardPaste,
  Code2,
  Copy,
  Download,
  FileDown,
  FileText,
  Film,
  FolderOpen,
  Inbox,
  Loader2,
  MessageSquareText,
  MonitorPlay,
  Play,
  PlusCircle,
  Scissors,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  requestAgentRevision,
  requestManualArticleSeoOptimize,
  requestSeoArticle,
} from '../lib/apiClient';
import {
  buildQueueItemFromSeo,
  isSavedSeoQueueItem,
  parseSeoContentFromQueueItem,
} from '../lib/exporters';
import { buildSeoArticleBodyHtml, downloadSeoHtmlFile } from '../lib/seoHtmlExporter';
import type {
  ArticleToReelsOutput,
  BrandBrain,
  CampaignKit,
  ContentEvidenceAngle,
  ContentQueueItem,
  FacebookEditorialSummaryOutput,
  OutputLanguage,
  SeoContentOutput,
  SeoManualOptimizeMode,
  SeoOutputFormat,
} from '../shared/marketingTypes';
import { ArticleToReelsPanel } from './ArticleToReelsPanel';
import { computeOverallVpVerdict, verdictBadgeStyles } from './BrandVpArchitectSection';
import {
  ContentEvidencePackCard,
  ContentSourceGroundingControl,
  parseContentReferenceUrls,
} from './ContentGroundingPanels';
import { FacebookEditorialPanel } from './FacebookEditorialPanel';
import { RefineBar } from './RefineBar';
import { TeleprompterModal, type TeleprompterStudioTab } from './TeleprompterModal';

interface SeoStudioViewProps {
  activeBrand: BrandBrain;
  campaigns: CampaignKit[];
  queueItems: ContentQueueItem[];
  initialQueueItemId?: string | null;
  onConsumeInitialQueueItem?: () => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
}

const INTENT_OPTIONS = [
  'Informational (Edukasi & Panduan)',
  'Commercial Investigation (Perbandingan & Review)',
  'Transactional (Siap Beli / Promo)',
];

const FORMAT_OPTIONS: Array<{
  id: SeoOutputFormat;
  label: string;
  sublabel: string;
  actionLabel: string;
  loadingLabel: string;
}> = [
  {
    id: 'blog-article',
    label: 'Artikel Blog SEO',
    sublabel: '900–1200 kata · E-E-A-T',
    actionLabel: 'Generate Klaster & Artikel',
    loadingLabel: 'Menulis Artikel SEO...',
  },
  {
    id: 'youtube-script',
    label: 'Script Video YouTube',
    sublabel: '5–10 mnt · Chapter & B-Roll',
    actionLabel: 'Generate Script YouTube',
    loadingLabel: 'Menulis Script YouTube...',
  },
  {
    id: 'short-video-script',
    label: 'Script Reels / Shorts',
    sublabel: '60–90 dtk · Talking-Head',
    actionLabel: 'Generate Script Video Pendek',
    loadingLabel: 'Menulis Script Video Pendek...',
  },
];

function cleanTopicFromQueueTitle(title: string): string {
  return title
    .replace(/^Hari\s+\d+\s*[·—-]\s*/i, '')
    .replace(/^Hari\s+\d+\s*\([^)]+\)\s*—\s*/i, '')
    .replace(/^(Instagram|TikTok|Meta Ads|LinkedIn|Email|YouTube)\s*(?:—|-)\s*/i, '')
    .trim();
}

function deriveDefaultSeedKeyword(brand: BrandBrain, latestCampaign?: CampaignKit): string {
  if (latestCampaign?.seoContent?.seedKeyword?.trim()) {
    return latestCampaign.seoContent.seedKeyword.trim();
  }
  if (latestCampaign?.orchestratorBrief?.campaignName?.trim()) {
    return latestCampaign.orchestratorBrief.campaignName.trim();
  }
  if (latestCampaign?.goal?.trim()) {
    return latestCampaign.goal.trim();
  }
  const nicheCore = brand.industryNiche.split(/[(/–-]/)[0]?.trim();
  if (brand.defaultLanguage === 'en') {
    return nicheCore
      ? `best ${nicheCore.toLowerCase()} guide for ${brand.brandName}`
      : `${brand.brandName} benefits and buying guide`;
  }
  return nicheCore
    ? `manfaat dan cara memilih ${nicheCore.toLowerCase()} ${brand.brandName}`
    : `panduan lengkap dan manfaat ${brand.brandName}`;
}

function buildKeywordSuggestions(brand: BrandBrain, latestCampaign?: CampaignKit): string[] {
  const candidates: string[] = [];
  if (latestCampaign?.orchestratorBrief?.campaignName) {
    candidates.push(latestCampaign.orchestratorBrief.campaignName);
  }
  if (latestCampaign?.goal) {
    candidates.push(latestCampaign.goal);
  }
  if (latestCampaign?.marketResearch?.campaignAngles) {
    for (const angle of latestCampaign.marketResearch.campaignAngles.slice(0, 2)) {
      if (angle.angleTitle) candidates.push(angle.angleTitle);
    }
  }
  const nicheCore = brand.industryNiche.split(/[(/–-]/)[0]?.trim();
  if (nicheCore) {
    candidates.push(
      brand.defaultLanguage === 'en'
        ? `how to choose ${nicheCore.toLowerCase()}`
        : `cara memilih ${nicheCore.toLowerCase()} yang tepat`
    );
  }
  if (brand.targetAudience.corePainPoints[0]) {
    const shortPain = brand.targetAudience.corePainPoints[0].slice(0, 68).trim();
    candidates.push(shortPain);
  }

  return Array.from(
    new Set(candidates.map((c) => c.trim()).filter((c) => c.length > 3))
  ).slice(0, 4);
}

export function SeoStudioView({
  activeBrand,
  campaigns,
  queueItems,
  initialQueueItemId,
  onConsumeInitialQueueItem,
  onAddQueueItems,
  onNotify,
}: SeoStudioViewProps) {
  const brandCampaigns = useMemo(
    () => campaigns.filter((c) => c.brandId === activeBrand.id),
    [campaigns, activeBrand.id]
  );
  const latestCampaign = brandCampaigns[0];
  const latestCampaignWithSeo = useMemo(
    () => brandCampaigns.find((c) => Boolean(c.seoContent)),
    [brandCampaigns]
  );
  const keywordSuggestions = useMemo(
    () => buildKeywordSuggestions(activeBrand, latestCampaign),
    [activeBrand, latestCampaign]
  );

  // Partition Content Queue items so active brand items appear first
  const activeBrandQueueItems = useMemo(
    () =>
      queueItems.filter(
        (item) => item.brandName.toLowerCase() === activeBrand.brandName.toLowerCase()
      ),
    [queueItems, activeBrand.brandName]
  );
  const otherBrandQueueItems = useMemo(
    () =>
      queueItems.filter(
        (item) => item.brandName.toLowerCase() !== activeBrand.brandName.toLowerCase()
      ),
    [queueItems, activeBrand.brandName]
  );

  const [studioMode, setStudioMode] = useState<'generate' | 'manual'>('generate');
  const [manualTitle, setManualTitle] = useState('');
  const [manualArticleText, setManualArticleText] = useState('');
  const [manualTargetKeyword, setManualTargetKeyword] = useState('');
  const [manualOptimizeMode, setManualOptimizeMode] =
    useState<SeoManualOptimizeMode>('light-polish');
  const [selectedQueueId, setSelectedQueueId] = useState<string>(initialQueueItemId || '');
  const [outputFormat, setOutputFormat] = useState<SeoOutputFormat>('blog-article');
  const [reframeAuthority, setReframeAuthority] = useState<boolean>(false);
  const [seedKeyword, setSeedKeyword] = useState(() => {
    if (initialQueueItemId) {
      const found = queueItems.find((q) => q.id === initialQueueItemId);
      if (found) return cleanTopicFromQueueTitle(found.title) || found.title;
    }
    return deriveDefaultSeedKeyword(activeBrand, latestCampaignWithSeo ?? latestCampaign);
  });
  const [searchIntent, setSearchIntent] = useState(INTENT_OPTIONS[0]);
  const [language, setLanguage] = useState<OutputLanguage>(activeBrand.defaultLanguage);
  const [referenceUrlsText, setReferenceUrlsText] = useState('');
  const [includeDataComparison, setIncludeDataComparison] = useState(false);
  const [evidenceAngle, setEvidenceAngle] = useState<ContentEvidenceAngle>('balanced');
  const [marketRegion, setMarketRegion] = useState(
    activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SeoContentOutput | null>(
    () => latestCampaignWithSeo?.seoContent ?? null
  );
  const [syncedFromCampaignName, setSyncedFromCampaignName] = useState<string | null>(
    () =>
      latestCampaignWithSeo?.seoContent
        ? latestCampaignWithSeo.orchestratorBrief?.campaignName || latestCampaignWithSeo.goal
        : null
  );
  const [revisionCount, setRevisionCount] = useState(0);
  const [isRevising, setIsRevising] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [articleViewMode, setArticleViewMode] = useState<'markdown' | 'html'>('markdown');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [lastSavedQueueId, setLastSavedQueueId] = useState<string | null>(null);
  const [loadedFromQueueItem, setLoadedFromQueueItem] = useState<ContentQueueItem | null>(null);
  const [showReelsConverter, setShowReelsConverter] = useState(false);
  const [convertedReels, setConvertedReels] = useState<ArticleToReelsOutput | null>(null);
  const [showFbPanel, setShowFbPanel] = useState(false);
  const [fbSummary, setFbSummary] = useState<FacebookEditorialSummaryOutput | null>(null);
  const [showPublishGuide, setShowPublishGuide] = useState(false);
  const [teleprompterTarget, setTeleprompterTarget] = useState<
    | { kind: 'main'; initialTab?: TeleprompterStudioTab }
    | { kind: 'reels-episode'; episodeIndex: number; initialTab?: TeleprompterStudioTab }
    | null
  >(null);
  const reelsConverterRef = useRef<HTMLDivElement | null>(null);
  const fbPanelRef = useRef<HTMLDivElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const savedSeoQueueItems = useMemo(() => {
    const activeBrandLower = activeBrand.brandName.toLowerCase();
    return queueItems
      .filter((item) => isSavedSeoQueueItem(item))
      .sort((a, b) => {
        const aIsActive = a.brandName.toLowerCase() === activeBrandLower ? 1 : 0;
        const bIsActive = b.brandName.toLowerCase() === activeBrandLower ? 1 : 0;
        if (aIsActive !== bIsActive) return bIsActive - aIsActive;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }, [queueItems, activeBrand.brandName]);

  const activeBrandSavedSeoItems = useMemo(
    () =>
      savedSeoQueueItems.filter(
        (item) => item.brandName.toLowerCase() === activeBrand.brandName.toLowerCase()
      ),
    [savedSeoQueueItems, activeBrand.brandName]
  );

  const articleCleanHtml = useMemo(
    () => (result ? buildSeoArticleBodyHtml(result) : ''),
    [result]
  );

  const selectedQueueItem = useMemo(
    () => (selectedQueueId ? queueItems.find((q) => q.id === selectedQueueId) ?? null : null),
    [queueItems, selectedQueueId]
  );

  const matchedExistingQueueItem = useMemo(() => {
    if (!result) return null;
    if (lastSavedQueueId) {
      const bySavedId = queueItems.find((q) => q.id === lastSavedQueueId);
      if (bySavedId) return bySavedId;
    }
    const fmt = result.outputFormat || outputFormat;
    const isSameFormatFamily = (ch: string) => {
      const lower = ch.toLowerCase();
      if (fmt === 'blog-article') return lower.includes('blog') || lower.includes('seo') || lower.includes('artikel');
      if (fmt === 'youtube-script') return lower.includes('youtube');
      return lower.includes('reel') || lower.includes('tiktok') || lower.includes('short');
    };
    if (selectedQueueItem && isSameFormatFamily(selectedQueueItem.channel)) {
      return selectedQueueItem;
    }
    const candidateTitle = (result.metaTags.titleTag || result.seedKeyword || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
    if (candidateTitle.length < 6) return null;
    return (
      queueItems.find(
        (q) =>
          q.brandName.toLowerCase() === activeBrand.brandName.toLowerCase() &&
          isSameFormatFamily(q.channel) &&
          q.title
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .trim() === candidateTitle
      ) ?? null
    );
  }, [result, lastSavedQueueId, queueItems, outputFormat, selectedQueueItem, activeBrand.brandName]);

  const openSavedQueueArticle = useCallback(
    (
      item: ContentQueueItem,
      options?: { silent?: boolean; scrollToResult?: boolean }
    ) => {
      const normalizedItemTitle = item.title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

      const matchedCampaignSeo =
        campaigns.find(
          (c) =>
            c.seoContent &&
            ((item.campaignId && c.id === item.campaignId) ||
              c.seoContent.metaTags.titleTag
                .toLowerCase()
                .replace(/[^\p{L}\p{N}]+/gu, ' ')
                .trim() === normalizedItemTitle)
        )?.seoContent ?? null;

      const hydrated = parseSeoContentFromQueueItem(item, matchedCampaignSeo);
      setResult(hydrated);
      setOutputFormat(hydrated.outputFormat ?? 'blog-article');
      setSeedKeyword(hydrated.seedKeyword || cleanTopicFromQueueTitle(item.title) || item.title);
      setLastSavedQueueId(item.id);
      setLoadedFromQueueItem(item);
      setSelectedQueueId('');
      setSyncedFromCampaignName(null);
      setConvertedReels(null);
      setShowReelsConverter(false);
      setFbSummary(null);
      setShowFbPanel(false);
      setArticleViewMode('markdown');
      setRevisionCount(item.revisionCount ?? 0);
      setError(null);
      setRevisionError(null);

      if (!options?.silent) {
        onNotify(
          `Artikel "${hydrated.metaTags.titleTag}" dibuka langsung dari Content Queue (0 kredit AI).`
        );
      }

      if (options?.scrollToResult !== false) {
        window.requestAnimationFrame(() => {
          resultSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
      }
    },
    [campaigns, onNotify]
  );

  // Consume deep-link handoff from Content Queue ("Buka di SEO Studio")
  useEffect(() => {
    if (!initialQueueItemId) return;
    const found = queueItems.find((q) => q.id === initialQueueItemId);
    if (found) {
      if (isSavedSeoQueueItem(found)) {
        openSavedQueueArticle(found, { scrollToResult: true });
      } else {
        setStudioMode('generate');
        setSelectedQueueId(found.id);
        setSeedKeyword(cleanTopicFromQueueTitle(found.title) || found.title);
        setError(null);
      }
    }
    onConsumeInitialQueueItem?.();
  }, [initialQueueItemId, queueItems, onConsumeInitialQueueItem, openSavedQueueArticle]);

  // Auto-sync seed keyword, language, and existing SEO article whenever activeBrand updates (unless locked to a queue handoff)
  useEffect(() => {
    setLanguage(activeBrand.defaultLanguage);
    setMarketRegion(activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia');

    // Never overwrite a deep-link handoff coming from Content Queue on mount
    if (initialQueueItemId) {
      return;
    }

    const sourceCampaign = latestCampaignWithSeo ?? latestCampaign;
    setSelectedQueueId('');
    setSeedKeyword(deriveDefaultSeedKeyword(activeBrand, sourceCampaign));
    setError(null);
    setRevisionError(null);
    setRevisionCount(0);
    setLastSavedQueueId(null);
    setLoadedFromQueueItem(null);
    setConvertedReels(null);
    setShowReelsConverter(false);
    setFbSummary(null);
    setShowFbPanel(false);
    setArticleViewMode('markdown');

    if (latestCampaignWithSeo?.seoContent) {
      setResult(latestCampaignWithSeo.seoContent);
      setSyncedFromCampaignName(
        latestCampaignWithSeo.orchestratorBrief?.campaignName || latestCampaignWithSeo.goal
      );
    } else if (activeBrandSavedSeoItems.length > 0) {
      const latestSaved = activeBrandSavedSeoItems[0];
      const hydrated = parseSeoContentFromQueueItem(latestSaved, null);
      setResult(hydrated);
      setOutputFormat(hydrated.outputFormat ?? 'blog-article');
      setLastSavedQueueId(latestSaved.id);
      setLoadedFromQueueItem(latestSaved);
      setSyncedFromCampaignName(null);
    } else {
      setResult(null);
      setSyncedFromCampaignName(null);
    }
  }, [activeBrand.id, activeBrand.updatedAt, latestCampaign?.id, latestCampaignWithSeo?.id]);

  function handlePickQueueSource(nextId: string) {
    setSelectedQueueId(nextId);
    setError(null);
    if (!nextId) return;
    const found = queueItems.find((q) => q.id === nextId);
    if (found) {
      setSeedKeyword(cleanTopicFromQueueTitle(found.title) || found.title);
    }
  }

  async function handlePasteFromClipboard() {
    try {
      const text = await navigator.clipboard?.readText();
      if (text && text.trim()) {
        setManualArticleText(text);
        onNotify('Naskah dari clipboard berhasil ditempel.');
      } else {
        onNotify('Clipboard kosong. Salin naskah terlebih dahulu lalu klik Tempel.');
      }
    } catch {
      onNotify('Browser membatasi akses clipboard otomatis. Tekan Ctrl+V / Cmd+V di kotak naskah.');
    }
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (isGenerating) return;

    if (studioMode === 'manual') {
      if (manualArticleText.trim().length < 60) {
        setError('Tempel naskah manual minimal 60 karakter agar AI dapat menganalisis dan mengoptimalkannya.');
        return;
      }
      setIsGenerating(true);
      setError(null);
      try {
        const res = await requestManualArticleSeoOptimize({
          brand: activeBrand,
          manualTitle: manualTitle.trim() || undefined,
          manualArticleText: manualArticleText.trim(),
          targetKeyword: manualTargetKeyword.trim() || undefined,
          searchIntent,
          optimizeMode: manualOptimizeMode,
          outputFormat,
          reframeAuthority,
          language,
        });
        setResult(res.data);
        if (res.data.seedKeyword) {
          setSeedKeyword(res.data.seedKeyword);
        }
        setLastSavedQueueId(null);
        setLoadedFromQueueItem(null);
        setConvertedReels(null);
        setShowReelsConverter(false);
        setFbSummary(null);
        setShowFbPanel(false);
        setArticleViewMode('markdown');
        setSyncedFromCampaignName(null);
        setRevisionCount(0);
        const modeLabel =
          manualOptimizeMode === 'light-polish'
            ? 'Audit & Poles Ringan'
            : 'Tulis Ulang SEO Full';
        onNotify(
          `Naskah manual selesai dianalisis (${modeLabel}) — Skor SEO ${res.data.manualAudit?.seoScore ?? 85}/100.`
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Gagal menganalisis dan mengoptimalkan naskah manual.'
        );
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    if (!seedKeyword.trim()) return;
    setIsGenerating(true);
    setError(null);

    try {
      const campaignContext = latestCampaign
        ? [
            `Campaign Goal: ${latestCampaign.goal}`,
            latestCampaign.orchestratorBrief?.corePositioning
              ? `Core Positioning: ${latestCampaign.orchestratorBrief.corePositioning}`
              : '',
            latestCampaign.orchestratorBrief?.agentDirectives?.seoWriter
              ? `Orchestrator SEO Directive: ${latestCampaign.orchestratorBrief.agentDirectives.seoWriter}`
              : '',
          ]
            .filter(Boolean)
            .join('\n')
        : undefined;

      const res = await requestSeoArticle({
        brand: activeBrand,
        seedKeyword: seedKeyword.trim(),
        searchIntent,
        campaignContext,
        outputFormat,
        reframeAuthority,
        sourceQueueDraft: selectedQueueItem
          ? {
              id: selectedQueueItem.id,
              title: selectedQueueItem.title,
              channel: selectedQueueItem.channel,
              contentType: selectedQueueItem.contentType,
              body: selectedQueueItem.body,
            }
          : undefined,
        language,
        referenceUrls: parseContentReferenceUrls(referenceUrlsText),
        includeDataComparison,
        evidenceAngle,
        marketRegion: marketRegion.trim() || undefined,
      });
      setResult(res.data);
      setLastSavedQueueId(null);
      setLoadedFromQueueItem(null);
      setConvertedReels(null);
      setShowReelsConverter(false);
      setFbSummary(null);
      setShowFbPanel(false);
      setArticleViewMode('markdown');
      setSyncedFromCampaignName(null);
      setRevisionCount(0);
      const formatLabel =
        outputFormat === 'youtube-script'
          ? 'Script YouTube'
          : outputFormat === 'short-video-script'
          ? 'Script Video Pendek'
          : 'Artikel SEO';
      onNotify(`${formatLabel} "${res.data.metaTags.titleTag}" selesai ditulis.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat naskah SEO / Script.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRevise(feedback: string) {
    if (!result) return;
    setIsRevising(true);
    setRevisionError(null);
    try {
      const activeFormat = result.outputFormat ?? outputFormat;
      const res = await requestAgentRevision<SeoContentOutput>({
        agent: 'seo',
        brand: activeBrand,
        language,
        previousOutput: result,
        feedback,
        campaignContext: `Seed Keyword: ${seedKeyword}, Search Intent: ${searchIntent}, Target Format: ${activeFormat}`,
      });
      setResult({
        ...res.data,
        outputFormat: activeFormat,
        evidencePack: res.data.evidencePack ?? result.evidencePack,
        manualAudit: res.data.manualAudit ?? result.manualAudit,
      });
      setRevisionCount((c) => c + 1);
      onNotify('Revisi naskah selesai diterapkan.');
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : 'Gagal merevisi naskah.');
    } finally {
      setIsRevising(false);
    }
  }

  async function handleExportPdf() {
    if (!result || exportingPdf) return;
    setExportingPdf(true);
    try {
      const { exportSeoOutputToPdf } = await import('../lib/seoPdfExporter');
      const fileName = await exportSeoOutputToPdf(result, activeBrand);
      onNotify(`File PDF "${fileName}" berhasil diunduh.`);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? `Gagal mengekspor PDF: ${err.message}`
          : 'Gagal mengekspor artikel ke PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  }

  const activeFormatMeta =
    FORMAT_OPTIONS.find((opt) => opt.id === outputFormat) ?? FORMAT_OPTIONS[0];
  const resultFormat: SeoOutputFormat = result?.outputFormat ?? 'blog-article';
  const wordCount = result
    ? result.fullArticleMarkdown.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const estimatedMinutes = Math.max(1, Math.round(wordCount / 135));

  const refineSuggestions =
    resultFormat === 'youtube-script'
      ? [
          'Perkuat hook 15 detik pertama agar penonton langsung penasaran',
          'Tambahkan lebih banyak cue B-Roll dan teks di layar di setiap segmen',
          'Buat bahasa lebih santai seperti ngobrol langsung ke kamera tanpa kaku',
        ]
      : resultFormat === 'short-video-script'
      ? [
          'Padatkan lagi agar durasi bicara pas 60 detik dengan tempo lebih cepat',
          'Tambahkan 3 opsi hook pembuka yang lebih tajam dan memancing komentar',
          'Perjelas arahan ekspresi kamera dan teks layar di setiap beat',
        ]
      : [
          'Tambahkan bagian FAQ berorientasi Featured Snippet Google',
          'Buat gaya tulisan lebih praktis dengan checklist langkah demi langkah',
          'Perpanjang bagian perbandingan dan perkuat CTA yang natural',
        ];

  const manualWordCount = manualArticleText.trim()
    ? manualArticleText.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const manualCharCount = manualArticleText.trim().length;

  return (
    <div className="w-full space-y-6">
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              SEO, Artikel &amp; Video Script Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Agent 4 (<span className="font-mono text-xs text-[#5EEAD4]">gemini-4-hydrogen · Fast</span>) — buat dari topik/Queue atau <strong>tempel naskah manual</strong> untuk diaudit &amp; dioptimalkan dengan suara{' '}
              <strong className="font-semibold text-[#F59E3F]">{activeBrand.brandName}</strong>.
            </p>
          </div>

          {/* Studio Mode Switcher: Create from Topic/Queue vs Optimize Manual Draft */}
          <div className="inline-flex p-1 bg-[#233D63] border border-[#355582] rounded-xl self-start lg:self-auto shrink-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                setStudioMode('generate');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                studioMode === 'generate'
                  ? 'bg-white text-[#162A47] shadow-xs'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
              <span>Buat dari Topik / Queue</span>
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                setStudioMode('manual');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                studioMode === 'manual'
                  ? 'bg-white text-[#162A47] shadow-xs'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#1A7A62]" />
              <span>Optimasi Naskah Manual</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="p-6 space-y-5">
          {/* Source Selector: Pull Draft Directly from Content Queue (Generate Mode only) */}
          {studioMode === 'generate' && (
          <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Inbox className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <div>
                  <label
                    htmlFor="seo-queue-source"
                    className="block text-xs font-bold text-[#162A47]"
                  >
                    Ambil Bahan dari Content Queue (Opsional · Content Repurposing)
                  </label>
                  <p className="text-[11px] text-[#64748B]">
                    Pilih salah satu jadwal/draft Instagram atau Kalender Anda untuk dikembangkan menjadi Artikel Panjang atau Script Video YouTube/Reels.
                  </p>
                </div>
              </div>

              {selectedQueueItem && (
                <button
                  type="button"
                  onClick={() => handlePickQueueSource('')}
                  className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-semibold text-[#475569] hover:text-[#DF5B42] bg-white border border-[#DDD4C7] rounded-md self-start sm:self-center shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Lepas Bahan</span>
                </button>
              )}
            </div>

            <select
              id="seo-queue-source"
              value={selectedQueueId}
              disabled={isGenerating}
              onChange={(e) => handlePickQueueSource(e.target.value)}
              className="w-full h-10 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              <option value="">
                — Tulis topik manual (tanpa mengambil dari Content Queue) —
              </option>
              {activeBrandQueueItems.length > 0 && (
                <optgroup label={`Content Queue · ${activeBrand.brandName} (${activeBrandQueueItems.length})`}>
                  {activeBrandQueueItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      [{item.channel}] {item.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {otherBrandQueueItems.length > 0 && (
                <optgroup label={`Klien / Profil Lain (${otherBrandQueueItems.length})`}>
                  {otherBrandQueueItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      [{item.brandName} · {item.channel}] {item.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {selectedQueueItem && (
              <div className="p-3 bg-white border border-[#1A7A62]/35 rounded-lg space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#1A7A62]">
                    Sumber Aktif: {selectedQueueItem.channel} · {selectedQueueItem.contentType}
                  </span>
                  <span className="font-mono text-[#64748B]">
                    {selectedQueueItem.brandName}
                  </span>
                </div>
                <p className="text-xs text-[#334155] line-clamp-2 leading-relaxed">
                  {selectedQueueItem.body}
                </p>
                {isSavedSeoQueueItem(selectedQueueItem) && (
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFD5]">
                    <span className="text-[11px] text-[#475569]">
                      Item ini sudah berupa artikel/script lengkap. Tidak perlu generate ulang.
                    </span>
                    <button
                      type="button"
                      onClick={() => openSavedQueueArticle(selectedQueueItem, { scrollToResult: true })}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap transition-colors"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Buka Langsung (0 Kredit)</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          )}

          {/* Manual Article Paste & Optimization Mode */}
          {studioMode === 'manual' && (
            <div className="p-4 sm:p-5 bg-[#F0FBF7]/80 border border-[#1A7A62]/35 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <ClipboardPaste className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-bold text-[#162A47]">
                      Tempel Naskah Manual dari Luar Aplikasi
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                      AI akan menganalisis tulisan aslimu sesuai Brand Brain <strong>{activeBrand.brandName}</strong>, melengkapi Meta Tags, Keyword Clusters, Outline &amp; skor audit SEO—dan setelah selesai langsung siap dikonversi ke <strong>Script Reels/TikTok</strong> atau masuk <strong>Content Queue</strong>.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Tempel Clipboard</span>
                  </button>
                  {manualArticleText && (
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => {
                        setManualArticleText('');
                        setManualTitle('');
                        setManualTargetKeyword('');
                      }}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#475569] hover:text-[#DF5B42] bg-white border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Bersihkan</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 2 AI Treatment Cards */}
              <div>
                <div className="text-xs font-semibold text-[#162A47] mb-2">
                  Pilih Perlakuan AI pada Naskah Asli
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setManualOptimizeMode('light-polish')}
                    className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-left transition-colors ${
                      manualOptimizeMode === 'light-polish'
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        manualOptimizeMode === 'light-polish' ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug">
                        Audit &amp; Poles Ringan (Jaga Gaya Asli)
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 leading-relaxed ${
                          manualOptimizeMode === 'light-polish' ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        Pertahankan ~90% gaya &amp; kalimat aslimu. AI merapikan heading H2/H3, alur baca, Meta SEO, Keyword Clusters &amp; memberi skor audit.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setManualOptimizeMode('deep-rewrite')}
                    className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-left transition-colors ${
                      manualOptimizeMode === 'deep-rewrite'
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <Wand2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        manualOptimizeMode === 'deep-rewrite' ? 'text-[#F59E3F]' : 'text-[#E87D1E]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug">
                        Tulis Ulang Lebih Matang (SEO Full)
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 leading-relaxed ${
                          manualOptimizeMode === 'deep-rewrite' ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        Susun ulang struktur, hook pembuka &amp; kedalaman artikel agar maksimal untuk Google sambil tetap menjaga 100% fakta &amp; ceritamu.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="seo-manual-title" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Judul Naskah Asli (Opsional)
                  </label>
                  <input
                    id="seo-manual-title"
                    type="text"
                    disabled={isGenerating}
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="Kosongkan jika ingin AI menyarankan judul paling kuat dari isi tulisan"
                    className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="seo-manual-keyword" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Target Keyword Utama (Opsional)
                  </label>
                  <input
                    id="seo-manual-keyword"
                    type="text"
                    disabled={isGenerating}
                    value={manualTargetKeyword}
                    onChange={(e) => setManualTargetKeyword(e.target.value)}
                    placeholder="Kosongkan agar AI mendeteksi otomatis keyword terbaik dari naskah"
                    className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label htmlFor="seo-manual-body" className="text-xs font-semibold text-[#162A47]">
                    Isi Naskah Manual Anda (Copy-Paste di Sini)
                  </label>
                  <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                    {manualWordCount} kata · {manualCharCount} karakter
                    {manualCharCount > 0 && manualCharCount < 60 ? ' (min. 60 karakter)' : ''}
                  </span>
                </div>
                <textarea
                  id="seo-manual-body"
                  rows={9}
                  required
                  disabled={isGenerating}
                  value={manualArticleText}
                  onChange={(e) => setManualArticleText(e.target.value)}
                  placeholder="Tempel draf artikel, catatan opini, cerita lapangan, atau tulisan blog yang sudah Anda buat di Google Docs / Notes / Word di sini..."
                  className="w-full px-3.5 py-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-xl focus:border-[#1A7A62] focus:outline-none leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* Output Format Selector: Blog Article | YouTube Script | Reels/Shorts Script */}
          <div>
            <div className="text-xs font-semibold text-[#162A47] mb-2">
              Pilih Format Output Naskah
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FORMAT_OPTIONS.map((opt) => {
                const active = outputFormat === opt.id;
                const Icon =
                  opt.id === 'youtube-script'
                    ? Clapperboard
                    : opt.id === 'short-video-script'
                    ? Film
                    : FileText;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setOutputFormat(opt.id)}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        active ? 'text-[#F59E3F]' : 'text-[#1A7A62]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug">{opt.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        {opt.sublabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Research-First Authority Reframer Toggle */}
            <label className="mt-3 flex items-start gap-2.5 p-3 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl cursor-pointer hover:border-[#1A7A62]/55 transition-colors">
              <input
                type="checkbox"
                checked={reframeAuthority}
                disabled={isGenerating}
                onChange={(e) => setReframeAuthority(e.target.checked)}
                className="mt-0.5 accent-[#1A7A62] w-4 h-4 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#162A47]">
                  Reframe ke Angle Otoritas / Creative Director (Opsional)
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
                  Angkat topik teknis biasa menjadi sudut pandang strategis founder &amp; bisnis — bukan sekadar tutorial alat, melainkan keputusan kreatif dan dampaknya ke pertumbuhan klien.
                </p>
              </div>
            </label>
          </div>

          {studioMode === 'generate' && !selectedQueueItem && (latestCampaign || syncedFromCampaignName) && (
            <div className="px-3.5 py-2.5 bg-[#FAF6F0] border border-[#1A7A62]/35 rounded-lg text-xs text-[#162A47] flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-[#1A7A62]">Sinkron dengan Campaign Studio:</strong>{' '}
                {syncedFromCampaignName ? (
                  <>
                    Menampilkan naskah dari kampanye{' '}
                    <span className="font-semibold">"{syncedFromCampaignName}"</span>. Anda bisa langsung revisi di bawah atau pilih bahan dari Content Queue di atas.
                  </>
                ) : (
                  <>
                    Konteks brief kampanye{' '}
                    <span className="font-semibold">
                      "{latestCampaign?.orchestratorBrief?.campaignName || latestCampaign?.goal}"
                    </span>{' '}
                    otomatis diwariskan ke naskah yang Anda buat di sini.
                  </>
                )}
              </div>
            </div>
          )}

          {studioMode === 'generate' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="seo-seed" className="block text-sm font-semibold text-[#162A47] mb-1.5">
                    {outputFormat === 'blog-article'
                      ? 'Seed Keyword / Topik Utama'
                      : 'Topik / Judul Kerja Video'}
                  </label>
                  <input
                    id="seo-seed"
                    type="text"
                    required
                    disabled={isGenerating}
                    value={seedKeyword}
                    onChange={(e) => setSeedKeyword(e.target.value)}
                    placeholder={`Contoh: manfaat ${activeBrand.brandName} atau cerita di balik layar ${activeBrand.industryNiche}`}
                    className="w-full h-11 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                  {keywordSuggestions.length > 0 && !selectedQueueItem && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                      <span className="font-medium text-[#475569]">Saran dari Brand &amp; Campaign:</span>
                      {keywordSuggestions.map((kw, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => setSeedKeyword(kw)}
                          className="text-left text-[#1A7A62] hover:text-[#14634F] hover:underline font-medium"
                        >
                          {kw}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="seo-intent" className="block text-sm font-semibold text-[#162A47] mb-1.5">
                    Tujuan / Search Intent
                  </label>
                  <select
                    id="seo-intent"
                    value={searchIntent}
                    disabled={isGenerating}
                    onChange={(e) => setSearchIntent(e.target.value)}
                    className="w-full h-11 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    {INTENT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ContentSourceGroundingControl
                idPrefix="seo"
                referenceUrlsText={referenceUrlsText}
                onReferenceUrlsChange={setReferenceUrlsText}
                includeDataComparison={includeDataComparison}
                onIncludeDataComparisonChange={setIncludeDataComparison}
                evidenceAngle={evidenceAngle}
                onEvidenceAngleChange={setEvidenceAngle}
                marketRegion={marketRegion}
                onMarketRegionChange={setMarketRegion}
                disabled={isGenerating}
              />
            </>
          ) : (
            <div className="max-w-md">
              <label htmlFor="seo-intent-manual" className="block text-xs font-semibold text-[#162A47] mb-1.5">
                Tujuan / Search Intent Artikel
              </label>
              <select
                id="seo-intent-manual"
                value={searchIntent}
                disabled={isGenerating}
                onChange={(e) => setSearchIntent(e.target.value)}
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              >
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
              disabled={
                isGenerating ||
                (studioMode === 'manual' ? manualCharCount < 60 : !seedKeyword.trim())
              }
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {studioMode === 'manual'
                      ? 'Menganalisis & Mengoptimalkan Naskah...'
                      : activeFormatMeta.loadingLabel}
                  </span>
                </>
              ) : (
                <>
                  {studioMode === 'manual' ? (
                    <Wand2 className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  <span>
                    {studioMode === 'manual'
                      ? 'Analisis & Optimasi Naskah'
                      : activeFormatMeta.actionLabel}
                  </span>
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
      </section>

      {savedSeoQueueItems.length > 0 && (
        <section className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-3.5 shadow-[0_2px_10px_rgba(22,42,71,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F0FBF7] border border-[#1A7A62]/25 text-[#1A7A62] shrink-0 mt-0.5">
                <Archive className="w-4 h-4" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#162A47]">
                    Arsip Artikel &amp; Script Tersimpan (Content Queue)
                  </h2>
                  <span className="px-2 py-0.5 text-[11px] font-mono tabular-nums font-semibold rounded-md bg-[#FAF6F0] border border-[#E6DFD5] text-[#162A47]">
                    {activeBrandSavedSeoItems.length} {activeBrand.brandName}
                    {savedSeoQueueItems.length > activeBrandSavedSeoItems.length
                      ? ` · ${savedSeoQueueItems.length} total`
                      : ''}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Buka langsung artikel yang sudah jadi tanpa generate ulang (<strong>0 kredit AI</strong>) untuk langsung Salin HTML, Unduh .HTML, atau buat Ringkasan Facebook.
                </p>
              </div>
            </div>

            {savedSeoQueueItems.length > 4 && (
              <select
                aria-label="Pilih artikel tersimpan dari Content Queue"
                value={loadedFromQueueItem?.id ?? ''}
                onChange={(e) => {
                  const chosen = savedSeoQueueItems.find((q) => q.id === e.target.value);
                  if (chosen) openSavedQueueArticle(chosen, { scrollToResult: true });
                }}
                className="h-9 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none max-w-xs"
              >
                <option value="">— Pilih dari semua arsip ({savedSeoQueueItems.length}) —</option>
                {savedSeoQueueItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    [{item.brandName}] {item.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {savedSeoQueueItems.slice(0, 4).map((item) => {
              const isCurrentlyLoaded = loadedFromQueueItem?.id === item.id;
              const itemWords = (item.body || '').trim().split(/\s+/).filter(Boolean).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openSavedQueueArticle(item, { scrollToResult: true })}
                  className={`text-left p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 ${
                    isCurrentlyLoaded
                      ? 'bg-[#F0FBF7] border-[#1A7A62] ring-1 ring-[#1A7A62]/30'
                      : 'bg-[#FAF6F0]/60 border-[#E6DFD5] hover:bg-white hover:border-[#1A7A62]/55'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="font-semibold text-[#1A7A62] truncate">
                        {item.channel}
                      </span>
                      <span className="text-[#64748B] tabular-nums shrink-0">
                        {itemWords} kata
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#162A47] line-clamp-2 leading-snug">
                      {item.title}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6DFD5]/80 text-[11px]">
                    <span className="text-[#64748B] truncate">{item.status}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                        isCurrentlyLoaded ? 'text-[#1A7A62]' : 'text-[#162A47]'
                      }`}
                    >
                      {isCurrentlyLoaded ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Sedang Dibuka</span>
                        </>
                      ) : (
                        <>
                          <FolderOpen className="w-3 h-3 text-[#1A7A62]" />
                          <span>Buka (0 Kredit)</span>
                        </>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {result && (
        <div
          ref={resultSectionRef}
          className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-6 shadow-[0_2px_12px_rgba(22,42,71,0.05)]"
        >
          {loadedFromQueueItem && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F0FBF7] border border-[#1A7A62]/30 text-xs text-[#14532D]">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <span>
                  Dibuka langsung dari arsip <strong>Content Queue</strong> ({loadedFromQueueItem.channel} · status <strong>{loadedFromQueueItem.status}</strong>) tanpa generate ulang.
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#1A7A62]">
                0 Kredit AI
              </span>
            </div>
          )}

          <div className="flex flex-col gap-4 pb-5 border-b border-[#E6DFD5]">
            <div className="space-y-1.5 w-full">
              <div className="text-xs font-mono text-[#1A7A62] break-all">
                {resultFormat === 'youtube-script'
                  ? `YOUTUBE LONG-FORM SCRIPT · ~${estimatedMinutes} MENIT BICARA`
                  : resultFormat === 'short-video-script'
                  ? 'SHORT VIDEO SCRIPT (REELS / TIKTOK / SHORTS · 60–90 DETIK)'
                  : `https://${activeBrand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com/blog/${result.metaTags.slug}`}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#162A47] leading-snug">
                {result.metaTags.titleTag}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed max-w-4xl">
                {result.metaTags.metaDescription}
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] font-mono tabular-nums pt-0.5">
                <span>Judul: {result.metaTags.titleTag.length} char</span>
                <span aria-hidden="true">·</span>
                <span>Deskripsi: {result.metaTags.metaDescription.length} char</span>
                <span aria-hidden="true">·</span>
                <span>{wordCount} kata</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#F1ECE4]">
              <div className="flex flex-wrap items-center gap-2">
                {resultFormat === 'blog-article' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReelsConverter(true);
                        window.requestAnimationFrame(() => {
                          reelsConverterRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        });
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>
                        {convertedReels ? 'Lihat Script Reels/TikTok' : 'Konversi ke Reels/TikTok'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowFbPanel(true);
                        window.requestAnimationFrame(() => {
                          fbPanelRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        });
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap transition-colors"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>{fbSummary ? 'Lihat Ringkasan Facebook' : 'Ringkasan Facebook'}</span>
                    </button>
                  </>
                )}
                {resultFormat !== 'blog-article' && (
                  <button
                    type="button"
                    onClick={() => setTeleprompterTarget({ kind: 'main', initialTab: 'broll' })}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                  >
                    <Clapperboard className="w-3.5 h-3.5" />
                    <span>B-Roll Flow</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTeleprompterTarget({ kind: 'main', initialTab: 'prompter' })}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
                >
                  <MonitorPlay className="w-3.5 h-3.5 text-[#F59E3F]" />
                  <span>Buka Teleprompter</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {resultFormat === 'blog-article' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(articleCleanHtml);
                        setCopiedHtml(true);
                        onNotify('HTML bersih siap tempel ke WordPress/CMS berhasil disalin.');
                        window.setTimeout(() => setCopiedHtml(false), 1800);
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#CBD5E1] hover:bg-[#EAF1F8] rounded-lg whitespace-nowrap transition-colors"
                    >
                      {copiedHtml ? (
                        <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                      ) : (
                        <Code2 className="w-3.5 h-3.5 text-[#1A7A62]" />
                      )}
                      <span>{copiedHtml ? 'HTML Disalin' : 'Salin HTML'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        downloadSeoHtmlFile({
                          result,
                          brandName: activeBrand.brandName,
                          language,
                        });
                        onNotify('File .html lengkap dengan meta tag & JSON-LD berhasil diunduh.');
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#CBD5E1] hover:bg-[#EAF1F8] rounded-lg whitespace-nowrap transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Unduh .HTML</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#CBD5E1] hover:bg-[#EAF1F8] disabled:opacity-60 rounded-lg whitespace-nowrap transition-colors"
                >
                  {exportingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62]" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5 text-[#1A7A62]" />
                  )}
                  <span>{exportingPdf ? 'Menyusun PDF...' : 'Export .PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(result.fullArticleMarkdown);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#1A7A62]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Disalin' : 'Salin Naskah'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const built = buildQueueItemFromSeo(result, {
                      brandName: activeBrand.brandName,
                      revisionCount,
                    });
                    const itemToSave = matchedExistingQueueItem
                      ? { ...built, id: matchedExistingQueueItem.id }
                      : built;
                    onAddQueueItems([itemToSave]);
                    setLastSavedQueueId(itemToSave.id);
                    if (!matchedExistingQueueItem) {
                      onNotify(
                        resultFormat === 'youtube-script'
                          ? 'Script YouTube ditambahkan ke Content Queue.'
                          : resultFormat === 'short-video-script'
                          ? 'Script Reels / Shorts ditambahkan ke Content Queue.'
                          : 'Artikel SEO ditambahkan ke Content Queue.'
                      );
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                    matchedExistingQueueItem
                      ? 'bg-[#0F766E] hover:bg-[#115E59]'
                      : 'bg-[#1A7A62] hover:bg-[#14634F]'
                  }`}
                >
                  {matchedExistingQueueItem ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <PlusCircle className="w-3.5 h-3.5" />
                  )}
                  <span>{matchedExistingQueueItem ? 'Simpan Pembaruan' : 'Simpan ke Queue'}</span>
                </button>
                {resultFormat === 'blog-article' && (
                  <button
                    type="button"
                    onClick={() => setShowPublishGuide((prev) => !prev)}
                    aria-expanded={showPublishGuide}
                    className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      showPublishGuide
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Panduan Tayang WP &amp; FB</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showPublishGuide ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}
              </div>
            </div>

            {resultFormat === 'blog-article' && showPublishGuide && (
              <div className="p-4 bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl space-y-3.5 text-xs text-[#334155]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E6DFD5]">
                  <div className="flex items-center gap-1.5 font-bold text-[#162A47]">
                    <BookOpen className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Panduan Praktis Tayang: Website (WordPress) &amp; Facebook Page</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPublishGuide(false)}
                    className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#64748B] hover:text-[#162A47] hover:bg-[#EFE7DC] rounded-md transition-colors"
                    aria-label="Ciutkan panduan tayang WordPress dan Facebook"
                  >
                    <span>Ciutkan</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {/* Column 1: WordPress Publishing */}
                  <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#162A47]">
                        1. Tayang ke Website via Dashboard WordPress
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#F0FBF7] border border-[#1A7A62]/30 text-[10px] font-mono font-semibold text-[#1A7A62] whitespace-nowrap">
                        Pakai Salin HTML
                      </span>
                    </div>
                    <ol className="space-y-2 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1A7A62] shrink-0">
                          01
                        </span>
                        <span>
                          Di WordPress buka <strong>Posts → Add New Post</strong>, lalu isi judul
                          artikel di kolom <strong>Add title</strong>.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1A7A62] shrink-0">
                          02
                        </span>
                        <span>
                          <strong>Block Editor (Gutenberg):</strong> Klik ikon{' '}
                          <strong>⋮ (pojok kanan atas) → Code editor</strong> → klik{' '}
                          <strong>Salin HTML</strong> di SEO Studio → tempel (
                          <span className="font-mono">Ctrl+V</span>) → kembalikan ke{' '}
                          <strong>Visual editor</strong>.{' '}
                          <span className="text-[#64748B]">
                            (Jika pakai Classic Editor, pindah ke tab Text, tempel, lalu balik ke
                            Visual.)
                          </span>
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1A7A62] shrink-0">
                          03
                        </span>
                        <span>
                          Hapus baris <span className="font-mono">&lt;h1&gt;...&lt;/h1&gt;</span>{' '}
                          paling atas jika judul sudah ditulis di kolom <strong>Add title</strong>{' '}
                          agar judul tidak ganda.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1A7A62] shrink-0">
                          04
                        </span>
                        <span>
                          Pasang <strong>Featured Image</strong> + 1–2 foto pendukung, salin{' '}
                          <strong>Slug</strong> (
                          <span className="font-mono text-[#162A47]">/{result.metaTags.slug}</span>
                          ) &amp; <strong>Meta Description</strong> ke Yoast/Rank Math, lalu klik{' '}
                          <strong>Publish</strong>.
                        </span>
                      </li>
                    </ol>
                    <p className="pt-2 border-t border-[#F1ECE4] text-[11px] text-[#64748B]">
                      <strong>Catatan:</strong> Tombol <strong>Unduh .HTML</strong> dipakai untuk
                      arsip offline, pratinjau langsung di browser, atau unggah ke website HTML
                      statis non-WordPress.
                    </p>
                  </div>

                  {/* Column 2: Facebook Page Distribution */}
                  <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#162A47]">
                        2. Sebarkan ke Facebook Page (Ramah Algoritma)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                        Link di Komentar 1
                      </span>
                    </div>
                    <ol className="space-y-2 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8] shrink-0">
                          01
                        </span>
                        <span>
                          Setelah artikel terbit di website, salin URL artikelnya lalu klik tombol{' '}
                          <strong>Ringkasan Facebook</strong> di baris atas.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8] shrink-0">
                          02
                        </span>
                        <span>
                          Tempel URL website pada kotak <strong>URL Artikel Website</strong>, lalu
                          klik <strong>Buat Ringkasan Facebook (1 Kredit)</strong>.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8] shrink-0">
                          03
                        </span>
                        <span>
                          Unggah <strong>1–3 foto asli</strong> di Facebook Page bersama{' '}
                          <strong>Caption Facebook Page</strong> (<em>tanpa tautan luar di badan
                          teks</em> agar jangkauan organik tetap optimal), lalu terbitkan.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8] shrink-0">
                          04
                        </span>
                        <span>
                          Tepat setelah postingan tayang, salin &amp; tempel{' '}
                          <strong>Komentar Pertama</strong> (yang sudah memuat tautan artikel
                          lengkap) di kolom komentar postingan tersebut.
                        </span>
                      </li>
                    </ol>
                    <p className="pt-2 border-t border-[#F1ECE4] text-[11px] text-[#64748B]">
                      <strong>Tips:</strong> Anda juga bisa klik{' '}
                      <strong>Simpan ke Content Queue (Facebook Page)</strong> di panel ringkasan
                      jika ingin menabung jadwal tayang lebih dulu.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {resultFormat === 'blog-article' && (showReelsConverter || convertedReels) && (
            <div ref={reelsConverterRef}>
              <ArticleToReelsPanel
                activeBrand={activeBrand}
                queueItems={queueItems}
                articleTitle={result.metaTags.titleTag || seedKeyword}
                articleMarkdown={result.fullArticleMarkdown}
                seedKeyword={result.seedKeyword || seedKeyword}
                language={language}
                convertedResult={convertedReels}
                onConvertedResultChange={setConvertedReels}
                onOpenEpisodeTeleprompter={(episodeIndex) =>
                  setTeleprompterTarget({
                    kind: 'reels-episode',
                    episodeIndex,
                    initialTab: 'prompter',
                  })
                }
                onOpenEpisodeBRoll={(episodeIndex) =>
                  setTeleprompterTarget({
                    kind: 'reels-episode',
                    episodeIndex,
                    initialTab: 'broll',
                  })
                }
                onAddQueueItems={onAddQueueItems}
                onNotify={onNotify}
                onClose={convertedReels ? undefined : () => setShowReelsConverter(false)}
              />
            </div>
          )}

          {resultFormat === 'blog-article' && (showFbPanel || fbSummary) && (
            <div ref={fbPanelRef}>
              <FacebookEditorialPanel
                activeBrand={activeBrand}
                articleTitle={result.metaTags.titleTag || seedKeyword}
                articleMarkdown={result.fullArticleMarkdown}
                seedKeyword={result.seedKeyword || seedKeyword}
                urlSlug={result.metaTags.slug}
                language={language}
                summary={fbSummary}
                onSummaryChange={setFbSummary}
                onAddQueueItems={onAddQueueItems}
                onNotify={onNotify}
                onClose={fbSummary ? undefined : () => setShowFbPanel(false)}
              />
            </div>
          )}

          {result.vpThreeTestsCheck && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                  Auto-Check 3 Alat Uji Value Proposition (Sinkron Brand Brain)
                </div>
                {(() => {
                  const overallVerdict = computeOverallVpVerdict(result.vpThreeTestsCheck);
                  const overall = verdictBadgeStyles(overallVerdict);
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${overall.bg} ${overall.text} ${overall.border}`}
                    >
                      {overall.icon}
                      Vonis: {overallVerdict}
                    </span>
                  );
                })()}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {[
                  {
                    label: '1. Uji "Lalu Kenapa?" (So What?)',
                    data: result.vpThreeTestsCheck.soWhat,
                  },
                  {
                    label: '2. Uji "Bisa Dibantah?" (Bukti Terukur)',
                    data: result.vpThreeTestsCheck.canBeDisputed,
                  },
                  {
                    label: '3. Uji "Bisa Ditiru Pesaing?"',
                    data: result.vpThreeTestsCheck.canCompetitorCopy,
                  },
                ].map((item) => {
                  const st = verdictBadgeStyles(item.data.verdict);
                  return (
                    <div
                      key={item.label}
                      className={`rounded-lg border p-2.5 text-xs ${st.border} bg-white`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-semibold text-[#162A47]">{item.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${st.bg} ${st.text}`}
                        >
                          {st.icon}
                          {item.data.verdict}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                        {item.data.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {result.evidencePack && (
            <ContentEvidencePackCard evidencePack={result.evidencePack} />
          )}

          {result.manualAudit && (
            <div className="p-4 sm:p-5 bg-[#F0FBF7] border border-[#1A7A62]/35 rounded-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#162A47]">
                      Hasil Audit &amp; Optimasi Naskah Manual
                    </h3>
                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-white border border-[#1A7A62]/35 text-[#14634F]">
                      {result.manualAudit.mode === 'light-polish'
                        ? 'Poles Ringan · Gaya Asli Dijaga'
                        : 'Tulis Ulang SEO Full'}
                    </span>
                  </div>
                  <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                    {result.manualAudit.readabilityVerdict}
                  </p>
                </div>
                <div className="flex items-center gap-2 px-3.5 py-2 bg-[#162A47] text-white rounded-xl shrink-0">
                  <span className="text-[11px] text-slate-300 font-medium">Skor SEO</span>
                  <span className="font-mono text-base font-bold text-[#5EEAD4] tabular-nums">
                    {result.manualAudit.seoScore}/100
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                  <div className="font-bold text-[#1A7A62]">Kekuatan Naskah Asli</div>
                  <ul className="space-y-1 text-[#334155] list-disc pl-4 leading-relaxed">
                    {result.manualAudit.strengths.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                  <div className="font-bold text-[#162A47]">Perbaikan Diterapkan</div>
                  <ul className="space-y-1 text-[#334155] list-disc pl-4 leading-relaxed">
                    {result.manualAudit.improvementsApplied.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                  <div className="font-bold text-[#D26D14]">Catatan Editor Lanjutan</div>
                  <ul className="space-y-1 text-[#334155] list-disc pl-4 leading-relaxed">
                    {result.manualAudit.editorialNotes.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-6 ${
              result.keywordClusters.length > 0 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {result.keywordClusters.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#162A47] mb-3">
                  {resultFormat === 'blog-article'
                    ? 'Topical Keyword Clusters'
                    : 'Klaster Tags & Kata Kunci Pencarian'}
                </h3>
                <div className="space-y-3">
                  {result.keywordClusters.map((cluster, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 bg-white border rounded-xl ${
                        idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#162A47] mb-1">
                        {cluster.clusterName}
                      </div>
                      <div className="text-xs font-mono text-[#475569] leading-relaxed">
                        {cluster.keywords.join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-bold text-[#162A47] mb-3">
                {resultFormat === 'youtube-script'
                  ? 'Chapter & Alur Video (Timestamp)'
                  : resultFormat === 'short-video-script'
                  ? 'Alur Beat Video (Detik ke Detik)'
                  : 'Struktur Heading (Outline)'}
              </h3>
              <ul className="space-y-1.5 p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl text-xs text-[#334155] font-mono">
                {result.outline.map((heading, idx) => (
                  <li key={idx}>{heading}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E6DFD5]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-[#162A47]">
                {resultFormat === 'youtube-script'
                  ? 'Script Video YouTube Lengkap (Siap Baca / Teleprompter)'
                  : resultFormat === 'short-video-script'
                  ? 'Script Talking-Head Reels / TikTok / Shorts'
                  : articleViewMode === 'html'
                  ? 'Kode HTML Bersih (Siap Tempel ke WordPress / Ghost / Blogger / Webflow)'
                  : 'Full-Length SEO Article (Markdown)'}
              </h3>

              {resultFormat === 'blog-article' && (
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF6F0] border border-[#DDD4C7]">
                  <button
                    type="button"
                    onClick={() => setArticleViewMode('markdown')}
                    className={`h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      articleViewMode === 'markdown'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => setArticleViewMode('html')}
                    className={`h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      articleViewMode === 'html'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    HTML Website
                  </button>
                </div>
              )}
            </div>
            <div className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl max-h-[540px] overflow-y-auto">
              {resultFormat === 'blog-article' && articleViewMode === 'html' ? (
                <pre className="whitespace-pre-wrap font-mono text-xs text-[#162A47] leading-relaxed">
                  {articleCleanHtml}
                </pre>
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-sm text-[#162A47] leading-relaxed">
                  {result.fullArticleMarkdown}
                </pre>
              )}
            </div>
          </div>

          <RefineBar
            agentLabel={
              resultFormat === 'youtube-script'
                ? 'YouTube Script Writer'
                : resultFormat === 'short-video-script'
                ? 'Short Video Script Writer'
                : 'SEO & Blog Writer'
            }
            revisionCount={revisionCount}
            isRevising={isRevising}
            error={revisionError}
            suggestions={refineSuggestions}
            onRevise={handleRevise}
          />
        </div>
      )}

      {teleprompterTarget && result && (() => {
        if (
          teleprompterTarget.kind === 'reels-episode' &&
          convertedReels &&
          convertedReels.episodes[teleprompterTarget.episodeIndex]
        ) {
          const epIdx = teleprompterTarget.episodeIndex;
          const episode = convertedReels.episodes[epIdx];
          return (
            <TeleprompterModal
              title={episode.title}
              subtitle={`${activeBrand.brandName} · ${episode.partLabel} (~${episode.estimatedDurationSec} dtk)`}
              scriptText={episode.fullScriptMarkdown}
              brand={activeBrand}
              language={language}
              initialTab={teleprompterTarget.initialTab ?? 'prompter'}
              onSaveScript={(updatedScript) => {
                setConvertedReels((prev) =>
                  prev
                    ? {
                        ...prev,
                        episodes: prev.episodes.map((ep, idx) =>
                          idx === epIdx ? { ...ep, fullScriptMarkdown: updatedScript } : ep
                        ),
                      }
                    : prev
                );
                onNotify('Perubahan kata dari Teleprompter tersimpan ke Script Reels/TikTok.');
              }}
              onClose={() => setTeleprompterTarget(null)}
            />
          );
        }

        return (
          <TeleprompterModal
            title={result.metaTags.titleTag || seedKeyword}
            subtitle={`${activeBrand.brandName} · ${
              resultFormat === 'youtube-script'
                ? 'Script YouTube'
                : resultFormat === 'short-video-script'
                ? 'Script Reels / Shorts'
                : 'Artikel / Naskah Bicara'
            }`}
            scriptText={result.fullArticleMarkdown}
            brand={activeBrand}
            language={language}
            initialTab={teleprompterTarget.initialTab ?? 'prompter'}
            onSaveScript={(updatedScript) => {
              setResult((prev) => (prev ? { ...prev, fullArticleMarkdown: updatedScript } : prev));
              onNotify('Perubahan kata dari Teleprompter otomatis tersimpan ke naskah utama.');
            }}
            onClose={() => setTeleprompterTarget(null)}
          />
        );
      })()}
    </div>
  );
}
