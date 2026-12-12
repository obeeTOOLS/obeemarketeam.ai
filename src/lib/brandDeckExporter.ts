import { jsPDF } from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import {
  getBrandVisualIdentity,
  getVisualFontOption,
  type BrandBrain,
} from '../shared/marketingTypes';
import {
  generateObeeAcademyLogoDataUrl,
  OBEE_ACADEMY_BRAND_ID,
} from './obeeAcademyStarterKit';

interface DeckPalette {
  dark: string; // Hex without '#'
  lightCanvas: string;
  accent: string;
  secondary: string;
  cardBg: string;
  inkDark: string;
  inkMuted: string;
  inkOnDark: string;
  inkOnAccent: string;
  border: string;
  rawPrimary: string;
  rawSecondary: string;
  rawAccent: string;
  rawText: string;
}

interface DeckTier {
  tag: string;
  title: string;
  price: string;
  audience: string;
  items: string[];
  roleNote: string;
}

interface DeckPillar {
  label: string;
  pct: number;
  desc: string;
}

interface NormalizedDeckContent {
  brandName: string;
  subtitle: string;
  handle: string;
  website: string;
  year: string;
  tagline: string;
  industryNiche: string;
  overviewStory: string;
  kpis: Array<{ value: string; label: string }>;
  painPoints: string[];
  valueProp: string;
  positioningStatement: string;
  comparisons: Array<{ oldWay: string; ourWay: string }>;
  brandValues: Array<{ title: string; desc: string }>;
  toneStyle: string;
  doUse: string[];
  avoidWords: string[];
  audienceSegments: Array<{ title: string; detail: string }>;
  isObeeAcademy: boolean;
  visualGuidelines: string;
  colorRatioSummary: string;
  photoDirectionSummary: string;
  fontLabel: string;
  layoutLabel: string;
  logoDataUrl?: string;
  valueLadder: DeckTier[];
  curriculumColumns: Array<{ title: string; bullets: string[] }>;
  platformAdvantages: Array<{ title: string; desc: string }>;
  caseStudies: Array<{ name: string; context: string; impact: string }>;
  proofPoints: string[];
  contentPillars: DeckPillar[];
  roadmapSteps: Array<{ phase: string; title: string; detail: string }>;
  closingCtas: Array<{ title: string; desc: string }>;
}

function stripHash(hex: string, fallback: string): string {
  const cleaned = String(hex || '')
    .trim()
    .replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  return fallback;
}

function hexToRgb(hexNoHash: string): [number, number, number] {
  const h = stripHash(hexNoHash, '1F3A5F');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function getLuminance(hexNoHash: string): number {
  const [r, g, b] = hexToRgb(hexNoHash).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveDeckPalette(brand: BrandBrain): DeckPalette {
  const vi = getBrandVisualIdentity(brand);
  const p = stripHash(vi.primaryColor, '1F3A5F');
  const s = stripHash(vi.secondaryColor, 'FFF7EC');
  const a = stripHash(vi.accentColor, 'F28C28');
  const t = stripHash(vi.textColor, '1E2426');

  const pLum = getLuminance(p);
  const sLum = getLuminance(s);
  const aLum = getLuminance(a);

  // Pick deep surface for executive cover/dark slides and warm light surface for content slides
  const dark = pLum < 0.36 ? p : aLum < 0.36 ? a : '1F3A5F';
  const lightCanvas = sLum > 0.72 ? s : pLum > 0.72 ? p : 'FAF7F2';
  const accent = a === dark ? (pLum > 0.2 && pLum < 0.75 ? p : 'F28C28') : a;

  return {
    dark,
    lightCanvas,
    accent,
    secondary: s,
    cardBg: 'FFFFFF',
    inkDark: getLuminance(t) < 0.35 ? t : '1E2426',
    inkMuted: '526071',
    inkOnDark: getLuminance(dark) < 0.45 ? 'FFFFFF' : '1E2426',
    inkOnAccent: getLuminance(accent) < 0.45 ? 'FFFFFF' : '1E2426',
    border: 'E2D9CC',
    rawPrimary: `#${p}`,
    rawSecondary: `#${s}`,
    rawAccent: `#${a}`,
    rawText: `#${t}`,
  };
}

function clampText(text: string, maxLen: number): string {
  const normalized = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
}

function parseBulletLines(raw: string, maxItems = 6): string[] {
  return String(raw || '')
    .split(/\n+/)
    .map((line) => line.replace(/^[•\-*\d.)]+\s*/, '').trim())
    .filter((line) => line.length > 6)
    .slice(0, maxItems);
}

function parseValueItem(raw: string): { title: string; desc: string } {
  const parts = raw.split(/[:–—-]/);
  if (parts.length >= 2 && parts[0].trim().length <= 42) {
    return {
      title: parts[0].trim(),
      desc: parts.slice(1).join(':').trim(),
    };
  }
  return {
    title: 'Nilai Inti Brand',
    desc: raw.trim(),
  };
}

function buildNormalizedDeckContent(brand: BrandBrain): NormalizedDeckContent {
  const vi = getBrandVisualIdentity(brand);
  const fontOpt = getVisualFontOption(vi.fontStyle);
  const firstDoc = brand.knowledgeDocs?.[0];
  const isObeeAcademy =
    brand.id === OBEE_ACADEMY_BRAND_ID ||
    brand.brandName.toLowerCase().includes('obeeacademy');

  const handle =
    vi.watermarkHandle?.trim() ||
    `@${brand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'brand'}`;
  const website = isObeeAcademy
    ? 'obeeacademy.vercel.app'
    : `instagram.com/${handle.replace(/^@/, '')}`;

  const tagline =
    firstDoc?.taglines?.[0] ||
    clampText(brand.usp, 110) ||
    `${brand.brandName} — Strategi, Visual & Pertumbuhan Terukur`;

  const overviewStory =
    firstDoc?.brandStoryAndOverview ||
    `${brand.brandName} bergerak di bidang ${brand.industryNiche}. ${brand.usp}`;

  const kpis = isObeeAcademy
    ? [
        { value: '120+ Brand', label: 'Rekam jejak praktisi Obeecreatives sejak 2021' },
        { value: '12+ Modul', label: 'Kurikulum siap pakai: Visual, Branding, Closing & Keuangan' },
        { value: '100% Praktik', label: 'Slide live di HP via QR, lembar kerja & bedah karya nyata' },
      ]
    : [
        {
          value: `${Math.max(3, brand.showcaseProjects?.length || 3)}+ Proyek`,
          label: 'Portofolio & studi kasus terdokumentasi di Brand Brain',
        },
        {
          value: brand.brandMode === 'community' ? 'Komunitas' : brand.brandMode === 'personal' ? 'Founder' : 'Bisnis',
          label: `Fokus positioning ${brand.brandName}`,
        },
        {
          value: brand.defaultLanguage === 'en' ? 'Global / EN' : 'Indonesia',
          label: 'Standar komunikasi & identitas merek konsisten',
        },
      ];

  const painPoints = (brand.targetAudience?.corePainPoints || [])
    .filter(Boolean)
    .slice(0, 4);
  while (painPoints.length < 4) {
    painPoints.push(
      'Pesan merek belum seragam antar kanal sehingga calon pelanggan ragu mengambil keputusan.'
    );
  }

  const comparisons = isObeeAcademy
    ? [
        {
          oldWay: 'Seminar teori satu arah — peserta hanya memotret layar proyektor lalu lupa dipraktikkan.',
          ourWay: 'Workshop interaktif via obeeAcademy: slide real-time di HP (QR), lembar kerja, & bedah karya.',
        },
        {
          oldWay: 'Jasa desain murah satuan — terjebak perang harga tanpa sistem strategi & margin tipis.',
          ourWay: 'Model Hybrid: Kelas Praktik & Program In-House Instansi + Pendampingan Studio Kreatif Obeecreatives.',
        },
        {
          oldWay: 'Konten visual estetik saja tanpa arah closing WA, value proposition, atau hitungan HPP.',
          ourWay: 'Kurikulum end-to-end: Foto Produk + Kemasan + Konten + Closing WA + Laporan Keuangan 1 Halaman.',
        },
      ]
    : [
        {
          oldWay: 'Komunikasi acak tanpa panduan identitas visual & pilar pesan yang jelas.',
          ourWay: `Sistem Brand Brain ${brand.brandName}: visual konsisten, pesan tajam, dan CTA natural.`,
        },
        {
          oldWay: 'Fokus perang harga murah yang menggerus kepercayaan dan margin bisnis.',
          ourWay: clampText(brand.usp, 130),
        },
        {
          oldWay: 'Eksekusi terpisah-pisah tanpa evaluasi dampak bisnis yang terukur.',
          ourWay: 'Pendekatan terstruktur berbasis data audiens, studi kasus nyata, dan optimasi berkala.',
        },
      ];

  const rawValues = firstDoc?.brandValues?.length
    ? firstDoc.brandValues.slice(0, 3)
    : [
        'Kualitas & Konsistensi: Menjaga standar eksekusi yang rapi di setiap titik temu pelanggan.',
        'Berbasis Strategi: Setiap karya visual dan pesan memiliki tujuan bisnis yang terukur.',
        'Dampak Nyata: Fokus pada hasil yang langsung dirasakan oleh audiens dan mitra.',
      ];
  const brandValues = rawValues.map(parseValueItem);

  const audienceSegments = isObeeAcademy
    ? [
        {
          title: 'Segmen B2C · Pemilik UMKM & Tim Konten',
          detail:
            'Founder brand lokal (F&B, kriya, fashion, skincare, jasa) & tim konten usia 23–45 tahun yang ingin menguasai foto produk HP, kemasan, sistem konten, closing WA, & hitung HPP secara mandiri.',
        },
        {
          title: 'Segmen B2B · Institusi, Dinas & Komunitas',
          detail:
            'Dinas Koperasi/UMKM, divisi CSR Bank/BUMN, komunitas kreatif (Gekrafs, TDA, HIPMI), kampus, & inkubator yang membutuhkan program pelatihan UMKM interaktif dengan output lembar kerja terukur.',
        },
        {
          title: 'Segmen Pendampingan · Brand Mapan (Studio)',
          detail:
            'Alumni kelas & pemilik bisnis berkembang yang sudah memahami pentingnya visual/strategi namun membutuhkan pendampingan implementasi terima beres (Brand Blueprint, Photo Direction, & Creative Retainer).',
        },
      ]
    : [
        {
          title: 'Demografi Utama',
          detail: brand.targetAudience?.demographics || 'Pelaku usaha & pengambil keputusan target pasar utama.',
        },
        {
          title: 'Psikografi & Aspirasi',
          detail: brand.targetAudience?.psychographics || 'Menghargai kualitas, kejelasan nilai, dan mitra kerja tepercaya.',
        },
        {
          title: 'Pembeda dari Kompetitor',
          detail:
            brand.competitors?.length > 0
              ? `Dibanding ${brand.competitors.slice(0, 2).join(' & ')}, ${brand.brandName} unggul melalui: ${clampText(brand.usp, 120)}`
              : clampText(brand.usp, 150),
        },
      ];

  const valueLadder: DeckTier[] = isObeeAcademy
    ? [
        {
          tag: 'TANGGA 1 · B2C',
          title: 'Kelas Publik & Cohort',
          price: 'Rp149K – Rp499K / Bootcamp Rp999K',
          audience: 'Owner UMKM, tim konten internal, kreator pemula',
          items: [
            'Jalur Visual: Foto Produk HP, Strobist, Kemasan & Visual Identity, Sistem Konten 30 Hari',
            'Jalur Omzet (PartnerUp): Value Proposition, Closing Chat WA, Laporan Keuangan 1 Halaman',
            'Praktik langsung via aplikasi obeeAcademy + feedback karya',
          ],
          roleNote: 'Peran: Cashflow rutin, bangun komunitas & bukti sosial',
        },
        {
          tag: 'TANGGA 2 · B2B (MESIN PROFIT)',
          title: 'In-House & Institutional Workshop',
          price: 'Rp5 Jt – Rp50 Jt+ / Program',
          audience: 'Dinas UMKM, CSR Bank/BUMN, Gekrafs, Kampus, Franchise',
          items: [
            'Half-Day Interactive Workshop (3–4 Jam · Rp5–10 Jt)',
            'Full-Day Bootcamp + Bedah Karya Peserta (Rp12–20 Jt)',
            'Program Inkubasi 6 Sesi Seri PartnerUp (Rp25–50 Jt+)',
          ],
          roleNote: 'Peran: Profit utama margin tinggi, terukur output lembar kerja',
        },
        {
          tag: 'TANGGA 3 · HIGH-TICKET STUDIO',
          title: 'Studio Praktisi Obeecreatives',
          price: 'Start Rp3,5 Jt – Rp10 Jt+',
          audience: 'Alumni kelas & brand mapan yang butuh terima beres',
          items: [
            'Brand & Content System Blueprint (Start Rp3,5 Jt)',
            'Commercial Photo Direction & Visual Rebrand (Start Rp5–10 Jt+)',
            'Retainer Creative Direction (Kuota maks. 3–4 klien · Start Rp5 Jt+/bln)',
          ],
          roleNote: 'Peran: Upsell premium tanpa perang harga + portofolio aktif',
        },
      ]
    : (() => {
        const products = firstDoc?.keyProductsOrServices?.length
          ? firstDoc.keyProductsOrServices.slice(0, 3)
          : parseBulletLines(brand.productDetails, 3);
        const tiers: DeckTier[] = [0, 1, 2].map((i) => ({
          tag: `PAKET 0${i + 1}`,
          title: clampText(products[i]?.split(/[:–—(]/)[0] || `Layanan Utama 0${i + 1}`, 34),
          price: 'Sesuaikan Harga / Scope',
          audience: clampText(brand.targetAudience?.demographics || 'Klien & mitra target', 65),
          items: [
            clampText(products[i] || brand.productDetails, 130),
            'Pendampingan terstruktur sesuai standar Brand Brain',
            'Output siap pakai & dapat disesuaikan kebutuhan mitra',
          ],
          roleNote: `Bagian dari ekosistem nilai ${brand.brandName}`,
        }));
        return tiers;
      })();

  const curriculumColumns = isObeeAcademy
    ? [
        {
          title: 'Jalur Visual, Fotografi & Konten',
          bullets: [
            'Belajar Foto Produk Dasar dengan Smartphone (Lighting & Komposisi)',
            'Seri Fotografi Strobist Advanced — Product Lighting Mastery',
            'Pentingnya Desain Kemasan & Visual Identity Brand Konsisten',
            'Cara Menulis Caption & Foto Produk yang Bikin Pembeli Langsung Chat',
            'Sistem Konten 30 Hari Anti-Capek (5 Pillars + Workflow AI)',
          ],
        },
        {
          title: 'Jalur Omzet, Penjualan & Keuangan (PartnerUp)',
          bullets: [
            'Sesi 1: Kenapa Pembeli Harus Pilih Kamu? (Value Proposition & Audit Bio)',
            'Sesi 2: Target Penjualan, Margin Ideal & Copywriting Value Proposition',
            'Sesi 3–4: Perbedaan Branding, Marketing, Selling & Karakter Merek',
            'Sesi 5–6: Marketing Kolaborasi & Closing Chat WA + Atasi Keberatan Harga',
            'Laporan Keuangan Praktis UMKM 1 Halaman (Pisah Kas, HPP, Laba Rugi & BEP)',
          ],
        },
      ]
    : [
        {
          title: 'Layanan & Kapabilitas Inti',
          bullets: parseBulletLines(brand.productDetails, 5),
        },
        {
          title: 'Keunggulan & Bukti Eksekusi',
          bullets: (firstDoc?.keyFactsAndProofPoints || [brand.usp]).slice(0, 5),
        },
      ];

  const platformAdvantages = isObeeAcademy
    ? [
        {
          title: 'Slide Real-Time di HP via QR',
          desc: 'Peserta scan QR dan materi sinkron otomatis di HP tanpa repot memotret proyektor.',
        },
        {
          title: 'Lembar Kerja Praktik Langsung',
          desc: 'Setiap peserta wajib menyelesaikan audit bio, caption, skrip WA, atau hitung HPP di kelas.',
        },
        {
          title: 'Polling Live & Papan Tulis',
          desc: 'Interaksi dua arah real-time menjaga fokus kelas besar maupun sesi intensif.',
        },
        {
          title: 'Bedah Karya & Laporan Output',
          desc: 'Karya peserta dibedah langsung oleh mentor praktisi — terukur bagi panitia B2B.',
        },
      ]
    : [
        { title: 'Berbasis Riset & Strategi', desc: 'Setiap keputusan kreatif ditopang data audiens dan tujuan bisnis.' },
        { title: 'Standar Visual Konsisten', desc: 'Identitas warna, tipografi, dan gaya foto terjaga di seluruh kanal.' },
        { title: 'Eksekusi Cepat & Rapi', desc: 'Alur kerja kolaboratif dengan timeline dan deliverable yang jelas.' },
        { title: 'Berorientasi Dampak', desc: 'Fokus pada peningkatan kepercayaan, interaksi, dan konversi nyata.' },
      ];

  const caseStudies = (brand.showcaseProjects || []).slice(0, 3).map((p) => ({
    name: p.projectName,
    context: p.clientOrContext,
    impact: p.visualHook,
  }));
  while (caseStudies.length < 3) {
    caseStudies.push({
      name: `Studi Kasus ${brand.brandName} #${caseStudies.length + 1}`,
      context: 'Tambahkan proyek / klien unggulan Anda di sini',
      impact: 'Tuliskan kondisi sebelum (Before), solusi yang diterapkan, dan dampak angka (After).',
    });
  }

  const proofPoints = (firstDoc?.keyFactsAndProofPoints || [
    `Identitas visual resmi ${brand.brandName} (${handle})`,
    clampText(brand.usp, 110),
  ]).slice(0, 4);

  const contentPillars: DeckPillar[] = isObeeAcademy
    ? [
        { label: 'Bedah Kasus Before–After', pct: 35, desc: 'Audit foto HP, kemasan, chat WA & HPP UMKM' },
        { label: 'Cuplikan Live obeeAcademy', pct: 25, desc: 'Momen QR slide HP, polling live & bedah karya' },
        { label: 'Framework 1 Halaman', pct: 20, desc: 'Checklist kemasan, Grid 3×3, 5 Pillars & BEP' },
        { label: 'Cerita Praktisi (POV)', pct: 10, desc: 'Pengalaman lapangan studio Obeecreatives' },
        { label: 'Jadwal Kelas & B2B Offer', pct: 10, desc: 'Batch kelas publik & slot In-House Workshop' },
      ]
    : [
        { label: 'Edukatif & Solusi', pct: 35, desc: 'Tips praktis, how-to, dan bedah masalah audiens' },
        { label: 'Bukti Sosial & Portofolio', pct: 25, desc: 'Studi kasus, testimoni, dan transformasi Before–After' },
        { label: 'Inspiratif & Nilai Brand', pct: 20, desc: 'Cerita balik layar, misi, dan perspektif praktisi' },
        { label: 'Promosi Soft & Penawaran', pct: 10, desc: 'Undangan konsultasi & katalog layanan utama' },
        { label: 'Interaktif & Komunitas', pct: 10, desc: 'Polling, Q&A, dan audit ringan audiens' },
      ];

  const roadmapSteps = isObeeAcademy
    ? [
        {
          phase: 'MINGGU 1',
          title: 'Rebranding & 3 Pin Carousel',
          detail: 'Aktifkan akun @obeeacademy, bio baru, dan 3 Pin Carousel manifesto + bedah kasus.',
        },
        {
          phase: 'MINGGU 2',
          title: 'Batch Perdana Validasi',
          detail: 'Jalankan 1 workshop tiket ringan via obeeAcademy untuk dokumentasi live & testimoni.',
        },
        {
          phase: 'MINGGU 3',
          title: 'Distribusi Proposal B2B',
          detail: 'Kirim Pitch Deck ini + bukti live kelas ke 10–15 kontak Dinas, CSR, Gekrafs & Kampus.',
        },
        {
          phase: 'MINGGU 4',
          title: 'Ritme Cohort & Upsell Studio',
          detail: 'Buka topik lanjutan PartnerUp + tawarkan slot terbatas Studio Rebrand / Photo Direction.',
        },
      ]
    : [
        { phase: 'TAHAP 1', title: 'Discovery & Audit', detail: 'Pemetaan masalah, target audiens, dan posisi brand saat ini.' },
        { phase: 'TAHAP 2', title: 'Blueprint Strategi', detail: 'Penyusunan value proposition, pilar konten, dan panduan visual.' },
        { phase: 'TAHAP 3', title: 'Produksi & Implementasi', detail: 'Eksekusi materi kreatif, kampanye, atau sesi pelatihan terukur.' },
        { phase: 'TAHAP 4', title: 'Evaluasi & Scale-Up', detail: 'Audit performa berkala dan perluasan program berdampak tinggi.' },
      ];

  const closingCtas = isObeeAcademy
    ? [
        {
          title: '1. Daftar Kelas Publik / Cohort',
          desc: 'Cek jadwal kelas praktik terdekat langsung di obeeacademy.vercel.app.',
        },
        {
          title: '2. Undang In-House Workshop (B2B)',
          desc: 'Diskusikan kebutuhan pelatihan UMKM untuk Dinas, CSR, Bank, Komunitas, atau Kampus.',
        },
        {
          title: '3. Konsultasi Studio Obeecreatives',
          desc: 'Khusus brand yang membutuhkan pendampingan Rebrand, Photo Direction & Content System.',
        },
      ]
    : [
        { title: '1. Sesi Diskusi Kebutuhan (15 Menit)', desc: 'Pemetaan cepat tantangan utama dan target bisnis Anda.' },
        { title: '2. Proposal & Scope Custom', desc: 'Penyesuaian paket, timeline, dan deliverable sesuai anggaran.' },
        { title: '3. Kick-Off Kolaborasi', desc: 'Mulai eksekusi terarah bersama tim praktisi kami.' },
      ];

  return {
    brandName: brand.brandName,
    subtitle: isObeeAcademy
      ? 'by Obeecreatives · Company Profile & Hybrid Pitch Deck'
      : 'Company Profile & Brand Pitch Deck',
    handle,
    website,
    year: String(new Date().getFullYear()),
    tagline,
    industryNiche: brand.industryNiche,
    overviewStory,
    kpis,
    painPoints,
    valueProp: brand.usp,
    positioningStatement: isObeeAcademy
      ? 'Satu-satunya akademi UMKM berbasis praktisi studio (fotografi, desain & brand) yang menghadirkan ruang kelas interaktif real-time (obeeacademy.vercel.app) agar peserta pulang membawa karya nyata — bukan sekadar catatan seminar.'
      : `${brand.brandName} hadir untuk ${clampText(brand.targetAudience?.demographics || 'klien target', 95)} dengan pendekatan ${clampText(brand.usp, 145)}`,
    comparisons,
    brandValues,
    toneStyle: brand.toneOfVoice?.style || 'Profesional, hangat, lugas, dan berbasis solusi nyata.',
    doUse: (brand.toneOfVoice?.doUse || []).slice(0, 4),
    avoidWords: (brand.toneOfVoice?.avoidWords || []).slice(0, 4),
    audienceSegments,
    isObeeAcademy,
    visualGuidelines:
      firstDoc?.visualAndPhotoGuidelines ||
      `Palet utama ${vi.primaryColor}, latar ${vi.secondaryColor}, aksen ${vi.accentColor}, dan tipografi ${fontOpt.label} untuk menjaga konsistensi lintas media.`,
    colorRatioSummary: isObeeAcademy
      ? 'B2C IG & Bedah Karya: 60% Warm Cream + Foto Nyata · 25% Deep Navy · 15% Oranye.  |  B2B Proposal & Deck: 55% Deep Navy · 35% Warm Cream · 10% Oranye & Teal.'
      : `Dominan ${vi.secondaryColor} & ${vi.primaryColor} dengan aksen ${vi.accentColor} untuk CTA dan sorotan angka.`,
    photoDirectionSummary: isObeeAcademy
      ? '1) Before–After foto produk HP nyata   2) Behind-the-Lens tangan praktisi atur lampu/kemasan   3) Suasana Live Class peserta scan QR & bedah karya.'
      : clampText(
          firstDoc?.visualAndPhotoGuidelines ||
            'Gunakan dokumentasi autentik berkualitas tinggi yang konsisten dengan palet warna dan karakter brand.',
          210
        ),
    fontLabel: `${fontOpt.label} (${fontOpt.shortLabel})`,
    layoutLabel:
      vi.layoutStyle === 'bold-split'
        ? 'Bold Split (Header Blok Tegas)'
        : vi.layoutStyle === 'minimal-frame'
          ? 'Minimal Frame (Rapi & Bersih)'
          : 'Editorial Card (Majalah Modern)',
    logoDataUrl: vi.logoDataUrl?.startsWith('data:image/')
      ? vi.logoDataUrl
      : isObeeAcademy
        ? generateObeeAcademyLogoDataUrl()
        : undefined,
    valueLadder,
    curriculumColumns,
    platformAdvantages,
    caseStudies,
    proofPoints,
    contentPillars,
    roadmapSteps,
    closingCtas,
  };
}

function safeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'brand'
  );
}

// ============================================================================
// EXPORTER 1: EDITABLE 16:9 POWERPOINT (.PPTX) — PowerPoint / Google Slides / Canva
// ============================================================================
export async function exportBrandDeckPptx(brand: BrandBrain): Promise<string> {
  const data = buildNormalizedDeckContent(brand);
  const pal = resolveDeckPalette(brand);

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = data.brandName;
  pptx.company = data.brandName;
  pptx.title = `${data.brandName} — Company Profile & Pitch Deck`;
  pptx.subject = data.subtitle;

  const FONT_HEAD = 'Calibri';
  const FONT_BODY = 'Calibri';
  const TOTAL_SLIDES = 12;

  function addChrome(
    slide: PptxGenJS.Slide,
    pageNum: number,
    kicker: string,
    title: string,
    isDarkSlide = false
  ) {
    slide.background = { color: isDarkSlide ? pal.dark : pal.lightCanvas };

    // Top accent hairline
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.08,
      fill: { color: pal.accent },
      line: { type: 'none' },
    });

    // Kicker
    slide.addText(kicker.toUpperCase(), {
      x: 0.65,
      y: 0.36,
      w: 9.5,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: pal.accent,
      charSpacing: 1.5,
    });

    // Main slide title
    slide.addText(title, {
      x: 0.65,
      y: 0.64,
      w: 12.0,
      h: 0.62,
      fontFace: FONT_HEAD,
      fontSize: 25,
      bold: true,
      color: isDarkSlide ? pal.inkOnDark : pal.inkDark,
      valign: 'top',
    });

    // Subtle divider line under header
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 1.32,
      w: 12.03,
      h: 0.015,
      fill: { color: isDarkSlide ? '385478' : pal.border },
      line: { type: 'none' },
    });

    // Footer left & right
    slide.addText(`${data.brandName}  ·  ${data.handle}  ·  ${data.website}`, {
      x: 0.65,
      y: 7.04,
      w: 8.5,
      h: 0.28,
      fontFace: FONT_BODY,
      fontSize: 9,
      color: isDarkSlide ? 'CBD5E1' : pal.inkMuted,
    });
    slide.addText(`${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`, {
      x: 11.4,
      y: 7.04,
      w: 1.28,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: pal.accent,
      align: 'right',
    });
  }

  // --- SLIDE 01: COVER ---
  {
    const s = pptx.addSlide();
    s.background = { color: pal.dark };

    // Right decorative panel
    s.addShape(pptx.ShapeType.rect, {
      x: 9.25,
      y: 0,
      w: 4.083,
      h: 7.5,
      fill: { color: pal.lightCanvas },
      line: { type: 'none' },
    });
    // Vertical accent stripe
    s.addShape(pptx.ShapeType.rect, {
      x: 9.13,
      y: 0,
      w: 0.14,
      h: 7.5,
      fill: { color: pal.accent },
      line: { type: 'none' },
    });

    if (data.logoDataUrl) {
      try {
        s.addImage({ data: data.logoDataUrl, x: 0.75, y: 0.7, w: 1.0, h: 1.0, sizing: { type: 'contain', w: 1.0, h: 1.0 } });
      } catch {
        // ignore unsupported image formats
      }
    }

    s.addText('COMPANY PROFILE & PITCH DECK', {
      x: 0.75,
      y: data.logoDataUrl ? 1.95 : 1.15,
      w: 7.9,
      h: 0.35,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: pal.accent,
      charSpacing: 2,
    });

    s.addText(data.brandName, {
      x: 0.75,
      y: data.logoDataUrl ? 2.35 : 1.6,
      w: 8.0,
      h: 1.15,
      fontFace: FONT_HEAD,
      fontSize: 46,
      bold: true,
      color: pal.inkOnDark,
    });

    s.addText(data.subtitle, {
      x: 0.75,
      y: data.logoDataUrl ? 3.45 : 2.75,
      w: 7.9,
      h: 0.45,
      fontFace: FONT_BODY,
      fontSize: 16,
      bold: true,
      color: pal.accent,
    });

    s.addText(clampText(data.tagline, 180), {
      x: 0.75,
      y: data.logoDataUrl ? 4.08 : 3.4,
      w: 7.8,
      h: 1.3,
      fontFace: FONT_BODY,
      fontSize: 15,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.25,
    });

    // Bottom info strip on dark side
    s.addShape(pptx.ShapeType.rect, {
      x: 0.75,
      y: 6.25,
      w: 7.6,
      h: 0.02,
      fill: { color: '3B577D' },
      line: { type: 'none' },
    });
    s.addText(`${data.handle}   |   ${data.website}   |   Edisi ${data.year}`, {
      x: 0.75,
      y: 6.42,
      w: 7.8,
      h: 0.4,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: 'CBD5E1',
    });

    // Right panel executive summary card
    s.addText('FOKUS & EKOSISTEM', {
      x: 9.65,
      y: 1.15,
      w: 3.25,
      h: 0.35,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.4,
    });
    s.addText(clampText(data.industryNiche, 150), {
      x: 9.65,
      y: 1.55,
      w: 3.2,
      h: 1.2,
      fontFace: FONT_HEAD,
      fontSize: 13.5,
      bold: true,
      color: pal.inkDark,
      lineSpacingMultiple: 1.2,
    });

    // 3 quick KPI pills on right light column
    data.kpis.forEach((kpi, idx) => {
      const y = 3.05 + idx * 1.22;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 9.65,
        y,
        w: 3.15,
        h: 1.0,
        rectRadius: 0.08,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(kpi.value, {
        x: 9.85,
        y: y + 0.12,
        w: 2.75,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 16,
        bold: true,
        color: pal.dark,
      });
      s.addText(clampText(kpi.label, 65), {
        x: 9.85,
        y: y + 0.48,
        w: 2.75,
        h: 0.42,
        fontFace: FONT_BODY,
        fontSize: 9.5,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 02: BRAND OVERVIEW & STORY ---
  {
    const s = pptx.addSlide();
    addChrome(s, 2, '02 · Tentang Kami', `Profil Singkat & Latar Belakang ${data.brandName}`);

    // Left Story Box
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.6,
      w: 7.45,
      h: 3.45,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText('KISAH & LATAR BELAKANG', {
      x: 0.92,
      y: 1.82,
      w: 6.9,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(clampText(data.overviewStory, 520), {
      x: 0.92,
      y: 2.18,
      w: 6.9,
      h: 2.65,
      fontFace: FONT_BODY,
      fontSize: 13.5,
      color: pal.inkDark,
      lineSpacingMultiple: 1.32,
      valign: 'top',
    });

    // Right Manifesto Highlight Card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.35,
      y: 1.6,
      w: 4.33,
      h: 3.45,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('MANIFESTO UTAMA', {
      x: 8.65,
      y: 1.85,
      w: 3.7,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(`“${clampText(data.tagline, 180)}”`, {
      x: 8.65,
      y: 2.28,
      w: 3.7,
      h: 2.5,
      fontFace: FONT_HEAD,
      fontSize: 17,
      bold: true,
      italic: true,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.3,
    });

    // Bottom 3 KPI Cards
    data.kpis.forEach((kpi, idx) => {
      const x = 0.65 + idx * 4.11;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 5.3,
        w: 3.81,
        h: 1.45,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 5.3,
        w: 0.1,
        h: 1.45,
        fill: { color: pal.accent },
        line: { type: 'none' },
      });
      s.addText(kpi.value, {
        x: x + 0.25,
        y: 5.48,
        w: 3.4,
        h: 0.45,
        fontFace: FONT_HEAD,
        fontSize: 20,
        bold: true,
        color: pal.dark,
      });
      s.addText(kpi.label, {
        x: x + 0.25,
        y: 5.96,
        w: 3.4,
        h: 0.65,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 03: THE PROBLEM ---
  {
    const s = pptx.addSlide();
    addChrome(s, 3, '03 · Masalah Pasar (The Problem)', 'Tantangan Nyata yang Dihadapi Target Pasar Saat Ini');

    data.painPoints.slice(0, 4).forEach((pain, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.65 + col * 6.16;
      const y = 1.62 + row * 2.58;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w: 5.86,
        h: 2.32,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.28,
        y: y + 0.26,
        w: 0.56,
        h: 0.42,
        rectRadius: 0.06,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(`0${idx + 1}`, {
        x: x + 0.28,
        y: y + 0.28,
        w: 0.56,
        h: 0.38,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: pal.accent,
        align: 'center',
        valign: 'middle',
      });
      s.addText(`Tantangan Pasar #${idx + 1}`, {
        x: x + 0.98,
        y: y + 0.3,
        w: 4.5,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: pal.dark,
      });
      s.addText(clampText(pain, 240), {
        x: x + 0.28,
        y: y + 0.84,
        w: 5.3,
        h: 1.3,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.28,
        valign: 'top',
      });
    });
  }

  // --- SLIDE 04: VALUE PROPOSITION & POSITIONING ---
  {
    const s = pptx.addSlide();
    addChrome(s, 4, '04 · Value Proposition & Positioning', 'Solusi, Janji Nilai & Pembeda Utama Kami');

    // Top Value Prop Banner
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.56,
      w: 12.03,
      h: 1.62,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('VALUE PROPOSITION & POSITIONING STATEMENT', {
      x: 0.95,
      y: 1.72,
      w: 11.4,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: pal.accent,
      charSpacing: 1.4,
    });
    s.addText(clampText(data.positioningStatement, 260), {
      x: 0.95,
      y: 2.04,
      w: 11.4,
      h: 1.0,
      fontFace: FONT_HEAD,
      fontSize: 14.5,
      bold: true,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.25,
    });

    // Comparison Table Header
    s.addText('PENDEKATAN LAMA / KONVENSIONAL', {
      x: 0.65,
      y: 3.38,
      w: 5.8,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.inkMuted,
    });
    s.addText(`PENDEKATAN ${data.brandName.toUpperCase()} (MODEL HYBRID)`, {
      x: 6.83,
      y: 3.38,
      w: 5.85,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
    });

    data.comparisons.slice(0, 3).forEach((row, idx) => {
      const y = 3.78 + idx * 1.03;
      // Old way box
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.65,
        y,
        w: 5.8,
        h: 0.88,
        rectRadius: 0.08,
        fill: { color: 'F1ECE4' },
        line: { color: pal.border, width: 1 },
      });
      s.addText(`✕  ${clampText(row.oldWay, 130)}`, {
        x: 0.85,
        y: y + 0.12,
        w: 5.4,
        h: 0.65,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: pal.inkMuted,
        valign: 'middle',
      });

      // Arrow
      s.addText('→', {
        x: 6.45,
        y: y + 0.2,
        w: 0.38,
        h: 0.45,
        fontFace: FONT_HEAD,
        fontSize: 16,
        bold: true,
        color: pal.accent,
        align: 'center',
      });

      // Our way box
      s.addShape(pptx.ShapeType.roundRect, {
        x: 6.83,
        y,
        w: 5.85,
        h: 0.88,
        rectRadius: 0.08,
        fill: { color: pal.cardBg },
        line: { color: pal.accent, width: 1.5 },
      });
      s.addText(`✓  ${clampText(row.ourWay, 135)}`, {
        x: 7.03,
        y: y + 0.12,
        w: 5.45,
        h: 0.65,
        fontFace: FONT_BODY,
        fontSize: 11.2,
        bold: true,
        color: pal.inkDark,
        valign: 'middle',
      });
    });
  }

  // --- SLIDE 05: BRAND VALUES & TONE OF VOICE ---
  {
    const s = pptx.addSlide();
    addChrome(s, 5, '05 · Nilai Inti & Karakter Suara', 'Brand Values & Panduan Komunikasi (Tone of Voice)');

    // Top 3 Brand Values cards
    data.brandValues.slice(0, 3).forEach((val, idx) => {
      const x = 0.65 + idx * 4.11;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.56,
        w: 3.81,
        h: 1.9,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.56,
        w: 3.81,
        h: 0.08,
        fill: { color: idx === 1 ? pal.accent : pal.dark },
        line: { type: 'none' },
      });
      s.addText(clampText(val.title, 34), {
        x: x + 0.22,
        y: 1.78,
        w: 3.38,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(clampText(val.desc, 165), {
        x: x + 0.22,
        y: 2.18,
        w: 3.38,
        h: 1.15,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: pal.inkMuted,
        lineSpacingMultiple: 1.25,
      });
    });

    // Tone Style strip
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 3.68,
      w: 12.03,
      h: 0.85,
      rectRadius: 0.08,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText(`GAYA SUARA (TONE OF VOICE):  ${clampText(data.toneStyle, 150)}`, {
      x: 0.9,
      y: 3.82,
      w: 11.5,
      h: 0.56,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.inkOnDark,
      valign: 'middle',
    });

    // Bottom Do's & Don'ts
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 4.74,
      w: 5.86,
      h: 2.1,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: '1A7A62', width: 1.2 },
    });
    s.addText('✓  YANG KAMI GUNAKAN (DO’S)', {
      x: 0.9,
      y: 4.9,
      w: 5.3,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: '1A7A62',
    });
    s.addText(
      (data.doUse.length ? data.doUse : ['Bahasa lugas & berbasis studi kasus nyata'])
        .map((d) => `• ${clampText(d, 95)}`)
        .join('\n'),
      {
        x: 0.9,
        y: 5.26,
        w: 5.36,
        h: 1.45,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.25,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.82,
      y: 4.74,
      w: 5.86,
      h: 2.1,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: 'C94A38', width: 1.2 },
    });
    s.addText('✕  YANG KAMI HINDARI (DON’TS)', {
      x: 7.08,
      y: 4.9,
      w: 5.3,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: 'C94A38',
    });
    s.addText(
      (data.avoidWords.length ? data.avoidWords : ['Janji bombastis tanpa bukti'])
        .map((d) => `• ${clampText(d, 95)}`)
        .join('\n'),
      {
        x: 7.08,
        y: 5.26,
        w: 5.36,
        h: 1.45,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.25,
      }
    );
  }

  // --- SLIDE 06: TARGET AUDIENCE (B2C & B2B) ---
  {
    const s = pptx.addSlide();
    addChrome(s, 6, '06 · Profil Target Pasar', 'Segmen Audiens & Mitra Ideal (B2C, Instansi & Studio)');

    data.audienceSegments.slice(0, 3).forEach((seg, idx) => {
      const x = 0.65 + idx * 4.11;
      const isHighlight = idx === 1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.65,
        w: 3.81,
        h: 5.05,
        rectRadius: 0.12,
        fill: { color: isHighlight ? pal.dark : pal.cardBg },
        line: { color: isHighlight ? pal.accent : pal.border, width: isHighlight ? 1.8 : 1 },
      });
      s.addText(`SEGMEN 0${idx + 1}`, {
        x: x + 0.28,
        y: 1.92,
        w: 3.25,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 10,
        bold: true,
        color: pal.accent,
        charSpacing: 1.4,
      });
      s.addText(seg.title, {
        x: x + 0.28,
        y: 2.28,
        w: 3.25,
        h: 0.72,
        fontFace: FONT_HEAD,
        fontSize: 16,
        bold: true,
        color: isHighlight ? pal.inkOnDark : pal.dark,
      });
      s.addShape(pptx.ShapeType.rect, {
        x: x + 0.28,
        y: 3.12,
        w: 1.1,
        h: 0.05,
        fill: { color: pal.accent },
        line: { type: 'none' },
      });
      s.addText(clampText(seg.detail, 320), {
        x: x + 0.28,
        y: 3.35,
        w: 3.25,
        h: 3.1,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: isHighlight ? 'E2E8F0' : pal.inkDark,
        lineSpacingMultiple: 1.35,
        valign: 'top',
      });
    });
  }

  // --- SLIDE 07: VISUAL IDENTITY GUIDELINES ---
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      7,
      '07 · Identitas Visual',
      data.isObeeAcademy
        ? 'Sistem Warna, Aturan Porsi B2C vs B2B & Standar Fotografi'
        : 'Panduan Warna, Tipografi & Arahan Estetika Merek'
    );

    const fourthSwatch =
      data.isObeeAcademy && pal.rawPrimary.toUpperCase() === pal.rawText.toUpperCase()
        ? { label: 'Aksen Metrik / Studio', hex: '#1A7A62', fill: '1A7A62' }
        : { label: 'Warna Teks', hex: pal.rawText, fill: stripHash(pal.rawText, '1E2426') };

    const swatches = [
      { label: data.isObeeAcademy ? 'Deep Navy (B2B & Akademi)' : 'Warna Utama', hex: pal.rawPrimary, fill: stripHash(pal.rawPrimary, '1F3A5F') },
      { label: data.isObeeAcademy ? 'Warm Cream (Kanvas B2C)' : 'Warna Latar', hex: pal.rawSecondary, fill: stripHash(pal.rawSecondary, 'FFF7EC') },
      { label: data.isObeeAcademy ? 'Warm Orange (Aksi & CTA)' : 'Warna Aksen', hex: pal.rawAccent, fill: stripHash(pal.rawAccent, 'F28C28') },
      fourthSwatch,
    ];

    swatches.forEach((sw, idx) => {
      const x = 0.65 + idx * 3.06;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.58,
        w: 2.84,
        h: 2.08,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.18,
        y: 1.74,
        w: 2.48,
        h: 1.08,
        rectRadius: 0.08,
        fill: { color: sw.fill },
        line: { color: pal.border, width: 0.75 },
      });
      s.addText(sw.label, {
        x: x + 0.18,
        y: 2.92,
        w: 2.48,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(sw.hex.toUpperCase(), {
        x: x + 0.18,
        y: 3.22,
        w: 2.48,
        h: 0.28,
        fontFace: 'Courier New',
        fontSize: 11,
        bold: true,
        color: pal.inkMuted,
      });
    });

    // Bottom Left: Logo Mark, Typography & Identity Spec
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 3.92,
      w: 5.86,
      h: 2.84,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText('LOGO, TIPOGRAFI & IDENTITAS', {
      x: 0.9,
      y: 4.12,
      w: 5.3,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    if (data.logoDataUrl) {
      try {
        s.addImage({
          data: data.logoDataUrl,
          x: 0.9,
          y: 4.54,
          w: 1.28,
          h: 1.28,
          sizing: { type: 'contain', w: 1.28, h: 1.28 },
        });
      } catch {
        // Ignore invalid logo payload
      }
    }
    const specX = data.logoDataUrl ? 2.38 : 0.9;
    const specW = data.logoDataUrl ? 3.9 : 5.35;
    s.addText(
      [
        `Tipografi: ${data.fontLabel}`,
        `Layout Poster: ${data.layoutLabel}`,
        `Watermark: ${data.handle}`,
        `Website: ${data.website}`,
      ].join('\n'),
      {
        x: specX,
        y: 4.52,
        w: specW,
        h: 2.02,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.42,
      }
    );

    // Bottom Right: Color Ratio (B2C vs B2B) & Authentic Photo Standards
    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.82,
      y: 3.92,
      w: 5.86,
      h: 2.84,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('ATURAN PORSI WARNA (B2C VS B2B)', {
      x: 7.08,
      y: 4.12,
      w: 5.3,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: pal.accent,
      charSpacing: 1.1,
    });
    s.addText(clampText(data.colorRatioSummary, 220), {
      x: 7.08,
      y: 4.44,
      w: 5.35,
      h: 0.92,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.32,
    });
    s.addText('STANDAR FOTOGRAFI AUTENTIK', {
      x: 7.08,
      y: 5.44,
      w: 5.3,
      h: 0.26,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: pal.accent,
      charSpacing: 1.1,
    });
    s.addText(clampText(data.photoDirectionSummary, 230), {
      x: 7.08,
      y: 5.74,
      w: 5.35,
      h: 0.88,
      fontFace: FONT_BODY,
      fontSize: 10.8,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.3,
    });
  }

  // --- SLIDE 08: HYBRID VALUE LADDER (PRODUCTS & SERVICES) ---
  {
    const s = pptx.addSlide();
    addChrome(s, 8, '08 · Ekosistem Produk & Layanan', 'Arsitektur 3 Tangga Penawaran (Model Bisnis Hybrid)');

    data.valueLadder.slice(0, 3).forEach((tier, idx) => {
      const x = 0.65 + idx * 4.11;
      const featured = idx === 1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.58,
        w: 3.81,
        h: 5.2,
        rectRadius: 0.12,
        fill: { color: featured ? pal.dark : pal.cardBg },
        line: { color: featured ? pal.accent : pal.border, width: featured ? 2 : 1 },
      });

      s.addText(tier.tag, {
        x: x + 0.24,
        y: 1.78,
        w: 3.33,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: pal.accent,
        charSpacing: 1.1,
      });
      s.addText(tier.title, {
        x: x + 0.24,
        y: 2.08,
        w: 3.33,
        h: 0.55,
        fontFace: FONT_HEAD,
        fontSize: 15.5,
        bold: true,
        color: featured ? pal.inkOnDark : pal.dark,
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.24,
        y: 2.68,
        w: 3.33,
        h: 0.44,
        rectRadius: 0.06,
        fill: { color: featured ? pal.accent : pal.lightCanvas },
        line: { type: 'none' },
      });
      s.addText(tier.price, {
        x: x + 0.3,
        y: 2.71,
        w: 3.2,
        h: 0.38,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: featured ? pal.inkOnAccent : pal.dark,
        align: 'center',
        valign: 'middle',
      });

      s.addText(`Target: ${tier.audience}`, {
        x: x + 0.24,
        y: 3.24,
        w: 3.33,
        h: 0.45,
        fontFace: FONT_BODY,
        fontSize: 9.8,
        italic: true,
        color: featured ? 'CBD5E1' : pal.inkMuted,
      });

      s.addText(tier.items.map((it) => `• ${clampText(it, 105)}`).join('\n'), {
        x: x + 0.24,
        y: 3.74,
        w: 3.33,
        h: 2.2,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: featured ? 'F1F5F9' : pal.inkDark,
        lineSpacingMultiple: 1.28,
        valign: 'top',
      });

      s.addText(tier.roleNote, {
        x: x + 0.24,
        y: 6.12,
        w: 3.33,
        h: 0.5,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: pal.accent,
        valign: 'bottom',
      });
    });
  }

  // --- SLIDE 09: CURRICULUM & INTERACTIVE PLATFORM ADVANTAGE ---
  {
    const s = pptx.addSlide();
    addChrome(s, 9, '09 · Kurikulum & Pengalaman Belajar', 'Struktur Materi & Keunggulan Platform Interaktif');

    // Top 2 curriculum columns
    data.curriculumColumns.slice(0, 2).forEach((col, idx) => {
      const x = 0.65 + idx * 6.16;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.56,
        w: 5.86,
        h: 3.15,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(col.title, {
        x: x + 0.26,
        y: 1.74,
        w: 5.34,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(col.bullets.map((b) => `• ${clampText(b, 92)}`).join('\n'), {
        x: x + 0.26,
        y: 2.16,
        w: 5.34,
        h: 2.4,
        fontFace: FONT_BODY,
        fontSize: 10.8,
        color: pal.inkDark,
        lineSpacingMultiple: 1.32,
        valign: 'top',
      });
    });

    // Bottom 4 Interactive Platform Advantages
    data.platformAdvantages.slice(0, 4).forEach((adv, idx) => {
      const x = 0.65 + idx * 3.06;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 4.94,
        w: 2.84,
        h: 1.85,
        rectRadius: 0.1,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(adv.title, {
        x: x + 0.2,
        y: 5.12,
        w: 2.44,
        h: 0.44,
        fontFace: FONT_HEAD,
        fontSize: 11.5,
        bold: true,
        color: pal.accent,
      });
      s.addText(clampText(adv.desc, 125), {
        x: x + 0.2,
        y: 5.62,
        w: 2.44,
        h: 1.05,
        fontFace: FONT_BODY,
        fontSize: 9.8,
        color: 'E2E8F0',
        lineSpacingMultiple: 1.25,
      });
    });
  }

  // --- SLIDE 10: PORTFOLIO, CASE STUDIES & PROOF ---
  {
    const s = pptx.addSlide();
    addChrome(s, 10, '10 · Portofolio & Bukti Dampak', 'Rekam Jejak Nyata & Studi Kasus Unggulan');

    data.caseStudies.slice(0, 3).forEach((cs, idx) => {
      const x = 0.65 + idx * 4.11;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.6,
        w: 3.81,
        h: 3.55,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(`STUDI KASUS 0${idx + 1}`, {
        x: x + 0.24,
        y: 1.8,
        w: 3.33,
        h: 0.26,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: pal.accent,
        charSpacing: 1.2,
      });
      s.addText(clampText(cs.name, 75), {
        x: x + 0.24,
        y: 2.1,
        w: 3.33,
        h: 0.72,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: pal.dark,
      });
      s.addText(clampText(cs.context, 90), {
        x: x + 0.24,
        y: 2.86,
        w: 3.33,
        h: 0.45,
        fontFace: FONT_HEAD,
        fontSize: 10,
        bold: true,
        color: '1A7A62',
      });
      s.addText(clampText(cs.impact, 210), {
        x: x + 0.24,
        y: 3.38,
        w: 3.33,
        h: 1.6,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: pal.inkDark,
        lineSpacingMultiple: 1.28,
      });
    });

    // Proof points strip
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 5.38,
      w: 12.03,
      h: 1.4,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('BUKTI KREDIBILITAS UTAMA', {
      x: 0.92,
      y: 5.52,
      w: 11.4,
      h: 0.26,
      fontFace: FONT_HEAD,
      fontSize: 9.8,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(data.proofPoints.map((pt) => `✓  ${clampText(pt, 125)}`).join('    ·    '), {
      x: 0.92,
      y: 5.84,
      w: 11.4,
      h: 0.82,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.3,
    });
  }

  // --- SLIDE 11: CONTENT PILLARS & 30-DAY ROADMAP ---
  {
    const s = pptx.addSlide();
    addChrome(s, 11, '11 · Strategi Konten & Aktivasi', '5 Pilar Konten & Peta Jalan Implementasi');

    // Left: 5 Content Pillars with horizontal percentage bars
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.58,
      w: 5.86,
      h: 5.2,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText('KOMPOSISI 5 PILAR KONTEN', {
      x: 0.9,
      y: 1.78,
      w: 5.35,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    data.contentPillars.slice(0, 5).forEach((pillar, idx) => {
      const y = 2.22 + idx * 0.88;
      s.addText(`${pillar.label}  (${pillar.pct}%)`, {
        x: 0.9,
        y,
        w: 5.35,
        h: 0.26,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: pal.dark,
      });
      // Track
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.9,
        y: y + 0.3,
        w: 5.35,
        h: 0.14,
        rectRadius: 0.05,
        fill: { color: 'ECE5DA' },
        line: { type: 'none' },
      });
      // Fill bar
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.9,
        y: y + 0.3,
        w: Math.max(0.45, (5.35 * Math.min(100, pillar.pct)) / 100),
        h: 0.14,
        rectRadius: 0.05,
        fill: { color: idx % 2 === 0 ? pal.dark : pal.accent },
        line: { type: 'none' },
      });
      s.addText(clampText(pillar.desc, 85), {
        x: 0.9,
        y: y + 0.48,
        w: 5.35,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: 9.5,
        color: pal.inkMuted,
      });
    });

    // Right: 4-Step Roadmap
    s.addText('PETA JALAN AKTIVASI 30 HARI', {
      x: 6.82,
      y: 1.62,
      w: 5.86,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    data.roadmapSteps.slice(0, 4).forEach((step, idx) => {
      const y = 2.02 + idx * 1.19;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 6.82,
        y,
        w: 5.86,
        h: 1.05,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 7.02,
        y: y + 0.18,
        w: 1.18,
        h: 0.34,
        rectRadius: 0.06,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(step.phase, {
        x: 7.02,
        y: y + 0.2,
        w: 1.18,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: pal.accent,
        align: 'center',
        valign: 'middle',
      });
      s.addText(step.title, {
        x: 8.34,
        y: y + 0.16,
        w: 4.15,
        h: 0.32,
        fontFace: FONT_HEAD,
        fontSize: 12.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(clampText(step.detail, 130), {
        x: 8.34,
        y: y + 0.5,
        w: 4.15,
        h: 0.48,
        fontFace: FONT_BODY,
        fontSize: 10,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 12: CLOSING & CONTACT ---
  {
    const s = pptx.addSlide();
    addChrome(s, 12, '12 · Mari Berkolaborasi', `Langkah Selanjutnya Bersama ${data.brandName}`, true);

    data.closingCtas.slice(0, 3).forEach((cta, idx) => {
      const x = 0.65 + idx * 4.11;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.72,
        w: 3.81,
        h: 2.35,
        rectRadius: 0.12,
        fill: { color: '274772' },
        line: { color: pal.accent, width: 1.2 },
      });
      s.addText(cta.title, {
        x: x + 0.25,
        y: 1.98,
        w: 3.3,
        h: 0.52,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: pal.accent,
      });
      s.addText(cta.desc, {
        x: x + 0.25,
        y: 2.58,
        w: 3.3,
        h: 1.25,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: pal.inkOnDark,
        lineSpacingMultiple: 1.3,
      });
    });

    // Editable Contact Card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 4.45,
      w: 12.03,
      h: 2.25,
      rectRadius: 0.12,
      fill: { color: pal.lightCanvas },
      line: { type: 'none' },
    });
    s.addText('KONTAK RESMI (SILAKAN SESUAIKAN NOMOR WA / EMAIL ANDA)', {
      x: 0.95,
      y: 4.68,
      w: 11.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    const contactPairs = [
      `Website / Platform:  https://${data.website}`,
      `Instagram:  ${data.handle}`,
      `WhatsApp Bisnis:  +62 8xx-xxxx-xxxx  (Edit di sini)`,
      `Email Resmi:  halo@${safeFileSlug(data.brandName).replace(/-/g, '')}.com  (Edit di sini)`,
    ];
    contactPairs.forEach((line, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      s.addText(line, {
        x: 0.95 + col * 5.8,
        y: 5.15 + row * 0.62,
        w: 5.6,
        h: 0.45,
        fontFace: FONT_HEAD,
        fontSize: 12.5,
        bold: idx < 2,
        color: pal.inkDark,
      });
    });
  }

  const fileName = `${safeFileSlug(data.brandName)}-company-profile-pitch-deck.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}

// ============================================================================
// EXPORTER 2: PRINT-READY 16:9 PDF (.PDF) — Siap Kirim WhatsApp / Email
// ============================================================================
export async function exportBrandDeckPdf(brand: BrandBrain): Promise<string> {
  const data = buildNormalizedDeckContent(brand);
  const pal = resolveDeckPalette(brand);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [13.333, 7.5],
  });

  const TOTAL_SLIDES = 12;

  function setFill(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setFillColor(r, g, b);
  }
  function setDraw(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setDrawColor(r, g, b);
  }
  function setTextColorHex(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setTextColor(r, g, b);
  }

  function drawWrapped(
    text: string,
    x: number,
    y: number,
    maxW: number,
    fontSize: number,
    colorHex: string,
    options?: { bold?: boolean; italic?: boolean; maxLines?: number; lineHeightFactor?: number; align?: 'left' | 'center' | 'right' }
  ) {
    const style =
      options?.bold && options?.italic
        ? 'bolditalic'
        : options?.bold
          ? 'bold'
          : options?.italic
            ? 'italic'
            : 'normal';
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    setTextColorHex(colorHex);
    const lines = doc.splitTextToSize(text, maxW) as string[];
    const limited = options?.maxLines ? lines.slice(0, options.maxLines) : lines;
    const lh = (fontSize / 72) * (options?.lineHeightFactor ?? 1.32);
    limited.forEach((line, idx) => {
      doc.text(line, x, y + idx * lh, { align: options?.align || 'left' });
    });
  }

  function drawChrome(pageNum: number, kicker: string, title: string, isDarkSlide = false) {
    if (pageNum > 1) doc.addPage([13.333, 7.5], 'landscape');
    setFill(isDarkSlide ? pal.dark : pal.lightCanvas);
    doc.rect(0, 0, 13.333, 7.5, 'F');

    setFill(pal.accent);
    doc.rect(0, 0, 13.333, 0.08, 'F');

    drawWrapped(kicker.toUpperCase(), 0.65, 0.48, 10, 9.5, pal.accent, { bold: true });
    drawWrapped(title, 0.65, 0.94, 12.0, 23, isDarkSlide ? pal.inkOnDark : pal.inkDark, {
      bold: true,
      maxLines: 1,
    });

    setFill(isDarkSlide ? '385478' : pal.border);
    doc.rect(0.65, 1.24, 12.03, 0.015, 'F');

    drawWrapped(
      `${data.brandName}  ·  ${data.handle}  ·  ${data.website}`,
      0.65,
      7.2,
      9,
      9,
      isDarkSlide ? 'CBD5E1' : pal.inkMuted
    );
    drawWrapped(`${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`, 12.68, 7.2, 1.4, 9.5, pal.accent, {
      bold: true,
      align: 'right',
    });
  }

  // --- SLIDE 01: COVER ---
  setFill(pal.dark);
  doc.rect(0, 0, 13.333, 7.5, 'F');
  setFill(pal.lightCanvas);
  doc.rect(9.25, 0, 4.083, 7.5, 'F');
  setFill(pal.accent);
  doc.rect(9.13, 0, 0.14, 7.5, 'F');

  if (data.logoDataUrl) {
    try {
      const fmt = data.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(data.logoDataUrl, fmt, 0.75, 0.7, 0.95, 0.95);
    } catch {
      // ignore unsupported logo image
    }
  }

  drawWrapped('COMPANY PROFILE & PITCH DECK', 0.75, data.logoDataUrl ? 2.1 : 1.4, 7.9, 11, pal.accent, {
    bold: true,
  });
  drawWrapped(data.brandName, 0.75, data.logoDataUrl ? 2.9 : 2.25, 8.0, 42, pal.inkOnDark, {
    bold: true,
    maxLines: 2,
  });
  drawWrapped(data.subtitle, 0.75, data.logoDataUrl ? 3.55 : 2.95, 7.9, 15, pal.accent, {
    bold: true,
  });
  drawWrapped(clampText(data.tagline, 180), 0.75, data.logoDataUrl ? 4.25 : 3.65, 7.8, 14, 'E2E8F0', {
    maxLines: 4,
    lineHeightFactor: 1.38,
  });

  setFill('3B577D');
  doc.rect(0.75, 6.25, 7.6, 0.02, 'F');
  drawWrapped(`${data.handle}   |   ${data.website}   |   Edisi ${data.year}`, 0.75, 6.62, 7.8, 11, 'CBD5E1');

  drawWrapped('FOKUS & EKOSISTEM', 9.65, 1.35, 3.2, 10, pal.accent, { bold: true });
  drawWrapped(clampText(data.industryNiche, 150), 9.65, 1.75, 3.15, 12.5, pal.inkDark, {
    bold: true,
    maxLines: 4,
  });

  data.kpis.forEach((kpi, idx) => {
    const y = 3.05 + idx * 1.22;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(9.65, y, 3.15, 1.0, 0.08, 0.08, 'FD');
    drawWrapped(kpi.value, 9.85, y + 0.36, 2.75, 15, pal.dark, { bold: true });
    drawWrapped(clampText(kpi.label, 65), 9.85, y + 0.64, 2.75, 9, pal.inkMuted, { maxLines: 2 });
  });

  // --- SLIDE 02: OVERVIEW ---
  drawChrome(2, '02 · Tentang Kami', `Profil Singkat & Latar Belakang ${data.brandName}`);
  setFill(pal.cardBg);
  setDraw(pal.border);
  doc.roundedRect(0.65, 1.55, 7.45, 3.45, 0.1, 0.1, 'FD');
  drawWrapped('KISAH & LATAR BELAKANG', 0.92, 1.9, 6.9, 10, pal.accent, { bold: true });
  drawWrapped(clampText(data.overviewStory, 520), 0.92, 2.28, 6.9, 12.5, pal.inkDark, {
    maxLines: 10,
    lineHeightFactor: 1.4,
  });

  setFill(pal.dark);
  doc.roundedRect(8.35, 1.55, 4.33, 3.45, 0.1, 0.1, 'F');
  drawWrapped('MANIFESTO UTAMA', 8.65, 1.9, 3.7, 10, pal.accent, { bold: true });
  drawWrapped(`"${clampText(data.tagline, 180)}"`, 8.65, 2.38, 3.7, 16, pal.inkOnDark, {
    bold: true,
    italic: true,
    maxLines: 7,
    lineHeightFactor: 1.4,
  });

  data.kpis.forEach((kpi, idx) => {
    const x = 0.65 + idx * 4.11;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, 5.25, 3.81, 1.45, 0.1, 0.1, 'FD');
    setFill(pal.accent);
    doc.rect(x, 5.25, 0.1, 1.45, 'F');
    drawWrapped(kpi.value, x + 0.25, 5.72, 3.4, 18, pal.dark, { bold: true });
    drawWrapped(kpi.label, x + 0.25, 6.08, 3.4, 10, pal.inkMuted, { maxLines: 2 });
  });

  // --- SLIDE 03: THE PROBLEM ---
  drawChrome(3, '03 · Masalah Pasar (The Problem)', 'Tantangan Nyata yang Dihadapi Target Pasar Saat Ini');
  data.painPoints.slice(0, 4).forEach((pain, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.65 + col * 6.16;
    const y = 1.56 + row * 2.58;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, y, 5.86, 2.32, 0.1, 0.1, 'FD');
    setFill(pal.dark);
    doc.roundedRect(x + 0.28, y + 0.24, 0.55, 0.4, 0.06, 0.06, 'F');
    drawWrapped(`0${idx + 1}`, x + 0.555, y + 0.5, 0.55, 12, pal.accent, { bold: true, align: 'center' });
    drawWrapped(`Tantangan Pasar #${idx + 1}`, x + 0.96, y + 0.5, 4.5, 12.5, pal.dark, { bold: true });
    drawWrapped(clampText(pain, 240), x + 0.28, y + 1.0, 5.3, 11.8, pal.inkDark, { maxLines: 5, lineHeightFactor: 1.38 });
  });

  // --- SLIDE 04: VALUE PROPOSITION & POSITIONING ---
  drawChrome(4, '04 · Value Proposition & Positioning', 'Solusi, Janji Nilai & Pembeda Utama Kami');
  setFill(pal.dark);
  doc.roundedRect(0.65, 1.5, 12.03, 1.62, 0.1, 0.1, 'F');
  drawWrapped('VALUE PROPOSITION & POSITIONING STATEMENT', 0.95, 1.82, 11.4, 9.5, pal.accent, { bold: true });
  drawWrapped(clampText(data.positioningStatement, 260), 0.95, 2.2, 11.4, 13.5, pal.inkOnDark, {
    bold: true,
    maxLines: 3,
    lineHeightFactor: 1.36,
  });

  drawWrapped('PENDEKATAN LAMA / KONVENSIONAL', 0.65, 3.5, 5.8, 10, pal.inkMuted, { bold: true });
  drawWrapped(`PENDEKATAN ${data.brandName.toUpperCase()} (MODEL HYBRID)`, 6.83, 3.5, 5.85, 10, pal.accent, { bold: true });

  data.comparisons.slice(0, 3).forEach((row, idx) => {
    const y = 3.74 + idx * 1.03;
    setFill('F1ECE4');
    setDraw(pal.border);
    doc.roundedRect(0.65, y, 5.8, 0.88, 0.08, 0.08, 'FD');
    drawWrapped(`X  ${clampText(row.oldWay, 130)}`, 0.85, y + 0.34, 5.4, 10.5, pal.inkMuted, { maxLines: 3 });

    drawWrapped('->', 6.64, y + 0.48, 0.38, 14, pal.accent, { bold: true, align: 'center' });

    setFill(pal.cardBg);
    setDraw(pal.accent);
    doc.roundedRect(6.83, y, 5.85, 0.88, 0.08, 0.08, 'FD');
    drawWrapped(`+  ${clampText(row.ourWay, 135)}`, 7.03, y + 0.34, 5.45, 10.6, pal.inkDark, { bold: true, maxLines: 3 });
  });

  // --- SLIDE 05: BRAND VALUES & TONE OF VOICE ---
  drawChrome(5, '05 · Nilai Inti & Karakter Suara', 'Brand Values & Panduan Komunikasi (Tone of Voice)');
  data.brandValues.slice(0, 3).forEach((val, idx) => {
    const x = 0.65 + idx * 4.11;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, 1.52, 3.81, 1.9, 0.1, 0.1, 'FD');
    setFill(idx === 1 ? pal.accent : pal.dark);
    doc.rect(x, 1.52, 3.81, 0.08, 'F');
    drawWrapped(clampText(val.title, 34), x + 0.22, 1.92, 3.38, 13, pal.dark, { bold: true });
    drawWrapped(clampText(val.desc, 165), x + 0.22, 2.28, 3.38, 10.5, pal.inkMuted, { maxLines: 5 });
  });

  setFill(pal.dark);
  doc.roundedRect(0.65, 3.64, 12.03, 0.84, 0.08, 0.08, 'F');
  drawWrapped(`GAYA SUARA (TONE OF VOICE):  ${clampText(data.toneStyle, 150)}`, 0.9, 4.02, 11.5, 11.2, pal.inkOnDark, {
    bold: true,
    maxLines: 2,
  });

  setFill(pal.cardBg);
  setDraw('1A7A62');
  doc.roundedRect(0.65, 4.7, 5.86, 2.1, 0.1, 0.1, 'FD');
  drawWrapped('YANG KAMI GUNAKAN (DO\'S)', 0.9, 5.02, 5.3, 10.5, '1A7A62', { bold: true });
  drawWrapped(
    (data.doUse.length ? data.doUse : ['Bahasa lugas & berbasis studi kasus nyata'])
      .map((d) => `- ${clampText(d, 95)}`)
      .join('\n'),
    0.9,
    5.36,
    5.36,
    10,
    pal.inkDark,
    { maxLines: 7, lineHeightFactor: 1.38 }
  );

  setFill(pal.cardBg);
  setDraw('C94A38');
  doc.roundedRect(6.82, 4.7, 5.86, 2.1, 0.1, 0.1, 'FD');
  drawWrapped('YANG KAMI HINDARI (DON\'TS)', 7.08, 5.02, 5.3, 10.5, 'C94A38', { bold: true });
  drawWrapped(
    (data.avoidWords.length ? data.avoidWords : ['Janji bombastis tanpa bukti'])
      .map((d) => `- ${clampText(d, 95)}`)
      .join('\n'),
    7.08,
    5.36,
    5.36,
    10,
    pal.inkDark,
    { maxLines: 7, lineHeightFactor: 1.38 }
  );

  // --- SLIDE 06: TARGET AUDIENCE ---
  drawChrome(6, '06 · Profil Target Pasar', 'Segmen Audiens & Mitra Ideal (B2C, Instansi & Studio)');
  data.audienceSegments.slice(0, 3).forEach((seg, idx) => {
    const x = 0.65 + idx * 4.11;
    const isHighlight = idx === 1;
    setFill(isHighlight ? pal.dark : pal.cardBg);
    setDraw(isHighlight ? pal.accent : pal.border);
    doc.roundedRect(x, 1.6, 3.81, 5.05, 0.12, 0.12, 'FD');
    drawWrapped(`SEGMEN 0${idx + 1}`, x + 0.28, 2.02, 3.25, 9.5, pal.accent, { bold: true });
    drawWrapped(seg.title, x + 0.28, 2.42, 3.25, 15, isHighlight ? pal.inkOnDark : pal.dark, {
      bold: true,
      maxLines: 2,
    });
    setFill(pal.accent);
    doc.rect(x + 0.28, 3.05, 1.1, 0.05, 'F');
    drawWrapped(clampText(seg.detail, 320), x + 0.28, 3.45, 3.25, 11.8, isHighlight ? 'E2E8F0' : pal.inkDark, {
      maxLines: 11,
      lineHeightFactor: 1.42,
    });
  });

  // --- SLIDE 07: VISUAL IDENTITY ---
  drawChrome(
    7,
    '07 · Identitas Visual',
    data.isObeeAcademy
      ? 'Sistem Warna, Aturan Porsi B2C vs B2B & Standar Fotografi'
      : 'Panduan Warna, Tipografi & Arahan Estetika Merek'
  );
  const pdfFourthSwatch =
    data.isObeeAcademy && pal.rawPrimary.toUpperCase() === pal.rawText.toUpperCase()
      ? { label: 'Aksen Metrik / Studio', hex: '#1A7A62', fill: '1A7A62' }
      : { label: 'Warna Teks', hex: pal.rawText, fill: stripHash(pal.rawText, '1E2426') };
  const swatches = [
    { label: data.isObeeAcademy ? 'Deep Navy (B2B & Akademi)' : 'Warna Utama', hex: pal.rawPrimary, fill: stripHash(pal.rawPrimary, '1F3A5F') },
    { label: data.isObeeAcademy ? 'Warm Cream (Kanvas B2C)' : 'Warna Latar', hex: pal.rawSecondary, fill: stripHash(pal.rawSecondary, 'FFF7EC') },
    { label: data.isObeeAcademy ? 'Warm Orange (Aksi & CTA)' : 'Warna Aksen', hex: pal.rawAccent, fill: stripHash(pal.rawAccent, 'F28C28') },
    pdfFourthSwatch,
  ];
  swatches.forEach((sw, idx) => {
    const x = 0.65 + idx * 3.06;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, 1.54, 2.84, 2.1, 0.1, 0.1, 'FD');
    setFill(sw.fill);
    doc.roundedRect(x + 0.18, 1.7, 2.48, 1.1, 0.08, 0.08, 'FD');
    drawWrapped(sw.label, x + 0.18, 3.08, 2.48, 10.5, pal.dark, { bold: true });
    drawWrapped(sw.hex.toUpperCase(), x + 0.18, 3.4, 2.48, 10.5, pal.inkMuted, { bold: true });
  });

  setFill(pal.cardBg);
  setDraw(pal.border);
  doc.roundedRect(0.65, 3.9, 5.86, 2.84, 0.1, 0.1, 'FD');
  drawWrapped('LOGO, TIPOGRAFI & IDENTITAS', 0.9, 4.24, 5.3, 10, pal.accent, { bold: true });
  let pdfLogoLoaded = false;
  if (data.logoDataUrl) {
    try {
      const fmt = data.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(data.logoDataUrl, fmt, 0.9, 4.5, 1.24, 1.24);
      pdfLogoLoaded = true;
    } catch {
      pdfLogoLoaded = false;
    }
  }
  drawWrapped(
    [
      `Tipografi: ${data.fontLabel}`,
      `Layout Poster: ${data.layoutLabel}`,
      `Watermark: ${data.handle}`,
      `Website: ${data.website}`,
    ].join('\n'),
    pdfLogoLoaded ? 2.34 : 0.9,
    4.64,
    pdfLogoLoaded ? 3.95 : 5.35,
    11,
    pal.inkDark,
    { lineHeightFactor: 1.52 }
  );

  setFill(pal.dark);
  doc.roundedRect(6.82, 3.9, 5.86, 2.84, 0.1, 0.1, 'F');
  drawWrapped('ATURAN PORSI WARNA (B2C VS B2B)', 7.08, 4.24, 5.3, 9.8, pal.accent, { bold: true });
  drawWrapped(clampText(data.colorRatioSummary, 220), 7.08, 4.58, 5.35, 10.6, pal.inkOnDark, {
    maxLines: 4,
    lineHeightFactor: 1.38,
  });
  drawWrapped('STANDAR FOTOGRAFI AUTENTIK', 7.08, 5.56, 5.3, 9.8, pal.accent, { bold: true });
  drawWrapped(clampText(data.photoDirectionSummary, 230), 7.08, 5.88, 5.35, 10.4, 'E2E8F0', {
    maxLines: 4,
    lineHeightFactor: 1.36,
  });

  // --- SLIDE 08: HYBRID VALUE LADDER ---
  drawChrome(8, '08 · Ekosistem Produk & Layanan', 'Arsitektur 3 Tangga Penawaran (Model Bisnis Hybrid)');
  data.valueLadder.slice(0, 3).forEach((tier, idx) => {
    const x = 0.65 + idx * 4.11;
    const featured = idx === 1;
    setFill(featured ? pal.dark : pal.cardBg);
    setDraw(featured ? pal.accent : pal.border);
    doc.roundedRect(x, 1.54, 3.81, 5.2, 0.12, 0.12, 'FD');
    drawWrapped(tier.tag, x + 0.24, 1.88, 3.33, 9, pal.accent, { bold: true });
    drawWrapped(tier.title, x + 0.24, 2.24, 3.33, 14.5, featured ? pal.inkOnDark : pal.dark, {
      bold: true,
      maxLines: 2,
    });
    setFill(featured ? pal.accent : pal.lightCanvas);
    doc.roundedRect(x + 0.24, 2.66, 3.33, 0.42, 0.06, 0.06, 'F');
    drawWrapped(tier.price, x + 1.9, 2.93, 3.15, 10, featured ? pal.inkOnAccent : pal.dark, {
      bold: true,
      align: 'center',
    });
    drawWrapped(`Target: ${tier.audience}`, x + 0.24, 3.34, 3.33, 9.2, featured ? 'CBD5E1' : pal.inkMuted, {
      italic: true,
      maxLines: 2,
    });
    drawWrapped(
      tier.items.map((it) => `- ${clampText(it, 105)}`).join('\n'),
      x + 0.24,
      3.84,
      3.33,
      9.8,
      featured ? 'F1F5F9' : pal.inkDark,
      { maxLines: 10, lineHeightFactor: 1.38 }
    );
    drawWrapped(tier.roleNote, x + 0.24, 6.38, 3.33, 9, pal.accent, { bold: true, maxLines: 2 });
  });

  // --- SLIDE 09: CURRICULUM & PLATFORM ---
  drawChrome(9, '09 · Kurikulum & Pengalaman Belajar', 'Struktur Materi & Keunggulan Platform Interaktif');
  data.curriculumColumns.slice(0, 2).forEach((col, idx) => {
    const x = 0.65 + idx * 6.16;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, 1.52, 5.86, 3.15, 0.1, 0.1, 'FD');
    drawWrapped(col.title, x + 0.26, 1.88, 5.34, 13, pal.dark, { bold: true });
    drawWrapped(
      col.bullets.map((b) => `- ${clampText(b, 92)}`).join('\n'),
      x + 0.26,
      2.26,
      5.34,
      10.2,
      pal.inkDark,
      { maxLines: 10, lineHeightFactor: 1.44 }
    );
  });

  data.platformAdvantages.slice(0, 4).forEach((adv, idx) => {
    const x = 0.65 + idx * 3.06;
    setFill(pal.dark);
    doc.roundedRect(x, 4.9, 2.84, 1.85, 0.1, 0.1, 'F');
    drawWrapped(adv.title, x + 0.2, 5.24, 2.44, 11, pal.accent, { bold: true, maxLines: 2 });
    drawWrapped(clampText(adv.desc, 125), x + 0.2, 5.72, 2.44, 9.2, 'E2E8F0', { maxLines: 5 });
  });

  // --- SLIDE 10: PORTFOLIO & PROOF ---
  drawChrome(10, '10 · Portofolio & Bukti Dampak', 'Rekam Jejak Nyata & Studi Kasus Unggulan');
  data.caseStudies.slice(0, 3).forEach((cs, idx) => {
    const x = 0.65 + idx * 4.11;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(x, 1.56, 3.81, 3.55, 0.1, 0.1, 'FD');
    drawWrapped(`STUDI KASUS 0${idx + 1}`, x + 0.24, 1.9, 3.33, 9, pal.accent, { bold: true });
    drawWrapped(clampText(cs.name, 75), x + 0.24, 2.26, 3.33, 13, pal.dark, { bold: true, maxLines: 3 });
    drawWrapped(clampText(cs.context, 90), x + 0.24, 2.98, 3.33, 9.5, '1A7A62', { bold: true, maxLines: 2 });
    drawWrapped(clampText(cs.impact, 210), x + 0.24, 3.52, 3.33, 10.5, pal.inkDark, { maxLines: 7 });
  });

  setFill(pal.dark);
  doc.roundedRect(0.65, 5.34, 12.03, 1.4, 0.1, 0.1, 'F');
  drawWrapped('BUKTI KREDIBILITAS UTAMA', 0.92, 5.66, 11.4, 9.5, pal.accent, { bold: true });
  drawWrapped(data.proofPoints.map((pt) => `+ ${clampText(pt, 120)}`).join('   |   '), 0.92, 6.02, 11.4, 10, pal.inkOnDark, {
    maxLines: 3,
    lineHeightFactor: 1.4,
  });

  // --- SLIDE 11: CONTENT PILLARS & ROADMAP ---
  drawChrome(11, '11 · Strategi Konten & Aktivasi', '5 Pilar Konten & Peta Jalan Implementasi');
  setFill(pal.cardBg);
  setDraw(pal.border);
  doc.roundedRect(0.65, 1.54, 5.86, 5.2, 0.1, 0.1, 'FD');
  drawWrapped('KOMPOSISI 5 PILAR KONTEN', 0.9, 1.9, 5.35, 10.5, pal.accent, { bold: true });

  data.contentPillars.slice(0, 5).forEach((pillar, idx) => {
    const y = 2.34 + idx * 0.88;
    drawWrapped(`${pillar.label}  (${pillar.pct}%)`, 0.9, y, 5.35, 10.5, pal.dark, { bold: true });
    setFill('ECE5DA');
    doc.roundedRect(0.9, y + 0.12, 5.35, 0.14, 0.05, 0.05, 'F');
    setFill(idx % 2 === 0 ? pal.dark : pal.accent);
    doc.roundedRect(0.9, y + 0.12, Math.max(0.45, (5.35 * Math.min(100, pillar.pct)) / 100), 0.14, 0.05, 0.05, 'F');
    drawWrapped(clampText(pillar.desc, 85), 0.9, y + 0.44, 5.35, 9, pal.inkMuted, { maxLines: 1 });
  });

  drawWrapped('PETA JALAN AKTIVASI 30 HARI', 6.82, 1.78, 5.86, 10.5, pal.accent, { bold: true });
  data.roadmapSteps.slice(0, 4).forEach((step, idx) => {
    const y = 2.0 + idx * 1.19;
    setFill(pal.cardBg);
    setDraw(pal.border);
    doc.roundedRect(6.82, y, 5.86, 1.05, 0.1, 0.1, 'FD');
    setFill(pal.dark);
    doc.roundedRect(7.02, y + 0.18, 1.18, 0.34, 0.06, 0.06, 'F');
    drawWrapped(step.phase, 7.61, y + 0.4, 1.15, 9, pal.accent, { bold: true, align: 'center' });
    drawWrapped(step.title, 8.34, y + 0.38, 4.15, 12, pal.dark, { bold: true });
    drawWrapped(clampText(step.detail, 130), 8.34, y + 0.66, 4.15, 9.5, pal.inkMuted, { maxLines: 2 });
  });

  // --- SLIDE 12: CLOSING & CONTACT ---
  drawChrome(12, '12 · Mari Berkolaborasi', `Langkah Selanjutnya Bersama ${data.brandName}`, true);
  data.closingCtas.slice(0, 3).forEach((cta, idx) => {
    const x = 0.65 + idx * 4.11;
    setFill('274772');
    setDraw(pal.accent);
    doc.roundedRect(x, 1.7, 3.81, 2.35, 0.12, 0.12, 'FD');
    drawWrapped(cta.title, x + 0.25, 2.12, 3.3, 13.5, pal.accent, { bold: true, maxLines: 2 });
    drawWrapped(cta.desc, x + 0.25, 2.74, 3.3, 11, pal.inkOnDark, { maxLines: 5, lineHeightFactor: 1.38 });
  });

  setFill(pal.lightCanvas);
  doc.roundedRect(0.65, 4.42, 12.03, 2.25, 0.12, 0.12, 'F');
  drawWrapped('KONTAK RESMI (EDIT NOMOR WA / EMAIL DI VERSI .PPTX)', 0.95, 4.8, 11.4, 10, pal.accent, { bold: true });
  const contactPairs = [
    `Website / Platform:  https://${data.website}`,
    `Instagram:  ${data.handle}`,
    `WhatsApp Bisnis:  +62 8xx-xxxx-xxxx`,
    `Email Resmi:  halo@${safeFileSlug(data.brandName).replace(/-/g, '')}.com`,
  ];
  contactPairs.forEach((line, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    drawWrapped(line, 0.95 + col * 5.8, 5.38 + row * 0.62, 5.6, 12, pal.inkDark, { bold: idx < 2 });
  });

  const fileName = `${safeFileSlug(data.brandName)}-company-profile-pitch-deck.pdf`;
  doc.save(fileName);
  return fileName;
}
