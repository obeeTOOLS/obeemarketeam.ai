import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Briefcase,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  Globe,
  GripVertical,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Palette,
  Pilcrow,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Underline,
  Undo2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  requestAutoMatchSlidePhotos,
  requestCarouselQcReview,
  requestCarouselSlidesOptimize,
  requestCarouselSlideSubtitles,
  uploadQueueVisualMedia,
} from '../lib/apiClient';
import {
  DriveApiDisabledError,
  DriveAuthExpiredError,
  fetchDriveImageAsMediaAsset,
  findMatchingBrandSubfolder,
  listDriveFolderContents,
  listDriveFolderImagesDeep,
  rememberBrandSubfolder,
  resolvePreferredBrandDriveTarget,
} from '../lib/googleDriveAssets';
import {
  clearGoogleDriveToken,
  getGoogleDriveAccessToken,
  signInGoogleDrive,
} from '../lib/googleDriveAuth';
import {
  buildCarouselSlidesFromItem,
  buildIgStorySlidesFromItem,
  BUILTIN_THEMES,
  extractCreativeCopy,
  isIgStoryPhotoLayout,
  loadImageElementCached,
  RATIO_CONFIG,
  REELS_SAFE_ZONE_METRICS,
  renderCarouselSlideOnCanvas,
  renderPosterOnCanvas,
  resolveCarouselOverlayColor,
  resolveOverlayOpacityPercent,
  suggestRatioForChannel,
} from '../lib/posterRenderer';
import { ensurePosterFontsLoaded } from '../lib/posterFonts';
import { upsertCloudMediaVaultAsset } from '../lib/cloudSync';
import { processPhotoFileForVault, saveMediaVaultAssets } from '../lib/mediaVault';
import {
  clearLocalVisualDraft,
  loadLocalVisualDraft,
  saveLocalCoverThumbnail,
  saveLocalVisualDraft,
} from '../lib/visualDraftCache';
import { CarouselQcReviewModal } from './CarouselQcReviewModal';
import { MediaVaultModal } from './MediaVaultModal';
import { PhotoPromptDirectorModal } from './PhotoPromptDirectorModal';
import { PhotoToVideoPromptModal } from './PhotoToVideoPromptModal';
import { PosterVisualAuditPanel } from './PosterVisualAuditPanel';
import {
  clampCustomFontScalePercent,
  CUSTOM_FONT_SCALE_DEFAULT,
  CUSTOM_FONT_SCALE_MAX,
  CUSTOM_FONT_SCALE_MIN,
  FONT_SCALE_PRESET_TO_PERCENT,
  getBrandVisualIdentity,
  getVisualFontOption,
  VISUAL_FONT_OPTIONS,
  type BeforeAfterSplitDirection,
  type BrandBrain,
  type CarouselBodyAlign,
  type CarouselBodyLineSpacing,
  type CarouselBodyScale,
  type CarouselFontScale,
  type CarouselOverlayTone,
  type CarouselPhotoLayout,
  type CarouselQcReviewResult,
  type CarouselQcReviewerProvider,
  type CarouselQcReviewSlideInput,
  type CarouselQcSlideTextFix,
  type CarouselSlideBgTone,
  type CarouselSlideDraft,
  type CarouselSubtitleMode,
  type CarouselTextAlign,
  type CarouselTextPosition,
  type ContentQueueItem,
  type GroundingSource,
  type ImageAspectRatio,
  type QueueVisualDraft,
  type SinglePosterPhotoStyle,
  type TornPaperPosition,
  type VisualCardTheme,
  type VisualFontStyle,
  type VisualLayoutStyle,
  type VisualTextTone,
} from '../shared/marketingTypes';

interface QueueVisualStudioProps {
  activeBrand: BrandBrain;
  allowedBrandNames?: string[];
  item: ContentQueueItem;
  cloudWorkspaceId?: string | null;
  onSyncVisualDraft?: (draft: QueueVisualDraft) => void;
  onSyncDriveFolderId?: (folderId: string) => void;
  onUpdateBrandFontStyle?: (fontStyle: VisualFontStyle) => void;
  onAttachVisual: (
    imageUrl: string,
    aspectRatio: ImageAspectRatio,
    visualDraft?: QueueVisualDraft
  ) => void;
  onAttachCarousel?: (
    coverUrl: string,
    carouselUrls: string[],
    aspectRatio: ImageAspectRatio,
    visualDraft?: QueueVisualDraft
  ) => void;
  onRemoveVisual: () => void;
  onOpenMobileHandoff?: (options?: {
    hasUnsavedVisualChanges?: boolean;
    onSyncVisualsToCloud?: () => Promise<void>;
  }) => void;
  onNotify: (message: string) => void;
}

function isSafeImageSrc(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/media/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isIgStoryQueueItem(item: ContentQueueItem): boolean {
  const haystack = `${item.channel || ''} ${item.contentType || ''} ${item.title || ''}`;
  return /\b(ig\s*story|instagram\s*story|story\s*series)\b/i.test(haystack);
}

function getSafeSavedCarouselUrls(item: ContentQueueItem): string[] {
  if (!Array.isArray(item.carouselImageUrls)) return [];
  return item.carouselImageUrls.filter((u) => isSafeImageSrc(u));
}

function resolveDefaultVisualMode(item: ContentQueueItem): 'studio' | 'carousel' {
  if (getSafeSavedCarouselUrls(item).length > 1) {
    return 'carousel';
  }
  if (item.visualDraft?.mode === 'carousel' || item.visualDraft?.mode === 'studio') {
    return item.visualDraft.mode;
  }
  if (item.mediaType === 'carousel' || isIgStoryQueueItem(item)) {
    return 'carousel';
  }
  return 'studio';
}

const LARGE_HASH_CACHE = new Map<string, string>();
const MAX_LARGE_HASH_CACHE = 120;

function fastHashString(input: string): string {
  const isLarge = input.length > 256;
  if (isLarge) {
    const cached = LARGE_HASH_CACHE.get(input);
    if (cached !== undefined) return cached;
  }
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const result = `${(h >>> 0).toString(16)}_${input.length}`;
  if (isLarge) {
    if (LARGE_HASH_CACHE.size >= MAX_LARGE_HASH_CACHE) {
      const oldestKey = LARGE_HASH_CACHE.keys().next().value;
      if (oldestKey !== undefined) LARGE_HASH_CACHE.delete(oldestKey);
    }
    LARGE_HASH_CACHE.set(input, result);
  }
  return result;
}

function computeCarouselSlideRenderHash(params: {
  slide: CarouselSlideDraft;
  slideIndex: number;
  totalSlides: number;
  aspectRatio: ImageAspectRatio;
  theme: VisualCardTheme;
  layoutStyle: VisualLayoutStyle;
  fontStyle: VisualFontStyle;
  brandName: string;
  brandVisual: ReturnType<typeof getBrandVisualIdentity>;
}): string {
  const { slide, brandVisual } = params;
  const payload = JSON.stringify({
    idx: params.slideIndex,
    total: params.totalSlides,
    ratio: params.aspectRatio,
    theme: params.theme,
    layout: params.layoutStyle,
    font: params.fontStyle,
    brand: params.brandName,
    pc: brandVisual.primaryColor,
    sc: brandVisual.secondaryColor,
    ac: brandVisual.accentColor,
    tc: brandVisual.textColor,
    wm: brandVisual.watermarkHandle || '',
    logo: brandVisual.logoDataUrl ? fastHashString(brandVisual.logoDataUrl) : '',
    role: slide.role,
    kicker: slide.kicker,
    headline: slide.headline,
    subheadline: slide.subheadline || '',
    body: slide.body,
    photo: slide.photoDataUrl ? fastHashString(slide.photoDataUrl) : '',
    photo2: slide.secondaryPhotoDataUrl ? fastHashString(slide.secondaryPhotoDataUrl) : '',
    speaker: slide.speakerName || '',
    credit: slide.photoCredit || '',
    pLayout: slide.photoLayout || '',
    poWm: slide.photoOnlyWatermark ? 1 : 0,
    sHint: slide.storyStickerHint || '',
    tornPos: slide.tornPosition || '',
    beforeLbl: slide.beforeLabel || '',
    afterLbl: slide.afterLabel || '',
    splitDir: slide.splitDirection || '',
    statVal: slide.statValue || '',
    pFocus: slide.photoFocusY ?? '',
    tPos: slide.textPosition || '',
    tAlign: slide.textAlign || '',
    sBg: slide.slideBgTone || '',
    oTone: slide.overlayTone || '',
    oCustom: slide.overlayCustomColor || '',
    oInt: slide.overlayIntensity || '',
    oOp: slide.overlayOpacity ?? '',
    tTone: slide.textTone || '',
    fScale: slide.fontScale || '',
    fCustom: slide.customFontScalePercent ?? '',
    bAlign: slide.bodyAlign || '',
    bSpace: slide.bodyLineSpacing || '',
    bScale: slide.bodyScale || '',
    preserved: slide.preservedSavedImageUrl ? fastHashString(slide.preservedSavedImageUrl) : '',
  });
  return fastHashString(payload);
}

function backfillSavedRenderHashes(
  draft: QueueVisualDraft,
  item: ContentQueueItem,
  activeBrand: BrandBrain,
  brandVisual: ReturnType<typeof getBrandVisualIdentity>
): QueueVisualDraft {
  const slides = draft.carousel?.slides;
  const savedUrls = item.carouselImageUrls;
  if (
    !slides ||
    slides.length < 3 ||
    !Array.isArray(savedUrls) ||
    savedUrls.length !== slides.length
  ) {
    return draft;
  }
  const ratio = draft.carousel?.aspectRatio || '4:5';
  const draftTheme = draft.theme || 'brand-guideline';
  const draftLayout = draft.layoutStyle || brandVisual.layoutStyle;
  const draftFont = draft.fontStyle || brandVisual.fontStyle;
  let mutated = false;
  const nextSlides = slides.map((slide, idx) => {
    if (slide.preservedSavedImageUrl) return slide;
    if (slide.renderedHash && isSafeImageSrc(slide.renderedImageUrl)) return slide;
    const savedUrl = savedUrls[idx];
    if (!isSafeImageSrc(savedUrl)) return slide;
    mutated = true;
    return {
      ...slide,
      renderedImageUrl: savedUrl,
      renderedHash: computeCarouselSlideRenderHash({
        slide,
        slideIndex: idx,
        totalSlides: slides.length,
        aspectRatio: ratio,
        theme: draftTheme,
        layoutStyle: draftLayout,
        fontStyle: draftFont,
        brandName: activeBrand.brandName,
        brandVisual,
      }),
    };
  });
  if (!mutated) return draft;
  return {
    ...draft,
    carousel: {
      aspectRatio: ratio,
      slides: nextSlides,
    },
  };
}

function isCarouselDraftMismatchedWithSaved(
  draft: QueueVisualDraft | null | undefined,
  item: ContentQueueItem
): boolean {
  const savedUrls = getSafeSavedCarouselUrls(item);
  if (savedUrls.length < 2) return false;

  const slides = draft?.carousel?.slides;
  if (!Array.isArray(slides) || slides.length < 2) return true;

  const savedUrlSet = new Set(savedUrls);
  const matchingUrlCount = slides.filter(
    (s) =>
      (s.renderedImageUrl && savedUrlSet.has(s.renderedImageUrl)) ||
      (s.preservedSavedImageUrl && savedUrlSet.has(s.preservedSavedImageUrl))
  ).length;

  // Draft already links directly to current saved carousel URLs (compatible even during in-progress slide edits)
  if (matchingUrlCount > 0) return false;

  // Draft recorded renderedImageUrls from a DIFFERENT older render -> stale
  const hasAnyRenderedUrl = slides.some((s) => isSafeImageSrc(s.renderedImageUrl));
  if (hasAnyRenderedUrl) return true;

  // Slide count differs with zero URL overlap -> mismatched draft (e.g., 5-slide starter template vs 6 saved slides)
  if (slides.length !== savedUrls.length) return true;

  // Un-timestamped starter-kit template while real saved carousel images exist -> stale template
  if (!draft?.savedAt) return true;

  // Text-only draft with no photos/preserved images whose savedAt is older than item.updatedAt -> stale template
  const hasAnyVisualAsset = slides.some(
    (s) =>
      Boolean(s.photoDataUrl) ||
      Boolean(s.secondaryPhotoDataUrl) ||
      Boolean(s.preservedSavedImageUrl)
  );
  const draftMs = Date.parse(draft.savedAt);
  const itemMs = item.updatedAt ? Date.parse(item.updatedAt) : Number.NaN;
  if (
    !hasAnyVisualAsset &&
    Number.isFinite(draftMs) &&
    Number.isFinite(itemMs) &&
    draftMs + 5000 < itemMs
  ) {
    return true;
  }

  return false;
}

function buildPreservedSavedCarouselSlides(
  item: ContentQueueItem,
  activeBrand: BrandBrain
): CarouselSlideDraft[] {
  const savedUrls = getSafeSavedCarouselUrls(item);
  if (savedUrls.length === 0) {
    return buildCarouselSlidesFromItem(item, activeBrand, 5);
  }
  const baseSlides = buildCarouselSlidesFromItem(
    item,
    activeBrand,
    Math.max(3, Math.min(8, savedUrls.length))
  );
  const total = savedUrls.length;
  return savedUrls.map((savedUrl, idx) => {
    const fallbackSlide = baseSlides[idx];
    const role: CarouselSlideDraft['role'] =
      idx === 0 ? 'cover' : idx === total - 1 ? 'cta' : 'content';
    return {
      ...(fallbackSlide ?? {
        id: `saved-slide-${idx + 1}`,
        role,
        kicker: `SLIDE ${String(idx + 1).padStart(2, '0')}`,
        headline: item.title || `Slide ${idx + 1}`,
        body: '',
      }),
      id: fallbackSlide?.id || `saved-slide-${idx + 1}`,
      role,
      preservedSavedImageUrl: savedUrl,
      renderedImageUrl: savedUrl,
    };
  });
}

function buildBaselineCarouselSlides(
  item: ContentQueueItem,
  activeBrand: BrandBrain,
  count: number
): CarouselSlideDraft[] {
  const savedUrls = getSafeSavedCarouselUrls(item);
  if (savedUrls.length > 1) {
    return buildPreservedSavedCarouselSlides(item, activeBrand);
  }
  return buildCarouselSlidesFromItem(item, activeBrand, count);
}

export function QueueVisualStudio({
  activeBrand,
  allowedBrandNames,
  item,
  cloudWorkspaceId,
  onSyncVisualDraft,
  onSyncDriveFolderId,
  onUpdateBrandFontStyle,
  onAttachVisual,
  onAttachCarousel,
  onRemoveVisual,
  onOpenMobileHandoff,
  onNotify,
}: QueueVisualStudioProps) {
  const brandVisual = useMemo(() => getBrandVisualIdentity(activeBrand), [activeBrand]);
  const savedCarouselUrlsInit = getSafeSavedCarouselUrls(item);
  const initialDraft =
    item.visualDraft && !isCarouselDraftMismatchedWithSaved(item.visualDraft, item)
      ? item.visualDraft
      : undefined;
  const initialCopy = extractCreativeCopy(item, activeBrand);
  const initialCarouselCount =
    initialDraft?.carousel?.slides && initialDraft.carousel.slides.length >= 2
      ? initialDraft.carousel.slides.length
      : savedCarouselUrlsInit.length >= 2
        ? Math.min(10, savedCarouselUrlsInit.length)
        : 5;

  const [mode, setMode] = useState<'studio' | 'carousel' | 'upload' | 'url'>(() =>
    resolveDefaultVisualMode(item)
  );
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>(
    () =>
      initialDraft?.single?.aspectRatio ||
      item.imageAspectRatio ||
      suggestRatioForChannel(item.channel, item.contentType)
  );
  const [theme, setTheme] = useState<VisualCardTheme>(
    () => initialDraft?.theme || 'brand-guideline'
  );
  const [layoutStyle, setLayoutStyle] = useState<VisualLayoutStyle>(
    () => initialDraft?.layoutStyle || brandVisual.layoutStyle
  );
  const [fontStyle, setFontStyle] = useState<VisualFontStyle>(
    () => initialDraft?.fontStyle || brandVisual.fontStyle
  );
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [reelsSafeZone, setReelsSafeZone] = useState<boolean>(
    () => initialDraft?.single?.reelsSafeZone ?? true
  );
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState<boolean>(true);

  const [badgeText, setBadgeText] = useState(
    () => initialDraft?.single?.badgeText ?? item.channel.toUpperCase()
  );
  const [headline, setHeadline] = useState(() => initialDraft?.single?.headline ?? initialCopy.headline);
  const [subcopy, setSubcopy] = useState(() => initialDraft?.single?.subcopy ?? initialCopy.subcopy);
  const [ctaText, setCtaText] = useState(() => initialDraft?.single?.ctaText ?? initialCopy.cta);
  const [bgPhotoSrc, setBgPhotoSrc] = useState<string | null>(
    () => initialDraft?.single?.bgPhotoUrl ?? null
  );
  const [singlePhotoStyle, setSinglePhotoStyle] = useState<SinglePosterPhotoStyle>(
    () => initialDraft?.single?.photoStyle ?? 'standard'
  );
  const [singleSecondaryPhotoSrc, setSingleSecondaryPhotoSrc] = useState<string | null>(
    () => initialDraft?.single?.secondaryPhotoUrl ?? null
  );
  const [singleTornPosition, setSingleTornPosition] = useState<TornPaperPosition>(
    () => initialDraft?.single?.tornPosition ?? 'center'
  );
  const [singleBeforeLabel, setSingleBeforeLabel] = useState<string>(
    () => initialDraft?.single?.beforeLabel ?? ''
  );
  const [singleAfterLabel, setSingleAfterLabel] = useState<string>(
    () => initialDraft?.single?.afterLabel ?? ''
  );
  const [singleSplitDirection, setSingleSplitDirection] = useState<BeforeAfterSplitDirection>(
    () => initialDraft?.single?.splitDirection ?? 'horizontal'
  );
  const [singleStatValue, setSingleStatValue] = useState<string>(
    () => initialDraft?.single?.statValue ?? ''
  );
  const [singlePhotoFocusY, setSinglePhotoFocusY] = useState<number>(
    () => initialDraft?.single?.photoFocusY ?? 35
  );
  const [singlePhotoCredit, setSinglePhotoCredit] = useState<string>(
    () => initialDraft?.single?.photoCredit ?? ''
  );
  const [singleTextPosition, setSingleTextPosition] = useState<CarouselTextPosition>(
    () => initialDraft?.single?.textPosition ?? 'center'
  );
  const [singleTextAlign, setSingleTextAlign] = useState<CarouselTextAlign>(
    () => initialDraft?.single?.textAlign ?? 'center'
  );
  const [bgOverlayTone, setBgOverlayTone] = useState<CarouselOverlayTone>(
    () => initialDraft?.single?.bgOverlayTone ?? 'brand-accent'
  );
  const [bgOverlayCustomColor, setBgOverlayCustomColor] = useState<string>(
    () => initialDraft?.single?.bgOverlayCustomColor ?? ''
  );
  const [bgOverlayOpacity, setBgOverlayOpacity] = useState<number>(
    () => initialDraft?.single?.bgOverlayOpacity ?? 65
  );
  const [bgTextTone, setBgTextTone] = useState<VisualTextTone>(
    () => initialDraft?.single?.bgTextTone ?? 'auto'
  );

  // Multi-Slide Carousel & IG Story Series state (4–7 slides)
  const [carouselRatio, setCarouselRatio] = useState<ImageAspectRatio>(
    () =>
      initialDraft?.carousel?.aspectRatio ||
      (isIgStoryQueueItem(item)
        ? '9:16'
        : Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 1
          ? item.imageAspectRatio
          : undefined) ||
      '4:5'
  );
  const [carouselSlideCount, setCarouselSlideCount] = useState<number>(() =>
    !initialDraft?.carousel?.slides && savedCarouselUrlsInit.length < 2 && isIgStoryQueueItem(item)
      ? 4
      : initialCarouselCount
  );
  const [carouselSlides, setCarouselSlides] = useState<CarouselSlideDraft[]>(() => {
    if (initialDraft?.carousel?.slides && initialDraft.carousel.slides.length >= 2) {
      const normalized = backfillSavedRenderHashes(initialDraft, item, activeBrand, brandVisual);
      return normalized.carousel?.slides ?? initialDraft.carousel.slides;
    }
    if (savedCarouselUrlsInit.length >= 2) {
      return buildPreservedSavedCarouselSlides(item, activeBrand);
    }
    if (isIgStoryQueueItem(item)) {
      return buildIgStorySlidesFromItem(item, activeBrand);
    }
    return buildBaselineCarouselSlides(item, activeBrand, initialCarouselCount);
  });
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [customFontInput, setCustomFontInput] = useState<string | null>(null);
  const [draggingSlideIdx, setDraggingSlideIdx] = useState<number | null>(null);
  const [dragOverSlideIdx, setDragOverSlideIdx] = useState<number | null>(null);
  const [carouselPreviewUrls, setCarouselPreviewUrls] = useState<string[]>([]);
  const [showStorySafeZone, setShowStorySafeZone] = useState<boolean>(true);
  const [previousNonStorySnapshot, setPreviousNonStorySnapshot] = useState<{
    ratio: ImageAspectRatio;
    slides: CarouselSlideDraft[];
  } | null>(null);
  const [carouselPreviewZoom, setCarouselPreviewZoom] = useState<number>(100);
  const [carouselLightboxOpen, setCarouselLightboxOpen] = useState<boolean>(false);
  const [carouselLightboxZoom, setCarouselLightboxZoom] = useState<number>(100);
  const [isPanningPreview, setIsPanningPreview] = useState<boolean>(false);
  const inlinePreviewScrollRef = useRef<HTMLDivElement | null>(null);
  const lightboxScrollRef = useRef<HTMLDivElement | null>(null);
  const dragPanRef = useRef<{
    target: 'inline' | 'lightbox';
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const [carouselUploadProgress, setCarouselUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [isOptimizingSlides, setIsOptimizingSlides] = useState(false);
  const [autoMatchingDrive, setAutoMatchingDrive] = useState(false);
  const [autoMatchStatus, setAutoMatchStatus] = useState<string | null>(null);
  const [subtitleAiMode, setSubtitleAiMode] = useState<CarouselSubtitleMode>('practitioner');
  const [generatingSubtitleScope, setGeneratingSubtitleScope] = useState<null | 'single' | 'all'>(
    null
  );
  const [subtitleEvidenceBySlideId, setSubtitleEvidenceBySlideId] = useState<
    Record<
      string,
      {
        mode: CarouselSubtitleMode;
        basisNote: string;
        sources: GroundingSource[];
        groundingUsed: boolean;
      }
    >
  >({});
  const [previousSubtitleBySlideId, setPreviousSubtitleBySlideId] = useState<
    Record<string, string>
  >({});
  const [vaultTarget, setVaultTarget] = useState<
    null | 'single' | 'single-secondary' | 'carousel' | 'carousel-secondary'
  >(null);
  const [promptDirectorTarget, setPromptDirectorTarget] = useState<null | 'single' | 'carousel'>(
    null
  );
  const [photoToVideoTarget, setPhotoToVideoTarget] = useState<null | 'single' | 'carousel'>(null);
  const [posterAuditModalImage, setPosterAuditModalImage] = useState<string | null>(null);
  const [carouselQcOpen, setCarouselQcOpen] = useState(false);
  const [carouselQcLoading, setCarouselQcLoading] = useState(false);
  const [carouselQcPhase, setCarouselQcPhase] = useState('');
  const [carouselQcError, setCarouselQcError] = useState<string | null>(null);
  const [carouselQcResult, setCarouselQcResult] = useState<CarouselQcReviewResult | null>(null);
  const [carouselQcReviewer, setCarouselQcReviewer] =
    useState<CarouselQcReviewerProvider>('gemini');
  const [carouselQcResultsByProvider, setCarouselQcResultsByProvider] = useState<
    Partial<Record<CarouselQcReviewerProvider, CarouselQcReviewResult>>
  >({});
  const [carouselQcThumbnails, setCarouselQcThumbnails] = useState<string[]>([]);
  const [carouselQcAppliedSlides, setCarouselQcAppliedSlides] = useState<number[]>([]);
  const [carouselQcSignature, setCarouselQcSignature] = useState<string>('');

  useEffect(() => {
    setCarouselQcOpen(false);
    setCarouselQcResult(null);
    setCarouselQcResultsByProvider({});
    setCarouselQcError(null);
    setCarouselQcThumbnails([]);
    setCarouselQcAppliedSlides([]);
    setCarouselQcSignature('');
  }, [item.id]);

  const [manualUrl, setManualUrl] = useState(item.imageUrl || '');
  const [isHosting, setIsHosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const secondaryBgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const hydratedItemIdRef = useRef<string | null>(null);
  const isHydratingRef = useRef<boolean>(true);
  const lastSavedAtRef = useRef<string | undefined>(item.visualDraft?.savedAt);
  const ownSavedAtSetRef = useRef<Set<string>>(new Set());
  const hasPendingLocalEditRef = useRef<boolean>(false);
  const lastPersistedSignatureRef = useRef<string>('');
  const hostedAssetCacheRef = useRef<Map<string, string>>(new Map());
  const cloudDraftSyncTimerRef = useRef<number | null>(null);
  const carouselSlidePreviewCacheRef = useRef<Map<string, string>>(new Map());
  const carouselPreviewUrlsRef = useRef<string[]>([]);
  carouselPreviewUrlsRef.current = carouselPreviewUrls;
  const hasRenderedSingleCanvasRef = useRef<boolean>(false);
  const lastSingleCanvasKeyRef = useRef<string>('');
  const pendingLocalDraftRef = useRef<{
    itemId: string;
    draftCore: Omit<QueueVisualDraft, 'savedAt'>;
    signature?: string;
    syncFn?: (draft: QueueVisualDraft) => void;
  } | null>(null);
  const pendingCloudDraftRef = useRef<{
    itemId: string;
    draft: QueueVisualDraft;
    syncFn: (draft: QueueVisualDraft) => void;
  } | null>(null);
  const onSyncVisualDraftRef = useRef(onSyncVisualDraft);
  onSyncVisualDraftRef.current = onSyncVisualDraft;
  const onAttachVisualRef = useRef(onAttachVisual);
  onAttachVisualRef.current = onAttachVisual;
  const onAttachCarouselRef = useRef(onAttachCarousel);
  onAttachCarouselRef.current = onAttachCarousel;

  function flushPendingVisualDraftSync() {
    if (pendingLocalDraftRef.current) {
      const localPending = pendingLocalDraftRef.current;
      pendingLocalDraftRef.current = null;
      const resolvedSignature = localPending.signature || JSON.stringify(localPending.draftCore);
      if (
        lastPersistedSignatureRef.current &&
        resolvedSignature === lastPersistedSignatureRef.current
      ) {
        hasPendingLocalEditRef.current = false;
      } else {
        const nowIso = new Date().toISOString();
        lastPersistedSignatureRef.current = resolvedSignature;
        lastSavedAtRef.current = nowIso;
        ownSavedAtSetRef.current.add(nowIso);
        if (ownSavedAtSetRef.current.size > 40) {
          const oldest = ownSavedAtSetRef.current.values().next().value;
          if (oldest) ownSavedAtSetRef.current.delete(oldest);
        }
        hasPendingLocalEditRef.current = false;
        const draftPayload: QueueVisualDraft = {
          ...localPending.draftCore,
          savedAt: nowIso,
        };
        void saveLocalVisualDraft(localPending.itemId, draftPayload);
        if (localPending.syncFn) {
          pendingCloudDraftRef.current = {
            itemId: localPending.itemId,
            draft: draftPayload,
            syncFn: localPending.syncFn,
          };
        }
      }
    }

    if (cloudDraftSyncTimerRef.current) {
      window.clearTimeout(cloudDraftSyncTimerRef.current);
      cloudDraftSyncTimerRef.current = null;
    }

    if (!pendingCloudDraftRef.current) return;
    const pending = pendingCloudDraftRef.current;
    pendingCloudDraftRef.current = null;

    void (async () => {
      const cache = hostedAssetCacheRef.current;
      const draftPayload = pending.draft;
      const singleRatio = draftPayload.single?.aspectRatio || '1:1';
      const slidesRatio = draftPayload.carousel?.aspectRatio || '4:5';
      const hostedBg = await ensureHostedAssetUrl(
        draftPayload.single?.bgPhotoUrl,
        singleRatio,
        cache
      );
      const hostedSingleSecondary = await ensureHostedAssetUrl(
        draftPayload.single?.secondaryPhotoUrl,
        singleRatio,
        cache
      );
      const hostedSlides = await Promise.all(
        (draftPayload.carousel?.slides ?? []).map(async (slide) => {
          const hostedPhoto = await ensureHostedAssetUrl(slide.photoDataUrl, slidesRatio, cache);
          const hostedSecondary = await ensureHostedAssetUrl(
            slide.secondaryPhotoDataUrl,
            slidesRatio,
            cache
          );
          return {
            ...slide,
            photoDataUrl: hostedPhoto,
            secondaryPhotoDataUrl: hostedSecondary,
          };
        })
      );
      const cloudDraft: QueueVisualDraft = {
        ...draftPayload,
        single: draftPayload.single
          ? {
              ...draftPayload.single,
              bgPhotoUrl: hostedBg,
              secondaryPhotoUrl: hostedSingleSecondary,
            }
          : undefined,
        carousel: draftPayload.carousel
          ? {
              ...draftPayload.carousel,
              slides: hostedSlides,
            }
          : undefined,
      };
      pending.syncFn(cloudDraft);
    })();
  }

  // Guarantee in-progress Visual Studio edits flush to IndexedDB & Cloud on item switch, close, or tab hide
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingVisualDraftSync();
      }
    };
    const handlePageHide = () => {
      flushPendingVisualDraftSync();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      flushPendingVisualDraftSync();
    };
  }, []);

  useEffect(() => {
    return () => {
      flushPendingVisualDraftSync();
    };
  }, [item.id]);
  const [photoLoadedTick, setPhotoLoadedTick] = useState(0);
  const [secondaryPhotoLoadedTick, setSecondaryPhotoLoadedTick] = useState(0);
  const [logoLoadedTick, setLogoLoadedTick] = useState(0);
  const [fontLoadedTick, setFontLoadedTick] = useState(0);

  function buildDraftSnapshot(
    overrideMode?: 'studio' | 'carousel',
    overrideSlides?: CarouselSlideDraft[],
    overrideBgPhotoUrl?: string | null,
    savedAtIso = new Date().toISOString(),
    overrideSecondaryPhotoUrl?: string | null
  ): QueueVisualDraft {
    const resolvedMode: 'studio' | 'carousel' =
      overrideMode ?? (mode === 'carousel' ? 'carousel' : 'studio');
    const slidesToStore = overrideSlides ?? carouselSlides;
    const photoToStore = overrideBgPhotoUrl !== undefined ? overrideBgPhotoUrl : bgPhotoSrc;
    const secondaryToStore =
      overrideSecondaryPhotoUrl !== undefined ? overrideSecondaryPhotoUrl : singleSecondaryPhotoSrc;
    return {
      mode: resolvedMode,
      theme,
      layoutStyle,
      fontStyle,
      single: {
        aspectRatio,
        photoStyle: singlePhotoStyle,
        badgeText,
        headline,
        subcopy,
        ctaText,
        reelsSafeZone,
        ...(photoToStore ? { bgPhotoUrl: photoToStore } : {}),
        ...(secondaryToStore ? { secondaryPhotoUrl: secondaryToStore } : {}),
        tornPosition: singleTornPosition,
        ...(singleBeforeLabel ? { beforeLabel: singleBeforeLabel } : {}),
        ...(singleAfterLabel ? { afterLabel: singleAfterLabel } : {}),
        splitDirection: singleSplitDirection,
        ...(singleStatValue ? { statValue: singleStatValue } : {}),
        photoFocusY: singlePhotoFocusY,
        ...(singlePhotoCredit ? { photoCredit: singlePhotoCredit } : {}),
        textPosition: singleTextPosition,
        textAlign: singleTextAlign,
        bgOverlayTone,
        ...(bgOverlayCustomColor ? { bgOverlayCustomColor } : {}),
        bgOverlayOpacity,
        bgTextTone,
      },
      carousel: {
        aspectRatio: carouselRatio,
        slides: slidesToStore,
      },
      savedAt: savedAtIso,
    };
  }

  function applyDraftToEditorState(
    draft: QueueVisualDraft,
    options?: { preserveSlideIndex?: boolean }
  ) {
    setMode(draft.mode === 'carousel' ? 'carousel' : 'studio');
    if (draft.theme) setTheme(draft.theme);
    if (draft.layoutStyle) setLayoutStyle(draft.layoutStyle);
    if (draft.fontStyle) setFontStyle(draft.fontStyle);
    if (draft.single) {
      setAspectRatio(draft.single.aspectRatio || suggestRatioForChannel(item.channel, item.contentType));
      setSinglePhotoStyle(draft.single.photoStyle ?? 'standard');
      setBadgeText(draft.single.badgeText ?? item.channel.toUpperCase());
      setHeadline(draft.single.headline ?? '');
      setSubcopy(draft.single.subcopy ?? '');
      setCtaText(draft.single.ctaText ?? '');
      setReelsSafeZone(draft.single.reelsSafeZone ?? true);
      setBgPhotoSrc(draft.single.bgPhotoUrl ?? null);
      setSingleSecondaryPhotoSrc(draft.single.secondaryPhotoUrl ?? null);
      setSingleTornPosition(draft.single.tornPosition ?? 'center');
      setSingleBeforeLabel(draft.single.beforeLabel ?? '');
      setSingleAfterLabel(draft.single.afterLabel ?? '');
      setSingleSplitDirection(draft.single.splitDirection ?? 'horizontal');
      setSingleStatValue(draft.single.statValue ?? '');
      setSinglePhotoFocusY(draft.single.photoFocusY ?? 35);
      setSinglePhotoCredit(draft.single.photoCredit ?? '');
      setSingleTextPosition(draft.single.textPosition ?? 'center');
      setSingleTextAlign(draft.single.textAlign ?? 'center');
      setBgOverlayTone(draft.single.bgOverlayTone ?? 'brand-accent');
      setBgOverlayCustomColor(draft.single.bgOverlayCustomColor ?? '');
      setBgOverlayOpacity(draft.single.bgOverlayOpacity ?? 65);
      setBgTextTone(draft.single.bgTextTone ?? 'auto');
    }
    let nextSlideCount = carouselSlides.length;
    const savedUrls = getSafeSavedCarouselUrls(item);
    if (savedUrls.length >= 2 && isCarouselDraftMismatchedWithSaved(draft, item)) {
      const preservedSlides = buildPreservedSavedCarouselSlides(item, activeBrand);
      nextSlideCount = preservedSlides.length;
      setMode('carousel');
      setCarouselRatio(item.imageAspectRatio || draft.carousel?.aspectRatio || '4:5');
      setCarouselSlideCount(preservedSlides.length);
      setCarouselSlides(preservedSlides);
    } else if (draft.carousel && Array.isArray(draft.carousel.slides) && draft.carousel.slides.length >= 2) {
      const normalizedDraft = backfillSavedRenderHashes(draft, item, activeBrand, brandVisual);
      const nextSlides = normalizedDraft.carousel?.slides ?? draft.carousel.slides;
      nextSlideCount = nextSlides.length;
      setCarouselRatio(draft.carousel.aspectRatio || '4:5');
      setCarouselSlideCount(nextSlides.length);
      setCarouselSlides(nextSlides);
    }
    if (options?.preserveSlideIndex) {
      setActiveSlideIndex((prev) => Math.max(0, Math.min(prev, Math.max(0, nextSlideCount - 1))));
    } else {
      setActiveSlideIndex(0);
    }
  }

  // Keyboard shortcuts while Carousel Zoom Lightbox is open
  useEffect(() => {
    if (!carouselLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCarouselLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveSlideIndex((prev) => Math.min(Math.max(0, carouselSlides.length - 1), prev + 1));
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setCarouselLightboxZoom((z) => Math.min(300, z + 25));
      } else if (e.key === '-') {
        e.preventDefault();
        setCarouselLightboxZoom((z) => Math.max(75, z - 25));
      } else if (e.key === '0') {
        e.preventDefault();
        setCarouselLightboxZoom(100);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [carouselLightboxOpen, carouselSlides.length]);

  const INLINE_ZOOM_WIDTH_CLASS: Record<number, string> = {
    75: 'w-[75%]',
    100: 'w-full',
    125: 'w-[125%]',
    150: 'w-[150%]',
    175: 'w-[175%]',
    200: 'w-[200%]',
    225: 'w-[225%]',
    250: 'w-[250%]',
  };

  const LIGHTBOX_ZOOM_WIDTH_CLASS: Record<number, string> = {
    75: 'w-[340px] sm:w-[405px]',
    100: 'w-[420px] sm:w-[540px]',
    125: 'w-[525px] sm:w-[675px]',
    150: 'w-[630px] sm:w-[810px]',
    175: 'w-[735px] sm:w-[945px]',
    200: 'w-[840px] sm:w-[1080px]',
    225: 'w-[945px] sm:w-[1215px]',
    250: 'w-[1050px] sm:w-[1350px]',
    275: 'w-[1155px] sm:w-[1485px]',
    300: 'w-[1260px] sm:w-[1620px]',
  };

  function handleStartPreviewPan(
    target: 'inline' | 'lightbox',
    e: React.MouseEvent<HTMLDivElement>
  ) {
    const zoom = target === 'inline' ? carouselPreviewZoom : carouselLightboxZoom;
    if (zoom <= 100) return;
    const container =
      target === 'inline' ? inlinePreviewScrollRef.current : lightboxScrollRef.current;
    if (!container) return;
    e.preventDefault();
    dragPanRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    };
    setIsPanningPreview(true);
  }

  function handleMovePreviewPan(e: React.MouseEvent<HTMLDivElement>) {
    const pan = dragPanRef.current;
    if (!pan) return;
    const container =
      pan.target === 'inline' ? inlinePreviewScrollRef.current : lightboxScrollRef.current;
    if (!container) return;
    e.preventDefault();
    container.scrollLeft = pan.scrollLeft - (e.clientX - pan.startX);
    container.scrollTop = pan.scrollTop - (e.clientY - pan.startY);
  }

  function handleEndPreviewPan() {
    if (!dragPanRef.current) return;
    dragPanRef.current = null;
    setIsPanningPreview(false);
  }

  // Ensure decorative poster Google Fonts & selected font are loaded before Canvas renders
  useEffect(() => {
    let active = true;
    const spec = getVisualFontOption(fontStyle).canvasLoadSpec;
    void ensurePosterFontsLoaded().then(() => {
      if (!active) return;
      if (typeof document !== 'undefined' && document.fonts?.load) {
        document.fonts
          .load(spec)
          .then(() => {
            if (active) setFontLoadedTick((t) => t + 1);
          })
          .catch(() => {
            // ignore font loader errors
          });
      }
    });
    return () => {
      active = false;
    };
  }, [fontStyle]);

  // Hydrate saved visual draft (Cloud visualDraft + IndexedDB local draft) when opening or switching queue items
  useEffect(() => {
    let cancelled = false;
    const isNewItem = hydratedItemIdRef.current !== item.id;
    const remoteSavedAt = item.visualDraft?.savedAt;
    const isOwnEcho = Boolean(remoteSavedAt && ownSavedAtSetRef.current.has(remoteSavedAt));
    const isActivelyEditingLocally =
      hasPendingLocalEditRef.current || cloudDraftSyncTimerRef.current !== null;
    const hasNewerRemoteDraft =
      !isNewItem &&
      Boolean(remoteSavedAt) &&
      !isOwnEcho &&
      !isActivelyEditingLocally &&
      remoteSavedAt !== lastSavedAtRef.current &&
      (!lastSavedAtRef.current || Date.parse(remoteSavedAt!) > Date.parse(lastSavedAtRef.current));

    if (!isNewItem && !hasNewerRemoteDraft) {
      setManualUrl(item.imageUrl || '');
      return;
    }

    if (isNewItem) {
      ownSavedAtSetRef.current.clear();
      hasPendingLocalEditRef.current = false;
    }

    isHydratingRef.current = true;
    setManualUrl(item.imageUrl || '');
    setSubtitleEvidenceBySlideId({});
    setPreviousSubtitleBySlideId({});
    setError(null);

    const rawCloudDraft = item.visualDraft;
    const cloudDraft =
      rawCloudDraft && !isCarouselDraftMismatchedWithSaved(rawCloudDraft, item)
        ? rawCloudDraft
        : undefined;
    if (hasNewerRemoteDraft && cloudDraft) {
      applyDraftToEditorState(cloudDraft, { preserveSlideIndex: true });
      lastSavedAtRef.current = cloudDraft.savedAt;
      lastPersistedSignatureRef.current = JSON.stringify({
        mode: cloudDraft.mode,
        theme: cloudDraft.theme,
        layoutStyle: cloudDraft.layoutStyle,
        fontStyle: cloudDraft.fontStyle,
        single: cloudDraft.single,
        carousel: cloudDraft.carousel,
      });
      isHydratingRef.current = false;
      return;
    }

    // Immediate synchronous baseline before checking IndexedDB
    const savedUrls = getSafeSavedCarouselUrls(item);
    if (cloudDraft) {
      applyDraftToEditorState(cloudDraft, { preserveSlideIndex: !isNewItem });
      lastSavedAtRef.current = cloudDraft.savedAt;
    } else {
      const nextCopy = extractCreativeCopy(item, activeBrand);
      const defaultMode = resolveDefaultVisualMode(item);
      const nextCount =
        savedUrls.length >= 2 ? Math.min(10, savedUrls.length) : isIgStoryQueueItem(item) ? 4 : 5;
      setMode(defaultMode);
      setBadgeText(item.channel.toUpperCase());
      setHeadline(nextCopy.headline);
      setSubcopy(nextCopy.subcopy);
      setCtaText(nextCopy.cta);
      setBgPhotoSrc(null);
      setSinglePhotoStyle('standard');
      setSingleSecondaryPhotoSrc(null);
      setSingleTornPosition('center');
      setSinglePhotoFocusY(35);
      setSinglePhotoCredit('');
      setBgOverlayTone('brand-accent');
      setBgOverlayCustomColor('');
      setBgOverlayOpacity(65);
      setBgTextTone('auto');
      setAspectRatio(item.imageAspectRatio || suggestRatioForChannel(item.channel, item.contentType));
      setTheme('brand-guideline');
      setLayoutStyle(brandVisual.layoutStyle);
      setFontStyle(brandVisual.fontStyle);
      setCarouselRatio(
        savedUrls.length > 1
          ? item.imageAspectRatio || '4:5'
          : isIgStoryQueueItem(item)
            ? '9:16'
            : '4:5'
      );
      setCarouselSlideCount(nextCount);
      setCarouselSlides(
        savedUrls.length >= 2
          ? buildPreservedSavedCarouselSlides(item, activeBrand)
          : isIgStoryQueueItem(item)
            ? buildIgStorySlidesFromItem(item, activeBrand)
            : buildBaselineCarouselSlides(item, activeBrand, nextCount)
      );
      setActiveSlideIndex(0);
      lastSavedAtRef.current = undefined;
    }

    // Check IndexedDB for any newer local auto-saved draft (ignoring any draft mismatched with current saved carousel)
    void loadLocalVisualDraft(item.id).then((rawLocalDraft) => {
      if (cancelled) return;
      const localDraft =
        rawLocalDraft && !isCarouselDraftMismatchedWithSaved(rawLocalDraft, item)
          ? rawLocalDraft
          : null;
      const cloudTime = cloudDraft?.savedAt ? Date.parse(cloudDraft.savedAt) : 0;
      const itemUpdatedTime = item.updatedAt ? Date.parse(item.updatedAt) : 0;
      const localTime = localDraft?.savedAt ? Date.parse(localDraft.savedAt) : 0;
      const hasLegacySavedCarousel = !cloudDraft && savedUrls.length > 1;
      const localCarouselHasAssets = Boolean(
        localDraft?.carousel?.slides?.some(
          (s) =>
            Boolean(s.photoDataUrl) ||
            Boolean(s.preservedSavedImageUrl) ||
            Boolean(s.renderedImageUrl)
        )
      );
      const shouldUseLocalDraft = Boolean(
        localDraft &&
          (cloudDraft
            ? localTime >= cloudTime
            : !hasLegacySavedCarousel ||
              localCarouselHasAssets ||
              localTime > itemUpdatedTime)
      );

      if (shouldUseLocalDraft && localDraft) {
        applyDraftToEditorState(localDraft, { preserveSlideIndex: true });
        lastSavedAtRef.current = localDraft.savedAt;
        lastPersistedSignatureRef.current = JSON.stringify({
          mode: localDraft.mode,
          theme: localDraft.theme,
          layoutStyle: localDraft.layoutStyle,
          fontStyle: localDraft.fontStyle,
          single: localDraft.single,
          carousel: localDraft.carousel,
        });
      } else if (cloudDraft) {
        lastPersistedSignatureRef.current = JSON.stringify({
          mode: cloudDraft.mode,
          theme: cloudDraft.theme,
          layoutStyle: cloudDraft.layoutStyle,
          fontStyle: cloudDraft.fontStyle,
          single: cloudDraft.single,
          carousel: cloudDraft.carousel,
        });
      } else {
        lastPersistedSignatureRef.current = '';
      }
      hydratedItemIdRef.current = item.id;
      isHydratingRef.current = false;
    });

    return () => {
      cancelled = true;
    };
  }, [item.id, item.visualDraft?.savedAt]);

  // Debounced auto-save of in-progress Visual Studio draft to IndexedDB so edits survive close/reopen/refresh
  useEffect(() => {
    if (isHydratingRef.current || hydratedItemIdRef.current !== item.id) return;
    if (mode !== 'studio' && mode !== 'carousel') return;

    const draftCore = {
      mode,
      theme,
      layoutStyle,
      fontStyle,
      single: {
        aspectRatio,
        photoStyle: singlePhotoStyle,
        badgeText,
        headline,
        subcopy,
        ctaText,
        reelsSafeZone,
        ...(bgPhotoSrc ? { bgPhotoUrl: bgPhotoSrc } : {}),
        ...(singleSecondaryPhotoSrc ? { secondaryPhotoUrl: singleSecondaryPhotoSrc } : {}),
        tornPosition: singleTornPosition,
        ...(singleBeforeLabel ? { beforeLabel: singleBeforeLabel } : {}),
        ...(singleAfterLabel ? { afterLabel: singleAfterLabel } : {}),
        splitDirection: singleSplitDirection,
        ...(singleStatValue ? { statValue: singleStatValue } : {}),
        photoFocusY: singlePhotoFocusY,
        ...(singlePhotoCredit ? { photoCredit: singlePhotoCredit } : {}),
        textPosition: singleTextPosition,
        textAlign: singleTextAlign,
        bgOverlayTone,
        ...(bgOverlayCustomColor ? { bgOverlayCustomColor } : {}),
        bgOverlayOpacity,
        bgTextTone,
      },
      carousel: {
        aspectRatio: carouselRatio,
        slides: carouselSlides,
      },
    };
    hasPendingLocalEditRef.current = true;
    const syncFnForItem = cloudWorkspaceId ? onSyncVisualDraftRef.current : undefined;
    pendingLocalDraftRef.current = {
      itemId: item.id,
      draftCore,
      syncFn: syncFnForItem,
    };
    const timer = window.setTimeout(() => {
      if (isHydratingRef.current || hydratedItemIdRef.current !== item.id) {
        hasPendingLocalEditRef.current = false;
        pendingLocalDraftRef.current = null;
        return;
      }
      const signature = JSON.stringify(draftCore);
      if (!lastPersistedSignatureRef.current) {
        lastPersistedSignatureRef.current = signature;
        hasPendingLocalEditRef.current = false;
        pendingLocalDraftRef.current = null;
        return;
      }
      if (signature === lastPersistedSignatureRef.current) {
        hasPendingLocalEditRef.current = false;
        pendingLocalDraftRef.current = null;
        return;
      }
      pendingLocalDraftRef.current = null;
      const nowIso = new Date().toISOString();
      lastPersistedSignatureRef.current = signature;
      lastSavedAtRef.current = nowIso;
      ownSavedAtSetRef.current.add(nowIso);
      if (ownSavedAtSetRef.current.size > 40) {
        const oldest = ownSavedAtSetRef.current.values().next().value;
        if (oldest) ownSavedAtSetRef.current.delete(oldest);
      }
      hasPendingLocalEditRef.current = false;
      const draftPayload: QueueVisualDraft = {
        ...draftCore,
        savedAt: nowIso,
      };
      void (async () => {
        let coverThumb: string | undefined;
        const latestCarouselThumb = carouselPreviewUrlsRef.current[0];
        if (mode === 'carousel' && latestCarouselThumb) {
          coverThumb = await downscaleSourceToCoverThumb(latestCarouselThumb);
        } else if (mode === 'studio' && canvasRef.current) {
          coverThumb = downscaleCanvasToCoverThumb(canvasRef.current);
        }
        await saveLocalVisualDraft(
          item.id,
          draftPayload,
          coverThumb ? { coverThumbDataUrl: coverThumb } : undefined
        );
      })();

      // Also sync in-progress Visual Studio draft to Cloud Firestore (debounced 950ms,
      // and guaranteed to flush immediately on close/item switch/tab hide).
      if (cloudWorkspaceId && onSyncVisualDraftRef.current) {
        pendingCloudDraftRef.current = {
          itemId: item.id,
          draft: draftPayload,
          syncFn: onSyncVisualDraftRef.current,
        };
        if (cloudDraftSyncTimerRef.current) {
          window.clearTimeout(cloudDraftSyncTimerRef.current);
        }
        cloudDraftSyncTimerRef.current = window.setTimeout(() => {
          flushPendingVisualDraftSync();
        }, 950);
      }
    }, 550);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    item.id,
    cloudWorkspaceId,
    mode,
    theme,
    layoutStyle,
    fontStyle,
    aspectRatio,
    singlePhotoStyle,
    badgeText,
    headline,
    subcopy,
    ctaText,
    reelsSafeZone,
    bgPhotoSrc,
    singleSecondaryPhotoSrc,
    singleTornPosition,
    singleBeforeLabel,
    singleAfterLabel,
    singleSplitDirection,
    singleStatValue,
    singlePhotoFocusY,
    singlePhotoCredit,
    singleTextPosition,
    singleTextAlign,
    bgOverlayTone,
    bgOverlayCustomColor,
    bgOverlayOpacity,
    bgTextTone,
    carouselRatio,
    carouselSlides,
  ]);

  // Load uploaded product/background photo (Foto 1)
  useEffect(() => {
    if (!bgPhotoSrc) {
      bgImgRef.current = null;
      setPhotoLoadedTick((t) => t + 1);
      return;
    }
    const img = new Image();
    if (/^https?:\/\//i.test(bgPhotoSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      bgImgRef.current = img;
      setPhotoLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      bgImgRef.current = null;
      setPhotoLoadedTick((t) => t + 1);
    };
    img.src = bgPhotoSrc;
  }, [bgPhotoSrc]);

  // Load secondary photo for Single Poster Dual-Photo Torn Paper (Foto 2 / Bawah)
  useEffect(() => {
    if (!singleSecondaryPhotoSrc) {
      secondaryBgImgRef.current = null;
      setSecondaryPhotoLoadedTick((t) => t + 1);
      return;
    }
    const img = new Image();
    if (/^https?:\/\//i.test(singleSecondaryPhotoSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      secondaryBgImgRef.current = img;
      setSecondaryPhotoLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      secondaryBgImgRef.current = null;
      setSecondaryPhotoLoadedTick((t) => t + 1);
    };
    img.src = singleSecondaryPhotoSrc;
  }, [singleSecondaryPhotoSrc]);

  // Load client brand logo from Brand Brain Visual Identity
  useEffect(() => {
    if (!brandVisual.logoDataUrl) {
      logoImgRef.current = null;
      setLogoLoadedTick((t) => t + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      logoImgRef.current = img;
      setLogoLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      logoImgRef.current = null;
      setLogoLoadedTick((t) => t + 1);
    };
    img.src = brandVisual.logoDataUrl;
  }, [brandVisual.logoDataUrl]);

  // Render high-res ad creative card on canvas following Client Brand Guideline
  // Immediate on first paint / item or ratio switch; lightly debounced during rapid typing.
  useEffect(() => {
    if (mode !== 'studio') return;
    const drawNow = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      renderPosterOnCanvas(canvas, {
        activeBrand,
        aspectRatio,
        theme,
        layoutStyle,
        fontStyle,
        photoStyle: singlePhotoStyle,
        badgeText,
        headline,
        subcopy,
        ctaText,
        channelFallback: item.channel,
        bgImg: bgImgRef.current,
        secondaryBgImg: secondaryBgImgRef.current,
        tornPosition: singleTornPosition,
        beforeLabel: singleBeforeLabel || undefined,
        afterLabel: singleAfterLabel || undefined,
        splitDirection: singleSplitDirection,
        statValue: singleStatValue || undefined,
        photoFocusY: singlePhotoFocusY,
        photoCredit: singlePhotoCredit || undefined,
        textPosition:
          singlePhotoStyle === 'viral-hook' || singlePhotoStyle === 'magazine-cover'
            ? singleTextPosition
            : undefined,
        textAlign:
          singlePhotoStyle === 'viral-hook' || singlePhotoStyle === 'magazine-cover'
            ? singleTextAlign
            : undefined,
        logoImg: logoImgRef.current,
        reelsSafeZone: aspectRatio === '9:16' ? reelsSafeZone : false,
        bgOverlayTone,
        bgOverlayCustomColor: bgOverlayCustomColor || undefined,
        bgOverlayOpacity,
        bgTextTone,
      });
      hasRenderedSingleCanvasRef.current = true;
    };

    const layoutKey = `${item.id}|${aspectRatio}|${photoLoadedTick}|${secondaryPhotoLoadedTick}|${logoLoadedTick}|${fontLoadedTick}`;
    const shouldDrawImmediately =
      !hasRenderedSingleCanvasRef.current || lastSingleCanvasKeyRef.current !== layoutKey;
    lastSingleCanvasKeyRef.current = layoutKey;

    if (shouldDrawImmediately) {
      drawNow();
      return;
    }

    let rafId = 0;
    const timer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(drawNow);
    }, 120);
    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    mode,
    item.id,
    aspectRatio,
    theme,
    layoutStyle,
    fontStyle,
    singlePhotoStyle,
    badgeText,
    headline,
    subcopy,
    ctaText,
    activeBrand,
    brandVisual,
    item.channel,
    photoLoadedTick,
    secondaryPhotoLoadedTick,
    singleTornPosition,
    singleBeforeLabel,
    singleAfterLabel,
    singleSplitDirection,
    singleStatValue,
    singlePhotoFocusY,
    singlePhotoCredit,
    singleTextPosition,
    singleTextAlign,
    logoLoadedTick,
    fontLoadedTick,
    reelsSafeZone,
    bgOverlayTone,
    bgOverlayCustomColor,
    bgOverlayOpacity,
    bgTextTone,
  ]);

  // Render live previews for slides in Carousel mode with per-slide caching + typing debounce.
  // Only slides whose content/style actually changed are re-rendered (untouched slides hit cache in 0ms).
  useEffect(() => {
    if (mode !== 'carousel') return;
    let cancelled = false;

    const slideCacheKeys = carouselSlides.map((slide, idx) =>
      slide.preservedSavedImageUrl
        ? `preserved:${slide.preservedSavedImageUrl}`
        : `${computeCarouselSlideRenderHash({
            slide,
            slideIndex: idx,
            totalSlides: carouselSlides.length,
            aspectRatio: carouselRatio,
            theme,
            layoutStyle,
            fontStyle,
            brandName: activeBrand.brandName,
            brandVisual,
          })}|l${logoLoadedTick}|f${fontLoadedTick}`
    );

    const cache = carouselSlidePreviewCacheRef.current;
    const allCached = slideCacheKeys.every(
      (key, idx) => Boolean(carouselSlides[idx].preservedSavedImageUrl) || cache.has(key)
    );

    const isInitialOrCountChanged =
      carouselPreviewUrlsRef.current.length !== carouselSlides.length;

    const runRenderPass = async () => {
      const missingIndices: number[] = [];
      for (let i = 0; i < carouselSlides.length; i++) {
        if (!carouselSlides[i].preservedSavedImageUrl && !cache.has(slideCacheKeys[i])) {
          missingIndices.push(i);
        }
      }

      if (missingIndices.length > 0) {
        const [loadedPhotos, loadedSecondaryPhotos] = await Promise.all([
          Promise.all(
            missingIndices.map((idx) => loadImageElementCached(carouselSlides[idx].photoDataUrl))
          ),
          Promise.all(
            missingIndices.map((idx) =>
              loadImageElementCached(carouselSlides[idx].secondaryPhotoDataUrl)
            )
          ),
        ]);
        if (cancelled) return;

        const offscreen = document.createElement('canvas');
        for (let m = 0; m < missingIndices.length; m++) {
          if (cancelled) return;
          const idx = missingIndices[m];
          const slide = carouselSlides[idx];
          renderCarouselSlideOnCanvas(offscreen, {
            activeBrand,
            aspectRatio: carouselRatio,
            theme,
            layoutStyle,
            fontStyle,
            slide,
            slideIndex: idx,
            totalSlides: carouselSlides.length,
            logoImg: logoImgRef.current,
            slidePhotoImg: loadedPhotos[m],
            secondaryPhotoImg: loadedSecondaryPhotos[m],
          });
          const dataUrl = offscreen.toDataURL('image/jpeg', 0.72);
          if (cache.size >= 80) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey !== undefined) cache.delete(oldestKey);
          }
          cache.set(slideCacheKeys[idx], dataUrl);

          // Yield between slides when bulk-rendering (e.g. theme/font change) so typing/scrolling stays responsive
          if (missingIndices.length > 1 && m < missingIndices.length - 1) {
            await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
          }
        }
      }

      if (cancelled) return;
      const nextPreviews = carouselSlides.map((slide, idx) =>
        slide.preservedSavedImageUrl
          ? slide.preservedSavedImageUrl
          : cache.get(slideCacheKeys[idx]) || ''
      );
      setCarouselPreviewUrls((prev) => {
        if (
          prev.length === nextPreviews.length &&
          prev.every((url, idx) => url === nextPreviews[idx])
        ) {
          return prev;
        }
        return nextPreviews;
      });
    };

    const delayMs = allCached || isInitialOrCountChanged ? 0 : 160;
    if (delayMs === 0) {
      void runRenderPass();
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setTimeout(() => {
      void runRenderPass();
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    mode,
    carouselSlides,
    carouselRatio,
    theme,
    layoutStyle,
    fontStyle,
    activeBrand,
    brandVisual,
    logoLoadedTick,
    fontLoadedTick,
  ]);

  function downscaleCanvasToCoverThumb(
    sourceCanvas: HTMLCanvasElement,
    maxWidth = 180
  ): string | undefined {
    try {
      if (!sourceCanvas.width || !sourceCanvas.height) return undefined;
      const scale = Math.min(1, maxWidth / sourceCanvas.width);
      const w = Math.max(40, Math.round(sourceCanvas.width * scale));
      const h = Math.max(40, Math.round(sourceCanvas.height * scale));
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = w;
      thumbCanvas.height = h;
      const ctx = thumbCanvas.getContext('2d');
      if (!ctx) return undefined;
      ctx.drawImage(sourceCanvas, 0, 0, w, h);
      const dataUrl = thumbCanvas.toDataURL('image/jpeg', 0.78);
      return dataUrl.startsWith('data:image/jpeg;base64,') ? dataUrl : undefined;
    } catch {
      return undefined;
    }
  }

  function downscaleSourceToCoverThumb(
    sourceUrl: string | undefined,
    maxWidth = 180
  ): Promise<string | undefined> {
    if (!sourceUrl) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      const img = new Image();
      if (!sourceUrl.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        try {
          if (!img.naturalWidth || !img.naturalHeight) {
            resolve(undefined);
            return;
          }
          const scale = Math.min(1, maxWidth / img.naturalWidth);
          const w = Math.max(40, Math.round(img.naturalWidth * scale));
          const h = Math.max(40, Math.round(img.naturalHeight * scale));
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = w;
          thumbCanvas.height = h;
          const ctx = thumbCanvas.getContext('2d');
          if (!ctx) {
            resolve(undefined);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = thumbCanvas.toDataURL('image/jpeg', 0.78);
          resolve(dataUrl.startsWith('data:image/jpeg;base64,') ? dataUrl : undefined);
        } catch {
          resolve(undefined);
        }
      };
      img.onerror = () => resolve(undefined);
      img.src = sourceUrl;
    });
  }

  function resizePhotoFileToDataUrl(
    file: File,
    maxDim = 1600,
    preserveTransparency = false
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('Format foto tidak dapat dibaca browser.'));
        img.onload = () => {
          const w0 = img.naturalWidth || img.width || 1;
          const h0 = img.naturalHeight || img.height || 1;
          const scale = Math.min(1, maxDim / Math.max(w0, h0));
          const w = Math.max(240, Math.round(w0 * scale));
          const h = Math.max(240, Math.round(h0 * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const keepPng =
            preserveTransparency &&
            (file.type === 'image/png' || file.type === 'image/webp');
          resolve(keepPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function renderCarouselSlideHighResAsync(slideIdx: number): Promise<string> {
    const slide = carouselSlides[slideIdx];
    const [slidePhotoImg, secondaryPhotoImg] = await Promise.all([
      loadImageElementCached(slide.photoDataUrl),
      loadImageElementCached(slide.secondaryPhotoDataUrl),
    ]);
    const offscreen = document.createElement('canvas');
    renderCarouselSlideOnCanvas(offscreen, {
      activeBrand,
      aspectRatio: carouselRatio,
      theme,
      layoutStyle,
      fontStyle,
      slide,
      slideIndex: slideIdx,
      totalSlides: carouselSlides.length,
      logoImg: logoImgRef.current,
      slidePhotoImg,
      secondaryPhotoImg,
    });
    return offscreen.toDataURL('image/jpeg', 0.93);
  }

  function buildCarouselQcSignature(): string {
    return JSON.stringify({
      ratio: carouselRatio,
      theme,
      layoutStyle,
      fontStyle,
      slides: carouselSlides.slice(0, 10).map((s) => ({
        r: s.role,
        k: s.kicker || '',
        h: s.headline || '',
        sh: s.subheadline || '',
        b: s.body || '',
        pl: s.photoLayout || '',
        tp: s.textPosition || '',
        p: s.photoDataUrl ? `${s.photoDataUrl.length}:${s.photoDataUrl.slice(-24)}` : '',
        sp: s.secondaryPhotoDataUrl
          ? `${s.secondaryPhotoDataUrl.length}:${s.secondaryPhotoDataUrl.slice(-24)}`
          : '',
        ps: s.preservedSavedImageUrl || '',
      })),
    });
  }

  async function renderCarouselSlideQcPreviewAsync(slideIdx: number): Promise<string> {
    const slide = carouselSlides[slideIdx];
    const downscaleCanvas = (source: HTMLCanvasElement | HTMLImageElement): string => {
      const srcW = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth || 1080;
      const srcH =
        source instanceof HTMLCanvasElement ? source.height : source.naturalHeight || 1350;
      const maxWidth = 480;
      const scale = srcW > maxWidth ? maxWidth / srcW : 1;
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));
      const scaled = document.createElement('canvas');
      scaled.width = targetW;
      scaled.height = targetH;
      const ctx = scaled.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, 0, 0, targetW, targetH);
      }
      return scaled.toDataURL('image/jpeg', 0.7);
    };

    if (slide?.preservedSavedImageUrl) {
      try {
        const preservedImg = await loadImageElementCached(slide.preservedSavedImageUrl);
        if (preservedImg) {
          return downscaleCanvas(preservedImg);
        }
      } catch {
        // Fallback to live canvas rendering below
      }
    }

    const [slidePhotoImg, secondaryPhotoImg] = await Promise.all([
      loadImageElementCached(slide.photoDataUrl),
      loadImageElementCached(slide.secondaryPhotoDataUrl),
    ]);
    const offscreen = document.createElement('canvas');
    renderCarouselSlideOnCanvas(offscreen, {
      activeBrand,
      aspectRatio: carouselRatio,
      theme,
      layoutStyle,
      fontStyle,
      slide,
      slideIndex: slideIdx,
      totalSlides: carouselSlides.length,
      logoImg: logoImgRef.current,
      slidePhotoImg,
      secondaryPhotoImg,
    });
    return downscaleCanvas(offscreen);
  }

  function handleOpenCarouselQcModal() {
    if (carouselSlides.length === 0) return;
    const currentSignature = buildCarouselQcSignature();
    const isSameSlides = carouselQcSignature === currentSignature;
    const cached = isSameSlides ? carouselQcResultsByProvider[carouselQcReviewer] : undefined;
    if (!isSameSlides) {
      setCarouselQcResultsByProvider({});
      setCarouselQcAppliedSlides([]);
    }
    setCarouselQcError(null);
    setCarouselQcResult(cached ?? null);
    setCarouselQcOpen(true);
  }

  function handleSelectCarouselQcReviewer(provider: CarouselQcReviewerProvider) {
    if (carouselQcLoading) return;
    setCarouselQcReviewer(provider);
    setCarouselQcError(null);
    const currentSignature = buildCarouselQcSignature();
    const isSameSlides = carouselQcSignature === currentSignature;
    const cached = isSameSlides ? carouselQcResultsByProvider[provider] : undefined;
    setCarouselQcResult(cached ?? null);
  }

  async function handleRunCarouselQcReview(
    forceRescan = false,
    reviewerOverride?: CarouselQcReviewerProvider
  ) {
    if (carouselSlides.length === 0 || carouselQcLoading) return;

    const targetReviewer = reviewerOverride ?? carouselQcReviewer;
    if (reviewerOverride) {
      setCarouselQcReviewer(reviewerOverride);
    }

    const currentSignature = buildCarouselQcSignature();
    const isSameSlides = carouselQcSignature === currentSignature;
    const cachedForProvider = isSameSlides ? carouselQcResultsByProvider[targetReviewer] : undefined;

    if (!forceRescan && cachedForProvider) {
      setCarouselQcResult(cachedForProvider);
      setCarouselQcError(null);
      setCarouselQcOpen(true);
      return;
    }

    setCarouselQcOpen(true);
    setCarouselQcLoading(true);
    setCarouselQcError(null);
    if (!isSameSlides) {
      setCarouselQcResultsByProvider({});
      setCarouselQcAppliedSlides([]);
    }
    const totalToScan = Math.min(carouselSlides.length, 10);
    const reviewerDisplayName = targetReviewer === 'meta-ai' ? 'Meta / Groq Vision' : 'Gemini';
    setCarouselQcPhase(`Menyiapkan pratinjau ${totalToScan} slide carousel...`);

    try {
      const renderedThumbs: string[] = [];
      const payloadSlides: CarouselQcReviewSlideInput[] = [];

      for (let i = 0; i < totalToScan; i += 1) {
        const slide = carouselSlides[i];
        setCarouselQcPhase(`Merender Slide ${i + 1} dari ${totalToScan}...`);
        const previewDataUrl = await renderCarouselSlideQcPreviewAsync(i);
        renderedThumbs.push(previewDataUrl);
        payloadSlides.push({
          slideNumber: i + 1,
          role: slide.role,
          photoLayout: slide.photoLayout,
          kicker: slide.kicker || '',
          headline: slide.headline || '',
          subheadline: slide.subheadline || '',
          body: slide.body || '',
          hasPhoto: Boolean(slide.photoDataUrl || slide.preservedSavedImageUrl),
          imageDataUrl: previewDataUrl,
        });
      }

      setCarouselQcThumbnails(renderedThumbs);
      setCarouselQcPhase(
        `${reviewerDisplayName} sedang memeriksa typo, kesesuaian gambar & komposisi ${totalToScan} slide...`
      );

      const response = await requestCarouselQcReview({
        brand: activeBrand,
        slides: payloadSlides,
        aspectRatio: carouselRatio,
        contentTitle: item.title,
        captionText: item.body,
        reviewer: targetReviewer,
        language: activeBrand.defaultLanguage,
      });

      setCarouselQcResult(response.data);
      setCarouselQcSignature(currentSignature);
      setCarouselQcResultsByProvider((prev) => ({
        ...(isSameSlides ? prev : {}),
        [targetReviewer]: response.data,
      }));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menjalankan Review Carousel QC. Silakan coba lagi.';
      setCarouselQcError(msg);
    } finally {
      setCarouselQcLoading(false);
      setCarouselQcPhase('');
    }
  }

  function handleApplyQcSlideTextFix(slideIdx: number, fix: CarouselQcSlideTextFix) {
    setCarouselSlides((prev) =>
      prev.map((s, idx) => {
        if (idx !== slideIdx) return s;
        return {
          ...s,
          ...(fix.kicker ? { kicker: fix.kicker } : {}),
          ...(fix.headline ? { headline: fix.headline } : {}),
          ...(fix.subheadline ? { subheadline: fix.subheadline } : {}),
          ...(fix.body ? { body: fix.body } : {}),
          preservedSavedImageUrl: undefined,
        };
      })
    );
    const slideNum = slideIdx + 1;
    setCarouselQcAppliedSlides((prev) => (prev.includes(slideNum) ? prev : [...prev, slideNum]));
    onNotify(`Perbaikan teks Slide 0${slideNum} diterapkan tanpa mengubah foto/layout.`);
  }

  function handleApplyAllQcTextFixes(
    fixes: Array<{ slideIndex: number; fix: CarouselQcSlideTextFix }>
  ) {
    if (fixes.length === 0) return;
    const fixMap = new Map<number, CarouselQcSlideTextFix>();
    for (const entry of fixes) {
      fixMap.set(entry.slideIndex, entry.fix);
    }
    setCarouselSlides((prev) =>
      prev.map((s, idx) => {
        const fix = fixMap.get(idx);
        if (!fix) return s;
        return {
          ...s,
          ...(fix.kicker ? { kicker: fix.kicker } : {}),
          ...(fix.headline ? { headline: fix.headline } : {}),
          ...(fix.subheadline ? { subheadline: fix.subheadline } : {}),
          ...(fix.body ? { body: fix.body } : {}),
          preservedSavedImageUrl: undefined,
        };
      })
    );
    const appliedNums = fixes.map((f) => f.slideIndex + 1);
    setCarouselQcAppliedSlides((prev) => Array.from(new Set([...prev, ...appliedNums])));
    onNotify(
      `Perbaikan teks otomatis diterapkan ke ${fixes.length} slide carousel! Foto & layout tetap aman.`
    );
  }

  async function handleDownloadCarouselSlide(slideIdx: number) {
    const slide = carouselSlides[slideIdx];
    const num = String(slideIdx + 1).padStart(2, '0');
    const fileName = `carousel-${item.id}-slide-${num}.jpg`;

    if (slide?.preservedSavedImageUrl) {
      const src = slide.preservedSavedImageUrl;
      try {
        if (src.startsWith('data:')) {
          const link = document.createElement('a');
          link.download = fileName;
          link.href = src;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          return;
        }
        const resp = await fetch(src);
        if (resp.ok) {
          const blob = await resp.blob();
          const objUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = fileName;
          link.href = objUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.setTimeout(() => URL.revokeObjectURL(objUrl), 2_000);
          return;
        }
      } catch {
        // Fallback to direct anchor download below
      }
      const fallbackLink = document.createElement('a');
      fallbackLink.download = fileName;
      fallbackLink.href = src;
      fallbackLink.target = '_blank';
      fallbackLink.rel = 'noreferrer';
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      document.body.removeChild(fallbackLink);
      return;
    }

    const dataUrl = await renderCarouselSlideHighResAsync(slideIdx);
    if (slideIdx === 0) {
      const thumb = await downscaleSourceToCoverThumb(dataUrl);
      if (thumb) {
        void saveLocalCoverThumbnail(
          item.id,
          thumb,
          buildDraftSnapshot('carousel', carouselSlides, bgPhotoSrc, new Date().toISOString())
        );
      }
    }
    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function handleDownloadAllCarouselSlides() {
    for (let i = 0; i < carouselSlides.length; i++) {
      await handleDownloadCarouselSlide(i);
      await new Promise((r) => setTimeout(r, 140));
    }
    onNotify(`${carouselSlides.length} slide Carousel (.JPEG) mulai diunduh.`);
  }

  async function ensureHostedAssetUrl(
    src: string | undefined,
    ratio: ImageAspectRatio,
    cache: Map<string, string>
  ): Promise<string | undefined> {
    if (!src) return undefined;
    if (!src.startsWith('data:')) return src;
    const cached = cache.get(src);
    if (cached) return cached;
    try {
      const uploaded = await uploadQueueVisualMedia({ dataUrl: src, aspectRatio: ratio });
      if (uploaded.data?.imageUrl) {
        cache.set(src, uploaded.data.imageUrl);
        return uploaded.data.imageUrl;
      }
    } catch {
      // Fallback: keep local draft photo in IndexedDB even if raw asset upload fails
    }
    return undefined;
  }

  function getSlideCurrentHash(slide: CarouselSlideDraft, idx: number, total: number): string {
    return computeCarouselSlideRenderHash({
      slide,
      slideIndex: idx,
      totalSlides: total,
      aspectRatio: carouselRatio,
      theme,
      layoutStyle,
      fontStyle,
      brandName: activeBrand.brandName,
      brandVisual,
    });
  }

  function isSlideUnchangedFromSaved(slide: CarouselSlideDraft, idx: number, total: number): boolean {
    if (slide.preservedSavedImageUrl) {
      return !slide.preservedSavedImageUrl.startsWith('data:');
    }
    if (!slide.renderedHash || !isSafeImageSrc(slide.renderedImageUrl)) {
      return false;
    }
    return slide.renderedHash === getSlideCurrentHash(slide, idx, total);
  }

  const dirtyCarouselSlideCount = useMemo(() => {
    const total = carouselSlides.length;
    if (total === 0) return 0;
    let dirty = 0;
    for (let i = 0; i < total; i++) {
      if (!isSlideUnchangedFromSaved(carouselSlides[i], i, total)) {
        dirty += 1;
      }
    }
    return dirty;
  }, [carouselSlides, carouselRatio, theme, layoutStyle, fontStyle, activeBrand.brandName, brandVisual]);

  async function handleAutoMatchDrivePhotos() {
    if (autoMatchingDrive || carouselSlides.length === 0) return;
    setAutoMatchingDrive(true);
    setAutoMatchStatus('Menghubungkan Drive...');
    setError(null);

    try {
      let token = getGoogleDriveAccessToken();
      if (!token) {
        setAutoMatchStatus('Login Google Drive...');
        const authRes = await signInGoogleDrive();
        token = authRes.accessToken;
      }

      const target = resolvePreferredBrandDriveTarget(activeBrand.brandName);
      setAutoMatchStatus(`Membaca folder ${activeBrand.brandName}...`);
      let folderContents = await listDriveFolderContents(token, target.folderId);

      if (!target.isBrandSubfolder) {
        const matchedSub = findMatchingBrandSubfolder(
          folderContents.subfolders,
          activeBrand.brandName
        );
        if (matchedSub) {
          rememberBrandSubfolder(target.rootFolderId, activeBrand.brandName, matchedSub);
          folderContents = await listDriveFolderContents(token, matchedSub.id);
        }
      }

      const indexedImages = await listDriveFolderImagesDeep(token, folderContents, 8);
      if (indexedImages.length === 0) {
        onNotify(
          `Belum ada foto di folder Google Drive "${folderContents.folderName}". Buka Pustaka Foto untuk memilih folder aset brand terlebih dahulu.`
        );
        return;
      }

      const candidates = indexedImages.slice(0, 60);
      const isStoryMode =
        carouselRatio === '9:16' && carouselSlides.some((s) => isIgStoryPhotoLayout(s.photoLayout));

      setAutoMatchStatus(`AI mencocokkan ${candidates.length} foto...`);
      const matchRes = await requestAutoMatchSlidePhotos({
        brand: activeBrand,
        contentTitle: item.title,
        isStoryMode,
        slides: carouselSlides.map((slide, idx) => ({
          index: idx,
          role:
            slide.role ||
            (idx === 0 ? 'cover' : idx === carouselSlides.length - 1 ? 'cta' : 'content'),
          kicker: slide.kicker,
          headline: slide.headline,
          body: slide.body,
          photoLayout: slide.photoLayout,
          needsSecondaryPhoto:
            slide.photoLayout === 'story-versus' ||
            slide.photoLayout === 'before-after' ||
            slide.photoLayout === 'torn-paper',
        })),
        candidates: candidates.map((img) => ({
          id: img.id,
          name: img.name,
          folderName: img.folderName,
          modifiedTime: img.modifiedTime,
        })),
        language: activeBrand.defaultLanguage,
      });

      const byId = new Map(candidates.map((img) => [img.id, img]));
      const neededFileIds: string[] = [];
      const pushNeeded = (id?: string) => {
        if (id && byId.has(id) && !neededFileIds.includes(id)) {
          neededFileIds.push(id);
        }
      };

      for (const assignment of matchRes.data.assignments) {
        pushNeeded(assignment.fileId);
        pushNeeded(assignment.secondaryFileId);
      }

      if (neededFileIds.length === 0) {
        onNotify('AI tidak menemukan kecocokan foto di folder Drive ini. Coba pilih manual lewat Pustaka Foto.');
        return;
      }

      const downloadedByFileId = new Map<string, string>();
      let fetchedCount = 0;
      for (const fileId of neededFileIds) {
        const img = byId.get(fileId);
        if (!img) continue;
        fetchedCount += 1;
        setAutoMatchStatus(`Memasang foto ${fetchedCount}/${neededFileIds.length}...`);
        const asset = await fetchDriveImageAsMediaAsset(token, img, {
          brandName: activeBrand.brandName,
          folderName: img.folderName,
        });
        downloadedByFileId.set(fileId, asset.dataUrl);
      }

      const assignmentByIndex = new Map(
        matchRes.data.assignments.map((a) => [a.slideIndex, a])
      );
      let appliedSlideCount = 0;

      setCarouselSlides((prev) =>
        prev.map((slide, idx) => {
          const match = assignmentByIndex.get(idx);
          if (!match) return slide;
          const primaryUrl = downloadedByFileId.get(match.fileId);
          const secondaryUrl = match.secondaryFileId
            ? downloadedByFileId.get(match.secondaryFileId)
            : undefined;
          if (!primaryUrl && !secondaryUrl) return slide;
          appliedSlideCount += 1;
          return {
            ...slide,
            preservedSavedImageUrl: undefined,
            ...(primaryUrl ? { photoDataUrl: primaryUrl } : {}),
            ...(secondaryUrl ? { secondaryPhotoDataUrl: secondaryUrl } : {}),
          };
        })
      );

      onNotify(
        `AI Auto-Match selesai! ${downloadedByFileId.size} foto dari "${folderContents.folderName}" dipasang ke ${appliedSlideCount} slide.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveToken();
        setError(err.message);
        onNotify(err.message);
      } else if (err instanceof DriveApiDisabledError) {
        setError(err.message);
        onNotify(err.message);
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal menjalankan AI Auto-Match Foto Google Drive.';
        if (!/popup-closed-by-user|cancelled-popup-request/i.test(msg)) {
          setError(msg);
          onNotify(msg);
        }
      }
    } finally {
      setAutoMatchingDrive(false);
      setAutoMatchStatus(null);
    }
  }

  async function handleSaveCarouselToQueue() {
    if (carouselUploadProgress || carouselSlides.length === 0) return;
    if (cloudDraftSyncTimerRef.current) {
      window.clearTimeout(cloudDraftSyncTimerRef.current);
      cloudDraftSyncTimerRef.current = null;
    }
    setError(null);

    const total = carouselSlides.length;
    const uploadedUrls: string[] = new Array(total).fill('');
    const resolvedPreservedByIdx = new Map<number, string>();
    const dirtyIndices: number[] = [];
    let reusedCount = 0;
    let storageWarning: string | undefined;

    for (let i = 0; i < total; i++) {
      const slide = carouselSlides[i];
      if (slide.preservedSavedImageUrl && !slide.preservedSavedImageUrl.startsWith('data:')) {
        uploadedUrls[i] = slide.preservedSavedImageUrl;
        resolvedPreservedByIdx.set(i, slide.preservedSavedImageUrl);
        reusedCount += 1;
        continue;
      }
      if (
        !slide.preservedSavedImageUrl &&
        slide.renderedHash &&
        isSafeImageSrc(slide.renderedImageUrl) &&
        slide.renderedHash === getSlideCurrentHash(slide, i, total)
      ) {
        uploadedUrls[i] = slide.renderedImageUrl!;
        reusedCount += 1;
        continue;
      }
      dirtyIndices.push(i);
    }

    setCarouselUploadProgress({ done: 0, total: Math.max(1, dirtyIndices.length) });

    try {
      // 1. Render & upload ONLY the slides that actually changed (up to 3 concurrent uploads for speed)
      if (dirtyIndices.length > 0) {
        let completed = 0;
        const concurrency = Math.min(3, dirtyIndices.length);
        let cursor = 0;

        const worker = async () => {
          while (cursor < dirtyIndices.length) {
            const slideIdx = dirtyIndices[cursor++];
            const slide = carouselSlides[slideIdx];
            if (slide.preservedSavedImageUrl && slide.preservedSavedImageUrl.startsWith('data:')) {
              const res = await uploadQueueVisualMedia({
                dataUrl: slide.preservedSavedImageUrl,
                aspectRatio: carouselRatio,
              });
              uploadedUrls[slideIdx] = res.data.imageUrl;
              resolvedPreservedByIdx.set(slideIdx, res.data.imageUrl);
              if (res.data.storageWarning && !storageWarning) {
                storageWarning = res.data.storageWarning;
              }
            } else {
              const dataUrl = await renderCarouselSlideHighResAsync(slideIdx);
              const res = await uploadQueueVisualMedia({ dataUrl, aspectRatio: carouselRatio });
              uploadedUrls[slideIdx] = res.data.imageUrl;
              if (res.data.storageWarning && !storageWarning) {
                storageWarning = res.data.storageWarning;
              }
            }
            completed += 1;
            setCarouselUploadProgress({ done: completed, total: dirtyIndices.length });
          }
        };

        await Promise.all(Array.from({ length: concurrency }, () => worker()));
      } else {
        setCarouselUploadProgress({ done: 1, total: 1 });
      }

      // 2. Host any raw data:image source photos once (only for slides that still have raw data: URLs)
      const sourcePhotoCache = new Map<string, string>();
      const hostedSlides: CarouselSlideDraft[] = [];
      for (let i = 0; i < total; i++) {
        const slide = carouselSlides[i];
        const preservedUrl = resolvedPreservedByIdx.get(i);
        if (preservedUrl) {
          hostedSlides.push({
            ...slide,
            preservedSavedImageUrl: preservedUrl,
            renderedImageUrl: preservedUrl,
          });
          continue;
        }
        const hostedPhoto = await ensureHostedAssetUrl(
          slide.photoDataUrl,
          carouselRatio,
          sourcePhotoCache
        );
        const hostedSecondary = await ensureHostedAssetUrl(
          slide.secondaryPhotoDataUrl,
          carouselRatio,
          sourcePhotoCache
        );
        const nextSlideBase: CarouselSlideDraft = {
          ...slide,
          preservedSavedImageUrl: undefined,
          photoDataUrl: hostedPhoto ?? slide.photoDataUrl,
          secondaryPhotoDataUrl: hostedSecondary ?? slide.secondaryPhotoDataUrl,
        };
        const finalHash = getSlideCurrentHash(nextSlideBase, i, total);
        hostedSlides.push({
          ...nextSlideBase,
          renderedImageUrl: uploadedUrls[i],
          renderedHash: finalHash,
        });
      }

      const nowIso = new Date().toISOString();
      const fullDraft = buildDraftSnapshot('carousel', hostedSlides, bgPhotoSrc, nowIso);
      lastSavedAtRef.current = nowIso;
      ownSavedAtSetRef.current.add(nowIso);
      hasPendingLocalEditRef.current = false;
      lastPersistedSignatureRef.current = JSON.stringify({
        mode: fullDraft.mode,
        theme: fullDraft.theme,
        layoutStyle: fullDraft.layoutStyle,
        fontStyle: fullDraft.fontStyle,
        single: fullDraft.single,
        carousel: fullDraft.carousel,
      });
      if (cloudDraftSyncTimerRef.current) {
        window.clearTimeout(cloudDraftSyncTimerRef.current);
        cloudDraftSyncTimerRef.current = null;
      }
      setCarouselSlides(hostedSlides);
      void saveLocalVisualDraft(item.id, fullDraft);

      const coverUrl = uploadedUrls[0];
      if (coverUrl) {
        if (onAttachCarouselRef.current) {
          onAttachCarouselRef.current(coverUrl, uploadedUrls, carouselRatio, fullDraft);
        } else {
          onAttachVisualRef.current(coverUrl, carouselRatio, fullDraft);
        }
        setManualUrl(coverUrl);
        if (storageWarning) {
          onNotify(
            `Carousel ${uploadedUrls.length} slide [${activeBrand.brandName}] tersimpan, namun: ${storageWarning}`
          );
        } else if (dirtyIndices.length === 0) {
          onNotify(
            `Semua ${uploadedUrls.length} slide sudah sesuai simpanan terakhir — tidak perlu unggah ulang.`
          );
        } else if (reusedCount > 0) {
          onNotify(
            `Cepat tersimpan! Hanya ${dirtyIndices.length} slide yang berubah diunggah ulang (${reusedCount} slide lain tetap memakai simpanan terakhir).`
          );
        } else {
          onNotify(
            `Carousel ${uploadedUrls.length} slide [${activeBrand.brandName}] & seluruh draft desainnya berhasil disimpan ke Content Queue.`
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah seluruh slide carousel ke server.'
      );
    } finally {
      setCarouselUploadProgress(null);
    }
  }

  function handleConvertToIgStorySeries() {
    const isAlreadyStory =
      carouselRatio === '9:16' && carouselSlides.some((s) => isIgStoryPhotoLayout(s.photoLayout));
    if (!isAlreadyStory) {
      setPreviousNonStorySnapshot({
        ratio: carouselRatio,
        slides: carouselSlides,
      });
    }
    const existingPhotos = carouselSlides.map((s) => ({
      photoDataUrl: s.photoDataUrl,
      secondaryPhotoDataUrl: s.secondaryPhotoDataUrl,
    }));
    // If converting from Single Poster mode with a photo, carry it into Frame 1
    if (mode === 'studio' && bgPhotoSrc && !existingPhotos[0]?.photoDataUrl) {
      existingPhotos[0] = {
        photoDataUrl: bgPhotoSrc,
        secondaryPhotoDataUrl: existingPhotos[0]?.secondaryPhotoDataUrl,
      };
    }
    const nextStorySlides = buildIgStorySlidesFromItem(item, activeBrand, existingPhotos);
    setMode('carousel');
    setCarouselRatio('9:16');
    setCarouselSlideCount(nextStorySlides.length);
    setCarouselSlides(nextStorySlides);
    setActiveSlideIndex(0);
    setShowStorySafeZone(true);
    onNotify(
      'Paket IG Story Series (4 Frame · 9:16) siap dengan Zona Stiker & Safe-Zone! Foto yang ada tetap dipertahankan.'
    );
  }

  function handleRestorePreStorySnapshot() {
    if (!previousNonStorySnapshot) return;
    setCarouselRatio(previousNonStorySnapshot.ratio);
    setCarouselSlideCount(previousNonStorySnapshot.slides.length);
    setCarouselSlides(previousNonStorySnapshot.slides);
    setActiveSlideIndex(0);
    setPreviousNonStorySnapshot(null);
    onNotify('Draft Carousel sebelumnya berhasil dikembalikan.');
  }

  function handleChangeCarouselCount(nextCount: number) {
    setCarouselSlideCount(nextCount);
    setCarouselSlides((prev) => {
      const rebuilt = buildCarouselSlidesFromItem(item, activeBrand, nextCount);
      return rebuilt.map((slide, idx) => ({
        ...slide,
        subheadline: prev[idx]?.subheadline,
        photoDataUrl: prev[idx]?.photoDataUrl,
        secondaryPhotoDataUrl: prev[idx]?.secondaryPhotoDataUrl,
        speakerName: prev[idx]?.speakerName,
        photoCredit: prev[idx]?.photoCredit,
        photoLayout: prev[idx]?.photoLayout,
        photoOnlyWatermark: prev[idx]?.photoOnlyWatermark,
        storyStickerHint: prev[idx]?.storyStickerHint,
        tornPosition: prev[idx]?.tornPosition,
        beforeLabel: prev[idx]?.beforeLabel,
        afterLabel: prev[idx]?.afterLabel,
        splitDirection: prev[idx]?.splitDirection,
        statValue: prev[idx]?.statValue,
        photoFocusY: prev[idx]?.photoFocusY,
        textPosition: prev[idx]?.textPosition,
        textAlign: prev[idx]?.textAlign,
        slideBgTone: prev[idx]?.slideBgTone,
        overlayTone: prev[idx]?.overlayTone,
        overlayCustomColor: prev[idx]?.overlayCustomColor,
        overlayIntensity: prev[idx]?.overlayIntensity,
        overlayOpacity: prev[idx]?.overlayOpacity,
        textTone: prev[idx]?.textTone,
        fontScale: prev[idx]?.fontScale,
        customFontScalePercent: prev[idx]?.customFontScalePercent,
        bodyAlign: prev[idx]?.bodyAlign,
        bodyLineSpacing: prev[idx]?.bodyLineSpacing,
        bodyScale: prev[idx]?.bodyScale,
        preservedSavedImageUrl: prev[idx]?.preservedSavedImageUrl,
      }));
    });
    setActiveSlideIndex(0);
  }

  function handleUpdateCarouselSlide(
    idx: number,
    patch: Partial<
      Pick<
        CarouselSlideDraft,
        | 'kicker'
        | 'headline'
        | 'subheadline'
        | 'body'
        | 'photoDataUrl'
        | 'secondaryPhotoDataUrl'
        | 'speakerName'
        | 'photoCredit'
        | 'photoLayout'
        | 'photoOnlyWatermark'
        | 'storyStickerHint'
        | 'tornPosition'
        | 'beforeLabel'
        | 'afterLabel'
        | 'splitDirection'
        | 'statValue'
        | 'photoFocusY'
        | 'textPosition'
        | 'textAlign'
        | 'slideBgTone'
        | 'overlayTone'
        | 'overlayCustomColor'
        | 'overlayIntensity'
        | 'overlayOpacity'
        | 'textTone'
        | 'fontScale'
        | 'customFontScalePercent'
        | 'bodyAlign'
        | 'bodyLineSpacing'
        | 'bodyScale'
        | 'preservedSavedImageUrl'
      >
    >
  ) {
    setCarouselSlides((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const nextPreserved =
          'preservedSavedImageUrl' in patch ? patch.preservedSavedImageUrl : undefined;
        return { ...s, ...patch, preservedSavedImageUrl: nextPreserved };
      })
    );
  }

  function handleLoadAllSavedCarouselImagesToEditor() {
    const savedUrls = getSafeSavedCarouselUrls(item);
    if (savedUrls.length < 2) return;
    const preservedSlides = buildPreservedSavedCarouselSlides(item, activeBrand);
    const targetRatio = item.imageAspectRatio || carouselRatio || '4:5';
    const nowIso = new Date().toISOString();
    const healedDraft: QueueVisualDraft = {
      ...buildDraftSnapshot('carousel', preservedSlides, bgPhotoSrc, nowIso),
      carousel: {
        aspectRatio: targetRatio,
        slides: preservedSlides,
      },
    };
    setMode('carousel');
    setCarouselRatio(targetRatio);
    setCarouselSlideCount(preservedSlides.length);
    setCarouselSlides(preservedSlides);
    setActiveSlideIndex(0);
    setError(null);
    lastSavedAtRef.current = nowIso;
    ownSavedAtSetRef.current.add(nowIso);
    lastPersistedSignatureRef.current = JSON.stringify({
      mode: healedDraft.mode,
      theme: healedDraft.theme,
      layoutStyle: healedDraft.layoutStyle,
      fontStyle: healedDraft.fontStyle,
      single: healedDraft.single,
      carousel: healedDraft.carousel,
    });
    void saveLocalVisualDraft(item.id, healedDraft);
    if (cloudWorkspaceId && onSyncVisualDraftRef.current) {
      onSyncVisualDraftRef.current(healedDraft);
    }
    onNotify(
      `Semua ${preservedSlides.length} slide hasil simpan terakhir dimuat utuh ke editor & preview (aman tidak tertimpa).`
    );
  }

  async function handleReplaceSlideReadyImage(
    slideIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran satu file gambar slide maksimal 15 MB.');
      return;
    }
    try {
      setError(null);
      const dataUrl = await resizePhotoFileToDataUrl(file, 1600, false);
      handleUpdateCarouselSlide(slideIdx, { preservedSavedImageUrl: dataUrl });
      onNotify(
        `Gambar jadi Slide 0${slideIdx + 1} dipasang. Klik "Simpan Cover & Semua Slide ke Queue" untuk menyimpan ke antrean.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat gambar pengganti untuk slide.');
    }
  }

  function handleApplyFontScaleToAllSlides(
    scale: CarouselFontScale,
    customPercent?: number
  ) {
    const resolvedCustom = clampCustomFontScalePercent(customPercent);
    const labelMap: Record<CarouselFontScale, string> = {
      compact: 'Ringkas',
      normal: 'Standar',
      large: 'Besar',
      xlarge: 'Ekstra',
      custom: `Custom (${resolvedCustom}%)`,
    };
    setCarouselSlides((prev) =>
      prev.map((s) => ({
        ...s,
        fontScale: scale,
        ...(scale === 'custom' ? { customFontScalePercent: resolvedCustom } : {}),
      }))
    );
    onNotify(`Ukuran teks "${labelMap[scale]}" diterapkan ke seluruh slide carousel.`);
  }

  function handleAutoVarySlideTextPositions() {
    const contentPattern: CarouselTextPosition[] = ['bottom', 'top', 'bottom', 'center', 'top', 'bottom'];
    setCarouselSlides((prev) =>
      prev.map((s, idx) => {
        if (s.role === 'cover') return { ...s, textPosition: 'bottom' };
        if (s.role === 'cta') return { ...s, textPosition: 'center' };
        return {
          ...s,
          textPosition: contentPattern[(idx - 1) % contentPattern.length],
        };
      })
    );
    onNotify('Posisi teks seluruh slide otomatis divariasikan (Atas · Tengah · Bawah) agar lebih dinamis.');
  }

  function handleAutoVarySlidePhotoLayouts() {
    const contentLayouts: Array<{
      layout: CarouselPhotoLayout;
      textPosition: CarouselTextPosition;
    }> = [
      { layout: 'split-top', textPosition: 'bottom' },
      { layout: 'news-card', textPosition: 'bottom' },
      { layout: 'split-bottom', textPosition: 'top' },
      { layout: 'gallery-frame', textPosition: 'bottom' },
      { layout: 'split-side', textPosition: 'center' },
    ];
    setCarouselSlides((prev) =>
      prev.map((s, idx) => {
        if (s.role === 'cover') {
          return { ...s, photoLayout: 'bright-vignette', textPosition: 'bottom' };
        }
        if (s.role === 'cta') {
          return { ...s, photoLayout: 'full-bg', textPosition: 'center' };
        }
        const pick = contentLayouts[(idx - 1) % contentLayouts.length];
        return {
          ...s,
          photoLayout: pick.layout,
          textPosition: pick.textPosition,
        };
      })
    );
    onNotify(
      'Variasi gaya foto otomatis (ala @gnfi & @pesona.indonesia) diterapkan ke seluruh slide.'
    );
  }

  async function handleSingleSlidePhotoUpload(
    slideIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran satu file foto maksimal 15 MB.');
      return;
    }
    try {
      setError(null);
      const dataUrl = await resizePhotoFileToDataUrl(file);
      const existingLayout = carouselSlides[slideIdx]?.photoLayout ?? 'split-top';
      handleUpdateCarouselSlide(slideIdx, {
        photoDataUrl: dataUrl,
        photoLayout: existingLayout,
        photoFocusY: carouselSlides[slideIdx]?.photoFocusY ?? 35,
      });
      onNotify(`Foto berhasil dipasang di Slide 0${slideIdx + 1}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat foto untuk slide.');
    }
  }

  async function handleSecondarySlidePhotoUpload(
    slideIdx: number,
    e: React.ChangeEvent<HTMLInputElement>,
    preserveTransparency = true
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran satu file foto maksimal 15 MB.');
      return;
    }
    try {
      setError(null);
      const dataUrl = await resizePhotoFileToDataUrl(file, 1400, preserveTransparency);
      handleUpdateCarouselSlide(slideIdx, {
        secondaryPhotoDataUrl: dataUrl,
      });
      onNotify(`Foto tambahan berhasil dipasang di Slide 0${slideIdx + 1}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat foto tambahan untuk slide.');
    }
  }

  async function handleBulkCarouselPhotosUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, carouselSlides.length);
    e.target.value = '';
    if (files.length === 0) return;

    try {
      setError(null);
      const dataUrls: string[] = [];
      for (const file of files) {
        if (file.size > 15 * 1024 * 1024) continue;
        const dataUrl = await resizePhotoFileToDataUrl(file);
        dataUrls.push(dataUrl);
      }
      if (dataUrls.length === 0) {
        setError('Tidak ada foto valid yang dapat dimuat (maks. 15 MB per foto).');
        return;
      }
      setCarouselSlides((prev) =>
        prev.map((slide, idx) =>
          dataUrls[idx]
            ? {
                ...slide,
                preservedSavedImageUrl: undefined,
                photoDataUrl: dataUrls[idx],
                photoLayout: slide.photoLayout ?? 'split-top',
                photoFocusY: slide.photoFocusY ?? 35,
              }
            : slide
        )
      );
      onNotify(
        `${dataUrls.length} foto otomatis dipasang ke Slide 01–0${dataUrls.length}. Klik tiap slide untuk mengatur gaya Split/Full atau fokus wajah.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat beberapa foto sekaligus.');
    }
  }

  function handleApplyPhotoToAllSlides(sourceSlide: CarouselSlideDraft) {
    if (!sourceSlide.photoDataUrl) return;
    setCarouselSlides((prev) =>
      prev.map((s) => ({
        ...s,
        photoDataUrl: sourceSlide.photoDataUrl,
        photoLayout: sourceSlide.photoLayout ?? 'split-top',
        photoFocusY: sourceSlide.photoFocusY ?? 35,
        slideBgTone: sourceSlide.slideBgTone,
        overlayTone: sourceSlide.overlayTone,
        overlayCustomColor: sourceSlide.overlayCustomColor,
        overlayIntensity: sourceSlide.overlayIntensity,
        overlayOpacity: sourceSlide.overlayOpacity,
        textTone: sourceSlide.textTone,
      }))
    );
    onNotify('Foto, gaya tampilan & warna slide berhasil diterapkan ke seluruh slide carousel.');
  }

  function handleApplyOverlayToAllSlides(sourceSlide: CarouselSlideDraft) {
    const resolvedOpacity = resolveOverlayOpacityPercent(
      sourceSlide.overlayOpacity,
      sourceSlide.overlayIntensity
    );
    setCarouselSlides((prev) =>
      prev.map((s) => ({
        ...s,
        slideBgTone: sourceSlide.slideBgTone ?? 'theme',
        overlayTone: sourceSlide.overlayTone ?? 'brand-accent',
        overlayCustomColor: sourceSlide.overlayCustomColor,
        overlayOpacity: resolvedOpacity,
        textTone: sourceSlide.textTone ?? 'auto',
      }))
    );
    onNotify('Warna latar & tulisan slide berhasil diterapkan seragam ke seluruh slide carousel.');
  }

  function handleAutoVarySlideColors() {
    const contentRhythm: Array<{
      slideBgTone: CarouselSlideBgTone;
      overlayTone: CarouselOverlayTone;
    }> = [
      { slideBgTone: 'brand-soft', overlayTone: 'brand-light' },
      { slideBgTone: 'brand-primary', overlayTone: 'brand-accent' },
      { slideBgTone: 'brand-soft', overlayTone: 'brand-light' },
      { slideBgTone: 'white', overlayTone: 'brand-light' },
      { slideBgTone: 'brand-primary', overlayTone: 'brand-accent' },
    ];
    setCarouselSlides((prev) =>
      prev.map((s, idx) => {
        if (s.role === 'cover') {
          return {
            ...s,
            slideBgTone: 'brand-primary',
            overlayTone: 'brand-accent',
            textTone: 'auto',
          };
        }
        if (s.role === 'cta') {
          return {
            ...s,
            slideBgTone: 'brand-primary',
            overlayTone: 'brand-accent',
            textTone: 'auto',
          };
        }
        const pick = contentRhythm[(idx - 1) % contentRhythm.length];
        return {
          ...s,
          slideBgTone: pick.slideBgTone,
          overlayTone: pick.overlayTone,
          textTone: 'auto',
        };
      })
    );
    onNotify(
      'Variasi warna selang-seling (Primer · Sekunder · Putih) diterapkan ke seluruh slide dengan kontras teks otomatis.'
    );
  }

  async function handleOptimizeCarouselCopyWithAi() {
    if (isOptimizingSlides) return;
    setIsOptimizingSlides(true);
    setError(null);
    try {
      const targetCount = carouselSlides.length;
      const res = await requestCarouselSlidesOptimize({
        brand: activeBrand,
        itemTitle: item.title,
        itemChannel: item.channel,
        itemBody: item.body,
        slideCount: targetCount,
        language: activeBrand.defaultLanguage,
      });
      if (res.data.slides && res.data.slides.length >= 3) {
        setCarouselSlides((prev) =>
          res.data.slides.map((aiSlide, idx) => ({
            ...aiSlide,
            subheadline: prev[idx]?.subheadline,
            photoDataUrl: prev[idx]?.photoDataUrl,
            secondaryPhotoDataUrl: prev[idx]?.secondaryPhotoDataUrl,
            speakerName: prev[idx]?.speakerName,
            photoCredit: prev[idx]?.photoCredit,
            photoLayout: prev[idx]?.photoLayout,
            photoOnlyWatermark: prev[idx]?.photoOnlyWatermark,
            photoFocusY: prev[idx]?.photoFocusY,
            textPosition: prev[idx]?.textPosition,
            textAlign: prev[idx]?.textAlign,
            slideBgTone: prev[idx]?.slideBgTone,
            overlayTone: prev[idx]?.overlayTone,
            overlayCustomColor: prev[idx]?.overlayCustomColor,
            overlayIntensity: prev[idx]?.overlayIntensity,
            overlayOpacity: prev[idx]?.overlayOpacity,
            textTone: prev[idx]?.textTone,
            fontScale: prev[idx]?.fontScale,
            customFontScalePercent: prev[idx]?.customFontScalePercent,
            bodyAlign: prev[idx]?.bodyAlign,
            bodyLineSpacing: prev[idx]?.bodyLineSpacing,
            bodyScale: prev[idx]?.bodyScale,
          }))
        );
        setActiveSlideIndex((prev) =>
          Math.max(0, Math.min(prev, Math.max(0, res.data.slides.length - 1)))
        );
        onNotify(
          `Teks ${res.data.slides.length} slide Carousel berhasil dirapikan AI (foto tiap slide tetap terjaga).`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengoptimalkan teks slide carousel dengan AI.'
      );
    } finally {
      setIsOptimizingSlides(false);
    }
  }

  async function handleGenerateCarouselSubtitles(scope: 'single' | 'all', targetIndex?: number) {
    if (generatingSubtitleScope || isOptimizingSlides || carouselSlides.length === 0) return;
    const indices =
      scope === 'single'
        ? [Math.min(targetIndex ?? activeSlideIndex, carouselSlides.length - 1)]
        : carouselSlides.map((_, idx) => idx);

    setGeneratingSubtitleScope(scope);
    setError(null);
    try {
      const snapshotSlides = carouselSlides.map((s, idx) => ({
        index: idx,
        role: s.role,
        kicker: s.kicker,
        headline: s.headline,
        body: s.body,
      }));
      const res = await requestCarouselSlideSubtitles({
        brand: activeBrand,
        itemTitle: item.title,
        itemChannel: item.channel,
        itemBody: item.body,
        slides: snapshotSlides,
        targetSlideIndices: indices,
        mode: subtitleAiMode,
        language: activeBrand.defaultLanguage,
      });

      const generated = res.data?.subtitles ?? [];
      if (generated.length === 0) {
        onNotify('AI belum mengembalikan sub judul baru. Coba klik ulang sebentar lagi.');
        return;
      }

      const byIndex = new Map(generated.map((g) => [g.slideIndex, g]));
      const backupUpdates: Record<string, string> = {};
      const evidenceUpdates: Record<
        string,
        {
          mode: CarouselSubtitleMode;
          basisNote: string;
          sources: GroundingSource[];
          groundingUsed: boolean;
        }
      > = {};

      setCarouselSlides((prev) =>
        prev.map((slide, idx) => {
          const match = byIndex.get(idx);
          if (!match || !match.body.trim()) return slide;
          backupUpdates[slide.id] = slide.body;
          evidenceUpdates[slide.id] = {
            mode: res.data.mode,
            basisNote: match.basisNote,
            sources: res.data.sources || [],
            groundingUsed: Boolean(res.data.groundingUsed),
          };
          return {
            ...slide,
            preservedSavedImageUrl: undefined,
            body: match.body.trim(),
          };
        })
      );

      setPreviousSubtitleBySlideId((prev) => ({ ...prev, ...backupUpdates }));
      setSubtitleEvidenceBySlideId((prev) => ({ ...prev, ...evidenceUpdates }));

      const modeLabel =
        subtitleAiMode === 'research' ? 'Riset Fakta' : 'Opini Praktisi';
      const sourceNote =
        res.data.sources && res.data.sources.length > 0
          ? ` (${res.data.sources.length} sumber rujukan tersedia di editor)`
          : '';
      if (scope === 'single') {
        onNotify(
          `Teks penjelasan Slide 0${indices[0] + 1} diperbarui dengan mode ${modeLabel}${sourceNote}.`
        );
      } else {
        onNotify(
          `Teks penjelasan ${generated.length} slide berhasil dilengkapi (${modeLabel})${sourceNote} — judul & foto tetap utuh.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat teks penjelasan slide carousel. Coba lagi.'
      );
    } finally {
      setGeneratingSubtitleScope(null);
    }
  }

  function handleUndoSlideSubtitle(slideIdx: number, slideId: string) {
    const prevText = previousSubtitleBySlideId[slideId];
    if (prevText === undefined) return;
    handleUpdateCarouselSlide(slideIdx, { body: prevText });
    setPreviousSubtitleBySlideId((prev) => {
      const next = { ...prev };
      delete next[slideId];
      return next;
    });
    setSubtitleEvidenceBySlideId((prev) => {
      const next = { ...prev };
      delete next[slideId];
      return next;
    });
    onNotify(`Teks penjelasan Slide 0${slideIdx + 1} dikembalikan ke teks sebelumnya.`);
  }

  function normalizeSlideRoles(slides: CarouselSlideDraft[]): CarouselSlideDraft[] {
    return slides.map((s, idx) => ({
      ...s,
      role: idx === 0 ? 'cover' : idx === slides.length - 1 ? 'cta' : 'content',
    }));
  }

  function formatCopyIntoParagraphs(raw: string): string {
    const trimmed = raw.replace(/\r\n?/g, '\n').trim();
    if (!trimmed) return '';
    // If user already has single newlines without blank lines, upgrade them to paragraph breaks
    if (trimmed.includes('\n') && !trimmed.includes('\n\n')) {
      return trimmed
        .split('\n')
        .map((ln) => ln.trim())
        .filter(Boolean)
        .join('\n\n');
    }
    const flat = trimmed.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
    const sentences = flat
      .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9"“'(•\-])/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length <= 1) {
      // Fallback: try splitting on semicolon or long comma clause
      if (flat.includes(';')) {
        return flat
          .split(';')
          .map((p) => p.trim())
          .filter(Boolean)
          .join('.\n\n');
      }
      return `${trimmed}\n\n`;
    }
    const paragraphs: string[] = [];
    let buffer = '';
    for (const sentence of sentences) {
      if (!buffer) {
        buffer = sentence;
      } else if (buffer.length + sentence.length + 1 <= 145 && sentences.length > 3) {
        buffer = `${buffer} ${sentence}`;
      } else {
        paragraphs.push(buffer);
        buffer = sentence;
      }
    }
    if (buffer) paragraphs.push(buffer);
    return paragraphs.join('\n\n');
  }

  function applyListFormatToBody(
    slideIdx: number,
    rawBody: string,
    mode: 'bullet' | 'number'
  ) {
    const bulletPrefixRe = /^\s*(?:[-*•–—▪◦])\s+/;
    const numberPrefixRe = /^\s*\d{1,2}[.)]\s+/;
    const anyListPrefixRe = /^\s*(?:[-*•–—▪◦]|\d{1,2}[.)])\s+/;
    const normalized = rawBody.replace(/\r\n?/g, '\n');

    const el = document.getElementById('car-body') as HTMLTextAreaElement | null;
    const focusAndSelect = (nextText: string, start: number, end: number) => {
      handleUpdateCarouselSlide(slideIdx, { body: nextText });
      if (el) {
        window.setTimeout(() => {
          el.focus();
          el.setSelectionRange(start, end);
        }, 10);
      }
    };

    if (!normalized.trim()) {
      const starter = mode === 'bullet' ? '• ' : '1. ';
      focusAndSelect(starter, starter.length, starter.length);
      onNotify(
        mode === 'bullet'
          ? 'Format bullet siap diisi — tekan Enter untuk poin berikutnya.'
          : 'Format penomoran siap diisi — tekan Enter untuk poin berikutnya.'
      );
      return;
    }

    const hasFocus = Boolean(el && document.activeElement === el);
    const rawSelStart = el ? Math.min(normalized.length, el.selectionStart ?? 0) : 0;
    const rawSelEnd = el ? Math.min(normalized.length, el.selectionEnd ?? rawSelStart) : 0;

    let rangeStart = 0;
    let rangeEnd = normalized.length;

    if (rawSelEnd > rawSelStart) {
      // Expand explicit selection to full line boundaries
      const prevNl = normalized.lastIndexOf('\n', Math.max(0, rawSelStart - 1));
      rangeStart = prevNl === -1 ? 0 : prevNl + 1;
      const nextNl = normalized.indexOf('\n', rawSelEnd);
      rangeEnd = nextNl === -1 ? normalized.length : nextNl;
    } else if (hasFocus || normalized.includes('\n\n')) {
      // Target the paragraph block containing the cursor (so closing paragraphs stay untouched)
      const cursor = hasFocus ? rawSelStart : 0;
      const beforeBlockSep = normalized.lastIndexOf('\n\n', Math.max(0, cursor - 1));
      rangeStart = beforeBlockSep === -1 ? 0 : beforeBlockSep + 2;
      const afterBlockSep = normalized.indexOf('\n\n', cursor);
      rangeEnd = afterBlockSep === -1 ? normalized.length : afterBlockSep;
    }

    const segment = normalized.slice(rangeStart, rangeEnd);
    let lines = segment.split('\n');
    const nonEmpty = lines.filter((l) => l.trim().length > 0);

    // If the target block is a single unformatted paragraph with 2+ sentences, split sentences into list points cleanly
    if (
      nonEmpty.length === 1 &&
      !anyListPrefixRe.test(nonEmpty[0])
    ) {
      const splitSentences = nonEmpty[0]
        .trim()
        .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9"“'(])/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (splitSentences.length >= 2) {
        lines = splitSentences;
      }
    }

    const activeNonEmpty = lines.filter((l) => l.trim().length > 0);
    const allMatchMode =
      activeNonEmpty.length > 0 &&
      activeNonEmpty.every((l) =>
        mode === 'bullet' ? bulletPrefixRe.test(l) : numberPrefixRe.test(l)
      );

    let counter = 1;
    const transformed = lines.map((line) => {
      if (!line.trim()) return '';
      const stripped = line.replace(anyListPrefixRe, '').trim();
      if (allMatchMode) {
        return stripped;
      }
      if (mode === 'bullet') {
        return `• ${stripped}`;
      }
      const numbered = `${counter}. ${stripped}`;
      counter += 1;
      return numbered;
    });

    const replacedSegment = transformed.join('\n');
    const nextBody =
      normalized.slice(0, rangeStart) + replacedSegment + normalized.slice(rangeEnd);

    focusAndSelect(nextBody, rangeStart, rangeStart + replacedSegment.length);
    onNotify(
      allMatchMode
        ? 'Format daftar dikembalikan ke teks biasa.'
        : mode === 'bullet'
          ? 'Format Bullet (•) diterapkan dengan perataan gantung otomatis.'
          : 'Format Numbering (1. 2. 3.) diterapkan dengan perataan gantung otomatis.'
    );
  }

  function applyInlineEmphasisToTextarea(
    textareaId: string,
    rawValue: string,
    style: 'bold' | 'italic' | 'underline',
    onCommit: (nextValue: string) => void
  ) {
    const el = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    const text = rawValue.replace(/\r\n?/g, '\n');

    const commitAndSelect = (nextValue: string, start: number, end: number) => {
      onCommit(nextValue);
      if (el) {
        window.setTimeout(() => {
          el.focus();
          el.setSelectionRange(start, end);
        }, 10);
      }
    };

    const parseStyleFlags = (pre: string, post: string) => {
      let p = pre;
      let s = post;
      let bold = false;
      let italic = false;
      let underline = false;
      let changed = true;
      while (changed) {
        changed = false;
        if (p.endsWith('__') && s.startsWith('__') && !underline) {
          underline = true;
          p = p.slice(0, -2);
          s = s.slice(2);
          changed = true;
        } else if (p.endsWith('***') && s.startsWith('***') && (!bold || !italic)) {
          bold = true;
          italic = true;
          p = p.slice(0, -3);
          s = s.slice(3);
          changed = true;
        } else if (p.endsWith('**') && s.startsWith('**') && !bold) {
          bold = true;
          p = p.slice(0, -2);
          s = s.slice(2);
          changed = true;
        } else if (
          p.endsWith('*') &&
          !p.endsWith('**') &&
          s.startsWith('*') &&
          !s.startsWith('**') &&
          !italic
        ) {
          italic = true;
          p = p.slice(0, -1);
          s = s.slice(1);
          changed = true;
        }
      }
      return {
        bold,
        italic,
        underline,
        preConsumed: pre.length - p.length,
        postConsumed: post.length - s.length,
      };
    };

    const unwrapInnerFlags = (core: string) => {
      let inner = core;
      let bold = false;
      let italic = false;
      let underline = false;
      let changed = true;
      while (changed) {
        changed = false;
        if (inner.length > 4 && inner.startsWith('__') && inner.endsWith('__') && !underline) {
          underline = true;
          inner = inner.slice(2, -2);
          changed = true;
        } else if (
          inner.length > 6 &&
          inner.startsWith('***') &&
          inner.endsWith('***') &&
          (!bold || !italic)
        ) {
          bold = true;
          italic = true;
          inner = inner.slice(3, -3);
          changed = true;
        } else if (inner.length > 4 && inner.startsWith('**') && inner.endsWith('**') && !bold) {
          bold = true;
          inner = inner.slice(2, -2);
          changed = true;
        } else if (
          inner.length > 2 &&
          inner.startsWith('*') &&
          !inner.startsWith('**') &&
          inner.endsWith('*') &&
          !inner.endsWith('**') &&
          !italic
        ) {
          italic = true;
          inner = inner.slice(1, -1);
          changed = true;
        }
      }
      return { inner, bold, italic, underline };
    };

    const buildDelimiters = (flags: { bold: boolean; italic: boolean; underline: boolean }) => {
      const open = `${flags.underline ? '__' : ''}${flags.bold ? '**' : ''}${flags.italic ? '*' : ''}`;
      const close = `${flags.italic ? '*' : ''}${flags.bold ? '**' : ''}${flags.underline ? '__' : ''}`;
      return { open, close };
    };

    let selStart = el ? Math.min(text.length, el.selectionStart ?? text.length) : text.length;
    let selEnd = el ? Math.min(text.length, el.selectionEnd ?? selStart) : text.length;

    // If no text is selected, expand to the word under cursor (if any); otherwise insert starter placeholder
    if (selStart === selEnd) {
      const isWordChar = (ch: string | undefined) => Boolean(ch && /[^\s*_]/.test(ch));
      if (isWordChar(text[selStart]) || isWordChar(text[selStart - 1])) {
        let wStart = selStart;
        let wEnd = selEnd;
        while (wStart > 0 && isWordChar(text[wStart - 1])) wStart -= 1;
        while (wEnd < text.length && isWordChar(text[wEnd])) wEnd += 1;
        selStart = wStart;
        selEnd = wEnd;
      } else {
        const placeholder =
          style === 'bold'
            ? 'teks tebal'
            : style === 'italic'
              ? 'teks miring'
              : 'teks garis bawah';
        const { open, close } = buildDelimiters({
          bold: style === 'bold',
          italic: style === 'italic',
          underline: style === 'underline',
        });
        const inserted = `${open}${placeholder}${close}`;
        const nextVal = text.slice(0, selStart) + inserted + text.slice(selEnd);
        commitAndSelect(
          nextVal,
          selStart + open.length,
          selStart + open.length + placeholder.length
        );
        return;
      }
    }

    const selected = text.slice(selStart, selEnd);

    // Multi-line selection: apply cleanly per line while keeping bullet/number prefixes outside markers
    if (selected.includes('\n')) {
      const listPrefixRe = /^(\s*(?:[-*•–—▪◦]|\d{1,2}[.)])\s+)?([\s\S]*)$/;
      const lines = selected.split('\n');
      const nonEmpty = lines.filter((l) => l.trim().length > 0);
      const parsedPerLine = lines.map((line) => {
        if (!line.trim()) return { empty: true as const, raw: line };
        const m = listPrefixRe.exec(line);
        const listPrefix = m?.[1] ?? '';
        const rest = m?.[2] ?? line;
        const leadWs = /^(\s*)/.exec(rest)?.[1] ?? '';
        const trailWs = /(\s*)$/.exec(rest)?.[1] ?? '';
        const core = rest.slice(leadWs.length, rest.length - trailWs.length);
        const unwrapped = unwrapInnerFlags(core);
        return {
          empty: false as const,
          listPrefix,
          leadWs,
          trailWs,
          ...unwrapped,
        };
      });
      const allAlreadyStyled =
        nonEmpty.length > 0 &&
        parsedPerLine.every((p) => p.empty || p[style]);

      const nextSelected = parsedPerLine
        .map((p) => {
          if (p.empty) return p.raw;
          const nextFlags = {
            bold: style === 'bold' ? !allAlreadyStyled : p.bold,
            italic: style === 'italic' ? !allAlreadyStyled : p.italic,
            underline: style === 'underline' ? !allAlreadyStyled : p.underline,
          };
          const { open, close } = buildDelimiters(nextFlags);
          return `${p.listPrefix}${p.leadWs}${open}${p.inner}${close}${p.trailWs}`;
        })
        .join('\n');

      const nextVal = text.slice(0, selStart) + nextSelected + text.slice(selEnd);
      commitAndSelect(nextVal, selStart, selStart + nextSelected.length);
      return;
    }

    // Single-line selection: keep leading/trailing spaces outside markers
    const leadWsLen = /^(\s*)/.exec(selected)?.[1].length ?? 0;
    const trailWsLen = /(\s*)$/.exec(selected)?.[1].length ?? 0;
    const coreStart = selStart + leadWsLen;
    const coreEnd = selEnd - trailWsLen;
    if (coreEnd <= coreStart) return;

    const coreRaw = text.slice(coreStart, coreEnd);
    const outerPreWindow = text.slice(Math.max(0, coreStart - 6), coreStart);
    const outerPostWindow = text.slice(coreEnd, Math.min(text.length, coreEnd + 6));
    const outer = parseStyleFlags(outerPreWindow, outerPostWindow);
    const inner = unwrapInnerFlags(coreRaw);

    const mergedFlags = {
      bold: outer.bold || inner.bold,
      italic: outer.italic || inner.italic,
      underline: outer.underline || inner.underline,
    };
    const nextFlags = {
      ...mergedFlags,
      [style]: !mergedFlags[style],
    };

    const { open, close } = buildDelimiters(nextFlags);
    const replaceFrom = coreStart - outer.preConsumed;
    const replaceTo = coreEnd + outer.postConsumed;
    const replacement = `${open}${inner.inner}${close}`;
    const nextVal = text.slice(0, replaceFrom) + replacement + text.slice(replaceTo);

    // Keep inner text highlighted so user can stack B + I + U or toggle off immediately
    commitAndSelect(
      nextVal,
      replaceFrom + open.length,
      replaceFrom + open.length + inner.inner.length
    );
  }

  function handleEmphasisKeyDown(
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    textareaId: string,
    rawValue: string,
    onCommit: (nextValue: string) => void
  ) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      applyInlineEmphasisToTextarea(textareaId, rawValue, 'bold', onCommit);
    } else if (key === 'i') {
      e.preventDefault();
      applyInlineEmphasisToTextarea(textareaId, rawValue, 'italic', onCommit);
    } else if (key === 'u') {
      e.preventDefault();
      applyInlineEmphasisToTextarea(textareaId, rawValue, 'underline', onCommit);
    }
  }

  function transformTextCase(
    raw: string,
    mode: 'upper' | 'title' | 'sentence'
  ): string {
    if (!raw) return raw;
    if (mode === 'upper') {
      return raw.toUpperCase();
    }

    const PRESERVED_ACRONYMS = new Set([
      'IG', 'WA', 'DM', 'CTA', 'AI', 'SEO', 'SEM', 'UMKM', 'ROI', 'KPI', 'CRM',
      'B2B', 'B2C', 'HR', 'PR', 'CS', 'SOP', 'COD', 'FB', 'YT', 'TV', 'HP',
      'QR', 'VIP', 'CEO', 'CFO', 'CTO', 'OK', 'ID', 'WIB', 'WITA', 'WIT',
      'USD', 'IDR', 'API', 'URL', 'PDF', 'PNG', 'JPG', 'MP4', 'FPS', 'UX',
      'UI', 'ROAS', 'CTR', 'CPC', 'CPM', 'FAQ', 'KOL', 'UGC', 'SKU', 'POS', 'DP',
    ]);

    const formatSubWord = (part: string, capitalizeFirst: boolean): string => {
      if (!part) return part;
      if (/^[@#]/.test(part) || /^(?:https?:\/\/|www\.)/i.test(part)) {
        return part;
      }
      const match = /^([^A-Za-zÀ-ÖØ-öø-ÿ0-9]*)([A-Za-zÀ-ÖØ-öø-ÿ0-9]+)([^A-Za-zÀ-ÖØ-öø-ÿ0-9]*)$/.exec(
        part
      );
      if (!match) return part;
      const [, lead, core, trail] = match;
      const upperCore = core.toUpperCase();
      if (PRESERVED_ACRONYMS.has(upperCore)) {
        return `${lead}${upperCore}${trail}`;
      }
      if (/^rp\d/i.test(core)) {
        return `${lead}Rp${core.slice(2).toLowerCase()}${trail}`;
      }
      if (core.toLowerCase() === 'rp') {
        return `${lead}Rp${trail}`;
      }
      const lower = core.toLowerCase();
      if (!capitalizeFirst) {
        return `${lead}${lower}${trail}`;
      }
      const firstLetterIdx = lower.search(/[a-zà-öø-ÿ]/i);
      if (firstLetterIdx === -1) {
        return `${lead}${lower}${trail}`;
      }
      const capped =
        lower.slice(0, firstLetterIdx) +
        lower.charAt(firstLetterIdx).toUpperCase() +
        lower.slice(firstLetterIdx + 1);
      return `${lead}${capped}${trail}`;
    };

    if (mode === 'title') {
      return raw
        .split(/(\s+)/)
        .map((token) => {
          if (!token || /^\s+$/.test(token)) return token;
          return token
            .split('-')
            .map((sub) => formatSubWord(sub, true))
            .join('-');
        })
        .join('');
    }

    // Sentence case: capitalize first letter of text, each new line, and after sentence-ending punctuation
    return raw
      .split('\n')
      .map((line) => {
        let expectCap = true;
        return line
          .split(/(\s+)/)
          .map((token) => {
            if (!token || /^\s+$/.test(token)) return token;
            const parts = token.split('-');
            const transformed = parts
              .map((sub, idx) => {
                const cap = expectCap && idx === 0;
                const res = formatSubWord(sub, cap);
                if (cap && /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(sub)) {
                  expectCap = false;
                }
                return res;
              })
              .join('-');
            // Next word starts a new sentence if this token ends with ., !, or ? (excluding trailing ellipsis "...")
            if (/(?:(?<!\.)\.|[!?])["'”’)\]*_]*$/.test(token)) {
              expectCap = true;
            }
            return transformed;
          })
          .join('');
      })
      .join('\n');
  }

  function renderTextCaseControls(
    value: string,
    onApply: (nextValue: string) => void
  ) {
    const trimmed = value.trim();
    const isUpper = Boolean(trimmed && value === transformTextCase(value, 'upper') && /[A-Z]/.test(trimmed));
    const isTitle = Boolean(trimmed && !isUpper && value === transformTextCase(value, 'title'));
    const isSentence = Boolean(
      trimmed && !isUpper && !isTitle && value === transformTextCase(value, 'sentence')
    );

    const options: Array<{
      mode: 'upper' | 'title' | 'sentence';
      label: string;
      title: string;
      active: boolean;
    }> = [
      {
        mode: 'upper',
        label: 'AA',
        title: 'UPPERCASE — Semua huruf kapital',
        active: isUpper,
      },
      {
        mode: 'title',
        label: 'Aa',
        title: 'Title Case — Kapital setiap awal kata',
        active: isTitle,
      },
      {
        mode: 'sentence',
        label: 'Aa.',
        title: 'Sentence case — Kapital hanya awal kalimat',
        active: isSentence,
      },
    ];

    return (
      <div
        className="inline-flex items-center bg-white border border-[#DDD4C7] rounded-md p-0.5 shrink-0"
        role="group"
        aria-label="Ubah format huruf besar/kecil"
      >
        {options.map((opt) => (
          <button
            key={opt.mode}
            type="button"
            disabled={!trimmed}
            onClick={() => onApply(transformTextCase(value, opt.mode))}
            title={opt.title}
            className={`inline-flex items-center justify-center h-5 px-1.5 text-[10px] font-bold rounded transition-colors disabled:opacity-40 ${
              opt.active
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47] hover:bg-[#FAF6F0]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    );
  }

  function handleMoveCarouselSlide(fromIdx: number, toIdx: number) {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= carouselSlides.length ||
      toIdx >= carouselSlides.length
    ) {
      return;
    }
    setCarouselSlides((prev) => {
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return normalizeSlideRoles(next).map((s) => ({
        ...s,
        savedRenderHash: undefined,
      }));
    });
    setActiveSlideIndex(toIdx);
    onNotify(
      `Slide 0${fromIdx + 1} dipindahkan ke posisi Slide 0${toIdx + 1}.`
    );
  }

  function handleApplyBodyStyleToAllSlides(
    bodyAlign: CarouselBodyAlign,
    bodyLineSpacing: CarouselBodyLineSpacing,
    bodyScale: CarouselBodyScale
  ) {
    setCarouselSlides((prev) =>
      prev.map((s) => ({
        ...s,
        bodyAlign,
        bodyLineSpacing,
        bodyScale,
        preservedSavedImageUrl: undefined,
      }))
    );
    onNotify('Susunan teks penjelasan diterapkan ke semua slide.');
  }

  function handleClearKickerAllSlides() {
    setCarouselSlides((prev) =>
      prev.map((s) => ({
        ...s,
        kicker: '',
        preservedSavedImageUrl: undefined,
      }))
    );
    onNotify('Label Atas (Kicker) dikosongkan di semua slide.');
  }

  function handleAddContentSlide(insertAtIdx?: number) {
    if (carouselSlides.length >= 10) return;
    const targetIdx =
      typeof insertAtIdx === 'number'
        ? Math.max(0, Math.min(carouselSlides.length, insertAtIdx))
        : Math.min(carouselSlides.length, Math.max(1, activeSlideIndex + 1));
    const displayNum = targetIdx + 1;
    const nextSlide: CarouselSlideDraft = {
      id: `slide-custom-${Date.now()}`,
      role: 'content',
      kicker: `POIN 0${Math.max(1, targetIdx)}`,
      headline: `Poin Penting #${Math.max(1, targetIdx)}`,
      subheadline: '',
      body: 'Tulis insight singkat atau studi kasus lapangan yang mendukung cerita utama Anda.',
      photoLayout: carouselSlides[activeSlideIndex]?.photoLayout,
    };
    setCarouselSlides((prev) => {
      const clamped = Math.max(0, Math.min(prev.length, targetIdx));
      const inserted = [...prev.slice(0, clamped), nextSlide, ...prev.slice(clamped)];
      return normalizeSlideRoles(inserted).map((s) => ({
        ...s,
        savedRenderHash: undefined,
      }));
    });
    setActiveSlideIndex(targetIdx);
    onNotify(`Slide baru disisipkan di posisi Slide 0${displayNum}.`);
  }

  function handleDeleteCarouselSlide(idx: number) {
    if (carouselSlides.length <= 3) return;
    if (idx < 0 || idx >= carouselSlides.length) return;
    setCarouselSlides((prev) =>
      normalizeSlideRoles(prev.filter((_, i) => i !== idx)).map((s) => ({
        ...s,
        savedRenderHash: undefined,
      }))
    );
    setActiveSlideIndex((prev) => Math.max(0, Math.min(prev, carouselSlides.length - 2)));
  }

  async function handleSaveStudioCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (cloudDraftSyncTimerRef.current) {
      window.clearTimeout(cloudDraftSyncTimerRef.current);
      cloudDraftSyncTimerRef.current = null;
    }
    setIsHosting(true);
    setError(null);
    try {
      const dataUrl =
        outputFormat === 'png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.92);
      const res = await uploadQueueVisualMedia({ dataUrl, aspectRatio });

      const assetCache = new Map<string, string>();
      const hostedBgPhoto = await ensureHostedAssetUrl(
        bgPhotoSrc ?? undefined,
        aspectRatio,
        assetCache
      );
      const hostedSecondaryPhoto = await ensureHostedAssetUrl(
        singleSecondaryPhotoSrc ?? undefined,
        aspectRatio,
        assetCache
      );
      const nextBgPhoto = hostedBgPhoto ?? bgPhotoSrc;
      const nextSecondaryPhoto = hostedSecondaryPhoto ?? singleSecondaryPhotoSrc;
      const nowIso = new Date().toISOString();
      const studioDraft = buildDraftSnapshot(
        'studio',
        carouselSlides,
        nextBgPhoto,
        nowIso,
        nextSecondaryPhoto
      );
      lastSavedAtRef.current = nowIso;
      lastPersistedSignatureRef.current = JSON.stringify({
        mode: studioDraft.mode,
        theme: studioDraft.theme,
        layoutStyle: studioDraft.layoutStyle,
        fontStyle: studioDraft.fontStyle,
        single: studioDraft.single,
        carousel: studioDraft.carousel,
      });
      if (cloudDraftSyncTimerRef.current) {
        window.clearTimeout(cloudDraftSyncTimerRef.current);
        cloudDraftSyncTimerRef.current = null;
      }
      if (hostedBgPhoto && hostedBgPhoto !== bgPhotoSrc) {
        setBgPhotoSrc(hostedBgPhoto);
      }
      if (hostedSecondaryPhoto && hostedSecondaryPhoto !== singleSecondaryPhotoSrc) {
        setSingleSecondaryPhotoSrc(hostedSecondaryPhoto);
      }
      void saveLocalVisualDraft(item.id, studioDraft);

      onAttachVisualRef.current(res.data.imageUrl, aspectRatio, studioDraft);
      setManualUrl(res.data.imageUrl);
      if (res.data.storageWarning) {
        onNotify(res.data.storageWarning);
      } else {
        onNotify(
          `Visual poster ${outputFormat.toUpperCase()} [${activeBrand.brandName}] & draft desainnya berhasil disimpan ke Content Queue.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan visual ke server.');
    } finally {
      setIsHosting(false);
    }
  }

  function handleDownloadCanvas(fmt: 'jpeg' | 'png' = outputFormat) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const thumb = downscaleCanvasToCoverThumb(canvas);
    if (thumb) {
      void saveLocalCoverThumbnail(
        item.id,
        thumb,
        buildDraftSnapshot('studio', carouselSlides, bgPhotoSrc, new Date().toISOString())
      );
    }
    const link = document.createElement('a');
    const ext = fmt === 'png' ? 'png' : 'jpg';
    link.download = `visual-${item.id}-${aspectRatio.replace(':', 'x')}.${ext}`;
    link.href =
      fmt === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.94);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleBgPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Ukuran foto latar maksimal 4.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBgPhotoSrc(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSecondaryBgPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Ukuran Foto 2 maksimal 4.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSingleSecondaryPhotoSrc(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function convertDataUrlToJpeg(sourceDataUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar untuk konversi JPEG.'));
      img.onload = () => {
        const maxWidth = 1440;
        const scale = Math.min(1, maxWidth / (img.width || 1));
        const w = Math.max(320, Math.round(img.width * scale));
        const h = Math.max(320, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal mengonversi gambar ke JPEG.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.src = sourceDataUrl;
    });
  }

  function handleDirectFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Hanya format PNG, JPG, atau WebP yang didukung.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 4.5 MB.');
      return;
    }

    setError(null);
    setIsHosting(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') {
          throw new Error('Gagal membaca file gambar.');
        }
        const payloadDataUrl =
          outputFormat === 'jpeg' && file.type !== 'image/jpeg'
            ? await convertDataUrlToJpeg(reader.result)
            : reader.result;
        const res = await uploadQueueVisualMedia({
          dataUrl: payloadDataUrl,
          aspectRatio,
        });
        onAttachVisual(res.data.imageUrl, aspectRatio);
        setManualUrl(res.data.imageUrl);
        onNotify(
          res.data.storageWarning
            ? `Gambar diunggah, namun: ${res.data.storageWarning}`
            : `Gambar (${res.data.mimeType.replace('image/', '').toUpperCase()}) diunggah & URL publik siap dikirim via Webhook.`
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
      } finally {
        setIsHosting(false);
      }
    };
    reader.readAsDataURL(file);
  }

  const canvaTargetUrl = brandVisual.canvaWorkspaceUrl || 'https://www.canva.com/';

  function handleCopyCanvaBrief(params: {
    ratio: ImageAspectRatio;
    contextLabel: string;
    kicker?: string;
    headlineText?: string;
    bodyText?: string;
  }) {
    const dim = RATIO_CONFIG[params.ratio];
    const lines = [
      `=== BRIEF CANVA — ${activeBrand.brandName} (${params.contextLabel}) ===`,
      `Ukuran Kanvas: ${dim.width} x ${dim.height} px (Rasio ${params.ratio})`,
      `Warna Brand: Primer ${brandVisual.primaryColor} | Sekunder ${brandVisual.secondaryColor} | Aksen ${brandVisual.accentColor} | Teks ${brandVisual.textColor}`,
      brandVisual.watermarkHandle ? `Watermark/Handle: ${brandVisual.watermarkHandle}` : '',
      params.kicker?.trim() ? `Label/Kicker: ${params.kicker.trim()}` : '',
      params.headlineText?.trim() ? `Headline: ${params.headlineText.trim()}` : '',
      params.bodyText?.trim() ? `Sub-Copy / Isi: ${params.bodyText.trim()}` : '',
    ].filter(Boolean);
    const briefText = lines.join('\n');

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(briefText).catch(() => undefined);
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = briefText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore clipboard restriction
      }
    }

    onNotify(
      `Brief teks, ukuran ${dim.width}×${dim.height}px & kode warna disalin! Setelah ekspor dari Canva, unggah balik pakai mode Desain Jadi / Foto Penuh (Tanpa Teks).`
    );
  }

  function handleSaveManualUrl() {
    const trimmed = manualUrl.trim();
    if (!trimmed) {
      setError('Masukkan URL gambar publik HTTPS terlebih dahulu.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') {
        setError('Gunakan URL HTTPS publik agar dapat diambil oleh Instagram/Meta Ads.');
        return;
      }
    } catch {
      setError('Format URL gambar tidak valid.');
      return;
    }
    setError(null);
    onAttachVisual(trimmed, aspectRatio);
    onNotify('URL gambar publik berhasil dilampirkan ke item Content Queue.');
  }

  const attachedSafeUrl = isSafeImageSrc(item.imageUrl) ? item.imageUrl : undefined;

  return (
    <div
      id="queue-visual-studio"
      className="p-2.5 sm:p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-3 sm:space-y-4 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2">
          <ImagePlus className="w-4 h-4 text-[#E87D1E] shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-[#162A47]">
              Visual Iklan / Feed &amp; URL Gambar untuk Webhook
            </h4>
            <p className="text-xs text-[#64748B] mt-0.5">
              Poster otomatis mengikuti <strong>Brand Guideline ({activeBrand.brandName})</strong> dari Brand Brain, atau Anda dapat unggah desain sendiri / tempel URL HTTPS untuk <code className="font-mono text-[#162A47]">imageUrl</code>.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-white border border-[#E6DFD5] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('studio')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'studio'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span>Kartu Visual</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('carousel');
              if (carouselRatio === '9:16' && previousNonStorySnapshot) {
                handleRestorePreStorySnapshot();
              } else if (carouselRatio === '9:16') {
                setCarouselRatio('4:5');
              }
            }}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'carousel' && carouselRatio !== '9:16'
                ? 'bg-[#1A7A62] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Carousel 4:5</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (mode === 'carousel' && carouselRatio === '9:16') return;
              if (carouselSlides.some((s) => isIgStoryPhotoLayout(s.photoLayout))) {
                setMode('carousel');
                setCarouselRatio('9:16');
                setShowStorySafeZone(true);
              } else {
                handleConvertToIgStorySeries();
              }
            }}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'carousel' && carouselRatio === '9:16'
                ? 'bg-[#E87D1E] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>IG Story 9:16</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'upload'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Upload PNG/JPG</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'url'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>Tempel URL</span>
          </button>
        </div>
      </div>

      {/* Currently Attached Image Status Bar */}
      {attachedSafeUrl && (
        <div className="p-3 bg-white border border-[#1A7A62]/40 rounded-lg space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={attachedSafeUrl}
                alt={`Visual untuk ${item.title}`}
                className="w-14 h-14 object-cover rounded-md border border-[#E6DFD5] shrink-0 bg-[#FAF6F0]"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#1A7A62]">
                  {item.carouselImageUrls && item.carouselImageUrls.length > 1
                    ? `Carousel Terlampir (${item.carouselImageUrls.length} Slide · ${item.imageAspectRatio || aspectRatio}) · Cover + Slide URLs terkirim di Webhook`
                    : `Visual Terlampir (${item.imageAspectRatio || aspectRatio}) · Otomatis terkirim di Webhook JSON`}
                </div>
                <div className="font-mono text-xs text-[#475569] truncate mt-0.5">
                  {attachedSafeUrl}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(attachedSafeUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1500);
                  onNotify('Public imageUrl berhasil disalin.');
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Salin URL</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void clearLocalVisualDraft(item.id);
                  onRemoveVisual();
                }}
                aria-label="Hapus lampiran visual"
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF] rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Lepas</span>
              </button>
            </div>
          </div>

          {item.carouselImageUrls && item.carouselImageUrls.length > 1 && (() => {
            const safeSavedUrls = getSafeSavedCarouselUrls(item);
            const savedUrlSet = new Set(safeSavedUrls);
            const allEditorSlidesPreserved =
              carouselSlides.length === safeSavedUrls.length &&
              carouselSlides.every(
                (s, i) => s.preservedSavedImageUrl === safeSavedUrls[i]
              );
            const editorMatchesSavedCarousel =
              carouselSlides.length === safeSavedUrls.length &&
              carouselSlides.some(
                (s) =>
                  (s.preservedSavedImageUrl && savedUrlSet.has(s.preservedSavedImageUrl)) ||
                  (s.renderedImageUrl && savedUrlSet.has(s.renderedImageUrl))
              );
            const isOutOfSyncWithSaved =
              safeSavedUrls.length > 1 && !editorMatchesSavedCarousel;

            return (
              <div className="pt-2 border-t border-[#F0EAE0] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#475569]">
                    Hasil Simpan Carousel Terakhir ({safeSavedUrls.length} Slide):
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {isOutOfSyncWithSaved ? (
                      <span className="text-[#B45309] font-semibold">
                        Editor sedang menampilkan draf berbeda ({carouselSlides.length} slide)
                      </span>
                    ) : allEditorSlidesPreserved ? (
                      <span className="text-[#1A7A62] font-semibold">
                        Seluruh {safeSavedUrls.length} slide jadi otomatis dimuat utuh ke editor &amp; preview (aman tidak tertimpa)
                      </span>
                    ) : (
                      <span className="text-[#1A7A62] font-semibold">
                        Draft desain (foto, layout &amp; warna) otomatis dimuat ke editor di bawah
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadAllSavedCarouselImagesToEditor}
                      title="Muat ulang seluruh gambar slide hasil simpan terakhir ke editor & preview"
                      className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                        isOutOfSyncWithSaved
                          ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]'
                          : 'bg-[#EEF7F4] text-[#14634F] border-[#B6DDD2] hover:bg-[#DDF1EA]'
                      }`}
                    >
                      <Undo2 className="w-3 h-3" />
                      <span>Muat Semua Gambar Tersimpan</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {safeSavedUrls.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => {
                        setMode('carousel');
                        setActiveSlideIndex(Math.min(idx, Math.max(0, carouselSlides.length - 1)));
                      }}
                      title={`Pilih & cek Slide 0${idx + 1} di editor bawah`}
                      className={`relative shrink-0 w-12 h-15 rounded border overflow-hidden bg-[#FAF6F0] transition-colors ${
                        mode === 'carousel' && activeSlideIndex === idx
                          ? 'border-[#E87D1E] ring-2 ring-[#E87D1E]/30'
                          : 'border-[#DDD4C7] hover:border-[#1A7A62]'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Slide tersimpan 0${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white font-mono text-[9px] text-center leading-tight py-0.5">
                        0{idx + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-[#DF5B42]" role="alert">
          {error}
        </p>
      )}

      {/* MODE 1: Built-in Brand-Guideline Ad Card Studio */}
      {mode === 'studio' && (
        <div className="space-y-3.5">
          {/* Active Client Brand Guideline Indicator Bar */}
          <div className="px-3.5 py-2.5 bg-white border border-[#E6DFD5] rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              {brandVisual.logoDataUrl && (
                <img
                  src={brandVisual.logoDataUrl}
                  alt={`Logo ${activeBrand.brandName}`}
                  className="h-6 w-auto max-w-[48px] object-contain rounded border border-[#E6DFD5] bg-[#FAF6F0] p-0.5 shrink-0"
                />
              )}
              <div className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1]"
                  style={{ backgroundColor: brandVisual.primaryColor }}
                />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1]"
                  style={{ backgroundColor: brandVisual.accentColor }}
                />
              </div>
              <span className="font-semibold text-[#162A47] truncate">
                Brand Guideline Aktif: {activeBrand.brandName}
                {brandVisual.watermarkHandle ? ` (${brandVisual.watermarkHandle})` : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAspectRatio('9:16');
                  setReelsSafeZone(true);
                  setShowSafeZoneGuide(true);
                  onNotify(
                    'Mode Cover Reels/TikTok 9:16 Safe-Zone aktif — teks aman dari ikon IG/TikTok & rapi di grid profil.'
                  );
                }}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                  aspectRatio === '9:16' && reelsSafeZone
                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                    : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:border-[#1A7A62]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Preset Cover Reels 9:16</span>
              </button>
              <span className="text-[11px] text-[#64748B]">
                Ubah palet &amp; logo klien ini di <strong>Brand Brain → 04. Visual Identity</strong>
              </span>
            </div>
          </div>

          {aspectRatio === '9:16' && (
            <div className="px-3.5 py-2.5 bg-[#E6F4F0]/75 border border-[#1A7A62]/30 rounded-lg flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-[#162A47]">
                <ShieldCheck className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <span>
                  <strong>Cover Reels / TikTok 9:16 Safe-Zone:</strong> Teks &amp; CTA otomatis dijaga di tengah agar tidak tertutup caption bawah, ikon kanan, dan tetap rapi di Grid Profil 3:4 / 1:1.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#1A7A62]/30 rounded-md cursor-pointer font-semibold text-[11px] text-[#162A47]">
                  <input
                    type="checkbox"
                    checked={reelsSafeZone}
                    onChange={(e) => setReelsSafeZone(e.target.checked)}
                    className="accent-[#1A7A62]"
                  />
                  <span>Auto-Safe Layout</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowSafeZoneGuide((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                    showSafeZoneGuide
                      ? 'bg-[#162A47] text-white border-[#162A47]'
                      : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                  }`}
                >
                  {showSafeZoneGuide ? (
                    <Eye className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                  <span>{showSafeZoneGuide ? 'Garis Safe-Zone: ON' : 'Garis Safe-Zone: OFF'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Controls */}
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-ratio" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Rasio &amp; Ukuran Platform
                  </label>
                  <select
                    id="vs-ratio"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as ImageAspectRatio)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    {(Object.keys(RATIO_CONFIG) as ImageAspectRatio[]).map((r) => (
                      <option key={r} value={r}>
                        {RATIO_CONFIG[r].label} ({RATIO_CONFIG[r].hint})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="vs-theme" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Palet Warna Poster
                  </label>
                  <select
                    id="vs-theme"
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as VisualCardTheme)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    <option value="brand-guideline">
                      Brand Guideline: {activeBrand.brandName}
                    </option>
                    {(
                      Object.keys(BUILTIN_THEMES) as Array<
                        Exclude<VisualCardTheme, 'brand-guideline'>
                      >
                    ).map((t) => (
                      <option key={t} value={t}>
                        Preset: {BUILTIN_THEMES[t].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 bg-white border border-[#E6DFD5] rounded-xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#162A47]">
                    Gaya Visual Poster (Editorial &amp; Foto)
                  </span>
                  {singlePhotoStyle !== 'standard' && (
                    <span className="text-[11px] font-medium text-[#1A7A62]">
                      Aktif dengan atau tanpa foto
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'standard', label: 'Standar Brand' },
                      { id: 'viral-hook', label: 'Cover Viral Hook' },
                      { id: 'photo-only', label: 'Desain Jadi (Tanpa Teks)' },
                      { id: 'headline-highlight', label: 'Headline Stabilo' },
                      { id: 'editorial-fade', label: 'Editorial Fade Bawah' },
                      { id: 'torn-paper', label: 'Sobekan Kertas (2 Foto)' },
                      { id: 'before-after', label: 'Before / After (2 Foto)' },
                      { id: 'social-card', label: 'Social Post / Notes' },
                      { id: 'big-stat', label: 'Big Stat (Angka Hero)' },
                      { id: 'magazine-cover', label: 'Magazine Cover' },
                      { id: 'polaroid-frame', label: 'Polaroid / Film' },
                      { id: 'callout-spotlight', label: 'Callout Bedah Visual' },
                      { id: 'glass-card', label: 'Glass Card (Blur)' },
                      { id: 'swiss-grid', label: 'Swiss Grid' },
                      { id: 'cinema-letterbox', label: 'Cinema Letterbox' },
                    ] as Array<{ id: SinglePosterPhotoStyle; label: string }>
                  ).map((opt) => {
                    const active = singlePhotoStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSinglePhotoStyle(opt.id)}
                        className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                            : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {(singlePhotoStyle === 'viral-hook' || singlePhotoStyle === 'magazine-cover') && (
                  <div className="pt-2 border-t border-[#F0EAE0] space-y-2">
                    <div className="flex flex-wrap items-center gap-3 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-[#475569]">Posisi Teks:</span>
                        {(
                          [
                            { id: 'top', label: 'Atas' },
                            { id: 'center', label: 'Tengah' },
                            {
                              id: 'bottom',
                              label:
                                singlePhotoStyle === 'viral-hook'
                                  ? 'Bawah (Potret)'
                                  : 'Bawah',
                            },
                          ] as Array<{ id: CarouselTextPosition; label: string }>
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => setSingleTextPosition(pos.id)}
                            className={`h-7 px-2 font-semibold rounded-md border transition-colors whitespace-nowrap ${
                              singleTextPosition === pos.id
                                ? 'bg-[#162A47] text-white border-[#162A47]'
                                : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>

                      {singlePhotoStyle === 'viral-hook' && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-semibold text-[#475569]">Urutan Warna:</span>
                          {(
                            [
                              { id: 'auto', label: 'Auto' },
                              { id: 'brand-accent', label: 'Kuning → Putih' },
                              { id: 'light', label: 'Putih → Kuning' },
                            ] as Array<{ id: VisualTextTone; label: string }>
                          ).map((ord) => {
                            const active =
                              ord.id === 'auto'
                                ? bgTextTone === 'auto' || bgTextTone === 'dark'
                                : ord.id === 'brand-accent'
                                  ? bgTextTone === 'brand-accent' ||
                                    bgTextTone === 'brand-primary' ||
                                    bgTextTone === 'brand-secondary'
                                  : bgTextTone === 'light';
                            return (
                              <button
                                key={ord.id}
                                type="button"
                                onClick={() => setBgTextTone(ord.id)}
                                className={`h-7 px-2 font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                    : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                }`}
                              >
                                {ord.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-[#475569]">Rata:</span>
                        {(
                          [
                            { id: 'center', label: 'Tengah' },
                            { id: 'left', label: 'Kiri' },
                          ] as Array<{ id: CarouselTextAlign; label: string }>
                        ).map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => setSingleTextAlign(al.id)}
                            className={`h-7 px-2 font-semibold rounded-md border transition-colors whitespace-nowrap ${
                              singleTextAlign === al.id
                                ? 'bg-[#162A47] text-white border-[#162A47]'
                                : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                            }`}
                          >
                            {al.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {singlePhotoStyle === 'viral-hook' ? (
                      <p className="text-[11px] text-[#64748B]">
                        Cover viral bersih tanpa bingkai untuk <strong>Feed, Carousel, &amp; TikTok/Reels</strong>. Isi <strong>Headline</strong> sebagai baris atas &amp; <strong>Sub-Copy</strong> singkat sebagai baris bawah kontras warna, atau bungkus kata dengan{' '}
                        <code className="font-mono bg-[#FAF6F0] px-1 rounded">**kata kuning**</code> / pisahkan dengan{' '}
                        <code className="font-mono bg-[#FAF6F0] px-1 rounded">|</code>.
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#64748B]">
                        <strong>Magazine Cover:</strong> pilih <strong>Atas</strong> (gaya sampul majalah klasik), <strong>Tengah</strong>, atau <strong>Bawah</strong> agar judul tidak menutupi objek utama pada foto.
                      </p>
                    )}
                  </div>
                )}
                {singlePhotoStyle === 'photo-only' && (
                  <p className="text-[11px] text-[#64748B]">
                    Menampilkan gambar penuh tanpa teks tambahan dari MARKETEAM — ideal untuk mengunggah hasil desain jadi dari <strong>Canva</strong> agar tetap bisa dijadwalkan &amp; dipublikasi di sini.
                  </p>
                )}
                {singlePhotoStyle === 'headline-highlight' && (
                  <p className="text-[11px] text-[#64748B]">
                    Tip: Bungkus kata kunci di Headline dengan{' '}
                    <code className="font-mono bg-[#FAF6F0] px-1 rounded">**frase kunci**</code>{' '}
                    untuk mengatur blok stabilo warna Brand secara manual (atau biarkan otomatis).
                  </p>
                )}
                {singlePhotoStyle === 'editorial-fade' && (
                  <p className="text-[11px] text-[#64748B]">
                    Teks editorial di bagian atas berpadu lembut ke foto di bawah. Pakai{' '}
                    <code className="font-mono bg-[#FAF6F0] px-1 rounded">**kata pembuka**</code>{' '}
                    di Headline untuk mengatur kata berwarna aksen secara manual.
                  </p>
                )}
                {singlePhotoStyle === 'before-after' && (
                  <p className="text-[11px] text-[#64748B]">
                    Komparasi visual 2 foto bersebelahan (Kiri–Kanan atau Atas–Bawah) dengan label{' '}
                    <strong>BEFORE / AFTER</strong> dan pembatas <strong>VS</strong> yang kontras.
                  </p>
                )}
                {singlePhotoStyle === 'social-card' && (
                  <p className="text-[11px] text-[#64748B]">
                    Kartu organik bergaya Threads / X / Notes dengan avatar logo brand, badge centang,
                    dan bar interaksi. Tambahkan foto opsional sebagai lampiran sudut bulat.
                  </p>
                )}
                {singlePhotoStyle === 'big-stat' && (
                  <p className="text-[11px] text-[#64748B]">
                    Menonjolkan 1 angka/metrik raksasa sebagai fokus utama. Isi kolom Angka Hero di bawah
                    atau biarkan otomatis membaca angka dari Headline.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-layout" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Gaya Layout {singlePhotoStyle !== 'standard' ? '(Mode Standar)' : ''}
                  </label>
                  <select
                    id="vs-layout"
                    value={layoutStyle}
                    disabled={singlePhotoStyle !== 'standard'}
                    onChange={(e) => setLayoutStyle(e.target.value as VisualLayoutStyle)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:opacity-50"
                  >
                    <option value="editorial-card">Editorial Card</option>
                    <option value="minimal-frame">Minimal Frame (Bingkai)</option>
                    <option value="bold-split">Bold Split (Header Blok)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="vs-font" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Tipografi Headline
                  </label>
                  <select
                    id="vs-font"
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value as VisualFontStyle)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    {VISUAL_FONT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-badge" className="block text-xs font-semibold text-[#162A47] mb-1">
                    {singlePhotoStyle === 'editorial-fade'
                      ? 'Rubrik / Penulis (Kanan Atas)'
                      : singlePhotoStyle === 'viral-hook'
                        ? 'Label Kanal (Tidak Ditampilkan di Cover Bersih)'
                        : singlePhotoStyle === 'social-card' || singlePhotoStyle === 'big-stat'
                          ? 'Label Topik / Kategori'
                          : 'Label Kanal / Promo'}
                  </label>
                  <input
                    id="vs-badge"
                    type="text"
                    value={badgeText}
                    disabled={singlePhotoStyle === 'viral-hook'}
                    onChange={(e) => setBadgeText(e.target.value)}
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label htmlFor="vs-cta" className="block text-xs font-semibold text-[#162A47] mb-1">
                    {singlePhotoStyle === 'torn-paper'
                      ? 'Kalimat Penutup Miring (Opsional)'
                      : singlePhotoStyle === 'social-card'
                        ? 'Catatan Bawah Kartu (Opsional)'
                        : singlePhotoStyle === 'viral-hook'
                          ? 'Watermark / Kredit Halus Bawah (Opsional)'
                          : singlePhotoStyle !== 'standard'
                            ? 'Kredit Foto / Sumber (Opsional)'
                            : 'Teks Tombol CTA'}
                  </label>
                  {singlePhotoStyle === 'viral-hook' ||
                  singlePhotoStyle === 'headline-highlight' ||
                  singlePhotoStyle === 'editorial-fade' ||
                  singlePhotoStyle === 'before-after' ||
                  singlePhotoStyle === 'social-card' ||
                  singlePhotoStyle === 'big-stat' ||
                  singlePhotoStyle === 'magazine-cover' ||
                  singlePhotoStyle === 'polaroid-frame' ||
                  singlePhotoStyle === 'callout-spotlight' ||
                  singlePhotoStyle === 'glass-card' ||
                  singlePhotoStyle === 'swiss-grid' ||
                  singlePhotoStyle === 'cinema-letterbox' ? (
                    <input
                      id="vs-cta"
                      type="text"
                      value={singlePhotoCredit}
                      onChange={(e) => setSinglePhotoCredit(e.target.value)}
                      placeholder={
                        singlePhotoStyle === 'social-card'
                          ? 'Contoh: Simpan & bagikan ke tim kamu'
                          : singlePhotoStyle === 'viral-hook'
                            ? 'Kosongkan untuk cover bersih 100% seperti contoh'
                            : 'Contoh: Sumber: Riset Internal / Visual: @brand'
                      }
                      className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  ) : (
                    <input
                      id="vs-cta"
                      type="text"
                      value={ctaText}
                      onChange={(e) => setCtaText(e.target.value)}
                      className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="vs-headline" className="block text-xs font-semibold text-[#162A47]">
                    {singlePhotoStyle === 'viral-hook'
                      ? 'Baris Hook Atas (Headline Utama)'
                      : 'Headline Utama (Hook)'}
                  </label>
                  {renderTextCaseControls(headline, setHeadline)}
                </div>
                <input
                  id="vs-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={
                    singlePhotoStyle === 'viral-hook'
                      ? 'Contoh: PELUANG BISNIS atau BELAJAR DARI YOUTUBE'
                      : undefined
                  }
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label htmlFor="vs-subcopy" className="block text-xs font-semibold text-[#162A47]">
                    {singlePhotoStyle === 'viral-hook'
                      ? 'Baris Hook Bawah (Kontras Warna · Opsional)'
                      : singlePhotoStyle === 'headline-highlight'
                        ? 'Baris Sumber / Sub-Label Bawah'
                        : 'Sub-Copy / Poin Penawaran'}
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {renderTextCaseControls(subcopy, setSubcopy)}
                    <div className="inline-flex items-center bg-white border border-[#DDD4C7] rounded p-0.5">
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          applyInlineEmphasisToTextarea('vs-subcopy', subcopy, 'bold', setSubcopy)
                        }
                        title="Tebalkan teks terpilih (Ctrl+B)"
                        aria-label="Bold"
                        className="inline-flex items-center justify-center w-5 h-5 text-[#162A47] hover:bg-[#FAF6F0] rounded transition-colors"
                      >
                        <Bold className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          applyInlineEmphasisToTextarea('vs-subcopy', subcopy, 'italic', setSubcopy)
                        }
                        title="Miringkan teks terpilih (Ctrl+I)"
                        aria-label="Italic"
                        className="inline-flex items-center justify-center w-5 h-5 text-[#162A47] hover:bg-[#FAF6F0] rounded transition-colors"
                      >
                        <Italic className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          applyInlineEmphasisToTextarea(
                            'vs-subcopy',
                            subcopy,
                            'underline',
                            setSubcopy
                          )
                        }
                        title="Garis bawahi teks terpilih (Ctrl+U)"
                        aria-label="Underline"
                        className="inline-flex items-center justify-center w-5 h-5 text-[#162A47] hover:bg-[#FAF6F0] rounded transition-colors"
                      >
                        <Underline className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const formatted = formatCopyIntoParagraphs(subcopy);
                        setSubcopy(formatted);
                      }}
                      title="Pisahkan teks panjang menjadi paragraf baru otomatis"
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded transition-colors"
                    >
                      <Pilcrow className="w-3 h-3 text-[#E87D1E]" />
                      <span>Pisah Paragraf</span>
                    </button>
                  </div>
                </div>
                <textarea
                  id="vs-subcopy"
                  rows={4}
                  value={subcopy}
                  onChange={(e) => setSubcopy(e.target.value)}
                  onKeyDown={(e) => handleEmphasisKeyDown(e, 'vs-subcopy', subcopy, setSubcopy)}
                  placeholder={
                    singlePhotoStyle === 'viral-hook'
                      ? 'Contoh: TELUR AYAM KAMPUNG atau TERNAK SENDIRI JADI BISNIS'
                      : 'Tekan Enter untuk baris baru, atau Enter 2x untuk paragraf baru...'
                  }
                  className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg cursor-pointer">
                    <Camera className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>
                      {singlePhotoStyle === 'torn-paper'
                        ? bgPhotoSrc
                          ? 'Ganti Foto 1 (Atas)'
                          : '+ Foto 1 (Atas Sobekan)'
                        : singlePhotoStyle === 'before-after'
                          ? bgPhotoSrc
                            ? 'Ganti Foto 1 (Before)'
                            : '+ Foto 1 (Before)'
                          : bgPhotoSrc
                            ? 'Ganti Foto'
                            : '+ Foto Kegiatan / BTS'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleBgPhotoChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setVaultTarget('single')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-lg whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>
                      {singlePhotoStyle === 'torn-paper' || singlePhotoStyle === 'before-after'
                        ? 'Pustaka Foto 1'
                        : 'Pustaka Foto'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptDirectorTarget('single')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/45 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Prompt Foto AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoToVideoTarget('single')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#F2EAE0] hover:bg-[#E7DCCC] border border-[#162A47]/25 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Film className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Foto → Video Flow</span>
                  </button>
                  <a
                    href={canvaTargetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      handleCopyCanvaBrief({
                        ratio: aspectRatio,
                        contextLabel: `Cover ${aspectRatio}`,
                        kicker: badgeText,
                        headlineText: headline,
                        bodyText: subcopy,
                      })
                    }
                    title={
                      brandVisual.canvaWorkspaceUrl
                        ? 'Buka folder/template Canva brand ini di tab baru + salin teks & warna otomatis'
                        : 'Buka Canva di tab baru + salin teks, ukuran kanvas & kode warna brand otomatis'
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#5B21B6] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#C4B5FD] rounded-lg whitespace-nowrap shrink-0 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>Buat di Canva</span>
                  </a>
                  {bgPhotoSrc && (
                    <button
                      type="button"
                      onClick={() => setBgPhotoSrc(null)}
                      className="text-xs font-semibold text-[#DF5B42] hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>

                {/* Single Poster Dual-Photo & Tear Position Controls for Sobekan Kertas */}
                {singlePhotoStyle === 'torn-paper' && (
                  <div className="w-full p-3 bg-white border border-[#E87D1E]/40 rounded-xl space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#162A47]">
                        Slot Foto 2 (Bawah Sobekan) &amp; Posisi Kertas
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>
                            {singleSecondaryPhotoSrc ? 'Ganti Foto 2 (Bawah)' : '+ Upload Foto 2 (Bawah)'}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleSecondaryBgPhotoChange}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setVaultTarget('single-secondary')}
                          className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md"
                        >
                          <FolderOpen className="w-3 h-3" />
                          <span>Pustaka Foto 2</span>
                        </button>
                        {singleSecondaryPhotoSrc && (
                          <button
                            type="button"
                            onClick={() => setSingleSecondaryPhotoSrc(null)}
                            className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                          >
                            Hapus Foto 2
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EAE0]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#475569] font-semibold">Posisi Sobekan Kertas:</span>
                        {(
                          [
                            { id: 'top', label: 'Atas' },
                            { id: 'center', label: 'Tengah' },
                            { id: 'bottom', label: 'Bawah' },
                          ] as Array<{ id: TornPaperPosition; label: string }>
                        ).map((pos) => {
                          const active = singleTornPosition === pos.id;
                          return (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => setSingleTornPosition(pos.id)}
                              className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                active
                                  ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                                  : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                              }`}
                            >
                              {pos.label}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        type="text"
                        value={singlePhotoCredit}
                        onChange={(e) => setSinglePhotoCredit(e.target.value)}
                        placeholder="Kredit foto (opsional)"
                        className="h-7 px-2.5 text-[11px] text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none w-48"
                      />
                    </div>

                    <p className="text-[11px] text-[#64748B]">
                      Foto 1 tampil di <strong>atas sobekan</strong> dan Foto 2 tampil di{' '}
                      <strong>bawah sobekan</strong> (tidak lagi menduplikasi foto yang sama).
                    </p>
                  </div>
                )}

                {/* Single Poster Dual-Photo Controls for Before / After */}
                {singlePhotoStyle === 'before-after' && (
                  <div className="w-full p-3 bg-white border border-[#1A7A62]/40 rounded-xl space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#162A47]">
                        Slot Foto 2 (After), Arah Belah &amp; Label
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>
                            {singleSecondaryPhotoSrc ? 'Ganti Foto 2 (After)' : '+ Upload Foto 2 (After)'}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleSecondaryBgPhotoChange}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setVaultTarget('single-secondary')}
                          className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md"
                        >
                          <FolderOpen className="w-3 h-3" />
                          <span>Pustaka Foto 2</span>
                        </button>
                        {singleSecondaryPhotoSrc && (
                          <button
                            type="button"
                            onClick={() => setSingleSecondaryPhotoSrc(null)}
                            className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                          >
                            Hapus Foto 2
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F0EAE0]">
                      <span className="text-[#475569] font-semibold">Arah Belah:</span>
                      {(
                        [
                          { id: 'horizontal', label: 'Kiri – Kanan' },
                          { id: 'vertical', label: 'Atas – Bawah' },
                        ] as Array<{ id: BeforeAfterSplitDirection; label: string }>
                      ).map((dir) => {
                        const active = singleSplitDirection === dir.id;
                        return (
                          <button
                            key={dir.id}
                            type="button"
                            onClick={() => setSingleSplitDirection(dir.id)}
                            className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                              active
                                ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                            }`}
                          >
                            {dir.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="vs-single-before-label"
                          className="block text-[11px] font-semibold text-[#475569] mb-1"
                        >
                          Label Foto 1 (Default: BEFORE)
                        </label>
                        <input
                          id="vs-single-before-label"
                          type="text"
                          value={singleBeforeLabel}
                          onChange={(e) => setSingleBeforeLabel(e.target.value)}
                          placeholder="BEFORE / CARA LAMA / MENTAH"
                          className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="vs-single-after-label"
                          className="block text-[11px] font-semibold text-[#475569] mb-1"
                        >
                          Label Foto 2 (Default: AFTER)
                        </label>
                        <input
                          id="vs-single-after-label"
                          type="text"
                          value={singleAfterLabel}
                          onChange={(e) => setSingleAfterLabel(e.target.value)}
                          placeholder="AFTER / CARA BARU / HASIL"
                          className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Single Poster Big Stat Hero Metric Input */}
                {singlePhotoStyle === 'big-stat' && (
                  <div className="w-full p-3 bg-white border border-[#E87D1E]/35 rounded-xl space-y-1.5 text-xs">
                    <label
                      htmlFor="vs-single-stat-value"
                      className="block font-bold text-[#162A47]"
                    >
                      Angka / Metrik Hero (Opsional — Kosongkan untuk Deteksi Otomatis dari Headline)
                    </label>
                    <input
                      id="vs-single-stat-value"
                      type="text"
                      value={singleStatValue}
                      onChange={(e) => setSingleStatValue(e.target.value)}
                      placeholder="Contoh: 87%, 3×, Rp 0, 5 Detik, #1"
                      className="w-full h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                    />
                  </div>
                )}

                {singlePhotoStyle !== 'standard' && bgPhotoSrc && (
                  <div className="w-full flex flex-wrap items-center gap-1.5 px-3 py-2 bg-white border border-[#E6DFD5] rounded-xl text-xs">
                    <span className="text-[#475569] font-semibold">Fokus Crop Foto 1:</span>
                    {[
                      { val: 15, label: 'Atas' },
                      { val: 45, label: 'Tengah' },
                      { val: 82, label: 'Bawah' },
                    ].map((pos) => {
                      const active = Math.abs(singlePhotoFocusY - pos.val) <= 18;
                      return (
                        <button
                          key={pos.label}
                          type="button"
                          onClick={() => setSinglePhotoFocusY(pos.val)}
                          className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                            active
                              ? 'bg-[#162A47] text-white border-[#162A47]'
                              : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {singlePhotoStyle !== 'photo-only' &&
                  (bgPhotoSrc || singlePhotoStyle !== 'standard') && (() => {
                  const singleBrandAccentHex = resolveCarouselOverlayColor(
                    activeBrand,
                    'brand-accent'
                  );
                  const singleBrandLightHex = resolveCarouselOverlayColor(
                    activeBrand,
                    'brand-light'
                  );
                  const singleCustomHex = bgOverlayCustomColor || singleBrandAccentHex;

                  return (
                    <div className="w-full p-3 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#475569] font-semibold">
                          {singlePhotoStyle === 'viral-hook'
                            ? 'Warna Aksen Hook:'
                            : 'Warna Gradasi:'}
                        </span>
                        {(singlePhotoStyle === 'viral-hook'
                          ? ([
                              { id: 'brand-accent', label: 'Kuning Viral (#FFD600)' },
                              {
                                id: 'brand-light',
                                label: `Aksen Brand (${brandVisual.accentColor})`,
                              },
                              { id: 'custom', label: 'Custom' },
                            ] as Array<{ id: CarouselOverlayTone; label: string }>)
                          : ([
                              {
                                id: 'brand-accent',
                                label: `Aksen Brand (${singleBrandAccentHex})`,
                              },
                              {
                                id: 'brand-light',
                                label: `Terang Brand (${singleBrandLightHex})`,
                              },
                              { id: 'dark-cinematic', label: 'Gelap Netral' },
                              { id: 'custom', label: 'Custom' },
                            ] as Array<{ id: CarouselOverlayTone; label: string }>)
                        ).map((toneOpt) => {
                          const active = bgOverlayTone === toneOpt.id;
                          return (
                            <button
                              key={toneOpt.id}
                              type="button"
                              onClick={() => {
                                setBgOverlayTone(toneOpt.id);
                                if (toneOpt.id === 'custom' && !bgOverlayCustomColor) {
                                  setBgOverlayCustomColor(singleCustomHex);
                                }
                              }}
                              className={`h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#162A47] text-white border-[#162A47]'
                                  : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                              }`}
                            >
                              {toneOpt.label}
                            </button>
                          );
                        })}

                        {bgOverlayTone === 'custom' && (
                          <label className="inline-flex items-center gap-1.5 h-7 px-2 bg-[#FAF6F0] border border-[#DDD4C7] rounded-md cursor-pointer">
                            <input
                              type="color"
                              aria-label="Pilih warna gradasi poster custom"
                              value={singleCustomHex}
                              onChange={(e) => {
                                setBgOverlayTone('custom');
                                setBgOverlayCustomColor(e.target.value.toUpperCase());
                              }}
                              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
                            />
                            <span className="font-mono text-[11px] text-[#162A47]">
                              {singleCustomHex}
                            </span>
                          </label>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F0EAE0]">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <label
                            htmlFor="vs-single-opacity"
                            className="text-[#475569] font-semibold whitespace-nowrap"
                          >
                            Kepekatan:
                          </label>
                          <input
                            id="vs-single-opacity"
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={bgOverlayOpacity}
                            onChange={(e) => setBgOverlayOpacity(Number(e.target.value))}
                            className="flex-1 accent-[#1A7A62] cursor-pointer"
                          />
                          <span className="font-mono text-[11px] font-bold text-[#162A47] min-w-[34px] text-right">
                            {bgOverlayOpacity}%
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {(
                            [
                              { val: 0, label: '0% Bersih' },
                              { val: 35, label: 'Tipis' },
                              { val: 65, label: 'Sedang' },
                              { val: 95, label: 'Pekat' },
                            ] as const
                          ).map((preset) => {
                            const active = bgOverlayOpacity === preset.val;
                            return (
                              <button
                                key={preset.val}
                                type="button"
                                onClick={() => setBgOverlayOpacity(preset.val)}
                                className={`h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F0EAE0]">
                        <span className="text-[#475569] font-semibold">Warna Teks:</span>
                        {(
                          [
                            { id: 'auto', label: 'Auto' },
                            {
                              id: 'brand-primary',
                              label: 'Primer',
                              swatch: brandVisual.primaryColor,
                            },
                            {
                              id: 'brand-secondary',
                              label: 'Sekunder',
                              swatch: brandVisual.secondaryColor,
                            },
                            {
                              id: 'brand-accent',
                              label: 'Aksen',
                              swatch: brandVisual.accentColor,
                            },
                            { id: 'light', label: 'Putih', swatch: '#FFFFFF' },
                            { id: 'dark', label: 'Gelap', swatch: '#162A47' },
                          ] as Array<{ id: VisualTextTone; label: string; swatch?: string }>
                        ).map((tt) => {
                          const active = bgTextTone === tt.id;
                          return (
                            <button
                              key={tt.id}
                              type="button"
                              title={tt.swatch ? `${tt.label} (${tt.swatch})` : tt.label}
                              onClick={() => setBgTextTone(tt.id)}
                              className={`inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-[#162A47] text-white border-[#162A47]'
                                  : 'bg-[#FAF6F0] text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                              }`}
                            >
                              {tt.swatch && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                  style={{ backgroundColor: tt.swatch }}
                                />
                              )}
                              <span>{tt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex items-center p-0.5 bg-white border border-[#DDD4C7] rounded-lg text-[11px] font-semibold"
                    role="group"
                    aria-label="Format file gambar"
                  >
                    <button
                      type="button"
                      onClick={() => setOutputFormat('jpeg')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        outputFormat === 'jpeg'
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      .JPEG
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutputFormat('png')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        outputFormat === 'png'
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      .PNG
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const canvas = canvasRef.current;
                      if (!canvas) {
                        onNotify('Kanvas poster belum siap diaudit.');
                        return;
                      }
                      try {
                        setPosterAuditModalImage(canvas.toDataURL('image/jpeg', 0.86));
                      } catch {
                        onNotify('Tidak dapat membaca kanvas poster saat ini.');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Audit Poster (Silent Selling)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadCanvas(outputFormat)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh {outputFormat === 'png' ? 'PNG' : 'JPEG'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isHosting}
                    onClick={handleSaveStudioCanvas}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50"
                  >
                    {isHosting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Membuat URL...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Simpan &amp; Buat URL Gambar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Canvas Preview */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[290px] bg-white p-2 border border-[#E6DFD5] rounded-xl shadow-xs">
                <div className="relative rounded-lg overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-auto block"
                    aria-label="Pratinjau kartu visual iklan"
                  />

                  {/* Non-destructive IG Reels / TikTok 9:16 Safe-Zone Guide Overlay (preview only — never exported) */}
                  {aspectRatio === '9:16' && showSafeZoneGuide && (
                    <div
                      className="absolute inset-0 pointer-events-none select-none"
                      aria-hidden="true"
                    >
                      {/* Top Header Hazard Zone */}
                      <div
                        className="absolute inset-x-0 top-0 bg-[#DF5B42]/28 border-b border-dashed border-[#DF5B42]/80 flex items-center justify-center"
                        style={{ height: `${REELS_SAFE_ZONE_METRICS.topHazardPct}%` }}
                      >
                        <span className="px-1.5 py-0.5 rounded bg-[#0F172A]/75 text-[9px] font-mono font-semibold text-white">
                          Header &amp; Status Bar
                        </span>
                      </div>

                      {/* Right Action Icons Hazard Zone */}
                      <div
                        className="absolute right-0 bg-[#DF5B42]/24 border-l border-dashed border-[#DF5B42]/80 flex flex-col items-center justify-center gap-2.5"
                        style={{
                          width: `${REELS_SAFE_ZONE_METRICS.rightHazardPct}%`,
                          top: '42%',
                          bottom: `${REELS_SAFE_ZONE_METRICS.bottomHazardPct}%`,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full border border-white/75 bg-[#0F172A]/50" />
                        <span className="w-4 h-4 rounded-full border border-white/75 bg-[#0F172A]/50" />
                        <span className="w-4 h-4 rounded-full border border-white/75 bg-[#0F172A]/50" />
                        <span className="w-3.5 h-3.5 rounded-full border border-white/75 bg-[#0F172A]/50" />
                      </div>

                      {/* Bottom Caption & Audio Hazard Zone */}
                      <div
                        className="absolute inset-x-0 bottom-0 bg-[#DF5B42]/30 border-t border-dashed border-[#DF5B42]/80 flex items-center justify-center"
                        style={{ height: `${REELS_SAFE_ZONE_METRICS.bottomHazardPct}%` }}
                      >
                        <span className="px-1.5 py-0.5 rounded bg-[#0F172A]/75 text-[9px] font-mono font-semibold text-white">
                          Area Caption, Akun &amp; Audio
                        </span>
                      </div>

                      {/* Center Profile-Grid Safe-Zone Box */}
                      <div
                        className="absolute border-2 border-dashed border-[#2DD4BF] rounded-md"
                        style={{
                          top: `${REELS_SAFE_ZONE_METRICS.safeBoxTopPct}%`,
                          bottom: `${REELS_SAFE_ZONE_METRICS.safeBoxBottomPct}%`,
                          left: `${REELS_SAFE_ZONE_METRICS.safeBoxLeftPct}%`,
                          right: `${REELS_SAFE_ZONE_METRICS.safeBoxRightPct}%`,
                        }}
                      >
                        <span className="absolute -top-2.5 left-1.5 px-1.5 py-0.5 rounded bg-[#1A7A62] text-[8px] font-mono font-bold text-white uppercase tracking-wide">
                          Area Aman Cover &amp; Grid Profil
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {aspectRatio === '9:16' && showSafeZoneGuide && (
                <span className="text-[11px] font-medium text-[#1A7A62] mt-1.5 text-center">
                  Garis panduan hanya untuk pratinjau — hasil unduhan &amp; Webhook 100% bersih.
                </span>
              )}
              <span className="font-mono text-[11px] text-[#64748B] mt-2 text-center">
                Output: {RATIO_CONFIG[aspectRatio].hint} {outputFormat === 'png' ? 'PNG' : 'JPEG (Rekomendasi IG)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODE 1B: Multi-Slide Carousel Generator (5–7 Slide Brand Guideline) */}
      {mode === 'carousel' && (() => {
        const selectedSlide = carouselSlides[activeSlideIndex] ?? carouselSlides[0];
        const safeIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
        return (
          <div className="space-y-4">
            {/* Top Controls Bar */}
            <div className="p-2.5 sm:p-3.5 bg-white border border-[#E6DFD5] rounded-xl flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">
                    <span className="sm:hidden">{carouselRatio === '9:16' ? 'Frame:' : 'Slide:'}</span>
                    <span className="hidden sm:inline">
                      {carouselRatio === '9:16' ? 'Jumlah Frame:' : 'Jumlah Slide:'}
                    </span>
                  </span>
                  {[4, 5, 6, 7].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleChangeCarouselCount(cnt)}
                      className={`h-7 px-2.5 text-xs font-bold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        carouselSlides.length === cnt
                          ? 'bg-[#162A47] text-white border-[#162A47]'
                          : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                      }`}
                    >
                      {cnt} {carouselRatio === '9:16' ? 'Frame' : 'Slide'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">
                    Rasio:
                  </span>
                  {(['4:5', '1:1', '9:16'] as ImageAspectRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setCarouselRatio(r);
                        if (r === '9:16') setShowStorySafeZone(true);
                      }}
                      className={`h-7 px-2.5 text-xs font-mono font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        carouselRatio === r
                          ? r === '9:16'
                            ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                            : 'bg-[#1A7A62] text-white border-[#1A7A62]'
                          : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7]'
                      }`}
                    >
                      {r === '9:16' ? '9:16 Story' : r}
                    </button>
                  ))}
                </div>

                {/* 1-Click Feed-to-Story Converter or Restore Previous Carousel Snapshot */}
                {carouselRatio !== '9:16' ? (
                  <button
                    type="button"
                    onClick={handleConvertToIgStorySeries}
                    title="Otomatis ubah naskah & foto konten ini menjadi paket 4 Frame Instagram Story 9:16 siap unduh"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/45 rounded-md whitespace-nowrap transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Turunkan ke Paket IG Story (4 Frame)</span>
                  </button>
                ) : previousNonStorySnapshot ? (
                  <button
                    type="button"
                    onClick={handleRestorePreStorySnapshot}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/35 rounded-md whitespace-nowrap transition-colors"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Kembalikan Draft Carousel</span>
                  </button>
                ) : null}

                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">
                    Gaya:
                  </span>
                  <select
                    aria-label="Layout carousel"
                    value={layoutStyle}
                    onChange={(e) => setLayoutStyle(e.target.value as VisualLayoutStyle)}
                    className="flex-1 sm:flex-initial min-w-0 h-8 sm:h-7 px-2 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-md"
                  >
                    <option value="editorial-card">Editorial Card</option>
                    <option value="minimal-frame">Minimal Frame</option>
                    <option value="bold-split">Bold Split</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                  <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">
                    Font:
                  </span>
                  <select
                    aria-label="Jenis font carousel"
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value as VisualFontStyle)}
                    className="flex-1 sm:flex-initial min-w-0 h-8 sm:h-7 px-2 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-md"
                  >
                    {VISUAL_FONT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.shortLabel}
                      </option>
                    ))}
                  </select>
                  {onUpdateBrandFontStyle && fontStyle !== brandVisual.fontStyle && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBrandFontStyle(fontStyle);
                        onNotify(
                          `Font "${getVisualFontOption(fontStyle).shortLabel}" disimpan sebagai default Brand Brain ${activeBrand.brandName}.`
                        );
                      }}
                      className="h-7 px-2 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/30 rounded-md whitespace-nowrap"
                    >
                      Jadikan Default Brand
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isOptimizingSlides || generatingSubtitleScope !== null}
                  onClick={handleOptimizeCarouselCopyWithAi}
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-60 whitespace-nowrap"
                >
                  {isOptimizingSlides ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Merapikan AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                      <span className="sm:hidden">Optimasi AI</span>
                      <span className="hidden sm:inline">Optimasi Teks Slide AI</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isOptimizingSlides || generatingSubtitleScope !== null}
                  onClick={() => void handleGenerateCarouselSubtitles('all')}
                  title="Lengkapi atau perbarui teks penjelasan di seluruh slide sekaligus sambil mengunci Judul Utama & Foto"
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#14634F] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/35 rounded-lg disabled:opacity-60 whitespace-nowrap"
                >
                  {generatingSubtitleScope === 'all' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62] shrink-0" />
                      <span>Melengkapi...</span>
                    </>
                  ) : (
                    <>
                      {subtitleAiMode === 'research' ? (
                        <Globe className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                      ) : (
                        <Briefcase className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                      )}
                      <span className="sm:hidden">Penjelasan AI</span>
                      <span className="hidden sm:inline">Lengkapi Semua Penjelasan</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setVaultTarget('carousel')}
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Pustaka Foto</span>
                </button>
                <button
                  type="button"
                  disabled={autoMatchingDrive || carouselSlides.length === 0}
                  onClick={handleAutoMatchDrivePhotos}
                  title="Cocokkan foto folder Google Drive brand ini ke semua slide secara otomatis dengan AI"
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {autoMatchingDrive ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>{autoMatchStatus || 'Mencocokkan...'}</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5 text-[#DDD6FE] shrink-0" />
                      <span className="sm:hidden">Auto-Match Drive</span>
                      <span className="hidden sm:inline">AI Auto-Match Drive</span>
                    </>
                  )}
                </button>
                <label className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg cursor-pointer whitespace-nowrap">
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Upload Foto</span>
                  <span className="hidden sm:inline">Upload Banyak Foto</span>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBulkCarouselPhotosUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  disabled={carouselQcLoading || carouselSlides.length === 0}
                  onClick={handleOpenCarouselQcModal}
                  title="Periksa typo teks, kesesuaian foto, komposisi, dan keseimbangan seluruh slide sebelum upload"
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {carouselQcLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Review QC...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                      <span className="sm:hidden">Review QC</span>
                      <span className="hidden sm:inline">Review Carousel (QC)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCarouselSlides((prev) => {
                      const rebuilt = buildCarouselSlidesFromItem(item, activeBrand, carouselSlideCount);
                      return rebuilt.map((s, i) => ({
                        ...s,
                        photoDataUrl: prev[i]?.photoDataUrl,
                        secondaryPhotoDataUrl: prev[i]?.secondaryPhotoDataUrl,
                        speakerName: prev[i]?.speakerName,
                        photoCredit: prev[i]?.photoCredit,
                        photoLayout: prev[i]?.photoLayout,
                        photoOnlyWatermark: prev[i]?.photoOnlyWatermark,
                        photoFocusY: prev[i]?.photoFocusY,
                        textPosition: prev[i]?.textPosition,
                        textAlign: prev[i]?.textAlign,
                        slideBgTone: prev[i]?.slideBgTone,
                        overlayTone: prev[i]?.overlayTone,
                        overlayCustomColor: prev[i]?.overlayCustomColor,
                        overlayIntensity: prev[i]?.overlayIntensity,
                        overlayOpacity: prev[i]?.overlayOpacity,
                        textTone: prev[i]?.textTone,
                        fontScale: prev[i]?.fontScale,
                        customFontScalePercent: prev[i]?.customFontScalePercent,
                        bodyAlign: prev[i]?.bodyAlign,
                        bodyLineSpacing: prev[i]?.bodyLineSpacing,
                        bodyScale: prev[i]?.bodyScale,
                      }));
                    });
                    setActiveSlideIndex(0);
                    onNotify('Teks slide carousel direset dari naskah (foto tetap terjaga).');
                  }}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2.5 text-[11px] sm:text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Reset Teks</span>
                </button>
                <button
                  type="button"
                  disabled={carouselSlides.length >= 10}
                  onClick={() => handleAddContentSlide(safeIdx + 1)}
                  title={`Sisipkan slide baru tepat setelah Slide 0${safeIdx + 1} (menjadi Slide 0${Math.min(carouselSlides.length, safeIdx + 1) + 1})`}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 h-8 px-2.5 text-[11px] sm:text-xs font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/20 sm:border-transparent rounded-lg disabled:opacity-40 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Sisipkan Slide 0{Math.min(carouselSlides.length, safeIdx + 1) + 1}
                  </span>
                </button>
              </div>
            </div>

            {/* Active Slide Layout Bar (Categorized Dropdown + Quick Prev/Next Stepper) directly above Slide Strip */}
            {selectedSlide && (() => {
              const layoutGroups: Array<{
                groupLabel: string;
                shortGroup: string;
                isStory?: boolean;
                options: Array<{ id: CarouselPhotoLayout; label: string }>;
              }> = [
                {
                  groupLabel: 'Tren Modern & Bedah Visual (6 Gaya Baru)',
                  shortGroup: 'Tren Modern',
                  options: [
                    { id: 'magazine-cover', label: 'Magazine Cover (Sampul Majalah)' },
                    { id: 'polaroid-frame', label: 'Polaroid / Film Frame (Analog)' },
                    { id: 'callout-spotlight', label: 'Callout Bedah Visual (Anotasi)' },
                    { id: 'glass-card', label: 'Glass Card (Kartu Kaca Blur)' },
                    { id: 'swiss-grid', label: 'Swiss Editorial Grid (Presisi)' },
                    { id: 'cinema-letterbox', label: 'Cinematic Letterbox (2.35:1)' },
                  ],
                },
                {
                  groupLabel: 'Editorial & Berita (6 Gaya)',
                  shortGroup: 'Editorial',
                  options: [
                    { id: 'editorial-fade', label: 'Editorial Fade Bawah' },
                    { id: 'headline-highlight', label: 'Headline Stabilo' },
                    { id: 'news-card', label: 'Kartu Berita' },
                    { id: 'gallery-frame', label: 'Bingkai Galeri' },
                    { id: 'bright-vignette', label: 'Vignette Cerah' },
                    { id: 'quote-speaker', label: 'Kutipan Narasumber' },
                  ],
                },
                {
                  groupLabel: 'Fokus Foto & Cover Viral (8 Gaya)',
                  shortGroup: 'Fokus Foto',
                  options: [
                    { id: 'viral-hook', label: 'Cover Viral Hook (Kuning-Putih)' },
                    { id: 'split-top', label: 'Split Atas' },
                    { id: 'split-bottom', label: 'Teks Atas · Foto Bawah' },
                    { id: 'split-side', label: 'Split Samping' },
                    { id: 'full-bg', label: 'Latar Penuh' },
                    { id: 'photo-only', label: 'Foto Penuh (Tanpa Teks)' },
                    { id: 'torn-paper', label: 'Sobekan Kertas (2 Foto)' },
                    { id: 'before-after', label: 'Before / After (2 Foto)' },
                  ],
                },
                {
                  groupLabel: 'Data & Kartu Sosial (3 Gaya)',
                  shortGroup: 'Data & Sosial',
                  options: [
                    { id: 'big-stat', label: 'Big Stat (Angka Hero)' },
                    { id: 'social-card', label: 'Social Post / Notes' },
                    { id: 'directory-grid', label: 'Grid Kartu 2×2' },
                  ],
                },
                {
                  groupLabel: 'Template IG Story 9:16 (6 Gaya · Safe-Zone Stiker)',
                  shortGroup: 'IG Story 9:16',
                  isStory: true,
                  options: [
                    { id: 'story-poll-quiz', label: 'Story: Tebak / Poll' },
                    { id: 'story-versus', label: 'Story: Duel 2 Foto (A vs B)' },
                    { id: 'story-teaser-link', label: 'Story: Teaser & Link' },
                    { id: 'story-qa', label: 'Story: Tanya Jawab (Q&A)' },
                    { id: 'story-fact-quote', label: 'Story: Fakta Cepat' },
                    { id: 'story-diary', label: 'Story: Diary / BTS' },
                  ],
                },
              ];

              const activeLayout: CarouselPhotoLayout =
                selectedSlide.photoLayout ?? 'split-top';
              const isStoryLayout = activeLayout.startsWith('story-');

              const feedCycleIds = layoutGroups
                .filter((g) => !g.isStory)
                .flatMap((g) => g.options.map((o) => o.id));
              const storyCycleIds = layoutGroups
                .filter((g) => g.isStory)
                .flatMap((g) => g.options.map((o) => o.id));
              const activePool = isStoryLayout ? storyCycleIds : feedCycleIds;
              const activePoolIdx = Math.max(0, activePool.indexOf(activeLayout));
              const activeGroupMeta =
                layoutGroups.find((g) =>
                  g.options.some((o) => o.id === activeLayout)
                ) ?? layoutGroups[0];

              const activeRoleLabel =
                selectedSlide.role === 'cover'
                  ? 'Cover'
                  : selectedSlide.role === 'cta'
                  ? 'CTA'
                  : `Poin ${safeIdx}`;

              const applySlideLayout = (nextLayout: CarouselPhotoLayout) => {
                handleUpdateCarouselSlide(safeIdx, { photoLayout: nextLayout });
                if (nextLayout.startsWith('story-') && carouselRatio !== '9:16') {
                  setCarouselRatio('9:16');
                  setShowStorySafeZone(true);
                }
              };

              const stepSlideLayout = (delta: -1 | 1) => {
                const nextIdx =
                  (activePoolIdx + delta + activePool.length) % activePool.length;
                applySlideLayout(activePool[nextIdx]);
              };

              return (
                <div className="p-2.5 sm:px-3.5 sm:py-2.5 bg-white border border-[#E6DFD5] rounded-xl shadow-2xs space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3">
                    <div className="flex items-center justify-between md:justify-start gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <label
                          htmlFor="car-layout-select"
                          className="text-xs font-bold text-[#162A47] whitespace-nowrap"
                        >
                          Gaya Slide 0{safeIdx + 1}{' '}
                          <span className="font-semibold text-[#64748B]">({activeRoleLabel})</span>
                        </label>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums font-semibold border whitespace-nowrap ${
                            isStoryLayout
                              ? 'bg-[#FFF7ED] text-[#9A3412] border-[#E87D1E]/40'
                              : 'bg-[#FAF6F0] text-[#162A47] border-[#E6DFD5]'
                          }`}
                        >
                          {activePoolIdx + 1}/{activePool.length}
                          <span className="hidden sm:inline"> · {activeGroupMeta.shortGroup}</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAutoVarySlidePhotoLayouts}
                        className="md:hidden inline-flex items-center justify-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/45 rounded-md transition-colors whitespace-nowrap shrink-0"
                        title="Terapkan ritme gaya layout berbeda secara otomatis dari Cover sampai CTA"
                      >
                        <Sparkles className="w-3 h-3 text-[#E87D1E] shrink-0" />
                        <span>Variasi Semua</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-1 min-w-0 md:max-w-md">
                      <button
                        type="button"
                        onClick={() => stepSlideLayout(-1)}
                        title={
                          isStoryLayout
                            ? 'Gaya IG Story sebelumnya'
                            : 'Gaya Feed / Carousel sebelumnya'
                        }
                        aria-label="Gaya layout sebelumnya"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] shrink-0 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <select
                        id="car-layout-select"
                        value={activeLayout}
                        onChange={(e) =>
                          applySlideLayout(e.target.value as CarouselPhotoLayout)
                        }
                        className={`flex-1 min-w-0 h-9 px-3 text-xs font-semibold rounded-lg border focus:outline-none transition-colors cursor-pointer ${
                          isStoryLayout
                            ? 'bg-[#FFF9F2] text-[#9A3412] border-[#E87D1E]/55 focus:border-[#E87D1E]'
                            : 'bg-white text-[#162A47] border-[#DDD4C7] focus:border-[#1A7A62]'
                        }`}
                      >
                        {layoutGroups.map((group) => (
                          <optgroup key={group.groupLabel} label={group.groupLabel}>
                            {group.options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => stepSlideLayout(1)}
                        title={
                          isStoryLayout
                            ? 'Gaya IG Story berikutnya'
                            : 'Gaya Feed / Carousel berikutnya'
                        }
                        aria-label="Gaya layout berikutnya"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] shrink-0 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleAutoVarySlidePhotoLayouts}
                      className="hidden md:inline-flex md:ml-auto items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/45 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      title="Terapkan ritme gaya layout berbeda secara otomatis dari Cover sampai CTA"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                      <span>Variasi Gaya Otomatis</span>
                    </button>
                  </div>

                  {isStoryLayout && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9A3412]">
                      <Smartphone className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                      <span>
                        Mode <strong>IG Story 9:16 Safe-Zone</strong> aktif — klik ◀ / ▶ untuk gonta-ganti 6 gaya Story.
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Horizontal Slide Thumbnail Strip (Supports Drag & Drop + 1-Tap Left/Right Reorder) */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px] text-[#64748B]">
                <span>
                  Seret kartu slide atau klik tombol ◀ / ▶ untuk memindah urutan slide.
                </span>
                <span className="font-mono text-[10px] text-[#162A47]/70">
                  {carouselSlides.length} / 10 slide
                </span>
              </div>
              <div className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-2 snap-x">
                {carouselSlides.map((slide, idx) => {
                  const isSelected = idx === safeIdx;
                  const isDragging = draggingSlideIdx === idx;
                  const isDragTarget =
                    dragOverSlideIdx === idx &&
                    draggingSlideIdx !== null &&
                    draggingSlideIdx !== idx;
                  const previewSrc = carouselPreviewUrls[idx];
                  const roleLabel =
                    slide.role === 'cover'
                      ? 'Cover'
                      : slide.role === 'cta'
                      ? 'CTA'
                      : `Poin ${idx}`;
                  return (
                    <div
                      key={slide.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingSlideIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSlideIdx !== idx) setDragOverSlideIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverSlideIdx === idx) setDragOverSlideIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const fromRaw = e.dataTransfer.getData('text/plain');
                        const fromIdx =
                          draggingSlideIdx !== null
                            ? draggingSlideIdx
                            : Number.isFinite(Number(fromRaw))
                              ? Number(fromRaw)
                              : -1;
                        setDraggingSlideIdx(null);
                        setDragOverSlideIdx(null);
                        if (fromIdx >= 0 && fromIdx !== idx) {
                          handleMoveCarouselSlide(fromIdx, idx);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggingSlideIdx(null);
                        setDragOverSlideIdx(null);
                      }}
                      onClick={() => setActiveSlideIndex(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveSlideIndex(idx);
                        }
                      }}
                      className={`group shrink-0 snap-start w-[128px] sm:w-36 text-left rounded-xl p-1.5 border-2 transition-all bg-white cursor-pointer select-none ${
                        isDragTarget
                          ? 'border-[#1A7A62] ring-2 ring-[#1A7A62]/30 scale-[1.02]'
                          : isSelected
                            ? 'border-[#E87D1E] shadow-sm'
                            : 'border-[#E6DFD5] hover:border-[#162A47]/40'
                      } ${isDragging ? 'opacity-45 scale-95' : ''}`}
                    >
                      <div className="flex items-center justify-between px-0.5 pb-1 text-[11px]">
                        <span className="font-mono font-bold text-[#162A47] inline-flex items-center gap-0.5">
                          <GripVertical
                            className="w-3 h-3 text-[#94A3B8] shrink-0 cursor-grab"
                            aria-hidden="true"
                          />
                          <span>
                            {String(idx + 1).padStart(2, '0')}·{roleLabel}
                          </span>
                          {slide.preservedSavedImageUrl ? (
                            <Check className="w-3 h-3 text-[#1A7A62]" aria-label="Hasil simpan terakhir" />
                          ) : (
                            slide.photoDataUrl && (
                              <Camera className="w-3 h-3 text-[#1A7A62]" aria-label="Ada foto" />
                            )
                          )}
                        </span>
                        {isSelected ? (
                          <span className="text-[10px] font-bold text-[#E87D1E]">Edit</span>
                        ) : slide.preservedSavedImageUrl ? (
                          <span className="text-[9px] font-semibold text-[#1A7A62]">Simpan</span>
                        ) : null}
                      </div>
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={`Slide ${idx + 1}: ${slide.headline}`}
                          draggable={false}
                          className="w-full h-auto rounded-lg block border border-[#E6DFD5] pointer-events-none"
                        />
                      ) : (
                        <div className="w-full aspect-[4/5] rounded-lg bg-[#FAF6F0] flex items-center justify-center text-xs text-[#64748B]">
                          Memuat...
                        </div>
                      )}
                      {/* 1-Tap Reorder Controls (Works on Desktop & Mobile Touch) */}
                      <div className="flex items-center justify-between gap-1 pt-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveCarouselSlide(idx, idx - 1);
                          }}
                          title={`Geser Slide ${String(idx + 1).padStart(2, '0')} ke kiri (menjadi Slide ${String(idx).padStart(2, '0')})`}
                          aria-label={`Geser Slide ${String(idx + 1).padStart(2, '0')} ke kiri`}
                          className="flex-1 inline-flex items-center justify-center h-6 text-[10px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#E6DFD5] rounded-md disabled:opacity-30 transition-colors"
                        >
                          <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === carouselSlides.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveCarouselSlide(idx, idx + 1);
                          }}
                          title={`Geser Slide ${String(idx + 1).padStart(2, '0')} ke kanan (menjadi Slide ${String(idx + 2).padStart(2, '0')})`}
                          aria-label={`Geser Slide ${String(idx + 1).padStart(2, '0')} ke kanan`}
                          className="flex-1 inline-flex items-center justify-center h-6 text-[10px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#E6DFD5] rounded-md disabled:opacity-30 transition-colors"
                        >
                          <ChevronRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Export, QR & Save Toolbar directly beneath the Slide Strip */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 p-2.5 sm:p-3 bg-white border border-[#E6DFD5] rounded-xl shadow-2xs">
              <button
                type="button"
                onClick={() => handleDownloadCarouselSlide(safeIdx)}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh Slide 0{safeIdx + 1}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadAllCarouselSlides}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Unduh Semua ({carouselSlides.length})</span>
                <span className="hidden sm:inline">Unduh Semua ({carouselSlides.length} JPEG)</span>
              </button>
              {onOpenMobileHandoff && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMobileHandoff({
                      hasUnsavedVisualChanges:
                        dirtyCarouselSlideCount > 0 ||
                        !item.carouselImageUrls ||
                        item.carouselImageUrls.length === 0,
                      onSyncVisualsToCloud: handleSaveCarouselToQueue,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#5B21B6] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg whitespace-nowrap cursor-pointer transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                  <span>Buka di HP (QR)</span>
                </button>
              )}

              <button
                type="button"
                disabled={carouselQcLoading || carouselSlides.length === 0}
                onClick={handleOpenCarouselQcModal}
                title="Cek typo, kesesuaian foto, komposisi & keseimbangan semua slide sebelum simpan/jadwalkan"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#0F766E] bg-[#F0FDF9] hover:bg-[#CCFBF1] border border-[#99F6E4] rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer transition-colors"
              >
                {carouselQcLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Memeriksa...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                    <span className="sm:hidden">Review QC</span>
                    <span className="hidden sm:inline">Review Carousel (QC)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={Boolean(carouselUploadProgress)}
                onClick={handleSaveCarouselToQueue}
                className="col-span-2 sm:col-span-1 sm:ml-auto inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60 whitespace-nowrap transition-colors"
              >
                {carouselUploadProgress ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="sm:hidden">
                      Simpan {carouselUploadProgress.done}/{carouselUploadProgress.total}...
                    </span>
                    <span className="hidden sm:inline">
                      Menyimpan {carouselUploadProgress.done}/{carouselUploadProgress.total} slide...
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">
                      {item.carouselImageUrls &&
                      item.carouselImageUrls.length > 1 &&
                      dirtyCarouselSlideCount > 0 &&
                      dirtyCarouselSlideCount < carouselSlides.length
                        ? `Simpan ${dirtyCarouselSlideCount} Slide`
                        : 'Simpan ke Queue'}
                    </span>
                    <span className="hidden sm:inline">
                      {item.carouselImageUrls &&
                      item.carouselImageUrls.length > 1 &&
                      dirtyCarouselSlideCount > 0 &&
                      dirtyCarouselSlideCount < carouselSlides.length
                        ? `Simpan ${dirtyCarouselSlideCount} Slide Berubah ke Queue`
                        : 'Simpan Cover & Semua Slide ke Queue'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Selected Slide Editor + Large Preview */}
            {selectedSlide && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
                <div className="order-2 lg:order-1 lg:col-span-6 p-2.5 sm:p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#162A47]">
                      Edit Slide {String(safeIdx + 1).padStart(2, '0')} dari{' '}
                      {String(carouselSlides.length).padStart(2, '0')} (
                      {selectedSlide.role === 'cover'
                        ? 'Cover Pembuka'
                        : selectedSlide.role === 'cta'
                        ? 'Slide Penutup / CTA'
                        : 'Slide Isi'}
                      )
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex items-center gap-1 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg p-0.5">
                        <button
                          type="button"
                          disabled={safeIdx === 0}
                          onClick={() => handleMoveCarouselSlide(safeIdx, safeIdx - 1)}
                          title="Pindahkan slide ini ke posisi sebelumnya"
                          className="inline-flex items-center gap-0.5 h-6 px-1.5 text-[10px] font-semibold text-[#162A47] hover:bg-white rounded disabled:opacity-35 transition-colors"
                        >
                          <ChevronLeft className="w-3 h-3" />
                          <span>Geser Kiri</span>
                        </button>
                        <button
                          type="button"
                          disabled={safeIdx >= carouselSlides.length - 1}
                          onClick={() => handleMoveCarouselSlide(safeIdx, safeIdx + 1)}
                          title="Pindahkan slide ini ke posisi berikutnya"
                          className="inline-flex items-center gap-0.5 h-6 px-1.5 text-[10px] font-semibold text-[#162A47] hover:bg-white rounded disabled:opacity-35 transition-colors"
                        >
                          <span>Geser Kanan</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                      {carouselSlides.length < 10 && (
                        <button
                          type="button"
                          onClick={() => handleAddContentSlide(safeIdx + 1)}
                          title={`Sisipkan slide baru setelah Slide ${String(safeIdx + 1).padStart(2, '0')}`}
                          className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-lg transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Sisipkan Setelah Ini</span>
                        </button>
                      )}
                      {!selectedSlide.preservedSavedImageUrl &&
                        isSafeImageSrc(item.carouselImageUrls?.[safeIdx]) && (
                          <button
                            type="button"
                            onClick={() => {
                              const savedUrl = item.carouselImageUrls?.[safeIdx];
                              if (!savedUrl) return;
                              handleUpdateCarouselSlide(safeIdx, {
                                preservedSavedImageUrl: savedUrl,
                              });
                              onNotify(
                                `Slide ${String(safeIdx + 1).padStart(2, '0')} dikembalikan ke gambar hasil simpan terakhir.`
                              );
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A7A62] hover:underline"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>Kembalikan Gambar Tersimpan</span>
                          </button>
                        )}
                      {carouselSlides.length > 3 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCarouselSlide(safeIdx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#DF5B42] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Slide</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {selectedSlide.preservedSavedImageUrl && (
                    <div className="p-3 bg-[#EEF7F4] border border-[#1A7A62]/35 rounded-lg space-y-2.5">
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-[#14634F]">
                            Slide 0{safeIdx + 1} Memakai Hasil Simpan Terakhir (Aman Tidak Tertimpa)
                          </div>
                          <p className="text-[11px] text-[#334155] leading-relaxed">
                            Foto &amp; desain slide ini tetap dipertahankan utuh saat Anda menyimpan. Jika hanya ingin mengubah slide lain, biarkan slide ini apa adanya — atau pilih aksi di bawah khusus untuk Slide 0{safeIdx + 1}:
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateCarouselSlide(safeIdx, {
                              preservedSavedImageUrl: undefined,
                            });
                            onNotify(
                              `Slide 0${safeIdx + 1} dibuka untuk edit ulang teks & foto di kanvas (slide lainnya tetap utuh).`
                            );
                          }}
                          className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>Edit Ulang Slide 0{safeIdx + 1} di Kanvas</span>
                        </button>
                        <label className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-semibold text-[#14634F] bg-white hover:bg-[#E1F2EC] border border-[#1A7A62]/40 rounded-md cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Ganti Gambar Jadi (PNG/JPG)</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => handleReplaceSlideReadyImage(safeIdx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Per-Slide Real Photography Controls */}
                  <div className="p-2.5 sm:p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                        <Camera className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                        <span>Foto Aset Slide 0{safeIdx + 1} (Mengajar / Produksi / BTS)</span>
                      </div>
                      <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
                        <label className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer whitespace-nowrap">
                          <Upload className="w-3 h-3 shrink-0" />
                          <span>
                            {selectedSlide.photoLayout === 'before-after'
                              ? selectedSlide.photoDataUrl
                                ? 'Ganti Foto 1 (Before)'
                                : '+ Foto 1 (Before)'
                              : selectedSlide.photoDataUrl
                                ? 'Ganti Foto'
                                : '+ Upload Foto'}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => handleSingleSlidePhotoUpload(safeIdx, e)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setVaultTarget('carousel')}
                          className="inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[#1A7A62] bg-white hover:bg-[#E6F4F0] border border-[#1A7A62]/40 rounded-md whitespace-nowrap shrink-0"
                        >
                          <FolderOpen className="w-3 h-3 shrink-0" />
                          <span>Dari Pustaka</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPromptDirectorTarget('carousel')}
                          className="inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/45 rounded-md whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="w-3 h-3 text-[#E87D1E] shrink-0" />
                          <span>Prompt Foto AI</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoToVideoTarget('carousel')}
                          className="inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[#162A47] bg-[#F2EAE0] hover:bg-[#E7DCCC] border border-[#162A47]/25 rounded-md whitespace-nowrap shrink-0"
                        >
                          <Film className="w-3 h-3 text-[#1A7A62] shrink-0" />
                          <span>Foto → Video Flow</span>
                        </button>
                        <a
                          href={canvaTargetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            handleCopyCanvaBrief({
                              ratio: carouselRatio,
                              contextLabel: `Slide 0${safeIdx + 1} (${selectedSlide.role === 'cover' ? 'Cover' : selectedSlide.role === 'cta' ? 'CTA' : 'Isi'})`,
                              kicker: selectedSlide.kicker,
                              headlineText: selectedSlide.headline,
                              bodyText: selectedSlide.body,
                            })
                          }
                          title={
                            brandVisual.canvaWorkspaceUrl
                              ? 'Buka folder/template Canva brand ini di tab baru + salin teks slide & kode warna otomatis'
                              : 'Buka Canva di tab baru + salin teks slide, ukuran kanvas & kode warna brand otomatis'
                          }
                          className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[#5B21B6] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#C4B5FD] rounded-md whitespace-nowrap shrink-0 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3 text-[#7C3AED] shrink-0" />
                          <span>Buat di Canva</span>
                        </a>
                        {selectedSlide.photoDataUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApplyPhotoToAllSlides(selectedSlide)}
                              className="inline-flex items-center justify-center h-8 sm:h-7 px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md whitespace-nowrap"
                            >
                              Pakai di Semua Slide
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCarouselSlide(safeIdx, { photoDataUrl: undefined })
                              }
                              className="inline-flex items-center justify-center h-8 sm:h-7 px-2 text-[11px] sm:text-xs font-semibold text-[#DF5B42] bg-white sm:bg-transparent border border-[#DF5B42]/30 sm:border-transparent rounded-md hover:underline whitespace-nowrap"
                            >
                              Hapus Foto
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Contextual Per-Slide Photo & Layout Details */}
                    <div className="space-y-2.5 pt-2 border-t border-[#E6DFD5] text-xs">
                      <div className="space-y-2">

                        {!selectedSlide.photoDataUrl && (
                          <p className="text-[11px] text-[#64748B]">
                            Mode <strong>Tanpa Foto</strong> aktif — setiap gaya otomatis memakai latar tekstur/warna Brand Brain. Unggah foto kapan saja untuk langsung mengisi slot visualnya.
                          </p>
                        )}

                        {selectedSlide.photoDataUrl && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[#475569] font-semibold">Fokus Crop:</span>
                            {[
                              { val: 15, label: 'Atas' },
                              { val: 45, label: 'Tengah' },
                              { val: 82, label: 'Bawah' },
                            ].map((pos) => {
                              const currentFocus = selectedSlide.photoFocusY ?? 35;
                              const active = Math.abs(currentFocus - pos.val) <= 18;
                              return (
                                <button
                                  key={pos.label}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, { photoFocusY: pos.val })
                                  }
                                  className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                    active
                                      ? 'bg-[#162A47] text-white border-[#162A47]'
                                      : 'bg-white text-[#475569] border-[#DDD4C7] hover:bg-[#F5EFE6]'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Contextual Controls for Kutipan Narasumber (quote-speaker) */}
                      {selectedSlide.photoLayout === 'quote-speaker' && (
                        <div className="p-2.5 bg-white border border-[#1A7A62]/30 rounded-lg space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Pengaturan Kutipan Narasumber (Kanan Bawah &amp; Atribusi)
                            </span>
                            <div className="flex items-center gap-1.5">
                              <label className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md cursor-pointer">
                                <Upload className="w-3 h-3" />
                                <span>
                                  {selectedSlide.secondaryPhotoDataUrl
                                    ? 'Ganti Foto Narasumber'
                                    : '+ Foto Narasumber (PNG/Cutout)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(e) => handleSecondarySlidePhotoUpload(safeIdx, e, true)}
                                  className="hidden"
                                />
                              </label>
                              {selectedSlide.secondaryPhotoDataUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      secondaryPhotoDataUrl: undefined,
                                    })
                                  }
                                  className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                                >
                                  Hapus Potret
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor="car-speaker-name"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Nama Narasumber (Miring Tebal)
                              </label>
                              <input
                                id="car-speaker-name"
                                type="text"
                                value={selectedSlide.speakerName ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    speakerName: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Faizah Tri R."
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="car-photo-credit"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Sumber Foto (Opsional)
                              </label>
                              <input
                                id="car-photo-credit"
                                type="text"
                                value={selectedSlide.photoCredit ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    photoCredit: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Image source : Faizah Tri R."
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Tips: Upload <strong>PNG transparan</strong> agar potret narasumber menyatu mulus, dan gunakan <code className="font-mono bg-[#FAF6F0] px-1 rounded">**kata tebal**</code> di isi slide untuk menyorot kata kunci kutipan.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Headline Stabilo & Editorial Fade Bawah */}
                      {(selectedSlide.photoLayout === 'headline-highlight' ||
                        selectedSlide.photoLayout === 'editorial-fade') && (
                        <div className="p-2.5 bg-white border border-[#1A7A62]/30 rounded-lg space-y-2">
                          <span className="block text-[11px] font-bold text-[#162A47]">
                            {selectedSlide.photoLayout === 'headline-highlight'
                              ? 'Pengaturan Headline Stabilo (Editorial Foto Penuh)'
                              : 'Pengaturan Editorial Fade Bawah (Teks Atas + Foto Pudar Halus)'}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {selectedSlide.photoLayout === 'editorial-fade' && (
                              <div>
                                <label
                                  htmlFor="car-editorial-rubric"
                                  className="block text-[11px] font-semibold text-[#475569] mb-1"
                                >
                                  Penulis / Nama Rubrik (Kanan Atas)
                                </label>
                                <input
                                  id="car-editorial-rubric"
                                  type="text"
                                  value={selectedSlide.speakerName ?? ''}
                                  onChange={(e) =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      speakerName: e.target.value,
                                    })
                                  }
                                  placeholder="Contoh: Andai Saja / Penulis: Tim Redaksi"
                                  className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                                />
                              </div>
                            )}
                            <div>
                              <label
                                htmlFor="car-editorial-credit"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                {selectedSlide.photoLayout === 'headline-highlight'
                                  ? 'Sumber / Sub-Label Bawah (Opsional)'
                                  : 'Kredit Foto (Kiri Bawah)'}
                              </label>
                              <input
                                id="car-editorial-credit"
                                type="text"
                                value={selectedSlide.photoCredit ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    photoCredit: e.target.value,
                                  })
                                }
                                placeholder={
                                  selectedSlide.photoLayout === 'headline-highlight'
                                    ? 'Contoh: UN Tourism / Riset Internal'
                                    : 'Contoh: Visual: Dokumentasi Brand'
                                }
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Tips: Pakai{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">**frase kunci**</code>{' '}
                            di Headline untuk mengatur kata yang diberi{' '}
                            {selectedSlide.photoLayout === 'headline-highlight'
                              ? 'blok stabilo warna Brand'
                              : 'warna aksen Brand'}{' '}
                            secara manual (kosongkan tanda untuk otomatis).
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Cover Viral Hook (viral-hook) */}
                      {selectedSlide.photoLayout === 'viral-hook' && (
                        <div className="p-2.5 bg-white border border-[#EAB308]/45 rounded-lg space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Cover Viral Hook (Kuning-Putih · Feed, Carousel, &amp; TikTok)
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                              {(
                                [
                                  { id: 'auto', label: 'Auto' },
                                  { id: 'brand-accent', label: 'Kuning → Putih' },
                                  { id: 'light', label: 'Putih → Kuning' },
                                ] as Array<{ id: VisualTextTone; label: string }>
                              ).map((ord) => {
                                const curTone = selectedSlide.textTone ?? 'auto';
                                const active =
                                  ord.id === 'auto'
                                    ? curTone === 'auto' || curTone === 'dark'
                                    : ord.id === 'brand-accent'
                                      ? curTone === 'brand-accent' ||
                                        curTone === 'brand-primary' ||
                                        curTone === 'brand-secondary'
                                      : curTone === 'light';
                                return (
                                  <button
                                    key={ord.id}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateCarouselSlide(safeIdx, { textTone: ord.id })
                                    }
                                    className={`h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                      active
                                        ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                        : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                    }`}
                                  >
                                    {ord.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div>
                            <label
                              htmlFor="car-viral-credit"
                              className="block text-[11px] font-semibold text-[#475569] mb-1"
                            >
                              Watermark / Kredit Halus Bawah (Opsional)
                            </label>
                            <input
                              id="car-viral-credit"
                              type="text"
                              value={selectedSlide.photoCredit ?? ''}
                              onChange={(e) =>
                                handleUpdateCarouselSlide(safeIdx, {
                                  photoCredit: e.target.value,
                                })
                              }
                              placeholder="Kosongkan untuk tampilan foto bersih 100% tanpa teks tambahan"
                              className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                            />
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Tulis baris atas di <strong>Headline</strong> &amp; baris bawah di <strong>Isi Slide</strong> (atau pakai{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">**kata kuning**</code> / tanda{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">|</code>). Pilih <strong>Posisi Teks: Bawah</strong> untuk gaya potret dengan gradasi bawah halus.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Sobekan Kertas (torn-paper) */}
                      {selectedSlide.photoLayout === 'torn-paper' && (
                        <div className="p-2.5 bg-white border border-[#E87D1E]/35 rounded-lg space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Pengaturan Sobekan Kertas (2 Foto Berbeda &amp; Posisi Sobekan)
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <label className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer">
                                <Upload className="w-3 h-3" />
                                <span>
                                  {selectedSlide.secondaryPhotoDataUrl
                                    ? 'Ganti Foto 2 (Bawah)'
                                    : '+ Upload Foto 2 (Bawah)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(e) => handleSecondarySlidePhotoUpload(safeIdx, e, false)}
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setVaultTarget('carousel-secondary')}
                                className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md"
                              >
                                <FolderOpen className="w-3 h-3" />
                                <span>Pustaka Foto 2</span>
                              </button>
                              {selectedSlide.secondaryPhotoDataUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      secondaryPhotoDataUrl: undefined,
                                    })
                                  }
                                  className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                                >
                                  Hapus Foto 2
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F0EAE0]">
                            <span className="text-[11px] font-semibold text-[#475569]">
                              Posisi Sobekan Kertas:
                            </span>
                            {(
                              [
                                { id: 'top', label: 'Atas' },
                                { id: 'center', label: 'Tengah' },
                                { id: 'bottom', label: 'Bawah' },
                              ] as Array<{ id: TornPaperPosition; label: string }>
                            ).map((pos) => {
                              const active = (selectedSlide.tornPosition ?? 'center') === pos.id;
                              return (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, { tornPosition: pos.id })
                                  }
                                  className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                    active
                                      ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                                      : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor="car-torn-closer"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Kalimat Penutup / CTA Miring (Opsional)
                              </label>
                              <input
                                id="car-torn-closer"
                                type="text"
                                value={selectedSlide.speakerName ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    speakerName: e.target.value,
                                  })
                                }
                                placeholder="Contoh: jadi...yuk berkunjung kesini"
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="car-torn-credit"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Kredit Foto (Kanan Bawah)
                              </label>
                              <input
                                id="car-torn-credit"
                                type="text"
                                value={selectedSlide.photoCredit ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    photoCredit: e.target.value,
                                  })
                                }
                                placeholder="Contoh: foto : obeecreatives"
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Foto Utama tampil di <strong>atas sobekan</strong> dan Foto 2 tampil di{' '}
                            <strong>bawah sobekan</strong> (tanpa menduplikasi foto). Jika salah satu
                            slot belum diisi, tampil latar tekstur Brand. Pakai{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">**tebal**</code>{' '}
                            dan{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">*miring*</code> di
                            isi slide.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Grid Kartu 2x2 (directory-grid) */}
                      {selectedSlide.photoLayout === 'directory-grid' && (
                        <div className="p-2.5 bg-white border border-[#162A47]/20 rounded-lg space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Panduan Grid Kartu 2×2 (Otomatis dari Isi Slide)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCarouselSlide(safeIdx, {
                                  headline:
                                    selectedSlide.headline.trim() ||
                                    `Berikut beberapa **anggota unggulan** *${activeBrand.brandName}*`,
                                  body: [
                                    'Kembang Tanjung | @kembang_tanjung',
                                    'Redsoga Ecoprint | @redsoga_ecoprint',
                                    'Kriya Batu | @kriyabatu',
                                    'Galeri Nusantara | @galerinusantara',
                                  ].join('\n'),
                                })
                              }
                              className="h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#EEF7F4] hover:bg-[#DCF0E9] border border-[#1A7A62]/30 rounded-md whitespace-nowrap"
                            >
                              Isi Format 4 Kartu
                            </button>
                          </div>
                          <p className="text-[11px] text-[#64748B] leading-relaxed">
                            Tulis 2–4 item <strong>per baris</strong> di kolom Isi Slide dengan format <code className="font-mono bg-[#FAF6F0] px-1 rounded">Nama Usaha | @instagram</code> (atau <code className="font-mono bg-[#FAF6F0] px-1 rounded">Judul - Keterangan</code>). Di Judul Utama, gunakan <code className="font-mono bg-[#FAF6F0] px-1 rounded">**tebal**</code> &amp; <code className="font-mono bg-[#FAF6F0] px-1 rounded">*miring emas*</code>.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Before / After (2 Foto) */}
                      {selectedSlide.photoLayout === 'before-after' && (
                        <div className="p-2.5 bg-white border border-[#1A7A62]/35 rounded-lg space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Pengaturan Before / After (2 Foto Berbeda &amp; Arah Belah)
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <label className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer">
                                <Upload className="w-3 h-3" />
                                <span>
                                  {selectedSlide.secondaryPhotoDataUrl
                                    ? 'Ganti Foto 2 (After)'
                                    : '+ Upload Foto 2 (After)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(e) => handleSecondarySlidePhotoUpload(safeIdx, e, false)}
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setVaultTarget('carousel-secondary')}
                                className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md"
                              >
                                <FolderOpen className="w-3 h-3" />
                                <span>Pustaka Foto 2</span>
                              </button>
                              {selectedSlide.secondaryPhotoDataUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      secondaryPhotoDataUrl: undefined,
                                    })
                                  }
                                  className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                                >
                                  Hapus Foto 2
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F0EAE0]">
                            <span className="text-[11px] font-semibold text-[#475569]">
                              Arah Belah:
                            </span>
                            {(
                              [
                                { id: 'horizontal', label: 'Kiri – Kanan' },
                                { id: 'vertical', label: 'Atas – Bawah' },
                              ] as Array<{ id: BeforeAfterSplitDirection; label: string }>
                            ).map((dir) => {
                              const active = (selectedSlide.splitDirection ?? 'horizontal') === dir.id;
                              return (
                                <button
                                  key={dir.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateCarouselSlide(safeIdx, { splitDirection: dir.id })
                                  }
                                  className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                    active
                                      ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                      : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                  }`}
                                >
                                  {dir.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor="car-ba-before"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Label Foto 1 (Default: BEFORE)
                              </label>
                              <input
                                id="car-ba-before"
                                type="text"
                                value={selectedSlide.beforeLabel ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    beforeLabel: e.target.value,
                                  })
                                }
                                placeholder="BEFORE / CARA LAMA / MENTAH"
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="car-ba-after"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Label Foto 2 (Default: AFTER)
                              </label>
                              <input
                                id="car-ba-after"
                                type="text"
                                value={selectedSlide.afterLabel ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    afterLabel: e.target.value,
                                  })
                                }
                                placeholder="AFTER / CARA BARU / HASIL"
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Foto Utama tampil di slot <strong>Before</strong> dan Foto 2 tampil di slot{' '}
                            <strong>After</strong> dengan pembatas <strong>VS</strong>. Pakai Posisi Teks
                            (Atas / Tengah / Bawah) &amp; Kepekatan Gradasi untuk menata judul agar tidak
                            menutupi subjek utama.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Social Post / Notes Card (social-card) */}
                      {selectedSlide.photoLayout === 'social-card' && (
                        <div className="p-2.5 bg-white border border-[#162A47]/20 rounded-lg space-y-2">
                          <span className="block text-[11px] font-bold text-[#162A47]">
                            Pengaturan Social Post / Notes (Organik ala Threads · X · Notes)
                          </span>
                          <div>
                            <label
                              htmlFor="car-social-footnote"
                              className="block text-[11px] font-semibold text-[#475569] mb-1"
                            >
                              Catatan Bawah Kartu (Opsional)
                            </label>
                            <input
                              id="car-social-footnote"
                              type="text"
                              value={selectedSlide.photoCredit ?? ''}
                              onChange={(e) =>
                                handleUpdateCarouselSlide(safeIdx, {
                                  photoCredit: e.target.value,
                                })
                              }
                              placeholder="Contoh: Simpan & bagikan ke tim kamu"
                              className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                            />
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Tips: Pakai{' '}
                            <code className="font-mono bg-[#FAF6F0] px-1 rounded">**kata aksen**</code> di
                            Judul Utama untuk menyorot frase kunci. Jika foto diunggah, foto tampil sebagai
                            lampiran sudut bulat rapi di dalam kartu.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for Big Stat / Angka Hero (big-stat) */}
                      {selectedSlide.photoLayout === 'big-stat' && (
                        <div className="p-2.5 bg-white border border-[#E87D1E]/35 rounded-lg space-y-2">
                          <span className="block text-[11px] font-bold text-[#162A47]">
                            Pengaturan Big Stat / Angka Hero (Fokus Data &amp; Bukti)
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor="car-bigstat-value"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Angka / Metrik Utama (Opsional)
                              </label>
                              <input
                                id="car-bigstat-value"
                                type="text"
                                value={selectedSlide.statValue ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    statValue: e.target.value,
                                  })
                                }
                                placeholder="Contoh: 87%, 3×, Rp 0, 5 Detik"
                                className="w-full h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="car-bigstat-source"
                                className="block text-[11px] font-semibold text-[#475569] mb-1"
                              >
                                Sumber Data / Kredit (Opsional)
                              </label>
                              <input
                                id="car-bigstat-source"
                                type="text"
                                value={selectedSlide.photoCredit ?? ''}
                                onChange={(e) =>
                                  handleUpdateCarouselSlide(safeIdx, {
                                    photoCredit: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Sumber: Riset Internal 2026"
                                className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Kosongkan kolom Angka Utama untuk mendeteksi angka secara otomatis dari Headline
                            (misal <strong>73%</strong> atau <strong>3x</strong>). Upload foto opsional
                            sebagai latar sinematik di balik angka.
                          </p>
                        </div>
                      )}

                      {/* Contextual Controls for IG Story Templates */}
                      {selectedSlide.photoLayout === 'callout-spotlight' && (
                        <div className="p-2.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-[11px] text-[#9A3412] leading-relaxed">
                          <strong>Tips Callout Bedah Visual:</strong> Tulis 2–3 poin singkat di kolom <em>Isi / Body</em> (pisahkan dengan baris baru atau tanda <code>·</code>), misalnya: <code>Arah cahaya samping</code>, <code>Hierarki nama produk</code>, <code>Kontras warna rak</code> — otomatis jadi pin anotasi di atas foto.
                        </div>
                      )}

                      {isIgStoryPhotoLayout(selectedSlide.photoLayout) && (
                        <div className="p-2.5 bg-[#FFF9F2] border border-[#E87D1E]/35 rounded-lg space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#9A3412]">
                              Pengaturan Frame IG Story (9:16 · Zona Stiker Native)
                            </span>
                            <span className="text-[10px] font-mono font-semibold text-[#1A7A62] bg-white px-2 py-0.5 rounded border border-[#1A7A62]/25">
                              Stiker IG ditempel saat upload di aplikasi IG
                            </span>
                          </div>

                          <div>
                            <label
                              htmlFor="car-story-sticker-hint"
                              className="block text-[11px] font-semibold text-[#475569] mb-1"
                            >
                              Catatan Stiker Native IG (hanya tampil di panduan pratinjau, tidak ikut terunduh)
                            </label>
                            <input
                              id="car-story-sticker-hint"
                              type="text"
                              value={selectedSlide.storyStickerHint ?? ''}
                              onChange={(e) =>
                                handleUpdateCarouselSlide(safeIdx, {
                                  storyStickerHint: e.target.value,
                                })
                              }
                              placeholder="Misal: Stiker Poll 'Pernah ke sini? (Sudah / Belum!)' atau Link Artikel"
                              className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                            />
                          </div>

                          {selectedSlide.photoLayout === 'story-versus' && (
                            <div className="space-y-2 pt-1 border-t border-[#E87D1E]/20">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#162A47]">
                                  Foto 2 — Bagian Bawah (Opsi B)
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <label className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>
                                      {selectedSlide.secondaryPhotoDataUrl
                                        ? 'Ganti Foto Bawah'
                                        : 'Upload Foto Bawah'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      onChange={(e) =>
                                        handleSecondarySlidePhotoUpload(safeIdx, e, false)
                                      }
                                      className="hidden"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => setVaultTarget('carousel-secondary')}
                                    className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#14634F] bg-white hover:bg-[#E6F4F0] border border-[#1A7A62]/35 rounded-md"
                                  >
                                    <FolderOpen className="w-3 h-3" />
                                    <span>Dari Pustaka</span>
                                  </button>
                                  {selectedSlide.secondaryPhotoDataUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateCarouselSlide(safeIdx, {
                                          secondaryPhotoDataUrl: undefined,
                                        })
                                      }
                                      className="h-7 px-2 text-[11px] font-semibold text-[#DF5B42] hover:underline"
                                    >
                                      Hapus
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={selectedSlide.beforeLabel ?? ''}
                                  onChange={(e) =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      beforeLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Label Foto Atas (misal: DULU / OPSI A)"
                                  className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                                />
                                <input
                                  type="text"
                                  value={selectedSlide.afterLabel ?? ''}
                                  onChange={(e) =>
                                    handleUpdateCarouselSlide(safeIdx, {
                                      afterLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Label Foto Bawah (misal: SEKARANG / OPSI B)"
                                  className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                                />
                              </div>
                            </div>
                          )}

                          {(selectedSlide.photoLayout === 'story-diary' ||
                            selectedSlide.photoLayout === 'story-fact-quote') && (
                            <input
                              type="text"
                              value={selectedSlide.photoCredit ?? ''}
                              onChange={(e) =>
                                handleUpdateCarouselSlide(safeIdx, {
                                  photoCredit: e.target.value,
                                })
                              }
                              placeholder="Kredit foto / lokasi opsional (misal: Flores, NTT · @buktiindonesia)"
                              className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                            />
                          )}
                        </div>
                      )}

                      {/* Contextual Controls for Foto Penuh (Tanpa Teks) (photo-only) */}
                      {selectedSlide.photoLayout === 'photo-only' && (
                        <div className="pt-2 border-t border-[#E6DFD5] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#162A47]">
                              Mode Foto Penuh (Tanpa Teks)
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCarouselSlide(safeIdx, { photoOnlyWatermark: false })
                                }
                                className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                  !selectedSlide.photoOnlyWatermark
                                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                }`}
                              >
                                Polos 100%
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCarouselSlide(safeIdx, { photoOnlyWatermark: true })
                                }
                                className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                                  selectedSlide.photoOnlyWatermark
                                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                }`}
                              >
                                Watermark Pojok
                              </button>
                            </div>
                          </div>
                          {selectedSlide.photoOnlyWatermark && (
                            <input
                              type="text"
                              value={selectedSlide.photoCredit ?? ''}
                              onChange={(e) =>
                                handleUpdateCarouselSlide(safeIdx, { photoCredit: e.target.value })
                              }
                              placeholder="Kredit foto opsional (misal: Foto: @buktiindonesia · Danau Kelimutu)"
                              className="w-full h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                            />
                          )}
                          <p className="text-[11px] text-[#64748B] leading-relaxed">
                            Foto ditampilkan penuh tanpa headline, sub-headline, overlay gelap, maupun tombol GESER. Naskah slide tetap tersimpan aman jika Anda ingin kembali ke gaya lain.
                          </p>
                        </div>
                      )}

                      {/* Unified Per-Slide Background & Text Color Controls (Hidden in photo-only mode) */}
                      {selectedSlide.photoLayout !== 'photo-only' && (() => {
                        const activePhotoLayout = selectedSlide.photoLayout ?? 'split-top';
                        const isOverlayLayout =
                          activePhotoLayout === 'full-bg' ||
                          activePhotoLayout === 'bright-vignette' ||
                          activePhotoLayout === 'directory-grid' ||
                          activePhotoLayout === 'headline-highlight' ||
                          activePhotoLayout === 'viral-hook' ||
                          activePhotoLayout === 'before-after' ||
                          activePhotoLayout === 'big-stat';

                        const currentSlideBgTone: CarouselSlideBgTone =
                          selectedSlide.slideBgTone ??
                          (isOverlayLayout
                            ? selectedSlide.overlayTone === 'custom'
                              ? 'custom'
                              : selectedSlide.overlayTone === 'dark-cinematic'
                                ? 'black'
                                : selectedSlide.overlayTone === 'brand-light'
                                  ? 'brand-soft'
                                  : selectedSlide.overlayTone === 'brand-accent'
                                    ? 'brand-primary'
                                    : 'theme'
                            : 'theme');

                        const currentOpacity = resolveOverlayOpacityPercent(
                          selectedSlide.overlayOpacity,
                          selectedSlide.overlayIntensity
                        );
                        const currentTextTone: VisualTextTone =
                          selectedSlide.textTone ?? 'auto';
                        const brandPrimaryHex = brandVisual.primaryColor;
                        const brandSecondaryHex = brandVisual.secondaryColor;
                        const brandAccentHex = brandVisual.accentColor;
                        const activeCustomHex =
                          selectedSlide.overlayCustomColor || brandPrimaryHex;

                        const bgOptions: Array<{
                          id: CarouselSlideBgTone;
                          label: string;
                          swatch?: string;
                          mappedOverlay: CarouselOverlayTone;
                        }> = [
                          {
                            id: 'theme',
                            label: 'Tema',
                            mappedOverlay: 'brand-accent',
                          },
                          {
                            id: 'brand-primary',
                            label: 'Primer',
                            swatch: brandPrimaryHex,
                            mappedOverlay: 'brand-accent',
                          },
                          {
                            id: 'brand-soft',
                            label: 'Sekunder',
                            swatch: brandSecondaryHex,
                            mappedOverlay: 'brand-light',
                          },
                          {
                            id: 'brand-accent',
                            label: 'Aksen',
                            swatch: brandAccentHex,
                            mappedOverlay: 'brand-accent',
                          },
                          {
                            id: 'white',
                            label: 'Putih',
                            swatch: '#FFFFFF',
                            mappedOverlay: 'brand-light',
                          },
                          {
                            id: 'black',
                            label: 'Hitam',
                            swatch: '#0E141E',
                            mappedOverlay: 'dark-cinematic',
                          },
                          {
                            id: 'custom',
                            label: 'Custom',
                            swatch: activeCustomHex,
                            mappedOverlay: 'custom',
                          },
                        ];

                        return (
                          <div className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[#475569] font-semibold">
                                  {activePhotoLayout === 'headline-highlight'
                                    ? 'Warna Stabilo:'
                                    : activePhotoLayout === 'viral-hook'
                                      ? 'Warna Aksen Hook (Tema = Kuning):'
                                      : activePhotoLayout === 'before-after'
                                        ? 'Warna Aksen / Badge:'
                                        : 'Warna Latar Slide:'}
                                </span>
                                {bgOptions.map((opt) => {
                                  const active = currentSlideBgTone === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      title={opt.swatch ? `${opt.label} (${opt.swatch})` : opt.label}
                                      onClick={() =>
                                        handleUpdateCarouselSlide(safeIdx, {
                                          slideBgTone: opt.id,
                                          overlayTone: opt.mappedOverlay,
                                          overlayCustomColor:
                                            opt.id === 'custom'
                                              ? activeCustomHex
                                              : selectedSlide.overlayCustomColor,
                                        })
                                      }
                                      className={`inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                        active
                                          ? 'bg-[#162A47] text-white border-[#162A47]'
                                          : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                      }`}
                                    >
                                      {opt.swatch && (
                                        <span
                                          className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                          style={{ backgroundColor: opt.swatch }}
                                        />
                                      )}
                                      <span>{opt.label}</span>
                                    </button>
                                  );
                                })}

                                {currentSlideBgTone === 'custom' && (
                                  <label className="inline-flex items-center gap-1.5 h-7 px-2 bg-[#FAF6F0] border border-[#DDD4C7] rounded-md cursor-pointer">
                                    <input
                                      type="color"
                                      aria-label="Pilih warna latar custom"
                                      value={activeCustomHex}
                                      onChange={(e) =>
                                        handleUpdateCarouselSlide(safeIdx, {
                                          slideBgTone: 'custom',
                                          overlayTone: 'custom',
                                          overlayCustomColor: e.target.value.toUpperCase(),
                                        })
                                      }
                                      className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
                                    />
                                    <span className="font-mono text-[11px] text-[#162A47]">
                                      {activeCustomHex}
                                    </span>
                                  </label>
                                )}
                              </div>
                            </div>

                            {isOverlayLayout && (
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EAE0]">
                                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                                  <label
                                    htmlFor="car-overlay-opacity"
                                    className="text-[#475569] font-semibold whitespace-nowrap"
                                  >
                                    Kepekatan Gradasi:
                                  </label>
                                  <input
                                    id="car-overlay-opacity"
                                    type="range"
                                    min={0}
                                    max={100}
                                    step={5}
                                    value={currentOpacity}
                                    onChange={(e) =>
                                      handleUpdateCarouselSlide(safeIdx, {
                                        overlayOpacity: Number(e.target.value),
                                      })
                                    }
                                    className="flex-1 accent-[#1A7A62] cursor-pointer"
                                  />
                                  <span className="font-mono text-[11px] font-bold text-[#162A47] min-w-[34px] text-right">
                                    {currentOpacity}%
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1">
                                  {(
                                    [
                                      { val: 0, label: '0% Tanpa Gradasi' },
                                      { val: 35, label: 'Tipis' },
                                      { val: 65, label: 'Sedang' },
                                      { val: 95, label: 'Pekat' },
                                    ] as const
                                  ).map((lvl) => {
                                    const active = currentOpacity === lvl.val;
                                    return (
                                      <button
                                        key={lvl.val}
                                        type="button"
                                        onClick={() =>
                                          handleUpdateCarouselSlide(safeIdx, {
                                            overlayOpacity: lvl.val,
                                          })
                                        }
                                        className={`h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                          active
                                            ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                            : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                        }`}
                                      >
                                        {lvl.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EAE0]">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[#475569] font-semibold mr-0.5">
                                  Warna Tulisan:
                                </span>
                                {(
                                  [
                                    { id: 'auto', label: 'Auto' },
                                    {
                                      id: 'brand-primary',
                                      label: 'Primer',
                                      swatch: brandPrimaryHex,
                                    },
                                    {
                                      id: 'brand-secondary',
                                      label: 'Sekunder',
                                      swatch: brandSecondaryHex,
                                    },
                                    {
                                      id: 'brand-accent',
                                      label: 'Aksen',
                                      swatch: brandAccentHex,
                                    },
                                    { id: 'light', label: 'Putih', swatch: '#FFFFFF' },
                                    { id: 'dark', label: 'Gelap', swatch: '#162A47' },
                                  ] as Array<{ id: VisualTextTone; label: string; swatch?: string }>
                                ).map((tt) => {
                                  const active = currentTextTone === tt.id;
                                  return (
                                    <button
                                      key={tt.id}
                                      type="button"
                                      title={tt.swatch ? `${tt.label} (${tt.swatch})` : tt.label}
                                      onClick={() =>
                                        handleUpdateCarouselSlide(safeIdx, {
                                          textTone: tt.id,
                                        })
                                      }
                                      className={`inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                        active
                                          ? 'bg-[#162A47] text-white border-[#162A47]'
                                          : 'bg-[#FAF6F0] text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                      }`}
                                    >
                                      {tt.swatch && (
                                        <span
                                          className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                          style={{ backgroundColor: tt.swatch }}
                                        />
                                      )}
                                      <span>{tt.label}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="w-full sm:w-auto grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleAutoVarySlideColors}
                                  title="Buat variasi warna latar selang-seling otomatis (Brand · Putih · Brand Terang · Hitam) agar slide tidak monoton"
                                  className="inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#C8660E] bg-[#FFF4E8] hover:bg-[#FDE6CE] border border-[#E87D1E]/35 rounded-md whitespace-nowrap"
                                >
                                  <Palette className="w-3 h-3 shrink-0" />
                                  <span>Variasi Warna Selang-Seling</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApplyOverlayToAllSlides(selectedSlide)}
                                  className="inline-flex items-center justify-center h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md whitespace-nowrap"
                                >
                                  Terapkan Warna ke Semua Slide
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Per-Slide Text Position, Alignment, Font Scale & Text Content Editor */}
                  <div className="pt-3 border-t border-[#E6DFD5] space-y-3">
                    {selectedSlide.photoLayout !== 'photo-only' && (
                      <div className="p-2.5 sm:p-3 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1">
                              <span className="text-[#475569] font-semibold">Posisi Teks:</span>
                              {(
                                [
                                  { id: 'top', label: 'Atas' },
                                  { id: 'center', label: 'Tengah' },
                                  { id: 'bottom', label: 'Bawah' },
                                ] as Array<{ id: CarouselTextPosition; label: string }>
                              ).map((pos) => {
                                const slideLayoutForPos = selectedSlide.photoLayout ?? 'split-top';
                                const defaultPos: CarouselTextPosition =
                                  slideLayoutForPos === 'headline-highlight' ||
                                  slideLayoutForPos === 'before-after' ||
                                  slideLayoutForPos === 'glass-card'
                                    ? 'bottom'
                                    : slideLayoutForPos === 'editorial-fade' ||
                                        slideLayoutForPos === 'swiss-grid' ||
                                        slideLayoutForPos === 'magazine-cover'
                                      ? 'top'
                                      : 'center';
                                const active = (selectedSlide.textPosition ?? defaultPos) === pos.id;
                                return (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateCarouselSlide(safeIdx, { textPosition: pos.id })
                                    }
                                    className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                      active
                                        ? 'bg-[#162A47] text-white border-[#162A47]'
                                        : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                    }`}
                                  >
                                    {pos.label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1">
                              <span className="text-[#475569] font-semibold">Rata:</span>
                              {(
                                [
                                  { id: 'left', label: 'Kiri' },
                                  { id: 'center', label: 'Tengah' },
                                ] as Array<{ id: CarouselTextAlign; label: string }>
                              ).map((al) => {
                                const slideLayout = selectedSlide.photoLayout ?? 'split-top';
                                const defaultAlign: CarouselTextAlign =
                                  slideLayout === 'before-after' ||
                                  slideLayout === 'viral-hook' ||
                                  slideLayout === 'magazine-cover' ||
                                  slideLayout === 'polaroid-frame' ||
                                  slideLayout === 'cinema-letterbox'
                                    ? 'center'
                                    : slideLayout === 'headline-highlight' ||
                                        slideLayout === 'editorial-fade' ||
                                        slideLayout === 'social-card' ||
                                        slideLayout === 'big-stat' ||
                                        slideLayout === 'callout-spotlight' ||
                                        slideLayout === 'glass-card' ||
                                        slideLayout === 'swiss-grid'
                                      ? 'left'
                                      : layoutStyle === 'minimal-frame' || selectedSlide.role === 'cta'
                                        ? 'center'
                                        : 'left';
                                const active = (selectedSlide.textAlign ?? defaultAlign) === al.id;
                                return (
                                  <button
                                    key={al.id}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateCarouselSlide(safeIdx, { textAlign: al.id })
                                    }
                                    className={`h-7 px-2 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                      active
                                        ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                        : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                    }`}
                                  >
                                    {al.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleAutoVarySlideTextPositions}
                            className="w-full sm:w-auto inline-flex items-center justify-center h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#B45309] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/40 rounded-md whitespace-nowrap shrink-0"
                          >
                            Variasi Otomatis Semua Slide
                          </button>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-[#E6DFD5]/80">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[#475569] font-semibold mr-0.5">Ukuran Teks:</span>
                              {(
                                [
                                  { id: 'compact', label: 'Ringkas' },
                                  { id: 'normal', label: 'Standar' },
                                  { id: 'large', label: 'Besar' },
                                  { id: 'xlarge', label: 'Ekstra' },
                                  { id: 'custom', label: 'Custom' },
                                ] as Array<{ id: CarouselFontScale; label: string }>
                              ).map((sz) => {
                                const currentScale: CarouselFontScale = selectedSlide.fontScale ?? 'normal';
                                const active = currentScale === sz.id;
                                return (
                                  <button
                                    key={sz.id}
                                    type="button"
                                    onClick={() => {
                                      if (sz.id === 'custom') {
                                        const fallbackPercent =
                                          selectedSlide.customFontScalePercent ??
                                          (currentScale !== 'custom'
                                            ? FONT_SCALE_PRESET_TO_PERCENT[currentScale]
                                            : CUSTOM_FONT_SCALE_DEFAULT);
                                        setCustomFontInput(null);
                                        handleUpdateCarouselSlide(safeIdx, {
                                          fontScale: 'custom',
                                          customFontScalePercent: clampCustomFontScalePercent(fallbackPercent),
                                        });
                                      } else {
                                        setCustomFontInput(null);
                                        handleUpdateCarouselSlide(safeIdx, { fontScale: sz.id });
                                      }
                                    }}
                                    className={`h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                      active
                                        ? 'bg-[#162A47] text-white border-[#162A47]'
                                        : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                                    }`}
                                  >
                                    {sz.id === 'custom' && active
                                      ? `Custom (${clampCustomFontScalePercent(selectedSlide.customFontScalePercent)}%)`
                                      : sz.label}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleApplyFontScaleToAllSlides(
                                  selectedSlide.fontScale ?? 'normal',
                                  selectedSlide.customFontScalePercent
                                )
                              }
                              className="w-full sm:w-auto inline-flex items-center justify-center h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md whitespace-nowrap shrink-0"
                            >
                              Terapkan Ukuran ke Semua Slide
                            </button>
                          </div>

                          {(selectedSlide.fontScale ?? 'normal') === 'custom' && (() => {
                            const currentCustomPercent = clampCustomFontScalePercent(
                              selectedSlide.customFontScalePercent
                            );
                            const commitCustomPercent = (rawValue: number) => {
                              handleUpdateCarouselSlide(safeIdx, {
                                fontScale: 'custom',
                                customFontScalePercent: clampCustomFontScalePercent(rawValue),
                              });
                            };
                            return (
                              <div className="flex flex-wrap items-center gap-2 px-2.5 py-2 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5]">
                                <label
                                  htmlFor="car-custom-font-scale"
                                  className="text-[11px] font-semibold text-[#475569] whitespace-nowrap"
                                >
                                  Skala Custom:
                                </label>
                                <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                                  <button
                                    type="button"
                                    aria-label="Perkecil ukuran teks custom"
                                    onClick={() => commitCustomPercent(currentCustomPercent - 5)}
                                    disabled={currentCustomPercent <= CUSTOM_FONT_SCALE_MIN}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-[#DDD4C7] bg-white text-[#162A47] font-bold hover:bg-[#F2EAE0] disabled:opacity-40"
                                  >
                                    −
                                  </button>
                                  <input
                                    id="car-custom-font-scale"
                                    type="range"
                                    min={CUSTOM_FONT_SCALE_MIN}
                                    max={CUSTOM_FONT_SCALE_MAX}
                                    step={5}
                                    value={currentCustomPercent}
                                    onChange={(e) => {
                                      setCustomFontInput(null);
                                      commitCustomPercent(Number(e.target.value));
                                    }}
                                    className="flex-1 accent-[#1A7A62] cursor-pointer"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Perbesar ukuran teks custom"
                                    onClick={() => commitCustomPercent(currentCustomPercent + 5)}
                                    disabled={currentCustomPercent >= CUSTOM_FONT_SCALE_MAX}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-[#DDD4C7] bg-white text-[#162A47] font-bold hover:bg-[#F2EAE0] disabled:opacity-40"
                                  >
                                    +
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={CUSTOM_FONT_SCALE_MIN}
                                    max={CUSTOM_FONT_SCALE_MAX}
                                    step={5}
                                    aria-label="Persentase ukuran teks custom"
                                    value={customFontInput ?? String(currentCustomPercent)}
                                    onFocus={() => setCustomFontInput(String(currentCustomPercent))}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      setCustomFontInput(raw);
                                      const parsed = Number(raw);
                                      if (
                                        raw.trim() !== '' &&
                                        Number.isFinite(parsed) &&
                                        parsed >= CUSTOM_FONT_SCALE_MIN &&
                                        parsed <= CUSTOM_FONT_SCALE_MAX
                                      ) {
                                        commitCustomPercent(parsed);
                                      }
                                    }}
                                    onBlur={() => {
                                      const parsed = Number(customFontInput ?? currentCustomPercent);
                                      if (Number.isFinite(parsed) && parsed > 0) {
                                        commitCustomPercent(parsed);
                                      }
                                      setCustomFontInput(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    className="w-16 h-7 px-2 text-right font-mono text-[11px] font-bold text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1A7A62]/30 focus:border-[#1A7A62]"
                                  />
                                  <span className="font-mono text-[11px] font-bold text-[#475569]">%</span>
                                </div>
                                <span className="text-[10px] text-[#64748B] w-full sm:w-auto sm:ml-auto">
                                  Rentang {CUSTOM_FONT_SCALE_MIN}%–{CUSTOM_FONT_SCALE_MAX}% (berlaku di preview &amp; ekspor HD)
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* 1. Label Atas (Kicker · Opsional) */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor="car-kicker"
                            className="text-xs font-semibold text-[#475569]"
                          >
                            1. Label Atas (Kicker)
                          </label>
                          <span className="px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] bg-[#FAF6F0] border border-[#E6DFD5] rounded">
                            Opsional
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedSlide.kicker.trim() ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCarouselSlide(safeIdx, { kicker: '' })
                              }
                              title="Hapus Label Atas di slide ini agar benar-benar hilang tanpa badge/ruang kosong"
                              className="text-[11px] font-semibold text-[#B45309] hover:text-[#92400E] hover:underline"
                            >
                              Kosongkan
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#1A7A62]">
                              Tersembunyi di slide
                            </span>
                          )}
                          {carouselSlides.some((s) => s.kicker.trim().length > 0) && (
                            <button
                              type="button"
                              onClick={handleClearKickerAllSlides}
                              title="Kosongkan Label Atas di seluruh slide sekaligus"
                              className="text-[10px] font-semibold text-[#64748B] hover:text-[#162A47] hover:underline"
                            >
                              Hapus di Semua Slide
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        id="car-kicker"
                        type="text"
                        value={selectedSlide.kicker}
                        onChange={(e) =>
                          handleUpdateCarouselSlide(safeIdx, { kicker: e.target.value })
                        }
                        placeholder="Kosongkan agar hilang total dari slide (tanpa badge / ruang kosong)"
                        className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/50 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                      />
                    </div>

                    {/* 2. Headline / Judul Utama */}
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <label
                          htmlFor="car-headline"
                          className="text-xs font-semibold text-[#475569]"
                        >
                          2. Headline / Judul Utama
                        </label>
                        {renderTextCaseControls(selectedSlide.headline, (nextHeadline) =>
                          handleUpdateCarouselSlide(safeIdx, { headline: nextHeadline })
                        )}
                      </div>
                      <input
                        id="car-headline"
                        type="text"
                        value={selectedSlide.headline}
                        onChange={(e) =>
                          handleUpdateCarouselSlide(safeIdx, { headline: e.target.value })
                        }
                        className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                      />
                    </div>

                    {/* 3. Sub Judul (Opsional) */}
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor="car-subheadline"
                            className="text-xs font-semibold text-[#475569]"
                          >
                            3. Sub Judul
                          </label>
                          <span className="px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] bg-[#FAF6F0] border border-[#E6DFD5] rounded">
                            Opsional
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {renderTextCaseControls(
                            selectedSlide.subheadline || '',
                            (nextSubheadline) =>
                              handleUpdateCarouselSlide(safeIdx, {
                                subheadline: nextSubheadline,
                              })
                          )}
                          {(selectedSlide.subheadline || '').trim() && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCarouselSlide(safeIdx, { subheadline: '' })
                              }
                              className="text-[11px] font-semibold text-[#B45309] hover:text-[#92400E] hover:underline"
                            >
                              Kosongkan
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        id="car-subheadline"
                        type="text"
                        value={selectedSlide.subheadline || ''}
                        onChange={(e) =>
                          handleUpdateCarouselSlide(safeIdx, { subheadline: e.target.value })
                        }
                        placeholder="Opsional — kalimat penegas singkat tepat di bawah judul (kosongkan jika tidak perlu)"
                        className="w-full h-9 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                      />
                    </div>

                    {/* 4. Teks Penjelasan (Opsional) */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label
                            htmlFor="car-body"
                            className="text-xs font-semibold text-[#475569]"
                          >
                            4. Teks Penjelasan
                          </label>
                          {!selectedSlide.body.trim() ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309] bg-[#FFF7ED] border border-[#FED7AA] rounded">
                              Kosong
                            </span>
                          ) : selectedSlide.body.trim().toLowerCase() ===
                            selectedSlide.headline.trim().toLowerCase() ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309] bg-[#FFF7ED] border border-[#FED7AA] rounded">
                              Duplikat Judul
                            </span>
                          ) : null}
                        </div>

                        <div className="w-full sm:w-auto flex flex-wrap items-center gap-1.5">
                          {/* Mode Switcher: Riset Fakta vs Opini Praktisi */}
                          <div
                            className="flex-1 sm:flex-initial grid grid-cols-2 sm:inline-flex items-center p-0.5 bg-[#FAF6F0] border border-[#DDD4C7] rounded-md"
                            role="group"
                            aria-label="Mode Generate Teks Penjelasan"
                          >
                            <button
                              type="button"
                              onClick={() => setSubtitleAiMode('research')}
                              title="Berbasis Riset & Fakta aktual (Google Search Grounding + tampilkan sumber verifikasi)"
                              className={`inline-flex items-center justify-center gap-1 h-7 sm:h-6 px-2 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                                subtitleAiMode === 'research'
                                  ? 'bg-[#162A47] text-white'
                                  : 'text-[#475569] hover:text-[#162A47]'
                              }`}
                            >
                              <Globe className="w-3 h-3 shrink-0" />
                              <span>Riset Fakta</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSubtitleAiMode('practitioner')}
                              title="Berbasis Opini Praktisi lapangan & Knowledge Base Brand Brain"
                              className={`inline-flex items-center justify-center gap-1 h-7 sm:h-6 px-2 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                                subtitleAiMode === 'practitioner'
                                  ? 'bg-[#162A47] text-white'
                                  : 'text-[#475569] hover:text-[#162A47]'
                              }`}
                            >
                              <Briefcase className="w-3 h-3 shrink-0" />
                              <span>Opini Praktisi</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={
                              generatingSubtitleScope !== null ||
                              isOptimizingSlides ||
                              !selectedSlide.headline.trim()
                            }
                            onClick={() =>
                              void handleGenerateCarouselSubtitles('single', safeIdx)
                            }
                            title="Buat atau perbarui teks penjelasan khusus slide ini tanpa mengubah Judul Utama"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md transition-colors disabled:opacity-55 whitespace-nowrap"
                          >
                            {generatingSubtitleScope === 'single' ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                                <span>Menyusun...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3 text-[#5EEAD4] shrink-0" />
                                <span>Buat Penjelasan AI</span>
                              </>
                            )}
                          </button>

                          {previousSubtitleBySlideId[selectedSlide.id] !== undefined && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUndoSlideSubtitle(safeIdx, selectedSlide.id)
                              }
                              title="Kembalikan ke teks penjelasan sebelumnya"
                              className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors whitespace-nowrap"
                            >
                              <Undo2 className="w-3 h-3" />
                              <span>Undo</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <textarea
                        id="car-body"
                        rows={5}
                        value={selectedSlide.body}
                        onChange={(e) =>
                          handleUpdateCarouselSlide(safeIdx, { body: e.target.value })
                        }
                        onKeyDown={(e) =>
                          handleEmphasisKeyDown(e, 'car-body', selectedSlide.body, (nextBody) =>
                            handleUpdateCarouselSlide(safeIdx, { body: nextBody })
                          )
                        }
                        placeholder="Tulis teks penjelasan di sini. Blok kata lalu tekan Ctrl+B / Ctrl+I / Ctrl+U untuk penekanan, atau Enter 2× untuk paragraf baru..."
                        className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none leading-relaxed"
                      />

                      {/* Susunan, Penekanan, Daftar Poin & Paragraf Teks Penjelasan */}
                      <div className="p-2.5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-lg space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] text-[#475569] leading-snug">
                            <strong className="text-[#162A47]">Format Teks, Poin &amp; Paragraf:</strong>{' '}
                            Blok kata lalu klik <strong>B / I / U</strong> (Ctrl+B/I/U) untuk penekanan, atau klik <strong>Bullet / Nomor</strong> untuk daftar rapi.
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <div className="inline-flex items-center bg-white border border-[#DDD4C7] rounded-md p-0.5">
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  applyInlineEmphasisToTextarea(
                                    'car-body',
                                    selectedSlide.body,
                                    'bold',
                                    (nextBody) =>
                                      handleUpdateCarouselSlide(safeIdx, { body: nextBody })
                                  )
                                }
                                title="Tebalkan teks terpilih — Bold (Ctrl+B)"
                                aria-label="Bold"
                                className="inline-flex items-center justify-center w-6 h-5 text-[#162A47] hover:bg-[#F2EAE0] rounded transition-colors"
                              >
                                <Bold className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  applyInlineEmphasisToTextarea(
                                    'car-body',
                                    selectedSlide.body,
                                    'italic',
                                    (nextBody) =>
                                      handleUpdateCarouselSlide(safeIdx, { body: nextBody })
                                  )
                                }
                                title="Miringkan teks terpilih — Italic (Ctrl+I)"
                                aria-label="Italic"
                                className="inline-flex items-center justify-center w-6 h-5 text-[#162A47] hover:bg-[#F2EAE0] rounded transition-colors"
                              >
                                <Italic className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  applyInlineEmphasisToTextarea(
                                    'car-body',
                                    selectedSlide.body,
                                    'underline',
                                    (nextBody) =>
                                      handleUpdateCarouselSlide(safeIdx, { body: nextBody })
                                  )
                                }
                                title="Garis bawahi teks terpilih — Underline senada warna teks (Ctrl+U)"
                                aria-label="Underline"
                                className="inline-flex items-center justify-center w-6 h-5 text-[#162A47] hover:bg-[#F2EAE0] rounded transition-colors"
                              >
                                <Underline className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() =>
                                applyListFormatToBody(safeIdx, selectedSlide.body, 'bullet')
                              }
                              title="Ubah baris yang dipilih (atau blok paragraf aktif) menjadi daftar Bullet rapi (klik lagi untuk matikan)"
                              className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors"
                            >
                              <List className="w-3 h-3 text-[#1A7A62]" />
                              <span>Bullet</span>
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() =>
                                applyListFormatToBody(safeIdx, selectedSlide.body, 'number')
                              }
                              title="Ubah baris yang dipilih (atau blok paragraf aktif) menjadi daftar bernomor 1. 2. 3. (klik lagi untuk matikan)"
                              className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors"
                            >
                              <ListOrdered className="w-3 h-3 text-[#1A7A62]" />
                              <span>Nomor</span>
                            </button>
                            <button
                              type="button"
                              disabled={!selectedSlide.body.trim()}
                              onClick={() => {
                                const nextBody = formatCopyIntoParagraphs(selectedSlide.body);
                                handleUpdateCarouselSlide(safeIdx, { body: nextBody });
                                onNotify('Teks penjelasan dirapikan ke dalam beberapa paragraf.');
                              }}
                              title="Pisah otomatis teks panjang menjadi paragraf baru agar lebih lega dibaca"
                              className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md disabled:opacity-40 transition-colors"
                            >
                              <Pilcrow className="w-3 h-3 text-[#E87D1E]" />
                              <span>Pisah Paragraf</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const base = selectedSlide.body.replace(/\s+$/, '');
                                const nextBody = base ? `${base}\n\n` : '';
                                handleUpdateCarouselSlide(safeIdx, { body: nextBody });
                                const el = document.getElementById('car-body') as HTMLTextAreaElement | null;
                                if (el) {
                                  window.setTimeout(() => {
                                    el.focus();
                                    el.setSelectionRange(nextBody.length, nextBody.length);
                                  }, 10);
                                }
                              }}
                              title="Tambahkan paragraf baru di akhir teks penjelasan"
                              className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Paragraf Baru</span>
                            </button>
                          </div>
                        </div>

                        {(() => {
                          const curBodyAlign: CarouselBodyAlign = selectedSlide.bodyAlign ?? 'inherit';
                          const curBodySpacing: CarouselBodyLineSpacing =
                            selectedSlide.bodyLineSpacing ?? 'normal';
                          const curBodyScale: CarouselBodyScale =
                            selectedSlide.bodyScale ?? 'normal';
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E6DFD5]">
                              <div className="flex flex-wrap items-center gap-2">
                                {/* Rata Teks Penjelasan */}
                                <div className="inline-flex items-center gap-1">
                                  <span className="text-[10px] font-semibold text-[#64748B]">
                                    Rata:
                                  </span>
                                  <div className="inline-flex items-center bg-white border border-[#DDD4C7] rounded-md p-0.5">
                                    {(
                                      [
                                        { id: 'inherit', label: 'Auto' },
                                        { id: 'left', label: 'Kiri', icon: AlignLeft },
                                        { id: 'center', label: 'Tengah', icon: AlignCenter },
                                        { id: 'right', label: 'Kanan', icon: AlignRight },
                                      ] as Array<{
                                        id: CarouselBodyAlign;
                                        label: string;
                                        icon?: typeof AlignLeft;
                                      }>
                                    ).map((opt) => {
                                      const Icon = opt.icon;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          title={`Rata teks penjelasan: ${opt.label}`}
                                          onClick={() =>
                                            handleUpdateCarouselSlide(safeIdx, { bodyAlign: opt.id })
                                          }
                                          className={`inline-flex items-center justify-center h-6 px-1.5 text-[10px] font-semibold rounded transition-colors ${
                                            curBodyAlign === opt.id
                                              ? 'bg-[#162A47] text-white'
                                              : 'text-[#475569] hover:text-[#162A47]'
                                          }`}
                                        >
                                          {Icon ? <Icon className="w-3 h-3" /> : opt.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Spasi Baris Sub Judul */}
                                <div className="inline-flex items-center gap-1">
                                  <span className="text-[10px] font-semibold text-[#64748B]">
                                    Spasi:
                                  </span>
                                  <div className="inline-flex items-center bg-white border border-[#DDD4C7] rounded-md p-0.5">
                                    {(
                                      [
                                        { id: 'tight', label: 'Rapat' },
                                        { id: 'normal', label: 'Standar' },
                                        { id: 'relaxed', label: 'Lega' },
                                      ] as Array<{ id: CarouselBodyLineSpacing; label: string }>
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          handleUpdateCarouselSlide(safeIdx, {
                                            bodyLineSpacing: opt.id,
                                          })
                                        }
                                        className={`h-6 px-1.5 text-[10px] font-semibold rounded transition-colors ${
                                          curBodySpacing === opt.id
                                            ? 'bg-[#162A47] text-white'
                                            : 'text-[#475569] hover:text-[#162A47]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* Ukuran Sub Judul */}
                                <div className="inline-flex items-center gap-1">
                                  <span className="text-[10px] font-semibold text-[#64748B]">
                                    Ukuran:
                                  </span>
                                  <div className="inline-flex items-center bg-white border border-[#DDD4C7] rounded-md p-0.5">
                                    {(
                                      [
                                        { id: 'small', label: 'Kecil' },
                                        { id: 'normal', label: 'Standar' },
                                        { id: 'large', label: 'Besar' },
                                      ] as Array<{ id: CarouselBodyScale; label: string }>
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          handleUpdateCarouselSlide(safeIdx, { bodyScale: opt.id })
                                        }
                                        className={`h-6 px-1.5 text-[10px] font-semibold rounded transition-colors ${
                                          curBodyScale === opt.id
                                            ? 'bg-[#162A47] text-white'
                                            : 'text-[#475569] hover:text-[#162A47]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  handleApplyBodyStyleToAllSlides(
                                    curBodyAlign,
                                    curBodySpacing,
                                    curBodyScale
                                  )
                                }
                                className="text-[10px] font-semibold text-[#1A7A62] hover:underline whitespace-nowrap"
                              >
                                Terapkan ke Semua Slide
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Editor-only Trust Verification Note & Research Sources (never rendered onto poster) */}
                      {subtitleEvidenceBySlideId[selectedSlide.id] && (() => {
                        const ev = subtitleEvidenceBySlideId[selectedSlide.id];
                        return (
                          <div className="p-2.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-1.5 text-[11px]">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="inline-flex items-center gap-1 font-bold text-[#162A47]">
                                <ShieldCheck className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                                <span>
                                  {ev.mode === 'research'
                                    ? ev.groundingUsed
                                      ? 'Verifikasi Riset Fakta (Web Grounding)'
                                      : 'Verifikasi Fakta & Brand Brain'
                                    : 'Dasar Opini Praktisi (Brand Brain)'}
                                </span>
                              </span>
                              <span className="text-[10px] text-[#64748B]">
                                Hanya di editor · tidak tercetak di poster
                              </span>
                            </div>
                            {ev.basisNote && (
                              <p className="text-[#475569] leading-relaxed">{ev.basisNote}</p>
                            )}
                            {ev.sources.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="text-[10px] font-semibold text-[#64748B]">
                                  Rujukan:
                                </span>
                                {ev.sources.slice(0, 4).map((src, sIdx) => (
                                  <a
                                    key={`${src.uri}-${sIdx}`}
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-[#EEF7F4] border border-[#DDD4C7] text-[10px] font-medium text-[#162A47] hover:text-[#14634F] max-w-[220px] truncate transition-colors"
                                    title={src.title || src.uri}
                                  >
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0 text-[#1A7A62]" />
                                    <span className="truncate">
                                      {src.title || src.uri.replace(/^https?:\/\//, '')}
                                    </span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                <div className="order-1 lg:order-2 lg:col-span-6 lg:sticky lg:top-20 self-start flex flex-col items-center w-full">
                  <div className="w-full flex flex-col items-center">
                  {/* Zoom In / Zoom Out & Fullscreen Lightbox Toolbar */}
                  <div className="w-full max-w-[360px] flex items-center justify-between gap-2 mb-2 px-2.5 py-1.5 bg-white border border-[#E6DFD5] rounded-xl shadow-2xs">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={carouselPreviewZoom <= 75}
                        onClick={() => setCarouselPreviewZoom((z) => Math.max(75, z - 25))}
                        title="Perkecil pratinjau (Zoom Out)"
                        aria-label="Perkecil pratinjau"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE6DA] border border-[#E6DFD5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCarouselPreviewZoom(100)}
                        title="Klik untuk reset zoom ke 100%"
                        className={`h-7 min-w-[52px] px-2 text-[11px] font-mono font-bold rounded-lg border transition-colors cursor-pointer ${
                          carouselPreviewZoom === 100
                            ? 'bg-white text-[#162A47] border-[#E6DFD5]'
                            : 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/30 hover:bg-[#D5ECE6]'
                        }`}
                      >
                        {carouselPreviewZoom}%
                      </button>
                      <button
                        type="button"
                        disabled={carouselPreviewZoom >= 250}
                        onClick={() => setCarouselPreviewZoom((z) => Math.min(250, z + 25))}
                        title="Perbesar pratinjau (Zoom In)"
                        aria-label="Perbesar pratinjau"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE6DA] border border-[#E6DFD5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {carouselRatio === '9:16' && (
                        <button
                          type="button"
                          onClick={() => setShowStorySafeZone((v) => !v)}
                          title="Tampilkan / sembunyikan panduan Safe-Zone & Zona Stiker IG Story (tidak ikut terunduh)"
                          className={`inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
                            showStorySafeZone
                              ? 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/35'
                              : 'bg-[#FAF6F0] text-[#64748B] border-[#E6DFD5] hover:text-[#162A47]'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Safe-Zone</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!carouselPreviewUrls[safeIdx]}
                        onClick={() => {
                          setCarouselLightboxZoom(100);
                          setCarouselLightboxOpen(true);
                        }}
                        title="Buka pratinjau layar penuh untuk cek detail gambar & teks"
                        className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Perbesar</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Zoomable & Draggable Slide Preview Frame with Responsive Prev/Next Arrows */}
                  <div className="w-full flex items-center justify-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      disabled={safeIdx <= 0}
                      onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                      title="Lihat Slide sebelumnya"
                      aria-label="Slide sebelumnya"
                      className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white hover:bg-[#FAF6F0] text-[#162A47] border border-[#DDD4C7] shadow-xs disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="w-full max-w-[360px] bg-white p-2 border border-[#E6DFD5] rounded-xl shadow-xs">
                      <div
                        ref={inlinePreviewScrollRef}
                        onMouseDown={(e) => handleStartPreviewPan('inline', e)}
                        onMouseMove={handleMovePreviewPan}
                        onMouseUp={handleEndPreviewPan}
                        onMouseLeave={handleEndPreviewPan}
                        onDoubleClick={() => {
                          if (!carouselPreviewUrls[safeIdx]) return;
                          setCarouselLightboxZoom(100);
                          setCarouselLightboxOpen(true);
                        }}
                        className={`w-full rounded-lg overflow-auto max-h-[540px] bg-[#FAF6F0]/60 select-none ${
                          carouselPreviewZoom > 100
                            ? isPanningPreview
                              ? 'cursor-grabbing'
                              : 'cursor-grab'
                            : 'cursor-zoom-in'
                        }`}
                      >
                        {carouselPreviewUrls[safeIdx] ? (
                          <div
                            className={
                              carouselPreviewZoom <= 100
                                ? 'w-full flex justify-center'
                                : 'inline-block min-w-full'
                            }
                          >
                            <div
                              className={`relative ${INLINE_ZOOM_WIDTH_CLASS[carouselPreviewZoom] ?? 'w-full'} max-w-none transition-[width] duration-150`}
                            >
                              <img
                                src={carouselPreviewUrls[safeIdx]}
                                alt={`Pratinjau Slide ${safeIdx + 1}`}
                                draggable={false}
                                className="w-full h-auto rounded-lg block"
                              />
                              {/* Non-Destructive IG Story 9:16 Safe-Zone & Native Sticker Slot Guide (never exported) */}
                              {carouselRatio === '9:16' && showStorySafeZone && (
                                <div className="pointer-events-none absolute inset-0 rounded-lg overflow-hidden">
                                  {/* Top 14%: Profile & Story Progress Bar Hazard */}
                                  <div className="absolute top-0 inset-x-0 h-[14%] bg-[#0F172A]/45 border-b border-dashed border-[#F87171]/90 flex items-end justify-center pb-1">
                                    <span className="text-[9px] font-mono font-bold text-white bg-[#0F172A]/75 px-1.5 py-0.5 rounded">
                                      Area Profil &amp; Bar Story (14%)
                                    </span>
                                  </div>

                                  {/* Native IG Sticker Slot Guide */}
                                  {(selectedSlide.photoLayout === 'story-poll-quiz' ||
                                    selectedSlide.photoLayout === 'story-teaser-link' ||
                                    selectedSlide.photoLayout === 'story-qa' ||
                                    selectedSlide.photoLayout === 'story-versus') && (
                                    <div
                                      className={`absolute inset-x-[9%] border-2 border-dashed border-[#34D399] bg-[#10B981]/15 rounded-xl flex flex-col items-center justify-center p-2 text-center ${
                                        selectedSlide.photoLayout === 'story-versus'
                                          ? 'top-[47%] bottom-[38%]'
                                          : 'top-[58%] bottom-[21%]'
                                      }`}
                                    >
                                      <span className="text-[9px] font-mono font-bold uppercase tracking-wide text-white bg-[#065F46]/90 px-2 py-0.5 rounded">
                                        Zona Stiker Native IG
                                      </span>
                                      {selectedSlide.storyStickerHint && (
                                        <span className="mt-1 text-[10px] font-semibold text-white bg-[#0B1526]/75 px-2 py-0.5 rounded leading-tight line-clamp-2">
                                          {selectedSlide.storyStickerHint}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {/* Bottom 16.5%: Reply Bar & Icons Hazard */}
                                  <div className="absolute bottom-0 inset-x-0 h-[16.5%] bg-[#0F172A]/45 border-t border-dashed border-[#F87171]/90 flex items-start justify-center pt-1">
                                    <span className="text-[9px] font-mono font-bold text-white bg-[#0F172A]/75 px-1.5 py-0.5 rounded">
                                      Area Kirim Pesan &amp; Balas (16.5%)
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={safeIdx >= carouselSlides.length - 1}
                      onClick={() =>
                        setActiveSlideIndex((prev) =>
                          Math.min(Math.max(0, carouselSlides.length - 1), prev + 1)
                        )
                      }
                      title="Lihat Slide berikutnya"
                      aria-label="Slide berikutnya"
                      className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white hover:bg-[#FAF6F0] text-[#162A47] border border-[#DDD4C7] shadow-xs disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Mobile Compact Prev / Next Slide Switcher Bar */}
                  <div className="sm:hidden w-full max-w-[360px] mt-2 flex items-center justify-between gap-2 px-2 py-1.5 bg-white border border-[#E6DFD5] rounded-xl shadow-2xs">
                    <button
                      type="button"
                      disabled={safeIdx <= 0}
                      onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                      aria-label="Slide sebelumnya"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FAF6F0] hover:bg-[#F2EAE0] text-[#162A47] border border-[#DDD4C7] disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-xs font-bold text-[#162A47] text-center truncate">
                      Slide 0{safeIdx + 1} / 0{carouselSlides.length} ·{' '}
                      {selectedSlide.role === 'cover'
                        ? 'Cover'
                        : selectedSlide.role === 'cta'
                        ? 'CTA'
                        : `Poin ${safeIdx}`}
                    </span>
                    <button
                      type="button"
                      disabled={safeIdx >= carouselSlides.length - 1}
                      onClick={() =>
                        setActiveSlideIndex((prev) =>
                          Math.min(Math.max(0, carouselSlides.length - 1), prev + 1)
                        )
                      }
                      aria-label="Slide berikutnya"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FAF6F0] hover:bg-[#F2EAE0] text-[#162A47] border border-[#DDD4C7] disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="font-mono text-[11px] text-[#64748B] mt-2 text-center">
                    {selectedSlide.preservedSavedImageUrl
                      ? `Slide 0${safeIdx + 1}/0${carouselSlides.length} · Hasil Simpan Terakhir (utuh saat disimpan)`
                      : `Slide 0${safeIdx + 1}/0${carouselSlides.length} · ${RATIO_CONFIG[carouselRatio].hint} JPEG · Brand Guideline ${activeBrand.brandName}`}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] mt-0.5 text-center">
                    {carouselPreviewZoom > 100
                      ? 'Seret foto untuk menggeser area · Klik % untuk reset 100%'
                      : 'Klik ◀ / ▶ untuk pindah slide · Klik ganda untuk layar penuh'}
                  </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* MODE 2: Upload Own Image (Canva / Product Photo) */}
      {mode === 'upload' && (
        <div className="p-4 bg-white border border-dashed border-[#DDD4C7] rounded-lg space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#162A47]">
                Unggah Desain Canva / Foto Produk (.JPEG, .PNG, .WebP — maks. 4.5 MB)
              </div>
              <p className="text-xs text-[#64748B]">
                Pilih format output di bawah: gunakan <strong>.JPEG</strong> agar langsung diterima Instagram, atau <strong>.PNG</strong> untuk mempertahankan format asli PNG.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg cursor-pointer shrink-0">
              {isHosting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengunggah...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Gambar</span>
                </>
              )}
              <input
                type="file"
                disabled={isHosting}
                accept="image/png,image/jpeg,image/webp"
                onChange={handleDirectFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#E6DFD5] text-xs text-[#162A47]">
            <span className="font-semibold">Format simpan di URL Webhook:</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="vs-upload-fmt"
                checked={outputFormat === 'jpeg'}
                onChange={() => setOutputFormat('jpeg')}
                className="accent-[#1A7A62]"
              />
              <span>.JPEG (Konversi otomatis — Rekomendasi Instagram)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="vs-upload-fmt"
                checked={outputFormat === 'png'}
                onChange={() => setOutputFormat('png')}
                className="accent-[#1A7A62]"
              />
              <span>.PNG / Format Asli (LinkedIn, Blog, Facebook)</span>
            </label>
          </div>
        </div>
      )}

      {/* MODE 3: Paste Public Image URL */}
      {mode === 'url' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://cdn.domainanda.com/promo-feed-01.png"
            className="flex-1 h-9 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveManualUrl}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Lampirkan URL</span>
          </button>
        </div>
      )}

      {vaultTarget && (
        <MediaVaultModal
          brandName={activeBrand.brandName}
          allowedBrandNames={allowedBrandNames}
          cloudWorkspaceId={cloudWorkspaceId}
          onSyncDriveFolderId={onSyncDriveFolderId}
          targetLabel={
            vaultTarget === 'single'
              ? singlePhotoStyle === 'torn-paper'
                ? 'Poster Tunggal — Foto 1 (Atas Sobekan)'
                : singlePhotoStyle === 'before-after'
                  ? 'Poster Tunggal — Foto 1 (Before)'
                  : 'Kartu Visual (Poster Tunggal)'
              : vaultTarget === 'single-secondary'
                ? singlePhotoStyle === 'before-after'
                  ? 'Poster Tunggal — Foto 2 (After)'
                  : 'Poster Tunggal — Foto 2 (Bawah Sobekan)'
                : vaultTarget === 'carousel-secondary'
                  ? (() => {
                      const idx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
                      const isBA = carouselSlides[idx]?.photoLayout === 'before-after';
                      return `Carousel Slide 0${idx + 1} — ${isBA ? 'Foto 2 (After)' : 'Foto 2 (Bawah Sobekan)'}`;
                    })()
                  : `Carousel Slide 0${Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1)) + 1}`
          }
          carouselSlideCount={vaultTarget === 'carousel' ? carouselSlides.length : undefined}
          contentContext={{
            title: item.title,
            channel: item.channel,
            contentType:
              aspectRatio === '9:16' && vaultTarget === 'single'
                ? 'Cover Reels / TikTok 9:16'
                : item.contentType,
            body: item.body,
            slideHeadlines:
              vaultTarget === 'carousel' ? carouselSlides.map((s) => s.headline) : undefined,
          }}
          onSelectPhoto={(asset) => {
            if (vaultTarget === 'single') {
              setBgPhotoSrc(asset.dataUrl);
              onNotify(`Foto "${asset.label}" dipasang ke Kartu Visual.`);
            } else if (vaultTarget === 'single-secondary') {
              setSingleSecondaryPhotoSrc(asset.dataUrl);
              onNotify(
                `Foto "${asset.label}" dipasang ke Slot Foto 2 (${singlePhotoStyle === 'before-after' ? 'After' : 'Bawah Sobekan'}).`
              );
            } else if (vaultTarget === 'carousel-secondary') {
              const targetIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
              const isBA = carouselSlides[targetIdx]?.photoLayout === 'before-after';
              handleUpdateCarouselSlide(targetIdx, {
                secondaryPhotoDataUrl: asset.dataUrl,
              });
              onNotify(
                `Foto "${asset.label}" dipasang ke Slot Foto 2 (${isBA ? 'After' : 'Bawah Sobekan'}) Slide 0${targetIdx + 1}.`
              );
            } else {
              const targetIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
              handleUpdateCarouselSlide(targetIdx, {
                photoDataUrl: asset.dataUrl,
                photoLayout: carouselSlides[targetIdx]?.photoLayout ?? 'split-top',
                photoFocusY: carouselSlides[targetIdx]?.photoFocusY ?? 35,
              });
              onNotify(`Foto "${asset.label}" dipasang ke Slide 0${targetIdx + 1}.`);
            }
          }}
          onFillCarouselSlides={
            vaultTarget === 'carousel'
              ? (selectedAssets) => {
                  setCarouselSlides((prev) =>
                    prev.map((slide, idx) =>
                      selectedAssets[idx]
                        ? {
                            ...slide,
                            preservedSavedImageUrl: undefined,
                            photoDataUrl: selectedAssets[idx].dataUrl,
                            photoLayout: slide.photoLayout ?? 'split-top',
                            photoFocusY: slide.photoFocusY ?? 35,
                          }
                        : slide
                    )
                  );
                  onNotify(
                    `${selectedAssets.length} foto dari Pustaka Foto otomatis dipasang ke Slide 01–0${selectedAssets.length}.`
                  );
                }
              : undefined
          }
          onNotify={onNotify}
          onClose={() => setVaultTarget(null)}
        />
      )}

      {promptDirectorTarget && (() => {
        const isSingle = promptDirectorTarget === 'single';
        const safeSlideIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
        const activeSlide = carouselSlides[safeSlideIdx];
        const modalAspectRatio: ImageAspectRatio = isSingle ? aspectRatio : carouselRatio;
        const modalLayoutContext = isSingle
          ? aspectRatio === '9:16' && reelsSafeZone
            ? 'reels-safe-zone'
            : 'poster-full'
          : (activeSlide?.photoLayout ?? 'split-top') === 'full-bg' ||
              activeSlide?.photoLayout === 'viral-hook'
            ? carouselRatio === '9:16'
              ? 'reels-safe-zone'
              : 'carousel-full-bg'
            : 'carousel-split-top';

        return (
          <PhotoPromptDirectorModal
            activeBrand={activeBrand}
            targetLabel={
              isSingle
                ? `Kartu Visual (${aspectRatio})`
                : `Carousel Slide 0${safeSlideIdx + 1} (${carouselRatio})`
            }
            headline={isSingle ? headline : activeSlide?.headline || headline}
            subcopy={isSingle ? subcopy : activeSlide?.body || subcopy}
            itemBody={item.body}
            contentTitle={item.title}
            channel={item.channel}
            aspectRatio={modalAspectRatio}
            layoutContext={modalLayoutContext}
            slideRole={isSingle ? 'single' : activeSlide?.role ?? 'content'}
            slideIndex={isSingle ? undefined : safeSlideIdx}
            slideTotal={isSingle ? undefined : carouselSlides.length}
            onSyncDriveFolderId={onSyncDriveFolderId}
            onUploadGeneratedPhoto={async (file, recommendedFocusY, saveToVault = true) => {
              if (file.size > 15 * 1024 * 1024) {
                throw new Error('Ukuran file foto maksimal 15 MB.');
              }
              const dataUrl = await resizePhotoFileToDataUrl(file);
              if (isSingle) {
                setBgPhotoSrc(dataUrl);
                setError(null);
              } else {
                handleUpdateCarouselSlide(safeSlideIdx, {
                  photoDataUrl: dataUrl,
                  photoLayout: activeSlide?.photoLayout ?? 'split-top',
                  photoFocusY: recommendedFocusY ?? activeSlide?.photoFocusY ?? 35,
                });
                setError(null);
              }

              let savedVaultNote = '';
              if (saveToVault) {
                try {
                  const vaultAsset = await processPhotoFileForVault(file, {
                    brandName: activeBrand.brandName,
                    category: 'Hasil Karya',
                  });
                  if (cloudWorkspaceId) {
                    const uploaded = await uploadQueueVisualMedia({
                      dataUrl: vaultAsset.dataUrl,
                      aspectRatio: modalAspectRatio,
                    });
                    const hostedUrl = uploaded.data?.imageUrl;
                    if (hostedUrl) {
                      await upsertCloudMediaVaultAsset(cloudWorkspaceId, {
                        id: vaultAsset.id,
                        brandName: vaultAsset.brandName,
                        label: vaultAsset.label,
                        category: vaultAsset.category,
                        imageUrl: hostedUrl,
                        thumbUrl: hostedUrl,
                        width: vaultAsset.width,
                        height: vaultAsset.height,
                      });
                      savedVaultNote = ' & disimpan ke Pustaka Cloud';
                    }
                  } else {
                    await saveMediaVaultAssets([vaultAsset]);
                    savedVaultNote = ' & disimpan ke Pustaka Foto';
                  }
                } catch {
                  // Photo is still attached to the poster even if background vault save fails
                }
              }

              onNotify(
                isSingle
                  ? `Foto hasil generate AI berhasil dipasang ke Kartu Visual${savedVaultNote}.`
                  : `Foto hasil generate AI berhasil dipasang ke Slide 0${safeSlideIdx + 1}${savedVaultNote}.`
              );
            }}
            onNotify={onNotify}
            onClose={() => setPromptDirectorTarget(null)}
          />
        );
      })()}

      {photoToVideoTarget && (() => {
        const isSingle = photoToVideoTarget === 'single';
        const safeSlideIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
        const activeSlide = carouselSlides[safeSlideIdx];

        return (
          <PhotoToVideoPromptModal
            activeBrand={activeBrand}
            targetLabel={
              isSingle
                ? `Kartu Visual (${aspectRatio})`
                : `Carousel Slide 0${safeSlideIdx + 1} (${carouselRatio})`
            }
            initialPhotoDataUrl={isSingle ? bgPhotoSrc : activeSlide?.photoDataUrl ?? null}
            aspectRatio={isSingle ? aspectRatio : carouselRatio}
            contextNote={isSingle ? headline : activeSlide?.headline || headline}
            onNotify={onNotify}
            onClose={() => setPhotoToVideoTarget(null)}
          />
        );
      })()}

      {posterAuditModalImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Audit Poster & Visual Value Proposition"
        >
          <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF6F0] border border-[#DDD4C7] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#162A47] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Eye className="w-4 h-4 text-[#F59E3F]" />
                <span>Audit Poster Visual Studio · Silent Selling Tester ({activeBrand.brandName})</span>
              </div>
              <button
                type="button"
                onClick={() => setPosterAuditModalImage(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tutup</span>
              </button>
            </div>
            <div className="p-5">
              <PosterVisualAuditPanel
                activeBrand={activeBrand}
                language={activeBrand.defaultLanguage}
                initialPosterDataUrl={posterAuditModalImage}
                initialPosterLabel={`${item.title.slice(0, 36)} (${aspectRatio})`}
                onCreateVisualStudioPoster={(audit) => {
                  const bestHeadline = audit.designerRevisionKit.headlineOptions[0] || headline;
                  const priceLine = audit.designerRevisionKit.priceAndCostPerUseBadges[0];
                  const trustLine = audit.designerRevisionKit.trustSignalReplacements[0];
                  const nextSubcopy = [
                    audit.designerRevisionKit.subheadlineProof,
                    priceLine ? `• ${priceLine}` : '',
                    trustLine ? `• ${trustLine}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  setAspectRatio('4:5');
                  setHeadline(bestHeadline);
                  setSubcopy(nextSubcopy.slice(0, 220));
                  setCtaText(audit.designerRevisionKit.footerCtaCopy.slice(0, 90));
                  if (priceLine) {
                    setBadgeText(priceLine.slice(0, 42));
                  }
                  setPosterAuditModalImage(null);
                  onNotify(
                    'Hasil revisi Headline, Sub-headline, Harga/Trust & Footer CTA langsung diterapkan ke kanvas Poster 4:5!'
                  );
                }}
                onNotify={onNotify}
              />
            </div>
          </div>
        </div>
      )}

      {carouselQcOpen && (
        <CarouselQcReviewModal
          brandName={activeBrand.brandName}
          aspectRatio={carouselRatio}
          captionText={item.body}
          slides={carouselSlides}
          slideThumbnails={carouselQcThumbnails}
          loading={carouselQcLoading}
          loadingPhase={carouselQcPhase}
          error={carouselQcError}
          result={carouselQcResult}
          selectedReviewer={carouselQcReviewer}
          cachedReviewers={
            carouselQcSignature === buildCarouselQcSignature()
              ? (Object.keys(carouselQcResultsByProvider) as CarouselQcReviewerProvider[])
              : []
          }
          appliedSlideNumbers={carouselQcAppliedSlides}
          onSelectReviewer={handleSelectCarouselQcReviewer}
          onRescan={() => handleRunCarouselQcReview(true, carouselQcReviewer)}
          onJumpToSlide={(slideIdx) => {
            setActiveSlideIndex(Math.max(0, Math.min(slideIdx, carouselSlides.length - 1)));
            setCarouselQcOpen(false);
          }}
          onApplySlideTextFix={handleApplyQcSlideTextFix}
          onApplyAllTextFixes={handleApplyAllQcTextFixes}
          onClose={() => setCarouselQcOpen(false)}
        />
      )}

      {/* Fullscreen Carousel Slide Zoom Inspector Lightbox */}
      {carouselLightboxOpen && (() => {
        const safeIdx = Math.min(activeSlideIndex, Math.max(0, carouselSlides.length - 1));
        const imgUrl = carouselPreviewUrls[safeIdx];
        if (!imgUrl) return null;
        return (
          <div
            className="fixed inset-0 z-50 bg-[#0B1526]/92 backdrop-blur-xs flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label={`Inspeksi Zoom Slide ${safeIdx + 1}`}
          >
            {/* Top Inspector Controls */}
            <div className="px-4 sm:px-6 py-3 bg-[#162A47] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 text-white">
                <span className="font-mono text-xs font-bold bg-white/10 px-2.5 py-1 rounded-md">
                  Slide 0{safeIdx + 1} / 0{carouselSlides.length}
                </span>
                <span className="hidden sm:inline text-xs text-white/75">
                  {RATIO_CONFIG[carouselRatio].hint} JPEG · {activeBrand.brandName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Slide Prev / Next */}
                <div className="flex items-center gap-1 mr-1">
                  <button
                    type="button"
                    disabled={safeIdx <= 0}
                    onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                    title="Slide sebelumnya (Panah Kiri)"
                    aria-label="Slide sebelumnya"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safeIdx >= carouselSlides.length - 1}
                    onClick={() =>
                      setActiveSlideIndex((prev) =>
                        Math.min(Math.max(0, carouselSlides.length - 1), prev + 1)
                      )
                    }
                    title="Slide berikutnya (Panah Kanan)"
                    aria-label="Slide berikutnya"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Zoom Out / Reset / Zoom In */}
                <button
                  type="button"
                  disabled={carouselLightboxZoom <= 75}
                  onClick={() => setCarouselLightboxZoom((z) => Math.max(75, z - 25))}
                  title="Perkecil (-)"
                  aria-label="Perkecil"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCarouselLightboxZoom(100)}
                  title="Reset zoom ke 100% (tombol 0)"
                  className="h-8 min-w-[56px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-mono text-xs font-bold transition-colors cursor-pointer"
                >
                  {carouselLightboxZoom}%
                </button>
                <button
                  type="button"
                  disabled={carouselLightboxZoom >= 300}
                  onClick={() => setCarouselLightboxZoom((z) => Math.min(300, z + 25))}
                  title="Perbesar (+)"
                  aria-label="Perbesar"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setCarouselLightboxOpen(false)}
                  className="ml-1 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#E87D1E] hover:bg-[#D26D14] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>

            {/* Draggable & Zoomable Fullscreen Canvas Area with Side Prev/Next Arrows */}
            <div className="relative flex-1 min-h-0 flex">
              <button
                type="button"
                disabled={safeIdx <= 0}
                onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                title="Slide sebelumnya (Panah Kiri)"
                aria-label="Slide sebelumnya"
                className="hidden sm:inline-flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-[#162A47]/85 hover:bg-[#1E385D] text-white border border-white/20 shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <div
                ref={lightboxScrollRef}
                onMouseDown={(e) => handleStartPreviewPan('lightbox', e)}
                onMouseMove={handleMovePreviewPan}
                onMouseUp={handleEndPreviewPan}
                onMouseLeave={handleEndPreviewPan}
                onWheel={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    setCarouselLightboxZoom((z) =>
                      e.deltaY < 0 ? Math.min(300, z + 25) : Math.max(75, z - 25)
                    );
                  }
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setCarouselLightboxOpen(false);
                  }
                }}
                className={`flex-1 overflow-auto p-6 sm:p-10 flex items-start select-none ${
                  carouselLightboxZoom > 100
                    ? isPanningPreview
                      ? 'justify-start cursor-grabbing'
                      : 'justify-start cursor-grab'
                    : 'justify-center cursor-zoom-in'
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`Inspeksi Zoom Slide ${safeIdx + 1}`}
                  draggable={false}
                  onDoubleClick={() =>
                    setCarouselLightboxZoom((z) => (z === 100 ? 200 : 100))
                  }
                  className={`${LIGHTBOX_ZOOM_WIDTH_CLASS[carouselLightboxZoom] ?? 'w-[420px] sm:w-[540px]'} max-w-none h-auto rounded-xl shadow-2xl border border-white/15 block transition-[width] duration-150 my-auto`}
                />
              </div>

              <button
                type="button"
                disabled={safeIdx >= carouselSlides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((prev) =>
                    Math.min(Math.max(0, carouselSlides.length - 1), prev + 1)
                  )
                }
                title="Slide berikutnya (Panah Kanan)"
                aria-label="Slide berikutnya"
                className="hidden sm:inline-flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-[#162A47]/85 hover:bg-[#1E385D] text-white border border-white/20 shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            <div className="px-4 py-2 bg-[#0F1E36] border-t border-white/10 text-center text-[11px] text-white/70 shrink-0">
              Klik ganda gambar untuk cepat beralih 100% ↔ 200% · Seret untuk menggeser saat diperbesar · Panah Kiri/Kanan ganti slide · ESC untuk tutup
            </div>
          </div>
        );
      })()}
    </div>
  );
}
