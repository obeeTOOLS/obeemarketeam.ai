export const SUPER_ADMIN_EMAIL = 'obeetools@gmail.com';

export const TRIAL_DURATION_DAYS = 7;
export const TRIAL_CREDIT_LIMIT = 10;
export const TRIAL_MAX_BRANDS = 1;
export const TRIAL_MAX_TEAM_MEMBERS = 0;

export type SubscriptionPlanId = 'trial' | 'starter' | 'pro' | 'agency';
export type PaidPlanId = 'starter' | 'pro' | 'agency';
export type SubscriptionBillingCycle = 'trial' | 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'suspended';

export interface PlanTierDefinition {
  id: PaidPlanId;
  name: string;
  audienceLabel: string;
  badgeText?: string;
  monthlyPriceIdr: number;
  yearlyPriceIdr: number;
  monthlyCreditLimit: number;
  maxBrands: number;
  maxTeamMembers: number;
  mayarMonthlyUrl: string;
  mayarYearlyUrl: string;
  lynkMonthlyUrl: string;
  lynkYearlyUrl: string;
  webhookLevel: 'manual' | 'scheduled' | 'dedicated';
  highlights: string[];
}

export interface SaasBillingConfig {
  plans: Record<PaidPlanId, PlanTierDefinition>;
  whatsappNumber: string;
  whatsappTemplate: string;
  announcementNote: string;
  updatedAt?: string;
}

export interface UserSubscriptionRecord {
  uid: string;
  email: string;
  displayName: string;
  planId: SubscriptionPlanId;
  billingCycle: SubscriptionBillingCycle;
  status: SubscriptionStatus;
  monthlyCreditLimit: number;
  creditsUsed: number;
  maxBrands: number;
  maxTeamMembers: number;
  periodStartedAt: string; // ISO string
  expiresAt: string; // ISO string
  adminNote: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubscriptionGrantRecord {
  email: string;
  planId: PaidPlanId;
  billingCycle: 'monthly' | 'yearly';
  durationDays: number;
  monthlyCreditLimit: number;
  maxBrands: number;
  maxTeamMembers: number;
  adminNote: string;
  claimedByUid: string;
  claimedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SubscriptionLockReason =
  | 'none'
  | 'unauthenticated'
  | 'suspended'
  | 'trial_expired'
  | 'subscription_expired'
  | 'quota_exhausted';

export type SaasFeatureId =
  | 'manual_webhook'
  | 'auto_webhook_24_7'
  | 'tiktok_auto_publish'
  | 'voiceover_broll'
  | 'ecosystem_bridge'
  | 'closed_loop_kpi'
  | 'dedicated_client_webhook'
  | 'bulk_operations'
  | 'client_report_print';

export interface SaasFeatureEntitlement {
  id: SaasFeatureId;
  minPlan: PaidPlanId;
  label: string;
  shortBadge: string;
  description: string;
}

export const FEATURE_ENTITLEMENTS: Record<SaasFeatureId, SaasFeatureEntitlement> = {
  manual_webhook: {
    id: 'manual_webhook',
    minPlan: 'starter',
    label: 'Webhook Manual (Make / Zapier / n8n)',
    shortBadge: 'STARTER',
    description: 'Kirim paket konten & visual langsung ke skenario Webhook Make, Zapier, atau n8n.',
  },
  auto_webhook_24_7: {
    id: 'auto_webhook_24_7',
    minPlan: 'pro',
    label: 'Auto-Publish Terjadwal 24/7 (QStash)',
    shortBadge: 'PRO',
    description: 'Jadwalkan posting otomatis di server Cloud 24/7 sesuai jam WIB tanpa laptop menyala.',
  },
  tiktok_auto_publish: {
    id: 'tiktok_auto_publish',
    minPlan: 'pro',
    label: 'Auto-Publish Video TikTok',
    shortBadge: 'PRO',
    description: 'Kirim video Reels + TikTok serentak dengan caption terpisah melalui Webhook otomatis.',
  },
  voiceover_broll: {
    id: 'voiceover_broll',
    minPlan: 'pro',
    label: 'Audio Voiceover AI & B-Roll Director',
    shortBadge: 'PRO',
    description: 'Generate sulih suara AI siap pakai dan arahan visual B-Roll untuk video pendek.',
  },
  ecosystem_bridge: {
    id: 'ecosystem_bridge',
    minPlan: 'pro',
    label: 'Bridge 1-Klik Ekosistem obee',
    shortBadge: 'PRO',
    description: 'Kirim 1-klik ke obee Business Machine, KineticFlow, obeeMotion & CutFlow tanpa salin ulang.',
  },
  closed_loop_kpi: {
    id: 'closed_loop_kpi',
    minPlan: 'pro',
    label: 'Closed-Loop KPI (Winning Memory)',
    shortBadge: 'PRO',
    description: 'Catat performa pasca tayang dan umpan balik otomatis ke Campaign Studio & Research Radar.',
  },
  dedicated_client_webhook: {
    id: 'dedicated_client_webhook',
    minPlan: 'agency',
    label: 'Dedicated Webhook per Brand Klien',
    shortBadge: 'AGENSI',
    description: 'Arahkan jalur Webhook berbeda untuk setiap brand klien di dalam satu workspace agensi.',
  },
  bulk_operations: {
    id: 'bulk_operations',
    minPlan: 'agency',
    label: 'Bulk Auto-Schedule & Transfer Brand',
    shortBadge: 'AGENSI',
    description: 'Jadwalkan massal banyak konten sekaligus atau pindahkan paket konten lintas brand klien.',
  },
  client_report_print: {
    id: 'client_report_print',
    minPlan: 'agency',
    label: 'Laporan Performa Klien Siap Cetak',
    shortBadge: 'AGENSI',
    description: 'Buat ringkasan performa kampanye rapi siap cetak/PDF untuk presentasi kepada klien.',
  },
};

const PLAN_RANK: Record<SubscriptionPlanId, number> = {
  trial: 0,
  starter: 1,
  pro: 2,
  agency: 3,
};

export function canAccessSaasFeature(
  planId: SubscriptionPlanId,
  feature: SaasFeatureId,
  options?: { isSuperAdmin?: boolean; isLocked?: boolean }
): boolean {
  if (options?.isSuperAdmin) return true;
  if (options?.isLocked) return false;
  const minPlan = FEATURE_ENTITLEMENTS[feature].minPlan;
  return (PLAN_RANK[planId] ?? 0) >= PLAN_RANK[minPlan];
}

export function getFeatureUpgradeMessage(feature: SaasFeatureId): string {
  const meta = FEATURE_ENTITLEMENTS[feature];
  const minLabel = getPlanDisplayName(meta.minPlan);
  return `Fitur "${meta.label}" tersedia mulai paket ${minLabel}. ${meta.description}`;
}

export type SubscriptionPricingTier = 'standard' | 'binaan_alumni' | 'b2b_scholarship';

export const PRICING_TIER_META: Record<
  SubscriptionPricingTier,
  { label: string; badgeClass: string; shortLabel: string }
> = {
  standard: {
    label: 'Standar (Publik)',
    shortLabel: 'Standar',
    badgeClass: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
  },
  binaan_alumni: {
    label: 'UMKM Binaan / Alumni',
    shortLabel: 'Binaan / Alumni',
    badgeClass: 'bg-[#FFF4E8] text-[#B45309] border-[#FCD34D]',
  },
  b2b_scholarship: {
    label: 'Beasiswa / CSR B2B',
    shortLabel: 'Beasiswa B2B',
    badgeClass: 'bg-[#E6F4F0] text-[#115E59] border-[#99F6E4]',
  },
};

export const COHORT_PRESETS = [
  'Binaan obee',
  'Alumni MJC Jatim',
  'PartnerUp Batch 1',
  'Workshop In-House',
  'Beasiswa CSR / Dinas',
] as const;

export interface ParsedPricingMetadata {
  pricingTier: SubscriptionPricingTier;
  cohortName: string;
  specialPriceIdr: number | null;
  specialPriceUntil: string;
  note: string;
}

const PRICING_META_PREFIX_RE = /^\[TIER:([a-z0-9_]+)(?:\|([^[\]]*))?\]\s*/i;

export function parsePricingMetadata(rawAdminNote?: string | null): ParsedPricingMetadata {
  const raw = (rawAdminNote ?? '').trim();
  const match = PRICING_META_PREFIX_RE.exec(raw);
  if (!match) {
    return {
      pricingTier: 'standard',
      cohortName: '',
      specialPriceIdr: null,
      specialPriceUntil: '',
      note: raw,
    };
  }

  const tierRaw = match[1].toLowerCase();
  const pricingTier: SubscriptionPricingTier =
    tierRaw === 'binaan_alumni' || tierRaw === 'b2b_scholarship' ? tierRaw : 'standard';

  let cohortName = '';
  let specialPriceIdr: number | null = null;
  let specialPriceUntil = '';

  const pairs = (match[2] ?? '').split('|');
  for (const pair of pairs) {
    const idx = pair.indexOf(':');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim().toUpperCase();
    const val = pair.slice(idx + 1).trim();
    if (!val) continue;
    if (key === 'COHORT') cohortName = val.slice(0, 60);
    if (key === 'PRICE') {
      const n = Number(val);
      if (Number.isFinite(n) && n >= 0) specialPriceIdr = Math.round(n);
    }
    if (key === 'UNTIL') specialPriceUntil = val.slice(0, 20);
  }

  return {
    pricingTier,
    cohortName,
    specialPriceIdr,
    specialPriceUntil,
    note: raw.slice(match[0].length).trim(),
  };
}

export function formatPricingMetadataAdminNote(meta: ParsedPricingMetadata): string {
  const cleanNote = (meta.note ?? '').trim().replace(PRICING_META_PREFIX_RE, '');
  const cleanCohort = (meta.cohortName ?? '').replace(/[|[\]:]/g, ' ').trim().slice(0, 60);
  const cleanUntil = (meta.specialPriceUntil ?? '').replace(/[|[\]:]/g, '').trim().slice(0, 12);
  const hasSpecialMeta =
    meta.pricingTier !== 'standard' ||
    Boolean(cleanCohort) ||
    (meta.specialPriceIdr !== null && Number.isFinite(meta.specialPriceIdr)) ||
    Boolean(cleanUntil);

  if (!hasSpecialMeta) {
    return cleanNote.slice(0, 400);
  }

  const parts: string[] = [];
  if (cleanCohort) parts.push(`COHORT:${cleanCohort}`);
  if (meta.specialPriceIdr !== null && Number.isFinite(meta.specialPriceIdr) && meta.specialPriceIdr >= 0) {
    parts.push(`PRICE:${Math.round(meta.specialPriceIdr)}`);
  }
  if (cleanUntil) parts.push(`UNTIL:${cleanUntil}`);

  const prefix = parts.length > 0
    ? `[TIER:${meta.pricingTier}|${parts.join('|')}]`
    : `[TIER:${meta.pricingTier}]`;
  const combined = cleanNote ? `${prefix} ${cleanNote}` : prefix;
  return combined.slice(0, 400);
}

export interface SubscriptionAccessEvaluation {
  isSuperAdmin: boolean;
  canEdit: boolean;
  canRunAi: boolean;
  canExport: boolean;
  isLocked: boolean;
  lockReason: SubscriptionLockReason;
  lockTitle: string;
  lockDescription: string;
  planId: SubscriptionPlanId;
  planLabel: string;
  monthlyCreditLimit: number;
  creditsUsed: number;
  remainingCredits: number;
  maxBrands: number;
  maxTeamMembers: number;
  daysRemaining: number;
  expiresAtIso: string;
  isLowCredit: boolean;
  isExpiringSoon: boolean;
  allowsManualWebhook: boolean;
  allowsAutoWebhook: boolean;
  features: Record<SaasFeatureId, boolean>;
}

export function normalizeEmail(email?: string | null): string {
  return (email ?? '').trim().toLowerCase();
}

export function isSuperAdminEmail(email?: string | null): boolean {
  return normalizeEmail(email) === SUPER_ADMIN_EMAIL;
}

export function getPlanDisplayName(planId: SubscriptionPlanId): string {
  switch (planId) {
    case 'starter':
      return 'Starter';
    case 'pro':
      return 'Pro';
    case 'agency':
      return 'Agensi';
    case 'trial':
    default:
      return 'Trial Gratis';
  }
}

export const DEFAULT_SAAS_BILLING_CONFIG: SaasBillingConfig = {
  plans: {
    starter: {
      id: 'starter',
      name: 'Starter',
      audienceLabel: 'Untuk Solopreneur & Kreator Mandiri',
      monthlyPriceIdr: 149000,
      yearlyPriceIdr: 1490000,
      monthlyCreditLimit: 120,
      maxBrands: 2,
      maxTeamMembers: 1,
      mayarMonthlyUrl: '',
      mayarYearlyUrl: '',
      lynkMonthlyUrl: '',
      lynkYearlyUrl: '',
      webhookLevel: 'manual',
      highlights: [
        '120 Kredit AI / bulan (reset tiap siklus)',
        'Hingga 2 Brand Brain (Personal / Bisnis)',
        '1 Anggota Tim (Editor / Viewer)',
        '29 Layout Carousel & Story + Teleprompter HP',
        'Ekspor CSV, Markdown, JSON & Webhook Manual',
      ],
    },
    pro: {
      id: 'pro',
      name: 'Pro',
      audienceLabel: 'Untuk Praktisi, UMKM & Tim Marketing',
      badgeText: 'Paling Populer',
      monthlyPriceIdr: 349000,
      yearlyPriceIdr: 3490000,
      monthlyCreditLimit: 400,
      maxBrands: 5,
      maxTeamMembers: 3,
      mayarMonthlyUrl: '',
      mayarYearlyUrl: '',
      lynkMonthlyUrl: '',
      lynkYearlyUrl: '',
      webhookLevel: 'scheduled',
      highlights: [
        '400 Kredit AI / bulan & 5 Brand Brain aktif',
        '3 Anggota Tim kolaborasi real-time',
        'Auto-Publish IG + TikTok 24/7 (QStash)',
        'Bridge 1-Klik Ecosystem (Motion/CutFlow/BM)',
        'Closed-Loop KPI, Voiceover AI & B-Roll',
      ],
    },
    agency: {
      id: 'agency',
      name: 'Agensi',
      audienceLabel: 'Untuk Agensi & Konsultan Multi-Klien',
      monthlyPriceIdr: 799000,
      yearlyPriceIdr: 7990000,
      monthlyCreditLimit: 1200,
      maxBrands: 20,
      maxTeamMembers: 10,
      mayarMonthlyUrl: '',
      mayarYearlyUrl: '',
      lynkMonthlyUrl: '',
      lynkYearlyUrl: '',
      webhookLevel: 'dedicated',
      highlights: [
        '1.200 Kredit AI / bulan & 20 Brand Brain klien',
        '10 Anggota Tim & Portal Review Klien',
        'Dedicated Webhook per Klien + IG & TikTok',
        'Bulk Auto-Schedule & Transfer Lintas Brand',
        'Laporan Performa Klien Siap Cetak',
      ],
    },
  },
  whatsappNumber: '081335125277',
  whatsappTemplate:
    'Halo Admin Marketeam, saya ingin aktivasi paket {{PLAN}} ({{CYCLE}}) untuk akun Google: {{EMAIL}}. Berikut bukti pembayarannya.',
  announcementNote:
    'Semua paket mencakup 29 layout Carousel & Story HD, Teleprompter + Remote HP, dan ekspor data kapan saja.',
};

export interface AiCreditTierItem {
  label: string;
  cost: number;
  examples: string;
}

export const AI_CREDIT_WEIGHT_GUIDE: AiCreditTierItem[] = [
  {
    label: 'Tugas Ringan',
    cost: 1,
    examples: 'Caption IG, Ringkasan Editorial Facebook, Sub Judul Carousel, Optimasi Slide, Review Carousel QC, Audit Guardrail, Prompt Foto/Video',
  },
  {
    label: 'Tugas Menengah',
    cost: 2,
    examples: 'Radar Algoritma / Kompetitor / Audiens, Buat dari Berita/YouTube, Repurpose 4 Kanal, Ingest URL+Screenshot/Dokumen, Audit Poster Visual VP, Analisis Performa, B-Roll',
  },
  {
    label: 'Tugas Berat / Multi-Agen',
    cost: 3,
    examples: 'Full Campaign Brief, Kalender 30 Hari AI, Artikel SEO Panjang, Riset Google Mendalam Brand, Evaluasi Bulanan Brand, Voiceover Audio',
  },
];

export const AI_ENDPOINT_CREDIT_COSTS: Record<string, number> = {
  // Heavy (3 credits)
  '/api/orchestrator/brief': 3,
  '/api/agents/calendar': 3,
  '/api/agents/seo': 3,
  '/api/agents/text-to-audio': 3,
  '/api/agents/deep-brand-research': 3,
  '/api/agents/audit-brand-consistency': 3,

  // Medium (2 credits)
  '/api/agents/researcher': 2,
  '/api/agents/research/algorithm-radar': 2,
  '/api/agents/research/competitor-gap': 2,
  '/api/agents/research/audience-voice': 2,
  '/api/agents/copywriter': 2,
  '/api/agents/ads': 2,
  '/api/agents/news-to-content': 2,
  '/api/agents/youtube-to-content': 2,
  '/api/agents/repurpose': 2,
  '/api/agents/ingest-url': 2,
  '/api/agents/ingest-document': 2,
  '/api/agents/analyst': 2,
  '/api/agents/analyst-organic': 2,
  '/api/agents/insight-evaluator': 2,
  '/api/agents/insight-evaluator/providers': 0,
  '/api/agents/audit-poster-vp': 2,
  '/api/agents/broll-director': 2,
  '/api/agents/article-to-reels': 2,
  '/api/agents/seo-optimize-manual': 2,
  '/api/agents/visual-extract': 2,
  '/api/agents/character-dna': 2,

  // Light (1 credit)
  '/api/agents/instagram-caption': 1,
  '/api/agents/facebook-editorial-summary': 1,
  '/api/agents/threads-story': 1,
  '/api/agents/carousel-subtitles': 1,
  '/api/agents/carousel-slides': 1,
  '/api/agents/review-carousel-qc': 1,
  '/api/agents/guardrail': 1,
  '/api/agents/photo-prompts': 1,
  '/api/agents/photo-to-video-prompts': 1,
  '/api/agents/reels-lead-copy': 1,
  '/api/agents/recommend-drive-photos': 1,
  '/api/agents/visual-recommend': 1,
  '/api/agents/revise': 1,
  '/api/agents/organic-rehooks': 1,
  '/api/agents/ads-from-analysis': 1,
  '/api/agents/quick-daily-story': 1,
  '/api/agents/auto-match-slide-photos': 1,
};

export function getCreditCostForEndpoint(pathname: string): number {
  const clean = pathname.split('?')[0].replace(/\/+$/, '');
  if (clean in AI_ENDPOINT_CREDIT_COSTS) {
    return AI_ENDPOINT_CREDIT_COSTS[clean];
  }
  if (clean.startsWith('/api/orchestrator/')) return 3;
  if (clean.startsWith('/api/agents/')) return 1;
  return 0;
}

function buildFeatureMap(
  planId: SubscriptionPlanId,
  options?: { isSuperAdmin?: boolean; isLocked?: boolean }
): Record<SaasFeatureId, boolean> {
  return {
    manual_webhook: canAccessSaasFeature(planId, 'manual_webhook', options),
    auto_webhook_24_7: canAccessSaasFeature(planId, 'auto_webhook_24_7', options),
    tiktok_auto_publish: canAccessSaasFeature(planId, 'tiktok_auto_publish', options),
    voiceover_broll: canAccessSaasFeature(planId, 'voiceover_broll', options),
    ecosystem_bridge: canAccessSaasFeature(planId, 'ecosystem_bridge', options),
    closed_loop_kpi: canAccessSaasFeature(planId, 'closed_loop_kpi', options),
    dedicated_client_webhook: canAccessSaasFeature(planId, 'dedicated_client_webhook', options),
    bulk_operations: canAccessSaasFeature(planId, 'bulk_operations', options),
    client_report_print: canAccessSaasFeature(planId, 'client_report_print', options),
  };
}

export function evaluateSubscriptionAccess(
  subscription: UserSubscriptionRecord | null,
  isSuperAdmin: boolean,
  nowMs = Date.now()
): SubscriptionAccessEvaluation {
  if (isSuperAdmin) {
    return {
      isSuperAdmin: true,
      canEdit: true,
      canRunAi: true,
      canExport: true,
      isLocked: false,
      lockReason: 'none',
      lockTitle: '',
      lockDescription: '',
      planId: 'agency',
      planLabel: 'Super Admin',
      monthlyCreditLimit: 999999,
      creditsUsed: subscription?.creditsUsed ?? 0,
      remainingCredits: 999999,
      maxBrands: 999,
      maxTeamMembers: 999,
      daysRemaining: 9999,
      expiresAtIso: '',
      isLowCredit: false,
      isExpiringSoon: false,
      allowsManualWebhook: true,
      allowsAutoWebhook: true,
      features: buildFeatureMap('agency', { isSuperAdmin: true }),
    };
  }

  if (!subscription) {
    return {
      isSuperAdmin: false,
      canEdit: true,
      canRunAi: false,
      canExport: true,
      isLocked: false,
      lockReason: 'unauthenticated',
      lockTitle: 'Masuk dengan Google untuk Mengaktifkan Trial Gratis',
      lockDescription:
        'Login akun Google untuk mendapatkan Trial Gratis 7 hari (10 Kredit AI) dan sinkronisasi Cloud otomatis.',
      planId: 'trial',
      planLabel: 'Belum Login',
      monthlyCreditLimit: TRIAL_CREDIT_LIMIT,
      creditsUsed: 0,
      remainingCredits: TRIAL_CREDIT_LIMIT,
      maxBrands: TRIAL_MAX_BRANDS,
      maxTeamMembers: TRIAL_MAX_TEAM_MEMBERS,
      daysRemaining: TRIAL_DURATION_DAYS,
      expiresAtIso: '',
      isLowCredit: false,
      isExpiringSoon: false,
      allowsManualWebhook: false,
      allowsAutoWebhook: false,
      features: buildFeatureMap('trial', { isLocked: true }),
    };
  }

  const expiresMs = Date.parse(subscription.expiresAt);
  const hasValidExpiry = Number.isFinite(expiresMs);
  const diffMs = hasValidExpiry ? expiresMs - nowMs : 0;
  const daysRemaining = hasValidExpiry ? Math.max(0, Math.ceil(diffMs / 86_400_000)) : 0;
  const isExpired = !hasValidExpiry || nowMs >= expiresMs;
  const monthlyCreditLimit = Math.max(0, Math.floor(subscription.monthlyCreditLimit));
  const creditsUsed = Math.max(0, Math.floor(subscription.creditsUsed));
  const remainingCredits = Math.max(0, monthlyCreditLimit - creditsUsed);
  const isQuotaExhausted = remainingCredits <= 0;
  const planLabel = getPlanDisplayName(subscription.planId);

  let lockReason: SubscriptionLockReason = 'none';
  let lockTitle = '';
  let lockDescription = '';

  if (subscription.status === 'suspended') {
    lockReason = 'suspended';
    lockTitle = 'Akses Akun Sedang Ditangguhkan — Mode Baca & Ekspor';
    lockDescription =
      'Seluruh data konten dan Brand Brain Anda tetap aman untuk dilihat serta diekspor (CSV, Markdown, JSON). Hubungi Admin untuk mengaktifkan kembali akses edit & AI.';
  } else if (isExpired) {
    lockReason = subscription.planId === 'trial' ? 'trial_expired' : 'subscription_expired';
    lockTitle =
      subscription.planId === 'trial'
        ? 'Masa Trial Gratis 7 Hari Berakhir — Mode Baca & Ekspor Aktif'
        : `Masa Aktif Paket ${planLabel} Berakhir — Mode Baca & Ekspor Aktif`;
    lockDescription =
      'Anda tetap dapat melihat seluruh konten, menyalin naskah, dan mengekspor data (CSV / Markdown / JSON). Upgrade atau perpanjang paket untuk membuka kembali fitur edit, jadwal, dan AI.';
  } else if (isQuotaExhausted) {
    lockReason = 'quota_exhausted';
    lockTitle = `Kuota Kredit AI Habis (${creditsUsed}/${monthlyCreditLimit}) — Mode Baca & Ekspor Aktif`;
    lockDescription =
      'Seluruh fitur edit, penjadwalan, webhook, dan generate AI dikunci sementara hingga paket di-upgrade atau kuota diisi ulang. Anda tetap bebas membaca dan mengekspor seluruh data Anda.';
  }

  const isLocked = lockReason !== 'none';
  const lowCreditThreshold = Math.max(2, Math.ceil(monthlyCreditLimit * 0.2));
  const isLowCredit = !isLocked && remainingCredits <= lowCreditThreshold;
  const isExpiringSoon = !isLocked && daysRemaining <= 3;

  return {
    isSuperAdmin: false,
    canEdit: !isLocked,
    canRunAi: !isLocked,
    canExport: true,
    isLocked,
    lockReason,
    lockTitle,
    lockDescription,
    planId: subscription.planId,
    planLabel,
    monthlyCreditLimit,
    creditsUsed,
    remainingCredits,
    maxBrands: subscription.maxBrands,
    maxTeamMembers: subscription.maxTeamMembers,
    daysRemaining,
    expiresAtIso: subscription.expiresAt,
    isLowCredit,
    isExpiringSoon,
    allowsManualWebhook: canAccessSaasFeature(subscription.planId, 'manual_webhook', { isLocked }),
    allowsAutoWebhook: canAccessSaasFeature(subscription.planId, 'auto_webhook_24_7', { isLocked }),
    features: buildFeatureMap(subscription.planId, { isLocked }),
  };
}

export function formatIdr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function formatShortIdDate(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function sanitizeCheckoutUrl(url?: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildWhatsAppUpgradeUrl(params: {
  whatsappNumber: string;
  template: string;
  planName: string;
  cycleLabel: string;
  userEmail: string;
}): string {
  const digits = params.whatsappNumber.replace(/[^\d]/g, '');
  if (!digits) return '';
  const normalizedPhone = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const message = (params.template || DEFAULT_SAAS_BILLING_CONFIG.whatsappTemplate)
    .replace(/\{\{PLAN\}\}/g, params.planName)
    .replace(/\{\{CYCLE\}\}/g, params.cycleLabel)
    .replace(/\{\{EMAIL\}\}/g, params.userEmail || '(belum login)');
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export interface SaasInfraLinksConfig {
  firestoreDataUrl: string;
  firestoreRulesUrl: string;
  vercelUrl: string;
  githubUrl: string;
  customNote: string;
}

export const DEFAULT_SAAS_INFRA_LINKS: SaasInfraLinksConfig = {
  firestoreDataUrl: '',
  firestoreRulesUrl: '',
  vercelUrl: '',
  githubUrl: '',
  customNote: '',
};

export function sanitizeHttpsInfraUrl(url?: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

