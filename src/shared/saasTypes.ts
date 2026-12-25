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
        'Semua 7 Gaya Carousel & Remote Teleprompter',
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
        '400 Kredit AI / bulan untuk produksi intensif',
        'Hingga 5 Brand Brain aktif',
        '3 Anggota Tim kolaborasi real-time',
        'Auto-Publish Webhook Terjadwal (Make / Zapier / n8n)',
        'Audio Voiceover AI & B-Roll Director penuh',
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
        '1.200 Kredit AI / bulan kapasitas multi-klien',
        'Hingga 20 Brand Brain klien terpisah',
        '10 Anggota Tim & Portal Review Klien',
        'Dedicated Webhook per Klien + Auto-Publish',
        'Prioritas aktivasi & top-up kredit tambahan',
      ],
    },
  },
  whatsappNumber: '',
  whatsappTemplate:
    'Halo Admin Marketeam, saya ingin aktivasi paket {{PLAN}} ({{CYCLE}}) untuk akun Google: {{EMAIL}}. Berikut bukti pembayarannya.',
  announcementNote:
    'Semua paket mencakup akses penuh ke 7 gaya foto carousel editorial, Teleprompter + Remote HP, dan ekspor data kapan saja.',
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
    allowsManualWebhook: !isLocked && subscription.planId !== 'trial',
    allowsAutoWebhook:
      !isLocked && (subscription.planId === 'pro' || subscription.planId === 'agency'),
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
  firestoreDataUrl:
    'https://console.firebase.google.com/project/gen-lang-client-0736726611/firestore/databases/ai-studio-marketeamai-1be40967-116a-4e62-8fe4-775ff1cdaeb3/data',
  firestoreRulesUrl:
    'https://console.firebase.google.com/project/gen-lang-client-0736726611/firestore/databases/ai-studio-marketeamai-1be40967-116a-4e62-8fe4-775ff1cdaeb3/rules',
  vercelUrl: 'https://vercel.com/obeetools/obeemarketeam.ai',
  githubUrl: 'https://github.com/obeeTOOLS/obeemarketeam.ai',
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

