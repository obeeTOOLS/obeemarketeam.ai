import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  Wand2,
  X,
} from 'lucide-react';
import type {
  CarouselQcIssueCategory,
  CarouselQcIssueSeverity,
  CarouselQcReviewResult,
  CarouselQcReviewerProvider,
  CarouselQcSlideReview,
  CarouselQcSlideTextFix,
  CarouselSlideDraft,
} from '../shared/marketingTypes';

interface CarouselQcReviewModalProps {
  brandName: string;
  aspectRatio: string;
  captionText?: string;
  slides: CarouselSlideDraft[];
  slideThumbnails: string[];
  loading: boolean;
  loadingPhase?: string;
  error: string | null;
  result: CarouselQcReviewResult | null;
  selectedReviewer: CarouselQcReviewerProvider;
  cachedReviewers: CarouselQcReviewerProvider[];
  appliedSlideNumbers: number[];
  onSelectReviewer: (provider: CarouselQcReviewerProvider) => void;
  onRescan: () => void;
  onJumpToSlide: (slideIndex: number) => void;
  onApplySlideTextFix: (slideIndex: number, fix: CarouselQcSlideTextFix) => void;
  onApplyAllTextFixes: (
    fixes: Array<{ slideIndex: number; fix: CarouselQcSlideTextFix }>
  ) => void;
  onClose: () => void;
}

const CATEGORY_META: Record<
  CarouselQcIssueCategory,
  { label: string; badgeClass: string }
> = {
  typo: {
    label: 'Typo & Bahasa',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  'image-match': {
    label: 'Kesesuaian Gambar',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  composition: {
    label: 'Komposisi',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'contrast-safezone': {
    label: 'Kontras & Safe Zone',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  'flow-brand': {
    label: 'Alur & Brand',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
};

const SEVERITY_META: Record<
  CarouselQcIssueSeverity,
  { label: string; dotClass: string; textClass: string }
> = {
  high: {
    label: 'Prioritas Tinggi',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700',
  },
  medium: {
    label: 'Disarankan',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700',
  },
  low: {
    label: 'Saran Ringan',
    dotClass: 'bg-slate-400',
    textClass: 'text-slate-600',
  },
};

function hasAnyTextFix(fix?: CarouselQcSlideTextFix): boolean {
  if (!fix) return false;
  return Boolean(fix.kicker || fix.headline || fix.subheadline || fix.body);
}

function scoreColorClass(score: number): string {
  if (score >= 85) return 'text-emerald-700';
  if (score >= 68) return 'text-amber-700';
  return 'text-rose-700';
}

function scoreBarClass(score: number): string {
  if (score >= 85) return 'bg-emerald-500';
  if (score >= 68) return 'bg-amber-500';
  return 'bg-rose-500';
}

function roleLabel(role?: CarouselSlideDraft['role']): string {
  if (role === 'cover') return 'Cover';
  if (role === 'cta') return 'CTA';
  return 'Isi';
}

export const CarouselQcReviewModal: React.FC<CarouselQcReviewModalProps> = ({
  brandName,
  aspectRatio,
  captionText,
  slides,
  slideThumbnails,
  loading,
  loadingPhase,
  error,
  result,
  selectedReviewer,
  cachedReviewers,
  appliedSlideNumbers,
  onSelectReviewer,
  onRescan,
  onJumpToSlide,
  onApplySlideTextFix,
  onApplyAllTextFixes,
  onClose,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'needs-fix' | 'ok'>('all');
  const [manualDmMatched, setManualDmMatched] = useState(false);
  const [manualAltTextReady, setManualAltTextReady] = useState(false);

  const localSopChecks = useMemo(() => {
    const isFourByFive = aspectRatio === '4:5';
    const rawCaption = (captionText || '').trim();
    const hashtags = rawCaption.match(/(?:^|\s)#[A-Za-z0-9_\u00C0-\u024F]+/g) || [];
    const hashtagCount = hashtags.length;
    const hashtagStatus: 'ok' | 'warn' | 'fail' = !rawCaption
      ? 'warn'
      : hashtagCount <= 5
      ? 'ok'
      : 'fail';

    const lastSlide = slides[slides.length - 1];
    const lastSlideHasDirectPhoto = Boolean(lastSlide?.photoDataUrl);
    const lastSlideIsPreservedOnly = Boolean(
      !lastSlideHasDirectPhoto && lastSlide?.preservedSavedImageUrl
    );

    const denseSlideNums: number[] = [];
    const privacyFlagSlideNums: number[] = [];
    const phoneRegex = /(?:\+?62|0)8[1-9][0-9\-\s]{7,12}/;
    const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

    slides.forEach((s, idx) => {
      const bodyText = (s.body || '').trim();
      const explicitLines = bodyText ? bodyText.split(/\r?\n/).filter((l) => l.trim().length > 0) : [];
      const estimatedLines = explicitLines.reduce(
        (acc, line) => acc + Math.max(1, Math.ceil(line.length / 44)),
        0
      );
      if (estimatedLines > 6 || bodyText.length > 270) {
        denseSlideNums.push(idx + 1);
      }

      const combinedText = `${s.kicker || ''} ${s.headline || ''} ${s.subheadline || ''} ${bodyText}`;
      if (phoneRegex.test(combinedText) || emailRegex.test(combinedText)) {
        privacyFlagSlideNums.push(idx + 1);
      }
    });

    const formatNums = (nums: number[]) =>
      nums.map((n) => `Slide ${String(n).padStart(2, '0')}`).join(', ');

    return [
      {
        id: 'ratio',
        label: 'Ukuran 1080×1350 (4:5)',
        status: isFourByFive ? ('ok' as const) : ('warn' as const),
        note: isFourByFive
          ? 'Sudah 4:5 (1080×1350) optimal untuk Feed Instagram.'
          : `Saat ini ${aspectRatio} — disarankan 4:5 (1080×1350) agar tampil maksimal di Feed.`,
      },
      {
        id: 'hashtags',
        label: 'Hashtag caption maksimal 5',
        status: hashtagStatus,
        note: !rawCaption
          ? 'Caption belum diisi di Queue.'
          : hashtagCount <= 5
          ? `${hashtagCount}/5 hashtag — aman.`
          : `Ada ${hashtagCount} hashtag di caption — kurangi ${hashtagCount - 5} agar maksimal 5.`,
      },
      {
        id: 'last-photo',
        label: 'Slide terakhir ada foto model/visual',
        status: lastSlideHasDirectPhoto ? ('ok' as const) : ('warn' as const),
        note: lastSlideHasDirectPhoto
          ? `Slide ${String(slides.length).padStart(2, '0')} sudah dipasang foto/visual.`
          : lastSlideIsPreservedOnly
          ? `Slide ${String(slides.length).padStart(2, '0')} memakai gambar tersimpan — pastikan ada foto model/visual (lihat catatan AI di bawah).`
          : `Slide ${String(slides.length).padStart(2, '0')} (CTA) belum dipasang foto model/visual.`,
      },
      {
        id: 'density',
        label: 'Teks ringkas maksimal 5–6 baris/slide',
        status: denseSlideNums.length === 0 ? ('ok' as const) : ('warn' as const),
        note:
          denseSlideNums.length === 0
            ? 'Semua slide ringkas dan nyaman dibaca di HP kecil.'
            : `${formatNums(denseSlideNums)} agak padat (>6 baris) — pertimbangkan dipersingkat.`,
      },
      {
        id: 'privacy',
        label: 'Privasi: tidak ada data pelanggan asli',
        status: privacyFlagSlideNums.length === 0 ? ('ok' as const) : ('fail' as const),
        note:
          privacyFlagSlideNums.length === 0
            ? 'Tidak terdeteksi nomor HP/email di teks (cek visual gambar juga diperiksa AI).'
            : `Terdeteksi pola nomor HP/email di ${formatNums(privacyFlagSlideNums)} — pastikan bukan data pelanggan asli.`,
      },
    ];
  }, [aspectRatio, captionText, slides]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const appliedSet = useMemo(() => new Set(appliedSlideNumbers), [appliedSlideNumbers]);

  const pendingBulkFixes = useMemo(() => {
    if (!result) return [];
    const list: Array<{ slideIndex: number; slideNumber: number; fix: CarouselQcSlideTextFix }> = [];
    for (const review of result.slides) {
      const slideIndex = review.slideNumber - 1;
      if (
        slideIndex >= 0 &&
        slideIndex < slides.length &&
        hasAnyTextFix(review.suggestedTextFix) &&
        !appliedSet.has(review.slideNumber)
      ) {
        list.push({
          slideIndex,
          slideNumber: review.slideNumber,
          fix: review.suggestedTextFix,
        });
      }
    }
    return list;
  }, [result, slides.length, appliedSet]);

  const counts = useMemo(() => {
    if (!result) return { total: slides.length, needsFix: 0, ok: 0 };
    const needsFix = result.slides.filter((s) => s.status === 'PERLU REVISI').length;
    const ok = result.slides.filter((s) => s.status === 'AMAN').length;
    return { total: result.slides.length, needsFix, ok };
  }, [result, slides.length]);

  const filteredSlides = useMemo<CarouselQcSlideReview[]>(() => {
    if (!result) return [];
    if (filterMode === 'needs-fix') {
      return result.slides.filter((s) => s.status === 'PERLU REVISI');
    }
    if (filterMode === 'ok') {
      return result.slides.filter((s) => s.status === 'AMAN');
    }
    return result.slides;
  }, [result, filterMode]);

  const verdictStyle = useMemo(() => {
    if (!result) return null;
    if (result.verdict === 'SIAP UPLOAD') {
      return {
        bg: 'bg-emerald-50 border-emerald-200',
        badge: 'bg-emerald-600 text-white',
        icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
        subtitle: 'Carousel aman untuk langsung disimpan ke Queue dan dijadwalkan.',
      };
    }
    if (result.verdict === 'REVISI RINGAN') {
      return {
        bg: 'bg-amber-50 border-amber-200',
        badge: 'bg-amber-500 text-white',
        icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />,
        subtitle: 'Secara umum sudah bagus, ada beberapa detail kecil yang disarankan diperbaiki dulu.',
      };
    }
    return {
      bg: 'bg-rose-50 border-rose-200',
      badge: 'bg-rose-600 text-white',
      icon: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />,
      subtitle: 'Ditemukan kesalahan penting (typo / gambar / kontras). Sebaiknya perbaiki sebelum upload.',
    };
  }, [result]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Review Carousel Pre-Publish QC"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#DDD4C7] shadow-2xl">
        {/* Sticky Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 bg-[#162A47] px-4 sm:px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1A7A62]/30 border border-[#2DD4BF]/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5 text-[#5EEAD4]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold tracking-tight truncate">
                Review Carousel (Pre-Publish QC) · {brandName}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                Cek typo teks, kesesuaian foto, komposisi, kontras & alur {slides.length} slide ({aspectRatio}) sebelum dijadwalkan
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {result && (
              <button
                type="button"
                disabled={loading}
                onClick={onRescan}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Scan Ulang</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* AI Reviewer Switcher Bar (Gemini vs Meta AI) */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 bg-[#F3ECE2] border-b border-[#DDD4C7] px-4 sm:px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#162A47]">
              AI Reviewer:
            </span>
            <div className="inline-flex items-center rounded-lg bg-white border border-[#D8CFC2] p-0.5 shadow-2xs">
              {(
                [
                  {
                    id: 'gemini' as const,
                    title: 'Gemini',
                    tag: 'Default',
                  },
                  {
                    id: 'meta-ai' as const,
                    title: 'Meta / Groq',
                    tag: 'Vision · Gratis',
                  },
                ]
              ).map((opt) => {
                const isSelected = selectedReviewer === opt.id;
                const isCached = cachedReviewers.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loading}
                    onClick={() => onSelectReviewer(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'bg-[#162A47] text-white shadow-2xs'
                        : 'text-slate-700 hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <span>{opt.title}</span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isSelected
                          ? 'bg-white/15 text-[#5EEAD4]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {opt.tag}
                    </span>
                    {isCached && (
                      <span
                        title="Hasil review tersimpan di sesi ini (beralih gratis 0 kredit)"
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="text-[11px] text-slate-600">
            Bandingkan opini <strong>Gemini</strong> &amp; <strong>Meta AI</strong> — hasil yang sudah di-scan tersimpan instan.
          </span>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Loading State */}
          {loading && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 sm:p-8 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#162A47]/5 border border-[#162A47]/10">
                <Loader2 className="w-6 h-6 text-[#1A7A62] animate-spin" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-[#162A47]">
                  {loadingPhase || `Memeriksa ${slides.length} slide carousel...`}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  AI sedang membaca setiap teks untuk mengecek typo & ejaan, sekaligus melihat tampilan visual tiap slide untuk kesesuaian gambar, kontras, dan keseimbangan komposisi.
                </p>
              </div>
              {slideThumbnails.length > 0 && (
                <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
                  {slideThumbnails.map((thumb, idx) => (
                    <div
                      key={idx}
                      className="relative w-12 h-14 rounded-lg overflow-hidden border border-[#DDD4C7] bg-slate-100"
                    >
                      <img
                        src={thumb}
                        alt={`Slide ${idx + 1}`}
                        className="w-full h-full object-cover opacity-85"
                      />
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-slate-900/75 text-[9px] font-bold text-white">
                        0{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-rose-900">Review Carousel QC Gagal</div>
                  <p className="text-xs text-rose-700">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRescan}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {/* Pre-Scan Picker State (0 Credits until user clicks Start) */}
          {!loading && !error && !result && (
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-bold text-[#162A47]">
                    Pilih AI yang Ditugaskan untuk Review {slides.length} Slide Carousel
                  </div>
                  <p className="text-xs text-slate-600">
                    AI belum dijalankan dan <strong>belum memotong kredit</strong>. Pilih reviewer di bawah, lalu klik tombol mulai untuk memeriksa typo, kesesuaian foto, komposisi, kontras &amp; alur.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRescan}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A7A62] hover:bg-[#14634F] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {selectedReviewer === 'meta-ai'
                      ? 'Mulai Review dengan Meta AI'
                      : 'Mulai Review dengan Gemini'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'gemini' as const,
                      name: 'Gemini',
                      badge: 'Default · Stabil',
                      desc: 'Membaca seluruh slide sekaligus (1–10 slide), kuat di deteksi typo Bahasa Indonesia, kesesuaian foto, dan rekomendasi perbaikan teks.',
                    },
                    {
                      id: 'meta-ai' as const,
                      name: 'Meta / Groq Vision',
                      badge: 'Gratis · Auto Model',
                      desc: 'Reviewer independen dari luar ekosistem Google via Groq Vision (otomatis memilih model multimodal aktif terbaru, dan fallback ke Gemini bila kuota sedang penuh).',
                    },
                  ]
                ).map((choice) => {
                  const active = selectedReviewer === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => onSelectReviewer(choice.id)}
                      className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#162A47] text-white border-[#162A47] shadow-sm'
                          : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:bg-[#F3ECE2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold">{choice.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            active
                              ? 'bg-white/15 text-[#5EEAD4]'
                              : 'bg-white text-slate-600 border border-[#DDD4C7]'
                          }`}
                        >
                          {choice.badge}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] leading-relaxed mt-1.5 ${
                          active ? 'text-slate-200' : 'text-slate-600'
                        }`}
                      >
                        {choice.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Instant 0-Credit SOP Checks + Manual Checkboxes (Always visible when not loading) */}
          {!loading && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#162A47] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Cek Teknis &amp; SOP Otomatis</span>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    0 Kredit · Instan
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {localSopChecks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`rounded-lg border px-2.5 py-2 text-xs flex items-start gap-2 ${
                        chk.status === 'ok'
                          ? 'bg-emerald-50/60 border-emerald-200/80'
                          : chk.status === 'fail'
                          ? 'bg-rose-50/70 border-rose-200'
                          : 'bg-amber-50/70 border-amber-200'
                      }`}
                    >
                      {chk.status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : chk.status === 'fail' ? (
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-[#162A47] leading-snug">{chk.label}</div>
                        <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                          {chk.note}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#162A47] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Konfirmasi Manual (Luar Kanvas)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Centang 2 poin teknis Instagram berikut sebelum menjadwalkan upload:
                  </p>
                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-[#FAF6F0] hover:bg-[#F3ECE2] cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={manualDmMatched}
                      onChange={(e) => setManualDmMatched(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#1A7A62] focus:ring-[#1A7A62]"
                    />
                    <span className="text-xs text-[#162A47] font-medium leading-snug">
                      Janji di slide sudah sama dengan <strong>isi balasan DM</strong>
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-[#FAF6F0] hover:bg-[#F3ECE2] cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={manualAltTextReady}
                      onChange={(e) => setManualAltTextReady(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#1A7A62] focus:ring-[#1A7A62]"
                    />
                    <span className="text-xs text-[#162A47] font-medium leading-snug">
                      <strong>Alt Text</strong> sudah disiapkan / diisi saat upload
                    </span>
                  </label>
                </div>
                {manualDmMatched && manualAltTextReady && (
                  <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Konfirmasi manual lengkap!</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Result Dashboard */}
          {!loading && result && verdictStyle && (
            <>
              {result.fallbackNotice && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{result.fallbackNotice}</span>
                </div>
              )}

              {/* Verdict & Overall Score */}
              <div className={`rounded-2xl border p-4 sm:p-5 ${verdictStyle.bg}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {verdictStyle.icon}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-extrabold tracking-wide uppercase ${verdictStyle.badge}`}
                        >
                          {result.verdict}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/90 text-[#162A47] border border-[#DDD4C7]">
                          Direview oleh: {result.reviewerLabel || 'Gemini'}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {counts.ok}/{counts.total} slide aman
                          {counts.needsFix > 0 ? ` · ${counts.needsFix} perlu dicek` : ''}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#162A47] font-medium leading-relaxed">
                        {result.executiveSummary}
                      </p>
                      <p className="text-[11px] text-slate-600">{verdictStyle.subtitle}</p>
                    </div>
                  </div>

                  <div className="shrink-0 flex sm:flex-col items-center justify-between sm:justify-center bg-white/85 border border-white rounded-xl px-4 py-2.5 min-w-[110px] shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Skor QC
                    </span>
                    <div className={`text-2xl sm:text-3xl font-black leading-none mt-0.5 ${scoreColorClass(result.overallScore)}`}>
                      {result.overallScore}
                      <span className="text-xs font-semibold text-slate-400">/100</span>
                    </div>
                  </div>
                </div>

                {/* 4 Sub-Score Pillars */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
                  {[
                    {
                      label: 'Typo & Bahasa',
                      score: result.scores.typoAndLanguage,
                      icon: <SpellCheck className="w-3.5 h-3.5 text-slate-500" />,
                    },
                    {
                      label: 'Kesesuaian Gambar',
                      score: result.scores.imageRelevance,
                      icon: <ImageIcon className="w-3.5 h-3.5 text-slate-500" />,
                    },
                    {
                      label: 'Komposisi & Kontras',
                      score: result.scores.compositionAndBalance,
                      icon: <Layers className="w-3.5 h-3.5 text-slate-500" />,
                    },
                    {
                      label: 'Alur & Brand',
                      score: result.scores.flowAndBrandConsistency,
                      icon: <Sparkles className="w-3.5 h-3.5 text-slate-500" />,
                    },
                  ].map((pillar) => (
                    <div
                      key={pillar.label}
                      className="bg-white/90 border border-[#E6DFD5] rounded-xl p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 truncate">
                          {pillar.icon}
                          <span className="truncate">{pillar.label}</span>
                        </div>
                        <span className={`text-xs font-extrabold ${scoreColorClass(pillar.score)}`}>
                          {pillar.score}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${scoreBarClass(pillar.score)}`}
                          style={{ width: `${Math.max(4, Math.min(100, pillar.score))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1-Click Bulk Text Auto-Fix Bar */}
              {pendingBulkFixes.length > 0 && (
                <div className="bg-[#162A47] text-white rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <Wand2 className="w-4.5 h-4.5 text-[#5EEAD4] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs sm:text-sm font-bold">
                        Tersedia perbaikan teks / typo otomatis untuk {pendingBulkFixes.length} slide
                      </div>
                      <p className="text-[11px] text-slate-300">
                        Hanya memperbarui teks yang salah ketik / kurang rapi — foto, layout, dan warna slide tetap aman.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyAllTextFixes(
                        pendingBulkFixes.map((item) => ({
                          slideIndex: item.slideIndex,
                          fix: item.fix,
                        }))
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A7A62] hover:bg-[#14634F] text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Terapkan Semua Perbaikan Teks ({pendingBulkFixes.length} Slide)</span>
                  </button>
                </div>
              )}

              {/* Cross-Slide Notes & Checklist */}
              {(result.crossSlideFindings.length > 0 || result.readyToScheduleChecklist.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.crossSlideFindings.length > 0 && (
                    <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2">
                      <div className="text-xs font-bold text-[#162A47] flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-[#E87D1E]" />
                        <span>Catatan Antar-Slide (Alur & Konsistensi)</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {result.crossSlideFindings.map((note, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#E87D1E] shrink-0 mt-1.5" />
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.readyToScheduleChecklist.length > 0 && (
                    <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2">
                      <div className="text-xs font-bold text-[#162A47] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62]" />
                        <span>Checklist Sebelum Jadwalkan Upload</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {result.readyToScheduleChecklist.map((check, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1A7A62] shrink-0 mt-1.5" />
                            <span>{check}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs font-bold text-[#162A47]">
                  Hasil Pemeriksaan Per Slide
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { key: 'all', label: `Semua (${counts.total})` },
                      { key: 'needs-fix', label: `Perlu Revisi (${counts.needsFix})` },
                      { key: 'ok', label: `Aman (${counts.ok})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilterMode(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        filterMode === tab.key
                          ? 'bg-[#162A47] text-white border-[#162A47]'
                          : 'bg-white text-slate-600 border-[#DDD4C7] hover:bg-[#F5EFE6]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per-Slide Review Cards */}
              {filteredSlides.length === 0 ? (
                <div className="bg-white border border-[#E6DFD5] rounded-xl p-6 text-center text-xs text-slate-500">
                  Tidak ada slide dalam kategori filter ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSlides.map((slideReview) => {
                    const slideIdx = slideReview.slideNumber - 1;
                    const slideDraft = slides[slideIdx];
                    const thumbUrl = slideThumbnails[slideIdx];
                    const hasFix = hasAnyTextFix(slideReview.suggestedTextFix);
                    const isApplied = appliedSet.has(slideReview.slideNumber);
                    const numLabel = String(slideReview.slideNumber).padStart(2, '0');

                    const fixFields: Array<{
                      key: keyof CarouselQcSlideTextFix;
                      label: string;
                      before: string;
                      after: string;
                    }> = [];
                    if (slideReview.suggestedTextFix.kicker) {
                      fixFields.push({
                        key: 'kicker',
                        label: 'Kicker / Label Atas',
                        before: slideDraft?.kicker || '(kosong)',
                        after: slideReview.suggestedTextFix.kicker,
                      });
                    }
                    if (slideReview.suggestedTextFix.headline) {
                      fixFields.push({
                        key: 'headline',
                        label: 'Headline',
                        before: slideDraft?.headline || '(kosong)',
                        after: slideReview.suggestedTextFix.headline,
                      });
                    }
                    if (slideReview.suggestedTextFix.subheadline) {
                      fixFields.push({
                        key: 'subheadline',
                        label: 'Subheadline',
                        before: slideDraft?.subheadline || '(kosong)',
                        after: slideReview.suggestedTextFix.subheadline,
                      });
                    }
                    if (slideReview.suggestedTextFix.body) {
                      fixFields.push({
                        key: 'body',
                        label: 'Isi Teks (Body)',
                        before: slideDraft?.body || '(kosong)',
                        after: slideReview.suggestedTextFix.body,
                      });
                    }

                    return (
                      <div
                        key={slideReview.slideNumber}
                        className={`bg-white border rounded-2xl p-3.5 sm:p-4 shadow-2xs ${
                          slideReview.status === 'AMAN' || isApplied
                            ? 'border-[#E6DFD5]'
                            : 'border-amber-300/80'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-4">
                          {/* Slide Thumbnail */}
                          <div className="shrink-0 flex sm:flex-col items-center sm:items-start gap-3">
                            <button
                              type="button"
                              onClick={() => onJumpToSlide(slideIdx)}
                              title={`Edit Slide ${numLabel} di Visual Studio`}
                              className="group relative w-24 sm:w-28 rounded-xl overflow-hidden border border-[#DDD4C7] bg-slate-100 shrink-0 cursor-pointer"
                            >
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={`Preview Slide ${numLabel}`}
                                  className="w-full h-auto block group-hover:scale-[1.02] transition-transform"
                                />
                              ) : (
                                <div className="aspect-[4/5] flex items-center justify-center text-xs text-slate-400">
                                  Slide {numLabel}
                                </div>
                              )}
                              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#162A47]/90 text-[10px] font-bold text-white">
                                {numLabel} · {roleLabel(slideDraft?.role)}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => onJumpToSlide(slideIdx)}
                              className="inline-flex items-center justify-center gap-1 w-auto sm:w-28 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DC] border border-[#DDD4C7] transition-colors cursor-pointer"
                            >
                              <span>Edit Slide {numLabel}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Slide Findings & Fix Suggestions */}
                          <div className="flex-1 min-w-0 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs sm:text-sm font-bold text-[#162A47]">
                                  Slide {numLabel}
                                </span>
                                {isApplied ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Teks Diperbarui
                                  </span>
                                ) : slideReview.status === 'AMAN' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" />
                                    AMAN
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    <AlertTriangle className="w-3 h-3" />
                                    PERLU REVISI
                                  </span>
                                )}
                              </div>
                              <span
                                className={`text-xs font-extrabold ${scoreColorClass(slideReview.score)}`}
                              >
                                Skor {slideReview.score}/100
                              </span>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              {slideReview.summary}
                            </p>

                            {/* Issue List */}
                            {slideReview.issues.length > 0 && (
                              <div className="space-y-2">
                                {slideReview.issues.map((issue, idx) => {
                                  const cat = CATEGORY_META[issue.category];
                                  const sev = SEVERITY_META[issue.severity];
                                  return (
                                    <div
                                      key={idx}
                                      className="rounded-xl bg-[#FAF6F0] border border-[#EAE2D6] p-2.5 sm:p-3 space-y-1"
                                    >
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${cat.badgeClass}`}
                                        >
                                          {cat.label}
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${sev.textClass}`}
                                        >
                                          <span className={`w-1.5 h-1.5 rounded-full ${sev.dotClass}`} />
                                          {sev.label}
                                        </span>
                                        <span className="text-xs font-bold text-[#162A47]">
                                          {issue.title}
                                        </span>
                                      </div>
                                      {issue.detail && (
                                        <p className="text-xs text-slate-600 leading-relaxed">
                                          {issue.detail}
                                        </p>
                                      )}
                                      {issue.fixAction && (
                                        <p className="text-[11px] font-medium text-[#1A7A62]">
                                          Saran: {issue.fixAction}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Suggested Text Auto-Fix Diff */}
                            {hasFix && fixFields.length > 0 && (
                              <div className="rounded-xl border border-[#1A7A62]/30 bg-[#F0FDF9] p-3 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#14634F]">
                                    <SpellCheck className="w-3.5 h-3.5" />
                                    <span>Saran Perbaikan Teks Slide {numLabel}</span>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={isApplied}
                                    onClick={() =>
                                      onApplySlideTextFix(slideIdx, slideReview.suggestedTextFix)
                                    }
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                      isApplied
                                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                                        : 'bg-[#1A7A62] hover:bg-[#14634F] text-white cursor-pointer'
                                    }`}
                                  >
                                    {isApplied ? (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Sudah Diterapkan</span>
                                      </>
                                    ) : (
                                      <>
                                        <Wand2 className="w-3.5 h-3.5" />
                                        <span>Terapkan Perbaikan Teks</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                <div className="space-y-2">
                                  {fixFields.map((field) => (
                                    <div
                                      key={field.key}
                                      className="rounded-lg bg-white border border-emerald-200/80 p-2.5 text-xs space-y-1"
                                    >
                                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                                        {field.label}
                                      </div>
                                      <div className="text-rose-700/85 line-through decoration-rose-400/70">
                                        {field.before}
                                      </div>
                                      <div className="text-emerald-900 font-semibold">
                                        {field.after}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
