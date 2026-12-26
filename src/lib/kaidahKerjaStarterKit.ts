import type { BrandBrain, ContentQueueItem, ShowcaseProject } from '../shared/marketingTypes';
import kaidahKerjaLogoPrimary from '../assets/images/kaidah_kerja_logo_1798014552911.jpg';
import kaidahKerjaLogoAlt from '../assets/images/kaidah_kerja_logo_alt_1798014552553.jpg';

export const KAIDAH_KERJA_BRAND_ID = 'brand_kaidah_kerja';
export const KAIDAH_KERJA_LOGO_PRIMARY = kaidahKerjaLogoPrimary;
export const KAIDAH_KERJA_LOGO_ALT = kaidahKerjaLogoAlt;
export const KAIDAH_KERJA_BLUEPRINT_VERSION_TAG =
  'NAVY EDITORIAL CLARITY · MEDIA DUNIA KERJA & KARIER v1.1';

export type KaidahKerjaLogoVariant = 'primary' | 'alt';

export const KAIDAH_KERJA_REELS_PERKENALAN_ID = 'queue_kaidah_w0_00_reels_perkenalan_manifesto';

export const KAIDAH_KERJA_STARTER_QUEUE_IDS = [
  KAIDAH_KERJA_REELS_PERKENALAN_ID,
  'queue_kaidah_w1_01_dua_kacamata_rajin',
  'queue_kaidah_w1_02_sistem_laporan_5menit',
  'queue_kaidah_w1_03_story_threads_beban',
  'queue_kaidah_w1_04_naik_level_promosi',
  'queue_kaidah_w1_05_terjemahan_5menit',
  'queue_kaidah_w2_06_dua_kacamata_konflik',
  'queue_kaidah_w2_07_sistem_3kotak_urgent',
  'queue_kaidah_w2_08_naik_level_gaji',
] as const;

export const KAIDAH_KERJA_OFFICIAL_BIO = [
  'Handle: @kaidahkerja | Name: Kaidah Kerja | Media Dunia Kerja & Karier | Kategori: Media',
  'Memahami Dunia Kerja, Menjalani Karier Lebih Baik.',
  'Realita Kantor, Sistem Kerja & Karier — dari kacamata Karyawan & Manajemen',
  '📌 Simpan untuk panduan kerja',
  'Platform Utama: Instagram & Threads (@kaidahkerja) · Sekunder: TikTok, YouTube Shorts, Facebook',
].join('\n');

export const KAIDAH_KERJA_TONE_STYLE =
  'Bahasa Indonesia natural, komunikatif, profesional tanpa kaku, cerdas tanpa sok pintar; tegas saat membedah persoalan kerja dan empatik saat membahas pengalaman personal. Arketipe: The Everyman (dekat keseharian) + The Sage (memberi wawasan) + The Caregiver (membantu solusi). Selalu tampilkan Dua Kacamata (Karyawan & Manajemen) secara seimbang — bukan akun motivasi klise, bukan portal lowongan kerja, dan bukan akun personal seorang manajer.';

export const KAIDAH_KERJA_MANDATORY_DO_USE: string[] = [
  'Terapkan formula editorial inti Relate + Insight + Solution: buat audiens merasa dipahami, beri sudut pandang baru (Dua Kacamata: Karyawan & Manajemen), dan akhiri dengan langkah praktis yang realistis',
  'Tentukan 1 pilar utama & 1 tujuan editorial yang jelas pada setiap konten (Awareness / Engagement / Education / Authority / Conversion) serta gunakan 4 serial unggulan faceless: DUA KACAMATA, SISTEM KERJA RAPI, NAIK LEVEL KARIER, dan TERJEMAHAN KANTOR',
  'Fokuskan beachhead audiens Hari 1–60 pada Karyawan berpengalaman 2–7 tahun (Staf Senior → Calon Supervisor / Team Leader baru) di Indonesia yang sedang menghadapi beban kerja, komunikasi atasan, politik kantor, dan target promosi',
  'Pisahkan secara tegas antara fakta, interpretasi, dan opini; wajib riset sumber kredibel (peraturan pemerintah, BPS, jurnal psikologi/manajemen, publikasi bereputasi) untuk topik ketenagakerjaan, upah, kontrak kerja, PHK, atau statistik — cantumkan konteks/tahun bila dapat berubah',
  'Jaga privasi & etika redaksi: samarkan identitas pengirim cerita, dilarang membuka nama perusahaan/individu tanpa izin, dan jangan memberikan kepastian hukum ketenagakerjaan tanpa dasar regulasi yang memadai',
  'Rancang seluruh konten agar 100% siap diproduksi secara faceless: Carousel 4:5 editorial bersih di MARKETEAM, Reels/Shorts 9:16 padat (30–45 detik) siap kirim ke obeeMotion & CutFlow, plus diskusi organik di Threads & IG Story — dan arahkan topik produktivitas ke CTA komentar "RAPI" untuk validasi Work Productivity Toolkit',
];

export const KAIDAH_KERJA_AVOID_WORDS: string[] = [
  'Motivasi klise ("Kerja keras tidak akan mengkhianati hasil", "Yang penting bersyukur dulu", "Semangat terus pejuang rupiah!")',
  'Nada menggurui, menyalahkan satu pihak, atau bahasa korporat kaku penuh jargon kosong',
  'Generalisasi ekstrem ("Semua bos pasti toxic", "Semua HRD jahat", "Semua karyawan Gen Z malas")',
  'Judul clickbait provokatif yang tidak sesuai isi, dramatisasi berlebihan, atau klaim tanpa dasar',
  'Mengarang data, statistik, persentase survei, hasil penelitian, kutipan tokoh, atau pasal ketenagakerjaan',
  'Menyajikan opini pribadi seolah-olah fakta mutlak',
  'Membuka identitas perusahaan, atasan, atau karyawan asli dalam cerita sensitif tanpa izin',
  'Memaksakan hard-selling produk di setiap konten sebelum kepercayaan audiens terbangun',
];

export const KAIDAH_KERJA_SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'proj_kaidah_dua_kacamata',
    projectName: 'Serial Unggulan · DUA KACAMATA (Karyawan vs Manajemen)',
    clientOrContext: 'Format Carousel 4:5 & Threads · Diferensiasi Utama Media (Pilar 1 & 4)',
    visualHook:
      'Membedah konflik kantor yang sama dari dua sisi secara adil dan objektif: kenapa karyawan merasa terbebani, dan apa tekanan/pertimbangan di meja manajer — ditutup solusi konkret yang bisa langsung dipakai.',
  },
  {
    id: 'proj_kaidah_sistem_rapi',
    projectName: 'Serial Unggulan · SISTEM KERJA RAPI (Produktivitas & SOP Personal)',
    clientOrContext: 'Format Reels 9:16 (obeeMotion) & Carousel Checklist · Validasi Lead Magnet "RAPI"',
    visualHook:
      'Metode kerja praktis 5 menit: laporan mingguan anti-mikromanajemen, aturan 3 kotak prioritas saat semua dibilang urgent, dan sistem dokumentasi tugas yang rapi.',
  },
  {
    id: 'proj_kaidah_naik_level',
    projectName: 'Serial Unggulan · NAIK LEVEL KARIER (Staf Senior → Team Leader)',
    clientOrContext: 'Format Carousel 4:5 Saveable · Pilar Career Development & Leadership',
    visualHook:
      'Panduan konkret mempersiapkan promosi, membangun portofolio bukti kerja 60 hari sebelum negosiasi gaji, dan transisi peran dari pelaksana menjadi pemimpin tim.',
  },
  {
    id: 'proj_kaidah_terjemahan',
    projectName: 'Serial Unggulan · TERJEMAHAN KANTOR (Satir Editorial Cerdas)',
    clientOrContext: 'Format Reels 9:16 (CutFlow) & Threads · Pilar Workplace Entertainment (Shareability)',
    visualHook:
      'Menerjemahkan kalimat kantor yang familiar ("Cuma 5 menit kok", "Kita kekeluargaan di sini") dengan gaya editorial bersih plus skrip respons profesional agar tetap elegan.',
  },
  {
    id: 'proj_kaidah_toolkit',
    projectName: 'Produk Validasi Awal (Hari 31–90) · Work Productivity Toolkit & E-Book',
    clientOrContext: 'Tahap Monetisasi 2 & 3 · Lead Magnet Gratis "RAPI" → Paket Template Praktis',
    visualHook:
      'Paket alat bantu kerja siap pakai (Weekly Work Planner, Task Tracker, Meeting Notes, Performance Tracker, Work Report, SOP Template, Employee Evaluation Form) serta E-book Survival Guide Dunia Kerja.',
  },
];

export const KAIDAH_KERJA_PRODUCT_DETAILS = [
  'IDENTITAS & POSITIONING INTI — MEDIA EDITORIAL DUNIA KERJA & KARIER (@kaidahkerja):',
  '• Nama Brand: Kaidah Kerja (@kaidahkerja) — Kategori: Workplace Media / Career & Professional Lifestyle.',
  '• Tagline Utama: "Memahami Dunia Kerja, Menjalani Karier Lebih Baik."',
  '• Prinsip Utama: Media umum digital tentang kehidupan kerja, karier, produktivitas, dan dinamika kantor untuk profesional Indonesia. BUKAN akun motivasi klise, BUKAN portal lowongan kerja, dan BUKAN akun personal seorang manajer.',
  '• Janji Brand (3 Pilar Nilai): Relate (audiens merasa dipahami) · Insight (perspektif baru yang objektif) · Solution (metode dan solusi kerja yang praktis).',
  '• Diferensiasi Utama (Moat): Pendekatan "Dua Kacamata" — melihat persoalan kantor secara seimbang dari sudut pandang Karyawan sekaligus Manajemen/Operasional, tanpa menghakimi dan tanpa membocorkan identitas perusahaan mana pun.',
  '',
  'MODE PRODUKSI & RITME EDITORIAL v1.2 (AMBIENT EDITORIAL · 100% FACELESS):',
  '• Produksi: 100% Faceless Media Editorial — Carousel 4:5 tipografi bersih (MARKETEAM Visual Studio), Reels/Shorts 9:16 bergaya Ambient Editorial (footage harian sederhana hasil rekam HP 5–8 detik: suasana hujan di kaca, orang naik kereta/KRL pulang kerja, jalanan sore, lampu gedung kantor, kopi di meja kerja + teks highlight #F19A38 + audio narator tenang & solutif via obeeMotion/CutFlow — BUKAN akun quotes galau), plus diskusi organik di Threads & IG Story.',
  '• Bank B-Roll Praktis: Cukup kumpulkan 15–20 klip vertikal suasana harian (5–8 detik/klip) di 1 folder untuk stok produksi Reels 1–2 bulan tanpa repot cari footage rumit.',
  '• Ritme Publikasi: 4–5 konten utama/minggu (Senin Carousel Dua Kacamata, Selasa Reels Ambient Sistem Kerja Rapi, Rabu Story + Threads Diskusi, Kamis Carousel Naik Level Karier, Sabtu Reels Ambient Pulang Kerja / Terjemahan Kantor).',
  '• Beachhead Audiens (Hari 1–60): Karyawan berpengalaman 2–7 tahun (Staf Senior → Calon Supervisor / Team Leader baru) di Indonesia; lalu meluas ke fresh graduate, staf pelaksana, dan manajer operasional.',
  '',
  '6 PILAR KONTEN & KOMPOSISI AWAL (EVALUASI PER 30 HARI):',
  '1) Realita Dunia Kerja (25%) — Reach, awareness, shareability (beban kerja, atasan-bawahan, budaya kerja, gaji vs tanggung jawab).',
  '2) Career Development (20%) — Edukasi, otoritas, save rate (promosi, negosiasi gaji, komunikasi profesional, skill bernilai tinggi).',
  '3) Productivity & Work System (20%) — Nilai praktis & validasi produk (prioritas, weekly plan, laporan kerja, dokumentasi, sistem kerja).',
  '4) Management & Leadership (15%) — Diferensiasi & otoritas (delegasi, evaluasi kinerja transparan, SOP, komunikasi tim, resolusi konflik).',
  '5) Workplace Stories & Discussion (10%) — Komunitas & riset kebutuhan audiens (polling, curhat anonim, diskusi Threads).',
  '6) Workplace Entertainment / Satir Editorial (10%) — Kedekatan brand & shareability dengan gaya bersih (Terjemahan Kantor, ekspektasi vs realitas).',
  '',
  'PETA JALAN MONETISASI & VALIDASI (90 HARI):',
  '• Hari 1–30 (Audience Building): Uji hook, format faceless, dan 4 serial unggulan; catat baseline Save Rate, Share Rate, Retention & komentar relevan.',
  '• Hari 31–60 (Mini Lead Magnet): Uji minat lewat template gratis 1 halaman ("Template Laporan Kerja Mingguan & Prioritas 3 Kotak") melalui CTA komentar "RAPI".',
  '• Hari 61–90 (Produk Awal Tervalidasi): Luncurkan Work Productivity Toolkit (Weekly Work Planner, Task Tracker, Meeting Notes, Performance Tracker, Work Report, SOP Template, Employee Evaluation Form) & E-book Survival Guide Dunia Kerja.',
  '• Jangka Panjang (Hanya Setelah Validasi Berulang & Kesediaan Bayar): Digital Applications & Partnerships (platform rekrutmen, edukasi, brand produktivitas, sponsored editorial).',
  '',
  'BIO RESMI INSTAGRAM & THREADS (@kaidahkerja):',
  KAIDAH_KERJA_OFFICIAL_BIO,
].join('\n');

export const KAIDAH_KERJA_VISUAL_GUIDELINES = [
  `${KAIDAH_KERJA_BLUEPRINT_VERSION_TAG}: Palet resmi Navy Editorial — Navy #172B45 (Primary / latar editorial & otoritas profesional), Off-White #F5F4F0 (Secondary / latar baca bersih & teks terang), Accent Orange #F19A38 (Accent / sorotan kaidah, penanda poin penting & highlight subtitle obeeMotion/CutFlow), serta warna pendukung Blue #3569A8 (grafik/label kategori) dan Dark Gray #30343B (body text di atas Off-White).`,
  'TIPOGRAFI & GAYA LAYOUT: Font sans-serif modern yang sangat mudah dibaca di layar HP (Plus Jakarta Sans / Public Sans). Headline kuat, 1 gagasan utama per slide Carousel 4:5, hierarki informasi tegas, ruang napas lega, tanpa ornamen ramai atau gaya meme norak.',
  'ATURAN VISUAL FACELESS (MARKETEAM + obeeMotion + CutFlow): Carousel menggunakan kartu editorial bersih Navy/Off-White dengan aksen garis/badge Orange #F19A38. Reels/Shorts 9:16 memakai gaya "Ambient Editorial": footage suasana harian sederhana (hujan di kaca, naik kereta/KRL pulang kerja, jalanan kota sore, cangkir kopi di meja, tangan mengetik) dengan overlay gelap tipis agar teks sangat terbaca + highlight kata kunci Orange #F19A38 + suara narator AI yang tenang, jernih, dan solutif (hindari musik terlalu sedih/melow ala quotes galau). Watermark resmi: "@kaidahkerja".',
].join(' ');

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getKaidahKerjaLogoUrl(variant: KaidahKerjaLogoVariant = 'primary'): string {
  return variant === 'alt' ? KAIDAH_KERJA_LOGO_ALT : KAIDAH_KERJA_LOGO_PRIMARY;
}

export function isKaidahKerjaBrand(brand?: Pick<BrandBrain, 'id' | 'brandName'>): boolean {
  if (!brand) return false;
  if (brand.id === KAIDAH_KERJA_BRAND_ID) return true;
  const normalized = brand.brandName.trim().toLowerCase();
  return normalized.includes('kaidah kerja') || normalized.includes('kaidahkerja');
}

export function needsKaidahKerjaUpgrade(brand?: BrandBrain): boolean {
  if (!brand) return false;
  const vi = brand.visualIdentity;
  const hasBlueprintDoc = (brand.knowledgeDocs ?? []).some(
    (d) => d.id === 'doc_kaidah_kerja_master_brain_v11'
  );
  const hasVisualIdentity = Boolean(
    vi?.primaryColor?.toUpperCase() === '#172B45' &&
      vi?.accentColor?.toUpperCase() === '#F19A38' &&
      vi?.logoDataUrl
  );
  return !hasBlueprintDoc || !hasVisualIdentity;
}

export function buildKaidahKerjaBrandBrain(
  logoVariant: KaidahKerjaLogoVariant = 'primary'
): BrandBrain {
  const nowIso = new Date().toISOString();

  return {
    id: KAIDAH_KERJA_BRAND_ID,
    brandName: 'Kaidah Kerja',
    brandMode: 'business',
    industryNiche:
      'Workplace Media / Career & Professional Lifestyle — Media Editorial Dunia Kerja & Karier (@kaidahkerja)',
    productDetails: KAIDAH_KERJA_PRODUCT_DETAILS,
    usp: 'Media editorial digital faceless yang membedah realitas dunia kerja, karier, produktivitas, dan dinamika kantor lewat "Dua Kacamata" (Karyawan & Manajemen) secara objektif, empatik, dan praktis — menggabungkan Relate + Insight + Solution tanpa motivasi klise.',
    targetAudience: {
      demographics:
        'Beachhead Hari 1–60: Karyawan berpengalaman 2–7 tahun di Indonesia (usia 24–36 tahun, Staf Senior → Calon Supervisor / Team Leader baru di sektor korporasi, ritel, operasional, startup, maupun BUMN). Spektrum sekunder: Fresh graduate yang baru beradaptasi, karyawan staf/pelaksana, serta manajer operasional yang mengelola tim.',
      psychographics:
        'Merasa lelah dengan akun motivasi kerja yang klise sekaligus jenuh dengan curhatan kantor yang hanya menyalahkan satu pihak tanpa jalan keluar. Mencari panduan praktis, sistem kerja rapi, cara komunikasi profesional dengan atasan/tim, serta perspektif manajemen yang jujur dan membumi.',
      corePainPoints: [
        'Atasan sulit diajak komunikasi, mikromanajemen, atau konflik berulang dengan rekan kerja',
        'Beban pekerjaan berlebihan (karyawan rajin justru makin sering diberi tambahan tugas) dan pembagian tanggung jawab tidak jelas',
        'Gaji terasa tidak sebanding dengan tanggung jawab, namun bingung menyiapkan argumen kenaikan gaji yang objektif',
        'Karier terasa mandek, sulit memperoleh promosi menjadi Team Leader/Supervisor, atau belum memahami kriteria penilaian manajemen',
        'Kesulitan mengatur waktu, prioritas (semua tugas disebut urgent), dokumentasi, dan laporan kerja yang mudah dipahami atasan',
        'Kurangnya apresiasi, tekanan target, dan tuntutan organisasi yang sering berubah mendadak',
        'Bagi supervisor/team leader baru: kesulitan mendelegasikan tugas, memberi teguran profesional, dan mengevaluasi kinerja tim secara adil',
      ],
    },
    toneOfVoice: {
      style: KAIDAH_KERJA_TONE_STYLE,
      doUse: [...KAIDAH_KERJA_MANDATORY_DO_USE],
      avoidWords: [...KAIDAH_KERJA_AVOID_WORDS],
    },
    competitors: [
      'Akun Motivasi Karier Klise (kutipan penyemangat generik tanpa sistem kerja konkret)',
      'Akun Meme & Curhat Kantor Murni (tinggi share tapi minim solusi & cenderung satu sisi)',
      'Portal Lowongan Kerja & Tips CV Generik (fokus melamar kerja, bukan bertahan & naik level di dalam pekerjaan)',
      'Akun Personal HR/Manajer Tunggal (bergantung pada satu figur personal, bukan media editorial independen)',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#172B45',
      secondaryColor: '#F5F4F0',
      accentColor: '#F19A38',
      textColor: '#F5F4F0',
      fontStyle: 'modern-sans',
      layoutStyle: 'editorial-card',
      logoDataUrl: getKaidahKerjaLogoUrl(logoVariant),
      watermarkHandle: '@kaidahkerja',
    },
    showcaseProjects: KAIDAH_KERJA_SHOWCASE_PROJECTS.map((p) => ({ ...p })),
    knowledgeDocs: [
      {
        id: 'doc_kaidah_kerja_master_brain_v11',
        fileName: 'Master_Brand_Brain_Kaidah_Kerja_v1.1.pdf',
        docTitle: 'Master Brand Brain & Pedoman Editorial — @kaidahkerja (v1.1)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Kaidah Kerja (@kaidahkerja) adalah media editorial digital tentang kehidupan kerja, karier, produktivitas, dan dinamika kantor di Indonesia. Berbeda dari akun motivasi klise, portal lowongan kerja, atau akun personal seorang manajer, Kaidah Kerja menyajikan realitas yang relatable, wawasan dua sisi (Karyawan & Manajemen), dan solusi praktis yang langsung bisa diterapkan di meja kerja.',
        brandValues: [
          'Relate + Insight + Solution di Setiap Konten',
          'Dua Kacamata Seimbang: Memahami Beban Karyawan Sekaligus Logika Manajemen & Operasional',
          'Akurasi, Etika & Privasi: Pisahkan Fakta vs Opini, Wajib Riset Sumber Kredibel, Dilarang Mengarang Data/Aturan',
          'Editorial Bersih & Praktis: 100% Faceless Media Berkualitas Tinggi (Bukan Clickbait Murahan)',
        ],
        taglines: [
          'Memahami Dunia Kerja, Menjalani Karier Lebih Baik.',
          'Realita Kantor, Sistem Kerja & Karier — dari Dua Kacamata.',
        ],
        keyProductsOrServices: [
          '4 Serial Editorial Faceless: DUA KACAMATA, SISTEM KERJA RAPI, NAIK LEVEL KARIER, TERJEMAHAN KANTOR',
          'Mini Lead Magnet (CTA "RAPI"): Template Laporan Kerja Mingguan & Prioritas 3 Kotak',
          'Work Productivity Toolkit (Planner, Task Tracker, Meeting Notes, Work Report, SOP, Evaluasi)',
          'E-Book Survival Guide Dunia Kerja & Career Development Guide',
        ],
        visualAndPhotoGuidelines: KAIDAH_KERJA_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Komposisi 6 pilar awal: Realita Dunia Kerja 25%, Career Development 20%, Productivity & Work System 20%, Management & Leadership 15%, Workplace Stories 10%, Workplace Entertainment 10% (evaluasi tiap 30 hari).',
          'Palet warna resmi: Navy #172B45, Off-White #F5F4F0, Accent Orange #F19A38, pendukung Blue #3569A8 & Dark Gray #30343B.',
          'Standar kelulusan konten: relevan dengan realitas profesional audiens, pesan jelas & akurat, sesuai karakter brand, dan membuat audiens merasa dipahami, mendapat sudut pandang baru, atau menemukan solusi bermanfaat.',
          'Aturan repurposing: 1 topik boleh diturunkan ke Carousel, Reels, Story, dan Threads dengan sudut penyampaian berbeda — dilarang menyalin mentah konten identik ke semua platform.',
        ],
      },
      {
        id: 'doc_kaidah_kerja_roadmap_90d_v11',
        fileName: 'Rencana_Eksekusi_90_Hari_Kaidah_Kerja.md',
        docTitle: 'Rencana Implementasi 90 Hari, KPI & Alur Produksi Faceless (MARKETEAM + obeeMotion + CutFlow)',
        category: 'company-profile',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Roadmap operasional 90 hari untuk pengelola solo dengan mode 100% faceless (4–5 konten/minggu): Hari 1–30 fokus fondasi & validasi hook di Instagram + Threads; Hari 31–60 gandakan serial pemenang & uji lead magnet gratis "RAPI"; Hari 61–90 validasi komersial Work Productivity Toolkit & E-book sebelum memikirkan aplikasi digital.',
        brandValues: [
          'Batch Production via Content Queue MARKETEAM agar konsisten 4–5 konten/minggu tanpa burnout',
          'Kualitas & Akurasi di Atas Volume: 30 hari pertama adalah eksperimen data, bukan penilaian final niche',
          'Validasi Permintaan & Kesediaan Bayar Sebelum Membangun Aplikasi Digital',
        ],
        taglines: [
          'Kerja Rapi, Karier Naik Level.',
          'Dari Dua Kacamata, Menuju Solusi Nyata.',
        ],
        keyProductsOrServices: [
          'Carousel Editorial 4:5 (MARKETEAM Visual Studio — Navy #172B45 / Off-White #F5F4F0 / Orange #F19A38)',
          'Reels/Shorts 9:16 Explainer Produktivitas (obeeMotion AI Narator + B-Roll)',
          'Reels/Shorts 9:16 Satir Editorial & Terjemahan Kantor (CutFlow + Subtitle Highlight #F19A38)',
          'Threads & IG Story Diskusi Komunitas (Sumber Riset Masalah Nyata Audiens)',
        ],
        visualAndPhotoGuidelines:
          'Gunakan layout Editorial Card + Modern Sans (Plus Jakarta Sans) di MARKETEAM untuk seluruh Carousel 4:5. Untuk Reels 9:16, kirim naskah langsung ke obeeMotion atau CutFlow — warna accentColor #F19A38 otomatis dipakai sebagai highlight subtitle kata kunci.',
        keyFactsAndProofPoints: [
          '4 Kelompok KPI: Audience Growth (follower growth, non-follower reach, profile visits), Content Performance (reach, share rate, save rate, avg watch time, retention), Community (komentar relevan, story interactions, curhat masuk), Business Performance (link clicks, leads CTA "RAPI", product conversion).',
          'Ritme evaluasi: Mingguan (hook & format terkuat/terlemah), Bulanan (komposisi pilar & beban produksi), Kuartalan (positioning & prioritas produk).',
          'Prinsip produk: Mulai dari template gratis 1 halaman → Work Productivity Toolkit berbayar → E-book → Aplikasi digital hanya bila kebutuhan terbukti berulang dan tervalidasi.',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

export function applyKaidahKerjaUpgrade(
  existing: BrandBrain,
  logoVariant?: KaidahKerjaLogoVariant
): BrandBrain {
  const fresh = buildKaidahKerjaBrandBrain(logoVariant || 'primary');
  const existingDocs = existing.knowledgeDocs ?? [];
  const mergedDocs = [
    ...existingDocs.filter(
      (d) =>
        d.id !== 'doc_kaidah_kerja_master_brain_v11' &&
        d.id !== 'doc_kaidah_kerja_roadmap_90d_v11'
    ),
    ...(fresh.knowledgeDocs ?? []),
  ].slice(0, 10);

  const existingVi = existing.visualIdentity;
  const chosenLogo = logoVariant
    ? getKaidahKerjaLogoUrl(logoVariant)
    : existingVi?.logoDataUrl || fresh.visualIdentity!.logoDataUrl;

  return {
    ...existing,
    brandName: existing.brandName?.trim() || fresh.brandName,
    industryNiche: fresh.industryNiche,
    productDetails: fresh.productDetails,
    usp: fresh.usp,
    targetAudience: fresh.targetAudience,
    toneOfVoice: fresh.toneOfVoice,
    competitors: fresh.competitors,
    visualIdentity: {
      ...fresh.visualIdentity!,
      ...(existingVi || {}),
      primaryColor: '#172B45',
      secondaryColor: '#F5F4F0',
      accentColor: '#F19A38',
      textColor: '#F5F4F0',
      fontStyle: existingVi?.fontStyle || 'modern-sans',
      layoutStyle: existingVi?.layoutStyle || 'editorial-card',
      watermarkHandle: existingVi?.watermarkHandle || '@kaidahkerja',
      logoDataUrl: chosenLogo,
    },
    showcaseProjects: fresh.showcaseProjects,
    knowledgeDocs: mergedDocs,
    updatedAt: new Date().toISOString(),
  };
}

export function buildKaidahKerjaReelsPerkenalanItem(): ContentQueueItem {
  const nowIso = new Date().toISOString();

  return {
    id: KAIDAH_KERJA_REELS_PERKENALAN_ID,
    brandName: 'Kaidah Kerja',
    title: '#0 [REELS PERKENALAN · 3 TOOLS] · Kenapa Karyawan Rajin Malah Makin Sering Ditambah Kerjaan?',
    agentSource: 'copywriter',
    channel: 'Instagram Reels',
    contentType: 'Reels / TikTok Perkenalan 9:16 (35–42 dtk · Siap KinetikFlow, obeeMotion & CutFlow)',
    mediaType: 'video',
    imageAspectRatio: '9:16',
    videoDurationSec: 40,
    publishTargets: ['instagram_reels', 'tiktok'],
    status: 'In Production',
    scheduledFor: getIsoDateOffset(0),
    scheduledTime: '19:00',
    metadataSummary:
      'Reels #1 Perkenalan @kaidahkerja (Anti-Intro Manifesto · Dua Kacamata) · Siap kirim ke KinetikFlow, obeeMotion & CutFlow + Cover Reels 9:16 Siap Visual Studio (Magazine Cover · Sans-Serif · Reels Safe Zone)',
    visualDraft: {
      mode: 'studio',
      theme: 'brand-guideline',
      layoutStyle: 'minimal-frame',
      fontStyle: 'modern-sans',
      savedAt: nowIso,
      single: {
        aspectRatio: '9:16',
        photoStyle: 'magazine-cover',
        badgeText: 'DUA KACAMATA · @KAIDAHKERJA',
        headline: 'Rajin Kerja Malah Dihukum Tambahan Tugas?',
        subcopy: 'Bedah jujur kacamata Karyawan & Manajemen + skrip 5 menit',
        ctaText: 'Follow @kaidahkerja',
        reelsSafeZone: true,
        bgOverlayTone: 'dark-cinematic',
        bgOverlayOpacity: 56,
        bgTextTone: 'light',
      },
    },
    body: [
      '[HOOK — 0:00–0:03]',
      'Teks Layar: Rajin kerja, kok malah dihukum kerjaan tambahan?',
      'Narasi: Pernah sadar nggak, di kantor, orang yang kerjanya paling cepat dan rapi justru paling sering dilempari kerjaan tambahan?',
      '',
      '[KACAMATA KARYAWAN — 0:04–0:12]',
      'Teks Layar: Kacamata Karyawan: Capek, tapi nggak enak nolak.',
      'Narasi: Dari kacamata karyawan, rasanya tidak adil. Gaji sama, jam kerja sama, tapi beban makin numpuk sementara yang santai malah aman-aman saja.',
      '',
      '[KACAMATA MANAJEMEN — 0:13–0:22]',
      'Teks Layar: Kacamata Manajemen: Bukan pilih kasih, tapi cari aman.',
      'Narasi: Tapi coba lihat dari kacamata manajemen. Saat deadline mepet, atasan tidak sedang menghukum kamu — mereka cuma menyerahkan tugas ke satu-satunya orang yang mereka yakin pasti beres.',
      '',
      '[SOLUSI PRAKTIS 5 MENIT — 0:23–0:32]',
      'Teks Layar: Solusi 5 Menit: Tunjukkan beban, bukan cuma bilang sanggup.',
      'Narasi: Mulai minggu ini, jangan cuma bilang "siap". Balas dengan data: "Saat ini saya pegang tugas A dan B, kalau C masuk, mana yang prioritasnya kita geser?" Itu bikin atasan lihat kapasitas aslimu.',
      '',
      '[PERKENALAN & PENUTUP — 0:33–0:40]',
      'Teks Layar: Ini @kaidahkerja — Dua Kacamata Dunia Kerja.',
      'Narasi: Di @kaidahkerja, kita bedah dunia kerja pakai dua kacamata: karyawan dan manajemen. Tanpa motivasi klise, langsung ke cara kerja yang bisa dipakai besok pagi.',
      '',
      'CTA: Follow @kaidahkerja sekarang, dan tulis di komentar — kamu paling sering kena bagian yang mana?',
    ].join('\n'),
    tiktokCaption:
      'Kenapa karyawan paling rajin justru paling sering ditambah kerjaan? Ini bedah singkat pakai Dua Kacamata (Karyawan & Manajemen) + skrip 5 menit biar kapasitas kerjamu terlihat. Follow @kaidahkerja untuk panduan kerja yang langsung bisa dipakai besok pagi! #KaidahKerja #DuaKacamata #DuniaKerja #TipsKerja #KarierIndonesia',
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function buildKaidahKerjaStarterQueue(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    buildKaidahKerjaReelsPerkenalanItem(),
    // #1 — Senin Minggu 1: Carousel 4:5 (DUA KACAMATA)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[1],
      brandName: 'Kaidah Kerja',
      title: '#1 [DUA KACAMATA] · Kenapa Karyawan Paling Rajin Justru Paling Sering Kena Tambahan Kerjaan?',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Serial DUA KACAMATA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 1 · Senin · Pilar 1 Realita Dunia Kerja + Pilar 4 Manajemen · 6 Gaya Foto Modern Visual Studio (Sans-Serif · Navy Editorial #172B45 / #F5F4F0 / #F19A38)',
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
              id: 'kk_w1_1_s1',
              role: 'cover',
              kicker: 'DUA KACAMATA · REALITA DUNIA KERJA',
              headline: 'Kenapa Karyawan Paling Rajin Justru Paling Sering Kena Tambahan Kerjaan?',
              body: 'Ini alasan jujurnya — bukan cuma dari rasa capek karyawan, tapi juga dari apa yang terjadi di kepala manajer.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'kk_w1_1_s2',
              role: 'content',
              kicker: '01 · KACAMATA KARYAWAN',
              headline: '“Kerjaanku Beres Cepat, Hadiahnya Malah Kerjaan Baru”',
              body: 'Sementara rekan yang lebih lambat dibiarkan santai. Lama-lama muncul rasa tidak adil, lelah mental, dan niat kerja secukupnya saja.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'kk_w1_1_s3',
              role: 'content',
              kicker: '02 · KACAMATA MANAJER',
              headline: 'Bukan Selalu Jahat — Tapi Terjebak “Jalur Paling Aman”',
              body: '- Deadline mepet memicu refleks pilih orang paling cepat\n- Risiko revisi kecil & tidak perlu banyak pengawasan\n- Tanpa peta beban tim, manajer mengira kamu masih longgar',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'kk_w1_1_s4',
              role: 'content',
              kicker: '03 · AKAR MASALAHNYA',
              headline: 'Tidak Ada Sistem Kapasitas Beban Kerja yang Terlihat',
              body: 'Karena semua tugas kamu selesai mulus tanpa mengeluh, atasan mengira kapasitasmu masih longgar — padahal kamu sudah lembur diam-diam.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'kk_w1_1_s5',
              role: 'content',
              kicker: '04 · SOLUSI PRAKTIS (SKRIP ELEGAN)',
              headline: 'Tunjukkan Prioritas, Bukan Emosi',
              body: 'Coba jawab: “Siap Pak/Bu, saya bisa pegang tugas X. Saat ini antrean saya ada A (deadline besok) dan B (Kamis). Mana yang sebaiknya digeser agar kualitasnya tetap rapi?”',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'kk_w1_1_s6',
              role: 'cta',
              kicker: 'KAIDAH KERJA · SIMPAN & DISKUSI',
              headline: 'Pernah Jadi “Karyawan Andalan” yang Akhirnya Kewalahan?',
              body: 'Simpan skrip di slide 5 untuk minggu depan. Tulis di komentar: di kantormu, pembagian beban kerja sudah adil atau masih berat sebelah?',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Pernah merasa makin cepat kamu menyelesaikan kerjaan, makin cepat juga tugas baru datang ke mejamu?',
        '',
        'Di dunia kerja, fenomena ini sering disebut “performance punishment” — ketika kompetensi tinggi justru dibalas beban kerja ekstra, bukan kompensasi atau ruang tumbuh yang sepadan.',
        '',
        'Tapi kalau kita lihat dari DUA KACAMATA:',
        '• Dari sisi karyawan: rasanya tidak adil karena rekan yang lambat malah lebih aman.',
        '• Dari sisi manajer: saat target mepet, menyerahkan tugas ke orang paling rapi adalah refleks tercepat untuk mengamankan hasil — apalagi jika manajer tidak punya peta beban kerja tim.',
        '',
        'Kuncinya bukan langsung jadi malas, melainkan membuat kapasitas kerjamu terlihat lewat komunikasi prioritas (cek skrip siap pakai di slide 5).',
        '',
        'Simpan postingan ini biar gampang dicari saat tugas dadakan datang. Menurutmu, siapa yang paling perlu memperbaiki sistem pembagian beban kerja: manajernya atau batas komunikasi karyawannya? Diskusi di komentar ya.',
        '',
        '#KaidahKerja #DuaKacamata #RealitaKerja #DuniaKerja #KarierIndonesia #ProduktivitasKerja',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #2 — Selasa Minggu 1: Reels 9:16 (SISTEM KERJA RAPI → obeeMotion)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[2],
      brandName: 'Kaidah Kerja',
      title: '#2 [SISTEM KERJA RAPI · obeeMotion] · Laporan Kerja Mingguan 5 Menit Biar Berhenti Dimikromanajemen',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels / Shorts Faceless 9:16 (35–40 dtk · Siap obeeMotion)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 38,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'RAPI',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 1 · Selasa · Pilar 3 Productivity & Work System · Siap Kirim obeeMotion (Highlight #F19A38) · CTA "RAPI" · Cover Reels 9:16 Siap Visual Studio',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SISTEM KERJA RAPI · @KAIDAHKERJA',
          headline: 'Laporan 5 Menit Biar Berhenti Dimikromanajemen',
          subcopy: 'Format 4 baris Jumat sore sebelum atasan sempat bertanya',
          ctaText: 'Komen "RAPI" untuk template',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
      },
      body: [
        '[HOOK — 0:00–0:04]',
        'Capek tiap dua jam ditanya atasan: “Progresnya sudah sampai mana?”',
        '',
        '[KONTEKS DUA KACAMATA — 0:04–0:12]',
        'Sering kali atasan mikromanajemen bukan karena tidak percaya padamu, tapi karena mereka tidak punya visibilitas — sementara mereka juga ditagih laporan oleh pimpinan di atasnya.',
        '',
        '[SOLUSI: FORMAT LAPORAN 5 MENIT — 0:12–0:30]',
        'Mulai Jumat sore ini, kirim pesan singkat 4 baris sebelum atasan sempat bertanya:',
        '1. SELESAI: 2–3 pekerjaan utama yang beres minggu ini.',
        '2. BERJALAN: pekerjaan yang sedang dikerjakan plus target tanggal selesai.',
        '3. HAMBATAN: 1 kendala nyata beserta usulan solusimu, bukan cuma keluhan.',
        '4. PRIORITAS SENIN: fokus paling penting untuk awal pekan.',
        '',
        '[DAMPAK & CTA — 0:30–0:38]',
        'Hasilnya? Atasan tenang, kerjamu terdokumentasi rapi, dan kamu punya bukti objektif saat evaluasi kinerja.',
        'Mau format template laporan 1 halaman yang tinggal isi? Komen kata "RAPI" di bawah, dan follow @kaidahkerja untuk sistem kerja praktis lainnya.',
        '',
        '---',
        'CATATAN FOOTAGE AMBIENT EDITORIAL (obeeMotion — Super Simpel):',
        '• Klip 1 (0–12 dtk): Footage tangan mengetik pelan di laptop atau cangkir kopi di meja kerja saat sore hari (rekam HP biasa sudah cukup).',
        '• Klip 2 (12–38 dtk): Footage jendela kantor / pemandangan luar saat jam pulang dengan overlay gelap tipis agar teks 4 langkah terbaca jelas.',
        '• Musik & Teks: Lo-fi instrumental tenang (bukan sedih), subtitle highlight kata kunci Accent Orange #F19A38, tempo narator AI jernih & solutif.',
      ].join('\n'),
      tiktokCaption:
        'Biar nggak terus-terusan ditanya “udah sampai mana?”, pakai format laporan kerja 5 menit ini tiap Jumat sore. Komen "RAPI" kalau mau templatenya! #KaidahKerja #SistemKerjaRapi #TipsKerja #DuniaKerja',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #3 — Rabu Minggu 1: IG Story 9:16 + Threads (WORKPLACE STORIES)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[3],
      brandName: 'Kaidah Kerja',
      title: '#3 [STORY & THREADS] · Polling Beban Kerja vs Gaji + Utas Diskusi Curhat Anonim',
      agentSource: 'copywriter',
      channel: 'Instagram Story & Threads',
      contentType: 'IG Story 9:16 (Polling + Question Box) & Utas Threads',
      mediaType: 'image',
      imageAspectRatio: '9:16',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '12:30',
      metadataSummary:
        'Minggu 1 · Rabu · Pilar 5 Workplace Stories & Discussion · Tujuan: Engagement, Riset Masalah Nyata Audiens & Cross-Platform Threads',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'DISKUSI SIANG · @KAIDAHKERJA',
          headline: 'Jujur: di kantormu sekarang, beban kerjamu sebanding dengan gajimu?',
          subcopy: 'Pilih jawaban paling jujur di stiker polling — semua jawaban jadi bahan bedah Dua Kacamata minggu depan.',
          ctaText: 'TAP POLLING DI BAWAH ↓',
          reelsSafeZone: true,
          bgOverlayTone: 'custom',
          bgOverlayCustomColor: '#172B45',
          bgOverlayOpacity: 92,
          bgTextTone: 'light',
        },
      },
      body: [
        '=== PAKET 1: INSTAGRAM STORY (3 FRAME BERURUTAN) ===',
        '',
        '• Frame 1 (Stiker Polling):',
        'Pertanyaan: "Jujur, beban kerjamu saat ini sebanding dengan gajimu?"',
        'Opsi A: Sebanding / Masih wajar',
        'Opsi B: Jauh lebih berat beban kerjanya',
        'Opsi C: Gajinya oke, tapi mentalnya capek',
        '',
        '• Frame 2 (Stiker Question Box — Anonim):',
        'Pertanyaan: "Apa satu persoalan di kantor yang paling bikin kamu bingung minggu ini? (Identitas & nama kantor wajib kami samarkan)"',
        '',
        '• Frame 3 (Teaser Editorial):',
        '"Besok kita bahas: 5 hal yang diam-diam dinilai manajer sebelum mempromosikan staf jadi Team Leader. Nyalakan pengingat ya."',
        '',
        '=== PAKET 2: UTAS THREADS (@kaidahkerja) ===',
        '',
        'Post 1 (Utama):',
        'Pertanyaan jujur buat yang sudah kerja 2–7 tahun:',
        'Kalau hari ini kamu dikasih pilihan: naik gaji 15% tapi atasan super mikromanajemen, ATAU gaji tetap tapi jam kerja jelas & atasan bisa diajak diskusi — kamu pilih yang mana? Kenapa?',
        '',
        'Post 2 (Balasan pertama dari @kaidahkerja):',
        'Menariknya, banyak orang baru sadar di tahun ke-3 kerja bahwa yang bikin cepat burnout bukan selalu beratnya tugas, tapi ketidakjelasan ekspektasi dan cara komunikasi di kantor.',
        'Ceritakan versimu di bawah (tanpa sebut nama kantor/orang ya).',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #4 — Kamis Minggu 1: Carousel 4:5 (NAIK LEVEL KARIER)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[4],
      brandName: 'Kaidah Kerja',
      title: '#4 [NAIK LEVEL KARIER] · 5 Hal yang Diam-Diam Dinilai Manajer Sebelum Promosi ke Team Leader',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Serial NAIK LEVEL KARIER)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(4),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 1 · Kamis · Pilar 2 Career Development + Pilar 4 Leadership · 6 Gaya Foto Modern Visual Studio (Sans-Serif · Navy Editorial)',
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
              id: 'kk_w1_4_s1',
              role: 'cover',
              kicker: 'NAIK LEVEL KARIER · STAF SENIOR → TEAM LEADER',
              headline: '5 Hal yang Diam-Diam Dinilai Manajer Sebelum Mempromosikanmu',
              body: 'Bukan cuma rajin lembur — ini alasan kenapa jago teknis saja sering belum cukup untuk naik jadi pemimpin tim.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'kk_w1_4_s2',
              role: 'content',
              kicker: '01 & 02 · CARA MELIHAT MASALAH',
              headline: 'Bawa Opsi Solusi & Bisa Dipercaya Tanpa Pengawasan Ketat',
              body: '1) Saat ada masalah, kamu tidak berhenti di laporan “error”, tapi membawa 2 opsi jalan keluar. 2) Targetmu selesai konsisten tanpa harus diingatkan berkali-kali.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'kk_w1_4_s3',
              role: 'content',
              kicker: '03 · KOMUNIKASI LINTAS TIM',
              headline: 'Mampu Menjembatani Divisi Lain Tanpa Drama',
              body: '- Menyelaraskan beda target antar divisi dengan kepala dingin\n- Mengutamakan kejelasan keputusan, bukan suara paling keras\n- Menjaga kepercayaan tim lain saat koordinasi lintas peran',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'kk_w1_4_s4',
              role: 'content',
              kicker: '04 · DAMPAK KE REKAN KERJA',
              headline: 'Membuat Orang di Sekitarmu Ikut Lebih Rapi, Bukan Cuma Hebat Sendiri',
              body: 'Staf bintang fokus pada hasil pribadi; calon Team Leader mulai mendokumentasikan cara kerja, membantu junior, dan mengurangi kesalahan berulang di tim.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'kk_w1_4_s5',
              role: 'content',
              kicker: '05 · STABILITAS SAAT TEKANAN TINGGI',
              headline: 'Tetap Jernih Saat Target Berubah Mendadak',
              body: 'Manajemen memperhatikan siapa yang tetap bisa memilah prioritas saat situasi genting — karena sikap pemimpin langsung menular ke seluruh tim.',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'kk_w1_4_s6',
              role: 'cta',
              kicker: 'SIMPAN CHECKLIST PROMOSI INI',
              headline: 'Dari 5 Poin Tadi, Nomor Berapa yang Sedang Kamu Latih Tahun Ini?',
              body: 'Simpan buat evaluasi diri sebelum review kinerja semester ini. Tulis angkanya (1–5) di kolom komentar!',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Banyak staf yang kinerjanya sangat bagus secara teknis, tapi kaget saat posisi Team Leader justru diberikan ke rekan lain.',
        '',
        'Alasannya sederhana: promosi dari pelaksana ke pemimpin tim bukan hadiah atas lamanya masa kerja atau seringnya lembur — melainkan perubahan peran dari “mengerjakan sendiri” menjadi “memastikan tim berhasil”.',
        '',
        'Di carousel ini kami rangkum 5 sinyal nyata yang biasanya diperhatikan manajer jauh sebelum kursi promosi dibuka:',
        '1. Membawa opsi solusi, bukan hanya masalah',
        '2. Konsisten tanpa perlu diingatkan berulang',
        '3. Komunikasi lintas divisi tetap jernih',
        '4. Menaikkan standar kerja tim, bukan hanya diri sendiri',
        '5. Stabil mengambil prioritas di bawah tekanan',
        '',
        'Simpan sebagai checklist evaluasi dirimu. Dari nomor 1 sampai 5, mana yang menurutmu paling menantang di kantormu sekarang?',
        '',
        '#KaidahKerja #NaikLevelKarier #PromosiKarier #TeamLeader #LeadershipIndonesia #CareerGrowth',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #5 — Sabtu Minggu 1: Reels 9:16 Ambient Editorial (Hujan / Naik Kereta Pulang Kerja → CutFlow)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[5],
      brandName: 'Kaidah Kerja',
      title: '#5 [REELS AMBIENT · CutFlow] · Hujan Sore & Naik Kereta Pulang Kerja: Cara Elegan Menolak Tugas “Cuma 5 Menit”',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels / Shorts Ambient Editorial 9:16 (35–40 dtk · Siap CutFlow)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 38,
      publishTargets: ['instagram_reels', 'tiktok'],
      status: 'In Production',
      scheduledFor: getIsoDateOffset(6),
      scheduledTime: '17:30',
      metadataSummary:
        'Minggu 1 · Sabtu · Gaya Ambient Editorial (Footage Hujan / Kereta Pulang Kerja + Teks & Audio Narator) · Siap Kirim CutFlow + Cover Reels 9:16 Siap Visual Studio',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'TERJEMAHAN KANTOR · @KAIDAHKERJA',
          headline: 'Cara Elegan Menolak Tugas “Cuma 5 Menit”',
          subcopy: '2 kalimat tenang saat chat kantor masuk di jam pulang',
          ctaText: 'Simpan buat minggu depan',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 58,
          bgTextTone: 'light',
        },
      },
      body: [
        '[HOOK — 0:00–0:05 | Visual: Hujan di kaca jendela / orang berdiri di kereta pulang kerja sore]',
        'Pernah nggak, lagi di kereta pulang kerja pas hujan… badan capek, tapi chat kantor masih masuk: “Tolong bantu sebentar ya, ini cuma 5 menit kok.”',
        '',
        '[REALITA & DUA KACAMATA — 0:05–0:16 | Visual: Pemandangan lampu jalan/stasiun dari dalam kereta]',
        'Faktanya, “cuma 5 menit” itu jarang benar-benar 5 menit. Kadang jadi 1 jam buka laptop lagi di rumah.',
        'Tapi menariknya, sering kali atasan atau rekan mengirim pesan itu bukan karena mau mengganggu istirahatmu — melainkan karena mereka baru ingat di jam pulang, dan mengira kamu masih longgar kalau langsung kamu iyakan.',
        '',
        '[SOLUSI ELEGAN — 0:16–0:32 | Visual: Teks highlight rapi di atas footage hujan/jalan pulang]',
        'Biar tetap terlihat profesional tanpa mengorbankan batas istirahatmu, balas dengan pola 2 kalimat ini:',
        '“Siap, pesan sudah saya terima. Biar hasilnya teliti dan nggak buru-buru, saya cek detailnya besok jam 8.30 pagi sebagai prioritas pertama ya.”',
        '',
        '[PENUTUP & CTA — 0:32–0:38]',
        'Batas yang dikomunikasikan dengan tenang bikin kamu makin dihargai — bukan dianggap tidak loyal.',
        'Simpan kalimat ini buat minggu depan, dan kirim ke teman yang sering kena jebakan “cuma 5 menit”.',
        '',
        '---',
        'CATATAN FOOTAGE AMBIENT EDITORIAL (CutFlow — Tanpa Ribet):',
        '• Cukup pakai 1–2 klip vertikal hasil rekam HP: suasana hujan di kaca, dalam KRL/MRT/kereta pulang kerja, atau jalanan sore berlampu.',
        '• Tambahkan overlay gelap tipis (~35%) + teks sans-serif tebal dengan highlight Accent Orange #F19A38 di kata kunci (“cuma 5 menit”, “batas yang tenang”).',
        '• Audio: Narator AI tenang, dewasa, jernih + musik ambient/lo-fi hangat (JANGAN musik sedih/galau agar tetap terasa cerdas & solutif).',
      ].join('\n'),
      tiktokCaption:
        'Lagi di kereta pulang kerja pas hujan, tiba-tiba masuk chat “cuma 5 menit kok”? Ini 2 kalimat profesional biar batas istirahatmu tetap dihargai tanpa drama. #KaidahKerja #RealitaKerja #PulangKerja #TipsKomunikasi #DuniaKerja',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #6 — Senin Minggu 2: Carousel 4:5 (DUA KACAMATA)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[6],
      brandName: 'Kaidah Kerja',
      title: '#6 [DUA KACAMATA] · Bukan Atasanmu Selalu Jahat, Bukan Kamu Kurang Loyal: 3 Akar Konflik di Kantor',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Serial DUA KACAMATA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(8),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 2 · Senin · Pilar 1 Realita Dunia Kerja + Pilar 4 Manajemen · 6 Gaya Foto Modern Visual Studio (Sans-Serif · Navy Editorial)',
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
              id: 'kk_w2_6_s1',
              role: 'cover',
              kicker: 'DUA KACAMATA · DINAMIKA KANTOR',
              headline: 'Bukan Atasanmu Selalu Jahat, Bukan Juga Kamu Kurang Loyal',
              body: 'Sebagian besar konflik kantor ternyata berawal dari 3 hal teknis yang jarang dibicarakan terbuka.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'kk_w2_6_s2',
              role: 'content',
              kicker: 'AKAR #1 · EKSPEKTASI TAK TERTULIS',
              headline: '“Saya Kira Kamu Sudah Paham Maksudnya”',
              body: 'Atasan mengira instruksi lisan singkat sudah cukup jelas; karyawan mengira sudah mengerjakan sesuai arahan. Hasilnya: revisi berulang dan saling kesal.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'kk_w2_6_s3',
              role: 'content',
              kicker: 'AKAR #2 · PERBEDAAN UKURAN SUKSES',
              headline: 'Karyawan Mengukur Usaha, Manajemen Mengukur Dampak',
              body: '- Karyawan menilai dari seberapa penuh jam kerjanya\n- Manajer menilai dari target akhir yang benar-benar bergerak\n- Tanpa indikator di awal, keduanya sama-sama merasa benar',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'kk_w2_6_s4',
              role: 'content',
              kicker: 'AKAR #3 · KONTEKS YANG TERPUTUS',
              headline: 'Perubahan Mendadak Tanpa Penjelasan “Kenapa”',
              body: 'Keputusan dari rapat manajemen sering turun sebagai perintah mendadak. Tanpa konteks latar belakangnya, tim merasa dikerjai dan kehilangan rasa memiliki.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'kk_w2_6_s5',
              role: 'content',
              kicker: 'SOLUSI DUA ARAH',
              headline: 'Biasakan 3 Pertanyaan Pengunci Sebelum Eksekusi',
              body: '1) Hasil akhir seperti apa yang dianggap selesai? 2) Mana prioritas paling utama kalau ada bentrok jadwal? 3) Kapan titik cek progres pertamanya?',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'kk_w2_6_s6',
              role: 'cta',
              kicker: 'KAIDAH KERJA · SIMPAN & BAGIKAN',
              headline: 'Dari 3 Akar Konflik Ini, Mana yang Paling Sering Terjadi di Timmu?',
              body: 'Tulis #1, #2, atau #3 di komentar. Follow @kaidahkerja untuk bedah dunia kerja yang objektif dan solutif.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Di media sosial, konflik kantor sering dipersempit jadi dua kubu: bos toxic vs karyawan kurang bersyukur.',
        '',
        'Padahal di lapangan, banyak gesekan terjadi di antara orang-orang yang sama-sama berniat kerja benar — tapi terjebak pada 3 celah sistem komunikasi:',
        '1. Ekspektasi hanya di kepala, tidak pernah dituliskan',
        '2. Ukuran sukses berbeda antara usaha harian vs dampak hasil',
        '3. Perubahan arahan turun tanpa penjelasan konteks',
        '',
        'Coba terapkan 3 pertanyaan pengunci di slide 5 sebelum memulai tugas baru minggu ini — baik kamu sebagai staf maupun supervisor.',
        '',
        'Nomor berapa yang paling sering memicu salah paham di tempat kerjamu? Tulis di komentar ya.',
        '',
        '#KaidahKerja #DuaKacamata #KomunikasiKerja #ManajemenTim #DinamikaKantor',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #7 — Selasa Minggu 2: Reels 9:16 (SISTEM KERJA RAPI → obeeMotion)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[7],
      brandName: 'Kaidah Kerja',
      title: '#7 [SISTEM KERJA RAPI · obeeMotion] · Semua Tugas Dibilang “Urgent”? Pakai Aturan 3 Kotak Sebelum Jam 9 Pagi',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType: 'Reels / Shorts Faceless 9:16 (35–40 dtk · Siap obeeMotion)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 36,
      publishTargets: ['instagram_reels', 'tiktok'],
      leadCtaKeyword: 'RAPI',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 2 · Selasa · Pilar 3 Productivity & Work System · Siap Kirim obeeMotion · CTA "RAPI" · Cover Reels 9:16 Siap Visual Studio',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        savedAt: nowIso,
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SISTEM KERJA RAPI · @KAIDAHKERJA',
          headline: 'Semua Tugas Dibilang “Urgent”? Pakai Aturan 3 Kotak',
          subcopy: 'Ritual 5 menit sebelum jam 9 pagi biar kerjaan inti beres',
          ctaText: 'Komen "RAPI" untuk lembar kerja',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
      },
      body: [
        '[HOOK — 0:00–0:04]',
        'Kalau di kantormu semua tugas dikasih label “urgent”, artinya sebenarnya tidak ada satu pun yang benar-benar terkelola.',
        '',
        '[MASALAH — 0:04–0:11]',
        'Akibatnya kamu sibuk membalas chat seharian, tapi jam 5 sore pekerjaan utamamu belum disentuh sama sekali.',
        '',
        '[SOLUSI: ATURAN 3 KOTAK SEBELUM JAM 9 PAGI — 0:11–0:29]',
        'Luangkan 5 menit sebelum buka grup kantor, bagi tugasmu jadi 3 kotak saja:',
        '• Kotak 1 — WAJIB BERES HARI INI (maksimal 2 tugas yang berdampak langsung ke target atau orang lain).',
        '• Kotak 2 — DICICIL / DIJADWALKAN (tugas penting tapi bukan hari ini).',
        '• Kotak 3 — KONFIRMASI / DELEGASI (tugas dadakan yang harus diklarifikasi deadline-nya dulu ke atasan atau rekan).',
        '',
        '[CTA — 0:29–0:36]',
        'Kerja produktif bukan tentang mencentang 20 hal kecil, tapi membereskan 2 hal yang paling berdampak.',
        'Mau lembar kerja Prioritas 3 Kotak + Laporan Mingguan versi 1 halaman? Komen "RAPI" di bawah!',
        '',
        '---',
        'CATATAN FOOTAGE AMBIENT EDITORIAL (obeeMotion — Super Simpel):',
        '• Footage: Suasana perjalanan pagi di kereta/jalanan berangkat kerja atau kopi pagi + buku catatan di meja sebelum jam 9.',
        '• Teks & Warna: Overlay gelap tipis + poin 3 kotak bersih dengan highlight angka & kata kunci Accent Orange #F19A38.',
      ].join('\n'),
      tiktokCaption:
        'Capek sibuk seharian tapi kerjaan inti nggak kelar? Coba Aturan 3 Kotak ini 5 menit sebelum jam 9 pagi. Komen "RAPI" kalau mau lembar kerjanya! #KaidahKerja #SistemKerjaRapi #ManajemenWaktu #Produktivitas',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #8 — Kamis Minggu 2: Carousel 4:5 (NAIK LEVEL KARIER)
    {
      id: KAIDAH_KERJA_STARTER_QUEUE_IDS[8],
      brandName: 'Kaidah Kerja',
      title: '#8 [NAIK LEVEL KARIER] · Jangan Minta Naik Gaji Cuma Bawa Alasan “Sudah Lama Kerja”: Siapkan 4 Bukti Ini',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Serial NAIK LEVEL KARIER)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 2 · Kamis · Pilar 2 Career Development · 6 Gaya Foto Modern Visual Studio (Sans-Serif · Navy Editorial)',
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
              id: 'kk_w2_8_s1',
              role: 'cover',
              kicker: 'NAIK LEVEL KARIER · NEGOSIASI GAJI',
              headline: 'Jangan Minta Naik Gaji Cuma Bawa Alasan “Sudah Lama Kerja”',
              body: 'Siapkan 4 bukti objektif ini 60 hari sebelumnya — agar atasanmu punya amunisi kuat untuk memperjuangkanmu ke manajemen.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'kk_w2_8_s2',
              role: 'content',
              kicker: 'BUKTI #1 · CATATAN DAMPAK KERJA',
              headline: 'Ubah Daftar Aktivitas Menjadi Bukti Hasil Nyata',
              body: 'Bukan “saya handle laporan rutin”, melainkan “saya merapikan alur laporan sehingga waktu rekap mingguan turun dan keterlambatan berkurang”.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'kk_w2_8_s3',
              role: 'content',
              kicker: 'BUKTI #2 · PERLUASAN TANGGUNG JAWAB',
              headline: 'Bandingkan Jobdesk Awal vs Peran Aktual Sekarang',
              body: '- Catat tanggung jawab tambahan selama 6–12 bulan terakhir\n- Sorot peran kritis yang berjalan konsisten di luar kontrak awal\n- Sampaikan dengan tenang berbasis fakta, bukan keluhan',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'kk_w2_8_s4',
              role: 'content',
              kicker: 'BUKTI #3 · REFERENSI PASAR YANG WAJAR',
              headline: 'Pahami Kisaran Gaji Posisimu di Industri & Kota yang Sama',
              body: 'Gunakan survei gaji kredibel atau data lowongan sejenis sebagai pembanding objektif — bukan sekadar membandingkan dengan kebutuhan pribadi.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'kk_w2_8_s5',
              role: 'content',
              kicker: 'BUKTI #4 · RENCANA NILAI 6 BULAN KE DEPAN',
              headline: 'Tunjukkan Apa yang Akan Kamu Selesaikan Setelah Naik Gaji',
              body: 'Dari kacamata manajemen, penyesuaian gaji jauh lebih mudah disetujui saat terlihat sebagai investasi pada hasil tim di masa depan.',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'kk_w2_8_s6',
              role: 'cta',
              kicker: 'SIMPAN SEBELUM REVIEW TAHUNAN',
              headline: 'Sudah Pernah Mencatat Prestasi Kerjamu Sendiri Tiap Bulan?',
              body: 'Simpan panduan ini untuk persiapan review kinerja berikutnya. Kalau butuh template pencatatan kinerja, tulis "BUTUH" di komentar ya.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Salah satu kesalahan paling sering saat mengajukan penyesuaian gaji adalah datang dengan kalimat: “Saya sudah kerja 3 tahun di sini” atau “Biaya hidup makin naik”.',
        '',
        'Padahal dari kacamata manajemen, atasanmu juga harus menjelaskan alasan kenaikan gajimu ke HRD atau direksi dengan argumen bisnis yang masuk akal.',
        '',
        'Supaya posisimu jauh lebih kuat, mulai kumpulkan 4 bukti ini sejak 60 hari sebelum jadwal evaluasi kinerja:',
        '1. Catatan dampak kerja yang konkret',
        '2. Perbandingan jobdesk awal vs tanggung jawab aktual',
        '3. Referensi kisaran pasar yang relevan dengan industri & wilayah',
        '4. Rencana kontribusi nyata untuk 6 bulan ke depan',
        '',
        'Simpan postingan ini sebelum jadwal review performamu tiba. Menurutmu, di perusahaanmu saat ini proses penyesuaian gaji sudah cukup transparan belum?',
        '',
        '#KaidahKerja #NaikLevelKarier #NegosiasiGaji #KarierIndonesia #TipsKarier #EvaluasiKinerja',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

export function upgradeKaidahKerjaVisualDraft(
  item: ContentQueueItem
): ContentQueueItem | null {
  if (item.status === 'Published') return null;
  if (!(KAIDAH_KERJA_STARTER_QUEUE_IDS as readonly string[]).includes(item.id)) {
    return null;
  }

  // Never overwrite custom user-uploaded photos
  if (item.visualDraft?.single?.bgPhotoUrl) return null;
  if (item.visualDraft?.carousel?.slides?.some((s) => Boolean(s.photoDataUrl))) {
    return null;
  }

  // Check if already upgraded to modern Visual Studio layouts / 9:16 Reels cover
  const isCarousel = item.mediaType === 'carousel';
  if (isCarousel) {
    const slides = item.visualDraft?.carousel?.slides ?? [];
    if (
      item.visualDraft?.fontStyle === 'modern-sans' &&
      slides.some((s) => s.photoLayout === 'magazine-cover') &&
      slides.some((s) => s.photoLayout === 'glass-card')
    ) {
      return null;
    }
  } else {
    if (item.visualDraft?.single?.photoStyle === 'magazine-cover') {
      return null;
    }
  }

  const freshItem = buildKaidahKerjaStarterQueue().find((q) => q.id === item.id);
  if (!freshItem?.visualDraft) return null;

  return {
    ...item,
    metadataSummary: freshItem.metadataSummary,
    visualDraft: freshItem.visualDraft,
    updatedAt: new Date().toISOString(),
  };
}
