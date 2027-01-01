import {
  getWibOffsetYmd,
  serializeThreadsPostsToBody,
  type ContentQueueItem,
  type ThreadsPostDraft,
} from '../shared/marketingTypes';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  formatIdr,
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  type SaasBillingConfig,
} from '../shared/saasTypes';

export const MARKETEAM_WARMUP_THREADS_ID =
  'queue_lalu_saas_ep00_threads_pemanasan_marketeam' as const;

export const MARKETEAM_DEMO_VIDEO_ID =
  'queue_lalu_saas_demo_video_obeemotion' as const;

export const MARKETEAM_SAAS_SERIES_IDS = [
  'queue_lalu_saas_ep01_reels_masalah_7_aplikasi',
  'queue_lalu_saas_ep02_carousel_brand_brain_vpa',
  'queue_lalu_saas_ep03_reels_riset_voc_campaign',
  'queue_lalu_saas_ep04_carousel_seo_teleprompter_vo',
  'queue_lalu_saas_ep05_reels_visual_studio_drive_ai',
  'queue_lalu_saas_ep06_carousel_queue_qstash_make',
  'queue_lalu_saas_ep07_reels_keunggulan_lokal_bpom',
  'queue_lalu_saas_ep08_carousel_ekosistem_5_aplikasi',
  'queue_lalu_saas_ep09_reels_roi_hemat_tim_agensi',
  'queue_lalu_saas_ep10_carousel_paket_cta_b2c_b2b',
] as const;

/**
 * Builds the 6-post warm-up Threads story for MARKETEAM tailored to @lalumahendra's
 * relaxed, sharp practitioner voice — serialized with `serializeThreadsPostsToBody`
 * so it opens natively in Threads Studio as 6 individually editable posts.
 */
export function buildMarketeamWarmupThreadsItem(options?: {
  brandName?: string;
}): ContentQueueItem {
  const brandName = (options?.brandName || 'Lalu Mahendra').trim() || 'Lalu Mahendra';
  const nowIso = new Date().toISOString();
  const topicTag = 'MARKETEAM';

  const posts: ThreadsPostDraft[] = [
    {
      id: 'tp_marketeam_warmup_1',
      role: 'Hook Cerita',
      text: [
        'Jujur aja.',
        '',
        'Banyak pemilik usaha dan tim kreatif yang kalah konsisten bukan karena produknya jelek.',
        '',
        'Tapi karena urusan marketingnya masih dikerjakan terpisah-pisah tanpa sistem.',
        '',
        'Riset di satu aplikasi, catatan di HP, desain pindah lagi, jadwal cuma di kepala. Wajar banget kalau minggu ke-2 langsung capek dan bolong.',
        '',
        'Dari situ aku sadar satu hal 👇',
      ].join('\n'),
    },
    {
      id: 'tp_marketeam_warmup_2',
      role: 'DNA 1 · MARK',
      text: [
        'Selama pegang produksi visual sejak 2006 di @obeecreatives dan ngajar banyak UMKM, pola yang bikin marketing macet selalu berulang di 3 titik.',
        '',
        'Titik pertama: MARK (identitas & jejak brand).',
        '',
        'Minggu ini warna dan gaya bahasanya A, minggu depan jadi B. Bukan karena kurang jago, tapi karena identitas brand-nya nggak pernah disimpan di satu "otak" yang sama.',
      ].join('\n'),
    },
    {
      id: 'tp_marketeam_warmup_3',
      role: 'DNA 2 · MARKET',
      text: [
        'Titik kedua: MARKET (pesan yang benar-benar nyentuh pasar).',
        '',
        'Sudah rajin posting tiap hari, tapi sepi interaksi dan nggak jadi prospek.',
        '',
        'Biasanya simpel: konten dibuat berdasarkan "hari ini lagi pengen bahas apa", bukan dari masalah nyata yang lagi bikin calon pembeli mikir tiap malam.',
      ].join('\n'),
    },
    {
      id: 'tp_marketeam_warmup_4',
      role: 'DNA 3 · TEAM',
      text: [
        'Titik ketiga: TEAM (ritme eksekusi).',
        '',
        'Yang kerja sendiri gampang burnout. Yang sudah punya tim malah habis waktu bolak-balik revisi di grup WA.',
        '',
        'Padahal marketing itu maraton. Yang menang bukan yang kebetulan viral sekali, tapi yang sistem kerjanya paling rapi tiap minggu.',
      ].join('\n'),
    },
    {
      id: 'tp_marketeam_warmup_5',
      role: 'Perkenalan MARKETEAM',
      text: [
        'Dari realita lapangan itu akhirnya lahir MARKETEAM — dengan 3 DNA yang saling nyambung:',
        '',
        '• Your Mark → kunci identitas, warna & suara brand',
        '• Your Market → ubah riset pasar jadi strategi, naskah & visual siap pakai',
        '• Your Team → jaga konsistensi lewat antrean konten, kolaborasi tim & jadwal tayang',
        '',
        'Satu ruang kerja. Biar solopreneur bisa kerja serapi tim marketing lengkap.',
      ].join('\n'),
    },
    {
      id: 'tp_marketeam_warmup_6',
      role: 'CTA & Pitch Deck PDF',
      text: [
        'Kalau boleh jujur, di bisnismu sekarang yang paling bikin macet yang mana: MARK (identitas), MARKET (pesan), atau TEAM (konsistensi eksekusi)?',
        '',
        'Drop di balasan ya, biar kita bedah bareng 👇',
        '',
        'Kalau mau intip blueprint & fitur lengkap MARKETEAM versi ringkas PDF, bisa langsung unduh di sini:',
        'https://obeemarketeamai.vercel.app/api/download-pitch-deck',
      ].join('\n'),
    },
  ];

  return {
    id: MARKETEAM_WARMUP_THREADS_ID,
    brandName,
    title:
      'EP 00 [THREADS · PEMANASAN MARKETEAM] · Kalah Konsisten Bukan Karena Produknya Jelek, Tapi Tanpa Sistem',
    agentSource: 'copywriter',
    channel: 'Threads',
    contentType: `Threads Story (${posts.length} Post)`,
    body: serializeThreadsPostsToBody(posts, topicTag),
    metadataSummary: `${posts.length} Post · Topic: ${topicTag} · Pemanasan Seri SaaS (@lalumahendra) + Link Auto-Download Pitch Deck PDF`,
    scheduledFor: getWibOffsetYmd(0),
    scheduledTime: '20:00',
    status: 'Approved',
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export interface BuildMarketeamSaasSeriesOptions {
  brandName?: string;
  billingConfig?: SaasBillingConfig | null;
  startOffsetDays?: number;
}

/**
 * Generates a 10-episode alternating Instagram Reels (9:16) & Carousel (4:5) series
 * tailored for @lalumahendra in collaboration with @obeecreatives and @obeeacademy,
 * covering every pillar of the MARKETEAM SaaS Commercial Pitch Deck with problem-first hooks,
 * pre-filled Visual Studio covers/slides, Teleprompter scripts, ManyChat CTA keywords,
 * and live billing prices.
 */
export function buildMarketeamSaasSeriesQueue(
  options?: BuildMarketeamSaasSeriesOptions
): ContentQueueItem[] {
  const brandName = (options?.brandName || 'Lalu Mahendra').trim() || 'Lalu Mahendra';
  const billing = options?.billingConfig?.plans?.starter
    ? options.billingConfig
    : DEFAULT_SAAS_BILLING_CONFIG;
  const startDay = options?.startOffsetDays ?? 1;
  const nowIso = new Date().toISOString();

  const starterPrice = formatIdr(billing.plans.starter.monthlyPriceIdr);
  const proPrice = formatIdr(billing.plans.pro.monthlyPriceIdr);
  const agencyPrice = formatIdr(billing.plans.agency.monthlyPriceIdr);
  const starterYearly = formatIdr(billing.plans.starter.yearlyPriceIdr);
  const proYearly = formatIdr(billing.plans.pro.yearlyPriceIdr);
  const agencyYearly = formatIdr(billing.plans.agency.yearlyPriceIdr);

  const day = (index: number) => getWibOffsetYmd(startDay + index * 2);

  return [
    buildMarketeamWarmupThreadsItem({ brandName }),
    // =========================================================================
    // EP 01 — REELS 9:16 (HOOK MASALAH UTAMA + DNA MARK · MARKET · TEAM)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[0],
      brandName,
      title:
        'EP 01 [REELS · SERI MARKETEAM SAAS] · Kamu Gagal Konsisten Ngonten Bukan Karena Kurang Ide — Tapi Karena Buka 7 Aplikasi Tiap Hari',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (42–48 dtk · Seri SaaS MARKETEAM Ep 1/10 · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 45,
      publishTargets: ['instagram_reels', 'tiktok'],
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'MARKETEAM',
      status: 'In Production',
      scheduledFor: day(0),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 1/10 · Hook Masalah 7 Aplikasi · Pengenalan DNA MARK → MARKET → TEAM · Collab @lalumahendra × @obeecreatives × @obeeacademy · Keyword ManyChat: MARKETEAM',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SERI SISTEM KONTEN · EP 01/10',
          headline: 'Bukan Kurang Ide, Tapi Kebanyakan Aplikasi',
          subcopy: 'Kenapa pemasaran sering bolong di minggu ke-2 & cara aku merapikannya',
          ctaText: 'Komen "MARKETEAM" untuk coba gratis 7 hari',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 56,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Medium close-up Lalu Mahendra di meja kerja studio, menutup banyak tab laptop sekaligus lalu menatap kamera tenang.',
        'Teks Layar: Jujur: kamu gagal konsisten ngonten bukan karena kurang ide.',
        'Narasi: Jujur deh — mayoritas UMKM, kreator, sampai agensi gagal konsisten ngonten bukan karena kurang ide, tapi karena capek buka 7 aplikasi terpisah setiap hari.',
        '',
        '[MASALAH NYATA — 0:04–0:15]',
        'Visual / Shot: B-roll cepat perpindahan layar: chat WA brief, catatan HP, spreadsheet kalender, AI chat generik, aplikasi desain, lalu jadwal manual.',
        'Teks Layar: Ide di WA · Copy di AI · Desain di Canva · Jadwal di Excel = Burnout.',
        'Narasi: Brief tercecer di WA, naskah dibuat ulang di AI yang nggak kenal brand-mu, desain pindah aplikasi lagi, jadwal di spreadsheet. Baru minggu kedua, energi sudah habis duluan.',
        '',
        '[INSIGHT PRAKTISI + SOLUSI — 0:16–0:34]',
        'Visual / Shot: Screen-record singkat dashboard MARKETEAM (Brand Brain → Campaign → Visual Studio → Content Queue) sambil Lalu menjelaskan 3 pilar.',
        'Teks Layar: 1 Ruang Kerja: MARK (Identitas) → MARKET (Riset & Pesan) → TEAM (Sistem & Tayang).',
        'Narasi: Dari pengalaman produksi visual sejak 2006 di @obeecreatives, ngajar di @obeeacademy, sekaligus pegang operasional bisnis, aku bangun satu sistem kerja terpadu bernama MARKETEAM. Alurnya sederhana: kunci identitas di MARK, riset pasar di MARKET, lalu eksekusi terjadwal bareng TEAM — semuanya nyambung dalam 1 tempat.',
        '',
        '[CTA MANYCHAT — 0:35–0:45]',
        'Visual / Shot: Kembali ke Lalu Mahendra (punch-in hangat) dengan overlay tombol CTA.',
        'Teks Layar: Komen "MARKETEAM" → Aku kirim akses Trial Gratis 7 Hari 👇',
        'Narasi: Di 10 episode seri ini aku bakal bedah semua fiturnya satu per satu. Kalau kamu mau langsung coba sekarang tanpa kartu kredit, komen "MARKETEAM" di bawah ya — link Trial Gratis 7 Harinya langsung aku kirim ke DM.',
        '',
        '--- CAPTION IG REELS (COLLAB @obeecreatives × @obeeacademy) ---',
        '80% pemasaran digital mandek bukan karena pemilik bisnisnya malas — tapi karena tidak punya satu sistem kerja yang nyambung dari strategi sampai tayang.',
        '',
        'Tulis ide di catatan HP, minta naskah ke AI yang lupa karakter brand, desain di aplikasi lain, lalu lupa jadwal posting. Wajar kalau minggu ke-2 langsung burnout.',
        '',
        'Di Episode 1 seri ini, aku perkenalkan sistem kerja yang akhirnya aku bangun sendiri untuk tim @obeecreatives, alumni @obeeacademy, dan bisnis yang ingin tumbuh konsisten: MARKETEAM (MARK · MARKET · TEAM).',
        '',
        'Komen "MARKETEAM" di bawah — aku kirim link akses Trial Gratis 7 Hari langsung ke DM kamu (tanpa kartu kredit).',
      ].join('\n'),
      tiktokCaption:
        'Gagal konsisten ngonten biasanya bukan karena kurang ide, tapi karena capek pindah-pindah 7 aplikasi tiap hari. Ini alasan aku bangun MARKETEAM (MARK · MARKET · TEAM) dalam 1 ruang kerja. Komen "MARKETEAM" kalau mau coba Trial Gratis 7 Hari! #LaluMahendra #Marketeam #obeecreatives #obeeAcademy #SistemKonten',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 02 — CAROUSEL 4:5 (MODUL 01 & 02: BRAND BRAIN + VALUE PROPOSITION)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[1],
      brandName,
      title:
        'EP 02 [CAROUSEL 4:5 · SERI MARKETEAM SAAS] · Kenapa Kontenmu Terasa "Ganti Orang" Tiap Minggu? (Cara Kerja Brand Brain & Value Proposition Architect)',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (7 Slide · 4:5 · Seri SaaS MARKETEAM Ep 2/10 · Modul 01 & 02 · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'BRAIN',
      status: 'In Production',
      scheduledFor: day(1),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 2/10 · Modul 01 Brand Brain & Modul 02 Value Proposition Architect · 7 Slide Siap Visual Studio · Keyword ManyChat: BRAIN',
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
              id: 'saas_ep02_s1',
              role: 'cover',
              kicker: 'SERI MARKETEAM · EP 02/10 (DNA: MARK)',
              headline: 'Kenapa Kontenmu Terasa "Ganti Orang" Tiap Minggu?',
              body: 'Hari ini bahasanya santai, besok kaku kayak brosur, lusa warnanya berubah lagi. Ini akar masalahnya & cara menguncinya sekali untuk selamanya.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s2',
              role: 'content',
              kicker: 'MASALAH YANG SERING TERJADI',
              headline: 'AI Generik Tidak Pernah Benar-Benar Mengenal Brand-mu',
              body: 'Setiap buka chat baru, kamu harus menjelaskan ulang siapa target pasarmu, apa keunggulan produkmu, dan kata apa yang dilarang. Begitu lupa nulis prompt, hasilnya langsung generik.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s3',
              role: 'content',
              kicker: 'MODUL 01 · BRAND BRAIN ENGINE',
              headline: '1 Pusat Memori untuk Seluruh Identitas Bisnismu',
              body: 'Di MARKETEAM, kamu cukup isi Brand Brain 1 kali (atau tinggal masukkan URL web / PDF Brandbook). Mode Bisnis & Personal Brand terpisah rapi — bisa kelola hingga 20+ brand klien.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s4',
              role: 'content',
              kicker: 'OTOMATIS TERBACA DI SEMUA MODUL',
              headline: 'Logo, Warna, Font & Tone of Voice Terkunci Otomatis',
              body: 'Saat bikin kampanye, SEO, caption IG, sampai desain Carousel 4:5 — semua agen langsung membaca Brand Brain yang sama. Nol risiko salah warna atau keluar karakter.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s5',
              role: 'content',
              kicker: 'MODUL 02 · VALUE PROPOSITION ARCHITECT',
              headline: 'Bongkar Alasan Rasional Kenapa Pembeli Harus Pilih Kamu',
              body: 'Bukan klaim kosong "kualitas terbaik". Fitur ini memetakan hitung-hitungan cost-per-use, 4 Biaya Kotler (uang, waktu, tenaga, risiko), dan bukti fisik yang bikin pembeli yakin.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s6',
              role: 'content',
              kicker: 'BONUS 1-KLIK DOKUMEN PROFESIONAL',
              headline: 'Brand Brain Langsung Jadi Pitch Deck 12 Slide & Playbook A4',
              body: 'Dari data yang sudah diisi, 1 klik langsung keluar file .PPTX & .PDF Company Profile + Brand Playbook siap kirim ke klien, tim baru, atau mitra B2B.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep02_s7',
              role: 'cta',
              kicker: 'COBA LANGSUNG · @LALUMAHENDRA',
              headline: 'Mau Coba Bikin Brand Brain Bisnismu Dalam 5 Menit?',
              body: 'Komen "BRAIN" di bawah — aku kirim akses Trial Gratis 7 Hari MARKETEAM + panduan ringkas menyusun Brand Brain pertamamu ke DM.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Salah satu kesalahan paling sering aku temui saat bedah akun UMKM dan peserta kelas @obeeacademy: bukan produknya jelek, tapi identitas brand-nya berubah-ubah tiap minggu.',
        '',
        'Di Episode 2 seri MARKETEAM ini, kita bedah fondasi pertama (DNA MARK):',
        '1) Modul Brand Brain — cukup simpan 1 kali (bisa ekstrak dari URL web atau PDF), lalu otomatis dibaca oleh seluruh modul konten & visual.',
        '2) Modul Value Proposition Architect — mengubah fitur biasa jadi argumen jualan yang rasional & anti-klise brosur.',
        '3) Bonus ekspor 1-klik jadi Pitch Deck 12 Slide (.PPTX/.PDF) & Playbook A4.',
        '',
        'Simpan carousel ini buat bahan evaluasi brand-mu. Komen "BRAIN" kalau mau langsung coba bikin Brand Brain bisnismu pakai Trial Gratis 7 Hari MARKETEAM!',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 03 — REELS 9:16 (MODUL 03 & 04: RISET PASAR, VOC, RADAR & CAMPAIGN)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[2],
      brandName,
      title:
        'EP 03 [REELS · SERI MARKETEAM SAAS] · Berhenti Nebak Ide Konten! Cara Ambil Kalimat Asli Pembeli & Ubah Jadi Kampanye 1-Klik',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (42–48 dtk · Seri SaaS MARKETEAM Ep 3/10 · Modul 03 & 04 · Collab @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 45,
      publishTargets: ['instagram_reels', 'tiktok'],
      instagramCollaborators: ['obeeacademy'],
      leadCtaKeyword: 'RISET',
      status: 'In Production',
      scheduledFor: day(2),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 3/10 · Modul 03 Riset Pasar & Radar Algoritma + Modul 04 Campaign Orchestrator 1-Klik · Keyword ManyChat: RISET',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SERI MARKETEAM · EP 03/10',
          headline: 'Berhenti Nebak Ide Konten yang Rame',
          subcopy: 'Ambil kalimat asli pembeli (Voice of Customer) → 1 klik jadi kampanye',
          ctaText: 'Komen "RISET" buat lihat cara pakainya',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Lalu Mahendra menatap kamera sambil memegang HP yang menampilkan kolom komentar/DM audiens.',
        'Teks Layar: Capek bikin konten yang menurutmu keren, tapi sepi komen & leads?',
        'Narasi: Pernah nggak sih kamu bikin konten capek-capek, menurut kita udah keren banget, tapi pas di-upload sepi interaksi dan nggak ada yang nanya harga?',
        '',
        '[MASALAH NYATA — 0:04–0:14]',
        'Visual / Shot: Cut ke papan tulis / layar riset kosong.',
        'Teks Layar: Masalahnya: kita pakai bahasa penjual, bukan bahasa pembeli.',
        'Narasi: Masalahnya simpel: kebanyakan konten ditulis pakai sudut pandang penjual, bukan berangkat dari kalimat keraguan yang tiap hari diucapkan pembeli.',
        '',
        '[DEMO MODUL 03 & 04 — 0:15–0:35]',
        'Visual / Shot: Screen-record MARKETEAM: buka tab Riset & Radar (Radar Algoritma + Celah Kompetitor) → klik Voice of Customer → klik "Jadikan Hook → Queue" → buka Campaign Studio 1-Klik.',
        'Teks Layar: Modul 03 Riset & Radar + Modul 04 Campaign 1-Klik → Brief, Organik, Ads & Kalender.',
        'Narasi: Di MARKETEAM, sebelum nulis 1 kata pun, Modul Riset & Radar langsung menggali Voice of Customer asli, celah kompetitor, dan aturan algoritma terbaru. Kutipan audiens yang paling ngena tinggal klik 1 tombol: langsung masuk antrean sebagai Hook Cover Visual Studio. Dan di Campaign Studio, 1 tujuan kampanye langsung melahirkan paket lengkap: brief, konten organik, naskah iklan, sampai kalender tayang.',
        '',
        '[CTA MANYCHAT — 0:36–0:45]',
        'Visual / Shot: Kembali ke Lalu Mahendra di studio.',
        'Teks Layar: Komen "RISET" → Aku kirim link coba fitur ini gratis 7 hari 👇',
        'Narasi: Nggak ada lagi drama bengong di depan layar putih setiap pagi. Komen "RISET" di bawah, aku kirim akses Trial Gratis 7 Hari MARKETEAM langsung ke DM kamu.',
        '',
        '--- CAPTION IG REELS (COLLAB @obeeacademy) ---',
        'Konten yang paling gampang bikin orang berhenti scroll itu sederhana: kalimat pembukanya terasa seperti isi pikiran mereka sendiri.',
        '',
        'Di Episode 3 seri MARKETEAM ini, lihat bagaimana Modul Riset Pasar & Radar Algoritma + Campaign Orchestrator 1-Klik bekerja:',
        '• Menggali Voice of Customer asli (1 klik langsung jadi Hook Cover → Content Queue)',
        '• Memetakan celah kompetitor & matriks keraguan pembeli',
        '• Menyalurkan aturan algoritma terbaru otomatis ke seluruh agen penulisan',
        '• Melahirkan paket kampanye lengkap (Brief, Organik, Ads, Kalender) dalam hitungan menit',
        '',
        'Komen "RISET" kalau kamu mau coba langsung pakai bisnismu sendiri di Trial Gratis 7 Hari!',
      ].join('\n'),
      tiktokCaption:
        'Berhenti nebak-nebak ide konten! Ini cara ambil kalimat asli pembeli (Voice of Customer), cek celah kompetitor, dan bikin paket kampanye 1-klik di MARKETEAM. Komen "RISET" buat akses Trial Gratis 7 Hari! #Marketeam #RisetKonten #obeeAcademy #LaluMahendra #DigitalMarketingIndonesia',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 04 — CAROUSEL 4:5 (MODUL 05 & 08: SEO, SCRIPT, TELEPROMPTER & VO AI)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[3],
      brandName,
      title:
        'EP 04 [CAROUSEL 4:5 · SERI MARKETEAM SAAS] · Rekam Video Nggak Perlu Ngulang 15 Kali: Alur Script SEO → Teleprompter Remote HP → Voiceover AI',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (7 Slide · 4:5 · Seri SaaS MARKETEAM Ep 4/10 · Modul 05 & 08 · Collab @obeecreatives)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      instagramCollaborators: ['obeecreatives'],
      leadCtaKeyword: 'SCRIPT',
      status: 'In Production',
      scheduledFor: day(3),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 4/10 · Modul 05 SEO & Video Script Studio + Modul 08 Teleprompter Remote HP, B-Roll & Voiceover AI · Keyword ManyChat: SCRIPT',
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
              id: 'saas_ep04_s1',
              role: 'cover',
              kicker: 'SERI MARKETEAM · EP 04/10 (VIDEO & SEO)',
              headline: 'Rekam Reels 45 Detik Tapi Ngulang Take 15 Kali?',
              body: 'Bukan karena kamu nggak bakat ngomong depan kamera — biasanya karena alur naskah, shot list, dan alat bacanya masih berantakan.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s2',
              role: 'content',
              kicker: 'MODUL 05 · SEO & VIDEO SCRIPT STUDIO',
              headline: '1 Topik Jadi Artikel SEO, Script YouTube & Reels Sekaligus',
              body: 'Tulis 1 topik atau tempel link berita/YouTube — MARKETEAM langsung meracik Artikel Blog SEO (siap ekspor PDF/HTML), Script YouTube, hingga naskah Reels/TikTok berdurasi presisi.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s3',
              role: 'content',
              kicker: 'ARTICLE-TO-REELS CONVERTER',
              headline: 'Punya Artikel Lama atau Materi Kelas? Ubah Jadi Reels 1-Klik',
              body: 'Tidak perlu mulai dari nol. Materi edukasi panjang otomatis dipadatkan menjadi Hook 3 detik, isi tajam, dan CTA yang enak diucapkan di depan kamera.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s4',
              role: 'content',
              kicker: 'MODUL 08 · TELEPROMPTER + REMOTE HP',
              headline: 'Scan QR di Laptop, HP-mu Langsung Jadi Remote Teleprompter',
              body: 'Atur kecepatan gulir teks, pause, lompat ke adegan berikutnya, atau mode Mirror langsung dari genggaman tangan sambil syuting sendirian — tanpa beli alat tambahan.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s5',
              role: 'content',
              kicker: 'SHOT LIST & B-ROLL DIRECTOR',
              headline: 'Tahu Persis Harus Ambil Video Apa di Tiap Detik',
              body: 'Di dalam Teleprompter sudah tersedia tab Shot List & B-Roll Director. Jadi saat syuting bareng tim @obeecreatives atau sendiri, tidak ada lagi adegan yang lupa direkam.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s6',
              role: 'content',
              kicker: 'VOICEOVER AI STUDIO',
              headline: 'Lagi Nggak Bisa Rekaman Suara? Pakai Voiceover AI Bawaan',
              body: 'Untuk konten faceless, demo produk, atau animasi motion graphic, tinggal generate sulih suara langsung dari naskah dan unduh audionya.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep04_s7',
              role: 'cta',
              kicker: 'PRODUKSI 3X LEBIH CEPAT · @LALUMAHENDRA',
              headline: 'Mau Coba Syuting Pakai Teleprompter Remote HP Ini?',
              body: 'Komen "SCRIPT" di bawah — aku kirim akses Trial Gratis 7 Hari MARKETEAM langsung ke DM kamu.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Salah satu alasan banyak founder & pemilik bisnis malas bikin konten video: sekali syuting 1 Reels bisa makan waktu 2 jam karena lupa kalimat dan bingung ambil B-roll.',
        '',
        'Di Episode 4 seri MARKETEAM ini, lihat bagaimana alur produksi video diringkas jadi 1 tempat:',
        '• SEO & Video Script Studio (Artikel SEO PDF/HTML, Script YouTube, Reels/TikTok, Article-to-Reels)',
        '• Teleprompter bawaan + Remote HP lewat scan QR',
        '• Tab Shot List & B-Roll Director untuk syuting lebih terarah',
        '• Voiceover AI bawaan untuk konten tanpa tampil wajah',
        '',
        'Simpan postingan ini, lalu komen "SCRIPT" kalau kamu mau coba langsung alur syuting cepat ini di Trial Gratis 7 Hari MARKETEAM!',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 05 — REELS 9:16 (MODUL 06: VISUAL & CAROUSEL STUDIO + GOOGLE DRIVE AI)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[4],
      brandName,
      title:
        'EP 05 [REELS · SERI MARKETEAM SAAS] · Ratusan Foto di Google Drive Otomatis Jadi Carousel 4:5 HD dalam Hitungan Detik (AI Auto-Match Drive)',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (42–48 dtk · Seri SaaS MARKETEAM Ep 5/10 · Modul 06 · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 45,
      publishTargets: ['instagram_reels', 'tiktok'],
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'VISUAL',
      status: 'In Production',
      scheduledFor: day(4),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 5/10 · Modul 06 Visual & Carousel Studio HD (7 Gaya), IG Story 9:16, AI Auto-Match Google Drive & Review QC Visual · Keyword ManyChat: VISUAL',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SERI MARKETEAM · EP 05/10',
          headline: 'Foto di Google Drive Jadi Carousel HD Otomatis',
          subcopy: '7 gaya desain on-brand + AI Auto-Match Drive + Review QC Visual',
          ctaText: 'Komen "VISUAL" untuk coba gratis 7 hari',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Lalu Mahendra menunjuk layar laptop penuh folder foto produk di Google Drive.',
        'Teks Layar: Punya ratusan foto produk di Drive tapi males milih & desain satu-satu?',
        'Narasi: Punya ratusan foto produk atau dokumentasi kerja di Google Drive, tapi tiap mau bikin Carousel Instagram rasanya berat banget karena harus pilih foto dan geser teks satu per satu?',
        '',
        '[MASALAH NYATA — 0:04–0:13]',
        'Visual / Shot: B-roll proses desain manual yang bolak-balik upload foto, atur margin, dan samakan warna brand.',
        'Teks Layar: Bikin 1 Carousel 7 slide manual = habis 1–2 jam sendiri.',
        'Narasi: Apalagi kalau kamu bukan desainer — baru bikin 1 carousel 7 slide aja udah habis 2 jam, belum tentu kontras teksnya enak dibaca di HP.',
        '',
        '[DEMO MODUL 06 — 0:14–0:35]',
        'Visual / Shot: Screen-record nyata QueueVisualStudio di MARKETEAM: klik "AI Auto-Match Drive" → foto otomatis masuk ke slide 1–7 → ganti gaya desain (7 gaya) → klik Review QC Visual → ekspor HD.',
        'Teks Layar: Visual Studio MARKETEAM: 7 Gaya HD · Carousel 4:5 · Story 9:16 · AI Auto-Match Drive · QC Visual.',
        'Narasi: Lihat cara kerja Visual Studio di MARKETEAM. Cukup hubungkan folder Google Drive brand-mu sekali. Begitu naskah carousel siap, klik AI Auto-Match Drive — sistem membaca konteks tiap slide lalu memasangkan foto paling relevan secara otomatis. Warna, font, logo, sampai watermark langsung ikut Brand Brain. Mau bikin IG Story 9:16 atau Cover Reels? Tinggal pilih rasio, cek pakai Review QC Visual, beres!',
        '',
        '[CTA MANYCHAT — 0:36–0:45]',
        'Visual / Shot: Kembali ke Lalu Mahendra tersenyum yakin.',
        'Teks Layar: Komen "VISUAL" → Coba langsung pakai foto Google Drive-mu 👇',
        'Narasi: Foto katalog yang selama ini numpuk di Drive akhirnya bisa kerja keras tiap minggu. Komen "VISUAL" di bawah buat dapat akses Trial Gratis 7 Hari MARKETEAM ke DM kamu.',
        '',
        '--- CAPTION IG REELS (COLLAB @obeecreatives × @obeeacademy) ---',
        'Banyak bisnis sudah investasi foto produk bagus — tapi fotonya cuma mengendap di Google Drive karena tim kewalahan mengolahnya jadi konten rutin.',
        '',
        'Di Episode 5 seri MARKETEAM ini, lihat bagaimana Modul Visual & Carousel Studio mengubah tumpukan foto Drive menjadi aset siap tayang:',
        '• 7 gaya desain HD (Carousel 4:5, Poster 1:1, Cover Reels & IG Story 9:16)',
        '• AI Auto-Match Google Drive: memasangkan foto paling cocok ke tiap slide otomatis',
        '• Warna, font, logo & watermark terkunci otomatis dari Brand Brain',
        '• Review QC Visual otomatis sebelum tayang biar teks selalu tajam & mudah dibaca',
        '',
        'Komen "VISUAL" di bawah untuk coba langsung memakai folder Google Drive bisnismu (Trial Gratis 7 Hari)!',
      ].join('\n'),
      tiktokCaption:
        'Punya ratusan foto produk di Google Drive tapi males desain carousel satu-satu? Lihat fitur AI Auto-Match Drive di Visual Studio MARKETEAM — 1 klik foto langsung terpasang ke slide 4:5 HD sesuai warna brand! Komen "VISUAL" buat coba gratis 7 hari. #Marketeam #CarouselInstagram #obeecreatives #obeeAcademy',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 06 — CAROUSEL 4:5 (MODUL 07 + MAKE.COM + QSTASH 24/7 + MOBILE QR)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[5],
      brandName,
      title:
        'EP 06 [CAROUSEL 4:5 · SERI MARKETEAM SAAS] · Laptop Sudah Dimatikan, Tapi Konten Tetap Tayang Jam 19.00 WIB (Content Queue + QStash 24/7 + Make.com + QR HP)',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (7 Slide · 4:5 · Seri SaaS MARKETEAM Ep 6/10 · Modul 07 & Otomasi · Collab @obeecreatives)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      instagramCollaborators: ['obeecreatives'],
      leadCtaKeyword: 'OTOMATIS',
      status: 'In Production',
      scheduledFor: day(5),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 6/10 · Modul 07 Content Queue, Fokus Hari Ini, Mobile Handoff QR, Upstash QStash 24/7 & Make.com Multi-Client · Keyword ManyChat: OTOMATIS',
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
              id: 'saas_ep06_s1',
              role: 'cover',
              kicker: 'SERI MARKETEAM · EP 06/10 (DISTRIBUSI 24/7)',
              headline: 'Laptop Sudah Mati, Tapi Konten Tetap Tayang Tepat Jam 19.00 WIB',
              body: 'Ini mesin antrean & otomasi yang bikin ritme posting tetap jalan walau kamu lagi di lapangan, meeting klien, atau istirahat.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s2',
              role: 'content',
              kicker: 'MODUL 07 · CONTENT QUEUE & FOKUS HARI INI',
              headline: 'Buka Aplikasi Pagi Hari, Langsung Tahu Apa yang Harus Tayang',
              body: 'Panel Fokus Hari Ini & Kalender Editorial Bulanan menampilkan semua jadwal lintas brand dalam 1 layar — tinggal geser tanggal kalau mau ubah rencana.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s3',
              role: 'content',
              kicker: 'CLOUD SCHEDULER 24/7 (UPSTASH QSTASH)',
              headline: 'Jadwalkan Sekali, Server Cloud yang Kirim Tepat Waktu',
              body: 'Dengan integrasi Upstash QStash 24/7, jadwal posting jalan di server Cloud — browser boleh ditutup, laptop boleh dimatikan, konten tetap meluncur sesuai jam WIB.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s4',
              role: 'content',
              kicker: 'INTEGRASI MAKE.COM / N8N / ZAPIER',
              headline: 'Multi-Client Routing: 1 Workspace untuk Banyak Akun IG',
              body: 'Setiap Brand Brain bisa punya jalur Webhook Make.com sendiri (lengkap dengan gambar, carousel URLs, Reels, caption IG/TikTok, tag & Instagram Collaborators).',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s5',
              role: 'content',
              kicker: 'MOBILE HANDOFF QR (UNTUK POSTING ORGANIK HP)',
              headline: 'Lebih Suka Posting Manual dari HP Biar Bisa Pilih Audio Trending?',
              body: 'Tinggal klik Mobile Handoff → scan QR pakai HP → seluruh gambar HD & caption siap salin langsung masuk ke HP tanpa perlu kirim-kirim lewat WA yang bikin gambar pecah.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s6',
              role: 'content',
              kicker: 'REPURPOSE & THREADS STUDIO',
              headline: '1 Konten di Queue Langsung Dipecah ke Threads, IG Story & TikTok',
              body: 'Sekali produksi, distribusinya berlipat. Semua tersimpan rapi di Cloud Sync yang bisa dibuka dari laptop maupun HP (PWA).',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep06_s7',
              role: 'cta',
              kicker: 'SISTEM TAYANG ANTI-BOLONG · @LALUMAHENDRA',
              headline: 'Mau Konten Bisnismu Punya Jalur Auto-Publish 24/7 Seperti Ini?',
              body: 'Komen "OTOMATIS" di bawah — aku kirim akses Trial Gratis 7 Hari MARKETEAM + panduan singkat sambung ke Make.com ke DM kamu.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Banyak pemilik bisnis sebenarnya sudah punya stok konten — tapi tetap sering bolong posting karena pas jam prime-time lagi sibuk di lapangan, meeting klien, atau di jalan.',
        '',
        'Di Episode 6 seri MARKETEAM ini, aku bedah jalur distribusi yang kupakai sehari-hari:',
        '1) Fokus Hari Ini & Kalender Bulanan WIB',
        '2) Upstash QStash 24/7 Cloud Scheduler (tayang otomatis meski laptop mati)',
        '3) Make.com Multi-Client Routing (gambar, carousel, Reels, sampai IG Collab)',
        '4) Mobile Handoff QR (kirim gambar HD + caption ke HP tanpa pecah untuk posting organik)',
        '',
        'Simpan carousel ini, dan komen "OTOMATIS" kalau kamu mau mencoba sistem jadwal 24/7 ini di Trial Gratis 7 Hari MARKETEAM!',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 07 — REELS 9:16 (KEUNGGULAN LOKAL INDONESIA: WIB, BPOM, MAYAR/LYNK)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[6],
      brandName,
      title:
        'EP 07 [REELS · SERI MARKETEAM SAAS] · Kenapa Tools AI Luar Negeri Sering Bikin Caption Produk Lokal Aneh — Bahkan Rawan Kena Banned Iklan?',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (40–45 dtk · Seri SaaS MARKETEAM Ep 7/10 · Keunggulan Lokal Indonesia · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 42,
      publishTargets: ['instagram_reels', 'tiktok'],
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'LOKAL',
      status: 'In Production',
      scheduledFor: day(6),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 7/10 · 6 Keunggulan Lokal Indonesia (Guardrail BPOM/Halal, Bahasa Natural, WIB, Mayar/Lynk.id) · Keyword ManyChat: LOKAL',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SERI MARKETEAM · EP 07/10',
          headline: 'Kenapa AI Luar Negeri Sering Nggak Cocok Buat Pasar Lokal?',
          subcopy: 'Guardrail BPOM, Bahasa Natural Nusantara, WIB & Bayar Rupiah',
          ctaText: 'Komen "LOKAL" untuk coba gratis 7 hari',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 55,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Lalu Mahendra membacakan contoh caption kaku di layar ("Di era digital modern saat ini, tingkatkan sinergi produk terbaik no. 1...") lalu geleng kepala sambil senyum.',
        'Teks Layar: Pernah baca caption AI yang kedengeran kayak brosur terjemahan kaku?',
        'Narasi: Pernah nggak baca caption produk lokal tapi bahasanya kedengeran kaku banget kayak terjemahan Google — atau malah nulis klaim "menyembuhkan dalam 3 hari" yang rawan bikin akun iklan kena banned?',
        '',
        '[MASALAH NYATA — 0:04–0:14]',
        'Visual / Shot: Cut ke 3 masalah tools global: bahasa brosur, tanpa cek BPOM/klaim, tagihan dolar kartu kredit.',
        'Teks Layar: Tools luar negeri tidak paham aturan BPOM, ritme WIB & cara ngobrol audiens kita.',
        'Narasi: Itu wajar, karena tools marketing luar negeri memang tidak dirancang untuk aturan BPOM Indonesia, jam tayang WIB, atau gaya ngobrol audiens kita di Instagram, TikTok, dan Threads.',
        '',
        '[6 KEUNGGULAN LOKAL MARKETEAM — 0:15–0:34]',
        'Visual / Shot: Screen-record Guardrail Audit MARKETEAM yang mendeteksi klaim berlebihan + jadwal WIB + opsi pembayaran lokal Mayar/Lynk.id.',
        'Teks Layar: Dibangun khusus untuk Indonesia: Guardrail BPOM · Bahasa Natural · Jam WIB · QRIS/Mayar/Lynk.id.',
        'Narasi: Makanya di MARKETEAM kita tanamkan standar lokal dari awal: ada Guardrail otomatis buat mencegah overclaim BPOM, skincare, dan F&B; pilihan bahasa Indonesia natural tanpa klise brosur; kalender penuh zona WIB; alur QR ke HP; dan langganan pakai Rupiah lewat Mayar atau Lynk.id — tanpa wajib kartu kredit dolar.',
        '',
        '[CTA MANYCHAT — 0:35–0:42]',
        'Visual / Shot: Kembali ke Lalu Mahendra.',
        'Teks Layar: Komen "LOKAL" → Coba MARKETEAM gratis 7 hari 👇',
        'Narasi: Kalau kamu jualan ke pasar Indonesia, pakai sistem yang benar-benar paham pasar Indonesia. Komen "LOKAL" di bawah untuk link Trial Gratis 7 Hari langsung ke DM.',
        '',
        '--- CAPTION IG REELS (COLLAB @obeecreatives × @obeeacademy) ---',
        'Beda pasar, beda aturan main. Banyak UMKM dan brand lokal kesulitan memakai SaaS pemasaran luar negeri karena:',
        '1. Gaya bahasanya terasa seperti terjemahan kaku',
        '2. Tidak punya pengaman klaim (rawan pelanggaran BPOM / kebijakan iklan Meta)',
        '3. Jam jadwal & template tidak cocok dengan kebiasaan audiens Indonesia',
        '4. Harus bayar dolar pakai kartu kredit',
        '',
        'Di MARKETEAM, seluruh detail lokal Indonesia — mulai dari Guardrail BPOM, jam WIB, Mobile QR Handoff, hingga pembayaran Rupiah (Mayar & Lynk.id) — sudah dibangun dari hari pertama.',
        '',
        'Komen "LOKAL" di bawah kalau mau langsung merasakan bedanya dengan Trial Gratis 7 Hari!',
      ].join('\n'),
      tiktokCaption:
        'Tools AI luar negeri sering bikin caption produk lokal terasa kaku dan rawan overclaim BPOM! Ini 6 keunggulan lokal Indonesia yang kami tanamkan di MARKETEAM: Guardrail BPOM, bahasa natural, jam WIB, sampai bayar Rupiah. Komen "LOKAL" buat coba gratis 7 hari! #Marketeam #UMKMIndonesia #BPOM #obeecreatives',
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 08 — CAROUSEL 4:5 (EKOSISTEM 5 APLIKASI TERHUBUNG 1-KLIK)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[7],
      brandName,
      title:
        'EP 08 [CAROUSEL 4:5 · SERI MARKETEAM SAAS] · Dari 1 Ide Bisnis Jadi Micro-Tool, Carousel, Sampai 3 Jenis Video — Ekosistem 5 Aplikasi Terhubung 1-Klik',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (7 Slide · 4:5 · Seri SaaS MARKETEAM Ep 8/10 · Ekosistem 5 Aplikasi · Collab @obeecreatives)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      instagramCollaborators: ['obeecreatives'],
      leadCtaKeyword: 'EKOSISTEM',
      status: 'In Production',
      scheduledFor: day(7),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 8/10 · Integrasi 5 Aplikasi (obee Business Machine, MARKETEAM, KineticFlow, obeeMotion, CutFlow) · Keyword ManyChat: EKOSISTEM',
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
              id: 'saas_ep08_s1',
              role: 'cover',
              kicker: 'SERI MARKETEAM · EP 08/10 (EKOSISTEM 5 APPS)',
              headline: '1 Ide Bisnis Langsung Berubah Jadi Micro-Tool, Carousel & 3 Format Video',
              body: 'Kenapa MARKETEAM tidak berdiri sendirian — tapi menjadi pusat komando dari 5 aplikasi kreatif yang saling terhubung 1-klik.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s2',
              role: 'content',
              kicker: '01 · HULU BISNIS & LEAD MAGNET',
              headline: 'obee Business Machine ↔ MARKETEAM (Terhubung 2 Arah)',
              body: 'Validasi ide produk & penawaran di obee Business Machine lalu impor ke MARKETEAM — atau ubah konten unggulan di Queue jadi Micro-Tool Lead Magnet dalam 1 klik untuk menarik prospek.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s3',
              role: 'content',
              kicker: '02 · PUSAT OTAK & KOMANDO HARIAN',
              headline: 'MARKETEAM Sebagai Core Hub Strategi, Visual & Jadwal',
              body: 'Semua Brand Brain, riset, naskah, carousel HD, QC Guardrail, dan antrean tayang 24/7 dikendalikan dari satu dasbor yang sinkron dengan tim.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s4',
              role: 'content',
              kicker: '03 · STUDIO VIDEO TIPOGRAFI KINETIK',
              headline: '1 Klik Kirim Naskah dari Queue ke KineticFlow',
              body: 'Punya hook kuat atau opini tajam di Content Queue? Langsung kirim ke KineticFlow untuk diolah jadi video teks kinetik yang menahan perhatian di 3 detik pertama.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s5',
              role: 'content',
              kicker: '04 · STUDIO MOTION GRAPHIC',
              headline: '1 Klik Kirim Konsep Visual ke obeeMotion',
              body: 'Ubah materi edukasi atau studi kasus dari MARKETEAM menjadi animasi motion graphic profesional tanpa perlu mengetik ulang brief dari awal.',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s6',
              role: 'content',
              kicker: '05 · STUDIO KLIP VIDEO PENDEK',
              headline: '1 Klik Bawa Struktur Adegan Reels ke CutFlow',
              body: 'Naskah video pendek dan daftar adegan dari MARKETEAM langsung siap dirakit di CutFlow — mewujudkan prinsip One Idea = Multiple Content Assets secara nyata.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep08_s7',
              role: 'cta',
              kicker: 'EKOSISTEM @OBEECREATIVES · @LALUMAHENDRA',
              headline: 'Ingin Melihat Peta Lengkap 5 Aplikasi Terhubung Ini?',
              body: 'Komen "EKOSISTEM" di bawah — aku kirim akses Trial Gratis MARKETEAM + panduan ringkas alur 5 aplikasi ini langsung ke DM.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Salah satu prinsip kerja yang selalu aku pegang sejak membangun @obeecreatives: jangan bekerja keras untuk 1 format saja kalau 1 ide bagus bisa melahirkan banyak aset.',
        '',
        'Di Episode 8 seri MARKETEAM ini, lihat bagaimana 5 aplikasi terhubung 1-klik dalam satu rantai nilai:',
        '1. obee Business Machine (Hulu: ide produk, penawaran & Micro-Tool Lead Magnet)',
        '2. MARKETEAM (Pusat Komando: Brand Brain, Riset, Visual Studio, Queue & Auto-Publish)',
        '3. KineticFlow (Studio Video Tipografi Kinetik)',
        '4. obeeMotion (Studio Animasi & Motion Graphic)',
        '5. CutFlow (Studio Perakitan Klip Video Pendek)',
        '',
        'Semua terhubung tanpa copy-paste manual berulang. Komen "EKOSISTEM" kalau kamu mau coba langsung lewat Trial Gratis 7 Hari!',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 09 — REELS 9:16 (MODUL 09: ANALYST, MODE TIM/AGENSI & ROI HEMAT 80%)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[8],
      brandName,
      title:
        'EP 09 [REELS · SERI MARKETEAM SAAS] · Hitung Ulang Biaya Bulananmu: Rp 2–3,5 Juta untuk 6 Tools Terpisah vs 1 Ruang Kerja MARKETEAM (+ Mode Tim & Analyst)',
      agentSource: 'copywriter',
      channel: 'Instagram Reels',
      contentType:
        'Reels / TikTok 9:16 (42–48 dtk · Seri SaaS MARKETEAM Ep 9/10 · Modul 09 & ROI Biaya · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      videoDurationSec: 45,
      publishTargets: ['instagram_reels', 'tiktok'],
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'HEMAT',
      status: 'In Production',
      scheduledFor: day(8),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 9/10 · Perbandingan Biaya Live vs 6 Tools Terpisah + Modul 09 Campaign Analyst & Mode Tim/Agensi · Keyword ManyChat: HEMAT',
      visualDraft: {
        mode: 'studio',
        theme: 'brand-guideline',
        layoutStyle: 'minimal-frame',
        fontStyle: 'modern-sans',
        single: {
          aspectRatio: '9:16',
          photoStyle: 'magazine-cover',
          badgeText: 'SERI MARKETEAM · EP 09/10',
          headline: 'Bayar Rp 2,5 Juta/Bln Buat 6 Tools? Coba Hitung Ulang',
          subcopy: 'Perspektif Akuntansi & Operasional: pangkas biaya hingga 80% + Mode Tim',
          ctaText: 'Komen "HEMAT" untuk rincian paketnya',
          reelsSafeZone: true,
          bgOverlayTone: 'dark-cinematic',
          bgOverlayOpacity: 56,
          bgTextTone: 'light',
        },
        savedAt: nowIso,
      },
      body: [
        '[HOOK — 0:00–0:03]',
        'Visual / Shot: Lalu Mahendra memegang kalkulator / catatan biaya operasional di meja kerja.',
        'Teks Layar: Coba hitung ulang: berapa tagihan tools marketing-mu bulan ini?',
        'Narasi: Sebagai orang yang punya latar belakang Akuntansi sekaligus pegang operasional bisnis, aku selalu lihat satu kebocoran yang sering nggak disadari pemilik bisnis & agensi: biaya langganan tools yang numpuk.',
        '',
        '[HITUNG-HITUNGAN NYATA — 0:04–0:17]',
        'Visual / Shot: Munculkan daftar angka satu per satu di layar (copywriting AI + desain + scheduler + teleprompter + voiceover).',
        'Teks Layar: AI Writer (320rb–950rb) + Desain (150rb–450rb) + Scheduler (450rb–1,2jt) + Video/VO (350rb+) = Rp 1,8–3,5 Juta/bulan!',
        'Narasi: Langganan AI writer, aplikasi desain tim, scheduler multi-akun, sampai teleprompter dan voiceover — totalnya gampang tembus Rp 1,8 sampai Rp 3,5 juta per bulan. Itu pun datanya nggak saling nyambung.',
        '',
        '[SOLUSI MARKETEAM + MODUL 09 — 0:18–0:36]',
        'Visual / Shot: Screen-record Campaign Analyst (evaluasi iklan/organik) + Mode Tim (Owner/Editor/Viewer per brand) + angka harga live.',
        'Teks Layar: MARKETEAM All-in-One: Mulai ' +
          starterPrice +
          '/bln · Plus Campaign Analyst & Mode Tim Multi-Klien.',
        'Narasi: Di MARKETEAM, seluruh 9 modul itu — termasuk Campaign Analyst buat evaluasi metrik iklan & organik, serta Mode Tim buat delegasi ke asisten atau klien dengan izin per brand — tersedia mulai ' +
          starterPrice +
          ' per bulan, dan paket Pro terpopuler hanya ' +
          proPrice +
          ' per bulan. Hemat sampai 80% biaya langganan plus hemat 10–15 jam kerja tiap minggu.',
        '',
        '[CTA MANYCHAT — 0:37–0:45]',
        'Visual / Shot: Kembali ke Lalu Mahendra.',
        'Teks Layar: Komen "HEMAT" → Aku kirim perbandingan lengkap & akses Trial 7 Hari 👇',
        'Narasi: Mau lihat rincian fitur tiap paket dan coba sendiri dulu gratis 7 hari? Komen "HEMAT" di bawah, langsung aku kirim ke DM.',
        '',
        '--- CAPTION IG REELS (COLLAB @obeecreatives × @obeeacademy) ---',
        'Banyak bisnis merasa "mahal" pakai sistem — padahal tanpa sadar sedang membayar Rp 1,8 juta hingga Rp 3,5 juta setiap bulan untuk 6–7 langganan terpisah yang tidak saling terhubung.',
        '',
        'Di Episode 9 seri MARKETEAM ini, kita hitung pakai kacamata operasional & ROI:',
        `• MARKETEAM Starter mulai ${starterPrice}/bulan (2 Brand Brain + 1 Anggota Tim)`,
        `• MARKETEAM Pro ${proPrice}/bulan (5 Brand Brain + 3 Tim + Auto-Publish 24/7)`,
        `• MARKETEAM Agensi ${agencyPrice}/bulan (20 Brand Brain + 10 Tim + Multi-Client Routing)`,
        '• Sudah termasuk Modul Campaign Analyst (evaluasi iklan & organik) + Kontrol Izin Tim (Owner/Editor/Viewer)',
        '',
        'Komen "HEMAT" di bawah — aku kirim detail paket lengkap + link Trial Gratis 7 Hari ke DM kamu!',
      ].join('\n'),
      tiktokCaption:
        `Hitung ulang tagihan tools marketing-mu! 6 tools terpisah bisa tembus Rp 2–3,5 juta/bulan, sedangkan MARKETEAM all-in-one (9 modul + Mode Tim + Campaign Analyst) mulai ${starterPrice}/bulan. Komen "HEMAT" untuk coba gratis 7 hari! #Marketeam #EfisiensiBisnis #AgensiKreatif #LaluMahendra`,
      revisionCount: 0,
      updatedAt: nowIso,
    },

    // =========================================================================
    // EP 10 — CAROUSEL 4:5 (GRAND CTA: PAKET LIVE + JALUR B2C / AGENSI / B2B)
    // =========================================================================
    {
      id: MARKETEAM_SAAS_SERIES_IDS[9],
      brandName,
      title:
        'EP 10 [CAROUSEL 4:5 · FINALE SERI MARKETEAM SAAS] · Mau Punya Sistem Pemasaran Seperti Ini? Pilih Jalur yang Paling Pas (UMKM · Agensi · B2B/CSR)',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType:
        'Instagram Carousel (7 Slide · 4:5 · Finale Seri SaaS MARKETEAM Ep 10/10 · Paket Live & Kemitraan B2C/Agensi/B2B · Collab @obeecreatives × @obeeacademy)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      instagramCollaborators: ['obeecreatives', 'obeeacademy'],
      leadCtaKeyword: 'TRIAL',
      status: 'In Production',
      scheduledFor: day(9),
      scheduledTime: '19:00',
      metadataSummary:
        'Seri SaaS MARKETEAM Ep 10/10 (Finale Konversi) · Rangkuman 15 Menit + Paket Live Billing + 3 Jalur Kemitraan B2C/Agensi/B2B · Keyword ManyChat: TRIAL',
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
              id: 'saas_ep10_s1',
              role: 'cover',
              kicker: 'FINALE SERI MARKETEAM · EP 10/10',
              headline: 'Dari Ide ke Konten Siap Tayang dalam 15 Menit — Kini Giliran Bisnismu',
              body: 'Rangkuman lengkap 9 modul MARKETEAM, pilihan paket transparan, dan 3 jalur kerja sama (UMKM, Agensi & Institusi B2B).',
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s2',
              role: 'content',
              kicker: 'REKAP ALUR 15 MENIT',
              headline: '1 Sistem, 5 Langkah Berurutan Tanpa Pindah Aplikasi',
              body: '(1) Kunci Brand Brain → (2) Riset VOC & Kampanye 1-Klik → (3) Render Visual/Carousel + Drive AI → (4) QC Guardrail BPOM & Tim → (5) Tayang 24/7 QStash/Make atau QR HP.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s3',
              role: 'content',
              kicker: 'JALUR 01 · SOLOPRENEUR & UMKM',
              headline: `Paket Starter (${starterPrice}/bln) · Tahunan ${starterYearly}`,
              body: `${billing.plans.starter.monthlyCreditLimit} Kredit AI/bln · ${billing.plans.starter.maxBrands} Brand Brain · ${billing.plans.starter.maxTeamMembers} Anggota Tim · 7 Gaya Carousel · Teleprompter Remote HP · Webhook Manual.`,
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s4',
              role: 'content',
              kicker: 'JALUR 02 · PALING POPULER (TIM & BISNIS BERTUMBUH)',
              headline: `Paket Pro (${proPrice}/bln) · Tahunan ${proYearly}`,
              body: `${billing.plans.pro.monthlyCreditLimit} Kredit AI/bln · ${billing.plans.pro.maxBrands} Brand Brain · ${billing.plans.pro.maxTeamMembers} Anggota Tim real-time · Auto-Publish 24/7 (QStash + Make) · Voiceover AI & B-Roll penuh.`,
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s5',
              role: 'content',
              kicker: 'JALUR 03 · AGENSI & KONSULTAN MULTI-KLIEN',
              headline: `Paket Agensi (${agencyPrice}/bln) · Tahunan ${agencyYearly}`,
              body: `${billing.plans.agency.monthlyCreditLimit} Kredit AI/bln · Hingga ${billing.plans.agency.maxBrands} Brand Brain klien · ${billing.plans.agency.maxTeamMembers} kursi tim · Routing Webhook khusus per klien + isolasi data cloud.`,
              slideBgTone: 'brand-primary',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s6',
              role: 'content',
              kicker: 'PROGRAM KEMITRAAN B2B · DINAS · CSR · KAMPUS',
              headline: 'Bundling Workshop obee Academy + Lisensi Kolektif MARKETEAM',
              body: 'Agar peserta pelatihan UMKM tidak berhenti di teori — mereka pulang membawa Brand Brain jadi & sistem konten harian yang langsung jalan. Tersedia Pitch Deck & proposal resmi.',
              slideBgTone: 'brand-soft',
              photoLayout: 'editorial-fade',
            },
            {
              id: 'saas_ep10_s7',
              role: 'cta',
              kicker: 'MULAI TANPA RISIKO · @LALUMAHENDRA × @OBEECREATIVES',
              headline: `Coba Trial Gratis ${TRIAL_DURATION_DAYS} Hari (${TRIAL_CREDIT_LIMIT} Kredit AI, Tanpa Kartu Kredit)`,
              body: 'Komen "TRIAL" untuk akses gratis & demo 15 menit, atau DM "B2B" jika ingin diskusi lisensi agensi / program pelatihan bersama obee Academy.',
              slideBgTone: 'brand-accent',
              photoLayout: 'editorial-fade',
            },
          ],
        },
      },
      body: [
        'Dari Episode 1 sampai Episode 9, kita sudah membedah tuntas seluruh isi dapur MARKETEAM — sistem pemasaran yang aku bangun dari realitas kerja lapangan di @obeecreatives dan kebutuhan peserta kelas @obeeacademy.',
        '',
        'Sekarang giliran bisnismu merasakan ritme kerja yang jauh lebih tenang dan konsisten:',
        `• Trial Gratis ${TRIAL_DURATION_DAYS} Hari (${TRIAL_CREDIT_LIMIT} Kredit AI, tanpa kartu kredit)`,
        `• Starter: ${starterPrice}/bln | Pro (Populer): ${proPrice}/bln | Agensi: ${agencyPrice}/bln`,
        '• Pembayaran lokal praktis via Mayar, Lynk.id & aktivasi cepat WhatsApp',
        '• Tersedia juga skema lisensi kolektif & workshop praktik B2B / Dinas / CSR / Kampus bersama @obeeacademy',
        '',
        'Komen "TRIAL" di bawah — link akses gratis + ringkasan Pitch Deck MARKETEAM langsung meluncur ke DM kamu. Atau tulis "B2B" untuk jadwalkan sesi demo live 15 menit!',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}

/**
 * Builds a complete, dual-purpose MARKETEAM product demo video script:
 * 1) Clean `Narasi:` + `CTA:` lines (~1,350 chars) extracted 1-click into obeeMotion
 *    for a 60–90s teaser/explainer video without truncation.
 * 2) Detailed `Visual:` / `Teks Layar:` cues for Teleprompter HP + live screen recording
 *    (recommended zoom 115–125% for older business owner prospects).
 */
export function buildMarketeamDemoVideoItem(options?: {
  brandName?: string;
  billingConfig?: SaasBillingConfig;
}): ContentQueueItem {
  const brandName = (options?.brandName || 'Lalu Mahendra').trim() || 'Lalu Mahendra';
  const billing = options?.billingConfig ?? DEFAULT_SAAS_BILLING_CONFIG;
  const starterPrice = formatIdr(billing.plans.starter.monthlyPriceIdr);
  const proPrice = formatIdr(billing.plans.pro.monthlyPriceIdr);
  const agencyPrice = formatIdr(billing.plans.agency.monthlyPriceIdr);
  const nowIso = new Date().toISOString();

  return {
    id: MARKETEAM_DEMO_VIDEO_ID,
    brandName,
    title: 'DEMO [OBEEMOTION · SCREEN RECORD] · Tour Lengkap Fitur MARKETEAM (Mark · Market · Team)',
    agentSource: 'copywriter',
    channel: 'Instagram Reels',
    contentType:
      'Video Demo Produk 9:16 (85 dtk · Dual-Mode: obeeMotion Explainer + Teleprompter Screen Record)',
    mediaType: 'video',
    imageAspectRatio: '9:16',
    videoDurationSec: 85,
    leadCtaKeyword: 'DEMO',
    publishTargets: ['instagram_reels', 'tiktok'],
    instagramCollaborators: ['obeecreatives', 'obeeacademy'],
    status: 'Draft',
    scheduledFor: getWibOffsetYmd(0),
    scheduledTime: '19:30',
    metadataSummary:
      'Dual-Mode: 1-Klik obeeMotion (Teaser Explainer 60–90 dtk) + Teleprompter HP Screen Record (2–3 mnt) · Lengkap semua fitur baru.',
    visualDraft: {
      mode: 'studio',
      theme: 'brand-guideline',
      layoutStyle: 'minimal-frame',
      fontStyle: 'modern-sans',
      single: {
        aspectRatio: '9:16',
        photoStyle: 'magazine-cover',
        badgeText: 'DEMO LENGKAP MARKETEAM',
        headline: 'Demo Lengkap MARKETEAM: Satu Sistem Dari Ide Sampai Auto-Publish',
        subcopy:
          'Your Mark · Your Market · Your Team — riset, 29 layout visual HD, Teleprompter HP, hingga Auto-Publish IG & TikTok 24/7.',
        ctaText: 'Coba Trial 7 Hari · ketik DEMO',
        reelsSafeZone: true,
        bgOverlayTone: 'dark-cinematic',
        bgOverlayOpacity: 56,
        bgTextTone: 'light',
      },
      savedAt: nowIso,
    },
    body: [
      '[SCENE 1 — HOOK MASALAH | 0:00–0:10]',
      'Visual: (Screen Record) Tampilkan desktop penuh 6–8 tab terbuka (Canva, Docs, WA, Spreadsheet, ChatGPT), lalu pindah ke 1 tab bersih MARKETEAM (zoom browser 115–125%).',
      'Teks Layar: Capek pindah 6–8 aplikasi cuma buat 1 konten?',
      'Narasi: Banyak bisnis dan UMKM gagal rutin posting bukan karena kurang ide, tapi karena capek pindah enam sampai delapan aplikasi setiap hari. Kenalkan MARKETEAM, satu ruang kerja pemasaran terpadu dari riset sampai auto-publish.',
      '',
      '[SCENE 2 — MARK: IDENTITAS & VISUAL HD | 0:10–0:25]',
      'Visual: (Screen Record) Buka tab Brand Brain → tunjukkan mode Bisnis/Personal, ekstrak URL/PDF, Brand Character Assets → lalu lompat ke Visual Studio pilih salah satu dari 29 layout Carousel & Story.',
      'Teks Layar: 01 · MARK — Brand Brain & 29 Layout HD',
      'Narasi: Pertama, Mark. Cukup simpan identitas, warna, karakter brand, dan target audiens di Brand Brain — bahkan bisa ditarik otomatis dari website atau PDF. Setiap desain di Studio Visual langsung rapi memakai dua puluh sembilan layout carousel dan story siap tayang.',
      '',
      '[SCENE 3 — MARKET: RISET, CAMPAIGN & TELEPROMPTER | 0:25–0:42]',
      'Visual: (Screen Record) Buka Research Radar (Voice of Customer) → klik Campaign Studio 1-klik → sorot SEO Studio → buka Teleprompter HP + Voiceover AI & B-Roll Director.',
      'Teks Layar: 02 · MARKET — Riset, Strategi & Video Cepat',
      'Narasi: Kedua, Market. Riset suara pembeli dan tren algoritma langsung diubah menjadi paket kampanye satu klik, artikel SEO, hingga naskah video lengkap. Mau rekam? Tinggal baca di Teleprompter dengan remote HP, plus bantuan Voiceover AI dan arahan B-Roll.',
      '',
      '[SCENE 4 — TEAM: ANTREAN, DRIVE & AUTO-PUBLISH 24/7 | 0:42–1:00]',
      'Visual: (Screen Record) Buka Content Queue → sorot tombol AI Auto-Match Google Drive → buka panel Auto-Publish 24/7 (IG + TikTok, QStash + Make.com) → sorot panel Analyst (Closed-Loop KPI & A/B Hook).',
      'Teks Layar: 03 · TEAM — Auto-Publish IG & TikTok 24/7',
      'Narasi: Ketiga, Team. Pasangkan foto produk otomatis dari Google Drive, lalu jadwalkan Auto-Publish dua puluh empat jam ke Instagram dan TikTok tanpa laptop menyala. Setelah tayang, data performa dicatat lewat Closed-Loop KPI agar konten berikutnya makin tajam.',
      '',
      '[SCENE 5 — EKOSISTEM & FITUR AGENSI | 1:00–1:13]',
      'Visual: (Screen Record) Arahkan kursor pelan ke tombol 1-klik KineticFlow, obeeMotion, CutFlow, Micro-Tool → lalu tampilkan centang massal Bulk Auto-Schedule & tombol Laporan PDF Klien di tab Analyst.',
      'Teks Layar: 5 Aplikasi Terhubung · Siap Multi-Klien',
      'Narasi: Satu klik dari antrean, naskah bisa dikirim ke KineticFlow, obeeMotion, CutFlow, hingga obee Business Machine. Untuk agensi multi-klien, tersedia jadwal massal, transfer antar brand, dan laporan PDF klien siap cetak.',
      '',
      '[SCENE 6 — KEUNGGULAN LOKAL & CTA | 1:13–1:28]',
      'Visual: (Screen Record) Tampilkan badge WIB, Guardrail BPOM/Halal, lalu tutup dengan layar Login Google & kartu paket Trial 7 Hari + QR/Link Pitch Deck PDF.',
      'Teks Layar: Lokal Indonesia · Trial Gratis 7 Hari',
      'Narasi: Semua dirancang khusus untuk pasar Indonesia: jam tayang WIB, cek klaim BPOM dan Halal, bahasa natural, dan pembayaran Rupiah. Mulai sekarang dengan trial gratis tujuh hari tanpa kartu kredit.',
      'CTA: Ketik DEMO untuk akses trial gratis tujuh hari dan link Pitch Deck PDF lengkap, atau jadwalkan sesi live demo bersama kami.',
      '',
      '--- CAPTION & CATATAN PRODUKSI ---',
      '🎯 CARA PAKAI DUAL-MODE (PRAKTIK TERBAIK LIVE DEMO):',
      '1. MODE EXPLAINER (obeeMotion, 60–90 dtk): Klik tombol "obeeMotion" pada baris ini. Hanya baris Narasi & CTA bersih (±1.400 karakter) yang otomatis terkirim — tanpa terpotong! Cocok untuk dikirim ke WhatsApp prospek H-1 sebelum Live Demo.',
      '2. MODE SCREEN RECORD (Teleprompter HP, 2–3 mnt): Baca naskah ini sambil rekam layar aplikasi MARKETEAM. Zoom browser ke 115–125%, gerakkan kursor pelan, fokus pada 3 momen "wow": Brand Brain → 29 Layout Carousel → Auto-Publish IG/TikTok 24/7.',
      '',
      '--- RINGKASAN HARGA & LINK RESMI ---',
      `• Trial Gratis: ${TRIAL_DURATION_DAYS} Hari (${TRIAL_CREDIT_LIMIT} Kredit AI, tanpa kartu kredit)`,
      `• Starter: ${starterPrice}/bln | Pro (Populer): ${proPrice}/bln | Agensi: ${agencyPrice}/bln`,
      '• Live App: https://obeemarketeamai.vercel.app',
      '• Pitch Deck PDF (14 Slide · 11 Utama + 3 Lampiran): https://obeemarketeamai.vercel.app/api/download-pitch-deck',
      '',
      '--- CAPTION IG / WA FOLLOW-UP ---',
      'Ini gambaran lengkap isi dapur MARKETEAM dalam 1 menit lebih — mulai dari Brand Brain, 29 layout Carousel/Story HD, Riset Pasar, Teleprompter HP, sampai Auto-Publish IG & TikTok 24/7.',
      '',
      'Coba langsung Trial Gratis 7 hari (tanpa kartu kredit) atau unduh Pitch Deck PDF lengkap:',
      'https://obeemarketeamai.vercel.app/api/download-pitch-deck',
      '',
      '#MARKETEAM #MarketingOperatingSystem #UMKMIndonesia #KontenKonsisten #DigitalMarketingIndonesia',
    ].join('\n'),
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

