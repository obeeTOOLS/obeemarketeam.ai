import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  enableNetwork,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BRAND_BRAIN_PRESETS,
  NEUTRAL_STARTER_BRAND_ID,
  createNeutralStarterBrand,
  getWibTodayYmd,
  type ActiveAlgorithmPlaybook,
  type AlgorithmRadarOutput,
  type AlgorithmRadarPlatform,
  type ApprovalState,
  type AudienceVoiceOutput,
  type BrandBrain,
  type BrandCharacterAsset,
  type BrandResearchMemory,
  type CampaignKit,
  type CompetitorGapOutput,
  type ContentCalendarOutput,
  type ContentQueueItem,
  type PerformanceReportRecord,
  type QueueSnapshotRecord,
  type QueueVisualDraft,
  type ResearchRadarStore,
  type WebhookDispatchLog,
  type WebhookProfilesStore,
} from '../shared/marketingTypes';
import {
  auth,
  db,
  handleFirestoreError,
  isTransientFirestoreOfflineError,
  OperationType,
} from './firebase';
import {
  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
  loadSavedDriveFolderId,
  normalizeDriveFolderId,
  saveDriveFolderId,
} from './googleDriveAssets';
import type { MediaVaultAsset, MediaVaultCategory } from './mediaVault';
import { getLocalWorkspaceOwnerUid, setLocalWorkspaceOwnerUid } from './storage';

// Track original Firestore createdAt timestamps so updates preserve immutable createdAt verbatim
const knownCreatedAt = new Map<string, Timestamp>();
const knownSuperAdminWorkspaceUids = new Set<string>();

const CLOUD_SYNCED_UID_STORAGE_KEY = 'marketeam_ai_cloud_synced_uid_v1';
const STARTER_PRESET_BY_ID = new Map(BRAND_BRAIN_PRESETS.map((b) => [b.id, b]));

function hasDeviceSyncedUid(uid: string): boolean {
  try {
    return window.localStorage.getItem(CLOUD_SYNCED_UID_STORAGE_KEY) === uid;
  } catch {
    return false;
  }
}

function markDeviceSyncedUid(uid: string): void {
  try {
    window.localStorage.setItem(CLOUD_SYNCED_UID_STORAGE_KEY, uid);
  } catch {
    // ignore storage restrictions
  }
}

function isUntouchedStarterPreset(brand: BrandBrain): boolean {
  const preset = STARTER_PRESET_BY_ID.get(brand.id);
  if (!preset) return false;
  return (
    brand.brandName === preset.brandName &&
    brand.productDetails === preset.productDetails &&
    brand.usp === preset.usp
  );
}

function sanitizeSyncImageUrl(url: string | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  return trimmed.length <= 2000 ? trimmed : null;
}

function sanitizeVisualDraftForCloud(
  draft: QueueVisualDraft | undefined
): Record<string, unknown> | null {
  if (!draft || typeof draft !== 'object') return null;
  const clean: Record<string, unknown> = {
    mode: draft.mode === 'carousel' ? 'carousel' : 'studio',
    theme: clampString(draft.theme, 40, 'brand-guideline'),
    layoutStyle: clampString(draft.layoutStyle, 40, 'bold-split'),
    fontStyle: clampString(draft.fontStyle, 40, 'bold-impact'),
    savedAt: clampString(draft.savedAt, 64, new Date().toISOString()),
  };

  if (draft.single && typeof draft.single === 'object') {
    const s = draft.single;
    const singleClean: Record<string, unknown> = {
      aspectRatio: VALID_RATIOS.has(s.aspectRatio) ? s.aspectRatio : '4:5',
      ...(s.photoStyle ? { photoStyle: clampString(s.photoStyle, 32) } : {}),
      badgeText: clampString(s.badgeText, 80),
      headline: clampString(s.headline, 400),
      subcopy: clampString(s.subcopy, 1200),
      ctaText: clampString(s.ctaText, 120),
      reelsSafeZone: Boolean(s.reelsSafeZone),
      bgOverlayTone: clampString(s.bgOverlayTone, 32, 'brand-accent'),
      bgOverlayOpacity: Math.max(0, Math.min(100, Math.round(Number(s.bgOverlayOpacity) || 0))),
      bgTextTone: clampString(s.bgTextTone, 32, 'auto'),
    };
    const safeBgPhoto = sanitizeSyncImageUrl(s.bgPhotoUrl);
    if (safeBgPhoto) singleClean.bgPhotoUrl = safeBgPhoto;
    const safeSecondaryPhoto = sanitizeSyncImageUrl(s.secondaryPhotoUrl);
    if (safeSecondaryPhoto) singleClean.secondaryPhotoUrl = safeSecondaryPhoto;
    if (s.tornPosition) singleClean.tornPosition = clampString(s.tornPosition, 16);
    if (typeof s.beforeLabel === 'string' && s.beforeLabel.trim()) {
      singleClean.beforeLabel = clampString(s.beforeLabel.trim(), 60);
    }
    if (typeof s.afterLabel === 'string' && s.afterLabel.trim()) {
      singleClean.afterLabel = clampString(s.afterLabel.trim(), 60);
    }
    if (s.splitDirection) singleClean.splitDirection = clampString(s.splitDirection, 16);
    if (typeof s.statValue === 'string' && s.statValue.trim()) {
      singleClean.statValue = clampString(s.statValue.trim(), 40);
    }
    if (typeof s.photoFocusY === 'number' && Number.isFinite(s.photoFocusY)) {
      singleClean.photoFocusY = Math.max(0, Math.min(100, Math.round(s.photoFocusY)));
    }
    if (typeof s.photoCredit === 'string' && s.photoCredit.trim()) {
      singleClean.photoCredit = clampString(s.photoCredit.trim(), 160);
    }
    if (s.textPosition) singleClean.textPosition = clampString(s.textPosition, 16);
    if (s.textAlign) singleClean.textAlign = clampString(s.textAlign, 16);
    if (typeof s.bgOverlayCustomColor === 'string' && s.bgOverlayCustomColor.trim()) {
      singleClean.bgOverlayCustomColor = clampString(s.bgOverlayCustomColor.trim(), 20);
    }
    clean.single = singleClean;
  }

  if (draft.carousel && typeof draft.carousel === 'object' && Array.isArray(draft.carousel.slides)) {
    const cleanSlides = draft.carousel.slides.slice(0, 12).map((slide, idx) => {
      const slideClean: Record<string, unknown> = {
        id: clampString(slide?.id, 64, `slide-${idx + 1}`),
        role:
          slide?.role === 'cover' || slide?.role === 'cta' || slide?.role === 'content'
            ? slide.role
            : idx === 0
              ? 'cover'
              : 'content',
        kicker: clampString(slide?.kicker, 120),
        headline: clampString(slide?.headline, 400),
        body: clampString(slide?.body, 1400),
      };
      if (typeof slide?.subheadline === 'string' && slide.subheadline.trim()) {
        slideClean.subheadline = clampString(slide.subheadline.trim(), 240);
      }
      const safePhoto = sanitizeSyncImageUrl(slide?.photoDataUrl);
      if (safePhoto) slideClean.photoDataUrl = safePhoto;
      const safeSecondaryPhoto = sanitizeSyncImageUrl(slide?.secondaryPhotoDataUrl);
      if (safeSecondaryPhoto) slideClean.secondaryPhotoDataUrl = safeSecondaryPhoto;
      if (typeof slide?.speakerName === 'string' && slide.speakerName.trim()) {
        slideClean.speakerName = clampString(slide.speakerName.trim(), 160);
      }
      if (typeof slide?.photoCredit === 'string' && slide.photoCredit.trim()) {
        slideClean.photoCredit = clampString(slide.photoCredit.trim(), 160);
      }
      if (slide?.photoLayout) slideClean.photoLayout = clampString(slide.photoLayout, 32);
      if (typeof slide?.photoOnlyWatermark === 'boolean') {
        slideClean.photoOnlyWatermark = slide.photoOnlyWatermark;
      }
      if (typeof slide?.storyStickerHint === 'string' && slide.storyStickerHint.trim()) {
        slideClean.storyStickerHint = clampString(slide.storyStickerHint.trim(), 160);
      }
      if (typeof slide?.photoFocusY === 'number' && Number.isFinite(slide.photoFocusY)) {
        slideClean.photoFocusY = Math.max(0, Math.min(100, Math.round(slide.photoFocusY)));
      }
      if (slide?.textPosition) slideClean.textPosition = clampString(slide.textPosition, 16);
      if (slide?.textAlign) slideClean.textAlign = clampString(slide.textAlign, 16);
      if (slide?.bodyAlign) slideClean.bodyAlign = clampString(slide.bodyAlign, 16);
      if (slide?.bodyLineSpacing) {
        slideClean.bodyLineSpacing = clampString(slide.bodyLineSpacing, 16);
      }
      if (slide?.bodyScale) slideClean.bodyScale = clampString(slide.bodyScale, 16);
      if (slide?.slideBgTone) slideClean.slideBgTone = clampString(slide.slideBgTone, 24);
      if (slide?.overlayTone) slideClean.overlayTone = clampString(slide.overlayTone, 24);
      if (typeof slide?.overlayCustomColor === 'string' && slide.overlayCustomColor.trim()) {
        slideClean.overlayCustomColor = clampString(slide.overlayCustomColor.trim(), 20);
      }
      if (slide?.overlayIntensity) slideClean.overlayIntensity = clampString(slide.overlayIntensity, 16);
      if (typeof slide?.overlayOpacity === 'number' && Number.isFinite(slide.overlayOpacity)) {
        slideClean.overlayOpacity = Math.max(0, Math.min(100, Math.round(slide.overlayOpacity)));
      }
      if (slide?.textTone) slideClean.textTone = clampString(slide.textTone, 24);
      if (slide?.fontScale) slideClean.fontScale = clampString(slide.fontScale, 16);
      if (
        typeof slide?.customFontScalePercent === 'number' &&
        Number.isFinite(slide.customFontScalePercent)
      ) {
        slideClean.customFontScalePercent = Math.max(
          70,
          Math.min(220, Math.round(slide.customFontScalePercent))
        );
      }
      const safePreserved = sanitizeSyncImageUrl(slide?.preservedSavedImageUrl);
      if (safePreserved) slideClean.preservedSavedImageUrl = safePreserved;
      const safeRenderedUrl = sanitizeSyncImageUrl(slide?.renderedImageUrl);
      if (safeRenderedUrl) slideClean.renderedImageUrl = safeRenderedUrl;
      if (typeof slide?.renderedHash === 'string' && slide.renderedHash.trim()) {
        slideClean.renderedHash = clampString(slide.renderedHash.trim(), 48);
      }
      return slideClean;
    });
    if (cleanSlides.length > 0) {
      clean.carousel = {
        aspectRatio: VALID_RATIOS.has(draft.carousel.aspectRatio)
          ? draft.carousel.aspectRatio
          : '4:5',
        slides: cleanSlides,
      };
    }
  }

  return clean;
}

export function clearKnownCloudTimestamps(): void {
  knownCreatedAt.clear();
}

export function sanitizeFirestoreId(raw: string, prefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  const trimmed = str.length > maxLen ? str.slice(0, maxLen) : str;
  return trimmed;
}

function clampNonEmpty(value: unknown, maxLen: number, fallback: string): string {
  const str = typeof value === 'string' ? value.trim() : '';
  const safe = str.length > 0 ? str : fallback;
  return safe.length > maxLen ? safe.slice(0, maxLen) : safe;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    !(value instanceof Timestamp) &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function timestampToIso(value: unknown, fallbackIso?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallbackIso ?? new Date().toISOString();
}

const SAFE_CHAR_THUMB_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizeCharacterAssetsForCloud(assets: BrandCharacterAsset[]): Record<string, unknown>[] {
  return stripUndefinedDeep(
    assets.slice(0, 8).map((c, idx) => {
      const thumbRaw = typeof c.thumbnailDataUrl === 'string' ? c.thumbnailDataUrl.trim() : '';
      const safeThumb =
        thumbRaw.length > 0 && thumbRaw.length <= 60_000 && SAFE_CHAR_THUMB_RE.test(thumbRaw)
          ? thumbRaw
          : undefined;
      return {
        id: clampNonEmpty(c.id, 80, `char_${idx + 1}`),
        name: clampNonEmpty(c.name, 80, 'Karakter'),
        roleLabel: clampString(c.roleLabel, 80),
        referenceHint: clampString(c.referenceHint, 160) || undefined,
        thumbnailDataUrl: safeThumb,
        dnaPromptEn: clampString(c.dnaPromptEn, 1200),
        dnaSummaryId: clampString(c.dnaSummaryId, 600),
        wardrobeSignature: clampString(c.wardrobeSignature, 320),
        antiDriftRules: clampString(c.antiDriftRules, 420),
        flowIngredientTip: clampString(c.flowIngredientTip, 360),
        updatedAt: clampNonEmpty(c.updatedAt, 64, new Date().toISOString()),
      };
    })
  );
}

function buildBrandPayload(
  brand: BrandBrain,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(brand.id, 'brand');
  const competitors = Array.isArray(brand.competitors)
    ? brand.competitors
        .map((c) => clampString(c, 120).trim())
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandName: clampNonEmpty(brand.brandName, 120, 'Brand'),
    industryNiche: clampString(brand.industryNiche, 300),
    productDetails: clampString(brand.productDetails, 4000),
    usp: clampString(brand.usp, 2000),
    targetAudience: stripUndefinedDeep({
      demographics: clampString(brand.targetAudience?.demographics, 600),
      psychographics: clampString(brand.targetAudience?.psychographics, 800),
      corePainPoints: Array.isArray(brand.targetAudience?.corePainPoints)
        ? brand.targetAudience.corePainPoints.map((p) => clampString(p, 240)).slice(0, 15)
        : [],
    }),
    toneOfVoice: stripUndefinedDeep({
      style: clampString(brand.toneOfVoice?.style, 500),
      doUse: Array.isArray(brand.toneOfVoice?.doUse)
        ? brand.toneOfVoice.doUse.map((d) => clampString(d, 200)).slice(0, 20)
        : [],
      avoidWords: Array.isArray(brand.toneOfVoice?.avoidWords)
        ? brand.toneOfVoice.avoidWords.map((w) => clampString(w, 120)).slice(0, 30)
        : [],
    }),
    competitors,
    defaultLanguage: brand.defaultLanguage === 'en' ? 'en' : 'id',
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (
    brand.brandMode === 'personal' ||
    brand.brandMode === 'community' ||
    brand.brandMode === 'business'
  ) {
    payload.brandMode = brand.brandMode;
  }
  if (brand.personalProfile) {
    payload.personalProfile = stripUndefinedDeep(brand.personalProfile);
  }
  if (Array.isArray(brand.showcaseProjects)) {
    payload.showcaseProjects = stripUndefinedDeep(brand.showcaseProjects.slice(0, 25));
  }
  if (Array.isArray(brand.characterAssets)) {
    payload.characterAssets = sanitizeCharacterAssetsForCloud(brand.characterAssets);
  }
  if (Array.isArray(brand.knowledgeDocs)) {
    payload.knowledgeDocs = stripUndefinedDeep(
      brand.knowledgeDocs.slice(0, 10).map((doc, idx) => ({
        id: clampNonEmpty(doc.id, 80, `kdoc-${idx + 1}`),
        fileName: clampString(doc.fileName, 140),
        docTitle: clampNonEmpty(doc.docTitle, 140, 'Dokumen Brand'),
        category:
          doc.category === 'brandbook' ||
          doc.category === 'company-profile' ||
          doc.category === 'product-catalog'
            ? doc.category
            : 'other',
        uploadedAt: clampNonEmpty(doc.uploadedAt, 64, new Date().toISOString()),
        brandStoryAndOverview: clampString(doc.brandStoryAndOverview, 1600),
        brandValues: Array.isArray(doc.brandValues)
          ? doc.brandValues.map((v) => clampString(v, 180)).filter(Boolean).slice(0, 10)
          : [],
        taglines: Array.isArray(doc.taglines)
          ? doc.taglines.map((t) => clampString(t, 180)).filter(Boolean).slice(0, 8)
          : [],
        keyProductsOrServices: Array.isArray(doc.keyProductsOrServices)
          ? doc.keyProductsOrServices.map((p) => clampString(p, 220)).filter(Boolean).slice(0, 12)
          : [],
        visualAndPhotoGuidelines: clampString(doc.visualAndPhotoGuidelines, 1200),
        keyFactsAndProofPoints: Array.isArray(doc.keyFactsAndProofPoints)
          ? doc.keyFactsAndProofPoints.map((f) => clampString(f, 240)).filter(Boolean).slice(0, 12)
          : [],
      }))
    );
  }
  if (brand.valuePropositionArchitecture) {
    const vpa = brand.valuePropositionArchitecture;
    payload.valuePropositionArchitecture = stripUndefinedDeep({
      updatedAt: clampNonEmpty(vpa.updatedAt, 64, new Date().toISOString()),
      sourceMode:
        vpa.sourceMode === 'url-screenshot-audit' || vpa.sourceMode === 'new-brand-deep-research'
          ? vpa.sourceMode
          : 'manual',
      readinessScore:
        typeof vpa.readinessScore === 'number' && Number.isFinite(vpa.readinessScore)
          ? Math.max(0, Math.min(100, Math.round(vpa.readinessScore)))
          : undefined,
      segmentPropositions: Array.isArray(vpa.segmentPropositions)
        ? vpa.segmentPropositions.slice(0, 4).map((seg) => ({
            segmentName: clampString(seg.segmentName, 120),
            targetBuyer: clampString(seg.targetBuyer, 260),
            jobsToBeDone: clampString(seg.jobsToBeDone, 320),
            biggestDoubt: clampString(seg.biggestDoubt, 280),
            vpFormulaSentence: clampString(seg.vpFormulaSentence, 480),
            measurableProofPoints: Array.isArray(seg.measurableProofPoints)
              ? seg.measurableProofPoints.map((p) => clampString(p, 220)).filter(Boolean).slice(0, 6)
              : [],
          }))
        : [],
      rationalValue: vpa.rationalValue
        ? {
            hasPricingData: Boolean(vpa.rationalValue.hasPricingData),
            costPerUseSummary: clampString(vpa.rationalValue.costPerUseSummary, 420),
            comparisonVsCheap: clampString(vpa.rationalValue.comparisonVsCheap, 320),
            comparisonVsExpensive: clampString(vpa.rationalValue.comparisonVsExpensive, 320),
            kotlerFourCosts: {
              money: clampString(vpa.rationalValue.kotlerFourCosts?.money, 240),
              time: clampString(vpa.rationalValue.kotlerFourCosts?.time, 240),
              energy: clampString(vpa.rationalValue.kotlerFourCosts?.energy, 240),
              risk: clampString(vpa.rationalValue.kotlerFourCosts?.risk, 240),
            },
          }
        : undefined,
      emotionalAndCompliance: vpa.emotionalAndCompliance
        ? {
            emotionalPromise: clampString(vpa.emotionalAndCompliance.emotionalPromise, 360),
            physicalProofBindings: Array.isArray(vpa.emotionalAndCompliance.physicalProofBindings)
              ? vpa.emotionalAndCompliance.physicalProofBindings
                  .map((x) => clampString(x, 220))
                  .filter(Boolean)
                  .slice(0, 8)
              : [],
            ethicsAndComplianceGuardrails: Array.isArray(
              vpa.emotionalAndCompliance.ethicsAndComplianceGuardrails
            )
              ? vpa.emotionalAndCompliance.ethicsAndComplianceGuardrails
                  .map((x) => clampString(x, 240))
                  .filter(Boolean)
                  .slice(0, 8)
              : [],
            itemsToVerifyByClient: Array.isArray(vpa.emotionalAndCompliance.itemsToVerifyByClient)
              ? vpa.emotionalAndCompliance.itemsToVerifyByClient
                  .map((x) => clampString(x, 220))
                  .filter(Boolean)
                  .slice(0, 10)
              : [],
          }
        : undefined,
      threeTestsCheck: vpa.threeTestsCheck
        ? {
            soWhat: {
              verdict: clampString(vpa.threeTestsCheck.soWhat?.verdict, 32),
              reason: clampString(vpa.threeTestsCheck.soWhat?.reason, 320),
            },
            canBeDisputed: {
              verdict: clampString(vpa.threeTestsCheck.canBeDisputed?.verdict, 32),
              reason: clampString(vpa.threeTestsCheck.canBeDisputed?.reason, 320),
            },
            canCompetitorCopy: {
              verdict: clampString(vpa.threeTestsCheck.canCompetitorCopy?.verdict, 32),
              reason: clampString(vpa.threeTestsCheck.canCompetitorCopy?.reason, 320),
            },
          }
        : undefined,
      fourTouchpoints: vpa.fourTouchpoints
        ? {
            bioIgTiktok: clampString(vpa.fourTouchpoints.bioIgTiktok, 480),
            marketplaceProductTitle: clampString(vpa.fourTouchpoints.marketplaceProductTitle, 320),
            photoSlide1To3AndPackaging: clampString(
              vpa.fourTouchpoints.photoSlide1To3AndPackaging,
              900
            ),
            whatsappAdminGreetingScript: clampString(
              vpa.fourTouchpoints.whatsappAdminGreetingScript,
              900
            ),
          }
        : undefined,
    });
  }
  if (brand.researchMemory && typeof brand.researchMemory === 'object') {
    const rm = brand.researchMemory;
    payload.researchMemory = stripUndefinedDeep({
      updatedAt: clampNonEmpty(rm.updatedAt, 64, new Date().toISOString()),
      competitorOverview: rm.competitorOverview
        ? clampString(rm.competitorOverview, 500)
        : undefined,
      competitorBlindspots: Array.isArray(rm.competitorBlindspots)
        ? rm.competitorBlindspots.map((s) => clampString(s, 220)).filter(Boolean).slice(0, 6)
        : [],
      winningGapAngles: Array.isArray(rm.winningGapAngles)
        ? rm.winningGapAngles.map((s) => clampString(s, 260)).filter(Boolean).slice(0, 6)
        : [],
      audienceVerbatimPhrases: Array.isArray(rm.audienceVerbatimPhrases)
        ? rm.audienceVerbatimPhrases.map((s) => clampString(s, 140)).filter(Boolean).slice(0, 10)
        : [],
      audienceTopQuestions: Array.isArray(rm.audienceTopQuestions)
        ? rm.audienceTopQuestions.map((s) => clampString(s, 240)).filter(Boolean).slice(0, 8)
        : [],
      risingTopics: Array.isArray(rm.risingTopics)
        ? rm.risingTopics.map((s) => clampString(s, 120)).filter(Boolean).slice(0, 8)
        : [],
      algorithmRules: Array.isArray(rm.algorithmRules)
        ? rm.algorithmRules.map((s) => clampString(s, 220)).filter(Boolean).slice(0, 8)
        : [],
      sourcesCount:
        typeof rm.sourcesCount === 'number' && Number.isFinite(rm.sourcesCount)
          ? Math.max(0, Math.min(500, Math.round(rm.sourcesCount)))
          : undefined,
    });
  }
  if (brand.visualIdentity) {
    const cleanVisual = { ...brand.visualIdentity };
    if (cleanVisual.logoDataUrl && cleanVisual.logoDataUrl.length > 350_000) {
      delete cleanVisual.logoDataUrl;
    }
    payload.visualIdentity = stripUndefinedDeep(cleanVisual);
  }

  return payload;
}

const VALID_AGENTS = new Set([
  'orchestrator',
  'researcher',
  'copywriter',
  'ads',
  'seo',
  'analyst',
]);
const VALID_STATUSES = new Set([
  'Draft',
  'In Production',
  'Approved',
  'Scheduled',
  'Published',
]);
const VALID_RATIOS = new Set(['1:1', '4:5', '9:16', '16:9']);

function buildQueueItemPayload(
  item: ContentQueueItem,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(item.id, 'q');
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandName: clampNonEmpty(item.brandName, 120, 'Brand'),
    title: clampNonEmpty(item.title, 300, 'Tanpa Judul'),
    agentSource: VALID_AGENTS.has(item.agentSource) ? item.agentSource : 'copywriter',
    channel: clampNonEmpty(item.channel, 100, 'Instagram'),
    contentType: clampNonEmpty(item.contentType, 160, 'Konten'),
    body: clampString(item.body, 40000),
    metadataSummary: clampString(item.metadataSummary, 400),
    status: VALID_STATUSES.has(item.status) ? item.status : 'Draft',
    scheduledFor: clampString(item.scheduledFor, 64),
    revisionCount: Math.max(0, Math.min(10000, Math.round(Number(item.revisionCount) || 0))),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.campaignId) {
    payload.campaignId = clampString(item.campaignId, 128);
  }
  if (item.scheduledTime) {
    payload.scheduledTime = clampString(item.scheduledTime, 10);
  }
  if (typeof item.autoPublishEnabled === 'boolean') {
    payload.autoPublishEnabled = item.autoPublishEnabled;
  }
  if (item.autoPublishError) {
    payload.autoPublishError = clampString(item.autoPublishError, 300);
  }
  if (item.autoPublishLockId) {
    payload.autoPublishLockId = clampString(item.autoPublishLockId, 128);
  }
  if (
    typeof item.autoPublishLockedUntil === 'number' &&
    Number.isFinite(item.autoPublishLockedUntil) &&
    item.autoPublishLockedUntil >= 0
  ) {
    payload.autoPublishLockedUntil = Math.min(
      9_999_999_999_999,
      Math.round(item.autoPublishLockedUntil)
    );
  }
  if (item.cloudScheduleMessageId && item.cloudScheduleMessageId.trim()) {
    payload.cloudScheduleMessageId = clampString(item.cloudScheduleMessageId.trim(), 128);
  }
  if (item.cloudScheduleAtIso && item.cloudScheduleAtIso.trim()) {
    payload.cloudScheduleAtIso = clampString(item.cloudScheduleAtIso.trim(), 64);
  }
  if (item.publishedAt) {
    payload.publishedAt = clampString(item.publishedAt, 64);
  }
  if (item.publishedUrl) {
    payload.publishedUrl = clampString(item.publishedUrl, 500);
  }
  if (item.mediaType === 'image' || item.mediaType === 'video' || item.mediaType === 'carousel') {
    payload.mediaType = item.mediaType;
  }
  const safeVideoUrl = sanitizeSyncImageUrl(item.videoUrl);
  if (safeVideoUrl) {
    payload.videoUrl = safeVideoUrl;
  }
  if (
    typeof item.videoDurationSec === 'number' &&
    Number.isFinite(item.videoDurationSec) &&
    item.videoDurationSec >= 0
  ) {
    payload.videoDurationSec = Math.min(3600, Math.round(item.videoDurationSec));
  }
  if (item.leadCtaKeyword && item.leadCtaKeyword.trim()) {
    payload.leadCtaKeyword = clampString(item.leadCtaKeyword.trim(), 80);
  }
  if (Array.isArray(item.publishTargets) && item.publishTargets.length > 0) {
    const cleanTargets = Array.from(
      new Set(
        item.publishTargets.filter((t) => t === 'instagram_reels' || t === 'tiktok')
      )
    ).slice(0, 4);
    if (cleanTargets.length > 0) {
      payload.publishTargets = cleanTargets;
    }
  }
  if (item.tiktokCaption && item.tiktokCaption.trim()) {
    payload.tiktokCaption = clampString(item.tiktokCaption, 4000);
  }
  const safeImageUrl = sanitizeSyncImageUrl(item.imageUrl);
  if (safeImageUrl) {
    payload.imageUrl = safeImageUrl;
  }
  if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0) {
    const safeCarouselUrls = item.carouselImageUrls
      .map((u) => sanitizeSyncImageUrl(u))
      .filter((u): u is string => Boolean(u))
      .slice(0, 12);
    if (safeCarouselUrls.length > 0) {
      payload.carouselImageUrls = safeCarouselUrls;
    }
  }
  if (item.imageAspectRatio && VALID_RATIOS.has(item.imageAspectRatio)) {
    payload.imageAspectRatio = item.imageAspectRatio;
  }
  const safeVisualDraft = sanitizeVisualDraftForCloud(item.visualDraft);
  if (safeVisualDraft) {
    payload.visualDraft = safeVisualDraft;
  }
  if (Array.isArray(item.instagramUserTags) && item.instagramUserTags.length > 0) {
    const cleanTags = item.instagramUserTags
      .map((tag) => ({
        username: String(tag?.username || '')
          .trim()
          .replace(/^@+/, '')
          .replace(/[^a-zA-Z0-9._]/g, '')
          .slice(0, 30),
        x: Math.max(0.05, Math.min(0.95, Number(tag?.x) || 0.5)),
        y: Math.max(0.05, Math.min(0.95, Number(tag?.y) || 0.5)),
      }))
      .filter((tag) => tag.username.length > 0)
      .slice(0, 20);
    if (cleanTags.length > 0) {
      payload.instagramUserTags = cleanTags;
    }
  }
  if (Array.isArray(item.instagramCollaborators) && item.instagramCollaborators.length > 0) {
    const cleanCollabs = Array.from(
      new Set(
        item.instagramCollaborators
          .map((u) =>
            String(u || '')
              .trim()
              .replace(/^@+/, '')
              .replace(/[^a-zA-Z0-9._]/g, '')
              .slice(0, 30)
          )
          .filter(Boolean)
      )
    ).slice(0, 3);
    if (cleanCollabs.length > 0) {
      payload.instagramCollaborators = cleanCollabs;
    }
  }
  if (
    item.approvalState === 'none' ||
    item.approvalState === 'pending_review' ||
    item.approvalState === 'approved' ||
    item.approvalState === 'changes_requested'
  ) {
    payload.approvalState = item.approvalState;
  }
  if (typeof item.reviewNotes === 'string' && item.reviewNotes.trim().length > 0) {
    payload.reviewNotes = clampString(item.reviewNotes.trim(), 2000);
  }
  if (typeof item.reviewedBy === 'string' && item.reviewedBy.trim().length > 0) {
    payload.reviewedBy = clampString(item.reviewedBy.trim(), 120);
  }
  if (typeof item.reviewedAt === 'string' && item.reviewedAt.trim().length > 0) {
    payload.reviewedAt = clampString(item.reviewedAt.trim(), 64);
  }
  const safePostPerf = sanitizePostPerformanceForCloud(item.postPerformance);
  if (safePostPerf) {
    payload.postPerformance = safePostPerf;
  }

  return payload;
}

function sanitizePostPerformanceForCloud(
  raw: ContentQueueItem['postPerformance']
): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const status =
    raw.status === 'winning' || raw.status === 'average' || raw.status === 'underperform'
      ? raw.status
      : 'average';
  const loggedAt =
    typeof raw.loggedAt === 'string' && raw.loggedAt.trim().length > 0
      ? clampString(raw.loggedAt.trim(), 64)
      : new Date().toISOString();
  const out: Record<string, unknown> = {
    status,
    loggedAt,
  };
  if (typeof raw.views === 'number' && Number.isFinite(raw.views) && raw.views >= 0) {
    out.views = Math.min(100_000_000, Math.round(raw.views));
  }
  if (typeof raw.holdRate3sPct === 'number' && Number.isFinite(raw.holdRate3sPct) && raw.holdRate3sPct >= 0) {
    out.holdRate3sPct = Math.min(100, Number(raw.holdRate3sPct.toFixed(2)));
  }
  if (typeof raw.saveRatePct === 'number' && Number.isFinite(raw.saveRatePct) && raw.saveRatePct >= 0) {
    out.saveRatePct = Math.min(100, Number(raw.saveRatePct.toFixed(2)));
  }
  if (typeof raw.commentRatePct === 'number' && Number.isFinite(raw.commentRatePct) && raw.commentRatePct >= 0) {
    out.commentRatePct = Math.min(100, Number(raw.commentRatePct.toFixed(2)));
  }
  if (typeof raw.ctrPct === 'number' && Number.isFinite(raw.ctrPct) && raw.ctrPct >= 0) {
    out.ctrPct = Math.min(100, Number(raw.ctrPct.toFixed(2)));
  }
  if (typeof raw.autoEvaluatedReason === 'string' && raw.autoEvaluatedReason.trim().length > 0) {
    out.autoEvaluatedReason = clampString(raw.autoEvaluatedReason.trim(), 300);
  }
  if (typeof raw.notes === 'string' && raw.notes.trim().length > 0) {
    out.notes = clampString(raw.notes.trim(), 500);
  }
  return out;
}

function buildCampaignPayload(
  kit: CampaignKit,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(kit.id, 'cmp');
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandId: clampNonEmpty(kit.brandId, 128, 'brand'),
    brandName: clampNonEmpty(kit.brandName, 120, 'Brand'),
    goal: clampNonEmpty(kit.goal, 1000, 'Kampanye'),
    adObjective:
      kit.adObjective === 'Traffic' || kit.adObjective === 'Leads' || kit.adObjective === 'Sales'
        ? kit.adObjective
        : 'Leads',
    language: kit.language === 'en' ? 'en' : 'id',
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (kit.orchestratorBrief) payload.orchestratorBrief = stripUndefinedDeep(kit.orchestratorBrief);
  if (kit.marketResearch) payload.marketResearch = stripUndefinedDeep(kit.marketResearch);
  if (kit.contentStrategy) payload.contentStrategy = stripUndefinedDeep(kit.contentStrategy);
  if (kit.performanceAds) payload.performanceAds = stripUndefinedDeep(kit.performanceAds);
  if (kit.seoContent) payload.seoContent = stripUndefinedDeep(kit.seoContent);
  if (kit.revisionCounts && typeof kit.revisionCounts === 'object') {
    const cleanCounts: Record<string, number> = {};
    for (const [key, val] of Object.entries(kit.revisionCounts)) {
      if (VALID_AGENTS.has(key) && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        cleanCounts[key] = Math.min(1000, Math.round(val));
      }
    }
    if (Object.keys(cleanCounts).length > 0) {
      payload.revisionCounts = cleanCounts;
    }
  }

  return payload;
}

function buildCalendarPayload(
  brandId: string,
  cal: ContentCalendarOutput,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
  const slots = Array.isArray(cal.slots) ? cal.slots.slice(0, 60) : [];
  const todayWib = getWibTodayYmd();
  const derivedStartDate = slots[0]?.scheduledDate || todayWib;
  return {
    brandId: safeBrandId,
    ownerId: uid,
    monthTheme: clampNonEmpty(cal.monthTheme, 300, 'Kalender Konten'),
    startDate: clampNonEmpty(derivedStartDate, 32, todayWib),
    strategyNote: clampString(cal.strategySummary, 2000),
    slots: stripUndefinedDeep(slots),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildPerformanceReportPayload(
  report: PerformanceReportRecord,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(report.id, 'rep');
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandId: clampNonEmpty(report.brandId, 128, 'brand'),
    brandName: clampNonEmpty(report.brandName, 120, 'Brand'),
    mode:
      report.mode === 'organic'
        ? 'organic'
        : report.mode === 'brand-consistency'
          ? 'brand-consistency'
          : 'paid',
    title: clampNonEmpty(report.title, 300, 'Laporan Audit Performa'),
    channel: clampNonEmpty(report.channel, 120, 'Instagram'),
    periodLabel: clampString(report.periodLabel, 80),
    metricsSummary: clampString(report.metricsSummary, 500),
    analysis: stripUndefinedDeep(report.analysis),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (report.paidMetrics) {
    payload.paidMetrics = stripUndefinedDeep(report.paidMetrics);
  }
  if (report.organicMetrics) {
    payload.organicMetrics = stripUndefinedDeep(report.organicMetrics);
  }
  if (report.brandConsistencyAudit) {
    payload.brandConsistencyAudit = stripUndefinedDeep(report.brandConsistencyAudit);
  }

  return payload;
}

export interface WorkspaceMetaCloudData {
  activeBrandId: string;
  workspaceName?: string;
  driveFolderId?: string;
  webhookProfiles?: WebhookProfilesStore;
  webhookLogs?: WebhookDispatchLog[];
  algorithmPlaybook?: ActiveAlgorithmPlaybook;
  isSuperAdminWorkspace?: boolean;
}

export interface LocalWorkspaceBundle {
  brands: BrandBrain[];
  activeBrandId: string;
  campaigns: CampaignKit[];
  queue: ContentQueueItem[];
  calendarsByBrand: Record<string, ContentCalendarOutput>;
  performanceReports?: PerformanceReportRecord[];
  webhookProfiles: WebhookProfilesStore;
  webhookLogs: WebhookDispatchLog[];
}

interface CloudCollectionIds {
  brandIds: Set<string>;
  queueIds: Set<string>;
  campaignIds: Set<string>;
  calendarBrandIds: Set<string>;
  reportIds: Set<string>;
}

async function fetchExistingCloudIdsAndTimestamps(uid: string): Promise<CloudCollectionIds> {
  const loadIds = async (
    sub: 'brands' | 'queue' | 'campaigns' | 'calendars' | 'performanceReports'
  ) => {
    const path = `workspaces/${uid}/${sub}`;
    try {
      const snap = await getDocs(
        query(collection(db, 'workspaces', uid, sub), where('ownerId', '==', uid))
      );
      const ids = new Set<string>();
      snap.forEach((docSnap) => {
        ids.add(docSnap.id);
        const createdTs = docSnap.data()?.createdAt;
        if (createdTs instanceof Timestamp) {
          knownCreatedAt.set(`${path}/${docSnap.id}`, createdTs);
        }
      });
      return ids;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const [brandIds, queueIds, campaignIds, calendarBrandIds, reportIds] = await Promise.all([
    loadIds('brands'),
    loadIds('queue'),
    loadIds('campaigns'),
    loadIds('calendars'),
    loadIds('performanceReports'),
  ]);

  return { brandIds, queueIds, campaignIds, calendarBrandIds, reportIds };
}

function hasConfiguredWebhooks(profiles?: WebhookProfilesStore): boolean {
  if (!profiles) return false;
  if (profiles.shared?.url?.trim()) return true;
  return Object.values(profiles.byBrand || {}).some(
    (entry) => Boolean(entry?.url?.trim()) || Boolean(entry?.accountTag?.trim())
  );
}

export async function ensureCloudWorkspaceInitialized(
  uid: string,
  localData: LocalWorkspaceBundle,
  options?: { isSuperAdmin?: boolean; ownerDisplayName?: string; blockLocalMigration?: boolean }
): Promise<{ migratedFromLocal: boolean; mergedFromLocal: boolean; itemCount: number }> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);

  const localOwnerUid = getLocalWorkspaceOwnerUid();
  const isCrossAccountLocalResidue = Boolean(
    options?.blockLocalMigration || (localOwnerUid && localOwnerUid !== uid)
  );

  let existingRootSnap;
  let lastRootErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      existingRootSnap = await getDoc(rootRef);
      lastRootErr = null;
      break;
    } catch (err) {
      lastRootErr = err;
      if (attempt < 2 && isTransientFirestoreOfflineError(err)) {
        try {
          await enableNetwork(db);
        } catch {
          // ignore network toggle failure
        }
        await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 1200));
        continue;
      }
      handleFirestoreError(err, OperationType.GET, rootPath);
    }
  }
  if (!existingRootSnap) {
    handleFirestoreError(lastRootErr ?? new Error('Failed to load workspace root'), OperationType.GET, rootPath);
  }

  if (existingRootSnap.exists()) {
    const data = existingRootSnap.data();
    if (data?.createdAt instanceof Timestamp) {
      knownCreatedAt.set(rootPath, data.createdAt);
    }
    if (data?.isSuperAdminWorkspace === true) {
      knownSuperAdminWorkspaceUids.add(uid);
    } else if (options?.isSuperAdmin) {
      knownSuperAdminWorkspaceUids.add(uid);
      try {
        await updateDoc(rootRef, {
          isSuperAdminWorkspace: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Could not stamp isSuperAdminWorkspace flag:', err);
      }
    }

    // If this browser/device has already synced with this account before, OR if local storage
    // contains data from a different user account (or non-SuperAdmin returning user), Cloud is
    // strictly authoritative so data from another account can NEVER bleed across workspaces.
    if (hasDeviceSyncedUid(uid) || isCrossAccountLocalResidue || !options?.isSuperAdmin) {
      // Safe auto-promotion: if this SAME owner has configured webhooks locally that never made it
      // to Cloud yet, push them to Cloud atomically so switching devices/logging out won't lose them.
      const cloudWebhooks = data?.webhookProfiles as WebhookProfilesStore | undefined;
      if (
        !isCrossAccountLocalResidue &&
        localOwnerUid === uid &&
        !hasConfiguredWebhooks(cloudWebhooks) &&
        hasConfiguredWebhooks(localData.webhookProfiles)
      ) {
        try {
          await saveCloudWebhookProfiles(uid, localData.webhookProfiles);
        } catch (err) {
          console.warn('Auto-promote local webhookProfiles to Cloud skipped:', err);
        }
      }
      markDeviceSyncedUid(uid);
      setLocalWorkspaceOwnerUid(uid);
      return { migratedFromLocal: false, mergedFromLocal: false, itemCount: 0 };
    }

    // First-time sign-in for Super Admin on a new device:
    // non-destructively merge any local Brands, Campaigns, Queue items, Calendars, and Webhooks
    // that do not yet exist in Cloud so ZERO local work is lost!
    const existingCloud = await fetchExistingCloudIdsAndTimestamps(uid);
    const cloudLooksEmpty =
      existingCloud.campaignIds.size === 0 && existingCloud.queueIds.size === 0;

    const brandsToMerge = localData.brands.filter((brand) => {
      const safeId = sanitizeFirestoreId(brand.id, 'brand');
      if (safeId === NEUTRAL_STARTER_BRAND_ID && existingCloud.brandIds.size > 0) {
        return false;
      }
      if (!existingCloud.brandIds.has(safeId)) {
        return existingCloud.brandIds.size === 0 || !isUntouchedStarterPreset(brand);
      }
      // If cloud was initialized by an empty device with starter presets, preserve edited starter brand
      return cloudLooksEmpty && STARTER_PRESET_BY_ID.has(brand.id) && !isUntouchedStarterPreset(brand);
    });

    const queueToMerge = localData.queue.filter(
      (item) => !existingCloud.queueIds.has(sanitizeFirestoreId(item.id, 'q'))
    );

    const campaignsToMerge = localData.campaigns.filter(
      (kit) => !existingCloud.campaignIds.has(sanitizeFirestoreId(kit.id, 'cmp'))
    );

    const calendarsToMerge: Record<string, ContentCalendarOutput> = {};
    for (const [brandId, cal] of Object.entries(localData.calendarsByBrand || {})) {
      const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
      if (!existingCloud.calendarBrandIds.has(safeBrandId)) {
        calendarsToMerge[brandId] = cal;
      }
    }

    const reportsToMerge = (localData.performanceReports ?? []).filter(
      (rep) => !existingCloud.reportIds.has(sanitizeFirestoreId(rep.id, 'rep'))
    );

    const uploaded = await uploadBundleItemsToCloud(
      uid,
      {
        brands: brandsToMerge,
        activeBrandId: localData.activeBrandId,
        campaigns: campaignsToMerge,
        queue: queueToMerge,
        calendarsByBrand: calendarsToMerge,
        performanceReports: reportsToMerge,
        webhookProfiles: localData.webhookProfiles,
        webhookLogs: localData.webhookLogs,
      },
      { skipTimestampPrime: true }
    );

    // Also merge activeBrandId / webhookProfiles if Cloud currently has empty/default values
    const cloudWebhooks = data?.webhookProfiles as WebhookProfilesStore | undefined;
    const shouldMergeWebhooks =
      !hasConfiguredWebhooks(cloudWebhooks) && hasConfiguredWebhooks(localData.webhookProfiles);
    const cloudActiveBrandId = String(data?.activeBrandId || '');
    const localActiveBrandId = sanitizeFirestoreId(localData.activeBrandId, 'brand');
    const shouldUpdateActiveBrand =
      (STARTER_PRESET_BY_ID.has(cloudActiveBrandId) || !cloudActiveBrandId) &&
      Boolean(localActiveBrandId) &&
      !STARTER_PRESET_BY_ID.has(localActiveBrandId) &&
      localActiveBrandId !== NEUTRAL_STARTER_BRAND_ID;

    if (shouldMergeWebhooks || shouldUpdateActiveBrand) {
      await saveCloudWorkspaceMeta(uid, {
        activeBrandId: shouldUpdateActiveBrand ? localActiveBrandId : cloudActiveBrandId || localActiveBrandId,
        driveFolderId: normalizeDriveFolderId(
          typeof data?.driveFolderId === 'string' && data.driveFolderId.trim()
            ? data.driveFolderId
            : loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID
        ),
        webhookProfiles: shouldMergeWebhooks ? localData.webhookProfiles : cloudWebhooks,
        webhookLogs: Array.isArray(data?.webhookLogs)
          ? (data.webhookLogs as WebhookDispatchLog[])
          : localData.webhookLogs,
      });
    }

    markDeviceSyncedUid(uid);
    setLocalWorkspaceOwnerUid(uid);
    return {
      migratedFromLocal: false,
      mergedFromLocal: uploaded > 0 || shouldMergeWebhooks || shouldUpdateActiveBrand,
      itemCount: uploaded,
    };
  }

  // Brand-new Cloud Workspace:
  // For non-SuperAdmin SaaS users (Trial/Starter/Pro/Agensi) OR any cross-account browser state,
  // ALWAYS provision a strictly clean, isolated 1-brand workspace (zero queue/campaign/webhook/Drive bleed).
  if (!options?.isSuperAdmin || isCrossAccountLocalResidue) {
    const starterBrand = createNeutralStarterBrand(options?.ownerDisplayName);
    const cleanBundle: LocalWorkspaceBundle = {
      brands: [starterBrand],
      activeBrandId: starterBrand.id,
      campaigns: [],
      queue: [],
      calendarsByBrand: {},
      performanceReports: [],
      webhookProfiles: {
        shared: { provider: 'make', url: '', authHeader: 'none', accountTag: '' },
        byBrand: {},
      },
      webhookLogs: [],
    };

    const rootPayload: Record<string, unknown> = {
      ownerId: uid,
      activeBrandId: starterBrand.id,
      webhookProfiles: stripUndefinedDeep(cleanBundle.webhookProfiles),
      webhookLogs: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (options?.isSuperAdmin) {
      rootPayload.isSuperAdminWorkspace = true;
      knownSuperAdminWorkspaceUids.add(uid);
    }

    try {
      await setDoc(rootRef, rootPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, rootPath);
    }

    try {
      const fresh = await getDoc(rootRef);
      const createdTs = fresh.data()?.createdAt;
      if (createdTs instanceof Timestamp) {
        knownCreatedAt.set(rootPath, createdTs);
      }
    } catch {
      // will be populated by onSnapshot immediately
    }

    await uploadBundleItemsToCloud(uid, cleanBundle, { skipTimestampPrime: true });
    markDeviceSyncedUid(uid);
    setLocalWorkspaceOwnerUid(uid);
    return { migratedFromLocal: false, mergedFromLocal: false, itemCount: 0 };
  }

  // First time signing in as Super Admin on a brand-new workspace: migrate local device data
  const safeActiveBrandId = sanitizeFirestoreId(
    localData.activeBrandId || localData.brands[0]?.id || NEUTRAL_STARTER_BRAND_ID,
    'brand'
  );

  const rootPayload: Record<string, unknown> = {
    ownerId: uid,
    activeBrandId: safeActiveBrandId,
    driveFolderId: clampString(loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID, 128),
    webhookProfiles: stripUndefinedDeep(localData.webhookProfiles),
    webhookLogs: stripUndefinedDeep((localData.webhookLogs ?? []).slice(0, 40)),
    isSuperAdminWorkspace: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  knownSuperAdminWorkspaceUids.add(uid);

  try {
    await setDoc(rootRef, rootPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, rootPath);
  }

  try {
    const fresh = await getDoc(rootRef);
    const createdTs = fresh.data()?.createdAt;
    if (createdTs instanceof Timestamp) {
      knownCreatedAt.set(rootPath, createdTs);
    }
  } catch {
    // will be populated by onSnapshot immediately
  }

  const uploaded = await uploadBundleItemsToCloud(uid, localData, { skipTimestampPrime: true });
  markDeviceSyncedUid(uid);
  setLocalWorkspaceOwnerUid(uid);
  return { migratedFromLocal: true, mergedFromLocal: false, itemCount: uploaded };
}

export async function uploadBundleItemsToCloud(
  uid: string,
  localData: LocalWorkspaceBundle,
  options?: { skipTimestampPrime?: boolean }
): Promise<number> {
  // Ensure existing Firestore createdAt timestamps are known before batch writes so updates pass immutable rules
  if (!options?.skipTimestampPrime) {
    await fetchExistingCloudIdsAndTimestamps(uid);
  }

  type WriteOp = {
    path: string;
    ref: ReturnType<typeof doc>;
    buildPayload: (createdTs?: Timestamp) => Record<string, unknown>;
  };

  const brandOps: WriteOp[] = localData.brands.map((brand) => {
    const safeId = sanitizeFirestoreId(brand.id, 'brand');
    const path = `workspaces/${uid}/brands/${safeId}`;
    return {
      path,
      ref: doc(db, 'workspaces', uid, 'brands', safeId),
      buildPayload: (createdTs) => buildBrandPayload(brand, uid, createdTs),
    };
  });

  const queueOps: WriteOp[] = localData.queue.map((item) => {
    const safeId = sanitizeFirestoreId(item.id, 'q');
    const path = `workspaces/${uid}/queue/${safeId}`;
    return {
      path,
      ref: doc(db, 'workspaces', uid, 'queue', safeId),
      buildPayload: (createdTs) => buildQueueItemPayload(item, uid, createdTs),
    };
  });

  const campaignOps: WriteOp[] = localData.campaigns.slice(0, 20).map((kit) => {
    const safeId = sanitizeFirestoreId(kit.id, 'cmp');
    const path = `workspaces/${uid}/campaigns/${safeId}`;
    return {
      path,
      ref: doc(db, 'workspaces', uid, 'campaigns', safeId),
      buildPayload: (createdTs) => buildCampaignPayload(kit, uid, createdTs),
    };
  });

  const calendarOps: WriteOp[] = Object.entries(localData.calendarsByBrand || {}).map(
    ([brandId, cal]) => {
      const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
      const path = `workspaces/${uid}/calendars/${safeBrandId}`;
      return {
        path,
        ref: doc(db, 'workspaces', uid, 'calendars', safeBrandId),
        buildPayload: (createdTs) => buildCalendarPayload(safeBrandId, cal, uid, createdTs),
      };
    }
  );

  const reportOps: WriteOp[] = (localData.performanceReports ?? []).slice(0, 60).map((report) => {
    const safeId = sanitizeFirestoreId(report.id, 'rep');
    const path = `workspaces/${uid}/performanceReports/${safeId}`;
    return {
      path,
      ref: doc(db, 'workspaces', uid, 'performanceReports', safeId),
      buildPayload: (createdTs) => buildPerformanceReportPayload(report, uid, createdTs),
    };
  });

  // Commit each collection with bounded parallel single-document writes (brands first!) so every
  // document gets its own full Firestore Security Rules expression budget (avoiding the 1,000-expr
  // per-batch limit) and one legacy doc can NEVER roll back Brand Brains or other items.
  const groups: WriteOp[][] = [brandOps, queueOps, campaignOps, calendarOps, reportOps];
  const CONCURRENCY = 6;
  let committedCount = 0;
  const errorHolder: { first: { err: unknown; path: string } | null } = { first: null };

  for (const ops of groups) {
    for (let i = 0; i < ops.length; i += CONCURRENCY) {
      const slice = ops.slice(i, i + CONCURRENCY);
      await Promise.all(
        slice.map(async (op) => {
          try {
            let createdTs = knownCreatedAt.get(op.path);
            if (!createdTs) {
              try {
                const snap = await getDoc(op.ref);
                if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
                  createdTs = snap.data()?.createdAt as Timestamp;
                  knownCreatedAt.set(op.path, createdTs);
                }
              } catch {
                // proceed with new createdAt
              }
            }
            await setDoc(op.ref, op.buildPayload(createdTs));
            committedCount += 1;
          } catch (docErr) {
            // One retry with authoritative server createdAt if permission-denied
            const code = (docErr as { code?: string })?.code;
            if (code === 'permission-denied') {
              try {
                const serverSnap = await getDocFromServer(op.ref);
                const freshCreated =
                  serverSnap.exists() && serverSnap.data()?.createdAt instanceof Timestamp
                    ? (serverSnap.data()?.createdAt as Timestamp)
                    : undefined;
                if (freshCreated) knownCreatedAt.set(op.path, freshCreated);
                await setDoc(op.ref, op.buildPayload(freshCreated));
                committedCount += 1;
                return;
              } catch (retryErr) {
                console.error(`Cloud sync skipped failed doc (${op.path}):`, retryErr);
                if (!errorHolder.first) {
                  errorHolder.first = { err: retryErr, path: op.path };
                }
                return;
              }
            }
            console.error(`Cloud sync skipped failed doc (${op.path}):`, docErr);
            if (!errorHolder.first) {
              errorHolder.first = { err: docErr, path: op.path };
            }
          }
        })
      );
    }
  }

  if (committedCount === 0 && errorHolder.first) {
    handleFirestoreError(errorHolder.first.err, OperationType.WRITE, errorHolder.first.path);
  }

  return committedCount;
}

export function normalizeWebhookProfilesForCloud(
  raw?: Partial<WebhookProfilesStore> | null
): WebhookProfilesStore {
  const validProvider = (p: unknown): WebhookProfilesStore['shared']['provider'] =>
    p === 'n8n' || p === 'zapier' || p === 'custom' ? p : 'make';
  const validAuth = (a: unknown): WebhookProfilesStore['shared']['authHeader'] =>
    a === 'Authorization' || a === 'X-API-Key' || a === 'X-Webhook-Secret' ? a : 'none';

  const sharedRaw = raw?.shared;
  const shared: WebhookProfilesStore['shared'] = {
    provider: validProvider(sharedRaw?.provider),
    url: clampString(typeof sharedRaw?.url === 'string' ? sharedRaw.url.trim() : '', 1000),
    authHeader: validAuth(sharedRaw?.authHeader),
    accountTag: clampString(
      typeof sharedRaw?.accountTag === 'string' ? sharedRaw.accountTag.trim() : '',
      120
    ),
  };

  const byBrand: WebhookProfilesStore['byBrand'] = {};
  if (raw?.byBrand && typeof raw.byBrand === 'object') {
    for (const [brandId, entry] of Object.entries(raw.byBrand)) {
      if (!brandId || !entry || typeof entry !== 'object') continue;
      byBrand[clampString(brandId, 128)] = {
        mode: entry.mode === 'dedicated' ? 'dedicated' : 'shared',
        provider: validProvider(entry.provider),
        url: clampString(typeof entry.url === 'string' ? entry.url.trim() : '', 1000),
        authHeader: validAuth(entry.authHeader),
        accountTag: clampString(
          typeof entry.accountTag === 'string' ? entry.accountTag.trim() : '',
          120
        ),
      };
    }
  }

  return { shared, byBrand };
}

export async function saveCloudWebhookProfiles(
  uid: string,
  profiles: WebhookProfilesStore,
  fallbackActiveBrandId?: string
): Promise<WebhookProfilesStore> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  const cleanProfiles = stripUndefinedDeep(normalizeWebhookProfilesForCloud(profiles));

  try {
    await updateDoc(rootRef, {
      webhookProfiles: cleanProfiles,
      updatedAt: serverTimestamp(),
    });
    return cleanProfiles;
  } catch (err) {
    const code = (err as { code?: string })?.code;
    // Only fall back to creating the workspace root if it truly does not exist yet
    if (code === 'not-found') {
      await saveCloudWorkspaceMeta(uid, {
        activeBrandId: fallbackActiveBrandId || NEUTRAL_STARTER_BRAND_ID,
        webhookProfiles: cleanProfiles,
      });
      return cleanProfiles;
    }
    handleFirestoreError(err, OperationType.UPDATE, rootPath);
  }
}

export async function saveCloudWebhookLogs(
  uid: string,
  logs: WebhookDispatchLog[]
): Promise<void> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  const cleanLogs = stripUndefinedDeep(logs.slice(0, 40));

  try {
    await updateDoc(rootRef, {
      webhookLogs: cleanLogs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, rootPath);
  }
}

export async function fetchCloudWebhookProfiles(
  uid: string
): Promise<{
  webhookProfiles: WebhookProfilesStore;
  webhookLogs: WebhookDispatchLog[];
  exists: boolean;
}> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  try {
    const snap = await getDocFromServer(rootRef);
    if (!snap.exists()) {
      return {
        webhookProfiles: normalizeWebhookProfilesForCloud(null),
        webhookLogs: [],
        exists: false,
      };
    }
    const data = snap.data();
    return {
      webhookProfiles: normalizeWebhookProfilesForCloud(
        data?.webhookProfiles as Partial<WebhookProfilesStore> | undefined
      ),
      webhookLogs: Array.isArray(data?.webhookLogs)
        ? (data.webhookLogs as WebhookDispatchLog[])
        : [],
      exists: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, rootPath);
  }
}

export async function saveCloudWorkspaceMeta(
  uid: string,
  meta: WorkspaceMetaCloudData
): Promise<void> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  let createdTs = knownCreatedAt.get(rootPath);
  let existingAlgorithmPlaybook: ActiveAlgorithmPlaybook | undefined = meta.algorithmPlaybook;
  let existingWebhookProfiles: WebhookProfilesStore | undefined = meta.webhookProfiles;
  let existingWebhookLogs: WebhookDispatchLog[] | undefined = meta.webhookLogs;
  let fetchedFresh = false;

  const needsCloudWebhookPreservation =
    !meta.webhookProfiles || !hasConfiguredWebhooks(meta.webhookProfiles);

  if (
    !createdTs ||
    !knownSuperAdminWorkspaceUids.has(uid) ||
    !existingAlgorithmPlaybook ||
    needsCloudWebhookPreservation ||
    !existingWebhookLogs
  ) {
    fetchedFresh = true;
    try {
      const snap = await getDoc(rootRef);
      if (snap.exists()) {
        const d = snap.data();
        if (d?.createdAt instanceof Timestamp) {
          createdTs = d.createdAt as Timestamp;
          knownCreatedAt.set(rootPath, createdTs);
        }
        if (d?.isSuperAdminWorkspace === true) {
          knownSuperAdminWorkspaceUids.add(uid);
        }
        if (!existingAlgorithmPlaybook && d?.algorithmPlaybook && typeof d.algorithmPlaybook === 'object') {
          existingAlgorithmPlaybook = d.algorithmPlaybook as ActiveAlgorithmPlaybook;
        }
        // Never let an unrelated metadata write (e.g. brand creation/starter kit) wipe an
        // already-configured Cloud webhookProfiles with empty/stale local state!
        const cloudWh = d?.webhookProfiles as WebhookProfilesStore | undefined;
        if (
          cloudWh &&
          typeof cloudWh === 'object' &&
          (!existingWebhookProfiles ||
            (!hasConfiguredWebhooks(existingWebhookProfiles) && hasConfiguredWebhooks(cloudWh)))
        ) {
          existingWebhookProfiles = normalizeWebhookProfilesForCloud(cloudWh);
        }
        if (
          Array.isArray(d?.webhookLogs) &&
          (!existingWebhookLogs || (existingWebhookLogs.length === 0 && d.webhookLogs.length > 0))
        ) {
          existingWebhookLogs = d.webhookLogs as WebhookDispatchLog[];
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, rootPath);
    }
  }

  const buildRootPayload = (ts?: Timestamp) => {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      activeBrandId: sanitizeFirestoreId(meta.activeBrandId, 'brand'),
      driveFolderId: clampString(
        normalizeDriveFolderId(
          meta.driveFolderId || loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID
        ),
        128
      ),
      createdAt: ts ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof meta.workspaceName === 'string' && meta.workspaceName.trim()) {
      payload.workspaceName = clampString(meta.workspaceName.trim(), 120);
    }
    if (existingWebhookProfiles) {
      payload.webhookProfiles = stripUndefinedDeep(
        normalizeWebhookProfilesForCloud(existingWebhookProfiles)
      );
    }
    if (existingWebhookLogs) {
      payload.webhookLogs = stripUndefinedDeep(existingWebhookLogs.slice(0, 40));
    }
    if (existingAlgorithmPlaybook) {
      payload.algorithmPlaybook = sanitizeAlgorithmPlaybookForCloud(existingAlgorithmPlaybook);
    }
    if (meta.isSuperAdminWorkspace || knownSuperAdminWorkspaceUids.has(uid)) {
      payload.isSuperAdminWorkspace = true;
    }
    return payload;
  };

  try {
    await setDoc(rootRef, buildRootPayload(createdTs));
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (!fetchedFresh && code === 'permission-denied') {
      try {
        const snap = await getDoc(rootRef);
        if (snap.exists()) {
          const d = snap.data();
          const freshCreated = d?.createdAt instanceof Timestamp ? (d.createdAt as Timestamp) : createdTs;
          if (freshCreated) knownCreatedAt.set(rootPath, freshCreated);
          if (d?.isSuperAdminWorkspace === true) knownSuperAdminWorkspaceUids.add(uid);
          if (!existingAlgorithmPlaybook && d?.algorithmPlaybook && typeof d.algorithmPlaybook === 'object') {
            existingAlgorithmPlaybook = d.algorithmPlaybook as ActiveAlgorithmPlaybook;
          }
          const cloudWh = d?.webhookProfiles as WebhookProfilesStore | undefined;
          if (
            cloudWh &&
            typeof cloudWh === 'object' &&
            (!existingWebhookProfiles ||
              (!hasConfiguredWebhooks(existingWebhookProfiles) && hasConfiguredWebhooks(cloudWh)))
          ) {
            existingWebhookProfiles = normalizeWebhookProfilesForCloud(cloudWh);
          }
          if (
            Array.isArray(d?.webhookLogs) &&
            (!existingWebhookLogs || (existingWebhookLogs.length === 0 && d.webhookLogs.length > 0))
          ) {
            existingWebhookLogs = d.webhookLogs as WebhookDispatchLog[];
          }
          await setDoc(rootRef, buildRootPayload(freshCreated));
          return;
        }
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.UPDATE, rootPath);
      }
    }
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, rootPath);
  }
}

function sanitizeAlgorithmPlaybookForCloud(
  playbook: ActiveAlgorithmPlaybook
): ActiveAlgorithmPlaybook {
  return {
    enabled: Boolean(playbook.enabled),
    updatedAt: clampString(playbook.updatedAt || new Date().toISOString(), 64),
    rules: (Array.isArray(playbook.rules) ? playbook.rules : []).slice(0, 20).map((r, idx) => ({
      id: clampString(r.id || `rule_${idx + 1}`, 64),
      platform: r.platform || 'Semua Platform',
      rule: clampString(r.rule || '', 240),
      sourceDate: r.sourceDate ? clampString(r.sourceDate, 40) : '',
      active: Boolean(r.active),
    })),
  };
}

export async function saveCloudAlgorithmPlaybook(
  uid: string,
  playbook: ActiveAlgorithmPlaybook
): Promise<void> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  const cleanPlaybook = sanitizeAlgorithmPlaybookForCloud(playbook);
  try {
    await updateDoc(rootRef, {
      algorithmPlaybook: cleanPlaybook,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, rootPath);
  }
}

export async function upsertCloudResearchReport(
  uid: string,
  params: {
    kind: 'algorithm' | 'competitor_gap' | 'audience_voice';
    scopeKey: string;
    brandId?: string;
    payload: AlgorithmRadarOutput | CompetitorGapOutput | AudienceVoiceOutput;
  }
): Promise<void> {
  const safeScope = params.scopeKey.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const reportId = sanitizeFirestoreId(`${params.kind}_${safeScope || 'default'}`, 'res');
  const docPath = `workspaces/${uid}/researchReports/${reportId}`;
  const docRef = doc(db, 'workspaces', uid, 'researchReports', reportId);

  let existingCreated = knownCreatedAt.get(docPath);
  if (!existingCreated) {
    try {
      const snap = await getDoc(docRef);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        existingCreated = snap.data().createdAt as Timestamp;
        knownCreatedAt.set(docPath, existingCreated);
      }
    } catch {
      // ignore pre-read miss on create
    }
  }

  const docPayload: Record<string, unknown> = {
    id: reportId,
    ownerId: uid,
    kind: params.kind,
    scopeKey: clampString(params.scopeKey, 128),
    payload: stripUndefinedDeep(params.payload),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.brandId?.trim()) {
    docPayload.brandId = clampString(params.brandId.trim(), 128);
  }

  try {
    await setDoc(docRef, docPayload);
  } catch (err) {
    handleFirestoreError(err, existingCreated ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

export async function saveCloudDriveFolderId(uid: string, folderId: string): Promise<void> {
  const safeFolder = clampString(normalizeDriveFolderId(folderId), 128);
  if (!safeFolder) return;
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  try {
    await updateDoc(rootRef, {
      driveFolderId: safeFolder,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, rootPath);
  }
}

export async function updateCloudBrandAsEditor(
  workspaceId: string,
  brand: BrandBrain
): Promise<void> {
  const safeId = sanitizeFirestoreId(brand.id, 'brand');
  const path = `workspaces/${workspaceId}/brands/${safeId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'brands', safeId);

  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (Array.isArray(brand.showcaseProjects)) {
    patch.showcaseProjects = stripUndefinedDeep(brand.showcaseProjects.slice(0, 25));
  }
  if (Array.isArray(brand.characterAssets)) {
    patch.characterAssets = sanitizeCharacterAssetsForCloud(brand.characterAssets);
  }
  if (brand.visualIdentity) {
    const cleanVisual = { ...brand.visualIdentity };
    if (cleanVisual.logoDataUrl && cleanVisual.logoDataUrl.length > 350_000) {
      delete cleanVisual.logoDataUrl;
    }
    patch.visualIdentity = stripUndefinedDeep(cleanVisual);
  }

  try {
    await updateDoc(ref, patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertCloudBrand(uid: string, brand: BrandBrain): Promise<void> {
  const safeId = sanitizeFirestoreId(brand.id, 'brand');
  const path = `workspaces/${uid}/brands/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'brands', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildBrandPayload(brand, uid, createdTs));
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'permission-denied') {
      let retryOp = OperationType.UPDATE;
      try {
        await recoverAuthAndWorkspaceRoot(uid);
        const serverSnap = await getDocFromServer(ref);
        if (serverSnap.exists()) {
          const serverData = serverSnap.data();
          if (serverData?.createdAt instanceof Timestamp) {
            const freshCreated = serverData.createdAt as Timestamp;
            knownCreatedAt.set(path, freshCreated);
            await setDoc(ref, buildBrandPayload(brand, uid, freshCreated));
            return;
          }
          // Self-heal legacy brand doc missing a Timestamp createdAt
          knownCreatedAt.delete(path);
          await setDoc(ref, buildBrandPayload(brand, uid, undefined));
          return;
        }
        retryOp = OperationType.CREATE;
        knownCreatedAt.delete(path);
        await setDoc(ref, buildBrandPayload(brand, uid, undefined));
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, retryOp, path);
      }
    }
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudBrand(uid: string, brandId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(brandId, 'brand');
  const path = `workspaces/${uid}/brands/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'brands', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

interface RecoveryDiagnosticResult {
  workspaceExists: boolean;
  isOwnWorkspace: boolean;
  hasSuperAdminFlag: boolean;
  jwtHasEmail: boolean;
  jwtEmailVerified: boolean;
  jwtProvider: string;
  jwtIsSuperAdmin: boolean;
  subscriptionState: 'none' | 'active' | 'expired' | 'suspended' | 'unknown';
}

const ALLOWED_QUEUE_DOC_KEYS = new Set<string>([
  'id',
  'ownerId',
  'campaignId',
  'brandName',
  'title',
  'agentSource',
  'channel',
  'contentType',
  'body',
  'metadataSummary',
  'status',
  'scheduledFor',
  'scheduledTime',
  'autoPublishEnabled',
  'autoPublishError',
  'autoPublishLockId',
  'autoPublishLockedUntil',
  'cloudScheduleMessageId',
  'cloudScheduleAtIso',
  'publishedAt',
  'publishedUrl',
  'mediaType',
  'videoUrl',
  'videoDurationSec',
  'leadCtaKeyword',
  'publishTargets',
  'tiktokCaption',
  'imageUrl',
  'carouselImageUrls',
  'imageAspectRatio',
  'visualDraft',
  'instagramUserTags',
  'instagramCollaborators',
  'approvalState',
  'reviewNotes',
  'reviewedBy',
  'reviewedAt',
  'postPerformance',
  'revisionCount',
  'createdAt',
  'updatedAt',
]);

async function inspectAuthJwtClaims(): Promise<{
  jwtHasEmail: boolean;
  jwtEmailVerified: boolean;
  jwtProvider: string;
  jwtEmailLower: string;
}> {
  if (!auth.currentUser) {
    return {
      jwtHasEmail: false,
      jwtEmailVerified: false,
      jwtProvider: 'none',
      jwtEmailLower: '',
    };
  }
  try {
    const tokenResult = await auth.currentUser.getIdTokenResult(true);
    const claims = tokenResult.claims as Record<string, unknown>;
    const firebaseClaim =
      claims.firebase && typeof claims.firebase === 'object'
        ? (claims.firebase as Record<string, unknown>)
        : {};
    const provider =
      typeof firebaseClaim.sign_in_provider === 'string'
        ? firebaseClaim.sign_in_provider
        : 'unknown';
    const directEmail = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : '';
    const identities =
      firebaseClaim.identities && typeof firebaseClaim.identities === 'object'
        ? (firebaseClaim.identities as Record<string, unknown>)
        : {};
    const idEmails = Array.isArray(identities.email) ? identities.email : [];
    const identityEmail =
      typeof idEmails[0] === 'string' ? idEmails[0].trim().toLowerCase() : '';
    const resolvedEmail = directEmail || identityEmail;
    return {
      jwtHasEmail: resolvedEmail.length >= 3,
      jwtEmailVerified: claims.email_verified === true || provider === 'google.com',
      jwtProvider: provider,
      jwtEmailLower: resolvedEmail,
    };
  } catch {
    return {
      jwtHasEmail: Boolean(auth.currentUser.email),
      jwtEmailVerified: Boolean(auth.currentUser.emailVerified),
      jwtProvider: 'unknown',
      jwtEmailLower: (auth.currentUser.email || '').trim().toLowerCase(),
    };
  }
}

async function recoverAuthAndWorkspaceRoot(uid: string): Promise<RecoveryDiagnosticResult> {
  const jwt = await inspectAuthJwtClaims();
  const isOwnWorkspace = auth.currentUser?.uid === uid;
  const emailLower =
    jwt.jwtEmailLower ||
    (
      auth.currentUser?.email ||
      auth.currentUser?.providerData?.find((p) => p?.email)?.email ||
      ''
    )
      .trim()
      .toLowerCase();
  const isSuperAdminAccount = emailLower === 'obeetools@gmail.com';
  const jwtIsSuperAdmin = jwt.jwtHasEmail && jwt.jwtEmailVerified && jwt.jwtEmailLower === 'obeetools@gmail.com';

  let subscriptionState: RecoveryDiagnosticResult['subscriptionState'] = 'unknown';
  try {
    const subSnap = await getDocFromServer(doc(db, 'subscriptions', uid));
    if (!subSnap.exists()) {
      subscriptionState = 'none';
    } else {
      const subData = subSnap.data();
      if (subData?.status !== 'active') {
        subscriptionState = 'suspended';
      } else if (
        !(subData?.expiresAt instanceof Timestamp) ||
        subData.expiresAt.toMillis() <= Date.now()
      ) {
        subscriptionState = 'expired';
      } else {
        subscriptionState = 'active';
      }
    }
  } catch {
    subscriptionState = 'unknown';
  }

  const rootRef = doc(db, 'workspaces', uid);
  try {
    const rootSnap = await getDocFromServer(rootRef);
    if (!rootSnap.exists()) {
      if (!isOwnWorkspace) {
        return {
          workspaceExists: false,
          isOwnWorkspace: false,
          hasSuperAdminFlag: false,
          jwtHasEmail: jwt.jwtHasEmail,
          jwtEmailVerified: jwt.jwtEmailVerified,
          jwtProvider: jwt.jwtProvider,
          jwtIsSuperAdmin,
          subscriptionState,
        };
      }
      const basePayload: Record<string, unknown> = {
        ownerId: uid,
        activeBrandId: 'brand_default',
        driveFolderId: clampString(loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (isSuperAdminAccount && jwtIsSuperAdmin) {
        try {
          await setDoc(rootRef, { ...basePayload, isSuperAdminWorkspace: true });
          knownSuperAdminWorkspaceUids.add(uid);
          return {
            workspaceExists: true,
            isOwnWorkspace: true,
            hasSuperAdminFlag: true,
            jwtHasEmail: jwt.jwtHasEmail,
            jwtEmailVerified: jwt.jwtEmailVerified,
            jwtProvider: jwt.jwtProvider,
            jwtIsSuperAdmin,
            subscriptionState,
          };
        } catch {
          // Fallback without isSuperAdminWorkspace in case token claim differs
        }
      }
      await setDoc(rootRef, basePayload);
      return {
        workspaceExists: true,
        isOwnWorkspace: true,
        hasSuperAdminFlag: false,
        jwtHasEmail: jwt.jwtHasEmail,
        jwtEmailVerified: jwt.jwtEmailVerified,
        jwtProvider: jwt.jwtProvider,
        jwtIsSuperAdmin,
        subscriptionState,
      };
    }

    const rootData = rootSnap.data();
    let hasSuperAdminFlag = rootData?.isSuperAdminWorkspace === true;
    if (hasSuperAdminFlag) {
      knownSuperAdminWorkspaceUids.add(uid);
    }

    // Self-heal legacy workspace root missing a valid Timestamp createdAt
    if (isOwnWorkspace && !(rootData?.createdAt instanceof Timestamp)) {
      try {
        const healedRoot: Record<string, unknown> = {
          ownerId: uid,
          activeBrandId: sanitizeFirestoreId(
            typeof rootData?.activeBrandId === 'string' ? rootData.activeBrandId : 'brand_default',
            'brand'
          ),
          driveFolderId: clampString(
            normalizeDriveFolderId(
              typeof rootData?.driveFolderId === 'string' && rootData.driveFolderId
                ? rootData.driveFolderId
                : loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID
            ),
            128
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof rootData?.workspaceName === 'string' && rootData.workspaceName.trim()) {
          healedRoot.workspaceName = clampString(rootData.workspaceName.trim(), 120);
        }
        if (rootData?.webhookProfiles && typeof rootData.webhookProfiles === 'object') {
          healedRoot.webhookProfiles = rootData.webhookProfiles;
        }
        if (Array.isArray(rootData?.webhookLogs)) {
          healedRoot.webhookLogs = rootData.webhookLogs.slice(0, 40);
        }
        await setDoc(rootRef, healedRoot);
      } catch {
        // non-fatal
      }
    }

    if (isOwnWorkspace && isSuperAdminAccount && jwtIsSuperAdmin && !hasSuperAdminFlag) {
      knownSuperAdminWorkspaceUids.add(uid);
      try {
        await updateDoc(rootRef, {
          isSuperAdminWorkspace: true,
          updatedAt: serverTimestamp(),
        });
        hasSuperAdminFlag = true;
      } catch {
        // non-fatal
      }
    }

    return {
      workspaceExists: true,
      isOwnWorkspace,
      hasSuperAdminFlag,
      jwtHasEmail: jwt.jwtHasEmail,
      jwtEmailVerified: jwt.jwtEmailVerified,
      jwtProvider: jwt.jwtProvider,
      jwtIsSuperAdmin,
      subscriptionState,
    };
  } catch {
    return {
      workspaceExists: false,
      isOwnWorkspace,
      hasSuperAdminFlag: false,
      jwtHasEmail: jwt.jwtHasEmail,
      jwtEmailVerified: jwt.jwtEmailVerified,
      jwtProvider: jwt.jwtProvider,
      jwtIsSuperAdmin,
      subscriptionState,
    };
  }
}

export async function upsertCloudQueueItem(
  uid: string,
  item: ContentQueueItem,
  updateErrCode?: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(item.id, 'q');
  const path = `workspaces/${uid}/queue/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'queue', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildQueueItemPayload(item, uid, createdTs));
  } catch (err) {
    // Re-read authoritative server state once on permission-denied (handles stale auth token,
    // missing workspace root doc, stale cache, legacy non-Timestamp createdAt, or doc recreated/deleted)
    const code = (err as { code?: string })?.code;
    if (code === 'permission-denied') {
      let retryOp = OperationType.UPDATE;
      const diagTags: string[] = [];
      if (updateErrCode) diagTags.push(`upd-${updateErrCode}`);
      try {
        const rootCheck = await recoverAuthAndWorkspaceRoot(uid);
        if (!rootCheck.isOwnWorkspace) diagTags.push('shared-ws');
        if (!rootCheck.workspaceExists) diagTags.push('ws-missing');
        if (!rootCheck.jwtHasEmail) diagTags.push('jwt-no-email');
        if (!rootCheck.jwtEmailVerified) diagTags.push('jwt-unverified');
        if (rootCheck.subscriptionState === 'expired' && !rootCheck.jwtIsSuperAdmin && !rootCheck.hasSuperAdminFlag) {
          diagTags.push('sub-expired');
        }
        if (rootCheck.subscriptionState === 'suspended' && !rootCheck.jwtIsSuperAdmin && !rootCheck.hasSuperAdminFlag) {
          diagTags.push('sub-suspended');
        }

        const serverSnap = await getDocFromServer(ref);
        if (serverSnap.exists()) {
          const serverData = serverSnap.data();
          if (serverData?.ownerId && serverData.ownerId !== uid) diagTags.push('owner-mismatch');
          if (serverData?.id && serverData.id !== safeId) diagTags.push('id-mismatch');
          const unknownKeys = Object.keys(serverData || {}).filter(
            (k) => !ALLOWED_QUEUE_DOC_KEYS.has(k)
          );
          if (unknownKeys.length > 0) diagTags.push('extra-keys');
          if (serverData?.createdAt instanceof Timestamp) {
            const freshCreated = serverData.createdAt as Timestamp;
            knownCreatedAt.set(path, freshCreated);
            await setDoc(ref, buildQueueItemPayload(item, uid, freshCreated));
            return;
          }
          // Self-heal legacy queue doc missing a Timestamp createdAt
          diagTags.push('legacy-ts');
          knownCreatedAt.delete(path);
          await setDoc(ref, buildQueueItemPayload(item, uid, undefined));
          return;
        } else {
          retryOp = OperationType.CREATE;
          knownCreatedAt.delete(path);
          await setDoc(ref, buildQueueItemPayload(item, uid, undefined));
          return;
        }
      } catch (retryErr) {
        const suffix = diagTags.length > 0 ? ` [${diagTags.join(',')}]` : '';
        const annotated =
          retryErr instanceof Error && suffix
            ? new Error(`${retryErr.message}${suffix}`)
            : retryErr;
        handleFirestoreError(annotated, retryOp, path);
      }
    }
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

const ACTION_1_KEYS: Array<keyof ContentQueueItem> = [
  'status',
  'scheduledFor',
  'scheduledTime',
  'autoPublishEnabled',
  'autoPublishError',
  'autoPublishLockId',
  'autoPublishLockedUntil',
  'cloudScheduleMessageId',
  'cloudScheduleAtIso',
  'publishedAt',
  'publishedUrl',
  'approvalState',
  'reviewNotes',
  'reviewedBy',
  'reviewedAt',
  'postPerformance',
];

const ACTION_2_KEYS: Array<keyof ContentQueueItem> = [
  'mediaType',
  'videoUrl',
  'videoDurationSec',
  'leadCtaKeyword',
  'publishTargets',
  'tiktokCaption',
  'imageUrl',
  'carouselImageUrls',
  'imageAspectRatio',
  'visualDraft',
  'instagramUserTags',
  'instagramCollaborators',
];

const ACTION_3_EXTRA_KEYS: Array<keyof ContentQueueItem> = [
  'campaignId',
  'brandName',
  'title',
  'agentSource',
  'channel',
  'contentType',
  'body',
  'metadataSummary',
  'revisionCount',
];

const ALL_MUTABLE_QUEUE_KEYS: Array<keyof ContentQueueItem> = [
  ...ACTION_1_KEYS,
  ...ACTION_2_KEYS,
  ...ACTION_3_EXTRA_KEYS,
];

function equalPrimitiveOrJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null && b == null) return true;
  if (typeof a !== typeof b) return false;
  if (typeof a === 'object') {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  }
  return false;
}

function assignQueuePatchField(
  patch: Record<string, unknown>,
  item: ContentQueueItem,
  key: keyof ContentQueueItem
): void {
  switch (key) {
    case 'campaignId':
      patch.campaignId = item.campaignId ? clampString(item.campaignId, 128) : deleteField();
      break;
    case 'brandName':
      patch.brandName = clampNonEmpty(item.brandName, 120, 'Brand');
      break;
    case 'title':
      patch.title = clampNonEmpty(item.title, 300, 'Tanpa Judul');
      break;
    case 'agentSource':
      patch.agentSource = VALID_AGENTS.has(item.agentSource) ? item.agentSource : 'copywriter';
      break;
    case 'channel':
      patch.channel = clampNonEmpty(item.channel, 100, 'Instagram');
      break;
    case 'contentType':
      patch.contentType = clampNonEmpty(item.contentType, 160, 'Konten');
      break;
    case 'body':
      patch.body = clampString(item.body, 40000);
      break;
    case 'metadataSummary':
      patch.metadataSummary = clampString(item.metadataSummary, 400);
      break;
    case 'revisionCount':
      patch.revisionCount = Math.max(0, Math.min(10000, Math.round(Number(item.revisionCount) || 0)));
      break;
    case 'status':
      patch.status = VALID_STATUSES.has(item.status) ? item.status : 'Draft';
      break;
    case 'scheduledFor':
      patch.scheduledFor = clampString(item.scheduledFor, 64);
      break;
    case 'scheduledTime':
      patch.scheduledTime = item.scheduledTime
        ? clampString(item.scheduledTime, 10)
        : deleteField();
      break;
    case 'autoPublishEnabled':
      patch.autoPublishEnabled =
        typeof item.autoPublishEnabled === 'boolean'
          ? item.autoPublishEnabled
          : deleteField();
      break;
    case 'autoPublishError':
      patch.autoPublishError = item.autoPublishError
        ? clampString(item.autoPublishError, 300)
        : deleteField();
      break;
    case 'autoPublishLockId':
      patch.autoPublishLockId = item.autoPublishLockId
        ? clampString(item.autoPublishLockId, 128)
        : deleteField();
      break;
    case 'autoPublishLockedUntil':
      patch.autoPublishLockedUntil =
        typeof item.autoPublishLockedUntil === 'number' &&
        Number.isFinite(item.autoPublishLockedUntil) &&
        item.autoPublishLockedUntil >= 0
          ? Math.min(9_999_999_999_999, Math.round(item.autoPublishLockedUntil))
          : deleteField();
      break;
    case 'cloudScheduleMessageId':
      patch.cloudScheduleMessageId = item.cloudScheduleMessageId?.trim()
        ? clampString(item.cloudScheduleMessageId.trim(), 128)
        : deleteField();
      break;
    case 'cloudScheduleAtIso':
      patch.cloudScheduleAtIso = item.cloudScheduleAtIso?.trim()
        ? clampString(item.cloudScheduleAtIso.trim(), 64)
        : deleteField();
      break;
    case 'publishedAt':
      patch.publishedAt = item.publishedAt ? clampString(item.publishedAt, 64) : deleteField();
      break;
    case 'publishedUrl':
      patch.publishedUrl = item.publishedUrl ? clampString(item.publishedUrl, 500) : deleteField();
      break;
    case 'approvalState':
      patch.approvalState =
        item.approvalState === 'none' ||
        item.approvalState === 'pending_review' ||
        item.approvalState === 'approved' ||
        item.approvalState === 'changes_requested'
          ? item.approvalState
          : deleteField();
      break;
    case 'reviewNotes':
      patch.reviewNotes = item.reviewNotes?.trim()
        ? clampString(item.reviewNotes.trim(), 2000)
        : deleteField();
      break;
    case 'reviewedBy':
      patch.reviewedBy = item.reviewedBy?.trim()
        ? clampString(item.reviewedBy.trim(), 120)
        : deleteField();
      break;
    case 'reviewedAt':
      patch.reviewedAt = item.reviewedAt?.trim()
        ? clampString(item.reviewedAt.trim(), 64)
        : deleteField();
      break;
    case 'postPerformance': {
      const safePerf = sanitizePostPerformanceForCloud(item.postPerformance);
      patch.postPerformance = safePerf ?? deleteField();
      break;
    }
    case 'mediaType':
      patch.mediaType =
        item.mediaType === 'image' || item.mediaType === 'video' || item.mediaType === 'carousel'
          ? item.mediaType
          : deleteField();
      break;
    case 'videoUrl': {
      const safeVideoUrl = sanitizeSyncImageUrl(item.videoUrl);
      patch.videoUrl = safeVideoUrl ?? deleteField();
      break;
    }
    case 'videoDurationSec':
      patch.videoDurationSec =
        typeof item.videoDurationSec === 'number' &&
        Number.isFinite(item.videoDurationSec) &&
        item.videoDurationSec >= 0
          ? Math.min(3600, Math.round(item.videoDurationSec))
          : deleteField();
      break;
    case 'leadCtaKeyword':
      patch.leadCtaKeyword = item.leadCtaKeyword?.trim()
        ? clampString(item.leadCtaKeyword.trim(), 80)
        : deleteField();
      break;
    case 'publishTargets': {
      const cleanTargets = Array.isArray(item.publishTargets)
        ? Array.from(
            new Set(item.publishTargets.filter((t) => t === 'instagram_reels' || t === 'tiktok'))
          ).slice(0, 4)
        : [];
      patch.publishTargets = cleanTargets.length > 0 ? cleanTargets : deleteField();
      break;
    }
    case 'tiktokCaption':
      patch.tiktokCaption = item.tiktokCaption?.trim()
        ? clampString(item.tiktokCaption, 4000)
        : deleteField();
      break;
    case 'imageUrl': {
      const safeImageUrl = sanitizeSyncImageUrl(item.imageUrl);
      patch.imageUrl = safeImageUrl ?? deleteField();
      break;
    }
    case 'carouselImageUrls': {
      const safeCarouselUrls = Array.isArray(item.carouselImageUrls)
        ? item.carouselImageUrls
            .map((u) => sanitizeSyncImageUrl(u))
            .filter((u): u is string => Boolean(u))
            .slice(0, 12)
        : [];
      patch.carouselImageUrls = safeCarouselUrls.length > 0 ? safeCarouselUrls : deleteField();
      break;
    }
    case 'imageAspectRatio':
      patch.imageAspectRatio =
        item.imageAspectRatio && VALID_RATIOS.has(item.imageAspectRatio)
          ? item.imageAspectRatio
          : deleteField();
      break;
    case 'visualDraft': {
      const safeVisualDraft = sanitizeVisualDraftForCloud(item.visualDraft);
      patch.visualDraft = safeVisualDraft ?? deleteField();
      break;
    }
    case 'instagramUserTags': {
      const cleanTags = Array.isArray(item.instagramUserTags)
        ? item.instagramUserTags
            .map((tag) => ({
              username: String(tag?.username || '')
                .trim()
                .replace(/^@+/, '')
                .replace(/[^a-zA-Z0-9._]/g, '')
                .slice(0, 30),
              x: Math.max(0.05, Math.min(0.95, Number(tag?.x) || 0.5)),
              y: Math.max(0.05, Math.min(0.95, Number(tag?.y) || 0.5)),
            }))
            .filter((tag) => tag.username.length > 0)
            .slice(0, 20)
        : [];
      patch.instagramUserTags = cleanTags.length > 0 ? cleanTags : deleteField();
      break;
    }
    case 'instagramCollaborators': {
      const cleanCollabs = Array.isArray(item.instagramCollaborators)
        ? Array.from(
            new Set(
              item.instagramCollaborators
                .map((u) =>
                  String(u || '')
                    .trim()
                    .replace(/^@+/, '')
                    .replace(/[^a-zA-Z0-9._]/g, '')
                    .slice(0, 30)
                )
                .filter(Boolean)
            )
          ).slice(0, 3)
        : [];
      patch.instagramCollaborators = cleanCollabs.length > 0 ? cleanCollabs : deleteField();
      break;
    }
  }
}

/**
 * Surgical Firestore update for Content Queue items:
 * Uses targeted `updateDoc` for Action 1 (status/schedule/autoPublish/review),
 * Action 2 (cover/poster/carousel/video/visualDraft/tags), and Action 3 (content edits)
 * so immutable fields (`createdAt`, `id`, `ownerId`) and unrelated fields are never overwritten.
 * Automatically falls back to sanitized `upsertCloudQueueItem` if the doc does not exist yet
 * or needs schema normalization.
 */
export async function syncCloudQueueItemUpdate(
  uid: string,
  item: ContentQueueItem,
  prevItem?: ContentQueueItem
): Promise<void> {
  const safeId = sanitizeFirestoreId(item.id, 'q');
  const ref = doc(db, 'workspaces', uid, 'queue', safeId);

  if (prevItem) {
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    let changedCount = 0;

    for (const key of ALL_MUTABLE_QUEUE_KEYS) {
      if (equalPrimitiveOrJson(item[key], prevItem[key])) continue;
      changedCount += 1;
      assignQueuePatchField(patch, item, key);
    }

    if (changedCount === 0) return;

    try {
      await updateDoc(ref, patch);
      return;
    } catch (updateErr) {
      const updateCode =
        typeof (updateErr as { code?: unknown })?.code === 'string'
          ? ((updateErr as { code: string }).code || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24)
          : 'err';
      console.warn('Queue updateDoc failed, falling back to upsert:', updateErr);
      await upsertCloudQueueItem(uid, item, updateCode);
      return;
    }
  }

  await upsertCloudQueueItem(uid, item);
}

/**
 * Targeted cloud sync for Visual Studio in-progress drafts (Action 2) so slides, text,
 * colors, and hosted source photos sync automatically across all devices.
 */
export async function patchCloudQueueVisualDraft(
  uid: string,
  itemId: string,
  visualDraft: QueueVisualDraft,
  fallbackItem?: ContentQueueItem
): Promise<void> {
  const safeId = sanitizeFirestoreId(itemId, 'q');
  const path = `workspaces/${uid}/queue/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'queue', safeId);
  const safeDraft = sanitizeVisualDraftForCloud(visualDraft);
  if (!safeDraft) return;
  try {
    await updateDoc(ref, {
      visualDraft: safeDraft,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (fallbackItem) {
      await upsertCloudQueueItem(uid, {
        ...fallbackItem,
        visualDraft,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertCloudQueueItems(
  uid: string,
  items: ContentQueueItem[]
): Promise<void> {
  if (items.length === 0) return;

  // Write in bounded parallel single-document requests so each queue item gets its own
  // 1,000-expression Firestore Security Rules budget and full per-document self-healing.
  const CONCURRENCY = 6;
  for (let i = 0; i < items.length; i += CONCURRENCY) {
    const slice = items.slice(i, i + CONCURRENCY);
    await Promise.all(slice.map((item) => upsertCloudQueueItem(uid, item)));
  }
}

/**
 * Strictly non-destructive insert for starter-kit / template Content Queue items:
 * Checks Firestore FIRST for each item ID and ONLY writes documents that truly do not exist yet.
 * Guarantees an existing edited/scheduled/published post can NEVER be overwritten by a template.
 */
export async function insertCloudQueueItemsIfMissing(
  uid: string,
  items: ContentQueueItem[]
): Promise<number> {
  if (items.length === 0) return 0;

  let insertedCount = 0;
  const CONCURRENCY = 6;
  for (let i = 0; i < items.length; i += CONCURRENCY) {
    const slice = items.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (item) => {
        const safeId = sanitizeFirestoreId(item.id, 'q');
        const ref = doc(db, 'workspaces', uid, 'queue', safeId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          return;
        }
        await upsertCloudQueueItem(uid, item);
        insertedCount += 1;
      })
    );
  }
  return insertedCount;
}

export async function deleteCloudQueueItem(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(itemId, 'q');
  const path = `workspaces/${uid}/queue/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'queue', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteCloudQueueItems(uid: string, itemIds: string[]): Promise<void> {
  if (itemIds.length === 0) return;
  const CONCURRENCY = 6;
  for (let i = 0; i < itemIds.length; i += CONCURRENCY) {
    const slice = itemIds.slice(i, i + CONCURRENCY);
    await Promise.all(slice.map((rawId) => deleteCloudQueueItem(uid, rawId)));
  }
}

/**
 * Scoped client/team review update touching ONLY the 5 fields permitted by Action 4
 * in firestore.rules, so Viewers (invited clients) as well as Editors/Owners can
 * submit approvals and revision notes securely.
 */
export async function submitCloudQueueItemReview(
  workspaceId: string,
  itemId: string,
  review: {
    approvalState: ApprovalState;
    reviewNotes: string;
    reviewedBy: string;
    reviewedAt: string;
  }
): Promise<void> {
  const safeId = sanitizeFirestoreId(itemId, 'q');
  const path = `workspaces/${workspaceId}/queue/${safeId}`;
  const validState: ApprovalState =
    review.approvalState === 'pending_review' ||
    review.approvalState === 'approved' ||
    review.approvalState === 'changes_requested'
      ? review.approvalState
      : 'none';
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'queue', safeId), {
      approvalState: validState,
      reviewNotes: clampString(review.reviewNotes.trim(), 2000),
      reviewedBy: clampString(review.reviewedBy.trim(), 120),
      reviewedAt: clampString(review.reviewedAt.trim(), 64),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Atomically claims a short-lived Firestore transaction lease on a scheduled queue item
 * so multiple open browser tabs or devices (Laptop + HP + Editor) can never double-publish
 * the same post to Make.com simultaneously.
 */
export async function claimScheduledQueueItemForPublish(
  workspaceId: string,
  itemId: string,
  lockId: string,
  leaseMs = 90_000
): Promise<boolean> {
  const safeId = sanitizeFirestoreId(itemId, 'q');
  const safeLockId = clampNonEmpty(lockId, 128, `tab_${Date.now()}`);
  const ref = doc(db, 'workspaces', workspaceId, 'queue', safeId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const d = snap.data();
      if (d?.autoPublishEnabled !== true) return false;
      if (d?.status !== 'Approved' && d?.status !== 'Scheduled') return false;

      const now = Date.now();
      const existingUntil =
        typeof d?.autoPublishLockedUntil === 'number' ? d.autoPublishLockedUntil : 0;
      const existingLockId =
        typeof d?.autoPublishLockId === 'string' ? d.autoPublishLockId : '';

      if (existingUntil > now && existingLockId && existingLockId !== safeLockId) {
        return false;
      }

      tx.update(ref, {
        autoPublishLockId: safeLockId,
        autoPublishLockedUntil: now + leaseMs,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Auto-publish transaction claim skipped:', err);
    return false;
  }
}

export async function upsertCloudCampaign(uid: string, kit: CampaignKit): Promise<void> {
  const safeId = sanitizeFirestoreId(kit.id, 'cmp');
  const path = `workspaces/${uid}/campaigns/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'campaigns', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildCampaignPayload(kit, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function upsertCloudCalendar(
  uid: string,
  brandId: string,
  cal: ContentCalendarOutput
): Promise<void> {
  const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
  const path = `workspaces/${uid}/calendars/${safeBrandId}`;
  const ref = doc(db, 'workspaces', uid, 'calendars', safeBrandId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildCalendarPayload(safeBrandId, cal, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function upsertCloudPerformanceReport(
  uid: string,
  report: PerformanceReportRecord
): Promise<void> {
  const safeId = sanitizeFirestoreId(report.id, 'rep');
  const path = `workspaces/${uid}/performanceReports/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'performanceReports', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildPerformanceReportPayload(report, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudPerformanceReport(
  uid: string,
  reportId: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(reportId, 'rep');
  const path = `workspaces/${uid}/performanceReports/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'performanceReports', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface CloudWorkspaceListeners {
  onMeta: (meta: WorkspaceMetaCloudData) => void;
  onBrands: (brands: BrandBrain[]) => void;
  onQueue: (items: ContentQueueItem[]) => void;
  onCampaigns: (campaigns: CampaignKit[]) => void;
  onCalendars: (calendarsByBrand: Record<string, ContentCalendarOutput>) => void;
  onPerformanceReports?: (reports: PerformanceReportRecord[]) => void;
  onResearchReports?: (reports: Omit<ResearchRadarStore, 'playbook'>) => void;
  onError: (err: Error) => void;
}

export function subscribeCloudWorkspace(
  uid: string,
  callbacks: CloudWorkspaceListeners
): () => void {
  const unsubs: Unsubscribe[] = [];

  const handleErr = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // 1. Root workspace metadata
  const rootPath = `workspaces/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.createdAt instanceof Timestamp) {
          knownCreatedAt.set(rootPath, data.createdAt);
        }
        const normalizedDriveId =
          typeof data?.driveFolderId === 'string' && data.driveFolderId.trim()
            ? normalizeDriveFolderId(data.driveFolderId)
            : undefined;
        if (normalizedDriveId) {
          saveDriveFolderId(normalizedDriveId);
        }
        const isSuperAdminWs = data?.isSuperAdminWorkspace === true;
        if (isSuperAdminWs) {
          knownSuperAdminWorkspaceUids.add(uid);
        }
        callbacks.onMeta({
          activeBrandId: String(data?.activeBrandId || ''),
          workspaceName:
            typeof data?.workspaceName === 'string' ? data.workspaceName : undefined,
          driveFolderId: normalizedDriveId,
          webhookProfiles:
            data?.webhookProfiles && typeof data.webhookProfiles === 'object'
              ? normalizeWebhookProfilesForCloud(
                  data.webhookProfiles as Partial<WebhookProfilesStore>
                )
              : undefined,
          webhookLogs: Array.isArray(data?.webhookLogs)
            ? (data.webhookLogs as WebhookDispatchLog[])
            : undefined,
          algorithmPlaybook:
            data?.algorithmPlaybook && typeof data.algorithmPlaybook === 'object'
              ? (data.algorithmPlaybook as ActiveAlgorithmPlaybook)
              : undefined,
          isSuperAdminWorkspace: isSuperAdminWs,
        });
      },
      (err) => handleErr(err, OperationType.GET, rootPath)
    )
  );

  // 2. Brands subcollection (explicit where ownerId == uid to match hardened allow list)
  const brandsPath = `workspaces/${uid}/brands`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'brands'), where('ownerId', '==', uid)),
      (snap) => {
        const list: BrandBrain[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!docSnap.metadata.hasPendingWrites && d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${brandsPath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            brandName: String(d.brandName || 'Brand'),
            brandMode:
              d.brandMode === 'personal'
                ? 'personal'
                : d.brandMode === 'community'
                  ? 'community'
                  : 'business',
            personalProfile: d.personalProfile,
            showcaseProjects: Array.isArray(d.showcaseProjects) ? d.showcaseProjects : undefined,
            characterAssets: Array.isArray(d.characterAssets) ? d.characterAssets : undefined,
            knowledgeDocs: Array.isArray(d.knowledgeDocs) ? d.knowledgeDocs : undefined,
            valuePropositionArchitecture:
              d.valuePropositionArchitecture && typeof d.valuePropositionArchitecture === 'object'
                ? d.valuePropositionArchitecture
                : undefined,
            researchMemory:
              d.researchMemory && typeof d.researchMemory === 'object'
                ? (d.researchMemory as BrandResearchMemory)
                : undefined,
            industryNiche: String(d.industryNiche || ''),
            productDetails: String(d.productDetails || ''),
            usp: String(d.usp || ''),
            targetAudience: d.targetAudience ?? {
              demographics: '',
              psychographics: '',
              corePainPoints: [],
            },
            toneOfVoice: d.toneOfVoice ?? { style: '', doUse: [], avoidWords: [] },
            competitors: Array.isArray(d.competitors) ? d.competitors : [],
            defaultLanguage: d.defaultLanguage === 'en' ? 'en' : 'id',
            visualIdentity: d.visualIdentity,
            updatedAt: timestampToIso(d.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        callbacks.onBrands(list);
      },
      (err) => handleErr(err, OperationType.LIST, brandsPath)
    )
  );

  // 3. Content Queue subcollection
  const queuePath = `workspaces/${uid}/queue`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'queue'), where('ownerId', '==', uid)),
      (snap) => {
        const list: ContentQueueItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!docSnap.metadata.hasPendingWrites && d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${queuePath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            campaignId: typeof d.campaignId === 'string' ? d.campaignId : undefined,
            brandName: String(d.brandName || 'Brand'),
            title: String(d.title || 'Tanpa Judul'),
            agentSource: d.agentSource ?? 'copywriter',
            channel: String(d.channel || 'Instagram'),
            contentType: String(d.contentType || 'Konten'),
            body: String(d.body || ''),
            metadataSummary: String(d.metadataSummary || ''),
            status: d.status ?? 'Draft',
            scheduledFor: String(d.scheduledFor || ''),
            scheduledTime: typeof d.scheduledTime === 'string' ? d.scheduledTime : undefined,
            autoPublishEnabled:
              typeof d.autoPublishEnabled === 'boolean' ? d.autoPublishEnabled : undefined,
            autoPublishError:
              typeof d.autoPublishError === 'string' ? d.autoPublishError : undefined,
            autoPublishLockId:
              typeof d.autoPublishLockId === 'string' ? d.autoPublishLockId : undefined,
            autoPublishLockedUntil:
              typeof d.autoPublishLockedUntil === 'number' &&
              Number.isFinite(d.autoPublishLockedUntil)
                ? d.autoPublishLockedUntil
                : undefined,
            cloudScheduleMessageId:
              typeof d.cloudScheduleMessageId === 'string' && d.cloudScheduleMessageId.trim()
                ? d.cloudScheduleMessageId
                : undefined,
            cloudScheduleAtIso:
              typeof d.cloudScheduleAtIso === 'string' && d.cloudScheduleAtIso.trim()
                ? d.cloudScheduleAtIso
                : undefined,
            publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : undefined,
            publishedUrl: typeof d.publishedUrl === 'string' ? d.publishedUrl : undefined,
            mediaType:
              d.mediaType === 'video' || d.mediaType === 'carousel' || d.mediaType === 'image'
                ? d.mediaType
                : undefined,
            videoUrl: typeof d.videoUrl === 'string' ? d.videoUrl : undefined,
            videoDurationSec:
              typeof d.videoDurationSec === 'number' && Number.isFinite(d.videoDurationSec)
                ? d.videoDurationSec
                : undefined,
            leadCtaKeyword: typeof d.leadCtaKeyword === 'string' ? d.leadCtaKeyword : undefined,
            publishTargets: Array.isArray(d.publishTargets)
              ? d.publishTargets
                  .filter(
                    (t: unknown): t is 'instagram_reels' | 'tiktok' =>
                      t === 'instagram_reels' || t === 'tiktok'
                  )
                  .slice(0, 4)
              : undefined,
            tiktokCaption: typeof d.tiktokCaption === 'string' ? d.tiktokCaption : undefined,
            imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
            carouselImageUrls: Array.isArray(d.carouselImageUrls)
              ? d.carouselImageUrls
              : undefined,
            imageAspectRatio: d.imageAspectRatio,
            visualDraft:
              d.visualDraft && typeof d.visualDraft === 'object'
                ? (d.visualDraft as QueueVisualDraft)
                : undefined,
            instagramUserTags: Array.isArray(d.instagramUserTags)
              ? d.instagramUserTags
                  .filter(
                    (t: unknown): t is { username: string; x: number; y: number } =>
                      Boolean(t && typeof t === 'object' && typeof (t as { username?: unknown }).username === 'string')
                  )
                  .map((t: { username: string; x: number; y: number }) => ({
                    username: t.username,
                    x: Math.max(0.05, Math.min(0.95, Number(t.x) || 0.5)),
                    y: Math.max(0.05, Math.min(0.95, Number(t.y) || 0.5)),
                  }))
                  .slice(0, 20)
              : undefined,
            instagramCollaborators: Array.isArray(d.instagramCollaborators)
              ? d.instagramCollaborators
                  .filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
                  .slice(0, 3)
              : undefined,
            approvalState:
              d.approvalState === 'none' ||
              d.approvalState === 'pending_review' ||
              d.approvalState === 'approved' ||
              d.approvalState === 'changes_requested'
                ? d.approvalState
                : undefined,
            reviewNotes: typeof d.reviewNotes === 'string' ? d.reviewNotes : undefined,
            reviewedBy: typeof d.reviewedBy === 'string' ? d.reviewedBy : undefined,
            reviewedAt: typeof d.reviewedAt === 'string' ? d.reviewedAt : undefined,
            postPerformance:
              d.postPerformance && typeof d.postPerformance === 'object'
                ? (() => {
                    const pp = d.postPerformance as Record<string, unknown>;
                    const status =
                      pp.status === 'winning' ||
                      pp.status === 'average' ||
                      pp.status === 'underperform'
                        ? pp.status
                        : 'average';
                    return {
                      views: typeof pp.views === 'number' ? pp.views : undefined,
                      holdRate3sPct:
                        typeof pp.holdRate3sPct === 'number' ? pp.holdRate3sPct : undefined,
                      saveRatePct:
                        typeof pp.saveRatePct === 'number' ? pp.saveRatePct : undefined,
                      commentRatePct:
                        typeof pp.commentRatePct === 'number' ? pp.commentRatePct : undefined,
                      ctrPct: typeof pp.ctrPct === 'number' ? pp.ctrPct : undefined,
                      status,
                      autoEvaluatedReason:
                        typeof pp.autoEvaluatedReason === 'string'
                          ? pp.autoEvaluatedReason
                          : undefined,
                      notes: typeof pp.notes === 'string' ? pp.notes : undefined,
                      loggedAt:
                        typeof pp.loggedAt === 'string' ? pp.loggedAt : timestampToIso(d.updatedAt),
                    };
                  })()
                : undefined,
            revisionCount: Number(d.revisionCount) || 0,
            updatedAt: timestampToIso(d.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        callbacks.onQueue(list);
      },
      (err) => handleErr(err, OperationType.LIST, queuePath)
    )
  );

  // 4. Campaigns subcollection
  const campaignsPath = `workspaces/${uid}/campaigns`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'campaigns'), where('ownerId', '==', uid)),
      (snap) => {
        const list: CampaignKit[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${campaignsPath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            brandId: String(d.brandId || ''),
            brandName: String(d.brandName || 'Brand'),
            goal: String(d.goal || ''),
            adObjective: d.adObjective ?? 'Leads',
            language: d.language === 'en' ? 'en' : 'id',
            useSearchGrounding: Boolean(d.marketResearch?.sources?.length),
            includeSeo: Boolean(d.seoContent),
            createdAt: timestampToIso(d.createdAt),
            orchestratorBrief: d.orchestratorBrief,
            marketResearch: d.marketResearch,
            contentStrategy: d.contentStrategy,
            performanceAds: d.performanceAds,
            seoContent: d.seoContent,
            revisionCounts:
              d.revisionCounts && typeof d.revisionCounts === 'object'
                ? (d.revisionCounts as CampaignKit['revisionCounts'])
                : {},
          });
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onCampaigns(list);
      },
      (err) => handleErr(err, OperationType.LIST, campaignsPath)
    )
  );

  // 5. Calendars subcollection
  const calendarsPath = `workspaces/${uid}/calendars`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'calendars'), where('ownerId', '==', uid)),
      (snap) => {
        const map: Record<string, ContentCalendarOutput> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${calendarsPath}/${docSnap.id}`, d.createdAt);
          }
          const bId = String(d.brandId || docSnap.id);
          const slots = Array.isArray(d.slots) ? d.slots : [];
          const pillarDistribution = {
            awareness: 0,
            engagement: 0,
            socialProof: 0,
            conversion: 0,
          };
          for (const slot of slots) {
            const p = String(slot?.pillar || '').toLowerCase();
            if (p.includes('awareness')) pillarDistribution.awareness += 1;
            else if (p.includes('engagement')) pillarDistribution.engagement += 1;
            else if (p.includes('social')) pillarDistribution.socialProof += 1;
            else if (p.includes('conversion')) pillarDistribution.conversion += 1;
          }
          map[bId] = {
            monthTheme: String(d.monthTheme || ''),
            strategySummary: String(d.strategyNote || ''),
            pillarDistribution,
            slots,
          };
        });
        callbacks.onCalendars(map);
      },
      (err) => handleErr(err, OperationType.LIST, calendarsPath)
    )
  );

  // 6. Performance Audit Reports subcollection
  const reportsPath = `workspaces/${uid}/performanceReports`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'performanceReports'), where('ownerId', '==', uid)),
      (snap) => {
        const list: PerformanceReportRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${reportsPath}/${docSnap.id}`, d.createdAt);
          }
          if (d?.analysis && typeof d.analysis === 'object') {
            list.push({
              id: String(d.id || docSnap.id),
              brandId: String(d.brandId || ''),
              brandName: String(d.brandName || 'Brand'),
              mode:
                d.mode === 'organic'
                  ? 'organic'
                  : d.mode === 'brand-consistency'
                    ? 'brand-consistency'
                    : 'paid',
              title: String(d.title || 'Laporan Audit Performa'),
              channel: String(d.channel || 'Instagram'),
              periodLabel: String(d.periodLabel || ''),
              metricsSummary: String(d.metricsSummary || ''),
              paidMetrics: d.paidMetrics,
              organicMetrics: d.organicMetrics,
              brandConsistencyAudit: d.brandConsistencyAudit,
              analysis: d.analysis,
              createdAt: timestampToIso(d.createdAt),
              updatedAt: timestampToIso(d.updatedAt),
            });
          }
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onPerformanceReports?.(list);
      },
      (err) => handleErr(err, OperationType.LIST, reportsPath)
    )
  );

  // 7. Riset & Radar Intelligence Reports subcollection
  if (callbacks.onResearchReports) {
    const researchPath = `workspaces/${uid}/researchReports`;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'workspaces', uid, 'researchReports'), where('ownerId', '==', uid)),
        (snap) => {
          const algorithmByPlatform: Partial<Record<AlgorithmRadarPlatform, AlgorithmRadarOutput>> = {};
          const competitorGapByBrand: Record<string, CompetitorGapOutput> = {};
          const audienceVoiceByBrand: Record<string, AudienceVoiceOutput> = {};

          snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (d?.createdAt instanceof Timestamp) {
              knownCreatedAt.set(`${researchPath}/${docSnap.id}`, d.createdAt);
            }
            if (!d?.payload || typeof d.payload !== 'object') return;
            const scopeKey = String(d.scopeKey || '');
            if (d.kind === 'algorithm' && scopeKey) {
              algorithmByPlatform[scopeKey as AlgorithmRadarPlatform] =
                d.payload as AlgorithmRadarOutput;
            } else if (d.kind === 'competitor_gap' && scopeKey) {
              competitorGapByBrand[scopeKey] = d.payload as CompetitorGapOutput;
            } else if (d.kind === 'audience_voice' && scopeKey) {
              audienceVoiceByBrand[scopeKey] = d.payload as AudienceVoiceOutput;
            }
          });

          callbacks.onResearchReports?.({
            algorithmByPlatform,
            competitorGapByBrand,
            audienceVoiceByBrand,
          });
        },
        (err) => {
          // Non-fatal if rules are mid-deploy; log quietly
          console.warn('Research reports listener warning:', err);
        }
      )
    );
  }

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

// ============================================================================
// Cross-Device Cloud Media Vault (workspaces/{uid}/mediaVault/{assetId})
// ============================================================================

const VALID_MEDIA_VAULT_CATEGORIES = new Set<MediaVaultCategory>([
  'Mengajar',
  'Produksi Foto',
  'Produksi Video',
  'Behind The Scene',
  'Hasil Karya',
  'Lainnya',
]);

function normalizeVaultCategory(raw: unknown): MediaVaultCategory {
  return typeof raw === 'string' && VALID_MEDIA_VAULT_CATEGORIES.has(raw as MediaVaultCategory)
    ? (raw as MediaVaultCategory)
    : 'Lainnya';
}

export function subscribeCloudMediaVault(
  uid: string,
  onAssets: (assets: MediaVaultAsset[]) => void,
  onError?: (err: Error) => void
): () => void {
  const vaultPath = `workspaces/${uid}/mediaVault`;
  const q = query(collection(db, 'workspaces', uid, 'mediaVault'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: MediaVaultAsset[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d?.createdAt instanceof Timestamp) {
          knownCreatedAt.set(`${vaultPath}/${docSnap.id}`, d.createdAt);
        }
        const imageUrl = typeof d.imageUrl === 'string' ? d.imageUrl.trim() : '';
        if (!imageUrl) return;
        const thumbUrl =
          typeof d.thumbUrl === 'string' && d.thumbUrl.trim() ? d.thumbUrl.trim() : imageUrl;
        list.push({
          id: String(d.id || docSnap.id),
          brandName: String(d.brandName || 'Brand'),
          label: String(d.label || 'Foto Aset'),
          category: normalizeVaultCategory(d.category),
          dataUrl: imageUrl,
          thumbDataUrl: thumbUrl,
          width:
            typeof d.width === 'number' && Number.isFinite(d.width) && d.width > 0
              ? Math.round(d.width)
              : 1200,
          height:
            typeof d.height === 'number' && Number.isFinite(d.height) && d.height > 0
              ? Math.round(d.height)
              : 900,
          createdAt: timestampToIso(d.createdAt),
        });
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onAssets(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, vaultPath);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function upsertCloudMediaVaultAsset(
  uid: string,
  input: {
    id: string;
    brandName: string;
    label: string;
    category: MediaVaultCategory;
    imageUrl: string;
    thumbUrl?: string;
    width: number;
    height: number;
  }
): Promise<void> {
  const safeId = sanitizeFirestoreId(input.id, 'vault');
  const safeImageUrl = sanitizeSyncImageUrl(input.imageUrl);
  if (!safeImageUrl) {
    throw new Error('URL foto aset tidak valid untuk Cloud Sync.');
  }
  const safeThumbUrl = sanitizeSyncImageUrl(input.thumbUrl) ?? safeImageUrl;
  const path = `workspaces/${uid}/mediaVault/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'mediaVault', safeId);

  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch {
      // proceed as new create
    }
  }

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandName: clampNonEmpty(input.brandName, 120, 'Brand'),
    label: clampNonEmpty(input.label, 160, 'Foto Aset'),
    category: normalizeVaultCategory(input.category),
    imageUrl: safeImageUrl,
    thumbUrl: safeThumbUrl,
    width: Math.max(1, Math.min(8000, Math.round(Number(input.width) || 1200))),
    height: Math.max(1, Math.min(8000, Math.round(Number(input.height) || 900))),
    createdAt: createdTs ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudMediaVaultAsset(uid: string, assetId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(assetId, 'vault');
  const path = `workspaces/${uid}/mediaVault/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'mediaVault', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface CloudSyncVerificationCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export interface CloudSyncVerificationReport {
  ok: boolean;
  summary: string;
  checks: CloudSyncVerificationCheck[];
}

/**
 * Runs a live end-to-end Cloud Sync verification & auto-repair directly against
 * Firebase Auth + Firestore: validates JWT claims, repairs/verifies workspace root
 * write access, checks subscription entitlement, and audits queue document schema.
 */
export async function runCloudSyncSelfVerification(
  workspaceId: string
): Promise<CloudSyncVerificationReport> {
  const checks: CloudSyncVerificationCheck[] = [];

  if (!auth.currentUser) {
    return {
      ok: false,
      summary: 'Belum masuk akun Google.',
      checks: [
        {
          label: 'Sesi Google Auth',
          ok: false,
          detail: 'Silakan masuk dengan akun Google terlebih dahulu.',
        },
      ],
    };
  }

  const recovery = await recoverAuthAndWorkspaceRoot(workspaceId);
  const authOk = recovery.jwtHasEmail && recovery.jwtEmailVerified;
  checks.push({
    label: 'Token & Email Google',
    ok: authOk,
    detail: authOk
      ? `Terverifikasi (${recovery.jwtProvider}${recovery.jwtIsSuperAdmin ? ' · Super Admin' : ''})`
      : 'Token email Google belum lengkap — klik Masuk Ulang dengan Google.',
  });

  const subOk =
    recovery.jwtIsSuperAdmin ||
    recovery.hasSuperAdminFlag ||
    recovery.subscriptionState === 'none' ||
    recovery.subscriptionState === 'active';
  checks.push({
    label: 'Akses Paket & Izin Tulis',
    ok: subOk,
    detail: recovery.jwtIsSuperAdmin || recovery.hasSuperAdminFlag
      ? 'Super Admin (tanpa batas)'
      : recovery.subscriptionState === 'active' || recovery.subscriptionState === 'none'
      ? 'Aktif'
      : recovery.subscriptionState === 'expired'
      ? 'Masa aktif paket telah berakhir'
      : recovery.subscriptionState === 'suspended'
      ? 'Langganan sedang dinonaktifkan'
      : 'Status langganan belum terbaca',
  });

  // Live write probe on workspace root (for owner) or member doc check (for editor)
  let writeProbeOk = false;
  let writeProbeDetail = '';
  if (recovery.isOwnWorkspace) {
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId), {
        updatedAt: serverTimestamp(),
      });
      writeProbeOk = true;
      writeProbeDetail = 'Tulis ke Cloud berhasil diverifikasi';
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      writeProbeOk = false;
      writeProbeDetail = `Gagal tulis ke workspace (${code})`;
    }
  } else {
    try {
      const memberSnap = await getDocFromServer(
        doc(db, 'workspaces', workspaceId, 'members', auth.currentUser.uid)
      );
      const role = memberSnap.exists() ? memberSnap.data()?.role : null;
      writeProbeOk = role === 'editor';
      writeProbeDetail =
        role === 'editor'
          ? 'Terdaftar sebagai Editor di Workspace Tim'
          : role === 'viewer'
          ? 'Peran Anda Viewer (hanya baca & review)'
          : 'Keanggotaan tim tidak ditemukan';
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      writeProbeOk = false;
      writeProbeDetail = `Gagal cek peran tim (${code})`;
    }
  }
  checks.push({
    label: 'Uji Tulis Database Cloud',
    ok: writeProbeOk,
    detail: writeProbeDetail,
  });

  // Queue read & schema audit
  let queueOk = false;
  let queueDetail = '';
  try {
    const queueSnap = await getDocs(
      query(collection(db, 'workspaces', workspaceId, 'queue'), where('ownerId', '==', workspaceId))
    );
    let legacyTsCount = 0;
    let extraKeyCount = 0;
    queueSnap.forEach((d) => {
      const data = d.data();
      if (!(data?.createdAt instanceof Timestamp)) legacyTsCount += 1;
      if (Object.keys(data || {}).some((k) => !ALLOWED_QUEUE_DOC_KEYS.has(k))) {
        extraKeyCount += 1;
      }
    });
    queueOk = true;
    queueDetail =
      legacyTsCount > 0 || extraKeyCount > 0
        ? `${queueSnap.size} item terbaca (${legacyTsCount} timestamp lama, ${extraKeyCount} field lama — otomatis diperbaiki saat disimpan)`
        : `${queueSnap.size} item Queue siap disinkronkan`;
  } catch (err) {
    const code = (err as { code?: string })?.code || 'unknown';
    queueOk = false;
    queueDetail = `Gagal membaca Queue (${code})`;
  }
  checks.push({
    label: 'Audit Dokumen Content Queue',
    ok: queueOk,
    detail: queueDetail,
  });

  const allOk = checks.every((c) => c.ok);
  return {
    ok: allOk,
    summary: allOk
      ? 'Semua jalur Cloud Sync normal! Simpan cover & ubah status siap dipakai.'
      : 'Ditemukan kendala pada Cloud Sync — cek detail di bawah.',
    checks,
  };
}

function getTodayWibYmd(): string {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const yyyy = wib.getUTCFullYear();
  const mm = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function sanitizeQueueItemForSnapshot(item: ContentQueueItem): ContentQueueItem {
  const safeCarousel = Array.isArray(item.carouselImageUrls)
    ? item.carouselImageUrls
        .filter((u) => typeof u === 'string' && !u.startsWith('data:'))
        .slice(0, 12)
    : undefined;
  const safeImageUrl =
    typeof item.imageUrl === 'string' && !item.imageUrl.startsWith('data:')
      ? item.imageUrl.slice(0, 2000)
      : undefined;
  const safeVideoUrl =
    typeof item.videoUrl === 'string' && !item.videoUrl.startsWith('data:')
      ? item.videoUrl.slice(0, 2000)
      : undefined;

  return stripUndefinedDeep({
    id: clampNonEmpty(item.id, 128, `q_${Date.now()}`),
    campaignId: item.campaignId ? clampString(item.campaignId, 128) : undefined,
    brandName: clampNonEmpty(item.brandName, 120, 'Brand'),
    title: clampNonEmpty(item.title, 300, 'Konten'),
    agentSource: VALID_AGENTS.has(item.agentSource) ? item.agentSource : 'copywriter',
    channel: clampNonEmpty(item.channel, 100, 'Instagram'),
    contentType: clampNonEmpty(item.contentType, 160, 'Post'),
    body: clampString(item.body, 8000),
    metadataSummary: clampString(item.metadataSummary, 400),
    status: VALID_STATUSES.has(item.status) ? item.status : 'Draft',
    scheduledFor: clampString(item.scheduledFor, 64),
    scheduledTime: item.scheduledTime ? clampString(item.scheduledTime, 10) : undefined,
    autoPublishEnabled:
      typeof item.autoPublishEnabled === 'boolean' ? item.autoPublishEnabled : undefined,
    cloudScheduleMessageId: item.cloudScheduleMessageId
      ? clampString(item.cloudScheduleMessageId, 128)
      : undefined,
    cloudScheduleAtIso: item.cloudScheduleAtIso
      ? clampString(item.cloudScheduleAtIso, 64)
      : undefined,
    publishedAt: item.publishedAt ? clampString(item.publishedAt, 64) : undefined,
    publishedUrl: item.publishedUrl ? clampString(item.publishedUrl, 500) : undefined,
    mediaType:
      item.mediaType === 'image' || item.mediaType === 'video' || item.mediaType === 'carousel'
        ? item.mediaType
        : undefined,
    imageUrl: safeImageUrl,
    carouselImageUrls: safeCarousel && safeCarousel.length > 0 ? safeCarousel : undefined,
    imageAspectRatio:
      item.imageAspectRatio && VALID_RATIOS.has(item.imageAspectRatio)
        ? item.imageAspectRatio
        : undefined,
    videoUrl: safeVideoUrl,
    videoDurationSec:
      typeof item.videoDurationSec === 'number' && Number.isFinite(item.videoDurationSec)
        ? Math.max(0, Math.min(3600, Math.round(item.videoDurationSec)))
        : undefined,
    leadCtaKeyword: item.leadCtaKeyword ? clampString(item.leadCtaKeyword, 80) : undefined,
    publishTargets: Array.isArray(item.publishTargets) ? item.publishTargets.slice(0, 4) : undefined,
    tiktokCaption: item.tiktokCaption ? clampString(item.tiktokCaption, 2200) : undefined,
    instagramUserTags: Array.isArray(item.instagramUserTags)
      ? item.instagramUserTags.slice(0, 20)
      : undefined,
    instagramCollaborators: Array.isArray(item.instagramCollaborators)
      ? item.instagramCollaborators.slice(0, 3)
      : undefined,
    revisionCount:
      typeof item.revisionCount === 'number' && Number.isFinite(item.revisionCount)
        ? Math.max(0, Math.min(10000, Math.round(item.revisionCount)))
        : 0,
    updatedAt: clampNonEmpty(item.updatedAt, 64, new Date().toISOString()),
  }) as ContentQueueItem;
}

export async function saveCloudQueueSnapshot(
  uid: string,
  items: ContentQueueItem[],
  options?: { trigger?: 'auto-daily' | 'manual'; label?: string }
): Promise<QueueSnapshotRecord> {
  const trigger: 'auto-daily' | 'manual' = options?.trigger ?? 'manual';
  const dateYmd = getTodayWibYmd();
  const snapshotId =
    trigger === 'auto-daily'
      ? `auto_${dateYmd.replace(/-/g, '')}`
      : `manual_${dateYmd.replace(/-/g, '')}_${Date.now().toString(36)}`;
  const safeId = sanitizeFirestoreId(snapshotId, 'snap');
  const defaultLabel =
    trigger === 'auto-daily'
      ? `Auto-Backup Harian (${dateYmd} WIB)`
      : `Snapshot Manual (${dateYmd} WIB)`;
  const label = clampNonEmpty(options?.label || defaultLabel, 160, defaultLabel);

  // Prioritize Scheduled/Approved/Published items first, then most recently updated, while keeping total under Firestore 1 MB cap
  const priorityScore = (it: ContentQueueItem) =>
    it.status === 'Scheduled'
      ? 4
      : it.status === 'Approved'
        ? 3
        : it.status === 'Published'
          ? 2
          : 1;
  const sorted = [...items].sort((a, b) => {
    const diff = priorityScore(b) - priorityScore(a);
    if (diff !== 0) return diff;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });

  const packed: ContentQueueItem[] = [];
  let approxBytes = 4096;
  const MAX_SNAPSHOT_BYTES = 720_000;
  for (const raw of sorted.slice(0, 450)) {
    const clean = sanitizeQueueItemForSnapshot(raw);
    const est = JSON.stringify(clean).length + 32;
    if (approxBytes + est > MAX_SNAPSHOT_BYTES) break;
    packed.push(clean);
    approxBytes += est;
  }

  const ref = doc(db, 'workspaces', uid, 'queueSnapshots', safeId);
  const existingSnap = await getDoc(ref).catch(() => null);
  const existingCreated =
    existingSnap?.exists() && existingSnap.data()?.createdAt instanceof Timestamp
      ? (existingSnap.data()?.createdAt as Timestamp)
      : undefined;

  const payload = {
    id: safeId,
    ownerId: uid,
    dateYmd,
    label,
    trigger,
    itemCount: packed.length,
    items: packed,
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);

  // Best-effort retention: keep max 14 daily auto-snapshots so storage stays lean
  if (trigger === 'auto-daily') {
    void getDocs(
      query(collection(db, 'workspaces', uid, 'queueSnapshots'), where('ownerId', '==', uid))
    )
      .then((snap) => {
        const autoDocs = snap.docs
          .filter((d) => d.data()?.trigger === 'auto-daily')
          .sort((a, b) => String(b.data()?.dateYmd || '').localeCompare(String(a.data()?.dateYmd || '')));
        const toPrune = autoDocs.slice(14);
        return Promise.all(toPrune.map((d) => deleteDoc(d.ref).catch(() => undefined)));
      })
      .catch(() => undefined);
  }

  const nowIso = new Date().toISOString();
  return {
    id: safeId,
    dateYmd,
    label,
    trigger,
    itemCount: packed.length,
    items: packed,
    createdAt: existingCreated ? existingCreated.toDate().toISOString() : nowIso,
    updatedAt: nowIso,
  };
}

export async function listCloudQueueSnapshots(uid: string): Promise<QueueSnapshotRecord[]> {
  const snap = await getDocs(
    query(collection(db, 'workspaces', uid, 'queueSnapshots'), where('ownerId', '==', uid))
  );
  const list: QueueSnapshotRecord[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    const rawItems = Array.isArray(d.items) ? (d.items as ContentQueueItem[]) : [];
    list.push({
      id: String(d.id || docSnap.id),
      dateYmd: String(d.dateYmd || ''),
      label: String(d.label || 'Backup Content Queue'),
      trigger: d.trigger === 'auto-daily' ? 'auto-daily' : 'manual',
      itemCount: typeof d.itemCount === 'number' ? d.itemCount : rawItems.length,
      items: rawItems,
      createdAt: timestampToIso(d.createdAt),
      updatedAt: timestampToIso(d.updatedAt),
    });
  });
  list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return list;
}

export async function deleteCloudQueueSnapshot(uid: string, snapshotId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(snapshotId, 'snap');
  await deleteDoc(doc(db, 'workspaces', uid, 'queueSnapshots', safeId));
}

