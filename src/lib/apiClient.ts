import { auth } from './firebase';
import type {
  AbTestRecommendation,
  AdObjective,
  AgentKey,
  AlgorithmRadarOutput,
  AlgorithmRadarPlatform,
  ArticleToReelsDuration,
  ArticleToReelsMode,
  ArticleToReelsOutput,
  AudienceVoiceOutput,
  BRollAspectRatio,
  BRollDirectorOutput,
  BRollInputMode,
  BRollVisualStyle,
  BlueprintPayload,
  BrandBrain,
  BrandCharacterAsset,
  BrandConsistencyAuditResult,
  BrandConsistencyContentSample,
  BrandDeepMarketResearchResult,
  BrandDocumentIngestResult,
  BrandKnowledgeDocCategory,
  BrandMode,
  CampaignAnalysisOutput,
  CampaignChannelMix,
  CampaignMetricsInput,
  CarouselQcReviewResult,
  CarouselQcReviewerProvider,
  CarouselQcReviewSlideInput,
  CarouselSlideDraft,
  CarouselSlideSubtitlesOutput,
  CarouselSubtitleMode,
  CharacterDnaExtractResult,
  CompetitorGapOutput,
  ContentCalendarOutput,
  ContentEvidenceAngle,
  ContentQueueItem,
  ContentRepurposeOutput,
  ContentStrategyOutput,
  DrivePhotoCandidate,
  DrivePhotoContentContext,
  DrivePhotoRecommendOutput,
  FacebookEditorialSummaryOutput,
  GuardrailCheckOutput,
  ImageAspectRatio,
  InsightEvaluationScope,
  InsightEvaluatorProvider,
  InsightEvaluatorProviderStatus,
  MarketResearchOutput,
  NewsToContentFormat,
  NewsToContentOutput,
  NewsToContentPerspective,
  OrchestratorBrief,
  OrganicInsightEvaluationResult,
  OrganicMetricsInput,
  OrganicRehookOutput,
  OrganicSpreadsheetSummary,
  OutputLanguage,
  PerformanceAdsOutput,
  PerformanceMemorySnippet,
  PhotoPromptDirectorOutput,
  PhotoPromptMode,
  PhotoToVideoAspectRatio,
  PhotoToVideoPromptOutput,
  PhotoToVideoStyle,
  PosterVisualAuditResult,
  PosterVisualAuditSegment,
  QuickDailyStoryOutput,
  QuickStoryTheme,
  ReelsLeadCopyOutput,
  RepurposeTargetChannel,
  SeoContentOutput,
  SeoManualOptimizeMode,
  SeoOutputFormat,
  SeoSourceQueueDraft,
  SlidePhotoAutoMatchOutput,
  SlidePhotoAutoMatchSlideInput,
  ThreadsStoryOutput,
  ThreadsStoryPerspective,
  ThreadsStoryStyle,
  UploadedMediaResult,
  UrlIngestResult,
  VideoPublishTarget,
  VisualIdentityExtractResult,
  VisualIdentityRecommendationsResult,
  VoiceoverDialogueTurn,
  VoiceoverGenerateResult,
  VoiceoverMode,
  VoiceoverStylePreset,
  VoiceoverVoiceName,
  WebhookAuthHeader,
  WebhookProvider,
  WebhookPublishResult,
  YoutubeToContentFormat,
  YoutubeToContentOutput,
  YoutubeToContentPerspective,
  YoutubeToContentSplitMode,
} from '../shared/marketingTypes';

export async function getFirebaseBearerToken(forceRefresh = false): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export interface ApiRetryStatus {
  url: string;
  attempt: number;
  maxRetries: number;
  waitSec: number;
  reason: string;
  statusCode?: number | null;
}

type RetryStatusListener = (status: ApiRetryStatus | null) => void;

const retryStatusListeners = new Set<RetryStatusListener>();
let currentRetryStatus: ApiRetryStatus | null = null;
let retryTokenCounter = 0;
let activeRetryToken = 0;
const inFlightPostRequests = new Map<string, Promise<{ data: unknown; model: string }>>();

function emitRetryStatus(status: ApiRetryStatus | null, token: number): void {
  if (status === null && token !== activeRetryToken) return;
  if (status !== null) {
    activeRetryToken = token;
  } else {
    activeRetryToken = 0;
  }
  currentRetryStatus = status;
  retryStatusListeners.forEach((listener) => {
    try {
      listener(status);
    } catch {
      // ignore subscriber errors
    }
  });
}

export interface SubscriptionLimitEvent {
  code: string;
  message: string;
  requiredCredits?: number;
}

type SubscriptionLimitListener = (event: SubscriptionLimitEvent) => void;

const subscriptionLimitListeners = new Set<SubscriptionLimitListener>();
let activeBillingWorkspaceId: string | null = null;
let activeAlgorithmRulesForApi: string[] = [];

export function setActiveBillingWorkspaceId(uid: string | null): void {
  activeBillingWorkspaceId = uid && uid.trim() ? uid.trim() : null;
}

export function setActiveAlgorithmRulesForApi(rules: string[]): void {
  activeAlgorithmRulesForApi = Array.isArray(rules)
    ? rules
        .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
        .map((r) => r.trim().slice(0, 240))
        .slice(0, 15)
    : [];
}

export function subscribeSubscriptionLimitEvents(
  listener: SubscriptionLimitListener
): () => void {
  subscriptionLimitListeners.add(listener);
  return () => {
    subscriptionLimitListeners.delete(listener);
  };
}

function emitSubscriptionLimitEvent(event: SubscriptionLimitEvent): void {
  subscriptionLimitListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeApiRetryStatus(listener: RetryStatusListener): () => void {
  retryStatusListeners.add(listener);
  listener(currentRetryStatus);
  return () => {
    retryStatusListeners.delete(listener);
  };
}

function isAutoRetryableEndpoint(url: string): boolean {
  return url.startsWith('/api/orchestrator/') || url.startsWith('/api/agents/');
}

function isRetryableHttpStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function getRetryReasonLabel(status: number | null): string {
  if (status === 429) return 'Batas kuota kecepatan Gemini sementara penuh (429)';
  if (status === 504) return 'Waktu tunggu server AI melewati batas (504)';
  if (status === 502 || status === 503) return 'Server Gemini sedang padat sementara (503)';
  return 'Koneksi ke server AI sempat terputus sementara';
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitWithCountdown(
  totalMs: number,
  info: Omit<ApiRetryStatus, 'waitSec'>,
  token: number
): Promise<void> {
  let remainingMs = totalMs;
  while (remainingMs > 0) {
    emitRetryStatus({ ...info, waitSec: Math.max(1, Math.ceil(remainingMs / 1000)) }, token);
    const step = Math.min(1000, remainingMs);
    await sleepMs(step);
    remainingMs -= step;
  }
  emitRetryStatus({ ...info, waitSec: 0 }, token);
}

function parseServerRetryAfterMs(
  response: Response,
  payload: Record<string, unknown>
): number | null {
  if (typeof payload.retryAfterSec === 'number' && Number.isFinite(payload.retryAfterSec) && payload.retryAfterSec > 0) {
    return Math.ceil(payload.retryAfterSec * 1000);
  }
  const headerVal = response.headers.get('Retry-After');
  if (headerVal) {
    const parsed = Number.parseFloat(headerVal);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.ceil(parsed * 1000);
    }
  }
  return null;
}

function computeClientRetryDelayMs(
  status: number,
  attemptIndex: number,
  serverRetryAfterMs: number | null
): number {
  const jitter = Math.floor(Math.random() * 800);
  if (status === 429) {
    const baseMs =
      serverRetryAfterMs !== null
        ? attemptIndex === 0
          ? serverRetryAfterMs
          : Math.round(serverRetryAfterMs * 1.45)
        : attemptIndex === 0
          ? 12_000
          : 20_000;
    const minMs = attemptIndex === 0 ? 8_000 : 15_000;
    const maxMs = attemptIndex === 0 ? 20_000 : 28_000;
    return Math.min(maxMs, Math.max(minMs, baseMs)) + jitter;
  }
  const baseMs =
    serverRetryAfterMs !== null
      ? attemptIndex === 0
        ? serverRetryAfterMs
        : Math.round(serverRetryAfterMs * 1.5)
      : attemptIndex === 0
        ? 4_000
        : 8_500;
  const minMs = attemptIndex === 0 ? 3_200 : 6_500;
  const maxMs = attemptIndex === 0 ? 10_000 : 15_000;
  return Math.min(maxMs, Math.max(minMs, baseMs)) + jitter;
}

async function postJson<T>(url: string, body: unknown): Promise<{ data: T; model: string }> {
  const effectiveBody =
    isAutoRetryableEndpoint(url) &&
    activeAlgorithmRulesForApi.length > 0 &&
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    !('activeAlgorithmRules' in (body as Record<string, unknown>))
      ? { ...(body as Record<string, unknown>), activeAlgorithmRules: activeAlgorithmRulesForApi }
      : body;
  const serializedBody = JSON.stringify(effectiveBody);
  // Deduplicate simultaneous identical clicks while an AI call is already in flight
  const canCoalesce = isAutoRetryableEndpoint(url) && serializedBody.length <= 120_000;
  const inFlightKey = canCoalesce ? `${url}::${serializedBody}` : null;
  if (inFlightKey) {
    const existing = inFlightPostRequests.get(inFlightKey);
    if (existing) {
      return (await existing) as { data: T; model: string };
    }
  }

  const runRequest = async (): Promise<{ data: T; model: string }> => {
    const canRetry = isAutoRetryableEndpoint(url);
    const maxRetries = canRetry ? 2 : 0;
    const networkRetryDelaysMs = [3_500, 7_500];
    const token = ++retryTokenCounter;
    let refreshedAuthOnce = false;

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const idToken = await getFirebaseBearerToken(refreshedAuthOnce);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
        if (activeBillingWorkspaceId) {
          headers['X-Workspace-Owner-Id'] = activeBillingWorkspaceId;
        }

        let response: Response;
        try {
          response = await fetch(url, {
            method: 'POST',
            headers,
            body: serializedBody,
          });
        } catch (networkErr) {
          if (attempt < maxRetries) {
            const jitter = Math.floor(Math.random() * 600);
            const delayMs = (networkRetryDelaysMs[attempt] ?? 8_000) + jitter;
            await waitWithCountdown(
              delayMs,
              {
                url,
                attempt: attempt + 1,
                maxRetries,
                reason: getRetryReasonLabel(null),
                statusCode: null,
              },
              token
            );
            continue;
          }
          throw new Error(
            networkErr instanceof Error
              ? `Koneksi ke server terputus: ${networkErr.message}`
              : 'Koneksi ke server terputus sementara. Silakan coba lagi.'
          );
        }

        let payload: Record<string, unknown> = {};
        try {
          payload = (await response.json()) as Record<string, unknown>;
        } catch {
          // Non-JSON response fallback
        }

        if (response.ok) {
          return payload as { data: T; model: string };
        }

        // If Firebase ID token just expired, refresh once and retry immediately
        if (response.status === 401 && !refreshedAuthOnce && auth.currentUser) {
          refreshedAuthOnce = true;
          const freshToken = await getFirebaseBearerToken(true);
          if (freshToken) {
            const retryHeaders: Record<string, string> = {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${freshToken}`,
            };
            if (activeBillingWorkspaceId) {
              retryHeaders['X-Workspace-Owner-Id'] = activeBillingWorkspaceId;
            }
            const retryResp = await fetch(url, {
              method: 'POST',
              headers: retryHeaders,
              body: serializedBody,
            });
            let retryPayload: Record<string, unknown> = {};
            try {
              retryPayload = (await retryResp.json()) as Record<string, unknown>;
            } catch {
              // ignore
            }
            if (retryResp.ok) {
              return retryPayload as { data: T; model: string };
            }
            response = retryResp;
            payload = retryPayload;
          }
        }

        if (response.status === 401) {
          const message =
            typeof payload.error === 'string'
              ? payload.error
              : 'Sesi login Google dibutuhkan. Klik tombol "Masuk Google" di pojok kanan atas untuk melanjutkan.';
          throw new Error(message);
        }

        if (response.status === 402) {
          const code = typeof payload.code === 'string' ? payload.code : 'QUOTA_EXCEEDED';
          const message =
            typeof payload.error === 'string'
              ? payload.error
              : 'Kuota Kredit AI atau masa aktif paket Anda telah habis. Silakan upgrade paket untuk melanjutkan.';
          const requiredCredits =
            typeof payload.requiredCredits === 'number' ? payload.requiredCredits : undefined;
          emitSubscriptionLimitEvent({ code, message, requiredCredits });
          throw new Error(message);
        }

        const nonRetryableClientError =
          response.status === 400 ||
          response.status === 403 ||
          response.status === 413 ||
          response.status === 422;

        const retryableFailure =
          !nonRetryableClientError &&
          (isRetryableHttpStatus(response.status) || payload.retryable === true);

        if (retryableFailure && attempt < maxRetries) {
          const serverRetryAfterMs = parseServerRetryAfterMs(response, payload);
          const delayMs = computeClientRetryDelayMs(response.status, attempt, serverRetryAfterMs);
          await waitWithCountdown(
            delayMs,
            {
              url,
              attempt: attempt + 1,
              maxRetries,
              reason: getRetryReasonLabel(response.status),
              statusCode: response.status,
            },
            token
          );
          continue;
        }

        let fallbackMessage = `Request failed with status ${response.status}`;
        if (response.status === 504) {
          fallbackMessage =
            'Waktu tunggu server habis (504). Proses AI atau pencarian URL terlalu lama — klik lanjutkan tahap ini beberapa detik lagi.';
        } else if (response.status === 502 || response.status === 503) {
          fallbackMessage =
            'Server Gemini sedang padat sementara (503) meski sudah dicoba ulang otomatis. Tunggu 10 detik lalu klik lanjutkan tahap ini.';
        } else if (response.status === 413) {
          fallbackMessage =
            'Ukuran file terlalu besar untuk batas server (413). Kompres PDF ke bawah 3 MB atau gunakan mode tempel teks dokumen.';
        } else if (response.status === 429) {
          fallbackMessage =
            'Batas kecepatan permintaan sementara penuh (429) meski sudah dicoba ulang otomatis. Tunggu 15–30 detik lalu klik lanjutkan tahap ini.';
        }
        const message = typeof payload.error === 'string' ? payload.error : fallbackMessage;
        throw new Error(message);
      }

      throw new Error('Permintaan gagal setelah beberapa percobaan ulang otomatis.');
    } finally {
      emitRetryStatus(null, token);
    }
  };

  if (!inFlightKey) {
    return runRequest();
  }

  const sharedPromise = runRequest().finally(() => {
    inFlightPostRequests.delete(inFlightKey);
  });
  inFlightPostRequests.set(inFlightKey, sharedPromise);
  return sharedPromise;
}

export async function fetchBlueprint(): Promise<BlueprintPayload> {
  const bearer = await getFirebaseBearerToken();
  const headers: Record<string, string> = {};
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }
  const response = await fetch('/api/blueprint', { headers });
  if (!response.ok) {
    throw new Error(`Gagal memuat blueprint (${response.status})`);
  }
  return (await response.json()) as BlueprintPayload;
}

export function requestOrchestratorBrief(params: {
  brand: BrandBrain;
  goal: string;
  adObjective: AdObjective;
  language: OutputLanguage;
  marketRegion?: string;
  performanceMemory?: PerformanceMemorySnippet[];
  channelMix?: CampaignChannelMix;
}) {
  return postJson<OrchestratorBrief>('/api/orchestrator/brief', params);
}

export function requestMarketResearch(params: {
  brand: BrandBrain;
  goal: string;
  orchestratorBrief?: OrchestratorBrief;
  language: OutputLanguage;
  useSearchGrounding: boolean;
  marketRegion?: string;
  referenceUrls?: string[];
  performanceMemory?: PerformanceMemorySnippet[];
}) {
  return postJson<MarketResearchOutput>('/api/agents/researcher', params);
}

export function requestContentCopy(params: {
  brand: BrandBrain;
  goal: string;
  orchestratorBrief?: OrchestratorBrief;
  marketResearch?: MarketResearchOutput;
  referenceUrls?: string[];
  includeDataComparison?: boolean;
  evidenceAngle?: ContentEvidenceAngle;
  marketRegion?: string;
  language: OutputLanguage;
  channelMix?: CampaignChannelMix;
  includeAbHooks?: boolean;
  performanceMemory?: PerformanceMemorySnippet[];
}) {
  return postJson<ContentStrategyOutput>('/api/agents/copywriter', params);
}

export function requestPerformanceAds(params: {
  brand: BrandBrain;
  goal: string;
  adObjective: AdObjective;
  orchestratorBrief?: OrchestratorBrief;
  marketResearch?: MarketResearchOutput;
  language: OutputLanguage;
}) {
  return postJson<PerformanceAdsOutput>('/api/agents/ads', params);
}

export function requestSeoArticle(params: {
  brand: BrandBrain;
  seedKeyword: string;
  searchIntent: string;
  campaignContext?: string;
  outputFormat?: SeoOutputFormat;
  sourceQueueDraft?: SeoSourceQueueDraft;
  reframeAuthority?: boolean;
  referenceUrls?: string[];
  includeDataComparison?: boolean;
  evidenceAngle?: ContentEvidenceAngle;
  marketRegion?: string;
  language: OutputLanguage;
}) {
  return postJson<SeoContentOutput>('/api/agents/seo', params);
}

export function requestManualArticleSeoOptimize(params: {
  brand: BrandBrain;
  manualTitle?: string;
  manualArticleText: string;
  targetKeyword?: string;
  searchIntent?: string;
  optimizeMode: SeoManualOptimizeMode;
  outputFormat?: SeoOutputFormat;
  reframeAuthority?: boolean;
  language: OutputLanguage;
}) {
  return postJson<SeoContentOutput>('/api/agents/seo-optimize-manual', params);
}

export function requestArticleToReels(params: {
  brand: BrandBrain;
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword?: string;
  durationSec: ArticleToReelsDuration;
  mode: ArticleToReelsMode;
  customFocus?: string;
  language: OutputLanguage;
}) {
  return postJson<ArticleToReelsOutput>('/api/agents/article-to-reels', params);
}

export function requestBRollDirector(params: {
  brand?: BrandBrain;
  title: string;
  inputMode: BRollInputMode;
  sourceText: string;
  aspectRatio: BRollAspectRatio;
  visualStyle: BRollVisualStyle;
  customDirection?: string;
  characterAsset?: BrandCharacterAsset;
  language: OutputLanguage;
}) {
  return postJson<BRollDirectorOutput>('/api/agents/broll-director', params);
}

export function requestCampaignAnalysis(params: {
  brand: BrandBrain;
  metrics: CampaignMetricsInput;
  language: OutputLanguage;
}) {
  return postJson<CampaignAnalysisOutput>('/api/agents/analyst', params);
}

export function requestOrganicContentAnalysis(params: {
  brand: BrandBrain;
  organicMetrics: OrganicMetricsInput;
  language: OutputLanguage;
}) {
  return postJson<CampaignAnalysisOutput>('/api/agents/analyst-organic', params);
}

export async function requestInsightEvaluatorProviders(): Promise<InsightEvaluatorProviderStatus[]> {
  const token = await getFirebaseBearerToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch('/api/agents/insight-evaluator/providers', { headers });
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: InsightEvaluatorProviderStatus[] };
  return Array.isArray(json.data) ? json.data : [];
}

export function requestOrganicInsightEvaluation(params: {
  brand: BrandBrain;
  reviewer?: InsightEvaluatorProvider;
  insightImages?: Array<{ dataUrl: string; label?: string }>;
  spreadsheetSummary?: OrganicSpreadsheetSummary;
  manualMetrics?: Partial<OrganicMetricsInput>;
  scope?: InsightEvaluationScope;
  contextNote?: string;
  language: OutputLanguage;
}) {
  return postJson<OrganicInsightEvaluationResult>('/api/agents/insight-evaluator', params);
}

export function requestAgentRevision<T>(params: {
  agent: AgentKey;
  brand: BrandBrain;
  language: OutputLanguage;
  previousOutput: T;
  feedback: string;
  campaignContext?: string;
}) {
  return postJson<T>('/api/agents/revise', params);
}

export function requestBrandBrainUrlIngest(params: {
  brandUrl?: string;
  competitorUrls: string[];
  socialSnippet?: string;
  screenshotImages?: Array<{ dataUrl: string; label?: string }>;
  brandMode?: BrandMode;
  language: OutputLanguage;
}) {
  return postJson<UrlIngestResult>('/api/agents/ingest-url', params);
}

export function requestBrandDocumentIngest(params: {
  pdfDataUrl?: string;
  documentText?: string;
  fileName: string;
  categoryHint?: BrandKnowledgeDocCategory | 'auto';
  existingBrand?: BrandBrain;
  brandMode?: BrandMode;
  language: OutputLanguage;
}) {
  return postJson<BrandDocumentIngestResult>('/api/agents/ingest-document', params);
}

export function requestDeepBrandMarketResearch(params: {
  brand: BrandBrain;
  focusArea?: string;
  rawClientBrief?: {
    priceAndSize?: string;
    originCity?: string;
    rawStrengths?: string;
  };
  language: OutputLanguage;
}) {
  return postJson<BrandDeepMarketResearchResult>('/api/agents/deep-brand-research', params);
}

export function requestPosterVisualAudit(params: {
  brand: BrandBrain;
  posterImages: Array<{ dataUrl: string; label?: string }>;
  targetSegment?: PosterVisualAuditSegment;
  posterContextNote?: string;
  language: OutputLanguage;
}) {
  return postJson<PosterVisualAuditResult>('/api/agents/audit-poster-vp', params);
}

export function requestCarouselQcReview(params: {
  brand: BrandBrain;
  slides: CarouselQcReviewSlideInput[];
  aspectRatio?: string;
  contentTitle?: string;
  captionText?: string;
  reviewer?: CarouselQcReviewerProvider;
  language: OutputLanguage;
}) {
  return postJson<CarouselQcReviewResult>('/api/agents/review-carousel-qc', params);
}

export function requestAdsFromAnalysis(params: {
  brand: BrandBrain;
  metrics: CampaignMetricsInput;
  analysis: CampaignAnalysisOutput;
  focusedAbTest?: AbTestRecommendation;
  language: OutputLanguage;
}) {
  return postJson<PerformanceAdsOutput>('/api/agents/ads-from-analysis', params);
}

export function requestOrganicRehooksFromAnalysis(params: {
  brand: BrandBrain;
  organicMetrics: OrganicMetricsInput;
  analysis: CampaignAnalysisOutput;
  focusedAbTest?: AbTestRecommendation;
  language: OutputLanguage;
}) {
  return postJson<OrganicRehookOutput>('/api/agents/organic-rehooks', params);
}

export function requestGuardrailAudit(params: {
  brand: BrandBrain;
  title: string;
  channel: string;
  body: string;
  language: OutputLanguage;
}) {
  return postJson<GuardrailCheckOutput>('/api/agents/guardrail', params);
}

export function requestContentCalendar(params: {
  brand: BrandBrain;
  monthTheme: string;
  startDate: string;
  totalSlots: number;
  channels: string[];
  campaignContext?: string;
  referenceUrls?: string[];
  includeDataComparison?: boolean;
  evidenceAngle?: ContentEvidenceAngle;
  marketRegion?: string;
  language: OutputLanguage;
}) {
  return postJson<ContentCalendarOutput>('/api/agents/calendar', params);
}

export function requestWebhookPublish(params: {
  webhookUrl: string;
  provider: WebhookProvider;
  authHeader: WebhookAuthHeader;
  authToken?: string;
  brandName: string;
  accountTag?: string;
  items: ContentQueueItem[];
  isTest?: boolean;
}) {
  return postJson<WebhookPublishResult>('/api/webhook/publish', params);
}

export interface WebhookScheduleModeInfo {
  configured: boolean;
  provider: 'qstash' | 'browser';
  maxDelayDays: number;
}

export interface CloudWebhookScheduleResult {
  messageId: string;
  scheduledAtIso: string;
  scheduledUnix: number;
  urlHost: string;
  provider: 'qstash';
  maxDelayDays: number;
}

export interface CloudWebhookCancelResult {
  cancelled: boolean;
  messageId: string;
  skipped?: boolean;
}

export async function fetchWebhookScheduleMode(): Promise<WebhookScheduleModeInfo> {
  try {
    const token = await getFirebaseBearerToken(false);
    if (!token) {
      return { configured: false, provider: 'browser', maxDelayDays: 7 };
    }
    const response = await fetch('/api/webhook/schedule-mode', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      return { configured: false, provider: 'browser', maxDelayDays: 7 };
    }
    const payload = (await response.json()) as { data?: WebhookScheduleModeInfo };
    if (payload.data && typeof payload.data.configured === 'boolean') {
      return payload.data;
    }
    return { configured: false, provider: 'browser', maxDelayDays: 7 };
  } catch {
    return { configured: false, provider: 'browser', maxDelayDays: 7 };
  }
}

export function requestCloudWebhookSchedule(params: {
  webhookUrl: string;
  provider: WebhookProvider;
  authHeader: WebhookAuthHeader;
  authToken?: string;
  brandName: string;
  accountTag?: string;
  items: ContentQueueItem[];
  scheduledAtIso: string;
  previousMessageId?: string;
}) {
  return postJson<CloudWebhookScheduleResult>('/api/webhook/schedule', params);
}

export function requestCancelCloudWebhookSchedule(messageId: string) {
  return postJson<CloudWebhookCancelResult>('/api/webhook/schedule-cancel', { messageId });
}

export interface RecoveredCloudScheduledItem {
  messageId: string;
  qstashState: 'pending' | 'delivered' | 'failed';
  scheduledAtIso: string;
  itemId: string;
  brandName: string;
  title: string;
  channel: string;
  contentType: string;
  body: string;
  metadataSummary: string;
  scheduledFor: string;
  scheduledTime: string;
  imageUrl?: string;
  carouselImageUrls?: string[];
  videoUrl?: string;
  videoDurationSec?: number;
  mediaType?: 'image' | 'carousel' | 'video';
  imageAspectRatio?: ImageAspectRatio;
  leadCtaKeyword?: string;
  tiktokCaption?: string;
  publishTargets?: VideoPublishTarget[];
  instagramUserTags?: Array<{ username: string; x: number; y: number }>;
  instagramCollaborators?: string[];
}

export interface RecoverCloudScheduledResponse {
  items: RecoveredCloudScheduledItem[];
  scannedEvents: number;
  pendingCount: number;
  deliveredCount: number;
}

export function requestRecoverCloudScheduledItems() {
  return postJson<RecoverCloudScheduledResponse>('/api/webhook/recover-scheduled', {});
}

export type CloudScheduleDeliveryState =
  | 'pending'
  | 'delivered'
  | 'failed'
  | 'canceled'
  | 'unknown';

export interface CloudScheduleDeliveryStatusItem {
  state: CloudScheduleDeliveryState;
  rawState?: string;
  deliveredAtIso?: string;
  statusCode?: number;
  error?: string;
  retryCount?: number;
}

export interface CloudScheduleStatusResponse {
  configured: boolean;
  statuses: Record<string, CloudScheduleDeliveryStatusItem>;
}

export function requestCloudScheduleStatuses(messageIds: string[]) {
  return postJson<CloudScheduleStatusResponse>('/api/webhook/schedule-status', {
    messageIds,
  });
}

export function uploadQueueVisualMedia(params: {
  dataUrl: string;
  aspectRatio: ImageAspectRatio;
}) {
  return postJson<UploadedMediaResult>('/api/media/upload', params);
}

export interface VideoUploadModeInfo {
  mode: 'presigned' | 'client-token' | 'url-only';
  imageStorage?: 'vercel-blob' | 'ephemeral-tmp';
  isVercelProduction?: boolean;
  maxSizeMb: number;
  allowedContentTypes: string[];
}

export async function fetchVideoUploadMode(): Promise<VideoUploadModeInfo> {
  const response = await fetch('/api/media/video-upload-mode');
  if (!response.ok) {
    return {
      mode: 'url-only',
      imageStorage: 'ephemeral-tmp',
      isVercelProduction: false,
      maxSizeMb: 100,
      allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm'],
    };
  }
  const payload = (await response.json()) as { data?: VideoUploadModeInfo };
  return (
    payload.data ?? {
      mode: 'url-only',
      imageStorage: 'ephemeral-tmp',
      isVercelProduction: false,
      maxSizeMb: 100,
      allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm'],
    }
  );
}

export function requestVisualIdentityExtract(params: {
  images: string[];
  brandName?: string;
  language: OutputLanguage;
}) {
  return postJson<VisualIdentityExtractResult>('/api/agents/visual-extract', params);
}

export function requestVisualIdentityRecommendations(params: {
  brand: BrandBrain;
  stylePreference?: string;
  language: OutputLanguage;
}) {
  return postJson<VisualIdentityRecommendationsResult>('/api/agents/visual-recommend', params);
}

export function requestCarouselSlidesOptimize(params: {
  brand: BrandBrain;
  itemTitle: string;
  itemChannel: string;
  itemBody: string;
  slideCount: number;
  language: OutputLanguage;
}) {
  return postJson<{ slides: CarouselSlideDraft[] }>('/api/agents/carousel-slides', params);
}

export function requestCarouselSlideSubtitles(params: {
  brand: BrandBrain;
  itemTitle: string;
  itemChannel: string;
  itemBody: string;
  slides: Array<{
    index: number;
    role: CarouselSlideDraft['role'];
    kicker: string;
    headline: string;
    body: string;
  }>;
  targetSlideIndices: number[];
  mode: CarouselSubtitleMode;
  language: OutputLanguage;
}) {
  return postJson<CarouselSlideSubtitlesOutput>('/api/agents/carousel-subtitles', params);
}

export function requestInstagramCaptionPolish(params: {
  brand: BrandBrain;
  title: string;
  channel: string;
  currentBody: string;
  isCarousel: boolean;
  language: OutputLanguage;
}) {
  return postJson<{ caption: string }>('/api/agents/instagram-caption', params);
}

export function requestContentRepurpose(params: {
  brand: BrandBrain;
  sourceTitle: string;
  sourceChannel: string;
  sourceBody: string;
  targets: RepurposeTargetChannel[];
  language: OutputLanguage;
}) {
  return postJson<ContentRepurposeOutput>('/api/agents/repurpose', params);
}

export function requestDrivePhotoRecommendations(params: {
  brandName: string;
  contentContext: DrivePhotoContentContext;
  candidates: DrivePhotoCandidate[];
  targetCount: number;
  language?: OutputLanguage;
}) {
  return postJson<DrivePhotoRecommendOutput>('/api/agents/recommend-drive-photos', params);
}

export function requestReelsLeadCopy(params: {
  brand: BrandBrain;
  title: string;
  currentBody: string;
  leadCtaKeyword?: string;
  videoDurationSec?: number;
  language: OutputLanguage;
}) {
  return postJson<ReelsLeadCopyOutput>('/api/agents/reels-lead-copy', params);
}

export function requestPhotoPrompts(params: {
  brand: BrandBrain;
  headline: string;
  subcopy?: string;
  itemBody?: string;
  contentTitle?: string;
  channel: string;
  aspectRatio: ImageAspectRatio;
  mode: PhotoPromptMode;
  layoutContext?: string;
  slideRole?: 'cover' | 'content' | 'cta' | 'single';
  slideIndex?: number;
  slideTotal?: number;
  customDirection?: string;
  characterAsset?: BrandCharacterAsset;
  language: OutputLanguage;
}) {
  return postJson<PhotoPromptDirectorOutput>('/api/agents/photo-prompts', params);
}

export function requestPhotoToVideoPrompts(params: {
  imageDataUrl: string;
  brand?: BrandBrain;
  aspectRatio: PhotoToVideoAspectRatio;
  style: PhotoToVideoStyle;
  customDirection?: string;
  contextNote?: string;
  characterAsset?: BrandCharacterAsset;
  language: OutputLanguage;
}) {
  return postJson<PhotoToVideoPromptOutput>('/api/agents/photo-to-video-prompts', params);
}

export function requestCharacterDnaExtract(params: {
  images: string[];
  characterName: string;
  roleLabel?: string;
  brand?: BrandBrain;
  language: OutputLanguage;
}) {
  return postJson<CharacterDnaExtractResult>('/api/agents/character-dna', params);
}

export function requestTextToAudioVoiceover(params: {
  mode: VoiceoverMode;
  text?: string;
  voiceName: VoiceoverVoiceName;
  secondaryVoiceName?: VoiceoverVoiceName;
  speakerAName?: string;
  speakerBName?: string;
  dialogueTurns?: VoiceoverDialogueTurn[];
  stylePreset: VoiceoverStylePreset;
  customStyleDirection?: string;
  brand?: BrandBrain;
  language?: OutputLanguage;
}) {
  return postJson<VoiceoverGenerateResult>('/api/agents/text-to-audio', params);
}

export function requestNewsToContent(params: {
  brand: BrandBrain;
  newsUrl?: string;
  pastedText?: string;
  formats: NewsToContentFormat[];
  perspective: NewsToContentPerspective;
  includeSourceAttribution: boolean;
  customAngle?: string;
  language: OutputLanguage;
}) {
  return postJson<NewsToContentOutput>('/api/agents/news-to-content', params);
}

export function requestYoutubeToContent(params: {
  brand: BrandBrain;
  youtubeUrl?: string;
  startTime?: string;
  endTime?: string;
  pastedTranscript?: string;
  formats: YoutubeToContentFormat[];
  perspective: YoutubeToContentPerspective;
  splitMode: YoutubeToContentSplitMode;
  includeSourceAttribution: boolean;
  customAngle?: string;
  language: OutputLanguage;
}) {
  return postJson<YoutubeToContentOutput>('/api/agents/youtube-to-content', params);
}

export function requestBrandConsistencyAudit(params: {
  brand: BrandBrain;
  periodLabel: string;
  startDate: string;
  endDate: string;
  campaignBrief?: {
    campaignName: string;
    objective?: string;
    corePositioning?: string;
    primaryAngle?: string;
    offerSummary?: string;
    doEmphasize?: string[];
    avoidAngles?: string[];
  };
  contentSamples: BrandConsistencyContentSample[];
  visualImages: Array<{ dataUrl: string; label?: string }>;
  fieldNotes?: string;
  language: OutputLanguage;
}) {
  return postJson<BrandConsistencyAuditResult>('/api/agents/audit-brand-consistency', params);
}

export function requestQuickDailyStory(params: {
  brand: BrandBrain;
  storyTheme: QuickStoryTheme;
  topicHint?: string;
  recentQueueTitles?: string[];
  variationSeed?: string;
  language: OutputLanguage;
}) {
  return postJson<QuickDailyStoryOutput>('/api/agents/quick-daily-story', params);
}

export function requestAutoMatchSlidePhotos(params: {
  brand: BrandBrain;
  contentTitle: string;
  isStoryMode?: boolean;
  slides: SlidePhotoAutoMatchSlideInput[];
  candidates: DrivePhotoCandidate[];
  language: OutputLanguage;
}) {
  return postJson<SlidePhotoAutoMatchOutput>('/api/agents/auto-match-slide-photos', params);
}

export function requestAlgorithmRadar(params: {
  brand: BrandBrain;
  platform: AlgorithmRadarPlatform;
  focusNote?: string;
  language: OutputLanguage;
}) {
  return postJson<AlgorithmRadarOutput>('/api/agents/research/algorithm-radar', params);
}

export function requestCompetitorGapResearch(params: {
  brand: BrandBrain;
  customCompetitors?: string[];
  focusNote?: string;
  language: OutputLanguage;
}) {
  return postJson<CompetitorGapOutput>('/api/agents/research/competitor-gap', params);
}

export function requestAudienceVoiceResearch(params: {
  brand: BrandBrain;
  focusTopic?: string;
  language: OutputLanguage;
  performanceMemory?: PerformanceMemorySnippet[];
}) {
  return postJson<AudienceVoiceOutput>('/api/agents/research/audience-voice', params);
}

export function requestFacebookEditorialSummary(params: {
  brand: BrandBrain;
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword?: string;
  articleUrl?: string;
  urlSlug?: string;
  language: OutputLanguage;
}) {
  return postJson<FacebookEditorialSummaryOutput>('/api/agents/facebook-editorial-summary', params);
}

export function requestThreadsStory(params: {
  brand: BrandBrain;
  topicOrPremise?: string;
  sourceTitle?: string;
  sourceBody?: string;
  perspective: ThreadsStoryPerspective;
  storyStyle: ThreadsStoryStyle;
  postCount: number;
  language: OutputLanguage;
}) {
  return postJson<ThreadsStoryOutput>('/api/agents/threads-story', params);
}

export interface AgencyBridgeStatusInfo {
  telegramConfigured: boolean;
  hermesBridgeConfigured: boolean;
  qstashConfigured: boolean;
  publicBaseUrl: string;
}

export async function fetchAgencyBridgeStatus(): Promise<AgencyBridgeStatusInfo> {
  const token = await getFirebaseBearerToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch('/api/agency/status', {
    method: 'GET',
    headers,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: AgencyBridgeStatusInfo;
    error?: string;
  };
  if (!response.ok || !payload.data) {
    throw new Error(payload.error || 'Gagal memeriksa status Agency Hub & Hermes.');
  }
  return payload.data;
}

export function requestSendTelegramTestAlert() {
  return postJson<{ sent: boolean; sentAt: string }>('/api/agency/telegram-test', {});
}










