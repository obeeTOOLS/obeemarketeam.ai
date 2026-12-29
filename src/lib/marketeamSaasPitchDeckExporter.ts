import PptxGenJS from 'pptxgenjs';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  formatIdr,
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  type PaidPlanId,
  type SaasBillingConfig,
} from '../shared/saasTypes';
import { getWibTodayYmd } from '../shared/marketingTypes';
import { buildMarketeamSaasPitchDeckPdfDoc } from '../shared/marketeamSaasPitchDeckPdf';
import { generateMarketeamLogoDataUrl } from './marketeamStarterKit';
import { subscribeSaasBillingConfig } from './subscriptionSync';

const TOTAL_SLIDES = 15;
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

const PAL = {
  navy: '162A47',
  navyMid: '1F3A60',
  navySoft: '2A4B78',
  cream: 'FAF6F0',
  creamDeep: 'F2EAE0',
  white: 'FFFFFF',
  orange: 'E87D1E',
  orangeBg: 'FFF4E8',
  teal: '1A7A62',
  tealBg: 'EBF7F3',
  coral: 'DF5B42',
  coralBg: 'FEF2F0',
  ink: '162A47',
  body: '334155',
  muted: '64748B',
  border: 'DFD7CA',
  darkBorder: '35537A',
  onDark: 'FFFFFF',
  onDarkMuted: 'CBD5E1',
} as const;

interface PitchDeckOptions {
  billingConfig?: SaasBillingConfig | null;
  appUrl?: string;
}

interface NormalizedPitchData {
  year: string;
  dateLabel: string;
  appUrl: string;
  whatsappDisplay: string;
  announcementNote: string;
  logoDataUrl?: string;
  plans: Array<{
    id: PaidPlanId;
    name: string;
    audienceLabel: string;
    badgeText?: string;
    monthlyPrice: string;
    yearlyPrice: string;
    monthlyRaw: number;
    yearlyRaw: number;
    yearlySaveLabel: string;
    monthlyCreditLimit: number;
    maxBrands: number;
    maxTeamMembers: number;
    webhookLabel: string;
    highlights: string[];
  }>;
  starterMonthlyPrice: string;
  proMonthlyPrice: string;
  agencyMonthlyPrice: string;
  savingsPctRange: string;
}

function cleanPdfText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u00B7/g, ' | ')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2713|\u2714/g, '[v]')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b];
}

function formatWhatsappDisplay(raw: string): string {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return 'WhatsApp Admin Resmi MARKETEAM (via aplikasi)';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  if (normalized.startsWith('62') && normalized.length >= 10) {
    const rest = normalized.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  return `+${normalized}`;
}

function resolveWebhookLabel(level: 'manual' | 'scheduled' | 'dedicated'): string {
  if (level === 'dedicated') return 'Auto-Publish 24/7 + Routing Multi-Klien';
  if (level === 'scheduled') return 'Auto-Publish 24/7 Terjadwal (QStash + Make)';
  return 'Webhook Manual (Make / Zapier / n8n)';
}

async function resolveLiveBillingConfig(
  provided?: SaasBillingConfig | null
): Promise<SaasBillingConfig> {
  if (provided?.plans?.starter && provided?.plans?.pro && provided?.plans?.agency) {
    return provided;
  }
  return new Promise<SaasBillingConfig>((resolve) => {
    let settled = false;
    let unsubscribe: (() => void) | null = null;
    const finish = (cfg: SaasBillingConfig) => {
      if (settled) return;
      settled = true;
      try {
        unsubscribe?.();
      } catch {
        // ignore unsubscribe errors
      }
      resolve(cfg);
    };
    const timer = setTimeout(() => finish(DEFAULT_SAAS_BILLING_CONFIG), 2000);
    try {
      unsubscribe = subscribeSaasBillingConfig((cfg) => {
        clearTimeout(timer);
        finish(cfg);
      });
    } catch {
      clearTimeout(timer);
      finish(DEFAULT_SAAS_BILLING_CONFIG);
    }
  });
}

async function buildPitchData(options?: PitchDeckOptions): Promise<NormalizedPitchData> {
  const billing = await resolveLiveBillingConfig(options?.billingConfig);
  const today = getWibTodayYmd();
  const year = today.slice(0, 4) || String(new Date().getFullYear());
  const logoDataUrl = generateMarketeamLogoDataUrl();

  const order: PaidPlanId[] = ['starter', 'pro', 'agency'];
  const plans = order.map((id) => {
    const p = billing.plans[id] ?? DEFAULT_SAAS_BILLING_CONFIG.plans[id];
    const yearlyEquivalent = p.monthlyPriceIdr * 12;
    const saved = Math.max(0, yearlyEquivalent - p.yearlyPriceIdr);
    const savedPct =
      yearlyEquivalent > 0 ? Math.round((saved / yearlyEquivalent) * 100) : 0;
    return {
      id,
      name: p.name,
      audienceLabel: p.audienceLabel,
      badgeText: p.badgeText,
      monthlyPrice: formatIdr(p.monthlyPriceIdr),
      yearlyPrice: formatIdr(p.yearlyPriceIdr),
      monthlyRaw: p.monthlyPriceIdr,
      yearlyRaw: p.yearlyPriceIdr,
      yearlySaveLabel:
        saved > 0 ? `Hemat ${formatIdr(saved)} (~${savedPct}%)` : 'Tagihan Tahunan',
      monthlyCreditLimit: p.monthlyCreditLimit,
      maxBrands: p.maxBrands,
      maxTeamMembers: p.maxTeamMembers,
      webhookLabel: resolveWebhookLabel(p.webhookLevel),
      highlights: (p.highlights && p.highlights.length > 0
        ? p.highlights
        : DEFAULT_SAAS_BILLING_CONFIG.plans[id].highlights
      ).slice(0, 5),
    };
  });

  const starter = plans[0];
  const pro = plans[1];
  const agency = plans[2];
  const baselineToolsMonthly = 2500000;
  const saveVsToolsPct = Math.max(
    55,
    Math.min(92, Math.round(((baselineToolsMonthly - pro.monthlyRaw) / baselineToolsMonthly) * 100))
  );

  return {
    year,
    dateLabel: today,
    appUrl: (options?.appUrl || 'https://obeemarketeamai.vercel.app').replace(/\/+$/, ''),
    whatsappDisplay: formatWhatsappDisplay(billing.whatsappNumber),
    announcementNote: (billing.announcementNote || '').trim(),
    logoDataUrl,
    plans,
    starterMonthlyPrice: starter.monthlyPrice,
    proMonthlyPrice: pro.monthlyPrice,
    agencyMonthlyPrice: agency.monthlyPrice,
    savingsPctRange: `${Math.max(50, saveVsToolsPct - 10)}%–${saveVsToolsPct}%`,
  };
}

// Shared editorial content so PPTX and PDF stay 100% consistent
const PAIN_POINTS = [
  {
    tag: '01 · LEMAH DI MARK',
    title: 'Identitas Brand Tidak Konsisten',
    desc: 'Warna, gaya bahasa, dan pesan berubah-ubah di setiap postingan sehingga audiens gagal mengenali ciri khas bisnis Anda.',
    impact: 'Sulit diingat & kalah percaya dari kompetitor.',
  },
  {
    tag: '02 · LEMAH DI MARKET',
    title: 'Rajin Posting Tapi Sepi Leads',
    desc: 'Konten dibuat asal tebak tanpa riset audiens, Voice of Customer, atau struktur konversi yang menjawab keberatan pembeli.',
    impact: 'Banyak tenaga habis, dampak penjualan minim.',
  },
  {
    tag: '03 · LEMAH DI TEAM',
    title: 'Tercecer di 6–8 Aplikasi & Burnout',
    desc: 'Riset, caption, desain carousel, teleprompter, dan jadwal tersebar di banyak tools terpisah dan sulit didelegasikan ke tim.',
    impact: 'Ritme konten sering bolong di minggu ke-2.',
  },
  {
    tag: '04 · PASCA PELATIHAN / AGENSI',
    title: 'Paham Teori Tapi Macet Eksekusi',
    desc: 'UMKM alumni kelas & tim agensi kewalahan menjaga standar kualitas saat mengelola banyak konten dan multi-brand setiap pekan.',
    impact: 'Kualitas menurun & klien tidak bertahan lama.',
  },
];

const DNA_PILLARS = [
  {
    num: '01',
    code: 'MARK',
    subtitle: 'Identitas & Jejak Brand',
    accent: PAL.orange,
    desc: 'Mengunci jati diri bisnis sebelum mulai membuat konten agar setiap aset selalu selaras dan profesional.',
    bullets: [
      'Brand Brain Multi-Brand (Mode Bisnis & Personal Brand)',
      'Ekstrak DNA otomatis dari Website URL & PDF Brandbook',
      'Value Proposition Architect & Karakter Visual (Logo, Warna, Font)',
      'Ekspor otomatis Pitch Deck 12 Slide & Brand Playbook A4',
    ],
  },
  {
    num: '02',
    code: 'MARKET',
    subtitle: 'Riset Pasar, Strategi & Konversi',
    accent: PAL.teal,
    desc: 'Mengubah keunggulan brand menjadi pesan tajam yang relevan dengan masalah nyata audiens Indonesia.',
    bullets: [
      'Riset Pasar, Celah Kompetitor & Voice of Customer nyata',
      'Radar Algoritma lintas platform (IG, TikTok, Threads, YouTube)',
      'Campaign Orchestrator 1-Klik (Brief, Organik, Ads & Kalender)',
      'SEO Studio, Video Script, Article-to-Reels & Repurpose Kanal',
    ],
  },
  {
    num: '03',
    code: 'TEAM',
    subtitle: 'Eksekusi Terjadwal & Kolaborasi',
    accent: PAL.navy,
    desc: 'Hadir layaknya tim pemasaran lengkap bagi solopreneur sekaligus pusat kendali rapi bagi agensi multi-klien.',
    bullets: [
      'Visual & Carousel Studio HD (7 gaya + AI Auto-Match Drive)',
      'Content Queue, Fokus Hari Ini, Mobile Handoff QR & Teleprompter HP',
      'Cloud Auto-Publish 24/7 via Upstash QStash + Make.com',
      'Shared Workspace Real-Time (Owner · Editor · Viewer per Brand)',
    ],
  },
];

const MODULES_PART_1 = [
  {
    num: '01',
    name: 'Brand Brain & Visual DNA',
    summary: 'Pusat memori identitas multi-brand (Bisnis & Personal): USP, audiens, tone of voice, palet warna, font, logo, knowledge base & Pitch Deck otomatis.',
    output: 'Konsistensi 100% di seluruh modul',
  },
  {
    num: '02',
    name: 'Value Proposition Architect',
    summary: 'Memetakan nilai rasional (cost-per-use), 4 Biaya Kotler, bukti fisik, dan strategi diferensiasi anti-brosur untuk tiap segmen pembeli.',
    output: 'Pesan jualan lebih meyakinkan',
  },
  {
    num: '03',
    name: 'Riset Pasar & Radar Algoritma',
    summary: 'Menggali Voice of Customer asli (1-klik jadi Hook → Queue), analisis celah kompetitor, matriks keberatan pembeli & tren algoritma terbaru.',
    output: 'Konten berbasis data pasar',
  },
  {
    num: '04',
    name: 'Campaign Orchestrator (1-Klik)',
    summary: 'Satu perintah menghasilkan paket kampanye lengkap: Brief strategis, sudut pandang konten, materi organik, naskah iklan & kalender tayang.',
    output: 'Hemat 5+ jam riset & drafting',
  },
  {
    num: '05',
    name: 'SEO & Video Script Studio',
    summary: 'Artikel blog SEO siap ekspor PDF/HTML, naskah YouTube & Reels/TikTok, pengubah artikel ke Reels, hingga berita/YouTube ke antrean konten.',
    output: 'Aset jangka panjang & video viral',
  },
];

const MODULES_PART_2 = [
  {
    num: '06',
    name: 'Visual & Carousel Studio (Canvas HD)',
    summary: '7 gaya desain siap tayang (Carousel 4:5, Poster 1:1, Cover & Story 9:16), AI Auto-Match foto dari Google Drive, serta Review QC Visual otomatis.',
    output: 'Desain on-brand tanpa ribet',
  },
  {
    num: '07',
    name: 'Content Queue, Kalender & Fokus Hari Ini',
    summary: 'Antrean terpadu multi-brand dengan jadwal WIB, kalender editorial bulanan, Threads Studio, Video Reels Studio, Mobile Handoff QR & Repurpose.',
    output: 'Ritme posting harian terjaga',
  },
  {
    num: '08',
    name: 'Teleprompter + Remote HP & Voiceover AI',
    summary: 'Baca naskah video mulus di layar dengan kendali kecepatan dari HP (QR Sync), dilengkapi B-Roll Director dan generator Audio Voiceover AI.',
    output: 'Rekam video 3x lebih cepat',
  },
  {
    num: '09',
    name: 'Campaign Analyst, Guardrail & Mode Tim',
    summary: 'Evaluasi performa iklan & organik (CSV/Screenshot), audit Guardrail klaim/BPOM, serta kolaborasi tim & asisten real-time dengan izin per brand.',
    output: 'Kontrol kualitas & delegasi aman',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    time: 'Setup 1x',
    title: 'Kunci Brand Brain',
    desc: 'Masukkan URL web / PDF brand atau isi DNA identitas sekali saja.',
  },
  {
    step: '02',
    time: '2 Menit',
    title: 'Riset & Kampanye',
    desc: 'Gali Voice of Customer & lahirkan ide konten + caption siap pakai.',
  },
  {
    step: '03',
    time: '5 Menit',
    title: 'Visual & Carousel',
    desc: 'Render poster/carousel 4:5 otomatis + pasangkan foto Google Drive.',
  },
  {
    step: '04',
    time: '3 Menit',
    title: 'QC & Approval Tim',
    desc: 'Cek Guardrail BPOM/klaim, polish caption & setujui bersama tim.',
  },
  {
    step: '05',
    time: '1 Menit',
    title: 'Tayang 24/7 / QR HP',
    desc: 'Jadwalkan Auto-Publish QStash/Make atau kirim ke HP via QR Handoff.',
  },
];

const LOCAL_ADVANTAGES = [
  {
    num: '01',
    title: 'Standar Waktu WIB & Ritme Lokal',
    desc: 'Penjadwalan konten, Fokus Hari Ini, dan pengingat tayang dikalibrasi penuh ke waktu Indonesia (WIB) mengikuti jam prime-time audiens lokal.',
  },
  {
    num: '02',
    title: 'Guardrail BPOM, Halal & Etika Klaim',
    desc: 'Audit otomatis mencegah klaim medis/overclaim pada produk F&B, skincare, kesehatan, dan jasa agar aman dari banned iklan & pelanggaran regulasi.',
  },
  {
    num: '03',
    title: 'Bahasa Indonesia Natural Anti-Klise',
    desc: 'Naskah diracik sesuai gaya bicara audiens Nusantara — menghindari kalimat terjemahan kaku atau klise brosur yang membosankan.',
  },
  {
    num: '04',
    title: 'Pembayaran Lokal Mayar & Lynk.id',
    desc: 'Dukungan transaksi lokal (QRIS, VA, e-Wallet) via Mayar & Lynk.id ditambah konfirmasi WhatsApp — tanpa wajib kartu kredit dolar.',
  },
  {
    num: '05',
    title: 'Mobile-First: QR Handoff & Remote HP',
    desc: 'Kirim paket gambar + caption langsung ke HP admin lewat QR Code untuk posting organik, serta kontrol Teleprompter langsung dari smartphone.',
  },
  {
    num: '06',
    title: 'Multi-Kanal Favorit Pasar Indonesia',
    desc: 'Optimal untuk Instagram (Reels, Carousel 4:5, Story 9:16), TikTok, Threads, Facebook, WhatsApp Marketing, hingga Artikel SEO lokal.',
  },
];

const AUTOMATION_PILLARS = [
  {
    badge: 'ASET VISUAL',
    title: 'Google Drive Media Vault + AI Auto-Match',
    accent: PAL.teal,
    points: [
      'Hubungkan folder foto produk/brand di Google Drive langsung per Brand Brain.',
      'AI membaca konteks tiap slide carousel lalu memilih & memasangkan foto paling relevan otomatis.',
      'Foto tetap aman di Google Drive milik klien tanpa perlu unggah berulang-ulang.',
    ],
  },
  {
    badge: 'PENJADWALAN 24/7',
    title: 'Upstash QStash Cloud Scheduler',
    accent: PAL.orange,
    points: [
      'Jadwalkan posting hingga beberapa hari ke depan langsung di server Cloud 24/7.',
      'Tetap tayang tepat waktu (WIB) walau laptop dimatikan & browser ditutup.',
      'Dilengkapi pantauan status jadwal, pembatalan 1-klik, dan fitur Recovery Cloud.',
    ],
  },
  {
    badge: 'DISTRIBUSI OTOMATIS',
    title: 'Make.com · n8n · Zapier Multi-Client Routing',
    accent: PAL.navy,
    points: [
      'Payload JSON siap pakai (gambar, carousel URLs, video Reels, caption IG & TikTok, tag/kolaborator).',
      'Satu workspace agensi bisa mengarahkan Webhook berbeda otomatis untuk setiap brand klien.',
      'Tersedia Blueprint skenario Make.com siap impor untuk percepat setup operasional.',
    ],
  },
];

const ECOSYSTEM_APPS = [
  {
    role: '01 · HULU BISNIS & LEAD MAGNET',
    name: 'obee Business Machine',
    accent: PAL.orange,
    desc: 'Validasi ide produk, struktur penawaran & Micro-Tool Lead Magnet. Terhubung 2 arah: impor strategi ke MARKETEAM atau ubah konten Queue jadi Micro-Tool 1-klik.',
  },
  {
    role: '02 · PUSAT OTAK & KOMANDO HARIAN',
    name: 'MARKETEAM (Core Hub)',
    accent: PAL.navy,
    desc: 'Brand Brain, Riset Pasar, Campaign Orchestrator, SEO, Visual/Carousel Studio, Content Queue, QC Guardrail, Kolaborasi Tim & Auto-Publish 24/7.',
  },
  {
    role: '03 · STUDIO VIDEO KINETIK',
    name: 'KineticFlow',
    accent: PAL.teal,
    desc: 'Kirim naskah pendek & hook dari Content Queue 1-klik untuk diolah menjadi video tipografi kinetik yang memikat perhatian di 3 detik pertama.',
  },
  {
    role: '04 · STUDIO MOTION GRAPHIC',
    name: 'obeeMotion',
    accent: PAL.teal,
    desc: 'Ubah konsep visual dan script dari MARKETEAM menjadi video animasi & motion graphic profesional tanpa menulis ulang brief.',
  },
  {
    role: '05 · STUDIO KLIP VIDEO PENDEK',
    name: 'CutFlow',
    accent: PAL.teal,
    desc: 'Bawa struktur adegan & naskah Reels/TikTok langsung ke CutFlow untuk perakitan dan pemotongan klip video pendek siap tayang.',
  },
];

const USE_CASES = [
  {
    tag: 'SEGMEN 01 · SOLOPRENEUR & UMKM',
    title: 'Produksi Setara Tim 3 Orang',
    accent: PAL.orange,
    metrics: 'Hemat 10–15 jam kerja / minggu',
    points: [
      'Pemilik bisnis tidak lagi bingung mau posting apa setiap pagi berkat Kalender 30 Hari & Fokus Hari Ini.',
      'Semua poster & carousel 4:5 otomatis mengikuti warna dan logo brand sendiri.',
      'Tinggal scan QR ke HP untuk posting organik atau aktifkan Auto-Publish saat sibuk melayani pembeli.',
    ],
  },
  {
    tag: 'SEGMEN 02 · AGENSI & KONSULTAN',
    title: 'Kelola 20+ Klien Tanpa Kacau',
    accent: PAL.navy,
    metrics: 'Skala kapasitas klien hingga 3x lipat',
    points: [
      'Pisahkan memori strategi, folder Google Drive, dan jalur Make.com untuk setiap brand klien.',
      'Delegasikan tugas ke Editor/Asisten dengan izin per brand dan alur Review QC terpusat.',
      'Kirim Brand Deck 12 Slide & Laporan Evaluasi Kampanye yang meningkatkan retensi klien.',
    ],
  },
  {
    tag: 'SEGMEN 03 · AKADEMI, DINAS & CSR',
    title: 'Pelatihan Berdampak Nyata Pasca Kelas',
    accent: PAL.teal,
    metrics: 'Sinergi Show, Don\'t Sell + obee Academy',
    points: [
      'Peserta workshop tidak berhenti di slide teori — langsung praktik menyusun Brand Brain & antrean konten bisnisnya sendiri.',
      'Menjadi nilai pembeda kuat pada proposal pelatihan UMKM, kampus, koperasi, dan program inkubasi CSR.',
      'Progres adopsi binaan lebih rapi dan mudah dievaluasi pasca pelatihan.',
    ],
  },
];

const SECURITY_PILLARS = [
  {
    title: 'Isolasi Data Multi-Tenant di Google Cloud',
    desc: 'Setiap workspace, Brand Brain, dan Content Queue terpisah ketat per akun & anggota tim di atas infrastruktur Firebase Firestore.',
  },
  {
    title: 'Hak Akses Berbasis Peran (RBAC)',
    desc: 'Owner dapat mengundang Editor atau Viewer dengan pembatasan akses brand tertentu — aman saat bekerja bersama freelancer atau klien.',
  },
  {
    title: 'Autentikasi Resmi & Proses AI Terkelola',
    desc: 'Login menggunakan akun Google terverifikasi, komunikasi terenkripsi HTTPS, dan seluruh token otomasi tersimpan aman di sisi server.',
  },
  {
    title: 'Reliabilitas Cloud & Mode Aplikasi (PWA)',
    desc: 'Sinkronisasi lintas perangkat (Laptop & HP), pemulihan jadwal QStash jika koneksi terputus, dan dapat dipasang langsung layaknya aplikasi native.',
  },
];

const PARTNERSHIP_TRACKS = [
  {
    track: 'JALUR 01 · B2C & ALUMNI',
    title: 'Langganan Mandiri & Bundling Kelas',
    accent: PAL.orange,
    ideal: 'UMKM, Kreator, Freelancer & Alumni Workshop',
    bullets: [
      'Mulai gratis dengan Trial 7 Hari tanpa kartu kredit.',
      'Upgrade instan Starter / Pro via Mayar, Lynk.id, atau WhatsApp.',
      'Tersedia bundling spesial Kelas Strategi + Akses MARKETEAM.',
    ],
  },
  {
    track: 'JALUR 02 · AGENSI & TIM KREATIF',
    title: 'Paket Agensi & Setup Otomasi',
    accent: PAL.navy,
    ideal: 'Social Media Agency, Konsultan & Tim In-House',
    bullets: [
      'Kapasitas hingga 20 Brand Brain & 10 kursi kolaborasi tim.',
      'Pendampingan onboarding alur Brand Brain, Google Drive & Make.com.',
      'Dukungan top-up kredit fleksibel saat volume kampanye melonjak.',
    ],
  },
  {
    track: 'JALUR 03 · B2B, CSR, DINAS & KAMPUS',
    title: 'Lisensi Kolektif & Program Inkubasi',
    accent: PAL.teal,
    ideal: 'Program Binaan UMKM, Korporasi, Kampus & Komunitas',
    bullets: [
      'Paket lisensi massal (25–500+ akun) dengan harga khusus institusi.',
      'Bisa dipadukan dengan kurikulum & workshop praktik obee Academy.',
      'Pendampingan implementasi agar UMKM binaan benar-benar rutin tayang.',
    ],
  },
];

// ============================================================================
// EXPORTER 1: EDITABLE 16:9 POWERPOINT (.PPTX) — 15 Executive Slides
// ============================================================================
export async function exportMarketeamSaasPitchDeckPptx(
  options?: PitchDeckOptions
): Promise<string> {
  const data = await buildPitchData(options);
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = 'MARKETEAM · obeecreatives';
  pptx.company = 'MARKETEAM';
  pptx.title = `MARKETEAM SaaS Commercial Pitch Deck (${data.year})`;
  pptx.subject = 'Marketing Operating System untuk UMKM, Kreator, Tim & Agensi Indonesia';

  const FONT_HEAD = 'Calibri';
  const FONT_BODY = 'Calibri';

  function addChrome(
    slide: PptxGenJS.Slide,
    pageNum: number,
    kicker: string,
    title: string,
    subtitle?: string,
    isDark = false
  ) {
    slide.background = { color: isDark ? PAL.navy : PAL.cream };

    // Top orange signature accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: SLIDE_W,
      h: 0.08,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });

    // Kicker
    slide.addText(kicker.toUpperCase(), {
      x: 0.6,
      y: 0.26,
      w: 10.5,
      h: 0.24,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: isDark ? PAL.orange : PAL.teal,
      charSpacing: 1.4,
    });

    // Slide title
    slide.addText(title, {
      x: 0.6,
      y: 0.52,
      w: 11.4,
      h: 0.52,
      fontFace: FONT_HEAD,
      fontSize: 24,
      bold: true,
      color: isDark ? PAL.onDark : PAL.ink,
      valign: 'top',
    });

    if (subtitle) {
      slide.addText(subtitle, {
        x: 0.6,
        y: 1.04,
        w: 12.1,
        h: 0.34,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: isDark ? PAL.onDarkMuted : PAL.muted,
        valign: 'top',
      });
    }

    // Subtle header rule
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: subtitle ? 1.44 : 1.16,
      w: 12.13,
      h: 0.016,
      fill: { color: isDark ? PAL.darkBorder : PAL.border },
      line: { type: 'none' },
    });

    // Footer bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 7.02,
      w: 12.13,
      h: 0.012,
      fill: { color: isDark ? PAL.darkBorder : PAL.border },
      line: { type: 'none' },
    });
    slide.addText(`MARKETEAM SaaS Commercial Pitch Deck  ·  Your Mark. Your Market. Your Team.`, {
      x: 0.6,
      y: 7.08,
      w: 9.2,
      h: 0.28,
      fontFace: FONT_BODY,
      fontSize: 9,
      color: isDark ? PAL.onDarkMuted : PAL.muted,
    });
    slide.addText(`${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`, {
      x: 11.2,
      y: 7.08,
      w: 1.53,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: isDark ? PAL.orange : PAL.navy,
      align: 'right',
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 01 — COVER HERO (Dark Navy)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    s.background = { color: PAL.navy };

    // Left vertical orange accent strip
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 0.2,
      h: SLIDE_H,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });

    // Right geometric decorative column
    s.addShape(pptx.ShapeType.rect, {
      x: 9.25,
      y: 0,
      w: 4.083,
      h: SLIDE_H,
      fill: { color: PAL.navyMid },
      line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 9.25,
      y: 0,
      w: 0.04,
      h: SLIDE_H,
      fill: { color: PAL.teal },
      line: { type: 'none' },
    });

    // Logo badge on right panel
    if (data.logoDataUrl) {
      s.addImage({
        data: data.logoDataUrl,
        x: 10.22,
        y: 0.95,
        w: 2.15,
        h: 2.15,
      });
    }

    // 4 Executive Proof Metrics stacked in right panel
    const heroStats = [
      { val: '9 Modul Inti', label: 'Dari Brand Brain hingga Auto-Publish' },
      { val: '40+ Alur AI', label: 'Khusus konteks pasar & bahasa Indonesia' },
      { val: '5 Aplikasi', label: 'Terhubung 1-klik dalam obee Ecosystem' },
      { val: '24/7 Cloud', label: 'Penjadwalan QStash + Make.com + Drive' },
    ];
    heroStats.forEach((st, idx) => {
      const y = 3.45 + idx * 0.86;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 9.6,
        y,
        w: 3.35,
        h: 0.72,
        rectRadius: 0.08,
        fill: { color: PAL.navy },
        line: { color: PAL.darkBorder, width: 1 },
      });
      s.addText(st.val, {
        x: 9.78,
        y: y + 0.08,
        w: 3.0,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: idx % 2 === 0 ? PAL.orange : '5EEAD4',
      });
      s.addText(st.label, {
        x: 9.78,
        y: y + 0.37,
        w: 3.0,
        h: 0.26,
        fontFace: FONT_BODY,
        fontSize: 9.5,
        color: PAL.onDarkMuted,
      });
    });

    // Left hero copy
    s.addText(`COMMERCIAL SAAS PITCH DECK  ·  ${data.year}`, {
      x: 0.75,
      y: 0.75,
      w: 7.8,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: PAL.orange,
      charSpacing: 1.8,
    });

    s.addText('MARKETEAM', {
      x: 0.75,
      y: 1.28,
      w: 8.1,
      h: 0.92,
      fontFace: FONT_HEAD,
      fontSize: 50,
      bold: true,
      color: PAL.onDark,
    });

    s.addText('Your Mark. Your Market. Your Team.', {
      x: 0.75,
      y: 2.22,
      w: 8.1,
      h: 0.45,
      fontFace: FONT_HEAD,
      fontSize: 19,
      bold: true,
      color: '5EEAD4',
    });

    s.addShape(pptx.ShapeType.rect, {
      x: 0.75,
      y: 2.82,
      w: 2.1,
      h: 0.06,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });

    s.addText(
      'Marketing Operating System terpadu untuk UMKM, Kreator, Tim Pemasaran, Agensi Multi-Klien & Program Binaan B2B Indonesia.',
      {
        x: 0.75,
        y: 3.12,
        w: 7.9,
        h: 1.15,
        fontFace: FONT_BODY,
        fontSize: 16.5,
        color: PAL.cream,
        lineSpacingMultiple: 1.25,
      }
    );

    s.addText(
      'Menyatukan Brand Brain, Riset Pasar, Strategi Kampanye, SEO, Studio Visual Carousel HD, Teleprompter HP, Kolaborasi Tim & Auto-Publish 24/7 dalam satu ruang kerja.',
      {
        x: 0.75,
        y: 4.4,
        w: 7.8,
        h: 0.95,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: PAL.onDarkMuted,
        lineSpacingMultiple: 1.3,
      }
    );

    // Bottom cover metadata strip
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.75,
      y: 5.85,
      w: 7.85,
      h: 0.92,
      rectRadius: 0.08,
      fill: { color: PAL.navyMid },
      line: { color: PAL.darkBorder, width: 1 },
    });
    s.addText(`Live Platform: ${data.appUrl}`, {
      x: 0.98,
      y: 5.98,
      w: 7.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: PAL.onDark,
    });
    s.addText(
      `Mulai dari ${data.starterMonthlyPrice}/bulan  ·  Trial Gratis ${TRIAL_DURATION_DAYS} Hari  ·  Pembaruan Dokumen: ${data.dateLabel}`,
      {
        x: 0.98,
        y: 6.32,
        w: 7.4,
        h: 0.3,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: PAL.onDarkMuted,
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 02 — MASALAH PASAR
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      2,
      '01 · Masalah Pasar',
      'Mengapa Mayoritas Pemasaran Digital Gagal Konsisten?',
      'Bisnis & agensi di Indonesia umumnya bukan kekurangan ide — melainkan kelelahan karena tidak punya satu sistem kerja terpadu.'
    );

    PAIN_POINTS.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.66 + row * 2.18;
      const w = 5.93;
      const h = 1.98;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.08,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 0.1,
        h,
        fill: { color: idx % 2 === 0 ? PAL.coral : PAL.orange },
        line: { type: 'none' },
      });
      s.addText(p.tag, {
        x: x + 0.28,
        y: y + 0.18,
        w: w - 0.45,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: PAL.coral,
        charSpacing: 1.1,
      });
      s.addText(p.title, {
        x: x + 0.28,
        y: y + 0.44,
        w: w - 0.45,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: PAL.ink,
      });
      s.addText(p.desc, {
        x: x + 0.28,
        y: y + 0.82,
        w: w - 0.48,
        h: 0.68,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.body,
        lineSpacingMultiple: 1.2,
      });
      s.addText(`Dampak: ${p.impact}`, {
        x: x + 0.28,
        y: y + 1.54,
        w: w - 0.48,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: PAL.navy,
      });
    });

    // Bottom insight banner
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 6.08,
      w: 12.13,
      h: 0.74,
      rectRadius: 0.08,
      fill: { color: PAL.navy },
      line: { type: 'none' },
    });
    s.addText(
      'FAKTA LAPANGAN: Menggunakan 6–8 tools terpisah tanpa memori brand membuat tim menghabiskan 65% waktu untuk koordinasi & revisi ulang, bukan untuk menghasilkan konversi.',
      {
        x: 0.85,
        y: 6.2,
        w: 11.65,
        h: 0.5,
        fontFace: FONT_HEAD,
        fontSize: 11.5,
        bold: true,
        color: PAL.onDark,
        valign: 'middle',
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 03 — SOLUSI & DNA (MARK -> MARKET -> TEAM)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      3,
      '02 · Solusi MARKETEAM',
      'Satu Sistem Operasi Pemasaran: MARK → MARKET → TEAM',
      'Bukan sekadar alat tulis otomatis — MARKETEAM menyambungkan fondasi identitas, riset pasar, produksi visual, dan eksekusi tim.'
    );

    DNA_PILLARS.forEach((p, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.68;
      const w = 3.88;
      const h = 5.1;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1.2 },
      });
      // Top colored header strip
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 0.96,
        fill: { color: p.accent },
        line: { type: 'none' },
      });
      s.addText(`${p.num} · ${p.code}`, {
        x: x + 0.22,
        y: y + 0.14,
        w: w - 0.44,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 20,
        bold: true,
        color: PAL.onDark,
      });
      s.addText(p.subtitle, {
        x: x + 0.22,
        y: y + 0.54,
        w: w - 0.44,
        h: 0.3,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.cream,
      });

      s.addText(p.desc, {
        x: x + 0.22,
        y: y + 1.14,
        w: w - 0.44,
        h: 0.85,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.body,
        lineSpacingMultiple: 1.22,
      });

      s.addShape(pptx.ShapeType.rect, {
        x: x + 0.22,
        y: y + 2.08,
        w: w - 0.44,
        h: 0.015,
        fill: { color: PAL.border },
        line: { type: 'none' },
      });

      p.bullets.forEach((b, bIdx) => {
        s.addText(`•  ${b}`, {
          x: x + 0.22,
          y: y + 2.22 + bIdx * 0.68,
          w: w - 0.44,
          h: 0.62,
          fontFace: FONT_BODY,
          fontSize: 10.5,
          color: PAL.ink,
          valign: 'top',
          lineSpacingMultiple: 1.18,
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 04 — 9 MODUL INTI (PART 1: MODUL 01–05)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      4,
      '03 · Arsitektur 9 Modul Inti (Bagian 1 dari 2)',
      'Modul 01–05: Fondasi Brand, Riset Pasar & Mesin Strategi',
      'Setiap modul membaca langsung memori Brand Brain sehingga hasil strategi, copy, dan script selalu konsisten.'
    );

    MODULES_PART_1.forEach((m, idx) => {
      const y = 1.62 + idx * 1.04;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y,
        w: 12.13,
        h: 0.92,
        rectRadius: 0.08,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.76,
        y: y + 0.16,
        w: 0.64,
        h: 0.6,
        rectRadius: 0.08,
        fill: { color: idx % 2 === 0 ? PAL.navy : PAL.teal },
        line: { type: 'none' },
      });
      s.addText(m.num, {
        x: 0.76,
        y: y + 0.16,
        w: 0.64,
        h: 0.6,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: PAL.onDark,
        align: 'center',
        valign: 'middle',
      });
      s.addText(m.name, {
        x: 1.58,
        y: y + 0.12,
        w: 7.8,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: PAL.ink,
      });
      s.addText(m.summary, {
        x: 1.58,
        y: y + 0.42,
        w: 8.1,
        h: 0.44,
        fontFace: FONT_BODY,
        fontSize: 10.2,
        color: PAL.body,
        lineSpacingMultiple: 1.15,
      });
      // Right outcome tag box
      s.addShape(pptx.ShapeType.roundRect, {
        x: 9.85,
        y: y + 0.22,
        w: 2.68,
        h: 0.48,
        rectRadius: 0.06,
        fill: { color: idx % 2 === 0 ? PAL.orangeBg : PAL.tealBg },
        line: { type: 'none' },
      });
      s.addText(m.output, {
        x: 9.93,
        y: y + 0.22,
        w: 2.52,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: idx % 2 === 0 ? PAL.orange : PAL.teal,
        align: 'center',
        valign: 'middle',
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 05 — 9 MODUL INTI (PART 2: MODUL 06–09)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      5,
      '04 · Arsitektur 9 Modul Inti (Bagian 2 dari 2)',
      'Modul 06–09: Studio Visual, Antrean Tayang, Video & Kolaborasi',
      'Dari desain carousel HD, rekaman Teleprompter HP, hingga evaluasi data iklan dan manajemen tim multi-brand.'
    );

    MODULES_PART_2.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.68 + row * 2.58;
      const w = 5.93;
      const h = 2.38;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1.1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.22,
        y: y + 0.22,
        w: 0.64,
        h: 0.46,
        rectRadius: 0.06,
        fill: { color: idx % 2 === 0 ? PAL.orange : PAL.navy },
        line: { type: 'none' },
      });
      s.addText(m.num, {
        x: x + 0.22,
        y: y + 0.22,
        w: 0.64,
        h: 0.46,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: PAL.onDark,
        align: 'center',
        valign: 'middle',
      });
      s.addText(m.name, {
        x: x + 1.0,
        y: y + 0.24,
        w: w - 1.2,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 14.5,
        bold: true,
        color: PAL.ink,
        valign: 'middle',
      });
      s.addText(m.summary, {
        x: x + 0.22,
        y: y + 0.84,
        w: w - 0.44,
        h: 0.92,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.body,
        lineSpacingMultiple: 1.25,
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.22,
        y: y + 1.84,
        w: w - 0.44,
        h: 0.36,
        rectRadius: 0.06,
        fill: { color: PAL.tealBg },
        line: { type: 'none' },
      });
      s.addText(`Nilai Utama: ${m.output}`, {
        x: x + 0.34,
        y: y + 1.84,
        w: w - 0.68,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 10,
        bold: true,
        color: PAL.teal,
        valign: 'middle',
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 06 — ALUR KERJA 15 MENIT (END-TO-END WORKFLOW)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      6,
      '05 · Kecepatan Eksekusi Harian',
      'Dari Ide Mentah ke Konten Siap Tayang dalam 15 Menit',
      'Alur kerja berurutan tanpa pindah-pindah aplikasi — memotong waktu produksi dari 6–8 jam menjadi hitungan menit.'
    );

    // Horizontal connecting line
    s.addShape(pptx.ShapeType.rect, {
      x: 1.2,
      y: 2.38,
      w: 10.9,
      h: 0.05,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });

    WORKFLOW_STEPS.forEach((st, idx) => {
      const x = 0.6 + idx * 2.47;
      const y = 1.88;
      const w = 2.26;
      const h = 3.25;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1 },
      });
      // Step circle badge
      s.addShape(pptx.ShapeType.ellipse, {
        x: x + 0.78,
        y: y + 0.2,
        w: 0.7,
        h: 0.7,
        fill: { color: idx === 4 ? PAL.teal : PAL.navy },
        line: { color: PAL.orange, width: 2 },
      });
      s.addText(st.step, {
        x: x + 0.78,
        y: y + 0.2,
        w: 0.7,
        h: 0.7,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: PAL.onDark,
        align: 'center',
        valign: 'middle',
      });
      s.addText(st.time.toUpperCase(), {
        x: x + 0.14,
        y: y + 1.04,
        w: w - 0.28,
        h: 0.26,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: PAL.orange,
        align: 'center',
      });
      s.addText(st.title, {
        x: x + 0.14,
        y: y + 1.34,
        w: w - 0.28,
        h: 0.52,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: PAL.ink,
        align: 'center',
        valign: 'top',
      });
      s.addText(st.desc, {
        x: x + 0.16,
        y: y + 1.92,
        w: w - 0.32,
        h: 1.15,
        fontFace: FONT_BODY,
        fontSize: 10.2,
        color: PAL.body,
        align: 'center',
        lineSpacingMultiple: 1.2,
      });
    });

    // Before vs After strip
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 5.45,
      w: 5.9,
      h: 1.32,
      rectRadius: 0.1,
      fill: { color: PAL.coralBg },
      line: { color: PAL.coral, width: 1 },
    });
    s.addText('CARA LAMA (TERCECER DI BANYAK APPS)', {
      x: 0.85,
      y: 5.58,
      w: 5.4,
      h: 0.26,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: PAL.coral,
    });
    s.addText(
      '6–8 jam per paket konten · Copy-paste manual antar ChatGPT, Canva, Google Docs, Spreadsheet, Trello & WhatsApp · Risiko salah brand & jadwal terlewat tinggi.',
      {
        x: 0.85,
        y: 5.88,
        w: 5.4,
        h: 0.78,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: PAL.body,
        lineSpacingMultiple: 1.22,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.83,
      y: 5.45,
      w: 5.9,
      h: 1.32,
      rectRadius: 0.1,
      fill: { color: PAL.tealBg },
      line: { color: PAL.teal, width: 1.2 },
    });
    s.addText('DENGAN MARKETEAM (1 RUANG KERJA TERPADU)', {
      x: 7.08,
      y: 5.58,
      w: 5.4,
      h: 0.26,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: PAL.teal,
    });
    s.addText(
      '15–25 menit dari ide hingga terjadwal · Semua modul tersambung ke Brand Brain yang sama · Visual HD, QC Guardrail & Auto-Publish 24/7 berjalan dalam satu alur.',
      {
        x: 7.08,
        y: 5.88,
        w: 5.4,
        h: 0.78,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: PAL.ink,
        lineSpacingMultiple: 1.22,
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 07 — KEUNGGULAN LOKAL INDONESIA
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      7,
      '06 · Keunggulan Lokal Indonesia',
      'Dirancang Khusus untuk Realitas Bisnis & Kreator Nusantara',
      'Keunggulan strategis yang tidak dimiliki SaaS generik luar negeri — langsung relevan dari hari pertama dipakai.'
    );

    LOCAL_ADVANTAGES.forEach((adv, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.6 + col * 4.12;
      const y = 1.68 + row * 2.58;
      const w = 3.88;
      const h = 2.36;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1 },
      });
      s.addText(adv.num, {
        x: x + 0.22,
        y: y + 0.18,
        w: 0.6,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 17,
        bold: true,
        color: idx % 2 === 0 ? PAL.orange : PAL.teal,
      });
      s.addText(adv.title, {
        x: x + 0.22,
        y: y + 0.58,
        w: w - 0.44,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: PAL.ink,
        valign: 'top',
      });
      s.addText(adv.desc, {
        x: x + 0.22,
        y: y + 1.12,
        w: w - 0.44,
        h: 1.1,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: PAL.body,
        lineSpacingMultiple: 1.24,
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 08 — OTOMASI & CLOUD (MAKE.COM, QSTASH 24/7 & GOOGLE DRIVE)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      8,
      '07 · Infrastruktur Otomasi & Cloud',
      'Integrasi Google Drive, QStash 24/7 & Make.com Multi-Klien',
      'Menghubungkan bank foto bisnis, penjadwalan server 24/7, dan distribusi otomatis lintas platform sosial media.'
    );

    AUTOMATION_PILLARS.forEach((ap, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.68;
      const w = 3.88;
      const h = 4.28;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1.1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 0.1,
        fill: { color: ap.accent },
        line: { type: 'none' },
      });
      s.addText(ap.badge, {
        x: x + 0.22,
        y: y + 0.22,
        w: w - 0.44,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: ap.accent,
        charSpacing: 1.2,
      });
      s.addText(ap.title, {
        x: x + 0.22,
        y: y + 0.5,
        w: w - 0.44,
        h: 0.62,
        fontFace: FONT_HEAD,
        fontSize: 14.5,
        bold: true,
        color: PAL.ink,
        valign: 'top',
      });

      ap.points.forEach((pt, pIdx) => {
        s.addText(`•  ${pt}`, {
          x: x + 0.22,
          y: y + 1.28 + pIdx * 0.94,
          w: w - 0.44,
          h: 0.86,
          fontFace: FONT_BODY,
          fontSize: 10.5,
          color: PAL.body,
          lineSpacingMultiple: 1.22,
        });
      });
    });

    // Bottom flow bar
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 6.14,
      w: 12.13,
      h: 0.68,
      rectRadius: 0.08,
      fill: { color: PAL.navy },
      line: { type: 'none' },
    });
    s.addText(
      'ALUR OTOMATIS:   Google Drive Foto  →  Visual Studio HD  →  Upstash QStash 24/7  →  Make.com Webhook  →  IG · FB · TikTok · Threads',
      {
        x: 0.8,
        y: 6.22,
        w: 11.73,
        h: 0.52,
        fontFace: FONT_HEAD,
        fontSize: 11.5,
        bold: true,
        color: '5EEAD4',
        align: 'center',
        valign: 'middle',
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 09 — EKOSISTEM 5 APLIKASI TERHUBUNG
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      9,
      '08 · Ekosistem Terintegrasi',
      'Sinergi 5 Aplikasi dalam Satu Rantai Nilai Kreatif',
      'MARKETEAM menjadi pusat komando yang terhubung 1-klik ke obee Business Machine dan 3 studio video spesialis.'
    );

    // Top row: 2 wide cards (Business Machine + MARKETEAM Core)
    [ECOSYSTEM_APPS[0], ECOSYSTEM_APPS[1]].forEach((app, idx) => {
      const x = 0.6 + idx * 6.2;
      const y = 1.66;
      const w = 5.93;
      const h = 2.24;
      const isCore = idx === 1;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: isCore ? PAL.navy : PAL.white },
        line: { color: isCore ? PAL.orange : PAL.border, width: isCore ? 1.8 : 1 },
      });
      s.addText(app.role, {
        x: x + 0.24,
        y: y + 0.2,
        w: w - 0.48,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: PAL.orange,
        charSpacing: 1.1,
      });
      s.addText(app.name, {
        x: x + 0.24,
        y: y + 0.48,
        w: w - 0.48,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 18,
        bold: true,
        color: isCore ? PAL.onDark : PAL.ink,
      });
      s.addText(app.desc, {
        x: x + 0.24,
        y: y + 0.98,
        w: w - 0.48,
        h: 1.1,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: isCore ? PAL.onDarkMuted : PAL.body,
        lineSpacingMultiple: 1.24,
      });
    });

    // Bottom row: 3 video studio cards (KineticFlow, obeeMotion, CutFlow)
    [ECOSYSTEM_APPS[2], ECOSYSTEM_APPS[3], ECOSYSTEM_APPS[4]].forEach((app, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 4.16;
      const w = 3.88;
      const h = 2.6;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.teal, width: 1.1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 0.08,
        fill: { color: PAL.teal },
        line: { type: 'none' },
      });
      s.addText(app.role, {
        x: x + 0.22,
        y: y + 0.22,
        w: w - 0.44,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9,
        bold: true,
        color: PAL.teal,
        charSpacing: 1,
      });
      s.addText(app.name, {
        x: x + 0.22,
        y: y + 0.5,
        w: w - 0.44,
        h: 0.38,
        fontFace: FONT_HEAD,
        fontSize: 16.5,
        bold: true,
        color: PAL.ink,
      });
      s.addText(app.desc, {
        x: x + 0.22,
        y: y + 0.98,
        w: w - 0.44,
        h: 1.4,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: PAL.body,
        lineSpacingMultiple: 1.24,
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 10 — PERBANDINGAN BIAYA & EFISIENSI
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      10,
      '09 · Analisis ROI & Efisiensi Biaya',
      'Jauh Lebih Hemat Dibanding Gabungan Tools & Tim Terpisah',
      'Perbandingan realistis biaya bulanan bisnis/agensi yang merakit 6–7 tools sendiri versus 1 ruang kerja MARKETEAM.'
    );

    const rows: PptxGenJS.TableRow[] = [
      [
        {
          text: 'KEBUTUHAN OPERASIONAL',
          options: { fill: { color: PAL.navy }, color: PAL.onDark, bold: true, fontSize: 10 },
        },
        {
          text: 'TOOLS TERPISAH / LANGGANAN GLOBAL',
          options: { fill: { color: PAL.navy }, color: PAL.onDark, bold: true, fontSize: 10 },
        },
        {
          text: 'MARKETEAM (ALL-IN-ONE)',
          options: { fill: { color: PAL.teal }, color: PAL.onDark, bold: true, fontSize: 10 },
        },
      ],
      [
        { text: 'AI Copywriter, Riset & SEO', options: { bold: true, color: PAL.ink } },
        { text: 'Rp 320.000 – Rp 950.000 / bln (ChatGPT/Jasper/SEO)', options: { color: PAL.body } },
        { text: 'Termasuk (Brand Brain + 40+ Alur AI)', options: { bold: true, color: PAL.teal } },
      ],
      [
        { text: 'Desain Carousel & Visual Brand', options: { bold: true, color: PAL.ink } },
        { text: 'Rp 150.000 – Rp 450.000 / bln (Canva Pro/Teams)', options: { color: PAL.body } },
        { text: 'Termasuk (7 Gaya HD + AI Auto-Match Drive)', options: { bold: true, color: PAL.teal } },
      ],
      [
        { text: 'Scheduler & Multi-Brand Calendar', options: { bold: true, color: PAL.ink } },
        { text: 'Rp 450.000 – Rp 1.200.000 / bln (Buffer/Hootsuite)', options: { color: PAL.body } },
        { text: 'Termasuk (Kalender + QStash 24/7 + Make)', options: { bold: true, color: PAL.teal } },
      ],
      [
        { text: 'Teleprompter + Voiceover AI', options: { bold: true, color: PAL.ink } },
        { text: 'Rp 350.000 – Rp 700.000 / bln (App Video + TTS)', options: { color: PAL.body } },
        { text: 'Termasuk (Teleprompter Remote HP + VO AI)', options: { bold: true, color: PAL.teal } },
      ],
      [
        { text: 'Konteks Indonesia & Guardrail BPOM', options: { bold: true, color: PAL.ink } },
        { text: 'Tidak tersedia — harus audit manual', options: { color: PAL.coral } },
        { text: 'Terpasang bawaan + Pembayaran Rupiah', options: { bold: true, color: PAL.teal } },
      ],
      [
        {
          text: 'TOTAL ESTIMASI BIAYA / BULAN',
          options: { fill: { color: PAL.creamDeep }, bold: true, color: PAL.ink, fontSize: 11 },
        },
        {
          text: 'Rp 1.800.000 – Rp 3.500.000+ / bulan\n(Belum termasuk gaji tambahan SDM Rp 4–12 jt)',
          options: { fill: { color: PAL.coralBg }, bold: true, color: PAL.coral, fontSize: 10.5 },
        },
        {
          text: `Mulai ${data.starterMonthlyPrice} – ${data.proMonthlyPrice} / bulan\n(Hemat ${data.savingsPctRange} biaya tools + 10–15 jam/minggu)`,
          options: { fill: { color: PAL.tealBg }, bold: true, color: PAL.teal, fontSize: 11 },
        },
      ],
    ];

    s.addTable(rows, {
      x: 0.6,
      y: 1.66,
      w: 12.13,
      colW: [3.2, 4.53, 4.4],
      rowH: [0.48, 0.62, 0.62, 0.62, 0.62, 0.62, 0.92],
      fontFace: FONT_BODY,
      fontSize: 10.2,
      valign: 'middle',
      border: { type: 'solid', color: PAL.border, pt: 0.75 },
      fill: { color: PAL.white },
    });

    s.addText(
      `Catatan: Harga di atas tersinkronisasi langsung dengan konfigurasi paket aktif MARKETEAM per ${data.dateLabel}.`,
      {
        x: 0.6,
        y: 6.42,
        w: 12.13,
        h: 0.34,
        fontFace: FONT_BODY,
        fontSize: 9.5,
        italic: true,
        color: PAL.muted,
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 11 — SKEMA PAKET SAAS (LIVE BILLING CONFIG)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      11,
      '10 · Skema Paket Langganan SaaS',
      'Pilihan Paket Fleksibel untuk Solopreneur, Tim & Agensi',
      `Harga live tersinkronisasi dari pengaturan billing resmi MARKETEAM (${data.dateLabel}) — tanpa biaya tersembunyi.`
    );

    data.plans.forEach((plan, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.64;
      const w = 3.88;
      const h = 4.46;
      const isPop = plan.id === 'pro';

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: isPop ? PAL.navy : PAL.white },
        line: { color: isPop ? PAL.orange : PAL.border, width: isPop ? 2 : 1 },
      });

      if (plan.badgeText || isPop) {
        s.addShape(pptx.ShapeType.roundRect, {
          x: x + 2.18,
          y: y + 0.16,
          w: 1.5,
          h: 0.28,
          rectRadius: 0.06,
          fill: { color: PAL.orange },
          line: { type: 'none' },
        });
        s.addText((plan.badgeText || 'Populer').toUpperCase(), {
          x: x + 2.18,
          y: y + 0.16,
          w: 1.5,
          h: 0.28,
          fontFace: FONT_HEAD,
          fontSize: 8.5,
          bold: true,
          color: PAL.onDark,
          align: 'center',
          valign: 'middle',
        });
      }

      s.addText(plan.name.toUpperCase(), {
        x: x + 0.22,
        y: y + 0.18,
        w: 1.9,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: isPop ? PAL.orange : PAL.navy,
      });
      s.addText(plan.audienceLabel, {
        x: x + 0.22,
        y: y + 0.48,
        w: w - 0.44,
        h: 0.32,
        fontFace: FONT_BODY,
        fontSize: 9.5,
        color: isPop ? PAL.onDarkMuted : PAL.muted,
      });

      // Live monthly price
      s.addText(`${plan.monthlyPrice} / bln`, {
        x: x + 0.22,
        y: y + 0.84,
        w: w - 0.44,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 20,
        bold: true,
        color: isPop ? PAL.onDark : PAL.ink,
      });
      s.addText(`Tahunan: ${plan.yearlyPrice}/thn (${plan.yearlySaveLabel})`, {
        x: x + 0.22,
        y: y + 1.26,
        w: w - 0.44,
        h: 0.26,
        fontFace: FONT_BODY,
        fontSize: 9.2,
        color: isPop ? '5EEAD4' : PAL.teal,
        bold: true,
      });

      // Capacity summary box
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.22,
        y: y + 1.6,
        w: w - 0.44,
        h: 0.64,
        rectRadius: 0.06,
        fill: { color: isPop ? PAL.navyMid : PAL.cream },
        line: { type: 'none' },
      });
      s.addText(
        `${plan.monthlyCreditLimit} Kredit AI/bln  ·  ${plan.maxBrands} Brand  ·  ${plan.maxTeamMembers} Tim\n${plan.webhookLabel}`,
        {
          x: x + 0.3,
          y: y + 1.64,
          w: w - 0.6,
          h: 0.56,
          fontFace: FONT_HEAD,
          fontSize: 9,
          bold: true,
          color: isPop ? PAL.onDark : PAL.ink,
          valign: 'middle',
          lineSpacingMultiple: 1.25,
        }
      );

      // Highlights list
      plan.highlights.forEach((hl, hIdx) => {
        s.addText(`✓  ${hl}`, {
          x: x + 0.22,
          y: y + 2.36 + hIdx * 0.4,
          w: w - 0.44,
          h: 0.38,
          fontFace: FONT_BODY,
          fontSize: 9.4,
          color: isPop ? PAL.onDarkMuted : PAL.body,
          valign: 'top',
        });
      });
    });

    // Bottom Trial + Payment strip
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 6.24,
      w: 12.13,
      h: 0.62,
      rectRadius: 0.08,
      fill: { color: PAL.tealBg },
      line: { color: PAL.teal, width: 1 },
    });
    s.addText(
      `TRIAL GRATIS ${TRIAL_DURATION_DAYS} HARI (${TRIAL_CREDIT_LIMIT} Kredit AI, Tanpa Kartu Kredit)  ·  Pembayaran Lokal via Mayar, Lynk.id & Aktivasi Cepat WhatsApp`,
      {
        x: 0.8,
        y: 6.28,
        w: 11.73,
        h: 0.54,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: PAL.teal,
        align: 'center',
        valign: 'middle',
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 12 — USE CASES & ROI NYATA
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      12,
      '11 · Dampak Nyata per Segmen',
      'Siapa yang Paling Cepat Merasakan ROI dari MARKETEAM?',
      'Dirancang adaptif untuk tiga skala pengguna: pemilik usaha mandiri, agensi multi-klien, hingga institusi pelatihan.'
    );

    USE_CASES.forEach((uc, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.68;
      const w = 3.88;
      const h = 5.1;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1.1 },
      });
      s.addText(uc.tag, {
        x: x + 0.22,
        y: y + 0.22,
        w: w - 0.44,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9,
        bold: true,
        color: uc.accent,
        charSpacing: 1,
      });
      s.addText(uc.title, {
        x: x + 0.22,
        y: y + 0.5,
        w: w - 0.44,
        h: 0.54,
        fontFace: FONT_HEAD,
        fontSize: 15.5,
        bold: true,
        color: PAL.ink,
        valign: 'top',
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.22,
        y: y + 1.14,
        w: w - 0.44,
        h: 0.44,
        rectRadius: 0.06,
        fill: { color: idx === 0 ? PAL.orangeBg : idx === 1 ? PAL.cream : PAL.tealBg },
        line: { type: 'none' },
      });
      s.addText(uc.metrics, {
        x: x + 0.3,
        y: y + 1.14,
        w: w - 0.6,
        h: 0.44,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: uc.accent,
        align: 'center',
        valign: 'middle',
      });

      uc.points.forEach((pt, pIdx) => {
        s.addText(`•  ${pt}`, {
          x: x + 0.22,
          y: y + 1.78 + pIdx * 1.04,
          w: w - 0.44,
          h: 0.96,
          fontFace: FONT_BODY,
          fontSize: 10.5,
          color: PAL.body,
          lineSpacingMultiple: 1.24,
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 13 — KEAMANAN, PRIVASI MULTI-TENANT & RELIABILITAS CLOUD
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      13,
      '12 · Keamanan & Kesiapan Enterprise',
      'Fondasi Cloud yang Aman untuk Data Brand & Klien Agensi',
      'Arsitektur multi-tenant yang menjaga privasi strategi bisnis Anda, mendukung kolaborasi tim, dan siap digunakan di HP maupun laptop.'
    );

    SECURITY_PILLARS.forEach((sp, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.68 + row * 2.28;
      const w = 5.93;
      const h = 2.06;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 1.1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 0.12,
        h,
        fill: { color: idx % 2 === 0 ? PAL.teal : PAL.navy },
        line: { type: 'none' },
      });
      s.addText(`0${idx + 1}`, {
        x: x + 0.3,
        y: y + 0.2,
        w: 0.6,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: PAL.orange,
      });
      s.addText(sp.title, {
        x: x + 0.3,
        y: y + 0.52,
        w: w - 0.5,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 14.5,
        bold: true,
        color: PAL.ink,
      });
      s.addText(sp.desc, {
        x: x + 0.3,
        y: y + 0.96,
        w: w - 0.5,
        h: 0.92,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.body,
        lineSpacingMultiple: 1.25,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 6.24,
      w: 12.13,
      h: 0.6,
      rectRadius: 0.08,
      fill: { color: PAL.creamDeep },
      line: { color: PAL.border, width: 1 },
    });
    s.addText(
      'TERUJI DI PRODUKSI HARIAN:  Google Firebase Auth · Cloud Firestore Multi-Tenant · Vercel Serverless · Upstash QStash 24/7 · PWA Mobile & Desktop',
      {
        x: 0.8,
        y: 6.28,
        w: 11.73,
        h: 0.52,
        fontFace: FONT_HEAD,
        fontSize: 10.2,
        bold: true,
        color: PAL.navy,
        align: 'center',
        valign: 'middle',
      }
    );
  }

  // --------------------------------------------------------------------------
  // SLIDE 14 — AJAKAN KERJA SAMA B2C / AGENSI / B2B
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      14,
      '13 · Model Kemitraan & Kolaborasi',
      'Tiga Jalur Kerja Sama: B2C, Agensi & Institusi B2B / CSR',
      'Pilih skema adopsi yang paling sesuai dengan kebutuhan bisnis, tim kreatif, atau program pemberdayaan UMKM Anda.'
    );

    PARTNERSHIP_TRACKS.forEach((tr, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.68;
      const w = 3.88;
      const h = 5.06;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: tr.accent, width: 1.4 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 0.88,
        fill: { color: tr.accent },
        line: { type: 'none' },
      });
      s.addText(tr.track, {
        x: x + 0.22,
        y: y + 0.14,
        w: w - 0.44,
        h: 0.22,
        fontFace: FONT_HEAD,
        fontSize: 9,
        bold: true,
        color: PAL.cream,
        charSpacing: 1.1,
      });
      s.addText(tr.title, {
        x: x + 0.22,
        y: y + 0.38,
        w: w - 0.44,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: PAL.onDark,
      });

      s.addText(`Cocok untuk: ${tr.ideal}`, {
        x: x + 0.22,
        y: y + 1.06,
        w: w - 0.44,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 10,
        bold: true,
        color: PAL.navy,
      });

      s.addShape(pptx.ShapeType.rect, {
        x: x + 0.22,
        y: y + 1.62,
        w: w - 0.44,
        h: 0.015,
        fill: { color: PAL.border },
        line: { type: 'none' },
      });

      tr.bullets.forEach((b, bIdx) => {
        s.addText(`✓  ${b}`, {
          x: x + 0.22,
          y: y + 1.82 + bIdx * 0.96,
          w: w - 0.44,
          h: 0.88,
          fontFace: FONT_BODY,
          fontSize: 10.5,
          color: PAL.body,
          lineSpacingMultiple: 1.24,
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // SLIDE 15 — PENUTUP & CTA (Dark Navy)
  // --------------------------------------------------------------------------
  {
    const s = pptx.addSlide();
    s.background = { color: PAL.navy };

    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: SLIDE_W,
      h: 0.1,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });

    if (data.logoDataUrl) {
      s.addImage({
        data: data.logoDataUrl,
        x: 0.72,
        y: 0.56,
        w: 1.05,
        h: 1.05,
      });
    }

    s.addText('LANGKAH SELANJUTNYA  ·  MULAI HARI INI', {
      x: 1.98,
      y: 0.68,
      w: 9.5,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: PAL.orange,
      charSpacing: 1.6,
    });
    s.addText('Siap Mengubah Pemasaran Anda Menjadi Sistem yang Konsisten?', {
      x: 1.98,
      y: 1.0,
      w: 10.6,
      h: 0.65,
      fontFace: FONT_HEAD,
      fontSize: 25,
      bold: true,
      color: PAL.onDark,
    });

    const nextSteps = [
      {
        num: '01',
        title: `Coba Trial Gratis ${TRIAL_DURATION_DAYS} Hari`,
        desc: `Masuk langsung ke ${data.appUrl}, isi 1 Brand Brain bisnis Anda & rasakan alur MARK → MARKET → TEAM tanpa kartu kredit.`,
      },
      {
        num: '02',
        title: 'Jadwalkan Demo Live 15 Menit',
        desc: 'Kami tunjukkan simulasi nyata memakai bisnis/klien Anda: dari Brand Brain, Carousel 4:5 HD hingga Auto-Publish 24/7.',
      },
      {
        num: '03',
        title: 'Aktivasi Paket atau Proposal B2B',
        desc: `Aktifkan Starter (${data.starterMonthlyPrice}), Pro (${data.proMonthlyPrice}), Agensi (${data.agencyMonthlyPrice}), atau minta penawaran lisensi kolektif.`,
      },
    ];

    nextSteps.forEach((ns, idx) => {
      const x = 0.72 + idx * 4.04;
      const y = 2.08;
      const w = 3.82;
      const h = 2.66;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.navyMid },
        line: { color: idx === 1 ? PAL.orange : PAL.darkBorder, width: idx === 1 ? 1.6 : 1 },
      });
      s.addText(ns.num, {
        x: x + 0.24,
        y: y + 0.2,
        w: 0.6,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 18,
        bold: true,
        color: idx === 1 ? PAL.orange : '5EEAD4',
      });
      s.addText(ns.title, {
        x: x + 0.24,
        y: y + 0.62,
        w: w - 0.48,
        h: 0.5,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: PAL.onDark,
      });
      s.addText(ns.desc, {
        x: x + 0.24,
        y: y + 1.2,
        w: w - 0.48,
        h: 1.25,
        fontFace: FONT_BODY,
        fontSize: 10.8,
        color: PAL.onDarkMuted,
        lineSpacingMultiple: 1.25,
      });
    });

    // Contact card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.72,
      y: 5.08,
      w: 11.9,
      h: 1.62,
      rectRadius: 0.1,
      fill: { color: PAL.white },
      line: { type: 'none' },
    });
    s.addText('KONTAK RESMI & AKTIVASI MARKETEAM', {
      x: 1.0,
      y: 5.24,
      w: 6.5,
      h: 0.26,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: PAL.teal,
      charSpacing: 1.2,
    });
    s.addText(`Platform Live:  ${data.appUrl}`, {
      x: 1.0,
      y: 5.56,
      w: 6.4,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 13.5,
      bold: true,
      color: PAL.ink,
    });
    s.addText(`WhatsApp Konsultasi & Aktivasi:  ${data.whatsappDisplay}`, {
      x: 1.0,
      y: 5.94,
      w: 6.8,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: PAL.body,
    });
    s.addText(
      data.announcementNote
        ? `Info Promo / Catatan: ${data.announcementNote}`
        : 'Ekosistem Resmi: MARKETEAM · obee Business Machine · obee Academy · obeecreatives',
      {
        x: 1.0,
        y: 6.28,
        w: 11.3,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: 10,
        color: PAL.muted,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.65,
      y: 5.36,
      w: 3.65,
      h: 0.78,
      rectRadius: 0.08,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });
    s.addText('Your Mark. Your Market. Your Team.', {
      x: 8.75,
      y: 5.4,
      w: 3.45,
      h: 0.7,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: PAL.onDark,
      align: 'center',
      valign: 'middle',
    });

    s.addText(`15 / ${TOTAL_SLIDES}`, {
      x: 11.2,
      y: 7.06,
      w: 1.53,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: PAL.orange,
      align: 'right',
    });
  }

  const filename = `MARKETEAM-SaaS-Commercial-Pitch-Deck-${data.dateLabel}.pptx`;
  await pptx.writeFile({ fileName: filename });
  return filename;
}

// ============================================================================
// EXPORTER 2: PRINT & SHARE READY 16:9 PDF (.PDF) — 15 Executive Slides
// Delegates to shared zero-DOM builder so browser download and /api/download-pitch-deck stay 100% identical
// ============================================================================
export async function exportMarketeamSaasPitchDeckPdf(
  options?: PitchDeckOptions
): Promise<string> {
  const data = await buildPitchData(options);
  const { doc, filename } = buildMarketeamSaasPitchDeckPdfDoc(data);
  doc.save(filename);
  return filename;
}
