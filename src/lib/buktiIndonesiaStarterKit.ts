import type { BrandBrain, ContentQueueItem, ShowcaseProject } from '../shared/marketingTypes';
import { BUKTI_INDONESIA_LOGO_DATA_URL } from './buktiIndonesiaLogoDataUrl';
import { DEFAULT_GOOGLE_DRIVE_FOLDER_URL } from './googleDriveAssets';

export const BUKTI_INDONESIA_BRAND_ID = 'brand_bukti_indonesia';
export const BUKTI_INDONESIA_BLUEPRINT_VERSION_TAG =
  'EARTHY NUSANTARA EDITORIAL · MEDIA EDITORIAL DIGITAL 2026';

export const BUKTI_INDONESIA_STARTER_QUEUE_IDS = [
  'queue_bukti_pin_01_manifesto',
  'queue_bukti_pin_02_bukti001',
  'queue_bukti_pin_03_dulu_sekarang',
  'queue_bukti_rubrik_04_dibalikpeta',
  'queue_bukti_grid_05_kelimutu',
  'queue_bukti_grid_06_banda',
  'queue_bukti_grid_07_sumba',
  'queue_bukti_grid_08_pinisi',
  'queue_bukti_grid_09_waerebo',
] as const;

export const BUKTI_INDONESIA_OFFICIAL_BIO = [
  'Handle: @buktiindonesia | Name: Bukti Indonesia | Media Editorial Digital | Kategori: Media',
  '🇮🇩 Buka Mata! Ini Indonesia.',
  '🧭 Media editorial digital: mendokumentasikan, memverifikasi & menceritakan kekayaan Indonesia lewat visual, data, sejarah & manusia di baliknya',
  '📍 Arsip terverifikasi · Koordinat & sumber primer',
  '👇 Rumah arsip editorial lengkap',
  'Link: buktiindonesia.com',
].join('\n');

export const BUKTI_INDONESIA_TONE_STYLE =
  'Hangat, berwibawa, jernih, dan berbasis verifikasi lapangan seperti redaksi media editorial dokumenter modern — bukan brosur pariwisata yang seremonial, bukan akun informasi umum yang menyalin fakta tanpa sumber primer, dan bukan portal berita konvensional yang mengejar breaking news sensasional.';

export const BUKTI_INDONESIA_MANDATORY_DO_USE: string[] = [
  'WAJIB cantumkan format metadata penutup di bagian bawah setiap caption/artikel: "📍 Koordinat/Lokasi · 📚 Sumber: ... · 📸 Kredit Foto: ..."',
  'Gunakan tagline utama "Buka Mata! Ini Indonesia." untuk hook/outro dan misi pendukung "Merawat Budaya & Fakta Nusantara" untuk bio/editorial',
  'Buka setiap konten dengan prinsip "Show, Don\'t Just Tell" — hadirkan minimal 1 bukti visual autentik + 1 fakta/angka/koordinat terverifikasi yang layak disimpan (saveable)',
  'Terapkan disiplin Slow Journalism & Verifikasi Fakta: utamakan kedalaman arsip abadi (evergreen) daripada berita cepat (breaking news); rujuk sumber primer yang bisa dicek (BRIN, ANRI, KITLV, BPS, jurnal ilmiah, arsip sejarah, atau kesaksian penjaga lokal) dan luruskan mitos populer dengan bukti nyata',
  'Gunakan penomoran arsip khas untuk 4 rubrik utama: BUKTI #001 (Data & Verifikasi), DI BALIK PETA (Geografi & Koordinat), DULU vs SEKARANG (Arsip Sejarah), dan PENJAGA NUSANTARA (Manusia di Baliknya)',
  'Perlakukan buktiindonesia.com sebagai Rumah Arsip Editorial Utama (artikel mendalam bernomor arsip) dan media sosial (Instagram, Facebook Page, TikTok) sebagai etalase distribusi yang selalu mengarahkan pembaca ke arsip lengkap di website + CTA diskusi sehat ("Daerah atau arsip mana lagi yang wajib kita verifikasi berikutnya?")',
];

export const BUKTI_INDONESIA_AVOID_WORDS: string[] = [
  'MENCUNGKAP FAKTA (typo logo lama — DILARANG KERAS dipakai)',
  'Bikin merinding!',
  'Viral! Wajib tahu sebelum dihapus!',
  'Auto bangga jadi orang Indonesia!',
  'Terlalu keren untuk dilewatkan',
  'Surga tersembunyi / hidden gem wajib dikunjungi akhir pekan ini (gaya akun wisata generik tanpa data, sejarah, atau verifikasi lapangan)',
  'Klaim fakta, sejarah, atau angka tanpa sumber primer yang dapat diverifikasi',
  'Mengunggah foto atau arsip orang lain tanpa kredit fotografer/lembaga arsip',
  'Gaya bahasa brosur dinas/kementerian pariwisata yang kaku dan seremonial',
  'Gaya portal berita konvensional / breaking news yang terburu-buru, clickbait, partisan, atau memecah belah',
];

export const BUKTI_INDONESIA_SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'proj_bukti_web_arsip',
    projectName: 'Rumah Arsip Editorial Utama · buktiindonesia.com (Website-First)',
    clientOrContext: 'Portal Media Editorial Digital & SEO Abadi · Pusat Dokumentasi Bernomor Arsip',
    visualHook:
      'Menjadi rumah utama setiap laporan mendalam, verifikasi data/sumber primer, peta koordinat, dan direktori budaya abadi — sementara Instagram, Facebook Page, dan Reels berfungsi sebagai etalase distribusi.',
  },
  {
    id: 'proj_bukti_rubrik_nomor',
    projectName: 'Rubrik Signature · BUKTI #001 (Data & Verifikasi Bernomor)',
    clientOrContext: 'Format Big Stat & Editorial Carousel 4:5 · Dimensi Data & Fakta Lapangan',
    visualHook:
      'Setiap edisi arsip bernomor (BUKTI #001, #002, dst.) memverifikasi 1 fakta atau meluruskan 1 mitos tentang Indonesia dengan angka, koordinat lokasi, dan sumber primer yang dapat dicek.',
  },
  {
    id: 'proj_bukti_dibalikpeta',
    projectName: 'Rubrik Signature · DI BALIK PETA (Geografi, Ekologi & Koordinat)',
    clientOrContext: 'Format Editorial & Social Card · Dimensi Visual & Konteks Geografis',
    visualHook:
      'Membedah lokasi nyata di peta Nusantara dengan stempel koordinat (contoh: 07°36\'S · MAGELANG), konteks ekologis, geologis, dan kultural di baliknya — bukan sekadar rekomendasi jalan-jalan.',
  },
  {
    id: 'proj_bukti_dulu_sekarang',
    projectName: 'Rubrik Signature · DULU vs SEKARANG (Verifikasi Arsip Sejarah)',
    clientOrContext: 'Format Before–After Split · Dimensi Sejarah & Arsitektur Nusantara',
    visualHook:
      'Menyandingkan foto arsip sejarah (KITLV/ANRI/koleksi lama) dengan dokumentasi hari ini untuk membuktikan jejak peradaban, perubahan lanskap, dan ketahanan arsitektur Nusantara.',
  },
  {
    id: 'proj_bukti_penjaga',
    projectName: 'Rubrik Signature · PENJAGA NUSANTARA (Manusia di Balik Kekayaan)',
    clientOrContext: 'Format Portrait Editorial 4:5, Artikel Fitur & Reels · Dimensi Manusia',
    visualHook:
      'Mengangkat sosok pengrajin tenun, perawat situs sejarah, petani rempah, nelayan adat, dan peneliti lapangan dengan sudut pandang intim ala jurnalisme dokumenter.',
  },
];

export const BUKTI_INDONESIA_PRODUCT_DETAILS = [
  'IDENTITAS & POSITIONING INTI — MEDIA EDITORIAL DIGITAL NUSANTARA (buktiindonesia.com · @buktiindonesia):',
  '• Definisi Utama: Media editorial digital yang mendokumentasikan, memverifikasi, dan menceritakan kekayaan Indonesia melalui 4 dimensi utama: Visual, Data, Sejarah, dan Manusia di baliknya.',
  '• Tagline Utama (Public Facing / Hook): "Buka Mata! Ini Indonesia."',
  '• Misi Pendukung (Bio / Editorial): "Merawat Budaya & Fakta Nusantara"',
  '• Pembeda Utama (White Space): Bukan sekadar akun media sosial tentang keindahan alam/pariwisata (brosur destinasi), bukan akun informasi umum yang menyalin fun-fact tanpa verifikasi, dan bukan portal berita konvensional yang mengejar breaking news. Bukti Indonesia menjalankan Slow Journalism & arsip abadi (evergreen) yang memadukan estetika dokumenter sinematik + disiplin verifikasi sumber primer + cerita manusia lokal.',
  '• Arsitektur Website-First: buktiindonesia.com adalah Rumah Arsip Editorial Utama (artikel mendalam & indeks arsip bernomor); Instagram, Facebook Page, dan TikTok berfungsi sebagai etalase distribusi multi-format dari setiap edisi arsip.',
  '',
  '5 PILAR EDITORIAL PROPORSIONAL:',
  '1) Alam, Ekologi & Geografi Terverifikasi (30%): Fenomena geografis, keanekaragaman hayati, dokumentasi lanskap autentik, dan koordinat peta.',
  '2) Budaya, Tradisi & Pengetahuan Lokal (25%): Tenun, kriya, upacara adat, bahasa, dan kuliner tradisional beserta asal-usul terverifikasi.',
  '3) Sejarah, Arsip & Arsitektur (20%): Candi, kota tua, benteng, rumah adat, pelurusan mitos sejarah, dan perbandingan arsip Dulu vs Sekarang.',
  '4) Manusia di Baliknya / Penjaga Nusantara (15%): Profil pengrajin, juru pelihara situs, peneliti lapangan, dan komunitas konservasi lokal.',
  '5) Dokumentasi Peristiwa Budaya & Catatan Lapangan (10%): Liputan editorial festival adat, pameran warisan, dan catatan perjalanan beretika.',
  '',
  '4 RUBRIK SIGNATURE & PEMETAAN GAYA VISUAL MARKETEAM:',
  '• BUKTI #001 (Data & Verifikasi Bernomor) → Gaya Visual: Big Stat / Editorial',
  '• DI BALIK PETA (Geografi, Ekologi & Koordinat) → Gaya Visual: Editorial / Social Card',
  '• DULU vs SEKARANG (Perbandingan Arsip Sejarah) → Gaya Visual: Before–After Split',
  '• PENJAGA NUSANTARA (Manusia di Baliknya) → Gaya Visual: Editorial / Quote',
  '',
  'STANDAR WAJIB VERIFIKASI & PENUTUP (GUARDRAIL REDAKSI):',
  '• Setiap unggahan/artikel WAJIB menyertakan baris metadata: "📍 Koordinat/Lokasi · 📚 Sumber: ... · 📸 Kredit Foto: ..."',
  '• Prioritaskan sumber primer yang dapat dilacak (BRIN, ANRI, KITLV, BPS, UNESCO, jurnal akademik, atau catatan wawancara lapangan).',
  '',
  '4 JALUR MONETISASI & KEMITRAAN EDITORIAL:',
  '1) Sponsored Editorial & Laporan Khusus Daerah/Institusi (Pemda, Museum, BUMN, Ekosistem Budaya & Konservasi) — tetap dengan standar jurnalisme visual, bukan iklan kaku.',
  '2) Media Partner Resmi Festival Budaya, Pameran Arsip/Heritage & Forum Kebudayaan Nusantara.',
  '3) Kolaborasi Storytelling Editorial bersama Eco-Resort, Hotel Heritage, dan Brand Kriya/Lokal Nusantara.',
  '4) Lisensi Arsip Visual, Publikasi Khusus / e-Book Arsip Kurasi, dan Merchandise Editorial Bernomor.',
  '',
  'PETA JALAN AKTIVASI & MONETISASI (90 HARI):',
  '• Hari 1–30 (Pondasi Arsip Website-First & 4 Rubrik): Terbitkan 12–16 edisi arsip bernomor perdana di buktiindonesia.com beserta distribusi Carousel 4:5 & Reels untuk BUKTI #001, DI BALIK PETA, DULU vs SEKARANG, dan PENJAGA NUSANTARA.',
  '• Hari 31–60 (Pertumbuhan Save/Share & Komunitas Penjaga): Aktivasi CTA diskusi daerah & kurasi kontributor foto/arsip lokal; pantau target baseline Save > 4%, Share > 2%, dan trafik rujukan konsisten ke buktiindonesia.com.',
  '• Hari 61–90 (Validasi Kemitraan Editorial & Media Partner): Mulai penawaran resmi Media Partner Festival Budaya, Sponsored Editorial dokumenter bersama museum/Pemda/BUMN/eco-resort, serta paket kurasi arsip institusi.',
  '• Jangka Panjang (Ekosistem Arsip & Publikasi Khusus): Luncurkan e-Book Arsip Kurasi Nusantara, lisensi dokumentasi visual beretika, dan merchandise editorial bernomor edisi terbatas.',
  '',
  'PUSTAKA ASET GOOGLE DRIVE TERHUBUNG:',
  `• Folder Pustaka Utama: ${DEFAULT_GOOGLE_DRIVE_FOLDER_URL}`,
  '• Auto-deteksi subfolder "Bukti Indonesia" di Media Vault & AI Photo Prompt Director.',
  '',
  'BIO INSTAGRAM RESMI (@buktiindonesia):',
  BUKTI_INDONESIA_OFFICIAL_BIO,
].join('\n');

export const BUKTI_INDONESIA_VISUAL_GUIDELINES = [
  `${BUKTI_INDONESIA_BLUEPRINT_VERSION_TAG}: Palet resmi Earthy Nusantara Editorial — Hijau Rimba #1F4E3D (Primary / latar editorial & tombol utama), Hijau Gelap #16362A (Secondary / bayangan sinematik), Terracotta #C1633B (Accent / tag rubrik, aksen tradisi & sorotan), Krem Pasir #F4EFE6 (Teks terang & latar catatan editorial), serta aksen pendukung Mustard Emas #D9A441 (highlight angka & badge), Tinta Tanah #2B241C (teks di atas krem), Abu Batu #4E5D63 (penanda Sejarah), dan Maroon Tenun #9B5470 (penanda Event).`,
  'ATURAN LOGO & WATERMARK: Pensiunkan logo lama bertuliskan typo "MENCUNGKAP FAKTA". Gunakan lencana segel monokrom Krem Pasir (#F4EFE6) di atas Hijau Rimba (#1F4E3D) dari Ikon "B" bersih (Burung + Stupa + Gunung + Ombak) untuk watermark di atas foto, poster, dan carousel agar tidak bertabrakan warna dengan lanskap. Ikon Full-Color hanya dipakai di Avatar/Header Web/Outro polos.',
  'ARAH VISUAL EDITORIAL (4:5 DOKUMENTER FUJIFILM): Tinggalkan gaya brosur wisata jenuh warna maupun checkerboard kaku. Gunakan komposisi 80% fotografi/Reels dokumenter 4:5 bergaya warna hangat film Fujifilm (natural grain halus, cahaya pagi/sore, manusia berinteraksi dengan ruang/karya) + 20% kartu verifikasi data & perbandingan arsip.',
  'TIPOGRAFI & MOTIF ARSIP: Playfair Display (Editorial Serif) untuk judul redaksi, Plus Jakarta Sans / Montserrat untuk isi yang bersih, dan gaya monospace untuk stempel koordinat/nomor arsip (contoh: 07°36\'S · MAGELANG · BUKTI #014). Watermark resmi: "@buktiindonesia".',
].join(' ');

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isBuktiIndonesiaBrand(brand?: Pick<BrandBrain, 'id' | 'brandName'>): boolean {
  if (!brand) return false;
  if (brand.id === BUKTI_INDONESIA_BRAND_ID) return true;
  return brand.brandName.trim().toLowerCase().includes('bukti indonesia');
}

export function needsBuktiIndonesiaUpgrade(brand?: BrandBrain): boolean {
  if (!brand) return false;
  const vi = brand.visualIdentity;
  const hasBlueprintTag = (brand.knowledgeDocs ?? []).some(
    (d) => d.id === 'doc_bukti_indonesia_blueprint_2026'
  );
  const hasVisualIdentity = hasBlueprintTag
    ? Boolean(vi?.primaryColor && vi?.secondaryColor && vi?.accentColor && vi?.logoDataUrl)
    : vi?.primaryColor?.toUpperCase() === '#1F4E3D' &&
      vi?.accentColor?.toUpperCase() === '#C1633B' &&
      Boolean(vi?.logoDataUrl);
  const hasMandatoryFooterRule = (brand.toneOfVoice?.doUse ?? []).some((rule) =>
    rule.includes('Koordinat/Lokasi')
  );
  const hasEditorialMediaV2 = Boolean(
    brand.usp?.includes('mendokumentasikan, memverifikasi, dan menceritakan')
  );
  const hasMasterRoadmap = (brand.productDetails || '').includes(
    'PETA JALAN AKTIVASI & MONETISASI (90 HARI)'
  );
  return (
    !hasBlueprintTag ||
    !hasVisualIdentity ||
    !hasMandatoryFooterRule ||
    !hasEditorialMediaV2 ||
    !hasMasterRoadmap
  );
}

export function buildBuktiIndonesiaBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();

  return {
    id: BUKTI_INDONESIA_BRAND_ID,
    brandName: 'Bukti Indonesia',
    brandMode: 'business',
    industryNiche:
      'Media Editorial Digital & Arsip Terverifikasi Kekayaan Nusantara — Visual, Data, Sejarah & Manusia (buktiindonesia.com · @buktiindonesia)',
    productDetails: BUKTI_INDONESIA_PRODUCT_DETAILS,
    usp: 'Media editorial digital yang mendokumentasikan, memverifikasi, dan menceritakan kekayaan Indonesia melalui visual, data, sejarah, dan manusia di baliknya ("Show, Don\'t Just Tell") — pembeda utama dari akun pariwisata, akun informasi umum, maupun portal berita konvensional.',
    targetAudience: {
      demographics:
        '1) Urban Curious Readers & Explorers (45%): Usia 22–40 tahun, profesional muda, pekerja kreatif, & pembaca long-form di kota besar Indonesia. 2) Cultural, History & Documentary Enthusiasts (35%): Pencinta sejarah, fotografer dokumenter, akademisi/mahasiswa, komunitas adat & diaspora Indonesia. 3) Partner Editorial & Institusi B2B (20%): Lembaga kebudayaan, museum, Pemda/BUMN, komunitas konservasi, hotel heritage/eco-resort & brand kriya Nusantara.',
      psychographics:
        'Lelah dengan portal berita konvensional yang sensasional dan akun media sosial wisata/informasi umum yang dangkal; menghargai slow journalism, kedalaman riset, verifikasi sumber primer, perbandingan arsip sejarah, kredit fotografer yang adil, serta kisah manusia nyata di balik kekayaan Nusantara.',
      corePainPoints: [
        'Akun pariwisata sering terasa seperti brosur promosi yang hanya memamerkan keindahan permukaan tanpa konteks data, sejarah, dan manusia',
        'Akun informasi umum/fun-fact sering menyalin klaim populer tanpa verifikasi sumber primer dan minim kualitas visual dokumenter',
        'Portal berita konvensional terlalu fokus pada breaking news cepat dan sensasi clickbait sehingga tidak membangun arsip pengetahuan abadi',
        'Pembaca kesulitan menemukan referensi lokasi, sejarah, dan budaya Nusantara yang terverifikasi koordinat serta rujukan arsipnya',
        'Partner institusi budaya/brand lokal kesulitan mencari media editorial digital kredibel yang bercerita lewat riset & dokumentasi mendalam (bukan iklan kaku)',
      ],
    },
    toneOfVoice: {
      style: BUKTI_INDONESIA_TONE_STYLE,
      doUse: [...BUKTI_INDONESIA_MANDATORY_DO_USE],
      avoidWords: [...BUKTI_INDONESIA_AVOID_WORDS],
    },
    competitors: [
      'Akun Pariwisata Resmi — Wonderful Indonesia & Pesona Indonesia (brosur destinasi)',
      'Akun Informasi Umum — Good News From Indonesia / GNFI (@gnfi)',
      'Media Dokumenter & Sains — National Geographic Indonesia & Historia.id',
      'Portal Berita Konvensional — Media arus utama berbasis breaking news cepat',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#1F4E3D',
      secondaryColor: '#16362A',
      accentColor: '#C1633B',
      textColor: '#F4EFE6',
      fontStyle: 'editorial-serif',
      layoutStyle: 'editorial-card',
      logoDataUrl: BUKTI_INDONESIA_LOGO_DATA_URL,
      watermarkHandle: '@buktiindonesia',
    },
    showcaseProjects: BUKTI_INDONESIA_SHOWCASE_PROJECTS.map((p) => ({ ...p })),
    knowledgeDocs: [
      {
        id: 'doc_bukti_indonesia_blueprint_2026',
        fileName: 'Blueprint_Brand_Aktivasi_Bukti_Indonesia.docx',
        docTitle: 'Master Manifesto & Visual Identity — Bukti Indonesia (Media Editorial Digital 2026)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Bukti Indonesia (buktiindonesia.com · @buktiindonesia) dibangun bukan sekadar sebagai akun media sosial tentang keindahan Indonesia, melainkan sebagai media editorial digital yang mendokumentasikan, memverifikasi, dan menceritakan kekayaan Indonesia melalui visual, data, sejarah, dan manusia di baliknya. Posisi ini menjadi pembeda tegas dari akun pariwisata, akun informasi umum, maupun portal berita konvensional.',
        brandValues: [
          'Mendokumentasikan & Memverifikasi (Slow Journalism + Sumber Primer Terlacak)',
          'Empat Dimensi Pembuktian Utuh: Visual · Data · Sejarah · Manusia di Baliknya',
          'Website-First Archive (buktiindonesia.com sebagai Rumah Arsip Utama, Medsos sebagai Etalase)',
          'Estetika Editorial Dokumenter Hangat, Dewasa & Abadi (Earthy Nusantara)',
        ],
        taglines: [
          'Buka Mata! Ini Indonesia.',
          'Merawat Budaya & Fakta Nusantara',
        ],
        keyProductsOrServices: [
          'Rumah Arsip Editorial Digital & Jurnal SEO Abadi (buktiindonesia.com)',
          '4 Rubrik Distribusi Bernomor: BUKTI #001, DI BALIK PETA, DULU vs SEKARANG, PENJAGA NUSANTARA',
          'Sponsored Editorial & Laporan Khusus Dokumenter untuk Institusi Budaya, Daerah & Brand Nusantara',
          'Media Partner Festival Budaya, Kurasi Arsip Visual & Publikasi Khusus',
        ],
        visualAndPhotoGuidelines: BUKTI_INDONESIA_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Posisi redaksi: Media editorial digital berbasis 4 dimensi (Visual, Data, Sejarah, Manusia) — bukan akun pariwisata, bukan akun informasi umum tanpa sumber, bukan portal berita konvensional.',
          'Hierarki distribusi Website-First: setiap edisi arsip bernomor dipublikasikan utuh di buktiindonesia.com lalu didistribusikan ke Facebook Page (artikel fitur), Instagram (Carousel 4:5 & Reels), dan Story interaktif.',
          'Palet resmi Earthy Nusantara Editorial: #1F4E3D (Hijau Rimba), #16362A (Hijau Gelap), #C1633B (Terracotta), #D9A441 (Mustard Emas), #F4EFE6 (Krem Pasir), #2B241C (Tinta Tanah).',
          'Format wajib verifikasi penutup: "📍 Koordinat/Lokasi · 📚 Sumber: ... · 📸 Kredit Foto: ...".',
          `Folder Pustaka Google Drive utama: ${DEFAULT_GOOGLE_DRIVE_FOLDER_URL} (auto-deteksi subfolder "Bukti Indonesia").`,
        ],
      },
      {
        id: 'doc_bukti_indonesia_content_roadmap_2026',
        fileName: 'Blueprint_Brand_Aktivasi_Bukti_Indonesia.pptx',
        docTitle: 'Arsitektur Redaksi Website-First, 4 Rubrik Signature & Disiplin Verifikasi',
        category: 'company-profile',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'Alur kerja redaksi Bukti Indonesia berporos pada buktiindonesia.com sebagai rumah arsip utama: setiap topik melalui riset & verifikasi sumber primer (BRIN/ANRI/KITLV/BPS/wawancara lapangan), diterbitkan sebagai artikel arsip mendalam, lalu dipecah menjadi artikel Facebook Page, Carousel 4:5, Reels dokumenter, dan Story kuis verifikasi.',
        brandValues: [
          'Disiplin Slow Journalism: memilih kedalaman & keabadian arsip dibanding kecepatan breaking news',
          '5 Pilar Editorial: Alam & Geografi (30%), Budaya & Pengetahuan Lokal (25%), Sejarah & Arsip (20%), Manusia / Penjaga Nusantara (15%), Peristiwa Budaya & Catatan Lapangan (10%)',
          'Verifikasi Fakta, Koordinat & Kredit Fotografer Wajib Sebelum Tayang',
        ],
        taglines: [
          'Buka Mata! Ini Indonesia.',
          'Dokumentasi, Verifikasi & Cerita Nyata Nusantara',
        ],
        keyProductsOrServices: [
          'BUKTI #001 (Data, Angka & Pelurusan Mitos Terverifikasi — Big Stat)',
          'DI BALIK PETA (Geografi, Ekologi & Koordinat — Editorial / Social Card)',
          'DULU vs SEKARANG (Perbandingan Arsip Sejarah vs Hari Ini — Before–After)',
          'PENJAGA NUSANTARA (Profil Manusia & Maestro Lokal — Portrait Editorial)',
        ],
        visualAndPhotoGuidelines:
          'Gunakan gaya visual MARKETEAM sesuai rubrik: Big Stat untuk BUKTI #001, Before–After untuk DULU vs SEKARANG, Social Card / Editorial untuk DI BALIK PETA, dan Editorial / Quote untuk PENJAGA NUSANTARA. Prioritaskan foto dokumenter 4:5 bernuansa film hangat dengan ruang napas teks yang lega.',
        keyFactsAndProofPoints: [
          'Alur produksi Website-First: 1 artikel arsip mendalam di buktiindonesia.com dipecah menjadi 1 artikel fitur Facebook Page + 1 Carousel 4:5 + 1 Reels dokumenter + 2 Story kuis verifikasi.',
          'Ritme redaksi berkelanjutan: 4–5 edisi distribusi/minggu dengan target Save > 4%, Share > 2%, dan trafik rujukan konsisten ke arsip buktiindonesia.com.',
          'Setiap konten wajib lolos 3 cek redaksi: ada bukti visual autentik, ada sumber/koordinat yang bisa diverifikasi, dan mengangkat konteks sejarah atau manusia di baliknya.',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

export function applyBuktiIndonesiaUpgrade(existing: BrandBrain): BrandBrain {
  const fresh = buildBuktiIndonesiaBrandBrain();
  const existingDocs = existing.knowledgeDocs ?? [];
  const mergedDocs = [
    ...existingDocs.filter(
      (d) =>
        d.id !== 'doc_bukti_indonesia_blueprint_2026' &&
        d.id !== 'doc_bukti_indonesia_content_roadmap_2026'
    ),
    ...(fresh.knowledgeDocs ?? []),
  ].slice(0, 10);

  const alreadyHasBlueprint = existingDocs.some(
    (d) => d.id === 'doc_bukti_indonesia_blueprint_2026'
  );
  const existingVi = existing.visualIdentity;

  return {
    ...existing,
    brandName: existing.brandName?.trim() || fresh.brandName,
    industryNiche: fresh.industryNiche,
    productDetails: fresh.productDetails,
    usp: fresh.usp,
    targetAudience: fresh.targetAudience,
    toneOfVoice: fresh.toneOfVoice,
    competitors: fresh.competitors,
    visualIdentity: alreadyHasBlueprint
      ? {
          ...fresh.visualIdentity!,
          ...(existingVi || {}),
          primaryColor: existingVi?.primaryColor || fresh.visualIdentity!.primaryColor,
          secondaryColor: existingVi?.secondaryColor || fresh.visualIdentity!.secondaryColor,
          accentColor: existingVi?.accentColor || fresh.visualIdentity!.accentColor,
          textColor: existingVi?.textColor || fresh.visualIdentity!.textColor,
          logoDataUrl: existingVi?.logoDataUrl || fresh.visualIdentity!.logoDataUrl,
        }
      : {
          ...fresh.visualIdentity!,
          logoDataUrl: existingVi?.logoDataUrl || fresh.visualIdentity!.logoDataUrl,
        },
    showcaseProjects: fresh.showcaseProjects,
    knowledgeDocs: mergedDocs,
    updatedAt: new Date().toISOString(),
  };
}

export function buildBuktiIndonesiaStarterQueue(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[0],
      brandName: 'Bukti Indonesia',
      title: '#1 [PIN KIRI] · Buka Mata! Ini Indonesia. — Mengapa Bukti Indonesia Hadir',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Pin Manifesto)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:00',
      leadCtaKeyword: 'BUKTI',
      metadataSummary:
        'PIN #1 Manifesto · Gaya Visual: Editorial · Earthy Nusantara (#1F4E3D / #C1633B / #F4EFE6) · Wajib Footer Koordinat, Sumber & Kredit Foto',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_p1_s1',
              role: 'cover',
              kicker: 'PIN #1 · MANIFESTO BUKTI INDONESIA',
              headline: 'Buka Mata! Ini Indonesia.',
              body: 'Indonesia tidak kekurangan keindahan — ia hanya terlalu sering diceritakan secara dangkal.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p1_s2',
              role: 'content',
              kicker: '01 · KENAPA KAMI HADIR',
              headline: 'Bukan Brosur Resmi, Bukan Pula Sekadar Berita Cepat',
              body: 'Kami merangkum kekayaan alam, budaya, dan sejarah Nusantara lewat visual sinematik autentik dan fakta lapangan yang bisa dicek.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p1_s3',
              role: 'content',
              kicker: '02 · EMPAT RUBRIK SIGNATURE',
              headline: 'BUKTI #001 · DI BALIK PETA · DULU vs SEKARANG · PENJAGA NUSANTARA',
              body: 'Setiap unggahan menghadirkan minimal 1 bukti visual nyata, 1 wawasan baru yang layak disimpan, dan cerita manusia yang menjaganya.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p1_s4',
              role: 'content',
              kicker: '03 · JANJI REDAKSI KAMI',
              headline: 'Fakta Terverifikasi, Koordinat Jelas & Kredit Foto Adil',
              body: 'Tidak ada clickbait kosong. Setiap arsip selalu menyebut lokasi nyata, sumber data rujukan, dan kredit fotografer yang mengabadikannya.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p1_s5',
              role: 'cta',
              kicker: 'SIMPAN & IKUTI PERJALANANNYA',
              headline: 'Merawat Budaya & Fakta Nusantara Bersama @buktiindonesia',
              body: 'Tulis di kolom komentar: kabupaten, pulau, atau tradisi daerah mana yang ingin kamu lihat buktinya lebih dulu? Baca arsip lengkap di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Indonesia tidak kekurangan keindahan — ia hanya terlalu sering diceritakan secara dangkal.',
        '',
        'Di linimasa yang penuh berita cepat dan foto tanpa konteks, @buktiindonesia hadir sebagai jurnal visual dan arsip bukti nyata dari Sabang sampai Merauke.',
        '',
        'Di sini kamu akan menemukan 4 rubrik utama kami:',
        '• BUKTI #001 — Fakta & angka nyata Nusantara yang jarang dibahas',
        '• DI BALIK PETA — Koordinat, geografi, dan rute bermakna',
        '• DULU vs SEKARANG — Perbandingan arsip sejarah dengan hari ini',
        '• PENJAGA NUSANTARA — Kisah manusia yang merawat budaya dan alam lokal',
        '',
        'Daerah, tradisi, atau situs mana yang ingin kamu lihat kami bedah lebih dulu? Tulis di komentar dan jelajahi arsip panjangnya di buktiindonesia.com.',
        '',
        '📍 Nusantara, Indonesia (06°10\'S – 11°00\'S · 95°E – 141°E) · 📚 Sumber: Arsip Redaksi Bukti Indonesia (buktiindonesia.com) · 📸 Kredit Foto: Koleksi Visual @buktiindonesia',
        '',
        '#BuktiIndonesia #BukaMataIniIndonesia #MerawatBudayaNusantara #JurnalNusantara',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[1],
      brandName: 'Bukti Indonesia',
      title: '#2 [PIN TENGAH] · BUKTI #001 — 17.000+ Pulau & 718 Bahasa Daerah di Satu Nusantara',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik BUKTI #001)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:00',
      leadCtaKeyword: 'ARSIP',
      metadataSummary:
        'PIN #2 Rubrik BUKTI #001 · Gaya Visual: Big Stat & Editorial · Pilar Alam & Geografi (30%)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_p2_s1',
              role: 'cover',
              kicker: 'BUKTI #001 · ARSIP DATA NUSANTARA',
              headline: '718 Bahasa Daerah di Lebih dari 17.000 Pulau',
              body: 'Bukan sekadar angka hafalan sekolah — inilah bukti mengapa setiap perjalanan 100 km di Indonesia terasa seperti memasuki peradaban baru.',
              slideBgTone: 'brand-primary',
              photoLayout: 'big-stat',
              statValue: '718',
            },
            {
              id: 'bukti_p2_s2',
              role: 'content',
              kicker: '01 · FAKTA GEOGRAFI',
              headline: '17.024 Pulau Bernama Resmi & Terverifikasi',
              body: 'Indonesia memegang rekor sebagai negara kepulauan terbesar di dunia dengan bentang barat–timur lebih dari 5.100 kilometer.',
              slideBgTone: 'brand-soft',
              photoLayout: 'big-stat',
              statValue: '17.024',
            },
            {
              id: 'bukti_p2_s3',
              role: 'content',
              kicker: '02 · KEKAYAAN BAHASA',
              headline: 'Terbesar Kedua di Dunia Setelah Papua Nugini',
              body: 'Data Badan Bahasa mencatat 718 bahasa daerah hidup dari Aceh hingga Papua — setiap bahasa menyimpan pengetahuan ekologi dan kuliner lokal.',
              slideBgTone: 'brand-primary',
              photoLayout: 'big-stat',
              statValue: '#2 DUNIA',
            },
            {
              id: 'bukti_p2_s4',
              role: 'content',
              kicker: '03 · MENGAPA INI PENTING',
              headline: 'Ketika Satu Bahasa Hilang, Satu Arsip Pengetahuan Ikut Padam',
              body: 'Merawat budaya dimulai dari mengenal buktinya: nama tanaman obat, teknik tenun, hingga kearifan membaca musim laut.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p2_s5',
              role: 'cta',
              kicker: 'SIMPAN ARSIP BUKTI #001',
              headline: 'Berapa Bahasa Daerah yang Kamu Pahami Hari Ini?',
              body: 'Ceritakan bahasa daerah asalmu di kolom komentar dan baca riset lengkapnya di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Sering kita dengar Indonesia itu luas dan beragam, tapi angka lapangannya jauh lebih mengejutkan saat dilihat secara utuh.',
        '',
        'Tercatat 17.024 pulau telah dibakukan namanya secara resmi, dan di atas bentang kepulauan itu hidup 718 bahasa daerah yang teridentifikasi oleh Badan Pengembangan dan Pembinaan Bahasa.',
        '',
        'Artinya, keberagaman Indonesia bukan sekadar slogan — ia adalah ribuan sistem pengetahuan lokal tentang alam, laut, pangan, dan arsitektur yang masih bertahan sampai hari ini.',
        '',
        'Bahasa daerah apa yang masih sering dipakai di keluargamu? Simpan arsip BUKTI #001 ini dan baca ulasan lengkapnya di buktiindonesia.com.',
        '',
        '📍 Kepulauan Nusantara (17.024 Pulau · 38 Provinsi) · 📚 Sumber: Badan Informasi Geospasial (BIG) & Badan Bahasa Kemendikbudristek · 📸 Kredit Foto: Arsip Visual @buktiindonesia / Kontributor Daerah',
        '',
        '#Bukti001 #BuktiIndonesia #BukaMataIniIndonesia #FaktaNusantara #BahasaDaerah',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[2],
      brandName: 'Bukti Indonesia',
      title: '#3 [PIN KANAN] · DULU vs SEKARANG — Jejak Arsitektur Nusantara yang Masih Berdiri',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4 Slide · 4:5 · Rubrik DULU vs SEKARANG)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:00',
      leadCtaKeyword: 'SEJARAH',
      metadataSummary:
        'PIN #3 Rubrik DULU vs SEKARANG · Gaya Visual: Before–After Split · Pilar Sejarah & Arsitektur (20%)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_p3_s1',
              role: 'cover',
              kicker: 'DULU vs SEKARANG · ARSIP SEJARAH',
              headline: 'Jejak Arsitektur Nusantara: Dari Foto Arsip Hingga Hari Ini',
              body: 'Menyandingkan dokumentasi bersejarah dengan potret lapangan modern untuk melihat apa yang berubah dan apa yang tetap bertahan.',
              slideBgTone: 'brand-primary',
              photoLayout: 'before-after',
              beforeLabel: 'DULU',
              afterLabel: 'SEKARANG',
            },
            {
              id: 'bukti_p3_s2',
              role: 'content',
              kicker: '01 · ARSIP MASA LALU',
              headline: 'Dibangun Mengikuti Iklim Tropis & Kearifan Lokal',
              body: 'Atap tinggi, ventilasi silang, batu andesit, dan struktur kayu tahan gempa adalah teknologi rekayasa Nusantara sejak berabad silam.',
              slideBgTone: 'brand-soft',
              photoLayout: 'before-after',
              beforeLabel: 'ARSIP LAMA',
              afterLabel: 'HARI INI',
            },
            {
              id: 'bukti_p3_s3',
              role: 'content',
              kicker: '02 · KONDISI HARI INI',
              headline: 'Hidup Kembali Berkat Komunitas & Penjaga Situs',
              body: 'Banyak kawasan pusaka kini bertahan bukan hanya karena beton, melainkan karena warga setempat yang terus menghidupkan ruang budayanya.',
              slideBgTone: 'brand-primary',
              photoLayout: 'before-after',
              beforeLabel: 'DULU',
              afterLabel: 'SEKARANG',
            },
            {
              id: 'bukti_p3_s4',
              role: 'cta',
              kicker: 'USULKAN LOKASI BERIKUTNYA',
              headline: 'Kota Tua, Candi, atau Bangunan Bersejarah Mana Selanjutnya?',
              body: 'Tulis nama kota atau bangunan bersejarah di daerahmu pada kolom komentar — tim arsip Bukti Indonesia akan menelusuri dokumentasi Dulu vs Sekarang-nya.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Salah satu cara paling jujur memahami perjalanan sebuah bangsa adalah menyandingkan foto arsip masa lalu dengan wajah tempat yang sama hari ini.',
        '',
        'Di rubrik DULU vs SEKARANG, @buktiindonesia menelusuri bangunan pusaka, situs sejarah, dan kota lama Nusantara — membandingkan struktur aslinya, kisah pembangunannya, hingga kondisinya di masa kini.',
        '',
        'Geser sampai selesai dan tulis di komentar: situs atau kawasan bersejarah mana di daerahmu yang paling ingin kamu lihat versi Dulu vs Sekarang-nya?',
        '',
        '📍 Kawasan Pusaka & Arsitektur Nusantara · 📚 Sumber: Arsip Nasional RI (ANRI) & Koleksi Dokumentasi Sejarah · 📸 Kredit Foto: Arsip Publik / Fotografer Lapangan @buktiindonesia',
        '',
        '#DuluVsSekarang #BuktiIndonesia #SejarahNusantara #ArsitekturIndonesia #BukaMataIniIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[3],
      brandName: 'Bukti Indonesia',
      title: 'DI BALIK PETA #01 · Cara Membaca Koordinat & Cerita di Balik Destinasi Nusantara',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4 Slide · 4:5 · Rubrik DI BALIK PETA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:00',
      leadCtaKeyword: 'PETA',
      metadataSummary:
        'Rubrik DI BALIK PETA #01 · Gaya Visual: Social Card & Editorial · Pilar Event & Rute + Alam (40%)',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_p4_s1',
              role: 'cover',
              kicker: 'DI BALIK PETA · 07°36\'S · NUSANTARA',
              headline: 'Bukan Sekadar "Hidden Gem" — Ini Peta Nyata & Cerita di Baliknya',
              body: 'Mengapa setiap liputan destinasi di Bukti Indonesia selalu dilengkapi koordinat, musim terbaik, dan etika berkunjung.',
              slideBgTone: 'brand-primary',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_p4_s2',
              role: 'content',
              kicker: '01 · KOORDINAT & AKSES NYATA',
              headline: 'Tahu Lokasi Pasti, Jarak Tempuh & Rute Lokal',
              body: 'Bukan potongan video tanpa alamat — kami memberi konteks geografis agar perjalananmu lebih terencana dan menghormati wilayah setempat.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_p4_s3',
              role: 'content',
              kicker: '02 · ETIKA PERJALANAN BERMAKNA',
              headline: 'Datang Sebagai Tamu, Pulang Membawa Cerita & Dampak',
              body: 'Belanja di pengrajin lokal, jaga kebersihan lanskap, dan pahami aturan adat sebelum memotret — itulah standar wisata bertanggung jawab.',
              slideBgTone: 'brand-primary',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_p4_s4',
              role: 'cta',
              kicker: 'JELAJAHI PETA DI WEBSITE',
              headline: 'Baca Panduan Rute & Artikel Lengkap di buktiindonesia.com',
              body: 'Simpan postingan ini sebagai kompas perjalananmu, lalu tag teman jalan yang ingin kamu ajak menjelajahi Nusantara tahun ini.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Terlalu banyak video wisata yang hanya memberi label "surga tersembunyi" tanpa konteks lokasi, akses nyata, ataupun etika berkunjung.',
        '',
        'Lewat rubrik DI BALIK PETA, @buktiindonesia memetakan destinasi alam dan budaya Nusantara secara jujur: mulai dari titik koordinat, musim terbaik, cerita warga lokal, hingga cara berkunjung yang menjaga kelestarian tempatnya.',
        '',
        'Simpan postingan ini untuk referensi perjalananmu berikutnya, dan baca panduan rute lengkapnya di buktiindonesia.com.',
        '',
        '📍 07°36\'S 110°12\'E · Jalur Eksplorasi Nusantara · 📚 Sumber: Kurasi Redaksi & Data Geografis buktiindonesia.com · 📸 Kredit Foto: Kontributor Lapangan @buktiindonesia',
        '',
        '#DiBalikPeta #BuktiIndonesia #BukaMataIniIndonesia #WisataBertanggungJawab #EksplorasiNusantara',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[4],
      brandName: 'Bukti Indonesia',
      title: 'DI BALIK PETA #02 · Danau Tiga Warna Kelimutu — Sains Vulkanik & Kearifan Suku Lio',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik DI BALIK PETA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(7),
      scheduledTime: '19:00',
      leadCtaKeyword: 'KELIMUTU',
      metadataSummary:
        'Grid #5 · Rubrik DI BALIK PETA · Pilar Alam & Geografi (30%) · Gaya Visual: Social Card & Editorial Fade',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_g5_s1',
              role: 'cover',
              kicker: 'DI BALIK PETA · 08°46\'S · ENDE, FLORES',
              headline: 'Kenapa Tiga Danau di Puncak Gunung yang Sama Punya Warna Berbeda?',
              body: 'Membedah Danau Kelimutu (1.639 mdpl) dari dua sisi: reaksi mineral vulkanik dan kepercayaan adat Suku Lio.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g5_s2',
              role: 'content',
              kicker: '01 · FAKTA GEOLOGI',
              headline: 'Tiga Kawah Berdampingan, Reaksi Kimia Berbeda',
              body: 'Tiwu Ata Mbupu, Tiwu Nuwa Muri Koo Fai, dan Tiwu Ata Polo berubah warna mengikuti oksidasi mineral, gas fumarol, serta kadar belerang di dasar kawah.',
              slideBgTone: 'brand-soft',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_g5_s3',
              role: 'content',
              kicker: '02 · KEARIFAN SUKU LIO',
              headline: 'Lebih dari Destinasi — Ruang Sakral Leluhur',
              body: 'Bagi masyarakat adat Lio di sekitar Moni, ketiga danau diyakini sebagai tempat bersemayamnya arwah leluhur dan dirawat lewat ritual adat Pati Ka.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g5_s4',
              role: 'content',
              kicker: '03 · RUTE & MUSIM TERBAIK',
              headline: 'Akses Nyata: Ende → Desa Moni → Puncak Kelimutu',
              body: 'Jarak dari Bandara H. Hasan Aroeboesman (Ende) ke Moni sekitar ±1,5–2 jam darat. Waktu terbaik: Mei–September, berangkat pukul 04.30 WITA sebelum kabut naik.',
              slideBgTone: 'brand-soft',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_g5_s5',
              role: 'cta',
              kicker: 'SIMPAN PANDUAN DI BALIK PETA',
              headline: 'Siap Membuka Mata di Puncak Flores?',
              body: 'Simpan panduan koordinat ini untuk rencana perjalananmu dan baca artikel rute lengkap Taman Nasional Kelimutu di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Tiga kawah berada di satu puncak gunung yang sama, namun warna airnya bisa hijau toska, biru tua, hingga cokelat kemerahan — bahkan berubah dari tahun ke tahun.',
        '',
        'Secara geologi, fenomena Danau Kelimutu (1.639 mdpl, Kabupaten Ende, Flores) terjadi akibat variasi mineral terlarut, gas vulkanik fumarol, dan tingkat oksidasi di masing-masing kawah.',
        '',
        'Namun bagi masyarakat adat Suku Lio di Desa Moni, Kelimutu bukan sekadar pemandangan matahari terbit — melainkan ruang sakral yang dijaga melalui tradisi Pati Ka setiap bulan Agustus.',
        '',
        'Simpan panduan rute & musim terbaik di slide 4, lalu baca liputan lengkapnya di buktiindonesia.com.',
        '',
        '📍 08°46\'S 121°49\'E · Taman Nasional Kelimutu, Ende, NTT · 📚 Sumber: Balai Taman Nasional Kelimutu & PVMBG · 📸 Kredit Foto: Kontributor Lapangan @buktiindonesia',
        '',
        '#DiBalikPeta #Kelimutu #BuktiIndonesia #BukaMataIniIndonesia #FloresNTT',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[5],
      brandName: 'Bukti Indonesia',
      title: 'BUKTI #002 · Kepulauan Banda, Maluku — Pulau Rempah yang Mengubah Peta Dunia',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik BUKTI #002)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(9),
      scheduledTime: '19:00',
      leadCtaKeyword: 'REMPAH',
      metadataSummary:
        'Grid #6 · Rubrik BUKTI #002 · Pilar Budaya & Kuliner + Sejarah (25%) · Gaya Visual: Big Stat & Editorial Fade',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_g6_s1',
              role: 'cover',
              kicker: 'BUKTI #002 · JALUR REMPAH NUSANTARA',
              headline: 'Dulu Harga Biji Pala dari Pulau Kecil di Maluku Ini Lebih Mahal dari Emas',
              body: 'Mengapa Kepulauan Banda menjadi poros sejarah perdagangan global abad ke-16 hingga ke-17.',
              slideBgTone: 'brand-primary',
              photoLayout: 'big-stat',
              statValue: '1667',
            },
            {
              id: 'bukti_g6_s2',
              role: 'content',
              kicker: '01 · SUMBER TUNGGAL DUNIA',
              headline: 'Satu-Satunya Habitat Asli Pala (Myristica fragrans)',
              body: 'Selama berabad-abad sebelum bibitnya disebarkan, Kepulauan Banda adalah satu-satunya tempat di bumi tempat pohon pala tumbuh alami.',
              slideBgTone: 'brand-soft',
              photoLayout: 'big-stat',
              statValue: '10 PULAU',
            },
            {
              id: 'bukti_g6_s3',
              role: 'content',
              kicker: '02 · PERJANJIAN BREDA 1667',
              headline: 'Pulau Rhun di Maluku Pernah Ditukar dengan Manhattan (New York)',
              body: 'Dalam Perjanjian Breda 1667, Inggris melepas klaim atas Pulau Rhun demi mengukuhkan kendali atas New Amsterdam yang kini dikenal sebagai Manhattan.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g6_s4',
              role: 'content',
              kicker: '03 · WARISAN DI DAPUR HARI INI',
              headline: 'Dari Benteng Belgica Hingga Selai & Sup Pala Banda',
              body: 'Jejak sejarah itu masih hidup di perkebunan pala warga, Benteng Belgica, dan cita rasa kuliner rempah Nusantara yang kita santap setiap hari.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g6_s5',
              role: 'cta',
              kicker: 'SIMPAN ARSIP BUKTI #002',
              headline: 'Masakan Nusantara Berbumbu Pala Apa yang Paling Kamu Suka?',
              body: 'Tulis di kolom komentar dan baca riset lengkap Jalur Rempah Kepulauan Banda di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Jauh sebelum era minyak dan teknologi, komoditas paling diperebutkan di dunia justru tumbuh di gugusan pulau kecil di Laut Banda, Maluku.',
        '',
        'Selama berabad-abad, Kepulauan Banda adalah satu-satunya habitat alami pohon pala (Myristica fragrans). Begitu berharganya rempah ini hingga dalam Perjanjian Breda tahun 1667, Pulau Rhun di Maluku menjadi bagian dari pertukaran geopolitik besar dengan New Amsterdam — wilayah yang kini dikenal sebagai Manhattan, New York.',
        '',
        'Hari ini, pohon pala masih berbuah di halaman warga Banda Neira, berdampingan dengan Benteng Belgica dan warisan kuliner Nusantara yang kaya rempah.',
        '',
        'Simpan arsip BUKTI #002 ini dan jelajahi cerita Jalur Rempah selengkapnya di buktiindonesia.com.',
        '',
        '📍 04°31\'S 129°54\'E · Kepulauan Banda, Maluku Tengah · 📚 Sumber: Arsip Jalur Rempah Kemendikbudristek & Dokumentasi Sejarah Perjanjian Breda 1667 · 📸 Kredit Foto: Arsip Visual @buktiindonesia',
        '',
        '#Bukti002 #JalurRempah #BandaNeira #BuktiIndonesia #BukaMataIniIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[6],
      brandName: 'Bukti Indonesia',
      title: 'PENJAGA NUSANTARA #01 · Mama Penenun Tenun Ikat Sumba & 42 Tahap Pewarna Alami',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik PENJAGA NUSANTARA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(11),
      scheduledTime: '19:00',
      leadCtaKeyword: 'TENUN',
      metadataSummary:
        'Grid #7 · Rubrik PENJAGA NUSANTARA · Pilar Manusia & Budaya (15–25%) · Gaya Visual: Quote Speaker & Editorial Fade',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_g7_s1',
              role: 'cover',
              kicker: 'PENJAGA NUSANTARA · SUMBA TIMUR, NTT',
              headline: 'Kenapa Selembar Tenun Ikat Asli Sumba Butuh Waktu Berbulan-Bulan?',
              body: 'Mengenal kesabaran mama-mama penenun yang merawat 42 tahap proses dan pewarna alami dari tanah mereka sendiri.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g7_s2',
              role: 'content',
              kicker: '01 · 42 TAHAP KERJA TANGAN',
              headline: 'Dari Memintal Kapas, Mengikat Motif Hingga Menenun',
              body: 'Setiap motif kuda, ayam, atau andung bukan sekadar hiasan — melainkan catatan doa, status sosial, dan kisah kehidupan masyarakat Sumba.',
              slideBgTone: 'brand-soft',
              photoLayout: 'big-stat',
              statValue: '42 TAHAP',
            },
            {
              id: 'bukti_g7_s3',
              role: 'content',
              kicker: '02 · WARNA DARI ALAM',
              headline: 'Merah dari Akar Mengkudu, Biru Tua dari Daun Nila',
              body: 'Proses pencelupan pewarna alami dilakukan berulang kali dan dijemur mengikuti musim — menghasilkan warna hangat yang justru makin matang seiring usia kain.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g7_s4',
              role: 'content',
              kicker: '03 · SUARA PENJAGA WASRA',
              headline: '“Kami Tidak Sekadar Menjual Kain — Kami Menjaga Ingatan Leluhur Agar Tetap Hidup.”',
              body: 'Membeli langsung dari komunitas penenun tanpa menawar jatuh adalah cara paling nyata merawat keberlanjutan wastra Nusantara.',
              slideBgTone: 'brand-soft',
              photoLayout: 'quote-speaker',
              speakerName: 'Komunitas Penenun Tenun Ikat · Sumba Timur',
            },
            {
              id: 'bukti_g7_s5',
              role: 'cta',
              kicker: 'DUKUNG PENJAGA NUSANTARA',
              headline: 'Bagikan Cerita Ini ke Sahabat Pecinta Wastra Indonesia',
              body: 'Punya cerita pengrajin lokal inspiratif di daerahmu? Tag atau rekomendasikan di komentar dan baca liputan lengkapnya di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Saat melihat selembar kain Tenun Ikat Sumba asli, kita tidak sedang melihat produk pabrik cepat — kita sedang memegang berbulan-bulan ketekunan tangan manusia.',
        '',
        'Mulai dari memintal kapas, mengikat benang sesuai pola motif, meracik pewarna alami dari akar mengkudu (merah kecokelatan) dan daun nila/indigo (biru tua), hingga menenunnya lembar demi lembar, dibutuhkan sekitar 42 tahapan kerja yang diwariskan lintas generasi.',
        '',
        'Itulah alasan mengapa wastra asli tidak pernah layak dibandingkan harganya dengan kain cetak mesin. Menghargai prosesnya berarti ikut menjaga nafkah dan ingatan budaya para penjaganya.',
        '',
        'Bagikan kisah PENJAGA NUSANTARA #01 ini, dan baca artikel lengkapnya di buktiindonesia.com.',
        '',
        '📍 09°39\'S 120°16\'E · Sumba Timur, Nusa Tenggara Timur · 📚 Sumber: Dokumentasi Wastra Nusantara & Wawancara Komunitas Penenun · 📸 Kredit Foto: Kontributor Lapangan @buktiindonesia',
        '',
        '#PenjagaNusantara #TenunIkatSumba #WastraNusantara #BuktiIndonesia #BukaMataIniIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[7],
      brandName: 'Bukti Indonesia',
      title: 'BUKTI #003 · Kapal Pinisi Bulukumba — Rekayasa Maritim Tanpa Cetak Biru & Paku Besi',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik BUKTI #003)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(13),
      scheduledTime: '19:00',
      leadCtaKeyword: 'PINISI',
      metadataSummary:
        'Grid #8 · Rubrik BUKTI #003 · Pilar Sejarah & Budaya Maritim (20%) · Gaya Visual: Big Stat & Editorial Fade',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_g8_s1',
              role: 'cover',
              kicker: 'BUKTI #003 · WARISAN MARITIM UNESCO',
              headline: 'Dibangun Tanpa Cetak Biru Kertas, Dirakit Tanpa Paku Besi',
              body: 'Mengenal kecerdasan rekayasa kapal Pinisi oleh para Panrita Lopi di Tanah Beru, Bulukumba, Sulawesi Selatan.',
              slideBgTone: 'brand-primary',
              photoLayout: 'big-stat',
              statValue: '2017',
            },
            {
              id: 'bukti_g8_s2',
              role: 'content',
              kicker: '01 · DIAKUI DUNIA',
              headline: 'Warisan Budaya Takbenda UNESCO Sejak Desember 2017',
              body: 'UNESCO mengakui "Seni Pembuatan Kapal Pinisi di Sulawesi Selatan" bukan sekadar bentuk kapalnya, melainkan seluruh pengetahuan teknis dan ritual pembuatannya.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g8_s3',
              role: 'content',
              kicker: '02 · TEKNIK PASAK KAYU',
              headline: 'Ratusan Papan Kayu Keras Disatukan dengan Pasak Kayu Presisi',
              body: 'Alih-alih paku besi yang mudah berkarat di air laut, pengrajin Konjo menyatukan lambung kapal dulu baru memasang rangka gading di dalamnya.',
              slideBgTone: 'brand-primary',
              photoLayout: 'big-stat',
              statValue: '0 PAKU',
            },
            {
              id: 'bukti_g8_s4',
              role: 'content',
              kicker: '03 · FILOSOFI 7 LAYAR',
              headline: 'Dua Tiang Utama & Tujuh Layar Penakluk Samudra',
              body: 'Konfigurasi dua tiang dan tujuh layar Pinisi melambangkan semangat pelaut Nusantara yang telah mengarungi tujuh samudra sejak berabad lalu.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g8_s5',
              role: 'cta',
              kicker: 'SIMPAN ARSIP BUKTI #003',
              headline: 'Teknologi Tradisional Nusantara Mana Lagi yang Wajib Kita Bedah?',
              body: 'Tulis usulanmu di komentar dan baca kisah lengkap para Panrita Lopi Bulukumba di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Bagaimana mungkin sebuah kapal layar kayu seberat ratusan ton dibangun mampu membelah samudra — tanpa gambar cetak biru modern dan tanpa paku besi pada sambungan papannya?',
        '',
        'Jawabannya hidup di pesisir Tanah Beru, Kabupaten Bulukumba, Sulawesi Selatan. Para Panrita Lopi (ahli pembuat kapal Suku Konjo) merakit lambung kapal terlebih dahulu menggunakan pasak kayu presisi sebelum memasang rangka di dalamnya — teknik maritim yang diakui UNESCO sebagai Warisan Budaya Takbenda pada tahun 2017.',
        '',
        'Ini bukan dongeng masa lalu; hingga hari ini galangan tradisional Tanah Beru masih memproduksi Pinisi yang berlayar hingga ke perairan internasional.',
        '',
        'Simpan arsip BUKTI #003 ini dan baca liputan maritim Nusantara selengkapnya di buktiindonesia.com.',
        '',
        '📍 05°32\'S 120°19\'E · Tanah Beru, Bulukumba, Sulawesi Selatan · 📚 Sumber: UNESCO Intangible Cultural Heritage (2017) & Arsip Maritim Indonesia · 📸 Kredit Foto: Kontributor Lapangan @buktiindonesia',
        '',
        '#Bukti003 #Pinisi #Bulukumba #MaritimNusantara #BuktiIndonesia #BukaMataIniIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: BUKTI_INDONESIA_STARTER_QUEUE_IDS[8],
      brandName: 'Bukti Indonesia',
      title: 'DI BALIK PETA #03 · Desa Adat Wae Rebo (1.200 mdpl) — Arsitektur Mbaru Niang & 5 Etika Bertamu',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (5 Slide · 4:5 · Rubrik DI BALIK PETA)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'In Production',
      scheduledFor: getIsoDateOffset(15),
      scheduledTime: '19:00',
      leadCtaKeyword: 'WAEREBO',
      metadataSummary:
        'Grid #9 · Rubrik DI BALIK PETA · Pilar Event & Rute + Arsitektur (10–30%) · Gaya Visual: Social Card & Editorial Fade',
      visualDraft: {
        mode: 'carousel',
        theme: 'brand-guideline',
        layoutStyle: 'editorial-card',
        fontStyle: 'editorial-serif',
        savedAt: nowIso,
        carousel: {
          aspectRatio: '4:5',
          slides: [
            {
              id: 'bukti_g9_s1',
              role: 'cover',
              kicker: 'DI BALIK PETA · 08°46\'S · MANGGARAI, FLORES',
              headline: 'Sebelum Datang ke Wae Rebo, Pahami Dulu Peta & 5 Etika Bertamu Ini',
              body: 'Desa adat di ketinggian ±1.200 mdpl yang meraih penghargaan UNESCO Asia-Pacific Heritage Award (2012).',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'bukti_g9_s2',
              role: 'content',
              kicker: '01 · ARSITEKTUR MBARU NIANG',
              headline: '7 Rumah Kerucut Lima Lantai Berbahan Kayu Worok & Ijuk',
              body: 'Setiap tingkat di dalam Mbaru Niang punya fungsi jelas: ruang berkumpul keluarga, lumbung pangan, penyimpanan benih, hingga ruang sesaji leluhur.',
              slideBgTone: 'brand-soft',
              photoLayout: 'big-stat',
              statValue: '1.200 MDPL',
            },
            {
              id: 'bukti_g9_s3',
              role: 'content',
              kicker: '02 · RUTE & WAKTU TEMPUH NYATA',
              headline: 'Labuan Bajo → Denge (±4–5 Jam) + Trekking ±2,5–3 Jam',
              body: 'Tidak ada jalan aspal sampai ke desa — berjalan kaki menanjak menembus hutan pegunungan adalah bagian dari menjaga keheningan dan kelestarian Wae Rebo.',
              slideBgTone: 'brand-primary',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_g9_s4',
              role: 'content',
              kicker: '03 · 5 ETIKA WAJIB TAMU',
              headline: '1) Ikuti Ritual Waelu\'u · 2) Jangan Foto Sebelum Izin · 3) Jaga Sunyi',
              body: '4) Patuhi aturan larangan drone tanpa izin adat. 5) Bawa pulang seluruh sampah plastik dan dukung kopi serta tenun warga langsung.',
              slideBgTone: 'brand-soft',
              photoLayout: 'social-card',
            },
            {
              id: 'bukti_g9_s5',
              role: 'cta',
              kicker: 'SIMPAN SEBELUM BERANGKAT',
              headline: 'Datang Sebagai Tamu yang Menghormati, Pulang Membawa Cerita',
              body: 'Simpan checklist Wae Rebo ini dan baca panduan persiapan perjalanan lengkapnya di buktiindonesia.com.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Banyak foto indah Wae Rebo berseliweran di media sosial, tetapi jauh lebih penting memahami aturan rumah saat kita datang bertamu ke desa adat yang masih aktif ini.',
        '',
        'Berada di lembah berkabut ketinggian ±1.200 mdpl di Manggarai, Flores, tujuh rumah kerucut Mbaru Niang adalah mahakarya arsitektur vernakular yang diganjar penghargaan UNESCO Asia-Pacific Heritage Award (2012).',
        '',
        'Sebelum melangkah ke sana, simpan checklist 5 etika wajib tamu di slide 4: mulai dari mengikuti upacara penerimaan Waelu\'u, meminta izin sebelum memotret, hingga membawa pulang kembali seluruh sampah plastik.',
        '',
        'Baca panduan rute lengkap dari Labuan Bajo menuju Denge & Wae Rebo di buktiindonesia.com.',
        '',
        '📍 08°46\'S 120°17\'E · Desa Adat Wae Rebo, Manggarai, NTT · 📚 Sumber: UNESCO Asia-Pacific Heritage Awards (2012) & Lembaga Pelestarian Budaya Wae Rebo · 📸 Kredit Foto: Kontributor Lapangan @buktiindonesia',
        '',
        '#DiBalikPeta #WaeRebo #MbaruNiang #WisataBertanggungJawab #BuktiIndonesia #BukaMataIniIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
