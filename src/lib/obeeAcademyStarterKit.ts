import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

export const OBEE_ACADEMY_BRAND_ID = 'brand_obeeacademy';
export const OBEE_ACADEMY_STARTER_QUEUE_IDS = [
  'queue_obee_pin_01',
  'queue_obee_pin_02',
  'queue_obee_pin_03',
] as const;

export const OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG =
  'ATURAN PORSI WARNA (OPSI A · B2C VS B2B)';

export const OBEE_ACADEMY_VISUAL_GUIDELINES = [
  'Palet resmi obeeAcademy: Deep Navy #1F3A5F (kredibilitas akademi & B2B), Warm Cream #FFF7EC (hangat & ramah UMKM), Warm Orange #F28C28 (aksi praktik & highlight solusi), dan aksen sekunder Fresh Teal #1A7A62 (angka, metrik & validasi).',
  `${OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG}: (1) Konten IG B2C & Bedah Karya: 60% Warm Cream + Foto Nyata Besar, 25% Deep Navy untuk tipografi/bingkai, 15% Oranye untuk sorotan solusi & CTA. (2) Proposal, Pitch Deck & Framework B2B Instansi: 55% Deep Navy, 35% Warm Cream, 10% Oranye & Teal untuk KPI.`,
  '3 STANDAR FOTOGRAFI AUTENTIK (50% Identitas Visual): (1) Before–After Nyata foto produk HP vs pencahayaan/komposisi terarah, (2) Behind-the-Lens tangan praktisi mengatur lampu/properti/kemasan, (3) Suasana Live Class peserta scan QR & bedah karya nyata. Hindari stok foto generik kaku.',
  'Tipografi: Modern Sans (Outfit / Plus Jakarta Sans) yang tegas dan mudah dibaca di layar HP, dipadukan gaya label monospace untuk nomor modul, checklist, dan kode HEX. Gunakan monogram resmi obeeAcademy dan watermark "@obeeacademy · by Obeecreatives".',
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
    // Top-left bracket
    ctx.beginPath();
    ctx.moveTo(114, 128);
    ctx.lineTo(114, 102);
    ctx.lineTo(140, 102);
    ctx.stroke();
    // Bottom-right bracket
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
      'Akademi Praktik & Studio Visual UMKM (Model Hybrid · by Obeecreatives · Kelas Publik, In-House Workshop B2B & Creative Direction)',
    productDetails: [
      'MODEL BISNIS HYBRID — AKADEMI DI DEPAN, STUDIO PRAKTISI DI BELAKANG (obeeacademy.vercel.app):',
      '',
      'TANGGA 1 · KELAS PUBLIK & COHORT PRAKTIK (B2C · Rp149K–Rp499K / Paket Bootcamp Rp999K):',
      '• Jalur Visual & Konten: Belajar Foto Produk Dasar dengan Smartphone (Rp199K), Strobist Advanced Product Lighting Mastery, Pentingnya Desain Kemasan & Visual Identity Brand (Rp399K), Sistem Konten 30 Hari Anti-Capek + AI (Rp349K).',
      '• Jalur Omzet & Bisnis (Seri PartnerUp): Kenapa Pembeli Harus Pilih Kamu? (Value Proposition UMKM), Cara Menulis Caption & Foto Produk yang Bikin Pembeli Langsung Chat, Branding–Marketing–Selling UMKM (Closing Chat WA & Keberatan Harga), serta Laporan Keuangan Praktis UMKM 1 Halaman (Pisah Kas, Hitung HPP, Laba Rugi & Target BEP Harian).',
      '',
      'TANGGA 2 · IN-HOUSE & INSTITUTIONAL WORKSHOP (B2B · Mesin Profit Utama · Rp5 Jt–Rp50 Jt+):',
      '• Half-Day Interactive Workshop (3–4 Jam · Rp5–10 Jt) & Full-Day Bootcamp + Bedah Karya Peserta (Rp12–20 Jt).',
      '• Program Inkubasi & Pendampingan Terukur 6 Sesi Seri PartnerUp (Rp25–50 Jt+) untuk Dinas Koperasi/UMKM, CSR Bank/BUMN, Komunitas (Gekrafs/HIPMI/TDA), Kampus, Inkubator Bisnis, & Tim Franchise.',
      '',
      'TANGGA 3 · STUDIO PRAKTISI OBEECREATIVES (High-Ticket Done-For-You · Tanpa Perang Harga):',
      '• Brand & Content System Blueprint (Start Rp3,5 Jt): Audit brand, Value Proposition, 5 Content Pillars, & sistem template visual.',
      '• Commercial Photo Direction & Visual Rebrand (Start Rp5–10 Jt+): Arah visual fotografi komersial, kemasan, & identitas merek.',
      '• Retainer Creative Direction & Sistem Konten (Start Rp5 Jt+/bulan · Kuota eksklusif maks. 3–4 klien aktif).',
      '',
      '5 PILAR KONTEN HYBRID @obeeacademy:',
      '1) Bedah Kasus Nyata Before–After (35%): Foto produk HP, bio & kemasan UMKM, balasan chat WA, dan kebocoran HPP.',
      '2) Cuplikan Live Workshop & Aplikasi obeeAcademy (25%): Slide live di HP via QR, polling real-time, papan tulis kolaboratif, & bedah karya.',
      '3) Framework Praktis 1 Halaman (20%): Checklist kemasan, rumus Grid 3x3, 5 Content Pillars, rumus HPP & BEP harian.',
      '4) Cerita Praktisi / Founder POV (10%): Pengalaman nyata memotret produk, rebrand klien, dan mendampingi UMKM.',
      '5) Jadwal Kelas & Undangan Kerja Sama B2B (10%): Pengumuman batch kelas terdekat & slot In-House Workshop.',
      '',
      'SISTEM IDENTITAS VISUAL (OPSI A · ATURAN PORSI WARNA B2C VS B2B):',
      '• Konten IG B2C & Bedah Karya: 60% Warm Cream #FFF7EC + Foto Nyata Besar, 25% Deep Navy #1F3A5F, 15% Warm Orange #F28C28.',
      '• Deck & Proposal B2B Instansi: 55% Deep Navy #1F3A5F, 35% Warm Cream #FFF7EC, 10% Oranye #F28C28 & Fresh Teal #1A7A62.',
      '• 3 Standar Foto Autentik: Before–After Foto Produk, Behind-the-Lens Praktisi, & Live Interactive Class (Scan QR).',
      '',
      'BIO INSTAGRAM RESMI: "obeeAcademy · by Obeecreatives | Akademi Praktik & Studio Visual untuk UMKM Naik Kelas | Foto Produk · Branding & Kemasan · Closing & Keuangan | Workshop Interaktif (Live Slide + Lembar Kerja + Bedah Karya) | Link: obeeacademy.vercel.app".',
    ].join('\n'),
    usp: 'Belajar Visual, Branding & Jualan UMKM Langsung Praktik — Bukan Sekadar Teori Seminar. Didukung platform interaktif obeeAcademy (slide live di HP via QR, lembar kerja praktik, polling real-time, papan tulis kolaboratif & bedah karya langsung) dan diajarkan oleh praktisi fotografi, desain & brand aktif dari Obeecreatives.',
    targetAudience: {
      demographics:
        '1) B2C: Pemilik UMKM naik kelas (F&B, kriya, fashion, skincare, jasa), founder brand lokal, dan tim konten internal usia 23–45 tahun di seluruh Indonesia. 2) B2B: Pengambil keputusan program pelatihan UMKM di Dinas/Pemerintah Daerah, divisi CSR Bank/BUMN, pengurus komunitas kreatif (Gekrafs, TDA, HIPMI), kampus, dan inkubator bisnis.',
      psychographics:
        'Lelah ikut seminar teori yang habis acara lupa dipraktikkan, lelah perang harga murah melawan kompetitor, ingin sistem visual + jualan + hitungan margin yang langsung bisa diterapkan hari itu juga—atau butuh mitra praktisi terpercaya untuk program pelatihan & rebrand.',
      corePainPoints: [
        'Sudah rajin posting konten tiap hari tapi chat WA sepi karena foto produk kurang meyakinkan, bio tidak jelas, dan tidak punya alasan pembeda (Value Proposition)',
        'Sering terjebak perang harga murah dan bingung menjawab keberatan pembeli ("Di sebelah lebih murah Kak") tanpa merusak margin',
        'Ikut banyak webinar/seminar tapi hanya dengar slide satu arah tanpa lembar kerja, tanpa praktik, dan tanpa bedah karya nyata',
        'Kas usaha masih campur dengan kas pribadi, salah hitung HPP, dan tidak tahu target jualan harian (BEP) agar benar-benar untung',
        'Panitia B2B/Institusi kesulitan mencari vendor pelatihan UMKM yang interaktif, terukur output lembar kerjanya, dan relevan dengan pasar digital saat ini',
      ],
    },
    toneOfVoice: {
      style:
        'Praktisi yang hangat, lugas, terstruktur seperti mentor di ruang kelas interaktif — berbasis bukti nyata & hitungan konkret, tanpa gaya motivator klise atau hard-selling norak',
      doUse: [
        'Kontras tajam Before vs After berbasis contoh nyata UMKM (foto, bio, kemasan, chat WA, hitungan HPP)',
        'Bahasa sederhana yang langsung bisa dipraktikkan hari ini memakai HP atau 1 lembar kerja',
        'Pertanyaan reflektif yang membuat pemilik usaha langsung sadar titik bocornya',
        'CTA interaktif ringan pakai keyword komentar ("KELAS", "AUDIT", "WORKSHOP", "MODUL") atau link obeeacademy.vercel.app',
      ],
      avoidWords: [
        'Cepat kaya dalam 7 hari',
        'Auto viral tanpa usaha',
        'Jasa desain murah meriah',
        'Teori akademik berbelit',
        'Buruan beli sekarang sebelum hangus',
      ],
    },
    competitors: [
      'Platform Video Course Rekaman Satu Arah',
      'Vendor Seminar Motivasi Bisnis Tanpa Praktik',
      'Agensi Jasa Desain Feed Murah & Freelancer Template',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#1F3A5F',
      secondaryColor: '#FFF7EC',
      accentColor: '#F28C28',
      textColor: '#1F3A5F',
      fontStyle: 'modern-sans',
      layoutStyle: 'bold-split',
      logoDataUrl: officialLogo,
      watermarkHandle: '@obeeacademy · by Obeecreatives',
    },
    showcaseProjects: [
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
        clientOrContext: 'Fotografi Komersial · Rebrand Editorial · +210% Saves & +312% Engagement',
        visualHook:
          'Setiap materi kelas lahir dari proyek lapangan nyata — mulai dari rebrand F&B (+210% saves), skincare lokal (DM naik 3x lipat), hingga fotografi strobist komersial.',
      },
    ],
    knowledgeDocs: [
      {
        id: 'doc_obee_hybrid_blueprint_2026',
        fileName: 'Blueprint Hybrid obeeAcademy by Obeecreatives.md',
        docTitle: 'Blueprint Model Bisnis Hybrid obeeAcademy (Akademi Praktisi + Studio Strategis)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'obeeAcademy (by Obeecreatives, obeeacademy.vercel.app) adalah akademi praktik dan studio visual untuk UMKM naik kelas. Menggabungkan pengalaman praktisi fotografi, desain kemasan, dan strategi brand sejak 2021 dengan platform kelas interaktif real-time agar peserta pulang membawa karya nyata, bukan sekadar catatan teori.',
        brandValues: [
          'Practice Over Theory: Setiap sesi wajib menghasilkan output nyata di lembar kerja (foto, bio, caption, skrip WA, atau hitung HPP).',
          'Interactive Experience: Belajar dua arah lewat slide HP real-time, polling live, papan tulis kolaboratif, dan bedah karya langsung.',
          'Practitioner-Led: Materi bersumber dari pengalaman studio nyata (Obeecreatives), sehingga relevan untuk UMKM dan terukur bagi institusi B2B.',
        ],
        taglines: [
          'Belajar Visual, Branding & Jualan UMKM Langsung Praktik — Bukan Sekadar Teori Seminar.',
          'Produk bagus kalah kalau visual & komunikasinya bikin ragu.',
          'Naik kelas tanpa perang harga murah.',
        ],
        keyProductsOrServices: [
          'Kelas Publik & Cohort Praktik (Rp149K–Rp499K / Bootcamp Rp999K)',
          'In-House & Institutional Workshop B2B untuk Dinas, CSR, Komunitas & Kampus (Rp5 Jt–Rp50 Jt+)',
          'Studio Praktisi Done-For-You: Brand Blueprint, Commercial Photo Direction & Creative Retainer (Start Rp3,5 Jt–Rp10 Jt+)',
        ],
        visualAndPhotoGuidelines: OBEE_ACADEMY_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Platform interaktif mandiri: obeeacademy.vercel.app (slide HP real-time, QR, lembar kerja, polling, Q&A, papan tulis kolaboratif)',
          '12+ modul kurikulum siap jalan: Foto Produk HP, Strobist Lighting, Kemasan, Visual Identity, Value Proposition, PartnerUp Sesi 2–6, & Keuangan Praktis UMKM',
          'Didukung rekam jejak praktisi Obeecreatives di 120+ brand sejak 2021 (+210% saves & +312% engagement)',
          'Model Hybrid: Akademi (B2C & B2B Workshop) di depan + Studio High-Ticket di belakang',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

/**
 * Checks whether an existing obeeAcademy BrandBrain needs the Opsi A Visual
 * Identity & Official Logo upgrade (logo badge, by-Obeecreatives handle, and
 * B2C vs B2B color ratio + 3 authentic photography rules).
 */
export function needsObeeAcademyVisualUpgrade(brand: BrandBrain | undefined): boolean {
  if (!brand || brand.id !== OBEE_ACADEMY_BRAND_ID) return false;
  const hasLogo = Boolean(brand.visualIdentity?.logoDataUrl);
  const hasByStudioHandle = Boolean(
    brand.visualIdentity?.watermarkHandle?.toLowerCase().includes('obeecreatives')
  );
  const hasColorRatioRules = Boolean(
    brand.knowledgeDocs?.some((d) =>
      (d.visualAndPhotoGuidelines || '').includes(OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG)
    )
  );
  return !hasLogo || !hasByStudioHandle || !hasColorRatioRules;
}

/**
 * Safely upgrades an existing obeeAcademy BrandBrain with the Opsi A visual
 * identity system & official monogram logo WITHOUT overwriting custom user edits
 * to copy, showcase projects, or custom uploaded logos.
 */
export function applyObeeAcademyVisualUpgrade(existing: BrandBrain): BrandBrain {
  const nowIso = new Date().toISOString();
  const officialLogo = existing.visualIdentity?.logoDataUrl || generateObeeAcademyLogoDataUrl();
  const nextHandle = existing.visualIdentity?.watermarkHandle
    ?.toLowerCase()
    .includes('obeecreatives')
    ? existing.visualIdentity.watermarkHandle
    : '@obeeacademy · by Obeecreatives';

  const existingDocs = existing.knowledgeDocs ?? [];
  const nextDocs =
    existingDocs.length > 0
      ? existingDocs.map((doc, idx) =>
          idx === 0
            ? {
                ...doc,
                visualAndPhotoGuidelines: OBEE_ACADEMY_VISUAL_GUIDELINES,
              }
            : doc
        )
      : buildObeeAcademyBrandBrain().knowledgeDocs;

  return {
    ...existing,
    visualIdentity: {
      primaryColor: existing.visualIdentity?.primaryColor || '#1F3A5F',
      secondaryColor: existing.visualIdentity?.secondaryColor || '#FFF7EC',
      accentColor: existing.visualIdentity?.accentColor || '#F28C28',
      textColor: existing.visualIdentity?.textColor || '#1F3A5F',
      fontStyle: existing.visualIdentity?.fontStyle || 'modern-sans',
      layoutStyle: existing.visualIdentity?.layoutStyle || 'bold-split',
      logoDataUrl: officialLogo,
      watermarkHandle: nextHandle,
    },
    knowledgeDocs: nextDocs,
    updatedAt: nowIso,
  };
}

export const OBEE_ACADEMY_REBRAND_QUEUE_IDS = [
  'queue_obee_rebrand_01',
  'queue_obee_rebrand_02',
  'queue_obee_rebrand_03',
  'queue_obee_rebrand_04',
  'queue_obee_rebrand_05',
  'queue_obee_rebrand_06',
  'queue_obee_rebrand_07',
] as const;

export function buildObeeAcademyRebrandLaunchQueue(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[0],
      brandName: 'obeeAcademy',
      title: 'REBRAND #1 (Hari 1) · Kenapa FeedKreatif Berubah Menjadi obeeAcademy?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 6 Slide)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KELAS',
      metadataSummary:
        'Fase 1 Rebranding · Transisi & Alasan Evolusi · Menjelaskan evolusi FeedKreatif → obeeAcademy (Akademi Praktik + Studio Visual UMKM)',
      body: [
        '[HOOK] Feed rapi saja ternyata belum cukup bikin jualan UMKM laris. Itu alasan kami berevolusi.',
        '',
        'SLIDE 1 (COVER): Kenapa @feedkreatif kini berevolusi menjadi obeeAcademy (by Obeecreatives)? Bukan sekadar ganti nama—tapi memperluas solusi untuk UMKM.',
        '',
        'SLIDE 2 (PELAJARAN LAPANGAN): Sejak 2021 mendampingi 120+ brand & UMKM, kami melihat satu pola yang sama: banyak akun punya feed lumayan rapi, tapi chat WA tetap sepi pembeli.',
        '',
        'SLIDE 3 (AKAR MASALAHNYA): Ternyata masalahnya bukan cuma desain template. Pembeli ragu karena foto produk kurang meyakinkan, kemasan tidak jelas, tidak ada Value Proposition pembeda, dan balasan chat WA masih sebatas daftar harga.',
        '',
        'SLIDE 4 (EVOLUSI SOLUSI): Karena itu kami tidak berhenti di jasa rapikan feed. Kami membangun obeeAcademy—akademi praktik & studio visual tempat pemilik UMKM membenahi Visual, Branding, Closing WA, sampai Hitungan HPP secara utuh.',
        '',
        'SLIDE 5 (APA YANG BERUBAH DI AKUN INI?): Mulai minggu ini, akun ini akan penuh dengan: (1) Bedah Nyata Before–After UMKM, (2) Cuplikan Workshop Interaktif via QR, (3) Framework 1 Halaman siap pakai, dan (4) Jadwal Kelas Publik & Workshop Instansi.',
        '',
        'SLIDE 6 (CTA): Selamat datang di rumah belajar baru kita. Menurutmu, bagian mana yang paling sering bikin jualan seret sekarang: Foto Produk, Caption, atau Closing WA? Tulis di komentar ya!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Aturan Porsi Warna Opsi A B2C (60% Warm Cream #FFF7EC + 25% Deep Navy #1F3A5F + 15% Warm Orange #F28C28). Slide 1 tampilkan monogram resmi obeeAcademy dengan aksen garis oranye tegas; Slide 2–5 gunakan layout Editorial / Split Atas yang lapang dan mudah dibaca di HP.',
        'HASHTAGS: #obeeAcademy #Obeecreatives #RebrandingUMKM #UMKMNaikKelas #BelajarBisnisUMKM #StrategiVisualUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[1],
      brandName: 'obeeAcademy',
      title: 'REBRAND #2 (Hari 2) · Wajah di Balik obeeAcademy: Kenalan Ulang Yuk!',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Reels (30–45 Detik · Talking Head)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KELAS',
      metadataSummary:
        'Fase 1 Rebranding · Founder POV & Trust Builder · Video perkenalan praktisi di balik Obeecreatives & obeeAcademy (bisa repost ke TikTok)',
      body: [
        '[HOOK 0–3 DETIK] "Kalau kamu kenal akun ini sebelumnya sebagai FeedKreatif, kenalan ulang yuk—ini alasan kami membangun akademi praktik sendiri."',
        '',
        '[BODY 4–25 DETIK — TALKING HEAD + B-ROLL]:',
        'Halo, saya [Nama Anda] dari Obeecreatives. Selama beberapa tahun terakhir memotret produk dan membenahi visual 120+ brand, saya sering sedih melihat UMKM yang produknya sebenarnya enak dan bagus—tapi kalah cuma karena foto produknya gelap dan bingung menjelaskan keunggulannya.',
        '',
        '(B-Roll: Tangan mengatur produk di dekat cahaya jendela / layar laptop obeeacademy.vercel.app / suasana mengajar)',
        '',
        'Di sisi lain, banyak pelatihan bisnis di luar sana cuma jadi seminar teori satu arah—habis acara, pesertanya bingung mulai dari mana. Itu sebabnya kami melahirkan obeeAcademy: akademi praktik & studio visual tempat UMKM belajar Foto Produk HP, Kemasan, Konten, Closing WA, sampai Hitungan HPP dengan langsung praktik.',
        '',
        '[CTA 26–40 DETIK]:',
        'Mulai minggu ini kita akan banyak bedah kasus nyata UMKM langsung di akun ini. Follow dan aktifkan lonceng biar tidak ketinggalan sesi bedah karya pertama kita ya!',
        '',
        'VISUAL DIRECTION: Video vertikal 9:16 pencahayaan natural hangat (Warm tone selaras #FFF7EC). Pasang subtitle besar tegas warna Putih/Warm Cream dengan highlight kata kunci Oranye #F28C28 di 3 detik pertama. Bisa langsung tayang di IG Reels + TikTok.',
        'HASHTAGS: #obeeAcademy #Obeecreatives #FounderStory #UMKMIndonesia #BelajarFotoProduk #WorkshopUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[2],
      brandName: 'obeeAcademy',
      title: 'REBRAND #3 (Hari 5) · Bedah Foto Produk Nyata: Cuma Pakai HP + Cahaya Jendela',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · Before–After)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:30',
      leadCtaKeyword: 'FOTO',
      metadataSummary:
        'Fase 2 Rebranding · Pilar Bedah Kasus Before–After (35%) · Membuktikan keahlian visual & fotografi praktisi Obeecreatives',
      body: [
        '[HOOK] Produk yang sama, harga bisa terasa 2x lebih mahal cuma karena ubah 3 hal sederhana di foto HP ini.',
        '',
        'SLIDE 1 (COVER BEFORE vs AFTER): Tampilkan foto produk asli sebelum dibenahi (lampu atas kuning, background ramai) berdampingan dengan hasil setelah dibenahi pakai HP + cahaya jendela samping.',
        '',
        'SLIDE 2 (PERUBAHAN #1 — ARAH CAHAYA): Matikan lampu ruangan yang bikin bayangan keras di bawah produk. Geser meja ke samping jendela (side lighting) + pakai kertas HVS/styrofoam putih di sisi berlawanan sebagai reflektor murah.',
        '',
        'SLIDE 3 (PERUBAHAN #2 — SUDUT & SKALA): Hindari sudut nanggung dari atas. Gunakan angle 45° atau sejajar mata (eye-level) agar bentuk kemasan & tekstur produk terlihat tegas dan proporsional.',
        '',
        'SLIDE 4 (PERUBAHAN #3 — BERSIHKAN DISTRAKSI): Singkirkan properti berlebihan yang tidak nyambung dengan produk. Sisakan ruang napas (negative space) supaya mata calon pembeli langsung fokus ke produk dalam 2 detik.',
        '',
        'SLIDE 5 (CTA): Tidak perlu kamera mahal dulu untuk mulai naik kelas—yang penting paham arah cahaya & komposisinya. Komen "FOTO" kalau mau dapat checklist setup foto produk HP dari modul obeeAcademy!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Aturan Porsi Warna B2C (60% Warm Cream #FFF7EC + Foto Nyata Besar). Gunakan gaya Split Atas / Kartu Berita dengan label "BEFORE" abu-abu gelap dan "AFTER" Oranye #F28C28. Sertakan minimal 1 foto Behind-the-Lens tangan saat menata produk.',
        'HASHTAGS: #obeeAcademy #FotoProdukHP #BedahFotoProduk #TipsFotoProduk #UMKMNaikKelas #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[3],
      brandName: 'obeeAcademy',
      title: 'REBRAND #4 (Hari 7) · Bukan Seminar Ngantuk: Demo Live Scan QR di obeeAcademy',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Reels (30 Detik · Demo Aplikasi)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(7),
      scheduledTime: '19:30',
      leadCtaKeyword: 'WORKSHOP',
      metadataSummary:
        'Fase 2 Rebranding · Pilar Platform Interaktif (25%) · Pembeda utama obeeacademy.vercel.app untuk peserta B2C & panitia B2B Instansi',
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
        'Mau rasakan kelas publiknya atau butuh format workshop interaktif seperti ini untuk komunitas, kampus, dinas, atau program CSR? Komen "WORKSHOP" atau cek obeeacademy.vercel.app.',
        '',
        'VISUAL DIRECTION: Rasio 9:16 dengan palet B2B (dominan Deep Navy #1F3A5F + Warm Cream #FFF7EC + badge Oranye #F28C28). Tunjukkan UI asli obeeacademy.vercel.app dengan jelas agar terasa kredibel untuk panitia instansi/B2B.',
        'HASHTAGS: #obeeAcademy #WorkshopInteraktif #PelatihanUMKM #InHouseTraining #CSRUMKM #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[4],
      brandName: 'obeeAcademy',
      title: 'REBRAND #5 (Hari 9) · Rumus Cek Cepat 1 Halaman: Produkmu Benar Untung atau Cuma Ramai?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · Framework Saveable)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:30',
      leadCtaKeyword: 'HPP',
      metadataSummary:
        'Fase 2 Rebranding · Pilar Framework 1 Halaman (20%) · Memperluas persepsi obeeAcademy ke modul Omzet & Keuangan Praktis PartnerUp',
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
        'SLIDE 5 (CTA): Visual keren mendatangkan pembeli, tapi hitungan margin yang rapi menjaga usahamu tetap hidup. Simpan postingan ini buat cek ulang akhir pekan, atau komen "HPP" untuk info kelas seri PartnerUp!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 gaya Framework Terstruktur (55% Deep Navy #1F3A5F + 35% Warm Cream #FFF7EC + angka rumus disorot Fresh Teal #1A7A62 & Oranye #F28C28). Gunakan layout Grid Kartu 2x2 atau Kartu Berita agar sangat layak di-Save.',
        'HASHTAGS: #obeeAcademy #KeuanganUMKM #HitungHPP #PartnerUpUMKM #BisnisUMKM #UMKMNaikKelas',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[5],
      brandName: 'obeeAcademy',
      title: 'REBRAND #6 (Hari 11) · Open Call: Buka Slot Bedah Gratis 3 Akun UMKM!',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 3 Slide Interaktif)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:30',
      leadCtaKeyword: 'AUDIT',
      metadataSummary:
        'Fase 3 Rebranding · Aktivasi Leads B2C Pertama · Mengumpulkan kasus nyata UMKM untuk konten Bedah Kasus minggu berikutnya',
      body: [
        '[HOOK] Mau foto produk, bio Instagram, atau cara balas chat WA jualanmu kami bedah GRATIS minggu depan?',
        '',
        'SLIDE 1 (COVER): OPEN CALL BEDAH UMKM GRATIS (Slot Terbatas 3 Usaha) — Dipilih langsung oleh tim praktisi obeeAcademy (by Obeecreatives).',
        '',
        'SLIDE 2 (APA YANG AKAN KAMI BEDAH?): (1) Tampilan 3 detik pertama profil & bio IG, (2) Evaluasi pencahayaan & komposisi foto produk, (3) Saran Value Proposition & perbaikan skrip balas chat WA biar tidak ditawar murah.',
        '',
        'SLIDE 3 (CARA DAFTAR — 10 DETIK): Tulis di kolom komentar dengan format: Nama Usaha + Produk Utama + Tantangan Terbesar saat ini + ketik kata "AUDIT". 3 usaha terpilih akan kami bedah lengkap dengan contoh perbaikannya!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Aturan Porsi Warna B2C (60% Warm Cream #FFF7EC + tipografi tegas Deep Navy #1F3A5F + tombol badge "SLOT 3 UMKM · GRATIS" warna Oranye #F28C28). Bersih, kontras tinggi, langsung mengundang komentar.',
        'HASHTAGS: #obeeAcademy #AuditUMKM #BedahAkunUMKM #UMKMNaikKelas #BrandingUMKM #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_REBRAND_QUEUE_IDS[6],
      brandName: 'obeeAcademy',
      title: 'REBRAND #7 (Hari 14) · 3 Cara Belajar & Berkolaborasi Bersama obeeAcademy Tahun Ini',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 5 Slide Offer Hybrid)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(14),
      scheduledTime: '19:30',
      leadCtaKeyword: 'MITRA',
      metadataSummary:
        'Fase 3 Rebranding · Soft Launch 3 Tangga Produk Hybrid (Kelas Publik B2C, In-House Workshop B2B & Studio Praktisi High-Ticket)',
      body: [
        '[HOOK] Butuh belajar mandiri bareng mentor, cari vendor workshop interaktif untuk instansi, atau butuh tim studio untuk rebrand terima beres? Ini 3 jalurnya.',
        '',
        'SLIDE 1 (COVER): 3 Cara Belajar & Berkolaborasi Bersama obeeAcademy (by Obeecreatives) — Dari Kelas Praktik UMKM sampai Eksekusi Studio.',
        '',
        'SLIDE 2 (JALUR 1 · KELAS PUBLIK & COHORT UMKM · B2C): Belajar langsung praktik Foto Produk HP, Strobist, Kemasan, Sistem Konten 30 Hari, Closing WA, hingga Laporan Keuangan 1 Halaman (Start Rp149K–Rp499K).',
        '',
        'SLIDE 3 (JALUR 2 · IN-HOUSE & INSTITUTIONAL WORKSHOP · B2B): Program Half-Day, Full-Day Bootcamp, hingga Inkubasi 6 Sesi Seri PartnerUp untuk Dinas UMKM, CSR Bank/BUMN, Komunitas (Gekrafs/TDA/HIPMI), dan Kampus — lengkap dengan platform interaktif QR & laporan output lembar kerja.',
        '',
        'SLIDE 4 (JALUR 3 · STUDIO PRAKTISI OBEECREATIVES · DONE-FOR-YOU): Untuk brand yang tidak sempat mengeksekusi sendiri: Brand & Content System Blueprint, Commercial Photo Direction, & Creative Retainer (kuota eksklusif maks. 3–4 klien aktif).',
        '',
        'SLIDE 5 (CTA): Mau lihat jadwal kelas terdekat komen "KELAS" · Untuk permintaan proposal / company profile kerja sama B2B & instansi komen "MITRA" atau klik obeeacademy.vercel.app di bio.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Aturan Porsi Warna B2B (55% Deep Navy #1F3A5F + 35% Warm Cream #FFF7EC + badge jalur Oranye #F28C28 & Fresh Teal #1A7A62). Tampilkan logo monogram obeeAcademy di sudut setiap slide agar terasa resmi seperti company profile mini.',
        'HASHTAGS: #obeeAcademy #Obeecreatives #WorkshopUMKM #KelasUMKM #KolaborasiB2B #InHouseWorkshop',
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
        'Pilar Manifesto & Edukasi · Pin Profil #1 · Memperkenalkan positioning Hybrid @obeeacademy (Visual + Value Proposition + Closing & HPP)',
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
        'Kenalkan obeeAcademy (by Obeecreatives): Akademi praktik & studio visual tempat UMKM belajar Foto Produk, Branding & Kemasan, Sistem Konten, Closing WA, sampai Laporan Keuangan 1 Halaman—langsung praktik, bukan sekadar teori seminar.',
        '',
        '[CTA] Simpan checklist ini buat audit usahamu malam ini, atau komen "KELAS" untuk lihat jadwal workshop praktik terdekat di obeeacademy.vercel.app.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 gaya modern editorial obeeAcademy. Kombinasikan warna latar selang-seling Navy #1F3A5F, Warm Cream #FFF7EC, dan aksen Oranye #F28C28. Slide 1 gunakan judul kontras tajam, Slide 2–4 pakai poin bernomor bersih, Slide 5 tutup dengan badge obeeAcademy.',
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
        'Harga murah itu paling gampang ditiru kompetitor dan pelan-pelan menghabiskan margin. Dari bedah kasus UMKM di kelas obeeAcademy, 3 titik ini yang paling cepat menaikkan rasa percaya pembeli.',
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
        'VISUAL DIRECTION: Rasio 4:5 gaya Bedah Kasus Before vs After. Slide 1–4 gunakan layout Split Atas / Kartu Berita dengan contoh foto produk HP asli atau ilustrasi perbandingan chat WA. Pakai aksen #F28C28 untuk menyorot kata kunci solusi.',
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
        'Pilar Cuplikan Platform & B2B/B2C Offer (25%) · Pin Profil #3 · Unfair Advantage obeeacademy.vercel.app untuk peserta publik & panitia institusi',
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
        'Tersedia 3 Jalur Program: (1) Kelas Publik & Cohort UMKM, (2) In-House Workshop B2B untuk Dinas, CSR, Komunitas & Kampus, serta (3) Layanan Studio Praktisi (Rebrand & Commercial Photo Direction) bagi brand yang butuh eksekusi terima beres.',
        '',
        '[CTA] Mau ikut kelas publik atau mengundang tim obeeAcademy untuk workshop instansi/komunitasmu? Komen "WORKSHOP" atau klik link di bio (obeeacademy.vercel.app).',
        '',
        'VISUAL DIRECTION: Rasio 4:5 dengan foto suasana workshop/mengajar asli atau screenshot antarmuka obeeacademy.vercel.app. Gunakan layout Bingkai Galeri & Grid Kartu 2x2 di slide fitur agar terlihat modern, kredibel untuk B2C sekaligus meyakinkan untuk panitia B2B/institusi.',
        'HASHTAGS: #obeeAcademy #WorkshopUMKM #PelatihanUMKM #InHouseTraining #Obeecreatives #DigitalMarketingUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
