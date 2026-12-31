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

export const PITCH_TOTAL_SLIDES = 16;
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
  body: '263447',
  muted: '4B5B70',
  border: 'D7CEC0',
  darkBorder: '3C5C87',
  onDark: 'FFFFFF',
  onDarkMuted: 'DDE6F2',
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
  if (level === 'dedicated') return 'Auto-Publish IG + TikTok Multi-Klien';
  if (level === 'scheduled') return 'Auto-Publish IG + TikTok (QStash 24/7)';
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
      ).slice(0, 4),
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
    savingsPctRange: `${Math.max(50, saveVsToolsPct - 10)}%-${saveVsToolsPct}%`,
  };
}

// Shared editorial content (concise, concrete, verified against live codebase features)
export const PAIN_POINTS = [
  {
    tag: '01 | LEMAH DI MARK',
    title: 'Identitas Brand Tidak Konsisten',
    desc: 'Warna, gaya bahasa, dan pesan berubah-ubah sehingga audiens sulit mengenali ciri khas bisnis Anda.',
    impact: 'Sulit diingat & kalah percaya dari kompetitor.',
  },
  {
    tag: '02 | LEMAH DI MARKET',
    title: 'Rajin Posting Tapi Sepi Leads',
    desc: 'Konten dibuat asal tebak tanpa riset audiens, A/B hook, atau data postingan mana yang benar-benar menang.',
    impact: 'Tenaga habis, tapi penjualan tidak naik.',
  },
  {
    tag: '03 | LEMAH DI TEAM',
    title: 'Tercecer di Banyak Aplikasi',
    desc: 'Riset, desain, teleprompter, dan jadwal tersebar di 6-8 tools terpisah sehingga sulit didelegasikan.',
    impact: 'Ritme konten sering bolong di minggu ke-2.',
  },
  {
    tag: '04 | PASCA PELATIHAN / AGENSI',
    title: 'Paham Teori Tapi Macet Eksekusi',
    desc: 'UMKM alumni kelas & tim agensi kewalahan menjaga kualitas saat menangani banyak brand setiap pekan.',
    impact: 'Kualitas turun & retensi klien melemah.',
  },
];

export const DNA_PILLARS = [
  {
    num: '01',
    code: 'MARK',
    subtitle: 'Identitas & Jejak Brand',
    accent: PITCH_PAL.orange,
    desc: 'Kunci jati diri bisnis sekali agar setiap aset selalu selaras.',
    bullets: [
      'Brand Brain Bisnis, Personal & Komunitas',
      'Ekstrak DNA dari URL Web & PDF Brandbook',
      'Brand Character Assets & Value Proposition',
      'Pitch Deck 12 Slide & Brand Playbook A4',
    ],
  },
  {
    num: '02',
    code: 'MARKET',
    subtitle: 'Riset, A/B Hook & Konversi',
    accent: PITCH_PAL.teal,
    desc: 'Ubah keunggulan brand jadi pesan tajam yang terus belajar dari data.',
    bullets: [
      'Riset Pasar, Kompetitor & Voice of Customer',
      '3 Varian A/B Hook Otomatis di Campaign Studio',
      'Closed-Loop KPI Log (Winning / Underperform)',
      'SEO Studio, Video Script & News/YT-to-Content',
    ],
  },
  {
    num: '03',
    code: 'TEAM',
    subtitle: 'Eksekusi Visual & Auto-Publish',
    accent: PITCH_PAL.navy,
    desc: 'Pusat kerja rapi untuk pemilik usaha maupun agensi multi-klien.',
    bullets: [
      '29 Layout Carousel & Story 9:16 HD + Drive',
      'Auto-Publish IG + TikTok (QStash 24/7)',
      'Bulk Auto-Schedule, Teleprompter & QR HP',
      'Laporan Klien Siap Cetak & Izin Per Brand',
    ],
  },
];

export const MODULES_PART_1 = [
  {
    num: '01',
    name: 'Brand Brain, Character Assets & Visual DNA',
    summary:
      'Memori identitas multi-brand: USP, audiens, tone, warna, font, logo, aset karakter konsisten & Pitch Deck otomatis.',
    output: 'Konsisten di semua modul',
  },
  {
    num: '02',
    name: 'Value Proposition Architect',
    summary:
      'Petakan nilai rasional (cost-per-use), 4 Biaya Kotler, bukti fisik, dan diferensiasi anti-brosur untuk tiap segmen.',
    output: 'Pesan jual lebih tajam',
  },
  {
    num: '03',
    name: 'Riset Pasar, Radar & Winning Memory',
    summary:
      'Gali Voice of Customer asli, analisis kompetitor, & otomatis baca pola konten pemenang dari log performa.',
    output: 'Konten berbasis data nyata',
  },
  {
    num: '04',
    name: 'Campaign Orchestrator + A/B Hook',
    summary:
      '1 klik hasilkan brief, sudut pandang, 3 varian A/B Hook 0-3 dtk, caption organik, naskah iklan & kalender.',
    output: 'Hemat 5+ jam riset',
  },
  {
    num: '05',
    name: 'SEO, Video Script & News/YT-to-Content',
    summary:
      'Artikel SEO siap PDF/HTML, skrip Reels/TikTok, Photo-to-Video Prompt, serta berita/YouTube ke antrean konten.',
    output: 'Aset SEO & video cepat',
  },
];

export const MODULES_PART_2 = [
  {
    num: '06',
    name: 'Visual Studio HD (29 Layout)',
    summary:
      '29 layout Carousel 4:5, Poster 1:1 & Story 9:16 (Before-After, News Card, Quote, Poll), AI Auto-Match Drive & Audit QC Visual.',
    output: 'Desain on-brand instan',
  },
  {
    num: '07',
    name: 'Content Queue, Bulk & Multi-Kanal',
    summary:
      'Jadwal WIB, Bulk Auto-Schedule, Bulk Pindah Brand, Threads, Facebook Editorial, Tag/IG Collab & QR Handoff ke HP.',
    output: 'Ritme tayang harian rapi',
  },
  {
    num: '08',
    name: 'Teleprompter, B-Roll & Voiceover AI',
    summary:
      'Baca naskah mulus dengan kendali kecepatan dari HP (QR Sync), B-Roll Director, Photo Prompt Director & Voiceover AI.',
    output: 'Rekam video jauh lebih cepat',
  },
  {
    num: '09',
    name: 'KPI Loop, Guardrail & Laporan Klien',
    summary:
      'Log KPI pasca tayang (auto-tag Winning), audit klaim/BPOM, izin tim per brand & Client Report siap cetak/kirim.',
    output: 'Evaluasi & delegasi aman',
  },
];

export const NEW_FEATURES_HIGHLIGHTS = [
  {
    tag: 'FITUR BARU 01 | CLOSED-LOOP AI (FLSR)',
    title: 'Konten Semakin Pintar dari Data Sendiri',
    accent: PITCH_PAL.orange,
    points: [
      'A/B Testing Hook: otomatis 3 variasi pembuka di setiap konsep kampanye.',
      'Log KPI Pasca Tayang: tandai otomatis konten Winning & Underperform.',
      'Umpan balik mengalir ke Campaign Studio & Research Radar berikutnya.',
    ],
  },
  {
    tag: 'FITUR BARU 02 | AUTO-PUBLISH TIKTOK',
    title: '1 Klik Tayang IG Reels + TikTok 24/7',
    accent: PITCH_PAL.teal,
    points: [
      'Payload video otomatis kirim IG Reels & TikTok dengan caption terpisah.',
      'Terhubung mulus ke Upstash QStash 24/7, Make.com, n8n & Zapier.',
      'Dilengkapi fitur Instagram Tag & Collaborator lintas akun.',
    ],
  },
  {
    tag: 'FITUR BARU 03 | 29 LAYOUT VISUAL HD',
    title: 'Editorial Majalah, Before-After & Story',
    accent: PITCH_PAL.navy,
    points: [
      '29 layout: News Card, Before-After, Quote, Big Stat, Magazine Cover.',
      'Format Story interaktif: Poll/Quiz, Versus, Q&A, Teaser Link & Diary.',
      'Brand Character Assets menjaga wajah & gaya tokoh tetap konsisten.',
    ],
  },
  {
    tag: 'FITUR BARU 04 | OPERASIONAL AGENSI',
    title: 'Cepat Kelola Banyak Brand & Laporan',
    accent: PITCH_PAL.teal,
    points: [
      'Bulk Auto-Schedule & Bulk Transfer konten lintas brand klien.',
      'Photo-to-Video Prompt & Facebook Editorial langsung dari antrean.',
      'Client Report Print Modal: laporan performa rapi siap kirim klien.',
    ],
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    time: 'Setup 1x',
    title: 'Brand Brain',
    desc: 'Input URL web, PDF brand & foto Drive sekali saja.',
  },
  {
    step: '02',
    time: '2 Menit',
    title: 'Riset & Hook',
    desc: 'Gali VoC & buat 3 varian A/B Hook siap pakai.',
  },
  {
    step: '03',
    time: '5 Menit',
    title: 'Visual 29 Layout',
    desc: 'Render carousel 4:5 HD + foto Drive otomatis.',
  },
  {
    step: '04',
    time: '3 Menit',
    title: 'QC & Approval',
    desc: 'Audit BPOM/klaim, polish caption & izin tim.',
  },
  {
    step: '05',
    time: '1 Menit',
    title: 'Tayang & KPI',
    desc: 'Auto-Publish IG + TikTok lalu catat log Winning.',
  },
];

export const LOCAL_ADVANTAGES = [
  {
    num: '01',
    title: 'Standar Waktu WIB',
    desc: 'Penjadwalan, Fokus Hari Ini & Bulk Schedule dikalibrasi penuh ke jam prime-time audiens Indonesia (WIB).',
  },
  {
    num: '02',
    title: 'Guardrail BPOM & Halal',
    desc: 'Audit otomatis cegah overclaim medis pada F&B, skincare & herbal agar aman dari banned iklan.',
  },
  {
    num: '03',
    title: 'Bahasa Indonesia Natural',
    desc: 'Naskah luwes seperti praktisi Nusantara - bebas terjemahan kaku atau kalimat brosur klise.',
  },
  {
    num: '04',
    title: 'Bayar Rupiah: Mayar & Lynk.id',
    desc: 'Dukung QRIS, VA & e-Wallet lokal plus konfirmasi WhatsApp - tanpa kartu kredit dolar.',
  },
  {
    num: '05',
    title: 'Mobile-First: QR & Remote HP',
    desc: 'Kirim aset ke HP lewat QR Code untuk posting organik & kendalikan Teleprompter dari smartphone.',
  },
  {
    num: '06',
    title: 'Multi-Kanal Favorit Lokal',
    desc: 'Siap untuk IG (Reels, Carousel, Story, Collab), TikTok, Threads, Facebook, WhatsApp & Blog SEO.',
  },
];

export const AUTOMATION_PILLARS = [
  {
    badge: 'ASET VISUAL',
    title: 'Google Drive Vault + AI Auto-Match',
    accent: PITCH_PAL.teal,
    points: [
      'Hubungkan folder foto produk Drive per Brand Brain.',
      'AI membaca konteks tiap slide & memasangkan foto relevan.',
      'Aset aman di Drive klien tanpa unggah berulang kali.',
    ],
  },
  {
    badge: 'PENJADWALAN 24/7',
    title: 'Upstash QStash Cloud Scheduler',
    accent: PITCH_PAL.orange,
    points: [
      'Jadwalkan posting di server Cloud 24/7 sesuai jam WIB.',
      'Tetap tayang tepat waktu walau laptop & browser mati.',
      'Dilengkapi status jadwal, batal 1-klik & Recovery Cloud.',
    ],
  },
  {
    badge: 'DISTRIBUSI MULTI-KANAL',
    title: 'Make.com | n8n | Zapier Routing',
    accent: PITCH_PAL.navy,
    points: [
      'Kirim IG Reels, Carousel, Story, Threads & video TikTok.',
      'Arahkan Webhook berbeda otomatis per brand klien.',
      'Tersedia Blueprint Make.com siap impor & caption terpisah.',
    ],
  },
];

export const ECOSYSTEM_APPS = [
  {
    role: '01 | HULU BISNIS & LEAD MAGNET',
    name: 'obee Business Machine',
    accent: PITCH_PAL.orange,
    desc: 'Validasi ide, struktur penawaran & Micro-Tool Lead Magnet. Terhubung 2 arah ke MARKETEAM untuk ubah konten Queue jadi Micro-Tool 1-klik.',
  },
  {
    role: '02 | PUSAT OTAK & KOMANDO HARIAN',
    name: 'MARKETEAM (Core Hub)',
    accent: PITCH_PAL.navy,
    desc: 'Brand Brain, A/B Hook, 29 Layout Visual HD, Queue, Teleprompter, Closed-Loop KPI, Laporan Klien & Auto-Publish IG + TikTok 24/7.',
  },
  {
    role: '03 | STUDIO VIDEO KINETIK',
    name: 'KineticFlow',
    accent: PITCH_PAL.teal,
    desc: 'Kirim naskah pendek & hook dari Queue 1-klik untuk diolah jadi video tipografi kinetik yang kuat di 3 detik pertama.',
  },
  {
    role: '04 | STUDIO MOTION GRAPHIC',
    name: 'obeeMotion',
    accent: PITCH_PAL.teal,
    desc: 'Ubah konsep visual & script dari MARKETEAM jadi video animasi profesional tanpa menulis ulang brief.',
  },
  {
    role: '05 | STUDIO KLIP PENDEK',
    name: 'CutFlow',
    accent: PITCH_PAL.teal,
    desc: 'Bawa struktur adegan & naskah Reels/TikTok langsung ke CutFlow untuk pemotongan klip siap tayang.',
  },
];

export const USE_CASES = [
  {
    tag: 'SEGMEN 01 | SOLOPRENEUR & UMKM',
    title: 'Produksi Setara Tim 3 Orang',
    accent: PITCH_PAL.orange,
    metrics: 'Hemat 10-15 jam / minggu',
    points: [
      'Tidak bingung mau posting apa berkat Kalender & Fokus Hari Ini.',
      'Semua carousel & story otomatis ikuti warna, logo & karakter brand.',
      'Auto-Publish IG + TikTok atau scan QR ke HP saat sibuk jualan.',
    ],
  },
  {
    tag: 'SEGMEN 02 | AGENSI & KONSULTAN',
    title: 'Kelola 20+ Klien Tanpa Kacau',
    accent: PITCH_PAL.navy,
    metrics: 'Kapasitas klien naik hingga 3x',
    points: [
      'Pisahkan Brand Brain, Drive & Webhook untuk tiap brand klien.',
      'Bulk Auto-Schedule & izin Editor/Viewer per brand yang aman.',
      'Kirim Brand Deck 12 Slide & Client Report siap cetak ke klien.',
    ],
  },
  {
    tag: 'SEGMEN 03 | AKADEMI, DINAS & CSR',
    title: 'Pelatihan Berdampak Nyata',
    accent: PITCH_PAL.teal,
    metrics: 'Sinergi obee Academy B2B',
    points: [
      'Peserta pulang bawa Brand Brain & antrean konten siap tayang.',
      'Pembeda kuat untuk proposal Dinas, Kampus, Koperasi & CSR.',
      'Hasil binaan mudah dipantau lewat log performa pasca kelas.',
    ],
  },
];

export const SECURITY_PILLARS = [
  {
    title: 'Isolasi Data Multi-Tenant',
    desc: 'Setiap workspace, Brand Brain & antrean konten terpisah ketat per akun di atas Google Firebase Firestore.',
  },
  {
    title: 'Hak Akses Per Brand (RBAC)',
    desc: 'Owner dapat mengundang Editor/Viewer dengan batasan brand tertentu - aman untuk freelancer & klien.',
  },
  {
    title: 'Login Google & Server Aman',
    desc: 'Autentikasi Google resmi, enkripsi HTTPS, serta seluruh kunci API & token tersimpan aman di server.',
  },
  {
    title: 'Sinkron Cloud & Mode PWA',
    desc: 'Sinkron real-time laptop & HP, pemulihan jadwal QStash otomatis, dan bisa dipasang layaknya aplikasi native.',
  },
];

export const PARTNERSHIP_TRACKS = [
  {
    track: 'JALUR 01 | B2C & ALUMNI',
    title: 'Langganan Mandiri & Bundling',
    accent: PITCH_PAL.orange,
    ideal: 'UMKM, Kreator & Alumni Workshop',
    bullets: [
      'Mulai gratis Trial 7 Hari tanpa kartu kredit.',
      'Upgrade instan via Mayar, Lynk.id & WhatsApp.',
      'Tersedia bundling Kelas Praktik + MARKETEAM.',
    ],
  },
  {
    track: 'JALUR 02 | AGENSI & TIM',
    title: 'Paket Agensi & Setup Otomasi',
    accent: PITCH_PAL.navy,
    ideal: 'Agensi Sosmed, Konsultan & Tim',
    bullets: [
      'Hingga 20 Brand Brain & 10 anggota tim.',
      'Onboarding Brand Brain, Drive & Make.com.',
      'Top-up kredit fleksibel saat kampanye ramai.',
    ],
  },
  {
    track: 'JALUR 03 | B2B, CSR & KAMPUS',
    title: 'Lisensi Kolektif & Inkubasi',
    accent: PITCH_PAL.teal,
    ideal: 'Dinas, Korporasi, Kampus & Komunitas',
    bullets: [
      'Paket 25-500+ akun harga khusus institusi.',
      'Dapat dipadukan workshop obee Academy.',
      'Pendampingan sampai binaan rutin tayang.',
    ],
  },
];

function drawVectorMarketeamLogo(doc: jsPDF, x: number, y: number, size: number) {
  const [nr, ng, nb] = hexToRgb(PITCH_PAL.navy);
  const [or, og, ob] = hexToRgb(PITCH_PAL.orange);
  const [tr, tg, tb] = hexToRgb(PITCH_PAL.teal);

  doc.setFillColor(nr, ng, nb);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(size * 0.028);
  doc.roundedRect(x, y, size, size, size * 0.2, size * 0.2, 'FD');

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

  const dotR = size * 0.05;
  doc.setFillColor(or, og, ob);
  doc.circle(leftX, y + size * 0.2, dotR, 'F');
  doc.circle(midX, y + size * 0.31, dotR, 'F');
  doc.setFillColor(tr, tg, tb);
  doc.circle(rightX, y + size * 0.2, dotR, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(7.5, size * 8.8));
  doc.setTextColor(255, 255, 255);
  doc.text('MARKETEAM', x + size / 2, y + size * 0.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(4, size * 3.5));
  doc.setTextColor(or, og, ob);
  doc.text('MARK | MARKET | TEAM', x + size / 2, y + size * 0.89, { align: 'center' });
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

  const LINE_THIN = 0.015;
  const LINE_MED = 0.026;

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
    const lhIn = (fontSize / 72) * (opts?.lineHeight ?? 1.24);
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
    rect(0, 0, SLIDE_W, 0.09, PAL.orange);

    drawText(kicker.toUpperCase(), 0.58, 0.22, 11.2, 11, isDark ? PAL.orange : PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(title, 0.58, 0.48, 12.16, 24.5, isDark ? PAL.onDark : PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    if (subtitle) {
      drawText(subtitle, 0.58, 0.98, 12.16, 12.5, isDark ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 2,
        lineHeight: 1.2,
      });
    }
    rect(0.58, subtitle ? 1.44 : 1.16, 12.17, 0.016, isDark ? PAL.darkBorder : PAL.border);

    // Clear, high-contrast footer
    rect(0.58, 6.96, 12.17, 0.014, isDark ? PAL.darkBorder : PAL.border);
    drawText(
      'MARKETEAM SaaS Commercial Pitch Deck  |  Your Mark. Your Market. Your Team.',
      0.58,
      7.06,
      10.2,
      10,
      isDark ? PAL.onDarkMuted : PAL.muted,
      { maxLines: 1 }
    );
    drawText(
      `${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`,
      11.2,
      7.05,
      1.55,
      11,
      isDark ? PAL.orange : PAL.navy,
      { bold: true, align: 'right', maxLines: 1 }
    );
  }

  // SLIDE 01 — COVER
  {
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, 0.22, SLIDE_H, PAL.orange);
    rect(9.05, 0, 4.283, SLIDE_H, PAL.navyMid);
    rect(9.05, 0, 0.045, SLIDE_H, PAL.teal);

    drawLogo(10.15, 0.68, 2.08);

    const heroStats = [
      { val: '29 Layout HD', label: 'Carousel, Poster & Story 9:16' },
      { val: 'Closed-Loop AI', label: 'A/B Hook & Log KPI Winning' },
      { val: 'IG + TikTok 24/7', label: 'Auto-Publish QStash & Make' },
      { val: '5 Aplikasi', label: 'Terhubung 1-klik obee Ecosystem' },
    ];
    heroStats.forEach((st, idx) => {
      const y = 3.06 + idx * 0.98;
      rect(9.38, y, 3.62, 0.84, PAL.navy, PAL.darkBorder, 0.08);
      drawText(st.val, 9.58, y + 0.12, 3.22, 15, idx % 2 === 0 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(st.label, 9.58, y + 0.48, 3.22, 11.2, PAL.onDarkMuted, { maxLines: 1 });
    });

    drawText(`COMMERCIAL SAAS PITCH DECK  |  ${data.year}`, 0.72, 0.66, 7.8, 12, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText('MARKETEAM', 0.72, 1.18, 8.0, 48, PAL.onDark, { bold: true, maxLines: 1 });
    drawText('Your Mark. Your Market. Your Team.', 0.72, 2.1, 8.0, 20, '5EEAD4', {
      bold: true,
      maxLines: 1,
    });
    rect(0.72, 2.68, 2.3, 0.06, PAL.orange);
    drawText(
      'Marketing Operating System terpadu untuk UMKM, Kreator, Tim Pemasaran, Agensi Multi-Klien & Program B2B Indonesia.',
      0.72,
      2.98,
      7.9,
      16.5,
      PAL.cream,
      { maxLines: 3, lineHeight: 1.3 }
    );
    drawText(
      'Brand Brain, A/B Hook, Riset Pasar, SEO, 29 Layout Visual HD, Teleprompter HP, Laporan Klien & Auto-Publish IG + TikTok 24/7.',
      0.72,
      4.34,
      7.85,
      13.2,
      PAL.onDarkMuted,
      { maxLines: 3, lineHeight: 1.32 }
    );

    rect(0.72, 5.7, 7.9, 1.14, PAL.navyMid, PAL.darkBorder, 0.09);
    drawText(`Live Platform: ${data.appUrl}`, 0.96, 5.88, 7.45, 13.5, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      `Mulai ${data.starterMonthlyPrice}/bln  |  Trial Gratis ${TRIAL_DURATION_DAYS} Hari  |  Update ${data.dateLabel}`,
      0.96,
      6.32,
      7.45,
      11.8,
      PAL.onDarkMuted,
      { maxLines: 1 }
    );
  }

  // SLIDE 02 — MASALAH PASAR
  {
    addPdfChrome(
      2,
      '01 | Masalah Pasar',
      'Mengapa Banyak Pemasaran Digital Gagal Konsisten?',
      'Bukan karena kurang ide - melainkan kelelahan karena tidak ada satu sistem kerja terpadu.'
    );
    PAIN_POINTS.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.22;
      const y = 1.66 + row * 2.18;
      rect(x, y, 5.95, 1.98, PAL.white, PAL.border, 0.09);
      rect(x, y, 0.12, 1.98, idx % 2 === 0 ? PAL.coral : PAL.orange);
      drawText(p.tag, x + 0.28, y + 0.16, 5.4, 10.5, PAL.coral, { bold: true, maxLines: 1 });
      drawText(p.title, x + 0.28, y + 0.44, 5.4, 15.5, PAL.ink, { bold: true, maxLines: 1 });
      drawText(p.desc, x + 0.28, y + 0.86, 5.4, 12, PAL.body, { maxLines: 2, lineHeight: 1.24 });
      drawText(`Dampak: ${p.impact}`, x + 0.28, y + 1.5, 5.4, 11.5, PAL.navy, {
        bold: true,
        maxLines: 1,
      });
    });
    rect(0.58, 6.02, 12.17, 0.78, PAL.navy, undefined, 0.09);
    drawText(
      'FAKTA LAPANGAN: Menggunakan 6-8 tools terpisah tanpa memori brand menguras waktu untuk koordinasi & revisi ulang, bukan untuk menjual.',
      0.84,
      6.18,
      11.65,
      12.8,
      PAL.onDark,
      { bold: true, maxLines: 2, lineHeight: 1.24 }
    );
  }

  // SLIDE 03 — SOLUSI & DNA
  {
    addPdfChrome(
      3,
      '02 | Solusi MARKETEAM',
      'Satu Sistem Kerja: MARK -> MARKET -> TEAM',
      'Menyambungkan identitas brand, riset pasar, produksi visual HD, evaluasi KPI, dan jadwal tayang.'
    );
    DNA_PILLARS.forEach((p, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 5.1;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, w, 1.0, p.accent);
      drawText(`${p.num} | ${p.code}`, x + 0.22, y + 0.14, w - 0.44, 20, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(p.subtitle, x + 0.22, y + 0.58, w - 0.44, 11.8, PAL.cream, { maxLines: 1 });
      drawText(p.desc, x + 0.22, y + 1.18, w - 0.44, 12, PAL.body, {
        maxLines: 2,
        lineHeight: 1.24,
      });
      rect(x + 0.22, y + 1.94, w - 0.44, 0.016, PAL.border);
      p.bullets.forEach((b, bIdx) => {
        drawText(`- ${b}`, x + 0.22, y + 2.16 + bIdx * 0.72, w - 0.44, 11.6, PAL.ink, {
          maxLines: 2,
          lineHeight: 1.22,
        });
      });
    });
  }

  // SLIDE 04 — MODUL 01–05
  {
    addPdfChrome(
      4,
      '03 | Arsitektur 9 Modul Inti (Bagian 1 dari 2)',
      'Modul 01-05: Brand, Riset, A/B Hook & SEO Studio',
      'Seluruh modul membaca memori Brand Brain sehingga strategi, naskah & hook selalu konsisten.'
    );
    MODULES_PART_1.forEach((m, idx) => {
      const y = 1.62 + idx * 1.03;
      rect(0.58, y, 12.17, 0.92, PAL.white, PAL.border, 0.08);
      rect(0.74, y + 0.14, 0.66, 0.64, idx % 2 === 0 ? PAL.navy : PAL.teal, undefined, 0.08);
      drawText(m.num, 0.74, y + 0.31, 0.66, 16, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(m.name, 1.56, y + 0.11, 7.65, 14.5, PAL.ink, { bold: true, maxLines: 1 });
      drawText(m.summary, 1.56, y + 0.41, 7.8, 11.5, PAL.body, { maxLines: 2, lineHeight: 1.18 });
      rect(9.55, y + 0.18, 3.0, 0.56, idx % 2 === 0 ? PAL.orangeBg : PAL.tealBg, undefined, 0.07);
      drawText(m.output, 9.65, y + 0.35, 2.8, 10.8, idx % 2 === 0 ? PAL.orange : PAL.teal, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
    });
  }

  // SLIDE 05 — MODUL 06–09
  {
    addPdfChrome(
      5,
      '04 | Arsitektur 9 Modul Inti (Bagian 2 dari 2)',
      'Modul 06-09: Visual 29 Layout, Queue & Laporan',
      'Dari desain carousel HD dan Teleprompter HP hingga log KPI Winning dan laporan klien.'
    );
    MODULES_PART_2.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.22;
      const y = 1.66 + row * 2.58;
      const w = 5.95;
      const h = 2.4;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x + 0.22, y + 0.2, 0.68, 0.5, idx % 2 === 0 ? PAL.orange : PAL.navy, undefined, 0.07);
      drawText(m.num, x + 0.22, y + 0.32, 0.68, 15, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(m.name, x + 1.04, y + 0.28, w - 1.24, 15.2, PAL.ink, { bold: true, maxLines: 1 });
      drawText(m.summary, x + 0.22, y + 0.86, w - 0.44, 12, PAL.body, {
        maxLines: 3,
        lineHeight: 1.24,
      });
      rect(x + 0.22, y + 1.82, w - 0.44, 0.42, PAL.tealBg, undefined, 0.06);
      drawText(`Nilai Utama: ${m.output}`, x + 0.34, y + 1.93, w - 0.68, 11.2, PAL.teal, {
        bold: true,
        maxLines: 1,
      });
    });
  }

  // SLIDE 06 — FITUR BARU 2026 (SHOWSTOPPER FOR LIVE DEMO)
  {
    addPdfChrome(
      6,
      '05 | Pembaruan Terbaru | Siap Live Demo',
      'Fitur Baru: Closed-Loop AI, TikTok & 29 Layout',
      'Peningkatan terbaru yang membuat produksi konten lebih tajam, terukur, dan hemat waktu tim.'
    );
    NEW_FEATURES_HIGHLIGHTS.forEach((nf, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.22;
      const y = 1.66 + row * 2.58;
      const w = 5.95;
      const h = 2.4;
      rect(x, y, w, h, PAL.white, nf.accent, 0.1, LINE_MED);
      rect(x, y, w, 0.1, nf.accent);
      drawText(nf.tag, x + 0.24, y + 0.2, w - 0.48, 10.2, nf.accent, {
        bold: true,
        maxLines: 1,
      });
      drawText(nf.title, x + 0.24, y + 0.46, w - 0.48, 15.8, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      nf.points.forEach((pt, pIdx) => {
        drawText(`- ${pt}`, x + 0.24, y + 0.92 + pIdx * 0.46, w - 0.48, 11.5, PAL.body, {
          maxLines: 2,
          lineHeight: 1.18,
        });
      });
    });
  }

  // SLIDE 07 — ALUR KERJA 15 MENIT
  {
    addPdfChrome(
      7,
      '06 | Kecepatan Eksekusi Harian',
      'Dari Ide Mentah ke Konten Tayang dalam 15 Menit',
      'Alur kerja lurus tanpa pindah-pindah aplikasi - dari riset sampai jadwal tayang & log KPI.'
    );
    rect(1.2, 2.38, 10.9, 0.05, PAL.orange);
    WORKFLOW_STEPS.forEach((st, idx) => {
      const x = 0.58 + idx * 2.48;
      const y = 1.82;
      const w = 2.26;
      const h = 3.24;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      setFill(idx === 4 ? PAL.teal : PAL.navy);
      setDraw(PAL.orange, LINE_MED);
      doc.circle(x + 1.13, y + 0.56, 0.36, 'FD');
      drawText(st.step, x + 0.75, y + 0.41, 0.76, 15, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(st.time.toUpperCase(), x + 0.12, y + 1.08, w - 0.24, 10.5, PAL.orange, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      drawText(st.title, x + 0.12, y + 1.38, w - 0.24, 14, PAL.ink, {
        bold: true,
        align: 'center',
        maxLines: 2,
      });
      drawText(st.desc, x + 0.14, y + 2.02, w - 0.28, 11.4, PAL.body, {
        align: 'center',
        maxLines: 3,
        lineHeight: 1.24,
      });
    });

    rect(0.58, 5.34, 5.92, 1.44, PAL.coralBg, PAL.coral, 0.1);
    drawText('CARA LAMA (TERCECER DI BANYAK APPS)', 0.82, 5.5, 5.44, 11, PAL.coral, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      '6-8 jam per paket konten. Salin tempel manual antar banyak aplikasi. Rawan salah warna brand & jadwal terlewat.',
      0.82,
      5.84,
      5.44,
      12,
      PAL.body,
      { maxLines: 3, lineHeight: 1.26 }
    );

    rect(6.83, 5.34, 5.92, 1.44, PAL.tealBg, PAL.teal, 0.1);
    drawText('DENGAN MARKETEAM (1 RUANG KERJA)', 7.07, 5.5, 5.44, 11, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      '15-25 menit dari ide hingga terjadwal. Semua modul terhubung Brand Brain, QC Guardrail & Auto-Publish 24/7.',
      7.07,
      5.84,
      5.44,
      12,
      PAL.ink,
      { maxLines: 3, lineHeight: 1.26 }
    );
  }

  // SLIDE 08 — KEUNGGULAN LOKAL INDONESIA
  {
    addPdfChrome(
      8,
      '07 | Keunggulan Lokal Indonesia',
      'Dirancang Khusus untuk Bisnis & Kreator Nusantara',
      'Langsung relevan sejak hari pertama dipakai - hal yang tidak dimiliki SaaS generik luar negeri.'
    );
    LOCAL_ADVANTAGES.forEach((adv, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.58 + col * 4.14;
      const y = 1.66 + row * 2.58;
      const w = 3.89;
      const h = 2.38;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      drawText(adv.num, x + 0.22, y + 0.18, 0.7, 17, idx % 2 === 0 ? PAL.orange : PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(adv.title, x + 0.22, y + 0.6, w - 0.44, 14.5, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(adv.desc, x + 0.22, y + 1.06, w - 0.44, 11.8, PAL.body, {
        maxLines: 3,
        lineHeight: 1.26,
      });
    });
  }

  // SLIDE 09 — OTOMASI & CLOUD
  {
    addPdfChrome(
      9,
      '08 | Infrastruktur Otomasi & Cloud',
      'Google Drive, QStash 24/7 & Auto-Publish Multi-Kanal',
      'Menyatukan bank foto klien, penjadwalan server 24/7, dan distribusi otomatis IG + TikTok.'
    );
    AUTOMATION_PILLARS.forEach((ap, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 4.22;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, w, 0.11, ap.accent);
      drawText(ap.badge, x + 0.22, y + 0.24, w - 0.44, 10.5, ap.accent, {
        bold: true,
        maxLines: 1,
      });
      drawText(ap.title, x + 0.22, y + 0.54, w - 0.44, 15, PAL.ink, {
        bold: true,
        maxLines: 2,
      });
      ap.points.forEach((pt, pIdx) => {
        drawText(`- ${pt}`, x + 0.22, y + 1.38 + pIdx * 0.88, w - 0.44, 11.8, PAL.body, {
          maxLines: 3,
          lineHeight: 1.24,
        });
      });
    });
    rect(0.58, 6.08, 12.17, 0.72, PAL.navy, undefined, 0.09);
    drawText(
      'ALUR: Drive Foto -> Visual Studio HD -> QStash 24/7 -> Make.com -> IG | FB | TikTok | Threads',
      0.78,
      6.3,
      11.77,
      12.5,
      '5EEAD4',
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 10 — EKOSISTEM 5 APLIKASI
  {
    addPdfChrome(
      10,
      '09 | Ekosistem Terintegrasi',
      'Sinergi 5 Aplikasi dalam Satu Rantai Nilai Kreatif',
      'MARKETEAM menjadi pusat komando yang terhubung 1-klik ke obee Business Machine & 3 studio video.'
    );
    [ECOSYSTEM_APPS[0], ECOSYSTEM_APPS[1]].forEach((app, idx) => {
      const x = 0.58 + idx * 6.22;
      const y = 1.64;
      const w = 5.95;
      const h = 2.34;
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
      drawText(app.role, x + 0.24, y + 0.2, w - 0.48, 10.4, PAL.orange, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.name, x + 0.24, y + 0.5, w - 0.48, 18, isCore ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.desc, x + 0.24, y + 1.02, w - 0.48, 12, isCore ? PAL.onDarkMuted : PAL.body, {
        maxLines: 3,
        lineHeight: 1.24,
      });
    });

    [ECOSYSTEM_APPS[2], ECOSYSTEM_APPS[3], ECOSYSTEM_APPS[4]].forEach((app, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 4.22;
      const w = 3.89;
      const h = 2.54;
      rect(x, y, w, h, PAL.white, PAL.teal, 0.1);
      rect(x, y, w, 0.09, PAL.teal);
      drawText(app.role, x + 0.22, y + 0.22, w - 0.44, 10, PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.name, x + 0.22, y + 0.52, w - 0.44, 17, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.desc, x + 0.22, y + 1.02, w - 0.44, 11.8, PAL.body, {
        maxLines: 4,
        lineHeight: 1.24,
      });
    });
  }

  // SLIDE 11 — PERBANDINGAN BIAYA
  {
    addPdfChrome(
      11,
      '10 | Analisis ROI & Efisiensi Biaya',
      'Jauh Lebih Hemat dari Gabungan Tools Terpisah',
      'Perbandingan realistis biaya bulanan merakit 6-7 aplikasi sendiri vs 1 ruang kerja MARKETEAM.'
    );
    const colX = [0.58, 3.85, 8.35];
    const colW = [3.27, 4.5, 4.4];
    const tableRows = [
      {
        c1: 'KEBUTUHAN',
        c2: 'TOOLS TERPISAH GLOBAL',
        c3: 'MARKETEAM (ALL-IN-ONE)',
        isHeader: true,
      },
      {
        c1: 'AI Copywriter, Riset & SEO',
        c2: 'Rp 320rb - 950rb / bln',
        c3: 'Termasuk + A/B Hook & Loop KPI',
      },
      {
        c1: 'Desain Carousel & Visual',
        c2: 'Rp 150rb - 450rb / bln',
        c3: 'Termasuk (29 Layout + Drive)',
      },
      {
        c1: 'Scheduler Multi-Kanal',
        c2: 'Rp 450rb - 1,2jt / bln',
        c3: 'Termasuk (IG + TikTok 24/7)',
      },
      {
        c1: 'Teleprompter + Voiceover AI',
        c2: 'Rp 350rb - 700rb / bln',
        c3: 'Termasuk (Remote HP + VO AI)',
      },
      {
        c1: 'Guardrail BPOM & Laporan',
        c2: 'Tidak tersedia (manual)',
        c3: 'Bawaan + Bayar Rupiah Lokal',
      },
      {
        c1: 'TOTAL BIAYA / BULAN',
        c2: 'Rp 1,8jt - 3,5jt+ / bln',
        c3: `${data.starterMonthlyPrice} - ${data.proMonthlyPrice} (Hemat ${data.savingsPctRange})`,
        isTotal: true,
      },
    ];

    let curY = 1.64;
    tableRows.forEach((r) => {
      const rh = r.isHeader ? 0.56 : r.isTotal ? 0.84 : 0.64;
      if (r.isHeader) {
        rect(colX[0], curY, colW[0], rh, PAL.navy, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.navy, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.teal, PAL.border);
        drawText(r.c1, colX[0] + 0.16, curY + 0.17, colW[0] - 0.32, 11.2, PAL.onDark, { bold: true });
        drawText(r.c2, colX[1] + 0.16, curY + 0.17, colW[1] - 0.32, 11.2, PAL.onDark, { bold: true });
        drawText(r.c3, colX[2] + 0.16, curY + 0.17, colW[2] - 0.32, 11.2, PAL.onDark, { bold: true });
      } else if (r.isTotal) {
        rect(colX[0], curY, colW[0], rh, PAL.creamDeep, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.coralBg, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.tealBg, PAL.border);
        drawText(r.c1, colX[0] + 0.16, curY + 0.28, colW[0] - 0.32, 12.5, PAL.ink, { bold: true });
        drawText(r.c2, colX[1] + 0.16, curY + 0.28, colW[1] - 0.32, 12.5, PAL.coral, {
          bold: true,
          maxLines: 1,
        });
        drawText(r.c3, colX[2] + 0.16, curY + 0.2, colW[2] - 0.32, 12.2, PAL.teal, {
          bold: true,
          maxLines: 2,
          lineHeight: 1.2,
        });
      } else {
        rect(colX[0], curY, colW[0], rh, PAL.white, PAL.border);
        rect(colX[1], curY, colW[1], rh, PAL.white, PAL.border);
        rect(colX[2], curY, colW[2], rh, PAL.white, PAL.border);
        drawText(r.c1, colX[0] + 0.16, curY + 0.2, colW[0] - 0.32, 11.8, PAL.ink, { bold: true });
        drawText(r.c2, colX[1] + 0.16, curY + 0.2, colW[1] - 0.32, 11.8, PAL.body, { maxLines: 1 });
        drawText(r.c3, colX[2] + 0.16, curY + 0.2, colW[2] - 0.32, 11.8, PAL.teal, {
          bold: true,
          maxLines: 1,
        });
      }
      curY += rh;
    });

    drawText(
      `Harga sinkron dengan billing aktif MARKETEAM per ${data.dateLabel} (belum termasuk gaji SDM Rp 4-12 jt/bln).`,
      0.58,
      6.42,
      12.17,
      11,
      PAL.muted,
      { italic: true, maxLines: 1 }
    );
  }

  // SLIDE 12 — SKEMA PAKET SAAS (LIVE BILLING)
  {
    addPdfChrome(
      12,
      '11 | Skema Paket Langganan SaaS',
      'Pilihan Paket Fleksibel untuk UMKM, Tim & Agensi',
      `Harga resmi MARKETEAM (${data.dateLabel}) - tanpa biaya tersembunyi & bisa bayar Rupiah.`
    );
    data.plans.forEach((plan, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.62;
      const w = 3.89;
      const h = 4.38;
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
        rect(x + 2.02, y + 0.16, 1.68, 0.3, PAL.orange, undefined, 0.06);
        drawText((plan.badgeText || 'Populer').toUpperCase(), x + 2.02, y + 0.23, 1.68, 9.2, PAL.onDark, {
          bold: true,
          align: 'center',
          maxLines: 1,
        });
      }
      drawText(plan.name.toUpperCase(), x + 0.22, y + 0.18, 1.75, 16, isPop ? PAL.orange : PAL.navy, {
        bold: true,
        maxLines: 1,
      });
      drawText(plan.audienceLabel, x + 0.22, y + 0.52, w - 0.44, 10.6, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 1,
      });
      drawText(`${plan.monthlyPrice}/bln`, x + 0.22, y + 0.86, w - 0.44, 21.5, isPop ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(
        `Tahunan: ${plan.yearlyPrice} (${plan.yearlySaveLabel})`,
        x + 0.22,
        y + 1.32,
        w - 0.44,
        9.8,
        isPop ? '5EEAD4' : PAL.teal,
        { bold: true, maxLines: 1 }
      );
      rect(x + 0.22, y + 1.64, w - 0.44, 0.72, isPop ? PAL.navyMid : PAL.cream, undefined, 0.07);
      drawText(
        `${plan.monthlyCreditLimit} Kredit | ${plan.maxBrands} Brand | ${plan.maxTeamMembers} Tim`,
        x + 0.3,
        y + 1.74,
        w - 0.6,
        10.5,
        isPop ? PAL.onDark : PAL.ink,
        { bold: true, maxLines: 1 }
      );
      drawText(plan.webhookLabel, x + 0.3, y + 2.04, w - 0.6, 9.8, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 1,
      });

      plan.highlights.forEach((hl, hIdx) => {
        drawText(`[v] ${hl}`, x + 0.22, y + 2.5 + hIdx * 0.45, w - 0.44, 10.6, isPop ? PAL.onDarkMuted : PAL.body, {
          maxLines: 2,
          lineHeight: 1.15,
        });
      });
    });

    rect(0.58, 6.14, 12.17, 0.66, PAL.tealBg, PAL.teal, 0.09);
    drawText(
      `TRIAL GRATIS ${TRIAL_DURATION_DAYS} HARI (${TRIAL_CREDIT_LIMIT} Kredit AI, Tanpa Kartu Kredit)  |  Bayar via Mayar, Lynk.id & WhatsApp`,
      0.78,
      6.35,
      11.77,
      11.8,
      PAL.teal,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 13 — USE CASES & ROI
  {
    addPdfChrome(
      13,
      '12 | Dampak Nyata per Segmen',
      'Siapa yang Paling Cepat Merasakan Manfaatnya?',
      'Dirancang adaptif untuk pemilik usaha mandiri, agensi multi-klien, hingga institusi pelatihan.'
    );
    USE_CASES.forEach((uc, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 5.08;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      drawText(uc.tag, x + 0.22, y + 0.22, w - 0.44, 10, uc.accent, { bold: true, maxLines: 1 });
      drawText(uc.title, x + 0.22, y + 0.52, w - 0.44, 16, PAL.ink, { bold: true, maxLines: 2 });
      rect(
        x + 0.22,
        y + 1.24,
        w - 0.44,
        0.5,
        idx === 0 ? PAL.orangeBg : idx === 1 ? PAL.cream : PAL.tealBg,
        undefined,
        0.07
      );
      drawText(uc.metrics, x + 0.3, y + 1.38, w - 0.6, 11.8, uc.accent, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
      uc.points.forEach((pt, pIdx) => {
        drawText(`- ${pt}`, x + 0.22, y + 1.98 + pIdx * 0.98, w - 0.44, 11.8, PAL.body, {
          maxLines: 3,
          lineHeight: 1.26,
        });
      });
    });
  }

  // SLIDE 14 — KEAMANAN & CLOUD
  {
    addPdfChrome(
      14,
      '13 | Keamanan & Kesiapan Enterprise',
      'Fondasi Cloud Aman untuk Data Brand & Klien',
      'Arsitektur multi-tenant yang menjaga privasi bisnis Anda di laptop maupun smartphone.'
    );
    SECURITY_PILLARS.forEach((sp, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.22;
      const y = 1.66 + row * 2.26;
      const w = 5.95;
      const h = 2.04;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1);
      rect(x, y, 0.13, h, idx % 2 === 0 ? PAL.teal : PAL.navy);
      drawText(`0${idx + 1}`, x + 0.32, y + 0.2, 0.7, 15.5, PAL.orange, {
        bold: true,
        maxLines: 1,
      });
      drawText(sp.title, x + 0.32, y + 0.54, w - 0.54, 15.5, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(sp.desc, x + 0.32, y + 1.0, w - 0.54, 12, PAL.body, {
        maxLines: 3,
        lineHeight: 1.26,
      });
    });
    rect(0.58, 6.16, 12.17, 0.64, PAL.creamDeep, PAL.border, 0.09);
    drawText(
      'INFRASTRUKTUR PRODUKSI: Firebase Auth | Cloud Firestore | Vercel Serverless | Upstash QStash 24/7 | PWA',
      0.78,
      6.37,
      11.77,
      11.2,
      PAL.navy,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // SLIDE 15 — KERJA SAMA B2C / AGENSI / B2B
  {
    addPdfChrome(
      15,
      '14 | Model Kemitraan & Kolaborasi',
      'Tiga Jalur Kerja Sama: B2C, Agensi & B2B / CSR',
      'Pilih skema paling sesuai untuk bisnis mandiri, tim kreatif, atau program binaan UMKM.'
    );
    PARTNERSHIP_TRACKS.forEach((tr, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 5.06;
      rect(x, y, w, h, PAL.white, tr.accent, 0.1, LINE_MED);
      rect(x, y, w, 0.96, tr.accent);
      drawText(tr.track, x + 0.22, y + 0.16, w - 0.44, 10, PAL.cream, {
        bold: true,
        maxLines: 1,
      });
      drawText(tr.title, x + 0.22, y + 0.46, w - 0.44, 14.8, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(`Cocok: ${tr.ideal}`, x + 0.22, y + 1.16, w - 0.44, 11.2, PAL.navy, {
        bold: true,
        maxLines: 2,
      });
      rect(x + 0.22, y + 1.72, w - 0.44, 0.016, PAL.border);
      tr.bullets.forEach((b, bIdx) => {
        drawText(`[v] ${b}`, x + 0.22, y + 1.98 + bIdx * 0.96, w - 0.44, 11.8, PAL.body, {
          maxLines: 3,
          lineHeight: 1.26,
        });
      });
    });
  }

  // SLIDE 16 — PENUTUP & CTA
  {
    doc.addPage([SLIDE_W, SLIDE_H], 'landscape');
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, SLIDE_W, 0.1, PAL.orange);

    drawLogo(0.68, 0.54, 1.08);

    drawText('LANGKAH SELANJUTNYA  |  MULAI HARI INI', 1.96, 0.62, 10.5, 11.5, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      'Siap Mengubah Pemasaran Jadi Sistem Konsisten?',
      1.96,
      0.98,
      10.7,
      25.5,
      PAL.onDark,
      { bold: true, maxLines: 1 }
    );

    const nextSteps = [
      {
        num: '01',
        title: `Trial Gratis ${TRIAL_DURATION_DAYS} Hari`,
        desc: `Buka ${data.appUrl}, isi 1 Brand Brain bisnis Anda & coba seluruh alur tanpa kartu kredit.`,
      },
      {
        num: '02',
        title: 'Live Demo 15 Menit',
        desc: 'Simulasi langsung memakai bisnis Anda: A/B Hook, 29 Layout HD & Auto-Publish IG + TikTok.',
      },
      {
        num: '03',
        title: 'Aktivasi / Proposal B2B',
        desc: `Starter ${data.starterMonthlyPrice}, Pro ${data.proMonthlyPrice}, Agensi ${data.agencyMonthlyPrice}, atau lisensi kolektif.`,
      },
    ];

    nextSteps.forEach((ns, idx) => {
      const x = 0.68 + idx * 4.06;
      const y = 1.98;
      const w = 3.84;
      const h = 2.74;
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
      drawText(ns.num, x + 0.24, y + 0.2, 0.7, 19, idx === 1 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(ns.title, x + 0.24, y + 0.66, w - 0.48, 16, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(ns.desc, x + 0.24, y + 1.18, w - 0.48, 12, PAL.onDarkMuted, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });

    rect(0.68, 5.02, 11.97, 1.72, PAL.white, undefined, 0.1);
    drawText('KONTAK RESMI & AKTIVASI MARKETEAM', 0.98, 5.2, 7.2, 10.5, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(`Platform Live: ${data.appUrl}`, 0.98, 5.54, 7.4, 15, PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    drawText(`WhatsApp: ${data.whatsappDisplay}`, 0.98, 5.96, 7.4, 12.8, PAL.body, {
      maxLines: 1,
    });
    drawText(
      data.announcementNote
        ? `Info: ${data.announcementNote}`
        : 'Ekosistem: MARKETEAM | obee Business Machine | obee Academy | obeecreatives',
      0.98,
      6.36,
      11.3,
      10.8,
      PAL.muted,
      { maxLines: 1 }
    );

    rect(8.56, 5.34, 3.8, 0.86, PAL.orange, undefined, 0.08);
    drawText('Your Mark. Your Market. Your Team.', 8.68, 5.64, 3.56, 13, PAL.onDark, {
      bold: true,
      align: 'center',
      maxLines: 1,
    });

    drawText(`${TOTAL_SLIDES} / ${TOTAL_SLIDES}`, 11.2, 7.05, 1.55, 11, PAL.orange, {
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
