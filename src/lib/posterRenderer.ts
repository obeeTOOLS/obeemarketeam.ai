import { uploadQueueVisualMedia } from './apiClient';
import {
  getBrandVisualIdentity,
  sanitizeHexColor,
  type BrandBrain,
  type ContentQueueItem,
  type ImageAspectRatio,
  type VisualCardTheme,
  type VisualFontStyle,
  type VisualLayoutStyle,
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

function getHeadingFontFamily(fontStyle: VisualFontStyle): string {
  if (fontStyle === 'editorial-serif') {
    return '"Playfair Display", Georgia, serif';
  }
  return '"Plus Jakarta Sans", system-ui, sans-serif';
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
  const headline = (rawHook || cleanTitle || brand.brandName).slice(0, 110);
  const subcopy = (explicitBodyMatch?.[1] || narrativeParagraph || brand.usp || '')
    .trim()
    .slice(0, 165);
  const cta = (ctaMatch?.[1] || 'Pelajari Selengkapnya')
    .replace(/^[“"']+|[”"']+$/g, '')
    .trim()
    .slice(0, 42);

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
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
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

export interface RenderPosterOptions {
  activeBrand: BrandBrain;
  aspectRatio: ImageAspectRatio;
  theme: VisualCardTheme;
  layoutStyle: VisualLayoutStyle;
  fontStyle: VisualFontStyle;
  badgeText: string;
  headline: string;
  subcopy: string;
  ctaText: string;
  channelFallback: string;
  bgImg?: HTMLImageElement | null;
  logoImg?: HTMLImageElement | null;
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
    badgeText,
    headline,
    subcopy,
    ctaText,
    channelFallback,
    bgImg = null,
    logoImg = null,
  } = options;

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

  const titleColor = hasPhoto ? '#FFFFFF' : palette.titleColor;
  const bodyColor = hasPhoto ? '#E2E8F0' : palette.bodyColor;
  const headingFont = getHeadingFontFamily(fontStyle);
  const headingWeight = fontStyle === 'editorial-serif' ? '700' : '800';
  const renderedHeadline =
    fontStyle === 'bold-promo'
      ? (headline || activeBrand.brandName).toUpperCase()
      : headline || activeBrand.brandName;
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

  // 2. Optional uploaded product/background photo (object-fit cover + legible dark scrim)
  if (bgImg) {
    const scale = Math.max(width / (bgImg.width || 1), height / (bgImg.height || 1));
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);

    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, 'rgba(15, 24, 38, 0.48)');
    scrim.addColorStop(0.5, 'rgba(15, 24, 38, 0.72)');
    scrim.addColorStop(1, 'rgba(12, 20, 32, 0.90)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  const padX = Math.round(width * 0.085);
  const padY = Math.round(height * 0.08);
  const contentWidth = width - padX * 2;
  const badgeLabel = (badgeText || channelFallback).trim().slice(0, 28);
  const cleanCta = (ctaText || 'Pelajari Selengkapnya').trim();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  if (layoutStyle === 'minimal-frame') {
    const frameInset = Math.round(Math.min(width, height) * 0.055);
    ctx.strokeStyle = hasPhoto ? 'rgba(255,255,255,0.42)' : withAlpha(palette.accent, 0.55);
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
      ctx.fillStyle = hasPhoto ? '#FDE2C4' : palette.accent;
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

    const subStartY = dividerY + (isWide ? 22 : 34);
    const bodySize = isWide ? 24 : isTall ? 34 : 30;
    const bodyLineHeight = Math.round(bodySize * 1.44);
    ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
    ctx.fillStyle = bodyColor;
    const bodyLines = wrapTextLines(ctx, subcopy, innerContentW * 0.92, isWide ? 2 : 4);
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, subStartY + idx * bodyLineHeight);
    });

    const ctaHeight = isWide ? 56 : 74;
    const footerCtaY = height - frameInset - Math.round(height * 0.06) - ctaHeight - 42;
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

    const subStartY = headlineStartY + headlineBlockH + (isWide ? 26 : 42);
    const bodySize = isWide ? 26 : isTall ? 36 : 32;
    const bodyLineHeight = Math.round(bodySize * 1.42);
    ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
    ctx.fillStyle = bodyColor;
    const bodyLines = wrapTextLines(ctx, subcopy, contentWidth, isWide ? 2 : 4);
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, padX, subStartY + idx * bodyLineHeight);
    });

    const ctaHeight = isWide ? 64 : 84;
    const footerY = height - padY - ctaHeight;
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
      ctx.fillStyle = hasPhoto ? withAlpha(palette.accent, 0.34) : palette.badgeBg;
      drawRoundedRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.fillStyle = hasPhoto ? '#FFFFFF' : palette.badgeText;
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

    const subStartY =
      headlineStartY + headlineLines.length * headlineLineHeight + (isWide ? 24 : 38);
    const bodySize = isWide ? 26 : isTall ? 36 : 32;
    const bodyLineHeight = Math.round(bodySize * 1.42);
    ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
    ctx.fillStyle = bodyColor;

    const bodyLines = wrapTextLines(ctx, subcopy, contentWidth, isWide ? 3 : 4);
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, padX, subStartY + idx * bodyLineHeight);
    });

    const ctaHeight = isWide ? 62 : 78;
    const footerY = height - padY - ctaHeight;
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
  const logoImg = await loadLogoImageCached(brandVisual.logoDataUrl);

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
