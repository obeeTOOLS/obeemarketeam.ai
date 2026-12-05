import {
  Check,
  Copy,
  ExternalLink,
  Film,
  ImagePlus,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { requestPhotoToVideoPrompts } from '../lib/apiClient';
import { CharacterAssetSelectorBar } from './CharacterAssetSelectorBar';
import type {
  BrandBrain,
  OutputLanguage,
  PhotoToVideoAspectRatio,
  PhotoToVideoPromptOutput,
  PhotoToVideoStyle,
} from '../shared/marketingTypes';

export interface PhotoToVideoPromptPanelProps {
  theme?: 'dark' | 'light';
  brand?: BrandBrain;
  language?: OutputLanguage;
  initialPhotoDataUrl?: string | null;
  defaultAspectRatio?: PhotoToVideoAspectRatio;
  contextNote?: string;
  onNotify?: (message: string) => void;
}

const MOTION_STYLES: Array<{
  id: PhotoToVideoStyle;
  label: string;
  desc: string;
}> = [
  {
    id: 'cinematic-camera',
    label: 'Sinematik Halus',
    desc: 'Dolly, push-in & pan stabil',
  },
  {
    id: 'product-commercial',
    label: 'Iklan Produk',
    desc: 'Kilau cahaya & orbit elegan',
  },
  {
    id: 'lifestyle-alive',
    label: 'Lifestyle Hidup',
    desc: 'Gerak natural & angin lembut',
  },
  {
    id: 'motion-animation',
    label: 'Animasi / Parallax',
    desc: 'Efek 2.5D & gerak kreatif',
  },
];

const ASPECT_RATIOS: Array<{
  id: PhotoToVideoAspectRatio;
  label: string;
  sub: string;
}> = [
  { id: '9:16', label: '9:16', sub: 'Reels / TikTok' },
  { id: '16:9', label: '16:9', sub: 'YouTube' },
  { id: '1:1', label: '1:1', sub: 'Feed Square' },
];

function estimateDataUrlKb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
}

function loadImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat file gambar.'));
    img.src = src;
  });
}

async function compressPhotoSourceToJpeg(
  source: File | string
): Promise<{ dataUrl: string; sizeKb: number; width: number; height: number }> {
  let objectUrl: string | null = null;
  try {
    const isFile = typeof source !== 'string';
    const src = isFile ? (objectUrl = URL.createObjectURL(source)) : source;
    const isRemote = !isFile && /^https?:\/\//i.test(src);

    const img = await loadImage(src, isRemote);
    const maxSide = 1024;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1024) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1024) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser gagal memproses kanvas gambar.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let sizeKb = estimateDataUrlKb(dataUrl);

    if (sizeKb > 420) {
      quality = 0.72;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      sizeKb = estimateDataUrlKb(dataUrl);
    }

    return { dataUrl, sizeKb, width, height };
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export function PhotoToVideoPromptPanel({
  theme = 'dark',
  brand,
  language,
  initialPhotoDataUrl,
  defaultAspectRatio = '9:16',
  contextNote,
  onNotify,
}: PhotoToVideoPromptPanelProps) {
  const isDark = theme === 'dark';

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoMeta, setPhotoMeta] = useState<{
    name: string;
    sizeKb: number;
    width: number;
    height: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const [style, setStyle] = useState<PhotoToVideoStyle>('cinematic-camera');
  const [aspectRatio, setAspectRatio] = useState<PhotoToVideoAspectRatio>(defaultAspectRatio);
  const [customDirection, setCustomDirection] = useState('');
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<PhotoToVideoPromptOutput | null>(null);
  const [promptLangByIdx, setPromptLangByIdx] = useState<Record<number, 'en' | 'id'>>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const selectedCharacter =
    (brand?.characterAssets ?? []).find((c) => c.id === selectedCharacterId) ?? undefined;

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAspectRatio(defaultAspectRatio);
  }, [defaultAspectRatio]);

  useEffect(() => {
    if (!initialPhotoDataUrl) return;
    let cancelled = false;
    setIsCompressing(true);
    setError(null);
    compressPhotoSourceToJpeg(initialPhotoDataUrl)
      .then((res) => {
        if (cancelled) return;
        setPhotoDataUrl(res.dataUrl);
        setPhotoMeta({
          name: 'Foto aktif dari Visual Studio',
          sizeKb: res.sizeKb,
          width: res.width,
          height: res.height,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setError(
          'Foto dari URL eksternal tidak bisa dibaca otomatis karena izin CORS. Unggah ulang file foto dari perangkatmu.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsCompressing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialPhotoDataUrl]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Ukuran file asli maksimal 20 MB.');
      return;
    }

    setIsCompressing(true);
    setError(null);
    try {
      const compressed = await compressPhotoSourceToJpeg(file);
      setPhotoDataUrl(compressed.dataUrl);
      setPhotoMeta({
        name: file.name,
        sizeKb: compressed.sizeKb,
        width: compressed.width,
        height: compressed.height,
      });
      setOutput(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memproses foto. Coba pilih file gambar lain.'
      );
    } finally {
      setIsCompressing(false);
    }
  }

  async function handleGenerate() {
    if (isGenerating || isCompressing) return;
    if (!photoDataUrl) {
      setError('Unggah satu foto terlebih dahulu agar AI bisa membaca subjek dan komposisinya.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const res = await requestPhotoToVideoPrompts({
        imageDataUrl: photoDataUrl,
        brand,
        aspectRatio,
        style,
        customDirection: customDirection.trim() || undefined,
        contextNote: contextNote?.trim() || undefined,
        characterAsset: selectedCharacter,
        language: language ?? brand?.defaultLanguage ?? 'id',
      });
      setOutput(res.data);
      setPromptLangByIdx({});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menganalisis foto & menyusun prompt Google Flow.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopyPrompt(idx: number, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    onNotify?.('Prompt Google Flow (Frames to Video) berhasil disalin.');
    window.setTimeout(() => {
      setCopiedIdx((curr) => (curr === idx ? null : curr));
    }, 1600);
  }

  const cardSurface = isDark
    ? 'bg-[#0F1B2E] border-white/10 text-white'
    : 'bg-white border-[#DDD4C7] text-[#162A47]';
  const subSurface = isDark
    ? 'bg-[#070C15] border-white/10'
    : 'bg-[#FAF6F1] border-[#E6DFD5]';
  const mutedText = isDark ? 'text-slate-400' : 'text-[#64748B]';
  const bodyText = isDark ? 'text-slate-200' : 'text-[#334155]';
  const labelText = isDark ? 'text-slate-300' : 'text-[#162A47]';

  return (
    <div className="space-y-4">
      {/* Main Upload & Controls Card */}
      <div className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Film className={`w-4 h-4 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`} />
              <h3 className="text-sm font-bold">
                Foto → 3 Prompt Video Google Flow (Frames to Video)
              </h3>
            </div>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Unggah foto produk, kegiatan, atau desain poster — foto dikompres otomatis di browser (~150–250 KB, tidak disimpan di server), lalu AI merancang 3 opsi gerak kamera anti-distorsi untuk{' '}
              <strong className={isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}>
                Google Flow (Frames to Video)
              </strong>
              .
            </p>
          </div>
          <a
            href="https://labs.google/fx/tools/flow"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'text-white bg-white/10 hover:bg-white/15 border-white/15'
                : 'text-[#162A47] bg-[#FAF6F1] hover:bg-[#F2EAE0] border-[#DDD4C7]'
            }`}
          >
            <span>Buka Google Flow</span>
            <ExternalLink className={`w-3.5 h-3.5 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`} />
          </a>
        </div>

        {/* Upload Zone / Active Preview */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {!photoDataUrl ? (
          <button
            type="button"
            disabled={isCompressing || isGenerating}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full p-6 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center transition-colors ${
              isDark
                ? 'border-white/20 bg-[#070C15] hover:border-[#5EEAD4]/60 hover:bg-white/[0.03]'
                : 'border-[#D5C9B9] bg-[#FAF6F1] hover:border-[#1A7A62] hover:bg-[#F2EAE0]/60'
            }`}
          >
            {isCompressing ? (
              <Loader2 className="w-7 h-7 animate-spin text-[#E87D1E]" />
            ) : (
              <ImagePlus className={`w-7 h-7 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`} />
            )}
            <div className="space-y-0.5">
              <div className="text-xs font-bold">
                {isCompressing ? 'Mengompres foto di browser...' : 'Klik untuk unggah foto (JPG / PNG / WebP)'}
              </div>
              <div className={`text-[11px] ${mutedText}`}>
                Foto produk, suasana kerja, potret founder, atau poster desain · Otomatis diperkecil ke &lt;300 KB
              </div>
            </div>
          </button>
        ) : (
          <div className={`p-3 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center gap-3.5 ${subSurface}`}>
            <img
              src={photoDataUrl}
              alt="Pratinjau foto untuk video Google Flow"
              className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-lg border border-black/10 shrink-0 bg-black/20"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="space-y-0.5">
                <div className="text-xs font-bold truncate">
                  {photoMeta?.name || 'Foto siap dianalisis'}
                </div>
                <div className={`flex flex-wrap items-center gap-2 text-[11px] font-mono ${mutedText}`}>
                  {photoMeta && (
                    <>
                      <span>
                        {photoMeta.width}×{photoMeta.height}px
                      </span>
                      <span>·</span>
                      <span className={isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62] font-semibold'}>
                        ~{photoMeta.sizeKb} KB (ringan &amp; sementara)
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isCompressing || isGenerating}
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                    isDark
                      ? 'text-white bg-white/10 hover:bg-white/15 border-white/15'
                      : 'text-[#162A47] bg-white hover:bg-[#F2EAE0] border-[#DDD4C7]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Ganti Foto</span>
                </button>
                <button
                  type="button"
                  disabled={isCompressing || isGenerating}
                  onClick={() => {
                    setPhotoDataUrl(null);
                    setPhotoMeta(null);
                    setOutput(null);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#DF5B42] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Style & Ratio Selectors */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 space-y-1.5">
            <div className={`text-[11px] font-bold uppercase tracking-wide ${labelText}`}>
              Rasio Output Flow
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setAspectRatio(r.id)}
                  className={`p-2 rounded-lg border text-center transition-colors ${
                    aspectRatio === r.id
                      ? isDark
                        ? 'bg-[#E87D1E]/25 border-[#E87D1E] text-white'
                        : 'bg-[#FFF7ED] border-[#E87D1E] text-[#162A47]'
                      : isDark
                      ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      : 'bg-[#FAF6F1] border-[#DDD4C7] text-[#475569] hover:bg-[#F2EAE0]'
                  }`}
                >
                  <div className="text-xs font-mono font-bold">{r.label}</div>
                  <div className={`text-[10px] ${mutedText}`}>{r.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-1.5">
            <div className={`text-[11px] font-bold uppercase tracking-wide ${labelText}`}>
              Gaya Gerakan Video / Animasi
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MOTION_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setStyle(st.id)}
                  className={`p-2 rounded-lg border text-left transition-colors ${
                    style === st.id
                      ? isDark
                        ? 'bg-[#1A7A62]/25 border-[#1A7A62] text-white'
                        : 'bg-[#E6F4F0] border-[#1A7A62] text-[#162A47]'
                      : isDark
                      ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      : 'bg-[#FAF6F1] border-[#DDD4C7] text-[#475569] hover:bg-[#F2EAE0]'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">{st.label}</div>
                  <div className={`text-[10px] mt-0.5 leading-snug ${mutedText}`}>{st.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <CharacterAssetSelectorBar
          characters={brand?.characterAssets}
          selectedCharacterId={selectedCharacterId}
          onSelectCharacterId={setSelectedCharacterId}
          contextHint="photo-to-video"
          theme={isDark ? 'dark' : 'light'}
        />

        {/* Custom Motion Direction + Action Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={customDirection}
            disabled={isGenerating}
            onChange={(e) => setCustomDirection(e.target.value)}
            placeholder="Arahan gerakan opsional: misal zoom halus ke produk, uap kopi mengepul tipis, cahaya matahari bergeser pelan..."
            className={`flex-1 h-10 px-3.5 text-xs rounded-lg border focus:outline-none focus:border-[#E87D1E] ${
              isDark
                ? 'text-white placeholder:text-slate-500 bg-[#070C15] border-white/15'
                : 'text-[#162A47] placeholder:text-[#94A3B8] bg-white border-[#DDD4C7]'
            }`}
          />
          <button
            type="button"
            disabled={isGenerating || isCompressing || !photoDataUrl}
            onClick={handleGenerate}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menganalisis Foto...</span>
              </>
            ) : output ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Buat Ulang 3 Prompt</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analisis Foto &amp; Buat 3 Prompt Flow</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <p
            className={`text-xs font-medium ${isDark ? 'text-[#FCA5A5]' : 'text-[#DF5B42]'}`}
            role="alert"
          >
            {error}
          </p>
        )}
      </div>

      {/* Results Section */}
      {output && (
        <div className="space-y-3.5">
          {/* AI Photo Observation + 3-Step Flow Reminder */}
          <div
            className={`p-3.5 rounded-xl border space-y-2 ${
              isDark
                ? 'bg-[#0F1B2E] border-[#1A7A62]/45'
                : 'bg-[#E6F4F0]/55 border-[#1A7A62]/35'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
                }`}
              >
                Analisis Visual Foto oleh AI
              </span>
              <span className={`text-[11px] font-mono ${mutedText}`}>
                3 Opsi Gerakan · Rasio {output.aspectRatio}
              </span>
            </div>
            <p className={`text-xs leading-relaxed ${bodyText}`}>{output.photoAnalysis}</p>
            <div
              className={`pt-2 border-t text-[11px] leading-relaxed ${
                isDark ? 'border-white/10 text-slate-300' : 'border-[#1A7A62]/20 text-[#334155]'
              }`}
            >
              <strong>Cara pakai di Google Flow:</strong> 1) Buka{' '}
              <a
                href="https://labs.google/fx/tools/flow"
                target="_blank"
                rel="noopener noreferrer"
                className={`underline font-semibold ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`}
              >
                flow.google
              </a>{' '}
              → pilih <strong>Frames to Video</strong> · 2) Upload foto aslimu di kotak{' '}
              <strong>First Frame</strong> · 3) Tempel salah satu prompt English di bawah &amp; klik Generate.
            </div>
          </div>

          {/* 3 Concept Cards */}
          <div className="space-y-3">
            {output.concepts.map((concept, idx) => {
              const langTab = promptLangByIdx[idx] ?? 'en';
              const activePrompt =
                langTab === 'id' ? concept.flowPromptId : concept.flowPromptEn;
              const tierColors =
                idx === 0
                  ? isDark
                    ? 'bg-[#1A7A62]/25 text-[#5EEAD4]'
                    : 'bg-[#E6F4F0] text-[#1A7A62]'
                  : idx === 1
                  ? isDark
                    ? 'bg-[#E87D1E]/25 text-[#F59E3F]'
                    : 'bg-[#FFF7ED] text-[#B45309]'
                  : isDark
                  ? 'bg-indigo-500/25 text-indigo-300'
                  : 'bg-indigo-50 text-indigo-700';

              return (
                <div
                  key={`${concept.conceptTitle}-${idx}`}
                  className={`rounded-xl border p-4 space-y-3 ${cardSurface}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono ${tierColors}`}
                        >
                          Opsi 0{idx + 1} · {concept.motionStyleLabel}
                        </span>
                        <span className={`text-[11px] font-mono ${mutedText}`}>
                          ~{concept.durationSec} detik
                        </span>
                      </div>
                      <h4 className="text-sm font-bold leading-snug">{concept.conceptTitle}</h4>
                      <p className={`text-xs leading-relaxed ${mutedText}`}>
                        {concept.whyItWorks}
                      </p>
                    </div>
                  </div>

                  {/* Prompt Box */}
                  <div className={`rounded-xl border p-3 space-y-2.5 ${subSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className={`inline-flex p-0.5 rounded-lg border text-[11px] ${
                          isDark
                            ? 'bg-white/5 border-white/10'
                            : 'bg-white border-[#DDD4C7]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setPromptLangByIdx((prev) => ({ ...prev, [idx]: 'en' }))
                          }
                          className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                            langTab === 'en'
                              ? 'bg-[#E87D1E] text-white'
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-[#64748B] hover:text-[#162A47]'
                          }`}
                        >
                          English (Rekomendasi Flow)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPromptLangByIdx((prev) => ({ ...prev, [idx]: 'id' }))
                          }
                          className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                            langTab === 'id'
                              ? isDark
                                ? 'bg-white/20 text-white'
                                : 'bg-[#162A47] text-white'
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-[#64748B] hover:text-[#162A47]'
                          }`}
                        >
                          Penjelasan ID
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(idx, activePrompt)}
                        className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-bold rounded-md whitespace-nowrap transition-colors ${
                          isDark
                            ? 'text-white bg-white/10 hover:bg-white/20'
                            : 'text-white bg-[#162A47] hover:bg-[#1E385D]'
                        }`}
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="w-3 h-3 text-[#5EEAD4]" />
                            <span>Disalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin Prompt Flow</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p
                      className={`text-xs font-mono leading-relaxed select-all ${bodyText}`}
                    >
                      {activePrompt}
                    </p>
                  </div>

                  {/* SFX & Stability Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div
                      className={`flex items-start gap-1.5 p-2 rounded-lg border ${subSurface}`}
                    >
                      <Volume2
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          isDark ? 'text-[#F59E3F]' : 'text-[#E87D1E]'
                        }`}
                      />
                      <span className={bodyText}>
                        <strong>Audio / SFX:</strong> {concept.audioSfxIdea}
                      </span>
                    </div>
                    <div
                      className={`flex items-start gap-1.5 p-2 rounded-lg border ${subSurface}`}
                    >
                      <ShieldCheck
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
                        }`}
                      />
                      <span className={bodyText}>
                        <strong>Anti-Distorsi:</strong> {concept.stabilityNote}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
