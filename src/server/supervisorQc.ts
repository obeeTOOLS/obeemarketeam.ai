import { GoogleGenAI } from '@google/genai';
import {
  BRAND_BRAIN_PRESETS,
  type BrandBrain,
  type OutputLanguage,
} from '../shared/marketingTypes.ts';

export type SupervisorSourceApp =
  | 'obee-business-machine'
  | 'cutflow'
  | 'obeemotion'
  | 'kinetikflow'
  | 'kineticflow'
  | 'other';

export type SupervisorOutputType =
  | 'digital-product'
  | 'product-draft'
  | 'sales-page'
  | 'meta-ads'
  | 'social-content'
  | 'video-script'
  | 'motion-storyboard'
  | 'other';

export type SupervisorVerdict = 'LOLOS' | 'PERLU_REVISI' | 'DITOLAK';

export interface SupervisorBrandSnapshotInput {
  id?: string;
  brandName: string;
  industryNiche?: string;
  productDetails?: string;
  usp?: string;
  targetAudience?: {
    demographics?: string;
    psychographics?: string;
    corePainPoints?: string[];
  };
  toneOfVoice?: {
    style?: string;
    doUse?: string[];
    avoidWords?: string[];
  };
  visualIdentity?: {
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    watermarkHandle?: string;
  };
}

export interface SupervisorContentItemInput {
  title?: string;
  channel?: string;
  contentType?: string;
  angle?: string;
  hook?: string;
  headline?: string;
  body?: string;
  cta?: string;
}

export interface SupervisorPayloadInput {
  title?: string;
  format?: string;
  promoPrice?: string;
  normalPrice?: string;
  checkoutUrl?: string;
  usp?: string;
  headline?: string;
  subheadline?: string;
  summary?: string;
  body?: string;
  hook?: string;
  cta?: string;
  items?: SupervisorContentItemInput[];
}

export interface SupervisorQcRequest {
  sourceApp: SupervisorSourceApp;
  outputType: SupervisorOutputType;
  brandId?: string;
  brandName?: string;
  brandSnapshot?: SupervisorBrandSnapshotInput;
  payload: SupervisorPayloadInput;
  mode: 'full' | 'rules-only';
  language: OutputLanguage;
}

export interface SupervisorFinding {
  severity: 'critical' | 'warning' | 'info';
  source: 'layer1-rules' | 'layer2-ai';
  category: string;
  issue: string;
  suggestion: string;
  location?: string;
}

export interface SupervisorRewriteSuggestion {
  field: string;
  beforeSnippet: string;
  afterSnippet: string;
  reason: string;
}

export interface SupervisorQcResult {
  verdict: SupervisorVerdict;
  overallScore: number;
  readyForMarketeamQueue: boolean;
  checkedAt: string;
  sourceApp: SupervisorSourceApp;
  outputType: SupervisorOutputType;
  modeUsed: 'full' | 'rules-only';
  modelUsed: string | null;
  brandChecked: {
    brandName: string;
    source: 'caller-snapshot' | 'marketeam-registry' | 'merged';
  };
  scores: {
    layer1Rules: number;
    brandAlignment: number;
    audienceRelevance: number;
    toneAndGuardrails: number;
    offerAndConversionClarity: number;
    readinessToPublish: number;
  };
  executiveSummary: string;
  strengths: string[];
  findings: SupervisorFinding[];
  rewrittenSuggestions: SupervisorRewriteSuggestion[];
}

interface NormalizedSupervisorBrand {
  brandName: string;
  industryNiche: string;
  productDetails: string;
  usp: string;
  demographics: string;
  psychographics: string;
  corePainPoints: string[];
  toneStyle: string;
  doUse: string[];
  avoidWords: string[];
  paletteHexes: string[];
  watermarkHandle: string;
  source: 'caller-snapshot' | 'marketeam-registry' | 'merged';
}

// Lightweight server-safe registry for official MARKETEAM brands
// (never imports client asset files like .jpg/.png so serverless Node stays fast & safe)
const OFFICIAL_SERVER_BRAND_REGISTRY: Array<SupervisorBrandSnapshotInput & { id: string }> = [
  ...BRAND_BRAIN_PRESETS.map((b: BrandBrain) => ({
    id: b.id,
    brandName: b.brandName,
    industryNiche: b.industryNiche,
    productDetails: b.productDetails,
    usp: b.usp,
    targetAudience: b.targetAudience,
    toneOfVoice: b.toneOfVoice,
    visualIdentity: b.visualIdentity,
  })),
  {
    id: 'brand_kaidah_kerja',
    brandName: 'Kaidah Kerja',
    industryNiche: 'Workplace Media / Career & Professional Lifestyle (@kaidahkerja)',
    usp: 'Media editorial digital faceless yang membedah realitas dunia kerja, karier, produktivitas, dan dinamika kantor lewat "Dua Kacamata" (Karyawan & Manajemen) secara objektif, empatik, dan praktis — Relate + Insight + Solution tanpa motivasi klise.',
    targetAudience: {
      demographics:
        'Beachhead Hari 1–60: Karyawan berpengalaman 2–7 tahun di Indonesia (usia 24–36 tahun, Staf Senior -> Calon Supervisor / Team Leader baru).',
      psychographics:
        'Jenuh dengan motivasi kerja klise dan curhatan satu sisi; mencari sistem kerja rapi dan perspektif manajemen yang jujur.',
      corePainPoints: [
        'Atasan sulit diajak komunikasi, mikromanajemen, atau konflik berulang dengan rekan kerja',
        'Beban pekerjaan berlebihan (karyawan rajin justru makin sering diberi tambahan tugas)',
        'Gaji terasa tidak sebanding dengan tanggung jawab dan bingung menyiapkan argumen kenaikan gaji',
        'Karier terasa mandek atau kesulitan transisi menjadi Team Leader / Supervisor',
      ],
    },
    toneOfVoice: {
      style:
        'Bahasa Indonesia natural, komunikatif, profesional tanpa kaku, cerdas tanpa sok pintar; objektif dengan Dua Kacamata (Karyawan & Manajemen).',
      doUse: [
        'Formula Relate + Insight + Solution',
        'Perspektif seimbang Karyawan & Manajemen (Dua Kacamata)',
        'Langkah kerja praktis 5 menit yang realistis',
      ],
      avoidWords: [
        'Kerja keras tidak akan mengkhianati hasil',
        'Yang penting bersyukur dulu',
        'Semangat terus pejuang rupiah',
        'Semua bos pasti toxic',
        'Semua HRD jahat',
        'Semua karyawan Gen Z malas',
      ],
    },
    visualIdentity: {
      primaryColor: '#172B45',
      secondaryColor: '#F5F4F0',
      accentColor: '#F19A38',
      watermarkHandle: '@kaidahkerja',
    },
  },
  {
    id: 'brand_bukti_indonesia',
    brandName: 'Bukti Indonesia',
    industryNiche: 'Media Editorial Digital & Arsip Terverifikasi Kekayaan Nusantara (@buktiindonesia)',
    usp: 'Media editorial digital yang mendokumentasikan, memverifikasi, dan menceritakan kekayaan Indonesia melalui visual, data, sejarah, dan manusia di baliknya ("Show, Don\'t Just Tell").',
    targetAudience: {
      demographics:
        'Urban Curious Readers usia 22–40 tahun, pencinta sejarah/dokumenter, serta institusi budaya, museum, Pemda/BUMN, dan eco-resort.',
      psychographics:
        'Menghargai slow journalism, verifikasi sumber primer (BRIN/ANRI/KITLV/BPS), dan kredit fotografer yang adil.',
      corePainPoints: [
        'Akun wisata terasa seperti brosur tanpa data dan sejarah',
        'Akun fun-fact menyalin klaim tanpa sumber primer terverifikasi',
        'Sulit mencari referensi budaya Nusantara yang memiliki koordinat dan sumber kredibel',
      ],
    },
    toneOfVoice: {
      style:
        'Hangat, berwibawa, jernih, dan berbasis verifikasi lapangan seperti redaksi dokumenter modern — bukan brosur dinas dan bukan berita sensasional.',
      doUse: [
        'Tagline "Buka Mata! Ini Indonesia."',
        'Format footer wajib: Koordinat/Lokasi · Sumber · Kredit Foto',
        'Rujukan sumber primer yang dapat dilacak',
      ],
      avoidWords: [
        'MENCUNGKAP FAKTA',
        'Bikin merinding!',
        'Viral! Wajib tahu sebelum dihapus!',
        'Auto bangga jadi orang Indonesia!',
        'Surga tersembunyi',
      ],
    },
    visualIdentity: {
      primaryColor: '#1F4E3D',
      secondaryColor: '#16362A',
      accentColor: '#C1633B',
      watermarkHandle: '@buktiindonesia',
    },
  },
  {
    id: 'brand_marketeam_official',
    brandName: 'MARKETEAM',
    industryNiche: 'Marketing Operating System & Ruang Kerja Pemasaran Terpadu (MARK · MARKET · TEAM)',
    usp: 'Satu ruang kerja pemasaran terpadu yang menyatukan alur MARK -> MARKET -> TEAM: bangun identitas di Brand Brain, ubah jadi strategi & visual yang relevan bagi pasar, lalu eksekusi rutin bersama tim dalam satu tempat.',
    targetAudience: {
      demographics:
        'Solopreneur & UMKM bertumbuh usia 23–45 tahun, alumni obeeAcademy, serta Social Media Strategist & agensi kecil (2–15+ klien).',
      psychographics:
        'Lelah konten mandek, file strategi tercecer, dan hasil AI generik yang tidak sesuai karakter brand.',
      corePainPoints: [
        'Identitas brand berubah-ubah tiap postingan (lemah di MARK)',
        'Rajin posting tapi sepi interaksi dan tidak menghasilkan prospek (lemah di MARKET)',
        'Kelelahan produksi konten sendiri tanpa antrean kerja dan kolaborasi tim (lemah di TEAM)',
        'Brief, ide, dan aset visual klien tercecer di banyak chat & dokumen',
      ],
    },
    toneOfVoice: {
      style:
        'Partner strategis yang jernih, modern, terstruktur, dan membumi — fokus pada kejelasan sistem kerja tanpa jargon teknologi berlebihan.',
      doUse: [
        'Alur 3 DNA: MARK, MARKET, TEAM',
        'Kontras jelas kerja acak vs kerja bersistem',
        'CTA ringan dan mengundang aksi nyata',
      ],
      avoidWords: [
        'AI ajaib serba otomatis',
        'Auto viral dalam semalam',
        'Gantikan tim manusia 100%',
        'Konten instan tanpa mikir',
      ],
    },
    visualIdentity: {
      primaryColor: '#162A47',
      secondaryColor: '#FAF6F0',
      accentColor: '#E87D1E',
      watermarkHandle: '@marketeam',
    },
  },
  {
    id: 'brand_obee_academy',
    brandName: 'obeeAcademy',
    industryNiche: 'Akademi & Pelatihan Praktis Branding, Visual, AI & Sistem Konten (B2C & B2B)',
    usp: 'Pelatihan praktis berbasis proyek nyata yang membuat peserta pulang membawa aset kerja jadi — bukan sekadar teori webinar.',
    targetAudience: {
      demographics:
        'UMKM, kreator, pekerja kreatif (B2C) serta Dinas, CSR, Kampus, dan Komunitas Bisnis (B2B).',
      psychographics:
        'Ingin belajar cara berpikir strategis yang langsung bisa dipraktikkan besok pagi.',
      corePainPoints: [
        'Sering ikut kelas/webinar panjang tapi tetap bingung praktik saat kembali ke bisnis',
        'Instansi butuh kurikulum terukur yang meninggalkan alat kerja pasca pelatihan',
      ],
    },
    toneOfVoice: {
      style: 'Praktis, hangat, suportif, membumi, dan berbasis bedah kasus nyata.',
      doUse: ['Studi kasus nyata peserta', 'Langkah praktik langsung', 'Bahasa non-teknis yang ramah'],
      avoidWords: ['Cepat kaya instan', 'Tanpa usaha sama sekali', '100% pasti viral'],
    },
    visualIdentity: {
      primaryColor: '#1F3A5F',
      secondaryColor: '#FFF7EC',
      accentColor: '#F28C28',
      watermarkHandle: '@obeeacademy',
    },
  },
];

const GLOBAL_SPAM_PATTERNS: Array<{ pattern: RegExp; label: string; suggestion: string }> = [
  {
    pattern: /\b(100%\s*pasti\s*(laku|laris|cuan|viral|berhasil)|dijamin\s*viral|auto\s*viral|kaya\s*mendadak|cuan\s*instan)\b/i,
    label: 'Klaim janji hasil berlebihan / tidak realistis',
    suggestion:
      'Ganti klaim absolut dengan janji mekanisme konkret (contoh: alur kerja terstruktur, template siap pakai, atau bukti studi kasus nyata).',
  },
  {
    pattern: /\b(tanpa\s*mikir|tanpa\s*usaha|tinggal\s*tidur\s*duit\s*mengalir)\b/i,
    label: 'Bahasa hype instan yang merusak kredibilitas brand',
    suggestion:
      'Tekankan efisiensi waktu dan sistem kerja yang rapi alih-alih janji instan tanpa usaha.',
  },
];

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function cleanStrList(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const entry of val) {
    if (out.length >= maxItems) break;
    const s = cleanStr(entry, maxLen);
    if (s) out.push(s);
  }
  return out;
}

function findOfficialBrand(
  brandId?: string,
  brandName?: string
): (SupervisorBrandSnapshotInput & { id: string }) | undefined {
  const idClean = (brandId || '').trim().toLowerCase();
  const nameClean = (brandName || '').trim().toLowerCase();

  if (idClean) {
    const byId = OFFICIAL_SERVER_BRAND_REGISTRY.find((b) => b.id.toLowerCase() === idClean);
    if (byId) return byId;
  }
  if (nameClean) {
    const byExact = OFFICIAL_SERVER_BRAND_REGISTRY.find(
      (b) => b.brandName.toLowerCase() === nameClean
    );
    if (byExact) return byExact;
    const byPartial = OFFICIAL_SERVER_BRAND_REGISTRY.find(
      (b) =>
        nameClean.includes(b.brandName.toLowerCase()) ||
        b.brandName.toLowerCase().includes(nameClean)
    );
    if (byPartial) return byPartial;
  }
  return undefined;
}

function resolveBrandForQc(req: SupervisorQcRequest): NormalizedSupervisorBrand {
  const reg = findOfficialBrand(
    req.brandId || req.brandSnapshot?.id,
    req.brandName || req.brandSnapshot?.brandName
  );
  const snap = req.brandSnapshot;

  const source: NormalizedSupervisorBrand['source'] =
    snap && reg ? 'merged' : snap ? 'caller-snapshot' : 'marketeam-registry';

  const mergedAvoid = Array.from(
    new Set([
      ...(reg?.toneOfVoice?.avoidWords || []),
      ...(snap?.toneOfVoice?.avoidWords || []),
    ])
  ).slice(0, 30);

  const mergedDoUse = Array.from(
    new Set([...(snap?.toneOfVoice?.doUse || []), ...(reg?.toneOfVoice?.doUse || [])])
  ).slice(0, 20);

  const mergedPains = Array.from(
    new Set([
      ...(snap?.targetAudience?.corePainPoints || []),
      ...(reg?.targetAudience?.corePainPoints || []),
    ])
  ).slice(0, 12);

  const paletteHexes = Array.from(
    new Set(
      [
        snap?.visualIdentity?.primaryColor,
        snap?.visualIdentity?.secondaryColor,
        snap?.visualIdentity?.accentColor,
        reg?.visualIdentity?.primaryColor,
        reg?.visualIdentity?.secondaryColor,
        reg?.visualIdentity?.accentColor,
      ]
        .filter((h): h is string => typeof h === 'string' && /^#[0-9a-fA-F]{6}$/.test(h.trim()))
        .map((h) => h.trim().toUpperCase())
    )
  );

  return {
    brandName:
      cleanStr(snap?.brandName, 120) ||
      cleanStr(reg?.brandName, 120) ||
      cleanStr(req.brandName, 120) ||
      'Brand Tanpa Nama',
    industryNiche:
      cleanStr(snap?.industryNiche, 240) || cleanStr(reg?.industryNiche, 240) || 'Bisnis & Digital',
    productDetails:
      cleanStr(snap?.productDetails, 2400) || cleanStr(reg?.productDetails, 2400) || '',
    usp: cleanStr(snap?.usp, 900) || cleanStr(reg?.usp, 900) || '',
    demographics:
      cleanStr(snap?.targetAudience?.demographics, 600) ||
      cleanStr(reg?.targetAudience?.demographics, 600) ||
      '',
    psychographics:
      cleanStr(snap?.targetAudience?.psychographics, 600) ||
      cleanStr(reg?.targetAudience?.psychographics, 600) ||
      '',
    corePainPoints: mergedPains,
    toneStyle:
      cleanStr(snap?.toneOfVoice?.style, 500) || cleanStr(reg?.toneOfVoice?.style, 500) || '',
    doUse: mergedDoUse,
    avoidWords: mergedAvoid,
    paletteHexes,
    watermarkHandle:
      cleanStr(snap?.visualIdentity?.watermarkHandle, 80) ||
      cleanStr(reg?.visualIdentity?.watermarkHandle, 80) ||
      '',
    source,
  };
}

function collectInspectableCorpus(payload: SupervisorPayloadInput): {
  combinedText: string;
  sections: Array<{ location: string; text: string }>;
  hasAnyCta: boolean;
} {
  const sections: Array<{ location: string; text: string }> = [];
  const push = (location: string, val?: string) => {
    const clean = cleanStr(val, 4000);
    if (clean) sections.push({ location, text: clean });
  };

  push('Judul Produk/Materi', payload.title);
  push('Format', payload.format);
  push('USP / Nilai Utama', payload.usp);
  push('Headline', payload.headline);
  push('Subheadline', payload.subheadline);
  push('Ringkasan', payload.summary);
  push('Hook Utama', payload.hook);
  push('Body Utama', payload.body);
  push('CTA Utama', payload.cta);

  const items = Array.isArray(payload.items) ? payload.items.slice(0, 20) : [];
  items.forEach((item, idx) => {
    const label = item.title
      ? `Bab/Item #${idx + 1} (${cleanStr(item.title, 70)})`
      : `Item #${idx + 1}`;
    const merged = [item.hook, item.headline, item.body, item.cta]
      .map((s) => cleanStr(s, 2600))
      .filter(Boolean)
      .join('\n');
    if (merged) sections.push({ location: label, text: merged });
  });

  const combinedText = sections
    .map((s) => `[${s.location}]\n${s.text}`)
    .join('\n\n')
    .slice(0, 24_000);

  const ctaSignals = [
    payload.cta,
    payload.checkoutUrl,
    ...items.map((i) => i.cta),
  ].some((v) => Boolean(v && v.trim().length >= 3));

  const bodyHasCtaSignal =
    /\b(komen|komentar|ketik|dm|klik|akses|unduh|download|daftar|cek\s+link|link\s+di\s+bio|pelajari|pesan|order|checkout)\b/i.test(
      combinedText
    );

  return {
    combinedText,
    sections,
    hasAnyCta: ctaSignals || bodyHasCtaSignal,
  };
}

function extractAvoidPhrases(avoidWords: string[]): string[] {
  const phrases: string[] = [];
  for (const entry of avoidWords) {
    // Extract quoted phrases if present (e.g. 'Motivasi klise ("Kerja keras...", "Yang penting...")')
    const quoted = Array.from(entry.matchAll(/"([^"]{4,80})"/g)).map((m) => m[1].trim());
    if (quoted.length > 0) {
      phrases.push(...quoted);
    } else {
      // Strip explanatory parenthetical notes when checking literal forbidden words
      const stripped = entry.replace(/\([^)]*\)/g, '').trim();
      if (stripped.length >= 4 && stripped.length <= 64) {
        phrases.push(stripped);
      }
    }
  }
  return Array.from(new Set(phrases));
}

function runLayer1DeterministicChecks(
  brand: NormalizedSupervisorBrand,
  req: SupervisorQcRequest,
  corpus: ReturnType<typeof collectInspectableCorpus>
): { score: number; findings: SupervisorFinding[]; strengths: string[] } {
  const findings: SupervisorFinding[] = [];
  const strengths: string[] = [];
  let penalty = 0;

  // 1. Forbidden words / Don'ts check
  const avoidPhrases = extractAvoidPhrases(brand.avoidWords);
  let matchedAvoidCount = 0;
  for (const phrase of avoidPhrases) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const hitSection = corpus.sections.find((s) => regex.test(s.text));
    if (hitSection) {
      matchedAvoidCount += 1;
      penalty += 22;
      findings.push({
        severity: 'critical',
        source: 'layer1-rules',
        category: 'Guardrail Don\'ts',
        issue: `Ditemukan frasa terlarang Brand Brain: "${phrase}".`,
        suggestion: `Hapus atau tulis ulang frasa "${phrase}" agar sesuai standar komunikasi ${brand.brandName}.`,
        location: hitSection.location,
      });
    }
  }
  if (matchedAvoidCount === 0 && avoidPhrases.length > 0) {
    strengths.push(
      `Bersih dari seluruh ${avoidPhrases.length} daftar frasa pantangan (Don'ts) milik ${brand.brandName}.`
    );
  }

  // 2. Global exaggerated hype / spam claims check
  for (const rule of GLOBAL_SPAM_PATTERNS) {
    const hitSection = corpus.sections.find((s) => rule.pattern.test(s.text));
    if (hitSection) {
      penalty += 18;
      findings.push({
        severity: 'critical',
        source: 'layer1-rules',
        category: 'Kredibilitas & Etika Klaim',
        issue: rule.label,
        suggestion: rule.suggestion,
        location: hitSection.location,
      });
    }
  }

  // 3. CTA clarity check for conversion/commercial & video outputs
  if (
    !corpus.hasAnyCta &&
    (req.outputType === 'digital-product' ||
      req.outputType === 'sales-page' ||
      req.outputType === 'meta-ads' ||
      req.outputType === 'social-content' ||
      req.outputType === 'video-script' ||
      req.outputType === 'motion-storyboard')
  ) {
    penalty += 12;
    findings.push({
      severity: 'warning',
      source: 'layer1-rules',
      category: 'Kelengkapan CTA',
      issue: 'Belum ditemukan Call-To-Action (CTA) atau kalimat penutup yang mengajak penonton bertindak.',
      suggestion:
        'Tambahkan 1 CTA singkat di 3–5 detik terakhir (misalnya ajakan simpan/bagikan, kata kunci komentar, atau arahkan ke link bio).',
    });
  } else if (corpus.hasAnyCta) {
    strengths.push('Memiliki arahan CTA / langkah aksi lanjutan bagi audiens.');
  }

  // 3b. Video & Motion Graphics Hook / On-screen Caption readability checks (CutFlow, obeeMotion, KinetikFlow)
  if (req.outputType === 'video-script' || req.outputType === 'motion-storyboard') {
    const items = Array.isArray(req.payload.items) ? req.payload.items : [];
    const hasHook = Boolean(
      req.payload.hook?.trim() ||
        req.payload.headline?.trim() ||
        items[0]?.hook?.trim() ||
        items[0]?.headline?.trim() ||
        items[0]?.body?.trim()
    );
    if (!hasHook) {
      penalty += 15;
      findings.push({
        severity: 'warning',
        source: 'layer1-rules',
        category: 'Hook 3 Detik Pertama',
        issue: 'Hook pembuka 3 detik pertama belum terdefinisi secara eksplisit.',
        suggestion:
          'Tulis 1 kalimat pembuka pendek (maksimal 8–12 kata) yang langsung menyentuh masalah/rasa penasaran audiens di 3 detik pertama.',
      });
    } else {
      strengths.push('Memiliki pembuka / hook awal untuk menahan perhatian penonton di detik pertama.');
    }

    const crowdedCaptionIdx = items.findIndex((it) => {
      const screenText = (it.headline || it.hook || '').trim();
      const wordCount = screenText ? screenText.split(/\s+/).length : 0;
      return wordCount > 16;
    });
    if (crowdedCaptionIdx >= 0) {
      penalty += 8;
      findings.push({
        severity: 'info',
        source: 'layer1-rules',
        category: 'Keterbacaan Teks Layar',
        issue: `Teks layar / caption pada Segmen/Scene #${crowdedCaptionIdx + 1} terlalu panjang (>16 kata) sehingga berisiko padat di layar vertikal 9:16.`,
        suggestion:
          'Pecah menjadi 2 segmen singkat atau padatkan menjadi 4–10 kata inti dengan 1–2 kata sorotan (highlight).',
        location: `Bab/Item #${crowdedCaptionIdx + 1}`,
      });
    }
  }

  // 4. Brand-specific hard compliance rules
  const lowerBrand = brand.brandName.toLowerCase();
  if (lowerBrand.includes('bukti indonesia') && req.outputType === 'social-content') {
    const hasFooter = /koordinat|lokasi/i.test(corpus.combinedText) && /sumber/i.test(corpus.combinedText);
    if (!hasFooter) {
      penalty += 16;
      findings.push({
        severity: 'warning',
        source: 'layer1-rules',
        category: 'Standar Redaksi Bukti Indonesia',
        issue: 'Metadata penutup wajib ("Koordinat/Lokasi · Sumber · Kredit Foto") belum lengkap.',
        suggestion:
          'Tambahkan baris penutup standar Bukti Indonesia: "Koordinat/Lokasi · Sumber: ... · Kredit Foto: ...".',
      });
    }
  }

  if (lowerBrand.includes('garvinoes')) {
    if (/\b(anti\s*air\s*(untuk\s*)?(berenang|menyelam|diving)|waterproof\s*untuk\s*berenang)\b/i.test(corpus.combinedText)) {
      penalty += 25;
      findings.push({
        severity: 'critical',
        source: 'layer1-rules',
        category: 'Akurasi Produk GARVINOES',
        issue: 'Klaim ketahanan air berenang/menyelam melanggar standar edukasi jujur GARVINOES.',
        suggestion:
          'Perbaiki menjadi "splash-resistant untuk aktivitas harian (cuci tangan, wudhu, gerimis ringan), bukan untuk berenang/direndam".',
      });
    }
  }

  // 5. Pricing sanity check for digital product offers
  if (req.outputType === 'digital-product' || req.outputType === 'sales-page') {
    const hasPriceInfo = Boolean(
      req.payload.promoPrice?.trim() ||
        req.payload.normalPrice?.trim() ||
        /\bRp\s?\d/i.test(corpus.combinedText)
    );
    if (!hasPriceInfo) {
      penalty += 8;
      findings.push({
        severity: 'info',
        source: 'layer1-rules',
        category: 'Kelengkapan Penawaran',
        issue: 'Informasi harga atau tier paket belum tercantum pada materi penawaran.',
        suggestion:
          'Sertakan harga promo/normal atau kejelasan akses (Gratis / Early Bird / Bundle) agar calon pembeli tidak ragu.',
      });
    }
  }

  // 6. Product draft depth & actionability check (specifically for eBook / Toolkit / Worksheet PDF drafts)
  if (req.outputType === 'product-draft') {
    const itemCount = Array.isArray(req.payload.items) ? req.payload.items.length : 0;
    if (corpus.combinedText.length < 650 && itemCount < 3) {
      penalty += 14;
      findings.push({
        severity: 'warning',
        source: 'layer1-rules',
        category: 'Kedalaman Isi Produk',
        issue: 'Isi draf eBook/Toolkit masih terlalu singkat untuk langsung dijual sebagai produk PDF berbayar.',
        suggestion:
          'Perkaya minimal 3–5 modul/bab berisi langkah konkret, contoh nyata, dan lembar praktik/checklist sebelum dijadikan PDF.',
      });
    } else {
      strengths.push('Struktur draf produk digital sudah cukup padat untuk diaudit kelayakan cetaknya.');
    }

    const hasPracticalElement =
      /\b(contoh|skrip|script|template|checklist|langkah|latihan|worksheet|studi\s*kasus|dialog|tabel|format)\b/i.test(
        corpus.combinedText
      );
    if (!hasPracticalElement) {
      penalty += 10;
      findings.push({
        severity: 'info',
        source: 'layer1-rules',
        category: 'Nilai Praktik Pembeli',
        issue: 'Belum terlihat elemen praktik langsung (contoh skrip, template, checklist, atau lembar latihan) pada draf.',
        suggestion:
          'Tambahkan minimal 1 contoh siap pakai atau checklist aksi di tiap modul agar pembeli langsung merasakan nilai praktisnya.',
      });
    } else {
      strengths.push('Memuat elemen praktis (contoh/skrip/checklist/template) yang meningkatkan nilai jual produk.');
    }
  }

  // 7. Placeholder leftovers check
  const placeholderHit = corpus.sections.find((s) =>
    /\[(NAMA BRAND|LINK CHECKOUT|HARGA|ISI DI SINI|CONTOH|TODO|PLACEHOLDER)\]/i.test(s.text)
  );
  if (placeholderHit) {
    penalty += 15;
    findings.push({
      severity: 'warning',
      source: 'layer1-rules',
      category: 'Kesiapan Tayang',
      issue: 'Masih ada teks placeholder mentah seperti [ISI DI SINI], [LINK CHECKOUT], atau [NAMA BRAND] yang belum diganti.',
      suggestion: 'Lengkapi seluruh placeholder sebelum mencetak PDF jualan atau mempublikasikan materi.',
      location: placeholderHit.location,
    });
  }

  return {
    score: Math.max(0, Math.min(100, 100 - penalty)),
    findings,
    strengths,
  };
}

let sharedSupervisorAi: GoogleGenAI | null = null;
function getSupervisorGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum tersedia di server MARKETEAM.');
  }
  if (!sharedSupervisorAi) {
    sharedSupervisorAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedSupervisorAi;
}

const SUPERVISOR_AI_SCHEMA = {
  type: 'object',
  properties: {
    brandAlignment: { type: 'integer' },
    audienceRelevance: { type: 'integer' },
    toneAndGuardrails: { type: 'integer' },
    offerAndConversionClarity: { type: 'integer' },
    readinessToPublish: { type: 'integer' },
    executiveSummary: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' } },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['critical', 'warning', 'info'] },
          category: { type: 'string' },
          issue: { type: 'string' },
          suggestion: { type: 'string' },
          location: { type: 'string' },
        },
        required: ['severity', 'category', 'issue', 'suggestion'],
      },
    },
    rewrittenSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          field: { type: 'string' },
          beforeSnippet: { type: 'string' },
          afterSnippet: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['field', 'beforeSnippet', 'afterSnippet', 'reason'],
      },
    },
  },
  required: [
    'brandAlignment',
    'audienceRelevance',
    'toneAndGuardrails',
    'offerAndConversionClarity',
    'readinessToPublish',
    'executiveSummary',
    'strengths',
    'findings',
    'rewrittenSuggestions',
  ],
};

function clampScore(val: unknown, fallback = 75): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export async function runSupervisorQc(req: SupervisorQcRequest): Promise<SupervisorQcResult> {
  const brand = resolveBrandForQc(req);
  const corpus = collectInspectableCorpus(req.payload);

  if (!corpus.combinedText || corpus.combinedText.length < 15) {
    throw new Error(
      'Materi yang dikirim untuk QC terlalu pendek. Kirim minimal judul, ringkasan, body, atau 1 item konten.'
    );
  }

  const layer1 = runLayer1DeterministicChecks(brand, req, corpus);

  // Fast rules-only mode (0 AI token cost)
  if (req.mode === 'rules-only') {
    const hasCritical = layer1.findings.some((f) => f.severity === 'critical');
    const hasWarning = layer1.findings.some((f) => f.severity === 'warning');
    const verdict: SupervisorVerdict =
      hasCritical || layer1.score < 60
        ? 'DITOLAK'
        : hasWarning || layer1.score < 85
          ? 'PERLU_REVISI'
          : 'LOLOS';

    return {
      verdict,
      overallScore: layer1.score,
      readyForMarketeamQueue: verdict === 'LOLOS',
      checkedAt: new Date().toISOString(),
      sourceApp: req.sourceApp,
      outputType: req.outputType,
      modeUsed: 'rules-only',
      modelUsed: null,
      brandChecked: {
        brandName: brand.brandName,
        source: brand.source,
      },
      scores: {
        layer1Rules: layer1.score,
        brandAlignment: layer1.score,
        audienceRelevance: layer1.score,
        toneAndGuardrails: layer1.score,
        offerAndConversionClarity: layer1.score,
        readinessToPublish: layer1.score,
      },
      executiveSummary:
        verdict === 'LOLOS'
          ? `Pemeriksaan aturan cepat MARKETEAM untuk ${brand.brandName} lolos bersih tanpa pelanggaran guardrail.`
          : `Ditemukan ${layer1.findings.length} catatan pada pemeriksaan aturan cepat MARKETEAM untuk ${brand.brandName}. Perbaiki temuan sebelum masuk Content Queue.`,
      strengths:
        layer1.strengths.length > 0
          ? layer1.strengths
          : [`Struktur materi dari ${req.sourceApp} terbaca dengan baik.`],
      findings: layer1.findings,
      rewrittenSuggestions: [],
    };
  }

  // Layer 2: AI Supervisor using @google/genai Interactions API (gemini-helium, store: false)
  const ai = getSupervisorGeminiClient();
  const model = 'gemini-helium';

  const outputSpecificRubric =
    req.outputType === 'product-draft'
      ? 'KHUSUS MODE PRODUCT-DRAFT (ISI EBOOK / TOOLKIT / WORKSHEET SEBELUM JADI PDF JUALAN): Fokus audit pada kualitas isi produk berbayar, BUKAN sekadar copy iklan. Periksa: (1) apakah isi benar-benar layak dibayar (spesifik, taktis, ada contoh/skrip/checklist nyata, bukan teori permukaan/AI generik), (2) apakah sudut pandang & karakter Brand Brain konsisten di seluruh bab, (3) apakah janji jumlah hari/modul di judul konsisten dengan isi bab, dan (4) apakah ada teks internal/placeholder yang bocor sebelum dicetak jadi PDF. Nilai offerAndConversionClarity sebagai "Kedalaman Nilai & Kelayakan Bayar Produk" dan readinessToPublish sebagai "Kesiapan Cetak PDF Jualan".'
      : req.outputType === 'video-script'
        ? 'KHUSUS MODE VIDEO-SCRIPT (TIMELINE SEGMEN, CAPTION & UCAPAN VIDEO DARI CUTFLOW / OBEEMOTION): Fokus audit pada kualitas video pendek vertikal/horizontal sebelum render. Periksa: (1) kekuatan Hook 3 detik pertama agar menghentikan scroll, (2) ritme & retensi antar segmen ucapan (apakah ada segmen bertele-tele atau terlalu kaku untuk diucapkan lisan), (3) ketajaman teks layar/caption & kata sorotan untuk layar HP, (4) keselarasan gaya bahasa & sudut pandang Brand Brain, serta (5) kejelasan penutup/CTA ringan. Nilai offerAndConversionClarity sebagai "Daya Tarik Hook & Retensi" dan readinessToPublish sebagai "Kesiapan Render & Tayang".'
        : req.outputType === 'motion-storyboard'
          ? 'KHUSUS MODE MOTION-STORYBOARD (STORYBOARD HOOK-ISI-CTA & NARASI VOICEOVER DARI KINETIKFLOW / OBEEMOTION): Fokus audit pada naskah motion graphics otomatis sebelum render video & audio AI. Periksa: (1) ketajaman Hook visual + teks 2–3 detik pertama, (2) apakah kalimat narasi natural saat dibacakan AI Voiceover (pendek, ritmis, enak didengar, tidak seperti paragraf artikel kaku), (3) kekompakan alur Hook -> Isi -> CTA sesuai karakter Brand Brain, dan (4) kepadatan caption per kata agar tidak menumpuk di layar 9:16. Nilai offerAndConversionClarity sebagai "Alur Hook -> Isi -> CTA" dan readinessToPublish sebagai "Kesiapan Render Motion Video".'
          : '';

  const systemInstruction = [
    'Anda adalah Chief Brand Supervisor & Quality Control (QC) resmi dari MARKETEAM.',
    'Tugas Anda adalah mengaudit output yang dihasilkan oleh tools eksekusi satelit (obee Business Machine, CutFlow, obeeMotion, atau KinetikFlow) terhadap Master Brand Brain yang diberikan.',
    'Bersikaplah jujur, tajam, objektif, dan praktis — seperti senior creative director & marketing strategist. Jangan memberi nilai sempurna jika pesan masih generik, terlalu hard-selling, kurang menyentuh pain point, atau melenceng dari karakter suara brand.',
    outputSpecificRubric,
    'Setiap skor harus bilangan bulat 0 sampai 100.',
    'Berikan maksimal 5 findings paling penting dan maksimal 3 rewrittenSuggestions paling berdampak (langsung tulis kalimat revisi siap pakai).',
    req.language === 'en'
      ? 'Write all feedback in concise, natural English.'
      : 'Tulis seluruh feedback dalam Bahasa Indonesia yang jernih, natural, dan langsung bisa dieksekusi.',
  ]
    .filter(Boolean)
    .join(' ');

  const prompt = [
    `=== KONTEKS SUPERVISOR ===`,
    `Tools Pengirim: ${req.sourceApp}`,
    `Jenis Output: ${req.outputType}`,
    '',
    `=== MASTER BRAND BRAIN (${brand.brandName}) ===`,
    `Niche / Industri: ${brand.industryNiche}`,
    brand.usp ? `USP Utama: ${brand.usp}` : '',
    brand.demographics ? `Demografi & Beachhead Audiens: ${brand.demographics}` : '',
    brand.psychographics ? `Psikografi Audiens: ${brand.psychographics}` : '',
    brand.corePainPoints.length > 0
      ? `Core Pain Points:\n- ${brand.corePainPoints.join('\n- ')}`
      : '',
    brand.toneStyle ? `Gaya Suara (Tone of Voice): ${brand.toneStyle}` : '',
    brand.doUse.length > 0 ? `Wajib Digunakan (Do's):\n- ${brand.doUse.join('\n- ')}` : '',
    brand.avoidWords.length > 0
      ? `Wajib Dihindari (Don'ts):\n- ${brand.avoidWords.join('\n- ')}`
      : '',
    brand.paletteHexes.length > 0 ? `Palet Warna Resmi: ${brand.paletteHexes.join(', ')}` : '',
    '',
    `=== HASIL CEK ATURAN LAPIS 1 (OTOMATIS) ===`,
    `Skor Lapis 1: ${layer1.score}/100`,
    layer1.findings.length > 0
      ? `Temuan Lapis 1:\n${layer1.findings.map((f) => `- [${f.severity}] ${f.issue}`).join('\n')}`
      : 'Tidak ada pelanggaran aturan Lapis 1.',
    '',
    `=== MATERI OUTPUT YANG DIAUDIT ===`,
    corpus.combinedText,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: SUPERVISOR_AI_SCHEMA,
    },
    store: false,
  });

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('Supervisor AI tidak mengembalikan hasil evaluasi JSON.');
  }

  const parsed = JSON.parse(rawJson) as {
    brandAlignment?: number;
    audienceRelevance?: number;
    toneAndGuardrails?: number;
    offerAndConversionClarity?: number;
    readinessToPublish?: number;
    executiveSummary?: string;
    strengths?: string[];
    findings?: Array<{
      severity?: string;
      category?: string;
      issue?: string;
      suggestion?: string;
      location?: string;
    }>;
    rewrittenSuggestions?: Array<{
      field?: string;
      beforeSnippet?: string;
      afterSnippet?: string;
      reason?: string;
    }>;
  };

  const scores = {
    layer1Rules: layer1.score,
    brandAlignment: clampScore(parsed.brandAlignment, 75),
    audienceRelevance: clampScore(parsed.audienceRelevance, 75),
    toneAndGuardrails: Math.min(clampScore(parsed.toneAndGuardrails, 75), layer1.score + 10),
    offerAndConversionClarity: clampScore(parsed.offerAndConversionClarity, 75),
    readinessToPublish: clampScore(parsed.readinessToPublish, 75),
  };

  const aiAvg =
    (scores.brandAlignment +
      scores.audienceRelevance +
      scores.toneAndGuardrails +
      scores.offerAndConversionClarity +
      scores.readinessToPublish) /
    5;

  // Conservative blend: Layer 1 deterministic rules carry 35% weight so hard Don'ts violations pull score down
  const overallScore = Math.max(0, Math.min(100, Math.round(aiAvg * 0.65 + layer1.score * 0.35)));

  const aiFindings: SupervisorFinding[] = Array.isArray(parsed.findings)
    ? parsed.findings
        .slice(0, 6)
        .map((f): SupervisorFinding => {
          const severity: SupervisorFinding['severity'] =
            f.severity === 'critical' || f.severity === 'warning' || f.severity === 'info'
              ? f.severity
              : 'warning';
          const location = cleanStr(f.location, 80);
          return {
            severity,
            source: 'layer2-ai',
            category: cleanStr(f.category, 60) || 'Evaluasi Supervisor',
            issue: cleanStr(f.issue, 300),
            suggestion: cleanStr(f.suggestion, 360),
            ...(location ? { location } : {}),
          };
        })
        .filter((f) => Boolean(f.issue))
    : [];

  const allFindings = [...layer1.findings, ...aiFindings];
  const hasCritical = allFindings.some((f) => f.severity === 'critical');

  const verdict: SupervisorVerdict =
    hasCritical && overallScore < 72
      ? 'DITOLAK'
      : hasCritical || overallScore < 80
        ? 'PERLU_REVISI'
        : 'LOLOS';

  const rewrittenSuggestions: SupervisorRewriteSuggestion[] = Array.isArray(
    parsed.rewrittenSuggestions
  )
    ? parsed.rewrittenSuggestions
        .slice(0, 4)
        .map((r) => ({
          field: cleanStr(r.field, 80) || 'Copy',
          beforeSnippet: cleanStr(r.beforeSnippet, 260),
          afterSnippet: cleanStr(r.afterSnippet, 360),
          reason: cleanStr(r.reason, 220),
        }))
        .filter((r) => Boolean(r.afterSnippet))
    : [];

  const mergedStrengths = Array.from(
    new Set([
      ...layer1.strengths,
      ...cleanStrList(parsed.strengths, 5, 220),
    ])
  ).slice(0, 5);

  return {
    verdict,
    overallScore,
    readyForMarketeamQueue: verdict === 'LOLOS' && !hasCritical,
    checkedAt: new Date().toISOString(),
    sourceApp: req.sourceApp,
    outputType: req.outputType,
    modeUsed: 'full',
    modelUsed: model,
    brandChecked: {
      brandName: brand.brandName,
      source: brand.source,
    },
    scores,
    executiveSummary:
      cleanStr(parsed.executiveSummary, 500) ||
      `Hasil audit MARKETEAM Supervisor untuk ${brand.brandName}: ${verdict} (${overallScore}/100).`,
    strengths: mergedStrengths,
    findings: allFindings,
    rewrittenSuggestions,
  };
}

export function sanitizeSupervisorRequest(rawBody: unknown): {
  ok: true;
  data: SupervisorQcRequest;
} | {
  ok: false;
  error: string;
} {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, error: 'Body JSON wajib berupa objek yang valid.' };
  }
  const b = rawBody as Record<string, unknown>;

  const rawApp = cleanStr(b.sourceApp, 48).toLowerCase();
  const sourceApp: SupervisorSourceApp =
    rawApp === 'obee-business-machine' ||
    rawApp === 'cutflow' ||
    rawApp === 'obeemotion' ||
    rawApp === 'kinetikflow' ||
    rawApp === 'kineticflow'
      ? rawApp
      : 'other';

  const rawType = cleanStr(b.outputType, 48).toLowerCase();
  const outputType: SupervisorOutputType =
    rawType === 'digital-product' ||
    rawType === 'product-draft' ||
    rawType === 'sales-page' ||
    rawType === 'meta-ads' ||
    rawType === 'social-content' ||
    rawType === 'video-script' ||
    rawType === 'motion-storyboard'
      ? rawType
      : 'other';

  const mode = b.mode === 'rules-only' ? 'rules-only' : 'full';
  const language: OutputLanguage = b.language === 'en' ? 'en' : 'id';

  const brandId = cleanStr(b.brandId, 80) || undefined;
  const brandName = cleanStr(b.brandName, 120) || undefined;

  let brandSnapshot: SupervisorBrandSnapshotInput | undefined;
  if (b.brandSnapshot && typeof b.brandSnapshot === 'object' && !Array.isArray(b.brandSnapshot)) {
    const s = b.brandSnapshot as Record<string, unknown>;
    const snapName = cleanStr(s.brandName, 120) || brandName || '';
    if (snapName) {
      const ta =
        s.targetAudience && typeof s.targetAudience === 'object'
          ? (s.targetAudience as Record<string, unknown>)
          : undefined;
      const tov =
        s.toneOfVoice && typeof s.toneOfVoice === 'object'
          ? (s.toneOfVoice as Record<string, unknown>)
          : undefined;
      const vi =
        s.visualIdentity && typeof s.visualIdentity === 'object'
          ? (s.visualIdentity as Record<string, unknown>)
          : undefined;

      brandSnapshot = {
        id: cleanStr(s.id, 80) || undefined,
        brandName: snapName,
        industryNiche: cleanStr(s.industryNiche, 240) || undefined,
        productDetails: cleanStr(s.productDetails, 2400) || undefined,
        usp: cleanStr(s.usp, 900) || undefined,
        targetAudience: ta
          ? {
              demographics: cleanStr(ta.demographics, 600) || undefined,
              psychographics: cleanStr(ta.psychographics, 600) || undefined,
              corePainPoints: cleanStrList(ta.corePainPoints, 10, 260),
            }
          : undefined,
        toneOfVoice: tov
          ? {
              style: cleanStr(tov.style, 500) || undefined,
              doUse: cleanStrList(tov.doUse, 15, 240),
              avoidWords: cleanStrList(tov.avoidWords, 25, 160),
            }
          : undefined,
        visualIdentity: vi
          ? {
              primaryColor: cleanStr(vi.primaryColor, 16) || undefined,
              secondaryColor: cleanStr(vi.secondaryColor, 16) || undefined,
              accentColor: cleanStr(vi.accentColor, 16) || undefined,
              watermarkHandle: cleanStr(vi.watermarkHandle, 80) || undefined,
            }
          : undefined,
      };
    }
  }

  if (!brandId && !brandName && !brandSnapshot) {
    return {
      ok: false,
      error: 'Sertakan minimal brandId, brandName, atau brandSnapshot agar MARKETEAM tahu standar brand yang diaudit.',
    };
  }

  const rawPayload =
    b.payload && typeof b.payload === 'object' && !Array.isArray(b.payload)
      ? (b.payload as Record<string, unknown>)
      : null;

  if (!rawPayload) {
    return {
      ok: false,
      error: 'Objek payload (berisi judul, body, sales copy, atau daftar items) wajib dikirim.',
    };
  }

  const rawItems = Array.isArray(rawPayload.items) ? rawPayload.items.slice(0, 20) : [];
  const items: SupervisorContentItemInput[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    items.push({
      title: cleanStr(item.title, 160) || undefined,
      channel: cleanStr(item.channel, 60) || undefined,
      contentType: cleanStr(item.contentType, 80) || undefined,
      angle: cleanStr(item.angle, 80) || undefined,
      hook: cleanStr(item.hook, 400) || undefined,
      headline: cleanStr(item.headline, 240) || undefined,
      body: cleanStr(item.body, 2800) || undefined,
      cta: cleanStr(item.cta, 240) || undefined,
    });
  }

  const payload: SupervisorPayloadInput = {
    title: cleanStr(rawPayload.title, 180) || undefined,
    format: cleanStr(rawPayload.format, 100) || undefined,
    promoPrice: cleanStr(rawPayload.promoPrice, 60) || undefined,
    normalPrice: cleanStr(rawPayload.normalPrice, 60) || undefined,
    checkoutUrl: cleanStr(rawPayload.checkoutUrl, 300) || undefined,
    usp: cleanStr(rawPayload.usp, 600) || undefined,
    headline: cleanStr(rawPayload.headline, 300) || undefined,
    subheadline: cleanStr(rawPayload.subheadline, 360) || undefined,
    summary: cleanStr(rawPayload.summary, 1600) || undefined,
    body: cleanStr(rawPayload.body, 14_000) || undefined,
    hook: cleanStr(rawPayload.hook, 400) || undefined,
    cta: cleanStr(rawPayload.cta, 300) || undefined,
    items: items.length > 0 ? items : undefined,
  };

  return {
    ok: true,
    data: {
      sourceApp,
      outputType,
      brandId,
      brandName,
      brandSnapshot,
      payload,
      mode,
      language,
    },
  };
}
