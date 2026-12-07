import { upload, uploadPresigned } from '@vercel/blob/client';
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Wand2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  fetchVideoUploadMode,
  getFirebaseBearerToken,
  requestReelsLeadCopy,
  type VideoUploadModeInfo,
} from '../lib/apiClient';
import {
  formatVideoDuration,
  LEAD_CTA_PRESETS,
  resolveVideoPublishTargets,
  type BrandBrain,
  type ContentQueueItem,
  type ReelsLeadCopyOutput,
  type VideoPublishTarget,
} from '../shared/marketingTypes';

interface VideoReelsStudioPanelProps {
  activeBrand: BrandBrain;
  item: ContentQueueItem;
  onAttachVideo: (params: {
    videoUrl: string;
    videoDurationSec?: number;
  }) => void;
  onRemoveVideo: () => void;
  onChangePublishTargets: (targets: VideoPublishTarget[]) => void;
  onChangeTikTokCaption: (caption: string) => void;
  onChangeLeadCtaKeyword: (keyword: string) => void;
  onInsertLeadCtaToCaption: (ctaText: string, keyword: string) => void;
  onApplyReelsLeadCopy: (result: ReelsLeadCopyOutput) => void;
  onNotify: (msg: string) => void;
}

const ACCEPTED_VIDEO_MIME = new Set(['video/mp4', 'video/quicktime', 'video/webm']);

function detectVideoExtension(file: File): 'mp4' | 'mov' | 'webm' {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.mov') || file.type === 'video/quicktime') return 'mov';
  if (lowerName.endsWith('.webm') || file.type === 'video/webm') return 'webm';
  return 'mp4';
}

function buildSafeVideoBlobPathname(file: File): string {
  const ext = detectVideoExtension(file);
  const rawBase = file.name.replace(/\.[^.]+$/, '');
  const slug = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 8);
  return `marketeam-video/${Date.now()}_${slug || 'reel'}_${rand}.${ext}`;
}

function probeLocalVideoMetadata(
  file: File
): Promise<{ durationSec: number; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      videoEl.removeAttribute('src');
      videoEl.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 5000);
    videoEl.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const durationSec = Number.isFinite(videoEl.duration) ? Math.round(videoEl.duration) : 0;
      const width = videoEl.videoWidth || 0;
      const height = videoEl.videoHeight || 0;
      cleanup();
      resolve({ durationSec, width, height });
    };
    videoEl.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    videoEl.src = objectUrl;
  });
}

export function VideoReelsStudioPanel({
  activeBrand,
  item,
  onAttachVideo,
  onRemoveVideo,
  onChangePublishTargets,
  onChangeTikTokCaption,
  onChangeLeadCtaKeyword,
  onInsertLeadCtaToCaption,
  onApplyReelsLeadCopy,
  onNotify,
}: VideoReelsStudioPanelProps) {
  const [sourceTab, setSourceTab] = useState<'upload' | 'url'>('upload');
  const [uploadMode, setUploadMode] = useState<VideoUploadModeInfo | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [orientationHint, setOrientationHint] = useState<string | null>(null);
  const [manualVideoUrl, setManualVideoUrl] = useState(item.videoUrl || '');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedTikTok, setCopiedTikTok] = useState(false);
  const [showWebhookMap, setShowWebhookMap] = useState(false);
  const [isOptimizingCopy, setIsOptimizingCopy] = useState(false);
  const [copyOptimizeError, setCopyOptimizeError] = useState<string | null>(null);
  const [aiCopyDraft, setAiCopyDraft] = useState<ReelsLeadCopyOutput | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setManualVideoUrl(item.videoUrl || '');
    setUploadError(null);
    setOrientationHint(null);
    setCopyOptimizeError(null);
    setAiCopyDraft(null);
  }, [item.id, item.videoUrl]);

  useEffect(() => {
    let active = true;
    void fetchVideoUploadMode().then((info) => {
      if (active) setUploadMode(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const hasVideo = Boolean(item.videoUrl?.trim());
  const durationLabel = formatVideoDuration(item.videoDurationSec);
  const maxSizeMb = uploadMode?.maxSizeMb ?? 100;
  const canDirectUpload = uploadMode?.mode === 'presigned' || uploadMode?.mode === 'client-token';

  const activeTargets = resolveVideoPublishTargets(item);
  const targetIgReels = activeTargets.includes('instagram_reels');
  const targetTikTok = activeTargets.includes('tiktok');

  function handleTogglePublishTarget(target: VideoPublishTarget) {
    const exists = activeTargets.includes(target);
    if (exists && activeTargets.length === 1) {
      onNotify('Minimal 1 target publikasi video (Instagram Reels atau TikTok) harus aktif.');
      return;
    }
    const nextTargets: VideoPublishTarget[] = exists
      ? activeTargets.filter((t) => t !== target)
      : [...activeTargets, target];
    onChangePublishTargets(nextTargets);
  }

  async function handleOptimizeReelsLeadCopy() {
    setIsOptimizingCopy(true);
    setCopyOptimizeError(null);
    try {
      const res = await requestReelsLeadCopy({
        brand: activeBrand,
        title: item.title,
        currentBody: item.body,
        leadCtaKeyword: item.leadCtaKeyword,
        videoDurationSec: item.videoDurationSec,
        language: activeBrand.defaultLanguage,
      });
      setAiCopyDraft(res.data);
      onNotify(
        `AI selesai menyiapkan 2 versi caption Lead-Gen (IG Reels & TikTok) dengan keyword "${res.data.recommendedKeyword}".`
      );
    } catch (err) {
      setCopyOptimizeError(
        err instanceof Error ? err.message : 'Gagal mengoptimalkan caption Reels & TikTok.'
      );
    } finally {
      setIsOptimizingCopy(false);
    }
  }

  function handleApplyAiDraft() {
    if (!aiCopyDraft) return;
    onApplyReelsLeadCopy(aiCopyDraft);
    setAiCopyDraft(null);
  }

  function handleCopyTikTokCaption() {
    const text = (item.tiktokCaption || item.body || '').trim();
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedTikTok(true);
    window.setTimeout(() => setCopiedTikTok(false), 1600);
  }

  async function handleSelectVideoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setOrientationHint(null);

    const ext = detectVideoExtension(file);
    const resolvedType =
      file.type && ACCEPTED_VIDEO_MIME.has(file.type)
        ? file.type
        : ext === 'mov'
          ? 'video/quicktime'
          : ext === 'webm'
            ? 'video/webm'
            : 'video/mp4';

    if (!ACCEPTED_VIDEO_MIME.has(resolvedType)) {
      setUploadError('Format video harus MP4, MOV, atau WebM (rekomendasi: MP4 H.264 vertikal 9:16).');
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setUploadError(
        `Ukuran video ${(file.size / (1024 * 1024)).toFixed(1)} MB melebihi batas ${maxSizeMb} MB. Kompres sedikit di CapCut/VN lalu unggah ulang.`
      );
      return;
    }

    const meta = await probeLocalVideoMetadata(file);
    if (meta && meta.width > 0 && meta.height > 0 && meta.width > meta.height) {
      setOrientationHint(
        `Video terdeteksi landscape (${meta.width}×${meta.height}). Untuk hasil terbaik di Instagram Reels & TikTok, disarankan vertikal 9:16 (1080×1920).`
      );
    }

    const modeInfo = uploadMode ?? (await fetchVideoUploadMode());
    setUploadMode(modeInfo);

    if (modeInfo.mode === 'url-only') {
      setUploadError(
        'Direct Upload Video Vercel Blob aktif otomatis setelah deploy ke Vercel (obeemarketeamai.vercel.app). Untuk uji coba di sini, Anda bisa pakai tab "Tempel URL Video MP4".'
      );
      setSourceTab('url');
      return;
    }

    const pathname = buildSafeVideoBlobPathname(file);
    setIsUploading(true);
    setUploadPct(2);
    setUploadProgressText(`Menyiapkan unggahan ${(file.size / (1024 * 1024)).toFixed(1)} MB...`);

    try {
      const idToken = await getFirebaseBearerToken();
      if (!idToken) {
        setUploadError(
          'Silakan klik tombol "Masuk Google" di pojok kanan atas terlebih dahulu sebelum mengunggah video.'
        );
        return;
      }
      const uploader = modeInfo.mode === 'presigned' ? uploadPresigned : upload;
      const result = await uploader(pathname, file, {
        access: 'public',
        handleUploadUrl: '/api/media/video-upload-token',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        contentType: resolvedType,
        multipart: modeInfo.mode === 'client-token' && file.size > 8 * 1024 * 1024,
        onUploadProgress: (progress) => {
          const pct = Math.max(2, Math.min(99, Math.round(progress.percentage)));
          setUploadPct(pct);
          const loadedMb = (progress.loaded / (1024 * 1024)).toFixed(1);
          const totalMb = (progress.total / (1024 * 1024)).toFixed(1);
          setUploadProgressText(`Mengunggah langsung ke Vercel Blob CDN: ${loadedMb} / ${totalMb} MB (${pct}%)`);
        },
      });

      setUploadPct(100);
      setUploadProgressText('Selesai diunggah!');
      onAttachVideo({
        videoUrl: result.url,
        videoDurationSec: meta?.durationSec || undefined,
      });
      onNotify(
        `Video Reels/TikTok berhasil diunggah ke Vercel Blob CDN${
          meta?.durationSec ? ` (${formatVideoDuration(meta.durationSec)})` : ''
        } dan siap dikirim ke Make.com!`
      );
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah video ke Vercel Blob. Pastikan ukuran di bawah 100 MB dan format MP4/MOV.'
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleSaveManualVideoUrl() {
    setUploadError(null);
    const trimmed = manualVideoUrl.trim();
    if (!trimmed) {
      onRemoveVideo();
      onNotify('URL video dilepas dari item ini.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') {
        setUploadError('URL video untuk Instagram Reels & TikTok wajib menggunakan HTTPS publik.');
        return;
      }
      onAttachVideo({
        videoUrl: parsed.toString(),
        videoDurationSec: item.videoDurationSec,
      });
      onNotify('URL Video HTTPS disimpan! Otomatis dikirim ke Webhook sebagai mediaType: "video".');
    } catch {
      setUploadError('Format URL video tidak valid. Contoh: https://...vercel-storage.com/.../reels.mp4');
    }
  }

  function handleCopyVideoUrl() {
    if (!item.videoUrl) return;
    navigator.clipboard?.writeText(item.videoUrl);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1600);
  }

  function handleLoadedRemoteVideoMetadata(e: React.SyntheticEvent<HTMLVideoElement>) {
    const dur = Math.round(e.currentTarget.duration || 0);
    if (dur > 0 && dur !== item.videoDurationSec && item.videoUrl) {
      onAttachVideo({
        videoUrl: item.videoUrl,
        videoDurationSec: dur,
      });
    }
  }

  function handleInsertCustomKeywordCta() {
    const kw = (item.leadCtaKeyword || '').trim().toUpperCase();
    if (!kw) return;
    const matchedPreset = LEAD_CTA_PRESETS.find((p) => p.keyword === kw);
    const line =
      matchedPreset?.template ||
      `Mau info lengkapnya? Komen "${kw}" di bawah, nanti aku kirim detailnya langsung ke DM kamu!`;
    onInsertLeadCtaToCaption(line, kw);
  }

  return (
    <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Clapperboard className="w-4 h-4 text-[#E87D1E] shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-bold text-[#162A47]">
                Studio Video Reels &amp; TikTok (Direct Upload hingga {maxSizeMb} MB)
              </h4>
              {hasVideo && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-[#1A7A62] bg-[#E6F4F0] border border-[#1A7A62]/30 rounded-md">
                  <Film className="w-3 h-3" />
                  <span>Video Siap{durationLabel ? ` · ${durationLabel}` : ''}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Unggah 1 video MP4/MOV vertikal 9:16 untuk tayang ke <strong>Instagram Reels</strong> &amp; <strong>TikTok</strong> sekaligus, lengkap dengan AI Lead-Gen Copy &amp; Cover 9:16.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E6DFD5] rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => setSourceTab('upload')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              sourceTab === 'upload'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload MP4/MOV</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('url')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              sourceTab === 'url'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Tempel URL Video</span>
          </button>
        </div>
      </div>

      {/* Dual-Platform Target Selector (Instagram Reels + TikTok) */}
      <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#162A47]">
              Target Publikasi Video (1 Video → Dual Platform)
            </div>
            <p className="text-[11px] text-[#64748B]">
              Centang platform tujuan agar Router Make.com otomatis memisahkan jalur Instagram Reels &amp; TikTok.
            </p>
          </div>
          <div className="font-mono text-[11px] text-[#475569] bg-[#FAF6F0] border border-[#E6DFD5] px-2.5 py-1 rounded-md self-start sm:self-auto">
            IG Reels: <strong className={targetIgReels ? 'text-[#1A7A62]' : 'text-[#94A3B8]'}>{String(targetIgReels)}</strong>
            {' · '}
            TikTok: <strong className={targetTikTok ? 'text-[#E87D1E]' : 'text-[#94A3B8]'}>{String(targetTikTok)}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleTogglePublishTarget('instagram_reels')}
            className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
              targetIgReels
                ? 'bg-[#E6F4F0]/70 border-[#1A7A62] text-[#162A47]'
                : 'bg-[#FAF6F0]/60 border-[#DDD4C7] text-[#64748B] hover:bg-[#F2EAE0]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                  targetIgReels
                    ? 'bg-[#1A7A62] border-[#1A7A62] text-white'
                    : 'bg-white border-[#CBD5E1]'
                }`}
              >
                {targetIgReels && <Check className="w-3 h-3" />}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">Instagram Reels</div>
                <div className="text-[11px] text-[#64748B] truncate">
                  Pakai Caption Utama + Cover 9:16
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] font-semibold text-[#1A7A62] shrink-0">
              publishToInstagramReels
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTogglePublishTarget('tiktok')}
            className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
              targetTikTok
                ? 'bg-[#FFF5EA] border-[#E87D1E] text-[#162A47]'
                : 'bg-[#FAF6F0]/60 border-[#DDD4C7] text-[#64748B] hover:bg-[#F2EAE0]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                  targetTikTok
                    ? 'bg-[#E87D1E] border-[#E87D1E] text-white'
                    : 'bg-white border-[#CBD5E1]'
                }`}
              >
                {targetTikTok && <Check className="w-3 h-3" />}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">TikTok</div>
                <div className="text-[11px] text-[#64748B] truncate">
                  Pakai Caption Khusus TikTok (singkat &amp; padat)
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] font-semibold text-[#C65F0E] shrink-0">
              publishToTikTok
            </span>
          </button>
        </div>
      </div>

      {/* Attached Video Preview + Cover Reels Pairing */}
      {hasVideo && item.videoUrl && (
        <div className="p-4 bg-white border border-[#1A7A62]/35 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* 9:16 Video Player */}
          <div className="md:col-span-4 flex justify-center">
            <div className="w-full max-w-[200px] aspect-[9/16] bg-[#0F172A] rounded-xl overflow-hidden border border-[#DDD4C7] shadow-sm relative">
              <video
                src={item.videoUrl}
                poster={item.imageUrl || undefined}
                controls
                playsInline
                preload="metadata"
                onLoadedMetadata={handleLoadedRemoteVideoMetadata}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Metadata, Cover Pairing & Actions */}
          <div className="md:col-span-8 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#1A7A62] flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Video Terlampir{durationLabel ? ` (${durationLabel})` : ''} ·{' '}
                  {targetIgReels && targetTikTok
                    ? 'Siap ke IG Reels + TikTok'
                    : targetTikTok
                      ? 'Siap ke TikTok'
                      : 'Siap ke IG Reels'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyVideoUrl}
                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                >
                  {copiedUrl ? (
                    <Check className="w-3 h-3 text-[#1A7A62]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedUrl ? 'Tersalin' : 'Salin URL'}</span>
                </button>
                <a
                  href={item.videoUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                >
                  <Download className="w-3 h-3" />
                  <span>Unduh</span>
                </a>
                <a
                  href={item.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Buka</span>
                </a>
                <button
                  type="button"
                  onClick={onRemoveVideo}
                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE2DD] border border-[#DF5B42]/25 rounded-md"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Lepas</span>
                </button>
              </div>
            </div>

            <div className="px-2.5 py-1.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg font-mono text-[11px] text-[#334155] truncate">
              {item.videoUrl}
            </div>

            {/* Paired Cover Reels 9:16 Status */}
            <div className="p-3 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-lg flex items-center gap-3">
              {item.imageUrl ? (
                <>
                  <img
                    src={item.imageUrl}
                    alt="Cover Reels"
                    className="w-10 h-14 rounded-md object-cover border border-[#DDD4C7] shrink-0 bg-white"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#162A47]">
                      Cover Reels Terpasang ({item.imageAspectRatio || '9:16'})
                    </div>
                    <p className="text-[11px] text-[#475569] mt-0.5 leading-snug">
                      Otomatis ikut terkirim sebagai <code className="font-mono text-[#162A47]">2. coverImageUrl</code> di Make.com agar grid profil Instagram tetap rapi.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-10 h-14 rounded-md border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center shrink-0 text-[#94A3B8]">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#162A47]">
                      Cover Reels 9:16 Belum Dipasang (Opsional)
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      Ingin sampul Reels rapi di grid profil IG? Buat di <strong>Visual Studio di bawah → Preset Cover Reels 9:16</strong>, otomatis jadi <code className="font-mono">coverImageUrl</code>.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload OR Manual URL Input */}
      {sourceTab === 'upload' ? (
        <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#162A47]">
                Unggah Video Reels / TikTok dari HP atau Laptop (.MP4, .MOV, .WebM — maks. {maxSizeMb} MB)
              </div>
              <p className="text-[11px] text-[#64748B]">
                Rekomendasi terbaik: rasio <strong>9:16 (1080×1920)</strong>, codec <strong>MP4 H.264</strong>, durasi 15–90 detik agar diterima mulus oleh Instagram Reels API &amp; TikTok.
              </p>
            </div>

            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                onChange={handleSelectVideoFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60 whitespace-nowrap"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunggah {uploadPct}%...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>{hasVideo ? 'Ganti Video' : 'Pilih Video'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isUploading && (
            <div className="space-y-1.5 pt-1">
              <div className="w-full h-2 bg-[#EFE8DD] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1A7A62] transition-all duration-200"
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
              <div className="font-mono text-[11px] text-[#1A7A62] font-semibold">
                {uploadProgressText}
              </div>
            </div>
          )}

          {uploadMode && !canDirectUpload && !isUploading && (
            <p className="text-[11px] text-[#9A3412] bg-[#FFF7ED] border border-[#F59E3F]/40 rounded-lg px-3 py-2 leading-relaxed">
              <strong>Catatan Preview Lokal:</strong> Direct Upload Video ke Vercel Blob CDN otomatis aktif saat dibuka dari domain Vercel Anda (<code className="font-mono">obeemarketeamai.vercel.app</code>). Di sandbox preview ini, Anda tetap bisa menguji alur video memakai tab <strong>Tempel URL Video</strong>.
            </p>
          )}
        </div>
      ) : (
        <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5">
          <label htmlFor="q-video-url-input" className="block text-xs font-bold text-[#162A47]">
            Tempel URL Publik Video MP4 / MOV (Wajib HTTPS langsung ke file video)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="q-video-url-input"
              type="url"
              value={manualVideoUrl}
              onChange={(e) => setManualVideoUrl(e.target.value)}
              placeholder="https://...public.blob.vercel-storage.com/marketeam-video/reels.mp4"
              className="flex-1 h-9 px-3 font-mono text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveManualVideoUrl}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Simpan URL Video</span>
            </button>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Mendukung tautan langsung dari Vercel Blob, Cloudflare R2, Cloudinary, atau CDN publik (bukan link halaman Google Drive/YouTube).
          </p>
        </div>
      )}

      {orientationHint && (
        <p className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#F59E3F]/40 rounded-lg px-3 py-2">
          {orientationHint}
        </p>
      )}

      {uploadError && (
        <p className="text-xs font-medium text-[#DF5B42]" role="alert">
          {uploadError}
        </p>
      )}

      {/* TikTok Dedicated Caption Box (shown when TikTok target is active or caption exists) */}
      {(targetTikTok || Boolean(item.tiktokCaption?.trim())) && (
        <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="q-tiktok-caption" className="text-xs font-bold text-[#162A47]">
              Caption Khusus TikTok (Opsional · Dikirim sebagai <code className="font-mono text-[#C65F0E]">2. tiktokCaption</code>)
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {(item.tiktokCaption || '').length} / 2200
              </span>
              <button
                type="button"
                onClick={handleCopyTikTokCaption}
                className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
              >
                {copiedTikTok ? (
                  <Check className="w-3 h-3 text-[#1A7A62]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedTikTok ? 'Tersalin' : 'Salin Caption TikTok'}</span>
              </button>
            </div>
          </div>
          <textarea
            id="q-tiktok-caption"
            rows={3}
            value={item.tiktokCaption || ''}
            onChange={(e) => onChangeTikTokCaption(e.target.value.slice(0, 2200))}
            placeholder='Kosongkan jika ingin memakai Caption Utama yang sama, atau klik "Optimasi Caption AI" di bawah agar otomatis dibuatkan versi TikTok yang lebih singkat & cepat menarik komentar.'
            className="w-full px-3 py-2 text-xs text-[#162A47] bg-[#FAF6F0]/50 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#E87D1E] focus:outline-none leading-relaxed"
          />
        </div>
      )}

      {/* 1-Click AI Lead-Gen Copy Booster + Comment-Trigger CTA Helper */}
      <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
            <Sparkles className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
            <span>AI Lead-Gen Booster &amp; Pemicu Komentar (Reels + TikTok)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isOptimizingCopy}
              onClick={handleOptimizeReelsLeadCopy}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-60 whitespace-nowrap"
            >
              {isOptimizingCopy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Meracik Caption IG + TikTok...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>1-Klik Optimasi Caption Reels &amp; TikTok</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowWebhookMap((prev) => !prev)}
              className="text-[11px] font-semibold text-[#1A7A62] hover:underline whitespace-nowrap"
            >
              {showWebhookMap ? 'Sembunyikan Mapping' : 'Mapping Make.com'}
            </button>
          </div>
        </div>

        {copyOptimizeError && (
          <p className="text-xs font-medium text-[#DF5B42]" role="alert">
            {copyOptimizeError}
          </p>
        )}

        {/* AI Reels + TikTok Lead Copy Result Preview */}
        {aiCopyDraft && (
          <div className="p-3.5 bg-[#FAF6F0] border border-[#E87D1E]/45 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#162A47]">
                Hasil Optimasi Lead-Gen AI · Keyword:{' '}
                <span className="font-mono text-[#C65F0E]">&quot;{aiCopyDraft.recommendedKeyword}&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAiCopyDraft(null)}
                  className="h-7 px-2.5 text-[11px] font-semibold text-[#475569] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleApplyAiDraft}
                  className="inline-flex items-center gap-1 h-7 px-3 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md"
                >
                  <Check className="w-3 h-3" />
                  <span>Terapkan Keduanya (IG + TikTok)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1">
                <div className="text-[11px] font-bold text-[#E87D1E]">Hook 3 Detik Pertama</div>
                <p className="text-[#162A47] leading-snug">{aiCopyDraft.hook3Sec}</p>
              </div>
              <div className="p-2.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1">
                <div className="text-[11px] font-bold text-[#162A47]">Headline Cover Reels 9:16</div>
                <p className="text-[#162A47] font-semibold leading-snug">{aiCopyDraft.coverHeadline}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                <div className="text-[11px] font-bold text-[#1A7A62]">
                  Caption Instagram Reels (Masuk ke Caption Utama)
                </div>
                <p className="text-[#334155] whitespace-pre-line leading-relaxed">
                  {aiCopyDraft.instagramCaption}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
                <div className="text-[11px] font-bold text-[#C65F0E]">
                  Caption TikTok (Lebih Ringkas · Masuk ke tiktokCaption)
                </div>
                <p className="text-[#334155] whitespace-pre-line leading-relaxed">
                  {aiCopyDraft.tiktokCaption}
                </p>
              </div>
            </div>

            <div className="text-[11px] text-[#162A47] bg-[#E6F4F0]/70 border border-[#1A7A62]/25 rounded-lg px-3 py-2">
              <strong>Tips Konversi Lead:</strong> {aiCopyDraft.leadTip}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {LEAD_CTA_PRESETS.map((preset) => {
            const active = (item.leadCtaKeyword || '').trim().toUpperCase() === preset.keyword;
            return (
              <button
                key={preset.keyword}
                type="button"
                onClick={() => onInsertLeadCtaToCaption(preset.template, preset.keyword)}
                className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                  active
                    ? 'bg-[#FFF5EA] text-[#C65F0E] border-[#E87D1E]/60'
                    : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                }`}
              >
                <MessageSquarePlus className="w-3 h-3 text-[#E87D1E]" />
                <span>+ {preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={item.leadCtaKeyword || ''}
            onChange={(e) => onChangeLeadCtaKeyword(e.target.value.slice(0, 80))}
            placeholder='Kata kunci kustom (mis. "KATALOG", "DAFTAR", "PROMO")'
            aria-label="Kata kunci pemicu komentar lead"
            className="flex-1 h-8 px-3 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#E87D1E] focus:outline-none"
          />
          <button
            type="button"
            disabled={!item.leadCtaKeyword?.trim()}
            onClick={handleInsertCustomKeywordCta}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-40 whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-[#1A7A62]" />
            <span>Sisipkan CTA ke Caption</span>
          </button>
        </div>

        {showWebhookMap && (
          <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-[11px] text-[#334155] space-y-1 leading-relaxed">
            <div className="font-bold text-[#162A47]">
              Mapping Filter &amp; Modul Make.com (Terverifikasi):
            </div>
            <div>
              • Cabang <strong>Foto Tunggal</strong>: Filter <code className="font-mono text-[#162A47]">2. isVideo</code> → <strong>Boolean: Is false</strong> <strong>AND</strong> <code className="font-mono text-[#162A47]">2. isCarousel</code> → <strong>Boolean: Is false</strong> (plus <code className="font-mono">2. brandName</code>, <code className="font-mono">2. channel = Instagram</code>, <code className="font-mono">2. imageUrl</code> Exists) → <em>Create a photo post</em>.
            </div>
            <div>
              • Cabang <strong>Carousel Multi-Slide</strong>: Filter <code className="font-mono text-[#162A47]">2. isCarousel</code> → <strong>Boolean: Is true</strong> (plus <code className="font-mono">2. brandName</code>, <code className="font-mono">2. channel = Instagram</code>) → <em>Create a Carousel Post</em> (<code className="font-mono">Files (Map ON): 2. carouselAttachments[]</code>, <code className="font-mono">Caption: 2. body</code>).
            </div>
            <div>
              • Cabang <strong>Instagram Reels</strong>: Filter <code className="font-mono text-[#162A47]">2. publishToInstagramReels</code> → <strong>Boolean: Is true</strong> <strong>AND</strong> <code className="font-mono">2. videoUrl</code> → <strong>Basic: Exists</strong> → <em>Create a reel post</em> (<code className="font-mono">Video URL: 2. videoUrl</code>, <code className="font-mono">Caption: 2. body</code>, <strong>kosongkan Cover Frame</strong>, <code className="font-mono">Share to Feed: Yes</code>).
            </div>
            <div>
              • Cabang <strong>TikTok</strong>: Filter <code className="font-mono text-[#162A47]">2. publishToTikTok</code> → <strong>Boolean: Is true</strong> <strong>AND</strong> <code className="font-mono">2. videoUrl</code> → <strong>Basic: Exists</strong> → modul <strong>TikTok / Buffer / Blotato</strong> (<code className="font-mono">Video URL: 2. videoUrl</code>, <code className="font-mono">Caption: 2. tiktokCaption</code>).
            </div>
            <div>
              • Bonus Lead Automation: <code className="font-mono text-[#162A47]">2. leadCtaKeyword</code> &amp; <code className="font-mono text-[#162A47]">2. videoDurationSec</code> ikut terkirim di setiap payload.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

