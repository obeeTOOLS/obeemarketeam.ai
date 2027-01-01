export type OutputLanguage = 'id' | 'en';

export type BrandMode = 'business' | 'personal' | 'community';

export type PersonalPronoun = 'aku' | 'saya' | 'gua' | 'I';

export interface PersonalBrandProfile {
  roleTitle: string;
  pronoun: PersonalPronoun;
  storyPillars: string[];
  affiliatedBusiness?: string;
  signatureSignOff?: string;
}

export const DEFAULT_PERSONAL_BRAND_PROFILE: PersonalBrandProfile = {
  roleTitle: '',
  pronoun: 'aku',
  storyPillars: [
    'Behind-the-scenes & breakdown proses kerja di lapangan',
    'Opini jujur & insight praktis seputar industri dan bisnis',
    'Cerita perjalanan founder, tim, dan kolaborasi komunitas',
  ],
  affiliatedBusiness: '',
  signatureSignOff: '',
};

export type AdObjective = 'Traffic' | 'Leads' | 'Sales';

export type QueueStatus = 'Draft' | 'In Production' | 'Approved' | 'Scheduled' | 'Published';

export type AgentKey =
  | 'orchestrator'
  | 'researcher'
  | 'copywriter'
  | 'ads'
  | 'seo'
  | 'analyst';

export type StepStatus = 'idle' | 'running' | 'done' | 'error';

export type VisualFontStyle =
  | 'modern-sans'
  | 'editorial-serif'
  | 'editorial-soft'
  | 'bold-promo'
  | 'tech-modern'
  | 'cinema-condensed';

export interface VisualFontOption {
  id: VisualFontStyle;
  label: string;
  shortLabel: string;
  description: string;
  headingFamily: string;
  bodyFamily: string;
  canvasLoadSpec: string;
}

export const VISUAL_FONT_OPTIONS: VisualFontOption[] = [
  {
    id: 'editorial-serif',
    label: 'Editorial Klasik (Playfair Display)',
    shortLabel: 'Playfair (Editorial)',
    description: 'Elegan, majalah, personal brand & studio kreatif',
    headingFamily: '"Playfair Display", Georgia, serif',
    bodyFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    canvasLoadSpec: '700 48px "Playfair Display"',
  },
  {
    id: 'editorial-soft',
    label: 'Editorial Hangat (Lora Serif)',
    shortLabel: 'Lora (Hangat)',
    description: 'Serif modern lebih lembut, nyaman untuk slide storytelling',
    headingFamily: '"Lora", Georgia, serif',
    bodyFamily: '"Public Sans", system-ui, sans-serif',
    canvasLoadSpec: '700 48px "Lora"',
  },
  {
    id: 'modern-sans',
    label: 'Modern Clean (Plus Jakarta Sans)',
    shortLabel: 'Jakarta Sans (Clean)',
    description: 'Bersih, rapi & serbaguna untuk SaaS, edukasi, B2B',
    headingFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    bodyFamily: '"Public Sans", system-ui, sans-serif',
    canvasLoadSpec: '800 48px "Plus Jakarta Sans"',
  },
  {
    id: 'bold-promo',
    label: 'Bold Impact (Montserrat ExtraBold)',
    shortLabel: 'Montserrat (Bold)',
    description: 'Tegas kapital untuk promo, retail, F&B & hook kuat',
    headingFamily: '"Montserrat", "Plus Jakarta Sans", system-ui, sans-serif',
    bodyFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    canvasLoadSpec: '800 48px "Montserrat"',
  },
  {
    id: 'tech-modern',
    label: 'Tech Modern (Space Grotesk)',
    shortLabel: 'Space Grotesk (Tech)',
    description: 'Kontemporer & tegas untuk AI, desain & kreator digital',
    headingFamily: '"Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif',
    bodyFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    canvasLoadSpec: '700 48px "Space Grotesk"',
  },
  {
    id: 'cinema-condensed',
    label: 'Poster Sinematik (Oswald Condensed)',
    shortLabel: 'Oswald (Poster)',
    description: 'Tegak condensed untuk Cover Hook ala majalah & film',
    headingFamily: '"Oswald", "Plus Jakarta Sans", system-ui, sans-serif',
    bodyFamily: '"Public Sans", system-ui, sans-serif',
    canvasLoadSpec: '700 48px "Oswald"',
  },
];

export function isValidVisualFontStyle(val: unknown): val is VisualFontStyle {
  return (
    val === 'modern-sans' ||
    val === 'editorial-serif' ||
    val === 'editorial-soft' ||
    val === 'bold-promo' ||
    val === 'tech-modern' ||
    val === 'cinema-condensed'
  );
}

export function getVisualFontOption(fontStyle: VisualFontStyle): VisualFontOption {
  return (
    VISUAL_FONT_OPTIONS.find((opt) => opt.id === fontStyle) ??
    VISUAL_FONT_OPTIONS.find((opt) => opt.id === 'modern-sans')!
  );
}

export type VisualLayoutStyle = 'editorial-card' | 'minimal-frame' | 'bold-split';

export interface BrandVisualIdentity {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  fontStyle: VisualFontStyle;
  layoutStyle: VisualLayoutStyle;
  logoDataUrl?: string;
  watermarkHandle?: string;
  canvaWorkspaceUrl?: string;
}

export interface BrandVisualPreset {
  id: string;
  name: string;
  description: string;
  identity: Omit<BrandVisualIdentity, 'logoDataUrl' | 'watermarkHandle' | 'canvaWorkspaceUrl'>;
}

export interface VisualIdentityExtractResult {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  fontStyle: VisualFontStyle;
  layoutStyle: VisualLayoutStyle;
  detectedHandle?: string;
  styleSummary: string;
  rationale: string;
}

export interface VisualIdentityRecommendationOption {
  conceptName: string;
  moodKeywords: string[];
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  fontStyle: VisualFontStyle;
  layoutStyle: VisualLayoutStyle;
  rationale: string;
}

export interface VisualIdentityRecommendationsResult {
  brandPositioningNote: string;
  options: VisualIdentityRecommendationOption[];
}

export const DEFAULT_BRAND_VISUAL_IDENTITY: BrandVisualIdentity = {
  primaryColor: '#162A47',
  secondaryColor: '#0E1C31',
  accentColor: '#E87D1E',
  textColor: '#FFFFFF',
  fontStyle: 'modern-sans',
  layoutStyle: 'editorial-card',
};

export const BRAND_VISUAL_PRESETS: BrandVisualPreset[] = [
  {
    id: 'navy-executive',
    name: 'Navy Executive',
    description: 'B2B, SaaS, Edukasi & Agensi',
    identity: {
      primaryColor: '#162A47',
      secondaryColor: '#0E1C31',
      accentColor: '#E87D1E',
      textColor: '#FFFFFF',
      fontStyle: 'modern-sans',
      layoutStyle: 'editorial-card',
    },
  },
  {
    id: 'botanical-rosella',
    name: 'Botanical Ivory & Rosella',
    description: 'Teh Herbal, Artisan & Wellness',
    identity: {
      primaryColor: '#FAF5EE',
      secondaryColor: '#EFE4D6',
      accentColor: '#9F2B47',
      textColor: '#2B1F24',
      fontStyle: 'editorial-serif',
      layoutStyle: 'minimal-frame',
    },
  },
  {
    id: 'emerald-herbal',
    name: 'Emerald Herbal',
    description: 'Organik, Alami & Kesehatan',
    identity: {
      primaryColor: '#114A3C',
      secondaryColor: '#0A2F26',
      accentColor: '#E59A2D',
      textColor: '#FFFFFF',
      fontStyle: 'editorial-serif',
      layoutStyle: 'editorial-card',
    },
  },
  {
    id: 'warm-skincare',
    name: 'Warm Skincare Minimal',
    description: 'Skincare, Beauty & Lifestyle',
    identity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#F1E8DB',
      accentColor: '#1A7A62',
      textColor: '#162A47',
      fontStyle: 'editorial-serif',
      layoutStyle: 'minimal-frame',
    },
  },
  {
    id: 'feedkreatif-editorial',
    name: 'FeedKreatif Editorial',
    description: 'Majalah Hangat · Studio Kreatif & Brand Lokal',
    identity: {
      primaryColor: '#F5EFE8',
      secondaryColor: '#EBE2D7',
      accentColor: '#3C1F20',
      textColor: '#1E2426',
      fontStyle: 'editorial-serif',
      layoutStyle: 'editorial-card',
    },
  },
  {
    id: 'bold-coral-promo',
    name: 'Bold Coral Promo',
    description: 'Flash Sale, F&B & Retail',
    identity: {
      primaryColor: '#1E2433',
      secondaryColor: '#121621',
      accentColor: '#DF5B42',
      textColor: '#FFFFFF',
      fontStyle: 'bold-promo',
      layoutStyle: 'bold-split',
    },
  },
  {
    id: 'bukti-nusantara-editorial',
    name: 'Earthy Nusantara Editorial (Bukti Indonesia)',
    description: 'Jurnal Visual, Budaya, Wisata & Arsip Nusantara',
    identity: {
      primaryColor: '#1F4E3D',
      secondaryColor: '#16362A',
      accentColor: '#C1633B',
      textColor: '#F4EFE6',
      fontStyle: 'editorial-serif',
      layoutStyle: 'editorial-card',
    },
  },
  {
    id: 'obee-studio-red',
    name: 'obee Studio Red (Editorial Agency)',
    description: 'obeecreatives, obee Photography & obee Video · Obsidian, Warm White & Crimson Red',
    identity: {
      primaryColor: '#0D1117',
      secondaryColor: '#161B22',
      accentColor: '#D92626',
      textColor: '#F6F4EF',
      fontStyle: 'bold-promo',
      layoutStyle: 'minimal-frame',
    },
  },
  {
    id: 'obee-academy-light',
    name: 'obee Academy & Founder Light',
    description: 'obee Academy & @lalumahendra · Warm Cream, Navy & Orange (Sans-Serif Bersih)',
    identity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#EFE6DA',
      accentColor: '#E87D1E',
      textColor: '#162A47',
      fontStyle: 'modern-sans',
      layoutStyle: 'minimal-frame',
    },
  },
];

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const SAFE_LOGO_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function sanitizeLogoDataUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.length > 350_000) return undefined;
  return SAFE_LOGO_DATA_URL_PATTERN.test(trimmed) ? trimmed : undefined;
}

export function sanitizeCanvaUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function getBrandVisualIdentity(brand?: BrandBrain): BrandVisualIdentity {
  const raw = brand?.visualIdentity;
  const fontStyle: VisualFontStyle = isValidVisualFontStyle(raw?.fontStyle)
    ? raw.fontStyle
    : DEFAULT_BRAND_VISUAL_IDENTITY.fontStyle;
  const layoutStyle: VisualLayoutStyle =
    raw?.layoutStyle === 'minimal-frame' ||
    raw?.layoutStyle === 'bold-split' ||
    raw?.layoutStyle === 'editorial-card'
      ? raw.layoutStyle
      : DEFAULT_BRAND_VISUAL_IDENTITY.layoutStyle;

  return {
    primaryColor: sanitizeHexColor(raw?.primaryColor, DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor),
    secondaryColor: sanitizeHexColor(
      raw?.secondaryColor,
      DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
    ),
    accentColor: sanitizeHexColor(raw?.accentColor, DEFAULT_BRAND_VISUAL_IDENTITY.accentColor),
    textColor: sanitizeHexColor(raw?.textColor, DEFAULT_BRAND_VISUAL_IDENTITY.textColor),
    fontStyle,
    layoutStyle,
    logoDataUrl: sanitizeLogoDataUrl(raw?.logoDataUrl),
    watermarkHandle: raw?.watermarkHandle?.trim().slice(0, 48) || undefined,
    canvaWorkspaceUrl: sanitizeCanvaUrl(raw?.canvaWorkspaceUrl),
  };
}

export function isPersonalBrand(brand?: BrandBrain): boolean {
  return brand?.brandMode === 'personal';
}

export function isCommunityBrand(brand?: BrandBrain): boolean {
  return brand?.brandMode === 'community';
}

export function resolveBrandMode(brand?: BrandBrain | { brandMode?: unknown }): BrandMode {
  if (brand?.brandMode === 'personal') return 'personal';
  if (brand?.brandMode === 'community') return 'community';
  return 'business';
}

export function getBrandModeLabel(mode?: BrandMode): string {
  if (mode === 'personal') return 'Personal';
  if (mode === 'community') return 'Komunitas';
  return 'Bisnis';
}

export function getPersonalBrandProfile(brand?: BrandBrain): PersonalBrandProfile {
  const raw = brand?.personalProfile;
  const pronoun: PersonalPronoun =
    raw?.pronoun === 'saya' || raw?.pronoun === 'gua' || raw?.pronoun === 'I' || raw?.pronoun === 'aku'
      ? raw.pronoun
      : brand?.defaultLanguage === 'en'
        ? 'I'
        : 'aku';
  return {
    roleTitle: raw?.roleTitle?.trim() || '',
    pronoun,
    storyPillars:
      Array.isArray(raw?.storyPillars) && raw.storyPillars.length > 0
        ? raw.storyPillars.map((item) => item.trim()).filter(Boolean)
        : [...DEFAULT_PERSONAL_BRAND_PROFILE.storyPillars],
    affiliatedBusiness: raw?.affiliatedBusiness?.trim() || '',
    signatureSignOff: raw?.signatureSignOff?.trim() || '',
  };
}

export interface ShowcaseProject {
  id: string;
  projectName: string;
  clientOrContext: string;
  visualHook: string;
}

export interface BrandCharacterAsset {
  id: string;
  name: string;
  roleLabel: string;
  referenceHint?: string;
  thumbnailDataUrl?: string;
  dnaPromptEn: string;
  dnaSummaryId: string;
  wardrobeSignature: string;
  antiDriftRules: string;
  flowIngredientTip: string;
  updatedAt: string;
}

export interface CharacterDnaExtractResult {
  dnaPromptEn: string;
  dnaSummaryId: string;
  wardrobeSignature: string;
  antiDriftRules: string;
  flowIngredientTip: string;
}

export type BrandKnowledgeDocCategory =
  | 'company-profile'
  | 'brandbook'
  | 'product-catalog'
  | 'other';

export interface BrandKnowledgeDocument {
  id: string;
  fileName: string;
  docTitle: string;
  category: BrandKnowledgeDocCategory;
  uploadedAt: string;
  brandStoryAndOverview: string;
  brandValues: string[];
  taglines: string[];
  keyProductsOrServices: string[];
  visualAndPhotoGuidelines: string;
  keyFactsAndProofPoints: string[];
}

export interface BrandDocumentIngestResult {
  docTitle: string;
  category: BrandKnowledgeDocCategory;
  brandName?: string;
  industryNiche?: string;
  productDetails?: string;
  usp?: string;
  targetAudience?: {
    demographics: string;
    psychographics: string;
    corePainPoints: string[];
  };
  toneOfVoice?: {
    style: string;
    doUse: string[];
    avoidWords: string[];
  };
  competitors?: string[];
  defaultLanguage?: OutputLanguage;
  brandStoryAndOverview: string;
  brandValues: string[];
  taglines: string[];
  keyProductsOrServices: string[];
  visualAndPhotoGuidelines: string;
  keyFactsAndProofPoints: string[];
  extractedVisualIdentity?: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    textColor: string;
    fontStyle: VisualFontStyle;
    layoutStyle: VisualLayoutStyle;
    detectedHandle?: string;
  };
  extractionNotes: string;
}

export type VpTestVerdict = 'LOLOS' | 'SETENGAH LOLOS' | 'BELUM LOLOS';

export interface VpSingleTestOutcome {
  verdict: VpTestVerdict;
  reason: string;
}

export interface VpThreeTestsResult {
  soWhat: VpSingleTestOutcome;
  canBeDisputed: VpSingleTestOutcome;
  canCompetitorCopy: VpSingleTestOutcome;
}

export interface VpSegmentProposition {
  segmentName: string;
  targetBuyer: string;
  jobsToBeDone: string;
  biggestDoubt: string;
  vpFormulaSentence: string;
  measurableProofPoints: string[];
}

export interface VpRationalValueCalculator {
  hasPricingData: boolean;
  costPerUseSummary: string;
  comparisonVsCheap: string;
  comparisonVsExpensive: string;
  kotlerFourCosts: {
    money: string;
    time: string;
    energy: string;
    risk: string;
  };
}

export interface VpEmotionalAndCompliance {
  emotionalPromise: string;
  physicalProofBindings: string[];
  ethicsAndComplianceGuardrails: string[];
  itemsToVerifyByClient: string[];
}

export interface VpFourTouchpointsCopy {
  bioIgTiktok: string;
  marketplaceProductTitle: string;
  photoSlide1To3AndPackaging: string;
  whatsappAdminGreetingScript: string;
}

export interface BrandValuePropositionArchitecture {
  updatedAt: string;
  sourceMode: 'url-screenshot-audit' | 'new-brand-deep-research' | 'manual';
  readinessScore?: number;
  segmentPropositions: VpSegmentProposition[];
  rationalValue: VpRationalValueCalculator;
  emotionalAndCompliance: VpEmotionalAndCompliance;
  threeTestsCheck: VpThreeTestsResult;
  fourTouchpoints: VpFourTouchpointsCopy;
}

export interface BrandResearchMemory {
  updatedAt: string;
  competitorOverview?: string;
  competitorBlindspots: string[];
  winningGapAngles: string[];
  audienceVerbatimPhrases: string[];
  audienceTopQuestions: string[];
  risingTopics: string[];
  algorithmRules: string[];
  sourcesCount?: number;
}

export interface BrandBrain {
  id: string;
  brandName: string;
  brandMode?: BrandMode;
  personalProfile?: PersonalBrandProfile;
  showcaseProjects?: ShowcaseProject[];
  characterAssets?: BrandCharacterAsset[];
  knowledgeDocs?: BrandKnowledgeDocument[];
  valuePropositionArchitecture?: BrandValuePropositionArchitecture;
  researchMemory?: BrandResearchMemory;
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
  visualIdentity?: BrandVisualIdentity;
  updatedAt: string;
}

export interface FunnelStagePlan {
  stage: 'Cold' | 'Warm' | 'Hot' | string;
  objective: string;
  keyMessage: string;
  contentFormat: string;
}

export interface MessagingPillar {
  pillar: string;
  proofPoint: string;
  ctaDirection: string;
}

export interface ChannelPriorityItem {
  channel: string;
  role: 'Primary' | 'Secondary' | string;
  rationale: string;
}

export interface CampaignGuardrails {
  doEmphasize: string[];
  avoidAngles: string[];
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
  funnelMap?: FunnelStagePlan[];
  messagingPillars?: MessagingPillar[];
  channelPriority?: ChannelPriorityItem[];
  campaignGuardrails?: CampaignGuardrails;
  performanceInsightUsed?: string;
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

export interface VoiceOfCustomerItem {
  quoteOrQuestion: string;
  sourceContext: string;
  underlyingEmotion: string;
}

export interface ObjectionMatrixItem {
  objection: string;
  rootFear: string;
  winningRebuttal: string;
  proofAngle: string;
}

export interface CategorizedHookItem {
  category: 'Contrarian' | 'Story' | 'Proof' | 'Curiosity' | 'Pain' | string;
  hook: string;
  visualOpening3Sec: string;
}

export type GroundingStatus = 'live_web' | 'fallback_no_sources' | 'disabled';

export interface PerformanceMemorySnippet {
  title: string;
  mode: PerformanceAuditMode;
  channel: string;
  periodLabel: string;
  metricsSummary: string;
  overallHealth: string;
  topBottlenecks: string[];
  topActions: string[];
}

export interface MarketResearchOutput {
  personas: AudiencePersona[];
  competitorGaps: CompetitorGap[];
  marketTrends: string[];
  campaignAngles: CampaignAngleIdea[];
  contentHooks: string[];
  sources?: GroundingSource[];
  voiceOfCustomer?: VoiceOfCustomerItem[];
  objectionMatrix?: ObjectionMatrixItem[];
  categorizedHooks?: CategorizedHookItem[];
  groundingStatus?: GroundingStatus;
  groundingSummary?: string;
  marketRegion?: string;
  referenceUrls?: string[];
}

export interface CopywriterAbHookOption {
  label: string;
  angle: string;
  hook: string;
  visualOpening3Sec?: string;
}

export interface SocialPostItem {
  platform: 'Instagram' | 'TikTok' | 'LinkedIn' | string;
  format: string;
  hook: string;
  abHooks?: CopywriterAbHookOption[];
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

export type ContentEvidenceAngle =
  | 'balanced'
  | 'opinion-review'
  | 'data-education'
  | 'comparison';

export interface ContentEvidencePoint {
  metricOrFact: string;
  comparisonContext: string;
  sourceName: string;
  sourceUrl?: string;
  yearOrPeriod?: string;
}

export type ContentEvidenceStatus =
  | 'live_search'
  | 'url_only'
  | 'fallback_model_knowledge';

export interface ContentEvidencePack {
  status: ContentEvidenceStatus;
  angle: ContentEvidenceAngle;
  summary: string;
  sourceUrlHighlights: string[];
  dataPoints: ContentEvidencePoint[];
  sources: GroundingSource[];
  referenceUrlsUsed: string[];
}

export interface ContentStrategyOutput {
  socialPosts: SocialPostItem[];
  emailSequence: EmailSequenceItem[];
  landingPage: LandingPageCopy;
  evidencePack?: ContentEvidencePack;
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

export type SeoOutputFormat = 'blog-article' | 'youtube-script' | 'short-video-script';

export type SeoManualOptimizeMode = 'light-polish' | 'deep-rewrite';

export interface SeoManualAuditReport {
  mode: SeoManualOptimizeMode;
  seoScore: number;
  readabilityVerdict: string;
  strengths: string[];
  improvementsApplied: string[];
  editorialNotes: string[];
}

export interface SeoSourceQueueDraft {
  id?: string;
  title: string;
  channel: string;
  contentType: string;
  body: string;
}

export interface SeoContentOutput {
  seedKeyword: string;
  searchIntent: string;
  outputFormat?: SeoOutputFormat;
  keywordClusters: KeywordCluster[];
  metaTags: {
    titleTag: string;
    metaDescription: string;
    slug: string;
  };
  outline: string[];
  fullArticleMarkdown: string;
  evidencePack?: ContentEvidencePack;
  manualAudit?: SeoManualAuditReport;
  vpThreeTestsCheck?: VpThreeTestsResult;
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

export interface OrganicMetricsInput {
  contentTitle: string;
  platform: string;
  views: number;
  holdRate3s: number;
  avgWatchPct: number;
  nonFollowerPct: number;
  dmShares: number;
  saves: number;
  profileVisits: number;
  newFollows: number;
  notes: string;
}

export const SAMPLE_ORGANIC_METRICS_PRESET: OrganicMetricsInput = {
  contentTitle: 'Membongkar Realitas di Balik Pemotretan Komersial Brand Lokal',
  platform: 'Instagram Reels',
  views: 14800,
  holdRate3s: 48,
  avgWatchPct: 39,
  nonFollowerPct: 64,
  dmShares: 112,
  saves: 245,
  profileVisits: 410,
  newFollows: 38,
  notes: 'Opening 3 detik mulai dengan sapaan santai; banyak penonton drop sebelum masuk breakdown lighting studio, tapi yang bertahan sampai akhir banyak menyimpan dan mengirim DM.',
};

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

export type PerformanceAuditMode = 'paid' | 'organic' | 'brand-consistency';

export type BrandConsistencyHealthStatus =
  | 'SELARAS'
  | 'MULAI BERGESER'
  | 'MELENCENG KRITIS';

export interface BrandConsistencyPillarScore {
  score: number;
  status: BrandConsistencyHealthStatus;
  diagnosis: string;
  correctiveAction: string;
}

export interface BrandConsistencyChannelAlignment {
  channel: string;
  itemCount: number;
  status: BrandConsistencyHealthStatus;
  note: string;
}

export interface BrandDriftFinding {
  area: string;
  severity: 'Tinggi' | 'Sedang' | 'Rendah';
  expectedStandard: string;
  observedExecution: string;
  correctiveAction: string;
}

export interface BrandConsistencyVisualCheck {
  hasVisualSamples: boolean;
  colorPaletteAlignment: string;
  typographyAndLayoutAlignment: string;
  logoAndWatermarkConsistency: string;
  gridFeedHarmonyVerdict: string;
}

export interface BrandConsistencyNextAction {
  role: string;
  action: string;
  impact: string;
}

export interface BrandConsistencyContentSample {
  title: string;
  channel: string;
  contentType: string;
  status: string;
  date: string;
  bodyExcerpt: string;
  hasVisualAsset: boolean;
}

export interface BrandConsistencyAuditResult {
  auditedAt: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  campaignName?: string;
  analyzedContentCount: number;
  analyzedVisualSamplesCount: number;
  overallConsistencyScore: number;
  healthStatus: BrandConsistencyHealthStatus;
  executiveSummary: string;
  fourPillars: {
    campaignVsExecution: BrandConsistencyPillarScore;
    valuePropositionAndEthics: BrandConsistencyPillarScore;
    posterAndSilentSelling: BrandConsistencyPillarScore;
    visualIdentityAndGridFeed: BrandConsistencyPillarScore;
  };
  visualIdentityCheck: BrandConsistencyVisualCheck;
  channelAlignmentBreakdown: BrandConsistencyChannelAlignment[];
  driftFindings: BrandDriftFinding[];
  nextPeriodActionPlan: BrandConsistencyNextAction[];
}

export type InsightEvaluationScope = 'auto' | 'account-dashboard' | 'single-post';

export type InsightEvaluatorProvider = 'gemini' | 'meta-ai' | 'claude';

export interface InsightEvaluatorProviderStatus {
  id: InsightEvaluatorProvider;
  label: string;
  configured: boolean;
  engineHint: string;
}

export type InsightChecklistVerdict = 'SEHAT' | 'PERLU_REVISI' | 'KRITIS';

export type InsightChecklistCategory =
  | 'Akun'
  | 'Hook'
  | 'Retensi'
  | 'Non-Pengikut'
  | 'Otoritas'
  | 'Konversi';

export interface OrganicPostMetricRow {
  title: string;
  postType: string;
  publishedAt: string;
  views: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  follows: number;
  permalink?: string;
}

export interface OrganicSpreadsheetSummary {
  fileName: string;
  platformDetected: string;
  dateRangeLabel: string;
  totalPosts: number;
  totalViews: number;
  totalReach: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalSaves: number;
  totalFollows: number;
  commentRatePct: number;
  saveVsLikeRatio: number;
  savesExceedLikes: boolean;
  reachVsViewsRatioPct: number;
  zeroCommentPostsCount: number;
  maxPostsInSingleDay: number;
  longestEmptyGapDays: number;
  postingPatternSummary: string;
  topPosts: OrganicPostMetricRow[];
  bottomPosts: OrganicPostMetricRow[];
}

export interface InsightChecklistItem {
  id: string;
  label: string;
  category: InsightChecklistCategory;
  observedValue: string;
  targetBenchmark: string;
  score: number;
  verdict: InsightChecklistVerdict;
  diagnosis: string;
  recommendation: string;
}

export interface InsightExtractedMetrics {
  platform: string;
  periodLabel: string;
  views?: number;
  viewsDeltaPct?: string;
  reach?: number;
  followersCount?: number;
  newFollows?: number;
  followerSharePct?: number;
  nonFollowerSharePct?: number;
  holdRate3sPct?: number;
  avgWatchPct?: number;
  likes?: number;
  comments?: number;
  commentRatePct?: number;
  dmShares?: number;
  saves?: number;
  savesExceedLikes?: boolean;
  profileVisits?: number;
  topFormatSummary?: string;
  postingFrequencySummary?: string;
}

export interface InsightPostBreakdownItem {
  title: string;
  format: string;
  viewsLabel: string;
  reason: string;
}

export interface InsightWeeklyDecision {
  duplicateContent: string;
  stopHabit: string;
  fixOneMetricLabel: string;
  fixOneMetricAction: string;
  recommendedCta: string;
  postingPatternVerdict: string;
  recommendedSchedule: string[];
}

export interface InsightBreakthroughIdea {
  id: string;
  title: string;
  format: 'Instagram Reels' | 'TikTok' | 'Instagram Carousel' | 'Threads';
  targetTool: 'KinetikFlow' | 'obeeMotion' | 'CutFlow' | 'Visual Studio';
  bottleneckSolved: string;
  hook3Sec: string;
  scriptBody: string;
  ctaKeyword: string;
  ctaLine: string;
  tiktokCaption: string;
  estimatedDurationSec: number;
}

export interface OrganicInsightEvaluationResult {
  evaluatedAt: string;
  reviewerUsed?: InsightEvaluatorProvider;
  reviewerLabel?: string;
  analyzedFileName?: string;
  scope: InsightEvaluationScope;
  scopeLabel: string;
  analyzedImagesCount: number;
  overallScore: number;
  verdict: InsightChecklistVerdict;
  headlineDiagnosis: string;
  executiveSummary: string;
  extractedMetrics: InsightExtractedMetrics;
  checklist: InsightChecklistItem[];
  topWinningPosts?: InsightPostBreakdownItem[];
  bottomLosingPosts?: InsightPostBreakdownItem[];
  weeklyDecision?: InsightWeeklyDecision;
  weeklyReportTemplateText?: string;
  strengths: string[];
  priorityFixes: string[];
  breakthroughIdeas: InsightBreakthroughIdea[];
}

export interface PerformanceReportRecord {
  id: string;
  brandId: string;
  brandName: string;
  mode: PerformanceAuditMode;
  title: string;
  channel: string;
  periodLabel: string;
  metricsSummary: string;
  paidMetrics?: CampaignMetricsInput;
  organicMetrics?: OrganicMetricsInput;
  insightEvaluation?: OrganicInsightEvaluationResult;
  brandConsistencyAudit?: BrandConsistencyAuditResult;
  analysis: CampaignAnalysisOutput;
  createdAt: string;
  updatedAt: string;
}

export type CampaignChannelFocusPreset =
  | 'hybrid-growth'
  | 'carousel-heavy'
  | 'short-video-heavy'
  | 'omnichannel'
  | 'custom';

export interface CampaignChannelMix {
  preset: CampaignChannelFocusPreset;
  instagramCarousel: number;
  instagramStory: number;
  instagramReels: number;
  tiktokVideo: number;
  linkedinAuthority: number;
  emailSequenceCount: number;
  includeLandingPage: boolean;
}

export interface CampaignChannelPresetOption {
  id: Exclude<CampaignChannelFocusPreset, 'custom'>;
  label: string;
  badge?: string;
  description: string;
  mix: Omit<CampaignChannelMix, 'preset'>;
}

export const CAMPAIGN_CHANNEL_PRESETS: CampaignChannelPresetOption[] = [
  {
    id: 'hybrid-growth',
    label: 'Hybrid IG + TikTok',
    badge: 'Rekomendasi',
    description: 'Fokus pertumbuhan cepat: dominan IG Carousel (edukasi/save) + Reels/TikTok (jangkauan) + 1 LinkedIn B2B.',
    mix: {
      instagramCarousel: 3,
      instagramStory: 1,
      instagramReels: 2,
      tiktokVideo: 2,
      linkedinAuthority: 1,
      emailSequenceCount: 0,
      includeLandingPage: false,
    },
  },
  {
    id: 'carousel-heavy',
    label: 'Fokus IG Carousel',
    description: 'Ideal untuk bedah kasus, framework 1 halaman, edukasi mendalam & magnet Save/DM lewat Visual Studio.',
    mix: {
      instagramCarousel: 5,
      instagramStory: 1,
      instagramReels: 1,
      tiktokVideo: 0,
      linkedinAuthority: 0,
      emailSequenceCount: 0,
      includeLandingPage: false,
    },
  },
  {
    id: 'short-video-heavy',
    label: 'Fokus TikTok & Reels',
    description: 'Kejar jangkauan organik (discovery) lewat video pendek 30–45 detik yang siap rekam di Teleprompter.',
    mix: {
      instagramCarousel: 1,
      instagramStory: 1,
      instagramReels: 2,
      tiktokVideo: 4,
      linkedinAuthority: 0,
      emailSequenceCount: 0,
      includeLandingPage: false,
    },
  },
  {
    id: 'omnichannel',
    label: 'Omnichannel Lengkap',
    description: 'Paket lengkap terbagi rata: IG Feed/Story, TikTok, LinkedIn, 3 Email Drip, dan Copy Landing Page.',
    mix: {
      instagramCarousel: 1,
      instagramStory: 1,
      instagramReels: 0,
      tiktokVideo: 1,
      linkedinAuthority: 1,
      emailSequenceCount: 3,
      includeLandingPage: true,
    },
  },
];

export const DEFAULT_CAMPAIGN_CHANNEL_MIX: CampaignChannelMix = {
  preset: 'hybrid-growth',
  ...CAMPAIGN_CHANNEL_PRESETS[0].mix,
};

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function getCampaignChannelMixTotalPosts(mix: CampaignChannelMix): number {
  return (
    mix.instagramCarousel +
    (mix.instagramStory ?? 0) +
    mix.instagramReels +
    mix.tiktokVideo +
    mix.linkedinAuthority
  );
}

export function sanitizeCampaignChannelMix(
  raw: unknown,
  fallback: CampaignChannelMix = {
    preset: 'omnichannel',
    ...CAMPAIGN_CHANNEL_PRESETS[3].mix,
  }
): CampaignChannelMix {
  if (!raw || typeof raw !== 'object') {
    return { ...fallback };
  }
  const obj = raw as Record<string, unknown>;
  const presetRaw = obj.preset;
  const preset: CampaignChannelFocusPreset =
    presetRaw === 'hybrid-growth' ||
    presetRaw === 'carousel-heavy' ||
    presetRaw === 'short-video-heavy' ||
    presetRaw === 'omnichannel' ||
    presetRaw === 'custom'
      ? presetRaw
      : 'custom';

  const instagramCarousel = clampInt(obj.instagramCarousel, 0, 8, fallback.instagramCarousel);
  const instagramStory = clampInt(obj.instagramStory, 0, 6, fallback.instagramStory ?? 0);
  const instagramReels = clampInt(obj.instagramReels, 0, 8, fallback.instagramReels);
  const tiktokVideo = clampInt(obj.tiktokVideo, 0, 8, fallback.tiktokVideo);
  const linkedinAuthority = clampInt(obj.linkedinAuthority, 0, 6, fallback.linkedinAuthority);
  const emailSequenceCount = clampInt(obj.emailSequenceCount, 0, 3, fallback.emailSequenceCount);
  const includeLandingPage =
    typeof obj.includeLandingPage === 'boolean'
      ? obj.includeLandingPage
      : fallback.includeLandingPage;

  // Ensure total social posts is at least 1 and capped reasonably (<= 10) for reliable JSON output
  let igC = instagramCarousel;
  let igS = instagramStory;
  let igR = instagramReels;
  let tt = tiktokVideo;
  let li = linkedinAuthority;

  const total = igC + igS + igR + tt + li;
  if (total === 0) {
    igC = 3;
  } else if (total > 10) {
    const scale = 10 / total;
    igC = Math.round(igC * scale);
    igS = Math.round(igS * scale);
    igR = Math.round(igR * scale);
    tt = Math.round(tt * scale);
    li = Math.round(li * scale);
    if (igC + igS + igR + tt + li === 0) igC = 1;
  }

  return {
    preset,
    instagramCarousel: igC,
    instagramStory: igS,
    instagramReels: igR,
    tiktokVideo: tt,
    linkedinAuthority: li,
    emailSequenceCount,
    includeLandingPage,
  };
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
  channelMix?: CampaignChannelMix;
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
  | 'brand-guideline'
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
  storageType?: 'vercel-blob' | 'ephemeral-tmp';
  storageWarning?: string;
}

export interface OrganicRehookVariation {
  variationName: string;
  hookAngle: string;
  opening3SecScript: string;
  visualCue3Sec: string;
  fullRevisedScript: string;
  ctaLine: string;
}

export interface OrganicRehookOutput {
  targetPlatform: string;
  strategySummary: string;
  variations: OrganicRehookVariation[];
}

export type CarouselPhotoLayout =
  | 'split-top'
  | 'split-bottom'
  | 'full-bg'
  | 'bright-vignette'
  | 'news-card'
  | 'gallery-frame'
  | 'split-side'
  | 'quote-speaker'
  | 'torn-paper'
  | 'directory-grid'
  | 'headline-highlight'
  | 'editorial-fade'
  | 'viral-hook'
  | 'before-after'
  | 'social-card'
  | 'big-stat'
  | 'photo-only'
  | 'story-poll-quiz'
  | 'story-versus'
  | 'story-teaser-link'
  | 'story-qa'
  | 'story-fact-quote'
  | 'story-diary'
  | 'magazine-cover'
  | 'polaroid-frame'
  | 'callout-spotlight'
  | 'glass-card'
  | 'swiss-grid'
  | 'cinema-letterbox';
export type TornPaperPosition = 'top' | 'center' | 'bottom';
export type BeforeAfterSplitDirection = 'horizontal' | 'vertical';
export type SinglePosterPhotoStyle =
  | 'standard'
  | 'viral-hook'
  | 'photo-only'
  | 'headline-highlight'
  | 'editorial-fade'
  | 'torn-paper'
  | 'before-after'
  | 'social-card'
  | 'big-stat'
  | 'magazine-cover'
  | 'polaroid-frame'
  | 'callout-spotlight'
  | 'glass-card'
  | 'swiss-grid'
  | 'cinema-letterbox';
export type CarouselTextPosition = 'top' | 'center' | 'bottom';
export type CarouselTextAlign = 'left' | 'center';
export type CarouselBodyAlign = 'inherit' | 'left' | 'center' | 'right';
export type CarouselBodyLineSpacing = 'tight' | 'normal' | 'relaxed';
export type CarouselBodyScale = 'small' | 'normal' | 'large';
export type CarouselSlideBgTone =
  | 'theme'
  | 'white'
  | 'black'
  | 'brand-primary'
  | 'brand-soft'
  | 'brand-accent'
  | 'custom';
export type CarouselOverlayTone = 'brand-accent' | 'brand-light' | 'dark-cinematic' | 'custom';
export type CarouselOverlayIntensity = 'soft' | 'medium' | 'strong';
export type CarouselFontScale = 'compact' | 'normal' | 'large' | 'xlarge' | 'custom';
export const CUSTOM_FONT_SCALE_MIN = 70;
export const CUSTOM_FONT_SCALE_MAX = 220;
export const CUSTOM_FONT_SCALE_DEFAULT = 135;
export const FONT_SCALE_PRESET_TO_PERCENT: Record<Exclude<CarouselFontScale, 'custom'>, number> = {
  compact: 85,
  normal: 100,
  large: 115,
  xlarge: 128,
};
export function clampCustomFontScalePercent(value?: number | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return CUSTOM_FONT_SCALE_DEFAULT;
  }
  return Math.max(CUSTOM_FONT_SCALE_MIN, Math.min(CUSTOM_FONT_SCALE_MAX, Math.round(value)));
}
export type VisualTextTone =
  | 'auto'
  | 'light'
  | 'dark'
  | 'brand-primary'
  | 'brand-secondary'
  | 'brand-accent';

export interface CarouselSlideDraft {
  id: string;
  role: 'cover' | 'content' | 'cta';
  kicker: string;
  headline: string;
  subheadline?: string;
  body: string;
  photoDataUrl?: string;
  secondaryPhotoDataUrl?: string;
  speakerName?: string;
  photoCredit?: string;
  photoLayout?: CarouselPhotoLayout;
  photoOnlyWatermark?: boolean;
  storyStickerHint?: string;
  tornPosition?: TornPaperPosition;
  beforeLabel?: string;
  afterLabel?: string;
  splitDirection?: BeforeAfterSplitDirection;
  statValue?: string;
  photoFocusY?: number;
  textPosition?: CarouselTextPosition;
  textAlign?: CarouselTextAlign;
  bodyAlign?: CarouselBodyAlign;
  bodyLineSpacing?: CarouselBodyLineSpacing;
  bodyScale?: CarouselBodyScale;
  slideBgTone?: CarouselSlideBgTone;
  overlayTone?: CarouselOverlayTone;
  overlayCustomColor?: string;
  overlayIntensity?: CarouselOverlayIntensity;
  overlayOpacity?: number;
  textTone?: VisualTextTone;
  fontScale?: CarouselFontScale;
  customFontScalePercent?: number;
  preservedSavedImageUrl?: string;
  renderedImageUrl?: string;
  renderedHash?: string;
}

export type CarouselSubtitleMode = 'research' | 'practitioner';

export interface CarouselSlideSubtitleItem {
  slideIndex: number;
  body: string;
  basisNote: string;
}

export interface CarouselSlideSubtitlesOutput {
  mode: CarouselSubtitleMode;
  subtitles: CarouselSlideSubtitleItem[];
  sources: GroundingSource[];
  groundingUsed: boolean;
}

export interface InstagramUserTag {
  username: string;
  x: number;
  y: number;
}

export function normalizeInstagramHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .split(/[/?#\s]/)[0]
    .replace(/[^a-zA-Z0-9._]/g, '')
    .slice(0, 30);
}

export const INSTAGRAM_PRIME_TIMES = [
  { time: '09:00', label: '09:00 WIB (Pagi)' },
  { time: '12:00', label: '12:00 WIB (Istirahat)' },
  { time: '17:00', label: '17:00 WIB (Sore)' },
  { time: '19:30', label: '19:30 WIB (Prime Time)' },
] as const;

export function normalizeScheduledTime(raw?: string): string {
  if (!raw) return '09:00';
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return '09:00';
  const hh = Math.max(0, Math.min(23, Number(m[1])));
  const mm = Math.max(0, Math.min(59, Number(m[2])));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function extractScheduledYmdDate(raw?: string): string {
  if (!raw) return '';
  const m = /(?:^|\D)(\d{4}-\d{2}-\d{2})(?=$|\D)/.exec(raw.trim());
  return m ? m[1] : '';
}

export function extractScheduledTimeFromString(raw?: string): string {
  if (!raw) return '';
  const m = /[T\s](\d{1,2}:\d{2})/.exec(raw.trim());
  return m ? normalizeScheduledTime(m[1]) : '';
}

export function buildScheduledWibInfo(
  scheduledFor?: string,
  scheduledTime?: string
): {
  dateYmd: string;
  timeWib: string;
  isoWib: string;
  unixSeconds: number;
  ms: number;
} | null {
  const dateYmd = extractScheduledYmdDate(scheduledFor);
  if (!dateYmd) return null;
  const embeddedTime = extractScheduledTimeFromString(scheduledFor);
  const timeWib = normalizeScheduledTime(scheduledTime || embeddedTime || '09:00');
  const isoWib = `${dateYmd}T${timeWib}:00+07:00`;
  const ms = Date.parse(isoWib);
  if (Number.isNaN(ms)) return null;
  return {
    dateYmd,
    timeWib,
    isoWib,
    unixSeconds: Math.floor(ms / 1000),
    ms,
  };
}

export const WIB_TIME_ZONE = 'Asia/Jakarta';
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getWibDateParts(nowMs = Date.now()): {
  year: number;
  monthIndex: number;
  day: number;
  ymd: string;
  hour: number;
  minute: number;
} {
  const shifted = new Date(nowMs + WIB_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const monthIndex = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    monthIndex,
    day,
    ymd: `${year}-${pad(monthIndex + 1)}-${pad(day)}`,
    hour,
    minute,
  };
}

export function getWibTodayYmd(nowMs = Date.now()): string {
  return getWibDateParts(nowMs).ymd;
}

export function getWibOffsetYmd(daysAhead: number, nowMs = Date.now()): string {
  return getWibDateParts(nowMs + daysAhead * 24 * 60 * 60 * 1000).ymd;
}

export function formatWibDateTime(isoOrDate?: string | number | Date): string {
  if (isoOrDate === undefined || isoOrDate === null || isoOrDate === '') return '';
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: WIB_TIME_ZONE,
  });
}

export function formatWibTime(isoOrDate?: string | number | Date): string {
  if (isoOrDate === undefined || isoOrDate === null || isoOrDate === '') return '';
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: WIB_TIME_ZONE,
  });
}

export function formatScheduledCountdown(targetMs: number, nowMs = Date.now()): string {
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    const overdueMin = Math.floor(Math.abs(diffMs) / 60000);
    if (overdueMin < 1) return 'Jatuh tempo sekarang';
    if (overdueMin < 60) return `Terlewat ${overdueMin} menit`;
    const overdueHrs = Math.floor(overdueMin / 60);
    if (overdueHrs < 24) return `Terlewat ${overdueHrs} jam`;
    return `Terlewat ${Math.floor(overdueHrs / 24)} hari`;
  }
  const totalMin = Math.ceil(diffMs / 60000);
  if (totalMin < 60) return `Tayang dalam ${totalMin} menit`;
  const hrs = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (hrs < 24) return remMin > 0 ? `Tayang dalam ${hrs}j ${remMin}m` : `Tayang dalam ${hrs} jam`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `Tayang dalam ${days}h ${remHrs}j` : `Tayang dalam ${days} hari`;
}

export type MediaType = 'image' | 'video' | 'carousel';

export type VideoPublishTarget = 'instagram_reels' | 'tiktok';

export interface ReelsLeadCopyOutput {
  instagramCaption: string;
  tiktokCaption: string;
  hook3Sec: string;
  coverHeadline: string;
  recommendedKeyword: string;
  leadTip: string;
}

export function resolveVideoPublishTargets(
  item: Pick<ContentQueueItem, 'publishTargets' | 'channel'>
): VideoPublishTarget[] {
  if (Array.isArray(item.publishTargets) && item.publishTargets.length > 0) {
    const valid = item.publishTargets.filter(
      (t): t is VideoPublishTarget => t === 'instagram_reels' || t === 'tiktok'
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  const ch = (item.channel || '').toLowerCase();
  if (ch.includes('tiktok') && !ch.includes('instagram') && !ch.includes('reel')) {
    return ['tiktok'];
  }
  if (ch.includes('tiktok') && (ch.includes('instagram') || ch.includes('reel'))) {
    return ['instagram_reels', 'tiktok'];
  }
  return ['instagram_reels'];
}

export const LEAD_CTA_PRESETS = [
  {
    keyword: 'INFO',
    label: 'Komen "INFO"',
    template: 'Mau info lengkap & jadwal terdekat? Komen "INFO" di bawah, nanti aku kirim detailnya ke DM kamu!',
  },
  {
    keyword: 'MAU',
    label: 'Komen "MAU"',
    template: 'Tertarik ikut atau coba langsung? Komen "MAU" sekarang biar tim kami langsung kirim link pendaftarannya!',
  },
  {
    keyword: 'HARGA',
    label: 'Komen "HARGA"',
    template: 'Mau lihat pricelist & paket lengkapnya? Komen "HARGA" di kolom komentar ya!',
  },
  {
    keyword: 'LINK',
    label: 'Komen "LINK"',
    template: 'Mau link akses / portofolio lengkapnya? Komen "LINK" di bawah, nanti langsung terkirim!',
  },
] as const;

export function formatVideoDuration(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '';
  const totalSec = Math.round(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function inferQueueMediaType(
  item: Pick<ContentQueueItem, 'mediaType' | 'videoUrl' | 'carouselImageUrls'>
): MediaType {
  if (item.videoUrl?.trim()) return 'video';
  if (item.mediaType === 'video' || item.mediaType === 'carousel' || item.mediaType === 'image') {
    return item.mediaType;
  }
  if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 1) {
    return 'carousel';
  }
  return 'image';
}

export type ApprovalState = 'none' | 'pending_review' | 'approved' | 'changes_requested';

export interface QueueVisualDraft {
  mode: 'studio' | 'carousel';
  theme: VisualCardTheme;
  layoutStyle: VisualLayoutStyle;
  fontStyle: VisualFontStyle;
  single?: {
    aspectRatio: ImageAspectRatio;
    photoStyle?: SinglePosterPhotoStyle;
    badgeText: string;
    headline: string;
    subcopy: string;
    ctaText: string;
    reelsSafeZone: boolean;
    bgPhotoUrl?: string;
    secondaryPhotoUrl?: string;
    tornPosition?: TornPaperPosition;
    beforeLabel?: string;
    afterLabel?: string;
    splitDirection?: BeforeAfterSplitDirection;
    statValue?: string;
    photoFocusY?: number;
    photoCredit?: string;
    textPosition?: CarouselTextPosition;
    textAlign?: CarouselTextAlign;
    bgOverlayTone: CarouselOverlayTone;
    bgOverlayCustomColor?: string;
    bgOverlayOpacity: number;
    bgTextTone: VisualTextTone;
  };
  carousel?: {
    aspectRatio: ImageAspectRatio;
    slides: CarouselSlideDraft[];
  };
  savedAt: string;
}

export type PostPerformanceStatus = 'winning' | 'average' | 'underperform';

export interface ContentPostPerformanceLog {
  views?: number;
  holdRate3sPct?: number; // 3-Second Hold Rate (%) — Target >= 55%
  saveRatePct?: number; // Save Rate (%) — Target >= 3%
  commentRatePct?: number; // Comment Rate (%) — Target >= 1%
  ctrPct?: number; // CTR (%) — Target >= 2%
  status: PostPerformanceStatus;
  autoEvaluatedReason?: string;
  notes?: string;
  loggedAt: string;
}

export function evaluatePostPerformanceLog(input: {
  views?: number;
  holdRate3sPct?: number;
  saveRatePct?: number;
  commentRatePct?: number;
  ctrPct?: number;
}): {
  status: PostPerformanceStatus;
  reason: string;
  metTargets: string[];
  missedTargets: string[];
} {
  const metTargets: string[] = [];
  const missedTargets: string[] = [];
  let filledCount = 0;
  let strongWins = 0;
  let severeMisses = 0;

  if (typeof input.holdRate3sPct === 'number' && Number.isFinite(input.holdRate3sPct) && input.holdRate3sPct > 0) {
    filledCount += 1;
    if (input.holdRate3sPct >= 55) {
      metTargets.push(`3s Hold ${input.holdRate3sPct}% (≥55%)`);
      if (input.holdRate3sPct >= 62) strongWins += 1;
    } else {
      missedTargets.push(`3s Hold ${input.holdRate3sPct}% (<55%)`);
      if (input.holdRate3sPct < 35) severeMisses += 1;
    }
  }

  if (typeof input.saveRatePct === 'number' && Number.isFinite(input.saveRatePct) && input.saveRatePct > 0) {
    filledCount += 1;
    if (input.saveRatePct >= 3) {
      metTargets.push(`Save Rate ${input.saveRatePct}% (≥3%)`);
      if (input.saveRatePct >= 4.5) strongWins += 1;
    } else {
      missedTargets.push(`Save Rate ${input.saveRatePct}% (<3%)`);
      if (input.saveRatePct < 1) severeMisses += 1;
    }
  }

  if (typeof input.commentRatePct === 'number' && Number.isFinite(input.commentRatePct) && input.commentRatePct > 0) {
    filledCount += 1;
    if (input.commentRatePct >= 1) {
      metTargets.push(`Comment Rate ${input.commentRatePct}% (≥1%)`);
      if (input.commentRatePct >= 1.8) strongWins += 1;
    } else {
      missedTargets.push(`Comment Rate ${input.commentRatePct}% (<1%)`);
      if (input.commentRatePct < 0.3) severeMisses += 1;
    }
  }

  if (typeof input.ctrPct === 'number' && Number.isFinite(input.ctrPct) && input.ctrPct > 0) {
    filledCount += 1;
    if (input.ctrPct >= 2) {
      metTargets.push(`CTR ${input.ctrPct}% (≥2%)`);
      if (input.ctrPct >= 3) strongWins += 1;
    } else {
      missedTargets.push(`CTR ${input.ctrPct}% (<2%)`);
      if (input.ctrPct < 0.8) severeMisses += 1;
    }
  }

  if (filledCount === 0) {
    return {
      status: 'average',
      reason: 'Belum ada angka KPI persentase yang diisi.',
      metTargets,
      missedTargets,
    };
  }

  if (metTargets.length >= 2 || (filledCount === 1 && strongWins >= 1) || (metTargets.length >= 1 && severeMisses === 0 && strongWins >= 1)) {
    return {
      status: 'winning',
      reason: `Melampaui target KPI: ${metTargets.join(', ')}.`,
      metTargets,
      missedTargets,
    };
  }

  if (
    metTargets.length === 0 &&
    (severeMisses >= 1 || (filledCount >= 2 && missedTargets.length === filledCount))
  ) {
    return {
      status: 'underperform',
      reason: `Di bawah target KPI utama: ${missedTargets.join(', ')}.`,
      metTargets,
      missedTargets,
    };
  }

  return {
    status: 'average',
    reason:
      metTargets.length > 0
        ? `Performa stabil (${metTargets.join(', ')}), masih ada ruang naik di ${missedTargets.join(', ') || 'metrik lain'}.`
        : `Performa moderat (${missedTargets.join(', ')}).`,
    metTargets,
    missedTargets,
  };
}

export function buildWinningContentMemorySnippets(
  queueItems: ContentQueueItem[],
  brandName: string
): PerformanceMemorySnippet[] {
  const brandKey = brandName.trim().toLowerCase();
  const logged = queueItems
    .filter(
      (q) =>
        q.brandName.trim().toLowerCase() === brandKey &&
        Boolean(q.postPerformance?.loggedAt)
    )
    .sort((a, b) =>
      (b.postPerformance?.loggedAt || '').localeCompare(a.postPerformance?.loggedAt || '')
    );

  if (logged.length === 0) return [];

  const winners = logged.filter((q) => q.postPerformance?.status === 'winning').slice(0, 3);
  const underperformers = logged
    .filter((q) => q.postPerformance?.status === 'underperform')
    .slice(0, 2);

  const formatMetricLine = (item: ContentQueueItem): string => {
    const p = item.postPerformance!;
    const parts: string[] = [];
    if (typeof p.views === 'number' && p.views > 0) parts.push(`Views ${p.views.toLocaleString('id-ID')}`);
    if (typeof p.holdRate3sPct === 'number' && p.holdRate3sPct > 0) parts.push(`3s Hold ${p.holdRate3sPct}%`);
    if (typeof p.saveRatePct === 'number' && p.saveRatePct > 0) parts.push(`Save ${p.saveRatePct}%`);
    if (typeof p.commentRatePct === 'number' && p.commentRatePct > 0) parts.push(`Comment ${p.commentRatePct}%`);
    if (typeof p.ctrPct === 'number' && p.ctrPct > 0) parts.push(`CTR ${p.ctrPct}%`);
    return parts.join(' · ') || 'KPI tercatat';
  };

  const extractLeadHook = (item: ContentQueueItem): string => {
    const firstLine = (item.body || '')
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 8 && !l.startsWith('['));
    return (firstLine || item.title).slice(0, 140);
  };

  const snippets: PerformanceMemorySnippet[] = [];

  if (winners.length > 0) {
    snippets.push({
      title: `FLSR Winning Content Log (${winners.length} konten terbukti menang)`,
      mode: 'organic',
      channel: winners.map((w) => w.channel).filter((v, i, a) => a.indexOf(v) === i).join(', '),
      periodLabel: `Log Pasca-Tayang · ${winners[0].postPerformance?.loggedAt.slice(0, 10) || ''}`,
      metricsSummary: winners
        .map((w) => `[WIN] "${w.title.slice(0, 72)}" (${w.channel}) → ${formatMetricLine(w)}`)
        .join(' | '),
      overallHealth: 'Strong',
      topBottlenecks: winners.map(
        (w) =>
          `POLA MENANG (${w.channel} · ${w.contentType}): Hook "${extractLeadHook(w)}"${w.postPerformance?.notes ? ` — Catatan: ${w.postPerformance.notes}` : ''}`
      ),
      topActions: [
        'Replikasi sudut masalah, struktur hook 3 detik, dan format dari daftar WINNING CONTENT di atas untuk kampanye berikutnya.',
      ],
    });
  }

  if (underperformers.length > 0) {
    snippets.push({
      title: `FLSR Underperform Log (${underperformers.length} konten perlu dihindari/dirombak)`,
      mode: 'organic',
      channel: underperformers
        .map((u) => u.channel)
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(', '),
      periodLabel: `Log Pasca-Tayang · ${underperformers[0].postPerformance?.loggedAt.slice(0, 10) || ''}`,
      metricsSummary: underperformers
        .map((u) => `[LOW] "${u.title.slice(0, 72)}" (${u.channel}) → ${formatMetricLine(u)}`)
        .join(' | '),
      overallHealth: 'Needs Optimization',
      topBottlenecks: underperformers.map(
        (u) =>
          `HINDARI POLA LEMAH (${u.channel}): Hook "${extractLeadHook(u)}" (${u.postPerformance?.autoEvaluatedReason || formatMetricLine(u)})${u.postPerformance?.notes ? ` — Catatan: ${u.postPerformance.notes}` : ''}`
      ),
      topActions: [
        'Jangan ulangi angle pembuka atau kemasan hook dari konten UNDERPERFORM di atas tanpa merombak hook 3 detik pertama.',
      ],
    });
  }

  return snippets;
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
  scheduledTime?: string; // "HH:mm" WIB (UTC+7)
  autoPublishEnabled?: boolean;
  autoPublishError?: string;
  autoPublishLockId?: string;
  autoPublishLockedUntil?: number;
  cloudScheduleMessageId?: string;
  cloudScheduleAtIso?: string;
  approvalState?: ApprovalState;
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  postPerformance?: ContentPostPerformanceLog;
  revisionCount: number;
  updatedAt: string;
  publishedAt?: string;
  publishedUrl?: string;
  mediaType?: MediaType;
  videoUrl?: string;
  videoDurationSec?: number;
  leadCtaKeyword?: string;
  publishTargets?: VideoPublishTarget[];
  tiktokCaption?: string;
  imageUrl?: string;
  imageAspectRatio?: ImageAspectRatio;
  carouselImageUrls?: string[];
  visualDraft?: QueueVisualDraft;
  instagramUserTags?: InstagramUserTag[];
  instagramCollaborators?: string[];
}

export interface BlueprintPayload {
  accessTier?: 'super_admin' | 'public_summary';
  isRedacted?: boolean;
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

export interface UrlVisualAuditPillarScore {
  pillar: string;
  score: number;
  verdict: string;
  fixAction: string;
}

export interface UrlVisualAuditRevision {
  area: string;
  beforeText: string;
  afterText: string;
  whyBetter: string;
}

export interface UrlVisualAuditReport {
  readinessScore: number;
  analyzedScreenshotsCount: number;
  first3SecondsVisualAudit: string;
  clicheAndUnmeasuredCopyFindings: string[];
  pillarScores: UrlVisualAuditPillarScore[];
  beforeAfterRevisions: UrlVisualAuditRevision[];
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
  visualAudit?: UrlVisualAuditReport;
  valuePropositionArchitecture?: BrandValuePropositionArchitecture;
}

export type PosterVisualAuditSegment =
  | 'auto'
  | 'retail'
  | 'beginner'
  | 'gift-corporate'
  | 'b2b-wholesale';

export interface PosterPillarAuditItem {
  score: number;
  status: VpTestVerdict;
  diagnosis: string;
  fix: string;
}

export interface PosterVisualAuditResult {
  auditedAt: string;
  analyzedImagesCount: number;
  targetSegmentLabel: string;
  aestheticsScore: number;
  silentSellingScore: number;
  executiveVerdict: string;
  missingBrandBrainGold: string[];
  fivePillars: {
    hook3Seconds: PosterPillarAuditItem;
    segmentCollision: PosterPillarAuditItem & {
      hasCollision: boolean;
      splitRecommendation: string;
    };
    rationalValueAndPriceAnchoring: PosterPillarAuditItem;
    trustSignalsAndCompliance: PosterPillarAuditItem & {
      complianceRisk: boolean;
    };
    ctaAndOrderFriction: PosterPillarAuditItem;
  };
  threeTestsCheck: VpThreeTestsResult;
  designerRevisionKit: {
    headlineOptions: string[];
    subheadlineProof: string;
    priceAndCostPerUseBadges: string[];
    trustSignalReplacements: string[];
    footerCtaCopy: string;
    beforeAfterSummary: Array<{
      element: string;
      before: string;
      after: string;
    }>;
  };
  syncCopyDraft: {
    captionDraft: string;
    whatsappFollowupScript: string;
    adsHookAngle: string;
  };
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
  evidencePack?: ContentEvidencePack;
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

export type BrandDeepResearchIntentType =
  | 'Transactional'
  | 'Commercial'
  | 'Informational'
  | 'Navigational';

export interface BrandDeepResearchKeywordCluster {
  clusterName: string;
  intent: BrandDeepResearchIntentType;
  keywords: string[];
  searchDemandSignal: string;
  contentOpportunity: string;
}

export interface BrandDeepResearchCompetitorRow {
  name: string;
  priceTier: string;
  corePositioning: string;
  strengths: string;
  blindSpotOrGap: string;
}

export interface BrandDeepResearchContentAngle {
  title: string;
  channel: string;
  targetIntent: string;
  whyItWins: string;
}

export interface BrandDeepMarketResearchResult {
  researchedAt: string;
  focusArea?: string;
  executiveSummary: string;
  positioningGapSummary: string;
  keywordClusters: BrandDeepResearchKeywordCluster[];
  buyerSentiment: {
    ratingOrTrustSignal: string;
    topPraises: string[];
    realObjectionsAndFaqs: string[];
    emotionalTriggers: string[];
  };
  competitorMatrix: BrandDeepResearchCompetitorRow[];
  recommendedContentAngles: BrandDeepResearchContentAngle[];
  brandBrainEnrichment: {
    suggestedPainPoints: string[];
    suggestedCompetitors: string[];
    suggestedDoUse: string[];
    suggestedEnhancedUsp: string;
    knowledgeDocTitle: string;
    knowledgeDocStory: string;
    knowledgeDocFacts: string[];
    knowledgeDocValues: string[];
    knowledgeDocTaglines: string[];
  };
  groundingSources: GroundingSource[];
  dataCoverageNote?: string;
  valuePropositionArchitecture?: BrandValuePropositionArchitecture;
  clientVerificationChecklist?: string[];
}

export const BRAND_BRAIN_PRESETS: BrandBrain[] = [
  {
    id: 'brand_garvinoes',
    brandName: 'GARVINOES',
    brandMode: 'business',
    industryNiche:
      'Jam Tangan Kayu & Stainless Steel Lokal Premium (Handcrafted Heritage Hybrid Watch · Yogyakarta)',
    productDetails: [
      'PROFIL RESMI: GARVINOES Watch Co. (PT Garvi Indonesia, Yogyakarta) — Website: https://www.garvinoes.com/ · Instagram: @garvinoes_id · Rating Marketplace (Shopee/Tokopedia): 4.8–5.0★.',
      'MAKNA NAMA: Diambil dari bahasa Sanskerta — "Garvi" (Kebanggaan) dan "Noes" (Nusantara), menghadirkan kebanggaan mengenakan karya lokal berkualitas setara merek internasional.',
      '',
      'LINI PRODUK, HARGA & SPESIFIKASI NYATA:',
      '1) Grainmaster Automatic (Flagship — kisaran normal ~Rp2,5 Jt / promo ~Rp1,885 Jt): Inovasi jam tangan kayu otomatis (automatic wood watch) lokal dengan 3-layer integrated steel case, mesin Jepang, dan splash/water-resistance harian. Varian ikonik: Ebonywood & Zebrawood.',
      '2) Grainmaster Quartz / Chrono 43 mm (kisaran normal ~Rp1,5 Jt / promo ~Rp845 Rb): Dial & casing hitam elegan dengan strap kombinasi kayu eksotis + stainless steel — luwes untuk kantor/formal maupun kasual.',
      '3) Koleksi Pria, Wanita & Couple (kisaran Rp600 Rb–Rp1,6 Jt): Eboni Series, Gustav, Merian, Arfak, Cassia, dan Flora dengan diameter ergonomis untuk pergelangan tangan Asia.',
      '4) Material Kayu Alami 100% & Hypoallergenic: Ebony Ceylon, Zebrawood, Walnut, dan Bambu bebas bahan kimia beracun — sangat ringan di tangan dan ramah bagi pengguna yang sensitif/alergi logam nikel.',
      '',
      'PERSONALISASI, KETAHANAN AIR & PERAWATAN:',
      '• Watch Engraving (Custom Grafir Caseback): Ukir nama, inisial, tanggal spesial, atau pesan personal di caseback (estimasi ±1 hari kerja) + kotak eksklusif siap kado (anniversary, pernikahan, wisuda, corporate gift).',
      '• Ketahanan Air & Perawatan Jujur: Tahan percikan air harian (cuci tangan, wudhu, hujan ringan), BUKAN untuk berenang/menyelam/direndam. Rawat dengan lap mikrofiber kering, hindari semprotan langsung parfum/hand sanitizer, dan oles beeswax kayu berkala. Pemotongan link kayu disarankan hati-hati atau dibantu tukang jam agar pin tidak retak.',
      '• Garansi Resmi 1 Tahun: Mencakup perbaikan cacat material dan fungsi mesin untuk pembelian via website resmi, CS, maupun official store/stockist.',
      '',
      '5 PILAR KONTEN & KOMPOSISI AWAL (TOTAL 100%):',
      '1) Craft, Kayu Alami & Hybrid Steel (30%) — Edukasi serat Ebony/Zebrawood, rangka baja 3 lapis, mesin Jepang & komparasi jujur jam kayu lokal.',
      '2) Gifting, Anniversary & Engraving (25%) — Menangkap intent tinggi kado personal ukir nama ±1 hari kerja, kotak eksklusif & seri couple.',
      '3) Buyer FAQ & Perawatan Kayu Jujur (20%) — Edukasi batas splash-resistant (aman wudhu/gerimis, bukan berenang), kulit sensitif hypoallergenic, resize strap & beeswax.',
      '4) Executive Styling & Ulasan 4.8–5.0★ (15%) — Padupadan jam kayu-baja di ruang meeting formal hingga kasual + bukti ulasan pembeli nyata.',
      '5) Koleksi Flagship & Corporate Gift (10%) — Highlight Grainmaster Automatic, Quartz 43mm, bundling pasangan & paket souvenir instansi B2B.',
      '',
      'PETA JALAN MONETISASI & VALIDASI (90 HARI):',
      '• Hari 1–30 (SEO & Trust Foundation): Kunci 4 artikel/konten pilar utama (Hybrid Wood+Steel, Custom Engraving ±1 Hari, FAQ Wudhu & Komparasi 5 Brand Lokal) plus bank foto makro di pergelangan Asia.',
      '• Hari 31–60 (Gifting & Lead Magnet Activation): Aktivasi CTA komentar "KATALOG" & "UKIR" (panduan pilih diameter pergelangan & inspirasi teks grafir) untuk menangkap pembeli kado anniversary & pernikahan.',
      '• Hari 61–90 (Scale Flagship & Corporate Gift B2B): Dorong konversi seri flagship Grainmaster Automatic, bundling Couple Edition, serta penawaran paket Corporate Gift / souvenir eksekutif bergaransi resmi 1 tahun.',
      '• Jangka Panjang (Heritage Community & Stockist): Perluas stockist pilihan & kanal diaspora, bangun program perawatan berkala kolektor, dan rilis edisi kayu Nusantara terbatas.',
    ].join('\n'),
    usp: 'Satu-satunya pelopor jam tangan hibrida kayu alami Nusantara & stainless steel (3-layer integrated steel case) dengan lini Automatic Wood Watch di Indonesia asal Yogyakarta — ultra-ringan, hypoallergenic (ramah kulit sensitif), corak serat kayu one-of-a-kind, mesin Jepang, custom ukir nama ±1 hari kerja, rating pembeli 4.8–5.0★, dan bergaransi resmi 1 tahun.',
    targetAudience: {
      demographics:
        'Pria & wanita usia 24–42 tahun, profesional urban, pekerja kreatif, entrepreneur, kolektor produk lokal berkualitas, pengguna berkulit sensitif terhadap logam, serta pembeli kado spesial (anniversary, pernikahan, wisuda, corporate gift) di kota besar Indonesia & diaspora.',
      psychographics:
        'Menghargai craftsmanship dan cerita di balik produk, ingin tampil berkarakter (anti-mainstream) dari ruang meeting hingga akhir pekan, kritis membandingkan brand jam kayu lokal sebelum membeli, dan mencari kado personal bergaransi resmi.',
      corePainPoints: [
        'Jam tangan full-kayu konvensional sering terlalu tebal/besar, rawan retak terhadap cuaca/benturan, dan kurang masuk ke acara formal kantor',
        'Kulit pergelangan tangan sering gatal/iritasi akibat alergi logam nikel atau lelah memakai jam besi konvensional yang berat',
        'Ragu membeli jam kayu karena bingung batas tahan air (wudhu/hujan ringan vs berenang), cara merawat kayu agar tidak kusam, dan cara aman memotong strap kayu',
        'Bingung mencari kado anniversary/pernikahan yang anti-mainstream, bisa ukir nama cepat (±1 hari), punya kotak eksklusif siap hadiah, dan bergaransi resmi jelas',
        'Kesulitan membedakan nilai jam kayu mesin Jepang & rangka baja dibanding jam fashion alloy murah Rp150–300 ribuan yang cepat rusak',
      ],
    },
    toneOfVoice: {
      style:
        'Elegan, hangat, edukatif-jujur, dan berwibawa (quiet craft luxury) — menonjolkan kebanggaan karya Nusantara, detail teknis kayu & baja, serta menjawab kekhawatiran nyata pembeli tanpa hard-selling agresif',
      doUse: [
        'Cerita asal-usul material kayu alami (Ebony Ceylon, Zebrawood, Walnut, Bambu) dan keunikan serat one-of-a-kind',
        'Kontras cerdas antara estetika organik kayu dengan ketangguhan 3-layer stainless steel dan mesin Jepang',
        'Edukasi jujur & solutif: kenyamanan ringan/hypoallergenic, batas splash-resistant (aman wudhu/hujan ringan, bukan berenang), dan tips perawatan kayu',
        'Konteks pemakaian nyata: ruang meeting, acara formal, gaya harian kasual, hingga momen kado custom engraving ±1 hari kerja',
        'Kalimat tenang, terstruktur, percaya diri, dan mengajak eksplorasi katalog secara halus',
      ],
      avoidWords: [
        'Murah meriah',
        'Promo cuci gudang',
        'Buruan beli sebelum kehabisan',
        'Jam kayu biasa',
        'Diskon gila-gilaan',
        'Anti air untuk menyelam',
      ],
    },
    competitors: [
      'Matoa Indonesia',
      'PALA Nusantara',
      'Woodka',
      'EBONI Watch',
      'Lima Watch',
      'Jam Tangan Fashion Mainstream (Daniel Wellington / Fossil)',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#EDE4D7',
      accentColor: '#9A6324',
      textColor: '#1F1A17',
      fontStyle: 'editorial-serif',
      layoutStyle: 'minimal-frame',
      watermarkHandle: '@garvinoes_id',
    },
    showcaseProjects: [
      {
        id: 'proj_garvinoes_grainmaster',
        projectName: 'Grainmaster Automatic — Ebonywood & Zebrawood',
        clientOrContext: 'Flagship Hybrid Watch · 3-Layer Integrated Steel Case · Splash-Resistant',
        visualHook:
          'Close-up makro serat kayu Ebony Ceylon yang menyatu mulus dengan rangka baja hitam matte untuk menonjolkan kontras alam dan presisi teknik.',
      },
      {
        id: 'proj_garvinoes_engraving',
        projectName: 'Custom Caseback Engraving — Kado Personal Bermakna',
        clientOrContext: 'Gift & Couple Edition · Pengerjaan Grafir ±1 Hari Kerja',
        visualHook:
          'Shot detail bagian belakang jam (caseback) dengan ukiran inisial & tanggal spesial dalam kotak kayu hangat untuk kampanye kado anniversary dan pernikahan.',
      },
      {
        id: 'proj_garvinoes_heritage',
        projectName: 'Seri Proporsional Pria, Wanita & Couple (Flora, Cassia, Merian, Gustav)',
        clientOrContext: 'Ergonomic Asian Wrist Fit · Hypoallergenic & Formal-to-Casual Styling',
        visualHook:
          'Foto lifestyle di pergelangan tangan dengan kemeja linen/blazer untuk membuktikan jam tangan kayu-baja tampil ramping dan berkelas di ruang profesional.',
      },
    ],
    knowledgeDocs: [
      {
        id: 'doc_garvinoes_brandbook_2026',
        fileName: 'GARVINOES — Brand Brain, Positioning & Value Proposition.md',
        docTitle: 'Brand Brain & Positioning Lengkap GARVINOES Watch Co.',
        category: 'brandbook',
        uploadedAt: '2026-12-10T09:00:00.000Z',
        brandStoryAndOverview:
          'GARVINOES Watch Co. (PT Garvi Indonesia, Yogyakarta) lahir dari filosofi Sanskerta "Garvi" (Kebanggaan) dan "Noes" (Nusantara). Sebagai pelopor jam tangan hibrida yang memadukan kayu alami pilihan dengan stainless steel di Indonesia, GARVINOES membuktikan bahwa kerajinan lokal mampu tampil kokoh, ergonomis, modern, dan membanggakan di panggung global.',
        brandValues: [
          'Crafted Heritage: Kebanggaan kriya Nusantara yang diolah dengan standar presisi modern.',
          'One-of-a-Kind Authenticity: Setiap serat kayu alami berbeda sehingga tiap jam bersifat personal.',
          'Hybrid Durability: Rangka stainless steel menjaga ketahanan dan kenyamanan pakai jangka panjang.',
          'Responsible Craft: 100% kayu alami pilihan bebas bahan kimia beracun dengan garansi resmi 1 tahun.',
        ],
        taglines: [
          'Kebanggaan Nusantara di Setiap Detik.',
          'Saat Serat Kayu Alami Bertemu Ketangguhan Baja.',
          'One of a Kind — Tidak Ada Dua Serat yang Sama.',
        ],
        keyProductsOrServices: [
          'Grainmaster Automatic (Ebonywood & Zebrawood · 3-Layer Steel Case · ~Rp1,885–2,5 Jt)',
          'Grainmaster Quartz / Chrono (43 mm · Formal & Kasual · ~Rp845 Rb–1,5 Jt)',
          'Koleksi Men, Women & Couple (Eboni Series, Gustav, Merian, Arfak, Cassia, Flora)',
          'Layanan Watch Engraving (Custom Ukir Caseback ±1 Hari Kerja)',
          'Garansi Resmi 1 Tahun (Material & Mesin)',
        ],
        visualAndPhotoGuidelines:
          'Estetika editorial hangat & natural luxury: dominasi warna pasir/linen #FAF6F0, krem kayu #EDE4D7, aksen cokelat jati/perunggu #9A6324, dan teks arang eboni #1F1A17. Pencahayaan natural directional yang menonjolkan tekstur serat kayu asli dan kilau halus baja tanpa filter berlebihan.',
        keyFactsAndProofPoints: [
          'Website resmi: https://www.garvinoes.com/ · Instagram: @garvinoes_id',
          'Berpusat di Yogyakarta di bawah naungan PT Garvi Indonesia',
          'Pelopor kombinasi material kayu alami & stainless steel di Indonesia',
          'Menghadirkan seri Grainmaster Automatic dengan 3-layer integrated steel case & splash-resistance',
          '100% kayu alami (Ebony Ceylon, Zebrawood, Walnut, Bambu) bebas bahan kimia beracun',
          'Layanan Watch Engraving (ukir nama/pesan) estimasi ±1 hari kerja + Garansi Resmi 1 Tahun',
        ],
      },
      {
        id: 'doc_garvinoes_market_research_2026',
        fileName: 'GARVINOES — Riset Google Search Intent, Ulasan Pembeli & Peta Kompetitor.md',
        docTitle: 'Riset Google Mendalam · Search Intent, Ulasan & Peta 5 Kompetitor',
        category: 'other',
        uploadedAt: '2026-12-10T10:00:00.000Z',
        brandStoryAndOverview:
          'Hasil riset pasar nyata Google Search, marketplace (Shopee/Tokopedia), dan pemetaan 5 kompetitor jam tangan kayu Indonesia. Temuan utama: di query kado berintensitas tinggi ("rekomendasi jam tangan kayu tahan air kado anniversary ukir nama"), SERP masih didominasi EBONI Watch, Matoa, PALA Nusantara, dan KAMA Watch — padahal GARVINOES unggul unik di kombinasi Hibrida Kayu + Stainless Steel (3-layer), lini Automatic Wood Watch lokal, bobot ringan hypoallergenic, dan grafir ±1 hari kerja.',
        brandValues: [
          'Peluang SEO Transactional: Rebut keyword "kado jam tangan ukir nama", "jam tangan kayu tahan air", & "jam tangan kayu stainless steel".',
          'Peluang SEO Commercial: Menangkan komparasi jujur "Garvinoes vs Matoa vs Pala Nusantara vs Woodka vs Eboni".',
          'Peluang SEO Informational: Jawab FAQ "apakah jam tangan kayu boleh kena wudhu", "cara merawat jam kayu", & "cara potong strap kayu".',
          'Keunggulan Posisi: Satu-satunya hybrid Wood+Steel & Automatic Wood Watch lokal di kelas Rp600 Rb–Rp2,5 Jt.',
        ],
        taglines: [
          'Ringan di Kulit Sensitif, Kokoh di Ruang Meeting.',
          'Kado Personal Anti-Mainstream — Ukir Nama ±1 Hari Kerja.',
          'Bukan Sekadar Jam Kayu Biasa: 3-Layer Steel + Serat Alami.',
        ],
        keyProductsOrServices: [
          'Kompetitor Matoa (Bandung · Rp1–3,6 Jt): Full-wood Jati/Sonokeling/Maple, Miyota Quartz — celah: belum fokus hybrid steel-case.',
          'Kompetitor PALA Nusantara (Bandung · Rp400 Rb–3,7 Jt): Kayu + strap kulit artistik budaya — celah: gaya lebih artsy/etnik, bukan formal baja.',
          'Kompetitor Woodka (Bandung · Rp300 Rb–1,1 Jt): Kayu daur ulang + strap tenun/kulit playful — celah: segmen kasual muda, bukan eksekutif.',
          'Kompetitor EBONI Watch (Klaten · Rp200–700 Rb): Minimalis ekonomis, kuat di SEO kado ukir nama — celah: kelas entry-level & non-automatic.',
          'Kompetitor Lima Watch: Minimalis geometris kayu + kulit — celah: belum mengusung konstruksi hybrid steel 3-layer.',
        ],
        visualAndPhotoGuidelines:
          'Sertakan visual pembuktian nyata untuk menjawab keberatan pembeli: makro detail caseback engraving, foto perbandingan bobot/ketebalan di pergelangan tangan Asia, visual edukasi splash-resistant (aman cuci tangan/wudhu), serta tutorial perawatan lap mikrofiber & beeswax.',
        keyFactsAndProofPoints: [
          'Sentimen Shopee/Tokopedia (4.8–5.0★): pembeli paling memuji bobot ultra-ringan, nyaman/hypoallergenic, mewah, kotak siap kado, & ukiran rapi.',
          'Keberatan #1 Pembeli (Air): wajib edukasi jujur — splash-resistant (cuci tangan/wudhu/hujan ringan), BUKAN untuk berenang/direndam.',
          'Keberatan #2 Pembeli (Strap Kayu): edukasi cara aman potong/resize link kayu (jangan dipaksa sendiri) agar tidak retak.',
          'Keberatan #3 Pembeli (Perawatan): hindari semprotan langsung parfum/losion/hand sanitizer; simpan kering & oles beeswax berkala.',
          'Keberatan #4 Pembeli (Harga vs Alloy Rp200rb): tekankan mesin Jepang, 3-layer steel case, kayu alami bebas kimia, & garansi resmi 1 tahun.',
          'Celah SEO Terbesar: GARVINOES belum banyak muncul di artikel listicle "rekomendasi jam kayu kado anniversary ukir nama" — wajib garap artikel pilar & komparasi.',
        ],
      },
    ],
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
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
    visualIdentity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#F1E8DB',
      accentColor: '#1A7A62',
      textColor: '#162A47',
      fontStyle: 'editorial-serif',
      layoutStyle: 'minimal-frame',
      watermarkHandle: '@nusaskin.lab',
    },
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
    visualIdentity: {
      primaryColor: '#162A47',
      secondaryColor: '#0E1C31',
      accentColor: '#E87D1E',
      textColor: '#FFFFFF',
      fontStyle: 'modern-sans',
      layoutStyle: 'editorial-card',
      watermarkHandle: '@flowledger.io',
    },
    updatedAt: '2026-11-29T09:00:00.000Z',
  },
  {
    id: 'brand_personal_founder',
    brandName: 'Lalu Mahendra',
    brandMode: 'personal',
    personalProfile: {
      roleTitle: 'Practitioner – Educator – Founder · obeecreatives (Sejak 2006)',
      pronoun: 'aku',
      storyPillars: [
        'Bedah Kasus & Transformasi Nyata (25%) — Rebranding, kemasan siap cetak, foto katalog & studi kasus UMKM/brand lokal',
        'Realitas Agensi & Opini (20%) — Perspektif founder & operasional, pricing kreatif, dinamika klien–agensi, strategi di atas estetika',
        'Applied Technical Craft (30%) — Foto produk, lighting, video, art direction & sound design yang langsung berdampak komersial',
        'Live Mentoring, Studio & Collaboration Showcase (25%) — Workshop GEKRAFS/MJC/obee Academy, BTS studio & ekosistem @obeecreatives',
      ],
      affiliatedBusiness:
        'obeecreatives (@obeecreatives · obeelinkhub.vercel.app) · obee Photography · obee Academy · obee Video',
      signatureSignOff: 'Kalau di proyek atau bisnismu sendiri gimana kondisinya? Tulis di kolom komentar, kita bedah bareng.',
    },
    industryNiche:
      'Personal Brand Practitioner – Educator – Founder · Creative Business Ecosystem, Produksi Visual Komersial, Branding/Kemasan & Edukasi UMKM',
    productDetails:
      'Lalu Mahendra Ali Akbar (@lalumahendra · obeelinkhub.vercel.app/lalumahendra · WA Resmi: 081335125277, S.E. Akuntansi, basis Malang Raya & Kota Batu) — praktisi produksi visual komersial lintas disiplin sejak 2006 (foto produk, video iklan, audio/sound design, desain grafis, branding, kemasan siap cetak, SMM termasuk pernah menangani Anang Hermansyah & Ashanty, strategi konten & operasional tim), Manajer Operasional aktif PT Batu Karang (PT BKR), Wakil Ketua GEKRAFS Batu (2024–2027), Mentor MJC Jawa Timur, Ketua Strobistfighter Malang Raya, dan Founder Master Brand obeecreatives (Branded House, bukan holding company) dengan 3 unit inti: obee Photography (@obeephotography), obee Academy (@obeeacademy), dan obee Video / obee Videography (@obeevideo). Aturan penulisan resmi: Master Brand selalu ditulis "obeecreatives" (huruf kecil semua & menyatu), dan setiap unit/turunan selalu diawali "obee" (huruf kecil semua) diikuti spasi + nama unit.',
    usp: 'Kombinasi langka sejak 2006: praktisi produksi visual komersial lintas disiplin + Sarjana Akuntansi (S.E.) & Manajer Operasional aktif PT Batu Karang (PT BKR) + pendidik/mentor aktif (GEKRAFS Batu, MJC Jatim, obee Academy). Selalu menghubungkan keputusan kreatif langsung dengan standar produksi, operasional, dan dampak bisnis.',
    targetAudience: {
      demographics:
        '3 Segmen Utama (Malang Raya, Kota Batu, Jawa Timur & Nasional): (1) Kreator & Talenta Kreatif (fotografer, videografer, desainer grafis, kreator konten, mahasiswa, freelancer); (2) Pemilik Bisnis & UMKM (brand lokal, F&B, skincare, fashion, KTH); (3) Institusi & Pengambil Keputusan (kampus, dinas, EO, perusahaan & brand manager).',
      psychographics:
        'Menghargai insight nyata dari praktisi lapangan yang jujur di balik layar, bosan motivasi klise atau tutorial alat dangkal; mencari standar kerja profesional, cara berpikir kreatif-strategis, serta partner/mentor yang paham estetika sekaligus realitas operasional bisnis.',
      corePainPoints: [
        'Pemilik bisnis & UMKM sudah keluar biaya foto atau kemasan, tapi tampilan produk belum meyakinkan di rak komersial maupun marketplace',
        'Kreator & freelancer terjebak jadi operator teknis yang perang harga, bingung mengatur brief, revisi, dan komunikasi klien secara profesional',
        'Founder agensi/tim kreatif kesulitan menjaga kualitas visual tetap konsisten sekaligus membangun sistem operasional yang rapi tanpa burnout',
        'Institusi, kampus, dan brand manager kesulitan menemukan pembicara, mentor, atau mitra produksi yang benar-benar menguasai praktik lapangan sekaligus bisnis',
      ],
    },
    toneOfVoice: {
      style:
        'Orang pertama (aku / saya natural) yang hangat, membumi, strategis, analitis, dan berpengalaman tanpa menggurui; terbuka membedah proses berpikir di balik layar dan selalu mengaitkan teknik ke dampak bisnis',
      doUse: [
        'Jaga positioning PRACTITIONER – EDUCATOR – FOUNDER (tautkan teknik ke kebutuhan klien & bisnis)',
        'Sebut obeecreatives sebagai Master Brand / Branded House — bukan holding company',
        'Wajib tulis Master Brand sebagai "obeecreatives" (huruf kecil semua & menyatu) dan unit sebagai "obee Photography", "obee Video" / "obee Videography", "obee Academy" ("obee" selalu huruf kecil semua)',
        'Gunakan pengalaman nyata sejak 2006, PT Batu Karang, GEKRAFS/MJC & ekosistem obeecreatives',
        'Terapkan One Idea = Multiple Content Assets & Instagram Collab lintas ekosistem',
      ],
      avoidWords: [
        'Holding company',
        'Obee Creatives / OBEE CREATIVES / Obee Photography / Obee Academy / Obee Video (wajib huruf kecil: obeecreatives & obee [Unit])',
        'Promo spesial',
        'Diskon besar-besaran',
        'Solusi terbaik no. 1',
        'Jangan lewatkan',
        'Buruan order',
      ],
    },
    competitors: [
      'Creative Director & Agency Founder nasional',
      'Commercial Photographer & Visual Educator',
      'Konsultan Branding, Kemasan & Mentor UMKM',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#EFE6DA',
      accentColor: '#E87D1E',
      textColor: '#162A47',
      fontStyle: 'modern-sans',
      layoutStyle: 'minimal-frame',
      watermarkHandle: '@lalumahendra',
    },
    updatedAt: '2026-12-25T09:00:00.000Z',
  },
];

export const NEUTRAL_STARTER_BRAND_ID = 'brand_starter_1';

export function createNeutralStarterBrand(ownerDisplayName?: string): BrandBrain {
  const cleanName = (ownerDisplayName || '').trim();
  const label = cleanName ? `Brand ${cleanName.split(/\s+/)[0]}` : 'Brand Saya';
  return {
    id: NEUTRAL_STARTER_BRAND_ID,
    brandName: label.slice(0, 60),
    brandMode: 'business',
    industryNiche: 'Lengkapi kategori industri atau bidang bisnis Anda di tab Brand Brain',
    productDetails:
      'Tuliskan produk atau layanan utama, keunggulan nyata, rentang harga, serta cara pelanggan membeli agar seluruh agen AI menulis konten yang akurat sesuai bisnis Anda.',
    usp: 'Keunggulan utama yang membedakan brand Anda dari kompetitor di mata calon pembeli.',
    targetAudience: {
      demographics: 'Siapa target pembeli utama Anda (usia, kota, profesi, atau segmen bisnis)',
      psychographics:
        'Kebiasaan, aspirasi, dan pertimbangan utama calon pembeli sebelum memutuskan membeli.',
      corePainPoints: [
        'Masalah utama #1 yang sering dialami calon pembeli sebelum memakai produk/jasa Anda',
        'Keraguan atau hambatan yang biasanya membuat calon pembeli menunda transaksi',
      ],
    },
    toneOfVoice: {
      style: 'Jelas, hangat, terpercaya, dan relevan seperti berbicara langsung dengan calon pelanggan',
      doUse: ['Bahasa sehari-hari yang mudah dipahami', 'Contoh manfaat nyata dan bukti konkret'],
      avoidWords: ['Klaim berlebihan tanpa bukti', 'Jargon teknis yang membingungkan'],
    },
    competitors: [],
    defaultLanguage: 'id',
    visualIdentity: { ...DEFAULT_BRAND_VISUAL_IDENTITY },
    updatedAt: new Date().toISOString(),
  };
}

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

export type RepurposeTargetChannel =
  | 'ig-carousel'
  | 'reels-tiktok'
  | 'linkedin-threads'
  | 'wa-email';

export interface RepurposedAssetItem {
  targetKey: RepurposeTargetChannel;
  channel: string;
  contentType: string;
  title: string;
  hook: string;
  body: string;
  visualCue: string;
  cta: string;
  hashtags: string[];
}

export interface ContentRepurposeOutput {
  sourceTitle: string;
  coreMessage: string;
  assets: RepurposedAssetItem[];
}

export interface DrivePhotoCandidate {
  id: string;
  name: string;
  folderName: string;
  modifiedTime?: string;
}

export interface DrivePhotoContentContext {
  title: string;
  channel: string;
  contentType: string;
  body: string;
  slideHeadlines?: string[];
}

export interface DrivePhotoRecommendation {
  fileId: string;
  rank: number;
  matchScore: number;
  suggestedUse: string;
  reason: string;
  suggestedSlideIndex?: number;
}

export interface DrivePhotoRecommendOutput {
  strategyTip: string;
  recommendations: DrivePhotoRecommendation[];
}

export type PhotoPromptMode =
  | 'poster-background'
  | 'product-staging'
  | 'editorial-lifestyle'
  | 'flatlay-minimal'
  | 'documentary-nusantara';

export interface PhotoPromptConcept {
  conceptTitle: string;
  moodAndComposition: string;
  geminiPromptEn: string;
  geminiPromptId: string;
  productAttachTip: string;
  recommendedCropFocus: 'top' | 'center' | 'bottom';
}

export interface PhotoPromptDirectorOutput {
  aspectRatio: ImageAspectRatio;
  mode: PhotoPromptMode;
  artDirectionSummary: string;
  concepts: PhotoPromptConcept[];
}

export type ArticleToReelsDuration = 45 | 60 | 90;
export type ArticleToReelsMode = 'single-core' | 'series-3-part';

export interface ArticleToReelsEpisode {
  partNumber: number;
  partLabel: string;
  title: string;
  angleSummary: string;
  estimatedDurationSec: number;
  hookOptions: string[];
  fullScriptMarkdown: string;
  caption: string;
  hashtags: string[];
}

export interface ArticleToReelsOutput {
  sourceArticleTitle: string;
  durationSec: ArticleToReelsDuration;
  mode: ArticleToReelsMode;
  adaptationStrategy: string;
  episodes: ArticleToReelsEpisode[];
}

export type BRollInputMode = 'script' | 'srt';
export type BRollVisualStyle =
  | 'cinematic-documentary'
  | 'clean-studio-commercial'
  | 'editorial-lifestyle';
export type BRollAspectRatio = '9:16' | '16:9';

export interface BRollSlotItem {
  clipId: string;
  startTime: string;
  endTime: string;
  durationSec: number;
  spokenAnchor: string;
  visualIntent: string;
  cameraMotion: string;
  recommendedMode: 'text-to-video' | 'image-to-video';
  flowTextToVideoPromptEn: string;
  flowImageToVideoPromptEn: string;
  flowPromptId: string;
  onScreenText: string;
  sfxSuggestion: string;
}

export interface BRollDirectorOutput {
  inputMode: BRollInputMode;
  aspectRatio: BRollAspectRatio;
  visualStyle: BRollVisualStyle;
  estimatedTotalDurationSec: number;
  pacingSummary: string;
  slots: BRollSlotItem[];
}

export type PhotoToVideoStyle =
  | 'cinematic-camera'
  | 'product-commercial'
  | 'lifestyle-alive'
  | 'motion-animation';

export type PhotoToVideoAspectRatio = '9:16' | '16:9' | '1:1';

export interface PhotoToVideoConcept {
  conceptTitle: string;
  motionStyleLabel: string;
  durationSec: number;
  whyItWorks: string;
  flowPromptEn: string;
  flowPromptId: string;
  audioSfxIdea: string;
  stabilityNote: string;
}

export interface PhotoToVideoPromptOutput {
  photoAnalysis: string;
  aspectRatio: PhotoToVideoAspectRatio;
  style: PhotoToVideoStyle;
  concepts: PhotoToVideoConcept[];
}

export type VoiceoverVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
export type VoiceoverMode = 'single' | 'dual';
export type VoiceoverStylePreset =
  | 'brand-voice'
  | 'reels-energetic'
  | 'warm-educator'
  | 'luxury-pro'
  | 'storytelling-casual'
  | 'podcast-host';

export interface VoiceoverVoiceOption {
  id: VoiceoverVoiceName;
  label: string;
  genderLabel: 'Wanita' | 'Pria';
  character: string;
  bestFor: string;
}

export const VOICEOVER_VOICES: VoiceoverVoiceOption[] = [
  {
    id: 'Kore',
    label: 'Kore',
    genderLabel: 'Wanita',
    character: 'Jernih, hangat & natural',
    bestFor: 'Edukasi, skincare, kuliner, lifestyle',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    genderLabel: 'Wanita',
    character: 'Ceria, modern & lincah',
    bestFor: 'Hook Reels/TikTok, promo & storytelling',
  },
  {
    id: 'Puck',
    label: 'Puck',
    genderLabel: 'Pria',
    character: 'Energik, ramah & ekspresif',
    bestFor: 'Konten viral, podcast santai, host',
  },
  {
    id: 'Charon',
    label: 'Charon',
    genderLabel: 'Pria',
    character: 'Tenang, dalam & berwibawa',
    bestFor: 'Brand korporat, B2B, dokumenter, properti',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    genderLabel: 'Pria',
    character: 'Tegas, percaya diri & persuasif',
    bestFor: 'Iklan performa, CTA kuat, manifesto brand',
  },
];

export interface VoiceoverStyleOption {
  id: VoiceoverStylePreset;
  label: string;
  description: string;
  styleDirectionEn: string;
}

export const VOICEOVER_STYLE_PRESETS: VoiceoverStyleOption[] = [
  {
    id: 'brand-voice',
    label: 'Ikuti Tone Brand Brain',
    description: 'Menyesuaikan karakter suara dengan gaya bahasa brand aktif',
    styleDirectionEn: 'Natural, articulate, brand-authentic commercial voiceover with clear diction',
  },
  {
    id: 'reels-energetic',
    label: 'Energik Reels / TikTok',
    description: 'Tempo cepat, hook tajam, bersemangat & memancing perhatian',
    styleDirectionEn: 'Upbeat, energetic social media creator voiceover with punchy hook pacing and bright enthusiasm',
  },
  {
    id: 'warm-educator',
    label: 'Hangat & Edukatif',
    description: 'Ramah, jelas, enak diikuti seperti mentor atau teman terpercaya',
    styleDirectionEn: 'Warm, reassuring, friendly educator tone with clear articulation and natural pauses',
  },
  {
    id: 'luxury-pro',
    label: 'Profesional & Elegan',
    description: 'Tenang, rapi, berkelas untuk brand premium atau B2B',
    styleDirectionEn: 'Composed, sophisticated, confident executive narrator with smooth measured pacing',
  },
  {
    id: 'storytelling-casual',
    label: 'Santai Storytelling',
    description: 'Ngobrol natural seperti curhat atau cerita pengalaman nyata',
    styleDirectionEn: 'Conversational, relatable everyday storyteller speaking warmly like a close friend',
  },
  {
    id: 'podcast-host',
    label: 'Host Podcast / Diskusi',
    description: 'Dinamis, ekspresif, cocok untuk dialog 2 pembicara',
    styleDirectionEn: 'Engaging, lively podcast host with natural conversational rhythm and expressive reactions',
  },
];

export interface VoiceoverDialogueTurn {
  speaker: 'A' | 'B';
  text: string;
}

export interface VoiceoverGenerateResult {
  audioBase64: string;
  mimeType: 'audio/wav';
  modelUsed: string;
  voiceSummary: string;
  estimatedDurationSec: number;
  byteLength: number;
}

export type NewsToContentFormat =
  | 'carousel'
  | 'reels_script'
  | 'feed_caption'
  | 'whatsapp_broadcast'
  | 'article_summary';

export type NewsToContentPerspective =
  | 'official_org'
  | 'community_story'
  | 'educational_highlight';

export interface NewsToContentGeneratedItem {
  format: NewsToContentFormat;
  channel: string;
  contentType: string;
  mediaType: MediaType;
  title: string;
  hook: string;
  body: string;
  cta: string;
  visualCue: string;
  hashtags: string[];
}

export interface NewsToContentOutput {
  sourceTitle: string;
  sourceMediaName: string;
  sourceUrl: string;
  publishedDateHint: string;
  extractionMode: 'url_context' | 'google_search' | 'pasted_text' | 'url_plus_text';
  factualSummary: string;
  keyFacts: string[];
  knowledgeDocDraft: {
    title: string;
    summary: string;
    keyPoints: string[];
  };
  generatedContents: NewsToContentGeneratedItem[];
}

export type YoutubeToContentFormat =
  | 'carousel'
  | 'reels_script'
  | 'feed_caption'
  | 'whatsapp_broadcast'
  | 'article_summary';

export type YoutubeToContentPerspective =
  | 'practitioner_adaptation'
  | 'step_by_step_tutorial'
  | 'key_takeaways';

export type YoutubeToContentSplitMode = 'single_angle' | 'split_3_ideas';

export interface YoutubeToContentGeneratedItem {
  format: YoutubeToContentFormat;
  channel: string;
  contentType: string;
  mediaType: MediaType;
  ideaGroupLabel?: string;
  title: string;
  hook: string;
  body: string;
  cta: string;
  visualCue: string;
  hashtags: string[];
}

export interface YoutubeToContentOutput {
  sourceTitle: string;
  sourceChannelName: string;
  sourceUrl: string;
  videoId: string;
  thumbnailUrl: string;
  timeRangeLabel: string;
  splitMode: YoutubeToContentSplitMode;
  extractionMode:
    | 'youtube_video'
    | 'google_search'
    | 'pasted_transcript'
    | 'video_plus_transcript';
  videoSummary: string;
  keyTakeaways: string[];
  knowledgeDocDraft: {
    title: string;
    summary: string;
    keyPoints: string[];
  };
  generatedContents: YoutubeToContentGeneratedItem[];
}

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

export function parseCanonicalYoutubeUrl(rawUrl?: string | null): {
  videoId: string;
  canonicalUrl: string;
  thumbnailUrl: string;
} | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || trimmed.length > 1000) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) return null;

  let videoId = '';
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    videoId = segments[0] ?? '';
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v') ?? '';
  } else if (
    segments.length >= 2 &&
    (segments[0] === 'shorts' ||
      segments[0] === 'live' ||
      segments[0] === 'embed' ||
      segments[0] === 'v')
  ) {
    videoId = segments[1] ?? '';
  }

  if (!YOUTUBE_VIDEO_ID_RE.test(videoId)) return null;

  return {
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export type QuickStoryTheme =
  | 'auto-surprise'
  | 'poll-debate'
  | 'quiz-myth'
  | 'bts-diary'
  | 'qa-curhat'
  | 'soft-cta';

export interface QuickStoryFrameDraft {
  frameNumber: number;
  role: 'cover' | 'content' | 'cta';
  kicker: string;
  headline: string;
  body: string;
  recommendedLayout: CarouselPhotoLayout;
  stickerHint: string;
  photoCue: string;
  versusLabelA?: string;
  versusLabelB?: string;
}

export interface QuickDailyStoryOutput {
  storyTitle: string;
  themeLabel: string;
  themeSummary: string;
  bestPostWindow: string;
  uploadChecklist: string[];
  frames: QuickStoryFrameDraft[];
}

export interface SlidePhotoAutoMatchSlideInput {
  index: number;
  role: string;
  kicker: string;
  headline: string;
  body: string;
  photoLayout?: CarouselPhotoLayout;
  needsSecondaryPhoto?: boolean;
}

export interface SlidePhotoAutoMatchAssignment {
  slideIndex: number;
  fileId: string;
  secondaryFileId?: string;
  reason: string;
}

export interface SlidePhotoAutoMatchOutput {
  strategyNote: string;
  assignments: SlidePhotoAutoMatchAssignment[];
}

// --- Riset & Radar (Algorithm Radar, Competitor Gap, Audience Voice & Closed-Loop Playbook) ---

export type AlgorithmRadarPlatform =
  | 'Instagram'
  | 'TikTok'
  | 'YouTube Shorts'
  | 'LinkedIn'
  | 'Threads';

export const ALGORITHM_RADAR_PLATFORMS: AlgorithmRadarPlatform[] = [
  'Instagram',
  'TikTok',
  'YouTube Shorts',
  'LinkedIn',
  'Threads',
];

export type AlgorithmChangeStatus = 'official' | 'observation' | 'myth_debunked';
export type AlgorithmSignalDirection = 'boosted' | 'reduced' | 'shifted';

export interface AlgorithmRadarChangeItem {
  title: string;
  status: AlgorithmChangeStatus;
  signalDirection: AlgorithmSignalDirection;
  effectivePeriod: string;
  summary: string;
  brandImpact: string;
  actionRule: string;
  sourceLabel?: string;
}

export interface AlgorithmRadarOutput {
  platform: AlgorithmRadarPlatform;
  scannedAt: string;
  timeframeLabel: string;
  executiveSummary: string;
  boostedSignals: string[];
  decliningSignals: string[];
  changes: AlgorithmRadarChangeItem[];
  brandSpecificAdjustments: string[];
  suggestedActiveRules: string[];
  sources: GroundingSource[];
  groundingUsed: boolean;
}

export interface AlgorithmRuleEntry {
  id: string;
  platform: AlgorithmRadarPlatform | 'Semua Platform';
  rule: string;
  sourceDate?: string;
  active: boolean;
}

export interface ActiveAlgorithmPlaybook {
  enabled: boolean;
  updatedAt: string;
  rules: AlgorithmRuleEntry[];
}

export interface CompetitorPatternItem {
  competitor: string;
  dominantFormats: string[];
  mainAngles: string[];
  weaknessOrBlindspot: string;
}

export interface CompetitorGapIdea {
  title: string;
  channel: string;
  contentType: string;
  angle: string;
  whyCompetitorsMissIt: string;
  hook: string;
  outlinePoints: string[];
  cta: string;
}

export interface CompetitorGapOutput {
  brandName: string;
  scannedAt: string;
  competitorsAnalyzed: string[];
  marketOverview: string;
  competitorPatterns: CompetitorPatternItem[];
  contentGaps: CompetitorGapIdea[];
  sources: GroundingSource[];
  groundingUsed: boolean;
}

export type AudienceIntentType =
  | 'Problem'
  | 'Comparison'
  | 'How-To'
  | 'Objection'
  | 'Trend';

export type AudienceRecommendedFormat =
  | 'Carousel'
  | 'Reels / TikTok'
  | 'IG Story Q&A'
  | 'Artikel SEO';

export interface AudienceVoiceItem {
  questionOrPain: string;
  rawAudiencePhrase: string;
  intentType: AudienceIntentType;
  recommendedFormat: AudienceRecommendedFormat;
  title: string;
  suggestedHook: string;
  contentAngle: string;
  cta: string;
}

export interface AudienceVoiceOutput {
  brandName: string;
  scannedAt: string;
  focusTopic: string;
  executiveSummary: string;
  risingTopics: string[];
  exactVocabulary: string[];
  voiceItems: AudienceVoiceItem[];
  sources: GroundingSource[];
  groundingUsed: boolean;
}

export interface ResearchRadarStore {
  playbook: ActiveAlgorithmPlaybook;
  algorithmByPlatform: Partial<Record<AlgorithmRadarPlatform, AlgorithmRadarOutput>>;
  competitorGapByBrand: Record<string, CompetitorGapOutput>;
  audienceVoiceByBrand: Record<string, AudienceVoiceOutput>;
}

export function createDefaultAlgorithmPlaybook(): ActiveAlgorithmPlaybook {
  return {
    enabled: true,
    updatedAt: '',
    rules: [],
  };
}

export function createDefaultResearchRadarStore(): ResearchRadarStore {
  return {
    playbook: createDefaultAlgorithmPlaybook(),
    algorithmByPlatform: {},
    competitorGapByBrand: {},
    audienceVoiceByBrand: {},
  };
}

export function extractActiveAlgorithmRuleStrings(
  playbook?: ActiveAlgorithmPlaybook | null
): string[] {
  if (!playbook || !playbook.enabled || !Array.isArray(playbook.rules)) return [];
  return playbook.rules
    .filter((r) => r && r.active && typeof r.rule === 'string' && r.rule.trim().length > 0)
    .slice(0, 15)
    .map((r) => `[${r.platform}] ${r.rule.trim()}`);
}

export function buildBrandResearchMemory(params: {
  competitorReport?: CompetitorGapOutput | null;
  audienceReport?: AudienceVoiceOutput | null;
  algorithmReports?: Partial<Record<AlgorithmRadarPlatform, AlgorithmRadarOutput>>;
  playbook?: ActiveAlgorithmPlaybook | null;
  existing?: BrandResearchMemory | null;
}): BrandResearchMemory | null {
  const { competitorReport, audienceReport, algorithmReports, playbook, existing } = params;

  const dedupeClip = (values: string[], maxItems: number, maxLen: number): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of values) {
      const clean = String(raw ?? '').trim().slice(0, maxLen);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
      if (out.length >= maxItems) break;
    }
    return out;
  };

  const competitorBlindspots = competitorReport
    ? dedupeClip(
        (competitorReport.competitorPatterns ?? []).map(
          (p) => `${p.competitor}: ${p.weaknessOrBlindspot}`
        ),
        6,
        220
      )
    : existing?.competitorBlindspots ?? [];

  const winningGapAngles = competitorReport
    ? dedupeClip(
        (competitorReport.contentGaps ?? []).map(
          (g) => `${g.title} — ${g.angle} (Hook: ${g.hook})`
        ),
        6,
        260
      )
    : existing?.winningGapAngles ?? [];

  const competitorOverview =
    competitorReport?.marketOverview?.trim().slice(0, 480) || existing?.competitorOverview;

  const audienceVerbatimPhrases = audienceReport
    ? dedupeClip(
        [
          ...(audienceReport.exactVocabulary ?? []),
          ...(audienceReport.voiceItems ?? []).map((v) => v.rawAudiencePhrase),
        ],
        10,
        140
      )
    : existing?.audienceVerbatimPhrases ?? [];

  const audienceTopQuestions = audienceReport
    ? dedupeClip(
        (audienceReport.voiceItems ?? []).map(
          (v) => `[${v.intentType}] ${v.questionOrPain} -> Angle: ${v.contentAngle}`
        ),
        8,
        240
      )
    : existing?.audienceTopQuestions ?? [];

  const risingTopics = audienceReport
    ? dedupeClip(audienceReport.risingTopics ?? [], 8, 120)
    : existing?.risingTopics ?? [];

  const algoRuleCandidates: string[] = [
    ...extractActiveAlgorithmRuleStrings(playbook),
  ];
  if (algorithmReports) {
    Object.entries(algorithmReports).forEach(([platform, rep]) => {
      if (!rep) return;
      (rep.suggestedActiveRules ?? []).slice(0, 3).forEach((rule) => {
        algoRuleCandidates.push(`[${platform}] ${rule}`);
      });
    });
  }
  const algorithmRules =
    algoRuleCandidates.length > 0
      ? dedupeClip(algoRuleCandidates, 8, 220)
      : existing?.algorithmRules ?? [];

  const hasAnyInsight =
    Boolean(competitorOverview) ||
    competitorBlindspots.length > 0 ||
    winningGapAngles.length > 0 ||
    audienceVerbatimPhrases.length > 0 ||
    audienceTopQuestions.length > 0 ||
    risingTopics.length > 0 ||
    algorithmRules.length > 0;

  if (!hasAnyInsight) return null;

  const sourcesCount =
    (competitorReport?.sources?.length ?? 0) +
    (audienceReport?.sources?.length ?? 0) +
    Object.values(algorithmReports ?? {}).reduce((acc, r) => acc + (r?.sources?.length ?? 0), 0);

  return {
    updatedAt: new Date().toISOString(),
    competitorOverview,
    competitorBlindspots,
    winningGapAngles,
    audienceVerbatimPhrases,
    audienceTopQuestions,
    risingTopics,
    algorithmRules,
    sourcesCount: sourcesCount > 0 ? sourcesCount : existing?.sourcesCount,
  };
}

export interface QueueSnapshotRecord {
  id: string;
  dateYmd: string;
  label: string;
  trigger: 'auto-daily' | 'manual';
  itemCount: number;
  items: ContentQueueItem[];
  createdAt: string;
  updatedAt: string;
}

export interface FacebookEditorialSummaryOutput {
  headlineHook: string;
  postCaption: string;
  firstCommentText: string;
  discussionPrompt: string;
  photoDirections: string[];
  suggestedBestTime: string;
  editorialNotes: string;
}

export type ThreadsStoryPerspective = 'auto' | 'personal-aku' | 'practitioner-case';

export type ThreadsStoryStyle =
  | 'micro-story'
  | 'real-case'
  | 'unpopular-opinion'
  | 'discussion-spark';

export interface ThreadsPostDraft {
  id: string;
  role: string;
  text: string;
}

export interface ThreadsStoryOutput {
  title: string;
  topicTag: string;
  perspectiveUsed: string;
  posts: Array<{
    role: string;
    text: string;
  }>;
  suggestedBestTime: string;
  storyNotes: string;
}

export const THREADS_MAX_POST_CHARS = 500;

export function serializeThreadsPostsToBody(
  posts: Array<{ role?: string; text: string }>,
  topicTag?: string
): string {
  const cleanPosts = posts
    .map((p) => ({
      role: (p.role || '').trim(),
      text: (p.text || '').replace(/\r\n?/g, '\n').trim(),
    }))
    .filter((p) => p.text.length > 0);
  const cleanTag = (topicTag || '').replace(/^#+/, '').trim().slice(0, 50);
  const total = cleanPosts.length;
  const header = cleanTag ? `Topic Tag: ${cleanTag}\n\n` : '';
  const body = cleanPosts
    .map((p, idx) => {
      const label = p.role ? `[Post ${idx + 1}/${total} · ${p.role}]` : `[Post ${idx + 1}/${total}]`;
      return `${label}\n${p.text}`;
    })
    .join('\n\n---\n\n');
  return `${header}${body}`.trim();
}

export function parseThreadsPostsFromBody(rawBody: string): {
  topicTag: string;
  posts: ThreadsPostDraft[];
} {
  const normalized = (rawBody || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { topicTag: '', posts: [] };
  }

  let working = normalized;
  let topicTag = '';
  const tagMatch = /^Topic Tag:\s*(.+?)(?:\n+|$)/i.exec(working);
  if (tagMatch) {
    topicTag = tagMatch[1].replace(/^#+/, '').trim().slice(0, 50);
    working = working.slice(tagMatch[0].length).trim();
  }

  // Match structured [Post 1/5] or [Post 1/5 · Hook Cerita] blocks
  const postHeaderRe = /^\[Post\s+\d+(?:\/\d+)?(?:\s*[·\-–]\s*([^\]]+))?\]\s*$/gim;
  const matches: Array<{ index: number; endIndex: number; role: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = postHeaderRe.exec(working)) !== null) {
    matches.push({
      index: m.index,
      endIndex: m.index + m[0].length,
      role: (m[1] || '').trim(),
    });
  }

  if (matches.length > 0) {
    const posts: ThreadsPostDraft[] = [];
    for (let i = 0; i < matches.length; i += 1) {
      const start = matches[i].endIndex;
      const end = i + 1 < matches.length ? matches[i + 1].index : working.length;
      const chunk = working
        .slice(start, end)
        .replace(/^\s*---+\s*/g, '')
        .replace(/\s*---+\s*$/g, '')
        .trim();
      if (chunk) {
        posts.push({
          id: `tp_${i + 1}_${Math.abs(chunk.length * 31 + i)}`,
          role: matches[i].role || `Post ${i + 1}`,
          text: chunk,
        });
      }
    }
    if (posts.length > 0) {
      return { topicTag, posts };
    }
  }

  // Fallback: split on "---" dividers or double paragraphs if user wrote manually
  const dividerBlocks = working
    .split(/\n\s*---+\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (dividerBlocks.length > 1) {
    return {
      topicTag,
      posts: dividerBlocks.map((text, idx) => ({
        id: `tp_${idx + 1}`,
        role: idx === 0 ? 'Hook Cerita' : idx === dividerBlocks.length - 1 ? 'Penutup' : `Lanjutan ${idx + 1}`,
        text,
      })),
    };
  }

  return {
    topicTag,
    posts: [
      {
        id: 'tp_1',
        role: 'Post 1',
        text: working,
      },
    ],
  };
}

export type CarouselQcVerdict = 'SIAP UPLOAD' | 'REVISI RINGAN' | 'PERLU PERBAIKAN';

export type CarouselQcIssueCategory =
  | 'typo'
  | 'image-match'
  | 'composition'
  | 'contrast-safezone'
  | 'flow-brand';

export type CarouselQcIssueSeverity = 'high' | 'medium' | 'low';

export interface CarouselQcIssue {
  category: CarouselQcIssueCategory;
  severity: CarouselQcIssueSeverity;
  title: string;
  detail: string;
  fixAction: string;
}

export interface CarouselQcSlideTextFix {
  kicker?: string;
  headline?: string;
  subheadline?: string;
  body?: string;
}

export interface CarouselQcSlideReview {
  slideNumber: number;
  status: 'AMAN' | 'PERLU REVISI';
  score: number;
  summary: string;
  issues: CarouselQcIssue[];
  suggestedTextFix: CarouselQcSlideTextFix;
}

export interface CarouselQcReviewSlideInput {
  slideNumber: number;
  role: 'cover' | 'content' | 'cta';
  photoLayout?: string;
  kicker: string;
  headline: string;
  subheadline?: string;
  body: string;
  hasPhoto: boolean;
  imageDataUrl: string;
}

export type CarouselQcReviewerProvider = 'gemini' | 'meta-ai';

export interface CarouselQcReviewResult {
  verdict: CarouselQcVerdict;
  overallScore: number;
  scores: {
    typoAndLanguage: number;
    imageRelevance: number;
    compositionAndBalance: number;
    flowAndBrandConsistency: number;
  };
  executiveSummary: string;
  crossSlideFindings: string[];
  readyToScheduleChecklist: string[];
  slides: CarouselQcSlideReview[];
  reviewerRequested?: CarouselQcReviewerProvider;
  reviewerUsed?: CarouselQcReviewerProvider;
  reviewerLabel?: string;
  fallbackNotice?: string;
}
