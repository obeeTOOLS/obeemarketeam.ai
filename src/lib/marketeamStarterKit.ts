import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

export const MARKETEAM_BRAND_ID = 'brand_marketeam_official';
export const MARKETEAM_STARTER_QUEUE_IDS = [
  'queue_marketeam_pin_01',
  'queue_marketeam_pin_02',
  'queue_marketeam_pin_03',
] as const;

export const MARKETEAM_ECOSYSTEM_VERSION_TAG =
  'SINERGI DISTRIBUSI VIA obeeAcademy & EKOSISTEM PRODUK DIGITAL';
export const MARKETEAM_MASTER_ROADMAP_TAG = 'PETA JALAN AKTIVASI & MONETISASI (90 HARI)';

export const MARKETEAM_MASTER_ROADMAP_SECTION = [
  `${MARKETEAM_MASTER_ROADMAP_TAG}:`,
  '• Hari 1–30 (Aktivasi DNA MARK–MARKET–TEAM & Demo Workflow): Publikasikan 3 Pin Manifesto + serial demo nyata 15 menit dari Brand Brain hingga Carousel 4:5, Pitch Deck 12 Slide & Content Queue di Instagram/Threads.',
  '• Hari 31–60 (Sinergi Show Don\'t Sell obeeAcademy & Lead Magnet): Integrasikan demo live 3–5 menit di sesi kelas obeeAcademy + rilis Lead Magnet Checklist Audit Brand Brain 15 Poin & Playbook A4 untuk menangkap prospek UMKM/agensi.',
  '• Hari 61–90 (Konversi SaaS, Bundling & Produk Digital): Aktivasi paket akses alumni obeeAcademy, bundling Kelas + MARKETEAM, produk digital The Brand Brain Blueprint, serta pembeda proposal workshop B2B (Dinas/CSR/Komunitas).',
  '• Jangka Panjang (Ekosistem Multi-Klien & Katalog obeeTools): Perluas adopsi Mode Tim & Agensi Multi-Klien, integrasi studio obeeMotion/CutFlow, dan cross-sell katalog obeeTools lintas divisi.',
].join('\n');

export const MARKETEAM_ECOSYSTEM_SECTION = [
  `${MARKETEAM_ECOSYSTEM_VERSION_TAG}:`,
  '• Posisi Sinergi: obeeAcademy mengajarkan CARA BERPIKIRNYA (strategi visual, branding, caption & sistem konten), sedangkan MARKETEAM adalah ALAT EKSEKUSINYA agar peserta tidak berhenti di teori setelah kelas selesai.',
  '• Strategi Sesi Mengajar ("Tunjukkan, Jangan Jualan" / Show, Don\'t Sell): (1) Ajarkan kerangka manualnya dulu sampai peserta bisa praktik tanpa aplikasi; (2) Di sesi bedah karya, demo live 3–5 menit memakai bisnis 1 peserta nyata dari Brand Brain sampai lahir draf & visual carousel; (3) Biarkan peserta tertarik sendiri, lalu sediakan akses khusus / harga alumni di materi kelas.',
  '• Konten Media Sosial obeeAcademy: Tampilkan layar MARKETEAM secara natural di konten Bedah Kasus UMKM & Behind-the-Workflow ("Tools yang dipakai praktisi: MARKETEAM"), bukan sebagai iklan terpisah.',
  '• Paket Bundling B2C & Nilai Tambah B2B: Sertakan akses MARKETEAM sebagai paket Kelas + Tools (mis. Sistem Konten 30 Hari) untuk B2C, dan jadikan pembeda proposal Workshop B2B (Dinas/CSR/Komunitas/Kampus) agar UMKM binaan punya alat kerja nyata pasca pelatihan.',
  '• Aturan Ekosistem Produk Digital (@marketeam vs Katalog obeeTools): Feed utama @marketeam tetap tajam sebagai spesialis MARK · MARKET · TEAM (boleh mempromosikan produk digital pendamping marketing/agensi seperti Project Tracker tim konten, Spreadsheet KPI & SOP Brief sebagai pintu masuk). Sementara puluhan–ratusan tools lintas divisi (seperti HRD, rekrutmen, operasional) dipasarkan lewat jalur katalog induk/cross-sell di Link Bio, Story, atau Bundle Sistem Bisnis Lengkap agar positioning tidak menjadi campur aduk.',
].join('\n');

export const MARKETEAM_VISUAL_GUIDELINES = [
  'Palet resmi MARKETEAM: Deep Navy #162A47 (struktur, kredibilitas & fondasi sistem), Warm Canvas Cream #FAF6F0 (ruang napas bersih & editorial), Signature Orange #E87D1E (sorotan aksi, highlight & CTA), serta Growth Teal #1A7A62 (validasi progres, metrik & kolaborasi tim).',
  'ATURAN PORSI WARNA (60 / 25 / 15): 60% Warm Canvas Cream #FAF6F0 atau Deep Navy #162A47 sebagai bidang utama yang lapang, 25% warna kontras pasangan untuk tipografi & struktur kartu, dan maksimal 15% Signature Orange #E87D1E / Growth Teal #1A7A62 untuk penanda DNA (MARK · MARKET · TEAM), angka penting, dan tombol CTA.',
  'GAYA VISUAL & DOKUMENTASI: Tampilkan screenshot nyata alur kerja aplikasi, perbandingan Before vs After strategi/konten, diagram 3 langkah (Mark → Market → Team), dan suasana kerja tim/kreator yang natural. Hindari visual robot futuristik, efek neon berlebihan, atau foto stok korporat kaku.',
  'Tipografi: Modern Sans tegas (Plus Jakarta Sans / Public Sans) dengan hierarki headline besar & ringkas, dipadukan label monospace untuk nomor langkah, tag DNA, dan metrik. Gunakan monogram resmi MARKETEAM dan watermark "@marketeam · Mark · Market · Team".',
].join(' ');

let cachedMarketeamLogoDataUrl: string | undefined;

/**
 * Generates a crisp 512x512 transparent-corner PNG monogram badge for MARKETEAM
 * built around the 3 DNA pillars (MARK · MARKET · TEAM) using official palette
 * tokens (#162A47, #FAF6F0, #E87D1E, #1A7A62). Works across HTML5 Canvas posters,
 * Brand Brain UI, PPTX, and PDF exports while staying well under Firestore limits.
 */
export function generateMarketeamLogoDataUrl(): string | undefined {
  if (cachedMarketeamLogoDataUrl) return cachedMarketeamLogoDataUrl;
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

    // Outer squircle badge — Deep Navy (#162A47) with Warm Cream rim
    drawRoundedRect(16, 16, 480, 480, 108);
    ctx.fillStyle = '#162A47';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#FAF6F0';
    ctx.stroke();

    // Subtle inner frame
    drawRoundedRect(38, 38, 436, 436, 88);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(250, 246, 240, 0.2)';
    ctx.stroke();

    // Geometric "M" emblem formed by 3 ascending pillars: MARK, MARKET, TEAM
    // Left pillar (MARK — Warm Cream)
    drawRoundedRect(114, 138, 52, 184, 24);
    ctx.fillStyle = '#FAF6F0';
    ctx.fill();

    // Right pillar (TEAM — Warm Cream)
    drawRoundedRect(346, 138, 52, 184, 24);
    ctx.fillStyle = '#FAF6F0';
    ctx.fill();

    // Center V-bridge connecting MARK & TEAM into MARKET
    ctx.beginPath();
    ctx.moveTo(140, 158);
    ctx.lineTo(256, 266);
    ctx.lineTo(372, 158);
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#FAF6F0';
    ctx.stroke();

    // Signature Orange apex spark (MARK — leaving a bold mark)
    ctx.beginPath();
    ctx.arc(140, 114, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#E87D1E';
    ctx.fill();

    // Center Orange upward diamond/node (MARKET — impact & traction)
    ctx.beginPath();
    ctx.arc(256, 174, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#E87D1E';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#162A47';
    ctx.stroke();

    // Growth Teal apex node (TEAM — collaborative momentum)
    ctx.beginPath();
    ctx.arc(372, 114, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#1A7A62';
    ctx.fill();

    // Clean uppercase wordmark footer inside badge
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF6F0';
    ctx.font = '800 44px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.fillText('MARKETEAM', 256, 386);

    ctx.fillStyle = '#E87D1E';
    ctx.font = '700 18px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.fillText('MARK · MARKET · TEAM', 256, 430);

    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.startsWith('data:image/png;base64,') && dataUrl.length < 300_000) {
      cachedMarketeamLogoDataUrl = dataUrl;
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

export function buildMarketeamBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();
  const officialLogo = generateMarketeamLogoDataUrl();

  return {
    id: MARKETEAM_BRAND_ID,
    brandName: 'MARKETEAM',
    brandMode: 'business',
    industryNiche:
      'Marketing Operating System & Ruang Kerja Pemasaran Terpadu (Multi-Brand Workspace · Strategi · Konten · Visual · Kolaborasi Tim)',
    productDetails: [
      'DNA RESMI MARKETEAM — 3 NILAI UTAMA (MARK → MARKET → TEAM):',
      '',
      '1. MARK (Identitas & Jejak Brand):',
      '• Sebelum jualan, bisnis wajib punya tanda yang jelas dan konsisten di kepala audiens.',
      '• Di dalam aplikasi, nilai ini diwujudkan melalui Brand Brain terpusat: menyimpan positioning, karakter suara, palet warna primer/sekunder/aksen, logo, portofolio showcase, hingga knowledge base agar setiap konten tidak melenceng dari jati diri brand.',
      '',
      '2. MARKET (Pasar, Pesan & Dampak Nyata):',
      '• Identitas yang kuat tidak cukup jika tidak relevan dengan kebutuhan pasar.',
      '• Diwujudkan melalui Riset Audiens & Strategi Kampanye, SEO Studio, Copywriting terarah, hingga Carousel & Poster Visual Studio—mengubah nilai brand menjadi konten yang mudah dipahami, dipercaya, dan mendorong prospek.',
      '',
      '3. TEAM (Kolaborasi, Sistem & Konsistensi):',
      '• Pemasaran gagal biasanya bukan karena kurang ide, tetapi karena dikerjakan sendirian tanpa sistem hingga kelelahan (burnout).',
      '• Diwujudkan melalui Content Queue terjadwal, Mode Tim & Asisten Real-Time (Shared Workspace), Production Brief siap cetak, Teleprompter Remote, dan Auto-Publish—hadir layaknya tim marketing lengkap bagi solopreneur sekaligus pusat kendali rapi bagi agensi multi-klien.',
      '',
      '5 PILAR KONTEN RESMI @marketeam:',
      '1) MARK · Bedah Identitas & Fondasi Brand (25%): Positioning, konsistensi warna & suara, serta kesalahan umum brand yang mudah terlupakan.',
      '2) MARKET · Strategi Konten, Riset & Konversi (25%): Cara merumuskan sudut pesan, hook tajam, framework carousel, dan alur konten yang menggerakkan pembeli.',
      '3) TEAM · Sistem Kerja & Anti-Burnout (25%): Alur produksi konten mingguan, delegasi tugas ke asisten, dan menjaga ritme tayang tetap konsisten.',
      '4) BEHIND THE SYSTEM · Demo Workflow MARKETEAM (15%): Cuplikan nyata 15 menit dari Brand Brain → naskah → render carousel 4:5 → antrean tayang.',
      '5) FOUNDER POV & STUDI KASUS PENGGUNA (10%): Cerita nyata UMKM, kreator, dan agensi yang menata ulang sistem pemasarannya.',
      '',
      'TAGLINE & POSISI PUBLIK:',
      '• Tagline Singkat: "Your Mark. Your Market. Your Team."',
      '• Tagline Bahasa Indonesia: "Bangun Identitas. Menangkan Pasar. Kerja Seperti Tim."',
      '• Bio Media Sosial Resmi: "MARKETEAM | Your Mark. Your Market. Your Team. | Ruang kerja pemasaran lengkap untuk UMKM, kreator & agensi | Brand Brain · Strategi · Studio Visual · Content Queue · Mode Tim".',
      '',
      MARKETEAM_ECOSYSTEM_SECTION,
      '',
      MARKETEAM_MASTER_ROADMAP_SECTION,
    ].join('\n'),
    usp: 'Satu ruang kerja pemasaran terpadu yang menyatukan alur MARK → MARKET → TEAM: bangun identitas brand yang konsisten di Brand Brain, ubah menjadi strategi & visual yang relevan bagi pasar, lalu eksekusi rutin bersama sistem & tim dalam satu tempat tanpa pusing pindah-pindah banyak aplikasi.',
    targetAudience: {
      demographics:
        '1) Solopreneur & Pemilik UMKM Bertumbuh (usia 23–45 tahun) yang ingin pemasaran bisnisnya rapi dan konsisten walau belum punya divisi marketing besar. 2) Alumni & Peserta Kelas/Workshop obeeAcademy (B2C maupun binaan B2B Dinas/CSR/Komunitas) yang sudah paham strategi marketing dan butuh alat praktik harian. 3) Social Media Strategist, Content Creator & Agensi Kreatif yang mengelola 2 hingga 15+ brand klien secara bersamaan bersama asisten atau tim kecil.',
      psychographics:
        'Lelah menghadapi konten yang selalu mandek di tengah jalan, file strategi yang tercecer di banyak aplikasi, dan hasil tulisan generik yang tidak sesuai karakter brand. Mencari sistem kerja yang jernih, cepat dieksekusi, menjaga kualitas visual, dan siap bertumbuh saat tim mulai bertambah.',
      corePainPoints: [
        'Identitas brand sering berubah-ubah di tiap postingan (warna, gaya bahasa, dan pesan tidak konsisten) sehingga audiens sulit mengingat bisnisnya (lemah di MARK)',
        'Sudah rajin posting tapi konten tidak nyambung dengan masalah pembeli, sepi interaksi, dan tidak menghasilkan prospek nyata (lemah di MARKET)',
        'Produksi konten terasa berat dan sering bolong karena semua dikerjakan sendiri secara acak tanpa antrean kerja dan sistem kolaborasi (lemah di TEAM)',
        'Sudah ikut kelas/workshop marketing dan paham teorinya, tetapi bingung dan kelelahan saat harus mempraktikkannya rutin setiap minggu sepulang dari kelas',
        'Brief, ide, caption, jadwal tayang, dan aset visual klien tercecer di chat WA, catatan HP, dan dokumen terpisah serta sulit didelegasikan ke asisten',
      ],
    },
    toneOfVoice: {
      style:
        'Partner strategis yang jernih, modern, terstruktur, dan membumi — berfokus pada kejelasan sistem kerja dan hasil nyata, tanpa jargon teknologi berlebihan atau nada jualan yang memaksa',
      doUse: [
        'Alur berpikir terstruktur berbasis 3 DNA: MARK (identitas), MARKET (pasar), dan TEAM (sistem & kolaborasi)',
        'Bahasa manfaat yang langsung dirasakan pemilik bisnis dan tim konten sehari-hari',
        'Kontras jelas antara kerja marketing yang acak/melelahkan vs kerja bersistem dalam satu ruang kerja',
        'CTA ringan dan mengundang dialog atau aksi langsung (simpan checklist, komen kata kunci, atau coba alur kerjanya)',
      ],
      avoidWords: [
        'AI ajaib serba otomatis',
        'Auto viral dalam semalam',
        'Gantikan tim manusia 100%',
        'Konten instan tanpa mikir',
        'Jargon teknis robotik yang kaku',
      ],
    },
    competitors: [
      'Alat Desain Template Terpisah Tanpa Memori Strategi Brand',
      'Spreadsheet & Catatan Kalender Konten Manual yang Tercecer',
      'Generator Teks Generik Tanpa Brand Brain & Alur Kolaborasi Tim',
    ],
    defaultLanguage: 'id',
    visualIdentity: {
      primaryColor: '#162A47',
      secondaryColor: '#FAF6F0',
      accentColor: '#E87D1E',
      textColor: '#162A47',
      fontStyle: 'modern-sans',
      layoutStyle: 'bold-split',
      logoDataUrl: officialLogo,
      watermarkHandle: '@marketeam · Mark · Market · Team',
    },
    showcaseProjects: [
      {
        id: 'proj_marketeam_dna_mark',
        projectName: 'DNA 1 · MARK — Brand Brain & Visual Identity Engine',
        clientOrContext: 'Fondasi Identitas · Multi-Brand Memory · Warna Primer, Sekunder & Aksen',
        visualHook:
          'Menyimpan DNA lengkap setiap brand—posisi pasar, gaya bahasa, palet warna resmi, logo, hingga dokumen referensi—agar setiap konten langsung selaras dengan karakter merek.',
      },
      {
        id: 'proj_marketeam_dna_market',
        projectName: 'DNA 2 · MARKET — Campaign Strategist, SEO & Visual Studio',
        clientOrContext: 'Riset Pasar · Copywriting Terarah · Render Carousel & Poster 4:5',
        visualHook:
          'Mengubah pemahaman audiens menjadi rencana kampanye, naskah siap pakai, dan desain carousel/poster yang rapi serta tajam untuk memenangkan perhatian pasar.',
      },
      {
        id: 'proj_marketeam_dna_team',
        projectName: 'DNA 3 · TEAM — Content Queue, Shared Workspace & Auto-Publish',
        clientOrContext: 'Kalender Produksi · Kolaborasi Asisten Real-Time · Teleprompter & Webhook',
        visualHook:
          'Menjaga ritme eksekusi tetap konsisten lewat antrean konten per klien, akses tim/asisten aman tanpa berbagi password, production brief, hingga penjadwalan tayang otomatis.',
      },
      {
        id: 'proj_marketeam_obeeacademy_synergy',
        projectName: 'Sinergi Ekosistem · obeeAcademy × MARKETEAM (Alat Praktik Kelas & Workshop)',
        clientOrContext: 'Show, Don\'t Sell Live Demo · Paket Alumni B2C · Nilai Tambah Proposal B2B',
        visualHook:
          'obeeAcademy mengajarkan cara berpikirnya di kelas, sementara MARKETEAM hadir lewat demo live bedah karya peserta sebagai alat eksekusi harian pasca pelatihan dan pembeda proposal B2B.',
      },
    ],
    knowledgeDocs: [
      {
        id: 'doc_marketeam_official_brandbook',
        fileName: 'Brandbook Resmi MARKETEAM — DNA Mark Market Team.md',
        docTitle: 'Kerangka Brand Brain Resmi MARKETEAM (DNA: MARK · MARKET · TEAM)',
        category: 'brandbook',
        uploadedAt: nowIso,
        brandStoryAndOverview:
          'MARKETEAM lahir dari kenyataan di lapangan: banyak pemilik usaha dan tim kreatif kalah konsisten bukan karena produknya buruk, melainkan karena pemasaran masih dikerjakan secara terpisah-pisah tanpa sistem. Dari nama MARKETEAM tumbuh 3 DNA utama yang saling terhubung: MARK (membangun identitas dan jejak brand yang jelas), MARKET (menghadirkan pesan dan strategi yang menyentuh pasar), dan TEAM (mengeksekusi secara konsisten dengan sistem kerja layaknya tim marketing lengkap). Di dalam ekosistemnya, MARKETEAM bersinergi erat dengan obeeAcademy: obeeAcademy mengajarkan cara berpikirnya, sementara MARKETEAM menjadi alat eksekusi praktiknya.',
        brandValues: [
          'MARK — Identitas & Jejak: Setiap brand berhak tampil berkarakter, konsisten, dan mudah dikenali sebelum bersaing di pasar.',
          'MARKET — Pasar & Dampak: Konten dibuat bukan sekadar meramaikan lini masa, tetapi menjawab kebutuhan audiens dan menggerakkan pertumbuhan bisnis.',
          'TEAM — Kolaborasi & Konsistensi: Pemasaran adalah kerja sistem jangka panjang—memudahkan solopreneur bekerja seperti satu tim utuh, dan memudahkan agensi berkolaborasi rapi bersama asisten.',
        ],
        taglines: [
          'Your Mark. Your Market. Your Team.',
          'Bangun Identitas. Menangkan Pasar. Kerja Seperti Tim.',
          'Satu Sistem, Kerja Seperti Tim Marketing.',
        ],
        keyProductsOrServices: [
          'MARK · Brand Brain Multi-Klien, Knowledge Base & Ekspor Company Profile Deck (12 Slide)',
          'MARKET · Campaign Strategist, Riset & SEO Studio, Copywriting serta Carousel/Poster Visual Studio',
          'TEAM · Content Queue Terjadwal, Mode Tim & Asisten Real-Time, Teleprompter Remote & Auto-Publish Webhook',
          'SINERGI obeeAcademy × MARKETEAM · Demo Praktik Live di Sesi Mengajar ("Show, Don\'t Sell"), Bundling Kelas + Tools B2C, Akses Alumni & Nilai Tambah Proposal Workshop B2B',
          'EKOSISTEM PRODUK DIGITAL · Toolkit Pendamping Marketing/Agensi di jalur depan + Cross-Sell Katalog obeeTools lintas divisi (HRD, Project Tracker, Operasional) di jalur belakang',
        ],
        visualAndPhotoGuidelines: MARKETEAM_VISUAL_GUIDELINES,
        keyFactsAndProofPoints: [
          'Dibangun di atas alur kerja marketing 3 tahap yang logis: MARK (Fondasi) → MARKET (Strategi & Konten) → TEAM (Eksekusi & Kolaborasi)',
          'Mendukung pengelolaan banyak brand sekaligus dengan isolasi identitas warna, gaya bahasa, dan filter Content Queue yang sinkron',
          'Memiliki Mode Tim & Undangan Asisten Real-Time sehingga pemilik usaha bisa mendelegasikan produksi konten dengan standar yang terjaga',
          `${MARKETEAM_ECOSYSTEM_VERSION_TAG}: Dipromosikan secara natural lewat demo live 3–5 menit di sesi mengajar obeeAcademy (Show, Don't Sell), bundling kelas B2C, dan nilai tambah dampak pasca-pelatihan untuk proposal B2B`,
          'Menjaga feed @marketeam tetap spesialis di marketing & tim konten sambil membuka jalur cross-sell katalog produk digital lintas divisi (obeeTools) lewat link bio, Story & paket bundel',
        ],
      },
    ],
    updatedAt: nowIso,
  };
}

/**
 * Checks whether an existing MARKETEAM BrandBrain needs the obeeAcademy
 * distribution & digital product ecosystem synergy update.
 */
export function needsMarketeamEcosystemUpgrade(brand: BrandBrain | undefined): boolean {
  if (!brand || brand.id !== MARKETEAM_BRAND_ID) return false;
  const hasProductSection = (brand.productDetails || '').includes(
    MARKETEAM_ECOSYSTEM_VERSION_TAG
  );
  const hasRoadmapSection = (brand.productDetails || '').includes(
    MARKETEAM_MASTER_ROADMAP_TAG
  );
  const hasKnowledgeProof = Boolean(
    brand.knowledgeDocs?.some((d) =>
      (d.keyFactsAndProofPoints || []).some((fact) =>
        fact.includes(MARKETEAM_ECOSYSTEM_VERSION_TAG)
      )
    )
  );
  return !hasProductSection || !hasRoadmapSection || !hasKnowledgeProof;
}

/**
 * Safely appends the obeeAcademy promotion synergy & digital product ecosystem
 * strategy + 90-day Master Brand Brain roadmap to an existing MARKETEAM BrandBrain
 * without overwriting custom user edits or custom logos.
 */
export function applyMarketeamEcosystemUpgrade(existing: BrandBrain): BrandBrain {
  const nowIso = new Date().toISOString();
  const fresh = buildMarketeamBrandBrain();

  let nextProductDetails = existing.productDetails?.trim() || '';
  if (!nextProductDetails.includes(MARKETEAM_ECOSYSTEM_VERSION_TAG)) {
    nextProductDetails = [nextProductDetails, '', MARKETEAM_ECOSYSTEM_SECTION]
      .filter((part, idx) => idx === 1 || Boolean(part))
      .join('\n');
  }
  if (!nextProductDetails.includes(MARKETEAM_MASTER_ROADMAP_TAG)) {
    nextProductDetails = [nextProductDetails, '', MARKETEAM_MASTER_ROADMAP_SECTION]
      .filter((part, idx) => idx === 1 || Boolean(part))
      .join('\n');
  }

  const existingShowcases = existing.showcaseProjects ?? [];
  const hasSynergyShowcase = existingShowcases.some(
    (p) => p.id === 'proj_marketeam_obeeacademy_synergy'
  );
  const synergyShowcase = fresh.showcaseProjects?.find(
    (p) => p.id === 'proj_marketeam_obeeacademy_synergy'
  );
  const nextShowcases =
    !hasSynergyShowcase && synergyShowcase
      ? [...existingShowcases, synergyShowcase]
      : existingShowcases;

  const freshDoc = fresh.knowledgeDocs?.[0];
  const existingDocs = existing.knowledgeDocs ?? [];
  const nextDocs =
    existingDocs.length > 0 && freshDoc
      ? existingDocs.map((doc, idx) => {
          if (idx !== 0) return doc;
          const existingServices = doc.keyProductsOrServices ?? [];
          const addedServices = freshDoc.keyProductsOrServices.filter(
            (s) => !existingServices.includes(s)
          );
          const existingFacts = doc.keyFactsAndProofPoints ?? [];
          const addedFacts = freshDoc.keyFactsAndProofPoints.filter(
            (f) => !existingFacts.includes(f)
          );
          return {
            ...doc,
            keyProductsOrServices: [...existingServices, ...addedServices],
            keyFactsAndProofPoints: [...existingFacts, ...addedFacts],
          };
        })
      : fresh.knowledgeDocs;

  return {
    ...existing,
    productDetails: nextProductDetails,
    showcaseProjects: nextShowcases,
    knowledgeDocs: nextDocs,
    updatedAt: nowIso,
  };
}

export function buildMarketeamStarterCarousels(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: MARKETEAM_STARTER_QUEUE_IDS[0],
      brandName: 'MARKETEAM',
      title: 'PIN #1 · Kenalan dengan MARKETEAM: 3 DNA di Balik Nama Kami (MARK · MARKET · TEAM)',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 6 Slide)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '19:30',
      leadCtaKeyword: 'MARKETEAM',
      metadataSummary:
        'Pin Profil #1 · Manifesto Resmi · Memperkenalkan filosofi 3 DNA MARKETEAM (MARK → MARKET → TEAM)',
      body: [
        '[HOOK] Pemasaran yang berhasil tidak pernah lahir dari sekadar rajin posting. Ia lahir dari 3 fondasi yang berjalan berurutan.',
        '',
        'SLIDE 1 (COVER): Your Mark. Your Market. Your Team. Kenalan dengan 3 DNA utama di balik MARKETEAM.',
        '',
        'SLIDE 2 (DNA 1 · MARK): Sebelum jualan, brand harus meninggalkan jejak. Identitas, positioning, warna, dan gaya bahasa yang konsisten membuat audiens langsung mengenali tokomu dalam hitungan detik.',
        '',
        'SLIDE 3 (DNA 2 · MARKET): Identitas yang bagus tidak cukup jika tidak relevan dengan pasar. Pesan, strategi konten, dan visual harus menjawab masalah nyata pembeli agar mendorong kepercayaan serta transaksi.',
        '',
        'SLIDE 4 (DNA 3 · TEAM): Pemasaran sering berhenti di tengah jalan karena dikerjakan sendirian secara acak. Dibutuhkan sistem kerja dan ruang kolaborasi agar produksi konten tetap jalan rapi tanpa kelelahan.',
        '',
        'SLIDE 5 (SATU ALUR TERPADU): Itulah kenapa MARKETEAM menyatukan ketiganya dalam satu ruang kerja: Brand Brain untuk MARK, Strategi & Visual Studio untuk MARKET, serta Content Queue & Mode Tim untuk TEAM.',
        '',
        'SLIDE 6 (CTA): Dari tiga fondasi tadi—MARK, MARKET, atau TEAM—bagian mana yang paling sering jadi PR besar di bisnismu sekarang? Tulis di kolom komentar ya!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 memakai palet resmi MARKETEAM (60% Warm Canvas Cream #FAF6F0 dan Deep Navy #162A47 bergantian, aksen Signature Orange #E87D1E dan Growth Teal #1A7A62 untuk penanda 3 DNA). Slide 1 tampilkan monogram resmi MARKETEAM secara bersih dan tegas.',
        'HASHTAGS: #MARKETEAM #YourMarkYourMarketYourTeam #SistemMarketing #BrandStrategy #KontenBisnis #UMKMNaikKelas',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: MARKETEAM_STARTER_QUEUE_IDS[1],
      brandName: 'MARKETEAM',
      title: 'PIN #2 · 3 Penyebab Konten Bisnis Sering Mandek di Tengah Jalan (Dan Cara Merapikannya)',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 5 Slide)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(3),
      scheduledTime: '19:30',
      leadCtaKeyword: 'SISTEM',
      metadataSummary:
        'Pin Profil #2 · Pilar Edukasi Masalah & Solusi · Memetakan kebocoran MARK, MARKET, dan TEAM dalam pemasaran harian',
      body: [
        '[HOOK] Semangat bikin konten cuma bertahan dua minggu, lalu akun kembali sepi? Biasanya salah satu dari 3 titik ini sedang bocor.',
        '',
        'SLIDE 1 (COVER): Kenapa konten bisnis sering mandek di tengah jalan? Cek 3 titik kebocoran ini sebelum mulai menyalahkan algoritma.',
        '',
        'SLIDE 2 (BOCOR #1 · TIDAK PUNYA MARK): Setiap kali mau bikin konten, kamu selalu bingung menentukan sudut bicara dan warna visual. Akhirnya feed terlihat campur aduk dan audiens sulit mengingat keunikan brand-mu.',
        '',
        'SLIDE 3 (BOCOR #2 · ASAL POSTING TANPA BACA MARKET): Konten dibuat sekadar mengisi jadwal kosong tanpa memahami pertanyaan dan keberatan pembeli. Tayangnya rajin, tapi interaksi sepi dan chat tidak bertambah.',
        '',
        'SLIDE 4 (BOCOR #3 · KERJA TANPA SISTEM TEAM): Ide tersimpan di kepala, brief di chat WA, dan desain di folder terpisah. Begitu operasional bisnis sedang ramai, pemasaran langsung terhenti karena semua bergantung pada satu orang.',
        '',
        'SLIDE 5 (CTA): Rapikan urutannya mulai hari ini: kunci identitas di MARK, arahkan pesan ke MARKET, lalu jalankan ritmenya bersama sistem TEAM. Simpan postingan ini buat bahan evaluasi mingguan, atau komen "SISTEM" untuk lihat alur kerja lengkapnya.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 gaya Editorial Terstruktur. Gunakan kontras Deep Navy #162A47 dan Warm Canvas Cream #FAF6F0 dengan nomor langkah tegas warna Signature Orange #E87D1E agar mudah dibaca cepat di layar HP dan layak di-Save.',
        'HASHTAGS: #MARKETEAM #StrategiKonten #SistemKonten #MarketingUMKM #ContentWorkflow #AntiBurnout',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: MARKETEAM_STARTER_QUEUE_IDS[2],
      brandName: 'MARKETEAM',
      title: 'PIN #3 · Intip Alur Kerja 15 Menit di MARKETEAM: Dari Fondasi Brand Sampai Siap Tayang',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5 · 5 Slide)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(5),
      scheduledTime: '19:30',
      leadCtaKeyword: 'COBA',
      metadataSummary:
        'Pin Profil #3 · Demo Alur Kerja Produk · Menunjukkan bagaimana MARKETEAM mempersingkat produksi konten harian secara nyata',
      body: [
        '[HOOK] Pindah-pindah 5 aplikasi cuma untuk membuat 1 konten itu melelahkan. Begini cara merangkumnya dalam satu alur rapi.',
        '',
        'SLIDE 1 (COVER): Dari ide mentah sampai siap tayang dalam satu ruang kerja. Intip alur kerja 15 menit di MARKETEAM.',
        '',
        'SLIDE 2 (LANGKAH 1 · KUNCI MARK DI BRAND BRAIN): Simpan sekali saja positioning, gaya bahasa, palet warna primer-sekunder-aksen, dan logo brand. Semua konten berikutnya otomatis mengikuti standar identitas yang sama.',
        '',
        'SLIDE 3 (LANGKAH 2 · BIDIK MARKET LEWAT STRATEGI & STUDIO VISUAL): Susun kampanye dan naskah yang menyasar masalah audiens, lalu ubah langsung menjadi slide carousel 4:5 yang rapi dengan warna resmi brand-mu.',
        '',
        'SLIDE 4 (LANGKAH 3 · EKSEKUSI BERSAMA TEAM DI CONTENT QUEUE): Susun jadwal tayang per klien, bagikan akses ke asisten lewat Mode Tim tanpa berbagi password, dan pantau status dari Draft sampai Tayang di satu layar.',
        '',
        'SLIDE 5 (CTA): Bangun Identitas. Menangkan Pasar. Kerja Seperti Tim. Mau lihat demo langsung atau mulai merapikan sistem pemasaran brand-mu? Komen "COBA" atau cek link di bio!',
        '',
        'VISUAL DIRECTION: Rasio 4:5 dengan cuplikan antarmuka asli MARKETEAM di Slide 2–4. Padukan kartu Warm Canvas Cream #FAF6F0 dengan bingkai Deep Navy #162A47 dan badge langkah Signature Orange #E87D1E + Growth Teal #1A7A62.',
        'HASHTAGS: #MARKETEAM #MarketingWorkspace #ContentQueue #BrandBrain #CarouselStudio #KerjaSepertiTim',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
