import { jsPDF } from 'jspdf';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  formatIdr,
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  type PaidPlanId,
  type SaasBillingConfig,
} from './saasTypes.ts';
import { getWibTodayYmd } from './marketingTypes.ts';

export const PITCH_TOTAL_SLIDES = 15;
export const PITCH_SLIDE_W = 13.333;
export const PITCH_SLIDE_H = 7.5;

export const PITCH_PAL = {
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

export interface NormalizedPitchData {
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

export function cleanPdfText(raw: string): string {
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

export function formatWhatsappDisplay(raw: string): string {
  const digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return 'WhatsApp Admin Resmi MARKETEAM (via aplikasi)';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  if (normalized.startsWith('62') && normalized.length >= 10) {
    const rest = normalized.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  return `+${normalized}`;
}

export function resolveWebhookLabel(level: 'manual' | 'scheduled' | 'dedicated'): string {
  if (level === 'dedicated') return 'Auto-Publish 24/7 + Routing Multi-Klien';
  if (level === 'scheduled') return 'Auto-Publish 24/7 Terjadwal (QStash + Make)';
  return 'Webhook Manual (Make / Zapier / n8n)';
}

export function normalizePitchData(options: {
  billingConfig?: SaasBillingConfig | null;
  appUrl?: string;
  logoDataUrl?: string;
  whatsappOverride?: string;
}): NormalizedPitchData {
  const billing =
    options.billingConfig?.plans?.starter &&
    options.billingConfig?.plans?.pro &&
    options.billingConfig?.plans?.agency
      ? options.billingConfig
      : DEFAULT_SAAS_BILLING_CONFIG;

  const today = getWibTodayYmd();
  const year = today.slice(0, 4) || String(new Date().getFullYear());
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
    appUrl: (options.appUrl || 'https://obeemarketeamai.vercel.app').replace(/\/+$/, ''),
    whatsappDisplay: formatWhatsappDisplay(options.whatsappOverride || billing.whatsappNumber),
    announcementNote: (billing.announcementNote || '').trim(),
    logoDataUrl: options.logoDataUrl,
    plans,
    starterMonthlyPrice: starter.monthlyPrice,
    proMonthlyPrice: pro.monthlyPrice,
    agencyMonthlyPrice: agency.monthlyPrice,
    savingsPctRange: `${Math.max(50, saveVsToolsPct - 10)}%–${saveVsToolsPct}%`,
  };
}

// Shared editorial content so PPTX, browser PDF, and server Direct Download PDF stay 100% identical
export const PAIN_POINTS = [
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

export const DNA_PILLARS = [
  {
    num: '01',
    code: 'MARK',
    subtitle: 'Identitas & Jejak Brand',
    accent: PITCH_PAL.orange,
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
    accent: PITCH_PAL.teal,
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
    accent: PITCH_PAL.navy,
    desc: 'Hadir layaknya tim pemasaran lengkap bagi solopreneur sekaligus pusat kendali rapi bagi agensi multi-klien.',
    bullets: [
      'Visual & Carousel Studio HD (7 gaya + AI Auto-Match Drive)',
      'Content Queue, Fokus Hari Ini, Mobile Handoff QR & Teleprompter HP',
      'Cloud Auto-Publish 24/7 via Upstash QStash + Make.com',
      'Shared Workspace Real-Time (Owner · Editor · Viewer per Brand)',
    ],
  },
];

export const MODULES_PART_1 = [
  {
    num: '01',
    name: 'Brand Brain & Visual DNA',
    summary:
      'Pusat memori identitas multi-brand (Bisnis & Personal): USP, audiens, tone of voice, palet warna, font, logo, knowledge base & Pitch Deck otomatis.',
    output: 'Konsistensi 100% di seluruh modul',
  },
  {
    num: '02',
    name: 'Value Proposition Architect',
    summary:
      'Memetakan nilai rasional (cost-per-use), 4 Biaya Kotler, bukti fisik, dan strategi diferensiasi anti-brosur untuk tiap segmen pembeli.',
    output: 'Pesan jualan lebih meyakinkan',
  },
  {
    num: '03',
    name: 'Riset Pasar & Radar Algoritma',
    summary:
      'Menggali Voice of Customer asli (1-klik jadi Hook → Queue), analisis celah kompetitor, matriks keberatan pembeli & tren algoritma terbaru.',
    output: 'Konten berbasis data pasar',
  },
  {
    num: '04',
    name: 'Campaign Orchestrator (1-Klik)',
    summary:
      'Satu perintah menghasilkan paket kampanye lengkap: Brief strategis, sudut pandang konten, materi organik, naskah iklan & kalender tayang.',
    output: 'Hemat 5+ jam riset & drafting',
  },
  {
    num: '05',
    name: 'SEO & Video Script Studio',
    summary:
      'Artikel blog SEO siap ekspor PDF/HTML, naskah YouTube & Reels/TikTok, pengubah artikel ke Reels, hingga berita/YouTube ke antrean konten.',
    output: 'Aset jangka panjang & video viral',
  },
];

export const MODULES_PART_2 = [
  {
    num: '06',
    name: 'Visual & Carousel Studio (Canvas HD)',
    summary:
      '7 gaya desain siap tayang (Carousel 4:5, Poster 1:1, Cover & Story 9:16), AI Auto-Match foto dari Google Drive, serta Review QC Visual otomatis.',
    output: 'Desain on-brand tanpa ribet',
  },
  {
    num: '07',
    name: 'Content Queue, Kalender & Fokus Hari Ini',
    summary:
      'Antrean terpadu multi-brand dengan jadwal WIB, kalender editorial bulanan, Threads Studio, Video Reels Studio, Mobile Handoff QR & Repurpose.',
    output: 'Ritme posting harian terjaga',
  },
  {
    num: '08',
    name: 'Teleprompter + Remote HP & Voiceover AI',
    summary:
      'Baca naskah video mulus di layar dengan kendali kecepatan dari HP (QR Sync), dilengkapi B-Roll Director dan generator Audio Voiceover AI.',
    output: 'Rekam video 3x lebih cepat',
  },
  {
    num: '09',
    name: 'Campaign Analyst, Guardrail & Mode Tim',
    summary:
      'Evaluasi performa iklan & organik (CSV/Screenshot), audit Guardrail klaim/BPOM, serta kolaborasi tim & asisten real-time dengan izin per brand.',
    output: 'Kontrol kualitas & delegasi aman',
  },
];

export const WORKFLOW_STEPS = [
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

export const LOCAL_ADVANTAGES = [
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

export const AUTOMATION_PILLARS = [
  {
    badge: 'ASET VISUAL',
    title: 'Google Drive Media Vault + AI Auto-Match',
    accent: PITCH_PAL.teal,
    points: [
      'Hubungkan folder foto produk/brand di Google Drive langsung per Brand Brain.',
      'AI membaca konteks tiap slide carousel lalu memilih & memasangkan foto paling relevan otomatis.',
      'Foto tetap aman di Google Drive milik klien tanpa perlu unggah berulang-ulang.',
    ],
  },
  {
    badge: 'PENJADWALAN 24/7',
    title: 'Upstash QStash Cloud Scheduler',
    accent: PITCH_PAL.orange,
    points: [
      'Jadwalkan posting hingga beberapa hari ke depan langsung di server Cloud 24/7.',
      'Tetap tayang tepat waktu (WIB) walau laptop dimatikan & browser ditutup.',
      'Dilengkapi pantauan status jadwal, pembatalan 1-klik, dan fitur Recovery Cloud.',
    ],
  },
  {
    badge: 'DISTRIBUSI OTOMATIS',
    title: 'Make.com · n8n · Zapier Multi-Client Routing',
    accent: PITCH_PAL.navy,
    points: [
      'Payload JSON siap pakai (gambar, carousel URLs, video Reels, caption IG & TikTok, tag/kolaborator).',
      'Satu workspace agensi bisa mengarahkan Webhook berbeda otomatis untuk setiap brand klien.',
      'Tersedia Blueprint skenario Make.com siap impor untuk percepat setup operasional.',
    ],
  },
];

export const ECOSYSTEM_APPS = [
  {
    role: '01 · HULU BISNIS & LEAD MAGNET',
    name: 'obee Business Machine',
    accent: PITCH_PAL.orange,
    desc: 'Validasi ide produk, struktur penawaran & Micro-Tool Lead Magnet. Terhubung 2 arah: impor strategi ke MARKETEAM atau ubah konten Queue jadi Micro-Tool 1-klik.',
  },
  {
    role: '02 · PUSAT OTAK & KOMANDO HARIAN',
    name: 'MARKETEAM (Core Hub)',
    accent: PITCH_PAL.navy,
    desc: 'Brand Brain, Riset Pasar, Campaign Orchestrator, SEO, Visual/Carousel Studio, Content Queue, QC Guardrail, Kolaborasi Tim & Auto-Publish 24/7.',
  },
  {
    role: '03 · STUDIO VIDEO KINETIK',
    name: 'KineticFlow',
    accent: PITCH_PAL.teal,
    desc: 'Kirim naskah pendek & hook dari Content Queue 1-klik untuk diolah menjadi video tipografi kinetik yang memikat perhatian di 3 detik pertama.',
  },
  {
    role: '04 · STUDIO MOTION GRAPHIC',
    name: 'obeeMotion',
    accent: PITCH_PAL.teal,
    desc: 'Ubah konsep visual dan script dari MARKETEAM menjadi video animasi & motion graphic profesional tanpa menulis ulang brief.',
  },
  {
    role: '05 · STUDIO KLIP VIDEO PENDEK',
    name: 'CutFlow',
    accent: PITCH_PAL.teal,
    desc: 'Bawa struktur adegan & naskah Reels/TikTok langsung ke CutFlow untuk perakitan dan pemotongan klip video pendek siap tayang.',
  },
];

export const USE_CASES = [
  {
    tag: 'SEGMEN 01 · SOLOPRENEUR & UMKM',
    title: 'Produksi Setara Tim 3 Orang',
    accent: PITCH_PAL.orange,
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
    accent: PITCH_PAL.navy,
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
    accent: PITCH_PAL.teal,
    metrics: "Sinergi Show, Don't Sell + obee Academy",
    points: [
      'Peserta workshop tidak berhenti di slide teori — langsung praktik menyusun Brand Brain & antrean konten bisnisnya sendiri.',
      'Menjadi nilai pembeda kuat pada proposal pelatihan UMKM, kampus, koperasi, dan program inkubasi CSR.',
      'Progres adopsi binaan lebih rapi dan mudah dievaluasi pasca pelatihan.',
    ],
  },
];

export const SECURITY_PILLARS = [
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

export const PARTNERSHIP_TRACKS = [
  {
    track: 'JALUR 01 · B2C & ALUMNI',
    title: 'Langganan Mandiri & Bundling Kelas',
    accent: PITCH_PAL.orange,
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
    accent: PITCH_PAL.navy,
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
    accent: PITCH_PAL.teal,
    ideal: 'Program Binaan UMKM, Korporasi, Kampus & Komunitas',
    bullets: [
      'Paket lisensi massal (25–500+ akun) dengan harga khusus institusi.',
      'Bisa dipadukan dengan kurikulum & workshop praktik obee Academy.',
      'Pendampingan implementasi agar UMKM binaan benar-benar rutin tayang.',
    ],
  },
];

function drawVectorMarketeamLogo(doc: jsPDF, x: number, y: number, size: number) {
  const [nr, ng, nb] = hexToRgb(PITCH_PAL.navy);
  const [or, og, ob] = hexToRgb(PITCH_PAL.orange);
  const [tr, tg, tb] = hexToRgb(PITCH_PAL.teal);

  // Outer navy rounded badge with crisp white frame
  doc.setFillColor(nr, ng, nb);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(size * 0.028);
  doc.roundedRect(x, y, size, size, size * 0.2, size * 0.2, 'FD');

  // Crisp white M monogram made of bold rounded-cap strokes
  const strokeW = size * 0.115;
  const leftX = x + size * 0.24;
  const rightX = x + size * 0.76;
  const midX = x + size * 0.5;
  const topY = y + size * 0.28;
  const botY = y + size * 0.62;
  const valleyY = y + size * 0.48;

  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(strokeW);
  doc.setLineCap('round');
  doc.setLineJoin('round');
  doc.line(leftX, botY, leftX, topY);
  doc.line(leftX, topY, midX, valleyY);
  doc.line(midX, valleyY, rightX, topY);
  doc.line(rightX, topY, rightX, botY);

  // 3 signature ecosystem dots (orange left, orange center, teal right)
  const dotR = size * 0.05;
  doc.setFillColor(or, og, ob);
  doc.circle(leftX, y + size * 0.2, dotR, 'F');
  doc.circle(midX, y + size * 0.31, dotR, 'F');
  doc.setFillColor(tr, tg, tb);
  doc.circle(rightX, y + size * 0.2, dotR, 'F');

  // Brand lockup text inside badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(6.5, size * 8.6));
  doc.setTextColor(255, 255, 255);
  doc.text('MARKETEAM', x + size / 2, y + size * 0.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(3.6, size * 3.4));
  doc.setTextColor(or, og, ob);
  doc.text('MARK · MARKET · TEAM', x + size / 2, y + size * 0.89, { align: 'center' });
}

export function buildMarketeamSaasPitchDeckPdfDoc(data: NormalizedPitchData): {
  doc: jsPDF;
  filename: string;
} {
  const PAL = PITCH_PAL;
  const SLIDE_W = PITCH_SLIDE_W;
  const SLIDE_H = PITCH_SLIDE_H;
  const TOTAL_SLIDES = PITCH_TOTAL_SLIDES;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [SLIDE_W, SLIDE_H],
  });

  const LINE_THIN = 0.014;
  const LINE_MED = 0.022;

  function setFill(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setFillColor(r, g, b);
  }
  function setDraw(hex: string, width = LINE_THIN) {
    const [r, g, b] = hexToRgb(hex);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(width);
  }
  function setInk(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setTextColor(r, g, b);
  }

  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex?: string,
    borderHex?: string,
    radius = 0,
    lineW = LINE_THIN
  ) {
    if (fillHex) setFill(fillHex);
    if (borderHex) setDraw(borderHex, lineW);
    const mode = fillHex && borderHex ? 'FD' : fillHex ? 'F' : 'S';
    if (radius > 0) {
      doc.roundedRect(x, y, w, h, radius, radius, mode);
    } else {
      doc.rect(x, y, w, h, mode);
    }
  }

  function drawText(
    raw: string,
    x: number,
    y: number,
    maxW: number,
    fontSize: number,
    colorHex: string,
    opts?: {
      bold?: boolean;
      italic?: boolean;
      maxLines?: number;
      lineHeight?: number;
      align?: 'left' | 'center' | 'right';
    }
  ): number {
    const clean = cleanPdfText(raw);
    const style =
      opts?.bold && opts?.italic
        ? 'bolditalic'
        : opts?.bold
          ? 'bold'
          : opts?.italic
            ? 'italic'
            : 'normal';
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    setInk(colorHex);

    const lines = doc.splitTextToSize(clean, maxW) as string[];
    const limited = opts?.maxLines ? lines.slice(0, opts.maxLines) : lines;
    if (opts?.maxLines && lines.length > opts.maxLines && limited.length > 0) {
      const last = limited[limited.length - 1];
      if (!last.endsWith('...')) {
        limited[limited.length - 1] = `${last.slice(0, Math.max(6, last.length - 3))}...`;
      }
    }
    const lhIn = (fontSize / 72) * (opts?.lineHeight ?? 1.28);
    const align = opts?.align ?? 'left';
    const tx = align === 'center' ? x + maxW / 2 : align === 'right' ? x + maxW : x;

    limited.forEach((line, idx) => {
      doc.text(line, tx, y + fontSize / 72 + idx * lhIn, { align });
    });
    return y + limited.length * lhIn;
  }

  function drawLogo(x: number, y: number, size: number) {
    if (data.logoDataUrl) {
      try {
        doc.addImage(data.logoDataUrl, 'PNG', x, y, size, size);
        return;
      } catch {
        // fall through to crisp vector logo
      }
    }
    drawVectorMarketeamLogo(doc, x, y, size);
  }

  function addPdfChrome(
    pageNum: number,
    kicker: string,
    title: string,
    subtitle?: string,
    isDark = false
  ) {
    if (pageNum > 1) doc.addPage([SLIDE_W, SLIDE_H], 'landscape');
    rect(0, 0, SLIDE_W, SLIDE_H, isDark ? PAL.navy : PAL.cream);
    rect(0, 0, SLIDE_W, 0.08, PAL.orange);

    drawText(kicker.toUpperCase(), 0.6, 0.24, 10.5, 9.5, isDark ? PAL.orange : PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(title, 0.6, 0.48, 12.1, 21, isDark ? PAL.onDark : PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    if (subtitle) {
      drawText(subtitle, 0.6, 0.94, 12.1, 10.5, isDark ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 2,
      });
    }
    rect(0.6, subtitle ? 1.38 : 1.12, 12.13, 0.015, isDark ? PAL.darkBorder : PAL.border);

    // Footer
    rect(0.6, 7.02, 12.13, 0.012, isDark ? PAL.darkBorder : PAL.border);
    drawText(
      'MARKETEAM SaaS Commercial Pitch Deck  |  Your Mark. Your Market. Your Team.',
      0.6,
      7.1,
      9.4,
      8.5,
      isDark ? PAL.onDarkMuted : PAL.muted,
      { maxLines: 1 }
    );
    drawText(
      `${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`,
      11.2,
      7.1,
      1.53,
      9,
      isDark ? PAL.orange : PAL.navy,
      { bold: true, align: 'right', maxLines: 1 }
    );
  }

  // SLIDE 01 — COVER
  {
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, 0.2, SLIDE_H, PAL.orange);
    rect(9.25, 0, 4.083, SLIDE_H, PAL.navyMid);
    rect(9.25, 0, 0.04, SLIDE_H, PAL.teal);

    drawLogo(10.22, 0.9, 2.15);

    const heroStats = [
      { val: '9 Modul Inti', label: 'Dari Brand Brain hingga Auto-Publish' },
      { val: '40+ Alur AI', label: 'Khusus konteks pasar & bahasa Indonesia' },
      { val: '5 Aplikasi', label: 'Terhubung 1-klik dalam obee Ecosystem' },
      { val: '24/7 Cloud', label: 'Penjadwalan QStash + Make.com + Drive' },
    ];
    heroStats.forEach((st, idx) => {
      const y = 3.4 + idx * 0.88;
      rect(9.6, y, 3.35, 0.74, PAL.navy, PAL.darkBorder, 0.08);
      drawText(st.val, 9.78, y + 0.1, 3.0, 12.5, idx % 2 === 0 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(st.label, 9.78, y + 0.4, 3.0, 8.8, PAL.onDarkMuted, { maxLines: 1 });
    });

    drawText(`COMMERCIAL SAAS PITCH DECK  |  ${data.year}`, 0.75, 0.72, 7.8, 10, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText('MARKETEAM', 0.75, 1.24, 8.1, 42, PAL.onDark, { bold: true, maxLines: 1 });
    drawText('Your Mark. Your Market. Your Team.', 0.75, 2.1, 8.1, 16.5, '5EEAD4', {
      bold: true,
      maxLines: 1,
    });
    rect(0.75, 2.68, 2.1, 0.055, PAL.orange);
    drawText(
      'Marketing Operating System terpadu untuk UMKM, Kreator, Tim Pemasaran, Agensi Multi-Klien & Program Binaan B2B Indonesia.',
      0.75,
      2.98,
      7.9,
      14.5,
      PAL.cream,
      { maxLines: 4, lineHeight: 1.32 }
    );
    drawText(
      'Menyatukan Brand Brain, Riset Pasar, Strategi Kampanye, SEO, Studio Visual Carousel HD, Teleprompter HP, Kolaborasi Tim & Auto-Publish 24/7 dalam satu ruang kerja.',
      0.75,
      4.32,
      7.85,
      11,
      PAL.onDarkMuted,
      { maxLines: 4, lineHeight: 1.32 }
    );

    rect(0.75, 5.82, 7.85, 0.94, PAL.navyMid, PAL.darkBorder, 0.08);
    drawText(`Live Platform: ${data.appUrl}`, 0.98, 5.96, 7.4, 10.5, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      `Mulai dari ${data.starterMonthlyPrice}/bulan  |  Trial Gratis ${TRIAL_DURATION_DAYS} Hari  |  Pembaruan: ${data.dateLabel}`,
      0.98,
      6.32,
      7.4,
      9.5,
      PAL.onDarkMuted,
      { maxLines: 1 }
    );
  }

  // SLIDE 02 — MASALAH PASAR
  {
    addPdfChrome(
      2,
      '01 · Masalah Pasar',
      'Mengapa Mayoritas Pemasaran Digital Gagal Konsisten?',
      'Bisnis & agensi di Indonesia umumnya bukan kekurangan ide - melainkan kelelahan karena tidak punya satu sistem kerja terpadu.'
    );
    PAIN_POINTS.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.62 + row * 2.18;
      rect(x, y, 5.93, 1.98, PAL.white, PAL.border, 0.08);
      rect(x, y, 0.1, 1.98, idx % 2 === 0 ? PAL.coral : PAL.orange);
      drawText(p.tag, x + 0.28, y + 0.16, 5.4, 8.8, PAL.coral, { bold: true, maxLines: 1 });
      drawText(p.title, x + 0.28, y + 0.42, 5.4, 13.5, PAL.ink, { bold: true, maxLines: 1 });
      drawText(p.desc, x + 0.28, y + 0.8, 5.4, 10, PAL.body, { maxLines: 3, lineHeight: 1.28 });
      drawText(`Dampak: ${p.impact}`, x + 0.28, y + 1.54, 5.4, 9.5, PAL.navy, {
        bold: true,
        maxLines: 1,
      });
    });
    rect(0.6, 6.06, 12.13, 0.74, PAL.navy, undefined, 0.08);
    drawText(
      'FAKTA LAPANGAN: Menggunakan 6-8 tools terpisah tanpa memori brand membuat tim menghabiskan 65% waktu untuk koordinasi & revisi ulang, bukan untuk menghasilkan konversi.',
      0.85,
      6.24,
      11.65,
      10.5,
      PAL.onDark,
      { bold: true, maxLines: 2 }
    );
  }

  // SLIDE 03 — SOLUSI & DNA
  {
    addPdfChrome(
      3,
      '02 · Solusi MARKETEAM',
      'Satu Sistem Operasi Pemasaran: MARK -> MARKET -> TEAM',
      'Bukan sekadar alat tulis otomatis - MARKETEAM menyambungkan fondasi identitas, riset pasar, produksi visual, dan eksekusi tim.'
    );
    DNA_PILLARS.forEach((p, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.64;
      const w = 3.88;
      const h = 5.14;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, w, 0.94, p.accent);
      drawText(`${p.num} · ${p.code}`, x + 0.22, y + 0.14, w - 0.44, 17, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(p.subtitle, x + 0.22, y + 0.54, w - 0.44, 10, PAL.cream, { maxLines: 1 });
      drawText(p.desc, x + 0.22, y + 1.12, w - 0.44, 10, PAL.body, {
        maxLines: 3,
        lineHeight: 1.28,
      });
      rect(x + 0.22, y + 2.04, w - 0.44, 0.015, PAL.border);
      p.bullets.forEach((b, bIdx) => {
        drawText(`- ${b}`, x + 0.22, y + 2.2 + bIdx * 0.68, w - 0.44, 9.6, PAL.ink, {
          maxLines: 3,
          lineHeight: 1.24,
        });
      });
    });
  }

  // SLIDE 04 — MODUL 01–05
  {
    addPdfChrome(
      4,
      '03 · Arsitektur 9 Modul Inti (Bagian 1 dari 2)',
      'Modul 01-05: Fondasi Brand, Riset Pasar & Mesin Strategi',
      'Setiap modul membaca langsung memori Brand Brain sehingga hasil strategi, copy, dan script selalu konsisten.'
    );
    MODULES_PART_1.forEach((m, idx) => {
      const y = 1.58 + idx * 1.04;
      rect(0.6, y, 12.13, 0.92, PAL.white, PAL.border, 0.08);
      rect(0.76, y + 0.16, 0.64, 0.6, idx % 2 === 0 ? PAL.navy : PAL.teal, undefined, 0.08);
      drawText(m.num, 0.76, y + 0.32, 0.64, 13.5, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(m.name, 1.58, y + 0.12, 7.9, 12.5, PAL.ink, { bold: true, maxLines: 1 });
      drawText(m.summary, 1.58, y + 0.4, 8.1, 9.4, PAL.body, { maxLines: 2, lineHeight: 1.22 });
      rect(9.85, y + 0.22, 2.68, 0.48, idx % 2 === 0 ? PAL.orangeBg : PAL.tealBg, undefined, 0.06);
      drawText(m.output, 9.93, y + 0.36, 2.52, 8.8, idx % 2 === 0 ? PAL.orange : PAL.teal, {
        bold: true,
        align: 'center',
        maxLines: 2,
      });
    });
  }

  // SLIDE 05 — MODUL 06–09
  {
    addPdfChrome(
      5,
      '04 · Arsitektur 9 Modul Inti (Bagian 2 dari 2)',
      'Modul 06-09: Studio Visual, Antrean Tayang, Video & Kolaborasi',
      'Dari desain carousel HD, rekaman Teleprompter HP, hingga evaluasi data iklan dan manajemen tim multi-brand.'
    );
    MODULES_PART_2.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.64 + row * 2.58;
      const w = 5.93;
      const h = 2.38;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x + 0.22, y + 0.22, 0.64, 0.46, idx % 2 === 0 ? PAL.orange : PAL.navy, undefined, 0.06);
      drawText(m.num, x + 0.22, y + 0.34, 0.64, 12.5, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(m.name, x + 1.0, y + 0.3, w - 1.2, 13, PAL.ink, { bold: true, maxLines: 2 });
      drawText(m.summary, x + 0.22, y + 0.86, w - 0.44, 10, PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });
      rect(x + 0.22, y + 1.84, w - 0.44, 0.36, PAL.tealBg, undefined, 0.06);
      drawText(`Nilai Utama: ${m.output}`, x + 0.34, y + 1.94, w - 0.68, 9.2, PAL.teal, {
        bold: true,
        maxLines: 1,
      });
    });
  }

  // SLIDE 06 — ALUR KERJA 15 MENIT
  {
    addPdfChrome(
      6,
      '05 · Kecepatan Eksekusi Harian',
      'Dari Ide Mentah ke Konten Siap Tayang dalam 15 Menit',
      'Alur kerja berurutan tanpa pindah-pindah aplikasi - memotong waktu produksi dari 6-8 jam menjadi hitungan menit.'
    );
    rect(1.2, 2.36, 10.9, 0.045, PAL.orange);
    WORKFLOW_STEPS.forEach((st, idx) => {
      const x = 0.6 + idx * 2.47;
      const y = 1.84;
      const w = 2.26;
      const h = 3.28;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      setFill(idx === 4 ? PAL.teal : PAL.navy);
      setDraw(PAL.orange, LINE_MED);
      doc.circle(x + 1.13, y + 0.54, 0.34, 'FD');
      drawText(st.step, x + 0.78, y + 0.42, 0.7, 13, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(st.time.toUpperCase(), x + 0.14, y + 1.04, w - 0.28, 8.8, PAL.orange, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(st.title, x + 0.14, y + 1.32, w - 0.28, 11.8, PAL.ink, {
        bold: true,
        align: 'center',
        maxLines: 2,
      });
      drawText(st.desc, x + 0.16, y + 1.9, w - 0.32, 9.4, PAL.body, {
        align: 'center',
        maxLines: 4,
        lineHeight: 1.26,
      });
    });

    rect(0.6, 5.44, 5.9, 1.34, PAL.coralBg, PAL.coral, 0.1);
    drawText('CARA LAMA (TERCECER DI BANYAK APPS)', 0.84, 5.58, 5.4, 9.2, PAL.coral, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      '6-8 jam per paket konten | Copy-paste manual antar ChatGPT, Canva, Google Docs, Spreadsheet, Trello & WhatsApp | Risiko salah brand & jadwal terlewat tinggi.',
      0.84,
      5.88,
      5.4,
      9.6,
      PAL.body,
      { maxLines: 3, lineHeight: 1.28 }
    );

    rect(6.83, 5.44, 5.9, 1.34, PAL.tealBg, PAL.teal, 0.1);
    drawText('DENGAN MARKETEAM (1 RUANG KERJA TERPADU)', 7.07, 5.58, 5.4, 9.2, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      '15-25 menit dari ide hingga terjadwal | Semua modul tersambung ke Brand Brain yang sama | Visual HD, QC Guardrail & Auto-Publish 24/7 berjalan dalam satu alur.',
      7.07,
      5.88,
      5.4,
      9.6,
      PAL.ink,
      { maxLines: 3, lineHeight: 1.28 }
    );
  }

  // SLIDE 07 — KEUNGGULAN LOKAL INDONESIA
  {
    addPdfChrome(
      7,
      '06 · Keunggulan Lokal Indonesia',
      'Dirancang Khusus untuk Realitas Bisnis & Kreator Nusantara',
      'Keunggulan strategis yang tidak dimiliki SaaS generik luar negeri - langsung relevan dari hari pertama dipakai.'
    );
    LOCAL_ADVANTAGES.forEach((adv, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.6 + col * 4.12;
      const y = 1.64 + row * 2.58;
      const w = 3.88;
      const h = 2.38;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      drawText(adv.num, x + 0.22, y + 0.18, 0.6, 15, idx % 2 === 0 ? PAL.orange : PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(adv.title, x + 0.22, y + 0.56, w - 0.44, 12.2, PAL.ink, {
        bold: true,
        maxLines: 2,
      });
      drawText(adv.desc, x + 0.22, y + 1.12, w - 0.44, 9.6, PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });
  }

  // SLIDE 08 — OTOMASI & CLOUD
  {
    addPdfChrome(
      8,
      '07 · Infrastruktur Otomasi & Cloud',
      'Integrasi Google Drive, QStash 24/7 & Make.com Multi-Klien',
      'Menghubungkan bank foto bisnis, penjadwalan server 24/7, dan distribusi otomatis lintas platform sosial media.'
    );
    AUTOMATION_PILLARS.forEach((ap, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.64;
      const w = 3.88;
      const h = 4.3;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, w, 0.1, ap.accent);
      drawText(ap.badge, x + 0.22, y + 0.22, w - 0.44, 8.8, ap.accent, {
        bold: true,
        maxLines: 1,
      });
      drawText(ap.title, x + 0.22, y + 0.48, w - 0.44, 13, PAL.ink, {
        bold: true,
        maxLines: 2,
      });
      ap.points.forEach((pt, pIdx) => {
        drawText(`- ${pt}`, x + 0.22, y + 1.24 + pIdx * 0.94, w - 0.44, 9.6, PAL.body, {
          maxLines: 4,
          lineHeight: 1.26,
        });
      });
    });
    rect(0.6, 6.14, 12.13, 0.68, PAL.navy, undefined, 0.08);
    drawText(
      'ALUR OTOMATIS: Google Drive Foto -> Visual Studio HD -> Upstash QStash 24/7 -> Make.com Webhook -> IG | FB | TikTok | Threads',
      0.8,
      6.36,
      11.73,
      10.2,
      '5EEAD4',
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 09 — EKOSISTEM 5 APLIKASI
  {
    addPdfChrome(
      9,
      '08 · Ekosistem Terintegrasi',
      'Sinergi 5 Aplikasi dalam Satu Rantai Nilai Kreatif',
      'MARKETEAM menjadi pusat komando yang terhubung 1-klik ke obee Business Machine dan 3 studio video spesialis.'
    );
    [ECOSYSTEM_APPS[0], ECOSYSTEM_APPS[1]].forEach((app, idx) => {
      const x = 0.6 + idx * 6.2;
      const y = 1.62;
      const w = 5.93;
      const h = 2.26;
      const isCore = idx === 1;
      rect(
        x,
        y,
        w,
        h,
        isCore ? PAL.navy : PAL.white,
        isCore ? PAL.orange : PAL.border,
        0.1,
        isCore ? LINE_MED : LINE_THIN
      );
      drawText(app.role, x + 0.24, y + 0.2, w - 0.48, 8.8, PAL.orange, { bold: true, maxLines: 1 });
      drawText(app.name, x + 0.24, y + 0.48, w - 0.48, 16, isCore ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.desc, x + 0.24, y + 0.96, w - 0.48, 10, isCore ? PAL.onDarkMuted : PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });

    [ECOSYSTEM_APPS[2], ECOSYSTEM_APPS[3], ECOSYSTEM_APPS[4]].forEach((app, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 4.14;
      const w = 3.88;
      const h = 2.62;
      rect(x, y, w, h, PAL.white, PAL.teal, 0.1);
      rect(x, y, w, 0.08, PAL.teal);
      drawText(app.role, x + 0.22, y + 0.22, w - 0.44, 8.4, PAL.teal, { bold: true, maxLines: 1 });
      drawText(app.name, x + 0.22, y + 0.48, w - 0.44, 15, PAL.ink, { bold: true, maxLines: 1 });
      drawText(app.desc, x + 0.22, y + 0.96, w - 0.44, 9.6, PAL.body, {
        maxLines: 5,
        lineHeight: 1.28,
      });
    });
  }

  // SLIDE 10 — PERBANDINGAN BIAYA
  {
    addPdfChrome(
      10,
      '09 · Analisis ROI & Efisiensi Biaya',
      'Jauh Lebih Hemat Dibanding Gabungan Tools & Tim Terpisah',
      'Perbandingan realistis biaya bulanan bisnis/agensi yang merakit 6-7 tools sendiri versus 1 ruang kerja MARKETEAM.'
    );
    const colX = [0.6, 3.8, 8.33];
    const colW = [3.2, 4.53, 4.4];
    const tableRows = [
      {
        c1: 'KEBUTUHAN OPERASIONAL',
        c2: 'TOOLS TERPISAH / LANGGANAN GLOBAL',
        c3: 'MARKETEAM (ALL-IN-ONE)',
        isHeader: true,
      },
      {
        c1: 'AI Copywriter, Riset & SEO',
        c2: 'Rp 320.000 - Rp 950.000 / bln (ChatGPT/Jasper/SEO)',
        c3: 'Termasuk (Brand Brain + 40+ Alur AI)',
      },
      {
        c1: 'Desain Carousel & Visual Brand',
        c2: 'Rp 150.000 - Rp 450.000 / bln (Canva Pro/Teams)',
        c3: 'Termasuk (7 Gaya HD + AI Auto-Match Drive)',
      },
      {
        c1: 'Scheduler & Multi-Brand Calendar',
        c2: 'Rp 450.000 - Rp 1.200.000 / bln (Buffer/Hootsuite)',
        c3: 'Termasuk (Kalender + QStash 24/7 + Make)',
      },
      {
        c1: 'Teleprompter + Voiceover AI',
        c2: 'Rp 350.000 - Rp 700.000 / bln (App Video + TTS)',
        c3: 'Termasuk (Teleprompter Remote HP + VO AI)',
      },
      {
        c1: 'Konteks Indonesia & Guardrail BPOM',
        c2: 'Tidak tersedia - harus audit manual',
        c3: 'Terpasang bawaan + Pembayaran Rupiah',
      },
      {
        c1: 'TOTAL ESTIMASI BIAYA / BULAN',
        c2: 'Rp 1.800.000 - Rp 3.500.000+ / bln (Belum SDM Rp 4-12 jt)',
        c3: `Mulai ${data.starterMonthlyPrice} - ${data.proMonthlyPrice} / bln (Hemat ${data.savingsPctRange})`,
        isTotal: true,
      },
    ];

    let curY = 1.62;
    tableRows.forEach((r) => {
      const rh = r.isHeader ? 0.5 : r.isTotal ? 0.92 : 0.62;
      if (r.isHeader) {
        rect(colX[0], curY, colW[0], rh, PAL.navy, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.navy, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.teal, PAL.border);
        drawText(r.c1, colX[0] + 0.14, curY + 0.16, colW[0] - 0.28, 9.2, PAL.onDark, { bold: true });
        drawText(r.c2, colX[1] + 0.14, curY + 0.16, colW[1] - 0.28, 9.2, PAL.onDark, { bold: true });
        drawText(r.c3, colX[2] + 0.14, curY + 0.16, colW[2] - 0.28, 9.2, PAL.onDark, { bold: true });
      } else if (r.isTotal) {
        rect(colX[0], curY, colW[0], rh, PAL.creamDeep, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.coralBg, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.tealBg, PAL.border);
        drawText(r.c1, colX[0] + 0.14, curY + 0.26, colW[0] - 0.28, 10, PAL.ink, { bold: true });
        drawText(r.c2, colX[1] + 0.14, curY + 0.22, colW[1] - 0.28, 9.6, PAL.coral, {
          bold: true,
          maxLines: 2,
        });
        drawText(r.c3, colX[2] + 0.14, curY + 0.22, colW[2] - 0.28, 10, PAL.teal, {
          bold: true,
          maxLines: 2,
        });
      } else {
        rect(colX[0], curY, colW[0], rh, PAL.white, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.white, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.white, PAL.border);
        drawText(r.c1, colX[0] + 0.14, curY + 0.2, colW[0] - 0.28, 9.5, PAL.ink, { bold: true });
        drawText(r.c2, colX[1] + 0.14, curY + 0.2, colW[1] - 0.28, 9.4, PAL.body, { maxLines: 2 });
        drawText(r.c3, colX[2] + 0.14, curY + 0.2, colW[2] - 0.28, 9.4, PAL.teal, {
          bold: true,
          maxLines: 2,
        });
      }
      curY += rh;
    });

    drawText(
      `Catatan: Harga di atas tersinkronisasi langsung dengan konfigurasi paket aktif MARKETEAM per ${data.dateLabel}.`,
      0.6,
      6.42,
      12.13,
      9,
      PAL.muted,
      { italic: true, maxLines: 1 }
    );
  }

  // SLIDE 11 — SKEMA PAKET SAAS (LIVE BILLING)
  {
    addPdfChrome(
      11,
      '10 · Skema Paket Langganan SaaS',
      'Pilihan Paket Fleksibel untuk Solopreneur, Tim & Agensi',
      `Harga live tersinkronisasi dari pengaturan billing resmi MARKETEAM (${data.dateLabel}) - tanpa biaya tersembunyi.`
    );
    data.plans.forEach((plan, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.6;
      const w = 3.88;
      const h = 4.48;
      const isPop = plan.id === 'pro';

      rect(
        x,
        y,
        w,
        h,
        isPop ? PAL.navy : PAL.white,
        isPop ? PAL.orange : PAL.border,
        0.1,
        isPop ? LINE_MED : LINE_THIN
      );
      if (plan.badgeText || isPop) {
        rect(x + 2.22, y + 0.16, 1.46, 0.26, PAL.orange, undefined, 0.06);
        drawText((plan.badgeText || 'Populer').toUpperCase(), x + 2.22, y + 0.22, 1.46, 7.8, PAL.onDark, {
          bold: true,
          align: 'center',
          maxLines: 1,
        });
      }
      drawText(plan.name.toUpperCase(), x + 0.22, y + 0.18, 1.9, 13.5, isPop ? PAL.orange : PAL.navy, {
        bold: true,
        maxLines: 1,
      });
      drawText(plan.audienceLabel, x + 0.22, y + 0.48, w - 0.44, 8.8, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 2,
      });
      drawText(`${plan.monthlyPrice} / bln`, x + 0.22, y + 0.86, w - 0.44, 17.5, isPop ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(
        `Tahunan: ${plan.yearlyPrice}/thn (${plan.yearlySaveLabel})`,
        x + 0.22,
        y + 1.24,
        w - 0.44,
        8.4,
        isPop ? '5EEAD4' : PAL.teal,
        { bold: true, maxLines: 1 }
      );
      rect(x + 0.22, y + 1.56, w - 0.44, 0.64, isPop ? PAL.navyMid : PAL.cream, undefined, 0.06);
      drawText(
        `${plan.monthlyCreditLimit} Kredit AI/bln | ${plan.maxBrands} Brand | ${plan.maxTeamMembers} Tim`,
        x + 0.3,
        y + 1.66,
        w - 0.6,
        8.4,
        isPop ? PAL.onDark : PAL.ink,
        { bold: true, maxLines: 1 }
      );
      drawText(plan.webhookLabel, x + 0.3, y + 1.92, w - 0.6, 8.2, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 1,
      });

      plan.highlights.forEach((hl, hIdx) => {
        drawText(`[v] ${hl}`, x + 0.22, y + 2.34 + hIdx * 0.41, w - 0.44, 8.6, isPop ? PAL.onDarkMuted : PAL.body, {
          maxLines: 2,
          lineHeight: 1.2,
        });
      });
    });

    rect(0.6, 6.24, 12.13, 0.6, PAL.tealBg, PAL.teal, 0.08);
    drawText(
      `TRIAL GRATIS ${TRIAL_DURATION_DAYS} HARI (${TRIAL_CREDIT_LIMIT} Kredit AI, Tanpa Kartu Kredit)  |  Pembayaran Lokal via Mayar, Lynk.id & Aktivasi Cepat WhatsApp`,
      0.8,
      6.44,
      11.73,
      9.6,
      PAL.teal,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 12 — USE CASES & ROI
  {
    addPdfChrome(
      12,
      '11 · Dampak Nyata per Segmen',
      'Siapa yang Paling Cepat Merasakan ROI dari MARKETEAM?',
      'Dirancang adaptif untuk tiga skala pengguna: pemilik usaha mandiri, agensi multi-klien, hingga institusi pelatihan.'
    );
    USE_CASES.forEach((uc, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.64;
      const w = 3.88;
      const h = 5.14;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      drawText(uc.tag, x + 0.22, y + 0.22, w - 0.44, 8.4, uc.accent, { bold: true, maxLines: 1 });
      drawText(uc.title, x + 0.22, y + 0.48, w - 0.44, 14, PAL.ink, { bold: true, maxLines: 2 });
      rect(
        x + 0.22,
        y + 1.12,
        w - 0.44,
        0.44,
        idx === 0 ? PAL.orangeBg : idx === 1 ? PAL.cream : PAL.tealBg,
        undefined,
        0.06
      );
      drawText(uc.metrics, x + 0.3, y + 1.26, w - 0.6, 9.6, uc.accent, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      uc.points.forEach((pt, pIdx) => {
        drawText(`- ${pt}`, x + 0.22, y + 1.76 + pIdx * 1.04, w - 0.44, 9.6, PAL.body, {
          maxLines: 4,
          lineHeight: 1.28,
        });
      });
    });
  }

  // SLIDE 13 — KEAMANAN & CLOUD
  {
    addPdfChrome(
      13,
      '12 · Keamanan & Kesiapan Enterprise',
      'Fondasi Cloud yang Aman untuk Data Brand & Klien Agensi',
      'Arsitektur multi-tenant yang menjaga privasi strategi bisnis Anda, mendukung kolaborasi tim, dan siap digunakan di HP maupun laptop.'
    );
    SECURITY_PILLARS.forEach((sp, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.64 + row * 2.28;
      const w = 5.93;
      const h = 2.06;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, 0.12, h, idx % 2 === 0 ? PAL.teal : PAL.navy);
      drawText(`0${idx + 1}`, x + 0.3, y + 0.2, 0.6, 13, PAL.orange, { bold: true, maxLines: 1 });
      drawText(sp.title, x + 0.3, y + 0.5, w - 0.5, 13, PAL.ink, { bold: true, maxLines: 1 });
      drawText(sp.desc, x + 0.3, y + 0.94, w - 0.5, 10, PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });
    rect(0.6, 6.22, 12.13, 0.6, PAL.creamDeep, PAL.border, 0.08);
    drawText(
      'TERUJI DI PRODUKSI HARIAN: Google Firebase Auth | Cloud Firestore Multi-Tenant | Vercel Serverless | Upstash QStash 24/7 | PWA Mobile & Desktop',
      0.8,
      6.42,
      11.73,
      9.2,
      PAL.navy,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 14 — KERJA SAMA B2C / AGENSI / B2B
  {
    addPdfChrome(
      14,
      '13 · Model Kemitraan & Kolaborasi',
      'Tiga Jalur Kerja Sama: B2C, Agensi & Institusi B2B / CSR',
      'Pilih skema adopsi yang paling sesuai dengan kebutuhan bisnis, tim kreatif, atau program pemberdayaan UMKM Anda.'
    );
    PARTNERSHIP_TRACKS.forEach((tr, idx) => {
      const x = 0.6 + idx * 4.12;
      const y = 1.64;
      const w = 3.88;
      const h = 5.1;
      rect(x, y, w, h, PAL.white, tr.accent, 0.1, LINE_MED);
      rect(x, y, w, 0.88, tr.accent);
      drawText(tr.track, x + 0.22, y + 0.14, w - 0.44, 8.4, PAL.cream, { bold: true, maxLines: 1 });
      drawText(tr.title, x + 0.22, y + 0.4, w - 0.44, 12.8, PAL.onDark, {
        bold: true,
        maxLines: 2,
      });
      drawText(`Cocok untuk: ${tr.ideal}`, x + 0.22, y + 1.06, w - 0.44, 9.2, PAL.navy, {
        bold: true,
        maxLines: 2,
      });
      rect(x + 0.22, y + 1.6, w - 0.44, 0.015, PAL.border);
      tr.bullets.forEach((b, bIdx) => {
        drawText(`[v] ${b}`, x + 0.22, y + 1.8 + bIdx * 0.96, w - 0.44, 9.6, PAL.body, {
          maxLines: 4,
          lineHeight: 1.28,
        });
      });
    });
  }

  // SLIDE 15 — PENUTUP & CTA
  {
    doc.addPage([SLIDE_W, SLIDE_H], 'landscape');
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, SLIDE_W, 0.1, PAL.orange);

    drawLogo(0.72, 0.56, 1.05);

    drawText('LANGKAH SELANJUTNYA  |  MULAI HARI INI', 1.98, 0.66, 9.5, 10, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      'Siap Mengubah Pemasaran Anda Menjadi Sistem yang Konsisten?',
      1.98,
      0.98,
      10.6,
      21.5,
      PAL.onDark,
      { bold: true, maxLines: 2 }
    );

    const nextSteps = [
      {
        num: '01',
        title: `Coba Trial Gratis ${TRIAL_DURATION_DAYS} Hari`,
        desc: `Masuk langsung ke ${data.appUrl}, isi 1 Brand Brain bisnis Anda & rasakan alur MARK -> MARKET -> TEAM tanpa kartu kredit.`,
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
      rect(
        x,
        y,
        w,
        h,
        PAL.navyMid,
        idx === 1 ? PAL.orange : PAL.darkBorder,
        0.1,
        idx === 1 ? LINE_MED : LINE_THIN
      );
      drawText(ns.num, x + 0.24, y + 0.2, 0.6, 16, idx === 1 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(ns.title, x + 0.24, y + 0.62, w - 0.48, 13.5, PAL.onDark, {
        bold: true,
        maxLines: 2,
      });
      drawText(ns.desc, x + 0.24, y + 1.2, w - 0.48, 9.8, PAL.onDarkMuted, {
        maxLines: 5,
        lineHeight: 1.28,
      });
    });

    rect(0.72, 5.08, 11.9, 1.62, PAL.white, undefined, 0.1);
    drawText('KONTAK RESMI & AKTIVASI MARKETEAM', 1.0, 5.24, 6.5, 9, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(`Platform Live: ${data.appUrl}`, 1.0, 5.56, 7.2, 12.2, PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    drawText(`WhatsApp Konsultasi & Aktivasi: ${data.whatsappDisplay}`, 1.0, 5.94, 7.2, 10.5, PAL.body, {
      maxLines: 1,
    });
    drawText(
      data.announcementNote
        ? `Info Promo / Catatan: ${data.announcementNote}`
        : 'Ekosistem Resmi: MARKETEAM | obee Business Machine | obee Academy | obeecreatives',
      1.0,
      6.28,
      11.3,
      9.2,
      PAL.muted,
      { maxLines: 1 }
    );

    rect(8.65, 5.36, 3.65, 0.78, PAL.orange, undefined, 0.08);
    drawText('Your Mark. Your Market. Your Team.', 8.75, 5.64, 3.45, 11.2, PAL.onDark, {
      bold: true,
      align: 'center',
      maxLines: 1,
    });

    drawText(`15 / ${TOTAL_SLIDES}`, 11.2, 7.08, 1.53, 9, PAL.orange, {
      bold: true,
      align: 'right',
      maxLines: 1,
    });
  }

  const filename = `MARKETEAM-SaaS-Commercial-Pitch-Deck-${data.dateLabel}.pdf`;
  return { doc, filename };
}

export function generateMarketeamSaasPitchDeckPdfBuffer(options?: {
  billingConfig?: SaasBillingConfig | null;
  appUrl?: string;
  logoDataUrl?: string;
  whatsappOverride?: string;
}): { buffer: Buffer; filename: string } {
  const data = normalizePitchData(options ?? {});
  const { doc, filename } = buildMarketeamSaasPitchDeckPdfDoc(data);
  const arrayBuffer = doc.output('arraybuffer');
  return {
    buffer: Buffer.from(arrayBuffer),
    filename,
  };
}
