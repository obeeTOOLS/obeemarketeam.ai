import { jsPDF } from 'jspdf';
import {
  getBrandVisualIdentity,
  getVisualFontOption,
  type BrandBrain,
} from '../shared/marketingTypes';
import {
  generateObeeAcademyLogoDataUrl,
  OBEE_ACADEMY_BRAND_ID,
} from './obeeAcademyStarterKit';

interface A4Palette {
  dark: string;
  lightCanvas: string;
  accent: string;
  support: string;
  inkDark: string;
  inkMuted: string;
  inkOnDark: string;
  border: string;
  sandBg: string;
  green: string;
  red: string;
  rawPrimary: string;
  rawSecondary: string;
  rawAccent: string;
}

type Rgb = [number, number, number];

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

function hexToRgb(hexNoHash: string): Rgb {
  const h = stripHash(hexNoHash, '172B45');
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

function resolveA4Palette(brand?: BrandBrain): A4Palette {
  if (!brand) {
    return {
      dark: '172B45',
      lightCanvas: 'F5F4F0',
      accent: 'F19A38',
      support: '3569A8',
      inkDark: '1E2426',
      inkMuted: '4B5868',
      inkOnDark: 'FFFFFF',
      border: 'D8D2C7',
      sandBg: 'F5F4F0',
      green: '1A7A62',
      red: 'B9382C',
      rawPrimary: '#172B45',
      rawSecondary: '#F5F4F0',
      rawAccent: '#F19A38',
    };
  }

  const vi = getBrandVisualIdentity(brand);
  const p = stripHash(vi.primaryColor, '172B45');
  const s = stripHash(vi.secondaryColor, 'F5F4F0');
  const a = stripHash(vi.accentColor, 'F19A38');
  const t = stripHash(vi.textColor, '1E2426');

  const pLum = getLuminance(p);
  const sLum = getLuminance(s);
  const aLum = getLuminance(a);

  const dark = pLum < 0.36 ? p : aLum < 0.36 ? a : '172B45';
  const lightCanvas = sLum > 0.72 ? s : pLum > 0.72 ? p : 'F5F4F0';
  const accent = a === dark ? (pLum > 0.2 && pLum < 0.75 ? p : 'F19A38') : a;

  // Detect optional 4th supporting hex from knowledge docs (e.g. #3569A8)
  const kbText = (brand.knowledgeDocs || [])
    .map((d) =>
      [
        d.docTitle,
        d.brandStoryAndOverview,
        d.visualAndPhotoGuidelines,
        ...(d.keyFactsAndProofPoints || []),
        ...(d.keyProductsOrServices || []),
      ].join(' ')
    )
    .join(' ');
  const hexMatches = Array.from(kbText.matchAll(/#([0-9a-fA-F]{6})\b/g)).map((m) =>
    m[1].toUpperCase()
  );
  const used = new Set([p, s, a]);
  const support =
    hexMatches.find((h) => !used.has(h) && getLuminance(h) > 0.08 && getLuminance(h) < 0.7) ||
    '3569A8';

  return {
    dark,
    lightCanvas,
    accent,
    support,
    inkDark: getLuminance(t) < 0.35 ? t : '1E2426',
    inkMuted: '4B5868',
    inkOnDark: getLuminance(dark) < 0.45 ? 'FFFFFF' : '1E2426',
    border: 'D8D2C7',
    sandBg: lightCanvas,
    green: '1A7A62',
    red: 'B9382C',
    rawPrimary: `#${p}`,
    rawSecondary: `#${s}`,
    rawAccent: `#${a}`,
  };
}

/**
 * Normalizes strings into clean WinAnsi / Latin-1 characters supported by jsPDF Helvetica
 * so glyphs never render corrupted (like "!" or garbled arrows) and wrapping stays exact.
 */
function sanitizePdfText(value: string, preserveNewlines = false): string {
  const cleaned = String(value || '')
    .replace(/[\u2192\u2794\u279C\u27A1]/g, '->')
    .replace(/[\u2190]/g, '<-')
    .replace(/[\u2194]/g, '<->')
    .replace(/[\u2014\u2013\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u25CF\u25AA\u25E6]/g, '-')
    .replace(/\u00B7/g, ' | ')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2713\u2714\u2705]/g, '[v]')
    .replace(/[\u2715\u2716\u2717\u274C]/g, '[x]')
    .replace(/[^\x0A\x20-\x7E\xA1-\xFF]/g, '');

  if (preserveNewlines) {
    return cleaned
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .trim();
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function safeFileSlug(name: string): string {
  const slug = sanitizePdfText(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'brand-brain';
}

function truncateText(text: string, maxLen: number): string {
  const clean = sanitizePdfText(text);
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(20, maxLen - 3)).trim()}...`;
}

async function resolveLogoToDataUrl(rawUrl?: string): Promise<string | undefined> {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return undefined;
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('logo load failed'));
      el.src = trimmed;
    });
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, size, size);
    return canvas.toDataURL('image/png');
  } catch {
    return undefined;
  }
}

/**
 * Reusable A4 Portrait (210 x 297 mm) Editorial PDF Engine
 * Enforces crisp hairline borders (0.35mm), generous readable typography (10.5pt body),
 * clean automatic pagination, and running header + page numbers.
 */
class A4EditorialPublisher {
  readonly doc: jsPDF;
  readonly palette: A4Palette;
  readonly pageWidth = 210;
  readonly pageHeight = 297;
  readonly marginX = 18;
  readonly contentWidth = 174; // 210 - 36
  readonly topStartY = 23;
  readonly bottomLimitY = 274;

  y = 23;
  private runningLeft = '';
  private runningRight = '';
  private footerLeft = '';
  private pageHeaders: Array<{ left: string; right: string }> = [];

  constructor(palette: A4Palette, meta: { runningLeft: string; footerLeft: string }) {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    this.palette = palette;
    this.runningLeft = sanitizePdfText(meta.runningLeft);
    this.footerLeft = sanitizePdfText(meta.footerLeft);
    this.pageHeaders.push({ left: '', right: '' }); // page 1 is cover
  }

  private setFill(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setFillColor(r, g, b);
  }

  private setDraw(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setDrawColor(r, g, b);
  }

  private setText(hex: string) {
    const [r, g, b] = hexToRgb(hex);
    this.doc.setTextColor(r, g, b);
  }

  setRunningSection(label: string) {
    this.runningRight = sanitizePdfText(label);
    const idx = this.doc.getNumberOfPages() - 1;
    if (idx > 0 && this.pageHeaders[idx]) {
      this.pageHeaders[idx].right = this.runningRight;
    }
  }

  addPage(sectionLabel?: string) {
    if (sectionLabel !== undefined) {
      this.runningRight = sanitizePdfText(sectionLabel);
    }
    this.doc.addPage('a4', 'portrait');
    this.pageHeaders.push({
      left: this.runningLeft,
      right: this.runningRight,
    });
    this.y = this.topStartY;
  }

  ensureSpace(neededMm: number) {
    if (this.y + neededMm > this.bottomLimitY) {
      this.addPage();
    }
  }

  drawCoverPage(opts: {
    kicker: string;
    title: string;
    subtitle: string;
    description: string;
    tagline?: string;
    logoDataUrl?: string;
    highlights: Array<{ label: string; value: string }>;
    footerMeta: string;
  }) {
    const { doc, palette } = this;
    // Full Navy / Dark Editorial Cover
    this.setFill(palette.dark);
    doc.rect(0, 0, this.pageWidth, this.pageHeight, 'F');

    // Left vertical accent stripe
    this.setFill(palette.accent);
    doc.rect(0, 0, 7, this.pageHeight, 'F');

    // Subtle geometric bottom-right off-white editorial panel
    this.setFill(palette.lightCanvas);
    doc.rect(7, 212, this.pageWidth - 7, this.pageHeight - 212, 'F');

    // Top thin accent hairline
    this.setFill(palette.accent);
    doc.rect(7, 212, this.pageWidth - 7, 1.4, 'F');

    let cy = 28;

    // Optional Logo
    if (opts.logoDataUrl) {
      try {
        const format = opts.logoDataUrl.includes('image/jpeg') ? 'JPEG' : 'PNG';
        this.setFill('FFFFFF');
        doc.roundedRect(22, cy - 2, 22, 22, 3, 3, 'F');
        doc.addImage(opts.logoDataUrl, format, 23.5, cy - 0.5, 19, 19);
        cy += 29;
      } catch {
        // Ignore invalid image data gracefully
      }
    } else {
      // Minimalist geometric brand emblem bar
      this.setFill(palette.accent);
      doc.roundedRect(22, cy, 18, 2.2, 1, 1, 'F');
      cy += 11;
    }

    // Kicker
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    this.setText(palette.accent);
    doc.text(sanitizePdfText(opts.kicker).toUpperCase(), 22, cy);
    cy += 13;

    // Main Cover Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(29);
    this.setText(palette.inkOnDark);
    const titleLines = doc.splitTextToSize(sanitizePdfText(opts.title), 166);
    doc.text(titleLines, 22, cy);
    cy += titleLines.length * 12.2 + 4;

    // Subtitle
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    this.setText(palette.accent);
    const subLines = doc.splitTextToSize(sanitizePdfText(opts.subtitle), 166);
    doc.text(subLines, 22, cy);
    cy += subLines.length * 6.5 + 8;

    // Description
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    this.setText('DCE4EE');
    const descLines = doc.splitTextToSize(sanitizePdfText(opts.description), 162);
    doc.text(descLines, 22, cy);
    cy += descLines.length * 5.6 + 10;

    // Optional Tagline Quote Band
    if (opts.tagline && cy < 185) {
      const tagLines = doc.splitTextToSize(`"${sanitizePdfText(opts.tagline)}"`, 154);
      const boxH = Math.max(16, tagLines.length * 6 + 9);
      this.setFill('203857');
      this.setDraw(palette.accent);
      doc.setLineWidth(0.4);
      doc.roundedRect(22, cy, 166, boxH, 2.5, 2.5, 'FD');
      this.setFill(palette.accent);
      doc.rect(22, cy, 2.2, boxH, 'F');
      doc.setFont('helvetica', 'bolditalic');
      doc.setFontSize(11.5);
      this.setText('FFFFFF');
      doc.text(tagLines, 28, cy + 7.5);
    }

    // Bottom 3 Highlight Cards on Off-White Panel
    const cards = opts.highlights.slice(0, 3);
    const cardGap = 5;
    const totalW = 166;
    const cardW = (totalW - cardGap * (cards.length - 1)) / Math.max(1, cards.length);
    const cardY = 224;
    const cardH = 44;

    cards.forEach((item, idx) => {
      const cx = 22 + idx * (cardW + cardGap);
      this.setFill('FFFFFF');
      this.setDraw(palette.border);
      doc.setLineWidth(0.35);
      doc.roundedRect(cx, cardY, cardW, cardH, 2.5, 2.5, 'FD');

      this.setFill(idx === 1 ? palette.accent : palette.dark);
      doc.rect(cx, cardY, cardW, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      this.setText(palette.accent);
      doc.text(sanitizePdfText(item.label).toUpperCase(), cx + 4.5, cardY + 9);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      this.setText(palette.dark);
      const valLines = doc.splitTextToSize(sanitizePdfText(item.value), cardW - 9);
      doc.text(valLines.slice(0, 4), cx + 4.5, cardY + 16.5);
    });

    // Cover Footer Meta
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    this.setText(palette.inkMuted);
    doc.text(sanitizePdfText(opts.footerMeta), 22, 282);
  }

  startChapter(opts: {
    kicker: string;
    title: string;
    lead?: string;
    runningSection?: string;
    forceNewPage?: boolean;
  }) {
    if (opts.forceNewPage !== false) {
      this.addPage(opts.runningSection || opts.kicker);
    } else {
      this.ensureSpace(40);
      if (opts.runningSection) this.setRunningSection(opts.runningSection);
    }

    const { doc, palette } = this;
    // Accent badge bar
    this.setFill(palette.accent);
    doc.roundedRect(this.marginX, this.y - 3.5, 10, 1.8, 0.8, 0.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    this.setText(palette.accent);
    doc.text(sanitizePdfText(opts.kicker).toUpperCase(), this.marginX + 13, this.y - 1.5);
    this.y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17.5);
    this.setText(palette.dark);
    const titleLines = doc.splitTextToSize(sanitizePdfText(opts.title), this.contentWidth);
    doc.text(titleLines, this.marginX, this.y);
    this.y += titleLines.length * 7.6 + 2;

    // Hairline rule
    this.setDraw(palette.border);
    doc.setLineWidth(0.35);
    doc.line(this.marginX, this.y, this.marginX + this.contentWidth, this.y);
    this.y += 6.5;

    if (opts.lead) {
      this.drawCalloutBox('Inti Bagian Ini', opts.lead, 'sand');
    }
  }

  drawSectionTitle(title: string) {
    this.ensureSpace(15);
    const { doc, palette } = this;
    this.y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    this.setText(palette.dark);
    const lines = doc.splitTextToSize(sanitizePdfText(title), this.contentWidth);
    doc.text(lines, this.marginX, this.y);
    this.y += lines.length * 5.6 + 2.5;
  }

  drawParagraph(text: string, opts?: { bold?: boolean; muted?: boolean; fontSize?: number }) {
    const clean = sanitizePdfText(text);
    if (!clean) return;
    const { doc, palette } = this;
    const fontSize = opts?.fontSize ?? 10.5;
    const lineH = fontSize * 0.49;

    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    this.setText(opts?.muted ? palette.inkMuted : palette.inkDark);

    const lines = doc.splitTextToSize(clean, this.contentWidth);
    for (let i = 0; i < lines.length; i++) {
      this.ensureSpace(lineH + 2);
      doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      this.setText(opts?.muted ? palette.inkMuted : palette.inkDark);
      doc.text(lines[i], this.marginX, this.y);
      this.y += lineH;
    }
    this.y += 2.6;
  }

  drawBullets(items: string[], opts?: { prefix?: string; indent?: number }) {
    const { doc, palette } = this;
    const prefix = opts?.prefix ?? '-';
    const indent = opts?.indent ?? 4.5;
    const fontSize = 10.3;
    const lineH = 5.1;

    for (const raw of items) {
      const clean = sanitizePdfText(raw);
      if (!clean) continue;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      const wrapped = doc.splitTextToSize(clean, this.contentWidth - indent - 2);
      const needed = wrapped.length * lineH + 2;
      this.ensureSpace(needed);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      this.setText(palette.accent);
      doc.text(prefix, this.marginX + 0.5, this.y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      this.setText(palette.inkDark);
      doc.text(wrapped, this.marginX + indent, this.y);
      this.y += wrapped.length * lineH + 1.8;
    }
    this.y += 1.5;
  }

  drawCalloutBox(
    title: string,
    content: string | string[],
    tone: 'navy' | 'sand' | 'accent' | 'green' | 'red' = 'sand'
  ) {
    const { doc, palette } = this;
    const padX = 5.5;
    const padY = 4.8;
    const textW = this.contentWidth - padX * 2 - 3;
    const titleFontSize = 9.6;
    const titleLineH = 4.6;
    const bodyFontSize = 10;
    const lineH = 4.9;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(titleFontSize);
    const titleLines = doc.splitTextToSize(sanitizePdfText(title).toUpperCase(), textW);

    const paragraphs = Array.isArray(content) ? content : [content];
    const renderedBlocks: Array<{ lines: string[]; isBullet: boolean }> = [];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(bodyFontSize);

    for (const p of paragraphs) {
      const clean = sanitizePdfText(p);
      if (!clean) continue;
      const isBullet = Array.isArray(content) && paragraphs.length > 1;
      const lines = doc.splitTextToSize(isBullet ? `- ${clean}` : clean, textW);
      renderedBlocks.push({ lines, isBullet });
    }

    const totalBodyLines = renderedBlocks.reduce((acc, b) => acc + b.lines.length, 0);
    const blockGaps = Math.max(0, renderedBlocks.length - 1) * 1.8;
    const titleBlockH = titleLines.length * titleLineH + 2;
    const boxH = padY * 2 + titleBlockH + totalBodyLines * lineH + blockGaps + 1;

    this.ensureSpace(boxH + 4);

    let bgHex = palette.sandBg;
    let borderHex = palette.border;
    let stripeHex = palette.accent;
    let titleHex = palette.dark;
    let bodyHex = palette.inkDark;

    if (tone === 'navy') {
      bgHex = palette.dark;
      borderHex = palette.dark;
      stripeHex = palette.accent;
      titleHex = palette.accent;
      bodyHex = 'F5F7FA';
    } else if (tone === 'accent') {
      bgHex = 'FFF7EC';
      borderHex = palette.accent;
      stripeHex = palette.accent;
      titleHex = palette.dark;
      bodyHex = palette.inkDark;
    } else if (tone === 'green') {
      bgHex = 'F1FAF7';
      borderHex = palette.green;
      stripeHex = palette.green;
      titleHex = palette.green;
      bodyHex = palette.inkDark;
    } else if (tone === 'red') {
      bgHex = 'FDF4F3';
      borderHex = palette.red;
      stripeHex = palette.red;
      titleHex = palette.red;
      bodyHex = palette.inkDark;
    }

    this.setFill(bgHex);
    this.setDraw(borderHex);
    doc.setLineWidth(0.35);
    doc.roundedRect(this.marginX, this.y, this.contentWidth, boxH, 2.2, 2.2, 'FD');

    // Left accent bar
    this.setFill(stripeHex);
    doc.rect(this.marginX, this.y, 1.8, boxH, 'F');

    let ty = this.y + padY + 3.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(titleFontSize);
    this.setText(titleHex);
    doc.text(titleLines, this.marginX + padX + 1, ty);
    ty += titleBlockH;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(bodyFontSize);
    this.setText(bodyHex);
    for (const block of renderedBlocks) {
      doc.text(block.lines, this.marginX + padX + 1, ty);
      ty += block.lines.length * lineH + 1.8;
    }

    this.y += boxH + 4.5;
  }

  drawComparisonTable(
    leftHeader: string,
    rightHeader: string,
    rows: Array<{ left: string; right: string }>
  ) {
    const { doc, palette } = this;
    const gap = 4;
    const colW = (this.contentWidth - gap) / 2;
    const fontSize = 9.8;
    const lineH = 4.7;

    this.ensureSpace(24);

    // Header Row
    this.setFill('EAE5DC');
    doc.roundedRect(this.marginX, this.y, colW, 8.5, 1.8, 1.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    this.setText(palette.inkMuted);
    doc.text(sanitizePdfText(leftHeader).toUpperCase(), this.marginX + 4, this.y + 5.7);

    this.setFill(palette.dark);
    doc.roundedRect(this.marginX + colW + gap, this.y, colW, 8.5, 1.8, 1.8, 'F');
    this.setText(palette.accent);
    doc.text(
      sanitizePdfText(rightHeader).toUpperCase(),
      this.marginX + colW + gap + 4,
      this.y + 5.7
    );
    this.y += 10.5;

    for (const row of rows) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      const lLines = doc.splitTextToSize(`X  ${sanitizePdfText(row.left)}`, colW - 9.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      const rLines = doc.splitTextToSize(`+  ${sanitizePdfText(row.right)}`, colW - 9.5);

      const maxLines = Math.max(lLines.length, rLines.length);
      const rowH = Math.max(13, maxLines * lineH + 7);

      this.ensureSpace(rowH + 3);

      // Left Card (Old Way)
      this.setFill('F7F5F0');
      this.setDraw(palette.border);
      doc.setLineWidth(0.35);
      doc.roundedRect(this.marginX, this.y, colW, rowH, 1.8, 1.8, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      this.setText(palette.inkMuted);
      doc.text(lLines, this.marginX + 4, this.y + 5.8);

      // Right Card (New Standard)
      this.setFill('FFFFFF');
      this.setDraw(palette.accent);
      doc.setLineWidth(0.4);
      doc.roundedRect(this.marginX + colW + gap, this.y, colW, rowH, 1.8, 1.8, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      this.setText(palette.dark);
      doc.text(rLines, this.marginX + colW + gap + 4, this.y + 5.8);

      this.y += rowH + 2.8;
    }
    this.y += 2.5;
  }

  drawSwatchesRow(swatches: Array<{ label: string; hex: string; role: string }>) {
    const { doc, palette } = this;
    const count = Math.min(4, swatches.length);
    const gap = 4;
    const w = (this.contentWidth - gap * (count - 1)) / count;
    const h = 34;

    this.ensureSpace(h + 5);

    swatches.slice(0, 4).forEach((sw, idx) => {
      const x = this.marginX + idx * (w + gap);
      this.setFill('FFFFFF');
      this.setDraw(palette.border);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, this.y, w, h, 2, 2, 'FD');

      this.setFill(stripHash(sw.hex, '172B45'));
      this.setDraw('CBD5E1');
      doc.setLineWidth(0.25);
      doc.roundedRect(x + 2.5, this.y + 2.5, w - 5, 14, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      this.setText(palette.dark);
      doc.text(sanitizePdfText(sw.label), x + 3, this.y + 21.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      this.setText(palette.accent);
      doc.text(sanitizePdfText(sw.hex).toUpperCase(), x + 3, this.y + 26.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      this.setText(palette.inkMuted);
      doc.text(truncateText(sw.role, 24), x + 3, this.y + 30.8);
    });

    this.y += h + 5;
  }

  drawPillarBars(pillars: Array<{ label: string; pct: number; desc: string }>) {
    const { doc, palette } = this;
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      const descLines = doc.splitTextToSize(sanitizePdfText(p.desc), this.contentWidth - 8);
      const blockH = 11 + descLines.length * 4.5 + 3;
      this.ensureSpace(blockH + 2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.2);
      this.setText(palette.dark);
      doc.text(`${sanitizePdfText(p.label)} (${p.pct}%)`, this.marginX, this.y + 3.5);

      // Bar track
      const barY = this.y + 6;
      const barW = this.contentWidth;
      this.setFill('EAE5DC');
      doc.roundedRect(this.marginX, barY, barW, 3.2, 1.4, 1.4, 'F');
      this.setFill(i % 2 === 0 ? palette.dark : palette.accent);
      const fillW = Math.max(8, (barW * Math.min(100, Math.max(5, p.pct))) / 100);
      doc.roundedRect(this.marginX, barY, fillW, 3.2, 1.4, 1.4, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.4);
      this.setText(palette.inkMuted);
      doc.text(descLines, this.marginX, barY + 7.5);
      this.y += blockH + 1.5;
    }
    this.y += 2;
  }

  drawChecklist(items: Array<{ num?: number; label: string; hint?: string }>) {
    const { doc, palette } = this;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const textX = this.marginX + 8;
      const textW = this.contentWidth - 10;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      const labelLines = doc.splitTextToSize(
        `${item.num !== undefined ? `${item.num}. ` : ''}${sanitizePdfText(item.label)}`,
        textW
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      const hintLines = item.hint
        ? doc.splitTextToSize(sanitizePdfText(item.hint), textW)
        : [];

      const rowH = labelLines.length * 4.7 + hintLines.length * 4.3 + 4.2;
      this.ensureSpace(rowH + 1.5);

      // Crisp empty checkbox
      this.setFill('FFFFFF');
      this.setDraw(palette.dark);
      doc.setLineWidth(0.38);
      doc.roundedRect(this.marginX + 0.5, this.y - 3.3, 4.3, 4.3, 0.7, 0.7, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      this.setText(palette.dark);
      doc.text(labelLines, textX, this.y);

      if (hintLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.1);
        this.setText(palette.inkMuted);
        doc.text(hintLines, textX, this.y + labelLines.length * 4.7 + 0.5);
      }

      this.y += rowH;
    }
    this.y += 2;
  }

  drawWorksheetBox(num: string, title: string, prompt: string, writingLines = 3) {
    const { doc, palette } = this;
    const padX = 5;
    const textW = this.contentWidth - padX * 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    const promptLines = doc.splitTextToSize(sanitizePdfText(prompt), textW);
    const lineSpacing = 6.8;
    const boxH = 12 + promptLines.length * 4.3 + writingLines * lineSpacing + 4;

    this.ensureSpace(boxH + 4);

    this.setFill('FFFFFF');
    this.setDraw(palette.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(this.marginX, this.y, this.contentWidth, boxH, 2, 2, 'FD');

    // Number pill
    this.setFill(palette.dark);
    doc.roundedRect(this.marginX + 4, this.y + 3.5, 11, 5.8, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    this.setText(palette.accent);
    doc.text(sanitizePdfText(num), this.marginX + 9.5, this.y + 7.5, { align: 'center' });

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    this.setText(palette.dark);
    doc.text(sanitizePdfText(title), this.marginX + 18, this.y + 7.6);

    // Prompt hint
    let curY = this.y + 13.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.1);
    this.setText(palette.inkMuted);
    doc.text(promptLines, this.marginX + padX, curY);
    curY += promptLines.length * 4.3 + 4.5;

    // Ruled writing lines
    this.setDraw('CBD5E1');
    doc.setLineWidth(0.25);
    for (let i = 0; i < writingLines; i++) {
      const ly = curY + i * lineSpacing;
      doc.line(this.marginX + padX, ly, this.marginX + this.contentWidth - padX, ly);
    }

    this.y += boxH + 4;
  }

  drawPromptCard(index: number, slideRef: string, title: string, promptBody: string) {
    const { doc, palette } = this;
    const padX = 5;
    const textW = this.contentWidth - padX * 2;
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.9);
    const bodyLines = doc.splitTextToSize(sanitizePdfText(promptBody, true), textW);
    const boxH = 14 + bodyLines.length * 4.2 + 5;

    this.ensureSpace(boxH + 4);

    // Outer container
    this.setFill('F8FAFC');
    this.setDraw(palette.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(this.marginX, this.y, this.contentWidth, boxH, 2, 2, 'FD');

    // Header strip
    this.setFill(palette.dark);
    doc.roundedRect(this.marginX, this.y, this.contentWidth, 9.5, 2, 2, 'F');
    doc.rect(this.marginX, this.y + 5, this.contentWidth, 4.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    this.setText(palette.accent);
    doc.text(
      `PROMPT ${String(index).padStart(2, '0')} | ${sanitizePdfText(slideRef).toUpperCase()}`,
      this.marginX + padX,
      this.y + 6.4
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    this.setText('FFFFFF');
    doc.text(truncateText(title, 54), this.marginX + this.contentWidth - padX, this.y + 6.4, {
      align: 'right',
    });

    // Prompt code-style text
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.9);
    this.setText('1E293B');
    doc.text(bodyLines, this.marginX + padX, this.y + 15);

    this.y += boxH + 4.5;
  }

  finalizeChrome() {
    const { doc, palette } = this;
    const totalPages = doc.getNumberOfPages();

    for (let p = 2; p <= totalPages; p++) {
      doc.setPage(p);
      const header = this.pageHeaders[p - 1] || {
        left: this.runningLeft,
        right: this.runningRight,
      };

      // Top accent line + running header
      this.setFill(palette.accent);
      doc.rect(0, 0, this.pageWidth, 1.8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      this.setText(palette.dark);
      doc.text(header.left, this.marginX, 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      this.setText(palette.inkMuted);
      doc.text(header.right, this.pageWidth - this.marginX, 11.5, { align: 'right' });

      this.setDraw(palette.border);
      doc.setLineWidth(0.28);
      doc.line(this.marginX, 14.2, this.pageWidth - this.marginX, 14.2);

      // Bottom hairline + footer
      doc.line(this.marginX, 281, this.pageWidth - this.marginX, 281);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      this.setText(palette.inkMuted);
      doc.text(this.footerLeft, this.marginX, 286.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      this.setText(palette.accent);
      doc.text(`Hal. ${p} / ${totalPages}`, this.pageWidth - this.marginX, 286.5, {
        align: 'right',
      });
    }
  }
}

// ============================================================================
// DYNAMIC PARSERS FOR ACTIVE BRAND PLAYBOOK (mirrors brandDeckExporter rigor)
// ============================================================================

function collectBrandKnowledgeLines(brand: BrandBrain): string {
  const docText = (brand.knowledgeDocs || [])
    .map((d) =>
      [
        d.docTitle,
        d.brandStoryAndOverview,
        ...(d.brandValues || []),
        ...(d.taglines || []),
        ...(d.keyProductsOrServices || []),
        d.visualAndPhotoGuidelines,
        ...(d.keyFactsAndProofPoints || []),
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n');
  return `${brand.productDetails || ''}\n${docText}`;
}

function normalizeBrokenList(items: string[]): string[] {
  const result: string[] = [];
  for (const raw of items) {
    const clean = sanitizePdfText(raw);
    if (!clean) continue;
    const prev = result[result.length - 1];
    const prevHasOpenParen =
      prev !== undefined &&
      (prev.match(/\(/g)?.length || 0) > (prev.match(/\)/g)?.length || 0);
    const prevHasOddQuotes =
      prev !== undefined && (prev.match(/"/g)?.length || 0) % 2 === 1;
    const looksLikeFragment =
      prev !== undefined &&
      (prevHasOpenParen ||
        prevHasOddQuotes ||
        /^(atau|dan|serta|bukan|menyalahkan|dramatisasi|statistik|persentase|hasil|kutipan|atasan)\b/i.test(
          clean
        ));

    if (looksLikeFragment) {
      result[result.length - 1] = `${prev}, ${clean}`;
    } else {
      result.push(clean);
    }
  }
  return result;
}

function extractBrandPillars(brand: BrandBrain): Array<{ label: string; pct: number; desc: string }> {
  const kbText = collectBrandKnowledgeLines(brand);

  const parsed: Array<{ label: string; pct: number; desc: string }> = [];
  // Match numbered or bulleted pillars like:
  // "1) Realita Dunia Kerja (25%) - Reach, awareness..." or "- Edukasi (35%): Tips praktis..."
  const lineRegex = /^(?:[-*•]|\d+[.)])?\s*([^(\n:]{3,64})\s*\((\d{1,2})%\)\s*(?:[-–—:]\s*(.+))?$/gm;
  let match: RegExpExecArray | null;
  while ((match = lineRegex.exec(kbText)) !== null) {
    const label = sanitizePdfText(match[1]);
    const pct = Number(match[2]);
    const desc = sanitizePdfText(
      match[3] || `Fokus pilar ${label} untuk membangun otoritas dan kedekatan audiens.`
    );
    if (
      label &&
      pct > 0 &&
      pct <= 100 &&
      !parsed.some((p) => p.label.toLowerCase() === label.toLowerCase())
    ) {
      parsed.push({ label, pct, desc });
    }
  }

  // Also detect inline comma-separated pillar composition (e.g. "Realita Dunia Kerja 25%, Career Development 20%, ...")
  if (parsed.length < 3) {
    const inlineMatches = Array.from(
      kbText.matchAll(/([A-Za-z][A-Za-z0-9 &/]{2,34})\s+(\d{1,2})%/g)
    );
    for (const im of inlineMatches) {
      const label = sanitizePdfText(im[1]).replace(/^(awal|pilar|komposisi)\s+/i, '');
      const pct = Number(im[2]);
      if (
        label.length >= 3 &&
        pct >= 5 &&
        pct <= 60 &&
        !parsed.some((p) => p.label.toLowerCase() === label.toLowerCase())
      ) {
        parsed.push({
          label,
          pct,
          desc: `Porsi ${pct}% dalam kalender konten untuk membangun jangkauan, otoritas, dan nilai praktis.`,
        });
      }
    }
  }

  if (parsed.length >= 3) {
    return parsed.slice(0, 6);
  }

  return [
    {
      label: 'Edukatif & Solusi Praktis',
      pct: 35,
      desc: 'Membedah masalah nyata target audiens dengan kerangka langkah yang bisa langsung diterapkan.',
    },
    {
      label: 'Bukti Sosial & Studi Kasus',
      pct: 25,
      desc: 'Menampilkan rekam jejak nyata, transformasi before-after, dan testimoni atau serial unggulan.',
    },
    {
      label: 'Nilai Brand & Sudut Pandang',
      pct: 20,
      desc: 'Menjelaskan manifesto, prinsip kerja, dan pembeda utama dari pendekatan konvensional.',
    },
    {
      label: 'Penawaran & Konversi Soft',
      pct: 10,
      desc: 'Undangan mencoba lead magnet, konsultasi ringan, atau katalog produk/layanan utama.',
    },
    {
      label: 'Interaksi & Riset Komunitas',
      pct: 10,
      desc: 'Polling, Q&A, serta diskusi dua arah untuk mengumpulkan bahasa verbatim audiens.',
    },
  ];
}

function extractBrandRoadmap(
  brand: BrandBrain
): Array<{ phase: string; title: string; detail: string }> {
  const kbText = collectBrandKnowledgeLines(brand);

  const lines = kbText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const steps: Array<{ phase: string; title: string; detail: string }> = [];
  for (const line of lines) {
    const m = line.match(
      /^(?:[-*•]|\d+[.)])?\s*(Hari\s*1[-–—]30|Hari\s*31[-–—]60|Hari\s*61[-–—]90|Fase\s*\d+|Tahap\s*\d+|Jangka Panjang)\s*(?:\(([^)]+)\))?\s*[:\-–—]\s*(.+)$/i
    );
    if (m) {
      const phase = sanitizePdfText(m[1]).toUpperCase();
      const rawTitle = sanitizePdfText(m[2] || m[3].split(/[:.-]/)[0] || phase);
      const detail = sanitizePdfText(m[3]);
      if (!steps.some((s) => s.phase === phase)) {
        steps.push({ phase, title: truncateText(rawTitle, 52), detail });
      }
    }
  }

  if (steps.length >= 3) return steps.slice(0, 4);

  return [
    {
      phase: 'HARI 1-30',
      title: 'Fondasi Brand Brain & Validasi Hook',
      detail:
        'Finalisasi identitas visual, 4 pain points, dan jadwal konten perdana untuk membaca metrik Save, Share, dan respons audiens.',
    },
    {
      phase: 'HARI 31-60',
      title: 'Aktivasi Lead Magnet & Bukti Nyata',
      detail:
        'Rilis template/panduan gratis 1 halaman untuk menguji minat pasar sekaligus mendokumentasikan studi kasus pertama.',
    },
    {
      phase: 'HARI 61-90',
      title: 'Validasi Penawaran Inti & Kemitraan',
      detail:
        'Luncurkan produk atau layanan tervalidasi dengan pesan yang sudah diuji audiens, lalu perluas kanal distribusi.',
    },
    {
      phase: 'BERKELANJUTAN',
      title: 'Audit Berkala & Skalasi Ekosistem',
      detail:
        'Evaluasi bulanan menggunakan Checklist Audit Brand Brain dan optimasi pilar dengan performa konversi tertinggi.',
    },
  ];
}

// ============================================================================
// DELIVERABLE 1: ACTIVE BRAND MASTER PLAYBOOK & CLIENT WORKSHEET (.PDF A4)
// ============================================================================

export async function exportActiveBrandPlaybookPdf(brand: BrandBrain): Promise<string> {
  const palette = resolveA4Palette(brand);
  const vi = getBrandVisualIdentity(brand);
  const fontOpt = getVisualFontOption(vi.fontStyle);
  const year = new Date().getFullYear();

  const rawLogo =
    vi.logoDataUrl ||
    (brand.id === OBEE_ACADEMY_BRAND_ID ? generateObeeAcademyLogoDataUrl() : undefined);
  const logoDataUrl = await resolveLogoToDataUrl(rawLogo);

  const brandName = sanitizePdfText(brand.brandName || 'Brand Aktif');
  const handle = sanitizePdfText(vi.watermarkHandle || `@${safeFileSlug(brandName)}`);
  const niche = sanitizePdfText(brand.industryNiche || 'Bisnis & Media Digital');
  const pillars = extractBrandPillars(brand);
  const roadmap = extractBrandRoadmap(brand);
  const painPoints = (brand.targetAudience.corePainPoints || [])
    .map((p) => sanitizePdfText(p))
    .filter(Boolean);
  const doUse = normalizeBrokenList(brand.toneOfVoice.doUse || []);
  const avoidWords = normalizeBrokenList(brand.toneOfVoice.avoidWords || []);
  const competitors = normalizeBrokenList(brand.competitors || []);
  const showcases = brand.showcaseProjects || [];
  const vp = brand.valuePropositionArchitecture;

  const kbTagline = (brand.knowledgeDocs || [])
    .flatMap((d) => d.taglines || [])
    .map((t) => sanitizePdfText(t))
    .find(Boolean);

  const tagline =
    kbTagline ||
    vp?.emotionalAndCompliance?.emotionalPromise ||
    brand.productDetails.match(/"([^"]{12,110})"/)?.[1] ||
    truncateText(brand.usp || brand.productDetails, 95);

  const pub = new A4EditorialPublisher(palette, {
    runningLeft: `${brandName.toUpperCase()} | MASTER BRAND BRAIN PLAYBOOK`,
    footerLeft: `${brandName} (${handle}) - Master Brand Brain Playbook & Worksheet ${year}`,
  });

  // PAGE 1: COVER
  pub.drawCoverPage({
    kicker: 'Master Brand Brain Playbook & Client Worksheet',
    title: brandName,
    subtitle: `Panduan Strategi, Karakter Suara, Visual & Eksekusi Konten`,
    description: `${niche}. Dokumen ini menjadi sumber kebenaran tunggal (Single Source of Truth) bagi founder, tim kreatif, desainer, copywriter, dan asisten AI agar setiap konten dan penawaran selalu konsisten.`,
    tagline,
    logoDataUrl,
    highlights: [
      { label: 'Arsitektur Pilar', value: `${pillars.length} Pilar Konten Terukur` },
      {
        label: 'Portofolio & Bukti',
        value:
          showcases.length > 0
            ? `${showcases.length} Program / Studi Kasus Utama`
            : 'Siap Diisi Studi Kasus Inti',
      },
      {
        label: 'Standar Eksekusi',
        value: `${palette.rawPrimary} / ${palette.rawAccent} - ${fontOpt.shortLabel}`,
      },
    ],
    footerMeta: `${brandName}  |  ${handle}  |  Dihasilkan dari MARKETEAM Brand Brain  |  Edisi ${year}`,
  });

  // SECTION 1: IDENTITAS, MANIFESTO & KISAH INTI
  pub.startChapter({
    kicker: 'Bagian 01 | Fondasi & Identitas',
    title: `Profil Inti, Manifesto & Posisi ${brandName}`,
    lead: `Semua keputusan konten, desain, dan penawaran ${brandName} berangkat dari satu fondasi yang sama agar audiens langsung mengenali siapa kami dalam 3 detik pertama.`,
    runningSection: '01 | Fondasi & Identitas',
  });

  pub.drawSectionTitle('1.1 Ringkasan Brand, Produk & Ekosistem');
  const kbStory = (brand.knowledgeDocs || [])
    .map((d) => sanitizePdfText(d.brandStoryAndOverview || ''))
    .find((s) => s.length > 30);
  if (kbStory) {
    pub.drawParagraph(kbStory);
  }

  const rawDetailLines = sanitizePdfText(brand.productDetails || '', true)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawDetailLines.length > 1) {
    // Render cleanly by separating uppercase section lines from bullet lines
    let pendingBullets: string[] = [];
    const flushBullets = () => {
      if (pendingBullets.length > 0) {
        pub.drawBullets(pendingBullets);
        pendingBullets = [];
      }
    };
    for (const line of rawDetailLines) {
      const isSectionHeader =
        /^[A-Z0-9\s&()/@.,\-|]+:$/.test(line) ||
        (/^[A-Z0-9\s&()/@.\-|]{10,}$/.test(line.replace(/:$/, '')) && line.endsWith(':'));
      const isBullet = /^([-*]|\d+[.)])\s+/.test(line);
      if (isSectionHeader) {
        flushBullets();
        pub.drawParagraph(line.replace(/:$/, ''), { bold: true, fontSize: 10.5 });
      } else if (isBullet) {
        pendingBullets.push(line.replace(/^([-*]|\d+[.)])\s+/, ''));
      } else {
        flushBullets();
        pub.drawParagraph(line);
      }
    }
    flushBullets();
  } else if (!kbStory) {
    pub.drawParagraph(
      brand.productDetails ||
        `${brandName} bergerak di bidang ${niche} dengan fokus menghadirkan nilai nyata yang terukur bagi audiens utamanya.`
    );
  }

  pub.drawSectionTitle('1.2 Unique Selling Proposition (Pembeda Utama)');
  pub.drawCalloutBox(
    'Pernyataan Pembeda (USP)',
    brand.usp ||
      'Lengkapi USP spesifik yang membedakan brand ini dari pendekatan umum di industri.',
    'navy'
  );

  if (vp) {
    pub.drawSectionTitle('1.3 Arsitektur Value Proposition (B2C / B2B)');
    const primarySeg = vp.segmentPropositions?.[0];
    const vpBullets = [
      primarySeg?.vpFormulaSentence
        ? `Formula VP (${primarySeg.segmentName}): ${primarySeg.vpFormulaSentence}`
        : '',
      vp.emotionalAndCompliance?.emotionalPromise
        ? `Janji Emosional: ${vp.emotionalAndCompliance.emotionalPromise}`
        : '',
      vp.rationalValue?.costPerUseSummary
        ? `Nilai Rasional: ${vp.rationalValue.costPerUseSummary}`
        : '',
      primarySeg?.measurableProofPoints?.[0]
        ? `Jangkar Bukti Terukur: ${primarySeg.measurableProofPoints[0]}`
        : '',
    ].filter(Boolean);
    if (vpBullets.length > 0) {
      pub.drawBullets(vpBullets);
    }
  }

  // SECTION 2: 4 PAIN POINTS & PERBANDINGAN
  pub.startChapter({
    kicker: 'Bagian 02 | Masalah Pasar & Standar Baru',
    title: 'Tantangan Nyata Audiens & Perbandingan Pendekatan',
    lead: 'Konten yang mengonversi tidak dimulai dari pamer fitur, melainkan dari menyebut masalah audiens lebih akurat daripada cara mereka sendiri menggambarkannya.',
    runningSection: '02 | Masalah & Pembeda',
  });

  pub.drawSectionTitle('2.1 Daftar Core Pain Points Target Audiens');
  if (painPoints.length > 0) {
    pub.drawBullets(
      painPoints.map((p, idx) => `Tantangan #${idx + 1}: ${p}`),
      { prefix: '>' }
    );
  } else {
    pub.drawParagraph(
      'Belum ada pain point tercatat. Gunakan Worksheet di bagian akhir dokumen ini untuk merumuskan 4 tantangan utama audiens.'
    );
  }

  pub.drawSectionTitle('2.2 Pendekatan Lama vs Standar Baru Kami');
  pub.drawComparisonTable('Pendekatan Lama / Konvensional', `Standar ${brandName}`, [
    {
      left: 'Komunikasi acak tanpa peta masalah, panduan visual, atau pilar pesan yang jelas.',
      right: `Sistem Brand Brain ${brandName}: pesan tajam, visual seragam, dan CTA natural.`,
    },
    {
      left: 'Konten generik, klise, atau sekadar ikut tren tanpa solusi konkret bagi audiens.',
      right: truncateText(
        brand.usp || 'Pendekatan berbasis realitas audiens dan solusi yang langsung bisa dipraktikkan.',
        135
      ),
    },
    {
      left: 'Eksekusi terpisah-pisah tanpa alur validasi penawaran dan evaluasi dampak berkala.',
      right: 'Pilar konten terukur dengan peta jalan 30-60-90 hari dan standar guardrail redaksi.',
    },
  ]);

  // SECTION 3: TONE OF VOICE & GUARDRAIL
  pub.startChapter({
    kicker: 'Bagian 03 | Karakter Suara & Guardrail',
    title: 'Tone of Voice, Do\'s & Don\'ts Komunikasi',
    lead: 'Siapa pun yang menulis caption, skrip Reels, atau proposal atas nama brand ini wajib lulus dari panduan suara dan daftar pantangan di bawah ini.',
    runningSection: '03 | Suara & Guardrail',
  });

  pub.drawCalloutBox(
    'Gaya Suara Resmi (Tone of Voice)',
    brand.toneOfVoice.style || 'Jelas, natural, profesional, dan langsung menyentuh inti kebutuhan audiens.',
    'navy'
  );

  pub.drawCalloutBox(
    "Yang Wajib Digunakan (Do's)",
    doUse.length > 0
      ? doUse
      : [
          'Gunakan bahasa Indonesia natural dan contoh situasi nyata audiens.',
          'Tutup setiap konten dengan 1 langkah praktis atau CTA ringan yang relevan.',
        ],
    'green'
  );

  pub.drawCalloutBox(
    "Yang Wajib Dihindari (Don'ts & Kata Terlarang)",
    avoidWords.length > 0
      ? avoidWords
      : ['Klaim berlebihan tanpa bukti', 'Bahasa klise yang menggurui audiens'],
    'red'
  );

  // SECTION 4: TARGET AUDIENS & KOMPETITOR
  pub.startChapter({
    kicker: 'Bagian 04 | Target Pasar & Kompetisi',
    title: 'Profil Audiens Ideal, Psikografi & Peta Kompetitor',
    runningSection: '04 | Audiens & Kompetitor',
  });

  pub.drawSectionTitle('4.1 Demografi & Fokus Audiens Utama');
  pub.drawParagraph(
    brand.targetAudience.demographics || 'Lengkapi segmen demografi utama (usia, peran, lokasi, fase).'
  );

  pub.drawSectionTitle('4.2 Psikografi, Kebiasaan & Aspirasi');
  pub.drawParagraph(
    brand.targetAudience.psychographics ||
      'Lengkapi apa yang membuat audiens jenuh, apa yang mereka cari, dan hasil apa yang mereka harapkan.'
  );

  pub.drawSectionTitle('4.3 Peta Kompetitor & Ruang Kosong yang Kami Menangkan');
  if (competitors.length > 0) {
    pub.drawBullets(competitors);
  } else {
    pub.drawParagraph('Belum ada kompetitor tercatat. Catat 2-3 tipe kompetitor utama di Brand Brain.');
  }

  // SECTION 5: IDENTITAS VISUAL & ARAHAN PRODUKSI
  pub.startChapter({
    kicker: 'Bagian 05 | Sistem Identitas Visual',
    title: 'Palet Warna Resmi, Tipografi & Arahan Estetika',
    lead: 'Konsistensi warna, huruf, dan mood visual membangun ingatan merek bahkan sebelum audiens sempat membaca nama akun.',
    runningSection: '05 | Identitas Visual',
  });

  pub.drawSectionTitle('5.1 Palet 4 Warna Resmi');
  pub.drawSwatchesRow([
    { label: 'Warna Utama', hex: palette.rawPrimary, role: 'Otoritas / Header' },
    { label: 'Warna Latar', hex: palette.rawSecondary, role: 'Kanvas Baca Bersih' },
    { label: 'Warna Aksen', hex: palette.rawAccent, role: 'CTA & Sorotan Poin' },
    { label: 'Pendukung', hex: `#${palette.support}`, role: 'Elemen Grafis / UI' },
  ]);

  pub.drawSectionTitle('5.2 Tipografi, Layout & Atribut Identitas');
  pub.drawBullets([
    `Sistem Tipografi: ${fontOpt.label} (${fontOpt.description})`,
    `Gaya Layout Poster: ${vi.layoutStyle}`,
    `Watermark / Handle Resmi: ${handle}`,
    `Aturan Porsi Warna: Dominan ${palette.rawSecondary} & ${palette.rawPrimary} dengan aksen ${palette.rawAccent} maksimal 10-15% untuk sorotan angka, garis pemisah, dan CTA.`,
  ]);

  const visualDoc = (brand.knowledgeDocs || []).find(
    (d) => (d.visualAndPhotoGuidelines || '').trim().length > 12
  );
  if (visualDoc) {
    const cleanVisualGuide = sanitizePdfText(visualDoc.visualAndPhotoGuidelines || '');
    const visualBlocks = cleanVisualGuide
      .split(/(?=(?:TIPOGRAFI & GAYA LAYOUT:|ARAHAN B-ROLL|MODE PRODUKSI|ATURAN VISUAL|STANDAR FOTOGRAFI))/g)
      .map((s) => s.trim())
      .filter(Boolean);
    pub.drawCalloutBox(
      `Arahan Visual & Produksi (${visualDoc.docTitle})`,
      visualBlocks.length > 1 ? visualBlocks : cleanVisualGuide,
      'sand'
    );
  }

  // SECTION 6: PORTOFOLIO, PILAR KONTEN & PETA JALAN
  pub.startChapter({
    kicker: 'Bagian 06 | Eksekusi & Pertumbuhan',
    title: 'Program Unggulan, Komposisi Pilar & Peta Jalan 90 Hari',
    runningSection: '06 | Pilar & Peta Jalan',
  });

  if (showcases.length > 0) {
    pub.drawSectionTitle('6.1 Program / Studi Kasus Unggulan');
    for (const proj of showcases.slice(0, 4)) {
      pub.drawCalloutBox(
        `${proj.projectName}${proj.clientOrContext ? ` | ${proj.clientOrContext}` : ''}`,
        proj.visualHook,
        'sand'
      );
    }
  }

  pub.drawSectionTitle(`6.2 Komposisi ${pillars.length} Pilar Konten`);
  pub.drawPillarBars(pillars);

  pub.drawSectionTitle('6.3 Peta Jalan Implementasi & Validasi');
  for (const step of roadmap) {
    pub.drawCalloutBox(`${step.phase} - ${step.title}`, step.detail, 'accent');
  }

  // SECTION 7: PRINTABLE AUDIT CHECKLIST & CLIENT WORKSHEET
  pub.startChapter({
    kicker: 'Bagian 07 | Lampiran Kerja Siap Cetak',
    title: `Checklist Audit & Catatan Review ${brandName}`,
    lead: 'Gunakan halaman ini setiap 30 hari bersama tim atau klien untuk mengecek apakah seluruh kanal sosial media dan materi penjualan masih selaras dengan Brand Brain.',
    runningSection: '07 | Audit & Worksheet',
  });

  pub.drawChecklist([
    {
      num: 1,
      label: 'Bio profil & tautan utama langsung menjelaskan siapa target dan nilai inti brand.',
    },
    {
      num: 2,
      label: 'Minimal 80% konten 30 hari terakhir sesuai 4 pain points & komposisi pilar resmi.',
    },
    {
      num: 3,
      label: `Palet warna (${palette.rawPrimary}, ${palette.rawSecondary}, ${palette.rawAccent}) dan font terjaga di setiap feed & video.`,
    },
    {
      num: 4,
      label: 'Nol pelanggaran daftar pantangan (Don\'ts) pada judul, hook, maupun caption.',
    },
    {
      num: 5,
      label: 'Setiap minggu ada minimal 1 konten saveable/edukatif dan 1 jembatan menuju Lead Magnet / penawaran.',
    },
    {
      num: 6,
      label: 'Data Save Rate, Share Rate, dan komentar pertanyaan audiens sudah dicatat ke riset bulan berikutnya.',
    },
  ]);

  pub.drawWorksheetBox(
    'A',
    'Temuan Audit Bulan Ini (Apa yang Paling Berhasil & Paling Lemah?)',
    'Catat 2 konten dengan Save/Share tertinggi serta 1 celah pesan atau visual yang perlu diperbaiki.',
    4
  );
  pub.drawWorksheetBox(
    'B',
    'Fokus Eksekusi 30 Hari Berikutnya & Target Angka',
    'Tentukan 1 serial prioritas, 1 lead magnet atau penawaran uji coba, serta PIC eksekusinya.',
    4
  );

  pub.finalizeChrome();
  const fileName = `${safeFileSlug(brandName)}-master-brand-brain-playbook.pdf`;
  pub.doc.save(fileName);
  return fileName;
}

// ============================================================================
// DELIVERABLE 2: THE BRAND BRAIN BLUEPRINT - COMPLETE 14-CHAPTER EBOOK (.PDF A4)
// ============================================================================

export async function exportBrandBrainBlueprintEbookPdf(): Promise<string> {
  const palette = resolveA4Palette(undefined); // Official Navy #172B45 · Off-White #F5F4F0 · Accent #F19A38
  const year = new Date().getFullYear();

  const pub = new A4EditorialPublisher(palette, {
    runningLeft: 'THE BRAND BRAIN BLUEPRINT | EDISI 2026',
    footerLeft: `The Brand Brain Blueprint - Master Kit & Panduan 14 Bab (MARKETEAM Ecosystem ${year})`,
  });

  // --------------------------------------------------------------------------
  // COVER PAGE
  // --------------------------------------------------------------------------
  pub.drawCoverPage({
    kicker: 'Digital Playbook & Master Framework | 14 Bab + 3 Studi Kasus + 12 Prompt AI',
    title: 'THE BRAND BRAIN BLUEPRINT',
    subtitle:
      'Cara Menyusun Sistem Identitas, Pitch Deck 12 Slide & Mesin Konten Berkelanjutan Tanpa Kehilangan Arah',
    description:
      'Panduan praktis untuk Founder, UMKM, Kreator Media Digital, dan Agensi agar tidak lagi membuat konten acak. Dilengkapi kerangka 12 slide Master Brand Brain, 3 bedah studi kasus nyata Indonesia, 12 prompt AI siap salin, Checklist Audit 1 halaman, dan Worksheet klien siap cetak.',
    tagline:
      'Brand yang kuat bukan yang paling keras berteriak, melainkan yang paling jernih sistem berpikirnya.',
    highlights: [
      { label: 'Struktur Lengkap', value: '14 Bab Praktis + 2 Lampiran Siap Cetak' },
      { label: 'Studi Kasus Nyata', value: 'Kaidah Kerja, GARVINOES & obeeAcademy' },
      { label: 'Bonus Eksekusi', value: '12 Prompt AI + Checklist Audit 15 Poin' },
    ],
    footerMeta: `The Brand Brain Blueprint  |  Edisi Perdana ${year}  |  Disusun dengan Standar MARKETEAM`,
  });

  // --------------------------------------------------------------------------
  // PENGANTAR & DAFTAR ISI
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Pengantar & Peta Buku',
    title: 'Daftar Isi & Cara Menggunakan Blueprint Ini',
    lead: 'Buku ini sengaja ditulis tanpa teori bertele-tele. Setiap bab langsung memetakan 1 blok penting dari Master Brand Brain agar Anda bisa membaca 15 menit lalu langsung mengisi lembar kerja atau pitch deck Anda hari ini juga.',
    runningSection: 'Daftar Isi',
  });

  pub.drawSectionTitle('Bagian I - Fondasi Strategi (Bab 1 - 4)');
  pub.drawBullets([
    'Bab 1: Kenapa Konten Rapi Saja Tidak Cukup Tanpa Brand Brain',
    'Bab 2: Merumuskan Identitas, Manifesto & 3 Angka Bukti (Slide 1-2)',
    'Bab 3: Memetakan 4 Pain Points Nyata Target Pasar (Slide 3)',
    'Bab 4: Value Proposition & Tabel Cara Lama vs Standar Baru (Slide 4)',
  ]);

  pub.drawSectionTitle('Bagian II - Karakter, Audiens & Visual (Bab 5 - 7)');
  pub.drawBullets([
    'Bab 5: Brand Values, Tone of Voice & Guardrail Do\'s / Don\'ts (Slide 5)',
    'Bab 6: Beachhead Audience 60 Hari & Peta Kompetitor (Slide 6)',
    'Bab 7: Sistem Identitas Visual 4 Warna, Tipografi & Arahan Foto/B-Roll (Slide 7)',
  ]);

  pub.drawSectionTitle('Bagian III - Monetisasi, Sistem & Eksekusi (Bab 8 - 12)');
  pub.drawBullets([
    'Bab 8: Arsitektur 3 Tangga Nilai & Monetisasi (Slide 8)',
    'Bab 9: Sistem Produksi Berkelanjutan, Faceless & Standar Kualitas (Slide 9)',
    'Bab 10: Portofolio, Serial Unggulan & Bukti Dampak (Slide 10)',
    'Bab 11: Komposisi Pilar Konten & Peta Jalan 30-60-90 Hari (Slide 11)',
    'Bab 12: Halaman Penutup & CTA Kolaborasi yang Mengonversi (Slide 12)',
  ]);

  pub.drawSectionTitle('Bagian IV - Studi Kasus Nyata, Prompt AI & Lampiran Cetak');
  pub.drawBullets([
    'Bab 13: 3 Bedah Studi Kasus Nyata (Kaidah Kerja, GARVINOES, obeeAcademy)',
    'Bab 14: Pustaka 12 Prompt AI Siap Salin + Alur Automasi di MARKETEAM',
    'Lampiran A: Checklist Audit Brand Brain 1 Halaman (Skor 0-15)',
    'Lampiran B: Master Brand Brain Worksheet (12 Kotak Isian Siap Cetak)',
  ]);

  // --------------------------------------------------------------------------
  // BAB 1
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian I | Bab 01',
    title: 'Kenapa Konten Rapi Saja Tidak Cukup Tanpa Brand Brain',
    lead: 'Banyak bisnis dan kreator rajin posting setiap hari, memakai desain bagus, bahkan sempat viral sekali - tetapi 3 bulan kemudian tetap sulit dipercaya dan susah menjual. Akar masalahnya hampir selalu sama: tidak punya Brand Brain.',
    runningSection: 'Bab 01 | Fondasi Brand Brain',
  });

  pub.drawParagraph(
    'Tanpa dokumen pusat yang mengunci siapa audiens Anda, masalah apa yang Anda selesaikan, gaya bahasa apa yang dipakai, serta ke mana arah monetisasinya, setiap ide konten berubah menjadi tebakan harian. Hari Senin terdengar formal, hari Rabu ikut tren meme yang tidak nyambung, hari Jumat tiba-tiba hard-selling diskon. Di mata audiens, akun seperti ini terasa asing dan mudah dilupakan.'
  );

  pub.drawSectionTitle('Apa Itu Brand Brain?');
  pub.drawParagraph(
    'Brand Brain adalah satu sumber kebenaran tunggal (Single Source of Truth) yang merangkum strategi merek, karakter suara, panduan visual, arsitektur produk, dan peta konten dalam 12 blok terhubung. Berbeda dari Brand Guideline konvensional yang hanya berisi aturan logo dan warna, Brand Brain menjembatani strategi bisnis langsung ke meja produksi konten harian.'
  );

  pub.drawComparisonTable('Kerja Konten Tanpa Brand Brain', 'Kerja Konten Dengan Brand Brain', [
    {
      left: 'Setiap minggu bingung mau posting apa; ide datang dari mood atau ikut-ikutan kompetitor.',
      right: 'Setiap ide lahir dari 4 Pain Points dan komposisi pilar konten yang jelas porsinya.',
    },
    {
      left: 'Begitu ganti desainer, admin, atau pakai AI, gaya tulisan dan visual langsung berubah.',
      right: 'Siapa pun yang menulis - manusia maupun AI - menghasilkan nada suara yang seragam.',
    },
    {
      left: 'Saat diajak kolaborasi klien atau sponsor, panik menyusun company profile dari nol.',
      right: '12 blok Brand Brain otomatis menjadi Pitch Deck 12 Slide dan Playbook siap kirim.',
    },
  ]);

  pub.drawCalloutBox(
    'Mini Action Step Bab 1',
    'Buka 9 unggahan terakhir akun Anda hari ini. Tutup nama akun dan fotonya. Tanyakan secara jujur: apakah orang asing bisa langsung mengenali ciri khas warna, gaya bicara, dan siapa target pembaca Anda dalam 5 detik? Jika belum, saatnya membangun Brand Brain dari Bab 2.',
    'accent'
  );

  // --------------------------------------------------------------------------
  // BAB 2
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian I | Bab 02 | Slide 1-2',
    title: 'Merumuskan Identitas, Manifesto & 3 Angka Bukti',
    lead: 'Dua halaman pertama Pitch Deck atau halaman Tentang Kami harus menjawab 3 pertanyaan dalam 15 detik: Siapa Anda? Apa keyakinan utama Anda? Dan kenapa Anda layak dipercaya?',
    runningSection: 'Bab 02 | Identitas & Manifesto',
  });

  pub.drawSectionTitle('1. Rumus Manifesto 1 Kalimat');
  pub.drawParagraph(
    'Manifesto bukan slogan kosong seperti "Kualitas Terbaik Harga Bersahabat". Manifesto adalah janji perubahan yang Anda perjuangkan untuk audiens. Panjang idealnya 6 sampai 12 kata sehingga mudah diingat dan pantas dipasang di cover deck maupun bio profil.'
  );
  pub.drawCalloutBox(
    'Contoh Manifesto yang Tajam',
    [
      'Kaidah Kerja (Media Karier): "Memahami Dunia Kerja, Menjalani Karier Lebih Baik."',
      'GARVINOES (Produk Fisik): "Jam Tangan Lokal Berkarakter untuk Ritme Kerja Modern."',
      'obeeAcademy (Edukasi): "Belajar Praktis Berbasis Proyek Nyata, Bukan Sekadar Teori."',
    ],
    'navy'
  );

  pub.drawSectionTitle('2. Memilih 3 Angka Bukti (Meski Baru Mulai!)');
  pub.drawParagraph(
    'Kesalahan terbesar brand baru adalah mengosongkan angka bukti atau mengarang angka besar. Jika Anda belum punya 10.000 pelanggan, jangan memaksa menulis jumlah pelanggan. Gunakan 3 jenis angka bukti yang jujur dan tetap berwibawa:'
  );
  pub.drawBullets([
    'Angka Arsitektur: misal "6 Pilar Editorial", "4 Serial Unggulan", atau "12 Modul Praktik".',
    'Angka Standar Mutu: misal "100% Riset Fakta vs Opini", "Garansi 12 Bulan", atau "3 Tahap QC".',
    'Angka Rekam Jejak Awal: misal "5+ Proyek Terdokumentasi", "30+ Template Siap Pakai", atau "8 Draft Perdana".',
  ]);

  pub.drawCalloutBox(
    'Mini Action Step Bab 2',
    'Tulis 1 paragraf kisah latar belakang (maksimal 4 kalimat) yang menyebut apa yang membedakan brand Anda dari 2 jenis kompetitor paling umum, lalu pilih 3 angka bukti jujur untuk Slide 1 dan Slide 2.',
    'accent'
  );

  // --------------------------------------------------------------------------
  // BAB 3
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian I | Bab 03 | Slide 3',
    title: 'Memetakan 4 Pain Points Nyata Target Pasar',
    lead: 'Jika audiens merasa "kok akun ini tahu persis apa yang lagi aku alami?", mereka akan menekan tombol Save, Follow, lalu membuka dompet jauh lebih cepat.',
    runningSection: 'Bab 03 | 4 Pain Points',
  });

  pub.drawParagraph(
    'Pain point bukan sekadar kalimat abstrak seperti "kurang produktif" atau "ingin tampil keren". Pain point yang kuat selalu menggambarkan situasi spesifik yang terjadi di hari Selasa sore atau saat rapat mingguan. Batasi tepat 4 Pain Points Utama agar tajam dan mudah dipetakan ke ide konten.'
  );

  pub.drawSectionTitle('4 Lensa Menggali Pain Points');
  pub.drawBullets([
    'Nyeri Relasi / Emosi: konflik dengan atasan, bingung menghadapi klien sulit, atau rasa tidak dihargai.',
    'Nyeri Waktu & Beban: pekerjaan menumpuk, karyawan rajin malah sering ditambah beban, atau proses produksi lambat.',
    'Nyeri Finansial / Margin: gaji terasa tidak sebanding tanggung jawab, atau bisnis terjebak perang harga.',
    'Nyeri Masa Depan / Status: karier terasa mandek bertahun-tahun, atau takut membeli produk yang tidak sesuai ekspektasi.',
  ]);

  pub.drawCalloutBox(
    'Cara Mengumpulkan Bahasa Verbatim (Gratis)',
    'Jangan mengarang di ruang rapat. Buka kolom komentar kompetitor, ulasan bintang 2-3 di marketplace, forum Threads/X, serta chat pertanyaan pelanggan di WhatsApp. Salin kalimat asli mereka persis kata per kata - itulah bahan hook terbaik Anda.',
    'green'
  );

  // --------------------------------------------------------------------------
  // BAB 4
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian I | Bab 04 | Slide 4',
    title: 'Value Proposition & Tabel Cara Lama vs Standar Baru',
    lead: 'Otak manusia memproses perbandingan jauh lebih cepat daripada penjelasan panjang. Karena itu Slide 4 selalu memadukan 1 pernyataan positioning + tabel 3 baris perbandingan.',
    runningSection: 'Bab 04 | Value Proposition',
  });

  pub.drawSectionTitle('Rumus Positioning Statement 1 Kalimat');
  pub.drawCalloutBox(
    'Template Siap Pakai',
    '[Nama Brand] hadir untuk [Segmen Audiens Spesifik] yang mengalami [Masalah Utama], melalui pendekatan [Mekanisme Unik Anda] agar mereka mencapai [Hasil Nyata] tanpa [Hambatan yang Mereka Benci].',
    'navy'
  );

  pub.drawSectionTitle('Menyusun Tabel Cara Lama vs Standar Baru Tanpa Menjelekkan');
  pub.drawParagraph(
    'Aturan emas perbandingan adalah menyerang "cara lama / metode usang", BUKAN menyebut nama merek kompetitor. Bandingkan 3 dimensi utama: (1) Kualitas Pesan/Produk, (2) Sistem & Konsistensi, dan (3) Dampak Jangka Panjang.'
  );
  pub.drawComparisonTable('Cara Lama (Yang Bikin Jenuh)', 'Standar Baru (Janji Brand Anda)', [
    {
      left: 'Saran motivasi klise atau janji manis tanpa langkah kerja nyata.',
      right: 'Kerangka praktik 5 menit dan sudut pandang seimbang yang langsung bisa dipakai.',
    },
    {
      left: 'Kualitas berubah-ubah tergantung mood atau siapa yang sedang mengerjakan.',
      right: 'Standar operasional terdokumentasi di Brand Brain dengan kontrol mutu konsisten.',
    },
    {
      left: 'Putus hubungan setelah transaksi selesai tanpa pendampingan.',
      right: 'Ekosistem edukasi, template pendukung, dan evaluasi hasil secara berkala.',
    },
  ]);

  // --------------------------------------------------------------------------
  // BAB 5
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian II | Bab 05 | Slide 5',
    title: "Brand Values, Tone of Voice & Guardrail Do's / Don'ts",
    lead: 'Nilai inti bukan hiasan dinding kantor. Nilai inti adalah aturan keputusan saat Anda bingung memilih mana konten yang boleh tayang dan mana yang harus ditolak.',
    runningSection: 'Bab 05 | Suara & Guardrail',
  });

  pub.drawSectionTitle('1. Cukup 3 Nilai Inti yang Operasional');
  pub.drawParagraph(
    'Hindari kata klise seperti "Integritas, Inovasi, Profesionalisme" tanpa penjelasan perilaku. Ubah menjadi prinsip kerja yang bisa dicek: contohnya pada Kaidah Kerja, 3 nilainya adalah (1) Relate + Insight + Solution di setiap konten, (2) Dua Kacamata Seimbang, dan (3) Akurasi, Etika & Privasi (pisahkan fakta vs opini).'
  );

  pub.drawSectionTitle('2. Kenapa Daftar Don\'ts Lebih Sakti dari Do\'s?');
  pub.drawParagraph(
    'Ketika Anda memberi tahu penulis atau AI: "Tulis dengan bahasa profesional dan hangat", hasilnya masih bisa melebar ke 20 gaya berbeda. Namun begitu Anda mengunci daftar pantangan - misalnya: Dilarang menulis "pejuang rupiah", "kerja keras tidak mengkhianati hasil", nada menggurui, atau klikbait menyesatkan - karakter brand Anda seketika menjadi sangat tajam dan berkelas.'
  );

  pub.drawCalloutBox(
    'Uji Cepat Tone of Voice',
    'Ambil 1 paragraf caption Anda, lalu bacalah dengan suara keras. Bayangkan Anda berbicara dengan rekan kerja senior di kedai kopi yang tenang. Jika terasa terlalu kaku seperti surat dinas, lunakkan. Jika terasa terlalu heboh seperti brosur diskon, rapikan.',
    'sand'
  );

  // --------------------------------------------------------------------------
  // BAB 6
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian II | Bab 06 | Slide 6',
    title: 'Menentukan Beachhead Audience 60 Hari & Peta Kompetitor',
    lead: 'Mencoba berbicara kepada "semua orang usia 18-55 tahun" adalah cara tercepat membuat pesan Anda terasa hambar bagi semua orang. Menangkan 1 pantai pendaratan (Beachhead) lebih dulu.',
    runningSection: 'Bab 06 | Beachhead & Kompetitor',
  });

  pub.drawSectionTitle('Konsep Beachhead Hari 1-60');
  pub.drawParagraph(
    'Dalam strategi peluncuran, Beachhead Audience adalah 1 segmen paling spesifik dan paling lapar solusi yang Anda fokuskan selama 60 hari pertama. Setelah posisi Anda kuat di kelompok ini, audiens sekunder akan ikut tertarik secara alami.'
  );
  pub.drawBullets([
    'Terlalu luas (Lemah): "Karyawan dan mahasiswa di Indonesia yang ingin sukses."',
    'Beachhead Tajam (Kuat): "Karyawan berpengalaman 2-7 tahun (usia 24-36 tahun, Staf Senior menuju Calon Supervisor / Team Leader baru) yang lelah dengan motivasi klise dan butuh sistem kerja rapi."',
  ]);

  pub.drawSectionTitle('Memetakan Celah Kosong di Antara Kompetitor');
  pub.drawParagraph(
    'Kelompokkan kompetitor menjadi 2 kutub ekstrem, lalu tempatkan brand Anda di titik temu yang belum digarap rapi. Contoh: di niche dunia kerja, Kutub A adalah "Akun Motivasi Klise" (rapi tapi tidak membumi), Kutub B adalah "Akun Curhat/Meme Kantor" (relatable tapi minim solusi dan menyalahkan satu pihak). Celah kosongnya? Media editorial yang relatable sekaligus objektif memberi solusi dua sisi.'
  );

  // --------------------------------------------------------------------------
  // BAB 7
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian II | Bab 07 | Slide 7',
    title: 'Sistem Identitas Visual 4 Warna, Tipografi & Arahan B-Roll',
    lead: 'Identitas visual yang rapi tidak harus rumit. Cukup kunci 4 warna, 1 keluarga font utama, 1 pola layout, dan 1 standar visual foto atau video latar.',
    runningSection: 'Bab 07 | Identitas Visual',
  });

  pub.drawSectionTitle('Aturan Emas 4 Swatch Warna (Porsi 60 - 30 - 10)');
  pub.drawSwatchesRow([
    { label: 'Warna Utama', hex: '#172B45', role: '30% Otoritas / Header' },
    { label: 'Warna Latar', hex: '#F5F4F0', role: '60% Kanvas Baca' },
    { label: 'Warna Aksen', hex: '#F19A38', role: '10% CTA & Sorotan' },
    { label: 'Pendukung', hex: '#3569A8', role: 'Grafik / Aksen Sekunder' },
  ]);

  pub.drawBullets([
    'Warna Latar (60%): memberi ruang bernapas agar teks mudah dibaca di layar HP tanpa membuat mata lelah.',
    'Warna Utama (30%): warna gelap atau berkarakter yang memancarkan kewibawaan brand (misal Navy, Emerald, Espresso).',
    'Warna Aksen (10%): dipakai hemat HANYA untuk tombol CTA, garis tipis, angka kunci, atau highlight kata penting.',
    'Warna Pendukung: dipakai pada grafik, badge kecil, atau variasi halus agar tidak monoton.',
  ]);

  pub.drawSectionTitle('Arahan Foto Autentik & Ambient Editorial B-Roll');
  pub.drawParagraph(
    'Untuk brand produk fisik, gunakan pencahayaan natural dan konteks pemakaian nyata (bukan stok foto kaku). Untuk media digital faceless (tanpa tampil wajah), gunakan gaya Ambient Editorial B-Roll: potongan video suasana autentik 2-4 detik seperti rintik hujan di kaca, perjalanan kereta komuter, meja kerja sore hari, atau kopi pagi dengan overlay gelap konsisten dan tipografi besar yang mudah dibaca.'
  );

  // --------------------------------------------------------------------------
  // BAB 8
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian III | Bab 08 | Slide 8',
    title: 'Arsitektur 3 Tangga Nilai & Monetisasi',
    lead: 'Jangan memaksa orang yang baru mengenal Anda 30 detik langsung membeli produk termahal. Bangun 3 anak tangga agar kepercayaan naik secara alami.',
    runningSection: 'Bab 08 | Tangga Monetisasi',
  });

  pub.drawCalloutBox(
    'Tangga 01 - Audience Builder (Gratis & Organik)',
    'Tujuan: Membuat target pasar menemukan Anda, merasa dipahami, dan mulai percaya. Format: 3-4 Serial konten unggulan di Instagram Carousel, Reels, TikTok, dan Threads. Metrik utama: Save Rate, Share Rate, dan pertumbuhan pengikut relevan.',
    'sand'
  );
  pub.drawCalloutBox(
    'Tangga 02 - Lead Magnet / Entry Offer (Gratis Tukar Kontak atau Harga Terjangkau)',
    'Tujuan: Menguji apakah audiens benar-benar mau bertindak, bukan sekadar menonton. Contoh: Template 1 halaman gratis via kata kunci komentar ("RAPI"), Checklist Audit PDF, sampel produk, atau sesi mini-audit 15 menit.',
    'accent'
  );
  pub.drawCalloutBox(
    'Tangga 03 - Core Product, High-Ticket & Kemitraan (Profit Utama)',
    'Tujuan: Memberikan solusi menyeluruh yang menghasilkan arus kas sehat. Contoh: Work Productivity Toolkit, paket produk fisik bundling/korporat, pelatihan in-house B2B, lisensi SaaS, atau sponsorship media yang beretika.',
    'navy'
  );

  // --------------------------------------------------------------------------
  // BAB 9
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian III | Bab 09 | Slide 9',
    title: 'Sistem Produksi Berkelanjutan, Faceless & Standar Kualitas',
    lead: 'Konsistensi kalah oleh motivasi, tetapi menang oleh sistem. Kuncinya adalah memproduksi dalam batch (gelombang) dan mendaur ulang 1 topik riset ke beberapa format.',
    runningSection: 'Bab 09 | Sistem Produksi',
  });

  pub.drawSectionTitle('Aturan 1 Riset -> 4 Format (Anti Kelelahan Konten)');
  pub.drawBullets([
    '1. Carousel 4:5 (Saveable): membedah alur logika atau checklist langkah demi langkah secara visual.',
    '2. Reels / TikTok 9:16 (Reach): ambil 1 sudut paling tajam berdurasi 35-55 detik dengan Ambient B-Roll + teks kinetik.',
    '3. Utas Threads / X (Diskusi): ubah sudut pandangnya menjadi pertanyaan pemantik opini atau studi kasus singkat.',
    '4. Story Interaktif (Kedekatan): buat polling 2 pilihan untuk membaca langsung realitas pengikut Anda.',
  ]);

  pub.drawSectionTitle('4 Standar Kelulusan Sebelum Tayang (Quality Gate)');
  pub.drawChecklist([
    { label: 'Relevan dengan salah satu dari 4 Pain Points dan 1 Pilar Konten yang jelas.' },
    { label: 'Fakta terpisah tegas dari opini; nol klaim statistik mengarang.' },
    { label: 'Teks di layar HP terbaca dalam 2 detik tanpa memicingkan mata.' },
    { label: 'Memiliki 1 penutup jelas: langkah praktis, pertanyaan diskusi, atau CTA lembut.' },
  ]);

  // --------------------------------------------------------------------------
  // BAB 10
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian III | Bab 10 | Slide 10',
    title: 'Portofolio, Serial Unggulan & Bukti Dampak',
    lead: 'Audiens dan calon mitra selalu bertanya satu hal di dalam hati: "Apa bukti nyata pendekatan Anda bekerja?" Slide 10 menjawab keraguan ini secara elegan.',
    runningSection: 'Bab 10 | Portofolio & Bukti',
  });

  pub.drawParagraph(
    'Untuk agensi, edukasi, atau bisnis jasa, tampilkan 3 studi kasus klien terbaik dengan format ringkas: Situasi Awal -> Pendekatan yang Diterapkan -> Hasil Terukur. Namun bagaimana jika Anda adalah media digital baru atau produk baru yang belum memiliki banyak testimoni klien?'
  );
  pub.drawCalloutBox(
    'Solusi Untuk Brand Baru: Tampilkan 3 Serial / Produk Signature',
    'Alih-alih membiarkan Slide 10 kosong, jadikan 3 Serial Unggulan atau 3 Koleksi Signature Anda sebagai bukti konsep. Jelaskan formatnya, masalah spesifik yang dibedah, dan nilai pembedanya - persis seperti Kaidah Kerja menampilkan serial "DUA KACAMATA", "SISTEM KERJA RAPI", dan "NAIK LEVEL KARIER".',
    'navy'
  );

  // --------------------------------------------------------------------------
  // BAB 11
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian III | Bab 11 | Slide 11',
    title: 'Komposisi Pilar Konten & Peta Jalan 30-60-90 Hari',
    lead: 'Tanpa bobot persentase, akun bisnis cenderung 80% jualan (ditinggalkan audiens) atau 100% hiburan (ramai tapi nol penjualan). Peta 90 hari menjaga fokus tetap realistis.',
    runningSection: 'Bab 11 | Pilar & Peta 90 Hari',
  });

  pub.drawSectionTitle('Contoh Distribusi Pilar Sehat (Total 100%)');
  pub.drawPillarBars([
    {
      label: 'Pilar 1 - Masalah Nyata & Reach',
      pct: 30,
      desc: 'Menarik audiens baru lewat situasi nyata yang sangat relatable dan mudah dibagikan.',
    },
    {
      label: 'Pilar 2 - Edukasi & Sistem Praktis',
      pct: 30,
      desc: 'Membangun otoritas dan Save Rate lewat panduan konkret yang bisa langsung dipakai.',
    },
    {
      label: 'Pilar 3 - Diferensiasi & Bukti Nyata',
      pct: 20,
      desc: 'Menunjukkan keunikan cara berpikir brand, studi kasus, dan nilai inti.',
    },
    {
      label: 'Pilar 4 - Komunitas & Diskusi',
      pct: 10,
      desc: 'Mendengar keluhan audiens secara langsung lewat polling, Q&A, dan utas.',
    },
    {
      label: 'Pilar 5 - Jembatan Penawaran / Lead Magnet',
      pct: 10,
      desc: 'Mengarahkan audiens hangat menuju template gratis, konsultasi, atau katalog produk.',
    },
  ]);

  pub.drawSectionTitle('Ritme Eksekusi 90 Hari yang Tidak Membakar Tim');
  pub.drawBullets([
    'Hari 1-30 (Validasi Pesan & Ritme): Kunci 3-4 serial, uji variasi hook, catat metrik Save/Share tertinggi.',
    'Hari 31-60 (Validasi Minat / Lead Magnet): Rilis 1 aset gratis bernilai tinggi untuk mengukur berapa banyak audiens yang mau mengambil langkah aktif.',
    'Hari 61-90 (Validasi Monetisasi Pertama): Luncurkan penawaran inti versi paling ramping berdasarkan data pertanyaan terbanyak dari Hari 1-60.',
  ]);

  // --------------------------------------------------------------------------
  // BAB 12
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian III | Bab 12 | Slide 12',
    title: 'Halaman Penutup & CTA Kolaborasi yang Mengonversi',
    lead: 'Banyak Pitch Deck keren berakhir antiklimaks hanya dengan tulisan besar "TERIMA KASIH". Itu membuang momen terbaik saat pembaca sedang antusias.',
    runningSection: 'Bab 12 | Penutup & CTA',
  });

  pub.drawParagraph(
    'Halaman penutup wajib memberi 3 jalur langkah selanjutnya yang sangat jelas sehingga calon klien, sponsor, atau mitra tidak perlu menebak cara bekerja sama dengan Anda. Sesuaikan 3 kotak CTA dengan arketipe bisnis Anda:'
  );
  pub.drawBullets([
    'Untuk Media Digital: (1) Kolaborasi Konten & Liputan, (2) Media Partner & Sponsorship, (3) Distribusi Produk Digital & Toolkit.',
    'Untuk Bisnis Jasa / Edukasi: (1) Sesi Diskusi Kebutuhan 15 Menit, (2) Proposal & Scope Custom, (3) Kick-Off Implementasi.',
    'Untuk Produk Fisik / UMKM: (1) Pembelian Retail & Bundling, (2) Corporate Gifting / Custom Order, (3) Kemitraan Reseller & Distributor.',
  ]);
  pub.drawCalloutBox(
    'Aturan Kontak Bersih',
    'Tampilkan maksimal 4 titik kontak resmi yang aktif dibalas: Website/Platform utama, Instagram/Threads, WhatsApp Bisnis, dan Email resmi. Pastikan semuanya klikabel dan konsisten dengan watermark di setiap slide.',
    'green'
  );

  // --------------------------------------------------------------------------
  // BAB 13 - 3 BEDAH STUDI KASUS NYATA LENGKAP
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian IV | Bab 13 | Studi Kasus Nyata',
    title: '3 Bedah Studi Kasus Nyata Lengkap (Lintas Industri)',
    lead: 'Untuk membuktikan bahwa Master Brand Brain 12 Slide bekerja di berbagai model bisnis, berikut bedah lengkap 3 brand nyata dengan arketipe berbeda: Media Digital Faceless, Produk Fisik UMKM, dan Edukasi Hybrid B2C-B2B.',
    runningSection: 'Bab 13 | 3 Studi Kasus',
  });

  // Case Study 1
  pub.drawSectionTitle('Studi Kasus 01 - Media Editorial Digital Faceless: Kaidah Kerja (@kaidahkerja)');
  pub.drawCalloutBox(
    'Profil & Arsitektur Brand Brain - Kaidah Kerja',
    [
      'Kategori & Manifesto: Workplace Media / Career Lifestyle - "Memahami Dunia Kerja, Menjalani Karier Lebih Baik."',
      'Pembeda Utama (USP): Membedah realitas kantor secara objektif lewat "Dua Kacamata" (Karyawan & Manajemen) dengan rumus Relate + Insight + Solution, tanpa tampil wajah (100% faceless).',
      'Beachhead 60 Hari: Karyawan berpengalaman 2-7 tahun (usia 24-36 tahun, Staf Senior menuju Calon Team Leader/Supervisor) yang jenuh dengan motivasi klise dan curhatan satu sisi.',
      'Identitas Visual: Navy Editorial #172B45, Off-White #F5F4F0, Accent Orange #F19A38, Support Blue #3569A8 + Ambient Editorial B-Roll (hujan di kaca, kereta komuter, meja kantor sore).',
      '6 Pilar Konten: Realita Dunia Kerja (25%), Career Development (20%), Productivity & Work System (20%), Management & Leadership (15%), Workplace Stories (10%), Satir Bersih (10%).',
      'Tangga Monetisasi: 4 Serial Organik -> Lead Magnet Gratis CTA "RAPI" (Template Laporan Mingguan & Prioritas 3 Kotak) -> Work Productivity Toolkit -> Kemitraan Media & Edukasi.',
    ],
    'navy'
  );

  // Case Study 2
  pub.drawSectionTitle('Studi Kasus 02 - Brand Produk Fisik UMKM: GARVINOES Watch Co.');
  pub.drawCalloutBox(
    'Profil & Arsitektur Brand Brain - GARVINOES',
    [
      'Kategori & Fokus: Produk fisik jam tangan lokal bergaya modern-klasik untuk profesional muda & pecinta aksesori harian.',
      'Pain Points Utama: Pembeli jam online sering ragu soal proporsi ukuran di pergelangan tangan, takut foto katalog menipu, bingung memadukan dengan outfit kerja, dan khawatir soal garansi purna jual.',
      'Pembeda Utama (USP): Desain bersih siap pakai dari rapat formal hingga santai, foto close-up autentik di pergelangan nyata, serta layanan purna jual dan paket corporate gifting yang transparan.',
      'Identitas Visual: Estetika hangat-maskulin dengan latar bersih kontras tinggi, foto detail dial/strap pencahayaan natural (menghindari stiker diskon norak yang menjatuhkan kesan kualitas).',
      'Tangga Monetisasi: Konten Style Guide & Edukasi Perawatan Jam -> Koleksi Entry Best-Seller & Bundling Pasangan -> Paket Corporate Gift / Souvenir Eksklusif B2B.',
    ],
    'sand'
  );

  // Case Study 3
  pub.drawSectionTitle('Studi Kasus 03 - Edukasi Hybrid B2C-B2B: obeeAcademy');
  pub.drawCalloutBox(
    'Profil & Arsitektur Brand Brain - obeeAcademy',
    [
      'Kategori & Fokus: Platform & program pelatihan digital praktis (AI, produktivitas, dan keterampilan kreatif modern) dengan model hybrid publik (B2C) dan instansi/korporasi (B2B).',
      'Pain Points Utama: Banyak peserta ikut webinar panjang tapi tetap tidak bisa mempraktikkan ilmunya besok pagi di kantor; sementara instansi butuh kurikulum aplikatif dengan hasil kerja terukur.',
      'Pembeda Utama (USP): Kurikulum langsung menghasilkan aset nyata (project-based), bahasa Indonesia membumi untuk non-teknis, dan dukungan template kerja siap pakai setelah kelas.',
      'Identitas Visual: Navy profesional dipadu aksen oranye energik, menampilkan bukti karya nyata peserta dan demo langsung antarmuka kerja.',
      'Tangga Monetisasi: Konten Tutorial Cepat & Webinar Terbuka -> Kelas Praktik / Toolkit Mandiri (B2C) -> In-House Training & Pendampingan Instansi/Tim (B2B).',
    ],
    'accent'
  );

  // --------------------------------------------------------------------------
  // BAB 14 - 12 PROMPT AI SIAP SALIN + ALUR CEPAT MARKETEAM
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Bagian IV | Bab 14 | Pustaka Prompt AI',
    title: '12 Prompt AI Siap Salin + Alur Automasi MARKETEAM',
    lead: 'Salin 12 prompt di bawah ini satu per satu ke AI pilihan Anda untuk menyusun draf Master Brand Brain dalam 1 jam - atau masukkan langsung ke MARKETEAM agar otomatis berubah menjadi Pitch Deck 12 Slide dan Kalender Konten 30 Hari.',
    runningSection: 'Bab 14 | 12 Prompt AI',
  });

  const prompts: Array<{ slide: string; title: string; body: string }> = [
    {
      slide: 'Slide 01',
      title: 'Identitas, Tagline & Manifesto',
      body: 'Bertindaklah sebagai Brand Strategist senior. Bisnis/akun saya bernama [NAMA BRAND] di niche [NICHE/INDUSTRI], membantu [AUDIENS UTAMA] dengan produk/konten [RINGKASAN]. Susun 5 opsi Manifesto 1 kalimat (6-12 kata, bahasa Indonesia natural, anti klise) dan 3 angka bukti jujur untuk cover pitch deck.',
    },
    {
      slide: 'Slide 02',
      title: 'Kisah Latar Belakang 4 Kalimat',
      body: 'Tulis paragraf "Tentang Kami" maksimal 4 kalimat untuk [NAMA BRAND]. Sebutkan celah masalah yang sering diabaikan di industri [NICHE], lalu jelaskan dengan tenang bagaimana pendekatan [MEKANISME UNIK] menjawab celah tersebut tanpa terdengar menyombongkan diri.',
    },
    {
      slide: 'Slide 03',
      title: 'Eksplorasi 4 Pain Points Verbatim',
      body: 'Daftar 4 masalah paling nyata dan spesifik yang dialami [AUDIENS UTAMA] setiap minggu terkait [TOPIK/PRODUK]. Bagi dalam 4 lensa: Emosi/Konflik, Waktu/Beban, Finansial/Margin, dan Masa Depan. Tulis memakai bahasa sehari-hari mereka, bukan bahasa buku teks.',
    },
    {
      slide: 'Slide 04',
      title: 'Positioning & Tabel Perbandingan',
      body: 'Buatkan 1 Positioning Statement untuk [NAMA BRAND] serta tabel perbandingan 3 baris: "Pendekatan Lama / Konvensional" vs "Standar Baru [NAMA BRAND]". Fokus menyerang metode lama tanpa menyebut nama merek kompetitor.',
    },
    {
      slide: 'Slide 05',
      title: "Tone of Voice & Guardrail Do's/Don'ts",
      body: 'Definisikan 3 Brand Values yang operasional (bisa diuji di meja kerja), gaya suara (Tone of Voice) 2 kalimat, 5 aturan Do\'s, dan 6 kata/gaya klise yang WAJIB dihindari (Don\'ts) untuk [NAMA BRAND] agar tidak terdengar seperti akun generik.',
    },
    {
      slide: 'Slide 06',
      title: 'Beachhead 60 Hari & Celah Kompetitor',
      body: 'Tentukan 1 segmen Beachhead Audience paling tajam untuk 60 hari pertama [NAMA BRAND] (usia, peran, konteks harian, dan hal yang membuat mereka jenuh). Petakan pula 2 tipe kompetitor utama lalu jelaskan ruang kosong yang kami menangkan.',
    },
    {
      slide: 'Slide 07',
      title: 'Sistem Visual 4 Warna & Arahan B-Roll',
      body: 'Rekomendasikan palet 4 warna HEX (Utama, Latar Baca, Aksen CTA, Pendukung) dengan aturan porsi 60-30-10 untuk [NAMA BRAND] yang ingin berkesan [KATA KUNCI KESAN: misal tenang, modern, terpercaya]. Sertakan 1 pasangan font bersih dan 5 ide visual foto atau Ambient B-Roll autentik.',
    },
    {
      slide: 'Slide 08',
      title: 'Arsitektur 3 Tangga Nilai',
      body: 'Rancang 3 tangga monetisasi untuk [NAMA BRAND]: Tangga 1 (Konten Organik Gratis / 3-4 Serial), Tangga 2 (Lead Magnet 1 halaman atau Entry Offer untuk validasi minat), dan Tangga 3 (Produk Inti / Layanan / Kemitraan). Jelaskan jembatan CTA dari Tangga 1 ke 2.',
    },
    {
      slide: 'Slide 09',
      title: 'Alur Batch Production & Quality Gate',
      body: 'Susun alur kerja mingguan yang ringan untuk tim kecil (atau solo creator) agar 1 topik riset [NAMA BRAND] bisa diturunkan ke 1 Carousel, 1 Reels 45 detik, 1 Utas Threads, dan 1 Story polling. Tambahkan 4 checklist kelulusan sebelum tayang.',
    },
    {
      slide: 'Slide 10',
      title: '3 Kartu Studi Kasus / Serial Unggulan',
      body: 'Ubah 3 proyek/rubrik terbaik kami berikut: [SEBUTKAN 3 TOPIK/PROYEK] menjadi 3 kartu portofolio ringkas untuk Slide 10 Pitch Deck. Setiap kartu berisi: Judul Tajam, Format/Konteks, dan 2 kalimat nilai/dampak nyata bagi audiens atau klien.',
    },
    {
      slide: 'Slide 11',
      title: 'Komposisi Pilar 100% & Peta 90 Hari',
      body: 'Buat komposisi 5-6 pilar konten (total tepat 100%) untuk [NAMA BRAND] lengkap dengan peran metrik masing-masing pilar (Reach, Save, Otoritas, Diskusi, Konversi). Lanjutkan dengan peta jalan eksekusi realistis Hari 1-30, Hari 31-60, dan Hari 61-90.',
    },
    {
      slide: 'Slide 12',
      title: '3 Jalur CTA Kolaborasi Penutup',
      body: 'Tulis 3 opsi langkah kerja sama yang paling jelas dan tidak membingungkan untuk halaman penutup Pitch Deck [NAMA BRAND] (sesuai model bisnis: [Media / Produk Fisik / Jasa & Edukasi]), masing-masing 1 judul singkat + 1 kalimat manfaat langsung.',
    },
  ];

  prompts.forEach((pr, idx) => {
    pub.drawPromptCard(idx + 1, pr.slide, pr.title, pr.body);
  });

  pub.drawCalloutBox(
    'Jalan Pintas Automasi di MARKETEAM',
    [
      'Langkah 1: Masukkan hasil 12 blok di atas ke tab Brand Brain di MARKETEAM (cukup sekali isi).',
      'Langkah 2: Klik "Unduh .PPTX" atau "Unduh .PDF" untuk otomatis menghasilkan Company Profile & Master Pitch Deck 12 Slide dengan warna, font, dan logo brand Anda.',
      'Langkah 3: Klik "Playbook Brand (.PDF A4)" untuk mencetak panduan kerja & lembar audit klien.',
      'Langkah 4: Aktifkan Kampanye & Kalender Konten agar seluruh agen AI menulis skrip Carousel, Reels, dan Utas Threads yang 100% patuh pada Guardrail Brand Brain Anda.',
    ],
    'navy'
  );

  // --------------------------------------------------------------------------
  // LAMPIRAN A: CHECKLIST AUDIT BRAND BRAIN 1 HALAMAN (LEAD MAGNET)
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Lampiran A | Siap Cetak & Lead Magnet',
    title: 'Checklist Audit Brand Brain 1 Halaman (Skor 0 - 15)',
    lead: 'Berikan 1 poin untuk setiap kotak yang benar-benar sudah Anda miliki dan jalankan secara konsisten hari ini. Skor 0-6: Fondasi Rapuh | Skor 7-11: Bertumbuh | Skor 12-15: Siap Scale & Monetisasi.',
    runningSection: 'Lampiran A | Audit 1 Halaman',
  });

  pub.drawChecklist([
    { num: 1, label: 'Brand memiliki Manifesto 1 kalimat yang jelas dan bebas klise.' },
    { num: 2, label: 'Memiliki 3 angka bukti jujur yang terdokumentasi di halaman profil/deck.' },
    { num: 3, label: 'Tersedia tepat 4 Pain Points spesifik memakai bahasa sehari-hari audiens.' },
    { num: 4, label: 'Pembeda utama (USP) dapat dijelaskan dalam perbandingan Cara Lama vs Standar Baru.' },
    { num: 5, label: 'Memiliki 3 Brand Values yang bisa dicek langsung pada kualitas konten/produk.' },
    { num: 6, label: 'Daftar pantangan (Don\'ts & kata terlarang) tertulis dan diketahui seluruh tim.' },
    { num: 7, label: 'Segmen Beachhead 60 hari pertama terkunci spesifik (tidak menarget semua orang).' },
    { num: 8, label: 'Celah pembeda dari 2 kutub kompetitor utama sudah dipetakan dengan jernih.' },
    { num: 9, label: 'Palet 4 warna HEX & 1 keluarga font utama dipakai konsisten di semua aset.' },
    { num: 10, label: 'Standar visual foto produk atau Ambient Editorial B-Roll sudah seragam.' },
    { num: 11, label: 'Arsitektur 3 Tangga Nilai (Organik -> Lead Magnet -> Produk Inti) sudah dirancang.' },
    { num: 12, label: 'Alur produksi batch (1 topik -> multi-format) berjalan tanpa membakar energi tim.' },
    { num: 13, label: 'Tersedia minimal 3 studi kasus nyata atau 3 serial unggulan sebagai bukti konsep.' },
    { num: 14, label: 'Komposisi pilar konten memiliki bobot % jelas dan dievaluasi setiap 30 hari.' },
    { num: 15, label: 'Pitch Deck 12 Slide dan kontak kolaborasi resmi siap dikirim kapan saja.' },
  ]);

  pub.drawCalloutBox(
    'Skor Audit Saya Hari Ini: ______ / 15',
    'Prioritas 2 perbaikan tercepat minggu ini: (1) ________________________________________   (2) ________________________________________',
    'accent'
  );

  // --------------------------------------------------------------------------
  // LAMPIRAN B: MASTER BRAND BRAIN WORKSHEET (12 KOTAK ISIAN)
  // --------------------------------------------------------------------------
  pub.startChapter({
    kicker: 'Lampiran B | Lembar Kerja Siap Cetak',
    title: 'Master Brand Brain Worksheet (12 Kotak Isian)',
    lead: 'Cetak halaman berikut untuk sesi brainstorming tim atau wawancara onboarding klien baru. Setelah 12 kotak ini terisi, Anda telah memiliki seluruh bahan untuk Pitch Deck 12 Slide.',
    runningSection: 'Lampiran B | Worksheet 12 Kotak',
  });

  const worksheetBoxes: Array<{ num: string; title: string; prompt: string; lines: number }> = [
    {
      num: '01',
      title: 'Nama Brand, Kategori & Manifesto Utama',
      prompt: 'Tulis nama resmi, handle, kategori industri, dan 1 kalimat manifesto (6-12 kata).',
      lines: 3,
    },
    {
      num: '02',
      title: 'Kisah Latar Belakang & 3 Angka Bukti Jujur',
      prompt: 'Kenapa brand ini lahir, dan 3 angka struktur/mutu/rekam jejak apa yang membuktikannya?',
      lines: 3,
    },
    {
      num: '03',
      title: '4 Pain Points Nyata Target Audiens',
      prompt: 'Tuliskan 4 masalah mingguan paling mengganggu memakai kata-kata asli audiens.',
      lines: 4,
    },
    {
      num: '04',
      title: 'Value Proposition & 3 Baris Cara Lama vs Standar Baru',
      prompt: 'Apa mekanisme unik Anda dan 3 kebiasaan lama industri yang Anda perbaiki?',
      lines: 3,
    },
    {
      num: '05',
      title: "3 Brand Values, Tone of Voice & Daftar Don'ts",
      prompt: 'Bagaimana suara brand ini terdengar, dan kata/gaya apa yang HARAM dipakai?',
      lines: 3,
    },
    {
      num: '06',
      title: 'Beachhead Audience 60 Hari & 2 Kutub Kompetitor',
      prompt: 'Siapa 1 kelompok paling spesifik di 60 hari pertama, dan celah apa yang kosong?',
      lines: 3,
    },
    {
      num: '07',
      title: 'Palet 4 Warna HEX, Tipografi & Arahan Foto/B-Roll',
      prompt: 'Utama: #______ | Latar: #______ | Aksen: #______ | Pendukung: #______ | Font & Mood Visual:',
      lines: 3,
    },
    {
      num: '08',
      title: 'Arsitektur 3 Tangga Nilai (Organik -> Lead Magnet -> Produk Inti)',
      prompt: 'Susun jalur perjalanan audiens dari konten gratis hingga produk/kemitraan utama.',
      lines: 3,
    },
    {
      num: '09',
      title: 'Alur Produksi Mingguan & 4 Standar Kelulusan',
      prompt: 'Berapa konten per minggu, format apa saja, dan aturan cek mutu sebelum tayang?',
      lines: 3,
    },
    {
      num: '10',
      title: '3 Portofolio / Studi Kasus / Serial Unggulan',
      prompt: 'Catat 3 bukti nyata atau rubrik signature paling kuat untuk ditampilkan di Slide 10.',
      lines: 3,
    },
    {
      num: '11',
      title: 'Komposisi Pilar Konten (Total 100%) & Peta 30-60-90 Hari',
      prompt: 'Bagi persentase pilar konten dan tentukan target nyata tiap 30 hari.',
      lines: 4,
    },
    {
      num: '12',
      title: '3 Jalur Kolaborasi Penutup & Kontak Resmi',
      prompt: 'Langkah apa yang diinginkan setelah pembaca menutup deck? Tulis WA, Email & Platform.',
      lines: 3,
    },
  ];

  for (const box of worksheetBoxes) {
    pub.drawWorksheetBox(box.num, box.title, box.prompt, box.lines);
  }

  pub.finalizeChrome();
  const fileName = 'the-brand-brain-blueprint-ebook-14-bab.pdf';
  pub.doc.save(fileName);
  return fileName;
}
