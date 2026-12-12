import type { BrandBrain, ContentQueueItem, ShowcaseProject } from '../shared/marketingTypes';

export const OBEE_ACADEMY_BRAND_ID = 'brand_obeeacademy';
export const OBEE_ACADEMY_STARTER_QUEUE_IDS = [
  'queue_obee_pin_01',
  'queue_obee_pin_02',
  'queue_obee_pin_03',
] as const;

export const OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS = [
  'queue_obee_rebrand_01',
  'queue_obee_rebrand_02',
] as const;

export const OBEE_ACADEMY_REBRAND_QUEUE_IDS = [
  'queue_obee_rebrand_03',
  'queue_obee_rebrand_04',
  'queue_obee_rebrand_05',
  'queue_obee_rebrand_06',
  'queue_obee_rebrand_07',
] as const;

export const OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG =
  'ATURAN PORSI WARNA (OPSI A · B2C VS B2B · KONTRAS TINGGI)';

export const OBEE_ACADEMY_OFFICIAL_BIO = [
  'Handle: @obeeacademy | Name: obeeAcademy | Kelas UMKM | Kategori: Pendidikan',
  '🎓 Akademi Praktik Visual, Branding & Jualan UMKM',
  '⚡ Belajar Interaktif via HP, Pulang Bawa Karya Nyata',
  '📸 Praktisi 120+ Brand',
  '👇 Kelas & In-House',
  'Link: obeeacademy.vercel.app',
].join('\n');

export const OBEE_ACADEMY_TONE_STYLE =
  'Praktisi hangat, lugas & terstruktur seperti mentor kelas — berbasis bukti nyata & hitungan konkret, tanpa gaya motivator klise.';

export const OBEE_ACADEMY_MANDATORY_DO_USE: string[] = [
  'Tampil langsung sebagai obeeAcademy sejak hari pertama (DILARANG membuat narasi rebrand/evolusi dari FeedKreatif)',
  'Gunakan bahasa mentor yang menghargai pemilik usaha (hindari istilah merendahkan seperti "admin gaptek" atau "HP kentang")',
  'Kontras tajam Before vs After berbasis contoh nyata UMKM (foto, bio, kemasan, chat WA, hitungan HPP)',
  'Bahasa sederhana yang langsung bisa dipraktikkan hari ini memakai HP biasa atau 1 lembar kerja',
  'Pertanyaan reflektif yang membantu pemilik usaha langsung menemukan titik bocornya',
  'CTA interaktif ringan pakai keyword komentar ("KELAS", "AUDIT", "WORKSHOP", "MODUL") atau link obeeacademy.vercel.app',
];

export const OBEE_ACADEMY_AVOID_WORDS: string[] = [
  'Cepat kaya dalam 7 hari',
  'Auto viral tanpa usaha',
  'Jasa desain murah meriah',
  'Teori akademik berbelit',
  'Buruan beli sekarang sebelum hangus',
  'Admin gaptek',
  'HP kentang',
  'Rebrand dari FeedKreatif',
  'Evolusi dari FeedKreatif',
  '@feedkreatif',
  'Mesin Profit Utama',
  'High-Ticket Done-For-You',
];

export const OBEE_ACADEMY_SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'proj_obee_platform',
    projectName: 'Platform Kelas Interaktif obeeAcademy (obeeacademy.vercel.app)',
    clientOrContext: 'EdTech Workshop Live · Slide HP via QR + Lembar Kerja + Polling + Bedah Karya',
    visualHook:
      'Peserta cukup scan QR untuk mengikuti slide real-time di HP, mengisi lembar kerja praktik langsung, ikut polling, dan karyanya dibedah di layar utama.',
  },
  {
    id: 'proj_obee_partnerup',
    projectName: 'Kurikulum Seri PartnerUp UMKM (6 Sesi End-to-End)',
    clientOrContext: 'Value Proposition · Branding · Marketing · Selling WA · Keuangan 1 Halaman',
    visualHook:
      'Menyatukan kekuatan visual (foto produk & kemasan) dengan fondasi bisnis (alasan membeli, skrip closing WA, HPP & BEP harian) agar UMKM naik kelas tanpa perang harga.',
  },
  {
    id: 'proj_obee_studio_cases',
    projectName: 'Portofolio Praktisi Studio Obeecreatives (120+ Brand sejak 2021)',
    clientOrContext: 'Fotografi Komersial · Visual Branding · +210% Saves & +312% Engagement',
    visualHook:
      'Setiap materi kelas lahir dari proyek lapangan nyata — mulai dari pembenahan visual F&B (+210% saves), skincare lokal (DM naik 3x lipat), hingga fotografi strobist komersial.',
  },
  {
    id: 'proj_obee_garvinoes',
    projectName: 'Garvinoes Watch Co.',
    clientOrContext: 'Jam Tangan Kayu & Stainless Steel Yogyakarta · Fokus Value Proposition & Positioning',
    visualHook:
      'Studi kasus kurikulum tentang bagaimana produk lokal keluar dari perang harga melalui Value Proposition tajam, positioning kerajinan kayu-baja Yogyakarta, dan bukti visual yang meyakinkan.',
  },
  {
    id: 'proj_obee_albariqi',
    projectName: 'Cuka Apel Albariqi',
    clientOrContext: 'Studi Kasus Audit Value Proposition, Kemasan & Klaim Manfaat Produk UMKM',
    visualHook:
      'Studi kasus nyata audit UMKM: menajamkan alasan memilih di headline, merapikan hierarki informasi label & kemasan, serta menjaga kepatuhan etika klaim manfaat produk pangan/herbal.',
  },
];

export const OBEE_ACADEMY_PRODUCT_DETAILS = [
  'MODEL HYBRID — AKADEMI PRAKTIK & STUDIO KREATIF (obeeacademy.vercel.app):',
  '',
  'TANGGA 1 · KELAS PUBLIK & COHORT PRAKTIK (B2C · Rp149K–Rp499K / Paket Bootcamp Rp999K):',
  '• Jalur Visual & Konten: Belajar Foto Produk Dasar dengan Smartphone (Rp199K), Strobist Advanced Product Lighting Mastery, Pentingnya Desain Kemasan & Visual Identity Brand (Rp399K), Sistem Konten 30 Hari Anti-Capek + AI (Rp349K).',
  '• Jalur Omzet & Bisnis (Seri PartnerUp): Kenapa Pembeli Harus Pilih Kamu? (Value Proposition UMKM), Cara Menulis Caption & Foto Produk yang Bikin Pembeli Langsung Chat, Branding–Marketing–Selling UMKM (Closing Chat WA & Keberatan Harga), serta Laporan Keuangan Praktis UMKM 1 Halaman (Pisah Kas, Hitung HPP, Laba Rugi & Target BEP Harian).',
  '',
  'TANGGA 2 · PROGRAM IN-HOUSE & PEMBINAAN INSTANSI (Dinas UMKM, CSR Bank/BUMN, Kampus, Komunitas · Rp5 Jt–Rp50 Jt+):',
  '• Half-Day Interactive Workshop (3–4 Jam · Rp5–10 Jt) & Full-Day Bootcamp + Bedah Karya Peserta (Rp12–20 Jt).',
  '• Program Inkubasi & Pendampingan Terukur 6 Sesi Seri PartnerUp (Rp25–50 Jt+) untuk Dinas Koperasi/UMKM, CSR Bank/BUMN, Komunitas (Gekrafs/HIPMI/TDA), Kampus, Inkubator Bisnis, & Tim Franchise — lengkap dengan laporan output lembar kerja peserta.',
  '',
  'TANGGA 3 · PENDAMPINGAN IMPLEMENTASI & STUDIO KREATIF OBEECREATIVES (Done-For-You Terukur):',
  '• Brand & Content System Blueprint (Start Rp3,5 Jt): Audit brand, Value Proposition, 5 Content Pillars, & sistem template visual.',
  '• Commercial Photo Direction & Visual Identity Refresh (Start Rp5–10 Jt+): Arah visual fotografi komersial, kemasan, & identitas merek.',
  '• Retainer Creative Direction & Sistem Konten (Start Rp5 Jt+/bulan · Kuota pendampingan intensif maks. 3–4 klien aktif).',
  '',
  '5 PILAR KONTEN @obeeacademy:',
  '1) Bedah Kasus Nyata Before–After (35%): Foto produk HP, bio & kemasan UMKM, balasan chat WA, dan kebocoran HPP.',
  '2) Cuplikan Live Workshop & Aplikasi obeeAcademy (25%): Slide live di HP via QR, polling real-time, papan tulis kolaboratif, & bedah karya.',
  '3) Framework Praktis 1 Halaman (20%): Checklist kemasan, rumus Grid 3x3, 5 Content Pillars, rumus HPP & BEP harian.',
  '4) Cerita Praktisi / Mentor POV (10%): Pengalaman nyata memotret produk, membenahi visual klien, dan mendampingi UMKM.',
  '5) Jadwal Kelas & Undangan Program In-House Instansi (10%): Pengumuman batch kelas terdekat & program pembinaan instansi/komunitas.',
  '',
  'SISTEM IDENTITAS VISUAL (PALET B2C KONTRAS TINGGI):',
  '• Konten IG B2C & Bedah Karya: 60% Warm Cream #FFF7EC (sekunder #F5EBDC) + Foto Nyata Besar, 25% Deep Navy #1F3A5F untuk teks utama & bingkai tegas, 15% Warm Orange #F28C28 untuk aksen & CTA.',
  '• Deck & Proposal B2B Instansi: 55% Deep Navy #1F3A5F, 35% Warm Cream #FFF7EC, 10% Oranye #F28C28 & Fresh Teal #1A7A62.',
  '• 3 Standar Foto Autentik: Before–After Foto Produk, Behind-the-Lens Praktisi, & Live Interactive Class (Scan QR).',
  '',
  'BIO INSTAGRAM RESMI (Patuh Batas ≤150 Karakter IG):',
  OBEE_ACADEMY_OFFICIAL_BIO,
].join('\n');

export const OBEE_ACADEMY_VISUAL_GUIDELINES = [
  'Palet resmi obeeAcademy (Kontras Tinggi B2C): Warm Cream #FFF7EC sebagai latar utama (sekunder #F5EBDC), Deep Navy #1F3A5F untuk warna teks utama & kredibilitas akademi, Warm Orange #F28C28 untuk aksen solusi & tombol CTA, serta aksen sekunder Fresh Teal #1A7A62 untuk angka, metrik & validasi.',
  `${OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG}: (1) Konten IG B2C & Bedah Karya: 60% Warm Cream #FFF7EC + Foto Nyata Besar, 25% Deep Navy #1F3A5F untuk tipografi/bingkai, 15% Oranye #F28C28 untuk sorotan solusi & CTA. (2) Proposal, Pitch Deck & Framework B2B Instansi: 55% Deep Navy #1F3A5F, 35% Warm Cream #FFF7EC, 10% Oranye & Teal untuk KPI.`,
  '3 STANDAR FOTOGRAFI AUTENTIK (50% Identitas Visual): (1) Before–After Nyata foto produk HP biasa vs pencahayaan/komposisi terarah, (2) Behind-the-Lens tangan praktisi mengatur lampu/properti/kemasan, (3) Suasana Live Class peserta scan QR & bedah karya nyata. Hindari stok foto generik kaku.',
  'Tipografi: Modern Clean (Plus Jakarta Sans) dengan gaya layout Bold Split (Header Blok Aksen + Headline Tegas) agar mudah dibaca di layar HP. Gunakan monogram resmi obeeAcademy dan watermark "@obeeacademy".',
].join(' ');

let cachedObeeLogoDataUrl: string | undefined;

/**
 * Generates a crisp 512x512 transparent-corner PNG monogram badge for
 * obeeAcademy (by Obeecreatives) using exact brand HEX tokens (#1F3A5F, #FFF7EC,
 * #F28C28, #1A7A62). Works natively on HTML5 Canvas posters, Brand Brain UI,
 * PPTX (pptxgenjs), and PDF (jsPDF) while staying well under Firestore's 350 KB limit.
 */
export function generateObeeAcademyLogoDataUrl(): string | undefined {
  if (cachedObeeLogoDataUrl) return cachedObeeLogoDataUrl;
  if (typeof document === 'undefined') return undefined;

  try {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    ctx.clearRect(0, 0, size, size);

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Outer squircle badge — Deep Navy (#1F3A5F) with subtle Warm Cream rim so it pops on BOTH dark & light backgrounds
    drawRoundedRect(16, 16, 480, 480, 108);
    ctx.fillStyle = '#1F3A5F';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#FFF7EC';
    ctx.stroke();

    // Inner subtle architectural frame
    drawRoundedRect(38, 38, 436, 436, 88);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 247, 236, 0.22)';
    ctx.stroke();

    // Camera-aperture / Academy "O" geometric emblem (centered slightly above middle)
    const cx = 256;
    const cy = 220;

    // Outer Cream "O" ring
    ctx.beginPath();
    ctx.arc(cx, cy, 106, 0, Math.PI * 2);
    ctx.lineWidth = 34;
    ctx.strokeStyle = '#FFF7EC';
    ctx.stroke();

    // Warm Orange dynamic aperture arc (top-right quadrant — symbolizes visual lens & action)
    ctx.beginPath();
    ctx.arc(cx, cy, 106, -Math.PI * 0.42, Math.PI * 0.16);
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#F28C28';
    ctx.stroke();

    // Viewfinder corner brackets (Studio Photography Craft signal)
    ctx.strokeStyle = '#F28C28';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(114, 128);
    ctx.lineTo(114, 102);
    ctx.lineTo(140, 102);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(398, 312);
    ctx.lineTo(398, 338);
    ctx.lineTo(372, 338);
    ctx.stroke();

    // Inner focus lens dot (Fresh Teal #1A7A62 ringed with Warm Cream)
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#1A7A62';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#FFF7EC';
    ctx.stroke();

    // Small warm orange spark node inside center-right
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 11, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF7EC';
    ctx.fill();

    // Clean monogram wordmark footer inside badge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF7EC';
    ctx.font = '800 44px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.fillText('obeeAcademy', cx, 392);

    ctx.fillStyle = '#F28C28';
    ctx.font = '700 18px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.fillText('BY OBEECREATIVES', cx, 434);

    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.startsWith('data:image/png;base64,') && dataUrl.length < 300_000) {
      cachedObeeLogoDataUrl = dataUrl;
      return dataUrl;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildObeeAcademyBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();
  const officialLogo = generateObeeAcademyLogoDataUrl();

  return {
    id: OBEE_ACADEMY_BRAND_ID,
    brandName: 'obeeAcademy',
    brandMode: 'business',
    industryNiche:
      'Akademi Praktik & Studio Visual UMKM (Kelas Publik, Program In-House & Pembinaan Instansi, serta Pendampingan Studio Kreatif Obeecreatives)',
    productDetails: OBEE_ACADEMY_PRODUCT_DETAILS,
    usp: 'Belajar Visual, Branding & Jualan UMKM Langsung Praktik — Bukan Sekadar Teori Seminar. Didukung platform interaktif obeeAcademy (slide live di HP via QR, lembar kerja praktik, polling real-time, papan tulis kolaboratif & bedah karya langsung) dan diajarkan oleh praktisi fotografi, desain & brand aktif dari Obeecreatives.',
    targetAudience: {
      demographics:
        '1) B2C: Pemilik UMKM naik kelas (F&B, kriya, fashion, skincare, jasa), founder brand lokal, dan tim konten internal usia 23–45 tahun di seluruh Indonesia. 2) B2B: Pengambil keputusan program pelatihan UMKM di Dinas/Pemerintah Daerah, divisi CSR Bank/BUMN, pengurus komunitas kreatif (Gekrafs, TDA, HIPMI), kampus, dan inkubator bisnis.',
      psychographics:
        'Lelah ikut seminar teori yang habis acara lupa dipraktikkan, lelah perang harga murah melawan kompetitor, ingin sistem visual + jualan + hitungan margin yang langsung bisa diterapkan hari itu juga—atau butuh mitra praktisi terpercaya untuk program pembinaan & pendampingan brand.',
      corePainPoints: [
        'Sudah rajin posting konten tiap hari tapi chat WA sepi karena foto produk kurang meyakinkan, bio tidak jelas, dan tidak punya alasan pembeda (Value Proposition)',
        'Sering terjebak perang harga murah dan bingung menjawab keberatan pembeli ("Di sebelah lebih murah Kak") tanpa merusak margin',
        'Ikut banyak webinar/seminar tapi hanya dengar slide satu arah tanpa lembar kerja, tanpa praktik, dan tanpa bedah karya nyata',
        'Kas usaha masih campur dengan kas pribadi, salah hitung HPP, dan tidak tahu target jualan harian (BEP) agar benar-benar untung',
        'Panitia B2B/Institusi kesulitan mencari mitra pelatihan UMKM yang interaktif, terukur output lembar kerjanya, dan relevan dengan pasar digital saat ini',
      ],
    },
    toneOfVoice: {
      style: OBEE_ACADEMY_TONE_STYLE,
      doUse: [...OBEE_ACADEMY_MANDATORY_DO_USE],
      avoidWords: [...OBEE_ACADEMY_AVOID_WORDS],
    },
    competitors: [
      'Platform Video Course Rekaman Satu Arah',
      'Vendor Seminar Motivasi Bisnis Tanpa Praktik',
      'Agensi Jasa Desain Feed Murah & Freelancer Template',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#FFF7EC',
      secondaryColor: '#F5EBDC',
      accentColor: '#F28C28',
      textColor: '#1F3A5F',
      fontStyle: 'modern-sans',
      layoutStyle: 'bold-split',
      logoDataUrl: officialLogo,
      watermarkHandle: '@obeeacademy',
    },
    showcaseProjects: OBEE_ACADEMY_SHOWCASE_PROJECTS.map((p) => ({ ...p })),
    knowledgeDocs: [
      {
        id: 'doc_obee_hybrid_blueprint_2026',
        fileName: 'Blueprint Hybrid obeeAcademy by Obeecreatives.md',
        docTitle: 'Blueprint Model Bisnis Hybrid obeeAcademy (Akademi Praktisi + Studio Kreatif)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'obeeAcademy (obeeacademy.vercel.app) adalah akademi praktik dan studio visual untuk UMKM naik kelas. Menggabungkan pengalaman praktisi fotografi, desain kemasan, dan strategi brand Obeecreatives sejak 2021 dengan platform kelas interaktif real-time agar peserta pulang membawa karya nyata, bukan sekadar catatan teori.',
        brandValues: [
          'Practice Over Theory: Setiap sesi wajib menghasilkan output nyata di lembar kerja (foto, bio, caption, skrip WA, atau hitung HPP).',
          'Interactive Experience: Belajar dua arah lewat slide HP real-time, polling live, papan tulis kolaboratif, dan bedah karya langsung.',
          'Practitioner-Led: Materi bersumber dari pengalaman studio nyata (Obeecreatives) dan studi kasus riil (seperti Garvinoes Watch Co. & Cuka Apel Albariqi), sehingga relevan untuk UMKM dan terukur bagi institusi B2B.',
        ],
        taglines: [
          'Belajar Visual, Branding & Jualan UMKM Langsung Praktik — Bukan Sekadar Teori Seminar.',
          'Produk bagus kalah kalau visual & komunikasinya bikin ragu.',
          'Naik kelas tanpa perang harga murah.',
        ],
        keyProductsOrServices: [
          'Kelas Publik & Cohort Praktik UMKM (Rp149K–Rp499K / Bootcamp Rp999K)',
          'Program In-House & Pembinaan Instansi (Dinas UMKM, CSR Bank/BUMN, Kampus, Komunitas · Rp5 Jt–Rp50 Jt+)',
          'Pendampingan Implementasi & Studio Kreatif Obeecreatives: Brand Blueprint, Commercial Photo Direction & Creative Retainer (Start Rp3,5 Jt–Rp10 Jt+)',
        ],
        visualAndPhotoGuidelines: OBEE_ACADEMY_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Platform interaktif mandiri: obeeacademy.vercel.app (slide HP real-time, QR, lembar kerja, polling, Q&A, papan tulis kolaboratif)',
          '12+ modul kurikulum siap jalan dengan studi kasus konkret (Garvinoes Watch Co., Cuka Apel Albariqi, & 120+ proyek studio)',
          'Didukung rekam jejak praktisi Obeecreatives di 120+ brand sejak 2021 (+210% saves & +312% engagement)',
          'Tampil langsung sebagai obeeAcademy — akademi praktik visual, branding & jualan UMKM',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

function isObeeAcademyBrand(brand: BrandBrain | undefined): boolean {
  if (!brand) return false;
  return (
    brand.id === OBEE_ACADEMY_BRAND_ID ||
    brand.brandName.trim().toLowerCase() === 'obeeacademy'
  );
}

/**
 * Checks whether an existing obeeAcademy BrandBrain needs the direct-brand
 * positioning, high-contrast B2C visual palette, 5-case Showcase Vault,
 * updated IG Bio, and Tone of Voice guardrails upgrade.
 */
export function needsObeeAcademyVisualUpgrade(brand: BrandBrain | undefined): boolean {
  if (!isObeeAcademyBrand(brand) || !brand) return false;
  const vi = brand.visualIdentity;
  const hasHighContrastB2CPalette =
    vi?.primaryColor?.toUpperCase() === '#FFF7EC' &&
    vi?.secondaryColor?.toUpperCase() === '#F5EBDC' &&
    vi?.accentColor?.toUpperCase() === '#F28C28' &&
    vi?.textColor?.toUpperCase() === '#1F3A5F' &&
    vi?.fontStyle === 'modern-sans' &&
    vi?.layoutStyle === 'bold-split' &&
    vi?.watermarkHandle?.trim() === '@obeeacademy' &&
    Boolean(vi?.logoDataUrl);

  const hasNewBio = brand.productDetails.includes('🎓 Akademi Praktik Visual, Branding & Jualan UMKM');
  const hasSensitiveInternalPhrases =
    /mesin profit utama|high-ticket done-for-you/i.test(brand.productDetails);

  const hasExactToneStyle = brand.toneOfVoice.style.trim() === OBEE_ACADEMY_TONE_STYLE;
  const hasAntiRebrandRule = brand.toneOfVoice.doUse.some((rule) =>
    /dilarang membuat narasi rebrand/i.test(rule)
  );
  const hasMentorRespectRule = brand.toneOfVoice.doUse.some((rule) =>
    /admin gaptek|hp kentang/i.test(rule)
  );

  const showcaseNames = (brand.showcaseProjects ?? []).map((p) => p.projectName.toLowerCase());
  const hasGarvinoes = showcaseNames.some((n) => n.includes('garvinoes'));
  const hasAlbariqi = showcaseNames.some((n) => n.includes('albariqi'));

  const hasUpdatedGuidelines = Boolean(
    brand.knowledgeDocs?.some((d) =>
      (d.visualAndPhotoGuidelines || '').includes(OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG)
    )
  );

  return (
    !hasHighContrastB2CPalette ||
    !hasNewBio ||
    hasSensitiveInternalPhrases ||
    !hasExactToneStyle ||
    !hasAntiRebrandRule ||
    !hasMentorRespectRule ||
    !hasGarvinoes ||
    !hasAlbariqi ||
    !hasUpdatedGuidelines
  );
}

/**
 * Synchronizes an existing obeeAcademy BrandBrain with the latest official IG Bio,
 * client-safe Product Details, 5-case Showcase Vault (preserving extra user cases),
 * Tone of Voice guardrails, and high-contrast B2C Visual Identity (#FFF7EC / #F5EBDC / #F28C28 / #1F3A5F).
 */
export function applyObeeAcademyVisualUpgrade(existing: BrandBrain): BrandBrain {
  const nowIso = new Date().toISOString();
  const fresh = buildObeeAcademyBrandBrain();
  const officialLogo = existing.visualIdentity?.logoDataUrl || generateObeeAcademyLogoDataUrl();

  // Merge Showcase Vault: ensure all 5 core projects exist, while preserving any custom user-added projects
  const existingShowcases = existing.showcaseProjects ?? [];
  const coreIds = new Set(OBEE_ACADEMY_SHOWCASE_PROJECTS.map((p) => p.id));
  const coreNames = new Set(
    OBEE_ACADEMY_SHOWCASE_PROJECTS.map((p) => p.projectName.trim().toLowerCase())
  );
  const customExtraShowcases = existingShowcases.filter(
    (p) =>
      !coreIds.has(p.id) &&
      !coreNames.has(p.projectName.trim().toLowerCase()) &&
      !p.projectName.toLowerCase().includes('garvinoes') &&
      !p.projectName.toLowerCase().includes('albariqi')
  );
  const mergedShowcases: ShowcaseProject[] = [
    ...OBEE_ACADEMY_SHOWCASE_PROJECTS.map((p) => ({ ...p })),
    ...customExtraShowcases,
  ];

  // Merge doUse rules ensuring the 2 mandatory rules appear right at the top without duplicates
  const existingDoUse = (existing.toneOfVoice?.doUse ?? []).filter(
    (rule) =>
      !/dilarang membuat narasi rebrand/i.test(rule) &&
      !/admin gaptek|hp kentang/i.test(rule) &&
      !/feedkreatif/i.test(rule)
  );
  const mergedDoUse = Array.from(
    new Set([
      OBEE_ACADEMY_MANDATORY_DO_USE[0],
      OBEE_ACADEMY_MANDATORY_DO_USE[1],
      ...(existingDoUse.length > 0 ? existingDoUse : OBEE_ACADEMY_MANDATORY_DO_USE.slice(2)),
    ])
  ).slice(0, 12);

  // Merge avoidWords ensuring prohibited terms are present
  const mergedAvoidWords = Array.from(
    new Set([...(existing.toneOfVoice?.avoidWords ?? []), ...OBEE_ACADEMY_AVOID_WORDS])
  ).slice(0, 24);

  // Update primary knowledge doc while preserving additional user-uploaded knowledge docs
  const existingDocs = existing.knowledgeDocs ?? [];
  const nextDocs =
    existingDocs.length > 0
      ? existingDocs.map((doc, idx) =>
          idx === 0 && doc.id === 'doc_obee_hybrid_blueprint_2026'
            ? fresh.knowledgeDocs![0]
            : idx === 0
              ? {
                  ...doc,
                  visualAndPhotoGuidelines: OBEE_ACADEMY_VISUAL_GUIDELINES,
                }
              : doc
        )
      : fresh.knowledgeDocs;

  return {
    ...existing,
    industryNiche: fresh.industryNiche,
    productDetails: OBEE_ACADEMY_PRODUCT_DETAILS,
    toneOfVoice: {
      style: OBEE_ACADEMY_TONE_STYLE,
      doUse: mergedDoUse,
      avoidWords: mergedAvoidWords,
    },
    visualIdentity: {
      primaryColor: '#FFF7EC',
      secondaryColor: '#F5EBDC',
      accentColor: '#F28C28',
      textColor: '#1F3A5F',
      fontStyle: 'modern-sans',
      layoutStyle: 'bold-split',
      logoDataUrl: officialLogo,
      watermarkHandle: '@obeeacademy',
    },
    showcaseProjects: mergedShowcases,
    knowledgeDocs: nextDocs,
    updatedAt: nowIso,
  };
}

/**
 * Returns true if a ContentQueueItem belongs to obeeAcademy and is one of the
 * deprecated FeedKreatif → obeeAcademy rebrand/evolution posts that should be
 * removed/unscheduled.
 */
export function isDeprecatedObeeRebrandQueueItem(item: ContentQueueItem): boolean {
  if (item.brandName.trim().toLowerCase() !== 'obeeacademy') return false;
  if (
    item.id === OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS[0] ||
    item.id === OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS[1]
  ) {
    return true;
  }
  const combined = `${item.title} ${item.metadataSummary || ''} ${item.body || ''}`;
  return (
    /kenapa\s+feedkreatif\s+berubah\s+menjadi\s+obeeacademy/i.test(combined) ||
    /wajah\s+di\s+balik\s+obeeacademy/i.test(combined) ||
    /evolusi\s+feedkreatif/i.test(combined) ||
    /sebelumnya\s+sebagai\s+feedkreatif/i.test(combined) ||
    /rebrand\s*#\s*[12]\b/i.test(item.title)
  );
}

const RESPECTFUL_PHOTO_SETUP_TITLE =
  'Cuma Pakai HP Biasa Tanpa Tim Desain? Ini Setup Foto Produk yang Layak Jual';

function sanitizeMentorCopyText(text: string): string {
  return text
    .replace(
      /admin\s+saya\s+gaptek\s+dan\s+cuma\s+punya\s+hp\s+kentang/gi,
      'cuma pakai HP biasa tanpa tim desain khusus'
    )
    .replace(/admin\s+gaptek/gi, 'tim kecil tanpa latar desain')
    .replace(/\bgaptek\b/gi, 'baru mulai belajar teknis')
    .replace(/hp\s+kentang/gi, 'HP biasa')
    .replace(/@feedkreatif/gi, '@obeeacademy')
    .replace(/#feedkreatif/gi, '#obeeAcademy')
    .replace(/mesin\s+profit\s+utama/gi, 'Program In-House & Pembinaan Instansi')
    .replace(
      /high-ticket\s+done-for-you(\s*·\s*tanpa\s+perang\s+harga)?/gi,
      'Pendampingan Implementasi & Studio Kreatif Obeecreatives'
    );
}

/**
 * Cleans an existing obeeAcademy ContentQueueItem so it uses respectful mentor
 * language (replacing "admin gaptek" / "HP kentang"), strips any @feedkreatif
 * watermark/mentions, and drops legacy "REBRAND #" tags from standalone posts.
 */
export function sanitizeObeeAcademyQueueItem(
  item: ContentQueueItem
): { updated: ContentQueueItem; changed: boolean } {
  if (item.brandName.trim().toLowerCase() !== 'obeeacademy') {
    return { updated: item, changed: false };
  }

  let nextTitle = item.title;
  if (/gaptek|hp\s+kentang/i.test(nextTitle)) {
    nextTitle = RESPECTFUL_PHOTO_SETUP_TITLE;
  } else {
    nextTitle = nextTitle
      .replace(/^REBRAND\s*#3\s*\(Hari\s*5\)\s*·\s*/i, 'BEDAH KARYA #1 · ')
      .replace(/^REBRAND\s*#4\s*\(Hari\s*7\)\s*·\s*/i, 'DEMO KELAS #2 · ')
      .replace(/^REBRAND\s*#5\s*\(Hari\s*9\)\s*·\s*/i, 'FRAMEWORK #3 · ')
      .replace(/^REBRAND\s*#6\s*\(Hari\s*11\)\s*·\s*/i, 'OPEN CALL #4 · ')
      .replace(/^REBRAND\s*#7\s*\(Hari\s*14\)\s*·\s*/i, 'PROGRAM #5 · ');
    nextTitle = sanitizeMentorCopyText(nextTitle);
  }

  const nextBody = sanitizeMentorCopyText(item.body || '');
  const nextSummary = sanitizeMentorCopyText(
    (item.metadataSummary || '')
      .replace(/Fase\s+\d+\s+Rebranding\s*·\s*/gi, 'Pilar Aktivasi obeeAcademy · ')
      .replace(/Studio\s+Praktisi\s+High-Ticket/gi, 'Pendampingan Studio Kreatif Obeecreatives')
  );
  const nextTiktokCaption =
    typeof item.tiktokCaption === 'string'
      ? sanitizeMentorCopyText(item.tiktokCaption)
      : item.tiktokCaption;

  let nextVisualDraft = item.visualDraft;
  let visualDraftChanged = false;
  if (item.visualDraft) {
    let nextCarousel = item.visualDraft.carousel;
    if (item.visualDraft.carousel && Array.isArray(item.visualDraft.carousel.slides)) {
      let slidesChanged = false;
      const cleanSlides = item.visualDraft.carousel.slides.map((s) => {
        const nextKicker = sanitizeMentorCopyText(s.kicker || '');
        const nextHeadline = /gaptek|hp\s+kentang/i.test(s.headline || '')
          ? RESPECTFUL_PHOTO_SETUP_TITLE
          : sanitizeMentorCopyText(s.headline || '');
        const nextSlideBody = sanitizeMentorCopyText(s.body || '');
        const nextPhotoCredit =
          typeof s.photoCredit === 'string'
            ? sanitizeMentorCopyText(s.photoCredit)
            : s.photoCredit;
        if (
          nextKicker !== (s.kicker || '') ||
          nextHeadline !== (s.headline || '') ||
          nextSlideBody !== (s.body || '') ||
          nextPhotoCredit !== s.photoCredit
        ) {
          slidesChanged = true;
        }
        return {
          ...s,
          kicker: nextKicker,
          headline: nextHeadline,
          body: nextSlideBody,
          ...(typeof nextPhotoCredit === 'string' ? { photoCredit: nextPhotoCredit } : {}),
        };
      });
      if (slidesChanged) {
        visualDraftChanged = true;
        nextCarousel = {
          ...item.visualDraft.carousel,
          slides: cleanSlides,
        };
      }
    }

    let nextSingle = item.visualDraft.single;
    if (item.visualDraft.single) {
      const cleanBadge = sanitizeMentorCopyText(item.visualDraft.single.badgeText || '');
      const cleanHeadline = /gaptek|hp\s+kentang/i.test(item.visualDraft.single.headline || '')
        ? RESPECTFUL_PHOTO_SETUP_TITLE
        : sanitizeMentorCopyText(item.visualDraft.single.headline || '');
      const cleanSubcopy = sanitizeMentorCopyText(item.visualDraft.single.subcopy || '');
      const cleanCta = sanitizeMentorCopyText(item.visualDraft.single.ctaText || '');
      if (
        cleanBadge !== (item.visualDraft.single.badgeText || '') ||
        cleanHeadline !== (item.visualDraft.single.headline || '') ||
        cleanSubcopy !== (item.visualDraft.single.subcopy || '') ||
        cleanCta !== (item.visualDraft.single.ctaText || '')
      ) {
        visualDraftChanged = true;
        nextSingle = {
          ...item.visualDraft.single,
          badgeText: cleanBadge,
          headline: cleanHeadline,
          subcopy: cleanSubcopy,
          ctaText: cleanCta,
        };
      }
    }

    if (visualDraftChanged) {
      nextVisualDraft = {
        ...item.visualDraft,
        ...(nextSingle ? { single: nextSingle } : {}),
        ...(nextCarousel ? { carousel: nextCarousel } : {}),
      };
    }
  }

  const changed =
    nextTitle !== item.title ||
    nextBody !== (item.body || '') ||
    nextSummary !== (item.metadataSummary || '') ||
    nextTiktokCaption !== item.tiktokCaption ||
    visualDraftChanged;

  if (!changed) {
    return { updated: item, changed: false };
  }

  return {
    changed: true,
    updated: {
      ...item,
      title: nextTitle,
      body: nextBody,
      metadataSummary: nextSummary,
      tiktokCaption: nextTiktokCaption,
      visualDraft: nextVisualDraft,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function buildObeeAcademyRebrandLaunchQueue(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[0],
      brandName: 'obeeAcademy',
      title: 'BEDAH KARYA #1 · Cuma Pakai HP Biasa Tanpa Tim Desain? Ini Setup Foto Produk yang Layak Jual',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · Before–After)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:30',
      leadCtaKeyword: 'FOTO',
      metadataSummary:
        'Pilar Bedah Kasus Before–After (35%) · Setup foto produk praktis memakai HP biasa & cahaya jendela ala mentor obeeAcademy',
      body: [
        '[HOOK] Produk yang sama, harga bisa terasa 2x lebih mahal cuma karena ubah 3 hal sederhana dengan HP biasa ini.',
        '',
        'SLIDE 1 (COVER BEFORE vs AFTER): Cuma pakai HP biasa tanpa tim desain khusus? Bandingkan foto produk dengan lampu atas kuning vs hasil pencahayaan jendela samping yang bersih.',
        '',
        'SLIDE 2 (PERUBAHAN #1 — ARAH CAHAYA): Matikan lampu ruangan yang bikin bayangan keras di bawah produk. Geser meja ke samping jendela (side lighting) + pakai kertas HVS/styrofoam putih di sisi berlawanan sebagai reflektor sederhana.',
        '',
        'SLIDE 3 (PERUBAHAN #2 — SUDUT & SKALA): Hindari sudut nanggung dari atas. Gunakan angle 45° atau sejajar mata (eye-level) agar bentuk kemasan & tekstur produk terlihat tegas dan proporsional.',
        '',
        'SLIDE 4 (PERUBAHAN #3 — BERSIHKAN DISTRAKSI): Singkirkan properti berlebihan yang tidak nyambung dengan produk. Sisakan ruang napas (negative space) supaya mata calon pembeli langsung fokus ke produk dalam 2 detik.',
        '',
        'SLIDE 5 (CTA): Tidak perlu kamera mahal dulu untuk mulai naik kelas—yang penting paham arah cahaya & komposisinya. Komen "FOTO" kalau mau dapat checklist setup foto produk HP dari modul obeeAcademy!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (60% Warm Cream #FFF7EC + sekunder #F5EBDC + teks Deep Navy #1F3A5F + aksen Oranye #F28C28). Gunakan gaya Bold Split dengan label "BEFORE" abu-abu gelap dan "AFTER" Oranye #F28C28. Watermark: @obeeacademy.',
        'HASHTAGS: #obeeAcademy #FotoProdukHP #BedahFotoProduk #TipsFotoProduk #UMKMNaikKelas #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[1],
      brandName: 'obeeAcademy',
      title: 'DEMO KELAS #2 · Bukan Seminar Ngantuk: Demo Live Scan QR di obeeAcademy',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Reels (30 Detik · Demo Aplikasi)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:30',
      leadCtaKeyword: 'WORKSHOP',
      metadataSummary:
        'Pilar Platform Interaktif (25%) · Pembeda utama obeeacademy.vercel.app untuk peserta B2C & panitia Program In-House Instansi',
      body: [
        '[HOOK 0–3 DETIK] "Pernah ikut pelatihan UMKM tapi pulang cuma bawa 20 foto layar proyektor dan lupa dipraktikkan?"',
        '',
        '[BODY 4–24 DETIK — SCREEN RECORDING + SHOT HP NYATA]:',
        '1) (Shot scan QR): Di kelas obeeAcademy, peserta cukup scan QR ini sekali di awal sesi.',
        '2) (Shot HP sinkron real-time): Slide materi langsung muncul rapi di HP masing-masing—saat mentor geser slide, layar peserta ikut berpindah otomatis.',
        '3) (Shot lembar kerja & polling): Peserta tidak cuma duduk dengar teori, tapi langsung mengisi lembar kerja audit bio, caption, skrip WA, hingga hitung HPP dan ikut polling live.',
        '4) (Shot bedah karya): Hasil karya peserta langsung ditampilkan dan dibedah di layar utama—sehingga panitia instansi maupun peserta pulang membawa output nyata.',
        '',
        '[CTA 25–30 DETIK]:',
        'Mau rasakan kelas publiknya atau butuh format Program In-House & Pembinaan Instansi seperti ini untuk komunitas, kampus, dinas, atau CSR? Komen "WORKSHOP" atau cek obeeacademy.vercel.app.',
        '',
        'VISUAL DIRECTION: Rasio 9:16 dengan palet resmi obeeAcademy (#FFF7EC, #1F3A5F, #F28C28). Tunjukkan UI asli obeeacademy.vercel.app dengan jelas agar terasa kredibel untuk panitia instansi/B2B. Watermark: @obeeacademy.',
        'HASHTAGS: #obeeAcademy #WorkshopInteraktif #PelatihanUMKM #InHouseTraining #CSRUMKM #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[2],
      brandName: 'obeeAcademy',
      title: 'FRAMEWORK #3 · Rumus Cek Cepat 1 Halaman: Produkmu Benar Untung atau Cuma Ramai?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · Framework Saveable)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(7),
      scheduledTime: '19:30',
      leadCtaKeyword: 'HPP',
      metadataSummary:
        'Pilar Framework 1 Halaman (20%) · Modul Omzet & Laporan Keuangan Praktis 1 Halaman Seri PartnerUp obeeAcademy',
      body: [
        '[HOOK] Banyak UMKM merasa orderan ramai setiap hari, tapi akhir bulan uangnya entah ke mana. Cek pakai 3 kotak ini.',
        '',
        'SLIDE 1 (COVER): Ramai orderan belum tentu untung. Ini 3 kotak cek cepat dari modul Laporan Keuangan Praktis 1 Halaman obeeAcademy.',
        '',
        'SLIDE 2 (KOTAK 1 — PISAH KAS WAJIB): Jangan pernah campur rekening belanja dapur/pribadi dengan kas jualan. Gaji dirimu sendiri dengan nominal tetap agar uang usaha tidak bocor halus setiap hari.',
        '',
        'SLIDE 3 (KOTAK 2 — HITUNG HPP JUJUR): Masukkan SEMUA biaya per produk: bahan baku, kemasan, stiker, gas/listrik, hingga biaya admin marketplace/ongkir subsidi. Jangan cuma hitung bahan mentahnya saja.',
        '',
        'SLIDE 4 (KOTAK 3 — TARGET BEP HARIAN): Rumus cepat: Biaya Tetap Bulanan ÷ Laba Kotor per Produk ÷ 25 Hari Kerja = Minimal pcs yang wajib laku tiap hari supaya impas sebelum masuk fase untung bersih.',
        '',
        'SLIDE 5 (CTA): Visual rapi mendatangkan pembeli, tapi hitungan margin yang jujur menjaga usahamu tetap hidup. Simpan postingan ini buat cek ulang akhir pekan, atau komen "HPP" untuk info kelas seri PartnerUp!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (#FFF7EC latar utama, #F5EBDC blok sekunder, #1F3A5F teks utama, #F28C28 & #1A7A62 sorotan angka). Gaya layout Bold Split yang rapi dan mudah di-Save. Watermark: @obeeacademy.',
        'HASHTAGS: #obeeAcademy #KeuanganUMKM #HitungHPP #PartnerUpUMKM #BisnisUMKM #UMKMNaikKelas',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[3],
      brandName: 'obeeAcademy',
      title: 'OPEN CALL #4 · Buka Slot Bedah Gratis 3 Akun & Produk UMKM!',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 3 Slide Interaktif)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:30',
      leadCtaKeyword: 'AUDIT',
      metadataSummary:
        'Pilar Bedah Kasus & Aktivasi Komunitas · Mengumpulkan kasus nyata UMKM untuk sesi bedah karya obeeAcademy',
      body: [
        '[HOOK] Mau foto produk, bio Instagram, atau cara balas chat WA jualanmu kami bedah GRATIS minggu depan?',
        '',
        'SLIDE 1 (COVER): OPEN CALL BEDAH UMKM GRATIS (Slot Terbatas 3 Usaha) — Dipilih langsung oleh tim mentor praktisi obeeAcademy.',
        '',
        'SLIDE 2 (APA YANG AKAN KAMI BEDAH?): (1) Tampilan 3 detik pertama profil & bio IG, (2) Evaluasi pencahayaan & komposisi foto produk, (3) Saran Value Proposition & perbaikan skrip balas chat WA biar tidak ditawar murah.',
        '',
        'SLIDE 3 (CARA DAFTAR — 10 DETIK): Tulis di kolom komentar dengan format: Nama Usaha + Produk Utama + Tantangan Terbesar saat ini + ketik kata "AUDIT". 3 usaha terpilih akan kami bedah lengkap dengan contoh perbaikannya!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (60% Warm Cream #FFF7EC + tipografi tegas Deep Navy #1F3A5F + tombol badge "SLOT 3 UMKM · GRATIS" warna Oranye #F28C28). Watermark: @obeeacademy.',
        'HASHTAGS: #obeeAcademy #AuditUMKM #BedahAkunUMKM #UMKMNaikKelas #BrandingUMKM #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[4],
      brandName: 'obeeAcademy',
      title: 'PROGRAM #5 · 3 Cara Belajar & Berkolaborasi Bersama obeeAcademy Tahun Ini',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 5 Slide Program)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(12),
      scheduledTime: '19:30',
      leadCtaKeyword: 'MITRA',
      metadataSummary:
        'Pilar Program & Kolaborasi (10%) · 3 Jalur Program obeeAcademy: Kelas Publik, Program In-House Instansi, & Pendampingan Studio Kreatif Obeecreatives',
      body: [
        '[HOOK] Butuh belajar mandiri bareng mentor, cari program pembinaan interaktif untuk instansi, atau butuh pendampingan studio untuk implementasi terima beres? Ini 3 jalurnya.',
        '',
        'SLIDE 1 (COVER): 3 Cara Belajar & Berkolaborasi Bersama obeeAcademy — Dari Kelas Praktik UMKM sampai Pendampingan Studio Kreatif.',
        '',
        'SLIDE 2 (JALUR 1 · KELAS PUBLIK & COHORT UMKM · B2C): Belajar langsung praktik Foto Produk HP, Strobist, Kemasan, Sistem Konten 30 Hari, Closing WA, hingga Laporan Keuangan 1 Halaman (Start Rp149K–Rp499K).',
        '',
        'SLIDE 3 (JALUR 2 · PROGRAM IN-HOUSE & PEMBINAAN INSTANSI): Program Half-Day, Full-Day Bootcamp, hingga Inkubasi 6 Sesi Seri PartnerUp untuk Dinas UMKM, CSR Bank/BUMN, Komunitas (Gekrafs/TDA/HIPMI), dan Kampus — lengkap dengan platform interaktif QR & laporan output lembar kerja.',
        '',
        'SLIDE 4 (JALUR 3 · PENDAMPINGAN IMPLEMENTASI & STUDIO KREATIF OBEECREATIVES): Untuk brand yang ingin dibantu eksekusi langsung oleh tim praktisi: Brand & Content System Blueprint, Commercial Photo Direction, & Creative Retainer (kuota pendampingan intensif maks. 3–4 klien aktif).',
        '',
        'SLIDE 5 (CTA): Mau lihat jadwal kelas terdekat komen "KELAS" · Untuk permintaan proposal / company profile Program In-House Instansi komen "MITRA" atau klik obeeacademy.vercel.app di bio.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (#FFF7EC latar utama, #F5EBDC kartu jalur, #1F3A5F teks tegas, #F28C28 badge CTA). Tampilkan logo monogram obeeAcademy dan watermark @obeeacademy di sudut setiap slide.',
        'HASHTAGS: #obeeAcademy #Obeecreatives #WorkshopUMKM #KelasUMKM #ProgramInHouse #PembinaanUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyStarterCarousels(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: OBEE_ACADEMY_STARTER_QUEUE_IDS[0],
      brandName: 'obeeAcademy',
      title: 'PIN #1 · Kenapa UMKM Capek Ngonten Tiap Hari, Tapi Chat WA Tetap Sepi?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KELAS',
      metadataSummary:
        'Pilar Manifesto & Edukasi · Pin Profil #1 · Positioning @obeeacademy (Visual + Value Proposition + Closing & HPP)',
      body: [
        '[HOOK] Kenapa banyak UMKM capek ngonten tiap hari, tapi chat WA tetap sepi pembeli?',
        '',
        'Sering kali masalahnya bukan produkmu kurang enak atau kurang bagus—melainkan 3 titik kebocoran ini yang diam-diam bikin calon pembeli cuma scroll lewat.',
        '',
        '1. Visual 3 Detik Pertama Bikin Ragu: Foto produk gelap, kemasan tidak terbaca, dan bio profil membingungkan membuat pembeli langsung membandingkan harga termurah sebelum sempat percaya.',
        '',
        '2. Jualan Seperti Katalog Harga Polos: Cuma memajang foto + harga tanpa menjelaskan alasan kenapa pembeli harus memilih produkmu dibanding toko sebelah (Value Proposition).',
        '',
        '3. Tidak Punya Sistem Closing & Hitungan Margin: Saat pembeli tanya "Kok lebih mahal dari sebelah?", balasan chat langsung mentok—dan pemilik usaha belum tahu batas aman diskon/bundling karena HPP belum rapi.',
        '',
        'Kenalkan obeeAcademy: Akademi praktik & studio visual tempat UMKM belajar Foto Produk, Branding & Kemasan, Sistem Konten, Closing WA, sampai Laporan Keuangan 1 Halaman—langsung praktik, bukan sekadar teori seminar.',
        '',
        '[CTA] Simpan checklist ini buat audit usahamu malam ini, atau komen "KELAS" untuk lihat jadwal workshop praktik terdekat di obeeacademy.vercel.app.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (#FFF7EC Warm Cream, #F5EBDC sekunder, #1F3A5F Deep Navy untuk teks tegas, #F28C28 Warm Orange untuk aksen CTA). Gaya Bold Split dengan watermark @obeeacademy.',
        'HASHTAGS: #obeeAcademy #Obeecreatives #UMKMNaikKelas #BelajarBisnisUMKM #FotoProdukUMKM #StrategiKontenUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_STARTER_QUEUE_IDS[1],
      brandName: 'obeeAcademy',
      title: 'PIN #2 · Bedah Nyata UMKM: 3 Perbaikan Kecil yang Bikin Pembeli Berhenti Nawar Murah',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(4),
      scheduledTime: '19:30',
      leadCtaKeyword: 'AUDIT',
      metadataSummary:
        'Pilar Bedah Kasus Before–After (35%) · Pin Profil #2 · Bukti pendekatan praktisi obeeAcademy untuk magnet Save & DM Audit',
      body: [
        '[HOOK] Pembeli selalu bilang "Di sebelah lebih murah Kak"? Coba cek 3 perbaikan kecil ini dulu sebelum ikut banting harga.',
        '',
        'Harga murah itu paling gampang ditiru kompetitor dan pelan-pelan menghabiskan margin. Dari bedah kasus UMKM di kelas obeeAcademy (seperti studi kasus Garvinoes Watch Co. & Cuka Apel Albariqi), 3 titik ini yang paling cepat menaikkan rasa percaya pembeli.',
        '',
        'Perbaikan 1 — Foto Produk HP yang Terang & Jelas Skala: Ganti foto remang dengan pencahayaan jendela samping + 1 foto close-up tekstur produk. Pembeli tidak lagi menebak-nebak kualitas barangmu.',
        '',
        'Perbaikan 2 — Rombak Bio & Kemasan Jadi Bukti Kepercayaan: Tampilkan info penting dalam 3 detik pertama (unggulan rasa/bahan, izin PIRT/Halal bila ada, cara order, dan garansi kemasan aman).',
        '',
        'Perbaikan 3 — Ganti Balasan Harga Polos Jadi Rekomendasi Paket: Jangan cuma balas "Rp25.000 ready Kak". Sambut kebutuhannya, jelaskan keunggulan bahan/segelnya, lalu arahkan ke paket trial atau paket bundling hemat ongkir.',
        '',
        'Hasilnya? Kamu tidak perlu perang harga—karena pembeli melihat nilai (value) yang jelas, bukan cuma angka rupiah di katalog.',
        '',
        '[CTA] Punya foto produk, bio IG, atau balasan chat WA yang mau ikut kami bedah di konten berikutnya? Komen "AUDIT" di bawah!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (#FFF7EC latar utama, #F5EBDC blok sekunder, #1F3A5F teks utama, #F28C28 aksen solusi). Layout Bold Split dengan watermark @obeeacademy.',
        'HASHTAGS: #obeeAcademy #BedahUMKM #TipsClosingWA #FotoProdukHP #BrandingUMKM #AntiPerangHarga',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_STARTER_QUEUE_IDS[2],
      brandName: 'obeeAcademy',
      title: 'PIN #3 · Bukan Seminar Ngantuk: Intip Cara Kerja Workshop Interaktif obeeAcademy',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(6),
      scheduledTime: '19:30',
      leadCtaKeyword: 'WORKSHOP',
      metadataSummary:
        'Pilar Cuplikan Platform & Program In-House (25%) · Pin Profil #3 · Keunggulan obeeacademy.vercel.app untuk peserta publik & panitia instansi',
      body: [
        '[HOOK] Pernah ikut pelatihan UMKM tapi pulang cuma bawa foto layar proyektor dan lupa dipraktikkan?',
        '',
        'Itu alasan kami membangun obeeAcademy (obeeacademy.vercel.app)—platform kelas & workshop interaktif dari praktisi studio Obeecreatives agar setiap peserta pulang membawa hasil nyata.',
        '',
        '1. Slide Real-Time Langsung di HP Peserta: Cukup scan QR di awal kelas. Materi otomatis sinkron di layar HP tanpa perlu buru-buru memotret proyektor dari kursi belakang.',
        '',
        '2. Lembar Kerja Praktik & Polling Live: Peserta langsung merombak bio toko, menyusun caption, menghitung HPP/BEP harian, dan menjawab studi kasus bersama di dalam kelas.',
        '',
        '3. Bedah Karya Langsung di Layar Utama: Foto produk, kemasan, dan penawaran peserta dibedah langsung oleh mentor praktisi—bukan teori umum yang jauh dari realita lapangan.',
        '',
        'Tersedia 3 Jalur Program: (1) Kelas Publik & Cohort UMKM, (2) Program In-House & Pembinaan Instansi (Dinas UMKM, CSR Bank/BUMN, Kampus, Komunitas), serta (3) Pendampingan Implementasi & Studio Kreatif Obeecreatives bagi brand yang butuh eksekusi langsung.',
        '',
        '[CTA] Mau ikut kelas publik atau mengundang tim obeeAcademy untuk Program In-House instansi/komunitasmu? Komen "WORKSHOP" atau klik link di bio (obeeacademy.vercel.app).',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Palet B2C Kontras Tinggi (#FFF7EC latar utama, #F5EBDC kartu fitur, #1F3A5F teks tegas, #F28C28 aksen CTA) dengan foto suasana workshop/mengajar asli atau screenshot antarmuka obeeacademy.vercel.app. Watermark: @obeeacademy.',
        'HASHTAGS: #obeeAcademy #WorkshopUMKM #PelatihanUMKM #InHouseTraining #Obeecreatives #DigitalMarketingUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
