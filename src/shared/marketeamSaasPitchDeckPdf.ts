import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  formatIdr,
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  TRIAL_MAX_BRANDS,
  type PaidPlanId,
  type SaasBillingConfig,
} from './saasTypes.ts';
import { getWibTodayYmd } from './marketingTypes.ts';

export const PITCH_TOTAL_SLIDES = 14;
export const PITCH_MAIN_SLIDES = 11;
export const PITCH_SLIDE_W = 13.333;
export const PITCH_SLIDE_H = 7.5;
export const OFFICIAL_MARKETEAM_WHATSAPP = '081335125277';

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

export interface QrMatrix {
  size: number;
  data: Uint8Array;
}

export function buildQrMatrix(text: string): QrMatrix {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  return {
    size: qr.modules.size,
    data: qr.modules.data,
  };
}

export interface PitchPlanSummary {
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
}

export interface CostComparisonSummary {
  rows: Array<{
    need: string;
    separateLabel: string;
    marketeamLabel: string;
    minIdr: number;
    maxIdr: number;
  }>;
  totalMinIdr: number;
  totalMaxIdr: number;
  totalSeparateLabel: string;
  proSavingsLabel: string;
  agencySavingsLabel: string;
}

export interface NormalizedPitchData {
  year: string;
  dateLabel: string;
  appUrl: string;
  whatsappDigits: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  announcementNote: string;
  logoDataUrl?: string;
  plans: PitchPlanSummary[];
  starterMonthlyPrice: string;
  proMonthlyPrice: string;
  agencyMonthlyPrice: string;
  costSummary: CostComparisonSummary;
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
    .replace(/\u2713|\u2714/g, '')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00B1/g, '+/-')
    .replace(/\u2248/g, '~')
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

export function normalizeWhatsappDigits(raw?: string | null): string {
  const digits = String(raw || OFFICIAL_MARKETEAM_WHATSAPP).replace(/[^\d]/g, '');
  const effective = digits || OFFICIAL_MARKETEAM_WHATSAPP;
  return effective.startsWith('0') ? `62${effective.slice(1)}` : effective;
}

export function formatWhatsappDisplay(raw?: string | null): string {
  const normalized = normalizeWhatsappDigits(raw);
  if (normalized.startsWith('62') && normalized.length >= 10) {
    const rest = normalized.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  return `+${normalized}`;
}

export function buildWhatsappWaMeUrl(raw?: string | null): string {
  const normalized = normalizeWhatsappDigits(raw);
  const message =
    'Halo Admin MARKETEAM, saya ingin tanya Trial Gratis 7 Hari / jadwal Live Demo 15 menit.';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function resolveWebhookLabel(level: 'manual' | 'scheduled' | 'dedicated'): string {
  if (level === 'dedicated') return 'Jadwal Otomatis Multi-Klien (IG + TikTok)';
  if (level === 'scheduled') return 'Jadwal Otomatis 24/7 (IG + TikTok)';
  return 'Kirim Manual ke IG / Aplikasi Otomasi';
}

function formatJtRange(minIdr: number, maxIdr: number): string {
  const toJt = (v: number) => {
    const jt = v / 1_000_000;
    return jt.toFixed(2).replace('.', ',');
  };
  return `Rp ${toJt(minIdr)} jt - Rp ${toJt(maxIdr)} jt / bln`;
}

function calcSavingsRange(planMonthly: number, minTotal: number, maxTotal: number): string {
  const lowPct = Math.max(0, Math.round(((minTotal - planMonthly) / minTotal) * 100));
  const highPct = Math.max(lowPct, Math.round(((maxTotal - planMonthly) / maxTotal) * 100));
  return `~${lowPct}%-${highPct}%`;
}

export const COST_COMPARISON_BASE_ROWS = [
  {
    need: 'AI Copywriter, Riset & SEO',
    separateLabel: 'Rp 320rb - Rp 950rb / bln',
    marketeamLabel: 'Termasuk (Brief, Hook, SEO)',
    minIdr: 320_000,
    maxIdr: 950_000,
  },
  {
    need: 'Desain Carousel & Story',
    separateLabel: 'Rp 150rb - Rp 450rb / bln',
    marketeamLabel: 'Termasuk (29 Layout HD)',
    minIdr: 150_000,
    maxIdr: 450_000,
  },
  {
    need: 'Penjadwal Multi-Kanal',
    separateLabel: 'Rp 450rb - Rp 1,20 jt / bln',
    marketeamLabel: 'Otomatis 24/7 mulai paket Pro',
    minIdr: 450_000,
    maxIdr: 1_200_000,
  },
  {
    need: 'Teleprompter & Voiceover AI',
    separateLabel: 'Rp 350rb - Rp 700rb / bln',
    marketeamLabel: 'Teleprompter semua · VO mulai Pro',
    minIdr: 350_000,
    maxIdr: 700_000,
  },
  {
    need: 'Cek Klaim BPOM & Laporan',
    separateLabel: 'Manual / Tidak tersedia',
    marketeamLabel: 'Bawaan · Laporan Klien di Agensi',
    minIdr: 0,
    maxIdr: 0,
  },
];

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

  const plans: PitchPlanSummary[] = order.map((id) => {
    const p = billing.plans[id] ?? DEFAULT_SAAS_BILLING_CONFIG.plans[id];
    const yearlyEquivalent = p.monthlyPriceIdr * 12;
    const saved = Math.max(0, yearlyEquivalent - p.yearlyPriceIdr);
    const savedPct = yearlyEquivalent > 0 ? Math.round((saved / yearlyEquivalent) * 100) : 0;
    const fallbackHighlights = DEFAULT_SAAS_BILLING_CONFIG.plans[id].highlights;
    const rawHighlights = p.highlights && p.highlights.length > 0 ? p.highlights : fallbackHighlights;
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
      highlights: rawHighlights.slice(0, 5),
    };
  });

  const starter = plans[0];
  const pro = plans[1];
  const agency = plans[2];

  const totalMinIdr = COST_COMPARISON_BASE_ROWS.reduce((acc, r) => acc + r.minIdr, 0);
  const totalMaxIdr = COST_COMPARISON_BASE_ROWS.reduce((acc, r) => acc + r.maxIdr, 0);

  const rawWa =
    (options.whatsappOverride || '').trim() ||
    (billing.whatsappNumber || '').trim() ||
    OFFICIAL_MARKETEAM_WHATSAPP;

  return {
    year,
    dateLabel: today,
    appUrl: (options.appUrl || 'https://obeemarketeamai.vercel.app').replace(/\/+$/, ''),
    whatsappDigits: normalizeWhatsappDigits(rawWa),
    whatsappDisplay: formatWhatsappDisplay(rawWa),
    whatsappUrl: buildWhatsappWaMeUrl(rawWa),
    announcementNote: (billing.announcementNote || '').trim(),
    logoDataUrl: options.logoDataUrl,
    plans,
    starterMonthlyPrice: starter.monthlyPrice,
    proMonthlyPrice: pro.monthlyPrice,
    agencyMonthlyPrice: agency.monthlyPrice,
    costSummary: {
      rows: COST_COMPARISON_BASE_ROWS,
      totalMinIdr,
      totalMaxIdr,
      totalSeparateLabel: formatJtRange(totalMinIdr, totalMaxIdr),
      proSavingsLabel: calcSavingsRange(pro.monthlyRaw, totalMinIdr, totalMaxIdr),
      agencySavingsLabel: calcSavingsRange(agency.monthlyRaw, totalMinIdr, totalMaxIdr),
    },
  };
}

// ============================================================================
// SHARED EDITORIAL CONTENT (11 MAIN SLIDES + 3 APPENDIX SLIDES = 14 SLIDES)
// Zero invented testimonials, zero unverified speed promises, plain UMKM copy
// ============================================================================

export const PITCH_PAIN_POINTS = [
  {
    tag: '01 | LEMAH DI MARK',
    title: 'Identitas Brand Tidak Konsisten',
    desc: 'Warna, gaya bahasa, dan pesan berubah-ubah sehingga audiens sulit mengenali ciri khas bisnis Anda.',
    impact: 'Sulit diingat dan kurang meyakinkan di feed.',
  },
  {
    tag: '02 | LEMAH DI MARKET',
    title: 'Rajin Posting Tapi Sepi Leads',
    desc: 'Konten dibuat asal tebak tanpa riset audiens, variasi pembuka, atau catatan konten mana yang bekerja baik.',
    impact: 'Tenaga habis, namun penjualan belum bergerak.',
  },
  {
    tag: '03 | LEMAH DI TEAM',
    title: 'Tercecer di Banyak Aplikasi',
    desc: 'Riset, desain, teleprompter, dan jadwal tersebar di banyak tools terpisah sehingga sulit didelegasikan.',
    impact: 'Ritme konten mudah terputus di tengah jalan.',
  },
  {
    tag: '04 | PASCA PELATIHAN / AGENSI',
    title: 'Paham Teori Tapi Macet Eksekusi',
    desc: 'Alumni kelas dan tim kecil kesulitan menjaga kualitas saat harus memproduksi konten rutin setiap pekan.',
    impact: 'Kualitas visual turun dan jadwal tayang mundur.',
  },
];

export const PITCH_SOLUTION_PILLARS = [
  {
    step: '01 | MARK',
    subtitle: 'Identitas & Arah Brand',
    accent: PITCH_PAL.orange,
    lead: 'Kunci jati diri bisnis sekali agar semua aset dan tim selalu selaras.',
    bullets: [
      'Brand Brain untuk bisnis, personal, & komunitas',
      'Tarik konteks awal dari website atau PDF brandbook',
      'Simpan warna, font, logo, & pantangan kata',
      'Ringkasan Company Profile 12 slide siap ekspor',
    ],
  },
  {
    step: '02 | MARKET',
    subtitle: 'Riset, Pesan & Evaluasi',
    accent: PITCH_PAL.teal,
    lead: 'Ubah keunggulan produk jadi pesan tajam yang terus dievaluasi dari data nyata.',
    bullets: [
      'Riset audiens, kompetitor, & sudut pandang pasar',
      '3 variasi kalimat pembuka (hook) per konsep',
      'Artikel SEO, naskah Reels/TikTok, & berita ke konten',
      'Memori konten pemenang dari catatan performa (Pro+)',
    ],
  },
  {
    step: '03 | TEAM',
    subtitle: 'Produksi Visual & Tayang',
    accent: PITCH_PAL.navy,
    lead: 'Satu meja kerja rapi untuk pemilik usaha maupun tim multi-klien.',
    bullets: [
      '29 layout Carousel 4:5, Poster 1:1 & Story 9:16 HD',
      'Ukuran teks fleksibel (Custom 70%-220%)',
      'Teleprompter HP dengan kendali jarak jauh lewat QR',
      'Jadwal otomatis IG + TikTok 24/7 (mulai paket Pro)',
    ],
  },
];

export const PITCH_WORKFLOW_STEPS = [
  { num: '01', tab: 'Brand Brain', time: 'Setup 1x', desc: 'Isi identitas brand, USP, warna, logo, & pantangan kata.' },
  { num: '02', tab: 'Campaign Studio', time: 'Draf Awal', desc: 'Susun brief, 3 variasi hook, caption & naskah video.' },
  { num: '03', tab: 'Visual Studio', time: 'Desain HD', desc: 'Pilih dari 29 layout, atur teks custom & pasang foto.' },
  { num: '04', tab: 'QC & Approval', time: 'Cek Rapi', desc: 'Cek klaim BPOM/Halal, rapikan caption & persetujuan.' },
  { num: '05', tab: 'Content Queue', time: 'Tayang', desc: 'Kirim manual (Starter) atau otomatis 24/7 (Pro+).' },
];

export const PITCH_VISUAL_SHOWCASE = [
  { ratio: '4:5', name: 'Before / After Split', note: 'Cocok untuk bedah kasus produk & studi transformasi.' },
  { ratio: '4:5', name: 'Editorial Magazine', note: 'Tampilan cover kuat untuk edukasi & otoritas brand.' },
  { ratio: '4:5', name: 'Big Stat & Proof', note: 'Tonjolkan angka bukti atau poin penting dalam sekali lihat.' },
  { ratio: '9:16', name: 'Interactive Story', note: 'Format Poll, Quiz, Versus, & Q&A siap unggah ke IG.' },
];

export const PITCH_CORE_FEATURES = [
  {
    num: '01',
    title: 'Brand Brain & Visual DNA',
    desc: 'Simpan profil merek, warna, font, logo, dan pantangan kata agar seluruh konten tetap satu suara.',
    tag: 'Semua Paket',
  },
  {
    num: '02',
    title: 'Campaign & 3 Variasi Hook',
    desc: 'Susun brief kampanye, caption organik, naskah iklan, dan ide kalender 30 hari dari 1 konteks brand.',
    tag: 'Semua Paket',
  },
  {
    num: '03',
    title: 'SEO Studio & Konten Video',
    desc: 'Ubah ide, artikel, atau tautan YouTube menjadi artikel SEO siap cetak dan naskah Reels/TikTok.',
    tag: 'VO AI mulai Pro',
  },
  {
    num: '04',
    title: 'Visual Studio & Teleprompter',
    desc: '29 layout Carousel/Story HD dengan skala teks Custom (70%-220%) serta Teleprompter QR di HP.',
    tag: 'Semua Paket',
  },
  {
    num: '05',
    title: 'Antrean & Jadwal Otomatis',
    desc: 'Atur kalender tayang WIB. Kirim manual di Starter; jadwal otomatis IG + TikTok 24/7 mulai paket Pro.',
    tag: 'Otomatis mulai Pro',
  },
  {
    num: '06',
    title: 'Memori Pemenang & Laporan',
    desc: 'Catat performa konten yang berhasil (Pro+) dan cetak laporan rapi untuk klien (paket Agensi).',
    tag: 'Pro+ / Agensi',
  },
];

export const PITCH_LOCAL_ADVANTAGES = [
  {
    num: '01',
    title: 'Standar Waktu WIB',
    desc: 'Kalender tayang dan antrean harian mengikuti jam aktif audiens Indonesia (WIB).',
  },
  {
    num: '02',
    title: 'Cek Klaim BPOM & Halal',
    desc: 'Membantu mengurangi risiko klaim berlebihan & penolakan iklan pada produk F&B, skincare, dan herbal.',
  },
  {
    num: '03',
    title: 'Bahasa Indonesia Natural',
    desc: 'Hasil naskah dirancang luwes seperti praktisi lokal, bukan terjemahan kaku dari bahasa Inggris.',
  },
  {
    num: '04',
    title: 'Pembayaran Rupiah Lokal',
    desc: 'Mendukung QRIS, VA, e-Wallet via Mayar & Lynk.id serta konfirmasi WhatsApp tanpa kartu kredit dolar.',
  },
  {
    num: '05',
    title: 'Ramah HP & Teleprompter QR',
    desc: 'Kirim aset ke HP lewat QR untuk unggah manual dan kendalikan kecepatan teks video dari smartphone.',
  },
  {
    num: '06',
    title: 'Siap Kanal Favorit Lokal',
    desc: 'Alur siap untuk Instagram (Carousel, Reels, Story), TikTok, Threads, Facebook, WhatsApp & Blog SEO.',
  },
];

export const PITCH_PROOF_VERIFIED_FACTS = [
  'Aplikasi live dan dapat langsung diakses di https://obeemarketeamai.vercel.app',
  '29 layout Visual Studio HD (Carousel 4:5, Poster 1:1, Story 9:16) dengan ukuran teks Custom',
  'Trial Gratis 7 hari berisi 10 Kredit AI untuk 1 Brand Brain (tanpa kartu kredit)',
  'Sistem paket, pembatasan fitur, dan isolasi data akun Google aktif berjalan di server',
  'Tersedia jalur harga khusus untuk program UMKM Binaan, Alumni, & Komunitas',
];

export const PITCH_CREDIT_GUIDE_ITEMS = [
  { label: 'Ringan (1 Kredit)', detail: 'Caption IG, ringkasan FB, audit klaim, optimasi slide, prompt foto/video.' },
  { label: 'Menengah (2 Kredit)', detail: 'Radar riset pasar, ubah berita/YouTube ke konten, repurpose 4 kanal, audit visual.' },
  { label: 'Berat (3 Kredit)', detail: 'Full Campaign Brief, Kalender 30 Hari, Artikel SEO panjang, Voiceover AI (Pro+).' },
];

export const PITCH_APPENDIX_INFRA = [
  {
    title: 'Isolasi Data Multi-Tenant',
    desc: 'Setiap workspace, Brand Brain, dan antrean konten terpisah per akun Google di Firebase Firestore.',
    accent: PITCH_PAL.teal,
  },
  {
    title: 'Hak Akses Per Brand (RBAC)',
    desc: 'Pemilik workspace dapat mengundang Editor atau Viewer dengan batasan brand tertentu untuk keamanan klien.',
    accent: PITCH_PAL.navy,
  },
  {
    title: 'Autentikasi & Keamanan Server',
    desc: 'Login Google resmi, enkripsi HTTPS, serta seluruh kunci API dan verifikasi kuota berjalan aman di server.',
    accent: PITCH_PAL.orange,
  },
  {
    title: 'Penjadwalan 24/7 & Integrasi',
    desc: 'Upstash QStash Cloud Scheduler (paket Pro+), Make.com / n8n / Zapier routing, dan Google Drive Auto-Match.',
    accent: PITCH_PAL.teal,
  },
];

export const PITCH_ECOSYSTEM_APPS = [
  {
    tag: '01 | HULU BISNIS & LEAD MAGNET',
    name: 'obee Business Machine',
    desc: 'Validasi ide, struktur penawaran & Micro-Tool Lead Magnet. Terhubung 2 arah ke MARKETEAM.',
  },
  {
    tag: '02 | PUSAT KOMANDO HARIAN',
    name: 'MARKETEAM (Core Hub)',
    desc: 'Brand Brain, riset, 29 layout Visual HD, Teleprompter, jadwal & laporan. Bridge 1-klik aktif mulai Pro.',
  },
  {
    tag: '03 | VIDEO KINETIK',
    name: 'KineticFlow',
    desc: 'Kirim naskah pendek & hook dari Queue untuk diolah jadi video tipografi kinetik.',
  },
  {
    tag: '04 | MOTION GRAPHIC',
    name: 'obeeMotion',
    desc: 'Ubah naskah narasi bersih dari MARKETEAM menjadi video animasi penjelasan produk.',
  },
  {
    tag: '05 | KLIP PENDEK',
    name: 'CutFlow',
    desc: 'Bawa struktur adegan & naskah Reels/TikTok langsung untuk pemotongan klip siap tayang.',
  },
];

export const PITCH_PARTNERSHIP_TRACKS = [
  {
    track: 'JALUR 01 | MANDIRI & BINAAN',
    title: 'UMKM, Kreator & Alumni',
    accent: PITCH_PAL.orange,
    ideal: 'Pemilik usaha mandiri, solopreneur, & alumni kelas praktik',
    bullets: [
      'Mulai dari Trial Gratis 7 Hari (10 kredit, 1 brand).',
      'Jalur harga khusus UMKM Binaan & Alumni via admin.',
      'Jadwal otomatis IG + TikTok tersedia mulai paket Pro.',
    ],
  },
  {
    track: 'JALUR 02 | AGENSI & KONSULTAN',
    title: 'Paket Agensi Multi-Klien',
    accent: PITCH_PAL.navy,
    ideal: 'Agensi sosmed, konsultan marketing, & tim kreatif',
    bullets: [
      'Kelola hingga 20 Brand Brain & 10 anggota tim.',
      'Jalur kirim otomatis terpisah & laporan klien siap cetak.',
      'Kapasitas custom di atas 20 brand melalui diskusi admin.',
    ],
  },
  {
    track: 'JALUR 03 | DINAS, KAMPUS & CSR',
    title: 'Lisensi Kolektif & Inkubasi',
    accent: PITCH_PAL.teal,
    ideal: 'Dinas UMKM, koperasi, kampus, & program CSR korporasi',
    bullets: [
      'Skema lisensi rombongan (25-500+ akun) harga khusus.',
      'Dapat dipadukan workshop praktik obee Academy.',
      'Proposal resmi & demo langsung disesuaikan kebutuhan.',
    ],
  },
];

// ============================================================================
// VECTOR LOGO & HELPER PRIMITIVES FOR jsPDF
// ============================================================================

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
  doc.setFontSize(Math.max(3.6, size * 3.1));
  doc.setTextColor(or, og, ob);
  doc.text('MARK - MARKET - TEAM', x + size / 2, y + size * 0.9, { align: 'center' });
}

// ============================================================================
// ZERO-DOM VECTOR PDF BUILDER (Browser + /api/download-pitch-deck)
// ============================================================================

export function buildMarketeamSaasPitchDeckPdfDoc(data: NormalizedPitchData): {
  doc: jsPDF;
  filename: string;
} {
  const SLIDE_W = PITCH_SLIDE_W;
  const SLIDE_H = PITCH_SLIDE_H;
  const TOTAL_SLIDES = PITCH_TOTAL_SLIDES;
  const PAL = PITCH_PAL;
  const LINE_THIN = 0.012;
  const LINE_MED = 0.022;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [SLIDE_W, SLIDE_H],
    compress: true,
  });

  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex?: string,
    strokeHex?: string,
    radius = 0,
    strokePt = LINE_THIN
  ) => {
    if (fillHex) {
      const [r, g, b] = hexToRgb(fillHex);
      doc.setFillColor(r, g, b);
    }
    if (strokeHex) {
      const [r, g, b] = hexToRgb(strokeHex);
      doc.setDrawColor(r, g, b);
      doc.setLineWidth(strokePt);
    }
    const mode = fillHex && strokeHex ? 'FD' : fillHex ? 'F' : strokeHex ? 'S' : 'N';
    if (mode === 'N') return;
    if (radius > 0) {
      doc.roundedRect(x, y, w, h, radius, radius, mode);
    } else {
      doc.rect(x, y, w, h, mode);
    }
  };

  const drawText = (
    text: string,
    x: number,
    y: number,
    w: number,
    sizePt: number,
    colorHex: string,
    opts?: {
      bold?: boolean;
      italic?: boolean;
      align?: 'left' | 'center' | 'right';
      lineHeight?: number;
      maxLines?: number;
    }
  ): number => {
    const cleaned = cleanPdfText(text);
    if (!cleaned) return y;
    const style =
      opts?.bold && opts?.italic
        ? 'bolditalic'
        : opts?.bold
        ? 'bold'
        : opts?.italic
        ? 'italic'
        : 'normal';
    doc.setFont('helvetica', style);
    doc.setFontSize(sizePt);
    const [r, g, b] = hexToRgb(colorHex);
    doc.setTextColor(r, g, b);

    const linesRaw = doc.splitTextToSize(cleaned, Math.max(0.2, w)) as string[];
    const maxLines = opts?.maxLines ?? linesRaw.length;
    const lines = linesRaw.slice(0, maxLines);
    const lhFactor = opts?.lineHeight ?? 1.24;
    const lineStepIn = (sizePt / 72) * lhFactor;
    const anchorX =
      opts?.align === 'center' ? x + w / 2 : opts?.align === 'right' ? x + w : x;
    const baselineY = y + (sizePt / 72) * 0.8;

    lines.forEach((line, idx) => {
      doc.text(line, anchorX, baselineY + idx * lineStepIn, {
        align: opts?.align ?? 'left',
      });
    });

    return y + lines.length * lineStepIn;
  };

  const drawCheckmark = (cx: number, cy: number, size: number, colorHex: string) => {
    const [r, g, b] = hexToRgb(colorHex);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(Math.max(0.018, size * 0.17));
    doc.setLineCap('round');
    doc.setLineJoin('round');
    doc.line(cx, cy + size * 0.52, cx + size * 0.36, cy + size * 0.88);
    doc.line(cx + size * 0.36, cy + size * 0.88, cx + size, cy + size * 0.14);
  };

  const drawQrCode = (url: string, x: number, y: number, boxSize: number) => {
    const matrix = buildQrMatrix(url);
    const quietModules = 2;
    const totalModules = matrix.size + quietModules * 2;
    const cell = boxSize / totalModules;

    rect(x, y, boxSize, boxSize, PAL.white, PAL.border, 0.08, LINE_THIN);
    const [nr, ng, nb] = hexToRgb(PAL.navy);
    doc.setFillColor(nr, ng, nb);

    for (let row = 0; row < matrix.size; row++) {
      for (let col = 0; col < matrix.size; col++) {
        if (matrix.data[row * matrix.size + col]) {
          doc.rect(
            x + (col + quietModules) * cell,
            y + (row + quietModules) * cell,
            cell + 0.001,
            cell + 0.001,
            'F'
          );
        }
      }
    }
  };

  const drawLogo = (x: number, y: number, size: number) => {
    if (data.logoDataUrl && data.logoDataUrl.startsWith('data:image/png;base64,')) {
      try {
        doc.addImage(data.logoDataUrl, 'PNG', x, y, size, size);
        return;
      } catch {
        // fall back to vector mark
      }
    }
    drawVectorMarketeamLogo(doc, x, y, size);
  };

  const addPdfChrome = (
    pageNum: number,
    kicker: string,
    title: string,
    subtitle: string,
    isAppendix = false
  ) => {
    if (pageNum > 1) doc.addPage([SLIDE_W, SLIDE_H], 'landscape');
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.cream);
    rect(0, 0, SLIDE_W, 0.085, isAppendix ? PAL.navy : PAL.orange);
    drawText(kicker.toUpperCase(), 0.58, 0.24, 10.5, 9.8, isAppendix ? PAL.navy : PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(title, 0.58, 0.48, 12.15, 22.5, PAL.ink, { bold: true, maxLines: 1 });
    drawText(subtitle, 0.58, 0.99, 12.15, 11.4, PAL.muted, { maxLines: 1 });
    rect(0.58, 1.32, 12.17, 0.014, PAL.border);
    rect(0.58, 6.98, 12.17, 0.012, PAL.border);
    drawText(
      isAppendix
        ? 'MARKETEAM Lampiran Teknis & Kemitraan | Your Mark. Your Market. Your Team.'
        : 'MARKETEAM SaaS Commercial Pitch Deck | Your Mark. Your Market. Your Team.',
      0.58,
      7.08,
      9.4,
      9.2,
      PAL.muted,
      { maxLines: 1 }
    );
    drawText(
      `${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`,
      11.1,
      7.07,
      1.65,
      9.6,
      PAL.ink,
      { bold: true, align: 'right', maxLines: 1 }
    );
  };

  // ========================================================================
  // SLIDE 1 — COVER
  // ========================================================================
  {
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, 0.22, SLIDE_H, PAL.orange);
    rect(9.05, 0, 4.283, SLIDE_H, PAL.navyMid);
    rect(9.05, 0, 0.04, SLIDE_H, PAL.teal);

    drawText(`COMMERCIAL SAAS PITCH DECK  |  ${data.year}`, 0.72, 0.7, 7.6, 10.5, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText('MARKETEAM', 0.72, 1.15, 7.8, 42, PAL.onDark, { bold: true, maxLines: 1 });
    drawText('Your Mark. Your Market. Your Team.', 0.72, 2.02, 7.8, 20.5, '5EEAD4', {
      bold: true,
      maxLines: 1,
    });
    rect(0.72, 2.54, 2.35, 0.055, PAL.orange);

    drawText(
      'Satu meja kerja pemasaran digital terpadu untuk UMKM, Kreator, Tim Pemasaran, dan Agensi Indonesia.',
      0.72,
      2.88,
      7.85,
      16.2,
      PAL.onDarkMuted,
      { maxLines: 3, lineHeight: 1.32 }
    );
    drawText(
      'Brand Brain, Riset Pasar, Variasi Hook, SEO, 29 Layout Visual HD, Teleprompter HP, serta Jadwal Otomatis IG + TikTok (mulai paket Pro).',
      0.72,
      4.08,
      7.85,
      12.4,
      PAL.onDarkMuted,
      { maxLines: 3, lineHeight: 1.32 }
    );

    rect(0.72, 5.2, 7.9, 1.46, PAL.navyMid, PAL.darkBorder, 0.1, LINE_THIN);
    drawText(`Platform Live: ${data.appUrl}`, 0.98, 5.4, 7.38, 12.6, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });
    doc.link(0.98, 5.38, 6.8, 0.28, { url: data.appUrl });
    drawText(
      `Mulai ${data.starterMonthlyPrice}/bln (Starter)  |  Trial Gratis ${TRIAL_DURATION_DAYS} Hari  |  WA: ${data.whatsappDisplay}`,
      0.98,
      5.8,
      7.38,
      10.8,
      PAL.onDarkMuted,
      { maxLines: 1 }
    );
    drawText(
      `Auto-Publish IG + TikTok 24/7 aktif mulai paket Pro (${data.proMonthlyPrice}/bln)  |  Update ${data.dateLabel}`,
      0.98,
      6.16,
      7.38,
      10.2,
      '5EEAD4',
      { bold: true, maxLines: 1 }
    );

    drawLogo(10.18, 0.56, 2.02);

    const coverStats = [
      { k: '29 Layout HD', v: 'Carousel 4:5, Poster 1:1 & Story 9:16' },
      { k: 'Teks Custom', v: 'Skala 70%-220% & Teleprompter HP' },
      { k: 'Auto-Publish Pro+', v: 'IG + TikTok 24/7 mulai paket Pro' },
      { k: '5 Aplikasi', v: 'Terhubung ekosistem obee (Pro+)' },
    ];
    coverStats.forEach((st, idx) => {
      const sy = 2.86 + idx * 1.03;
      rect(9.42, sy, 3.54, 0.86, PAL.navy, PAL.darkBorder, 0.08, LINE_THIN);
      drawText(st.k, 9.64, sy + 0.14, 3.1, 13.5, idx % 2 === 0 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(st.v, 9.64, sy + 0.46, 3.1, 10, PAL.onDarkMuted, { maxLines: 1 });
    });
  }

  // ========================================================================
  // SLIDE 2 — MASALAH
  // ========================================================================
  {
    addPdfChrome(
      2,
      '01 | Masalah yang Sering Terjadi',
      'Mengapa Banyak Pemasaran Digital Sulit Konsisten?',
      'Bukan karena kurang ide - melainkan karena tidak ada satu sistem kerja terpadu dari identitas hingga tayang.'
    );
    PITCH_PAIN_POINTS.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.24;
      const y = 1.66 + row * 2.18;
      const w = 5.93;
      const h = 1.94;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);
      rect(x, y, 0.09, h, idx % 2 === 0 ? PAL.coral : PAL.orange);
      drawText(p.tag, x + 0.28, y + 0.18, w - 0.5, 9.8, idx % 2 === 0 ? PAL.coral : PAL.orange, {
        bold: true,
        maxLines: 1,
      });
      drawText(p.title, x + 0.28, y + 0.48, w - 0.5, 16, PAL.ink, { bold: true, maxLines: 1 });
      drawText(p.desc, x + 0.28, y + 0.88, w - 0.5, 11.4, PAL.body, {
        maxLines: 2,
        lineHeight: 1.28,
      });
      drawText(`Dampak: ${p.impact}`, x + 0.28, y + 1.48, w - 0.5, 10.8, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
    });

    rect(0.58, 6.06, 12.17, 0.72, PAL.navy, undefined, 0.09);
    drawText(
      'AKIBATNYA: Waktu tim habis untuk koordinasi & salin ulang antar aplikasi, bukan untuk memperbaiki penawaran dan penjualan.',
      0.86,
      6.29,
      11.6,
      11.6,
      PAL.onDark,
      { bold: true, maxLines: 1 }
    );
  }

  // ========================================================================
  // SLIDE 3 — SOLUSI (MARK -> MARKET -> TEAM)
  // ========================================================================
  {
    addPdfChrome(
      3,
      '02 | Solusi MARKETEAM',
      'Satu Sistem Kerja: MARK -> MARKET -> TEAM',
      'Menyambungkan identitas brand, riset & pesan jual, produksi visual HD, hingga jadwal tayang.'
    );
    PITCH_SOLUTION_PILLARS.forEach((p, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 4.94;
      rect(x, y, w, h, PAL.white, PAL.border, 0.1, LINE_THIN);
      rect(x, y, w, 1.0, p.accent);
      drawText(p.step, x + 0.22, y + 0.17, w - 0.44, 18.5, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(p.subtitle, x + 0.22, y + 0.6, w - 0.44, 11.4, PAL.cream, { maxLines: 1 });
      drawText(p.lead, x + 0.22, y + 1.24, w - 0.44, 11.6, PAL.ink, {
        bold: true,
        maxLines: 2,
        lineHeight: 1.28,
      });
      rect(x + 0.22, y + 1.9, w - 0.44, 0.016, PAL.border);

      p.bullets.forEach((b, bIdx) => {
        const by = y + 2.16 + bIdx * 0.66;
        drawCheckmark(x + 0.22, by + 0.04, 0.15, p.accent);
        drawText(b, x + 0.46, by, w - 0.68, 11.2, PAL.body, {
          maxLines: 2,
          lineHeight: 1.24,
        });
      });
    });
  }

  // ========================================================================
  // SLIDE 4 — ALUR KERJA HARIAN (ESTIMASI JUJUR + URUTAN TAB ASLI)
  // ========================================================================
  {
    addPdfChrome(
      4,
      '03 | Alur Kerja di Dalam Aplikasi',
      'Alur Lurus dari Identitas Brand ke Konten Siap Tayang',
      'Urutan kerja di aplikasi mengikuti tab dari kiri ke kanan (Brand Brain disusun dulu sebelum kampanye).'
    );

    PITCH_WORKFLOW_STEPS.forEach((st, idx) => {
      const x = 0.58 + idx * 2.46;
      const y = 1.72;
      const w = 2.3;
      const h = 3.1;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);
      rect(x, y, w, 0.08, idx === 4 ? PAL.teal : idx === 0 ? PAL.orange : PAL.navy);

      drawText(st.num, x + 0.2, y + 0.24, 0.7, 22, idx === 4 ? PAL.teal : PAL.orange, {
        bold: true,
        maxLines: 1,
      });
      drawText(st.time.toUpperCase(), x + 0.2, y + 0.74, w - 0.4, 9.2, PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(st.tab, x + 0.2, y + 1.02, w - 0.4, 13.8, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(st.desc, x + 0.2, y + 1.46, w - 0.4, 11, PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });

      if (idx < PITCH_WORKFLOW_STEPS.length - 1) {
        rect(x + w + 0.03, y + 1.46, 0.1, 0.04, PAL.orange);
      }
    });

    // Mini wireframe bar illustrating real workspace tab flow
    rect(0.58, 5.1, 12.17, 0.62, PAL.navy, undefined, 0.08);
    drawText('URUTAN TAB AKTIF:', 0.84, 5.29, 2.2, 10, '5EEAD4', { bold: true, maxLines: 1 });
    const tabs = ['Brand Brain', 'Campaign Studio', 'SEO Studio', 'Research Radar', 'Content Queue'];
    tabs.forEach((label, tIdx) => {
      const tx = 2.95 + tIdx * 1.92;
      rect(tx, 5.2, 1.72, 0.4, tIdx === 0 ? PAL.orange : PAL.navyMid, PAL.darkBorder, 0.06, LINE_THIN);
      drawText(label, tx + 0.06, 5.31, 1.6, 9.8, PAL.onDark, {
        bold: true,
        align: 'center',
        maxLines: 1,
      });
    });

    // Honest estimate callout
    rect(0.58, 5.92, 12.17, 0.86, PAL.creamDeep, PAL.border, 0.09, LINE_THIN);
    drawText('CATATAN ESTIMASI ALUR KERJA (BUKAN JANJI HASIL)', 0.84, 6.08, 11.6, 9.6, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      'Dengan konteks Brand Brain tersimpan sekali, draf pertama satu paket konten dapat disusun dalam estimasi +/- 15-25 menit (di luar sesi foto, revisi kreatif, & persetujuan klien).',
      0.84,
      6.33,
      11.6,
      10.8,
      PAL.body,
      { maxLines: 2, lineHeight: 1.24 }
    );
  }

  // ========================================================================
  // SLIDE 5 — CONTOH STRUKTUR VISUAL (29 LAYOUT HD)
  // ========================================================================
  {
    addPdfChrome(
      5,
      '04 | Visual Studio HD (29 Layout)',
      'Contoh Struktur Desain Siap Pakai Tanpa Pindah Aplikasi',
      'Pilih layout, sesuaikan posisi & ukuran teks Custom (70%-220%), lalu unduh gambar PNG HD.'
    );

    PITCH_VISUAL_SHOWCASE.forEach((item, idx) => {
      const x = 0.58 + idx * 3.1;
      const y = 1.64;
      const w = 2.86;
      const h = 4.42;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);

      // Stylized miniature slide frame representing each real layout geometry
      const fx = x + 0.24;
      const fy = y + 0.24;
      const fw = w - 0.48;
      const fh = item.ratio === '9:16' ? 3.12 : 2.9;

      if (idx === 0) {
        // Before/After split frame
        rect(fx, fy, fw / 2 - 0.02, fh, 'E2E8F0', PAL.border, 0.05, LINE_THIN);
        rect(fx + fw / 2 + 0.02, fy, fw / 2 - 0.02, fh, PAL.navy, undefined, 0.05);
        drawText('BEFORE', fx + 0.06, fy + 0.14, fw / 2 - 0.14, 7.6, PAL.navy, { bold: true, align: 'center' });
        drawText('AFTER', fx + fw / 2 + 0.08, fy + 0.14, fw / 2 - 0.14, 7.6, '5EEAD4', { bold: true, align: 'center' });
        rect(fx, fy + fh - 0.86, fw, 0.86, PAL.navy, undefined, 0);
        drawText('JUDUL PERBANDINGAN', fx + 0.14, fy + fh - 0.66, fw - 0.28, 9.8, PAL.onDark, {
          bold: true,
          align: 'center',
        });
        drawText('Subjudul singkat 1 baris', fx + 0.14, fy + fh - 0.34, fw - 0.28, 7.8, PAL.onDarkMuted, {
          align: 'center',
        });
      } else if (idx === 1) {
        // Editorial Magazine frame
        rect(fx, fy, fw, fh, PAL.creamDeep, PAL.border, 0.05, LINE_THIN);
        drawText('EDISI KHUSUS', fx + 0.16, fy + 0.2, fw - 0.32, 7.8, PAL.orange, { bold: true });
        rect(fx + 0.16, fy + 0.48, fw - 0.32, 1.38, PAL.navyMid, undefined, 0.04);
        drawText('AREA FOTO PRODUK', fx + 0.2, fy + 1.06, fw - 0.4, 8.2, PAL.onDarkMuted, { align: 'center' });
        drawText('Headline Editorial Kuat & Jelas', fx + 0.16, fy + 2.04, fw - 0.32, 10.6, PAL.ink, {
          bold: true,
          maxLines: 2,
        });
        rect(fx + 0.16, fy + 2.6, 0.8, 0.18, PAL.orange, undefined, 0.04);
        drawText('GESER ->', fx + 0.16, fy + 2.64, 0.8, 6.6, PAL.onDark, { bold: true, align: 'center' });
      } else if (idx === 2) {
        // Big Stat / Proof frame
        rect(fx, fy, fw, fh, PAL.navy, undefined, 0.05);
        drawText('POIN UTAMA', fx + 0.16, fy + 0.28, fw - 0.32, 8, '5EEAD4', { bold: true, align: 'center' });
        drawText('01', fx + 0.16, fy + 0.78, fw - 0.32, 42, PAL.orange, { bold: true, align: 'center' });
        rect(fx + 0.65, fy + 1.62, fw - 1.3, 0.03, '5EEAD4');
        drawText('Highlight 1 angka atau fakta penting yang mudah diingat.', fx + 0.24, fy + 1.84, fw - 0.48, 9.2, PAL.onDarkMuted, {
          align: 'center',
          maxLines: 3,
          lineHeight: 1.25,
        });
      } else {
        // Interactive Story 9:16 frame
        const sw = fw * 0.76;
        const sx = fx + (fw - sw) / 2;
        rect(sx, fy, sw, fh - 0.22, PAL.navyMid, PAL.teal, 0.08, LINE_THIN);
        drawText('STORY POLL 9:16', sx + 0.14, fy + 0.26, sw - 0.28, 8, '5EEAD4', {
          bold: true,
          align: 'center',
        });
        drawText('Mana yang paling sering terjadi?', sx + 0.14, fy + 0.68, sw - 0.28, 9.8, PAL.onDark, {
          bold: true,
          align: 'center',
          maxLines: 2,
        });
        rect(sx + 0.18, fy + 1.46, sw - 0.36, 0.38, PAL.white, undefined, 0.06);
        drawText('Opsi A: Kurang Ide', sx + 0.2, fy + 1.59, sw - 0.4, 8, PAL.ink, { bold: true, align: 'center' });
        rect(sx + 0.18, fy + 1.98, sw - 0.36, 0.38, PAL.orange, undefined, 0.06);
        drawText('Opsi B: Kurang Waktu', sx + 0.2, fy + 2.11, sw - 0.4, 8, PAL.onDark, { bold: true, align: 'center' });
      }

      const infoY = y + 3.44;
      drawText(`${item.ratio}  |  ${item.name}`, x + 0.24, infoY, w - 0.48, 11.4, PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(item.note, x + 0.24, infoY + 0.3, w - 0.48, 10, PAL.muted, {
        maxLines: 2,
        lineHeight: 1.24,
      });
    });

    rect(0.58, 6.22, 12.17, 0.56, PAL.tealBg, PAL.teal, 0.08, LINE_THIN);
    drawText(
      'Catatan jujur: Di atas adalah ilustrasi struktur layout bawaan Visual Studio HD. Tambahkan tangkapan layar ekspor brand Anda saat presentasi ke klien.',
      0.84,
      6.41,
      11.65,
      10.4,
      PAL.teal,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // ========================================================================
  // SLIDE 6 — FITUR INTI (RINGKAS, NON-TEKNIS, TANPA PENGULANGAN)
  // ========================================================================
  {
    addPdfChrome(
      6,
      '05 | Fitur Inti MARKETEAM',
      'Semua Kebutuhan Konten dalam 1 Meja Kerja',
      'Dirangkum ringkas agar mudah dipahami pemilik usaha, tim pemasaran, maupun konsultan.'
    );
    PITCH_CORE_FEATURES.forEach((f, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.58 + col * 4.14;
      const y = 1.66 + row * 2.54;
      const w = 3.89;
      const h = 2.28;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);
      rect(x + 0.22, y + 0.2, 0.48, 0.42, row === 0 ? PAL.navy : PAL.teal, undefined, 0.07);
      drawText(f.num, x + 0.22, y + 0.31, 0.48, 12, PAL.onDark, { bold: true, align: 'center' });
      drawText(f.tag, x + 0.82, y + 0.33, w - 1.04, 9.4, PAL.orange, {
        bold: true,
        align: 'right',
        maxLines: 1,
      });
      drawText(f.title, x + 0.22, y + 0.8, w - 0.44, 14.2, PAL.ink, { bold: true, maxLines: 1 });
      drawText(f.desc, x + 0.22, y + 1.2, w - 0.44, 11, PAL.body, {
        maxLines: 3,
        lineHeight: 1.28,
      });
    });
  }

  // ========================================================================
  // SLIDE 7 — KEUNGGULAN LOKAL INDONESIA (FIX B3: KLAIM BPOM REALISTIS)
  // ========================================================================
  {
    addPdfChrome(
      7,
      '06 | Keunggulan Lokal Indonesia',
      'Dirancang Khusus untuk Bisnis & Kreator Nusantara',
      'Hal praktis yang relevan sejak hari pertama dipakai untuk pasar Indonesia.'
    );
    PITCH_LOCAL_ADVANTAGES.forEach((loc, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.58 + col * 4.14;
      const y = 1.68 + row * 2.48;
      const w = 3.89;
      const h = 2.22;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);
      drawText(loc.num, x + 0.24, y + 0.22, 0.65, 19, idx % 2 === 0 ? PAL.orange : PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(loc.title, x + 0.24, y + 0.72, w - 0.48, 14.8, PAL.ink, { bold: true, maxLines: 1 });
      drawText(loc.desc, x + 0.24, y + 1.14, w - 0.48, 11, PAL.body, {
        maxLines: 3,
        lineHeight: 1.28,
      });
    });
  }

  // ========================================================================
  // SLIDE 8 — BUKTI & TRANSPARANSI PRODUK (ZERO FAKE TESTIMONIALS)
  // ========================================================================
  {
    addPdfChrome(
      8,
      '07 | Bukti & Transparansi',
      'Tidak Perlu Percaya Janji - Coba Langsung pada Brand Anda',
      'Kami hanya menampilkan fakta aplikasi yang aktif dan menjaga transparansi tanpa testimoni fiktif.'
    );

    // Left panel: verified live capabilities
    rect(0.58, 1.68, 6.22, 4.92, PAL.white, PAL.border, 0.1, LINE_THIN);
    rect(0.58, 1.68, 6.22, 0.62, PAL.teal);
    drawText('SUDAH AKTIF & DAPAT DIUJI HARI INI', 0.86, 1.88, 5.66, 11.2, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });
    PITCH_PROOF_VERIFIED_FACTS.forEach((fact, idx) => {
      const fy = 2.58 + idx * 0.74;
      drawCheckmark(0.86, fy + 0.04, 0.16, PAL.teal);
      drawText(fact, 1.14, fy, 5.36, 11.4, PAL.body, {
        maxLines: 2,
        lineHeight: 1.28,
      });
    });

    // Right panel: honest testimonial/case study slot
    rect(7.08, 1.68, 5.67, 4.92, PAL.creamDeep, PAL.border, 0.1, LINE_THIN);
    rect(7.08, 1.68, 5.67, 0.62, PAL.navy);
    drawText('TESTIMONI & STUDI KASUS PENGGUNA', 7.36, 1.88, 5.1, 11.2, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });
    drawText('Slot Khusus Bukti Nyata Klien', 7.36, 2.66, 5.1, 17, PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      'Dokumentasi studi kasus dan testimoni dari pengguna aktif & program binaan UMKM akan ditambahkan setelah terverifikasi dan mendapat izin publikasi.',
      7.36,
      3.16,
      5.1,
      11.6,
      PAL.body,
      { maxLines: 4, lineHeight: 1.32 }
    );

    rect(7.36, 4.62, 5.1, 1.56, PAL.white, PAL.orange, 0.09, LINE_MED);
    drawText('CARA TERBAIK MEMBUKTIKAN:', 7.62, 4.84, 4.58, 9.8, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      `Gunakan Trial Gratis ${TRIAL_DURATION_DAYS} Hari (${TRIAL_CREDIT_LIMIT} Kredit AI) atau jadwalkan Live Demo 15 menit memakai contoh produk bisnis Anda sendiri.`,
      7.62,
      5.14,
      4.58,
      11.4,
      PAL.ink,
      { bold: true, maxLines: 3, lineHeight: 1.3 }
    );
  }

  // ========================================================================
  // SLIDE 9 — PERBANDINGAN BIAYA (EXACT VERIFIED SUM: Rp 1,27 jt - 3,30 jt)
  // ========================================================================
  {
    addPdfChrome(
      9,
      '08 | Perbandingan Biaya Bulanan',
      'Bandingkan Biaya Merakit Banyak Aplikasi Sendiri',
      'Seluruh total dijumlahkan langsung dari kisaran biaya per baris (sinkron dengan billing aktif).'
    );

    const colX = [0.58, 3.9, 8.15];
    const colW = [3.32, 4.25, 4.6];
    let curY = 1.56;

    // Header
    rect(colX[0], curY, colW[0], 0.48, PAL.navy, PAL.border);
    rect(colX[1], curY, colW[1], 0.48, PAL.navy, PAL.border);
    rect(colX[2], curY, colW[2], 0.48, PAL.teal, PAL.border);
    drawText('KEBUTUHAN', colX[0] + 0.16, curY + 0.14, colW[0] - 0.32, 10.4, PAL.onDark, { bold: true });
    drawText('TOOLS TERPISAH (KISARAN PASAR)', colX[1] + 0.16, curY + 0.14, colW[1] - 0.32, 10.4, PAL.onDark, { bold: true });
    drawText('MARKETEAM (1 MEJA KERJA)', colX[2] + 0.16, curY + 0.14, colW[2] - 0.32, 10.4, PAL.onDark, { bold: true });
    curY += 0.48;

    data.costSummary.rows.forEach((r) => {
      const rh = 0.54;
      rect(colX[0], curY, colW[0], rh, PAL.white, PAL.border);
      rect(colX[1], curY, colW[1], rh, PAL.white, PAL.border);
      rect(colX[2], curY, colW[2], rh, PAL.white, PAL.border);
      drawText(r.need, colX[0] + 0.16, curY + 0.17, colW[0] - 0.32, 11, PAL.ink, { bold: true });
      drawText(r.separateLabel, colX[1] + 0.16, curY + 0.17, colW[1] - 0.32, 11, PAL.body, { maxLines: 1 });
      drawText(r.marketeamLabel, colX[2] + 0.16, curY + 0.17, colW[2] - 0.32, 11, PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      curY += rh;
    });

    // Total row (EXACT sum!)
    const th = 0.72;
    rect(colX[0], curY, colW[0], th, PAL.creamDeep, PAL.border);
    rect(colX[1], curY, colW[1], th, PAL.coralBg, PAL.border);
    rect(colX[2], curY, colW[2], th, PAL.tealBg, PAL.border);
    drawText('JUMLAH BIAYA / BULAN', colX[0] + 0.16, curY + 0.25, colW[0] - 0.32, 11.4, PAL.ink, { bold: true });
    drawText(data.costSummary.totalSeparateLabel, colX[1] + 0.16, curY + 0.25, colW[1] - 0.32, 12, PAL.coral, {
      bold: true,
      maxLines: 1,
    });
    drawText(
      `Pro ${data.proMonthlyPrice}/bln (Hemat ${data.costSummary.proSavingsLabel})`,
      colX[2] + 0.16,
      curY + 0.14,
      colW[2] - 0.32,
      11.4,
      PAL.teal,
      { bold: true, maxLines: 1 }
    );
    drawText(
      'Pembanding sebanding (Scheduler 24/7 + VO AI).',
      colX[2] + 0.16,
      curY + 0.41,
      colW[2] - 0.32,
      9,
      PAL.muted,
      { maxLines: 1 }
    );
    curY += th + 0.22;

    // Transparent tier comparison strip including Agensi & Starter
    const tiers = [
      {
        title: `Starter ${data.starterMonthlyPrice}/bln`,
        note: 'Fitur dasar (jadwal manual, tanpa VO AI).',
      },
      {
        title: `Pro ${data.proMonthlyPrice}/bln (Sebanding)`,
        note: `Hemat ${data.costSummary.proSavingsLabel} vs gabungan tools di atas.`,
      },
      {
        title: `Agensi ${data.agencyMonthlyPrice}/bln (Hingga 20 Brand)`,
        note: `Hemat ${data.costSummary.agencySavingsLabel} vs 1 set tools terpisah.`,
      },
    ];
    tiers.forEach((t, idx) => {
      const tx = 0.58 + idx * 4.14;
      rect(tx, curY, 3.89, 0.72, PAL.white, idx === 1 ? PAL.teal : PAL.border, 0.08, idx === 1 ? LINE_MED : LINE_THIN);
      drawText(t.title, tx + 0.18, curY + 0.14, 3.53, 10.4, idx === 1 ? PAL.teal : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(t.note, tx + 0.18, curY + 0.4, 3.53, 9.2, PAL.muted, { maxLines: 1 });
    });

    drawText(
      `Harga sinkron dengan billing aktif MARKETEAM per ${data.dateLabel}. Estimasi biaya tools pihak ketiga bersifat kisaran pasar (belum termasuk biaya SDM/desainer).`,
      0.58,
      6.62,
      12.17,
      9.2,
      PAL.muted,
      { italic: true, maxLines: 1 }
    );
  }

  // ========================================================================
  // SLIDE 10 — PAKET, HARGA & CONTOH NILAI KREDIT AI (FIX A1, B6, B7)
  // ========================================================================
  {
    addPdfChrome(
      10,
      '09 | Skema Paket Langganan SaaS',
      'Pilihan Paket Fleksibel untuk UMKM, Tim & Agensi',
      `Harga resmi MARKETEAM (${data.dateLabel}) - coba gratis dulu, tingkatkan sesuai kebutuhan.`
    );

    data.plans.forEach((plan, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.5;
      const w = 3.89;
      const h = 4.22;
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
        rect(x + 2.02, y + 0.14, 1.68, 0.28, PAL.orange, undefined, 0.06);
        drawText((plan.badgeText || 'Populer').toUpperCase(), x + 2.02, y + 0.21, 1.68, 8.8, PAL.onDark, {
          bold: true,
          align: 'center',
          maxLines: 1,
        });
      }
      drawText(plan.name.toUpperCase(), x + 0.22, y + 0.15, 1.75, 15.2, isPop ? PAL.orange : PAL.navy, {
        bold: true,
        maxLines: 1,
      });
      drawText(plan.audienceLabel, x + 0.22, y + 0.46, w - 0.44, 9.8, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 1,
      });
      drawText(`${plan.monthlyPrice}/bln`, x + 0.22, y + 0.76, w - 0.44, 20.5, isPop ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(
        `Tahunan: ${plan.yearlyPrice} (${plan.yearlySaveLabel})`,
        x + 0.22,
        y + 1.18,
        w - 0.44,
        9.4,
        isPop ? '5EEAD4' : PAL.teal,
        { bold: true, maxLines: 1 }
      );
      rect(x + 0.22, y + 1.46, w - 0.44, 0.62, isPop ? PAL.navyMid : PAL.cream, undefined, 0.07);
      drawText(
        `${plan.monthlyCreditLimit} Kredit  |  ${plan.maxBrands} Brand  |  ${plan.maxTeamMembers} Tim`,
        x + 0.3,
        y + 1.56,
        w - 0.6,
        10.2,
        isPop ? PAL.onDark : PAL.ink,
        { bold: true, maxLines: 1 }
      );
      drawText(plan.webhookLabel, x + 0.3, y + 1.82, w - 0.6, 8.9, isPop ? PAL.onDarkMuted : PAL.muted, {
        maxLines: 1,
      });

      // 5 rows spaced cleanly inside [y + 2.24 .. y + 4.02] — ZERO overflow guaranteed!
      plan.highlights.slice(0, 5).forEach((hl, hIdx) => {
        const hy = y + 2.24 + hIdx * 0.36;
        drawCheckmark(x + 0.22, hy + 0.03, 0.13, isPop ? '5EEAD4' : PAL.teal);
        drawText(hl, x + 0.43, hy, w - 0.64, 9.6, isPop ? PAL.onDarkMuted : PAL.body, {
          maxLines: 1,
        });
      });
    });

    // Credit Value Guide Strip (derived from AI_CREDIT_WEIGHT_GUIDE)
    rect(0.58, 5.84, 12.17, 0.56, PAL.creamDeep, PAL.border, 0.08, LINE_THIN);
    drawText(
      '120 Kredit Starter setara +/- 120 caption/audit (1 kredit)  |  60 riset/audit visual (2 kredit)  |  40 Campaign Brief / Kalender 30 Hari / Artikel SEO (3 kredit).',
      0.76,
      6.04,
      11.8,
      9.4,
      PAL.ink,
      { bold: true, align: 'center', maxLines: 1 }
    );

    // Trial Strip
    rect(0.58, 6.48, 12.17, 0.42, PAL.tealBg, PAL.teal, 0.08, LINE_THIN);
    drawText(
      `TRIAL GRATIS ${TRIAL_DURATION_DAYS} HARI (${TRIAL_CREDIT_LIMIT} Kredit AI, ${TRIAL_MAX_BRANDS} Brand, Tanpa Kartu Kredit)  |  Bayar via Mayar, Lynk.id & WA  |  Jalur khusus UMKM Binaan & Alumni`,
      0.76,
      6.62,
      11.8,
      9.6,
      PAL.teal,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // ========================================================================
  // SLIDE 11 — AJAKAN & KONTAK RESMI (WA + LINK + REAL VECTOR QR CODE)
  // ========================================================================
  {
    doc.addPage([SLIDE_W, SLIDE_H], 'landscape');
    rect(0, 0, SLIDE_W, SLIDE_H, PAL.navy);
    rect(0, 0, SLIDE_W, 0.1, PAL.orange);

    drawLogo(0.68, 0.5, 1.04);

    drawText('LANGKAH SELANJUTNYA  |  MULAI HARI INI', 1.92, 0.58, 10.6, 10.8, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText('Siap Merapikan Pemasaran Brand Anda?', 1.92, 0.92, 10.6, 25.5, PAL.onDark, {
      bold: true,
      maxLines: 1,
    });

    const nextSteps = [
      {
        num: '01',
        title: `Trial Gratis ${TRIAL_DURATION_DAYS} Hari`,
        desc: `Buka ${data.appUrl}, isi 1 Brand Brain bisnis Anda & coba fitur utama tanpa kartu kredit.`,
      },
      {
        num: '02',
        title: 'Live Demo 15 Menit',
        desc: 'Simulasi langsung memakai produk Anda (Auto-Publish IG + TikTok mulai paket Pro).',
      },
      {
        num: '03',
        title: 'Aktivasi / Program B2B',
        desc: `Starter ${data.starterMonthlyPrice}, Pro ${data.proMonthlyPrice}, Agensi ${data.agencyMonthlyPrice}, atau jalur UMKM Binaan / Dinas.`,
      },
    ];

    nextSteps.forEach((ns, idx) => {
      const x = 0.68 + idx * 4.06;
      const y = 1.88;
      const w = 3.84;
      const h = 2.48;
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
      drawText(ns.num, x + 0.24, y + 0.18, 0.7, 19, idx === 1 ? PAL.orange : '5EEAD4', {
        bold: true,
        maxLines: 1,
      });
      drawText(ns.title, x + 0.24, y + 0.64, w - 0.48, 15.8, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(ns.desc, x + 0.24, y + 1.12, w - 0.48, 11.4, PAL.onDarkMuted, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });

    // Contact card with clickable URLs + scannable WhatsApp QR code
    rect(0.68, 4.68, 11.97, 2.08, PAL.white, undefined, 0.1);
    drawText('KONTAK RESMI & AKTIVASI MARKETEAM', 0.98, 4.9, 8.2, 10.2, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    drawText(`Platform Live: ${data.appUrl}`, 0.98, 5.24, 8.4, 14.5, PAL.ink, {
      bold: true,
      maxLines: 1,
    });
    doc.link(0.98, 5.22, 7.6, 0.3, { url: data.appUrl });

    drawText(`WhatsApp Admin: ${data.whatsappDisplay}`, 0.98, 5.66, 8.4, 13.8, PAL.orange, {
      bold: true,
      maxLines: 1,
    });
    drawText(`Klik langsung: https://wa.me/${data.whatsappDigits}`, 0.98, 6.02, 8.4, 11.2, PAL.teal, {
      bold: true,
      maxLines: 1,
    });
    doc.link(0.98, 5.99, 6.8, 0.24, { url: data.whatsappUrl });

    drawText(
      'Lampiran di halaman berikut: A. Infrastruktur & Keamanan  |  B. Ekosistem 5 Aplikasi  |  C. Segmen & Kemitraan B2B',
      0.98,
      6.38,
      9.2,
      9.4,
      PAL.muted,
      { maxLines: 1 }
    );

    // Real vector QR Code on right
    const qrSize = 1.46;
    const qrX = 10.92;
    const qrY = 4.86;
    drawQrCode(data.whatsappUrl, qrX, qrY, qrSize);
    doc.link(qrX, qrY, qrSize, qrSize, { url: data.whatsappUrl });
    drawText('Scan untuk Chat WA', qrX - 0.14, 6.4, qrSize + 0.28, 8.8, PAL.ink, {
      bold: true,
      align: 'center',
      maxLines: 1,
    });

    drawText(`11 / ${TOTAL_SLIDES}`, 11.1, 7.06, 1.55, 10.2, PAL.orange, {
      bold: true,
      align: 'right',
      maxLines: 1,
    });
  }

  // ========================================================================
  // SLIDE 12 — LAMPIRAN A: INFRASTRUKTUR & KEAMANAN (TEKNIS)
  // ========================================================================
  {
    addPdfChrome(
      12,
      'Lampiran A | Infrastruktur & Keamanan',
      'Fondasi Cloud Aman untuk Data Brand & Klien',
      'Arsitektur teknis untuk tinjauan tim IT, agensi, maupun institusi mitra.',
      true
    );
    PITCH_APPENDIX_INFRA.forEach((sec, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.24;
      const y = 1.7 + row * 2.12;
      const w = 5.93;
      const h = 1.88;
      rect(x, y, w, h, PAL.white, PAL.border, 0.09, LINE_THIN);
      rect(x, y, 0.09, h, sec.accent);
      drawText(`0${idx + 1}`, x + 0.28, y + 0.22, 0.6, 17, sec.accent, { bold: true, maxLines: 1 });
      drawText(sec.title, x + 0.28, y + 0.62, w - 0.52, 15.2, PAL.ink, { bold: true, maxLines: 1 });
      drawText(sec.desc, x + 0.28, y + 1.04, w - 0.52, 11.2, PAL.body, {
        maxLines: 3,
        lineHeight: 1.28,
      });
    });

    rect(0.58, 6.02, 12.17, 0.72, PAL.creamDeep, PAL.border, 0.09, LINE_THIN);
    drawText(
      'STACK PRODUKSI: Firebase Auth  |  Cloud Firestore  |  Vercel Serverless  |  Upstash QStash 24/7  |  Make.com / n8n / Zapier',
      0.84,
      6.28,
      11.65,
      10.6,
      PAL.navy,
      { bold: true, align: 'center', maxLines: 1 }
    );
  }

  // ========================================================================
  // SLIDE 13 — LAMPIRAN B: EKOSISTEM 5 APLIKASI
  // ========================================================================
  {
    addPdfChrome(
      13,
      'Lampiran B | Ekosistem Terintegrasi',
      'Sinergi 5 Aplikasi dalam Satu Rantai Kerja Kreatif',
      'MARKETEAM terhubung 1-klik ke obee Business Machine dan 3 studio video (mulai paket Pro).',
      true
    );
    PITCH_ECOSYSTEM_APPS.forEach((app, idx) => {
      const isTop = idx < 2;
      const x = isTop ? 0.58 + idx * 6.24 : 0.58 + (idx - 2) * 4.14;
      const y = isTop ? 1.72 : 4.18;
      const w = isTop ? 5.93 : 3.89;
      const h = isTop ? 2.16 : 2.5;
      const isHub = idx === 1;

      rect(
        x,
        y,
        w,
        h,
        isHub ? PAL.navy : PAL.white,
        isHub ? PAL.orange : PAL.border,
        0.1,
        isHub ? LINE_MED : LINE_THIN
      );
      if (!isTop) rect(x, y, w, 0.08, PAL.teal);
      drawText(app.tag, x + 0.22, y + 0.22, w - 0.44, 9.4, isHub ? PAL.orange : PAL.teal, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.name, x + 0.22, y + 0.56, w - 0.44, 16.5, isHub ? PAL.onDark : PAL.ink, {
        bold: true,
        maxLines: 1,
      });
      drawText(app.desc, x + 0.22, y + 1.06, w - 0.44, 11.4, isHub ? PAL.onDarkMuted : PAL.body, {
        maxLines: 4,
        lineHeight: 1.28,
      });
    });
  }

  // ========================================================================
  // SLIDE 14 — LAMPIRAN C: SEGMEN & SKEMA KEMITRAAN B2B / CSR
  // ========================================================================
  {
    addPdfChrome(
      14,
      'Lampiran C | Segmen & Kemitraan',
      'Tiga Jalur Kerja Sama: UMKM, Agensi & Dinas / CSR',
      'Kapasitas transparan sesuai paket aktif - tanpa klaim melebihi batas sistem.',
      true
    );
    PITCH_PARTNERSHIP_TRACKS.forEach((tr, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.68;
      const w = 3.89;
      const h = 4.94;
      rect(x, y, w, h, PAL.white, tr.accent, 0.1, LINE_MED);
      rect(x, y, w, 0.94, tr.accent);
      drawText(tr.track, x + 0.22, y + 0.16, w - 0.44, 9.4, PAL.cream, {
        bold: true,
        maxLines: 1,
      });
      drawText(tr.title, x + 0.22, y + 0.45, w - 0.44, 14.6, PAL.onDark, {
        bold: true,
        maxLines: 1,
      });
      drawText(`Cocok: ${tr.ideal}`, x + 0.22, y + 1.16, w - 0.44, 10.6, PAL.navy, {
        bold: true,
        maxLines: 2,
        lineHeight: 1.26,
      });
      rect(x + 0.22, y + 1.72, w - 0.44, 0.016, PAL.border);

      tr.bullets.forEach((b, bIdx) => {
        const by = y + 2.02 + bIdx * 0.92;
        drawCheckmark(x + 0.22, by + 0.04, 0.15, tr.accent);
        drawText(b, x + 0.46, by, w - 0.68, 11.4, PAL.body, {
          maxLines: 3,
          lineHeight: 1.28,
        });
      });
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
  const data = normalizePitchData({
    billingConfig: options?.billingConfig ?? DEFAULT_SAAS_BILLING_CONFIG,
    appUrl: options?.appUrl,
    logoDataUrl: options?.logoDataUrl,
    whatsappOverride: options?.whatsappOverride,
  });
  const { doc, filename } = buildMarketeamSaasPitchDeckPdfDoc(data);
  const arrayBuffer = doc.output('arraybuffer');
  return {
    buffer: Buffer.from(arrayBuffer),
    filename,
  };
}
