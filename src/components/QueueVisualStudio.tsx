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
import { useEffect, useRef, useState } from 'react';
import { uploadQueueVisualMedia } from '../lib/apiClient';
import type {
  BrandBrain,
  ContentQueueItem,
  ImageAspectRatio,
  VisualCardTheme,
} from '../shared/marketingTypes';

interface QueueVisualStudioProps {
  activeBrand: BrandBrain;
  item: ContentQueueItem;
  onAttachVisual: (imageUrl: string, aspectRatio: ImageAspectRatio) => void;
  onRemoveVisual: () => void;
  onNotify: (message: string) => void;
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

const THEME_CONFIG: Record<
  VisualCardTheme,
  {
    label: string;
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

export function QueueVisualStudio({
  activeBrand,
  item,
  onAttachVisual,
  onRemoveVisual,
  onNotify,
}: QueueVisualStudioProps) {
  const [mode, setMode] = useState<'studio' | 'upload' | 'url'>('studio');
  const [aspectRatio, setAspectRatio] = useState<ImageAspectRatio>(
    () => item.imageAspectRatio || suggestRatioForChannel(item.channel, item.contentType)
  );
  const [theme, setTheme] = useState<VisualCardTheme>('navy-gold');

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
  const [photoLoadedTick, setPhotoLoadedTick] = useState(0);

  // Sync defaults when user selects another queue item
  useEffect(() => {
    const nextCopy = extractCreativeCopy(item, activeBrand);
    setBadgeText(item.channel.toUpperCase());
    setHeadline(nextCopy.headline);
    setSubcopy(nextCopy.subcopy);
    setCtaText(nextCopy.cta);
    setAspectRatio(item.imageAspectRatio || suggestRatioForChannel(item.channel, item.contentType));
    setManualUrl(item.imageUrl || '');
    setError(null);
  }, [item.id, activeBrand.id]);

  // Load background photo into Image element when uploaded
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

  // Render high-res ad creative card on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = RATIO_CONFIG[aspectRatio];
    canvas.width = width;
    canvas.height = height;

    const palette = THEME_CONFIG[theme];
    const hasPhoto = Boolean(bgImgRef.current);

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
      scrim.addColorStop(0, 'rgba(15, 28, 48, 0.42)');
      scrim.addColorStop(0.5, 'rgba(15, 28, 48, 0.72)');
      scrim.addColorStop(1, 'rgba(12, 22, 38, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    } else {
      // Crisp geometric editorial grid accents
      ctx.strokeStyle = palette.lineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width * 0.92, height * 0.14, Math.min(width, height) * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(width * 0.08, height * 0.88, Math.min(width, height) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }

    const padX = Math.round(width * 0.085);
    const padY = Math.round(height * 0.085);
    const contentWidth = width - padX * 2;
    const isWide = aspectRatio === '16:9';
    const isTall = aspectRatio === '9:16';

    const titleColor = hasPhoto ? '#FFFFFF' : palette.titleColor;
    const bodyColor = hasPhoto ? '#E2E8F0' : palette.bodyColor;

    // 3. Top bar: Accent rule + Brand Name + Channel label
    ctx.fillStyle = palette.accent;
    ctx.fillRect(padX, padY, 64, 8);

    ctx.font = `700 ${isWide ? 24 : 28}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = titleColor;
    ctx.textBaseline = 'top';
    ctx.fillText(activeBrand.brandName, padX, padY + 26);

    const badgeLabel = (badgeText || item.channel).trim().slice(0, 28);
    if (badgeLabel) {
      ctx.font = `700 ${isWide ? 18 : 22}px "JetBrains Mono", monospace`;
      const bw = ctx.measureText(badgeLabel).width + 34;
      const bh = isWide ? 38 : 44;
      const bx = width - padX - bw;
      const by = padY + 14;
      ctx.fillStyle = hasPhoto ? 'rgba(232, 125, 30, 0.28)' : palette.badgeBg;
      drawRoundedRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.fillStyle = hasPhoto ? '#FDE2C4' : palette.badgeText;
      ctx.fillText(badgeLabel, bx + 17, by + (isWide ? 9 : 11));
    }

    // 4. Main Headline
    const headlineSize = isWide ? 56 : isTall ? 78 : 68;
    const headlineLineHeight = Math.round(headlineSize * 1.18);
    ctx.font = `800 ${headlineSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = titleColor;

    const headlineLines = wrapTextLines(ctx, headline || activeBrand.brandName, contentWidth, 4);
    const headlineStartY = isTall
      ? Math.round(height * 0.34)
      : isWide
      ? Math.round(height * 0.26)
      : Math.round(height * 0.28);

    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, padX, headlineStartY + idx * headlineLineHeight);
    });

    // 5. Subcopy / Value Proposition
    const subStartY = headlineStartY + headlineLines.length * headlineLineHeight + (isWide ? 24 : 38);
    const bodySize = isWide ? 26 : isTall ? 36 : 32;
    const bodyLineHeight = Math.round(bodySize * 1.42);
    ctx.font = `500 ${bodySize}px "Public Sans", system-ui, sans-serif`;
    ctx.fillStyle = bodyColor;

    const bodyLines = wrapTextLines(ctx, subcopy, contentWidth, isWide ? 3 : 4);
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, padX, subStartY + idx * bodyLineHeight);
    });

    // 6. Bottom CTA Button + Footer Tagline
    const footerY = height - padY - (isWide ? 64 : 84);
    const cleanCta = (ctaText || 'Pelajari Selengkapnya').trim();
    ctx.font = `700 ${isWide ? 24 : 30}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const ctaWidth = Math.min(contentWidth, ctx.measureText(cleanCta).width + 72);
    const ctaHeight = isWide ? 62 : 78;

    ctx.fillStyle = palette.ctaBg;
    drawRoundedRect(ctx, padX, footerY, ctaWidth, ctaHeight, 14);
    ctx.fill();

    ctx.fillStyle = palette.ctaText;
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCta, padX + 36, footerY + ctaHeight / 2);

    // Subtle industry label on bottom right (non-tall formats)
    if (!isTall) {
      ctx.font = `500 20px "JetBrains Mono", monospace`;
      ctx.fillStyle = bodyColor;
      ctx.textAlign = 'right';
      const footerNote = activeBrand.industryNiche.slice(0, 34);
      ctx.fillText(footerNote, width - padX, footerY + ctaHeight / 2);
      ctx.textAlign = 'left';
    }
  }, [
    aspectRatio,
    theme,
    badgeText,
    headline,
    subcopy,
    ctaText,
    activeBrand.brandName,
    activeBrand.industryNiche,
    item.channel,
    photoLoadedTick,
  ]);

  async function handleSaveStudioCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsHosting(true);
    setError(null);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const res = await uploadQueueVisualMedia({ dataUrl, aspectRatio });
      onAttachVisual(res.data.imageUrl, aspectRatio);
      setManualUrl(res.data.imageUrl);
      onNotify('Visual kartu iklan berhasil dibuat & mendapatkan URL gambar publik untuk Webhook.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan visual ke server.');
    } finally {
      setIsHosting(false);
    }
  }

  function handleDownloadCanvasPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `visual-${item.id}-${aspectRatio.replace(':', 'x')}.png`;
    link.href = canvas.toDataURL('image/png');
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
        const res = await uploadQueueVisualMedia({
          dataUrl: reader.result,
          aspectRatio,
        });
        onAttachVisual(res.data.imageUrl, aspectRatio);
        setManualUrl(res.data.imageUrl);
        onNotify('Gambar diunggah dan URL publik siap dikirim via Webhook.');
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
              Buat kartu visual siap tayang langsung di sini, unggah desain/foto produk, atau tempel URL gambar HTTPS agar ikut terkirim sebagai <code className="font-mono text-[#162A47]">imageUrl</code> ke Make.com / n8n / Zapier.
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

      {/* MODE 1: Built-in Ad Card Creative Studio */}
      {mode === 'studio' && (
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
                  Tema Warna Kartu
                </label>
                <select
                  id="vs-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as VisualCardTheme)}
                  className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                >
                  {(Object.keys(THEME_CONFIG) as VisualCardTheme[]).map((t) => (
                    <option key={t} value={t}>
                      {THEME_CONFIG[t].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="vs-badge" className="block text-xs font-semibold text-[#162A47] mb-1">
                  Label Kanal / Promo (Pojok Kanan)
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCanvasPng}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PNG</span>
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
            <div className="w-full max-w-[280px] bg-white p-2 border border-[#E6DFD5] rounded-xl shadow-xs">
              <canvas
                ref={canvasRef}
                className="w-full h-auto rounded-lg block"
                aria-label="Pratinjau kartu visual iklan"
              />
            </div>
            <span className="font-mono text-[11px] text-[#64748B] mt-2">
              Output resolusi penuh: {RATIO_CONFIG[aspectRatio].hint} PNG
            </span>
          </div>
        </div>
      )}

      {/* MODE 2: Upload Own Image (Canva / Product Photo) */}
      {mode === 'upload' && (
        <div className="p-4 bg-white border border-dashed border-[#DDD4C7] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#162A47]">
              Unggah Desain Canva / Foto Produk (PNG, JPG, WebP — maks. 4.5 MB)
            </div>
            <p className="text-xs text-[#64748B]">
              File akan di-host sementara di server Marketeam AI agar langsung memiliki URL HTTPS publik (<code className="font-mono">/api/media/...</code>) untuk Webhook Instagram/Meta Ads.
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
