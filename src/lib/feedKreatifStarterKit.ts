import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

export const FEEDKREATIF_BRAND_ID = 'brand_feedkreatif';
export const FEEDKREATIF_STARTER_QUEUE_IDS = [
  'queue_fk_pin_01',
  'queue_fk_pin_02',
  'queue_fk_pin_03',
] as const;

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildFeedKreatifBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();

  return {
    id: FEEDKREATIF_BRAND_ID,
    brandName: 'FeedKreatif',
    brandMode: 'business',
    industryNiche:
      'Editorial Studio · Jasa Social Media Management, Feed Curation & Kelas Strategi Konten (Surabaya · Remote)',
    productDetails: [
      'LAYANAN JASA SOSIAL MEDIA MANAGEMENT (Sistem warna & template editorial majalah):',
      '1) Feed Design & Curation (Start 1,2 Jt): Audit visual feed, color palette system, 15 template editorial, grid preview & planning 1 bulan. Cocok untuk brand yang mau rebrand cepat.',
      '2) Content Strategy (Start 2,5 Jt — Paling Populer): 5 content pillars, 30 ide konten, copywriting hook & caption bank, serta kalender editorial Notion. Klien eksekusi, kami arahkan agar hemat tim.',
      '3) Full Management (Start 4,8 Jt): Foto direction, desain feed & story, posting & community management, plus report analitik mingguan. Klien tinggal approve & fokus jualan.',
      '',
      'KELAS & WORKSHOP ("Belajar ngonten yang NGGAK BIKIN CAPEK" — praktik, template, feedback):',
      '• Kelas Feed Aesthetic (Pemula · 2 Jam · Rp199K): Rumus grid 3x3, palette editorial, aplikasi gratis untuk feed rapi seperti majalah.',
      '• Kelas Strategi Konten 30 Hari (Best Seller · 3 Jam · Rp349K): 5 pillars, hook library, dan kalender realistis untuk tim kecil/solo.',
      '• Personal Branding untuk Founder (Intermediate · 3,5 Jam · Rp499K): Menemukan suara brand, foto direction dengan HP, storytelling yang jualan tanpa maksa.',
      '',
      'SISTEM 5 CONTENT PILLARS FEEDKREATIF: Edukatif 30% (tips, how-to, BTS), Inspiratif 25% (story founder, values, mood), Bukti Sosial 20% (testimoni, UGC, before-after), Promosi Soft 15% (produk, promo halus), Interaktif 10% (polling, Q&A, challenge).',
      'CTA UTAMA: Konsultasi 15 menit gratis via WhatsApp tanpa maksa (Surabaya · Remote · Respon < 2 jam).',
    ].join('\n'),
    usp: 'FEED CANTIK, strategi jalan — dari mata fotografer & desainer. Menjembatani estetika editorial majalah + logika desainer + sistem konten berbasis AI agar feed berhenti-scroll, konsisten tanpa bikin capek, dan konversi jadi DM & penjualan. Dipercaya 120+ brand sejak 2021 (+312% engagement).',
    targetAudience: {
      demographics:
        'Pemilik brand lokal, founder UMKM naik kelas (F&B, skincare, fashion, lifestyle, jasa profesional), dan personal brand founder usia 24–42 tahun di Surabaya & seluruh Indonesia (remote).',
      psychographics:
        'Peduli kualitas visual & citra premium brand, lelah posting random tanpa hasil, ingin sistem konten rapi yang hemat tenaga tanpa harus rekrut tim besar di awal.',
      corePainPoints: [
        'Feed terlihat acak seperti katalog promo sehingga brand kalah dipercaya dalam 3 detik pertama',
        'Sudah punya feed lumayan rapi/cantik, tapi sepi interaksi, minim save, dan tidak menghasilkan DM penjualan',
        'Kehabisan ide dan kelelahan ngonten di minggu ke-3 karena tidak punya SOP, kalender editorial, dan sistem 5 pillars',
        'Bingung menerjemahkan cerita brand menjadi arahan foto HP dan desain carousel yang enak dibaca',
      ],
    },
    toneOfVoice: {
      style:
        'Editorial majalah yang hangat, cerdas, lugas, praktisi-ke-praktisi (perspektif fotografer & desainer), tanpa basa-basi dan tanpa hard-selling norak',
      doUse: [
        'Kontras tajam berbasis fakta visual (Feed Katalog vs Feed Editorial, Before vs After)',
        'Bahasa praktis yang langsung bisa dipraktikkan oleh owner atau tim kecil',
        'Pola kalimat tenang, terstruktur, dan mengajak audiens berpikir seperti kurator brand',
        'CTA lembut dan natural (simpan, audit feed, atau konsultasi gratis 15 menit tanpa maksa)',
      ],
      avoidWords: [
        'Promo gila-gilaan',
        'Buruan order sebelum kehabisan',
        'Jasa murah meriah',
        'Auto viral dalam semalam',
        'Dijamin langsung kaya',
      ],
    },
    competitors: [
      'Agensi Social Media Management Surabaya',
      'Jasa Desain Feed Instagram UMKM',
      'Freelancer Content Creator & Template Canva',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#F5EFE8',
      secondaryColor: '#EBE2D7',
      accentColor: '#3C1F20',
      textColor: '#1E2426',
      fontStyle: 'editorial-serif',
      layoutStyle: 'editorial-card',
      watermarkHandle: '@feedkreatif',
    },
    showcaseProjects: [
      {
        id: 'proj_nala_coffee',
        projectName: 'Nala Coffee — Rebrand Editorial Grid',
        clientOrContext: 'Brand F&B · 3 Bulan · +210% Saves',
        visualHook:
          'Transformasi Before–After dari feed acak menjadi grid editorial hangat yang bikin tampilan rapi dan penjualan naik.',
      },
      {
        id: 'proj_skincare_lokal',
        projectName: 'Skincare Lokal — Strategy Driven Carousel',
        clientOrContext: 'Case Study Beauty · +312% Engagement · DM Naik 3x Lipat',
        visualHook:
          'Menata ulang 5 content pillars, hook slide pertama, dan alur edukasi carousel sehingga DM masuk naik 3x lipat.',
      },
      {
        id: 'proj_founder_teh',
        projectName: 'Personal Brand — Founder Teh Jadi Thought Leader',
        clientOrContext: 'Personal Branding Founder · Storytelling & Photo Direction',
        visualHook:
          'Mengubah cerita balik layar founder menjadi konten editorial yang membangun otoritas dan jualan tanpa maksa.',
      },
    ],
    knowledgeDocs: [
      {
        id: 'doc_fk_profile_2025',
        fileName: 'FeedKreatif — Profil Layanan & Identitas Visual.pdf',
        docTitle: 'Profil Layanan & Identitas Visual FeedKreatif (2021–2025)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'FeedKreatif adalah Editorial Studio asal Surabaya (Est. 2021, melayani seluruh Indonesia secara remote) yang membantu brand, UMKM, dan personal brand memiliki sosial media yang enak dilihat sekaligus strategis dari sudut pandang fotografer & desainer.',
        brandValues: [
          'Visual First: Kurasi warna, grid, dan komposisi layaknya majalah agar feed menjadi etalase premium.',
          'Strategy Driven: 5 content pillars, hook teruji, dan CTA natural dengan tujuan bisnis jelas.',
          'Growth System: SOP konten, kalender editorial, dan analisis mingguan agar ngonten tidak bikin capek.',
        ],
        taglines: [
          'FEED CANTIK, strategi jalan — dari mata fotografer & desainer',
          'Cantik saja tidak cukup. Visual editorial dibangun untuk convert.',
          'Belajar ngonten yang NGGAK BIKIN CAPEK',
        ],
        keyProductsOrServices: [
          'Feed Design & Curation (Start 1,2 Jt)',
          'Content Strategy 30 Hari (Start 2,5 Jt — Paling Populer)',
          'Full Social Media Management (Start 4,8 Jt)',
          'Kelas Feed Aesthetic (199K) · Kelas Strategi Konten 30 Hari (349K) · Personal Branding Founder (499K)',
        ],
        visualAndPhotoGuidelines:
          'Palette system editorial: Dusty Sage #A2C0C0, Dusty Rose #D3A3A3, Warm Peach #F3BE8B, Deep Espresso #3C1F20 di atas kanvas krem hangat #F5EFE8 & teks charcoal #1E2426. Tipografi kombinasi Sans geometris (Avant Garde / Plus Jakarta Sans) + Serif italic editorial (Playfair Display).',
        keyFactsAndProofPoints: [
          'Est. 2021 · #1 di Surabaya · Remote',
          '120+ brand telah mempercayakan feed & strategi kontennya',
          'Rata-rata lonjakan engagement +312%',
          'Nala Coffee Rebrand (F&B): +210% Saves dalam 3 bulan',
          'Skincare Lokal Case Study: DM masuk naik 3x lipat (+312% strategy impact)',
          'Konsultasi 15 menit gratis via WhatsApp, respon < 2 jam',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

export function buildFeedKreatifStarterCarousels(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: FEEDKREATIF_STARTER_QUEUE_IDS[0],
      brandName: 'FeedKreatif',
      title: 'PIN #1 · Feed Cantik Tapi Sepi DM? 4 Bedanya Feed Katalog vs Feed Editorial',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:30',
      leadCtaKeyword: 'AUDIT',
      metadataSummary:
        'Pilar Edukatif (30%) · Pin Profil #1 · Manifesto positioning FeedKreatif untuk magnet Save & Brand Awareness',
      body: [
        '[HOOK] Feed cantik tapi sepi DM? Ini 4 bedanya Feed Katalog vs Feed Editorial.',
        '',
        'Banyak brand sudah keluar tenaga bikin visual rapi, tapi tetap terasa seperti brosur yang dilewati dalam 2 detik. Dari mata fotografer & desainer, cantik saja memang tidak cukup.',
        '',
        '1. Etalase Majalah vs Katalog Acak: Feed katalog menumpuk foto produk dengan warna tabrakan. Feed editorial mengunci 3–4 warna palet utama dan ruang napas (whitespace) agar brand langsung terbaca premium dalam 3 detik pertama.',
        '',
        '2. Visual dengan Alur Cerita vs Asal Upload: Feed katalog hanya memajang barang dan harga. Feed editorial menjembatani estetika foto + logika tipografi agar penonton otomatis menggeser sampai slide terakhir.',
        '',
        '3. Setiap Postingan Punya Peran Bisnis: Bukan sekadar isi jadwal kosong. Feed editorial membagi peran konten secara sadar—ada yang bertugas mengedukasi, membangun bukti sosial, hingga membuka percakapan DM.',
        '',
        '4. CTA Natural vs Jualan Memaksa: Alih-alih berteriak "Buruan Order!", feed editorial menutup slide dengan ajakan ringan seperti menyimpan checklist atau konsultasi singkat tanpa tekanan.',
        '',
        '[CTA] Simpan buat audit feed-mu malam ini, atau komen "AUDIT" kalau mau dicek bareng tim FeedKreatif.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Editorial Magazine style. Kanvas krem hangat #F5EFE8, aksen Deep Espresso #3C1F20 & Sage #A2C0C0, tipografi Playfair Display untuk highlight kata kunci. Slide 1 tampilkan kontras visual ACAK vs RAPI.',
        'HASHTAGS: #FeedKreatif #EditorialStudio #StrategiKonten #FeedInstagramRapi #UMKMNaikKelas #BrandingSurabaya',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: FEEDKREATIF_STARTER_QUEUE_IDS[1],
      brandName: 'FeedKreatif',
      title: 'PIN #2 · Bedah Rebrand Nala Coffee: Ubah Ritme Feed, Save Naik +210% dalam 3 Bulan',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:30',
      leadCtaKeyword: 'REBRAND',
      metadataSummary:
        'Pilar Bukti Sosial (20%) · Pin Profil #2 · Case Study Before–After untuk Swipe Rate & Trust Instan',
      body: [
        '[HOOK] Bedah Rebrand Nala Coffee: Kenapa ubah ritme feed bisa naikkan Save +210% dalam 3 bulan?',
        '',
        'Produk enak saja sering kalah sebelum dicoba kalau etalase digitalnya bikin ragu. Ini 4 perubahan visual & strategi paling berdampak saat merapikan feed brand F&B.',
        '',
        'Masalah Awal (Before): Foto produk diambil dengan pencahayaan berubah-ubah, teks promo memenuhi gambar, dan tidak ada pengenalan cerita di balik racikan kopi sehingga orang cuma scroll lewat.',
        '',
        'Langkah 1 — Kunci Tone Warna & Cahaya: Kami menyatukan karakter foto dengan tone hangat konsisten plus palet editorial (Dusty Rose, Sage, Espresso) agar setiap kotak grid saling menguatkan.',
        '',
        'Langkah 2 — Rumus Ritme Grid 3x3: Mengatur pola selang-seling antara foto close-up produk, suasana kedai (BTS), dan kartu tipografi edukatif agar mata penonton punya ruang istirahat.',
        '',
        'Langkah 3 — Ubah Promo Jadi Cerita & Edukasi: Mengganti postingan "diskon" berulang dengan carousel cerita biji kopi, cara seduh, dan momen pelanggan. Hasilnya dalam 3 bulan: Save naik +210% dan traffic DM/order ikut terkerek.',
        '',
        '[CTA] Mau feed brand-mu punya arah rebrand sejelas ini? Komen "REBRAND" atau klik link bio untuk konsultasi 15 menit gratis.',
        '',
        'VISUAL DIRECTION: Slide 1 split Before (abu-abu pudar, acak) vs After (editorial hangat #F5EFE8 & #3C1F20 dengan angka +210% SAVES). Sertakan palet warna kotak kecil ala majalah di pojok slide.',
        'HASHTAGS: #FeedKreatif #CaseStudyBranding #RebrandUMKM #FeedAesthetic #SocialMediaManagementSurabaya #FnBMarketing',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: FEEDKREATIF_STARTER_QUEUE_IDS[2],
      brandName: 'FeedKreatif',
      title: 'PIN #3 · Rumus Grid 3x3 & Sistem 5 Pillars: Bikin Konten 30 Hari Tanpa Bikin Capek',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:30',
      leadCtaKeyword: 'PILLAR',
      metadataSummary:
        'Pilar Edukatif & Sistem (30%) · Pin Profil #3 · Framework 5 Pillars + AI Workflow untuk magnet Share & Leads',
      body: [
        '[HOOK] Capek mikir "hari ini posting apa?" Pakai Sistem 5 Pillars + Grid 3x3 ini untuk 30 hari ke depan.',
        '',
        'Alasan 80% brand berhenti konsisten di minggu ke-3 bukan karena kehabisan ide, tapi karena tidak punya sistem. Begini cara FeedKreatif menata 1 bulan konten tanpa bikin tim kecil kewalahan.',
        '',
        'Pilar 1 & 2 — Edukatif (30%) + Inspiratif (25%): Porsi terbesar diisi tips praktis, how-to, behind the scene, dan cerita nilai founder. Dua pilar ini yang paling sering di-Save dan menarik pengikut baru.',
        '',
        'Pilar 3 — Bukti Sosial (20%): Tampilkan testimoni nyata, UGC pelanggan, dan transformasi Before–After. Ini yang mengubah orang yang baru kenal menjadi percaya penuh pada kualitasmu.',
        '',
        'Pilar 4 & 5 — Promosi Soft (15%) + Interaktif (10%): Jualan halus lewat studi kasus atau penawaran jelas, diseimbangkan dengan polling/Q&A ringan agar algoritma tetap membaca akunmu aktif berinteraksi.',
        '',
        'Kunci Anti-Capek (Workflow + AI System): Kunci 1 template editorial 4:5 + 1 tema besar per minggu, lalu pecah jadi carousel, story, dan video pendek sekaligus dalam satu sesi produksi.',
        '',
        '[CTA] Simpan rumus 5 Pillars ini sekarang, atau komen "PILLAR" kalau mau contekan kalender konten 30 harinya.',
        '',
        'VISUAL DIRECTION: Gaya infografis majalah minimalis dengan bar persentase warna palet FeedKreatif (#A2C0C0 30%, #D3A3A3 25%, #F3BE8B 20%, #3C1F20 15%, #1E2426 10%) di atas background #F5EFE8.',
        'HASHTAGS: #FeedKreatif #StrategiKonten30Hari #ContentPillars #NgontenNggakBikinCapek #SistemKonten #DigitalMarketingIndonesia',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
