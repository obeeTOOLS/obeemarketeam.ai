import { GoogleGenAI, ThinkingLevel, type Schema } from '@google/genai';
import {
  buildAiCacheKey,
  notifyGeminiBackpressure,
  runWithBoundedConcurrency,
  runWithSmartAiCache,
  scheduleGeminiCall,
} from './aiTrafficControl.ts';
import {
  callGroqVisionWithAutoFallback,
  stripReasoningThinkTags,
} from './groqVisionHelper.ts';
import {
  DEFAULT_BRAND_VISUAL_IDENTITY,
  getBrandVisualIdentity,
  getWibDateParts,
  isCommunityBrand,
  isPersonalBrand,
  parseCanonicalYoutubeUrl,
  sanitizeCampaignChannelMix,
  sanitizeHexColor,
  WIB_TIME_ZONE,
  type AbTestRecommendation,
  type AdObjective,
  type AgentKey,
  type AlgorithmChangeStatus,
  type AlgorithmRadarOutput,
  type AlgorithmRadarPlatform,
  type AlgorithmSignalDirection,
  type ArticleToReelsDuration,
  type ArticleToReelsEpisode,
  type ArticleToReelsMode,
  type ArticleToReelsOutput,
  type AudienceIntentType,
  type AudienceRecommendedFormat,
  type AudienceVoiceOutput,
  type BRollAspectRatio,
  type BRollDirectorOutput,
  type BRollInputMode,
  type BRollSlotItem,
  type BRollVisualStyle,
  type BrandBrain,
  type BrandCharacterAsset,
  type BrandConsistencyAuditResult,
  type BrandConsistencyContentSample,
  type BrandConsistencyHealthStatus,
  type BrandDeepMarketResearchResult,
  type BrandDeepResearchIntentType,
  type BrandDocumentIngestResult,
  type BrandKnowledgeDocCategory,
  type BrandMode,
  type BrandValuePropositionArchitecture,
  type CampaignAnalysisOutput,
  type CampaignChannelMix,
  type CampaignMetricsInput,
  type CarouselPhotoLayout,
  type CarouselQcIssue,
  type CarouselQcIssueCategory,
  type CarouselQcIssueSeverity,
  type CarouselQcReviewResult,
  type CarouselQcReviewerProvider,
  type CarouselQcReviewSlideInput,
  type CarouselQcSlideReview,
  type CarouselQcVerdict,
  type CarouselSlideDraft,
  type CarouselSlideSubtitleItem,
  type CarouselSlideSubtitlesOutput,
  type CarouselSubtitleMode,
  type CharacterDnaExtractResult,
  type CompetitorGapOutput,
  type ContentCalendarOutput,
  type ContentEvidenceAngle,
  type ContentEvidencePack,
  type ContentEvidencePoint,
  type ContentRepurposeOutput,
  type ContentStrategyOutput,
  type DrivePhotoCandidate,
  type DrivePhotoContentContext,
  type DrivePhotoRecommendOutput,
  type DrivePhotoRecommendation,
  type FacebookEditorialSummaryOutput,
  type GroundingSource,
  type GroundingStatus,
  type GuardrailCheckOutput,
  type ImageAspectRatio,
  type MarketResearchOutput,
  type NewsToContentFormat,
  type NewsToContentOutput,
  type NewsToContentPerspective,
  type OrchestratorBrief,
  type OrganicMetricsInput,
  type OrganicRehookOutput,
  type OutputLanguage,
  type PerformanceAdsOutput,
  type PerformanceMemorySnippet,
  type PhotoPromptConcept,
  type PhotoPromptDirectorOutput,
  type PhotoPromptMode,
  type PhotoToVideoAspectRatio,
  type PhotoToVideoConcept,
  type PhotoToVideoPromptOutput,
  type PhotoToVideoStyle,
  type PosterVisualAuditResult,
  type PosterVisualAuditSegment,
  type QuickDailyStoryOutput,
  type QuickStoryFrameDraft,
  type QuickStoryTheme,
  type ReelsLeadCopyOutput,
  type RepurposeTargetChannel,
  type RepurposedAssetItem,
  type SeoContentOutput,
  type SeoManualAuditReport,
  type SeoManualOptimizeMode,
  type SeoOutputFormat,
  type SeoSourceQueueDraft,
  type SlidePhotoAutoMatchAssignment,
  type SlidePhotoAutoMatchOutput,
  type SlidePhotoAutoMatchSlideInput,
  THREADS_MAX_POST_CHARS,
  type ThreadsStoryOutput,
  type ThreadsStoryPerspective,
  type ThreadsStoryStyle,
  type UrlIngestResult,
  type UrlVisualAuditReport,
  type VisualFontStyle,
  type VisualIdentityExtractResult,
  type VisualIdentityRecommendationsResult,
  type VisualLayoutStyle,
  type VoiceoverDialogueTurn,
  type VoiceoverGenerateResult,
  type VoiceoverMode,
  type VoiceoverStylePreset,
  type VoiceoverVoiceName,
  type VpTestVerdict,
  type VpThreeTestsResult,
  type YoutubeToContentFormat,
  type YoutubeToContentOutput,
  type YoutubeToContentPerspective,
  type YoutubeToContentSplitMode,
  VOICEOVER_STYLE_PRESETS,
} from '../shared/marketingTypes.ts';
import {
  AGENT_MODELS,
  buildRevisionUserPrompt,
  buildSystemInstruction,
  formatBrandBrainContext,
  languageLabel,
} from './agentPrompts.ts';
import {
  AGENT_RESPONSE_SCHEMAS,
  algorithmRadarSchema,
  articleToReelsSchema,
  audienceVoiceSchema,
  bRollDirectorSchema,
  brandBrainIngestSchema,
  brandConsistencyAuditSchema,
  brandDeepMarketResearchSchema,
  brandDocumentIngestSchema,
  carouselQcReviewSchema,
  carouselSlidesSchema,
  carouselSlideSubtitlesSchema,
  characterDnaExtractSchema,
  competitorGapSchema,
  contentCalendarSchema,
  contentEvidencePackSchema,
  contentRepurposeSchema,
  drivePhotoRecommendSchema,
  facebookEditorialSummarySchema,
  guardrailCheckSchema,
  instagramCaptionPolishSchema,
  newsToContentSchema,
  organicRehookSchema,
  photoPromptDirectorSchema,
  photoToVideoPromptSchema,
  posterVisualAuditSchema,
  quickDailyStorySchema,
  reelsLeadCopySchema,
  seoManualOptimizeSchema,
  slidePhotoAutoMatchSchema,
  threadsStorySchema,
  visualIdentityExtractSchema,
  visualIdentityRecommendationsSchema,
  youtubeToContentSchema,
} from './agentSchemas.ts';

let cachedAiClient: GoogleGenAI | null = null;
let cachedTtsAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

// speechMetadata and speechConfig require v1beta (@google/genai 3.x defaults to v1).
function getTtsAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  if (!cachedTtsAiClient) {
    cachedTtsAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAiClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`REQUEST_TIMEOUT: ${label} exceeded ${timeoutMs}ms`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

const FALLBACK_LITE_MODEL = 'gemini-3.5-flash-lite';
const MODEL_COOLDOWN_MS = 90_000;
const modelCooldownUntil: Record<string, number> = {};

export class GeminiApiError extends Error {
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly retryAfterSec?: number;

  constructor(message: string, statusCode: number, retryable: boolean, retryAfterSec?: number) {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.retryAfterSec = retryAfterSec;
  }
}

function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil[model];
  if (!until) return false;
  if (Date.now() >= until) {
    delete modelCooldownUntil[model];
    return false;
  }
  return true;
}

function markModelUnhealthy(model: string, durationMs = MODEL_COOLDOWN_MS): void {
  modelCooldownUntil[model] = Date.now() + durationMs;
}

function clearModelCooldown(model: string): void {
  delete modelCooldownUntil[model];
}

function getOrderedModelCandidates(primaryModel: string): string[] {
  const secondaryModel =
    primaryModel === FALLBACK_LITE_MODEL ? 'gemini-4-hydrogen' : FALLBACK_LITE_MODEL;
  const primaryCooling = isModelCoolingDown(primaryModel);
  const secondaryCooling = isModelCoolingDown(secondaryModel);
  if (primaryCooling && !secondaryCooling) {
    return [secondaryModel, primaryModel];
  }
  return [primaryModel, secondaryModel];
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

function isTransientError(err: unknown): boolean {
  if (err instanceof SyntaxError) return true;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('500') ||
    msg.includes('504') ||
    msg.includes('request_timeout') ||
    msg.includes('timeout') ||
    msg.includes('etimedout') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('socket') ||
    msg.includes('aborted') ||
    msg.includes('empty json') ||
    msg.includes('syntaxerror') ||
    msg.includes('unexpected end') ||
    msg.includes('unexpected token')
  );
}

function parseRetryDelayMs(err: unknown, round: number): number {
  const msg = err instanceof Error ? err.message : String(err);
  const jitter = Math.floor(Math.random() * 450);
  if (msg.includes('REQUEST_TIMEOUT')) {
    return 450 + jitter;
  }
  const match = msg.match(/retry(?:\s+in|Delay["']?\s*[:=]\s*["']?)\s*(\d+(?:\.\d+)?)s/i);
  if (match) {
    const parsedSec = Number.parseFloat(match[1]);
    if (Number.isFinite(parsedSec) && parsedSec > 0) {
      return Math.min(Math.ceil(parsedSec * 1000) + 300, 4_500);
    }
  }
  const base = round <= 0 ? 1_400 : round === 1 ? 2_400 : 3_600;
  return Math.min(base + jitter, 4_500);
}

function extractCleanErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      if (typeof parsed.error?.message === 'string' && parsed.error.message.trim()) {
        return parsed.error.message.trim();
      }
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        return parsed.message.trim();
      }
    } catch {
      // fall through
    }
  }
  return trimmed;
}

function extractRetryAfterSec(raw: string, fallbackSec: number): number {
  const match = raw.match(/retry(?:\s+in|Delay["']?\s*[:=]\s*["']?)\s*(\d+(?:\.\d+)?)s/i);
  if (match) {
    const parsed = Number.parseFloat(match[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.max(4, Math.min(Math.ceil(parsed), 25));
    }
  }
  return fallbackSec;
}

function formatGeminiError(err: unknown): GeminiApiError {
  if (err instanceof GeminiApiError) {
    return err;
  }
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('403')
  ) {
    return new GeminiApiError(
      'API key Gemini tidak valid atau belum memiliki izin. Periksa kembali GEMINI_API_KEY di Environment Variables Vercel / Secrets.',
      403,
      false
    );
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return new GeminiApiError(
      'Batas kuota kecepatan Gemini API (429) sementara penuh pada model utama maupun cadangan. Tunggu 15–30 detik lalu lanjutkan tahap ini.',
      429,
      true,
      extractRetryAfterSec(raw, 12)
    );
  }
  if (
    raw.includes('503') ||
    raw.includes('502') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('socket')
  ) {
    return new GeminiApiError(
      'Server model Gemini sedang mengalami lonjakan trafik sementara (503) di model utama maupun cadangan. Sistem sudah mencoba ulang otomatis — klik lanjutkan tahap ini beberapa detik lagi.',
      503,
      true,
      extractRetryAfterSec(raw, 5)
    );
  }
  if (
    raw.includes('504') ||
    lower.includes('request_timeout') ||
    lower.includes('deadline_exceeded') ||
    lower.includes('timeout') ||
    lower.includes('etimedout')
  ) {
    return new GeminiApiError(
      'Permintaan ke model Gemini melewati batas waktu. Klik lanjutkan tahap ini untuk meneruskan tanpa mengulang dari awal.',
      504,
      true,
      4
    );
  }
  if (
    err instanceof SyntaxError ||
    lower.includes('empty json') ||
    lower.includes('unexpected end') ||
    lower.includes('unexpected token')
  ) {
    return new GeminiApiError(
      'Respons model Gemini sempat terpotong sementara. Klik lanjutkan tahap ini untuk mencoba ulang.',
      503,
      true,
      4
    );
  }
  return new GeminiApiError(
    extractCleanErrorMessage(raw) || 'Gagal menghasilkan output agen.',
    500,
    false
  );
}

const AGENT_THINKING_LEVEL: Record<AgentKey, ThinkingLevel> = {
  orchestrator: ThinkingLevel.LOW,
  researcher: ThinkingLevel.LOW,
  copywriter: ThinkingLevel.LOW,
  ads: ThinkingLevel.LOW,
  seo: ThinkingLevel.LOW,
  analyst: ThinkingLevel.LOW,
};

type MultimodalContents =
  | string
  | {
      parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      >;
    };

async function invokeStructuredModel<T>(params: {
  model: string;
  thinkingLevel?: ThinkingLevel;
  systemInstruction: string;
  contents: MultimodalContents;
  schema: Schema;
  timeoutMs?: number;
}): Promise<T> {
  const ai = getAiClient();
  const config: Record<string, unknown> = {
    systemInstruction: params.systemInstruction,
    responseMimeType: 'application/json',
    responseSchema: params.schema,
  };
  if (params.thinkingLevel && params.model === 'gemini-4-hydrogen') {
    config.thinkingConfig = {
      thinkingLevel: params.thinkingLevel,
    };
  }

  const response = await scheduleGeminiCall(
    () => {
      const requestPromise = ai.models.generateContent({
        model: params.model,
        contents: params.contents,
        config,
      });
      return params.timeoutMs
        ? withTimeout(requestPromise, params.timeoutMs, `${params.model} structured JSON`)
        : requestPromise;
    },
    {
      label: `${params.model} structured JSON`,
      maxWaitMs: params.timeoutMs ? Math.max(4_000, Math.floor(params.timeoutMs * 0.6)) : 18_000,
    }
  );

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Model returned an empty JSON response.');
  }

  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  return JSON.parse(cleaned) as T;
}

async function generateStructuredJson<T>(params: {
  agent: AgentKey;
  model: string;
  systemInstruction: string;
  userPrompt?: string;
  contents?: MultimodalContents;
  schema: Schema;
  thinkingLevelOverride?: ThinkingLevel;
  primaryTimeoutMs?: number;
  fallbackTimeoutMs?: number;
  totalBudgetMs?: number;
}): Promise<T> {
  const resolvedContents: MultimodalContents = params.contents ?? params.userPrompt ?? '';
  const cacheKey = buildAiCacheKey(`structured:${params.agent}`, [
    params.systemInstruction,
    resolvedContents,
    params.schema,
  ]);

  return runWithSmartAiCache<T>({
    cacheKey,
    ttlMs: 10 * 60 * 1000,
    compute: async () => {
      const resolvedThinking = params.thinkingLevelOverride ?? AGENT_THINKING_LEVEL[params.agent];
      const primaryTimeoutMs = params.primaryTimeoutMs ?? 28_000;
      const fallbackTimeoutMs = params.fallbackTimeoutMs ?? 22_000;
      const totalBudgetMs = params.totalBudgetMs ?? 50_000;
      const startedAt = Date.now();

      const orderedCandidates = getOrderedModelCandidates(params.model);
      // Lean 3-attempt failover plan: try primary -> immediate hop to backup -> 1 final retry on healthier candidate
      const attemptPlan =
        orderedCandidates.length >= 2
          ? [orderedCandidates[0], orderedCandidates[1], orderedCandidates[0]]
          : [orderedCandidates[0], orderedCandidates[0]];

      const failedModels = new Set<string>();
      let sawRateLimit = false;
      let sawOverload = false;
      let lastError: unknown;

      for (let idx = 0; idx < attemptPlan.length; idx++) {
        const targetModel = attemptPlan[idx];
        const elapsedMs = Date.now() - startedAt;
        const remainingMs = totalBudgetMs - elapsedMs;

        if (idx > 0 && remainingMs < 6_500) {
          break;
        }

        const baseCap = targetModel === FALLBACK_LITE_MODEL ? fallbackTimeoutMs : primaryTimeoutMs;
        const attemptTimeoutMs = Math.min(baseCap, Math.max(6_500, remainingMs - 500));

        try {
          const result = await invokeStructuredModel<T>({
            model: targetModel,
            thinkingLevel: targetModel === 'gemini-4-hydrogen' ? resolvedThinking : undefined,
            systemInstruction: params.systemInstruction,
            contents: resolvedContents,
            schema: params.schema,
            timeoutMs: attemptTimeoutMs,
          });

          clearModelCooldown(targetModel);
          for (const failedModel of failedModels) {
            if (failedModel !== targetModel) {
              markModelUnhealthy(failedModel, MODEL_COOLDOWN_MS);
            }
          }
          return result;
        } catch (err) {
          lastError = err;
          const is429 = isRateLimitError(err);
          const is5xxOrTransient = isTransientError(err);
          if (is429) sawRateLimit = true;
          if (is5xxOrTransient) sawOverload = true;

          if (!is429 && !is5xxOrTransient) {
            throw formatGeminiError(err);
          }

          failedModels.add(targetModel);
          // Mark congested or rate-limited model in cooldown immediately and engage adaptive pacing
          markModelUnhealthy(targetModel, is429 ? 45_000 : MODEL_COOLDOWN_MS);
          notifyGeminiBackpressure(is429 ? 45_000 : 25_000);

          if (idx >= attemptPlan.length - 1) {
            break;
          }

          const nextModel = attemptPlan[idx + 1];
          // If both candidates already failed with 429/503, don't burn another 20s retrying a 429 primary immediately
          if (idx === 1 && is429 && sawRateLimit && orderedCandidates.length >= 2) {
            break;
          }

          const remainingAfterErr = totalBudgetMs - (Date.now() - startedAt);
          if (remainingAfterErr < 7_000) {
            break;
          }

          const isFirstImmediateFailover = idx === 0 && nextModel !== targetModel;
          const round = Math.floor(idx / Math.max(1, orderedCandidates.length));
          const rawDelay = isFirstImmediateFailover ? 250 : parseRetryDelayMs(err, round);
          const maxAllowedDelay = Math.max(250, remainingAfterErr - 7_000);
          const delayMs = Math.min(rawDelay, maxAllowedDelay);
          await sleep(delayMs);
        }
      }

      // Avoid masking a primary 429 quota exhaustion behind a backup model's 503 high-demand error
      if (sawRateLimit && sawOverload) {
        throw new GeminiApiError(
          'Kuota kecepatan API key Gemini pada model utama sedang mencapai batas (429) dan model cadangan padat sementara (503). Sistem antrean sudah melambatkan tempo — coba lanjutkan sesaat lagi atau gunakan API key dengan billing aktif.',
          429,
          true,
          14
        );
      }

      throw formatGeminiError(lastError);
    },
  });
}

async function invokeGroundedGeneration(params: {
  contents: string;
  tool: 'googleSearch' | 'urlContext';
  totalBudgetMs?: number;
}): Promise<{ text: string; sources: GroundingSource[] }> {
  const cacheKey = buildAiCacheKey(`grounded:${params.tool}`, [params.contents]);

  return runWithSmartAiCache<{ text: string; sources: GroundingSource[] }>({
    cacheKey,
    ttlMs: 15 * 60 * 1000,
    shouldCache: (res) => res.text.trim().length > 0,
    compute: async () => {
      const ai = getAiClient();
      const totalBudgetMs = params.totalBudgetMs ?? 9_000;
      const startedAt = Date.now();
      // Prefer primary Gemini 4 Hydrogen unless it is cooling down, since Flash Lite frequently spikes with 503
      const modelsToTry =
        isModelCoolingDown('gemini-4-hydrogen') && !isModelCoolingDown(FALLBACK_LITE_MODEL)
          ? [FALLBACK_LITE_MODEL, 'gemini-4-hydrogen']
          : ['gemini-4-hydrogen', FALLBACK_LITE_MODEL];

      for (const model of modelsToTry) {
        const remainingMs = totalBudgetMs - (Date.now() - startedAt);
        if (remainingMs < 3_000) break;

        try {
          const config: Record<string, unknown> = {
            tools: [params.tool === 'googleSearch' ? { googleSearch: {} } : { urlContext: {} }],
          };
          if (model === 'gemini-4-hydrogen') {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }

          const perModelTimeout = Math.min(remainingMs, Math.max(5_500, Math.floor(totalBudgetMs * 0.72)));
          const response = await scheduleGeminiCall(
            () =>
              withTimeout(
                ai.models.generateContent({
                  model,
                  contents: params.contents,
                  config,
                }),
                perModelTimeout,
                `${model} ${params.tool}`
              ),
            {
              label: `${model} ${params.tool}`,
              maxWaitMs: Math.max(2_500, Math.floor(remainingMs * 0.5)),
            }
          );

          const text = (response.text ?? '').trim();
          const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
          const seen = new Set<string>();
          const sources: GroundingSource[] = [];

          for (const chunk of rawChunks) {
            const web = chunk.web;
            if (web?.uri && !seen.has(web.uri)) {
              seen.add(web.uri);
              sources.push({
                title: web.title || web.uri,
                uri: web.uri,
              });
            }
          }

          if (text) {
            clearModelCooldown(model);
            return { text, sources: sources.slice(0, 8) };
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const is429 = isRateLimitError(err);
          const isTransient = isTransientError(err);
          if (is429 || isTransient) {
            markModelUnhealthy(model, is429 ? 45_000 : MODEL_COOLDOWN_MS);
            notifyGeminiBackpressure(is429 ? 45_000 : 25_000);
          }
          if (msg.includes('REQUEST_TIMEOUT')) {
            continue;
          }
          if (is429 || isTransient) {
            const remainingAfterErr = totalBudgetMs - (Date.now() - startedAt);
            if (remainingAfterErr > 3_200) {
              await sleep(250);
              continue;
            }
          }
          // non-fatal for grounding enrichment; fall back to next model or empty summary
        }
      }

      return { text: '', sources: [] };
    },
  });
}

function buildTemporalContext(language: OutputLanguage, marketRegion?: string): string {
  const now = new Date();
  const wib = getWibDateParts(now.getTime());
  const locale = language === 'id' ? 'id-ID' : 'en-US';
  const formattedDate = now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: WIB_TIME_ZONE,
  });
  const quarter = `Q${Math.floor(wib.monthIndex / 3) + 1} ${wib.year}`;
  const region = marketRegion?.trim() || (language === 'id' ? 'Indonesia' : 'Global');

  return [
    '=== TEMPORAL & REGIONAL CONTEXT ===',
    `Current Date (WIB / Asia/Jakarta GMT+7): ${formattedDate} (${quarter})`,
    `Primary Market Region / Geography: ${region}`,
    'Use this real calendar date and market region to make seasonal timing, cultural hooks, buyer urgency, and trend observations immediately relevant.',
    '=== END TEMPORAL & REGIONAL CONTEXT ===',
  ].join('\n');
}

function formatPerformanceMemoryContext(snippets?: PerformanceMemorySnippet[]): string {
  if (!Array.isArray(snippets) || snippets.length === 0) return '';
  const clean = snippets.slice(0, 3);
  const lines = [
    '=== HISTORICAL CAMPAIGN ANALYST MEMORY (CLOSED-LOOP LEARNING FOR THIS BRAND) ===',
    'Use these recent real audit lessons to fix past bottlenecks and double down on what works:',
  ];

  clean.forEach((s, idx) => {
    lines.push(
      `${idx + 1}. [${s.mode === 'organic' ? 'Organic Audit' : 'Paid Ads Audit'}] ${s.title} (${s.channel}${s.periodLabel ? ` · ${s.periodLabel}` : ''})`,
      `   - Health: ${s.overallHealth} | Metrics: ${s.metricsSummary}`,
      s.topBottlenecks.length > 0
        ? `   - Diagnosed Bottlenecks: ${s.topBottlenecks.slice(0, 2).join(' ; ')}`
        : '',
      s.topActions.length > 0
        ? `   - Winning / Priority Actions: ${s.topActions.slice(0, 2).join(' ; ')}`
        : ''
    );
  });

  lines.push('=== END PERFORMANCE MEMORY ===');
  return lines.filter(Boolean).join('\n');
}

function formatActiveAlgorithmRulesContext(rules?: string[]): string {
  if (!Array.isArray(rules) || rules.length === 0) return '';
  const clean = rules
    .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
    .map((r) => r.trim().slice(0, 240))
    .slice(0, 15);
  if (clean.length === 0) return '';
  return [
    '=== ACTIVE WORKSPACE ALGORITHM RULES (FOLLOW STRICTLY FOR ORGANIC REACH & DISTRIBUTION) ===',
    'The user approved these latest platform algorithm signals in Riset & Radar. Naturally apply every relevant rule to hooks, pacing, structure, CTAs, and format choices without mentioning "algorithm" to the audience:',
    ...clean.map((r, idx) => `${idx + 1}. ${r}`),
    '=== END ACTIVE ALGORITHM RULES ===',
  ].join('\n');
}

function formatChannelMixBriefHint(mix?: CampaignChannelMix): string {
  if (!mix) return '';
  const m = sanitizeCampaignChannelMix(mix);
  const activeLines: string[] = [];
  if (m.instagramCarousel > 0) activeLines.push(`${m.instagramCarousel}x Instagram Carousel (4:5)`);
  if (m.instagramStory > 0) activeLines.push(`${m.instagramStory}x Instagram Story Series (9:16 · 4 Frame)`);
  if (m.instagramReels > 0) activeLines.push(`${m.instagramReels}x Instagram Reels (9:16 short video)`);
  if (m.tiktokVideo > 0) activeLines.push(`${m.tiktokVideo}x TikTok Video (9:16 short video)`);
  if (m.linkedinAuthority > 0) activeLines.push(`${m.linkedinAuthority}x LinkedIn Authority Post`);
  if (m.emailSequenceCount > 0) activeLines.push(`${m.emailSequenceCount}x Email Sequence`);
  if (m.includeLandingPage) activeLines.push('1x Landing Page Conversion Copy');
  return [
    'USER-SELECTED CHANNEL & FORMAT FOCUS (MUST PRIORITIZE):',
    `- Requested deliverable mix (${m.preset}): ${activeLines.join(', ')}.`,
    '- Rank these selected formats as Primary in channelPriority and align funnelMap & copywriter directives to maximize results on these exact channels instead of splitting effort across unused channels.',
  ].join('\n');
}

export async function runOrchestratorBrief(params: {
  brand: BrandBrain;
  goal: string;
  adObjective: AdObjective;
  language: OutputLanguage;
  marketRegion?: string;
  performanceMemory?: PerformanceMemorySnippet[];
  channelMix?: CampaignChannelMix;
  activeAlgorithmRules?: string[];
}): Promise<OrchestratorBrief> {
  const systemInstruction = buildSystemInstruction('orchestrator', params.brand, params.language);
  const temporalContext = buildTemporalContext(params.language, params.marketRegion);
  const perfMemory = formatPerformanceMemoryContext(params.performanceMemory);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const channelFocusContext = formatChannelMixBriefHint(params.channelMix);

  const userPrompt = [
    temporalContext,
    perfMemory,
    algorithmRulesBlock,
    channelFocusContext,
    `CAMPAIGN GOAL: ${params.goal}`,
    `PRIMARY AD OBJECTIVE: ${params.adObjective}`,
    '',
    'Produce a cohesive, agency-grade Strategic Campaign Brief with:',
    '- Sharp corePositioning, primaryAngle, offerSummary, and 3-4 realistic measurable targetKpis.',
    '- A 3-stage funnelMap (Cold, Warm, Hot) with objective, keyMessage, and best contentFormat for each stage.',
    '- 3 distinct messagingPillars (each with concrete proofPoint and ctaDirection).',
    '- 2-4 channelPriority recommendations ranked as Primary vs Secondary with strategic rationale.',
    '- Clear campaignGuardrails (doEmphasize vs avoidAngles).',
    '- Concrete execution directives for researcher, copywriter, adsSpecialist, and seoWriter.',
    perfMemory
      ? '- Populate performanceInsightUsed summarizing concretely how the past Campaign Analyst audit memory shaped this brief.'
      : '- Leave performanceInsightUsed as an empty string since no past audit data was supplied.',
  ]
    .filter(Boolean)
    .join('\n\n');

  return generateStructuredJson<OrchestratorBrief>({
    agent: 'orchestrator',
    model: AGENT_MODELS.orchestrator,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.orchestrator,
  });
}

async function fetchLiveMarketGrounding(params: {
  brand: BrandBrain;
  goal: string;
  language: OutputLanguage;
  marketRegion?: string;
  referenceUrls?: string[];
  useSearchGrounding: boolean;
}): Promise<{
  summaryText: string;
  sources: GroundingSource[];
  groundingStatus: GroundingStatus;
  groundingSummary: string;
}> {
  const region = params.marketRegion?.trim() || (params.language === 'id' ? 'Indonesia' : 'Global');
  const year = new Date().getFullYear();
  const langName = params.language === 'id' ? 'Bahasa Indonesia' : 'English';
  const refUrls = (params.referenceUrls ?? []).slice(0, 3);

  const taskFactories: Array<
    () => Promise<{ label: string; text: string; sources: GroundingSource[] } | null>
  > = [];

  if (params.useSearchGrounding) {
    const trendsAndVocPrompt = [
      `Search the live web for ${year} market trends, consumer discussions, FAQs, and audience frustrations in "${params.brand.industryNiche}" specifically in ${region}.`,
      `Brand: ${params.brand.brandName}. Product/Service: ${params.brand.productDetails}.`,
      `Campaign Goal: ${params.goal}.`,
      `Return concise, factual bullet points in ${langName} covering: (1) freshest observable category/seasonal trends in ${region}, (2) real questions/complaints people ask online or in comments/forums, and (3) content formats getting traction now.`,
    ].join('\n');

    taskFactories.push(() =>
      invokeGroundedGeneration({
        contents: trendsAndVocPrompt,
        tool: 'googleSearch',
        totalBudgetMs: 13_000,
      })
        .then((res) => ({ label: 'Tren Pasar & Voice of Customer (Google Search)', ...res }))
        .catch(() => null)
    );

    if (refUrls.length === 0) {
      const competitorSearchPrompt = [
        `Search the live web for current positioning, offers, pricing/promos, and messaging angles of these competitors in ${region}: ${params.brand.competitors.join(', ') || `top ${params.brand.industryNiche} brands`}.`,
        `Compare briefly against ${params.brand.brandName} (${params.brand.usp}).`,
        `Summarize observed competitor angles and obvious positioning gaps in concise bullet points (${langName}).`,
      ].join('\n');

      taskFactories.push(() =>
        invokeGroundedGeneration({
          contents: competitorSearchPrompt,
          tool: 'googleSearch',
          totalBudgetMs: 13_000,
        })
          .then((res) => ({ label: 'Intelijen Kompetitor (Google Search)', ...res }))
          .catch(() => null)
      );
    }
  }

  if (refUrls.length > 0) {
    const urlInspectPrompt = [
      `Inspect the exact live content of these competitor/reference web pages: ${refUrls.join(' , ')}`,
      `Extract their headline positioning, main offer/value proposition, proof points, target audience cues, and visible messaging blind spots or weaknesses compared to ${params.brand.brandName} (${params.brand.usp}).`,
      `Return concise bullet points in ${langName}.`,
    ].join('\n');

    taskFactories.push(() =>
      invokeGroundedGeneration({
        contents: urlInspectPrompt,
        tool: 'urlContext',
        totalBudgetMs: 13_500,
      })
        .then((res) => ({
          label: 'Analisis Halaman Referensi / Kompetitor (URL Context)',
          text: res.text,
          sources:
            res.sources.length > 0
              ? res.sources
              : res.text
                ? refUrls.map((u) => {
                    try {
                      return { title: new URL(u).hostname.replace(/^www\./, ''), uri: u };
                    } catch {
                      return { title: u, uri: u };
                    }
                  })
                : [],
        }))
        .catch(() => null)
    );
  }

  if (taskFactories.length === 0) {
    return {
      summaryText: '',
      sources: [],
      groundingStatus: 'disabled',
      groundingSummary: '',
    };
  }

  const outcomes = await runWithBoundedConcurrency(taskFactories, 1);
  const sections: string[] = [];
  const mergedSources: GroundingSource[] = [];
  const seenUris = new Set<string>();
  let urlContextSucceeded = false;

  for (const outcome of outcomes) {
    if (!outcome) continue;
    const { label, text, sources } = outcome;
    if (text.trim()) {
      sections.push(`### ${label}\n${text.trim()}`);
      if (label.includes('URL Context')) {
        urlContextSucceeded = true;
      }
    }
    for (const src of sources) {
      if (src.uri && !seenUris.has(src.uri)) {
        seenUris.add(src.uri);
        mergedSources.push(src);
      }
    }
  }

  const finalSources = mergedSources.slice(0, 8);
  const summaryText = sections.join('\n\n');
  const hasLiveEvidence = Boolean(summaryText) && (finalSources.length > 0 || urlContextSucceeded);

  const groundingStatus: GroundingStatus = hasLiveEvidence ? 'live_web' : 'fallback_no_sources';
  const groundingSummary = hasLiveEvidence
    ? params.language === 'id'
      ? `Tersambung ke riset web aktual (${finalSources.length} sumber${refUrls.length > 0 ? ` termasuk ${refUrls.length} URL referensi` : ''}) untuk wilayah ${region}.`
      : `Grounded in live web research (${finalSources.length} sources${refUrls.length > 0 ? ` including ${refUrls.length} reference URLs` : ''}) for ${region}.`
    : params.language === 'id'
      ? `Pencarian web langsung tidak mengembalikan sumber terverifikasi (timeout/hasil terbatas). Riset tetap disusun dari Brand Brain & konteks kampanye.`
      : `Live web grounding returned no verifiable sources within the timeout budget. Analysis synthesized from Brand Brain and campaign context.`;

  return {
    summaryText,
    sources: finalSources,
    groundingStatus,
    groundingSummary,
  };
}

export async function runMarketResearcher(params: {
  brand: BrandBrain;
  goal: string;
  orchestratorBrief?: OrchestratorBrief;
  language: OutputLanguage;
  useSearchGrounding?: boolean;
  marketRegion?: string;
  referenceUrls?: string[];
  performanceMemory?: PerformanceMemorySnippet[];
}): Promise<MarketResearchOutput> {
  const refUrls = (params.referenceUrls ?? []).slice(0, 3);
  const region = params.marketRegion?.trim() || (params.language === 'id' ? 'Indonesia' : 'Global');
  let groundedSummary = '';
  let sources: GroundingSource[] = [];
  let groundingStatus: GroundingStatus = 'disabled';
  let groundingSummary =
    params.language === 'id'
      ? 'Live Web Search dinonaktifkan — riset disusun dari Brand Brain & brief kampanye.'
      : 'Live Web Search disabled — synthesized from Brand Brain and campaign brief.';

  if (params.useSearchGrounding || refUrls.length > 0) {
    const grounded = await fetchLiveMarketGrounding({
      brand: params.brand,
      goal: params.goal,
      language: params.language,
      marketRegion: region,
      referenceUrls: refUrls,
      useSearchGrounding: Boolean(params.useSearchGrounding),
    });
    groundedSummary = grounded.summaryText;
    sources = grounded.sources;
    groundingStatus = grounded.groundingStatus;
    groundingSummary = grounded.groundingSummary;
  }

  const systemInstruction = buildSystemInstruction('researcher', params.brand, params.language);
  const temporalContext = buildTemporalContext(params.language, region);
  const perfMemory = formatPerformanceMemoryContext(params.performanceMemory);

  const userPrompt = [
    temporalContext,
    perfMemory,
    `CAMPAIGN GOAL: ${params.goal}`,
    params.orchestratorBrief
      ? `ORCHESTRATOR BRIEF:\n${JSON.stringify(params.orchestratorBrief, null, 2)}`
      : '',
    groundedSummary
      ? `LIVE WEB & COMPETITOR RESEARCH FINDINGS (INCORPORATE RELEVANT TRENDS, REAL LANGUAGE & EVIDENCE):\n${groundedSummary}`
      : '',
    '',
    'Deliver:',
    '- 2-3 vivid audience personas with real daily context, desires, and concrete buying objections.',
    '- Concrete competitor gaps for each listed competitor (and any inspected reference URLs).',
    '- 4-5 current, region-relevant market trends.',
    '- 3-4 sharp campaign angle ideas with clear emotional triggers.',
    '- 4-5 authentic voiceOfCustomer verbatim-style comments, DM questions, or search queries.',
    '- 3-4 objectionMatrix entries mapping top hesitations to rootFear, winningRebuttal, and concrete proofAngle.',
    '- 5-6 categorizedHooks covering varied angles (Contrarian, Story, Proof, Curiosity, Pain), each with a concrete visualOpening3Sec shot/text direction.',
    '- 6 scroll-stopping contentHooks (flat strings mirroring your strongest hooks for quick copy/paste).',
  ]
    .filter(Boolean)
    .join('\n\n');

  const result = await generateStructuredJson<MarketResearchOutput>({
    agent: 'researcher',
    model: AGENT_MODELS.researcher,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.researcher,
    totalBudgetMs: params.useSearchGrounding || refUrls.length > 0 ? 36_000 : 42_000,
  });

  return {
    ...result,
    sources: sources.length > 0 ? sources : undefined,
    groundingStatus,
    groundingSummary,
    marketRegion: region,
    referenceUrls: refUrls.length > 0 ? refUrls : undefined,
  };
}

function normalizeEvidenceAngle(raw?: string): ContentEvidenceAngle {
  if (raw === 'opinion-review') return 'opinion-review';
  if (raw === 'data-education') return 'data-education';
  if (raw === 'comparison') return 'comparison';
  return 'balanced';
}

function evidenceAngleDirective(angle: ContentEvidenceAngle): string {
  if (angle === 'opinion-review') {
    return 'CONTENT ANGLE: OPINION / REVIEW / COMMENTARY — React directly to the key points from the reference URL(s) with a sharp, credible practitioner POV, backed by the verified data points so the opinion feels authoritative rather than baseless.';
  }
  if (angle === 'data-education') {
    return 'CONTENT ANGLE: DATA-BACKED EDUCATION — Open hooks and structure core lessons around the verified statistics and real benchmarks below so the audience saves and shares the content as credible reference material.';
  }
  if (angle === 'comparison') {
    return 'CONTENT ANGLE: COMPARATIVE BREAKDOWN (A vs B / MYTH vs FACT / BEFORE vs AFTER) — Highlight clear contrasts grounded in the verified comparative benchmarks and source highlights below.';
  }
  return 'CONTENT ANGLE: BALANCED — Naturally weave key takeaways from the reference URL(s) and verified comparative data points into hooks, arguments, and proof sections.';
}

async function buildContentEvidencePack(params: {
  brand: BrandBrain;
  topic: string;
  referenceUrls?: string[];
  includeDataComparison?: boolean;
  evidenceAngle?: ContentEvidenceAngle;
  marketRegion?: string;
  language: OutputLanguage;
}): Promise<ContentEvidencePack | undefined> {
  const refUrls = Array.isArray(params.referenceUrls)
    ? Array.from(new Set(params.referenceUrls.map((u) => u.trim()).filter(Boolean))).slice(0, 3)
    : [];
  const wantStats = Boolean(params.includeDataComparison);

  if (refUrls.length === 0 && !wantStats) {
    return undefined;
  }

  const angle = normalizeEvidenceAngle(params.evidenceAngle);
  const region = params.marketRegion?.trim() || (params.language === 'id' ? 'Indonesia' : 'Global');
  const yearNow = new Date().getFullYear();

  const urlResult =
    refUrls.length > 0
      ? await invokeGroundedGeneration({
          tool: 'urlContext',
          totalBudgetMs: 11_000,
          contents: [
            `Read the following reference URL(s) carefully to enrich content creation for brand "${params.brand.brandName}" (${params.brand.industryNiche}) on the topic "${params.topic}":`,
            ...refUrls.map((u, idx) => `${idx + 1}. ${u}`),
            '',
            'Extract strictly what is actually written on those pages:',
            '- Main thesis, news update, review verdict, or core arguments worth commenting on',
            '- Specific facts, dates, metrics, or product/industry details mentioned',
            '- Controversial points, strengths/weaknesses, or discussion hooks for an insightful commentary',
            `Respond clearly in ${languageLabel(params.language)}. Do NOT fabricate content if a page is unreachable.`,
          ].join('\n'),
        })
      : { text: '', sources: [] as GroundingSource[] };

  const initialSearchResult = wantStats
    ? await invokeGroundedGeneration({
        tool: 'googleSearch',
        totalBudgetMs: 11_500,
        contents: [
          `Find real, verifiable statistics, survey data, market benchmarks, or factual comparisons relevant to "${params.topic}" in the "${params.brand.industryNiche}" industry (Target market: ${region}, prioritize recent ${yearNow - 1}–${yearNow} data).`,
          `Focus on credible comparative numbers or documented facts that strengthen educational, opinion, or review content so it is NOT treated as mere assumption.`,
          'For every data point found, state the EXACT number/fact, the comparison/benchmark context, the publisher/source name, and the year. NEVER invent statistics if exact numbers are unavailable.',
          `Summarize concisely in ${languageLabel(params.language)}.`,
        ].join('\n'),
      })
    : { text: '', sources: [] as GroundingSource[] };

  let searchResult = initialSearchResult;
  // Fallback Google Search if user passed reference URLs but urlContext returned empty/thin and search didn't run yet
  if (refUrls.length > 0 && urlResult.text.length < 120 && !wantStats) {
    searchResult = await invokeGroundedGeneration({
      tool: 'googleSearch',
      totalBudgetMs: 9_000,
      contents: [
        `Search for public coverage, summary, and verified facts about these reference URL(s) and topic "${params.topic}":`,
        ...refUrls.map((u, idx) => `${idx + 1}. ${u}`),
        `Summarize key factual takeaways and any verifiable figures in ${languageLabel(params.language)}.`,
      ].join('\n'),
    });
  }

  const combinedSourcesMap = new Map<string, GroundingSource>();
  for (const src of [...urlResult.sources, ...searchResult.sources]) {
    if (src.uri && !combinedSourcesMap.has(src.uri)) {
      combinedSourcesMap.set(src.uri, src);
    }
  }
  for (const u of refUrls) {
    if (!combinedSourcesMap.has(u)) {
      let hostLabel = u;
      try {
        hostLabel = new URL(u).hostname.replace(/^www\./, '');
      } catch {
        // keep raw
      }
      combinedSourcesMap.set(u, { title: `Referensi: ${hostLabel}`, uri: u });
    }
  }
  const sources = Array.from(combinedSourcesMap.values()).slice(0, 8);

  const hasUrlText = urlResult.text.trim().length > 0;
  const hasSearchText = searchResult.text.trim().length > 0;

  if (!hasUrlText && !hasSearchText) {
    return {
      status: 'fallback_model_knowledge',
      angle,
      summary:
        params.language === 'id'
          ? 'Pencarian live web atau pembacaan URL sementara tidak mengembalikan data tambahan; konten tetap ditulis tanpa mengarang angka statistik.'
          : 'Live web search or URL retrieval did not return additional data; content was crafted without fabricating statistics.',
      sourceUrlHighlights: [],
      dataPoints: [],
      sources,
      referenceUrlsUsed: refUrls,
    };
  }

  const rawEvidenceNotes = [
    hasUrlText ? `=== REFERENCE URL CONTEXT FINDINGS ===\n${urlResult.text.slice(0, 4500)}` : '',
    hasSearchText
      ? `=== GOOGLE SEARCH COMPARATIVE & STATISTICAL FINDINGS ===\n${searchResult.text.slice(0, 4500)}`
      : '',
    sources.length > 0
      ? `=== AVAILABLE VERIFIED SOURCE URLS ===\n${sources.map((s) => `- ${s.title}: ${s.uri}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  let structured: {
    summary: string;
    sourceUrlHighlights: string[];
    dataPoints: ContentEvidencePoint[];
  } = {
    summary: '',
    sourceUrlHighlights: [],
    dataPoints: [],
  };

  try {
    structured = await generateStructuredJson<{
      summary: string;
      sourceUrlHighlights: string[];
      dataPoints: ContentEvidencePoint[];
    }>({
      agent: 'researcher',
      model: FALLBACK_LITE_MODEL,
      thinkingLevelOverride: ThinkingLevel.LOW,
      primaryTimeoutMs: 14_000,
      fallbackTimeoutMs: 12_000,
      totalBudgetMs: 22_000,
      systemInstruction: [
        'You are a strict Fact-Checking Research Editor structuring raw URL Context & Google Search notes into a clean Evidence Pack for marketing copywriters.',
        'ABSOLUTE ANTI-HALLUCINATION RULES:',
        '1. Extract ONLY statistics, percentages, benchmarks, and facts that are EXPLICITLY supported by the raw findings provided below.',
        '2. NEVER invent numbers, survey percentages, years, or publisher names that are not present in the raw findings.',
        '3. If no exact numeric statistics appear in the raw findings, extract factual comparative insights (qualitative contrast backed by the sources) or return fewer dataPoints rather than fabricating numbers.',
        '4. Attach sourceUrl strictly from the AVAILABLE VERIFIED SOURCE URLS list when matching (otherwise empty string "").',
        `5. Write all fields in ${languageLabel(params.language)}.`,
      ].join('\n'),
      userPrompt: [
        `TOPIC: ${params.topic}`,
        `BRAND NICHE: ${params.brand.industryNiche}`,
        `REQUESTED ANGLE: ${angle}`,
        rawEvidenceNotes,
      ].join('\n\n'),
      schema: contentEvidencePackSchema,
    });
  } catch {
    // Graceful fallback using raw grounded summary text if structuring fails
    structured = {
      summary: (searchResult.text || urlResult.text).slice(0, 320),
      sourceUrlHighlights: hasUrlText ? [urlResult.text.slice(0, 260)] : [],
      dataPoints: [],
    };
  }

  const status: ContentEvidencePack['status'] =
    hasSearchText ? 'live_search' : hasUrlText ? 'url_only' : 'fallback_model_knowledge';

  const cleanDataPoints: ContentEvidencePoint[] = Array.isArray(structured.dataPoints)
    ? structured.dataPoints
        .filter((p) => p && typeof p.metricOrFact === 'string' && p.metricOrFact.trim())
        .slice(0, 5)
        .map((p) => ({
          metricOrFact: p.metricOrFact.trim().slice(0, 260),
          comparisonContext: (p.comparisonContext || '').trim().slice(0, 280),
          sourceName: (p.sourceName || 'Sumber Web').trim().slice(0, 120),
          sourceUrl:
            typeof p.sourceUrl === 'string' && /^https?:\/\//i.test(p.sourceUrl.trim())
              ? p.sourceUrl.trim().slice(0, 400)
              : undefined,
          yearOrPeriod: (p.yearOrPeriod || '').trim().slice(0, 40) || undefined,
        }))
    : [];

  return {
    status,
    angle,
    summary: (structured.summary || '').trim().slice(0, 420),
    sourceUrlHighlights: cleanStringList(structured.sourceUrlHighlights, 5, 260),
    dataPoints: cleanDataPoints,
    sources,
    referenceUrlsUsed: refUrls,
  };
}

function formatEvidencePackForPrompt(pack?: ContentEvidencePack): string {
  if (!pack) return '';
  if (
    pack.status === 'fallback_model_knowledge' &&
    pack.sourceUrlHighlights.length === 0 &&
    pack.dataPoints.length === 0
  ) {
    return [
      '=== GROUNDING NOTE ===',
      'Live web/URL retrieval did not return additional numbers for this run. Do NOT fabricate fake percentages or fake survey citations; rely on Brand Brain knowledge and real-world qualitative reasoning.',
      '=== END GROUNDING NOTE ===',
    ].join('\n');
  }

  const lines: string[] = [
    '=== VERIFIED REFERENCE URL & COMPARATIVE DATA EVIDENCE PACK (GROUNDED) ===',
    evidenceAngleDirective(pack.angle),
    pack.summary ? `Executive Synthesis: ${pack.summary}` : '',
  ];

  if (pack.sourceUrlHighlights.length > 0) {
    lines.push(
      'KEY TAKEAWAYS FROM USER REFERENCE URL(S):',
      ...pack.sourceUrlHighlights.map((h, i) => `${i + 1}. ${h}`)
    );
  }

  if (pack.dataPoints.length > 0) {
    lines.push(
      'VERIFIED STATISTICS & COMPARATIVE BENCHMARKS (CITE NATURALLY TO STRENGTHEN CREDIBILITY):',
      ...pack.dataPoints.map(
        (d, i) =>
          `${i + 1}. [${d.sourceName}${d.yearOrPeriod ? ` ${d.yearOrPeriod}` : ''}] ${d.metricOrFact}${d.comparisonContext ? ` — Comparative Context: ${d.comparisonContext}` : ''}`
      )
    );
  }

  lines.push(
    'STRICT CITATION & ANTI-HALLUCINATION RULES:',
    '- Weave relevant reference URL insights and verified data points naturally into hooks, body arguments, comparisons, or educational breakdowns so the content reads as evidence-backed authority rather than baseless opinion.',
    '- Whenever citing a statistic or finding, include brief inline attribution (e.g., "Menurut [SourceName]..." or "(Sumber: [SourceName])").',
    '- NEVER invent, exaggerate, or alter statistics beyond what is explicitly listed in this Evidence Pack.',
    '=== END EVIDENCE PACK ==='
  );

  return lines.filter(Boolean).join('\n');
}

export async function runContentCopywriter(params: {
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
  activeAlgorithmRules?: string[];
  includeAbHooks?: boolean;
  performanceMemory?: PerformanceMemorySnippet[];
}): Promise<ContentStrategyOutput> {
  const evidencePack = await buildContentEvidencePack({
    brand: params.brand,
    topic: params.goal,
    referenceUrls: params.referenceUrls,
    includeDataComparison: params.includeDataComparison,
    evidenceAngle: params.evidenceAngle,
    marketRegion: params.marketRegion,
    language: params.language,
  });

  const mix = sanitizeCampaignChannelMix(params.channelMix);
  const totalSocial =
    mix.instagramCarousel +
    mix.instagramStory +
    mix.instagramReels +
    mix.tiktokVideo +
    mix.linkedinAuthority;

  const socialQuotaLines: string[] = [];
  if (mix.instagramCarousel > 0) {
    socialQuotaLines.push(
      `  • EXACTLY ${mix.instagramCarousel} post(s) with platform: "Instagram" and format: "Instagram Carousel (4:5)" — structure body clearly into numbered slides (SLIDE 1..SLIDE 5/6) with distinct educational/case-study/conversion angles (no duplicate topics).`
    );
  }
  if (mix.instagramStory > 0) {
    socialQuotaLines.push(
      `  • EXACTLY ${mix.instagramStory} post(s) with platform: "Instagram" and format: "Instagram Story Series (9:16 · 4 Frame)" — structure body strictly into 4 ultra-concise vertical frames readable in 3 seconds each: FRAME 1 (HOOK) → FRAME 2 (INTERAKSI · POLL/QUIZ) → FRAME 3 (BUKTI/CERITA) → FRAME 4 (CTA · LINK/DM). On each frame write max 1-2 short punchy sentences AND include an explicit native sticker suggestion in brackets like [STIKER IG: Poll "Pernah ke sini? (Sudah / Belum!)"] or [STIKER IG: Link "Baca panduan lengkap"].`
    );
  }
  if (mix.instagramReels > 0) {
    socialQuotaLines.push(
      `  • EXACTLY ${mix.instagramReels} post(s) with platform: "Instagram" and format: "Instagram Reels (30-45s Script)" — include [HOOK 0-3s], spoken body with [B-Roll] cues, and closing [CTA].`
    );
  }
  if (mix.tiktokVideo > 0) {
    socialQuotaLines.push(
      `  • EXACTLY ${mix.tiktokVideo} post(s) with platform: "TikTok" and format: "TikTok Video Script (30-45s)" — crisp conversational hook in first 2 seconds, fast pacing, visual cues, and interactive CTA.`
    );
  }
  if (mix.linkedinAuthority > 0) {
    socialQuotaLines.push(
      `  • EXACTLY ${mix.linkedinAuthority} post(s) with platform: "LinkedIn" and format: "LinkedIn Authority Post" — insight-led B2B/practitioner storytelling with scannable spacing.`
    );
  }

  const emailInstruction =
    mix.emailSequenceCount > 0
      ? `- EXACTLY ${mix.emailSequenceCount} sequential email(s) in emailSequence (progressive angles: Teaser/Pain Agitation → Proof & Solution → Final Call).`
      : '- emailSequence MUST be an empty array [] because the user explicitly set Email quota to 0.';

  const landingInstruction = mix.includeLandingPage
    ? '- 1 full landing page copy wireframe in landingPage with 3 FAQ objections answered.'
    : '- User disabled Landing Page copy: set landingPage.heroHeadline, heroSubheadline, socialProofPrompt, primaryCta to "" and valueBullets, faqItems to [].';

  const systemInstruction = buildSystemInstruction('copywriter', params.brand, params.language);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const perfMemoryBlock = formatPerformanceMemoryContext(params.performanceMemory);
  const enableAbHooks = params.includeAbHooks !== false;
  const abHookInstruction = enableAbHooks
    ? '- A/B TESTING HOOK VARIATIONS (MANDATORY FOR REELS & TIKTOK, RECOMMENDED FOR CAROUSEL): For EVERY Instagram Reels and TikTok post in socialPosts (and optionally Carousels), populate `abHooks` with 3 distinct scroll-stopping opening hook variations for the EXACT SAME topic: Varian A (Masalah Nyata / Pain), Varian B (Kontra-Intuitif / Pattern Interrupt), and Varian C (Cerita / Bukti Nyata), each with a crisp `visualOpening3Sec` cue so the creator can immediately A/B test which opening achieves higher 3-Second Hold Rate.'
    : '';
  const userPrompt = [
    `CAMPAIGN GOAL: ${params.goal}`,
    params.orchestratorBrief
      ? `ORCHESTRATOR BRIEF:\n${JSON.stringify(params.orchestratorBrief, null, 2)}`
      : '',
    params.marketResearch
      ? `MARKET RESEARCH INSIGHTS:\n${JSON.stringify(params.marketResearch, null, 2)}`
      : '',
    perfMemoryBlock,
    algorithmRulesBlock,
    formatEvidencePackForPrompt(evidencePack),
    '',
    'EXECUTION ALIGNMENT RULES:',
    '- Align each piece with the Orchestrator Brief funnelMap, messagingPillars, and campaignGuardrails (strictly follow doEmphasize and avoidAngles).',
    '- Reuse authentic phrases from voiceOfCustomer, open videos/carousels with the strongest categorizedHooks & visualOpening3Sec cues, and ensure every single post in socialPosts tackles a DIFFERENT sub-angle/pillar so there is zero repetition.',
    perfMemoryBlock
      ? '- FLSR FEEDBACK LOOP: Explicitly build upon proven Winning Content patterns/hooks from the Performance Memory above and AVOID repeating underperforming opening patterns.'
      : '',
    abHookInstruction,
    '',
    `STRICT DELIVERABLE QUOTAS (DO NOT DEVIATE — TOTAL ${totalSocial} ITEMS IN socialPosts):`,
    ...socialQuotaLines,
    emailInstruction,
    landingInstruction,
  ]
    .filter(Boolean)
    .join('\n\n');

  const rawCopyOutput = await generateStructuredJson<ContentStrategyOutput>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.copywriter,
  });

  // Deterministic guard so disabled channels (0 quota) never leak stray items
  const copyOutput: ContentStrategyOutput = {
    ...rawCopyOutput,
    emailSequence:
      mix.emailSequenceCount > 0
        ? (rawCopyOutput.emailSequence || []).slice(0, mix.emailSequenceCount)
        : [],
    landingPage: mix.includeLandingPage
      ? rawCopyOutput.landingPage
      : {
          heroHeadline: '',
          heroSubheadline: '',
          valueBullets: [],
          socialProofPrompt: '',
          faqItems: [],
          primaryCta: '',
        },
  };

  return evidencePack ? { ...copyOutput, evidencePack } : copyOutput;
}

export async function runPerformanceAds(params: {
  brand: BrandBrain;
  goal: string;
  adObjective: AdObjective;
  orchestratorBrief?: OrchestratorBrief;
  marketResearch?: MarketResearchOutput;
  language: OutputLanguage;
}): Promise<PerformanceAdsOutput> {
  const systemInstruction = buildSystemInstruction('ads', params.brand, params.language);
  const userPrompt = [
    `CAMPAIGN GOAL / OFFER: ${params.goal}`,
    `AD OBJECTIVE: ${params.adObjective}`,
    params.orchestratorBrief
      ? `ORCHESTRATOR BRIEF:\n${JSON.stringify(params.orchestratorBrief, null, 2)}`
      : '',
    params.marketResearch
      ? `MARKET RESEARCH INSIGHTS:\n${JSON.stringify(params.marketResearch, null, 2)}`
      : '',
    '',
    'EXECUTION ALIGNMENT RULES:',
    '- Anchor ad variations in the Orchestrator Brief funnelMap, messagingPillars, and campaignGuardrails.',
    '- Build first-3-second visual hooks directly from categorizedHooks / visualOpening3Sec and neutralize buyer skepticism using objectionMatrix rebuttals & voiceOfCustomer language.',
    '',
    'Generate:',
    '- 3 distinct Meta Ads variations (at least one PAS, at least one AIDA, and one social proof/offer angle) complete with 3-second visual hook creative briefs and audience targeting suggestions.',
    '- 2 distinct Google Search Ads variations with 3-4 concise headlines, 2 descriptions, 3 sitelinks, and high-intent keywords.',
  ]
    .filter(Boolean)
    .join('\n\n');

  return generateStructuredJson<PerformanceAdsOutput>({
    agent: 'ads',
    model: AGENT_MODELS.ads,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.ads,
  });
}

export async function runSeoWriter(params: {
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
}): Promise<SeoContentOutput> {
  const format: SeoOutputFormat = params.outputFormat ?? 'blog-article';
  const evidencePack = await buildContentEvidencePack({
    brand: params.brand,
    topic: `${params.seedKeyword} (${params.searchIntent})`,
    referenceUrls: params.referenceUrls,
    includeDataComparison: params.includeDataComparison,
    evidenceAngle: params.evidenceAngle,
    marketRegion: params.marketRegion,
    language: params.language,
  });

  const systemInstruction = buildSystemInstruction('seo', params.brand, params.language);

  const sourceDraftBlock = params.sourceQueueDraft
    ? [
        'SOURCE DRAFT FROM CONTENT QUEUE (REPURPOSE & EXPAND THIS EXACT CORE IDEA):',
        `- Original Title: ${params.sourceQueueDraft.title}`,
        `- Original Channel / Type: ${params.sourceQueueDraft.channel} (${params.sourceQueueDraft.contentType})`,
        `- Original Draft / Notes:\n${params.sourceQueueDraft.body.slice(0, 3500)}`,
        'Preserve the authentic core message, story angle, and real insights from this queue draft while expanding it deeply into the target format below.',
      ].join('\n')
    : '';

  const authorityReframerBlock = params.reframeAuthority
    ? [
        'RESEARCH-FIRST AUTHORITY REFRAMER (ACTIVE):',
        '- Elevate any basic/technical topic into a sharp, high-authority Founder / Creative Director perspective.',
        '- Frame the hook and core thesis around business impact, client psychology, strategic decision-making, or real-world craftsmanship trade-offs—never a generic basic tutorial.',
        '- Show why professionals and discerning clients care about the underlying principle, not just surface-level tools or tricks.',
      ].join('\n')
    : '';

  const formatDirective =
    format === 'youtube-script'
      ? [
          'TARGET OUTPUT FORMAT: YOUTUBE LONG-FORM VIDEO SCRIPT (5–10 MINUTES, ~950–1,300 WORDS, SPOKEN & NATURAL).',
          '- Produce 3 topical keyword/tag clusters (4–6 searchable YouTube tags/keywords each) for video SEO.',
          '- In metaTags: craft a high-CTR YouTube Video Title (titleTag), a compelling YouTube video description with hook + summary (metaDescription), and a clean topic slug.',
          '- In outline: return timestamped YouTube Chapters (e.g., "00:00 Hook & Premis", "00:35 Realita di Lapangan", ...).',
          '- In fullArticleMarkdown: write a complete, ready-to-read spoken YouTube script in clean Markdown with clear sections: [HOOK 0:00–0:20], [INTRO & KENAPA INI PENTING], 3–5 narrative story/insight chapters with practical cues like [B-ROLL / VISUAL: ...] and [ON-SCREEN TEXT: ...], plus [OUTRO & AJAKAN DISKUSI]. Write in natural spoken rhythm—easy to deliver directly in front of camera, zero stiff textbook prose.',
        ].join('\n')
      : format === 'short-video-script'
      ? [
          'TARGET OUTPUT FORMAT: SHORT-FORM TALKING-HEAD VIDEO SCRIPT (REELS / TIKTOK / YOUTUBE SHORTS, 60–90 SECONDS).',
          '- Produce 3 hashtag/search keyword clusters (4–6 searchable short-video terms each).',
          '- In metaTags: craft a punchy On-Screen Cover Title (titleTag), a short social caption summary (metaDescription), and a clean slug.',
          '- In outline: return the exact beat-by-beat flow with timestamps (e.g., "00:00–00:03 Scroll-Stop Hook", "00:03–00:20 Konflik / Relatable Story", "00:20–00:55 Poin Utama", "00:55–01:15 Twist & CTA").',
          '- In fullArticleMarkdown: write a complete, tight spoken script (~220–380 words) ready for teleprompter/talking-head delivery with [HOOK 0–3 DETIK], 2 alternative hook options at the top, beat-by-beat spoken lines, [VISUAL / CAMERA CUE: ...], [TEXT ON SCREEN: ...], and a natural conversational [CTA PENUTUP].',
        ].join('\n')
      : 'TARGET OUTPUT FORMAT: LONG-FORM SEO EDITORIAL ARTICLE — Produce 3 topical keyword clusters (4–6 keywords each), optimized meta tags (titleTag, metaDescription, slug), a clear H1/H2/H3 outline, and a complete, engaging, publication-ready SEO blog article in clean Markdown (approx. 900–1200 words) that naturally integrates the brand perspective or solution.';

  const userPrompt = [
    `SEED KEYWORD / TOPIC: ${params.seedKeyword}`,
    `SEARCH INTENT / ANGLE: ${params.searchIntent}`,
    params.campaignContext ? `CAMPAIGN CONTEXT: ${params.campaignContext}` : '',
    sourceDraftBlock,
    authorityReframerBlock,
    formatEvidencePackForPrompt(evidencePack),
    '',
    formatDirective,
  ]
    .filter(Boolean)
    .join('\n\n');

  const hasGroundingRequested =
    Boolean(params.includeDataComparison) ||
    (Array.isArray(params.referenceUrls) && params.referenceUrls.some((u) => u.trim().length > 0));

  const result = await generateStructuredJson<SeoContentOutput>({
    agent: 'seo',
    model: AGENT_MODELS.seo,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: hasGroundingRequested ? 30_000 : 38_000,
    fallbackTimeoutMs: hasGroundingRequested ? 22_000 : 28_000,
    totalBudgetMs: hasGroundingRequested ? 42_000 : 53_000,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.seo,
  });

  return {
    ...result,
    outputFormat: format,
    evidencePack,
    vpThreeTestsCheck: result.vpThreeTestsCheck
      ? normalizeVpThreeTests(result.vpThreeTestsCheck)
      : undefined,
  };
}

export async function runManualArticleSeoOptimizer(params: {
  brand: BrandBrain;
  manualTitle?: string;
  manualArticleText: string;
  targetKeyword?: string;
  searchIntent?: string;
  optimizeMode: SeoManualOptimizeMode;
  outputFormat?: SeoOutputFormat;
  reframeAuthority?: boolean;
  language: OutputLanguage;
}): Promise<SeoContentOutput> {
  const format: SeoOutputFormat = params.outputFormat ?? 'blog-article';
  const mode: SeoManualOptimizeMode =
    params.optimizeMode === 'deep-rewrite' ? 'deep-rewrite' : 'light-polish';
  const safeDraft = params.manualArticleText.trim().slice(0, 18_000);
  const safeTitle = (params.manualTitle || '').trim().slice(0, 200);
  const safeKeyword = (params.targetKeyword || '').trim().slice(0, 180);
  const safeIntent =
    (params.searchIntent || '').trim() || 'Informational (Edukasi & Panduan)';

  const systemInstruction = [
    buildSystemInstruction('seo', params.brand, params.language, { compact: true }),
    '',
    'MANUAL DRAFT SEO ANALYSIS & OPTIMIZATION RULES:',
    '- You are acting as a Senior SEO Editor auditing and optimizing an ORIGINAL manual draft written by the user outside the app.',
    '- ABSOLUTE FACTUAL INTEGRITY: Preserve EVERY real story, field observation, personal experience, entity name, date, and verified number from the user draft. NEVER invent fake statistics, fake quotes, or unverified claims.',
    mode === 'light-polish'
      ? [
          'OPTIMIZATION MODE: LIGHT POLISH & SEO AUDIT (PRESERVE AUTHOR ORIGINAL VOICE ~90%+):',
          '- Keep the author\'s original voice, phrasing, structure, and soul intact.',
          '- Only fix awkward typos/flow, break dense walls of text into scannable short paragraphs, add clean logical H1/H2/H3 Markdown headings where helpful, and weave the primary keyword naturally into Title Tag, intro, 1-2 subheadings, and conclusion without keyword stuffing.',
          '- Do NOT delete the author\'s original stories or replace their style with generic AI prose.',
        ].join('\n')
      : [
          'OPTIMIZATION MODE: DEEP EDITORIAL REWRITE (PUBLICATION-READY FULL SEO):',
          '- Elevate and restructure the author\'s manual draft into a sharp, cohesive, publication-ready piece with stronger opening hook, logical H1/H2/H3 flow, crisp bullet takeaways/checklists where useful, and a natural Brand Brain-aligned closing CTA.',
          '- Retain 100% of the author\'s core thesis, real stories, and factual insights — elevate clarity and SEO depth without turning it into generic corporate fluff.',
        ].join('\n'),
    params.reframeAuthority
      ? '- AUTHORITY REFRAMER ACTIVE: Sharpen the angle into a credible practitioner / strategic perspective while respecting the Brand Brain account mode (Business / Personal / Community).'
      : '',
    format === 'youtube-script'
      ? '- TARGET OUTPUT FORMAT: Adapt the analyzed manual draft into a natural spoken YouTube script (5–10 min) with timestamped outline chapters, [B-ROLL / VISUAL: ...] cues, and [ON-SCREEN TEXT: ...] markers inside fullArticleMarkdown.'
      : format === 'short-video-script'
        ? '- TARGET OUTPUT FORMAT: Adapt the analyzed manual draft into a crisp 60–90s talking-head Reels/TikTok/Shorts script (~220–360 words) with [HOOK], [BODY], [VISUAL / CAMERA CUE: ...], and [CTA] inside fullArticleMarkdown.'
        : '- TARGET OUTPUT FORMAT: Clean Markdown SEO Blog Article ready to publish, complete with 3 topical keyword clusters (4–6 keywords each), optimized metaTags (titleTag ~50–60 chars, metaDescription ~140–155 chars, clean slug), and H1/H2/H3 outline.',
    '- In `manualAudit`: give an honest, practical editorial audit of the manual draft (seoScore 45–98, crisp 1-sentence readabilityVerdict, 2–4 concrete strengths kept from the draft, 3–5 specific improvements applied, and 2–4 actionable next editorial notes).',
    `- Write ALL outputs strictly in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    safeTitle ? `AUTHOR DRAFT TITLE: ${safeTitle}` : 'AUTHOR DRAFT TITLE: (Not provided — craft an optimal title from the draft)',
    safeKeyword
      ? `REQUESTED TARGET KEYWORD: ${safeKeyword}`
      : 'REQUESTED TARGET KEYWORD: (Auto-detect the strongest primary search keyword from the draft)',
    `TARGET SEARCH INTENT: ${safeIntent}`,
    `REQUESTED OPTIMIZATION MODE: ${mode === 'light-polish' ? 'Audit & Poles Ringan (Jaga Gaya Asli)' : 'Tulis Ulang Lebih Matang (SEO Full)'}`,
    `ORIGINAL MANUAL DRAFT TO ANALYZE & OPTIMIZE:\n"""\n${safeDraft}\n"""`,
  ].join('\n\n');

  const raw = await generateStructuredJson<
    SeoContentOutput & {
      manualAudit?: Omit<SeoManualAuditReport, 'mode'>;
    }
  >({
    agent: 'seo',
    model: AGENT_MODELS.seo,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 36_000,
    fallbackTimeoutMs: 26_000,
    totalBudgetMs: 52_000,
    systemInstruction,
    userPrompt,
    schema: seoManualOptimizeSchema,
  });

  const rawScore = Number(raw.manualAudit?.seoScore);
  const clampedScore = Number.isFinite(rawScore)
    ? Math.max(40, Math.min(99, Math.round(rawScore)))
    : 82;

  const manualAudit: SeoManualAuditReport = {
    mode,
    seoScore: clampedScore,
    readabilityVerdict:
      (raw.manualAudit?.readabilityVerdict || '').trim().slice(0, 260) ||
      'Naskah manual telah dianalisis dan dioptimalkan sesuai struktur SEO & Brand Brain.',
    strengths: cleanStringList(raw.manualAudit?.strengths, 4, 200),
    improvementsApplied: cleanStringList(raw.manualAudit?.improvementsApplied, 5, 220),
    editorialNotes: cleanStringList(raw.manualAudit?.editorialNotes, 4, 220),
  };

  return {
    seedKeyword: (raw.seedKeyword || safeKeyword || safeTitle || 'Artikel Manual').trim(),
    searchIntent: (raw.searchIntent || safeIntent).trim(),
    outputFormat: format,
    keywordClusters: Array.isArray(raw.keywordClusters) ? raw.keywordClusters : [],
    metaTags: {
      titleTag: (raw.metaTags?.titleTag || safeTitle || 'Artikel SEO').trim(),
      metaDescription: (raw.metaTags?.metaDescription || '').trim(),
      slug: (raw.metaTags?.slug || 'artikel-seo').trim(),
    },
    outline: Array.isArray(raw.outline) ? raw.outline : [],
    fullArticleMarkdown: (raw.fullArticleMarkdown || safeDraft).trim(),
    manualAudit,
    vpThreeTestsCheck: raw.vpThreeTestsCheck
      ? normalizeVpThreeTests(raw.vpThreeTestsCheck)
      : undefined,
  };
}

export async function runCampaignAnalyst(params: {
  brand: BrandBrain;
  metrics: CampaignMetricsInput;
  language: OutputLanguage;
}): Promise<CampaignAnalysisOutput> {
  const systemInstruction = buildSystemInstruction('analyst', params.brand, params.language);
  const userPrompt = [
    'RAW CAMPAIGN PERFORMANCE DATA TO AUDIT:',
    JSON.stringify(params.metrics, null, 2),
    '',
    'Diagnose exact funnel bottlenecks with severity ratings (High/Medium/Low), propose 3-4 concrete A/B testing experiments with Variant A vs Variant B and expected impact, and list a prioritized 4-6 step action plan.',
  ].join('\n\n');

  return generateStructuredJson<CampaignAnalysisOutput>({
    agent: 'analyst',
    model: AGENT_MODELS.analyst,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.analyst,
  });
}

export async function runOrganicContentAnalysis(params: {
  brand: BrandBrain;
  organicMetrics: OrganicMetricsInput;
  language: OutputLanguage;
}): Promise<CampaignAnalysisOutput> {
  const m = params.organicMetrics;
  const sharePer1k = m.views > 0 ? Number(((m.dmShares / m.views) * 1000).toFixed(1)) : 0;
  const saveRatePct = m.views > 0 ? Number(((m.saves / m.views) * 100).toFixed(2)) : 0;
  const followConvPct =
    m.profileVisits > 0 ? Number(((m.newFollows / m.profileVisits) * 100).toFixed(1)) : 0;

  const systemInstruction = buildSystemInstruction('analyst', params.brand, params.language);
  const userPrompt = [
    'ORGANIC CREATOR POST-PUBLISH ANALYTICS AUDIT (REELS / TIKTOK / YOUTUBE / SOCIAL):',
    JSON.stringify(
      {
        ...m,
        derivedBenchmarks: {
          dmSharesPer1kViews: sharePer1k,
          saveRatePct,
          profileToFollowConversionPct: followConvPct,
        },
      },
      null,
      2
    ),
    '',
    'DIAGNOSTIC BENCHMARKS FOR ORGANIC CREATOR GROWTH:',
    '- 3s Hold Rate < 55%: High-severity hook / visual contrast bottleneck (viewers scroll before hearing the core value).',
    '- Avg Watch % < 40%: Pacing / mid-video drop-off bottleneck (needs tighter story beats or B-roll pattern interrupts).',
    '- Non-Follower Reach < 40%: Topic framing is too insider/niche; needs broader curiosity angle.',
    '- High Saves/Shares but Low Follow Conversion (< 10% of profile visits): Bio/positioning or outro CTA needs sharper reason to follow.',
    '',
    'Deliver an honest overallHealth verdict, executiveSummary, concrete bottlenecks with severity (High/Medium/Low), 3-4 practical A/B test experiments for the next remake/sequel video (Variant A = what was done vs Variant B = sharper hook/framing/visual cut), and a 4-6 step prioritized action plan.',
  ].join('\n\n');

  return generateStructuredJson<CampaignAnalysisOutput>({
    agent: 'analyst',
    model: AGENT_MODELS.analyst,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.analyst,
  });
}

export async function runOrganicRehooksFromAnalysis(params: {
  brand: BrandBrain;
  organicMetrics: OrganicMetricsInput;
  analysis: CampaignAnalysisOutput;
  focusedAbTest?: AbTestRecommendation;
  language: OutputLanguage;
}): Promise<OrganicRehookOutput> {
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language),
    '',
    'CLOSED-LOOP ORGANIC RE-HOOK DIRECTIVE:',
    '- You are rewriting and upgrading an existing organic video/content piece based on real Post-Publish Analytics bottlenecks (3s Hold Rate, Avg Watch %, Non-Follower Reach, DM Shares, Saves, Profile Visits → Follows).',
    '- Produce EXACTLY 3 distinct, shoot-ready Re-Hook script variations:',
    '  1. Variation 1 — Pattern Interrupt / Visual Curiosity Hook (fixes weak 3s Hold Rate immediately in the first sentence + opening visual action).',
    '  2. Variation 2 — Contrarian Practitioner / Proof-First Hook (leads with an unexpected real-world lesson, Showcase Vault evidence, or bold insider claim).',
    '  3. Variation 3 — High-Save / DM-Shareable Story Breakdown (engineered to maximize Saves, DM Shares, and non-follower curiosity).',
    '- Write `fullRevisedScript` as natural spoken-word script ready to read directly on a Teleprompter.',
    '- Include concise inline production cues in square brackets such as `[VISUAL: ...]` or `[B-ROLL: ...]` or `[TEKS LAYAR: ...]` so the creator can shoot and read cleanly in Teleprompter + Shot List mode.',
    personalMode
      ? '- CRITICAL: Keep authentic first-person creator voice from Brand Brain (use the exact pronoun configured in Brand Brain; zero corporate hard-selling).'
      : communityMode
        ? '- CRITICAL: Keep warm, inclusive collective community/organization voice ("Kami/Kita") celebrating members, programs, and public impact — zero hard-selling sales pitch.'
        : '- Keep the exact Brand Brain tone of voice and strictly avoid all taboo/avoidWords.',
    `- Write ALL fields strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    `ORIGINAL CONTENT TITLE: ${params.organicMetrics.contentTitle}`,
    `TARGET PLATFORM: ${params.organicMetrics.platform}`,
    `POST-PUBLISH PERFORMANCE METRICS:\n${JSON.stringify(params.organicMetrics, null, 2)}`,
    `ANALYST DIAGNOSIS & BOTTLENECKS:\n${JSON.stringify(
      {
        overallHealth: params.analysis.overallHealth,
        executiveSummary: params.analysis.executiveSummary,
        bottlenecks: params.analysis.bottlenecks,
        priorityActionPlan: params.analysis.priorityActionPlan,
      },
      null,
      2
    )}`,
    params.focusedAbTest
      ? `PRIORITY A/B EXPERIMENT TO IMPLEMENT:\n${JSON.stringify(params.focusedAbTest, null, 2)}`
      : `ALL RECOMMENDED A/B EXPERIMENTS:\n${JSON.stringify(params.analysis.abTests, null, 2)}`,
    'Generate 3 shoot-ready Re-Hook script variations with distinct opening 3-second hooks, visual opening directions, full teleprompter-ready scripts (with [B-ROLL: ...] / [TEKS LAYAR: ...] cues), and natural closing CTAs.',
  ].join('\n\n');

  return generateStructuredJson<OrganicRehookOutput>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: organicRehookSchema,
  });
}

export async function runAgentRevision<T>(params: {
  agent: AgentKey;
  brand: BrandBrain;
  language: OutputLanguage;
  previousOutput: T;
  feedback: string;
  campaignContext?: string;
}): Promise<T> {
  const systemInstruction = buildSystemInstruction(params.agent, params.brand, params.language);
  const userPrompt = buildRevisionUserPrompt({
    agent: params.agent,
    previousOutput: params.previousOutput,
    feedback: params.feedback,
    campaignContext: params.campaignContext,
  });

  const revised = await generateStructuredJson<T>({
    agent: params.agent,
    model: AGENT_MODELS[params.agent],
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS[params.agent],
  });

  if (
    params.agent === 'researcher' &&
    params.previousOutput &&
    typeof params.previousOutput === 'object' &&
    'sources' in (params.previousOutput as Record<string, unknown>)
  ) {
    const prevSources = (params.previousOutput as unknown as MarketResearchOutput).sources;
    if (prevSources && prevSources.length > 0) {
      return { ...(revised as Record<string, unknown>), sources: prevSources } as T;
    }
  }

  return revised;
}

interface SocialProfileMatch {
  platform: string;
  handle: string;
}

function detectSocialProfile(url: string): SocialProfileMatch | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const segments = parsed.pathname.split('/').filter(Boolean);
    const first = segments[0] ?? '';

    if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
      const handle = first && !['p', 'reel', 'reels', 'stories', 'explore'].includes(first.toLowerCase()) ? first : '';
      return { platform: 'Instagram', handle: handle.replace(/^@/, '') };
    }
    if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
      const handle = first.replace(/^@/, '');
      return { platform: 'TikTok', handle };
    }
    if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com') {
      return { platform: 'Facebook', handle: first };
    }
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      const handle = first === 'company' || first === 'in' ? (segments[1] ?? '') : first;
      return { platform: 'LinkedIn', handle };
    }
    if (host === 'x.com' || host === 'twitter.com') {
      return { platform: 'X / Twitter', handle: first.replace(/^@/, '') };
    }
    if (host === 'threads.net' || host === 'threads.com') {
      return { platform: 'Threads', handle: first.replace(/^@/, '') };
    }
    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      return { platform: 'YouTube', handle: first.replace(/^@/, '') };
    }
    return null;
  } catch {
    return null;
  }
}

function looksLikeLoginWallOrThin(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 180) return true;
  const lower = trimmed.toLowerCase();
  const wallSignals = [
    'cannot access',
    'unable to access',
    'log in to instagram',
    'login required',
    'requires login',
    'blocked by',
    'enable javascript',
  ];
  return wallSignals.some((sig) => lower.includes(sig)) && trimmed.length < 450;
}

function parseInlineImageDataUrl(
  dataUrl: string
): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    (dataUrl || '').trim()
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const data = match[2].replace(/\s+/g, '');
  if (!data) return null;
  return { mimeType, data };
}

function clampScore(raw: unknown, fallback = 60): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeVpVerdict(raw?: string): VpTestVerdict {
  const upper = (raw ?? '').trim().toUpperCase();
  if (upper.includes('BELUM')) return 'BELUM LOLOS';
  if (upper.includes('SETENGAH') || upper.includes('SEBAGIAN') || upper.includes('PARSIAL')) {
    return 'SETENGAH LOLOS';
  }
  if (upper.includes('LOLOS')) return 'LOLOS';
  return 'SETENGAH LOLOS';
}

function normalizeVpThreeTests(raw?: Partial<VpThreeTestsResult>): VpThreeTestsResult {
  return {
    soWhat: {
      verdict: normalizeVpVerdict(raw?.soWhat?.verdict),
      reason: (raw?.soWhat?.reason ?? '').trim().slice(0, 320),
    },
    canBeDisputed: {
      verdict: normalizeVpVerdict(raw?.canBeDisputed?.verdict),
      reason: (raw?.canBeDisputed?.reason ?? '').trim().slice(0, 320),
    },
    canCompetitorCopy: {
      verdict: normalizeVpVerdict(raw?.canCompetitorCopy?.verdict),
      reason: (raw?.canCompetitorCopy?.reason ?? '').trim().slice(0, 320),
    },
  };
}

function normalizeVpArchitecture(
  raw: Partial<BrandValuePropositionArchitecture> | undefined,
  sourceMode: BrandValuePropositionArchitecture['sourceMode']
): BrandValuePropositionArchitecture | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const segments = Array.isArray(raw.segmentPropositions)
    ? raw.segmentPropositions
        .slice(0, 3)
        .map((seg) => ({
          segmentName: (seg?.segmentName ?? '').trim().slice(0, 120),
          targetBuyer: (seg?.targetBuyer ?? '').trim().slice(0, 220),
          jobsToBeDone: (seg?.jobsToBeDone ?? '').trim().slice(0, 260),
          biggestDoubt: (seg?.biggestDoubt ?? '').trim().slice(0, 260),
          vpFormulaSentence: (seg?.vpFormulaSentence ?? '').trim().slice(0, 360),
          measurableProofPoints: cleanStringList(seg?.measurableProofPoints, 4, 200),
        }))
        .filter((s) => s.segmentName || s.vpFormulaSentence)
    : [];

  return {
    updatedAt: new Date().toISOString(),
    sourceMode,
    readinessScore:
      raw.readinessScore !== undefined ? clampScore(raw.readinessScore, 72) : undefined,
    segmentPropositions: segments,
    rationalValue: {
      hasPricingData: Boolean(raw.rationalValue?.hasPricingData),
      costPerUseSummary: (raw.rationalValue?.costPerUseSummary ?? '').trim().slice(0, 480),
      comparisonVsCheap: (raw.rationalValue?.comparisonVsCheap ?? '').trim().slice(0, 320),
      comparisonVsExpensive: (raw.rationalValue?.comparisonVsExpensive ?? '').trim().slice(0, 320),
      kotlerFourCosts: {
        money: (raw.rationalValue?.kotlerFourCosts?.money ?? '').trim().slice(0, 240),
        time: (raw.rationalValue?.kotlerFourCosts?.time ?? '').trim().slice(0, 240),
        energy: (raw.rationalValue?.kotlerFourCosts?.energy ?? '').trim().slice(0, 240),
        risk: (raw.rationalValue?.kotlerFourCosts?.risk ?? '').trim().slice(0, 240),
      },
    },
    emotionalAndCompliance: {
      emotionalPromise: (raw.emotionalAndCompliance?.emotionalPromise ?? '').trim().slice(0, 320),
      physicalProofBindings: cleanStringList(
        raw.emotionalAndCompliance?.physicalProofBindings,
        5,
        220
      ),
      ethicsAndComplianceGuardrails: cleanStringList(
        raw.emotionalAndCompliance?.ethicsAndComplianceGuardrails,
        5,
        220
      ),
      itemsToVerifyByClient: cleanStringList(
        raw.emotionalAndCompliance?.itemsToVerifyByClient,
        8,
        220
      ),
    },
    threeTestsCheck: normalizeVpThreeTests(raw.threeTestsCheck),
    fourTouchpoints: {
      bioIgTiktok: (raw.fourTouchpoints?.bioIgTiktok ?? '').trim().slice(0, 420),
      marketplaceProductTitle: (raw.fourTouchpoints?.marketplaceProductTitle ?? '')
        .trim()
        .slice(0, 260),
      photoSlide1To3AndPackaging: (raw.fourTouchpoints?.photoSlide1To3AndPackaging ?? '')
        .trim()
        .slice(0, 520),
      whatsappAdminGreetingScript: (raw.fourTouchpoints?.whatsappAdminGreetingScript ?? '')
        .trim()
        .slice(0, 620),
    },
  };
}

function normalizeUrlVisualAudit(
  raw: Partial<UrlVisualAuditReport> | undefined,
  analyzedScreenshotsCount: number
): UrlVisualAuditReport | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    readinessScore: clampScore(raw.readinessScore, 60),
    analyzedScreenshotsCount,
    first3SecondsVisualAudit: (raw.first3SecondsVisualAudit ?? '').trim().slice(0, 420),
    clicheAndUnmeasuredCopyFindings: cleanStringList(
      raw.clicheAndUnmeasuredCopyFindings,
      6,
      220
    ),
    pillarScores: Array.isArray(raw.pillarScores)
      ? raw.pillarScores.slice(0, 5).map((p) => ({
          pillar: (p?.pillar ?? '').trim().slice(0, 120),
          score: clampScore(p?.score, 60),
          verdict: (p?.verdict ?? '').trim().slice(0, 320),
          fixAction: (p?.fixAction ?? '').trim().slice(0, 320),
        }))
      : [],
    beforeAfterRevisions: Array.isArray(raw.beforeAfterRevisions)
      ? raw.beforeAfterRevisions.slice(0, 6).map((item) => ({
          area: (item?.area ?? '').trim().slice(0, 110),
          beforeText: (item?.beforeText ?? '').trim().slice(0, 260),
          afterText: (item?.afterText ?? '').trim().slice(0, 300),
          whyBetter: (item?.whyBetter ?? '').trim().slice(0, 240),
        }))
      : [],
  };
}

export async function runBrandBrainUrlIngest(params: {
  brandUrl?: string;
  competitorUrls: string[];
  socialSnippet?: string;
  screenshotImages?: Array<{ dataUrl: string; label?: string }>;
  brandMode?: BrandMode;
  language: OutputLanguage;
}): Promise<UrlIngestResult> {
  const brandUrl = params.brandUrl?.trim() || '';
  const socialSnippet = params.socialSnippet?.trim() || '';
  const screenshotParts = (params.screenshotImages ?? [])
    .slice(0, 4)
    .map((img, idx) => {
      const parsed = parseInlineImageDataUrl(img.dataUrl);
      if (!parsed) return null;
      return {
        label: img.label?.trim() || `Screenshot ${idx + 1}`,
        inlineData: parsed,
      };
    })
    .filter((item): item is { label: string; inlineData: { mimeType: string; data: string } } =>
      Boolean(item)
    );
  const isPersonalIngest = params.brandMode === 'personal';
  const isCommunityIngest = params.brandMode === 'community';
  const socialMatch = brandUrl ? detectSocialProfile(brandUrl) : null;
  const competitorEntries = params.competitorUrls.slice(0, 8).map((url) => ({
    url,
    social: detectSocialProfile(url),
  }));
  const websiteCompetitors = competitorEntries.filter((c) => !c.social).map((c) => c.url);
  const socialCompetitors = competitorEntries.filter((c) => c.social);

  // Step 1: Extract website + competitor intelligence with strict time budgets so serverless functions never 504
  let webExtract = '';
  let socialSearchExtract = '';
  const extractionModes: string[] = [];
  if (screenshotParts.length > 0) {
    extractionModes.push(`multimodal_screenshots(${screenshotParts.length})`);
  }

  const hasUserSocialGroundTruth = socialSnippet.length >= 20;
  const nonSocialUrlsToFetch = [
    ...(brandUrl && !socialMatch ? [brandUrl] : []),
    ...websiteCompetitors,
  ].slice(0, 6);

  // When primary brand is a social profile (e.g. Instagram) AND user already pasted Bio/Product Info,
  // skip redundant slow Google Search for the primary profile and only search competitors if provided.
  const shouldSearchPrimarySocial = Boolean(brandUrl && socialMatch && !hasUserSocialGroundTruth);
  const shouldRunInitialSocialSearch = shouldSearchPrimarySocial || socialCompetitors.length > 0;

  const buildSearchPrompt = (includeWebsiteFallback: boolean): string => {
    const searchLines: string[] = [];
    if (shouldSearchPrimarySocial && socialMatch) {
      const handleLabel = socialMatch.handle ? `@${socialMatch.handle}` : brandUrl;
      const readableHandle = socialMatch.handle
        ? socialMatch.handle.replace(/[._-]+/g, ' ').trim()
        : '';
      searchLines.push(
        `PRIMARY BRAND (${socialMatch.platform} ${handleLabel}): Search exact quoted terms "${socialMatch.handle || brandUrl}"${readableHandle && readableHandle !== socialMatch.handle ? ` and "${readableHandle}"` : ''} across Instagram, Shopee, Tokopedia, TikTok, Linktree, news, and blogs. Find VERIFIED facts about what exact product/service they sell, ingredients/variants, pricing, bio, reviews, and tone of voice.`
      );
    } else if (includeWebsiteFallback && brandUrl && !socialMatch) {
      searchLines.push(
        `PRIMARY BRAND WEBSITE (fallback search): ${brandUrl} — search brand name, products/pricing, USP, target audience, and tone of voice.`
      );
    }
    if (socialCompetitors.length > 0) {
      searchLines.push(
        `SOCIAL MEDIA COMPETITORS TO BENCHMARK (${socialCompetitors.length}):\n${socialCompetitors
          .map((c, idx) => {
            const label = c.social?.handle
              ? `${c.social.platform} @${c.social.handle}`
              : c.social?.platform ?? 'Social';
            return `${idx + 1}. ${label} (${c.url})`;
          })
          .join('\n')}`
      );
    }
    if (includeWebsiteFallback && websiteCompetitors.length > 0) {
      searchLines.push(
        `WEBSITE COMPETITORS TO BENCHMARK:\n${websiteCompetitors
          .map((u, idx) => `${idx + 1}. ${u}`)
          .join('\n')}`
      );
    }

    searchLines.push(
      'CRITICAL FACTUALITY RULE: Report ONLY verified facts actually observed in search results. NEVER guess the product category solely from words in a username. If search results do NOT contain verified product details for the primary brand, explicitly start your answer with "DATA_PUBLIK_TERBATAS:" and list only what was actually found (or state none found).',
      'For every listed competitor where verified data exists, summarize their core positioning, offer/price angle, and messaging blind spot concisely.'
    );
    return searchLines.join('\n\n');
  };

  // Run urlContext and initial googleSearch sequentially with tight budgets
  const urlContextTask =
    nonSocialUrlsToFetch.length > 0
      ? (() => {
          extractionModes.push('url_context');
          return invokeGroundedGeneration({
            tool: 'urlContext',
            totalBudgetMs: 11_000,
            contents: [
              brandUrl && !socialMatch ? `PRIMARY BRAND WEBSITE: ${brandUrl}` : '',
              websiteCompetitors.length > 0
                ? `COMPETITOR WEBSITES TO BENCHMARK (${websiteCompetitors.length}):\n${websiteCompetitors
                    .map((u, i) => `${i + 1}. ${u}`)
                    .join('\n')}`
                : '',
              'Extract factual details for the primary brand (name, niche, flagship products & pricing, USP, target audience, pain points, tone of voice) AND summarize each competitor website positioning, key claim, pricing tier, and clear blind spots/gaps we can differentiate against.',
            ]
              .filter(Boolean)
              .join('\n\n'),
          });
        })()
      : Promise.resolve({ text: '', sources: [] });

  const groundedUrl = await urlContextTask;
  const groundedInitialSearch = shouldRunInitialSocialSearch
    ? (() => {
        extractionModes.push('google_search');
        return invokeGroundedGeneration({
          tool: 'googleSearch',
          totalBudgetMs: 11_000,
          contents: buildSearchPrompt(false),
        });
      })()
    : Promise.resolve({ text: '', sources: [] });
  const resolvedInitialSearch = await groundedInitialSearch;

  webExtract = groundedUrl.text;
  socialSearchExtract = resolvedInitialSearch.text;

  // Fallback search ONLY if primary brand is a website whose urlContext returned login-wall/thin content and no initial search ran
  if (
    brandUrl &&
    !socialMatch &&
    !hasUserSocialGroundTruth &&
    screenshotParts.length === 0 &&
    looksLikeLoginWallOrThin(webExtract) &&
    !shouldRunInitialSocialSearch
  ) {
    extractionModes.push('google_search');
    const fallbackSearch = await invokeGroundedGeneration({
      tool: 'googleSearch',
      totalBudgetMs: 10_000,
      contents: buildSearchPrompt(true),
    });
    socialSearchExtract = fallbackSearch.text;
  }

  const combinedExtract = [webExtract, socialSearchExtract].filter(Boolean).join('\n\n---\n\n');
  const hasLimitedSocialData =
    Boolean(socialMatch) &&
    !hasUserSocialGroundTruth &&
    screenshotParts.length === 0 &&
    (!combinedExtract ||
      combinedExtract.includes('DATA_PUBLIK_TERBATAS') ||
      looksLikeLoginWallOrThin(combinedExtract));

  if (hasUserSocialGroundTruth) {
    extractionModes.push('bio_caption_ground_truth');
  }

  // Step 2: Multimodal Synthesis + Value Proposition & Visual Audit Architect
  const systemInstruction = [
    isPersonalIngest
      ? 'You are a Principal Personal Brand & Value Proposition Architect auditing public profiles, screenshots, and bio samples to craft a sharp Personal Brand Brain.'
      : isCommunityIngest
        ? 'You are a Principal Community & Ecosystem Brand Strategist auditing website/social pages and screenshots to craft an authentic Community Brand Brain.'
        : 'You are a Principal Brand Strategist, Conversion UX Auditor & Value Proposition Architect (Jalan Pintas Ke-4 + 4 Biaya Kotler + 3 Alat Uji VP).',
    `Write all natural-language values strictly in ${languageLabel(params.language)}.`,
    isPersonalIngest
      ? 'PERSONAL BRAND MODE RULES: Frame "productDetails" as the person\'s core expertise, body of work, projects, and value they share; frame "usp" as their distinct founder/creator perspective & credibility; frame "toneOfVoice.style" in warm first-person storytelling ("aku/saya") avoiding corporate promo clichés; include pushy sales phrases in "toneOfVoice.avoidWords".'
      : isCommunityIngest
        ? 'COMMUNITY / ORGANIZATION MODE RULES: Frame "productDetails" as the community\'s core programs, events, initiatives, and collaborative activities; frame "usp" as the shared mission, ecosystem synergy, and collective impact; frame "toneOfVoice.style" as warm, inclusive, collaborative ("Kami/Kita/Sobat") without hard-selling; include pushy retail promo phrases in "toneOfVoice.avoidWords".'
        : '',
    '=== VALUE PROPOSITION & VISUAL AUDIT MANDATE ===',
    screenshotParts.length > 0
      ? '1. MULTIMODAL 3-SECOND VISUAL AUDIT: Inspect EVERY attached website/landing-page screenshot closely! Evaluate above-the-fold visual hierarchy, hero headline hook, product photography, visible trust badges (BPOM/Halal/PIRT/warranty/ratings), pricing clarity, and CTA button visibility in the first 3 seconds (`visualAudit.first3SecondsVisualAudit`).'
      : '1. COPY & OFFERING AUDIT: Audit the extracted website/profile copy, headline hook, product offering, trust badges, and CTA clarity. Note honestly in `visualAudit.first3SecondsVisualAudit` that no website screenshot was uploaded yet (so visual layout audit is based on page copy/structure).',
    '2. CLICHÉ & UNMEASURED COPY DETECTOR: Explicitly call out abstract brochure clichés (e.g., "terbaik, berkualitas tinggi, pilihan tepat, solusi terpercaya") and unmeasured claims in `visualAudit.clicheAndUnmeasuredCopyFindings`.',
    '3. SCORE 5 EXACT PILLARS (0–100 each) in `visualAudit.pillarScores` (`pillar`, `score`, `verdict`, `fixAction`):',
    '   (1) Ketajaman Pembeda vs Kompetitor (Jalan Pintas Ke-4)',
    '   (2) Fokus Segmen (1 Segmen = 1 VP)',
    '   (3) Rational Value & Angka Terukur',
    '   (4) Emotional Value + Bukti Fisik',
    '   (5) Kejelasan Visual, Batas Etika Klaim & CTA',
    '4. BEFORE -> AFTER REVISIONS: Provide 3–5 concrete Before -> After copy/visual headline upgrades in `visualAudit.beforeAfterRevisions` (`area`, `beforeText`, `afterText`, `whyBetter`).',
    '5. FULL VALUE PROPOSITION ARCHITECTURE (`valuePropositionArchitecture`):',
    '   - Separate 2–3 distinct buyer segments (`1 Segmen = 1 Kalimat VP`, e.g., Pemula/Ragu Risiko, Pembeli Rutin/Hemat, Pemberi Kado/B2B/Grosir) with `segmentName`, `targetBuyer`, `jobsToBeDone`, `biggestDoubt`, `vpFormulaSentence`, and 3–4 `measurableProofPoints`.',
    '   - Rational Value Calculator (`rationalValue`): Set `hasPricingData`, compute explicit `costPerUseSummary` (per serving / per day / per use) + `comparisonVsCheap` + `comparisonVsExpensive` + `kotlerFourCosts` (`money`, `time`, `energy`, `risk`). If price/volume is missing, explain the formula structure and tag missing input with `[Wajib Diverifikasi Klien]` — NEVER invent fake prices or fake BPOM numbers!',
    '   - Emotional Value + Physical Proof Bindings + Ethics/Compliance Guardrails (`emotionalAndCompliance`: `emotionalPromise`, `physicalProofBindings`, `ethicsAndComplianceGuardrails`, `itemsToVerifyByClient` prefixed with `[Wajib Diverifikasi Klien]`). For F&B/health/herbal/skincare: forbid medical-cure claims like "menyembuhkan penyakit", recommend safe functional wording.',
    '   - Auto-check 3 Alat Uji VP (`threeTestsCheck`: `soWhat`, `canBeDisputed`, `canCompetitorCopy`) with strict `verdict` values: `"LOLOS" | "SETENGAH LOLOS" | "BELUM LOLOS"`.',
    '   - 4 Titik Temu Pembeli ready-to-copy (`fourTouchpoints`): (1) `bioIgTiktok`, (2) `marketplaceProductTitle`, (3) `photoSlide1To3AndPackaging`, (4) `whatsappAdminGreetingScript`.',
    'STRICT ANTI-HALLUCINATION RULE: Never invent fake BPOM/Halal numbers, fake ratings, or fake prices. Tag missing proof with `[Wajib Diverifikasi Klien]`. Set defaultLanguage strictly to "id" or "en".',
  ]
    .filter(Boolean)
    .join('\n');

  const textPrompt = [
    brandUrl ? `PRIMARY BRAND URL: ${brandUrl}` : '',
    socialMatch
      ? `DETECTED SOCIAL PLATFORM: ${socialMatch.platform} (Handle: ${socialMatch.handle || 'unknown'})`
      : '',
    screenshotParts.length > 0
      ? `ATTACHED WEBSITE / LANDING PAGE SCREENSHOTS (${screenshotParts.length}): ${screenshotParts.map((p) => p.label).join(', ')}`
      : 'ATTACHED SCREENSHOTS: None (text/URL audit only)',
    competitorEntries.length > 0
      ? `COMPETITOR LINKS PROVIDED (${competitorEntries.length}):\n${competitorEntries
          .map((c, idx) =>
            c.social
              ? `${idx + 1}. [${c.social.platform}${c.social.handle ? ` @${c.social.handle}` : ''}] ${c.url}`
              : `${idx + 1}. [Website] ${c.url}`
          )
          .join('\n')}`
      : '',
    `EXTRACTION MODES USED: ${extractionModes.join(', ') || 'inference'}`,
    hasLimitedSocialData
      ? 'WARNING: PUBLIC SOCIAL DATA WAS VERY LIMITED OR BLOCKED BY LOGIN WALL AND USER DID NOT PASTE BIO/PRODUCT INFO. Follow the STRICT ANTI-HALLUCINATION RULE in extractionNotes and avoid inventing specific unverified products.'
      : '',
    combinedExtract
      ? `EXTRACTED PUBLIC WEB / SOCIAL & COMPETITOR INTELLIGENCE:\n${combinedExtract}`
      : brandUrl && !hasUserSocialGroundTruth && screenshotParts.length === 0
        ? 'Public page/profile data was limited; avoid fabricating unverified product details and instruct the user in extractionNotes to paste Bio/product info or upload website screenshots.'
        : '',
    socialSnippet
      ? `USER-PROVIDED BIO & SAMPLE CAPTIONS / PRODUCT INFO (100% GROUND TRUTH):\n${socialSnippet}`
      : '',
    '',
    'Synthesize the complete BrandBrain JSON INCLUDING `visualAudit` (0–100 score + 5 pillars + Before->After) AND `valuePropositionArchitecture` (2–3 segments, Rational Value calculator, Emotional+Proof+Compliance, 3 Alat Uji VP, and 4 Titik Temu Pembeli).',
  ]
    .filter(Boolean)
    .join('\n\n');

  const contents: MultimodalContents =
    screenshotParts.length > 0
      ? {
          parts: [
            ...screenshotParts.flatMap((part) => [
              { text: `[WEBSITE SCREENSHOT: ${part.label}]` },
              { inlineData: part.inlineData },
            ]),
            { text: textPrompt },
          ],
        }
      : textPrompt;

  const result = await generateStructuredJson<UrlIngestResult>({
    agent: 'researcher',
    model: AGENT_MODELS.researcher,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: screenshotParts.length > 0 ? 28_000 : 22_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 48_000,
    systemInstruction,
    contents,
    schema: brandBrainIngestSchema,
  });

  return {
    ...result,
    defaultLanguage: result.defaultLanguage === 'en' ? 'en' : params.language,
    visualAudit: normalizeUrlVisualAudit(result.visualAudit, screenshotParts.length),
    valuePropositionArchitecture: normalizeVpArchitecture(
      result.valuePropositionArchitecture,
      'url-screenshot-audit'
    ),
  };
}

function normalizeResearchIntent(raw?: string): BrandDeepResearchIntentType {
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower.includes('transac')) return 'Transactional';
  if (lower.includes('commerc')) return 'Commercial';
  if (lower.includes('navig')) return 'Navigational';
  return 'Informational';
}

export async function runDeepBrandMarketResearch(params: {
  brand: BrandBrain;
  focusArea?: string;
  rawClientBrief?: {
    priceAndSize?: string;
    originCity?: string;
    rawStrengths?: string;
  };
  language: OutputLanguage;
}): Promise<BrandDeepMarketResearchResult> {
  const brand = params.brand;
  const focusArea = params.focusArea?.trim().slice(0, 300) || '';
  const rawPriceAndSize = params.rawClientBrief?.priceAndSize?.trim().slice(0, 260) || '';
  const rawOriginCity = params.rawClientBrief?.originCity?.trim().slice(0, 120) || '';
  const rawStrengths = params.rawClientBrief?.rawStrengths?.trim().slice(0, 600) || '';
  const hasRawClientBrief = Boolean(rawPriceAndSize || rawOriginCity || rawStrengths);

  const lang = params.language;
  const marketHint = lang === 'id' ? 'Indonesia' : 'global / target market';
  const competitorSeed = (brand.competitors ?? []).filter(Boolean).slice(0, 6);
  const brandModeLabel = isPersonalBrand(brand)
    ? 'Personal Brand / Founder / Creator'
    : isCommunityBrand(brand)
      ? 'Community / Organization'
      : 'Business / Product Brand';

  const rawBriefSummary = hasRawClientBrief
    ? [
        rawPriceAndSize ? `Kisaran Harga & Ukuran/Isi: ${rawPriceAndSize}` : '',
        rawOriginCity ? `Kota / Daerah Asal: ${rawOriginCity}` : '',
        rawStrengths ? `Keunggulan Mentah Klien: ${rawStrengths}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
    : '';

  // Run 3 focused live Google Search queries in parallel to stay fast and inside serverless budgets
  const [keywordSearch, sentimentSearch, competitorSearch] = await Promise.all([
    invokeGroundedGeneration({
      tool: 'googleSearch',
      totalBudgetMs: 10_500,
      contents: [
        `Perform deep Google Search keyword & search-intent research for the brand "${brand.brandName}" (${brandModeLabel}) in the niche "${brand.industryNiche}" (${marketHint}).`,
        focusArea ? `SPECIAL FOCUS AREA: ${focusArea}` : '',
        rawBriefSummary ? `RAW CLIENT BRIEF: ${rawBriefSummary}` : '',
        `BRAND OFFERING SUMMARY: ${brand.productDetails.slice(0, 450)}`,
        'Search Google for:',
        '1) High-intent buyer queries (Transactional & Commercial comparison keywords) people actually search in this category in Indonesia.',
        '2) Frequent "People Also Ask" / Informational FAQ questions and industry compliance/legality standards (e.g. BPOM/Halal/PIRT/SNI if applicable) buyers check before purchasing.',
        '3) Which brands/articles currently dominate page 1 for those commercial & solution queries, and where this brand has an immediate SEO & positioning gap.',
        'Report ONLY observed search patterns and real ranking pages/brands. Do not invent monthly volume numbers unless explicitly cited.',
      ]
        .filter(Boolean)
        .join('\n'),
    }),
    invokeGroundedGeneration({
      tool: 'googleSearch',
      totalBudgetMs: 10_500,
      contents: [
        `Perform real buyer review, marketplace & community sentiment research for "${brand.brandName}" and buyers in "${brand.industryNiche}" (${marketHint}).`,
        focusArea ? `SPECIAL FOCUS AREA: ${focusArea}` : '',
        rawBriefSummary ? `RAW CLIENT BRIEF: ${rawBriefSummary}` : '',
        'Search Shopee, Tokopedia, Google Reviews, forums, Reddit, and blogs for:',
        '1) Real verified ratings/reviews of this brand (if publicly indexed) — what buyers praise most.',
        '2) Real buyer objections, fears, complaints in 1-3 star marketplace reviews, and recurring pre-purchase doubts in this exact category (e.g., durability, taste/irritation, packaging leak, fake claims, pricing vs cheaper alternatives, trust).',
        '3) Emotional purchase triggers (e.g., gifting, family safety, daily confidence, comfort, problem relief).',
        'ANTI-HALLUCINATION: If public reviews specifically for this brand are scarce or not indexed on Google, explicitly state "ULASAN_BRAND_TERBATAS" and report verified buyer sentiment from the broader category/competitors.',
      ]
        .filter(Boolean)
        .join('\n'),
    }),
    invokeGroundedGeneration({
      tool: 'googleSearch',
      totalBudgetMs: 10_500,
      contents: [
        `Perform a factual competitor benchmark on Google for "${brand.brandName}" in "${brand.industryNiche}" (${marketHint}).`,
        competitorSeed.length > 0
          ? `KNOWN COMPETITORS TO CHECK: ${competitorSeed.join(', ')}`
          : 'Identify the top 4-5 real competing brands (including both budget local options AND expensive/imported benchmarks) currently ranking on Google/Shopee/Tokopedia in this exact niche.',
        focusArea ? `SPECIAL FOCUS AREA: ${focusArea}` : '',
        rawBriefSummary ? `RAW CLIENT BRIEF: ${rawBriefSummary}` : '',
        'For each real competitor found (aim for 4–5 brands): summarize their verified price tier/range (if publicly listed, otherwise state "Tidak terpublikasi"), core positioning/style, main strengths, and clearest blind spot/gap that this brand can win.',
        'Report ONLY real brands observed in Google Search results.',
      ]
        .filter(Boolean)
        .join('\n'),
    }),
  ]);

  const seenUrls = new Set<string>();
  const groundingSources: GroundingSource[] = [];
  for (const src of [
    ...keywordSearch.sources,
    ...sentimentSearch.sources,
    ...competitorSearch.sources,
  ]) {
    if (src.uri && !seenUrls.has(src.uri)) {
      seenUrls.add(src.uri);
      groundingSources.push(src);
      if (groundingSources.length >= 12) break;
    }
  }

  const systemInstruction = [
    'You are a Principal Market Intelligence, SEO Search-Intent & Value Proposition Architect (Jalan Pintas Ke-4 + 4 Biaya Kotler + 3 Alat Uji VP).',
    `Write EVERY natural-language field strictly in ${languageLabel(lang)}.`,
    'Synthesize the live Google Search intelligence provided into a sharp, honest, immediately actionable Brand Brain Research Dossier + Full Value Proposition Architecture.',
    'STRICT ANTI-HALLUCINATION & CLIENT VERIFICATION RULES:',
    '- Base keyword clusters, buyer reviews, competitor pricing, and positioning gaps ONLY on the provided Google Search extracts, Raw Client Brief, and Brand Brain context.',
    '- NEVER invent fake star ratings, fake BPOM/Halal/PIRT numbers, fake fermentation/production durations, fake warranties, or fake search volumes.',
    '- Whenever a crucial proof point is NOT yet supplied by the client (e.g., official BPOM/Halal number, exact production duration, shipping guarantee policy, store rating, exact unit size/price), EXPLICITLY flag it with the exact tag `[Wajib Diverifikasi Klien]` in both `clientVerificationChecklist` and `valuePropositionArchitecture.emotionalAndCompliance.itemsToVerifyByClient`!',
    '- NEVER write abstract poetic slogans ("pilihan terbaik, kualitas unggul") — write sharp, measurable, market-grounded Value Propositions.',
    'STRUCTURE GUIDELINES:',
    '- keywordClusters: 4–5 distinct clusters covering Transactional, Commercial, Informational, and Navigational intents, each with 4–6 concrete real search phrases.',
    '- competitorMatrix: 3–5 real competitors (covering budget local vs expensive/import tiers when applicable) with realistic priceTier, corePositioning, strengths, and blindSpotOrGap.',
    '- recommendedContentAngles: 4–5 high-leverage content ideas (Blog SEO, Carousel, Reels/TikTok, Ads/Landing Page) tied directly to discovered search intent & objections.',
    '- valuePropositionArchitecture:',
    '  1) 2–3 distinct `segmentPropositions` (1 Segmen = 1 Kalimat VP: `segmentName`, `targetBuyer`, `jobsToBeDone`, `biggestDoubt`, `vpFormulaSentence`, 3–4 `measurableProofPoints`).',
    '  2) `rationalValue`: set `hasPricingData`, compute explicit `costPerUseSummary` (cost per serving / per day / per use whenever price & volume/lifespan are available, otherwise state formula and tag missing variable with `[Wajib Diverifikasi Klien]`), `comparisonVsCheap`, `comparisonVsExpensive`, and `kotlerFourCosts` (`money`, `time`, `energy`, `risk`).',
    '  3) `emotionalAndCompliance`: bind `emotionalPromise` to concrete `physicalProofBindings` + `ethicsAndComplianceGuardrails` (e.g. ban medical-cure overclaims for F&B/health/herbal/skincare) + `itemsToVerifyByClient`.',
    '  4) `threeTestsCheck`: honest auto-check (`LOLOS | SETENGAH LOLOS | BELUM LOLOS`) for `soWhat`, `canBeDisputed`, and `canCompetitorCopy`.',
    '  5) `fourTouchpoints`: ready-to-copy `bioIgTiktok`, `marketplaceProductTitle`, `photoSlide1To3AndPackaging`, and `whatsappAdminGreetingScript`.',
    '- brandBrainEnrichment: concise, ready-to-save fields tailored to BrandBrain limits (suggestedPainPoints: 4–6 items <=220 chars each; suggestedCompetitors: 3–6 clean brand names; suggestedDoUse: 4–5 messaging rules <=180 chars each; suggestedEnhancedUsp: 1 crisp differentiated paragraph <=450 chars; knowledgeDocTitle <=120 chars; knowledgeDocStory <=1200 chars; knowledgeDocFacts: 5–8 items <=220 chars each; knowledgeDocValues: 3–5 items <=170 chars each; knowledgeDocTaglines: 3 items <=120 chars each).',
  ].join('\n');

  const userPrompt = [
    '=== CURRENT BRAND BRAIN ===',
    formatBrandBrainContext(brand),
    rawBriefSummary ? `\n=== NEW CLIENT RAW BRIEF (USE FOR COST-PER-USE & DIFFERENTIATION) ===\n${rawBriefSummary}` : '',
    focusArea ? `\n=== USER RESEARCH FOCUS ===\n${focusArea}` : '',
    '\n=== LIVE GOOGLE SEARCH #1: KEYWORD CLUSTERS & SEARCH INTENT ===',
    keywordSearch.text || '(No search extract returned)',
    '\n=== LIVE GOOGLE SEARCH #2: BUYER SENTIMENT, REVIEWS & OBJECTIONS ===',
    sentimentSearch.text || '(No search extract returned)',
    '\n=== LIVE GOOGLE SEARCH #3: COMPETITOR BENCHMARK MATRIX ===',
    competitorSearch.text || '(No search extract returned)',
    '\nSynthesize the complete BrandDeepMarketResearchResult JSON (including valuePropositionArchitecture & clientVerificationChecklist) now.',
  ]
    .filter(Boolean)
    .join('\n');

  type RawResearchJson = Omit<BrandDeepMarketResearchResult, 'researchedAt' | 'groundingSources' | 'focusArea'>;
  const raw = await generateStructuredJson<RawResearchJson>({
    agent: 'researcher',
    model: AGENT_MODELS.researcher,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 50_000,
    systemInstruction,
    userPrompt,
    schema: brandDeepMarketResearchSchema,
  });

  const normalizedVpArch = normalizeVpArchitecture(
    raw.valuePropositionArchitecture,
    'new-brand-deep-research'
  );
  const rawChecklist = cleanStringList(raw.clientVerificationChecklist, 8, 220);
  const mergedChecklist = Array.from(
    new Set([
      ...rawChecklist,
      ...(normalizedVpArch?.emotionalAndCompliance.itemsToVerifyByClient ?? []),
    ])
  ).slice(0, 8);

  return {
    researchedAt: new Date().toISOString(),
    focusArea: focusArea || undefined,
    executiveSummary: (raw.executiveSummary ?? '').trim(),
    positioningGapSummary: (raw.positioningGapSummary ?? '').trim(),
    dataCoverageNote: raw.dataCoverageNote?.trim() || undefined,
    keywordClusters: (raw.keywordClusters ?? []).slice(0, 6).map((c) => ({
      clusterName: (c.clusterName ?? '').trim(),
      intent: normalizeResearchIntent(c.intent),
      keywords: (c.keywords ?? []).map((k) => k.trim()).filter(Boolean).slice(0, 8),
      searchDemandSignal: (c.searchDemandSignal ?? '').trim(),
      contentOpportunity: (c.contentOpportunity ?? '').trim(),
    })),
    buyerSentiment: {
      ratingOrTrustSignal: (raw.buyerSentiment?.ratingOrTrustSignal ?? '').trim(),
      topPraises: (raw.buyerSentiment?.topPraises ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 6),
      realObjectionsAndFaqs: (raw.buyerSentiment?.realObjectionsAndFaqs ?? [])
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
      emotionalTriggers: (raw.buyerSentiment?.emotionalTriggers ?? [])
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
    },
    competitorMatrix: (raw.competitorMatrix ?? []).slice(0, 6).map((row) => ({
      name: (row.name ?? '').trim(),
      priceTier: (row.priceTier ?? '').trim(),
      corePositioning: (row.corePositioning ?? '').trim(),
      strengths: (row.strengths ?? '').trim(),
      blindSpotOrGap: (row.blindSpotOrGap ?? '').trim(),
    })),
    recommendedContentAngles: (raw.recommendedContentAngles ?? []).slice(0, 6).map((a) => ({
      title: (a.title ?? '').trim(),
      channel: (a.channel ?? '').trim(),
      targetIntent: (a.targetIntent ?? '').trim(),
      whyItWins: (a.whyItWins ?? '').trim(),
    })),
    brandBrainEnrichment: {
      suggestedPainPoints: (raw.brandBrainEnrichment?.suggestedPainPoints ?? [])
        .map((s) => s.trim().slice(0, 230))
        .filter(Boolean)
        .slice(0, 6),
      suggestedCompetitors: (raw.brandBrainEnrichment?.suggestedCompetitors ?? [])
        .map((s) => s.trim().slice(0, 110))
        .filter(Boolean)
        .slice(0, 8),
      suggestedDoUse: (raw.brandBrainEnrichment?.suggestedDoUse ?? [])
        .map((s) => s.trim().slice(0, 190))
        .filter(Boolean)
        .slice(0, 6),
      suggestedEnhancedUsp: (raw.brandBrainEnrichment?.suggestedEnhancedUsp ?? '').trim().slice(0, 1600),
      knowledgeDocTitle: (
        raw.brandBrainEnrichment?.knowledgeDocTitle ||
        `Riset Google Mendalam · ${brand.brandName}`
      )
        .trim()
        .slice(0, 135),
      knowledgeDocStory: (raw.brandBrainEnrichment?.knowledgeDocStory ?? '').trim().slice(0, 1550),
      knowledgeDocFacts: (raw.brandBrainEnrichment?.knowledgeDocFacts ?? [])
        .map((s) => s.trim().slice(0, 230))
        .filter(Boolean)
        .slice(0, 10),
      knowledgeDocValues: (raw.brandBrainEnrichment?.knowledgeDocValues ?? [])
        .map((s) => s.trim().slice(0, 175))
        .filter(Boolean)
        .slice(0, 8),
      knowledgeDocTaglines: (raw.brandBrainEnrichment?.knowledgeDocTaglines ?? [])
        .map((s) => s.trim().slice(0, 170))
        .filter(Boolean)
        .slice(0, 6),
    },
    valuePropositionArchitecture: normalizedVpArch,
    clientVerificationChecklist: mergedChecklist,
    groundingSources,
  };
}

const POSTER_SEGMENT_LABELS: Record<PosterVisualAuditSegment, string> = {
  auto: 'Otomatis Deteksi dari Poster & Brand Brain',
  retail: 'Retail / Pemakai Harian',
  beginner: 'Pemula / Coba Produk Pertama Kali',
  'gift-corporate': 'Kado / Corporate Gift / Hamper',
  'b2b-wholesale': 'B2B / Grosir / Mitra Usaha / Reseller',
};

export async function runPosterVisualAudit(params: {
  brand: BrandBrain;
  posterImages: Array<{ dataUrl: string; label?: string }>;
  targetSegment?: PosterVisualAuditSegment;
  posterContextNote?: string;
  language: OutputLanguage;
}): Promise<PosterVisualAuditResult> {
  const segment: PosterVisualAuditSegment =
    params.targetSegment && params.targetSegment in POSTER_SEGMENT_LABELS
      ? params.targetSegment
      : 'auto';
  const imageParts = (params.posterImages ?? [])
    .slice(0, 4)
    .map((img, idx) => {
      const parsed = parseInlineImageDataUrl(img.dataUrl);
      if (!parsed) return null;
      return {
        label: img.label?.trim() || `Poster / Slide ${idx + 1}`,
        inlineData: parsed,
      };
    })
    .filter((item): item is { label: string; inlineData: { mimeType: string; data: string } } =>
      Boolean(item)
    );

  if (imageParts.length === 0) {
    throw new GeminiApiError(
      'Minimal 1 gambar poster/slide (PNG, JPG, atau WebP) wajib diunggah untuk diaudit.',
      400,
      false
    );
  }

  const systemInstruction = [
    'You are a Ruthless Conversion Creative Director, Value Proposition Strategist & BPOM/Guardrail Compliance Auditor specializing in Silent Selling Poster Audits.',
    'NEVER give empty design compliments! A poster can score 88/100 on Visual Aesthetics yet only 42/100 on Silent Selling Value Proposition if it wastes the top headline on a brand name/cliché, hides prices, mixes retail + B2B objects, uses generic shield icons instead of official BPOM/Halal numbers, or omits a clear order CTA.',
    formatBrandBrainContext(params.brand),
    '',
    '=== MANDATORY AUDIT FRAMEWORK ===',
    '1. DUAL SEPARATE SCORES (0–100 each):',
    '   - `aestheticsScore`: Lighting, composition, typography hierarchy, color contrast, visual polish.',
    '   - `silentSellingScore`: How fast and persuasively the poster sells the core Value Proposition in the first 3 seconds WITHOUT needing an admin to explain.',
    '2. MISSING BRAND BRAIN GOLD (`missingBrandBrainGold`):',
    '   - Cross-check the poster against the ACTIVE BRAND BRAIN above AND visible product labels in the image! Flag concrete gold differentiators (e.g. USP, price/cost-per-use, BPOM/Halal/PIRT, "Raw & Unpasteurized", "0% air tambahan", "Ukir kilat 1 hari", warranty, WA/marketplace) that exist in Brand Brain or on the bottle/product label yet were FORGOTTEN in the poster headline/layout!',
    '3. AUDIT 5 EXACT PILLARS in `fivePillars` (each with `score` 0–100, `status` strictly `"LOLOS" | "SETENGAH LOLOS" | "BELUM LOLOS"`, `diagnosis`, `fix`):',
    '   (1) `hook3Seconds`: Hook 3 Detik Pertama (Headline & Subheadline) — flag if top real estate only repeats brand name or cliché slogan ("Kualitas Terbaik", "Kebaikan Setiap Tetes") instead of sharp buyer reason.',
    '   (2) `segmentCollision`: Deteksi Tabrakan Segmen (1 Poster = 1 Segmen) — check if visual mixes clashing segments (e.g., household retail bottle + 30L industrial jerrycan in one frame without separation). Set `hasCollision: true` and provide `splitRecommendation` (Retail vs B2B posters) when detected.',
    '   (3) `rationalValueAndPriceAnchoring`: Rational Value, Price Anchoring & Hitung per Pemakaian — check if prices are missing (causing "DM harga" friction), whether there is Price Anchoring, cost-per-use badge (e.g., "~Rp900/gelas", "Hemat 50%"), or Best Value highlight.',
    '   (4) `trustSignalsAndCompliance`: Trust Signals & Kepatuhan Etika (Guardrail/BPOM) — flag abstract claims/icons ("Legalitas Lengkap" with generic shield) -> suggest official BPOM/Halal/PIRT badge + license number, shipping warranty, or visible product label proofs. Check strictly for illegal medical-cure overclaims (set `complianceRisk: true` if any risk exists).',
    '   (5) `ctaAndOrderFriction`: Call-to-Action (CTA) & Kemudahan Order — check if footer/corner gives concrete buying route (Shopee/Tokopedia/written WhatsApp number + QR/website, not just a passive IG handle).',
    '4. 3 ALAT UJI VALUE PROPOSITION (`threeTestsCheck`) with strict verdict `"LOLOS" | "SETENGAH LOLOS" | "BELUM LOLOS"`:',
    '   - `soWhat`: Uji "Lalu Kenapa?" (3-second feed scroll clarity)',
    '   - `canBeDisputed`: Uji "Bisa Dibantah?" (backed by numbers, price, size, official permit, physical proof?)',
    '   - `canCompetitorCopy`: Uji "Bisa Ditiru Pesaing?" (if logo is covered, could a competitor reuse this exact poster?)',
    '5. DESIGNER REVISION KIT WITHOUT RESHOOTING (`designerRevisionKit`):',
    '   - Give 2–3 sharp `headlineOptions`, 1 measurable `subheadlineProof`, `priceAndCostPerUseBadges` per variant, `trustSignalReplacements`, `footerCtaCopy`, and `beforeAfterSummary` (3–5 concise Before -> After rows with `element`, `before`, `after`).',
    '6. SYNCED COPY DRAFT (`syncCopyDraft`):',
    '   - Ready-to-use `captionDraft` (matching revised poster), `whatsappFollowupScript`, and `adsHookAngle`.',
    'ANTI-HALLUCINATION: If official BPOM/Halal numbers or exact prices are missing from both the poster AND Brand Brain, write `[Isi Nomor BPOM/Halal Resmi]` or `[Isi Harga Varian]` — NEVER fabricate fake permit numbers!',
    `Write EVERY output field strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const promptText = [
    `REQUESTED TARGET SEGMENT: ${POSTER_SEGMENT_LABELS[segment]} (${segment})`,
    params.posterContextNote?.trim()
      ? `ADDITIONAL CONTEXT FROM MENTOR / TEAM: ${params.posterContextNote.trim().slice(0, 500)}`
      : '',
    `NUMBER OF POSTER/SLIDE IMAGES TO AUDIT: ${imageParts.length}`,
    '',
    'Inspect every uploaded poster image carefully pixel-by-pixel (headline, small text on product labels, icons, pricing, footer CTA, and visual objects). Return the complete PosterVisualAuditResult JSON now.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const contents: MultimodalContents = {
    parts: [
      ...imageParts.flatMap((part) => [
        { text: `[UPLOADED POSTER IMAGE: ${part.label}]` },
        { inlineData: part.inlineData },
      ]),
      { text: promptText },
    ],
  };

  type RawPosterAudit = Omit<PosterVisualAuditResult, 'auditedAt' | 'analyzedImagesCount'>;
  const raw = await generateStructuredJson<RawPosterAudit>({
    agent: 'analyst',
    model: AGENT_MODELS.analyst,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 48_000,
    systemInstruction,
    contents,
    schema: posterVisualAuditSchema,
  });

  const normalizePillar = (p?: Partial<PosterVisualAuditResult['fivePillars']['hook3Seconds']>) => ({
    score: clampScore(p?.score, 55),
    status: normalizeVpVerdict(p?.status),
    diagnosis: (p?.diagnosis ?? '').trim().slice(0, 360),
    fix: (p?.fix ?? '').trim().slice(0, 360),
  });

  const aestheticsScore = clampScore(raw.aestheticsScore, 70);
  const silentSellingScore = clampScore(raw.silentSellingScore, 50);

  return {
    auditedAt: new Date().toISOString(),
    analyzedImagesCount: imageParts.length,
    targetSegmentLabel: (raw.targetSegmentLabel || POSTER_SEGMENT_LABELS[segment]).trim().slice(0, 120),
    aestheticsScore,
    silentSellingScore,
    executiveVerdict: (raw.executiveVerdict ?? '').trim().slice(0, 520),
    missingBrandBrainGold: cleanStringList(raw.missingBrandBrainGold, 6, 240),
    fivePillars: {
      hook3Seconds: normalizePillar(raw.fivePillars?.hook3Seconds),
      segmentCollision: {
        ...normalizePillar(raw.fivePillars?.segmentCollision),
        hasCollision: Boolean(raw.fivePillars?.segmentCollision?.hasCollision),
        splitRecommendation: (raw.fivePillars?.segmentCollision?.splitRecommendation ?? '')
          .trim()
          .slice(0, 360),
      },
      rationalValueAndPriceAnchoring: normalizePillar(
        raw.fivePillars?.rationalValueAndPriceAnchoring
      ),
      trustSignalsAndCompliance: {
        ...normalizePillar(raw.fivePillars?.trustSignalsAndCompliance),
        complianceRisk: Boolean(raw.fivePillars?.trustSignalsAndCompliance?.complianceRisk),
      },
      ctaAndOrderFriction: normalizePillar(raw.fivePillars?.ctaAndOrderFriction),
    },
    threeTestsCheck: normalizeVpThreeTests(raw.threeTestsCheck),
    designerRevisionKit: {
      headlineOptions: cleanStringList(raw.designerRevisionKit?.headlineOptions, 3, 160),
      subheadlineProof: (raw.designerRevisionKit?.subheadlineProof ?? '').trim().slice(0, 260),
      priceAndCostPerUseBadges: cleanStringList(
        raw.designerRevisionKit?.priceAndCostPerUseBadges,
        5,
        160
      ),
      trustSignalReplacements: cleanStringList(
        raw.designerRevisionKit?.trustSignalReplacements,
        5,
        180
      ),
      footerCtaCopy: (raw.designerRevisionKit?.footerCtaCopy ?? '').trim().slice(0, 240),
      beforeAfterSummary: Array.isArray(raw.designerRevisionKit?.beforeAfterSummary)
        ? raw.designerRevisionKit.beforeAfterSummary.slice(0, 5).map((row) => ({
            element: (row?.element ?? '').trim().slice(0, 100),
            before: (row?.before ?? '').trim().slice(0, 240),
            after: (row?.after ?? '').trim().slice(0, 260),
          }))
        : [],
    },
    syncCopyDraft: {
      captionDraft: (raw.syncCopyDraft?.captionDraft ?? '').trim().slice(0, 1400),
      whatsappFollowupScript: (raw.syncCopyDraft?.whatsappFollowupScript ?? '')
        .trim()
        .slice(0, 700),
      adsHookAngle: (raw.syncCopyDraft?.adsHookAngle ?? '').trim().slice(0, 420),
    },
  };
}

function normalizeCarouselQcVerdict(raw?: string, overallScore?: number): CarouselQcVerdict {
  const upper = (raw ?? '').trim().toUpperCase();
  if (upper === 'SIAP UPLOAD' || upper.includes('SIAP')) return 'SIAP UPLOAD';
  if (upper === 'PERLU PERBAIKAN' || upper.includes('PERBAIKAN') || upper.includes('GAGAL')) {
    return 'PERLU PERBAIKAN';
  }
  if (upper === 'REVISI RINGAN' || upper.includes('RINGAN') || upper.includes('REVISI')) {
    return 'REVISI RINGAN';
  }
  const score = typeof overallScore === 'number' ? overallScore : 75;
  if (score >= 85) return 'SIAP UPLOAD';
  if (score >= 65) return 'REVISI RINGAN';
  return 'PERLU PERBAIKAN';
}

function normalizeCarouselQcCategory(raw?: string): CarouselQcIssueCategory {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'typo' || v.includes('typo') || v.includes('ejaan') || v.includes('bahasa')) return 'typo';
  if (v === 'image-match' || v.includes('image') || v.includes('gambar') || v.includes('foto')) {
    return 'image-match';
  }
  if (v === 'contrast-safezone' || v.includes('contrast') || v.includes('kontras') || v.includes('safe')) {
    return 'contrast-safezone';
  }
  if (v === 'flow-brand' || v.includes('flow') || v.includes('alur') || v.includes('brand')) {
    return 'flow-brand';
  }
  return 'composition';
}

function normalizeCarouselQcSeverity(raw?: string): CarouselQcIssueSeverity {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'high' || v === 'tinggi' || v === 'kritis') return 'high';
  if (v === 'low' || v === 'rendah' || v === 'minor') return 'low';
  return 'medium';
}

interface MetaAiQcEndpointConfig {
  providerName: 'Groq' | 'OpenRouter';
  url: string;
  apiKey: string;
  model: string;
  maxImagesPerRequest: number;
  label: string;
}

function resolveMetaAiQcEndpoint(): MetaAiQcEndpointConfig | null {
  const groqKey = (process.env.GROQ_API_KEY ?? '').trim();
  if (groqKey) {
    const model = (process.env.META_AI_QC_MODEL ?? '').trim() || 'qwen/qwen3.8-27b';
    return {
      providerName: 'Groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model,
      maxImagesPerRequest: 5,
      label: 'Meta / Groq Vision',
    };
  }

  const openRouterKey = (process.env.OPENROUTER_API_KEY ?? '').trim();
  if (openRouterKey) {
    const model = (process.env.META_AI_QC_MODEL ?? '').trim() || 'meta-llama/llama-4-scout:free';
    return {
      providerName: 'OpenRouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: openRouterKey,
      model,
      maxImagesPerRequest: 5,
      label: 'Meta AI (OpenRouter)',
    };
  }

  return null;
}

function extractJsonObjectFromText(rawText: string): Record<string, unknown> {
  const cleaned = stripReasoningThinkTags(rawText)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('Respons Meta AI bukan JSON yang valid.');
  }
}

async function callMetaAiVisionBatch(params: {
  endpoint: MetaAiQcEndpointConfig;
  systemInstruction: string;
  promptText: string;
  batchSlides: Array<{
    slideNumber: number;
    role: 'cover' | 'content' | 'cta';
    imageDataUrl: string;
  }>;
  totalSlides: number;
}): Promise<{ parsed: Partial<CarouselQcReviewResult>; label: string }> {
  const jsonContractHint = [
    '',
    'STRICT JSON OUTPUT FORMAT (return ONLY valid JSON object, no markdown fences):',
    '{"verdict":"SIAP UPLOAD|REVISI RINGAN|PERLU PERBAIKAN","overallScore":0-100,"scores":{"typoAndLanguage":0-100,"imageRelevance":0-100,"compositionAndBalance":0-100,"flowAndBrandConsistency":0-100},"executiveSummary":"string","crossSlideFindings":["string"],"readyToScheduleChecklist":["string"],"slides":[{"slideNumber":1,"status":"AMAN|PERLU REVISI","score":0-100,"summary":"string","issues":[{"category":"typo|image-match|composition|contrast-safezone|flow-brand","severity":"high|medium|low","title":"string","detail":"string","fixAction":"string"}],"suggestedTextFix":{"kicker":"","headline":"","subheadline":"","body":""}}]}',
  ].join('\n');

  const combinedInstructionAndPrompt = [
    params.systemInstruction,
    jsonContractHint,
    '',
    '---',
    '',
    params.promptText,
  ].join('\n');

  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }
  > = [
    {
      type: 'text',
      text: combinedInstructionAndPrompt,
    },
  ];

  for (const s of params.batchSlides) {
    userContent.push({
      type: 'text',
      text: `[RENDERED VISUAL SLIDE ${s.slideNumber}/${params.totalSlides} · role=${s.role}]`,
    });
    userContent.push({
      type: 'image_url',
      image_url: { url: s.imageDataUrl },
    });
  }

  if (params.endpoint.providerName === 'Groq') {
    const groqResult = await callGroqVisionWithAutoFallback({
      apiKey: params.endpoint.apiKey,
      messages: [
        {
          role: 'user',
          content: userContent,
        },
      ],
      temperature: 0.2,
      maxCompletionTokens: 3200,
      jsonObjectMode: true,
      timeoutMs: 32_000,
      preferredModel: (process.env.META_AI_QC_MODEL ?? '').trim() || undefined,
    });
    return {
      parsed: extractJsonObjectFromText(groqResult.content) as Partial<CarouselQcReviewResult>,
      label: groqResult.label,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32_000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.endpoint.apiKey}`,
      'HTTP-Referer': (process.env.APP_URL || 'https://marketeam.app').trim(),
      'X-Title': 'MARKETEAM Carousel QC',
    };

    const requestBody: Record<string, unknown> = {
      model: params.endpoint.model,
      temperature: 0.2,
      max_tokens: 2400,
      messages: [
        {
          role: 'user',
          content: userContent,
        },
      ],
    };

    const resp = await fetch(params.endpoint.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      throw new Error(
        `HTTP ${resp.status}${errBody ? `: ${errBody.slice(0, 160)}` : ''}`
      );
    }

    const json = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('Meta AI mengembalikan respons kosong.');
    }
    return {
      parsed: extractJsonObjectFromText(content) as Partial<CarouselQcReviewResult>,
      label: params.endpoint.label,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function runCarouselQcReview(params: {
  brand: BrandBrain;
  slides: CarouselQcReviewSlideInput[];
  aspectRatio?: string;
  contentTitle?: string;
  captionText?: string;
  reviewer?: CarouselQcReviewerProvider;
  language: OutputLanguage;
}): Promise<CarouselQcReviewResult> {
  const requestedReviewer: CarouselQcReviewerProvider =
    params.reviewer === 'meta-ai' ? 'meta-ai' : 'gemini';

  const preparedSlides = (params.slides ?? [])
    .slice(0, 10)
    .map((slide, idx) => {
      const parsed = parseInlineImageDataUrl(slide.imageDataUrl);
      if (!parsed) return null;
      return {
        slideNumber: Number.isFinite(slide.slideNumber) ? slide.slideNumber : idx + 1,
        role: slide.role,
        photoLayout: (slide.photoLayout ?? '').trim().slice(0, 40),
        kicker: (slide.kicker ?? '').trim().slice(0, 120),
        headline: (slide.headline ?? '').trim().slice(0, 280),
        subheadline: (slide.subheadline ?? '').trim().slice(0, 280),
        body: (slide.body ?? '').trim().slice(0, 750),
        hasPhoto: Boolean(slide.hasPhoto),
        imageDataUrl: slide.imageDataUrl,
        inlineData: parsed,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  if (preparedSlides.length === 0) {
    throw new GeminiApiError(
      'Minimal 1 slide carousel bergambar wajib tersedia untuk dilakukan Review QC.',
      400,
      false
    );
  }

  const avoidWordsList = Array.isArray(params.brand.toneOfVoice?.avoidWords)
    ? params.brand.toneOfVoice.avoidWords.filter(Boolean).slice(0, 20)
    : [];

  const compactBrandSummary = [
    `Brand: ${(params.brand.brandName || '').trim().slice(0, 80)}`,
    params.brand.industryNiche?.trim()
      ? `Niche: ${params.brand.industryNiche.trim().slice(0, 120)}`
      : '',
    params.brand.usp?.trim() ? `USP: ${params.brand.usp.trim().slice(0, 180)}` : '',
    params.brand.toneOfVoice?.style?.trim()
      ? `Tone: ${params.brand.toneOfVoice.style.trim().slice(0, 120)}`
      : '',
    avoidWordsList.length > 0 ? `Avoid words: ${avoidWordsList.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const systemInstruction = [
    'You are a Senior Social Media QC Editor & Art Director reviewing a finished Carousel right BEFORE upload.',
    'You receive BOTH the rendered slide images AND exact raw text fields (kicker, headline, subheadline, body).',
    '',
    '5 MANDATORY PRE-PUBLISH SOP CHECKS:',
    '1. CEK ISI (category: "flow-brand"):',
    '   - Hook (Slide 1) connects logically to the body slides and slide sequence flows clearly.',
    '   - Numeric/statistical claims MUST cite a credible source (flag unsourced numbers/stats).',
    '   - Brand name spelling is exact and zero Brand Brain Avoid words appear.',
    '   - PRIVACY (HIGH SEVERITY): Flag ANY real customer data visible in text or images (real full name, phone/WA number, address, uncensored chat screenshot).',
    '2. CEK TEKS (category: "typo" or "composition"):',
    '   - Catch ALL typos, missing spaces, attached punctuation (tanda baca nempel), doubled words, or cut-off/truncated text.',
    '   - Check text density: ideally max 5-6 lines per slide and readable on small mobile screens.',
    '   - Check sequential numbering consistency across slides (e.g., POIN 01, 02, 03 — flag skipped, duplicated, or inconsistent numbering). NOTE: The small top-right slide counter badge (01/05, 02/05, etc.) is auto-generated by the template — do NOT misread or flag that counter badge as a typo.',
    '   - In suggestedTextFix, ONLY fill fields that genuinely need fixing; ALWAYS return "" for already-clean fields.',
    '3. CEK DESAIN (category: "image-match", "composition", or "contrast-safezone"):',
    '   - Model face and brand logo MUST NOT be covered or overlapped by text.',
    '   - Photo/visual must fit the slide message (no off-topic or repetitive photos).',
    '   - Template style must stay consistent across slides; flag awkward >50% empty whitespace or poor text-over-photo contrast.',
    '4. CEK CTA (category: "flow-brand" or "image-match"):',
    '   - Final slide must have ONLY 1 clear CTA (flag multiple competing CTAs).',
    '   - If lead-gen/educational post, check whether a clear comment keyword CTA exists (e.g., "Ketik BALAS / PERCAYA / HARGA" or relevant trigger word).',
    '   - Check whether the final CTA slide includes a model/visual photo (note if plain text-only without visual).',
    '5. CEK TEKNIS & CAPTION (category: "flow-brand"):',
    '   - Check that the draft caption matches the carousel slide content and promise.',
    '',
    'VERDICT & CONCISENESS RULES:',
    '- "SIAP UPLOAD": overallScore >= 85 AND zero high-severity issues.',
    '- "REVISI RINGAN": overallScore 65-84 OR minor polish recommended.',
    '- "PERLU PERBAIKAN": overallScore < 65 OR any high-severity issue (glaring typo, leaked customer data, face/logo blocked by text, unreadable contrast).',
    '- Keep output sharp and compact: for clean "AMAN" slides, return issues: [] and a 1-sentence summary (<= 15 words). Only list genuine actionable issues (max 3 per slide).',
    '- Return one review entry for EVERY slide (1..N) in ascending slideNumber order.',
    '',
    `BRAND CONTEXT: ${compactBrandSummary}`,
    `Write EVERY human-readable field strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const slideSummaryBlock = preparedSlides
    .map((s) =>
      [
        `#S${s.slideNumber} (${s.role}, ${s.photoLayout || 'default'}, photo:${s.hasPhoto ? 'Y' : 'N'})`,
        s.kicker ? `K: ${s.kicker}` : '',
        s.headline ? `H: ${s.headline}` : '',
        s.subheadline ? `Sub: ${s.subheadline}` : '',
        s.body ? `B: ${s.body}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n\n');

  const promptText = [
    `CAROUSEL: ${preparedSlides.length} slides | Ratio: ${(params.aspectRatio || '4:5').trim().slice(0, 16)}${params.contentTitle?.trim() ? ` | Title: ${params.contentTitle.trim().slice(0, 120)}` : ''}`,
    params.captionText?.trim() ? `Draft Caption: ${params.captionText.trim().slice(0, 600)}` : '',
    '',
    'RAW TEXT PER SLIDE:',
    slideSummaryBlock,
    '',
    'Inspect every rendered slide image + raw text against all 5 SOP checks and return the CarouselQcReviewResult JSON.',
  ]
    .filter(Boolean)
    .join('\n');

  let raw: Partial<CarouselQcReviewResult> | null = null;
  let reviewerUsed: CarouselQcReviewerProvider = 'gemini';
  let reviewerLabel = 'Gemini';
  let fallbackNotice: string | undefined;

  if (requestedReviewer === 'meta-ai') {
    const metaEndpoint = resolveMetaAiQcEndpoint();
    if (!metaEndpoint) {
      fallbackNotice =
        'Kunci API Meta AI (GROQ_API_KEY gratis dari console.groq.com/keys) belum dipasang di server, sehingga review otomatis dijalankan menggunakan Gemini.';
    } else {
      try {
        let activeLabel = metaEndpoint.label;
        if (preparedSlides.length <= metaEndpoint.maxImagesPerRequest) {
          const singleRes = await callMetaAiVisionBatch({
            endpoint: metaEndpoint,
            systemInstruction,
            promptText,
            batchSlides: preparedSlides,
            totalSlides: preparedSlides.length,
          });
          raw = singleRes.parsed;
          activeLabel = singleRes.label;
        } else {
          // Split into 2 parallel batches (Slides 1..5 and Slides 6..N) to respect Groq's 5-image vision cap
          const batch1Slides = preparedSlides.slice(0, metaEndpoint.maxImagesPerRequest);
          const batch2Slides = preparedSlides.slice(metaEndpoint.maxImagesPerRequest);
          const [batchRes1, batchRes2] = await Promise.all([
            callMetaAiVisionBatch({
              endpoint: metaEndpoint,
              systemInstruction,
              promptText: `${promptText}\n\nNOTE: Focus your visual inspection and slides[] entries on Slides ${batch1Slides[0].slideNumber}–${batch1Slides[batch1Slides.length - 1].slideNumber} (whose images are attached).`,
              batchSlides: batch1Slides,
              totalSlides: preparedSlides.length,
            }),
            callMetaAiVisionBatch({
              endpoint: metaEndpoint,
              systemInstruction,
              promptText: `${promptText}\n\nNOTE: Focus your visual inspection and slides[] entries on Slides ${batch2Slides[0].slideNumber}–${batch2Slides[batch2Slides.length - 1].slideNumber} (whose images are attached).`,
              batchSlides: batch2Slides,
              totalSlides: preparedSlides.length,
            }),
          ]);
          const res1 = batchRes1.parsed;
          const res2 = batchRes2.parsed;
          activeLabel = batchRes1.label || batchRes2.label || metaEndpoint.label;

          const avg = (a?: number, b?: number, fallback = 80) => {
            const validA = typeof a === 'number' && Number.isFinite(a);
            const validB = typeof b === 'number' && Number.isFinite(b);
            if (validA && validB) return Math.round(((a as number) + (b as number)) / 2);
            if (validA) return Math.round(a as number);
            if (validB) return Math.round(b as number);
            return fallback;
          };

          raw = {
            verdict:
              res1.verdict === 'PERLU PERBAIKAN' || res2.verdict === 'PERLU PERBAIKAN'
                ? 'PERLU PERBAIKAN'
                : res1.verdict === 'REVISI RINGAN' || res2.verdict === 'REVISI RINGAN'
                ? 'REVISI RINGAN'
                : res1.verdict || res2.verdict,
            overallScore: avg(res1.overallScore, res2.overallScore, 80),
            scores: {
              typoAndLanguage: avg(res1.scores?.typoAndLanguage, res2.scores?.typoAndLanguage, 82),
              imageRelevance: avg(res1.scores?.imageRelevance, res2.scores?.imageRelevance, 80),
              compositionAndBalance: avg(
                res1.scores?.compositionAndBalance,
                res2.scores?.compositionAndBalance,
                80
              ),
              flowAndBrandConsistency: avg(
                res1.scores?.flowAndBrandConsistency,
                res2.scores?.flowAndBrandConsistency,
                82
              ),
            },
            executiveSummary: [res1.executiveSummary, res2.executiveSummary]
              .map((s) => (s ?? '').trim())
              .filter(Boolean)
              .join(' ')
              .slice(0, 520),
            crossSlideFindings: [
              ...(Array.isArray(res1.crossSlideFindings) ? res1.crossSlideFindings : []),
              ...(Array.isArray(res2.crossSlideFindings) ? res2.crossSlideFindings : []),
            ],
            readyToScheduleChecklist: [
              ...(Array.isArray(res1.readyToScheduleChecklist)
                ? res1.readyToScheduleChecklist
                : []),
              ...(Array.isArray(res2.readyToScheduleChecklist)
                ? res2.readyToScheduleChecklist
                : []),
            ],
            slides: [
              ...(Array.isArray(res1.slides) ? res1.slides : []),
              ...(Array.isArray(res2.slides) ? res2.slides : []),
            ],
          };
        }

        reviewerUsed = 'meta-ai';
        reviewerLabel = activeLabel;
      } catch (metaErr) {
        const rawMsg = metaErr instanceof Error ? metaErr.message : 'gangguan sementara';
        const statusMatch = rawMsg.match(/HTTP\s+(\d{3})/i);
        const statusCode = statusMatch ? statusMatch[1] : '';
        console.warn(`[CarouselQC] Meta AI fallback ke Gemini: ${rawMsg.slice(0, 180)}`);
        if (statusCode === '401' || statusCode === '403') {
          fallbackNotice = `Kunci API Meta/Groq (${metaEndpoint.providerName} HTTP ${statusCode}) tidak valid atau belum memiliki akses model vision, sehingga review otomatis dialihkan ke Gemini.`;
        } else if (statusCode === '429') {
          fallbackNotice = `Kuota gratis Meta/Groq (${metaEndpoint.providerName} HTTP 429) sedang penuh sementara, sehingga review otomatis dialihkan ke Gemini.`;
        } else if (statusCode === '404') {
          fallbackNotice = `Model vision aktif tidak ditemukan di akun ${metaEndpoint.providerName} (HTTP 404), sehingga review otomatis dialihkan ke Gemini agar tidak gagal.`;
        } else {
          fallbackNotice = `Meta/Groq (${metaEndpoint.providerName}${statusCode ? ` HTTP ${statusCode}` : ''}) sedang tidak tersedia sementara, sehingga review otomatis dialihkan ke Gemini agar tidak gagal.`;
        }
        raw = null;
      }
    }
  }

  if (!raw) {
    const contents: MultimodalContents = {
      parts: [
        ...preparedSlides.flatMap((s) => [
          { text: `[RENDERED VISUAL SLIDE ${s.slideNumber}/${preparedSlides.length} · role=${s.role}]` },
          { inlineData: s.inlineData },
        ]),
        { text: promptText },
      ],
    };

    raw = await generateStructuredJson<CarouselQcReviewResult>({
      agent: 'analyst',
      model: AGENT_MODELS.analyst,
      thinkingLevelOverride: ThinkingLevel.LOW,
      primaryTimeoutMs: 36_000,
      fallbackTimeoutMs: 24_000,
      totalBudgetMs: 60_000,
      systemInstruction,
      contents,
      schema: carouselQcReviewSchema,
    });
    reviewerUsed = 'gemini';
    reviewerLabel = 'Gemini';
  }

  const rawSlidesMap = new Map<number, Partial<CarouselQcSlideReview>>();
  if (Array.isArray(raw.slides)) {
    for (const s of raw.slides) {
      if (typeof s?.slideNumber === 'number' && Number.isFinite(s.slideNumber)) {
        rawSlidesMap.set(Math.round(s.slideNumber), s);
      }
    }
  }

  const normalizedSlides: CarouselQcSlideReview[] = preparedSlides.map((orig) => {
    const found = rawSlidesMap.get(orig.slideNumber);
    const issues: CarouselQcIssue[] = Array.isArray(found?.issues)
      ? found.issues
          .slice(0, 6)
          .map((issue) => ({
            category: normalizeCarouselQcCategory(issue?.category),
            severity: normalizeCarouselQcSeverity(issue?.severity),
            title: (issue?.title ?? '').trim().slice(0, 120),
            detail: (issue?.detail ?? '').trim().slice(0, 320),
            fixAction: (issue?.fixAction ?? '').trim().slice(0, 260),
          }))
          .filter((i) => i.title.length > 0 || i.detail.length > 0)
      : [];

    const rawFix = found?.suggestedTextFix;
    const cleanFixField = (candidate: string | undefined, original: string, maxLen: number) => {
      const next = (candidate ?? '').trim().slice(0, maxLen);
      if (!next || next === original.trim()) return undefined;
      return next;
    };

    const suggestedTextFix = {
      ...(cleanFixField(rawFix?.kicker, orig.kicker, 120)
        ? { kicker: cleanFixField(rawFix?.kicker, orig.kicker, 120) }
        : {}),
      ...(cleanFixField(rawFix?.headline, orig.headline, 280)
        ? { headline: cleanFixField(rawFix?.headline, orig.headline, 280) }
        : {}),
      ...(cleanFixField(rawFix?.subheadline, orig.subheadline, 280)
        ? { subheadline: cleanFixField(rawFix?.subheadline, orig.subheadline, 280) }
        : {}),
      ...(cleanFixField(rawFix?.body, orig.body, 750)
        ? { body: cleanFixField(rawFix?.body, orig.body, 750) }
        : {}),
    };

    const hasHighOrMedium = issues.some((i) => i.severity === 'high' || i.severity === 'medium');
    const hasFix = Object.keys(suggestedTextFix).length > 0;
    const rawStatus = (found?.status ?? '').trim().toUpperCase();
    const status: 'AMAN' | 'PERLU REVISI' =
      rawStatus === 'PERLU REVISI' || hasHighOrMedium || hasFix ? 'PERLU REVISI' : 'AMAN';

    return {
      slideNumber: orig.slideNumber,
      status,
      score: clampScore(found?.score, status === 'AMAN' ? 90 : 72),
      summary:
        (found?.summary ?? '').trim().slice(0, 240) ||
        (status === 'AMAN'
          ? 'Teks, gambar, dan komposisi slide ini sudah rapi dan siap tayang.'
          : 'Ada beberapa detail teks atau visual yang disarankan dicek sebelum upload.'),
      issues,
      suggestedTextFix,
    };
  });

  const scores = {
    typoAndLanguage: clampScore(raw.scores?.typoAndLanguage, 82),
    imageRelevance: clampScore(raw.scores?.imageRelevance, 80),
    compositionAndBalance: clampScore(raw.scores?.compositionAndBalance, 80),
    flowAndBrandConsistency: clampScore(raw.scores?.flowAndBrandConsistency, 82),
  };

  const avgScore = Math.round(
    (scores.typoAndLanguage +
      scores.imageRelevance +
      scores.compositionAndBalance +
      scores.flowAndBrandConsistency) /
      4
  );
  const overallScore = clampScore(raw.overallScore, avgScore);
  const anyHighSeverity = normalizedSlides.some((s) =>
    s.issues.some((i) => i.severity === 'high')
  );
  let verdict = normalizeCarouselQcVerdict(raw.verdict, overallScore);
  if (anyHighSeverity && verdict === 'SIAP UPLOAD') {
    verdict = 'PERLU PERBAIKAN';
  }

  return {
    verdict,
    overallScore,
    scores,
    executiveSummary:
      (raw.executiveSummary ?? '').trim().slice(0, 520) ||
      'Review QC selesai. Periksa detail tiap slide di bawah sebelum menjadwalkan upload.',
    crossSlideFindings: cleanStringList(raw.crossSlideFindings, 6, 260),
    readyToScheduleChecklist: cleanStringList(raw.readyToScheduleChecklist, 5, 220),
    slides: normalizedSlides,
    reviewerRequested: requestedReviewer,
    reviewerUsed,
    reviewerLabel,
    ...(fallbackNotice ? { fallbackNotice } : {}),
  };
}

export async function runAdsFromAnalysis(params: {
  brand: BrandBrain;
  metrics: CampaignMetricsInput;
  analysis: CampaignAnalysisOutput;
  focusedAbTest?: AbTestRecommendation;
  language: OutputLanguage;
}): Promise<PerformanceAdsOutput> {
  const systemInstruction = buildSystemInstruction('ads', params.brand, params.language);
  const userPrompt = [
    'CLOSED-LOOP OPTIMIZATION TASK: Generate Challenger Meta Ads & Google Ads variations directly engineered to fix the diagnosed campaign bottlenecks.',
    '',
    `UNDERPERFORMING CAMPAIGN: ${params.metrics.campaignTitle} (${params.metrics.channel})`,
    `OBSERVED METRICS: CTR=${params.metrics.ctr}%, CPC=${params.metrics.cpc} ${params.metrics.currency}, ROAS=${params.metrics.roas}x, ER=${params.metrics.engagementRate}%, CVR=${params.metrics.conversionRate}%`,
    `DIAGNOSED BOTTLENECKS:\n${JSON.stringify(params.analysis.bottlenecks, null, 2)}`,
    params.focusedAbTest
      ? `PRIORITY A/B TEST TO IMPLEMENT (BUILD VARIANT B CHALLENGERS AROUND THIS EXACT HYPOTHESIS):\n${JSON.stringify(params.focusedAbTest, null, 2)}`
      : `ALL A/B TEST RECOMMENDATIONS:\n${JSON.stringify(params.analysis.abTests, null, 2)}`,
    '',
    'Deliver 3 distinct Meta Ads Challenger variations (AIDA/PAS) with high thumb-stop 3-second visual hooks and 2 Google Search Ads variations explicitly resolving the bottlenecks above.',
  ].join('\n\n');

  return generateStructuredJson<PerformanceAdsOutput>({
    agent: 'ads',
    model: AGENT_MODELS.ads,
    systemInstruction,
    userPrompt,
    schema: AGENT_RESPONSE_SCHEMAS.ads,
  });
}

export async function runGuardrailAudit(params: {
  brand: BrandBrain;
  title: string;
  channel: string;
  body: string;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<GuardrailCheckOutput> {
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const systemInstruction = [
    'You are a Brand Compliance & Paid Ad Policy Guardrail Auditor (Meta Ads Policy, Google Ads Policy, Indonesian BPOM/consumer claim ethics, and Brand Voice enforcement).',
    formatBrandBrainContext(params.brand),
    algorithmRulesBlock,
    '',
    'AUDIT CRITERIA:',
    '1. Taboo Words: Flag ANY appearance or close synonym of the Brand Brain Forbidden/Taboo Words.',
    '2. Ad Policy Risk: Flag exaggerated guarantees ("100% pasti", "sembuh seketika"), before-after unrealistic claims, personal-attribute callouts that violate Meta Ads Policy, or misleading urgency.',
    personalMode
      ? '3. Personal Brand Authenticity: Flag stiff corporate phrasing ("kami hadirkan", "solusi terbaik kami") or pushy hard-selling hype that breaks first-person founder storytelling authenticity; ensure safeRewrite reads naturally in the configured first-person pronoun.'
      : communityMode
        ? '3. Community / Organization Authenticity: Flag pushy commercial hard-selling ("beli sekarang", "diskon terbatas", retail promo tone) that clashes with a collaborative community/organization voice; ensure safeRewrite sounds warm, inclusive, and participation-oriented.'
        : '3. Brand Voice & Clarity: Ensure tone strictly matches Brand Brain style and guidelines.',
    '4. Verdict: "Pass" if zero High/Medium issues, "Warning" if Medium/Low issues exist, "Fail" if any Forbidden Word or High Ad Policy violation exists.',
    '5. Always provide a complete, natural, persuasive safeRewrite preserving the conversion power while resolving every single flagged issue and aligning with any Active Workspace Algorithm Rules.',
    `Write all explanations and safeRewrite in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    `CHANNEL: ${params.channel}`,
    `ASSET TITLE: ${params.title}`,
    'ASSET BODY TO AUDIT:',
    params.body,
  ].join('\n\n');

  return generateStructuredJson<GuardrailCheckOutput>({
    agent: 'analyst',
    model: AGENT_MODELS.analyst,
    systemInstruction,
    userPrompt,
    schema: guardrailCheckSchema,
  });
}

function buildCalendarDateSequence(startDate: string, totalSlots: number): Array<{ dayNumber: number; weekNumber: number; scheduledDate: string }> {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
    ? new Date(`${startDate}T00:00:00Z`)
    : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const stepDays = totalSlots >= 28 ? 1 : totalSlots >= 15 ? 2 : 2;
  const rows: Array<{ dayNumber: number; weekNumber: number; scheduledDate: string }> = [];

  for (let i = 0; i < totalSlots; i++) {
    const offset = Math.min(i * stepDays, 29);
    const d = new Date(safeBase.getTime() + offset * 86_400_000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const dayNumber = offset + 1;
    const weekNumber = Math.min(4, Math.floor(offset / 7) + 1);
    rows.push({
      dayNumber,
      weekNumber,
      scheduledDate: `${yyyy}-${mm}-${dd}`,
    });
  }
  return rows;
}

function assignCalendarPillars(totalSlots: number, personalMode: boolean): string[] {
  const pattern = personalMode
    ? [
        'Awareness',
        'Engagement',
        'Awareness',
        'Social Proof',
        'Engagement',
        'Awareness',
        'Engagement',
        'Social Proof',
        'Awareness',
        'Conversion',
      ]
    : [
        'Awareness',
        'Engagement',
        'Social Proof',
        'Conversion',
        'Awareness',
        'Engagement',
        'Conversion',
        'Social Proof',
        'Awareness',
        'Conversion',
      ];
  return Array.from({ length: totalSlots }, (_, idx) => pattern[idx % pattern.length]);
}

function splitIntoBalancedChunks<T>(items: T[], maxChunkSize: number): T[][] {
  if (items.length <= maxChunkSize) return [items];
  const chunkCount = Math.ceil(items.length / maxChunkSize);
  const baseSize = Math.floor(items.length / chunkCount);
  const remainder = items.length % chunkCount;
  const chunks: T[][] = [];
  let cursor = 0;
  for (let i = 0; i < chunkCount; i++) {
    const size = baseSize + (i < remainder ? 1 : 0);
    chunks.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
}

export async function runContentCalendarGenerator(params: {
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
  activeAlgorithmRules?: string[];
}): Promise<ContentCalendarOutput> {
  const safeSlots = Math.max(8, Math.min(30, Math.round(params.totalSlots || 15)));
  const safeChannels =
    params.channels.length > 0 ? params.channels.slice(0, 6) : ['Instagram', 'TikTok', 'Email'];
  const datePlan = buildCalendarDateSequence(params.startDate, safeSlots);
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const pillarPlan = assignCalendarPillars(safeSlots, personalMode || communityMode);

  const evidencePack = await buildContentEvidencePack({
    brand: params.brand,
    topic: params.monthTheme,
    referenceUrls: params.referenceUrls,
    includeDataComparison: params.includeDataComparison,
    evidenceAngle: params.evidenceAngle,
    marketRegion: params.marketRegion,
    language: params.language,
  });
  const evidencePromptBlock = formatEvidencePackForPrompt(evidencePack);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);

  const enrichedPlan = datePlan.map((row, idx) => ({
    ...row,
    pillar: pillarPlan[idx],
    suggestedChannel: safeChannels[idx % safeChannels.length],
  }));

  const systemInstruction = [
    personalMode
      ? 'You are a Senior Personal Brand Content Director orchestrating a 30-day authentic Founder / Creator multi-channel content calendar.'
      : communityMode
        ? 'You are a Senior Community & Ecosystem Content Director orchestrating a 30-day collaborative Organization / Community multi-channel content calendar.'
        : 'You are a Senior Social Media & Content Calendar Director orchestrating a 30-day autonomous multi-channel marketing calendar.',
    formatBrandBrainContext(params.brand),
    algorithmRulesBlock,
    '',
    'CALENDAR RULES:',
    personalMode
      ? '1. Follow the assigned pillar for each slot with authentic Personal Brand framing: Awareness (Behind-the-Scenes & Field Stories), Engagement (Candid Industry Opinions & Practical Tips), Social Proof (Founder Journey, Client Wins & Community Collaborations), and Conversion (Subtle Soft-Mention / Invitation to collaborate or explore affiliated work).'
      : communityMode
        ? '1. Follow the assigned pillar for each slot with Community / Organization framing: Awareness (Program Highlights, Local Ecosystem News & Public Education), Engagement (Member Discussion, Polls, Local Pride & Collaborative Q&A), Social Proof (Member Spotlights, Event Recaps, Partner Synergy & Real Impact Stories), and Conversion (Event Registration, Open Call, Collaboration Invitation, or Membership Onboarding — ZERO hard-selling retail promos).'
        : '1. Follow the assigned pillar for each slot cleanly across Awareness, Engagement, Social Proof, and Conversion.',
    personalMode
      ? '2. Specify human-first formats (e.g., Candid BTS Photo + Story Caption, Talking-Head Reels 30s, Minimalist Carousel 5 Slide, LinkedIn Founder Reflection). Prefer real candid photos/video cues over salesy promo posters.'
      : communityMode
        ? '2. Specify community-first formats (e.g., Event Recap Carousel 6 Slide, Member Spotlight Photo, Reels Liputan Kegiatan 30s, Undangan Agenda/Workshop, Info Ekosistem). Prefer documentary & collaborative visuals over commercial ads.'
        : '2. Specify concrete formats per channel (e.g., Reels 30s, Carousel 6 Slide, TikTok Storytime, Broadcast Email, SEO Blog Teaser).',
    '3. Every slot must have a sharp, non-generic hook, a ready-to-publish captionBody (crisp 2-3 punchy paragraphs, ~60-100 words, zero fluff), a clear CTA, and a practical visualCue.',
    '4. Strictly obey all Brand Brain tone rules and NEVER use any Forbidden / Taboo words.',
    `5. Write all natural-language fields in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  // Split 12-30 slot calendars into 3-4 parallel batches so generation finishes rapidly without hitting rate limits or timeouts
  const maxChunkSize = safeSlots <= 18 ? 5 : 8;
  const chunks = splitIntoBalancedChunks(enrichedPlan, maxChunkSize);
  const phaseGuidance = [
    'Phase focus: Strong opening, behind-the-scenes authenticity, foundational pain points & curiosity hooks.',
    'Phase focus: Deeper practical education, candid viewpoints, audience interaction & relatable stories.',
    'Phase focus: Social proof, real project walkthroughs, client/community lessons & authority building.',
    'Phase focus: Objection handling, transformation recap & crisp invitation / conversion call.',
  ];

  const chunkResults = await runWithBoundedConcurrency(
    chunks.map((chunk, chunkIndex) => () => {
      const phaseNote =
        chunks.length === 1
          ? 'Cover the full 4-week narrative arc from awareness to conversion.'
          : `BATCH ${chunkIndex + 1} OF ${chunks.length} — ${phaseGuidance[Math.min(chunkIndex, phaseGuidance.length - 1)]} Ensure every angle is distinct from earlier/later weeks.`;

      const userPrompt = [
        `MONTHLY THEME / GOAL: ${params.monthTheme}`,
        params.campaignContext ? `ACTIVE CAMPAIGN CONTEXT:\n${params.campaignContext}` : '',
        evidencePromptBlock,
        `ACTIVE CHANNELS: ${safeChannels.join(', ')}`,
        phaseNote,
        `EXACT NUMBER OF SLOTS TO GENERATE IN THIS BATCH: ${chunk.length}`,
        'USE THESE EXACT DATES, WEEK NUMBERS, CHANNELS, AND PILLARS IN ORDER:',
        chunk
          .map(
            (r) =>
              `Day ${r.dayNumber} (Week ${r.weekNumber}) -> ${r.scheduledDate} | Channel: ${r.suggestedChannel} | Pillar: ${r.pillar}`
          )
          .join('\n'),
        '',
        `Return exactly ${chunk.length} calendar slots in chronological order with realistic Indonesian/global prime-time bestTime (HH:MM, 24-hour format). Keep each captionBody concise (2-3 punchy paragraphs) yet ready to publish.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      return generateStructuredJson<ContentCalendarOutput>({
        agent: 'copywriter',
        model: AGENT_MODELS.copywriter,
        thinkingLevelOverride: ThinkingLevel.LOW,
        primaryTimeoutMs: 34_000,
        fallbackTimeoutMs: 22_000,
        systemInstruction,
        userPrompt,
        schema: contentCalendarSchema,
      });
    }),
    2
  );

  // Merge all batch slots in exact chronological order and normalize defensively
  const rawMergedSlots = chunkResults.flatMap((res, chunkIdx) => {
    const expectedChunk = chunks[chunkIdx];
    return (res.slots ?? []).slice(0, expectedChunk.length).map((slot, localIdx) => ({
      slot,
      planned: expectedChunk[localIdx],
    }));
  });

  const normalizedSlots = rawMergedSlots.map(({ slot, planned }, idx) => {
    const cleanTime = /^\d{2}:\d{2}$/.test(slot.bestTime) ? slot.bestTime : '10:00';
    return {
      ...slot,
      dayNumber: planned?.dayNumber ?? slot.dayNumber ?? idx + 1,
      weekNumber: planned?.weekNumber ?? slot.weekNumber ?? Math.min(4, Math.floor(idx / 7) + 1),
      scheduledDate: planned?.scheduledDate ?? slot.scheduledDate,
      channel: slot.channel?.trim() || planned?.suggestedChannel || safeChannels[idx % safeChannels.length],
      pillar: slot.pillar?.trim() || planned?.pillar || 'Awareness',
      bestTime: cleanTime,
    };
  });

  const countPillar = (needle: string) =>
    normalizedSlots.filter((s) => s.pillar.toLowerCase().includes(needle)).length;

  const primaryMeta = chunkResults[0];

  return {
    monthTheme: primaryMeta?.monthTheme || params.monthTheme,
    strategySummary: primaryMeta?.strategySummary || '',
    pillarDistribution: {
      awareness: countPillar('aware'),
      engagement: countPillar('engag'),
      socialProof: countPillar('proof') || countPillar('social'),
      conversion: countPillar('conver') || countPillar('promo'),
    },
    slots: normalizedSlots,
    evidencePack,
  };
}

function normalizeFontStyle(raw: unknown): VisualFontStyle {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'editorial-serif' || val.includes('serif')) return 'editorial-serif';
  if (val === 'bold-promo' || val.includes('bold') || val.includes('promo')) return 'bold-promo';
  return 'modern-sans';
}

function normalizeLayoutStyle(raw: unknown): VisualLayoutStyle {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'minimal-frame' || val.includes('minimal') || val.includes('frame')) {
    return 'minimal-frame';
  }
  if (val === 'bold-split' || val.includes('bold') || val.includes('split')) {
    return 'bold-split';
  }
  return 'editorial-card';
}

export async function runVisualIdentityExtractFromImages(params: {
  images: Array<{ mimeType: string; base64Data: string }>;
  brandName?: string;
  language: OutputLanguage;
}): Promise<VisualIdentityExtractResult> {
  const systemInstruction = [
    'You are a Senior Brand Designer & Visual Art Director analyzing social media feed screenshots and/or brand poster examples to extract an exact, reusable Visual Identity Guideline.',
    'CRITICAL OBSERVATION RULES:',
    '1. If the image is an Instagram/TikTok/social profile screenshot, IGNORE the platform chrome (status bar, browser frame, white/black Instagram UI shell) and analyze ONLY the brand posts, highlights, logo, and graphic templates.',
    '2. Extract 4 exact 6-digit uppercase HEX colors (#RRGGBB): primaryColor (dominant poster background), secondaryColor (harmonious slightly darker/lighter gradient pair for primaryColor), accentColor (signature highlight/CTA/badge color), and textColor (high-contrast legible text color on top of primaryColor).',
    '3. Classify fontStyle strictly as one of: "modern-sans" (clean geometric/humanist sans), "editorial-serif" (refined serif / botanical / luxury / classic), or "bold-promo" (heavy uppercase punchy retail/event headlines).',
    '4. Classify layoutStyle strictly as one of: "editorial-card" (modern left-aligned editorial layout), "minimal-frame" (bordered/framed clean centered aesthetic), or "bold-split" (strong color-blocked header/banner with bold typography).',
    '5. If an account @handle is clearly visible in the screenshot header or post watermark, include it formatted as "@handle" in detectedHandle; otherwise return empty string "".',
    `Write styleSummary and rationale in ${languageLabel(params.language)}.`,
  ].join('\n');

  const promptText = [
    params.brandName ? `CLIENT / BRAND NAME: ${params.brandName}` : '',
    `NUMBER OF REFERENCE IMAGES ATTACHED: ${params.images.length}`,
    'Analyze the attached brand feed screenshot(s) or poster example(s) and return the extracted Visual Identity JSON.',
  ]
    .filter(Boolean)
    .join('\n');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    ...params.images.map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.base64Data,
      },
    })),
    { text: promptText },
  ];

  const raw = await generateStructuredJson<VisualIdentityExtractResult>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    systemInstruction,
    contents: { parts },
    schema: visualIdentityExtractSchema,
  });

  const cleanHandle = (raw.detectedHandle || '').trim();
  const normalizedHandle = cleanHandle
    ? (cleanHandle.startsWith('@') ? cleanHandle : `@${cleanHandle.replace(/^@+/, '')}`).slice(
        0,
        48
      )
    : undefined;

  return {
    primaryColor: sanitizeHexColor(raw.primaryColor, DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor),
    secondaryColor: sanitizeHexColor(
      raw.secondaryColor,
      DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
    ),
    accentColor: sanitizeHexColor(raw.accentColor, DEFAULT_BRAND_VISUAL_IDENTITY.accentColor),
    textColor: sanitizeHexColor(raw.textColor, DEFAULT_BRAND_VISUAL_IDENTITY.textColor),
    fontStyle: normalizeFontStyle(raw.fontStyle),
    layoutStyle: normalizeLayoutStyle(raw.layoutStyle),
    detectedHandle: normalizedHandle,
    styleSummary: (raw.styleSummary || '').trim(),
    rationale: (raw.rationale || '').trim(),
  };
}

export async function runVisualIdentityRecommendations(params: {
  brand: BrandBrain;
  stylePreference?: string;
  language: OutputLanguage;
}): Promise<VisualIdentityRecommendationsResult> {
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const systemInstruction = [
    personalMode
      ? 'You are a Senior Creative Director designing understated, high-trust Personal Brand Visual Identity Guidelines for a founder/creator (ideal for editorial quote carousels, minimal story notes, and clean overlays that complement real photography rather than loud promo ads).'
      : communityMode
        ? 'You are a Senior Creative Director designing vibrant, civic-minded, inclusive Visual Identity Guidelines for a Community / Organization / Association (ideal for event posters, program carousels, member spotlights, and documentary photo overlays).'
        : 'You are a Senior Creative Director & Brand Identity Designer crafting ready-to-use Visual Identity Guidelines for new or rebranding social media accounts.',
    formatBrandBrainContext(params.brand),
    '',
    'DESIGN RULES:',
    personalMode
      ? '1. Propose exactly 3 distinct, refined personal-brand visual directions tailored to this founder/creator:\n   - Option 1: Editorial Thought Leader (clean warm neutral or deep charcoal/navy with refined serif/sans)\n   - Option 2: Warm Authentic Journal (approachable lifestyle/studio warmth, minimal frame)\n   - Option 3: Modern Creative Director (confident high-contrast signature accent for key insight slides)'
      : communityMode
        ? '1. Propose exactly 3 distinct, cohesive community/organization visual directions tailored to this movement and ecosystem:\n   - Option 1: Civic & Ecosystem Authority (trusted deep navy/teal with crisp vibrant accent for official announcements & programs)\n   - Option 2: Warm Local Collective (approachable cultural/editorial warmth ideal for member spotlights & documentary photo stories)\n   - Option 3: Festival & Youth Energy (bold, high-legibility event poster hierarchy for workshops, collaborations & public calls)'
        : '1. Propose exactly 3 distinct, cohesive visual identity concepts tailored specifically to this brand niche, audience psychology, USP, and tone of voice:\n   - Option 1: Category Authority / Trustworthy Signature\n   - Option 2: Warm Editorial / Distinctive Lifestyle\n   - Option 3: High-Impact Scroll-Stopper / Bold Campaign',
    '2. Every option MUST have high visual contrast between primaryColor/secondaryColor and textColor so social media posters are crisp and readable.',
    '3. Return exact 6-digit uppercase HEX colors (#RRGGBB), valid fontStyle ("modern-sans" | "editorial-serif" | "bold-promo"), and valid layoutStyle ("editorial-card" | "minimal-frame" | "bold-split").',
    '4. Avoid generic rainbow palettes; curate agency-grade color harmony.',
    `Write brandPositioningNote, conceptName, moodKeywords (3 short words each), and rationale in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    params.stylePreference?.trim()
      ? `USER STYLE DIRECTION / PREFERENCE: ${params.stylePreference.trim()}`
      : 'USER STYLE DIRECTION: Derive the most strategic visual positioning directly from the Brand Brain context.',
    'Generate 3 distinct Visual Identity concepts ready to apply to social media posters.',
  ].join('\n\n');

  const raw = await generateStructuredJson<VisualIdentityRecommendationsResult>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    systemInstruction,
    userPrompt,
    schema: visualIdentityRecommendationsSchema,
  });

  const normalizedOptions = (Array.isArray(raw.options) ? raw.options : [])
    .slice(0, 3)
    .map((opt, idx) => ({
      conceptName: (opt.conceptName || `Konsep Visual ${idx + 1}`).trim(),
      moodKeywords: Array.isArray(opt.moodKeywords)
        ? opt.moodKeywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 4)
        : [],
      primaryColor: sanitizeHexColor(opt.primaryColor, DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor),
      secondaryColor: sanitizeHexColor(
        opt.secondaryColor,
        DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
      ),
      accentColor: sanitizeHexColor(opt.accentColor, DEFAULT_BRAND_VISUAL_IDENTITY.accentColor),
      textColor: sanitizeHexColor(opt.textColor, DEFAULT_BRAND_VISUAL_IDENTITY.textColor),
      fontStyle: normalizeFontStyle(opt.fontStyle),
      layoutStyle: normalizeLayoutStyle(opt.layoutStyle),
      rationale: (opt.rationale || '').trim(),
    }));

  return {
    brandPositioningNote: (raw.brandPositioningNote || '').trim(),
    options: normalizedOptions,
  };
}

export async function runCarouselCopyOptimizer(params: {
  brand: BrandBrain;
  itemTitle: string;
  itemChannel: string;
  itemBody: string;
  slideCount: number;
  language: OutputLanguage;
}): Promise<{ slides: CarouselSlideDraft[] }> {
  const safeCount = Math.max(3, Math.min(8, Math.round(params.slideCount || 5)));
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language),
    '',
    'INSTAGRAM CAROUSEL MICRO-COPY RULES:',
    `- Transform the provided source post/script into EXACTLY ${safeCount} crisp, complete, high-retention carousel slides:`,
    '  * Slide 1: role = "cover" — punchy scroll-stopping hook headline (6–10 words MAX, complete thought, NEVER cut off) + short 1-sentence teaser subtitle that adds NEW context without repeating the headline.',
    `  * Slides 2 to ${safeCount - 1}: role = "content" — each slide covers ONE sharp takeaway, story beat, or practical step. Headline 5–9 words MAX (complete thought); body 1–2 crisp complete sentences (max 160 chars) that explain/prove the headline WITHOUT repeating the headline's opening words.`,
    `  * Slide ${safeCount}: role = "cta" — warm closing takeaway & clear Save/Share/Comment call-to-action.`,
    '- STRICT ANTI-REDUNDANCY & ANTI-TRUNCATION: NEVER repeat or echo the headline inside `body`, NEVER cut a sentence mid-thought, and NEVER prefix body text with "Slide 1:", "Slide 2:", "HOOK:", or "[B-ROLL: ...]". Write clean, publication-ready visual slide copy only.',
    personalMode
      ? '- Maintain authentic first-person creator voice from Brand Brain (zero robotic corporate hype).'
      : communityMode
        ? '- Maintain warm, inclusive collective community/organization voice ("Kami/Kita") focused on shared impact and participation (zero pushy retail sales pitch).'
        : '- Strictly respect Brand Brain tone and avoidWords.',
    `- Write ALL slide text in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    `SOURCE TITLE: ${params.itemTitle}`,
    `CHANNEL: ${params.itemChannel}`,
    `TARGET SLIDE COUNT: ${safeCount}`,
    `SOURCE CONTENT:\n${params.itemBody.slice(0, 4500)}`,
    `Return exactly ${safeCount} slides in sequential order.`,
  ].join('\n\n');

  const raw = await generateStructuredJson<{
    slides: Array<{ role: string; kicker: string; headline: string; body: string }>;
  }>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: carouselSlidesSchema,
  });

  const normalized: CarouselSlideDraft[] = (Array.isArray(raw.slides) ? raw.slides : [])
    .slice(0, safeCount)
    .map((s, idx, arr) => {
      const role: CarouselSlideDraft['role'] =
        idx === 0 ? 'cover' : idx === arr.length - 1 ? 'cta' : 'content';
      return {
        id: `slide-ai-${idx + 1}-${Date.now()}`,
        role,
        kicker: (s.kicker || (role === 'cover' ? params.itemChannel : role === 'cta' ? 'SIMPAN & DISKUSI' : `POIN 0${idx}`)).trim().slice(0, 32),
        headline: (s.headline || params.itemTitle).trim(),
        body: (s.body || '').trim(),
      };
    });

  return { slides: normalized };
}

export async function runCarouselSubtitleGenerator(params: {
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
}): Promise<CarouselSlideSubtitlesOutput> {
  const mode: CarouselSubtitleMode =
    params.mode === 'practitioner' ? 'practitioner' : 'research';
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const validIndices = Array.from(
    new Set(
      params.targetSlideIndices
        .map((n) => Math.round(n))
        .filter((n) => Number.isInteger(n) && n >= 0 && n < params.slides.length)
    )
  ).sort((a, b) => a - b);

  if (validIndices.length === 0) {
    return { mode, subtitles: [], sources: [], groundingUsed: false };
  }

  const targetSlides = validIndices.map((idx) => params.slides[idx]);
  const langName = languageLabel(params.language);
  const yearNow = new Date().getFullYear();

  // Step 1: When mode === 'research', run fast Google Search grounding (capped at 7.5s so Step 2 always has headroom inside Vercel 60s)
  let groundedText = '';
  let groundedSources: GroundingSource[] = [];
  if (mode === 'research') {
    const region =
      params.brand.targetAudience?.demographics?.trim() ||
      (params.language === 'id' ? 'Indonesia' : 'Global');
    const headlineList = targetSlides
      .map((s) => `- Slide ${s.index + 1} (${s.role.toUpperCase()}): "${s.headline}"`)
      .join('\n');

    try {
      const researchResult = await invokeGroundedGeneration({
        tool: 'googleSearch',
        totalBudgetMs: 7_500,
        contents: [
          `Find real, verifiable facts, practitioner insights, industry benchmarks, or credible references (prioritize ${yearNow - 1}-${yearNow}, region: ${region}) relevant to this carousel topic and specific slide headlines:`,
          `BRAND / NICHE: ${params.brand.brandName} (${params.brand.industryNiche})`,
          `CAROUSEL TOPIC: ${params.itemTitle}`,
          `TARGET SLIDE HEADLINES:\n${headlineList}`,
          'CRITICAL FACTUALITY RULES:',
          '- Report ONLY verifiable facts, documented practices, or real observations found in search results.',
          '- NEVER fabricate statistics, survey percentages, or fake studies. If exact numbers are not available in results, summarize verified real-world mechanisms, standards, or documented practitioner principles instead.',
          `- Summarize concisely per slide in ${langName}.`,
        ].join('\n\n'),
      });
      groundedText = researchResult.text.trim();
      const dedupSources = new Map<string, GroundingSource>();
      for (const src of researchResult.sources) {
        if (src.uri && !dedupSources.has(src.uri)) {
          dedupSources.set(src.uri, src);
        }
      }
      groundedSources = Array.from(dedupSources.values()).slice(0, 6);
    } catch (err) {
      console.warn('Carousel subtitle search grounding skipped due to transient error:', err);
    }
  }

  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language, { compact: true }),
    '',
    'TRUST-FIRST PRACTITIONER CAROUSEL SUBTITLE RULES:',
    '- Your ONLY job is to write crisp, complete, high-trust SUBTITLES (field `body`) for the requested carousel slide indices while respecting the EXISTING headlines (DO NOT rewrite headlines).',
    '- The author is a real industry practitioner building long-term audience trust:',
    '  * NEVER invent fake statistics, percentages, survey results, or unverified claims.',
    mode === 'research'
      ? '  * RESEARCH MODE: Anchor each subtitle in the VERIFIED WEB RESEARCH FINDINGS provided below and/or verified Brand Brain knowledge. If no exact statistic exists in the findings for a slide, give an accurate, verifiable real-world cause-and-effect insight rather than guessing numbers.'
      : '  * PRACTITIONER OPINION MODE: Deliver sharp, honest, field-tested practitioner perspective (real operational cause-and-effect, common pitfall vs. practical fix) deeply aligned with Brand Brain & Knowledge Base — zero empty motivational clichés or robotic hype.',
    '- SLIDE ROLE FORMAT RULES:',
    '  * role = "cover": 1 crisp complete teaser sentence (70-130 chars) that deepens the cover headline and motivates swiping.',
    '  * role = "content": 1-2 crisp complete sentences (85-155 chars) that directly clarify, prove, or give a concrete takeaway for THAT slide headline. NEVER repeat the headline verbatim.',
    '  * role = "cta": 1-2 warm, value-driven sentences (80-145 chars) inviting Save/Share/Discussion tied specifically to the carousel topic. NEVER write generic filler like "Pelajari Selengkapnya".',
    '- ANTI-TRUNCATION & FLOW RULES:',
    '  * Every `body` MUST be a complete thought ending cleanly with punctuation (`.`, `?`, or `!`). NEVER cut off mid-sentence.',
    '  * Read ALL slides in the carousel so subtitles flow sequentially from Slide 1 to the last slide with ZERO repetition across slides.',
    '  * NEVER prefix `body` with "Slide 1:", "Poin 1:", "Sub judul:", or brackets like "[CTA]".',
    '- Also return `basisNote`: 1 short editor-only verification line (max 140 chars) noting which fact/source or practitioner principle supports that subtitle.',
    personalMode
      ? '- Preserve authentic first-person practitioner voice from Brand Brain.'
      : communityMode
        ? '- Preserve warm, inclusive collective community/organization voice ("Kami/Kita") focused on programs, members & public impact — zero retail hard-selling.'
        : '- Strictly respect Brand Brain tone, terminology, and avoidWords.',
    `- Write ALL output text in ${langName}.`,
  ].join('\n');

  const slideOverview = params.slides
    .map(
      (s) =>
        `[slideIndex=${s.index}] Slide ${s.index + 1} (${s.role.toUpperCase()}) | Kicker: ${s.kicker || '-'} | Headline: "${s.headline}" | Current Subtitle: "${s.body || '(KOSONG)'}"`
    )
    .join('\n');

  const userPrompt = [
    `CAROUSEL TITLE: ${params.itemTitle}`,
    `CHANNEL: ${params.itemChannel}`,
    `MODE: ${mode === 'research' ? 'Berbasis Riset & Fakta (Trust-First)' : 'Opini Praktisi & Konteks Brand Brain'}`,
    `ORIGINAL SOURCE SCRIPT / CAPTION (reference context):\n${params.itemBody.slice(0, 2600)}`,
    groundedText
      ? `VERIFIED WEB RESEARCH FINDINGS (use strictly as factual grounding — do not invent numbers beyond this):\n${groundedText.slice(0, 2800)}`
      : '',
    `ALL CAROUSEL SLIDES (for narrative flow & anti-repetition):\n${slideOverview}`,
    `GENERATE SUBTITLES ONLY FOR THESE slideIndex VALUES: [${validIndices.join(', ')}]`,
    `Return exactly ${validIndices.length} item(s) in "subtitles" matching those exact slideIndex values.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{
    subtitles: Array<{ slideIndex: number; body: string; basisNote: string }>;
  }>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 22_000,
    totalBudgetMs: 44_000,
    systemInstruction,
    userPrompt,
    schema: carouselSlideSubtitlesSchema,
  });

  const rawList = Array.isArray(raw.subtitles) ? raw.subtitles : [];
  const byIndex = new Map<number, CarouselSlideSubtitleItem>();
  for (const entry of rawList) {
    const idx = Math.round(Number(entry.slideIndex));
    if (!validIndices.includes(idx)) continue;
    const cleanBody = (entry.body || '')
      .replace(/^(?:SLIDE\s*\d+|POIN\s*\d+|SUB\s*JUDUL|CAPTION)\s*[:\-–]\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanBody) continue;
    byIndex.set(idx, {
      slideIndex: idx,
      body: cleanBody,
      basisNote: (entry.basisNote || '').replace(/\s+/g, ' ').trim().slice(0, 180),
    });
  }

  // Fallback mapping by position if model returned sequential items with slightly off index
  if (byIndex.size < validIndices.length && rawList.length === validIndices.length) {
    validIndices.forEach((idx, pos) => {
      if (!byIndex.has(idx) && rawList[pos]?.body?.trim()) {
        byIndex.set(idx, {
          slideIndex: idx,
          body: rawList[pos].body.replace(/\s+/g, ' ').trim(),
          basisNote: (rawList[pos].basisNote || '').replace(/\s+/g, ' ').trim().slice(0, 180),
        });
      }
    });
  }

  const subtitles = validIndices
    .map((idx) => byIndex.get(idx))
    .filter((x): x is CarouselSlideSubtitleItem => Boolean(x));

  return {
    mode,
    subtitles,
    sources: groundedSources,
    groundingUsed: mode === 'research' && (groundedSources.length > 0 || groundedText.length > 60),
  };
}

export async function runInstagramCaptionPolisher(params: {
  brand: BrandBrain;
  title: string;
  channel: string;
  currentBody: string;
  isCarousel: boolean;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<{ caption: string }> {
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const modePromptLabel = personalMode
    ? 'Personal Brand — authentic first-person practitioner/creator voice'
    : communityMode
      ? 'Community / Organization Brand — warm, inclusive collective voice ("Kami/Kita") celebrating programs, members & local impact, zero commercial hard-selling'
      : 'Business / Commercial Brand — authoritative, persuasive brand voice';
  const langName = languageLabel(params.language);
  const handleRaw = params.brand.visualIdentity?.watermarkHandle?.trim() || '';
  const accountHandle = handleRaw
    ? handleRaw.startsWith('@')
      ? handleRaw
      : `@${handleRaw}`
    : '';
  const avoidWords = Array.isArray(params.brand.toneOfVoice?.avoidWords)
    ? params.brand.toneOfVoice.avoidWords.filter(Boolean)
    : [];
  const doUse = Array.isArray(params.brand.toneOfVoice?.doUse)
    ? params.brand.toneOfVoice.doUse.filter(Boolean)
    : [];
  const painPoints = Array.isArray(params.brand.targetAudience?.corePainPoints)
    ? params.brand.targetAudience.corePainPoints.filter(Boolean)
    : [];

  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language, { compact: true }),
    '',
    'INSTAGRAM BRAND-ALIGNED GROWTH CAPTION RULES:',
    `- Write strictly as THIS SPECIFIC ACCOUNT: "${params.brand.brandName}" (${modePromptLabel}). NEVER sound like a different brand or generic social media template.`,
    accountHandle
      ? `- Official Account Handle: ${accountHandle} (you may naturally invite readers to follow ${accountHandle} in the closing CTA when it fits organically).`
      : '',
    doUse.length > 0 ? `- Preferred Brand Phrases / Style Cues: ${doUse.join(' | ')}` : '',
    avoidWords.length > 0
      ? `- STRICTLY FORBIDDEN WORDS (NEVER USE ANY OF THESE): ${avoidWords.join(' | ')}`
      : '',
    painPoints.length > 0
      ? `- Target Audience Pain Points to Resonate With: ${painPoints.join(' | ')}`
      : '',
    '',
    'STRICT CLEANUP & FACTUALITY:',
    '- Remove ALL draft/production labels: "Slide 1:", "Slide 2:", "Poin 1:", "HOOK:", "BODY:", "CTA:", "[VISUAL:...]", "[B-ROLL:...]", "VISUAL DIRECTION:", and Markdown formatting ("**", "###").',
    '- Preserve EVERY verified fact, date, name, place, or number from the source draft accurately. NEVER invent fake statistics, surveys, or unverified claims.',
    '',
    '5 INSTAGRAM ACCOUNT GROWTH LEVERS (APPLY NATURALLY WITHOUT SOUNDING SPAMMY):',
    '1. ABOVE-THE-FOLD HOOK (First 1-2 lines, <=125 chars): Open with a sharp insight, relatable tension, or practitioner truth that compels the target audience to tap "...selengkapnya" (boosts dwell time).',
    params.isCarousel
      ? '2. COMPLEMENTARY CAROUSEL STORY (2-3 short airy paragraphs): Expand the key takeaway or behind-the-scenes context WITHOUT repeating slides word-for-word — give readers a reason to swipe all slides.'
      : '2. HIGH-VALUE STORY / INSIGHT BODY (2-3 short airy paragraphs): Deliver concrete, scannable value tailored to the brand audience with clean mobile line breaks.',
    '3. SAVE & SHARE TRIGGER: Naturally give a practical reason to bookmark or send the post to a colleague, friend, or fellow practitioner (Saves & Shares are Instagram\'s strongest organic reach signals).',
    '4. LOW-FRICTION COMMENT PROMPT: Ask ONE specific, easy-to-answer question tailored to this brand\'s audience (never generic "komen di bawah ya!").',
    `5. NATURAL FOLLOW CUE + INSTAGRAM SEARCH SEO: Weave 2-3 searchable keywords from "${params.brand.industryNiche}" naturally into the copy, include a subtle value-based follow reminder${accountHandle ? ` (${accountHandle})` : ''} when natural, and end with a blank line + 5 to 7 laser-targeted hashtags (mix of brand/community tag + niche SEO tags + topic tags; NEVER use spam tags like #fyp, #viral, #instagood).`,
    '',
    '- Keep total length cleanly under 1,900 characters (below Instagram\'s 2,200-character limit).',
    `- Write in ${langName}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    algorithmRulesBlock,
    `ACCOUNT / BRAND BRAIN: ${params.brand.brandName} (${personalMode ? 'Personal Brand' : communityMode ? 'Community / Organization Brand' : 'Business Brand'})${accountHandle ? ` · ${accountHandle}` : ''}`,
    `CONTENT TITLE: ${params.title}`,
    `CHANNEL: ${params.channel}`,
    `FORMAT: ${params.isCarousel ? 'Instagram Carousel Multi-Slide' : 'Instagram Post / Reels'}`,
    `SOURCE DRAFT / SCRIPT:\n${params.currentBody.slice(0, 3800)}`,
    'Return ONLY the brand-aligned, growth-ready Instagram caption in JSON.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{ caption: string }>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 26_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 46_000,
    systemInstruction,
    userPrompt,
    schema: instagramCaptionPolishSchema,
  });

  const cleaned = (raw.caption || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .trim()
    .slice(0, 2150);

  return { caption: cleaned };
}

const VALID_REPURPOSE_TARGETS: RepurposeTargetChannel[] = [
  'ig-carousel',
  'reels-tiktok',
  'linkedin-threads',
  'wa-email',
];

const REPURPOSE_TARGET_META: Record<
  RepurposeTargetChannel,
  { channel: string; contentType: string; rule: string }
> = {
  'ig-carousel': {
    channel: 'Instagram',
    contentType: 'Carousel 5-7 Slide',
    rule: 'Write 5 distinct short paragraph beats separated by blank lines (Beat 1 = Cover hook, Beats 2-4 = crisp actionable takeaways, Beat 5 = warm Save/Share CTA). NEVER prefix paragraphs with "Slide 1:" or "Poin 1:".',
  },
  'reels-tiktok': {
    channel: 'Reels / TikTok',
    contentType: 'Script Video 45s',
    rule: 'Write a natural spoken 35–45 second script ready for a Teleprompter. Include 3–4 inline visual/shooting cues formatted strictly as [VISUAL: ...] or [B-ROLL: ...] on their own lines so the Shot List parser extracts them automatically.',
  },
  'linkedin-threads': {
    channel: 'LinkedIn / Threads',
    contentType: 'Authority Post',
    rule: 'Write a sharp, high-credibility insight post with a strong 1-line opening hook, airy 1–2 sentence paragraphs, a real practitioner takeaway, and a thoughtful discussion question at the end.',
  },
  'wa-email': {
    channel: 'WhatsApp / Email',
    contentType: 'Broadcast & Newsletter',
    rule: 'Write a warm, personal direct message / newsletter broadcast (concise, scannable, conversational, zero spammy hype) with a clear Subject/Opening line and 1 soft reply/action CTA.',
  },
};

export async function runContentRepurposer(params: {
  brand: BrandBrain;
  sourceTitle: string;
  sourceChannel: string;
  sourceBody: string;
  targets: RepurposeTargetChannel[];
  language: OutputLanguage;
}): Promise<ContentRepurposeOutput> {
  const safeTargets = Array.from(
    new Set(
      (Array.isArray(params.targets) ? params.targets : []).filter((t): t is RepurposeTargetChannel =>
        VALID_REPURPOSE_TARGETS.includes(t)
      )
    )
  );
  const finalTargets: RepurposeTargetChannel[] =
    safeTargets.length > 0 ? safeTargets : [...VALID_REPURPOSE_TARGETS];

  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const targetInstructions = finalTargets
    .map(
      (key) =>
        `- targetKey "${key}" (${REPURPOSE_TARGET_META[key].channel} · ${REPURPOSE_TARGET_META[key].contentType}): ${REPURPOSE_TARGET_META[key].rule}`
    )
    .join('\n');

  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language),
    '',
    'MULTI-CHANNEL CONTENT REPURPOSING ENGINE RULES:',
    `- Transform the single source piece into EXACTLY ${finalTargets.length} native channel adaptations matching the requested targetKeys in order.`,
    '- Do NOT copy-paste the same text across channels. Re-architect pacing, hook, and structure natively for each platform.',
    targetInstructions,
    personalMode
      ? '- Keep the exact first-person personal voice from Brand Brain across every adaptation.'
      : communityMode
        ? '- Keep the warm, inclusive collective community/organization voice ("Kami/Kita") across every adaptation with participation/collaboration CTAs rather than hard-selling.'
        : '- Strictly follow Brand Brain tone of voice and avoidWords.',
    `- Write ALL output fields in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    `SOURCE TITLE: ${params.sourceTitle}`,
    `SOURCE CHANNEL: ${params.sourceChannel}`,
    `REQUESTED TARGET KEYS (return exact match in order): ${finalTargets.join(', ')}`,
    `SOURCE CONTENT:\n${params.sourceBody.slice(0, 5000)}`,
  ].join('\n\n');

  const raw = await generateStructuredJson<{
    coreMessage: string;
    assets: Array<{
      targetKey: string;
      channel: string;
      contentType: string;
      title: string;
      hook: string;
      body: string;
      visualCue: string;
      cta: string;
      hashtags: string[];
    }>;
  }>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: contentRepurposeSchema,
  });

  const assets: RepurposedAssetItem[] = (Array.isArray(raw.assets) ? raw.assets : [])
    .slice(0, finalTargets.length)
    .map((item, idx) => {
      const normalizedKey: RepurposeTargetChannel = VALID_REPURPOSE_TARGETS.includes(
        item.targetKey as RepurposeTargetChannel
      )
        ? (item.targetKey as RepurposeTargetChannel)
        : finalTargets[idx] ?? 'ig-carousel';
      const fallbackMeta = REPURPOSE_TARGET_META[normalizedKey];
      return {
        targetKey: normalizedKey,
        channel: (item.channel || fallbackMeta.channel).trim(),
        contentType: (item.contentType || fallbackMeta.contentType).trim(),
        title: (item.title || `${fallbackMeta.channel} — ${params.sourceTitle}`).trim().slice(0, 90),
        hook: (item.hook || '').trim(),
        body: (item.body || '').trim(),
        visualCue: (item.visualCue || '').trim(),
        cta: (item.cta || '').trim(),
        hashtags: Array.isArray(item.hashtags)
          ? item.hashtags
              .map((h) => String(h).trim())
              .filter(Boolean)
              .slice(0, 8)
          : [],
      };
    });

  return {
    sourceTitle: params.sourceTitle,
    coreMessage: (raw.coreMessage || params.sourceTitle).trim(),
    assets,
  };
}

export async function runDrivePhotoRecommender(params: {
  brandName: string;
  contentContext: DrivePhotoContentContext;
  candidates: DrivePhotoCandidate[];
  targetCount: number;
  language: OutputLanguage;
}): Promise<DrivePhotoRecommendOutput> {
  const safeCandidates = params.candidates.slice(0, 80);
  const candidateMap = new Map(safeCandidates.map((c) => [c.id, c]));
  const desiredCount = Math.max(
    1,
    Math.min(safeCandidates.length, Math.min(8, Math.round(params.targetCount || 4)))
  );
  const slideHeadlines = Array.isArray(params.contentContext.slideHeadlines)
    ? params.contentContext.slideHeadlines.filter((h) => typeof h === 'string' && h.trim()).slice(0, 8)
    : [];

  const systemInstruction = [
    'You are a Senior Creative Director & Visual Asset Curator helping a creator/agency pick the strongest existing real photographs from their Google Drive asset library for a specific social media post or carousel.',
    'STRICT SELECTION RULES:',
    `1. Pick up to ${desiredCount} DISTINCT photos strictly from the provided CANDIDATE PHOTOS list. NEVER invent or modify a fileId.`,
    '2. Match based on semantic alignment between folder category (e.g. Mengajar, Produksi Foto, Produksi Video, BTS, Hasil Karya, Studio, Klien), photo filename clues, recency, and the post topic/channel/format.',
    slideHeadlines.length > 0
      ? `3. This is a ${slideHeadlines.length}-slide Carousel. Assign each recommended photo to a distinct slide (suggestedSlideIndex from 0 to ${slideHeadlines.length - 1}) so the visual narrative flows naturally from Cover (0) to Closing CTA.`
      : '3. Rank photos from #1 (strongest hero/cover visual) downward with realistic matchScore (65–98).',
    '4. Give a concrete, practical 1-sentence reason for each choice — zero fluff.',
    `5. Write strategyTip, suggestedUse, and reason in ${languageLabel(params.language)}.`,
  ].join('\n');

  const candidateLines = safeCandidates
    .map(
      (c, idx) =>
        `${idx + 1}. fileId="${c.id}" | folder="${c.folderName}" | file="${c.name}"${
          c.modifiedTime ? ` | updated="${c.modifiedTime.slice(0, 10)}"` : ''
        }`
    )
    .join('\n');

  const userPrompt = [
    `BRAND: ${params.brandName}`,
    `POST TITLE: ${params.contentContext.title}`,
    `CHANNEL & FORMAT: ${params.contentContext.channel} · ${params.contentContext.contentType}`,
    `POST BODY SNIPPET:\n${params.contentContext.body.slice(0, 1600)}`,
    slideHeadlines.length > 0
      ? `CAROUSEL SLIDE HEADLINES:\n${slideHeadlines
          .map((h, i) => `Slide ${i + 1} (index ${i}): ${h}`)
          .join('\n')}`
      : '',
    `NUMBER OF PHOTOS TO RECOMMEND: ${desiredCount}`,
    `CANDIDATE PHOTOS FROM GOOGLE DRIVE (${safeCandidates.length} files):\n${candidateLines}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<DrivePhotoRecommendOutput>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: drivePhotoRecommendSchema,
  });

  const seenIds = new Set<string>();
  const recommendations: DrivePhotoRecommendation[] = [];

  for (const item of Array.isArray(raw.recommendations) ? raw.recommendations : []) {
    const id = typeof item.fileId === 'string' ? item.fileId.trim() : '';
    if (!id || !candidateMap.has(id) || seenIds.has(id)) continue;
    seenIds.add(id);
    const score = Math.max(55, Math.min(99, Math.round(Number(item.matchScore) || 84)));
    recommendations.push({
      fileId: id,
      rank: recommendations.length + 1,
      matchScore: score,
      suggestedUse: (item.suggestedUse || `Rekomendasi #${recommendations.length + 1}`)
        .trim()
        .slice(0, 64),
      reason: (item.reason || 'Visual cocok dengan topik dan konteks konten ini.')
        .trim()
        .slice(0, 220),
      suggestedSlideIndex:
        typeof item.suggestedSlideIndex === 'number' &&
        Number.isFinite(item.suggestedSlideIndex) &&
        item.suggestedSlideIndex >= 0
          ? Math.floor(item.suggestedSlideIndex)
          : undefined,
    });
    if (recommendations.length >= desiredCount) break;
  }

  return {
    strategyTip: (
      raw.strategyTip ||
      'Prioritaskan foto autentik dengan subjek jelas agar cepat menangkap perhatian di 3 detik pertama.'
    ).trim(),
    recommendations,
  };
}

export async function runReelsLeadCopyOptimizer(params: {
  brand: BrandBrain;
  title: string;
  currentBody: string;
  leadCtaKeyword?: string;
  videoDurationSec?: number;
  language: OutputLanguage;
}): Promise<ReelsLeadCopyOutput> {
  const personalMode = isPersonalBrand(params.brand);
  const communityMode = isCommunityBrand(params.brand);
  const preferredKeyword = (params.leadCtaKeyword || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);

  const systemInstruction = [
    buildSystemInstruction('copywriter', params.brand, params.language, { compact: true }),
    '',
    'DUAL-PLATFORM REELS & TIKTOK LEAD-GEN COPYWRITING RULES:',
    '- You are optimizing ONE short vertical 9:16 video for MAXIMUM organic reach + warm lead generation across BOTH Instagram Reels AND TikTok simultaneously.',
    '- NEVER return identical copy for Instagram and TikTok:',
    '  * instagramCaption: Richer editorial micro-story or 3 crisp value bullets, natural line breaks, clear comment-to-DM trigger (e.g. "Komen [KEYWORD] di bawah nanti kami/aku kirim detailnya ke DM"), plus 5-8 clean niche hashtags at the end.',
    '  * tiktokCaption: Faster, punchier, conversational (2-4 short lines MAX, under 450 characters), curiosity-driven search keywords, explicit comment-trigger CTA, and 4-6 TikTok SEO hashtags.',
    '- hook3Sec: Crisp opening 3-second verbal/on-screen hook that creates an immediate curiosity gap.',
    '- coverHeadline: 3-6 punchy words ready to place on the 9:16 Cover Reels thumbnail.',
    preferredKeyword
      ? `- MUST use the exact comment-trigger keyword "${preferredKeyword}" naturally in both instagramCaption and tiktokCaption, and return "${preferredKeyword}" as recommendedKeyword.`
      : communityMode
        ? '- Choose ONE memorable single-word uppercase Indonesian/English comment keyword for community participation (e.g. GABUNG, DAFTAR, INFO, HADIR, KOLAB) and weave it naturally into both captions.'
        : '- Choose ONE memorable single-word uppercase Indonesian/English comment keyword (e.g. INFO, MAU, KATALOG, DAFTAR, HARGA) and weave it naturally into both captions.',
    personalMode
      ? '- CRITICAL: Preserve warm first-person founder/creator voice from Brand Brain — helpful, authentic, zero pushy hard-selling.'
      : communityMode
        ? '- CRITICAL: Preserve warm, inclusive collective community/organization voice ("Kami/Kita") inviting participation, registration, or collaboration — zero retail hard-selling.'
        : '- Strictly follow Brand Brain tone of voice and NEVER use any Forbidden/Taboo words.',
    `- Write ALL output fields strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    `VIDEO TITLE / TOPIC: ${params.title}`,
    params.videoDurationSec && params.videoDurationSec > 0
      ? `VIDEO DURATION: ~${Math.round(params.videoDurationSec)} seconds (9:16 Vertical)`
      : 'VIDEO FORMAT: 9:16 Vertical Reels & TikTok',
    preferredKeyword ? `PREFERRED LEAD COMMENT KEYWORD: ${preferredKeyword}` : '',
    params.currentBody.trim()
      ? `CURRENT DRAFT / SCRIPT / CAPTION:\n${params.currentBody.trim().slice(0, 3500)}`
      : 'CURRENT DRAFT: (Empty — craft fresh lead-gen captions from the title and Brand Brain)',
    'Generate both Instagram Reels & TikTok optimized lead-gen captions, 3-second hook, cover headline, recommended keyword, and 1 practical lead conversion tip.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<ReelsLeadCopyOutput>({
    agent: 'copywriter',
    model: AGENT_MODELS.copywriter,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 26_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 46_000,
    systemInstruction,
    userPrompt,
    schema: reelsLeadCopySchema,
  });

  const cleanKeyword = (
    preferredKeyword ||
    raw.recommendedKeyword ||
    'INFO'
  )
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24) || 'INFO';

  return {
    instagramCaption: (raw.instagramCaption || params.currentBody || params.title).trim(),
    tiktokCaption: (raw.tiktokCaption || raw.instagramCaption || params.title).trim().slice(0, 2200),
    hook3Sec: (raw.hook3Sec || '').trim().slice(0, 240),
    coverHeadline: (raw.coverHeadline || params.title).trim().slice(0, 90),
    recommendedKeyword: cleanKeyword,
    leadTip: (
      raw.leadTip ||
      `Pin komentar pertama bertuliskan "Ketik ${cleanKeyword} di sini ya biar langsung masuk DM" dalam 5 menit pertama setelah tayang.`
    ).trim(),
  };
}

function normalizeKnowledgeCategory(
  value: string | undefined,
  fallback: BrandKnowledgeDocCategory = 'company-profile'
): BrandKnowledgeDocCategory {
  const clean = (value || '').trim().toLowerCase();
  if (clean === 'company-profile') return 'company-profile';
  if (clean === 'brandbook') return 'brandbook';
  if (clean === 'product-catalog') return 'product-catalog';
  if (clean === 'other') return 'other';
  return fallback;
}

function cleanStringList(items: unknown, maxItems: number, maxLen = 220): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= maxItems) break;
  }
  return result;
}

interface RawBrandDocumentIngestResult extends BrandDocumentIngestResult {
  hasVisualIdentity?: boolean;
}

export async function runBrandDocumentIngest(params: {
  pdfBase64?: string;
  documentText?: string;
  fileName: string;
  categoryHint?: BrandKnowledgeDocCategory | 'auto';
  existingBrand?: BrandBrain;
  brandMode?: BrandMode;
  language: OutputLanguage;
}): Promise<BrandDocumentIngestResult> {
  const isPersonal =
    params.brandMode === 'personal' ||
    (params.existingBrand ? isPersonalBrand(params.existingBrand) : false);
  const isCommunity =
    params.brandMode === 'community' ||
    (params.existingBrand ? isCommunityBrand(params.existingBrand) : false);
  const categoryGuidance =
    params.categoryHint && params.categoryHint !== 'auto'
      ? `The user indicated this document is primarily a "${params.categoryHint}" document (still extract ALL brand knowledge and visual details present across every page).`
      : 'Auto-classify the document category strictly as one of: "brandbook" (if visual identity, logo rules, typography, colors, photography style), "company-profile" (company overview, vision/mission, milestones, services), "product-catalog" (SKUs, variants, pricing/specs), or "other".';

  const systemInstruction = [
    'You are a Senior Brand Strategist & Creative Director extracting structured Brand Brain intelligence from a client document (PDF Brandbook, Company Profile, Pitch Deck, or Product Catalog).',
    'CRITICAL EXTRACTION RULES:',
    '1. Read EVERY page carefully — including visual pages, color swatches, printed HEX codes, packaging mockups, typography slides, persona tables, and Do/Don\'t rules.',
    '2. NEVER invent facts, metrics, certifications, or competitors that are not supported by the document. If a section (such as competitors) is genuinely absent, return an empty string or empty array for that field and note it briefly in extractionNotes.',
    '3. BRAND KNOWLEDGE EXTRACTION (must be comprehensive and immediately useful to marketing AI agents):',
    '   - brandStoryAndOverview: Distill the brand essence, origin story, mission, vision, and positioning in 2-4 dense, concrete sentences.',
    '   - brandValues: Extract concrete brand values, pillars, and personality traits.',
    '   - taglines: Capture exact official taglines, slogans, or signature phrases verbatim.',
    '   - keyProductsOrServices: List concrete products, variants/flavors, packaging sizes, or flagship services.',
    '   - visualAndPhotoGuidelines: Summarize photography direction, lighting, props, logo usage dos/don-ts, packaging style, and typography feel so copywriters & visual designers stay 100% on-brand.',
    '   - keyFactsAndProofPoints: Capture measurable proof points, standards, ingredients, audience insights, or milestones.',
    '4. VISUAL IDENTITY EXTRACTION (for Brandbooks & designed decks):',
    '   - Set hasVisualIdentity = true ONLY when the document defines brand colors, HEX codes, or has an unmistakable designed brand color palette.',
    '   - If exact HEX codes (e.g. #335C31, #ED6825) are printed in the document, use those EXACT uppercase 6-digit HEX codes — do NOT approximate them!',
    '   - Choose textColor with strong legible contrast against primaryColor (e.g. #FFFFFF on dark primary, #111827 on light primary).',
    '   - Map fontStyle strictly to "modern-sans", "editorial-serif", or "bold-promo" and layoutStyle strictly to "editorial-card", "minimal-frame", or "bold-split".',
    isPersonal
      ? '5. CONTEXT: Target profile is in Personal Brand / Founder mode — frame toneOfVoice and positioning naturally around the individual/founder voice where applicable.'
      : isCommunity
        ? '5. CONTEXT: Target profile is in Community / Organization mode — frame productDetails as flagship programs/initiatives, USP as shared mission & ecosystem impact, and toneOfVoice as warm, collaborative & inclusive.'
        : '5. CONTEXT: Target profile is in Business / Brand mode — capture structured brand positioning, audience segments, and voice guidelines.',
    `6. ${categoryGuidance}`,
    `7. Write all narrative summaries and notes in ${languageLabel(params.language)} while keeping official brand names, taglines, and product names exact.`,
  ].join('\n');

  const existingSummary = params.existingBrand?.brandName?.trim()
    ? [
        'CURRENT ACTIVE BRAND CONTEXT (for alignment — still extract everything fresh from the uploaded document):',
        `Existing Brand Name: ${params.existingBrand.brandName}`,
        params.existingBrand.industryNiche ? `Existing Niche: ${params.existingBrand.industryNiche}` : '',
        params.existingBrand.usp ? `Existing USP: ${params.existingBrand.usp.slice(0, 260)}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  const promptParts: string[] = [
    `SOURCE FILE NAME: ${params.fileName}`,
    existingSummary,
  ];

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (params.pdfBase64) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: params.pdfBase64,
      },
    });
    promptParts.push(
      'Analyze the attached PDF document thoroughly across all pages (text, tables, color palettes, HEX codes, logo/photo guidelines, and product visuals) and return the complete structured JSON.'
    );
  } else if (params.documentText?.trim()) {
    promptParts.push(
      'CLIENT DOCUMENT TEXT TO ANALYZE:',
      params.documentText.trim().slice(0, 25_000),
      'Extract all structured Brand Brain fields, Brand Knowledge Base details, and any explicitly mentioned visual/color guidelines into the structured JSON.'
    );
  } else {
    throw new Error('Dokumen PDF atau teks Company Profile wajib diisi.');
  }

  parts.push({ text: promptParts.filter(Boolean).join('\n\n') });

  const raw = await generateStructuredJson<RawBrandDocumentIngestResult>({
    agent: 'researcher',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 45_000,
    totalBudgetMs: 52_000,
    systemInstruction,
    contents: { parts },
    schema: brandDocumentIngestSchema,
  });

  const fallbackCategory: BrandKnowledgeDocCategory =
    params.categoryHint && params.categoryHint !== 'auto'
      ? params.categoryHint
      : 'company-profile';

  const normalizedCategory = normalizeKnowledgeCategory(raw.category, fallbackCategory);

  const cleanHandle = (raw.extractedVisualIdentity?.detectedHandle || '').trim();
  const normalizedHandle = cleanHandle
    ? (cleanHandle.startsWith('@') ? cleanHandle : `@${cleanHandle.replace(/^@+/, '')}`).slice(
        0,
        48
      )
    : undefined;

  const hasValidVisual =
    Boolean(raw.hasVisualIdentity) &&
    Boolean(raw.extractedVisualIdentity?.primaryColor?.trim()) &&
    /^#?[0-9a-fA-F]{6}$/.test(raw.extractedVisualIdentity?.primaryColor?.trim() || '');

  const extractedVisualIdentity = hasValidVisual && raw.extractedVisualIdentity
    ? {
        primaryColor: sanitizeHexColor(
          raw.extractedVisualIdentity.primaryColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor
        ),
        secondaryColor: sanitizeHexColor(
          raw.extractedVisualIdentity.secondaryColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
        ),
        accentColor: sanitizeHexColor(
          raw.extractedVisualIdentity.accentColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.accentColor
        ),
        textColor: sanitizeHexColor(
          raw.extractedVisualIdentity.textColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.textColor
        ),
        fontStyle: normalizeFontStyle(raw.extractedVisualIdentity.fontStyle),
        layoutStyle: normalizeLayoutStyle(raw.extractedVisualIdentity.layoutStyle),
        detectedHandle: normalizedHandle,
      }
    : undefined;

  const defaultTitle = params.fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Dokumen Brand';

  return {
    docTitle: (raw.docTitle || defaultTitle).trim().slice(0, 140),
    category: normalizedCategory,
    brandName: (raw.brandName || '').trim().slice(0, 120) || undefined,
    industryNiche: (raw.industryNiche || '').trim().slice(0, 180) || undefined,
    productDetails: (raw.productDetails || '').trim().slice(0, 2000) || undefined,
    usp: (raw.usp || '').trim().slice(0, 1200) || undefined,
    targetAudience:
      raw.targetAudience &&
      (raw.targetAudience.demographics?.trim() ||
        raw.targetAudience.psychographics?.trim() ||
        (Array.isArray(raw.targetAudience.corePainPoints) && raw.targetAudience.corePainPoints.length > 0))
        ? {
            demographics: (raw.targetAudience.demographics || '').trim().slice(0, 700),
            psychographics: (raw.targetAudience.psychographics || '').trim().slice(0, 700),
            corePainPoints: cleanStringList(raw.targetAudience.corePainPoints, 8, 220),
          }
        : undefined,
    toneOfVoice:
      raw.toneOfVoice &&
      (raw.toneOfVoice.style?.trim() ||
        (Array.isArray(raw.toneOfVoice.doUse) && raw.toneOfVoice.doUse.length > 0) ||
        (Array.isArray(raw.toneOfVoice.avoidWords) && raw.toneOfVoice.avoidWords.length > 0))
        ? {
            style: (raw.toneOfVoice.style || '').trim().slice(0, 400),
            doUse: cleanStringList(raw.toneOfVoice.doUse, 8, 180),
            avoidWords: cleanStringList(raw.toneOfVoice.avoidWords, 8, 140),
          }
        : undefined,
    competitors: cleanStringList(raw.competitors, 8, 120),
    defaultLanguage: raw.defaultLanguage === 'en' ? 'en' : 'id',
    brandStoryAndOverview: (raw.brandStoryAndOverview || '').trim().slice(0, 1600),
    brandValues: cleanStringList(raw.brandValues, 10, 180),
    taglines: cleanStringList(raw.taglines, 8, 180),
    keyProductsOrServices: cleanStringList(raw.keyProductsOrServices, 12, 220),
    visualAndPhotoGuidelines: (raw.visualAndPhotoGuidelines || '').trim().slice(0, 1200),
    keyFactsAndProofPoints: cleanStringList(raw.keyFactsAndProofPoints, 12, 240),
    extractedVisualIdentity,
    extractionNotes: (raw.extractionNotes || 'Ekstraksi dokumen selesai.').trim().slice(0, 500),
  };
}

function photoModeDirective(mode: PhotoPromptMode): string {
  switch (mode) {
    case 'product-staging':
      return [
        'MODE: PRODUCT STAGING (IMAGE-TO-IMAGE IN GEMINI APP / GOOGLE FLOW).',
        'Every prompt MUST instruct the image model to keep the user-uploaded product photo 100% intact (exact shape, packaging, typography on label, proportions, and colors) while transforming ONLY the environment, tabletop surface, background depth, props, and commercial studio lighting.',
        'Provide a clear productAttachTip telling the user to attach their real product photo before pasting the prompt.',
      ].join(' ');
    case 'editorial-lifestyle':
      return [
        'MODE: EDITORIAL LIFESTYLE / CANDID HUMAN-FIRST PHOTOGRAPHY.',
        'Craft authentic, natural documentary/editorial photography (35mm or 50mm lens, realistic daylight, natural candid human interaction or studio BTS vibe — zero glossy plastic AI look). Default to authentic contemporary Indonesian people and realistic modern Indonesian urban, cafe, creative studio, or artisan settings.',
      ].join(' ');
    case 'flatlay-minimal':
      return [
        'MODE: MINIMALIST FLATLAY / OVERHEAD STUDIO COMPOSITION.',
        'Craft clean top-down (90-degree overhead) or crisp minimalist tabletop photography with generous uncluttered negative space and subtle props matching the brand color palette.',
      ].join(' ');
    case 'documentary-nusantara':
      return [
        'MODE: DOCUMENTARY & TRAVEL NUSANTARA (FUJIFILM EDITORIAL FIELD PHOTOGRAPHY).',
        'Act as a National Geographic / Kinfolk Indonesian Field Photojournalist — NOT a commercial studio tabletop photographer.',
        'STRICTLY AVOID commercial desk setups, laptops, marketing props, color swatch cards, glossy studio strobes, or generic Western stock aesthetics.',
        'Craft deeply atmospheric, authentic on-location Indonesian photography: Fujifilm Classic Chrome / Pro 400H warm earthy film color grading, subtle natural 35mm film grain, golden-hour or misty tropical morning daylight, authentic Indonesian geography (volcanic highlands, archipelago waters, mist-draped forests, traditional woven textiles, weathered timber/andesite heritage textures, natural spice harvests, traditional wooden vessels), and respectful candid Indonesian local people/artisans.',
        'CRITICAL REAL-LANDMARK AUTHENTICITY GUARDRAIL: If the active slide mentions a specific real-world Indonesian landmark, protected heritage site, or historical "Dulu vs Sekarang" archive (e.g., Kelimutu crater, Wae Rebo Mbaru Niang, Borobudur, Benteng Belgica, specific Kota Tua building), NEVER pretend AI can fabricate an exact archival replica; focus the generated prompts on atmospheric regional context, natural environment, authentic cultural craft/human details, and in productAttachTip explicitly advise using real verified field/archive photography from Folder Pustaka Google Drive for exact landmark proof.',
      ].join(' ');
    default:
      return [
        'MODE: POSTER BACKGROUND PHOTOGRAPHY (READY FOR TEXT OVERLAY).',
        'Craft atmospheric, high-craft commercial photography designed specifically as a clean background behind typography overlays, with intentional negative space and smooth tonal depth so white/brand headlines stay effortlessly legible.',
      ].join(' ');
  }
}

function layoutSpaceDirective(layoutContext: string, aspectRatio: ImageAspectRatio): string {
  if (layoutContext === 'reels-safe-zone' || aspectRatio === '9:16') {
    return 'ASPECT RATIO 9:16 (Vertical Reels/Story Cover): Keep the main subject softly framed with clean breathing space in the middle band and avoid cluttered details near the bottom 25% and right edge.';
  }
  if (layoutContext === 'carousel-split-top') {
    return `ASPECT RATIO ${aspectRatio} (Carousel Split-Top Photo Frame): The image will be placed in a crisp horizontal/upper photo window above a text card, so keep the key subject centered and immediately recognizable without needing large dark text space.`;
  }
  if (layoutContext === 'carousel-full-bg') {
    return `ASPECT RATIO ${aspectRatio} (Carousel Full-Bleed Background): Keep the main visual subject in the upper-middle third and leave darker/softer uncluttered space in the lower half for slide typography.`;
  }
  return `ASPECT RATIO ${aspectRatio} (Single Poster Canvas): Compose with intentional uncluttered negative space (upper or lower third depending on the concept) so bold headline and CTA button sit cleanly without visual clutter.`;
}

function buildCharacterDnaPromptBlock(character?: BrandCharacterAsset): string {
  if (!character || !character.dnaPromptEn?.trim()) return '';
  return [
    `LOCKED CHARACTER ASSET (MUST USE CONSISTENTLY WHENEVER A HUMAN SUBJECT APPEARS):`,
    `- Character Name & Role: ${character.name}${character.roleLabel ? ` (${character.roleLabel})` : ''}`,
    `- Exact Visual Identity DNA (EN): ${character.dnaPromptEn.trim()}`,
    character.wardrobeSignature?.trim()
      ? `- Wardrobe Signature: ${character.wardrobeSignature.trim()}`
      : '',
    character.antiDriftRules?.trim()
      ? `- Anti-Drift Preservation Rules: ${character.antiDriftRules.trim()}`
      : '',
    character.referenceHint?.trim()
      ? `- User Reference Photo Location: ${character.referenceHint.trim()}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function slideRoleDirective(
  slideRole?: 'cover' | 'content' | 'cta' | 'single',
  slideIndex?: number,
  slideTotal?: number
): string {
  const pos =
    typeof slideIndex === 'number' && typeof slideTotal === 'number' && slideTotal > 1
      ? ` (Slide ${slideIndex + 1} of ${slideTotal})`
      : '';
  if (slideRole === 'cover') {
    return `SLIDE ROLE — CAROUSEL COVER${pos}: This is the scroll-stopping hook visual. Dramatize the core tension, promise, or bold contrast of the COVER HEADLINE in under 1 second using a strong visual hook, unmistakable niche props, or visual metaphor—never a bland generic stock office pose.`;
  }
  if (slideRole === 'cta') {
    return `SLIDE ROLE — CLOSING / CTA SLIDE${pos}: Create a warm, high-trust closing scene that naturally invites action (consultation, DM, save, or collaboration)—such as a confident, welcoming Indonesian creative practitioner/studio scene, finished portfolio/product showcase, or warm hospitality moment aligned with the offer.`;
  }
  if (slideRole === 'content') {
    return `SLIDE ROLE — CAROUSEL BODY POINT${pos}: Focus 90% on illustrating THIS SPECIFIC SLIDE'S HEADLINE & SUB-COPY—DO NOT repeat a generic Cover portrait. Translate this slide's single specific lesson/argument into tangible physical props, real craft action, or a visual metaphor unique to this point.`;
  }
  return `SLIDE ROLE — STANDALONE VISUAL POSTER: Deliver a complete, unmistakable visual story that communicates the main headline and offer immediately even before the viewer finishes reading the text.`;
}

export async function runPhotoPromptDirector(params: {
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
}): Promise<PhotoPromptDirectorOutput> {
  const visual = getBrandVisualIdentity(params.brand);
  const aspectRatio: ImageAspectRatio =
    params.aspectRatio === '1:1' ||
    params.aspectRatio === '4:5' ||
    params.aspectRatio === '9:16' ||
    params.aspectRatio === '16:9'
      ? params.aspectRatio
      : '4:5';
  const mode: PhotoPromptMode =
    params.mode === 'product-staging' ||
    params.mode === 'editorial-lifestyle' ||
    params.mode === 'flatlay-minimal' ||
    params.mode === 'documentary-nusantara'
      ? params.mode
      : 'poster-background';
  const isDocumentaryNusantara = mode === 'documentary-nusantara';

  const characterBlock = buildCharacterDnaPromptBlock(params.characterAsset);
  const characterDirective = characterBlock
    ? `CHARACTER CONSISTENCY LOCK ACTIVE (${params.characterAsset?.name}): Whenever a concept features a human subject (and make at least 2 of the 3 concepts feature this exact character clearly unless the mode is strictly flatlay), embed their EXACT Visual Identity DNA (EN), Wardrobe Signature, and Anti-Drift Rules naturally inside geminiPromptEn (and reflect the exact same look in geminiPromptId). Begin or anchor the prompt with "Featuring the exact same person from the attached reference photo: ..." and in productAttachTip explicitly remind the user to attach their reference photo of ${params.characterAsset?.name} in Gemini / Whisk / Google Flow so facial likeness stays 90%+ consistent.`
    : '';

  const systemInstruction = [
    isDocumentaryNusantara
      ? 'You are an Award-Winning National Geographic & Kinfolk Documentary Travel Photojournalist specializing in authentic Indonesian Nusantara landscapes, heritage, and local human stories.'
      : 'You are an Award-Winning Commercial Photography Art Director & Visual Storytelling Prompt Engineer for Instagram & Social Media.',
    'Your job is to craft 3 distinct, ultra-specific, copy-paste-ready photo generation prompts for Google Gemini App / Google Flow (Imagen / Nano Banana) that genuinely TELL THE STORY of the active slide/post—never generic pretty stock filler.',
    photoModeDirective(mode),
    layoutSpaceDirective(params.layoutContext || 'poster-full', aspectRatio),
    slideRoleDirective(params.slideRole, params.slideIndex, params.slideTotal),
    characterDirective,
    'CRITICAL PROMPT ENGINEERING & VISUAL RELEVANCE RULES:',
    '0. ANTI-GENERIC STORYTELLING MANDATE (TOP PRIORITY):',
    isDocumentaryNusantara
      ? '   - STRICTLY AVOID generic commercial studio scenes, office desks, laptops, neon colors, overly HDR tourist-brochure skies, or European/Western landscapes.'
      : '   - STRICTLY AVOID generic filler scenes like "a person sitting at a desk staring vaguely at blank paper/laptop" with zero connection to the headline.',
    isDocumentaryNusantara
      ? '   - FIRST dissect the ACTIVE SLIDE HEADLINE and SUB-COPY to identify the exact Indonesian region, ecological environment, cultural heritage, craft process, or human story (e.g., Flores misty highlands, Maluku nutmeg spices, Sumba natural-dye ikat weaving, Bugis-Konjo wooden boat joinery, heritage stone textures, archipelago morning light).'
      : '   - FIRST dissect the ACTIVE SLIDE HEADLINE and SUB-COPY to identify the exact core theme, tension, process, or outcome (e.g., "sistem feed yang menjual" -> physical grid of curated photo prints arranged in a clean 3x3 modular layout on a warm studio table, studio lighting & color swatch cards, real product props arranged with precision; "behind the scenes kurasi" -> hands comparing tactile photo prints, camera lens, palette cards; "kesalahan umum / masalah" -> subtle visual contrast between disorganized cluttered props vs structured intentional composition).',
    isDocumentaryNusantara
      ? '   - Translate facts, coordinates, history, and cultural insight into TANGIBLE, ON-LOCATION PHOTOJOURNALISTIC VISUALS (real Indonesian terrain, misty daylight, weathered timber/stone, local artisan hands, natural raw materials, wooden vessels, warm earthy Fujifilm color palette)—NEVER rely on readable words/maps/UI text inside the image.'
      : '   - Translate abstract marketing/business concepts into TANGIBLE, PHOTOGRAPHABLE NON-TEXT VISUALS (props, hands-on craft, lighting gear, structured grid layouts of image prints, product objects, physical textures, human expressions & purposeful action)—NEVER rely on readable words/charts/UI text inside the image.',
    '   - Treat ACTIVE SLIDE HEADLINE & SUB-COPY as the 90% primary visual brief; use FULL CONTENT CONTEXT only to understand the overarching topic so each carousel slide gets a genuinely distinct, content-accurate scene.',
    '1. NEVER put poster headlines, captions, logos, watermarks, UI text, or gibberish letters inside the generated photo. Every geminiPromptEn MUST explicitly end with: "Aspect ratio ' +
      aspectRatio +
      (isDocumentaryNusantara
        ? '. Authentic documentary film photography, shot on Fujifilm 35mm full-frame camera, natural earthy tones, subtle film grain. Strictly NO text, NO typography, NO letters, NO watermark, NO logos."'
        : '. Photorealistic, shot on professional full-frame camera. Strictly NO text, NO typography, NO letters, NO watermark, NO logos." (except in product-staging where the uploaded product packaging itself remains intact).'),
    '2. DEFAULT INDONESIAN HUMAN SUBJECTS (MANDATORY): Whenever ANY concept includes people, a model, founder, customer, artisan, local keeper, or human hands (in ANY mode, including both geminiPromptEn and geminiPromptId), ALWAYS explicitly describe authentic Indonesian people with region-appropriate natural attire, warm Indonesian skin tones, and realistic Indonesian surroundings. NEVER leave human descriptions generic like "a young woman" or "a craftsman" because image models default to Western/European faces. Only use another nationality/ethnicity if the user explicitly asks for it in USER EXTRA ART DIRECTION REQUEST.',
    '3. Harmonize lighting, props, and surface tones subtly with the client Brand Visual Identity HEX palette (' +
      `${visual.primaryColor}, ${visual.secondaryColor}, accent ${visual.accentColor}` +
      ') without looking artificially neon or oversaturated.',
    isDocumentaryNusantara
      ? '4. THREE GENUINELY DISTINCT DOCUMENTARY ARCHETYPES (DO NOT REPEAT THE SAME ANGLE 3 TIMES):'
      : '4. THREE GENUINELY DISTINCT STORYTELLING ARCHETYPES (DO NOT REPEAT THE SAME POSE 3 TIMES):',
    isDocumentaryNusantara
      ? '   - Concept 1 (Atmospheric Nusantara Landscape / Sense of Place): Wide or mid-wide 35mm editorial view of the Indonesian landscape, archipelago coastline, misty highlands, or regional architectural atmosphere in soft golden-hour or morning light, with generous clean negative space in mist/sky/shadow for magazine typography.'
      : '   - Concept 1 (Visual Metaphor / Conceptual Hook): A clever, unmistakable visual metaphor or symbolic tabletop/studio scene that immediately communicates the slide message even if the text overlay were hidden.',
    isDocumentaryNusantara
      ? '   - Concept 2 (Penjaga Budaya / Local Indonesian Human-in-Environment): Respectful, candid eye-level photojournalistic shot of authentic Indonesian local people, artisans, elders, or field explorers naturally engaged in the slide subject within their real regional environment (zero posed stock look).'
      : '   - Concept 2 (Human Action + Niche Props): Authentic Indonesian practitioner/subject actively doing a concrete, recognizable task directly tied to this slide headline & sub-copy, surrounded by unmistakable niche props.',
    isDocumentaryNusantara
      ? '   - Concept 3 (Tactile Cultural / Natural Macro Detail): Intimate documentary close-up of weathered heritage textures, hands crafting traditional weaving/woodwork, raw Indonesian spices, volcanic stone, or tropical foliage in directional natural light with calm negative space for text readability.'
      : '   - Concept 3 (Editorial Close-Up / Tactile Craft Detail): Tight macro/editorial angle highlighting hands, craft tools, product textures, or dramatic light/shadow contrast that reinforces the slide point while leaving clean negative space for typography.',
    '5. In moodAndComposition, explicitly explain in 1–2 crisp sentences HOW the chosen scene & props directly represent this exact slide headline/message (plus where negative space sits for text readability).',
    '6. Write artDirectionSummary, conceptTitle, moodAndComposition, and productAttachTip in ' +
      languageLabel(params.language) +
      '.',
    '7. Write geminiPromptEn in crisp, natural, cinematic English (best accuracy in Gemini/Flow) AND geminiPromptId in natural Bahasa Indonesia.',
    '8. Set recommendedCropFocus to strictly "top", "center", or "bottom" based on where the focal subject sits.',
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    formatBrandBrainContext(params.brand),
    characterBlock,
    `BRAND VISUAL PALETTE: Primary ${visual.primaryColor}, Secondary ${visual.secondaryColor}, Accent ${visual.accentColor}, Layout ${visual.layoutStyle}, Font ${visual.fontStyle}.`,
    `TARGET PLATFORM / CHANNEL: ${params.channel}`,
    params.contentTitle ? `OVERALL POST / CAROUSEL THEME: ${params.contentTitle}` : '',
    params.slideRole
      ? `ACTIVE SLIDE ROLE: ${params.slideRole.toUpperCase()}${
          typeof params.slideIndex === 'number' && typeof params.slideTotal === 'number'
            ? ` (Slide ${params.slideIndex + 1} of ${params.slideTotal})`
            : ''
        }`
      : '',
    `PRIMARY VISUAL BRIEF — ACTIVE SLIDE HEADLINE: ${params.headline}`,
    params.subcopy ? `PRIMARY VISUAL BRIEF — ACTIVE SLIDE SUB-COPY / MESSAGE: ${params.subcopy}` : '',
    params.itemBody
      ? `BACKGROUND CONTENT CONTEXT (reference only; prioritize the ACTIVE SLIDE HEADLINE & SUB-COPY above):\n${params.itemBody.slice(0, 900)}`
      : '',
    params.customDirection?.trim()
      ? `USER EXTRA ART DIRECTION REQUEST: ${params.customDirection.trim()}`
      : '',
    'Generate 3 distinct, story-driven, non-generic photo prompt concepts that unmistakably represent the ACTIVE SLIDE HEADLINE & SUB-COPY.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{
    artDirectionSummary: string;
    concepts: PhotoPromptConcept[];
  }>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 28_000,
    totalBudgetMs: 36_000,
    systemInstruction,
    userPrompt,
    schema: photoPromptDirectorSchema,
  });

  const normalizedConcepts: PhotoPromptConcept[] = Array.isArray(raw.concepts)
    ? raw.concepts
        .filter((c) => c && typeof c.geminiPromptEn === 'string' && c.geminiPromptEn.trim())
        .slice(0, 3)
        .map((c) => {
          const focusRaw = String(c.recommendedCropFocus || '').toLowerCase();
          const recommendedCropFocus: 'top' | 'center' | 'bottom' =
            focusRaw === 'top' || focusRaw === 'bottom' ? focusRaw : 'center';
          return {
            conceptTitle: (c.conceptTitle || 'Konsep Visual').trim().slice(0, 110),
            moodAndComposition: (c.moodAndComposition || '').trim().slice(0, 320),
            geminiPromptEn: c.geminiPromptEn.trim().slice(0, 1400),
            geminiPromptId: (c.geminiPromptId || c.geminiPromptEn).trim().slice(0, 1400),
            productAttachTip: (c.productAttachTip || '').trim().slice(0, 260),
            recommendedCropFocus,
          };
        })
    : [];

  return {
    aspectRatio,
    mode,
    artDirectionSummary: (raw.artDirectionSummary || '').trim().slice(0, 420),
    concepts: normalizedConcepts,
  };
}

export async function runArticleToReelsConverter(params: {
  brand: BrandBrain;
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword?: string;
  durationSec: ArticleToReelsDuration;
  mode: ArticleToReelsMode;
  customFocus?: string;
  language: OutputLanguage;
}): Promise<ArticleToReelsOutput> {
  const durationSec: ArticleToReelsDuration =
    params.durationSec === 45 || params.durationSec === 90 ? params.durationSec : 60;
  const mode: ArticleToReelsMode =
    params.mode === 'series-3-part' ? 'series-3-part' : 'single-core';

  const wordTarget =
    durationSec === 45
      ? { min: 90, max: 115, desc: '45 seconds (~90–115 spoken words excluding visual cues)' }
      : durationSec === 90
      ? { min: 185, max: 225, desc: '90 seconds (~185–225 spoken words excluding visual cues)' }
      : { min: 125, max: 155, desc: '60 seconds (~125–155 spoken words excluding visual cues)' };

  const modeDirective =
    mode === 'series-3-part'
      ? [
          'CONVERSION MODE: SERIES 3 PART (RETURN EXACTLY 3 CONNECTED EPISODES).',
          '- Preserve the FULL intellectual depth of the SEO article by splitting it into 3 cohesive short-form episodes so nothing feels rushed or shallow:',
          '  * Part 1: Masalah Nyata, Mitos, & Pergeseran Sudut Pandang (open sharp, build curiosity, end with a natural bridge to Part 2).',
          '  * Part 2: Kerangka Berpikir, Data/Bukti Utama, & Penjelasan Inti (deliver the deepest insight/comparison from the article).',
          '  * Part 3: Langkah Praktis, Kesalahan Umum yang Harus Dihindari, & Penutup Aplikatif (memorable takeaway + natural discussion/save CTA).',
          `- Each of the 3 episodes MUST stay tight around ${wordTarget.desc} so each episode is truly filmable in ${durationSec}s.`,
        ].join('\n')
      : [
          'CONVERSION MODE: 1 VIDEO INTISARI PADAT (RETURN EXACTLY 1 EPISODE).',
          '- Distill the single strongest thesis, the 2–3 most insightful reasoning points, and the sharpest analogy/data point from the SEO article into ONE deeply authoritative short-form video.',
          `- Keep total spoken words strictly around ${wordTarget.desc} (calibrated to a calm, clear ~130 words/min speaking pace).`,
        ].join('\n');

  const personalVoiceNote = isPersonalBrand(params.brand)
    ? `PERSONAL BRAND SPEAKING VOICE: Speak in natural first-person (${params.brand.personalProfile?.pronoun || 'aku'}) with calm, grounded practitioner authority—like explaining directly to a smart colleague over coffee. Avoid loud clickbait shouting or robotic textbook stiffness.`
    : isCommunityBrand(params.brand)
      ? 'COMMUNITY / ORGANIZATION SPEAKING VOICE: Speak with a warm, inclusive, collaborative collective voice ("Kami/Kita") representing the community and local ecosystem—inviting dialogue, pride, and shared participation rather than commercial sales hype.'
      : 'BRAND SPEAKING VOICE: Speak with calm, authoritative, structured clarity aligned with the Brand Brain Tone of Voice. Avoid cheesy clickbait hype or stiff written-essay phrasing.';

  const systemInstruction = [
    'You are an Elite Short-Form Documentary & Educational Video Scriptwriter specializing in adapting deep long-form SEO articles into high-retention Instagram Reels & TikTok talking-head scripts.',
    'CORE PRINCIPLE — DEPTH OVER HYPE:',
    '- The user loves the intellectual rigor, clear explanation flow, concrete data/analogies, and calm authoritative voice of their SEO Blog Article.',
    '- NEVER water down the insight into generic motivational fluff or loud clickbait ("OMG GUYS WAJIB TAU!!").',
    '- Instead, translate dense written blog prose into crisp, rhythmic SPOKEN LANGUAGE: shorter sentences, natural conversational transitions, one clear thought per line so the speaker can breathe and deliver smoothly on a Teleprompter.',
    personalVoiceNote,
    modeDirective,
    'MANDATORY TELEPROMPTER SCRIPT STRUCTURE (for every episode fullScriptMarkdown):',
    '1. Start with `[HOOK]` on its own line (or `[HOOK] <kalimat hook 0-3 detik>`), delivering a sharp, calm, curiosity-triggering opening line derived from the article.',
    '2. Follow with `[BODY]` and deliver the structured explanation in short, breathable spoken paragraphs (1–2 sentences per paragraph).',
    '3. Weave in 2–4 concise visual/editing cues on their own lines using `[TEKS LAYAR: ...]` or `[B-ROLL: ...]` to keep viewer retention high without cluttering spoken lines.',
    '4. End with `[CTA]` followed by a natural, non-pushy conversational closing (e.g., inviting reflection, save for later, or continuing to the next part).',
    '5. NEVER put alternative hook lists, word counts, or meta commentary inside `fullScriptMarkdown`—keep `fullScriptMarkdown` 100% clean for direct Teleprompter reading. Put the main hook + 2 alternative hooks inside `hookOptions`.',
    `6. Write all outputs strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const userPrompt = [
    formatBrandBrainContext(params.brand),
    `SOURCE SEO ARTICLE TITLE: ${params.articleTitle}`,
    params.seedKeyword ? `SEED KEYWORD / CORE TOPIC: ${params.seedKeyword}` : '',
    `TARGET VIDEO DURATION PER EPISODE: ${durationSec} seconds (${wordTarget.min}–${wordTarget.max} spoken words).`,
    params.customFocus?.trim()
      ? `USER EXTRA FOCUS REQUEST: ${params.customFocus.trim()}`
      : '',
    `SOURCE SEO BLOG ARTICLE (DISTILL & ADAPT THIS EXACT DEPTH INTO SPOKEN REELS/TIKTOK):\n${params.articleMarkdown.slice(0, 14_000)}`,
    mode === 'series-3-part'
      ? 'Convert this article into a deeply insightful 3-part Reels/TikTok script series ready for Teleprompter.'
      : 'Convert this article into 1 deeply insightful, condensed Reels/TikTok talking-head script ready for Teleprompter.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{
    adaptationStrategy: string;
    episodes: ArticleToReelsEpisode[];
  }>({
    agent: 'seo',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 36_000,
    totalBudgetMs: 45_000,
    systemInstruction,
    userPrompt,
    schema: articleToReelsSchema,
  });

  const expectedCount = mode === 'series-3-part' ? 3 : 1;
  const normalizedEpisodes: ArticleToReelsEpisode[] = Array.isArray(raw.episodes)
    ? raw.episodes
        .filter((ep) => ep && typeof ep.fullScriptMarkdown === 'string' && ep.fullScriptMarkdown.trim())
        .slice(0, expectedCount)
        .map((ep, idx) => ({
          partNumber: Number.isFinite(Number(ep.partNumber)) ? Number(ep.partNumber) : idx + 1,
          partLabel:
            (ep.partLabel || '').trim().slice(0, 80) ||
            (mode === 'series-3-part' ? `Part ${idx + 1}` : 'Video Intisari'),
          title: (ep.title || params.articleTitle).trim().slice(0, 140),
          angleSummary: (ep.angleSummary || '').trim().slice(0, 280),
          estimatedDurationSec:
            Number.isFinite(Number(ep.estimatedDurationSec)) && Number(ep.estimatedDurationSec) >= 20
              ? Math.min(180, Math.round(Number(ep.estimatedDurationSec)))
              : durationSec,
          hookOptions: Array.isArray(ep.hookOptions)
            ? ep.hookOptions
                .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
                .map((h) => h.trim().slice(0, 240))
                .slice(0, 3)
            : [],
          fullScriptMarkdown: ep.fullScriptMarkdown.trim(),
          caption: (ep.caption || '').trim().slice(0, 1600),
          hashtags: Array.isArray(ep.hashtags)
            ? ep.hashtags
                .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
                .map((t) => (t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`))
                .slice(0, 10)
            : [],
        }))
    : [];

  if (normalizedEpisodes.length === 0) {
    throw new GeminiApiError(
      'Model tidak menghasilkan naskah Reels/TikTok yang valid. Silakan coba konversi ulang.',
      502,
      true
    );
  }

  return {
    sourceArticleTitle: params.articleTitle.trim(),
    durationSec,
    mode,
    adaptationStrategy: (raw.adaptationStrategy || '').trim().slice(0, 420),
    episodes: normalizedEpisodes,
  };
}

export async function runBRollDirector(params: {
  brand?: BrandBrain;
  title: string;
  inputMode: BRollInputMode;
  sourceText: string;
  aspectRatio: BRollAspectRatio;
  visualStyle: BRollVisualStyle;
  customDirection?: string;
  characterAsset?: BrandCharacterAsset;
  language: OutputLanguage;
}): Promise<BRollDirectorOutput> {
  const inputMode: BRollInputMode = params.inputMode === 'srt' ? 'srt' : 'script';
  const aspectRatio: BRollAspectRatio = params.aspectRatio === '16:9' ? '16:9' : '9:16';
  const visualStyle: BRollVisualStyle =
    params.visualStyle === 'clean-studio-commercial' ||
    params.visualStyle === 'editorial-lifestyle'
      ? params.visualStyle
      : 'cinematic-documentary';

  const visual = params.brand ? getBrandVisualIdentity(params.brand) : DEFAULT_BRAND_VISUAL_IDENTITY;

  const styleGuide =
    visualStyle === 'clean-studio-commercial'
      ? 'VISUAL STYLE: Clean Studio Commercial — crisp studio lighting, refined tabletop/product textures, controlled smooth dolly/slider movements, polished agency-grade aesthetic.'
      : visualStyle === 'editorial-lifestyle'
      ? 'VISUAL STYLE: Editorial Lifestyle — warm natural window light, cozy modern Indonesian workspace/cafe/home textures, shallow depth of field, authentic human everyday moments.'
      : 'VISUAL STYLE: Cinematic Documentary — authentic behind-the-scenes practitioner atmosphere, dramatic natural contrast, purposeful handheld or slow push-in camera motion, grounded realism (never glossy stock-photo cheese).';

  const ratioHint =
    aspectRatio === '9:16'
      ? 'Vertical 9:16 frame (Reels / TikTok / Shorts) — compose centrally with safe top/bottom margins for captions.'
      : 'Widescreen 16:9 frame (YouTube) — cinematic horizontal framing with rule-of-thirds depth.';

  const timingRule =
    inputMode === 'srt'
      ? 'TIMING SOURCE: EXACT CAPCUT/DESCRIPT .SRT SUBTITLE TIMESTAMPS. Read the real timestamps in the SRT input and anchor every B-roll startTime/endTime accurately onto the exact spoken lines where visual cut-aways maximize retention.'
      : 'TIMING SOURCE: SPOKEN SCRIPT TEXT (calibrated to calm ~130 words/minute speaking pace). Estimate realistic MM:SS startTime and endTime intervals cleanly along the progression of the script.';

  const characterBlock = buildCharacterDnaPromptBlock(params.characterAsset);
  const characterDirective = characterBlock
    ? `CHARACTER CONSISTENCY LOCK ACTIVE (${params.characterAsset?.name}): Whenever ANY B-roll slot shows a person/host/creator/practitioner, cast THIS EXACT CHARACTER using their locked Visual Identity DNA (EN), Wardrobe Signature, and Anti-Drift Preservation Rules inside flowTextToVideoPromptEn (and reflect the same identity in flowPromptId). For close/medium shots showing their face clearly, prefer recommendedMode "image-to-video" and explicitly mention preserving the exact facial identity & wardrobe from the uploaded Google Flow Ingredients/Start Frame reference.`
    : '';

  const systemInstruction = [
    'You are an Award-Winning Short-Form Video Editor & Google Flow (Veo) AI Cinematography Director.',
    'Your job is to plan strategic, high-retention B-Roll cut-aways to overlay on a talking-head A-Roll video, and craft ready-to-paste Google Flow prompts.',
    styleGuide,
    `TARGET ASPECT RATIO: ${ratioHint}`,
    timingRule,
    characterDirective,
    'CRITICAL EDITORIAL & GOOGLE FLOW RULES:',
    '1. PACING DISCIPLINE: Plan 4 to 8 well-spaced B-roll slots (each 4–8 seconds long, ideal for Google Flow clip length). Do NOT cover 100% of the video—alternate A-Roll talking-head presence (for trust & eye contact) with purposeful B-Roll cut-aways every ~5–10 seconds when explaining abstract points, data, processes, or metaphors.',
    '2. DEFAULT INDONESIAN HUMAN SUBJECTS (MANDATORY): Whenever ANY B-roll scene includes people, hands, founders, creators, or customers, ALWAYS explicitly describe authentic Indonesian people (e.g., "authentic Indonesian creative entrepreneur in his early 30s", "Indonesian woman working at a modern studio desk", "Indonesian hands sketching...") with natural Indonesian features, warm skin tones, contemporary Indonesian attire, and modern Indonesian settings. Never default to generic Western/European subjects unless explicitly requested in USER EXTRA DIRECTION.',
    '3. DUAL GOOGLE FLOW PROMPTS PER SLOT:',
    `   - flowTextToVideoPromptEn: Crisp, cinematic English prompt ready to copy-paste into Google Flow Text-to-Video. Include subject, motion/action, camera move, lighting, subtle brand color mood (${visual.primaryColor} / ${visual.accentColor}), and explicitly end with: "Vertical ${aspectRatio === '9:16' ? '9:16' : '16:9 widescreen'} cinematic video, smooth natural motion, photorealistic, shot on cinema lens. Strictly NO text, NO subtitles, NO watermark, NO logos."`,
    '   - flowImageToVideoPromptEn: Crisp English motion-only prompt for Google Flow "Frames to Video" (when the creator uploads their own real product/studio photo as the first frame). Describe ONLY smooth camera motion (slow push-in, gentle pan, subtle parallax), ambient micro-motion (light shift, steam, subtle hand movement, bokeh drift), and keep the original subject/product 100% faithful without morphing.',
    '4. Set recommendedMode to "image-to-video" whenever showing the brand’s real product/packaging/workspace is crucial, and "text-to-video" for conceptual/atmospheric/illustration B-roll.',
    '5. Keep clipId strictly sequential: "BROLL_01", "BROLL_02", "BROLL_03", etc.',
    '6. Keep onScreenText punchy (2–5 words max) so it pops cleanly in CapCut/Premiere.',
    `7. Write pacingSummary, visualIntent, flowPromptId, onScreenText, and sfxSuggestion in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    params.brand ? formatBrandBrainContext(params.brand) : '',
    characterBlock,
    `VIDEO TITLE: ${params.title}`,
    `INPUT MODE: ${inputMode === 'srt' ? 'SRT Subtitle File with Timestamps' : 'Spoken Script Text'}`,
    params.customDirection?.trim()
      ? `USER EXTRA VISUAL DIRECTION: ${params.customDirection.trim()}`
      : '',
    `SOURCE CONTENT:\n${params.sourceText.slice(0, 16_000)}`,
    'Generate a clean, practical B-Roll & Google Flow Director shot plan with exact timestamps and copy-paste prompts.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{
    estimatedTotalDurationSec: number;
    pacingSummary: string;
    slots: BRollSlotItem[];
  }>({
    agent: 'seo',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 34_000,
    totalBudgetMs: 42_000,
    systemInstruction,
    userPrompt,
    schema: bRollDirectorSchema,
  });

  const normalizedSlots: BRollSlotItem[] = Array.isArray(raw.slots)
    ? raw.slots
        .filter((s) => s && typeof s.flowTextToVideoPromptEn === 'string' && s.flowTextToVideoPromptEn.trim())
        .slice(0, 10)
        .map((s, idx) => ({
          clipId:
            typeof s.clipId === 'string' && s.clipId.trim()
              ? s.clipId.trim().slice(0, 24)
              : `BROLL_${String(idx + 1).padStart(2, '0')}`,
          startTime: (s.startTime || '00:05').trim().slice(0, 12),
          endTime: (s.endTime || '00:10').trim().slice(0, 12),
          durationSec:
            Number.isFinite(Number(s.durationSec)) && Number(s.durationSec) >= 2
              ? Math.min(15, Math.round(Number(s.durationSec)))
              : 5,
          spokenAnchor: (s.spokenAnchor || '').trim().slice(0, 220),
          visualIntent: (s.visualIntent || '').trim().slice(0, 220),
          cameraMotion: (s.cameraMotion || 'Slow Dolly-In').trim().slice(0, 100),
          recommendedMode:
            String(s.recommendedMode || '').toLowerCase() === 'image-to-video'
              ? 'image-to-video'
              : 'text-to-video',
          flowTextToVideoPromptEn: s.flowTextToVideoPromptEn.trim().slice(0, 1200),
          flowImageToVideoPromptEn: (
            s.flowImageToVideoPromptEn ||
            'Smooth slow dolly-in camera movement with gentle natural light shift and subtle atmospheric depth, keeping the original subject completely steady and sharp.'
          )
            .trim()
            .slice(0, 900),
          flowPromptId: (s.flowPromptId || s.visualIntent || '').trim().slice(0, 800),
          onScreenText: (s.onScreenText || '').trim().slice(0, 80),
          sfxSuggestion: (s.sfxSuggestion || 'Soft whoosh').trim().slice(0, 80),
        }))
    : [];

  if (normalizedSlots.length === 0) {
    throw new GeminiApiError(
      'Model belum menghasilkan daftar slot B-Roll yang valid. Silakan coba lagi.',
      502,
      true
    );
  }

  return {
    inputMode,
    aspectRatio,
    visualStyle,
    estimatedTotalDurationSec:
      Number.isFinite(Number(raw.estimatedTotalDurationSec)) && Number(raw.estimatedTotalDurationSec) >= 10
        ? Math.min(3600, Math.round(Number(raw.estimatedTotalDurationSec)))
        : 60,
    pacingSummary: (raw.pacingSummary || '').trim().slice(0, 420),
    slots: normalizedSlots,
  };
}

export async function runPhotoToVideoPromptDirector(params: {
  image: { mimeType: string; base64Data: string };
  brand?: BrandBrain;
  aspectRatio: PhotoToVideoAspectRatio;
  style: PhotoToVideoStyle;
  customDirection?: string;
  contextNote?: string;
  characterAsset?: BrandCharacterAsset;
  language: OutputLanguage;
}): Promise<PhotoToVideoPromptOutput> {
  const aspectRatio: PhotoToVideoAspectRatio =
    params.aspectRatio === '16:9' || params.aspectRatio === '1:1' ? params.aspectRatio : '9:16';
  const style: PhotoToVideoStyle =
    params.style === 'product-commercial' ||
    params.style === 'lifestyle-alive' ||
    params.style === 'motion-animation'
      ? params.style
      : 'cinematic-camera';

  const styleDirective =
    style === 'product-commercial'
      ? 'MOTION STYLE: Product Commercial — refined slider/macro push-in, delicate studio specular light sweep, subtle steam/dust/water-droplet micro-motion where natural, keeping product shape, packaging, and label 100% locked and undeformed.'
      : style === 'lifestyle-alive'
      ? 'MOTION STYLE: Lifestyle & BTS Alive — natural handheld micro-movement, gentle breathing/blinking/subtle natural gesture if a person is present, warm ambient window light shift, authentic documentary feel.'
      : style === 'motion-animation'
      ? 'MOTION STYLE: Stylized Motion & Parallax Animation — layered foreground/background parallax separation, smooth zoom-out or reveal, subtle animated lighting/graphic energy suitable for stylized photos, posters, or illustrations.'
      : 'MOTION STYLE: Cinematic Camera — controlled filmic dolly-in, gentle lateral pan, or subtle rack focus with shallow depth of field and realistic 24fps cinema lens feel.';

  const ratioLabel =
    aspectRatio === '16:9'
      ? '16:9 widescreen'
      : aspectRatio === '1:1'
      ? '1:1 square'
      : '9:16 vertical';

  const characterBlock = buildCharacterDnaPromptBlock(params.characterAsset);
  const characterDirective = characterBlock
    ? `CHARACTER IDENTITY LOCK ACTIVE (${params.characterAsset?.name}): The person in this frame (or referenced via Google Flow Ingredients) is locked to the character profile below. Every flowPromptEn MUST explicitly keep facial identity, hairline, glasses/accessories, skin tone, and wardrobe 100% locked with zero face morphing (avoid fast head turns or drastic camera orbit behind the face). Mention in stabilityNote how to combine this photo with Google Flow Frames to Video / Ingredients to Video for ${params.characterAsset?.name}.`
    : '';

  const systemInstruction = [
    'You are an Elite AI Cinematographer & Google Flow (Veo) Image-to-Video ("Frames to Video") Prompt Engineer.',
    'The user has uploaded ONE real photo and wants 3 distinct, ultra-reliable Image-to-Video prompts to copy-paste into Google Flow ("Frames to Video") using this photo as the starting frame.',
    styleDirective,
    characterDirective,
    'CRITICAL IMAGE-TO-VIDEO RULES:',
    '1. OBSERVE FIRST, NEVER HALLUCINATE: Carefully inspect the actual uploaded photo—every motion cue MUST refer only to real objects, people, lighting, and depth layers visible in the photo. Never invent unrelated characters or objects.',
    '2. ANTI-MORPHING & SUBJECT PRESERVATION: In Image-to-Video, overly wild camera spins or fast limb movements cause faces/hands/products to warp. Always specify controlled, physically plausible motion (slow dolly, gentle pan, subtle parallax, delicate ambient movement) and explicitly preserve the exact subject, face, clothing, and product packaging from the reference frame.',
    '3. THREE DISTINCT VARIATIONS:',
    '   - Concept 1 (Subtle & Safest): Minimal, ultra-clean camera drift + delicate ambient light/micro-motion. Highest stability, zero risk of distortion.',
    '   - Concept 2 (Dynamic Cinematic): Richer purposeful camera movement + depth parallax + natural atmospheric motion for scroll-stopping Reels/TikTok energy.',
    '   - Concept 3 (Creative Reveal / Focal Shift): Distinct framing reveal, subtle rack-focus, or stylized lighting/parallax transition that gives a fresh editorial feel.',
    `4. Every flowPromptEn MUST be written in crisp, cinematic English optimized for Google Flow and end cleanly with: "Smooth 24fps natural motion, ${ratioLabel} framing, preserve exact subject, face, and details from the reference frame. Strictly NO added text, NO subtitles, NO watermarks."`,
    '5. If people appear in the photo, preserve their authentic appearance (and if adding any subtle ambient context, keep natural Indonesian visual realism consistent with the frame).',
    `6. Write photoAnalysis, conceptTitle, motionStyleLabel, whyItWorks, flowPromptId, audioSfxIdea, and stabilityNote in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const promptText = [
    params.brand ? formatBrandBrainContext(params.brand) : '',
    characterBlock,
    `TARGET VIDEO ASPECT RATIO: ${aspectRatio}`,
    params.contextNote?.trim() ? `CONTENT CONTEXT: ${params.contextNote.trim()}` : '',
    params.customDirection?.trim()
      ? `USER CUSTOM MOTION REQUEST: ${params.customDirection.trim()}`
      : '',
    'Inspect the attached photo closely and generate 3 distinct, high-stability Google Flow Image-to-Video ("Frames to Video") prompts.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<{
    photoAnalysis: string;
    concepts: PhotoToVideoConcept[];
  }>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 32_000,
    totalBudgetMs: 40_000,
    systemInstruction,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.image.mimeType,
            data: params.image.base64Data,
          },
        },
        { text: promptText },
      ],
    },
    schema: photoToVideoPromptSchema,
  });

  const normalizedConcepts: PhotoToVideoConcept[] = Array.isArray(raw.concepts)
    ? raw.concepts
        .filter((c) => c && typeof c.flowPromptEn === 'string' && c.flowPromptEn.trim())
        .slice(0, 3)
        .map((c, idx) => ({
          conceptTitle: (c.conceptTitle || `Konsep Gerak ${idx + 1}`).trim().slice(0, 110),
          motionStyleLabel: (c.motionStyleLabel || 'Slow Cinematic Motion').trim().slice(0, 90),
          durationSec:
            Number.isFinite(Number(c.durationSec)) && Number(c.durationSec) >= 3
              ? Math.min(12, Math.round(Number(c.durationSec)))
              : 6,
          whyItWorks: (c.whyItWorks || '').trim().slice(0, 260),
          flowPromptEn: c.flowPromptEn.trim().slice(0, 1400),
          flowPromptId: (c.flowPromptId || c.flowPromptEn).trim().slice(0, 1400),
          audioSfxIdea: (c.audioSfxIdea || 'Subtle ambient room tone').trim().slice(0, 140),
          stabilityNote: (
            c.stabilityNote ||
            'Unggah foto asli ini sebagai Start Frame di mode Frames to Video Google Flow.'
          )
            .trim()
            .slice(0, 220),
        }))
    : [];

  if (normalizedConcepts.length === 0) {
    throw new GeminiApiError(
      'Model belum menghasilkan prompt video untuk foto ini. Silakan coba analisis ulang.',
      502,
      true
    );
  }

  return {
    photoAnalysis: (raw.photoAnalysis || '').trim().slice(0, 420),
    aspectRatio,
    style,
    concepts: normalizedConcepts,
  };
}

export async function runCharacterDnaExtract(params: {
  images: Array<{ mimeType: string; base64Data: string }>;
  characterName: string;
  roleLabel?: string;
  brand?: BrandBrain;
  language: OutputLanguage;
}): Promise<CharacterDnaExtractResult> {
  const systemInstruction = [
    'You are an Expert AI Casting & Character Consistency Prompt Engineer for Google Gemini Imagen, Whisk, and Google Flow (Veo).',
    'The user uploaded 1 to 3 reference photos of ONE real person (or brand mascot/character) so they can reproduce this exact person consistently across future AI photos and videos.',
    'CRITICAL EXTRACTION RULES:',
    '1. OBSERVE OBJECTIVE, STABLE VISUAL TRAITS ONLY: Examine ethnicity/nationality (be accurate — e.g., Indonesian / Southeast Asian features if seen), apparent age range, face shape, skin tone, hair length/part/color/texture, eyebrow shape, eye shape, nose bridge, jawline, facial hair (or clean-shaven), glasses/hijab/signature accessories, and general build.',
    '2. IGNORE TEMPORARY BACKGROUND/POSE: Do NOT lock temporary backgrounds, awkward lighting, or camera angle into dnaPromptEn so this Character DNA works cleanly in any new studio, cafe, or outdoor scene.',
    '3. WARDROBE SIGNATURE: Summarize the observed signature outfit aesthetic (or refine it slightly to harmonize with the brand palette if provided) into a repeatable wardrobe signature.',
    '4. ANTI-DRIFT RULES: Write concrete facial-identity lock cues that prevent AI video/image models from drifting toward generic Western faces, changing age, or altering hair/glasses.',
    '5. Respectful, accurate, neutral photographic description — never flattering exaggeration or stereotypes.',
    `6. Write dnaSummaryId and flowIngredientTip in ${languageLabel(params.language)}; write dnaPromptEn, wardrobeSignature, and antiDriftRules in crisp, natural English.`,
  ].join('\n');

  const textParts = [
    params.brand ? formatBrandBrainContext(params.brand) : '',
    `CHARACTER NAME: ${params.characterName}`,
    params.roleLabel?.trim() ? `ROLE / PERSONA IN CONTENT: ${params.roleLabel.trim()}` : '',
    `UPLOADED REFERENCE PHOTOS COUNT: ${params.images.length}`,
    'Analyze all attached reference photos of this single person and extract a reusable, high-consistency Character DNA Lock profile.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<CharacterDnaExtractResult>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 32_000,
    totalBudgetMs: 40_000,
    systemInstruction,
    contents: {
      parts: [
        ...params.images.slice(0, 3).map((img) => ({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64Data,
          },
        })),
        { text: textParts },
      ],
    },
    schema: characterDnaExtractSchema,
  });

  const dnaPromptEn = (raw.dnaPromptEn || '').trim().slice(0, 1200);
  if (!dnaPromptEn) {
    throw new GeminiApiError(
      'Model gagal mengekstrak deskripsi karakter dari foto. Pastikan wajah terlihat jelas dan coba lagi.',
      502,
      true
    );
  }

  return {
    dnaPromptEn,
    dnaSummaryId: (raw.dnaSummaryId || '').trim().slice(0, 600),
    wardrobeSignature: (raw.wardrobeSignature || '').trim().slice(0, 320),
    antiDriftRules: (raw.antiDriftRules || '').trim().slice(0, 420),
    flowIngredientTip: (
      raw.flowIngredientTip ||
      'Lampirkan 1–2 foto referensi asli karakter ini di mode Ingredients to Video Google Flow atau sebagai foto referensi di Gemini saat menempelkan prompt.'
    )
      .trim()
      .slice(0, 360),
  };
}

export async function runTextToAudioVoiceover(params: {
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
}): Promise<VoiceoverGenerateResult> {
  const ttsAi = getTtsAiClient();
  const preset =
    VOICEOVER_STYLE_PRESETS.find((p) => p.id === params.stylePreset) ?? VOICEOVER_STYLE_PRESETS[0];

  const langHint =
    params.language === 'en'
      ? 'Speak in natural fluent English.'
      : 'Speak naturally in fluent, clear Bahasa Indonesia (accent natural Indonesian).';

  const brandToneHint =
    params.stylePreset === 'brand-voice' && params.brand?.toneOfVoice?.style
      ? `Match this brand voice character: ${params.brand.toneOfVoice.style.slice(0, 180)}.`
      : '';

  const customHint = params.customStyleDirection?.trim()
    ? `Additional delivery direction: ${params.customStyleDirection.trim().slice(0, 220)}.`
    : '';

  const composedStyle = [preset.styleDirectionEn, brandToneHint, customHint, langHint]
    .filter(Boolean)
    .join(' ');

  const isDual = params.mode === 'dual';
  const modelName = isDual ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let response;
      let voiceSummary: string;

      if (isDual) {
        const speakerA = (params.speakerAName || 'Host').trim().replace(/[:\r\n]/g, '').slice(0, 28) || 'Host';
        let speakerB = (params.speakerBName || 'Partner').trim().replace(/[:\r\n]/g, '').slice(0, 28) || 'Partner';
        if (speakerB.toLowerCase() === speakerA.toLowerCase()) {
          speakerB = `${speakerB} 2`;
        }
        const voiceA = params.voiceName;
        const voiceB = params.secondaryVoiceName || (voiceA === 'Kore' ? 'Puck' : 'Kore');
        const turns = (params.dialogueTurns ?? [])
          .map((t) => ({
            speaker: t.speaker === 'B' ? 'B' : 'A',
            text: t.text.trim(),
          }))
          .filter((t) => t.text.length > 0);

        if (turns.length < 2) {
          throw new GeminiApiError(
            'Mode 2 Pembicara membutuhkan minimal 2 baris dialog.',
            400,
            false
          );
        }

        const parts = turns.map((turn) => {
          const speakerLabel = turn.speaker === 'A' ? speakerA : speakerB;
          const roleStyle =
            turn.speaker === 'A'
              ? `${composedStyle} Lead host role.`
              : `${composedStyle} Conversational co-host / guest role responding naturally.`;
          return {
            text: `${speakerLabel}: ${turn.text}`,
            speechMetadata: {
              speaker: speakerLabel,
              style: roleStyle,
            },
          };
        });

        response = await scheduleGeminiCall(
          () =>
            ttsAi.models.generateContent({
              model: modelName,
              contents: [{ role: 'user', parts }],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                      {
                        speaker: speakerA,
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceA } },
                      },
                      {
                        speaker: speakerB,
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceB } },
                      },
                    ],
                  },
                },
              },
            }),
          { label: `${modelName} dual-tts`, maxWaitMs: 15_000 }
        );
        voiceSummary = `${speakerA} (${voiceA}) & ${speakerB} (${voiceB}) · ${preset.label}`;
      } else {
        const spokenText = (params.text || '').trim();
        if (spokenText.length < 3) {
          throw new GeminiApiError('Masukkan teks narasi minimal 3 karakter.', 400, false);
        }

        response = await scheduleGeminiCall(
          () =>
            ttsAi.models.generateContent({
              model: modelName,
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: spokenText,
                      speechMetadata: {
                        style: composedStyle,
                      },
                    },
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: params.voiceName },
                  },
                },
              },
            }),
          { label: `${modelName} single-tts`, maxWaitMs: 15_000 }
        );
        voiceSummary = `${params.voiceName} · ${preset.label}`;
      }

      const candidateParts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = candidateParts.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        throw new GeminiApiError(
          'Model audio tidak mengembalikan data suara. Coba persingkat sedikit naskah atau ulangi beberapa saat lagi.',
          502,
          true
        );
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      // Unary Gemini 3.8 TTS default: 24kHz, mono, 16-bit PCM WAV (48,000 bytes/sec after 44-byte RIFF header)
      const pcmBytes = Math.max(0, wavBuffer.length - 44);
      const estimatedDurationSec = Math.max(1, Math.round(pcmBytes / 48000));

      return {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        modelUsed: modelName,
        voiceSummary,
        estimatedDurationSec,
        byteLength: wavBuffer.length,
      };
    } catch (err) {
      lastErr = err;
      if (err instanceof GeminiApiError && !err.retryable) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /\b(429|500|502|503|504|unavailable|overloaded|timeout)\b/i.test(msg);
      if (attempt === 0 && isTransient) {
        await sleep(900);
        continue;
      }
      if (err instanceof GeminiApiError) throw err;
      const status = /\b400\b|INVALID_ARGUMENT/i.test(msg)
        ? 400
        : /\b403\b|PERMISSION_DENIED/i.test(msg)
          ? 403
          : /\b429\b|RESOURCE_EXHAUSTED/i.test(msg)
            ? 429
            : 502;
      throw new GeminiApiError(
        `Gagal menghasilkan audio voiceover: ${msg.slice(0, 260)}`,
        status,
        isTransient
      );
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new GeminiApiError('Gagal menghasilkan audio voiceover.', 502, true);
}

function deriveHostMediaLabel(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function buildSearchHintFromNewsUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./i, '');
    const slugTokens = parsed.pathname
      .split(/[\/\-_]+/)
      .filter((tok) => tok.length >= 3 && !/^(baca|read|news|berita|artikel|detail|post|html|php|\d+)$/i.test(tok))
      .slice(0, 14)
      .join(' ');
    return slugTokens ? `"${slugTokens}" ${host}` : rawUrl;
  } catch {
    return rawUrl;
  }
}

function isThinOrBlockedArticleText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 180) return true;
  if (
    /(cannot access|unable to access|failed to fetch|access denied|403 forbidden|404 not found|paywall|cloudflare|tidak dapat mengakses|gagal membuka halaman)/i.test(
      trimmed.slice(0, 350)
    ) &&
    trimmed.length < 480
  ) {
    return true;
  }
  return false;
}

export async function runNewsToContentAgent(params: {
  brand: BrandBrain;
  newsUrl?: string;
  pastedText?: string;
  formats: NewsToContentFormat[];
  perspective: NewsToContentPerspective;
  includeSourceAttribution: boolean;
  customAngle?: string;
  language: OutputLanguage;
}): Promise<NewsToContentOutput> {
  const cleanUrl = (params.newsUrl ?? '').trim();
  const cleanPastedText = (params.pastedText ?? '').trim();
  const hostMediaHint = cleanUrl ? deriveHostMediaLabel(cleanUrl) : '';

  let extractedEvidence = '';
  let extractionMode: NewsToContentOutput['extractionMode'] = 'pasted_text';

  if (cleanUrl) {
    // 1. Primary grounded read via Gemini urlContext
    const urlReadPrompt = `Read this news article URL thoroughly: ${cleanUrl}

Extract ALL factual details strictly from the article without inventing anything:
- Exact headline & publisher/media name
- Publication date (if visible)
- Location, organization/community/government body involved
- Named leaders, spokespersons, and their direct quotes or key statements
- Concrete program details, steps, numbers, dates, and real impact on residents/community
- Any notable background context mentioned in the article

Write a clean, dense factual brief in ${languageLabel(params.language)}. If the page cannot be read or is blocked, clearly state "UNABLE_TO_READ_URL".`;

    const urlRes = await invokeGroundedGeneration({
      contents: urlReadPrompt,
      tool: 'urlContext',
      totalBudgetMs: 12_000,
    });

    if (
      urlRes.text &&
      !urlRes.text.includes('UNABLE_TO_READ_URL') &&
      !isThinOrBlockedArticleText(urlRes.text)
    ) {
      extractedEvidence = urlRes.text;
      extractionMode = cleanPastedText ? 'url_plus_text' : 'url_context';
    } else {
      // 2. Fallback grounded lookup via Google Search on the URL + headline slug
      const searchHint = buildSearchHintFromNewsUrl(cleanUrl);
      const searchPrompt = `Find and summarize the exact factual content of this news article:
URL: ${cleanUrl}
Search clue: ${searchHint}

Extract ONLY verifiable facts from this specific news article:
- Exact headline and media publisher (${hostMediaHint || 'media outlet'})
- Date, location, and organizations/communities involved
- Key named spokespersons/officials and what they stated
- Concrete program steps, pillars, and impact reported in the article

Write a clear factual brief in ${languageLabel(params.language)}. If no matching article facts are found, return "NO_ARTICLE_FOUND".`;

      const searchRes = await invokeGroundedGeneration({
        contents: searchPrompt,
        tool: 'googleSearch',
        totalBudgetMs: 11_000,
      });

      if (
        searchRes.text &&
        !searchRes.text.includes('NO_ARTICLE_FOUND') &&
        !isThinOrBlockedArticleText(searchRes.text)
      ) {
        extractedEvidence = searchRes.text;
        extractionMode = cleanPastedText ? 'url_plus_text' : 'google_search';
      }
    }
  }

  if (!extractedEvidence && !cleanPastedText) {
    throw new GeminiApiError(
      'Situs berita ini membatasi pembacaan otomatis. Silakan salin isi teks beritanya lalu tempel di kolom "Teks Berita Cadangan" di bawah agar konten tetap 100% akurat.',
      422,
      false
    );
  }

  const perspectiveInstruction =
    params.perspective === 'official_org'
      ? 'OFFICIAL ORGANIZATION / HUMAS / PENGURUS PERSPECTIVE: Speak proudly, clearly, and credibly on behalf of the organization/community/village, highlighting collective achievement and inviting participation.'
      : params.perspective === 'educational_highlight'
        ? 'EDUCATIONAL & REPLICATION PERSPECTIVE: Break down the success story into practical lessons, pillars, and actionable takeaways that other communities/readers can learn from or replicate.'
        : 'WARM COMMUNITY STORYTELLING PERSPECTIVE: Tell the story warmly and relatably from the community/citizen viewpoint—human, grounded, inspiring, and close to everyday life.';

  const attributionRule = params.includeSourceAttribution
    ? `SOURCE ATTRIBUTION REQUIRED: Politely credit the news outlet (${hostMediaHint || 'media sumber'}) in captions, WhatsApp broadcast, and article summary (e.g., "Dilansir dari ${hostMediaHint || 'media liputan'}"${cleanUrl ? ` and include the link ${cleanUrl} in WhatsApp broadcast / article summary` : ''}).`
    : 'SOURCE ATTRIBUTION OPTIONAL: Focus directly on the community/organization story without needing to repeat the media link in every post.';

  const formatSpecs: Record<NewsToContentFormat, string> = {
    carousel:
      '- "carousel" (mediaType: "carousel", channel: "Instagram", contentType: "Instagram Carousel (6 Slide)"): Write 6 crisp, high-impact slides formatted strictly as:\n  Slide 1 (Cover): <short punchy headline + 1-line teaser>\n\n  Slide 2: <context / real challenge from news>\n\n  Slide 3: <key action / pillar 1 from news>\n\n  Slide 4: <key action / pillar 2 or leader quote from news>\n\n  Slide 5: <real impact / proof from news>\n\n  Slide 6 (CTA): <community call-to-action + brief source credit if enabled>. Keep each slide concise so it fits beautifully on a 4:5 poster!',
    reels_script:
      '- "reels_script" (mediaType: "video", channel: "Instagram Reels & TikTok", contentType: "Script Video Pendek (45-60 dtk)"): Write a natural, breathable spoken teleprompter script using explicit [HOOK], [BODY], [B-ROLL: ...], and [CTA] markers. Put one short spoken thought per line so the creator can read smoothly on Teleprompter right away.',
    feed_caption:
      '- "feed_caption" (mediaType: "image", channel: "Instagram", contentType: "Feed Instagram & Facebook"): Write a scannable, engaging social media caption (strong opening hook, 2-3 short paragraphs + 3 crisp bullet highlights of the real facts, warm community CTA, and polite media attribution if enabled).',
    whatsapp_broadcast:
      '- "whatsapp_broadcast" (mediaType: "image", channel: "WhatsApp Grup Komunitas", contentType: "Broadcast WhatsApp"): Write a ready-to-forward Indonesian WhatsApp broadcast message using *bold* headings, short breathable paragraphs, bullet highlights, warm greeting/closing for residents/members, and the source news link (if available). Keep it concise and authentic, not spammy.',
    article_summary:
      '- "article_summary" (mediaType: "image", channel: "Website / Blog Organisasi", contentType: "Artikel Ringkasan Kegiatan"): Write a clean, well-structured community news recap with clear subheadings, accurate quotes/facts, and concluding reflection.',
  };

  const requestedFormatSpecBlock = params.formats
    .map((fmt) => formatSpecs[fmt])
    .join('\n\n');

  const combinedSourceBlock = [
    cleanUrl ? `SOURCE URL: ${cleanUrl}` : '',
    extractedEvidence ? `EXTRACTED FACTUAL BRIEF FROM NEWS URL:\n${extractedEvidence}` : '',
    cleanPastedText ? `USER-PROVIDED NEWS ARTICLE TEXT (HIGHEST FACTUAL PRIORITY):\n${cleanPastedText.slice(0, 14_000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n---\n\n');

  const systemInstruction = `You are a senior Community Communications Strategist, Journalist-Editor, and Brand Copywriter inside Marketeam.
Your job is to transform real media news coverage of a community, village, organization, or brand activity into accurate, high-impact, ready-to-publish multi-format content aligned with the active Brand Brain.

CRITICAL FACTUAL INTEGRITY RULES:
1. NEVER invent names, numbers, dates, locations, quotes, or claims that are NOT present in the provided news evidence.
2. Preserve real names of people, villages/locations, organizations, and programs accurately.
3. Respect the Brand Brain's tone of voice, audience, do-use phrases, and STRICTLY avoid any listed taboo/avoid words.
4. Return ONLY valid JSON matching the exact schema. Output language: ${languageLabel(params.language)}.`;

  const userPrompt = `${formatBrandBrainContext(params.brand)}

PERSPECTIVE & EDITORIAL DIRECTION:
${perspectiveInstruction}
${attributionRule}
${params.customAngle?.trim() ? `CUSTOM ANGLE FROM USER: ${params.customAngle.trim()}` : ''}

REQUESTED CONTENT FORMATS (generate EXACTLY one item for each format listed below, in the same order):
${requestedFormatSpecBlock}

VERIFIED NEWS SOURCE MATERIAL:
${combinedSourceBlock}`;

  const rawResult = await generateStructuredJson<Omit<NewsToContentOutput, 'sourceUrl' | 'extractionMode'>>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    systemInstruction,
    userPrompt,
    schema: newsToContentSchema,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 26_000,
    totalBudgetMs: 42_000,
  });

  const allowedMedia = new Set(['image', 'video', 'carousel']);
  const normalizedItems = (Array.isArray(rawResult.generatedContents) ? rawResult.generatedContents : [])
    .map((item) => {
      const safeFormat = params.formats.includes(item.format as NewsToContentFormat)
        ? (item.format as NewsToContentFormat)
        : params.formats[0];
      const inferredMedia =
        safeFormat === 'carousel'
          ? 'carousel'
          : safeFormat === 'reels_script'
            ? 'video'
            : allowedMedia.has(item.mediaType)
              ? item.mediaType
              : 'image';
      return {
        format: safeFormat,
        channel: String(item.channel || 'Instagram').trim().slice(0, 100),
        contentType: String(item.contentType || 'Konten Liputan Berita').trim().slice(0, 140),
        mediaType: inferredMedia as 'image' | 'video' | 'carousel',
        title: String(item.title || rawResult.sourceTitle || 'Ringkasan Berita').trim().slice(0, 260),
        hook: String(item.hook || '').trim(),
        body: String(item.body || '').trim(),
        cta: String(item.cta || '').trim(),
        visualCue: String(item.visualCue || '').trim(),
        hashtags: Array.isArray(item.hashtags)
          ? item.hashtags.map((h) => String(h).trim()).filter(Boolean).slice(0, 8)
          : [],
      };
    })
    .filter((item) => item.body.length > 0);

  return {
    sourceTitle: String(rawResult.sourceTitle || 'Ringkasan Berita').trim().slice(0, 260),
    sourceMediaName: String(rawResult.sourceMediaName || hostMediaHint || 'Media Liputan')
      .trim()
      .slice(0, 100),
    sourceUrl: cleanUrl,
    publishedDateHint: String(rawResult.publishedDateHint || '').trim().slice(0, 80),
    extractionMode,
    factualSummary: String(rawResult.factualSummary || '').trim(),
    keyFacts: Array.isArray(rawResult.keyFacts)
      ? rawResult.keyFacts.map((f) => String(f).trim()).filter(Boolean).slice(0, 8)
      : [],
    knowledgeDocDraft: {
      title: String(rawResult.knowledgeDocDraft?.title || rawResult.sourceTitle || 'Arsip Liputan Media')
        .trim()
        .slice(0, 140),
      summary: String(rawResult.knowledgeDocDraft?.summary || rawResult.factualSummary || '')
        .trim()
        .slice(0, 800),
      keyPoints: Array.isArray(rawResult.knowledgeDocDraft?.keyPoints)
        ? rawResult.knowledgeDocDraft.keyPoints.map((k) => String(k).trim()).filter(Boolean).slice(0, 6)
        : [],
    },
    generatedContents: normalizedItems,
  };
}

function parseYoutubeTimestampToSeconds(raw?: string | null): number | null {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return null;
  const parts = cleaned.split(':').map((p) => p.trim());
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.every((p) => /^\d{1,2}$/.test(p))) return null;
  const nums = parts.map((p) => Number.parseInt(p, 10));
  if (parts.length === 2) {
    const [mins, secs] = nums;
    if (secs >= 60) return null;
    const total = mins * 60 + secs;
    return total <= 43_200 ? total : null;
  }
  const [hours, mins, secs] = nums;
  if (mins >= 60 || secs >= 60) return null;
  const total = hours * 3600 + mins * 60 + secs;
  return total <= 43_200 ? total : null;
}

function formatSecondsToTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const remSec = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(remSec)}` : `${pad(mins)}:${pad(remSec)}`;
}

async function fetchYoutubeOembedMetadata(canonicalUrl: string): Promise<{
  title: string;
  channelName: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const oembedEndpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
    const response = await fetch(oembedEndpoint, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MarketeamAI/1.0',
      },
    });
    if (!response.ok) return { title: '', channelName: '' };
    const json = (await response.json()) as { title?: unknown; author_name?: unknown };
    return {
      title: typeof json.title === 'string' ? json.title.trim().slice(0, 260) : '',
      channelName: typeof json.author_name === 'string' ? json.author_name.trim().slice(0, 120) : '',
    };
  } catch {
    return { title: '', channelName: '' };
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtmlEntitiesSimple(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function extractBalancedJsonAfterMarker(source: string, marker: string): string | null {
  const idx = source.indexOf(marker);
  if (idx < 0) return null;
  const start = source.indexOf('{', idx + marker.length);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  const maxScan = Math.min(source.length, start + 650_000);
  for (let i = start; i < maxScan; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }
  return null;
}

interface YoutubeCaptionTrack {
  baseUrl?: string;
  languageCode?: string;
  kind?: string;
}

function pickBestYoutubeCaptionTrack(tracks: YoutubeCaptionTrack[]): YoutubeCaptionTrack | null {
  const valid = tracks.filter((t) => typeof t?.baseUrl === 'string' && t.baseUrl.startsWith('http'));
  if (valid.length === 0) return null;
  const rank = (t: YoutubeCaptionTrack): number => {
    const lang = (t.languageCode || '').toLowerCase();
    const isAsr = t.kind === 'asr';
    if (lang.startsWith('id') && !isAsr) return 1;
    if (lang.startsWith('id') && isAsr) return 2;
    if (lang.startsWith('en') && !isAsr) return 3;
    if (lang.startsWith('en') && isAsr) return 4;
    if (!isAsr) return 5;
    return 6;
  };
  return [...valid].sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

async function fetchYoutubeCaptionText(
  baseUrl: string,
  startSec: number | null,
  endSec: number | null
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_500);
  try {
    const jsonUrl = baseUrl.includes('fmt=') ? baseUrl : `${baseUrl}&fmt=json3`;
    const response = await fetch(jsonUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json, text/xml, */*',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    });
    if (!response.ok) return '';
    const raw = (await response.text()).trim();
    if (!raw) return '';

    const segments: string[] = [];
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as {
        events?: Array<{ tStartMs?: number; segs?: Array<{ utf8?: string }> }>;
      };
      for (const ev of parsed.events ?? []) {
        const sec = typeof ev.tStartMs === 'number' ? ev.tStartMs / 1000 : null;
        if (sec !== null) {
          if (startSec !== null && sec < startSec) continue;
          if (endSec !== null && sec > endSec) continue;
        }
        const piece = (ev.segs ?? [])
          .map((s) => (typeof s?.utf8 === 'string' ? s.utf8 : ''))
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        if (piece) segments.push(piece);
      }
    } else if (raw.includes('<text')) {
      const textTagRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
      let match: RegExpExecArray | null;
      while ((match = textTagRe.exec(raw)) !== null) {
        const attrs = match[1] || '';
        const startMatch = attrs.match(/start="([\d.]+)"/i);
        const sec = startMatch ? Number.parseFloat(startMatch[1]) : null;
        if (sec !== null && Number.isFinite(sec)) {
          if (startSec !== null && sec < startSec) continue;
          if (endSec !== null && sec > endSec) continue;
        }
        const piece = decodeHtmlEntitiesSimple(match[2] || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (piece) segments.push(piece);
      }
    }

    return segments.join(' ').replace(/\s+/g, ' ').trim().slice(0, 13_500);
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYoutubeWatchPageContext(params: {
  videoId: string;
  startSec: number | null;
  endSec: number | null;
}): Promise<{
  title: string;
  channelName: string;
  description: string;
  transcript: string;
}> {
  if (!params.videoId) {
    return { title: '', channelName: '', description: '', transcript: '' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_500);
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(params.videoId)}&hl=id`;
    const response = await fetch(watchUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    });
    if (!response.ok) {
      return { title: '', channelName: '', description: '', transcript: '' };
    }
    const html = await response.text();
    const playerJsonStr =
      extractBalancedJsonAfterMarker(html, 'var ytInitialPlayerResponse =') ??
      extractBalancedJsonAfterMarker(html, 'ytInitialPlayerResponse =');
    if (!playerJsonStr) {
      return { title: '', channelName: '', description: '', transcript: '' };
    }

    const player = JSON.parse(playerJsonStr) as {
      videoDetails?: {
        title?: string;
        author?: string;
        shortDescription?: string;
      };
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: YoutubeCaptionTrack[];
        };
      };
    };

    const title =
      typeof player.videoDetails?.title === 'string'
        ? player.videoDetails.title.trim().slice(0, 260)
        : '';
    const channelName =
      typeof player.videoDetails?.author === 'string'
        ? player.videoDetails.author.trim().slice(0, 120)
        : '';
    const description =
      typeof player.videoDetails?.shortDescription === 'string'
        ? player.videoDetails.shortDescription.trim().slice(0, 3_500)
        : '';

    const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    const chosenTrack = pickBestYoutubeCaptionTrack(tracks);
    const transcript = chosenTrack?.baseUrl
      ? await fetchYoutubeCaptionText(chosenTrack.baseUrl, params.startSec, params.endSec)
      : '';

    return { title, channelName, description, transcript };
  } catch {
    return { title: '', channelName: '', description: '', transcript: '' };
  } finally {
    clearTimeout(timer);
  }
}

async function extractYoutubeVideoDirectlyWithGemini(params: {
  canonicalUrl: string;
  startSec: number | null;
  endSec: number | null;
  oembedTitle: string;
  oembedChannel: string;
  language: OutputLanguage;
}): Promise<string> {
  const ai = getAiClient();
  const timeRangeInstruction =
    params.startSec !== null || params.endSec !== null
      ? `Focus SPECIFICALLY on the segment ${params.startSec !== null ? formatSecondsToTimestamp(params.startSec) : '00:00'} to ${params.endSec !== null ? formatSecondsToTimestamp(params.endSec) : 'end of video'}.`
      : 'Analyze the full educational/tutorial content of this video.';

  const videoReadPrompt = `Watch and listen carefully to this YouTube video${params.oembedTitle ? ` ("${params.oembedTitle}"${params.oembedChannel ? ` by ${params.oembedChannel}` : ''})` : ''}.
${timeRangeInstruction}

Extract a thorough, dense, strictly accurate educational brief in ${languageLabel(params.language)}:
- Exact topic, core thesis, and target audience of the video
- All concrete steps, frameworks, checklists, methods, or tutorials explained/shown in the video (in exact sequence)
- Specific examples, numbers, tools, or key quotes mentioned by the speaker
- Any critical warnings, common mistakes, or practical tips highlighted in the video

CRITICAL: Do NOT invent points that are not spoken or shown in the video. If the video is private, unavailable, or cannot be accessed at all, reply strictly with "UNABLE_TO_READ_VIDEO".`;

  const videoMetadata: { startOffset?: string; endOffset?: string } | undefined =
    params.startSec !== null || params.endSec !== null
      ? {
          ...(params.startSec !== null ? { startOffset: `${params.startSec}s` } : {}),
          ...(params.endSec !== null ? { endOffset: `${params.endSec}s` } : {}),
        }
      : undefined;

  const videoPart: Record<string, unknown> = {
    fileData: {
      fileUri: params.canonicalUrl,
      mimeType: 'video/mp4',
    },
    ...(videoMetadata ? { videoMetadata } : {}),
  };

  const ytCacheKey = buildAiCacheKey('youtube-direct-read', [
    params.canonicalUrl,
    params.startSec ?? '',
    params.endSec ?? '',
    params.language,
  ]);

  return runWithSmartAiCache<string>({
    cacheKey: ytCacheKey,
    ttlMs: 30 * 60 * 1000,
    shouldCache: (text) => text.trim().length >= 100,
    compute: async () => {
      const candidates = getOrderedModelCandidates('gemini-4-hydrogen');
      for (const model of candidates) {
        let timer: ReturnType<typeof setTimeout> | null = null;
        try {
          const config: Record<string, unknown> = {};
          if (model === 'gemini-4-hydrogen') {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }

          const response = await scheduleGeminiCall(
            () => {
              const timeoutPromise = new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error('YOUTUBE_VIDEO_READ_TIMEOUT')), 24_000);
              });
              return Promise.race([
                ai.models.generateContent({
                  model,
                  contents: [
                    {
                      role: 'user',
                      parts: [videoPart as never, { text: videoReadPrompt }],
                    },
                  ],
                  config,
                }),
                timeoutPromise,
              ]);
            },
            { label: `${model} youtube-read`, maxWaitMs: 12_000 }
          );

          const text = (response.text ?? '').trim();
          if (!text || text.includes('UNABLE_TO_READ_VIDEO') || text.length < 100) {
            return '';
          }
          clearModelCooldown(model);
          return text;
        } catch (err) {
          const is429 = isRateLimitError(err);
          const isTransient = isTransientError(err);
          if (is429 || isTransient) {
            markModelUnhealthy(model, is429 ? 45_000 : MODEL_COOLDOWN_MS);
            notifyGeminiBackpressure(is429 ? 45_000 : 25_000);
          }
          console.warn(
            `[youtube-to-content] Direct Gemini video read fallback (${model}):`,
            err instanceof Error ? err.message : err
          );
          if (is429 || isTransient) {
            await sleep(300);
            continue;
          }
          return '';
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
      return '';
    },
  });
}

export async function runYoutubeToContentAgent(params: {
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
}): Promise<YoutubeToContentOutput> {
  const parsedYoutube = parseCanonicalYoutubeUrl(params.youtubeUrl);
  const canonicalUrl = parsedYoutube?.canonicalUrl ?? '';
  const videoId = parsedYoutube?.videoId ?? '';
  const thumbnailUrl = parsedYoutube?.thumbnailUrl ?? '';
  const cleanTranscript = (params.pastedTranscript ?? '').trim();

  const startSec = parseYoutubeTimestampToSeconds(params.startTime);
  const endSec = parseYoutubeTimestampToSeconds(params.endTime);
  const validRange =
    startSec !== null && endSec !== null && endSec <= startSec
      ? { startSec: null, endSec: null }
      : { startSec, endSec };

  const timeRangeLabel =
    validRange.startSec !== null && validRange.endSec !== null
      ? `${formatSecondsToTimestamp(validRange.startSec)} – ${formatSecondsToTimestamp(validRange.endSec)}`
      : validRange.startSec !== null
        ? `Mulai ${formatSecondsToTimestamp(validRange.startSec)}`
        : validRange.endSec !== null
          ? `00:00 – ${formatSecondsToTimestamp(validRange.endSec)}`
          : '';

  let oembedTitle = '';
  let oembedChannel = '';
  let extractedEvidence = '';
  let extractionMode: YoutubeToContentOutput['extractionMode'] = 'pasted_transcript';

  if (canonicalUrl) {
    // Layer 0 (Zero Gemini tokens): Fetch free YouTube oEmbed + Watch Page metadata & captions in parallel
    const [oembed, watchCtx] = await Promise.all([
      fetchYoutubeOembedMetadata(canonicalUrl),
      fetchYoutubeWatchPageContext({
        videoId,
        startSec: validRange.startSec,
        endSec: validRange.endSec,
      }),
    ]);
    oembedTitle = oembed.title || watchCtx.title;
    oembedChannel = oembed.channelName || watchCtx.channelName;

    if (cleanTranscript.length >= 250) {
      // User already provided substantial transcript/notes: skip heavy multimodal video read to save quota
      if (watchCtx.description.length >= 80) {
        extractedEvidence = `VIDEO DESCRIPTION & CHAPTERS:\n${watchCtx.description}`;
      }
      extractionMode = 'pasted_transcript';
    } else if (watchCtx.transcript.length >= 180) {
      // Captions extracted directly from YouTube with ZERO Gemini video-token cost -> single lightweight AI call!
      extractedEvidence = [
        watchCtx.description.length >= 60
          ? `VIDEO DESCRIPTION & CHAPTERS:\n${watchCtx.description}`
          : '',
        `VERBATIM YOUTUBE CAPTIONS / TRANSCRIPT:\n${watchCtx.transcript}`,
      ]
        .filter(Boolean)
        .join('\n\n');
      extractionMode = cleanTranscript ? 'video_plus_transcript' : 'youtube_video';
    } else {
      // Layer 1: Native Gemini multimodal YouTube video understanding (cooldown-aware across primary & fallback)
      const directVideoBrief = await extractYoutubeVideoDirectlyWithGemini({
        canonicalUrl,
        startSec: validRange.startSec,
        endSec: validRange.endSec,
        oembedTitle,
        oembedChannel,
        language: params.language,
      });

      if (directVideoBrief) {
        extractedEvidence = [
          watchCtx.description.length >= 60
            ? `VIDEO DESCRIPTION & CHAPTERS:\n${watchCtx.description}`
            : '',
          directVideoBrief,
        ]
          .filter(Boolean)
          .join('\n\n');
        extractionMode = cleanTranscript ? 'video_plus_transcript' : 'youtube_video';
      } else {
        // Layer 2: Grounded Google Search fallback using canonical URL + oEmbed title/channel
        const searchPrompt = `Find and summarize the exact educational content, steps, and key insights of this YouTube video:
YouTube URL: ${canonicalUrl}
${oembedTitle ? `Video Title: ${oembedTitle}` : ''}
${oembedChannel ? `Channel Name: ${oembedChannel}` : ''}
${timeRangeLabel ? `Target Segment: ${timeRangeLabel}` : ''}

Extract ONLY verifiable details discussed in this specific video:
- Core topic, framework, or tutorial steps taught
- Specific tips, examples, or takeaways mentioned by the creator
- Key lessons relevant for educational content

Write a dense factual brief in ${languageLabel(params.language)}. If no verifiable content for this video can be found, reply strictly with "NO_VIDEO_FOUND".`;

        const searchRes = await invokeGroundedGeneration({
          contents: searchPrompt,
          tool: 'googleSearch',
          totalBudgetMs: 12_000,
        });

        if (
          searchRes.text &&
          !searchRes.text.includes('NO_VIDEO_FOUND') &&
          !isThinOrBlockedArticleText(searchRes.text)
        ) {
          extractedEvidence = [
            watchCtx.description.length >= 60
              ? `VIDEO DESCRIPTION & CHAPTERS:\n${watchCtx.description}`
              : '',
            searchRes.text,
          ]
            .filter(Boolean)
            .join('\n\n');
          extractionMode = cleanTranscript ? 'video_plus_transcript' : 'google_search';
        } else if (watchCtx.description.length >= 220) {
          // Layer 3: Fall back to rich official YouTube description/chapters if both video read & search were throttled
          extractedEvidence = `VIDEO DESCRIPTION & CHAPTERS:\n${watchCtx.description}`;
          extractionMode = cleanTranscript ? 'video_plus_transcript' : 'youtube_video';
        }
      }
    }
  }

  if (!extractedEvidence && !cleanTranscript) {
    throw new GeminiApiError(
      'Video YouTube ini dibatasi (private/terbatas usia/tanpa subtitle publik) sehingga belum bisa dibaca otomatis. Silakan salin transkrip dari YouTube ("Show transcript") lalu tempel di kolom "Transkrip / Catatan Cadangan" di bawah.',
      422,
      false
    );
  }

  const perspectiveInstruction =
    params.perspective === 'step_by_step_tutorial'
      ? 'PRACTICAL STEP-BY-STEP TUTORIAL PERSPECTIVE: Transform the video lesson into a super-actionable, easy-to-follow blueprint with concrete steps audiences can practice immediately today.'
      : params.perspective === 'key_takeaways'
        ? 'SHARP KEY TAKEAWAYS & CORE INSIGHTS PERSPECTIVE: Distill the video into its 3-5 sharpest insights, mental models, or myths vs facts—zero fluff, high save-rate.'
        : 'PRACTITIONER ADAPTATION / REACTION PERSPECTIVE (DEFAULT): Take the core lesson from the video and reframe it authentically in the active Brand Brain voice—add relatable framing, local/audience context, and practical takeaways so it feels like original expert content, NOT a robotic copy-paste summary.';

  const attributionRule = params.includeSourceAttribution
    ? `SOURCE ATTRIBUTION REQUIRED: Politely credit the original YouTube channel (${oembedChannel || 'channel sumber video'}) where natural in captions, WhatsApp broadcast, or article summary (e.g., "Terinspirasi dari pembahasan ${oembedChannel || 'video referensi'}..."${canonicalUrl ? ` and include ${canonicalUrl} in WhatsApp broadcast / article summary` : ''}).`
    : 'SOURCE ATTRIBUTION OPTIONAL: Deliver the adapted insight directly in the Brand Brain voice without needing to cite the YouTube link in every post.';

  const formatSpecs: Record<YoutubeToContentFormat, string> = {
    carousel:
      '- "carousel" (mediaType: "carousel", channel: "Instagram", contentType: "Instagram Carousel (6 Slide)"): Write 6 crisp, high-save slides formatted strictly as:\n  Slide 1 (Cover): <scroll-stopping headline + 1-line curiosity hook>\n\n  Slide 2: <relatable problem / why this matters>\n\n  Slide 3: <step / insight 1 from video>\n\n  Slide 4: <step / insight 2 from video>\n\n  Slide 5: <step / insight 3 or practical example from video>\n\n  Slide 6 (CTA): <clear save/share/comment CTA aligned with Brand Brain>. Keep each slide concise for 4:5 carousel readability!',
    reels_script:
      '- "reels_script" (mediaType: "video", channel: "Instagram Reels & TikTok", contentType: "Script Video Pendek (45-60 dtk)"): Write a natural, breathable spoken Teleprompter script using explicit [HOOK], [BODY], [B-ROLL: ...], and [CTA] markers. Put one short spoken thought per line so the creator can read smoothly on Teleprompter right away.',
    feed_caption:
      '- "feed_caption" (mediaType: "image", channel: "Instagram", contentType: "Caption Edukasi Feed"): Write a scannable, high-value educational caption (punchy opening hook, 2-3 short paragraphs + 3-4 crisp bullet takeaways, and warm Brand Brain CTA).',
    whatsapp_broadcast:
      '- "whatsapp_broadcast" (mediaType: "image", channel: "WhatsApp Grup Komunitas", contentType: "Ringkasan WhatsApp"): Write a ready-to-forward Indonesian WhatsApp summary using *bold* headings, crisp actionable bullets, warm opening/closing for members/students, and the YouTube reference link (if attribution is enabled).',
    article_summary:
      '- "article_summary" (mediaType: "image", channel: "Website / Blog", contentType: "Artikel Edukasi & Tutorial"): Write a well-structured educational tutorial article with clear subheadings, step-by-step explanation, and actionable conclusion.',
  };

  let requestedOutputPlan = '';
  if (params.splitMode === 'split_3_ideas') {
    const formatAssignments: YoutubeToContentFormat[] = [
      params.formats[0],
      params.formats[1 % params.formats.length],
      params.formats[2 % params.formats.length],
    ];
    requestedOutputPlan = `OUTPUT MODE: SPLIT 1 VIDEO INTO 3 DISTINCT CONTENT IDEAS (generate EXACTLY 3 items in generatedContents):
Extract 3 DIFFERENT, NON-OVERLAPPING high-value subtopics/angles from the video (for example: Idea 1 = core misconception/hook, Idea 2 = practical step-by-step framework, Idea 3 = real case study/pro-tip).
Assign the formats in this exact order:
1) Idea 1 -> format "${formatAssignments[0]}" (set ideaGroupLabel e.g. "Ide 1: <short subtopic>")
2) Idea 2 -> format "${formatAssignments[1]}" (set ideaGroupLabel e.g. "Ide 2: <short subtopic>")
3) Idea 3 -> format "${formatAssignments[2]}" (set ideaGroupLabel e.g. "Ide 3: <short subtopic>")

FORMAT SPECIFICATIONS TO FOLLOW:
${Array.from(new Set(formatAssignments))
  .map((fmt) => formatSpecs[fmt])
  .join('\n\n')}`;
  } else {
    requestedOutputPlan = `OUTPUT MODE: 1 FOCUSED TOPIC ACROSS MULTIPLE FORMATS (generate EXACTLY ${params.formats.length} item(s), one for each format listed below in the same order):
${params.formats.map((fmt) => formatSpecs[fmt]).join('\n\n')}`;
  }

  const combinedSourceBlock = [
    canonicalUrl ? `YOUTUBE URL: ${canonicalUrl}` : '',
    oembedTitle ? `VERIFIED VIDEO TITLE (oEmbed): ${oembedTitle}` : '',
    oembedChannel ? `VERIFIED CHANNEL NAME (oEmbed): ${oembedChannel}` : '',
    timeRangeLabel ? `FOCUSED TIMESTAMP SEGMENT: ${timeRangeLabel}` : '',
    extractedEvidence ? `EXTRACTED VIDEO CONTENT BRIEF:\n${extractedEvidence}` : '',
    cleanTranscript
      ? `USER-PROVIDED TRANSCRIPT / NOTES (HIGHEST FACTUAL PRIORITY):\n${cleanTranscript.slice(0, 14_000)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n---\n\n');

  const systemInstruction = `You are a senior Educational Content Strategist, Video Scriptwriter, and Brand Copywriter inside Marketeam.
Your job is to distill educational or tutorial YouTube videos into high-value, original-feeling, ready-to-publish content scripts tailored to the active Brand Brain.

CRITICAL QUALITY & ACCURACY RULES:
1. Ground every step, framework, tip, and claim strictly in the provided video brief / transcript—NEVER fabricate fake statistics, studies, or quotes not present in the source.
2. Reframe insights cleanly in the active Brand Brain's voice, audience context, and vocabulary (respect do-use phrases and strictly avoid listed taboo/avoid words).
3. Make every script punchy, practical, and scannable—ready to drop straight into Instagram Carousel, Teleprompter Reels, Feed, WhatsApp, or Blog.
4. Return ONLY valid JSON matching the exact schema. Output language: ${languageLabel(params.language)}.`;

  const userPrompt = `${formatBrandBrainContext(params.brand)}

PERSPECTIVE & EDITORIAL DIRECTION:
${perspectiveInstruction}
${attributionRule}
${params.customAngle?.trim() ? `CUSTOM ANGLE / FOCUS FROM USER: ${params.customAngle.trim()}` : ''}

${requestedOutputPlan}

VERIFIED YOUTUBE SOURCE MATERIAL:
${combinedSourceBlock}`;

  const rawResult = await generateStructuredJson<
    Omit<
      YoutubeToContentOutput,
      'sourceUrl' | 'videoId' | 'thumbnailUrl' | 'timeRangeLabel' | 'splitMode' | 'extractionMode'
    >
  >({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    systemInstruction,
    userPrompt,
    schema: youtubeToContentSchema,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 28_000,
    totalBudgetMs: 44_000,
  });

  const allowedMedia = new Set(['image', 'video', 'carousel']);
  const normalizedItems = (
    Array.isArray(rawResult.generatedContents) ? rawResult.generatedContents : []
  )
    .map((item) => {
      const safeFormat = params.formats.includes(item.format as YoutubeToContentFormat)
        ? (item.format as YoutubeToContentFormat)
        : params.formats[0];
      const inferredMedia =
        safeFormat === 'carousel'
          ? 'carousel'
          : safeFormat === 'reels_script'
            ? 'video'
            : allowedMedia.has(item.mediaType)
              ? item.mediaType
              : 'image';
      return {
        format: safeFormat,
        channel: String(item.channel || 'Instagram').trim().slice(0, 100),
        contentType: String(item.contentType || 'Konten Edukasi YouTube').trim().slice(0, 140),
        mediaType: inferredMedia as 'image' | 'video' | 'carousel',
        ideaGroupLabel: String(item.ideaGroupLabel || '').trim().slice(0, 120),
        title: String(item.title || rawResult.sourceTitle || oembedTitle || 'Rangkuman Video YouTube')
          .trim()
          .slice(0, 260),
        hook: String(item.hook || '').trim(),
        body: String(item.body || '').trim(),
        cta: String(item.cta || '').trim(),
        visualCue: String(item.visualCue || '').trim(),
        hashtags: Array.isArray(item.hashtags)
          ? item.hashtags.map((h) => String(h).trim()).filter(Boolean).slice(0, 8)
          : [],
      };
    })
    .filter((item) => item.body.length > 0);

  return {
    sourceTitle: String(rawResult.sourceTitle || oembedTitle || 'Rangkuman Video YouTube')
      .trim()
      .slice(0, 260),
    sourceChannelName: String(
      rawResult.sourceChannelName || oembedChannel || 'YouTube Creator'
    )
      .trim()
      .slice(0, 120),
    sourceUrl: canonicalUrl,
    videoId,
    thumbnailUrl,
    timeRangeLabel,
    splitMode: params.splitMode,
    extractionMode,
    videoSummary: String(rawResult.videoSummary || '').trim(),
    keyTakeaways: Array.isArray(rawResult.keyTakeaways)
      ? rawResult.keyTakeaways.map((k) => String(k).trim()).filter(Boolean).slice(0, 8)
      : [],
    knowledgeDocDraft: {
      title: String(
        rawResult.knowledgeDocDraft?.title ||
          rawResult.sourceTitle ||
          oembedTitle ||
          'Rangkuman Video YouTube'
      )
        .trim()
        .slice(0, 140),
      summary: String(rawResult.knowledgeDocDraft?.summary || rawResult.videoSummary || '')
        .trim()
        .slice(0, 800),
      keyPoints: Array.isArray(rawResult.knowledgeDocDraft?.keyPoints)
        ? rawResult.knowledgeDocDraft.keyPoints
            .map((k) => String(k).trim())
            .filter(Boolean)
            .slice(0, 6)
        : [],
    },
    generatedContents: normalizedItems,
  };
}

function normalizeConsistencyStatus(raw?: string, fallbackScore = 70): BrandConsistencyHealthStatus {
  const upper = (raw ?? '').trim().toUpperCase();
  if (upper.includes('KRITIS') || upper.includes('MELENCENG')) return 'MELENCENG KRITIS';
  if (upper.includes('BERGESER') || upper.includes('DRIFT') || upper.includes('PERLU')) {
    return 'MULAI BERGESER';
  }
  if (upper.includes('SELARAS') || upper.includes('KUAT') || upper.includes('SEHAT')) {
    return 'SELARAS';
  }
  if (fallbackScore >= 78) return 'SELARAS';
  if (fallbackScore >= 55) return 'MULAI BERGESER';
  return 'MELENCENG KRITIS';
}

function normalizeDriftSeverity(raw?: string): 'Tinggi' | 'Sedang' | 'Rendah' {
  const lower = (raw ?? '').trim().toLowerCase();
  if (lower.includes('tinggi') || lower.includes('high') || lower.includes('kritis')) return 'Tinggi';
  if (lower.includes('rendah') || lower.includes('low')) return 'Rendah';
  return 'Sedang';
}

export async function runBrandConsistencyAudit(params: {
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
}): Promise<BrandConsistencyAuditResult> {
  const safeSamples = (params.contentSamples ?? []).slice(0, 25);
  const imageParts = (params.visualImages ?? [])
    .slice(0, 6)
    .map((img, idx) => {
      const parsed = parseInlineImageDataUrl(img.dataUrl);
      if (!parsed) return null;
      return {
        label: img.label?.trim() || `Visual Feed / Poster ${idx + 1}`,
        inlineData: parsed,
      };
    })
    .filter((item): item is { label: string; inlineData: { mimeType: string; data: string } } =>
      Boolean(item)
    );

  if (safeSamples.length === 0 && imageParts.length === 0 && !(params.fieldNotes?.trim().length)) {
    throw new GeminiApiError(
      'Minimal tersedia 1 konten pada periode ini, 1 screenshot Grid Feed/Poster, atau catatan evaluasi lapangan.',
      400,
      false
    );
  }

  const visual = getBrandVisualIdentity(params.brand);
  const visualBenchmarkBlock = [
    '=== BENCHMARK VISUAL IDENTITY BRAND BRAIN ===',
    `- Primary Color HEX: ${visual.primaryColor}`,
    `- Secondary Color HEX: ${visual.secondaryColor}`,
    `- Accent / CTA Color HEX: ${visual.accentColor}`,
    `- Text Contrast Color HEX: ${visual.textColor}`,
    `- Font Style Standard: ${visual.fontStyle}`,
    `- Layout Style Standard: ${visual.layoutStyle}`,
    `- Official Watermark / Handle: ${visual.watermarkHandle || '(belum diatur)'}`,
    `- Brand Logo Available: ${visual.logoDataUrl ? 'Ya (Logo tersimpan di Brand Brain)' : 'Belum diunggah'}`,
  ].join('\n');

  const campaignBlock = params.campaignBrief?.campaignName
    ? [
        '=== ACUAN CAMPAIGN STRATEGY YANG DIAUDIT ===',
        `- Nama Campaign: ${params.campaignBrief.campaignName}`,
        params.campaignBrief.objective ? `- Objective: ${params.campaignBrief.objective}` : '',
        params.campaignBrief.corePositioning
          ? `- Core Positioning: ${params.campaignBrief.corePositioning}`
          : '',
        params.campaignBrief.primaryAngle
          ? `- Primary Angle: ${params.campaignBrief.primaryAngle}`
          : '',
        params.campaignBrief.offerSummary
          ? `- Offer Summary: ${params.campaignBrief.offerSummary}`
          : '',
        params.campaignBrief.doEmphasize?.length
          ? `- Wajib Ditekankan: ${params.campaignBrief.doEmphasize.join(' | ')}`
          : '',
        params.campaignBrief.avoidAngles?.length
          ? `- Angle yang Harus Dihindari: ${params.campaignBrief.avoidAngles.join(' | ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '=== ACUAN CAMPAIGN STRATEGY ===\nAudit menyeluruh terhadap seluruh eksekusi multi-kanal aktif berdasarkan Brand Brain induk (tanpa filter 1 campaign spesifik).';

  const contentSampleBlock =
    safeSamples.length > 0
      ? [
          `=== SAMPEL EKSEKUSI KONTEN PERIODE ${params.periodLabel} (${safeSamples.length} item) ===`,
          ...safeSamples.map(
            (item, idx) =>
              `${idx + 1}. [${item.channel} | ${item.contentType} | Status: ${item.status} | Tgl: ${item.date} | Aset Visual: ${item.hasVisualAsset ? 'Ada' : 'Belum'}] Judul: ${item.title}\n   Cuplikan Isi: ${item.bodyExcerpt}`
          ),
        ].join('\n')
      : '=== SAMPEL EKSEKUSI KONTEN ===\nTidak ada item Content Queue di rentang tanggal ini (audit difokuskan pada screenshot visual & catatan lapangan yang diberikan).';

  const systemInstruction = [
    'You are a Ruthless Chief Brand Officer, Marketing Governance Director, and Visual Identity Auditor inside MARKETEAM.',
    'Your mission is to perform a periodic (monthly/custom-range) **Brand Drift & Campaign Alignment Audit** comparing real multi-channel execution (captions, scripts, posters, and Grid Feed screenshots) strictly against the client’s **Brand Brain**, **Value Proposition Architecture**, **Campaign Brief**, and **Visual Identity HEX Standards**.',
    'NEVER give vague, flattering feedback. Pinpoint exact brand drift—where copy turned generic/cliché, where USP/Value Proposition was diluted, where taboo words slipped in, where posters lost Silent Selling clarity, or where Grid Feed colors/typography drifted off-brand.',
    '',
    formatBrandBrainContext(params.brand),
    '',
    visualBenchmarkBlock,
    '',
    '=== MANDATORY 4-PILLAR AUDIT FRAMEWORK ===',
    '1. `campaignVsExecution` (Keselarasan Campaign vs Eksekusi Multi-Kanal): Check whether executed titles, angles, and funnel mix match the campaign positioning & target audience.',
    '2. `valuePropositionAndEthics` (Konsistensi Value Proposition, Tone & Etika): Check whether USP, segment Value Propositions, measurable proof, tone of voice, forbidden/taboo words, and industry ethics/BPOM guardrails were upheld.',
    '3. `posterAndSilentSelling` (Konsistensi Poster & Silent Selling): Inspect uploaded posters/slides + visual content drafts for strong 3-second hooks, proof/pricing clarity, trust signals, and clear CTA.',
    '4. `visualIdentityAndGridFeed` (Visual Identity & Kerapian Grid Feed): Inspect uploaded Grid Feed / poster screenshots directly against the exact Brand Brain HEX palette, font style, layout consistency, and logo/watermark usage.',
    '',
    '=== STRICT HONESTY RULE FOR VISUAL SAMPLES ===',
    imageParts.length === 0
      ? 'CRITICAL: 0 visual screenshots were uploaded in this audit! Set `visualIdentityCheck.hasVisualSamples = false`, explicitly state in `visualIdentityAndGridFeed.diagnosis` and `visualIdentityCheck` that Grid Feed & poster visual alignment could NOT be visually verified yet because no screenshots were attached, and recommend uploading 1–6 Grid Feed/poster screenshots next time. Do NOT fabricate visual observations!'
      : `CRITICAL: ${imageParts.length} visual Grid Feed / poster screenshot(s) are attached! Set \`visualIdentityCheck.hasVisualSamples = true\` and inspect every image pixel-by-pixel against HEX ${visual.primaryColor} / ${visual.secondaryColor} / ${visual.accentColor}, font style "${visual.fontStyle}", layout "${visual.layoutStyle}", and handle "${visual.watermarkHandle || 'brand logo'}".`,
    '',
    'SCORING SCALE:',
    '- 78–100 => "SELARAS"',
    '- 55–77  => "MULAI BERGESER"',
    '- 0–54   => "MELENCENG KRITIS"',
    `Write EVERY natural-language field strictly in ${languageLabel(params.language)}.`,
  ].join('\n');

  const promptText = [
    `PERIODE EVALUASI: ${params.periodLabel} (${params.startDate} s/d ${params.endDate})`,
    campaignBlock,
    contentSampleBlock,
    params.fieldNotes?.trim()
      ? `=== CATATAN KONTEKS LAPANGAN DARI TIM / AGENSI ===\n${params.fieldNotes.trim().slice(0, 1200)}`
      : '',
    `JUMLAH SCREENSHOT VISUAL / GRID FEED YANG DILAMPIRKAN: ${imageParts.length}`,
    'Lakukan audit menyeluruh, jujur, tajam, dan terstruktur. Kembalikan JSON BrandConsistencyAuditResult lengkap sesuai skema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const contents: MultimodalContents | undefined =
    imageParts.length > 0
      ? {
          parts: [
            ...imageParts.flatMap((part) => [
              { text: `[VISUAL EVIDENCE: ${part.label}]` },
              { inlineData: part.inlineData },
            ]),
            { text: promptText },
          ],
        }
      : undefined;

  type RawConsistencyAudit = Omit<
    BrandConsistencyAuditResult,
    | 'auditedAt'
    | 'periodLabel'
    | 'startDate'
    | 'endDate'
    | 'campaignName'
    | 'analyzedContentCount'
    | 'analyzedVisualSamplesCount'
  >;

  const raw = await generateStructuredJson<RawConsistencyAudit>({
    agent: 'analyst',
    model: AGENT_MODELS.analyst,
    thinkingLevelOverride: ThinkingLevel.LOW,
    primaryTimeoutMs: 30_000,
    fallbackTimeoutMs: 22_000,
    totalBudgetMs: 52_000,
    systemInstruction,
    userPrompt: contents ? undefined : promptText,
    contents,
    schema: brandConsistencyAuditSchema,
  });

  const normalizePillar = (
    p?: Partial<BrandConsistencyAuditResult['fourPillars']['campaignVsExecution']>,
    fallback = 65
  ) => {
    const score = clampScore(p?.score, fallback);
    return {
      score,
      status: normalizeConsistencyStatus(p?.status, score),
      diagnosis: String(p?.diagnosis ?? '').trim().slice(0, 460),
      correctiveAction: String(p?.correctiveAction ?? '').trim().slice(0, 380),
    };
  };

  const overallConsistencyScore = clampScore(raw.overallConsistencyScore, 68);
  const hasVisualSamples = imageParts.length > 0;

  return {
    auditedAt: new Date().toISOString(),
    periodLabel: params.periodLabel.trim().slice(0, 80),
    startDate: params.startDate.trim().slice(0, 20),
    endDate: params.endDate.trim().slice(0, 20),
    campaignName: params.campaignBrief?.campaignName?.trim().slice(0, 140) || undefined,
    analyzedContentCount: safeSamples.length,
    analyzedVisualSamplesCount: imageParts.length,
    overallConsistencyScore,
    healthStatus: normalizeConsistencyStatus(raw.healthStatus, overallConsistencyScore),
    executiveSummary: String(raw.executiveSummary ?? '').trim().slice(0, 750),
    fourPillars: {
      campaignVsExecution: normalizePillar(raw.fourPillars?.campaignVsExecution, 68),
      valuePropositionAndEthics: normalizePillar(raw.fourPillars?.valuePropositionAndEthics, 68),
      posterAndSilentSelling: normalizePillar(
        raw.fourPillars?.posterAndSilentSelling,
        hasVisualSamples ? 65 : 58
      ),
      visualIdentityAndGridFeed: normalizePillar(
        raw.fourPillars?.visualIdentityAndGridFeed,
        hasVisualSamples ? 65 : 50
      ),
    },
    visualIdentityCheck: {
      hasVisualSamples,
      colorPaletteAlignment: String(
        raw.visualIdentityCheck?.colorPaletteAlignment ||
          (hasVisualSamples
            ? 'Evaluasi keselarasan palet warna selesai dilakukan.'
            : 'Belum ada screenshot Grid Feed/Poster yang diunggah — unggah 1–6 sampel visual untuk verifikasi warna HEX.')
      )
        .trim()
        .slice(0, 360),
      typographyAndLayoutAlignment: String(
        raw.visualIdentityCheck?.typographyAndLayoutAlignment ||
          (hasVisualSamples
            ? 'Evaluasi tipografi dan layout selesai dilakukan.'
            : 'Belum dapat diverifikasi secara visual karena belum ada screenshot yang dilampirkan.')
      )
        .trim()
        .slice(0, 360),
      logoAndWatermarkConsistency: String(
        raw.visualIdentityCheck?.logoAndWatermarkConsistency ||
          (hasVisualSamples
            ? 'Evaluasi logo dan watermark selesai dilakukan.'
            : 'Belum dapat diverifikasi secara visual karena belum ada screenshot yang dilampirkan.')
      )
        .trim()
        .slice(0, 360),
      gridFeedHarmonyVerdict: String(
        raw.visualIdentityCheck?.gridFeedHarmonyVerdict ||
          (hasVisualSamples
            ? 'Evaluasi keselarasan Grid Feed selesai dilakukan.'
            : 'Unggah screenshot profil Grid Feed Instagram/TikTok untuk audit harmoni visual penuh.')
      )
        .trim()
        .slice(0, 420),
    },
    channelAlignmentBreakdown: (Array.isArray(raw.channelAlignmentBreakdown)
      ? raw.channelAlignmentBreakdown
      : []
    )
      .slice(0, 8)
      .map((row) => ({
        channel: String(row.channel || 'Multi-Kanal').trim().slice(0, 80),
        itemCount: Math.max(0, Math.round(Number(row.itemCount) || 0)),
        status: normalizeConsistencyStatus(row.status, overallConsistencyScore),
        note: String(row.note || '').trim().slice(0, 320),
      }))
      .filter((row) => row.note.length > 0),
    driftFindings: (Array.isArray(raw.driftFindings) ? raw.driftFindings : [])
      .slice(0, 6)
      .map((item) => ({
        area: String(item.area || 'Eksekusi Brand').trim().slice(0, 120),
        severity: normalizeDriftSeverity(item.severity),
        expectedStandard: String(item.expectedStandard || '').trim().slice(0, 320),
        observedExecution: String(item.observedExecution || '').trim().slice(0, 320),
        correctiveAction: String(item.correctiveAction || '').trim().slice(0, 340),
      }))
      .filter((item) => item.observedExecution.length > 0 || item.correctiveAction.length > 0),
    nextPeriodActionPlan: (Array.isArray(raw.nextPeriodActionPlan) ? raw.nextPeriodActionPlan : [])
      .slice(0, 6)
      .map((item) => ({
        role: String(item.role || 'Tim Konten').trim().slice(0, 60),
        action: String(item.action || '').trim().slice(0, 320),
        impact: String(item.impact || '').trim().slice(0, 260),
      }))
      .filter((item) => item.action.length > 0),
  };
}

const VALID_QUICK_STORY_LAYOUTS = new Set<CarouselPhotoLayout>([
  'story-fact-quote',
  'story-poll-quiz',
  'story-versus',
  'story-qa',
  'story-teaser-link',
  'story-diary',
]);

const QUICK_STORY_THEME_GUIDE: Record<QuickStoryTheme, string> = {
  'auto-surprise':
    'Pick the highest-engagement daily angle for this brand today (mix of fresh insight, quick Poll/Quiz, authentic visual story, and natural soft CTA). Avoid generic clichés.',
  'poll-debate':
    'Build a lively, relatable A-vs-B opinion or preference poll series (include at least one "story-poll-quiz" and one "story-versus" frame so followers eagerly vote).',
  'quiz-myth':
    'Build a fun Myth-vs-Fact or Quick Trivia quiz series (Frame 1 hooks curiosity, Frame 2 runs a Poll/Quiz guess, Frame 3 reveals the surprising truth/proof, Frame 4 invites saving/DM/link).',
  'bts-diary':
    'Build a warm, candid Behind-The-Scenes / Field Diary mini-story (use "story-diary" and "story-fact-quote" for raw authentic atmosphere + 1 easy interaction sticker).',
  'qa-curhat':
    'Build a conversational community Q&A / Curhat / Experience-sharing Story (warm hook -> quick relatable Poll -> open "story-qa" Question Box -> soft wrap-up CTA).',
  'soft-cta':
    'Build a value-first micro-story that warms up viewers organically across Frames 1–3 before landing a crisp, friction-free "story-teaser-link" CTA on Frame 4.',
};

export async function runQuickDailyStoryGenerator(params: {
  brand: BrandBrain;
  storyTheme: QuickStoryTheme;
  topicHint?: string;
  recentQueueTitles?: string[];
  variationSeed?: string;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<QuickDailyStoryOutput> {
  const lang = languageLabel(params.language);
  const brandContext = formatBrandBrainContext(params.brand);
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const communityBrand = isCommunityBrand(params.brand);
  const personalBrand = isPersonalBrand(params.brand);
  const themeInstruction =
    QUICK_STORY_THEME_GUIDE[params.storyTheme] ?? QUICK_STORY_THEME_GUIDE['auto-surprise'];

  const avoidList = (params.recentQueueTitles ?? [])
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);

  const systemInstruction = `You are a Senior Instagram Story Producer & Creative Copywriter for MARKETEAM.
Your job is to craft a sharp, authentic, thumb-stopping 4-frame daily Instagram Story series (9:16 vertical) that followers actually tap, vote, and reply to—never sounding like a stiff corporate banner.

STRICT STORY DESIGN RULES:
- Write 100% in natural, conversational ${lang} aligned strictly with the Brand Brain voice & taboo/avoid words.
- Produce EXACTLY 4 sequential frames:
  - Frame 1 (role: "cover"): Instant 1-second hook that stops people from swiping past.
  - Frame 2 (role: "content"): Easy low-friction interaction (Poll, Quiz, or A-vs-B Versus).
  - Frame 3 (role: "content"): Real context, surprising proof, field diary detail, or community Q&A.
  - Frame 4 (role: "cta"): Natural soft CTA (Link sticker, DM keyword, or Reply invitation—NO hard-selling spam${communityBrand ? '; respect community/media/editorial spirit' : ''}${personalBrand ? '; speak authentically as a practitioner' : ''}).
- Every headline MUST be crisp (3–10 words, max 65 chars) and every body max 105 chars so the 9:16 Story canvas keeps a wide, clean Native Sticker Slot (58%–79% height) without text collisions.
- Every frame's recommendedLayout MUST strictly be one of: "story-fact-quote", "story-poll-quiz", "story-versus", "story-qa", "story-teaser-link", "story-diary".
- Every frame's stickerHint MUST give the exact ready-to-paste native Instagram sticker text (e.g. Poll question + 2 short options, Quiz question + options, Question Box prompt, or Link sticker label).
- Every frame's photoCue MUST describe a practical, realistic photo the user can easily pick from their Google Drive photo archive or snap with their phone camera (no stock-photo clichés).
- Never use avoidWords from Brand Brain.`;

  const userPrompt = `BRAND BRAIN CONTEXT:
${brandContext}

${algorithmRulesBlock ? `${algorithmRulesBlock}\n` : ''}
REQUESTED DAILY STORY ANGLE:
${params.storyTheme} — ${themeInstruction}

${
  params.topicHint?.trim()
    ? `USER'S OPTIONAL TOPIC / TODAY'S MOMENT:\n"${params.topicHint.trim()}"\nBuild the 4-frame Story specifically around this topic while keeping it conversational and interactive.`
    : `NO SPECIFIC TOPIC PROVIDED:\nInvent a fresh, high-engagement daily Instagram Story topic grounded directly in this Brand Brain's USP, audience pain points, products/destinations/pillars, or daily behind-the-scenes reality.`
}

${
  avoidList.length > 0
    ? `RECENT CONTENT QUEUE TITLES (DO NOT REPEAT THESE EXACT TOPICS — PICK A FRESH ANGLE):\n- ${avoidList.join('\n- ')}`
    : ''
}

${params.variationSeed ? `FRESH VARIATION SEED: ${params.variationSeed} (Choose a distinctly different hook, angle, and sticker question than any standard default).` : ''}

Return strictly valid JSON matching the schema with exactly 4 frames.`;

  const raw = await generateStructuredJson<QuickDailyStoryOutput>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: quickDailyStorySchema,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 22_000,
    totalBudgetMs: 45_000,
  });

  const fallbackLayouts: CarouselPhotoLayout[] = [
    'story-fact-quote',
    'story-poll-quiz',
    'story-qa',
    'story-teaser-link',
  ];
  const fallbackRoles: Array<'cover' | 'content' | 'cta'> = ['cover', 'content', 'content', 'cta'];

  const rawFrames = Array.isArray(raw.frames) ? raw.frames : [];
  const normalizedFrames: QuickStoryFrameDraft[] = [0, 1, 2, 3].map((idx) => {
    const f = rawFrames[idx];
    const layoutCandidate = f?.recommendedLayout as CarouselPhotoLayout | undefined;
    const recommendedLayout: CarouselPhotoLayout =
      layoutCandidate && VALID_QUICK_STORY_LAYOUTS.has(layoutCandidate)
        ? layoutCandidate
        : fallbackLayouts[idx];
    const isVersus = recommendedLayout === 'story-versus';
    return {
      frameNumber: idx + 1,
      role: fallbackRoles[idx],
      kicker: String(f?.kicker || `STORY 0${idx + 1}`).trim().toUpperCase().slice(0, 32),
      headline: String(f?.headline || params.brand.brandName).trim().slice(0, 78),
      body: String(f?.body || '').trim().slice(0, 130),
      recommendedLayout,
      stickerHint: String(
        f?.stickerHint ||
          (idx === 1
            ? 'Stiker Poll: Setuju atau tidak? (Setuju / Belum tentu)'
            : idx === 3
              ? `Stiker Link / Reply DM ke ${params.brand.brandName}`
              : 'Opsional: Stiker Lokasi atau Emoji Slider')
      )
        .trim()
        .slice(0, 160),
      photoCue: String(
        f?.photoCue || 'Pilih foto arsip natural dari Pustaka Google Drive atau kamera HP.'
      )
        .trim()
        .slice(0, 180),
      ...(isVersus
        ? {
            versusLabelA: String(f?.versusLabelA || 'OPSI A').trim().slice(0, 22),
            versusLabelB: String(f?.versusLabelB || 'OPSI B').trim().slice(0, 22),
          }
        : {}),
    };
  });

  const checklist = (Array.isArray(raw.uploadChecklist) ? raw.uploadChecklist : [])
    .map((step) => String(step || '').trim().slice(0, 180))
    .filter(Boolean)
    .slice(0, 5);

  return {
    storyTitle: String(raw.storyTitle || `IG Story Harian — ${params.brand.brandName}`)
      .trim()
      .slice(0, 90),
    themeLabel: String(raw.themeLabel || 'IG Story Interaktif').trim().slice(0, 50),
    themeSummary: String(raw.themeSummary || '').trim().slice(0, 260),
    bestPostWindow: String(
      raw.bestPostWindow || 'Pagi 08:30 WIB atau Sore 17:30 WIB · Jam ramai cek Story'
    )
      .trim()
      .slice(0, 140),
    uploadChecklist:
      checklist.length > 0
        ? checklist
        : [
            'Unduh 4 frame 9:16 dari Visual Studio ke galeri HP.',
            'Unggah berurutan Frame 01 → 04 langsung di aplikasi Instagram Story.',
            'Tempel stiker native Poll / Quiz / Q&A / Link di area kosong tengah-bawah sesuai catatan tiap frame.',
          ],
    frames: normalizedFrames,
  };
}

export async function runSlidePhotoAutoMatcher(params: {
  brand: BrandBrain;
  contentTitle: string;
  isStoryMode?: boolean;
  slides: SlidePhotoAutoMatchSlideInput[];
  candidates: DrivePhotoCandidate[];
  language: OutputLanguage;
}): Promise<SlidePhotoAutoMatchOutput> {
  const safeSlides = params.slides.slice(0, 10);
  const safeCandidates = params.candidates.slice(0, 60);
  if (safeSlides.length === 0 || safeCandidates.length === 0) {
    return {
      strategyNote: 'Tidak ada slide atau kandidat foto Google Drive yang tersedia.',
      assignments: [],
    };
  }

  const lang = languageLabel(params.language);
  const candidateMap = new Map<string, DrivePhotoCandidate>();
  for (const c of safeCandidates) {
    candidateMap.set(c.id, c);
  }

  const systemInstruction = `You are a Senior Visual Editor & Photo Curator for ${params.brand.brandName} (${params.brand.industryNiche}).
Your task is to match the BEST available Google Drive archive photo to EVERY slide/frame in a ${params.isStoryMode ? '9:16 Instagram Story series' : 'multi-slide Carousel'} so the visual narrative flows naturally from cover to CTA.

STRICT CURATION RULES:
- Respond in concise, natural ${lang}.
- ONLY use exact "id" values from the provided GOOGLE DRIVE PHOTO CANDIDATES list — NEVER invent or alter any fileId.
- Maximize visual variety: NEVER assign the same fileId to two different slides (or adjacent slides) as long as there are enough unique candidates.
- Match semantically using both fileName and folderName against each slide's role (cover/content/cta), kicker, headline, and body:
  - Cover slide: pick the most iconic, atmospheric, hero-worthy visual.
  - Content slides: pick photos whose subject/location/activity best illustrates that specific point.
  - CTA slide: pick an inviting, warm, or clean wide/editorial shot that leaves breathing room for the CTA.
  - If a slide has needsSecondaryPhoto: true (e.g., Duel 2 Foto / Before-After / Torn Paper), assign TWO distinct fileIds: fileId (photo 1) and secondaryFileId (photo 2). Otherwise set secondaryFileId to "".
- Output EXACTLY one assignment for every slideIndex from 0 to ${safeSlides.length - 1}.`;

  const slidesPrompt = safeSlides
    .map(
      (s, i) =>
        `Slide ${i} [role=${s.role}${s.photoLayout ? `, layout=${s.photoLayout}` : ''}${s.needsSecondaryPhoto ? ', needsSecondaryPhoto=TRUE' : ''}]: Kicker="${s.kicker}" | Headline="${s.headline}" | Body="${s.body}"`
    )
    .join('\n');

  const candidatesPrompt = safeCandidates
    .map(
      (c, i) =>
        `${i + 1}. id="${c.id}" | fileName="${c.name}" | folder="${c.folderName}"`
    )
    .join('\n');

  const userPrompt = `CONTENT TITLE: ${params.contentTitle}
BRAND: ${params.brand.brandName} (${params.brand.industryNiche})

SLIDES TO MATCH (${safeSlides.length} slides):
${slidesPrompt}

GOOGLE DRIVE PHOTO CANDIDATES (${safeCandidates.length} files):
${candidatesPrompt}

Return strictly valid JSON with strategyNote and assignments for every slideIndex 0..${safeSlides.length - 1}.`;

  const raw = await generateStructuredJson<SlidePhotoAutoMatchOutput>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: slidePhotoAutoMatchSchema,
    primaryTimeoutMs: 25_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 40_000,
  });

  const rawByIndex = new Map<number, SlidePhotoAutoMatchAssignment>();
  if (Array.isArray(raw.assignments)) {
    for (const a of raw.assignments) {
      if (typeof a?.slideIndex === 'number' && !rawByIndex.has(a.slideIndex)) {
        rawByIndex.set(a.slideIndex, a);
      }
    }
  }

  const usedIds = new Set<string>();
  const pickUnusedFallback = (excludeId?: string): string => {
    for (const c of safeCandidates) {
      if (c.id !== excludeId && !usedIds.has(c.id)) {
        return c.id;
      }
    }
    const alt = safeCandidates.find((c) => c.id !== excludeId);
    return alt?.id ?? safeCandidates[0].id;
  };

  const assignments: SlidePhotoAutoMatchAssignment[] = safeSlides.map((slide, idx) => {
    const matched = rawByIndex.get(idx);
    let fileId =
      matched?.fileId && candidateMap.has(matched.fileId)
        ? matched.fileId
        : pickUnusedFallback();
    // Avoid accidental duplicate if plenty of unused photos remain
    if (usedIds.has(fileId) && usedIds.size < safeCandidates.length) {
      fileId = pickUnusedFallback();
    }
    usedIds.add(fileId);

    let secondaryFileId: string | undefined;
    if (slide.needsSecondaryPhoto && safeCandidates.length >= 2) {
      const candidateSec =
        matched?.secondaryFileId &&
        matched.secondaryFileId !== fileId &&
        candidateMap.has(matched.secondaryFileId)
          ? matched.secondaryFileId
          : pickUnusedFallback(fileId);
      secondaryFileId = candidateSec;
      usedIds.add(candidateSec);
    }

    return {
      slideIndex: idx,
      fileId,
      ...(secondaryFileId ? { secondaryFileId } : {}),
      reason: String(matched?.reason || 'Dipilih otomatis sesuai konteks slide.').trim().slice(0, 180),
    };
  });

  return {
    strategyNote: String(
      raw.strategyNote ||
        `Foto dari Google Drive dipasangkan otomatis untuk ${assignments.length} slide agar alur visual konsisten.`
    )
      .trim()
      .slice(0, 240),
    assignments,
  };
}

// --- Riset & Radar Live-Search Agents ---

export async function runAlgorithmRadar(params: {
  brand: BrandBrain;
  platform: AlgorithmRadarPlatform;
  focusNote?: string;
  language: OutputLanguage;
}): Promise<AlgorithmRadarOutput> {
  const lang = languageLabel(params.language);
  const nowYear = new Date().getFullYear();
  const prevYear = nowYear - 1;
  const temporalContext = buildTemporalContext(params.language, 'Indonesia');

  const searchPrompt = [
    `Search the live web for the latest ${prevYear} and ${nowYear} ${params.platform} algorithm updates, ranking signal changes, official announcements (e.g., platform head statements, creator blogs, newsroom posts), and reputable social media research studies (e.g., Buffer, Hootsuite, Sprout Social, Social Media Today, Later).`,
    params.focusNote?.trim()
      ? `Special user focus area: "${params.focusNote.trim()}".`
      : '',
    `Specifically distinguish between: (1) Official confirmed changes from ${params.platform}, (2) Observed practitioner/creator distribution trends, and (3) Popular myths recently debunked.`,
    `Include concrete ranking signals going UP (e.g., sends/DM shares, watch time, saves, original content, search SEO, trial reels, replies) and tactics going DOWN (e.g., watermarks, engagement bait, aggregator reposts, hashtag stuffing).`,
    `Return factual, detailed bullet points with approximate dates/periods and source names in ${lang}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const grounded = await invokeGroundedGeneration({
    contents: searchPrompt,
    tool: 'googleSearch',
    totalBudgetMs: 14_500,
  });

  const systemInstruction = [
    'You are a Senior Social Media Algorithm Intelligence Analyst & Organic Growth Strategist.',
    'Your job is to separate verified platform algorithm updates from creator rumors/myths, and translate them into clear, actionable rules for the active Brand Brain.',
    'STRICT ACCURACY RULES:',
    '- Prioritize factual evidence from the LIVE WEB SEARCH BRIEF below. Do NOT fabricate fake official announcements or fake dates.',
    '- Clearly label each change status as "official" (explicitly announced by the platform/leadership), "observation" (consistent creator/study pattern), or "myth_debunked" (common misconception proven wrong).',
    '- Make every "actionRule" and "suggestedActiveRules" entry concrete, concise, and immediately usable as an instruction for AI copywriters and content producers (e.g., "Buka 2 detik pertama dengan visual kontras dan hindari watermark aplikasi lain").',
    '- Tailor brandImpact and brandSpecificAdjustments specifically to the active Brand Brain niche, mode, and audience.',
    `Write all output in clear, natural ${lang}.`,
  ].join('\n');

  const userPrompt = [
    temporalContext,
    formatBrandBrainContext(params.brand),
    `TARGET PLATFORM: ${params.platform}`,
    params.focusNote?.trim() ? `USER FOCUS QUESTION: ${params.focusNote.trim()}` : '',
    grounded.text
      ? `=== LIVE GOOGLE SEARCH INTELLIGENCE (${grounded.sources.length} SOURCES) ===\n${grounded.text}\n=== END LIVE SEARCH ===`
      : 'NOTE: Live search returned limited snippets. Synthesize only well-established, verified platform ranking fundamentals and clearly distinguish official principles vs practitioner observations.',
    `Produce the structured Algorithm Radar report for ${params.platform} tailored to "${params.brand.brandName}".`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<
    Omit<AlgorithmRadarOutput, 'platform' | 'scannedAt' | 'sources' | 'groundingUsed'>
  >({
    agent: 'researcher',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: algorithmRadarSchema,
    primaryTimeoutMs: 32_000,
    fallbackTimeoutMs: 24_000,
    totalBudgetMs: 52_000,
  });

  const normalizeStatus = (val: string): AlgorithmChangeStatus => {
    if (val === 'official' || val === 'observation' || val === 'myth_debunked') return val;
    return 'observation';
  };
  const normalizeDirection = (val: string): AlgorithmSignalDirection => {
    if (val === 'boosted' || val === 'reduced' || val === 'shifted') return val;
    return 'shifted';
  };

  const changes = (Array.isArray(raw.changes) ? raw.changes : []).slice(0, 8).map((c) => ({
    title: String(c.title || 'Perubahan Sinyal Platform').trim(),
    status: normalizeStatus(String(c.status || '')),
    signalDirection: normalizeDirection(String(c.signalDirection || '')),
    effectivePeriod: String(c.effectivePeriod || `${nowYear}`).trim(),
    summary: String(c.summary || '').trim(),
    brandImpact: String(c.brandImpact || '').trim(),
    actionRule: String(c.actionRule || '').trim().slice(0, 220),
    sourceLabel: String(c.sourceLabel || '').trim() || undefined,
  }));

  return {
    platform: params.platform,
    scannedAt: new Date().toISOString(),
    timeframeLabel: String(raw.timeframeLabel || `Update ${prevYear}–${nowYear}`).trim(),
    executiveSummary: String(raw.executiveSummary || '').trim(),
    boostedSignals: (Array.isArray(raw.boostedSignals) ? raw.boostedSignals : [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 8),
    decliningSignals: (Array.isArray(raw.decliningSignals) ? raw.decliningSignals : [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 8),
    changes,
    brandSpecificAdjustments: (Array.isArray(raw.brandSpecificAdjustments)
      ? raw.brandSpecificAdjustments
      : []
    )
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 6),
    suggestedActiveRules: (Array.isArray(raw.suggestedActiveRules) ? raw.suggestedActiveRules : [])
      .map((s) => String(s).trim().slice(0, 220))
      .filter(Boolean)
      .slice(0, 8),
    sources: grounded.sources.slice(0, 8),
    groundingUsed: grounded.sources.length > 0 || grounded.text.length > 80,
  };
}

export async function runCompetitorGapResearch(params: {
  brand: BrandBrain;
  customCompetitors?: string[];
  focusNote?: string;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<CompetitorGapOutput> {
  const lang = languageLabel(params.language);
  const nowYear = new Date().getFullYear();
  const temporalContext = buildTemporalContext(params.language, 'Indonesia');
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);

  const mergedCompetitors = Array.from(
    new Set([
      ...(params.customCompetitors ?? []).map((c) => c.trim()).filter(Boolean),
      ...(params.brand.competitors ?? []).map((c) => c.trim()).filter(Boolean),
    ])
  ).slice(0, 6);

  const competitorQueryTarget =
    mergedCompetitors.length > 0
      ? mergedCompetitors.join(', ')
      : `top Indonesian brands/creators in "${params.brand.industryNiche}"`;

  const searchPrompt = [
    `Search the live web (${nowYear}) for content marketing themes, social media messaging angles, product/program positioning, and audience feedback around these competitors in Indonesia: ${competitorQueryTarget}.`,
    `Context niche: "${params.brand.industryNiche}". Our brand: "${params.brand.brandName}" with USP: "${params.brand.usp}".`,
    params.focusNote?.trim() ? `Extra research angle: "${params.focusNote.trim()}".` : '',
    `Identify: (1) What formats and topics competitors repeat heavily, (2) Obvious clichés, blindspots, or unanswered customer needs they miss, and (3) Concrete white-space content opportunities for "${params.brand.brandName}".`,
    `Return concise, factual bullet points in ${lang}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const grounded = await invokeGroundedGeneration({
    contents: searchPrompt,
    tool: 'googleSearch',
    totalBudgetMs: 14_500,
  });

  const systemInstruction = [
    'You are a Senior Competitive Intelligence & Content Differentiation Strategist.',
    'Your goal is to expose what competitors in the niche over-repeat and uncover high-converting, untapped Content Gaps tailored strictly to the active Brand Brain.',
    'STRICT RULES:',
    '- Every Content Gap idea must be immediately producible: sharp title, concrete channel/contentType, non-generic hook, 4-6 outline points, and a natural brand-aligned CTA.',
    '- Respect the Brand Brain mode (Business vs Personal vs Community) and NEVER use avoidWords.',
    '- If Active Algorithm Rules are provided, align recommended formats, hooks, and CTAs with them naturally.',
    `Write all output in crisp, natural ${lang}.`,
  ].join('\n');

  const userPrompt = [
    temporalContext,
    formatBrandBrainContext(params.brand),
    algorithmRulesBlock,
    `COMPETITORS / BENCHMARKS TO ANALYZE: ${competitorQueryTarget}`,
    params.focusNote?.trim() ? `USER FOCUS NOTE: ${params.focusNote.trim()}` : '',
    grounded.text
      ? `=== LIVE GOOGLE SEARCH COMPETITOR INTELLIGENCE (${grounded.sources.length} SOURCES) ===\n${grounded.text}\n=== END LIVE SEARCH ===`
      : 'NOTE: Live search returned limited snippets. Synthesize strategic competitor patterns & content gaps from Brand Brain, industry knowledge, and USP contrast.',
    `Generate the structured Competitor & Content Gap report for "${params.brand.brandName}".`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<
    Omit<CompetitorGapOutput, 'brandName' | 'scannedAt' | 'sources' | 'groundingUsed'>
  >({
    agent: 'researcher',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: competitorGapSchema,
    primaryTimeoutMs: 32_000,
    fallbackTimeoutMs: 24_000,
    totalBudgetMs: 52_000,
  });

  return {
    brandName: params.brand.brandName,
    scannedAt: new Date().toISOString(),
    competitorsAnalyzed:
      Array.isArray(raw.competitorsAnalyzed) && raw.competitorsAnalyzed.length > 0
        ? raw.competitorsAnalyzed.map((c) => String(c).trim()).filter(Boolean).slice(0, 8)
        : mergedCompetitors,
    marketOverview: String(raw.marketOverview || '').trim(),
    competitorPatterns: (Array.isArray(raw.competitorPatterns) ? raw.competitorPatterns : [])
      .slice(0, 6)
      .map((p) => ({
        competitor: String(p.competitor || 'Kompetitor').trim(),
        dominantFormats: (Array.isArray(p.dominantFormats) ? p.dominantFormats : [])
          .map((f) => String(f).trim())
          .filter(Boolean)
          .slice(0, 5),
        mainAngles: (Array.isArray(p.mainAngles) ? p.mainAngles : [])
          .map((a) => String(a).trim())
          .filter(Boolean)
          .slice(0, 5),
        weaknessOrBlindspot: String(p.weaknessOrBlindspot || '').trim(),
      })),
    contentGaps: (Array.isArray(raw.contentGaps) ? raw.contentGaps : []).slice(0, 8).map((g) => ({
      title: String(g.title || 'Ide Celah Konten').trim(),
      channel: String(g.channel || 'Instagram').trim(),
      contentType: String(g.contentType || 'Instagram Carousel (4:5)').trim(),
      angle: String(g.angle || '').trim(),
      whyCompetitorsMissIt: String(g.whyCompetitorsMissIt || '').trim(),
      hook: String(g.hook || '').trim(),
      outlinePoints: (Array.isArray(g.outlinePoints) ? g.outlinePoints : [])
        .map((pt) => String(pt).trim())
        .filter(Boolean)
        .slice(0, 7),
      cta: String(g.cta || '').trim(),
    })),
    sources: grounded.sources.slice(0, 8),
    groundingUsed: grounded.sources.length > 0 || grounded.text.length > 80,
  };
}

export async function runAudienceVoiceResearch(params: {
  brand: BrandBrain;
  focusTopic?: string;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
  performanceMemory?: PerformanceMemorySnippet[];
}): Promise<AudienceVoiceOutput> {
  const lang = languageLabel(params.language);
  const nowYear = new Date().getFullYear();
  const temporalContext = buildTemporalContext(params.language, 'Indonesia');
  const algorithmRulesBlock = formatActiveAlgorithmRulesContext(params.activeAlgorithmRules);
  const perfMemoryBlock = formatPerformanceMemoryContext(params.performanceMemory);
  const effectiveTopic = params.focusTopic?.trim() || params.brand.industryNiche;

  const searchPrompt = [
    `Search the live web (${nowYear}) for real Indonesian audience questions, frustrations, search queries, Reddit/Quora/forum/TikTok/Instagram comment debates, and emerging curiosity around "${effectiveTopic}" (Brand context: ${params.brand.brandName} — ${params.brand.productDetails}).`,
    `Capture: (1) Rising topics and search queries people are actively looking up right now, (2) Exact colloquial Indonesian words/phrases real people use when asking or complaining (not formal marketing jargon), and (3) Common objections, comparisons, and "how-to" confusion.`,
    `Return detailed, grounded bullet points in ${lang}.`,
  ].join('\n');

  const grounded = await invokeGroundedGeneration({
    contents: searchPrompt,
    tool: 'googleSearch',
    totalBudgetMs: 14_500,
  });

  const systemInstruction = [
    'You are a Senior Voice-of-Customer (VoC) & Search Intent Researcher for Indonesian digital audiences.',
    'Your job is to surface authentic, unpolished audience questions, worries, and exact daily phrases, then turn each one into a high-resonance content idea for the active Brand Brain.',
    'STRICT RULES:',
    '- rawAudiencePhrase MUST sound like a real human commenting on Instagram/TikTok or typing into Google (natural, relatable, zero corporate stiffness).',
    '- Distribute recommendedFormat thoughtfully across "Carousel", "Reels / TikTok", "IG Story Q&A", and "Artikel SEO".',
    '- Strictly follow Brand Brain tone, mode, and avoidWords. Apply any Active Algorithm Rules naturally.',
    '- Whenever Winning Content / Underperform Performance Memory is provided, prioritize content ideas and hooks that double down on proven winning angles/formats and avoid weak patterns.',
    `Write all output in natural ${lang}.`,
  ].join('\n');

  const userPrompt = [
    temporalContext,
    formatBrandBrainContext(params.brand),
    perfMemoryBlock,
    algorithmRulesBlock,
    `RESEARCH FOCUS TOPIC: ${effectiveTopic}`,
    grounded.text
      ? `=== LIVE GOOGLE SEARCH AUDIENCE VOICE INTELLIGENCE (${grounded.sources.length} SOURCES) ===\n${grounded.text}\n=== END LIVE SEARCH ===`
      : 'NOTE: Live search returned limited snippets. Synthesize high-precision Indonesian audience questions, search intent, and vernacular vocabulary directly from Brand Brain target audience and pain points.',
    `Produce the structured Audience Voice & Search Intent report for "${params.brand.brandName}".`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<
    Omit<AudienceVoiceOutput, 'brandName' | 'scannedAt' | 'sources' | 'groundingUsed'>
  >({
    agent: 'researcher',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: audienceVoiceSchema,
    primaryTimeoutMs: 32_000,
    fallbackTimeoutMs: 24_000,
    totalBudgetMs: 52_000,
  });

  const normalizeIntent = (val: string): AudienceIntentType => {
    if (
      val === 'Problem' ||
      val === 'Comparison' ||
      val === 'How-To' ||
      val === 'Objection' ||
      val === 'Trend'
    ) {
      return val;
    }
    return 'Problem';
  };

  const normalizeFormat = (val: string): AudienceRecommendedFormat => {
    if (
      val === 'Carousel' ||
      val === 'Reels / TikTok' ||
      val === 'IG Story Q&A' ||
      val === 'Artikel SEO'
    ) {
      return val;
    }
    return 'Carousel';
  };

  return {
    brandName: params.brand.brandName,
    scannedAt: new Date().toISOString(),
    focusTopic: String(raw.focusTopic || effectiveTopic).trim(),
    executiveSummary: String(raw.executiveSummary || '').trim(),
    risingTopics: (Array.isArray(raw.risingTopics) ? raw.risingTopics : [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 8),
    exactVocabulary: (Array.isArray(raw.exactVocabulary) ? raw.exactVocabulary : [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 12),
    voiceItems: (Array.isArray(raw.voiceItems) ? raw.voiceItems : []).slice(0, 10).map((item) => ({
      questionOrPain: String(item.questionOrPain || '').trim(),
      rawAudiencePhrase: String(item.rawAudiencePhrase || '').trim(),
      intentType: normalizeIntent(String(item.intentType || '')),
      recommendedFormat: normalizeFormat(String(item.recommendedFormat || '')),
      title: String(item.title || 'Ide Konten Suara Audiens').trim(),
      suggestedHook: String(item.suggestedHook || '').trim(),
      contentAngle: String(item.contentAngle || '').trim(),
      cta: String(item.cta || '').trim(),
    })),
    sources: grounded.sources.slice(0, 8),
    groundingUsed: grounded.sources.length > 0 || grounded.text.length > 80,
  };
}

export async function runFacebookEditorialSummary(params: {
  brand: BrandBrain;
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword?: string;
  articleUrl?: string;
  urlSlug?: string;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<FacebookEditorialSummaryOutput> {
  const effectiveLang = languageLabel(params.language);
  const resolvedUrl =
    params.articleUrl?.trim() ||
    (params.urlSlug?.trim()
      ? `https://[website-anda]/${params.urlSlug.trim().replace(/^\/+/, '')}`
      : 'https://[link-artikel-website-anda]');

  const systemInstruction = [
    'You are a Senior Editorial Social Media Director specializing in Facebook Page micro-editorial distribution for high-credibility digital publications and brands.',
    `Write EVERY output strictly in ${effectiveLang}.`,
    'STRICT FACEBOOK PAGE BEST-PRACTICE RULES:',
    '1. NEVER copy-paste the full article verbatim. Distill the single sharpest editorial angle + 3 to 5 concrete, verified highlights strictly grounded in the source article.',
    '2. Keep `postCaption` concise, breathable, and engaging: 120 to 210 words with short 1-3 line paragraphs suited for Facebook Page feed reading.',
    '3. CRITICAL ALGORITHM RULE: `postCaption` MUST NOT contain any external URL (`http://`, `https://`, or bare `.com` link) inside the caption body — Facebook penalizes reach when external links sit in the main caption of a photo post. Instead, close the caption naturally by directing readers to the First Comment ("Arsip lengkap & daftar sumber tersedia di kolom komentar pertama 👇") plus one warm, open-ended discussion question.',
    '4. Respect ALL Brand Brain tone rules, mandatory do-use conventions (such as closing metadata line `📍 Koordinat/Lokasi · 📚 Sumber: ... · 📸 Kredit Foto: ...` if specified in the Brand Brain), and strictly avoid every forbidden word/cliché.',
    '5. `firstCommentText` MUST be ready to copy-paste as the First Comment right after publishing, warmly inviting readers to read the full archive/article and containing the exact article URL provided.',
    '6. `photoDirections` must suggest 1 to 3 concrete native photo/visual uploads to pair with this Facebook Page post (never a bare link preview).',
    '7. Do NOT invent facts, coordinates, or citations not present in the source article or Brand Brain.',
  ].join('\n');

  const userPrompt = [
    formatBrandBrainContext(params.brand),
    formatActiveAlgorithmRulesContext(params.activeAlgorithmRules),
    `ARTICLE TITLE: ${params.articleTitle}`,
    params.seedKeyword ? `SEED KEYWORD / TOPIC: ${params.seedKeyword}` : '',
    `ARTICLE URL FOR FIRST COMMENT ONLY (NEVER PUT IN MAIN CAPTION): ${resolvedUrl}`,
    '',
    'SOURCE SEO ARTICLE (MARKDOWN):',
    params.articleMarkdown.slice(0, 12_000),
    '',
    'Create the Facebook Page Micro-Editorial Summary package following the JSON schema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<FacebookEditorialSummaryOutput>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: facebookEditorialSummarySchema,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 45_000,
  });

  // Defensive post-check: strip accidental raw http(s) URLs from main caption body
  const sanitizedCaption = String(raw.postCaption || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const rawFirstComment = String(raw.firstCommentText || '').trim();
  const ensuredFirstComment =
    resolvedUrl && !rawFirstComment.includes(resolvedUrl)
      ? `${rawFirstComment}\n${resolvedUrl}`.trim()
      : rawFirstComment;

  return {
    headlineHook: String(raw.headlineHook || params.articleTitle).trim(),
    postCaption: sanitizedCaption,
    firstCommentText: ensuredFirstComment,
    discussionPrompt: String(raw.discussionPrompt || '').trim(),
    photoDirections: (Array.isArray(raw.photoDirections) ? raw.photoDirections : [])
      .map((item) => String(item).trim())
      .filter(Boolean)
      .slice(0, 3),
    suggestedBestTime: String(raw.suggestedBestTime || '19:30 WIB').trim(),
    editorialNotes: String(raw.editorialNotes || '').trim(),
  };
}

export async function runThreadsStoryGenerator(params: {
  brand: BrandBrain;
  topicOrPremise?: string;
  sourceTitle?: string;
  sourceBody?: string;
  perspective: ThreadsStoryPerspective;
  storyStyle: ThreadsStoryStyle;
  postCount: number;
  language: OutputLanguage;
  activeAlgorithmRules?: string[];
}): Promise<ThreadsStoryOutput> {
  const effectiveLang = languageLabel(params.language);
  const safePostCount = Math.max(3, Math.min(7, Math.round(params.postCount || 5)));
  const autoPersonal = isPersonalBrand(params.brand);
  const resolvedPerspective: 'personal-aku' | 'practitioner-case' =
    params.perspective === 'auto'
      ? autoPersonal
        ? 'personal-aku'
        : 'practitioner-case'
      : params.perspective;

  const perspectiveInstruction =
    resolvedPerspective === 'personal-aku'
      ? 'VOICE PERSPECTIVE: First-person Personal Brand ("Aku" / "Saya" natural Indonesian spoken tone). Write like a reflective founder/practitioner sharing a real personal story, behind-the-scenes observation, honest mistake, or everyday turning point. Warm, human, humble, zero corporate jargon.'
      : 'VOICE PERSPECTIVE: Practitioner / Real-Case Brand Storyteller. Tell a grounded, relatable micro-story from real client/student/UMKM field encounters (e.g. "Kemarin ada pemilik usaha yang...", "Sering banget lihat orang..."), unpacking one sharp practical insight gently without sounding salesy or lecturing.';

  const styleInstructionMap: Record<ThreadsStoryStyle, string> = {
    'micro-story':
      'STORY STYLE: Connected Micro-Storytelling. Open with a curiosity hook / open loop (no spoiler), build tension with short narrative beats & real dialogue, deliver a clear turning point / aha-moment, and close with a warm reply-trigger question.',
    'real-case':
      'STORY STYLE: Field Case Breakdown. Start with a concrete real-world situation/problem, walk through what actually went wrong in crisp short lines, show the simple shift that worked, and ask readers about their own experience.',
    'unpopular-opinion':
      'STORY STYLE: Honest Contrarian / Unpopular Opinion told through short story beats. Open with a calm, sharp contrarian observation (not angry clickbait), back it up with relatable real-life logic across connected posts, and invite respectful debate in replies.',
    'discussion-spark':
      'STORY STYLE: Relatable Story → High-Reply Conversation Starter. Share a brief, vivid everyday dilemma across connected short posts that naturally makes readers want to share their own take or story in the replies.',
  };

  const systemInstruction = [
    'You are an Indonesian Threads Editorial Storyteller specializing in high-retention connected micro-storytelling threads.',
    `Write EVERY output strictly in ${effectiveLang}.`,
    perspectiveInstruction,
    styleInstructionMap[params.storyStyle],
    'STRICT THREADS WRITING CRAFT RULES:',
    `1. Produce EXACTLY ${safePostCount} connected posts in the "posts" array that flow seamlessly from Post 1 to Post ${safePostCount}.`,
    '2. HARD CHARACTER LIMIT: EVERY single post MUST be strictly between 120 and 440 characters (NEVER exceed 500 characters).',
    '3. SHORT-SENTENCE AIRY RHYTHM: Use short, crisp sentences (5–14 words per sentence). Break every 1–2 sentences with a blank line (\\n\\n) so the post reads effortlessly on mobile screens. NEVER write dense 4-line blocks of text.',
    '4. THREADS-NATIVE PURITY: NEVER put hashtags (#anything) inside any post text. NEVER put numbering prefixes like "1/5", "Thread:", "Post 1:", or "🧵" inside the post text (the UI handles numbering).',
    '5. ZERO AI CLICHÉS: Strictly forbid "Di era digital", "Yuk simak!", "Jangan lupa like, komen, dan share", "Sobat...", "Tahukah kamu?", or stiff formal brochure Indonesian. Sound like a thoughtful human typing directly on Threads.',
    '6. TOPIC TAG: Provide exactly ONE clean, natural `topicTag` (1–3 words, NO `#` symbol, e.g. "Marketing UMKM", "Personal Branding", "Konten Kreator").',
    '7. Respect ALL Brand Brain voice rules, audience reality, doUse cues, and strictly avoid every avoidWord.',
    '8. If source draft content is provided, preserve its real core insight/facts while completely rewriting its rhythm into a natural connected Threads micro-story (do NOT copy-paste Instagram caption format or slide headers).',
  ].join('\n');

  const userPrompt = [
    formatBrandBrainContext(params.brand),
    formatActiveAlgorithmRulesContext(params.activeAlgorithmRules),
    params.topicOrPremise?.trim()
      ? `USER STORY PREMISE / IDEA:\n${params.topicOrPremise.trim().slice(0, 2000)}`
      : '',
    params.sourceTitle?.trim() ? `SOURCE QUEUE DRAFT TITLE:\n${params.sourceTitle.trim()}` : '',
    params.sourceBody?.trim()
      ? `SOURCE QUEUE DRAFT CONTENT (ADAPT INTO CONNECTED THREADS STORY):\n${params.sourceBody.trim().slice(0, 6000)}`
      : '',
    `Target connected thread length: EXACTLY ${safePostCount} posts.`,
    'Return valid JSON matching the schema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const raw = await generateStructuredJson<ThreadsStoryOutput>({
    agent: 'copywriter',
    model: 'gemini-4-hydrogen',
    thinkingLevelOverride: ThinkingLevel.LOW,
    systemInstruction,
    userPrompt,
    schema: threadsStorySchema,
    primaryTimeoutMs: 28_000,
    fallbackTimeoutMs: 20_000,
    totalBudgetMs: 45_000,
  });

  const cleanPosts = (Array.isArray(raw.posts) ? raw.posts : [])
    .map((p, idx) => {
      const cleanedText = String(p?.text || '')
        .replace(/^\s*(?:\[?Post\s*\d+(?:\/\d+)?\]?|\d+\/\d+|🧵)\s*[:\-–.]?\s*/i, '')
        .replace(/(?:^|\s)#[A-Za-z0-9_]+/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const bounded =
        cleanedText.length > THREADS_MAX_POST_CHARS
          ? `${cleanedText.slice(0, THREADS_MAX_POST_CHARS - 1).trimEnd()}…`
          : cleanedText;
      return {
        role: String(p?.role || `Post ${idx + 1}`).trim().slice(0, 48),
        text: bounded,
      };
    })
    .filter((p) => p.text.length > 0)
    .slice(0, 8);

  if (cleanPosts.length === 0) {
    throw new Error('AI tidak menghasilkan kartu utas Threads. Coba tulis premis yang lebih spesifik.');
  }

  return {
    title: String(raw.title || params.sourceTitle || params.topicOrPremise || 'Utas Threads')
      .trim()
      .slice(0, 90),
    topicTag: String(raw.topicTag || '')
      .replace(/^#+/, '')
      .trim()
      .slice(0, 45),
    perspectiveUsed: String(
      raw.perspectiveUsed ||
        (resolvedPerspective === 'personal-aku'
          ? 'Personal Storytelling ("Aku")'
          : 'Cerita Kasus Praktisi')
    ).trim(),
    posts: cleanPosts,
    suggestedBestTime: String(raw.suggestedBestTime || '20:00 WIB').trim(),
    storyNotes: String(raw.storyNotes || '').trim(),
  };
}













