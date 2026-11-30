export type OutputLanguage = 'id' | 'en';

export type AdObjective = 'Traffic' | 'Leads' | 'Sales';

export type QueueStatus = 'Draft' | 'Approved' | 'Scheduled';

export type AgentKey =
  | 'orchestrator'
  | 'researcher'
  | 'copywriter'
  | 'ads'
  | 'seo'
  | 'analyst';

export type StepStatus = 'idle' | 'running' | 'done' | 'error';

export interface BrandBrain {
  id: string;
  brandName: string;
  industryNiche: string;
  productDetails: string;
  usp: string;
  targetAudience: {
    demographics: string;
    psychographics: string;
    corePainPoints: string[];
  };
  toneOfVoice: {
    style: string;
    doUse: string[];
    avoidWords: string[];
  };
  competitors: string[];
  defaultLanguage: OutputLanguage;
  updatedAt: string;
}

export interface OrchestratorBrief {
  campaignName: string;
  corePositioning: string;
  primaryAngle: string;
  offerSummary: string;
  targetKpis: string[];
  agentDirectives: {
    researcher: string;
    copywriter: string;
    adsSpecialist: string;
    seoWriter: string;
  };
}

export interface AudiencePersona {
  name: string;
  profile: string;
  keyDesires: string[];
  buyingObjections: string[];
}

export interface CompetitorGap {
  competitor: string;
  positioning: string;
  opportunityGap: string;
}

export interface CampaignAngleIdea {
  angleTitle: string;
  rationale: string;
  emotionalTrigger: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MarketResearchOutput {
  personas: AudiencePersona[];
  competitorGaps: CompetitorGap[];
  marketTrends: string[];
  campaignAngles: CampaignAngleIdea[];
  contentHooks: string[];
  sources?: GroundingSource[];
}

export interface SocialPostItem {
  platform: 'Instagram' | 'TikTok' | 'LinkedIn' | string;
  format: string;
  hook: string;
  body: string;
  cta: string;
  visualDirection: string;
  hashtags: string[];
}

export interface EmailSequenceItem {
  emailNumber: number;
  stage: string;
  subjectLine: string;
  previewText: string;
  bodyMarkdown: string;
  ctaLabel: string;
}

export interface LandingPageCopy {
  heroHeadline: string;
  heroSubheadline: string;
  valueBullets: string[];
  socialProofPrompt: string;
  faqItems: Array<{ question: string; answer: string }>;
  primaryCta: string;
}

export interface ContentStrategyOutput {
  socialPosts: SocialPostItem[];
  emailSequence: EmailSequenceItem[];
  landingPage: LandingPageCopy;
}

export interface MetaAdVariation {
  variationName: string;
  framework: 'AIDA' | 'PAS' | string;
  primaryText: string;
  headline: string;
  description: string;
  ctaButton: string;
  creativeBrief: {
    format: string;
    visualHookFirst3Sec: string;
    scriptOutline: string;
  };
  targetingSuggestions: {
    interests: string[];
    lookalikeIdea: string;
    placements: string[];
  };
}

export interface GoogleAdVariation {
  variationName: string;
  framework: 'AIDA' | 'PAS' | string;
  headlines: string[];
  descriptions: string[];
  sitelinks: string[];
  keywordTargets: string[];
}

export interface PerformanceAdsOutput {
  metaAds: MetaAdVariation[];
  googleAds: GoogleAdVariation[];
}

export interface KeywordCluster {
  clusterName: string;
  keywords: string[];
}

export interface SeoContentOutput {
  seedKeyword: string;
  searchIntent: string;
  keywordClusters: KeywordCluster[];
  metaTags: {
    titleTag: string;
    metaDescription: string;
    slug: string;
  };
  outline: string[];
  fullArticleMarkdown: string;
}

export interface CampaignMetricsInput {
  campaignTitle: string;
  channel: string;
  ctr: number;
  cpc: number;
  roas: number;
  engagementRate: number;
  conversionRate: number;
  adSpend: number;
  currency: string;
  notes: string;
}

export interface BottleneckDiagnosis {
  metric: string;
  severity: 'High' | 'Medium' | 'Low' | string;
  diagnosis: string;
  rootCause: string;
}

export interface AbTestRecommendation {
  hypothesis: string;
  variantA: string;
  variantB: string;
  primaryMetric: string;
  expectedImpact: string;
}

export interface CampaignAnalysisOutput {
  overallHealth: string;
  executiveSummary: string;
  bottlenecks: BottleneckDiagnosis[];
  abTests: AbTestRecommendation[];
  priorityActionPlan: string[];
}

export interface CampaignKit {
  id: string;
  brandId: string;
  brandName: string;
  goal: string;
  adObjective: AdObjective;
  language: OutputLanguage;
  useSearchGrounding: boolean;
  includeSeo: boolean;
  createdAt: string;
  orchestratorBrief?: OrchestratorBrief;
  marketResearch?: MarketResearchOutput;
  contentStrategy?: ContentStrategyOutput;
  performanceAds?: PerformanceAdsOutput;
  seoContent?: SeoContentOutput;
  revisionCounts: Partial<Record<AgentKey, number>>;
}

export type ImageAspectRatio = '1:1' | '4:5' | '9:16' | '16:9';

export type VisualCardTheme =
  | 'navy-gold'
  | 'ivory-editorial'
  | 'emerald-botanical'
  | 'coral-promo';

export interface UploadedMediaResult {
  imageUrl: string;
  relativeUrl: string;
  mimeType: string;
  aspectRatio: ImageAspectRatio;
  sizeBytes: number;
}

export interface ContentQueueItem {
  id: string;
  campaignId?: string;
  brandName: string;
  title: string;
  agentSource: AgentKey;
  channel: string;
  contentType: string;
  body: string;
  metadataSummary: string;
  status: QueueStatus;
  scheduledFor: string;
  revisionCount: number;
  updatedAt: string;
  imageUrl?: string;
  imageAspectRatio?: ImageAspectRatio;
}

export interface BlueprintPayload {
  models: Record<AgentKey, string>;
  prompts: Array<{
    key: AgentKey;
    title: string;
    model: string;
    roleSummary: string;
    systemPrompt: string;
  }>;
  brandBrainSchemaExample: BrandBrain;
  campaignOutputSchemaOutline: Record<string, unknown>;
}

export interface UrlIngestResult {
  brandName: string;
  industryNiche: string;
  productDetails: string;
  usp: string;
  targetAudience: {
    demographics: string;
    psychographics: string;
    corePainPoints: string[];
  };
  toneOfVoice: {
    style: string;
    doUse: string[];
    avoidWords: string[];
  };
  competitors: string[];
  defaultLanguage: OutputLanguage;
  extractionNotes: string;
}

export interface GuardrailIssue {
  category: 'Brand Voice' | 'Taboo Words' | 'Ad Policy' | 'Clarity' | string;
  severity: 'High' | 'Medium' | 'Low' | string;
  excerpt: string;
  reason: string;
  suggestion: string;
}

export interface GuardrailCheckOutput {
  verdict: 'Pass' | 'Warning' | 'Fail' | string;
  summary: string;
  matchedAvoidWords: string[];
  issues: GuardrailIssue[];
  safeRewrite: string;
}

export interface ParsedCsvCampaignRow {
  campaignTitle: string;
  channel: string;
  ctr: number;
  cpc: number;
  roas: number;
  engagementRate: number;
  conversionRate: number;
  adSpend: number;
  currency: string;
  notes: string;
}

export type ContentPillar = 'Awareness' | 'Engagement' | 'Social Proof' | 'Conversion';

export interface CalendarSlot {
  dayNumber: number;
  weekNumber: number;
  scheduledDate: string; // YYYY-MM-DD
  bestTime: string; // HH:MM
  channel: string;
  pillar: ContentPillar | string;
  format: string;
  title: string;
  hook: string;
  captionBody: string;
  cta: string;
  visualCue: string;
}

export interface ContentCalendarOutput {
  monthTheme: string;
  strategySummary: string;
  pillarDistribution: {
    awareness: number;
    engagement: number;
    socialProof: number;
    conversion: number;
  };
  slots: CalendarSlot[];
}

export type WebhookProvider = 'make' | 'n8n' | 'zapier' | 'custom';
export type WebhookAuthHeader = 'none' | 'Authorization' | 'X-API-Key' | 'X-Webhook-Secret';
export type WebhookRoutingMode = 'shared' | 'dedicated';

export interface WebhookConfig {
  provider: WebhookProvider;
  url: string;
  authHeader: WebhookAuthHeader;
  accountTag?: string;
}

export interface BrandWebhookOverride extends WebhookConfig {
  mode: WebhookRoutingMode;
}

export interface WebhookProfilesStore {
  shared: WebhookConfig;
  byBrand: Record<string, BrandWebhookOverride>;
}

export interface WebhookDispatchLog {
  id: string;
  sentAt: string;
  brandName?: string;
  provider: WebhookProvider;
  urlHost: string;
  itemCount: number;
  isTest: boolean;
  ok: boolean;
  statusCode: number;
  message: string;
}

export interface WebhookPublishResult {
  ok: boolean;
  statusCode: number;
  urlHost: string;
  itemCount: number;
  responsePreview: string;
  sentAt: string;
}

export const BRAND_BRAIN_PRESETS: BrandBrain[] = [
  {
    id: 'brand_nusaskin',
    brandName: 'NusaSkin Lab',
    industryNiche: 'Skincare Barrier Repair Lokal (DTC)',
    productDetails:
      'Serum 5X Ceramide & Panthenol 5% untuk kulit sensitif iklim tropis. Terdaftar BPOM, tekstur gel-water ringan, harga Rp149.000/30ml, tersedia bundling Travel Kit akhir tahun.',
    usp: 'Formulasi ringan bebas lengket khusus iklim lembap Indonesia; membantu menenangkan kulit kemerahan dan mengunci hidrasi dalam 72 jam tanpa memicu komedo.',
    targetAudience: {
      demographics: 'Wanita & pria usia 22–35 tahun, pekerja urban di Jabodetabek, Bandung, dan Surabaya',
      psychographics:
        'Kritis terhadap daftar bahan aktif, lelah mencoba skincare viral yang bikin breakout, mencari rutinitas minimalis 2–3 langkah yang terbukti aman.',
      corePainPoints: [
        'Kulit perih dan kemerahan akibat over-exfoliating atau sering terpapar AC kantor',
        'Pelembap atau serum barrier lain terasa berat, berminyak, dan luntur saat berkeringat',
        'Bingung memilih produk aman di tengah klaim pemasaran yang berlebihan',
      ],
    },
    toneOfVoice: {
      style: 'Cerdas, hangat, empatik, berbasis sains yang mudah dicerna — seperti teman dermatologist yang jujur',
      doUse: [
        'Bahasa Indonesia natural sehari-hari',
        'Fakta konsentrasi bahan aktif secara transparan',
        'Empati konkret pada masalah kulit harian',
      ],
      avoidWords: ['Ajaib', 'Instan 1 malam', '100% pasti sembuh', 'Putih seketika'],
    },
    competitors: ['Skintific', 'Somethinc', 'Avoskin'],
    defaultLanguage: 'id',
    updatedAt: '2026-11-29T09:00:00.000Z',
  },
  {
    id: 'brand_flowledger',
    brandName: 'Flowledger',
    industryNiche: 'B2B Automated Finance & Cashflow SaaS',
    productDetails:
      'Cloud cashflow forecasting & automated invoice reconciliation platform built for 10–150 person digital agencies and SaaS teams. Pricing starts at $79/month with 14-day free trial.',
    usp: 'Connects multi-currency bank accounts, Stripe, and accounting ledgers in 4 minutes to deliver real-time 90-day runway projections without spreadsheet maintenance.',
    targetAudience: {
      demographics: 'Founders, COOs, and Finance Leads at 10–150 employee tech & creative agencies globally',
      psychographics:
        'Time-constrained operators who hate Friday afternoon spreadsheet reconciliation and want clear forward-looking runway visibility before hiring.',
      corePainPoints: [
        'Hours wasted reconciling Stripe payouts, invoices, and multi-currency bank fees manually',
        'Cashflow blind spots when scaling headcount or waiting on Net-45 client invoices',
        'Legacy ERP software is bloated, expensive, and takes months to onboard',
      ],
    },
    toneOfVoice: {
      style: 'Crisp, authoritative, operator-to-operator, zero fluff, numbers-driven',
      doUse: ['Concrete time-saved metrics', 'Direct operational clarity', 'Short punchy sentences'],
      avoidWords: ['Revolutionary', 'Game-changer', 'Synergy', 'Unlock your potential'],
    },
    competitors: ['Float', 'Pulse', 'Jirav'],
    defaultLanguage: 'en',
    updatedAt: '2026-11-29T09:00:00.000Z',
  },
];

export const SAMPLE_METRICS_PRESETS: CampaignMetricsInput[] = [
  {
    campaignTitle: 'Meta Ads — Promo Akhir Tahun Diskon 35%',
    channel: 'Meta Ads (Instagram Reels & Stories)',
    ctr: 0.92,
    cpc: 3450,
    roas: 1.65,
    engagementRate: 2.1,
    conversionRate: 1.15,
    adSpend: 18500000,
    currency: 'IDR',
    notes:
      'Frekuensi iklan sudah 3.8 dalam 10 hari terakhir. Menggunakan foto produk statis di 2 adset utama, traffic diarahkan langsung ke homepage bukan landing page promo.',
  },
  {
    campaignTitle: 'Google Search + LinkedIn — Q4 Free Trial Acquisition',
    channel: 'Google Search & LinkedIn Sponsored Content',
    ctr: 3.85,
    cpc: 6.4,
    roas: 2.1,
    engagementRate: 4.6,
    conversionRate: 1.4,
    adSpend: 8400,
    currency: 'USD',
    notes:
      'High click-through rate on cashflow forecasting keywords, but 74% of visitors drop off on the signup form asking for credit card upfront.',
  },
];
