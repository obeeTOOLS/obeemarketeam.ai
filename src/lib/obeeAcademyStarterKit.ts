import type { BrandBrain, ContentQueueItem, ShowcaseProject } from '../shared/marketingTypes';

export const OBEE_ACADEMY_BRAND_ID = 'brand_obeeacademy';
export const OBEE_ACADEMY_GRID9_QUEUE_IDS = [
  'queue_obee_grid_01',
  'queue_obee_grid_02',
  'queue_obee_grid_03',
  'queue_obee_grid_04',
  'queue_obee_grid_05',
  'queue_obee_grid_06',
  'queue_obee_grid_07',
  'queue_obee_grid_08',
  'queue_obee_grid_09',
] as const;

export const OBEE_ACADEMY_NONFOLLOWER_REELS_IDS = [
  'queue_obee_reels_nf_01_audit_bio',
  'queue_obee_reels_nf_02_foto_hp',
  'queue_obee_reels_nf_03_chat_wa',
] as const;

export const OBEE_ACADEMY_ALGO_SPRINT_IDS = [
  'queue_obee_algo_01_thread_kemasan_3x',
  'queue_obee_algo_02_reels_collab_foto_hp',
  'queue_obee_algo_03_carousel_contrarian_iklan',
  'queue_obee_algo_04_story_interaktif_3frame',
] as const;

export const OBEE_ACADEMY_BEDAH_NYATA_IDS = [
  'queue_obee_bedah_01_carousel_kas_umkm',
  'queue_obee_bedah_02_reels_kemasan_before_after',
] as const;

export const OBEE_ACADEMY_AUDIT_PACK_IDS = [
  'queue_obee_audit_01_before_after_foto_hp',
  'queue_obee_audit_02_live_class_bawa_karya',
  'queue_obee_audit_03_b2b_offer_partnerup',
] as const;

export const OBEE_ACADEMY_AUDIT_PART2_IDS = [
  'queue_obee_audit_04_before_after_kemasan',
  'queue_obee_audit_05_framework_keuangan_1hal',
  'queue_obee_audit_06_reels_praktisi_pov',
] as const;

export const OBEE_ACADEMY_AUDIT_MEDIA_B2B_IDS = [
  'queue_obee_audit_07_bukti_media_b2b_gnfi_wartajatim',
] as const;

export const OBEE_ACADEMY_STARTER_QUEUE_IDS = [
  ...OBEE_ACADEMY_AUDIT_PACK_IDS,
  ...OBEE_ACADEMY_AUDIT_PART2_IDS,
  ...OBEE_ACADEMY_AUDIT_MEDIA_B2B_IDS,
] as const;

export const OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS = [
  'queue_obee_rebrand_01',
  'queue_obee_rebrand_02',
] as const;

export const OBEE_ACADEMY_LEGACY_SUPERSEDED_QUEUE_IDS = [
  'queue_obee_pin_01',
  'queue_obee_pin_02',
  'queue_obee_pin_03',
  'queue_obee_rebrand_03',
  'queue_obee_rebrand_04',
  'queue_obee_rebrand_05',
  'queue_obee_rebrand_06',
  'queue_obee_rebrand_07',
] as const;

export const OBEE_ACADEMY_REBRAND_QUEUE_IDS = [] as const;

export const OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG =
  'ATURAN PORSI WARNA (OPSI A · B2C VS B2B · KONTRAS TINGGI)';

export const OBEE_ACADEMY_OFFICIAL_BIO = [
  'Handle: @obeeacademy | Name: obee Academy | Kelas UMKM | Kategori: Pendidikan',
  '🎓 Akademi Praktik Visual, Branding & Jualan UMKM (by @obeecreatives)',
  '⚡ Belajar Interaktif via HP, Pulang Bawa Karya Nyata',
  '📸 Praktisi 120+ Brand · WA 081335125277',
  '👇 Kelas, Modul & In-House',
  'Link: obeelinkhub.vercel.app/obeeacademy',
].join('\n');

export const OBEE_ACADEMY_TONE_STYLE =
  'Praktisi hangat, lugas & terstruktur seperti mentor kelas — berbasis bukti nyata & hitungan konkret, tanpa gaya motivator klise.';

export const OBEE_ACADEMY_MANDATORY_DO_USE: string[] = [
  'WAJIB patuhi penulisan resmi ekosistem: "obee Academy" (awalan obee huruf kecil + spasi + Academy) dan Master Brand "obeecreatives" (huruf kecil semua & menyatu)',
  'Tampil langsung sebagai obee Academy sejak hari pertama (DILARANG membuat narasi rebrand/evolusi dari FeedKreatif)',
  'Gunakan bahasa mentor yang menghargai pemilik usaha (hindari istilah merendahkan seperti "admin gaptek" atau "HP kentang")',
  'Kontras tajam Before vs After berbasis contoh nyata UMKM (foto, bio, kemasan, chat WA, hitungan HPP)',
  'Bahasa sederhana yang langsung bisa dipraktikkan hari ini memakai HP biasa atau 1 lembar kerja',
  'Pertanyaan reflektif atau pilihan cepat (A/B/C atau 1 kata) untuk memicu komentar & share (DM Send) di algoritma IG',
  'CTA interaktif ringan pakai keyword komentar ("AUDIT", "FOTO", "SKRIP", "KELAS") atau link obeelinkhub.vercel.app/obeeacademy (WA 081335125277)',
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
  {
    id: 'proj_obee_silhouette_crochet',
    projectName: 'Silhouette Crochet (UMKM Naik Kelas — Kota Wisata Batu)',
    clientOrContext:
      'Dampingan Foto Produk, Video Profile & Penguatan Usaha · Pendiri: Desy Pratiwi Putri (Kriya & Fesyen Etnik)',
    visualHook:
      'Dirintis sejak 2016 saat menunggu anak pulang sekolah TK, lalu berani pivot (2019) dari rajutan umum ke aksesori fesyen etnik berbahan sutra/katun lokal, serat agel Bangkalan, batik, & kain ecoprint sak semen daur ulang karya siswa disabilitas SLB Eka Mandiri Batu. Produksi melonjak 50× lipat (10–50 pcs menjadi 2.500 pcs/bulan bersama 8 perajin ibu rumah tangga), bersertifikat HKI (DJKI), lolos kurasi KKI & Women 20, rutin ekspor ke 4 negara (Jepang, Korea Selatan, Australia, AS), dan tampil di catwalk Canberra & Sydney.',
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
    brand.brandName.trim().toLowerCase().includes('obeeacademy')
  );
}

function isObeeAcademyBrandName(name: string | undefined): boolean {
  return (name || '').trim().toLowerCase().includes('obeeacademy');
}

function sanitizeObeePublicCopy(text: string): string {
  return text
    .replace(/@feedkreatif/gi, '@obeeacademy')
    .replace(/#feedkreatif/gi, '#obeeAcademy')
    .replace(/mesin\s+profit\s+utama/gi, 'Program In-House & Pembinaan Instansi')
    .replace(
      /high-ticket\s+done-for-you(\s*[·\-–—]\s*tanpa\s+perang\s+harga)?/gi,
      'Pendampingan Implementasi & Studio Kreatif Obeecreatives'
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
  const hasUpdatedGuidelines = Boolean(
    brand.knowledgeDocs?.some((d) =>
      (d.visualAndPhotoGuidelines || '').includes(OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG)
    )
  );
  // Once upgraded to the current visual system, respect any user-customized colors, fonts, or layout
  const hasCompleteVisualIdentity = Boolean(
    vi?.primaryColor &&
      vi?.secondaryColor &&
      vi?.accentColor &&
      vi?.textColor &&
      vi?.logoDataUrl
  );
  const hasHighContrastB2CPalette = hasUpdatedGuidelines
    ? hasCompleteVisualIdentity
    : vi?.primaryColor?.toUpperCase() === '#FFF7EC' &&
      vi?.secondaryColor?.toUpperCase() === '#F5EBDC' &&
      vi?.accentColor?.toUpperCase() === '#F28C28' &&
      vi?.textColor?.toUpperCase() === '#1F3A5F' &&
      vi?.fontStyle === 'modern-sans' &&
      vi?.layoutStyle === 'bold-split' &&
      vi?.watermarkHandle?.trim() === '@obeeacademy' &&
      Boolean(vi?.logoDataUrl);

  const hasNewBio = brand.productDetails.includes('🎓 Akademi Praktik Visual, Branding & Jualan UMKM');
  const hasSensitiveInternalPhrases =
    /mesin profit utama|high-ticket done-for-you|@feedkreatif/i.test(brand.productDetails) ||
    /feedkreatif/i.test(brand.usp || '') ||
    (brand.knowledgeDocs ?? []).some((d) =>
      /mesin profit utama|high-ticket done-for-you|@feedkreatif|rebrand.*feedkreatif|evolusi.*feedkreatif/i.test(
        `${d.brandStoryAndOverview || ''} ${(d.keyProductsOrServices || []).join(' ')} ${(d.keyFactsAndProofPoints || []).join(' ')}`
      )
    );

  const hasValidToneStyle = hasUpdatedGuidelines
    ? Boolean(brand.toneOfVoice.style.trim()) && !/feedkreatif/i.test(brand.toneOfVoice.style)
    : brand.toneOfVoice.style.trim() === OBEE_ACADEMY_TONE_STYLE;
  const hasAntiRebrandRule = brand.toneOfVoice.doUse.some((rule) =>
    /dilarang membuat narasi rebrand/i.test(rule)
  );
  const hasMentorRespectRule = brand.toneOfVoice.doUse.some((rule) =>
    /admin gaptek|hp kentang/i.test(rule)
  );

  const showcaseNames = (brand.showcaseProjects ?? []).map((p) => p.projectName.toLowerCase());
  const hasGarvinoes = showcaseNames.some((n) => n.includes('garvinoes'));
  const hasAlbariqi = showcaseNames.some((n) => n.includes('albariqi'));
  const hasSilhouetteCrochet = showcaseNames.some((n) => n.includes('silhouette crochet'));

  return (
    !hasHighContrastB2CPalette ||
    !hasNewBio ||
    hasSensitiveInternalPhrases ||
    !hasValidToneStyle ||
    !hasAntiRebrandRule ||
    !hasMentorRespectRule ||
    !hasGarvinoes ||
    !hasAlbariqi ||
    !hasSilhouetteCrochet ||
    !hasUpdatedGuidelines
  );
}

/**
 * Synchronizes an existing obeeAcademy BrandBrain with the latest official IG Bio,
 * client-safe Product Details, 6-case Showcase Vault (preserving extra user cases),
 * Tone of Voice guardrails, and high-contrast B2C Visual Identity (#FFF7EC / #F5EBDC / #F28C28 / #1F3A5F).
 */
export function applyObeeAcademyVisualUpgrade(existing: BrandBrain): BrandBrain {
  const nowIso = new Date().toISOString();
  const fresh = buildObeeAcademyBrandBrain();
  const officialLogo = existing.visualIdentity?.logoDataUrl || generateObeeAcademyLogoDataUrl();

  // Merge Showcase Vault: ensure all 6 core projects exist, while preserving any custom user-added projects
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
      !p.projectName.toLowerCase().includes('albariqi') &&
      !p.projectName.toLowerCase().includes('silhouette crochet')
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

  // Update primary knowledge doc & sanitize any sensitive/rebrand phrasing across extra docs
  const existingDocs = existing.knowledgeDocs ?? [];
  const nextDocs =
    existingDocs.length > 0
      ? existingDocs.map((doc, idx) => {
          if (idx === 0 && doc.id === 'doc_obee_hybrid_blueprint_2026') {
            return fresh.knowledgeDocs![0];
          }
          return {
            ...doc,
            brandStoryAndOverview: sanitizeObeePublicCopy(doc.brandStoryAndOverview || ''),
            keyProductsOrServices: (doc.keyProductsOrServices ?? []).map(sanitizeObeePublicCopy),
            keyFactsAndProofPoints: (doc.keyFactsAndProofPoints ?? []).map(sanitizeObeePublicCopy),
            visualAndPhotoGuidelines:
              idx === 0
                ? OBEE_ACADEMY_VISUAL_GUIDELINES
                : sanitizeObeePublicCopy(doc.visualAndPhotoGuidelines || ''),
          };
        })
      : fresh.knowledgeDocs;

  const nextVpa = existing.valuePropositionArchitecture
    ? {
        ...existing.valuePropositionArchitecture,
        fourTouchpoints: existing.valuePropositionArchitecture.fourTouchpoints
          ? {
              ...existing.valuePropositionArchitecture.fourTouchpoints,
              bioIgTiktok: OBEE_ACADEMY_OFFICIAL_BIO,
            }
          : existing.valuePropositionArchitecture.fourTouchpoints,
      }
    : undefined;

  const alreadyHasVisualSystem = Boolean(
    existing.knowledgeDocs?.some((d) =>
      (d.visualAndPhotoGuidelines || '').includes(OBEE_ACADEMY_VISUAL_SYSTEM_VERSION_TAG)
    )
  );
  const existingVi = existing.visualIdentity;

  return {
    ...existing,
    industryNiche: fresh.industryNiche,
    productDetails: OBEE_ACADEMY_PRODUCT_DETAILS,
    usp: /feedkreatif/i.test(existing.usp || '') ? fresh.usp : existing.usp,
    toneOfVoice: {
      style:
        alreadyHasVisualSystem &&
        existing.toneOfVoice?.style?.trim() &&
        !/feedkreatif/i.test(existing.toneOfVoice.style)
          ? existing.toneOfVoice.style
          : OBEE_ACADEMY_TONE_STYLE,
      doUse: mergedDoUse,
      avoidWords: mergedAvoidWords,
    },
    visualIdentity: alreadyHasVisualSystem
      ? {
          primaryColor: existingVi?.primaryColor || '#FFF7EC',
          secondaryColor: existingVi?.secondaryColor || '#F5EBDC',
          accentColor: existingVi?.accentColor || '#F28C28',
          textColor: existingVi?.textColor || '#1F3A5F',
          fontStyle: existingVi?.fontStyle || 'modern-sans',
          layoutStyle: existingVi?.layoutStyle || 'bold-split',
          logoDataUrl: officialLogo,
          watermarkHandle: existingVi?.watermarkHandle || '@obeeacademy',
          ...(existingVi?.canvaWorkspaceUrl
            ? { canvaWorkspaceUrl: existingVi.canvaWorkspaceUrl }
            : {}),
        }
      : {
          primaryColor: '#FFF7EC',
          secondaryColor: '#F5EBDC',
          accentColor: '#F28C28',
          textColor: '#1F3A5F',
          fontStyle: 'modern-sans',
          layoutStyle: 'bold-split',
          logoDataUrl: officialLogo,
          watermarkHandle: '@obeeacademy',
          ...(existingVi?.canvaWorkspaceUrl
            ? { canvaWorkspaceUrl: existingVi.canvaWorkspaceUrl }
            : {}),
        },
    showcaseProjects: mergedShowcases,
    knowledgeDocs: nextDocs,
    ...(nextVpa ? { valuePropositionArchitecture: nextVpa } : {}),
    updatedAt: nowIso,
  };
}

/**
 * Returns true if a ContentQueueItem belongs to obeeAcademy and is one of the
 * deprecated FeedKreatif → obeeAcademy rebrand/evolution posts that should be
 * removed/unscheduled.
 */
export function isDeprecatedObeeRebrandQueueItem(item: ContentQueueItem): boolean {
  if (!isObeeAcademyBrandName(item.brandName)) return false;
  if (
    item.id === OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS[0] ||
    item.id === OBEE_ACADEMY_DEPRECATED_REBRAND_QUEUE_IDS[1]
  ) {
    return true;
  }
  const combined = `${item.title} ${item.metadataSummary || ''} ${item.body || ''}`;
  if (
    /kenapa\s+feedkreatif\s+berubah\s+menjadi\s+obeeacademy/i.test(combined) ||
    /wajah\s+di\s+balik\s+obeeacademy/i.test(combined) ||
    /evolusi\s+feedkreatif/i.test(combined) ||
    /sebelumnya\s+sebagai\s+feedkreatif/i.test(combined) ||
    /rebrand\s*#\s*[12]\b/i.test(item.title)
  ) {
    return true;
  }
  if (item.status !== 'Published') {
    if (
      /admin\s+(saya\s+)?gaptek|hp\s+kentang/i.test(item.title) ||
      /admin\s+saya\s+gaptek\s+dan\s+cuma\s+punya\s+hp\s+kentang/i.test(combined)
    ) {
      return true;
    }
    if (
      (OBEE_ACADEMY_LEGACY_SUPERSEDED_QUEUE_IDS as readonly string[]).includes(item.id)
    ) {
      return true;
    }
  }
  return false;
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
      /high-ticket\s+done-for-you(\s*[·\-–—]\s*tanpa\s+perang\s+harga)?/gi,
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
  if (!isObeeAcademyBrandName(item.brandName)) {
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

const OBEE_B2C_VISUAL_DIRECTION_NOTE =
  'ARAHAN VISUAL B2C: Latar #FFF7EC (60%, sekunder #F5EBDC), Teks #1F3A5F (25%), Aksen CTA #F28C28 (15%), Aksen studi kasus #1A7A62, Tipografi Plus Jakarta Sans, Layout Bold Split, Watermark @obeeacademy.';

export function buildObeeAcademyGrid9Queue(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    // =========================================================================
    // BARIS 1 — PIN UTAMA (MINI LANDING PAGE PROFIL) · Hari 1–3 pukul 19:30
    // =========================================================================
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[0],
      brandName: 'obeeAcademy',
      title: '#1 [PIN KIRI] · Kenapa Ikut Banyak Webinar Tapi Omzet Bisnis Masih Jalan di Tempat?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Pin Kiri)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KELAS',
      metadataSummary:
        'Grid #1 [PIN KIRI] · Pilar Positioning · 6 Slide 4:5 · Jadwal Hari 1 pukul 19:30 · Lead CTA: "KELAS" (Bursa Kelas obeeacademy.vercel.app)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g1_s1',
              role: 'cover',
              kicker: 'PIN #1 · POSITIONING OBEEACADEMY',
              headline: 'Kenapa Ikut Banyak Webinar Tapi Omzet Bisnis Masih Jalan di Tempat?',
              body: 'Pulang bawa puluhan foto layar proyektor, tapi besoknya tetap bingung harus mulai praktik dari mana.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g1_s2',
              role: 'content',
              kicker: 'SLIDE 2 · AKAR MASALAH',
              headline: '3 Penyebab Peserta Gagal Praktik Setelah Seminar',
              body: '1) Materi terlalu teoritis tanpa lembar kerja. 2) Contoh tidak relevan dengan produk UMKM harian. 3) Tidak ada bedah karya nyata saat kelas berlangsung.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g1_s3',
              role: 'content',
              kicker: 'SLIDE 3 · KENALKAN OBEEACADEMY',
              headline: 'Akademi Praktik Berbasis Pengalaman 120+ Brand',
              body: 'Dibangun dari praktik lapangan studio Obeecreatives sejak 2021 — bukan teori motivator, melainkan sistem visual, branding & jualan yang teruji di ratusan UMKM.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g1_s4',
              role: 'content',
              kicker: 'SLIDE 4 · 2 JALUR BELAJAR',
              headline: 'Pilih Jalur Visual atau Jalur Omzet (PartnerUp)',
              body: 'Jalur Visual: Foto Produk HP, Strobist, Kemasan & Sistem Konten 30 Hari. Jalur Omzet: Value Proposition, Caption, Closing Chat WA & Keuangan 1 Halaman.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g1_s5',
              role: 'content',
              kicker: 'SLIDE 5 · JANJI KELAS KAMI',
              headline: 'Datang Bawa HP, Pulang Bawa Karya Nyata',
              body: 'Setiap sesi terstruktur memakai lembar kerja di HP dan bedah karya langsung — pulang bawa foto layak jual, bio baru, skrip WA, atau hitungan HPP usahamu.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g1_s6',
              role: 'cta',
              kicker: 'SLIDE 6 · MULAI DARI SINI',
              headline: 'Cek Bursa Kelas Praktik di obeeacademy.vercel.app',
              body: 'Komen "KELAS" di bawah agar kami kirimkan daftar topik kelas terdekat dan panduan memilih jalur yang paling pas untuk usahamu.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #1 (Baris 1 · PIN KIRI · Mini Landing Page Profil)',
        'KANAL & FORMAT: Instagram Carousel (6 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 1 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Positioning | LEAD CTA KEYWORD: "KELAS"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER):',
        'Kicker: PIN #1 · POSITIONING OBEEACADEMY',
        'Headline: Kenapa Ikut Banyak Webinar Tapi Omzet Bisnis Masih Jalan di Tempat?',
        'Subcopy: Galeri HP penuh foto slide proyektor, tapi besoknya tetap bingung mulai perbaikan dari mana.',
        '',
        'SLIDE 2 (MASALAH):',
        'Kicker: AKAR MASALAH DI LAPANGAN',
        'Headline: 3 Penyebab Peserta Gagal Praktik Setelah Seminar',
        'Body: 1) Cuma duduk mendengar teori satu arah tanpa lembar kerja. 2) Contoh kasus terlalu jauh dari realita UMKM harian. 3) Tidak ada mentor yang membedah hasil praktik langsung di tempat.',
        '',
        'SLIDE 3 (SOLUSI — OBEEACADEMY):',
        'Kicker: KENALKAN OBEEACADEMY',
        'Headline: Akademi Praktik Berbasis Studio 120+ Brand',
        'Body: obeeAcademy hadir dari pengalaman lapangan studio Obeecreatives mendampingi 120+ brand sejak 2021. Semua materi disusun dari kasus nyata & hitungan konkret — tanpa gaya motivator klise.',
        '',
        'SLIDE 4 (2 JALUR BELAJAR):',
        'Kicker: 2 JALUR KURIKULUM TERSTRUKTUR',
        'Headline: Jalur Visual/Foto HP & Jalur Omzet (Seri PartnerUp)',
        'Body: • Jalur Visual: Foto Produk HP, Strobist, Kemasan & Sistem Konten 30 Hari. • Jalur Omzet (PartnerUp): Value Proposition, Caption & Foto Jualan, Closing Chat WA, hingga Laporan Keuangan 1 Halaman.',
        '',
        'SLIDE 5 (OUTCOME NYATA):',
        'Kicker: STANDAR OUTPUT KELAS',
        'Headline: Belajar Interaktif via HP, Pulang Bawa Karya Nyata',
        'Body: Bukan sekadar catatan di buku. Di akhir sesi, peserta sudah memegang foto produk yang diperbaiki, bio IG baru, skrip balas WA, atau hitung HPP & BEP harian usahanya sendiri.',
        '',
        'SLIDE 6 (CTA):',
        'Kicker: BURSA KELAS OBEEACADEMY',
        'Headline: Cek Jadwal & Topik di obeeacademy.vercel.app',
        'Body: Komen "KELAS" di bawah sekarang — kami kirim link Bursa Kelas & rekomendasi jalur belajar paling cocok untuk kondisi usahamu.',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Pernah ikut pelatihan atau webinar berjam-jam, semangat membara pas acara, tapi begitu Senin pagi bingung harus memperbaiki bagian mana dulu? Kamu tidak sendirian — masalahnya sering bukan di niat belajarmu, melainkan format kelas yang berhenti di teori satu arah.',
        '',
        'Di obeeAcademy, setiap kelas dirancang bersama praktisi studio Obeecreatives (120+ brand sejak 2021) dengan dua jalur jelas: Jalur Visual/Foto Produk HP dan Jalur Omzet (Seri PartnerUp). Fokusnya satu: belajar interaktif langsung lewat HP dan pulang membawa karya nyata yang siap dipakai jualan.',
        '',
        'Dari dua jalur di atas, mana yang paling mendesak buat usahamu bulan ini: beresin visual produk atau rapikan jualan & hitungan margin? Tulis komentarmu atau langsung ketik "KELAS" di kolom komentar agar kami kirimkan link Bursa Kelas obeeacademy.vercel.app ke DM kamu.',
        '',
        'HASHTAGS: #obeeAcademy #KelasUMKM #UMKMNaikKelas #BelajarBisnisUMKM #WorkshopUMKM #BrandingUMKM #Obeecreatives',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE,
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[1],
      brandName: 'obeeAcademy',
      title: '#2 [PIN TENGAH] · Sama-Sama Foto Pakai HP, Kenapa Produk Ini Terlihat Layak Harga Mahal?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Pin Tengah)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:30',
      leadCtaKeyword: 'MODUL',
      metadataSummary:
        'Grid #2 [PIN TENGAH] · Pilar Bedah Kasus (35%) · 6 Slide 4:5 · Jadwal Hari 2 pukul 19:30 · Lead CTA: "MODUL"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g2_s1',
              role: 'cover',
              kicker: 'PIN #2 · BEDAH KASUS BEFORE–AFTER',
              headline: 'Sama-Sama Foto Pakai HP, Kenapa Produk Ini Terlihat Layak Harga Mahal?',
              body: 'Bedah kontras foto mentah vs foto terarah memakai HP biasa — tanpa kamera mahal, cukup paham cahaya & komposisi.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g2_s2',
              role: 'content',
              kicker: 'SLIDE 2 · BEDAH FOTO AWAL (BEFORE)',
              headline: '3 Kesalahan Foto yang Diam-Diam Menurunkan Harga',
              body: '1) Lampu ruangan kuning dari atas menciptakan bayangan kusam. 2) Sudut jepret asal dari atas bikin produk terlihat datar. 3) Background ramai mengalihkan fokus mata.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g2_s3',
              role: 'content',
              kicker: 'SLIDE 3 · LANGKAH PERBAIKAN (AFTER)',
              headline: '3 Langkah Cepat Memperbaiki Foto Pakai HP Biasa',
              body: '1) Matikan lampu atas, geser produk ke samping jendela. 2) Pakai kertas putih di sisi berlawanan sebagai pemantul cahaya. 3) Gunakan sudut 45° atau sejajar mata (eye-level).',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g2_s4',
              role: 'content',
              kicker: 'SLIDE 4 · HUBUNGAN KE VALUE PROPOSITION',
              headline: 'Visual Rapi Menghentikan Perang Harga Murah',
              body: 'Calon pembeli tidak bisa memegang produkmu secara langsung. Foto yang bersih, tajam, dan proporsional membuktikan kualitas bahan & kemasan sejak 3 detik pertama.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g2_s5',
              role: 'content',
              kicker: 'SLIDE 5 · CHECKLIST 4 POIN',
              headline: '4 Cek Wajib Sebelum Foto Masuk Katalog',
              body: '☑ Cahaya samping lembut tanpa bayangan keras · ☑ Label & tekstur tajam terbaca · ☑ Ruang napas bersih · ☑ Warna produk akurat sesuai aslinya.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g2_s6',
              role: 'cta',
              kicker: 'SLIDE 6 · PRAKTIK LANGSUNG',
              headline: 'Komen "MODUL" untuk Daftar Materi Foto Produk HP',
              body: 'Simpan checklist ini untuk sesi pemotretan berikutnya, lalu komen "MODUL" agar kami kirimkan silabus kelas Foto Produk Smartphone obeeAcademy.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #2 (Baris 1 · PIN TENGAH · Mini Landing Page Profil)',
        'KANAL & FORMAT: Instagram Carousel (6 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 2 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Bedah Kasus (35%) | LEAD CTA KEYWORD: "MODUL"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER — BEFORE vs AFTER):',
        'Kicker: PIN #2 · BEDAH KASUS BEFORE–AFTER',
        'Headline: Sama-Sama Foto Pakai HP, Kenapa Produk Ini Terlihat Layak Harga Mahal?',
        'Subcopy: Kontras foto mentah di bawah lampu kamar vs hasil atur arah cahaya & komposisi pakai HP biasa.',
        '',
        'SLIDE 2 (BEDAH 3 KESALAHAN AWAL):',
        'Kicker: BEFORE · 3 KESALAHAN FOTO AWAL',
        'Headline: 3 Kesalahan Foto yang Bikin Pembeli Ragu',
        'Body: 1) Mengandalkan lampu ruangan dari atas yang membuat warna produk kusam. 2) Sudut foto terlalu tinggi sehingga dimensi kemasan hilang. 3) Meja terlalu ramai properti yang tidak relevan.',
        '',
        'SLIDE 3 (3 LANGKAH PERBAIKAN CEPAT):',
        'Kicker: AFTER · 3 LANGKAH PERBAIKAN CEPAT',
        'Headline: Ubah Kelas Foto Produk dalam 5 Menit',
        'Body: 1) Matikan lampu ruangan, manfaatkan cahaya jendela dari samping (side lighting). 2) Letakkan kertas HVS/karton putih di sisi lawan untuk melembutkan bayangan. 3) Jepret di sudut eye-level atau 45° dengan grid aktif.',
        '',
        'SLIDE 4 (KAITAN VALUE PROPOSITION):',
        'Kicker: BUKAN SEKADAR ESTETIK',
        'Headline: Foto Meyakinkan = Keluar dari Perang Harga',
        'Body: Di media sosial, foto adalah kemasan pertama yang dilihat pembeli. Saat foto terlihat rapi dan jujur, Value Proposition produkmu langsung dipercaya tanpa harus banting harga.',
        '',
        'SLIDE 5 (CHECKLIST 4 POIN):',
        'Kicker: CHECKLIST 4 POIN OBEEACADEMY',
        'Headline: 4 Poin Cek Sebelum Upload Katalog',
        'Body: 1) Arah cahaya satu sumber & bersih. 2) Detail tekstur dan nama produk terbaca jelas. 3) Ada ruang kosong (negative space) di sekeliling produk. 4) Warna asli produk tidak berubah karena filter berlebihan.',
        '',
        'SLIDE 6 (CTA):',
        'Kicker: MODUL FOTO PRODUK SMARTPHONE',
        'Headline: Komen "MODUL" untuk Silabus Lengkapnya',
        'Body: Simpan postingan ini buat panduan besok, dan ketik "MODUL" di kolom komentar kalau mau kami kirim rincian kelas praktik Foto Produk HP di obeeAcademy.',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Banyak pemilik usaha mengira foto produk yang rapi dan meyakinkan wajib pakai kamera mahal dan studio besar. Padahal di kelas praktik obeeAcademy, perubahan terbesar justru datang dari 3 hal mendasar: arah cahaya, sudut jepret, dan kebersihan bidang foto memakai HP biasa.',
        '',
        'Saat foto produkmu jelas dan proporsional, calon pembeli tidak lagi membandingkan produkmu hanya lewat angka harga paling murah. Mereka bisa melihat keseriusan kualitasmu bahkan sebelum membaca caption.',
        '',
        'Dari 3 kesalahan di Slide 2, mana yang paling sering kejadian waktu kamu memotret produk sendiri? Simpan checklist Slide 5, lalu komen "MODUL" di bawah untuk info modul praktik Foto Produk HP obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #FotoProdukHP #BedahFotoProduk #TipsFotoProduk #UMKMNaikKelas #VisualBrandingUMKM #BelajarFotoProduk',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Gunakan label "BEFORE" (abu gelap) dan "AFTER" (Oranye #F28C28 / Teal #1A7A62) di Slide 1–3.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[2],
      brandName: 'obeeAcademy',
      title: '#3 [PIN KANAN] · Di Kelas Ini, Peserta Nggak Cuma Duduk Dengar Slide',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Reels (35–45 Detik + Cover 4:5 · Pin Kanan)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:30',
      leadCtaKeyword: 'WORKSHOP',
      metadataSummary:
        'Grid #3 [PIN KANAN] · Pilar Cuplikan Live (25%) · Reels 35–45d + Cover 4:5 · Jadwal Hari 3 pukul 19:30 · Lead CTA: "WORKSHOP"',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '4:5',
          badgeText: 'PIN #3 · LIVE INTERACTIVE CLASS',
          headline: 'Di Kelas Ini, Peserta Nggak Cuma Duduk Dengar Slide',
          subcopy: 'Scan QR → Slide sinkron di HP → Isi lembar kerja → Polling & bedah karya langsung di layar.',
          ctaText: 'Komen "WORKSHOP" · obeeacademy.vercel.app',
          reelsSafeZone: true,
          bgOverlayTone: 'brand-accent',
          bgOverlayOpacity: 0,
          bgTextTone: 'auto',
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #3 (Baris 1 · PIN KANAN · Mini Landing Page Profil)',
        'KANAL & FORMAT: Instagram Reels (35–45 Detik · 9:16 + Cover Grid 4:5 Bold Split)',
        'JADWAL TAYANG: Hari 3 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Cuplikan Live Workshop & Platform (25%) | LEAD CTA KEYWORD: "WORKSHOP"',
        '',
        '=== COVER REELS 4:5 (BOLD SPLIT) ===',
        'Badge: PIN #3 · LIVE INTERACTIVE CLASS',
        'Headline: Di Kelas Ini, Peserta Nggak Cuma Duduk Dengar Slide',
        'Subcopy: Scan QR → Praktik lembar kerja di HP → Bedah karya langsung di layar utama.',
        '',
        '=== SCRIPT REELS DETIK-KE-DETIK (TOTAL 42 DETIK) ===',
        '',
        '[00:00 – 00:04 · HOOK VISUAL + AUDIO]',
        'Visual: Close-up tangan peserta memindai QR Code di layar proyektor dengan HP, langsung terbuka halaman kelas obeeacademy.vercel.app.',
        'On-Screen Text (Bold Split): "Di kelas ini, peserta nggak cuma duduk dengar slide."',
        'Voiceover: "Di kelas obeeAcademy, peserta nggak cuma duduk dengar slide lalu pulang lupa."',
        '',
        '[00:05 – 00:14 · DEMO SLIDE SINKRON REAL-TIME]',
        'Visual: Split-screen layar mentor menggeser slide dan layar HP peserta ikut berpindah otomatis secara real-time.',
        'On-Screen Text: "1. Scan QR → Slide otomatis sinkron di HP peserta"',
        'Voiceover: "Begitu scan QR di awal sesi, materi langsung sinkron di HP masing-masing. Jadi tidak perlu sibuk memotret layar proyektor dari kursi belakang."',
        '',
        '[00:15 – 00:26 · LEMBAR KERJA, POLLING & SPOTLIGHT BEDAH KARYA]',
        'Visual: Cuplikan peserta mengetik audit bio/foto di lembar kerja HP, grafik polling live bergerak, lalu karya satu peserta muncul di fitur Spotlight layar utama untuk dibedah mentor.',
        'On-Screen Text: "2. Isi lembar kerja + Polling + Bedah karya langsung"',
        'Voiceover: "Setiap segmen langsung lanjut praktik di lembar kerja HP, ikut polling cepat, dan karya peserta langsung kita bedah bersama di layar utama."',
        '',
        '[00:27 – 00:36 · OUTPUT NYATA UNTUK B2C & PANITIA B2B]',
        'Visual: Tampilan rangkuman output lembar kerja peserta & suasana ruangan workshop yang aktif.',
        'On-Screen Text: "Pulang bawa karya nyata + Laporan terukur untuk panitia"',
        'Voiceover: "Hasilnya? Pemilik UMKM pulang membawa karya nyata, dan panitia Dinas, CSR, Kampus, atau Komunitas mendapat laporan output praktik yang terukur."',
        '',
        '[00:37 – 00:42 · CTA]',
        'Visual: Layar penutup Warm Cream #FFF7EC dengan logo obeeAcademy, tombol aksen #F28C28 bertuliskan Komen "WORKSHOP", dan URL obeeacademy.vercel.app.',
        'On-Screen Text: "Komen WORKSHOP · obeeacademy.vercel.app"',
        'Voiceover: "Mau ikut kelas publiknya atau bawa format ini ke instansimu? Komen WORKSHOP sekarang."',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Pelatihan UMKM tidak seharusnya bikin peserta mengantuk sambil memotret slide dari jauh. Lewat platform interaktif obeeAcademy, peserta cukup scan QR untuk mengikuti slide real-time di HP, mengisi lembar kerja praktik, ikut polling, hingga karyanya dibedah langsung di layar.',
        '',
        'Format ini memastikan pemilik UMKM pulang membawa output konkret—dan membantu penyelenggara In-House Workshop (Dinas UMKM, CSR Bank/BUMN, Kampus, maupun Komunitas) mendapatkan hasil pembinaan yang rapi dan terukur.',
        '',
        'Kalau instansi, kampus, atau komunitasmu mengadakan pelatihan UMKM bulan depan, topik praktik apa yang paling dibutuhkan pesertanya? Komen "WORKSHOP" di bawah untuk cek demo & info program di obeeacademy.vercel.app.',
        '',
        'HASHTAGS: #obeeAcademy #WorkshopUMKM #PelatihanUMKM #InHouseWorkshop #PembinaanUMKM #CSRUMKM #UMKMNaikKelas',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Pastikan teks cover 4:5 berada di zona aman tengah agar rapi di Grid 3x3.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // BARIS 2 — MASALAH HARIAN UMKM (SAVE & LEAD MAGNET DM) · Hari 5, 7, 9
    // =========================================================================
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[3],
      brandName: 'obeeAcademy',
      title: '#4 · Rajin Posting Tiap Hari Tapi Chat WA Sepi? Cek 4 Baris Bio IG Kamu Sekarang',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Framework 1 Halaman)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:30',
      leadCtaKeyword: 'BIO',
      metadataSummary:
        'Grid #4 · Pilar Framework 1 Halaman (20%) · 6 Slide 4:5 · Jadwal Hari 5 pukul 19:30 · Lead CTA: "BIO"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g4_s1',
              role: 'cover',
              kicker: 'FRAMEWORK 1 HALAMAN · AUDIT BIO IG',
              headline: 'Rajin Posting Tiap Hari Tapi Chat WA Sepi? Cek 4 Baris Bio IG Kamu Sekarang',
              body: 'Konten bagus mendatangkan kunjungan, tapi bio profil menentukan apakah orang jadi klik link order atau langsung keluar.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g4_s2',
              role: 'content',
              kicker: 'SLIDE 2 · KENAPA PROFIL SEPI CHAT',
              headline: 'Pembeli Hanya Beri Waktu 3 Detik di Profilmu',
              body: 'Saat kontenmu lewat di beranda dan orang membuka profil, mereka langsung mencari 3 jawaban: ini jual apa, bedanya apa, dan cara belinya di mana?',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g4_s3',
              role: 'content',
              kicker: 'SLIDE 3 · 3 JEBAKAN BIO SEPI',
              headline: '3 Kesalahan Bio yang Sering Bikin Pembeli Pergi',
              body: '1) Nomor WA ditulis teks biasa (tidak bisa diklik). 2) Penuh jargon klise ("terbaik, berkualitas, amanah"). 3) Tidak menjelaskan produk utama & siapa pembelinya.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g4_s4',
              role: 'content',
              kicker: 'SLIDE 4 · FORMULA BIO 4 BARIS',
              headline: 'Formula Bio 4 Baris obeeAcademy (≤150 Karakter)',
              body: 'Baris 1: Siapa & Untuk Siapa · Baris 2: Manfaat Nyata · Baris 3: Bukti Rasional (izin/angka/lokasi) · Baris 4: CTA Jelas menunjuk link di bawah.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g4_s5',
              role: 'content',
              kicker: 'SLIDE 5 · CONTOH BEFORE–AFTER',
              headline: 'Before: "Menyediakan aneka snack enak. WA: 0812xxx"',
              body: 'After: "Keripik Tempe Tipis Renyah Malang · Tanpa MSG, Tahan 3 Bulan · PIRT & Halal, 4.200+ Paket Terkirim · 👇 Order & Reseller via WA"',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g4_s6',
              role: 'cta',
              kicker: 'SLIDE 6 · PRAKTIK MALAM INI',
              headline: 'Komen "BIO" untuk Template Checklist Audit Profil',
              body: 'Simpan slide ini untuk merapikan bio akunmu malam ini, lalu komen "BIO" kalau mau template lembar kerja Bio 4 Baris obeeAcademy.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #4 (Baris 2 · Masalah Harian UMKM — Save & Lead Magnet DM)',
        'KANAL & FORMAT: Instagram Carousel (6 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 5 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Framework 1 Halaman (20%) | LEAD CTA KEYWORD: "BIO"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER):',
        'Kicker: FRAMEWORK 1 HALAMAN · AUDIT BIO IG',
        'Headline: Rajin Posting Tiap Hari Tapi Chat WA Sepi? Cek 4 Baris Bio IG Kamu Sekarang',
        'Subcopy: Konten mengundang orang datang, bio profil menentukan mereka lanjut chat WA atau keluar.',
        '',
        'SLIDE 2 (MASALAH):',
        'Kicker: ATURAN 3 DETIK PERTAMA',
        'Headline: Profil adalah Toko Depan Usahamu',
        'Body: Percuma posting tiap hari kalau saat calon pembeli membuka profil, mereka bingung kamu jual apa, apa bedanya dengan toko lain, dan harus klik tombol yang mana.',
        '',
        'SLIDE 3 (3 JEBAKAN BIO SEPI):',
        'Kicker: 3 JEBAKAN BIO SEPI',
        'Headline: Cek Apakah Bio Kamu Masih Punya 3 Hal Ini',
        'Body: 1) Nomor WA diketik manual di teks bio (ribet disalin, tidak bisa diklik). 2) Kata-kata klise tanpa bukti ("terbaik, murah, berkualitas"). 3) Tidak menyebut manfaat utama & target pembelinya.',
        '',
        'SLIDE 4 (FORMULA BIO 4 BARIS OBEEACADEMY):',
        'Kicker: FORMULA BIO 4 BARIS (≤150 KARAKTER)',
        'Headline: 4 Baris Wajib Supaya Bio Langsung Menjual',
        'Body: Baris 1: Siapa & Untuk Siapa (jenis produk + segmen). Baris 2: Manfaat Nyata (keunggulan utama). Baris 3: Bukti Rasional (angka, izin, lokasi, jam kirim). Baris 4: CTA Jelas ke tautan WA/katalog.',
        '',
        'SLIDE 5 (CONTOH BEFORE–AFTER NYATA):',
        'Kicker: TRANSFORMASI BEFORE–AFTER',
        'Headline: Bedanya Bio Asal Tulis vs Bio 4 Baris',
        'Body: BEFORE: "Jual cemilan enak & berkualitas. Minat WA 0812-xxxx-xxxx." | AFTER: "Keripik Tempe Tipis Renyah Malang · Tanpa MSG, Tahan 3 Bulan · PIRT & Halal, 4.200+ Paket Terkirim · 👇 Order & Reseller (klik link)".',
        '',
        'SLIDE 6 (CTA):',
        'Kicker: AUDIT BIO 5 MENIT',
        'Headline: Komen "BIO" untuk Lembar Kerja Bio 4 Baris',
        'Body: Simpan postingan ini buat bahan benahi profil malam ini. Mau template lembar kerjanya? Komen "BIO" di kolom komentar!',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Banyak pemilik usaha fokus mengejar jumlah postingan harian, tapi lupa merapikan 4 baris paling atas di profil Instagram mereka. Padahal setiap orang yang tertarik pada kontenmu pasti singgah ke bio dulu sebelum memutuskan chat WhatsApp.',
        '',
        'Coba terapkan Formula Bio 4 Baris di Slide 4 malam ini: perjelas produk & targetnya, tuliskan manfaat nyata, cantumkan satu bukti rasional, lalu tutup dengan ajakan klik link yang tegas.',
        '',
        'Coba cek bio akun usahamu sekarang—dari 3 jebakan di Slide 3, ada yang masih terpasang? Tulis di komentar atau ketik "BIO" untuk dapat lembar kerja audit bio dari obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #TipsBioIG #OptimasiInstagram #StrategiKontenUMKM #UMKMNaikKelas #BrandingUMKM #BelajarJualanOnline',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Sorot blok BEFORE–AFTER Slide 5 dengan aksen Teal #1A7A62.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[4],
      brandName: 'obeeAcademy',
      title: '#5 · Pembeli Bilang "Di Sebelah Lebih Murah Kak"? Jangan Langsung Kasih Diskon',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Bedah Kasus Selling)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(7),
      scheduledTime: '19:30',
      leadCtaKeyword: 'SKRIP',
      metadataSummary:
        'Grid #5 · Pilar Bedah Kasus / Selling (35%) · Studi Kasus Garvinoes Watch Co. · 6 Slide 4:5 · Jadwal Hari 7 pukul 19:30 · Lead CTA: "SKRIP"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g5_s1',
              role: 'cover',
              kicker: 'BEDAH KASUS SELLING WA · ANTI PERANG HARGA',
              headline: 'Pembeli Bilang "Di Sebelah Lebih Murah Kak"? Jangan Langsung Kasih Diskon',
              body: '3 skrip balasan konkret untuk menggeser obrolan dari harga termurah ke nilai nyata produkmu.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g5_s2',
              role: 'content',
              kicker: 'SLIDE 2 · KENAPA OBRAL DISKON BAHAYA',
              headline: 'Diskon 15% Bisa Memakan 50% Laba Bersihmu',
              body: 'Saat pembeli menawar, mereka sering bukan mencari yang termurah — mereka cuma belum melihat alasan kenapa produkmu layak dibayar lebih.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g5_s3',
              role: 'content',
              kicker: 'SLIDE 3 · STUDI KASUS GARVINOES WATCH CO.',
              headline: 'Belajar Positioning dari Garvinoes Watch Co.',
              body: 'Jam tangan kayu & stainless steel asal Yogyakarta ini tidak ikut perang harga jam murah — fokusnya pada keunikan serat kayu alami, kualitas rakitan, & layanan purna jual.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g5_s4',
              role: 'content',
              kicker: 'SLIDE 4 · SKRIP #1 (NILAI RASIONAL)',
              headline: 'Skrip #1: Jelaskan Beda Material & Daya Tahan',
              body: '"Betul Kak, memang ada pilihan lebih murah. Di kami pakai [material/bahan spesifik] dengan [standar proses], jadi lebih awet dipakai harian dan tidak cepat rusak."',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g5_s5',
              role: 'content',
              kicker: 'SLIDE 5 · SKRIP #2 & #3 (EMOSIONAL & RASA AMAN)',
              headline: 'Skrip #2 (Kesan Pakai) & Skrip #3 (Garansi Aman)',
              body: '#2: "Cocok buat hadiah/dipakai penting karena detail & boksnya rapi." · #3: "Tenang Kak, ada garansi tukar/servis kalau barang diterima bermasalah."',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g5_s6',
              role: 'cta',
              kicker: 'SLIDE 6 · SIMPAN & PRAKTIKKAN',
              headline: 'Komen "SKRIP" untuk 5 Pola Balas Chat Keberatan Harga',
              body: 'Simpan slide ini untuk tim admin WA kamu, lalu komen "SKRIP" untuk info modul Branding–Marketing–Selling Seri PartnerUp obeeAcademy.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #5 (Baris 2 · Masalah Harian UMKM — Save & Lead Magnet DM)',
        'KANAL & FORMAT: Instagram Carousel (6 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 7 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Bedah Kasus / Selling (35%) | LEAD CTA KEYWORD: "SKRIP"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER — ILUSTRASI CHAT WA):',
        'Kicker: BEDAH KASUS SELLING WA',
        'Headline: Pembeli Bilang "Di Sebelah Lebih Murah Kak"? Jangan Langsung Kasih Diskon',
        'Subcopy: Ini 3 cara membalas chat keberatan harga tanpa merusak margin usahamu.',
        '',
        'SLIDE 2 (KENAPA DISKON MERUSAK MARGIN):',
        'Kicker: HITUNGAN MARGIN NYATA',
        'Headline: Obral Diskon Pelan-Pelan Menggerus Laba',
        'Body: Jika margin bersihmu 30%, memberi diskon 15% artinya memangkas separuh keuntungan per transaksi. Sebelum menurunkan harga, bantu pembeli melihat nilai (value) produkmu dulu.',
        '',
        'SLIDE 3 (STUDI KASUS NYATA — GARVINOES WATCH CO.):',
        'Kicker: STUDI KASUS · GARVINOES WATCH CO.',
        'Headline: Produk Lokal Menang Lewat Nilai, Bukan Harga Murah',
        'Body: Seperti studi kasus Garvinoes Watch Co. (jam tangan kayu & stainless steel Yogyakarta): pembelinya memilih karena karakter serat kayu alami yang unik, ketahanan bodi baja, dan positioning kerajinan yang jelas—bukan karena paling murah.',
        '',
        'SLIDE 4 (SKRIP #1 — NILAI RASIONAL):',
        'Kicker: SKRIP #1 · GESER KE NILAI RASIONAL',
        'Headline: Akui dengan Ramah, Lalu Tunjukkan Beda Spesifikasi',
        'Body: "Betul Kak, di luar memang ada yang lebih ekonomis. Bedanya, produk kami pakai [bahan/material spesifik] dan lolos cek satu per satu, jadi pemakaiannya jauh lebih awet untuk jangka panjang."',
        '',
        'SLIDE 5 (SKRIP #2 & #3 — NILAI EMOSIONAL & RASA AMAN):',
        'Kicker: SKRIP #2 & #3 · EMOSIONAL & RASA AMAN',
        'Headline: Bantu Pembeli Merasa Yakin & Aman Membeli',
        'Body: • Skrip #2 (Emosional): "Banyak pembeli memilih seri ini buat kado/dipakai acara penting karena tampilan dan kemasannya rapi." • Skrip #3 (Rasa Aman): "Kami juga beri garansi ganti/perbaikan kalau paket diterima tidak sesuai, jadi Kakak lebih tenang."',
        '',
        'SLIDE 6 (CTA):',
        'Kicker: MODUL CLOSING WA · SERI PARTNERUP',
        'Headline: Komen "SKRIP" untuk Panduan Balas Chat WA',
        'Body: Simpan postingan ini buat pegangan balas chat harian, dan komen "SKRIP" untuk info modul Selling WA & Value Proposition obeeAcademy.',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Kalimat "Di sebelah lebih murah Kak" sering bikin pemilik usaha panik lalu refleks banting harga. Padahal dalam banyak kasus, pembeli cuma sedang mencari pembenaran logis agar yakin mengeluarkan uang untuk produkmu.',
        '',
        'Lewat studi kasus produk nyata seperti Garvinoes Watch Co. di kurikulum PartnerUp obeeAcademy, kita melihat bagaimana Value Proposition yang jelas—mulai dari nilai rasional, nilai emosional, hingga rasa aman garansi—membuat pembeli bersedia membayar harga pantas.',
        '',
        'Keberatan pembeli apa yang paling sering muncul di chat WA tokomu akhir-akhir ini? Tulis di komentar atau ketik "SKRIP" supaya kami kirimkan panduan skrip balas chat dari obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #TipsClosingWA #AntiPerangHarga #ValueProposition #PartnerUpUMKM #UMKMNaikKelas #StrategiJualan',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Gunakan aksen Fresh Teal #1A7A62 pada blok Studi Kasus Garvinoes Watch Co. (Slide 3).',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[5],
      brandName: 'obeeAcademy',
      title: '#6 · Orderan Ramai Tiap Minggu Tapi Uang Usaha Selalu Habis? Cek 3 Titik Bocornya',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Framework Keuangan 1 Halaman)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:30',
      leadCtaKeyword: 'HPP',
      metadataSummary:
        'Grid #6 · Pilar Framework 1 Halaman (20%) · Laporan Keuangan Praktis 1 Halaman · 5 Slide 4:5 · Jadwal Hari 9 pukul 19:30 · Lead CTA: "HPP"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g6_s1',
              role: 'cover',
              kicker: 'FRAMEWORK 1 HALAMAN · KEUANGAN UMKM',
              headline: 'Orderan Ramai Tiap Minggu Tapi Uang Usaha Selalu Habis? Cek 3 Titik Bocornya',
              body: 'Omzet ramai belum tentu untung bersih kalau 3 hitungan dasar ini masih terlewat.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g6_s2',
              role: 'content',
              kicker: 'SLIDE 2 · 3 TITIK BOCOR PALING SERING',
              headline: '3 Salah Hitung yang Diam-Diam Menguras Kas',
              body: '1) Kemasan, stiker, gas, & biaya admin/ongkir lupa masuk HPP. 2) Gaji owner masih bercampur dengan kas usaha. 3) Jualan tanpa tahu target impas (BEP) harian.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g6_s3',
              role: 'content',
              kicker: 'SLIDE 3 · LAPORAN KEUANGAN 1 HALAMAN',
              headline: 'Cukup 3 Kotak Kontrol di 1 Lembar Kerja',
              body: 'Kotak 1: Pisah Rekening Kas Usaha & Gaji Owner · Kotak 2: HPP Jujur per Produk · Kotak 3: Target BEP Harian agar tahu kapan masuk untung bersih.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g6_s4',
              role: 'content',
              kicker: 'SLIDE 4 · SIMULASI ANGKA SEDERHANA',
              headline: 'Contoh Hitung Target BEP Harian (10 Detik)',
              body: 'Biaya Tetap Rp3.000.000/bln ÷ Laba Kotor Rp15.000/pcs = 200 pcs/bln. Dibagi 25 hari kerja = minimal 8 pcs/hari untuk impas. Pcs ke-9 baru untung bersih!',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g6_s5',
              role: 'cta',
              kicker: 'SLIDE 5 · RAPIKAN HITUNGAN USAHAMU',
              headline: 'Komen "HPP" untuk Info Modul Keuangan 1 Halaman',
              body: 'Simpan rumus Slide 4 untuk audit akhir pekan ini, lalu komen "HPP" agar kami kirimkan detail kelas Laporan Keuangan Praktis UMKM obeeAcademy.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #6 (Baris 2 · Masalah Harian UMKM — Save & Lead Magnet DM)',
        'KANAL & FORMAT: Instagram Carousel (5 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 9 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Framework 1 Halaman (20%) | LEAD CTA KEYWORD: "HPP"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER):',
        'Kicker: FRAMEWORK 1 HALAMAN · KEUANGAN UMKM',
        'Headline: Orderan Ramai Tiap Minggu Tapi Uang Usaha Selalu Habis? Cek 3 Titik Bocornya',
        'Subcopy: Visual rapi mendatangkan pembeli, hitungan jujur menjaga usahamu tetap sehat.',
        '',
        'SLIDE 2 (3 TITIK BOCOR):',
        'Kicker: 3 SALAH HITUNG PALING SERING',
        'Headline: Kenapa Saldo Kosong Padahal Orderan Jalan?',
        'Body: 1) Biaya kemasan, label, bubble wrap, & admin marketplace lupa masuk ke HPP. 2) Kas usaha tercampur belanja pribadi tanpa gaji owner tetap. 3) Belum tahu berapa pcs wajib terjual tiap hari agar impas (BEP).',
        '',
        'SLIDE 3 (PREVIEW LAPORAN KEUANGAN 1 HALAMAN):',
        'Kicker: MODUL KEUANGAN PRAKTIS 1 HALAMAN',
        'Headline: 3 Kotak Wajib Biar Keuangan Mudah Dipantau',
        'Body: Tidak perlu tabel akuntansi rumit dulu. Mulai dari 1 lembar kerja berisi: (1) Pisah Kas Usaha + Gaji Owner, (2) Rincian HPP Jujur per unit, dan (3) Target BEP Harian.',
        '',
        'SLIDE 4 (SIMULASI ANGKA SEDERHANA):',
        'Kicker: SIMULASI HITUNG BEP HARIAN',
        'Headline: Contoh Nyata: Kapan Usahamu Mulai Untung?',
        'Body: Misal Biaya Tetap Bulanan Rp3.000.000 (sewa, kuota, listrik, gaji tetap) dan Laba Kotor per produk Rp15.000. Maka BEP Bulanan = Rp3.000.000 ÷ Rp15.000 = 200 pcs. Dibagi 25 hari kerja = 8 pcs/hari. Penjualan pcs ke-9 setiap hari baru masuk untung bersih!',
        '',
        'SLIDE 5 (CTA):',
        'Kicker: CEK ULANG HPP AKHIR PEKAN INI',
        'Headline: Komen "HPP" untuk Info Kelas Keuangan 1 Halaman',
        'Body: Simpan simulasi ini buat cek ulang usahamu akhir pekan nanti. Mau lembar kerja praktik HPP & BEP dari obeeAcademy? Komen "HPP" di bawah!',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Salah satu curhatan paling sering dari pemilik UMKM di kelas PartnerUp obeeAcademy: "Jualannya kelihatan ramai tiap minggu, tapi akhir bulan uangnya habis entah ke mana." Hampir selalu akar masalahnya ada di 3 titik bocor: HPP belum lengkap, kas pribadi bercampur, dan target BEP harian belum dihitung.',
        '',
        'Dengan format Laporan Keuangan Praktis 1 Halaman, kamu bisa tahu angka impas harian secara konkret—seperti simulasi di Slide 4—sehingga tidak lagi menebak-nebak saat menentukan harga jual atau promo.',
        '',
        'Dari 3 titik bocor di Slide 2, mana yang paling terasa di usahamu sekarang? Simpan postingan ini dan komen "HPP" di bawah untuk info modul Laporan Keuangan Praktis 1 Halaman obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #KeuanganUMKM #HitungHPP #BEPHarian #PartnerUpUMKM #UMKMNaikKelas #ManajemenUsaha',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Gunakan aksen Fresh Teal #1A7A62 untuk menyorot angka simulasi BEP di Slide 4.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // BARIS 3 — BUKTI PRAKTISI & KONVERSI BATCH PERDANA · Hari 11, 13, 15
    // =========================================================================
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[6],
      brandName: 'obeeAcademy',
      title: '#7 · Cukup 1 Sumber Cahaya & Kertas Putih: Setup Foto Produk 3 Menit',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Reels (25–35 Detik + Cover 4:5 · Praktisi POV)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:30',
      leadCtaKeyword: 'FOTO',
      metadataSummary:
        'Grid #7 · Pilar Cerita Praktisi / POV (10%) · Reels 25–35d + Cover 4:5 · Jadwal Hari 11 pukul 19:30 · Lead CTA: "FOTO"',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '4:5',
          badgeText: 'BEHIND THE LENS · PRAKTISI POV',
          headline: 'Cukup 1 Sumber Cahaya & Kertas Putih: Setup Foto Produk 3 Menit',
          subcopy: 'Setup praktis pakai HP biasa + jendela samping + reflektor karton putih agar produk terlihat tepercaya.',
          ctaText: 'Komen "FOTO" · @obeeacademy',
          reelsSafeZone: true,
          bgOverlayTone: 'brand-accent',
          bgOverlayOpacity: 0,
          bgTextTone: 'auto',
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #7 (Baris 3 · Bukti Praktisi & Konversi Batch Perdana)',
        'KANAL & FORMAT: Instagram Reels (25–35 Detik · 9:16 + Cover Grid 4:5 Bold Split)',
        'JADWAL TAYANG: Hari 11 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Cerita Praktisi / Mentor POV (10%) | LEAD CTA KEYWORD: "FOTO"',
        '',
        '=== COVER REELS 4:5 (BOLD SPLIT) ===',
        'Badge: BEHIND THE LENS · PRAKTISI POV',
        'Headline: Cukup 1 Sumber Cahaya & Kertas Putih: Setup Foto Produk 3 Menit',
        'Subcopy: Demo cepat menata produk pakai HP biasa di samping jendela.',
        '',
        '=== SCRIPT REELS DETIK-KE-DETIK (TOTAL 32 DETIK) ===',
        '',
        '[00:00 – 00:04 · HOOK BEHIND-THE-LENS]',
        'Visual: POV tangan praktisi menaruh 1 produk UMKM di meja kecil dekat jendela, di sampingnya cuma ada HP biasa dan selembar kertas/karton putih.',
        'On-Screen Text: "Cukup 1 jendela + kertas putih = Setup foto 3 menit."',
        'Voiceover: "Nggak perlu tunggu beli lampu studio mahal dulu. Cukup 1 jendela dan kertas putih, foto produkmu bisa langsung naik kelas."',
        '',
        '[00:05 – 00:14 · DEMO PENATAAN 3 LANGKAH]',
        'Visual: Tangan praktisi mematikan saklar lampu atas, memutar label produk menghadap 45° ke arah cahaya jendela, lalu menyandarkan karton putih di sisi bayangan.',
        'On-Screen Text: "1. Matikan lampu atas · 2. Cahaya jendela samping · 3. Pantulkan dengan kertas putih"',
        'Voiceover: "Pertama, matikan lampu atas supaya warnanya nggak kuning. Kedua, hadapkan produk ke cahaya jendela samping. Ketiga, taruh kertas putih di sisi satunya agar bayangan jadi lembut."',
        '',
        '[00:15 – 00:24 · PERBANDINGAN BEFORE vs AFTER + INSIGHT PRAKTISI]',
        'Visual: Freeze-frame perbandingan langsung hasil jepretan mentah (Before) vs hasil akhir setelah reflektor & sudut eye-level (After).',
        'On-Screen Text: "BEFORE (lampu atas) vs AFTER (jendela + reflektor)"',
        'Voiceover: "Lihat bedanya. Dari 120+ brand yang kami tangani di Obeecreatives, foto yang bersih seperti ini langsung menaikkan rasa percaya pembeli sejak pandangan pertama."',
        '',
        '[00:25 – 00:32 · CTA]',
        'Visual: Close-up hasil foto akhir yang tajam + kartu penutup #FFF7EC & tombol aksen #F28C28.',
        'On-Screen Text: "Komen FOTO untuk checklist setup HP · @obeeacademy"',
        'Voiceover: "Mau checklist lengkap setup foto produk HP dari obeeAcademy? Komen FOTO di bawah ya."',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Banyak pemilik usaha menunda memperbaiki katalog karena mengira harus punya alat studio lengkap dulu. Padahal dengan HP biasa, cahaya jendela dari samping, dan satu lembar kertas putih sebagai reflektor, kamu sudah bisa menghasilkan foto yang bersih dan meyakinkan dalam 3 menit.',
        '',
        'Dari pengalaman memotret ratusan produk UMKM di Obeecreatives, detail arah cahaya dan sudut sejajar mata sering kali lebih menentukan rasa percaya pembeli dibanding mahalnya kamera yang dipakai.',
        '',
        'Produk apa yang rencananya mau kamu foto ulang minggu ini? Tulis jenis produkmu dan komen "FOTO" di bawah untuk panduan setup lengkap dari obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #FotoProdukHP #BehindTheLens #TipsFotografiProduk #UMKMNaikKelas #BelajarFotoProduk #Obeecreatives',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Tampilkan perbandingan BEFORE–AFTER tajam pada detik ke-15 dengan tag #1A7A62 & #F28C28.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[7],
      brandName: 'obeeAcademy',
      title: '#8 · Kemasan Sudah Rapi, Tapi Pembeli Bingung Ini Produk Apa dan Untuk Siapa?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Bedah Kemasan)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(13),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KEMASAN',
      metadataSummary:
        'Grid #8 · Pilar Bedah Kasus (35%) · Studi Kasus Cuka Apel Albariqi · 5 Slide 4:5 · Jadwal Hari 13 pukul 19:30 · Lead CTA: "KEMASAN"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g8_s1',
              role: 'cover',
              kicker: 'BEDAH KASUS KEMASAN · CUKA APEL ALBARIQI',
              headline: 'Kemasan Sudah Rapi, Tapi Pembeli Bingung Ini Produk Apa dan Untuk Siapa?',
              body: 'Audit nyata sisi depan kemasan produk UMKM: kenapa desain "cantik" belum tentu langsung terbaca dalam 2 detik.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g8_s2',
              role: 'content',
              kicker: 'SLIDE 2 · 3 KESALAHAN SISI DEPAN KEMASAN',
              headline: '3 Masalah Tata Letak yang Sering Terjadi di Label',
              body: '1) Logo terlalu mendominasi ruang depan sementara nama produk kecil. 2) Manfaat & keunggulan tidak terbaca dalam 2 detik. 3) Kontras warna teks vs latar lemah di thumbnail HP.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g8_s3',
              role: 'content',
              kicker: 'SLIDE 3 · STUDI KASUS CUKA APEL ALBARIQI',
              headline: 'Menajamkan Pesan & Etika Klaim Produk UMKM',
              body: 'Pada audit Cuka Apel Albariqi, fokus perbaikannya ada di tiga titik: perjelas jenis produk ("Cuka Apel Alami"), rapikan manfaat yang patuh etika pangan, dan kuatkan bukti bahan/legalitas.',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g8_s4',
              role: 'content',
              kicker: 'SLIDE 4 · HIERARKI PESAN BEFORE–AFTER',
              headline: 'Urutan Baca Sisi Depan Kemasan yang Menjual',
              body: '1) Nama Produk Jelas (terbesar) → 2) Pembeda / Manfaat Utama (patuh etika, tanpa klaim berlebih) → 3) Identitas Brand → 4) Netto, PIRT/BPOM & Halal di zona bawah yang kontras.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g8_s5',
              role: 'cta',
              kicker: 'SLIDE 5 · AUDIT KEMASANMU SEKARANG',
              headline: 'Komen "KEMASAN" untuk Checklist Audit Label Depan',
              body: 'Coba lihat foto kemasanmu dalam ukuran kecil di layar HP — apakah langsung terbaca dalam 2 detik? Komen "KEMASAN" untuk panduan lengkap dari obeeAcademy.',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #8 (Baris 3 · Bukti Praktisi & Konversi Batch Perdana)',
        'KANAL & FORMAT: Instagram Carousel (5 Slide · Rasio 4:5 · Bold Split)',
        'JADWAL TAYANG: Hari 13 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Bedah Kasus (35%) | LEAD CTA KEYWORD: "KEMASAN"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER):',
        'Kicker: BEDAH KASUS KEMASAN · CUKA APEL ALBARIQI',
        'Headline: Kemasan Sudah Rapi, Tapi Pembeli Bingung Ini Produk Apa dan Untuk Siapa?',
        'Subcopy: Kemasan bukan sekadar pembungkus rapi — tapi tenaga penjual diam yang bekerja di etalase & thumbnail HP.',
        '',
        'SLIDE 2 (3 KESALAHAN TATA LETAK DEPAN):',
        'Kicker: 3 KESALAHAN SISI DEPAN KEMASAN',
        'Headline: Kenapa Kemasan Rapi Tetap Sulit Menjual?',
        'Body: 1) Logo brand mengambil porsi paling besar padahal brand belum dikenal luas. 2) Manfaat atau pembeda utama tenggelam dalam teks kecil. 3) Warna huruf dan latar kurang kontras saat dilihat sebagai thumbnail kecil di marketplace/IG.',
        '',
        'SLIDE 3 (STUDI KASUS CUKA APEL ALBARIQI):',
        'Kicker: STUDI KASUS · CUKA APEL ALBARIQI',
        'Headline: Audit Value Proposition, Label & Etika Klaim',
        'Body: Dalam materi audit Cuka Apel Albariqi di obeeAcademy, label depan diperbaiki agar jenis produk ("Cuka Apel") langsung tertangkap dalam 2 detik, pembeda bahan alami tegas, dan klaim manfaat disusun jujur sesuai etika produk pangan/herbal.',
        '',
        'SLIDE 4 (PERBAIKAN HIERARKI BEFORE–AFTER):',
        'Kicker: HIERARKI PESAN BEFORE–AFTER',
        'Headline: 4 Lapisan Pesan Sisi Depan Kemasan',
        'Body: BEFORE: Logo raksasa + ornamen ramai + info produk kecil di bawah. | AFTER: 1) Nama Produk & Varian paling menonjol → 2) 1 Kalimat Manfaat/Pembeda Utama → 3) Identitas Brand rapi di atas → 4) Netto & izin (PIRT/BPOM/Halal) kontras tinggi.',
        '',
        'SLIDE 5 (CTA):',
        'Kicker: TES THUMBNAIL 2 DETIK',
        'Headline: Komen "KEMASAN" untuk Checklist Audit Kemasan',
        'Body: Simpan slide ini buat bahan evaluasi cetak label berikutnya. Mau checklist lengkap audit kemasan UMKM dari obeeAcademy? Komen "KEMASAN" di bawah!',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Banyak kemasan UMKM sebenarnya sudah dicetak bagus dan rapi, tapi saat fotonya diperkecil jadi thumbnail di Instagram atau marketplace, calon pembeli tetap bingung: ini produk apa, rasa atau bahannya apa, dan cocok buat siapa?',
        '',
        'Lewat studi kasus nyata seperti Cuka Apel Albariqi di kurikulum obeeAcademy, kita membedah bagaimana hierarki pesan di sisi depan kemasan—serta kepatuhan etika klaim manfaat—jauh lebih berdampak pada keputusan beli dibanding sekadar menambah ornamen hiasan.',
        '',
        'Coba tes foto produkmu dari jarak 1 lengan sekarang: apakah nama produk dan keunggulannya langsung terbaca dalam 2 detik? Tulis hasilnya di komentar atau ketik "KEMASAN" untuk checklist audit label obeeAcademy.',
        '',
        'HASHTAGS: #obeeAcademy #DesainKemasanUMKM #BedahKemasan #BrandingUMKM #PackagingUMKM #UMKMNaikKelas #ValueProposition',
        '',
        OBEE_B2C_VISUAL_DIRECTION_NOTE + ' Gunakan aksen Fresh Teal #1A7A62 pada blok Studi Kasus Cuka Apel Albariqi (Slide 3).',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_GRID9_QUEUE_IDS[8],
      brandName: 'obeeAcademy',
      title: '#9 · Batch Kelas Pertama obeeAcademy Segera Dibuka — Kamu Mau Belajar Topik Apa Dulu?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4 Slide · 4:5 · Aksen Oranye Dominan)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(15),
      scheduledTime: '19:30',
      leadCtaKeyword: 'KELAS',
      metadataSummary:
        'Grid #9 · Pilar Jadwal & Offer (10%) · Aksen Oranye #F28C28 Dominan · Bursa Kelas (obeeacademy.vercel.app/?view=unlock) · 4 Slide 4:5 · Jadwal Hari 15 pukul 19:30 · Lead CTA: "KELAS"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'obee_g9_s1',
              role: 'cover',
              kicker: 'BATCH PERDANA · BURSA KELAS OBEEACADEMY',
              headline: 'Batch Kelas Pertama obeeAcademy Segera Dibuka — Kamu Mau Belajar Topik Apa Dulu?',
              body: 'Saatnya belajar praktik langsung bareng praktisi — bantu kami tentukan topik prioritas untuk batch pembuka!',
              slideBgTone: 'brand-accent',
            },
            {
              id: 'obee_g9_s2',
              role: 'content',
              kicker: 'SLIDE 2 · VOTE 3 PILIHAN JALUR TOPIK',
              headline: 'Pilih 1 Topik yang Paling Dibutuhkan Usahamu',
              body: '1) Foto Produk HP & Audit Kemasan · 2) Value Proposition, Bio IG & Closing Chat WA · 3) Laporan Keuangan Praktis 1 Halaman (HPP & BEP Harian).',
              slideBgTone: 'brand-primary',
            },
            {
              id: 'obee_g9_s3',
              role: 'content',
              kicker: 'SLIDE 3 · ALUR BELAJAR INTERAKTIF VIA QR',
              headline: 'Scan QR → Praktik Lembar Kerja → Bedah Karya',
              body: 'Setiap kelas berjalan 2 arah lewat platform interaktif obeeacademy.vercel.app — terstruktur, berbasis studi kasus nyata, dan pulang membawa karya siap pakai.',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'obee_g9_s4',
              role: 'cta',
              kicker: 'SLIDE 4 · PESERTA UMUM & IN-HOUSE INSTANSI',
              headline: 'Komen "KELAS" + Angka Topik (1, 2, atau 3)',
              body: 'Cek Bursa Kelas di obeeacademy.vercel.app/?view=unlock · Terbuka juga untuk penyelenggara In-House Workshop (Kampus, Komunitas, Dinas & CSR).',
              slideBgTone: 'brand-accent',
            },
          ],
        },
        savedAt: nowIso,
      },
      body: [
        'POSISI URUTAN: #9 (Baris 3 · Penutup Grid 3x3 & Konversi Batch Perdana)',
        'KANAL & FORMAT: Instagram Carousel (4 Slide · Rasio 4:5 · Bold Split · Aksen Oranye #F28C28 Dominan)',
        'JADWAL TAYANG: Hari 15 · Pukul 19:30 WIB | STATUS: In Production',
        'PILAR KONTEN: Jadwal & Offer (10%) | LEAD CTA KEYWORD: "KELAS"',
        '',
        '=== NASKAH SLIDE-BY-SLIDE (HEADLINE SINGKAT UNTUK POSTER BOLD SPLIT) ===',
        '',
        'SLIDE 1 (COVER — AKSEN ORANYE #F28C28 DOMINAN):',
        'Kicker: BATCH PERDANA · BURSA KELAS OBEEACADEMY',
        'Headline: Batch Kelas Pertama obeeAcademy Segera Dibuka — Kamu Mau Belajar Topik Apa Dulu?',
        'Subcopy: Bursa Kelas praktik UMKM kini dibuka di obeeacademy.vercel.app/?view=unlock.',
        '',
        'SLIDE 2 (VOTING 3 PILIHAN JALUR TOPIK):',
        'Kicker: VOTE TOPIK PRIORITAS BATCH #1',
        'Headline: Pilih 1 Topik yang Paling Urgent Buat Usahamu',
        'Body: [1] Foto Produk Pakai HP & Desain Kemasan Layak Jual · [2] Value Proposition, Bio IG & Skrip Closing Chat WA · [3] Laporan Keuangan Praktis 1 Halaman (Pisah Kas, HPP & BEP Harian).',
        '',
        'SLIDE 3 (ALUR PRAKTIK INTERAKTIF VIA QR):',
        'Kicker: FORMAT KELAS INTERAKTIF',
        'Headline: Scan QR → Lembar Kerja Praktik → Bedah Karya',
        'Body: Semua sesi berjalan langsung lewat HP dengan slide sinkron, lembar kerja terpandu, polling live, dan bedah karya nyata dari mentor praktisi Obeecreatives.',
        '',
        'SLIDE 4 (CTA — PESERTA UMUM & IN-HOUSE INSTANSI):',
        'Kicker: UMUM & IN-HOUSE WORKSHOP INSTANSI',
        'Headline: Komen "KELAS" + Angka Pilihanmu (1, 2, atau 3)',
        'Body: Akses Bursa Kelas lengkap di obeeacademy.vercel.app/?view=unlock. Untuk penyelenggara In-House Workshop (Kampus, Komunitas, Dinas UMKM, & CSR), silakan DM atau klik menu In-House di tautan bio.',
        '',
        '=== CAPTION IG SIAP TEMPEL ===',
        'Kabar baik buat kamu yang sudah siap naik kelas lewat praktik langsung: Batch Kelas Pertama obeeAcademy segera dibuka, dan daftar lengkap modulnya sudah bisa kamu intip di Bursa Kelas (obeeacademy.vercel.app/?view=unlock).',
        '',
        'Sebelum kami kunci jadwal resminya, kami ingin mendengar kebutuhan paling mendesak dari usahamu. Semua kelas berjalan interaktif via QR dengan lembar kerja praktik dan bedah karya—baik untuk peserta umum maupun kolaborasi In-House Workshop bersama Kampus, Komunitas, Dinas UMKM, dan program CSR.',
        '',
        'Dari 3 jalur topik di Slide 2, nomor berapa yang paling ingin kamu ikuti lebih dulu? Tulis "KELAS" diikuti angka pilihanmu (misal: KELAS 1) di kolom komentar agar kami kirimkan tautan Bursa Kelas & prioritas kuota batch perdana ke DM kamu!',
        '',
        'HASHTAGS: #obeeAcademy #KelasUMKM #WorkshopUMKM #UMKMNaikKelas #InHouseWorkshop #PelatihanUMKM #BursaKelas',
        '',
        'ARAHAN VISUAL B2C KHUSUS #9: Aksen Oranye #F28C28 dominan pada Slide 1 (Cover) & Slide 4 (CTA) dengan teks kontras tinggi (#1F3A5F / #FFF7EC), dipadukan latar Warm Cream #FFF7EC & #F5EBDC di Slide 2–3. Tipografi Plus Jakarta Sans, Layout Bold Split, Watermark @obeeacademy.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyNonFollowerReelsQueue(
  brandNameOverride = 'obeeAcademy'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandNameOverride.trim() || 'obeeAcademy';

  return [
    {
      id: OBEE_ACADEMY_NONFOLLOWER_REELS_IDS[0],
      brandName: safeBrandName,
      title: 'Reels #1 [NON-PENGIKUT · KinetikFlow] · Produk Bagus Tapi Cuma Dilihat, Nggak Dibeli? Cek 3 Detik Pertama Profilmu',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels 9:16 Discovery Non-Pengikut (28–32 dtk · Siap KinetikFlow, obeeMotion & CutFlow)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 30,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'AUDIT',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:00',
      metadataSummary:
        'Reels Pemecah Non-Pengikut #1 · Mesin Share · Audit 3 Detik Profil & Bio UMKM · CTA Keyword "AUDIT" · Palet #1F3A5F / #FFF7EC / #F28C28',
      body: [
        '[HOOK — 0:00–0:03]',
        'Teks Layar: Produk bagus, tapi cuma di-like teman sendiri?',
        'Narasi: Produk sudah enak, harga masuk akal, tapi tiap posting cuma dapat like dari teman sendiri? Masalahnya sering bukan di produkmu.',
        '',
        '[TITIK BOCOR 1 — 0:04–0:11]',
        'Teks Layar: 1. Bio masih slogan umum, belum jelas jual apa.',
        'Narasi: Saat calon pembeli baru mampir ke akun usahamu, mereka cuma butuh 3 detik untuk lanjut atau keluar. Cek pertama: apakah bio kamu sudah jelas menyebut jual apa, untuk siapa, dan kirim dari mana?',
        '',
        '[TITIK BOCOR 2 — 0:12–0:18]',
        'Teks Layar: 2. Tiga foto teratas gelap atau terlalu penuh tulisan.',
        'Narasi: Kedua: lihat 3 postingan teratasmu. Kalau fotonya gelap atau terlalu penuh tulisan sampai produknya tenggelam, orang langsung ragu.',
        '',
        '[TITIK BOCOR 3 — 0:19–0:24]',
        'Teks Layar: 3. Tidak ada arahan klik atau chat yang jelas.',
        'Narasi: Ketiga: tidak ada arahan langkah berikutnya. Pembeli bingung harus klik link yang mana atau chat ke mana.',
        '',
        '[PENUTUP & CTA — 0:25–0:30]',
        'Teks Layar: Komen "AUDIT" untuk checklist profil 1 halaman.',
        'Narasi: Perbaiki 3 hal ini dulu sebelum bayar iklan. Mau checklist audit profil 1 halaman dari @obeeacademy?',
        '',
        'CTA: Komen "AUDIT" di bawah, lalu simpan video ini buat cek akunmu sore nanti!',
      ].join('\n'),
      tiktokCaption:
        'Produk bagus tapi jualan masih sepi? Cek 3 detik pertama profil akun usahamu sebelum bayar iklan! Komen "AUDIT" buat checklist 1 halaman dari @obeeacademy. #obeeAcademy #TipsUMKM #BrandingUMKM #JualanOnline #UMKMNaikKelas',
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_NONFOLLOWER_REELS_IDS[1],
      brandName: safeBrandName,
      title: 'Reels #2 [NON-PENGIKUT · obeeMotion] · Kenapa Foto Produk Kelihatan Murah Padahal Aslinya Bagus? (Bukan Salah Kamera HP)',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels 9:16 Discovery Non-Pengikut (25–30 dtk · Siap obeeMotion, KinetikFlow & CutFlow)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 28,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'MODUL',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:00',
      metadataSummary:
        'Reels Pemecah Non-Pengikut #2 · Mesin Save · Praktik Foto Produk Pakai HP Biasa · Bukti Praktisi 120+ Brand · CTA Keyword "MODUL"',
      body: [
        '[HOOK — 0:00–0:03]',
        'Teks Layar: Foto produk kelihatan murah? Bukan salah kamera HP.',
        'Narasi: Banyak pemilik usaha mengira foto produknya kurang menarik karena kamera HP-nya biasa saja. Padahal dari pengalaman mendampingi 120 lebih brand, 80 persen masalahnya ada di cahaya.',
        '',
        '[LANGKAH 1 — 0:04–0:10]',
        'Teks Layar: 1. Matikan lampu kuning, geser ke samping jendela.',
        'Narasi: Ubah 3 kebiasaan ini sore ini juga pakai HP yang sudah kamu pegang. Pertama: matikan lampu kuning ruangan, geser meja ke samping jendela untuk cahaya alami.',
        '',
        '[LANGKAH 2 — 0:11–0:17]',
        'Teks Layar: 2. Pakai 1 alas polos supaya produk jadi bintang utama.',
        'Narasi: Kedua: singkirkan latar ramai. Cukup pakai 1 alas polos atau kayu supaya mata pembeli langsung tertuju ke produkmu.',
        '',
        '[LANGKAH 3 — 0:18–0:23]',
        'Teks Layar: 3. Bersihkan lensa & ambil sudut 45 derajat.',
        'Narasi: Ketiga: bersihkan lensa HP dan turun sedikit ke sudut 45 derajat biar produk terlihat kokoh dan layak dibayar lebih mahal.',
        '',
        '[PENUTUP & CTA — 0:24–0:28]',
        'Teks Layar: Komen "MODUL" untuk panduan foto HP @obeeacademy.',
        'Narasi: Foto yang rapi bikin kamu nggak perlu terus-terusan perang harga. Simpan video ini buat latihan besok.',
        '',
        'CTA: Komen "MODUL" kalau mau panduan praktik foto produk pakai HP dari @obeeacademy!',
      ].join('\n'),
      tiktokCaption:
        'Bukan salah kamera HP — 80% foto produk UMKM kurang menjual karena pencahayaan & sudut ambil. Coba 3 trik 5 menit ini sore nanti! Komen "MODUL" buat panduannya. #obeeAcademy #FotoProdukHP #TipsUMKM #UMKMNaikKelas #BelajarFotoProduk',
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: OBEE_ACADEMY_NONFOLLOWER_REELS_IDS[2],
      brandName: safeBrandName,
      title: 'Reels #3 [NON-PENGIKUT · CutFlow] · Pembeli Cuma Tanya "Berapa Kak?" Lalu Menghilang? Cek Cara Balasnya',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels 9:16 Discovery Non-Pengikut (28–32 dtk · Siap CutFlow, KinetikFlow & obeeMotion)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 30,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'KELAS',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:00',
      metadataSummary:
        'Reels Pemecah Non-Pengikut #3 · Mesin Komentar & Konversi · Skrip Closing Chat WA UMKM · CTA Keyword "KELAS" · obeeacademy.vercel.app',
      body: [
        '[HOOK — 0:00–0:03]',
        'Teks Layar: Pembeli tanya "Berapa kak?" lalu menghilang?',
        'Narasi: Pernah kesal sudah balas chat pembeli cepat-cepat, kasih harga, tapi habis itu cuma di-read lalu menghilang?',
        '',
        '[POLA LAMA — 0:04–0:11]',
        'Teks Layar: Pola Lama: Cuma kirim angka harga → obrolan mati.',
        'Narasi: Bukan selalu karena kemahalan — sering kali karena balasan kita mematikan obrolan. Kalau cuma balas "Rp 75.000 kak, mau pesan berapa?", pembeli langsung membandingkan harga saja.',
        '',
        '[POLA BARU — 0:12–0:23]',
        'Teks Layar: Pola Baru: Manfaat + Harga + 1 Pertanyaan Ringan.',
        'Narasi: Coba ubah jadi: sebutkan 1 manfaat utama dulu, baru harga, lalu tutup dengan 1 pertanyaan pilihan ringan. Misalnya: "Harganya Rp 75.000 sudah termasuk garansi dan kirim hari ini. Kakak lagi cari untuk dipakai sendiri atau buat kado?"',
        '',
        '[PENUTUP & CTA — 0:24–0:30]',
        'Teks Layar: Komen "KELAS" untuk ikut kelas praktik @obeeacademy.',
        'Narasi: Satu pertanyaan penutup yang ramah jauh lebih efektif menjaga percakapan tetap hidup sampai closing. Simpan skrip ini buat tim adminmu.',
        '',
        'CTA: Komen "KELAS" kalau mau ikut kelas praktik jualan UMKM bersama @obeeacademy!',
      ].join('\n'),
      tiktokCaption:
        'Chat pembeli berhenti setelah dikasih harga? Ubah 1 kalimat balasannya pakai rumus Manfaat + Harga + Pertanyaan Ringan ini. Simpan buat tim admin & komen "KELAS" buat jadwal kelas @obeeacademy! #obeeAcademy #ClosingWA #TipsJualan #UMKMNaikKelas #KelasUMKM',
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyAlgoSprintQueue(
  brandNameOverride = 'obee Academy'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandNameOverride.trim() || 'obee Academy';

  return [
    // ALGO #1 — Carousel Story-Thread Style (Duplikasi Format Pemenang #1: 117 Views + Share!)
    {
      id: OBEE_ACADEMY_ALGO_SPRINT_IDS[0],
      brandName: safeBrandName,
      title:
        'ALGO #1 [CAROUSEL CERITA NYATA · MESIN SHARE] · "Mas, Kemasanku Sudah Ganti 3 Kali, Tapi Penjualan Tetap Segini Aja..."',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Format Story-Thread High-Share · Berbasis Data Algoritma)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'AUDIT',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '18:30',
      metadataSummary:
        'Sprint Algoritma #1 · Gandakan Format Pemenang 117 Tayangan + Share (Cerita Nyata UMKM + Kontras Bersih) · Pecah 0 Komentar via Pilihan A/B/C · obeelinkhub.vercel.app/obeeacademy',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_algo1_s1',
              role: 'cover',
              kicker: 'CATATAN KELAS · @OBEEACADEMY',
              headline: '"Mas, Kemasanku Sudah Ganti 3 Kali, Tapi Penjualan Tetap Segini Aja..."',
              body: 'Cerita nyata pemilik UMKM di sesi bedah karya obee Academy. Ternyata bukan kemasannya yang kurang bagus — tapi 1 hal ini yang selalu kelewat. (1/6)',
              slideBgTone: 'brand-soft',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_algo1_s2',
              role: 'content',
              kicker: 'FAKTA LAPANGAN · 2/6',
              headline: 'Desainnya Makin Estetik, Tapi Pembeli Tetap Nggak Paham Ini Produk Apa',
              body: 'Font terlalu tipis, nama produk kalah besar sama motif hiasan, dan nggak ada 1 alasan cepat kenapa harus pilih produk ini dibanding sebelah.',
              slideBgTone: 'brand-primary',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_algo1_s3',
              role: 'content',
              kicker: 'TITIK BOCOR · 3/6',
              headline: 'Tiga Kesalahan Paling Sering Saat UMKM Ganti Kemasan',
              body: '- Ganti desain ikut selera sendiri, bukan mata pembeli\n- Foto produk di IG masih gelap & tidak menyambung dengan kemasan baru\n- Bio & chat WA belum siap menyambut pembeli yang penasaran',
              slideBgTone: 'brand-soft',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'oa_algo1_s4',
              role: 'content',
              kicker: 'PRINSIP OBEE ACADEMY · 4/6',
              headline: 'Visual Itu Pembuka Pintu — Sistem Jualan yang Menutup Transaksi',
              body: 'Di obee Academy (bagian dari ekosistem obeecreatives), kami nggak cuma rapikan desain, tapi menyambungkan kemasan, foto HP, bio IG, sampai skrip balasan WA.',
              slideBgTone: 'brand-primary',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'oa_algo1_s5',
              role: 'content',
              kicker: 'TES CEPAT HARI INI · 5/6',
              headline: 'Tunjukkan Kemasan & Foto Produkmu ke 1 Teman Selama 3 Detik',
              body: 'Tanya dia 2 hal: "Ini jualan apa?" dan "Kira-kira harganya berapa?". Kalau dia ragu menjawab, berarti titik bocormu ada di sana.',
              slideBgTone: 'brand-soft',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'oa_algo1_s6',
              role: 'cta',
              kicker: 'DISKUSI CEPAT · 6/6',
              headline: 'Usahamu Sekarang Paling Mentok di A, B, atau C?',
              body: 'Tulis di komentar: A (Foto/Kemasan), B (Chat WA susah closing), atau C (Bingung bikin konten). Info kelas praktik & modul lengkap ada di obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Kemarin ada peserta kelas yang cerita: sudah keluar biaya cetak kemasan sampai 3 kali ganti desain, tapi omzetnya hampir nggak bergeser.',
        '',
        'Begitu dibedah bareng di kelas praktik obee Academy, ketemu penyebabnya: setiap ganti desain cuma ganti "baju luar", tapi pesannya di 3 detik pertama belum jelas, foto di IG masih seadanya, dan alur balas chat WA masih bikin pembeli kabur.',
        '',
        'Geser sampai slide 6 buat cek tes 3 detik yang bisa kamu praktikkan sore ini juga.',
        '',
        '👇 Bantu jawab di komentar ya — di usahamu sekarang, mana yang paling sering bikin mentok?',
        'Tulis A (Foto & Kemasan), B (Chat WA susah closing), atau C (Bingung bikin konten rutin).',
        '',
        'Kirim postingan ini ke teman sesama pemilik UMKM yang lagi mau cetak ulang kemasan! Info kelas & pendampingan obee Academy: obeelinkhub.vercel.app/obeeacademy (WA 081335125277).',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // ALGO #2 — Reels 9:16 + IG Collab @lalumahendra (Pecah Gelembung 93% Follower & Pemirsa -28,4%)
    {
      id: OBEE_ACADEMY_ALGO_SPRINT_IDS[1],
      brandName: safeBrandName,
      title:
        'ALGO #2 [REELS 9:16 · COLLAB @LALUMAHENDRA] · Modal HP & Jendela Rumah: 3 Perubahan 2 Menit yang Bikin Foto Produk Terlihat Layak Harga 2x Lipat',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels 9:16 Discovery Non-Pengikut · WAJIB Invite Collab @lalumahendra (32–36 dtk · Siap Visual Studio)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 34,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'FOTO',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:00',
      metadataSummary:
        'Sprint Algoritma #2 · PEMECAH GELEMBUNG NON-PENGIKUT · Wajib IG Collab @lalumahendra (4.215 follower) untuk dongkrak Pemirsa dari 139 → 1.000+ · Cover 9:16 Siap Visual Studio · CTA "FOTO"',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'PRAKTIK HP · OBEE ACADEMY × @LALUMAHENDRA',
          headline: 'Foto Produk Pakai HP Terlihat 2x Lebih Mahal',
          subcopy: '3 ubahan 2 menit dekat jendela — tanpa studio mahal',
          ctaText: 'Komen "FOTO" buat checklist 1 halaman',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 52,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '⚠️ CATATAN ALGORITMA WAJIB: Saat upload Reels ini di @obeeacademy, klik "Tandai Orang" → "Undang Kolaborator" → pilih @lalumahendra (4.215 pengikut) agar jangkauan non-pengikut langsung meledak!',
        '',
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Split-screen cepat Before (foto produk gelap di bawah lampu kuning) vs After (foto terang tajam di samping jendela).',
        'Teks Layar: Produk sama, HP sama — kenapa yang kanan kelihatan 2x lebih mahal?',
        'Narasi: Jangan buru-buru ganti HP dulu. Foto produk yang kiri dan kanan ini diambil pakai HP yang sama persis — bedanya cuma 3 perubahan selama 2 menit.',
        '',
        '[PERUBAHAN 1 — 0:04–0:11]',
        'Visual / Shot: Tangan mematikan saklar lampu kuning ruangan, lalu menggeser meja kecil ke samping jendela.',
        'Teks Layar: 1. Matikan lampu kuning, geser 90° ke samping jendela.',
        'Narasi: Pertama, matikan lampu kuning di atas kepala biar warna produk nggak kusam, lalu taruh produk di samping jendela supaya cahaya masuk dari samping dan membentuk dimensi.',
        '',
        '[PERUBAHAN 2 — 0:12–0:19]',
        'Visual / Shot: Taruh 1 kertas HVS putih / karton putih berdiri di sisi berlawanan jendela sebagai reflektor murah.',
        'Teks Layar: 2. Taruh kertas putih di sisi seberang = bayangan langsung lembut.',
        'Narasi: Kedua, taruh satu lembar kertas putih di sisi seberang jendela. Ini jadi reflektor gratis yang bikin bayangan gelap langsung halus kayak di studio @obeephotography.',
        '',
        '[PERUBAHAN 3 — 0:20–0:27]',
        'Visual / Shot: Tangan mengelap lensa HP + tap layar turunkan sedikit exposure (ikon matahari) sebelum jepret di sudut 45 derajat.',
        'Teks Layar: 3. Lap lensa + kunci fokus & turunkan exposure sedikit.',
        'Narasi: Ketiga, lap lensa HP, ambil dari sudut 45 derajat, lalu geser sedikit ikon cahaya ke bawah supaya warna kemasan tetap tajam dan nggak silau.',
        '',
        '[CTA KOMENTAR 1 KATA — 0:28–0:34]',
        'Visual / Shot: Tampilkan hasil akhir foto produk bersih + teks besar di zona tengah aman Reels.',
        'Teks Layar: Komen "FOTO" biar kami kirim checklist setup HP 1 halaman 👇',
        'Narasi: Simpan video ini buat latihan sore nanti. Mau checklist lengkap setup foto produk HP dari @obeeacademy? Tulis "FOTO" di komentar sekarang!',
        '',
        '--- CAPTION IG REELS ---',
        'Sering merasa foto produkmu kalah menarik dibanding kompetitor padahal rasa & kualitasnya lebih bagus?',
        '',
        'Di kelas praktik obee Academy (ekosistem @obeecreatives bersama @lalumahendra), 80% peserta langsung bisa menaikkan kualitas foto produknya dalam 10 menit hanya dengan memperbaiki arah cahaya jendela dan 1 kertas putih — tanpa beli alat mahal.',
        '',
        '👇 Tulis "FOTO" di komentar kalau kamu mau checklist 1 halaman setup foto HP, dan bagikan Reels ini ke tim admin atau teman UMKM-mu!',
        'Info jadwal kelas praktik & in-house workshop: obeelinkhub.vercel.app/obeeacademy.',
      ].join('\n'),
      tiktokCaption:
        'Produk sama, HP sama, hasil beda jauh! Ini 3 perubahan 2 menit dekat jendela yang kami ajarkan di kelas praktik obee Academy (ekosistem @obeecreatives). Simpan buat latihan sore nanti & tulis "FOTO" di komentar! #obeeAcademy #obeecreatives #FotoProdukHP #TipsUMKM #UMKMNaikKelas',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // ALGO #3 — Carousel Contrarian Hook (Duplikasi Format Pemenang #2: "Follower-mu cuma 500? Bagus!" = 70 Views)
    {
      id: OBEE_ACADEMY_ALGO_SPRINT_IDS[2],
      brandName: safeBrandName,
      title:
        'ALGO #3 [CAROUSEL 4:5 · CONTRARIAN HOOK] · Jualan Sepi? Jangan Buru-Buru Pasang Iklan — Cek 4 Lubang Bocor Ini Dulu',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Contrarian Hook High-Save · Berbasis Data Algoritma)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'KELAS',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '18:30',
      metadataSummary:
        'Sprint Algoritma #3 · Gandakan Format Pemenang #2 Contrarian Hook (70 Tayangan) · Edukasi Funnel UMKM sebelum Meta Ads · CTA Pilihan Nomor 1–4 · obeelinkhub.vercel.app/obeeacademy',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_algo3_s1',
              role: 'cover',
              kicker: 'REALITAS JUALAN · @OBEEACADEMY',
              headline: 'Jualan Sepi? Jangan Buru-Buru Pasang Iklan!',
              body: 'Iklan cuma mempercepat orang datang ke tokomu. Kalau 4 lubang bocor ini belum ditambal, bujet iklan cuma numpang lewat.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_algo3_s2',
              role: 'content',
              kicker: 'LUBANG 01 · PROFIL & LINK BIO',
              headline: 'Orang Klik Profilmu, Tapi Bingung Harus Pesan ke Mana',
              body: 'Pastikan 3 baris bio langsung menjawab: jual apa, keunggulan utama, lokasi kirim, dan 1 link hub rapi yang langsung mengarah ke katalog/WA.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_algo3_s3',
              role: 'content',
              kicker: 'LUBANG 02 · FOTO & TAMPILAN PRODUK',
              headline: '3 Postingan Teratas Belum Bikin Orang Percaya',
              body: '- Pencahayaan kusam bikin produk terlihat kurang meyakinkan\n- Tidak ada foto detail isi / ukuran / bukti pemakaian nyata\n- Testimoni pembeli tenggelam dan tidak dirapikan di Highlight',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'oa_algo3_s4',
              role: 'content',
              kicker: 'LUBANG 03 · BALASAN CHAT WA',
              headline: 'Pembeli Tanya Harga, Dibalas Singkat Lalu Obrolan Mati',
              body: 'Ubah pola lama dengan rumus: 1 Manfaat Utama + Harga Jelas + 1 Pertanyaan Ringan agar calon pembeli nyaman lanjut transaksi.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'oa_algo3_s5',
              role: 'content',
              kicker: 'LUBANG 04 · HITUNGAN MARGIN & HPP',
              headline: 'Omzet Kelihatan Ramai, Tapi Untung Bersihnya Tergerus Biaya Iklan',
              body: 'Sebelum tekan tombol "Promosikan", pastikan kamu tahu persis berapa margin per pcs dan berapa target penjualan minimal harian (BEP).',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'oa_algo3_s6',
              role: 'cta',
              kicker: 'CEK KONDISI USAHAMU · OBEE ACADEMY',
              headline: 'Dari Nomor 1, 2, 3, atau 4 — Mana yang Masih Bocor di Usahamu?',
              body: 'Tulis angkanya di komentar! Mau benahi keempatnya bareng praktisi di kelas praktik UMKM atau undang workshop instansi? Cek obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Banyak pemilik usaha mengira tombol "Promosikan Postingan" adalah jalan pintas saat jualan lagi sepi. Padahal kalau fondasi toko onlinenya masih bocor, iklan justru bikin biaya makin bengkak.',
        '',
        'Di kelas praktik obee Academy (bagian dari ekosistem @obeecreatives), kami selalu sarankan menambal 4 lubang bocor di slide 2–5 dulu sebelum keluar uang untuk iklan.',
        '',
        '👇 Coba jujur di komentar: dari nomor 1, 2, 3, atau 4, mana yang paling terasa di usahamu minggu ini?',
        'Simpan postingan ini sebelum pasang iklan berikutnya, dan cek jadwal kelas praktik / modul UMKM di obeelinkhub.vercel.app/obeeacademy (WA 081335125277).',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // ALGO #4 — IG Story Interaktif 3 Frame 9:16 (Mengganti Story "Baca di Feed" yang Cuma 7–8 Views)
    {
      id: OBEE_ACADEMY_ALGO_SPRINT_IDS[3],
      brandName: safeBrandName,
      title:
        'ALGO #4 [IG STORY INTERAKTIF · 3 FRAME 9:16] · Stop Story "Baca di Feed" — Format Poll + Bedah Gratis Pemancing DM & Klik LinkHub',
      agentSource: 'copywriter',
      channel: 'Instagram Story',
      contentType:
        'Instagram Story Interaktif (3 Frame · 9:16 · Siap Visual Studio + Zona Aman Stiker IG)',
      mediaType: 'carousel',
      imageAspectRatio: '9:16',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '11:30',
      metadataSummary:
        'Sprint Algoritma #4 · Gantikan Story promosi kaku (7–8 views) dengan 3 Frame Interaktif Poll + Question Box + Link obeelinkhub.vercel.app/obeeacademy agar reach Story & DM naik tajam',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '9:16',
          slides: [
            {
              id: 'oa_algo4_s1',
              role: 'cover',
              kicker: 'POLL CEPAT UMKM · OBEE ACADEMY',
              headline: 'Minggu Ini Paling Bikin Pusing yang Mana?',
              body: 'Tap 1 pilihan di bawah — topik terbanyak bakal kami buatkan video praktik singkatnya minggu ini bareng @lalumahendra!',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
              storyStickerHint:
                '📊 Poll 3 Opsi: (1) Foto Produk HP · (2) Kemasan & Bio · (3) Skrip Closing WA',
            },
            {
              id: 'oa_algo4_s2',
              role: 'content',
              kicker: 'SESI BEDAH GRATIS · 3 AKUN',
              headline: 'Mau Profil IG atau Kemasan Produkmu Kami Bedah Singkat?',
              body: 'Tulis nama akun IG usahamu di kotak bawah. Tim praktisi obee Academy akan pilih 3 usaha untuk dikasih masukan perbaikan langsung!',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
              storyStickerHint: '💬 Question Box: "Tulis @akun_usahamu & jenis produknya di sini 👇"',
            },
            {
              id: 'oa_algo4_s3',
              role: 'cta',
              kicker: 'KELAS PRAKTIK & IN-HOUSE · OBEECREATIVES',
              headline: 'Belajar Praktik Langsung Bawa Karya, Bukan Sekadar Teori',
              body: 'Cek jadwal kelas publik UMKM, modul belajar, atau undang workshop in-house instansi/komunitas lewat 1 klik di bawah.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
              storyStickerHint:
                '🔗 Link: obeelinkhub.vercel.app/obeeacademy ("Kelas & Workshop obee Academy")',
            },
          ],
        },
      },
      body: [
        '🎯 KENAPA FORMAT INI DIPAKAI: Berdasarkan data Dasbor IG @obeeacademy, Story "Baca di feed" cuma menghasilkan 7–8 tayangan karena tidak ada interaksi tap. Format 3 Frame ini memancing tap Poll (Frame 1) → balasan Question Box (Frame 2) → klik LinkHub (Frame 3).',
        '',
        '=== FRAME 1 (Upload jam 11.30 WIB) ===',
        'Teks: Minggu ini paling bikin pusing yang mana? Tap 1 pilihan di bawah — topik terbanyak kami buatkan video praktiknya bareng @lalumahendra.',
        'Stiker IG: Poll (Foto Produk HP / Kemasan & Bio / Skrip Closing WA).',
        '',
        '=== FRAME 2 (Upload jeda 5 menit setelah Frame 1) ===',
        'Teks: Mau profil IG atau kemasan produkmu kami bedah singkat? Tulis @akun_usahamu di bawah, kami pilih 3 usaha minggu ini.',
        'Stiker IG: Question Box.',
        '',
        '=== FRAME 3 (Upload sore jam 16.30 WIB) ===',
        'Teks: Belajar praktik langsung bawa karya di obee Academy (bagian dari ekosistem obeecreatives). Cek kelas publik & undangan workshop in-house di link bawah.',
        'Stiker IG: Link → obeelinkhub.vercel.app/obeeacademy (Teks tombol: "Kelas & Workshop obee Academy").',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyBedahNyataQueue(brandName = 'obeeAcademy'): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandName.trim() || 'obeeAcademy';

  return [
    // BEDAH NYATA #1 — Carousel 6 Slide 4:5 (Keuangan UMKM + Lead Magnet ManyChat "FINANSIAL")
    {
      id: OBEE_ACADEMY_BEDAH_NYATA_IDS[0],
      brandName: safeBrandName,
      title:
        'BEDAH NYATA #1 [CAROUSEL 6 SLIDE · LEAD MAGNET] · Omzet Rp18 Juta/Bulan Tapi Rekening Selalu Kosong — Bedah 3 Titik Bocor Usaha Jasa',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Bedah Nyata + Lead Magnet FINANSIAL)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'FINANSIAL',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '10:30',
      metadataSummary:
        'Bedah Nyata UMKM #1 · Menutup celah pilar Keuangan/HPP sekaligus terhubung langsung ke ManyChat keyword "FINANSIAL" (Template Google Sheets Financial Dashboard Pro Jasa)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_bedah1_s1',
              role: 'cover',
              kicker: 'BEDAH NYATA UMKM · KEUANGAN',
              headline: 'Omzet Rp18 Juta/Bulan, Tapi Rekening Selalu Kosong?',
              body: 'Ini hasil bedah nyata 1 usaha jasa yang ramai orderan, tapi uangnya selalu habis entah ke mana.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_bedah1_s2',
              role: 'content',
              kicker: 'KONDISI AWAL · BEFORE',
              headline: 'Ramai Orderan, Tapi Uang Usaha & Pribadi Jadi Satu',
              body: 'Semua transfer klien masuk ke 1 rekening pribadi. Belanja operasional, keperluan rumah, dan modal tercampur tanpa catatan kas harian.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_bedah1_s3',
              role: 'content',
              kicker: 'TEMUAN BEDAH #1 & #2',
              headline: '2 Lubang Bocor yang Paling Sering Tak Terasa',
              body: '1. Pengeluaran kecil harian (transport, packing, pulsa, jajan kerja) tidak dicatat — terkumpul Rp2,4 juta/bulan.\n2. Tagihan klien belum lunas (piutang) tercecer di chat WA sehingga arus kas tersendat.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_bedah1_s4',
              role: 'content',
              kicker: 'TEMUAN BEDAH #3',
              headline: 'Harga Jasa Dipatok "Ikut Pasar", Bukan dari HPP Nyata',
              body: 'Saat biaya tenaga, waktu revisi, dan alat dihitung ulang, 2 paket terlarisnya ternyata cuma menyisakan margin 11%. Sibuk terus, tapi tidak ada laba.',
              slideBgTone: 'brand-soft',
              photoLayout: 'glass-card',
            },
            {
              id: 'oa_bedah1_s5',
              role: 'content',
              kicker: 'HASIL AFTER · 30 HARI RAPI',
              headline: '3 Perubahan Sederhana yang Langsung Terasa',
              body: '• Pisahkan rekening kas usaha & rekening pribadi.\n• Catat pemasukan, biaya, dan piutang di 1 dashboard otomatis tiap sore (cukup 3 menit).\n• Rapikan paket bundling: sisa kas bersih langsung naik Rp3,8 juta di bulan pertama.',
              slideBgTone: 'brand-primary',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_bedah1_s6',
              role: 'cta',
              kicker: 'TEMPLATE GRATIS · OBEE ACADEMY',
              headline: 'Mau Template Financial Dashboard yang Dipakai di Bedah Ini?',
              body: 'Komen "FINANSIAL" di bawah — kami kirim langsung link salin Google Sheets-nya ke DM-mu gratis!',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Banyak pemilik usaha jasa dan UMKM merasa jualannya laris setiap minggu, tapi begitu akhir bulan bingung kenapa saldo rekening tetap tipis.',
        '',
        'Dari hasil bedah nyata di slide 2–5, masalahnya hampir selalu bukan karena kurang pembeli — melainkan 3 lubang bocor yang tidak pernah terlihat karena tidak ada catatan arus kas yang rapi.',
        '',
        'Supaya kamu nggak perlu bikin tabel dari nol, kami sudah siapkan Template Google Sheets "Financial Dashboard Pro Jasa" siap pakai (tinggal klik Buat Salinan ke Google Drive kamu).',
        '',
        '👇 Komen "FINANSIAL" di bawah, nanti link template-nya langsung kami kirim ke DM kamu!',
        'Simpan postingan ini biar bisa dicek ulang sore nanti saat tutup kas.',
        '',
        '#obeeAcademy #KeuanganUMKM #ArusKasUMKM #TipsBisnisUMKM #BelajarBisnisPraktik',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // BEDAH NYATA #2 — Reels 9:16 Discovery + TikTok (Bedah Kemasan Before–After 45 Detik)
    {
      id: OBEE_ACADEMY_BEDAH_NYATA_IDS[1],
      brandName: safeBrandName,
      title:
        'BEDAH NYATA #2 [REELS 9:16 · IG + TIKTOK] · Bedah Kemasan UMKM dalam 45 Detik: Produk Rp25rb Naik Kelas Jadi Rp45rb Tanpa Ganti Isi',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels & TikTok 9:16 Bedah Nyata Before-After (40–45 dtk · Siap Auto-Webhook IG Reels + TikTok)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 42,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'BEDAH',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:00',
      metadataSummary:
        'Bedah Nyata UMKM #2 · Video 9:16 Before-After Kemasan untuk menjangkau Non-Followers di IG Reels & TikTok sekaligus memancing DM/komentar studi kasus',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'BEDAH NYATA UMKM · 45 DETIK',
          headline: 'Produk Rp25rb Naik Jadi Rp45rb Tanpa Ganti Isi',
          subcopy: '3 perbaikan kemasan kecil yang bikin produk terlihat layak harga mahal.',
          ctaText: 'Komen "BEDAH" + produkmu',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 52,
          bgTextTone: 'light',
        },
      },
      body: [
        'Produk UMKM sering kalah mahal bukan karena rasanya kalah enak — tapi karena kemasannya bikin pembeli ragu di 3 detik pertama.',
        '',
        'Di video 45 detik ini, kami bedah nyata 3 perubahan kecil pada kemasan (hierarki judul, 1 janji rasa utama, dan ruang lega + cahaya foto) yang langsung menaikkan kesan nilai produk tanpa perlu ganti bahan.',
        '',
        '👇 Pengin kemasan atau foto produk usahamu ikut dibedah di episode berikutnya? Komen "BEDAH" + sebutkan produkmu di bawah!',
        '',
        '=== NASKAH REELS & TIKTOK (42 DETIK) ===',
        '[3 PILIHAN A/B HOOK 0–3 DETIK]',
        '• Varian A (Utama): "Produknya sama persis, isinya nggak berubah — tapi kok yang kanan bisa dijual Rp45 ribu dan yang kiri ditawar Rp20 ribu?"',
        '• Varian B (Kontra-Intuitif): "Berhenti banting harga dulu. Cek 3 detail kecil di kemasan produkmu ini — biasanya di sinilah alasan pembeli menganggap produkmu murah."',
        '• Varian C (Bedah Kasus): "Kemarin ada UMKM kuliner kirim kemasan ini ke obee Academy. Kami cuma ubah 3 hal dalam 15 menit, lihat bedanya."',
        '',
        '[00:03–00:13 · MASALAH BEFORE]',
        'Visual: Close-up kemasan awal (stiker ramai, font kecil semua, warna tabrakan).',
        'Narasi: "Lihat kemasan awal ini. Semua informasi dimasukkan di depan — nama brand, komposisi, nomor WA, sampai alamat — pakai ukuran huruf yang hampir sama. Dari jarak 1 meter, pembeli bingung ini jualan apa."',
        '',
        '[00:13–00:32 · 3 PERBAIKAN NYATA AFTER]',
        'Visual: Split screen Before vs After + tanda panah oranye di tiap poin.',
        'Narasi: "Kami ubah 3 hal saja. Pertama, besarkan NAMA PRODUK supaya terbaca jelas dalam 2 detik. Kedua, pilih 1 nilai jual utama di depan — sisanya pindahkan ke belakang. Ketiga, beri ruang kosong yang lega dan foto ulang dekat jendela tanpa lampu kuning."',
        '',
        '[00:32–00:42 · HASIL & CTA]',
        'Visual: Tampilkan foto hasil akhir kemasan terlihat premium + teks layar "Komen BEDAH".',
        'Narasi: "Hasilnya? Tanpa ganti resep dan tanpa cetak mahal, kesan produknya langsung naik kelas. Mau kemasan usahamu dibedah juga? Komen BEDAH + produkmu sekarang!"',
        '',
        '#obeeAcademy #BedahKemasanUMKM #BrandingUMKM #KemasanProduk #NaikKelasUMKM',
      ].join('\n'),
      tiktokCaption:
        'Isi produknya sama persis, tapi kenapa yang satu berani jual Rp45rb dan yang satu sering ditawar Rp20rb? Ini 3 perbaikan kemasan sederhana hasil bedah nyata UMKM. Mau kemasan produkmu ikut dibedah? Komen "BEDAH" + produkmu ya! #obeeAcademy #UMKMNaikKelas #KemasanProduk #TipsJualan #BrandingUMKM',
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyAuditRecommendedQueue(
  brandName = 'obeeAcademy'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandName.trim() || 'obeeAcademy';

  return [
    // AUDIT #1 — Pilar: Bedah Kasus Before-After (35%) · Studi Kasus Resmi Garvinoes Watch Co. (Katalog Polos vs Lighting Studio)
    {
      id: OBEE_ACADEMY_AUDIT_PACK_IDS[0],
      brandName: safeBrandName,
      title:
        'AUDIT #1 [BEDAH KASUS GARVINOES · 6 SLIDE] · PRODUK SAMA, KENAPA NILAINYA BEDA?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Bedah Kasus Resmi Garvinoes Watch Co. · Palet 60/25/15)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'FOTO',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '10:30',
      metadataSummary:
        'Rekomendasi Audit #1 (Opsi 1 Jujur) · Bedah Kasus Resmi Garvinoes Watch Co. (Katalog Polos vs Pencahayaan Berdimensi & Unboxing Kemasan) dengan 4 foto studio asli terpasang di slide + Checklist 3 Foto Wajib Produk',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud1_s1',
              role: 'cover',
              kicker: 'BEDAH KASUS RESMI · GARVINOES WATCH CO.',
              headline: 'PRODUK SAMA, KENAPA NILAINYA BEDA?',
              body: 'Jam kayu yang sama persis — bedah 3 perbedaan visual yang bikin produk terlihat layak harga lebih tinggi.',
              photoDataUrl: '/assets/aistudio/BOX_80cbb21b.jpg',
              secondaryPhotoDataUrl: '/assets/aistudio/Garvinoes_Black_2_442aff34.jpg',
              beforeLabel: 'KATALOG POLOS',
              afterLabel: 'LIGHTING BERDIMENSI',
              photoLayout: 'before-after',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'oa_aud1_s2',
              role: 'content',
              kicker: 'FOTO #1 · KATALOG PUTIH POLOS',
              headline: 'Aman untuk Marketplace, Tapi Kurang Bikin Berhenti Scroll',
              body: 'Foto latar putih bersih tetap penting agar bentuk produk & kemasan jelas. Tapi di feed IG atau iklan, cahaya yang terlalu rata membuat tekstur kayu & kesan eksklusif belum terasa maksimal.',
              photoDataUrl: '/assets/aistudio/BOX_80cbb21b.jpg',
              photoLayout: 'split-bottom',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'oa_aud1_s3',
              role: 'content',
              kicker: 'FOTO #2 · ARAH CAHAYA & DIMENSI',
              headline: 'Ubah Arah Cahaya & Latar, Detail Produk Langsung Naik Kelas',
              body: 'Produknya 100% sama. Begitu pencahayaan diarahkan untuk menonjolkan tepi (rim-light) di atas latar gradasi bersih, serat kayu hitam, bezel, dan jarum jam langsung tajam tanpa perlu ramai properti.',
              photoDataUrl: '/assets/aistudio/Garvinoes_Black_2_442aff34.jpg',
              photoLayout: 'split-bottom',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'oa_aud1_s4',
              role: 'content',
              kicker: 'FOTO #3 · STORYTELLING KEMASAN & BUKTI RESMI',
              headline: 'Tampilkan Kemasan Terbuka Agar Pembeli Makin Yakin',
              body: 'Membuka kotak bambu memperlihatkan tekstur bantal goni & kualitas kado sekaligus. Di 120+ proyek studio Obeecreatives sejak 2021 (termasuk Garvinoes Watch Co. & Cuka Apel Albariqi), visual terarah mendorong hingga +210% saves dan +312% engagement.',
              photoDataUrl: '/assets/aistudio/Mocha_Medsos_0e4eab03.png',
              photoLayout: 'split-bottom',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'oa_aud1_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · CHECKLIST 3 FOTO WAJIB',
              headline: '3 Jenis Foto Wajib yang Harus Dimiliki 1 Produk Utama',
              body: '1. Foto Katalog Bersih: latar polos terang untuk marketplace & detail bentuk.\n2. Foto Hero Berdimensi: cahaya dari 1 arah (jendela/lampu) agar tekstur & kontras menonjol.\n3. Foto Kemasan Terbuka: tunjukkan isi + detail kemasan untuk menghilangkan ragu sebelum checkout.',
              photoDataUrl: '/assets/aistudio/Garvinoes_85e0a428.png',
              photoLayout: 'split-bottom',
              slideBgTone: 'brand-soft',
            },
            {
              id: 'oa_aud1_s6',
              role: 'cta',
              kicker: 'KELAS PRAKTIK & STUDIO · OBEE ACADEMY',
              headline: 'Simpan Checklist Ini — Mau Belajar Tekniknya atau Terima Beres?',
              body: '• Mau belajar arah cahaya & komposisi langsung praktik bersama praktisi? Komen "FOTO" (Tangga 1 B2C).\n• Brand mapan butuh foto komersial & pendampingan visual studio? Tersedia Obeecreatives mulai Rp3,5 Jt (Tangga 3) di obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Coba perhatikan Slide 1: jam tangan kayu di kiri dan kanan adalah produk yang 100% sama persis (studi kasus resmi Garvinoes Watch Co. dari 120+ proyek studio Obeecreatives sejak 2021).',
        '',
        'Foto katalog latar putih polos tetap berguna untuk etalase marketplace. Tapi saat dipakai untuk membangun persepsi nilai di Instagram atau iklan, arah cahaya, kontras latar, dan cara menampilkan kemasan terbuka menentukan apakah pembeli melihat produkmu "biasa saja" atau "layak harga lebih tinggi" (terbukti pada pendampingan resmi studio kami hingga +210% saves dan +312% engagement).',
        '',
        '✅ Output Praktik di Slide 5: Simpan Checklist 3 Jenis Foto Wajib (Katalog Bersih + Foto Hero Berdimensi + Foto Kemasan Terbuka) lalu cek mana yang belum ada di produk utamamu minggu ini.',
        '',
        '👇 Mau praktik langsung menata cahaya & komposisi bareng praktisi di kelas obeeAcademy? Komen "FOTO" di bawah.',
        'Untuk brand mapan (kriya, fashion, skincare, F&B, jasa) yang ingin produksi visual komersial terima beres, tersedia layanan pendampingan studio Obeecreatives mulai Rp3,5 Jt di obeelinkhub.vercel.app/obeeacademy.',
        '',
        '#obeeAcademy #BedahVisualUMKM #FotoProduk #Garvinoes #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // AUDIT #2 — Pilar: Cuplikan Live obeeAcademy (25%) · Menutup BOLONG B2B (QR, Polling, Bedah Karya)
    {
      id: OBEE_ACADEMY_AUDIT_PACK_IDS[1],
      brandName: safeBrandName,
      title:
        'AUDIT #2 [CUPLIKAN LIVE CLASS · BUKTI B2B] · KELAS UMKM: PULANG BAWA KARYA NYATA',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Cuplikan Live Class Interaktif & Bukti B2B)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'WORKSHOP',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '11:00',
      metadataSummary:
        'Rekomendasi Audit #2 · Menutup BOLONG B2B & menambah porsi pilar Cuplikan Live obeeAcademy (target 25%) dengan bukti nyata scan QR obeeacademy.vercel.app, polling real-time, bedah karya, & lembar kerja peserta',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud2_s1',
              role: 'cover',
              kicker: 'CUPLIKAN LIVE CLASS · OBEE ACADEMY',
              headline: 'KELAS UMKM: PULANG BAWA KARYA NYATA',
              body: 'Suasana kelas interaktif real-time via obeeacademy.vercel.app — bukan sekadar duduk dengar slide.',
              slideBgTone: 'brand-soft',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_aud2_s2',
              role: 'content',
              kicker: 'BUKTI #1 · SCAN QR DI HP PESERTA',
              headline: 'Slide & Lembar Kerja Langsung Terbuka di HP Peserta',
              body: 'Begitu sesi dibuka, seluruh peserta scan QR ke obeeacademy.vercel.app. Materi praktik dan lembar kerja langsung tersimpan di HP — bukan sekadar foto proyektor dari kursi belakang.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud2_s3',
              role: 'content',
              kicker: 'BUKTI #2 · POLLING & PAPAN KOLABORATIF',
              headline: 'Kendala Nyata Peserta Dipetakan Live di Layar Utama',
              body: 'Lewat polling real-time dan papan tulis kolaboratif, praktisi langsung memetakan masalah utama peserta di ruangan — dari foto produk, kemasan, skrip WA, hingga hitung HPP.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud2_s4',
              role: 'content',
              kicker: 'BUKTI #3 · BEDAH KARYA LANGSUNG',
              headline: 'Profil, Kemasan & Foto Usaha Peserta Diperbaiki Saat Itu Juga',
              body: 'Dipandu langsung oleh praktisi studio Obeecreatives (120+ brand, 12+ modul), peserta dari berbagai sektor — F&B, kriya, fashion, skincare, hingga jasa — mendapatkan revisi konkret di layar utama.',
              slideBgTone: 'brand-primary',
              photoLayout: 'glass-card',
            },
            {
              id: 'oa_aud2_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · LEMBAR KERJA PESERTA',
              headline: 'Pulang Membawa Karya Siap Pakai, Bukan Catatan Teori',
              body: 'Output terukur di akhir sesi:\n• 1 foto produk HP atau draf perbaikan kemasan.\n• 4 baris bio IG & 1 skrip follow-up WA siap salin.\n• 1 lembar kerja hitung HPP & arus kas 1 halaman.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud2_s6',
              role: 'cta',
              kicker: 'IN-HOUSE WORKSHOP & PARTNERUP · B2B',
              headline: 'Undang Kelas Praktik Interaktif Ini ke Instansi atau Komunitas Anda',
              body: 'Tersedia In-House Workshop (Rp5–50 Jt+) & Seri PartnerUp 6 Sesi untuk Dinas Koperasi/UMKM, CSR Bank/BUMN, Gekrafs, TDA, HIPMI, Kampus & Inkubator. Komen "WORKSHOP" atau cek obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Di obeeAcademy, peserta tidak datang untuk duduk pasif mendengar teori seminar berjam-jam lalu pulang hanya membawa catatan.',
        '',
        'Lewat platform kelas interaktif obeeacademy.vercel.app, setiap peserta langsung scan QR dari HP masing-masing, mengisi polling real-time, mengerjakan lembar kerja praktik, hingga karya usahanya dibedah langsung oleh praktisi studio Obeecreatives di layar utama.',
        '',
        '📌 WAJIB VISUAL SEBELUM PUBLISH: Gunakan foto asli suasana Live Class (Slide 1), foto close-up peserta scan QR obeeacademy.vercel.app (Slide 2), tangkapan layar polling/papan kolaboratif (Slide 3), momen bedah karya di proyektor (Slide 4), dan contoh lembar kerja/logo mitra resmi jika ada izin tayang (Slide 5).',
        '',
        '🏢 Untuk panitia Dinas Koperasi/UMKM, tim CSR Bank/BUMN, Gekrafs, TDA, HIPMI, Kampus, atau Inkubator yang sedang menyusun program pembinaan UMKM berbasis hasil nyata:',
        'Tersedia format In-House Workshop (Rp5–50 Jt+) dan Seri PartnerUp 6 Sesi.',
        '👇 Komen "WORKSHOP" atau hubungi kami lewat obeelinkhub.vercel.app/obeeacademy (WA 081335125277) untuk menerima profil program & silabus.',
        '',
        '#obeeAcademy #WorkshopUMKM #PelatihanUMKM #PendampinganUMKM #PartnerUp',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // AUDIT #3 — Pilar: Jadwal Kelas & B2B Offer (10%) · Kurikulum End-to-End & TOR Output Wajib
    {
      id: OBEE_ACADEMY_AUDIT_PACK_IDS[2],
      brandName: safeBrandName,
      title:
        'AUDIT #3 [JADWAL KELAS & B2B OFFER · 6 SLIDE] · PELATIHAN UMKM SELESAI, OMZET TETAP SAMA?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Jadwal Kelas & Penawaran B2B PartnerUp)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'PARTNERUP',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '10:00',
      metadataSummary:
        'Rekomendasi Audit #3 · Menutup bolong pilar Jadwal Kelas & B2B Offer (target 10%) + memperkenalkan kurikulum end-to-end (Foto, Kemasan, Konten, Closing WA, Laporan Keuangan 1 Halaman) serta Checklist 5 Output Wajib TOR',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud3_s1',
              role: 'cover',
              kicker: 'JADWAL KELAS & PROGRAM B2B · OBEE ACADEMY',
              headline: 'PELATIHAN UMKM SELESAI, OMZET TETAP SAMA?',
              body: 'Kenapa pelatihan berbasis teori jarang berdampak — dan 5 output wajib yang kami pakai di Seri PartnerUp.',
              slideBgTone: 'brand-soft',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_aud3_s2',
              role: 'content',
              kicker: 'TEMUAN DI 120+ PENDAMPINGAN BRAND',
              headline: 'Peserta Pulang Bawa Sertifikat, Tapi Bingung Mulai dari Mana',
              body: 'Pelatihan yang terpotong-potong membuat UMKM kesulitan praktik: foto rapi tapi kemasan membingungkan, atau konten ramai tapi tidak punya skrip closing WA dan hitungan HPP yang sehat.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud3_s3',
              role: 'content',
              kicker: 'KURIKULUM END-TO-END · 12+ MODUL PRAKTIK',
              headline: '2 Jalur Praktik dari Visual hingga Laporan Keuangan',
              body: '• Jalur Visual, Fotografi & Konten: Foto Produk HP + Kemasan + Konten Siap Posting.\n• Jalur Omzet, Penjualan & Keuangan (PartnerUp): Skrip Closing WA + Hitung HPP & Laporan Keuangan 1 Halaman.',
              slideBgTone: 'brand-primary',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud3_s4',
              role: 'content',
              kicker: 'PILIHAN FORMAT · B2B & PUBLIK B2C',
              headline: 'Tersedia untuk Instansi, Komunitas, dan Pemilik Usaha',
              body: '• In-House Workshop B2B (Rp5–50 Jt+): kelas intensif interaktif via obeeacademy.vercel.app.\n• Seri PartnerUp 6 Sesi: pendampingan bertahap end-to-end.\n• Kelas Publik B2C: untuk founder F&B, kriya, fashion, skincare & jasa.',
              slideBgTone: 'brand-soft',
              photoLayout: 'glass-card',
            },
            {
              id: 'oa_aud3_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · CHECKLIST 5 OUTPUT WAJIB TOR',
              headline: 'Checklist 5 Karya Wajib Sebelum Kelas Dinyatakan Selesai',
              body: '1. Minimal 1 foto produk HP siap katalog.\n2. Arahan revisi kemasan & 4 baris bio profil.\n3. 1 draf konten jualan siap tayang.\n4. 1 skrip balas chat & closing WA siap salin.\n5. 1 lembar hitung HPP & Laporan Keuangan 1 Halaman.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud3_s6',
              role: 'cta',
              kicker: 'SILABUS & JADWAL TERDEKAT · OBEE ACADEMY',
              headline: 'Minta Silabus Seri PartnerUp 6 Sesi atau Cek Jadwal Kelas Publik',
              body: 'Panitia Dinas, CSR Bank/BUMN, Gekrafs, TDA, HIPMI & Kampus: komen "PARTNERUP" untuk silabus & penawaran In-House Workshop (Rp5–50 Jt+). Founder UMKM: daftar kelas publik di obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Salah satu keluhan paling sering dari penyelenggara program pembinaan UMKM maupun pemilik usaha sendiri: pelatihan sudah berjalan berkali-kali, tapi setelah acara selesai praktik dan omzetnya tetap sama.',
        '',
        'Di obeeAcademy (didukung praktisi studio Obeecreatives sejak 2021 dengan 120+ brand & 12+ modul praktik), kami menyusun kurikulum end-to-end dalam 2 jalur utama: Visual/Fotografi/Konten + Jalur Omzet/Penjualan/Keuangan PartnerUp (Foto Produk + Kemasan + Konten + Closing WA + Laporan Keuangan 1 Halaman).',
        '',
        '✅ Output Praktik di Slide 5: Simpan Checklist 5 Output Wajib yang bisa langsung dipakai panitia instansi untuk menyusun TOR pelatihan UMKM, sekaligus jadi bahan cek mandiri bagi pemilik usaha jasa, fashion, skincare, kriya, maupun F&B.',
        '',
        '📌 WAJIB VISUAL SEBELUM PUBLISH: Gunakan foto nyata suasana ruang kelas praktik obeeAcademy di Slide 1 & Slide 4 (konsisten palet 60% Cream, 25% Navy, 15% Orange).',
        '',
        '👇 Untuk Dinas Koperasi/UMKM, CSR Bank/BUMN, Gekrafs, TDA, HIPMI, Kampus & Inkubator: komen "PARTNERUP" untuk menerima silabus Seri PartnerUp 6 Sesi & proposal In-House Workshop (Rp5–50 Jt+).',
        'Untuk pemilik usaha yang ingin ikut kelas publik terdekat, cek jadwalnya di obeelinkhub.vercel.app/obeeacademy.',
        '',
        '#obeeAcademy #SeriPartnerUp #InHouseWorkshopUMKM #CSRUMKM #BelajarBisnisPraktik',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyAuditPart2Queue(
  brandName = 'obeeAcademy'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandName.trim() || 'obeeAcademy';

  return [
    // AUDIT #4 — Pilar: Bedah Kasus Before-After (35%) · Kemasan Non-F&B (Skincare/Fashion/Kriya)
    {
      id: OBEE_ACADEMY_AUDIT_PART2_IDS[0],
      brandName: safeBrandName,
      title:
        'AUDIT #4 [BEDAH KASUS BEFORE-AFTER · 6 SLIDE] · KEMASAN BAGUS, TAPI PEMBELI BINGUNG?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Bedah Kemasan Before-After · Palet 60/25/15)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'KEMASAN',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(7),
      scheduledTime: '10:30',
      metadataSummary:
        'Rekomendasi Audit #4 · Memperkuat pilar Bedah Kasus Before-After (target 35%) untuk segmen kriya, skincare, fashion & herbal + Checklist 4 Tes Kemasan 3 Detik',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud4_s1',
              role: 'cover',
              kicker: 'BEDAH KASUS BEFORE-AFTER · KEMASAN',
              headline: 'KEMASAN BAGUS, TAPI PEMBELI BINGUNG?',
              body: 'Bedah nyata kesalahan hierarki label pada produk kriya, skincare, fashion & herbal.',
              slideBgTone: 'brand-soft',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_aud4_s2',
              role: 'content',
              kicker: 'KONDISI BEFORE · TERLALU RAMAI',
              headline: 'Semua Info Ditumpuk di Depan dengan Ukuran Huruf Sama',
              body: 'Nama brand, manfaat, komposisi, nomor WA, sampai alamat dijejalkan di sisi depan. Dari jarak 1 meter, mata calon pembeli lelah dan langsung lewat ke produk sebelah.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud4_s3',
              role: 'content',
              kicker: 'BEHIND THE LENS · PENATAAN PRAKTISI',
              headline: 'Tarik 1 Pesan Utama ke Depan, Sisanya Pindah ke Belakang',
              body: 'Di studio Obeecreatives (120+ proyek brand sejak 2021), revisi kemasan selalu dimulai dari hierarki baca: 1) Ini produk apa, 2) Untuk siapa/varian apa, 3) Ruang kosong minimal 30% agar tampak lega.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud4_s4',
              role: 'content',
              kicker: 'HASIL AFTER · STUDI KASUS RESMI',
              headline: 'Kesan Profesional Naik Tanpa Harus Ganti Isi Produk',
              body: 'Pendekatan visual & kemasan terstruktur seperti pada studi kasus resmi Garvinoes Watch Co. dan Cuka Apel Albariqi membantu brand lokal tampil sejajar di etalase (+210% saves, +312% engagement).',
              slideBgTone: 'brand-primary',
              photoLayout: 'glass-card',
            },
            {
              id: 'oa_aud4_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · TES KEMASAN 3 DETIK',
              headline: 'Checklist 4 Tes Kemasan yang Bisa Dicek Sendiri Hari Ini',
              body: '1. Taruh produk jarak 1 meter: jenis produk terbaca dalam 3 detik?\n2. Cukup 1 janji utama di sisi depan (komposisi & kontak pindah ke belakang).\n3. Warna teks kontras kuat terhadap warna botol/kotak/pouch.\n4. Nama varian/ukuran langsung jelas saat difoto dengan HP.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud4_s6',
              role: 'cta',
              kicker: 'KELAS PRAKTIK & STUDIO · OBEE ACADEMY',
              headline: 'Simpan Checklist Ini — Mau Kemasan Produkmu Dibedah Langsung?',
              body: 'Komen "KEMASAN" untuk jadwal kelas praktik branding & kemasan (Tangga 1 B2C). Brand mapan butuh pengerjaan desain lengkap? Konsultasi studio Obeecreatives mulai Rp3,5 Jt (obeelinkhub.vercel.app/obeeacademy).',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Banyak pemilik usaha skincare, fashion, kriya, maupun herbal sudah keluar biaya cetak kemasan, tapi saat dipajang di rak atau difoto untuk katalog, calon pembeli masih ragu ini produk apa dan bedanya di mana.',
        '',
        'Di studio Obeecreatives (berpengalaman menangani 120+ proyek brand sejak 2021, termasuk studi kasus resmi Garvinoes Watch Co. dan Cuka Apel Albariqi dengan capaian +210% saves dan +312% engagement), masalahnya hampir selalu di hierarki baca — bukan karena kurang ornamen.',
        '',
        '📌 WAJIB VISUAL SEBELUM PUBLISH: Gunakan foto nyata kemasan Before-After (utamakan kategori kriya/jam tangan/skincare/herbal agar tidak dominan F&B) di Slide 1, 2, 4 dan foto Behind-the-Lens tangan praktisi menata kemasan di meja studio pada Slide 3.',
        '',
        '✅ Output Praktik di Slide 5: Langsung lakukan Checklist 4 Tes Kemasan 3 Detik ke produkmu hari ini.',
        '👇 Komen "KEMASAN" untuk info kelas praktik visual & kemasan obeeAcademy, atau cek layanan pendampingan studio Obeecreatives mulai Rp3,5 Jt di obeelinkhub.vercel.app/obeeacademy.',
        '',
        '#obeeAcademy #KemasanUMKM #BedahKemasan #BrandingUMKM #Obeecreatives',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // AUDIT #5 — Pilar: Framework 1 Halaman (20%) · Jalur Keuangan PartnerUp + Lead Magnet FINANSIAL
    {
      id: OBEE_ACADEMY_AUDIT_PART2_IDS[1],
      brandName: safeBrandName,
      title:
        'AUDIT #5 [FRAMEWORK 1 HALAMAN · KEUANGAN PARTNERUP] · RAMAI ORDERAN, TAPI KAS SELALU TIPIS?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Framework Laporan Keuangan 1 Halaman · Palet 60/25/15)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'FINANSIAL',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '10:30',
      metadataSummary:
        'Rekomendasi Audit #5 · Mengisi pilar Framework 1 Halaman (20%) untuk jalur Kurikulum Omzet/Keuangan PartnerUp (Laporan Keuangan 1 Halaman & HPP) + terhubung ke lead magnet Google Sheets "FINANSIAL"',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud5_s1',
              role: 'cover',
              kicker: 'FRAMEWORK 1 HALAMAN · KEUANGAN PARTNERUP',
              headline: 'RAMAI ORDERAN, TAPI KAS SELALU TIPIS?',
              body: 'Panduan Laporan Keuangan 1 Halaman untuk pemilik usaha jasa, fashion, kriya & F&B.',
              slideBgTone: 'brand-soft',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'oa_aud5_s2',
              role: 'content',
              kicker: 'AKAR MASALAH · OMZET BUKAN LABA',
              headline: 'Uang Masuk Terlihat Ramai, Tapi Modal & Belanja Pribadi Tercampur',
              body: 'Tanpa catatan sederhana, uang modal untuk produksi bulan depan sering ikut terpakai. Akhirnya usaha sibuk kirim pesanan, tapi selalu bingung saat harus restok atau bayar operasional.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud5_s3',
              role: 'content',
              kicker: 'LANGKAH 1 · HITUNG HPP SEBELUM KASIH DISKON',
              headline: 'Jangan Patok Harga Cuma "Ikut Sebelah"',
              body: 'Masukkan seluruh komponen nyata ke HPP: bahan baku/kemasan, ongkos kirim masuk, biaya tenaga/revisi, serta biaya admin platform. Dari situ baru terlihat batas aman margin sebelum membuat promo.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud5_s4',
              role: 'content',
              kicker: 'LANGKAH 2 · STRUKTUR LAPORAN KEUANGAN 1 HALAMAN',
              headline: 'Cukup Pantau 4 Kotak Wajib Ini Setiap Akhir Pekan',
              body: '1. Total Kas Masuk (omzet yang benar-benar sudah dibayar).\n2. Total HPP & Bahan Langsung.\n3. Biaya Operasional Tetap (listrik, internet, gaji, sewa).\n4. Daftar Piutang (tagihan klien yang belum lunas).',
              slideBgTone: 'brand-primary',
              photoLayout: 'glass-card',
            },
            {
              id: 'oa_aud5_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · LEMBAR KERJA SIAP PAKAI',
              headline: 'Rumus Cepat Cek Kesehatan Kas Usahamu Sore Ini',
              body: '• Pisahkan 1 rekening khusus kas usaha.\n• Laba Kotor = Kas Masuk − HPP Langsung.\n• Laba Bersih = Laba Kotor − Biaya Operasional.\n• Sisihkan dana cadangan restok sebelum menarik gaji pemilik usaha.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud5_s6',
              role: 'cta',
              kicker: 'TEMPLATE & JALUR PARTNERUP · OBEE ACADEMY',
              headline: 'Mau Template Lembar Kerja Keuangan yang Langsung Bisa Disalin?',
              body: 'Komen "FINANSIAL" untuk mendapatkan link salin Google Sheets gratis (Tangga 1 B2C). Instansi/komunitas ingin modul keuangan praktis dalam Seri PartnerUp 6 Sesi? Cek obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Salah satu bagian paling krusial di kurikulum Jalur Omzet, Penjualan & Keuangan (PartnerUp) obeeAcademy adalah membantu pemilik usaha berhenti menebak-nebak untung dari sisa saldo rekening pribadi.',
        '',
        'Nggak perlu langsung bikin pembukuan akuntansi yang rumit. Mulai dari Framework Laporan Keuangan 1 Halaman di slide 3–5: hitung HPP nyata, pisahkan rekening usaha, dan pantau 4 kotak kas wajib setiap pekan.',
        '',
        '📌 WAJIB VISUAL SEBELUM PUBLISH: Gunakan foto nyata meja kerja rapi dengan laptop/lembar kerja Laporan Keuangan 1 Halaman & kalkulator (bukan ilustrasi gelap, pastikan proporsi 60% Warm Cream, 25% Deep Navy, 15% Warm Orange).',
        '',
        '✅ Output Praktik di Slide 5: Langsung praktikkan rumus cek kas & pisah pos sore ini.',
        '👇 Komen "FINANSIAL" di bawah untuk mendapatkan link salin Template Google Sheets "Financial Dashboard Pro Jasa" gratis langsung ke DM kamu!',
        'Untuk Dinas/CSR/Komunitas yang ingin memasukkan modul hitung HPP & Laporan Keuangan 1 Halaman ke pelatihan UMKM (In-House Workshop Rp5–50 Jt+ / Seri PartnerUp 6 Sesi), kunjungi obeelinkhub.vercel.app/obeeacademy.',
        '',
        '#obeeAcademy #LaporanKeuanganUMKM #HitungHPP #SeriPartnerUp #KeuanganUMKM',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // AUDIT #6 — Pilar: Cerita Praktisi POV (10%) · Reels 9:16 Behind-the-Lens + Live Class (IG Reels + TikTok)
    {
      id: OBEE_ACADEMY_AUDIT_PART2_IDS[2],
      brandName: safeBrandName,
      title:
        'AUDIT #6 [CERITA PRAKTISI POV · REELS 9:16 IG + TIKTOK] · KENAPA 120+ BRAND MULAI DARI PRAKTIK?',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels & TikTok 9:16 Cerita Praktisi POV · Behind-the-Lens & Live Class (38–42 dtk · Auto-Webhook IG + TikTok)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 40,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'KELAS',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:00',
      metadataSummary:
        'Rekomendasi Audit #6 · Mengisi pilar Cerita Praktisi POV (10%) + memecah dominasi Carousel di grid dengan Reels 9:16 Behind-the-Lens & Live Class (siap auto-webhook IG Reels + TikTok)',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'PRAKTISI POV · OBEECREATIVES × OBEE ACADEMY',
          headline: 'KENAPA 120+ BRAND MULAI DARI PRAKTIK?',
          subcopy: 'Catatan lapangan sejak 2021: bedanya seminar teori vs pulang bawa karya nyata.',
          ctaText: 'Komen "KELAS" untuk jadwal terdekat',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 50,
          bgTextTone: 'light',
        },
      },
      body: [
        'Sejak 2021 mendampingi 120+ proyek brand di studio Obeecreatives, satu pola selalu berulang: pemilik usaha tidak kekurangan motivasi atau teori seminar — mereka butuh pendampingan praktik yang langsung menghasilkan karya nyata.',
        '',
        'Itulah alasan obeeAcademy dibangun dengan sistem kelas interaktif real-time (obeeacademy.vercel.app) dan 12+ modul end-to-end: dari Foto Produk HP, Kemasan, Konten, Skrip Closing WA, sampai Laporan Keuangan 1 Halaman.',
        '',
        '📌 WAJIB VISUAL VIDEO SEBELUM PUBLISH: Rekam B-roll nyata (1) tangan praktisi atur lampu & produk di studio (Behind-the-Lens), (2) Before-After foto HP nyata, dan (3) suasana peserta Live Class scan QR & bedah karya di layar utama.',
        '',
        '=== NASKAH REELS & TIKTOK (40 DETIK · 3 VARIAN A/B HOOK) ===',
        '[PILIHAN A/B HOOK 0–3 DETIK]',
        '• Varian A (Utama · 6 kata): "Kenapa 120+ brand mulai dari praktik?"',
        '• Varian B (Masalah Nyata): "Sudah ikut banyak seminar, tapi bingung mulai?"',
        '• Varian C (Behind-the-Lens): "Ini yang terjadi di balik meja studio kami."',
        '',
        '[00:03–00:14 · CERITA LAPANGAN PRAKTISI]',
        'Visual: Behind-the-Lens tangan praktisi menata pencahayaan & produk kriya/herbal di meja studio.',
        'Narasi: "Sejak 2021 menangani lebih dari 120 proyek brand di Obeecreatives, kami sering ketemu pemilik usaha yang catatannya penuh dari seminar, tapi foto produknya, bio IG-nya, dan hitungan HPP-nya belum berubah sama sekali."',
        '',
        '[00:14–00:28 · SOLUSI PRACTICE OVER THEORY]',
        'Visual: Potongan suasana Live Class obeeAcademy — peserta scan QR obeeacademy.vercel.app di HP, layar polling, & bedah karya.',
        'Narasi: "Karena itu di obeeAcademy, peserta tidak cuma duduk dengar slide. Mereka scan QR ke aplikasi kelas, praktik langsung di HP, dan karyanya dibedah di layar — mulai dari foto produk, kemasan, skrip WA, sampai laporan keuangan 1 halaman."',
        '',
        '[00:28–00:40 · OUTPUT PRAKTIK 15 MENIT & CTA]',
        'Visual: Split singkat 3 checklist di layar + teks CTA "Komen KELAS".',
        'Narasi: "Coba 1 praktik 15 menit hari ini: pilih 1 produk terlarismu, foto ulang dekat jendela samping, lalu rapikan 4 baris bio IG-mu. Mau praktik langsung bareng praktisi atau undang In-House Workshop ke instansimu? Komen KELAS sekarang!"',
        '',
        '👇 Pemilik usaha (F&B, kriya, fashion, skincare, jasa): komen "KELAS" untuk info kelas publik terdekat. Instansi/CSR/Komunitas/Kampus: tersedia In-House Workshop (Rp5–50 Jt+) & Seri PartnerUp 6 Sesi di obeelinkhub.vercel.app/obeeacademy.',
        '',
        '#obeeAcademy #Obeecreatives #PracticeOverTheory #WorkshopUMKM #UMKMNaikKelas',
      ].join('\n'),
      tiktokCaption:
        'Sejak 2021 mendampingi 120+ brand di Obeecreatives, masalah UMKM bukan kurang teori seminar — tapi butuh praktik langsung yang jadi karya nyata. Coba 15 menit hari ini: foto ulang 1 produk terlaris dekat jendela samping & rapikan bio profilmu! Mau ikut kelas praktik atau undang workshop instansi? Komen "KELAS" ya! #obeeAcademy #UMKMNaikKelas #TipsUMKM #WorkshopUMKM #BrandingUMKM',
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyAuditMediaB2bQueue(
  brandName = 'obeeAcademy'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandName.trim() || 'obeeAcademy';

  return [
    // AUDIT #7 — Bukti Media & Rekam Jejak B2B (GNFI 2021, Mentor Terbaik MJC Prov. Jatim 2023 & Warta Jatim 2023)
    {
      id: OBEE_ACADEMY_AUDIT_MEDIA_B2B_IDS[0],
      brandName: safeBrandName,
      title:
        'AUDIT #7 [BUKTI MEDIA & B2B · 6 SLIDE] · BUKAN TEORI BARU: TERUJI SEJAK 2021',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Bukti Foto MJC Jatim 2023 + Liputan GNFI & Warta Jatim · Palet 60/25/15)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      leadCtaKeyword: 'MITRA',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '11:00',
      metadataSummary:
        'Rekomendasi Audit #7 · Menutup BOLONG B2B dengan foto asli panggung Piagam Mentor Terbaik MJC Prov. Jawa Timur 2023 (Fest Ekonomi Milenial 2023 × Pemprov Jatim × Bank Jatim) + liputan resmi GNFI (Sept 2021) & Warta Jatim (Des 2023) + Output Checklist 3 Indikator Pelatihan UMKM Berdampak',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'bold-split',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'oa_aud7_s1',
              role: 'cover',
              kicker: 'REKAM JEJAK PRAKTISI · PEMPROV JATIM & MEDIA',
              headline: 'BUKAN TEORI BARU: TERUJI SEJAK 2021',
              body: 'Dari liputan GNFI (2021), Piagam Mentor Terbaik MJC Prov. Jawa Timur (2023), hingga Karya Talenta Festival Bakorwil III Malang.',
              photoDataUrl: '/assets/aistudio/IMG_20231130_204949_777.jpg_164b555f.webp',
              photoFocusY: 28,
              photoCredit: 'Fest Ekonomi Milenial 2023 · Pemprov Jatim · MJC · Bank Jatim',
              slideBgTone: 'brand-soft',
              photoLayout: 'news-card',
            },
            {
              id: 'oa_aud7_s2',
              role: 'content',
              kicker: 'LIPUTAN GNFI · 2 SEPTEMBER 2021',
              headline: 'Mentoring Visual MJC Pemprov Jatim × EJSC Malang',
              body: 'Diliput Good News From Indonesia (GNFI): mendampingi talenta kreatif visual dan UMKM melalui program Millennial Job Centre (MJC) Pemprov Jawa Timur bersama EJSC Malang — fokus pada karya konkret bernilai jual, bukan sekadar teori.',
              slideBgTone: 'brand-soft',
              photoLayout: 'news-card',
            },
            {
              id: 'oa_aud7_s3',
              role: 'content',
              kicker: 'PRINSIP PRAKTIK SEJAK 2021 · LIPUTAN GNFI',
              headline: 'Tidak Punya Kamera Mahal Bukan Alasan Berhenti Berkarya',
              body: '"Tak masalah ketika mereka tak punya kamera, kami mengajarkan bagaimana mengoptimalkan memotret dengan menggunakan ponsel... agar visual tak hanya sekadar bagus, tapi memiliki nilai jual dan manfaat."',
              speakerName: 'Lalu Mahendra · Diliput GNFI (2 Sept 2021)',
              slideBgTone: 'brand-primary',
              photoLayout: 'quote-speaker',
            },
            {
              id: 'oa_aud7_s4',
              role: 'content',
              kicker: 'MENTOR TERBAIK MJC JATIM & WARTA JATIM · 2023',
              headline: 'Diakui Pemprov Jatim × Bank Jatim & Bakorwil III Malang',
              body: 'Terpilih sebagai salah satu Mentor Terbaik MJC Provinsi Jawa Timur di Fest Ekonomi Milenial 2023 (Pemprov Jatim × Bank Jatim), sekaligus diliput Warta Jatim (Des 2023) pada Karya Talenta Festival Bakorwil III Malang & 50 Hidden Gem Desa Wisata.',
              photoDataUrl: '/assets/aistudio/IMG_20231130_204949_777.jpg_164b555f.webp',
              photoFocusY: 28,
              photoCredit: 'Piagam Mentor Terbaik MJC Jatim 2023 · Fest Ekonomi Milenial × Bank Jatim',
              slideBgTone: 'brand-soft',
              photoLayout: 'news-card',
            },
            {
              id: 'oa_aud7_s5',
              role: 'content',
              kicker: 'OUTPUT PRAKTIK · CHECKLIST PANITIA & INSTANSI',
              headline: '3 Indikator Pelatihan UMKM yang Benar-Benar Berdampak',
              body: '1. Mulai dari alat yang sudah dimiliki peserta (HP & produk nyata mereka).\n2. Berbasis praktik langsung (On-The-Job Learning), bukan sekadar duduk dengar slide.\n3. Hubungkan langsung karya visual & kemasan ke nilai jual, skrip WA, hingga hitung HPP.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'oa_aud7_s6',
              role: 'cta',
              kicker: 'IN-HOUSE WORKSHOP & PARTNERUP · B2B',
              headline: 'Cari Mitra Praktisi Teruji untuk Program Pembinaan UMKM Anda?',
              body: 'Terbuka untuk Dinas Koperasi/UMKM, CSR Bank/BUMN, Gekrafs, TDA, HIPMI, Kampus & Inkubator: In-House Workshop (Rp5–50 Jt+) & Seri PartnerUp 6 Sesi via obeeacademy.vercel.app. Komen "MITRA" atau cek obeelinkhub.vercel.app/obeeacademy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Prinsip "Practice Over Theory" di obeeAcademy bukan konsep dadakan — melainkan hasil pengalaman lapangan mendampingi talenta kreatif dan UMKM sejak 2021 (120+ proyek studio Obeecreatives & 12+ modul praktik).',
        '',
        'Rekam jejak lapangan ini terekam secara nyata lewat:',
        '• Good News From Indonesia (GNFI, 2 Sept 2021): keterlibatan sebagai mentor visual program Millennial Job Centre (MJC) Pemprov Jawa Timur bersama EJSC Malang, melatih optimalisasi foto produk bermodal HP agar langsung berdampak pada penjualan UMKM.',
        '• Fest Ekonomi Milenial 2023 (Pemprov Jawa Timur × MJC × Bank Jatim): terpilih sebagai salah satu Mentor Terbaik MJC Provinsi Jawa Timur atas pendampingan praktik langsung di lapangan (foto asli terpasang di Slide 1 & Slide 4).',
        '• Warta Jatim (Desember 2023): kolaborasi ekosistem Karya Talenta Festival 2023 bersama Bakorwil III Malang & EJSC Malang untuk mewadahi talenta muda dan mengangkat 50 Hidden Gem Desa Wisata.',
        '',
        '📌 CATATAN VISUAL: Foto panggung asli penyerahan Piagam Mentor Terbaik MJC Jatim 2023 sudah terpasang di Slide 1 & Slide 4. Opsional: kamu bisa menambahkan tangkapan layar judul berita GNFI di Slide 2 lewat Visual Studio.',
        '',
        '✅ Output Praktik di Slide 5: Simpan Checklist 3 Indikator Pelatihan UMKM Berdampak — bisa langsung dipakai panitia instansi untuk mengevaluasi rancangan TOR pelatihan UMKM tahun ini.',
        '',
        '🏢 Untuk Dinas Koperasi/UMKM, tim CSR Bank/BUMN, Gekrafs, TDA, HIPMI, Kampus & Inkubator yang membutuhkan program In-House Workshop (Rp5–50 Jt+) atau Seri PartnerUp 6 Sesi dengan sistem kelas interaktif obeeacademy.vercel.app:',
        '👇 Komen "MITRA" atau akses profil & kontak kerja sama di obeelinkhub.vercel.app/obeeacademy (WA 081335125277).',
        '',
        '#obeeAcademy #PendampinganUMKM #WorkshopUMKM #EkonomiKreatif #PartnerUp',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function buildObeeAcademyRebrandLaunchQueue(): ContentQueueItem[] {
  return [];
}

export function buildObeeAcademyStarterCarousels(): ContentQueueItem[] {
  return [
    ...buildObeeAcademyAuditRecommendedQueue(),
    ...buildObeeAcademyAuditPart2Queue(),
    ...buildObeeAcademyAuditMediaB2bQueue(),
  ];
}
