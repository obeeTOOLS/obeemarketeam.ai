import type { BrandBrain, ContentQueueItem, ShowcaseProject } from '../shared/marketingTypes';

export const LALU_MAHENDRA_BRAND_ID = 'brand_personal_founder';
export const LALU_MAHENDRA_MASTER_DOC_ID = 'doc_lalu_mahendra_master_context_v24';
export const LALU_MAHENDRA_ECOSYSTEM_DOC_ID = 'doc_lalu_mahendra_obee_ecosystem_v23';
export const LALU_MAHENDRA_ROADMAP_DOC_ID = 'doc_lalu_mahendra_roadmap_90d_v2';

export const LALU_MAHENDRA_VERSION_TAG =
  'PRACTITIONER – EDUCATOR – FOUNDER · obeecreatives ECOSYSTEM v2.4';

export const LALU_MAHENDRA_STORY_HIGHLIGHTS_ID =
  'queue_lalu_p1_00_story_highlights_4frame';

export const LALU_MAHENDRA_MJC_AWARD_COLLAB_ID =
  'queue_lalu_p4_10_carousel_mentor_terbaik_mjc_jatim_collab';

export const LALU_MAHENDRA_STARTER_QUEUE_IDS = [
  LALU_MAHENDRA_STORY_HIGHLIGHTS_ID,
  'queue_lalu_p1_01_reels_foto_belum_laku',
  'queue_lalu_p1_02_reels_bedah_kemasan_kth',
  'queue_lalu_p1_03_reels_applied_lighting',
  'queue_lalu_p1_04_carousel_operator_vs_practitioner',
  'queue_lalu_p1_05_carousel_one_idea_ecosystem',
  'queue_lalu_p1_06_threads_sistem_operasional',
  'queue_lalu_p1_07_carousel_checklist_kemasan',
  'queue_lalu_p1_08_reels_operasional_studio_mentoring',
  'queue_lalu_p1_09_threads_validasi_kelas_produk_digital',
  LALU_MAHENDRA_MJC_AWARD_COLLAB_ID,
] as const;

export const LALU_MAHENDRA_TONE_STYLE =
  'Orang pertama (aku / saya natural) yang hangat, membumi, strategis, analitis, dan berpengalaman tanpa menggurui. Terbuka membedah proses berpikir di balik layar (bukan sekadar pamer hasil akhir), selalu menghubungkan teknik visual/produksi dengan keputusan kreatif, kebutuhan klien, manajemen operasional, dan dampak bisnis nyata.';

export const LALU_MAHENDRA_MANDATORY_DO_USE: string[] = [
  'Jaga positioning inti PRACTITIONER – EDUCATOR – FOUNDER: selalu tautkan keputusan teknis (foto, video, lighting, desain, kemasan, sound) ke kebutuhan klien, standar produksi, operasional, dan hasil bisnis — bukan tutorial alat semata',
  'Gunakan rekam jejak nyata secara jujur dan proporsional (berkarya sejak 2006, S.E. Akuntansi, Manajer Operasional aktif PT Batu Karang / PT BKR, eks SMM Anang Hermansyah & Ashanty, Wakil Ketua GEKRAFS Batu 2024–2027, Mentor MJC Jawa Timur, Ketua Strobistfighter Malang Raya)',
  'Sebut obeecreatives secara konsisten sebagai Master Brand / Branded House ("Creative Business Ecosystem — Empowering Brands, Creating Talents, Producing Ideas") dengan 3 unit bisnis inti (obee Photography @obeephotography, obee Academy @obeeacademy, obee Video / obee Videography @obeevideo) serta layanan desain, kemasan, branding, SMM, strategi konten & web di bawah Master Brand',
  'WAJIB patuhi aturan penulisan nama resmi ekosistem: Master Brand selalu ditulis "obeecreatives" (huruf kecil semua & menyatu tanpa spasi), sedangkan setiap unit/produk turunan selalu diawali "obee" (huruf kecil semua) + spasi + kata belakang (obee Photography, obee Video / obee Videography, obee Academy, obee LinkHub)',
  'Terapkan 4 Pilar Konten Resmi secara terukur: Bedah Kasus & Transformasi Nyata (25%), Realitas Agensi & Opini (20%), Applied Technical Craft (30%), serta Live Mentoring, Studio & Collaboration Showcase (25%)',
  'Jalankan sistem One Idea = Multiple Content Assets & optimalkan Instagram Collab lintas akun (@lalumahendra × @obeecreatives / @obeephotography / @obeeacademy / @obeevideo) dengan CTA natural yang memicu diskusi 2 arah atau lead berkualitas',
  'Jaga integritas fakta: hanya gunakan portofolio & peran yang tercatat di Master Context Profile (Ardent Watch, Garvinoes, POCO, DS-70 Studio Monitor, DRW, Pansela, BR shoes, UMKM & KTH) dan dilarang mengarang klien, angka, atau klaim palsu',
];

export const LALU_MAHENDRA_AVOID_WORDS: string[] = [
  'Holding company (obeecreatives adalah Master Brand / Branded House, bukan holding company)',
  'Penulisan salah "Obee Creatives" / "OBEE CREATIVES" / "Obee Photography" / "Obee Academy" / "Obee Video" (wajib: obeecreatives, obee Photography, obee Academy, obee Video / obee Videography)',
  'Promo spesial',
  'Diskon besar-besaran',
  'Solusi terbaik no. 1',
  'Jangan lewatkan',
  'Buruan order',
  'Tutorial kamera pemula tanpa konteks bisnis atau kebutuhan klien',
  'Motivasi klise tanpa studi kasus atau realitas lapangan',
  'Pamer gear atau teori buku teks yang terpisah dari eksekusi nyata',
];

export const LALU_MAHENDRA_SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'proj_lalu_obee_ecosystem',
    projectName: 'obeecreatives — Creative Business Ecosystem (Master Brand)',
    clientOrContext:
      'www.obeecreatives.com · obeelinkhub.vercel.app · @obeecreatives · Branded House (obee Photography, obee Academy, obee Video)',
    visualHook:
      'Arsitektur Master Brand yang menyatukan produksi foto komersial (@obeephotography), edukasi & mentoring kreatif (@obeeacademy), produksi video & sound komersial (@obeevideo), serta layanan desain grafis, kemasan siap cetak, branding, SMM, strategi konten, dan website di bawah satu standar kualitas.',
  },
  {
    id: 'proj_lalu_commercial_portfolio',
    projectName: 'Portofolio Visual Komersial & Produk Nasional–Lokal',
    clientOrContext:
      'Ardent Watch, Garvinoes, POCO, DS-70 Studio Monitor, DRW, Pansela, BR Shoes, Fashion & Lifestyle',
    visualHook:
      'Produksi foto produk, katalog, advertising, dan video komersial yang dirancang bukan hanya agar enak dipandang, tetapi agar pesan produk terbaca cepat dan siap meningkatkan daya saing di marketplace maupun kampanye iklan.',
  },
  {
    id: 'proj_lalu_umkm_kth_rebranding',
    projectName: 'Pendampingan Rebranding & Kemasan Siap Cetak UMKM & KTH',
    clientOrContext:
      'UMKM Daerah & Kelompok Tani Hutan (KTH) · Malang Raya, Kota Batu & Jawa Timur',
    visualHook:
      'Transformasi nyata kemasan, identitas visual, dan foto katalog produk lokal agar naik kelas dari tampilan seadanya menjadi produk siap bersaing di pasar komersial modern.',
  },
  {
    id: 'proj_lalu_leadership_mentoring',
    projectName: 'Kepemimpinan Komunitas, Mentoring & Perspektif Operasional',
    clientOrContext:
      'Wakil Ketua GEKRAFS Batu (2024–2027) · Mentor MJC Jawa Timur · Ketua Strobistfighter Malang Raya · Manajer Operasional PT Batu Karang (PT BKR)',
    visualHook:
      'Memadukan kepekaan praktisi kreatif sejak 2006 (termasuk pengalaman mengelola SMM Anang Hermansyah & Ashanty) dengan disiplin manajemen operasional aktif & latar belakang Akuntansi (S.E.) dalam setiap kelas, workshop, dan diskusi bisnis.',
  },
];

export const LALU_MAHENDRA_PRODUCT_DETAILS = [
  'IDENTITAS & POSITIONING INTI — LALU MAHENDRA (@lalumahendra):',
  '• Nama Lengkap: Lalu Mahendra Ali Akbar | Nama Personal Brand: Lalu Mahendra (@lalumahendra) | Pendidikan: Sarjana Akuntansi (S.E.) | Basis: Malang Raya & Kota Batu, Jawa Timur (orientasi regional & nasional).',
  '• Positioning Utama: PRACTITIONER – EDUCATOR – FOUNDER. Bukan sekadar operator kamera atau kreator tutorial alat; selalu menghubungkan teknik kreatif dengan keputusan kreatif, kebutuhan klien, standar produksi, manajemen operasional, dan dampak bisnis.',
  '• Rekam Jejak Sejak 2006: Fotografi komersial & produk, videografi & produksi audiovisual, musik/komposisi/sound design, desain grafis, branding & identitas visual, desain kemasan siap cetak, social media management (termasuk pernah menangani SMM Anang Hermansyah & Ashanty), strategi konten & digital marketing, pengembangan bisnis kreatif, operasional tim produksi, serta mentoring UMKM.',
  '• Keunggulan Perspektif Ganda: Saat ini aktif menjabat Manajer Operasional di PT BATU KARANG / PT BKR (industri rokok/tembakau) + S.E. Akuntansi — memadukan ketajaman estetika kreatif dengan realitas operasional, sistem kerja, dan hitung-hitungan bisnis sehari-hari.',
  '• Peran Komunitas & Institusi: Wakil Ketua GEKRAFS Batu (2024–2027), Mentor MJC Jawa Timur, Ketua Strobistfighter Malang Raya.',
  '',
  'ARSITEKTUR EKOSISTEM obeecreatives (MASTER BRAND / BRANDED HOUSE — BUKAN HOLDING COMPANY):',
  '• Aturan Penulisan Resmi: Master Brand selalu ditulis "obeecreatives" (huruf kecil semua & menyatu tanpa spasi). Setiap unit/produk turunan selalu menggunakan "obee" (huruf kecil semua) diikuti spasi + nama unit (obee Photography, obee Video / obee Videography, obee Academy, obee LinkHub).',
  '• Master Brand: obeecreatives (www.obeecreatives.com · obeelinkhub.vercel.app · @obeecreatives) — Positioning: "obeecreatives — Creative Business Ecosystem" | Tagline: "Empowering Brands, Creating Talents, Producing Ideas." | Official Hub @lalumahendra: obeelinkhub.vercel.app/lalumahendra | WhatsApp Resmi: 081335125277 (wa.me/6281335125277).',
  '• 3 Unit Bisnis Inti: (1) obee Photography (@obeephotography) — foto produk komersial, katalog, advertising, marketplace/e-commerce, art direction; (2) obee Academy (@obeeacademy) — kelas foto/video/desain, workshop kreatif, pelatihan UMKM, mentoring & pelatihan institusi/korporasi; (3) obee Video / obee Videography (@obeevideo) — video komersial, iklan, video produk, company profile, campaign/social video, sound design.',
  '• Layanan Resmi di Bawah Master Brand (bukan sub-brand terpisah): Desain grafis, desain kemasan siap cetak, branding & visual identity, company profile, social media management, strategi konten, pengembangan website.',
  '• Portofolio Tercatat: Ardent Watch, Garvinoes, POCO, DS-70 Studio Monitor, DRW, Pansela, BR shoes, produk fashion & lifestyle, serta pendampingan rebranding & kemasan komersial UMKM dan Kelompok Tani Hutan (KTH).',
  '',
  '4 PILAR KONTEN RESMI (@lalumahendra):',
  '1) Bedah Kasus & Transformasi Nyata (25%) — Rebranding, transformasi kemasan, identitas visual, foto katalog, studi kasus UMKM/brand lokal (target: jangkauan audiens baru & share).',
  '2) Realitas Agensi & Opini (20%) — Realitas founder, penetapan harga kreatif, dinamika klien–agensi, manajemen tim & revisi, strategi di atas sekadar estetika (target: otoritas & diskusi).',
  '3) Applied Technical Craft (30%) — Fotografi produk, lighting, videografi, art direction, sound design — SELALU dikaitkan dengan proyek nyata & dampak komersial (target: bukti keahlian).',
  '4) Live Mentoring, Studio & Collaboration Showcase (25%) — Aktivitas mengajar, workshop GEKRAFS/MJC/obee Academy, BTS studio, directing tim, kolaborasi (target: bukti sosial & kepercayaan).',
  '',
  'SISTEM KONTEN & PETA JALAN 90 HARI:',
  '• Prinsip: One Idea = Multiple Content Assets (1 proyek → edukasi di @lalumahendra, portofolio @obeephotography, studi kasus B2B @obeecreatives, materi belajar @obeeacademy, plus BTS & Threads; optimalkan Instagram Collab).',
  '• Fase 1 (Minggu 1–4 · Signal Phase): Benahi bio/profil, konten pin, uji Reels & Carousel dari 4 pilar, daur ulang portofolio yang sudah ada.',
  '• Fase 2 (Minggu 5–8 · Momentum Phase): Bangun serial konten, aktifkan Instagram Collab lintas akun ekosistem, balas komentar dengan konten, duplikasi pemenang.',
  '• Fase 3 (Minggu 9–12+ · Authority Flywheel): Lead magnet, aliran leads layanan agensi, kelas/mentoring, undangan narasumber/pembicara, delegasi produksi ke tim.',
  '',
  'ARSITEKTUR IDENTITAS VISUAL & TIPOGRAFI FINAL EKOSISTEM:',
  '• Tipografi Utama: Geometric Sans-Serif bersih tanpa kaki ala ITC Avant Garde Gothic (web/Visual Studio: Outfit / Montserrat / Plus Jakarta Sans) — mudah dibaca cepat di layar HP, sejalan dengan logo cincin O obeecreatives.',
  '• Jalur Agensi & Produksi (obeecreatives, obee Photography, obee Video / obee Videography & Workspace OS): Editorial Studio Red — Obsidian #0D1117, Charcoal #161B22, Warm Off-White #F6F4EF, aksen Studio Crimson Red #D92626 (maks 10% area; label kecil di latar gelap #F87171).',
  '• Jalur Edukasi & Personal Authority (obee Academy @obeeacademy & @lalumahendra): Navy #162A47, Warm Cream #FAF6F0 / #EFE6DA, aksen Oranye #E87D1E (terang, hangat, ramah belajar & berwibawa).',
  '• Jalur Produk SaaS (MARKETEAM by obeecreatives): Kanvas UI netral + aksen teknologi agar tidak bentrok dengan desain klien.',
].join('\n');

export const LALU_MAHENDRA_VISUAL_GUIDELINES =
  'Estetika Editorial Modern & Bersih (Personal Brand Practitioner–Educator–Founder · Jalur Edukasi & Personal Authority): dominan kanvas hangat #FAF6F0 & #EFE6DA dengan teks Navy tegas #162A47 dan aksen Oranye #E87D1E maksimal 10–15% (selaras dengan obee Academy @obeeacademy). Tipografi Geometric Sans-Serif tanpa kaki ala Avant Garde (Plus Jakarta Sans / Outfit / Montserrat) agar judul sangat tegas dan mudah dibaca cepat di mobile. Untuk aset resmi Master Brand obeecreatives, obee Photography & obee Video gunakan Editorial Studio Red (#0D1117 / #161B22 / #F6F4EF / aksen #D92626 maks 10%). Penulisan teks resmi wajib: "obeecreatives" (huruf kecil semua & menyatu) serta "obee Photography", "obee Video" / "obee Videography", "obee Academy". Gaya layout Minimal-Frame dengan watermark resmi @lalumahendra dan foto kerja asli di studio/mentoring.';

export function isLaluMahendraBrand(brand: BrandBrain): boolean {
  const id = (brand.id || '').trim().toLowerCase();
  const name = (brand.brandName || '').trim().toLowerCase();
  const handle = (brand.visualIdentity?.watermarkHandle || '').trim().toLowerCase();
  return (
    id === LALU_MAHENDRA_BRAND_ID ||
    id === 'brand_lalu_mahendra' ||
    name.includes('lalu mahendra') ||
    name === 'founder kreatif (personal)' ||
    handle === '@lalumahendra' ||
    handle === '@founder.kreatif'
  );
}

export function needsLaluMahendraUpgrade(brand: BrandBrain): boolean {
  const hasMasterDoc = (brand.knowledgeDocs ?? []).some(
    (d) => d.id === LALU_MAHENDRA_MASTER_DOC_ID
  );
  const nameMatches = brand.brandName.trim().toLowerCase() === 'lalu mahendra';
  const handleMatches =
    (brand.visualIdentity?.watermarkHandle || '').trim().toLowerCase() === '@lalumahendra';
  return !hasMasterDoc || !nameMatches || !handleMatches;
}

export function buildLaluMahendraBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();
  return {
    id: LALU_MAHENDRA_BRAND_ID,
    brandName: 'Lalu Mahendra',
    brandMode: 'personal',
    personalProfile: {
      roleTitle: 'Practitioner – Educator – Founder · obeecreatives (Sejak 2006)',
      pronoun: 'aku',
      storyPillars: [
        'Bedah Kasus & Transformasi Nyata (25%) — Rebranding, kemasan siap cetak, foto katalog & studi kasus UMKM/brand lokal',
        'Realitas Agensi & Opini (20%) — Perspektif founder & operasional, pricing kreatif, dinamika klien–agensi, strategi di atas estetika',
        'Applied Technical Craft (30%) — Foto produk, lighting, video, art direction & sound design yang langsung berdampak komersial',
        'Live Mentoring, Studio & Collaboration Showcase (25%) — Workshop GEKRAFS/MJC/obee Academy, BTS studio & ekosistem @obeecreatives',
      ],
      affiliatedBusiness:
        'obeecreatives (@obeecreatives · obeelinkhub.vercel.app) · obee Photography · obee Academy · obee Video',
      signatureSignOff:
        'Kalau di proyek atau bisnismu sendiri gimana kondisinya? Tulis di kolom komentar, kita bedah bareng.',
    },
    industryNiche:
      'Personal Brand Practitioner – Educator – Founder · Creative Business Ecosystem, Produksi Visual Komersial, Branding/Kemasan & Edukasi UMKM',
    productDetails: LALU_MAHENDRA_PRODUCT_DETAILS,
    usp: 'Kombinasi langka sejak 2006: praktisi produksi visual komersial lintas disiplin (foto, video, audio/musik, desain grafis, branding & kemasan) + Sarjana Akuntansi (S.E.) & Manajer Operasional aktif di PT Batu Karang (PT BKR) + pendidik/mentor aktif (Wakil Ketua GEKRAFS Batu, Mentor MJC Jatim, Ketua Strobistfighter Malang Raya, Founder obeecreatives). Selalu menjembatani rasa visual dengan sistem operasional dan dampak bisnis nyata.',
    targetAudience: {
      demographics:
        '3 Segmen Utama (Malang Raya, Kota Batu, Jawa Timur & Nasional): (1) Kreator & Talenta Kreatif (fotografer, videografer, desainer grafis, kreator konten, mahasiswa, freelancer); (2) Pemilik Bisnis & UMKM (brand lokal, F&B, skincare, fashion, KTH & bisnis daerah); (3) Institusi & Pengambil Keputusan (kampus, dinas/pemerintah, EO, perusahaan & brand manager).',
      psychographics:
        'Menghargai insight nyata dari praktisi yang benar-benar turun di lapangan sejak lama, bosan dengan motivasi klise atau tutorial alat tanpa konteks bisnis. Mencari standar kerja profesional, cara berpikir kreatif-strategis, serta partner/mentor yang paham estetika sekaligus realitas operasional bisnis.',
      corePainPoints: [
        'Pemilik bisnis & UMKM sudah keluar biaya foto atau kemasan, tapi tampilan produk belum meyakinkan di rak komersial maupun marketplace',
        'Kreator & freelancer terjebak jadi operator teknis yang perang harga, bingung mengatur brief, revisi, dan komunikasi klien secara profesional',
        'Founder agensi/tim kreatif kesulitan menjaga kualitas visual tetap konsisten sekaligus membangun sistem operasional yang rapi tanpa burnout',
        'Institusi, kampus, dan brand manager kesulitan menemukan pembicara, mentor, atau mitra produksi yang benar-benar menguasai praktik lapangan sekaligus bisnis',
      ],
    },
    toneOfVoice: {
      style: LALU_MAHENDRA_TONE_STYLE,
      doUse: [...LALU_MAHENDRA_MANDATORY_DO_USE],
      avoidWords: [...LALU_MAHENDRA_AVOID_WORDS],
    },
    competitors: [
      'Creative Director & Agency Founder nasional',
      'Commercial Photographer & Visual Educator',
      'Konsultan Branding, Kemasan & Mentor UMKM',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#FAF6F0',
      secondaryColor: '#EFE6DA',
      accentColor: '#E87D1E',
      textColor: '#162A47',
      fontStyle: 'modern-sans',
      layoutStyle: 'minimal-frame',
      watermarkHandle: '@lalumahendra',
    },
    showcaseProjects: LALU_MAHENDRA_SHOWCASE_PROJECTS.map((p) => ({ ...p })),
    knowledgeDocs: [
      {
        id: LALU_MAHENDRA_MASTER_DOC_ID,
        fileName: 'MASTER_CONTEXT_PROFILE_LALU_MAHENDRA_OBEE_CREATIVES.md',
        docTitle: 'Master Context Profile — Lalu Mahendra (@lalumahendra · Practitioner–Educator–Founder)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Lalu Mahendra Ali Akbar (Lalu Mahendra, @lalumahendra · obeelinkhub.vercel.app/lalumahendra) adalah praktisi kreatif lintas disiplin sejak 2006, pendidik/mentor, Manajer Operasional aktif di PT Batu Karang (PT BKR), sekaligus Founder obeecreatives yang berbasis di Malang Raya & Kota Batu, Jawa Timur dengan orientasi regional dan nasional. Berlatar belakang Sarjana Akuntansi (S.E.) dan tanggung jawab operasional aktif, Lalu Mahendra membawa sudut pandang ganda yang langka: ketajaman produksi visual komersial dipadu disiplin manajemen operasional dan bisnis.',
        brandValues: [
          'Positioning Inti: PRACTITIONER – EDUCATOR – FOUNDER (bukan sekadar operator kamera atau pembuat tutorial gear)',
          'Creativity Meets Operational Reality: setiap keputusan visual wajib terhubung ke kebutuhan klien, standar produksi, dan dampak bisnis',
          'Honest Behind-The-Scenes Thinking: berbagi proses berpikir & keputusan nyata di lapangan tanpa menggurui dan tanpa klaim berlebihan',
          'Anti-Fabrikasi: hanya merujuk rekam jejak, portofolio, dan peran nyata yang tercatat di Master Context Profile',
        ],
        taglines: [
          'Practitioner – Educator – Founder.',
          'Menghubungkan Keputusan Kreatif dengan Standar Produksi & Dampak Bisnis.',
        ],
        keyProductsOrServices: [
          'Edukasi, Mentoring & Workshop Kreatif / UMKM (via obee Academy @obeeacademy, MJC Jatim, GEKRAFS Batu)',
          'Produksi Visual Komersial, Foto Produk & Video Iklan (via obee Photography @obeephotography & obee Video @obeevideo)',
          'Branding, Desain Kemasan Siap Cetak, SMM, Strategi Konten & Website (via Master Brand obeecreatives @obeecreatives)',
          'Narasumber, Pembicara, Fasilitator & Creative Partner untuk Kampus, Dinas & Korporasi',
        ],
        visualAndPhotoGuidelines: LALU_MAHENDRA_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Berkarya lintas disiplin sejak 2006: fotografi komersial & produk, videografi & audiovisual, musik/sound design, desain grafis, branding, desain kemasan siap cetak, SMM, strategi konten, operasional tim, dan pendampingan UMKM.',
          'Rekam jejak unik: Sarjana Akuntansi (S.E.), saat ini aktif menjabat Manajer Operasional PT Batu Karang / PT BKR (industri rokok/tembakau), dan pernah menangani Social Media Management Anang Hermansyah & Ashanty.',
          'Kepemimpinan komunitas aktif: Wakil Ketua GEKRAFS Batu (2024–2027), Mentor MJC Jawa Timur, Ketua Strobistfighter Malang Raya.',
          'Portofolio tercatat di Master Context Profile: Ardent Watch, Garvinoes, POCO, DS-70 Studio Monitor, DRW, Pansela, BR shoes, produk fashion & lifestyle, serta pendampingan rebranding & kemasan komersial UMKM dan Kelompok Tani Hutan (KTH).',
        ],
      },
      {
        id: LALU_MAHENDRA_ECOSYSTEM_DOC_ID,
        fileName: 'Arsitektur_Ekosistem_obeecreatives_Master_Brand.md',
        docTitle: 'Arsitektur obeecreatives — Master Brand / Branded House & Aturan Penulisan Resmi',
        category: 'company-profile',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'obeecreatives (www.obeecreatives.com · obeelinkhub.vercel.app · @obeecreatives) dibangun dengan arsitektur Master Brand / Branded House — BUKAN holding company. Positioning resminya adalah "obeecreatives — Creative Business Ecosystem" dengan tagline "Empowering Brands, Creating Talents, Producing Ideas." Personal brand @lalumahendra berperan sebagai wajah pemikir, praktisi, pendidik, dan gerbang kepercayaan utama menuju seluruh ekosistem.',
        brandValues: [
          'Master Brand / Branded House — BUKAN Holding Company',
          'Aturan Penulisan Resmi: Master Brand selalu ditulis "obeecreatives" (huruf kecil semua & menyatu); seluruh unit & turunan selalu diawali "obee" (huruf kecil semua) + spasi + kata belakang (obee Photography, obee Video / obee Videography, obee Academy, obee LinkHub)',
          'One Idea = Multiple Content Assets: 1 proyek menghasilkan aset edukasi, portofolio, studi kasus B2B, materi kelas & diskusi',
          'Kolaborasi Lintas Akun Ekosistem (Instagram Collab) untuk memperluas jangkauan secara organik dan saling menguatkan',
        ],
        taglines: [
          'obeecreatives — Creative Business Ecosystem.',
          'Empowering Brands, Creating Talents, Producing Ideas.',
        ],
        keyProductsOrServices: [
          'Unit Inti #1 · obee Photography (@obeephotography): foto produk komersial, katalog, advertising, marketplace/e-commerce, art direction',
          'Unit Inti #2 · obee Academy (@obeeacademy): kelas foto/video/desain, workshop kreatif, pelatihan UMKM, mentoring & pelatihan institusi',
          'Unit Inti #3 · obee Video / obee Videography (@obeevideo): produksi video komersial, iklan, video produk, company profile, campaign/social video, sound design',
          'Layanan Resmi Master Brand (obeecreatives @obeecreatives): desain grafis, desain kemasan siap cetak, branding & visual identity, company profile, social media management, strategi konten, pengembangan website',
        ],
        visualAndPhotoGuidelines:
          'Aturan Penulisan & Identitas Visual Branded House Final: Master Brand wajib ditulis "obeecreatives" (huruf kecil semua, menyatu); unit/turunan wajib diawali "obee" (huruf kecil semua) + spasi + kata belakang (obee Photography, obee Video / obee Videography, obee Academy, obee LinkHub). Pemersatu keluarga adalah ikon cincin O + wordmark obee dan tipografi Geometric Sans-Serif tanpa kaki ala ITC Avant Garde Gothic (Outfit / Montserrat / Plus Jakarta Sans). Warna dibedakan berdasarkan peran divisi: (1) Jalur Agensi & Produksi — obeecreatives, obee Photography, obee Video & Workspace OS memakai Editorial Studio Red (Obsidian #0D1117, Charcoal #161B22, Warm Off-White #F6F4EF, aksen Crimson Red #D92626 maks 10%); (2) Jalur Edukasi & Personal Authority — obee Academy & @lalumahendra memakai Warm Cream #FAF6F0, Navy #162A47, Oranye #E87D1E; (3) Jalur Produk SaaS — MARKETEAM by obeecreatives memakai UI netral.',
        keyFactsAndProofPoints: [
          'Struktur resmi hanya memiliki 3 unit bisnis inti (obee Photography, obee Academy, obee Video / obee Videography); desain grafis, kemasan, branding, SMM, strategi konten, dan website tetap berada di bawah Master Brand obeecreatives.',
          'Aturan penulisan baku: "obeecreatives" (huruf kecil semua & menyatu) dan "obee Photography", "obee Academy", "obee Video" / "obee Videography" ("obee" selalu huruf kecil semua).',
          'Arsitektur warna final Branded House: Studio Red (#0D1117/#F6F4EF/#D92626) untuk Master Brand, obee Photography & obee Video; Navy–Cream–Oranye (#162A47/#FAF6F0/#E87D1E) untuk obee Academy & @lalumahendra; tipografi utama Geometric Sans-Serif ala Avant Garde tanpa kaki.',
          'Pola repurposing ekosistem: 1 proyek nyata → bedah keputusan kreatif di @lalumahendra → hasil akhir di @obeephotography/@obeevideo → studi kasus B2B di @obeecreatives → materi belajar di @obeeacademy → opini ringan di Threads.',
        ],
      },
      {
        id: LALU_MAHENDRA_ROADMAP_DOC_ID,
        fileName: 'Roadmap_90_Hari_4_Pilar_Lalu_Mahendra.md',
        docTitle: '4 Pilar Konten Resmi (25/20/30/25) & Peta Jalan 90 Hari (@lalumahendra)',
        category: 'other',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Strategi pertumbuhan 90 hari personal brand @lalumahendra berjalan dalam 3 fase terukur: Minggu 1–4 Signal Phase (benahi bio/profil, konten pin, uji Reels & Carousel dari 4 pilar, daur ulang portofolio), Minggu 5–8 Momentum Phase (serial konten, Collab ekosistem, balas komentar dengan konten, ulangi format pemenang), dan Minggu 9–12+ Authority Flywheel (lead magnet, leads layanan agensi, kelas/mentoring, undangan pembicara, delegasi ke tim).',
        brandValues: [
          'Komposisi 4 Pilar Resmi: Bedah Kasus & Transformasi Nyata (25%), Realitas Agensi & Opini (20%), Applied Technical Craft (30%), Live Mentoring, Studio & Collaboration Showcase (25%)',
          'Setiap pilar melayani tujuan spesifik: Reach & Share (Pilar 1), Authority & Diskusi (Pilar 2), Proof of Expertise (Pilar 3), Social Proof & Trust (Pilar 4)',
          'Evaluasi mingguan melalui MARKETEAM Insight Evaluator: duplikasi pemenang, hentikan format lemah, perbaiki 1 angka prioritas',
        ],
        taglines: [
          'Signal Phase → Momentum Phase → Authority Flywheel.',
          'One Idea = Multiple Content Assets.',
        ],
        keyProductsOrServices: [
          'Fase 1 (Minggu 1–4 · Signal Phase): Uji Reels 9:16 + Carousel Editorial 4:5 + Threads Diskusi',
          'Fase 2 (Minggu 5–8 · Momentum Phase): Serial Bedah Kasus UMKM/Kemasan + Collab Lintas Ekosistem obeecreatives',
          'Fase 3 (Minggu 9–12+ · Authority Flywheel): Lead Magnet Praktis, Inbound Brief B2B, Kelas obee Academy & Undangan Pembicara',
        ],
        visualAndPhotoGuidelines:
          'Carousel 4:5 menggunakan gaya Minimal-Frame editorial (#FAF6F0 / #EFE6DA / #162A47 / #E87D1E) di MARKETEAM Visual Studio. Reels 9:16 (35–45 detik) dirancang siap kirim ke KinetikFlow, obeeMotion, dan CutFlow dengan subtitle highlight oranye #E87D1E.',
        keyFactsAndProofPoints: [
          '3 Segmen Audiens wajib terwakili secara bergantian setiap minggu: Kreator & Talenta Kreatif, Pemilik Bisnis & UMKM, serta Institusi & Pengambil Keputusan.',
          'CTA diarahkan natural dan ringan (komentar kata kunci spesifik seperti BEDAH, KEMASAN, CAHAYA, SISTEM, EKOSISTEM atau pertanyaan 2 arah) — nol hard-selling agresif.',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

export function applyLaluMahendraUpgrade(existing: BrandBrain): BrandBrain {
  const fresh = buildLaluMahendraBrandBrain();
  const managedDocIds = new Set([
    'doc_lalu_mahendra_master_context_v2',
    'doc_lalu_mahendra_master_context_v21',
    'doc_lalu_mahendra_master_context_v22',
    'doc_lalu_mahendra_master_context_v23',
    'doc_lalu_mahendra_obee_ecosystem_v2',
    'doc_lalu_mahendra_obee_ecosystem_v22',
    LALU_MAHENDRA_MASTER_DOC_ID,
    LALU_MAHENDRA_ECOSYSTEM_DOC_ID,
    LALU_MAHENDRA_ROADMAP_DOC_ID,
  ]);
  const existingDocs = existing.knowledgeDocs ?? [];
  const mergedDocs = [
    ...existingDocs.filter((d) => !managedDocIds.has(d.id)),
    ...(fresh.knowledgeDocs ?? []),
  ].slice(0, 10);

  return {
    ...existing,
    brandName: fresh.brandName,
    brandMode: 'personal',
    personalProfile: { ...fresh.personalProfile! },
    industryNiche: fresh.industryNiche,
    productDetails: fresh.productDetails,
    usp: fresh.usp,
    targetAudience: {
      demographics: fresh.targetAudience.demographics,
      psychographics: fresh.targetAudience.psychographics,
      corePainPoints: [...fresh.targetAudience.corePainPoints],
    },
    toneOfVoice: {
      style: fresh.toneOfVoice.style,
      doUse: [...fresh.toneOfVoice.doUse],
      avoidWords: [...fresh.toneOfVoice.avoidWords],
    },
    competitors: [...fresh.competitors],
    defaultLanguage: 'id',
    visualIdentity: {
      ...fresh.visualIdentity!,
      ...(existing.visualIdentity?.logoDataUrl
        ? { logoDataUrl: existing.visualIdentity.logoDataUrl }
        : {}),
      ...(existing.visualIdentity?.canvaWorkspaceUrl
        ? { canvaWorkspaceUrl: existing.visualIdentity.canvaWorkspaceUrl }
        : {}),
    },
    showcaseProjects: fresh.showcaseProjects?.map((p) => ({ ...p })),
    knowledgeDocs: mergedDocs,
    updatedAt: new Date().toISOString(),
  };
}

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildLaluMahendraStoryHighlightsItem(
  brandNameOverride = 'Lalu Mahendra'
): ContentQueueItem {
  const nowIso = new Date().toISOString();

  return {
    id: LALU_MAHENDRA_STORY_HIGHLIGHTS_ID,
    brandName: brandNameOverride,
    title:
      '#0 [IG STORY HIGHLIGHT · 4 FRAME 9:16] · Mulai Di Sini, Bedah Kasus, Studio BTS & Mentoring (@lalumahendra)',
    agentSource: 'copywriter',
    channel: 'Instagram Story',
    contentType: 'Instagram Story Highlight Pack (4 Frame · 9:16 · Siap Visual Studio)',
    mediaType: 'carousel',
    imageAspectRatio: '9:16',
    status: 'In Production',
    scheduledFor: getIsoDateOffset(0),
    scheduledTime: '18:30',
    metadataSummary:
      '4 Frame Story Highlight resmi @lalumahendra (Mulai Di Sini · Bedah Kasus · Studio BTS · Mentoring) · Rasio 9:16 siap edit & export di Visual Studio + zona aman stiker IG bawah',
    visualDraft: {
      mode: 'carousel',
      theme: 'brand-guideline',
      layoutStyle: 'minimal-frame',
      fontStyle: 'editorial-serif',
      savedAt: nowIso,
      carousel: {
        aspectRatio: '9:16',
        slides: [
          {
            id: 'lm_hl_s1_mulai',
            role: 'cover',
            kicker: 'HIGHLIGHT 01 · MULAI DI SINI',
            headline: 'Halo, Aku Lalu Mahendra',
            body: 'Praktisi visual komersial sejak 2006 sekaligus aktif sebagai Manajer Operasional. Founder Master Brand @obeecreatives (obee Photography · obee Academy · obee Video). Di sini aku bedah cara mengubah foto produk, kemasan & sistem kerja kreatif jadi dampak bisnis nyata.',
            slideBgTone: 'brand-primary',
            photoLayout: 'editorial-fade',
            storyStickerHint: '🔗 Link: obeelinkhub.vercel.app/lalumahendra (Brand · Kelas · Mentoring)',
          },
          {
            id: 'lm_hl_s2_bedah',
            role: 'content',
            kicker: 'HIGHLIGHT 02 · BEDAH KASUS',
            headline: 'Bukan Cuma Estetik — Harus Siap Jual',
            body: 'Produk lokal bagus sering kalah di rak bukan karena kualitas isinya, tapi kemasan & fotonya tidak terbaca dalam 3 detik. Di @obeecreatives kami benahi hierarki teks, kontras warna rak, pencahayaan, sampai spesifikasi siap cetak.',
            slideBgTone: 'brand-soft',
            photoLayout: 'editorial-fade',
            storyStickerHint: '💬 Question Box / DM: Tulis "KEMASAN" untuk diskusi produkmu',
          },
          {
            id: 'lm_hl_s3_studio',
            role: 'content',
            kicker: 'HIGHLIGHT 03 · STUDIO BTS',
            headline: 'Di Balik Layar Produksi Komersial',
            body: 'Bukan soal kamera paling mahal — tapi keputusan arah cahaya, kontrol pantulan material, dan brief bisnis sebelum pemotretan dimulai bersama @obeephotography & @obeevideo.',
            slideBgTone: 'brand-primary',
            photoLayout: 'editorial-fade',
            storyStickerHint: '📊 Poll: Mau BTS apa minggu ini? (Lighting Produk / Brief Klien)',
          },
          {
            id: 'lm_hl_s4_mentoring',
            role: 'cta',
            kicker: 'HIGHLIGHT 04 · MENTORING',
            headline: 'Kelas, Workshop & Mentoring Lapangan',
            body: 'Berbagi praktik lapangan nyata untuk kreator, UMKM, kampus & institusi — tanpa motivasi klise. Aktif di @obeeacademy · Wakil Ketua GEKRAFS Batu · Mentor MJC Jatim · Strobistfighter Malang Raya.',
            slideBgTone: 'brand-accent',
            photoLayout: 'editorial-fade',
            storyStickerHint: '🔗 Link: obeelinkhub.vercel.app/lalumahendra (Undang Narasumber / Info Kelas)',
          },
        ],
      },
    },
    body: [
      '=== FRAME 1 · HIGHLIGHT: MULAI DI SINI ===',
      'Saran Foto Latar: Foto diri rapi di studio/panggung (misal baju hitam-merah latar peta dunia).',
      'Teks: Praktisi visual komersial sejak 2006 sekaligus aktif sebagai Manajer Operasional. Founder Master Brand @obeecreatives (obee Photography · obee Academy · obee Video). Di sini aku bedah cara mengubah foto produk, kemasan & sistem kerja kreatif jadi dampak bisnis nyata.',
      'Stiker IG Bawah: Link obeelinkhub.vercel.app/lalumahendra → "Brand · Kelas · Mentoring"',
      '',
      '=== FRAME 2 · HIGHLIGHT: BEDAH KASUS ===',
      'Saran Foto Latar: Before–After kemasan Bunga Telang (obeephoto MAGIC) atau foto 2 Jam Tangan @obeephotography.',
      'Teks: Bukan Cuma Estetik — Harus Siap Jual. Di @obeecreatives kami benahi hierarki teks, kontras warna rak, pencahayaan, sampai spesifikasi siap cetak agar produk lokal naik kelas.',
      'Stiker IG Bawah: Question Box / DM "KEMASAN" untuk diskusi brand & kemasan.',
      '',
      '=== FRAME 3 · HIGHLIGHT: STUDIO BTS ===',
      'Saran Foto Latar: Foto/klip penyetelan lampu studio (LIGHTING components) atau diskusi tim di studio.',
      'Teks: Bukan soal kamera paling mahal — tapi keputusan arah cahaya, kontrol pantulan material, dan brief bisnis sebelum pemotretan dimulai bersama @obeephotography & @obeevideo.',
      'Stiker IG Bawah: Polling "Mau lihat BTS apa minggu ini?" (Lighting Produk / Bedah Brief Klien).',
      '',
      '=== FRAME 4 · HIGHLIGHT: MENTORING ===',
      'Saran Foto Latar: Foto mengajar Pelatihan Visual Identity GEKRAFS Batu atau Klinik Usaha Mikro Diskopindag.',
      'Teks: Berbagi praktik lapangan nyata untuk kreator, UMKM, kampus & institusi — tanpa motivasi klise. Aktif di @obeeacademy · Wakil Ketua GEKRAFS Batu · Mentor MJC Jatim · Strobistfighter Malang Raya.',
      'Stiker IG Bawah: Link obeelinkhub.vercel.app/lalumahendra → "Undang Narasumber / Info Kelas"',
    ].join('\n'),
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function buildLaluMahendraStarterQueue(
  brandNameOverride = 'Lalu Mahendra'
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    buildLaluMahendraStoryHighlightsItem(brandNameOverride),
    // #1 — Reels (Pilar 2 · Realitas Agensi & Opini)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[1],
      brandName: brandNameOverride,
      title:
        '#1 [REELS · PILAR 2 OPINI] · Kenapa Foto Produk Bagus Belum Tentu Laku? (Pelajaran Sejak 2006 + Manajer Operasional)',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (38–42 dtk · Pilar 2 Realitas Agensi & Opini · Siap KinetikFlow, obeeMotion & CutFlow)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 40,
      publishTargets: ['instagram_reels', 'tiktok'],
      status: 'In Production',
      scheduledFor: getIsoDateOffset(0),
      scheduledTime: '19:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 2 Realitas Agensi & Opini (20%) · Segmen: Pemilik Bisnis/UMKM & Kreator · Cover Reels 9:16 Siap Visual Studio (Magazine Cover · Sans-Serif · Reels Safe Zone)',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'OPINI PRAKTISI · SEJAK 2006',
          headline: 'Foto Produk Bagus Belum Tentu Laku',
          subcopy: 'Bedah keputusan kreatif & bisnis sebelum kamera dinyalakan',
          ctaText: 'Tulis "BEDAH" di komentar',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Medium close-up Lalu Mahendra di studio (seragam hitam-merah, latar lampu softbox menyala) sambil pegang 1 produk/kemasan di tangan.',
        'Teks Layar: Foto produk sudah estetik, tapi penjualan tetap sepi?',
        'Narasi: Sejak 2006 pegang produksi visual sambil juga menjalankan peran manajer operasional, aku sering lihat satu kesalahan yang sama: produk difoto super estetik, tapi tetap susah laku.',
        '',
        '[MASALAH NYATA — 0:04–0:13]',
        'Visual / Shot: Cut B-roll cepat (2–3 detik) foto produk yang terlalu penuh properti/gelap vs close-up kemasan yang kurang terbaca, lalu kembali ke talking-head.',
        'Teks Layar: Estetik buat fotografer ≠ jelas buat pembeli.',
        'Narasi: Karena fokusnya cuma bikin foto kelihatan keren di mata kreator, bukan menjawab keraguan pembeli di 3 detik pertama. Ukuran produk nggak kebaca, fungsinya kabur, dan kelas harganya nggak terasa.',
        '',
        '[PERSPEKTIF PRAKTISI + OPERASIONAL — 0:14–0:27]',
        'Visual / Shot: B-roll setting lampu studio / diskusi brief di layar laptop bersama tim @obeecreatives (munculkan 3 poin singkat di layar).',
        'Teks Layar: Visual komersial = Keputusan bisnis, bukan sekadar angle. (1) Dijual ke siapa? (2) Bersaing di rak/marketplace mana? (3) 1 alasan orang harus percaya?',
        'Narasi: Di ruang produksi @obeecreatives, sebelum kamera dinyalakan kita tanya 3 hal dulu: produk ini dijual ke siapa, bersaing di rak atau marketplace mana, dan 1 alasan utama orang harus percaya.',
        '',
        '[SOLUSI LANGSUNG — 0:28–0:36]',
        'Visual / Shot: Kembali ke Lalu Mahendra (sedikit punch-in 105% biar terasa dekat & tegas) + tunjukkan hasil foto produk akhir yang bersih & tajam.',
        'Teks Layar: Tulis 1 pesan utama SEBELUM motret.',
        'Narasi: Sebelum foto ulang, tulis dulu 1 pesan utama yang harus langsung ditangkap pembeli tanpa baca caption. Baru pilih lighting dan propertinya.',
        '',
        '[CTA — 0:37–0:40]',
        'Teks Layar: Tulis "BEDAH" di komentar 👇',
        'Narasi: Tulis "BEDAH" di komentar kalau kamu mau aku bikin contoh langsung bedah foto produk yang estetik vs yang benar-benar siap jual.',
        '',
        '--- CAPTION IG REELS ---',
        'Foto produk yang keren di mata fotografer belum tentu langsung bikin pembeli yakin checkout.',
        '',
        'Dari pengalaman produksi visual sejak 2006 sambil aktif menjalankan peran manajer operasional bisnis, masalahnya sering bukan di kamera — tapi di 3 pertanyaan bisnis yang terlewat sebelum pemotretan dimulai.',
        '',
        'Tulis "BEDAH" di komentar kalau kamu mau aku buatkan video bedah langsung perbandingan foto yang sekadar estetik vs foto yang benar-benar siap jual.',
      ].join('\n'),
      tiktokCaption:
        'Foto produk sudah bagus tapi tetap susah jualan? Dari pengalaman visual komersial sejak 2006 sambil aktif di manajemen operasional bisnis, masalahnya sering bukan di kamera — tapi di keputusan kreatif sebelum motret. Tulis "BEDAH" di komentar kalau mau lihat studi kasusnya! #LaluMahendra #ObeeCreatives #FotoProdukKomersial #StrategiVisual #UMKMNaikKelas',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #2 — Reels (Pilar 1 · Bedah Kasus & Transformasi Nyata)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[2],
      brandName: brandNameOverride,
      title:
        '#2 [REELS · PILAR 1 BEDAH KASUS] · Bedah Kemasan UMKM & KTH: 3 Keputusan Desain yang Bikin Produk Lokal Siap Masuk Rak Komersial',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (40–45 dtk · Pilar 1 Bedah Kasus & Transformasi · Collab @obeecreatives)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 42,
      publishTargets: ['instagram_reels', 'tiktok'],
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 1 Bedah Kasus & Transformasi Nyata (25%) · Target: Reach Non-Pengikut & Share · Segmen: UMKM, Brand Lokal & Institusi · Collab @obeecreatives',
      body: [
        '[HOOK — 0:00–0:03]',
        'Teks Layar: Produknya enak, tapi kalah telak cuma gara-gara kemasan.',
        'Narasi: Saat mendampingi UMKM dan Kelompok Tani Hutan, aku sering ketemu produk yang kualitas isinya bagus banget — tapi begitu ditaruh di rak, orang langsung lewat.',
        '',
        '[3 KEPUTUSAN DESAIN — 0:04–0:26]',
        'Teks Layar: 1. Hierarki nama produk · 2. Kontras warna rak · 3. Spesifikasi siap cetak.',
        'Narasi: Waktu kami rebranding kemasan di @obeecreatives, ada 3 hal yang paling cepat mengubah persepsi nilai. Pertama, rapikan hierarki teks supaya nama produk dan keunggulannya terbaca dari jarak satu meter. Kedua, jangan tempel semua warna — pilih kontras yang bikin produk menonjol di sebelah kompetitor. Ketiga, desain wajib siap cetak dari awal supaya hasil produksi tidak meleset dan biaya cetak tetap masuk hitungan margin.',
        '',
        '[DAMPAK BISNIS — 0:27–0:36]',
        'Teks Layar: Kemasan rapi = Pembeli berani bayar harga lebih sehat.',
        'Narasi: Begitu kemasannya naik kelas, produk lokal tidak lagi dipandang sekadar oleh-oleh murah — tapi siap masuk pasar komersial dengan percaya diri.',
        '',
        'CTA: Tulis "KEMASAN" di komentar atau sebut jenis produkmu, biar aku buatkan checklist audit kemasan siap cetak di konten berikutnya.',
      ].join('\n'),
      tiktokCaption:
        'Sering lihat produk lokal atau UMKM yang isinya enak tapi susah naik harga? Biasanya bukan salah produknya, tapi 3 keputusan dasar di kemasannya. Ini catatan lapangan saat mendampingi rebranding kemasan UMKM & KTH bersama @obeecreatives. Tulis "KEMASAN" kalau mau checklist auditnya! #LaluMahendra #DesainKemasan #BrandingUMKM #ObeeCreatives #KemasanProduk',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #3 — Reels (Pilar 3 · Applied Technical Craft)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[3],
      brandName: brandNameOverride,
      title:
        '#3 [REELS · PILAR 3 APPLIED CRAFT] · Bukan Kamera Mahal: 1 Keputusan Arah Cahaya yang Bikin Foto Produk Terlihat Kelas Komersial',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (35–40 dtk · Pilar 3 Applied Technical Craft · Collab @obeephotography & @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 38,
      publishTargets: ['instagram_reels', 'tiktok'],
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 3 Applied Technical Craft (30%) · Target: Proof of Expertise & Save · Segmen: Kreator/Fotografer & Pemilik Brand · Collab @obeephotography & @obeeacademy',
      body: [
        '[HOOK — 0:00–0:03]',
        'Teks Layar: Produk mahal bisa kelihatan murah cuma karena 1 salah arah cahaya.',
        'Narasi: Banyak yang mengira foto produk komersial kayak jam tangan, elektronik, atau skincare itu rahasianya kamera paling mahal. Padahal kuncinya ada di satu keputusan cahaya.',
        '',
        '[APPLIED CRAFT — 0:04–0:24]',
        'Teks Layar: Cahaya dari depan = Datar. Cahaya samping + kontrol refleksi = Dimensi.',
        'Narasi: Kalau cahaya kamu tembak lurus dari depan, tekstur produk langsung hilang dan kemasan jadi datar kayak brosur fotokopian. Di studio @obeephotography, kita geser sumber cahaya ke samping atau sedikit belakang untuk memunculkan dimensi bentuk, lalu kontrol pantulannya sesuai karakter material — logam, kaca, atau doff.',
        '',
        '[DAMPAK KE KLIEN — 0:25–0:33]',
        'Teks Layar: Dimensi terbaca = Persepsi kualitas produk langsung naik.',
        'Narasi: Ketika material produk terasa nyata di layar, klien lebih mudah menjual di harga premium tanpa harus perang diskon.',
        '',
        'CTA: Tulis "CAHAYA" di komentar kalau kamu mau aku bedah skema lighting simpel untuk produk berbahan kaca, logam, atau kemasan plastik.',
      ].join('\n'),
      tiktokCaption:
        'Bukan soal kamera paling mahal. Di fotografi komersial, 1 keputusan arah cahaya + kontrol refleksi menentukan apakah produk terlihat premium atau datar. Ini prinsip yang selalu kami pakai di @obeephotography dan kami ajarkan di @obeeacademy. Tulis "CAHAYA" di komentar untuk bedah skema lighting berikutnya! #LaluMahendra #FotografiProduk #LightingProduk #ObeePhotography #ObeeAcademy',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #4 — Carousel 4:5 (Pilar 2 · Realitas Agensi & Karier Kreatif)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[4],
      brandName: brandNameOverride,
      title:
        '#4 [CAROUSEL 4:5 · PILAR 2] · Belajar Sejak 2006: Bedanya Operator Teknis vs Creative Practitioner & Founder',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (6 Slide · 4:5 · Pilar 2 Realitas Agensi & Karier Kreatif)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 2 Realitas Agensi & Opini (20%) · Segmen: Kreator, Freelancer & Agency Owner · Visual Studio Editorial Serif Minimal-Frame (@lalumahendra)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'lm_p1_4_s1',
              role: 'cover',
              kicker: 'CATATAN PRAKTISI SEJAK 2006',
              headline: 'Bedanya Operator Teknis vs Creative Practitioner',
              body: 'Kenapa banyak kreator yang skill teknisnya bagus, tapi tarifnya mentok dan sering terjebak revisi tanpa ujung?',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'lm_p1_4_s2',
              role: 'content',
              kicker: '01 · CARA MEMULAI PROYEK',
              headline: 'Operator Tanya "Mau Gaya Apa?" — Praktisi Tanya "Mau Jual ke Siapa?"',
              body: 'Operator langsung eksekusi sesuai selera visual. Praktisi membedah target pasar, kanal jualan, dan pesan utama sebelum menentukan konsep.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'lm_p1_4_s3',
              role: 'content',
              kicker: '02 · CARA MENJELASKAN KARYA',
              headline: 'Bukan Sekadar "Biar Estetik", Tapi Punya Alasan Komersial',
              body: 'Saat klien bertanya kenapa warnanya atau arah cahayanya seperti itu, praktisi menjawab dengan logika audiens dan dampak bisnis — bukan selera pribadi.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'lm_p1_4_s4',
              role: 'content',
              kicker: '03 · CARA MENGELOLA PROSES',
              headline: 'Punya Brief Tertulis, Timeline & Batas Revisi yang Jelas',
              body: 'Pengalamanku di manajemen operasional mengajarkan satu hal: bakat kreatif akan cepat habis kalau tidak dijaga oleh sistem kerja yang rapi.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'lm_p1_4_s5',
              role: 'content',
              kicker: '04 · DAMPAK KE NILAI JUAL',
              headline: 'Operator Dibayar Per Jam — Praktisi Dipercaya Sebagai Partner',
              body: 'Begitu klien melihat kamu membantu bisnis mereka tumbuh, percakapan bergeser dari "bisa lebih murah?" menjadi "kapan kita mulai proyek berikutnya?".',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'lm_p1_4_s6',
              role: 'cta',
              kicker: 'DISKUSI · @LALUMAHENDRA',
              headline: 'Di Proyek Terakhirmu, Mana yang Masih Paling Berat Diatur?',
              body: 'Tulis "SISTEM" di komentar kalau kamu mau aku bagikan struktur brief & alur kerja klien yang kupakai di ekosistem @obeecreatives.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Salah satu titik balik terbesarku sejak mulai berkarya di 2006 bukan saat beli alat baru — tapi saat berhenti memosisikan diri sekadar sebagai operator teknis.',
        '',
        'Banyak fotografer, videografer, dan desainer yang karyanya rapi banget, tapi tetap kesulitan menaikkan nilai jasa. Biasanya karena obrolan dengan klien masih berhenti di teknis, belum menyentuh tujuan bisnis klien.',
        '',
        'Geser 6 slide di atas untuk melihat 4 pembeda paling terasa antara operator teknis vs creative practitioner.',
        '',
        'CTA: Simpan postingan ini buat bahan evaluasi proyek berikutnya. Tulis "SISTEM" di komentar kalau kamu ingin aku bedah format brief awal yang bikin klien lebih tenang dan revisi lebih terkendali.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #5 — Carousel 4:5 (Pilar 4 · Mentoring, Studio & Ecosystem Showcase)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[5],
      brandName: brandNameOverride,
      title:
        '#5 [CAROUSEL 4:5 · PILAR 4 EKOSISTEM] · One Idea = 5 Aset Konten: Cara Aku Menggerakkan Ekosistem @obeecreatives Tanpa Burnout',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Pilar 4 Studio & Ecosystem · Collab @obeecreatives)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 4 Live Mentoring, Studio & Collaboration Showcase (25%) · Segmen: Founder, Kreator & Institusi · Collab @obeecreatives · 6 Gaya Foto Modern (Sans-Serif Bersih)',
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
              id: 'lm_p1_5_s1',
              role: 'cover',
              kicker: 'SISTEM PRODUKSI · @LALUMAHENDRA',
              headline: 'One Idea = 5 Aset Konten di Ekosistem obeecreatives',
              body: 'Cara kami mengelola 1 proyek nyata di studio menjadi konten personal brand, portofolio, B2B, hingga materi kelas tanpa kehabisan tenaga.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'lm_p1_5_s2',
              role: 'content',
              kicker: '01 · AKUN PERSONAL (@LALUMAHENDRA)',
              headline: 'Bedah Proses Berpikir & Keputusan Kreatif',
              body: 'Bukan cuma pamer hasil akhir, tapi menjelaskan kenapa konsep, arah cahaya, atau desain kemasan itu dipilih demi menjawab masalah klien.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'lm_p1_5_s3',
              role: 'content',
              kicker: '02 · UNIT PRODUKSI (@OBEEPHOTOGRAPHY & @OBEEVIDEO)',
              headline: 'Etalase Portofolio Komersial & Applied Craft',
              body: '- Arah cahaya bentuk dimensi material\n- Komposisi rapi siap marketplace & iklan\n- Potongan BTS jadi bukti standar studio',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'lm_p1_5_s4',
              role: 'content',
              kicker: '03 · MASTER BRAND (@OBEECREATIVES)',
              headline: 'Studi Kasus B2B & Transformasi Brand',
              body: 'Sebagai Master Brand Creative Business Ecosystem, @obeecreatives merangkum dampak menyeluruh dari branding, kemasan, konten, sampai website.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'lm_p1_5_s5',
              role: 'content',
              kicker: '04 · UNIT EDUKASI (@OBEEACADEMY) & THREADS',
              headline: 'Materi Belajar Praktis & Diskusi Komunitas',
              body: 'Pelajaran lapangan dari proyek nyata diturunkan jadi studi kasus kelas di @obeeacademy serta pemantik diskusi dua arah di Threads.',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'lm_p1_5_s6',
              role: 'cta',
              kicker: 'KOLABORASI · EMPOWERING BRANDS, CREATING TALENTS',
              headline: 'Satu Proyek, Banyak Dampak — Tanpa Bikin Ide dari Nol',
              body: 'Tulis "EKOSISTEM" di komentar kalau kamu mau aku bagikan alur dokumentasi BTS 10 menit di studio biar setiap proyek langsung jadi bahan konten.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Salah satu pertanyaan yang paling sering muncul waktu diskusi di komunitas atau mentoring UMKM: "Mas, gimana caranya bisa tetap produksi proyek klien, ngajar, dan tetap rutin bikin konten tanpa burnout?"',
        '',
        'Jawabannya bukan bikin 5 ide berbeda setiap hari — tapi menjalankan sistem "One Idea = Multiple Content Assets" di dalam ekosistem Master Brand @obeecreatives.',
        '',
        'Dari satu proyek nyata, masing-masing kanal punya peran jelas: @lalumahendra membedah keputusan kreatifnya, @obeephotography & @obeevideo menampilkan portofolio komersialnya, @obeecreatives merangkum studi kasus B2B-nya, dan @obeeacademy menjadikannya materi belajar.',
        '',
        'CTA: Simpan slide ini buat referensi sistem kontenmu. Tulis "EKOSISTEM" di komentar kalau mau aku share checklist dokumentasi BTS cepat di lokasi kerja.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #6 — Threads / Diskusi Komunitas (Pilar 2 & 4 · Realitas Agensi & Operasional)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[6],
      brandName: brandNameOverride,
      title:
        '#6 [THREADS · PILAR 2 & 4 DISKUSI] · Hal Tersulit di Bisnis Kreatif Bukan Cari Ide, Tapi Menjaga Standar Saat Tim Jalan',
      agentSource: 'copywriter',
      channel: 'Threads',
      contentType: 'Threads Diskusi Komunitas (Pilar 2 Realitas Agensi & Pilar 4 Mentoring)',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(6),
      scheduledTime: '20:00',
      metadataSummary:
        'Fase 1 Signal Phase · Pilar 2 Realitas Agensi & Opini + Pilar 4 Mentoring · Tujuan: Komentar 2 Arah & Riset Masalah Nyata Audiens (@lalumahendra)',
      body: [
        'Jujur sebagai orang yang lama berkarya di produksi kreatif sejak 2006 sekaligus aktif duduk di kursi manajer operasional:',
        '',
        'Hal tersulit di bisnis kreatif itu ternyata bukan kehabisan ide.',
        '',
        'Yang paling berat justru 2 hal ini:',
        '1. Menurunkan selera & standar kualitas di kepala founder jadi alur kerja yang bisa dipahami tim tanpa bikin mereka kaku.',
        '2. Menjelaskan ke klien bahwa keputusan visual yang tepat butuh riset dan proses — bukan sekadar cepat jadi dan murah.',
        '',
        'Buat teman-teman kreator, founder agensi, atau pemilik brand di sini: sekarang kamu lagi paling pusing di nomor 1 atau nomor 2?',
        '',
        'CTA: Tulis "1" atau "2" di balasan, plus 1 cerita singkat kondisimu sekarang — nanti yang paling banyak muncul aku bedah jadi Reels khusus minggu depan.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #7 — Carousel 4:5 (Minggu 2 · Pilar 1 Bedah Kasus & Lead Magnet)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[7],
      brandName: brandNameOverride,
      title:
        '#7 [CAROUSEL 4:5 · PILAR 1 BEDAH KASUS] · Checklist 5 Detik Audit Kemasan Produk Lokal Sebelum Naik Cetak',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (6 Slide · 4:5 · Pilar 1 Bedah Kasus & Lead Magnet · Collab @obeecreatives)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 2 Momentum · Pilar 1 Bedah Kasus & Transformasi Nyata (25%) · Lanjutan CTA "KEMASAN" → arahkan ke obeelinkhub.vercel.app/lalumahendra · 6 Gaya Foto Modern (Sans-Serif Bersih)',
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
              id: 'lm_p1_7_s1',
              role: 'cover',
              kicker: 'CHECKLIST LAPANGAN · @LALUMAHENDRA',
              headline: 'Tes 5 Detik Sebelum Kemasan Produkmu Naik Cetak',
              body: 'Jangan sampai keluar biaya cetak jutaan rupiah, tapi begitu masuk rak pembeli tetap bingung produkmu jual apa.',
              slideBgTone: 'brand-primary',
              photoLayout: 'magazine-cover',
            },
            {
              id: 'lm_p1_7_s2',
              role: 'content',
              kicker: 'CEK 01 · HIERARKI 1 METER',
              headline: 'Apakah Nama Produk & Varian Langsung Terbaca dari Jarak 1 Meter?',
              body: 'Taruh desain di meja, mundur 2 langkah. Kalau yang pertama terbaca justru hiasan atau logo terlalu kecil, rombak hierarki teksnya.',
              slideBgTone: 'brand-soft',
              photoLayout: 'swiss-grid',
            },
            {
              id: 'lm_p1_7_s3',
              role: 'content',
              kicker: 'CEK 02 · KONTRAS DI RAK KOMPETITOR',
              headline: 'Menonjol Tanpa Terlihat Ramai',
              body: '- Maksimal 2–3 warna utama yang disiplin\n- Sisakan ruang bernapas (whitespace) di sekitar judul\n- Pastikan kontras teks vs latar tetap tajam di lampu toko',
              slideBgTone: 'brand-primary',
              photoLayout: 'callout-spotlight',
            },
            {
              id: 'lm_p1_7_s4',
              role: 'content',
              kicker: 'CEK 03 · ALASAN BELI DI SISI DEPAN',
              headline: 'Tulis 1 Keunggulan Paling Dicari Pembeli di Bagian Depan',
              body: 'Pembeli jarang langsung membalik kemasan. Tampilkan 1 pembeda utama (misal: tanpa pengawet, bahan lokal pilihan, atau berat bersih jelas) di muka depan.',
              slideBgTone: 'brand-soft',
              photoLayout: 'cinema-letterbox',
            },
            {
              id: 'lm_p1_7_s5',
              role: 'content',
              kicker: 'CEK 04 · SPESIFIKASI SIAP CETAK & MARGIN',
              headline: 'Cek Ukuran Die-Cut, Warna CMYK & Biaya Per Pcs Sebelum Produksi',
              body: 'Di @obeecreatives kami selalu hitung ulang ukuran material dan warna cetak dari awal supaya kemasan terlihat naik kelas tanpa menggerus margin usaha.',
              slideBgTone: 'brand-primary',
              photoLayout: 'polaroid-frame',
            },
            {
              id: 'lm_p1_7_s6',
              role: 'cta',
              kicker: 'AUDIT & KONSULTASI · OBEELINKHUB',
              headline: 'Mau Kemasan Produkmu Naik Kelas & Siap Jual?',
              body: 'Simpan checklist ini sebelum cetak. Klik link di bio (obeelinkhub.vercel.app/lalumahendra) atau tulis "KEMASAN" di komentar untuk diskusi produkmu bareng tim @obeecreatives.',
              slideBgTone: 'brand-accent',
              photoLayout: 'glass-card',
            },
          ],
        },
      },
      body: [
        'Banyak UMKM baru sadar kemasannya kurang kuat justru SETELAH ribuan pcs selesai dicetak — akhirnya harus habiskan stok dulu atau jual dengan margin tipis.',
        '',
        'Padahal sebelum file masuk percetakan, kamu cukup jalankan tes 5 detik ini. Geser 6 slide di atas dan cocokkan satu per satu dengan kemasan produkmu sekarang.',
        '',
        'Kalau butuh bantuan merapikan kemasan siap cetak, foto produk, atau arah brand bareng tim @obeecreatives, akses langsung lewat link di bio: obeelinkhub.vercel.app/lalumahendra.',
        '',
        'CTA: Simpan postingan ini buat pegangan sebelum naik cetak, dan tulis "KEMASAN" di komentar kalau mau kemasan produkmu masuk daftar bedah kasus berikutnya.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #8 — Reels 9:16 (Minggu 2 · Pilar 4 Realitas Founder & Manajemen Operasional)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[8],
      brandName: brandNameOverride,
      title:
        '#8 [REELS · PILAR 4 FOUNDER & OPERASIONAL] · Cara Membagi Fokus Antara Manajemen Operasional, Produksi Studio & Mentoring Tanpa Burnout',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (40–45 dtk · Pilar 4 Live Mentoring, Studio & Operasional · Siap Visual Studio)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 42,
      publishTargets: ['instagram_reels', 'tiktok'],
      status: 'In Production',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:00',
      metadataSummary:
        'Minggu 2 Momentum · Pilar 4 Mentoring, Studio & Operasional (25%) · High Relatability untuk Founder, Kreator & Profesional · Cover Reels 9:16 Siap Visual Studio (Magazine Cover · Sans-Serif)',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SISTEM KERJA · @LALUMAHENDRA',
          headline: 'Pegang Operasional, Studio & Ngajar Tanpa Burnout',
          subcopy: '3 aturan kerja biar waktu nggak habis buat hal mendadak',
          ctaText: 'Tulis "WAKTU" di komentar',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Medium close-up Lalu Mahendra di meja kerja / studio sambil menutup buku catatan atau melihat jadwal hari itu.',
        'Teks Layar: Gimana cara pegang operasional, studio & mentoring tanpa burnout?',
        'Narasi: Banyak yang tanya, gimana aku bisa tetap aktif sebagai manajer operasional, jalankan ekosistem @obeecreatives, sekaligus rutin mentoring UMKM tanpa kehabisan tenaga?',
        '',
        '[REALITAS — 0:04–0:11]',
        'Visual / Shot: Cut cepat B-roll aktivitas nyata (1–2 dtk koordinasi kerja, 1–2 dtk setting studio, 1–2 dtk sesi kelas/mentoring).',
        'Teks Layar: Bukan kerja lebih lama — tapi pisahkan peran & sistemnya.',
        'Narasi: Jawabannya bukan begadang tiap malam. Begitu semua peran dicampur di kepala tanpa sistem, yang capek bukan cuma badan — tapi kualitas keputusan ikut turun.',
        '',
        '[3 ATURAN KERJA — 0:12–0:32]',
        'Visual / Shot: Kembali ke talking-head + munculkan 3 poin tegas di layar (bagian tengah aman zona Reels).',
        'Teks Layar: 1. Pisahkan jam operasional vs jam kreatif · 2. Standarkan brief & checklist tim · 3. Satu kerjaan nyata = bahan konten & materi kelas.',
        'Narasi: Aku pegang 3 aturan sederhana. Pertama, pisahkan blok waktu operasional dan waktu produksi kreatif supaya otak tidak lompat-lompat. Kedua, semua kerjaan berulang di @obeecreatives pakai brief dan checklist tertulis biar tim bisa jalan dengan standar yang sama. Ketiga, setiap proyek nyata dan sesi mentoring langsung didokumentasikan jadi bahan konten @lalumahendra dan materi @obeeacademy.',
        '',
        '[PENUTUP & CTA — 0:33–0:42]',
        'Visual / Shot: Punch-in ringan 105%, tatap kamera hangat dan lugas.',
        'Teks Layar: Sistem yang rapi melindungi energi kreatifmu.',
        'Narasi: Sistem itu bukan bikin kreator jadi kaku — justru bikin kita tetap waras dan konsisten. Tulis "WAKTU" di komentar kalau kamu mau aku share template pembagian blok kerja mingguanku.',
        '',
        '--- CAPTION IG REELS ---',
        'Menjalankan peran aktif di manajemen operasional, membangun ekosistem @obeecreatives, sekaligus mendampingi UMKM & kreator bukan soal siapa yang paling kuat begadang.',
        '',
        'Kuncinya ada di pemisahan peran, checklist kerja yang jelas, dan kebiasaan mengubah aktivitas nyata menjadi aset konten serta materi belajar di @obeeacademy.',
        '',
        'Tulis "WAKTU" di komentar kalau kamu mau lihat template pembagian blok jadwal & alur kerja yang kupakai setiap minggu. Info kolaborasi, kelas & mentoring ada di obeelinkhub.vercel.app/lalumahendra.',
      ].join('\n'),
      tiktokCaption:
        'Gimana caranya tetap aktif di manajemen operasional, pegang studio @obeecreatives, sekaligus mentoring tanpa burnout? Ini 3 aturan kerja sederhana yang bikin energi tetap terjaga dan kualitas tetap stabil. Tulis "WAKTU" di komentar kalau mau template blok jadwalnya! #LaluMahendra #ObeeCreatives #SistemKerja #ProduktifTanpaBurnout #ManajemenOperasional',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // #9 — Threads + IG Story Poll (Minggu 2 · Pilar 4 Validasi Kelas & Produk Digital obee Academy)
    {
      id: LALU_MAHENDRA_STARTER_QUEUE_IDS[9],
      brandName: brandNameOverride,
      title:
        '#9 [THREADS + IG STORY POLL · PILAR 4 VALIDASI] · Mini Riset Topik Workshop & Produk Digital Pertama obee Academy',
      agentSource: 'copywriter',
      channel: 'Threads',
      contentType:
        'Threads Diskusi + 2 Frame IG Story Poll (Validasi Produk Digital obee Academy & obee Business Machine)',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(12),
      scheduledTime: '20:00',
      metadataSummary:
        'Minggu 2 Momentum · Validasi Pasar Produk Digital & Kelas obee Academy (bahan bakar obee Business Machine → obee LinkHub) · Arahkan ke obeelinkhub.vercel.app/lalumahendra',
      body: [
        '=== TEKS THREADS (SIAP POSTING) ===',
        'Lagi menyusun modul praktik & panduan ringkas terbaru bareng tim @obeeacademy dan @obeecreatives — fokusnya bukan teori panjang, tapi template & checklist yang bisa langsung dipakai UMKM atau kreator di hari yang sama.',
        '',
        'Kalau minggu depan cuma boleh pilih SATU yang paling kamu butuhkan sekarang, kamu pilih yang mana?',
        '',
        'A. Panduan + Checklist Audit Kemasan & Foto Produk Siap Jual (biar produk lokal nggak kalah di rak & marketplace)',
        'B. Sistem Konten 30 Hari Anti-Burnout + Alur Dokumentasi BTS 10 Menit',
        'C. Template Brief Klien, Pricing & Alur Kerja Agensi/Freelancer Biar Nggak Terjebak Revisi Tanpa Ujung',
        '',
        'Tulis A, B, atau C di balasan — plus cerita singkat kendalamu sekarang. Yang paling banyak dipilih langsung aku prioritaskan untuk dibedah dan dibuka akses awalnya lewat obeelinkhub.vercel.app/lalumahendra.',
        '',
        '=== PANDUAN 2 FRAME IG STORY POLL (PENDAMPING) ===',
        'Frame 1 (Latar foto meja kerja / laptop / suasana kelas @obeeacademy):',
        '- Teks: "Lagi nyiapin panduan praktik & kelas mini bareng @obeeacademy. Kamu paling butuh yang mana dulu?"',
        '- Stiker Poll 3 Opsi: (1) Audit Kemasan & Foto · (2) Sistem Konten 30 Hari · (3) Brief & Tarif Klien',
        '',
        'Frame 2 (Tutup dengan Question Box + Link Bio Hub):',
        '- Teks: "Atau lagi mentok di bagian lain? Tulis kendalamu di sini — bakal aku pilih 3 kasus untuk dibedah gratis di Reels minggu depan."',
        '- Stiker Link: obeelinkhub.vercel.app/lalumahendra ("Info Kelas & Mentoring")',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    buildLaluMahendraMjcAwardCollabItem(brandNameOverride),
  ];
}

export function buildLaluMahendraMjcAwardCollabItem(
  brandNameOverride = 'Lalu Mahendra'
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const safeBrandName = brandNameOverride.trim() || 'Lalu Mahendra';

  return {
    id: LALU_MAHENDRA_MJC_AWARD_COLLAB_ID,
    brandName: safeBrandName,
    title:
      '#10 [CAROUSEL 6 SLIDE · IG COLLAB @OBEEACADEMY] · MENTOR TERBAIK JATIM: INI POLA MENGAJARNYA',
    agentSource: 'copywriter',
    channel: 'Instagram',
    contentType:
      'Instagram Carousel 6 Slide (4:5 · Pilar 4 Live Mentoring & Collaboration Showcase · IG Collab @lalumahendra × @obeeacademy)',
    mediaType: 'carousel',
    imageAspectRatio: '4:5',
    leadCtaKeyword: 'MENTOR',
    status: 'In Production',
    scheduledFor: getIsoDateOffset(2),
    scheduledTime: '19:30',
    metadataSummary:
      'Pilar 4 Live Mentoring & Collaboration Showcase (25%) · IG Collab @lalumahendra × @obeeacademy · Foto asli panggung Piagam Mentor Terbaik MJC Prov. Jawa Timur 2023 (Fest Ekonomi Milenial 2023 × Pemprov Jatim × Bank Jatim) + Framework 30-50-20 siap contek (Cocok Pinned Post & Highlight Mentoring)',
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
            id: 'lm_mjc_s1',
            role: 'cover',
            kicker: 'MENTORING LAPANGAN · @LALUMAHENDRA × @OBEEACADEMY',
            headline: 'MENTOR TERBAIK JATIM: INI POLA MENGAJARNYA',
            body: 'Terpilih sebagai salah satu Mentor Terbaik MJC Provinsi Jawa Timur 2023 — bukan karena slide bagus, tapi karena 3 prinsip praktik ini.',
            photoDataUrl: '/assets/aistudio/IMG_20231130_204949_777.jpg_164b555f.webp',
            photoFocusY: 28,
            photoCredit: 'Fest Ekonomi Milenial 2023 · Pemprov Jatim · MJC · Bank Jatim',
            slideBgTone: 'brand-soft',
            photoLayout: 'news-card',
          },
          {
            id: 'lm_mjc_s2',
            role: 'content',
            kicker: 'FEST EKONOMI MILENIAL 2023 · PEMPROV JATIM × BANK JATIM',
            headline: 'Piagam Itu Bonus. Ukuran Aslinya Ada di Karya Peserta.',
            body: 'Saat mendampingi talenta muda dan UMKM di Millennial Job Center (MJC) Jawa Timur, satu prinsip selalu kupegang: pelatihan gagal kalau peserta pulang cuma bawa catatan tebal tanpa karya siap pakai.',
            photoDataUrl: '/assets/aistudio/IMG_20231130_204949_777.jpg_164b555f.webp',
            photoFocusY: 28,
            photoCredit: 'Piagam Penghargaan · Lalu Mahendra Ali Akbar · MJC Prov. Jawa Timur 2023',
            slideBgTone: 'brand-primary',
            photoLayout: 'magazine-cover',
          },
          {
            id: 'lm_mjc_s3',
            role: 'content',
            kicker: 'PRINSIP MENTORING #1 · PRAKTISI LAPANGAN',
            headline: 'Berhenti Menunggu Alat Mahal untuk Mulai Berkarya',
            body: 'Di lapangan, banyak pemilik usaha dan kreator berhenti sebelum mulai karena merasa harus punya kamera puluhan juta. Di kelas, kita selalu mulai dari HP di tangan dan produk asli mereka — fokus ke arah cahaya, komposisi, dan pesan jual.',
            slideBgTone: 'brand-soft',
            photoLayout: 'swiss-grid',
          },
          {
            id: 'lm_mjc_s4',
            role: 'content',
            kicker: 'PRINSIP MENTORING #2 · ESTETIKA × OPERASIONAL',
            headline: 'Visual Bagus Saja Tidak Cukup Kalau Tidak Bisa Dijual',
            body: 'Berbekal kerja produksi sejak 2006 di ekosistem obeecreatives sekaligus peran manajemen operasional aktif & latar Akuntansi (S.E.), setiap karya di sesi mentoring wajib menjawab 3 hal: siapa pembelinya, apa nilainya, dan masuk akal secara biaya.',
            slideBgTone: 'brand-soft',
            photoLayout: 'swiss-grid',
          },
          {
            id: 'lm_mjc_s5',
            role: 'content',
            kicker: 'OUTPUT PRAKTIK · FRAMEWORK 30-50-20',
            headline: 'Pola Sesi Praktik yang Bisa Langsung Dicontek',
            body: '• 30% Bedah Masalah Nyata (audit foto, kemasan, atau alur jualan peserta).\n• 50% Eksekusi Langsung (foto ulang, revisi bio/caption, atau hitung HPP di tempat).\n• 20% Review Terbuka (karya dibedah di layar agar langsung siap pakai besok pagi).',
            slideBgTone: 'brand-primary',
            photoLayout: 'swiss-grid',
          },
          {
            id: 'lm_mjc_s6',
            role: 'cta',
            kicker: 'IG COLLAB · @LALUMAHENDRA × @OBEEACADEMY',
            headline: 'Pola Ini yang Kini Kami Bawa Penuh ke obee Academy',
            body: 'Simpan carousel ini untuk acuan sesi belajar tim atau program UMKM. Untuk undangan narasumber, mentoring, atau In-House Workshop bareng @obeeacademy, tulis "MENTOR" di komentar atau cek obeelinkhub.vercel.app/lalumahendra.',
            slideBgTone: 'brand-accent',
            photoLayout: 'glass-card',
          },
        ],
      },
    },
    body: [
      'Di panggung Fest Ekonomi Milenial 2023 (Pemprov Jawa Timur × MJC × Bank Jatim), aku menerima Piagam Penghargaan sebagai salah satu Mentor Terbaik Millennial Job Center (MJC) Provinsi Jawa Timur.',
      '',
      'Tapi buatku pribadi, piagam di panggung itu cuma bonus. Ukuran berhasil atau tidaknya sebuah sesi mentoring selalu sederhana: apakah peserta pulang membawa karya nyata yang bisa langsung dipakai jualan besok pagi, atau cuma membawa catatan yang berhenti di buku?',
      '',
      'Dari ratusan jam mendampingi UMKM dan talenta kreatif sejak MJC hingga membangun ekosistem obeecreatives dan unit edukasi obee Academy (@obeeacademy), ada 3 hal yang selalu kami jaga di kelas:',
      '1. Mulai dari alat yang sudah ada di tangan peserta (HP & produk aslinya), bukan menunggu studio mahal.',
      '2. Tautkan setiap keputusan visual ke kebutuhan pembeli, alur operasional, dan hitungan margin.',
      '3. Jalankan porsi 30% bedah masalah nyata · 50% praktik langsung · 20% review terbuka di layar.',
      '',
      '🤝 SETTING POSTING: Aktifkan fitur Instagram Collab → Invite Collaborator "@obeeacademy" saat publish agar tampil serentak di profil @lalumahendra dan @obeeacademy (sangat cocok dijadikan Pinned Post & masuk Highlight "Mentoring").',
      '',
      '👇 Kalau kamu atau instansimu sedang menyusun kelas praktik, mentoring UMKM, atau butuh narasumber/In-House Workshop bareng @obeeacademy, tulis "MENTOR" di komentar atau cek profil lengkap & kontak resmi di obeelinkhub.vercel.app/lalumahendra (WA 081335125277).',
      '',
      '#LaluMahendra #obeeAcademy #obeecreatives #MentorMJC #MentoringUMKM',
    ].join('\n'),
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function patchLaluMahendraOperationalWording(
  item: ContentQueueItem
): ContentQueueItem | null {
  if (
    item.id !== LALU_MAHENDRA_STARTER_QUEUE_IDS[1] &&
    item.id !== LALU_MAHENDRA_STARTER_QUEUE_IDS[6]
  ) {
    return null;
  }
  const hasOldWording =
    /Eks Manajer Operasional|pernah jadi manajer operasional|pernah duduk di sisi operasional|pernah duduk di kursi manajer operasional/i.test(
      `${item.title}\n${item.body}\n${item.tiktokCaption ?? ''}`
    );
  if (!hasOldWording) return null;

  return {
    ...item,
    title: item.title.replace(/Eks Manajer Operasional/gi, 'Manajer Operasional'),
    body: item.body
      .replace(
        /sampai pernah jadi manajer operasional/gi,
        'sambil juga menjalankan peran manajer operasional'
      )
      .replace(
        /dan pernah duduk di kursi manajer operasional/gi,
        'sekaligus aktif duduk di kursi manajer operasional'
      ),
    tiktokCaption: item.tiktokCaption
      ? item.tiktokCaption.replace(
          /sampai pernah duduk di sisi operasional bisnis/gi,
          'sambil aktif di manajemen operasional bisnis'
        )
      : item.tiktokCaption,
    updatedAt: new Date().toISOString(),
  };
}

export function upgradeLaluMahendraCarousel5Draft(
  item: ContentQueueItem
): ContentQueueItem | null {
  if (item.id !== LALU_MAHENDRA_STARTER_QUEUE_IDS[5]) return null;
  if (item.status === 'Published') return null;

  const existingSlides = item.visualDraft?.carousel?.slides ?? [];
  const hasCustomPhotos = existingSlides.some((s) => Boolean(s.photoDataUrl));
  if (hasCustomPhotos) return null;

  const alreadyUpgraded =
    item.visualDraft?.fontStyle === 'modern-sans' &&
    existingSlides.some((s) => s.photoLayout === 'magazine-cover');
  if (alreadyUpgraded) return null;

  const freshItem = buildLaluMahendraStarterQueue(item.brandName).find(
    (q) => q.id === LALU_MAHENDRA_STARTER_QUEUE_IDS[5]
  );
  if (!freshItem?.visualDraft) return null;

  return {
    ...item,
    metadataSummary: freshItem.metadataSummary,
    visualDraft: freshItem.visualDraft,
    updatedAt: new Date().toISOString(),
  };
}

export function upgradeLaluMahendraReels1Draft(
  item: ContentQueueItem
): ContentQueueItem | null {
  if (item.id !== LALU_MAHENDRA_STARTER_QUEUE_IDS[1]) return null;
  if (item.status === 'Published') return null;

  if (item.visualDraft?.single?.bgPhotoUrl) return null;
  if (item.visualDraft?.single?.photoStyle === 'magazine-cover' && item.body.includes('Visual / Shot:')) {
    return null;
  }

  const freshItem = buildLaluMahendraStarterQueue(item.brandName).find(
    (q) => q.id === LALU_MAHENDRA_STARTER_QUEUE_IDS[1]
  );
  if (!freshItem?.visualDraft) return null;

  return {
    ...item,
    metadataSummary: freshItem.metadataSummary,
    body: freshItem.body,
    visualDraft: freshItem.visualDraft,
    updatedAt: new Date().toISOString(),
  };
}
