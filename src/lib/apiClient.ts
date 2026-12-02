import type {
  AbTestRecommendation,
  AdObjective,
  AgentKey,
  BlueprintPayload,
  BrandBrain,
  BrandMode,
  CampaignAnalysisOutput,
  CampaignMetricsInput,
  CarouselSlideDraft,
  ContentCalendarOutput,
  ContentQueueItem,
  ContentRepurposeOutput,
  ContentStrategyOutput,
  DrivePhotoCandidate,
  DrivePhotoContentContext,
  DrivePhotoRecommendOutput,
  GuardrailCheckOutput,
  ImageAspectRatio,
  MarketResearchOutput,
  OrchestratorBrief,
  OrganicMetricsInput,
  OrganicRehookOutput,
  OutputLanguage,
  PerformanceAdsOutput,
  ReelsLeadCopyOutput,
  RepurposeTargetChannel,
  SeoContentOutput,
  SeoOutputFormat,
  SeoSourceQueueDraft,
  UploadedMediaResult,
  UrlIngestResult,
  VisualIdentityExtractResult,
  VisualIdentityRecommendationsResult,
  WebhookAuthHeader,
  WebhookProvider,
  WebhookPublishResult,
} from '../shared/marketingTypes';

async function postJson<T>(url: string, body: unknown): Promise<{ data: T; model: string }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    let fallbackMessage = `Request failed with status ${response.status}`;
    if (response.status === 504) {
      fallbackMessage =
        'Waktu tunggu server habis (504). Proses AI atau pencarian URL terlalu lama — coba klik ulang sekali lagi, atau tempel Bio & info produk singkat agar ekstraksi berjalan jauh lebih cepat.';
    } else if (response.status === 502 || response.status === 503) {
      fallbackMessage =
        'Server sedang sibuk sementara (502/503). Tunggu beberapa detik lalu coba ulangi.';
    }
    const message = typeof payload.error === 'string' ? payload.error : fallbackMessage;
    throw new Error(message);
  }

  return payload as { data: T; model: string };
}

export async function fetchBlueprint(): Promise<BlueprintPayload> {
  const response = await fetch('/api/blueprint');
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
}) {
  return postJson<OrchestratorBrief>('/api/orchestrator/brief', params);
}

export function requestMarketResearch(params: {
  brand: BrandBrain;
  goal: string;
  orchestratorBrief?: OrchestratorBrief;
  language: OutputLanguage;
  useSearchGrounding: boolean;
}) {
  return postJson<MarketResearchOutput>('/api/agents/researcher', params);
}

export function requestContentCopy(params: {
  brand: BrandBrain;
  goal: string;
  orchestratorBrief?: OrchestratorBrief;
  marketResearch?: MarketResearchOutput;
  language: OutputLanguage;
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
  language: OutputLanguage;
}) {
  return postJson<SeoContentOutput>('/api/agents/seo', params);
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
  brandMode?: BrandMode;
  language: OutputLanguage;
}) {
  return postJson<UrlIngestResult>('/api/agents/ingest-url', params);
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

export function uploadQueueVisualMedia(params: {
  dataUrl: string;
  aspectRatio: ImageAspectRatio;
}) {
  return postJson<UploadedMediaResult>('/api/media/upload', params);
}

export interface VideoUploadModeInfo {
  mode: 'presigned' | 'client-token' | 'url-only';
  maxSizeMb: number;
  allowedContentTypes: string[];
}

export async function fetchVideoUploadMode(): Promise<VideoUploadModeInfo> {
  const response = await fetch('/api/media/video-upload-mode');
  if (!response.ok) {
    return {
      mode: 'url-only',
      maxSizeMb: 100,
      allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm'],
    };
  }
  const payload = (await response.json()) as { data?: VideoUploadModeInfo };
  return (
    payload.data ?? {
      mode: 'url-only',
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


