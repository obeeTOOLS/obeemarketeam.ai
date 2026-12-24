import { jsPDF } from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import {
  getBrandVisualIdentity,
  getVisualFontOption,
  type BrandBrain,
} from '../shared/marketingTypes';
import {
  generateObeeAcademyLogoDataUrl,
  OBEE_ACADEMY_BRAND_ID,
} from './obeeAcademyStarterKit';

interface DeckPalette {
  dark: string; // Hex without '#'
  lightCanvas: string;
  accent: string;
  secondary: string;
  cardBg: string;
  inkDark: string;
  inkMuted: string;
  inkOnDark: string;
  inkOnAccent: string;
  border: string;
  rawPrimary: string;
  rawSecondary: string;
  rawAccent: string;
  rawText: string;
}

interface DeckTier {
  tag: string;
  title: string;
  price: string;
  audience: string;
  items: string[];
  roleNote: string;
}

interface DeckPillar {
  label: string;
  pct: number;
  desc: string;
}

interface DeckSwatch {
  label: string;
  hex: string;
  fill: string;
}

interface NormalizedDeckContent {
  brandName: string;
  subtitle: string;
  handle: string;
  website: string;
  year: string;
  tagline: string;
  industryNiche: string;
  overviewStory: string;
  kpis: Array<{ value: string; label: string }>;
  painPoints: string[];
  valueProp: string;
  positioningStatement: string;
  comparisonRightHeader: string;
  comparisons: Array<{ oldWay: string; ourWay: string }>;
  brandValues: Array<{ title: string; desc: string }>;
  toneStyle: string;
  doUse: string[];
  avoidWords: string[];
  audienceSlideTitle: string;
  audienceSegments: Array<{ title: string; detail: string }>;
  isObeeAcademy: boolean;
  isMediaEditorial: boolean;
  visualGuidelines: string;
  colorRatioSummary: string;
  photoDirectionSummary: string;
  swatches: DeckSwatch[];
  fontLabel: string;
  layoutLabel: string;
  logoDataUrl?: string;
  valueLadderSlideTitle: string;
  valueLadder: DeckTier[];
  slide9Kicker: string;
  slide9Title: string;
  curriculumColumns: Array<{ title: string; bullets: string[] }>;
  platformAdvantages: Array<{ title: string; desc: string }>;
  caseStudies: Array<{ name: string; context: string; impact: string }>;
  proofPoints: string[];
  contentPillars: DeckPillar[];
  roadmapHeading: string;
  roadmapSteps: Array<{ phase: string; title: string; detail: string }>;
  closingCtas: Array<{ title: string; desc: string }>;
}

function stripHash(hex: string, fallback: string): string {
  const cleaned = String(hex || '')
    .trim()
    .replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  return fallback;
}

function hexToRgb(hexNoHash: string): [number, number, number] {
  const h = stripHash(hexNoHash, '1F3A5F');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function getLuminance(hexNoHash: string): number {
  const [r, g, b] = hexToRgb(hexNoHash).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveDeckPalette(brand: BrandBrain): DeckPalette {
  const vi = getBrandVisualIdentity(brand);
  const p = stripHash(vi.primaryColor, '1F3A5F');
  const s = stripHash(vi.secondaryColor, 'FFF7EC');
  const a = stripHash(vi.accentColor, 'F28C28');
  const t = stripHash(vi.textColor, '1E2426');

  const pLum = getLuminance(p);
  const sLum = getLuminance(s);
  const aLum = getLuminance(a);

  const dark = pLum < 0.36 ? p : aLum < 0.36 ? a : '1F3A5F';
  const lightCanvas = sLum > 0.72 ? s : pLum > 0.72 ? p : 'FAF7F2';
  const accent = a === dark ? (pLum > 0.2 && pLum < 0.75 ? p : 'F28C28') : a;

  return {
    dark,
    lightCanvas,
    accent,
    secondary: s,
    cardBg: 'FFFFFF',
    inkDark: getLuminance(t) < 0.35 ? t : '1E2426',
    inkMuted: '4B5868',
    inkOnDark: getLuminance(dark) < 0.45 ? 'FFFFFF' : '1E2426',
    inkOnAccent: getLuminance(accent) < 0.45 ? 'FFFFFF' : '1E2426',
    border: 'DDD3C5',
    rawPrimary: `#${p}`,
    rawSecondary: `#${s}`,
    rawAccent: `#${a}`,
    rawText: `#${t}`,
  };
}

/**
 * Sanitize text for jsPDF WinAnsi (Latin-1) built-in Helvetica font so arrows,
 * smart quotes, checkmarks, and emojis never turn into garbled characters or
 * break jsPDF splitTextToSize width calculation.
 */
function sanitizePdfText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[→➜➔➡⇒]/g, '->')
    .replace(/[←⬅⇐]/g, '<-')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/[✓✔]/g, '+')
    .replace(/[✕✖✗]/g, 'X')
    .replace(/×/g, 'x')
    .replace(/[•▪▸►]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Trim cleanly on sentence or word boundaries (never chopping words mid-syllable).
 */
function smartTrim(text: string, maxLen: number): string {
  const normalized = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length <= maxLen) return normalized;

  const slice = normalized.slice(0, maxLen);
  // Prefer ending at a full sentence if reasonably close to the limit
  const lastSentence = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastSentence >= Math.floor(maxLen * 0.68)) {
    return slice.slice(0, lastSentence + 1).trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLen * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-–—]+$/, '').trimEnd()}...`;
}

function parseBulletLines(raw: string, maxItems = 6): string[] {
  return String(raw || '')
    .split(/\n+/)
    .map((line) => line.replace(/^[•\-*\d.)]+\s*/, '').trim())
    .filter((line) => {
      if (line.length <= 8) return false;
      // Skip ALL-CAPS section headers ending with ":"
      if (/^[A-Z0-9\s&/().\-–—]+:$/.test(line)) return false;
      return true;
    })
    .slice(0, maxItems);
}

function parseValueItem(raw: string): { title: string; desc: string } {
  const cleaned = raw.trim();
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 2 && colonIdx <= 46) {
    return {
      title: cleaned.slice(0, colonIdx).trim(),
      desc: cleaned.slice(colonIdx + 1).trim(),
    };
  }
  const dashMatch = cleaned.match(/^([^–—]{3,42})\s+[–—]\s+(.+)$/);
  if (dashMatch) {
    return {
      title: dashMatch[1].trim(),
      desc: dashMatch[2].trim(),
    };
  }
  return {
    title: smartTrim(cleaned, 36),
    desc: cleaned,
  };
}

/**
 * Parse real content pillars + percentage weights from brand.productDetails or knowledgeDocs.
 * Supports lines such as:
 *   "1) Realita Dunia Kerja (25%) — Reach, awareness..."
 *   "Realita Dunia Kerja 25%"
 */
function parseContentPillarsFromBrand(brand: BrandBrain): DeckPillar[] {
  const combinedText = [
    brand.productDetails || '',
    ...(brand.knowledgeDocs || []).flatMap((d) => [
      ...(d.keyFactsAndProofPoints || []),
      ...(d.brandValues || []),
    ]),
  ].join('\n');

  const pillars: DeckPillar[] = [];
  const seen = new Set<string>();

  // Pattern 1: Structured numbered/bulleted lines "1) Name (25%) — Description"
  const lineRegex = /^(?:[•\-*]|\d+[).])\s*([^(\n]{3,60}?)\s*\((\d{1,3})%\)\s*(?:[—–:\-]\s*(.+))?$/;
  for (const rawLine of combinedText.split('\n')) {
    const line = rawLine.trim();
    const m = line.match(lineRegex);
    if (m) {
      const label = m[1].trim();
      const pct = Math.min(100, Math.max(1, parseInt(m[2], 10)));
      const desc = (m[3] || '').trim();
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        pillars.push({
          label,
          pct,
          desc: desc || `Pilar strategis ${label} untuk audiens ${brand.brandName}.`,
        });
      }
    }
  }

  if (pillars.length >= 3) {
    return pillars.slice(0, 6);
  }

  // Pattern 2: Inline comma list "Pilar A 25%, Pilar B 20%, ..."
  const inlineMatches = combinedText.matchAll(
    /([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 &/]{2,42}?)\s+(\d{1,2})%/g
  );
  for (const m of inlineMatches) {
    const label = m[1].replace(/^(?:pilar|komposisi|awal|utama)\s+/i, '').trim();
    const pct = Math.min(100, Math.max(1, parseInt(m[2], 10)));
    const key = label.toLowerCase();
    if (label.length >= 3 && !seen.has(key) && !/save|share|rate/i.test(label)) {
      seen.add(key);
      pillars.push({
        label,
        pct,
        desc: `Porsi konten ${pct}% pada pilar ${label}.`,
      });
    }
  }

  if (pillars.length >= 3) {
    return pillars.slice(0, 6);
  }

  return [];
}

/**
 * Parse real roadmap / monetization phases (e.g. Hari 1-30, Hari 31-60, Hari 61-90, Jangka Panjang)
 * from Brand Brain details if available.
 */
function parseRoadmapFromBrand(
  brand: BrandBrain
): { heading: string; steps: Array<{ phase: string; title: string; detail: string }> } | null {
  const lines = String(brand.productDetails || '')
    .split('\n')
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const steps: Array<{ phase: string; title: string; detail: string }> = [];
  const phaseRegex =
    /^(Hari\s+\d+\s*[–\-]\s*\d+|Minggu\s+\d+(?:\s*[–\-]\s*\d+)?|Tahap\s+\d+|Bulan\s+\d+(?:\s*[–\-]\s*\d+)?|Jangka\s+Panjang)\s*(?:\(([^)]+)\))?\s*[:\-–—]\s*(.+)$/i;

  for (const line of lines) {
    const m = line.match(phaseRegex);
    if (m) {
      const phase = m[1].trim().toUpperCase();
      const title = (m[2] || '').trim() || `Fokus ${m[1].trim()}`;
      const detail = m[3].trim();
      steps.push({ phase, title, detail });
    }
  }

  if (steps.length >= 3) {
    const is90Day = steps.some((s) => /60|90|PANJANG/i.test(s.phase));
    return {
      heading: is90Day ? 'PETA JALAN 90 HARI & MONETISASI' : 'PETA JALAN AKTIVASI 30 HARI',
      steps: steps.slice(0, 4),
    };
  }

  return null;
}

/**
 * Extract a distinct 4th swatch if textColor duplicates secondaryColor or primaryColor.
 */
function buildBrandSwatches(
  brand: BrandBrain,
  pal: DeckPalette,
  isObeeAcademy: boolean
): DeckSwatch[] {
  const base: DeckSwatch[] = [
    {
      label: isObeeAcademy ? 'Deep Navy (B2B & Akademi)' : 'Warna Utama',
      hex: pal.rawPrimary,
      fill: stripHash(pal.rawPrimary, '1F3A5F'),
    },
    {
      label: isObeeAcademy ? 'Warm Cream (Kanvas B2C)' : 'Warna Latar',
      hex: pal.rawSecondary,
      fill: stripHash(pal.rawSecondary, 'FFF7EC'),
    },
    {
      label: isObeeAcademy ? 'Warm Orange (Aksi & CTA)' : 'Warna Aksen',
      hex: pal.rawAccent,
      fill: stripHash(pal.rawAccent, 'F28C28'),
    },
  ];

  const used = new Set(base.map((b) => b.fill.toUpperCase()));
  const textFill = stripHash(pal.rawText, '1E2426');

  if (isObeeAcademy && used.has(textFill)) {
    base.push({ label: 'Aksen Metrik / Studio', hex: '#1A7A62', fill: '1A7A62' });
    return base;
  }

  if (!used.has(textFill)) {
    base.push({ label: 'Warna Teks', hex: pal.rawText, fill: textFill });
    return base;
  }

  // Look for a supporting hex color mentioned in visual guidelines (e.g. #3569A8 or #30343B)
  const guideText = (brand.knowledgeDocs || [])
    .map((d) => `${d.visualAndPhotoGuidelines || ''} ${(d.keyFactsAndProofPoints || []).join(' ')}`)
    .join(' ');
  const hexMatches = guideText.match(/#[0-9a-fA-F]{6}\b/g) || [];
  const supportingHex = hexMatches.find((h) => !used.has(stripHash(h, '')));
  if (supportingHex) {
    const cleanHex = `#${stripHash(supportingHex, '30343B')}`;
    base.push({
      label: 'Warna Pendukung',
      hex: cleanHex,
      fill: stripHash(cleanHex, '30343B'),
    });
    return base;
  }

  base.push({ label: 'Tinta Editorial', hex: '#30343B', fill: '30343B' });
  return base;
}

/**
 * Convert any brand logo URL (data:image/..., Vite asset /assets/..., blob:, or https://)
 * into a clean PNG/JPEG Data URL so both jsPDF and PptxGenJS can embed it reliably.
 */
async function resolveLogoToDataUrl(rawUrl?: string): Promise<string | undefined> {
  if (!rawUrl || !rawUrl.trim()) return undefined;
  const trimmed = rawUrl.trim();

  // Direct PNG/JPEG data URLs work out of the box
  if (/^data:image\/(png|jpeg|jpg);base64,/i.test(trimmed)) {
    return trimmed;
  }

  // Convert SVG/WebP data URLs or regular image URLs via Image -> Canvas -> PNG Data URL
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return trimmed.startsWith('data:image/') ? trimmed : undefined;
  }

  try {
    const dataUrl = await new Promise<string | undefined>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timeout = window.setTimeout(() => resolve(undefined), 4000);
      img.onload = () => {
        window.clearTimeout(timeout);
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(undefined);
            return;
          }
          const ratio = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
          const drawW = (img.naturalWidth || size) * ratio;
          const drawH = (img.naturalHeight || size) * ratio;
          const offsetX = (size - drawW) / 2;
          const offsetY = (size - drawH) / 2;
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(undefined);
        }
      };
      img.onerror = () => {
        window.clearTimeout(timeout);
        resolve(undefined);
      };
      img.src = trimmed;
    });
    if (dataUrl) return dataUrl;
  } catch {
    // Fallback below
  }

  // Fallback fetch -> FileReader
  try {
    const res = await fetch(trimmed);
    if (!res.ok) return undefined;
    const blob = await res.blob();
    return await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

function buildNormalizedDeckContent(
  brand: BrandBrain,
  pal: DeckPalette,
  resolvedLogoDataUrl?: string
): NormalizedDeckContent {
  const vi = getBrandVisualIdentity(brand);
  const fontOpt = getVisualFontOption(vi.fontStyle);
  const firstDoc = brand.knowledgeDocs?.[0];
  const isObeeAcademy =
    brand.id === OBEE_ACADEMY_BRAND_ID ||
    brand.brandName.toLowerCase().includes('obeeacademy');
  const isMediaEditorial =
    !isObeeAcademy &&
    /media\s+(editorial|digital|dunia\s+kerja)|workplace\s+media|jurnal\s+visual|arsip\s+terverifikasi/i.test(
      `${brand.industryNiche} ${brand.usp} ${brand.productDetails}`
    );

  const handle =
    vi.watermarkHandle?.trim() ||
    `@${brand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'brand'}`;
  const website = isObeeAcademy
    ? 'obeeacademy.vercel.app'
    : `instagram.com/${handle.replace(/^@/, '')}`;

  const tagline =
    firstDoc?.taglines?.[0] ||
    smartTrim(brand.usp, 130) ||
    `${brand.brandName} — Strategi, Visual & Pertumbuhan Terukur`;

  const overviewStory =
    firstDoc?.brandStoryAndOverview ||
    `${brand.brandName} bergerak di bidang ${brand.industryNiche}. ${brand.usp}`;

  const parsedPillars = parseContentPillarsFromBrand(brand);
  const parsedRoadmap = parseRoadmapFromBrand(brand);

  const kpis = isObeeAcademy
    ? [
        { value: '120+ Brand', label: 'Rekam jejak praktisi Obeecreatives sejak 2021' },
        { value: '12+ Modul', label: 'Kurikulum siap pakai: Visual, Branding, Closing & Keuangan' },
        { value: '100% Praktik', label: 'Slide live di HP via QR, lembar kerja & bedah karya nyata' },
      ]
    : isMediaEditorial
      ? [
          {
            value: `${parsedPillars.length || 5} Pilar`,
            label: `Arsitektur editorial terstruktur milik ${brand.brandName}`,
          },
          {
            value: `${Math.max(3, brand.showcaseProjects?.length || 4)} Serial`,
            label: 'Rubrik signature & ekosistem produk terdokumentasi',
          },
          {
            value: '100% Rapi',
            label: 'Standar visual, akurasi & panduan redaksi konsisten',
          },
        ]
      : [
          {
            value: `${Math.max(3, brand.showcaseProjects?.length || 3)}+ Proyek`,
            label: 'Portofolio & studi kasus terdokumentasi di Brand Brain',
          },
          {
            value:
              brand.brandMode === 'community'
                ? 'Komunitas'
                : brand.brandMode === 'personal'
                  ? 'Founder'
                  : 'Bisnis',
            label: `Fokus positioning ${brand.brandName}`,
          },
          {
            value: brand.defaultLanguage === 'en' ? 'Global / EN' : 'Indonesia',
            label: 'Standar komunikasi & identitas merek konsisten',
          },
        ];

  const painPoints = (brand.targetAudience?.corePainPoints || []).filter(Boolean).slice(0, 4);
  while (painPoints.length < 4) {
    painPoints.push(
      'Pesan merek belum seragam antar kanal sehingga calon audiens ragu mengambil keputusan.'
    );
  }

  const comparisons = isObeeAcademy
    ? [
        {
          oldWay: 'Seminar teori satu arah — peserta hanya memotret layar proyektor lalu lupa dipraktikkan.',
          ourWay: 'Workshop interaktif via obeeAcademy: slide real-time di HP (QR), lembar kerja, & bedah karya.',
        },
        {
          oldWay: 'Jasa desain murah satuan — terjebak perang harga tanpa sistem strategi & margin tipis.',
          ourWay: 'Model Hybrid: Kelas Praktik & Program In-House Instansi + Pendampingan Studio Kreatif Obeecreatives.',
        },
        {
          oldWay: 'Konten visual estetik saja tanpa arah closing WA, value proposition, atau hitungan HPP.',
          ourWay: 'Kurikulum end-to-end: Foto Produk + Kemasan + Konten + Closing WA + Laporan Keuangan 1 Halaman.',
        },
      ]
    : isMediaEditorial
      ? [
          {
            oldWay: 'Konten klise, sensasional, atau opini satu sisi yang cepat lewat tanpa solusi nyata.',
            ourWay: smartTrim(brand.usp, 165),
          },
          {
            oldWay: 'Identitas visual dan gaya suara berubah-ubah sehingga audiens sulit mengenali karakter akun.',
            ourWay: `Sistem Brand Brain ${brand.brandName}: palet konsisten, tipografi bersih, & guardrail editorial ketat.`,
          },
          {
            oldWay: 'Posting acak tanpa rubrik tetap, jadwal berkelanjutan, atau jalur validasi produk.',
            ourWay: 'Eksekusi terstruktur berbasis pilar konten, serial unggulan, dan peta jalan validasi bertahap.',
          },
        ]
      : [
          {
            oldWay: 'Komunikasi acak tanpa panduan identitas visual & pilar pesan yang jelas.',
            ourWay: `Sistem Brand Brain ${brand.brandName}: visual konsisten, pesan tajam, dan CTA natural.`,
          },
          {
            oldWay: 'Bersaing hanya lewat potongan harga yang menggerus kepercayaan dan margin bisnis.',
            ourWay: smartTrim(brand.usp, 165),
          },
          {
            oldWay: 'Eksekusi terpisah-pisah tanpa evaluasi dampak audiens maupun bisnis yang terukur.',
            ourWay: 'Pendekatan terstruktur berbasis data audiens, studi kasus nyata, dan optimasi berkala.',
          },
        ];

  const rawValues = firstDoc?.brandValues?.length
    ? firstDoc.brandValues.slice(0, 3)
    : [
        'Kualitas & Konsistensi: Menjaga standar eksekusi yang rapi di setiap titik temu audiens.',
        'Berbasis Strategi: Setiap karya visual dan pesan memiliki tujuan pertumbuhan yang terukur.',
        'Dampak Nyata: Fokus pada hasil yang langsung dirasakan oleh audiens dan mitra.',
      ];
  const brandValues = rawValues.map(parseValueItem);

  const audienceSegments = isObeeAcademy
    ? [
        {
          title: 'Segmen B2C · Pemilik UMKM & Tim Konten',
          detail:
            'Founder brand lokal (F&B, kriya, fashion, skincare, jasa) & tim konten usia 23–45 tahun yang ingin menguasai foto produk HP, kemasan, sistem konten, closing WA, & hitung HPP secara mandiri.',
        },
        {
          title: 'Segmen B2B · Institusi, Dinas & Komunitas',
          detail:
            'Dinas Koperasi/UMKM, divisi CSR Bank/BUMN, komunitas kreatif (Gekrafs, TDA, HIPMI), kampus, & inkubator yang membutuhkan program pelatihan UMKM interaktif dengan output lembar kerja terukur.',
        },
        {
          title: 'Segmen Pendampingan · Brand Mapan (Studio)',
          detail:
            'Alumni kelas & pemilik bisnis berkembang yang sudah memahami pentingnya visual/strategi namun membutuhkan pendampingan implementasi terima beres (Brand Blueprint, Photo Direction, & Creative Retainer).',
        },
      ]
    : [
        {
          title: 'Demografi & Fokus Utama',
          detail:
            brand.targetAudience?.demographics ||
            'Pelaku usaha & pengambil keputusan target pasar utama.',
        },
        {
          title: 'Psikografi & Kebutuhan',
          detail:
            brand.targetAudience?.psychographics ||
            'Menghargai kualitas, kejelasan nilai, dan panduan praktis yang membumi.',
        },
        {
          title: 'Pembeda dari Kompetitor',
          detail:
            brand.competitors?.length > 0
              ? `Dibanding ${brand.competitors
                  .slice(0, 2)
                  .map((c) => c.split('(')[0].trim())
                  .join(' & ')}, ${brand.brandName} unggul melalui: ${smartTrim(brand.usp, 180)}`
              : smartTrim(brand.usp, 220),
        },
      ];

  const valueLadder: DeckTier[] = isObeeAcademy
    ? [
        {
          tag: 'TANGGA 1 · B2C',
          title: 'Kelas Publik & Cohort',
          price: 'Rp149K – Rp499K / Bootcamp Rp999K',
          audience: 'Owner UMKM, tim konten internal, kreator pemula',
          items: [
            'Jalur Visual: Foto Produk HP, Strobist, Kemasan & Visual Identity, Sistem Konten 30 Hari',
            'Jalur Omzet (PartnerUp): Value Proposition, Closing Chat WA, Laporan Keuangan 1 Halaman',
            'Praktik langsung via aplikasi obeeAcademy + feedback karya',
          ],
          roleNote: 'Peran: Cashflow rutin, bangun komunitas & bukti sosial',
        },
        {
          tag: 'TANGGA 2 · B2B (MESIN PROFIT)',
          title: 'In-House & Institutional Workshop',
          price: 'Rp5 Jt – Rp50 Jt+ / Program',
          audience: 'Dinas UMKM, CSR Bank/BUMN, Gekrafs, Kampus, Franchise',
          items: [
            'Half-Day Interactive Workshop (3–4 Jam · Rp5–10 Jt)',
            'Full-Day Bootcamp + Bedah Karya Peserta (Rp12–20 Jt)',
            'Program Inkubasi 6 Sesi Seri PartnerUp (Rp25–50 Jt+)',
          ],
          roleNote: 'Peran: Profit utama margin tinggi, terukur output lembar kerja',
        },
        {
          tag: 'TANGGA 3 · HIGH-TICKET STUDIO',
          title: 'Studio Praktisi Obeecreatives',
          price: 'Start Rp3,5 Jt – Rp10 Jt+',
          audience: 'Alumni kelas & brand mapan yang butuh terima beres',
          items: [
            'Brand & Content System Blueprint (Start Rp3,5 Jt)',
            'Commercial Photo Direction & Visual Rebrand (Start Rp5–10 Jt+)',
            'Retainer Creative Direction (Kuota maks. 3–4 klien · Start Rp5 Jt+/bln)',
          ],
          roleNote: 'Peran: Upsell premium tanpa perang harga + portofolio aktif',
        },
      ]
    : (() => {
        const products = firstDoc?.keyProductsOrServices?.length
          ? firstDoc.keyProductsOrServices.slice(0, 3)
          : parseBulletLines(brand.productDetails, 3);
        const stageBadges = isMediaEditorial
          ? ['TAHAP 01 · AUDIENCE', 'TAHAP 02 · LEAD MAGNET', 'TAHAP 03 · PRODUK & MITRA']
          : ['PAKET 01 · ENTRY', 'PAKET 02 · CORE OFFER', 'PAKET 03 · PREMIUM'];
        const stagePriceLabels = isMediaEditorial
          ? ['Konten Organik Gratis', 'Template / Lead Magnet Gratis', 'Produk Digital & Kemitraan']
          : ['Skema Entry / Awal', 'Program Utama', 'Custom / Kemitraan'];

        return [0, 1, 2].map((i) => {
          const rawProd = products[i] || brand.productDetails;
          const titlePart = rawProd.split(/[:–—(]/)[0]?.trim() || `Program Utama 0${i + 1}`;
          const detailPart = rawProd.includes(':')
            ? rawProd.split(':').slice(1).join(':').trim()
            : rawProd;
          const subBullets = detailPart
            .split(/[,;]\s+(?=[A-Z])/)
            .map((x) => x.trim())
            .filter((x) => x.length > 6);

          const items =
            subBullets.length >= 2
              ? subBullets.slice(0, 3)
              : [
                  smartTrim(rawProd, 130),
                  isMediaEditorial
                    ? 'Dirancang konsisten mengikuti standar redaksi & Brand Brain'
                    : 'Pendampingan terstruktur sesuai standar Brand Brain',
                  isMediaEditorial
                    ? 'Terukur lewat metrik Save, Share & umpan balik audiens'
                    : 'Output siap pakai & dapat disesuaikan kebutuhan mitra',
                ];

          return {
            tag: stageBadges[i],
            title: smartTrim(titlePart, 36),
            price: stagePriceLabels[i],
            audience: smartTrim(
              brand.targetAudience?.demographics?.split('.')[0] || 'Audiens & mitra target',
              78
            ),
            items,
            roleNote: `Bagian dari ekosistem nilai ${brand.brandName}`,
          };
        });
      })();

  const curriculumColumns = isObeeAcademy
    ? [
        {
          title: 'Jalur Visual, Fotografi & Konten',
          bullets: [
            'Belajar Foto Produk Dasar dengan Smartphone (Lighting & Komposisi)',
            'Seri Fotografi Strobist Advanced — Product Lighting Mastery',
            'Pentingnya Desain Kemasan & Visual Identity Brand Konsisten',
            'Cara Menulis Caption & Foto Produk yang Bikin Pembeli Langsung Chat',
            'Sistem Konten 30 Hari Anti-Capek (5 Pillars + Workflow AI)',
          ],
        },
        {
          title: 'Jalur Omzet, Penjualan & Keuangan (PartnerUp)',
          bullets: [
            'Sesi 1: Kenapa Pembeli Harus Pilih Kamu? (Value Proposition & Audit Bio)',
            'Sesi 2: Target Penjualan, Margin Ideal & Copywriting Value Proposition',
            'Sesi 3–4: Perbedaan Branding, Marketing, Selling & Karakter Merek',
            'Sesi 5–6: Marketing Kolaborasi & Closing Chat WA + Atasi Keberatan Harga',
            'Laporan Keuangan Praktis UMKM 1 Halaman (Pisah Kas, HPP, Laba Rugi & BEP)',
          ],
        },
      ]
    : [
        {
          title: isMediaEditorial ? 'Arsitektur Redaksi & Mode Produksi' : 'Layanan & Kapabilitas Inti',
          bullets: parseBulletLines(brand.productDetails, 4),
        },
        {
          title: isMediaEditorial ? 'Standar Kualitas & Aturan Eksekusi' : 'Keunggulan & Bukti Eksekusi',
          bullets: (firstDoc?.keyFactsAndProofPoints || [brand.usp]).slice(0, 4),
        },
      ];

  const platformAdvantages = isObeeAcademy
    ? [
        {
          title: 'Slide Real-Time di HP via QR',
          desc: 'Peserta scan QR dan materi sinkron otomatis di HP tanpa repot memotret proyektor.',
        },
        {
          title: 'Lembar Kerja Praktik Langsung',
          desc: 'Setiap peserta wajib menyelesaikan audit bio, caption, skrip WA, atau hitung HPP di kelas.',
        },
        {
          title: 'Polling Live & Papan Tulis',
          desc: 'Interaksi dua arah real-time menjaga fokus kelas besar maupun sesi intensif.',
        },
        {
          title: 'Bedah Karya & Laporan Output',
          desc: 'Karya peserta dibedah langsung oleh mentor praktisi — terukur bagi panitia B2B.',
        },
      ]
    : isMediaEditorial
      ? [
          {
            title: 'Riset & Akurasi Terjaga',
            desc: 'Memisahkan fakta vs opini dan menghindari klaim atau data tanpa sumber jelas.',
          },
          {
            title: 'Identitas Visual Konsisten',
            desc: 'Palet warna, tipografi bersih, dan gaya visual terjaga di Carousel, Reels & Threads.',
          },
          {
            title: 'Produksi 100% Berkelanjutan',
            desc: 'Alur batch production rapi sehingga ritme tayang konsisten tanpa kelelahan.',
          },
          {
            title: 'Orientasi Nilai & Solusi',
            desc: 'Setiap unggahan memberi sudut pandang jernih serta langkah praktis bagi audiens.',
          },
        ]
      : [
          { title: 'Berbasis Riset & Strategi', desc: 'Setiap keputusan kreatif ditopang data audiens dan tujuan bisnis.' },
          { title: 'Standar Visual Konsisten', desc: 'Identitas warna, tipografi, dan gaya foto terjaga di seluruh kanal.' },
          { title: 'Eksekusi Cepat & Rapi', desc: 'Alur kerja kolaboratif dengan timeline dan deliverable yang jelas.' },
          { title: 'Berorientasi Dampak', desc: 'Fokus pada peningkatan kepercayaan, interaksi, dan konversi nyata.' },
        ];

  const caseStudies = (brand.showcaseProjects || []).slice(0, 3).map((p) => ({
    name: p.projectName,
    context: p.clientOrContext,
    impact: p.visualHook,
  }));
  while (caseStudies.length < 3) {
    caseStudies.push({
      name: `Studi Kasus ${brand.brandName} #${caseStudies.length + 1}`,
      context: 'Tambahkan proyek / program unggulan Anda di sini',
      impact: 'Tuliskan kondisi awal, solusi yang diterapkan, dan dampak nyata bagi audiens.',
    });
  }

  const proofPoints = (firstDoc?.keyFactsAndProofPoints || [
    `Identitas visual resmi ${brand.brandName} (${handle})`,
    smartTrim(brand.usp, 140),
  ]).slice(0, 3);

  const contentPillars: DeckPillar[] = isObeeAcademy
    ? [
        { label: 'Bedah Kasus Before–After', pct: 35, desc: 'Audit foto HP, kemasan, chat WA & HPP UMKM' },
        { label: 'Cuplikan Live obeeAcademy', pct: 25, desc: 'Momen QR slide HP, polling live & bedah karya' },
        { label: 'Framework 1 Halaman', pct: 20, desc: 'Checklist kemasan, Grid 3×3, 5 Pillars & BEP' },
        { label: 'Cerita Praktisi (POV)', pct: 10, desc: 'Pengalaman lapangan studio Obeecreatives' },
        { label: 'Jadwal Kelas & B2B Offer', pct: 10, desc: 'Batch kelas publik & slot In-House Workshop' },
      ]
    : parsedPillars.length >= 3
      ? parsedPillars
      : [
          { label: 'Edukatif & Solusi', pct: 35, desc: 'Tips praktis, how-to, dan bedah masalah audiens' },
          { label: 'Bukti Sosial & Portofolio', pct: 25, desc: 'Studi kasus, testimoni, dan transformasi nyata' },
          { label: 'Inspiratif & Nilai Brand', pct: 20, desc: 'Cerita balik layar, misi, dan perspektif praktisi' },
          { label: 'Promosi Soft & Penawaran', pct: 10, desc: 'Undangan konsultasi & katalog layanan utama' },
          { label: 'Interaktif & Komunitas', pct: 10, desc: 'Polling, Q&A, dan diskusi aktif audiens' },
        ];

  const roadmapHeading = isObeeAcademy
    ? 'PETA JALAN AKTIVASI 30 HARI'
    : parsedRoadmap?.heading || 'PETA JALAN AKTIVASI 30 HARI';

  const roadmapSteps = isObeeAcademy
    ? [
        {
          phase: 'MINGGU 1',
          title: 'Rebranding & 3 Pin Carousel',
          detail: 'Aktifkan akun @obeeacademy, bio baru, dan 3 Pin Carousel manifesto + bedah kasus.',
        },
        {
          phase: 'MINGGU 2',
          title: 'Batch Perdana Validasi',
          detail: 'Jalankan 1 workshop tiket ringan via obeeAcademy untuk dokumentasi live & testimoni.',
        },
        {
          phase: 'MINGGU 3',
          title: 'Distribusi Proposal B2B',
          detail: 'Kirim Pitch Deck ini + bukti live kelas ke 10–15 kontak Dinas, CSR, Gekrafs & Kampus.',
        },
        {
          phase: 'MINGGU 4',
          title: 'Ritme Cohort & Upsell Studio',
          detail: 'Buka topik lanjutan PartnerUp + tawarkan slot terbatas Studio Rebrand / Photo Direction.',
        },
      ]
    : parsedRoadmap?.steps || [
        { phase: 'TAHAP 1', title: 'Discovery & Audit', detail: 'Pemetaan masalah, target audiens, dan posisi brand saat ini.' },
        { phase: 'TAHAP 2', title: 'Blueprint Strategi', detail: 'Penyusunan value proposition, pilar konten, dan panduan visual.' },
        { phase: 'TAHAP 3', title: 'Produksi & Implementasi', detail: 'Eksekusi materi kreatif, kampanye, atau publikasi terukur.' },
        { phase: 'TAHAP 4', title: 'Evaluasi & Scale-Up', detail: 'Audit performa berkala dan perluasan program berdampak tinggi.' },
      ];

  const closingCtas = isObeeAcademy
    ? [
        {
          title: '1. Daftar Kelas Publik / Cohort',
          desc: 'Cek jadwal kelas praktik terdekat langsung di obeeacademy.vercel.app.',
        },
        {
          title: '2. Undang In-House Workshop (B2B)',
          desc: 'Diskusikan kebutuhan pelatihan UMKM untuk Dinas, CSR, Bank, Komunitas, atau Kampus.',
        },
        {
          title: '3. Konsultasi Studio Obeecreatives',
          desc: 'Khusus brand yang membutuhkan pendampingan Rebrand, Photo Direction & Content System.',
        },
      ]
    : isMediaEditorial
      ? [
          {
            title: '1. Kolaborasi Konten & Liputan',
            desc: `Diskusikan topik editorial, riset audiens, atau kampanye edukatif bersama ${brand.brandName}.`,
          },
          {
            title: '2. Media Partner & Sponsorship',
            desc: 'Sinergi penempatan brand secara relevan dan beretika di kanal Instagram, Reels & Threads.',
          },
          {
            title: '3. Produk Digital & Toolkit',
            desc: 'Kemitraan distribusi e-book, template produktivitas, atau program pelatihan profesional.',
          },
        ]
      : [
          { title: '1. Sesi Diskusi Kebutuhan (15 Menit)', desc: 'Pemetaan cepat tantangan utama dan target bisnis Anda.' },
          { title: '2. Proposal & Scope Custom', desc: 'Penyesuaian paket, timeline, dan deliverable sesuai anggaran.' },
          { title: '3. Kick-Off Kolaborasi', desc: 'Mulai eksekusi terarah bersama tim praktisi kami.' },
        ];

  const firstDemoSentence =
    brand.targetAudience?.demographics?.split('.')[0]?.trim() || 'audiens target utama';

  return {
    brandName: brand.brandName,
    subtitle: isObeeAcademy
      ? 'by Obeecreatives · Company Profile & Hybrid Pitch Deck'
      : isMediaEditorial
        ? 'Master Brand Brain & Editorial Media Pitch Deck'
        : 'Company Profile & Master Brand Brain Deck',
    handle,
    website,
    year: String(new Date().getFullYear()),
    tagline,
    industryNiche: brand.industryNiche,
    overviewStory,
    kpis,
    painPoints,
    valueProp: brand.usp,
    positioningStatement: isObeeAcademy
      ? 'Satu-satunya akademi UMKM berbasis praktisi studio (fotografi, desain & brand) yang menghadirkan ruang kelas interaktif real-time (obeeacademy.vercel.app) agar peserta pulang membawa karya nyata — bukan sekadar catatan seminar.'
      : `${brand.brandName} hadir untuk ${smartTrim(firstDemoSentence, 120)}. ${smartTrim(brand.usp, 220)}`,
    comparisonRightHeader: isObeeAcademy
      ? `PENDEKATAN ${brand.brandName.toUpperCase()} (MODEL HYBRID)`
      : `PENDEKATAN ${brand.brandName.toUpperCase()} (STANDAR BARU)`,
    comparisons,
    brandValues,
    toneStyle: brand.toneOfVoice?.style || 'Profesional, hangat, lugas, dan berbasis solusi nyata.',
    doUse: (brand.toneOfVoice?.doUse || []).slice(0, 3),
    avoidWords: (brand.toneOfVoice?.avoidWords || []).slice(0, 4),
    audienceSlideTitle: isObeeAcademy
      ? 'Segmen Audiens & Mitra Ideal (B2C, Instansi & Studio)'
      : 'Profil Target Audiens, Psikografi & Posisi Kompetitif',
    audienceSegments,
    isObeeAcademy,
    isMediaEditorial,
    visualGuidelines:
      firstDoc?.visualAndPhotoGuidelines ||
      `Palet utama ${vi.primaryColor}, latar ${vi.secondaryColor}, aksen ${vi.accentColor}, dan tipografi ${fontOpt.label} untuk menjaga konsistensi lintas media.`,
    colorRatioSummary: isObeeAcademy
      ? 'B2C IG & Bedah Karya: 60% Warm Cream + Foto Nyata · 25% Deep Navy · 15% Oranye.  |  B2B Proposal & Deck: 55% Deep Navy · 35% Warm Cream · 10% Oranye & Teal.'
      : `Dominan ${vi.secondaryColor} & ${vi.primaryColor} dengan aksen ${vi.accentColor} untuk sorotan poin penting, highlight subtitle & CTA.`,
    photoDirectionSummary: isObeeAcademy
      ? '1) Before–After foto produk HP nyata   2) Behind-the-Lens tangan praktisi atur lampu/kemasan   3) Suasana Live Class peserta scan QR & bedah karya.'
      : smartTrim(
          firstDoc?.visualAndPhotoGuidelines ||
            'Gunakan dokumentasi autentik berkualitas tinggi yang konsisten dengan palet warna dan karakter brand.',
          260
        ),
    swatches: buildBrandSwatches(brand, pal, isObeeAcademy),
    fontLabel: `${fontOpt.label} (${fontOpt.shortLabel})`,
    layoutLabel:
      vi.layoutStyle === 'bold-split'
        ? 'Bold Split (Header Blok Tegas)'
        : vi.layoutStyle === 'minimal-frame'
          ? 'Minimal Frame (Rapi & Bersih)'
          : 'Editorial Card (Majalah Modern)',
    logoDataUrl:
      resolvedLogoDataUrl || (isObeeAcademy ? generateObeeAcademyLogoDataUrl() : undefined),
    valueLadderSlideTitle: isObeeAcademy
      ? 'Arsitektur 3 Tangga Penawaran (Model Bisnis Hybrid)'
      : isMediaEditorial
        ? 'Ekosistem Program, Serial & Tangga Monetisasi'
        : 'Ekosistem Produk, Layanan & Tangga Nilai',
    valueLadder,
    slide9Kicker: isObeeAcademy
      ? '09 · Kurikulum & Pengalaman Belajar'
      : '09 · Sistem Kerja & Keunggulan Eksekusi',
    slide9Title: isObeeAcademy
      ? 'Struktur Materi & Keunggulan Platform Interaktif'
      : isMediaEditorial
        ? 'Arsitektur Redaksi, Alur Produksi & Standar Kualitas'
        : 'Kapabilitas Inti, Alur Kerja & Standar Eksekusi',
    curriculumColumns,
    platformAdvantages,
    caseStudies,
    proofPoints,
    contentPillars,
    roadmapHeading,
    roadmapSteps,
    closingCtas,
  };
}

function safeFileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'brand'
  );
}

// ============================================================================
// EXPORTER 1: EDITABLE 16:9 POWERPOINT (.PPTX) — PowerPoint / Google Slides / Canva
// ============================================================================
export async function exportBrandDeckPptx(brand: BrandBrain): Promise<string> {
  const pal = resolveDeckPalette(brand);
  const vi = getBrandVisualIdentity(brand);
  const resolvedLogo = await resolveLogoToDataUrl(vi.logoDataUrl);
  const data = buildNormalizedDeckContent(brand, pal, resolvedLogo);

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = data.brandName;
  pptx.company = data.brandName;
  pptx.title = `${data.brandName} — Master Brand Brain & Pitch Deck`;
  pptx.subject = data.subtitle;

  const FONT_HEAD = 'Calibri';
  const FONT_BODY = 'Calibri';
  const TOTAL_SLIDES = 12;

  function addChrome(
    slide: PptxGenJS.Slide,
    pageNum: number,
    kicker: string,
    title: string,
    isDarkSlide = false
  ) {
    slide.background = { color: isDarkSlide ? pal.dark : pal.lightCanvas };

    // Top accent hairline
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.09,
      fill: { color: pal.accent },
      line: { type: 'none' },
    });

    // Kicker
    slide.addText(kicker.toUpperCase(), {
      x: 0.6,
      y: 0.3,
      w: 10.5,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.accent,
      charSpacing: 1.5,
    });

    // Main slide title (Enlarged for readability)
    slide.addText(title, {
      x: 0.6,
      y: 0.6,
      w: 12.13,
      h: 0.64,
      fontFace: FONT_HEAD,
      fontSize: 27,
      bold: true,
      color: isDarkSlide ? pal.inkOnDark : pal.inkDark,
      valign: 'top',
    });

    // Subtle divider line under header
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: 1.28,
      w: 12.13,
      h: 0.018,
      fill: { color: isDarkSlide ? '385478' : pal.border },
      line: { type: 'none' },
    });

    // Footer left & right
    slide.addText(`${data.brandName}  ·  ${data.handle}  ·  ${data.website}`, {
      x: 0.6,
      y: 7.02,
      w: 9.0,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: isDarkSlide ? 'CBD5E1' : pal.inkMuted,
    });
    slide.addText(`${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`, {
      x: 11.4,
      y: 7.02,
      w: 1.33,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11,
      bold: true,
      color: pal.accent,
      align: 'right',
    });
  }

  // --- SLIDE 01: COVER ---
  {
    const s = pptx.addSlide();
    s.background = { color: pal.dark };

    s.addShape(pptx.ShapeType.rect, {
      x: 9.1,
      y: 0,
      w: 4.233,
      h: 7.5,
      fill: { color: pal.lightCanvas },
      line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 8.96,
      y: 0,
      w: 0.14,
      h: 7.5,
      fill: { color: pal.accent },
      line: { type: 'none' },
    });

    if (data.logoDataUrl) {
      try {
        s.addImage({
          data: data.logoDataUrl,
          x: 0.72,
          y: 0.62,
          w: 1.12,
          h: 1.12,
          sizing: { type: 'contain', w: 1.12, h: 1.12 },
        });
      } catch {
        // ignore unsupported image formats
      }
    }

    s.addText('COMPANY PROFILE & MASTER BRAND BRAIN', {
      x: 0.72,
      y: data.logoDataUrl ? 1.98 : 1.1,
      w: 7.9,
      h: 0.36,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.8,
    });

    s.addText(data.brandName, {
      x: 0.72,
      y: data.logoDataUrl ? 2.4 : 1.56,
      w: 7.95,
      h: 1.2,
      fontFace: FONT_HEAD,
      fontSize: data.brandName.length > 18 ? 42 : 52,
      bold: true,
      color: pal.inkOnDark,
    });

    s.addText(data.subtitle, {
      x: 0.72,
      y: data.logoDataUrl ? 3.55 : 2.82,
      w: 7.85,
      h: 0.48,
      fontFace: FONT_BODY,
      fontSize: 18,
      bold: true,
      color: pal.accent,
    });

    s.addText(smartTrim(data.tagline, 190), {
      x: 0.72,
      y: data.logoDataUrl ? 4.2 : 3.5,
      w: 7.8,
      h: 1.45,
      fontFace: FONT_BODY,
      fontSize: 17.5,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.28,
    });

    s.addShape(pptx.ShapeType.rect, {
      x: 0.72,
      y: 6.24,
      w: 7.55,
      h: 0.02,
      fill: { color: '3B577D' },
      line: { type: 'none' },
    });
    s.addText(`${data.handle}   |   ${data.website}   |   Edisi ${data.year}`, {
      x: 0.72,
      y: 6.42,
      w: 7.8,
      h: 0.42,
      fontFace: FONT_BODY,
      fontSize: 13,
      color: 'CBD5E1',
    });

    // Right panel executive summary
    s.addText('FOKUS & EKOSISTEM', {
      x: 9.48,
      y: 0.92,
      w: 3.45,
      h: 0.36,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.accent,
      charSpacing: 1.4,
    });
    s.addText(smartTrim(data.industryNiche, 145), {
      x: 9.48,
      y: 1.32,
      w: 3.45,
      h: 1.35,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: pal.inkDark,
      lineSpacingMultiple: 1.22,
    });

    data.kpis.forEach((kpi, idx) => {
      const y = 2.95 + idx * 1.3;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 9.48,
        y,
        w: 3.42,
        h: 1.12,
        rectRadius: 0.08,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(kpi.value, {
        x: 9.68,
        y: y + 0.12,
        w: 3.02,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 19,
        bold: true,
        color: pal.dark,
      });
      s.addText(smartTrim(kpi.label, 72), {
        x: 9.68,
        y: y + 0.54,
        w: 3.02,
        h: 0.48,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 02: BRAND OVERVIEW & STORY ---
  {
    const s = pptx.addSlide();
    addChrome(s, 2, '02 · Tentang Kami', `Profil Singkat & Latar Belakang ${data.brandName}`);

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.5,
      w: 7.55,
      h: 3.55,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText('KISAH & LATAR BELAKANG', {
      x: 0.88,
      y: 1.72,
      w: 7.0,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(smartTrim(data.overviewStory, 480), {
      x: 0.88,
      y: 2.12,
      w: 7.0,
      h: 2.75,
      fontFace: FONT_BODY,
      fontSize: 15.5,
      color: pal.inkDark,
      lineSpacingMultiple: 1.32,
      valign: 'top',
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.38,
      y: 1.5,
      w: 4.35,
      h: 3.55,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('MANIFESTO UTAMA', {
      x: 8.68,
      y: 1.74,
      w: 3.75,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(`“${smartTrim(data.tagline, 180)}”`, {
      x: 8.68,
      y: 2.22,
      w: 3.75,
      h: 2.55,
      fontFace: FONT_HEAD,
      fontSize: 20,
      bold: true,
      italic: true,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.3,
    });

    data.kpis.forEach((kpi, idx) => {
      const x = 0.6 + idx * 4.14;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 5.26,
        w: 3.85,
        h: 1.54,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 5.26,
        w: 0.11,
        h: 1.54,
        fill: { color: pal.accent },
        line: { type: 'none' },
      });
      s.addText(kpi.value, {
        x: x + 0.26,
        y: 5.42,
        w: 3.42,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 23,
        bold: true,
        color: pal.dark,
      });
      s.addText(kpi.label, {
        x: x + 0.26,
        y: 5.95,
        w: 3.42,
        h: 0.72,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 03: THE PROBLEM ---
  {
    const s = pptx.addSlide();
    addChrome(s, 3, '03 · Masalah Pasar (The Problem)', 'Tantangan Nyata yang Dihadapi Target Pasar Saat Ini');

    data.painPoints.slice(0, 4).forEach((pain, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.2;
      const y = 1.52 + row * 2.66;

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w: 5.93,
        h: 2.42,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.28,
        y: y + 0.24,
        w: 0.62,
        h: 0.46,
        rectRadius: 0.06,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(`0${idx + 1}`, {
        x: x + 0.28,
        y: y + 0.26,
        w: 0.62,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: pal.accent,
        align: 'center',
        valign: 'middle',
      });
      s.addText(`Tantangan Pasar #${idx + 1}`, {
        x: x + 1.04,
        y: y + 0.28,
        w: 4.55,
        h: 0.4,
        fontFace: FONT_HEAD,
        fontSize: 15.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(smartTrim(pain, 240), {
        x: x + 0.28,
        y: y + 0.86,
        w: 5.36,
        h: 1.4,
        fontFace: FONT_BODY,
        fontSize: 14.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.28,
        valign: 'top',
      });
    });
  }

  // --- SLIDE 04: VALUE PROPOSITION & POSITIONING ---
  {
    const s = pptx.addSlide();
    addChrome(s, 4, '04 · Value Proposition & Positioning', 'Solusi, Janji Nilai & Pembeda Utama Kami');

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.48,
      w: 12.13,
      h: 1.72,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('VALUE PROPOSITION & POSITIONING STATEMENT', {
      x: 0.9,
      y: 1.64,
      w: 11.5,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.4,
    });
    s.addText(smartTrim(data.positioningStatement, 290), {
      x: 0.9,
      y: 1.98,
      w: 11.5,
      h: 1.12,
      fontFace: FONT_HEAD,
      fontSize: 15.5,
      bold: true,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.24,
      valign: 'top',
    });

    s.addText('PENDEKATAN LAMA / KONVENSIONAL', {
      x: 0.6,
      y: 3.36,
      w: 5.8,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.inkMuted,
    });
    s.addText(data.comparisonRightHeader, {
      x: 6.86,
      y: 3.36,
      w: 5.87,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.accent,
    });

    data.comparisons.slice(0, 3).forEach((row, idx) => {
      const y = 3.76 + idx * 1.06;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y,
        w: 5.82,
        h: 0.92,
        rectRadius: 0.08,
        fill: { color: 'F1ECE4' },
        line: { color: pal.border, width: 1 },
      });
      s.addText(`✕  ${smartTrim(row.oldWay, 140)}`, {
        x: 0.8,
        y: y + 0.08,
        w: 5.42,
        h: 0.76,
        fontFace: FONT_BODY,
        fontSize: 12.8,
        color: pal.inkMuted,
        valign: 'middle',
      });

      s.addText('→', {
        x: 6.42,
        y: y + 0.2,
        w: 0.44,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 18,
        bold: true,
        color: pal.accent,
        align: 'center',
      });

      s.addShape(pptx.ShapeType.roundRect, {
        x: 6.86,
        y,
        w: 5.87,
        h: 0.92,
        rectRadius: 0.08,
        fill: { color: pal.cardBg },
        line: { color: pal.accent, width: 1.5 },
      });
      s.addText(`✓  ${smartTrim(row.ourWay, 155)}`, {
        x: 7.06,
        y: y + 0.08,
        w: 5.47,
        h: 0.76,
        fontFace: FONT_BODY,
        fontSize: 12.8,
        bold: true,
        color: pal.inkDark,
        valign: 'middle',
      });
    });
  }

  // --- SLIDE 05: BRAND VALUES & TONE OF VOICE ---
  {
    const s = pptx.addSlide();
    addChrome(s, 5, '05 · Nilai Inti & Karakter Suara', 'Brand Values & Panduan Komunikasi (Tone of Voice)');

    data.brandValues.slice(0, 3).forEach((val, idx) => {
      const x = 0.6 + idx * 4.14;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.48,
        w: 3.85,
        h: 1.88,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.48,
        w: 3.85,
        h: 0.09,
        fill: { color: idx === 1 ? pal.accent : pal.dark },
        line: { type: 'none' },
      });
      s.addText(smartTrim(val.title, 36), {
        x: x + 0.22,
        y: 1.7,
        w: 3.41,
        h: 0.4,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: pal.dark,
      });
      s.addText(smartTrim(val.desc, 155), {
        x: x + 0.22,
        y: 2.14,
        w: 3.41,
        h: 1.12,
        fontFace: FONT_BODY,
        fontSize: 12.5,
        color: pal.inkMuted,
        lineSpacingMultiple: 1.24,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 3.54,
      w: 12.13,
      h: 0.94,
      rectRadius: 0.08,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText(`GAYA SUARA (TONE OF VOICE):  ${smartTrim(data.toneStyle, 195)}`, {
      x: 0.86,
      y: 3.64,
      w: 11.6,
      h: 0.74,
      fontFace: FONT_HEAD,
      fontSize: 13.5,
      bold: true,
      color: pal.inkOnDark,
      valign: 'middle',
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 4.66,
      w: 5.93,
      h: 2.2,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: '1A7A62', width: 1.4 },
    });
    s.addText('✓  YANG KAMI GUNAKAN (DO’S)', {
      x: 0.86,
      y: 4.82,
      w: 5.4,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: '1A7A62',
    });
    s.addText(
      (data.doUse.length ? data.doUse : ['Bahasa lugas & berbasis studi kasus nyata'])
        .slice(0, 3)
        .map((d) => `• ${smartTrim(d, 118)}`)
        .join('\n'),
      {
        x: 0.86,
        y: 5.2,
        w: 5.42,
        h: 1.56,
        fontFace: FONT_BODY,
        fontSize: 12.2,
        color: pal.inkDark,
        lineSpacingMultiple: 1.24,
        valign: 'top',
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.8,
      y: 4.66,
      w: 5.93,
      h: 2.2,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: 'C94A38', width: 1.4 },
    });
    s.addText('✕  YANG KAMI HINDARI (DON’TS)', {
      x: 7.06,
      y: 4.82,
      w: 5.4,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: 'C94A38',
    });
    s.addText(
      (data.avoidWords.length ? data.avoidWords : ['Janji bombastis tanpa bukti'])
        .slice(0, 4)
        .map((d) => `• ${smartTrim(d, 98)}`)
        .join('\n'),
      {
        x: 7.06,
        y: 5.2,
        w: 5.42,
        h: 1.56,
        fontFace: FONT_BODY,
        fontSize: 12.2,
        color: pal.inkDark,
        lineSpacingMultiple: 1.24,
        valign: 'top',
      }
    );
  }

  // --- SLIDE 06: TARGET AUDIENCE ---
  {
    const s = pptx.addSlide();
    addChrome(s, 6, '06 · Profil Target Pasar', data.audienceSlideTitle);

    data.audienceSegments.slice(0, 3).forEach((seg, idx) => {
      const x = 0.6 + idx * 4.14;
      const isHighlight = idx === 1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.56,
        w: 3.85,
        h: 5.22,
        rectRadius: 0.12,
        fill: { color: isHighlight ? pal.dark : pal.cardBg },
        line: { color: isHighlight ? pal.accent : pal.border, width: isHighlight ? 1.8 : 1 },
      });
      s.addText(`SEGMEN 0${idx + 1}`, {
        x: x + 0.26,
        y: 1.82,
        w: 3.33,
        h: 0.32,
        fontFace: FONT_HEAD,
        fontSize: 11.5,
        bold: true,
        color: pal.accent,
        charSpacing: 1.4,
      });
      s.addText(seg.title, {
        x: x + 0.26,
        y: 2.18,
        w: 3.33,
        h: 0.78,
        fontFace: FONT_HEAD,
        fontSize: 18,
        bold: true,
        color: isHighlight ? pal.inkOnDark : pal.dark,
      });
      s.addShape(pptx.ShapeType.rect, {
        x: x + 0.26,
        y: 3.04,
        w: 1.2,
        h: 0.06,
        fill: { color: pal.accent },
        line: { type: 'none' },
      });
      s.addText(smartTrim(seg.detail, 310), {
        x: x + 0.26,
        y: 3.26,
        w: 3.33,
        h: 3.35,
        fontFace: FONT_BODY,
        fontSize: 14,
        color: isHighlight ? 'E2E8F0' : pal.inkDark,
        lineSpacingMultiple: 1.32,
        valign: 'top',
      });
    });
  }

  // --- SLIDE 07: VISUAL IDENTITY GUIDELINES ---
  {
    const s = pptx.addSlide();
    addChrome(
      s,
      7,
      '07 · Identitas Visual',
      data.isObeeAcademy
        ? 'Sistem Warna, Aturan Porsi B2C vs B2B & Standar Fotografi'
        : 'Panduan Warna, Tipografi & Arahan Estetika Merek'
    );

    data.swatches.forEach((sw, idx) => {
      const x = 0.6 + idx * 3.09;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.5,
        w: 2.86,
        h: 2.12,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.18,
        y: 1.66,
        w: 2.5,
        h: 1.06,
        rectRadius: 0.08,
        fill: { color: sw.fill },
        line: { color: pal.border, width: 0.75 },
      });
      s.addText(sw.label, {
        x: x + 0.18,
        y: 2.84,
        w: 2.5,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 12.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(sw.hex.toUpperCase(), {
        x: x + 0.18,
        y: 3.18,
        w: 2.5,
        h: 0.32,
        fontFace: 'Courier New',
        fontSize: 13,
        bold: true,
        color: pal.inkMuted,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 3.84,
      w: 5.93,
      h: 2.98,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText('LOGO, TIPOGRAFI & IDENTITAS', {
      x: 0.86,
      y: 4.04,
      w: 5.4,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    if (data.logoDataUrl) {
      try {
        s.addImage({
          data: data.logoDataUrl,
          x: 0.86,
          y: 4.48,
          w: 1.35,
          h: 1.35,
          sizing: { type: 'contain', w: 1.35, h: 1.35 },
        });
      } catch {
        // Ignore invalid logo payload
      }
    }
    const specX = data.logoDataUrl ? 2.4 : 0.86;
    const specW = data.logoDataUrl ? 3.92 : 5.4;
    s.addText(
      [
        `Tipografi: ${data.fontLabel}`,
        `Layout Poster: ${data.layoutLabel}`,
        `Watermark: ${data.handle}`,
        `Platform: ${data.website}`,
      ].join('\n'),
      {
        x: specX,
        y: 4.46,
        w: specW,
        h: 2.2,
        fontFace: FONT_BODY,
        fontSize: 13.5,
        color: pal.inkDark,
        lineSpacingMultiple: 1.38,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 6.8,
      y: 3.84,
      w: 5.93,
      h: 2.98,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('ATURAN PORSI WARNA', {
      x: 7.06,
      y: 4.04,
      w: 5.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.1,
    });
    s.addText(smartTrim(data.colorRatioSummary, 190), {
      x: 7.06,
      y: 4.38,
      w: 5.4,
      h: 0.9,
      fontFace: FONT_BODY,
      fontSize: 12.8,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.28,
    });
    s.addText('ARAHAN VISUAL & PRODUKSI', {
      x: 7.06,
      y: 5.32,
      w: 5.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.1,
    });
    s.addText(smartTrim(data.photoDirectionSummary, 240), {
      x: 7.06,
      y: 5.66,
      w: 5.4,
      h: 1.05,
      fontFace: FONT_BODY,
      fontSize: 12.2,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.26,
    });
  }

  // --- SLIDE 08: VALUE LADDER ---
  {
    const s = pptx.addSlide();
    addChrome(s, 8, '08 · Ekosistem Produk & Layanan', data.valueLadderSlideTitle);

    data.valueLadder.slice(0, 3).forEach((tier, idx) => {
      const x = 0.6 + idx * 4.14;
      const featured = idx === 1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.5,
        w: 3.85,
        h: 5.32,
        rectRadius: 0.12,
        fill: { color: featured ? pal.dark : pal.cardBg },
        line: { color: featured ? pal.accent : pal.border, width: featured ? 2 : 1 },
      });

      s.addText(tier.tag, {
        x: x + 0.24,
        y: 1.72,
        w: 3.37,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: pal.accent,
        charSpacing: 1.1,
      });
      s.addText(tier.title, {
        x: x + 0.24,
        y: 2.04,
        w: 3.37,
        h: 0.62,
        fontFace: FONT_HEAD,
        fontSize: 17.5,
        bold: true,
        color: featured ? pal.inkOnDark : pal.dark,
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: x + 0.24,
        y: 2.72,
        w: 3.37,
        h: 0.46,
        rectRadius: 0.06,
        fill: { color: featured ? pal.accent : pal.lightCanvas },
        line: { type: 'none' },
      });
      s.addText(tier.price, {
        x: x + 0.3,
        y: 2.75,
        w: 3.25,
        h: 0.4,
        fontFace: FONT_HEAD,
        fontSize: 12.2,
        bold: true,
        color: featured ? pal.inkOnAccent : pal.dark,
        align: 'center',
        valign: 'middle',
      });

      s.addText(`Target: ${tier.audience}`, {
        x: x + 0.24,
        y: 3.28,
        w: 3.37,
        h: 0.52,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        italic: true,
        color: featured ? 'CBD5E1' : pal.inkMuted,
      });

      s.addText(tier.items.map((it) => `• ${smartTrim(it, 110)}`).join('\n'), {
        x: x + 0.24,
        y: 3.84,
        w: 3.37,
        h: 2.28,
        fontFace: FONT_BODY,
        fontSize: 12.2,
        color: featured ? 'F1F5F9' : pal.inkDark,
        lineSpacingMultiple: 1.25,
        valign: 'top',
      });

      s.addText(tier.roleNote, {
        x: x + 0.24,
        y: 6.22,
        w: 3.37,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: pal.accent,
        valign: 'bottom',
      });
    });
  }

  // --- SLIDE 09: SYSTEM & CAPABILITIES ---
  {
    const s = pptx.addSlide();
    addChrome(s, 9, data.slide9Kicker, data.slide9Title);

    data.curriculumColumns.slice(0, 2).forEach((col, idx) => {
      const x = 0.6 + idx * 6.2;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.48,
        w: 5.93,
        h: 3.26,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(col.title, {
        x: x + 0.26,
        y: 1.66,
        w: 5.4,
        h: 0.4,
        fontFace: FONT_HEAD,
        fontSize: 15.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(col.bullets.slice(0, 4).map((b) => `• ${smartTrim(b, 118)}`).join('\n'), {
        x: x + 0.26,
        y: 2.12,
        w: 5.4,
        h: 2.48,
        fontFace: FONT_BODY,
        fontSize: 12.6,
        color: pal.inkDark,
        lineSpacingMultiple: 1.28,
        valign: 'top',
      });
    });

    data.platformAdvantages.slice(0, 4).forEach((adv, idx) => {
      const x = 0.6 + idx * 3.09;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 4.94,
        w: 2.86,
        h: 1.9,
        rectRadius: 0.1,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(adv.title, {
        x: x + 0.2,
        y: 5.1,
        w: 2.46,
        h: 0.5,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: pal.accent,
      });
      s.addText(smartTrim(adv.desc, 120), {
        x: x + 0.2,
        y: 5.66,
        w: 2.46,
        h: 1.08,
        fontFace: FONT_BODY,
        fontSize: 11.8,
        color: 'E2E8F0',
        lineSpacingMultiple: 1.24,
      });
    });
  }

  // --- SLIDE 10: PORTFOLIO, CASE STUDIES & PROOF ---
  {
    const s = pptx.addSlide();
    addChrome(s, 10, '10 · Portofolio & Bukti Dampak', 'Rekam Jejak Nyata & Program Unggulan');

    data.caseStudies.slice(0, 3).forEach((cs, idx) => {
      const x = 0.6 + idx * 4.14;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.5,
        w: 3.85,
        h: 3.68,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addText(`UNGGULAN 0${idx + 1}`, {
        x: x + 0.24,
        y: 1.68,
        w: 3.37,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: pal.accent,
        charSpacing: 1.2,
      });
      s.addText(smartTrim(cs.name, 72), {
        x: x + 0.24,
        y: 2.0,
        w: 3.37,
        h: 0.84,
        fontFace: FONT_HEAD,
        fontSize: 15.5,
        bold: true,
        color: pal.dark,
      });
      s.addText(smartTrim(cs.context, 92), {
        x: x + 0.24,
        y: 2.86,
        w: 3.37,
        h: 0.52,
        fontFace: FONT_HEAD,
        fontSize: 11.5,
        bold: true,
        color: '1A7A62',
      });
      s.addText(smartTrim(cs.impact, 210), {
        x: x + 0.24,
        y: 3.44,
        w: 3.37,
        h: 1.6,
        fontFace: FONT_BODY,
        fontSize: 12.8,
        color: pal.inkDark,
        lineSpacingMultiple: 1.26,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 5.38,
      w: 12.13,
      h: 1.46,
      rectRadius: 0.1,
      fill: { color: pal.dark },
      line: { type: 'none' },
    });
    s.addText('BUKTI KREDIBILITAS UTAMA', {
      x: 0.88,
      y: 5.52,
      w: 11.5,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 11.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });
    s.addText(data.proofPoints.slice(0, 3).map((pt) => `✓  ${smartTrim(pt, 130)}`).join('   ·   '), {
      x: 0.88,
      y: 5.84,
      w: 11.55,
      h: 0.9,
      fontFace: FONT_BODY,
      fontSize: 12.2,
      color: pal.inkOnDark,
      lineSpacingMultiple: 1.26,
    });
  }

  // --- SLIDE 11: CONTENT PILLARS & ROADMAP ---
  {
    const s = pptx.addSlide();
    const pillarCount = Math.min(6, data.contentPillars.length);
    addChrome(
      s,
      11,
      '11 · Strategi Konten & Aktivasi',
      `${pillarCount} Pilar Konten & Peta Jalan Implementasi`
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.5,
      w: 5.93,
      h: 5.34,
      rectRadius: 0.1,
      fill: { color: pal.cardBg },
      line: { color: pal.border, width: 1 },
    });
    s.addText(`KOMPOSISI ${pillarCount} PILAR KONTEN`, {
      x: 0.86,
      y: 1.68,
      w: 5.4,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    const isSixPillars = pillarCount >= 6;
    const rowStep = isSixPillars ? 0.78 : 0.92;
    data.contentPillars.slice(0, 6).forEach((pillar, idx) => {
      const y = 2.08 + idx * rowStep;
      s.addText(`${smartTrim(pillar.label, 38)}  (${pillar.pct}%)`, {
        x: 0.86,
        y,
        w: 5.4,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: isSixPillars ? 12.2 : 13,
        bold: true,
        color: pal.dark,
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.86,
        y: y + 0.3,
        w: 5.4,
        h: 0.13,
        rectRadius: 0.05,
        fill: { color: 'ECE5DA' },
        line: { type: 'none' },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.86,
        y: y + 0.3,
        w: Math.max(0.45, (5.4 * Math.min(100, pillar.pct)) / 100),
        h: 0.13,
        rectRadius: 0.05,
        fill: { color: idx % 2 === 0 ? pal.dark : pal.accent },
        line: { type: 'none' },
      });
      s.addText(smartTrim(pillar.desc, 84), {
        x: 0.86,
        y: y + 0.45,
        w: 5.4,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: isSixPillars ? 10.8 : 11.5,
        color: pal.inkMuted,
      });
    });

    s.addText(data.roadmapHeading, {
      x: 6.8,
      y: 1.54,
      w: 5.93,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    data.roadmapSteps.slice(0, 4).forEach((step, idx) => {
      const y = 1.96 + idx * 1.23;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 6.8,
        y,
        w: 5.93,
        h: 1.1,
        rectRadius: 0.1,
        fill: { color: pal.cardBg },
        line: { color: pal.border, width: 1 },
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 6.98,
        y: y + 0.18,
        w: 1.38,
        h: 0.38,
        rectRadius: 0.06,
        fill: { color: pal.dark },
        line: { type: 'none' },
      });
      s.addText(smartTrim(step.phase, 14), {
        x: 6.98,
        y: y + 0.2,
        w: 1.38,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 10.5,
        bold: true,
        color: pal.accent,
        align: 'center',
        valign: 'middle',
      });
      s.addText(smartTrim(step.title, 34), {
        x: 8.5,
        y: y + 0.14,
        w: 4.05,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 14,
        bold: true,
        color: pal.dark,
      });
      s.addText(smartTrim(step.detail, 128), {
        x: 8.5,
        y: y + 0.5,
        w: 4.05,
        h: 0.52,
        fontFace: FONT_BODY,
        fontSize: 11.8,
        color: pal.inkMuted,
      });
    });
  }

  // --- SLIDE 12: CLOSING & CONTACT ---
  {
    const s = pptx.addSlide();
    addChrome(s, 12, '12 · Mari Berkolaborasi', `Langkah Selanjutnya Bersama ${data.brandName}`, true);

    data.closingCtas.slice(0, 3).forEach((cta, idx) => {
      const x = 0.6 + idx * 4.14;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y: 1.66,
        w: 3.85,
        h: 2.48,
        rectRadius: 0.12,
        fill: { color: '243E63' },
        line: { color: pal.accent, width: 1.4 },
      });
      s.addText(cta.title, {
        x: x + 0.26,
        y: 1.9,
        w: 3.33,
        h: 0.62,
        fontFace: FONT_HEAD,
        fontSize: 16,
        bold: true,
        color: pal.accent,
      });
      s.addText(cta.desc, {
        x: x + 0.26,
        y: 2.58,
        w: 3.33,
        h: 1.35,
        fontFace: FONT_BODY,
        fontSize: 13.5,
        color: pal.inkOnDark,
        lineSpacingMultiple: 1.3,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 4.44,
      w: 12.13,
      h: 2.34,
      rectRadius: 0.12,
      fill: { color: pal.lightCanvas },
      line: { type: 'none' },
    });
    s.addText('KONTAK RESMI (SILAKAN SESUAIKAN NOMOR WA / EMAIL ANDA)', {
      x: 0.92,
      y: 4.68,
      w: 11.5,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: pal.accent,
      charSpacing: 1.2,
    });

    const contactPairs = [
      `Website / Platform:  https://${data.website}`,
      `Instagram / Threads:  ${data.handle}`,
      `WhatsApp Bisnis:  +62 8xx-xxxx-xxxx  (Edit di sini)`,
      `Email Resmi:  halo@${safeFileSlug(data.brandName).replace(/-/g, '')}.com`,
    ];
    contactPairs.forEach((line, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      s.addText(line, {
        x: 0.92 + col * 5.85,
        y: 5.18 + row * 0.66,
        w: 5.65,
        h: 0.48,
        fontFace: FONT_HEAD,
        fontSize: 14.5,
        bold: idx < 2,
        color: pal.inkDark,
      });
    });
  }

  const fileName = `${safeFileSlug(data.brandName)}-company-profile-pitch-deck.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}

// ============================================================================
// EXPORTER 2: PRINT-READY 16:9 PDF (.PDF) — Crisp Hairline Borders & Larger Fonts
// ============================================================================
export async function exportBrandDeckPdf(brand: BrandBrain): Promise<string> {
  const pal = resolveDeckPalette(brand);
  const vi = getBrandVisualIdentity(brand);
  const resolvedLogo = await resolveLogoToDataUrl(vi.logoDataUrl);
  const data = buildNormalizedDeckContent(brand, pal, resolvedLogo);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [13.333, 7.5],
  });

  const TOTAL_SLIDES = 12;
  const CARD_LINE_W = 0.016; // Crisp ~1.15pt border (fixes giant 0.2in default jsPDF border!)
  const ACCENT_LINE_W = 0.026; // Clean ~1.9pt accent border

  function setFill(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setFillColor(r, g, b);
  }
  function setDraw(hex: string, width = CARD_LINE_W) {
    const [r, g, b] = hexToRgb(hex);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(width);
  }
  function setTextColorHex(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    doc.setTextColor(r, g, b);
  }

  /**
   * Draw clean Latin-1 sanitized wrapped text and return the Y coordinate right below
   * the last rendered line so stacked blocks never collide.
   */
  function drawWrapped(
    text: string,
    x: number,
    y: number,
    maxW: number,
    fontSize: number,
    colorHex: string,
    options?: {
      bold?: boolean;
      italic?: boolean;
      maxLines?: number;
      lineHeightFactor?: number;
      align?: 'left' | 'center' | 'right';
    }
  ): number {
    const clean = sanitizePdfText(text);
    const style =
      options?.bold && options?.italic
        ? 'bolditalic'
        : options?.bold
          ? 'bold'
          : options?.italic
            ? 'italic'
            : 'normal';
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    setTextColorHex(colorHex);

    const lines = doc.splitTextToSize(clean, maxW) as string[];
    const limited = options?.maxLines ? lines.slice(0, options.maxLines) : lines;
    // Append '...' gracefully if clipped by maxLines
    if (options?.maxLines && lines.length > options.maxLines && limited.length > 0) {
      const last = limited[limited.length - 1];
      if (!last.endsWith('...')) {
        limited[limited.length - 1] = `${last.replace(/[\s.,;:\-]+$/, '').slice(0, Math.max(8, last.length - 3))}...`;
      }
    }
    const lh = (fontSize / 72) * (options?.lineHeightFactor ?? 1.32);
    limited.forEach((line, idx) => {
      doc.text(line, x, y + idx * lh, { align: options?.align || 'left' });
    });
    return y + limited.length * lh;
  }

  function drawChrome(pageNum: number, kicker: string, title: string, isDarkSlide = false) {
    if (pageNum > 1) doc.addPage([13.333, 7.5], 'landscape');
    setFill(isDarkSlide ? pal.dark : pal.lightCanvas);
    doc.rect(0, 0, 13.333, 7.5, 'F');

    setFill(pal.accent);
    doc.rect(0, 0, 13.333, 0.09, 'F');

    drawWrapped(kicker.toUpperCase(), 0.6, 0.48, 10.5, 11.5, pal.accent, { bold: true });
    drawWrapped(title, 0.6, 0.96, 12.13, 25, isDarkSlide ? pal.inkOnDark : pal.inkDark, {
      bold: true,
      maxLines: 1,
    });

    setFill(isDarkSlide ? '385478' : pal.border);
    doc.rect(0.6, 1.24, 12.13, 0.016, 'F');

    drawWrapped(
      `${data.brandName}  ·  ${data.handle}  ·  ${data.website}`,
      0.6,
      7.22,
      9.4,
      10.5,
      isDarkSlide ? 'CBD5E1' : pal.inkMuted
    );
    drawWrapped(
      `${String(pageNum).padStart(2, '0')} / ${TOTAL_SLIDES}`,
      12.73,
      7.22,
      1.4,
      11,
      pal.accent,
      { bold: true, align: 'right' }
    );
  }

  // --- SLIDE 01: COVER ---
  setFill(pal.dark);
  doc.rect(0, 0, 13.333, 7.5, 'F');
  setFill(pal.lightCanvas);
  doc.rect(9.1, 0, 4.233, 7.5, 'F');
  setFill(pal.accent);
  doc.rect(8.96, 0, 0.14, 7.5, 'F');

  let coverLogoRendered = false;
  if (data.logoDataUrl) {
    try {
      const fmt = data.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(data.logoDataUrl, fmt, 0.72, 0.65, 1.08, 1.08);
      coverLogoRendered = true;
    } catch {
      coverLogoRendered = false;
    }
  }

  drawWrapped(
    'COMPANY PROFILE & MASTER BRAND BRAIN',
    0.72,
    coverLogoRendered ? 2.18 : 1.42,
    7.9,
    12,
    pal.accent,
    { bold: true }
  );
  const titleAfterY = drawWrapped(
    data.brandName,
    0.72,
    coverLogoRendered ? 2.98 : 2.3,
    7.95,
    data.brandName.length > 18 ? 40 : 48,
    pal.inkOnDark,
    { bold: true, maxLines: 2, lineHeightFactor: 1.12 }
  );
  const subAfterY = drawWrapped(
    data.subtitle,
    0.72,
    Math.max(coverLogoRendered ? 3.55 : 2.95, titleAfterY + 0.08),
    7.85,
    17,
    pal.accent,
    { bold: true, maxLines: 2 }
  );
  drawWrapped(
    smartTrim(data.tagline, 190),
    0.72,
    subAfterY + 0.24,
    7.8,
    16.5,
    'E2E8F0',
    { maxLines: 4, lineHeightFactor: 1.38 }
  );

  setFill('3B577D');
  doc.rect(0.72, 6.22, 7.55, 0.02, 'F');
  drawWrapped(
    `${data.handle}   |   ${data.website}   |   Edisi ${data.year}`,
    0.72,
    6.62,
    7.8,
    12.5,
    'CBD5E1'
  );

  drawWrapped('FOKUS & EKOSISTEM', 9.48, 1.12, 3.45, 11.5, pal.accent, { bold: true });
  drawWrapped(smartTrim(data.industryNiche, 145), 9.48, 1.5, 3.42, 14.5, pal.inkDark, {
    bold: true,
    maxLines: 4,
    lineHeightFactor: 1.28,
  });

  data.kpis.forEach((kpi, idx) => {
    const y = 2.95 + idx * 1.3;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(9.48, y, 3.42, 1.12, 0.08, 0.08, 'FD');
    drawWrapped(kpi.value, 9.68, y + 0.38, 3.02, 18, pal.dark, { bold: true, maxLines: 1 });
    drawWrapped(smartTrim(kpi.label, 72), 9.68, y + 0.68, 3.02, 11, pal.inkMuted, {
      maxLines: 2,
      lineHeightFactor: 1.28,
    });
  });

  // --- SLIDE 02: OVERVIEW ---
  drawChrome(2, '02 · Tentang Kami', `Profil Singkat & Latar Belakang ${data.brandName}`);
  setFill(pal.cardBg);
  setDraw(pal.border, CARD_LINE_W);
  doc.roundedRect(0.6, 1.48, 7.55, 3.55, 0.1, 0.1, 'FD');
  drawWrapped('KISAH & LATAR BELAKANG', 0.88, 1.86, 7.0, 12, pal.accent, { bold: true });
  drawWrapped(smartTrim(data.overviewStory, 480), 0.88, 2.26, 7.0, 14.5, pal.inkDark, {
    maxLines: 9,
    lineHeightFactor: 1.38,
  });

  setFill(pal.dark);
  doc.roundedRect(8.38, 1.48, 4.35, 3.55, 0.1, 0.1, 'F');
  drawWrapped('MANIFESTO UTAMA', 8.68, 1.86, 3.75, 12, pal.accent, { bold: true });
  drawWrapped(`"${smartTrim(data.tagline, 180)}"`, 8.68, 2.38, 3.75, 19, pal.inkOnDark, {
    bold: true,
    italic: true,
    maxLines: 6,
    lineHeightFactor: 1.36,
  });

  data.kpis.forEach((kpi, idx) => {
    const x = 0.6 + idx * 4.14;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, 5.24, 3.85, 1.54, 0.1, 0.1, 'FD');
    setFill(pal.accent);
    doc.rect(x, 5.24, 0.11, 1.54, 'F');
    drawWrapped(kpi.value, x + 0.26, 5.72, 3.42, 21, pal.dark, { bold: true, maxLines: 1 });
    drawWrapped(kpi.label, x + 0.26, 6.1, 3.42, 12, pal.inkMuted, {
      maxLines: 2,
      lineHeightFactor: 1.3,
    });
  });

  // --- SLIDE 03: THE PROBLEM ---
  drawChrome(3, '03 · Masalah Pasar (The Problem)', 'Tantangan Nyata yang Dihadapi Target Pasar Saat Ini');
  data.painPoints.slice(0, 4).forEach((pain, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 6.2;
    const y = 1.5 + row * 2.66;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, y, 5.93, 2.42, 0.1, 0.1, 'FD');
    setFill(pal.dark);
    doc.roundedRect(x + 0.28, y + 0.24, 0.6, 0.44, 0.06, 0.06, 'F');
    drawWrapped(`0${idx + 1}`, x + 0.58, y + 0.52, 0.6, 14, pal.accent, {
      bold: true,
      align: 'center',
    });
    drawWrapped(`Tantangan Pasar #${idx + 1}`, x + 1.02, y + 0.52, 4.55, 15, pal.dark, {
      bold: true,
      maxLines: 1,
    });
    drawWrapped(smartTrim(pain, 240), x + 0.28, y + 1.02, 5.36, 13.8, pal.inkDark, {
      maxLines: 5,
      lineHeightFactor: 1.36,
    });
  });

  // --- SLIDE 04: VALUE PROPOSITION & POSITIONING ---
  drawChrome(4, '04 · Value Proposition & Positioning', 'Solusi, Janji Nilai & Pembeda Utama Kami');
  setFill(pal.dark);
  doc.roundedRect(0.6, 1.46, 12.13, 1.72, 0.1, 0.1, 'F');
  drawWrapped('VALUE PROPOSITION & POSITIONING STATEMENT', 0.9, 1.8, 11.5, 11, pal.accent, {
    bold: true,
  });
  drawWrapped(smartTrim(data.positioningStatement, 290), 0.9, 2.18, 11.5, 14.5, pal.inkOnDark, {
    bold: true,
    maxLines: 3,
    lineHeightFactor: 1.34,
  });

  drawWrapped('PENDEKATAN LAMA / KONVENSIONAL', 0.6, 3.52, 5.8, 11.5, pal.inkMuted, { bold: true });
  drawWrapped(data.comparisonRightHeader, 6.86, 3.52, 5.87, 11.5, pal.accent, { bold: true });

  data.comparisons.slice(0, 3).forEach((row, idx) => {
    const y = 3.74 + idx * 1.06;
    setFill('F1ECE4');
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(0.6, y, 5.82, 0.92, 0.08, 0.08, 'FD');
    drawWrapped(`X  ${smartTrim(row.oldWay, 135)}`, 0.8, y + 0.34, 5.42, 12, pal.inkMuted, {
      maxLines: 3,
      lineHeightFactor: 1.28,
    });

    drawWrapped('->', 6.64, y + 0.52, 0.4, 15, pal.accent, { bold: true, align: 'center' });

    setFill(pal.cardBg);
    setDraw(pal.accent, ACCENT_LINE_W);
    doc.roundedRect(6.86, y, 5.87, 0.92, 0.08, 0.08, 'FD');
    drawWrapped(`+  ${smartTrim(row.ourWay, 148)}`, 7.06, y + 0.34, 5.47, 12.2, pal.inkDark, {
      bold: true,
      maxLines: 3,
      lineHeightFactor: 1.28,
    });
  });

  // --- SLIDE 05: BRAND VALUES & TONE OF VOICE ---
  drawChrome(5, '05 · Nilai Inti & Karakter Suara', 'Brand Values & Panduan Komunikasi (Tone of Voice)');
  data.brandValues.slice(0, 3).forEach((val, idx) => {
    const x = 0.6 + idx * 4.14;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, 1.46, 3.85, 1.88, 0.1, 0.1, 'FD');
    setFill(idx === 1 ? pal.accent : pal.dark);
    doc.rect(x, 1.46, 3.85, 0.09, 'F');
    const titleEnd = drawWrapped(smartTrim(val.title, 36), x + 0.22, 1.86, 3.41, 14.5, pal.dark, {
      bold: true,
      maxLines: 2,
      lineHeightFactor: 1.2,
    });
    drawWrapped(smartTrim(val.desc, 155), x + 0.22, titleEnd + 0.08, 3.41, 12, pal.inkMuted, {
      maxLines: 4,
      lineHeightFactor: 1.28,
    });
  });

  setFill(pal.dark);
  doc.roundedRect(0.6, 3.52, 12.13, 0.94, 0.08, 0.08, 'F');
  drawWrapped(`GAYA SUARA (TONE OF VOICE):  ${smartTrim(data.toneStyle, 185)}`, 0.86, 3.88, 11.6, 12.8, pal.inkOnDark, {
    bold: true,
    maxLines: 2,
    lineHeightFactor: 1.35,
  });

  setFill(pal.cardBg);
  setDraw('1A7A62', ACCENT_LINE_W);
  doc.roundedRect(0.6, 4.64, 5.93, 2.22, 0.1, 0.1, 'FD');
  drawWrapped("YANG KAMI GUNAKAN (DO'S)", 0.86, 4.98, 5.4, 12, '1A7A62', { bold: true });
  drawWrapped(
    (data.doUse.length ? data.doUse : ['Bahasa lugas & berbasis studi kasus nyata'])
      .slice(0, 3)
      .map((d) => `- ${smartTrim(d, 108)}`)
      .join('\n'),
    0.86,
    5.32,
    5.42,
    11.6,
    pal.inkDark,
    { maxLines: 6, lineHeightFactor: 1.34 }
  );

  setFill(pal.cardBg);
  setDraw('C94A38', ACCENT_LINE_W);
  doc.roundedRect(6.8, 4.64, 5.93, 2.22, 0.1, 0.1, 'FD');
  drawWrapped("YANG KAMI HINDARI (DON'TS)", 7.06, 4.98, 5.4, 12, 'C94A38', { bold: true });
  drawWrapped(
    (data.avoidWords.length ? data.avoidWords : ['Janji bombastis tanpa bukti'])
      .slice(0, 4)
      .map((d) => `- ${smartTrim(d, 90)}`)
      .join('\n'),
    7.06,
    5.32,
    5.42,
    11.6,
    pal.inkDark,
    { maxLines: 6, lineHeightFactor: 1.34 }
  );

  // --- SLIDE 06: TARGET AUDIENCE ---
  drawChrome(6, '06 · Profil Target Pasar', data.audienceSlideTitle);
  data.audienceSegments.slice(0, 3).forEach((seg, idx) => {
    const x = 0.6 + idx * 4.14;
    const isHighlight = idx === 1;
    setFill(isHighlight ? pal.dark : pal.cardBg);
    setDraw(isHighlight ? pal.accent : pal.border, isHighlight ? ACCENT_LINE_W : CARD_LINE_W);
    doc.roundedRect(x, 1.54, 3.85, 5.22, 0.12, 0.12, 'FD');
    drawWrapped(`SEGMEN 0${idx + 1}`, x + 0.26, 1.96, 3.33, 11, pal.accent, { bold: true });
    const titleEnd = drawWrapped(seg.title, x + 0.26, 2.34, 3.33, 17, isHighlight ? pal.inkOnDark : pal.dark, {
      bold: true,
      maxLines: 2,
      lineHeightFactor: 1.22,
    });
    const barY = Math.max(2.92, titleEnd + 0.06);
    setFill(pal.accent);
    doc.rect(x + 0.26, barY, 1.2, 0.055, 'F');
    drawWrapped(smartTrim(seg.detail, 300), x + 0.26, barY + 0.36, 3.33, 13.2, isHighlight ? 'E2E8F0' : pal.inkDark, {
      maxLines: 10,
      lineHeightFactor: 1.38,
    });
  });

  // --- SLIDE 07: VISUAL IDENTITY ---
  drawChrome(
    7,
    '07 · Identitas Visual',
    data.isObeeAcademy
      ? 'Sistem Warna, Aturan Porsi B2C vs B2B & Standar Fotografi'
      : 'Panduan Warna, Tipografi & Arahan Estetika Merek'
  );
  data.swatches.forEach((sw, idx) => {
    const x = 0.6 + idx * 3.09;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, 1.48, 2.86, 2.12, 0.1, 0.1, 'FD');
    setFill(sw.fill);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x + 0.18, 1.64, 2.5, 1.06, 0.08, 0.08, 'FD');
    drawWrapped(sw.label, x + 0.18, 3.02, 2.5, 12, pal.dark, { bold: true, maxLines: 1 });
    drawWrapped(sw.hex.toUpperCase(), x + 0.18, 3.36, 2.5, 12.5, pal.inkMuted, { bold: true });
  });

  setFill(pal.cardBg);
  setDraw(pal.border, CARD_LINE_W);
  doc.roundedRect(0.6, 3.82, 5.93, 2.98, 0.1, 0.1, 'FD');
  drawWrapped('LOGO, TIPOGRAFI & IDENTITAS', 0.86, 4.18, 5.4, 11.5, pal.accent, { bold: true });
  let pdfLogoLoaded = false;
  if (data.logoDataUrl) {
    try {
      const fmt = data.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(data.logoDataUrl, fmt, 0.86, 4.46, 1.3, 1.3);
      pdfLogoLoaded = true;
    } catch {
      pdfLogoLoaded = false;
    }
  }
  drawWrapped(
    [
      `Tipografi: ${data.fontLabel}`,
      `Layout: ${data.layoutLabel}`,
      `Watermark: ${data.handle}`,
      `Platform: ${data.website}`,
    ].join('\n'),
    pdfLogoLoaded ? 2.38 : 0.86,
    4.62,
    pdfLogoLoaded ? 3.92 : 5.4,
    12.5,
    pal.inkDark,
    { lineHeightFactor: 1.5 }
  );

  setFill(pal.dark);
  doc.roundedRect(6.8, 3.82, 5.93, 2.98, 0.1, 0.1, 'F');
  drawWrapped('ATURAN PORSI WARNA', 7.06, 4.18, 5.4, 11, pal.accent, { bold: true });
  const ratioEnd = drawWrapped(smartTrim(data.colorRatioSummary, 190), 7.06, 4.52, 5.4, 12.2, pal.inkOnDark, {
    maxLines: 3,
    lineHeightFactor: 1.34,
  });
  const photoHeadY = Math.max(5.48, ratioEnd + 0.22);
  drawWrapped('ARAHAN VISUAL & PRODUKSI', 7.06, photoHeadY, 5.4, 11, pal.accent, { bold: true });
  drawWrapped(smartTrim(data.photoDirectionSummary, 235), 7.06, photoHeadY + 0.3, 5.4, 11.8, 'E2E8F0', {
    maxLines: 4,
    lineHeightFactor: 1.32,
  });

  // --- SLIDE 08: VALUE LADDER ---
  drawChrome(8, '08 · Ekosistem Produk & Layanan', data.valueLadderSlideTitle);
  data.valueLadder.slice(0, 3).forEach((tier, idx) => {
    const x = 0.6 + idx * 4.14;
    const featured = idx === 1;
    setFill(featured ? pal.dark : pal.cardBg);
    setDraw(featured ? pal.accent : pal.border, featured ? ACCENT_LINE_W : CARD_LINE_W);
    doc.roundedRect(x, 1.48, 3.85, 5.32, 0.12, 0.12, 'FD');
    drawWrapped(tier.tag, x + 0.24, 1.84, 3.37, 10.5, pal.accent, { bold: true });
    drawWrapped(tier.title, x + 0.24, 2.2, 3.37, 16, featured ? pal.inkOnDark : pal.dark, {
      bold: true,
      maxLines: 2,
      lineHeightFactor: 1.2,
    });
    setFill(featured ? pal.accent : pal.lightCanvas);
    doc.roundedRect(x + 0.24, 2.74, 3.37, 0.44, 0.06, 0.06, 'F');
    drawWrapped(tier.price, x + 1.925, 3.02, 3.22, 11.5, featured ? pal.inkOnAccent : pal.dark, {
      bold: true,
      align: 'center',
      maxLines: 1,
    });
    const audEnd = drawWrapped(
      `Target: ${tier.audience}`,
      x + 0.24,
      3.44,
      3.37,
      10.8,
      featured ? 'CBD5E1' : pal.inkMuted,
      { italic: true, maxLines: 2, lineHeightFactor: 1.26 }
    );
    drawWrapped(
      tier.items.map((it) => `- ${smartTrim(it, 102)}`).join('\n'),
      x + 0.24,
      Math.max(3.96, audEnd + 0.14),
      3.37,
      11.5,
      featured ? 'F1F5F9' : pal.inkDark,
      { maxLines: 9, lineHeightFactor: 1.34 }
    );
    drawWrapped(tier.roleNote, x + 0.24, 6.42, 3.37, 10.5, pal.accent, { bold: true, maxLines: 2 });
  });

  // --- SLIDE 09: SYSTEM & CAPABILITIES ---
  drawChrome(9, data.slide9Kicker, data.slide9Title);
  data.curriculumColumns.slice(0, 2).forEach((col, idx) => {
    const x = 0.6 + idx * 6.2;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, 1.46, 5.93, 3.26, 0.1, 0.1, 'FD');
    drawWrapped(col.title, x + 0.26, 1.84, 5.4, 15, pal.dark, { bold: true, maxLines: 1 });
    drawWrapped(
      col.bullets.slice(0, 4).map((b) => `- ${smartTrim(b, 112)}`).join('\n'),
      x + 0.26,
      2.24,
      5.4,
      12,
      pal.inkDark,
      { maxLines: 9, lineHeightFactor: 1.38 }
    );
  });

  data.platformAdvantages.slice(0, 4).forEach((adv, idx) => {
    const x = 0.6 + idx * 3.09;
    setFill(pal.dark);
    doc.roundedRect(x, 4.92, 2.86, 1.9, 0.1, 0.1, 'F');
    const titleEnd = drawWrapped(adv.title, x + 0.2, 5.26, 2.46, 13, pal.accent, {
      bold: true,
      maxLines: 2,
      lineHeightFactor: 1.2,
    });
    drawWrapped(smartTrim(adv.desc, 118), x + 0.2, Math.max(5.76, titleEnd + 0.12), 2.46, 11.2, 'E2E8F0', {
      maxLines: 4,
      lineHeightFactor: 1.3,
    });
  });

  // --- SLIDE 10: PORTFOLIO & PROOF ---
  drawChrome(10, '10 · Portofolio & Bukti Dampak', 'Rekam Jejak Nyata & Program Unggulan');
  data.caseStudies.slice(0, 3).forEach((cs, idx) => {
    const x = 0.6 + idx * 4.14;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(x, 1.48, 3.85, 3.68, 0.1, 0.1, 'FD');
    drawWrapped(`UNGGULAN 0${idx + 1}`, x + 0.24, 1.84, 3.37, 10.5, pal.accent, { bold: true });
    const nameEnd = drawWrapped(smartTrim(cs.name, 70), x + 0.24, 2.2, 3.37, 14.5, pal.dark, {
      bold: true,
      maxLines: 3,
      lineHeightFactor: 1.22,
    });
    const ctxEnd = drawWrapped(
      smartTrim(cs.context, 90),
      x + 0.24,
      Math.max(2.92, nameEnd + 0.1),
      3.37,
      11,
      '1A7A62',
      { bold: true, maxLines: 2, lineHeightFactor: 1.25 }
    );
    drawWrapped(
      smartTrim(cs.impact, 200),
      x + 0.24,
      Math.max(3.48, ctxEnd + 0.12),
      3.37,
      12.2,
      pal.inkDark,
      { maxLines: 6, lineHeightFactor: 1.32 }
    );
  });

  setFill(pal.dark);
  doc.roundedRect(0.6, 5.36, 12.13, 1.46, 0.1, 0.1, 'F');
  drawWrapped('BUKTI KREDIBILITAS UTAMA', 0.88, 5.68, 11.5, 11, pal.accent, { bold: true });
  drawWrapped(
    data.proofPoints.slice(0, 3).map((pt) => `+ ${smartTrim(pt, 125)}`).join('   |   '),
    0.88,
    6.04,
    11.55,
    11.6,
    pal.inkOnDark,
    { maxLines: 3, lineHeightFactor: 1.36 }
  );

  // --- SLIDE 11: CONTENT PILLARS & ROADMAP ---
  const pdfPillarCount = Math.min(6, data.contentPillars.length);
  drawChrome(
    11,
    '11 · Strategi Konten & Aktivasi',
    `${pdfPillarCount} Pilar Konten & Peta Jalan Implementasi`
  );
  setFill(pal.cardBg);
  setDraw(pal.border, CARD_LINE_W);
  doc.roundedRect(0.6, 1.48, 5.93, 5.34, 0.1, 0.1, 'FD');
  drawWrapped(`KOMPOSISI ${pdfPillarCount} PILAR KONTEN`, 0.86, 1.84, 5.4, 12, pal.accent, {
    bold: true,
  });

  const pdfSix = pdfPillarCount >= 6;
  const pdfStep = pdfSix ? 0.78 : 0.92;
  data.contentPillars.slice(0, 6).forEach((pillar, idx) => {
    const y = 2.24 + idx * pdfStep;
    drawWrapped(
      `${smartTrim(pillar.label, 38)}  (${pillar.pct}%)`,
      0.86,
      y,
      5.4,
      pdfSix ? 11.8 : 12.5,
      pal.dark,
      { bold: true, maxLines: 1 }
    );
    setFill('ECE5DA');
    doc.roundedRect(0.86, y + 0.1, 5.4, 0.13, 0.05, 0.05, 'F');
    setFill(idx % 2 === 0 ? pal.dark : pal.accent);
    doc.roundedRect(
      0.86,
      y + 0.1,
      Math.max(0.45, (5.4 * Math.min(100, pillar.pct)) / 100),
      0.13,
      0.05,
      0.05,
      'F'
    );
    drawWrapped(smartTrim(pillar.desc, 82), 0.86, y + 0.42, 5.4, pdfSix ? 10.4 : 11, pal.inkMuted, {
      maxLines: 1,
    });
  });

  drawWrapped(data.roadmapHeading, 6.8, 1.72, 5.93, 12, pal.accent, { bold: true });
  data.roadmapSteps.slice(0, 4).forEach((step, idx) => {
    const y = 1.94 + idx * 1.23;
    setFill(pal.cardBg);
    setDraw(pal.border, CARD_LINE_W);
    doc.roundedRect(6.8, y, 5.93, 1.1, 0.1, 0.1, 'FD');
    setFill(pal.dark);
    doc.roundedRect(6.98, y + 0.18, 1.38, 0.38, 0.06, 0.06, 'F');
    drawWrapped(smartTrim(step.phase, 14), 7.67, y + 0.43, 1.32, 10, pal.accent, {
      bold: true,
      align: 'center',
      maxLines: 1,
    });
    drawWrapped(smartTrim(step.title, 34), 8.5, y + 0.4, 4.05, 13.5, pal.dark, {
      bold: true,
      maxLines: 1,
    });
    drawWrapped(smartTrim(step.detail, 125), 8.5, y + 0.68, 4.05, 11.2, pal.inkMuted, {
      maxLines: 2,
      lineHeightFactor: 1.28,
    });
  });

  // --- SLIDE 12: CLOSING & CONTACT ---
  drawChrome(12, '12 · Mari Berkolaborasi', `Langkah Selanjutnya Bersama ${data.brandName}`, true);
  data.closingCtas.slice(0, 3).forEach((cta, idx) => {
    const x = 0.6 + idx * 4.14;
    setFill('243E63');
    setDraw(pal.accent, ACCENT_LINE_W);
    doc.roundedRect(x, 1.64, 3.85, 2.48, 0.12, 0.12, 'FD');
    const ctaTitleEnd = drawWrapped(cta.title, x + 0.26, 2.06, 3.33, 15.5, pal.accent, {
      bold: true,
      maxLines: 2,
      lineHeightFactor: 1.22,
    });
    drawWrapped(cta.desc, x + 0.26, Math.max(2.68, ctaTitleEnd + 0.14), 3.33, 13, pal.inkOnDark, {
      maxLines: 5,
      lineHeightFactor: 1.34,
    });
  });

  setFill(pal.lightCanvas);
  doc.roundedRect(0.6, 4.42, 12.13, 2.34, 0.12, 0.12, 'F');
  drawWrapped(
    'KONTAK RESMI (EDIT NOMOR WA / EMAIL DI VERSI .PPTX)',
    0.92,
    4.82,
    11.5,
    11.5,
    pal.accent,
    { bold: true }
  );
  const contactPairs = [
    `Website / Platform:  https://${data.website}`,
    `Instagram / Threads:  ${data.handle}`,
    `WhatsApp Bisnis:  +62 8xx-xxxx-xxxx`,
    `Email Resmi:  halo@${safeFileSlug(data.brandName).replace(/-/g, '')}.com`,
  ];
  contactPairs.forEach((line, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    drawWrapped(line, 0.92 + col * 5.85, 5.4 + row * 0.66, 5.65, 14, pal.inkDark, {
      bold: idx < 2,
      maxLines: 1,
    });
  });

  const fileName = `${safeFileSlug(data.brandName)}-company-profile-pitch-deck.pdf`;
  doc.save(fileName);
  return fileName;
}
