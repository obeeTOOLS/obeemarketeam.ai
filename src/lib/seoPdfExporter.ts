import { jsPDF } from 'jspdf';
import {
  getBrandVisualIdentity,
  type BrandBrain,
  type ContentQueueItem,
  type SeoContentOutput,
  type SeoOutputFormat,
} from '../shared/marketingTypes';

type Rgb = [number, number, number];

function hexToRgb(hex: string, fallback: Rgb): Rgb {
  const cleaned = String(hex || '')
    .trim()
    .replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function getLuminance([r, g, b]: Rgb): number {
  const [sr, sg, sb] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * sr + 0.7152 * sg + 0.0722 * sb;
}

function ensureReadableAccent(rgb: Rgb): Rgb {
  // Keep brand accent vivid yet legible on white A4 paper
  if (getLuminance(rgb) > 0.65) {
    return [
      Math.max(0, Math.round(rgb[0] * 0.55)),
      Math.max(0, Math.round(rgb[1] * 0.55)),
      Math.max(0, Math.round(rgb[2] * 0.55)),
    ];
  }
  return rgb;
}

function sanitizePdfText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2713|\u2714/g, '[v]')
    .replace(/\u2605|\u2B50/g, ' Bintang')
    .replace(/\u00A0/g, ' ')
    // Strip characters outside WinAnsi/Latin-1 printable range that jsPDF Helvetica cannot render
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function stripInlineMarkdown(raw: string): string {
  return sanitizePdfText(
    raw
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
  );
}

function splitLeadInBold(raw: string): { lead: string; rest: string } | null {
  const m = raw.trim().match(/^\*\*([^*]{2,90})\*\*\s*([:—–-]\s*|\s+)(.*)$/);
  if (!m) return null;
  const lead = sanitizePdfText(m[1] + (m[2].includes(':') ? ':' : ''));
  const rest = stripInlineMarkdown(m[3]);
  if (!lead) return null;
  return { lead, rest };
}

function toSafeFileSlug(raw: string, fallback = 'artikel-seo'): string {
  const slug = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 68);
  return slug || fallback;
}

interface PdfArticlePayload {
  title: string;
  formatLabel: string;
  brandName: string;
  brandHandle?: string;
  brandLogoDataUrl?: string;
  accentRgb: Rgb;
  inkRgb: Rgb;
  metaDescription?: string;
  slugUrl?: string;
  seedKeyword?: string;
  searchIntent?: string;
  seoScore?: number;
  keywordClusters?: Array<{ clusterName: string; keywords: string[] }>;
  markdownBody: string;
  sources?: Array<{ title: string; uri: string }>;
  fileSlug: string;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return false;
  return /^\|(?:\s*:?-{2,}:?\s*\|)+$/.test(trimmed);
}

function parseTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => stripInlineMarkdown(cell.trim()));
}

async function renderEditorialArticlePdf(payload: PdfArticlePayload): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const marginX = 18;
  const contentW = pageW - marginX * 2; // 174
  const bottomLimit = pageH - 20;
  const inkDark: Rgb = payload.inkRgb;
  const inkBody: Rgb = [42, 53, 68];
  const inkMuted: Rgb = [100, 116, 139];
  const accent: Rgb = ensureReadableAccent(payload.accentRgb);
  const warmBg: Rgb = [250, 246, 240];
  const borderLight: Rgb = [226, 220, 210];

  const cleanTitle = stripInlineMarkdown(payload.title || 'Artikel SEO');
  const wordCount = payload.markdownBody.trim().split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.round(wordCount / 200));
  const dateLabel = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  let y = 0;

  const startNewPage = () => {
    doc.addPage();
    // Subtle running header on page 2+
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.rect(0, 0, pageW, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
    const headerLeft = sanitizePdfText(payload.brandName.toUpperCase());
    const headerRight = sanitizePdfText(cleanTitle).slice(0, 68);
    doc.text(headerLeft, marginX, 11);
    doc.setFont('helvetica', 'normal');
    doc.text(headerRight, pageW - marginX, 11, { align: 'right' });
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.25);
    doc.line(marginX, 14, pageW - marginX, 14);
    y = 21;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      startNewPage();
    }
  };

  // === PAGE 1 MASTHEAD ===
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 0, pageW, 4, 'F');

  y = 14;
  let mastheadTextX = marginX;
  if (payload.brandLogoDataUrl && payload.brandLogoDataUrl.startsWith('data:image/')) {
    try {
      const fmt = payload.brandLogoDataUrl.includes('image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(payload.brandLogoDataUrl, fmt, marginX, y - 3, 10, 10);
      mastheadTextX = marginX + 13;
    } catch {
      // Ignore invalid logo data URLs gracefully
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(accent[0], accent[1], accent[2]);
  doc.text(
    sanitizePdfText(`${payload.brandName.toUpperCase()}  |  ${payload.formatLabel.toUpperCase()}`),
    mastheadTextX,
    y + 1.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
  doc.text(
    sanitizePdfText(`${dateLabel}  |  ${wordCount} kata  |  ~${readMins} mnt baca`),
    mastheadTextX,
    y + 6
  );

  y += 13;
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageW - marginX, y);
  y += 8;

  // === MAIN TITLE ===
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
  const titleLines = doc.splitTextToSize(cleanTitle, contentW) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7.6 + 4;

  // === SEO METADATA SUMMARY BOX ===
  const metaRows: Array<{ label: string; value: string }> = [];
  if (payload.metaDescription?.trim()) {
    metaRows.push({
      label: 'Meta Description',
      value: stripInlineMarkdown(payload.metaDescription),
    });
  }
  if (payload.slugUrl?.trim()) {
    metaRows.push({
      label: 'URL / Slug',
      value: sanitizePdfText(payload.slugUrl),
    });
  }
  if (payload.seedKeyword?.trim()) {
    const intentPart = payload.searchIntent?.trim() ? ` (${sanitizePdfText(payload.searchIntent)})` : '';
    metaRows.push({
      label: 'Target Keyword',
      value: `${sanitizePdfText(payload.seedKeyword)}${intentPart}`,
    });
  }
  if (typeof payload.seoScore === 'number') {
    metaRows.push({
      label: 'Skor Audit SEO',
      value: `${payload.seoScore}/100`,
    });
  }

  if (metaRows.length > 0) {
    doc.setFontSize(9);
    const wrappedMeta = metaRows.map((row) => ({
      label: row.label,
      lines: doc.splitTextToSize(row.value, contentW - 36) as string[],
    }));
    const boxHeight =
      wrappedMeta.reduce((acc, item) => acc + Math.max(1, item.lines.length) * 4.4 + 2.2, 6);

    ensureSpace(boxHeight + 6);
    doc.setFillColor(warmBg[0], warmBg[1], warmBg[2]);
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentW, boxHeight, 2.5, 2.5, 'FD');

    // Left accent bar inside meta box
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.rect(marginX, y, 2, boxHeight, 'F');

    let my = y + 5.2;
    for (const item of wrappedMeta) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
      doc.text(`${item.label}:`, marginX + 5, my);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
      doc.text(item.lines, marginX + 34, my);
      my += Math.max(1, item.lines.length) * 4.4 + 2.2;
    }

    y += boxHeight + 6;
  }

  // === OPTIONAL KEYWORD CLUSTERS COMPACT BLOCK ===
  if (payload.keywordClusters && payload.keywordClusters.length > 0) {
    const clusterLines = payload.keywordClusters.slice(0, 5).map((c) => {
      const text = `${sanitizePdfText(c.clusterName)}: ${c.keywords.map(sanitizePdfText).join(', ')}`;
      return doc.splitTextToSize(text, contentW - 8) as string[];
    });
    const clusterHeight =
      clusterLines.reduce((acc, lines) => acc + lines.length * 4 + 1.5, 9);

    ensureSpace(clusterHeight + 5);
    doc.setFillColor(246, 250, 248);
    doc.setDrawColor(210, 228, 220);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, y, contentW, clusterHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(26, 122, 98);
    doc.text('KLASTER KEYWORD SEO', marginX + 4, y + 5);

    let cy = y + 9.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
    for (const lines of clusterLines) {
      doc.text(lines, marginX + 4, cy);
      cy += lines.length * 4 + 1.5;
    }
    y += clusterHeight + 7;
  }

  // === MARKDOWN BODY RENDERER ===
  const rawLines = payload.markdownBody.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  let skippedDuplicateH1 = false;

  const renderMarkdownTable = (tableLines: string[]) => {
    const dataRows: string[][] = [];
    for (const tl of tableLines) {
      if (isTableSeparatorLine(tl)) continue;
      const cells = parseTableCells(tl);
      if (cells.length > 0) dataRows.push(cells);
    }
    if (dataRows.length === 0) return;

    const colCount = Math.max(...dataRows.map((r) => r.length));
    if (colCount <= 0) return;

    // Weight column widths smoothly based on average text length
    const weights = Array.from({ length: colCount }, (_, colIdx) => {
      const avgLen =
        dataRows.reduce((sum, row) => sum + (row[colIdx]?.length ?? 0), 0) / dataRows.length;
      return Math.max(12, Math.min(48, avgLen + 6));
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const colWidths = weights.map((w) => (w / totalWeight) * contentW);

    const drawRow = (row: string[], isHeader: boolean, rowIndex: number) => {
      doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
      doc.setFontSize(isHeader ? 8.3 : 8.2);

      const cellWrapped = Array.from({ length: colCount }, (_, cIdx) => {
        const text = row[cIdx] ?? '';
        return doc.splitTextToSize(text, Math.max(10, colWidths[cIdx] - 3.6)) as string[];
      });
      const maxLines = Math.max(1, ...cellWrapped.map((l) => l.length));
      const rowH = maxLines * 4 + 4;

      if (y + rowH > bottomLimit) {
        startNewPage();
        if (!isHeader && dataRows[0]) {
          drawRow(dataRows[0], true, 0);
        }
      }

      if (isHeader) {
        doc.setFillColor(inkDark[0], inkDark[1], inkDark[2]);
        doc.rect(marginX, y, contentW, rowH, 'F');
      } else if (rowIndex % 2 === 0) {
        doc.setFillColor(250, 248, 244);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }

      doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
      doc.setLineWidth(0.2);

      let cx = marginX;
      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        doc.rect(cx, y, colWidths[cIdx], rowH, 'S');
        doc.setFont('helvetica', isHeader || cIdx === 0 ? 'bold' : 'normal');
        doc.setFontSize(isHeader ? 8.3 : 8.2);
        if (isHeader) {
          doc.setTextColor(255, 255, 255);
        } else {
          doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
        }
        doc.text(cellWrapped[cIdx], cx + 1.8, y + 4.2);
        cx += colWidths[cIdx];
      }

      y += rowH;
    };

    ensureSpace(18);
    y += 1.5;
    dataRows.forEach((row, idx) => drawRow(row, idx === 0, idx));
    y += 5;
  };

  while (i < rawLines.length) {
    const rawLine = rawLines[i];
    const trimmed = rawLine.trim();

    // Blank line
    if (!trimmed) {
      y += 2.2;
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      ensureSpace(6);
      y += 1.5;
      doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
      doc.setLineWidth(0.25);
      doc.line(marginX, y, pageW - marginX, y);
      y += 4.5;
      i++;
      continue;
    }

    // Markdown table block
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableBlock: string[] = [];
      while (
        i < rawLines.length &&
        rawLines[i].trim().startsWith('|') &&
        rawLines[i].trim().endsWith('|')
      ) {
        tableBlock.push(rawLines[i]);
        i++;
      }
      renderMarkdownTable(tableBlock);
      continue;
    }

    // H1 heading
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match) {
      const headingText = stripInlineMarkdown(h1Match[1]);
      if (
        !skippedDuplicateH1 &&
        headingText.toLowerCase().slice(0, 36) === cleanTitle.toLowerCase().slice(0, 36)
      ) {
        skippedDuplicateH1 = true;
        i++;
        continue;
      }
      ensureSpace(16);
      y += 3;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14.5);
      doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
      const lines = doc.splitTextToSize(headingText, contentW) as string[];
      doc.text(lines, marginX, y);
      y += lines.length * 6.2 + 3.5;
      i++;
      continue;
    }

    // H2 heading
    const h2Match = trimmed.match(/^##\s+(.+)$/);
    if (h2Match) {
      const headingText = stripInlineMarkdown(h2Match[1]);
      ensureSpace(18);
      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.5);
      doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
      const lines = doc.splitTextToSize(headingText, contentW) as string[];
      doc.text(lines, marginX, y);
      y += lines.length * 5.4 + 1;
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.setLineWidth(0.5);
      doc.line(marginX, y, marginX + 24, y);
      y += 4.5;
      i++;
      continue;
    }

    // H3 / H4 heading
    const h3Match = trimmed.match(/^#{3,4}\s+(.+)$/);
    if (h3Match) {
      const headingText = stripInlineMarkdown(h3Match[1]);
      ensureSpace(14);
      y += 2.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.8);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      const lines = doc.splitTextToSize(headingText, contentW) as string[];
      doc.text(lines, marginX, y);
      y += lines.length * 4.8 + 2.5;
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteText = stripInlineMarkdown(trimmed.replace(/^>\s*/, ''));
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.6);
      const qLines = doc.splitTextToSize(quoteText, contentW - 8) as string[];
      const qHeight = qLines.length * 4.6 + 4;
      ensureSpace(qHeight + 3);
      doc.setFillColor(warmBg[0], warmBg[1], warmBg[2]);
      doc.rect(marginX, y - 3.2, contentW, qHeight, 'F');
      doc.setFillColor(accent[0], accent[1], accent[2]);
      doc.rect(marginX, y - 3.2, 1.5, qHeight, 'F');
      doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
      doc.text(qLines, marginX + 5, y + 0.5);
      y += qHeight + 2.5;
      i++;
      continue;
    }

    // Bullet list or numbered list
    const bulletMatch = rawLine.match(/^(\s*)(?:[-*•]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      const isIndented = bulletMatch[1].length >= 2;
      const isNumbered = /^\s*\d+\./.test(rawLine);
      const marker = isNumbered ? rawLine.trim().match(/^(\d+\.)/)?.[1] || '-' : '-';
      const contentRaw = bulletMatch[2].trim();
      const baseIndent = isIndented ? 9 : 4;
      const textX = marginX + baseIndent + 5;
      const availW = contentW - (baseIndent + 5);

      const leadSplit = splitLeadInBold(contentRaw);
      doc.setFontSize(9.8);
      if (leadSplit && !leadSplit.rest) {
        doc.setFont('helvetica', 'bold');
        const lines = doc.splitTextToSize(leadSplit.lead, availW) as string[];
        ensureSpace(lines.length * 4.7 + 2);
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(marker, marginX + baseIndent, y);
        doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
        doc.text(lines, textX, y);
        y += lines.length * 4.7 + 1.8;
      } else if (leadSplit) {
        const combined = `${leadSplit.lead} ${leadSplit.rest}`;
        doc.setFont('helvetica', 'normal');
        const lines = doc.splitTextToSize(combined, availW) as string[];
        ensureSpace(lines.length * 4.7 + 2);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(marker, marginX + baseIndent, y);

        // Render bold lead-in on first line if it fits, else cleanly bold headline + wrapped body
        const leadWidth = doc.getTextWidth(`${leadSplit.lead} `);
        if (leadWidth < availW * 0.72) {
          doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
          doc.text(`${leadSplit.lead} `, textX, y);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
          const firstLineRem = doc.splitTextToSize(leadSplit.rest, availW - leadWidth) as string[];
          if (firstLineRem.length > 0) {
            doc.text(firstLineRem[0], textX + leadWidth, y);
            const remainingText = leadSplit.rest.slice(firstLineRem[0].length).trim();
            y += 4.7;
            if (remainingText) {
              const restLines = doc.splitTextToSize(remainingText, availW) as string[];
              for (const rl of restLines) {
                ensureSpace(5);
                doc.text(rl, textX, y);
                y += 4.7;
              }
            }
          } else {
            y += 4.7;
          }
          y += 1.6;
        } else {
          const leadLines = doc.splitTextToSize(leadSplit.lead, availW) as string[];
          doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
          doc.text(leadLines, textX, y);
          y += leadLines.length * 4.7;
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
          const restLines = doc.splitTextToSize(leadSplit.rest, availW) as string[];
          for (const rl of restLines) {
            ensureSpace(5);
            doc.text(rl, textX, y);
            y += 4.7;
          }
          y += 1.8;
        }
      } else {
        const cleanItem = stripInlineMarkdown(contentRaw);
        doc.setFont('helvetica', 'normal');
        const lines = doc.splitTextToSize(cleanItem, availW) as string[];
        ensureSpace(lines.length * 4.7 + 2);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(marker, marginX + baseIndent, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
        for (const line of lines) {
          ensureSpace(5);
          doc.text(line, textX, y);
          y += 4.7;
        }
        y += 1.5;
      }
      i++;
      continue;
    }

    // Standard paragraph (with optional bold lead-in like "**Meta Description:** ...")
    const leadSplit = splitLeadInBold(trimmed);
    doc.setFontSize(10);
    if (leadSplit && leadSplit.lead.endsWith(':')) {
      doc.setFont('helvetica', 'bold');
      const leadWidth = doc.getTextWidth(`${leadSplit.lead} `);
      if (leadWidth < contentW * 0.45 && leadSplit.rest) {
        ensureSpace(10);
        doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
        doc.text(`${leadSplit.lead} `, marginX, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
        const firstLineRem = doc.splitTextToSize(leadSplit.rest, contentW - leadWidth) as string[];
        doc.text(firstLineRem[0] || '', marginX + leadWidth, y);
        y += 4.9;
        const leftover = leadSplit.rest.slice((firstLineRem[0] || '').length).trim();
        if (leftover) {
          const moreLines = doc.splitTextToSize(leftover, contentW) as string[];
          for (const ml of moreLines) {
            ensureSpace(5.2);
            doc.text(ml, marginX, y);
            y += 4.9;
          }
        }
        y += 2.2;
        i++;
        continue;
      }
    }

    const cleanParagraph = stripInlineMarkdown(trimmed);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(inkBody[0], inkBody[1], inkBody[2]);
    const pLines = doc.splitTextToSize(cleanParagraph, contentW) as string[];
    for (const pl of pLines) {
      ensureSpace(5.5);
      doc.text(pl, marginX, y);
      y += 4.9;
    }
    y += 2.4;
    i++;
  }

  // === OPTIONAL VERIFIED SOURCES SECTION ===
  if (payload.sources && payload.sources.length > 0) {
    ensureSpace(22);
    y += 4;
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.3);
    doc.line(marginX, y, pageW - marginX, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(inkDark[0], inkDark[1], inkDark[2]);
    doc.text('Sumber & Referensi Terverifikasi', marginX, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
    for (const src of payload.sources.slice(0, 10)) {
      const line = sanitizePdfText(`- ${src.title}: ${src.uri}`);
      const wrapped = doc.splitTextToSize(line, contentW) as string[];
      for (const wl of wrapped) {
        ensureSpace(4.5);
        doc.text(wl, marginX, y);
        y += 4;
      }
      y += 0.8;
    }
  }

  // === PAGE FOOTERS ===
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageH - 14, pageW - marginX, pageH - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(inkMuted[0], inkMuted[1], inkMuted[2]);
    const footerLeft = sanitizePdfText(
      payload.brandHandle ? `${payload.brandName} (${payload.brandHandle})` : payload.brandName
    );
    doc.text(footerLeft, marginX, pageH - 9);
    doc.text(`Halaman ${p} / ${totalPages}`, pageW - marginX, pageH - 9, { align: 'right' });
  }

  const fileName = `${toSafeFileSlug(payload.fileSlug, 'artikel-seo')}.pdf`;
  doc.save(fileName);
  return fileName;
}

function getFormatLabel(format?: SeoOutputFormat): string {
  if (format === 'youtube-script') return 'Script Video YouTube';
  if (format === 'short-video-script') return 'Script Reels / Shorts';
  return 'Artikel Blog SEO';
}

export async function exportSeoOutputToPdf(
  seo: SeoContentOutput,
  brand: BrandBrain
): Promise<string> {
  const vi = getBrandVisualIdentity(brand);
  const format = seo.outputFormat ?? 'blog-article';
  const brandSlug = brand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'brand';

  return renderEditorialArticlePdf({
    title: seo.metaTags.titleTag || seo.seedKeyword || 'Artikel SEO',
    formatLabel: getFormatLabel(format),
    brandName: brand.brandName,
    brandHandle: vi.watermarkHandle || undefined,
    brandLogoDataUrl: vi.logoDataUrl || undefined,
    accentRgb: hexToRgb(vi.accentColor, [232, 125, 30]),
    inkRgb: hexToRgb(vi.textColor, [22, 42, 71]),
    metaDescription: seo.metaTags.metaDescription,
    slugUrl:
      format === 'blog-article' && seo.metaTags.slug
        ? `https://${brandSlug}.com/blog/${seo.metaTags.slug}`
        : undefined,
    seedKeyword: seo.seedKeyword,
    searchIntent: seo.searchIntent,
    seoScore: seo.manualAudit?.seoScore,
    keywordClusters: seo.keywordClusters,
    markdownBody: seo.fullArticleMarkdown,
    sources: seo.evidencePack?.sources,
    fileSlug: `${brand.brandName}-${seo.metaTags.slug || seo.metaTags.titleTag || 'blog-seo'}`,
  });
}

export async function exportQueueArticleToPdf(
  item: ContentQueueItem,
  brand?: BrandBrain
): Promise<string> {
  const vi = brand ? getBrandVisualIdentity(brand) : null;
  return renderEditorialArticlePdf({
    title: item.title,
    formatLabel: `${item.channel} - ${item.contentType}`,
    brandName: item.brandName || brand?.brandName || 'Brand',
    brandHandle: vi?.watermarkHandle || undefined,
    brandLogoDataUrl: vi?.logoDataUrl || undefined,
    accentRgb: vi ? hexToRgb(vi.accentColor, [232, 125, 30]) : [232, 125, 30],
    inkRgb: vi ? hexToRgb(vi.textColor, [22, 42, 71]) : [22, 42, 71],
    metaDescription: item.metadataSummary || undefined,
    markdownBody: item.body,
    fileSlug: `${item.brandName || 'artikel'}-${item.title}`,
  });
}
