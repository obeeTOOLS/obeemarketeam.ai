import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

export const OBEE_ACADEMY_BRAND_ID = 'brand_obeeacademy';
export const OBEE_ACADEMY_STARTER_QUEUE_IDS = [
  'queue_obee_pin_01',
  'queue_obee_pin_02',
  'queue_obee_pin_03',
] as const;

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
      watermarkHandle: '@obeeacademy',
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
        visualAndPhotoGuidelines:
          'Palet resmi obeeAcademy: Classic Navy #1F3A5F, Warm Orange #F28C28, Fresh Teal #1A7A62 di atas kanvas Warm Cream #FFF7EC & Putih Bersih #FFFFFF. Tipografi Outfit / Plus Jakarta Sans + IBM Plex Mono untuk angka, label modul, dan checklist.',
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
      scheduledFor: getIsoDateOffset(1),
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
      scheduledFor: getIsoDateOffset(3),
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
      scheduledFor: getIsoDateOffset(5),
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
