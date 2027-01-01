import { uploadQueueVisualMedia } from './apiClient';
import { ensurePosterFontsLoaded } from './posterFonts';
import {
  clampCustomFontScalePercent,
  getBrandVisualIdentity,
  getVisualFontOption,
  sanitizeHexColor,
  type BeforeAfterSplitDirection,
  type BrandBrain,
  type CarouselFontScale,
  type CarouselOverlayIntensity,
  type CarouselOverlayTone,
  type CarouselPhotoLayout,
  type CarouselSlideBgTone,
  type CarouselSlideDraft,
  type CarouselTextAlign,
  type CarouselTextPosition,
  type ContentQueueItem,
  type ImageAspectRatio,
  type SinglePosterPhotoStyle,
  type TornPaperPosition,
  type VisualCardTheme,
  type VisualFontStyle,
  type VisualLayoutStyle,
  type VisualTextTone,
} from '../shared/marketingTypes';

export interface ResolvedCardPalette {
  bgTop: string;
  bgBottom: string;
  accent: string;
  titleColor: string;
  bodyColor: string;
  badgeBg: string;
  badgeText: string;
  ctaBg: string;
  ctaText: string;
  lineColor: string;
}

export const RATIO_CONFIG: Record<
  ImageAspectRatio,
  { label: string; width: number; height: number; hint: string }
> = {
  '1:1': { label: '1:1 Feed / Meta Ads', width: 1080, height: 1080, hint: '1080×1080' },
  '4:5': { label: '4:5 IG Portrait', width: 1080, height: 1350, hint: '1080×1350' },
  '9:16': { label: '9:16 Reels / TikTok', width: 1080, height: 1920, hint: '1080×1920' },
  '16:9': { label: '16:9 Blog / Banner', width: 1280, height: 720, hint: '1280×720' },
};

// Exact percentages of 1080×1920 IG Reels & TikTok UI hazard zones + Profile Grid center safe window
export const REELS_SAFE_ZONE_METRICS = {
  topHazardPct: 13.5, // 0–260px: Status bar, Reels header, camera/search
  bottomHazardPct: 24.0, // 1460–1920px: Username, caption, audio ticker, nav bar
  rightHazardPct: 16.5, // 902–1080px: Like, Comment, Share, Save, Audio disc
  safeBoxTopPct: 22.0, // 422px: Inside IG 1:1 & 3:4 Profile Grid crop + well below header
  safeBoxBottomPct: 25.5, // 1430px: Above caption & inside IG Profile Grid crop
  safeBoxLeftPct: 8.0, // 86px
  safeBoxRightPct: 16.5, // 902px max right edge
} as const;

// Exact percentages of 1080×1920 Instagram Story UI hazard zones + Native Sticker Slot
export const STORY_SAFE_ZONE_METRICS = {
  topHazardPct: 14.0, // 0–269px: Progress bars, avatar, username, close button
  bottomHazardPct: 16.5, // 1603–1920px: "Kirim pesan...", heart, paper plane
  stickerSlotTopPct: 58.0, // 1114px: Optimal thumb-zone for Poll / Quiz / Q&A / Link sticker
  stickerSlotBottomPct: 79.0, // 1517px: Clean bottom boundary above reply bar
  sidePaddingPct: 7.5, // 81px safe margin left & right
} as const;

export const IG_STORY_PHOTO_LAYOUTS: CarouselPhotoLayout[] = [
  'story-poll-quiz',
  'story-versus',
  'story-teaser-link',
  'story-qa',
  'story-fact-quote',
  'story-diary',
];

export function isIgStoryPhotoLayout(layout?: CarouselPhotoLayout): boolean {
  return Boolean(layout && IG_STORY_PHOTO_LAYOUTS.includes(layout));
}

export const BUILTIN_THEMES: Record<
  Exclude<VisualCardTheme, 'brand-guideline'>,
  ResolvedCardPalette & { label: string }
> = {
  'navy-gold': {
    label: 'Navy Premium',
    bgTop: '#162A47',
    bgBottom: '#0E1C31',
    accent: '#E87D1E',
    titleColor: '#FFFFFF',
    bodyColor: '#D8E1EC',
    badgeBg: 'rgba(232, 125, 30, 0.2)',
    badgeText: '#FBBF77',
    ctaBg: '#E87D1E',
    ctaText: '#FFFFFF',
    lineColor: 'rgba(255, 255, 255, 0.14)',
  },
  'ivory-editorial': {
    label: 'Warm Ivory',
    bgTop: '#FAF6F0',
    bgBottom: '#F2E9DC',
    accent: '#1A7A62',
    titleColor: '#162A47',
    bodyColor: '#475569',
    badgeBg: 'rgba(26, 122, 98, 0.12)',
    badgeText: '#1A7A62',
    ctaBg: '#162A47',
    ctaText: '#FFFFFF',
    lineColor: 'rgba(22, 42, 71, 0.14)',
  },
  'emerald-botanical': {
    label: 'Emerald Botanical',
    bgTop: '#114A3C',
    bgBottom: '#0A2F26',
    accent: '#E89B2D',
    titleColor: '#FFFFFF',
    bodyColor: '#D6EBE5',
    badgeBg: 'rgba(232, 155, 45, 0.22)',
    badgeText: '#F8D48C',
    ctaBg: '#E89B2D',
    ctaText: '#11221D',
    lineColor: 'rgba(255, 255, 255, 0.16)',
  },
  'coral-promo': {
    label: 'Coral Promo',
    bgTop: '#1F2433',
    bgBottom: '#131722',
    accent: '#DF5B42',
    titleColor: '#FFFFFF',
    bodyColor: '#E2E8F0',
    badgeBg: 'rgba(223, 91, 66, 0.22)',
    badgeText: '#FCA595',
    ctaBg: '#DF5B42',
    ctaText: '#FFFFFF',
    lineColor: 'rgba(255, 255, 255, 0.14)',
  },
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = sanitizeHexColor(hex, '#162A47').slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function getContrastTextColor(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.56 ? '#162A47' : '#FFFFFF';
}

function hexColorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function buildBrandGuidelinePalette(brand: BrandBrain): ResolvedCardPalette {
  const vis = getBrandVisualIdentity(brand);
  const bgIsLight = getRelativeLuminance(vis.primaryColor) > 0.56;
  return {
    bgTop: vis.primaryColor,
    bgBottom: vis.secondaryColor,
    accent: vis.accentColor,
    titleColor: vis.textColor,
    bodyColor: withAlpha(vis.textColor, bgIsLight ? 0.78 : 0.84),
    badgeBg: withAlpha(vis.accentColor, bgIsLight ? 0.14 : 0.24),
    badgeText: bgIsLight ? vis.accentColor : '#FFFFFF',
    ctaBg: vis.accentColor,
    ctaText: getContrastTextColor(vis.accentColor),
    lineColor: withAlpha(vis.textColor, bgIsLight ? 0.14 : 0.16),
  };
}

function darkenHex(hex: string, factor = 0.55): string {
  const { r, g, b } = hexToRgb(hex);
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * factor)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function resolveCarouselOverlayColor(
  brand: BrandBrain,
  tone: CarouselOverlayTone = 'brand-accent',
  customHex?: string
): string {
  const vis = getBrandVisualIdentity(brand);
  if (tone === 'dark-cinematic') {
    return '#0A1220';
  }
  if (tone === 'custom') {
    return sanitizeHexColor(customHex, vis.accentColor);
  }
  if (tone === 'brand-light') {
    if (getRelativeLuminance(vis.primaryColor) > 0.58) return vis.primaryColor;
    if (getRelativeLuminance(vis.secondaryColor) > 0.58) return vis.secondaryColor;
    return '#F5EFE8';
  }
  // 'brand-accent': prefer deep rich brand accent or dark brand primary
  if (getRelativeLuminance(vis.accentColor) <= 0.52) return vis.accentColor;
  if (getRelativeLuminance(vis.primaryColor) <= 0.45) return vis.primaryColor;
  if (getRelativeLuminance(vis.secondaryColor) <= 0.45) return vis.secondaryColor;
  return darkenHex(vis.accentColor, 0.52);
}

export function resolveSlideSurfaceHex(
  brand: BrandBrain,
  bgTone?: CarouselSlideBgTone,
  customHex?: string
): string | null {
  if (!bgTone || bgTone === 'theme') return null;
  const vis = getBrandVisualIdentity(brand);
  if (bgTone === 'white') return '#FFFFFF';
  if (bgTone === 'black') return '#0E141E';
  if (bgTone === 'brand-primary') return vis.primaryColor;
  if (bgTone === 'brand-soft') return vis.secondaryColor;
  if (bgTone === 'brand-accent') return vis.accentColor;
  if (bgTone === 'custom') {
    return sanitizeHexColor(customHex, vis.primaryColor);
  }
  return null;
}

function getHeadingFontFamily(fontStyle: VisualFontStyle): string {
  return getVisualFontOption(fontStyle).headingFamily;
}

function getBodyFontFamily(fontStyle: VisualFontStyle): string {
  return getVisualFontOption(fontStyle).bodyFamily;
}

function getHeadingWeight(fontStyle: VisualFontStyle): string {
  if (fontStyle === 'bold-promo') return '800';
  if (fontStyle === 'editorial-serif' || fontStyle === 'editorial-soft' || fontStyle === 'tech-modern' || fontStyle === 'cinema-condensed') {
    return '700';
  }
  return '800';
}


export function extractCreativeCopy(item: ContentQueueItem, brand: BrandBrain) {
  const body = item.body || '';
  const hookMatch =
    /\[HOOK\]\s*([^\n]+)/i.exec(body) || /(?:HOOK|HEADLINE)\s*:\s*\n?([^\n]+)/i.exec(body);
  const ctaMatch =
    /\[CTA\]\s*([^\n]+)/i.exec(body) || /(?:CTA BUTTON|PRIMARY CTA|CTA)\s*:\s*\n?([^\n]+)/i.exec(body);
  const explicitBodyMatch = /(?:BODY|PRIMARY TEXT)\s*:\s*\n?([^\n]+)/i.exec(body);

  // Extract first real narrative paragraph from calendar/social copy (ignoring [HOOK]/[CTA]/[VISUAL CUE] lines)
  const narrativeParagraph =
    body
      .split(/\n+/)
      .map((line) => line.trim())
      .find(
        (line) =>
          line.length >= 18 &&
          !/^\[(HOOK|CTA|VISUAL CUE)\]/i.test(line) &&
          !/^(HOOK|HEADLINE|CTA|CTA BUTTON|PRIMARY CTA|VISUAL|HASHTAGS?)\s*:/i.test(line)
      ) || '';

  const cleanTitle = item.title
    .replace(/^Hari\s+\d+\s*[·—-]\s*/i, '')
    .replace(/^Hari\s+\d+\s*\([^)]+\)\s*—\s*/i, '')
    .replace(/^(Instagram|TikTok|Meta Ads|LinkedIn|Email)\s*(?:—|-)\s*/i, '')
    .trim();

  const rawHook = (hookMatch?.[1] || '').replace(/^[“"']+|[”"']+$/g, '').trim();
  const rawHeadline = cleanSlideSentence(rawHook || cleanTitle || brand.brandName);
  const headline = trimHeadlineClean(rawHeadline, 110);

  const headlineNorm = normalizeSlideCompare(headline);
  const explicitBodyClean = explicitBodyMatch?.[1] ? cleanSlideSentence(explicitBodyMatch[1]) : '';
  const candidateParagraphs = body
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length >= 18 &&
        !/^\[(HOOK|CTA|VISUAL CUE)\]/i.test(line) &&
        !/^(HOOK|HEADLINE|CTA|CTA BUTTON|PRIMARY CTA|VISUAL|HASHTAGS?)\s*:/i.test(line)
    )
    .map((line) => cleanSlideSentence(line))
    .filter((line) => {
      if (!line) return false;
      const norm = normalizeSlideCompare(line);
      if (headlineNorm && (norm === headlineNorm || norm.startsWith(headlineNorm) && norm.length < headlineNorm.length + 24)) {
        return false;
      }
      return true;
    });

  const bestSubSource =
    (explicitBodyClean && normalizeSlideCompare(explicitBodyClean) !== headlineNorm
      ? explicitBodyClean
      : '') ||
    candidateParagraphs[0] ||
    cleanSlideSentence(narrativeParagraph) ||
    brand.usp ||
    '';

  const subcopy = trimAtSentenceOrClause(bestSubSource, 185);
  const rawCta = (ctaMatch?.[1] || 'Pelajari Selengkapnya')
    .replace(/^[“"']+|[”"']+$/g, '')
    .trim();
  const cta = trimHeadlineClean(cleanSlideSentence(rawCta) || 'Pelajari Selengkapnya', 64);

  return { headline, subcopy, cta };
}

export function suggestRatioForChannel(channel: string, contentType: string): ImageAspectRatio {
  const combined = `${channel} ${contentType}`.toLowerCase();
  if (combined.includes('reels') || combined.includes('tiktok') || combined.includes('story')) {
    return '9:16';
  }
  if (combined.includes('blog') || combined.includes('seo') || combined.includes('youtube')) {
    return '16:9';
  }
  if (combined.includes('instagram')) {
    return '4:5';
  }
  return '1:1';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  if (!text || maxLines <= 0) return [];
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const rawLines = normalized.split('\n');
  const lines: string[] = [];

  for (let rIdx = 0; rIdx < rawLines.length; rIdx += 1) {
    const trimmed = rawLines[rIdx].trim();
    if (!trimmed) {
      if (lines.length > 0 && lines[lines.length - 1] !== '' && lines.length < maxLines) {
        lines.push('');
      }
      continue;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];

    for (let i = 1; i < words.length; i += 1) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        if (lines.length >= maxLines) {
          return lines;
        }
        current = words[i];
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
      if (lines.length >= maxLines) {
        return lines;
      }
    }
  }

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

interface InlineStyledRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

type BodyRenderLine =
  | string
  | {
      kind: 'blank' | 'list-gap';
    }
  | {
      kind: 'plain';
      text: string;
      runs?: InlineStyledRun[];
    }
  | {
      kind: 'list-first';
      listType: 'bullet' | 'number';
      marker: string;
      indentPx: number;
      text: string;
      runs?: InlineStyledRun[];
    }
  | {
      kind: 'list-cont';
      indentPx: number;
      text: string;
      runs?: InlineStyledRun[];
    };

const BULLET_LINE_RE = /^(?:[-*•–—▪◦])\s+(.+)$/;
const NUMBERED_LINE_RE = /^(\d{1,2}[.)])\s+(.+)$/;

function findClosingInlineDelim(
  input: string,
  fromIdx: number,
  delim: '***' | '**' | '__' | '*'
): number {
  const len = input.length;
  if (delim === '*') {
    for (let j = fromIdx; j < len; j += 1) {
      if (input[j] !== '*') continue;
      // Skip double asterisks (**) so *italic with **bold** inside* finds its real closing *
      if (input[j + 1] === '*') {
        // If triple asterisk (***), allow closing the single * if preceded by non-space
        if (input[j + 2] === '*' && j > fromIdx && !/\s/.test(input[j - 1])) {
          return j;
        }
        j += 1;
        continue;
      }
      if (j > fromIdx && !/\s/.test(input[j - 1])) {
        return j;
      }
    }
    return -1;
  }

  let searchFrom = fromIdx;
  while (searchFrom < len) {
    const pos = input.indexOf(delim, searchFrom);
    if (pos === -1) return -1;
    if (pos > fromIdx && !/\s/.test(input[pos - 1])) {
      return pos;
    }
    searchFrom = pos + 1;
  }
  return -1;
}

function parseInlineStyledRuns(
  input: string,
  state: { bold: boolean; italic: boolean; underline: boolean } = {
    bold: false,
    italic: false,
    underline: false,
  }
): InlineStyledRun[] {
  if (!input) return [];
  const runs: InlineStyledRun[] = [];
  let plainBuf = '';

  const flushPlain = () => {
    if (!plainBuf) return;
    const prev = runs[runs.length - 1];
    if (
      prev &&
      prev.bold === state.bold &&
      prev.italic === state.italic &&
      prev.underline === state.underline
    ) {
      prev.text += plainBuf;
    } else {
      runs.push({ text: plainBuf, ...state });
    }
    plainBuf = '';
  };

  const appendNested = (nested: InlineStyledRun[]) => {
    for (const r of nested) {
      if (!r.text) continue;
      const prev = runs[runs.length - 1];
      if (
        prev &&
        prev.bold === r.bold &&
        prev.italic === r.italic &&
        prev.underline === r.underline
      ) {
        prev.text += r.text;
      } else {
        runs.push({ ...r });
      }
    }
  };

  let i = 0;
  const len = input.length;
  while (i < len) {
    // 1. ***bold + italic***
    if (
      (!state.bold || !state.italic) &&
      input.startsWith('***', i) &&
      i + 3 < len &&
      !/\s/.test(input[i + 3])
    ) {
      const closeIdx = findClosingInlineDelim(input, i + 3, '***');
      if (closeIdx > i + 3) {
        flushPlain();
        appendNested(
          parseInlineStyledRuns(input.slice(i + 3, closeIdx), {
            ...state,
            bold: true,
            italic: true,
          })
        );
        i = closeIdx + 3;
        continue;
      }
    }

    // 2. **bold**
    if (
      !state.bold &&
      input.startsWith('**', i) &&
      i + 2 < len &&
      !/\s/.test(input[i + 2])
    ) {
      const closeIdx = findClosingInlineDelim(input, i + 2, '**');
      if (closeIdx > i + 2) {
        flushPlain();
        appendNested(
          parseInlineStyledRuns(input.slice(i + 2, closeIdx), {
            ...state,
            bold: true,
          })
        );
        i = closeIdx + 2;
        continue;
      }
    }

    // 3. __underline__
    if (
      !state.underline &&
      input.startsWith('__', i) &&
      i + 2 < len &&
      !/\s/.test(input[i + 2])
    ) {
      const closeIdx = findClosingInlineDelim(input, i + 2, '__');
      if (closeIdx > i + 2) {
        flushPlain();
        appendNested(
          parseInlineStyledRuns(input.slice(i + 2, closeIdx), {
            ...state,
            underline: true,
          })
        );
        i = closeIdx + 2;
        continue;
      }
    }

    // 4. *italic* (single asterisk only)
    if (
      !state.italic &&
      input[i] === '*' &&
      input[i + 1] !== '*' &&
      i + 1 < len &&
      !/\s/.test(input[i + 1])
    ) {
      const closeIdx = findClosingInlineDelim(input, i + 1, '*');
      if (closeIdx > i + 1) {
        flushPlain();
        appendNested(
          parseInlineStyledRuns(input.slice(i + 1, closeIdx), {
            ...state,
            italic: true,
          })
        );
        i = closeIdx + 1;
        continue;
      }
    }

    plainBuf += input[i];
    i += 1;
  }

  flushPlain();
  return runs;
}

function parseBaseFontStyle(baseFont: string): {
  italic: boolean;
  weight: string;
  size: number;
  family: string;
} {
  const italic = /\bitalic\b/i.test(baseFont);
  const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(baseFont);
  const size = sizeMatch ? Number(sizeMatch[1]) : 28;
  const family = sizeMatch
    ? baseFont.slice(sizeMatch.index + sizeMatch[0].length).trim()
    : 'sans-serif';
  const beforeSize = sizeMatch ? baseFont.slice(0, sizeMatch.index) : baseFont;
  const weightMatch = /\b([1-9]00|bold|normal)\b/i.exec(beforeSize);
  const weight = weightMatch
    ? weightMatch[1].toLowerCase() === 'bold'
      ? '700'
      : weightMatch[1].toLowerCase() === 'normal'
        ? '400'
        : weightMatch[1]
    : '500';
  return { italic, weight, size, family };
}

function resolveBoldWeight(baseWeight: string): string {
  const num = Number(baseWeight);
  if (Number.isFinite(num)) {
    return num >= 600 ? '900' : '800';
  }
  return '800';
}

function buildInlineRunFont(
  run: Pick<InlineStyledRun, 'bold' | 'italic'>,
  fontSize: number,
  fontFamily: string,
  baseWeight: string,
  baseItalic = false
): string {
  const isItalic = baseItalic || run.italic;
  const weight = run.bold ? resolveBoldWeight(baseWeight) : baseWeight;
  return `${isItalic ? 'italic ' : ''}${weight} ${fontSize}px ${fontFamily}`;
}

function measureInlineRunsWidth(
  ctx: CanvasRenderingContext2D,
  runs: InlineStyledRun[],
  fontSize: number,
  fontFamily: string,
  baseWeight: string,
  baseItalic = false
): number {
  let total = 0;
  for (const run of runs) {
    if (!run.text) continue;
    ctx.font = buildInlineRunFont(run, fontSize, fontFamily, baseWeight, baseItalic);
    total += ctx.measureText(run.text).width;
  }
  return total;
}

function mergeAdjacentInlineRuns(runs: InlineStyledRun[]): InlineStyledRun[] {
  const out: InlineStyledRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.bold === run.bold &&
      prev.italic === run.italic &&
      prev.underline === run.underline
    ) {
      prev.text += run.text;
    } else {
      out.push({ ...run });
    }
  }
  return out;
}

function wrapInlineStyledLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  fontSize: number,
  fontFamily: string,
  baseWeight = '500'
): Array<{ text: string; runs?: InlineStyledRun[] }> {
  if (!text || maxLines <= 0) return [];
  const hasMarkers = text.includes('*') || text.includes('__');
  if (!hasMarkers) {
    ctx.font = `${baseWeight} ${fontSize}px ${fontFamily}`;
    return wrapWordsToMaxWidth(ctx, text, maxWidth, maxLines).map((ln) => ({ text: ln }));
  }

  const parsedRuns = parseInlineStyledRuns(text);
  const anyStyled = parsedRuns.some((r) => r.bold || r.italic || r.underline);
  if (!anyStyled) {
    const plainJoined = parsedRuns.map((r) => r.text).join('');
    ctx.font = `${baseWeight} ${fontSize}px ${fontFamily}`;
    return wrapWordsToMaxWidth(ctx, plainJoined, maxWidth, maxLines).map((ln) => ({ text: ln }));
  }

  // Group into whitespace-separated word clusters so punctuation stays attached to styled words
  // (e.g., "**500 follower**," stays one cluster and never orphans the comma on the next line).
  const clusters: InlineStyledRun[][] = [];
  let currentCluster: InlineStyledRun[] = [];

  for (const run of parsedRuns) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (currentCluster.length > 0) {
          clusters.push(currentCluster);
          currentCluster = [];
        }
      } else {
        currentCluster.push({
          text: part,
          bold: run.bold,
          italic: run.italic,
          underline: run.underline,
        });
      }
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }
  if (clusters.length === 0) return [];

  const clusterWidths = clusters.map((cluster) =>
    measureInlineRunsWidth(ctx, cluster, fontSize, fontFamily, baseWeight)
  );

  const out: Array<{ text: string; runs: InlineStyledRun[] }> = [];
  let lineRuns: InlineStyledRun[] = [...clusters[0]];
  let lineW = clusterWidths[0];

  for (let i = 1; i < clusters.length; i += 1) {
    const prevRun = lineRuns[lineRuns.length - 1];
    const nextFirst = clusters[i][0];
    const spaceRun: InlineStyledRun = {
      text: ' ',
      bold: prevRun.bold && nextFirst.bold,
      italic: prevRun.italic && nextFirst.italic,
      underline: prevRun.underline && nextFirst.underline,
    };
    ctx.font = buildInlineRunFont(spaceRun, fontSize, fontFamily, baseWeight);
    const spaceW = ctx.measureText(' ').width;
    const nextW = clusterWidths[i];

    if (lineW + spaceW + nextW <= maxWidth) {
      lineRuns.push(spaceRun, ...clusters[i]);
      lineW += spaceW + nextW;
    } else {
      const merged = mergeAdjacentInlineRuns(lineRuns);
      out.push({ text: merged.map((r) => r.text).join(''), runs: merged });
      if (out.length >= maxLines) return out;
      lineRuns = [...clusters[i]];
      lineW = nextW;
    }
  }

  if (lineRuns.length > 0 && out.length < maxLines) {
    const merged = mergeAdjacentInlineRuns(lineRuns);
    out.push({ text: merged.map((r) => r.text).join(''), runs: merged });
  }
  return out;
}

function drawInlineStyledRuns(
  ctx: CanvasRenderingContext2D,
  runs: InlineStyledRun[],
  x: number,
  y: number,
  align: CanvasTextAlign,
  fontSize: number,
  fontFamily: string,
  baseWeight: string,
  baseItalic: boolean
): void {
  const widths = runs.map((run) => {
    ctx.font = buildInlineRunFont(run, fontSize, fontFamily, baseWeight, baseItalic);
    return ctx.measureText(run.text).width;
  });
  const totalW = widths.reduce((sum, w) => sum + w, 0);
  const startX =
    align === 'center' ? x - totalW / 2 : align === 'right' || align === 'end' ? x - totalW : x;

  const underlineThickness = Math.max(2, Math.round(fontSize * 0.065));
  const baseline = ctx.textBaseline;
  const underlineY =
    baseline === 'middle'
      ? Math.round(y + fontSize * 0.54)
      : baseline === 'bottom'
        ? Math.round(y - fontSize * 0.04)
        : Math.round(y + fontSize * 1.03);

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  let cursorX = startX;
  let ulStartX: number | null = null;
  let ulEndX = startX;

  const flushUnderline = () => {
    if (ulStartX !== null && ulEndX > ulStartX) {
      ctx.fillRect(ulStartX, underlineY, ulEndX - ulStartX, underlineThickness);
    }
    ulStartX = null;
  };

  for (let i = 0; i < runs.length; i += 1) {
    const run = runs[i];
    const w = widths[i];
    ctx.font = buildInlineRunFont(run, fontSize, fontFamily, baseWeight, baseItalic);
    ctx.fillText(run.text, cursorX, y);

    if (run.underline) {
      if (ulStartX === null) ulStartX = cursorX;
      ulEndX = cursorX + w;
    } else {
      flushUnderline();
    }
    cursorX += w;
  }
  flushUnderline();
  ctx.textAlign = prevAlign;
}

function wrapWordsToMaxWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines <= 0) return [];
  const out: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      out.push(current);
      if (out.length >= maxLines) return out;
      current = words[i];
    }
  }
  if (current && out.length < maxLines) {
    out.push(current);
  }
  return out;
}

function wrapFormattedBodyLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  fontSize: number,
  fontFamily: string,
  fontWeight = '500'
): BodyRenderLine[] {
  if (!text || maxLines <= 0) return [];
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const rawLines = normalized.split('\n');
  const parsed = rawLines.map((raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return { type: 'blank' as const };
    const bMatch = BULLET_LINE_RE.exec(trimmed);
    if (bMatch) {
      return { type: 'bullet' as const, marker: '•', content: bMatch[1].trim() };
    }
    const nMatch = NUMBERED_LINE_RE.exec(trimmed);
    if (nMatch) {
      return { type: 'number' as const, marker: nMatch[1], content: nMatch[2].trim() };
    }
    return { type: 'plain' as const, content: trimmed };
  });

  // Pre-compute consistent numbered indent width per contiguous numbered run so 1..10 align cleanly
  const numberRunIndent = new Map<number, number>();
  let idx = 0;
  while (idx < parsed.length) {
    if (parsed[idx].type !== 'number') {
      idx += 1;
      continue;
    }
    const runStart = idx;
    let maxMarkerW = 0;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    while (idx < parsed.length && parsed[idx].type === 'number') {
      const item = parsed[idx];
      if (item.type === 'number') {
        maxMarkerW = Math.max(maxMarkerW, ctx.measureText(item.marker).width);
      }
      idx += 1;
    }
    const indent = Math.ceil(maxMarkerW + Math.round(fontSize * 0.44));
    for (let k = runStart; k < idx; k += 1) {
      numberRunIndent.set(k, indent);
    }
  }

  const bulletIndent = Math.max(18, Math.round(fontSize * 1.05));
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;

  const out: BodyRenderLine[] = [];
  let visibleLineCount = 0;
  let prevWasListItem = false;

  for (let i = 0; i < parsed.length; i += 1) {
    const entry = parsed[i];
    if (entry.type === 'blank') {
      const last = out[out.length - 1];
      const lastIsBlank = last === '' || (typeof last !== 'string' && last?.kind === 'blank');
      if (out.length > 0 && !lastIsBlank && visibleLineCount < maxLines) {
        out.push({ kind: 'blank' });
      }
      prevWasListItem = false;
      continue;
    }

    if (entry.type === 'bullet' || entry.type === 'number') {
      if (prevWasListItem && visibleLineCount < maxLines) {
        out.push({ kind: 'list-gap' });
      }
      const indentPx =
        entry.type === 'bullet'
          ? bulletIndent
          : numberRunIndent.get(i) ?? Math.round(fontSize * 1.35);
      const itemMaxW = Math.max(80, maxWidth - indentPx);
      const wrapped = wrapInlineStyledLines(
        ctx,
        entry.content,
        itemMaxW,
        maxLines - visibleLineCount,
        fontSize,
        fontFamily,
        fontWeight
      );
      wrapped.forEach((ln, lineIdx) => {
        if (visibleLineCount >= maxLines) return;
        if (lineIdx === 0) {
          out.push({
            kind: 'list-first',
            listType: entry.type,
            marker: entry.marker,
            indentPx,
            text: ln.text,
            runs: ln.runs,
          });
        } else {
          out.push({
            kind: 'list-cont',
            indentPx,
            text: ln.text,
            runs: ln.runs,
          });
        }
        visibleLineCount += 1;
      });
      prevWasListItem = true;
      if (visibleLineCount >= maxLines) break;
      continue;
    }

    // Plain paragraph line
    const wrapped = wrapInlineStyledLines(
      ctx,
      entry.content,
      maxWidth,
      maxLines - visibleLineCount,
      fontSize,
      fontFamily,
      fontWeight
    );
    for (const ln of wrapped) {
      if (visibleLineCount >= maxLines) break;
      if (ln.runs) {
        out.push({ kind: 'plain', text: ln.text, runs: ln.runs });
      } else {
        out.push(ln.text);
      }
      visibleLineCount += 1;
    }
    prevWasListItem = false;
    if (visibleLineCount >= maxLines) break;
  }

  while (out.length > 0) {
    const last = out[out.length - 1];
    if (
      last === '' ||
      (typeof last !== 'string' && (last.kind === 'blank' || last.kind === 'list-gap'))
    ) {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}

function measureMultilineHeight(
  lines: BodyRenderLine[],
  lineHeight: number,
  paragraphGapFactor = 0.55
): number {
  if (lines.length === 0) return 0;
  const paraGap = Math.round(lineHeight * paragraphGapFactor);
  const listGap = Math.max(4, Math.round(lineHeight * 0.28));
  let total = 0;
  for (const ln of lines) {
    if (ln === '' || (typeof ln !== 'string' && ln.kind === 'blank')) {
      total += paraGap;
    } else if (typeof ln !== 'string' && ln.kind === 'list-gap') {
      total += listGap;
    } else {
      total += lineHeight;
    }
  }
  return total;
}

interface DrawMultilineOptions {
  paragraphGapFactor?: number;
  markerColor?: string;
  fontSize?: number;
  fontFamily?: string;
}

function drawMultilineText(
  ctx: CanvasRenderingContext2D,
  lines: BodyRenderLine[],
  x: number,
  startY: number,
  lineHeight: number,
  maxBottomY?: number,
  options?: DrawMultilineOptions
): number {
  const paraGap = Math.round(lineHeight * (options?.paragraphGapFactor ?? 0.55));
  const listGap = Math.max(4, Math.round(lineHeight * 0.28));
  const baseAlign = ctx.textAlign;
  const baseFont = ctx.font;
  const baseFill = ctx.fillStyle;
  const parsedBase = parseBaseFontStyle(baseFont);
  const fontSize = options?.fontSize ?? parsedBase.size;
  const fontFamily = options?.fontFamily ?? parsedBase.family;
  const baseWeight = parsedBase.weight;
  const baseItalic = parsedBase.italic;
  const markerColor = options?.markerColor || baseFill;

  const isListEntry = (entry: BodyRenderLine): boolean =>
    typeof entry !== 'string' &&
    (entry.kind === 'list-first' || entry.kind === 'list-cont' || entry.kind === 'list-gap');

  let y = startY;
  let i = 0;

  while (i < lines.length) {
    const ln = lines[i];

    if (ln === '' || (typeof ln !== 'string' && ln.kind === 'blank')) {
      y += paraGap;
      i += 1;
      continue;
    }
    if (typeof ln !== 'string' && ln.kind === 'list-gap') {
      y += listGap;
      i += 1;
      continue;
    }

    // Handle contiguous list block so centered/right-aligned layouts keep optical alignment + crisp hanging indent
    if (typeof ln !== 'string' && (ln.kind === 'list-first' || ln.kind === 'list-cont')) {
      let runEnd = i;
      let maxListW = 0;
      ctx.font = baseFont;
      while (runEnd < lines.length && isListEntry(lines[runEnd])) {
        const entry = lines[runEnd];
        if (typeof entry !== 'string' && (entry.kind === 'list-first' || entry.kind === 'list-cont')) {
          const textW = entry.runs
            ? measureInlineRunsWidth(ctx, entry.runs, fontSize, fontFamily, baseWeight, baseItalic)
            : (ctx.font = baseFont, ctx.measureText(entry.text).width);
          maxListW = Math.max(maxListW, entry.indentPx + textW);
        }
        runEnd += 1;
      }

      const blockLeftX =
        baseAlign === 'center'
          ? Math.round(x - maxListW / 2)
          : baseAlign === 'right'
            ? Math.round(x - maxListW)
            : x;

      for (let k = i; k < runEnd; k += 1) {
        const entry = lines[k];
        if (typeof entry !== 'string' && entry.kind === 'list-gap') {
          y += listGap;
          continue;
        }
        if (typeof maxBottomY === 'number' && y + Math.round(lineHeight * 0.72) > maxBottomY) {
          i = runEnd;
          break;
        }
        if (typeof entry !== 'string' && entry.kind === 'list-first') {
          ctx.textAlign = 'left';
          if (entry.listType === 'bullet') {
            const dotR = Math.max(3, Math.round(fontSize * 0.165));
            const dotCx = blockLeftX + Math.max(dotR + 1, Math.round(fontSize * 0.28));
            const dotCy = y + Math.round(fontSize * 0.56);
            ctx.save();
            ctx.fillStyle = markerColor;
            ctx.beginPath();
            ctx.arc(dotCx, dotCy, dotR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.save();
            ctx.font = `700 ${fontSize}px ${fontFamily}`;
            ctx.fillStyle = markerColor;
            ctx.fillText(entry.marker, blockLeftX, y);
            ctx.restore();
          }
          ctx.font = baseFont;
          ctx.fillStyle = baseFill;
          if (entry.runs) {
            drawInlineStyledRuns(
              ctx,
              entry.runs,
              blockLeftX + entry.indentPx,
              y,
              'left',
              fontSize,
              fontFamily,
              baseWeight,
              baseItalic
            );
          } else {
            ctx.fillText(entry.text, blockLeftX + entry.indentPx, y);
          }
          y += lineHeight;
        } else if (typeof entry !== 'string' && entry.kind === 'list-cont') {
          ctx.textAlign = 'left';
          ctx.font = baseFont;
          ctx.fillStyle = baseFill;
          if (entry.runs) {
            drawInlineStyledRuns(
              ctx,
              entry.runs,
              blockLeftX + entry.indentPx,
              y,
              'left',
              fontSize,
              fontFamily,
              baseWeight,
              baseItalic
            );
          } else {
            ctx.fillText(entry.text, blockLeftX + entry.indentPx, y);
          }
          y += lineHeight;
        }
      }
      ctx.textAlign = baseAlign;
      ctx.font = baseFont;
      ctx.fillStyle = baseFill;
      if (i < runEnd) {
        i = runEnd;
      } else {
        break;
      }
      continue;
    }

    if (typeof maxBottomY === 'number' && y + Math.round(lineHeight * 0.72) > maxBottomY) {
      break;
    }
    ctx.textAlign = baseAlign;
    ctx.font = baseFont;
    ctx.fillStyle = baseFill;
    if (typeof ln === 'string') {
      ctx.fillText(ln, x, y);
    } else if (ln.kind === 'plain') {
      if (ln.runs) {
        drawInlineStyledRuns(
          ctx,
          ln.runs,
          x,
          y,
          baseAlign,
          fontSize,
          fontFamily,
          baseWeight,
          baseItalic
        );
      } else {
        ctx.fillText(ln.text, x, y);
      }
    }
    y += lineHeight;
    i += 1;
  }

  ctx.textAlign = baseAlign;
  ctx.font = baseFont;
  ctx.fillStyle = baseFill;
  return y;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawContainedLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  alignCenter = false
): { drawW: number; drawH: number } {
  const scale = Math.min(maxW / (img.width || 1), maxH / (img.height || 1));
  const drawW = Math.max(1, Math.round(img.width * scale));
  const drawH = Math.max(1, Math.round(img.height * scale));
  const drawX = alignCenter ? x - drawW / 2 : x;
  const drawY = y + Math.round((maxH - drawH) / 2);
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  return { drawW, drawH };
}

export function resolveOverlayOpacityPercent(
  opacity?: number,
  intensity?: CarouselOverlayIntensity
): number {
  if (typeof opacity === 'number' && Number.isFinite(opacity)) {
    return Math.round(Math.max(0, Math.min(100, opacity)));
  }
  if (intensity === 'soft') return 35;
  if (intensity === 'strong') return 95;
  return 65;
}

interface PhotoOverlayTextColors {
  useDarkText: boolean;
  titleColor: string;
  bodyColor: string;
  lineColor: string;
  badgeBg: string;
  badgeText: string;
  accentColor: string;
  ctaBg: string;
  ctaText: string;
}

function resolvePhotoOverlayTextColors(params: {
  activeBrand: BrandBrain;
  palette: ResolvedCardPalette;
  scrimHex: string;
  textTone?: VisualTextTone;
}): PhotoOverlayTextColors {
  const { activeBrand, palette, scrimHex, textTone = 'auto' } = params;
  const brandVisual = getBrandVisualIdentity(activeBrand);
  const scrimIsLight = getRelativeLuminance(scrimHex) > 0.56;
  const darkBrandInk =
    getRelativeLuminance(brandVisual.textColor) < 0.35 ? brandVisual.textColor : '#162A47';
  const accentLum = getRelativeLuminance(palette.accent);

  const useDarkText =
    textTone === 'dark'
      ? true
      : textTone === 'light'
        ? false
        : textTone === 'brand-primary'
          ? getRelativeLuminance(brandVisual.primaryColor) < 0.5
          : textTone === 'brand-secondary'
            ? getRelativeLuminance(brandVisual.secondaryColor) < 0.5
            : textTone === 'brand-accent'
              ? accentLum < 0.45
              : scrimIsLight;

  const titleColor =
    textTone === 'brand-primary'
      ? brandVisual.primaryColor
      : textTone === 'brand-secondary'
        ? brandVisual.secondaryColor
        : textTone === 'brand-accent'
          ? brandVisual.accentColor
          : useDarkText
            ? darkBrandInk
            : '#FFFFFF';
  const bodyColor =
    textTone === 'brand-primary'
      ? withAlpha(brandVisual.primaryColor, 0.88)
      : textTone === 'brand-secondary'
        ? withAlpha(brandVisual.secondaryColor, 0.9)
        : useDarkText
          ? withAlpha(darkBrandInk, 0.86)
          : 'rgba(255, 255, 255, 0.92)';
  const lineColor = useDarkText
    ? withAlpha(darkBrandInk, 0.24)
    : 'rgba(255, 255, 255, 0.28)';
  const badgeBg = useDarkText
    ? 'rgba(255, 255, 255, 0.80)'
    : withAlpha(scrimHex, 0.68);
  const badgeText = useDarkText ? darkBrandInk : '#FFFFFF';

  const accentColor =
    hexColorDistance(palette.accent, scrimHex) < 85
      ? useDarkText
        ? darkBrandInk
        : '#FFFFFF'
      : !useDarkText && accentLum < 0.38
        ? getRelativeLuminance(brandVisual.secondaryColor) > 0.65
          ? brandVisual.secondaryColor
          : '#F2C6A0'
        : useDarkText && accentLum > 0.68
          ? darkBrandInk
          : palette.accent;

  const ctaBg =
    hexColorDistance(palette.ctaBg, scrimHex) < 90
      ? hexColorDistance(brandVisual.primaryColor, scrimHex) >= 90
        ? brandVisual.primaryColor
        : getContrastTextColor(scrimHex)
      : !useDarkText && accentLum < 0.35
        ? getRelativeLuminance(brandVisual.secondaryColor) > 0.65
          ? brandVisual.secondaryColor
          : '#F2C6A0'
        : palette.ctaBg;
  const ctaText = getContrastTextColor(ctaBg);

  return {
    useDarkText,
    titleColor,
    bodyColor,
    lineColor,
    badgeBg,
    badgeText,
    accentColor,
    ctaBg,
    ctaText,
  };
}

export interface RenderPosterOptions {
  activeBrand: BrandBrain;
  aspectRatio: ImageAspectRatio;
  theme: VisualCardTheme;
  layoutStyle: VisualLayoutStyle;
  fontStyle: VisualFontStyle;
  photoStyle?: SinglePosterPhotoStyle;
  badgeText: string;
  headline: string;
  subcopy: string;
  ctaText: string;
  channelFallback: string;
  bgImg?: HTMLImageElement | null;
  secondaryBgImg?: HTMLImageElement | null;
  tornPosition?: TornPaperPosition;
  beforeLabel?: string;
  afterLabel?: string;
  splitDirection?: BeforeAfterSplitDirection;
  statValue?: string;
  photoFocusY?: number;
  photoCredit?: string;
  textPosition?: CarouselTextPosition;
  textAlign?: CarouselTextAlign;
  logoImg?: HTMLImageElement | null;
  reelsSafeZone?: boolean;
  bgOverlayTone?: CarouselOverlayTone;
  bgOverlayCustomColor?: string;
  bgOverlayOpacity?: number;
  bgTextTone?: VisualTextTone;
}

export function renderPosterOnCanvas(canvas: HTMLCanvasElement, options: RenderPosterOptions): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const {
    activeBrand,
    aspectRatio,
    theme,
    layoutStyle,
    fontStyle,
    photoStyle = 'standard',
    badgeText,
    headline,
    subcopy,
    ctaText,
    channelFallback,
    bgImg = null,
    secondaryBgImg = null,
    tornPosition = 'center',
    beforeLabel,
    afterLabel,
    splitDirection = 'horizontal',
    statValue,
    photoFocusY = 35,
    photoCredit,
    textPosition,
    textAlign,
    logoImg = null,
    reelsSafeZone = aspectRatio === '9:16',
    bgOverlayTone = 'dark-cinematic',
    bgOverlayCustomColor,
    bgOverlayOpacity = 65,
    bgTextTone = 'auto',
  } = options;

  // Delegate editorial photo styles to the unified editorial renderer so Single Poster & Carousel
  // share identical magazine-grade output.
  if (
    photoStyle === 'viral-hook' ||
    photoStyle === 'photo-only' ||
    photoStyle === 'headline-highlight' ||
    photoStyle === 'editorial-fade' ||
    photoStyle === 'torn-paper' ||
    photoStyle === 'before-after' ||
    photoStyle === 'social-card' ||
    photoStyle === 'big-stat' ||
    photoStyle === 'magazine-cover' ||
    photoStyle === 'polaroid-frame' ||
    photoStyle === 'callout-spotlight' ||
    photoStyle === 'glass-card' ||
    photoStyle === 'swiss-grid' ||
    photoStyle === 'cinema-letterbox'
  ) {
    renderCarouselSlideOnCanvas(canvas, {
      activeBrand,
      aspectRatio,
      theme,
      layoutStyle,
      fontStyle,
      slide: {
        id: 'single-poster',
        role: 'cover',
        kicker: (badgeText || '').trim(),
        headline: headline || activeBrand.brandName,
        body: subcopy || '',
        speakerName:
          photoStyle === 'torn-paper'
            ? (ctaText || '').trim()
            : photoStyle === 'editorial-fade'
              ? (badgeText || '').trim()
              : '',
        photoCredit: (
          photoCredit ||
          (photoStyle === 'viral-hook' ||
          photoStyle === 'photo-only' ||
          photoStyle === 'headline-highlight' ||
          photoStyle === 'before-after'
            ? ''
            : ctaText) ||
          ''
        ).trim(),
        photoLayout: photoStyle,
        tornPosition,
        beforeLabel,
        afterLabel,
        splitDirection,
        statValue,
        photoFocusY,
        textPosition,
        textAlign,
        overlayTone: bgOverlayTone,
        overlayCustomColor: bgOverlayCustomColor,
        overlayOpacity: bgOverlayOpacity,
        textTone: bgTextTone,
      },
      slideIndex: 0,
      totalSlides: 1,
      logoImg,
      slidePhotoImg: bgImg,
      secondaryPhotoImg: secondaryBgImg,
    });
    return;
  }

  const brandVisual = getBrandVisualIdentity(activeBrand);
  const { width, height } = RATIO_CONFIG[aspectRatio];
  canvas.width = width;
  canvas.height = height;

  const palette: ResolvedCardPalette =
    theme === 'brand-guideline'
      ? buildBrandGuidelinePalette(activeBrand)
      : BUILTIN_THEMES[theme];

  const hasPhoto = Boolean(bgImg);
  const isWide = aspectRatio === '16:9';
  const isTall = aspectRatio === '9:16';

  const posterScrimHex = resolveCarouselOverlayColor(
    activeBrand,
    bgOverlayTone,
    bgOverlayCustomColor
  );
  const posterOpacityPct = resolveOverlayOpacityPercent(bgOverlayOpacity);
  const photoColors = resolvePhotoOverlayTextColors({
    activeBrand,
    palette,
    scrimHex: posterScrimHex,
    textTone: bgTextTone,
  });

  const titleColor = hasPhoto ? photoColors.titleColor : palette.titleColor;
  const bodyColor = hasPhoto ? photoColors.bodyColor : palette.bodyColor;
  const posterAccentColor = hasPhoto ? photoColors.accentColor : palette.accent;
  const posterBadgeBg = hasPhoto ? photoColors.badgeBg : palette.badgeBg;
  const posterBadgeText = hasPhoto ? photoColors.badgeText : palette.badgeText;
  const posterFrameStroke = hasPhoto
    ? photoColors.useDarkText
      ? photoColors.lineColor
      : 'rgba(255,255,255,0.42)'
    : withAlpha(palette.accent, 0.55);

  const headingFont = getHeadingFontFamily(fontStyle);
  const headingWeight = getHeadingWeight(fontStyle);
  const renderedHeadline = headline || activeBrand.brandName;
  const watermarkText = (
    brandVisual.watermarkHandle ||
    activeBrand.industryNiche ||
    activeBrand.brandName
  )
    .trim()
    .slice(0, 36);

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Optional uploaded product/background photo (object-fit cover + adjustable 0–100% gradient scrim)
  if (bgImg) {
    const scale = Math.max(width / (bgImg.width || 1), height / (bgImg.height || 1));
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);

    if (posterOpacityPct > 0) {
      const strength = posterOpacityPct / 65;
      const stopAlpha = (base: number) =>
        Math.max(0, Math.min(0.97, Number((base * strength).toFixed(3))));
      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      if (isTall && reelsSafeZone) {
        // Keep top subject breathing, deepen center safe-zone band for legible Reels cover text
        scrim.addColorStop(0, withAlpha(posterScrimHex, stopAlpha(0.32)));
        scrim.addColorStop(0.24, withAlpha(posterScrimHex, stopAlpha(0.64)));
        scrim.addColorStop(0.74, withAlpha(posterScrimHex, stopAlpha(0.74)));
        scrim.addColorStop(1, withAlpha(posterScrimHex, stopAlpha(0.86)));
      } else {
        scrim.addColorStop(0, withAlpha(posterScrimHex, stopAlpha(0.42)));
        scrim.addColorStop(0.5, withAlpha(posterScrimHex, stopAlpha(0.68)));
        scrim.addColorStop(1, withAlpha(posterScrimHex, stopAlpha(0.88)));
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    }
  }

  const padX = Math.round(width * 0.085);
  const padY = Math.round(height * 0.08);
  const contentWidth = width - padX * 2;
  const badgeLabel = (badgeText || channelFallback).trim().slice(0, 28);
  const cleanCta = (ctaText || 'Pelajari Selengkapnya').trim();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Dedicated Cover Reels / TikTok 9:16 Auto-Safe-Zone Layout
  // Guarantees every element sits cleanly inside both the Reels Feed safe area AND the IG Profile 3:4 / 1:1 Grid crop
  if (isTall && reelsSafeZone) {
    const safeLeft = Math.round(width * (REELS_SAFE_ZONE_METRICS.safeBoxLeftPct / 100)); // ~86px
    const safeRightEdge = Math.round(width * (1 - REELS_SAFE_ZONE_METRICS.safeBoxRightPct / 100)); // ~902px
    const safeTop = Math.round(height * (REELS_SAFE_ZONE_METRICS.safeBoxTopPct / 100)); // ~422px
    const safeBottom = Math.round(height * (1 - REELS_SAFE_ZONE_METRICS.safeBoxBottomPct / 100)); // ~1430px
    const safeW = safeRightEdge - safeLeft; // ~816px
    const safeH = safeBottom - safeTop; // ~1008px
    const isMinimal = layoutStyle === 'minimal-frame';
    const isBoldSplit = layoutStyle === 'bold-split';

    if (!hasPhoto) {
      ctx.strokeStyle = palette.lineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width * 0.88, height * 0.14, width * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * 0.12, height * 0.88, width * 0.28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Optional decorative frame strictly wrapping the safe-zone cover card
    if (isMinimal) {
      ctx.strokeStyle = posterFrameStroke;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, safeLeft - 24, safeTop - 22, safeW + 48, safeH + 44, 24);
      ctx.stroke();
    }

    const innerPad = isMinimal ? 24 : 0;
    const textLeft = safeLeft + innerPad;
    const textW = safeW - innerPad * 2;
    const centerX = textLeft + textW / 2;

    let cursorY = safeTop + (isMinimal ? 24 : 14);

    // 1. Brand header + badge inside safe-zone top
    if (isBoldSplit) {
      const bandH = 84;
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, textLeft, cursorY, textW, bandH, 14);
      ctx.fill();

      let brandStartX = textLeft + 24;
      if (logoImg) {
        const logoH = 48;
        const { drawW } = drawContainedLogo(
          ctx,
          logoImg,
          brandStartX,
          cursorY + Math.round((bandH - logoH) / 2),
          110,
          logoH
        );
        brandStartX += drawW + 16;
      }
      ctx.fillStyle = palette.ctaText;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `800 26px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(activeBrand.brandName.slice(0, 22), brandStartX, cursorY + bandH / 2);

      if (badgeLabel) {
        ctx.textAlign = 'right';
        ctx.font = `700 18px "JetBrains Mono", monospace`;
        ctx.fillText(badgeLabel.slice(0, 18), textLeft + textW - 24, cursorY + bandH / 2);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      cursorY += bandH + 46;
    } else if (isMinimal) {
      if (logoImg) {
        const logoH = 62;
        drawContainedLogo(ctx, logoImg, centerX, cursorY, 170, logoH, true);
        cursorY += logoH + 14;
      }
      ctx.textAlign = 'center';
      ctx.font = `700 24px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = titleColor;
      ctx.fillText(activeBrand.brandName.toUpperCase(), centerX, cursorY);
      cursorY += 38;

      if (badgeLabel) {
        ctx.font = `700 19px "JetBrains Mono", monospace`;
        const bw = Math.min(textW, ctx.measureText(badgeLabel).width + 32);
        const bh = 38;
        ctx.fillStyle = posterBadgeBg;
        drawRoundedRect(ctx, centerX - bw / 2, cursorY, bw, bh, 999);
        ctx.fill();
        ctx.fillStyle = posterBadgeText;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, centerX, cursorY + bh / 2);
        ctx.textBaseline = 'top';
        cursorY += bh + 44;
      } else {
        cursorY += 30;
      }
    } else {
      // Editorial card inside safe zone
      if (logoImg) {
        const logoH = 54;
        const { drawW } = drawContainedLogo(ctx, logoImg, textLeft, cursorY, 128, logoH);
        ctx.font = `700 25px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillStyle = titleColor;
        ctx.textBaseline = 'middle';
        ctx.fillText(activeBrand.brandName.slice(0, 24), textLeft + drawW + 16, cursorY + logoH / 2);
        ctx.textBaseline = 'top';
        cursorY += logoH + 22;
      } else {
        ctx.fillStyle = posterAccentColor;
        ctx.fillRect(textLeft, cursorY, 56, 7);
        ctx.font = `700 26px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillStyle = titleColor;
        ctx.fillText(activeBrand.brandName, textLeft, cursorY + 20);
        cursorY += 64;
      }

      if (badgeLabel) {
        ctx.font = `700 20px "JetBrains Mono", monospace`;
        const bw = Math.min(textW, ctx.measureText(badgeLabel).width + 32);
        const bh = 40;
        ctx.fillStyle = posterBadgeBg;
        drawRoundedRect(ctx, textLeft, cursorY, bw, bh, 10);
        ctx.fill();
        ctx.fillStyle = posterBadgeText;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, textLeft + 16, cursorY + bh / 2);
        ctx.textBaseline = 'top';
        cursorY += bh + 38;
      } else {
        cursorY += 28;
      }
    }

    // 2. Auto-fitted Reels Cover Headline (never clips or overflows safe box)
    const headlineIndent = isBoldSplit ? 26 : 0;
    const maxHeadlineW = textW - headlineIndent;
    let hlSize = 68;
    let hlLines: string[] = [];
    while (hlSize >= 42) {
      ctx.font = `${headingWeight} ${hlSize}px ${headingFont}`;
      const candidate = wrapTextLines(ctx, renderedHeadline, maxHeadlineW, 6);
      if (candidate.length <= 4) {
        hlLines = candidate;
        break;
      }
      hlSize -= 4;
    }
    if (hlLines.length === 0) {
      ctx.font = `${headingWeight} 42px ${headingFont}`;
      hlLines = wrapTextLines(ctx, renderedHeadline, maxHeadlineW, 4);
      hlSize = 42;
    }
    const hlLineH = Math.round(hlSize * 1.18);
    const hlBlockH = Math.max(hlLineH, hlLines.length * hlLineH);

    if (isBoldSplit) {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(textLeft, cursorY + 6, 10, hlBlockH - 12);
    }

    ctx.fillStyle = titleColor;
    ctx.font = `${headingWeight} ${hlSize}px ${headingFont}`;
    ctx.textAlign = isMinimal ? 'center' : 'left';
    const hlX = isMinimal ? centerX : textLeft + headlineIndent;
    hlLines.forEach((line, idx) => {
      ctx.fillText(line, hlX, cursorY + idx * hlLineH);
    });
    cursorY += hlBlockH + 26;

    // Accent divider
    ctx.fillStyle = palette.accent;
    if (isMinimal) {
      drawRoundedRect(ctx, centerX - 44, cursorY, 88, 6, 3);
    } else {
      drawRoundedRect(ctx, textLeft, cursorY, 88, 6, 3);
    }
    ctx.fill();
    cursorY += 30;

    // 3. Reserve footer CTA + watermark inside safeBottom
    const ctaH = 68;
    const footerWatermarkH = 32;
    const ctaY = safeBottom - footerWatermarkH - 18 - ctaH;
    const maxBodyBottom = ctaY - 26;

    // 4. Auto-fitted multi-paragraph Sub-Copy inside remaining vertical room
    if (subcopy.trim() && maxBodyBottom > cursorY + 36) {
      const availH = maxBodyBottom - cursorY;
      const bodyMaxW = isMinimal ? textW * 0.94 : textW;
      let bodySize = 36;
      let bodyLH = Math.round(bodySize * 1.42);
      const posterBodyFont = '"Public Sans", system-ui, sans-serif';
      let bodyLines = wrapFormattedBodyLines(ctx, subcopy, bodyMaxW, 24, bodySize, posterBodyFont, '500');
      while (bodySize > 23 && measureMultilineHeight(bodyLines, bodyLH) > availH) {
        bodySize -= 2;
        bodyLH = Math.round(bodySize * 1.4);
        bodyLines = wrapFormattedBodyLines(ctx, subcopy, bodyMaxW, 24, bodySize, posterBodyFont, '500');
      }
      ctx.font = `500 ${bodySize}px ${posterBodyFont}`;
      ctx.fillStyle = bodyColor;
      ctx.textAlign = isMinimal ? 'center' : 'left';
      drawMultilineText(ctx, bodyLines, isMinimal ? centerX : textLeft, cursorY, bodyLH, maxBodyBottom, {
        markerColor: posterAccentColor,
        fontSize: bodySize,
        fontFamily: posterBodyFont,
      });
    }

    // 5. CTA Pill + Watermark strictly above safeBottom (never covered by Reels caption!)
    ctx.font = `700 26px "Plus Jakarta Sans", system-ui, sans-serif`;
    const ctaW = Math.min(textW, ctx.measureText(cleanCta).width + 72);
    const ctaX = isMinimal ? centerX - ctaW / 2 : textLeft;

    ctx.fillStyle = palette.ctaBg;
    drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, isMinimal ? 999 : 14);
    ctx.fill();

    ctx.fillStyle = palette.ctaText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCta, ctaX + ctaW / 2, ctaY + ctaH / 2);

    ctx.font = `500 20px "JetBrains Mono", monospace`;
    ctx.fillStyle = bodyColor;
    ctx.textAlign = isMinimal ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(watermarkText, isMinimal ? centerX : textLeft, ctaY + ctaH + 16);
    ctx.textAlign = 'left';
    return;
  }

  if (layoutStyle === 'minimal-frame') {
    const frameInset = Math.round(Math.min(width, height) * 0.055);
    ctx.strokeStyle = posterFrameStroke;
    ctx.lineWidth = 3;
    drawRoundedRect(
      ctx,
      frameInset,
      frameInset,
      width - frameInset * 2,
      height - frameInset * 2,
      18
    );
    ctx.stroke();

    const innerPadX = frameInset + Math.round(width * 0.065);
    const innerContentW = width - innerPadX * 2;
    const centerX = width / 2;

    let cursorY = frameInset + Math.round(height * 0.06);
    if (logoImg) {
      const logoBoxH = isWide ? 56 : 78;
      drawContainedLogo(ctx, logoImg, centerX, cursorY, isWide ? 180 : 220, logoBoxH, true);
      cursorY += logoBoxH + 18;
    }

    ctx.textAlign = 'center';
    ctx.font = `700 ${isWide ? 22 : 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = titleColor;
    ctx.fillText(activeBrand.brandName.toUpperCase(), centerX, cursorY);
    cursorY += isWide ? 36 : 44;

    if (badgeLabel) {
      ctx.font = `600 ${isWide ? 16 : 20}px "JetBrains Mono", monospace`;
      ctx.fillStyle = posterAccentColor;
      ctx.fillText(badgeLabel, centerX, cursorY);
    }

    const headlineSize = isWide ? 52 : isTall ? 74 : 64;
    const headlineLineHeight = Math.round(headlineSize * 1.2);
    ctx.font = `${headingWeight} ${headlineSize}px ${headingFont}`;
    ctx.fillStyle = titleColor;

    const headlineLines = wrapTextLines(ctx, renderedHeadline, innerContentW, 4);
    const headlineStartY = isTall
      ? Math.round(height * 0.34)
      : isWide
      ? Math.round(height * 0.31)
      : Math.round(height * 0.3);

    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, headlineStartY + idx * headlineLineHeight);
    });

    const dividerY =
      headlineStartY + headlineLines.length * headlineLineHeight + (isWide ? 18 : 28);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(centerX - 48, dividerY, 96, 5);

    const ctaHeight = isWide ? 56 : 74;
    const footerCtaY = height - frameInset - Math.round(height * 0.06) - ctaHeight - 42;
    const subStartY = dividerY + (isWide ? 22 : 34);
    const maxMinBodyBottom = footerCtaY - 22;
    if (subcopy.trim() && maxMinBodyBottom > subStartY + 24) {
      let bodySize = isWide ? 28 : isTall ? 40 : 36;
      let bodyLineHeight = Math.round(bodySize * 1.44);
      const posterBodyFont = '"Public Sans", system-ui, sans-serif';
      let bodyLines = wrapFormattedBodyLines(
        ctx,
        subcopy,
        innerContentW * 0.92,
        24,
        bodySize,
        posterBodyFont,
        '500'
      );
      while (bodySize > 23 && measureMultilineHeight(bodyLines, bodyLineHeight) > maxMinBodyBottom - subStartY) {
        bodySize -= 2;
        bodyLineHeight = Math.round(bodySize * 1.42);
        bodyLines = wrapFormattedBodyLines(
          ctx,
          subcopy,
          innerContentW * 0.92,
          24,
          bodySize,
          posterBodyFont,
          '500'
        );
      }
      ctx.font = `500 ${bodySize}px ${posterBodyFont}`;
      ctx.fillStyle = bodyColor;
      drawMultilineText(ctx, bodyLines, centerX, subStartY, bodyLineHeight, maxMinBodyBottom, {
        markerColor: posterAccentColor,
        fontSize: bodySize,
        fontFamily: posterBodyFont,
      });
    }
    ctx.font = `700 ${isWide ? 22 : 28}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const ctaWidth = Math.min(innerContentW, ctx.measureText(cleanCta).width + 80);

    ctx.fillStyle = palette.ctaBg;
    drawRoundedRect(ctx, centerX - ctaWidth / 2, footerCtaY, ctaWidth, ctaHeight, 999);
    ctx.fill();

    ctx.fillStyle = palette.ctaText;
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCta, centerX, footerCtaY + ctaHeight / 2);

    ctx.font = `500 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
    ctx.fillStyle = bodyColor;
    ctx.textBaseline = 'top';
    ctx.fillText(watermarkText, centerX, footerCtaY + ctaHeight + 18);
    ctx.textAlign = 'left';
  } else if (layoutStyle === 'bold-split') {
    const headerBandH = isWide ? 104 : isTall ? 156 : 132;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, width, headerBandH);

    const bandTextColor = palette.ctaText;
    let brandX = padX;
    if (logoImg) {
      const logoH = isWide ? 54 : 68;
      const { drawW } = drawContainedLogo(
        ctx,
        logoImg,
        padX,
        Math.round((headerBandH - logoH) / 2),
        140,
        logoH
      );
      brandX = padX + drawW + 20;
    }

    ctx.fillStyle = bandTextColor;
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isWide ? 26 : 32}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(activeBrand.brandName, brandX, headerBandH / 2);

    if (badgeLabel) {
      ctx.textAlign = 'right';
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      ctx.fillText(badgeLabel, width - padX, headerBandH / 2);
      ctx.textAlign = 'left';
    }

    ctx.textBaseline = 'top';
    const headlineSize = isWide ? 58 : isTall ? 82 : 70;
    const headlineLineHeight = Math.round(headlineSize * 1.15);
    ctx.font = `${headingWeight} ${headlineSize}px ${headingFont}`;
    const headlineIndent = 30;
    const headlineLines = wrapTextLines(ctx, renderedHeadline, contentWidth - headlineIndent, 4);
    const headlineStartY =
      headerBandH + (isTall ? Math.round(height * 0.16) : isWide ? 52 : 96);

    const headlineBlockH = Math.max(
      headlineLineHeight,
      headlineLines.length * headlineLineHeight
    );
    ctx.fillStyle = palette.accent;
    ctx.fillRect(padX, headlineStartY + 6, 12, headlineBlockH - 12);

    ctx.fillStyle = titleColor;
    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, padX + headlineIndent, headlineStartY + idx * headlineLineHeight);
    });

    const ctaHeight = isWide ? 64 : 84;
    const footerY = height - padY - ctaHeight;
    const subStartY = headlineStartY + headlineBlockH + (isWide ? 26 : 42);
    const maxBoldBodyBottom = footerY - (isTall ? 64 : 24);
    if (subcopy.trim() && maxBoldBodyBottom > subStartY + 24) {
      let bodySize = isWide ? 30 : isTall ? 42 : 38;
      let bodyLineHeight = Math.round(bodySize * 1.42);
      const posterBodyFont = '"Public Sans", system-ui, sans-serif';
      let bodyLines = wrapFormattedBodyLines(ctx, subcopy, contentWidth, 24, bodySize, posterBodyFont, '500');
      while (bodySize > 23 && measureMultilineHeight(bodyLines, bodyLineHeight) > maxBoldBodyBottom - subStartY) {
        bodySize -= 2;
        bodyLineHeight = Math.round(bodySize * 1.4);
        bodyLines = wrapFormattedBodyLines(ctx, subcopy, contentWidth, 24, bodySize, posterBodyFont, '500');
      }
      ctx.font = `500 ${bodySize}px ${posterBodyFont}`;
      ctx.fillStyle = bodyColor;
      drawMultilineText(ctx, bodyLines, padX, subStartY, bodyLineHeight, maxBoldBodyBottom, {
        markerColor: posterAccentColor,
        fontSize: bodySize,
        fontFamily: posterBodyFont,
      });
    }
    ctx.font = `800 ${isWide ? 24 : 30}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const ctaWidth = Math.min(contentWidth, ctx.measureText(cleanCta).width + 82);

    ctx.fillStyle = palette.ctaBg;
    drawRoundedRect(ctx, padX, footerY, ctaWidth, ctaHeight, 10);
    ctx.fill();

    ctx.fillStyle = palette.ctaText;
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCta, padX + 41, footerY + ctaHeight / 2);

    if (!isTall) {
      ctx.font = `600 22px "JetBrains Mono", monospace`;
      ctx.fillStyle = bodyColor;
      ctx.textAlign = 'right';
      ctx.fillText(watermarkText, width - padX, footerY + ctaHeight / 2);
      ctx.textAlign = 'left';
    } else {
      ctx.font = `600 24px "JetBrains Mono", monospace`;
      ctx.fillStyle = bodyColor;
      ctx.textBaseline = 'top';
      ctx.fillText(watermarkText, padX, footerY - 46);
    }
  } else {
    // Editorial Card
    if (!hasPhoto) {
      ctx.strokeStyle = palette.lineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width * 0.92, height * 0.14, Math.min(width, height) * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(width * 0.08, height * 0.88, Math.min(width, height) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (logoImg) {
      const logoH = isWide ? 54 : 68;
      const { drawW } = drawContainedLogo(ctx, logoImg, padX, padY, 150, logoH);
      ctx.font = `700 ${isWide ? 24 : 28}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = titleColor;
      ctx.textBaseline = 'middle';
      ctx.fillText(activeBrand.brandName, padX + drawW + 18, padY + logoH / 2);
      ctx.textBaseline = 'top';
    } else {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(padX, padY, 64, 8);
      ctx.font = `700 ${isWide ? 24 : 28}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = titleColor;
      ctx.fillText(activeBrand.brandName, padX, padY + 26);
    }

    if (badgeLabel) {
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      const bw = ctx.measureText(badgeLabel).width + 34;
      const bh = isWide ? 38 : 44;
      const bx = width - padX - bw;
      const by = padY + 12;
      ctx.fillStyle = posterBadgeBg;
      drawRoundedRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.fillStyle = posterBadgeText;
      ctx.fillText(badgeLabel, bx + 17, by + (isWide ? 9 : 11));
    }

    const headlineSize = isWide ? 56 : isTall ? 78 : 68;
    const headlineLineHeight = Math.round(headlineSize * 1.18);
    ctx.font = `${headingWeight} ${headlineSize}px ${headingFont}`;
    ctx.fillStyle = titleColor;

    const headlineLines = wrapTextLines(ctx, renderedHeadline, contentWidth, 4);
    const headlineStartY = isTall
      ? Math.round(height * 0.34)
      : isWide
      ? Math.round(height * 0.27)
      : Math.round(height * 0.28);

    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, padX, headlineStartY + idx * headlineLineHeight);
    });

    const ctaHeight = isWide ? 62 : 78;
    const footerY = height - padY - ctaHeight;
    const subStartY =
      headlineStartY + headlineLines.length * headlineLineHeight + (isWide ? 24 : 38);
    const maxCardBodyBottom = footerY - (isTall ? 64 : 24);
    if (subcopy.trim() && maxCardBodyBottom > subStartY + 24) {
      let bodySize = isWide ? 30 : isTall ? 42 : 38;
      let bodyLineHeight = Math.round(bodySize * 1.42);
      const posterBodyFont = '"Public Sans", system-ui, sans-serif';
      let bodyLines = wrapFormattedBodyLines(ctx, subcopy, contentWidth, 24, bodySize, posterBodyFont, '500');
      while (bodySize > 23 && measureMultilineHeight(bodyLines, bodyLineHeight) > maxCardBodyBottom - subStartY) {
        bodySize -= 2;
        bodyLineHeight = Math.round(bodySize * 1.4);
        bodyLines = wrapFormattedBodyLines(ctx, subcopy, contentWidth, 24, bodySize, posterBodyFont, '500');
      }
      ctx.font = `500 ${bodySize}px ${posterBodyFont}`;
      ctx.fillStyle = bodyColor;
      drawMultilineText(ctx, bodyLines, padX, subStartY, bodyLineHeight, maxCardBodyBottom, {
        markerColor: posterAccentColor,
        fontSize: bodySize,
        fontFamily: posterBodyFont,
      });
    }
    ctx.font = `700 ${isWide ? 24 : 30}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const ctaWidth = Math.min(contentWidth, ctx.measureText(cleanCta).width + 72);

    ctx.fillStyle = palette.ctaBg;
    drawRoundedRect(ctx, padX, footerY, ctaWidth, ctaHeight, 14);
    ctx.fill();

    ctx.fillStyle = palette.ctaText;
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCta, padX + 36, footerY + ctaHeight / 2);

    if (!isTall) {
      ctx.font = `500 21px "JetBrains Mono", monospace`;
      ctx.fillStyle = bodyColor;
      ctx.textAlign = 'right';
      ctx.fillText(watermarkText, width - padX, footerY + ctaHeight / 2);
      ctx.textAlign = 'left';
    } else {
      ctx.font = `500 24px "JetBrains Mono", monospace`;
      ctx.fillStyle = bodyColor;
      ctx.textBaseline = 'top';
      ctx.fillText(watermarkText, padX, footerY - 46);
    }
  }
}

const logoImageCache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadLogoImageCached(logoDataUrl?: string): Promise<HTMLImageElement | null> {
  if (!logoDataUrl) return Promise.resolve(null);
  const existing = logoImageCache.get(logoDataUrl);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = logoDataUrl;
  });
  logoImageCache.set(logoDataUrl, promise);
  return promise;
}

export async function generateAndUploadAutoPoster(
  item: ContentQueueItem,
  brand: BrandBrain,
  options?: { aspectRatioOverride?: ImageAspectRatio }
): Promise<{ imageUrl: string; aspectRatio: ImageAspectRatio }> {
  const brandVisual = getBrandVisualIdentity(brand);
  const aspectRatio =
    options?.aspectRatioOverride ||
    item.imageAspectRatio ||
    suggestRatioForChannel(item.channel, item.contentType);
  const copy = extractCreativeCopy(item, brand);
  const [, logoImg] = await Promise.all([
    ensurePosterFontsLoaded().then(async () => {
      const spec = getVisualFontOption(brandVisual.fontStyle).canvasLoadSpec;
      if (typeof document !== 'undefined' && document.fonts?.load) {
        await document.fonts.load(spec).catch(() => {});
      }
    }),
    loadLogoImageCached(brandVisual.logoDataUrl),
  ]);

  const canvas = document.createElement('canvas');
  renderPosterOnCanvas(canvas, {
    activeBrand: brand,
    aspectRatio,
    theme: 'brand-guideline',
    layoutStyle: brandVisual.layoutStyle,
    fontStyle: brandVisual.fontStyle,
    badgeText: item.channel.toUpperCase(),
    headline: copy.headline,
    subcopy: copy.subcopy,
    ctaText: copy.cta,
    channelFallback: item.channel,
    logoImg,
  });

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const res = await uploadQueueVisualMedia({ dataUrl, aspectRatio });
  return {
    imageUrl: res.data.imageUrl,
    aspectRatio,
  };
}

const DANGLING_END_WORDS = new Set([
  'yang',
  'dan',
  'atau',
  'di',
  'ke',
  'dari',
  'untuk',
  'buat',
  'sebagai',
  'karena',
  'dengan',
  'agar',
  'biar',
  'supaya',
  'sesama',
  'jadi',
  'jadilah',
  'pada',
  'oleh',
  'bahwa',
  'saat',
  'ketika',
  'adalah',
  'ialah',
  'yaitu',
  'yakni',
  'serta',
  'namun',
  'tetapi',
  'tapi',
  'mulai',
  'and',
  'or',
  'to',
  'for',
  'with',
  'as',
  'in',
  'on',
  'of',
  'the',
  'a',
  'an',
  'because',
  'that',
]);

function stripDanglingTailWords(text: string): string {
  const words = text.replace(/[,;:\-–—]+$/, '').trim().split(/\s+/);
  while (words.length > 3) {
    const last = words[words.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (DANGLING_END_WORDS.has(last)) {
      words.pop();
    } else {
      break;
    }
  }
  return words.join(' ').replace(/[,;:\-–—]+$/, '').trim();
}

function trimAtWordBoundary(raw: string, maxChars: number): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  const candidate = lastSpace > Math.floor(maxChars * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return stripDanglingTailWords(candidate);
}

function normalizeSlideCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalizeFirstChar(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function trimHeadlineClean(raw: string, maxChars: number): string {
  const clean = raw.replace(/\s+/g, ' ').trim().replace(/[.]+$/, '').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;

  // Prefer keeping the first complete sentence if it fits
  const sentences = splitIntoSentences(raw);
  if (sentences.length > 1 && sentences[0].length <= maxChars + 18) {
    return sentences[0].replace(/[.]+$/, '').trim();
  }

  // Prefer breaking at a clean semantic clause delimiter (colon / dash / semicolon / comma)
  const clauseMatch = /^(.{18,}?)(?::\s+|\s+[—–-]\s+|;\s+|,\s+)/.exec(clean);
  if (clauseMatch && clauseMatch[1].length <= maxChars) {
    return stripDanglingTailWords(clauseMatch[1]);
  }

  // Allow slightly longer complete thought (up to +18 chars) rather than chopping the last 1-2 words
  if (clean.length <= maxChars + 18) {
    return clean;
  }

  return trimAtWordBoundary(clean, maxChars);
}

function trimAtSentenceOrClause(raw: string, maxChars: number): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;

  // Prefer keeping 1-2 COMPLETE sentences rather than ever chopping mid-sentence
  const sentences = splitIntoSentences(clean);
  if (sentences.length >= 1) {
    // If the very first complete sentence is only moderately above maxChars (up to +75 chars),
    // keep the ENTIRE complete sentence intact so it never ends mid-phrase like "memaksa satu."
    if (sentences[0].length <= maxChars + 75) {
      let acc = sentences[0];
      for (let i = 1; i < sentences.length; i += 1) {
        const next = `${acc} ${sentences[i]}`;
        if (next.length <= maxChars + 15) {
          acc = next;
        } else {
          break;
        }
      }
      return acc;
    }
  }

  // Extremely long run-on sentence without periods: split cleanly at a natural clause boundary
  const softCeiling = maxChars + 40;
  const windowText = clean.slice(0, softCeiling);
  const clausePatterns = [
    /\s+[—–]\s+/g,
    /;\s+/g,
    /,\s+(?:namun|tapi|tetapi|padahal|sehingga|karena|bukan|meski|walau|sedangkan|sementara)\b/gi,
  ];
  for (const pat of clausePatterns) {
    let lastGoodIdx = -1;
    let m: RegExpExecArray | null;
    while ((m = pat.exec(windowText)) !== null) {
      if (m.index >= Math.floor(maxChars * 0.45)) {
        lastGoodIdx = m.index;
      }
    }
    if (lastGoodIdx > 0) {
      const candidate = stripDanglingTailWords(windowText.slice(0, lastGoodIdx));
      if (candidate.length >= 28) {
        return /[.!?]$/.test(candidate) ? candidate : `${candidate}.`;
      }
    }
  }

  // Final fallback: word boundary without dangling conjunctions
  const trimmed = trimAtWordBoundary(clean, softCeiling - 1);
  if (!trimmed) return clean.slice(0, softCeiling).trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function dedupeSlideHeadlineAndBody(
  headline: string,
  body: string
): { headline: string; body: string } {
  const cleanH = headline.trim();
  const cleanB = body.trim();
  if (!cleanH || !cleanB) return { headline: cleanH, body: cleanB };

  const normH = normalizeSlideCompare(cleanH);
  const normB = normalizeSlideCompare(cleanB);
  if (!normH || !normB) return { headline: cleanH, body: cleanB };

  // 1. Exact or near-identical match
  if (normB === normH) {
    return { headline: cleanH, body: '' };
  }

  // 2. Body starts with the exact same opening words as headline -> strip duplicated prefix cleanly
  const hWords = normH.split(' ').filter(Boolean);
  if (hWords.length >= 3 && normB.startsWith(normH)) {
    const rawBodyWords = cleanB.split(/\s+/).filter(Boolean);
    const remainder = rawBodyWords
      .slice(hWords.length)
      .join(' ')
      .replace(/^[:\-–—,.;!?]+\s*/, '')
      .trim();
    if (remainder.length >= 24) {
      return { headline: cleanH, body: capitalizeFirstChar(remainder) };
    }
    return { headline: cleanH, body: '' };
  }

  // 3. First sentence of body repeats >= 70% of the headline's words -> drop that redundant sentence
  const bodySentences = splitIntoSentences(cleanB);
  if (bodySentences.length >= 1) {
    const firstSentWords = normalizeSlideCompare(bodySentences[0])
      .split(' ')
      .filter((w) => w.length >= 3);
    const hKeyWords = new Set(hWords.filter((w) => w.length >= 3));
    if (hKeyWords.size >= 3 && firstSentWords.length >= 3) {
      let overlap = 0;
      for (const w of firstSentWords) {
        if (hKeyWords.has(w)) overlap += 1;
      }
      const ratio = overlap / Math.min(hKeyWords.size, firstSentWords.length);
      if (ratio >= 0.72) {
        const rest = bodySentences.slice(1).join(' ').trim();
        return { headline: cleanH, body: rest };
      }
    }
  }

  return { headline: cleanH, body: cleanB };
}

function splitChunkIntoHeadlineAndBody(
  chunk: string,
  slideNumber: number
): { headline: string; body: string } {
  const clean = chunk.replace(/\s+/g, ' ').trim();
  if (!clean) return { headline: `Poin Utama #${slideNumber}`, body: '' };

  // 1. Explicit Title : Explanation or Title — Explanation split
  const delimMatch = /^(.{8,84}?)(?::\s+|\s+[—–]\s+)(.{20,})$/.exec(clean);
  if (delimMatch) {
    const left = delimMatch[1].replace(/[.]+$/, '').trim();
    const right = capitalizeFirstChar(delimMatch[2]);
    if (left.split(/\s+/).length >= 2) {
      return dedupeSlideHeadlineAndBody(
        trimHeadlineClean(left, 88),
        trimAtSentenceOrClause(right, 185)
      );
    }
  }

  // 2. Multiple complete sentences -> Sentence 1 as headline, remaining sentences as body (ZERO overlap)
  const sentences = splitIntoSentences(clean);
  if (sentences.length >= 2) {
    const first = sentences[0].replace(/[.]+$/, '').trim();
    const rest = sentences.slice(1).join(' ').trim();
    if (first.length <= 115) {
      return dedupeSlideHeadlineAndBody(first, trimAtSentenceOrClause(rest, 185));
    }
    // If sentence 1 is very long, check if sentence 1 itself has a clean colon/dash split
    const innerDelim = /^(.{12,84}?)(?::\s+|\s+[—–]\s+|;\s+)(.+)$/.exec(first);
    if (innerDelim) {
      const combinedBody = `${capitalizeFirstChar(innerDelim[2])}. ${rest}`.replace(/\.\./g, '.');
      return dedupeSlideHeadlineAndBody(
        trimHeadlineClean(innerDelim[1], 88),
        trimAtSentenceOrClause(combinedBody, 185)
      );
    }
    // Otherwise keep sentence 1 cleanly as headline (auto-fitted on canvas) and rest as body
    return dedupeSlideHeadlineAndBody(
      trimHeadlineClean(first, 110),
      trimAtSentenceOrClause(rest, 185)
    );
  }

  // 3. Single sentence: check for a genuine two-part contrast / cause-effect split (NO duplicated words!)
  const contrastRegex =
    /^(.{20,92}?)(?:,\s+(namun|tapi|tetapi|padahal|sehingga|karena|bukan|melainkan|akibatnya|hasilnya)\b|;\s+)(.{20,})$/i;
  const contrastMatch = contrastRegex.exec(clean);
  if (contrastMatch) {
    const left = stripDanglingTailWords(contrastMatch[1]).replace(/[.]+$/, '').trim();
    const conj = contrastMatch[2] ? `${contrastMatch[2]} ` : '';
    const right = capitalizeFirstChar(`${conj}${contrastMatch[3].trim()}`);
    if (left.length >= 18 && right.length >= 22) {
      return dedupeSlideHeadlineAndBody(left, trimAtSentenceOrClause(right, 185));
    }
  }

  // 4. Single complete sentence without contrast split:
  // NEVER chop first 7 words and repeat the whole sentence in body!
  // If it fits as a clean bold statement slide (<= 125 chars), keep the ENTIRE sentence intact as headline with empty body.
  if (clean.length <= 125) {
    return {
      headline: clean.replace(/[.]+$/, '').trim(),
      body: '',
    };
  }

  // If it's a very long single sentence (> 125 chars), put the COMPLETE uncut sentence in body with a clean non-redundant title
  return {
    headline: `Poin Utama #${slideNumber}`,
    body: trimAtSentenceOrClause(clean, 210),
  };
}

function cleanSlideSentence(raw: string): string {
  return raw
    .replace(
      /\[(?:HOOK|BODY|CTA|INTRO|OUTRO|OPENING|CLOSING|SLIDE\s*\d+|POIN\s*\d+|PART\s*\d+|SCENE\s*\d+|VISUAL(?:\s+CUE)?|B-ROLL|TEKS\s+LAYAR|AUDIO|SFX|SHOT|CUT\s+TO|CAMERA|CAPTION|HASHTAGS?)[^\]]*\]\s*[:\-–]?\s*/gi,
      ''
    )
    .replace(
      /^(?:SLIDE\s*\d+|POIN\s*\d+|HOOK|BODY|CTA|VISUAL DIRECTION|HASHTAGS|HEADLINE|PRIMARY TEXT|SUBJECT|PREVIEW|ANGLE HOOK|OPENING 3 DETIK|SCRIPT LENGKAP[^:]*|CTA PENUTUP)\s*[:\-–]\s*/i,
      ''
    )
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/#\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSlideMultiline(raw: string): string {
  if (!raw) return '';
  const normalized = raw.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const cleaned: string[] = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (cleaned.length > 0 && cleaned[cleaned.length - 1] !== '') {
        cleaned.push('');
      }
      continue;
    }
    const c = line
      .replace(
        /\[(?:HOOK|BODY|CTA|INTRO|OUTRO|OPENING|CLOSING|SLIDE\s*\d+|POIN\s*\d+|PART\s*\d+|SCENE\s*\d+|VISUAL(?:\s+CUE)?|B-ROLL|TEKS\s+LAYAR|AUDIO|SFX|SHOT|CUT\s+TO|CAMERA|CAPTION|HASHTAGS?)[^\]]*\]\s*[:\-–]?\s*/gi,
        ''
      )
      .replace(
        /^(?:SLIDE\s*\d+|POIN\s*\d+|HOOK|BODY|CTA|VISUAL DIRECTION|HASHTAGS|HEADLINE|PRIMARY TEXT|SUBJECT|PREVIEW|ANGLE HOOK|OPENING 3 DETIK|SCRIPT LENGKAP[^:]*|CTA PENUTUP)\s*[:\-–]\s*/i,
        ''
      )
      .replace(/^#{1,6}\s+/, '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/#\S+/g, '')
      .replace(/\s+->\s+/g, ' → ')
      .replace(/[ \t]+/g, ' ')
      .trim();
    if (c) cleaned.push(c);
  }
  while (cleaned.length > 0 && cleaned[cleaned.length - 1] === '') {
    cleaned.pop();
  }
  return cleaned.join('\n');
}

interface StructuredSlideBeat {
  heading?: string;
  body: string;
}

function isStandaloneHeadingLine(rawLine: string, cleanedLine: string): boolean {
  if (!cleanedLine || cleanedLine.length < 6 || cleanedLine.length > 92) return false;
  const trimmed = rawLine.trim();
  const isMarkdownHeader = /^#{1,6}\s+/.test(trimmed);
  const isAllBold = /^\*\*[^*]+\*\*[:\-–]?$/.test(trimmed);
  const isExplicitSlideLabel =
    /^(?:\[(?:SLIDE|POIN)\s*\d+[^\]]*\]|(?:SLIDE|POIN)\s*\d+\s*[:\-–]|\d+[.)]\s+\*\*[^*]+\*\*)/i.test(
      trimmed
    );
  if (isMarkdownHeader || isAllBold || isExplicitSlideLabel) return true;
  // Short title line without terminal sentence punctuation (except ?) followed by explanation
  if (cleanedLine.length <= 72 && !/[.!]$/.test(cleanedLine) && cleanedLine.split(/\s+/).length <= 10) {
    return true;
  }
  return false;
}

export function buildCarouselSlidesFromItem(
  item: ContentQueueItem,
  brand: BrandBrain,
  targetSlideCount = 5
): CarouselSlideDraft[] {
  const safeCount = Math.max(3, Math.min(8, Math.round(targetSlideCount)));
  const contentCount = safeCount - 2;
  const copy = extractCreativeCopy(item, brand);

  // Extract meaningful narrative blocks from item.body while preserving natural Heading + Body pairs
  const rawBody = (item.body || '')
    .replace(/\r\n/g, '\n')
    .split(/\n*(?:VISUAL DIRECTION|HASHTAGS|TARGETING|KEYWORDS)\s*:/i)[0]
    .trim();

  const rawLines = rawBody
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 6);

  const headlineNorm = normalizeSlideCompare(copy.headline);
  const ctaNorm = normalizeSlideCompare(copy.cta);

  const structuredBeats: StructuredSlideBeat[] = [];
  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const rawLine = rawLines[idx];
    const cleaned = cleanSlideSentence(rawLine);
    if (cleaned.length < 10) continue;
    const norm = normalizeSlideCompare(cleaned);
    if (norm === headlineNorm || norm === ctaNorm) continue;

    // Pair a standalone heading line with the narrative paragraph immediately following it
    if (idx + 1 < rawLines.length && isStandaloneHeadingLine(rawLine, cleaned)) {
      const nextRaw = rawLines[idx + 1];
      const nextClean = cleanSlideSentence(nextRaw);
      const nextNorm = normalizeSlideCompare(nextClean);
      if (
        nextClean.length >= 20 &&
        nextNorm !== headlineNorm &&
        nextNorm !== ctaNorm &&
        !isStandaloneHeadingLine(nextRaw, nextClean)
      ) {
        structuredBeats.push({ heading: cleaned, body: nextClean });
        idx += 1;
        continue;
      }
    }

    if (cleaned.length < 16) continue;

    // Split overly dense multi-sentence paragraphs into crisp 2-sentence beats (keeping pairs intact!)
    const sentences = splitIntoSentences(cleaned);
    if (cleaned.length > 240 && sentences.length >= 3) {
      for (let s = 0; s < sentences.length; s += 2) {
        const pair = sentences.slice(s, s + 2).join(' ').trim();
        if (pair.length >= 16) {
          structuredBeats.push({ body: pair });
        }
      }
      continue;
    }

    structuredBeats.push({ body: cleaned });
  }

  const fallbackPoints = [
    copy.subcopy || brand.usp || 'Insight praktis yang langsung bisa diterapkan di proyek Anda.',
    brand.targetAudience?.corePainPoints?.[0] ||
      'Kesalahan paling umum yang sering terjadi di lapangan dan cara menghindarinya.',
    brand.targetAudience?.corePainPoints?.[1] ||
      'Langkah konkret yang membuat eksekusi lebih rapi, cepat, dan terukur.',
    brand.usp || 'Fokus pada kualitas detail yang benar-benar dirasakan audiens.',
    brand.toneOfVoice?.doUse?.[0] ||
      'Konsistensi kecil setiap minggu selalu menang dari ide besar yang tidak dieksekusi.',
    'Simpan catatan ini agar mudah dibuka kembali saat mulai produksi.',
  ];

  const cleanCoverHeadline = trimHeadlineClean(cleanSlideSentence(copy.headline), 92);
  const cleanCoverSub = cleanSlideSentence(
    copy.subcopy || `Ringkasan praktis dari ${brand.brandName}`
  );
  const rawCoverPair = dedupeSlideHeadlineAndBody(
    cleanCoverHeadline,
    trimAtSentenceOrClause(cleanCoverSub, 185)
  );
  const coverBodyNormalized = rawCoverPair.body;
  const coverBodyNorm = normalizeSlideCompare(coverBodyNormalized);
  const coverBodyKey = coverBodyNorm.slice(0, 44);

  const dedupedBeats = structuredBeats.filter((beat) => {
    const combinedNorm = normalizeSlideCompare(`${beat.heading || ''} ${beat.body}`);
    if (coverBodyKey.length >= 24 && combinedNorm.startsWith(coverBodyKey)) return false;
    if (coverBodyNorm && combinedNorm === coverBodyNorm) return false;
    return true;
  });

  const pool: StructuredSlideBeat[] =
    dedupedBeats.length > 0
      ? dedupedBeats
      : structuredBeats.length > 0
        ? structuredBeats
        : fallbackPoints.map((text) => ({ body: text }));

  const slides: CarouselSlideDraft[] = [
    {
      id: 'slide-cover',
      role: 'cover',
      kicker: item.channel.toUpperCase(),
      headline: rawCoverPair.headline || brand.brandName,
      body: coverBodyNormalized,
    },
  ];

  // Distribute beats evenly across contentCount slides without duplicating headline into body
  for (let i = 0; i < contentCount; i++) {
    let slideHeadline = '';
    let slideBody = '';

    if (pool.length >= contentCount) {
      const start = Math.floor((i * pool.length) / contentCount);
      const end = Math.max(start + 1, Math.floor(((i + 1) * pool.length) / contentCount));
      const slice = pool.slice(start, end);
      if (slice[0]?.heading) {
        slideHeadline = trimHeadlineClean(slice[0].heading, 88);
        const combinedBody = slice
          .map((b, bIdx) => (bIdx === 0 ? b.body : b.heading ? `${b.heading}. ${b.body}` : b.body))
          .join(' ');
        const cleanedPair = dedupeSlideHeadlineAndBody(
          slideHeadline,
          trimAtSentenceOrClause(combinedBody, 195)
        );
        slideHeadline = cleanedPair.headline;
        slideBody = cleanedPair.body;
      } else {
        const joinedChunk = slice
          .map((b) => (b.heading ? `${b.heading}: ${b.body}` : b.body))
          .join(' ');
        const splitPair = splitChunkIntoHeadlineAndBody(joinedChunk, i + 1);
        slideHeadline = splitPair.headline;
        slideBody = splitPair.body;
      }
    } else {
      const beat = pool[i] ?? { body: fallbackPoints[i % fallbackPoints.length] };
      if (beat.heading) {
        const cleanedPair = dedupeSlideHeadlineAndBody(
          trimHeadlineClean(beat.heading, 88),
          trimAtSentenceOrClause(beat.body, 195)
        );
        slideHeadline = cleanedPair.headline;
        slideBody = cleanedPair.body;
      } else {
        const splitPair = splitChunkIntoHeadlineAndBody(beat.body, i + 1);
        slideHeadline = splitPair.headline;
        slideBody = splitPair.body;
      }
    }

    slides.push({
      id: `slide-content-${i + 1}`,
      role: 'content',
      kicker: `POIN 0${i + 1}`,
      headline: slideHeadline || `Poin Utama #${i + 1}`,
      body: slideBody,
    });
  }

  const cleanCtaHeadline = trimHeadlineClean(
    cleanSlideSentence(copy.cta || 'Simpan Postingan Ini Sekarang'),
    82
  );
  const personalSignOff = brand.personalProfile?.signatureSignOff?.trim();
  const defaultClosingBody =
    'Simpan catatan ini sebagai referensi lapangan, atau bagikan ke rekan yang sedang membutuhkannya.';
  const closingBody =
    personalSignOff && normalizeSlideCompare(personalSignOff) !== normalizeSlideCompare(cleanCtaHeadline)
      ? personalSignOff
      : defaultClosingBody;
  const ctaPair = dedupeSlideHeadlineAndBody(
    cleanCtaHeadline || 'Simpan Postingan Ini Sekarang',
    trimAtSentenceOrClause(cleanSlideSentence(closingBody), 175)
  );

  slides.push({
    id: 'slide-cta',
    role: 'cta',
    kicker: 'SIMPAN & DISKUSI',
    headline: ctaPair.headline,
    body: ctaPair.body,
  });

  return slides;
}

export function buildIgStorySlidesFromItem(
  item: ContentQueueItem,
  brand: BrandBrain,
  existingPhotos?: Array<{ photoDataUrl?: string; secondaryPhotoDataUrl?: string }>
): CarouselSlideDraft[] {
  const copy = extractCreativeCopy(item, brand);
  const rawBody = (item.body || '')
    .replace(/\r\n/g, '\n')
    .split(/\n*(?:VISUAL DIRECTION|HASHTAGS|TARGETING|KEYWORDS)\s*:/i)[0]
    .trim();

  // Check if the item body already contains explicit FRAME 1..4 sections from Campaign Studio
  const frameMatches = Array.from(
    rawBody.matchAll(/(?:^|\n)\s*(?:\*{0,2})?(?:FRAME|STORY|SLIDE)\s*(\d+)[^\n:]*[:\-—]?\s*([\s\S]*?)(?=(?:\n\s*(?:\*{0,2})?(?:FRAME|STORY|SLIDE)\s*\d+)|$)/gi)
  );

  const extractStickerHint = (text: string): { cleanText: string; stickerHint: string } => {
    const match = text.match(/\[(?:STIKER\s*IG|STICKER)\s*:\s*([^\]]+)\]/i);
    if (!match) return { cleanText: text.trim(), stickerHint: '' };
    return {
      cleanText: text.replace(match[0], '').replace(/\s{2,}/g, ' ').trim(),
      stickerHint: match[1].trim().slice(0, 140),
    };
  };

  const combinedText = `${item.title} ${rawBody}`.toLowerCase();
  const isComparisonTheme =
    /\b(vs|versus|dulu\s+vs\s+sekarang|before|after|banding|perbandingan)\b/i.test(combinedText);

  const baseSlides = buildCarouselSlidesFromItem(item, brand, 4);

  const defaultTemplates: Array<{
    role: 'cover' | 'content' | 'cta';
    kicker: string;
    layout: CarouselPhotoLayout;
    stickerHint: string;
    beforeLabel?: string;
    afterLabel?: string;
  }> = [
    {
      role: 'cover',
      kicker: 'STORY 01 · HOOK',
      layout: 'story-fact-quote',
      stickerHint: 'Opsional: Stiker Lokasi / Emoji Slider di bagian bawah',
    },
    {
      role: 'content',
      kicker: 'POLLING CEPAT',
      layout: 'story-poll-quiz',
      stickerHint: 'Stiker Poll / Quiz: Pernah tahu fakta ini? (Sudah / Baru tahu!)',
    },
    isComparisonTheme
      ? {
          role: 'content',
          kicker: 'PILIHANMU?',
          layout: 'story-versus',
          stickerHint: 'Stiker Poll A vs B tepat di garis pemisah tengah',
          beforeLabel: 'DULU / OPSI A',
          afterLabel: 'SEKARANG / OPSI B',
        }
      : {
          role: 'content',
          kicker: 'TANYA JAWAB',
          layout: 'story-qa',
          stickerHint: 'Stiker Question Box: Tulis pendapat atau pengalamanmu di sini',
        },
    {
      role: 'cta',
      kicker: 'BACA SELENGKAPNYA',
      layout: 'story-teaser-link',
      stickerHint: `Stiker Link: Buka halaman / artikel lengkap ${brand.brandName}`,
    },
  ];

  return defaultTemplates.map((tpl, idx) => {
    const existing = existingPhotos?.[idx];
    const parsedFrame = frameMatches[idx]?.[2] ?? '';
    const fallbackSlide = baseSlides[idx] ?? baseSlides[baseSlides.length - 1];

    let frameHeadline = fallbackSlide?.headline || copy.headline || brand.brandName;
    let frameBody = fallbackSlide?.body || '';
    let stickerHint = tpl.stickerHint;

    if (parsedFrame.trim().length >= 8) {
      const { cleanText, stickerHint: extractedHint } = extractStickerHint(parsedFrame);
      if (extractedHint) stickerHint = extractedHint;
      const lines = cleanText
        .split(/\n+/)
        .map((l) => cleanSlideSentence(l))
        .filter((l) => l.length >= 4);
      if (lines.length >= 2) {
        frameHeadline = trimHeadlineClean(lines[0], 68);
        frameBody = trimAtSentenceOrClause(lines.slice(1).join(' '), 115);
      } else if (lines.length === 1) {
        const pair = splitChunkIntoHeadlineAndBody(lines[0], idx + 1);
        frameHeadline = trimHeadlineClean(pair.headline, 68);
        frameBody = trimAtSentenceOrClause(pair.body, 110);
      }
    } else {
      frameHeadline = trimHeadlineClean(frameHeadline, 66);
      frameBody = trimAtSentenceOrClause(frameBody, 105);
    }

    // Ensure Frame 2 reads like a crisp interactive prompt if it wasn't already framed as a question
    if (idx === 1 && !parsedFrame.trim() && !frameHeadline.includes('?')) {
      frameBody = trimAtSentenceOrClause(
        frameBody || 'Pilih jawabanmu di stiker bawah — nanti kita bahas bareng di slide berikutnya.',
        95
      );
    }

    return {
      id: `story-frame-${idx + 1}`,
      role: tpl.role,
      kicker: tpl.kicker,
      headline: frameHeadline,
      body: frameBody,
      photoLayout: tpl.layout,
      storyStickerHint: stickerHint,
      beforeLabel: tpl.beforeLabel,
      afterLabel: tpl.afterLabel,
      photoDataUrl: existing?.photoDataUrl,
      secondaryPhotoDataUrl: existing?.secondaryPhotoDataUrl,
      photoFocusY: 42,
      overlayOpacity: 55,
    };
  });
}

export interface RenderCarouselSlideOptions {
  activeBrand: BrandBrain;
  aspectRatio: ImageAspectRatio;
  theme: VisualCardTheme;
  layoutStyle: VisualLayoutStyle;
  fontStyle: VisualFontStyle;
  slide: CarouselSlideDraft;
  slideIndex: number;
  totalSlides: number;
  logoImg?: HTMLImageElement | null;
  slidePhotoImg?: HTMLImageElement | null;
  secondaryPhotoImg?: HTMLImageElement | null;
}

const genericImageCache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadImageElementCached(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const existing = genericImageCache.get(src);
  if (existing) return existing;

  if (genericImageCache.size > 40) {
    const oldestKey = genericImageCache.keys().next().value;
    if (oldestKey) genericImageCache.delete(oldestKey);
  }

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      genericImageCache.delete(src);
      resolve(null);
    };
    img.src = src;
  });
  genericImageCache.set(src, promise);
  return promise;
}

function drawCoverImageInBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  focusY = 35
): void {
  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / imgW, h / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = x + (w - drawW) / 2;
  const clampedFocus = Math.max(0, Math.min(100, focusY)) / 100;
  const offsetY = y + (h - drawH) * clampedFocus;

  ctx.save();
  if (radius > 0) {
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

interface RichWordToken {
  text: string;
  style: 'normal' | 'bold' | 'accent-italic' | 'bold-italic' | 'newline' | 'parabreak';
  underline?: boolean;
}

function preserveRichSlideText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(
      /\[(?:HOOK|BODY|CTA|INTRO|OUTRO|OPENING|CLOSING|SLIDE\s*\d+|POIN\s*\d+|PART\s*\d+|SCENE\s*\d+|VISUAL(?:\s+CUE)?|B-ROLL|TEKS\s+LAYAR|AUDIO|SFX|SHOT|CUT\s+TO|CAMERA|CAPTION|HASHTAGS?)[^\]]*\]\s*[:\-–]?\s*/gi,
      ''
    )
    .replace(/^#{1,6}\s+/gm, '')
    .trim();
}

function tokenizeRichParagraph(raw: string): RichWordToken[] {
  const tokens: RichWordToken[] = [];
  const rawLines = raw.replace(/\r\n?/g, '\n').split('\n');
  let sawContent = false;
  let pendingBreak: 'none' | 'newline' | 'parabreak' = 'none';

  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      if (sawContent) pendingBreak = 'parabreak';
      continue;
    }
    if (sawContent && pendingBreak !== 'none') {
      tokens.push({ text: '', style: pendingBreak });
    }
    const runs = parseInlineStyledRuns(rawLine);
    for (const run of runs) {
      const style: RichWordToken['style'] =
        run.bold && run.italic
          ? 'bold-italic'
          : run.bold
            ? 'bold'
            : run.italic
              ? 'accent-italic'
              : 'normal';
      const words = run.text.split(/\s+/).filter(Boolean);
      for (const w of words) {
        tokens.push({ text: w, style, underline: run.underline || undefined });
        sawContent = true;
      }
    }
    pendingBreak = 'newline';
  }
  return tokens;
}

function getRichTokenFont(
  style: RichWordToken['style'],
  size: number,
  fontFamily: string,
  normalWeight = '400',
  boldWeight = '800',
  italicWeight = '700'
): string {
  if (style === 'bold-italic') return `italic ${boldWeight} ${size}px ${fontFamily}`;
  if (style === 'bold') return `${boldWeight} ${size}px ${fontFamily}`;
  if (style === 'accent-italic') return `italic ${italicWeight} ${size}px ${fontFamily}`;
  return `${normalWeight} ${size}px ${fontFamily}`;
}

function wrapRichTokens(
  ctx: CanvasRenderingContext2D,
  tokens: RichWordToken[],
  maxWidth: number,
  size: number,
  fontFamily: string,
  maxLines: number,
  normalWeight = '400',
  boldWeight = '800',
  italicWeight = '700'
): RichWordToken[][] {
  if (tokens.length === 0) return [];
  const lines: RichWordToken[][] = [];
  let current: RichWordToken[] = [];
  let currentW = 0;

  ctx.font = getRichTokenFont('normal', size, fontFamily, normalWeight, boldWeight, italicWeight);
  const spaceW = ctx.measureText(' ').width;

  for (const token of tokens) {
    if (token.style === 'newline' || token.style === 'parabreak') {
      if (current.length > 0) {
        lines.push(current);
        current = [];
        currentW = 0;
        if (lines.length >= maxLines) return lines;
      }
      if (
        token.style === 'parabreak' &&
        lines.length > 0 &&
        lines[lines.length - 1].length > 0 &&
        lines.length < maxLines
      ) {
        lines.push([]);
      }
      continue;
    }
    ctx.font = getRichTokenFont(token.style, size, fontFamily, normalWeight, boldWeight, italicWeight);
    const wordW = ctx.measureText(token.text).width;
    const needed = current.length === 0 ? wordW : spaceW + wordW;
    if (current.length > 0 && currentW + needed > maxWidth) {
      lines.push(current);
      if (lines.length >= maxLines) {
        return lines;
      }
      current = [token];
      currentW = wordW;
    } else {
      current.push(token);
      currentW += needed;
    }
  }
  if (current.length > 0 && lines.length < maxLines) {
    lines.push(current);
  }
  while (lines.length > 0 && lines[lines.length - 1].length === 0) {
    lines.pop();
  }
  return lines;
}

function measureRichLinesHeight(
  lines: RichWordToken[][],
  lineHeight: number,
  paragraphGapFactor = 0.55
): number {
  const paraGap = Math.round(lineHeight * paragraphGapFactor);
  let total = 0;
  for (const ln of lines) {
    total += ln.length === 0 ? paraGap : lineHeight;
  }
  return total;
}

function drawRichWrappedLines(
  ctx: CanvasRenderingContext2D,
  lines: RichWordToken[][],
  x: number,
  startY: number,
  lineHeight: number,
  align: 'left' | 'center' | 'right',
  size: number,
  fontFamily: string,
  colors: { normal: string; bold: string; accentItalic: string },
  weights?: { normal?: string; bold?: string; italic?: string }
): number {
  const normalW = weights?.normal ?? '400';
  const boldW = weights?.bold ?? '800';
  const italicW = weights?.italic ?? '700';
  const paraGap = Math.round(lineHeight * 0.55);
  const underlineThickness = Math.max(2, Math.round(size * 0.065));

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = getRichTokenFont('normal', size, fontFamily, normalW, boldW, italicW);
  const spaceW = ctx.measureText(' ').width;

  let y = startY;
  lines.forEach((line) => {
    if (line.length === 0) {
      y += paraGap;
      return;
    }
    let totalLineW = 0;
    const widths: number[] = [];
    for (let i = 0; i < line.length; i += 1) {
      const tok = line[i];
      ctx.font = getRichTokenFont(tok.style, size, fontFamily, normalW, boldW, italicW);
      const w = ctx.measureText(tok.text).width;
      widths.push(w);
      totalLineW += w + (i > 0 ? spaceW : 0);
    }

    let cursorX =
      align === 'center' ? x - totalLineW / 2 : align === 'right' ? x - totalLineW : x;
    const underlineY = Math.round(y + size * 1.03);

    for (let i = 0; i < line.length; i += 1) {
      const tok = line[i];
      const prevTok = i > 0 ? line[i - 1] : null;
      if (i > 0) {
        if (prevTok?.underline && tok.underline) {
          ctx.fillStyle =
            tok.style === 'bold' || tok.style === 'bold-italic'
              ? colors.bold
              : tok.style === 'accent-italic'
                ? colors.accentItalic
                : colors.normal;
          ctx.fillRect(cursorX, underlineY, spaceW + 1, underlineThickness);
        }
        cursorX += spaceW;
      }
      ctx.font = getRichTokenFont(tok.style, size, fontFamily, normalW, boldW, italicW);
      const tokColor =
        tok.style === 'bold' || tok.style === 'bold-italic'
          ? colors.bold
          : tok.style === 'accent-italic'
            ? colors.accentItalic
            : colors.normal;
      ctx.fillStyle = tokColor;
      ctx.fillText(tok.text, cursorX, y);
      if (tok.underline) {
        ctx.fillRect(cursorX, underlineY, widths[i], underlineThickness);
      }
      cursorX += widths[i];
    }
    y += lineHeight;
  });
  return y;
}

function drawSoftFabricTexture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseHex: string,
  accentHex?: string
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const rgb = hexToRgb(baseHex);
  const darker = darkenHex(baseHex, 0.72);
  const lighter = `rgb(${Math.min(255, rgb.r + 42)}, ${Math.min(255, rgb.g + 46)}, ${Math.min(255, rgb.b + 52)})`;

  const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  baseGrad.addColorStop(0, lighter);
  baseGrad.addColorStop(0.45, baseHex);
  baseGrad.addColorStop(1, darker);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(x, y, w, h);

  // Organic soft crumpled linen / paper folds
  const folds = [
    { x0: -0.1, y0: 0.12, x1: 0.95, y1: 0.42, alpha: 0.16, light: true },
    { x0: 0.18, y0: -0.05, x1: 0.55, y1: 0.98, alpha: 0.14, light: false },
    { x0: 0.85, y0: 0.05, x1: 0.08, y1: 0.88, alpha: 0.12, light: true },
    { x0: 0.35, y0: 0.55, x1: 1.05, y1: 0.95, alpha: 0.15, light: false },
    { x0: -0.08, y0: 0.65, x1: 0.72, y1: 1.08, alpha: 0.11, light: true },
  ];
  for (const f of folds) {
    const g = ctx.createLinearGradient(
      x + w * f.x0,
      y + h * f.y0,
      x + w * f.x1,
      y + h * f.y1
    );
    if (f.light) {
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.48, `rgba(255,255,255,${f.alpha})`);
      g.addColorStop(0.54, 'rgba(0,0,0,0.06)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.46, `rgba(0,0,0,${f.alpha})`);
      g.addColorStop(0.55, 'rgba(255,255,255,0.09)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  // Soft radial tonal glow
  if (accentHex) {
    const glow = ctx.createRadialGradient(
      x + w * 0.22,
      y + h * 0.24,
      10,
      x + w * 0.22,
      y + h * 0.24,
      Math.max(w, h) * 0.72
    );
    glow.addColorStop(0, withAlpha(accentHex, 0.14));
    glow.addColorStop(1, withAlpha(accentHex, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);
  }

  // Subtle fiber speckles
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 65; i += 1) {
    const sx = x + ((i * 197 + 43) % 1000) / 1000 * w;
    const sy = y + ((i * 313 + 71) % 1000) / 1000 * h;
    const sw = 18 + (i % 5) * 14;
    ctx.fillRect(sx, sy, sw, 1.5);
  }

  ctx.restore();
}

function drawTornPaperBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  topY: number,
  bandH: number,
  fillHex = '#FFFDF5'
): void {
  const bottomY = topY + bandH;
  const step = 10;

  const tornOffset = (px: number, seed: number): number => {
    const wave1 = Math.sin(px * 0.011 + seed) * 12;
    const wave2 = Math.sin(px * 0.047 + seed * 2.3) * 5.5;
    const wave3 = Math.cos(px * 0.13 + seed * 4.1) * 3.2;
    const jag = (((Math.round(px * 1.7 + seed * 31) * 9301 + 49297) % 233280) / 233280 - 0.5) * 6.5;
    return wave1 + wave2 + wave3 + jag;
  };

  ctx.save();
  ctx.shadowColor = 'rgba(12, 22, 38, 0.26)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.moveTo(-4, topY + tornOffset(0, 1.4));
  for (let px = 0; px <= width + step; px += step) {
    ctx.lineTo(px, topY + tornOffset(px, 1.4));
  }
  ctx.lineTo(width + 4, bottomY + tornOffset(width, 6.2));
  for (let px = width; px >= -step; px -= step) {
    ctx.lineTo(px, bottomY + tornOffset(px, 6.2));
  }
  ctx.closePath();

  ctx.fillStyle = fillHex;
  ctx.fill();
  ctx.restore();

  // Subtle paper deckle inner tint along edges
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 170, 150, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, topY + tornOffset(0, 1.4) + 3);
  for (let px = 0; px <= width + step; px += step) {
    ctx.lineTo(px, topY + tornOffset(px, 1.4) + 3);
  }
  ctx.stroke();
  ctx.restore();
}

const transparencyCache = new WeakMap<HTMLImageElement, boolean>();

function imageHasTransparentCorners(img: HTMLImageElement): boolean {
  const cached = transparencyCache.get(img);
  if (cached !== undefined) return cached;
  try {
    const sample = document.createElement('canvas');
    sample.width = 20;
    sample.height = 20;
    const sctx = sample.getContext('2d');
    if (!sctx) return false;
    sctx.drawImage(img, 0, 0, 20, 20);
    const data = sctx.getImageData(0, 0, 20, 20).data;
    const corners = [
      (0 * 20 + 0) * 4 + 3,
      (0 * 20 + 19) * 4 + 3,
      (1 * 20 + 1) * 4 + 3,
      (1 * 20 + 18) * 4 + 3,
      (0 * 20 + 10) * 4 + 3,
    ];
    const hasAlpha = corners.some((idx) => (data[idx] ?? 255) < 225);
    transparencyCache.set(img, hasAlpha);
    return hasAlpha;
  } catch {
    return false;
  }
}

function parseDirectoryCards(
  rawBody: string,
  fallbackHeadline: string
): Array<{ title: string; subtitle: string }> {
  const cleaned = preserveRichSlideText(rawBody).replace(/\*\*/g, '').replace(/\*/g, '');
  let rawEntries = cleaned
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*\d.)]+\s*/, '').trim())
    .filter(Boolean);

  if (rawEntries.length <= 1 && cleaned.includes(';')) {
    rawEntries = cleaned
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (rawEntries.length <= 1 && cleaned.length > 0) {
    const sentences = cleaned
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length >= 2) {
      rawEntries = sentences;
    }
  }

  const cards = rawEntries.slice(0, 4).map((entry) => {
    if (entry.includes('|')) {
      const [t, ...rest] = entry.split('|');
      return { title: t.trim(), subtitle: rest.join('|').trim() };
    }
    const parenHandle = entry.match(/^(.+?)\s*\((@[^)]+|[^)]+)\)\s*$/);
    if (parenHandle) {
      return { title: parenHandle[1].trim(), subtitle: parenHandle[2].trim() };
    }
    const colonSplit = entry.match(/^([^:]{2,42}):\s*(.+)$/);
    if (colonSplit) {
      return { title: colonSplit[1].trim(), subtitle: colonSplit[2].trim() };
    }
    const dashSplit = entry.match(/^([^-–—]{2,42})\s+[-–—]\s+(.+)$/);
    if (dashSplit) {
      return { title: dashSplit[1].trim(), subtitle: dashSplit[2].trim() };
    }
    const handleInLine = entry.match(/^(.+?)\s+(@[a-zA-Z0-9._]+)$/);
    if (handleInLine) {
      return { title: handleInLine[1].trim(), subtitle: handleInLine[2].trim() };
    }
    return { title: entry, subtitle: '' };
  });

  if (cards.length === 0) {
    return [
      { title: fallbackHeadline || 'Poin Utama 01', subtitle: 'Tambahkan daftar per baris (Judul | @handle)' },
      { title: 'Poin Utama 02', subtitle: 'Format: Nama UMKM | @instagram' },
    ];
  }
  return cards;
}

interface HighlightWordToken {
  text: string;
  highlighted: boolean;
}

function tokenizeHighlightHeadline(
  rawText: string,
  autoMode: 'middle' | 'opening'
): HighlightWordToken[] {
  const cleaned = preserveRichSlideText(rawText)
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  const hasExplicitMarkers = /\*\*[^*]+\*\*|==[^=]+==/.test(cleaned);
  if (hasExplicitMarkers) {
    const tokens: HighlightWordToken[] = [];
    const regex = /\*\*([^*]+)\*\*|==([^=]+)==|([^=*]+|[=*])/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(cleaned)) !== null) {
      const highlighted = match[1] !== undefined || match[2] !== undefined;
      const seg = (match[1] ?? match[2] ?? match[3] ?? '').trim();
      if (!seg) continue;
      for (const w of seg.split(/\s+/).filter(Boolean)) {
        tokens.push({ text: w, highlighted });
      }
    }
    return tokens;
  }

  const words = cleaned.replace(/[*=]/g, '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  if (autoMode === 'opening') {
    // Highlight the punchy opening 2–3 words (like "Andai Saja")
    let openingCount = Math.min(2, words.length);
    if (words.length >= 5 && (words[0].length + words[1].length) <= 10) {
      openingCount = 3;
    }
    return words.map((text, idx) => ({
      text,
      highlighted: idx < openingCount,
    }));
  }

  // 'middle' mode (GNFI Stabilo): keep opening context crisp white, highlight the core punchline phrase
  if (words.length <= 3) {
    return words.map((text, idx) => ({ text, highlighted: idx >= words.length - 2 }));
  }
  const startIdx = Math.max(2, Math.floor(words.length * 0.42));
  return words.map((text, idx) => ({
    text,
    highlighted: idx >= startIdx,
  }));
}

function wrapHighlightTokens(
  ctx: CanvasRenderingContext2D,
  tokens: HighlightWordToken[],
  maxWidth: number,
  fontCss: string,
  maxLines: number,
  extraHighlightPadX = 0
): HighlightWordToken[][] {
  if (tokens.length === 0) return [];
  ctx.font = fontCss;
  const spaceW = ctx.measureText(' ').width;
  const lines: HighlightWordToken[][] = [];
  let current: HighlightWordToken[] = [];
  let currentW = 0;

  for (const tok of tokens) {
    const wordW = ctx.measureText(tok.text).width;
    const prevHighlighted = current.length > 0 ? current[current.length - 1].highlighted : false;
    const padDelta =
      tok.highlighted && !prevHighlighted
        ? extraHighlightPadX * 2
        : 0;
    const needed = current.length === 0 ? wordW + (tok.highlighted ? extraHighlightPadX * 2 : 0) : spaceW + wordW + padDelta;

    if (current.length > 0 && currentW + needed > maxWidth) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
      current = [tok];
      currentW = wordW + (tok.highlighted ? extraHighlightPadX * 2 : 0);
    } else {
      current.push(tok);
      currentW += needed;
    }
  }
  if (current.length > 0 && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawBrandEditorialFooter(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  footerCenterY: number;
  padX: number;
  activeBrand: BrandBrain;
  watermarkText: string;
  bodyFont: string;
  logoImg?: HTMLImageElement | null;
  textColor: string;
  subColor: string;
  accentHex: string;
  slideIndex: number;
  photoCredit?: string;
  badgeStyle: 'plain' | 'circle';
  showSlideNumber?: boolean;
}): void {
  const {
    ctx,
    width,
    footerCenterY,
    padX,
    activeBrand,
    watermarkText,
    bodyFont,
    logoImg,
    textColor,
    subColor,
    accentHex,
    slideIndex,
    photoCredit,
    badgeStyle,
    showSlideNumber = true,
  } = params;

  const slideNumStr = String(slideIndex + 1).padStart(2, '0');
  let textStartX = padX;

  ctx.save();
  if (logoImg) {
    const logoSize = 44;
    const { drawW } = drawContainedLogo(
      ctx,
      logoImg,
      padX,
      footerCenterY - logoSize / 2,
      88,
      logoSize
    );
    textStartX = padX + drawW + 14;
  } else {
    // Clean twin-circle brand mark inspired by editorial community footers
    const r = 18;
    ctx.fillStyle = textColor;
    ctx.beginPath();
    ctx.arc(padX + r, footerCenterY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = badgeStyle === 'circle' ? '#162A47' : '#FFFFFF';
    ctx.font = `800 17px ${bodyFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      (activeBrand.brandName.trim()[0] || 'M').toUpperCase(),
      padX + r,
      footerCenterY + 1
    );
    textStartX = padX + r * 2 + 14;
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = `800 24px ${bodyFont}`;
  ctx.fillStyle = textColor;
  ctx.fillText(activeBrand.brandName, textStartX, footerCenterY + 1);

  ctx.textBaseline = 'top';
  ctx.font = `500 16px ${bodyFont}`;
  ctx.fillStyle = subColor;
  ctx.fillText(watermarkText, textStartX, footerCenterY + 3);

  // Right side: optional credit + optional slide number
  const rightX = width - padX;
  if (badgeStyle === 'circle') {
    if (showSlideNumber) {
      const badgeR = 22;
      const badgeCx = rightX - badgeR;
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(badgeCx, footerCenterY, badgeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = getContrastTextColor(accentHex);
      ctx.font = `800 20px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slideNumStr, badgeCx, footerCenterY + 1);

      if (photoCredit?.trim()) {
        ctx.textAlign = 'right';
        ctx.font = `500 17px ${bodyFont}`;
        ctx.fillStyle = subColor;
        ctx.fillText(photoCredit.trim().slice(0, 44), badgeCx - badgeR - 14, footerCenterY);
      }
    } else if (photoCredit?.trim()) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = `500 17px ${bodyFont}`;
      ctx.fillStyle = subColor;
      ctx.fillText(photoCredit.trim().slice(0, 48), rightX, footerCenterY);
    }
  } else if (showSlideNumber) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `700 24px "JetBrains Mono", monospace`;
    ctx.fillStyle = textColor;
    ctx.fillText(slideNumStr, rightX, footerCenterY);
  }
  ctx.restore();
}

export function renderCarouselSlideOnCanvas(
  canvas: HTMLCanvasElement,
  options: RenderCarouselSlideOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const {
    activeBrand,
    aspectRatio,
    theme,
    layoutStyle,
    fontStyle,
    slide,
    slideIndex,
    totalSlides,
    logoImg,
    slidePhotoImg,
    secondaryPhotoImg,
  } = options;

  const { width, height } = RATIO_CONFIG[aspectRatio];
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const brandVisual = getBrandVisualIdentity(activeBrand);
  const basePalette: ResolvedCardPalette =
    theme === 'brand-guideline'
      ? buildBrandGuidelinePalette(activeBrand)
      : BUILTIN_THEMES[theme];

  const hasPhoto = Boolean(slidePhotoImg);
  const photoMode: CarouselPhotoLayout = slide.photoLayout ?? 'split-top';
  const isQuoteSpeakerLayout = photoMode === 'quote-speaker';
  const isTornPaperLayout = photoMode === 'torn-paper';
  const isDirectoryGridLayout = photoMode === 'directory-grid';
  const isHeadlineHighlightLayout = photoMode === 'headline-highlight';
  const isEditorialFadeLayout = photoMode === 'editorial-fade';
  const isViralHookLayout = photoMode === 'viral-hook';
  const isBeforeAfterLayout = photoMode === 'before-after';
  const isSocialCardLayout = photoMode === 'social-card';
  const isBigStatLayout = photoMode === 'big-stat';
  const isPhotoOnlyLayout = photoMode === 'photo-only';
  const isMagazineCoverLayout = photoMode === 'magazine-cover';
  const isPolaroidFrameLayout = photoMode === 'polaroid-frame';
  const isCalloutSpotlightLayout = photoMode === 'callout-spotlight';
  const isGlassCardLayout = photoMode === 'glass-card';
  const isSwissGridLayout = photoMode === 'swiss-grid';
  const isCinemaLetterboxLayout = photoMode === 'cinema-letterbox';
  const isStoryLayout = isIgStoryPhotoLayout(photoMode);

  const isFullBgPhoto = photoMode === 'full-bg';
  const isBrightVignettePhoto = photoMode === 'bright-vignette';
  const isNewsCardPhoto = photoMode === 'news-card';
  const isSplitPhoto = hasPhoto && photoMode === 'split-top';
  const isSplitBottomPhoto = photoMode === 'split-bottom';
  const isGalleryFramePhoto = photoMode === 'gallery-frame';
  const isSplitSidePhoto = photoMode === 'split-side';
  const isEdgeToEdgePhoto =
    isFullBgPhoto ||
    isBrightVignettePhoto ||
    isNewsCardPhoto ||
    isHeadlineHighlightLayout ||
    isViralHookLayout ||
    isBeforeAfterLayout ||
    isBigStatLayout ||
    isMagazineCoverLayout ||
    isGlassCardLayout;
  const photoFocusY = typeof slide.photoFocusY === 'number' ? slide.photoFocusY : 35;
  const textPosition = slide.textPosition ?? 'center';

  const isCover = slide.role === 'cover';
  const isCta = slide.role === 'cta';
  const isLast = slideIndex >= totalSlides - 1;
  const isCenteredText =
    slide.textAlign === 'center'
      ? true
      : slide.textAlign === 'left'
      ? false
      : layoutStyle === 'minimal-frame' || isCta;
  const headingFont = getHeadingFontFamily(fontStyle);
  const bodyFont = getBodyFontFamily(fontStyle);
  const headingWeight = getHeadingWeight(fontStyle);
  const padX = Math.round(width * 0.082);
  const padY = Math.round(height * 0.068);
  const contentWidth = width - padX * 2;
  const watermarkText =
    brandVisual.watermarkHandle?.trim() ||
    `@${activeBrand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'brand'}`;

  // Unified Per-Slide Background & Text Color Resolution (works on ALL 10 layouts)
  const slideOverrideBgHex = resolveSlideSurfaceHex(
    activeBrand,
    slide.slideBgTone,
    slide.overlayCustomColor
  );
  const overlayTone: CarouselOverlayTone = slide.overlayTone ?? 'brand-accent';
  const overlayOpacityPct = resolveOverlayOpacityPercent(
    slide.overlayOpacity,
    slide.overlayIntensity
  );
  const scrimHex =
    slideOverrideBgHex ??
    resolveCarouselOverlayColor(activeBrand, overlayTone, slide.overlayCustomColor);

  const effectiveSurfaceHex = slideOverrideBgHex ?? basePalette.bgTop;
  const surfaceTextColors = resolvePhotoOverlayTextColors({
    activeBrand,
    palette: basePalette,
    scrimHex: effectiveSurfaceHex,
    textTone: slide.textTone ?? 'auto',
  });

  const hasTextToneOverride = Boolean(slide.textTone && slide.textTone !== 'auto');
  const palette: ResolvedCardPalette = slideOverrideBgHex
    ? {
        bgTop: slideOverrideBgHex,
        bgBottom:
          getRelativeLuminance(slideOverrideBgHex) > 0.56
            ? darkenHex(slideOverrideBgHex, 0.96)
            : darkenHex(slideOverrideBgHex, 0.78),
        accent: surfaceTextColors.accentColor,
        titleColor: surfaceTextColors.titleColor,
        bodyColor: surfaceTextColors.bodyColor,
        badgeBg: surfaceTextColors.badgeBg,
        badgeText: surfaceTextColors.badgeText,
        lineColor: surfaceTextColors.lineColor,
        ctaBg: surfaceTextColors.ctaBg,
        ctaText: surfaceTextColors.ctaText,
      }
    : hasTextToneOverride
      ? {
          ...basePalette,
          titleColor: surfaceTextColors.titleColor,
          bodyColor: surfaceTextColors.bodyColor,
          accent: surfaceTextColors.accentColor,
          lineColor: surfaceTextColors.lineColor,
        }
      : basePalette;

  const photoColors = resolvePhotoOverlayTextColors({
    activeBrand,
    palette: basePalette,
    scrimHex,
    textTone: slide.textTone ?? 'auto',
  });

  const usePhotoOverlayPalette = isFullBgPhoto || isBrightVignettePhoto;
  const effectiveTitleColor = usePhotoOverlayPalette ? photoColors.titleColor : palette.titleColor;
  const effectiveBodyColor = usePhotoOverlayPalette ? photoColors.bodyColor : palette.bodyColor;
  const effectiveLineColor = isEdgeToEdgePhoto
    ? isNewsCardPhoto
      ? 'rgba(255,255,255,0.28)'
      : photoColors.lineColor
    : palette.lineColor;
  const effectiveBadgeBg = usePhotoOverlayPalette ? photoColors.badgeBg : palette.badgeBg;
  const effectiveBadgeText = usePhotoOverlayPalette ? photoColors.badgeText : palette.badgeText;
  const effectiveAccentColor = usePhotoOverlayPalette ? photoColors.accentColor : palette.accent;
  const effectiveCtaBg = usePhotoOverlayPalette ? photoColors.ctaBg : palette.ctaBg;
  const effectiveCtaText = usePhotoOverlayPalette
    ? photoColors.ctaText
    : getContrastTextColor(palette.ctaBg);

  const getFontScaleMultipliers = (
    scale?: CarouselFontScale,
    customPercent?: number
  ): { headline: number; body: number; kicker: number; minHeadlineMul: number; extraCompactLine: number } => {
    if (scale === 'compact') {
      return { headline: 0.85, body: 0.88, kicker: 0.9, minHeadlineMul: 0.85, extraCompactLine: 1 };
    }
    if (scale === 'large') {
      return { headline: 1.15, body: 1.12, kicker: 1.08, minHeadlineMul: 1.06, extraCompactLine: 0 };
    }
    if (scale === 'xlarge') {
      return { headline: 1.28, body: 1.18, kicker: 1.12, minHeadlineMul: 1.12, extraCompactLine: 0 };
    }
    if (scale === 'custom') {
      const factor = clampCustomFontScalePercent(customPercent) / 100;
      return {
        headline: factor,
        body: Math.max(0.7, Math.min(2.0, 1 + (factor - 1) * 0.72)),
        kicker: Math.max(0.75, Math.min(1.8, 1 + (factor - 1) * 0.5)),
        minHeadlineMul: Math.max(0.72, Math.min(1.65, 1 + (factor - 1) * 0.65)),
        extraCompactLine: factor <= 0.88 ? 1 : 0,
      };
    }
    return { headline: 1, body: 1, kicker: 1, minHeadlineMul: 1, extraCompactLine: 0 };
  };
  const scaleMul = getFontScaleMultipliers(slide.fontScale, slide.customFontScalePercent);
  const bodyScaleMul =
    slide.bodyScale === 'small' ? 0.84 : slide.bodyScale === 'large' ? 1.18 : 1;
  const effectiveBodyScale = scaleMul.body * bodyScaleMul;
  const bodyLineHeightRatio =
    slide.bodyLineSpacing === 'tight'
      ? 1.24
      : slide.bodyLineSpacing === 'relaxed'
        ? 1.66
        : 1.44;
  const resolveBodyAlign = (
    defaultAlign: 'left' | 'center' | 'right'
  ): 'left' | 'center' | 'right' =>
    slide.bodyAlign && slide.bodyAlign !== 'inherit' ? slide.bodyAlign : defaultAlign;
  const resolveBodyAnchorX = (
    align: 'left' | 'center' | 'right',
    leftX: number,
    boxWidth: number,
    centerX?: number
  ): number => {
    if (align === 'right') return Math.round(leftX + boxWidth);
    if (align === 'center') return Math.round(centerX ?? leftX + boxWidth / 2);
    return Math.round(leftX);
  };
  const fitParagraphBody = (
    text: string,
    maxW: number,
    maxH: number,
    baseSize: number,
    minSize = 22,
    fontWeight = '500',
    lhRatio = bodyLineHeightRatio,
    maxLinesHardCap = 36
  ): { size: number; lineHeight: number; lines: BodyRenderLine[]; blockHeight: number } => {
    if (!text) {
      const lh = Math.round(baseSize * lhRatio);
      return { size: baseSize, lineHeight: lh, lines: [], blockHeight: 0 };
    }
    let size = Math.max(minSize, Math.round(baseSize));
    let bestLines: BodyRenderLine[] = [];
    let bestLH = Math.round(size * lhRatio);
    let bestH = 0;
    while (size >= minSize) {
      const wrapped = wrapFormattedBodyLines(
        ctx,
        text,
        maxW,
        maxLinesHardCap,
        size,
        bodyFont,
        fontWeight
      );
      const lh = Math.round(size * lhRatio);
      const h = measureMultilineHeight(wrapped, lh);
      bestLines = wrapped;
      bestLH = lh;
      bestH = h;
      if (h <= maxH) {
        return { size, lineHeight: lh, lines: wrapped, blockHeight: h };
      }
      size -= 2;
    }
    return { size: minSize, lineHeight: bestLH, lines: bestLines, blockHeight: bestH };
  };

  const slideSubheadline = cleanSlideSentence((slide.subheadline ?? '').trim());
  const fitSubheadline = (
    text: string,
    maxW: number,
    baseSize: number,
    minSize = 23,
    maxLines = 2
  ): { size: number; lineHeight: number; lines: string[]; blockHeight: number } => {
    if (!text) {
      const lh = Math.round(baseSize * 1.28);
      return { size: baseSize, lineHeight: lh, lines: [], blockHeight: 0 };
    }
    let size = Math.max(minSize, Math.round(baseSize));
    let bestLines: string[] = [];
    let bestLH = Math.round(size * 1.28);
    while (size >= minSize) {
      ctx.font = `700 ${size}px ${bodyFont}`;
      const wrapped = wrapTextLines(ctx, text, maxW, maxLines + 2);
      bestLines = wrapped;
      bestLH = Math.round(size * 1.28);
      if (wrapped.length <= maxLines) {
        return {
          size,
          lineHeight: bestLH,
          lines: wrapped,
          blockHeight: wrapped.length * bestLH,
        };
      }
      size -= 2;
    }
    ctx.font = `700 ${minSize}px ${bodyFont}`;
    const finalLines = wrapTextLines(ctx, text, maxW, maxLines + 1);
    const finalLH = Math.round(minSize * 1.28);
    return {
      size: minSize,
      lineHeight: finalLH,
      lines: finalLines,
      blockHeight: finalLines.length * finalLH,
    };
  };

  // =========================================================================
  // PURE PHOTO LAYOUT: FOTO PENUH TANPA TEKS (photo-only)
  // Full-bleed edge-to-edge photo with zero headline/body/kicker/scrim/GESER.
  // Optional subtle corner watermark & photo credit when photoOnlyWatermark=true.
  // =========================================================================
  if (isPhotoOnlyLayout) {
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        height,
        slideOverrideBgHex || basePalette.bgTop,
        basePalette.accent
      );
      ctx.save();
      const emptyInk = getContrastTextColor(slideOverrideBgHex || basePalette.bgTop);
      ctx.fillStyle = withAlpha(emptyInk, 0.72);
      ctx.font = `700 32px ${bodyFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Foto Penuh (Tanpa Teks)', width / 2, height / 2 - 20);
      ctx.fillStyle = withAlpha(emptyInk, 0.52);
      ctx.font = `500 22px ${bodyFont}`;
      ctx.fillText('Pilih atau unggah foto untuk slide ini', width / 2, height / 2 + 24);
      ctx.restore();
    }

    if (slide.photoOnlyWatermark) {
      // Ultra-soft bottom edge shadow only in bottom 15% so watermark stays crisp without darkening photo
      const wmGrad = ctx.createLinearGradient(0, height * 0.85, 0, height);
      wmGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      wmGrad.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
      ctx.fillStyle = wmGrad;
      ctx.fillRect(0, height * 0.85, width, height * 0.15);

      const wmPadX = Math.round(width * 0.055);
      const wmY = height - Math.round(height * 0.045);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;

      let labelStartX = wmPadX;
      if (logoImg) {
        const logoH = 34;
        const { drawW } = drawContainedLogo(
          ctx,
          logoImg,
          wmPadX,
          wmY - logoH / 2,
          68,
          logoH
        );
        labelStartX = wmPadX + drawW + 12;
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = `600 20px ${bodyFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(watermarkText, labelStartX, wmY);

      const creditText = slide.photoCredit?.trim() || '';
      if (creditText) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = `500 18px ${bodyFont}`;
        ctx.textAlign = 'right';
        ctx.fillText(creditText.slice(0, 48), width - wmPadX, wmY);
      }
      ctx.restore();
    }
    return;
  }

  // =========================================================================
  // INSTAGRAM STORY SERIES (9:16) — 6 NATIVE-STICKER-SAFE TEMPLATES
  // Respects top 14% profile bar, bottom 16.5% reply bar, and clean 58%-79%
  // native IG Sticker Slot (Poll / Quiz / Question Box / Link Sticker).
  // =========================================================================
  if (isStoryLayout) {
    const storyPadX = Math.round(width * (STORY_SAFE_ZONE_METRICS.sidePaddingPct / 100));
    const storyContentW = width - storyPadX * 2;
    const topSafeY = Math.round(height * ((STORY_SAFE_ZONE_METRICS.topHazardPct + 2.2) / 100));
    const bottomSafeY = Math.round(height * ((100 - STORY_SAFE_ZONE_METRICS.bottomHazardPct - 1.5) / 100));
    const storyHeadline = cleanSlideSentence(slide.headline.trim()) || activeBrand.brandName;
    const storyBody = cleanSlideMultiline(slide.body.trim());
    const storyKicker = (slide.kicker || '').trim().toUpperCase().slice(0, 32);
    const storyScrimStrength = Math.max(0, Math.min(1, overlayOpacityPct / 75));
    const storyAccent =
      getRelativeLuminance(basePalette.accent) > 0.15 ? basePalette.accent : '#E87D1E';

    // Helper: draw compact brand mark cleanly inside top safe zone
    const drawStoryTopBrandMark = (inkColor: string, subtleShadow = true) => {
      ctx.save();
      if (subtleShadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 2;
      }
      let nextX = storyPadX;
      if (logoImg) {
        const logoH = 38;
        const { drawW } = drawContainedLogo(ctx, logoImg, storyPadX, topSafeY, 76, logoH);
        nextX = storyPadX + drawW + 12;
      }
      ctx.fillStyle = inkColor;
      ctx.font = `700 22px ${bodyFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeBrand.brandName, nextX, topSafeY + 19);

      // Right side subtle slide indicator (01/04)
      ctx.font = `700 18px "JetBrains Mono", monospace`;
      ctx.fillStyle = withAlpha(inkColor, 0.78);
      ctx.textAlign = 'right';
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`,
        width - storyPadX,
        topSafeY + 19
      );
      ctx.restore();
    };

    // 1. STORY: DUEL 2 FOTO (A vs B) — Split Top & Bottom with Center Poll Space
    if (photoMode === 'story-versus') {
      const splitY = Math.round(height * 0.5);
      // Top half photo
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, splitY, 0, photoFocusY);
      } else {
        drawSoftFabricTexture(ctx, 0, 0, width, splitY, basePalette.bgTop, storyAccent);
      }
      // Bottom half photo
      if (secondaryPhotoImg) {
        drawCoverImageInBox(ctx, secondaryPhotoImg, 0, splitY, width, height - splitY, 0, 50);
      } else {
        drawSoftFabricTexture(
          ctx,
          0,
          splitY,
          width,
          height - splitY,
          darkenHex(basePalette.bgTop, 0.78),
          basePalette.accent
        );
      }

      // Soft top & bottom readability vignettes
      const topVig = ctx.createLinearGradient(0, 0, 0, height * 0.32);
      topVig.addColorStop(0, withAlpha('#0B1526', 0.52 * storyScrimStrength));
      topVig.addColorStop(1, 'rgba(11,21,38,0)');
      ctx.fillStyle = topVig;
      ctx.fillRect(0, 0, width, height * 0.32);

      const midBandGrad = ctx.createLinearGradient(0, splitY - 120, 0, splitY + 120);
      midBandGrad.addColorStop(0, 'rgba(11,21,38,0)');
      midBandGrad.addColorStop(0.5, withAlpha(scrimHex || '#0B1526', Math.max(0.45, 0.72 * storyScrimStrength)));
      midBandGrad.addColorStop(1, 'rgba(11,21,38,0)');
      ctx.fillStyle = midBandGrad;
      ctx.fillRect(0, splitY - 120, width, 240);

      // Crisp hairline divider at exact midpoint
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(0, splitY - 2, width, 4);

      drawStoryTopBrandMark('#FFFFFF', true);

      // Option A badge (below top brand mark)
      const labelA = (slide.beforeLabel?.trim() || 'OPSI A').toUpperCase().slice(0, 26);
      const labelB = (slide.afterLabel?.trim() || 'OPSI B').toUpperCase().slice(0, 26);

      ctx.save();
      ctx.font = `800 22px "JetBrains Mono", monospace`;
      const pillAW = Math.min(storyContentW, ctx.measureText(labelA).width + 44);
      drawRoundedRect(ctx, storyPadX, topSafeY + 66, pillAW, 48, 12);
      ctx.fillStyle = withAlpha('#0B1526', 0.76);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelA, storyPadX + 22, topSafeY + 90);

      // Option B badge (above bottom safe zone)
      const pillBW = Math.min(storyContentW, ctx.measureText(labelB).width + 44);
      const pillBY = bottomSafeY - 58;
      drawRoundedRect(ctx, storyPadX, pillBY, pillBW, 48, 12);
      ctx.fillStyle = storyAccent;
      ctx.fill();
      ctx.fillStyle = getContrastTextColor(storyAccent);
      ctx.fillText(labelB, storyPadX + 22, pillBY + 24);

      // Question headline anchored cleanly right above the center line (leaving below-center free for Poll sticker)
      const headSize = Math.round(46 * scaleMul.headline);
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      const qLines = wrapTextLines(ctx, storyHeadline, storyContentW - 24, 2);
      const qLineH = Math.round(headSize * 1.18);
      const qStartY = splitY - 30 - qLines.length * qLineH;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      qLines.forEach((line, i) => {
        ctx.fillText(line, width / 2, qStartY + i * qLineH);
      });
      ctx.restore();
      return;
    }

    // 2. STORY: TEBAK / QUIZ & POLL (Upper-Mid Prompt + Clean Lower-Center Sticker Slot)
    if (photoMode === 'story-poll-quiz') {
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
      } else {
        drawSoftFabricTexture(ctx, 0, 0, width, height, scrimHex || basePalette.bgTop, storyAccent);
      }

      // Soft top-to-mid scrim ONLY so upper text pops while lower sticker zone stays natural
      const pollGrad = ctx.createLinearGradient(0, 0, 0, height);
      pollGrad.addColorStop(0, withAlpha(scrimHex || '#0B1526', Math.max(0.32, 0.72 * storyScrimStrength)));
      pollGrad.addColorStop(0.5, withAlpha(scrimHex || '#0B1526', Math.max(0.24, 0.56 * storyScrimStrength)));
      pollGrad.addColorStop(0.78, withAlpha('#0B1526', 0.14 * storyScrimStrength));
      pollGrad.addColorStop(1, withAlpha('#0B1526', 0.36 * storyScrimStrength));
      ctx.fillStyle = pollGrad;
      ctx.fillRect(0, 0, width, height);

      drawStoryTopBrandMark('#FFFFFF', true);

      // Upper-mid editorial question block (23% to 52%)
      let cursorY = Math.round(height * 0.235);
      ctx.save();
      if (storyKicker) {
        ctx.font = `800 ${Math.round(20 * scaleMul.kicker)}px "JetBrains Mono", monospace`;
        const kw = Math.min(storyContentW, ctx.measureText(storyKicker).width + 38);
        drawRoundedRect(ctx, width / 2 - kw / 2, cursorY, kw, 44, 10);
        ctx.fillStyle = storyAccent;
        ctx.fill();
        ctx.fillStyle = getContrastTextColor(storyAccent);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(storyKicker, width / 2, cursorY + 22);
        cursorY += 66;
      }

      const headSize = Math.round(58 * scaleMul.headline);
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      const hLines = wrapTextLines(ctx, storyHeadline, storyContentW - 16, 4);
      const hLineH = Math.round(headSize * 1.16);
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      hLines.forEach((line, i) => {
        ctx.fillText(line, width / 2, cursorY + i * hLineH);
      });
      cursorY += hLines.length * hLineH + (slideSubheadline ? 14 : 22);

      if (slideSubheadline) {
        const fitStorySub = fitSubheadline(
          slideSubheadline,
          storyContentW - 32,
          Math.round(31 * scaleMul.body),
          18,
          2
        );
        ctx.font = `700 ${fitStorySub.size}px ${bodyFont}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8D48C';
        fitStorySub.lines.forEach((ln, i) => {
          ctx.fillText(ln, width / 2, cursorY + i * fitStorySub.lineHeight);
        });
        cursorY += fitStorySub.blockHeight + 16;
      }

      if (storyBody) {
        const availStoryH = Math.max(90, Math.round(height * 0.56) - cursorY);
        const fitted = fitParagraphBody(
          storyBody,
          storyContentW - 40,
          availStoryH,
          Math.round(28 * effectiveBodyScale),
          16,
          '500'
        );
        const bAlign = resolveBodyAlign('center');
        const bX = resolveBodyAnchorX(bAlign, storyPadX + 20, storyContentW - 40, width / 2);
        ctx.font = `500 ${fitted.size}px ${bodyFont}`;
        ctx.textAlign = bAlign;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        drawMultilineText(ctx, fitted.lines, bX, cursorY, fitted.lineHeight, undefined, {
          markerColor: '#F8D48C',
          fontSize: fitted.size,
          fontFamily: bodyFont,
        });
      }
      ctx.restore();

      // Bottom subtle brand handle just above bottom safe zone (keeps 58%-79% 100% open for native Poll/Quiz!)
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = `600 20px ${bodyFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(watermarkText, width / 2, bottomSafeY);
      ctx.restore();
      return;
    }

    // 3. STORY: TEASER POST & LINK STICKER (Framed Preview Card + Arrow to Empty Link Zone)
    if (photoMode === 'story-teaser-link') {
      const surfaceBg = slideOverrideBgHex || basePalette.bgTop;
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
        ctx.fillStyle = withAlpha(surfaceBg, Math.max(0.62, 0.84 * storyScrimStrength));
        ctx.fillRect(0, 0, width, height);
      } else {
        drawSoftFabricTexture(ctx, 0, 0, width, height, surfaceBg, storyAccent);
      }

      const bgInk = getContrastTextColor(surfaceBg);
      drawStoryTopBrandMark(bgInk, bgInk === '#FFFFFF');

      // Crisp centered teaser card sitting cleanly between 20.5% and 57%
      const cardX = storyPadX;
      const cardY = Math.round(height * 0.205);
      const cardW = storyContentW;
      const cardH = Math.round(height * 0.365);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 14;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      const innerPad = 32;
      let innerY = cardY + innerPad;

      if (slidePhotoImg) {
        const photoBoxH = Math.round(cardH * 0.52);
        drawCoverImageInBox(
          ctx,
          slidePhotoImg,
          cardX + innerPad,
          innerY,
          cardW - innerPad * 2,
          photoBoxH,
          18,
          photoFocusY
        );
        innerY += photoBoxH + 26;
      } else {
        innerY += 16;
      }

      ctx.save();
      if (storyKicker) {
        ctx.font = `800 18px "JetBrains Mono", monospace`;
        ctx.fillStyle = storyAccent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(storyKicker, cardX + innerPad, innerY);
        innerY += 32;
      }

      const cardHeadSize = Math.round((slidePhotoImg ? 38 : 50) * scaleMul.headline);
      ctx.font = `${headingWeight} ${cardHeadSize}px ${headingFont}`;
      const cHeadLines = wrapTextLines(
        ctx,
        storyHeadline,
        cardW - innerPad * 2,
        slidePhotoImg ? 2 : 3
      );
      const cHeadH = Math.round(cardHeadSize * 1.18);
      ctx.fillStyle = '#162A47';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      cHeadLines.forEach((line, i) => {
        ctx.fillText(line, cardX + innerPad, innerY + i * cHeadH);
      });
      innerY += cHeadLines.length * cHeadH + (slideSubheadline ? 10 : 14);

      if (slideSubheadline) {
        const fitTeaserSub = fitSubheadline(
          slideSubheadline,
          cardW - innerPad * 2,
          Math.round(25 * scaleMul.body),
          16,
          2
        );
        ctx.font = `700 ${fitTeaserSub.size}px ${bodyFont}`;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1E3A5F';
        fitTeaserSub.lines.forEach((ln, i) => {
          ctx.fillText(ln, cardX + innerPad, innerY + i * fitTeaserSub.lineHeight);
        });
        innerY += fitTeaserSub.blockHeight + 10;
      }

      if (storyBody) {
        const availCardBodyH = Math.max(54, cardY + cardH - innerPad - innerY);
        const fitted = fitParagraphBody(
          storyBody,
          cardW - innerPad * 2,
          availCardBodyH,
          Math.round(23 * effectiveBodyScale),
          15,
          '500'
        );
        const bAlign = resolveBodyAlign('left');
        const bX = resolveBodyAnchorX(bAlign, cardX + innerPad, cardW - innerPad * 2);
        ctx.font = `500 ${fitted.size}px ${bodyFont}`;
        ctx.textAlign = bAlign;
        ctx.fillStyle = '#475569';
        drawMultilineText(
          ctx,
          fitted.lines,
          bX,
          innerY,
          fitted.lineHeight,
          cardY + cardH - innerPad + 6,
          {
            markerColor: storyAccent,
            fontSize: fitted.size,
            fontFamily: bodyFont,
          }
        );
      }
      ctx.restore();

      // Subtle directional cue pointing directly into the empty 63%-79% native Link Sticker Slot
      const cueY = cardY + cardH + 34;
      ctx.save();
      ctx.fillStyle = withAlpha(bgInk, 0.85);
      ctx.font = `700 20px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('KETUK TAUTAN DI BAWAH', width / 2, cueY);

      ctx.strokeStyle = storyAccent;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const arrowTop = cueY + 34;
      const arrowBot = arrowTop + 34;
      ctx.beginPath();
      ctx.moveTo(width / 2, arrowTop);
      ctx.lineTo(width / 2, arrowBot);
      ctx.moveTo(width / 2 - 12, arrowBot - 12);
      ctx.lineTo(width / 2, arrowBot);
      ctx.lineTo(width / 2 + 12, arrowBot - 12);
      ctx.stroke();

      ctx.fillStyle = withAlpha(bgInk, 0.7);
      ctx.font = `600 20px ${bodyFont}`;
      ctx.textBaseline = 'bottom';
      ctx.fillText(watermarkText, width / 2, bottomSafeY);
      ctx.restore();
      return;
    }

    // 4. STORY: TANYA JAWAB / Q&A (Clean Conversational Top + Open Question Box Slot)
    if (photoMode === 'story-qa') {
      const qaBg = slideOverrideBgHex || '#FAF6F0';
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
        ctx.fillStyle = withAlpha(scrimHex || '#162A47', Math.max(0.45, 0.72 * storyScrimStrength));
        ctx.fillRect(0, 0, width, height);
      } else {
        drawSoftFabricTexture(ctx, 0, 0, width, height, qaBg, storyAccent);
      }

      const qaInk = slidePhotoImg ? '#FFFFFF' : getContrastTextColor(qaBg);
      const qaSubInk = slidePhotoImg ? 'rgba(255,255,255,0.88)' : withAlpha(qaInk, 0.78);
      drawStoryTopBrandMark(qaInk, Boolean(slidePhotoImg));

      // Conversational prompt anchored cleanly at 23%–51%
      let cursorY = Math.round(height * 0.24);
      ctx.save();
      ctx.fillStyle = storyAccent;
      drawRoundedRect(ctx, width / 2 - 36, cursorY, 72, 6, 3);
      ctx.fill();
      cursorY += 28;

      if (storyKicker) {
        ctx.font = `800 ${Math.round(20 * scaleMul.kicker)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = slidePhotoImg ? '#F8D48C' : storyAccent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(storyKicker, width / 2, cursorY);
        cursorY += 40;
      }

      const qaHeadSize = Math.round(56 * scaleMul.headline);
      ctx.font = `${headingWeight} ${qaHeadSize}px ${headingFont}`;
      const qaLines = wrapTextLines(ctx, storyHeadline, storyContentW - 24, 4);
      const qaLineH = Math.round(qaHeadSize * 1.18);
      if (slidePhotoImg) {
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = qaInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      qaLines.forEach((line, i) => {
        ctx.fillText(line, width / 2, cursorY + i * qaLineH);
      });
      cursorY += qaLines.length * qaLineH + (slideSubheadline ? 14 : 24);

      if (slideSubheadline) {
        const fitQaSub = fitSubheadline(
          slideSubheadline,
          storyContentW - 36,
          Math.round(30 * scaleMul.body),
          18,
          2
        );
        ctx.font = `700 ${fitQaSub.size}px ${bodyFont}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = slidePhotoImg ? '#F8D48C' : storyAccent;
        fitQaSub.lines.forEach((ln, i) => {
          ctx.fillText(ln, width / 2, cursorY + i * fitQaSub.lineHeight);
        });
        cursorY += fitQaSub.blockHeight + 16;
      }

      if (storyBody) {
        const availQaH = Math.max(90, Math.round(height * 0.56) - cursorY);
        const fitted = fitParagraphBody(
          storyBody,
          storyContentW - 44,
          availQaH,
          Math.round(28 * effectiveBodyScale),
          16,
          '500'
        );
        const bAlign = resolveBodyAlign('center');
        const bX = resolveBodyAnchorX(bAlign, storyPadX + 22, storyContentW - 44, width / 2);
        ctx.font = `500 ${fitted.size}px ${bodyFont}`;
        ctx.textAlign = bAlign;
        ctx.fillStyle = qaSubInk;
        drawMultilineText(ctx, fitted.lines, bX, cursorY, fitted.lineHeight, undefined, {
          markerColor: slidePhotoImg ? '#F8D48C' : storyAccent,
          fontSize: fitted.size,
          fontFamily: bodyFont,
        });
      }

      // Subtle footer handle above bottom safe zone (56%–79% stays 100% open for native Question Box!)
      ctx.shadowBlur = 0;
      ctx.fillStyle = withAlpha(qaInk, 0.72);
      ctx.font = `600 20px ${bodyFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(watermarkText, width / 2, bottomSafeY);
      ctx.restore();
      return;
    }

    // 5. STORY: FAKTA CEPAT / MICRO-QUOTE (3-Second Editorial Story)
    if (photoMode === 'story-fact-quote') {
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
        const fqGrad = ctx.createLinearGradient(0, 0, 0, height);
        fqGrad.addColorStop(0, withAlpha(scrimHex || '#0B1526', Math.max(0.28, 0.62 * storyScrimStrength)));
        fqGrad.addColorStop(0.5, withAlpha(scrimHex || '#0B1526', Math.max(0.38, 0.72 * storyScrimStrength)));
        fqGrad.addColorStop(1, withAlpha(scrimHex || '#0B1526', Math.max(0.52, 0.86 * storyScrimStrength)));
        ctx.fillStyle = fqGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        drawSoftFabricTexture(
          ctx,
          0,
          0,
          width,
          height,
          slideOverrideBgHex || basePalette.bgTop,
          storyAccent
        );
      }

      const fqInk = slidePhotoImg
        ? '#FFFFFF'
        : getContrastTextColor(slideOverrideBgHex || basePalette.bgTop);
      const fqSubInk = slidePhotoImg ? 'rgba(255,255,255,0.9)' : withAlpha(fqInk, 0.8);
      drawStoryTopBrandMark(fqInk, Boolean(slidePhotoImg));

      // Vertical center editorial text block inside safe window
      const headSize = Math.round(64 * scaleMul.headline);
      ctx.save();
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      const hLines = wrapTextLines(ctx, storyHeadline, storyContentW - 12, 5);
      const hLineH = Math.round(headSize * 1.15);

      const fitFqSub = fitSubheadline(
        slideSubheadline,
        storyContentW - 14,
        Math.round(34 * scaleMul.body),
        19,
        2
      );
      const fqSubTotalH = fitFqSub.lines.length > 0 ? 18 + fitFqSub.blockHeight : 0;

      const fittedStoryBody = fitParagraphBody(
        storyBody,
        storyContentW - 16,
        Math.max(110, Math.round(height * 0.34) - fqSubTotalH),
        Math.round(30 * effectiveBodyScale),
        17,
        '500'
      );
      const bodySize = fittedStoryBody.size;
      const bLines = fittedStoryBody.lines;
      const bLineH = fittedStoryBody.lineHeight;

      const blockH =
        (storyKicker ? 54 : 0) +
        hLines.length * hLineH +
        fqSubTotalH +
        (bLines.length > 0 ? 24 + fittedStoryBody.blockHeight : 0);
      let cursorY = Math.max(
        topSafeY + 110,
        Math.round(height * 0.49 - blockH / 2)
      );

      // Editorial accent vertical rule on left edge
      ctx.fillStyle = storyAccent;
      drawRoundedRect(ctx, storyPadX, cursorY, 84, 8, 4);
      ctx.fill();
      cursorY += 32;

      if (storyKicker) {
        ctx.font = `800 ${Math.round(21 * scaleMul.kicker)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = slidePhotoImg ? '#F8D48C' : storyAccent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(storyKicker, storyPadX, cursorY);
        cursorY += 42;
      }

      if (slidePhotoImg) {
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 16;
      }
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      ctx.fillStyle = fqInk;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      hLines.forEach((line, i) => {
        ctx.fillText(line, storyPadX, cursorY + i * hLineH);
      });
      cursorY += hLines.length * hLineH + (fitFqSub.lines.length > 0 ? 18 : 24);

      if (fitFqSub.lines.length > 0) {
        ctx.font = `700 ${fitFqSub.size}px ${bodyFont}`;
        ctx.fillStyle = slidePhotoImg ? '#F8D48C' : withAlpha(fqInk, 0.92);
        ctx.textAlign = 'left';
        fitFqSub.lines.forEach((ln, i) => {
          ctx.fillText(ln, storyPadX, cursorY + i * fitFqSub.lineHeight);
        });
        cursorY += fitFqSub.blockHeight + 20;
      }

      if (bLines.length > 0) {
        const bAlign = resolveBodyAlign('left');
        const bX = resolveBodyAnchorX(bAlign, storyPadX, storyContentW - 16);
        ctx.font = `500 ${bodySize}px ${bodyFont}`;
        ctx.textAlign = bAlign;
        ctx.fillStyle = fqSubInk;
        drawMultilineText(ctx, bLines, bX, cursorY, bLineH, bottomSafeY - 36, {
          markerColor: slidePhotoImg ? '#F8D48C' : storyAccent,
          fontSize: bodySize,
          fontFamily: bodyFont,
        });
      }

      // Clean editorial footer above bottom safe zone
      ctx.shadowBlur = 0;
      ctx.fillStyle = withAlpha(fqInk, 0.78);
      ctx.font = `600 20px ${bodyFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(watermarkText, storyPadX, bottomSafeY);
      if (slide.photoCredit?.trim()) {
        ctx.textAlign = 'right';
        ctx.font = `500 18px ${bodyFont}`;
        ctx.fillText(slide.photoCredit.trim().slice(0, 42), width - storyPadX, bottomSafeY);
      }
      ctx.restore();
      return;
    }

    // 6. STORY: DIARY / BTS FOTO (Clean Full-Bleed Photo + Minimal Documentary Stamp)
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        height,
        slideOverrideBgHex || basePalette.bgTop,
        storyAccent
      );
    }

    // Ultra-gentle top & bottom edge polish so documentary stamp stays legible without dulling photo
    const diaryTopGrad = ctx.createLinearGradient(0, 0, 0, height * 0.28);
    diaryTopGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
    diaryTopGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = diaryTopGrad;
    ctx.fillRect(0, 0, width, height * 0.28);

    const diaryBotGrad = ctx.createLinearGradient(0, height * 0.74, 0, height);
    diaryBotGrad.addColorStop(0, 'rgba(0,0,0,0)');
    diaryBotGrad.addColorStop(1, 'rgba(0,0,0,0.44)');
    ctx.fillStyle = diaryBotGrad;
    ctx.fillRect(0, height * 0.74, width, height * 0.26);

    // Minimal documentary stamp top-left inside safe zone (ONLY shown when kicker is non-empty)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    if (storyKicker) {
      ctx.font = `700 18px "JetBrains Mono", monospace`;
      const stampW = Math.min(storyContentW, ctx.measureText(storyKicker).width + 38);
      drawRoundedRect(ctx, storyPadX, topSafeY, stampW, 40, 10);
      ctx.fillStyle = 'rgba(11, 21, 38, 0.52)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(storyKicker, storyPadX + 19, topSafeY + 20);
    }

    // Compact 1-2 line documentary caption just above bottom safe zone
    if (slide.headline.trim()) {
      const capSize = Math.round(32 * scaleMul.headline);
      ctx.font = `600 ${capSize}px ${bodyFont}`;
      const capLines = wrapTextLines(ctx, storyHeadline, storyContentW, 2);
      const capLineH = Math.round(capSize * 1.28);
      const capStartY = bottomSafeY - 38 - capLines.length * capLineH;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      capLines.forEach((line, i) => {
        ctx.fillText(line, storyPadX, capStartY + i * capLineH);
      });
    }

    ctx.font = `600 19px ${bodyFont}`;
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(watermarkText, storyPadX, bottomSafeY);
    if (slide.photoCredit?.trim()) {
      ctx.textAlign = 'right';
      ctx.font = `500 18px ${bodyFont}`;
      ctx.fillText(slide.photoCredit.trim().slice(0, 42), width - storyPadX, bottomSafeY);
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // NEW EDITORIAL TEMPLATE 1: KUTIPAN NARASUMBER (quote-speaker — Ref 1)
  // Top contextual photo (or brand textured header) + crisp white quote area
  // + large accent quote marks + optional speaker portrait cutout bottom-right
  // =========================================================================
  if (isQuoteSpeakerLayout) {
    const topH = Math.round(height * (aspectRatio === '4:5' ? 0.45 : 0.41));
    const quoteSurfaceHex = slideOverrideBgHex ?? '#FFFFFF';
    const quoteColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: quoteSurfaceHex,
      textTone: slide.textTone ?? 'auto',
    });
    const quoteBoldInk = quoteColors.titleColor;
    const quoteBodyInk = quoteColors.bodyColor;
    const warmAccent =
      getRelativeLuminance(basePalette.accent) > 0.25 ? basePalette.accent : '#F5D35C';

    // 1. Top visual zone (photo OR textured brand banner if no photo)
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, topH, 0, photoFocusY);
    } else {
      const topBannerHex =
        slideOverrideBgHex && getRelativeLuminance(slideOverrideBgHex) > 0.65
          ? resolveCarouselOverlayColor(activeBrand, 'brand-accent')
          : scrimHex || basePalette.bgTop;
      drawSoftFabricTexture(ctx, 0, 0, width, topH, topBannerHex, basePalette.accent);
      // Subtle editorial kicker inside top banner ONLY when user filled kicker
      ctx.save();
      const quoteTopKicker = (slide.kicker ?? '').trim().toUpperCase().slice(0, 38);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      if (quoteTopKicker) {
        ctx.font = `700 ${Math.round(20 * scaleMul.kicker)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = withAlpha(getContrastTextColor(topBannerHex), 0.85);
        ctx.fillText(quoteTopKicker, padX, Math.round(padY * 0.9));
      }
      if (slide.headline.trim()) {
        ctx.font = `800 ${Math.round(44 * scaleMul.headline)}px ${headingFont}`;
        ctx.fillStyle = getContrastTextColor(topBannerHex);
        const topLines = wrapTextLines(
          ctx,
          cleanSlideSentence(slide.headline),
          contentWidth * 0.9,
          3
        );
        const bannerHeadY = quoteTopKicker ? Math.round(topH * 0.34) : Math.round(topH * 0.24);
        topLines.forEach((ln, i) => {
          ctx.fillText(ln, padX, bannerHeadY + i * Math.round(52 * scaleMul.headline));
        });
      }
      ctx.restore();
    }

    // 2. Bottom editorial quote canvas (defaults to crisp #FFFFFF, adapts to Hitam / Brand Utama / Brand Terang!)
    ctx.fillStyle = quoteSurfaceHex;
    ctx.fillRect(0, topH, width, height - topH);

    // Subtle hairline at seam
    ctx.fillStyle = quoteColors.lineColor;
    ctx.fillRect(0, topH, width, 2);

    // 3. Optional Speaker Portrait (bottom-right, overlaps upward cleanly if transparent PNG cutout)
    const hasSpeakerPortrait = Boolean(secondaryPhotoImg);
    if (secondaryPhotoImg) {
      const hasAlphaCutout = imageHasTransparentCorners(secondaryPhotoImg);
      if (hasAlphaCutout) {
        // Authentic PNG cutout anchored bottom-right, subtly crossing above seam
        const maxPortraitW = Math.round(width * 0.49);
        const maxPortraitH = Math.round((height - topH) * 0.98);
        const imgW = secondaryPhotoImg.naturalWidth || secondaryPhotoImg.width || 1;
        const imgH = secondaryPhotoImg.naturalHeight || secondaryPhotoImg.height || 1;
        const scale = Math.min(maxPortraitW / imgW, maxPortraitH / imgH);
        const drawW = Math.round(imgW * scale);
        const drawH = Math.round(imgH * scale);
        const drawX = width - drawW + Math.round(width * 0.02);
        const drawY = height - drawH;
        ctx.save();
        ctx.drawImage(secondaryPhotoImg, drawX, drawY, drawW, drawH);
        ctx.restore();
      } else {
        // Opaque photo: sleek editorial rounded portrait frame on right
        const frameW = Math.round(width * 0.37);
        const frameH = Math.round((height - topH) * 0.68);
        const frameX = width - padX - frameW + 16;
        const frameY = topH + Math.round((height - topH) * 0.09);
        ctx.save();
        ctx.shadowColor = 'rgba(16, 44, 66, 0.18)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, frameX - 6, frameY - 6, frameW + 12, frameH + 12, 26);
        ctx.fill();
        ctx.restore();
        drawCoverImageInBox(ctx, secondaryPhotoImg, frameX, frameY, frameW, frameH, 20, 22);
        ctx.strokeStyle = withAlpha(warmAccent, 0.7);
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 20);
        ctx.stroke();
      }
    }

    // 4. Left editorial quotation block
    const quoteLeftX = padX;
    const quoteMaxW = hasSpeakerPortrait
      ? Math.round(width * 0.56 - padX)
      : contentWidth;

    // Large stylized quotation marks (“ ”) in warm accent gold
    const quoteMarkY = topH + Math.round((height - topH) * 0.075);
    ctx.save();
    ctx.fillStyle = warmAccent;
    ctx.font = `900 ${Math.round(134 * scaleMul.kicker)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('“', quoteLeftX - 8, quoteMarkY - 14);
    ctx.restore();

    // Assemble quote copy: optionally includes Sub Judul cleanly between Headline and Teks Penjelasan
    const richBody = preserveRichSlideText(slide.body);
    const richHeadline = preserveRichSlideText(slide.headline);
    const quoteParts: string[] = [];
    if (slidePhotoImg && richHeadline && (!richBody || !richBody.toLowerCase().includes(richHeadline.toLowerCase().slice(0, 18)))) {
      quoteParts.push(`**${richHeadline}**`);
    }
    if (slideSubheadline) {
      quoteParts.push(`*${slideSubheadline}*`);
    }
    if (richBody) {
      quoteParts.push(richBody);
    } else if (!slidePhotoImg && richHeadline && quoteParts.length === 0) {
      quoteParts.push(richHeadline);
    }
    const quoteCopyRaw =
      quoteParts.join('\n') ||
      'Tulis kutipan narasumber di isi slide. Gunakan **kata tebal** untuk penekanan.';

    const quoteStartY = quoteMarkY + Math.round(86 * scaleMul.kicker);
    const attributionReserveH = 190;
    const availQuoteH = Math.max(120, height - quoteStartY - attributionReserveH);
    const quoteTokens = tokenizeRichParagraph(quoteCopyRaw);

    let quoteSize = Math.round((hasSpeakerPortrait ? 31 : 36) * effectiveBodyScale);
    const minQuoteSize = Math.round(15 * scaleMul.minHeadlineMul);
    let wrappedQuote = wrapRichTokens(
      ctx,
      quoteTokens,
      quoteMaxW,
      quoteSize,
      bodyFont,
      28,
      '400',
      '800',
      '700'
    );
    while (
      quoteSize > minQuoteSize &&
      measureRichLinesHeight(wrappedQuote, Math.round(quoteSize * bodyLineHeightRatio)) > availQuoteH
    ) {
      quoteSize -= 2;
      wrappedQuote = wrapRichTokens(
        ctx,
        quoteTokens,
        quoteMaxW,
        quoteSize,
        bodyFont,
        28,
        '400',
        '800',
        '700'
      );
    }
    const quoteLH = Math.round(quoteSize * bodyLineHeightRatio);
    const quoteAlign = resolveBodyAlign('left');
    const quoteAnchorX = resolveBodyAnchorX(quoteAlign, quoteLeftX, quoteMaxW);
    const drawnQuoteEndY = drawRichWrappedLines(
      ctx,
      wrappedQuote,
      quoteAnchorX,
      quoteStartY,
      quoteLH,
      quoteAlign,
      quoteSize,
      bodyFont,
      {
        normal: quoteBodyInk,
        bold: quoteBoldInk,
        accentItalic: quoteColors.accentColor,
      },
      { normal: '400', bold: '800', italic: '700' }
    );

    // Speaker Name + thin yellow/accent underline + photo source credit
    const afterQuoteY = Math.min(height - 156, drawnQuoteEndY + 24);
    const speakerLabel =
      slide.speakerName?.trim() ||
      (slide.kicker?.trim() && slide.kicker.trim().toUpperCase() !== 'CAROUSEL'
        ? slide.kicker.trim()
        : activeBrand.brandName);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `italic 800 ${Math.round(26 * scaleMul.kicker)}px ${bodyFont}`;
    ctx.fillStyle = quoteBoldInk;
    ctx.fillText(speakerLabel.slice(0, 48), quoteLeftX, afterQuoteY);

    const ruleY = afterQuoteY + Math.round(36 * scaleMul.kicker);
    ctx.fillStyle = warmAccent;
    ctx.fillRect(quoteLeftX, ruleY, Math.min(quoteMaxW * 0.78, 340), 3.5);

    const creditText =
      slide.photoCredit?.trim() ||
      (slide.speakerName?.trim() ? `Image source : ${slide.speakerName.trim()}` : '');
    if (creditText) {
      ctx.font = `italic 400 18px ${bodyFont}`;
      ctx.fillStyle = quoteBodyInk;
      ctx.fillText(creditText.slice(0, 56), quoteLeftX, ruleY + 12);
    }
    ctx.restore();

    // 5. Clean editorial bottom footer
    drawBrandEditorialFooter({
      ctx,
      width,
      footerCenterY: height - Math.round(padY * 0.78),
      padX,
      activeBrand,
      watermarkText,
      bodyFont,
      logoImg,
      textColor: quoteBoldInk,
      subColor: quoteBodyInk,
      accentHex: warmAccent,
      slideIndex,
      badgeStyle: 'plain',
    });
    return;
  }

  // =========================================================================
  // NEW EDITORIAL TEMPLATE 4: HEADLINE STABILO (headline-highlight)
  // Full-bleed photo + adaptive editorial scrim + crisp top-left brand mark
  // + headline with solid stabilo highlight blocks + source line
  // Fully respects: Warna Latar Slide (all presets + custom), Kepekatan Gradasi,
  // Warna Tulisan (all presets), Posisi Teks (top/center/bottom), & Rata (left/center)
  // =========================================================================
  if (isHeadlineHighlightLayout) {
    const highlightBgHex = slideOverrideBgHex
      ? slideOverrideBgHex
      : slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : slide.overlayTone === 'brand-light'
          ? resolveCarouselOverlayColor(activeBrand, 'brand-light')
          : slide.overlayTone === 'dark-cinematic'
            ? '#0E141E'
            : basePalette.accent;

    const hlTextTone: VisualTextTone = slide.textTone ?? 'auto';
    const useLightScrim = hlTextTone === 'dark';
    const hlColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: useLightScrim ? '#F8F6F2' : '#0A1018',
      textTone: hlTextTone,
    });
    const plainHeadlineHex = hlColors.titleColor;
    const subLabelHex =
      hlTextTone === 'brand-accent'
        ? withAlpha(brandVisual.accentColor, 0.94)
        : hlColors.bodyColor;

    const autoHighlightTextHex =
      getRelativeLuminance(highlightBgHex) > 0.54 ? '#0F172A' : '#FFFFFF';
    const highlightTextHex =
      hlTextTone === 'auto'
        ? autoHighlightTextHex
        : Math.abs(
              getRelativeLuminance(plainHeadlineHex) - getRelativeLuminance(highlightBgHex)
            ) >= 0.14
          ? plainHeadlineHex
          : autoHighlightTextHex;

    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const hlPos: CarouselTextPosition = slide.textPosition ?? 'bottom';
    const hlCentered = slide.textAlign === 'center';

    // 1. Full-bleed background photo or refined editorial fabric fallback
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        height,
        slideOverrideBgHex || darkenHex(basePalette.bgTop, 0.45),
        highlightBgHex
      );
    }

    // Subtle top scrim so top-left white brand logo/mark stays crisp on bright skies
    const topVignette = ctx.createLinearGradient(0, 0, 0, Math.round(height * 0.22));
    topVignette.addColorStop(0, 'rgba(6, 10, 16, 0.46)');
    topVignette.addColorStop(1, 'rgba(6, 10, 16, 0)');
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, width, Math.round(height * 0.22));

    // Adaptive editorial scrim aligned with textPosition (top / center / bottom) & opacity slider
    const rawOp = typeof slide.overlayOpacity === 'number' ? overlayOpacityPct : 72;
    const scrimScale = rawOp <= 0 ? 0 : Math.max(0.25, Math.min(1.28, rawOp / 72));
    const scrimRgb = useLightScrim ? '248, 246, 242' : '6, 10, 16';
    const clampA = (a: number) =>
      Math.max(0, Math.min(0.96, Number((a * scrimScale).toFixed(3))));

    if (scrimScale > 0) {
      if (hlPos === 'top') {
        const scrimEndY = Math.round(height * (isWide ? 0.72 : 0.62));
        const topScrim = ctx.createLinearGradient(0, 0, 0, scrimEndY);
        topScrim.addColorStop(0, `rgba(${scrimRgb}, ${clampA(0.92)})`);
        topScrim.addColorStop(0.55, `rgba(${scrimRgb}, ${clampA(0.76)})`);
        topScrim.addColorStop(0.82, `rgba(${scrimRgb}, ${clampA(0.32)})`);
        topScrim.addColorStop(1, `rgba(${scrimRgb}, 0)`);
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, width, scrimEndY);
      } else if (hlPos === 'center') {
        const bandTopY = Math.round(height * 0.16);
        const bandBotY = Math.round(height * 0.86);
        const midScrim = ctx.createLinearGradient(0, bandTopY, 0, bandBotY);
        midScrim.addColorStop(0, `rgba(${scrimRgb}, 0)`);
        midScrim.addColorStop(0.24, `rgba(${scrimRgb}, ${clampA(0.58)})`);
        midScrim.addColorStop(0.5, `rgba(${scrimRgb}, ${clampA(0.84)})`);
        midScrim.addColorStop(0.76, `rgba(${scrimRgb}, ${clampA(0.58)})`);
        midScrim.addColorStop(1, `rgba(${scrimRgb}, 0)`);
        ctx.fillStyle = midScrim;
        ctx.fillRect(0, bandTopY, width, bandBotY - bandTopY);
      } else {
        const scrimStartY = Math.round(height * (isWide ? 0.28 : 0.4));
        const bottomScrim = ctx.createLinearGradient(0, scrimStartY, 0, height);
        bottomScrim.addColorStop(0, `rgba(${scrimRgb}, 0)`);
        bottomScrim.addColorStop(0.32, `rgba(${scrimRgb}, ${clampA(0.34)})`);
        bottomScrim.addColorStop(0.68, `rgba(${scrimRgb}, ${clampA(0.82)})`);
        bottomScrim.addColorStop(1, `rgba(${scrimRgb}, ${clampA(0.95)})`);
        ctx.fillStyle = bottomScrim;
        ctx.fillRect(0, scrimStartY, width, height - scrimStartY);
      }
    }

    // 2. Top-left crisp brand mark + optional top-right carousel counter
    const topPadX = Math.round(width * 0.068);
    const topPadY = Math.round(height * (isTall ? 0.08 : 0.055));
    const headerDarkText = useLightScrim && hlPos === 'top';
    ctx.save();
    if (!headerDarkText) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 2;
    }

    let markTextX = topPadX;
    if (logoImg) {
      const logoH = isWide ? 46 : 56;
      const { drawW } = drawContainedLogo(ctx, logoImg, topPadX, topPadY, 130, logoH);
      markTextX = topPadX + drawW + 14;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = headerDarkText ? '#162A47' : '#FFFFFF';
    ctx.font = `800 ${isWide ? 24 : 28}px ${bodyFont}`;
    ctx.fillText(activeBrand.brandName, markTextX, topPadY + (logoImg ? 4 : 0));

    ctx.fillStyle = headerDarkText ? 'rgba(22, 42, 71, 0.78)' : 'rgba(255, 255, 255, 0.85)';
    ctx.font = `600 ${isWide ? 14 : 16}px "JetBrains Mono", monospace`;
    ctx.fillText(
      watermarkText.toUpperCase().slice(0, 32),
      markTextX,
      topPadY + (logoImg ? 34 : 32)
    );

    if (totalSlides > 1) {
      const counterStr = `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
      ctx.textAlign = 'right';
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      ctx.fillStyle = headerDarkText ? 'rgba(22, 42, 71, 0.85)' : 'rgba(255, 255, 255, 0.9)';
      ctx.fillText(counterStr, width - topPadX, topPadY + 8);
    }
    ctx.restore();

    // 3. Editorial headline with solid stabilo highlight blocks (respects top/center/bottom & left/center)
    const textPadX = Math.round(width * 0.068);
    const maxTextW = width - textPadX * 2;
    const bottomPadY = Math.round(height * (isTall ? 0.14 : isWide ? 0.095 : 0.105));
    const topSafeY = topPadY + (logoImg ? 74 : 62) + Math.round(height * (isWide ? 0.04 : 0.032));

    const hlKickerText = (slide.kicker ?? '').trim().toUpperCase().slice(0, 34);
    const hlKickerSize = Math.round((isWide ? 19 : isTall ? 25 : 23) * scaleMul.kicker);
    const hlKickerBlockH = hlKickerText ? Math.round(hlKickerSize * 1.8) : 0;

    const sourceLineRaw =
      cleanSlideMultiline(slide.body) ||
      slide.photoCredit?.trim() ||
      '';

    const headTokens = tokenizeHighlightHeadline(
      slide.headline || activeBrand.brandName,
      'middle'
    );
    let headSize = Math.round((isWide ? 50 : isTall ? 64 : 58) * scaleMul.headline);
    const minHeadSize = Math.round(34 * scaleMul.minHeadlineMul);
    const headFontFamily =
      fontStyle === 'modern-sans'
        ? '"Playfair Display", Georgia, "Times New Roman", serif'
        : headingFont;
    let hlPadX = Math.round(headSize * 0.16);
    let wrappedHead = wrapHighlightTokens(
      ctx,
      headTokens,
      maxTextW,
      `700 ${headSize}px ${headFontFamily}`,
      4,
      hlPadX
    );
    while (headSize > minHeadSize && wrappedHead.length > 3 && headTokens.length <= 16) {
      headSize -= 3;
      hlPadX = Math.round(headSize * 0.16);
      wrappedHead = wrapHighlightTokens(
        ctx,
        headTokens,
        maxTextW,
        `700 ${headSize}px ${headFontFamily}`,
        4,
        hlPadX
      );
    }

    const headLH = Math.round(headSize * 1.24);
    const headBlockH = wrappedHead.length * headLH;
    const fittedHlSub = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((isWide ? 30 : isTall ? 42 : 38) * scaleMul.body),
      24,
      2
    );
    const hlSubGap = fittedHlSub.lines.length > 0 ? 14 : 0;
    const hlSubTotalH = fittedHlSub.lines.length > 0 ? hlSubGap + fittedHlSub.blockHeight : 0;

    const maxSourceH = Math.max(
      96,
      Math.min(
        Math.round(height * (isWide ? 0.34 : 0.42)),
        height - topSafeY - bottomPadY - hlKickerBlockH - headBlockH - hlSubTotalH - 22
      )
    );
    const fittedSource = fitParagraphBody(
      sourceLineRaw,
      maxTextW,
      maxSourceH,
      Math.round((isWide ? 28 : isTall ? 40 : 36) * effectiveBodyScale),
      23,
      '500'
    );
    const sourceSize = fittedSource.size;
    const sourceLH = fittedSource.lineHeight;
    const sourceLines = fittedSource.lines;
    const sourceBlockH = sourceLines.length > 0 ? fittedSource.blockHeight + 16 : 0;
    const totalBlockH = hlKickerBlockH + headBlockH + hlSubTotalH + sourceBlockH;
    const blockStartY =
      hlPos === 'top'
        ? topSafeY
        : hlPos === 'center'
          ? Math.max(topSafeY, Math.round((height - totalBlockH) / 2))
          : Math.max(topSafeY, height - bottomPadY - totalBlockH);
    const headStartY = blockStartY + hlKickerBlockH;

    if (hlKickerText) {
      ctx.save();
      if (!useLightScrim) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 8;
      }
      ctx.textAlign = hlCentered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${hlKickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = useLightScrim ? highlightBgHex : '#F8D48C';
      ctx.fillText(hlKickerText, hlCentered ? Math.round(width / 2) : textPadX, blockStartY);
      ctx.restore();
    }

    const headFontCss = `700 ${headSize}px ${headFontFamily}`;
    ctx.font = headFontCss;
    const spaceW = ctx.measureText(' ').width;
    const boxH = Math.round(headSize * 1.15);
    const boxOffsetY = Math.round(headSize * 0.05);

    wrappedHead.forEach((line, lineIdx) => {
      const lineY = headStartY + lineIdx * headLH;
      // Measure relative token offsets first so we can support left OR center alignment cleanly
      const relPositioned: Array<{
        tok: HighlightWordToken;
        relX: number;
        w: number;
      }> = [];
      let relCursor = 0;
      line.forEach((tok, idx) => {
        const w = ctx.measureText(tok.text).width;
        const prevHl = idx > 0 ? line[idx - 1].highlighted : false;
        if (idx > 0) {
          relCursor += spaceW;
          if (tok.highlighted && !prevHl) relCursor += hlPadX;
          if (!tok.highlighted && prevHl) relCursor += hlPadX;
        } else if (tok.highlighted) {
          relCursor += hlPadX;
        }
        relPositioned.push({ tok, relX: relCursor, w });
        relCursor += w;
      });
      const trailingHlPad =
        line.length > 0 && line[line.length - 1].highlighted ? hlPadX : 0;
      const lineTotalW = relCursor + trailingHlPad;
      const lineStartX = hlCentered
        ? Math.round((width - lineTotalW) / 2)
        : textPadX;
      const positioned = relPositioned.map((p) => ({
        tok: p.tok,
        x: lineStartX + p.relX,
        w: p.w,
      }));

      // Draw contiguous solid accent highlight blocks behind highlighted runs
      let i = 0;
      while (i < positioned.length) {
        if (!positioned[i].tok.highlighted) {
          i += 1;
          continue;
        }
        const runStart = positioned[i];
        let runEnd = positioned[i];
        while (i + 1 < positioned.length && positioned[i + 1].tok.highlighted) {
          i += 1;
          runEnd = positioned[i];
        }
        const rectX = runStart.x - hlPadX;
        const rectW = runEnd.x + runEnd.w - runStart.x + hlPadX * 2;
        ctx.save();
        ctx.fillStyle = highlightBgHex;
        drawRoundedRect(ctx, rectX, lineY - boxOffsetY, rectW, boxH, 3);
        ctx.fill();
        ctx.restore();
        i += 1;
      }

      // Draw text tokens sharply on top
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = headFontCss;
      positioned.forEach(({ tok, x }) => {
        ctx.save();
        if (tok.highlighted) {
          ctx.fillStyle = highlightTextHex;
        } else {
          if (!useLightScrim) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 2;
          }
          ctx.fillStyle = plainHeadlineHex;
        }
        ctx.fillText(tok.text, x, lineY);
        ctx.restore();
      });
    });

    // 4. Optional Sub Judul directly beneath Headline
    if (fittedHlSub.lines.length > 0) {
      const subY = headStartY + headBlockH + hlSubGap;
      ctx.save();
      if (!useLightScrim) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
        ctx.shadowBlur = 8;
      }
      ctx.textAlign = hlCentered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${fittedHlSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(plainHeadlineHex, 0.94);
      const subX = hlCentered ? Math.round(width / 2) : textPadX;
      fittedHlSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, subX, subY + idx * fittedHlSub.lineHeight);
      });
      ctx.restore();
    }

    // 5. Clean source / body copy right beneath Sub Judul (supports paragraphs, auto-fit & custom bodyAlign)
    if (sourceLines.length > 0) {
      const sourceY = headStartY + headBlockH + hlSubTotalH + 14;
      const srcAlign = resolveBodyAlign(hlCentered ? 'center' : 'left');
      const sourceX = resolveBodyAnchorX(srcAlign, textPadX, maxTextW, Math.round(width / 2));
      ctx.save();
      if (!useLightScrim) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 8;
      }
      ctx.textAlign = srcAlign;
      ctx.textBaseline = 'top';
      ctx.font = `500 ${sourceSize}px ${bodyFont}`;
      ctx.fillStyle = subLabelHex;
      drawMultilineText(
        ctx,
        sourceLines,
        sourceX,
        sourceY,
        sourceLH,
        height - Math.round(height * 0.03),
        {
          markerColor: useLightScrim ? highlightBgHex : '#F8D48C',
          fontSize: sourceSize,
          fontFamily: bodyFont,
        }
      );
      ctx.restore();
    }
    return;
  }

  // =========================================================================
  // VIRAL COVER HOOK TEMPLATE: COVER VIRAL HOOK (viral-hook)
  // Full-bleed authentic photo (Feed 1:1/4:5, Carousel Cover, TikTok/Reels 9:16)
  // + zero chrome clutter + clean adaptive dark gradient scrim
  // + ultra-bold dual-tone uppercase display typography (Signature Yellow #FFD600 + Pure White)
  // =========================================================================
  if (isViralHookLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const vhPos: CarouselTextPosition = slide.textPosition ?? 'center';
    const vhAlign: CarouselTextAlign = slide.textAlign ?? 'center';
    const vhCentered = vhAlign === 'center';

    // Resolve signature highlight color (default: Viral Yellow #FFD600, customizable via Warna Aksen / Custom)
    const defaultViralYellow = '#FFD600';
    let highlightHex = defaultViralYellow;
    if (
      (slide.slideBgTone === 'custom' || slide.overlayTone === 'custom') &&
      slide.overlayCustomColor
    ) {
      highlightHex = sanitizeHexColor(slide.overlayCustomColor, defaultViralYellow);
    } else if (
      slide.slideBgTone === 'brand-accent' ||
      (!slide.slideBgTone && slide.overlayTone === 'brand-light')
    ) {
      highlightHex = sanitizeHexColor(brandVisual.accentColor, defaultViralYellow);
    } else if (slide.slideBgTone === 'brand-primary') {
      highlightHex = sanitizeHexColor(brandVisual.primaryColor, defaultViralYellow);
    } else if (slide.slideBgTone === 'brand-soft') {
      highlightHex = sanitizeHexColor(brandVisual.secondaryColor, defaultViralYellow);
    }
    const whiteInk = '#FFFFFF';

    // Color order: Auto = Yellow->White at center/top (classic viral scene), White->Yellow at bottom (portrait fade)
    const vhTone: VisualTextTone = slide.textTone ?? 'auto';
    const yellowFirst =
      vhTone === 'light'
        ? false
        : vhTone === 'brand-accent' ||
            vhTone === 'brand-primary' ||
            vhTone === 'brand-secondary'
          ? true
          : vhPos !== 'bottom';
    const topBlockColor = yellowFirst ? highlightHex : whiteInk;
    const botBlockColor = yellowFirst ? whiteInk : highlightHex;

    // 1. Full-bleed edge-to-edge photo (or sleek dark documentary backdrop if no photo yet)
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
      fallbackGrad.addColorStop(0, '#18202B');
      fallbackGrad.addColorStop(0.55, '#0F151D');
      fallbackGrad.addColorStop(1, '#090C11');
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(0, 0, width, height);
      drawSoftFabricTexture(ctx, 0, 0, width, height, '#131922', highlightHex);
    }

    // Display font: heavy uppercase geometric sans (Montserrat 900) or Oswald 700 when cinema-condensed
    const vhFontFamily =
      fontStyle === 'cinema-condensed'
        ? '"Oswald", "Montserrat", sans-serif'
        : fontStyle === 'tech-modern'
          ? '"Space Grotesk", "Montserrat", sans-serif'
          : '"Montserrat", "Plus Jakarta Sans", sans-serif';
    const vhFontWeight = fontStyle === 'cinema-condensed' ? '700' : '900';

    const vhPadX = Math.round(width * (isTall ? 0.068 : 0.056));
    const vhMaxW = width - vhPadX * 2;
    const rawHead = (slide.headline || activeBrand.brandName).trim();
    const rawBody = (slide.body || '').trim();
    const hasExplicitMarkers = /\*\*[^*]+\*\*/.test(rawHead);

    // Split text into natural 2-tone blocks:
    // Priority 1: Explicit **phrase** inside headline
    // Priority 2: Explicit newline or "|" separator inside headline
    // Priority 3: Short subcopy (<= 90 chars) becomes stacked Part 2 in contrasting tone
    // Priority 4: Auto-split wrapped headline lines cleanly into top half vs bottom half
    type ViralTextLine = {
      tokens: Array<{ text: string; color: string }>;
      size: number;
      lineHeight: number;
      gapBefore?: number;
    };

    const drawLines: ViralTextLine[] = [];
    let longCaptionLines: BodyRenderLine[] = [];
    let longCaptionSize = Math.round((isWide ? 27 : isTall ? 36 : 34) * effectiveBodyScale);
    let longCaptionLH = Math.round(longCaptionSize * bodyLineHeightRatio);
    let longCaptionBlockH = 0;

    const fitViralCaption = (rawText: string) => {
      const cleaned = cleanSlideMultiline(rawText);
      if (!cleaned) return;
      const fitted = fitParagraphBody(
        cleaned,
        vhMaxW,
        Math.round(height * (isWide ? 0.32 : 0.38)),
        Math.round((isWide ? 27 : isTall ? 36 : 34) * effectiveBodyScale),
        23,
        '600'
      );
      longCaptionSize = fitted.size;
      longCaptionLH = fitted.lineHeight;
      longCaptionLines = fitted.lines;
      longCaptionBlockH = fitted.blockHeight;
    };
    const bodyHasNewline = /\r?\n/.test(rawBody);

    const fitPlainUppercaseBlock = (
      text: string,
      baseSize: number,
      minSize: number,
      maxLines: number
    ): { size: number; lines: string[] } => {
      const cleaned = text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
      if (!cleaned) return { size: baseSize, lines: [] };
      let size = baseSize;
      while (size >= minSize) {
        ctx.font = `${vhFontWeight} ${size}px ${vhFontFamily}`;
        const wrapped = wrapTextLines(ctx, cleaned, vhMaxW, maxLines + 2);
        const widest = wrapped.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 0);
        if (wrapped.length <= maxLines && widest <= vhMaxW) {
          return { size, lines: wrapped };
        }
        size -= 3;
      }
      ctx.font = `${vhFontWeight} ${minSize}px ${vhFontFamily}`;
      return { size: minSize, lines: wrapTextLines(ctx, cleaned, vhMaxW, maxLines) };
    };

    const baseHeroSize = Math.round(
      (isWide ? 74 : isTall ? 94 : aspectRatio === '4:5' ? 88 : 84) * scaleMul.headline
    );
    const minHeroSize = Math.round((isWide ? 38 : 42) * scaleMul.minHeadlineMul);

    if (hasExplicitMarkers) {
      // Manual **highlight** mode
      const tokens = tokenizeHighlightHeadline(rawHead, 'middle');
      let size = baseHeroSize;
      let wrapped = wrapHighlightTokens(
        ctx,
        tokens,
        vhMaxW,
        `${vhFontWeight} ${size}px ${vhFontFamily}`,
        4,
        0
      );
      while (size > minHeroSize && wrapped.length > 3) {
        size -= 4;
        wrapped = wrapHighlightTokens(
          ctx,
          tokens,
          vhMaxW,
          `${vhFontWeight} ${size}px ${vhFontFamily}`,
          4,
          0
        );
      }
      const lh = Math.round(size * 1.05);
      wrapped.forEach((lineTokens) => {
        drawLines.push({
          tokens: lineTokens.map((t) => ({
            text: t.text,
            color: t.highlighted ? highlightHex : whiteInk,
          })),
          size,
          lineHeight: lh,
        });
      });

      if (slideSubheadline) {
        const part2Base = Math.max(minHeroSize - 4, Math.round(size * 0.78));
        const fit2 = fitPlainUppercaseBlock(
          slideSubheadline,
          part2Base,
          Math.round(28 * scaleMul.minHeadlineMul),
          2
        );
        fit2.lines.forEach((ln, idx) => {
          drawLines.push({
            tokens: [{ text: ln, color: whiteInk }],
            size: fit2.size,
            lineHeight: Math.round(fit2.size * 1.06),
            gapBefore: idx === 0 ? Math.round(size * 0.14) : 0,
          });
        });
        if (rawBody) {
          fitViralCaption(rawBody);
        }
      } else if (rawBody) {
        if (rawBody.length <= 90 && !bodyHasNewline) {
          const part2Base = Math.max(minHeroSize - 4, Math.round(size * 0.78));
          const fit2 = fitPlainUppercaseBlock(rawBody, part2Base, Math.round(30 * scaleMul.minHeadlineMul), 2);
          fit2.lines.forEach((ln, idx) => {
            drawLines.push({
              tokens: [{ text: ln, color: whiteInk }],
              size: fit2.size,
              lineHeight: Math.round(fit2.size * 1.06),
              gapBefore: idx === 0 ? Math.round(size * 0.14) : 0,
            });
          });
        } else {
          fitViralCaption(rawBody);
        }
      }
    } else {
      // Check for explicit newline or "|" split in headline, OR explicit slideSubheadline, OR short single-line subcopy as Part 2
      const explicitSplit = rawHead
        .split(/\r?\n|\s*\|\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      const hasShortSubcopy = rawBody.length > 0 && rawBody.length <= 92 && !bodyHasNewline;

      let part1Text = '';
      let part2Text = '';
      if (slideSubheadline) {
        part1Text = rawHead;
        part2Text = slideSubheadline;
        if (rawBody.length > 0) {
          fitViralCaption(rawBody);
        }
      } else if (explicitSplit.length >= 2) {
        part1Text = explicitSplit[0];
        part2Text = explicitSplit.slice(1).join(' ');
        if (rawBody.length > 0) {
          fitViralCaption(rawBody);
        }
      } else if (hasShortSubcopy) {
        part1Text = rawHead;
        part2Text = rawBody;
      } else {
        part1Text = rawHead;
        if (rawBody.length > 0) {
          fitViralCaption(rawBody);
        }
      }

      if (part2Text) {
        // Two-part stacked viral cover (Part 1 = topBlockColor, Part 2 = botBlockColor)
        const p1WordCount = part1Text.split(/\s+/).filter(Boolean).length;
        const p2WordCount = part2Text.split(/\s+/).filter(Boolean).length;
        const fit1 = fitPlainUppercaseBlock(
          part1Text,
          p1WordCount <= 2 ? Math.round(baseHeroSize * 1.06) : baseHeroSize,
          minHeroSize,
          p1WordCount <= 4 ? 2 : 3
        );
        // Slightly refine Part 2 optical size (Card 1 & Card 3 look: crisp 0.76-0.88x contrast, or equal if short)
        const p2Ratio =
          p2WordCount <= 3 && part2Text.length <= part1Text.length + 4 ? 0.92 : 0.78;
        const p2Base = Math.max(
          Math.round(36 * scaleMul.minHeadlineMul),
          Math.round(fit1.size * p2Ratio)
        );
        const fit2 = fitPlainUppercaseBlock(
          part2Text,
          p2Base,
          Math.round(30 * scaleMul.minHeadlineMul),
          p2WordCount <= 5 ? 2 : 3
        );

        fit1.lines.forEach((ln) => {
          drawLines.push({
            tokens: [{ text: ln, color: topBlockColor }],
            size: fit1.size,
            lineHeight: Math.round(fit1.size * 1.04),
          });
        });
        fit2.lines.forEach((ln, idx) => {
          drawLines.push({
            tokens: [{ text: ln, color: botBlockColor }],
            size: fit2.size,
            lineHeight: Math.round(fit2.size * 1.06),
            gapBefore: idx === 0 ? Math.round(fit1.size * 0.1) : 0,
          });
        });
      } else {
        // Single-field auto-split into two contrasting color halves
        const fitSingle = fitPlainUppercaseBlock(part1Text, baseHeroSize, minHeroSize, 4);
        if (fitSingle.lines.length === 1) {
          const words = fitSingle.lines[0].split(/\s+/).filter(Boolean);
          if (words.length >= 2) {
            const splitIdx = Math.ceil(words.length / 2);
            drawLines.push({
              tokens: [
                { text: words.slice(0, splitIdx).join(' '), color: topBlockColor },
                { text: words.slice(splitIdx).join(' '), color: botBlockColor },
              ],
              size: fitSingle.size,
              lineHeight: Math.round(fitSingle.size * 1.05),
            });
          } else {
            drawLines.push({
              tokens: [{ text: fitSingle.lines[0], color: topBlockColor }],
              size: fitSingle.size,
              lineHeight: Math.round(fitSingle.size * 1.05),
            });
          }
        } else {
          const splitLineIdx = Math.ceil(fitSingle.lines.length / 2);
          fitSingle.lines.forEach((ln, idx) => {
            const isTopHalf = idx < splitLineIdx;
            const lineSize = isTopHalf
              ? fitSingle.size
              : Math.max(Math.round(34 * scaleMul.minHeadlineMul), Math.round(fitSingle.size * 0.94));
            drawLines.push({
              tokens: [{ text: ln, color: isTopHalf ? topBlockColor : botBlockColor }],
              size: lineSize,
              lineHeight: Math.round(lineSize * 1.05),
              gapBefore: idx === splitLineIdx ? Math.round(fitSingle.size * 0.06) : 0,
            });
          });
        }
      }
    }

    // Calculate total text block height
    const headlineBlockH = drawLines.reduce(
      (acc, l) => acc + (l.gapBefore ?? 0) + l.lineHeight,
      0
    );
    const captionGap = longCaptionLines.length > 0 ? Math.round(height * 0.018) : 0;
    const captionBlockH =
      longCaptionLines.length > 0 ? captionGap + longCaptionBlockH : 0;
    const totalBlockH = headlineBlockH + captionBlockH;

    // Safe vertical positioning (respects TikTok/Reels 9:16 caption zone & IG Profile Grid crop!)
    const topSafeY = Math.round(height * (isTall ? 0.16 : isWide ? 0.1 : 0.08));
    const bottomSafePad = Math.round(height * (isTall ? 0.235 : isWide ? 0.1 : 0.075));
    const blockStartY =
      vhPos === 'top'
        ? topSafeY
        : vhPos === 'bottom'
          ? Math.max(topSafeY, height - bottomSafePad - totalBlockH)
          : Math.max(topSafeY, Math.round((height - totalBlockH) / 2));
    const blockCenterY = blockStartY + totalBlockH / 2;

    // 2. Clean Adaptive Atmospheric Scrim (preserves natural photo color, maximizes text pop)
    const rawOp = typeof slide.overlayOpacity === 'number' ? overlayOpacityPct : 65;
    const scrimScale = rawOp <= 0 ? 0 : Math.max(0.2, Math.min(1.38, rawOp / 65));
    const clampA = (a: number) =>
      Math.max(0, Math.min(0.95, Number((a * scrimScale).toFixed(3))));

    if (scrimScale > 0) {
      if (vhPos === 'bottom') {
        // Card 2 portrait fade: top half stays 100% clear, smooth rich dark gradient rising from bottom
        const fadeStartY = Math.max(
          Math.round(height * 0.34),
          Math.round(blockStartY - height * 0.16)
        );
        const botGrad = ctx.createLinearGradient(0, fadeStartY, 0, height);
        botGrad.addColorStop(0, 'rgba(5, 7, 11, 0)');
        botGrad.addColorStop(0.28, `rgba(5, 7, 11, ${clampA(0.32)})`);
        botGrad.addColorStop(0.62, `rgba(5, 7, 11, ${clampA(0.78)})`);
        botGrad.addColorStop(1, `rgba(5, 7, 11, ${clampA(0.93)})`);
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, fadeStartY, width, height - fadeStartY);
      } else if (vhPos === 'top') {
        const fadeEndY = Math.min(
          Math.round(height * 0.72),
          Math.round(blockStartY + totalBlockH + height * 0.18)
        );
        const topGrad = ctx.createLinearGradient(0, 0, 0, fadeEndY);
        topGrad.addColorStop(0, `rgba(5, 7, 11, ${clampA(0.88)})`);
        topGrad.addColorStop(0.5, `rgba(5, 7, 11, ${clampA(0.68)})`);
        topGrad.addColorStop(0.82, `rgba(5, 7, 11, ${clampA(0.22)})`);
        topGrad.addColorStop(1, 'rgba(5, 7, 11, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, width, fadeEndY);
      } else {
        // Card 1 & Card 3 centered viral hook: gentle overall contrast wash + smooth centered dark haze band
        ctx.fillStyle = `rgba(5, 7, 11, ${clampA(0.16)})`;
        ctx.fillRect(0, 0, width, height);

        const halfBand = Math.max(Math.round(totalBlockH * 0.95), Math.round(height * 0.24));
        const bandTopY = Math.max(0, Math.round(blockCenterY - halfBand));
        const bandBotY = Math.min(height, Math.round(blockCenterY + halfBand));
        const midGrad = ctx.createLinearGradient(0, bandTopY, 0, bandBotY);
        midGrad.addColorStop(0, 'rgba(5, 7, 11, 0)');
        midGrad.addColorStop(0.26, `rgba(5, 7, 11, ${clampA(0.46)})`);
        midGrad.addColorStop(0.5, `rgba(5, 7, 11, ${clampA(0.66)})`);
        midGrad.addColorStop(0.74, `rgba(5, 7, 11, ${clampA(0.46)})`);
        midGrad.addColorStop(1, 'rgba(5, 7, 11, 0)');
        ctx.fillStyle = midGrad;
        ctx.fillRect(0, bandTopY, width, bandBotY - bandTopY);
      }
    }

    // 3. Draw ultra-bold dual-tone typography with crisp dark edge + drop shadow
    let cursorY = blockStartY;
    ctx.textBaseline = 'top';
    drawLines.forEach((ln) => {
      cursorY += ln.gapBefore ?? 0;
      const fontCss = `${vhFontWeight} ${ln.size}px ${vhFontFamily}`;
      ctx.font = fontCss;
      const spaceW = ctx.measureText(' ').width;
      const totalLineW = ln.tokens.reduce(
        (acc, t, idx) => acc + (idx > 0 ? spaceW : 0) + ctx.measureText(t.text).width,
        0
      );
      let cursorX = vhCentered ? Math.round((width - totalLineW) / 2) : vhPadX;
      ctx.textAlign = 'left';

      ln.tokens.forEach((tok, idx) => {
        if (idx > 0) cursorX += spaceW;
        const tokW = ctx.measureText(tok.text).width;

        // Pass 1: Deep tight drop shadow + crisp subtle dark stroke for razor-sharp photo separation
        ctx.save();
        ctx.font = fontCss;
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = Math.max(4, Math.round(ln.size * 0.085));
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.86)';
        ctx.shadowBlur = Math.round(ln.size * 0.24);
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = Math.max(3, Math.round(ln.size * 0.065));
        ctx.strokeText(tok.text, cursorX, cursorY);
        ctx.restore();

        // Pass 2: Pure razor-sharp solid fill on top
        ctx.save();
        ctx.font = fontCss;
        ctx.fillStyle = tok.color;
        ctx.fillText(tok.text, cursorX, cursorY);
        ctx.restore();

        cursorX += tokW;
      });
      cursorY += ln.lineHeight;
    });

    // Optional readable multi-paragraph subtitle when slide has narrative body (>92 chars or contains newlines)
    if (longCaptionLines.length > 0) {
      const capStartY = cursorY + captionGap;
      const capAlign = resolveBodyAlign(vhCentered ? 'center' : 'left');
      const capX = resolveBodyAnchorX(capAlign, vhPadX, vhMaxW, Math.round(width / 2));
      ctx.save();
      ctx.font = `600 ${longCaptionSize}px ${bodyFont}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.textAlign = capAlign;
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 2;
      drawMultilineText(
        ctx,
        longCaptionLines,
        capX,
        capStartY,
        longCaptionLH,
        height - Math.round(height * 0.05),
        {
          markerColor: highlightHex,
          fontSize: longCaptionSize,
          fontFamily: bodyFont,
        }
      );
      ctx.restore();
    }

    // Optional discreet bottom credit ONLY if user explicitly typed photoCredit
    const explicitCredit = slide.photoCredit?.trim();
    if (explicitCredit) {
      ctx.save();
      ctx.font = `600 ${isWide ? 14 : 16}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 6;
      ctx.fillText(
        explicitCredit.slice(0, 48),
        Math.round(width / 2),
        height - Math.round(height * (isTall ? 0.045 : 0.028))
      );
      ctx.restore();
    }
    return;
  }

  // =========================================================================
  // NEW EDITORIAL TEMPLATE 5: EDITORIAL FADE BAWAH (editorial-fade)
  // Crisp editorial canvas with 2-side rubric header + accent-led bold headline
  // + readable editorial paragraph + full-width photo with seamless feathered fade
  // Fully respects: Warna Latar Slide, Warna Tulisan, Posisi Teks (top/center/bottom), & Rata
  // =========================================================================
  if (isEditorialFadeLayout) {
    const surfaceHex = slideOverrideBgHex ?? '#FFFFFF';
    const isLightSurface = getRelativeLuminance(surfaceHex) > 0.56;
    const rawAccent =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const accentHex =
      isLightSurface && getRelativeLuminance(rawAccent) > 0.52
        ? darkenHex(rawAccent, 0.72)
        : rawAccent;
    const titleHex = surfaceTextColors.titleColor;
    const bodyHex = hasTextToneOverride
      ? slide.textTone === 'brand-accent'
        ? accentHex
        : surfaceTextColors.bodyColor
      : isLightSurface
        ? '#1E293B'
        : surfaceTextColors.bodyColor;
    const mutedHex = isLightSurface
      ? '#64748B'
      : 'rgba(255, 255, 255, 0.72)';

    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const efPos: CarouselTextPosition = slide.textPosition ?? 'top';
    const efCentered = slide.textAlign === 'center';
    const ePadX = Math.round(width * 0.064);
    const eMaxW = width - ePadX * 2;
    const topBarY = Math.round(height * (isTall ? 0.07 : isWide ? 0.055 : 0.045));

    // 1. Clean editorial surface
    ctx.fillStyle = surfaceHex;
    ctx.fillRect(0, 0, width, height);

    // Measure headline & body first so we can position cleanly for top / center / bottom
    const headTokens = tokenizeHighlightHeadline(
      slide.headline || activeBrand.brandName,
      'opening'
    );
    let headSize = Math.round((isWide ? 48 : isTall ? 68 : 64) * scaleMul.headline);
    const minHeadSize = Math.round(36 * scaleMul.minHeadlineMul);
    let wrappedHead = wrapHighlightTokens(
      ctx,
      headTokens,
      eMaxW,
      `700 ${headSize}px ${headingFont}`,
      isWide ? 3 : 4
    );
    while (headSize > minHeadSize && wrappedHead.length > (isWide ? 2 : 4)) {
      headSize -= 3;
      wrappedHead = wrapHighlightTokens(
        ctx,
        headTokens,
        eMaxW,
        `700 ${headSize}px ${headingFont}`,
        isWide ? 3 : 4
      );
    }
    const headLH = Math.round(headSize * 1.16);
    const headBlockH = wrappedHead.length * headLH;

    const fittedEfSub = fitSubheadline(
      slideSubheadline,
      eMaxW,
      Math.round((isWide ? 28 : isTall ? 40 : 36) * scaleMul.body),
      23,
      2
    );
    const efSubGap = fittedEfSub.lines.length > 0 ? Math.round(height * 0.013) : 0;
    const efSubTotalH = fittedEfSub.lines.length > 0 ? efSubGap + fittedEfSub.blockHeight : 0;

    const bodyText = cleanSlideMultiline(slide.body);
    const bodyGap = Math.round(height * (fittedEfSub.lines.length > 0 ? 0.015 : 0.022));
    const maxAllowedTextH = Math.round(height * (isWide ? 0.54 : 0.60));
    const maxAllowedBodyH = Math.max(108, maxAllowedTextH - headBlockH - efSubTotalH - bodyGap);
    const fittedEfBody = fitParagraphBody(
      bodyText,
      eMaxW,
      maxAllowedBodyH,
      Math.round((isWide ? 27 : isTall ? 38 : 35) * effectiveBodyScale),
      23,
      '500'
    );
    const bodySize = fittedEfBody.size;
    const bodyLH = fittedEfBody.lineHeight;
    const bodyLines = fittedEfBody.lines;
    const bodyBlockH = fittedEfBody.blockHeight;
    const totalCopyH =
      headBlockH + efSubTotalH + (bodyLines.length > 0 ? bodyGap + bodyBlockH : 0);
    const efBodyAlign = resolveBodyAlign(efCentered ? 'center' : 'left');
    const efBodyX = resolveBodyAnchorX(efBodyAlign, ePadX, eMaxW, Math.round(width / 2));

    const isPhotoTopMode = efPos === 'bottom';

    if (isPhotoTopMode) {
      // Flipped editorial fade: photo at top fading smoothly down into clean bottom editorial copy
      const bottomPad = Math.round(height * (isTall ? 0.11 : isWide ? 0.085 : 0.095));
      const headStartY = Math.max(
        Math.round(height * 0.32),
        height - bottomPad - totalCopyH
      );
      const photoH = Math.min(Math.round(height * 0.56), headStartY + Math.round(height * 0.03));

      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, photoH, 0, photoFocusY);
      } else {
        drawSoftFabricTexture(
          ctx,
          0,
          0,
          width,
          photoH,
          darkenHex(basePalette.bgBottom, 0.78),
          accentHex
        );
      }

      // Subtle top vignette for crisp white brand header over top photo
      const topPhotoVig = ctx.createLinearGradient(0, 0, 0, Math.round(height * 0.16));
      topPhotoVig.addColorStop(0, 'rgba(6, 10, 16, 0.56)');
      topPhotoVig.addColorStop(1, 'rgba(6, 10, 16, 0)');
      ctx.fillStyle = topPhotoVig;
      ctx.fillRect(0, 0, width, Math.round(height * 0.16));

      // Feathered bottom melt gradient into surfaceHex
      const fadeH = Math.round(photoH * 0.48);
      const fadeStartY = Math.max(0, photoH - fadeH);
      const featherGrad = ctx.createLinearGradient(0, fadeStartY, 0, photoH + Math.round(height * 0.015));
      featherGrad.addColorStop(0, withAlpha(surfaceHex, 0));
      featherGrad.addColorStop(0.28, withAlpha(surfaceHex, 0.22));
      featherGrad.addColorStop(0.62, withAlpha(surfaceHex, 0.72));
      featherGrad.addColorStop(0.86, withAlpha(surfaceHex, 0.96));
      featherGrad.addColorStop(1, withAlpha(surfaceHex, 1));
      ctx.fillStyle = featherGrad;
      ctx.fillRect(0, fadeStartY, width, photoH - fadeStartY + Math.round(height * 0.02));

      // Top header over photo
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      let brandLeftX = ePadX;
      if (logoImg) {
        const logoH = isWide ? 40 : 48;
        const { drawW } = drawContainedLogo(ctx, logoImg, ePadX, topBarY, 110, logoH);
        brandLeftX = ePadX + drawW + 12;
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${isWide ? 24 : 28}px ${bodyFont}`;
      ctx.fillText(activeBrand.brandName, brandLeftX, topBarY);
      ctx.font = `700 ${isWide ? 12 : 14}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillText(watermarkText.toUpperCase().slice(0, 32), brandLeftX, topBarY + (isWide ? 28 : 33));
      if (totalSlides > 1) {
        ctx.textAlign = 'right';
        ctx.font = `600 ${isWide ? 22 : 26}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(slideIndex + 1).padStart(2, '0'), width - ePadX, topBarY + 6);
      }
      ctx.restore();

      // Headline & body in clean bottom surface
      const headFontCss = `700 ${headSize}px ${headingFont}`;
      ctx.font = headFontCss;
      const headSpaceW = ctx.measureText(' ').width;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrappedHead.forEach((line, lineIdx) => {
        const lineW = line.reduce(
          (acc, tok, idx) => acc + (idx > 0 ? headSpaceW : 0) + ctx.measureText(tok.text).width,
          0
        );
        let cx = efCentered ? Math.round((width - lineW) / 2) : ePadX;
        const ly = headStartY + lineIdx * headLH;
        line.forEach((tok, idx) => {
          if (idx > 0) cx += headSpaceW;
          ctx.fillStyle = tok.highlighted ? accentHex : titleHex;
          ctx.fillText(tok.text, cx, ly);
          cx += ctx.measureText(tok.text).width;
        });
      });

      if (fittedEfSub.lines.length > 0) {
        const subY = headStartY + headBlockH + efSubGap;
        ctx.fillStyle = withAlpha(titleHex, 0.88);
        ctx.font = `700 ${fittedEfSub.size}px ${bodyFont}`;
        ctx.textAlign = efCentered ? 'center' : 'left';
        const subX = efCentered ? Math.round(width / 2) : ePadX;
        fittedEfSub.lines.forEach((ln, idx) => {
          ctx.fillText(ln, subX, subY + idx * fittedEfSub.lineHeight);
        });
      }

      if (bodyLines.length > 0) {
        const bodyStartY = headStartY + headBlockH + efSubTotalH + bodyGap;
        ctx.fillStyle = bodyHex;
        ctx.font = `400 ${bodySize}px ${bodyFont}`;
        ctx.textAlign = efBodyAlign;
        drawMultilineText(
          ctx,
          bodyLines,
          efBodyX,
          bodyStartY,
          bodyLH,
          height - Math.round(height * 0.03),
          {
            markerColor: accentHex,
            fontSize: bodySize,
            fontFamily: bodyFont,
          }
        );
      }
      return;
    }

    // Standard top / center editorial mode: 2-side editorial header top + copy + feathered photo bottom
    ctx.save();
    let brandLeftX = ePadX;
    if (logoImg) {
      const logoH = isWide ? 40 : 48;
      const { drawW } = drawContainedLogo(ctx, logoImg, ePadX, topBarY, 110, logoH);
      brandLeftX = ePadX + drawW + 12;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = accentHex;
    ctx.font = `800 ${isWide ? 24 : 28}px ${bodyFont}`;
    ctx.fillText(activeBrand.brandName, brandLeftX, topBarY);
    ctx.font = `700 ${isWide ? 12 : 14}px "JetBrains Mono", monospace`;
    ctx.fillStyle = mutedHex;
    ctx.fillText(watermarkText.toUpperCase().slice(0, 32), brandLeftX, topBarY + (isWide ? 28 : 33));

    const rubricRight = (slide.speakerName?.trim() || '').slice(0, 34);
    const kickerRight =
      slide.kicker?.trim() && slide.kicker.trim().toUpperCase() !== 'CAROUSEL'
        ? slide.kicker.trim().slice(0, 28)
        : '';
    if (rubricRight || kickerRight) {
      ctx.textAlign = 'right';
      if (rubricRight && kickerRight && rubricRight.toLowerCase() !== kickerRight.toLowerCase()) {
        ctx.font = `500 ${isWide ? 14 : 16}px ${bodyFont}`;
        ctx.fillStyle = mutedHex;
        ctx.fillText(kickerRight, width - ePadX, topBarY + 2);
        ctx.font = `800 ${isWide ? 18 : 22}px ${headingFont}`;
        ctx.fillStyle = titleHex;
        ctx.fillText(rubricRight, width - ePadX, topBarY + (isWide ? 20 : 23));
      } else {
        const singleTag = rubricRight || kickerRight;
        ctx.font = `800 ${isWide ? 18 : 22}px ${headingFont}`;
        ctx.fillStyle = titleHex;
        ctx.fillText(singleTag.toUpperCase(), width - ePadX, topBarY + 6);
      }
    }
    ctx.restore();

    const baseHeadStartY = topBarY + Math.round(height * (isWide ? 0.11 : isTall ? 0.068 : 0.088));
    const headStartY =
      efPos === 'center'
        ? Math.min(
            Math.round(height * 0.24),
            baseHeadStartY + Math.round(height * 0.048)
          )
        : baseHeadStartY;

    const headFontCss = `700 ${headSize}px ${headingFont}`;
    ctx.font = headFontCss;
    const headSpaceW = ctx.measureText(' ').width;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    wrappedHead.forEach((line, lineIdx) => {
      const lineW = line.reduce(
        (acc, tok, idx) => acc + (idx > 0 ? headSpaceW : 0) + ctx.measureText(tok.text).width,
        0
      );
      let cx = efCentered ? Math.round((width - lineW) / 2) : ePadX;
      const ly = headStartY + lineIdx * headLH;
      line.forEach((tok, idx) => {
        if (idx > 0) cx += headSpaceW;
        ctx.fillStyle = tok.highlighted ? accentHex : titleHex;
        ctx.fillText(tok.text, cx, ly);
        cx += ctx.measureText(tok.text).width;
      });
    });

    let bodyBottomY = headStartY + headBlockH;
    if (fittedEfSub.lines.length > 0) {
      const subY = headStartY + headBlockH + efSubGap;
      ctx.fillStyle = withAlpha(titleHex, 0.88);
      ctx.font = `700 ${fittedEfSub.size}px ${bodyFont}`;
      ctx.textAlign = efCentered ? 'center' : 'left';
      const subX = efCentered ? Math.round(width / 2) : ePadX;
      fittedEfSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, subX, subY + idx * fittedEfSub.lineHeight);
      });
      bodyBottomY = subY + fittedEfSub.blockHeight;
    }

    const bodyStartY = headStartY + headBlockH + efSubTotalH + bodyGap;
    if (bodyLines.length > 0) {
      ctx.fillStyle = bodyHex;
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.textAlign = efBodyAlign;
      bodyBottomY = drawMultilineText(
        ctx,
        bodyLines,
        efBodyX,
        bodyStartY,
        bodyLH,
        Math.round(height * 0.76),
        {
          markerColor: accentHex,
          fontSize: bodySize,
          fontFamily: bodyFont,
        }
      );
    }

    // 5. Full-width bottom photo with seamless feathered top gradient fade into surfaceHex
    const photoTopY = Math.max(
      Math.round(height * (isWide ? 0.52 : 0.54)),
      Math.min(Math.round(height * 0.74), bodyBottomY + Math.round(height * 0.014))
    );
    const photoH = height - photoTopY;

    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, photoTopY, width, photoH, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        photoTopY,
        width,
        photoH,
        darkenHex(basePalette.bgBottom, 0.78),
        accentHex
      );
    }

    // Feathered top melt gradient so photo emerges softly from text surface
    const fadeOverlapTop = Math.round(height * 0.015);
    const fadeStartY = Math.max(0, photoTopY - fadeOverlapTop);
    const fadeH = Math.round(photoH * 0.44) + fadeOverlapTop;
    const featherGrad = ctx.createLinearGradient(0, fadeStartY, 0, fadeStartY + fadeH);
    featherGrad.addColorStop(0, withAlpha(surfaceHex, 1));
    featherGrad.addColorStop(0.24, withAlpha(surfaceHex, 0.94));
    featherGrad.addColorStop(0.55, withAlpha(surfaceHex, 0.52));
    featherGrad.addColorStop(0.8, withAlpha(surfaceHex, 0.14));
    featherGrad.addColorStop(1, withAlpha(surfaceHex, 0));
    ctx.fillStyle = featherGrad;
    ctx.fillRect(0, fadeStartY, width, fadeH);

    // Subtle bottom dark edge vignette for crisp white credit & slide number
    const footVigH = Math.round(height * 0.11);
    const footVig = ctx.createLinearGradient(0, height - footVigH, 0, height);
    footVig.addColorStop(0, 'rgba(6, 10, 16, 0)');
    footVig.addColorStop(1, 'rgba(6, 10, 16, 0.64)');
    ctx.fillStyle = footVig;
    ctx.fillRect(0, height - footVigH, width, footVigH);

    // 6. Bottom-left subtle credit + bottom-right crisp slide number
    const footY = height - Math.round(height * (isTall ? 0.055 : 0.032));
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 8;
    ctx.textBaseline = 'bottom';

    const creditText = (slide.photoCredit?.trim() || watermarkText).slice(0, 46);
    ctx.textAlign = 'left';
    ctx.font = `500 ${isWide ? 16 : 18}px ${bodyFont}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(creditText, ePadX, footY);

    if (totalSlides > 1) {
      ctx.textAlign = 'right';
      ctx.font = `500 ${isWide ? 28 : 34}px ${bodyFont}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(slideIndex + 1).padStart(2, '0'), width - ePadX, footY + 4);
    } else if (slide.photoCredit?.trim() && watermarkText) {
      ctx.textAlign = 'right';
      ctx.font = `600 ${isWide ? 16 : 18}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(watermarkText, width - ePadX, footY);
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE A: MAGAZINE COVER (magazine-cover)
  // Forbes / Kinfolk-inspired modern editorial cover: full-bleed subject photo,
  // crisp top masthead bar, oversized display title across upper frame,
  // and unobstructed middle portrait with clean bottom teaser & footer.
  // =========================================================================
  if (isMagazineCoverLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const mPadX = Math.round(width * 0.064);
    const mMaxW = width - mPadX * 2;
    const mcPos: CarouselTextPosition = slide.textPosition ?? 'top';
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;

    // 1. Full-bleed photo or deep luxury texture
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        height,
        darkenHex(slideOverrideBgHex ?? basePalette.bgTop, 0.72),
        accentHex
      );
    }

    // 2. Adaptive editorial scrims aligned with mcPos ('top' | 'center' | 'bottom')
    const rawOp = typeof slide.overlayOpacity === 'number' ? overlayOpacityPct : 72;
    const scrimScale = rawOp <= 0 ? 0 : Math.max(0.25, Math.min(1.25, rawOp / 72));
    const clampA = (a: number) =>
      Math.max(0, Math.min(0.95, Number((a * scrimScale).toFixed(3))));

    if (scrimScale > 0) {
      if (mcPos === 'top') {
        const topScrimH = Math.round(height * (isWide ? 0.44 : 0.38));
        const topGrad = ctx.createLinearGradient(0, 0, 0, topScrimH);
        topGrad.addColorStop(0, `rgba(8, 13, 24, ${clampA(0.84)})`);
        topGrad.addColorStop(0.55, `rgba(8, 13, 24, ${clampA(0.46)})`);
        topGrad.addColorStop(1, 'rgba(8, 13, 24, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, width, topScrimH);

        const botScrimH = Math.round(height * (isWide ? 0.48 : 0.46));
        const botGrad = ctx.createLinearGradient(0, height - botScrimH, 0, height);
        botGrad.addColorStop(0, 'rgba(8, 13, 24, 0)');
        botGrad.addColorStop(0.45, `rgba(8, 13, 24, ${clampA(0.62)})`);
        botGrad.addColorStop(1, `rgba(8, 13, 24, ${clampA(0.92)})`);
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, height - botScrimH, width, botScrimH);
      } else if (mcPos === 'center') {
        // Subtle top & bottom framing scrims for issue bar & footer
        const topStripH = Math.round(height * 0.18);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topStripH);
        topGrad.addColorStop(0, `rgba(8, 13, 24, ${clampA(0.58)})`);
        topGrad.addColorStop(1, 'rgba(8, 13, 24, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, width, topStripH);

        const botStripH = Math.round(height * 0.2);
        const botGrad = ctx.createLinearGradient(0, height - botStripH, 0, height);
        botGrad.addColorStop(0, 'rgba(8, 13, 24, 0)');
        botGrad.addColorStop(1, `rgba(8, 13, 24, ${clampA(0.68)})`);
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, height - botStripH, width, botStripH);

        // Soft center editorial vignette band behind centered text stack
        const bandTopY = Math.round(height * 0.14);
        const bandBotY = Math.round(height * 0.86);
        const midGrad = ctx.createLinearGradient(0, bandTopY, 0, bandBotY);
        midGrad.addColorStop(0, 'rgba(8, 13, 24, 0)');
        midGrad.addColorStop(0.24, `rgba(8, 13, 24, ${clampA(0.54)})`);
        midGrad.addColorStop(0.5, `rgba(8, 13, 24, ${clampA(0.78)})`);
        midGrad.addColorStop(0.76, `rgba(8, 13, 24, ${clampA(0.54)})`);
        midGrad.addColorStop(1, 'rgba(8, 13, 24, 0)');
        ctx.fillStyle = midGrad;
        ctx.fillRect(0, bandTopY, width, bandBotY - bandTopY);
      } else {
        // 'bottom' — keep top subject bright & clear, strong bottom editorial fade
        const topStripH = Math.round(height * 0.18);
        const topGrad = ctx.createLinearGradient(0, 0, 0, topStripH);
        topGrad.addColorStop(0, `rgba(8, 13, 24, ${clampA(0.56)})`);
        topGrad.addColorStop(1, 'rgba(8, 13, 24, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, width, topStripH);

        const botScrimH = Math.round(height * (isWide ? 0.68 : 0.62));
        const botGrad = ctx.createLinearGradient(0, height - botScrimH, 0, height);
        botGrad.addColorStop(0, 'rgba(8, 13, 24, 0)');
        botGrad.addColorStop(0.32, `rgba(8, 13, 24, ${clampA(0.46)})`);
        botGrad.addColorStop(0.68, `rgba(8, 13, 24, ${clampA(0.82)})`);
        botGrad.addColorStop(1, `rgba(8, 13, 24, ${clampA(0.94)})`);
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, height - botScrimH, width, botScrimH);
      }
    }

    // 3. Top editorial issue metadata strip
    const topMetaY = Math.round(height * (isTall ? 0.062 : isWide ? 0.05 : 0.042));
    const issueLabel = (slide.kicker?.trim() || activeBrand.brandName || 'EDITORIAL')
      .toUpperCase()
      .slice(0, 42);
    const issueCode =
      totalSlides > 1
        ? `EDISI ${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : watermarkText.toUpperCase();

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `700 ${isWide ? 15 : 18}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.fillText(issueLabel, mPadX, topMetaY);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.textAlign = 'right';
    ctx.fillText(issueCode, width - mPadX, topMetaY);

    const ruleY = topMetaY + (isWide ? 28 : 34);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(mPadX, ruleY, mMaxW, 1.5);
    ctx.restore();

    // 4. Measure Headline + Teaser (subheadline & body)
    const mastheadText = (slide.headline || activeBrand.brandName).trim();
    const isMastheadCentered = slide.textAlign ? slide.textAlign === 'center' : true;
    let mHeadSize = Math.round((isWide ? 56 : isTall ? 78 : 74) * scaleMul.headline);
    const minMHead = Math.round(40 * scaleMul.minHeadlineMul);
    ctx.font = `800 ${mHeadSize}px ${headingFont}`;
    let mHeadLines = wrapTextLines(ctx, mastheadText, mMaxW, isWide ? 2 : 3);
    while (mHeadSize > minMHead && mHeadLines.length > (isWide ? 2 : 3)) {
      mHeadSize -= 4;
      ctx.font = `800 ${mHeadSize}px ${headingFont}`;
      mHeadLines = wrapTextLines(ctx, mastheadText, mMaxW, isWide ? 2 : 3);
    }
    const mHeadLH = Math.round(mHeadSize * 1.08);
    const mHeadBlockH = mHeadLines.length * mHeadLH;
    const mHeadX = isMastheadCentered ? Math.round(width / 2) : mPadX;
    const mHeadColor = hasTextToneOverride ? surfaceTextColors.titleColor : '#FFFFFF';

    const bodyText = cleanSlideMultiline(slide.body);
    const footY = height - Math.round(height * (isTall ? 0.055 : 0.036));
    const useCenteredTeaser = mcPos !== 'top' && isMastheadCentered;
    const teaserMaxW = Math.round(mMaxW * (isWide ? 0.72 : 0.88));
    const railW = 5;
    const railGap = 18;
    const teaserTextW = useCenteredTeaser ? teaserMaxW : teaserMaxW - railW - railGap;

    const fittedSub = fitSubheadline(
      slideSubheadline,
      teaserTextW,
      Math.round((isWide ? 24 : 30) * scaleMul.body),
      20,
      2
    );
    const fittedBody = fitParagraphBody(
      bodyText,
      teaserTextW,
      Math.round(height * (isWide ? 0.24 : 0.26)),
      Math.round((isWide ? 22 : isTall ? 30 : 28) * effectiveBodyScale),
      20,
      '500'
    );

    const teaserInnerH =
      (fittedSub.lines.length > 0 ? fittedSub.blockHeight + 10 : 0) +
      fittedBody.blockHeight;

    const drawHeadlineAt = (startY: number) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
      ctx.shadowBlur = 16;
      ctx.textBaseline = 'top';
      ctx.textAlign = isMastheadCentered ? 'center' : 'left';
      ctx.font = `800 ${mHeadSize}px ${headingFont}`;
      mHeadLines.forEach((ln, idx) => {
        ctx.fillStyle =
          idx === 0 && mHeadLines.length > 1
            ? mHeadColor
            : idx === mHeadLines.length - 1 && mHeadLines.length > 1
              ? '#FAF6F0'
              : mHeadColor;
        ctx.fillText(ln, mHeadX, startY + idx * mHeadLH);
      });
      ctx.restore();
    };

    const drawTeaserAt = (teaserTopY: number) => {
      if (teaserInnerH <= 0) return;

      if (useCenteredTeaser) {
        // Centered editorial accent rule + centered subheadline/body
        const barW = Math.min(72, Math.round(width * 0.08));
        ctx.fillStyle = accentHex;
        drawRoundedRect(ctx, Math.round((width - barW) / 2), teaserTopY, barW, 4, 2);
        ctx.fill();

        let curY = teaserTopY + 18;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 10;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'center';
        const centerX = Math.round(width / 2);

        if (fittedSub.lines.length > 0) {
          ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
          ctx.fillStyle = accentHex;
          fittedSub.lines.forEach((ln, idx) => {
            ctx.fillText(ln, centerX, curY + idx * fittedSub.lineHeight);
          });
          curY += fittedSub.blockHeight + 10;
        }
        if (fittedBody.lines.length > 0) {
          ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
          drawMultilineText(
            ctx,
            fittedBody.lines,
            centerX,
            curY,
            fittedBody.lineHeight,
            footY - 24,
            { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
          );
        }
        ctx.restore();
        return;
      }

      // Left-aligned magazine teaser with signature accent vertical rail
      ctx.fillStyle = accentHex;
      drawRoundedRect(ctx, mPadX, teaserTopY + 4, railW, Math.max(28, teaserInnerH - 6), 3);
      ctx.fill();

      let curY = teaserTopY;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 10;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      if (fittedSub.lines.length > 0) {
        ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
        ctx.fillStyle = accentHex;
        fittedSub.lines.forEach((ln, idx) => {
          ctx.fillText(ln, mPadX + railW + railGap, curY + idx * fittedSub.lineHeight);
        });
        curY += fittedSub.blockHeight + 10;
      }
      if (fittedBody.lines.length > 0) {
        ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        drawMultilineText(
          ctx,
          fittedBody.lines,
          mPadX + railW + railGap,
          curY,
          fittedBody.lineHeight,
          footY - 24,
          { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
        );
      }
      ctx.restore();
    };

    // 5. Render Headline & Teaser according to mcPos ('top' | 'center' | 'bottom')
    if (mcPos === 'top') {
      const mHeadStartY = ruleY + Math.round(height * 0.018);
      drawHeadlineAt(mHeadStartY);
      if (teaserInnerH > 0) {
        const teaserTopY = footY - Math.round(height * 0.048) - teaserInnerH;
        drawTeaserAt(teaserTopY);
      }
    } else {
      const centeredBarExtra = useCenteredTeaser && teaserInnerH > 0 ? 18 : 0;
      const stackGap = teaserInnerH > 0 ? Math.round(height * 0.02) : 0;
      const totalStackH = mHeadBlockH + stackGap + teaserInnerH + centeredBarExtra;
      const minStackY = ruleY + Math.round(height * 0.028);
      const maxStackBottomY = footY - Math.round(height * 0.046);
      const stackStartY =
        mcPos === 'center'
          ? Math.max(
              minStackY,
              Math.round(minStackY + (maxStackBottomY - minStackY - totalStackH) / 2)
            )
          : Math.max(minStackY, maxStackBottomY - totalStackH);

      drawHeadlineAt(stackStartY);
      if (teaserInnerH > 0) {
        drawTeaserAt(stackStartY + mHeadBlockH + stackGap);
      }
    }

    // 6. Clean magazine barcode-style footer strip
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(mPadX, footY - 26, mMaxW, 1);
    ctx.textBaseline = 'bottom';
    ctx.font = `600 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.textAlign = 'left';
    ctx.fillText(watermarkText, mPadX, footY);
    if (logoImg) {
      drawContainedLogo(ctx, logoImg, width - mPadX - 96, footY - 34, 96, 30);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = accentHex;
      ctx.fillText(activeBrand.brandName.toUpperCase().slice(0, 28), width - mPadX, footY);
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE B: POLAROID / FILM FRAME (polaroid-frame)
  // Warm analog editorial canvas with realistic tilted matte white Polaroid
  // print card, film code stamp on chin, and clean storytelling copy below.
  // =========================================================================
  if (isPolaroidFrameLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const surfaceHex = slideOverrideBgHex ?? basePalette.bgTop;
    const isLightSurface = getRelativeLuminance(surfaceHex) > 0.52;
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const titleHex = surfaceTextColors.titleColor;
    const bodyHex = hasTextToneOverride
      ? surfaceTextColors.bodyColor
      : isLightSurface
        ? '#334155'
        : 'rgba(255, 255, 255, 0.86)';
    const mutedHex = isLightSurface ? '#64748B' : 'rgba(255, 255, 255, 0.65)';

    // 1. Matte textured editorial backdrop
    ctx.fillStyle = surfaceHex;
    ctx.fillRect(0, 0, width, height);
    // Subtle editorial grid paper dot accents in corners
    ctx.save();
    ctx.strokeStyle = withAlpha(titleHex, isLightSurface ? 0.08 : 0.1);
    ctx.lineWidth = 1.5;
    const marginF = Math.round(width * 0.042);
    ctx.strokeRect(marginF, marginF, width - marginF * 2, height - marginF * 2);
    ctx.restore();

    const pPadX = Math.round(width * 0.072);
    const pMaxW = width - pPadX * 2;
    const topY = Math.round(height * (isTall ? 0.068 : isWide ? 0.06 : 0.05));

    // Top analog metadata bar
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `700 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.fillText(
      (slide.kicker?.trim() || `FRAME ${String(slideIndex + 1).padStart(2, '0')}A`).toUpperCase().slice(0, 38),
      pPadX,
      topY
    );
    ctx.fillStyle = mutedHex;
    ctx.textAlign = 'right';
    ctx.fillText(
      totalSlides > 1
        ? `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : watermarkText,
      width - pPadX,
      topY
    );
    ctx.restore();

    // 2. Polaroid Card geometry (side-by-side on 16:9, stacked top-center on 4:5/1:1/9:16)
    const cardW = isWide ? Math.round(width * 0.36) : Math.round(width * (isTall ? 0.72 : 0.68));
    const framePad = Math.round(cardW * 0.055);
    const chinH = Math.round(cardW * 0.165);
    const innerPhotoH = isWide
      ? Math.round(cardW * 0.82)
      : Math.round(cardW * (isTall ? 0.88 : 0.72));
    const cardH = framePad + innerPhotoH + chinH;

    const cardCenterX = isWide ? Math.round(pPadX + cardW * 0.52) : Math.round(width / 2);
    const cardCenterY = isWide
      ? Math.round(height * 0.52)
      : Math.round(topY + (isTall ? 54 : 44) + cardH / 2);

    ctx.save();
    ctx.translate(cardCenterX, cardCenterY);
    ctx.rotate(-0.024); // subtle -1.4deg organic analog tilt

    // Realistic Polaroid drop shadow
    ctx.shadowColor = isLightSurface ? 'rgba(15, 23, 42, 0.22)' : 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 38;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8);
    ctx.fill();

    // Crisp hairline border on Polaroid paper
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner photo inside Polaroid frame
    const imgX = -cardW / 2 + framePad;
    const imgY = -cardH / 2 + framePad;
    const imgW = cardW - framePad * 2;
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, imgX, imgY, imgW, innerPhotoH, 3, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        imgX,
        imgY,
        imgW,
        innerPhotoH,
        darkenHex(basePalette.bgBottom, 0.76),
        accentHex
      );
    }

    // Subtle analog film border inside photo
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(imgX, imgY, imgW, innerPhotoH);

    // Polaroid bottom chin analog stamp
    const chinMidY = imgY + innerPhotoH + Math.round(chinH * 0.5);
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(15, Math.round(cardW * 0.026))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'left';
    const filmCode = (slide.photoCredit?.trim() || `${String(slideIndex + 1).padStart(2, '0')}A · ${activeBrand.brandName}`).slice(0, 32);
    ctx.fillText(filmCode, imgX + 4, chinMidY);

    ctx.fillStyle = accentHex;
    ctx.textAlign = 'right';
    ctx.fillText(watermarkText.slice(0, 22), imgX + imgW - 4, chinMidY);
    ctx.restore();

    // 3. Storytelling Typography Block (right column on 16:9, bottom block on vertical/square)
    const copyX = isWide ? Math.round(pPadX + cardW + width * 0.06) : pPadX;
    const copyW = isWide ? width - copyX - pPadX : pMaxW;
    const isPolCentered = isWide ? false : slide.textAlign ? slide.textAlign === 'center' : true;
    const copyAnchorX = isPolCentered ? Math.round(copyX + copyW / 2) : copyX;
    const copyStartY = isWide
      ? Math.round(height * 0.24)
      : Math.round(cardCenterY + cardH / 2 + height * (isTall ? 0.042 : 0.036));
    const footY = height - Math.round(height * (isTall ? 0.055 : 0.042));

    let pHeadSize = Math.round((isWide ? 44 : isTall ? 56 : 50) * scaleMul.headline);
    const minPHead = Math.round(32 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${pHeadSize}px ${headingFont}`;
    let pHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, copyW, 3);
    while (pHeadSize > minPHead && pHeadLines.length > 3) {
      pHeadSize -= 3;
      ctx.font = `${headingWeight} ${pHeadSize}px ${headingFont}`;
      pHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, copyW, 3);
    }
    const pHeadLH = Math.round(pHeadSize * 1.15);

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = isPolCentered ? 'center' : 'left';
    ctx.fillStyle = titleHex;
    ctx.font = `${headingWeight} ${pHeadSize}px ${headingFont}`;
    pHeadLines.forEach((ln, idx) => {
      ctx.fillText(ln, copyAnchorX, copyStartY + idx * pHeadLH);
    });

    const accentRuleY = copyStartY + pHeadLines.length * pHeadLH + 14;
    ctx.fillStyle = accentHex;
    const accentRuleW = 54;
    ctx.fillRect(
      isPolCentered ? copyAnchorX - accentRuleW / 2 : copyX,
      accentRuleY,
      accentRuleW,
      4
    );

    const bodyText = cleanSlideMultiline(slide.body);
    const bodyStartY = accentRuleY + 20;
    const availBodyH = Math.max(80, footY - 34 - bodyStartY);
    const fittedBody = fitParagraphBody(
      bodyText,
      copyW,
      availBodyH,
      Math.round((isWide ? 24 : isTall ? 32 : 29) * effectiveBodyScale),
      20,
      '500'
    );
    if (fittedBody.lines.length > 0) {
      const bAlign = resolveBodyAlign(isPolCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, copyX, copyW, Math.round(copyX + copyW / 2));
      ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
      ctx.fillStyle = bodyHex;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, fittedBody.lines, bX, bodyStartY, fittedBody.lineHeight, footY - 26, {
        markerColor: accentHex,
        fontSize: fittedBody.size,
        fontFamily: bodyFont,
      });
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE C: CALLOUT BEDAH VISUAL (callout-spotlight)
  // Product / Packaging / Lighting breakdown: focal framed photo with 2–3
  // crisp floating callout badges + leader dots & lines parsed from body copy.
  // =========================================================================
  if (isCalloutSpotlightLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const surfaceHex = slideOverrideBgHex ?? basePalette.bgTop;
    const isLightSurface = getRelativeLuminance(surfaceHex) > 0.52;
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const titleHex = surfaceTextColors.titleColor;
    const bodyHex = hasTextToneOverride
      ? surfaceTextColors.bodyColor
      : isLightSurface
        ? '#334155'
        : 'rgba(255, 255, 255, 0.84)';

    ctx.fillStyle = surfaceHex;
    ctx.fillRect(0, 0, width, height);

    const cPadX = Math.round(width * 0.064);
    const cMaxW = width - cPadX * 2;
    const topY = Math.round(height * (isTall ? 0.062 : isWide ? 0.05 : 0.044));

    // 1. Header kicker + bold breakdown headline
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `700 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'left';
    ctx.fillText(
      (slide.kicker?.trim() || 'BEDAH VISUAL · CALLOUT').toUpperCase().slice(0, 42),
      cPadX,
      topY
    );
    ctx.fillStyle = withAlpha(titleHex, 0.55);
    ctx.textAlign = 'right';
    ctx.fillText(
      totalSlides > 1
        ? `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : watermarkText,
      width - cPadX,
      topY
    );

    const headStartY = topY + (isWide ? 28 : 34);
    let cHeadSize = Math.round((isWide ? 40 : isTall ? 56 : 52) * scaleMul.headline);
    const minCHead = Math.round(30 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${cHeadSize}px ${headingFont}`;
    let cHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cMaxW, 2);
    while (cHeadSize > minCHead && cHeadLines.length > 2) {
      cHeadSize -= 3;
      ctx.font = `${headingWeight} ${cHeadSize}px ${headingFont}`;
      cHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cMaxW, 2);
    }
    const cHeadLH = Math.round(cHeadSize * 1.14);
    const isCalloutCentered = slide.textAlign === 'center';
    ctx.textAlign = isCalloutCentered ? 'center' : 'left';
    ctx.fillStyle = titleHex;
    cHeadLines.forEach((ln, idx) => {
      ctx.fillText(
        ln,
        isCalloutCentered ? Math.round(width / 2) : cPadX,
        headStartY + idx * cHeadLH
      );
    });
    ctx.restore();

    // 2. Focal Photo Container with clean precision border
    const photoTopY = headStartY + cHeadLines.length * cHeadLH + Math.round(height * 0.026);
    const footAreaH = Math.round(height * (isWide ? 0.14 : isTall ? 0.16 : 0.16));
    const photoH = Math.max(Math.round(height * 0.42), height - photoTopY - footAreaH);

    ctx.save();
    ctx.shadowColor = isLightSurface ? 'rgba(15, 23, 42, 0.16)' : 'rgba(0, 0, 0, 0.44)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    drawRoundedRect(ctx, cPadX, photoTopY, cMaxW, photoH, 20);
    ctx.fillStyle = darkenHex(basePalette.bgBottom, 0.8);
    ctx.fill();
    ctx.restore();

    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, cPadX, photoTopY, cMaxW, photoH, 20, photoFocusY);
    } else {
      ctx.save();
      drawRoundedRect(ctx, cPadX, photoTopY, cMaxW, photoH, 20);
      ctx.clip();
      drawSoftFabricTexture(
        ctx,
        cPadX,
        photoTopY,
        cMaxW,
        photoH,
        darkenHex(basePalette.bgBottom, 0.72),
        accentHex
      );
      ctx.restore();
    }

    // Subtle dark edge scrim so floating white callout pills pop cleanly
    ctx.save();
    drawRoundedRect(ctx, cPadX, photoTopY, cMaxW, photoH, 20);
    ctx.clip();
    const scrimGrad = ctx.createLinearGradient(cPadX, photoTopY, cPadX, photoTopY + photoH);
    scrimGrad.addColorStop(0, 'rgba(8, 13, 24, 0.22)');
    scrimGrad.addColorStop(0.5, 'rgba(8, 13, 24, 0.06)');
    scrimGrad.addColorStop(1, 'rgba(8, 13, 24, 0.34)');
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(cPadX, photoTopY, cMaxW, photoH);
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cPadX, photoTopY, cMaxW, photoH, 20);
    ctx.strokeStyle = withAlpha(accentHex, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 3. Extract up to 3 concise callout tags from slide.body (split by newline, ·, |, or ;)
    const rawBody = cleanSlideMultiline(slide.body);
    const parsedChunks = rawBody
      .split(/\n|[·|;]+/)
      .map((s) => s.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter((s) => s.length >= 3);
    const calloutItems = (
      parsedChunks.length >= 2
        ? parsedChunks.slice(0, 3)
        : rawBody
          ? rawBody
              .split(/(?<=[.!?])\s+/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 3)
          : ['Hierarki Visual', 'Arah Cahaya', 'Kontras Utama']
    ).map((t) => (t.length > 34 ? `${t.slice(0, 31).trim()}...` : t));

    // Pin coordinates (percentage inside photo frame) — non-overlapping diagonal rhythm
    const pinPresets = [
      { dotX: 0.34, dotY: 0.28, badgeX: 0.05, badgeY: 0.09, alignRight: false },
      { dotX: 0.68, dotY: 0.52, badgeX: 0.95, badgeY: 0.36, alignRight: true },
      { dotX: 0.42, dotY: 0.74, badgeX: 0.05, badgeY: 0.82, alignRight: false },
    ];

    const badgeFontSize = isWide ? 18 : isTall ? 22 : 21;
    calloutItems.forEach((label, idx) => {
      const preset = pinPresets[idx % pinPresets.length];
      const dotX = Math.round(cPadX + cMaxW * preset.dotX);
      const dotY = Math.round(photoTopY + photoH * preset.dotY);

      ctx.save();
      ctx.font = `700 ${badgeFontSize}px ${bodyFont}`;
      const numText = `0${idx + 1}`;
      const numW = ctx.measureText(numText).width + 18;
      const lblW = ctx.measureText(label).width;
      const badgePadX = 16;
      const badgeH = badgeFontSize + 22;
      const badgeW = Math.min(Math.round(cMaxW * 0.62), Math.round(numW + lblW + badgePadX * 2));
      const bx = preset.alignRight
        ? Math.round(cPadX + cMaxW * preset.badgeX - badgeW)
        : Math.round(cPadX + cMaxW * preset.badgeX);
      const by = Math.round(photoTopY + photoH * preset.badgeY - badgeH / 2);

      // Leader line from badge edge to spotlight dot
      const lineStartX = preset.alignRight ? bx : bx + badgeW;
      const lineStartY = Math.round(by + badgeH / 2);
      ctx.beginPath();
      ctx.moveTo(lineStartX, lineStartY);
      ctx.lineTo(dotX, dotY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Target spotlight ring + accent center dot
      ctx.beginPath();
      ctx.arc(dotX, dotY, 13, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(accentHex, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
      ctx.fillStyle = accentHex;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Crisp floating callout pill
      ctx.shadowColor = 'rgba(8, 13, 24, 0.38)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 12);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Number badge accent chip inside pill
      ctx.fillStyle = accentHex;
      drawRoundedRect(ctx, bx + 6, by + 6, numW, badgeH - 12, 8);
      ctx.fill();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${badgeFontSize - 2}px "JetBrains Mono", monospace`;
      ctx.fillText(numText, bx + 6 + numW / 2, by + badgeH / 2 + 1);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${badgeFontSize}px ${bodyFont}`;
      const maxLabelW = badgeW - numW - badgePadX - 14;
      let displayLabel = label;
      while (ctx.measureText(displayLabel).width > maxLabelW && displayLabel.length > 6) {
        displayLabel = `${displayLabel.slice(0, -4).trim()}...`;
      }
      ctx.fillText(displayLabel, bx + 6 + numW + 10, by + badgeH / 2 + 1);
      ctx.restore();
    });

    // 4. Bottom takeaway note + brand watermark
    const footStartY = photoTopY + photoH + Math.round(height * 0.022);
    const footY = height - Math.round(height * (isTall ? 0.048 : 0.032));
    const subNote = slideSubheadline || (parsedChunks.length < 2 ? rawBody : '');
    if (subNote) {
      const fittedNote = fitParagraphBody(
        subNote,
        cMaxW,
        Math.max(40, footY - 30 - footStartY),
        Math.round((isWide ? 20 : 24) * effectiveBodyScale),
        18,
        '500'
      );
      ctx.save();
      ctx.textBaseline = 'top';
      ctx.textAlign = isCalloutCentered ? 'center' : 'left';
      ctx.font = `500 ${fittedNote.size}px ${bodyFont}`;
      ctx.fillStyle = bodyHex;
      drawMultilineText(
        ctx,
        fittedNote.lines.slice(0, 2),
        isCalloutCentered ? Math.round(width / 2) : cPadX,
        footStartY,
        fittedNote.lineHeight,
        footY - 28,
        { markerColor: accentHex, fontSize: fittedNote.size, fontFamily: bodyFont }
      );
      ctx.restore();
    }

    ctx.save();
    ctx.textBaseline = 'bottom';
    ctx.font = `600 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(titleHex, 0.72);
    ctx.textAlign = 'left';
    ctx.fillText(watermarkText, cPadX, footY);
    ctx.textAlign = 'right';
    ctx.fillStyle = accentHex;
    ctx.fillText(activeBrand.brandName.toUpperCase().slice(0, 28), width - cPadX, footY);
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE D: GLASS CARD (glass-card)
  // Full-bleed edge-to-edge crisp photo with genuine frosted-glass blur card
  // floating at top / center / bottom, specular glass border, & high contrast.
  // =========================================================================
  if (isGlassCardLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const gPadX = Math.round(width * 0.06);
    const cardMarginX = Math.round(width * 0.056);
    const cardW = width - cardMarginX * 2;
    const cardInnerPadX = Math.round(cardW * 0.064);
    const cardInnerPadY = Math.round(height * (isWide ? 0.044 : 0.036));
    const cardTextW = cardW - cardInnerPadX * 2;

    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const useLightGlass =
      Boolean(slideOverrideBgHex && getRelativeLuminance(slideOverrideBgHex) > 0.62) ||
      slide.overlayTone === 'brand-light';
    const glassTitleColor = hasTextToneOverride
      ? surfaceTextColors.titleColor
      : useLightGlass
        ? '#0F172A'
        : '#FFFFFF';
    const glassBodyColor = hasTextToneOverride
      ? surfaceTextColors.bodyColor
      : useLightGlass
        ? '#334155'
        : 'rgba(241, 245, 249, 0.92)';

    // 1. Sharp full-bleed background photo
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        height,
        darkenHex(slideOverrideBgHex ?? basePalette.bgTop, 0.72),
        accentHex
      );
    }

    // Subtle top scrim for header bar
    const topBarGrad = ctx.createLinearGradient(0, 0, 0, Math.round(height * 0.16));
    topBarGrad.addColorStop(0, 'rgba(8, 13, 24, 0.54)');
    topBarGrad.addColorStop(1, 'rgba(8, 13, 24, 0)');
    ctx.fillStyle = topBarGrad;
    ctx.fillRect(0, 0, width, Math.round(height * 0.16));

    // Top brand header
    const topY = Math.round(height * (isTall ? 0.06 : isWide ? 0.05 : 0.04));
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.textBaseline = 'top';
    let headerX = gPadX;
    if (logoImg) {
      const { drawW } = drawContainedLogo(ctx, logoImg, gPadX, topY - 4, 96, 38);
      headerX = gPadX + drawW + 12;
    }
    ctx.font = `700 ${isWide ? 17 : 20}px ${bodyFont}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(activeBrand.brandName, headerX, topY);
    ctx.font = `600 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.textAlign = 'right';
    ctx.fillText(
      totalSlides > 1
        ? `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : watermarkText,
      width - gPadX,
      topY + 2
    );
    ctx.restore();

    // 2. Measure copy inside glass card
    const gPos: CarouselTextPosition = slide.textPosition ?? 'bottom';
    const gCentered = slide.textAlign === 'center';
    const kickerText = (slide.kicker?.trim() || '').toUpperCase().slice(0, 44);
    const kickerH = kickerText ? (isWide ? 28 : 34) : 0;

    let gHeadSize = Math.round((isWide ? 42 : isTall ? 58 : 54) * scaleMul.headline);
    const minGHead = Math.round(32 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${gHeadSize}px ${headingFont}`;
    let gHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cardTextW, 3);
    while (gHeadSize > minGHead && gHeadLines.length > 3) {
      gHeadSize -= 3;
      ctx.font = `${headingWeight} ${gHeadSize}px ${headingFont}`;
      gHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cardTextW, 3);
    }
    const gHeadLH = Math.round(gHeadSize * 1.15);
    const gHeadH = gHeadLines.length * gHeadLH;

    const fittedSub = fitSubheadline(
      slideSubheadline,
      cardTextW,
      Math.round((isWide ? 24 : 30) * scaleMul.body),
      20,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 12 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const bodyText = cleanSlideMultiline(slide.body);
    const fittedBody = fitParagraphBody(
      bodyText,
      cardTextW,
      Math.round(height * (isWide ? 0.28 : 0.30)),
      Math.round((isWide ? 22 : isTall ? 31 : 28) * effectiveBodyScale),
      20,
      '500'
    );
    const bodyGap = fittedBody.lines.length > 0 ? 16 : 0;
    const bodyTotalH = fittedBody.lines.length > 0 ? bodyGap + fittedBody.blockHeight : 0;
    const footStripH = 26;

    const cardH = Math.min(
      Math.round(height * 0.72),
      cardInnerPadY * 2 + kickerH + gHeadH + subTotalH + bodyTotalH + footStripH
    );
    const bottomSafe = Math.round(height * (isTall ? 0.08 : isWide ? 0.06 : 0.055));
    const topSafe = Math.round(height * (isTall ? 0.14 : 0.13));
    const cardY =
      gPos === 'top'
        ? topSafe
        : gPos === 'center'
          ? Math.round((height - cardH) / 2)
          : height - bottomSafe - cardH;

    // 3. Draw true frosted-glass clipped backdrop blur + translucent glass fill
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    drawRoundedRect(ctx, cardMarginX, cardY, cardW, cardH, 26);
    ctx.fillStyle = useLightGlass ? 'rgba(255, 255, 255, 0.76)' : 'rgba(15, 23, 42, 0.62)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cardMarginX, cardY, cardW, cardH, 26);
    ctx.clip();
    if (slidePhotoImg) {
      ctx.save();
      ctx.filter = 'blur(18px)';
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
      ctx.restore();
    }
    const overlayStrength =
      typeof slide.overlayOpacity === 'number'
        ? Math.max(0.32, Math.min(0.88, slide.overlayOpacity / 100))
        : useLightGlass
          ? 0.78
          : 0.62;
    ctx.fillStyle = useLightGlass
      ? `rgba(250, 246, 240, ${overlayStrength})`
      : `rgba(14, 22, 38, ${overlayStrength})`;
    ctx.fillRect(cardMarginX, cardY, cardW, cardH);

    // Subtle top specular glass sheen
    const sheen = ctx.createLinearGradient(cardMarginX, cardY, cardMarginX, cardY + cardH * 0.45);
    sheen.addColorStop(0, useLightGlass ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cardMarginX, cardY, cardW, cardH * 0.45);
    ctx.restore();

    // Crisp 1.5px frosted rim highlight
    ctx.save();
    drawRoundedRect(ctx, cardMarginX, cardY, cardW, cardH, 26);
    ctx.strokeStyle = useLightGlass ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.75;
    ctx.stroke();
    ctx.restore();

    // 4. Render copy inside glass card
    let curY = cardY + cardInnerPadY;
    const textLeftX = cardMarginX + cardInnerPadX;
    const textAnchorX = gCentered ? Math.round(cardMarginX + cardW / 2) : textLeftX;

    ctx.save();
    ctx.textBaseline = 'top';
    if (kickerText) {
      ctx.font = `700 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
      ctx.fillStyle = accentHex;
      ctx.textAlign = gCentered ? 'center' : 'left';
      ctx.fillText(kickerText, textAnchorX, curY);
      curY += kickerH;
    }

    ctx.font = `${headingWeight} ${gHeadSize}px ${headingFont}`;
    ctx.fillStyle = glassTitleColor;
    ctx.textAlign = gCentered ? 'center' : 'left';
    gHeadLines.forEach((ln, idx) => {
      ctx.fillText(ln, textAnchorX, curY + idx * gHeadLH);
    });
    curY += gHeadH;

    if (fittedSub.lines.length > 0) {
      curY += subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = accentHex;
      fittedSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, textAnchorX, curY + idx * fittedSub.lineHeight);
      });
      curY += fittedSub.blockHeight;
    }

    if (fittedBody.lines.length > 0) {
      curY += bodyGap;
      const gBodyAlign = resolveBodyAlign(gCentered ? 'center' : 'left');
      const gBodyX = resolveBodyAnchorX(
        gBodyAlign,
        textLeftX,
        cardTextW,
        Math.round(cardMarginX + cardW / 2)
      );
      ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
      ctx.fillStyle = glassBodyColor;
      ctx.textAlign = gBodyAlign;
      drawMultilineText(
        ctx,
        fittedBody.lines,
        gBodyX,
        curY,
        fittedBody.lineHeight,
        cardY + cardH - cardInnerPadY - 22,
        { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
      );
    }

    // Subtle bottom watermark inside glass card
    const cardFootY = cardY + cardH - Math.round(cardInnerPadY * 0.62);
    ctx.textBaseline = 'bottom';
    ctx.font = `600 ${isWide ? 14 : 16}px "JetBrains Mono", monospace`;
    ctx.fillStyle = useLightGlass ? 'rgba(15, 23, 42, 0.56)' : 'rgba(255, 255, 255, 0.64)';
    ctx.textAlign = 'left';
    ctx.fillText(watermarkText, textLeftX, cardFootY);
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE E: SWISS EDITORIAL GRID (swiss-grid)
  // Precision architectural hairline grid with oversized editorial index number,
  // clean structured typography block, and sharply framed photo cell.
  // =========================================================================
  if (isSwissGridLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const surfaceHex = slideOverrideBgHex ?? basePalette.bgTop;
    const isLightSurface = getRelativeLuminance(surfaceHex) > 0.52;
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const titleHex = surfaceTextColors.titleColor;
    const bodyHex = hasTextToneOverride
      ? surfaceTextColors.bodyColor
      : isLightSurface
        ? '#334155'
        : 'rgba(255, 255, 255, 0.85)';
    const gridLineColor = withAlpha(titleHex, isLightSurface ? 0.16 : 0.2);

    ctx.fillStyle = surfaceHex;
    ctx.fillRect(0, 0, width, height);

    const frameX = Math.round(width * 0.052);
    const frameY = Math.round(height * (isTall ? 0.055 : 0.044));
    const frameW = width - frameX * 2;
    const frameH = height - frameY * 2;

    // Outer architectural border
    ctx.strokeStyle = gridLineColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(frameX, frameY, frameW, frameH);

    // Top metadata strip
    const headerH = Math.round(height * (isWide ? 0.12 : 0.088));
    const splitHeaderX = frameX + Math.round(frameW * 0.72);
    ctx.beginPath();
    ctx.moveTo(frameX, frameY + headerH);
    ctx.lineTo(frameX + frameW, frameY + headerH);
    ctx.moveTo(splitHeaderX, frameY);
    ctx.lineTo(splitHeaderX, frameY + headerH);
    ctx.stroke();

    const cellPad = Math.round(width * 0.036);
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${isWide ? 16 : 18}px "JetBrains Mono", monospace`;
    ctx.fillStyle = titleHex;
    ctx.textAlign = 'left';
    ctx.fillText(
      (slide.kicker?.trim() || activeBrand.brandName).toUpperCase().slice(0, 38),
      frameX + cellPad,
      frameY + headerH / 2
    );

    // Oversized Swiss index number in top-right cell
    ctx.font = `800 ${isWide ? 36 : 44}px ${headingFont}`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.fillText(
      String(slideIndex + 1).padStart(2, '0'),
      splitHeaderX + (frameX + frameW - splitHeaderX) / 2,
      frameY + headerH / 2 + 2
    );
    ctx.restore();

    // Footer bar inside grid
    const footerH = Math.round(height * (isWide ? 0.095 : 0.068));
    const bodyAreaY = frameY + headerH;
    const bodyAreaH = frameH - headerH - footerH;
    ctx.beginPath();
    ctx.moveTo(frameX, frameY + frameH - footerH);
    ctx.lineTo(frameX + frameW, frameY + frameH - footerH);
    ctx.stroke();

    if (isWide) {
      // Side-by-side 2-column Swiss grid for 16:9
      const colSplitX = frameX + Math.round(frameW * 0.54);
      ctx.beginPath();
      ctx.moveTo(colSplitX, bodyAreaY);
      ctx.lineTo(colSplitX, bodyAreaY + bodyAreaH);
      ctx.stroke();

      const textCellW = colSplitX - frameX - cellPad * 2;
      let sHeadSize = Math.round(42 * scaleMul.headline);
      ctx.font = `${headingWeight} ${sHeadSize}px ${headingFont}`;
      let sHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, textCellW, 3);
      while (sHeadSize > 28 && sHeadLines.length > 3) {
        sHeadSize -= 3;
        ctx.font = `${headingWeight} ${sHeadSize}px ${headingFont}`;
        sHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, textCellW, 3);
      }
      const sHeadLH = Math.round(sHeadSize * 1.15);
      ctx.save();
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = titleHex;
      sHeadLines.forEach((ln, i) => {
        ctx.fillText(ln, frameX + cellPad, bodyAreaY + cellPad + i * sHeadLH);
      });
      const bStartY = bodyAreaY + cellPad + sHeadLines.length * sHeadLH + 20;
      const fittedBody = fitParagraphBody(
        cleanSlideMultiline(slide.body),
        textCellW,
        Math.max(80, bodyAreaY + bodyAreaH - cellPad - bStartY),
        Math.round(23 * effectiveBodyScale),
        18,
        '500'
      );
      if (fittedBody.lines.length > 0) {
        ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
        ctx.fillStyle = bodyHex;
        drawMultilineText(
          ctx,
          fittedBody.lines,
          frameX + cellPad,
          bStartY,
          fittedBody.lineHeight,
          bodyAreaY + bodyAreaH - cellPad,
          { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
        );
      }
      ctx.restore();

      // Right photo cell
      const px = colSplitX + cellPad;
      const py = bodyAreaY + cellPad;
      const pw = frameX + frameW - colSplitX - cellPad * 2;
      const ph = bodyAreaH - cellPad * 2;
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, px, py, pw, ph, 6, photoFocusY);
      } else {
        drawSoftFabricTexture(ctx, px, py, pw, ph, darkenHex(basePalette.bgBottom, 0.76), accentHex);
      }
      ctx.strokeStyle = gridLineColor;
      ctx.strokeRect(px, py, pw, ph);
    } else {
      // Vertical 2-row precision Swiss grid (Text cell + Framed Photo cell)
      const isPhotoFirst = slide.textPosition === 'bottom';
      const photoRowH = Math.round(bodyAreaH * (isTall ? 0.44 : 0.46));
      const textRowH = bodyAreaH - photoRowH;
      const splitRowY = isPhotoFirst ? bodyAreaY + photoRowH : bodyAreaY + textRowH;

      ctx.beginPath();
      ctx.moveTo(frameX, splitRowY);
      ctx.lineTo(frameX + frameW, splitRowY);
      ctx.stroke();

      const textRowY = isPhotoFirst ? splitRowY : bodyAreaY;
      const photoRowY = isPhotoFirst ? bodyAreaY : splitRowY;
      const textCellW = frameW - cellPad * 2;

      let sHeadSize = Math.round((isTall ? 56 : 50) * scaleMul.headline);
      const minSHead = Math.round(32 * scaleMul.minHeadlineMul);
      ctx.font = `${headingWeight} ${sHeadSize}px ${headingFont}`;
      let sHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, textCellW, 3);
      while (sHeadSize > minSHead && sHeadLines.length > 3) {
        sHeadSize -= 3;
        ctx.font = `${headingWeight} ${sHeadSize}px ${headingFont}`;
        sHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, textCellW, 3);
      }
      const sHeadLH = Math.round(sHeadSize * 1.14);
      const isSwissCentered = slide.textAlign === 'center';

      ctx.save();
      ctx.textBaseline = 'top';
      ctx.textAlign = isSwissCentered ? 'center' : 'left';
      ctx.fillStyle = titleHex;
      const headX = isSwissCentered ? Math.round(width / 2) : frameX + cellPad;
      sHeadLines.forEach((ln, i) => {
        ctx.fillText(ln, headX, textRowY + cellPad + i * sHeadLH);
      });

      const bStartY = textRowY + cellPad + sHeadLines.length * sHeadLH + 18;
      const fittedBody = fitParagraphBody(
        cleanSlideMultiline(slide.body),
        textCellW,
        Math.max(80, textRowY + textRowH - cellPad - bStartY),
        Math.round((isTall ? 32 : 28) * effectiveBodyScale),
        20,
        '500'
      );
      if (fittedBody.lines.length > 0) {
        const bAlign = resolveBodyAlign(isSwissCentered ? 'center' : 'left');
        const bX = resolveBodyAnchorX(bAlign, frameX + cellPad, textCellW, Math.round(width / 2));
        ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
        ctx.fillStyle = bodyHex;
        ctx.textAlign = bAlign;
        drawMultilineText(
          ctx,
          fittedBody.lines,
          bX,
          bStartY,
          fittedBody.lineHeight,
          textRowY + textRowH - cellPad,
          { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
        );
      }
      ctx.restore();

      // Photo Cell with Swiss corner registration tag
      const px = frameX + cellPad;
      const py = photoRowY + cellPad;
      const pw = frameW - cellPad * 2;
      const ph = photoRowH - cellPad * 2;
      if (slidePhotoImg) {
        drawCoverImageInBox(ctx, slidePhotoImg, px, py, pw, ph, 4, photoFocusY);
      } else {
        drawSoftFabricTexture(ctx, px, py, pw, ph, darkenHex(basePalette.bgBottom, 0.76), accentHex);
      }
      ctx.strokeStyle = gridLineColor;
      ctx.strokeRect(px, py, pw, ph);
    }

    // Footer text inside Swiss grid
    const footMidY = frameY + frameH - footerH / 2;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(titleHex, 0.72);
    ctx.textAlign = 'left';
    ctx.fillText(watermarkText, frameX + cellPad, footMidY);
    ctx.textAlign = 'right';
    ctx.fillStyle = accentHex;
    ctx.fillText(
      totalSlides > 1
        ? `SLIDE ${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : activeBrand.brandName.toUpperCase().slice(0, 26),
      frameX + frameW - cellPad,
      footMidY
    );
    ctx.restore();
    return;
  }

  // =========================================================================
  // TREND TEMPLATE F: CINEMATIC LETTERBOX (cinema-letterbox)
  // Widescreen 2.35:1 cinema frame centered on matte dark/editorial canvas
  // with top director's title and film-subtitle narrative below.
  // =========================================================================
  if (isCinemaLetterboxLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const surfaceHex = slideOverrideBgHex ?? '#0C121E';
    const isLightSurface = getRelativeLuminance(surfaceHex) > 0.52;
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const titleHex = hasTextToneOverride
      ? surfaceTextColors.titleColor
      : isLightSurface
        ? '#0F172A'
        : '#FAF6F0';
    const bodyHex = hasTextToneOverride
      ? surfaceTextColors.bodyColor
      : isLightSurface
        ? '#334155'
        : 'rgba(241, 245, 249, 0.88)';

    // 1. Matte cinema backdrop
    ctx.fillStyle = surfaceHex;
    ctx.fillRect(0, 0, width, height);

    const cPadX = Math.round(width * 0.068);
    const cMaxW = width - cPadX * 2;
    const topY = Math.round(height * (isTall ? 0.068 : isWide ? 0.05 : 0.048));

    // Top director's slate strip
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isWide ? 14 : 16}px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(titleHex, 0.58);
    ctx.textAlign = 'left';
    ctx.fillText(
      `SCENE ${String(slideIndex + 1).padStart(2, '0')} · 2.35:1 ANAMORPHIC`,
      cPadX,
      topY
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = accentHex;
    ctx.fillText(watermarkText.toUpperCase(), width - cPadX, topY);
    ctx.restore();

    // 2. Centered Widescreen 2.35:1 Letterbox Frame
    const frameW = width - cPadX * 2;
    const idealH = Math.round(frameW / 2.15);
    const frameH = Math.max(
      Math.round(height * (isWide ? 0.44 : 0.28)),
      Math.min(Math.round(height * (isTall ? 0.34 : 0.42)), idealH)
    );
    const frameY = Math.round(height * (isWide ? 0.28 : isTall ? 0.34 : 0.32));

    // Upper Title Zone above letterbox
    const titleZoneBottom = frameY - Math.round(height * 0.032);
    const kickerText = (slide.kicker?.trim() || '').toUpperCase().slice(0, 44);
    const isCinemaCentered = slide.textAlign ? slide.textAlign === 'center' : true;
    const anchorX = isCinemaCentered ? Math.round(width / 2) : cPadX;

    let fHeadSize = Math.round((isWide ? 42 : isTall ? 56 : 52) * scaleMul.headline);
    const minFHead = Math.round(30 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${fHeadSize}px ${headingFont}`;
    let fHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cMaxW, 2);
    while (fHeadSize > minFHead && fHeadLines.length > 2) {
      fHeadSize -= 3;
      ctx.font = `${headingWeight} ${fHeadSize}px ${headingFont}`;
      fHeadLines = wrapTextLines(ctx, slide.headline || activeBrand.brandName, cMaxW, 2);
    }
    const fHeadLH = Math.round(fHeadSize * 1.14);
    const titleBlockH = fHeadLines.length * fHeadLH + (kickerText ? 30 : 0);
    const titleStartY = Math.max(topY + 34, titleZoneBottom - titleBlockH);

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = isCinemaCentered ? 'center' : 'left';
    let curY = titleStartY;
    if (kickerText) {
      ctx.font = `700 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
      ctx.fillStyle = accentHex;
      ctx.fillText(kickerText, anchorX, curY);
      curY += 30;
    }
    ctx.font = `${headingWeight} ${fHeadSize}px ${headingFont}`;
    ctx.fillStyle = titleHex;
    fHeadLines.forEach((ln, i) => {
      ctx.fillText(ln, anchorX, curY + i * fHeadLH);
    });
    ctx.restore();

    // Draw Widescreen Letterbox Image + cinema borders + subtle timecode
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#000000';
    ctx.fillRect(cPadX, frameY, frameW, frameH);
    ctx.restore();

    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, cPadX, frameY, frameW, frameH, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        cPadX,
        frameY,
        frameW,
        frameH,
        darkenHex(basePalette.bgBottom, 0.68),
        accentHex
      );
    }

    // Subtle cinema inner edge gradient + hairline borders
    ctx.save();
    const cinVig = ctx.createLinearGradient(cPadX, frameY, cPadX, frameY + frameH);
    cinVig.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
    cinVig.addColorStop(0.2, 'rgba(0, 0, 0, 0)');
    cinVig.addColorStop(0.8, 'rgba(0, 0, 0, 0)');
    cinVig.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
    ctx.fillStyle = cinVig;
    ctx.fillRect(cPadX, frameY, frameW, frameH);

    ctx.strokeStyle = withAlpha(accentHex, 0.65);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cPadX, frameY, frameW, frameH);

    // Subtle cinema timecode bottom-right inside frame
    ctx.font = `600 14px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `00:0${slideIndex + 1}:12:08`,
      cPadX + frameW - 14,
      frameY + frameH - 10
    );
    ctx.restore();

    // 3. Lower Film-Subtitle Narrative Zone
    const subZoneY = frameY + frameH + Math.round(height * 0.036);
    const footY = height - Math.round(height * (isTall ? 0.056 : 0.04));
    const bodyText = cleanSlideMultiline(slide.body);
    const subMaxW = Math.round(cMaxW * 0.92);
    const fittedBody = fitParagraphBody(
      bodyText,
      subMaxW,
      Math.max(76, footY - 40 - subZoneY),
      Math.round((isWide ? 22 : isTall ? 32 : 29) * effectiveBodyScale),
      20,
      '500'
    );

    if (fittedBody.lines.length > 0) {
      const cBodyAlign = resolveBodyAlign(isCinemaCentered ? 'center' : 'left');
      const cBodyX = resolveBodyAnchorX(
        cBodyAlign,
        Math.round((width - subMaxW) / 2),
        subMaxW,
        Math.round(width / 2)
      );
      ctx.save();
      ctx.font = `500 ${fittedBody.size}px ${bodyFont}`;
      ctx.fillStyle = bodyHex;
      ctx.textAlign = cBodyAlign;
      ctx.textBaseline = 'top';
      drawMultilineText(
        ctx,
        fittedBody.lines,
        cBodyX,
        subZoneY,
        fittedBody.lineHeight,
        footY - 34,
        { markerColor: accentHex, fontSize: fittedBody.size, fontFamily: bodyFont }
      );
      ctx.restore();
    }

    // Minimalist cinema footer progress indicator
    ctx.save();
    ctx.textBaseline = 'bottom';
    ctx.font = `600 ${isWide ? 14 : 16}px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(titleHex, 0.56);
    ctx.textAlign = 'left';
    ctx.fillText(activeBrand.brandName.toUpperCase().slice(0, 32), cPadX, footY);
    ctx.textAlign = 'right';
    ctx.fillStyle = accentHex;
    ctx.fillText(
      totalSlides > 1
        ? `REEL ${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : 'DIRECTED BY ' + activeBrand.brandName.toUpperCase().slice(0, 18),
      width - cPadX,
      footY
    );
    ctx.restore();
    return;
  }

  // =========================================================================
  // GROWTH TEMPLATE 6: BEFORE / AFTER SPLIT (before-after — 2 Foto)
  // High-contrast 2-photo comparison (Kiri–Kanan or Atas–Bawah) with custom
  // BEFORE / AFTER badges, crisp VS divider, and adaptive editorial headline
  // =========================================================================
  if (isBeforeAfterLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const splitDir: BeforeAfterSplitDirection = slide.splitDirection ?? 'horizontal';
    const isVerticalSplit = splitDir === 'vertical';
    const beforeTag = (slide.beforeLabel?.trim() || 'BEFORE').slice(0, 22).toUpperCase();
    const afterTag = (slide.afterLabel?.trim() || 'AFTER').slice(0, 22).toUpperCase();

    const baPos: CarouselTextPosition = slide.textPosition ?? 'bottom';
    const baCentered = slide.textAlign ? slide.textAlign === 'center' : true;
    const accentHex = slideOverrideBgHex
      ? slideOverrideBgHex
      : slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;

    const baTextTone: VisualTextTone = slide.textTone ?? 'auto';
    const useLightBar = baTextTone === 'dark';
    const baColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: useLightBar ? '#F8F6F2' : '#0B1220',
      textTone: baTextTone,
    });
    const headlineHex = baColors.titleColor;
    const subHex =
      baTextTone === 'brand-accent'
        ? withAlpha(brandVisual.accentColor, 0.94)
        : baColors.bodyColor;

    // 1. Draw the two dedicated comparison panels (NEVER duplicates Photo 1)
    const panel1Rect = isVerticalSplit
      ? { x: 0, y: 0, w: width, h: Math.round(height * 0.5) }
      : { x: 0, y: 0, w: Math.round(width * 0.5), h: height };
    const panel2Rect = isVerticalSplit
      ? { x: 0, y: panel1Rect.h, w: width, h: height - panel1Rect.h }
      : { x: panel1Rect.w, y: 0, w: width - panel1Rect.w, h: height };

    const drawComparisonPanel = (
      img: HTMLImageElement | null | undefined,
      rect: { x: number; y: number; w: number; h: number },
      fallbackTint: string,
      placeholderTitle: string
    ) => {
      if (img) {
        drawCoverImageInBox(ctx, img, rect.x, rect.y, rect.w, rect.h, 0, photoFocusY);
      } else {
        drawSoftFabricTexture(
          ctx,
          rect.x,
          rect.y,
          rect.w,
          rect.h,
          fallbackTint,
          accentHex
        );
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.font = `700 ${isWide ? 18 : 22}px ${bodyFont}`;
        ctx.fillText(placeholderTitle, rect.x + rect.w / 2, rect.y + rect.h / 2);
        ctx.restore();
      }
    };

    drawComparisonPanel(
      slidePhotoImg,
      panel1Rect,
      '#1E293B',
      `+ Upload Foto 1 (${beforeTag})`
    );
    drawComparisonPanel(
      secondaryPhotoImg,
      panel2Rect,
      darkenHex(accentHex, 0.42),
      `+ Upload Foto 2 (${afterTag})`
    );

    // 2. Crisp center divider line + circular VS emblem
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    if (isVerticalSplit) {
      ctx.fillRect(0, panel1Rect.h - 2, width, 4);
    } else {
      ctx.fillRect(panel1Rect.w - 2, 0, 4, height);
    }

    const vsR = isWide ? 24 : 30;
    const vsX = isVerticalSplit ? Math.round(width * 0.5) : panel1Rect.w;
    const vsY = isVerticalSplit
      ? panel1Rect.h
      : baPos === 'center'
        ? Math.round(height * 0.25)
        : Math.round(height * 0.48);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(vsX, vsY, vsR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${isWide ? 16 : 20}px ${bodyFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', vsX, vsY + 1);
    ctx.restore();

    // 3. Subtle top scrim for crisp brand mark + counter
    const topPadX = Math.round(width * 0.055);
    const topPadY = Math.round(height * (isTall ? 0.075 : 0.045));
    const topVig = ctx.createLinearGradient(0, 0, 0, Math.round(height * 0.19));
    topVig.addColorStop(0, 'rgba(6, 10, 16, 0.55)');
    topVig.addColorStop(1, 'rgba(6, 10, 16, 0)');
    ctx.fillStyle = topVig;
    ctx.fillRect(0, 0, width, Math.round(height * 0.19));

    // 4. BEFORE & AFTER clean rectangular tags on each panel
    const drawCornerTag = (
      label: string,
      x: number,
      y: number,
      bgHex: string,
      alignRight = false
    ) => {
      ctx.save();
      ctx.font = `800 ${isWide ? 16 : 20}px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const padH = 16;
      const tagW = Math.round(tw + padH * 2);
      const tagH = isWide ? 34 : 40;
      const drawX = alignRight ? x - tagW : x;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = bgHex;
      drawRoundedRect(ctx, drawX, y, tagW, tagH, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = getRelativeLuminance(bgHex) > 0.54 ? '#0F172A' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, drawX + tagW / 2, y + tagH / 2 + 1);
      ctx.restore();
    };

    const tagTopY = baPos === 'top' ? Math.round(height * 0.44) : topPadY + (isTall ? 78 : 66);
    if (isVerticalSplit) {
      drawCornerTag(beforeTag, topPadX, topPadY + (isTall ? 72 : 58), 'rgba(15, 23, 42, 0.86)', false);
      drawCornerTag(afterTag, topPadX, panel2Rect.y + 18, accentHex, false);
    } else {
      drawCornerTag(beforeTag, topPadX, tagTopY, 'rgba(15, 23, 42, 0.86)', false);
      drawCornerTag(afterTag, width - topPadX, tagTopY, accentHex, true);
    }

    // 5. Adaptive editorial scrim & headline/subcopy band (top / center / bottom)
    const rawOp = typeof slide.overlayOpacity === 'number' ? overlayOpacityPct : 75;
    const scrimScale = rawOp <= 0 ? 0 : Math.max(0.28, Math.min(1.28, rawOp / 72));
    const scrimRgb = useLightBar ? '248, 246, 242' : '8, 12, 20';
    const clampA = (a: number) =>
      Math.max(0, Math.min(0.96, Number((a * scrimScale).toFixed(3))));

    const textPadX = Math.round(width * 0.068);
    const maxTextW = width - textPadX * 2;
    const headRaw = cleanSlideSentence(slide.headline || activeBrand.brandName);
    const subRaw = cleanSlideMultiline(slide.body) || slide.photoCredit?.trim() || '';

    let headSize = Math.round((isWide ? 40 : isTall ? 52 : 46) * scaleMul.headline);
    const minHeadSize = Math.round(28 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
    let headLines = wrapTextLines(ctx, headRaw, maxTextW, 3);
    while (headSize > minHeadSize && headLines.length > 2) {
      headSize -= 3;
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      headLines = wrapTextLines(ctx, headRaw, maxTextW, 3);
    }
    const headLH = Math.round(headSize * 1.2);
    const headBlockH = headLines.length * headLH;
    const fittedBaSubHead = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((isWide ? 22 : isTall ? 30 : 27) * scaleMul.body),
      16,
      2
    );
    const baSubHeadGap = fittedBaSubHead.lines.length > 0 ? 10 : 0;
    const baSubHeadTotalH =
      fittedBaSubHead.lines.length > 0 ? baSubHeadGap + fittedBaSubHead.blockHeight : 0;

    const fittedBaSub = fitParagraphBody(
      subRaw,
      maxTextW,
      Math.max(84, Math.round(height * (isWide ? 0.28 : 0.34)) - baSubHeadTotalH),
      Math.round((isWide ? 20 : isTall ? 28 : 25) * effectiveBodyScale),
      15,
      '500'
    );
    const subSize = fittedBaSub.size;
    const subLH = fittedBaSub.lineHeight;
    const subLines = fittedBaSub.lines;

    const subBlockH = subLines.length > 0 ? fittedBaSub.blockHeight + 12 : 0;
    const totalTextH = headBlockH + baSubHeadTotalH + subBlockH;
    const bottomPadY = Math.round(height * (isTall ? 0.12 : isWide ? 0.07 : 0.058));
    const topSafeY = topPadY + (logoImg ? 70 : 58) + Math.round(height * 0.025);

    const textStartY =
      baPos === 'top'
        ? topSafeY
        : baPos === 'center'
          ? Math.max(topSafeY, Math.round((height - totalTextH) / 2))
          : Math.max(topSafeY, height - bottomPadY - totalTextH);

    if (scrimScale > 0) {
      if (baPos === 'top') {
        const endY = Math.min(height, textStartY + totalTextH + Math.round(height * 0.12));
        const grad = ctx.createLinearGradient(0, 0, 0, endY);
        grad.addColorStop(0, `rgba(${scrimRgb}, ${clampA(0.92)})`);
        grad.addColorStop(0.68, `rgba(${scrimRgb}, ${clampA(0.76)})`);
        grad.addColorStop(1, `rgba(${scrimRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, endY);
      } else if (baPos === 'center') {
        const bandTop = Math.max(0, textStartY - Math.round(height * 0.09));
        const bandBot = Math.min(height, textStartY + totalTextH + Math.round(height * 0.09));
        const grad = ctx.createLinearGradient(0, bandTop, 0, bandBot);
        grad.addColorStop(0, `rgba(${scrimRgb}, 0)`);
        grad.addColorStop(0.22, `rgba(${scrimRgb}, ${clampA(0.82)})`);
        grad.addColorStop(0.78, `rgba(${scrimRgb}, ${clampA(0.82)})`);
        grad.addColorStop(1, `rgba(${scrimRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, bandTop, width, bandBot - bandTop);
      } else {
        const startY = Math.max(0, textStartY - Math.round(height * 0.14));
        const grad = ctx.createLinearGradient(0, startY, 0, height);
        grad.addColorStop(0, `rgba(${scrimRgb}, 0)`);
        grad.addColorStop(0.35, `rgba(${scrimRgb}, ${clampA(0.68)})`);
        grad.addColorStop(0.75, `rgba(${scrimRgb}, ${clampA(0.9)})`);
        grad.addColorStop(1, `rgba(${scrimRgb}, ${clampA(0.96)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, startY, width, height - startY);
      }
    }

    // 6. Brand header top-left + counter top-right
    const headerDark = useLightBar && baPos === 'top';
    ctx.save();
    if (!headerDark) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
    }
    let markX = topPadX;
    if (logoImg) {
      const { drawW } = drawContainedLogo(ctx, logoImg, topPadX, topPadY, 110, isWide ? 40 : 48);
      markX = topPadX + drawW + 12;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = headerDark ? '#162A47' : '#FFFFFF';
    ctx.font = `800 ${isWide ? 22 : 26}px ${bodyFont}`;
    ctx.fillText(activeBrand.brandName, markX, topPadY + 2);
    ctx.fillStyle = headerDark ? 'rgba(22, 42, 71, 0.78)' : 'rgba(255, 255, 255, 0.85)';
    ctx.font = `600 ${isWide ? 13 : 15}px "JetBrains Mono", monospace`;
    ctx.fillText(watermarkText.toUpperCase().slice(0, 28), markX, topPadY + (isWide ? 28 : 31));
    if (totalSlides > 1) {
      ctx.textAlign = 'right';
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      ctx.fillStyle = headerDark ? 'rgba(22, 42, 71, 0.85)' : 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        width - topPadX,
        topPadY + 6
      );
    }
    ctx.restore();

    // 7. Headline & subcopy
    ctx.save();
    if (!useLightBar) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }
    ctx.textAlign = baCentered ? 'center' : 'left';
    ctx.textBaseline = 'top';
    const textX = baCentered ? Math.round(width / 2) : textPadX;
    ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
    ctx.fillStyle = headlineHex;
    headLines.forEach((ln, idx) => {
      ctx.fillText(ln, textX, textStartY + idx * headLH);
    });
    if (fittedBaSubHead.lines.length > 0) {
      const subHeadY = textStartY + headBlockH + baSubHeadGap;
      ctx.font = `700 ${fittedBaSubHead.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(headlineHex, 0.92);
      fittedBaSubHead.lines.forEach((ln, idx) => {
        ctx.fillText(ln, textX, subHeadY + idx * fittedBaSubHead.lineHeight);
      });
    }
    if (subLines.length > 0) {
      const subY = textStartY + headBlockH + baSubHeadTotalH + 10;
      const baSubAlign = resolveBodyAlign(baCentered ? 'center' : 'left');
      const baSubX = resolveBodyAnchorX(baSubAlign, textPadX, maxTextW, Math.round(width / 2));
      ctx.textAlign = baSubAlign;
      ctx.font = `500 ${subSize}px ${bodyFont}`;
      ctx.fillStyle = subHex;
      drawMultilineText(
        ctx,
        subLines,
        baSubX,
        subY,
        subLH,
        height - Math.round(height * 0.03),
        {
          markerColor: useLightBar ? accentHex : '#F8D48C',
          fontSize: subSize,
          fontFamily: bodyFont,
        }
      );
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // GROWTH TEMPLATE 7: SOCIAL POST / NOTES CARD (social-card)
  // Native organic Threads / X / Apple Notes card with circular brand avatar,
  // verified badge, punchy hook + body, optional rounded photo attachment,
  // and minimalist vector engagement bar (high Share-to-Story & Save format)
  // =========================================================================
  if (isSocialCardLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const outerBgHex = slideOverrideBgHex
      ? slideOverrideBgHex
      : slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, '#F4F1EA')
        : slide.overlayTone === 'dark-cinematic'
          ? '#0E141E'
          : slide.overlayTone === 'brand-light'
            ? resolveCarouselOverlayColor(activeBrand, 'brand-light')
            : '#F4F1EA';
    const outerIsLight = getRelativeLuminance(outerBgHex) > 0.54;
    const cardBgHex = outerIsLight ? '#FFFFFF' : '#141D2B';
    const cardBorderHex = outerIsLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.14)';
    const cardIsLight = getRelativeLuminance(cardBgHex) > 0.54;

    const scColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: cardBgHex,
      textTone: slide.textTone ?? 'auto',
    });
    const accentHex =
      slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.accent)
        : basePalette.accent;
    const primaryInk = hasTextToneOverride
      ? scColors.titleColor
      : cardIsLight
        ? '#0F172A'
        : '#F8FAFC';
    const bodyInk = hasTextToneOverride
      ? slide.textTone === 'brand-accent'
        ? accentHex
        : scColors.bodyColor
      : cardIsLight
        ? '#334155'
        : 'rgba(241, 245, 249, 0.88)';
    const mutedInk = cardIsLight ? '#64748B' : 'rgba(203, 213, 225, 0.68)';

    // 1. Clean outer canvas with subtle editorial dot/grain feel
    ctx.fillStyle = outerBgHex;
    ctx.fillRect(0, 0, width, height);

    const scPos: CarouselTextPosition = slide.textPosition ?? 'center';
    const scCentered = slide.textAlign === 'center';
    const outerPadX = Math.round(width * (isWide ? 0.11 : 0.072));
    const cardW = width - outerPadX * 2;
    const cardPadX = Math.round(cardW * 0.068);
    const cardPadY = Math.round(height * (isWide ? 0.055 : 0.044));
    const innerW = cardW - cardPadX * 2;

    // 2. Measure content blocks to size the organic card crisply
    const headerH = isWide ? 56 : 68;
    const footerH = isWide ? 42 : 48;

    const headTokens = tokenizeHighlightHeadline(
      slide.headline || activeBrand.brandName,
      'opening'
    );
    const hasCustomBold = /\*\*[^*]+\*\*/.test(slide.headline || '');
    let headSize = Math.round(
      (slidePhotoImg ? (isWide ? 30 : isTall ? 40 : 37) : isWide ? 38 : isTall ? 50 : 46) *
        scaleMul.headline
    );
    const minHeadSize = Math.round(24 * scaleMul.minHeadlineMul);
    let wrappedHead = wrapHighlightTokens(
      ctx,
      headTokens,
      innerW,
      `700 ${headSize}px ${bodyFont}`,
      slidePhotoImg ? 3 : 5
    );
    while (headSize > minHeadSize && wrappedHead.length > (slidePhotoImg ? 3 : 4)) {
      headSize -= 3;
      wrappedHead = wrapHighlightTokens(
        ctx,
        headTokens,
        innerW,
        `700 ${headSize}px ${bodyFont}`,
        slidePhotoImg ? 3 : 5
      );
    }
    const headLH = Math.round(headSize * 1.3);
    const headBlockH = wrappedHead.length * headLH;

    const fittedScSub = fitSubheadline(
      slideSubheadline,
      innerW,
      Math.round(
        (slidePhotoImg ? (isWide ? 22 : isTall ? 30 : 27) : isWide ? 26 : isTall ? 34 : 32) *
          scaleMul.body
      ),
      16,
      2
    );
    const scSubGap = fittedScSub.lines.length > 0 ? Math.round(headSize * 0.28) : 0;
    const scSubTotalH = fittedScSub.lines.length > 0 ? scSubGap + fittedScSub.blockHeight : 0;

    const bodyText = cleanSlideMultiline(slide.body);
    const maxCardH = Math.round(height * (isTall ? 0.84 : isWide ? 0.88 : 0.88));
    const photoGap = slidePhotoImg ? 20 : 0;
    const minPhotoH = slidePhotoImg ? Math.round(height * (isWide ? 0.22 : 0.24)) : 0;
    const fixedWithoutBody =
      cardPadY * 2 + headerH + 22 + headBlockH + scSubTotalH + 24 + footerH + photoGap + minPhotoH;
    const maxBodyBudgetH = Math.max(96, maxCardH - fixedWithoutBody - Math.round(headSize * 0.42));
    const fittedScBody = fitParagraphBody(
      bodyText,
      innerW,
      maxBodyBudgetH,
      Math.round(
        (slidePhotoImg ? (isWide ? 20 : isTall ? 28 : 25) : isWide ? 24 : isTall ? 32 : 30) *
          effectiveBodyScale
      ),
      15,
      '400'
    );
    const bodySize = fittedScBody.size;
    const bodyLH = fittedScBody.lineHeight;
    const bodyLines = fittedScBody.lines;
    const bodyGap =
      bodyLines.length > 0
        ? Math.round(headSize * (fittedScSub.lines.length > 0 ? 0.3 : 0.42))
        : 0;
    const bodyBlockH = fittedScBody.blockHeight;

    const fixedPartsH =
      cardPadY * 2 + headerH + 22 + headBlockH + scSubTotalH + bodyGap + bodyBlockH + 24 + footerH;
    const photoAttachH = slidePhotoImg
      ? Math.max(
          Math.round(height * (isWide ? 0.18 : 0.2)),
          Math.min(
            Math.round(height * (isWide ? 0.36 : isTall ? 0.36 : 0.39)),
            maxCardH - fixedPartsH - photoGap
          )
        )
      : 0;
    const cardH = Math.min(maxCardH, fixedPartsH + photoGap + photoAttachH);

    const topMargin = Math.round(height * (isTall ? 0.095 : 0.06));
    const botMargin = Math.round(height * (isTall ? 0.095 : 0.06));
    const cardY =
      scPos === 'top'
        ? topMargin
        : scPos === 'bottom'
          ? Math.max(topMargin, height - botMargin - cardH)
          : Math.max(topMargin, Math.round((height - cardH) / 2));

    // 3. Draw elevated rounded social card
    ctx.save();
    ctx.shadowColor = outerIsLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = cardBgHex;
    drawRoundedRect(ctx, outerPadX, cardY, cardW, cardH, 28);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = cardBorderHex;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, outerPadX, cardY, cardW, cardH, 28);
    ctx.stroke();
    ctx.restore();

    // 4. Card Header: Circular Avatar + Brand Name + Verified Badge + @handle + Slide Counter
    const contentX = outerPadX + cardPadX;
    const headerY = cardY + cardPadY;
    const avatarSize = isWide ? 52 : 62;
    const avatarCx = contentX + avatarSize / 2;
    const avatarCy = headerY + avatarSize / 2;

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = logoImg ? '#FFFFFF' : accentHex;
    ctx.fill();
    ctx.clip();
    if (logoImg) {
      drawContainedLogo(
        ctx,
        logoImg,
        contentX + 6,
        headerY + 6,
        avatarSize - 12,
        avatarSize - 12
      );
    } else {
      ctx.fillStyle = getRelativeLuminance(accentHex) > 0.54 ? '#0F172A' : '#FFFFFF';
      ctx.font = `800 ${Math.round(avatarSize * 0.46)}px ${headingFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        (activeBrand.brandName.trim()[0] || 'M').toUpperCase(),
        avatarCx,
        avatarCy + 2
      );
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = cardBorderHex;
    ctx.lineWidth = 2;
    ctx.stroke();

    const nameX = contentX + avatarSize + 16;
    const nameSize = isWide ? 22 : 26;
    ctx.font = `800 ${nameSize}px ${bodyFont}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = cardIsLight ? '#0F172A' : '#F8FAFC';
    const nameY = headerY + 4;
    ctx.fillText(activeBrand.brandName, nameX, nameY);
    const nameW = ctx.measureText(activeBrand.brandName).width;

    // Crisp verified checkmark circle
    const badgeR = isWide ? 9 : 11;
    const badgeCx = nameX + nameW + 10 + badgeR;
    const badgeCy = nameY + Math.round(nameSize * 0.52);
    ctx.beginPath();
    ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = '#1D9BF0';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(badgeCx - badgeR * 0.42, badgeCy + badgeR * 0.02);
    ctx.lineTo(badgeCx - badgeR * 0.1, badgeCy + badgeR * 0.36);
    ctx.lineTo(badgeCx + badgeR * 0.45, badgeCy - badgeR * 0.3);
    ctx.stroke();

    // Handle subline
    ctx.font = `500 ${isWide ? 16 : 19}px ${bodyFont}`;
    ctx.fillStyle = mutedInk;
    ctx.fillText(watermarkText.slice(0, 34), nameX, nameY + nameSize + 4);

    // Top-right counter or kicker
    const rightMeta =
      totalSlides > 1
        ? `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
        : slide.kicker?.trim() && slide.kicker.trim().toUpperCase() !== 'CAROUSEL'
          ? slide.kicker.trim().slice(0, 22)
          : '';
    if (rightMeta) {
      ctx.textAlign = 'right';
      ctx.font = `600 ${isWide ? 16 : 18}px "JetBrains Mono", monospace`;
      ctx.fillStyle = mutedInk;
      ctx.fillText(rightMeta, outerPadX + cardW - cardPadX, nameY + 4);
    }
    ctx.restore();

    // 5. Post Hook (Headline) & Body Copy
    const copyStartY = headerY + headerH + 22;
    const headFontCss = `700 ${headSize}px ${bodyFont}`;
    ctx.font = headFontCss;
    const hSpaceW = ctx.measureText(' ').width;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    wrappedHead.forEach((line, lineIdx) => {
      const lineW = line.reduce(
        (acc, tok, idx) => acc + (idx > 0 ? hSpaceW : 0) + ctx.measureText(tok.text).width,
        0
      );
      let cx = scCentered ? Math.round(outerPadX + (cardW - lineW) / 2) : contentX;
      const ly = copyStartY + lineIdx * headLH;
      line.forEach((tok, idx) => {
        if (idx > 0) cx += hSpaceW;
        ctx.fillStyle = hasCustomBold && tok.highlighted ? accentHex : primaryInk;
        ctx.fillText(tok.text, cx, ly);
        cx += ctx.measureText(tok.text).width;
      });
    });

    if (fittedScSub.lines.length > 0) {
      const subY = copyStartY + headBlockH + scSubGap;
      ctx.save();
      ctx.font = `700 ${fittedScSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(primaryInk, 0.86);
      ctx.textAlign = scCentered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      const subX = scCentered ? Math.round(outerPadX + cardW / 2) : contentX;
      fittedScSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, subX, subY + idx * fittedScSub.lineHeight);
      });
      ctx.restore();
    }

    const bodyStartY = copyStartY + headBlockH + scSubTotalH + bodyGap;
    if (bodyLines.length > 0) {
      const scBodyAlign = resolveBodyAlign(scCentered ? 'center' : 'left');
      const bx = resolveBodyAnchorX(scBodyAlign, contentX, innerW, Math.round(outerPadX + cardW / 2));
      const maxScBodyBottom = slidePhotoImg
        ? cardY + cardH - cardPadY - footerH - photoAttachH - photoGap - 10
        : cardY + cardH - cardPadY - footerH - 12;
      ctx.save();
      ctx.font = `400 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = bodyInk;
      ctx.textAlign = scBodyAlign;
      ctx.textBaseline = 'top';
      drawMultilineText(ctx, bodyLines, bx, bodyStartY, bodyLH, maxScBodyBottom, {
        markerColor: accentHex,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
      ctx.restore();
    }

    // 6. Optional embedded rounded photo attachment inside post card
    if (slidePhotoImg && photoAttachH > 0) {
      const imgY = bodyStartY + bodyBlockH + photoGap;
      ctx.save();
      drawRoundedRect(ctx, contentX, imgY, innerW, photoAttachH, 18);
      ctx.clip();
      drawCoverImageInBox(ctx, slidePhotoImg, contentX, imgY, innerW, photoAttachH, 0, photoFocusY);
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, contentX, imgY, innerW, photoAttachH, 18);
      ctx.strokeStyle = cardBorderHex;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 7. Minimalist organic social footer bar (Divider + Heart / Comment / Share / Bookmark icons)
    const footTopY = cardY + cardH - cardPadY - footerH + 10;
    ctx.save();
    ctx.strokeStyle = cardBorderHex;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(contentX, footTopY);
    ctx.lineTo(contentX + innerW, footTopY);
    ctx.stroke();

    const iconY = footTopY + Math.round((footerH - 10) * 0.56);
    const iconStroke = mutedInk;
    ctx.strokeStyle = iconStroke;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Heart icon
    const hx = contentX + 12;
    ctx.beginPath();
    ctx.moveTo(hx, iconY + 7);
    ctx.bezierCurveTo(hx - 12, iconY - 1, hx - 11, iconY - 11, hx - 4, iconY - 11);
    ctx.bezierCurveTo(hx - 1, iconY - 11, hx, iconY - 8, hx, iconY - 7);
    ctx.bezierCurveTo(hx, iconY - 8, hx + 1, iconY - 11, hx + 4, iconY - 11);
    ctx.bezierCurveTo(hx + 11, iconY - 11, hx + 12, iconY - 1, hx, iconY + 7);
    ctx.stroke();

    // Comment bubble icon
    const cxIcon = hx + 46;
    ctx.beginPath();
    ctx.arc(cxIcon, iconY - 2, 9.5, 0.25 * Math.PI, 1.95 * Math.PI);
    ctx.lineTo(cxIcon + 9, iconY + 7);
    ctx.closePath();
    ctx.stroke();

    // Repost / Share arrows icon
    const rxIcon = cxIcon + 46;
    ctx.beginPath();
    ctx.moveTo(rxIcon - 9, iconY - 6);
    ctx.lineTo(rxIcon + 7, iconY - 6);
    ctx.lineTo(rxIcon + 3, iconY - 10);
    ctx.moveTo(rxIcon + 9, iconY + 3);
    ctx.lineTo(rxIcon - 7, iconY + 3);
    ctx.lineTo(rxIcon - 3, iconY + 7);
    ctx.stroke();

    // Right bookmark icon + subtle credit text
    const bkx = contentX + innerW - 10;
    ctx.beginPath();
    ctx.moveTo(bkx - 7, iconY - 10);
    ctx.lineTo(bkx + 7, iconY - 10);
    ctx.lineTo(bkx + 7, iconY + 8);
    ctx.lineTo(bkx, iconY + 2);
    ctx.lineTo(bkx - 7, iconY + 8);
    ctx.closePath();
    ctx.stroke();

    const footNote = (slide.photoCredit?.trim() || 'Simpan & bagikan jika bermanfaat').slice(0, 42);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${isWide ? 14 : 16}px ${bodyFont}`;
    ctx.fillStyle = mutedInk;
    ctx.fillText(footNote, bkx - 22, iconY);
    ctx.restore();
    return;
  }

  // =========================================================================
  // GROWTH TEMPLATE 8: BIG STAT / ANGKA HERO (big-stat)
  // Oversized focal statistic/number + accent bar + crisp headline takeaway
  // + optional subtle background photo scrim (high-save research/education card)
  // =========================================================================
  if (isBigStatLayout) {
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';
    const bsPos: CarouselTextPosition = slide.textPosition ?? 'center';
    const bsCentered = slide.textAlign === 'center';

    const surfaceHex = slideOverrideBgHex
      ? slideOverrideBgHex
      : slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? sanitizeHexColor(slide.overlayCustomColor, basePalette.bgTop)
        : slide.overlayTone === 'brand-light'
          ? resolveCarouselOverlayColor(activeBrand, 'brand-light')
          : slide.overlayTone === 'dark-cinematic'
            ? '#0B1220'
            : basePalette.bgTop;

    const surfaceIsLight = getRelativeLuminance(surfaceHex) > 0.56;
    const bsTextTone: VisualTextTone = slide.textTone ?? 'auto';
    const bsColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: slidePhotoImg ? (bsTextTone === 'dark' ? '#F8F6F2' : surfaceHex) : surfaceHex,
      textTone: bsTextTone,
    });
    const titleInk = bsColors.titleColor;
    const bodyInk =
      bsTextTone === 'brand-accent'
        ? withAlpha(brandVisual.accentColor, 0.92)
        : bsColors.bodyColor;
    const accentHex =
      surfaceIsLight && getRelativeLuminance(basePalette.accent) > 0.62
        ? darkenHex(basePalette.accent, 0.72)
        : !surfaceIsLight && getRelativeLuminance(basePalette.accent) < 0.24
          ? '#F59E3F'
          : basePalette.accent;
    const statInk =
      bsTextTone === 'auto'
        ? accentHex
        : bsTextTone === 'brand-accent'
          ? brandVisual.accentColor
          : titleInk;

    // 1. Background: full-bleed photo + adaptive scrim OR clean editorial surface
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
      const rawOp = typeof slide.overlayOpacity === 'number' ? overlayOpacityPct : 75;
      const alpha = Math.max(0, Math.min(0.95, rawOp / 100));
      const tintHex = bsTextTone === 'dark' ? '#F8F6F2' : surfaceHex;
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, withAlpha(tintHex, Math.min(0.95, alpha * 0.88)));
      grad.addColorStop(0.5, withAlpha(tintHex, Math.min(0.95, alpha * 0.94)));
      grad.addColorStop(1, withAlpha(tintHex, Math.min(0.97, alpha)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      drawSoftFabricTexture(ctx, 0, 0, width, height, surfaceHex, accentHex);
    }

    const padSide = Math.round(width * 0.075);
    const maxW = width - padSide * 2;
    const topY = Math.round(height * (isTall ? 0.08 : 0.055));

    // 2. Top brand mark + slide counter
    const headerLightInk = slidePhotoImg ? bsTextTone !== 'dark' && !surfaceIsLight : !surfaceIsLight;
    ctx.save();
    let markX = padSide;
    if (logoImg) {
      const { drawW } = drawContainedLogo(ctx, logoImg, padSide, topY, 115, isWide ? 42 : 50);
      markX = padSide + drawW + 12;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = headerLightInk ? '#FFFFFF' : '#162A47';
    ctx.font = `800 ${isWide ? 22 : 26}px ${bodyFont}`;
    ctx.fillText(activeBrand.brandName, markX, topY + 2);
    ctx.fillStyle = headerLightInk ? 'rgba(255,255,255,0.78)' : 'rgba(22,42,71,0.72)';
    ctx.font = `600 ${isWide ? 13 : 15}px "JetBrains Mono", monospace`;
    ctx.fillText(watermarkText.toUpperCase().slice(0, 30), markX, topY + (isWide ? 28 : 31));
    if (totalSlides > 1) {
      ctx.textAlign = 'right';
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      ctx.fillStyle = headerLightInk ? 'rgba(255,255,255,0.88)' : 'rgba(22,42,71,0.82)';
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
        width - padSide,
        topY + 6
      );
    }
    ctx.restore();

    // 3. Extract giant hero stat from slide.statValue OR auto-detect from headline
    const autoStatMatch =
      /(?:Rp\.?\s?\d[\d.,]*(?:\s?(?:rb|jt|m|k))?|\d+(?:[.,]\d+)?\s?(?:%|x|X|\+|detik|menit|jam|hari|kali|rb|jt|K|M)|#\d+)/i.exec(
        slide.headline || ''
      );
    const rawStat = (
      slide.statValue?.trim() ||
      autoStatMatch?.[0]?.trim() ||
      (totalSlides > 1 ? String(slideIndex + 1).padStart(2, '0') : '100%')
    ).slice(0, 16);

    const kickerLabel = (slide.kicker ?? '').trim().toUpperCase().slice(0, 38);

    // Size giant stat so it always fits cleanly within maxW
    let statSize = Math.round((isWide ? 148 : isTall ? 205 : 186) * scaleMul.headline);
    const minStatSize = 84;
    ctx.font = `900 ${statSize}px ${headingFont}`;
    while (statSize > minStatSize && ctx.measureText(rawStat).width > maxW) {
      statSize -= 8;
      ctx.font = `900 ${statSize}px ${headingFont}`;
    }

    const headRaw = cleanSlideSentence(slide.headline || activeBrand.brandName);
    let headSize = Math.round((isWide ? 36 : isTall ? 48 : 44) * scaleMul.headline);
    const minHeadSize = Math.round(26 * scaleMul.minHeadlineMul);
    ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
    let headLines = wrapTextLines(ctx, headRaw, maxW, 3);
    while (headSize > minHeadSize && headLines.length > 3) {
      headSize -= 3;
      ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
      headLines = wrapTextLines(ctx, headRaw, maxW, 3);
    }
    const headLH = Math.round(headSize * 1.24);

    const fittedBsSub = fitSubheadline(
      slideSubheadline,
      maxW,
      Math.round((isWide ? 24 : isTall ? 32 : 29) * scaleMul.body),
      17,
      2
    );
    const bsSubGap = fittedBsSub.lines.length > 0 ? 12 : 0;
    const bsSubTotalH = fittedBsSub.lines.length > 0 ? bsSubGap + fittedBsSub.blockHeight : 0;

    const bodyRaw = cleanSlideMultiline(slide.body);
    const kickerH = kickerLabel ? 26 : 0;
    const kickerAfterGap = kickerLabel ? 10 : 0;
    const ruleGap = 24;
    const headGap = 22;
    const topSafeY = topY + (logoImg ? 78 : 66) + Math.round(height * 0.03);
    const bottomSafeY = Math.round(height * (isTall ? 0.11 : 0.075));
    const fixedStatHeadH =
      kickerH +
      kickerAfterGap +
      Math.round(statSize * 0.96) +
      ruleGap +
      6 +
      headGap +
      headLines.length * headLH +
      bsSubTotalH;
    const availBsBodyH = Math.max(96, height - topSafeY - bottomSafeY - fixedStatHeadH - 22);
    const fittedBsBody = fitParagraphBody(
      bodyRaw,
      maxW,
      availBsBodyH,
      Math.round((isWide ? 22 : isTall ? 30 : 27) * effectiveBodyScale),
      15,
      '400'
    );
    const bodySize = fittedBsBody.size;
    const bodyLH = fittedBsBody.lineHeight;
    const bodyLines = fittedBsBody.lines;

    const bodyGap = bodyLines.length > 0 ? 18 : 0;
    const totalContentH =
      fixedStatHeadH + bodyGap + (bodyLines.length > 0 ? fittedBsBody.blockHeight : 0);

    const blockStartY =
      bsPos === 'top'
        ? topSafeY
        : bsPos === 'bottom'
          ? Math.max(topSafeY, height - bottomSafeY - totalContentH)
          : Math.max(topSafeY, Math.round((height - totalContentH) / 2));

    const anchorX = bsCentered ? Math.round(width / 2) : padSide;
    ctx.save();
    ctx.textAlign = bsCentered ? 'center' : 'left';
    ctx.textBaseline = 'top';

    // Kicker label (ONLY drawn when non-empty; zero gap when cleared)
    if (kickerLabel) {
      ctx.font = `700 ${isWide ? 16 : 19}px "JetBrains Mono", monospace`;
      ctx.fillStyle = headerLightInk ? 'rgba(255,255,255,0.72)' : 'rgba(22,42,71,0.68)';
      ctx.fillText(kickerLabel, anchorX, blockStartY);
    }

    // Oversized Hero Stat
    const statY = blockStartY + kickerH + (kickerLabel ? 8 : 0);
    ctx.font = `900 ${statSize}px ${headingFont}`;
    ctx.fillStyle = statInk;
    ctx.fillText(rawStat, anchorX, statY);

    // Crisp editorial accent rule
    const ruleY = statY + Math.round(statSize * 0.96) + ruleGap;
    const ruleW = Math.round(width * 0.16);
    const ruleX = bsCentered ? Math.round((width - ruleW) / 2) : padSide;
    ctx.fillStyle = accentHex;
    drawRoundedRect(ctx, ruleX, ruleY, ruleW, 6, 3);
    ctx.fill();

    // Headline fact
    const headY = ruleY + 6 + headGap;
    ctx.font = `${headingWeight} ${headSize}px ${headingFont}`;
    ctx.fillStyle = titleInk;
    headLines.forEach((ln, idx) => {
      ctx.fillText(ln, anchorX, headY + idx * headLH);
    });

    // Optional Sub Judul directly beneath Headline
    if (fittedBsSub.lines.length > 0) {
      const subY = headY + headLines.length * headLH + bsSubGap;
      ctx.font = `700 ${fittedBsSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(titleInk, 0.88);
      fittedBsSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, anchorX, subY + idx * fittedBsSub.lineHeight);
      });
    }

    // Supporting body paragraph (supports paragraphs, auto-fit & custom bodyAlign)
    if (bodyLines.length > 0) {
      const bY = headY + headLines.length * headLH + bsSubTotalH + bodyGap;
      const bsBodyAlign = resolveBodyAlign(bsCentered ? 'center' : 'left');
      const bsBodyX = resolveBodyAnchorX(bsBodyAlign, padSide, maxW, Math.round(width / 2));
      ctx.textAlign = bsBodyAlign;
      ctx.font = `400 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = bodyInk;
      drawMultilineText(
        ctx,
        bodyLines,
        bsBodyX,
        bY,
        bodyLH,
        height - Math.round(height * 0.055),
        {
          markerColor: accentHex,
          fontSize: bodySize,
          fontFamily: bodyFont,
        }
      );
      ctx.textAlign = bsCentered ? 'center' : 'left';
    }

    // Subtle footer source credit (if provided)
    if (slide.photoCredit?.trim()) {
      ctx.textBaseline = 'bottom';
      ctx.font = `500 ${isWide ? 15 : 17}px "JetBrains Mono", monospace`;
      ctx.fillStyle = headerLightInk ? 'rgba(255,255,255,0.68)' : 'rgba(22,42,71,0.65)';
      ctx.fillText(
        slide.photoCredit.trim().slice(0, 56),
        anchorX,
        height - Math.round(height * (isTall ? 0.055 : 0.036))
      );
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // EDITORIAL TEMPLATE 2: SOBEKAN KERTAS (torn-paper — Dual-Photo + Top/Center/Bottom)
  // Dedicated Photo 1 (top) + organic ripped-paper ribbon (top / center / bottom)
  // + Dedicated Photo 2 (bottom, NEVER duplicates Photo 1)
  // + italic CTA closer + photo credit & optional circular slide badge
  // =========================================================================
  if (isTornPaperLayout) {
    const warmAccent =
      getRelativeLuminance(palette.accent) > 0.25 ? palette.accent : '#F5C400';
    const tornPosition: TornPaperPosition = slide.tornPosition ?? 'center';

    // Determine ribbon height dynamically based on text length (supports optional Sub Judul)
    const richHeadline = preserveRichSlideText(slide.headline);
    const richBody = preserveRichSlideText(slide.body);
    const tornParts: string[] = [];
    if (richHeadline && (!richBody || !richBody.toLowerCase().includes(richHeadline.toLowerCase().slice(0, 18)))) {
      tornParts.push(`**${richHeadline}**`);
    }
    if (slideSubheadline) {
      tornParts.push(`*${slideSubheadline}*`);
    }
    if (richBody) {
      tornParts.push(richBody);
    } else if (richHeadline && tornParts.length === 0) {
      tornParts.push(richHeadline);
    }
    const combinedMainCopy =
      tornParts.join('\n') ||
      'Tulis narasi utama di sini. Pakai **kata tebal** dan *kalimat aksen miring*.';
    const closerLine = slide.speakerName?.trim() || '';

    const bandMaxW = Math.round(width * 0.84);
    const bandLeftX = Math.round((width - bandMaxW) / 2);
    let mainSize = Math.round((aspectRatio === '1:1' ? 32 : 36) * effectiveBodyScale);
    const minMainSize = Math.round(16 * scaleMul.minHeadlineMul);
    const mainTokens = tokenizeRichParagraph(combinedMainCopy);
    const closerSize = Math.round((aspectRatio === '1:1' ? 30 : 34) * scaleMul.kicker);
    const maxRibbonTextH = Math.round(height * 0.42) - (closerLine ? closerSize + 36 : 0);
    let mainLines = wrapRichTokens(ctx, mainTokens, bandMaxW, mainSize, bodyFont, 22, '400', '800', '800');
    let mainLH = Math.round(mainSize * bodyLineHeightRatio);
    while (mainSize > minMainSize && measureRichLinesHeight(mainLines, mainLH) > maxRibbonTextH) {
      mainSize -= 2;
      mainLH = Math.round(mainSize * bodyLineHeightRatio);
      mainLines = wrapRichTokens(ctx, mainTokens, bandMaxW, mainSize, bodyFont, 22, '400', '800', '800');
    }
    const mainBlockH = measureRichLinesHeight(mainLines, mainLH);
    const textTotalH = mainBlockH + (closerLine ? closerSize + 36 : 0);
    const bandH = Math.max(
      Math.round(height * 0.22),
      Math.min(Math.round(height * 0.50), textTotalH + 74)
    );

    // Configurable tear position: top | center | bottom (keeps both photo slots clean & proportional)
    const minTopBandY = Math.round(height * 0.13);
    const footerSafeReserve = Math.max(
      Math.round(height * 0.15),
      Math.round(padY * 1.45) + 48
    );
    const maxBottomBandY = Math.max(minTopBandY, height - bandH - footerSafeReserve);
    const bandTopY =
      tornPosition === 'top'
        ? Math.max(minTopBandY, Math.round((height - bandH) * 0.18))
        : tornPosition === 'bottom'
          ? Math.min(maxBottomBandY, Math.round((height - bandH) * 0.78))
          : Math.round((height - bandH) * 0.5);
    const splitMidY = bandTopY + Math.round(bandH * 0.5);

    // 1. Top photo slot (Foto 1 — STRICTLY top visual, never duplicated below)
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, splitMidY + 6, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        0,
        width,
        splitMidY + 6,
        scrimHex || basePalette.bgTop,
        basePalette.accent
      );
    }

    // 2. Bottom photo slot (Foto 2 — STRICTLY second distinct visual, or complementary brand surface)
    const bottomStartY = splitMidY - 4;
    const bottomH = height - bottomStartY;
    if (secondaryPhotoImg) {
      drawCoverImageInBox(ctx, secondaryPhotoImg, 0, bottomStartY, width, bottomH, 0, 50);
    } else {
      drawSoftFabricTexture(
        ctx,
        0,
        bottomStartY,
        width,
        bottomH,
        darkenHex(scrimHex || basePalette.bgBottom, 0.76),
        basePalette.accent
      );
    }

    // Bottom readability gradient drawn BEFORE torn ribbon so it never tints the ribbon when positioned low
    const footGradTopY = Math.round(height * 0.82);
    const bottomGrad = ctx.createLinearGradient(0, footGradTopY, 0, height);
    bottomGrad.addColorStop(0, 'rgba(9, 18, 32, 0)');
    bottomGrad.addColorStop(1, 'rgba(9, 18, 32, 0.78)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, footGradTopY, width, height - footGradTopY);

    // 3. Organic torn-paper ribbon (defaults to warm cream #FFFDF5, adapts to Hitam / Putih / Brand!)
    const ribbonFillHex = slideOverrideBgHex ?? '#FFFDF5';
    const ribbonColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: ribbonFillHex,
      textTone: slide.textTone ?? 'auto',
    });
    const ribbonIsLight = getRelativeLuminance(ribbonFillHex) > 0.56;
    drawTornPaperBand(ctx, width, bandTopY, bandH, ribbonFillHex);

    // 4. Editorial text inside torn band (supports paragraphs & custom bodyAlign)
    const textStartY = bandTopY + Math.round((bandH - textTotalH) / 2);
    const tornAlign = resolveBodyAlign('center');
    const tornAnchorX = resolveBodyAnchorX(tornAlign, bandLeftX, bandMaxW, width / 2);
    const drawnTornEndY = drawRichWrappedLines(
      ctx,
      mainLines,
      tornAnchorX,
      textStartY,
      mainLH,
      tornAlign,
      mainSize,
      bodyFont,
      {
        normal: ribbonColors.bodyColor,
        bold: ribbonColors.titleColor,
        accentItalic: ribbonIsLight ? '#E5A800' : '#F6D465',
      },
      { normal: '400', bold: '800', italic: '800' }
    );

    if (closerLine) {
      ctx.save();
      ctx.font = `italic 400 ${closerSize}px ${bodyFont}`;
      ctx.fillStyle = ribbonColors.bodyColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(closerLine.slice(0, 56), width / 2, drawnTornEndY + 22);
      ctx.restore();
    }

    // 5. Bottom footer with photo credit + optional circular accent slide number badge
    drawBrandEditorialFooter({
      ctx,
      width,
      footerCenterY: height - Math.round(padY * 0.72),
      padX,
      activeBrand,
      watermarkText,
      bodyFont,
      logoImg,
      textColor: '#FFFFFF',
      subColor: 'rgba(255,255,255,0.88)',
      accentHex: warmAccent,
      slideIndex,
      photoCredit: slide.photoCredit?.trim() || '',
      badgeStyle: 'circle',
      showSlideNumber: totalSlides > 1,
    });
    return;
  }

  // =========================================================================
  // NEW EDITORIAL TEMPLATE 3: GRID KARTU 2x2 (directory-grid — Ref 3)
  // Soft textured linen/photo wash background (works 100% photo-free!)
  // + editorial rich headline + 2x2 crisp white directory/highlight cards
  // =========================================================================
  if (isDirectoryGridLayout) {
    const washBase =
      slideOverrideBgHex ??
      (slide.overlayTone === 'custom' && slide.overlayCustomColor
        ? slide.overlayCustomColor
        : slide.overlayTone === 'dark-cinematic'
          ? '#163147'
          : slide.overlayTone === 'brand-light'
            ? '#3B7EA1'
            : scrimHex || '#3B7EA1');
    const dirColors = resolvePhotoOverlayTextColors({
      activeBrand,
      palette: basePalette,
      scrimHex: washBase,
      textTone: slide.textTone ?? 'auto',
    });
    const isLightBg = getRelativeLuminance(washBase) > 0.62;
    const warmGold = isLightBg ? basePalette.accent : '#F5C954';
    const isVeryWhiteBg = getRelativeLuminance(washBase) > 0.9;

    // 1. Background: full photo with brand wash OR procedural crumpled fabric texture (photo-free!)
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
      const washAlpha = Math.max(0.32, Math.min(0.92, (overlayOpacityPct || 72) / 100));
      ctx.fillStyle = withAlpha(washBase, washAlpha);
      ctx.fillRect(0, 0, width, height);
    } else if (isVeryWhiteBg) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    } else {
      drawSoftFabricTexture(ctx, 0, 0, width, height, washBase, basePalette.accent);
    }

    // 2. Top editorial rich headline (supports **bold** + *italic accent*)
    const headRaw =
      preserveRichSlideText(slide.headline) ||
      `Berikut beberapa **poin unggulan** dari *${activeBrand.brandName}*`;
    const headTokens = tokenizeRichParagraph(headRaw);
    const headMaxW = Math.round(contentWidth * 0.96);
    let headSize = Math.round((aspectRatio === '1:1' ? 44 : 50) * scaleMul.headline);
    const minHeadSize = Math.round(32 * scaleMul.minHeadlineMul);
    let headLines = wrapRichTokens(ctx, headTokens, headMaxW, headSize, headingFont, 4, '300', '800', '400');
    while (headSize > minHeadSize && headLines.length > 3) {
      headSize -= 3;
      headLines = wrapRichTokens(ctx, headTokens, headMaxW, headSize, headingFont, 4, '300', '800', '400');
    }
    const headLH = Math.round(headSize * 1.24);
    const headStartY = Math.round(height * (aspectRatio === '1:1' ? 0.12 : 0.165));

    if (slide.kicker?.trim() && slide.kicker.trim().toUpperCase() !== 'CAROUSEL') {
      ctx.save();
      ctx.font = `700 ${Math.round(18 * scaleMul.kicker)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = dirColors.bodyColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(slide.kicker.trim().toUpperCase().slice(0, 36), padX, headStartY - 38);
      ctx.restore();
    }

    drawRichWrappedLines(
      ctx,
      headLines,
      padX,
      headStartY,
      headLH,
      'left',
      headSize,
      headingFont,
      {
        normal: dirColors.bodyColor,
        bold: dirColors.titleColor,
        accentItalic: warmGold,
      },
      { normal: '300', bold: '800', italic: '400' }
    );

    const fittedDirSub = fitSubheadline(
      slideSubheadline,
      headMaxW,
      Math.round((aspectRatio === '1:1' ? 24 : 27) * scaleMul.body),
      17,
      2
    );
    let afterDirHeadY = headStartY + headLines.length * headLH;
    if (fittedDirSub.lines.length > 0) {
      const subY = afterDirHeadY + 12;
      ctx.save();
      ctx.font = `700 ${fittedDirSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(dirColors.titleColor, 0.9);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fittedDirSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, padX, subY + idx * fittedDirSub.lineHeight);
      });
      ctx.restore();
      afterDirHeadY = subY + fittedDirSub.blockHeight;
    }

    // 3. White 2x2 Directory / Highlight Cards
    const cards = parseDirectoryCards(slide.body, cleanSlideSentence(slide.headline));
    const gridTopY = Math.max(
      afterDirHeadY + Math.round(height * 0.045),
      Math.round(height * 0.39)
    );
    const gridMaxBottomY = height - Math.round(padY * 1.65);
    const gridAvailH = Math.max(220, gridMaxBottomY - gridTopY);
    const gap = Math.round(contentWidth * 0.036);
    const cols = cards.length === 1 ? 1 : 2;
    const rows = Math.ceil(cards.length / cols);
    const cardW = cols === 1 ? contentWidth : Math.round((contentWidth - gap) / 2);
    const cardH = Math.min(
      Math.round(height * (rows === 1 ? 0.26 : 0.175)),
      Math.round((gridAvailH - (rows - 1) * gap) / rows)
    );

    cards.forEach((card, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const isOrphanCenter = cards.length === 3 && idx === 2;
      const cx = isOrphanCenter
        ? Math.round((width - cardW) / 2)
        : padX + col * (cardW + gap);
      const cy = gridTopY + row * (cardH + gap);

      // Crisp contrasting white card (or soft slate-tinted card when slide background is pure white)
      ctx.save();
      ctx.shadowColor = isVeryWhiteBg ? 'rgba(15, 23, 42, 0.08)' : 'rgba(8, 22, 38, 0.18)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = isVeryWhiteBg ? '#F6F8FB' : '#FFFFFF';
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 6);
      ctx.fill();
      ctx.restore();

      if (isVeryWhiteBg) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, cx, cy, cardW, cardH, 6);
        ctx.stroke();
      }

      const innerPadX = Math.round(cardW * 0.09);
      const innerMaxW = cardW - innerPadX * 2;
      const titleSize = Math.round((cols === 1 ? 36 : 30) * scaleMul.body);
      const subSize = Math.round((cols === 1 ? 26 : 23) * scaleMul.body);

      ctx.save();
      ctx.font = `800 ${titleSize}px ${headingFont}`;
      const titleLines = wrapTextLines(ctx, card.title, innerMaxW, 2);
      ctx.font = `400 ${subSize}px ${bodyFont}`;
      const subLines = card.subtitle ? wrapTextLines(ctx, card.subtitle, innerMaxW, 2) : [];

      const titleLH = Math.round(titleSize * 1.2);
      const subLH = Math.round(subSize * 1.28);
      const contentH =
        titleLines.length * titleLH + (subLines.length > 0 ? 8 + subLines.length * subLH : 0);
      let cursorY = cy + Math.round((cardH - contentH) / 2);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `800 ${titleSize}px ${headingFont}`;
      ctx.fillStyle = '#0D334A';
      titleLines.forEach((ln) => {
        ctx.fillText(ln, cx + innerPadX, cursorY);
        cursorY += titleLH;
      });

      if (subLines.length > 0) {
        cursorY += 6;
        ctx.font = `400 ${subSize}px ${bodyFont}`;
        ctx.fillStyle = '#335970';
        subLines.forEach((ln) => {
          ctx.fillText(ln, cx + innerPadX, cursorY);
          cursorY += subLH;
        });
      }
      ctx.restore();
    });

    // 4. Clean subtle editorial footer
    drawBrandEditorialFooter({
      ctx,
      width,
      footerCenterY: height - Math.round(padY * 0.72),
      padX,
      activeBrand,
      watermarkText,
      bodyFont,
      logoImg,
      textColor: dirColors.titleColor,
      subColor: dirColors.bodyColor,
      accentHex: warmGold,
      slideIndex,
      photoCredit: slide.photoCredit?.trim() || '',
      badgeStyle: 'plain',
    });
    return;
  }

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  if (isCta && layoutStyle === 'bold-split' && !hasPhoto) {
    grad.addColorStop(0, palette.accent);
    grad.addColorStop(1, palette.bgBottom);
  } else {
    grad.addColorStop(0, palette.bgTop);
    grad.addColorStop(1, palette.bgBottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Edge-to-edge backgrounds (full-bg, bright-vignette, news-card — now ALSO work without photo!)
  if (isFullBgPhoto) {
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(ctx, 0, 0, width, height, scrimHex || palette.bgTop, palette.accent);
    }

    if (overlayOpacityPct > 0) {
      const strength = overlayOpacityPct / 65;
      const stopAlpha = (base: number) =>
        Math.max(0, Math.min(0.97, Number((base * strength).toFixed(3))));

      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      if (textPosition === 'top') {
        scrim.addColorStop(0, withAlpha(scrimHex, stopAlpha(0.92)));
        scrim.addColorStop(0.50, withAlpha(scrimHex, stopAlpha(0.78)));
        scrim.addColorStop(0.76, withAlpha(scrimHex, stopAlpha(0.24)));
        scrim.addColorStop(1, withAlpha(scrimHex, stopAlpha(0.52)));
      } else if (textPosition === 'bottom') {
        scrim.addColorStop(0, withAlpha(scrimHex, stopAlpha(0.30)));
        scrim.addColorStop(0.36, withAlpha(scrimHex, stopAlpha(0.10)));
        scrim.addColorStop(0.58, withAlpha(scrimHex, stopAlpha(0.74)));
        scrim.addColorStop(1, withAlpha(scrimHex, stopAlpha(0.95)));
      } else {
        scrim.addColorStop(0, withAlpha(scrimHex, stopAlpha(0.42)));
        scrim.addColorStop(0.32, withAlpha(scrimHex, stopAlpha(0.60)));
        scrim.addColorStop(0.68, withAlpha(scrimHex, stopAlpha(0.72)));
        scrim.addColorStop(1, withAlpha(scrimHex, stopAlpha(0.88)));
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (isBrightVignettePhoto) {
    // @pesona.indonesia inspired: Keep upper/center vibrant (photo or soft brand texture), vignette ONLY near text zone
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(ctx, 0, 0, width, height, palette.accent, palette.bgTop);
    }

    // Subtle top header readability strip (keeps sky/subject bright)
    const topStrip = ctx.createLinearGradient(0, 0, 0, height * 0.16);
    topStrip.addColorStop(0, 'rgba(9, 18, 34, 0.44)');
    topStrip.addColorStop(1, 'rgba(9, 18, 34, 0)');
    ctx.fillStyle = topStrip;
    ctx.fillRect(0, 0, width, height * 0.16);

    if (overlayOpacityPct > 0) {
      const strength = overlayOpacityPct / 65;
      const stopAlpha = (base: number) =>
        Math.max(0, Math.min(0.96, Number((base * strength).toFixed(3))));
      const vig = ctx.createLinearGradient(0, 0, 0, height);
      if (textPosition === 'top') {
        vig.addColorStop(0, withAlpha(scrimHex, stopAlpha(0.94)));
        vig.addColorStop(0.44, withAlpha(scrimHex, stopAlpha(0.82)));
        vig.addColorStop(0.64, withAlpha(scrimHex, 0));
        vig.addColorStop(0.84, withAlpha(scrimHex, 0));
        vig.addColorStop(1, withAlpha(scrimHex, stopAlpha(0.64)));
      } else {
        vig.addColorStop(0, withAlpha(scrimHex, 0));
        vig.addColorStop(0.42, withAlpha(scrimHex, 0));
        vig.addColorStop(0.60, withAlpha(scrimHex, stopAlpha(0.68)));
        vig.addColorStop(0.80, withAlpha(scrimHex, stopAlpha(0.90)));
        vig.addColorStop(1, withAlpha(scrimHex, stopAlpha(0.96)));
      }
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (isNewsCardPhoto) {
    // @gnfi inspired: Full photo OR textured Brand Brain canvas; text sits in elevated floating editorial card
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, 0, 0, width, height, 0, photoFocusY);
    } else {
      drawSoftFabricTexture(ctx, 0, 0, width, height, scrimHex || palette.accent, palette.bgBottom);
    }

    const topEdge = ctx.createLinearGradient(0, 0, 0, height * 0.17);
    topEdge.addColorStop(0, 'rgba(9, 18, 34, 0.56)');
    topEdge.addColorStop(1, 'rgba(9, 18, 34, 0)');
    ctx.fillStyle = topEdge;
    ctx.fillRect(0, 0, width, height * 0.17);

    const bottomEdge = ctx.createLinearGradient(0, height * 0.78, 0, height);
    bottomEdge.addColorStop(0, 'rgba(9, 18, 34, 0)');
    bottomEdge.addColorStop(1, 'rgba(9, 18, 34, 0.72)');
    ctx.fillStyle = bottomEdge;
    ctx.fillRect(0, height * 0.78, width, height * 0.22);
  } else {
    // Subtle decorative geometry tied to brand accent
    ctx.save();
    ctx.fillStyle = withAlpha(palette.accent, isCover ? 0.13 : 0.08);
    ctx.beginPath();
    ctx.arc(
      width - padX * 0.4,
      isCover ? height * 0.18 : height * 0.85,
      Math.min(width, height) * 0.26,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Optional minimal frame border (only when not edge-to-edge photo)
  const frameTopY = Math.round(padY * 0.56);
  if (layoutStyle === 'minimal-frame' && !isEdgeToEdgePhoto) {
    ctx.strokeStyle = palette.lineColor;
    ctx.lineWidth = 3;
    drawRoundedRect(
      ctx,
      padX * 0.52,
      frameTopY,
      width - padX * 1.04,
      height - frameTopY * 2,
      24
    );
    ctx.stroke();
  }

  // Header: Brand Logo/Name (clean top without redundant slide bars/counter)
  const headerY = Math.round(padY * 0.84);
  const headerTextColor =
    isNewsCardPhoto || isBrightVignettePhoto ? '#FFFFFF' : effectiveTitleColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  if (logoImg) {
    const logoH = 50;
    const { drawW } = drawContainedLogo(ctx, logoImg, padX, headerY, 124, logoH);
    ctx.font = `700 24px ${bodyFont}`;
    ctx.fillStyle = headerTextColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(activeBrand.brandName, padX + drawW + 16, headerY + logoH / 2);
    ctx.textBaseline = 'top';
  } else {
    ctx.fillStyle = isNewsCardPhoto || isBrightVignettePhoto ? palette.accent : effectiveAccentColor;
    ctx.fillRect(padX, headerY + 4, 48, 7);
    ctx.font = `700 24px ${bodyFont}`;
    ctx.fillStyle = headerTextColor;
    ctx.fillText(activeBrand.brandName, padX, headerY + 20);
  }

  // Bold-split accent bar on cover
  if (layoutStyle === 'bold-split' && isCover) {
    ctx.fillStyle = effectiveAccentColor;
    ctx.fillRect(0, height - 16, width, 16);
  }

  // Main Slide Content Block (Kicker is 100% optional — when empty, zero text, zero badge, zero gap!)
  const kickerText = (slide.kicker ?? '').trim().toUpperCase().slice(0, 34);
  const hasKicker = kickerText.length > 0;
  const noPhotoStamp = hasKicker ? kickerText : activeBrand.brandName.toUpperCase();
  const headlineRaw = cleanSlideSentence(slide.headline.trim()) || activeBrand.brandName;
  const renderedHeadline = headlineRaw;
  const bodyRaw = cleanSlideMultiline(slide.body.trim());

  const footerY = height - padY - 62;

  const computeFittedHeadline = (
    text: string,
    maxW: number,
    baseSize: number,
    minSize: number,
    maxLines: number
  ): { size: number; lineHeight: number; lines: string[] } => {
    let size = baseSize;
    while (size >= minSize) {
      ctx.font = `${headingWeight} ${size}px ${headingFont}`;
      const allLines = wrapTextLines(ctx, text, maxW, maxLines + 2);
      if (allLines.length <= maxLines) {
        return { size, lineHeight: Math.round(size * 1.18), lines: allLines };
      }
      size -= 4;
    }
    ctx.font = `${headingWeight} ${minSize}px ${headingFont}`;
    return {
      size: minSize,
      lineHeight: Math.round(minSize * 1.18),
      lines: wrapTextLines(ctx, text, maxW, maxLines + 1),
    };
  };

  const computeFittedBody = (
    text: string,
    maxW: number,
    baseSize: number,
    minSize: number,
    _maxLines: number,
    lineHeightRatio = bodyLineHeightRatio,
    maxHeightPx?: number
  ): { size: number; lineHeight: number; lines: BodyRenderLine[]; blockHeight: number } => {
    if (!text) {
      return {
        size: baseSize,
        lineHeight: Math.round(baseSize * lineHeightRatio),
        lines: [],
        blockHeight: 0,
      };
    }
    const effectiveMin = Math.max(20, minSize);
    const heightBudget = maxHeightPx ?? Math.round(height * 0.44);
    return fitParagraphBody(
      text,
      maxW,
      Math.max(84, heightBudget),
      Math.round(baseSize * bodyScaleMul),
      effectiveMin,
      '500',
      lineHeightRatio,
      36
    );
  };

  const safeTopY = headerY + 84;
  const safeBottomY = footerY - 46;

  // Helper to draw a textured Brand Brain visual panel when a layout is used without a photo
  const drawNoPhotoGraphicPanel = (
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    radius: number,
    labelStamp: string
  ) => {
    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, radius);
    ctx.clip();
    drawSoftFabricTexture(ctx, boxX, boxY, boxW, boxH, scrimHex || palette.accent, palette.bgTop);
    const onPanel = getContrastTextColor(scrimHex || palette.accent);
    ctx.font = `900 ${Math.round(Math.min(boxW, boxH) * 0.42)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(onPanel, 0.16);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      String(slideIndex + 1).padStart(2, '0'),
      boxX + boxW - 22,
      boxY + boxH - 8
    );
    ctx.font = `700 20px "JetBrains Mono", monospace`;
    ctx.fillStyle = withAlpha(onPanel, 0.85);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(labelStamp.slice(0, 28), boxX + 26, boxY + 24);
    ctx.restore();
  };

  if (isSplitPhoto || isSplitBottomPhoto) {
    // SPLIT PHOTO LAYOUT: split-top (photo top) OR split-bottom (editorial text top · photo bottom @gnfi)
    const placeTextTop = isSplitBottomPhoto || textPosition === 'top';
    const photoH = Math.round(
      height * (isSplitBottomPhoto ? (aspectRatio === '4:5' ? 0.42 : 0.38) : aspectRatio === '4:5' ? 0.39 : 0.36)
    );
    const photoRadius = 20;
    const isCentered = isCenteredText;
    const hasLeftEditorialBar = isSplitBottomPhoto && !isCentered;
    const editorialIndent = hasLeftEditorialBar ? 22 : 0;
    const textX = isCentered ? width / 2 : padX + editorialIndent;
    const maxTextW = isCentered ? contentWidth * 0.94 : contentWidth - editorialIndent;

    const baseSplitHeadline = isCover ? 58 : aspectRatio === '1:1' ? 44 : 48;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      maxTextW,
      Math.round(baseSplitHeadline * scaleMul.headline),
      Math.round(32 * scaleMul.minHeadlineMul),
      4 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(23 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.68) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 31 : 35) * scaleMul.body),
      23,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 10 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const splitZoneAvailH = placeTextTop
      ? Math.max(120, footerY - 30 - photoH - 26 - safeTopY)
      : Math.max(120, footerY - 30 - (headerY + 70 + photoH + 28));
    const maxSplitBodyH = Math.max(
      96,
      splitZoneAvailH - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 44
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 31 : 35) * scaleMul.body),
      23,
      12,
      bodyLineHeightRatio,
      maxSplitBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;
    const textBlockH =
      kickerGap +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      16 +
      6 +
      (bodyLines.length > 0 ? 22 + fittedBody.blockHeight : 0);

    let photoY: number;
    let kickerY: number;

    if (placeTextTop) {
      // Text on TOP, crisp photo card anchored cleanly above footer
      photoY = footerY - 30 - photoH;
      const topZoneH = Math.max(0, photoY - 26 - safeTopY);
      kickerY = safeTopY + Math.max(0, Math.round((topZoneH - textBlockH) / 2));
    } else {
      // Photo on TOP, text below (centered or anchored to bottom)
      photoY = headerY + 70;
      const lowerTop = photoY + photoH + 28;
      const lowerBottom = footerY - 30;
      const lowerAvail = Math.max(0, lowerBottom - lowerTop);
      if (textPosition === 'bottom') {
        kickerY = Math.max(lowerTop, lowerBottom - textBlockH);
      } else {
        kickerY = Math.max(lowerTop, lowerTop + Math.round((lowerAvail - textBlockH) / 2));
      }
    }

    ctx.save();
    if (isSplitBottomPhoto) {
      ctx.shadowColor = 'rgba(10, 22, 42, 0.24)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
    }
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, padX, photoY, contentWidth, photoH, photoRadius, photoFocusY);
    } else {
      drawNoPhotoGraphicPanel(padX, photoY, contentWidth, photoH, photoRadius, noPhotoStamp);
    }
    ctx.restore();

    ctx.strokeStyle = withAlpha(palette.accent, 0.35);
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, padX, photoY, contentWidth, photoH, photoRadius);
    ctx.stroke();

    // Vertical editorial accent bar on left for @gnfi-style split-bottom
    if (hasLeftEditorialBar) {
      const barH = Math.min(textBlockH, Math.max(80, (placeTextTop ? photoY - 22 : footerY - 28) - kickerY));
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, padX, kickerY + 2, 7, barH, 4);
      ctx.fill();
    }

    ctx.textAlign = isCentered ? 'center' : 'left';
    if (hasKicker) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(kickerText, textX, kickerY);
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = effectiveTitleColor;
    const headlineStartY = kickerY + kickerGap;
    const maxHeadlineBottom = placeTextTop ? photoY - 22 : footerY - 30;
    const maxHeadlineLines = Math.max(
      1,
      Math.min(fitted.lines.length, Math.floor((maxHeadlineBottom - headlineStartY) / fitted.lineHeight) || 1)
    );
    const drawnHeadlineLines = fitted.lines.slice(0, maxHeadlineLines);
    drawnHeadlineLines.forEach((line, idx) => {
      ctx.fillText(line, textX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterHeadlineY = headlineStartY + drawnHeadlineLines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0 && afterHeadlineY + subGap + fittedSub.lineHeight <= maxHeadlineBottom) {
      const subY = afterHeadlineY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(effectiveTitleColor, 0.88);
      ctx.textAlign = isCentered ? 'center' : 'left';
      fittedSub.lines.forEach((ln, idx) => {
        if (subY + idx * fittedSub.lineHeight <= maxHeadlineBottom) {
          ctx.fillText(ln, textX, subY + idx * fittedSub.lineHeight);
        }
      });
      afterHeadlineY = subY + fittedSub.blockHeight;
    }

    const dividerY = afterHeadlineY + 14;
    if (!hasLeftEditorialBar && dividerY + 8 < maxHeadlineBottom) {
      ctx.fillStyle = palette.accent;
      if (isCentered) {
        drawRoundedRect(ctx, width / 2 - 40, dividerY, 80, 6, 3);
      } else {
        drawRoundedRect(ctx, padX, dividerY, 80, 6, 3);
      }
      ctx.fill();
    }

    if (bodyLines.length > 0) {
      const bodyStartY = hasLeftEditorialBar ? dividerY + 4 : dividerY + 20;
      const maxBottomLimit = placeTextTop ? photoY - 14 : footerY - 22;
      const splitBoxLeft = isCentered ? Math.round((width - maxTextW) / 2) : padX + editorialIndent;
      const bAlign = resolveBodyAlign(isCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, splitBoxLeft, maxTextW, width / 2);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = effectiveBodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, maxBottomLimit, {
        markerColor: palette.accent,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  } else if (isNewsCardPhoto) {
    // FLOATING NEWS CARD LAYOUT (@gnfi): Crisp full photo + elevated solid/glass editorial card
    const isCentered = isCenteredText;
    const cardPadX = 36;
    const cardPadY = 30;
    const leftStripeW = isCentered ? 0 : 8;
    const stripeGap = isCentered ? 0 : 20;
    const innerMaxW = contentWidth - cardPadX * 2 - leftStripeW - stripeGap;

    const baseCardHeadline = isCover ? 54 : aspectRatio === '1:1' ? 42 : 46;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      innerMaxW,
      Math.round(baseCardHeadline * scaleMul.headline),
      Math.round(30 * scaleMul.minHeadlineMul),
      4 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(22 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.72) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      innerMaxW,
      Math.round((aspectRatio === '1:1' ? 30 : 34) * scaleMul.body),
      23,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 10 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const maxNewsCardH = Math.round(height * 0.68);
    const maxNewsBodyH = Math.max(
      96,
      maxNewsCardH - cardPadY * 2 - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 24
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      innerMaxW,
      Math.round((aspectRatio === '1:1' ? 30 : 34) * scaleMul.body),
      22,
      14,
      bodyLineHeightRatio,
      maxNewsBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;

    const innerContentH =
      kickerGap +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      (bodyLines.length > 0 ? 18 + fittedBody.blockHeight : 0);
    const cardH = Math.min(maxNewsCardH, innerContentH + cardPadY * 2);
    const cardY =
      textPosition === 'top'
        ? safeTopY + 12
        : textPosition === 'center'
        ? Math.max(safeTopY, Math.round(safeTopY + (safeBottomY - safeTopY - cardH) / 2))
        : Math.max(safeTopY, footerY - 34 - cardH);

    // Draw elevated floating editorial card
    ctx.save();
    ctx.shadowColor = 'rgba(7, 16, 30, 0.38)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = withAlpha(palette.bgTop, 0.94);
    drawRoundedRect(ctx, padX, cardY, contentWidth, cardH, 22);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = withAlpha(palette.accent, 0.45);
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, padX, cardY, contentWidth, cardH, 22);
    ctx.stroke();

    // Accent bar (left stripe or top centered bar)
    ctx.fillStyle = palette.accent;
    if (isCentered) {
      drawRoundedRect(ctx, width / 2 - 42, cardY + 14, 84, 6, 3);
    } else {
      drawRoundedRect(ctx, padX + cardPadX - 8, cardY + cardPadY, leftStripeW, cardH - cardPadY * 2, 4);
    }
    ctx.fill();

    const textX = isCentered ? width / 2 : padX + cardPadX + stripeGap;
    const kickerY = cardY + cardPadY + (isCentered ? 6 : 0);

    ctx.textAlign = isCentered ? 'center' : 'left';
    if (hasKicker) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(kickerText, textX, kickerY);
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = palette.titleColor;
    const headlineStartY = kickerY + kickerGap;
    const maxCardBottom = cardY + cardH - cardPadY + 6;
    const maxHeadlineLines = Math.max(
      1,
      Math.min(fitted.lines.length, Math.floor((maxCardBottom - headlineStartY) / fitted.lineHeight) || 1)
    );
    const drawnHeadlineLines = fitted.lines.slice(0, maxHeadlineLines);
    drawnHeadlineLines.forEach((line, idx) => {
      ctx.fillText(line, textX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterNewsHeadY = headlineStartY + drawnHeadlineLines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0 && afterNewsHeadY + subGap + fittedSub.lineHeight <= maxCardBottom) {
      const subY = afterNewsHeadY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(palette.titleColor, 0.88);
      ctx.textAlign = isCentered ? 'center' : 'left';
      fittedSub.lines.forEach((ln, idx) => {
        if (subY + idx * fittedSub.lineHeight <= maxCardBottom) {
          ctx.fillText(ln, textX, subY + idx * fittedSub.lineHeight);
        }
      });
      afterNewsHeadY = subY + fittedSub.blockHeight;
    }

    if (bodyLines.length > 0) {
      const bodyStartY = afterNewsHeadY + 14;
      const boxLeftX = isCentered ? padX + cardPadX : padX + cardPadX + stripeGap;
      const bAlign = resolveBodyAlign(isCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, boxLeftX, innerMaxW, width / 2);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = palette.bodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, maxCardBottom, {
        markerColor: palette.accent,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  } else if (isGalleryFramePhoto) {
    // GALLERY / POLAROID EDITORIAL FRAME (@pesona.indonesia + Personal Brand)
    const isCentered = isCenteredText;
    const frameW = Math.round(contentWidth * 0.92);
    const frameX = Math.round((width - frameW) / 2);
    const framePad = 18;
    const chinH = 44;
    const photoH = Math.round(height * (aspectRatio === '4:5' ? 0.37 : 0.34));
    const frameH = framePad + photoH + chinH;

    const textX = isCentered ? width / 2 : padX;
    const maxTextW = isCentered ? contentWidth * 0.92 : contentWidth;

    const baseGalHeadline = isCover ? 48 : aspectRatio === '1:1' ? 38 : 42;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      maxTextW,
      Math.round(baseGalHeadline * scaleMul.headline),
      Math.round(28 * scaleMul.minHeadlineMul),
      4 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(22 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.65) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 30 : 34) * scaleMul.body),
      22,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 10 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const galAvailZoneH =
      textPosition === 'top'
        ? Math.max(120, footerY - 30 - frameH - 24 - safeTopY)
        : Math.max(120, footerY - 28 - (headerY + 68 + frameH + 26));
    const maxGalBodyH = Math.max(
      96,
      galAvailZoneH - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 40
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 30 : 34) * scaleMul.body),
      22,
      12,
      bodyLineHeightRatio,
      maxGalBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;
    const textBlockH =
      kickerGap +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      14 +
      6 +
      (bodyLines.length > 0 ? 18 + fittedBody.blockHeight : 0);

    let frameY: number;
    let kickerY: number;
    if (textPosition === 'top') {
      frameY = footerY - 30 - frameH;
      const topAvail = Math.max(0, frameY - 24 - safeTopY);
      kickerY = safeTopY + Math.max(0, Math.round((topAvail - textBlockH) / 2));
    } else {
      frameY = headerY + 68;
      const lowerTop = frameY + frameH + 26;
      const lowerBottom = footerY - 28;
      const lowerAvail = Math.max(0, lowerBottom - lowerTop);
      kickerY =
        textPosition === 'bottom'
          ? Math.max(lowerTop, lowerBottom - textBlockH)
          : Math.max(lowerTop, lowerTop + Math.round((lowerAvail - textBlockH) / 2));
    }

    // Crisp museum/Polaroid mat frame with realistic shadow
    ctx.save();
    ctx.shadowColor = 'rgba(11, 23, 42, 0.28)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 16);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(22, 42, 71, 0.12)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 16);
    ctx.stroke();

    if (slidePhotoImg) {
      drawCoverImageInBox(
        ctx,
        slidePhotoImg,
        frameX + framePad,
        frameY + framePad,
        frameW - framePad * 2,
        photoH,
        8,
        photoFocusY
      );
    } else {
      drawNoPhotoGraphicPanel(
        frameX + framePad,
        frameY + framePad,
        frameW - framePad * 2,
        photoH,
        8,
        activeBrand.brandName.toUpperCase()
      );
    }

    // Subtle Polaroid chin caption stamp (left kicker shown ONLY when non-empty)
    ctx.font = `600 17px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';
    if (hasKicker) {
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'left';
      ctx.fillText(
        kickerText.slice(0, 26),
        frameX + framePad + 2,
        frameY + framePad + photoH + chinH / 2
      );
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(
      watermarkText,
      frameX + frameW - framePad - 2,
      frameY + framePad + photoH + chinH / 2
    );
    ctx.textBaseline = 'top';

    ctx.textAlign = isCentered ? 'center' : 'left';
    if (hasKicker) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(kickerText, textX, kickerY);
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = effectiveTitleColor;
    const headlineStartY = kickerY + kickerGap;
    const maxLimitY = textPosition === 'top' ? frameY - 14 : footerY - 22;
    const maxHeadlineLines = Math.max(
      1,
      Math.min(fitted.lines.length, Math.floor((maxLimitY - headlineStartY) / fitted.lineHeight) || 1)
    );
    const drawnHeadlineLines = fitted.lines.slice(0, maxHeadlineLines);
    drawnHeadlineLines.forEach((line, idx) => {
      ctx.fillText(line, textX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterGalHeadY = headlineStartY + drawnHeadlineLines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0 && afterGalHeadY + subGap + fittedSub.lineHeight <= maxLimitY) {
      const subY = afterGalHeadY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(effectiveTitleColor, 0.88);
      ctx.textAlign = isCentered ? 'center' : 'left';
      fittedSub.lines.forEach((ln, idx) => {
        if (subY + idx * fittedSub.lineHeight <= maxLimitY) {
          ctx.fillText(ln, textX, subY + idx * fittedSub.lineHeight);
        }
      });
      afterGalHeadY = subY + fittedSub.blockHeight;
    }

    const dividerY = afterGalHeadY + 14;
    if (dividerY + 8 < maxLimitY) {
      ctx.fillStyle = palette.accent;
      if (isCentered) {
        drawRoundedRect(ctx, width / 2 - 36, dividerY, 72, 5, 3);
      } else {
        drawRoundedRect(ctx, padX, dividerY, 72, 5, 3);
      }
      ctx.fill();
    }

    if (bodyLines.length > 0) {
      const bodyStartY = dividerY + 18;
      const galBoxLeft = isCentered ? Math.round((width - maxTextW) / 2) : padX;
      const bAlign = resolveBodyAlign(isCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, galBoxLeft, maxTextW, width / 2);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = effectiveBodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, maxLimitY, {
        markerColor: palette.accent,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  } else if (isSplitSidePhoto) {
    // VERTICAL SPLIT SIDE (FOTO / PANEL BRAND KIRI · TEKS KANAN — @gnfi infographic & portrait style)
    const colGap = Math.round(contentWidth * 0.045);
    const photoW = Math.round(contentWidth * 0.45);
    const textColW = contentWidth - photoW - colGap;
    const photoX = padX;
    const textColX = padX + photoW + colGap;
    const zoneTopY = headerY + 76;
    const zoneBottomY = footerY - 34;
    const zoneH = Math.max(260, zoneBottomY - zoneTopY);

    ctx.save();
    ctx.shadowColor = 'rgba(10, 22, 42, 0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    if (slidePhotoImg) {
      drawCoverImageInBox(ctx, slidePhotoImg, photoX, zoneTopY, photoW, zoneH, 20, photoFocusY);
    } else {
      drawNoPhotoGraphicPanel(photoX, zoneTopY, photoW, zoneH, 20, noPhotoStamp);
    }
    ctx.restore();

    ctx.strokeStyle = withAlpha(palette.accent, 0.35);
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, photoX, zoneTopY, photoW, zoneH, 20);
    ctx.stroke();

    const baseSideHeadline = isCover ? 48 : aspectRatio === '1:1' ? 40 : 44;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      textColW,
      Math.round(baseSideHeadline * scaleMul.headline),
      Math.round(28 * scaleMul.minHeadlineMul),
      5 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(22 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.72) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      textColW,
      Math.round((aspectRatio === '1:1' ? 29 : 32) * scaleMul.body),
      21,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 10 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const maxSideBodyH = Math.max(
      96,
      zoneH - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 54
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      textColW,
      Math.round((aspectRatio === '1:1' ? 29 : 32) * scaleMul.body),
      21,
      16,
      bodyLineHeightRatio,
      maxSideBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;
    const textBlockH =
      kickerGap +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      18 +
      6 +
      (bodyLines.length > 0 ? 22 + fittedBody.blockHeight : 0);

    const kickerY =
      textPosition === 'top'
        ? zoneTopY + 8
        : textPosition === 'bottom'
        ? Math.max(zoneTopY, zoneBottomY - textBlockH)
        : Math.max(zoneTopY, zoneTopY + Math.round((zoneH - textBlockH) / 2));

    if (!isCover && !isCta) {
      ctx.font = `800 96px "JetBrains Mono", monospace`;
      ctx.fillStyle = withAlpha(palette.accent, 0.16);
      ctx.textAlign = 'left';
      ctx.fillText(`0${slideIndex}`, textColX, Math.max(zoneTopY - 8, kickerY - 76));
    }

    ctx.textAlign = 'left';
    if (hasKicker) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(kickerText, textColX, kickerY);
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = effectiveTitleColor;
    const headlineStartY = kickerY + kickerGap;
    const maxHeadlineLines = Math.max(
      1,
      Math.min(fitted.lines.length, Math.floor((zoneBottomY - headlineStartY) / fitted.lineHeight) || 1)
    );
    const drawnHeadlineLines = fitted.lines.slice(0, maxHeadlineLines);
    drawnHeadlineLines.forEach((line, idx) => {
      ctx.fillText(line, textColX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterSideHeadY = headlineStartY + drawnHeadlineLines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0 && afterSideHeadY + subGap + fittedSub.lineHeight <= zoneBottomY) {
      const subY = afterSideHeadY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(effectiveTitleColor, 0.88);
      ctx.textAlign = 'left';
      fittedSub.lines.forEach((ln, idx) => {
        if (subY + idx * fittedSub.lineHeight <= zoneBottomY) {
          ctx.fillText(ln, textColX, subY + idx * fittedSub.lineHeight);
        }
      });
      afterSideHeadY = subY + fittedSub.blockHeight;
    }

    const dividerY = afterSideHeadY + 16;
    if (dividerY + 8 < zoneBottomY) {
      ctx.fillStyle = palette.accent;
      drawRoundedRect(ctx, textColX, dividerY, 72, 6, 3);
      ctx.fill();
    }

    if (bodyLines.length > 0) {
      const bodyStartY = dividerY + 20;
      const bAlign = resolveBodyAlign('left');
      const bX = resolveBodyAnchorX(bAlign, textColX, textColW);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = effectiveBodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, zoneBottomY + 8, {
        markerColor: palette.accent,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  } else if (isFullBgPhoto || isBrightVignettePhoto) {
    // FULL-BLEED CINEMATIC (full-bg) OR BRIGHT VIGNETTE (@pesona.indonesia)
    const isCentered = isCenteredText;
    const textX = isCentered ? width / 2 : padX;
    const maxTextW = isCentered ? contentWidth * 0.92 : contentWidth;

    const baseFullHeadline = isCover ? 68 : isCta ? 60 : 54;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      maxTextW,
      Math.round(baseFullHeadline * scaleMul.headline),
      Math.round(38 * scaleMul.minHeadlineMul),
      4 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(24 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.72) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 34 : 38) * scaleMul.body),
      24,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 12 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const maxFullBodyH = Math.max(
      110,
      safeBottomY - safeTopY - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 64
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      maxTextW,
      Math.round((aspectRatio === '1:1' ? 34 : 38) * scaleMul.body),
      24,
      16,
      bodyLineHeightRatio,
      maxFullBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;
    const textBlockH =
      kickerGap +
      (hasKicker && isBrightVignettePhoto ? 8 : 0) +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      20 +
      6 +
      (bodyLines.length > 0 ? 26 + fittedBody.blockHeight : 0);

    // Bright vignette defaults to bottom anchor so the upper photo stays bright and unobstructed
    const effectivePos =
      isBrightVignettePhoto && slide.textPosition === undefined ? 'bottom' : textPosition;
    const kickerY =
      effectivePos === 'top'
        ? safeTopY + 12
        : effectivePos === 'bottom'
        ? Math.max(safeTopY, safeBottomY - textBlockH)
        : Math.max(safeTopY, Math.round(safeTopY + (safeBottomY - safeTopY - textBlockH) / 2));

    ctx.textAlign = isCentered ? 'center' : 'left';
    if (hasKicker) {
      if (isBrightVignettePhoto) {
        // Crisp travel-editorial kicker pill (ONLY drawn when kicker has text!)
        ctx.font = `700 ${Math.round(kickerSize * 0.92)}px "JetBrains Mono", monospace`;
        const pillW = Math.min(maxTextW, ctx.measureText(kickerText).width + 28);
        const pillH = Math.round(kickerSize * 1.55);
        const pillX = isCentered ? width / 2 - pillW / 2 : padX;
        ctx.fillStyle = withAlpha(effectiveAccentColor, 0.92);
        drawRoundedRect(ctx, pillX, kickerY - 4, pillW, pillH, 8);
        ctx.fill();
        ctx.fillStyle = getContrastTextColor(effectiveAccentColor);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(kickerText, pillX + pillW / 2, kickerY - 4 + pillH / 2);
        ctx.textBaseline = 'top';
        ctx.textAlign = isCentered ? 'center' : 'left';
      } else {
        ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = effectiveAccentColor;
        ctx.fillText(kickerText, textX, kickerY);
      }
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = effectiveTitleColor;
    const headlineStartY = kickerY + kickerGap + (hasKicker && isBrightVignettePhoto ? 8 : 0);
    fitted.lines.forEach((line, idx) => {
      ctx.fillText(line, textX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterFullHeadY = headlineStartY + fitted.lines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0) {
      const subY = afterFullHeadY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(effectiveTitleColor, 0.9);
      ctx.textAlign = isCentered ? 'center' : 'left';
      fittedSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, textX, subY + idx * fittedSub.lineHeight);
      });
      afterFullHeadY = subY + fittedSub.blockHeight;
    }

    const dividerY = afterFullHeadY + 18;
    ctx.fillStyle = effectiveAccentColor;
    if (isCentered) {
      drawRoundedRect(ctx, width / 2 - 44, dividerY, 88, 6, 3);
    } else {
      drawRoundedRect(ctx, padX, dividerY, 88, 6, 3);
    }
    ctx.fill();

    if (bodyLines.length > 0) {
      const bodyStartY = dividerY + 24;
      const fullBoxLeft = isCentered ? Math.round((width - maxTextW) / 2) : padX;
      const bAlign = resolveBodyAlign(isCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, fullBoxLeft, maxTextW, width / 2);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = effectiveBodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, footerY - 24, {
        markerColor: effectiveAccentColor,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  } else {
    // PURE EDITORIAL TYPOGRAPHY LAYOUT (no photo) — respects top / center / bottom textPosition
    const isCentered = isCenteredText;
    const textX = isCentered ? width / 2 : padX;
    const maxTextW = isCentered ? contentWidth * 0.9 : contentWidth;

    const baseTypoHeadline = isCover ? 74 : isCta ? 66 : 60;
    const fitted = computeFittedHeadline(
      renderedHeadline,
      maxTextW,
      Math.round(baseTypoHeadline * scaleMul.headline),
      Math.round(40 * scaleMul.minHeadlineMul),
      4 + scaleMul.extraCompactLine
    );
    const kickerSize = Math.round(24 * scaleMul.kicker);
    const kickerGap = hasKicker ? Math.round(kickerSize * 1.95) : 0;
    const fittedSub = fitSubheadline(
      slideSubheadline,
      maxTextW,
      Math.round((isCover ? 37 : 40) * scaleMul.body),
      25,
      2
    );
    const subGap = fittedSub.lines.length > 0 ? 14 : 0;
    const subTotalH = fittedSub.lines.length > 0 ? subGap + fittedSub.blockHeight : 0;

    const topoTopY = safeTopY + (!isCover && !isCta ? 48 : 20);
    const maxTypoBodyH = Math.max(
      120,
      safeBottomY - topoTopY - kickerGap - fitted.lines.length * fitted.lineHeight - subTotalH - 68
    );
    const fittedBody = computeFittedBody(
      bodyRaw,
      maxTextW,
      Math.round((isCover ? 37 : 40) * scaleMul.body),
      25,
      18,
      bodyLineHeightRatio,
      maxTypoBodyH
    );
    const bodySize = fittedBody.size;
    const bodyLH = fittedBody.lineHeight;
    const bodyLines = fittedBody.lines;
    const textBlockH =
      kickerGap +
      fitted.lines.length * fitted.lineHeight +
      subTotalH +
      24 +
      7 +
      (bodyLines.length > 0 ? 32 + fittedBody.blockHeight : 0);

    const kickerY =
      textPosition === 'top'
        ? topoTopY
        : textPosition === 'bottom'
        ? Math.max(topoTopY, safeBottomY - textBlockH)
        : Math.max(topoTopY, Math.round(topoTopY + (safeBottomY - topoTopY - textBlockH) / 2));

    if (!isCover && !isCta) {
      ctx.font = `800 130px "JetBrains Mono", monospace`;
      ctx.fillStyle = withAlpha(palette.accent, 0.16);
      ctx.textAlign = isCentered ? 'center' : 'left';
      ctx.fillText(`0${slideIndex}`, textX, Math.max(safeTopY - 14, kickerY - 96));
    }

    ctx.textAlign = isCentered ? 'center' : 'left';
    if (hasKicker) {
      ctx.font = `700 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(kickerText, textX, kickerY);
    }

    ctx.font = `${headingWeight} ${fitted.size}px ${headingFont}`;
    ctx.fillStyle = effectiveTitleColor;
    const headlineStartY = kickerY + kickerGap;
    fitted.lines.forEach((line, idx) => {
      ctx.fillText(line, textX, headlineStartY + idx * fitted.lineHeight);
    });

    let afterTypoHeadY = headlineStartY + fitted.lines.length * fitted.lineHeight;
    if (fittedSub.lines.length > 0) {
      const subY = afterTypoHeadY + subGap;
      ctx.font = `700 ${fittedSub.size}px ${bodyFont}`;
      ctx.fillStyle = withAlpha(effectiveTitleColor, 0.88);
      ctx.textAlign = isCentered ? 'center' : 'left';
      fittedSub.lines.forEach((ln, idx) => {
        ctx.fillText(ln, textX, subY + idx * fittedSub.lineHeight);
      });
      afterTypoHeadY = subY + fittedSub.blockHeight;
    }

    const dividerY = afterTypoHeadY + 22;
    ctx.fillStyle = palette.accent;
    if (isCentered) {
      drawRoundedRect(ctx, width / 2 - 44, dividerY, 88, 7, 4);
    } else {
      drawRoundedRect(ctx, padX, dividerY, 88, 7, 4);
    }
    ctx.fill();

    if (bodyLines.length > 0) {
      const bodyStartY = dividerY + 30;
      const typoBoxLeft = isCentered ? Math.round((width - maxTextW) / 2) : padX;
      const bAlign = resolveBodyAlign(isCentered ? 'center' : 'left');
      const bX = resolveBodyAnchorX(bAlign, typoBoxLeft, maxTextW, width / 2);
      ctx.font = `500 ${bodySize}px ${bodyFont}`;
      ctx.fillStyle = effectiveBodyColor;
      ctx.textAlign = bAlign;
      drawMultilineText(ctx, bodyLines, bX, bodyStartY, bodyLH, footerY - 24, {
        markerColor: palette.accent,
        fontSize: bodySize,
        fontFamily: bodyFont,
      });
    }
  }

  // Footer: Watermark + Swipe / CTA pill
  const footerWatermarkColor = isNewsCardPhoto ? 'rgba(255,255,255,0.92)' : effectiveBodyColor;
  ctx.strokeStyle = effectiveLineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 20);
  ctx.lineTo(width - padX, footerY - 20);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 24px "JetBrains Mono", monospace`;
  ctx.fillStyle = footerWatermarkColor;
  ctx.fillText(watermarkText, padX, footerY + 27);

  const swipeLabel = isLast ? 'SIMPAN & SHARE ★' : 'GESER →';
  ctx.font = `700 24px ${bodyFont}`;
  const pillW = ctx.measureText(swipeLabel).width + 46;
  const pillH = 54;
  const footerSurfaceHex = usePhotoOverlayPalette ? scrimHex : effectiveSurfaceHex;
  const swipePillBg =
    hexColorDistance(effectiveCtaBg, footerSurfaceHex) < 90
      ? hexColorDistance(brandVisual.primaryColor, footerSurfaceHex) >= 90
        ? brandVisual.primaryColor
        : getContrastTextColor(footerSurfaceHex)
      : effectiveCtaBg;
  const swipePillText = getContrastTextColor(swipePillBg);
  ctx.fillStyle = swipePillBg;
  drawRoundedRect(ctx, width - padX - pillW, footerY, pillW, pillH, 12);
  ctx.fill();
  ctx.fillStyle = swipePillText;
  ctx.textAlign = 'center';
  ctx.fillText(swipeLabel, width - padX - pillW / 2, footerY + pillH / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}
