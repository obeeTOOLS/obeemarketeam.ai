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
  BUILTIN_THEMES,
  extractCreativeCopy,
  RATIO_CONFIG,
  renderPosterOnCanvas,
  suggestRatioForChannel,
} from '../lib/posterRenderer';
import {
  getBrandVisualIdentity,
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
    renderPosterOnCanvas(canvas, {
      activeBrand,
      aspectRatio,
      theme,
      layoutStyle,
      fontStyle,
      badgeText,
      headline,
      subcopy,
      ctaText,
      channelFallback: item.channel,
      bgImg: bgImgRef.current,
      logoImg: logoImgRef.current,
    });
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
    <div
      id="queue-visual-studio"
      className="p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4 scroll-mt-24"
    >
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
