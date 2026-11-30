import {
  Check,
  Copy,
  Download,
  ImagePlus,
  Link2,
  Loader2,
  Palette,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { uploadQueueVisualMedia } from '../lib/apiClient';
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

interface QueueVisualStudioProps {
  activeBrand: BrandBrain;
  item: ContentQueueItem;
  onAttachVisual: (imageUrl: string, aspectRatio: ImageAspectRatio) => void;
  onRemoveVisual: () => void;
  onNotify: (message: string) => void;
}

interface ResolvedCardPalette {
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

const RATIO_CONFIG: Record<
  ImageAspectRatio,
  { label: string; width: number; height: number; hint: string }
> = {
  '1:1': { label: '1:1 Feed / Meta Ads', width: 1080, height: 1080, hint: '1080×1080' },
  '4:5': { label: '4:5 IG Portrait', width: 1080, height: 1350, hint: '1080×1350' },
  '9:16': { label: '9:16 Reels / TikTok', width: 1080, height: 1920, hint: '1080×1920' },
  '16:9': { label: '16:9 Blog / Banner', width: 1280, height: 720, hint: '1280×720' },
};

const BUILTIN_THEMES: Record<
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

function buildBrandGuidelinePalette(brand: BrandBrain): ResolvedCardPalette {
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

function isSafeImageSrc(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/media/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractCreativeCopy(item: ContentQueueItem, brand: BrandBrain) {
  const body = item.body || '';
  const hookMatch = /(?:HOOK|HEADLINE)\s*:\s*\n?([^\n]+)/i.exec(body);
  const ctaMatch = /(?:CTA BUTTON|PRIMARY CTA|CTA)\s*:\s*\n?([^\n]+)/i.exec(body);
  const bodyMatch = /(?:BODY|PRIMARY TEXT)\s*:\s*\n?([^\n]+)/i.exec(body);

  const cleanTitle = item.title
    .replace(/^Hari\s+\d+\s*\([^)]+\)\s*—\s*/i, '')
    .replace(/^(Instagram|TikTok|Meta Ads|LinkedIn|Email)\s*(?:—|-)\s*/i, '')
    .trim();

  const headline = (hookMatch?.[1] || cleanTitle || brand.brandName).trim().slice(0, 110);
  const subcopy = (bodyMatch?.[1] || brand.usp || '').trim().slice(0, 165);
  const cta = (ctaMatch?.[1] || 'Pelajari Selengkapnya').trim().slice(0, 42);

  return { headline, subcopy, cta };
}

function suggestRatioForChannel(channel: string, contentType: string): ImageAspectRatio {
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

export function QueueVisualStudio({
  activeBrand,
  item,
  onAttachVisual,
  onRemoveVisual,
  onNotify,
}: QueueVisualStudioProps) {
  const brandVisual = useMemo(() => getBrandVisualIdentity(activeBrand), [activeBrand]);

  const [mode, setMode] = useState<'studio' | 'upload' | 'url'>('studio');
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>(
    () => item.imageAspectRatio || suggestRatioForChannel(item.channel, item.contentType)
  );
  const [theme, setTheme] = useState<VisualCardTheme>('brand-guideline');
  const [layoutStyle, setLayoutStyle] = useState<VisualLayoutStyle>(brandVisual.layoutStyle);
  const [fontStyle, setFontStyle] = useState<VisualFontStyle>(brandVisual.fontStyle);
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'png'>('jpeg');

  const initialCopy = extractCreativeCopy(item, activeBrand);
  const [badgeText, setBadgeText] = useState(item.channel.toUpperCase());
  const [headline, setHeadline] = useState(initialCopy.headline);
  const [subcopy, setSubcopy] = useState(initialCopy.subcopy);
  const [ctaText, setCtaText] = useState(initialCopy.cta);
  const [bgPhotoSrc, setBgPhotoSrc] = useState<string | null>(null);

  const [manualUrl, setManualUrl] = useState(item.imageUrl || '');
  const [isHosting, setIsHosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const [photoLoadedTick, setPhotoLoadedTick] = useState(0);
  const [logoLoadedTick, setLogoLoadedTick] = useState(0);

  // Sync defaults when user selects another queue item or updates client visual guideline
  useEffect(() => {
    const nextCopy = extractCreativeCopy(item, activeBrand);
    setBadgeText(item.channel.toUpperCase());
    setHeadline(nextCopy.headline);
    setSubcopy(nextCopy.subcopy);
    setCtaText(nextCopy.cta);
    setAspectRatio(item.imageAspectRatio || suggestRatioForChannel(item.channel, item.contentType));
    setManualUrl(item.imageUrl || '');
    setTheme('brand-guideline');
    setLayoutStyle(brandVisual.layoutStyle);
    setFontStyle(brandVisual.fontStyle);
    setError(null);
  }, [item.id, activeBrand.id, activeBrand.updatedAt, brandVisual.layoutStyle, brandVisual.fontStyle]);

  // Load uploaded product/background photo
  useEffect(() => {
    if (!bgPhotoSrc) {
      bgImgRef.current = null;
      setPhotoLoadedTick((t) => t + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      bgImgRef.current = img;
      setPhotoLoadedTick((t) => t + 1);
    };
    img.src = bgPhotoSrc;
  }, [bgPhotoSrc]);

  // Load client brand logo from Brand Brain Visual Identity
  useEffect(() => {
    if (!brandVisual.logoDataUrl) {
      logoImgRef.current = null;
      setLogoLoadedTick((t) => t + 1);
      return;
    }
    const img = new Image();
    img.onload = () => {
      logoImgRef.current = img;
      setLogoLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      logoImgRef.current = null;
      setLogoLoadedTick((t) => t + 1);
    };
    img.src = brandVisual.logoDataUrl;
  }, [brandVisual.logoDataUrl]);

  // Render high-res ad creative card on canvas following Client Brand Guideline
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = RATIO_CONFIG[aspectRatio];
    canvas.width = width;
    canvas.height = height;

    const palette: ResolvedCardPalette =
      theme === 'brand-guideline'
        ? buildBrandGuidelinePalette(activeBrand)
        : BUILTIN_THEMES[theme];

    const hasPhoto = Boolean(bgImgRef.current);
    const logoImg = logoImgRef.current;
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
    if (bgImgRef.current) {
      const img = bgImgRef.current;
      const scale = Math.max(width / img.width, height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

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
    const badgeLabel = (badgeText || item.channel).trim().slice(0, 28);
    const cleanCta = (ctaText || 'Pelajari Selengkapnya').trim();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (layoutStyle === 'minimal-frame') {
      // LAYOUT 2: MINIMAL FRAME (Centered Editorial / Botanical / Skincare)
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

      // Top centered Logo + Brand Name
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

      // Center Headline
      const headlineSize = isWide ? 52 : isTall ? 74 : 64;
      const headlineLineHeight = Math.round(headlineSize * 1.2);
      ctx.font = `${headingWeight} ${headlineSize}px ${headingFont}`;
      ctx.fillStyle = titleColor;

      const headlineLines = wrapTextLines(ctx, renderedHeadline, innerContentW, 4);
      const headlineStartY = isTall
        ? Math.round(height * 0.34)
        : isWide
        ? Math.round(height * 0.31)
        : Math.round(height * 0.30);

      headlineLines.forEach((line, idx) => {
        ctx.fillText(line, centerX, headlineStartY + idx * headlineLineHeight);
      });

      // Short Accent Divider
      const dividerY =
        headlineStartY + headlineLines.length * headlineLineHeight + (isWide ? 18 : 28);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(centerX - 48, dividerY, 96, 5);

      // Centered Subcopy
      const subStartY = dividerY + (isWide ? 22 : 34);
      const bodySize = isWide ? 24 : isTall ? 34 : 30;
      const bodyLineHeight = Math.round(bodySize * 1.44);
      ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
      ctx.fillStyle = bodyColor;
      const bodyLines = wrapTextLines(ctx, subcopy, innerContentW * 0.92, isWide ? 2 : 4);
      bodyLines.forEach((line, idx) => {
        ctx.fillText(line, centerX, subStartY + idx * bodyLineHeight);
      });

      // Centered CTA + Watermark Handle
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
      // LAYOUT 3: BOLD SPLIT (High-Contrast Header Band + Punchy Left Accent Bar)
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

      // Main Headline with Thick Left Accent Rule
      ctx.textBaseline = 'top';
      const headlineSize = isWide ? 58 : isTall ? 82 : 70;
      const headlineLineHeight = Math.round(headlineSize * 1.15);
      ctx.font = `${headingWeight} ${headlineSize}px ${headingFont}`;
      const headlineIndent = 30;
      const headlineLines = wrapTextLines(
        ctx,
        renderedHeadline,
        contentWidth - headlineIndent,
        4
      );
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

      // Subcopy
      const subStartY = headlineStartY + headlineBlockH + (isWide ? 26 : 42);
      const bodySize = isWide ? 26 : isTall ? 36 : 32;
      const bodyLineHeight = Math.round(bodySize * 1.42);
      ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
      ctx.fillStyle = bodyColor;
      const bodyLines = wrapTextLines(ctx, subcopy, contentWidth, isWide ? 2 : 4);
      bodyLines.forEach((line, idx) => {
        ctx.fillText(line, padX, subStartY + idx * bodyLineHeight);
      });

      // Bottom CTA Block + Watermark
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
      // LAYOUT 1: EDITORIAL CARD (Default Sleek Gradient + Geometric Accents)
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

      // Top bar: Logo (or Accent Rule) + Brand Name + Channel Badge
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

      // Main Headline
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

      // Subcopy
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

      // Bottom CTA Button + Watermark Handle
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
  }, [
    aspectRatio,
    theme,
    layoutStyle,
    fontStyle,
    badgeText,
    headline,
    subcopy,
    ctaText,
    activeBrand,
    brandVisual,
    item.channel,
    photoLoadedTick,
    logoLoadedTick,
  ]);

  async function handleSaveStudioCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsHosting(true);
    setError(null);
    try {
      const dataUrl =
        outputFormat === 'png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.92);
      const res = await uploadQueueVisualMedia({ dataUrl, aspectRatio });
      onAttachVisual(res.data.imageUrl, aspectRatio);
      setManualUrl(res.data.imageUrl);
      onNotify(
        `Visual poster ${outputFormat.toUpperCase()} [${activeBrand.brandName}] berhasil dibuat & mendapatkan URL publik untuk Webhook.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan visual ke server.');
    } finally {
      setIsHosting(false);
    }
  }

  function handleDownloadCanvas(fmt: 'jpeg' | 'png' = outputFormat) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const ext = fmt === 'png' ? 'png' : 'jpg';
    link.download = `visual-${item.id}-${aspectRatio.replace(':', 'x')}.${ext}`;
    link.href =
      fmt === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.94);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleBgPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Ukuran foto latar maksimal 4.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBgPhotoSrc(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  function convertDataUrlToJpeg(sourceDataUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar untuk konversi JPEG.'));
      img.onload = () => {
        const maxWidth = 1440;
        const scale = Math.min(1, maxWidth / (img.width || 1));
        const w = Math.max(320, Math.round(img.width * scale));
        const h = Math.max(320, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal mengonversi gambar ke JPEG.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.src = sourceDataUrl;
    });
  }

  function handleDirectFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Hanya format PNG, JPG, atau WebP yang didukung.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 4.5 MB.');
      return;
    }

    setError(null);
    setIsHosting(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') {
          throw new Error('Gagal membaca file gambar.');
        }
        const payloadDataUrl =
          outputFormat === 'jpeg' && file.type !== 'image/jpeg'
            ? await convertDataUrlToJpeg(reader.result)
            : reader.result;
        const res = await uploadQueueVisualMedia({
          dataUrl: payloadDataUrl,
          aspectRatio,
        });
        onAttachVisual(res.data.imageUrl, aspectRatio);
        setManualUrl(res.data.imageUrl);
        onNotify(
          `Gambar (${res.data.mimeType.replace('image/', '').toUpperCase()}) diunggah & URL publik siap dikirim via Webhook.`
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
      } finally {
        setIsHosting(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSaveManualUrl() {
    const trimmed = manualUrl.trim();
    if (!trimmed) {
      setError('Masukkan URL gambar publik HTTPS terlebih dahulu.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') {
        setError('Gunakan URL HTTPS publik agar dapat diambil oleh Instagram/Meta Ads.');
        return;
      }
    } catch {
      setError('Format URL gambar tidak valid.');
      return;
    }
    setError(null);
    onAttachVisual(trimmed, aspectRatio);
    onNotify('URL gambar publik berhasil dilampirkan ke item Content Queue.');
  }

  const attachedSafeUrl = isSafeImageSrc(item.imageUrl) ? item.imageUrl : undefined;

  return (
    <div className="p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2">
          <ImagePlus className="w-4 h-4 text-[#E87D1E] shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-[#162A47]">
              Visual Iklan / Feed &amp; URL Gambar untuk Webhook
            </h4>
            <p className="text-xs text-[#64748B] mt-0.5">
              Poster otomatis mengikuti <strong>Brand Guideline ({activeBrand.brandName})</strong> dari Brand Brain, atau Anda dapat unggah desain sendiri / tempel URL HTTPS untuk <code className="font-mono text-[#162A47]">imageUrl</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E6DFD5] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setMode('studio')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'studio'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Kartu Visual</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'upload'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload PNG/JPG</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap ${
              mode === 'url'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Tempel URL</span>
          </button>
        </div>
      </div>

      {/* Currently Attached Image Status Bar */}
      {attachedSafeUrl && (
        <div className="p-3 bg-white border border-[#1A7A62]/40 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={attachedSafeUrl}
              alt={`Visual untuk ${item.title}`}
              className="w-14 h-14 object-cover rounded-md border border-[#E6DFD5] shrink-0 bg-[#FAF6F0]"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#1A7A62]">
                Visual Terlampir ({item.imageAspectRatio || aspectRatio}) · Otomatis terkirim di Webhook JSON
              </div>
              <div className="font-mono text-xs text-[#475569] truncate mt-0.5">
                {attachedSafeUrl}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(attachedSafeUrl);
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 1500);
                onNotify('Public imageUrl berhasil disalin.');
              }}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Salin URL</span>
            </button>
            <button
              type="button"
              onClick={onRemoveVisual}
              aria-label="Hapus lampiran visual"
              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF] rounded-md"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Lepas</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-[#DF5B42]" role="alert">
          {error}
        </p>
      )}

      {/* MODE 1: Built-in Brand-Guideline Ad Card Studio */}
      {mode === 'studio' && (
        <div className="space-y-3.5">
          {/* Active Client Brand Guideline Indicator Bar */}
          <div className="px-3.5 py-2.5 bg-white border border-[#E6DFD5] rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              {brandVisual.logoDataUrl && (
                <img
                  src={brandVisual.logoDataUrl}
                  alt={`Logo ${activeBrand.brandName}`}
                  className="h-6 w-auto max-w-[48px] object-contain rounded border border-[#E6DFD5] bg-[#FAF6F0] p-0.5 shrink-0"
                />
              )}
              <div className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1]"
                  style={{ backgroundColor: brandVisual.primaryColor }}
                />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1]"
                  style={{ backgroundColor: brandVisual.accentColor }}
                />
              </div>
              <span className="font-semibold text-[#162A47] truncate">
                Brand Guideline Aktif: {activeBrand.brandName}
                {brandVisual.watermarkHandle ? ` (${brandVisual.watermarkHandle})` : ''}
              </span>
            </div>
            <span className="text-[11px] text-[#64748B]">
              Ubah palet &amp; logo klien ini di <strong>Brand Brain → 04. Visual Identity</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Controls */}
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-ratio" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Rasio &amp; Ukuran Platform
                  </label>
                  <select
                    id="vs-ratio"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as ImageAspectRatio)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    {(Object.keys(RATIO_CONFIG) as ImageAspectRatio[]).map((r) => (
                      <option key={r} value={r}>
                        {RATIO_CONFIG[r].label} ({RATIO_CONFIG[r].hint})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="vs-theme" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Palet Warna Poster
                  </label>
                  <select
                    id="vs-theme"
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as VisualCardTheme)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    <option value="brand-guideline">
                      Brand Guideline: {activeBrand.brandName}
                    </option>
                    {(
                      Object.keys(BUILTIN_THEMES) as Array<
                        Exclude<VisualCardTheme, 'brand-guideline'>
                      >
                    ).map((t) => (
                      <option key={t} value={t}>
                        Preset: {BUILTIN_THEMES[t].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-layout" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Gaya Layout
                  </label>
                  <select
                    id="vs-layout"
                    value={layoutStyle}
                    onChange={(e) => setLayoutStyle(e.target.value as VisualLayoutStyle)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    <option value="editorial-card">Editorial Card</option>
                    <option value="minimal-frame">Minimal Frame (Bingkai)</option>
                    <option value="bold-split">Bold Split (Header Blok)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="vs-font" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Tipografi Headline
                  </label>
                  <select
                    id="vs-font"
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value as VisualFontStyle)}
                    className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    <option value="modern-sans">Modern Clean Sans</option>
                    <option value="editorial-serif">Editorial Serif</option>
                    <option value="bold-promo">Bold Promo (Kapital)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vs-badge" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Label Kanal / Promo
                  </label>
                  <input
                    id="vs-badge"
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="vs-cta" className="block text-xs font-semibold text-[#162A47] mb-1">
                    Teks Tombol CTA
                  </label>
                  <input
                    id="vs-cta"
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="vs-headline" className="block text-xs font-semibold text-[#162A47] mb-1">
                  Headline Utama (Hook)
                </label>
                <input
                  id="vs-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vs-subcopy" className="block text-xs font-semibold text-[#162A47] mb-1">
                  Sub-Copy / Poin Penawaran
                </label>
                <textarea
                  id="vs-subcopy"
                  rows={2}
                  value={subcopy}
                  onChange={(e) => setSubcopy(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{bgPhotoSrc ? 'Ganti Foto Produk' : '+ Foto Produk (Opsional)'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleBgPhotoChange}
                      className="hidden"
                    />
                  </label>
                  {bgPhotoSrc && (
                    <button
                      type="button"
                      onClick={() => setBgPhotoSrc(null)}
                      className="text-xs font-semibold text-[#DF5B42] hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex items-center p-0.5 bg-white border border-[#DDD4C7] rounded-lg text-[11px] font-semibold"
                    role="group"
                    aria-label="Format file gambar"
                  >
                    <button
                      type="button"
                      onClick={() => setOutputFormat('jpeg')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        outputFormat === 'jpeg'
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      .JPEG
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutputFormat('png')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        outputFormat === 'png'
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      .PNG
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadCanvas(outputFormat)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh {outputFormat === 'png' ? 'PNG' : 'JPEG'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isHosting}
                    onClick={handleSaveStudioCanvas}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50"
                  >
                    {isHosting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Membuat URL...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Simpan &amp; Buat URL Gambar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Canvas Preview */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[290px] bg-white p-2 border border-[#E6DFD5] rounded-xl shadow-xs">
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto rounded-lg block"
                  aria-label="Pratinjau kartu visual iklan"
                />
              </div>
              <span className="font-mono text-[11px] text-[#64748B] mt-2 text-center">
                Output: {RATIO_CONFIG[aspectRatio].hint} {outputFormat === 'png' ? 'PNG' : 'JPEG (Rekomendasi IG)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: Upload Own Image (Canva / Product Photo) */}
      {mode === 'upload' && (
        <div className="p-4 bg-white border border-dashed border-[#DDD4C7] rounded-lg space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#162A47]">
                Unggah Desain Canva / Foto Produk (.JPEG, .PNG, .WebP — maks. 4.5 MB)
              </div>
              <p className="text-xs text-[#64748B]">
                Pilih format output di bawah: gunakan <strong>.JPEG</strong> agar langsung diterima Instagram, atau <strong>.PNG</strong> untuk mempertahankan format asli PNG.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg cursor-pointer shrink-0">
              {isHosting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengunggah...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Gambar</span>
                </>
              )}
              <input
                type="file"
                disabled={isHosting}
                accept="image/png,image/jpeg,image/webp"
                onChange={handleDirectFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#E6DFD5] text-xs text-[#162A47]">
            <span className="font-semibold">Format simpan di URL Webhook:</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="vs-upload-fmt"
                checked={outputFormat === 'jpeg'}
                onChange={() => setOutputFormat('jpeg')}
                className="accent-[#1A7A62]"
              />
              <span>.JPEG (Konversi otomatis — Rekomendasi Instagram)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="vs-upload-fmt"
                checked={outputFormat === 'png'}
                onChange={() => setOutputFormat('png')}
                className="accent-[#1A7A62]"
              />
              <span>.PNG / Format Asli (LinkedIn, Blog, Facebook)</span>
            </label>
          </div>
        </div>
      )}

      {/* MODE 3: Paste Public Image URL */}
      {mode === 'url' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://cdn.domainanda.com/promo-feed-01.png"
            className="flex-1 h-9 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveManualUrl}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Lampirkan URL</span>
          </button>
        </div>
      )}
    </div>
  );
}
